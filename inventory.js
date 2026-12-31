// === START OF INVENTORY.JS CHUNK 1 OF 3 ===
/**
 * TITAN OS V6.5.7 — HEADLESS INVENTORY, USPA 8-PIECE SHOP ACCUMULATOR BRIDGE,
 * LIVE CONSUMABLE & LOW-STOCK WHATSAPP FAN-OUT, OPTIONAL BASE-PLATE ISOLATION,
 * ORILLIA PRE-PAINT 3-POINT QC GATE, SHOP vs. FIELD EQUIPMENT MAINTENANCE SPLIT,
 * FLEET EQUIPMENT TRACKER, 3-MODE LIGHTING BOM (GATES 2, 5, 6, 7),
 * 6-LANG MIRROR, AMERICA/TORONTO CLOCK LOCK, BOOKKEEPING DIGEST & V1 BPC BACKLOG ENGINE
 * Module: inventory.js (CHUNK 1 OF 3)
 * Purpose: Isolated RAM Cache-Aside for Inventory & Serialized Fleet Equipment,
 *          Unified Conversational Routers (`handleInventoryMessage` & `handleEquipmentMessage`),
 *          USPA Standard Court 8-Piece Shop Accumulator Bridge (`mapInventorySkuToUspaPieceCode`
 *          with `QTY 4` Light-Post Kit Unwrapping + Mixed Weld/Supply Voice Clause Forwarding),
 *          Optional `FAB - Base plates` Exclusion from Core BOM, `/fab` Bottlenecks & Red Low-Stock Alarms,
 *          Single-Pass `'Logistics'` Task Category Alignment (Zero HTTP 422 Auto-Drop Noise in `/clinic`),
 *          Live Claimable WhatsApp Fan-Out to Central Warehouse / Supervisor / Executive on
 *          Shop & Field Supply/Consumable Requests (`binding wire`, `grinding discs`, `MIG wire`,
 *          `shielding gas`, `silicone`, `tabs`) & Low/Zero-Stock Count Thresholds,
 *          Orillia `@factory` / `@orillia` / `@shop` / `@welders` Alias Binding,
 *          Adaptive 10-Min Pro->Flash 503 Circuit Breaker + Zero-LLM `/clinic` Telemetry Hooks,
 *          6-Language Scribe & Reply Mirror (en, es, fr-CA, sw, hi, pa),
 *          America/Toronto Fiscal Year-End Date Lock, and Non-Blocking QBO QtyOnHand Sync.
 */

let financeModule = null;
try {
  financeModule = require('./finance');
} catch (e) {
  financeModule = null;
}

let metricsModule = null;
try {
  metricsModule = require('./metrics');
} catch (e) {
  metricsModule = null;
}

const INVENTORY_CACHE_TTL_MS = 5 * 60 * 1000;
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000; // 10-min fast bypass during Google 503 spikes
let proCircuitOpenUntil = 0;

const bomDeductionLedger = new Set(); // Key: `${siteId}_GATE_${gateNum}`

const ramState = {
  inventory: [],
  inventoryLastFetched: 0,
  equipment: [],
  equipmentLastFetched: 0,
  sites: [],
  sitesLastFetched: 0,
  workers: [],
  workersLastFetched: 0,
  dailyAssignments: [],
  dailyAssignmentsLastFetched: 0
};

/**
 * Canonical USPA Standard Court 8-Piece Shop Welding Recipe (`Standard Bounce Padel Court USPA.pdf`).
 * Note:
 *  - `C1` Net Tensioning Posts (`enabled: false`) are excluded (third-party purchased via Sodex/ATR/Odear).
 *  - `FAB - Base plates` are excluded (optional temporary-court add-on).
 *  - Weights sum to 100.0% (28.0 + 16.0 + 18.0 + 6.0 + 12.0 + 9.5 + 6.5 + 4.0).
 */
const USPA_STANDARD_COURT_PIECE_RECIPE = {
  P1_GLASS_FRAME: {
    key: 'P1_GLASS_FRAME',
    code: 'P1',
    label: '2m x 3m 12mm Glass HSS Frames',
    perCourt: 18,
    weightPct: 28.0,
    configurable: false
  },
  P2_SMALL_MESH: {
    key: 'P2_SMALL_MESH',
    code: 'P2',
    label: '2m x 1m Upper Small Mesh Frames',
    perCourt: 22,
    weightPct: 16.0,
    configurable: false
  },
  P3_LARGE_MESH: {
    key: 'P3_LARGE_MESH',
    code: 'P3',
    label: '2m x 3m Large Side Mesh Frames',
    perCourt: 8,
    weightPct: 18.0,
    configurable: false
  },
  P4_SIDE_MESH: {
    key: 'P4_SIDE_MESH',
    code: 'P4',
    label: '1m x 2m Entrance Side Mesh Frames',
    perCourt: 4,
    weightPct: 6.0,
    configurable: false
  },
  TRUSS_HALF: {
    key: 'TRUSS_HALF',
    code: 'S6',
    label: "16'-4 13/16\" Spliced End-Wall Truss Halves",
    perCourt: 4,
    weightPct: 12.0,
    configurable: false
  },
  COL_HEAVY: {
    key: 'COL_HEAVY',
    code: 'C3',
    label: "13'-3\" Braced / 4m Heavy Columns",
    perCourt: 8,
    weightPct: 9.5,
    configurable: true
  },
  COL_SIDE: {
    key: 'COL_SIDE',
    code: 'C2',
    label: "9'-10\" 3\"x3\" Intermediate Side Columns",
    perCourt: 10,
    weightPct: 6.5,
    configurable: true
  },
  LIGHT_POST: {
    key: 'LIGHT_POST',
    code: 'D12',
    label: 'HSS 3"x3" Light Post Extensions',
    perCourt: 4,
    weightPct: 4.0,
    configurable: false
  }
};

// ====================================================================
// 0. DEFENSIVE NETWORK, TORONTO CLOCK, UTF-8, TELEMETRY & PRO->FLASH HELPERS
// ====================================================================

function getTorontoLogisticsDateIso(epochOrDate = null) {
  try {
    const d = (epochOrDate !== null && epochOrDate !== undefined) ? new Date(epochOrDate) : new Date();
    if (!Number.isFinite(d.getTime())) {
      return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    }
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function sanitizeLogisticsUtf8(rawInput = '') {
  const s = String(rawInput ?? '');
  if (!s) return '';
  if (!/[\u00C2-\u00F4][\u0080-\u00BF]/.test(s)) return s;
  try {
    const repaired = Buffer.from(s, 'latin1').toString('utf8');
    if (!repaired.includes('\uFFFD')) return repaired;
  } catch (e) {}
  return s;
}

function recordLogisticsMetric(metricName, count = 1) {
  try {
    if (metricsModule && typeof metricsModule.incrementMetric === 'function') {
      metricsModule.incrementMetric(metricName, count);
    }
  } catch (e) {}
}

function isProCircuitOpen() {
  return Date.now() < proCircuitOpenUntil;
}

function tripProCircuit(reason) {
  proCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
  recordLogisticsMetric('gemini_flash_failovers', 1);
  console.warn(`[Logistics Circuit Breaker] ⚡ Tripped gemini-2.5-pro cooldown for 10m (${reason}). Routing directly to gemini-2.5-flash.`);
}

/**
 * Normalizes outbound WhatsApp message callback signatures across both:
 * - `(target, text)` (`dM` from `server.js` V6.5.7)
 * - `(config, target, text)` (`whatsapp.sendWhatsAppMessage`)
 * and mirrors 1:1 operative replies into their active spoken/typed language (`en`, `es`, `fr`, `sw`, `hi`, `pa`).
 */
async function dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, rawMessage, callerIdentity = null) {
  let finalMessage = sanitizeLogisticsUtf8(String(rawMessage || ''));
  try {
    const speakerPhone = String(callerIdentity?.phone || dispatchTarget || '').replace(/\D/g, '');
    const workerRec = callerIdentity?.workerRecord || null;
    const replyLang = typeof config?.resolveCallerReplyLanguage === 'function'
      ? config.resolveCallerReplyLanguage(speakerPhone, workerRec, null)
      : 'en';

    if (
      replyLang &&
      replyLang !== 'en' &&
      !/^en/i.test(String(replyLang)) &&
      typeof config?.translateTextToTargetLanguage === 'function'
    ) {
      finalMessage = await config.translateTextToTargetLanguage(finalMessage, replyLang).catch(() => finalMessage);
    }
  } catch (e) {}

  if (typeof sendFn === 'function') {
    if (sendFn.length >= 3) {
      return await sendFn(config, dispatchTarget, finalMessage);
    }
    return await sendFn(dispatchTarget, finalMessage);
  }
  if (typeof config?.sendWhatsAppMessage === 'function') {
    return await config.sendWhatsAppMessage(dispatchTarget, finalMessage);
  }
  return false;
}

async function sendWindowAwareOpsAlertOrText(config, targetPhone, textBody, alertTitle = 'Inventory & Logistics Alert', alertDetails = '') {
  const cleanPhone = String(targetPhone || '').replace(/\D/g, '');
  if (!cleanPhone) return false;

  const cleanBody = sanitizeLogisticsUtf8(String(textBody || ''));
  const maxDetailChars = Math.min(780, Math.max(150, Number(config?.meta?.opsAlertMaxDetailChars) || 480));
  const safeShortDetails = sanitizeLogisticsUtf8(String(alertDetails || cleanBody || ''))
    .replace(/[*_~`]+/g, '')
    .replace(/[─━]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxDetailChars);

  if (typeof config?.sendInternalOpsMessageWindowAware === 'function') {
    try {
      await config.sendInternalOpsMessageWindowAware(config, cleanPhone, {
        text: cleanBody,
        alertTitle: String(alertTitle || 'Inventory Alert').slice(0, 100),
        alertDetails: safeShortDetails || 'Inventory update ready — reply to open session.',
        requestedBy: 'Titan OS Inventory'
      });
      return true;
    } catch (err) {
      console.warn('[Inventory Window-Aware Alert Fallback]:', err.message);
    }
  }

  if (config?.meta?.phoneNumberId && config?.meta?.accessToken) {
    try {
      const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');
      const res = await fetchWithRetry(`${graphBase}/${config.meta.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.meta.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanPhone.length === 10 ? ('1' + cleanPhone) : cleanPhone,
          type: 'text',
          text: { body: cleanBody }
        })
      }, 1, 12000);
      return Boolean(res && res.ok);
    } catch (err) {
      console.warn('[Inventory Direct Alert Warning]:', err.message);
    }
  }
  return false;
}

async function fetchWithRetry(url, options = {}, retries = 2, timeoutMs = 25000) {
  const safeUrl = String(url).split('?')[0];
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) return res;
      if (res.status >= 400 && res.status < 500 && res.status !== 429) return res;
      if (attempt === retries) return res;
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      if (attempt === retries) throw err;
      const backoff = 1000 * Math.pow(2, attempt);
      console.warn(`[Logistics Retry] Attempt ${attempt + 1} failed on ${safeUrl} (${err.message}). Retrying in ${backoff}ms...`);
      await new Promise(r => setTimeout(r, backoff));
    }
  }
}

