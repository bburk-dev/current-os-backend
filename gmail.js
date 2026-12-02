async function handleInboundEmail(config, emailPayload, getCachedContacts) {
  try {
    const extractEmails = (str) => {
      const matches = String(str || '').match(/([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi);
      return matches ? [...new Set(matches.map((e) => e.toLowerCase().trim()))] : [];
    };

    const replyToEmails = extractEmails(emailPayload?.replyTo);
    const fromEmails = extractEmails(emailPayload?.from);
    const primaryReplyEmail = replyToEmails[0] || fromEmails[0] || '';

    if (!primaryReplyEmail) {
      console.warn('[Email Handler] No valid sender emails extracted.');
      return;
    }

    const selfEmail = String(config?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
    const ccRecipients = [...new Set([
      ...fromEmails,
      ...extractEmails(emailPayload?.to),
      ...extractEmails(emailPayload?.cc)
    ])].filter(addr =>
      addr &&
      addr !== primaryReplyEmail &&
      addr !== selfEmail &&
      !/^(?:no-?reply|donotreply|mailer-daemon|postmaster)@/i.test(addr)
    );

    let contacts = [];
    if (typeof getCachedContacts === 'function') {
      try {
        contacts = (await getCachedContacts()) || [];
      } catch (contactErr) {
        console.warn('[Email Handler] Contact cache lookup failed, proceeding without contact match:', contactErr.message);
      }
    }

    const knownNames = [];
    fromEmails.forEach((senderEmail) => {
      const contact = contacts.find((c) => {
        const contactEmail = String(c?.fields?.['Email'] || '').toLowerCase().trim();
        return contactEmail === senderEmail;
      });
      if (contact) {
        knownNames.push(contact.fields['Full Name'] || contact.fields['First Name'] || senderEmail);
      }
    });

    const targetPhones = [config?.meta?.targetVerifiedPhone].filter(Boolean);
    if (targetPhones.length === 0) {
      console.warn('[Email Handler] Aborted: config.meta.targetVerifiedPhone is not configured.');
      return;
    }

    // Extract clean readable text (strip HTML if falling back to html)
    const rawPlain = String(emailPayload?.text || '').trim();
    const rawHtml = String(emailPayload?.html || '')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .trim();

    const fullBodyText = (rawPlain || rawHtml).substring(0, 4000);
    const cleanExcerpt = cleanEmailPreviewText(fullBodyText);
    const subjectLine = String(emailPayload?.subject || '(No Subject)').trim();
    const isForwarded = /-{2,}\s*Forwarded message\s*-{2,}|^Fwd:/i.test(subjectLine + '\n' + fullBodyText);

    const triagePrompt = `You are the Commercial Triage Gatekeeper for Bounce Padel.
Classify this inbound email and determine if it requires immediate executive attention on WhatsApp.

From: ${emailPayload?.from}
To: ${emailPayload?.to || ''}
Cc: ${emailPayload?.cc || ''}
Subject: "${subjectLine}"
Body:
"""
${fullBodyText}
"""

Categories:
- COMMERCIAL_LEAD: New padel court inquiry, pricing request, RFP, club build, or turf/canopy quote.
- MAINTENANCE_REQUEST: Court maintenance, glass replacement, turf grooming, lighting issue, or warranty service.
- PARTNER_INTRO: Warm introduction, general contractor, architect, or strategic partner outreach.
- ACTIVE_PROJECT: Direct client, team, vendor COD/freight invoice, landlord, or site logistics coordination on an active padel court build or scheduled pickup/visit.
- NOISE_SPAM_RECEIPT: Newsletters, automated SaaS billing receipts (Google Workspace, Intuit auto-replies), cold marketing/SEO spam, general legal/immigration/HR admin unrelated to a court build, or routine automated notifications.

Return STRICTLY JSON:
{
  "category": "COMMERCIAL_LEAD|MAINTENANCE_REQUEST|PARTNER_INTRO|ACTIVE_PROJECT|NOISE_SPAM_RECEIPT",
  "is_critical": boolean (true ONLY for the first 4 categories; false for NOISE_SPAM_RECEIPT),
  "reason": "1 concise sentence summarizing the core ask or update",
  "message_digest": "2-sentence executive summary capturing BOTH the sender's top note AND any key numbers/vendors/dates inside any forwarded message below it (omit email signatures)",
  "draft_reply": "If is_critical is true, draft a warm, concise reply from Bob Burk (no subject line, sign off simply as 'Best regards, Bob Burk', mention availability via call/text/WhatsApp at 437-928-7172 if external client). Keep under 320 characters. If false, return empty string."
}`;

    const res = await callGeminiFastJson(config, {
      contents: [{ role: 'user', parts: [{ text: triagePrompt }] }],
      generationConfig: {
        temperature: 0.0,
        responseMimeType: 'application/json'
      }
    }, 2, 25000);

    if (!res || !res.ok) {
      console.error('[Email Handler] Gemini triage failed:', res ? await res.text() : 'Network timeout');
      return;
    }

    const data = await res.json();
    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let triage;
    try {
      triage = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
    } catch (parseErr) {
      console.error('[Email Gatekeeper] Failed to parse Gemini JSON:', parseErr.message);
      return;
    }

    if (!triage.is_critical || triage.category === 'NOISE_SPAM_RECEIPT') {
      console.log(`[Email Gatekeeper] 🛡️ Filtered non-critical email (${triage.category}): "${subjectLine}" — ${triage.reason}`);
      return;
    }

    // Only overwrite HQ's active email context when an email actually passes the gatekeeper!
    if (typeof config.registerCriticalEmailSession === 'function') {
      config.registerCriticalEmailSession({
        from: emailPayload?.from || '',
        primaryReplyEmail,
        ccRecipients,
        subject: subjectLine,
        bodyText: fullBodyText,
        suggestedDraft: String(triage.draft_reply || '').trim(),
        threadId: emailPayload?.threadId || null,
        messageIdHeader: emailPayload?.messageIdHeader || null,
        referencesHeader: emailPayload?.referencesHeader || null
      });
    }

    const badgeMap = {
      COMMERCIAL_LEAD: '💰 COMMERCIAL LEAD',
      MAINTENANCE_REQUEST: '🛠️ MAINTENANCE REQUEST',
      PARTNER_INTRO: '🤝 PARTNER INTRO',
      ACTIVE_PROJECT: '🏗️ ACTIVE PROJECT'
    };
    const badge = badgeMap[triage.category] || '📧 PRIORITY EMAIL';

    const senderDisplay = knownNames.length > 0 ? `${knownNames[0]} (${primaryReplyEmail})` : primaryReplyEmail;
    console.log(`[Email Gatekeeper] ✅ Routing ${triage.category} to HQ (${targetPhones.join(', ')})`);

    const summaryLine = (isForwarded && triage.message_digest)
      ? triage.message_digest
      : (cleanExcerpt || triage.message_digest || triage.reason);

    const ccDisplayLine = ccRecipients.length > 0
      ? `\n👥 *CC (${ccRecipients.length}):* ${ccRecipients.join(', ').slice(0, 140)}`
      : '';

    const contextBlock = `💬 *Summary:* ${String(summaryLine).slice(0, 320)}`;
    const draftText = String(triage.draft_reply || '').trim().slice(0, 340);

    const formattedDispatch =
      `📬 *TITAN OS | INBOUND EMAIL*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `*${badge}*\n` +
      `👤 *From:* ${senderDisplay}${ccDisplayLine}\n` +
      `📌 *Subject:* ${subjectLine.slice(0, 90)}\n` +
      `${contextBlock}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `*Suggested Draft:*\n\n` +
      `${draftText}`;

    const buttons = ccRecipients.length > 0
      ? [
          { id: `DRAFT_SONLY_${primaryReplyEmail}`, title: 'Reply Sender' },
          { id: `DRAFT_RALL_${primaryReplyEmail}`, title: `Reply All (+${ccRecipients.length})` }
        ]
      : [{ id: `DRAFT_REPLY_${primaryReplyEmail}`, title: 'Draft Reply' }];

    for (const phone of targetPhones) {
      await sendWhatsAppButtons(config, phone, formattedDispatch, buttons);
    }

    // Autonomous Daily Assignment Creation for Commercial Leads & Maintenance Requests (Single-Pass)
    if (triage.category === 'COMMERCIAL_LEAD' || triage.category === 'MAINTENANCE_REQUEST') {
      try {
        const assignmentFields = {
          'Assignment Type': triage.category === 'MAINTENANCE_REQUEST' ? 'Service' : 'Sales',
          'Status': 'Open',
          'Priority': 'High',
          'Notes': `[${triage.category} - EMAIL] Follow up required with ${senderDisplay}${ccRecipients.length > 0 ? ` (CC: ${ccRecipients.join(', ')})` : ''}.\n\nSubject: ${subjectLine}\n\n${(triage.message_digest || cleanExcerpt || fullBodyText).slice(0, 500)}`
        };

        if (typeof config.airtableWriteWithAutoDrop === 'function') {
          await config.airtableWriteWithAutoDrop('Daily Assignments', assignmentFields);
          console.log(`[Email Handler] Autonomous ${assignmentFields['Assignment Type']} Assignment created for ${primaryReplyEmail}.`);
        } else if (config.airtable?.apiKey && config.airtable?.baseId) {
          const writeUrl = `${config.airtable.endpoint || 'https://api.airtable.com/v0'}/${config.airtable.baseId}/Daily%20Assignments`;
          await fetchWithExponentialBackoff(writeUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${config.airtable.apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fields: assignmentFields })
          }, 2, 15000);
          console.log(`[Email Handler] Autonomous ${assignmentFields['Assignment Type']} Assignment created for ${primaryReplyEmail}.`);
        }
      } catch (assignErr) {
        console.error('[Email Handler] Failed to create assignment:', assignErr.message);
      }
    }

    console.log(`[Email Handler] Dispatched priority relay card to HQ.`);
  } catch (err) {
    console.error('[Email Handler Exception]:', err.message);
  }
}
