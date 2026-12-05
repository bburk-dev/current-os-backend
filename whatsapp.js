/**
 * TITAN OS V6.4.0 — ENTERPRISE WHATSAPP TRANSPORT, PERSISTENT 24H WINDOW ENGINE,
 *                   ASYNC 131047 AUTO-REPLAY & PHASE 1 SUPPLIER PIPELINE
 * Module: whatsapp.js (CHUNK 1 OF 3)
 * Purpose: Webhooks, 3.5s Burst Debouncing, Flash-First NLP Intent Routing,
 *          Supabase-Backed 24-Hour Customer Service Window State (whatsapp_window_state),
 *          Template-First Outbound Routing (court_status_update, maintenance_reminder,
 *          titan_ops_alert), Async Webhook Error 131047 Self-Healing Replay Queue,
 *          Node.js v26 Native HTTPS Binary Vault Transport (Content-Length deterministic),
 *          Phase 1 Supply Chain Vision & Audio Gate (Shop -> JFab Paint -> Site),
 *          Autonomous Spontaneous Maintenance Lifecycle, Voice-Aware Multi-Court Selection,
 *          Zero-UI Receipt Auto-Routing, Durable 3-Day Crew Pin Ledger,
 *          Adaptive 10-Min Pro->Flash Circuit Breaker, Indoor Weather Guard,
 *          Keyframe Splicer, and Thread-Aware Inbound Email Gatekeeper.
 */

const crypto = require('crypto');
const fs = require('fs');
const https = require('https');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}\\x24');
const TRAILING_SLASH_RX = new RegExp('/+\\x24');
const JSON_FENCE_START_RX = new RegExp('^```json\\s*', 'i');
const JSON_FENCE_END_RX = new RegExp('```\\s*\\x24', 'i');

function stripJsonCodeFences(raw) {
  return String(raw || '')
    .replace(JSON_FENCE_START_RX, '')
    .replace(JSON_FENCE_END_RX, '')
    .trim();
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

const INTL_TRUNK_ZERO_RX = new RegExp('^(44|33|49|31|32|41|43|46|48|351|353|358)0(\\d{7,11})\\x24');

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
// 1. IN-MEMORY DEBOUNCERS, 24H WINDOW STATE, REPLAY QUEUE & PIN LEDGERS
// ====================================================================
const mediaDebounceQueues = new Map();
const DEBOUNCE_DELAY_MS = 3500;
const lastDroppedCoordinates = new Map();
const userActiveSiteMap = new Map();
const dailyEasterEggTracker = new Map();
const resolvedTemplateShapeCache = new Map();
const siteCumulativeGatesMap = new Map();

const lastInboundByPhone = new Map();
const SAFE_24H_WINDOW_MS = 23 * 60 * 60 * 1000;
let windowStateHydrated = false;

const recentOutboundByWamid = new Map();
const RECENT_OUTBOUND_TTL_MS = 10 * 60 * 1000;

function pruneRecentOutboundWamids() {
  const now = Date.now();
  for (const [wamid, entry] of recentOutboundByWamid.entries()) {
    if (now - (entry.createdAtMs || 0) > RECENT_OUTBOUND_TTL_MS) {
      recentOutboundByWamid.delete(wamid);
    }
  }
}

function registerOutboundWamidForReplay(wamid, toPhone, title, details, allowReplay = true) {
  if (!wamid || !toPhone) return;
  pruneRecentOutboundWamids();
  recentOutboundByWamid.set(String(wamid).trim(), {
    to: normalizeE164Phone(toPhone),
    title: String(title || 'Operations Update').trim().slice(0, 140),
    details: String(details || '').replace(/[\r\n\t]+/g, ' | ').replace(/\s{2,}/g, ' ').trim().slice(0, 820),
    allowReplay: Boolean(allowReplay),
    replayed: false,
    createdAtMs: Date.now()
  });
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
      })
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[24h Window Persist] HTTP ' + res.status + ' on ' + tableName + ': ' + txt.slice(0, 120));
      return false;
    }
    return true;
  } catch (err) {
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
  fetchedAtMs: 0,
  templates: []
};
const WABA_TEMPLATE_CACHE_TTL_MS = 15 * 60 * 1000;

const siteWorkerPinDaysMap = new Map();
const workerMaintenanceArrivalMap = new Map();
const workerWeeklyMaintHoursMap = new Map();

function getIsoWeekKey(dateObj = new Date()) {
  const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return String(d.getUTCFullYear()) + '-W' + String(weekNo).padStart(2, '0');
}

async function persistWorkerBindingToSupabase(config, phone, siteId, workerId = null, pinDaysArr = []) {
  const cleanDigits = normalizeE164Phone(phone);
  if (cleanDigits && siteId) {
    userActiveSiteMap.set(cleanDigits, siteId);
    if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
      userActiveSiteMap.set(cleanDigits.slice(1), siteId);
    }
  }

  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !cleanDigits || !siteId) return false;

  const bindingTable = config.supabase.tableWorkerBindings || 'worker_site_bindings';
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
      })
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[Durable Binding] Supabase upsert HTTP ' + res.status + ' on ' + bindingTable + ': ' + txt.slice(0, 120));
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Durable Binding] Supabase write exception:', err.message);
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
      }
    });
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
  const today = isoDate || new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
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

// ====================================================================
// 2. OUTBOUND MESSAGING, TEMPLATE-FIRST ROUTER & 131047 AUTO-REPLAY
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

async function resolveWabaIdAutomatically(config) {
  const existing = cleanWabaId(config);
  if (existing) return existing;
  if (!config?.meta?.phoneNumberId || !config?.meta?.accessToken) return '';

  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');

  try {
    const debugUrl = graphBase + '/debug_token?input_token=' + encodeURIComponent(config.meta.accessToken) + '&access_token=' + encodeURIComponent(config.meta.accessToken);
    const dbgRes = await fetchWithExponentialBackoff(debugUrl, {}, 0, 8000);
    if (dbgRes && dbgRes.ok) {
      const dbgData = await dbgRes.json().catch(() => ({}));
      const scopes = Array.isArray(dbgData?.data?.granular_scopes) ? dbgData.data.granular_scopes : [];
      const wabaScope = scopes.find(s =>
        (s.scope === 'whatsapp_business_management' || s.scope === 'whatsapp_business_messaging') &&
        Array.isArray(s.target_ids) &&
        s.target_ids.length > 0
      );
      if (wabaScope?.target_ids?.[0]) {
        wabaTemplateSchemaCache.discoveredWabaId = String(wabaScope.target_ids[0]).trim();
        console.log('[WABA Auto-Discovery] Resolved WABA ID ' + wabaTemplateSchemaCache.discoveredWabaId + ' via token granular_scopes.');
        return wabaTemplateSchemaCache.discoveredWabaId;
      }
    }
  } catch (err) {
    console.warn('[WABA Auto-Discovery] debug_token lookup skipped:', err.message);
  }

  return '';
}

