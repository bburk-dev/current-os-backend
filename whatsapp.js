// === START OF WHATSAPP.JS CHUNK 1 OF 4 ===
const WA_RX_END = String.fromCharCode(36);
/**
 * TITAN OS V6.5.7 — ENTERPRISE WHATSAPP TRANSPORT, CO-BRANDED PARTNER × BPC JOY CANNON,
 *                   FOREGROUND-SPEECH vs. BACKGROUND-RADIO LANGUAGE GUARD (6-LANG MIRROR),
 *                   MULTIMODAL BILLABLE SITE-VARIANCE CAPTURE, 780-CHAR COLD OPS PACKING,
 *                   RAM-CACHED HERO BUFFER MEDIA-ID UPLOAD, 4-QUADRANT MAPEI 2K PU WHISPER,
 *                   AMERICA/TORONTO FISCAL CLOCK LOCK & ZERO-LLM /CLINIC TELEMETRY HOOKS
 * Module: whatsapp.js (CHUNK 1 OF 4)
 * Purpose: Webhooks, 12s Burst Debouncing, Flash-First NLP Intent Routing,
 *          America/Toronto Fiscal Year-End Date & Clock Lock (Zero Post-7PM EST Rollover),
 *          UTF-8 Mojibake Sanitizer, Zero-LLM /clinic Telemetry Counters (metrics.js),
 *          Supabase-Backed 24-Hour Customer Service Window State (whatsapp_window_state),
 *          Durable Worker Site Bindings (persistWorkerBindingToSupabase / persistDurableWorkerBinding /
 *          clearDurableWorkerBinding / recoverDurableWorkerBinding),
 *          Direct RAM-Buffer + URL Meta /media Header Pre-Uploader (MAID-v25 aware),
 *          Durable 3-Day Crew Pin Ledger, and Adaptive 10-Min Pro->Flash Circuit Breaker.
 */

const crypto = require('crypto');
const fs = require('fs');
const https = require('https');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

let metrics = null;
try {
  metrics = require('./metrics');
} catch (e) {
  metrics = null;
}

const ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}' + WA_RX_END);
const TRAILING_SLASH_RX = new RegExp('/+' + WA_RX_END);
const JSON_FENCE_START_RX = new RegExp('^```json\\s*', 'i');
const JSON_FENCE_END_RX = new RegExp('```\\s*' + WA_RX_END, 'i');
const DEFAULT_FALLBACK_COURT_IMAGE_URL = 'https://images.unsplash.com/photo-1698246479704-aebc2fdfbc02?q=80&w=600&auto=format&fit=crop';

/**
 * Fiscal Year-End & Timezone-Safe `America/Toronto` Date Helper (V6.5.7 Section 1A):
 * Prevents post-7:00 PM EST UTC rollover (`new Date().toISOString().split('T')[0]`) from
 * shifting Dec 31 evening check-ins, Supabase media paths, or scheduled dates into `2027-01-01`.
 */
function getTorontoWaDateIso(epochOrDate = null) {
  try {
    const d = (epochOrDate !== null && epochOrDate !== undefined) ? new Date(epochOrDate) : new Date();
    if (!Number.isFinite(d.getTime())) {
      return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    }
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  } catch (e) {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * UTF-8 Double-Encoding / Mojibake Sanitizer:
 * Repairs Latin-1-misdecoded UTF-8 sequences (`Ã©` -> `é`, `Ã—` -> `×`, `â€”` -> `—`) while
 * leaving valid Unicode emojis, box-drawing bars, and French/Spanish accents untouched.
 */
function sanitizeWaUtf8Text(rawInput = '') {
  const s = String(rawInput ?? '');
  if (!s) return '';
  if (!/[\u00C2-\u00F4][\u0080-\u00BF]/.test(s)) {
    return s;
  }
  try {
    const repaired = Buffer.from(s, 'latin1').toString('utf8');
    if (!repaired.includes('\uFFFD')) {
      return repaired;
    }
  } catch (e) {}
  return s;
}

function recordWaMetric(metricName, count = 1) {
  try {
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric(metricName, count);
    }
  } catch (e) {}
}

function stripJsonCodeFences(raw) {
  return String(raw || '')
    .replace(JSON_FENCE_START_RX, '')
    .replace(JSON_FENCE_END_RX, '')
    .trim();
}

/**
 * Tail-preserving 20-character Meta interactive button title formatter.
 * Ensures trailing court identifiers ("North Padel Club Court 1" -> "North Padel…Ct 1")
 * never get clipped off when Meta enforces its 20-char interactive button title ceiling.
 */
function formatSafeButtonTitle(rawTitle, maxLen = 20) {
  const clean = sanitizeWaUtf8Text(String(rawTitle || 'Select')).replace(/\s+/g, ' ').trim();
  if (!clean) return 'Select';
  if (clean.length <= maxLen) return clean;

  const courtTailMatch = clean.match(/^(.*?)\s+(?:court|ct|cancha|pista|terrain)\s*#?\s*(\d{1,2}[A-Za-z]?)$/i);
  if (courtTailMatch) {
    const tail = ' Ct ' + courtTailMatch[2];
    const headBudget = maxLen - tail.length - 1;
    if (headBudget >= 4) {
      return courtTailMatch[1].trim().slice(0, headBudget).trim() + '…' + tail;
    }
  }

  const trailingNumMatch = clean.match(/^(.*?)\s+(#?\d{1,3}[A-Za-z]?)$/);
  if (trailingNumMatch) {
    const tail = ' ' + trailingNumMatch[2];
    const headBudget = maxLen - tail.length - 1;
    if (headBudget >= 4) {
      return trailingNumMatch[1].trim().slice(0, headBudget).trim() + '…' + tail;
    }
  }

  return clean.slice(0, maxLen).trim();
}

// ====================================================================
// 0. GLOBAL UTILITIES (BACKOFF, NATIVE HTTPS BUFFER, PRO/FLASH & E.164)
// ====================================================================

const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000;
let proCircuitOpenUntil = 0;

function isProCircuitOpen() {
  return Date.now() < proCircuitOpenUntil;
}

function tripProCircuit(reason) {
  proCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
  recordWaMetric('gemini_flash_failovers', 1);
  console.warn('[Gemini Circuit Breaker] Tripped gemini-2.5-pro cooldown for 10m (' + reason + '). Routing directly to gemini-2.5-flash.');
}

async function fetchWithExponentialBackoff(url, options = {}, retries = 2, timeoutMs = 45000) {
  const safeUrl = String(url).split('?')[0];
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) return res;

      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        return res;
      }

      if (attempt === retries) return res;
      throw new Error('HTTP ' + res.status);
    } catch (err) {
      clearTimeout(timer);
      if (attempt === retries) throw err;
      const delay = 1000 * Math.pow(2, attempt);
      console.warn('[Network Retry] Attempt ' + (attempt + 1) + ' failed for ' + safeUrl + ' (' + err.message + '). Retrying in ' + delay + 'ms...');
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

function postRawHttpsBuffer(targetUrl, headersObj = {}, bodyBuffer, timeoutMs = 35000) {
  return new Promise((resolve, reject) => {
    try {
      const parsed = new URL(targetUrl);
      const payloadBuf = Buffer.isBuffer(bodyBuffer)
        ? bodyBuffer
        : Buffer.from(bodyBuffer || '');

      const reqHeaders = {
        ...headersObj,
        'Content-Length': payloadBuf.length
      };

      const req = https.request(
        {
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port || 443,
          path: parsed.pathname + parsed.search,
          method: 'POST',
          headers: reqHeaders
        },
        (res) => {
          const chunks = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 0,
              bodyText: text
            });
          });
        }
      );

      req.setTimeout(timeoutMs, () => {
        req.destroy(new Error('HTTPS upload timeout after ' + timeoutMs + 'ms'));
      });
      req.on('error', (err) => reject(err));
      req.write(payloadBuf);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}

function buildWaMultipartBuffer(parts = [], boundary = 'TitanWaBoundary' + crypto.randomUUID().replace(/-/g, '')) {
  const chunks = [];
  for (const part of parts) {
    chunks.push(Buffer.from('--' + boundary + '\r\n', 'utf8'));
    chunks.push(Buffer.from(part.headers.join('\r\n') + '\r\n\r\n', 'utf8'));
    chunks.push(Buffer.isBuffer(part.body) ? part.body : Buffer.from(String(part.body || ''), 'utf8'));
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }
  chunks.push(Buffer.from('--' + boundary + '--\r\n', 'utf8'));
  return { boundary, buffer: Buffer.concat(chunks) };
}

function detectHeaderImageMimeFromMagicBytes(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 512) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  return null;
}

const uploadedMetaHeaderMediaCache = new Map();
const recentHeroBuffersByUrl = new Map(); // signedUrl -> { buffer, mimeType, cachedAtMs }
const META_HEADER_MEDIA_TTL_MS = 15 * 60 * 1000;

/**
 * Caches freshly spliced or uploaded JPEG/PNG hero buffers in RAM by their signed Vault URL
 * (and registers them onto `config.registerSiteBatchHeroMedia` when available) so immediate
 * Joy Cannon cold-template `media_id` uploads skip redundant HTTPS re-downloads from Supabase!
 */
function rememberHeroImageBufferForUrl(imageUrl, imgBuf, siteId = null, config = null) {
  try {
    if (!imageUrl || !Buffer.isBuffer(imgBuf)) return;
    const mimeType = detectHeaderImageMimeFromMagicBytes(imgBuf);
    if (!mimeType) return;

    const now = Date.now();
    for (const [u, entry] of recentHeroBuffersByUrl.entries()) {
      if (now - (entry.cachedAtMs || 0) > META_HEADER_MEDIA_TTL_MS) {
        recentHeroBuffersByUrl.delete(u);
      }
    }
    recentHeroBuffersByUrl.set(String(imageUrl).trim(), {
      buffer: imgBuf,
      mimeType,
      cachedAtMs: now
    });

    if (siteId && typeof config?.registerSiteBatchHeroMedia === 'function') {
      config.registerSiteBatchHeroMedia(siteId, { jpegBuffer: imgBuf, imageUrl: String(imageUrl).trim() });
    }
  } catch (e) {}
}

async function uploadRemoteImageToMetaMediaId(config, imageUrl, explicitBuffer = null) {
  if ((!imageUrl && !Buffer.isBuffer(explicitBuffer)) || !config?.meta?.phoneNumberId || !config?.meta?.accessToken) {
    return null;
  }

  const cleanUrlKey = String(imageUrl || '').trim();
  const ramHero = (!Buffer.isBuffer(explicitBuffer) && cleanUrlKey)
    ? recentHeroBuffersByUrl.get(cleanUrlKey)
    : null;
  const preloadedBuf = Buffer.isBuffer(explicitBuffer)
    ? explicitBuffer
    : (ramHero && (Date.now() - ramHero.cachedAtMs < META_HEADER_MEDIA_TTL_MS) ? ramHero.buffer : null);

  if (typeof config.uploadBufferToMetaMediaId === 'function') {
    try {
      const viaServerBridge = await config.uploadBufferToMetaMediaId(
        config,
        preloadedBuf,
        'image/jpeg',
        'joy_cannon_header.jpg',
        cleanUrlKey || null,
        cleanWabaId(config) || null
      );
      if (viaServerBridge) return String(viaServerBridge);
    } catch (e) {}
  }

  const now = Date.now();
  for (const [k, v] of uploadedMetaHeaderMediaCache.entries()) {
    if (now > v.expiresAtMs) uploadedMetaHeaderMediaCache.delete(k);
  }
  const cacheKey = cleanUrlKey ? (String(config.meta.phoneNumberId) + '|' + cleanUrlKey) : null;
  if (cacheKey) {
    const cached = uploadedMetaHeaderMediaCache.get(cacheKey);
    if (cached && now < cached.expiresAtMs) {
      return cached.mediaId;
    }
  }

  try {
    let imgBuf = preloadedBuf;
    if (!imgBuf && cleanUrlKey) {
      const imgRes = await fetchWithExponentialBackoff(cleanUrlKey, {
        headers: { 'User-Agent': 'TitanOS/6.5.7', 'Accept': 'image/jpeg,image/png' }
      }, 1, 15000);
      if (!imgRes || !imgRes.ok) return null;
      imgBuf = Buffer.from(await imgRes.arrayBuffer());
    }
    const mimeType = detectHeaderImageMimeFromMagicBytes(imgBuf);
    if (!mimeType) {
      console.warn('[Template Header Media] Payload did not match JPEG/PNG magic bytes (' + (imgBuf ? imgBuf.length : 0) + 'B).');
      return null;
    }
    const ext = mimeType === 'image/png' ? 'png' : 'jpg';

    const wabaId = cleanWabaId(config);
    const v25Base = String(config?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(TRAILING_SLASH_RX, '');
    const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');

    const targets = [
      ...(wabaId ? [{ url: v25Base + '/' + config.meta.phoneNumberId + '/media', includeMaid: true }] : []),
      { url: graphBase + '/' + config.meta.phoneNumberId + '/media', includeMaid: false }
    ];

    for (const ep of targets) {
      const formParts = [
        {
          headers: ['Content-Disposition: form-data; name="messaging_product"'],
          body: 'whatsapp'
        },
        ...(ep.includeMaid && wabaId
          ? [{
              headers: ['Content-Disposition: form-data; name="messaging_account_id"'],
              body: wabaId
            }]
          : []),
        {
          headers: ['Content-Disposition: form-data; name="type"'],
          body: mimeType
        },
        {
          headers: [
            'Content-Disposition: form-data; name="file"; filename="joy_cannon_header.' + ext + '"',
            'Content-Type: ' + mimeType,
            'Content-Transfer-Encoding: binary'
          ],
          body: imgBuf
        }
      ];

      const { boundary, buffer } = buildWaMultipartBuffer(formParts);
      const upRes = await postRawHttpsBuffer(
        ep.url,
        {
          'Authorization': 'Bearer ' + config.meta.accessToken,
          'Content-Type': 'multipart/form-data; boundary=' + boundary
        },
        buffer,
        20000
      ).catch(() => null);

      if (upRes && upRes.ok) {
        const parsed = JSON.parse(upRes.bodyText || '{}');
        if (parsed?.id) {
          const mediaIdStr = String(parsed.id);
          if (cacheKey) {
            uploadedMetaHeaderMediaCache.set(cacheKey, {
              mediaId: mediaIdStr,
              expiresAtMs: Date.now() + META_HEADER_MEDIA_TTL_MS
            });
          }
          console.log('[Template Header Media] Uploaded Joy Cannon header image -> mediaId=' + mediaIdStr);
          return mediaIdStr;
        }
      }
    }
  } catch (err) {
    console.warn('[Template Header Media] Exception:', err.message);
  }
  return null;
}

/**
 * Ensures an IMAGE-header template ALWAYS gets a valid pre-uploaded Meta `media_id`
 * before falling back to a raw link, cascading from the court keyframe URL/buffer to the
 * clean fallback court hero URL if the signed Vault URL fetch fails.
 */
async function resolveGuaranteedHeaderMediaId(config, primaryImageUrl, explicitBuffer = null) {
  const defaultHero = config?.meta?.defaultHeroImageUrl || DEFAULT_FALLBACK_COURT_IMAGE_URL;
  if (primaryImageUrl || Buffer.isBuffer(explicitBuffer)) {
    const primaryId = await uploadRemoteImageToMetaMediaId(config, primaryImageUrl, explicitBuffer);
    if (primaryId) return primaryId;
  }
  if (defaultHero && defaultHero !== primaryImageUrl) {
    const fallbackId = await uploadRemoteImageToMetaMediaId(config, defaultHero, null);
    if (fallbackId) return fallbackId;
  }
  return null;
}

function buildGeminiCandidateUrls(config, retries, timeoutMs, preferFlash = false) {
  const apiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
  const baseEndpoint = String(config?.gemini?.endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent').trim();
  const proEndpoint = baseEndpoint;
  const flashEndpoint = baseEndpoint.includes('gemini-2.5-pro')
    ? baseEndpoint.replace('gemini-2.5-pro', 'gemini-2.5-flash')
    : baseEndpoint.replace(/gemini-[^:]+/, 'gemini-2.5-flash');

  const proCandidate = {
    label: 'gemini-2.5-pro',
    url: proEndpoint + '?key=' + apiKey,
    retries: 0,
    timeoutMs: Math.min(timeoutMs, 18000)
  };
  const flashCandidate = {
    label: 'gemini-2.5-flash',
    url: flashEndpoint + '?key=' + apiKey,
    retries: Math.max(1, retries),
    timeoutMs
  };

  const candidates = [];

  if (preferFlash) {
    candidates.push(flashCandidate);
    if (!isProCircuitOpen()) candidates.push(proCandidate);
    return candidates;
  }

  if (!isProCircuitOpen()) {
    candidates.push(proCandidate);
  }
  candidates.push(flashCandidate);
  return candidates;
}

async function callGeminiFastJson(config, payload, retries = 2, timeoutMs = 45000, preferFlash = true) {
  const cleanPayload = {
    ...payload,
    generationConfig: {
      ...(payload.generationConfig || {}),
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };
  delete cleanPayload.generationConfig.thinkingConfig;

  const bodyStr = JSON.stringify(cleanPayload);
  const candidates = buildGeminiCandidateUrls(config, retries, timeoutMs, preferFlash);

  let lastRes = null;
  let lastErr = null;

  for (const candidate of candidates) {
    try {
      const res = await fetchWithExponentialBackoff(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr
      }, candidate.retries, candidate.timeoutMs);

      if (res && res.ok) {
        if (candidate.label === 'gemini-2.5-pro' && proCircuitOpenUntil !== 0) {
          proCircuitOpenUntil = 0;
        }
        return res;
      }

      lastRes = res;
      const status = res ? res.status : 'NET';
      if (candidate.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
        tripProCircuit('HTTP ' + status);
      } else {
        console.warn('[Gemini FastJSON] ' + candidate.label + ' returned HTTP ' + status + '. Cascading to next model...');
      }
    } catch (err) {
      lastErr = err;
      if (candidate.label === 'gemini-2.5-pro') {
        tripProCircuit(err.message || 'Timeout');
      } else {
        console.warn('[Gemini FastJSON] ' + candidate.label + ' exception (' + err.message + ').');
      }
    }
  }

  if (lastRes) return lastRes;
  throw lastErr || new Error('All Gemini endpoints unavailable');
}

const INTL_TRUNK_ZERO_RX = new RegExp('^(44|33|49|31|32|41|43|46|48|351|353|358)0(\\d{7,11})' + WA_RX_END);

function normalizeE164Phone(raw) {
  try {
    if (raw === null || raw === undefined) return '';
    const str = String(raw).trim();
    if (!str) return '';

    const hasExplicitPlus = str.startsWith('+');
    const hasDoubleZeroPrefix = !hasExplicitPlus && str.startsWith('00');

    let digits = str.replace(/\D/g, '');
    if (!digits) return '';

    if (hasDoubleZeroPrefix && digits.startsWith('00')) {
      digits = digits.slice(2);
    }

    digits = digits.replace(INTL_TRUNK_ZERO_RX, (_, p1, p2) => p1 + p2);

    if (!hasExplicitPlus && !hasDoubleZeroPrefix && digits.length === 10) {
      digits = '1' + digits;
    }

    return digits;
  } catch (err) {
    console.warn('[Phone Normalizer] Fallback on invalid input:', err?.message || err);
    return '';
  }
}

// ====================================================================
// 1. IN-MEMORY DEBOUNCERS (12S BURST COALESCER), 24H WINDOW STATE, REPLAY QUEUE & PIN LEDGERS
// ====================================================================
const mediaDebounceQueues = new Map();
const DEBOUNCE_DELAY_MS = 12000; // 12s burst coalescer for multi-angle court video sweeps & 2-photo receipt bursts
const lastDroppedCoordinates = new Map();
const userActiveSiteMap = new Map();
const dailyEasterEggTracker = new Map();
const resolvedTemplateShapeCache = new Map();
const siteCumulativeGatesMap = new Map();

const lastInboundByPhone = new Map();
const SAFE_24H_WINDOW_MS = 23 * 60 * 60 * 1000;
let windowStateHydrated = false;

const recentOutboundByWamid = new Map();
const RECENT_OUTBOUND_TTL_MS = 15 * 60 * 1000;

function pruneRecentOutboundWamids() {
  const now = Date.now();
  for (const [wamid, entry] of recentOutboundByWamid.entries()) {
    if (now - (entry.createdAtMs || 0) > RECENT_OUTBOUND_TTL_MS) {
      recentOutboundByWamid.delete(wamid);
    }
  }
}

function registerOutboundWamidForReplay(wamid, toPhone, title, details, allowReplay = true, fullTextForAutoDrop = null) {
  if (!wamid || !toPhone) return;
  pruneRecentOutboundWamids();
  recentOutboundByWamid.set(String(wamid).trim(), {
    to: normalizeE164Phone(toPhone),
    title: sanitizeWaUtf8Text(String(title || 'Operations Update')).trim().slice(0, 100),
    details: sanitizeWaUtf8Text(String(details || '')).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, 780),
    fullTextForAutoDrop: fullTextForAutoDrop ? sanitizeWaUtf8Text(String(fullTextForAutoDrop)).slice(0, 4000) : null,
    allowReplay: Boolean(allowReplay),
    replayed: false,
    deliveredOrRead: false,
    createdAtMs: Date.now()
  });
}

function markOutboundWamidDeliveredOrRead(wamid) {
  if (!wamid) return;
  const entry = recentOutboundByWamid.get(String(wamid).trim());
  if (entry) {
    entry.deliveredOrRead = true;
    entry.allowReplay = false;
  }
}

async function hydrateWindowStatesFromSupabase(config, force = false) {
  if (windowStateHydrated && !force) return lastInboundByPhone.size;
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return 0;

  const tableName = config.supabase.tableWindowState || 'whatsapp_window_state';
  try {
    const cutoffIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const url = config.supabase.url + '/rest/v1/' + tableName + '?last_inbound_at=gte.' + encodeURIComponent(cutoffIso) + '&select=phone_e164,last_inbound_at&limit=500';
    const res = await fetchWithExponentialBackoff(url, {
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
        'Accept': 'application/json'
      }
    }, 1, 10000);

    if (!res || !res.ok) {
      const errTxt = res ? await res.text().catch(() => '') : 'Network error';
      console.warn('[24h Window Hydrate] Supabase HTTP ' + (res ? res.status : 'NET') + ' on ' + tableName + ': ' + errTxt.slice(0, 140));
      return lastInboundByPhone.size;
    }

    const rows = await res.json();
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const clean = normalizeE164Phone(row?.phone_e164);
        const ts = row?.last_inbound_at ? new Date(row.last_inbound_at).getTime() : NaN;
        if (clean && Number.isFinite(ts)) {
          const existing = lastInboundByPhone.get(clean) || 0;
          if (ts > existing) lastInboundByPhone.set(clean, ts);
        }
      }
    }
    windowStateHydrated = true;
    console.log('[24h Window Hydrate] Hydrated ' + lastInboundByPhone.size + ' active WhatsApp window state(s) from Supabase.');
    return lastInboundByPhone.size;
  } catch (err) {
    console.warn('[24h Window Hydrate] Warning:', err.message);
    return lastInboundByPhone.size;
  }
}

async function recordInboundWindowOpen(config, rawPhone, inboundTimestampMs = Date.now()) {
  const cleanDigits = normalizeE164Phone(rawPhone);
  if (!cleanDigits) return false;

  const safeMs = Number.isFinite(Number(inboundTimestampMs)) && Number(inboundTimestampMs) > 0
    ? Number(inboundTimestampMs)
    : Date.now();

  lastInboundByPhone.set(cleanDigits, safeMs);
  if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
    lastInboundByPhone.set(cleanDigits.slice(1), safeMs);
  }

  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return true;
  const tableName = config.supabase.tableWindowState || 'whatsapp_window_state';
  const isoTs = new Date(safeMs).toISOString();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(config.supabase.url + '/rest/v1/' + tableName + '?on_conflict=phone_e164', {
      method: 'POST',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        phone_e164: cleanDigits,
        last_inbound_at: isoTs,
        updated_at: new Date().toISOString()
      }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[24h Window Persist] HTTP ' + res.status + ' on ' + tableName + ': ' + txt.slice(0, 120));
      return false;
    }
    return true;
  } catch (err) {
    clearTimeout(timer);
    console.warn('[24h Window Persist] Exception:', err.message);
    return false;
  }
}

function getLastInboundTimestampMs(rawPhone) {
  const cleanDigits = normalizeE164Phone(rawPhone);
  if (!cleanDigits) return 0;
  const direct = lastInboundByPhone.get(cleanDigits) || 0;
  if (direct > 0) return direct;
  if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
    return lastInboundByPhone.get(cleanDigits.slice(1)) || 0;
  }
  return 0;
}

function isWithin24hWindow(rawPhone, windowDurationMs = SAFE_24H_WINDOW_MS) {
  const lastTs = getLastInboundTimestampMs(rawPhone);
  if (!lastTs) return false;
  const ageMs = Date.now() - lastTs;
  return ageMs >= -60000 && ageMs < windowDurationMs;
}

const wabaTemplateSchemaCache = {
  discoveredWabaId: '',
  verifiedOwningWaba: false,
  mismatchNote: '',
  fetchedAtMs: 0,
  templates: []
};
const WABA_TEMPLATE_CACHE_TTL_MS = 15 * 60 * 1000;

const siteWorkerPinDaysMap = new Map();
const workerMaintenanceArrivalMap = new Map();
const workerWeeklyMaintHoursMap = new Map();

function getIsoWeekKey(dateObj = new Date()) {
  const torontoIso = getTorontoWaDateIso(dateObj);
  const [yr, mo, dy] = torontoIso.split('-').map(Number);
  const d = new Date(Date.UTC(yr, mo - 1, dy));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return String(d.getUTCFullYear()) + '-W' + String(weekNo).padStart(2, '0');
}

async function persistWorkerBindingToSupabase(config, phone, siteId, workerId = null, pinDaysArr = []) {
  const cleanDigits = normalizeE164Phone(phone);
  if (!cleanDigits) return false;

  // Support passing siteId = null/empty as an explicit unbind
  if (!siteId) {
    return await clearDurableWorkerBinding(config, cleanDigits);
  }

  userActiveSiteMap.set(cleanDigits, siteId);
  if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
    userActiveSiteMap.set(cleanDigits.slice(1), siteId);
  }

  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return false;

  const bindingTable = config.supabase.tableWorkerBindings || 'worker_site_bindings';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(config.supabase.url + '/rest/v1/' + bindingTable + '?on_conflict=phone_e164', {
      method: 'POST',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        phone_e164: cleanDigits,
        site_id: siteId,
        worker_id: workerId || null,
        pin_days: Array.isArray(pinDaysArr) ? pinDaysArr : [],
        updated_at: new Date().toISOString()
      }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[Durable Binding] Supabase upsert HTTP ' + res.status + ' on ' + bindingTable + ': ' + txt.slice(0, 120));
      return false;
    }
    return true;
  } catch (err) {
    clearTimeout(timer);
    console.warn('[Durable Binding] Supabase write exception:', err.message);
    return false;
  }
}

// Explicit alias expected by `server.js` cross-city receipt drift & `/checkin` flows
async function persistDurableWorkerBinding(config, phone, siteId, workerId = null, pinDaysArr = []) {
  return await persistWorkerBindingToSupabase(config, phone, siteId, workerId, pinDaysArr);
}

/**
 * Atomically clears RAM court binding, stale dropped GPS coordinates, AND the durable
 * Supabase `worker_site_bindings` row so `/checkout` or cross-city travel drift cannot
 * resurrect a stale court after a Render restart.
 */
async function clearDurableWorkerBinding(config, phone) {
  const cleanDigits = normalizeE164Phone(phone);
  if (!cleanDigits) return false;

  userActiveSiteMap.delete(cleanDigits);
  lastDroppedCoordinates.delete(cleanDigits);
  lastDroppedCoordinates.delete(String(phone || ''));
  if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
    const tenDigit = cleanDigits.slice(1);
    userActiveSiteMap.delete(tenDigit);
    lastDroppedCoordinates.delete(tenDigit);
  }

  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return true;
  const bindingTable = config.supabase.tableWorkerBindings || 'worker_site_bindings';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const candidates = [cleanDigits];
    if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) candidates.push(cleanDigits.slice(1));
    const inFilter = candidates.map(c => '"' + c + '"').join(',');
    const url = config.supabase.url + '/rest/v1/' + bindingTable + '?phone_e164=in.(' + encodeURIComponent(inFilter) + ')';
    const res = await fetch(url, {
      method: 'DELETE',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey
      },
      signal: controller.signal
    });
    clearTimeout(timer);
    return Boolean(res && res.ok);
  } catch (err) {
    clearTimeout(timer);
    console.warn('[Durable Binding Clear] Supabase delete warning:', err.message);
    return false;
  }
}

async function recoverDurableWorkerBinding(config, phone) {
  const cleanDigits = normalizeE164Phone(phone);
  if (!cleanDigits) return null;

  if (userActiveSiteMap.has(cleanDigits)) return userActiveSiteMap.get(cleanDigits);
  if (cleanDigits.length === 11 && cleanDigits.startsWith('1') && userActiveSiteMap.has(cleanDigits.slice(1))) {
    return userActiveSiteMap.get(cleanDigits.slice(1));
  }

  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return null;
  const bindingTable = config.supabase.tableWorkerBindings || 'worker_site_bindings';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const candidates = [cleanDigits];
    if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) candidates.push(cleanDigits.slice(1));
    const inFilter = candidates.map(c => '"' + c + '"').join(',');
    const url = config.supabase.url + '/rest/v1/' + bindingTable + '?phone_e164=in.(' + encodeURIComponent(inFilter) + ')&select=site_id,worker_id,pin_days&order=updated_at.desc&limit=1';
    const res = await fetch(url, {
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
        'Accept': 'application/json'
      },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (row?.site_id) {
      userActiveSiteMap.set(cleanDigits, row.site_id);
      if (row.worker_id && Array.isArray(row.pin_days) && row.pin_days.length > 0) {
        if (!siteWorkerPinDaysMap.has(row.site_id)) siteWorkerPinDaysMap.set(row.site_id, new Map());
        const sMap = siteWorkerPinDaysMap.get(row.site_id);
        if (!sMap.has(row.worker_id)) sMap.set(row.worker_id, new Set());
        row.pin_days.filter(d => ISO_DATE_RX.test(String(d))).forEach(d => sMap.get(row.worker_id).add(String(d)));
      }
      return row.site_id;
    }
  } catch (err) {
    clearTimeout(timer);
    console.warn('[Durable Binding] Supabase recovery warning:', err.message);
  }
  return null;
}

function hydrateSitePinLedgerFromRecord(site) {
  if (!site || !site.id) return new Map();
  if (!siteWorkerPinDaysMap.has(site.id)) {
    siteWorkerPinDaysMap.set(site.id, new Map());
  }
  const siteMap = siteWorkerPinDaysMap.get(site.id);

  try {
    const rawBlob = String(site.fields?.['Notes'] || '') + '\n' + String(site.fields?.['Last Note'] || '');
    const tagMatches = [...rawBlob.matchAll(/\[PIN_LEDGER:([^\]]+)\]/g)];
    for (const m of tagMatches) {
      const entries = String(m[1] || '').split(';').map(s => s.trim()).filter(Boolean);
      for (const entry of entries) {
        const [workerId, datesCsv] = entry.split('=');
        if (!workerId || !datesCsv) continue;
        if (!siteMap.has(workerId)) siteMap.set(workerId, new Set());
        const setRef = siteMap.get(workerId);
        datesCsv.split(',').map(d => d.trim()).filter(d => ISO_DATE_RX.test(d)).forEach(d => setRef.add(d));
      }
    }
  } catch (err) {
    console.warn('[Pin Ledger Hydrate Warning]:', err.message);
  }

  return siteMap;
}

function serializeSitePinLedgerTag(siteId) {
  const siteMap = siteWorkerPinDaysMap.get(siteId);
  if (!siteMap || siteMap.size === 0) return '';
  const parts = [];
  for (const [workerId, dateSet] of siteMap.entries()) {
    if (!dateSet || dateSet.size === 0) continue;
    const sorted = [...dateSet].sort().slice(-14);
    parts.push(workerId + '=' + sorted.join(','));
  }
  return parts.length > 0 ? '[PIN_LEDGER:' + parts.join(';') + ']' : '';
}

function recordWorkerSitePinDay(site, workerId, isoDate = null) {
  if (!site?.id || !workerId) return 0;
  const siteMap = hydrateSitePinLedgerFromRecord(site);
  if (!siteMap.has(workerId)) {
    siteMap.set(workerId, new Set());
  }
  const today = isoDate || getTorontoWaDateIso();
  siteMap.get(workerId).add(today);
  return siteMap.get(workerId).size;
}

function getSitePinDaysPlainObject(site) {
  const siteMap = hydrateSitePinLedgerFromRecord(site);
  const out = {};
  for (const [wId, setRef] of siteMap.entries()) {
    out[wId] = [...setRef];
  }
  return out;
}

function getWorkerWeeklyMaintHours(workerId) {
  if (!workerId) return 0;
  const key = workerId + '_' + getIsoWeekKey(new Date());
  return Number((workerWeeklyMaintHoursMap.get(key) || 0).toFixed(2));
}

function addWorkerWeeklyMaintHours(workerId, hoursDelta) {
  if (!workerId || !Number.isFinite(hoursDelta) || hoursDelta <= 0) return 0;
  const key = workerId + '_' + getIsoWeekKey(new Date());
  const prev = workerWeeklyMaintHoursMap.get(key) || 0;
  const updated = Number((prev + hoursDelta).toFixed(2));
  workerWeeklyMaintHoursMap.set(key, updated);
  return updated;
}
// === END OF WHATSAPP.JS CHUNK 1 OF 4 ===
// === START OF WHATSAPP.JS CHUNK 2 OF 4 ===
// ====================================================================
// 2. OUTBOUND MESSAGING, 780-CHAR COLD OPS PACKING, PARTNER × BPC JOY CANNON & 131047/131053 AUTO-REPLAY
// ====================================================================

function cleanWabaId(config) {
  return String(
    wabaTemplateSchemaCache.discoveredWabaId ||
    config?.meta?.wabaId ||
    process.env.META_WABA_ID ||
    process.env.WHATSAPP_WABA_ID ||
    process.env.WABA_ID ||
    ''
  ).replace(/\s+/g, '').trim();
}

/**
 * Co-Branded Partner Joy Cannon Header & Attribution Resolver (V6.5.7 Section 1J):
 * Checks Airtable `Sites -> Manufacturer` (or `vars.manufacturer` / `vars.partner`).
 * - Empty or Bounce Padel (`BPC`, `Bounce`, `Bounce Padel`, `Bounce Padel Courts`):
 *   Keeps classic `🎾 *BOUNCE PADEL | COURT STATUS UPDATE*` (FR: `MISE À JOUR DU TERRAIN`).
 * - Third-party partner (e.g., `MejorSet`):
 *   Renders compact single-line `🎾 *MEJORSET × BPC | COURT UPDATE*` (FR: `MEJORSET × BPC | MISE À JOUR`)
 *   so mobile WhatsApp cards never wrap awkwardly, paired with `_Installed by Bounce Padel_`
 *   (FR: `_Installé par Bounce Padel_`).
 */
