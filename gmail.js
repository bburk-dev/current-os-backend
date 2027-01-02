/**
 * TITAN OS V6.5.9 — GMAIL TRANSPORT, THREADING & INBOUND POLLER
 * Module: gmail.js
 * Purpose: Headless outbound email dispatch with CC & RFC-2822 thread
 *          continuity (threadId, In-Reply-To, References), sanitized env
 *          resolution, RAM-cached OAuth2 token rotation, startup scope
 *          verification, and resilient inbound commercial email polling
 *          (gated by CONFIG.gmail.autoPollEnabled).
 */

const DEFAULT_SELF_EMAIL = 'bburk@bouncepadelcourts.com';
const GMAIL_HTTP_TIMEOUT_MS = 15000;

// In-memory OAuth2 access token cache (avoids 720 redundant token refreshes/day)
const tokenState = {
  accessToken: null,
  expiresAt: 0,
  fingerprint: ''
};

function cleanGmailEnv(val, fallback = '') {
  if (val === undefined || val === null) return fallback;
  const cleaned = String(val)
    .replace(/[\r\n\t]/g, '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
  return cleaned || fallback;
}

function resolveGmailCredentials(config) {
  const clientId = cleanGmailEnv(
    config?.gmail?.clientId || process.env.GMAIL_CLIENT_ID || process.env.GOOGLE_CLIENT_ID
  );
  const clientSecret = cleanGmailEnv(
    config?.gmail?.clientSecret || process.env.GMAIL_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET
  );
  const refreshToken = cleanGmailEnv(
    config?.gmail?.refreshToken || process.env.GMAIL_REFRESH_TOKEN || process.env.GOOGLE_REFRESH_TOKEN
  );
  const authenticatedEmail = cleanGmailEnv(
    config?.gmail?.authenticatedEmail || process.env.GMAIL_ADDRESS || process.env.GMAIL_USER,
    DEFAULT_SELF_EMAIL
  ).toLowerCase();

  return { clientId, clientSecret, refreshToken, authenticatedEmail };
}

function invalidateGmailTokenCache() {
  tokenState.accessToken = null;
  tokenState.expiresAt = 0;
  tokenState.fingerprint = '';
}

/**
 * Defensive fetch wrapper with AbortController timeout so a stalled Google
 * socket never blocks the single-threaded orchestrator.
 */
async function gmailFetchWithTimeout(url, options = {}, timeoutMs = GMAIL_HTTP_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches or reuses a valid short-lived OAuth2 access token using the
 * long-lived refresh token stored in Render environment variables.
 */
async function refreshGmailToken(config, forceRefresh = false) {
  const { clientId, clientSecret, refreshToken } = resolveGmailCredentials(config);
  const fingerprint = `${clientId}::${refreshToken.slice(-12)}`;

  if (tokenState.fingerprint && tokenState.fingerprint !== fingerprint) {
    invalidateGmailTokenCache();
  }

  const now = Date.now();
  if (!forceRefresh && tokenState.accessToken && now < tokenState.expiresAt - 60000) {
    return tokenState.accessToken;
  }

  if (!clientId || !clientSecret || !refreshToken) {
    console.warn('[Gmail Transport] Missing GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, or GMAIL_REFRESH_TOKEN in Render.');
    return null;
  }

  try {
    const res = await gmailFetchWithTimeout('https://oauth2.googleapis.com/token', {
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
      const errText = await res.text().catch(() => 'Unknown error');
      invalidateGmailTokenCache();
      throw new Error(`Gmail token refresh failed (${res.status}): ${errText}`);
    }

    const data = await res.json();
    if (!data || !data.access_token) {
      invalidateGmailTokenCache();
      return null;
    }

    const ttlSec = Number(data.expires_in) || 3500;
    tokenState.accessToken = data.access_token;
    tokenState.expiresAt = Date.now() + ttlSec * 1000;
    tokenState.fingerprint = fingerprint;
    return tokenState.accessToken;
  } catch (err) {
    invalidateGmailTokenCache();
    console.error('[Gmail Transport] Auth Error:', err.message);
    return null;
  }
}

/**
 * Startup diagnostic: verifies OAuth2 token validity, caches authenticated
 * inbox address for Reply-All self-filtering, and verifies inbox scopes.
 */
async function verifyGmailConnection(config) {
  const accessToken = await refreshGmailToken(config, true);
  if (!accessToken) {
    console.error('❌ [Gmail Diagnostic] Token refresh failed. Inbound email polling is offline.');
    return false;
  }

  try {
    const profileRes = await gmailFetchWithTimeout('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });

    if (!profileRes.ok) {
      const errText = await profileRes.text().catch(() => '');
      if (profileRes.status === 403) {
        console.error('❌ [Gmail Diagnostic] HTTP 403 INSUFFICIENT SCOPE. Your GMAIL_REFRESH_TOKEN only has send scope. Regenerate it with "https://www.googleapis.com/auth/gmail.modify" in Google OAuth Playground for polling.');
      } else {
        console.error(`❌ [Gmail Diagnostic] Profile check failed (${profileRes.status}): ${errText}`);
      }
      return false;
    }

    const profile = await profileRes.json();
    if (profile?.emailAddress && config?.gmail) {
      config.gmail.authenticatedEmail = String(profile.emailAddress).toLowerCase().trim();
    }
    console.log(`✅ [Gmail Diagnostic] Inbound & Outbound Gmail API verified for: ${profile.emailAddress}`);
    return true;
  } catch (err) {
    console.error('❌ [Gmail Diagnostic] Network Exception:', err.message);
    return false;
  }
}

/**
 * Extracts clean lowercase email addresses from any RFC-2822 header string or array.
 */
function parseEmailAddressList(rawInput) {
  if (!rawInput) return [];
  const joined = Array.isArray(rawInput) ? rawInput.join(', ') : String(rawInput);
  const matches = joined.match(/([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi);
  if (!matches) return [];
  return [...new Set(matches.map(e => e.toLowerCase().trim()))];
}

/**
 * Computes deduplicated CC list for Reply-All, excluding primary recipient & self inbox.
 */
function computeReplyAllCcList(emailPayload, primaryRecipient, selfEmail = DEFAULT_SELF_EMAIL) {
  const selfNorm = String(selfEmail || DEFAULT_SELF_EMAIL).toLowerCase().trim();
  const primaryNorm = String(primaryRecipient || '').toLowerCase().trim();

  const allCandidates = [
    ...parseEmailAddressList(emailPayload?.from),
    ...parseEmailAddressList(emailPayload?.to),
    ...parseEmailAddressList(emailPayload?.cc)
  ];

  return [...new Set(allCandidates)].filter(addr => {
    if (!addr) return false;
    if (addr === primaryNorm || addr === selfNorm) return false;
    if (/^(?:no-?reply|donotreply|mailer-daemon|postmaster)@/i.test(addr)) return false;
    return true;
  });
}

/**
 * Recursively extracts both plain-text and raw HTML bodies from Gmail MIME parts
 * so downstream gatekeepers can parse HTML-only vendor/client emails cleanly.
 */
function extractEmailBodies(payload) {
  if (!payload) return { plainText: '', htmlText: '' };

  const decodeB64Url = (data) => {
    if (!data) return '';
    try {
      const normalized = String(data).replace(/-/g, '+').replace(/_/g, '/');
      return Buffer.from(normalized, 'base64').toString('utf-8');
    } catch (err) {
      return '';
    }
  };

  const findPart = (parts, targetMime) => {
    if (!Array.isArray(parts)) return '';
    for (const p of parts) {
      if (String(p.mimeType || '').toLowerCase() === targetMime && p.body?.data) {
        const decoded = decodeB64Url(p.body.data);
        if (decoded) return decoded;
      }
      if (Array.isArray(p.parts) && p.parts.length > 0) {
        const nested = findPart(p.parts, targetMime);
        if (nested) return nested;
      }
    }
    return '';
  };

  let plainText = findPart(payload.parts, 'text/plain');
  let htmlText = findPart(payload.parts, 'text/html');

  if (!plainText && !htmlText && payload.body?.data) {
    const rootDecoded = decodeB64Url(payload.body.data);
    if (String(payload.mimeType || '').toLowerCase().includes('html')) {
      htmlText = rootDecoded;
    } else {
      plainText = rootDecoded;
    }
  }

  if (!plainText && htmlText) {
    plainText = htmlText
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  return { plainText: plainText.trim(), htmlText: htmlText.trim() };
}

/**
 * Legacy single-string helper retained for backward compatibility.
 */
function extractEmailBody(payload) {
  const { plainText } = extractEmailBodies(payload);
  return plainText;
}

/**
 * Polls unread inbox emails from the last 24 hours and routes them through
 * Titan OS's semantic gatekeeper callback with full CC & thread metadata.
 */
async function pollUnreadInboundEmails(config, onEmailCallback, processedGmailIds) {
  if (config?.gmail?.autoPollEnabled === false) {
    return { skipped: true, reason: 'autoPollEnabled is false' };
  }
  if (typeof onEmailCallback !== 'function') return;

  let accessToken = await refreshGmailToken(config, false);
  if (!accessToken) return;

  try {
    let listRes = await gmailFetchWithTimeout(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread%20in:inbox%20newer_than:1d&maxResults=10',
      { headers: { 'Authorization': `Bearer ${accessToken}` } }
    );

    if (listRes.status === 401) {
      accessToken = await refreshGmailToken(config, true);
      if (!accessToken) return;
      listRes = await gmailFetchWithTimeout(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread%20in:inbox%20newer_than:1d&maxResults=10',
        { headers: { 'Authorization': `Bearer ${accessToken}` } }
      );
    }

    if (!listRes.ok) {
      const errText = await listRes.text().catch(() => '');
      if (listRes.status === 403) {
        console.error('❌ [Gmail Poller] HTTP 403 INSUFFICIENT SCOPE: Regenerate GMAIL_REFRESH_TOKEN with "https://www.googleapis.com/auth/gmail.modify".');
      } else {
        console.error(`❌ [Gmail Poller] List messages failed (${listRes.status}): ${errText}`);
      }
      return;
    }

    const listData = await listRes.json();
    const messages = Array.isArray(listData?.messages) ? listData.messages : [];
    if (messages.length === 0) return;

    console.log(`[Gmail Poller] Found ${messages.length} unread inbox message(s). Inspecting...`);

    for (const msg of messages) {
      if (!msg?.id) continue;
      if (processedGmailIds && processedGmailIds.has(msg.id)) continue;

      if (processedGmailIds) {
        processedGmailIds.add(msg.id);
        if (processedGmailIds.size > 500) {
          const oldest = processedGmailIds.values().next().value;
          processedGmailIds.delete(oldest);
        }
      }

      try {
        const msgRes = await gmailFetchWithTimeout(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
          { headers: { 'Authorization': `Bearer ${accessToken}` } }
        );

        if (!msgRes.ok) {
          console.warn(`[Gmail Poller] Failed to fetch message ${msg.id} (${msgRes.status})`);
          if (processedGmailIds) processedGmailIds.delete(msg.id);
          continue;
        }

        const msgData = await msgRes.json();
        const headers = Array.isArray(msgData?.payload?.headers) ? msgData.payload.headers : [];
        const getHeader = (name) => {
          const target = name.toLowerCase();
          const found = headers.find(h => String(h?.name || '').toLowerCase() === target);
          return found?.value ? String(found.value).trim() : '';
        };

        const fromHeader = getHeader('From');
        const replyToHeader = getHeader('Reply-To');
        const toHeader = getHeader('To');
        const ccHeader = getHeader('Cc');
        const subjectHeader = getHeader('Subject') || 'Inbound Commercial Inquiry';
        const messageIdHeader = getHeader('Message-ID') || getHeader('Message-Id') || '';
        const referencesHeader = getHeader('References') || '';

        const { plainText, htmlText } = extractEmailBodies(msgData.payload);
        const bodyText = plainText || String(msgData.snippet || '').trim();

        await onEmailCallback({
          from: fromHeader,
          replyTo: replyToHeader,
          to: toHeader,
          cc: ccHeader,
          subject: subjectHeader,
          text: bodyText,
          html: htmlText,
          threadId: msgData.threadId || null,
          messageIdHeader: messageIdHeader || null,
          referencesHeader: referencesHeader || null
        });

        await gmailFetchWithTimeout(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/modify`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ removeLabelIds: ['UNREAD'] })
          }
        ).catch(modErr => console.warn(`[Gmail Poller] Could not mark ${msg.id} read:`, modErr.message));
      } catch (innerErr) {
        if (processedGmailIds) processedGmailIds.delete(msg.id);
        console.warn(`[Gmail Poller] Error processing Gmail ID ${msg.id}:`, innerErr.message);
      }
    }
  } catch (err) {
    console.error('[Gmail Poller] Exception:', err.message);
  }
}

/**
 * Constructs an RFC-2822 MIME-compliant email (with optional CC & Gmail thread
 * continuity) and dispatches it via the Gmail REST API.
 */
async function sendOutboundEmail(config, toEmail, subject, bodyText, options = {}) {
  let accessToken = await refreshGmailToken(config, false);
  if (!accessToken) {
    console.error('[Gmail Transport] Failed to retrieve valid access token. Aborting dispatch.');
    return false;
  }

  const primaryTo = parseEmailAddressList(toEmail)[0] || String(toEmail || '').trim();
  if (!primaryTo) {
    console.error('[Gmail Transport] Missing primary To recipient.');
    return false;
  }

  const { authenticatedEmail: selfEmail } = resolveGmailCredentials(config);
  const cleanCcList = parseEmailAddressList(options?.cc).filter(
    addr => addr && addr !== primaryTo.toLowerCase() && addr !== selfEmail
  );

  const cleanSubject = String(subject || 'Re: Bounce Padel Commercial Inquiry').replace(/[\r\n]+/g, ' ').trim();
  const utf8Subject = `=?utf-8?B?${Buffer.from(cleanSubject, 'utf-8').toString('base64')}?=`;

  const messageParts = [`To: ${primaryTo}`];
  if (cleanCcList.length > 0) {
    messageParts.push(`Cc: ${cleanCcList.join(', ')}`);
  }
  messageParts.push(`Subject: ${utf8Subject}`);

  if (options?.inReplyTo) {
    const cleanReplyId = String(options.inReplyTo).replace(/[\r\n]+/g, '').trim();
    if (cleanReplyId) {
      messageParts.push(`In-Reply-To: ${cleanReplyId}`);
      const cleanRefs = String(options.references || '').replace(/[\r\n]+/g, ' ').trim();
      const combinedRefs = cleanRefs
        ? (cleanRefs.includes(cleanReplyId) ? cleanRefs : `${cleanRefs} ${cleanReplyId}`)
        : cleanReplyId;
      messageParts.push(`References: ${combinedRefs}`);
    }
  }

  messageParts.push(
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    String(bodyText || '')
  );

  const rawMessage = Buffer.from(messageParts.join('\r\n'), 'utf-8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const dispatchRequest = async (token, includeThreadId) => {
    const bodyPayload = { raw: rawMessage };
    if (includeThreadId && options?.threadId) {
      bodyPayload.threadId = String(options.threadId).trim();
    }
    return await gmailFetchWithTimeout('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(bodyPayload)
    });
  };

  try {
    let res = await dispatchRequest(accessToken, Boolean(options?.threadId));

    if (res.status === 401) {
      accessToken = await refreshGmailToken(config, true);
      if (!accessToken) return false;
      res = await dispatchRequest(accessToken, Boolean(options?.threadId));
    }

    if (!res.ok && options?.threadId && (res.status === 400 || res.status === 404)) {
      console.warn(`[Gmail Transport] threadId ${options.threadId} rejected (${res.status}). Retrying standalone send...`);
      res = await dispatchRequest(accessToken, false);
    }

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      console.error(`[Gmail Transport] Dispatch API rejected payload (${res.status}):`, err);
      return false;
    }

    const ccLog = cleanCcList.length > 0 ? ` | CC: ${cleanCcList.join(', ')}` : '';
    console.log(`[Gmail Transport] Successfully dispatched email to: ${primaryTo}${ccLog}`);
    return true;
  } catch (err) {
    console.error('[Gmail Transport] Network/API Exception during dispatch:', err.message);
    return false;
  }
}

module.exports = {
  refreshGmailToken,
  verifyGmailConnection,
  parseEmailAddressList,
  computeReplyAllCcList,
  extractEmailBodies,
  extractEmailBody,
  pollUnreadInboundEmails,
  sendOutboundEmail
};
