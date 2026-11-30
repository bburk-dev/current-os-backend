/**
- TITAN OS V6.1.2 — GMAIL TRANSPORT & INBOUND POLLER
- Module: gmail.js
- Purpose: Headless outbound email dispatch, startup OAuth2 scope verification,
-          and resilient inbound commercial email polling via Gmail REST API.
 */

/**
- Fetches a fresh, short-lived access token from Google using the
- long-lived refresh token stored in Render environment variables.
 */
async function refreshGmailToken(config) {
  const clientId = config?.gmail?.clientId || process.env.GMAIL_CLIENT_ID;
  const clientSecret = config?.gmail?.clientSecret || process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = config?.gmail?.refreshToken || process.env.GMAIL_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    console.warn('[Gmail Transport] Missing GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, or GMAIL_REFRESH_TOKEN in Render.');
    return null;
  }

  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gmail token refresh failed (${res.status}): ${errText}`);
    }

    const data = await res.json();
    return data.access_token || null;
  } catch (err) {
    console.error('[Gmail Transport] Auth Error:', err.message);
    return null;
  }
}

/**
- Startup diagnostic: verifies OAuth2 token validity AND inbox read/modify scopes.
 */
async function verifyGmailConnection(config) {
  const accessToken = await refreshGmailToken(config);
  if (!accessToken) {
    console.error('❌ [Gmail Diagnostic] Token refresh failed. Inbound email polling is offline.');
    return false;
  }

  try {
    const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });

    if (!profileRes.ok) {
      const errText = await profileRes.text();
      if (profileRes.status === 403) {
        console.error(`❌ [Gmail Diagnostic] HTTP 403 INSUFFICIENT SCOPE. Your GMAIL_REFRESH_TOKEN only has send scope. Regenerate it with "https://www.googleapis.com/auth/gmail.modify" in Google OAuth Playground.`);
      } else {
        console.error(`❌ [Gmail Diagnostic] Profile check failed (${profileRes.status}): ${errText}`);
      }
      return false;
    }

    const profile = await profileRes.json();
    console.log(`✅ [Gmail Diagnostic] Inbound & Outbound Gmail API verified for: ${profile.emailAddress}`);
    return true;
  } catch (err) {
    console.error('❌ [Gmail Diagnostic] Network Exception:', err.message);
    return false;
  }
}

/**
- Recursively extracts plain-text (or HTML fallback) body from Gmail MIME payload parts.
 */
function extractEmailBody(payload) {
  if (!payload) return '';

  const decodeB64Url = (data) => {
    if (!data) return '';
    const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(normalized, 'base64').toString('utf-8');
  };

  const findPart = (parts, targetMime) => {
    if (!Array.isArray(parts)) return null;
    for (const p of parts) {
      if (p.mimeType === targetMime && p.body?.data) {
        return decodeB64Url(p.body.data);
      }
      if (p.parts) {
        const nested = findPart(p.parts, targetMime);
        if (nested) return nested;
      }
    }
    return null;
  };

  const plain = findPart(payload.parts, 'text/plain');
  if (plain) return plain;

  const html = findPart(payload.parts, 'text/html');
  if (html) return html.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();

  if (payload.body?.data) {
    return decodeB64Url(payload.body.data);
  }

  return '';
}

/**
- Polls unread inbox emails from the last 24 hours and routes them through
- Titan OS's semantic gatekeeper callback. Logs all API/scope errors loudly.
 */
async function pollUnreadInboundEmails(config, onEmailCallback, processedGmailIds) {
  if (typeof onEmailCallback !== 'function') return;

  const accessToken = await refreshGmailToken(config);
  if (!accessToken) return;

  try {
    const listRes = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread%20in:inbox%20newer_than:1d&maxResults=10',
      { headers: { 'Authorization': `Bearer ${accessToken}` } }
    );

    if (!listRes.ok) {
      const errText = await listRes.text();
      if (listRes.status === 403) {
        console.error(`❌ [Gmail Poller] HTTP 403 INSUFFICIENT SCOPE: Regenerate GMAIL_REFRESH_TOKEN with "https://www.googleapis.com/auth/gmail.modify".`);
      } else {
        console.error(`❌ [Gmail Poller] List messages failed (${listRes.status}): ${errText}`);
      }
      return;
    }

    const listData = await listRes.json();
    const messages = listData.messages || [];
    if (messages.length === 0) return;

    console.log(`[Gmail Poller] Found ${messages.length} unread inbox message(s). Inspecting...`);

    for (const msg of messages) {
      if (processedGmailIds && processedGmailIds.has(msg.id)) continue;
      if (processedGmailIds) {
        processedGmailIds.add(msg.id);
        if (processedGmailIds.size > 500) {
          const oldest = processedGmailIds.values().next().value;
          processedGmailIds.delete(oldest);
        }
      }

      try {
        const msgRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        });
        if (!msgRes.ok) {
          console.warn(`[Gmail Poller] Failed to fetch message ${msg.id} (${msgRes.status})`);
          continue;
        }

        const msgData = await msgRes.json();
        const headers = msgData.payload?.headers || [];
        const getHeader = (name) => headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

        const fromHeader = getHeader('From');
        const toHeader = getHeader('To');
        const ccHeader = getHeader('Cc');
        const subjectHeader = getHeader('Subject') || 'Inbound Commercial Inquiry';
        const bodyText = extractEmailBody(msgData.payload) || msgData.snippet || '';

        await onEmailCallback({
          from: fromHeader,
          to: toHeader,
          cc: ccHeader,
          subject: subjectHeader,
          text: bodyText
        });

        // Mark as read only after routing completes
        await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/modify`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ removeLabelIds: ['UNREAD'] })
        }).catch(modErr => console.warn(`[Gmail Poller] Could not mark ${msg.id} read:`, modErr.message));
      } catch (innerErr) {
        console.warn(`[Gmail Poller] Error processing Gmail ID ${msg.id}:`, innerErr.message);
      }
    }
  } catch (err) {
    console.error('[Gmail Poller] Exception:', err.message);
  }
}

/**
- Constructs a MIME-compliant email and dispatches it via the Gmail REST API.
 */
async function sendOutboundEmail(config, toEmail, subject, bodyText) {
  const accessToken = await refreshGmailToken(config);
  if (!accessToken) {
    console.error('[Gmail Transport] Failed to retrieve valid access token. Aborting dispatch.');
    return false;
  }

  const cleanSubject = String(subject || 'Re: Bounce Padel Commercial Inquiry').replace(/[\r\n]+/g, ' ').trim();
  const utf8Subject = `=?utf-8?B?${Buffer.from(cleanSubject).toString('base64')}?=`;
  const messageParts = [
    `To: ${toEmail}`,
    `Subject: ${utf8Subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    bodyText
  ];

  const rawMessage = Buffer.from(messageParts.join('\r\n'))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  try {
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ raw: rawMessage })
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`[Gmail Transport] Dispatch API rejected payload (${res.status}):`, err);
      return false;
    }

    console.log(`[Gmail Transport] Successfully dispatched email to: ${toEmail}`);
    return true;
  } catch (err) {
    console.error('[Gmail Transport] Network/API Exception during dispatch:', err.message);
    return false;
  }
}

module.exports = {
  refreshGmailToken,
  verifyGmailConnection,
  pollUnreadInboundEmails,
  sendOutboundEmail
};