function resolveJoyCannonPartnerBrand(siteRecord = null, vars = null) {
  try {
    const rawMfg = sanitizeWaUtf8Text(String(
      siteRecord?.fields?.['Manufacturer'] ||
      vars?.manufacturer ||
      vars?.partner ||
      ''
    )).replace(/\s+/g, ' ').trim();

    if (!rawMfg || /^(?:bpc|bounce(?:\s+padel(?:\s+courts?)?)?)$/i.test(rawMfg)) {
      return {
        isPartner: false,
        headerBrand: 'BOUNCE PADEL',
        displayName: 'Bounce Padel',
        enStatusHeader: '🎾 *BOUNCE PADEL | COURT STATUS UPDATE*',
        frStatusHeader: '🎾 *BOUNCE PADEL | MISE À JOUR DU TERRAIN*',
        enProjectHeader: '🎾 *BOUNCE PADEL | PROJECT UPDATE*',
        frProjectHeader: '🎾 *BOUNCE PADEL | MISE À JOUR DU PROJET*',
        enFooter: '',
        frFooter: ''
      };
    }

    const compactBrand = rawMfg.toUpperCase().slice(0, 18).trim() || 'PARTNER';
    return {
      isPartner: true,
      headerBrand: compactBrand,
      displayName: rawMfg,
      enStatusHeader: '🎾 *' + compactBrand + ' × BPC | COURT UPDATE*',
      frStatusHeader: '🎾 *' + compactBrand + ' × BPC | MISE À JOUR*',
      enProjectHeader: '🎾 *' + compactBrand + ' × BPC | PROJECT UPDATE*',
      frProjectHeader: '🎾 *' + compactBrand + ' × BPC | MISE À JOUR*',
      enFooter: '_Installed by Bounce Padel_',
      frFooter: '_Installé par Bounce Padel_'
    };
  } catch (e) {
    return {
      isPartner: false,
      headerBrand: 'BOUNCE PADEL',
      displayName: 'Bounce Padel',
      enStatusHeader: '🎾 *BOUNCE PADEL | COURT STATUS UPDATE*',
      frStatusHeader: '🎾 *BOUNCE PADEL | MISE À JOUR DU TERRAIN*',
      enProjectHeader: '🎾 *BOUNCE PADEL | PROJECT UPDATE*',
      frProjectHeader: '🎾 *BOUNCE PADEL | MISE À JOUR DU PROJET*',
      enFooter: '',
      frFooter: ''
    };
  }
}