async function discoverApprovedWabaTemplates(config, force = false) {
  const now = Date.now();
  if (!force && wabaTemplateSchemaCache.templates.length > 0 && (now - wabaTemplateSchemaCache.fetchedAtMs < WABA_TEMPLATE_CACHE_TTL_MS)) {
    return wabaTemplateSchemaCache.templates;
  }

  const wabaId = await resolveWabaIdAutomatically(config);
  if (!wabaId || !config?.meta?.accessToken) return wabaTemplateSchemaCache.templates;

  try {
    const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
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

    if (approved.length > 0) {
      wabaTemplateSchemaCache.templates = approved;
      wabaTemplateSchemaCache.fetchedAtMs = now;
      const summaryLog = approved.map(t => {
        const hdrTag = t.hasImageHeader ? '+imgHdr' : (t.hasTextHeader ? '+txtHdr(' + t.textHeaderParamCount + ')' : '+noHdr');
        return t.name + '[' + t.language + '|' + t.category + '|' + t.parameterFormat + '|' + t.bodyParamCount + 'p' + hdrTag + ']';
      }).join(', ');
      console.log('[WABA Template Discovery] Cached ' + approved.length + ' APPROVED template(s): ' + summaryLog);
    }
  } catch (err) {
    console.warn('[WABA Template Discovery] Lookup skipped:', err.message);
  }

  return wabaTemplateSchemaCache.templates;
}

function sanitizeMetaTemplateParamText(val, fallback = 'Bounce Padel') {
  const cleaned = String(val || fallback)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 900);
  return cleaned || fallback;
}