async function callGeminiLogisticsJson(config, promptText) {
  const apiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
  const baseEndpoint = String(config?.gemini?.endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent').trim();
  const proUrl = `${baseEndpoint}?key=${apiKey}`;
  const flashUrl = `${baseEndpoint.replace('gemini-2.5-pro', 'gemini-2.5-flash')}?key=${apiKey}`;
  const payload = {
    contents: [{ role: 'user', parts: [{ text: promptText }] }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };

  const candidates = [];
  if (!isProCircuitOpen()) {
    candidates.push({ label: 'gemini-2.5-pro', url: proUrl, timeoutMs: 22000, retries: 0 });
  }
  candidates.push({ label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 25000, retries: 1 });

  let lastErr = 'Network timeout';
  for (const candidate of candidates) {
    try {
      const res = await fetchWithRetry(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, candidate.retries, candidate.timeoutMs);

      if (!res || !res.ok) {
        const status = res ? res.status : 'TIMEOUT';
        const errBody = res ? await res.text().catch(() => '') : 'Network timeout';
        lastErr = `${candidate.label} HTTP ${status}: ${errBody.slice(0, 140)}`;
        if (candidate.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
          tripProCircuit(`HTTP ${status}`);
        } else {
          console.warn(`[Logistics Gemini] ${lastErr}`);
        }
        continue;
      }

      if (candidate.label === 'gemini-2.5-pro' && proCircuitOpenUntil !== 0) {
        proCircuitOpenUntil = 0;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawText) {
        lastErr = `${candidate.label} returned empty JSON`;
        continue;
      }

      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (err) {
      lastErr = `${candidate.label}: ${err.message}`;
      if (candidate.label === 'gemini-2.5-pro') {
        tripProCircuit(err.message || 'Timeout');
      } else {
        console.warn(`[Logistics Gemini] Exception on ${lastErr}`);
      }
    }
  }

  throw new Error(`Gemini Logistics failed: ${lastErr}`);
}

// ====================================================================
// 1. ISOLATED AIRTABLE TABLE FETCHERS, USPA 8-PIECE SKU MAPPER & ROLE GUARDS
// ====================================================================

async function fetchAirtableTableAll(config, tableName) {
  const apiKey = String(config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
  const baseId = String(config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
  if (!apiKey || !baseId) return [];
  const baseEndpoint = String(config?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
  const records = [];
  let offset = null;

  do {
    let url = `${baseEndpoint}/${baseId}/${encodeURIComponent(tableName)}?pageSize=100`;
    if (offset) url += `&offset=${encodeURIComponent(offset)}`;

    const res = await fetchWithRetry(url, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    }, 2, 15000);

    if (!res || !res.ok) {
      const txt = res ? await res.text().catch(() => '') : 'Network error';
      throw new Error(`Airtable ${tableName} fetch failed (${res ? res.status : 'NET'}): ${txt.slice(0, 120)}`);
    }

    const data = await res.json();
    if (Array.isArray(data.records)) records.push(...data.records);
    offset = data.offset || null;
  } while (offset);

  return records;
}

async function createAirtableRecordWithIdSafe(config, tableName, fieldsPayload, airtableWriteWithAutoDrop = null) {
  const safeFields = { ...fieldsPayload };
  if (tableName === 'Inventory') {
    delete safeFields['Available'];
  }

  const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
  if (typeof writer === 'function') {
    try {
      const result = await writer(tableName, safeFields);
      const ok = Boolean(result && result.success !== false);
      const recordId = result?.record?.id || result?.id || null;
      if (ok) recordLogisticsMetric('database_mutations', 1);
      return { ok, recordId };
    } catch (err) {
      console.warn(`[Logistics Create Warning] ${tableName} via autoDrop:`, err.message);
      return { ok: false, recordId: null };
    }
  }

  try {
    const apiKey = String(config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
    const baseId = String(config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
    const baseEndpoint = String(config?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
    const url = `${baseEndpoint}/${baseId}/${encodeURIComponent(tableName)}`;
    const res = await fetchWithRetry(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields: safeFields, typecast: true })
    }, 2, 15000);

    if (!res || !res.ok) {
      const errTxt = res ? await res.text().catch(() => '') : 'Network error';
      console.error(`[Logistics Create Error] ${tableName}: ${errTxt}`);
      return { ok: false, recordId: null };
    }
    const createdJson = await res.json().catch(() => ({}));
    recordLogisticsMetric('database_mutations', 1);
    return { ok: true, recordId: createdJson?.id || null };
  } catch (err) {
    console.error(`[Logistics Create Exception] ${tableName}:`, err.message);
    return { ok: false, recordId: null };
  }
}

async function createAirtableRecordSafe(config, tableName, fieldsPayload, airtableWriteWithAutoDrop = null) {
  const out = await createAirtableRecordWithIdSafe(config, tableName, fieldsPayload, airtableWriteWithAutoDrop);
  return out.ok;
}

async function patchAirtableRecordSafe(config, tableName, recordId, fieldsPayload, airtableWriteWithAutoDrop = null) {
  // Hard schema guard: NEVER allow 'Available' (computed formula) to be sent in an Inventory PATCH
  const safeFields = { ...fieldsPayload };
  if (tableName === 'Inventory') {
    delete safeFields['Available'];
  }

  const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
  if (typeof writer === 'function') {
    const result = await writer(tableName, safeFields, recordId);
    const ok = Boolean(result && result.success !== false);
    if (ok) recordLogisticsMetric('database_mutations', 1);
    return ok;
  }

  const apiKey = String(config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
  const baseId = String(config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
  const baseEndpoint = String(config?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
  const url = `${baseEndpoint}/${baseId}/${encodeURIComponent(tableName)}/${recordId}`;
  const res = await fetchWithRetry(url, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields: safeFields, typecast: true })
  }, 2, 15000);

  if (!res || !res.ok) {
    const errTxt = res ? await res.text().catch(() => '') : 'Network error';
    console.error(`[Logistics Write Error] ${tableName}/${recordId}: ${errTxt}`);
    return false;
  }
  recordLogisticsMetric('database_mutations', 1);
  return true;
}

async function refreshInventoryCache(config, force = false) {
  const now = Date.now();
  if (!force && ramState.inventory.length > 0 && (now - ramState.inventoryLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.inventory;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Inventory');
    if (Array.isArray(fresh) && fresh.length > 0) {
      ramState.inventory = fresh;
      ramState.inventoryLastFetched = Date.now();
      console.log(`[Logistics Engine] Successfully cached ${fresh.length} items from Inventory into RAM`);
    }
  } catch (err) {
    console.warn('[Logistics Engine] Inventory cache refresh warning:', err.message);
  }
  return ramState.inventory;
}

async function refreshEquipmentCache(config, force = false) {
  const now = Date.now();
  if (!force && ramState.equipment.length > 0 && (now - ramState.equipmentLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.equipment;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Equipment');
    if (Array.isArray(fresh)) {
      ramState.equipment = fresh;
      ramState.equipmentLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Equipment cache refresh warning:', err.message);
  }
  return ramState.equipment;
}

async function getSitesLookup(config, force = false) {
  if (!force && typeof config?.getCachedSites === 'function') {
    try {
      const shared = await config.getCachedSites(false);
      if (Array.isArray(shared) && shared.length > 0) return shared;
    } catch (e) {}
  }
  const now = Date.now();
  if (!force && ramState.sites.length > 0 && (now - ramState.sitesLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.sites;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Sites');
    if (Array.isArray(fresh) && fresh.length > 0) {
      ramState.sites = fresh;
      ramState.sitesLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Sites lookup warning:', err.message);
  }
  return ramState.sites;
}

async function getWorkersLookup(config, force = false) {
  if (!force && typeof config?.getCachedWorkers === 'function') {
    try {
      const shared = await config.getCachedWorkers(false);
      if (Array.isArray(shared) && shared.length > 0) return shared;
    } catch (e) {}
  }
  const now = Date.now();
  if (!force && ramState.workers.length > 0 && (now - ramState.workersLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.workers;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Workers');
    if (Array.isArray(fresh) && fresh.length > 0) {
      ramState.workers = fresh;
      ramState.workersLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Workers lookup warning:', err.message);
  }
  return ramState.workers;
}

async function getDailyAssignmentsLookup(config, force = false) {
  const now = Date.now();
  if (!force && ramState.dailyAssignments.length > 0 && (now - ramState.dailyAssignmentsLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.dailyAssignments;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Daily Assignments');
    if (Array.isArray(fresh)) {
      ramState.dailyAssignments = fresh;
      ramState.dailyAssignmentsLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Daily Assignments lookup warning:', err.message);
  }
  return ramState.dailyAssignments;
}

/**
 * Resolves Orillia Fabrication / Shop / Yard site record (`Factory`) whenever an operative
 * has the `Fabrication` pill or references `@factory`, `@orillia`, `@shop`, `@welders`, or `15 Leswyn`.
 */
function resolveFactoryOrMentionedSite(sites = [], rawText = '', workerRecord = null, callerIdentity = null) {
  if (!Array.isArray(sites) || sites.length === 0) return null;
  const lowerMsg = String(rawText || '').toLowerCase();

  // 1. Check explicit customer court names first (4+ chars, excluding generic "factory")
  const explicitCustomerSite = sites.find(s => {
    const sName = String(s.fields?.['Site Name'] || '').trim();
    const sLower = sName.toLowerCase();
    return sLower.length >= 4 && sLower !== 'factory' && sLower !== 'executive leadership' && lowerMsg.includes(sLower);
  });
  if (explicitCustomerSite) return explicitCustomerSite;

  // 2. Check Orillia / Factory / Shop / Welders aliases
  const factorySite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === 'factory') || null;
  if (!factorySite) return null;

  if (/\b(?:@?factory|@?orillia|@?shop|@?welders?|weld\s+shop|fab\s+shop)\b/i.test(lowerMsg)) {
    return factorySite;
  }

  const pills = getWorkerRolePills(workerRecord, callerIdentity);
  const isShopFabricatorOnly = pills.some(p => p.includes('fabrication')) && !pills.some(p => p.includes('install') || p.includes('maintenance'));
  if (isShopFabricatorOnly) {
    return factorySite;
  }

  return null;
}

function getWorkerRolePills(workerRecord, callerIdentity = null) {
  const rawRoles = workerRecord?.fields?.['Role'] ?? callerIdentity?.roles ?? callerIdentity?.role ?? [];
  if (Array.isArray(rawRoles)) {
    return rawRoles.map(r => String(r || '').trim().toLowerCase()).filter(Boolean);
  }
  return String(rawRoles || '')
    .split(',')
    .map(r => r.trim().toLowerCase())
    .filter(Boolean);
}

function evaluateInventoryWritePermissions(workerRecord, callerIdentity = null) {
  const pills = getWorkerRolePills(workerRecord, callerIdentity);
  if (pills.length === 0 && !workerRecord) {
    return { canSetOrSubtract: true, canFabricationAdd: true, pills };
  }
  const canSetOrSubtract = pills.some(p =>
    p.includes('central warehouse') ||
    p === 'warehouse' ||
    p.includes('executive leadership') ||
    p === 'admin'
  );
  const canFabricationAdd = canSetOrSubtract || pills.some(p => p.includes('fabrication'));
  return { canSetOrSubtract, canFabricationAdd, pills };
}

function getSkuName(record) {
  const f = record?.fields || {};
  return sanitizeLogisticsUtf8(String(f['Item Name'] || f['SKU'] || f['Name'] || record?.id || 'Unnamed SKU').trim());
}

/**
 * Optional Temporary-Court Base Plates Guard (V6.5.7 Section 1C):
 * `FAB - Base plates` are retained in Airtable `Inventory` as optional stock for standalone
 * non-anchored temporary builds, and MUST be excluded from standard Gate 2 BOM depletion,
 * `/fab` core stock bottlenecks, red low/zero-stock alarms, and USPA 8-piece court completion.
 */
function isOptionalBasePlateSku(recordOrName) {
  const label = typeof recordOrName === 'string'
    ? recordOrName
    : getSkuName(recordOrName);
  return /\b(?:fab\s*-\s*)?base\s*plates?\b/i.test(String(label || '').trim());
}

function getQtyOnHandFieldKey(record) {
  const keys = Object.keys(record?.fields || {});
  return keys.find(k => k.toLowerCase() === 'quantity on hand') ||
         keys.find(k => k.toLowerCase() === 'quantity') ||
         'Quantity on hand';
}

function isSkuUncounted(record) {
  const f = record?.fields || {};
  const raw = f['Quantity on hand'] ?? f['Quantity On Hand'] ?? f['Quantity'];
  return raw === undefined || raw === null || raw === '';
}

function getQtyOnHandValue(record) {
  const f = record?.fields || {};
  const raw = f['Quantity on hand'] ?? f['Quantity On Hand'] ?? f['Quantity'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

function getAvailableValue(record) {
  const f = record?.fields || {};
  const raw = f['Available'];
  if (raw !== undefined && raw !== null && raw !== '') {
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  const committed = Number(f['Committed'] || 0);
  return Math.max(0, getQtyOnHandValue(record) - (Number.isFinite(committed) ? committed : 0));
}

function getUnitCostValue(record) {
  const f = record?.fields || {};
  const raw = f['Unit Cost'] ?? f['Cost'] ?? f['Purchase Cost'] ?? f['Price'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const parsed = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? Number(parsed.toFixed(2)) : 0;
}

function extractPackQtyFromName(skuName) {
  const m = String(skuName || '').match(/\b(?:QTY|QYT)\s*(\d+)\b/i);
  if (!m) return null;
  const packSize = parseInt(m[1], 10);
  return Number.isFinite(packSize) && packSize > 1 ? packSize : null;
}

function getFabricationPieceRate(record) {
  const raw = record?.fields?.['Fabrication Piece Rate'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const cleaned = typeof raw === 'number'
    ? raw
    : parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(cleaned) && cleaned > 0 ? Number(cleaned.toFixed(2)) : 0;
}

/**
 * Legacy Welded Sub-SKU -> USPA 8-Piece Shop Accumulator Bridge (V6.5.7 Section 1C):
 * Intercepts `operation === "add"` on Orillia shop welded sub-assembly SKUs (including
 * `QTY 4` kit unwrapping on `INV - STL - QTY 4 - Light Posts`) so welder voice/text notes
 * route into the USPA 8-piece pool without prematurely inflating coated yard frame stock.
 * Explicitly excludes:
 *  - `- Hurricane` SKUs (Hurricane high-wind framing stays isolated)
 *  - `FAB - Base plates` (optional temporary-court add-on)
 *  - `top steel`, `top steel galvanized`, `bottom steel`, `Padel Court Frame` / `Steel Kit`,
 *    12mm glass panes, turf, lights fixtures, fasteners, and consumables.
 */
function mapInventorySkuToUspaPieceCode(skuName, rawAmount = 1, conversionNote = '', rawTranscript = '') {
  const cleanSku = String(skuName || '').trim();
  const lower = cleanSku.toLowerCase();
  if (!lower) return null;

  // Hard exclusions: Hurricane SKUs, optional base plates, full court kits, coated top/bottom loops, glass panes
  if (
    lower.includes('hurricane') ||
    isOptionalBasePlateSku(cleanSku) ||
    /\b(?:top\s+steel|bottom\s+steel|steel\s+kit|padel\s+court\s+frame|net\s+post|c1\b)\b/i.test(lower)
  ) {
    return null;
  }
  if (lower.includes('glass') && !/\bframe\b/i.test(lower)) {
    return null;
  }

  const amt = Number(rawAmount);
  if (!Number.isFinite(amt) || amt <= 0) return null;

  let matchedPieceKey = null;

  if (/\bp1\b/i.test(lower) || /\bglass\s+(?:hss\s+)?frames?\b/i.test(lower)) {
    matchedPieceKey = 'P1_GLASS_FRAME';
  } else if (
    lower === 'upper mesh' ||
    lower.includes('inv - stl - small mesh') ||
    /\b(?:p2|upper\s+(?:small\s+)?mesh|small\s+mesh)\b/i.test(lower)
  ) {
    matchedPieceKey = 'P2_SMALL_MESH';
  } else if (
    lower.includes('inv - stl - big mesh') ||
    /\b(?:p3|big\s+mesh|large\s+(?:side\s+)?mesh)\b/i.test(lower)
  ) {
    matchedPieceKey = 'P3_LARGE_MESH';
  } else if (
    lower === 'side mesh (lower mesh)' ||
    lower === 'lower mesh' ||
    /\b(?:p4|entrance\s+(?:side\s+)?mesh|side\s+mesh\s*\(lower\s+mesh\))\b/i.test(lower)
  ) {
    // Allow explicit utterance override if welder actually said "2x3 large side mesh"
    matchedPieceKey = /\b(?:2\s*x\s*3|big\s+mesh|large\s+mesh|p3)\b/i.test(String(rawTranscript || ''))
      ? 'P3_LARGE_MESH'
      : 'P4_SIDE_MESH';
  } else if (/\b(?:s6|truss\s+hal(?:f|ves)|end[-\s]*wall\s+truss)\b/i.test(lower)) {
    matchedPieceKey = 'TRUSS_HALF';
  } else if (
    lower.includes('inv - stl - corners') ||
    /\b(?:c3|heavy\s+columns?|braced\s+columns?|4m\s+columns?|inv\s*-\s*stl\s*-\s*corners?)\b/i.test(lower)
  ) {
    matchedPieceKey = 'COL_HEAVY';
  } else if (
    lower.includes('inv - stl - straight') ||
    /\b(?:c2|straight\s+columns?|intermediate\s+(?:side\s+)?columns?|inv\s*-\s*stl\s*-\s*straight)\b/i.test(lower)
  ) {
    matchedPieceKey = 'COL_SIDE';
  } else if (
    lower.includes('light post') ||
    /\b(?:d12|light\s+post\s+extensions?)\b/i.test(lower)
  ) {
    matchedPieceKey = 'LIGHT_POST';
  }

  if (!matchedPieceKey || !USPA_STANDARD_COURT_PIECE_RECIPE[matchedPieceKey]) {
    return null;
  }

  const recipe = USPA_STANDARD_COURT_PIECE_RECIPE[matchedPieceKey];
  const packQty = extractPackQtyFromName(cleanSku);
  let unwrappedPieces = amt;
  let unwrapNote = null;

  if (packQty && packQty > 1) {
    const convStr = String(conversionNote || '');
    const transcriptStr = String(rawTranscript || '');
    const geminiDividedIntoKits = /=\s*\d+(?:\.\d+)?\s*(?:kits?|sets?|packs?)/i.test(convStr) || /\bkits?\s+of\s+\d+/i.test(convStr);
    const spokenExplicitLooseCount = new RegExp(`\\b${amt}\\s+(?:light\\s+posts?(?:\\s+extensions?)?|d12)\\b`, 'i').test(transcriptStr) &&
      !/\b(?:kits?|sets?|packs?)\b/i.test(transcriptStr);

    if (amt < 1 || geminiDividedIntoKits || !spokenExplicitLooseCount) {
      unwrappedPieces = Math.max(1, Math.round(amt * packQty));
      if (unwrappedPieces !== amt) {
        unwrapNote = `${amt}x QTY-${packQty} kit unwrapped -> ${unwrappedPieces} pieces`;
      }
    } else {
      unwrappedPieces = Math.max(1, Math.round(amt));
    }
  } else {
    unwrappedPieces = Math.max(1, Math.round(amt));
  }

  return {
    pieceKey: recipe.key,
    code: recipe.code,
    label: recipe.label,
    perCourt: recipe.perCourt,
    piecesAdded: unwrappedPieces,
    unwrapNote
  };
}

function fireQboInventorySyncAsync(config, targetRec, nextQty, airtableWriteWithAutoDrop = null) {
  if (!financeModule || typeof financeModule.syncInventoryQtyToQbo !== 'function' || !targetRec) return;
  const skuName = getSkuName(targetRec);
  const qboItemId = targetRec.fields?.['QBO Item ID'] || null;
  financeModule.syncInventoryQtyToQbo(config, {
    skuName,
    qboItemId,
    newQty: nextQty,
    recordId: targetRec.id,
    airtableWriteWithAutoDrop: airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop
  }).catch(err => console.warn(`[QBO Inventory Sync Async Warning] ${skuName}:`, err.message));
}

/**
 * Logs fabrication intake & piece credits to `Daily Assignments` using `'Task Category': 'Logistics'`
 * (V6.5.7 Section 1A) so writes succeed on pass 1 with zero HTTP 422 auto-drop noise in `/clinic`.
 */
async function logFabricationOutputAndCreditsToLedger(
  config,
  operativeName,
  workerRecord,
  fabricatedItems,
  airtableWriteWithAutoDrop
) {
  if (!Array.isArray(fabricatedItems) || fabricatedItems.length === 0) return 0;
  const totalCredit = Number(
    fabricatedItems.reduce((sum, c) => sum + (Number(c.credit) || 0), 0).toFixed(2)
  );

  try {
    const todayIso = getTorontoLogisticsDateIso();
    const breakdownStr = fabricatedItems
      .map(c => {
        if (c.rate > 0) {
          return `${c.qty}x ${c.skuName} @ $${c.rate.toFixed(2)} = $${c.credit.toFixed(2)}`;
        }
        return `${c.qty}x ${c.skuName} (Hourly / Inventory Intake)`;
      })
      .join(' | ');

    const creditTail = totalCredit > 0
      ? ` | Total Piece Credit: $${totalCredit.toFixed(2)} CAD`
      : ` | Pay Mode: Hourly (Stock Incremented)`;

    const payload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Status': 'Complete',
      'Priority': 'Medium',
      'Notes': `[FABRICATION PIECE LOG] ${operativeName}: ${breakdownStr}${creditTail}`
    };
    if (workerRecord?.id) {
      payload['Worker'] = [workerRecord.id];
    }

    await createAirtableRecordSafe(config, 'Daily Assignments', payload, airtableWriteWithAutoDrop);
  } catch (err) {
    console.warn('[Fabrication Output Ledger Log Warning]:', err.message);
  }

  return totalCredit;
}

async function logUnmatchedOrSupplyRequestToLedger(
  config,
  {
    operativeName = 'Operative',
    workerRecord = null,
    siteRecord = null,
    itemsRequested = [],
    rawTranscript = '',
    tag = 'SUPPLY / CONSUMABLE REQUEST',
    priority = 'Medium',
    airtableWriteWithAutoDrop = null
  } = {}
) {
  if (!Array.isArray(itemsRequested) || itemsRequested.length === 0) return { ok: false, recordId: null };
  try {
    if (String(tag || '').includes('UNMAPPED SKU')) {
      recordLogisticsMetric('unmapped_shop_skus', itemsRequested.length);
    } else if (String(tag || '').includes('SUPPLY / CONSUMABLE REQUEST')) {
      recordLogisticsMetric('logistics_dispatches', 1);
    }

    const todayIso = getTorontoLogisticsDateIso();
    const siteLabel = siteRecord?.fields?.['Site Name'] ? ` @ ${siteRecord.fields['Site Name']}` : '';
    const payload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Status': 'Open',
      'Priority': priority,
      'Notes': `[${tag}] ${operativeName}${siteLabel}: ${itemsRequested.join(', ')} | Raw: "${String(rawTranscript || '').slice(0, 240)}"`
    };
    if (workerRecord?.id) payload['Worker'] = [workerRecord.id];
    if (siteRecord?.id) payload['Sites'] = [siteRecord.id];

    return await createAirtableRecordWithIdSafe(config, 'Daily Assignments', payload, airtableWriteWithAutoDrop);
  } catch (err) {
    console.warn('[Supply/Consumable Ledger Log Warning]:', err.message);
    return { ok: false, recordId: null };
  }
}

/**
 * Live WhatsApp Fan-Out for Shop & Field Supply / Consumable / Low-Stock Alerts:
 * Routes claimable procurement/replenishment cards directly to `Central Warehouse and Inventory`,
 * `Supervisor`, and `Executive Leadership` so Orillia shop shortages (`binding wire`, `grinding discs`,
 * `MIG wire`, `steel tubes`, `cutting blades`, `shielding gas`) never sit silently in Airtable.
 */
async function fanOutSupplyOrLowStockAlert(config, {
  existingAssignmentId = null,
  operativeName = 'Operative',
  speakerPhone = '',
  siteRecord = null,
  itemsList = [],
  urgency = 'High',
  titlePrefix = 'Shop / Field Supply Request',
  rawNote = '',
  workersPool = []
} = {}) {
  try {
    if (!config || !Array.isArray(itemsList) || itemsList.length === 0) return [];

    const siteName = String(siteRecord?.fields?.['Site Name'] || 'Orillia Shop / Yard').trim();
    const cleanItemsSummary = itemsList.join(', ').slice(0, 280);
    const fullTitle = `${titlePrefix} — ${siteName}`;
    const summaryText =
      `Requested Items: ${cleanItemsSummary}` +
      (rawNote ? `\nNote: "${String(rawNote).slice(0, 180)}"` : '');

    // Preferred Path: Claimable 3-button broadcast ticket (`Claim Ticket` / `Unclaim` / `Mark Complete`)
    if (typeof config?.broadcastAssignableTicket === 'function') {
      const bcast = await config.broadcastAssignableTicket(config, {
        existingAssignmentId,
        assignmentType: 'Service',
        taskCategory: 'Logistics',
        priority: urgency || 'High',
        site: siteRecord || null,
        allWorkers: Array.isArray(workersPool) && workersPool.length > 0 ? workersPool : undefined,
        title: fullTitle,
        summary: summaryText,
        requesterLabel: operativeName,
        excludePhone: speakerPhone || null,
        extraRolePills: ['central warehouse', 'warehouse', 'inventory', 'logistics']
      });
      if (bcast && Array.isArray(bcast.notifiedNames) && bcast.notifiedNames.length > 0) {
        return bcast.notifiedNames;
      }
    }

    // Fallback Path: Direct Role-Pill Additive Notification (`Central Warehouse`, `Supervisor`, `Executive`)
    if (typeof config?.notifyRolePillAdditive === 'function') {
      const card =
        `🧰 *TITAN OS | ${titlePrefix.toUpperCase()}*\n` +
        `──────────────────────────────\n` +
        `📍 *Location:* *${siteName}*\n` +
        `👤 *Reported By:* ${operativeName}\n` +
        `⚡ *Urgency:* ${urgency}\n` +
        `${itemsList.map(i => `• *${i}*`).join('\n')}\n` +
        (rawNote ? `💬 *Note:* "${String(rawNote).slice(0, 160)}"\n` : '') +
        `──────────────────────────────\n` +
        `_Logged to open \`Daily Assignments\` for procurement / dispatch._`;

      return await config.notifyRolePillAdditive(
        config,
        workersPool,
        ['central warehouse', 'warehouse', 'supervisor', 'executive'],
        card,
        speakerPhone ? [speakerPhone] : [],
        {
          alertTitle: fullTitle.slice(0, 100),
          alertDetails: `${operativeName}: ${cleanItemsSummary}`.slice(0, 240),
          requestedBy: operativeName
        }
      );
    }

    // Final safety fallback to HQ phone
    if (config?.meta?.targetVerifiedPhone) {
      await sendWindowAwareOpsAlertOrText(
        config,
        config.meta.targetVerifiedPhone,
        `🧰 *${fullTitle}*\nFrom: ${operativeName}\n${itemsList.map(i => `• ${i}`).join('\n')}`,
        fullTitle,
        `${operativeName}: ${cleanItemsSummary}`
      );
      return ['Executive HQ'];
    }
  } catch (err) {
    console.warn('[Supply/Low-Stock Fan-Out Warning]:', err.message);
  }
  return [];
}

function classifyInventoryBucket(rec) {
  const cat = String(rec.fields?.['Category'] || '').toLowerCase();
  const nameLower = getSkuName(rec).toLowerCase();

  if (
    cat.includes('light') ||
    /\b(led\s+lights?|perimeter\s+light|^lights$)\b/i.test(nameLower)
  ) {
    return '💡 Lighting';
  }
  if (cat.includes('glass') || (nameLower.includes('12mm glass') && !nameLower.includes('frame') && !nameLower.includes('bolt') && !nameLower.includes('washer') && !nameLower.includes('gasket'))) {
    return '🪟 Glass';
  }
  if (cat.includes('turf') || nameLower.includes('turf') || nameLower.includes('mondo')) {
    return '🌱 Turf';
  }
  if (cat.includes('steel') || nameLower.includes('steel') || nameLower.includes('mesh') || nameLower.includes('light post') || nameLower.includes('base plate') || nameLower.startsWith('inv - stl')) {
    return '🏗️ Steel & Mesh';
  }
  if (cat.includes('fastener') || cat.includes('padding') || nameLower.startsWith('fast') || nameLower.includes('cushion') || nameLower.includes('bolt')) {
    return '🔩 Fasteners & Padding';
  }
  return '🧪 Consumables & Other';
}

// ====================================================================
// 2. INVENTORY SNAPSHOT, WEEKLY COUNT RADAR, USPA PIECE BRIDGE & MUTATIONS
// ====================================================================

async function forwardInterceptedUspaPiecesToAccumulator(config, {
  bridgedPieces = [],
  rawTranscript = '',
  dispatchTarget = '',
  sendFn = null,
  callerIdentity = null,
  workerRecord = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  if (!Array.isArray(bridgedPieces) || bridgedPieces.length === 0) {
    return { delegated: false, summaryLines: [] };
  }

  // Synthesize canonical piece utterance ("add 6 P2, 4 D12") so `server.js` `handleUspaShopPieceAccumulator`
  // parses exact unwrapped piece counts regardless of legacy SKU wording ("INV - STL - QTY 4 - Light Posts")
  const synthesizedClause = 'add ' + bridgedPieces.map(bp => `${bp.piecesAdded} ${bp.code}`).join(', ');
  const summaryLines = bridgedPieces.map(bp =>
    `• *${bp.code} (${bp.label}):* +*${bp.piecesAdded}* routed to USPA 8-Piece Welding Pool _(/${bp.perCourt} per court)_` +
    (bp.unwrapNote ? ` _[${bp.unwrapNote}]_` : '')
  );

  if (typeof config?.handleUspaShopPieceAccumulator === 'function') {
    try {
      const enrichedCaller = {
        ...(callerIdentity || {}),
        workerRecord: workerRecord || callerIdentity?.workerRecord || null
      };
      const fnLen = config.handleUspaShopPieceAccumulator.length;
      let res = null;
      if (fnLen >= 4) {
        res = await config.handleUspaShopPieceAccumulator(
          config,
          synthesizedClause,
          enrichedCaller,
          dispatchTarget,
          sendFn,
          { bridgedFromInventory: true, originalTranscript: rawTranscript, pieceIncrements: bridgedPieces }
        );
      } else {
        res = await config.handleUspaShopPieceAccumulator(config, {
          rawText: synthesizedClause,
          originalTranscript: rawTranscript,
          pieceIncrements: bridgedPieces,
          callerIdentity: enrichedCaller,
          workerRecord: enrichedCaller.workerRecord,
          dispatchTarget,
          sendFn
        });
      }
      if (res !== false) {
        return { delegated: true, summaryLines, accumulatorCardDispatched: true };
      }
    } catch (bridgeErr) {
      console.warn('[USPA Piece Bridge Delegation Fallback]:', bridgeErr.message);
    }
  }

  // Resilient Fallback: Persist directly into `[USPA_FAB_PIECE_LEDGER]` in `Daily Assignments` if `server.js` hook is absent
  try {
    const assignments = await getDailyAssignmentsLookup(config, true);
    const openLedgerRec = assignments.find(r => {
      const st = String(r?.fields?.['Status'] || '').toLowerCase();
      return st !== 'cancelled' && String(r?.fields?.['Notes'] || '').includes('[USPA_FAB_PIECE_LEDGER]');
    }) || null;

    let ledgerState = {
      pieces: {},
      overrides: {},
      pendingCoatingCourts: 0,
      totalCompletedCourts: 0,
      updatedAt: new Date().toISOString()
    };

    if (openLedgerRec) {
      const notesStr = String(openLedgerRec.fields?.['Notes'] || '');
      const jsonIdx = notesStr.indexOf('PIECE_JSON:');
      if (jsonIdx !== -1) {
        try {
          const parsed = JSON.parse(notesStr.slice(jsonIdx + 'PIECE_JSON:'.length).trim());
          if (parsed && typeof parsed === 'object') {
            ledgerState = {
              ...ledgerState,
              ...parsed,
              pieces: { ...(parsed.pieces || parsed.counts || {}) },
              overrides: { ...(parsed.overrides || {}) }
            };
          }
        } catch (e) {}
      }
    }

    for (const bp of bridgedPieces) {
      ledgerState.pieces[bp.pieceKey] = Math.max(0, Number(ledgerState.pieces[bp.pieceKey] || 0) + bp.piecesAdded);
    }

    // Check full-court rollover across all 8 piece families
    let courtsRolledThisTurn = 0;
    while (true) {
      const canRoll = Object.values(USPA_STANDARD_COURT_PIECE_RECIPE).every(r => {
        const req = Number(ledgerState.overrides?.[r.code] || ledgerState.overrides?.[r.key] || r.perCourt);
        return req <= 0 || Number(ledgerState.pieces[r.key] || 0) >= req;
      });
      if (!canRoll) break;
      for (const r of Object.values(USPA_STANDARD_COURT_PIECE_RECIPE)) {
        const req = Number(ledgerState.overrides?.[r.code] || ledgerState.overrides?.[r.key] || r.perCourt);
        if (req > 0) {
          ledgerState.pieces[r.key] = Math.max(0, Number(ledgerState.pieces[r.key] || 0) - req);
        }
      }
      courtsRolledThisTurn += 1;
      ledgerState.pendingCoatingCourts = Number(ledgerState.pendingCoatingCourts || 0) + 1;
      ledgerState.totalCompletedCourts = Number(ledgerState.totalCompletedCourts || 0) + 1;
    }

    ledgerState.updatedAt = new Date().toISOString();
    const notesBody =
      `[USPA_FAB_PIECE_LEDGER] Pending Coating/Galv Courts: ${ledgerState.pendingCoatingCourts} | Last: ${callerIdentity?.name || 'Welder'} (${synthesizedClause})\n` +
      `PIECE_JSON:${JSON.stringify(ledgerState)}`;

    if (openLedgerRec?.id) {
      await patchAirtableRecordSafe(config, 'Daily Assignments', openLedgerRec.id, {
        'Date': getTorontoLogisticsDateIso(),
        'Status': 'Open',
        'Task Category': 'Logistics',
        'Notes': notesBody
      }, airtableWriteWithAutoDrop);
    } else {
      await createAirtableRecordSafe(config, 'Daily Assignments', {
        'Date': getTorontoLogisticsDateIso(),
        'Assignment Type': 'Service',
        'Task Category': 'Logistics',
        'Status': 'Open',
        'Priority': 'Medium',
        ...(workerRecord?.id ? { 'Worker': [workerRecord.id] } : {}),
        'Notes': notesBody
      }, airtableWriteWithAutoDrop);
    }

    ramState.dailyAssignmentsLastFetched = 0;

    if (courtsRolledThisTurn > 0) {
      // Deduct -1 raw TM Laser steel kit if tracked in Inventory (NEVER increment coated Padel Court Frame stock yet!)
      const invItems = await refreshInventoryCache(config, false);
      const rawTmKit = invItems.find(r => /\btm\s*laser\b|\braw\s+steel\s+kit\b/i.test(getSkuName(r)));
      if (rawTmKit && !isSkuUncounted(rawTmKit) && getQtyOnHandValue(rawTmKit) > 0) {
        const qk = getQtyOnHandFieldKey(rawTmKit);
        const nextRaw = Math.max(0, getQtyOnHandValue(rawTmKit) - courtsRolledThisTurn);
        await patchAirtableRecordSafe(config, 'Inventory', rawTmKit.id, { [qk]: nextRaw }, airtableWriteWithAutoDrop);
      }
      summaryLines.push(`🎉 *Full USPA Court Welded (+${courtsRolledThisTurn}):* Moved to *Welded — Pending Coating/Galv* (${ledgerState.pendingCoatingCourts} awaiting paint/galv).`);
    }

    return { delegated: true, summaryLines, accumulatorCardDispatched: false };
  } catch (fallbackErr) {
    console.warn('[USPA Piece Fallback Persist Warning]:', fallbackErr.message);
    return { delegated: false, summaryLines: [] };
  }
}
// === END OF INVENTORY.JS CHUNK 1 OF 3 ===
// === START OF INVENTORY.JS CHUNK 2 OF 3 ===
async function handleSpokenInventorySnapshot(config, queryText, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  recordLogisticsMetric('inventory_queries', 1);

  try {
    const items = await refreshInventoryCache(config, false);
    if (!items || items.length === 0) {
      return await reply(`⚠️ Inventory ledger returned 0 SKUs. Run \`/refresh\` or verify Airtable connectivity.`);
    }

    const rawQ = String(queryText || '').trim();
    const qLower = rawQ.toLowerCase();

    const isCountOrShortageRadar = /\b(uncounted|need(?:s)?\s+(?:to\s+be\s+)?count(?:ed)?|weekly\s+count|physical\s+count|missing\s+count|low\s+stock|out\s+of\s+stock|shortage|reorder|empty|zero)\b/i.test(qLower);

    if (isCountOrShortageRadar) {
      const uncounted = items.filter(r => isSkuUncounted(r) && !isOptionalBasePlateSku(r));
      // Exclude optional `FAB - Base plates` from red out-of-stock and low-stock alarms (V6.5.7 Section 1C)
      const zeroStock = items.filter(r => !isSkuUncounted(r) && !isOptionalBasePlateSku(r) && getQtyOnHandValue(r) <= 0);
      const lowStock = items.filter(r => !isSkuUncounted(r) && !isOptionalBasePlateSku(r) && getQtyOnHandValue(r) > 0 && getQtyOnHandValue(r) <= 2);

      const blocks = [`📋 *TITAN OS | WEEKLY COUNT & SHORTAGE RADAR*\n──────────────────────────────`];

      if (uncounted.length > 0) {
        blocks.push(
          `📝 *UNCOUNTED ITEMS — NEED YARD COUNT (${uncounted.length}):*\n` +
          uncounted.map(r => `• *${getSkuName(r)}* _(${r.fields?.['Category'] || 'Uncategorized'})_`).join('\n')
        );
      } else {
        blocks.push(`🟢 *Uncounted Core SKUs:* None (100% counted)`);
      }

      if (zeroStock.length > 0) {
        blocks.push(
          `🔴 *OUT OF STOCK — 0 ON HAND (${zeroStock.length}):*\n` +
          zeroStock.slice(0, 20).map(r => `• *${getSkuName(r)}*`).join('\n') +
          (zeroStock.length > 20 ? `\n  _...and ${zeroStock.length - 20} more at 0_` : '')
        );
      }

      if (lowStock.length > 0) {
        blocks.push(
          `⚠️ *LOW STOCK — ≤ 2 ON HAND (${lowStock.length}):*\n` +
          lowStock.slice(0, 15).map(r => `• *${getSkuName(r)}:* ${getQtyOnHandValue(r)} left`).join('\n')
        );
      }

      blocks.push(`──────────────────────────────\n_Voice your walk-through naturally: "Bottom steel is 6, top steel galvanized is 8" (or \`/pieces\` for Orillia USPA weld counts)._`);
      return await reply(blocks.join('\n\n').slice(0, 4000));
    }

    const qClean = qLower
      .replace(/^(can i have|show me|what is|what are|give me|check|my|the|our|current|inventory|list|stock|levels?|snapshot)\b/gi, '')
      .replace(/[?!.,]/g, ' ')
      .trim();

    const searchTokens = qClean
      .split(/\s+/)
      .filter(w => w.length >= 3 && !['inventory', 'list', 'stock', 'have', 'many', 'much', 'for', 'and', 'the', 'what', 'check', 'how', 'warehouse', 'yard'].includes(w));

    if (searchTokens.length > 0) {
      const matched = items.filter(rec => {
        const hay = `${getSkuName(rec)} ${rec.fields?.['Category'] || ''}`.toLowerCase();
        return searchTokens.some(tok => hay.includes(tok));
      });

      if (matched.length > 0 && matched.length <= 35) {
        const lines = matched.map(rec => {
          const name = getSkuName(rec);
          const optionalNote = isOptionalBasePlateSku(rec) ? ' _(Optional Add-On)_' : '';
          if (isSkuUncounted(rec)) {
            return `• *${name}:* ⚠️ _Uncounted_ (0 Avail)${optionalNote}`;
          }
          const onHand = getQtyOnHandValue(rec);
          const avail = getAvailableValue(rec);
          const badge = isOptionalBasePlateSku(rec)
            ? ''
            : (onHand <= 0 ? ' 🔴' : (onHand <= 2 ? ' ⚠️' : ''));
          return `• *${name}:* ${avail} Avail / ${onHand} On Hand${badge}${optionalNote}`;
        });

        const card =
          `📦 *TITAN OS | INVENTORY FILTER (${matched.length} SKUs)*\n` +
          `──────────────────────────────\n` +
          lines.join('\n');

        return await reply(card.slice(0, 3900));
      }
    }

    const buckets = {
      '🪟 Glass': [],
      '🏗️ Steel & Mesh': [],
      '🌱 Turf': [],
      '💡 Lighting': [],
      '🔩 Fasteners & Padding': [],
      '🧪 Consumables & Other': []
    };

    let uncountedCount = 0;
    let zeroCount = 0;

    for (const rec of items) {
      const isOptBasePlate = isOptionalBasePlateSku(rec);
      if (isSkuUncounted(rec)) {
        if (!isOptBasePlate) uncountedCount++;
      } else if (getQtyOnHandValue(rec) <= 0 && !isOptBasePlate) {
        zeroCount++;
      }

      const bucketKey = classifyInventoryBucket(rec);
      buckets[bucketKey].push(rec);
    }

    const sections = [`📦 *TITAN OS | YARD INVENTORY (${items.length} SKUs)*\n──────────────────────────────`];

    for (const [label, list] of Object.entries(buckets)) {
      if (list.length === 0) continue;
      const sorted = [...list].sort((a, b) => {
        const aUnc = isSkuUncounted(a) ? -1 : getQtyOnHandValue(a);
        const bUnc = isSkuUncounted(b) ? -1 : getQtyOnHandValue(b);
        return bUnc - aUnc;
      });

      const preview = sorted.slice(0, 8).map(rec => {
        const name = getSkuName(rec);
        const isOptBasePlate = isOptionalBasePlateSku(rec);
        if (isSkuUncounted(rec)) {
          return `• *${name}:* _Uncounted_${isOptBasePlate ? ' _(Optional)_' : ''}`;
        }
        const onHand = getQtyOnHandValue(rec);
        const avail = getAvailableValue(rec);
        const flag = (onHand === 0 && !isOptBasePlate) ? ' 🔴' : '';
        return `• *${name}:* ${avail} Avail / ${onHand} On Hand${flag}${isOptBasePlate ? ' _(Optional)_' : ''}`;
      });
      const moreLine = sorted.length > 8 ? `  _...and ${sorted.length - 8} more in category_` : '';
      sections.push(`*${label} (${list.length} SKUs):*\n${preview.join('\n')}${moreLine ? `\n${moreLine}` : ''}`);
    }

    const radarHint = (uncountedCount > 0 || zeroCount > 0)
      ? `\n📊 *Count Radar:* ${uncountedCount} uncounted | ${zeroCount} at 0 stock _(ask "Weekly count" to list them)_`
      : '';

    sections.push(`──────────────────────────────${radarHint}\n_Welding bay: voice "Welded 6 P1 glass frames, 4 light posts" (\`/pieces\`). Yard counts: "Bottom steel is 6, top steel galvanized is 8"._`);
    return await reply(sections.join('\n\n').slice(0, 4000));
  } catch (err) {
    console.error('[Inventory Snapshot Error]:', err.message);
    return await reply(`⚠️ Could not load inventory snapshot: ${err.message}`);
  }
}

async function handleSpokenSupplyRequest(
  config,
  rawTranscript,
  dispatchTarget,
  sendFn,
  callerIdentity,
  airtableWriteWithAutoDrop
) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  const operativeName = sanitizeLogisticsUtf8(callerIdentity?.name || 'Operative');
  const speakerPhone = String(callerIdentity?.phone || dispatchTarget || '').replace(/\D/g, '');

  try {
    const cleanInput = String(rawTranscript || '').trim();
    if (!cleanInput) {
      return await reply(`🎙️ Tell me what consumables, tools, or supplies you need (e.g., *"Need more grinding discs and MIG wire"* or *"Need blades and gas at Trounce Court 1"*).`);
    }

    const [workers, sites] = await Promise.all([
      getWorkersLookup(config, false),
      getSitesLookup(config, false)
    ]);

    let resolvedWorkerRecord = callerIdentity?.workerRecord || null;
    if (!resolvedWorkerRecord?.id && operativeName && operativeName !== 'Operative') {
      resolvedWorkerRecord = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      ) || null;
    }

    let resolvedSiteRecord = callerIdentity?.activeSite || callerIdentity?.siteRecord || null;
    if (!resolvedSiteRecord?.id && sites.length > 0) {
      resolvedSiteRecord = resolveFactoryOrMentionedSite(sites, cleanInput, resolvedWorkerRecord, callerIdentity);
    }

    const siteCatalog = sites.map(s => ({
      id: s.id,
      name: String(s.fields?.['Site Name'] || s.id).trim()
    }));

    const prompt = `You are the Titan OS Shop & Field Supply Scribe for Bounce Padel (supports English, Swahili, Spanish, Canadian French, Punjabi, and Hindi).
Operative: ${operativeName}
Message: "${cleanInput}"
Known Sites: ${JSON.stringify(siteCatalog)}

Extract every consumable, raw steel size, hardware item, tool, fuel/gas, or shop supply the operative says they need, are running low on, or are requesting (e.g., binding wire, ER70S-6 MIG welding wire, Ar/CO2 shielding gas, grinding discs, metal tabs, 2x4 steel tubing, end caps, rivnuts, cutting blades, drill, fuel, silicone guns, gloves).
Note: If the operative mentions "shop", "Orillia", "factory", or "welders", match "Factory" from Known Sites if present.
Ignore any completed weld piece clauses (e.g. "Welded 6 P1 glass frames") and extract ONLY the requested supplies/consumables.
DO NOT deduct or alter stock counts—this logs an open replenishment request and alerts Central Warehouse & Supervisors immediately.

Return STRICTLY JSON:
{
  "requested_items": ["concise item description with qty if stated, e.g. 'MIG welding wire', 'Grinding discs', '2 boxes metal tabs'"],
  "urgency": "High|Medium|Low",
  "matched_site_id": "exact id from Known Sites if mentioned, else null"
}`;

    let requestedItems = [];
    let urgency = /\b(?:out\s+of|empty|none\s+left|almost\s+running\s+out|urgent|asap|today)\b/i.test(cleanInput) ? 'High' : 'Medium';
    try {
      const parsed = await callGeminiLogisticsJson(config, prompt);
      if (Array.isArray(parsed?.requested_items) && parsed.requested_items.length > 0) {
        requestedItems = parsed.requested_items.map(x => String(x || '').trim()).filter(Boolean);
      }
      if (parsed?.urgency && /^(High|Medium|Low)$/i.test(parsed.urgency)) {
        urgency = parsed.urgency;
      }
      if (!resolvedSiteRecord && parsed?.matched_site_id) {
        resolvedSiteRecord = sites.find(s => s.id === parsed.matched_site_id) || null;
      }
    } catch (aiErr) {
      console.warn('[Supply Request AI Fallback]:', aiErr.message);
      requestedItems = [cleanInput.slice(0, 140)];
    }

    if (requestedItems.length === 0) {
      requestedItems = [cleanInput.slice(0, 140)];
    }

    const logOutcome = await logUnmatchedOrSupplyRequestToLedger(config, {
      operativeName,
      workerRecord: resolvedWorkerRecord,
      siteRecord: resolvedSiteRecord,
      itemsRequested: requestedItems,
      rawTranscript: cleanInput,
      tag: 'SUPPLY / CONSUMABLE REQUEST',
      priority: urgency,
      airtableWriteWithAutoDrop
    });

    // Live WhatsApp Fan-Out to Central Warehouse / Supervisor / Executive Leadership
    const notifiedTeam = await fanOutSupplyOrLowStockAlert(config, {
      existingAssignmentId: logOutcome.recordId || null,
      operativeName,
      speakerPhone,
      siteRecord: resolvedSiteRecord,
      itemsList: requestedItems,
      urgency,
      titlePrefix: resolvedSiteRecord?.fields?.['Site Name'] === 'Factory' ? 'Orillia Shop Supply Alert' : 'Field / Shop Supply Request',
      rawNote: cleanInput,
      workersPool: workers
    });

    const siteLine = resolvedSiteRecord?.fields?.['Site Name']
      ? `\n📍 *Site / Location:* ${resolvedSiteRecord.fields['Site Name']}`
      : '';
    const fanOutLine = notifiedTeam.length > 0
      ? `\n📣 *Dispatched To:* Warehouse & Supervisors (${notifiedTeam.length} notified)`
      : '';

    if (!logOutcome.ok) {
      return await reply(
        `⚠️ Dispatched your request (${requestedItems.join(', ')}) to Warehouse/Supervisors, though Airtable \`Daily Assignments\` could not be written right now.`
      );
    }

    return await reply(
      `🧰 *TITAN OS | SUPPLY REQUEST DISPATCHED*\n` +
      `──────────────────────────────\n` +
      `👤 *Requested By:* ${operativeName}${siteLine}\n` +
      `${requestedItems.map(item => `• *${item}*`).join('\n')}${fanOutLine}\n` +
      `──────────────────────────────\n` +
      `✅ Logged to \`Daily Assignments\` & broadcast for claimable procurement.`
    );
  } catch (err) {
    console.error('[Spoken Supply Request Error]:', err.message);
    return await reply(`⚠️ Could not log supply request: ${err.message}`);
  }
}

async function handleSpokenInventoryUpdate(config, rawTranscript, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  const operativeName = sanitizeLogisticsUtf8(callerIdentity?.name || 'Operative');
  const speakerPhone = String(callerIdentity?.phone || dispatchTarget || '').replace(/\D/g, '');

  try {
    const cleanInput = String(rawTranscript || '').trim();
    if (!cleanInput) {
      return await reply(`🎙️ I didn't catch any item counts in that message. Tell me the item and quantity (e.g., *"Completed 4 upper mesh, 2 big mesh"* or *"Bottom steel is 6, top steel galvanized is 8"*).`);
    }

    const [items, workers, sites] = await Promise.all([
      refreshInventoryCache(config, true),
      getWorkersLookup(config, false),
      getSitesLookup(config, false)
    ]);

    if (!items || items.length === 0) {
      return await reply(`⚠️ Cannot update inventory: Airtable returned 0 SKUs.`);
    }

    let resolvedWorkerRecord = callerIdentity?.workerRecord || null;
    if (!resolvedWorkerRecord?.id && operativeName && operativeName !== 'Operative') {
      resolvedWorkerRecord = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      ) || null;
    }

    let resolvedSiteRecord = callerIdentity?.activeSite || callerIdentity?.siteRecord || null;
    if (!resolvedSiteRecord?.id && sites.length > 0) {
      resolvedSiteRecord = resolveFactoryOrMentionedSite(sites, cleanInput, resolvedWorkerRecord, callerIdentity);
    }

    const perms = evaluateInventoryWritePermissions(resolvedWorkerRecord, callerIdentity);

    await reply(`⏳ Reconciling inventory & USPA shop ledger (${items.length} SKUs)...`);

    const compactCatalog = items.map(rec => {
      const name = getSkuName(rec);
      const packQty = extractPackQtyFromName(name);
      const entry = {
        id: rec.id,
        name,
        cat: rec.fields?.['Category'] || '',
        qty: isSkuUncounted(rec) ? null : getQtyOnHandValue(rec)
      };
      if (packQty) entry.kit_contains_pieces = packQty;
      return entry;
    });

    const prompt = `You are the Titan OS Warehouse & Fabrication Ledger Scribe for Bounce Padel (supports English, Swahili, Spanish, Canadian French, Punjabi, and Hindi).
Operative: ${operativeName}
Spoken/Text Update: "${cleanInput}"

Match every physical stock update or completed welded/fabricated piece to the closest SKU in the Master Inventory Catalog below (OR to an explicit USPA 8-piece code if named), AND capture any consumable/tool/supply requests separately.
Catalog JSON:
${JSON.stringify(compactCatalog)}

Rules:
1. Determine the exact operation for each matched SKU:
  - "set": The operative is stating a physical yard count on hand (e.g., "We have 15 panes of glass", "Counted 40 LED lights", "top steel galvanized is at 12", "side mesh is 8", "Zero base plates left").
  - "add": The operative received, fabricated, welded, built, completed, or added stock (e.g., "Completed 1 upper mesh, 2 lower mesh", "Added 10 base plates", "Built 4 corners", "Welded 6 upper mesh", "Welded 4 light posts"). Note: "lower mesh" maps to "side mesh (lower mesh)" if present.
  - "subtract": The operative used, consumed, shipped, or pulled stock (e.g., "Used 2 kits of Mapei PU glue", "Pulled 2 rolls of green Mondo turf", "Sent 1 Super Panoramic steel kit").
2. USPA 8-PIECE DIRECT WELD CODES (IF NO EXACT CATALOG SKU MATCHES):
  - If the operative explicitly reports welding/completing USPA sub-assemblies by blueprint code ("P1 glass frames", "P2 small mesh", "P3 large mesh", "P4 entrance mesh", "S6 truss halves", "C3 heavy columns", "C2 side columns", "D12 light posts"), put them in "uspa_direct_pieces": [{"code": "P1|P2|P3|P4|S6|C3|C2|D12", "pieces": number}] and do NOT list them in "unmatched_mentions".
3. CONSUMABLE / TOOL / SUPPLY REQUESTS ("Be Water" Rule):
  - If the operative asks for or says they need/are low on consumables, binding wire, MIG wire, shielding gas, shop supplies, fuel/gas, blades, grinding discs, metal tabs, drills, or tools (e.g., "Welded 6 P1 glass frames and need MIG wire", "we need more grinding discs and tabs", "almost running out of binding wire"), DO NOT guess a stock subtraction—list those items in "supply_requests" so they are logged to Daily Assignments and dispatched to Warehouse.
4. KIT-PACK ("QTY X") CONVERSION RULE:
  - Several SKUs have "kit_contains_pieces" (e.g., "CONS - Silicone Clear - QTY 16 - Tubes" has kit_contains_pieces=16; "INV - STL - QTY 4 - Light Posts" has kit_contains_pieces=4).
  - If the operative explicitly specifies individual pieces/tubes/posts that are a multiple of kit_contains_pieces (e.g., "32 tubes of clear silicone" on QTY 16, or "4 light posts" on QTY 4), divide by kit_contains_pieces to output the kit count (e.g., 2 or 1) and explain briefly in "conversion_note" (e.g., "4 posts = 1 kit of 4").
  - If the operative says "kits", "packs", "sets", "boxes", or just a raw number during a physical count (e.g., "Mapei glue is 16", "Silicone clear is 4"), DO NOT divide—use the exact number stated.
5. SPOKEN WALK-THROUGH & WELDER SKUs: Pay close attention to short-name SKUs in the catalog such as "side mesh (lower mesh)", "upper mesh", "bottom steel", "top steel", "top steel galvanized", "lights", and "FAB - Base plates".
6. Distinguish carefully between standard SKUs and "- Hurricane" SKUs (only select Hurricane if the user mentions Hurricane).
7. For generic "12mm glass" panes on standard builds, prefer "INV - 12mm Glass - Super Panoramic Padel Court" unless specified otherwise.
8. Ignore fleet trailers or glass movers (those belong in Equipment, not Inventory).
9. Return STRICTLY JSON:
{
  "updates": [
    {
      "record_id": "exact id from Catalog JSON",
      "sku_name": "exact name from Catalog JSON",
      "operation": "set|add|subtract",
      "amount": number,
      "conversion_note": "string or null"
    }
  ],
  "uspa_direct_pieces": [
    {
      "code": "P1|P2|P3|P4|S6|C3|C2|D12",
      "pieces": number
    }
  ],
  "supply_requests": ["any consumable, MIG wire, binding wire, tool, gas, disc, blade, drill, or tab requested"],
  "unmatched_mentions": ["any stock/fabrication item mentioned that had no plausible SKU or USPA piece match"]
}`;

    const parsed = await callGeminiLogisticsJson(config, prompt);
    const updates = Array.isArray(parsed?.updates) ? parsed.updates : [];
    const uspaDirectPieces = Array.isArray(parsed?.uspa_direct_pieces) ? parsed.uspa_direct_pieces : [];
    const supplyRequests = Array.isArray(parsed?.supply_requests) ? parsed.supply_requests.filter(Boolean) : [];
    const unmatched = Array.isArray(parsed?.unmatched_mentions) ? parsed.unmatched_mentions.filter(Boolean) : [];

    let supplyLogRes = { ok: false, recordId: null };
    if (supplyRequests.length > 0) {
      supplyLogRes = await logUnmatchedOrSupplyRequestToLedger(config, {
        operativeName,
        workerRecord: resolvedWorkerRecord,
        siteRecord: resolvedSiteRecord,
        itemsRequested: supplyRequests,
        rawTranscript: cleanInput,
        tag: 'SUPPLY / CONSUMABLE REQUEST',
        priority: 'High',
        airtableWriteWithAutoDrop
      });
      await fanOutSupplyOrLowStockAlert(config, {
        existingAssignmentId: supplyLogRes.recordId || null,
        operativeName,
        speakerPhone,
        siteRecord: resolvedSiteRecord,
        itemsList: supplyRequests,
        urgency: 'High',
        titlePrefix: 'Supply / Consumable Request',
        rawNote: cleanInput,
        workersPool: workers
      });
    }

    let unmatchedLogRes = { ok: false, recordId: null };
    if (unmatched.length > 0) {
      unmatchedLogRes = await logUnmatchedOrSupplyRequestToLedger(config, {
        operativeName,
        workerRecord: resolvedWorkerRecord,
        siteRecord: resolvedSiteRecord,
        itemsRequested: unmatched,
        rawTranscript: cleanInput,
        tag: 'UNMAPPED SKU / SHOP INTAKE NOTE',
        priority: 'Low',
        airtableWriteWithAutoDrop
      });
    }

    const appliedLines = [];
    const fabricatedItems = [];
    const bridgedUspaPieces = [];
    const lowStockWarnings = [];
    const lowStockPlainItems = [];
    const blockedByRoleLines = [];
    const failedLines = [];

    // Seed any direct USPA blueprint piece codes (`P1`, `S6`, `C3`, etc.) extracted by Gemini
    for (const dp of uspaDirectPieces) {
      const codeUpper = String(dp?.code || '').trim().toUpperCase();
      const qtyNum = Math.round(Number(dp?.pieces || 0));
      if (!codeUpper || !Number.isFinite(qtyNum) || qtyNum <= 0) continue;
      if (!perms.canFabricationAdd) {
        blockedByRoleLines.push(`${codeUpper} (add requires Fabrication or Central Warehouse pill)`);
        continue;
      }
      const recipeHit = Object.values(USPA_STANDARD_COURT_PIECE_RECIPE).find(r => r.code === codeUpper);
      if (recipeHit) {
        bridgedUspaPieces.push({
          pieceKey: recipeHit.key,
          code: recipeHit.code,
          label: recipeHit.label,
          perCourt: recipeHit.perCourt,
          piecesAdded: qtyNum,
          unwrapNote: null
        });
      }
    }

    for (const u of updates) {
      const targetRec = items.find(r => r.id === u.record_id) ||
                        items.find(r => getSkuName(r).toLowerCase() === String(u.sku_name || '').trim().toLowerCase());

      if (!targetRec) {
        failedLines.push(`${u.sku_name || u.record_id} (Record not found)`);
        continue;
      }

      const skuLabel = getSkuName(targetRec);
      const op = String(u.operation || 'set').toLowerCase();

      if ((op === 'set' || op === 'subtract') && !perms.canSetOrSubtract) {
        blockedByRoleLines.push(`${skuLabel} (${op} requires Central Warehouse and Inventory pill)`);
        continue;
      }
      if (op === 'add' && !perms.canFabricationAdd) {
        blockedByRoleLines.push(`${skuLabel} (add requires Fabrication or Central Warehouse and Inventory pill)`);
        continue;
      }

      const amt = Math.round(Number(u.amount) * 100) / 100;
      if (!Number.isFinite(amt) || amt < 0) continue;

      // V6.5.7 Section 1C Bridge: Intercept `operation === "add"` on legacy welded sub-SKUs
      // and route into USPA 8-Piece Shop Accumulator (keeping `set`/`subtract` yard counts in Inventory!)
      if (op === 'add') {
        const mappedUspa = mapInventorySkuToUspaPieceCode(skuLabel, amt, u.conversion_note || '', cleanInput);
        if (mappedUspa) {
          bridgedUspaPieces.push(mappedUspa);
          const pieceRate = getFabricationPieceRate(targetRec);
          const lineCredit = pieceRate > 0 ? Number((amt * pieceRate).toFixed(2)) : 0;
          fabricatedItems.push({
            skuName: `${mappedUspa.code} (${skuLabel})`,
            qty: mappedUspa.piecesAdded,
            rate: pieceRate,
            credit: lineCredit
          });
          continue;
        }
      }

      const qtyKey = getQtyOnHandFieldKey(targetRec);
      const wasUncounted = isSkuUncounted(targetRec);
      const prevQty = getQtyOnHandValue(targetRec);

      let nextQty = prevQty;
      if (op === 'add') nextQty = Math.round((prevQty + amt) * 100) / 100;
      else if (op === 'subtract') nextQty = Math.max(0, Math.round((prevQty - amt) * 100) / 100);
      else nextQty = Math.max(0, amt);

      // CRITICAL SCHEMA GUARD: Write ONLY 'Quantity on hand' on Inventory (never write formula 'Available')
      const writeOk = await patchAirtableRecordSafe(
        config,
        'Inventory',
        targetRec.id,
        { [qtyKey]: nextQty },
        airtableWriteWithAutoDrop
      );

      if (writeOk) {
        if (targetRec.fields) targetRec.fields[qtyKey] = nextQty;
        fireQboInventorySyncAsync(config, targetRec, nextQty, airtableWriteWithAutoDrop);

        let pieceSuffix = '';
        if (op === 'add') {
          const pieceRate = getFabricationPieceRate(targetRec);
          const lineCredit = pieceRate > 0 ? Number((amt * pieceRate).toFixed(2)) : 0;
          fabricatedItems.push({
            skuName: skuLabel,
            qty: amt,
            rate: pieceRate,
            credit: lineCredit
          });
          if (lineCredit > 0) {
            pieceSuffix = ` _(+$${lineCredit.toFixed(2)} piece credit)_`;
          }
        }

        const prevLabel = wasUncounted ? 'Uncounted' : String(prevQty);
        const deltaBadge = op === 'add' ? `(+${amt})` : (op === 'subtract' ? `(-${amt})` : `(count set)`);
        const convSuffix = u.conversion_note ? ` _[${u.conversion_note}]_` : '';
        appliedLines.push(`• *${skuLabel}:* ${prevLabel} ➡️ *${nextQty}* ${deltaBadge}${convSuffix}${pieceSuffix}`);

        // Exclude optional `FAB - Base plates` from red low/zero-stock tripwire fan-out (V6.5.7 Section 1C)
        if (!isOptionalBasePlateSku(targetRec) && nextQty <= 2 && (op === 'subtract' || nextQty === 0)) {
          lowStockWarnings.push(`• *${skuLabel}:* *${nextQty}* remaining`);
          lowStockPlainItems.push(`${skuLabel} (${nextQty} left)`);
        }
      } else {
        failedLines.push(skuLabel);
      }
    }

    // Forward any intercepted USPA welded sub-assemblies to the 8-Piece Accumulator
    let uspaBridgeResult = { delegated: false, summaryLines: [], accumulatorCardDispatched: false };
    if (bridgedUspaPieces.length > 0) {
      uspaBridgeResult = await forwardInterceptedUspaPiecesToAccumulator(config, {
        bridgedPieces: bridgedUspaPieces,
        rawTranscript: cleanInput,
        dispatchTarget,
        sendFn,
        callerIdentity,
        workerRecord: resolvedWorkerRecord,
        airtableWriteWithAutoDrop
      });
    }

    if (appliedLines.length > 0) {
      refreshInventoryCache(config, true).catch(() => {});
    }

    if (lowStockPlainItems.length > 0) {
      fanOutSupplyOrLowStockAlert(config, {
        operativeName,
        speakerPhone,
        siteRecord: resolvedSiteRecord,
        itemsList: lowStockPlainItems,
        urgency: 'High',
        titlePrefix: 'Low / Zero Stock Tripwire',
        rawNote: cleanInput,
        workersPool: workers
      }).catch(() => {});
    }

    if (appliedLines.length === 0 && bridgedUspaPieces.length === 0) {
      if (blockedByRoleLines.length > 0) {
        await logUnmatchedOrSupplyRequestToLedger(config, {
          operativeName,
          workerRecord: resolvedWorkerRecord,
          siteRecord: resolvedSiteRecord,
          itemsRequested: blockedByRoleLines,
          rawTranscript: cleanInput,
          tag: 'PENDING INVENTORY COUNT (NEEDS WAREHOUSE APPROVAL)',
          priority: 'Medium',
          airtableWriteWithAutoDrop
        });
        return await reply(
          `🔒 *Inventory Override Restricted*\n` +
          `Direct stock overrides (\`set\` / \`subtract\`) are restricted to *Central Warehouse and Inventory* (Bob / Morris).\n` +
          `Logged your note to \`Daily Assignments\` so nothing is lost.`
        );
      }

      if (supplyRequests.length > 0) {
        return await reply(
          `🧰 *TITAN OS | SUPPLY REQUEST DISPATCHED*\n` +
          `──────────────────────────────\n` +
          `👤 *Requested By:* ${operativeName}\n` +
          `${supplyRequests.map(s => `• *${s}*`).join('\n')}\n` +
          `──────────────────────────────\n` +
          `${supplyLogRes.ok ? '✅ Logged to `Daily Assignments` & broadcast to Warehouse/Supervisors.' : '⚠️ Broadcast sent, though `Daily Assignments` could not be written.'}`
        );
      }

      if (failedLines.length > 0) {
        return await reply(`❌ Airtable rejected the inventory update for: ${failedLines.join(', ')}.`);
      }

      const unmatchedHint = unmatched.length > 0
        ? `\nLogged unmapped phrase(s) to \`Daily Assignments\` so nothing is lost: _${unmatched.join(', ')}_`
        : '';
      return await reply(
        `⚠️ *No Exact Inventory SKU Matched*\nI heard: *"${cleanInput}"*${unmatchedHint}\n\nTry naming the item closer to its ledger title (e.g., *"P1 glass frames"*, *"upper mesh"*, *"side mesh (lower mesh)"*, *"top steel"*, *"bottom steel"*, or *"12mm Super Panoramic Glass"*).`
      );
    }

    const totalPieceCredit = await logFabricationOutputAndCreditsToLedger(
      config,
      operativeName,
      resolvedWorkerRecord,
      fabricatedItems,
      airtableWriteWithAutoDrop
    );

    // If `server.js` `handleUspaShopPieceAccumulator` already sent its full 8-piece progress card AND there were
    // no separate Inventory SKU mutations, only send a concise companion confirmation if supply requests were also dispatched.
    if (uspaBridgeResult.accumulatorCardDispatched && appliedLines.length === 0) {
      if (supplyRequests.length > 0) {
        return await reply(
          `🧰 *Supply Request Also Dispatched:* ${supplyRequests.join(', ')}\n` +
          `✅ Broadcast to Central Warehouse & Supervisors.`
        );
      }
      return true;
    }

    const allConfirmationLines = [
      ...appliedLines,
      ...(uspaBridgeResult.summaryLines || [])
    ];

    const pieceCreditBlock = totalPieceCredit > 0
      ? `\n💰 *Fabrication Piece Credit Logged (${operativeName}):* $${totalPieceCredit.toFixed(2)} CAD`
      : (fabricatedItems.length > 0 ? `\n🔨 *Fabrication Intake Logged:* Recorded to \`Daily Assignments\`` : '');
    const supplyBlock = supplyRequests.length > 0
      ? `\n🧰 *Supply Request Dispatched:* ${supplyRequests.join(', ')}`
      : '';
    const reorderBlock = lowStockWarnings.length > 0
      ? `\n🔴 *LOW / ZERO STOCK ALERT (Warehouse Notified):*\n${lowStockWarnings.join('\n')}`
      : '';
    const roleBlockedFooter = blockedByRoleLines.length > 0
      ? `\n🔒 *Skipped (Requires Warehouse Pill):* ${blockedByRoleLines.join(', ')}`
      : '';
    const unmatchedFooter = unmatched.length > 0
      ? `\n📝 *Logged Unmapped Phrase(s) to Daily Assignments:* ${unmatched.join(', ')}${unmatchedLogRes.ok ? '' : ' (local note)'}`
      : '';
    const failedFooter = failedLines.length > 0
      ? `\n⚠️ *Failed Write:* ${failedLines.join(', ')}`
      : '';

    const totalCountLabel = allConfirmationLines.length;
    const receiptCard =
      `📦 *TITAN OS | LEDGER UPDATED (${totalCountLabel} ${totalCountLabel === 1 ? 'Entry' : 'Entries'})*\n` +
      `──────────────────────────────\n` +
      `👤 *Operative:* ${operativeName}\n` +
      `${allConfirmationLines.join('\n')}` +
      `${pieceCreditBlock}${supplyBlock}${reorderBlock}${roleBlockedFooter}${unmatchedFooter}${failedFooter}\n` +
      `──────────────────────────────\n` +
      `✅ Master inventory & USPA fabrication ledger synced.`;

    return await reply(receiptCard);
  } catch (err) {
    console.error('[Inventory Update Error]:', err.message);
    return await reply(
      `⚠️ *Inventory Update Interrupted*\nHeard: *"${String(rawTranscript || '').slice(0, 140)}"*\nReason: ${err.message}\n\nPlease repeat the item and quantity.`
    );
  }
}

/**
 * Unified Zero-UI Inventory Router (`handleInventoryMessage`) called by `server.js` V6.5.7:
 * Automatically classifies whether the caller is:
 * 1. Signing off or triggering the Orillia Pre-Paint 3-Point Welders' QC Gate (`handleOrilliaPrePaintQcGate`)
 * 2. Asking for the V1 Fabrication & Funded BPC Backlog Report (`handleSpokenFabricationReport`)
 * 3. Requesting consumables / binding wire / MIG wire / shop tools (`handleSpokenSupplyRequest`)
 * 4. Reporting physical counts, USPA 8-piece welded intake (including mixed weld + supply notes!), or stock pulls (`handleSpokenInventoryUpdate`)
 * 5. Querying current stock levels or the Weekly Count / Shortage Radar (`handleSpokenInventorySnapshot`)
 */
async function handleInventoryMessage(
  config,
  rawText,
  callerIdentity = null,
  dispatchTarget = '',
  sendFn = null,
  airtableWriteWithAutoDrop = null
) {
  const txt = String(rawText || '').trim();
  const lower = txt.toLowerCase();

  if (
    typeof handleOrilliaPrePaintQcGate === 'function' &&
    /\b(?:pre[-\s]?paint\s+qc|ready\s+for\s+(?:paint|jfab|galvaniz(?:ing|er))|qc\s+(?:gate|check)\s+(?:for\s+)?(?:paint|steel|court)|corner\s+tabs?\s+6|holes?\s+facing\s+up|rivnuts?\s+verified)\b/i.test(lower)
  ) {
    return await handleOrilliaPrePaintQcGate(config, txt, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (/\b(?:fab(?:rication)?\s+report|bpc\s+backlog|weld(?:ing)?\s+pace|shop\s+output\s+report)\b/i.test(lower)) {
    return await handleSpokenFabricationReport(config, dispatchTarget, sendFn);
  }

  if (/\b(?:bookkeeping\s+inventory|month[-\s]*end\s+inventory|inventory\s+valuation)\b/i.test(lower)) {
    return await handleBookkeepingInventoryDigest(config, dispatchTarget, sendFn);
  }

  const isPureQuestion =
    txt.endsWith('?') ||
    /^(?:what|how\s+many|how\s+much|show|list|check|give\s+me|can\s+i\s+have|do\s+we\s+have|where\s+are)\b/i.test(lower) ||
    /\b(?:inventory\s+list|stock\s+levels?|weekly\s+count|uncounted|low\s+stock|out\s+of\s+stock|shortage\s+radar)\b/i.test(lower);

  if (isPureQuestion) {
    return await handleSpokenInventorySnapshot(config, txt, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop);
  }

  const hasMutationOrUspaPieceSignal =
    /\b(?:completed|welded|built|fabricated|added|received|used|pulled|shipped|consumed|counted|set\s+to)\b/i.test(lower) ||
    /\b(?:is\s+at|is|are|=)\s*\d+\b/i.test(lower) ||
    /\b\d+\s*(?:x\s*)?(?:p1|p2|p3|p4|s6|c2|c3|d12|glass\s+frames?|upper\s+mesh|lower\s+mesh|side\s+mesh|big\s+mesh|small\s+mesh|truss\s+hal(?:f|ves)|heavy\s+columns?|side\s+columns?|light\s+posts?|top\s+steel|bottom\s+steel|base\s+plates?|panes?|rolls?|kits?|lights?|tubes?|tubs?)\b/i.test(lower);

  const isPureSupplyRequest =
    /\b(?:we\s+need|i\s+need|need\s+more|need\s+mig|need\s+wire|need\s+gas|almost\s+running\s+out|running\s+low\s+on|running\s+out\s+of|out\s+of\s+(?:binding\s+wire|mig\s+wire|welding\s+wire|shielding\s+gas|grinding|cutting|blades?|discs?|wire|gas|gloves|tabs|rivnuts?|end\s+caps?)|order\s+more|buy\s+more)\b/i.test(lower) &&
    !hasMutationOrUspaPieceSignal;

  if (isPureSupplyRequest) {
    return await handleSpokenSupplyRequest(config, txt, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (hasMutationOrUspaPieceSignal) {
    return await handleSpokenInventoryUpdate(config, txt, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop);
  }

  return await handleSpokenInventorySnapshot(config, txt, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop);
}

async function handleInventoryQuery(config, rawText, dispatchTarget, sendFn) {
  return await handleSpokenInventorySnapshot(config, rawText, dispatchTarget, sendFn, null, config?.airtableWriteWithAutoDrop || null);
}

// ====================================================================
// 3. ORILLIA PRE-PAINT 3-POINT QC GATE & SHOP EQUIPMENT BREAKDOWN SPLIT
// ====================================================================

/**
 * Orillia Pre-Paint 3-Point Welders' QC Gate:
 * Prevents the top 3 historical shop-to-field escapes before raw steel leaves Orillia for
 * JFab powder-coat or Cambridge galvanizing:
 *   1. Corner tabs welded at exact 6" center spacing
 *   2. Upper & lower frame holes oriented facing UP
 *   3. Indoor vs. Outdoor rivnut & galvanizing spec verified against target build
 * Uses `'Task Category': 'Logistics'` so `Daily Assignments` writes succeed on pass 1
 * with zero HTTP 422 auto-drop noise and zero collision with field court maintenance.
 */
async function handleOrilliaPrePaintQcGate(
  config,
  rawTranscript,
  dispatchTarget,
  sendFn,
  callerIdentity,
  airtableWriteWithAutoDrop
) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  const operativeName = sanitizeLogisticsUtf8(callerIdentity?.name || 'Fabrication Crew');
  const speakerPhone = String(callerIdentity?.phone || dispatchTarget || '').replace(/\D/g, '');

  try {
    const cleanInput = String(rawTranscript || '').trim();
    const [workers, sites] = await Promise.all([
      getWorkersLookup(config, false),
      getSitesLookup(config, false)
    ]);

    let resolvedWorkerRecord = callerIdentity?.workerRecord || null;
    if (!resolvedWorkerRecord?.id && operativeName && operativeName !== 'Fabrication Crew') {
      resolvedWorkerRecord = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      ) || null;
    }

    const factorySite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === 'factory') || null;
    const siteCatalog = sites
      .filter(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() !== 'executive leadership')
      .map(s => ({
        id: s.id,
        name: String(s.fields?.['Site Name'] || s.id).trim(),
        model: String(s.fields?.['Model Type'] || '').trim(),
        color: String(s.fields?.['Steel Color'] || '').trim()
      }));

    const prompt = `You are the Orillia Fabrication Pre-Paint Quality Gate for Bounce Padel.
Operative: ${operativeName}
Message: "${cleanInput}"
Known Courts: ${JSON.stringify(siteCatalog)}

Evaluate whether the operative is marking a fabricated padel court steel batch ready for paint (JFab) or galvanizing (Cambridge), and check whether they confirmed the 3 mandatory Pre-Paint QC checks:
1. Corner tabs verified at 6" center
2. Upper & lower frame holes facing UP
3. Indoor vs. Outdoor rivnut / galvanizing spec verified

Note: If the operative explicitly says "all 3 QC checks passed", "pre-paint QC passed", "verified tabs, holes up, and rivnuts", or confirms all three items, mark all three booleans true. If they simply say "Court steel is ready for paint" without mentioning the 3 checks, set unmentioned booleans to false so Titan prompts them to verify before loading the trailer.

Return STRICTLY JSON:
{
  "batch_or_court_label": "Court name, Kit #, or batch label (e.g. 'Court Batch #4' or matched court name)",
  "matched_site_id": "exact id from Known Courts if a specific customer court was named, else null",
  "destination_stage": "JFab Powder-Coat | Cambridge Galvanizing | Paint / Dispatch",
  "paint_color": "Black | White | Navy | Galvanized | Unspecified",
  "tabs_6in_verified": boolean,
  "holes_facing_up_verified": boolean,
  "rivnut_spec_verified": boolean,
  "notes_or_missing_items": "any spoken caveats (e.g. 'still waiting on 2 entrance plates') or ''"
}`;

    let qc = {
      batch_or_court_label: 'Orillia Steel Batch',
      matched_site_id: null,
      destination_stage: /galvaniz|cambridge/i.test(cleanInput) ? 'Cambridge Galvanizing' : 'JFab Powder-Coat',
      paint_color: 'Unspecified',
      tabs_6in_verified: /\b(?:all\s+3|qc\s+passed|tabs?\s+(?:at\s+)?6|corner\s+tabs?\s+(?:ok|good|verified|checked))\b/i.test(cleanInput),
      holes_facing_up_verified: /\b(?:all\s+3|qc\s+passed|holes?\s+(?:facing\s+)?up)\b/i.test(cleanInput),
      rivnut_spec_verified: /\b(?:all\s+3|qc\s+passed|rivnuts?\s+(?:ok|good|verified|checked|installed))\b/i.test(cleanInput),
      notes_or_missing_items: ''
    };

    try {
      const parsed = await callGeminiLogisticsJson(config, prompt);
      if (parsed && typeof parsed === 'object') {
        qc = {
          ...qc,
          ...parsed,
          tabs_6in_verified: Boolean(parsed.tabs_6in_verified || qc.tabs_6in_verified),
          holes_facing_up_verified: Boolean(parsed.holes_facing_up_verified || qc.holes_facing_up_verified),
          rivnut_spec_verified: Boolean(parsed.rivnut_spec_verified || qc.rivnut_spec_verified)
        };
      }
    } catch (aiErr) {
      console.warn('[Orillia Pre-Paint QC AI Fallback]:', aiErr.message);
    }

    // Strict site isolation: only bind a customer court if explicitly matched in the message (never inherit stale session bindings)
    const targetSite = (qc.matched_site_id && sites.find(s => s.id === qc.matched_site_id)) || factorySite || null;
    const isOutdoorTarget = targetSite && String(targetSite.fields?.['Model Type'] || '').toLowerCase().includes('outdoor');
    const allThreePassed = Boolean(qc.tabs_6in_verified && qc.holes_facing_up_verified && qc.rivnut_spec_verified);
    const todayIso = getTorontoLogisticsDateIso();

    if (!allThreePassed) {
      await createAirtableRecordWithIdSafe(config, 'Daily Assignments', {
        'Date': todayIso,
        'Assignment Type': 'Service',
        'Task Category': 'Logistics',
        'Status': 'Open',
        'Priority': 'High',
        ...(resolvedWorkerRecord?.id ? { 'Worker': [resolvedWorkerRecord.id] } : {}),
        ...(targetSite?.id ? { 'Sites': [targetSite.id] } : {}),
        'Notes': `[JFAB CRATE GATE / ORILLIA PRE-PAINT HOLD] Ready=false | ${operativeName} (${qc.batch_or_court_label} -> ${qc.destination_stage}): Pending 3-Point Pre-Paint QC confirmation. Raw: "${cleanInput.slice(0, 200)}"`
      }, airtableWriteWithAutoDrop);

      const c1 = qc.tabs_6in_verified ? '✅' : '⬜';
      const c2 = qc.holes_facing_up_verified ? '✅' : '⬜';
      const c3 = qc.rivnut_spec_verified ? '✅' : '⬜';
      const outdoorWarn = isOutdoorTarget
        ? `\n⚠️ *Outdoor BPC Build:* Confirm top steel is routed for *Galvanizing* before powder-coat!`
        : '';

      return await reply(
        `🛡️ *TITAN OS | ORILLIA PRE-PAINT 3-POINT QC GATE*\n` +
        `──────────────────────────────\n` +
        `🏗️ *Batch / Court:* *${qc.batch_or_court_label}*\n` +
        `🚛 *Next Stage:* ${qc.destination_stage}${qc.paint_color && qc.paint_color !== 'Unspecified' ? ` (${qc.paint_color})` : ''}${outdoorWarn}\n` +
        `──────────────────────────────\n` +
        `${c1} *1. Corner Tabs:* Welded & verified at *6" center*\n` +
        `${c2} *2. Frame Drainage / Orientation:* Upper & lower holes *facing UP*\n` +
        `${c3} *3. Fastener Spec:* Indoor vs. Outdoor *rivnuts verified*\n` +
        `──────────────────────────────\n` +
        `🎙️ _Reply *"Pre-paint QC passed on ${qc.batch_or_court_label} — tabs 6 inch, holes up, rivnuts verified"* to release for transport._`
      );
    }

    recordLogisticsMetric('readiness_checks', 1);
    const caveatSuffix = qc.notes_or_missing_items
      ? ` | Caveat: ${qc.notes_or_missing_items}`
      : '';
    const logRes = await createAirtableRecordWithIdSafe(config, 'Daily Assignments', {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Status': 'Open',
      'Priority': 'High',
      ...(resolvedWorkerRecord?.id ? { 'Worker': [resolvedWorkerRecord.id] } : {}),
      ...(targetSite?.id ? { 'Sites': [targetSite.id] } : {}),
      'Notes': `[ORILLIA PRE-PAINT QC PASSED] ${operativeName}: ${qc.batch_or_court_label} cleared 3/3 Pre-Paint QC -> Ready for ${qc.destination_stage} (${qc.paint_color || 'Standard'})${caveatSuffix}`
    }, airtableWriteWithAutoDrop);

    const notified = await fanOutSupplyOrLowStockAlert(config, {
      existingAssignmentId: logRes.recordId || null,
      operativeName,
      speakerPhone,
      siteRecord: targetSite,
      itemsList: [
        `${qc.batch_or_court_label} — Cleared 3/3 Pre-Paint QC (6" tabs, holes UP, rivnuts)`,
        `Ready for ${qc.destination_stage}${qc.paint_color && qc.paint_color !== 'Unspecified' ? ` (${qc.paint_color})` : ''}`
      ],
      urgency: 'High',
      titlePrefix: 'Pre-Paint QC Cleared (Ready to Haul)',
      rawNote: qc.notes_or_missing_items || cleanInput,
      workersPool: workers
    });

    return await reply(
      `✅ *TITAN OS | ORILLIA PRE-PAINT QC CLEARED (3/3)*\n` +
      `──────────────────────────────\n` +
      `🏗️ *Batch / Court:* *${qc.batch_or_court_label}*\n` +
      `🚛 *Cleared For:* ${qc.destination_stage}${qc.paint_color && qc.paint_color !== 'Unspecified' ? ` (${qc.paint_color})` : ''}\n` +
      `• ✅ Corner tabs verified at 6" center\n` +
      `• ✅ Upper & lower frame holes facing UP\n` +
      `• ✅ Indoor/Outdoor rivnut spec verified\n` +
      (qc.notes_or_missing_items ? `⚠️ *Note:* ${qc.notes_or_missing_items}\n` : '') +
      (notified.length > 0 ? `📣 *Transport Alerted:* ${notified.length} Supervisor/Warehouse lead(s)\n` : '') +
      `──────────────────────────────\n` +
      `🟢 Released for flatbed loading.`
    );
  } catch (err) {
    console.error('[Orillia Pre-Paint QC Gate Error]:', err.message);
    return await reply(`⚠️ Could not process Pre-Paint QC Gate: ${err.message}`);
  }
}

/**
 * Shop / Facility Equipment Breakdown Handler (Orillia Forklift, MIG Welder, Band Saw, Compressor, Pressure Pipe):
 * Keeps shop machinery repairs isolated from field padel court maintenance so `@Maintenance`
 * (9 field turf/glass techs) is never spammed when the Orillia forklift or welder needs service.
 * Uses `'Task Category': 'Logistics'` + `[SHOP_EQUIPMENT_MAINTENANCE]` tag so `Daily Assignments`
 * writes succeed on pass 1 without HTTP 422 auto-drop noise and never match field court maintenance.
 */
async function handleShopEquipmentBreakdownReport(
  config,
  rawTranscript,
  boundSite,
  callerIdentity,
  dispatchTarget,
  sendFn,
  airtableWriteWithAutoDrop
) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  const operativeName = sanitizeLogisticsUtf8(callerIdentity?.name || 'Shop Operative');
  const speakerPhone = String(callerIdentity?.phone || dispatchTarget || '').replace(/\D/g, '');
  recordLogisticsMetric('equipment_updates', 1);

  try {
    const cleanInput = String(rawTranscript || '').trim();
    const [assets, sites, workers] = await Promise.all([
      refreshEquipmentCache(config, true),
      getSitesLookup(config, false),
      getWorkersLookup(config, false)
    ]);

    const factorySite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === 'factory') || boundSite || null;
    let resolvedWorkerRecord = callerIdentity?.workerRecord || null;
    if (!resolvedWorkerRecord?.id && operativeName) {
      resolvedWorkerRecord = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      ) || null;
    }

    const lower = cleanInput.toLowerCase();
    const matchedAsset = assets.find(a => {
      const aName = String(a.fields?.['Asset Name'] || a.fields?.['Name'] || '').trim().toLowerCase();
      return aName.length >= 4 && (lower.includes(aName) || (aName.includes('forklift') && lower.includes('forklift')) || (aName.includes('trailer') && lower.includes('trailer')));
    }) || null;

    const todayIso = getTorontoLogisticsDateIso();
    if (matchedAsset?.id) {
      await patchAirtableRecordSafe(config, 'Equipment', matchedAsset.id, {
        'Status': 'Needs Service',
        'Last Note': `[SHOP_EQUIPMENT_MAINTENANCE ${todayIso}] ${operativeName}: ${cleanInput.slice(0, 220)}`
      }, airtableWriteWithAutoDrop).catch(() => {});
      refreshEquipmentCache(config, true).catch(() => {});
    }

    const equipLabel = matchedAsset
      ? sanitizeLogisticsUtf8(String(matchedAsset.fields?.['Asset Name'] || matchedAsset.fields?.['Name']).trim())
      : 'Shop / Facility Machinery';

    const logRes = await createAirtableRecordWithIdSafe(config, 'Daily Assignments', {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Status': 'Open',
      'Priority': 'High',
      ...(resolvedWorkerRecord?.id ? { 'Worker': [resolvedWorkerRecord.id] } : {}),
      ...(factorySite?.id ? { 'Sites': [factorySite.id] } : {}),
      'Notes': `[SHOP_EQUIPMENT_MAINTENANCE] ${operativeName} (${equipLabel}): "${cleanInput.slice(0, 260)}"`
    }, airtableWriteWithAutoDrop);

    const notified = await fanOutSupplyOrLowStockAlert(config, {
      existingAssignmentId: logRes.recordId || null,
      operativeName,
      speakerPhone,
      siteRecord: factorySite,
      itemsList: [`${equipLabel} — Out of Service / Needs Repair`],
      urgency: 'High',
      titlePrefix: 'Shop Equipment Breakdown',
      rawNote: cleanInput,
      workersPool: workers
    });

    return await reply(
      `🔧 *TITAN OS | SHOP EQUIPMENT BREAKDOWN LOGGED*\n` +
      `──────────────────────────────\n` +
      `🏭 *Asset:* *${equipLabel}*\n` +
      `👤 *Reported By:* ${operativeName}\n` +
      `📝 *Issue:* "${cleanInput.slice(0, 180)}"\n` +
      (notified.length > 0 ? `📣 *Alerted:* Warehouse & Supervisors (${notified.length} notified — field court techs excluded)\n` : '') +
      `──────────────────────────────\n` +
      `✅ Isolated to Orillia Shop Logistics so it never spams customer court maintenance.`
    );
  } catch (err) {
    console.error('[Shop Equipment Breakdown Error]:', err.message);
    return await reply(`⚠️ Could not log shop equipment issue: ${err.message}`);
  }
}
// === END OF INVENTORY.JS CHUNK 2 OF 3 ===
// === START OF INVENTORY.JS CHUNK 3 OF 3 ===
// ====================================================================
// 3B. SERIALIZED FLEET EQUIPMENT TRACKER & SPOKEN RELOCATION ENGINE
// ====================================================================

async function handleSpokenEquipmentQuery(config, queryText, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  recordLogisticsMetric('inventory_queries', 1);

  try {
    const [assets, sites, workers] = await Promise.all([
      refreshEquipmentCache(config, true),
      getSitesLookup(config, false),
      getWorkersLookup(config, false)
    ]);

    if (!assets || assets.length === 0) {
      return await reply(`🚜 *TITAN OS | FLEET EQUIPMENT*\nNo serialized assets found in the Equipment table.`);
    }

    const siteNameById = new Map();
    sites.forEach(s => siteNameById.set(s.id, sanitizeLogisticsUtf8(String(s.fields?.['Site Name'] || s.id).trim())));

    const workerNameById = new Map();
    workers.forEach(w => workerNameById.set(w.id, sanitizeLogisticsUtf8(String(w.fields?.['Full Name'] || w.id).trim())));

    // Check A-Frames / Steel Crates still stranded on sites from Sites ledger ("Be Water" bonus visibility for iNOC / Logistics)
    const sitesWithAFrames = sites.filter(s => String(s.fields?.['A-Frames On Site'] || '').toLowerCase() === 'yes' && !s.fields?.['A-Frames Retrieved']);

    const qClean = String(queryText || '')
      .toLowerCase()
      .replace(/^(where\s+is|where\s+are|locate|find|show\s+me|check|list|what|our|the|fleet|equipment|assets?|tools?)\b/gi, '')
      .replace(/[?!.,]/g, ' ')
      .trim();

    const filterTokens = qClean
      .split(/\s+/)
      .filter(t => t.length >= 3 && !['where', 'equipment', 'fleet', 'asset', 'assets', 'list', 'located', 'the', 'all'].includes(t));

    let displayAssets = assets;
    if (filterTokens.length > 0) {
      const filtered = assets.filter(asset => {
        const f = asset.fields || {};
        const name = String(f['Asset Name'] || f['Name'] || '').toLowerCase();
        const note = String(f['Last Note'] || f['Notes'] || '').toLowerCase();
        return filterTokens.some(tok => name.includes(tok) || note.includes(tok));
      });
      if (filtered.length > 0 && filtered.length < assets.length) {
        displayAssets = filtered;
      }
    }

    const lines = displayAssets.map(asset => {
      const f = asset.fields || {};
      const name = sanitizeLogisticsUtf8(String(f['Asset Name'] || f['Name'] || asset.id).trim());
      const locLinks = Array.isArray(f['Current Location']) ? f['Current Location'] : [];
      const resolvedLoc = locLinks.length > 0
        ? locLinks.map(id => siteNameById.get(id) || id).join(', ')
        : 'Yard / Factory (Unassigned)';

      const updLinks = Array.isArray(f['Last Updated By']) ? f['Last Updated By'] : [];
      const updatedBy = updLinks.length > 0
        ? ` _(by ${updLinks.map(id => workerNameById.get(id) || id).join(', ')})_`
        : '';

      const statusVal = sanitizeLogisticsUtf8(String(f['Status'] || f['Condition'] || '').trim());
      const statusTag = statusVal && /broken|out\s+of\s+service|needs\s+service/i.test(statusVal)
        ? ` 🔴 _[${statusVal}]_`
        : '';

      return `• *${name}:* 📍 ${resolvedLoc}${updatedBy}${statusTag}`;
    });

    const aFrameSection = (filterTokens.length === 0 && sitesWithAFrames.length > 0)
      ? `\n🏗️ *UNRETRIEVED A-FRAMES ON SITES (${sitesWithAFrames.length}):*\n` +
        sitesWithAFrames.slice(0, 10).map(s => `• *${sanitizeLogisticsUtf8(String(s.fields?.['Site Name'] || s.id))}*`).join('\n')
      : '';

    const headerSuffix = displayAssets.length !== assets.length
      ? `${displayAssets.length} of ${assets.length} Assets`
      : `${assets.length} Assets`;

    const card =
      `🚜 *TITAN OS | FLEET EQUIPMENT (${headerSuffix})*\n` +
      `──────────────────────────────\n` +
      `${lines.join('\n')}${aFrameSection}\n` +
      `──────────────────────────────\n` +
      `_Voice relocations naturally: "Black install trailer is at Courtside 1, flatbed trailer is at Factory."_`;

    return await reply(card.slice(0, 4000));
  } catch (err) {
    console.error('[Equipment Query Error]:', err.message);
    return await reply(`⚠️ Could not load equipment ledger: ${err.message}`);
  }
}

async function handleSpokenEquipmentUpdate(config, rawTranscript, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop, boundSite = null) {
  const reply = (msg) => dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, msg, callerIdentity);
  const operativeName = sanitizeLogisticsUtf8(callerIdentity?.name || 'Operative');
  recordLogisticsMetric('equipment_updates', 1);

  try {
    const cleanInput = String(rawTranscript || '').trim();
    if (!cleanInput) {
      return await reply(`🎙️ Please specify which trailer, glass lifter, or tool moved and to which site.`);
    }

    const [assets, sites, workers] = await Promise.all([
      refreshEquipmentCache(config, true),
      getSitesLookup(config, false),
      getWorkersLookup(config, false)
    ]);

    if (!assets || assets.length === 0) {
      return await reply(`⚠️ Equipment table returned 0 records.`);
    }

    await reply(`⏳ Reconciling equipment ledger (${assets.length} records)...`);

    const assetCatalog = assets.map(a => ({
      id: a.id,
      name: String(a.fields?.['Asset Name'] || a.fields?.['Name'] || a.id).trim()
    }));
    const siteCatalog = sites.map(s => ({
      id: s.id,
      name: String(s.fields?.['Site Name'] || s.id).trim()
    }));
    const boundSiteHint = boundSite?.id
      ? `Active Bound Court for Operative: "${String(boundSite.fields?.['Site Name'] || boundSite.id).trim()}" (id: ${boundSite.id})`
      : 'Active Bound Court: None';

    const prompt = `You are the Titan OS Fleet Equipment Coordinator (supports English, Swahili, Spanish, Canadian French, Punjabi, and Hindi).
Operative: ${operativeName}
${boundSiteHint}
Input: "${cleanInput}"

Match each relocated asset (trailer, glass mover/lifter, forklift, power broom, drill, laser level) to the Equipment Catalog and its destination to the Sites Catalog.
- Note: "Factory" is in Sites Catalog if registered; if user says "yard", "shop", "Orillia", or "unassigned" and no Yard site exists, match "Factory" if available or set site_id to null.
- If the operative says they brought an asset "here" or "on-site" without naming another site, bind it to Active Bound Court if one is active.

Equipment Catalog:
${JSON.stringify(assetCatalog)}

Sites Catalog:
${JSON.stringify(siteCatalog)}

Return STRICTLY JSON:
{
  "relocations": [
    {
      "asset_id": "exact id from Equipment Catalog",
      "asset_name": "exact name from Equipment Catalog",
      "site_id": "exact id from Sites Catalog or null",
      "destination_label": "Site Name or Yard/Factory"
    }
  ]
}`;

    const parsed = await callGeminiLogisticsJson(config, prompt);
    const relocations = Array.isArray(parsed?.relocations) ? parsed.relocations : [];

    if (relocations.length === 0) {
      return await reply(`⚠️ Could not match any serialized trailer, glass mover, or fleet tool in: *"${cleanInput}"*`);
    }

    let workerId = callerIdentity?.workerRecord?.id || callerIdentity?.id || null;
    if (!workerId && workers.length > 0) {
      const matchedWorker = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      );
      if (matchedWorker) workerId = matchedWorker.id;
    }

    const summaryLines = [];
    const todayIso = getTorontoLogisticsDateIso();

    for (const rel of relocations) {
      const assetRec = assets.find(a => a.id === rel.asset_id) ||
                       assets.find(a => String(a.fields?.['Asset Name'] || a.fields?.['Name'] || '').trim().toLowerCase() === String(rel.asset_name || '').trim().toLowerCase());
      if (!assetRec) continue;

      let resolvedSite = rel.site_id ? sites.find(s => s.id === rel.site_id) : null;
      if (!resolvedSite && rel.destination_label) {
        const destLower = String(rel.destination_label).trim().toLowerCase();
        resolvedSite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === destLower) || null;
        if (!resolvedSite && (destLower === 'yard' || destLower === 'shop' || destLower === 'orillia' || destLower === 'warehouse')) {
          resolvedSite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === 'factory') || null;
        }
        if (!resolvedSite && (destLower === 'here' || destLower === 'on site' || destLower === 'on-site') && boundSite?.id) {
          resolvedSite = boundSite;
        }
      }

      const destLabel = sanitizeLogisticsUtf8(
        resolvedSite
          ? String(resolvedSite.fields?.['Site Name'] || rel.destination_label).trim()
          : (rel.destination_label || 'Yard')
      );

      const patch = {
        'Last Note': `[RELOCATED] Moved to ${destLabel} by ${operativeName} (${todayIso})`
      };

      if (workerId) {
        patch['Last Updated By'] = [workerId];
      }
      if (resolvedSite?.id) {
        patch['Current Location'] = [resolvedSite.id];
      } else if (/yard|factory|shop|orillia|unassigned|home/i.test(destLabel)) {
        patch['Current Location'] = [];
      }

      const ok = await patchAirtableRecordSafe(config, 'Equipment', assetRec.id, patch, airtableWriteWithAutoDrop);
      if (ok) {
        summaryLines.push(`• *${sanitizeLogisticsUtf8(String(assetRec.fields?.['Asset Name'] || assetRec.fields?.['Name'] || rel.asset_name).trim())}:* 📍 ${destLabel}`);
      }
    }

    refreshEquipmentCache(config, true).catch(() => {});

    if (summaryLines.length === 0) {
      return await reply(`❌ Failed to write equipment relocation to Airtable.`);
    }

    const card =
      `🚜 *TITAN OS | EQUIPMENT UPDATED (${summaryLines.length} ${summaryLines.length === 1 ? 'Asset' : 'Assets'})*\n` +
      `──────────────────────────────\n` +
      `👤 *Operative:* ${operativeName}\n` +
      `${summaryLines.join('\n')}\n` +
      `──────────────────────────────\n` +
      `✅ Master equipment ledger synced.`;

    return await reply(card);
  } catch (err) {
    console.error('[Equipment Update Error]:', err.message);
    return await reply(`⚠️ Equipment update interrupted: ${err.message}`);
  }
}

/**
 * Unified Zero-UI Equipment Router (`handleEquipmentMessage`) called by `server.js` V6.5.7:
 * Signature: `(config, rawText, boundSite, callerIdentity, dispatchTarget, sendFn, airtableWriteWithAutoDrop)`
 */
async function handleEquipmentMessage(
  config,
  rawText,
  boundSite = null,
  callerIdentity = null,
  dispatchTarget = '',
  sendFn = null,
  airtableWriteWithAutoDrop = null
) {
  const txt = String(rawText || '').trim();
  const lower = txt.toLowerCase();

  const isPureQuestion =
    txt.endsWith('?') ||
    /^(?:where\s+is|where\s+are|who\s+has|locate|find|show|list|check|what\s+equipment|fleet\s+status)\b/i.test(lower);

  const isShopMachineryBreakdown =
    !isPureQuestion &&
    /\b(?:forklift|mig\s*welder|welder|welding\s+machine|band\s*saw|cold\s*saw|air\s*compressor|pressure\s*pipe|shop\s+heater|overhead\s+door|crane|flatbed\s+brake)\b/i.test(lower) &&
    /\b(?:broke|broken|down|leaking|burst|not\s+working|stopped\s+working|won'?t\s+start|dead|flat\s+tire|hydraulic|needs?\s+(?:repair|service|fixing))\b/i.test(lower);

  if (isShopMachineryBreakdown) {
    return await handleShopEquipmentBreakdownReport(
      config,
      txt,
      boundSite,
      callerIdentity,
      dispatchTarget,
      sendFn,
      airtableWriteWithAutoDrop
    );
  }

  const hasRelocationVerb =
    /\b(?:is\s+at|are\s+at|moved\s+to|taking\s+.*\s+to|dropped\s+.*\s+at|parked\s+at|left\s+.*\s+at|brought\s+.*\s+(?:to|here)|back\s+at\s+(?:the\s+)?(?:factory|yard|shop|orillia))\b/i.test(lower);

  if (!isPureQuestion && hasRelocationVerb) {
    const enrichedIdentity = callerIdentity
      ? { ...callerIdentity, activeSite: boundSite || callerIdentity.activeSite || null }
      : (boundSite ? { name: 'Operative', activeSite: boundSite } : null);
    return await handleSpokenEquipmentUpdate(
      config,
      txt,
      dispatchTarget,
      sendFn,
      enrichedIdentity,
      airtableWriteWithAutoDrop,
      boundSite
    );
  }

  return await handleSpokenEquipmentQuery(config, txt, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop);
}

async function handleEquipmentQuery(config, rawText, dispatchTarget, sendFn) {
  return await handleSpokenEquipmentQuery(config, rawText, dispatchTarget, sendFn, null, config?.airtableWriteWithAutoDrop || null);
}

// ====================================================================
// 4. AUTONOMOUS STRUCTURAL GATE BOM DEPLETION (GATES 2, 5, 6, 7 — IDEMPOTENT)
// ====================================================================

function resolveBestTurfSkuForSite(items, turfColor, turfSupplier) {
  const color = String(turfColor || 'blue').trim().toLowerCase();
  const supplier = String(turfSupplier || '').trim().toLowerCase();

  const turfCandidates = items.filter(r => {
    const n = getSkuName(r).toLowerCase();
    const cat = String(r.fields?.['Category'] || '').toLowerCase();
    if (n.includes('decorative')) return false;
    return (cat.includes('turf') || n.includes('turf') || n.includes('mondo')) && n.includes(color);
  });

  if (turfCandidates.length === 0) return null;

  // 1. Exact supplier match (Real Turf, Mondo, Padel Magic, or BPC/House)
  if (supplier.includes('real')) {
    const realMatch = turfCandidates.find(r => getSkuName(r).toLowerCase().includes('real turf'));
    return realMatch || null; // Do NOT deduct BPC/Mondo turf if Real Turf SKU is missing
  }
  if (supplier.includes('mondo')) {
    const mondoMatches = turfCandidates.filter(r => getSkuName(r).toLowerCase().includes('mondo'));
    mondoMatches.sort((a, b) => getQtyOnHandValue(b) - getQtyOnHandValue(a));
    if (mondoMatches.length > 0) return mondoMatches[0];
  }
  if (supplier.includes('bpc') || supplier.includes('bounce') || supplier.includes('house')) {
    const bpcMatch = turfCandidates.find(r => {
      const n = getSkuName(r).toLowerCase();
      return n.includes('bpc') || n.includes('house');
    });
    if (bpcMatch) return bpcMatch;
  }

  // 2. Fallback: highest stocked matching-color turf
  const sorted = [...turfCandidates].sort((a, b) => getQtyOnHandValue(b) - getQtyOnHandValue(a));
  return sorted[0] || null;
}

/**
 * 3-Mode Lighting SKU Resolver (`No` vs. `Yes` vs. `Perimeter Lighting`):
 * - `Perimeter Lighting`: Matches dedicated perimeter LED lighting kit SKU first.
 * - `Yes` (Hurricane court): Matches `200 WATT LED Lights - Hurricane` (or Hurricane LED SKU).
 * - `Yes` (Standard/Indoor/Outdoor court): Matches standard `lights` / `LED Lights` SKU (excluding Hurricane).
 */
function resolveBestLightingSkuForSite(items, lightsFieldVal, isHurricane = false) {
  const rawMode = String(lightsFieldVal || '').trim().toLowerCase();
  if (!rawMode || rawMode === 'no' || rawMode === 'none' || rawMode === 'false') {
    return null;
  }

  const isPerimeterMode = rawMode.includes('perimeter');
  const lightCandidates = items.filter(r => {
    const n = getSkuName(r).toLowerCase();
    const cat = String(r.fields?.['Category'] || '').toLowerCase();
    if (n.includes('light post')) return false; // Exclude structural steel light posts from electrical fixture BOM
    return cat.includes('light') || /\b(?:led\s+lights?|perimeter\s+(?:led\s+)?light(?:s|ing)?|^lights$)\b/i.test(n);
  });

  if (lightCandidates.length === 0) return null;

  if (isPerimeterMode) {
    const perimHit = lightCandidates.find(r => /perimeter/i.test(getSkuName(r)));
    if (perimHit) return perimHit;
    return null; // Do NOT deduct standard 4-post floodlights if a court is configured for Perimeter Lighting and no Perimeter SKU exists
  }

  if (isHurricane) {
    const hurrHit = lightCandidates.find(r => /hurricane/i.test(getSkuName(r)));
    if (hurrHit) return hurrHit;
  }

  const stdCandidates = lightCandidates.filter(r => {
    const n = getSkuName(r).toLowerCase();
    return !n.includes('hurricane') && !n.includes('perimeter');
  });

  if (stdCandidates.length === 0) return null;
  const exactLights = stdCandidates.find(r => getSkuName(r).toLowerCase() === 'lights');
  if (exactLights && !isSkuUncounted(exactLights)) return exactLights;

  stdCandidates.sort((a, b) => getQtyOnHandValue(b) - getQtyOnHandValue(a));
  return stdCandidates[0] || null;
}

async function processMilestoneBOMDeduction(config, siteRecord, gateNumber) {
  try {
    const gNum = Number(gateNumber);
    if (!siteRecord?.id || ![2, 5, 6, 7].includes(gNum)) return false;

    const dedupKey = `${siteRecord.id}_GATE_${gNum}`;
    if (bomDeductionLedger.has(dedupKey)) return false;

    const lightsFieldVal = String(siteRecord.fields?.['Lights'] || siteRecord.fields?.['Light'] || '').trim();
    const lightsLower = lightsFieldVal.toLowerCase();
    const hasLightingScope = lightsLower === 'yes' || lightsLower.includes('perimeter');

    // Skip Gate 6 BOM completely if court has `Lights = "No"` or blank
    if (gNum === 6 && !hasLightingScope) {
      return false;
    }

    // Guard against repeated deductions if Current Gate or Cleared Milestones already passed this stage prior to reboot
    const existingGateStr = String(siteRecord.fields?.['Current Gate'] || '').toLowerCase();
    const clearedMilestonesStr = String(siteRecord.fields?.['Cleared Milestones'] || '').toLowerCase();

    if (gNum === 2 && (/steel frame|side mesh|glass installed|lighting up|perimeter lighting|turf installed|net posts|ready for play/i.test(existingGateStr) || /\bgate\s*2\b/.test(clearedMilestonesStr))) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gNum === 5 && (/glass installed|silicone applied|lighting up|perimeter lighting|turf installed|net posts|ready for play/i.test(existingGateStr) || /\bgate\s*(?:4|5)\b/.test(clearedMilestonesStr))) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gNum === 6 && (/lighting up|perimeter lighting|turf installed|net posts|ready for play/i.test(existingGateStr) || /\bgate\s*6\b/.test(clearedMilestonesStr))) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gNum === 7 && (/turf installed|net posts|ready for play/i.test(existingGateStr) || /\bgate\s*7\b/.test(clearedMilestonesStr))) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }

    bomDeductionLedger.add(dedupKey);

    const rawItems = await refreshInventoryCache(config, false);
    // Hard exclusion: optional `FAB - Base plates` NEVER participate in autonomous Gate BOM depletion (V6.5.7 Section 1C)
    const items = Array.isArray(rawItems) ? rawItems.filter(r => !isOptionalBasePlateSku(r)) : [];
    if (items.length === 0) return false;

    const siteName = sanitizeLogisticsUtf8(String(siteRecord.fields?.['Site Name'] || 'Active Site').trim());
    const totalCourts = Math.max(1, Number(siteRecord.fields?.['Total Courts'] || 1));
    const manufacturer = String(siteRecord.fields?.['Manufacturer'] || 'BPC').trim().toLowerCase();
    const isBpcManufactured = !manufacturer || manufacturer === 'bpc' || manufacturer.includes('bounce');
    const turfColor = String(siteRecord.fields?.['Turf Color'] || 'Blue').toLowerCase();
    const turfSupplier = String(siteRecord.fields?.['Turf Supplier'] || '').toLowerCase();
    const modelType = String(siteRecord.fields?.['Model Type'] || '').toLowerCase();
    const isHurricane = modelType.includes('hurricane');
    const isSingles = modelType.includes('single');
    const isOutdoorBpc = isBpcManufactured && modelType.includes('outdoor');

    const targetsToDeduct = [];

    if (gNum === 2 && isBpcManufactured && !isHurricane) {
      if (isOutdoorBpc && !isSingles) {
        const galvTopRec = items.find(r => {
          const n = getSkuName(r).toLowerCase();
          return n === 'top steel galvanized' || (n.includes('top steel') && n.includes('galvanized'));
        });
        const bottomSteelRec = items.find(r => getSkuName(r).toLowerCase() === 'bottom steel');

        if (galvTopRec && !isSkuUncounted(galvTopRec) && getQtyOnHandValue(galvTopRec) > 0) {
          const stdGalvBom = Number(galvTopRec.fields?.['Standard BOM Qty'] || 1);
          targetsToDeduct.push({ rec: galvTopRec, deduct: stdGalvBom * totalCourts });

          if (bottomSteelRec && !isSkuUncounted(bottomSteelRec) && getQtyOnHandValue(bottomSteelRec) > 0) {
            const stdBottomBom = Number(bottomSteelRec.fields?.['Standard BOM Qty'] || 1);
            targetsToDeduct.push({ rec: bottomSteelRec, deduct: stdBottomBom * totalCourts });
          }
        } else {
          const steelKitRec = items.find(r => getSkuName(r).toLowerCase().includes('inv - super panoramic padel court steel kit'));
          if (steelKitRec && !isSkuUncounted(steelKitRec)) {
            const stdBom = Number(steelKitRec.fields?.['Standard BOM Qty'] || 1);
            targetsToDeduct.push({ rec: steelKitRec, deduct: stdBom * totalCourts });
          }
        }
      } else {
        const steelKitRec = items.find(r => {
          const n = getSkuName(r).toLowerCase();
          return isSingles
            ? n.includes('singles panoramic padel court')
            : n.includes('inv - super panoramic padel court steel kit');
        });
        if (steelKitRec && !isSkuUncounted(steelKitRec)) {
          const stdBom = Number(steelKitRec.fields?.['Standard BOM Qty'] || 1);
          targetsToDeduct.push({ rec: steelKitRec, deduct: stdBom * totalCourts });
        }
      }
    } else if (gNum === 5 && isBpcManufactured) {
      const glassRec = items.find(r => {
        const n = getSkuName(r).toLowerCase();
        return isHurricane
          ? (n.includes('12mm') && n.includes('hurricane'))
          : n.includes('inv - 12mm glass - super panoramic');
      });
      if (glassRec && !isSkuUncounted(glassRec)) {
        const stdBom = Number(glassRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: glassRec, deduct: stdBom * totalCourts });
      }
    } else if (gNum === 6 && hasLightingScope) {
      // Gate 6 (3-Mode Conditional Lighting BOM): Deduct Perimeter LED Kit or Standard LED Fixture Set
      const lightRec = resolveBestLightingSkuForSite(items, lightsFieldVal, isHurricane);
      if (lightRec && !isSkuUncounted(lightRec)) {
        const isLooseLampCount = getSkuName(lightRec).toLowerCase() === 'lights' && getQtyOnHandValue(lightRec) >= 8 && !lightRec.fields?.['Standard BOM Qty'];
        const stdBom = Number(lightRec.fields?.['Standard BOM Qty'] || (isLooseLampCount ? 8 : 1));
        targetsToDeduct.push({ rec: lightRec, deduct: stdBom * totalCourts });
      }
    } else if (gNum === 7) {
      const turfRec = resolveBestTurfSkuForSite(items, turfColor, turfSupplier);
      if (turfRec && !isSkuUncounted(turfRec)) {
        const stdBom = Number(turfRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: turfRec, deduct: stdBom * totalCourts });
      }

      const glueRec = items.find(r => getSkuName(r).toLowerCase().includes('mapei 2k pu glue'));
      if (glueRec && !isSkuUncounted(glueRec)) {
        const stdBom = Number(glueRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: glueRec, deduct: stdBom * totalCourts });
      }

      const siliconeRec = items.find(r => getSkuName(r).toLowerCase().includes('cons - silicone clear'));
      if (siliconeRec && !isSkuUncounted(siliconeRec)) {
        const stdBom = Number(siliconeRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: siliconeRec, deduct: stdBom * totalCourts });
      }
    }

    const depletedAlerts = [];
    const depletedPlainItems = [];

    for (const entry of targetsToDeduct) {
      if (isOptionalBasePlateSku(entry.rec)) continue;
      const qtyKey = getQtyOnHandFieldKey(entry.rec);
      const currentQty = getQtyOnHandValue(entry.rec);
      const newQty = Math.max(0, currentQty - entry.deduct);
      if (newQty !== currentQty) {
        const ok = await patchAirtableRecordSafe(config, 'Inventory', entry.rec.id, { [qtyKey]: newQty });
        if (ok) {
          if (entry.rec.fields) entry.rec.fields[qtyKey] = newQty;
          fireQboInventorySyncAsync(config, entry.rec, newQty, config?.airtableWriteWithAutoDrop);
          console.log(`[BOM Engine] Auto-deducted ${entry.deduct} from "${getSkuName(entry.rec)}" (${currentQty} -> ${newQty}) for ${siteName} Gate ${gNum}`);
          if (newQty <= 1) {
            depletedAlerts.push(`• *${getSkuName(entry.rec)}:* ${currentQty} ➡️ *${newQty}* remaining`);
            depletedPlainItems.push(`${getSkuName(entry.rec)} (${newQty} left after ${siteName})`);
          }
        }
      }
    }

    // Proactive Window-Aware Reorder Fan-Out to Warehouse & HQ when autonomous BOM depletion hits critical 0-1 stock
    if (depletedAlerts.length > 0) {
      const modeNote = gNum === 6
        ? ` — ${lightsLower.includes('perimeter') ? 'Perimeter Lighting' : 'LED Lighting'}`
        : (isOutdoorBpc ? ' — Outdoor Galvanized' : '');
      const alertBody =
        `🔴 *TITAN OS | BOM REORDER TRIPWIRE*\n` +
        `──────────────────────────────\n` +
        `🏟️ *Triggered By:* ${siteName} (Milestone ${gNum}${modeNote})\n` +
        `${depletedAlerts.join('\n')}\n` +
        `──────────────────────────────\n` +
        `_Yard stock hit critical threshold after autonomous BOM deduction._`;

      const workersPool = await getWorkersLookup(config, false).catch(() => []);
      const fanned = await fanOutSupplyOrLowStockAlert(config, {
        operativeName: 'Titan BOM Engine',
        siteRecord,
        itemsList: depletedPlainItems,
        urgency: 'High',
        titlePrefix: 'BOM Reorder Tripwire',
        rawNote: `Triggered at ${siteName} (Milestone ${gNum})`,
        workersPool
      });

      if (fanned.length === 0 && config?.meta?.targetVerifiedPhone) {
        await sendWindowAwareOpsAlertOrText(
          config,
          config.meta.targetVerifiedPhone,
          alertBody,
          `BOM Reorder Tripwire — ${siteName}`,
          depletedPlainItems.join(' | ').slice(0, 240)
        );
      }
    }

    return true;
  } catch (err) {
    console.warn('[BOM Engine Warning]:', err.message);
    return false;
  }
}

// ====================================================================
// 5. V1 FABRICATION & BACKLOG REPORT (WITH LIVE 10-BLOCK USPA WIP, BOTTLENECKS & GAS/WIRE WATCH)
//    + BOOKKEEPING INVENTORY DIGEST (VANESSA)
// ====================================================================

function isFundedUnstartedOrActiveBpcSite(siteRec) {
  const f = siteRec?.fields || {};
  const mfg = String(f['Manufacturer'] || '').trim().toLowerCase();
  if (!mfg || (mfg !== 'bpc' && !mfg.includes('bounce'))) return false;

  const siteStatus = String(f['Site Status'] || '').trim().toUpperCase();
  if (siteStatus === 'ARCHIVED' || siteStatus === 'LOST' || siteStatus === 'CANCELLED') {
    return false;
  }

  const deposit = String(f['Deposit Status'] || '').trim().toLowerCase();
  const isFunded =
    deposit.includes('50% deposit') ||
    deposit.includes('deposit received') ||
    deposit.includes('paid in full');
  if (!isFunded) return false;

  const workflowMode = String(f['Workflow Mode'] || '').trim().toUpperCase();
  const rawComp = Number(String(f['Completion %'] || '0').replace('%', '').trim());
  const normalizedPct = (Number.isFinite(rawComp) && rawComp > 0 && rawComp <= 1) ? rawComp * 100 : rawComp;

  if (
    siteStatus === 'OPEN_FOR_PLAY' ||
    siteStatus === 'WINTERIZED_CLOSED' ||
    siteStatus === 'UNDER_MAINTENANCE' ||
    workflowMode === 'MAINTENANCE' ||
    (Number.isFinite(normalizedPct) && normalizedPct >= 100)
  ) {
    return false;
  }

  return true;
}

function renderTenBlockWipBar(pctFloat = 0) {
  const clamped = Math.min(100, Math.max(0, Number(pctFloat) || 0));
  const filled = Math.round(clamped / 10);
  return '[' + '█'.repeat(filled) + '░'.repeat(10 - filled) + ']';
}

/**
 * Extracts the live USPA 8-Piece Shop Accumulator snapshot from `config.getUspaPieceLedgerSnapshot()`
 * or directly from `[USPA_FAB_PIECE_LEDGER]` in `Daily Assignments` (supporting both `server.js` and
 * `inventory.js` JSON layouts) to compute weighted active-court WIP %, `Welded — Pending Coating/Galv`
 * court buffer, and top 3 bottleneck piece families.
 */
function parseUspaPieceLedgerSnapshot(assignments = [], config = null) {
  let rawObj = null;

  if (typeof config?.getUspaPieceLedgerSnapshot === 'function') {
    try {
      rawObj = config.getUspaPieceLedgerSnapshot();
    } catch (e) {}
  }

  if (!rawObj && Array.isArray(assignments)) {
    const ledgerRecs = assignments.filter(r => {
      const st = String(r?.fields?.['Status'] || '').toLowerCase();
      return st !== 'cancelled' && String(r?.fields?.['Notes'] || '').includes('[USPA_FAB_PIECE_LEDGER]');
    });

    if (ledgerRecs.length > 0) {
      const latestRec = ledgerRecs[ledgerRecs.length - 1];
      const notes = String(latestRec.fields?.['Notes'] || '');
      const markerMatch = notes.match(/(?:PIECE_JSON|LEDGER_JSON|STATE_JSON)\s*:\s*(\{[\s\S]*\})/);
      const braceIdx = notes.indexOf('{');
      const jsonCandidate = markerMatch
        ? markerMatch[1].trim()
        : (braceIdx !== -1 ? notes.slice(braceIdx).trim() : '');

      if (jsonCandidate) {
        try {
          rawObj = JSON.parse(jsonCandidate);
        } catch (e) {}
      }

      if (!rawObj) {
        const pendingHdr = notes.match(/Pending\s+Coating(?:\/Galv)?(?:\s+Courts)?\s*:\s*(\d+)/i);
        rawObj = {
          pieces: {},
          pendingCoatingCourts: pendingHdr ? parseInt(pendingHdr[1], 10) : 0
        };
      }
    }
  }

  const piecesSrc = rawObj?.pieces || rawObj?.counts || rawObj?.pool || rawObj || {};
  const overridesSrc = rawObj?.overrides || rawObj?.customTargets || {};

  const pieceRows = [];
  let weightedPctSum = 0;
  let activeWeightDenominator = 0;
  let anyPieceLogged = false;

  for (const recipe of Object.values(USPA_STANDARD_COURT_PIECE_RECIPE)) {
    const overrideVal = overridesSrc[recipe.code] ?? overridesSrc[recipe.key];
    const targetPerCourt = (overrideVal !== undefined && overrideVal !== null && Number.isFinite(Number(overrideVal)))
      ? Math.max(0, Math.round(Number(overrideVal)))
      : recipe.perCourt;

    const rawHave = Number(piecesSrc[recipe.key] ?? piecesSrc[recipe.code] ?? 0);
    const haveCount = Number.isFinite(rawHave) && rawHave > 0 ? Math.round(rawHave) : 0;
    if (haveCount > 0) anyPieceLogged = true;

    const ratio = targetPerCourt > 0 ? Math.min(1, haveCount / targetPerCourt) : 1;
    if (targetPerCourt > 0) {
      weightedPctSum += ratio * recipe.weightPct;
      activeWeightDenominator += recipe.weightPct;
    }

    pieceRows.push({
      key: recipe.key,
      code: recipe.code,
      label: recipe.label,
      have: haveCount,
      target: targetPerCourt,
      weightPct: recipe.weightPct,
      ratio
    });
  }

  const wipPct = activeWeightDenominator > 0
    ? Number(((weightedPctSum / activeWeightDenominator) * 100).toFixed(1))
    : 0;

  const pendingCoatingCourts = Math.max(
    0,
    Number(
      rawObj?.pendingCoatingCourts ??
      rawObj?.weldedPendingCoatingCourts ??
      rawObj?.pendingCoating ??
      0
    ) || 0
  );

  const totalCompletedCourts = Math.max(
    pendingCoatingCourts,
    Number(
      rawObj?.totalCompletedCourts ??
      rawObj?.completedCourtsCount ??
      rawObj?.courtsCompleted ??
      pendingCoatingCourts
    ) || 0
  );

  // Top 3 bottleneck sub-assemblies: active pieces with `have < target`, sorted by lowest completion ratio then highest blueprint weight
  const bottlenecks = pieceRows
    .filter(r => r.target > 0 && r.have < r.target)
    .sort((a, b) => (a.ratio - b.ratio) || (b.weightPct - a.weightPct))
    .slice(0, 3);

  return {
    hasActiveLedger: Boolean(rawObj || anyPieceLogged),
    anyPieceLogged,
    wipPct,
    wipBar: renderTenBlockWipBar(wipPct),
    pendingCoatingCourts,
    totalCompletedCourts,
    pieceRows,
    bottlenecks
  };
}

async function buildFabricationAndBacklogReport(config, options = {}) {
  try {
    const [items, sites, assignments] = await Promise.all([
      refreshInventoryCache(config, false),
      getSitesLookup(config, false),
      getDailyAssignmentsLookup(config, true)
    ]);

    const nowMs = Date.now();
    const sevenDaysAgoMs = nowMs - (7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgoMs = nowMs - (14 * 24 * 60 * 60 * 1000);
    const weeklyCapacityCourts = Math.max(0.5, Number(options.weeklyCapacityCourts || 1));
    const annualBenchmarkCourts = Math.max(1, Number(options.annualBenchmarkCourts || 52));

    const uspaSnap = parseUspaPieceLedgerSnapshot(assignments, config);

    const pieceTallies = new Map();
    const uspa7dByPieceKey = new Map();
    const uspa14dByPieceKey = new Map();
    let prePaintQcCleared7d = 0;

    for (const rec of assignments) {
      const f = rec?.fields || {};
      const notes = String(f['Notes'] || '');
      const dateStr = String(f['Date'] || '').trim();
      const parsedMs = dateStr ? Date.parse(`${dateStr}T12:00:00Z`) : NaN;
      const within7d = !Number.isFinite(parsedMs) || parsedMs >= sevenDaysAgoMs;
      const within14d = !Number.isFinite(parsedMs) || parsedMs >= fourteenDaysAgoMs;

      if (within7d && notes.includes('[ORILLIA PRE-PAINT QC PASSED]')) {
        prePaintQcCleared7d += 1;
      }

      if (!within14d || !notes.includes('[FABRICATION PIECE LOG]')) continue;

      const bodyPart = notes.split(':').slice(1).join(':');
      const regex = /(\d+(?:\.\d+)?)x\s+([^|@\n]+)/g;
      let match;
      while ((match = regex.exec(bodyPart)) !== null) {
        const qty = parseFloat(match[1]);
        const rawSkuPart = match[2].replace(/\((?:Hourly|Inventory Intake)[^)]*\)\s*$/i, '').trim();
        if (!Number.isFinite(qty) || qty <= 0 || !rawSkuPart) continue;

        if (within7d) {
          pieceTallies.set(rawSkuPart, Number(((pieceTallies.get(rawSkuPart) || 0) + qty).toFixed(2)));
        }

        const codePrefixMatch = rawSkuPart.match(/^(P1|P2|P3|P4|S6|C3|C2|D12)\b/i);
        let mappedKey = null;
        if (codePrefixMatch) {
          const codeUpper = codePrefixMatch[1].toUpperCase();
          const recHit = Object.values(USPA_STANDARD_COURT_PIECE_RECIPE).find(r => r.code === codeUpper);
          if (recHit) mappedKey = recHit.key;
        } else {
          const mapped = mapInventorySkuToUspaPieceCode(rawSkuPart, qty, '', rawSkuPart);
          if (mapped) mappedKey = mapped.pieceKey;
        }

        if (mappedKey) {
          if (within7d) {
            uspa7dByPieceKey.set(mappedKey, (uspa7dByPieceKey.get(mappedKey) || 0) + qty);
          }
          uspa14dByPieceKey.set(mappedKey, (uspa14dByPieceKey.get(mappedKey) || 0) + qty);
        }
      }
    }

    // Core shop stock SKUs (explicitly excluding optional `FAB - Base plates` from core stock alarms — Section 1C)
    const coreShopSkus = [
      'top steel',
      'top steel galvanized',
      'bottom steel',
      'inv - super panoramic padel court steel kit',
      'upper mesh',
      'side mesh (lower mesh)'
    ];
    const shopStockLines = [];

    for (const rec of items) {
      if (isOptionalBasePlateSku(rec)) continue;
      const name = getSkuName(rec);
      const lower = name.toLowerCase();
      if (coreShopSkus.some(k => lower === k || lower.includes(k))) {
        const qty = isSkuUncounted(rec) ? 'Uncounted' : String(getQtyOnHandValue(rec));
        shopStockLines.push(`• *${name}:* ${qty} on hand`);
      }
    }

    // Compute 7-day court-equivalent pace from BOTH full-kit/top-bottom logs AND weighted USPA 8-piece output
    let topBuiltThisWeek = 0;
    let bottomBuiltThisWeek = 0;
    let kitsBuiltThisWeek = 0;
    for (const [sku, qty] of pieceTallies.entries()) {
      const sLower = sku.toLowerCase();
      if (sLower.includes('steel kit')) kitsBuiltThisWeek += qty;
      else if (sLower.includes('top steel')) topBuiltThisWeek += qty;
      else if (sLower.includes('bottom steel')) bottomBuiltThisWeek += qty;
    }

    let legacyCourtEq7d = 0;
    if (kitsBuiltThisWeek > 0) {
      legacyCourtEq7d = kitsBuiltThisWeek;
    } else if (topBuiltThisWeek > 0 || bottomBuiltThisWeek > 0) {
      legacyCourtEq7d = topBuiltThisWeek > 0 && bottomBuiltThisWeek > 0
        ? Math.min(topBuiltThisWeek, bottomBuiltThisWeek)
        : Math.max(topBuiltThisWeek, bottomBuiltThisWeek) * 0.5;
    }

    const computeWeightedPieceCourtEq = (pieceMap) => {
      let courtEq = 0;
      for (const recipe of Object.values(USPA_STANDARD_COURT_PIECE_RECIPE)) {
        const builtQty = Number(pieceMap.get(recipe.key) || 0);
        if (builtQty > 0 && recipe.perCourt > 0) {
          courtEq += (builtQty / recipe.perCourt) * (recipe.weightPct / 100);
        }
      }
      return Number(courtEq.toFixed(2));
    };

    const uspaWeightedCourtEq7d = computeWeightedPieceCourtEq(uspa7dByPieceKey);
    const uspaWeightedCourtEq14d = computeWeightedPieceCourtEq(uspa14dByPieceKey);
    const fullCourtEquivalentThisWeek = Number(Math.max(legacyCourtEq7d, uspaWeightedCourtEq7d).toFixed(2));
    const annualizedPace = Math.round(fullCourtEquivalentThisWeek * 52);

    const fundedBpcSites = sites.filter(isFundedUnstartedOrActiveBpcSite);
    let depositClearedCourts = 0;
    let paidInFullCourts = 0;
    let outdoorGalvanizedNeeded = 0;

    for (const s of fundedBpcSites) {
      const f = s.fields || {};
      const cCount = Math.max(1, Number(f['Total Courts'] || 1));
      const dep = String(f['Deposit Status'] || '').toLowerCase();
      const model = String(f['Model Type'] || '').toLowerCase();
      if (dep.includes('paid in full')) paidInFullCourts += cCount;
      else depositClearedCourts += cCount;
      if (model.includes('outdoor')) outdoorGalvanizedNeeded += cCount;
    }

    const totalFundedBacklogCourts = depositClearedCourts + paidInFullCourts;
    const weeksAtBenchmarkCap = Number((totalFundedBacklogCourts / weeklyCapacityCourts).toFixed(1));
    const weeksAtCurrentPace = fullCourtEquivalentThisWeek > 0
      ? `${Number((totalFundedBacklogCourts / fullCourtEquivalentThisWeek).toFixed(1))} wks @ current 7d pace`
      : `Awaiting full-week weld logs (${weeksAtBenchmarkCap} wks @ ${weeklyCapacityCourts}/wk baseline)`;

    const volumeSignal = totalFundedBacklogCourts === 0
      ? `🟢 *VOLUME SIGNAL:* 0 unbuilt funded BPC courts waiting in queue.`
      : (fullCourtEquivalentThisWeek === 0 && !uspaSnap.anyPieceLogged
        ? `🟡 *VOLUME SIGNAL:* ${totalFundedBacklogCourts} funded BPC court(s) in pipeline — log 3-sec weld counts (\`/pieces\`) to calibrate live run-rate.`
        : (annualizedPace < annualBenchmarkCourts && totalFundedBacklogCourts > weeklyCapacityCourts * 4
          ? `🟠 *TURN UP VOLUME:* Live pace (~${annualizedPace}/yr) trails ${annualBenchmarkCourts}/yr benchmark with ${totalFundedBacklogCourts} funded BPC courts queued.`
          : `🟢 *PACE HEALTHY:* Live pace (~${annualizedPace}/yr) vs. ${totalFundedBacklogCourts} funded BPC court(s) in queue.`));

    // Live 10-Block USPA 8-Piece Shop WIP & Bottleneck Section (V6.5.7 Section 1C)
    const bottleneckLines = uspaSnap.bottlenecks.length > 0
      ? uspaSnap.bottlenecks.map(b => `  • *${b.code}* (${b.label}): *${b.have}/${b.target}*`).join('\n')
      : '  • _All 8 USPA sub-assemblies balanced._';

    const uspaWipSection =
      `🔩 *ORILLIA USPA 8-PIECE WELDING WIP:*\n` +
      `• *Active Court WIP:* \`${uspaSnap.wipBar}\` *${uspaSnap.wipPct}%*\n` +
      `• *Welded — Pending Coating/Galv:* *${uspaSnap.pendingCoatingCourts}* court(s)\n` +
      `• *Top Bottleneck Sub-Assemblies:*\n${bottleneckLines}\n\n`;

    const weeklyBuiltLines = pieceTallies.size > 0
      ? Array.from(pieceTallies.entries()).slice(0, 8).map(([k, v]) => `• *${k}:* +${v} built (7d)`).join('\n')
      : `• _No [FABRICATION PIECE LOG] entries recorded in the last 7 days._`;

    const qcBadgeLine = prePaintQcCleared7d > 0
      ? `\n🛡️ *Pre-Paint 3-Point QC Batches Cleared (7d):* *${prePaintQcCleared7d}*`
      : '';

    const openSupplyReqs = assignments.filter(r => {
      const f = r?.fields || {};
      return String(f['Status'] || '').toLowerCase() === 'open' &&
             String(f['Notes'] || '').includes('[SUPPLY / CONSUMABLE REQUEST]');
    });

    const openShopEquipIssues = assignments.filter(r => {
      const f = r?.fields || {};
      return String(f['Status'] || '').toLowerCase() === 'open' &&
             String(f['Notes'] || '').includes('[SHOP_EQUIPMENT_MAINTENANCE]');
    });

    // Additive Shop Lane: 2.5-Court ER70S-6 MIG Wire & Ar/CO2 Shielding Gas Burn-Rate Restock Watch
    const cumulativeCourtBurn = Math.max(
      uspaWeightedCourtEq14d,
      uspaSnap.totalCompletedCourts + (uspaSnap.wipPct / 100)
    );
    const hasOpenGasOrWireOrder = openSupplyReqs.some(r =>
      /\b(?:mig|welding\s+wire|shielding\s+gas|argon|co2|gas\s+cylinder)\b/i.test(String(r.fields?.['Notes'] || ''))
    );
    const gasWireBurnWatchLine = (cumulativeCourtBurn >= 2.5 && !hasOpenGasOrWireOrder)
      ? `\n🔥 *2.5-Court Gas/Wire Burn Watch:* ~${cumulativeCourtBurn.toFixed(1)} court-eq welded — verify Orillia *ER70S-6 MIG spools* & *75/25 Ar-CO2 cylinders* ahead of next batch.`
      : '';

    const supplySection = openSupplyReqs.length > 0
      ? `\n🧰 *OPEN CONSUMABLE / TOOL REQUESTS (${openSupplyReqs.length}):*\n` +
        openSupplyReqs.slice(0, 5).map(r => `• ${sanitizeLogisticsUtf8(String(r.fields?.['Notes'] || '').split('| Raw:')[0].replace('[SUPPLY / CONSUMABLE REQUEST]', '').trim())}`).join('\n')
      : '';

    const shopEquipSection = openShopEquipIssues.length > 0
      ? `\n🔧 *OPEN ORILLIA SHOP EQUIPMENT HOLDS (${openShopEquipIssues.length}):*\n` +
        openShopEquipIssues.slice(0, 4).map(r => `• ${sanitizeLogisticsUtf8(String(r.fields?.['Notes'] || '').replace('[SHOP_EQUIPMENT_MAINTENANCE]', '').trim()).slice(0, 140)}`).join('\n')
      : '';

    return (
      `🏭 *TITAN OS | V1 FABRICATION & BPC BACKLOG REPORT*\n` +
      `──────────────────────────────\n` +
      `${uspaWipSection}` +
      `🔨 *7-Day Shop Output:*\n${weeklyBuiltLines}${qcBadgeLine}${gasWireBurnWatchLine}\n` +
      `📈 *Est. Court Run-Rate:* ~${fullCourtEquivalentThisWeek} court-eq/wk (~${annualizedPace}/yr)\n` +
      `${volumeSignal}\n\n` +
      `💰 *FUNDED BPC PIPELINE (${totalFundedBacklogCourts} Courts — Excludes 3rd-Party):*\n` +
      `• *50% / Deposit Received:* ${depositClearedCourts} court(s)\n` +
      `• *Paid in Full:* ${paidInFullCourts} court(s)\n` +
      `• *Outdoor BPC (Require Galvanized Steel):* ${outdoorGalvanizedNeeded} court(s)\n` +
      `• *Backlog Clearance:* ${weeksAtCurrentPace}\n\n` +
      `🏗️ *CORE COATED / YARD STOCK ON HAND:*\n` +
      `${shopStockLines.length > 0 ? shopStockLines.join('\n') : '• _Verify shop SKU titles in Inventory._'}` +
      `${supplySection}${shopEquipSection}\n` +
      `──────────────────────────────`
    ).slice(0, 4000);
  } catch (err) {
    console.error('[V1 Fabrication Report Error]:', err.message);
    return `⚠️ Could not generate V1 Fabrication Report: ${err.message}`;
  }
}

async function handleSpokenFabricationReport(config, dispatchTarget, sendFn) {
  const reportText = await buildFabricationAndBacklogReport(config);
  return await dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, reportText, null);
}