async function resolveWabaIdAutomatically(config, force = false) {
  if (!force && wabaTemplateSchemaCache.verifiedOwningWaba && wabaTemplateSchemaCache.discoveredWabaId) {
    return wabaTemplateSchemaCache.discoveredWabaId;
  }

  const configuredWabaId = String(
    config?.meta?.wabaId ||
    process.env.META_WABA_ID ||
    process.env.WHATSAPP_WABA_ID ||
    process.env.WABA_ID ||
    ''
  ).replace(/\s+/g, '').trim();

  if (!config?.meta?.phoneNumberId || !config?.meta?.accessToken) {
    return configuredWabaId;
  }

  const graphBase = String(config.meta.graphV25ApiUrl || config.meta.graphApiUrl || 'https://graph.facebook.com/v25.0').replace(TRAILING_SLASH_RX, '');
  const phoneId = String(config.meta.phoneNumberId).trim();
  const candidateWabaIds = [];

  if (configuredWabaId) {
    candidateWabaIds.push(configuredWabaId);
  }

  try {
    const debugUrl = graphBase + '/debug_token?input_token=' + encodeURIComponent(config.meta.accessToken) + '&access_token=' + encodeURIComponent(config.meta.accessToken);
    const dbgRes = await fetchWithExponentialBackoff(debugUrl, {}, 0, 8000);
    if (dbgRes && dbgRes.ok) {
      const dbgData = await dbgRes.json().catch(() => ({}));
      const scopes = Array.isArray(dbgData?.data?.granular_scopes) ? dbgData.data.granular_scopes : [];
      for (const s of scopes) {
        if (
          (s.scope === 'whatsapp_business_management' || s.scope === 'whatsapp_business_messaging') &&
          Array.isArray(s.target_ids)
        ) {
          for (const tid of s.target_ids) {
            const cleanTid = String(tid || '').trim();
            if (cleanTid && !candidateWabaIds.includes(cleanTid)) {
              candidateWabaIds.push(cleanTid);
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('[WABA Auto-Discovery] debug_token lookup skipped:', err.message);
  }

  try {
    const bizUrl = graphBase + '/me?fields=businesses{owned_whatsapp_business_accounts{id,name},client_whatsapp_business_accounts{id,name}}';
    const bizRes = await fetchWithExponentialBackoff(bizUrl, {
      headers: { 'Authorization': 'Bearer ' + config.meta.accessToken }
    }, 0, 8000);
    if (bizRes && bizRes.ok) {
      const bizData = await bizRes.json().catch(() => ({}));
      const bizList = Array.isArray(bizData?.businesses?.data) ? bizData.businesses.data : [];
      for (const b of bizList) {
        const owned = Array.isArray(b?.owned_whatsapp_business_accounts?.data) ? b.owned_whatsapp_business_accounts.data : [];
        const clientWabas = Array.isArray(b?.client_whatsapp_business_accounts?.data) ? b.client_whatsapp_business_accounts.data : [];
        for (const w of [...owned, ...clientWabas]) {
          const wid = String(w?.id || '').trim();
          if (wid && !candidateWabaIds.includes(wid)) {
            candidateWabaIds.push(wid);
          }
        }
      }
    }
  } catch (bizErr) {
    // Non-fatal if token lacks business_management scope
  }

  let configuredWabaPhonesSummary = '';
  let configuredWabaCheckedAndMissingPhone = false;

  for (const candidateWaba of candidateWabaIds) {
    try {
      const phonesUrl = graphBase + '/' + candidateWaba + '/phone_numbers?fields=id,display_phone_number,verified_name&limit=50';
      const pRes = await fetchWithExponentialBackoff(phonesUrl, {
        headers: { 'Authorization': 'Bearer ' + config.meta.accessToken }
      }, 0, 8000);

      if (pRes && pRes.ok) {
        const pData = await pRes.json().catch(() => ({}));
        const phoneList = Array.isArray(pData?.data) ? pData.data : [];
        const ownsActivePhone = phoneList.some(p => String(p?.id || '').trim() === phoneId);

        if (candidateWaba === configuredWabaId && !ownsActivePhone) {
          configuredWabaCheckedAndMissingPhone = true;
          configuredWabaPhonesSummary = phoneList.length > 0
            ? phoneList.map(p => (p.display_phone_number || 'Phone') + ' (id:' + p.id + ')').join(', ')
            : '0 phone numbers';
        }

        if (ownsActivePhone) {
          wabaTemplateSchemaCache.discoveredWabaId = candidateWaba;
          wabaTemplateSchemaCache.verifiedOwningWaba = true;
          if (configuredWabaId && configuredWabaId !== candidateWaba) {
            wabaTemplateSchemaCache.mismatchNote =
              'META_WABA_ID ' + configuredWabaId + ' does not own META_PHONE_NUMBER_ID ' + phoneId + ' (auto-switched to owning WABA ' + candidateWaba + ')';
            console.warn('[WABA Auto-Discovery] MISMATCH HEALED: ' + wabaTemplateSchemaCache.mismatchNote);
          } else {
            wabaTemplateSchemaCache.mismatchNote = '';
            console.log('[WABA Auto-Discovery] Verified WABA ' + candidateWaba + ' owns phoneNumberId ' + phoneId + '.');
          }
          return candidateWaba;
        }
      }
    } catch (innerErr) {
      console.warn('[WABA Auto-Discovery] Phone ownership check skipped on ' + candidateWaba + ':', innerErr.message);
    }
  }

  if (configuredWabaCheckedAndMissingPhone) {
    wabaTemplateSchemaCache.mismatchNote =
      'WABA Mismatch: META_WABA_ID (' + configuredWabaId + ') owns [' + configuredWabaPhonesSummary + '], NOT META_PHONE_NUMBER_ID (' + phoneId + ')';
    console.error('[WABA Auto-Discovery] CRITICAL: ' + wabaTemplateSchemaCache.mismatchNote);
  }

  if (!wabaTemplateSchemaCache.discoveredWabaId && candidateWabaIds.length > 0) {
    wabaTemplateSchemaCache.discoveredWabaId = candidateWabaIds[0];
  }

  return wabaTemplateSchemaCache.discoveredWabaId || configuredWabaId;
}

async function discoverApprovedWabaTemplates(config, force = false) {
  const now = Date.now();
  if (!force && wabaTemplateSchemaCache.templates.length > 0 && (now - wabaTemplateSchemaCache.fetchedAtMs < WABA_TEMPLATE_CACHE_TTL_MS)) {
    return wabaTemplateSchemaCache.templates;
  }

  const wabaId = await resolveWabaIdAutomatically(config, force);
  if (!wabaId || !config?.meta?.accessToken) return wabaTemplateSchemaCache.templates;

  try {
    const graphBase = String(config.meta.graphV25ApiUrl || config.meta.graphApiUrl || 'https://graph.facebook.com/v25.0').replace(TRAILING_SLASH_RX, '');
    const url = graphBase + '/' + wabaId + '/message_templates?limit=50&fields=name,language,status,category,parameter_format,components';
    const res = await fetchWithExponentialBackoff(url, {
      headers: { 'Authorization': 'Bearer ' + config.meta.accessToken }
    }, 1, 12000);

    if (!res || !res.ok) {
      const errTxt = res ? await res.text().catch(() => '') : 'Network error';
      console.warn('[WABA Template Discovery] HTTP ' + (res ? res.status : 'NET') + ' for WABA ' + wabaId + ': ' + errTxt.slice(0, 180));
      return wabaTemplateSchemaCache.templates;
    }

    const data = await res.json();
    const rawList = Array.isArray(data?.data) ? data.data : [];

    const approved = rawList
      .filter(t => String(t.status || '').toUpperCase().startsWith('APPROVED'))
      .map(t => {
        const comps = Array.isArray(t.components) ? t.components : [];
        const headerComp = comps.find(c => String(c.type || '').toUpperCase() === 'HEADER');
        const bodyComp = comps.find(c => String(c.type || '').toUpperCase() === 'BODY');
        const bodyText = String(bodyComp?.text || '');
        const headerText = String(headerComp?.text || '');
        const headerFormat = String(headerComp?.format || '').toUpperCase();

        const numericMatches = [...bodyText.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map(m => parseInt(m[1], 10));
        const namedMatches = [...bodyText.matchAll(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g)].map(m => m[1]);
        const uniqueNamed = [...new Set(namedMatches)];
        const bodyParamCount = numericMatches.length > 0
          ? Math.max(...numericMatches)
          : uniqueNamed.length;

        const headerNumMatches = [...headerText.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map(m => parseInt(m[1], 10));
        const headerNamedMatches = [...headerText.matchAll(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g)].map(m => m[1]);
        const textHeaderParamCount = headerFormat === 'TEXT'
          ? (headerNumMatches.length > 0 ? Math.max(...headerNumMatches) : [...new Set(headerNamedMatches)].length)
          : 0;

        const hasImageHeader = headerFormat === 'IMAGE';
        const hasTextHeader = headerFormat === 'TEXT';
        const hasUnsupportedMediaHeader = headerFormat === 'DOCUMENT' || headerFormat === 'VIDEO';
        const parameterFormat = String(t.parameter_format || (uniqueNamed.length > 0 ? 'NAMED' : 'POSITIONAL')).toUpperCase();

        return {
          name: String(t.name || '').trim(),
          language: String(t.language || 'en').trim(),
          category: String(t.category || '').toUpperCase(),
          parameterFormat,
          namedParams: uniqueNamed,
          headerNamedParams: [...new Set(headerNamedMatches)],
          hasImageHeader,
          hasTextHeader,
          textHeaderParamCount,
          hasUnsupportedMediaHeader,
          bodyParamCount
        };
      })
      .filter(t => t.name && !t.hasUnsupportedMediaHeader);

    wabaTemplateSchemaCache.templates = approved;
    wabaTemplateSchemaCache.fetchedAtMs = now;

    if (approved.length > 0) {
      const summaryLog = approved.map(t => {
        const hdrTag = t.hasImageHeader ? '+imgHdr' : (t.hasTextHeader ? '+txtHdr(' + t.textHeaderParamCount + ')' : '+noHdr');
        return t.name + '[' + t.language + '|' + t.category + '|' + t.parameterFormat + '|' + t.bodyParamCount + 'p' + hdrTag + ']';
      }).join(', ');
      console.log('[WABA Template Discovery] WABA ' + wabaId + ' -> Cached ' + approved.length + ' APPROVED template(s): ' + summaryLog);
    } else {
      console.warn('[WABA Template Discovery] WABA ' + wabaId + ' returned 0 APPROVED templates.');
    }
  } catch (err) {
    console.warn('[WABA Template Discovery] Lookup skipped:', err.message);
  }

  return wabaTemplateSchemaCache.templates;
}

function sanitizeMetaTemplateParamText(val, fallback = 'Bounce Padel', maxLen = 780) {
  const cleaned = sanitizeWaUtf8Text(String(val || fallback))
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function parseMetaErrorSummary(rawErrText) {
  try {
    const parsed = JSON.parse(rawErrText || '{}');
    const mErr = parsed?.error;
    if (mErr) {
      return {
        code: Number(mErr.code || 0),
        summary: 'Code ' + mErr.code + ': ' + (mErr.error_data?.details || mErr.error_user_msg || mErr.message || 'Meta error')
      };
    }
  } catch (e) {}
  return { code: 0, summary: String(rawErrText || 'Meta API error').slice(0, 180) };
}

function buildDynamicBodyParameters(paramCount, variablesObj, namedParams = []) {
  if (Array.isArray(variablesObj?.explicitParams) && variablesObj.explicitParams.length > 0 && (!Array.isArray(namedParams) || namedParams.length === 0)) {
    const cleanExplicit = variablesObj.explicitParams.map(v => sanitizeMetaTemplateParamText(v, 'Bounce Padel', 780));
    if (paramCount <= 0) return [];
    if (cleanExplicit.length === paramCount) {
      return cleanExplicit.map(t => ({ type: 'text', text: t }));
    }
    if (cleanExplicit.length > paramCount) {
      const head = cleanExplicit.slice(0, paramCount - 1);
      const tailJoined = sanitizeMetaTemplateParamText(cleanExplicit.slice(paramCount - 1).join(' - '), 'Bounce Padel', 780);
      return [...head, tailJoined].map(t => ({ type: 'text', text: t }));
    }
    const padded = [...cleanExplicit];
    while (padded.length < paramCount) padded.push('Bounce Padel');
    return padded.map(t => ({ type: 'text', text: t }));
  }

  const proj = sanitizeMetaTemplateParamText(variablesObj?.projectName, 'Bounce Padel Court', 120);
  const mile = sanitizeMetaTemplateParamText(variablesObj?.milestoneTitle, 'Court Update', 120);
  const prog = sanitizeMetaTemplateParamText(variablesObj?.progressStr, 'Ready for Play', 90);
  const summ = sanitizeMetaTemplateParamText(variablesObj?.summary, 'Scheduled court maintenance is complete and ready for play.', 480);

  if (Array.isArray(namedParams) && namedParams.length > 0) {
    return namedParams.map((pName, idx) => {
      const lower = String(pName || '').toLowerCase();
      let textVal = summ;
      if (/project|site|court|club|venue|location|name|terrain/.test(lower)) textVal = proj;
      else if (/milestone|stage|gate|phase|task|status|date|sched|etape/.test(lower) && idx <= 1) textVal = mile;
      else if (/progress|readiness|percent|bar/.test(lower)) textVal = prog;
      else if (/summary|detail|note|update|message|description|scope/.test(lower)) textVal = summ;
      else if (idx === 0) textVal = proj;
      else if (idx === 1) textVal = mile;
      else if (idx === 2) textVal = prog;
      return { type: 'text', parameter_name: pName, text: textVal };
    });
  }

  if (paramCount <= 0) return [];
  if (paramCount === 1) {
    return [{ type: 'text', text: (proj + ' - ' + mile + ': ' + summ).slice(0, 780) }];
  }
  if (paramCount === 2) {
    const firstParam = (mile && mile !== 'Court Update' && proj === 'Bounce Padel')
      ? mile
      : (mile && mile !== 'Court Update' ? proj + ' - ' + mile : proj);
    return [
      { type: 'text', text: firstParam.slice(0, 200) },
      { type: 'text', text: summ }
    ];
  }
  if (paramCount === 3) {
    const secondParam = (prog && prog !== 'Ready for Play' ? mile + ' - ' + prog : mile).trim().slice(0, 200);
    return [
      { type: 'text', text: proj },
      { type: 'text', text: secondParam },
      { type: 'text', text: summ }
    ];
  }
  const baseFour = [
    { type: 'text', text: proj },
    { type: 'text', text: mile },
    { type: 'text', text: prog },
    { type: 'text', text: summ }
  ];
  while (baseFour.length < paramCount) {
    baseFour.push({ type: 'text', text: 'Bounce Padel' });
  }
  return baseFour.slice(0, paramCount);
}

function getClientTemplateCascadeOrder(config, discoveredTemplates = [], allowHelloWorldWake = false, preferFrench = false, isPartnerSite = false) {
  const configuredPrimary = String(
    (preferFrench ? config?.meta?.clientTemplateNameFr : null) ||
    config?.meta?.clientTemplateName ||
    process.env.WA_CLIENT_TEMPLATE_NAME ||
    'court_status_update_v2'
  ).trim();

  const internalOnlySet = new Set(['hello_world', 'titan_ops_alert', 'maintenance_reminder']);

  const utilityClientDiscovered = discoveredTemplates
    .filter(dt => dt.category === 'UTILITY' && !internalOnlySet.has(dt.name))
    .map(dt => dt.name);

  const preferredNames = [
    ...(isPartnerSite ? ['partner_court_status_update_v1'] : []),
    configuredPrimary,
    ...(config?.meta?.clientTemplateName ? [String(config.meta.clientTemplateName).trim()] : []),
    'court_status_update_v2',
    'court_status_update',
    ...utilityClientDiscovered,
    'joy_cannon_update',
    'court_update',
    'maintenance_update',
    'site_status_update'
  ].filter(Boolean);

  for (const dt of discoveredTemplates) {
    if (internalOnlySet.has(dt.name)) continue;
    if (dt.category === 'AUTHENTICATION') continue;
    if (!preferredNames.includes(dt.name)) {
      preferredNames.push(dt.name);
    }
  }

  if (allowHelloWorldWake && !preferredNames.includes('hello_world')) {
    preferredNames.push('hello_world');
  }

  return [...new Set(preferredNames)];
}

async function isInternalWorkerPhone(config, cleanDigits) {
  try {
    if (!cleanDigits || typeof config?.getCachedWorkers !== 'function') return false;
    const workers = (await config.getCachedWorkers()) || [];
    return workers.some(w => {
      if (!w?.fields || w.fields['Active'] === false) return false;
      const raw = w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '';
      const wDigits = normalizeE164Phone(raw);
      return wDigits && (wDigits === cleanDigits || wDigits.slice(-10) === cleanDigits.slice(-10));
    });
  } catch (e) {
    return false;
  }
}

const DIVIDER_LINE_RX = new RegExp('^[─━\\-=\\s]+' + WA_RX_END);

/**
 * Meta Utility Template Summarizer (V6.5.7 780-Char Packing Support):
 * Strips markdown & decorative divider bars, preserves embedded Vault URLs intact, and packs up
 * to `maxDetailChars` (default 320 for generic free-form fallbacks; up to 780 for structured
 * ops alerts, settled T-7 bookkeeping digests, 11 AM roll calls, and `/clinic` digests).
 */
function summarizeMessageForOpsTemplate(rawMessageBody, defaultTitle = 'Operations Update', maxDetailChars = 320) {
  const rawStr = sanitizeWaUtf8Text(String(rawMessageBody || ''));
  const detailBudget = Math.min(780, Math.max(150, Number(maxDetailChars) || 320));
  const urlMatch = rawStr.match(/https?:\/\/\S+/i);
  const embeddedUrl = urlMatch ? urlMatch[0].trim() : '';

  const lines = rawStr
    .split(/\r?\n/)
    .map(l => l.replace(/[*_~`]+/g, '').replace(/[─━]+/g, ' ').replace(DIVIDER_LINE_RX, '').trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { title: defaultTitle, details: 'New Bounce Padel update ready — reply to open.', isTruncatedLongReport: false };
  }

  const title = lines[0]
    .replace(/^[^\w#@]+/, '')
    .replace(/^TITAN\s*OS\s*\|\s*/i, '')
    .replace(/^BOUNCE\s*PADEL\s*\|\s*/i, '')
    .trim()
    .slice(0, 100) || defaultTitle;

  const isTruncatedLongReport = rawStr.length > detailBudget;

  if (embeddedUrl && embeddedUrl.length <= 280) {
    const leadBudget = Math.max(60, detailBudget - embeddedUrl.length - 6);
    const leadSnippet = lines
      .slice(1)
      .filter(l => !l.includes('http'))
      .join(' — ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, leadBudget);
    const urlDetails = leadSnippet ? (leadSnippet + ' | ' + embeddedUrl) : embeddedUrl;
    return { title, details: urlDetails.slice(0, 780), isTruncatedLongReport };
  }

  const remaining = lines
    .slice(1)
    .map(l => l.replace(/^[•▪▸\-]+\s*/, '').trim())
    .filter(Boolean)
    .join(' · ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  let details = (remaining || title).slice(0, detailBudget);
  if (isTruncatedLongReport && !/reply/i.test(details)) {
    const tailNote = ' — Reply to view full card.';
    details = (details.slice(0, Math.max(80, detailBudget - tailNote.length)).trim() + tailNote).slice(0, detailBudget);
  }

  return { title, details, isTruncatedLongReport };
}

async function sendWhatsAppTemplateDetailed(config, toTarget, templateName, variablesObj, headerImageUrl = null, discoveredSchemas = []) {
  if (!toTarget || !config?.meta?.phoneNumberId) {
    return { ok: false, reason: 'Missing Meta phoneNumberId or target', wamid: null };
  }

  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return { ok: false, reason: 'Invalid E.164 phone', wamid: null };

  const buildComponents = ({
    includeImageHeader = false,
    imageMediaId = null,
    textHeaderParamCount = 0,
    headerNamedParams = [],
    paramCount = 0,
    namedParams = []
  }) => {
    const comps = [];
    if (includeImageHeader && (imageMediaId || headerImageUrl)) {
      const imgObj = imageMediaId
        ? { id: String(imageMediaId) }
        : { link: headerImageUrl };
      comps.push({
        type: 'header',
        parameters: [{ type: 'image', image: imgObj }]
      });
    } else if (textHeaderParamCount > 0) {
      const hdrProj = sanitizeMetaTemplateParamText(variablesObj?.projectName, 'Bounce Padel Court', 100);
      const hdrParams = [];
      for (let i = 0; i < textHeaderParamCount; i++) {
        const pObj = { type: 'text', text: hdrProj };
        if (Array.isArray(headerNamedParams) && headerNamedParams[i]) {
          pObj.parameter_name = headerNamedParams[i];
        }
        hdrParams.push(pObj);
      }
      comps.push({ type: 'header', parameters: hdrParams });
    }

    if (paramCount > 0 || (Array.isArray(namedParams) && namedParams.length > 0)) {
      comps.push({
        type: 'body',
        parameters: buildDynamicBodyParameters(paramCount, variablesObj, namedParams)
      });
    }
    return comps;
  };

  const wabaId = cleanWabaId(config);
  const v25Base = String(config?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(TRAILING_SLASH_RX, '');
  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
  const primaryUrl = wabaId
    ? (v25Base + '/' + config.meta.phoneNumberId + '/messages')
    : (graphBase + '/' + config.meta.phoneNumberId + '/messages');

  let lastErrorSummary = 'Template rejected by Meta';
  let uploadedHeaderMediaId = null;

  let activeSchemas = Array.isArray(discoveredSchemas) && discoveredSchemas.length > 0
    ? discoveredSchemas
    : [];
  if (activeSchemas.length === 0) {
    const allDiscovered = await discoverApprovedWabaTemplates(config);
    activeSchemas = allDiscovered.filter(t => t.name === templateName);
  }

  const preferFr = String(variablesObj?.preferredLocale || '').toLowerCase().startsWith('fr');
  if (preferFr && activeSchemas.length > 1) {
    activeSchemas = [...activeSchemas].sort((a, b) => {
      const aFr = String(a.language || '').toLowerCase().startsWith('fr') ? 1 : 0;
      const bFr = String(b.language || '').toLowerCase().startsWith('fr') ? 1 : 0;
      return bFr - aFr;
    });
  }

  const cacheKey = templateName + '::' + (preferFr ? 'fr' : 'en');
  const cachedShape = resolvedTemplateShapeCache.get(cacheKey);
  if (cachedShape) {
    if (cachedShape.includeImageHeader && !uploadedHeaderMediaId) {
      uploadedHeaderMediaId = await resolveGuaranteedHeaderMediaId(config, headerImageUrl);
    }
    const cachedComps = buildComponents({
      includeImageHeader: cachedShape.includeImageHeader && Boolean(uploadedHeaderMediaId || headerImageUrl),
      imageMediaId: cachedShape.includeImageHeader ? uploadedHeaderMediaId : null,
      textHeaderParamCount: cachedShape.textHeaderParamCount || 0,
      headerNamedParams: cachedShape.headerNamedParams || [],
      paramCount: cachedShape.paramCount,
      namedParams: cachedShape.namedParams || []
    });
    try {
      const cachedRes = await fetchWithExponentialBackoff(primaryUrl, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + config.meta.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanDestination,
          ...(wabaId ? { messaging_account_id: wabaId } : {}),
          type: 'template',
          template: {
            name: templateName,
            language: { code: cachedShape.language },
            ...(cachedComps.length > 0 ? { components: cachedComps } : {})
          }
        })
      }, 1, 15000);

      if (cachedRes && cachedRes.ok) {
        const resJson = await cachedRes.json().catch(() => ({}));
        const wamid = resJson?.messages?.[0]?.id || null;
        console.log('[Template Engine] Fired cached winning template (' + templateName + ' [' + cachedShape.language + ' | ' + cachedShape.paramCount + 'p | mediaId=' + Boolean(uploadedHeaderMediaId) + ']) to ' + cleanDestination + '.');
        return { ok: true, reason: null, wamid };
      }
      resolvedTemplateShapeCache.delete(cacheKey);
    } catch (e) {
      resolvedTemplateShapeCache.delete(cacheKey);
    }
  }

  // Strict WABA-Introspected Path: Meta gave us the exact language & parameter shape for the active WABA.
  if (Array.isArray(activeSchemas) && activeSchemas.length > 0) {
    for (const schema of activeSchemas) {
      if (schema.hasImageHeader && !uploadedHeaderMediaId) {
        uploadedHeaderMediaId = await resolveGuaranteedHeaderMediaId(config, headerImageUrl);
      }

      const schemaNamedParams = schema.parameterFormat === 'NAMED' ? (schema.namedParams || []) : [];
      const comps = buildComponents({
        includeImageHeader: schema.hasImageHeader && Boolean(uploadedHeaderMediaId || headerImageUrl),
        imageMediaId: schema.hasImageHeader ? uploadedHeaderMediaId : null,
        textHeaderParamCount: schema.textHeaderParamCount || 0,
        headerNamedParams: schema.headerNamedParams || [],
        paramCount: schema.bodyParamCount,
        namedParams: schemaNamedParams
      });

      const exactPayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanDestination,
        ...(wabaId ? { messaging_account_id: wabaId } : {}),
        type: 'template',
        template: {
          name: templateName,
          language: { code: schema.language },
          ...(comps.length > 0 ? { components: comps } : {})
        }
      };

      try {
        const exactRes = await fetchWithExponentialBackoff(primaryUrl, {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + config.meta.accessToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(exactPayload)
        }, 1, 20000);

        if (exactRes && exactRes.ok) {
          const resJson = await exactRes.json().catch(() => ({}));
          const wamid = resJson?.messages?.[0]?.id || null;
          resolvedTemplateShapeCache.set(cacheKey, {
            language: schema.language,
            includeImageHeader: schema.hasImageHeader,
            textHeaderParamCount: schema.textHeaderParamCount || 0,
            headerNamedParams: schema.headerNamedParams || [],
            paramCount: schema.bodyParamCount,
            namedParams: schemaNamedParams
          });
          console.log('[Template Engine] Fired WABA-introspected template (' + templateName + ' [' + schema.language + ' | ' + schema.bodyParamCount + 'p | mediaId=' + Boolean(uploadedHeaderMediaId) + ']) to ' + cleanDestination + '.');
          return { ok: true, reason: null, wamid };
        }

        const exactErrTxt = exactRes ? await exactRes.text().catch(() => '') : 'Network error';
        const parsedExact = parseMetaErrorSummary(exactErrTxt);
        lastErrorSummary = parsedExact.summary;
        console.warn('[Template Engine] Introspected send warning for ' + templateName + '[' + schema.language + ']: ' + lastErrorSummary);
      } catch (e) {
        lastErrorSummary = e.message;
        console.warn('[Template Engine] Introspected exception for ' + templateName + ':', e.message);
      }
    }

    return { ok: false, reason: lastErrorSummary, wamid: null };
  }

  // Fallback Probe Path (only when WABA schema discovery returned 0 matching templates)
  const isHelloWorld = templateName === 'hello_world';
  const langCandidates = isHelloWorld
    ? ['en_US', 'en']
    : (preferFr ? ['fr', 'fr_CA', 'en', 'en_US'] : ['en', 'en_US']);

  const explicitLen = Array.isArray(variablesObj?.explicitParams) ? variablesObj.explicitParams.length : 0;
  const baseShapes = isHelloWorld
    ? [{ includeImageHeader: false, textHeaderParamCount: 0, paramCount: 0, label: 'hello_world static' }]
    : [
        ...(explicitLen > 0 ? [{ includeImageHeader: false, textHeaderParamCount: 0, paramCount: explicitLen, label: 'body-only ' + explicitLen + 'p (explicit)' }] : []),
        { includeImageHeader: Boolean(headerImageUrl), textHeaderParamCount: 0, paramCount: 4, label: 'img-hdr + 4p' },
        { includeImageHeader: false, textHeaderParamCount: 0, paramCount: 4, label: 'body-only 4p' },
        { includeImageHeader: false, textHeaderParamCount: 0, paramCount: 3, label: 'body-only 3p' },
        { includeImageHeader: Boolean(headerImageUrl), textHeaderParamCount: 0, paramCount: 3, label: 'img-hdr + 3p' },
        { includeImageHeader: false, textHeaderParamCount: 0, paramCount: 2, label: 'body-only 2p' },
        { includeImageHeader: false, textHeaderParamCount: 0, paramCount: 1, label: 'body-only 1p' }
      ];

  for (const langCode of langCandidates) {
    let localeMissing = false;

    for (const shape of baseShapes) {
      if (shape.includeImageHeader && !headerImageUrl) continue;
      if (shape.includeImageHeader && !uploadedHeaderMediaId) {
        uploadedHeaderMediaId = await resolveGuaranteedHeaderMediaId(config, headerImageUrl);
      }

      const comps = buildComponents({
        ...shape,
        imageMediaId: shape.includeImageHeader ? uploadedHeaderMediaId : null
      });
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanDestination,
        ...(wabaId ? { messaging_account_id: wabaId } : {}),
        type: 'template',
        template: {
          name: templateName,
          language: { code: langCode },
          ...(comps.length > 0 ? { components: comps } : {})
        }
      };

      try {
        const res = await fetchWithExponentialBackoff(primaryUrl, {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + config.meta.accessToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }, 0, 15000);

        if (res && res.ok) {
          const resJson = await res.json().catch(() => ({}));
          const wamid = resJson?.messages?.[0]?.id || null;
          resolvedTemplateShapeCache.set(cacheKey, {
            language: langCode,
            includeImageHeader: shape.includeImageHeader,
            textHeaderParamCount: shape.textHeaderParamCount || 0,
            headerNamedParams: [],
            paramCount: shape.paramCount,
            namedParams: []
          });
          console.log('[Template Engine] Fired Meta template "' + templateName + '" [' + langCode + ' | ' + shape.label + '] to ' + cleanDestination + '!');
          return { ok: true, reason: null, wamid };
        }

        const errData = res ? await res.text().catch(() => '') : 'Network failure';
        const parsedErr = parseMetaErrorSummary(errData);
        const errCode = parsedErr.code;
        lastErrorSummary = parsedErr.summary;

        console.warn('[Template Probe] "' + templateName + '" [' + langCode + ' | ' + shape.label + '] -> ' + lastErrorSummary);

        if (errCode === 132001 || errData.includes('132001')) {
          localeMissing = true;
          break;
        }
        if (errCode === 132015 || errCode === 132016 || errData.includes('132015') || errData.includes('132016')) {
          return { ok: false, reason: lastErrorSummary, wamid: null };
        }
        if (errCode === 190 || errCode === 131030) {
          return { ok: false, reason: lastErrorSummary, wamid: null };
        }
      } catch (err) {
        lastErrorSummary = err.message;
        console.warn('[Template Probe Exception] "' + templateName + '" [' + langCode + ' | ' + shape.label + ']:', err.message);
      }
    }

    if (localeMissing) continue;
  }

  console.error('[Template Engine] All locales and shapes exhausted for "' + templateName + '" to ' + cleanDestination + '. Last error: ' + lastErrorSummary);
  return { ok: false, reason: lastErrorSummary, wamid: null };
}

async function sendOpsAlertTemplate(config, toTarget, alertTitle, alertDetails, fallbackImageUrl = null) {
  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return { ok: false, reason: 'Invalid E.164 phone', templateUsed: null };

  // Support single-send 780-character `opsAlertMaxDetailChars` packing (Entry #190 / V6.5.7)
  const maxOpsChars = Number(config?.meta?.opsAlertMaxDetailChars) || 780;
  const safeTitle = sanitizeMetaTemplateParamText(alertTitle, 'Operations Update', 100);
  const safeDetails = sanitizeMetaTemplateParamText(
    alertDetails,
    'New operational update available — reply to open.',
    maxOpsChars
  );

  if (typeof config?.dispatchColdOpsAlertTemplate === 'function') {
    const viaBridge = await config.dispatchColdOpsAlertTemplate(config, cleanDestination, {
      alertOrSite: safeTitle,
      details: safeDetails,
      imageUrl: fallbackImageUrl || null,
      requestedBy: 'Titan OS'
    });
    if (viaBridge?.ok) {
      recordWaMetric('cold_template_rescues', 1);
      return {
        ok: true,
        reason: null,
        templateUsed: viaBridge.templateName || viaBridge.templateUsed || 'titan_ops_alert',
        wamid: viaBridge.wamid || null
      };
    }
  }

  const opsTemplateName = String(
    config?.meta?.opsAlertTemplateName ||
    process.env.WA_OPS_ALERT_TEMPLATE_NAME ||
    'titan_ops_alert'
  ).trim();

  const discovered = await discoverApprovedWabaTemplates(config);
  const opsSchemas = discovered.filter(t => t.name === opsTemplateName);

  const primaryRes = await sendWhatsAppTemplateDetailed(
    config,
    cleanDestination,
    opsTemplateName,
    {
      explicitParams: [safeTitle, safeDetails, 'Bounce Padel Ops'],
      projectName: 'Bounce Padel',
      milestoneTitle: safeTitle,
      progressStr: 'Action / Update',
      summary: safeDetails
    },
    null,
    opsSchemas
  );

  if (primaryRes.ok) {
    recordWaMetric('cold_template_rescues', 1);
    return { ok: true, reason: null, templateUsed: opsTemplateName, wamid: primaryRes.wamid };
  }

  const defaultImg = fallbackImageUrl || DEFAULT_FALLBACK_COURT_IMAGE_URL;
  const activeCascadeFn = (typeof module.exports?.dispatchPriorityTemplateCascade === 'function')
    ? module.exports.dispatchPriorityTemplateCascade
    : dispatchPriorityTemplateCascade;

  const fallbackRes = await activeCascadeFn(
    config,
    cleanDestination,
    {
      projectName: 'Bounce Padel Ops',
      milestoneTitle: safeTitle,
      progressStr: 'Update',
      summary: safeDetails
    },
    defaultImg,
    false
  );
  if (fallbackRes?.ok) recordWaMetric('cold_template_rescues', 1);
  return fallbackRes;
}

async function sendMaintenanceReminderSmart(config, toTarget, { courtName, scheduledLabel, scopeText, fullFallbackCard }) {
  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return { ok: false, reason: 'Invalid E.164 phone' };

  const maintTemplateName = String(
    config?.meta?.maintenanceReminderTemplateName ||
    process.env.WA_MAINT_REMINDER_TEMPLATE_NAME ||
    'maintenance_reminder'
  ).trim();

  const safeCourt = sanitizeMetaTemplateParamText(courtName, 'Scheduled Court', 90);
  const safeDate = sanitizeMetaTemplateParamText(scheduledLabel, 'Upcoming', 60);
  const safeScope = sanitizeMetaTemplateParamText(scopeText, 'Scheduled court maintenance and readiness inspection', 220);

  const discovered = await discoverApprovedWabaTemplates(config);
  const maintSchemas = discovered.filter(t => t.name === maintTemplateName);

  const tplRes = await sendWhatsAppTemplateDetailed(
    config,
    cleanDestination,
    maintTemplateName,
    {
      explicitParams: [safeCourt, safeDate, safeScope],
      projectName: safeCourt,
      milestoneTitle: 'Scheduled: ' + safeDate,
      progressStr: 'Maintenance Reminder',
      summary: safeScope
    },
    null,
    maintSchemas
  );

  if (tplRes.ok) {
    return { ok: true, method: maintTemplateName };
  }

  if (isWithin24hWindow(cleanDestination)) {
    const sent = await sendWhatsAppMessage(config, cleanDestination, fullFallbackCard || (safeCourt + ' (' + safeDate + '): ' + safeScope), 1, true);
    if (sent) return { ok: true, method: 'warm_text' };
  }

  if (fullFallbackCard && typeof config?.queueColdTextReportForAutoDrop === 'function') {
    config.queueColdTextReportForAutoDrop(cleanDestination, 'Maintenance Reminder — ' + safeCourt, fullFallbackCard);
  }

  const activeOpsFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
    ? module.exports.sendOpsAlertTemplate
    : sendOpsAlertTemplate;

  const opsRes = await activeOpsFn(
    config,
    cleanDestination,
    'Scheduled Maintenance - ' + safeCourt,
    'Scheduled: ' + safeDate + ' · ' + safeScope
  );
  return { ok: opsRes.ok, method: opsRes.templateUsed || 'ops_fallback', reason: opsRes.reason };
}

/**
 * Self-Healing Async Delivery Failure Replay:
 * Catches asynchronous Meta webhook `status: "failed"` callbacks for BOTH:
 * - Error `131047` / `131026` (cold 24-hour customer service window)
 * - Error `131053` / `131052` (asynchronous template header media download rejection on Meta CDN)
 * Marks any in-flight PDF voucher on that recipient for auto-drop via `finance.js` and replays
 * a `titan_ops_alert` Utility template (never replaying if `delivered`/`read` was already seen).
 */
async function handleAsyncDeliveryFailureReplay(config, statusEvent) {
  try {
    const statusLower = String(statusEvent?.status || '').toLowerCase();
    const wamid = String(statusEvent?.id || '').trim();

    if (statusLower === 'delivered' || statusLower === 'read') {
      markOutboundWamidDeliveredOrRead(wamid);
      return { replayed: false, reason: 'Marked delivered/read' };
    }

    if (!statusEvent || statusLower !== 'failed') {
      return { replayed: false, reason: 'Not a failed status' };
    }

    const errors = Array.isArray(statusEvent.errors) ? statusEvent.errors : [];
    const isColdWindowError = errors.some(e => {
      const code = Number(e?.code || 0);
      const msg = String(e?.title || '') + ' ' + String(e?.message || '') + ' ' + String(e?.error_data?.details || '');
      return code === 131047 || code === 131026 || /131047|re-engagement|24\s*hour/i.test(msg);
    });
    const isRecoverableAsyncError = isColdWindowError || errors.some(e => {
      const code = Number(e?.code || 0);
      const msg = String(e?.title || '') + ' ' + String(e?.message || '') + ' ' + String(e?.error_data?.details || '');
      return code === 131053 || code === 131052 || /131053|131052|media\s*upload|header/i.test(msg);
    });

    if (!isRecoverableAsyncError) {
      return { replayed: false, reason: 'Error is not recoverable cold-window/media failure' };
    }

    const cached = wamid ? recentOutboundByWamid.get(wamid) : null;
    const recipientDigits = normalizeE164Phone(statusEvent.recipient_id || cached?.to || '');

    if (recipientDigits && isColdWindowError) {
      lastInboundByPhone.delete(recipientDigits);
      if (recipientDigits.length === 11 && recipientDigits.startsWith('1')) {
        lastInboundByPhone.delete(recipientDigits.slice(1));
      }

      // If a native WhatsApp PDF voucher bounced asynchronously on a cold window, arm it for auto-drop on reply
      try {
        const finance = require('./finance');
        if (finance && typeof finance.markQueuedPdfBouncedForAutoDrop === 'function') {
          const markedForAutoDrop = finance.markQueuedPdfBouncedForAutoDrop(recipientDigits, wamid || null);
          let latestQueuedPdf = (typeof markedForAutoDrop === 'object' && markedForAutoDrop) ? markedForAutoDrop : null;
          if (!latestQueuedPdf && markedForAutoDrop && finance.pendingColdPdfDeliveries instanceof Map) {
            const pdfQueue = finance.pendingColdPdfDeliveries.get(recipientDigits) || [];
            latestQueuedPdf = pdfQueue[pdfQueue.length - 1] || null;
          }
          const pdfVaultUrl = latestQueuedPdf?.signedVaultUrl || latestQueuedPdf?.signedBackupUrl || null;
          if (pdfVaultUrl && (!cached || !cached.allowReplay)) {
            const activeOpsFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
              ? module.exports.sendOpsAlertTemplate
              : sendOpsAlertTemplate;
            const pdfRescue = await activeOpsFn(
              config,
              recipientDigits,
              'Tax / Payment PDF Ready (' + (latestQueuedPdf.fileName || 'Voucher.pdf') + ')',
              'Download PDF: ' + pdfVaultUrl + ' (or reply "PDF" to receive file here)'
            );
            return {
              replayed: Boolean(pdfRescue?.ok),
              templateUsed: pdfRescue?.templateUsed || 'titan_ops_alert',
              reason: pdfRescue?.reason || null
            };
          }
        }
      } catch (finBounceErr) {
        console.warn('[Async PDF Bounce Hook Warning]:', finBounceErr.message);
      }
    }

    if (!cached || !cached.allowReplay || cached.replayed || cached.deliveredOrRead) {
      return { replayed: false, reason: cached?.replayed ? 'Already replayed once' : 'No replayable payload cached for wamid' };
    }

    cached.replayed = true;
    if (cached.fullTextForAutoDrop && typeof config?.queueColdTextReportForAutoDrop === 'function') {
      config.queueColdTextReportForAutoDrop(recipientDigits, cached.title || 'Operations Update', cached.fullTextForAutoDrop);
    }

    console.warn('[Async Auto-Replay] Intercepted Meta async failure on ' + wamid + ' for +' + recipientDigits + '. Replaying Utility template in 1s...');

    await new Promise(r => setTimeout(r, 1000));
    const activeOpsFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
      ? module.exports.sendOpsAlertTemplate
      : sendOpsAlertTemplate;

    const replayRes = await activeOpsFn(
      config,
      recipientDigits,
      cached.title || 'Operations Update',
      cached.details || 'New Bounce Padel update available — reply to open.'
    );

    if (replayRes.ok) {
      console.log('[Async Auto-Replay] Self-healed delivery to +' + recipientDigits + ' via "' + replayRes.templateUsed + '".');
    } else {
      console.error('[Async Auto-Replay] Template replay also failed for +' + recipientDigits + ': ' + replayRes.reason);
    }

    return { replayed: replayRes.ok, templateUsed: replayRes.templateUsed || null, reason: replayRes.reason || null };
  } catch (err) {
    console.error('[Async Auto-Replay Exception]:', err.message);
    return { replayed: false, reason: err.message };
  }
}

async function dispatchPriorityTemplateCascade(config, toTarget, variablesObj, headerImageUrl = null, allowHelloWorldWakeOrOpts = false) {
  const isOptsObj = Boolean(allowHelloWorldWakeOrOpts && typeof allowHelloWorldWakeOrOpts === 'object');
  const allowHelloWorldWake = isOptsObj ? Boolean(allowHelloWorldWakeOrOpts.allowHelloWorldWake) : Boolean(allowHelloWorldWakeOrOpts);
  const explicitSite = isOptsObj ? (allowHelloWorldWakeOrOpts.targetSite || null) : null;
  const preferFr = Boolean(
    (isOptsObj && allowHelloWorldWakeOrOpts.forceFrench === true) ||
    String(variablesObj?.preferredLocale || '').toLowerCase().startsWith('fr')
  );
  const partnerBrand = resolveJoyCannonPartnerBrand(explicitSite, variablesObj);

  const discovered = await discoverApprovedWabaTemplates(config);
  const candidates = getClientTemplateCascadeOrder(config, discovered, allowHelloWorldWake, preferFr, partnerBrand.isPartner);
  const attemptNotes = [];
  let lastTemplateUsed = null;

  for (const tplName of candidates) {
    const matchedSchemas = discovered.filter(t => t.name === tplName);
    if (discovered.length > 0 && matchedSchemas.length === 0) {
      continue;
    }
    const res = await sendWhatsAppTemplateDetailed(config, toTarget, tplName, variablesObj, headerImageUrl, matchedSchemas);
    if (res.ok) {
      return { ok: true, reason: null, templateUsed: tplName, wamid: res.wamid };
    }
    lastTemplateUsed = tplName;
    attemptNotes.push('[' + tplName + '] ' + (res.reason || 'failed'));
    console.warn('[Template Cascade] "' + tplName + '" unavailable for ' + toTarget + ' (' + res.reason + '). Cascading...');
  }

  const mismatchPrefix = wabaTemplateSchemaCache.mismatchNote
    ? (wabaTemplateSchemaCache.mismatchNote + ' | ')
    : '';
  const combinedReason = (mismatchPrefix + (
    attemptNotes.length > 0
      ? attemptNotes.join(' ; ')
      : ('0 approved client templates on active WABA ' + (cleanWabaId(config) || 'unknown'))
  )).slice(0, 420);

  return { ok: false, reason: combinedReason, templateUsed: lastTemplateUsed };
}

async function sendWhatsAppReaction(config, toTarget, messageId, emoji = '⚡') {
  if (!toTarget || !messageId || !config?.meta?.phoneNumberId) return false;
  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return false;

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: cleanDestination,
    type: 'reaction',
    reaction: { message_id: messageId, emoji: emoji }
  };

  try {
    const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
    const res = await fetchWithExponentialBackoff(graphBase + '/' + config.meta.phoneNumberId + '/messages', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.meta.accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }, 2, 15000);
    return Boolean(res && res.ok);
  } catch (err) {
    return false;
  }
}

async function sendWhatsAppMessage(config, toTarget, messageBody, retries = 2, allowTemplateFallback = true) {
  if (!toTarget || !config?.meta?.phoneNumberId) {
    console.warn('[Meta Outbound] Aborted: Target missing.');
    return false;
  }

  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return false;

  if (!windowStateHydrated) {
    await hydrateWindowStatesFromSupabase(config).catch(() => {});
  }

  const cleanBody = sanitizeWaUtf8Text(String(messageBody || ''));
  const maxColdChars = Number(config?.meta?.opsAlertMaxDetailChars) || 780;
  const { title: opsTitle, details: opsDetails, isTruncatedLongReport } = summarizeMessageForOpsTemplate(cleanBody, 'Operations Update', maxColdChars);
  const activeOpsFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
    ? module.exports.sendOpsAlertTemplate
    : sendOpsAlertTemplate;

  if (allowTemplateFallback && windowStateHydrated && !isWithin24hWindow(cleanDestination)) {
    console.log('[24h Proactive Router] +' + cleanDestination + ' is outside 23h inbound window. Routing via Utility template...');
    if (isTruncatedLongReport && typeof config?.queueColdTextReportForAutoDrop === 'function') {
      config.queueColdTextReportForAutoDrop(cleanDestination, opsTitle, cleanBody);
    }
    const proactiveRes = await activeOpsFn(config, cleanDestination, opsTitle, opsDetails);
    if (proactiveRes.ok) {
      if (proactiveRes.wamid) {
        registerOutboundWamidForReplay(proactiveRes.wamid, cleanDestination, opsTitle, opsDetails, false);
      }
      return true;
    }
    console.warn('[24h Proactive Router] Utility template unavailable (' + proactiveRes.reason + '). Attempting direct text dispatch...');
  }

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: cleanDestination,
    type: 'text',
    text: { body: cleanBody }
  };

  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
  const url = graphBase + '/' + config.meta.phoneNumberId + '/messages';

  try {
    const res = await fetchWithExponentialBackoff(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.meta.accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }, retries, 15000);

    if (!res || !res.ok) {
      const errData = res ? await res.text() : 'Network failure';

      if (allowTemplateFallback && (errData.includes('131047') || errData.includes('131026'))) {
        console.warn('[Meta 24h Sync Guard] Window closed for ' + cleanDestination + '. Routing via sendOpsAlertTemplate...');
        if (isTruncatedLongReport && typeof config?.queueColdTextReportForAutoDrop === 'function') {
          config.queueColdTextReportForAutoDrop(cleanDestination, opsTitle, cleanBody);
        }
        const tplRes = await activeOpsFn(config, cleanDestination, opsTitle, opsDetails);
        return Boolean(tplRes && tplRes.ok);
      }

      console.error('WhatsApp dispatch failed to ' + cleanDestination + ': ' + errData);
      return false;
    }

    const resData = await res.json().catch(() => ({}));
    const wamid = resData?.messages?.[0]?.id || null;
    if (wamid && allowTemplateFallback) {
      registerOutboundWamidForReplay(
        wamid,
        cleanDestination,
        opsTitle,
        opsDetails,
        true,
        isTruncatedLongReport ? cleanBody : null
      );
    }
    return true;
  } catch (err) {
    console.error('WhatsApp dispatch exception to ' + cleanDestination + ':', err.message);
    return false;
  }
}

async function sendWhatsAppImageDetailed(config, toTarget, imageUrl, captionText = '', retries = 2, allowTextFallback = true) {
  if (!toTarget || !imageUrl || !config?.meta?.phoneNumberId) {
    return { ok: false, windowClosed: false, error: 'Missing target or URL' };
  }

  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return { ok: false, windowClosed: false, error: 'Invalid phone' };

  if (!windowStateHydrated) {
    await hydrateWindowStatesFromSupabase(config).catch(() => {});
  }

  const cleanCaption = sanitizeWaUtf8Text(String(captionText || ''));
  const activeOpsFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
    ? module.exports.sendOpsAlertTemplate
    : sendOpsAlertTemplate;

  if (windowStateHydrated && !isWithin24hWindow(cleanDestination)) {
    if (!allowTextFallback) {
      return { ok: false, windowClosed: true, error: 'Recipient outside 23h inbound window (proactive guard)' };
    }
    const { title: opsTitle, details: opsDetails } = summarizeMessageForOpsTemplate(
      cleanCaption + '\nPhoto: ' + imageUrl,
      'Court Photo Update',
      Number(config?.meta?.opsAlertMaxDetailChars) || 780
    );
    const tplRes = await activeOpsFn(config, cleanDestination, opsTitle, opsDetails, imageUrl);
    return { ok: Boolean(tplRes?.ok), windowClosed: !tplRes?.ok, error: tplRes?.ok ? null : tplRes?.reason };
  }

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: cleanDestination,
    type: 'image',
    image: {
      link: imageUrl,
      caption: cleanCaption.slice(0, 1020)
    }
  };

  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
  const url = graphBase + '/' + config.meta.phoneNumberId + '/messages';

  try {
    const res = await fetchWithExponentialBackoff(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.meta.accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }, retries, 20000);

    if (res && res.ok) {
      const resData = await res.json().catch(() => ({}));
      const wamid = resData?.messages?.[0]?.id || null;
      if (wamid && allowTextFallback) {
        const { title: opsTitle, details: opsDetails } = summarizeMessageForOpsTemplate(cleanCaption, 'Photo Update', 340);
        registerOutboundWamidForReplay(wamid, cleanDestination, opsTitle, opsDetails, true);
      }
      return { ok: true, windowClosed: false, error: null };
    }

    const errData = res ? await res.text() : 'Network failure';
    const isWindowClosed = errData.includes('131047') || errData.includes('131026');
    console.error('WhatsApp Media dispatch failed to ' + cleanDestination + ': ' + errData);

    if (isWindowClosed || !allowTextFallback) {
      return { ok: false, windowClosed: isWindowClosed, error: errData };
    }

    const fallbackText = cleanCaption + '\n\n📸 *Asset Link:*\n' + imageUrl;
    const textSent = await sendWhatsAppMessage(config, cleanDestination, fallbackText, retries, false);
    return { ok: textSent, windowClosed: false, error: textSent ? null : errData };
  } catch (err) {
    console.error('WhatsApp Media dispatch exception to ' + cleanDestination + ':', err.message);
    return { ok: false, windowClosed: false, error: err.message };
  }
}

async function sendWhatsAppImage(config, toTarget, imageUrl, captionText = '', retries = 2) {
  const result = await sendWhatsAppImageDetailed(config, toTarget, imageUrl, captionText, retries, true);
  return result.ok;
}

async function sendWhatsAppButtons(config, toTarget, textBody, buttons = []) {
  if (!toTarget || !buttons || buttons.length === 0 || !config?.meta?.phoneNumberId) return false;

  const cleanDestination = normalizeE164Phone(toTarget);
  if (!cleanDestination) return false;

  if (!windowStateHydrated) {
    await hydrateWindowStatesFromSupabase(config).catch(() => {});
  }

  const safeBodyText = sanitizeWaUtf8Text(String(textBody || '')).slice(0, 1020);
  const buttonLabels = buttons.slice(0, 3).map(b => String(b.title || 'Select').trim()).join(' / ');
  const maxColdChars = Number(config?.meta?.opsAlertMaxDetailChars) || 780;
  const { title: opsTitle, details: opsDetails } = summarizeMessageForOpsTemplate(
    safeBodyText + '\nReply to action: ' + buttonLabels,
    'Actionable Dispatch',
    maxColdChars
  );

  const activeOpsFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
    ? module.exports.sendOpsAlertTemplate
    : sendOpsAlertTemplate;

  if (windowStateHydrated && !isWithin24hWindow(cleanDestination)) {
    console.log('[24h Proactive Buttons Router] +' + cleanDestination + ' is cold (>23h). Delivering Utility template + staging full card...');
    if (typeof config?.queueColdTextReportForAutoDrop === 'function') {
      config.queueColdTextReportForAutoDrop(cleanDestination, opsTitle, safeBodyText + '\n\nActions: ' + buttonLabels);
    }
    const coldBtnRes = await activeOpsFn(config, cleanDestination, opsTitle, opsDetails);
    if (coldBtnRes && coldBtnRes.ok) return true;
  }

  const actionButtons = buttons.slice(0, 3).map((btn, idx) => ({
    type: 'reply',
    reply: {
      id: btn.id || ('btn_' + idx + '_' + Date.now()),
      title: formatSafeButtonTitle(btn.title, 20)
    }
  }));

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: cleanDestination,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: safeBodyText },
      action: { buttons: actionButtons }
    }
  };

  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
  const url = graphBase + '/' + config.meta.phoneNumberId + '/messages';

  try {
    const res = await fetchWithExponentialBackoff(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.meta.accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }, 2, 15000);

    if (!res || !res.ok) {
      const errTxt = res ? await res.text() : 'Network failure';

      if (errTxt.includes('131047') || errTxt.includes('131026')) {
        console.warn('[Meta 24h Sync Guard] Interactive button window closed for ' + cleanDestination + '. Routing via sendOpsAlertTemplate...');
        if (typeof config?.queueColdTextReportForAutoDrop === 'function') {
          config.queueColdTextReportForAutoDrop(cleanDestination, opsTitle, safeBodyText + '\n\nActions: ' + buttonLabels);
        }
        const tplRes = await activeOpsFn(config, cleanDestination, opsTitle, opsDetails);
        return Boolean(tplRes && tplRes.ok);
      }

      console.warn('[Meta Buttons] Rejected: ' + errTxt + '. Falling back to text.');
      const fallbackText = safeBodyText + '\n\n' + buttons.map(b => '• ' + b.title).join('\n');
      return await sendWhatsAppMessage(config, cleanDestination, fallbackText);
    }

    const resData = await res.json().catch(() => ({}));
    const wamid = resData?.messages?.[0]?.id || null;
    if (wamid) {
      registerOutboundWamidForReplay(wamid, cleanDestination, opsTitle, opsDetails, true, safeBodyText);
    }
    return true;
  } catch (err) {
    const fallbackText = safeBodyText + '\n\n' + buttons.map(b => '• ' + b.title).join('\n');
    return await sendWhatsAppMessage(config, cleanDestination, fallbackText);
  }
}

async function sendWhatsAppTemplate(config, toTarget, templateName, variablesObj, headerImageUrl = null) {
  const res = await sendWhatsAppTemplateDetailed(config, toTarget, templateName, variablesObj, headerImageUrl);
  return res.ok;
}

const MP4_URL_RX = new RegExp('\\.mp4(\\?|' + WA_RX_END + ')', 'i');

/**
 * Co-Branded Partner-Aware Warm Joy Cannon Card Builder (V6.5.7 Section 1J):
 * Supports BOTH:
 * - `buildWarmJoyCannonCardText(vars, isQuebecFrench, isHqPreview, siteRecord, options)`
 * - `buildWarmJoyCannonCardText(vars, isQuebecFrench, isHqPreview, options)`
 * Automatically switches header to `🎾 *<PARTNER> × BPC | COURT UPDATE*` (FR: `MISE À JOUR`)
 * and appends `_Installed by Bounce Padel_` (FR: `_Installé par Bounce Padel_`) when
 * `Sites -> Manufacturer` is a third-party partner (e.g., `MejorSet`).
 */
function buildWarmJoyCannonCardText(vars = {}, isQuebecFrench = false, isHqPreview = false, siteRecordOrOptions = null, maybeOptions = {}) {
  const fourthIsSite = Boolean(
    siteRecordOrOptions &&
    typeof siteRecordOrOptions === 'object' &&
    (siteRecordOrOptions.fields || (!('customCaption' in siteRecordOrOptions) && !('isProactiveBroadcast' in siteRecordOrOptions) && siteRecordOrOptions.id))
  );
  const siteRecord = fourthIsSite
    ? siteRecordOrOptions
    : (siteRecordOrOptions?.siteRecord || maybeOptions?.siteRecord || null);
  const options = fourthIsSite ? (maybeOptions || {}) : (siteRecordOrOptions || {});

  const brandResolver = (typeof module.exports?.resolveJoyCannonPartnerBrand === 'function')
    ? module.exports.resolveJoyCannonPartnerBrand
    : resolveJoyCannonPartnerBrand;
  const brand = brandResolver(siteRecord, vars);

  if (options?.customCaption) {
    const previewPrefix = isHqPreview
      ? '👁️ *HQ INTERNAL PREVIEW (0 External Subscribers Linked)*\n'
      : '';
    return sanitizeWaUtf8Text(previewPrefix + String(options.customCaption).trim());
  }

  const projectName = sanitizeWaUtf8Text(vars.projectName || 'Bounce Padel Court');
  const milestoneTitle = sanitizeWaUtf8Text(vars.milestoneTitle || (isQuebecFrench ? 'Étape vérifiée' : 'Milestone Reached'));
  const progressStr = sanitizeWaUtf8Text(vars.progressStr || (isQuebecFrench ? '[██████████] Prêt à jouer' : '[██████████] Ready'));
  const summary = sanitizeWaUtf8Text(vars.summary || (isQuebecFrench
    ? 'L’inspection du chantier est terminée et le terrain avance selon l’échéancier.'
    : 'Court maintenance and inspection complete.'));

  const isClientFr = Boolean(isQuebecFrench && !isHqPreview);
  const footerLine = brand.isPartner
    ? ('\n' + (isClientFr ? (brand.frFooter || '_Installé par Bounce Padel_') : (brand.enFooter || '_Installed by Bounce Padel_')))
    : '';

  if (options?.isProactiveBroadcast) {
    if (isClientFr) {
      return [
        brand.frProjectHeader || brand.frHeader || '🎾 *BOUNCE PADEL | MISE À JOUR DU PROJET*',
        '━━━━━━━━━━━━━━━━━━━━',
        '🏟️ *Projet :* ' + projectName,
        '📌 *Sujet :* ' + milestoneTitle,
        '━━━━━━━━━━━━━━━━━━━━',
        summary + footerLine
      ].join('\n');
    }
    const previewBannerProactive = isHqPreview
      ? '👁️ *HQ INTERNAL PREVIEW (0 External Subscribers Linked)*\n'
      : '';
    return previewBannerProactive + [
      brand.enProjectHeader || brand.enHeader || '🎾 *BOUNCE PADEL | PROJECT UPDATE*',
      '━━━━━━━━━━━━━━━━━━━━',
      '🏟️ *Project:* ' + projectName,
      '📌 *Update:* ' + milestoneTitle,
      '━━━━━━━━━━━━━━━━━━━━',
      summary + footerLine
    ].join('\n');
  }

  if (isClientFr) {
    return [
      brand.frStatusHeader || brand.frHeader || '🎾 *BOUNCE PADEL | MISE À JOUR DU TERRAIN*',
      '━━━━━━━━━━━━━━━━━━━━',
      '🏟️ *Projet :* ' + projectName,
      '🏁 *Étape :* ' + milestoneTitle,
      '📊 *Progression :* ' + progressStr,
      '━━━━━━━━━━━━━━━━━━━━',
      summary + footerLine
    ].join('\n');
  }

  const previewBanner = isHqPreview
    ? '👁️ *HQ INTERNAL PREVIEW (0 External Subscribers Linked)*\n'
    : '';

  return previewBanner + [
    brand.enStatusHeader || brand.enHeader || '🎾 *BOUNCE PADEL | COURT STATUS UPDATE*',
    '━━━━━━━━━━━━━━━━━━━━',
    '🏟️ *Project:* ' + projectName,
    '🏁 *Milestone:* ' + milestoneTitle,
    '📊 *Progress:* ' + progressStr,
    '━━━━━━━━━━━━━━━━━━━━',
    summary + footerLine
  ].join('\n');
}

async function fanOutToSubscribers(
  config,
  phoneNumbersData,
  variablesObjOrText,
  imageUrl = null,
  siteRecord = null,
  airtableWriteWithAutoDrop = null,
  options = {}
) {
  if (!windowStateHydrated) {
    await hydrateWindowStatesFromSupabase(config).catch(() => {});
  }

  let rawNumbers = [];
  if (Array.isArray(phoneNumbersData)) {
    for (const entry of phoneNumbersData) {
      if (typeof entry === 'string') {
        rawNumbers.push(...entry.split(/[,;\n]+/));
      } else if (entry !== null && entry !== undefined) {
        rawNumbers.push(String(entry));
      }
    }
  } else if (typeof phoneNumbersData === 'string') {
    rawNumbers = phoneNumbersData.split(/[,;\n]+/);
  }

  const cleanNumbers = rawNumbers
    .map(n => normalizeE164Phone(n))
    .filter(n => n.length >= 10 && n.length <= 15);

  const uniqueTargets = [...new Set(cleanNumbers)];
  const adminPhone = normalizeE164Phone(config?.meta?.targetVerifiedPhone || '');

  const isSafeImageUrl = typeof imageUrl === 'string' && /^https?:\/\//i.test(imageUrl) && !MP4_URL_RX.test(imageUrl);
  const headerMedia = isSafeImageUrl
    ? imageUrl
    : (config?.meta?.defaultHeroImageUrl || DEFAULT_FALLBACK_COURT_IMAGE_URL);

  const isQuebecFrench = Boolean(
    options?.forceFrench === true ||
    (siteRecord && typeof config?.isQuebecSite === 'function' && config.isQuebecSite(siteRecord))
  );

  const brandResolver = (typeof module.exports?.resolveJoyCannonPartnerBrand === 'function')
    ? module.exports.resolveJoyCannonPartnerBrand
    : resolveJoyCannonPartnerBrand;
  const partnerBrand = brandResolver(siteRecord, typeof variablesObjOrText === 'object' ? variablesObjOrText : null);

  // Use CommonJS `module.exports` references so `server.js` V6.5.7 MAID-v25 + Partner × BPC + 131053 bridge is NEVER bypassed!
  const activeClientCascadeFn = (typeof module.exports?.dispatchPriorityTemplateCascade === 'function')
    ? module.exports.dispatchPriorityTemplateCascade
    : dispatchPriorityTemplateCascade;
  const activeOpsTemplateFn = (typeof module.exports?.sendOpsAlertTemplate === 'function')
    ? module.exports.sendOpsAlertTemplate
    : sendOpsAlertTemplate;

  // Executive Zero-Subscriber Internal Joy Cannon Preview (renders `<PARTNER> × BPC | COURT UPDATE` on partner builds!)
  if (uniqueTargets.length === 0) {
    if (adminPhone && typeof variablesObjOrText === 'object' && variablesObjOrText !== null) {
      console.log('[Joy Cannon] 0 external subscribers on "' + (variablesObjOrText.projectName || 'Court') + '" — dispatching internal HQ preview.');
      const previewCaption = buildWarmJoyCannonCardText(variablesObjOrText, false, true, siteRecord, options);
      await sendWhatsAppImageDetailed(config, adminPhone, headerMedia, previewCaption, 1, true).catch(() => {});
      return { deliveredCount: 1, fallbackCount: 0, blockedCount: 0, uniqueTargetCount: 0, internalPreviewOnly: true };
    }
    console.log('[Joy Cannon] No valid E164 subscriber numbers found.');
    return { deliveredCount: 0, fallbackCount: 0, blockedCount: 0, uniqueTargetCount: 0 };
  }

  if (typeof variablesObjOrText === 'string') {
    for (const target of uniqueTargets) {
      await sendWhatsAppMessage(config, target, variablesObjOrText);
    }
    return { deliveredCount: uniqueTargets.length, fallbackCount: 0, blockedCount: 0, uniqueTargetCount: uniqueTargets.length };
  }

  const baseVarsWithBrand = {
    ...variablesObjOrText,
    ...(partnerBrand.isPartner ? { manufacturer: partnerBrand.displayName } : {})
  };

  let localizedClientVars = {
    ...baseVarsWithBrand,
    preferredLocale: isQuebecFrench ? 'fr' : 'en'
  };

  if (isQuebecFrench && typeof config?.translateTextToTargetLanguage === 'function') {
    try {
      const [frMile, frProg, frSumm] = await Promise.all([
        config.translateTextToTargetLanguage(baseVarsWithBrand.milestoneTitle || 'Milestone Reached', 'fr', 'fr-CA'),
        config.translateTextToTargetLanguage(baseVarsWithBrand.progressStr || 'On Schedule', 'fr', 'fr-CA'),
        config.translateTextToTargetLanguage(baseVarsWithBrand.summary || 'Construction progressing on schedule.', 'fr', 'fr-CA')
      ]);
      localizedClientVars = {
        ...localizedClientVars,
        milestoneTitle: frMile || localizedClientVars.milestoneTitle,
        progressStr: frProg || localizedClientVars.progressStr,
        summary: frSumm || localizedClientVars.summary
      };
    } catch (frErr) {
      console.warn('[Joy Cannon fr-CA Translation Fallback]:', frErr.message);
    }
  }

  // Proactively pre-warm Meta `media_id` ONCE (using RAM-cached hero buffer when available) before looping subscribers
  await resolveGuaranteedHeaderMediaId(config, headerMedia, options?.heroBuffer || null).catch(() => null);

  console.log(
    '[Joy Cannon] Broadcasting ' +
    (options?.isProactiveBroadcast ? 'PROACTIVE /JOY ' : 'milestone ') +
    '(' + (isQuebecFrench ? 'fr-CA' : 'en') +
    (partnerBrand.isPartner ? (' | ' + partnerBrand.headerBrand + ' × BPC') : '') +
    ') for "' + (baseVarsWithBrand.projectName || 'Court') + '" to ' + uniqueTargets.length +
    ' unique subscriber(s): [' + uniqueTargets.join(', ') + ']'
  );

  const blockedDiagnostics = [];
  let deliveredCount = 0;
  let fallbackCount = 0;

  for (const target of uniqueTargets) {
    try {
      const targetIsWarm = isWithin24hWindow(target);
      const isTeammate = await isInternalWorkerPhone(config, target);
      const isFrenchTarget = Boolean(isQuebecFrench && target !== adminPhone && !isTeammate);

      // 1. Warm HQ or Warm Internal Teammate (Bob / Rob inside 23h inbound window):
      if ((target === adminPhone || isTeammate) && targetIsWarm) {
        const teamCaption = buildWarmJoyCannonCardText(baseVarsWithBrand, false, false, siteRecord, options);
        const teamImgRes = await sendWhatsAppImageDetailed(config, target, headerMedia, teamCaption, 1, false);
        if (teamImgRes.ok) {
          console.log('[Joy Cannon] Delivered warm photo card directly to internal teammate +' + target);
          deliveredCount++;
          continue;
        }
      }

      // 2. Warm External Client on Third-Party Partner Court (e.g. `MejorSet`):
      // Deliver the co-branded `🎾 *MEJORSET × BPC | COURT UPDATE*` warm photo card directly whenever their 24h window is open,
      // falling through cleanly to `court_status_update_v2` (with `(MEJORSET × BPC)` + `Installed by Bounce Padel` attribution) when cold!
      if (partnerBrand.isPartner && targetIsWarm && target !== adminPhone && !isTeammate) {
        const warmPartnerVars = isFrenchTarget ? localizedClientVars : baseVarsWithBrand;
        const warmPartnerCaption = buildWarmJoyCannonCardText(warmPartnerVars, isFrenchTarget, false, siteRecord, options);
        const warmPartnerRes = await sendWhatsAppImageDetailed(config, target, headerMedia, warmPartnerCaption, 1, false);
        if (warmPartnerRes.ok) {
          console.log('[Joy Cannon] Delivered warm co-branded ' + partnerBrand.headerBrand + ' × BPC photo card to +' + target);
          deliveredCount++;
          continue;
        }
      }

      // 3. Approved Utility/Client Template Cascade via live MAID-v25 + media_id bridge (passes `targetSite: siteRecord`)
      const activeVarsForTarget = (target === adminPhone || isTeammate) ? baseVarsWithBrand : localizedClientVars;
      const tplResult = await activeClientCascadeFn(
        config,
        target,
        activeVarsForTarget,
        headerMedia,
        {
          targetSite: siteRecord || null,
          forceFrench: isFrenchTarget,
          allowHelloWorldWake: false
        }
      );

      if (tplResult && tplResult.ok) {
        deliveredCount++;
        console.log('[Joy Cannon] Delivered template "' + (tplResult.templateUsed || 'court_status_update_v2') + '" to +' + target + ' (wamid=' + (tplResult.wamid || 'ok') + ')');

        if (tplResult.wamid) {
          registerOutboundWamidForReplay(
            tplResult.wamid,
            target,
            (activeVarsForTarget.projectName || 'Court') + ' — ' + (activeVarsForTarget.milestoneTitle || 'Update'),
            (activeVarsForTarget.summary || 'Court milestone update.').slice(0, 240),
            true
          );
        }

        const shapeKey = (tplResult.templateUsed || '') + '::' + (isFrenchTarget ? 'fr' : 'en');
        const usedShape = tplResult.templateUsed ? resolvedTemplateShapeCache.get(shapeKey) : null;
        if (usedShape && !usedShape.includeImageHeader && isSafeImageUrl && targetIsWarm) {
          const photoLabel = isFrenchTarget
            ? ('📸 *' + (activeVarsForTarget.projectName || 'Terrain') + ' — Dernière photo*')
            : ('📸 *' + (activeVarsForTarget.projectName || 'Court') + ' — Latest Photo*');
          sendWhatsAppImageDetailed(config, target, headerMedia, photoLabel, 0, false).catch(() => {});
        }
        continue;
      }

      // 4. Warm External Client Fallback (if template rejected while client is within 24h window)
      if (targetIsWarm) {
        const fallbackCaption = buildWarmJoyCannonCardText(
          activeVarsForTarget,
          isFrenchTarget,
          false,
          siteRecord,
          options
        );

        const imgResult = await sendWhatsAppImageDetailed(config, target, headerMedia, fallbackCaption, 1, false);
        if (imgResult.ok) {
          console.log('[Joy Cannon] Delivered warm image fallback to +' + target);
          fallbackCount++;
          continue;
        }
      }

      // 5. Cold Internal Teammate Rescue (e.g., Rob +13435405666 outside 24h window if client image template rejected):
      if (isTeammate) {
        console.warn('[Joy Cannon] Client template rejected for cold teammate +' + target + ' (' + (tplResult?.reason || 'unknown') + '). Rescuing via titan_ops_alert...');
        const opsRescue = await activeOpsTemplateFn(
          config,
          target,
          (baseVarsWithBrand.projectName || 'Bounce Padel') + ' — ' + (baseVarsWithBrand.milestoneTitle || 'Court Update'),
          (baseVarsWithBrand.summary || 'Court update logged.').slice(0, 320),
          headerMedia
        );
        if (opsRescue && opsRescue.ok) {
          console.log('[Joy Cannon] Rescued cold teammate +' + target + ' via "' + (opsRescue.templateUsed || 'titan_ops_alert') + '" (wamid=' + (opsRescue.wamid || 'ok') + ')');
          if (opsRescue.wamid) {
            registerOutboundWamidForReplay(
              opsRescue.wamid,
              target,
              (baseVarsWithBrand.projectName || 'Bounce Padel') + ' — ' + (baseVarsWithBrand.milestoneTitle || 'Update'),
              (baseVarsWithBrand.summary || 'Court update.').slice(0, 320),
              false
            );
          }
          fallbackCount++;
          continue;
        }
      }

      const reasonStr = String(tplResult?.reason || 'Template unavailable');
      const formattedReason = reasonStr.startsWith('[') || reasonStr.startsWith('WABA Mismatch')
        ? reasonStr
        : ((tplResult?.templateUsed ? '[' + tplResult.templateUsed + '] ' : '') + reasonStr);

      console.error('[Joy Cannon] FAILED delivery to +' + target + ' (teammate=' + isTeammate + '): ' + formattedReason);

      if (target !== adminPhone) {
        blockedDiagnostics.push({
          phone: '+' + target,
          isTeammate,
          templateReason: formattedReason
        });
      }
    } catch (err) {
      console.error('[Joy Cannon] Subscriber dispatch error for ' + target + ':', err.message);
      if (target !== adminPhone) {
        blockedDiagnostics.push({
          phone: '+' + target,
          isTeammate: false,
          templateReason: err.message
        });
      }
    }
  }

  if (blockedDiagnostics.length > 0 && adminPhone) {
    const lines = blockedDiagnostics.map(d =>
      '• *' + d.phone + '*' + (d.isTeammate ? ' _(Team)_' : ' _(Client)_') + ' — Template Error: _' + d.templateReason + '_'
    );
    const diagMsg = [
      '⚠️ *JOY CANNON DELIVERY DIAGNOSTIC (' + (baseVarsWithBrand.projectName || 'Court') + ')*',
      '──────────────────────────────',
      lines.join('\n')
    ].join('\n');
    await sendWhatsAppMessage(config, adminPhone, diagMsg, 1, true);

    if (!options?.isProactiveBroadcast && siteRecord?.id && typeof airtableWriteWithAutoDrop === 'function') {
      const prevNote = String(siteRecord.fields?.['Last Note'] || '').slice(0, 500);
      const fbBreadcrumb = '[JOY_CANNON_DIAG ' + getTorontoWaDateIso() + '] ' + blockedDiagnostics.map(d => d.phone + ':' + d.templateReason).join(', ');
      airtableWriteWithAutoDrop('Sites', {
        'Last Intent': 'JOY_CANNON_FALLBACK',
        'Last Note': prevNote ? fbBreadcrumb + '\n' + prevNote : fbBreadcrumb
      }, siteRecord.id).catch(() => {});
    }
  }

  return {
    deliveredCount,
    fallbackCount,
    blockedCount: blockedDiagnostics.length,
    uniqueTargetCount: uniqueTargets.length
  };
}
// === END OF WHATSAPP.JS CHUNK 2 OF 4 ===
// === START OF WHATSAPP.JS CHUNK 3 OF 4 ===
// ====================================================================
// 3. GEOSPATIAL, METEOROLOGICAL, 4-QUADRANT MAPEI 2K PU WHISPER & RETURNABLES TELEMETRY
// ====================================================================

function isIndoorSite(site) {
  if (!site) return false;
  const fields = site.fields || site;
  const candidates = [
    fields['Model Type'],
    fields['Indoor / Outdoor'],
    fields['Indoor/Outdoor'],
    fields['Environment'],
    fields['Court Classification'],
    fields['Site Type'],
    fields['Type'],
    fields['Foundation Type'],
    fields['Site Name'],
    fields['Notes'],
    fields['Last Note']
  ];
  return candidates.some(v => String(v || '').toLowerCase().includes('indoor'));
}

function isOperationalOrExecutiveSite(site) {
  if (!site) return false;
  const fields = site.fields || site;
  const mode = String(fields['Workflow Mode'] || '').trim().toUpperCase();
  const readiness = String(fields['Build Readiness Gate'] || '').toUpperCase();
  const name = String(fields['Site Name'] || '').trim().toLowerCase();
  return mode === 'EXECUTIVE' || readiness.includes('OPERATIONAL') || name === 'factory';
}

/**
 * Checks whether an outdoor installation court is currently in or entering the
 * Gate 4–7 Turf & 2K Polyurethane Adhesive seaming window (Glass installed / Silicone /
 * Lighting / Turf unrolling) so check-in telemetry appends concise Mapei 2K PU coaching.
 */
function isOutdoorTurfAdhesiveWindowSite(site) {
  if (!site || isIndoorSite(site) || isOperationalOrExecutiveSite(site)) return false;
  const f = site.fields || site;
  const mode = String(f['Workflow Mode'] || 'INSTALLATION').trim().toUpperCase();
  if (mode === 'MAINTENANCE') return false;
  const status = String(f['Site Status'] || '').trim().toUpperCase();
  if (status === 'OPEN_FOR_PLAY' || status === 'WINTERIZED_CLOSED' || status === 'ARCHIVED') return false;

  const gateBlob = (
    String(f['Current Gate'] || '') + ' ' +
    String(f['Cleared Milestones'] || '')
  ).toLowerCase();

  if (/ready\s+for\s+play|court\s+complete/i.test(gateBlob)) return false;
  return /glass|silicone|light|turf|gate\s*[4567]\b/i.test(gateBlob);
}

/**
 * 4-Quadrant Mapei Ultrabond Turf 2K PU Psychrometric Coaching Whisper (V6.5.7 Section 1I-B):
 * Uses existing Open-Meteo `temp`, `humidity`, `dewPoint`, and `precip` telemetry with zero
 * extra API calls to protect outdoor turf seam integrity across four field cure regimes:
 *  - Hard Hold (< 10°C, active rain, or dew spread <= 2.5°C): Defers to primary HOLD banner.
 *  - Q1 Cool & Damp (10°C–13.5°C & RH >= 70% or dew spread <= 3.5°C): Micro-foaming / gummy cure warning.
 *  - Q2 Hot Slab (>= 28°C): Fast pot-life flash-off (<15 min) — mix half-batches in shade.
 *  - Q3 Warm & Humid (18°C–27.9°C & RH >= 72%): Moisture-accelerated CO2 foaming — re-roll seams at 25m.
 *  - Q4 Prime Cure Window (14°C–27.9°C & RH < 70% & dew spread > 3.5°C): Clean 30–35m open time.
 */
function computeMapei2kPuCureWhisper(weather, site = null) {
  if (!weather) return '';
  if (site && !isOutdoorTurfAdhesiveWindowSite(site)) return '';

  const temp = Number(weather.temp || 0);
  const rh = Number(weather.humidity || 0);
  const dewDelta = temp - Number(weather.dewPoint || 0);

  // When a hard rain/condensation/cold hold is already active, avoid contradictory "go glue" whispers
  if (weather.isRainingOrStorm || Number(weather.precip || 0) > 0 || temp < 10 || dewDelta <= 2.5 || rh > 85) {
    return '';
  }

  if (temp >= 10 && temp <= 13.5 && (rh >= 70 || dewDelta <= 3.5)) {
    return '🧪 *Mapei 2K PU Coaching (Cool/Damp ' + temp + '°C, ' + rh + '% RH):* Slow gummy cure & micro-foaming risk — pre-wipe seam tape bone-dry, roll seams twice (20m & 45m), and weight edges before evening cooldown.';
  }
  if (temp >= 28) {
    return '🧪 *Mapei 2K PU Coaching (Hot Slab ' + temp + '°C):* Rapid pot-life flash-off (~12–15 min) — keep pails in shade, mix half-batches if needed, and drop turf into ridges immediately before skinning.';
  }
  if (temp >= 18 && rh >= 72) {
    return '🧪 *Mapei 2K PU Coaching (Humid ' + temp + '°C, ' + rh + '% RH):* Ambient moisture accelerates 2K PU foaming — keep Part A/B sealed until mix and re-roll seams at 25 min so ridges stay flat.';
  }
  if (temp >= 14 && temp < 28 && rh < 70 && dewDelta > 3.5) {
    return '🧪 *Mapei 2K PU Coaching (Prime Window ' + temp + '°C, Δ' + dewDelta.toFixed(1) + '°C dew spread):* Optimal ~30–35 min open working time for full-length seam & line bonding.';
  }
  return '🧪 *Mapei 2K PU Coaching (Cool ' + temp + '°C):* Extended cure window — allow extra tack time before heavy roller passes or silica sand infill.';
}

function buildReturnablesTrackerCard(sites = []) {
  try {
    const safeSites = Array.isArray(sites) ? sites.filter(Boolean) : [];
    const priorityPickup = [];
    const activeStaging = [];

    for (const site of safeSites) {
      if (isOperationalOrExecutiveSite(site)) continue;
      const f = site.fields || {};
      const name = sanitizeWaUtf8Text(String(f['Site Name'] || 'Unnamed Court').trim());
      const hasAFrames = String(f['A-Frames On Site'] || '').trim().toLowerCase() === 'yes';
      const hasCrates = String(f['Steel Crates On Site'] || '').trim().toLowerCase() === 'yes';

      if (!hasAFrames && !hasCrates) continue;

      const tags = [];
      if (hasAFrames) tags.push('A-Frame');
      if (hasCrates) tags.push('Steel Crates');

      const mode = String(f['Workflow Mode'] || '').trim().toUpperCase();
      const status = String(f['Site Status'] || '').trim().toUpperCase();
      const gateStr = String(f['Current Gate'] || '').toLowerCase();

      const isReadyOrMaint =
        mode === 'MAINTENANCE' ||
        status === 'OPEN_FOR_PLAY' ||
        (gateStr.includes('ready for play') && mode !== 'INSTALLATION');

      const line = '• *' + name + ':* ' + tags.join(' + ');
      if (isReadyOrMaint) {
        priorityPickup.push(line);
      } else {
        activeStaging.push(line);
      }
    }

    if (priorityPickup.length === 0 && activeStaging.length === 0) {
      return [
        '🏗️ *TITAN OS | A-FRAMES & STEEL CRATES*',
        '──────────────────────────────',
        '🟢 Zero A-frames or steel crates currently flagged on-site across the fleet.',
        '',
        '_Note: Courts automatically flag A-Frames & Crates = Yes on their first installation check-in._'
      ].join('\n');
    }

    let card = '🏗️ *TITAN OS | RETURNABLES TRACKER*\n──────────────────────────────\n';

    if (priorityPickup.length > 0) {
      card += '🚨 *READY FOR PLAY — PICKUP NEEDED (' + priorityPickup.length + '):*\n' + priorityPickup.join('\n') + '\n\n';
    } else {
      card += '🟢 *Forgotten / Ready-to-Play Courts:* None\n\n';
    }

    if (activeStaging.length > 0) {
      card += '🚧 *ACTIVE INSTALLATIONS (' + activeStaging.length + '):*\n' + activeStaging.join('\n') + '\n\n';
    }

    card += '──────────────────────────────\n_Drop a pin on pickup & voice: "Picked up A-frames and crates, heading to factory"_';
    return card.trim();
  } catch (err) {
    console.error('[Returnables Card Error]:', err?.message || err);
    return '⚠️ Could not generate A-Frames & Steel Crates summary.';
  }
}

async function executeReturnablesPickup(config, site, workerName, rawNotes, airtableWriteWithAutoDrop) {
  if (!site || !site.id || typeof airtableWriteWithAutoDrop !== 'function') return false;
  try {
    const text = String(rawNotes || '').toLowerCase();
    const mentionsOnlyAFrame = /a[-\s]?frame/i.test(text) && !/crate/i.test(text);
    const mentionsOnlyCrates = /crate/i.test(text) && !/a[-\s]?frame/i.test(text);
    const itemDesc = mentionsOnlyAFrame ? 'A-Frame' : (mentionsOnlyCrates ? 'Steel Crates' : 'A-Frame & Steel Crates');

    const patch = {
      'Last Note': '[RETURNABLES PICKUP] ' + (workerName || 'Crew') + ' retrieved ' + itemDesc + ' on ' + getTorontoWaDateIso() + '.'
    };

    if (!mentionsOnlyCrates) {
      patch['A-Frames On Site'] = 'No';
      patch['A-Frames Retrieved'] = true;
    }
    if (!mentionsOnlyAFrame) {
      patch['Steel Crates On Site'] = 'No';
    }

    const res = await airtableWriteWithAutoDrop('Sites', patch, site.id);
    return Boolean(res === undefined || res === null || res?.success !== false);
  } catch (err) {
    console.error('[Returnables Pickup Error]:', err?.message || err);
    return false;
  }
}

async function geocodeAddressWithGoogle(config, addressString) {
  const apiKey = config?.google?.apiKey || process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_GEO_KEY;
  if (!apiKey || !addressString) return null;
  try {
    const cleanAddress = String(addressString).replace(/-{2,}/g, '-').replace(/[^\w\s,#.-]/gi, '').trim();
    const url = 'https://maps.googleapis.com/maps/api/geocode/json?address=' + encodeURIComponent(cleanAddress) + '&key=' + apiKey;
    const res = await fetchWithExponentialBackoff(url, {}, 2, 10000);
    if (!res || !res.ok) return null;
    const data = await res.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const loc = data.results[0].geometry.location;
      return { lat: loc.lat, lon: loc.lng, formattedAddress: data.results[0].formatted_address };
    }
    return null;
  } catch (err) {
    return null;
  }
}

function getGoogleMapsLinks(lat, lon) {
  return {
    directions: 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lon,
    satellite: 'https://www.google.com/maps/@?api=1&map_action=map&center=' + lat + ',' + lon + '&zoom=20&basemap=satellite'
  };
}

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  try {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  } catch (err) {
    console.warn('[Geo] Haversine km fallback:', err?.message || err);
    return Infinity;
  }
}

async function getHyperlocalWeather(lat, lon) {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&hourly=precipitation_probability,weather_code&forecast_hours=6';
    const res = await fetchWithExponentialBackoff(url, {}, 2, 8000);
    if (!res || !res.ok) return null;
    const data = await res.json();

    const maxPrecipProb = Math.max(...(data.hourly?.precipitation_probability || [0]));
    const currentCode = data.current?.weather_code ?? 0;
    const isRainingOrStorm = (currentCode >= 51 && currentCode <= 67) || (currentCode >= 80 && currentCode <= 82) || (currentCode >= 95 && currentCode <= 99);

    return {
      temp: data.current?.temperature_2m || 0,
      dewPoint: data.current?.dew_point_2m || 0,
      humidity: data.current?.relative_humidity_2m || 0,
      precip: data.current?.precipitation || 0,
      weatherCode: currentCode,
      isRainingOrStorm,
      windSpeed: data.current?.wind_speed_10m || 0,
      windGusts: data.current?.wind_gusts_10m || 0,
      precipProbability4h: maxPrecipProb
    };
  } catch (err) {
    return null;
  }
}

function evaluateWeatherTripwires(weather, site = null) {
  if (!weather) {
    return {
      criticalAlerts: [],
      holds: [],
      warnings: [],
      adhesiveWhisper: '',
      nominal: true,
      fallbackUsed: true,
      summaryText: '\n⚠️ *WEATHER_TELEMETRY_FALLBACK:* Open-Meteo unavailable; verify site weather visually before adhesive/glass work.'
    };
  }

  const criticalAlerts = [];
  const holds = [];
  const warnings = [];
  const dewDelta = weather.temp - weather.dewPoint;

  if (weather.weatherCode >= 95 && weather.weatherCode <= 99) {
    criticalAlerts.push('⛈️ *SEVERE WEATHER / LIGHTNING:* Evacuate court frame. Immediate safety stand-down.');
  }
  if (weather.windGusts > 60) {
    criticalAlerts.push('🌪️ *EXTREME WIND HAZARD (' + weather.windGusts + ' km/h):* Secure all loose materials. Frame and glass hazard.');
  }
  if (weather.temp < 10) {
    criticalAlerts.push('❄️ *TURF GLUE CURE HOLD (' + weather.temp + '°C):* Polyurethane adhesive failure risk. Do not glue turf seams.');
  }

  if (weather.windGusts > 37 && weather.windGusts <= 60) {
    holds.push('⛔ *WIND HOLD (' + weather.windGusts + ' km/h):* Suction cup glass installation prohibited.');
  } else if (weather.windGusts > 28) {
    warnings.push('💨 *WIND WARNING (' + weather.windGusts + ' km/h):* Approach glass seating with caution.');
  }

  if (weather.humidity > 85 || dewDelta <= 2.5) {
    holds.push('💧 *CONDENSATION HOLD:* Dew delta is ' + dewDelta.toFixed(1) + '°C (Humidity: ' + weather.humidity + '%). Pad/carpet moisture will ruin adhesive bond.');
  }

  if (weather.isRainingOrStorm || weather.precip > 0) {
    holds.push('🌧️ *RAIN HOLD:* Active rain detected. Hold outdoor gluing, glass, and mesh.');
  } else if (weather.precipProbability4h > 40) {
    warnings.push('🌦️ *RAIN PROBABILITY (' + weather.precipProbability4h + '% in 4h):* Keep blue tarps staged over open turf rolls.');
  }

  if (weather.isRainingOrStorm || weather.precip > 0 || weather.humidity > 90) {
    holds.push('⏳ *SAND INFILL HOLD:* Wet conditions detected. Silica sand must strictly be applied to dry turf.');
  }

  if (weather.temp > 35) {
    warnings.push('☀️ *HIGH HEAT ALERT (' + weather.temp + '°C):* Adhesive pot-life drops to <5 minutes. Mandatory crew shade rest cycles.');
  }

  const adhesiveWhisper = site ? computeMapei2kPuCureWhisper(weather, site) : '';
  const isNominal = holds.length === 0 && criticalAlerts.length === 0 && warnings.length === 0;
  let summaryText = '';

  if (criticalAlerts.length > 0) summaryText += '\n' + criticalAlerts.join('\n');
  if (holds.length > 0) summaryText += '\n' + holds.join('\n');
  if (warnings.length > 0) summaryText += '\n' + warnings.join('\n');
  if (isNominal) summaryText += '\n🟢 *Conditions Clear:* Wind (' + weather.windSpeed + ' km/h), Temp (' + weather.temp + '°C), and moisture clear for work.';
  if (adhesiveWhisper) summaryText += '\n' + adhesiveWhisper;

  return { criticalAlerts, holds, warnings, adhesiveWhisper, nominal: isNominal, fallbackUsed: false, summaryText };
}

// ====================================================================
// 4. IDENTITY, 6-LANGUAGE VOICE-AWARE MULTI-COURT SELECTION & DURABLE PIN LEDGER
// ====================================================================

function parseCoordinatePair(rawVal) {
  if (rawVal === null || rawVal === undefined) return null;

  if (Array.isArray(rawVal)) {
    if (rawVal.length === 0) return null;
    return parseCoordinatePair(rawVal[0]);
  }

  if (typeof rawVal === 'object') {
    const objLat = rawVal.lat ?? rawVal.latitude;
    const objLon = rawVal.lng ?? rawVal.lon ?? rawVal.longitude;
    if (objLat !== undefined && objLon !== undefined) {
      const lat = parseFloat(objLat);
      const lon = parseFloat(objLon);
      if (!isNaN(lat) && !isNaN(lon)) return { lat, lon };
    }
    return null;
  }

  const cleaned = String(rawVal)
    .replace(/Location:\s*/i, '')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .trim();

  const urlMatch = cleaned.match(/(?:@|[?&](?:q|query|ll|center|destination)=)(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i);
  if (urlMatch) {
    const lat = parseFloat(urlMatch[1]);
    const lon = parseFloat(urlMatch[2]);
    if (!isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      return { lat, lon };
    }
  }

  const match = cleaned.match(/(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    if (!isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      return { lat, lon };
    }
  }

  return null;
}

async function resolveCoordinates(config, memoryCache, rawLocationOrSite, airtableWriteWithAutoDrop, autoPersistSiteId = null) {
  let rawValue = rawLocationOrSite;
  let siteId = autoPersistSiteId;
  let siteName = null;

  if (typeof rawLocationOrSite === 'object' && rawLocationOrSite !== null) {
    if (isOperationalOrExecutiveSite(rawLocationOrSite)) {
      return null;
    }

    const fields = rawLocationOrSite.fields || rawLocationOrSite;
    siteId = rawLocationOrSite.id || autoPersistSiteId;
    siteName = fields['Site Name'] ? String(fields['Site Name']).trim() : null;

    const siteLocationKey = Object.keys(fields).find(
      k => k.trim().toLowerCase() === 'site location'
    );
    rawValue = siteLocationKey ? fields[siteLocationKey] : undefined;

    // Always prefer live parsed coordinates from `Site location` first so Airtable coordinate edits + `/refresh` take effect immediately!
    const directCoords = parseCoordinatePair(rawValue);
    if (directCoords) {
      if (siteId) memoryCache?.coordinates?.set(siteId, directCoords);
      return directCoords;
    }

    const explicitLat = fields['Latitude'] ?? fields['Lat'];
    const explicitLon = fields['Longitude'] ?? fields['Lon'] ?? fields['Lng'];
    if (explicitLat !== undefined && explicitLon !== undefined && explicitLat !== '' && explicitLon !== '') {
      const lat = parseFloat(explicitLat);
      const lon = parseFloat(explicitLon);
      if (!isNaN(lat) && !isNaN(lon)) {
        const pair = { lat, lon };
        if (siteId) memoryCache?.coordinates?.set(siteId, pair);
        return pair;
      }
    }

    if (siteId && memoryCache?.coordinates?.has(siteId)) {
      return memoryCache.coordinates.get(siteId);
    }
  } else {
    const directCoords = parseCoordinatePair(rawValue);
    if (directCoords) return directCoords;
  }

  const addressStr = Array.isArray(rawValue) ? String(rawValue[0] || '').trim() : String(rawValue || '').trim();
  if (addressStr.length > 5 && addressStr !== '[object Object]') {
    if (memoryCache?.coordinates?.has(addressStr)) {
      return memoryCache.coordinates.get(addressStr);
    }

    const googleResult = await geocodeAddressWithGoogle(config, addressStr);
    if (googleResult) {
      const coords = { lat: googleResult.lat, lon: googleResult.lon };
      memoryCache?.coordinates?.set(addressStr, coords);
      if (siteId) memoryCache?.coordinates?.set(siteId, coords);
      if (siteId && airtableWriteWithAutoDrop) {
        const coordString = googleResult.lat.toFixed(6) + ', ' + googleResult.lon.toFixed(6);
        airtableWriteWithAutoDrop('Sites', { 'Site location': coordString }, siteId).catch(() => {});
      }
      return coords;
    }
  }

  if (siteName && siteName.length > 3) {
    if (memoryCache?.coordinates?.has(siteName)) {
      return memoryCache.coordinates.get(siteName);
    }
    const googleResult = await geocodeAddressWithGoogle(config, siteName);
    if (googleResult) {
      const coords = { lat: googleResult.lat, lon: googleResult.lon };
      memoryCache?.coordinates?.set(siteName, coords);
      if (siteId) memoryCache?.coordinates?.set(siteId, coords);
      if (siteId && airtableWriteWithAutoDrop) {
        const coordString = googleResult.lat.toFixed(6) + ', ' + googleResult.lon.toFixed(6);
        airtableWriteWithAutoDrop('Sites', { 'Site location': coordString }, siteId).catch(() => {});
      }
      return coords;
    }
  }

  return null;
}

function buildMultiCourtPrompt(candidates = [], radiusMeters = 800) {
  try {
    const safeCandidates = Array.isArray(candidates)
      ? candidates.filter(s => s && !isOperationalOrExecutiveSite(s))
      : [];
    if (safeCandidates.length === 0) {
      return 'No courts found within ' + radiusMeters + 'm. Reply with the exact court name or drop a WhatsApp location pin on-site.';
    }

    const lines = safeCandidates.map((site, idx) => {
      const name = sanitizeWaUtf8Text(String(site?.fields?.['Site Name'] || site?.siteName || site?.name || site?.id || ('Court ' + (idx + 1))).trim());
      const rawDist = site?.distanceMeters ?? (typeof site?.distanceKm === 'number' ? site.distanceKm * 1000 : null);
      const dist = Number.isFinite(Number(rawDist)) ? ' (' + Math.round(Number(rawDist)) + 'm)' : '';
      return String(idx + 1) + '. ' + name + dist;
    });

    return [
      '📍 Multiple courts found within ' + radiusMeters + 'm. Reply or speak the number or court name:',
      ...lines
    ].join('\n');
  } catch (err) {
    console.error('[Multi-Court Prompt] Failed building prompt:', err?.message || err);
    return 'Multiple courts nearby. Reply or speak the court number or name to set your active site.';
  }
}

const DIRECT_COURT_NUM_RX = new RegExp('^(?:#|number\\s+|option\\s+|court\\s+|ct\\s+|cancha\\s+|pista\\s+|terrain\\s+)?(\\d{1,2})[.]?' + WA_RX_END, 'i');

/**
 * 6-Language Conversational Multi-Court Selector (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`).
 * Handles bare numbers ("4"), court phrases ("I'm working over on Fairgrounds Leaside Court 4 today"),
 * spoken "Paddle" -> "Padel" normalization, and multilingual spoken number words (including Punjabi).
 */
function resolveCourtSelection(replyText, candidates = []) {
  try {
    const raw = String(replyText || '').trim();
    const list = Array.isArray(candidates) ? candidates.filter(Boolean) : [];
    if (!raw || list.length === 0) return null;

    const normalizedReply = raw
      .toLowerCase()
      .replace(/\bpaddle\b/g, 'padel')
      .replace(/[.,!?]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const exactMatch = list.find((site) => {
      const candidateName = String(site?.fields?.['Site Name'] || site?.siteName || site?.name || '')
        .trim()
        .toLowerCase()
        .replace(/\bpaddle\b/g, 'padel')
        .replace(/\s+/g, ' ');
      return candidateName && candidateName === normalizedReply;
    });
    if (exactMatch) return exactMatch;

    const sortedByLen = [...list].sort((a, b) => {
      const aLen = String(a?.fields?.['Site Name'] || a?.siteName || a?.name || '').length;
      const bLen = String(b?.fields?.['Site Name'] || b?.siteName || b?.name || '').length;
      return bLen - aLen;
    });
    for (const site of sortedByLen) {
      const candidateName = String(site?.fields?.['Site Name'] || site?.siteName || site?.name || '')
        .trim()
        .toLowerCase()
        .replace(/\bpaddle\b/g, 'padel')
        .replace(/\s+/g, ' ');
      if (candidateName && candidateName.length >= 4 && normalizedReply.includes(candidateName)) {
        return site;
      }
    }

    const partialMatches = list.filter((site) => {
      const candidateName = String(site?.fields?.['Site Name'] || site?.siteName || site?.name || '')
        .trim()
        .toLowerCase()
        .replace(/\bpaddle\b/g, 'padel')
        .replace(/\s+/g, ' ');
      return candidateName && candidateName.includes(normalizedReply);
    });
    if (partialMatches.length === 1) return partialMatches[0];

    const wordToNum = {
      one: 1, first: 1, uno: 1, primera: 1, un: 1, une: 1, premier: 1, moja: 1, ek: 1, ikk: 1, ik: 1,
      two: 2, second: 2, dos: 2, segunda: 2, deux: 2, deuxieme: 2, mbili: 2, do: 2, duja: 2,
      three: 3, third: 3, tres: 3, tercera: 3, trois: 3, tatu: 3, teen: 3, tinn: 3, tija: 3,
      four: 4, fourth: 4, cuatro: 4, cuarta: 4, quatre: 4, nne: 4, char: 4, chaar: 4, chautha: 4,
      five: 5, fifth: 5, cinco: 5, cinq: 5, tano: 5, panch: 5, panj: 5,
      six: 6, sixth: 6, seis: 6, sita: 6, chhe: 6, chhey: 6,
      seven: 7, seventh: 7, siete: 7, sept: 7, saba: 7, saat: 7, satt: 7,
      eight: 8, eighth: 8, ocho: 8, huit: 8, nane: 8, aath: 8, atth: 8,
      nine: 9, ninth: 9, nueve: 9, neuf: 9, tisa: 9, nau: 9, naun: 9,
      ten: 10, tenth: 10, diez: 10, dix: 10, kumi: 10, das: 10
    };

    let selectedNum = null;
    const directNumMatch = normalizedReply.match(DIRECT_COURT_NUM_RX);
    if (directNumMatch) {
      selectedNum = Number(directNumMatch[1]);
    } else {
      const embeddedCourtMatch = normalizedReply.match(/\b(?:court|ct|cancha|pista|terrain|uwanja|number|option|#)\s*(\d{1,2})\b/i);
      if (embeddedCourtMatch) {
        selectedNum = Number(embeddedCourtMatch[1]);
      } else {
        for (const [word, val] of Object.entries(wordToNum)) {
          if (new RegExp('\\b' + word + '\\b', 'i').test(normalizedReply)) {
            selectedNum = val;
            break;
          }
        }
      }
    }

    if (selectedNum !== null) {
      const courtEndRx = new RegExp('\\b(?:court|ct|cancha|pista|terrain|#)?\\s*0*' + selectedNum + '\\b' + WA_RX_END, 'i');
      const courtNamedCandidate = list.filter((site) => {
        const candidateName = String(site?.fields?.['Site Name'] || site?.siteName || site?.name || '');
        return courtEndRx.test(candidateName.trim());
      });
      if (courtNamedCandidate.length === 1) return courtNamedCandidate[0];

      if (selectedNum >= 1 && selectedNum <= list.length) {
        return list[selectedNum - 1];
      }
    }

    return null;
  } catch (err) {
    console.error('[Multi-Court Selection] Failed resolving reply:', err?.message || err);
    return null;
  }
}

async function bindSiteContext(config, site, worker, callerIdentity, dispatchTarget, fromPhone, distanceMeters, userLat, userLon, airtableWriteWithAutoDrop, generateMorningEasterEgg, overriddenWeatherStr = '') {
  const workerName = sanitizeWaUtf8Text(worker?.fields?.['Full Name'] || callerIdentity?.name || 'Tech');
  const cleanDigits = normalizeE164Phone(fromPhone);
  if (cleanDigits) {
    userActiveSiteMap.set(cleanDigits, site.id);
    if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
      userActiveSiteMap.set(cleanDigits.slice(1), site.id);
    }
  }

  const partnerBrand = resolveJoyCannonPartnerBrand(site);
  if (partnerBrand.isPartner) {
    recordWaMetric('partner_installations_supervised', 1);
  }

  let distinctPinDaysCount = 0;
  let workerPinDatesArr = [];
  if (worker?.id && site?.id) {
    distinctPinDaysCount = recordWorkerSitePinDay(site, worker.id);
    workerMaintenanceArrivalMap.set(worker.id + '_' + site.id, Date.now());
    const siteMap = siteWorkerPinDaysMap.get(site.id);
    workerPinDatesArr = siteMap?.get(worker.id) ? [...siteMap.get(worker.id)].sort() : [];
  }

  if (cleanDigits && site?.id) {
    persistWorkerBindingToSupabase(config, cleanDigits, site.id, worker?.id || null, workerPinDatesArr).catch(() => {});
  }

  if (worker && worker.id) {
    try {
      await airtableWriteWithAutoDrop('Workers', { 'Current Site Bound': [site.id] }, worker.id);
    } catch (e) {
      console.warn('[Airtable Auto-Healer] Ignored missing Current Site Bound field for worker ' + worker.id);
    }
  }

  const indoor = isIndoorSite(site);
  let arrivalWeather = indoor ? '' : overriddenWeatherStr;
  let hasActiveOutdoorHold = Boolean(!indoor && overriddenWeatherStr && /HOLD|HAZARD|LIGHTNING/i.test(overriddenWeatherStr));
  let weatherFallbackUsed = false;

  if (!indoor && userLat && userLon) {
    if (!arrivalWeather) {
      const weather = await getHyperlocalWeather(userLat, userLon);
      const evaluated = evaluateWeatherTripwires(weather, site);
      arrivalWeather = evaluated.summaryText;
      weatherFallbackUsed = Boolean(evaluated.fallbackUsed);
      if (evaluated.criticalAlerts.length > 0 || evaluated.holds.length > 0) {
        hasActiveOutdoorHold = true;
      }
    } else if (isOutdoorTurfAdhesiveWindowSite(site) && !arrivalWeather.includes('Mapei 2K PU Coaching')) {
      const weather = await getHyperlocalWeather(userLat, userLon);
      const puWhisper = computeMapei2kPuCureWhisper(weather, site);
      if (puWhisper) {
        arrivalWeather = arrivalWeather + '\n' + puWhisper;
      }
    }
  }

  const cleanHoldSummary = hasActiveOutdoorHold
    ? ' | Weather Hold: ' + String(arrivalWeather).replace(/[\r\n*]+/g, ' ').trim().slice(0, 220)
    : (weatherFallbackUsed ? ' | [WEATHER_TELEMETRY_FALLBACK]' : '');

  const pinLedgerTag = serializeSitePinLedgerTag(site.id);
  const existingSiteNotes = String(site.fields?.['Notes'] || '').replace(/\[PIN_LEDGER:[^\]]*\]/g, '').trim();
  const updatedSiteNotes = pinLedgerTag
    ? (existingSiteNotes ? existingSiteNotes + '\n' + pinLedgerTag : pinLedgerTag)
    : existingSiteNotes;

  const siteBindPatch = {
    'Last Note': '[SITE BOUND] ' + workerName + ' checked in (' + Math.round(distanceMeters) + 'm from court).' + cleanHoldSummary + (pinLedgerTag ? ' ' + pinLedgerTag : ''),
    'Last Intent': hasActiveOutdoorHold
      ? 'WEATHER_HOLD_OBSERVED'
      : (weatherFallbackUsed ? 'WEATHER_TELEMETRY_FALLBACK' : 'PRESENCE_VERIFIED')
  };
  if (pinLedgerTag) {
    siteBindPatch['Notes'] = updatedSiteNotes;
  }

  airtableWriteWithAutoDrop('Sites', siteBindPatch, site.id).catch(() => {});

  const isMaintenance = site.fields['Workflow Mode'] === 'MAINTENANCE';
  const statusLine = isMaintenance
    ? '🛠️ *Mode:* Maintenance'
    : '📊 *Gate Status:* ' + (site.fields['Current Gate'] || 'Active');

  const pinDayBadge = (!isMaintenance && distinctPinDaysCount > 0)
    ? '\n📅 *Crew Check-In Days Logged:* Day ' + distinctPinDaysCount
    : '';

  const partnerBadge = partnerBrand.isPartner
    ? '\n🤝 *Kit Manufacturer:* ' + partnerBrand.displayName + ' _(Installed by Bounce Padel)_'
    : '';

  const environmentLine = indoor ? '\n🏢 *Environment:* Indoor Climate-Controlled (Weather Holds Bypassed)' : '';

  let checkinCard =
    '📍 *TITAN OS | SITE CONTEXT BOUND*\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '🏟️ *Court:* ' + sanitizeWaUtf8Text(String(site.fields['Site Name'] || '').trim()) + '\n' +
    '👤 *Technician:* ' + workerName + '\n' +
    '📏 *Distance:* ' + Math.round(distanceMeters) + 'm from court pin\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    statusLine + pinDayBadge + partnerBadge + environmentLine + '\n' +
    (arrivalWeather ? '\n🌤️ *Site Telemetry:*\n' + arrivalWeather + '\n' : '') +
    '\n👉 Ready for pre-work sweep, punch list updates, or supply requests.';

  const resolvedLang = typeof config?.resolveCallerReplyLanguage === 'function'
    ? config.resolveCallerReplyLanguage(cleanDigits || fromPhone, worker, null)
    : (worker?.fields?.['Language'] || 'English');
  const todayStr = getTorontoWaDateIso();

  if (dailyEasterEggTracker.get(fromPhone) !== todayStr && typeof generateMorningEasterEgg === 'function') {
    const egg = await generateMorningEasterEgg(config, resolvedLang);
    checkinCard += egg;
    dailyEasterEggTracker.set(fromPhone, todayStr);
  }

  if (
    resolvedLang &&
    resolvedLang !== 'en' &&
    !/^en/i.test(String(resolvedLang)) &&
    typeof config?.translateTextToTargetLanguage === 'function'
  ) {
    checkinCard = await config.translateTextToTargetLanguage(checkinCard, resolvedLang).catch(() => checkinCard);
  }

  await sendWhatsAppMessage(config, dispatchTarget, checkinCard);
}

function getUserBoundSiteId(fromPhone) {
  if (!fromPhone) return null;
  const cleanDigits = normalizeE164Phone(fromPhone);
  if (!cleanDigits) return null;
  if (userActiveSiteMap.has(cleanDigits)) return userActiveSiteMap.get(cleanDigits);
  if (cleanDigits.length === 11 && cleanDigits.startsWith('1') && userActiveSiteMap.has(cleanDigits.slice(1))) {
    return userActiveSiteMap.get(cleanDigits.slice(1));
  }
  return null;
}

function updateSessionContext(fromPhone, update) {
  if (!getUserBoundSiteId(fromPhone)) return;
  console.log('[Session State] Updated context for ' + fromPhone + ':', update);
}

// ====================================================================
// 5. NLP INTENT CLASSIFICATION (WITH V6.5.7 FOREGROUND SPEECH GUARD, PARENT VENUE RESOLVER & COMMAND/AP GUARDS)
// ====================================================================

const BARE_SLASHLESS_COMMAND_RX = new RegExp(
  '^(?:deliveries|pending|templates|waba|refresh|pulse|health|status|kits|installkit|install\\s+kit|bookkeeping|month-end|inoc|fab|field|report|returnables|inventory|equipment|help|checkout|checkin|joy|resync-qbo|qbo-resync|backfill-qbo|checkins|rollcall|roll-call|attendance|pins|clinic|titan-clinic|bot-clinic|healthcheck|pieces|piece|weld-pieces|uspa-pieces|weather-advisor|weather-forecast|outdoor-weather|remind-pin)' + WA_RX_END,
  'i'
);

/**
 * Resolves either an exact court name OR a multi-court parent venue name (e.g., "The Pad",
 * "Courtside", "Trounce", "Padel Park", "North Padel Club") to an authoritative entry in
 * `activeSitesList` (preferring `<Venue> Court 1` or `<Venue> 1`) so logistics/navigation
 * requests never drop `referenced_site_name` to null and fall back to stale GPS coordinates.
 */
function resolveParentVenueToRegistrySite(rawCandidate, rawUtterance, activeSitesList = []) {
  const registry = Array.isArray(activeSitesList)
    ? activeSitesList.map(s => String(s || '').trim()).filter(Boolean)
    : [];
  if (registry.length === 0) return rawCandidate || null;

  const norm = (str) => String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\bpaddle\b/g, 'padel')
    .replace(/[.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (rawCandidate) {
    const cNorm = norm(rawCandidate);
    const exactHit = registry.find(s => norm(s) === cNorm);
    if (exactHit) return exactHit;

    const court1Hit =
      registry.find(s => norm(s) === cNorm + ' court 1') ||
      registry.find(s => norm(s) === cNorm + ' 1') ||
      registry.find(s => norm(s).startsWith(cNorm + ' court ')) ||
      registry.find(s => norm(s).startsWith(cNorm + ' '));
    if (court1Hit) return court1Hit;
  }

  // Fallback scan on utterance for multi-court parent prefixes ("at The Pad", "to site the pad", "at Trounce")
  const uNorm = norm(rawUtterance);
  if (uNorm.length >= 4) {
    const sortedExact = [...registry].sort((a, b) => b.length - a.length);
    for (const s of sortedExact) {
      const sNorm = norm(s);
      if (sNorm.length >= 4 && uNorm.includes(sNorm)) {
        return s;
      }
    }

    const venueRoots = new Map();
    for (const s of registry) {
      const m = s.match(/^(.*?)\s+(?:Court\s*)?1$/i);
      if (m && m[1] && m[1].trim().length >= 4) {
        const rootNorm = norm(m[1]);
        if (!venueRoots.has(rootNorm)) {
          venueRoots.set(rootNorm, s);
        }
      }
    }
    const sortedRoots = [...venueRoots.entries()].sort((a, b) => b[0].length - a[0].length);
    for (const [rootNorm, court1Name] of sortedRoots) {
      if (new RegExp('\\b' + rootNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(uNorm)) {
        return court1Name;
      }
    }
  }

  return null;
}

async function triageSpokenOrTextNLP(config, rawInput, activeSitesList, isAudio = false, audioItems = [], fromPhone, boundSite = null) {
  if (!isAudio && typeof rawInput === 'string') {
    const cleanTrimmed = rawInput.trim();
    if (BARE_SLASHLESS_COMMAND_RX.test(cleanTrimmed)) {
      return {
        intent: 'UNKNOWN',
        detected_language_iso: 'en',
        has_intentional_foreground_speech: true,
        is_background_music_or_ambient_chatter: false,
        referenced_site_name: null,
        scheduled_date: null,
        reported_hours: null,
        qbo_customer_name: '',
        transcript_en: cleanTrimmed,
        structured_payload: {}
      };
    }
  }

  const siteListStr = activeSitesList.map(s => String(s || '').trim()).join(', ');
  const boundSiteName = boundSite ? String(boundSite.fields?.['Site Name'] || 'Bound Site').trim() : 'None Bound';
  const boundSiteMode = boundSite ? (boundSite.fields?.['Workflow Mode'] || 'UNKNOWN') : 'NONE';
  const now = new Date();
  const currentIsoDate = getTorontoWaDateIso(now);
  const currentDayOfWeek = now.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/Toronto' });

  const intentPrompt = [
    'You are the Titan OS Ambient Intelligence Scribe. Classify the intent of the message (supports English, Spanish, Canadian French, Swahili, Hindi, Punjabi, and multilingual voice notes).',
    'Current Date (America/Toronto): ' + currentIsoDate + ' (' + currentDayOfWeek + ')',
    'Active Registry: [' + siteListStr + ']',
    'Currently Bound Site: ' + boundSiteName,
    'Currently Bound Site Mode: ' + boundSiteMode,
    '',
    'Input: "' + (typeof rawInput === 'string' ? rawInput : 'Spoken Voice Memo') + '"',
    '',
    'Respond STRICTLY with JSON:',
    '{',
    '  "intent": "WEEKLY_HOURS_LOG|SUPPLIER_STEEL_DISPATCH|SUPPLIER_CRATE_READY|BROKEN_TOOL_REPORT|CREATE_MAINTENANCE_TICKET|CREATE_ESTIMATE|CONVERT_ESTIMATE|CREATE_INVOICE|CHANGE_ORDER|AR_LOOKUP|ORACLE_QUERY|INVENTORY_QUERY|INVENTORY_UPDATE|EQUIPMENT_QUERY|EQUIPMENT_UPDATE|RETURNABLES_QUERY|RETURNABLES_PICKUP|READINESS_QUERY|NAVIGATION_QUERY|COURT_SPECS_QUERY|DYNAMIC_SITE_UPDATE|LOGISTICS_DISPATCH|LEDGER_QUERY|UNKNOWN",',
    '  "has_intentional_foreground_speech": boolean (true if a real speaker is intentionally talking or typed text; false if audio is only background radio/music lyrics, rotary-hammer/grinder shop noise, or pocket-dial static),',
    '  "is_background_music_or_ambient_chatter": boolean (true ONLY if audio is background radio/music lyrics or shop tool noise without intentional foreground speech),',
    '  "detected_language_iso": "en|es|fr|sw|hi|pa (detect STRICTLY from intentional foreground speech or typed text — NEVER from background radio lyrics or worker names!)",',
    '  "referenced_site_name": "string or null (MUST match a court name from Active Registry if mentioned — normalize spoken Paddle to Padel; if a multi-court parent club like The Pad, Trounce, or Courtside is named without a court number, pick its Court 1 entry — else null. NEVER invent phonetic court names like algheuser!)",',
    '  "scheduled_date": "YYYY-MM-DD or null (resolve relative dates like this coming Wednesday, tomorrow, or next Monday using Current Date)",',
    '  "reported_hours": number or null (extract numeric weekly/total hours worked if intent is WEEKLY_HOURS_LOG, else null),',
    '  "qbo_customer_name": "string (extract the client name ONLY for customer sales estimates/invoices/AR, else empty string)",',
    '  "transcript_en": "string (the english translation of the intentional foreground speech or text; empty string if background noise only)",',
    '  "structured_payload": {}',
    '}',
    '',
    'Rules:',
    '- If the user sends a command without explicit update data, DO NOT extract null values inside structured_payload. Return an empty JSON object {} for structured_payload.',
    '- BARE COMMANDS, SUBSCRIBER ASSIGNMENTS & PAYROLL/AP BONUS GUARDRAILS:',
    '  1. Single-word or slashless admin commands ("Deliveries", "Pending", "Templates", "Refresh", "Pulse", "Health", "Status", "Kits", "Bookkeeping", "Joy", "Checkins", "Rollcall", "Clinic", "Pieces", "Resync-qbo", "Weather-advisor") MUST be classified as UNKNOWN.',
    '  2. Contractor / crew payout requests, bonus vouchers, QBO Supplier Bills, e-transfer requests, or self-billing vouchers (e.g., "Can you create $1000 bonus voucher payment for Yeikol", "Pay Morris $2,000 for The Pad Court 3 — already sent e-transfer", "Send me installation payment for Trounce Court 3", "One turf install 800") MUST be classified as UNKNOWN (NEVER as AR_LOOKUP, CREATE_INVOICE, or CREATE_ESTIMATE!). AR_LOOKUP and CREATE_INVOICE are strictly for external customer sales invoices/receivables.',
    '  3. Assigning or adding WhatsApp contacts/subscribers to courts (e.g., "Can you assign Luis to Fairgrounds Court 1 Court 2 Court 3 and Court 4", "Please add to the pad sites 1 - 6") MUST be classified as UNKNOWN so the subscriber router handles multi-court linking (NEVER classify as DYNAMIC_SITE_UPDATE and NEVER put "Site Name" inside structured_payload!).',
    '  4. Ticket handoff or takeover notes (e.g., "Ranji has taken over ticket and will go trounce court 3 with items", "Hand off to Yeikol", "I spoke with Ranjit, he is taking the requested material") MUST be classified as UNKNOWN (NEVER spawn a duplicate LOGISTICS_DISPATCH).',
    '- RECEIPT & PAYMENT-QUESTION GUARDRAILS:',
    '  1. Explanations of a store receipt, return slip, refund slip, or small hardware purchase (e.g., "This one for a return slip for one bag of cement and a shovel", "Only the $45.19 for the shutter", "Is only the ticket from Canadian Tire", "No, no pay card, I need pay only this invoice") MUST be classified as UNKNOWN (NEVER as LOGISTICS_DISPATCH, CREATE_INVOICE, or WEEKLY_HOURS_LOG).',
    '  2. Payment-method questions or rate-math checks (e.g., "E-Transfer?", "I thought 960 dollars was right?") MUST be classified as UNKNOWN.',
    '- BROKEN_TOOL_REPORT: If a worker reports that a field power tool broke, burned out, or needs replacement (e.g., "Drill broke, we will buy new drill tomorrow", "Rotary hammer died"), classify strictly as BROKEN_TOOL_REPORT (NEVER as LOGISTICS_DISPATCH).',
    '- SUPPLIER PIPELINE ("Be Water" Shop -> JFab Paint / Galvanizing -> Site):',
    '  1. SUPPLIER_STEEL_DISPATCH: If a driver/worker states they are loading, taking, hauling, or sending raw or galvanized steel / a court kit to John, JFab, Cambridge galvanizing, Bruce County, or the paint shop (e.g., "Taking Kit 14 to John for black paint", "Galvanized court is ready for painting"), classify strictly as SUPPLIER_STEEL_DISPATCH. Extract any explicit site/kit ID into referenced_site_name (NEVER inherit an unmentioned site!) and put {"kit_label": "string", "paint_color": "string or Unspecified", "supplier": "JFab", "notes": "any missing/galvanizing notes"} into structured_payload.',
    '  2. SUPPLIER_CRATE_READY: If the paint shop / fabricator (e.g., John / JFab) or worker reports that painted steel / a court crate is finished, painted, crated, or ready for pickup at the paint shop (e.g., "Black court Kit 14 is painted and crated, ready for pickup", "Court steel is done at JFab, still waiting on galvanized entrance plates"), classify strictly as SUPPLIER_CRATE_READY. Put {"kit_label": "string", "paint_color": "string", "missing_caveats": "string or None"} into structured_payload.',
    '- WEEKLY_HOURS_LOG ("Be Water" Crew Timesheets):',
    '  - If a worker reports their weekly or total hours worked via text or voice (e.g., "52 this week", "Evening total hours 56 Thankyou", "Hello boss...67 hrs this week", "I worked 44.5 hours"), MUST classify strictly as WEEKLY_HOURS_LOG, extract the numeric hours into reported_hours, and set structured_payload to {"reported_hours": number}.',
    '- A-FRAMES & STEEL CRATES ("Be Water" Returnables):',
    '  1. RETURNABLES_QUERY: If the user asks where the A-frames or steel crates are across sites, classify strictly as RETURNABLES_QUERY and set structured_payload to {"returnables_lookup": true}.',
    '  2. RETURNABLES_PICKUP: If the user says they are picking up, retrieving, clearing, or taking empty A-frames and/or steel crates from a court site back to the factory/yard, classify strictly as RETURNABLES_PICKUP and extract referenced_site_name if mentioned.',
    '  3. Leaving Returnables Explicitly: If the user explicitly states they dropped off or left A-frames or crates at a specific site, classify as DYNAMIC_SITE_UPDATE and set structured_payload to {"A-Frames On Site": "Yes", "Steel Crates On Site": "Yes"}.',
    '- CREATE_MAINTENANCE_TICKET:',
    '  1. Explicit Scheduling / Rescheduling: If the user asks to create, log, schedule, move, or reschedule a maintenance ticket, service ticket, or daily assignment for court maintenance or glass/turf work (e.g., "Move maintenance to next Wednesday", "Schedule maintenance at RCOR for turf seam grooming"), MUST classify as CREATE_MAINTENANCE_TICKET. Extract the explicit site into referenced_site_name, resolve any date into scheduled_date (YYYY-MM-DD), and put {"item": "maintenance scope"} into structured_payload.',
    '  2. On-Site Natural Narration ("Be Water"): If Currently Bound Site Mode is "MAINTENANCE" and the technician speaks or texts naturally about arriving on-site, starting a shift, or performing maintenance work on the court, MUST classify as CREATE_MAINTENANCE_TICKET. Leave referenced_site_name null unless another site is explicitly named, set scheduled_date to "' + currentIsoDate + '", and put {"item": "described work scope"} into structured_payload.',
    '  - DO NOT classify maintenance tickets, supplier paint runs, weekly hours, receipt explanations, ticket handoffs, or A-frame pickups as LOGISTICS_DISPATCH.',
    '- LOGISTICS_DISPATCH: Only classify as LOGISTICS_DISPATCH when field crew actively need urgent parts/materials delivered to a build site or report missing kit hardware on an active install (e.g., "We are missing silicone", "We\'re missing the 4x4\'s at The Pad", "Missing bolts", "Entrance plates did not come with the installation kit"). Put {"item": "what is needed"} in structured_payload.',
    '- COURT_SPECS_QUERY: If the user asks about a specific site court details, configuration, specifications, latest video, lights, turf color, steel color, glass, manufacturer, gate, status, or address, classify as COURT_SPECS_QUERY and extract the site name or street address into referenced_site_name.',
    '- NAVIGATION_QUERY: If the user asks for directions, a map, pin, or address to drive to a site (e.g., "Can you send me directions to Trounce Court 1?", "Directions to site the pad"), classify as NAVIGATION_QUERY.',
    '- LEDGER_QUERY: If the user asks analytical questions across the fleet or database, classify as LEDGER_QUERY.',
    '- DYNAMIC_SITE_UPDATE: If the user explicitly asks to update technical site attributes (e.g., Steel Color, Turf Color, Lights, Deposit Status, Maintenance Subscribers) on an existing court, classify as DYNAMIC_SITE_UPDATE (NEVER include "Site Name" in structured_payload).',
    '- EQUIPMENT_QUERY / EQUIPMENT_UPDATE: For serialized fleet trailers, glass movers, drills, and forklifts (NOT A-frames or steel crates).',
    '- INVENTORY_QUERY / INVENTORY_UPDATE: If the user asks for their inventory list, weekly count, low stock, checks stock levels, requests shop consumables/binding wire/discs, or reports yard counts/welded piece intake/pre-paint QC.',
    '- ORACLE_QUERY: If the user asks engineering, blueprint, concrete slab thickness, anchor bolt torque, hurricane wind-load, BOM counts, or lighting specification questions from technical manuals.',
    '- READINESS_QUERY: Only classify as READINESS_QUERY if they explicitly ask if a site is ready to mobilize or build.'
  ].join('\n');

  const contentParts = [{ text: intentPrompt }];

  if (isAudio && audioItems.length > 0) {
    for (const item of audioItems) {
      if (item.uri) {
        contentParts.push({ file_data: { mime_type: item.mimeType, file_uri: item.uri } });
      } else if (item.buffer) {
        contentParts.push({
          inline_data: {
            mime_type: item.mimeType,
            data: item.buffer.toString('base64')
          }
        });
      }
    }
  }

  const payload = {
    contents: [{ parts: contentParts }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };

  const res = await callGeminiFastJson(config, payload, 2, 35000, true);

  if (!res || !res.ok) {
    const errorText = res ? await res.text() : 'Network timeout';
    throw new Error('Gemini NLP failed: ' + errorText);
  }

  const data = await res.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsed = JSON.parse(stripJsonCodeFences(rawText));

  // Section 1H Guard: If voice clip was only background radio/music or shop tool static, drop intent to UNKNOWN and preserve caller language!
  if (isAudio && (parsed?.has_intentional_foreground_speech === false || parsed?.is_background_music_or_ambient_chatter === true)) {
    console.log('[NLP Audio Noise Guard] Ignored background radio/shop noise clip from ' + (fromPhone || 'caller') + ' (language state preserved).');
    return {
      ...parsed,
      intent: 'UNKNOWN',
      referenced_site_name: null,
      transcript_en: '',
      structured_payload: {}
    };
  }

  // Hard post-parse guardrails:
  // 1. Strip any accidental "Site Name" mutation from structured_payload
  if (parsed?.structured_payload && typeof parsed.structured_payload === 'object') {
    for (const k of Object.keys(parsed.structured_payload)) {
      if (k.trim().toLowerCase() === 'site name') {
        delete parsed.structured_payload[k];
      }
    }
  }

  // 2. Post-resolve parent venue mentions ("The Pad" -> "The Pad Court 1") against activeSitesList
  // Note: SUPPLIER_STEEL_DISPATCH / SUPPLIER_CRATE_READY strictly only keep `referenced_site_name` if explicitly named
  const utteranceForVenue = String(parsed?.transcript_en || (typeof rawInput === 'string' ? rawInput : '')).trim();
  if (
    parsed &&
    ['LOGISTICS_DISPATCH', 'NAVIGATION_QUERY', 'COURT_SPECS_QUERY', 'CREATE_MAINTENANCE_TICKET', 'RETURNABLES_PICKUP', 'READINESS_QUERY'].includes(parsed.intent)
  ) {
    const resolvedVenueSite = resolveParentVenueToRegistrySite(
      parsed.referenced_site_name,
      utteranceForVenue,
      activeSitesList
    );
    if (resolvedVenueSite) {
      parsed.referenced_site_name = resolvedVenueSite;
    }
  } else if (parsed?.referenced_site_name) {
    const validatedExact = resolveParentVenueToRegistrySite(parsed.referenced_site_name, '', activeSitesList);
    parsed.referenced_site_name = validatedExact || null;
  }

  // 3. Hard contractor bonus / supplier bill / voucher guard against customer AR_LOOKUP / CREATE_INVOICE
  if (
    parsed &&
    ['AR_LOOKUP', 'CREATE_INVOICE', 'CREATE_ESTIMATE'].includes(parsed.intent) &&
    /\b(?:bonus|voucher|supplier\s+bill|subcontractor\s+payroll|weekly\s+hours|e-?transfer\s+already\s+sent|already\s+sent\s+e-?transfer|pay\s+me|installation\s+payment|turf\s+install)\b/i.test(utteranceForVenue)
  ) {
    parsed.intent = 'UNKNOWN';
    parsed.structured_payload = {};
  }

  // Only update spoken language when intentional foreground speech is confirmed
  if (
    isAudio &&
    fromPhone &&
    parsed?.detected_language_iso &&
    parsed?.has_intentional_foreground_speech !== false &&
    parsed?.is_background_music_or_ambient_chatter !== true &&
    utteranceForVenue.length >= 2 &&
    typeof config?.recordCallerSpokenLanguage === 'function'
  ) {
    config.recordCallerSpokenLanguage(fromPhone, parsed.detected_language_iso);
  }
  return parsed;
}
// === END OF WHATSAPP.JS CHUNK 3 OF 4 ===
// === START OF WHATSAPP.JS CHUNK 4A OF 4 ===
// ====================================================================
// 6. BLIND VISUAL FORENSICS, 5-CHAPTER JOY CANNON CADENCE, RADIO-NOISE GUARD,
//    MULTIMODAL BILLABLE SITE-VARIANCE CAPTURE & CRATE GATE
// ====================================================================

const siteJoyCannonChapterMap = new Map(); // Key: site.id -> highest broadcast chapter (0..5)
const recentSiteVarianceAlertCooldownMap = new Map(); // Key: site.id -> epoch ms (4h dedup cooldown)
const SITE_VARIANCE_ALERT_COOLDOWN_MS = 4 * 60 * 60 * 1000;

const INDUSTRIAL_10_GATE_PROMPT = [
  'You are the Lead Forensic Construction Auditor for Bounce Padel.',
  'Evaluate the attached field photos/videos and spoken audio narration against the 10-Gate Padel Court Installation Standard. Naming conventions use descriptive milestone titles for absolute clarity.',
  '',
  'Gate 0: Pre-Flight Delivery Audit & Material Inspection (Inspect offloaded freight. Verify steel bundles, wire mesh panels, 12mm tempered glass panes, turf rolls, silicone, center posts, and nets. Flag offloading damage, forklift cuts to turf, or cracked/chipped glass immediately as critical blockers).',
  'Gate 1: Concrete Foundation & Sub-base Preparation (Includes bare cement foundations, indoor warehouse floors, or pre-existing sport courts. Flag large structural cracks, uneven curing, out-of-level slabs requiring shimming/grinding, or pooling water as blockers).',
  'Gate 2: Perimeter Steel Frame Erection & Anchoring (Super panoramic frames lack corner posts. Credit this gate ONLY when the 360-degree bottom steel perimeter and top steel perimeter loop are connected. Temporary 4x4 wooden supports holding top steel prior to glass are normal).',
  'Gate 3: Lower Perimeter Wire Mesh Installation (Credit ONLY when lower wire mesh panels, including integrated lower mesh entrance gates, are installed around the frame).',
  'Gate 4: Upper Perimeter Structural Wire Mesh Installation (Credit ONLY when upper wire mesh extension panels are installed around the full perimeter—do NOT credit Gate 4 if an entire wall/side is still missing upper mesh panels).',
  'Gate 5: 12mm Tempered Glass Panel Seating & Clamping (Credit ONLY when all perimeter 12mm tempered glass walls are erected and clamped—do NOT credit Gate 5 if the crew is only halfway through putting up glass on one or two sides. Flag missing bolts or cracked/unsecured glass as critical blockers).',
  'Gate 6: Non-Gating Structural Silicone Application (Verify structural silicone sealant along glass joints).',
  'Gate 7: Artificial Turf Unrolling, Seaming & Adhesion (Turf arrives in 3 pre-lined rolls. Credit when turf is laid across the entire floor, cut cleanly around the perimeter, and seams are joined).',
  'Gate 8: Silica Sand Infill Application & Grooming (Credit Gate 8 ONLY when silica sand infill has visibly been applied/spread across the turf. Do NOT credit Gate 8 on bare unsanded turf rolls. Minor uneven sand swirls still settling into fibers on a newly sanded court are normal—note gently as follow-up grooming notes, NOT as structural blockers).',
  'Gate 9: Center Net Posts & Tensioned Net Assembly (Verify two center posts and tensioned net strung across the center).',
  'Gate 10: Worksite Stewardship & Ready-for-Play Handover (Credit Gate 10 and set "cleanliness_passed": true when the court structure, glass, turf, sand, and net are complete and the playing surface itself is clear of large ladders, heavy carts, or hazardous debris—even if minor perimeter staging or light sand-brushing swirls remain outside/around the apron. Set "cleanliness_passed": false ONLY if active ladders, heavy tools, open glue buckets, or large debris remain directly on the playing surface blocking play).',
  '',
  'CRITICAL RULES:',
  '1. ADDITIVE INGESTION WITH STAGE-COMPLETION HONESTY: Credit every completed gate supported by visual evidence without punishing normal active-build staging during Gates 0-7. HOWEVER, transcribe intentional foreground narration into "spoken_transcript": if the speaker explicitly states they are still in the middle of installing a specific stage (e.g., "putting up the glass on the second side", "still have to put the top mesh up on this side", "laying turf now, sanding tomorrow"), do NOT include that unfinished gate number in "verified_gates"—credit the completed prior gates and note the active stage in "summary" and "blockers_detected".',
  '2. FOREGROUND SPEECH vs. BACKGROUND RADIO/MUSIC/TOOL NOISE GUARD: Set "has_intentional_foreground_speech": true ONLY when a technician is intentionally speaking/narrating to the camera. If the audio track is silent, background warehouse radio/music lyrics (e.g. Spanish/English songs playing in a venue), rotary-hammer/grinder noise, or distant indistinct chatter, set "has_intentional_foreground_speech": false, "is_background_music_or_ambient_chatter": true, and leave "spoken_transcript": "". NEVER infer "detected_language_iso" from background music or worker names!',
  '3. SPOKEN SITE & 6-LANGUAGE EXTRACTION: If an intentional foreground speaker explicitly states the court/site name they are standing at (e.g., "T10 Court 3", "Courtside 2", or "Carpell"), extract that court name into "spoken_site_name" and detect their actual spoken language ISO in "detected_language_iso" (en, es, fr, sw, hi, or pa).',
  '4. MULTIMODAL BILLABLE SITE-VARIANCE CAPTURE: Set "billable_site_variance_detected": true ONLY if the video/photo or foreground narration reveals an external GC/client-caused delay or out-of-scope site condition—such as an unpoured/uncured or out-of-level concrete slab requiring extra shimming/grinding, third-party trade scissor-lifts/scaffolding/materials blocking the court footprint, standing floodwater/ice on an indoor/covered bay, or missing client power/site access. Set false for normal Bounce Padel staging.',
  '5. NO HALLUCINATION: Only output integers 0 through 10. Never credit Gate 7, 8, 9, or 10 if bare concrete/subfloor is visible inside the court cage.',
  '6. CLIENT HERO KEYFRAME SELECTION: If a video is attached, identify "best_frame_timestamp_sec" (integer seconds) representing the widest, sharpest, most level view of the court suitable for a client milestone photo.',
  '7. Return STRICTLY JSON:',
  '{',
  '  "highest_gate": number (0 to 10),',
  '  "verified_gates": [number] (ONLY integers between 0 and 10 that are substantially complete),',
  '  "lighting_fixtures_visible": boolean (true ONLY if overhead LED light fixtures or perimeter LED light bars are visibly mounted on the court frame),',
  '  "cleanliness_passed": boolean,',
  '  "has_intentional_foreground_speech": boolean,',
  '  "is_background_music_or_ambient_chatter": boolean,',
  '  "spoken_transcript": "string (verbatim transcript of intentional foreground speaker narration ONLY, or empty string if silent/background music)",',
  '  "detected_language_iso": "en|es|fr|sw|hi|pa",',
  '  "spoken_site_name": "string or null (ONLY if intentional foreground speaker explicitly names a specific court/site such as T10 Court 3, else null)",',
  '  "is_turf_replacement_only": boolean (true ONLY if speaker/context indicates turf replacement on an already-built existing court),',
  '  "billable_site_variance_detected": boolean,',
  '  "billable_site_variance_summary": "string (concise 1-sentence commercial Change-Order scope summary if billable_site_variance_detected is true, else empty string)",',
  '  "best_frame_timestamp_sec": number (seconds into video for best wide still photo, default 2),',
  '  "blockers_detected": ["string (unfinished active-stage items, genuine defects, hazards, or follow-up touch-ups)"],',
  '  "field_observations": "string (concise material/hardware/friction notes for Dark Matter log)",',
  '  "summary": "string (concise, encouraging 2-sentence field summary describing the milestone achieved in target language)"',
  '}'
].join('\n');

const MAINTENANCE_TRIAGE_PROMPT = [
  'You are the Lead Maintenance Inspector for Bounce Padel.',
  'Inspect the attached court photos/videos AND listen carefully to EVERY word of intentional foreground spoken audio narration for active maintenance work, pre-work arrival sweeps, ball fluff/debris cleanup, silica sand top-up/re-distribution, auto-broom turf grooming, seam conditioning, glass/mesh/net/lighting attention, or post-work court readiness.',
  '',
  'CRITICAL RULES:',
  '1. VERBATIM AUDIO TRANSCRIPTION & PRE-WORK LOCK (HIGHEST PRIORITY): Transcribe what the foreground speaker says in the video into "spoken_transcript".',
  '   - If the speaker says they are GETTING READY TO, ABOUT TO, GOING TO, STARTING TO, BEGINNING TO, or HERE TO clean, sand, brush, groom, or do maintenance (e.g., "Getting ready to clean and sand Padel Park Court 1", "Starting maintenance on Court 2", "Before brushing"), you MUST set "is_pre_work_checkin": true AND "cleanliness_passed": false ("Maintenance in Progress") — EVEN IF the court turf already looks clean visually in the video!',
  '   - ONLY set "is_pre_work_checkin": false and "cleanliness_passed": true when either (a) the speaker states work is FINISHED / COMPLETED / DONE / READY FOR PLAY (e.g., "We finished maintenance on Padel Park Court 1, sand is down, clean and ready for play"), OR (b) there is no pre-work speech and the groomed court is clearly finished with no tools/debris on the surface.',
  '2. FOREGROUND SPEECH vs. BACKGROUND CLUB MUSIC GUARD: Club speakers often play background music (Spanish/English pop or radio) during silent maintenance sweeps. If no technician is intentionally speaking to the camera, set "has_intentional_foreground_speech": false, "is_background_music_or_ambient_chatter": true, and "spoken_transcript": "". NEVER flip "detected_language_iso" based on club background music!',
  '3. SPOKEN SITE EXTRACTION: If an intentional foreground speaker names a specific court/site (note: speech often sounds like "Paddle Park Court 1" for "Padel Park Court 1"), extract that court name into "spoken_site_name" (normalize "Paddle" to "Padel") and detect their spoken language ISO in "detected_language_iso" (en, es, fr, sw, hi, or pa).',
  '4. NOMENCLATURE: Always use "maintenance" (never use the word "repair") in your summary and observations. When "is_pre_work_checkin" is true, write the summary in active/in-progress tense (e.g., "Pre-work maintenance check-in logged on Padel Park Court 1; surface cleaning and silica sand grooming are now underway.").',
  '5. CLIENT HERO KEYFRAME SELECTION: Identify "best_frame_timestamp_sec" (integer seconds) representing the clearest, widest, most level view of the court.',
  '',
  'Return STRICTLY JSON:',
  '{',
  '  "highest_gate": 10,',
  '  "verified_gates": [10],',
  '  "is_pre_work_checkin": boolean,',
  '  "cleanliness_passed": boolean,',
  '  "has_intentional_foreground_speech": boolean,',
  '  "is_background_music_or_ambient_chatter": boolean,',
  '  "spoken_transcript": "string (verbatim transcript of intentional foreground speaker narration ONLY, or empty string if silent/club music)",',
  '  "detected_language_iso": "en|es|fr|sw|hi|pa",',
  '  "spoken_site_name": "string or null (ONLY if intentional foreground speaker explicitly names a specific court/site such as Padel Park Court 1, else null)",',
  '  "is_turf_replacement_only": boolean,',
  '  "best_frame_timestamp_sec": number (seconds into video for best wide still photo, default 2),',
  '  "blockers_detected": ["string (concise items still in progress or pending before play)"],',
  '  "field_observations": "string (concise asset health and maintenance notes)",',
  '  "summary": "string (concise, professional 2-sentence maintenance update in target language using maintenance rather than repair)"',
  '}'
].join('\n');

const SUPPLIER_CRATE_GATE_PROMPT = [
  'You are the Supply Chain Quality Auditor for Bounce Padel inspecting a painted padel court steel crate or loaded steel transport trailer (Shop -> JFab Paint / Cambridge Galvanizing -> Site).',
  'Cross-reference BOTH the visual frames AND any spoken audio/narration in the video against Bounce Padel Standard Court Steel Kit BOM (and any attached Oracle engineering documents):',
  '- Major Steel Groups Expected in a Complete Standard Court Kit:',
  '  1. Structural Columns & Net Tensioning Posts (3m side HSS columns, 4m corner/tall HSS columns, 2x 1m net tensioning posts)',
  '  2. Light Post Extensions (4x HSS light post extensions)',
  '  3. Perimeter Welded Wire Mesh & Glass HSS Frames (Small upper 1m mesh frames, Large 3m mesh frames, side/entrance mesh frames)',
  '  4. Overhead Truss & Branding Sheet Metal Sections',
  '  5. Clips, Tabs & Entrance Plates / Thresholds (NOTE: Galvanized pieces from Cambridge or entrance plates are the #1 historical miss item—pay close attention if the speaker mentions waiting on galvanized parts, tabs, or entrance plates!)',
  '',
  'HONEST OBSERVABILITY MANDATE:',
  '- Do NOT pretend to count exact individual pieces buried inside stacked steel bundles. Verify observable major assembly groups, paint finish color, crate/tag visibility, and EVERY spoken caveat from the operator.',
  '',
  'Return STRICTLY JSON:',
  '{',
  '  "kit_or_site_label": "string (any EXPLICIT Kit ID, cardboard tag text, or site name spoken or visible, else Unspecified Kit)",',
  '  "paint_color": "string (e.g., Black, White, Blue, Galvanized, Raw/Unpainted, or Unspecified)",',
  '  "visible_assemblies": ["string (e.g., HSS Structural Columns, Welded Wire Mesh Frames, Light Post Extensions, Steel Crate)"],',
  '  "spoken_transcript": "string (exact English summary of what the speaker said in the video, or No spoken audio)",',
  '  "missing_or_pending_items": ["string (ONLY items explicitly mentioned as missing/waiting on Cambridge galvanizing by speaker, or major assembly group clearly absent)"],',
  '  "ready_for_site_pickup": boolean (true if painted/crated with no spoken missing-part caveats; false if raw steel en route or speaker notes missing parts),',
  '  "best_frame_timestamp_sec": number (default 2),',
  '  "summary": "string (concise 2-sentence executive summary for Rob and Ranjeet)"',
  '}'
].join('\n');

function siteHasLightingScope(site) {
  if (!site?.fields) return false;
  const rawLights = String(site.fields['Lights'] || site.fields['Light'] || '').trim().toLowerCase();
  return rawLights === 'yes' || rawLights.includes('perimeter');
}

function extractPersistedCanonicalGates(site, currentSweepCanonical = []) {
  const recovered = new Set();
  if (!site) return recovered;

  const f = site.fields || {};
  const hasLights = siteHasLightingScope(site);
  const activeGateSequence = hasLights ? [1, 2, 3, 4, 6, 7, 8, 9] : [1, 2, 3, 4, 7, 8, 9];

  if (site.id && siteCumulativeGatesMap.has(site.id)) {
    for (const g of siteCumulativeGatesMap.get(site.id)) {
      if (g >= 1 && g <= 8) recovered.add(g);
    }
  }

  const rawClearedVal = f['Cleared Milestones'] ?? f['Verified Milestones'] ?? '';
  const clearedRaw = Array.isArray(rawClearedVal) ? rawClearedVal.join(', ') : String(rawClearedVal);
  const strippedCleared = clearedRaw.replace(/\([^)]*\)/g, ' ');
  const explicitMatches = strippedCleared.match(/\b([1-8])\b/g);
  const hasExplicitClearedList = Boolean(explicitMatches && explicitMatches.length > 0);

  if (explicitMatches) {
    explicitMatches.forEach(m => {
      const g = parseInt(m, 10);
      if (g === 6 && !hasLights) return;
      recovered.add(g);
    });
  }

  const currentGateRaw = String(f['Current Gate'] || '');
  const currentGateLower = currentGateRaw.toLowerCase();
  const ratioMatch = currentGateRaw.match(/\((\d+)\s*\/\s*(\d+)/);
  const verifiedCountCap = ratioMatch ? parseInt(ratioMatch[1], 10) : null;

  const titleToCanonical = [
    { kw: 'foundation and site readiness', gate: 1 },
    { kw: 'steel frame up', gate: 2 },
    { kw: '360° steel frame & mesh up', gate: 3 },
    { kw: 'side mesh and upper mesh up', gate: 3 },
    { kw: 'panoramic glass installed', gate: 4 },
    { kw: 'glass installed', gate: 4 },
    { kw: 'silicone applied', gate: 5 },
    { kw: 'lighting up', gate: 6 },
    { kw: 'perimeter lighting', gate: 6 },
    { kw: 'turf installed & silica sand in', gate: 7 },
    { kw: 'turf installed and sand is in', gate: 7 },
    { kw: 'net posts and net are up', gate: 8 },
    { kw: 'court complete & ready for play', gate: 8 },
    { kw: 'site is clean and ready for play', gate: 8 }
  ];

  for (const item of titleToCanonical) {
    if (currentGateLower.includes(item.kw)) {
      let inferredActive = activeGateSequence.filter(g => g <= item.gate && g <= 8);
      if (verifiedCountCap !== null && Number.isFinite(verifiedCountCap) && verifiedCountCap >= 0) {
        inferredActive = inferredActive.slice(0, verifiedCountCap);
      }
      inferredActive.forEach(g => recovered.add(g));
      if (item.gate >= 5 && (verifiedCountCap === null || verifiedCountCap >= 4)) {
        recovered.add(5);
      }
      break;
    }
  }

  const seesBareStructure = currentSweepCanonical.some(g => [1, 2, 3, 4].includes(g));
  const seesTurfOrNetNow = currentSweepCanonical.some(g => [7, 8].includes(g));
  if (seesBareStructure && !seesTurfOrNetNow && !hasExplicitClearedList) {
    recovered.delete(7);
    recovered.delete(8);
  }

  return recovered;
}

/**
 * 5-Chapter Installation Joy Cannon Cadence:
 * Chapter 1: Foundation & Site Readiness Verified (Canonical Gate 1)
 * Chapter 2: 360° Steel Frame & Mesh Up (Canonical Gates 2 + 3 — full loop + lower & upper mesh)
 * Chapter 3: Panoramic Glass Installed (Canonical Gate 4 — all glass seated)
 * Chapter 4: Turf Installed & Silica Sand In (Canonical Gate 7 — turf laid + sanded)
 * Chapter 5: Court Complete & Ready for Play! (Canonical Gate 9 / isInstallationComplete)
 */
const JOY_CANNON_CHAPTER_TITLES = {
  1: 'Foundation & Site Readiness Verified',
  2: '360° Steel Frame & Mesh Up',
  3: 'Panoramic Glass Installed',
  4: 'Turf Installed & Silica Sand In',
  5: 'Court Complete & Ready for Play!'
};

function resolveInstallationJoyCannonChapter(canonicalSet, isInstallationComplete = false) {
  const safeSet = canonicalSet instanceof Set ? canonicalSet : new Set(canonicalSet || []);
  if (isInstallationComplete || safeSet.has(9)) {
    return { chapter: 5, title: JOY_CANNON_CHAPTER_TITLES[5] };
  }
  if (safeSet.has(7)) {
    return { chapter: 4, title: JOY_CANNON_CHAPTER_TITLES[4] };
  }
  if (safeSet.has(4)) {
    return { chapter: 3, title: JOY_CANNON_CHAPTER_TITLES[3] };
  }
  if (safeSet.has(2) && safeSet.has(3)) {
    return { chapter: 2, title: JOY_CANNON_CHAPTER_TITLES[2] };
  }
  if (safeSet.has(1)) {
    return { chapter: 1, title: JOY_CANNON_CHAPTER_TITLES[1] };
  }
  return { chapter: 0, title: null };
}

function getPersistedJoyCannonChapter(site, persistedBeforeSweepSet = new Set()) {
  if (!site) return 0;
  let maxCh = 0;

  if (site.id && siteJoyCannonChapterMap.has(site.id)) {
    maxCh = Math.max(maxCh, Number(siteJoyCannonChapterMap.get(site.id)) || 0);
  }

  const f = site.fields || {};
  const rawNotesBlob = String(f['Notes'] || '') + '\n' + String(f['Last Note'] || '');
  const tagMatches = [...rawNotesBlob.matchAll(/\[JC_CH:([0-5])\]/g)];
  for (const m of tagMatches) {
    const parsed = parseInt(m[1], 10);
    if (Number.isFinite(parsed) && parsed > maxCh) {
      maxCh = parsed;
    }
  }

  const modeUpper = String(f['Workflow Mode'] || '').trim().toUpperCase();
  const rawComp = Number(String(f['Completion %'] || '0').replace('%', '').trim());
  const compPct = (Number.isFinite(rawComp) && rawComp > 0 && rawComp <= 1) ? rawComp * 100 : rawComp;
  const alreadyComplete = modeUpper === 'MAINTENANCE' || (Number.isFinite(compPct) && compPct >= 100);

  const inferredFromGates = resolveInstallationJoyCannonChapter(persistedBeforeSweepSet, alreadyComplete).chapter;
  maxCh = Math.max(maxCh, inferredFromGates);

  if (site.id && maxCh > 0) {
    siteJoyCannonChapterMap.set(site.id, maxCh);
  }
  return maxCh;
}

function buildUpdatedSiteNotesWithChapterAndPins(existingNotesRaw, siteId, joyCannonChapter = 0) {
  const cleaned = String(existingNotesRaw || '')
    .replace(/\[PIN_LEDGER:[^\]]*\]/g, '')
    .replace(/\[JC_CH:[0-5]\]/g, '')
    .trim();

  const tags = [];
  const pinTag = siteId ? serializeSitePinLedgerTag(siteId) : '';
  if (pinTag) tags.push(pinTag);
  if (Number.isFinite(joyCannonChapter) && joyCannonChapter > 0) {
    tags.push('[JC_CH:' + Math.min(5, Math.max(1, Math.round(joyCannonChapter))) + ']');
  }

  if (tags.length === 0) return cleaned;
  return cleaned ? (cleaned + '\n' + tags.join(' ')) : tags.join(' ');
}

async function translateSummaryToEnglishForClient(config, text, workerLang = 'English') {
  const raw = sanitizeWaUtf8Text(String(text || '').trim());
  if (!raw || !config?.gemini?.apiKey) return raw;

  const langNorm = String(workerLang || 'english').trim().toLowerCase();
  const hasNonAsciiScript = /[^\x00-\x7F]/.test(raw);
  const looksNonEnglish =
    (langNorm && !langNorm.startsWith('en')) ||
    hasNonAsciiScript ||
    /\b(el|la|los|las|está|están|pista|jaula|vidrio|luces|progreso|trabajo|instalación|completado|pendiente|cancha|malla|césped|habari|sawa|kazi|uwanja|vioo|chuma|terrain|étape|travaux|terminé)\b/i.test(raw);

  if (!looksNonEnglish) return raw;

  const prompt = 'Translate the following padel court update into clear, warm, professional English for an executive client notification (if already in fluent English, return it unchanged). Preserve technical accuracy and output ONLY the English text:\n\n' + raw;
  const bodyStr = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.0 }
  });

  const candidates = buildGeminiCandidateUrls(config, 1, 20000, true);
  for (const candidate of candidates) {
    try {
      const res = await fetchWithExponentialBackoff(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr
      }, candidate.retries, candidate.timeoutMs);
      if (res && res.ok) {
        const data = await res.json();
        const translated = sanitizeWaUtf8Text((data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim());
        if (translated) return translated;
      }
    } catch (err) {
      console.warn('[Joy Cannon Translator] ' + candidate.label + ' warning:', err.message);
    }
  }
  return raw;
}

async function uploadMediaToSupabaseVault(config, item, siteId = null) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !item?.buffer) return null;
  try {
    const torontoIso = getTorontoWaDateIso();
    const yyyy = torontoIso.slice(0, 4);
    const mm = torontoIso.slice(5, 7);
    const mimeStr = String(item.mimeType || 'application/octet-stream');
    const ext = mimeStr.includes('video') ? 'mp4' : (mimeStr.includes('png') ? 'png' : 'jpg');
    const filePath = yyyy + '/' + mm + '/' + crypto.randomUUID() + '.' + ext;
    const bucket = config.supabase.bucket || 'titan-private-media';
    const targetUploadUrl = config.supabase.url + '/storage/v1/object/' + bucket + '/' + filePath;

    let uploadOk = false;
    for (let attempt = 0; attempt <= 2; attempt++) {
      try {
        const rawRes = await postRawHttpsBuffer(
          targetUploadUrl,
          {
            'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
            'apikey': config.supabase.serviceRoleKey,
            'Content-Type': mimeStr
          },
          item.buffer,
          35000
        );
        if (rawRes.ok) {
          uploadOk = true;
          break;
        }
        console.warn('[Supabase Vault] Upload HTTP ' + rawRes.status + ' (attempt ' + (attempt + 1) + '): ' + String(rawRes.bodyText || '').slice(0, 140));
      } catch (upErr) {
        console.warn('[Supabase Vault] Upload retry ' + (attempt + 1) + ' warning:', upErr.message);
      }
      if (attempt < 2) await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    }

    if (!uploadOk) return null;

    const signRes = await fetchWithExponentialBackoff(config.supabase.url + '/storage/v1/object/sign/' + bucket + '/' + filePath, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 604800 })
    }, 2, 15000);

    if (!signRes || !signRes.ok) return null;
    const signData = await signRes.json();
    const rawSigned = signData?.signedURL || signData?.signedUrl || '';
    if (!rawSigned) return null;
    const finalSignedUrl = rawSigned.startsWith('http')
      ? rawSigned
      : (config.supabase.url + '/storage/v1' + (rawSigned.startsWith('/') ? '' : '/') + rawSigned);

    // Warm RAM hero-buffer cache immediately on JPEG/PNG uploads so Meta `media_id` pre-upload skips HTTPS re-download
    if (mimeStr.startsWith('image/') && Buffer.isBuffer(item.buffer)) {
      rememberHeroImageBufferForUrl(finalSignedUrl, item.buffer, siteId, config);
    }

    return finalSignedUrl;
  } catch (err) {
    console.warn('[Supabase Vault] Exception:', err.message);
    return null;
  }
}

function runFfmpegFrameExtract(ffmpegBin, seekSec, inputPath, outputPath) {
  return new Promise((resolve) => {
    const args = [
      '-ss', String(Math.max(0, Number(seekSec) || 0)),
      '-i', inputPath,
      '-vframes', '1',
      '-q:v', '2',
      '-vf', "scale='min(1280,iw)':-2",
      '-y',
      outputPath
    ];
    execFile(ffmpegBin, args, { timeout: 15000 }, (err) => {
      if (err) return resolve(false);
      try {
        const stat = fs.statSync(outputPath);
        resolve(stat.isFile() && stat.size > 1024);
      } catch (e) {
        resolve(false);
      }
    });
  });
}

async function spliceKeyFrameFromVideo(config, videoItem, preferredTimestampSec = 2.0, siteId = null) {
  if (!videoItem || !videoItem.buffer) return null;

  let ffmpegBin = 'ffmpeg';
  try {
    const staticBin = require('ffmpeg-static');
    if (staticBin) ffmpegBin = staticBin;
  } catch (e) {}

  const id = crypto.randomUUID();
  const tmpDir = os.tmpdir();
  const tmpVideoPath = path.join(tmpDir, 'titan_vid_' + id + '.mp4');
  const tmpJpgPath = path.join(tmpDir, 'titan_frame_' + id + '.jpg');

  try {
    await fs.promises.writeFile(tmpVideoPath, videoItem.buffer);

    const targetSec = Math.min(Math.max(0, Number(preferredTimestampSec) || 2.0), 120);
    let extracted = await runFfmpegFrameExtract(ffmpegBin, targetSec, tmpVideoPath, tmpJpgPath);

    if (!extracted && targetSec > 0.5) {
      extracted = await runFfmpegFrameExtract(ffmpegBin, 0.5, tmpVideoPath, tmpJpgPath);
    }
    if (!extracted) {
      extracted = await runFfmpegFrameExtract(ffmpegBin, 0, tmpVideoPath, tmpJpgPath);
    }

    if (!extracted) {
      console.warn('[Joy Cannon Splicer] ffmpeg could not extract a frame from video.');
      return null;
    }

    const jpgBuffer = await fs.promises.readFile(tmpJpgPath);
    const signedJpgUrl = await uploadMediaToSupabaseVault(config, {
      buffer: jpgBuffer,
      mimeType: 'image/jpeg'
    }, siteId);

    if (signedJpgUrl) {
      rememberHeroImageBufferForUrl(signedJpgUrl, jpgBuffer, siteId, config);
      console.log('[Joy Cannon Splicer] Extracted and archived keyframe (' + Math.round(jpgBuffer.length / 1024) + ' KB) at ' + targetSec + 's.');
    }
    return signedJpgUrl;
  } catch (err) {
    console.warn('[Joy Cannon Splicer] Exception:', err.message);
    return null;
  } finally {
    fs.promises.unlink(tmpVideoPath).catch(() => {});
    fs.promises.unlink(tmpJpgPath).catch(() => {});
  }
}

async function logToDarkMatterVault(config, siteName, workerName, category, rawText, distilledContext) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !distilledContext) return;
  try {
    await fetchWithExponentialBackoff(config.supabase.url + '/rest/v1/' + config.supabase.tableDarkMatter, {
      method: 'POST',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + config.supabase.serviceRoleKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        site_name: siteName || 'Unbound Field',
        worker_name: workerName || 'Field Tech',
        category: category || 'FIELD_OBSERVATION',
        raw_text: rawText || '',
        distilled_context: distilledContext
      })
    }, 2, 10000);
  } catch (err) {
    console.warn('[Dark Matter Vault] Insert warning:', err.message);
  }
}

/**
 * Multimodal `[BILLABLE_SITE_VARIANCE]` Margin-Recovery Helper (V6.5.7 Section 1I Lane A + Vision Additive Lane):
 * Fires when a silent or narrated field photo/video sweep reveals external GC/client delays, out-of-level
 * concrete shimming/grinding, third-party trade bay obstructions, or missing site power.
 * Uses a 4-hour per-site cooldown so combined caption + visual sweeps never double-alert Sales/Executive.
 */
async function dispatchMultimodalBillableVarianceIfDetected(config, {
  site,
  worker,
  workerName,
  audit,
  combinedCaptions,
  heroImageUrl,
  primaryMediaUrl,
  airtableWriteWithAutoDrop
} = {}) {
  try {
    if (!site?.id || !audit) return false;

    const nowMs = Date.now();
    const lastFiredMs = recentSiteVarianceAlertCooldownMap.get(site.id) || 0;
    if (nowMs - lastFiredMs < SITE_VARIANCE_ALERT_COOLDOWN_MS) {
      return false;
    }

    const foregroundTranscript = (audit.has_intentional_foreground_speech === true && audit.is_background_music_or_ambient_chatter !== true)
      ? String(audit.spoken_transcript || '')
      : '';
    const textEvidenceBlob = (String(combinedCaptions || '') + ' ' + foregroundTranscript + ' ' + String(audit.billable_site_variance_summary || '')).trim();
    const explicitVarianceRegexHit =
      /\b(?:waiting\s+on\s+(?:the\s+)?(?:gc|client|contractor|electrician|concrete|slab)|slab\s+(?:is\s+)?(?:out\s+of\s+level|uneven|low|high|not\s+ready|wet|uncured)|shim(?:ming|med|s)?\s+(?:the\s+)?(?:low\s+)?(?:slab|corners?|columns?|plates?)|grind(?:ing)?\s+(?:down\s+)?(?:high\s+)?concrete|no\s+(?:site\s+)?power|other\s+trades?\s+blocking|scissor\s+lift\s+in\s+(?:the\s+)?way)\b/i.test(textEvidenceBlob);

    if (audit.billable_site_variance_detected !== true && !explicitVarianceRegexHit) {
      return false;
    }

    const varianceSummary = sanitizeWaUtf8Text(
      String(audit.billable_site_variance_summary || foregroundTranscript || combinedCaptions || audit.field_observations || '').trim()
    ).slice(0, 280);
    if (!varianceSummary) return false;

    recentSiteVarianceAlertCooldownMap.set(site.id, nowMs);
    const siteName = sanitizeWaUtf8Text(String(site.fields?.['Site Name'] || 'Active Site').trim());
    const mediaEvidenceUrl = heroImageUrl || primaryMediaUrl || '';

    // Delegate to `server.js` Lane A bridge if exposed on `config`
    if (typeof config?.handleAmbientBillableSiteVariance === 'function') {
      const delegated = await config.handleAmbientBillableSiteVariance(config, {
        site,
        worker,
        workerName,
        rawText: varianceSummary,
        mediaUrl: mediaEvidenceUrl,
        source: 'MULTIMODAL_VISION_SWEEP'
      });
      if (delegated) return true;
    }

    // Self-contained fallback: write `[BILLABLE_SITE_VARIANCE]` to `Daily Assignments` + notify Sales & Executive Leadership
    let daRecId = null;
    if (typeof airtableWriteWithAutoDrop === 'function') {
      const daPayload = {
        'Date': getTorontoWaDateIso(),
        'Assignment Type': 'Sales',
        'Task Category': 'Logistics',
        'Status': 'Open',
        'Priority': 'High',
        'Sites': [site.id],
        'Notes': '[BILLABLE_SITE_VARIANCE] ' + siteName + ' (Captured via field sweep by ' + (workerName || 'Crew') + '): ' + varianceSummary + (mediaEvidenceUrl ? ('\nEvidence: ' + mediaEvidenceUrl) : '')
      };
      if (worker?.id) daPayload['Worker'] = [worker.id];
      const daRes = await airtableWriteWithAutoDrop('Daily Assignments', daPayload).catch(() => null);
      daRecId = daRes?.record?.id || daRes?.id || null;
    }

    const card =
      '📝 *TITAN OS | BILLABLE SITE-VARIANCE CAPTURED*\n' +
      '──────────────────────────────\n' +
      '🏟️ *Court:* ' + siteName + '\n' +
      '👤 *Logged By:* ' + (workerName || 'Field Crew') + '\n' +
      '⚠️ *Site Variance:* ' + varianceSummary + '\n' +
      (mediaEvidenceUrl ? ('📸 *Evidence:* ' + mediaEvidenceUrl + '\n') : '') +
      '──────────────────────────────\n' +
      '_Tap below (or reply "Change order for ' + siteName + ': ' + varianceSummary.slice(0, 70) + '") to draft a QBO Change-Order Estimate._';

    const coButtonId = daRecId ? ('DRAFT_SITE_VAR_CO_' + daRecId) : ('DRAFT_SITE_VAR_CO_' + site.id);
    const buttons = [{ id: coButtonId, title: '📝 Draft Change-Order' }];

    let notifiedCount = 0;
    if (typeof config?.getCachedWorkers === 'function') {
      const allWorkers = (await config.getCachedWorkers()) || [];
      const targetPhones = new Set();
      for (const w of allWorkers) {
        if (!w?.fields || w.fields['Active'] === false) continue;
        const rawRoles = Array.isArray(w.fields['Role']) ? w.fields['Role'].join(',') : String(w.fields['Role'] || '');
        if (/\b(?:sales|executive)\b/i.test(rawRoles)) {
          const p = normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
          if (p) targetPhones.add(p);
        }
      }
      if (config?.meta?.targetVerifiedPhone) {
        const hq = normalizeE164Phone(config.meta.targetVerifiedPhone);
        if (hq) targetPhones.add(hq);
      }
      for (const targetPhone of targetPhones) {
        await sendWhatsAppButtons(config, targetPhone, card, buttons).catch(() => {});
        notifiedCount++;
      }
    } else if (config?.meta?.targetVerifiedPhone) {
      await sendWhatsAppButtons(config, config.meta.targetVerifiedPhone, card, buttons).catch(() => {});
      notifiedCount = 1;
    }

    console.log('[Multimodal Site Variance] Logged [BILLABLE_SITE_VARIANCE] on "' + siteName + '" and notified ' + notifiedCount + ' Sales/Exec lead(s).');
    return notifiedCount > 0;
  } catch (err) {
    console.warn('[Multimodal Site Variance Warning]:', err.message);
    return false;
  }
}

function buildGeminiMediaPart(item) {
  if (item?.uri) {
    return { file_data: { mime_type: item.mimeType, file_uri: item.uri } };
  }
  if (item?.buffer) {
    return { inline_data: { mime_type: item.mimeType, data: item.buffer.toString('base64') } };
  }
  return null;
}

async function evaluateSupplierCrateBatch(config, items, captionsText = '', oracleFileURIs = []) {
  const isExplicitHurricane = /\bhurricane\b|\b160\s*mph\b/i.test(String(captionsText || ''));
  const contentParts = [
    {
      text: 'Supplier / Transport Context: Evaluate this loaded steel trailer or painted padel court steel crate. Captions provided: "' + (captionsText || 'None') + '". Model Baseline: ' + (isExplicitHurricane ? 'Hurricane Padel Court' : 'Standard / USPA Panoramic Padel Court') + '.'
    }
  ];

  if (Array.isArray(oracleFileURIs) && oracleFileURIs.length > 0) {
    const relevantDocs = oracleFileURIs.filter(d => {
      if (!d?.uri) return false;
      const titleLower = String(d.name || d.title || 'standard').toLowerCase();
      if (!isExplicitHurricane && titleLower.includes('hurricane')) return false;
      return /bom|standard|uspa|steel|court|engineering/i.test(titleLower);
    }).slice(0, 2);
    for (const doc of relevantDocs) {
      contentParts.push({
        file_data: {
          mime_type: doc.mimeType || 'application/pdf',
          file_uri: doc.uri
        }
      });
    }
  }

  for (const item of items) {
    if (item.type === 'video' || item.type === 'image' || item.type === 'audio') {
      const part = buildGeminiMediaPart(item);
      if (part) contentParts.push(part);
    }
  }

  const payload = {
    system_instruction: { parts: [{ text: SUPPLIER_CRATE_GATE_PROMPT }] },
    contents: [{ parts: contentParts }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };

  try {
    const res = await callGeminiFastJson(config, payload, 1, 55000, false);
    if (!res || !res.ok) {
      return {
        kit_or_site_label: captionsText || 'Court Steel Kit',
        paint_color: 'Unspecified',
        visible_assemblies: ['Steel Crate / Frame Bundle'],
        spoken_transcript: '',
        missing_or_pending_items: [],
        ready_for_site_pickup: true,
        best_frame_timestamp_sec: 2,
        summary: 'Steel crate media archived for pre-pickup review.'
      };
    }
    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return JSON.parse(stripJsonCodeFences(raw));
  } catch (err) {
    console.warn('[Supplier Crate Gate Warning]:', err.message);
    return {
      kit_or_site_label: captionsText || 'Court Steel Kit',
      paint_color: 'Unspecified',
      visible_assemblies: ['Steel Crate / Frame Bundle'],
      spoken_transcript: '',
      missing_or_pending_items: [],
      ready_for_site_pickup: true,
      best_frame_timestamp_sec: 2,
      summary: 'Steel crate media archived for pre-pickup review.'
    };
  }
}

async function inspectBlindVisualGroundTruth(config, mediaItem, batchText, dispatchTarget, targetedSiteOverride, site, airtableWriteWithAutoDrop) {
  const mediaPart = buildGeminiMediaPart(mediaItem);
  if (!mediaPart) return { is_padel_court: true, is_receipt: false, is_supplier_crate: false, is_broken_tool_photo: false, detected_scene: 'Bypassed on missing media part' };

  const sysText = [
    'Classify the physical image/video.',
    '1. If this is a paper or digital financial purchase receipt, vendor invoice slip, hotel folio, return slip, gas pump receipt, or restaurant/hardware store receipt, set "is_receipt": true, "is_padel_court": false, "is_supplier_crate": false, "is_broken_tool_photo": false.',
    '2. If this shows stacked/bundled structural steel HSS tubing, wire mesh frames, painted court steel in an open steel shipping crate at a paint/fabrication shop, or raw/painted court steel loaded on a flatbed transport trailer/truck, set "is_supplier_crate": true, "is_padel_court": true, "is_receipt": false, "is_broken_tool_photo": false.',
    '3. If this is a close-up photo of a broken or damaged power tool/equipment (e.g., broken rotary hammer drill, snapped chuck/bit, damaged suction lifter) with NO padel court progress sweep, set "is_broken_tool_photo": true, "is_padel_court": false, "is_receipt": false, "is_supplier_crate": false.',
    '4. If this is a padel court, bare concrete foundation slab, indoor warehouse slab, earthworks, or pre-existing sport court being prepped for construction or maintenance, set "is_padel_court": true, "is_receipt": false, "is_supplier_crate": false, "is_broken_tool_photo": false.',
    '5. Otherwise (close-up single bolt, selfie, unrelated object), set all booleans false.',
    'Output strictly JSON: {"is_padel_court": boolean, "is_receipt": boolean, "is_supplier_crate": boolean, "is_broken_tool_photo": boolean, "detected_scene": string}'
  ].join('\n');

  const payload = {
    system_instruction: { parts: [{ text: sysText }] },
    contents: [
      {
        parts: [
          mediaPart,
          { text: 'Examine the visual frames. Is this a receipt, a broken tool close-up, a steel crate / trailer load of court steel, or an active padel court / slab?' }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };

  try {
    const res = await callGeminiFastJson(config, payload, 1, 25000, true);
    if (!res || !res.ok) return { is_padel_court: true, is_receipt: false, is_supplier_crate: false, is_broken_tool_photo: false, detected_scene: 'Bypassed on API error' };

    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const visualTruth = JSON.parse(stripJsonCodeFences(raw));

    if (visualTruth.is_receipt === true) {
      return { is_padel_court: false, is_receipt: true, is_supplier_crate: false, is_broken_tool_photo: false, detected_scene: visualTruth.detected_scene || 'Expense Receipt' };
    }

    if (visualTruth.is_broken_tool_photo === true) {
      return { is_padel_court: false, is_receipt: false, is_supplier_crate: false, is_broken_tool_photo: true, detected_scene: visualTruth.detected_scene || 'Broken Field Tool' };
    }

    if (visualTruth.is_padel_court === false && visualTruth.is_supplier_crate !== true) {
      console.log('[Vision Bypass] Partial/Macro photo detected (' + visualTruth.detected_scene + '). Logging to dark matter instead of blocking.');

      const bypassNotes = '[PARTIAL SWEEP LOGGED]: \nDetected Scene: ' + (visualTruth.detected_scene || 'Unknown Hardware / Macro Shot') + '\nCaption: ' + (batchText || 'No caption provided.');

      if (targetedSiteOverride || site) {
        const targetObj = targetedSiteOverride || site;
        await airtableWriteWithAutoDrop('Sites', {
          'Last Note': bypassNotes,
          'Last Intent': 'PARTIAL_MEDIA_LOG'
        }, targetObj.id);
        if (targetObj.fields) {
          targetObj.fields['Last Note'] = bypassNotes;
          targetObj.fields['Last Intent'] = 'PARTIAL_MEDIA_LOG';
        }
      }

      const fallbackCard =
        '📸 *TITAN OS | COMPONENT DETAIL ARCHIVED*\n' +
        '──────────────────────────────\n' +
        '🔍 *Captured:* ' + (visualTruth.detected_scene || 'Macro hardware') + '\n' +
        '✅ *Action:* Logged to the court ledger.\n\n' +
        '_Tip: Whenever you want to clear a structural milestone, pan back to show the court frame in context._';

      await sendWhatsAppMessage(config, dispatchTarget, fallbackCard);
    }

    return visualTruth;
  } catch (err) {
    return { is_padel_court: true, is_receipt: false, is_supplier_crate: false, is_broken_tool_photo: false, detected_scene: 'Bypassed on parse error' };
  }
}

function generateProgressBar(count) {
  const totalGates = 11;
  const clampedCount = Math.min(Math.max(count, 0), totalGates);
  const filledBlocks = Math.round((clampedCount / totalGates) * 10);
  const emptyBlocks = 10 - filledBlocks;
  return '[' + '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks) + '] (' + clampedCount + '/' + totalGates + ')';
}

async function evaluateCourtMediaBatch(config, items, cumulativeContext, maintenanceTriagePrompt = MAINTENANCE_TRIAGE_PROMPT, industrialSystemPrompt = INDUSTRIAL_10_GATE_PROMPT) {
  const contentParts = [
    {
      text: 'Context: You are evaluating a Padel court at site: ' + cumulativeContext.siteName + '. ' +
            'Workflow Mode: ' + cumulativeContext.workflowMode + '. ' +
            'Site Status: ' + cumulativeContext.siteStatus + '. ' +
            'Manufacturer: ' + (cumulativeContext.manufacturer || 'Bounce Padel') + '. ' +
            'Model Type: ' + (cumulativeContext.modelType || 'Standard') + '. ' +
            'Lights: ' + (cumulativeContext.hasLights || 'Unknown') + '. ' +
            'Target language for the output receipt card: ' + cumulativeContext.workerLanguage + '. ' +
            'Captions provided: "' + (cumulativeContext.captions || 'None') + '"'
    }
  ];

  for (const item of items) {
    if (item.type === 'video' || item.type === 'image') {
      const part = buildGeminiMediaPart(item);
      if (part) contentParts.push(part);
    }
  }

  const payload = {
    system_instruction: { parts: [{ text: cumulativeContext.workflowMode === 'MAINTENANCE' ? maintenanceTriagePrompt : industrialSystemPrompt }] },
    contents: [{ parts: contentParts }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };

  const candidates = buildGeminiCandidateUrls(config, 0, 75000, false).map((c, idx) => ({
    ...c,
    timeoutMs: idx === 0 && c.label === 'gemini-2.5-pro' ? 75000 : 45000
  }));

  for (const candidate of candidates) {
    try {
      const candidateRetries = candidate.label === 'gemini-2.5-flash' ? 1 : 0;
      const res = await fetchWithExponentialBackoff(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, candidateRetries, candidate.timeoutMs);

      if (!res || !res.ok) {
        const status = res ? res.status : 'NET';
        const errBody = res ? await res.text().catch(() => '') : 'Network failure';
        if (candidate.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
          tripProCircuit('Vision HTTP ' + status);
        } else {
          console.warn('[Gemini Evaluation] ' + candidate.label + ' failed (HTTP ' + status + '): ' + errBody.slice(0, 200));
        }
        continue;
      }

      const result = await res.json();
      const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        console.warn('[Gemini Evaluation] ' + candidate.label + ' returned empty text.');
        continue;
      }

      console.log('[Gemini Evaluation] Succeeded via ' + candidate.label + '.');
      return JSON.parse(stripJsonCodeFences(rawText));
    } catch (err) {
      if (candidate.label === 'gemini-2.5-pro') {
        tripProCircuit('Vision ' + err.message);
      } else {
        console.warn('[Gemini Evaluation] ' + candidate.label + ' exception: ' + err.message);
      }
    }
  }

  return { evaluation_failed: true, highest_gate: 0, verified_gates: [], cleanliness_passed: false, blockers_detected: [], summary: 'API evaluation failed.' };
}

async function resolveTicketRequesterPhone(config, ticketRecord) {
  if (!ticketRecord || !ticketRecord.fields) return null;
  const notes = String(ticketRecord.fields['Notes'] || '');

  const directPhoneMatch = notes.match(/\b(\+?\d{10,15})\b/);
  if (directPhoneMatch) {
    const normalized = normalizeE164Phone(directPhoneMatch[1]);
    if (normalized.length >= 10 && normalized.length <= 15) return normalized;
  }

  const emailMatch = notes.match(/([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
  if (emailMatch && typeof config.getCachedContacts === 'function') {
    try {
      const contacts = await config.getCachedContacts();
      const targetEmail = emailMatch[1].toLowerCase().trim();
      const contact = contacts.find(c => String(c.fields?.['Email'] || '').toLowerCase().trim() === targetEmail);
      if (contact) {
        const rawPhone = contact.fields['WhatsApp Number'] || contact.fields['Phone'] || contact.fields['Mobile'] || contact.fields['Phone E164'];
        const normalized = normalizeE164Phone(rawPhone);
        if (normalized.length >= 10 && normalized.length <= 15) return normalized;
      }
    } catch (e) {}
  }

  return null;
}

async function resolveExplicitlyNamedSite(config, hintText) {
  if (!hintText || typeof config.getCachedSites !== 'function') return null;
  const needle = String(hintText)
    .trim()
    .toLowerCase()
    .replace(/\bpaddle\b/g, 'padel')
    .replace(/\bone\b/g, '1')
    .replace(/\btwo\b/g, '2')
    .replace(/\bthree\b/g, '3')
    .replace(/\bfour\b/g, '4')
    .replace(/[.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (needle.length < 3) return null;

  try {
    const sites = (await config.getCachedSites()) || [];
    const validSites = sites.filter(s => s && !isOperationalOrExecutiveSite(s));

    const exact = validSites.find(s =>
      String(s.fields?.['Site Name'] || '').trim().toLowerCase().replace(/\bpaddle\b/g, 'padel').replace(/\s+/g, ' ') === needle
    );
    if (exact) return exact;

    const sortedByLen = [...validSites].sort((a, b) =>
      String(b.fields?.['Site Name'] || '').length - String(a.fields?.['Site Name'] || '').length
    );
    for (const s of sortedByLen) {
      const sName = String(s.fields?.['Site Name'] || '').trim().toLowerCase().replace(/\bpaddle\b/g, 'padel').replace(/\s+/g, ' ');
      if (sName.length >= 4 && needle.includes(sName)) {
        return s;
      }
    }

    if (typeof resolveParentVenueToRegistrySite === 'function') {
      const siteNames = validSites.map(s => String(s.fields?.['Site Name'] || '').trim()).filter(Boolean);
      const venueResolvedName = resolveParentVenueToRegistrySite(null, needle, siteNames);
      if (venueResolvedName) {
        const venueHit = validSites.find(s => String(s.fields?.['Site Name'] || '').trim() === venueResolvedName);
        if (venueHit) return venueHit;
      }
    }
  } catch (err) {
    console.warn('[Explicit Site Resolver Warning]:', err.message);
  }
  return null;
}
// === END OF WHATSAPP.JS CHUNK 4A OF 4 ===
// === START OF WHATSAPP.JS CHUNK 4B OF 4 ===
async function processMediaBatch(config, currentBatch, airtableWriteWithAutoDrop, oracleFileURIs) {
  let { items, site, worker, dispatchTarget, callerIdentity } = currentBatch;
  const speakerPhone = normalizeE164Phone(currentBatch.speakerPhone || callerIdentity?.phone || dispatchTarget);
  const workerName = sanitizeWaUtf8Text(worker?.fields?.['Full Name'] || callerIdentity?.name || 'Field Tech');
  let workerLang = typeof config?.resolveCallerReplyLanguage === 'function'
    ? config.resolveCallerReplyLanguage(speakerPhone, worker, null)
    : (worker?.fields?.['Language'] || callerIdentity?.language || 'English');
  const combinedCaptions = items.map(i => i.caption).filter(Boolean).join(' | ');

  try {
    const firstVisual = items.find(i => i.type === 'image' || i.type === 'video');
    let coldGroundTruth = null;

    if (firstVisual) {
      coldGroundTruth = await inspectBlindVisualGroundTruth(config, firstVisual, combinedCaptions, dispatchTarget, site, site, airtableWriteWithAutoDrop);

      if (coldGroundTruth && coldGroundTruth.is_receipt === true) {
        console.log('[Zero-UI Receipt Router] Cold pass detected financial receipt from ' + workerName + '. Routing to Payroll receipt triage.');
        try {
          const finance = require('./finance');
          if (finance && typeof finance.handleReceiptUpload === 'function') {
            const wrappedSend = (target, msg) => sendWhatsAppMessage(config, target, msg);
            const wrappedButtons = (cfg, target, bodyText, btns) => sendWhatsAppButtons(cfg || config, target, bodyText, btns);
            await finance.handleReceiptUpload(
              config,
              currentBatch,
              dispatchTarget,
              wrappedSend,
              { ...(callerIdentity || {}), name: workerName, phone: speakerPhone, workerRecord: worker },
              airtableWriteWithAutoDrop,
              wrappedButtons
            );
            return;
          }
        } catch (recErr) {
          console.error('[Zero-UI Receipt Router Error]:', recErr.message);
        }
      }

      if (coldGroundTruth && coldGroundTruth.is_broken_tool_photo === true && items.length === 1) {
        console.log('[Broken Tool Guard] Close-up broken tool photo detected from ' + workerName + '. Logging equipment signal instead of court milestone.');
        const toolPhotoUrl = await uploadMediaToSupabaseVault(config, firstVisual, site?.id || null).catch(() => null);
        if (typeof config?.recordBrokenToolFieldSignal === 'function') {
          await config.recordBrokenToolFieldSignal(config, {
            summary: combinedCaptions || coldGroundTruth.detected_scene || 'Broken field tool photo uploaded',
            photoUrl: toolPhotoUrl,
            site: site || null,
            worker,
            callerIdentity,
            speakerPhone,
            dispatchTarget
          });
          return;
        }
      }

      if (typeof config.routeSupplierMediaIfApplicable === 'function') {
        const handledBySupplierPipeline = await config.routeSupplierMediaIfApplicable({
          currentBatch,
          coldGroundTruth,
          combinedCaptions,
          oracleFileURIs,
          uploadMediaToSupabaseVault: (item) => uploadMediaToSupabaseVault(config, item, site?.id || null),
          evaluateSupplierCrateBatch: (batchItems, caps, uris) => evaluateSupplierCrateBatch(config, batchItems, caps, uris)
        });
        if (handledBySupplierPipeline === true) {
          return;
        }
      }

      if (coldGroundTruth && coldGroundTruth.is_padel_court === false) {
        const currentSiteName = site ? String(site.fields?.['Site Name'] || 'Unbound').trim() : 'Unbound';
        await logToDarkMatterVault(config, currentSiteName, workerName, 'PARTIAL_HARDWARE', combinedCaptions, coldGroundTruth.detected_scene);
        return;
      }
    }

    if (combinedCaptions) {
      const captionSite = await resolveExplicitlyNamedSite(config, combinedCaptions);
      if (captionSite && (!site || captionSite.id !== site.id)) {
        console.log('[Site Auto-Switch] Caption named "' + captionSite.fields['Site Name'] + '" (was "' + (site?.fields?.['Site Name'] || 'None') + '"). Switching context.');
        site = captionSite;
        if (speakerPhone) {
          persistWorkerBindingToSupabase(config, speakerPhone, site.id, worker?.id || null).catch(() => {});
        }
      }
    }

    if (!site && speakerPhone) {
      const recoveredId = await recoverDurableWorkerBinding(config, speakerPhone);
      if (recoveredId && typeof config.getCachedSites === 'function') {
        const freshSites = (await config.getCachedSites()) || [];
        site = freshSites.find(s => s.id === recoveredId) || null;
      }
    }

    if (!site) {
      await sendWhatsAppMessage(
        config,
        dispatchTarget,
        '📍 *SITE CONTEXT REQUIRED*\nReceived ' + items.length + ' file(s), but you are not currently checked in to a court.\n\nDrop a 📍 *WhatsApp Location Pin* on-site (or include the court name in your caption), then re-send your sweep.'
      );
      return;
    }

    let siteName = sanitizeWaUtf8Text(String(site.fields['Site Name'] || 'Active Court').trim());
    let workflowMode = site.fields['Workflow Mode'] || 'INSTALLATION';
    let siteStatus = site.fields['Site Status'] || 'ACTIVE';
    let hasLights = site.fields['Lights'] || site.fields['Light'] || 'Unknown';
    let manufacturer = site.fields['Manufacturer'] || 'Bounce Padel';
    let modelType = site.fields['Model Type'] || 'Standard';

    const uploadPromises = items.map(async (item) => {
      const signedUrl = await uploadMediaToSupabaseVault(config, item, site?.id || null);
      return { type: item.type, mimeType: item.mimeType, signedUrl, item };
    });
    const evalPromise = evaluateCourtMediaBatch(config, items, {
      siteName,
      workflowMode,
      siteStatus,
      hasLights,
      manufacturer,
      modelType,
      workerLanguage: workerLang,
      captions: combinedCaptions
    });

    const [uploadedAssets, audit] = await Promise.all([Promise.all(uploadPromises), evalPromise]);

    if (audit?.evaluation_failed === true || audit?.summary === 'API evaluation failed.') {
      console.warn('[Vision Fail-Closed Guard] Gemini evaluation unavailable for "' + siteName + '". Archiving Vault media without mutating Current Gate.');
      const fallbackLinks = uploadedAssets.filter(a => Boolean(a.signedUrl)).map(a => a.signedUrl);
      const primaryMedia = uploadedAssets.find(a => a.type === 'video' && a.signedUrl)?.signedUrl || fallbackLinks[0] || null;
      if (primaryMedia && site?.id && typeof airtableWriteWithAutoDrop === 'function') {
        const prevNote = String(site.fields?.['Last Note'] || '').slice(0, 600);
        const safeArchiveNote = '[MEDIA ARCHIVED — VISION RETRY PENDING] ' + workerName + ': ' + fallbackLinks.join(', ');
        await airtableWriteWithAutoDrop('Sites', {
          'Latest Video Link': primaryMedia,
          'Last Note': prevNote ? (safeArchiveNote + '\n' + prevNote) : safeArchiveNote
        }, site.id).catch(() => {});
      }
      let retryCard =
        '⏳ *TITAN OS | MEDIA ARCHIVED — RETRY NEEDED*\n' +
        '──────────────────────────────\n' +
        '🏟️ *Court:* ' + siteName + '\n' +
        '📁 *Media Saved:* ' + fallbackLinks.length + '/' + items.length + ' file(s) archived safely\n' +
        '🛡️ *Milestone Guard:* Existing gate progress preserved untouched.\n' +
        '──────────────────────────────\n' +
        '_AI vision was momentarily busy. Please re-send your sweep in 30 seconds to score the milestone._';
      if (
        workerLang &&
        workerLang !== 'en' &&
        !/^en/i.test(String(workerLang)) &&
        typeof config?.translateTextToTargetLanguage === 'function'
      ) {
        retryCard = await config.translateTextToTargetLanguage(retryCard, workerLang).catch(() => retryCard);
      }
      await sendWhatsAppMessage(config, dispatchTarget, retryCard);
      return;
    }

    // Section 1H Foreground-Speech vs. Background-Radio/Music/Shop-Noise Guard:
    // Only flip caller language state when intentional foreground narration OR a typed caption is confirmed!
    const isBackgroundNoiseOnly = Boolean(audit?.is_background_music_or_ambient_chatter === true);
    const hasIntentionalForegroundSpeech = Boolean(
      !isBackgroundNoiseOnly &&
      audit?.has_intentional_foreground_speech === true &&
      String(audit?.spoken_transcript || '').trim().length >= 3
    );

    if (
      (hasIntentionalForegroundSpeech || (combinedCaptions && combinedCaptions.trim().length >= 3)) &&
      audit?.detected_language_iso &&
      speakerPhone &&
      typeof config?.recordCallerSpokenLanguage === 'function'
    ) {
      config.recordCallerSpokenLanguage(speakerPhone, audit.detected_language_iso);
      workerLang = typeof config?.resolveCallerReplyLanguage === 'function'
        ? config.resolveCallerReplyLanguage(speakerPhone, worker, null)
        : audit.detected_language_iso;
    } else if (isBackgroundNoiseOnly) {
      console.log('[Sweep Audio Noise Guard] Ignored background radio/music or tool noise on "' + siteName + '" (preserved workerLang=' + workerLang + ').');
    }

    const sanitizedForegroundTranscript = isBackgroundNoiseOnly ? '' : String(audit?.spoken_transcript || '').trim();
    const spokenSiteCandidate = isBackgroundNoiseOnly
      ? ''
      : (audit?.spoken_site_name || (hasIntentionalForegroundSpeech ? sanitizedForegroundTranscript : ''));

    if (spokenSiteCandidate) {
      const spokenMatchedSite = await resolveExplicitlyNamedSite(config, spokenSiteCandidate);
      if (spokenMatchedSite && spokenMatchedSite.id !== site.id) {
        console.log('[Spoken Site Auto-Heal] Video audio named "' + spokenMatchedSite.fields['Site Name'] + '" vs stale bound "' + siteName + '". Re-binding session!');
        site = spokenMatchedSite;
        siteName = sanitizeWaUtf8Text(String(site.fields['Site Name'] || 'Active Court').trim());
        workflowMode = site.fields['Workflow Mode'] || 'INSTALLATION';
        siteStatus = site.fields['Site Status'] || 'ACTIVE';
        hasLights = site.fields['Lights'] || site.fields['Light'] || 'Unknown';
        manufacturer = site.fields['Manufacturer'] || 'Bounce Padel';
        modelType = site.fields['Model Type'] || 'Standard';

        let pinDaysList = [];
        if (worker?.id) {
          recordWorkerSitePinDay(site, worker.id);
          const sMap = siteWorkerPinDaysMap.get(site.id);
          pinDaysList = sMap?.get(worker.id) ? [...sMap.get(worker.id)].sort() : [];
        }
        if (speakerPhone) {
          persistWorkerBindingToSupabase(config, speakerPhone, site.id, worker?.id || null, pinDaysList).catch(() => {});
        }
      }
    }

    // Record empirical Titan Leverage telemetry on completed visual audit
    recordWaMetric('photos_processed', items.length);
    recordWaMetric('remote_audits_completed', 1);
    recordWaMetric('sites_updated', 1);
    if (resolveJoyCannonPartnerBrand(site).isPartner) {
      recordWaMetric('partner_installations_supervised', 1);
    }

    // Capture pre-sweep snapshot AFTER any spoken site auto-switch so Wrong-Court Switch & Chapter High-Water-Mark reflect the target site!
    const previousSiteSnapshot = {
      lastNote: site.fields?.['Last Note'] || '',
      currentGate: site.fields?.['Current Gate'] || null,
      clearedMilestones: site.fields?.['Cleared Milestones'] || null,
      completionPct: site.fields?.['Completion %'] ?? null,
      latestVideoLink: site.fields?.['Latest Video Link'] || null
    };

    const validAssets = uploadedAssets.filter(a => Boolean(a.signedUrl));
    const validLinks = validAssets.map(a => a.signedUrl);
    const primarySiteMediaUrl = validAssets.find(a => a.type === 'video')?.signedUrl || validLinks[0] || null;
    const vaultFallbackUsed = items.length > 0 && validLinks.length < items.length;

    const firstImageAsset = validAssets.find(a => a.type === 'image') || null;
    let joyCannonStillImageUrl = firstImageAsset?.signedUrl || null;
    let joyCannonHeroBuffer = Buffer.isBuffer(firstImageAsset?.item?.buffer) ? firstImageAsset.item.buffer : null;

    if (!joyCannonStillImageUrl) {
      const videoEntry = uploadedAssets.find(a => a.type === 'video');
      if (videoEntry && videoEntry.item?.buffer) {
        const bestSec = Number(audit.best_frame_timestamp_sec) || 2.0;
        joyCannonStillImageUrl = await spliceKeyFrameFromVideo(config, videoEntry.item, bestSec, site.id);
        if (joyCannonStillImageUrl) {
          validLinks.unshift(joyCannonStillImageUrl);
          joyCannonHeroBuffer = recentHeroBuffersByUrl.get(joyCannonStillImageUrl)?.buffer || null;
        }
      }
    } else if (joyCannonStillImageUrl && joyCannonHeroBuffer) {
      rememberHeroImageBufferForUrl(joyCannonStillImageUrl, joyCannonHeroBuffer, site.id, config);
    }

    let verifiedGates = Array.isArray(audit.verified_gates)
      ? [...new Set(audit.verified_gates.map(n => Number(n)).filter(g => Number.isInteger(g) && g >= 0 && g <= 10))]
      : [];

    const rawBlockers = Array.isArray(audit.blockers_detected) ? audit.blockers_detected : [];
    const seriousHazardPattern = /\b(crack(?:ed)?\s*glass|shatter|broken\s*glass|unsecured\s*glass|missing\s*bolt|structural\s*hazard|standing\s*water|flood|unsafe|ladder\s*on\s*court|scaffolding\s*on\s*court)\b/i;
    const minorSandOrPerimeterPattern = /\b(sand\s*(?:swirl|clump|mound|brushing|infill|distribution|uneven)|minor\s*debris|packaging|apron|perimeter)\b/i;

    const seriousDefects = rawBlockers.filter(b => seriousHazardPattern.test(String(b || '')));
    const verbatimTranscriptAndCaption = (combinedCaptions + ' ' + sanitizedForegroundTranscript).trim();
    const speechCheckBlob = (verbatimTranscriptAndCaption + ' ' + (audit.summary || '') + ' ' + (audit.field_observations || '')).trim();

    // Deterministic Spoken Active-Stage Guard on INSTALLATION sweeps:
    // Prevents partial mid-stage sweeps ("putting up glass on the second side", "still have to put top mesh up")
    // from prematurely completing Canonical Gate 3 (Mesh), Canonical Gate 4 (Glass), or Canonical Gate 7 (Turf+Sand).
    if (workflowMode === 'INSTALLATION' && verbatimTranscriptAndCaption) {
      const glassStillInProgressSpeech =
        /\b(putting\s+up\s+(?:the\s+)?glass|installing\s+(?:the\s+)?glass|working\s+on\s+(?:the\s+)?glass|still\s+(?:have|need)\s+(?:to\s+)?(?:put|install|finish)\s+.*glass|half\s+(?:the\s+)?glass)\b/i.test(verbatimTranscriptAndCaption) &&
        !/\b(all\s+(?:the\s+)?glass\s+(?:is\s+)?(?:in|up|done|installed|complete)|finished\s+(?:the\s+)?glass)\b/i.test(verbatimTranscriptAndCaption);

      const upperMeshStillInProgressSpeech =
        /\b(still\s+(?:have|need)\s+to\s+put\s+(?:the\s+)?(?:top|upper)\s+mesh|(?:top|upper)\s+mesh\s+(?:still|not\s+yet|left|remaining)|putting\s+up\s+(?:the\s+)?(?:top|upper)\s+mesh)\b/i.test(verbatimTranscriptAndCaption);

      const sandStillPendingSpeech =
        /\b(no\s+sand\s+yet|haven'?t\s+sanded|before\s+sand(?:ing)?|sand(?:ing)?\s+tomorrow|still\s+(?:have|need)\s+to\s+(?:put|add|spread)\s+sand)\b/i.test(verbatimTranscriptAndCaption);

      if (glassStillInProgressSpeech) {
        verifiedGates = verifiedGates.filter(g => g !== 5);
      }
      if (upperMeshStillInProgressSpeech) {
        verifiedGates = verifiedGates.filter(g => g !== 4);
      }
      if (sandStillPendingSpeech) {
        verifiedGates = verifiedGates.filter(g => g !== 8);
      }
    }

    const hasTurfSandedAndNetVisible = verifiedGates.includes(7) && verifiedGates.includes(8) && verifiedGates.includes(9);
    const onlyMinorSandBlockers =
      rawBlockers.length > 0 &&
      seriousDefects.length === 0 &&
      rawBlockers.every(b => minorSandOrPerimeterPattern.test(String(b || '')));

    // Deterministic Pre-Work Intent Lock for MAINTENANCE
    const preWorkIntentSpeech =
      Boolean(audit.is_pre_work_checkin === true) ||
      /\b(get(?:ting)?\s+ready\s+to|ready\s+to\s+(?:clean|sand|brush|broom|groom|maintain|start)|going\s+to\s+(?:clean|sand|brush|broom|groom|maintain|start)|about\s+to\s+(?:clean|sand|brush|broom|groom|maintain|start)|start(?:ing)?\s+(?:maintenance|to\s+clean|to\s+sand|to\s+brush|cleaning|sanding|brushing)|begin(?:ning)?\s+(?:maintenance|cleaning|sanding|brushing)|here\s+to\s+(?:clean|sand|brush|maintain)|will\s+(?:clean|sand|brush|broom|maintain)|before\s+(?:cleaning|sanding|brushing|maintenance)|pre[-\s]*maintenance|pre[-\s]*work)\b/i.test(speechCheckBlob);

    const explicitPostWorkSpeech =
      /\b(we\s+finished|just\s+finished|finished\s+(?:maintenance|cleaning|sanding|brushing)|all\s+done|all\s+cleaned|all\s+brushed|sand\s+is\s+down|ready\s+for\s+play)\b/i.test(verbatimTranscriptAndCaption);

    const isLockedPreWorkMaintenance =
      workflowMode === 'MAINTENANCE' &&
      preWorkIntentSpeech &&
      !explicitPostWorkSpeech;

    if (isLockedPreWorkMaintenance) {
      console.log('[Maintenance Pre-Work Lock] Detected pre-work arrival narration on "' + siteName + '" ("' + verbatimTranscriptAndCaption.slice(0, 120) + '"). Locking status to Maintenance in Progress.');
      if (worker?.id && site?.id) {
        workerMaintenanceArrivalMap.set(worker.id + '_' + site.id, Date.now());
      }
      if (/successfully\s+completed|is\s+complete|ready\s+for\s+play/i.test(String(audit.summary || ''))) {
        audit.summary = 'Pre-work maintenance check-in logged on ' + siteName + '. Surface cleaning and silica sand grooming are now in progress.';
      }
    }

    const practicalCleanPassed =
      !isLockedPreWorkMaintenance &&
      seriousDefects.length === 0 &&
      (audit.cleanliness_passed === true || (hasTurfSandedAndNetVisible && onlyMinorSandBlockers));

    if (workflowMode === 'INSTALLATION') {
      if (!practicalCleanPassed || !hasTurfSandedAndNetVisible) {
        verifiedGates = verifiedGates.filter(g => g !== 10);
      } else if (practicalCleanPassed && hasTurfSandedAndNetVisible && !verifiedGates.includes(10)) {
        verifiedGates.push(10);
      }
    } else if (!practicalCleanPassed) {
      verifiedGates = verifiedGates.filter(g => g !== 10);
    }

    const highestForensicInSweep = verifiedGates.length > 0
      ? Math.max(...verifiedGates)
      : Math.min(Math.max(Number(audit.highest_gate) || 0, 0), 9);

    const filteredBlockers = rawBlockers.filter(b => {
      const s = String(b || '');
      if (workflowMode === 'INSTALLATION' && highestForensicInSweep < 8) {
        return !/gate\s*10|scattered.*tools|construction\s*debris|packaging/i.test(s);
      }
      return true;
    });

    // Strict Canonical Gate Mapping:
    // - Canonical 3 ("Side mesh and upper mesh up") requires BOTH Forensic 3 (lower mesh) AND Forensic 4 (upper mesh)
    // - Canonical 4 ("Glass installed") requires Forensic 5 (all perimeter glass walls seated)
    // - Canonical 7 ("Turf installed and sand is in") requires BOTH Forensic 7 (turf laid) AND Forensic 8 (silica sand applied)
    const currentSweepCanonicalSet = new Set();
    if (verifiedGates.includes(1)) currentSweepCanonicalSet.add(1);
    if (verifiedGates.includes(2)) currentSweepCanonicalSet.add(2);
    if (verifiedGates.includes(3) && verifiedGates.includes(4)) currentSweepCanonicalSet.add(3);
    if (verifiedGates.includes(5)) currentSweepCanonicalSet.add(4);
    if (verifiedGates.includes(6)) currentSweepCanonicalSet.add(5);
    if (verifiedGates.includes(7) && verifiedGates.includes(8)) currentSweepCanonicalSet.add(7);
    if (verifiedGates.includes(9)) currentSweepCanonicalSet.add(8);
    if (verifiedGates.includes(10)) currentSweepCanonicalSet.add(9);

    const lightsInScope = siteHasLightingScope(site);
    if (
      lightsInScope &&
      (audit.lighting_fixtures_visible === true || /\b(?:lights?\s+(?:up|on|installed|mounted)|perimeter\s+light(?:s|ing)?\s+(?:up|installed))\b/i.test(speechCheckBlob))
    ) {
      currentSweepCanonicalSet.add(6);
    }

    const currentSweepCanonical = [...currentSweepCanonicalSet];

    // Snapshot pre-sweep persisted canonical gates & highest Joy Cannon Chapter ALREADY broadcast for this build
    const persistedBeforeSweep = workflowMode === 'INSTALLATION'
      ? extractPersistedCanonicalGates(site, [])
      : new Set();
    const previousJoyCannonChapter = workflowMode === 'INSTALLATION'
      ? getPersistedJoyCannonChapter(site, persistedBeforeSweep)
      : 0;

    const cumulativeSet = workflowMode === 'INSTALLATION'
      ? extractPersistedCanonicalGates(site, currentSweepCanonical)
      : new Set();

    for (const cg of currentSweepCanonical) {
      if (cg >= 1 && cg <= 8) cumulativeSet.add(cg);
    }

    // If an enclosed court visibly has complete Glass (4), Turf+Sand (7), and Net (8) with zero structural mesh/frame blockers,
    // backfill foundational structural prerequisites (1, 2, 3) so single-sweep handover audits don't stall on covered concrete.
    if (
      workflowMode === 'INSTALLATION' &&
      cumulativeSet.has(4) &&
      cumulativeSet.has(7) &&
      cumulativeSet.has(8) &&
      !filteredBlockers.some(b => /mesh|frame|foundation|slab/i.test(String(b || '')))
    ) {
      cumulativeSet.add(1);
      cumulativeSet.add(2);
      cumulativeSet.add(3);
    }

    const requiredStructuralCanonical = [1, 2, 3, 4, 7, 8];
    const hasAllStructuralCanonical = requiredStructuralCanonical.every(g => cumulativeSet.has(g));
    const wasAlreadyMaintenance = String(site.fields['Workflow Mode'] || '').toUpperCase() === 'MAINTENANCE';
    const isInstallationComplete =
      workflowMode === 'INSTALLATION' &&
      seriousDefects.length === 0 &&
      hasAllStructuralCanonical &&
      practicalCleanPassed;

    const canonicalGates = [...cumulativeSet].sort((a, b) => a - b);
    if (isInstallationComplete && !canonicalGates.includes(9)) {
      canonicalGates.push(9);
    }

    if (workflowMode === 'INSTALLATION' && site.id) {
      siteCumulativeGatesMap.set(site.id, new Set(cumulativeSet));
    }

    // Evaluate 5-Chapter Joy Cannon High-Water-Mark progression
    const newJoyCannonInfo = workflowMode === 'INSTALLATION'
      ? resolveInstallationJoyCannonChapter(cumulativeSet, isInstallationComplete)
      : { chapter: 0, title: null };

    const shouldFireInstallationJoyCannon =
      workflowMode === 'INSTALLATION' &&
      newJoyCannonInfo.chapter > 0 &&
      newJoyCannonInfo.chapter > previousJoyCannonChapter;

    const effectivePersistedChapter = Math.max(previousJoyCannonChapter, newJoyCannonInfo.chapter);

    const canonicalProgress = (typeof config.computeSiteGateProgress === 'function' && canonicalGates.length > 0)
      ? config.computeSiteGateProgress(site, canonicalGates)
      : null;

    const progressBar = canonicalProgress
      ? '[' + '█'.repeat(Math.round(canonicalProgress.ratio * 10)) + '░'.repeat(10 - Math.round(canonicalProgress.ratio * 10)) + '] ' + canonicalProgress.percentInt + '%'
      : generateProgressBar(verifiedGates.length);

    const fallbackMilestoneMap = {
      0: 'Pre-Flight Delivery Audit',
      1: 'Foundation and site readiness',
      2: 'Steel frame up',
      3: 'Lower wire mesh up',
      4: '360° Steel Frame & Mesh Up',
      5: 'Panoramic Glass Installed',
      6: 'Silicone applied',
      7: 'Turf laid (awaiting silica sand)',
      8: 'Turf Installed & Silica Sand In',
      9: 'Net posts and net are up',
      10: 'Court Complete & Ready for Play!'
    };

    const latestMilestoneTitle = shouldFireInstallationJoyCannon && newJoyCannonInfo.title
      ? newJoyCannonInfo.title
      : (canonicalProgress
          ? canonicalProgress.milestoneTitleEn
          : (verifiedGates.length > 0 ? (fallbackMilestoneMap[highestForensicInSweep] || ('Milestone ' + highestForensicInSweep)) : 'Pre-Flight Delivery Audit'));

    const gateLabel = workflowMode === 'MAINTENANCE'
      ? (practicalCleanPassed ? 'Maintenance Complete' : 'Maintenance in Progress')
      : (canonicalProgress ? canonicalProgress.currentGateLabel : (latestMilestoneTitle + ' (' + verifiedGates.length + '/11 Verified)'));

    const pinLedgerTag = serializeSitePinLedgerTag(site.id);
    const jcChapterTag = (workflowMode === 'INSTALLATION' && effectivePersistedChapter > 0)
      ? '[JC_CH:' + effectivePersistedChapter + ']'
      : '';
    const ledgerTrailTags = [pinLedgerTag, jcChapterTag].filter(Boolean).join(' ');
    const vaultFallbackTag = vaultFallbackUsed ? '\n[VAULT_FALLBACK: ' + validLinks.length + '/' + items.length + ' media signed]' : '';
    const auditNote =
      '[FORENSIC SWEEP] ' + workerName + ': ' + gateLabel + '. ' + sanitizeWaUtf8Text(audit.summary || '') +
      (validLinks.length > 0 ? '\nVault: ' + validLinks.join(', ') : '') +
      vaultFallbackTag +
      (ledgerTrailTags ? '\n' + ledgerTrailTags : '');

    const sitePatch = {
      'Last Note': auditNote,
      'Last Intent': isInstallationComplete
        ? 'INSTALLATION_COMPLETE_MAINTENANCE_FLIP'
        : (vaultFallbackUsed ? 'VAULT_FALLBACK_SWEEP' : (workflowMode === 'MAINTENANCE' ? 'MAINTENANCE_SWEEP' : 'FORENSIC_GATE_AUDIT'))
    };

    // Type-matched `Blocker Active` auto-healing on clean sweeps (zero HTTP 422 risk)
    const existingBlockerVal = site.fields?.['Blocker Active'];
    if (seriousDefects.length === 0) {
      if (existingBlockerVal === true) {
        sitePatch['Blocker Active'] = false;
      } else if (typeof existingBlockerVal === 'string' && existingBlockerVal.trim().toLowerCase() === 'yes') {
        sitePatch['Blocker Active'] = 'No';
      }
    } else if (existingBlockerVal !== undefined) {
      sitePatch['Blocker Active'] = typeof existingBlockerVal === 'boolean' ? true : 'Yes';
    }

    if (workflowMode === 'INSTALLATION' && effectivePersistedChapter > 0) {
      sitePatch['Notes'] = buildUpdatedSiteNotesWithChapterAndPins(site.fields?.['Notes'], site.id, effectivePersistedChapter);
    }

    if (primarySiteMediaUrl) {
      sitePatch['Latest Video Link'] = primarySiteMediaUrl;
    }

    const captionLower = String(combinedCaptions || '').toLowerCase();
    const captionIndicatesReturnablesPickup =
      /\b(pick(?:ed|ing)?\s+up|retriev(?:ed|ing)|grab(?:bed|bing)?|loaded|taking\s+back|clearing)\b/i.test(captionLower) &&
      /\b(a[-\s]?frames?|crates?)\b/i.test(captionLower);

    if (captionIndicatesReturnablesPickup) {
      const onlyAFrame = /a[-\s]?frame/i.test(captionLower) && !/crate/i.test(captionLower);
      const onlyCrates = /crate/i.test(captionLower) && !/a[-\s]?frame/i.test(captionLower);
      if (!onlyCrates) {
        sitePatch['A-Frames On Site'] = 'No';
        sitePatch['A-Frames Retrieved'] = true;
      }
      if (!onlyAFrame) {
        sitePatch['Steel Crates On Site'] = 'No';
      }
    }

    if (workflowMode === 'INSTALLATION') {
      if (!site.fields['Install Started'] && verifiedGates.some(g => g >= 1)) {
        sitePatch['Install Started'] = getTorontoWaDateIso();
      }

      if (canonicalProgress) {
        sitePatch['Completion %'] = Number(canonicalProgress.ratio.toFixed(2));
      }

      if (cumulativeSet.size > 0) {
        const persistedMilestoneStr = [...cumulativeSet]
          .filter(g => g >= 1 && g <= 8)
          .sort((a, b) => a - b)
          .map(g => 'Gate ' + g)
          .join(',');
        if (persistedMilestoneStr) {
          sitePatch['Cleared Milestones'] = persistedMilestoneStr;
        }
      }

      if (verifiedGates.length > 0 && !site.fields['A-Frames Retrieved'] && !captionIndicatesReturnablesPickup) {
        if (!site.fields['A-Frames On Site']) {
          sitePatch['A-Frames On Site'] = 'Yes';
        }
        if (!site.fields['Steel Crates On Site']) {
          sitePatch['Steel Crates On Site'] = 'Yes';
        }
      }

      if (isInstallationComplete) {
        sitePatch['Current Gate'] = gateLabel;
        sitePatch['Workflow Mode'] = 'MAINTENANCE';
        sitePatch['Completion %'] = 1;
        if (!site.fields['Install Completed']) {
          sitePatch['Install Completed'] = getTorontoWaDateIso();
        }
      } else if (verifiedGates.length > 0 || canonicalGates.length > 0) {
        sitePatch['Current Gate'] = gateLabel;
      }
    }

    await airtableWriteWithAutoDrop('Sites', sitePatch, site.id);
    if (site.fields) {
      Object.assign(site.fields, sitePatch);
    }

    // Fire Multimodal `[BILLABLE_SITE_VARIANCE]` Margin Capture asynchronously without slowing down crew punch card
    if (workflowMode === 'INSTALLATION') {
      dispatchMultimodalBillableVarianceIfDetected(config, {
        site,
        worker,
        workerName,
        audit,
        combinedCaptions,
        heroImageUrl: joyCannonStillImageUrl,
        primaryMediaUrl: primarySiteMediaUrl,
        airtableWriteWithAutoDrop
      }).catch(vErr => console.warn('[Multimodal Variance Hook Warning]:', vErr.message));
    }

    let maintenanceTransition = null;
    let matchedMaintenanceTicket = null;
    let computedMaintSpanHrs = null;

    if (workflowMode === 'MAINTENANCE') {
      try {
        const openTickets = typeof config.getCachedOpenAssignments === 'function'
          ? (await config.getCachedOpenAssignments(true)) || []
          : [];

        matchedMaintenanceTicket = openTickets.find(t => {
          const typeStr = String(t.fields?.['Assignment Type'] || '').toLowerCase();
          const catStr = String(t.fields?.['Task Category'] || '').toLowerCase();
          const isServiceOrMaint =
            (typeStr === 'service' || typeStr === 'maintenance' || catStr === 'maintenance') &&
            catStr !== 'logistics' &&
            catStr !== 'payroll' &&
            catStr !== 'payroll / early payout' &&
            catStr !== 'expense receipt';
          const sIds = t.fields?.['Sites'] || t.fields?.['Site'] || [];
          return isServiceOrMaint && Array.isArray(sIds) && sIds.includes(site.id);
        });

        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const todayIso = getTorontoWaDateIso(nowMs);
        const arrivalKey = worker?.id ? (worker.id + '_' + site.id) : null;
        const pinArrivalMs = arrivalKey ? workerMaintenanceArrivalMap.get(arrivalKey) : null;

        if (practicalCleanPassed && pinArrivalMs && nowMs > pinArrivalMs) {
          const rawHrs = (nowMs - pinArrivalMs) / (1000 * 60 * 60);
          if (rawHrs >= 0.02 && rawHrs <= 16) {
            computedMaintSpanHrs = Number(rawHrs.toFixed(2));
            if (worker?.id) {
              addWorkerWeeklyMaintHours(worker.id, computedMaintSpanHrs);
            }
          }
        }

        if (matchedMaintenanceTicket) {
          const existingNotes = String(matchedMaintenanceTicket.fields?.['Notes'] || '');
          const ticketPatch = {
            'Notes': existingNotes ? existingNotes + '\n\n' + auditNote : auditNote
          };
          if (worker?.id) ticketPatch['Worker'] = [worker.id];

          if (!practicalCleanPassed) {
            ticketPatch['Status'] = 'In Progress';
            if (!matchedMaintenanceTicket.fields?.['Start Time']) {
              ticketPatch['Start Time'] = pinArrivalMs ? new Date(pinArrivalMs).toISOString() : nowIso;
            }
            maintenanceTransition = 'STARTED';
          } else {
            ticketPatch['Status'] = 'Complete';
            const startIso = matchedMaintenanceTicket.fields?.['Start Time'] || (pinArrivalMs ? new Date(pinArrivalMs).toISOString() : nowIso);
            ticketPatch['Start Time'] = startIso;
            ticketPatch['End Time'] = nowIso;

            const startEpoch = new Date(startIso).getTime();
            if (!computedMaintSpanHrs && Number.isFinite(startEpoch) && nowMs > startEpoch) {
              const ticketHrs = (nowMs - startEpoch) / (1000 * 60 * 60);
              if (ticketHrs >= 0.02 && ticketHrs <= 16) {
                computedMaintSpanHrs = Number(ticketHrs.toFixed(2));
                if (worker?.id) addWorkerWeeklyMaintHours(worker.id, computedMaintSpanHrs);
              }
            }
            if (computedMaintSpanHrs !== null) {
              ticketPatch['Assignment Duration (hrs)'] = computedMaintSpanHrs;
            }
            maintenanceTransition = 'COMPLETED';
          }

          await airtableWriteWithAutoDrop('Daily Assignments', ticketPatch, matchedMaintenanceTicket.id);
        } else if (typeof airtableWriteWithAutoDrop === 'function') {
          const autoTicketPayload = {
            'Assignment Type': 'Service',
            'Task Category': 'Maintenance',
            'Date': todayIso,
            'Status': practicalCleanPassed ? 'Complete' : 'In Progress',
            'Priority': 'Normal',
            'Sites': [site.id],
            'Start Time': pinArrivalMs ? new Date(pinArrivalMs).toISOString() : nowIso,
            ...(practicalCleanPassed ? { 'End Time': nowIso } : {}),
            ...(computedMaintSpanHrs !== null ? { 'Assignment Duration (hrs)': computedMaintSpanHrs } : {}),
            'Notes': '[AUTO-STAGED FIELD MAINTENANCE] ' + workerName + ' at ' + siteName + ':\n' + auditNote
          };
          if (worker?.id) autoTicketPayload['Worker'] = [worker.id];
          const createdAutoTicket = await airtableWriteWithAutoDrop('Daily Assignments', autoTicketPayload);
          matchedMaintenanceTicket = createdAutoTicket?.record || null;
          maintenanceTransition = practicalCleanPassed ? 'COMPLETED' : 'STARTED';
        }
      } catch (ticketErr) {
        console.warn('[Maintenance Ticket Sync Warning]:', ticketErr.message);
      }
    }

    const reportPatch = {
      'Workflow Mode': isInstallationComplete ? 'MAINTENANCE' : workflowMode,
      'Action Items': filteredBlockers.length > 0 ? filteredBlockers.join('; ') : 'None',
      'Last Note': auditNote,
      'Sites': [site.id],
      'Site': [site.id]
    };
    if (worker?.id) reportPatch['Worker'] = [worker.id];
    if (validLinks.length > 0) reportPatch['Media Links'] = validLinks.join('\n');

    const createdReportRes = await airtableWriteWithAutoDrop('Reports 2', reportPatch);
    const createdReportId = createdReportRes?.record?.id || createdReportRes?.id || null;

    if (audit.field_observations) {
      await logToDarkMatterVault(config, siteName, workerName, workflowMode, combinedCaptions, audit.field_observations);
    }

    // 3-Mode Conditional BOM Deductions (Steel Frame = 2, Glazing/Silicone = 5, Lighting/Perimeter Lighting = 6, Turf/Sand = 7)
    if (workflowMode === 'INSTALLATION' && (verifiedGates.length > 0 || currentSweepCanonical.includes(6))) {
      try {
        const inventory = require('./inventory');
        if (inventory && typeof inventory.processMilestoneBOMDeduction === 'function') {
          const bomGatesToRun = new Set(verifiedGates.filter(g => [2, 5, 7].includes(g)));
          if (lightsInScope && currentSweepCanonical.includes(6)) {
            bomGatesToRun.add(6);
          }
          for (const g of bomGatesToRun) {
            await inventory.processMilestoneBOMDeduction(config, site, g);
          }
        }
      } catch (bomErr) {
        console.warn('[BOM Trigger Warning]:', bomErr.message);
      }
    }

    const isTurfReplacementCompleted =
      Boolean(audit.is_turf_replacement_only) &&
      practicalCleanPassed &&
      (verifiedGates.includes(7) || verifiedGates.includes(8) || /\bturf\s*(?:replace|install|swap)/i.test(combinedCaptions));

    if ((isInstallationComplete && !wasAlreadyMaintenance) || isTurfReplacementCompleted) {
      try {
        const finance = require('./finance');
        const execPhone = normalizeE164Phone(config?.meta?.targetVerifiedPhone || '');
        const allWorkers = typeof config.getCachedWorkers === 'function' ? (await config.getCachedWorkers(true)) : [];
        const freshLeadWorker = (worker?.id && Array.isArray(allWorkers))
          ? (allWorkers.find(w => w.id === worker.id) || worker)
          : worker;

        if (finance && typeof finance.stageInstallerCourtPayouts === 'function' && execPhone) {
          const wrappedSendMsg = (target, msg) => sendWhatsAppMessage(config, target, msg);
          await finance.stageInstallerCourtPayouts(config, {
            site,
            leadWorker: freshLeadWorker,
            allWorkers,
            sitePinDaysByWorkerId: getSitePinDaysPlainObject(site),
            isTurfReplacement: isTurfReplacementCompleted && !isInstallationComplete,
            executivePhone: execPhone,
            sendWhatsAppMessage: wrappedSendMsg,
            sendWhatsAppButtons
          });
        }
      } catch (payoutErr) {
        console.warn('[Subcontractor Payout Staging Warning]:', payoutErr.message);
      }
    }

    const blockersHeading = practicalCleanPassed ? '📝 *Follow-Up Notes:*' : '⚠️ *Pending Adjustments:*';
    const blockersBlock = filteredBlockers.length > 0
      ? '\n' + blockersHeading + '\n' + filteredBlockers.map(b => '• ' + sanitizeWaUtf8Text(b)).join('\n') + '\n'
      : '';

    const showCleanWarning =
      !practicalCleanPassed &&
      !isLockedPreWorkMaintenance &&
      (workflowMode === 'MAINTENANCE' || highestForensicInSweep >= 8);

    const cleanWarning = isLockedPreWorkMaintenance
      ? '\n⏱️ *Shift Timer Started:* Pre-work sweep logged. Send a quick follow-up photo/video once cleaning & sanding are finished to trigger *Maintenance Complete*.\n'
      : (showCleanWarning
          ? '\n🧹 *Final Cleanup Pending:* Tools, fluff/debris, or active work still in progress on playing surface.\n'
          : '');

    const completionNotice = isInstallationComplete
      ? '\n🔄 *Lifecycle Transition:* Court automatically flipped to *Maintenance Mode*.\n'
      : '';

    const nextTargetChapterNum = Math.min(5, effectivePersistedChapter + 1);
    const nextTargetChapterTitle = JOY_CANNON_CHAPTER_TITLES[nextTargetChapterNum] || JOY_CANNON_CHAPTER_TITLES[5];
    const joyCannonCadenceNotice = workflowMode === 'INSTALLATION'
      ? (shouldFireInstallationJoyCannon
          ? '\n📣 *Joy Cannon:* Broadcast *Chapter ' + newJoyCannonInfo.chapter + '/5 (' + newJoyCannonInfo.title + ')*\n'
          : '\n🔇 *Joy Cannon Held:* Build velocity logged (next broadcast: *Chapter ' + nextTargetChapterNum + '/5 — ' + nextTargetChapterTitle + '*).\n')
      : '';

    const maintSpanLine = computedMaintSpanHrs !== null
      ? '\n⏱️ *On-Site Span:* ' + computedMaintSpanHrs + ' hrs (Start -> Completion)\n'
      : '';

    const returnablesClearedNotice = captionIndicatesReturnablesPickup
      ? '\n🏗️ *Returnables Cleared:* A-Frames / Steel Crates marked retrieved on ledger.\n'
      : '';

    let punchCard = '';
    if (workflowMode === 'MAINTENANCE') {
      const maintStatus = practicalCleanPassed ? '🟢 Maintenance Complete' : '🔧 Maintenance in Progress';
      const maintBar = practicalCleanPassed ? '[██████████] Ready for Play' : '[█████░░░░░] Active';

      punchCard =
        '🛠️ *TITAN OS | MAINTENANCE UPDATE*\n' +
        '──────────────────────────────\n' +
        '🏟️ *Court:* ' + siteName + '\n' +
        '👤 *Tech:* ' + workerName + '\n' +
        '🔧 *Status:* ' + maintStatus + '\n' +
        '📊 *Readiness:* ' + maintBar + '\n' +
        '──────────────────────────────\n' +
        sanitizeWaUtf8Text(audit.summary || 'Maintenance sweep logged to digital twin.') +
        maintSpanLine + blockersBlock + cleanWarning + returnablesClearedNotice;
    } else {
      punchCard =
        '🎾 *TITAN OS | PROGRESS CONFIRMED*\n' +
        '──────────────────────────────\n' +
        '🏟️ *Court:* ' + siteName + '\n' +
        '👤 *Tech:* ' + workerName + '\n' +
        '🏁 *Milestone:* ' + latestMilestoneTitle + '\n' +
        '📊 *Build Progress:* ' + progressBar + '\n' +
        '──────────────────────────────\n' +
        sanitizeWaUtf8Text(audit.summary || 'Progress logged to digital twin.') +
        joyCannonCadenceNotice + blockersBlock + cleanWarning + completionNotice + returnablesClearedNotice;
    }

    if (
      workerLang &&
      workerLang !== 'en' &&
      !/^en/i.test(String(workerLang)) &&
      typeof config?.translateTextToTargetLanguage === 'function'
    ) {
      punchCard = await config.translateTextToTargetLanguage(punchCard, workerLang).catch(() => punchCard);
    }

    // Register recent sweep for 1-Tap `🔄 Wrong Court?` atomic relocation
    let switchSweepKey = null;
    if (typeof config?.registerRecentSweepForSwitch === 'function' && speakerPhone) {
      switchSweepKey = config.registerRecentSweepForSwitch(speakerPhone, {
        siteId: site.id,
        siteName,
        reportId: createdReportId,
        previousSiteSnapshot,
        appliedSitePatch: sitePatch,
        mediaLinks: validLinks,
        auditSummary: audit.summary || ''
      });
    }

    if (switchSweepKey) {
      await sendWhatsAppButtons(config, dispatchTarget, punchCard, [
        { id: ('SWITCH_SWEEP_' + switchSweepKey), title: '🔄 Wrong Court?' }
      ]);
    } else {
      await sendWhatsAppMessage(config, dispatchTarget, punchCard);
    }

    // 5-Chapter Gated Installation Joy Cannon Fan-Out (fires strictly once as each new Chapter 1..5 unlocks!)
    if (shouldFireInstallationJoyCannon) {
      siteJoyCannonChapterMap.set(site.id, newJoyCannonInfo.chapter);

      const subscriberPhones = site.fields['Subscribed Phones'] || site.fields['Subscriber Phones'] || site.fields['Client Phone'] || '';
      const englishJoySummary = await translateSummaryToEnglishForClient(
        config,
        audit.summary || 'Construction milestone verified on schedule.',
        workerLang
      );
      const templateVars = {
        projectName: siteName,
        milestoneTitle: newJoyCannonInfo.title,
        progressStr: isInstallationComplete ? '[██████████] 100% — Ready for Play' : progressBar,
        summary: englishJoySummary,
        manufacturer
      };

      console.log('[Joy Cannon 5-Chapter Gate] "' + siteName + '" unlocked Chapter ' + newJoyCannonInfo.chapter + '/5 ("' + newJoyCannonInfo.title + '", was Ch.' + previousJoyCannonChapter + '). Broadcasting...');

      const activeFanOutFn = (typeof module.exports?.fanOutToSubscribers === 'function')
        ? module.exports.fanOutToSubscribers
        : fanOutToSubscribers;
      const fanRes = await activeFanOutFn(
        config,
        subscriberPhones,
        templateVars,
        joyCannonStillImageUrl,
        site,
        airtableWriteWithAutoDrop,
        { heroBuffer: joyCannonHeroBuffer }
      );

      if (fanRes && (fanRes.deliveredCount + fanRes.fallbackCount) === 0 && fanRes.blockedCount > 0) {
        // Roll back RAM high-water mark if 100% of subscriber deliveries were blocked so a retry sweep can re-fire
        siteJoyCannonChapterMap.set(site.id, previousJoyCannonChapter);
      }
    } else if (workflowMode === 'INSTALLATION') {
      console.log('[Joy Cannon 5-Chapter Gate] Held intermediate sweep on "' + siteName + '" (current Ch.' + newJoyCannonInfo.chapter + ' <= broadcast Ch.' + previousJoyCannonChapter + ').');
    }

    // Maintenance Joy Cannon fires strictly on post-work completion (never on pre-work check-in!)
    if (workflowMode === 'MAINTENANCE' && maintenanceTransition === 'COMPLETED') {
      const baseSubscribers =
        site.fields['Maintenance Subscribers'] ||
        site.fields['Subscribed Phones'] ||
        site.fields['Subscriber Phones'] ||
        site.fields['Client Phone'] ||
        '';

      const targetList = Array.isArray(baseSubscribers)
        ? [...baseSubscribers]
        : String(baseSubscribers).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);

      if (matchedMaintenanceTicket) {
        const ticketReqPhone = await resolveTicketRequesterPhone(config, matchedMaintenanceTicket);
        if (ticketReqPhone && !targetList.some(p => normalizeE164Phone(p) === ticketReqPhone)) {
          targetList.push(ticketReqPhone);
        }
      }

      const englishJoySummary = await translateSummaryToEnglishForClient(
        config,
        audit.summary || 'Scheduled court maintenance is complete and the court is ready for play.',
        workerLang
      );

      const templateVars = {
        projectName: siteName,
        milestoneTitle: 'Maintenance Complete',
        progressStr: '[██████████] Ready for Play',
        summary: englishJoySummary,
        manufacturer
      };

      const activeFanOutFn = (typeof module.exports?.fanOutToSubscribers === 'function')
        ? module.exports.fanOutToSubscribers
        : fanOutToSubscribers;
      await activeFanOutFn(
        config,
        targetList,
        templateVars,
        joyCannonStillImageUrl,
        site,
        airtableWriteWithAutoDrop,
        { heroBuffer: joyCannonHeroBuffer }
      );
    }
  } catch (err) {
    console.error('[processMediaBatch Runtime Error]:', err.message);
    if (site?.id && typeof airtableWriteWithAutoDrop === 'function') {
      const errStamp = '[MEDIA_BATCH_ERROR ' + getTorontoWaDateIso() + '] ' + workerName + ': ' + String(err.message).slice(0, 180);
      const prev = String(site.fields?.['Last Note'] || '').slice(0, 500);
      airtableWriteWithAutoDrop('Sites', {
        'Last Intent': 'MEDIA_BATCH_ERROR',
        'Last Note': prev ? errStamp + '\n' + prev : errStamp
      }, site.id).catch(() => {});
    }
    await sendWhatsAppMessage(config, dispatchTarget, '⚠️ Forensic audit encountered a temporary interruption: ' + err.message);
  }
}

// ====================================================================
// 7. THREAD-AWARE INBOUND EMAIL GATEKEEPER (CC, REPLY-ALL & ONE-TAP SEND)
// ====================================================================

function cleanEmailPreviewText(rawText) {
  return String(rawText || '')
    .split(/\nOn\s.+wrote:\s*\n|\n-{2,}\s*(?:Original Message|Forwarded message)\s*-{2,}|\nFrom:\s.+\n(?:Sent|Date):\s/i)[0]
    .replace(/\b(?:Cell|Mobile|Tel|Phone|Whatsapp|WhatsApp|Email|Website)\s*:\s*[^\n]+/gi, ' ')
    .replace(/\bBounce Padel Courts(?:\s+LTD\.?)?/gi, ' ')
    .replace(/\r/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

const INTUIT_DOMAIN_RX = new RegExp('@(?:intuit\\.com|notifications\\.intuit\\.com)' + WA_RX_END, 'i');
const GOOGLE_DOMAIN_RX = new RegExp('@google\\.com' + WA_RX_END, 'i');

function isAutomatedNoiseEmail(primarySender, subjectLine) {
  const sender = String(primarySender || '').toLowerCase().trim();
  const subj = String(subjectLine || '').trim();
  if (/^(?:fwd|fw|re):/i.test(subj)) return false;

  if (/^(?:mailer-daemon|postmaster|payments-noreply|workspace-noreply|calendar-notification)@/i.test(sender)) {
    return true;
  }
  if (INTUIT_DOMAIN_RX.test(sender) && /we got your email/i.test(subj)) {
    return true;
  }
  if (GOOGLE_DOMAIN_RX.test(sender) && /your invoice is available for/i.test(subj)) {
    return true;
  }
  return false;
}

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

    const subjectLine = sanitizeWaUtf8Text(String(emailPayload?.subject || '(No Subject)').trim());

    if (isAutomatedNoiseEmail(primaryReplyEmail, subjectLine)) {
      console.log('[Email Gatekeeper] Fast-filtered automated system receipt from ' + primaryReplyEmail + ': "' + subjectLine + '"');
      return;
    }

    const selfEmail = String(config?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
    const allHeaderEmails = [
      ...fromEmails,
      ...extractEmails(emailPayload?.to),
      ...extractEmails(emailPayload?.cc)
    ];
    const isSelfSentQboInvoiceEcho =
      primaryReplyEmail === selfEmail &&
      !/^(?:re|fwd|fw):/i.test(subjectLine) &&
      /^invoice\b/i.test(subjectLine) &&
      allHeaderEmails.some(addr => /@notification\.intuit\.com$/i.test(addr));

    if (isSelfSentQboInvoiceEcho) {
      console.log('[Email Gatekeeper] Suppressed outbound QuickBooks invoice echo from ' + selfEmail + ': "' + subjectLine + '"');
      return;
    }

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

    const fullBodyText = sanitizeWaUtf8Text((rawPlain || rawHtml).substring(0, 4000));
    const cleanExcerpt = cleanEmailPreviewText(fullBodyText);
    const isForwarded = /-{2,}\s*Forwarded message\s*-{2,}|^Fwd:/i.test(subjectLine + '\n' + fullBodyText);

    const triagePrompt = [
      'You are the Commercial Triage Gatekeeper for Bounce Padel.',
      'Classify this inbound email and determine if it requires immediate executive attention on WhatsApp.',
      '',
      'From: ' + (emailPayload?.from || ''),
      'To: ' + (emailPayload?.to || ''),
      'Cc: ' + (emailPayload?.cc || ''),
      'Subject: "' + subjectLine + '"',
      'Body:',
      '"""',
      fullBodyText,
      '"""',
      '',
      'Categories:',
      '- COMMERCIAL_LEAD: New padel court inquiry, pricing request, RFP, club build, or turf/canopy quote.',
      '- MAINTENANCE_REQUEST: Court maintenance, glass replacement, turf grooming, lighting issue, or warranty service.',
      '- PARTNER_INTRO: Warm introduction, general contractor, architect, or strategic partner outreach.',
      '- ACTIVE_PROJECT: Direct client, team, vendor COD/freight/customs shipment invoice, landlord, or site logistics coordination on an active padel court build or scheduled pickup/visit.',
      '- NOISE_SPAM_RECEIPT: Newsletters, automated SaaS billing receipts (Google Workspace, Intuit auto-replies, Render, Booking.com/Airbnb promos), cold marketing/SEO spam, unrelated construction RFPs (masonry, police/inmate renovations), or routine automated notifications.',
      '',
      'Return STRICTLY JSON:',
      '{',
      '  "category": "COMMERCIAL_LEAD|MAINTENANCE_REQUEST|PARTNER_INTRO|ACTIVE_PROJECT|NOISE_SPAM_RECEIPT",',
      '  "is_critical": boolean (true ONLY for the first 4 categories; false for NOISE_SPAM_RECEIPT),',
      '  "reason": "1 concise sentence summarizing the core ask or update",',
      '  "message_digest": "2-sentence executive summary capturing BOTH the sender top note AND any key numbers/vendors/dates inside any forwarded message below it (omit email signatures)",',
      '  "draft_reply": "If is_critical is true, draft a warm, concise reply from Bob Burk (no subject line, sign off simply as Best regards, Bob Burk, mention availability via call/text/WhatsApp at 437-928-7172 if external client). Keep under 320 characters. If false, return empty string."',
      '}'
    ].join('\n');

    const res = await callGeminiFastJson(config, {
      contents: [{ parts: [{ text: triagePrompt }] }],
      generationConfig: {
        temperature: 0.0,
        responseMimeType: 'application/json'
      }
    }, 2, 25000, true);

    if (!res || !res.ok) {
      console.error('[Email Handler] Gemini triage failed:', res ? await res.text() : 'Network timeout');
      return;
    }

    const data = await res.json();
    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let triage;
    try {
      triage = JSON.parse(stripJsonCodeFences(rawJson));
    } catch (parseErr) {
      console.error('[Email Gatekeeper] Failed to parse Gemini JSON:', parseErr.message);
      return;
    }

    const actionableCategories = new Set(['COMMERCIAL_LEAD', 'MAINTENANCE_REQUEST', 'PARTNER_INTRO', 'ACTIVE_PROJECT']);
    if (triage.category === 'NOISE_SPAM_RECEIPT' || (!triage.is_critical && !actionableCategories.has(triage.category))) {
      console.log('[Email Gatekeeper] Filtered non-critical email (' + triage.category + '): "' + subjectLine + '" - ' + triage.reason);
      return;
    }

    const draftText = sanitizeWaUtf8Text(String(triage.draft_reply || '').trim()).slice(0, 340);

    if (typeof config.registerCriticalEmailSession === 'function') {
      config.registerCriticalEmailSession({
        from: emailPayload?.from || '',
        primaryReplyEmail,
        ccRecipients,
        subject: subjectLine,
        bodyText: fullBodyText,
        suggestedDraft: draftText,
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

    const senderDisplay = knownNames.length > 0 ? (knownNames[0] + ' (' + primaryReplyEmail + ')') : primaryReplyEmail;
    console.log('[Email Gatekeeper] Routing ' + triage.category + ' to HQ (' + targetPhones.join(', ') + ')');

    const summaryLine = (isForwarded && triage.message_digest)
      ? triage.message_digest
      : (cleanExcerpt || triage.message_digest || triage.reason);

    const ccDisplayLine = ccRecipients.length > 0
      ? '\n👥 *CC (' + ccRecipients.length + '):* ' + ccRecipients.join(', ').slice(0, 140)
      : '';

    const contextBlock = '💬 *Summary:* ' + sanitizeWaUtf8Text(String(summaryLine)).slice(0, 320);

    const formattedDispatch =
      '📬 *TITAN OS | INBOUND EMAIL*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '*' + badge + '*\n' +
      '👤 *From:* ' + senderDisplay + ccDisplayLine + '\n' +
      '📌 *Subject:* ' + subjectLine.slice(0, 90) + '\n' +
      contextBlock + '\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '*Suggested Draft:*\n\n' +
      (draftText || '(Tap below to dictate a custom reply)');

    let buttons;
    if (ccRecipients.length > 0) {
      buttons = [
        { id: 'DRAFT_SONLY_' + primaryReplyEmail, title: 'Reply Sender' },
        { id: 'DRAFT_RALL_' + primaryReplyEmail, title: 'Reply All (+' + ccRecipients.length + ')' }
      ];
      if (draftText) {
        buttons.push({ id: 'SEND_SUGGESTED_' + primaryReplyEmail, title: 'Send Suggested' });
      }
    } else {
      buttons = [{ id: 'DRAFT_REPLY_' + primaryReplyEmail, title: 'Draft Custom' }];
      if (draftText) {
        buttons.push({ id: 'SEND_SUGGESTED_' + primaryReplyEmail, title: 'Send Suggested' });
      }
    }

    for (const phone of targetPhones) {
      await sendWhatsAppButtons(config, phone, formattedDispatch, buttons);
    }

    if (triage.category === 'COMMERCIAL_LEAD' || triage.category === 'MAINTENANCE_REQUEST') {
      try {
        const ccNotePart = ccRecipients.length > 0 ? ' (CC: ' + ccRecipients.join(', ') + ')' : '';
        const assignmentFields = {
          'Date': getTorontoWaDateIso(),
          'Assignment Type': triage.category === 'MAINTENANCE_REQUEST' ? 'Service' : 'Sales',
          'Status': 'Open',
          'Priority': 'High',
          'Notes': '[' + triage.category + ' - EMAIL] Follow up required with ' + senderDisplay + ccNotePart + '.\n\nSubject: ' + subjectLine + '\n\n' + String(triage.message_digest || cleanExcerpt || fullBodyText).slice(0, 500)
        };

        if (typeof config.airtableWriteWithAutoDrop === 'function') {
          await config.airtableWriteWithAutoDrop('Daily Assignments', assignmentFields);
          console.log('[Email Handler] Autonomous ' + assignmentFields['Assignment Type'] + ' Assignment created for ' + primaryReplyEmail + '.');
        } else if (config.airtable?.apiKey && config.airtable?.baseId) {
          const writeUrl = (config.airtable.endpoint || 'https://api.airtable.com/v0') + '/' + config.airtable.baseId + '/Daily%20Assignments';
          await fetchWithExponentialBackoff(writeUrl, {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + config.airtable.apiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fields: assignmentFields })
          }, 2, 15000);
          console.log('[Email Handler] Autonomous ' + assignmentFields['Assignment Type'] + ' Assignment created for ' + primaryReplyEmail + '.');
        }
      } catch (assignErr) {
        console.error('[Email Handler] Failed to create assignment:', assignErr.message);
      }
    }

    console.log('[Email Handler] Dispatched priority relay card to HQ.');
  } catch (err) {
    console.error('[Email Handler Exception]:', err.message);
  }
}

// ====================================================================
// 8. SCHEMA NORMALIZATION ENGINE (DROPDOWN, PARTNER & ACRONYM SAFE)
// ====================================================================

function normalizeSitePayload(rawPayload, cachedSiteRecord) {
  if (!rawPayload || typeof rawPayload !== 'object') return {};

  const normalized = {};
  const knownKeys = [...new Set([
    ...Object.keys(cachedSiteRecord?.fields || {}),
    'Maintenance Subscribers',
    'A-Frames On Site',
    'Steel Crates On Site',
    'A-Frames Retrieved',
    'Lights',
    'Year Installed',
    'Manufacturer',
    'Model Type',
    'Steel Color',
    'Turf Color',
    'Turf Supplier',
    'Deposit Status',
    'Foundation Type',
    'Court Classification'
  ])];

  // Preserve uppercase acronyms & canonical partner tokens so "BPC" / "MejorSet" never lose casing
  const exactAcronymMap = {
    bpc: 'BPC',
    jfab: 'JFab',
    mejorset: 'MejorSet',
    uspa: 'USPA',
    fip: 'FIP',
    led: 'LED'
  };

  for (const [key, value] of Object.entries(rawPayload)) {
    if (key === '__allowSiteRename') continue;
    let actualKey = knownKeys.find(k => k.toLowerCase() === key.toLowerCase());

    if (!actualKey) {
      const keyParts = key.toLowerCase().split(/[_\s-]+/);
      actualKey = knownKeys.find(k => {
        const kLower = k.toLowerCase();
        return keyParts.every(part => part.length > 2 && kLower.includes(part));
      });
    }

    if (!actualKey) {
      console.warn('[Schema Normalizer] Dropping unknown field: "' + key + '"');
      continue;
    }

    if (
      (actualKey === 'Site Name' || actualKey === 'Site Record ID' || actualKey === 'ID') &&
      rawPayload.__allowSiteRename !== true
    ) {
      console.warn('[Schema Normalizer] Blocked ambient mutation of protected primary key "' + actualKey + '" (value="' + String(value).slice(0, 60) + '").');
      continue;
    }

    if (actualKey === 'A-Frames Retrieved') {
      if (typeof value === 'boolean') {
        normalized[actualKey] = value;
      } else {
        const vLower = String(value || '').trim().toLowerCase();
        normalized[actualKey] = (vLower === 'true' || vLower === 'yes' || vLower === '1' || vLower === 'checked');
      }
      continue;
    }

    if (actualKey === 'Lights') {
      const vStr = String(value ?? '').trim();
      if (/perimeter/i.test(vStr)) {
        normalized[actualKey] = 'Perimeter Lighting';
      } else if (/^(true|yes|1)$/i.test(vStr) || value === true) {
        normalized[actualKey] = 'Yes';
      } else if (/^(false|no|0|none)$/i.test(vStr) || value === false) {
        normalized[actualKey] = 'No';
      } else if (vStr) {
        normalized[actualKey] = vStr;
      }
      continue;
    }

    if (actualKey === 'Year Installed') {
      const yrMatch = String(value ?? '').match(/\b(20\d{2})\b/);
      if (yrMatch) {
        normalized[actualKey] = parseInt(yrMatch[1], 10);
      } else if (value !== null && value !== undefined && String(value).trim() !== '') {
        normalized[actualKey] = value;
      }
      continue;
    }

    if (typeof value === 'boolean') {
      normalized[actualKey] = value ? 'Yes' : 'No';
    } else if (typeof value === 'string' && (value.toLowerCase() === 'true' || value.toLowerCase() === 'false')) {
      normalized[actualKey] = value.toLowerCase() === 'true' ? 'Yes' : 'No';
    } else if (actualKey === 'Maintenance Subscribers') {
      normalized[actualKey] = String(value || '').trim();
    } else if (typeof value === 'string' && value.length < 50) {
      const trimmedVal = value.trim();
      if (exactAcronymMap[trimmedVal.toLowerCase()]) {
        normalized[actualKey] = exactAcronymMap[trimmedVal.toLowerCase()];
      } else {
        normalized[actualKey] = trimmedVal.replace(/\w\S*/g, (txt) => {
          const lowerWord = txt.toLowerCase();
          if (exactAcronymMap[lowerWord]) return exactAcronymMap[lowerWord];
          return txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase();
        });
      }
    } else {
      normalized[actualKey] = value;
    }
  }

  return normalized;
}

module.exports = {
  DEBOUNCE_DELAY_MS,
  getTorontoWaDateIso,
  sanitizeWaUtf8Text,
  normalizeE164Phone,
  formatSafeButtonTitle,
  postRawHttpsBuffer,
  rememberHeroImageBufferForUrl,
  uploadRemoteImageToMetaMediaId,
  resolveGuaranteedHeaderMediaId,
  resolveJoyCannonPartnerBrand,
  buildWarmJoyCannonCardText,
  mediaDebounceQueues,
  lastDroppedCoordinates,
  userActiveSiteMap,
  dailyEasterEggTracker,
  siteCumulativeGatesMap,
  siteJoyCannonChapterMap,
  resolveInstallationJoyCannonChapter,
  siteWorkerPinDaysMap,
  workerMaintenanceArrivalMap,
  workerWeeklyMaintHoursMap,
  lastInboundByPhone,
  recentOutboundByWamid,
  markOutboundWamidDeliveredOrRead,
  summarizeMessageForOpsTemplate,
  hydrateWindowStatesFromSupabase,
  recordInboundWindowOpen,
  markWindowOpen: recordInboundWindowOpen,
  recordInboundWindowActivity: recordInboundWindowOpen,
  getLastInboundTimestampMs,
  isWithin24hWindow,
  handleAsyncDeliveryFailureReplay,
  sendOpsAlertTemplate,
  sendMaintenanceReminderSmart,
  evaluateSupplierCrateBatch,
  uploadMediaToSupabaseVault,
  recordWorkerSitePinDay,
  persistWorkerBindingToSupabase,
  persistDurableWorkerBinding,
  clearDurableWorkerBinding,
  recoverDurableWorkerBinding,
  getSitePinDaysPlainObject,
  getWorkerWeeklyMaintHours,
  getUserBoundSiteId,
  updateSessionContext,
  discoverApprovedWabaTemplates,
  sendWhatsAppTemplateDetailed,
  dispatchPriorityTemplateCascade,
  sendWhatsAppReaction,
  sendWhatsAppMessage,
  sendWhatsAppImageDetailed,
  sendWhatsAppImage,
  sendWhatsAppButtons,
  sendWhatsAppTemplate,
  fanOutToSubscribers,
  isIndoorSite,
  isOperationalOrExecutiveSite,
  isOutdoorTurfAdhesiveWindowSite,
  computeMapei2kPuCureWhisper,
  buildReturnablesTrackerCard,
  executeReturnablesPickup,
  resolveCoordinates,
  haversineDistanceKm,
  buildMultiCourtPrompt,
  resolveCourtSelection,
  resolveParentVenueToRegistrySite,
  getHyperlocalWeather,
  evaluateWeatherTripwires,
  bindSiteContext,
  triageSpokenOrTextNLP,
  inspectBlindVisualGroundTruth,
  spliceKeyFrameFromVideo,
  evaluateCourtMediaBatch,
  dispatchMultimodalBillableVarianceIfDetected,
  processMediaBatch,
  handleInboundEmail,
  normalizeSitePayload
};
// === END OF WHATSAPP.JS CHUNK 4B OF 4 ===