function buildDynamicBodyParameters(paramCount, variablesObj, namedParams = []) {
  if (Array.isArray(variablesObj?.explicitParams) && variablesObj.explicitParams.length > 0 && (!Array.isArray(namedParams) || namedParams.length === 0)) {
    const cleanExplicit = variablesObj.explicitParams.map(v => sanitizeMetaTemplateParamText(v, 'Bounce Padel'));
    if (paramCount <= 0) return [];
    if (cleanExplicit.length === paramCount) {
      return cleanExplicit.map(t => ({ type: 'text', text: t }));
    }
    if (cleanExplicit.length > paramCount) {
      const head = cleanExplicit.slice(0, paramCount - 1);
      const tailJoined = sanitizeMetaTemplateParamText(cleanExplicit.slice(paramCount - 1).join(' - '), 'Bounce Padel');
      return [...head, tailJoined].map(t => ({ type: 'text', text: t }));
    }
    const padded = [...cleanExplicit];
    while (padded.length < paramCount) padded.push('Bounce Padel');
    return padded.map(t => ({ type: 'text', text: t }));
  }

  const proj = sanitizeMetaTemplateParamText(variablesObj?.projectName, 'Bounce Padel Court');
  const mile = sanitizeMetaTemplateParamText(variablesObj?.milestoneTitle, 'Court Update');
  const prog = sanitizeMetaTemplateParamText(variablesObj?.progressStr, 'Ready for Play');
  const summ = sanitizeMetaTemplateParamText(variablesObj?.summary, 'Scheduled court maintenance is complete and ready for play.');

  if (Array.isArray(namedParams) && namedParams.length > 0) {
    return namedParams.map((pName, idx) => {
      const lower = String(pName || '').toLowerCase();
      let textVal = summ;
      if (/project|site|court|club|venue|location|name/.test(lower)) textVal = proj;
      else if (/milestone|stage|gate|phase|task|status|date|sched/.test(lower) && idx <= 1) textVal = mile;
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
    return [{ type: 'text', text: (proj + ' - ' + mile + ': ' + summ).slice(0, 900) }];
  }
  if (paramCount === 2) {
    const firstParam = (mile && mile !== 'Court Update' && proj === 'Bounce Padel')
      ? mile
      : (mile && mile !== 'Court Update' ? proj + ' - ' + mile : proj);
    return [
      { type: 'text', text: firstParam.slice(0, 900) },
      { type: 'text', text: summ }
    ];
  }
  if (paramCount === 3) {
    const secondParam = (prog && prog !== 'Ready for Play' ? mile + ' - ' + prog : mile).trim().slice(0, 900);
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

function getClientTemplateCascadeOrder(config, discoveredTemplates = [], allowHelloWorldWake = false) {
  const configuredPrimary = String(
    config?.meta?.clientTemplateName ||
    process.env.WA_CLIENT_TEMPLATE_NAME ||
    'court_status_update'
  ).trim();

  const internalOnlySet = new Set(['hello_world', 'titan_ops_alert', 'maintenance_reminder']);

  const utilityClientDiscovered = discoveredTemplates
    .filter(dt => dt.category === 'UTILITY' && !internalOnlySet.has(dt.name))
    .map(dt => dt.name);

  const preferredNames = [
    configuredPrimary,
    'court_status_update',
    ...utilityClientDiscovered,
    'court_update',
    'joy_cannon_update',
    'maintenance_update',
    'site_status_update'
  ].filter(Boolean);

  for (const dt of discoveredTemplates) {
    if (dt.name === 'hello_world') continue;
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

const DIVIDER_LINE_RX = new RegExp('^[─━\\-=\\s]+\\x24');

function summarizeMessageForOpsTemplate(rawMessageBody, defaultTitle = 'Operations Update') {
  const lines = String(rawMessageBody || '')
    .split(/\r?\n/)
    .map(l => l.replace(/[*_~`]+/g, '').replace(DIVIDER_LINE_RX, '').trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { title: defaultTitle, details: 'Please review the latest Bounce Padel update.' };
  }

  const title = lines[0]
    .replace(/^TITAN\s*OS\s*\|\s*/i, '')
    .replace(/^BOUNCE\s*PADEL\s*\|\s*/i, '')
    .trim()
    .slice(0, 120) || defaultTitle;

  const remaining = lines.slice(1).join(' | ').replace(/\s{2,}/g, ' ').trim();
  const details = (remaining || title).slice(0, 820);

  return { title, details };
}
/**
 * TITAN OS V6.4.0 — ENTERPRISE WHATSAPP TRANSPORT, PERSISTENT 24H WINDOW ENGINE,
 *                   ASYNC 131047 AUTO-REPLAY & PHASE 1 SUPPLIER PIPELINE
 * Module: whatsapp.js (CHUNK 1 OF 3)
 * Purpose: Webhooks, 3.5s Burst Debouncing, Flash-First NLP Intent Routing,
 *          Supabase-Backed 24-Hour Customer Service Window State (whatsapp_window_state),
 *          Template-First Outbound Routing (court_status_update, maintenance_reminder,
 *          titan_ops_alert), Async Webhook Error 131047 Self-Healing Replay Queue,
 *          Node.js v26 Native HTTPS Binary Vault Transport (Content-Length deterministic),
 *          Phase 1 Supply Chain Vision & Audio Gate (Shop -> JFab Paint -> Site),
 *          Autonomous Spontaneous Maintenance Lifecycle, Voice-Aware Multi-Court Selection,
 *          Zero-UI Receipt Auto-Routing, Durable 3-Day Crew Pin Ledger,
 *          Adaptive 10-Min Pro->Flash Circuit Breaker, Indoor Weather Guard,
 *          Keyframe Splicer, and Thread-Aware Inbound Email Gatekeeper.
 */

const crypto = require('crypto');
const fs = require('fs');
const https = require('https');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}\\x24');
const TRAILING_SLASH_RX = new RegExp('/+\\x24');
const JSON_FENCE_START_RX = new RegExp('^```json\\s*', 'i');
const JSON_FENCE_END_RX = new RegExp('```\\s*\\x24', 'i');

function stripJsonCodeFences(raw) {
  return String(raw || '')
    .replace(JSON_FENCE_START_RX, '')
    .replace(JSON_FENCE_END_RX, '')
    .trim();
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

const INTL_TRUNK_ZERO_RX = new RegExp('^(44|33|49|31|32|41|43|46|48|351|353|358)0(\\d{7,11})\\x24');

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
// 1. IN-MEMORY DEBOUNCERS, 24H WINDOW STATE, REPLAY QUEUE & PIN LEDGERS
// ====================================================================
const mediaDebounceQueues = new Map();
const DEBOUNCE_DELAY_MS = 3500;
const lastDroppedCoordinates = new Map();
const userActiveSiteMap = new Map();
const dailyEasterEggTracker = new Map();
const resolvedTemplateShapeCache = new Map();
const siteCumulativeGatesMap = new Map();

const lastInboundByPhone = new Map();
const SAFE_24H_WINDOW_MS = 23 * 60 * 60 * 1000;
let windowStateHydrated = false;

const recentOutboundByWamid = new Map();
const RECENT_OUTBOUND_TTL_MS = 10 * 60 * 1000;

function pruneRecentOutboundWamids() {
  const now = Date.now();
  for (const [wamid, entry] of recentOutboundByWamid.entries()) {
    if (now - (entry.createdAtMs || 0) > RECENT_OUTBOUND_TTL_MS) {
      recentOutboundByWamid.delete(wamid);
    }
  }
}

function registerOutboundWamidForReplay(wamid, toPhone, title, details, allowReplay = true) {
  if (!wamid || !toPhone) return;
  pruneRecentOutboundWamids();
  recentOutboundByWamid.set(String(wamid).trim(), {
    to: normalizeE164Phone(toPhone),
    title: String(title || 'Operations Update').trim().slice(0, 140),
    details: String(details || '').replace(/[\r\n\t]+/g, ' | ').replace(/\s{2,}/g, ' ').trim().slice(0, 820),
    allowReplay: Boolean(allowReplay),
    replayed: false,
    createdAtMs: Date.now()
  });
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
      })
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[24h Window Persist] HTTP ' + res.status + ' on ' + tableName + ': ' + txt.slice(0, 120));
      return false;
    }
    return true;
  } catch (err) {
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
  fetchedAtMs: 0,
  templates: []
};
const WABA_TEMPLATE_CACHE_TTL_MS = 15 * 60 * 1000;

const siteWorkerPinDaysMap = new Map();
const workerMaintenanceArrivalMap = new Map();
const workerWeeklyMaintHoursMap = new Map();

function getIsoWeekKey(dateObj = new Date()) {
  const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return String(d.getUTCFullYear()) + '-W' + String(weekNo).padStart(2, '0');
}

async function persistWorkerBindingToSupabase(config, phone, siteId, workerId = null, pinDaysArr = []) {
  const cleanDigits = normalizeE164Phone(phone);
  if (cleanDigits && siteId) {
    userActiveSiteMap.set(cleanDigits, siteId);
    if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
      userActiveSiteMap.set(cleanDigits.slice(1), siteId);
    }
  }

  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !cleanDigits || !siteId) return false;

  const bindingTable = config.supabase.tableWorkerBindings || 'worker_site_bindings';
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
      })
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn('[Durable Binding] Supabase upsert HTTP ' + res.status + ' on ' + bindingTable + ': ' + txt.slice(0, 120));
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Durable Binding] Supabase write exception:', err.message);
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
      }
    });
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
  const today = isoDate || new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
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

// ====================================================================
// 2. OUTBOUND MESSAGING, TEMPLATE-FIRST ROUTER & 131047 AUTO-REPLAY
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

async function resolveWabaIdAutomatically(config) {
  const existing = cleanWabaId(config);
  if (existing) return existing;
  if (!config?.meta?.phoneNumberId || !config?.meta?.accessToken) return '';

  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');

  try {
    const debugUrl = graphBase + '/debug_token?input_token=' + encodeURIComponent(config.meta.accessToken) + '&access_token=' + encodeURIComponent(config.meta.accessToken);
    const dbgRes = await fetchWithExponentialBackoff(debugUrl, {}, 0, 8000);
    if (dbgRes && dbgRes.ok) {
      const dbgData = await dbgRes.json().catch(() => ({}));
      const scopes = Array.isArray(dbgData?.data?.granular_scopes) ? dbgData.data.granular_scopes : [];
      const wabaScope = scopes.find(s =>
        (s.scope === 'whatsapp_business_management' || s.scope === 'whatsapp_business_messaging') &&
        Array.isArray(s.target_ids) &&
        s.target_ids.length > 0
      );
      if (wabaScope?.target_ids?.[0]) {
        wabaTemplateSchemaCache.discoveredWabaId = String(wabaScope.target_ids[0]).trim();
        console.log('[WABA Auto-Discovery] Resolved WABA ID ' + wabaTemplateSchemaCache.discoveredWabaId + ' via token granular_scopes.');
        return wabaTemplateSchemaCache.discoveredWabaId;
      }
    }
  } catch (err) {
    console.warn('[WABA Auto-Discovery] debug_token lookup skipped:', err.message);
  }

  return '';
}

async function discoverApprovedWabaTemplates(config, force = false) {
  const now = Date.now();
  if (!force && wabaTemplateSchemaCache.templates.length > 0 && (now - wabaTemplateSchemaCache.fetchedAtMs < WABA_TEMPLATE_CACHE_TTL_MS)) {
    return wabaTemplateSchemaCache.templates;
  }

  const wabaId = await resolveWabaIdAutomatically(config);
  if (!wabaId || !config?.meta?.accessToken) return wabaTemplateSchemaCache.templates;

  try {
    const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(TRAILING_SLASH_RX, '');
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

    if (approved.length > 0) {
      wabaTemplateSchemaCache.templates = approved;
      wabaTemplateSchemaCache.fetchedAtMs = now;
      const summaryLog = approved.map(t => {
        const hdrTag = t.hasImageHeader ? '+imgHdr' : (t.hasTextHeader ? '+txtHdr(' + t.textHeaderParamCount + ')' : '+noHdr');
        return t.name + '[' + t.language + '|' + t.category + '|' + t.parameterFormat + '|' + t.bodyParamCount + 'p' + hdrTag + ']';
      }).join(', ');
      console.log('[WABA Template Discovery] Cached ' + approved.length + ' APPROVED template(s): ' + summaryLog);
    }
  } catch (err) {
    console.warn('[WABA Template Discovery] Lookup skipped:', err.message);
  }

  return wabaTemplateSchemaCache.templates;
}

function sanitizeMetaTemplateParamText(val, fallback = 'Bounce Padel') {
  const cleaned = String(val || fallback)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 900);
  return cleaned || fallback;
}