async function buildBookkeepingInventoryDigest(config) {
  try {
    const items = await refreshInventoryCache(config, true);
    if (!items || items.length === 0) {
      return `📚 *TITAN OS | BOOKKEEPING INVENTORY DIGEST*\n⚠️ Inventory table returned 0 records.`;
    }

    const bucketStats = {};
    let totalCountedSkus = 0;
    let uncountedSkus = 0;
    let zeroStockSkus = 0;
    let totalExtendedValuation = 0;
    let valuedSkuCount = 0;

    for (const rec of items) {
      const bucket = classifyInventoryBucket(rec);
      if (!bucketStats[bucket]) {
        bucketStats[bucket] = { skuCount: 0, totalUnits: 0, valuation: 0 };
      }
      bucketStats[bucket].skuCount += 1;

      if (isSkuUncounted(rec)) {
        uncountedSkus += 1;
        continue;
      }

      totalCountedSkus += 1;
      const qty = getQtyOnHandValue(rec);
      if (qty <= 0) zeroStockSkus += 1;
      bucketStats[bucket].totalUnits = Number((bucketStats[bucket].totalUnits + qty).toFixed(2));

      const unitCost = getUnitCostValue(rec);
      if (unitCost > 0 && qty > 0) {
        const lineVal = Number((qty * unitCost).toFixed(2));
        bucketStats[bucket].valuation = Number((bucketStats[bucket].valuation + lineVal).toFixed(2));
        totalExtendedValuation = Number((totalExtendedValuation + lineVal).toFixed(2));
        valuedSkuCount += 1;
      }
    }

    const todayLabel = getTorontoLogisticsDateIso();
    const categoryLines = Object.entries(bucketStats).map(([bucket, st]) => {
      const valSuffix = st.valuation > 0 ? ` | Est. Value: $${st.valuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';
      return `• *${bucket}:* ${st.skuCount} SKUs (${st.totalUnits} total units on hand${valSuffix})`;
    });

    const valuationHeader = valuedSkuCount > 0
      ? `💵 *Tracked Cost Valuation (${valuedSkuCount} priced SKUs):* $${totalExtendedValuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CAD\n`
      : `_Note: Unit costs are managed in QBO; quantities on hand are synced live from Airtable._\n`;

    return (
      `📚 *TITAN OS | BOOKKEEPING INVENTORY DIGEST (${todayLabel})*\n` +
      `──────────────────────────────\n` +
      `📦 *Total Catalog:* ${items.length} SKUs (${totalCountedSkus} counted | ${uncountedSkus} uncounted | ${zeroStockSkus} at 0)\n` +
      `${valuationHeader}\n` +
      `*CATEGORY SUMMARY:*\n${categoryLines.join('\n')}\n` +
      `──────────────────────────────\n` +
      `_Prepared automatically for Bookkeeping close & QBO reconciliation._`
    ).slice(0, 4000);
  } catch (err) {
    console.error('[Bookkeeping Inventory Digest Error]:', err.message);
    return `⚠️ Could not generate Bookkeeping Inventory Digest: ${err.message}`;
  }
}

async function handleBookkeepingInventoryDigest(config, dispatchTarget, sendFn) {
  const digest = await buildBookkeepingInventoryDigest(config);
  return await dispatchLocalizedLogisticsReply(config, dispatchTarget, sendFn, digest, null);
}

module.exports = {
  USPA_STANDARD_COURT_PIECE_RECIPE,
  getTorontoLogisticsDateIso,
  isOptionalBasePlateSku,
  mapInventorySkuToUspaPieceCode,
  forwardInterceptedUspaPiecesToAccumulator,
  parseUspaPieceLedgerSnapshot,
  refreshInventoryCache,
  refreshEquipmentCache,
  evaluateInventoryWritePermissions,
  fanOutSupplyOrLowStockAlert,
  handleOrilliaPrePaintQcGate,
  handleShopEquipmentBreakdownReport,
  handleInventoryMessage,
  handleInventoryQuery,
  handleSpokenInventorySnapshot,
  handleSpokenSupplyRequest,
  handleSpokenInventoryUpdate,
  handleEquipmentMessage,
  handleEquipmentQuery,
  handleSpokenEquipmentQuery,
  handleSpokenEquipmentUpdate,
  processMilestoneBOMDeduction,
  buildFabricationAndBacklogReport,
  handleSpokenFabricationReport,
  buildBookkeepingInventoryDigest,
  handleBookkeepingInventoryDigest
};
// === END OF INVENTORY.JS CHUNK 3 OF 3 ===