function buildDynamicBodyParameters(paramCount, variablesObj, namedParams = []) {
  if (Array.isArray(variablesObj?.explicitParams) && variablesObj.explicitParams.length > 0 && (!Array.isArray(namedParams) || namedParams.length === 0)) {
    const cleanExplicit = variablesObj.explicitParams.map(v => sanitizeMetaTemplateParamText(v, 'Bounce Padel'));
    if (paramCount <= 0) return [];
    if (cleanExplicit.length === paramCount) {
      return cleanExplicit.map(t => ({ type: 'text', text: t }));
    }
    if (cleanExplicit.length > paramCount) {
      const head = cleanExplicit.slice(0, paramCount - 1);
      const tailJoined = sanitizeMetaTemplateParamText(cleanExplicit.slice(paramCount - 1).join(' - '), 'Bounce Padel');
      return [...head, tailJoined].map(t => ({ type: 'text', text: t }));
    }
    const padded = [...cleanExplicit];
    while (padded.length < paramCount) padded.push('Bounce Padel');
    return padded.map(t => ({ type: 'text', text: t }));
  }

  const proj = sanitizeMetaTemplateParamText(variablesObj?.projectName, 'Bounce Padel Court');
  const mile = sanitizeMetaTemplateParamText(variablesObj?.milestoneTitle, 'Court Update');
  const prog = sanitizeMetaTemplateParamText(variablesObj?.progressStr, 'Ready for Play');
  const summ = sanitizeMetaTemplateParamText(variablesObj?.summary, 'Scheduled court maintenance is complete and ready for play.');

  if (Array.isArray(namedParams) && namedParams.length > 0) {
    return namedParams.map((pName, idx) => {
      const lower = String(pName || '').toLowerCase();
      let textVal = summ;
      if (/project|site|court|club|venue|location|name/.test(lower)) textVal = proj;
      else if (/milestone|stage|gate|phase|task|status|date|sched/.test(lower) && idx <= 1) textVal = mile;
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
    return [{ type: 'text', text: (proj + ' - ' + mile + ': ' + summ).slice(0, 900) }];
  }
  if (paramCount === 2) {
    const firstParam = (mile && mile !== 'Court Update' && proj === 'Bounce Padel')
      ? mile
      : (mile && mile !== 'Court Update' ? proj + ' - ' + mile : proj);
    return [
      { type: 'text', text: firstParam.slice(0, 900) },
      { type: 'text', text: summ }
    ];
  }
  if (paramCount === 3) {
    const secondParam = (prog && prog !== 'Ready for Play' ? mile + ' - ' + prog : mile).trim().slice(0, 900);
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

function getClientTemplateCascadeOrder(config, discoveredTemplates = [], allowHelloWorldWake = false) {
  const configuredPrimary = String(
    config?.meta?.clientTemplateName ||
    process.env.WA_CLIENT_TEMPLATE_NAME ||
    'court_status_update'
  ).trim();

  const internalOnlySet = new Set(['hello_world', 'titan_ops_alert', 'maintenance_reminder']);

  const utilityClientDiscovered = discoveredTemplates
    .filter(dt => dt.category === 'UTILITY' && !internalOnlySet.has(dt.name))
    .map(dt => dt.name);

  const preferredNames = [
    configuredPrimary,
    'court_status_update',
    ...utilityClientDiscovered,
    'court_update',
    'joy_cannon_update',
    'maintenance_update',
    'site_status_update'
  ].filter(Boolean);

  for (const dt of discoveredTemplates) {
    if (dt.name === 'hello_world') continue;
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

const DIVIDER_LINE_RX = new RegExp('^[─━\\-=\\s]+\\x24');

function summarizeMessageForOpsTemplate(rawMessageBody, defaultTitle = 'Operations Update') {
  const lines = String(rawMessageBody || '')
    .split(/\r?\n/)
    .map(l => l.replace(/[*_~`]+/g, '').replace(DIVIDER_LINE_RX, '').trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { title: defaultTitle, details: 'Please review the latest Bounce Padel update.' };
  }

  const title = lines[0]
    .replace(/^TITAN\s*OS\s*\|\s*/i, '')
    .replace(/^BOUNCE\s*PADEL\s*\|\s*/i, '')
    .trim()
    .slice(0, 120) || defaultTitle;

  const remaining = lines.slice(1).join(' | ').replace(/\s{2,}/g, ' ').trim();
  const details = (remaining || title).slice(0, 820);

  return { title, details };
}
// ====================================================================
// 6. BLIND VISUAL FORENSICS, SUPPLIER CRATE GATE & JOY CANNON PIPELINE
// ====================================================================

const INDUSTRIAL_10_GATE_PROMPT = [
  'You are the Lead Forensic Construction Auditor for Bounce Padel.',
  'Evaluate the attached field photos/videos against the 10-Gate Padel Court Installation Standard. Note that naming conventions use descriptive milestone titles rather than simple numeric completion tags to ensure absolute clarity for non-technical stakeholders.',
  '',
  'Gate 0: Pre-Flight Delivery Audit & Material Inspection (Inspect offloaded freight. Verify steel bundles, wire mesh panels, 12mm tempered glass panes, turf rolls, silicone, center posts, and nets. Flag offloading damage, forklift cuts to turf, or cracked/chipped glass immediately as critical blockers).',
  'Gate 1: Concrete Foundation & Sub-base Preparation (Includes bare cement foundations, indoor warehouse floors, or pre-existing sport courts. Flag large structural cracks, uneven curing, or pooling water as blockers).',
  'Gate 2: Perimeter Steel Frame Erection & Anchoring (Super panoramic frames lack corner posts. Credit this gate if bottom steel is complete and top steel is connected. Temporary 4x4 wooden supports holding the top steel validate this stage prior to glass).',
  'Gate 3: Lower Perimeter Wire Mesh Installation (Credit when lower wire mesh panels, including integrated lower mesh entrance gates, are installed and straight).',
  'Gate 4: Upper Perimeter Structural Wire Mesh Installation (Credit when upper wire mesh extension panels are installed, secured, and aligned).',
  'Gate 5: 12mm Tempered Glass Panel Seating & Clamping (Verify glass panels are erected and connection brackets/bolts sit flush. Flag missing bolts or cracked/unsecured glass as critical blockers).',
  'Gate 6: Non-Gating Structural Silicone Application (Verify structural silicone sealant along glass joints).',
  'Gate 7: Artificial Turf Unrolling, Seaming & Adhesion (Turf arrives in 3 pre-lined rolls. Verify turf is laid, cut cleanly around the perimeter, and seams are joined).',
  'Gate 8: Silica Sand Infill Application & Grooming (PRACTICAL FIELD TOLERANCE: Credit Gate 8 when silica sand infill is applied across the turf. Minor uneven sand swirls or light surface sand still settling into the fibers are normal on a newly sanded court—note them gently as follow-up grooming notes if noticeable, NOT as structural blockers).',
  'Gate 9: Center Net Posts & Tensioned Net Assembly (Verify two center posts and tensioned net strung across the center).',
  'Gate 10: Worksite Stewardship & Ready-for-Play Handover (Credit Gate 10 and set "cleanliness_passed": true when the court structure, glass, turf, and net are complete and the playing surface itself is clear of large ladders, heavy carts, or hazardous debris—even if minor perimeter staging or light sand-brushing swirls remain outside/around the apron. Set "cleanliness_passed": false ONLY if active ladders, heavy tools, open glue buckets, or large debris remain directly on the playing surface blocking play).',
  '',
  'CRITICAL RULES:',
  '1. ADDITIVE INGESTION: Credit every gate clearly supported by visual evidence. Never punish missing angles or normal active-build staging during Gates 0-7.',
  '2. VISUAL TRUTH OVERRIDES AUDIO FOR GATES & CLEANLINESS: Rely strictly on visual pixel evidence for gate completion and cleanliness. However, if the speaker in a video explicitly states the court/site name they are standing at (e.g., "T10 Court 3"), extract that exact spoken court name into "spoken_site_name" so the router can verify site binding.',
  '3. NO HALLUCINATION: Only output integers 0 through 10. Never credit Gate 7, 8, 9, or 10 if bare concrete/subfloor is visible inside the court cage.',
  '4. CLIENT HERO KEYFRAME SELECTION: If a video is attached, identify "best_frame_timestamp_sec" (integer seconds) representing the widest, sharpest, most level view of the court suitable for a client milestone photo.',
  '5. Return STRICTLY JSON:',
  '{',
  '  "highest_gate": number (0 to 10),',
  '  "verified_gates": [number] (ONLY integers between 0 and 10 actually visible),',
  '  "cleanliness_passed": boolean,',
  '  "spoken_site_name": "string or null (ONLY if speaker/audio explicitly names a specific court/site such as T10 Court 3, else null)",',
  '  "is_turf_replacement_only": boolean (true ONLY if speaker/context indicates turf replacement on an already-built existing court),',
  '  "best_frame_timestamp_sec": number (seconds into video for best wide still photo, default 2),',
  '  "blockers_detected": ["string (genuine defects, hazards, or follow-up touch-ups)"],',
  '  "field_observations": "string (concise material/hardware/friction notes for Dark Matter log)",',
  '  "summary": "string (concise, encouraging 2-sentence field summary describing the milestone achieved in target language)"',
  '}'
].join('\n');

const MAINTENANCE_TRIAGE_PROMPT = [
  'You are the Lead Maintenance Inspector for Bounce Padel.',
  'Inspect the attached court photos/videos and spoken narration for active maintenance work, ball fluff/debris cleanup, silica sand top-up/re-distribution, auto-broom turf grooming, seam conditioning, glass/mesh/net/lighting attention, or court readiness.',
  '',
  'CRITICAL RULES:',
  '1. SPOKEN/CAPTIONS SITE & PRE-WORK INTENT: If the speaker in a video explicitly states the court/site name they are working on (e.g., "Fairgrounds Leaside Indoor" or "T10 Court 3"), extract that exact spoken court name into "spoken_site_name". If the speaker states they are ABOUT to clean/sand/brush/maintain or if loose ball fluff/debris/equipment is visible before finishing, set "cleanliness_passed": false ("Maintenance in Progress").',
  '2. NOMENCLATURE: Always use "maintenance" (never use the word "repair") in your summary and observations.',
  '3. PRACTICAL MAINTENANCE COMPLETION: Once the turf is cleared of ball fluff/debris, sanded/brushed cleanly, and the playing surface is clear and ready for play—even if minor fresh sand swirls are still settling into the turf—set "cleanliness_passed": true ("Maintenance Complete").',
  '4. CLIENT HERO KEYFRAME SELECTION: Identify "best_frame_timestamp_sec" (integer seconds) representing the clearest, widest, most level view of the groomed court.',
  '',
  'Return STRICTLY JSON:',
  '{',
  '  "highest_gate": 10,',
  '  "verified_gates": [10],',
  '  "cleanliness_passed": boolean,',
  '  "spoken_site_name": "string or null (ONLY if speaker/audio explicitly names a specific court/site such as T10 Court 3, else null)",',
  '  "is_turf_replacement_only": boolean,',
  '  "best_frame_timestamp_sec": number (seconds into video for best wide still photo, default 2),',
  '  "blockers_detected": ["string (concise items still in progress or pending before play)"],',
  '  "field_observations": "string (concise asset health and maintenance notes)",',
  '  "summary": "string (concise, professional 2-sentence maintenance update in target language using maintenance rather than repair)"',
  '}'
].join('\n');

const SUPPLIER_CRATE_GATE_PROMPT = [
  'You are the Supply Chain Quality Auditor for Bounce Padel inspecting a painted padel court steel crate or loaded steel transport trailer (Shop -> JFab Paint -> Site).',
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
  '  "kit_or_site_label": "string (any Kit ID, cardboard tag text, or site name spoken or visible, else Unspecified Kit)",',
  '  "paint_color": "string (e.g., Black, White, Blue, Raw/Unpainted, or Unspecified)",',
  '  "visible_assemblies": ["string (e.g., HSS Structural Columns, Welded Wire Mesh Frames, Light Post Extensions, Steel Crate)"],',
  '  "spoken_transcript": "string (exact English summary of what the speaker said in the video, or No spoken audio)",',
  '  "missing_or_pending_items": ["string (ONLY items explicitly mentioned as missing/waiting on Cambridge galvanizing by speaker, or major assembly group clearly absent)"],',
  '  "ready_for_site_pickup": boolean (true if painted/crated with no spoken missing-part caveats; false if raw steel en route or speaker notes missing parts),',
  '  "best_frame_timestamp_sec": number (default 2),',
  '  "summary": "string (concise 2-sentence executive summary for Rob and Ranjeet)"',
  '}'
].join('\n');

function extractPersistedCanonicalGates(site, currentSweepCanonical = []) {
  const recovered = new Set();
  if (!site) return recovered;

  const f = site.fields || {};
  const hasLights = String(f['Lights'] || '').trim().toLowerCase() === 'yes';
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
    { kw: 'side mesh and upper mesh up', gate: 3 },
    { kw: 'glass installed', gate: 4 },
    { kw: 'silicone applied', gate: 5 },
    { kw: 'lighting up', gate: 6 },
    { kw: 'turf installed and sand is in', gate: 7 },
    { kw: 'net posts and net are up', gate: 8 },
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

async function translateSummaryToEnglishForClient(config, text, workerLang = 'English') {
  const raw = String(text || '').trim();
  if (!raw || !config?.gemini?.apiKey) return raw;

  const langNorm = String(workerLang || 'english').trim().toLowerCase();
  const hasNonAsciiScript = /[^\x00-\x7F]/.test(raw);
  const looksNonEnglish =
    (langNorm && !langNorm.startsWith('en')) ||
    hasNonAsciiScript ||
    /\b(el|la|los|las|está|están|pista|jaula|vidrio|luces|progreso|trabajo|instalación|completado|pendiente|cancha|malla|césped|habari|sawa|kazi|uwanja|vioo|chuma)\b/i.test(raw);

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
        const translated = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        if (translated) return translated;
      }
    } catch (err) {
      console.warn('[Joy Cannon Translator] ' + candidate.label + ' warning:', err.message);
    }
  }
  return raw;
}

async function uploadMediaToSupabaseVault(config, item) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !item?.buffer) return null;
  try {
    const now = new Date();
    const yyyy = String(now.getUTCFullYear());
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const ext = item.mimeType.includes('video') ? 'mp4' : (item.mimeType.includes('png') ? 'png' : 'jpg');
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
            'Content-Type': item.mimeType || 'application/octet-stream'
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
    return signData?.signedURL ? config.supabase.url + '/storage/v1' + signData.signedURL : null;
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

async function spliceKeyFrameFromVideo(config, videoItem, preferredTimestampSec = 2.0) {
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
    });

    if (signedJpgUrl) {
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
  const contentParts = [
    {
      text: 'Supplier / Transport Context: Evaluate this loaded steel trailer or painted padel court steel crate. Captions provided: "' + (captionsText || 'None') + '".'
    }
  ];

  if (Array.isArray(oracleFileURIs) && oracleFileURIs.length > 0) {
    const relevantDocs = oracleFileURIs.filter(d =>
      d?.uri && /bom|standard|steel|court|engineering/i.test(String(d.name || d.title || 'standard'))
    ).slice(0, 2);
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
  if (!mediaPart) return { is_padel_court: true, is_receipt: false, is_supplier_crate: false, detected_scene: 'Bypassed on missing media part' };

  const sysText = [
    'Classify the physical image/video.',
    '1. If this is a paper or digital financial purchase receipt, vendor invoice slip, gas pump receipt, or restaurant/hardware store receipt, set "is_receipt": true, "is_padel_court": false, "is_supplier_crate": false.',
    '2. If this shows stacked/bundled structural steel HSS tubing, wire mesh frames, painted court steel in an open steel shipping crate at a paint/fabrication shop, or raw/painted court steel loaded on a flatbed transport trailer/truck, set "is_supplier_crate": true, "is_padel_court": true, "is_receipt": false.',
    '3. If this is a padel court, bare concrete foundation slab, indoor warehouse slab, earthworks, or pre-existing sport court being prepped for construction or maintenance, set "is_padel_court": true, "is_receipt": false, "is_supplier_crate": false.',
    '4. Otherwise (close-up single bolt, selfie, unrelated object), set all booleans false.',
    'Output strictly JSON: {"is_padel_court": boolean, "is_receipt": boolean, "is_supplier_crate": boolean, "detected_scene": string}'
  ].join('\n');

  const payload = {
    system_instruction: { parts: [{ text: sysText }] },
    contents: [
      {
        parts: [
          mediaPart,
          { text: 'Examine the visual frames. Is this a receipt, a steel crate / trailer load of court steel, or an active padel court / slab?' }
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
    if (!res || !res.ok) return { is_padel_court: true, is_receipt: false, is_supplier_crate: false, detected_scene: 'Bypassed on API error' };

    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const visualTruth = JSON.parse(stripJsonCodeFences(raw));

    if (visualTruth.is_receipt === true) {
      return { is_padel_court: false, is_receipt: true, is_supplier_crate: false, detected_scene: visualTruth.detected_scene || 'Expense Receipt' };
    }

    if (visualTruth.is_padel_court === false && visualTruth.is_supplier_crate !== true) {
      console.log('[Vision Bypass] Partial/Macro photo detected (' + visualTruth.detected_scene + '). Logging to dark matter instead of blocking.');

      const bypassNotes = '[PARTIAL SWEEP LOGGED]: \nDetected Scene: ' + (visualTruth.detected_scene || 'Unknown Hardware / Macro Shot') + '\nCaption: ' + (batchText || 'No caption provided.');

      if (targetedSiteOverride || site) {
        await airtableWriteWithAutoDrop('Sites', {
          'Last Note': bypassNotes,
          'Last Intent': 'PARTIAL_MEDIA_LOG'
        }, (targetedSiteOverride || site).id);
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
    return { is_padel_court: true, is_receipt: false, is_supplier_crate: false, detected_scene: 'Bypassed on parse error' };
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
      const res = await fetchWithExponentialBackoff(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 0, candidate.timeoutMs);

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

  return { highest_gate: 0, verified_gates: [], cleanliness_passed: true, blockers_detected: [], summary: 'API evaluation failed.' };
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
  const needle = String(hintText).trim().toLowerCase().replace(/[.,!?]/g, ' ').replace(/\s+/g, ' ').trim();
  if (needle.length < 3) return null;

  try {
    const sites = (await config.getCachedSites()) || [];
    const validSites = sites.filter(s => s && !isOperationalOrExecutiveSite(s));

    const exact = validSites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase().replace(/\s+/g, ' ') === needle);
    if (exact) return exact;

    const sortedByLen = [...validSites].sort((a, b) =>
      String(b.fields?.['Site Name'] || '').length - String(a.fields?.['Site Name'] || '').length
    );
    for (const s of sortedByLen) {
      const sName = String(s.fields?.['Site Name'] || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (sName.length >= 4 && needle.includes(sName)) {
        return s;
      }
    }
  } catch (err) {
    console.warn('[Explicit Site Resolver Warning]:', err.message);
  }
  return null;
}

async function processMediaBatch(config, currentBatch, airtableWriteWithAutoDrop, oracleFileURIs) {
  let { items, site, worker, dispatchTarget, callerIdentity } = currentBatch;
  const workerName = worker?.fields?.['Full Name'] || callerIdentity?.name || 'Field Tech';
  const workerLang = worker?.fields?.['Language'] || callerIdentity?.language || 'English';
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
              { ...(callerIdentity || {}), name: workerName, workerRecord: worker },
              airtableWriteWithAutoDrop,
              wrappedButtons
            );
            return;
          }
        } catch (recErr) {
          console.error('[Zero-UI Receipt Router Error]:', recErr.message);
        }
      }

      if (typeof config.routeSupplierMediaIfApplicable === 'function') {
        const handledBySupplierPipeline = await config.routeSupplierMediaIfApplicable({
          currentBatch,
          coldGroundTruth,
          combinedCaptions,
          oracleFileURIs,
          uploadMediaToSupabaseVault: (item) => uploadMediaToSupabaseVault(config, item),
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
        if (callerIdentity?.phone) {
          persistWorkerBindingToSupabase(config, callerIdentity.phone, site.id, worker?.id || null).catch(() => {});
        }
      }
    }

    if (!site && callerIdentity?.phone) {
      const recoveredId = await recoverDurableWorkerBinding(config, callerIdentity.phone);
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

    let siteName = String(site.fields['Site Name'] || 'Active Court').trim();
    let workflowMode = site.fields['Workflow Mode'] || 'INSTALLATION';
    let siteStatus = site.fields['Site Status'] || 'ACTIVE';
    let hasLights = site.fields['Lights'] || site.fields['Light'] || 'Unknown';
    let manufacturer = site.fields['Manufacturer'] || 'Bounce Padel';
    let modelType = site.fields['Model Type'] || 'Standard';

    const uploadPromises = items.map(async (item) => {
      const signedUrl = await uploadMediaToSupabaseVault(config, item);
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

    if (audit && audit.spoken_site_name) {
      const spokenMatchedSite = await resolveExplicitlyNamedSite(config, audit.spoken_site_name);
      if (spokenMatchedSite && spokenMatchedSite.id !== site.id) {
        console.log('[Spoken Site Auto-Heal] Video audio named "' + spokenMatchedSite.fields['Site Name'] + '" vs stale bound "' + siteName + '". Re-binding session!');
        site = spokenMatchedSite;
        siteName = String(site.fields['Site Name'] || 'Active Court').trim();
        workflowMode = site.fields['Workflow Mode'] || 'INSTALLATION';
        siteStatus = site.fields['Site Status'] || 'ACTIVE';
        hasLights = site.fields['Lights'] || site.fields['Light'] || 'Unknown';
        manufacturer = site.fields['Manufacturer'] || 'Bounce Padel';
        modelType = site.fields['Model Type'] || 'Standard';

        const speakerPhone = normalizeE164Phone(callerIdentity?.phone || dispatchTarget);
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

    const validAssets = uploadedAssets.filter(a => Boolean(a.signedUrl));
    const validLinks = validAssets.map(a => a.signedUrl);
    const primarySiteMediaUrl = validAssets.find(a => a.type === 'video')?.signedUrl || validLinks[0] || null;
    const vaultFallbackUsed = items.length > 0 && validLinks.length < items.length;

    let joyCannonStillImageUrl = validAssets.find(a => a.type === 'image')?.signedUrl || null;
    if (!joyCannonStillImageUrl) {
      const videoEntry = uploadedAssets.find(a => a.type === 'video');
      if (videoEntry && videoEntry.item?.buffer) {
        const bestSec = Number(audit.best_frame_timestamp_sec) || 2.0;
        joyCannonStillImageUrl = await spliceKeyFrameFromVideo(config, videoEntry.item, bestSec);
        if (joyCannonStillImageUrl) {
          validLinks.unshift(joyCannonStillImageUrl);
        }
      }
    }

    let verifiedGates = Array.isArray(audit.verified_gates)
      ? [...new Set(audit.verified_gates.map(n => Number(n)).filter(g => Number.isInteger(g) && g >= 0 && g <= 10))]
      : [];

    const rawBlockers = Array.isArray(audit.blockers_detected) ? audit.blockers_detected : [];
    const seriousHazardPattern = /\b(crack(?:ed)?\s*glass|shatter|broken\s*glass|unsecured\s*glass|missing\s*bolt|structural\s*hazard|standing\s*water|flood|unsafe|ladder\s*on\s*court|scaffolding\s*on\s*court)\b/i;
    const minorSandOrPerimeterPattern = /\b(sand\s*(?:swirl|clump|mound|brushing|infill|distribution|uneven)|minor\s*debris|packaging|apron|perimeter)\b/i;

    const seriousDefects = rawBlockers.filter(b => seriousHazardPattern.test(String(b || '')));
    const hasTurfAndNetVisible = verifiedGates.includes(7) && verifiedGates.includes(9);
    const onlyMinorSandBlockers =
      rawBlockers.length > 0 &&
      seriousDefects.length === 0 &&
      rawBlockers.every(b => minorSandOrPerimeterPattern.test(String(b || '')));

    const speechCheckBlob = combinedCaptions + ' ' + (audit.summary || '') + ' ' + (audit.field_observations || '');
    const preWorkIntentSpeech = /\b(going\s+to|about\s+to|will\s+(?:clean|sand|brush|broom|maintain)|before\s+(?:cleaning|sanding|brushing|maintenance)|pre[-\s]*maintenance|ball\s+fluff|debris)\b/i.test(speechCheckBlob);

    const practicalCleanPassed =
      seriousDefects.length === 0 &&
      (audit.cleanliness_passed === true || (hasTurfAndNetVisible && onlyMinorSandBlockers)) &&
      !(workflowMode === 'MAINTENANCE' && items.some(i => i.type === 'video') && preWorkIntentSpeech && !/\b(finished|completed|done|all\s+cleaned|all\s+brushed|ready\s+for\s+play)\b/i.test(combinedCaptions + ' ' + (audit.summary || '')));

    if (workflowMode === 'INSTALLATION') {
      if (!practicalCleanPassed || !hasTurfAndNetVisible) {
        verifiedGates = verifiedGates.filter(g => g !== 10);
      } else if (practicalCleanPassed && hasTurfAndNetVisible && !verifiedGates.includes(10)) {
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

    const forensicToCanonicalMap = {
      1: 1, 2: 2, 3: 3, 4: 3, 5: 4, 6: 5, 7: 7, 8: 7, 9: 8, 10: 9
    };

    const currentSweepCanonical = [...new Set(
      verifiedGates.map(g => forensicToCanonicalMap[g]).filter(Boolean)
    )];

    const cumulativeSet = workflowMode === 'INSTALLATION'
      ? extractPersistedCanonicalGates(site, currentSweepCanonical)
      : new Set();

    for (const cg of currentSweepCanonical) {
      if (cg >= 1 && cg <= 8) cumulativeSet.add(cg);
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
      3: 'Side mesh and upper mesh up',
      4: 'Side mesh and upper mesh up',
      5: 'Glass installed',
      6: 'Silicone applied',
      7: 'Turf installed and sand is in',
      8: 'Turf installed and sand is in',
      9: 'Net posts and net are up',
      10: 'Site is clean and ready for play!'
    };

    const latestMilestoneTitle = canonicalProgress
      ? canonicalProgress.milestoneTitleEn
      : (verifiedGates.length > 0 ? (fallbackMilestoneMap[highestForensicInSweep] || ('Milestone ' + highestForensicInSweep)) : 'Pre-Flight Delivery Audit');

    const gateLabel = workflowMode === 'MAINTENANCE'
      ? (practicalCleanPassed ? 'Maintenance Complete' : 'Maintenance in Progress')
      : (canonicalProgress ? canonicalProgress.currentGateLabel : (latestMilestoneTitle + ' (' + verifiedGates.length + '/11 Verified)'));

    const pinLedgerTag = serializeSitePinLedgerTag(site.id);
    const vaultFallbackTag = vaultFallbackUsed ? '\n[VAULT_FALLBACK: ' + validLinks.length + '/' + items.length + ' media signed]' : '';
    const auditNote =
      '[FORENSIC SWEEP] ' + workerName + ': ' + gateLabel + '. ' + (audit.summary || '') +
      (validLinks.length > 0 ? '\nVault: ' + validLinks.join(', ') : '') +
      vaultFallbackTag +
      (pinLedgerTag ? '\n' + pinLedgerTag : '');

    const sitePatch = {
      'Last Note': auditNote,
      'Last Intent': isInstallationComplete
        ? 'INSTALLATION_COMPLETE_MAINTENANCE_FLIP'
        : (vaultFallbackUsed ? 'VAULT_FALLBACK_SWEEP' : (workflowMode === 'MAINTENANCE' ? 'MAINTENANCE_SWEEP' : 'FORENSIC_GATE_AUDIT'))
    };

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
        sitePatch['Install Started'] = new Date().toISOString();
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
          sitePatch['Install Completed'] = new Date().toISOString();
        }
      } else if (verifiedGates.length > 0 || canonicalGates.length > 0) {
        sitePatch['Current Gate'] = gateLabel;
      }
    }

    await airtableWriteWithAutoDrop('Sites', sitePatch, site.id);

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
          const isServiceOrMaint = (typeStr === 'service' || typeStr === 'maintenance' || catStr === 'maintenance') && catStr !== 'logistics';
          const sIds = t.fields?.['Sites'] || t.fields?.['Site'] || [];
          return isServiceOrMaint && Array.isArray(sIds) && sIds.includes(site.id);
        });

        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const todayIso = new Date(nowMs).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
        const arrivalKey = worker?.id ? (worker.id + '_' + site.id) : null;
        const pinArrivalMs = arrivalKey ? workerMaintenanceArrivalMap.get(arrivalKey) : null;

        if (practicalCleanPassed && pinArrivalMs && nowMs > pinArrivalMs) {
          const rawHrs = (nowMs - pinArrivalMs) / (1000 * 60 * 60);
          if (rawHrs >= 0.05 && rawHrs <= 16) {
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
              if (ticketHrs >= 0.05 && ticketHrs <= 16) {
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
      'Site': [site.id]
    };
    if (worker?.id) reportPatch['Worker'] = [worker.id];
    if (validLinks.length > 0) reportPatch['Media Links'] = validLinks.join('\n');

    await airtableWriteWithAutoDrop('Reports 2', reportPatch);

    if (audit.field_observations) {
      await logToDarkMatterVault(config, siteName, workerName, workflowMode, combinedCaptions, audit.field_observations);
    }

    if (workflowMode === 'INSTALLATION' && verifiedGates.length > 0) {
      try {
        const inventory = require('./inventory');
        if (inventory && inventory.processMilestoneBOMDeduction) {
          for (const g of verifiedGates) {
            if ([2, 5, 7].includes(g)) {
              await inventory.processMilestoneBOMDeduction(config, site, g);
            }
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
      ? '\n' + blockersHeading + '\n' + filteredBlockers.map(b => '• ' + b).join('\n') + '\n'
      : '';

    const showCleanWarning =
      !practicalCleanPassed &&
      (workflowMode === 'MAINTENANCE' || highestForensicInSweep >= 8);

    const cleanWarning = showCleanWarning
      ? '\n🧹 *Final Cleanup Pending:* Tools, fluff/debris, or active work still in progress on playing surface.\n'
      : '';

    const completionNotice = isInstallationComplete
      ? '\n🔄 *Lifecycle Transition:* Court automatically flipped to *Maintenance Mode*.\n'
      : '';

    const maintSpanLine = computedMaintSpanHrs !== null
      ? '\n⏱️ *On-Site Span:* ' + computedMaintSpanHrs + ' hrs (Pin -> Completion)\n'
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
        (audit.summary || 'Maintenance sweep logged to digital twin.') +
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
        (audit.summary || 'Progress logged to digital twin.') +
        blockersBlock + cleanWarning + completionNotice + returnablesClearedNotice;
    }

    await sendWhatsAppMessage(config, dispatchTarget, punchCard);

    if (workflowMode === 'INSTALLATION' && verifiedGates.length > 0) {
      const subscriberPhones = site.fields['Subscribed Phones'] || site.fields['Subscriber Phones'] || site.fields['Client Phone'];
      if (subscriberPhones) {
        const englishJoySummary = await translateSummaryToEnglishForClient(
          config,
          audit.summary || 'Construction progressing on schedule.',
          workerLang
        );
        const templateVars = {
          projectName: siteName,
          milestoneTitle: latestMilestoneTitle,
          progressStr: progressBar,
          summary: englishJoySummary
        };

        await fanOutToSubscribers(config, subscriberPhones, templateVars, joyCannonStillImageUrl, site, airtableWriteWithAutoDrop);
      }
    }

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

      if (targetList.length > 0) {
        const englishJoySummary = await translateSummaryToEnglishForClient(
          config,
          audit.summary || 'Scheduled court maintenance is complete and the court is ready for play.',
          workerLang
        );

        const templateVars = {
          projectName: siteName,
          milestoneTitle: 'Maintenance Complete',
          progressStr: '[██████████] Ready for Play',
          summary: englishJoySummary
        };

        await fanOutToSubscribers(config, targetList, templateVars, joyCannonStillImageUrl, site, airtableWriteWithAutoDrop);
      }
    }
  } catch (err) {
    console.error('[processMediaBatch Runtime Error]:', err.message);
    if (site?.id && typeof airtableWriteWithAutoDrop === 'function') {
      const errStamp = '[MEDIA_BATCH_ERROR ' + new Date().toISOString() + '] ' + workerName + ': ' + String(err.message).slice(0, 180);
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

const INTUIT_DOMAIN_RX = new RegExp('@(?:intuit\\.com|notifications\\.intuit\\.com)\\x24', 'i');
const GOOGLE_DOMAIN_RX = new RegExp('@google\\.com\\x24', 'i');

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

    const subjectLine = String(emailPayload?.subject || '(No Subject)').trim();

    if (isAutomatedNoiseEmail(primaryReplyEmail, subjectLine)) {
      console.log('[Email Gatekeeper] Fast-filtered automated system receipt from ' + primaryReplyEmail + ': "' + subjectLine + '"');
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

    const draftText = String(triage.draft_reply || '').trim().slice(0, 340);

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

    const contextBlock = '💬 *Summary:* ' + String(summaryLine).slice(0, 320);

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
// 8. SCHEMA NORMALIZATION ENGINE
// ====================================================================

function normalizeSitePayload(rawPayload, cachedSiteRecord) {
  if (!rawPayload || typeof rawPayload !== 'object') return {};

  const normalized = {};
  const knownKeys = [...new Set([
    ...Object.keys(cachedSiteRecord?.fields || {}),
    'Maintenance Subscribers',
    'A-Frames On Site',
    'Steel Crates On Site',
    'A-Frames Retrieved'
  ])];

  for (const [key, value] of Object.entries(rawPayload)) {
    let actualKey = knownKeys.find(k => k.toLowerCase() === key.toLowerCase());

    if (!actualKey) {
      const keyParts = key.toLowerCase().split(/[_\s-]+/);
      actualKey = knownKeys.find(k => {
        const kLower = k.toLowerCase();
        return keyParts.every(part => part.length > 2 && kLower.includes(part));
      });
    }

    if (!actualKey) {
      console.warn('[Schema Normalizer] [' + new Date().toISOString() + '] Dropping unknown field: "' + key + '"');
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

    if (typeof value === 'boolean') {
      normalized[actualKey] = value ? 'Yes' : 'No';
    } else if (typeof value === 'string' && (value.toLowerCase() === 'true' || value.toLowerCase() === 'false')) {
      normalized[actualKey] = value.toLowerCase() === 'true' ? 'Yes' : 'No';
    } else if (actualKey === 'Maintenance Subscribers') {
      normalized[actualKey] = String(value || '').trim();
    } else if (typeof value === 'string' && value.length < 50) {
      normalized[actualKey] = value.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    } else {
      normalized[actualKey] = value;
    }
  }

  return normalized;
}

module.exports = {
  normalizeE164Phone,
  postRawHttpsBuffer,
  mediaDebounceQueues,
  lastDroppedCoordinates,
  userActiveSiteMap,
  dailyEasterEggTracker,
  siteCumulativeGatesMap,
  siteWorkerPinDaysMap,
  workerMaintenanceArrivalMap,
  workerWeeklyMaintHoursMap,
  lastInboundByPhone,
  recentOutboundByWamid,
  hydrateWindowStatesFromSupabase,
  recordInboundWindowOpen,
  getLastInboundTimestampMs,
  isWithin24hWindow,
  handleAsyncDeliveryFailureReplay,
  sendOpsAlertTemplate,
  sendMaintenanceReminderSmart,
  evaluateSupplierCrateBatch,
  uploadMediaToSupabaseVault,
  recordWorkerSitePinDay,
  persistWorkerBindingToSupabase,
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
  buildReturnablesTrackerCard,
  executeReturnablesPickup,
  resolveCoordinates,
  haversineDistanceKm,
  buildMultiCourtPrompt,
  resolveCourtSelection,
  getHyperlocalWeather,
  evaluateWeatherTripwires,
  bindSiteContext,
  triageSpokenOrTextNLP,
  inspectBlindVisualGroundTruth,
  spliceKeyFrameFromVideo,
  evaluateCourtMediaBatch,
  processMediaBatch,
  handleInboundEmail,
  normalizeSitePayload
};
