// === START OF CHUNK 1 OF 12 ===
const RX_END = String.fromCharCode(36);
/**
 * // ====================================================================
 * // BOUNCE PADEL COURTS — "SERVE. LOVE."
 * // TITAN OS V6.4.5 | Headless WhatsApp ERP, 24h Window & Oracle Engine
 * // ====================================================================
 * Module: server.js (CHUNK 1 OF 12)
 * Purpose: Single-Threaded Atomic Boot (WEB_CONCURRENCY=1), Loud Module Boot Diagnostics,
 *          Express Singleton Initialization, Global Outgoing QBO Invoice Sanitizer &
 *          Sequential Numeric DocNumber Resolver (Zero Stale Rent/MORR Bleed), Native Meta
 *          Webhooks (v21.0 / v25.0 MAID) with WABA subscribed_apps Auto-Healer, Multi-WABA
 *          Portfolio Audit, Direct Meta /media ID Cold Joy Cannon & titan_ops_alert Cascade,
 *          /deliveries Ring Buffer & Error 131047 Auto-Replay Hook, Interactive WhatsApp List
 *          Drawer for 4–10 Nearby Courts, Conditional 3-Mode Lighting Engine ('No' | 'Yes' |
 *          'Perimeter Lighting' + Gate 6 BOM Trigger), Durable 18h Site-Binding Expiry +
 *          Supabase /checkout, Multi-Court Voice & Text Site Creation, Deterministic CRM
 *          Pipeline/Deposit/Brand Rollup + QBO Executive Query Hook, Thread-Aware Gmail
 *          Copilot (with Automated SaaS/Render Noise Guard), Defect-Filtered Team Dispatch,
 *          Phase 1 JFab Supplier Pipeline, On-Demand /installkit Checklist + Voice/Video
 *          Sign-Off ([MISSING_KIT_ITEM] Shortage Signal), 12,000-Record Airtable-to-Supabase
 *          Rollover Watch, and Granular Payroll vs. Rollup Bookkeeping Role-Pill Routing.
 */

// ====================================================================
// 0. GLOBAL POLYFILLS, ENVIRONMENT SANITIZATION & LOUD MODULE LOADER
// ====================================================================
if (typeof fetch === 'undefined') {
  try {
    const nodeFetch = require('node-fetch');
    global.fetch = nodeFetch;
    global.Headers = nodeFetch.Headers;
    global.Request = nodeFetch.Request;
    global.Response = nodeFetch.Response;
  } catch (err) {
    console.error('[CRITICAL] node-fetch is missing:', err.message);
  }
}

try { require('dotenv').config(); } catch (e) {}

function cleanEnv(val, fallback = '') {
  if (val === undefined || val === null) return fallback;
  const cleaned = String(val).replace(/[\r\n\t]/g, '').trim().replace(/^["']+|["']+$/g, '').trim();
  return cleaned || fallback;
}

const SANITIZED_AIRTABLE_KEY = cleanEnv(process.env.AIRTABLE_API_KEY || process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN);
const SANITIZED_AIRTABLE_BASE = cleanEnv(process.env.AIRTABLE_BASE_ID, 'apppNFEBAt2iQLVEP');
if (SANITIZED_AIRTABLE_KEY) {
  process.env.AIRTABLE_API_KEY = SANITIZED_AIRTABLE_KEY;
  process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN = SANITIZED_AIRTABLE_KEY;
}
if (SANITIZED_AIRTABLE_BASE) {
  process.env.AIRTABLE_BASE_ID = SANITIZED_AIRTABLE_BASE;
}

const ACTIVE_CLIENT_TEMPLATE_NAME = cleanEnv(process.env.WA_CLIENT_TEMPLATE_NAME, 'court_status_update_v2');
process.env.WA_CLIENT_TEMPLATE_NAME = ACTIVE_CLIENT_TEMPLATE_NAME;

const crypto = require('crypto');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

// Initialize Express Singleton immediately at top of module so `app` is ALWAYS defined
const app = express();
globalThis.__TITAN_EXPRESS_APP__ = app;
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

function loadModuleLoud(modulePath, required = true) {
  try {
    return require(modulePath);
  } catch (err) {
    const tag = required ? '[CRITICAL MODULE LOAD FAILURE]' : '[OPTIONAL MODULE LOAD WARNING]';
    console.error('' + (tag) + ' Failed loading "' + (modulePath) + '": ' + (err.message) + '\n' + (err.stack || ''));
    if (required) throw err;
    return null;
  }
}

const finance = loadModuleLoud('./finance', true);
const oracle = loadModuleLoud('./oracle', true);
const inventory = loadModuleLoud('./inventory', true);
const whatsapp = loadModuleLoud('./whatsapp', true);
const gmail = loadModuleLoud('./gmail', false);
const metrics = loadModuleLoud('./metrics', false);

/**
 * Resolves the next sequential numeric Invoice DocNumber from QuickBooks Online,
 * ignoring alphanumeric rent vouchers (e.g., RNT-JAN30-MORR) so customer invoices
 * and progress draws stay strictly numeric ("Be the Water").
 */
async function getNextSequentialQboInvoiceNumber(config) {
  try {
    if (!finance || typeof finance.qboApiRequest !== 'function') return null;
    const res = await finance.qboApiRequest(
      config,
      'select DocNumber, Id from Invoice orderby MetaData.CreateTime desc MAXRESULTS 150'
    );
    const invoices = Array.isArray(res?.QueryResponse?.Invoice) ? res.QueryResponse.Invoice : [];
    const numericDocs = [];

    for (const inv of invoices) {
      const rawDoc = String(inv?.DocNumber || '').trim();
      if (!rawDoc || /^RNT[-_]/i.test(rawDoc) || /\bMORR\b/i.test(rawDoc)) continue;
      if (/^\d+$/.test(rawDoc)) {
        const parsed = parseInt(rawDoc, 10);
        if (Number.isInteger(parsed) && parsed > 0 && parsed < 90000000) {
          numericDocs.push(parsed);
        }
      }
    }

    if (numericDocs.length > 0) {
      return String(Math.max(...numericDocs) + 1);
    }
  } catch (err) {
    console.warn('[QBO Sequential Invoice Resolver] Lookup fallback:', err.message);
  }
  return null;
}

/**
 * Strips stale rent DocNumbers or tenant tags (e.g., RNT-JAN30-MORR / MORR)
 * from outgoing non-rent QBO Invoice payloads (progress draws & direct invoices).
 * Preserves clean numeric DocNumbers when allowExplicitDocNumber is true or numeric.
 */
function sanitizeOutgoingInvoicePayload(rawPayload = {}, opts = {}) {
  try {
    const payload = JSON.parse(JSON.stringify(rawPayload && typeof rawPayload === 'object' ? rawPayload : {}));
    const isExplicitRentInvoice = opts.isRentInvoice === true;
    const staleRentPattern = /\bRNT-[A-Z0-9]+-[A-Z0-9]+\b|\bMORR\b/gi;

    if (typeof payload.DocNumber === 'string') {
      const trimmedDoc = payload.DocNumber.trim();
      const isCleanNumericDoc = /^\d+$/.test(trimmedDoc);
      const looksLikeStaleRentDoc =
        /^RNT[-_]/i.test(trimmedDoc) ||
        staleRentPattern.test(trimmedDoc) ||
        (!isCleanNumericDoc && opts.allowExplicitDocNumber !== true);

      if (!trimmedDoc || (!isExplicitRentInvoice && looksLikeStaleRentDoc)) {
        delete payload.DocNumber;
      } else {
        payload.DocNumber = trimmedDoc;
      }
    }

    if (!isExplicitRentInvoice) {
      if (typeof payload.PrivateNote === 'string') {
        payload.PrivateNote = payload.PrivateNote
          .replace(staleRentPattern, '')
          .replace(/\s*\|\s*\|/g, ' | ')
          .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
        if (!payload.PrivateNote) delete payload.PrivateNote;
      }
      if (payload.CustomerMemo && typeof payload.CustomerMemo.value === 'string') {
        payload.CustomerMemo.value = payload.CustomerMemo.value
          .replace(staleRentPattern, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
        if (!payload.CustomerMemo.value) delete payload.CustomerMemo;
      }
      if (Array.isArray(payload.Line)) {
        payload.Line = payload.Line.map(line => {
          if (!line || typeof line !== 'object') return line;
          const cleanedLine = { ...line };
          if (typeof cleanedLine.Description === 'string') {
            cleanedLine.Description = cleanedLine.Description
              .replace(staleRentPattern, '')
              .replace(/\(\s*\)|\[\s*\]/g, '')
              .replace(/\s{2,}/g, ' ')
              .trim();
          }
          return cleanedLine;
        });
      }
    }

    return payload;
  } catch (err) {
    console.warn('[Invoice Payload Sanitizer Warning]:', err.message);
    return rawPayload;
  }
}

// ====================================================================
// 1. GLOBAL CONFIGURATION & SECRETS
// ====================================================================
const PORT = Number(process.env.PORT) || 3000;
const RAW_GRAPH_VER = cleanEnv(process.env.GRAPH_API_VERSION, 'v21.0');
const NORMALIZED_GRAPH_VER = RAW_GRAPH_VER.startsWith('v') ? RAW_GRAPH_VER : ('v' + RAW_GRAPH_VER);

const CONFIG = {
  port: PORT,
  meta: {
    verifyToken: cleanEnv(process.env.META_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN),
    accessToken: cleanEnv(process.env.META_ACCESS_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_TOKEN),
    appSecret: cleanEnv(process.env.META_APP_SECRET),
    phoneNumberId: cleanEnv(process.env.META_PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.PHONE_NUMBER_ID),
    wabaId: cleanEnv(process.env.META_WABA_ID || process.env.WHATSAPP_WABA_ID || process.env.WABA_ID),
    clientTemplateName: ACTIVE_CLIENT_TEMPLATE_NAME,
    opsAlertTemplateName: cleanEnv(process.env.WA_OPS_ALERT_TEMPLATE_NAME, 'titan_ops_alert'),
    maintenanceReminderTemplateName: cleanEnv(process.env.WA_MAINT_REMINDER_TEMPLATE_NAME, 'maintenance_reminder'),
    defaultHeroImageUrl: cleanEnv(process.env.JOY_CANNON_DEFAULT_IMAGE_URL),
    targetVerifiedPhone: '14379287172',
    botPhoneNumber: '12892217329',
    graphVersion: NORMALIZED_GRAPH_VER,
    graphApiUrl: ('https://graph.facebook.com/' + NORMALIZED_GRAPH_VER),
    graphV25ApiUrl: 'https://graph.facebook.com/v25.0'
  },
  supabase: {
    url: cleanEnv(process.env.SUPABASE_URL),
    serviceRoleKey: cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
    bucket: cleanEnv(process.env.STORAGE_BUCKET || process.env.SUPABASE_MEDIA_BUCKET, 'titan-private-media'),
    tableDarkMatter: 'dark_matter_vault',
    tableWorkerBindings: cleanEnv(process.env.SUPABASE_BINDINGS_TABLE, 'worker_site_bindings'),
    tableWindowState: cleanEnv(process.env.SUPABASE_WINDOW_STATE_TABLE, 'whatsapp_window_state')
  },
  gemini: {
    apiKey: cleanEnv(process.env.GEMINI_API_KEY),
    model: 'gemini-2.5-pro',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent'
  },
  airtable: {
    apiKey: SANITIZED_AIRTABLE_KEY,
    baseId: SANITIZED_AIRTABLE_BASE,
    endpoint: 'https://api.airtable.com/v0'
  },
  qbo: {
    companyId: cleanEnv(process.env.QBO_COMPANY_ID),
    clientId: cleanEnv(process.env.QBO_CLIENT_ID),
    clientSecret: cleanEnv(process.env.QBO_CLIENT_SECRET),
    accessToken: cleanEnv(process.env.QBO_ACCESS_TOKEN),
    refreshToken: cleanEnv(process.env.QBO_REFRESH_TOKEN) || null,
    baseUrl: 'https://quickbooks.api.intuit.com/v3/company'
  },
  google: {
    apiKey: cleanEnv(process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_GEO_KEY)
  },
  gmail: {
    clientId: cleanEnv(process.env.GMAIL_CLIENT_ID),
    clientSecret: cleanEnv(process.env.GMAIL_CLIENT_SECRET),
    refreshToken: cleanEnv(process.env.GMAIL_REFRESH_TOKEN),
    authenticatedEmail: cleanEnv(process.env.GMAIL_ADDRESS || process.env.GMAIL_USER, 'bburk@bouncepadelcourts.com').toLowerCase()
  }
};

// ====================================================================
// 1B. CANONICAL 9-GATE MILESTONE ENGINE ('NO' | 'YES' | 'PERIMETER LIGHTING')
// ====================================================================
const GATE_CATALOG = {
  1: {
    en: 'Foundation and site readiness',
    es: 'Preparación de base y sitio',
    passive: false,
    requiresLights: false
  },
  2: {
    en: 'Steel frame up',
    es: 'Estructura de acero levantada',
    passive: false,
    requiresLights: false
  },
  3: {
    en: 'Side mesh and upper mesh up',
    es: 'Malla lateral y malla superior instaladas',
    passive: false,
    requiresLights: false
  },
  4: {
    en: 'Glass installed',
    es: 'Vidrio instalado',
    passive: false,
    requiresLights: false
  },
  5: {
    en: 'Silicone applied',
    es: 'Silicona aplicada',
    passive: true,
    requiresLights: false
  },
  6: {
    en: 'Lighting up',
    es: 'Iluminación instalada',
    passive: false,
    requiresLights: true
  },
  7: {
    en: 'Turf installed and sand is in',
    es: 'Césped instalado y arena colocada',
    passive: false,
    requiresLights: false
  },
  8: {
    en: 'Net posts and net are up',
    es: 'Postes de red y red instalados',
    passive: false,
    requiresLights: false
  },
  9: {
    en: 'Site is clean and ready for play!',
    es: '¡Sitio limpio y listo para jugar!',
    passive: false,
    requiresLights: false
  }
};

const CANONICAL_LIGHTS_OPTIONS = {
  YES: 'Yes',
  NO: 'No',
  PERIMETER: 'Perimeter Lighting'
};

function normalizeLightsSelectValue(rawValue) {
  if (rawValue === undefined || rawValue === null) return null;
  if (rawValue === true) return CANONICAL_LIGHTS_OPTIONS.YES;
  if (rawValue === false) return CANONICAL_LIGHTS_OPTIONS.NO;

  const val = String(rawValue).trim().toLowerCase();
  if (!val) return null;
  if (val.includes('perimeter')) {
    return CANONICAL_LIGHTS_OPTIONS.PERIMETER;
  }
  if (val === 'no' || val === 'n' || val === 'false' || val === '0' || val === 'none' || val.includes('no light')) {
    return CANONICAL_LIGHTS_OPTIONS.NO;
  }
  if (val === 'yes' || val === 'y' || val === 'true' || val === '1' || val.includes('standard') || val.includes('post') || val.includes('light')) {
    return CANONICAL_LIGHTS_OPTIONS.YES;
  }
  return null;
}

function getSiteLightingMode(siteRecord) {
  if (!siteRecord || !siteRecord.fields) return 'none';
  const canonical = normalizeLightsSelectValue(siteRecord.fields['Lights']);
  if (canonical === CANONICAL_LIGHTS_OPTIONS.PERIMETER) return 'perimeter';
  if (canonical === CANONICAL_LIGHTS_OPTIONS.YES) return 'standard';
  return 'none';
}

function siteHasLights(siteRecord) {
  return getSiteLightingMode(siteRecord) !== 'none';
}

function getActiveGateNumbersForSite(siteRecord) {
  const hasLights = siteHasLights(siteRecord);
  return Object.entries(GATE_CATALOG)
    .filter(([, meta]) => {
      if (meta.passive) return false;
      if (meta.requiresLights && !hasLights) return false;
      return true;
    })
    .map(([num]) => parseInt(num, 10))
    .sort((a, b) => a - b);
}

function getGateName(gateNumber, lang = 'en', siteRecord = null) {
  const num = parseInt(gateNumber, 10);
  const entry = GATE_CATALOG[num];
  if (!entry) return lang === 'es' ? ('Etapa ' + (num)) : ('Milestone ' + (num));
  if (num === 6 && getSiteLightingMode(siteRecord) === 'perimeter') {
    return lang === 'es' ? 'Iluminación perimetral LED instalada' : 'Perimeter LED lighting installed';
  }
  return lang === 'es' ? entry.es : entry.en;
}

function computeSiteGateProgress(siteRecord, highestOrClearedGates) {
  const activeGateNums = getActiveGateNumbersForSite(siteRecord);
  const totalActiveGates = activeGateNums.length;

  let verifiedActiveCount = 0;
  let passiveSiliconeApplied = false;
  let latestMilestoneNum = 1;

  if (Array.isArray(highestOrClearedGates) && highestOrClearedGates.length > 0) {
    const nums = highestOrClearedGates
      .map(g => {
        if (typeof g === 'number') return g;
        const m = String(g).match(/(\d+)/);
        return m ? parseInt(m[1], 10) : null;
      })
      .filter(n => n !== null && GATE_CATALOG[n]);

    if (nums.includes(5)) passiveSiliconeApplied = true;
    const activeCleared = [...new Set(nums.filter(n => activeGateNums.includes(n)))];
    verifiedActiveCount = activeCleared.length;
    if (nums.length > 0) latestMilestoneNum = Math.max(...nums);
  } else {
    const rawNum = parseInt(highestOrClearedGates, 10) || 1;
    latestMilestoneNum = rawNum;
    if (rawNum >= 5) passiveSiliconeApplied = true;
    verifiedActiveCount = activeGateNums.filter(n => n <= rawNum).length;
  }

  const ratio = totalActiveGates > 0
    ? Math.min(1, Math.max(0, verifiedActiveCount / totalActiveGates))
    : 0;
  const percentInt = Math.round(ratio * 100);
  const milestoneTitleEn = getGateName(latestMilestoneNum, 'en', siteRecord);
  const currentGateLabel = ('' + (milestoneTitleEn) + ' (' + (verifiedActiveCount) + '/' + (totalActiveGates) + ' Verified)');

  return {
    activeGateNums,
    totalActiveGates,
    verifiedActiveCount,
    passiveSiliconeApplied,
    latestMilestoneNum,
    milestoneTitleEn,
    currentGateLabel,
    ratio,
    percentInt
  };
}

function replaceGateNumbersWithNames(text, lang = 'en', siteRecord = null) {
  if (!text || typeof text !== 'string') return text;
  const verifiedWord = lang === 'es' ? 'Verificado' : 'Verified';
  const passiveWord = lang === 'es' ? 'reconocido' : 'acknowledged';
  const activeTotal = siteRecord ? getActiveGateNumbersForSite(siteRecord).length : null;

  let out = text;

  out = out.replace(
    /\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\s*\((\d+)\s*\/\s*(\d+)\s*(?:Verified|Verificado)?\)/gi,
    (_, gNumStr, doneStr, totalStr) => {
      const gNum = parseInt(gNumStr, 10);
      const name = getGateName(gNum, lang, siteRecord);
      if (GATE_CATALOG[gNum]?.passive) {
        return ('' + (name) + ' (' + (passiveWord) + ')');
      }
      if (siteRecord) {
        const prog = computeSiteGateProgress(siteRecord, gNum);
        return ('' + (name) + ' (' + (prog.verifiedActiveCount) + '/' + (prog.totalActiveGates) + ' ' + (verifiedWord) + ')');
      }
      const denom = activeTotal || totalStr;
      return ('' + (name) + ' (' + (doneStr) + '/' + (denom) + ' ' + (verifiedWord) + ')');
    }
  );

  out = out.replace(
    /\b(?:Gates|Puertas|Fases)\s+((?:#?\d{1,2}(?:\s*,\s*|\s+(?:and|y)\s+)?)+)/gi,
    (_, listChunk) => {
      return listChunk.replace(/#?(\d{1,2})/g, (__, nStr) => {
        const n = parseInt(nStr, 10);
        const name = getGateName(n, lang, siteRecord);
        return GATE_CATALOG[n]?.passive ? ('' + (name) + ' (' + (passiveWord) + ')') : name;
      });
    }
  );

  out = out.replace(
    /\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\b/gi,
    (_, gNumStr) => {
      const gNum = parseInt(gNumStr, 10);
      const name = getGateName(gNum, lang, siteRecord);
      return GATE_CATALOG[gNum]?.passive ? ('' + (name) + ' (' + (passiveWord) + ')') : name;
    }
  );

  return out;
}

function extractMilestoneTitleFromText(text, siteRecord = null) {
  const s = String(text || '');
  const gateNumMatch = s.match(/\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\b/i);
  if (gateNumMatch) {
    return getGateName(gateNumMatch[1], 'en', siteRecord);
  }
  if (s.toLowerCase().includes('perimeter led lighting')) {
    return 'Perimeter LED lighting installed';
  }
  for (const entry of Object.values(GATE_CATALOG)) {
    if (s.toLowerCase().includes(entry.en.toLowerCase())) {
      return entry.en;
    }
  }
  return null;
}

CONFIG.GATE_CATALOG = GATE_CATALOG;
CONFIG.CANONICAL_LIGHTS_OPTIONS = CANONICAL_LIGHTS_OPTIONS;
CONFIG.normalizeLightsSelectValue = normalizeLightsSelectValue;
CONFIG.getSiteLightingMode = getSiteLightingMode;
CONFIG.siteHasLights = siteHasLights;
CONFIG.getActiveGateNumbersForSite = getActiveGateNumbersForSite;
CONFIG.getGateName = getGateName;
CONFIG.computeSiteGateProgress = computeSiteGateProgress;
CONFIG.sanitizeOutgoingInvoicePayload = sanitizeOutgoingInvoicePayload;
CONFIG.getNextSequentialQboInvoiceNumber = getNextSequentialQboInvoiceNumber;
// === END OF CHUNK 1 OF 12 ===
// === START OF CHUNK 2 OF 12 ===
// ====================================================================
// 2. STATE MACHINES, DELIVERY RING BUFFER, CIRCUIT BREAKER & AIRTABLE PACER
// ====================================================================
let oracleFileURIs = [];
let schemaDriftEventCount = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;
const ASSIGNMENTS_CACHE_TTL_MS = 3 * 60 * 1000;
const UNBOUND_MEDIA_TTL_MS = 10 * 60 * 1000;
const MULTI_COURT_SELECT_TTL_MS = 10 * 60 * 1000;
const CONTACT_CARD_BUFFER_TTL_MS = 10 * 60 * 1000;
const RECENT_SUBSCRIBER_MEMORY_TTL_MS = 60 * 60 * 1000;
const DRAFT_LOCK_TTL_MS = 10 * 60 * 1000;
const CLIENT_REPLY_TTL_MS = 15 * 60 * 1000;
const BROADCAST_TRACKER_TTL_MS = 48 * 60 * 60 * 1000;
const INSTALL_KIT_SIGNOFF_TTL_MS = 20 * 60 * 1000;
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_DELIVERY_RING_SIZE = 30;
let serverProCircuitOpenUntil = 0;

const pendingNewSiteRequests = new Map();
const pendingUnboundMediaBatches = new Map();
const pendingCourtSelections = new Map();
const pendingContactCardBatches = new Map();
const recentAssignedSubscriberCards = new Map();
const pendingInstallKitSignoffs = new Map();
const processedMessageIds = new Map();
const processedGmailIds = new Set();
const DEDUP_TTL_MS = 300 * 1000;
const draftingSessions = new Map();
const recentEmailThreadsBySender = new Map();
const clientReplySessions = new Map();
const activeAssignmentBroadcasts = new Map();
const recentMetaDeliveries = [];
const latestSiteBatchHeroUrls = new Map();

function extractEmailsClean(input) {
  if (!input) return [];
  const rawStr = Array.isArray(input) ? input.join(', ') : String(input);
  const matches = rawStr.match(/[a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+/g) || [];
  const seen = new Set();
  const out = [];
  for (const m of matches) {
    const clean = m.trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function getContactRawPhone(contactFields = {}) {
  if (!contactFields || typeof contactFields !== 'object') return '';
  return String(
    contactFields['Phone number'] ||
    contactFields['WhatsApp Number'] ||
    contactFields['Phone'] ||
    contactFields['Mobile'] ||
    contactFields['Phone E164'] ||
    ''
  ).trim();
}

function recordMetaDeliveryStatus(statusObj) {
  try {
    if (!statusObj) return;
    const recipient = String(statusObj.recipient_id || 'unknown').replace(/\D/g, '') || 'unknown';
    const status = String(statusObj.status || 'unknown').toLowerCase();
    const msgId = String(statusObj.id || '').trim();
    const errSummary = Array.isArray(statusObj.errors) && statusObj.errors.length > 0
      ? statusObj.errors.map(e => ('' + (e.code) + ': ' + (e.title || e.message || 'Unknown error'))).join(' | ')
      : null;

    const existingIdx = msgId ? recentMetaDeliveries.findIndex(d => d.msgId === msgId) : -1;
    const entry = {
      msgId,
      recipient,
      status,
      error: errSummary,
      updatedAt: new Date().toLocaleTimeString('en-CA', { timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    if (existingIdx >= 0) {
      recentMetaDeliveries[existingIdx] = entry;
    } else {
      recentMetaDeliveries.unshift(entry);
      if (recentMetaDeliveries.length > MAX_DELIVERY_RING_SIZE) {
        recentMetaDeliveries.pop();
      }
    }
  } catch (e) {}
}

function buildMetaDeliveriesCard(workers = [], contacts = []) {
  if (recentMetaDeliveries.length === 0) {
    return '📡 *TITAN OS | OUTBOUND DELIVERY LOG*\n──────────────────────────────\nNo Meta delivery receipts recorded since last boot.';
  }

  const nameByDigits = new Map();
  for (const w of workers) {
    const raw = String(w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || '').replace(/\D/g, '');
    if (raw) nameByDigits.set(raw.slice(-10), w.fields?.['Full Name'] || raw);
  }
  for (const c of contacts) {
    const raw = getContactRawPhone(c.fields).replace(/\D/g, '');
    if (raw && !nameByDigits.has(raw.slice(-10))) {
      nameByDigits.set(raw.slice(-10), c.fields?.['Full Name'] || c.fields?.['Name'] || raw);
    }
  }

  const lines = recentMetaDeliveries.slice(0, 15).map(d => {
    const label = nameByDigits.get(d.recipient.slice(-10)) || ('+' + (d.recipient));
    const icon = d.status === 'failed' ? '❌' : (d.status === 'read' ? '👀' : (d.status === 'delivered' ? '✅' : '📤'));
    const errPart = d.error ? (' — _' + (d.error.slice(0, 80)) + '_') : '';
    return ('' + (icon) + ' *' + (label) + '* (' + (d.updatedAt) + '): ' + (d.status.toUpperCase()) + (errPart));
  });

  const failCount = recentMetaDeliveries.filter(d => d.status === 'failed').length;
  return (
    '📡 *TITAN OS | META DELIVERY RECEIPTS*\n' +
    '──────────────────────────────\n' +
    ('Showing latest *' + (lines.length) + '* (' + (failCount) + ' failed since boot):\n\n') +
    (lines.join('\n') + '\n') +
    '──────────────────────────────\n' +
    '_Error 131047 = outside 24h window (auto-replayed via Utility template)._'
  ).slice(0, 4000);
}

const airtableSchemaCache = {
  discovered: false,
  sitesTable: 'Sites',
  sitesPrimaryField: 'Site Name',
  sitesFields: [],
  sitesFieldTypes: {},
  workersTable: 'Workers',
  contactsTable: 'Contacts',
  contactsFields: [],
  assignmentsTable: 'Daily Assignments',
  reportsTable: 'Reports 2',
  reportsFields: [],
  reportsFieldTypes: {}
};

const memoryCache = {
  sites: null,
  sitesLastFetched: 0,
  workers: null,
  workersLastFetched: 0,
  contacts: null,
  contactsLastFetched: 0,
  assignments: null,
  assignmentsLastFetched: 0,
  coordinates: new Map(),
  qbo: { accessToken: null, refreshToken: null, expiresAt: null }
};

function isExecutiveOrOperationalSite(siteRecord) {
  if (!siteRecord) return false;
  if (whatsapp && typeof whatsapp.isOperationalOrExecutiveSite === 'function') {
    return whatsapp.isOperationalOrExecutiveSite(siteRecord);
  }
  const f = siteRecord.fields || {};
  const mode = String(f['Workflow Mode'] || '').trim().toUpperCase();
  const readiness = String(f['Build Readiness Gate'] || '').toUpperCase();
  const name = String(f['Site Name'] || '').trim().toLowerCase();
  return mode === 'EXECUTIVE' || readiness.includes('OPERATIONAL') || name === 'factory' || name === 'executive leadership';
}

function getActiveOracleURIs() {
  if (Array.isArray(oracleFileURIs) && oracleFileURIs.length > 0) {
    return oracleFileURIs;
  }
  if (oracle && typeof oracle.getOracleFileURIs === 'function') {
    const live = oracle.getOracleFileURIs();
    if (Array.isArray(live) && live.length > 0) {
      oracleFileURIs = live;
      return live;
    }
  }
  return [];
}

async function fetchWithExponentialBackoff(url, options = {}, retries = 2, timeoutMs = 30000) {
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
      throw new Error('HTTP ' + (res.status));
    } catch (err) {
      clearTimeout(timer);
      if (attempt === retries) throw err;
      const delay = 1000 * Math.pow(2, attempt);
      console.warn('[Network Retry] Attempt ' + (attempt + 1) + ' failed for ' + (safeUrl) + ' (' + (err.message) + '). Retrying in ' + (delay) + 'ms...');
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

async function callGeminiResilient(config, bodyObj, preferFlash = false) {
  const proUrl = ('' + (config.gemini.endpoint) + '?key=' + (config.gemini.apiKey));
  const flashUrl = ('' + (String(config.gemini.endpoint || '').replace('gemini-2.5-pro', 'gemini-2.5-flash')) + '?key=' + (config.gemini.apiKey));
  const proBypassActive = Date.now() < serverProCircuitOpenUntil;

  let ordered;
  if (preferFlash) {
    ordered = proBypassActive
      ? [{ label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 25000 }]
      : [
          { label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 25000 },
          { label: 'gemini-2.5-pro', url: proUrl, timeoutMs: 20000 }
        ];
  } else if (proBypassActive) {
    ordered = [{ label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 28000 }];
  } else {
    ordered = [
      { label: 'gemini-2.5-pro', url: proUrl, timeoutMs: 20000 },
      { label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 28000 }
    ];
  }

  const bodyStr = JSON.stringify(bodyObj);
  let lastRes = null;

  for (let i = 0; i < ordered.length; i++) {
    const target = ordered[i];
    try {
      const res = await fetchWithExponentialBackoff(target.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr
      }, i === 0 && ordered.length > 1 ? 0 : 1, target.timeoutMs);

      if (res && res.ok) {
        if (target.label === 'gemini-2.5-pro' && serverProCircuitOpenUntil !== 0) {
          serverProCircuitOpenUntil = 0;
        }
        return res;
      }

      lastRes = res;
      const status = res ? res.status : 'NET';
      if (target.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
        serverProCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
        console.warn('[Server Circuit Breaker] Tripped gemini-2.5-pro cooldown for 10m (HTTP ' + (status) + '). Failing over to gemini-2.5-flash.');
      } else {
        console.warn('[Server Gemini Cascade] ' + (target.label) + ' returned HTTP ' + (status) + '. Failing over...');
      }
    } catch (err) {
      if (target.label === 'gemini-2.5-pro') {
        serverProCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
        console.warn('[Server Circuit Breaker] Tripped gemini-2.5-pro cooldown for 10m (' + (err.message) + '). Failing over to gemini-2.5-flash.');
      } else {
        console.warn('[Server Gemini Cascade] ' + (target.label) + ' exception (' + (err.message) + ').');
      }
    }
  }
  return lastRes;
}

let airtableQueueTail = Promise.resolve();
let lastAirtableRequestTime = 0;
const AIRTABLE_MIN_SPACING_MS = 260;

function scheduleAirtableRequest(fn) {
  const run = async () => {
    const elapsed = Date.now() - lastAirtableRequestTime;
    if (elapsed < AIRTABLE_MIN_SPACING_MS) {
      await new Promise(r => setTimeout(r, AIRTABLE_MIN_SPACING_MS - elapsed));
    }
    lastAirtableRequestTime = Date.now();
    return await fn();
  };
  const next = airtableQueueTail.then(run, run);
  airtableQueueTail = next.catch(() => {});
  return next;
}

async function airtablePacedFetch(url, options = {}, retries = 3) {
  return scheduleAirtableRequest(async () => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const res = await fetch(url, options);
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        if (attempt === retries) return res;
        const retryAfterHeader = Number(res.headers?.get?.('retry-after') || 0);
        const backoffMs = retryAfterHeader > 0
          ? retryAfterHeader * 1000
          : 1500 * Math.pow(2, attempt);
        console.warn('[Airtable Pacer] HTTP ' + (res.status) + ' received. Backing off ' + (backoffMs) + 'ms (attempt ' + (attempt + 1) + '/' + (retries) + ')...');
        await new Promise(r => setTimeout(r, backoffMs));
        lastAirtableRequestTime = Date.now();
        continue;
      }
      return res;
    }
  });
}

async function discoverAirtableBaseSchema(force = false) {
  if (airtableSchemaCache.discovered && !force) return airtableSchemaCache;
  if (!CONFIG.airtable.apiKey || !CONFIG.airtable.baseId) return airtableSchemaCache;

  try {
    const schemaUrl = ('' + (CONFIG.airtable.endpoint) + '/meta/bases/' + (CONFIG.airtable.baseId) + '/tables');
    const res = await airtablePacedFetch(schemaUrl, {
      headers: { 'Authorization': ('Bearer ' + (CONFIG.airtable.apiKey)) }
    }, 2);

    if (!res || !res.ok) {
      console.warn('[Airtable Schema] Meta lookup returned HTTP ' + (res ? res.status : 'Network Error') + ' (using default table names).');
      return airtableSchemaCache;
    }

    const data = await res.json();
    const tables = data.tables || [];

    if (tables.length > 0) {
      console.log('[Airtable Schema] Discovered ' + (tables.length) + ' tables: ' + (tables.map(t => ('' + (t.name) + ' (' + (t.id) + ')')).join(', ')));

      const sitesMeta =
        tables.find(t => t.name.trim().toLowerCase() === 'sites') ||
        tables.find(t => t.id === 'tblxtDkCjankGSl1J') ||
        tables.find(t => /\b(sites|courts)\b/i.test(t.name) && !/inbound|message|report|assign/i.test(t.name));

      if (sitesMeta) {
        airtableSchemaCache.sitesTable = sitesMeta.name;
        airtableSchemaCache.sitesFields = (sitesMeta.fields || []).map(f => f.name);
        const sTypes = {};
        (sitesMeta.fields || []).forEach(f => { sTypes[f.name] = f.type; });
        airtableSchemaCache.sitesFieldTypes = sTypes;

        const primaryFieldObj = (sitesMeta.fields || []).find(f => f.id === sitesMeta.primaryFieldId) || sitesMeta.fields?.[0];
        if (primaryFieldObj?.name) {
          airtableSchemaCache.sitesPrimaryField = primaryFieldObj.name;
        }
        console.log('[Airtable Schema] Bound Sites -> "' + (sitesMeta.name) + '" | Primary: "' + (airtableSchemaCache.sitesPrimaryField) + '" | Columns: [' + (airtableSchemaCache.sitesFields.join(', ')) + ']');
      }

      const workersMeta =
        tables.find(t => t.name.trim().toLowerCase() === 'workers') ||
        tables.find(t => /\bworker|staff|crew\b/i.test(t.name));
      if (workersMeta) airtableSchemaCache.workersTable = workersMeta.name;

      const contactsMeta =
        tables.find(t => t.name.trim().toLowerCase() === 'contacts') ||
        tables.find(t => /\bcontact|client|lead|partner\b/i.test(t.name));
      if (contactsMeta) {
        airtableSchemaCache.contactsTable = contactsMeta.name;
        airtableSchemaCache.contactsFields = (contactsMeta.fields || []).map(f => f.name);
      }

      const assignmentsMeta =
        tables.find(t => t.name.trim().toLowerCase() === 'daily assignments') ||
        tables.find(t => /\bassignment|ticket|work order\b/i.test(t.name));
      if (assignmentsMeta) airtableSchemaCache.assignmentsTable = assignmentsMeta.name;

      const reportsMeta =
        tables.find(t => t.name.trim().toLowerCase() === 'reports 2') ||
        tables.find(t => t.id === 'tblc7FCmSZzHnBXd9') ||
        tables.find(t => /\breports?\b/i.test(t.name) && !/status/i.test(t.name));
      if (reportsMeta) {
        airtableSchemaCache.reportsTable = reportsMeta.name;
        airtableSchemaCache.reportsFields = (reportsMeta.fields || []).map(f => f.name);
        const rTypes = {};
        (reportsMeta.fields || []).forEach(f => { rTypes[f.name] = f.type; });
        airtableSchemaCache.reportsFieldTypes = rTypes;
        console.log('[Airtable Schema] Bound Reports -> "' + (reportsMeta.name) + '" | Columns: [' + (airtableSchemaCache.reportsFields.join(', ')) + ']');
      }

      airtableSchemaCache.discovered = true;
    }
  } catch (err) {
    console.warn('[Airtable Schema] Discovery warning:', err.message);
  }
  return airtableSchemaCache;
}

const AIRTABLE_ROLLOVER_WARN_THRESHOLD = Number(process.env.AIRTABLE_ROLLOVER_WARN_THRESHOLD) || 12000;
const airtableRolloverWarnedTables = new Set();

function checkAirtableRolloverWarning(tableName, countOrEstimate) {
  try {
    const label = String(tableName || 'Airtable');
    const n = Number(countOrEstimate) || 0;
    if (n >= AIRTABLE_ROLLOVER_WARN_THRESHOLD && !airtableRolloverWarnedTables.has(label)) {
      airtableRolloverWarnedTables.add(label);
      console.warn(
        '[Airtable Capacity Watch] Table "' + label + '" has reached ' + n +
        ' records (threshold: ' + AIRTABLE_ROLLOVER_WARN_THRESHOLD +
        '). Time to plan rolling historical records to Supabase so Airtable stays lean as you scale toward 200 courts.'
      );
    }
  } catch (err) {}
}

async function fetchAllAirtableRecords(tableNameOrId, filterFormula = '', sortConfig = '') {
  const records = [];
  let offset = null;
  do {
    let url = ('' + (CONFIG.airtable.endpoint) + '/' + (CONFIG.airtable.baseId) + '/' + (encodeURIComponent(tableNameOrId)) + '?pageSize=100&');
    if (filterFormula) url += ('filterByFormula=' + (encodeURIComponent(filterFormula)) + '&');
    if (sortConfig) url += ('' + (sortConfig) + '&');
    if (offset) url += ('offset=' + (encodeURIComponent(offset)));

    const res = await airtablePacedFetch(url, {
      headers: { 'Authorization': ('Bearer ' + (CONFIG.airtable.apiKey)) }
    }, 3);

    if (!res || !res.ok) {
      const errBody = res ? await res.text().catch(() => '') : 'Network error';
      throw new Error('HTTP ' + (res ? res.status : 'NET') + ' on ' + (tableNameOrId) + ': ' + (errBody.slice(0, 140)));
    }

    const data = await res.json();
    if (Array.isArray(data.records)) {
      records.push(...data.records);
    }
    offset = data.offset || null;
  } while (offset);
  if (!filterFormula && records.length >= AIRTABLE_ROLLOVER_WARN_THRESHOLD) {
    checkAirtableRolloverWarning(tableNameOrId, records.length);
  }
  return records;
}

function getSiteDisplayName(siteRecord) {
  if (!siteRecord || !siteRecord.fields) return 'Unnamed Court';
  const f = siteRecord.fields;
  const primary = airtableSchemaCache.sitesPrimaryField;
  return String(
    f[primary] ||
    f['Site Name'] ||
    f['Name'] ||
    f['Court Name'] ||
    f['Project Name'] ||
    f['Site'] ||
    siteRecord.id
  ).trim();
}

async function getCachedSites(forceRefresh = false) {
  const now = Date.now();
  const hasCachedData = Array.isArray(memoryCache.sites) && memoryCache.sites.length > 0;
  const isExpired = now - memoryCache.sitesLastFetched > CACHE_TTL_MS;

  if (forceRefresh || !hasCachedData) {
    try {
      let fresh = await fetchAllAirtableRecords(airtableSchemaCache.sitesTable);
      if (fresh.length === 0 && airtableSchemaCache.sitesTable !== 'Sites') {
        fresh = await fetchAllAirtableRecords('Sites');
      }
      if (Array.isArray(fresh) && fresh.length > 0) {
        memoryCache.sites = fresh;
        memoryCache.sitesLastFetched = Date.now();
        console.log('[Cache Engine] Refreshed ' + (memoryCache.sites.length) + ' Sites from Airtable into RAM');

        setTimeout(async () => {
          for (const s of memoryCache.sites) {
            if (isExecutiveOrOperationalSite(s)) continue;
            try { await whatsapp.resolveCoordinates(CONFIG, memoryCache, s, airtableWriteWithAutoDrop); } catch (e) {}
          }
        }, 1000);
      }
    } catch (err) {
      console.warn('[Cache Engine] Sites fetch failed (preserving existing cache):', err.message);
    }
    return memoryCache.sites || [];
  }

  if (isExpired && hasCachedData) {
    fetchAllAirtableRecords(airtableSchemaCache.sitesTable).then(freshData => {
      if (Array.isArray(freshData) && freshData.length > 0) {
        memoryCache.sites = freshData;
        memoryCache.sitesLastFetched = Date.now();
      }
    }).catch(() => {});
  }
  return memoryCache.sites || [];
}

async function getCachedWorkers(forceRefresh = false) {
  const now = Date.now();
  const hasCachedData = Array.isArray(memoryCache.workers) && memoryCache.workers.length > 0;
  const isExpired = now - memoryCache.workersLastFetched > CACHE_TTL_MS;

  if (forceRefresh || !hasCachedData) {
    try {
      const fresh = await fetchAllAirtableRecords(airtableSchemaCache.workersTable);
      if (Array.isArray(fresh) && fresh.length > 0) {
        memoryCache.workers = fresh;
        memoryCache.workersLastFetched = Date.now();
        console.log('[Cache Engine] Refreshed ' + (memoryCache.workers.length) + ' Workers from Airtable into RAM');
      }
    } catch (err) {
      console.warn('[Cache Engine] Workers fetch failed:', err.message);
    }
    return memoryCache.workers || [];
  }

  if (isExpired && hasCachedData) {
    fetchAllAirtableRecords(airtableSchemaCache.workersTable).then(freshData => {
      if (Array.isArray(freshData) && freshData.length > 0) {
        memoryCache.workers = freshData;
        memoryCache.workersLastFetched = Date.now();
      }
    }).catch(() => {});
  }
  return memoryCache.workers || [];
}

async function getCachedContacts(forceRefresh = false) {
  const now = Date.now();
  const hasCachedData = Array.isArray(memoryCache.contacts) && memoryCache.contacts.length > 0;
  const isExpired = now - memoryCache.contactsLastFetched > CACHE_TTL_MS;

  if (!forceRefresh && hasCachedData && !isExpired) {
    return memoryCache.contacts;
  }

  try {
    const fresh = await fetchAllAirtableRecords(airtableSchemaCache.contactsTable);
    if (Array.isArray(fresh) && fresh.length > 0) {
      memoryCache.contacts = fresh;
      memoryCache.contactsLastFetched = Date.now();
      console.log('[Cache Engine] Refreshed ' + (memoryCache.contacts.length) + ' Contacts from Airtable into RAM');
    }
    return memoryCache.contacts || [];
  } catch (err) {
    console.warn('[Cache Engine] Contacts fetch skipped:', err.message);
    return memoryCache.contacts || [];
  }
}

async function getCachedOpenAssignments(forceRefresh = false) {
  const now = Date.now();
  const hasCachedData = Array.isArray(memoryCache.assignments) && memoryCache.assignments.length > 0;
  const isExpired = now - memoryCache.assignmentsLastFetched > ASSIGNMENTS_CACHE_TTL_MS;
  const formula = "AND({Status} != 'Complete', {Status} != 'Cancelled')";
  const sort = 'sort%5B0%5D%5Bfield%5D=Assignment%20ID&sort%5B0%5D%5Bdirection%5D=desc';

  if (forceRefresh || !hasCachedData) {
    try {
      const fresh = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, formula, sort);
      if (Array.isArray(fresh)) {
        memoryCache.assignments = fresh;
        memoryCache.assignmentsLastFetched = Date.now();
      }
    } catch (err) {
      console.warn('[Cache Engine] Open Assignments fetch failed:', err.message);
    }
    return memoryCache.assignments || [];
  }

  if (isExpired && hasCachedData) {
    fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, formula, sort).then(freshData => {
      if (Array.isArray(freshData)) {
        memoryCache.assignments = freshData;
        memoryCache.assignmentsLastFetched = Date.now();
      }
    }).catch(() => {});
  }
  return memoryCache.assignments || [];
}

async function hydrateQBOCache() {
  if (finance && typeof finance.syncQboCredentialsFromSupabase === 'function') {
    const synced = await finance.syncQboCredentialsFromSupabase(CONFIG);
    if (synced) {
      memoryCache.qbo.accessToken = CONFIG.qbo.accessToken;
      memoryCache.qbo.refreshToken = CONFIG.qbo.refreshToken;
      console.log('[Cache Engine] Hydrated QBO credentials from Supabase vault via finance module.');
      return;
    }
  }

  if (!CONFIG.supabase.url || !CONFIG.supabase.serviceRoleKey) return;
  try {
    const supabase = createClient(CONFIG.supabase.url, CONFIG.supabase.serviceRoleKey);
    const { data, error } = await supabase.from('qbo_credentials').select('access_token, refresh_token, expires_at').eq('id', 'primary_tenant').single();
    if (error) throw error;
    if (data && data.access_token && !data.access_token.includes('pending_auth')) {
      const expiresAt = new Date(data.expires_at).getTime();
      const now = Date.now();
      if (now >= expiresAt - 300000 && data.refresh_token && CONFIG.qbo.clientId && CONFIG.qbo.clientSecret) {
        const basicAuth = Buffer.from('' + (CONFIG.qbo.clientId) + ':' + (CONFIG.qbo.clientSecret)).toString('base64');
        const refreshRes = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', 'Authorization': ('Basic ' + (basicAuth)) },
          body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: data.refresh_token })
        });
        if (refreshRes.ok) {
          const refreshed = await refreshRes.json();
          const newExpiresAt = new Date(Date.now() + (refreshed.expires_in * 1000)).toISOString();
          await supabase.from('qbo_credentials').update({
            access_token: refreshed.access_token,
            refresh_token: refreshed.refresh_token || data.refresh_token,
            expires_at: newExpiresAt,
            updated_at: new Date().toISOString()
          }).eq('id', 'primary_tenant');
          data.access_token = refreshed.access_token;
          data.refresh_token = refreshed.refresh_token || data.refresh_token;
        }
      }
      memoryCache.qbo.accessToken = String(data.access_token).trim();
      memoryCache.qbo.refreshToken = String(data.refresh_token).trim();
      memoryCache.qbo.expiresAt = new Date(data.expires_at).getTime();
      CONFIG.qbo.accessToken = memoryCache.qbo.accessToken;
      CONFIG.qbo.refreshToken = memoryCache.qbo.refreshToken;
    }
  } catch (err) {
    console.warn('[Cache Engine] Failed to hydrate QBO credentials:', err.message);
  }
}

async function airtableWriteWithAutoDrop(tableName, payload, recordId = null, retries = 2) {
  if (!payload || Object.keys(payload).length === 0) {
    return { success: false, writtenFields: {}, droppedFields: [], record: null };
  }
  let resolvedTable = tableName;
  if (tableName === 'Sites') resolvedTable = airtableSchemaCache.sitesTable;
  else if (tableName === 'Contacts') resolvedTable = airtableSchemaCache.contactsTable;
  else if (tableName === 'Workers') resolvedTable = airtableSchemaCache.workersTable;
  else if (tableName === 'Reports 2') resolvedTable = airtableSchemaCache.reportsTable;
  else if (tableName === 'Daily Assignments') resolvedTable = airtableSchemaCache.assignmentsTable;

  const url = recordId
    ? ('' + (CONFIG.airtable.endpoint) + '/' + (CONFIG.airtable.baseId) + '/' + (encodeURIComponent(resolvedTable)) + '/' + (recordId))
    : ('' + (CONFIG.airtable.endpoint) + '/' + (CONFIG.airtable.baseId) + '/' + (encodeURIComponent(resolvedTable)));
  const method = recordId ? 'PATCH' : 'POST';
  const currentPayload = { fields: { ...payload }, typecast: true };
  const droppedFields = [];
  const targetLabel = recordId ? ('' + (resolvedTable) + ':' + (recordId)) : ('' + (resolvedTable) + ':NEW');

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (Object.keys(currentPayload.fields).length === 0) {
        console.warn('[Airtable Auto-Healer] [' + (new Date().toISOString()) + '] All fields dropped on ' + (targetLabel) + '; skipping empty write.');
        return { success: false, writtenFields: {}, droppedFields, record: null };
      }
      const res = await airtablePacedFetch(url, {
        method,
        headers: { 'Authorization': ('Bearer ' + (CONFIG.airtable.apiKey)), 'Content-Type': 'application/json' },
        body: JSON.stringify(currentPayload)
      }, 2);
      if (res && res.ok) {
        let data = await res.json();
        if (droppedFields.length > 0) {
          schemaDriftEventCount += droppedFields.length;
          const driftStamp = ('[SCHEMA_DRIFT ' + (new Date().toISOString()) + '] Dropped on ' + (targetLabel) + ': ' + (droppedFields.join(', ')));
          console.warn(driftStamp);

          if (recordId && typeof currentPayload.fields['Last Note'] === 'string' && !currentPayload.fields['Last Note'].includes('[SCHEMA_DRIFT')) {
            const noteWithDrift = ('' + (driftStamp) + '\n' + (currentPayload.fields['Last Note']));
            const noteRes = await airtablePacedFetch(url, {
              method: 'PATCH',
              headers: { 'Authorization': ('Bearer ' + (CONFIG.airtable.apiKey)), 'Content-Type': 'application/json' },
              body: JSON.stringify({ fields: { 'Last Note': noteWithDrift }, typecast: true })
            }, 1);
            if (noteRes && noteRes.ok) {
              data = await noteRes.json();
              currentPayload.fields['Last Note'] = noteWithDrift;
            }
          }
        }
        if (metrics && metrics.incrementMetric) metrics.incrementMetric('database_mutations');
        if (!recordId) {
          const cachedLen =
            resolvedTable === airtableSchemaCache.assignmentsTable ? (memoryCache.assignments?.length || 0) :
            resolvedTable === airtableSchemaCache.sitesTable ? (memoryCache.sites?.length || 0) :
            resolvedTable === airtableSchemaCache.contactsTable ? (memoryCache.contacts?.length || 0) : 0;
          if (cachedLen + 1 >= AIRTABLE_ROLLOVER_WARN_THRESHOLD) {
            checkAirtableRolloverWarning(resolvedTable, cachedLen + 1);
          }
        }
        return { success: true, writtenFields: currentPayload.fields, droppedFields, record: data };
      }
      const errorData = res ? await res.json().catch(() => ({})) : {};
      const errorMsg = errorData?.error?.message || '';
      if (res && res.status === 422) {
        const match = errorMsg.match(/(?:field\s*name|field)\s*[:]?\s*["'\\]+([^"'\\]+)["'\\]+/i) || errorMsg.match(/["'\\]+([^"'\\]+)["'\\]+\s*does not exist/i);
        if (match && match[1]) {
          const badField = match[1];
          droppedFields.push('' + (badField) + '(field)');
          console.warn('[Airtable Auto-Healer] [' + (new Date().toISOString()) + '] Dropping invalid schema field "' + (badField) + '" on ' + (targetLabel) + ': ' + (errorMsg.slice(0, 140)));
          delete currentPayload.fields[badField];
          continue;
        }
        const optMatch = errorMsg.match(/create new select option\s*["'\\]+([^"'\\]+)["'\\]+/i);
        if (optMatch && optMatch[1]) {
          const badOption = optMatch[1];
          const offendingKey = Object.keys(currentPayload.fields).find(k => String(currentPayload.fields[k]) === badOption);
          if (offendingKey) {
            droppedFields.push('' + (offendingKey) + '="' + (badOption) + '"(option)');
            console.warn('[Airtable Auto-Healer] [' + (new Date().toISOString()) + '] Dropping invalid select option "' + (badOption) + '" on "' + (offendingKey) + '" (' + (targetLabel) + ')');
            delete currentPayload.fields[offendingKey];
            continue;
          }
        }
      }
      throw new Error('HTTP ' + (res ? res.status : 'NET') + ': ' + (errorMsg));
    } catch (err) {
      console.error('[Airtable Write Error] [' + (new Date().toISOString()) + '] ' + (targetLabel) + ':', err.message);
      if (attempt === retries) return { success: false, writtenFields: {}, droppedFields, record: null };
    }
  }
  return { success: false, writtenFields: {}, droppedFields, record: null };
}

async function storePassiveDarkMatterNote(config, rawNoteText, speakerName = 'Executive', siteName = 'Team Pulse') {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !rawNoteText) return false;
  try {
    const cleanNote = String(rawNoteText).trim();
    const url = ('' + (config.supabase.url) + '/rest/v1/' + (config.supabase.tableDarkMatter));
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        site_name: siteName,
        raw_text: ('[PASSIVE THEME - ' + (speakerName) + '] ' + (cleanNote)),
        distilled_context: ('[Passive / Non-Actionable Field Theme] ' + (cleanNote))
      })
    });
    return Boolean(res && res.ok);
  } catch (err) {
    console.warn('[Dark Matter Vault] Passive note skipped:', err.message);
    return false;
  }
}

CONFIG.getCachedOpenAssignments = getCachedOpenAssignments;
CONFIG.getCachedContacts = getCachedContacts;
CONFIG.getCachedSites = getCachedSites;
CONFIG.getCachedWorkers = getCachedWorkers;
CONFIG.airtableWriteWithAutoDrop = airtableWriteWithAutoDrop;
CONFIG.storePassiveDarkMatterNote = storePassiveDarkMatterNote;
CONFIG.sendWhatsAppButtons = (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, body, btns);
// === END OF CHUNK 2 OF 12 ===
// === START OF CHUNK 3 OF 12 ===
// ====================================================================
// 2B. MULTILINGUAL FORENSIC PAYLOAD BUILDER, FRESH VIDEO FRAME & BOM HOOK
// ====================================================================

const childProcess = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function buildGeminiMediaPart(mediaItem) {
  if (!mediaItem) return null;
  const mimeType = mediaItem.mimeType || (mediaItem.type === 'video' ? 'video/mp4' : 'image/jpeg');
  if (mediaItem.uri) {
    return { file_data: { mime_type: mimeType, file_uri: mediaItem.uri } };
  }
  if (mediaItem.buffer && mediaItem.buffer.length > 0 && mediaItem.buffer.length <= 15 * 1024 * 1024) {
    return { inline_data: { mime_type: mimeType, data: mediaItem.buffer.toString('base64') } };
  }
  return null;
}

async function uploadMediaBufferToGeminiFileApi(config, buffer, mimeType, displayName = 'titan_media') {
  if (!config?.gemini?.apiKey || !buffer || buffer.length === 0) return null;
  try {
    const startRes = await fetchWithExponentialBackoff(
      ('https://generativelanguage.googleapis.com/upload/v1beta/files?key=' + (config.gemini.apiKey)),
      {
        method: 'POST',
        headers: {
          'X-Goog-Upload-Protocol': 'resumable',
          'X-Goog-Upload-Command': 'start',
          'X-Goog-Upload-Header-Content-Length': String(buffer.length),
          'X-Goog-Upload-Header-Content-Type': mimeType,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ file: { display_name: displayName } })
      },
      2
    );

    if (!startRes || !startRes.ok) {
      console.warn('[Gemini File API] Start upload failed: ' + (startRes ? startRes.status : 'NET'));
      return null;
    }

    const uploadUrl = startRes.headers.get('x-goog-upload-url');
    if (!uploadUrl) return null;

    const uploadRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Length': String(buffer.length),
        'X-Goog-Upload-Offset': '0',
        'X-Goog-Upload-Command': 'upload, finalize'
      },
      body: buffer
    });

    if (!uploadRes || !uploadRes.ok) {
      console.warn('[Gemini File API] Finalize upload failed: ' + (uploadRes ? uploadRes.status : 'NET'));
      return null;
    }

    const fileData = await uploadRes.json();
    const fileObj = fileData?.file || fileData;
    const fileUri = fileObj?.uri;
    const fileName = fileObj?.name;

    if (!fileUri) return null;

    if (fileName && fileObj?.state && fileObj.state !== 'ACTIVE') {
      for (let i = 0; i < 15; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const pollRes = await fetch('https://generativelanguage.googleapis.com/v1beta/' + (fileName) + '?key=' + (config.gemini.apiKey));
        if (pollRes && pollRes.ok) {
          const pollData = await pollRes.json();
          if (pollData.state === 'ACTIVE') return fileUri;
          if (pollData.state === 'FAILED') {
            console.warn('[Gemini File API] Video processing failed for ' + (fileName));
            return null;
          }
        }
      }
    }

    return fileUri;
  } catch (err) {
    console.warn('[Gemini File API] Upload exception:', err.message);
    return null;
  }
}

function getLatestVideoItemFromBatch(batchItems = []) {
  if (!Array.isArray(batchItems) || batchItems.length === 0) return null;
  for (let i = batchItems.length - 1; i >= 0; i--) {
    const item = batchItems[i];
    if (item && item.type === 'video' && item.buffer && item.buffer.length > 0) {
      return { item, index: i };
    }
  }
  return null;
}

async function extractFreshKeyframeJpegFromVideoBuffer(videoBuffer) {
  if (!videoBuffer || videoBuffer.length === 0) return null;

  let ffmpegCmd = 'ffmpeg';
  try {
    const staticFfmpeg = require('ffmpeg-static');
    if (staticFfmpeg) ffmpegCmd = staticFfmpeg;
  } catch (e) {}

  const tmpId = crypto.randomUUID();
  const inPath = path.join(os.tmpdir(), ('titan_vid_' + tmpId + '.mp4'));
  const outPath = path.join(os.tmpdir(), ('titan_frame_' + tmpId + '.jpg'));

  try {
    await fs.promises.writeFile(inPath, videoBuffer);
    await new Promise((resolve, reject) => {
      childProcess.execFile(
        ffmpegCmd,
        ['-y', '-ss', '00:00:01.000', '-i', inPath, '-frames:v', '1', '-q:v', '2', outPath],
        { timeout: 12000 },
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    });
    const frameBuf = await fs.promises.readFile(outPath);
    if (frameBuf && frameBuf.length > 500) {
      return frameBuf;
    }
  } catch (firstTryErr) {
    try {
      await new Promise((resolve, reject) => {
        childProcess.execFile(
          ffmpegCmd,
          ['-y', '-i', inPath, '-frames:v', '1', '-q:v', '2', outPath],
          { timeout: 12000 },
          (err) => {
            if (err) return reject(err);
            resolve();
          }
        );
      });
      const fallbackFrameBuf = await fs.promises.readFile(outPath);
      if (fallbackFrameBuf && fallbackFrameBuf.length > 500) {
        return fallbackFrameBuf;
      }
    } catch (secondErr) {}
  } finally {
    fs.promises.unlink(inPath).catch(() => {});
    fs.promises.unlink(outPath).catch(() => {});
  }
  return null;
}

async function uploadFreshBufferToSupabaseSignedUrl(config, buffer, mimeType = 'image/jpeg', prefix = 'joy_hero') {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !buffer) return null;
  try {
    if (whatsapp && typeof whatsapp.uploadMediaToSupabaseVault === 'function') {
      const vaulted = await whatsapp.uploadMediaToSupabaseVault(config, { buffer, mimeType });
      if (vaulted) return vaulted;
    }
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const ext = mimeType.includes('png') ? 'png' : (mimeType.includes('mp4') || mimeType.includes('video') ? 'mp4' : 'jpg');
    const filePath = ('' + (yyyy) + '/' + (mm) + '/' + (prefix) + '_' + (crypto.randomUUID()) + '.' + (ext));
    const bucket = config.supabase.bucket || 'titan-private-media';
    const uploadUrl = ('' + (config.supabase.url) + '/storage/v1/object/' + (bucket) + '/' + (filePath));

    const uploadRes = await fetchWithExponentialBackoff(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': mimeType
      },
      body: buffer
    }, 1, 25000);

    if (!uploadRes || !uploadRes.ok) return null;

    const signRes = await fetchWithExponentialBackoff(('' + (config.supabase.url) + '/storage/v1/object/sign/' + (bucket) + '/' + (filePath)), {
      method: 'POST',
      headers: {
        'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 604800 })
    }, 1, 15000);

    if (!signRes || !signRes.ok) return null;
    const signData = await signRes.json();
    return signData?.signedURL ? ('' + (config.supabase.url) + '/storage/v1' + (signData.signedURL)) : null;
  } catch (err) {
    console.warn('[Fresh Hero Vault Upload] Skipped:', err.message);
    return null;
  }
}

async function prepareFreshBatchHeroFromLatestVideo(config, batchObj) {
  try {
    if (!batchObj || !Array.isArray(batchObj.items) || batchObj.items.length === 0) return null;

    const latestVideoHit = getLatestVideoItemFromBatch(batchObj.items);
    if (latestVideoHit && latestVideoHit.item.buffer) {
      const frameJpeg = await extractFreshKeyframeJpegFromVideoBuffer(latestVideoHit.item.buffer);
      if (frameJpeg) {
        const freshHeroUrl = await uploadFreshBufferToSupabaseSignedUrl(config, frameJpeg, 'image/jpeg', 'joy_vidframe');
        batchObj.freshHeroJpegBuffer = frameJpeg;
        batchObj.freshHeroImageUrl = freshHeroUrl || null;
        if (batchObj.site?.id) {
          latestSiteBatchHeroUrls.set(batchObj.site.id, {
            jpegBuffer: frameJpeg,
            imageUrl: freshHeroUrl || null,
            updatedAtMs: Date.now()
          });
        }
        console.log('[Joy Cannon Fresh Frame] Extracted fresh JPEG keyframe from LAST video in batch' + (freshHeroUrl ? ' & signed to Supabase.' : '.'));
        return { jpegBuffer: frameJpeg, imageUrl: freshHeroUrl };
      }
    }

    for (let i = batchObj.items.length - 1; i >= 0; i--) {
      const it = batchObj.items[i];
      if (it && it.type === 'image' && it.buffer) {
        const freshImgUrl = await uploadFreshBufferToSupabaseSignedUrl(config, it.buffer, it.mimeType || 'image/jpeg', 'joy_photo');
        batchObj.freshHeroJpegBuffer = it.buffer;
        batchObj.freshHeroImageUrl = freshImgUrl || null;
        if (batchObj.site?.id) {
          latestSiteBatchHeroUrls.set(batchObj.site.id, {
            jpegBuffer: it.buffer,
            imageUrl: freshImgUrl || null,
            updatedAtMs: Date.now()
          });
        }
        return { jpegBuffer: it.buffer, imageUrl: freshImgUrl };
      }
    }
  } catch (err) {
    console.warn('[prepareFreshBatchHeroFromLatestVideo] Fallback:', err.message);
  }
  return null;
}

async function extractVideoVisualAndSpokenIntent(config, mediaItem, registeredSiteNames = [], boundSite = null) {
  try {
    if (!config?.gemini?.apiKey || !mediaItem) return null;
    const mediaPart = buildGeminiMediaPart(mediaItem);
    if (!mediaPart) return null;

    const boundSiteName = boundSite ? getSiteDisplayName(boundSite) : 'None';
    const prompt =
      'Inspect this Bounce Padel video for BOTH spoken voice instructions and visual evidence.\n' +
      'Bound Site: ' + (boundSiteName) + '\n' +
      'Registered Sites: ' + (JSON.stringify(registeredSiteNames.slice(0, 120))) + '\n' +
      'Return STRICTLY JSON:\n' +
      '{\n' +
      '  "has_spoken_voice": false,\n' +
      '  "spoken_transcript_en": "",\n' +
      '  "referenced_site_name": null,\n' +
      '  "is_pure_command_query": false,\n' +
      '  "command_intent": "NONE | NAVIGATION_QUERY | COURT_SPECS_QUERY | LEDGER_QUERY | QBO_ANALYST_QUERY | READINESS_QUERY | INVENTORY_QUERY | EQUIPMENT_QUERY | LOGISTICS_DISPATCH"\n' +
      '}\n' +
      'Rule: Set is_pure_command_query=true ONLY if the speaker in the video is explicitly asking a direct question or dispatch request (e.g., asking for driving directions to a site, court specs, readiness, QuickBooks/Airtable numbers, or requesting tools/supplies) rather than showing a court build/maintenance progress sweep.';

    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts: [{ text: prompt }, mediaPart] }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (!res || !res.ok) return null;
    const data = await res.json();
    const rawJson = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    return JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());
  } catch (err) {
    console.warn('[Video Voice+Visual Parity] Fallback:', err.message);
    return null;
  }
}

CONFIG.extractVideoVisualAndSpokenIntent = extractVideoVisualAndSpokenIntent;

function looksNonEnglish(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  if (/[\u0900-\u097F\u0A00-\u0A7F\u0600-\u06FF\u00C0-\u017F]/.test(s)) return true;
  if (/\b(el|la|los|las|está|están|pista|jaula|vidrio|luces|progreso|trabajo|instalación|completado|pendiente|cancha|malla|césped|habari|sawa|kazi|uwanja|vioo|chuma)\b/i.test(s)) {
    return true;
  }
  return false;
}

async function translateTextToEnglish(text) {
  const raw = String(text || '').trim();
  if (!raw || !looksNonEnglish(raw) || !CONFIG.gemini.apiKey) return raw;

  try {
    const prompt = ('Translate the following construction site status note into clear, concise, professional English for an executive client update and engineering ledger (if already English, return unchanged). Preserve all technical terms, URLs, numbers, and milestone references accurately. Output ONLY the translated English text with no preamble or quotes:\n\n' + (raw));
    const res = await callGeminiResilient(CONFIG, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.0, thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (res && res.ok) {
      const data = await res.json();
      const translated = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      if (translated) return translated;
    }
  } catch (err) {
    console.warn('[Multilingual Translator] Falling back to original text:', err.message);
  }
  return raw;
}

function formatAirtableMediaValue(rawMedia, fieldType) {
  const urls = Array.isArray(rawMedia)
    ? rawMedia.map(u => String(u).trim()).filter(u => u.startsWith('http'))
    : String(rawMedia || '').split(/\s+/).map(u => u.trim()).filter(u => u.startsWith('http'));

  if (urls.length === 0) return null;
  if (fieldType === 'multipleAttachments') {
    return urls.map(u => ({ url: u }));
  }
  if (fieldType === 'url') {
    return urls[urls.length - 1];
  }
  return urls.join('\n');
}

async function selectClientHeroMedia(config, items = [], signedMediaUrls = []) {
  const newestSignedUrl = Array.isArray(signedMediaUrls) && signedMediaUrls.length > 0
    ? signedMediaUrls[signedMediaUrls.length - 1]
    : '';

  const latestVid = getLatestVideoItemFromBatch(items);
  if (latestVid && latestVid.item.buffer) {
    const extractedBuf = await extractFreshKeyframeJpegFromVideoBuffer(latestVid.item.buffer);
    if (extractedBuf) {
      const signedFrameUrl = await uploadFreshBufferToSupabaseSignedUrl(config, extractedBuf, 'image/jpeg', 'joy_vidhero');
      if (signedFrameUrl) {
        return {
          heroUrl: signedFrameUrl,
          heroBuffer: extractedBuf,
          isClientWorthy: true,
          score: 9,
          reason: 'Fresh keyframe extracted from LAST video in batch'
        };
      }
    }
  }

  const imageEntries = (Array.isArray(items) ? items : [])
    .map((item, idx) => ({ item, idx, url: signedMediaUrls[idx] || '' }))
    .filter(e => e.item && e.item.type === 'image' && e.url);

  if (imageEntries.length === 0 || !config?.gemini?.apiKey) {
    return {
      heroUrl: newestSignedUrl,
      isClientWorthy: Boolean(newestSignedUrl),
      score: null,
      reason: 'Newest media item from batch'
    };
  }

  try {
    const recentImages = imageEntries.slice(-6);
    const parts = [{
      text:
        'You are the Quality Gate for Bounce Padel client-facing WhatsApp updates.\n' +
        'Inspect the attached construction site photo(s) in order (0-indexed) and pick the single best, freshest client-facing hero shot.\n' +
        'Reject photos that are heavily motion-blurred, pointed mostly at the ceiling/roof/floor, dark/unreadable, or extreme close-ups of trash/tools.\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "best_index": 0,\n' +
        '  "score": 8,\n' +
        '  "is_client_worthy": true,\n' +
        '  "reason": "short 5-12 word reason"\n' +
        '}\n' +
        'Rule: Set is_client_worthy to true ONLY if score >= 6 (sharp, clear view of the padel court structure, glass, lights, or turf).'
    }];

    for (const c of recentImages) {
      const mPart = buildGeminiMediaPart(c.item);
      if (mPart) parts.push(mPart);
    }

    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (!res || !res.ok) {
      const lastImg = recentImages[recentImages.length - 1];
      return { heroUrl: lastImg.url, isClientWorthy: true, score: null, reason: 'Vision gate unavailable — newest photo selected' };
    }

    const data = await res.json();
    const rawJson = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    const parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());

    const idx = Number.isInteger(parsed.best_index) && recentImages[parsed.best_index]
      ? parsed.best_index
      : (recentImages.length - 1);
    const score = Number(parsed.score) || 0;
    const worthy = parsed.is_client_worthy === true && score >= 6;
    const reason = String(parsed.reason || '').trim();

    console.log('[Joy Cannon Hero Gate] Best idx=' + idx + ' | Score=' + score + '/10 | ClientWorthy=' + worthy + ' | ' + reason);

    return {
      heroUrl: worthy ? recentImages[idx].url : newestSignedUrl,
      heroBuffer: recentImages[idx]?.item?.buffer || null,
      isClientWorthy: worthy,
      score,
      reason
    };
  } catch (err) {
    console.warn('[Joy Cannon Hero Gate] Fallback due to error:', err.message);
    return { heroUrl: newestSignedUrl, isClientWorthy: true, score: null, reason: 'Fallback to newest media on exception' };
  }
}

CONFIG.selectClientHeroMedia = selectClientHeroMedia;

function fireAutonomousGateBomTriggers(siteRecord, gateNumbers = []) {
  try {
    if (!siteRecord?.id || !inventory || typeof inventory.processMilestoneBOMDeduction !== 'function') return;
    const nums = Array.isArray(gateNumbers) ? gateNumbers : [gateNumbers];
    const bomTargets = new Set();

    for (const rawG of nums) {
      const g = parseInt(rawG, 10);
      if (!Number.isFinite(g)) continue;
      if (g >= 2) bomTargets.add(2);
      if (g >= 4) bomTargets.add(5);
      if (g >= 6 && siteHasLights(siteRecord)) bomTargets.add(6);
      if (g >= 7) bomTargets.add(7);
    }

    const siteSnapshot = {
      id: siteRecord.id,
      fields: { ...(siteRecord.fields || {}) }
    };

    for (const bomGate of bomTargets) {
      inventory.processMilestoneBOMDeduction(CONFIG, siteSnapshot, bomGate).catch(err => {
        console.warn('[Autonomous BOM Hook] Gate ' + (bomGate) + ' warning:', err.message);
      });
    }
  } catch (err) {
    console.warn('[Autonomous BOM Hook Error]:', err.message);
  }
}

function isComputedAirtableFieldType(fieldType) {
  return fieldType === 'formula' || fieldType === 'rollup' || fieldType === 'multipleLookupValues' || fieldType === 'count';
}

function buildForensicLedgerPayloads({
  siteRecord,
  workerRecord,
  workerName,
  verifiedGates,
  workerNativeSummary,
  englishLedgerSummary,
  signedMediaUrls,
  discoveredSchema,
  clientHeroUrl = undefined
}) {
  const isMaintenance = siteRecord?.fields?.['Workflow Mode'] === 'MAINTENANCE';
  const progress = computeSiteGateProgress(siteRecord, verifiedGates);
  const namedEnglishSummary = replaceGateNumbersWithNames(englishLedgerSummary, 'en', siteRecord);
  const namedWorkerSummary = replaceGateNumbersWithNames(workerNativeSummary || englishLedgerSummary, 'es', siteRecord);
  const latestMediaUrl = Array.isArray(signedMediaUrls) && signedMediaUrls.length > 0
    ? signedMediaUrls[signedMediaUrls.length - 1]
    : '';
  const cachedFreshSiteHero = siteRecord?.id ? latestSiteBatchHeroUrls.get(siteRecord.id)?.imageUrl : null;
  const resolvedHeroCaptureUrl = clientHeroUrl || cachedFreshSiteHero || latestMediaUrl;

  if (!isMaintenance && siteRecord) {
    fireAutonomousGateBomTriggers(siteRecord, progress.latestMilestoneNum);
  }

  const schemaObj = discoveredSchema || airtableSchemaCache;
  const sitesColumns = schemaObj.sitesFields || schemaObj?.Sites?.columns || [];
  const sitesTypes = schemaObj.sitesFieldTypes || schemaObj?.Sites?.columnTypes || {};

  const siteFields = {
    'Last Note': ('[FORENSIC SWEEP] ' + (workerName) + ': ' + (isMaintenance ? 'Maintenance Sweep' : progress.currentGateLabel) + '. ' + (namedEnglishSummary))
  };

  if (!isMaintenance) {
    siteFields['Current Gate'] = progress.currentGateLabel;
    const colType = sitesTypes['Completion %'];
    if ((sitesColumns.length === 0 || sitesColumns.includes('Completion %')) && !isComputedAirtableFieldType(colType)) {
      siteFields['Completion %'] = colType === 'number' ? progress.percentInt : Number(progress.ratio.toFixed(2));
    }
  }

  if (latestMediaUrl && (sitesColumns.length === 0 || sitesColumns.includes('Latest Video Link'))) {
    const formattedSiteMedia = formatAirtableMediaValue(signedMediaUrls, sitesTypes['Latest Video Link']);
    if (formattedSiteMedia) siteFields['Latest Video Link'] = formattedSiteMedia;
  }

  if (
    !isMaintenance &&
    progress.verifiedActiveCount >= 1 &&
    siteRecord?.fields?.['Workflow Mode'] === 'INSTALLATION' &&
    siteRecord?.fields?.['Site Status'] === 'PLANNING'
  ) {
    siteFields['Site Status'] = 'ACTIVE';
  }

  const reportsColumns = schemaObj.reportsFields || schemaObj?.['Reports 2']?.columns || [];
  const reportsTypes = schemaObj.reportsFieldTypes || schemaObj?.['Reports 2']?.columnTypes || {};
  const reportFields = {};

  if (reportsColumns.includes('Joy Cannon Update')) {
    reportFields['Joy Cannon Update'] = namedEnglishSummary;
  }
  if (reportsColumns.includes('Worker Summary')) {
    reportFields['Worker Summary'] = namedEnglishSummary;
  }
  if (!isMaintenance && reportsColumns.includes('Active Gate')) {
    reportFields['Active Gate'] = progress.currentGateLabel;
  }
  if (!isMaintenance && reportsColumns.includes('Client Milestone Title')) {
    reportFields['Client Milestone Title'] = progress.milestoneTitleEn;
  }
  if (reportsColumns.includes('Worker')) {
    if (reportsTypes['Worker'] === 'multipleRecordLinks') {
      if (workerRecord?.id) reportFields['Worker'] = [workerRecord.id];
    } else if (workerName) {
      reportFields['Worker'] = workerName;
    }
  }
  if (reportsColumns.includes('Sites') && siteRecord?.id && reportsTypes['Sites'] === 'multipleRecordLinks') {
    reportFields['Sites'] = [siteRecord.id];
  }

  const reportMediaInputs = resolvedHeroCaptureUrl
    ? [...new Set([resolvedHeroCaptureUrl, ...(Array.isArray(signedMediaUrls) ? signedMediaUrls : [])].filter(Boolean))]
    : signedMediaUrls;

  if (Array.isArray(reportMediaInputs) && reportMediaInputs.length > 0) {
    const mediaCandidates = ['Verified Image', 'Media Links', 'Video Link', 'Media URL', 'Latest Video Link'];
    const mediaCol = reportsColumns.find((col) => mediaCandidates.includes(col));
    if (mediaCol) {
      const formattedReportMedia = formatAirtableMediaValue(reportMediaInputs, reportsTypes[mediaCol]);
      if (formattedReportMedia) {
        reportFields[mediaCol] = formattedReportMedia;
      }
    }
  }

  let joyCannonMessage = '';
  if (!isMaintenance) {
    const filledBlocks = Math.round(progress.ratio * 10);
    const progressBar = ('[' + ('█'.repeat(filledBlocks)) + ('░'.repeat(10 - filledBlocks)) + '] ' + (progress.percentInt) + '%');

    joyCannonMessage = [
      '🎾 *BOUNCE PADEL | BUILD MILESTONE UPDATE*',
      '━━━━━━━━━━━━━━━━━━━━',
      ('🏟️ *Project:* ' + (siteRecord ? getSiteDisplayName(siteRecord) : 'Active Site')),
      ('🏁 *Phase:* ' + (progress.milestoneTitleEn)),
      ('📊 *Progress:* ' + (progressBar)),
      '━━━━━━━━━━━━━━━━━━━━',
      namedEnglishSummary,
      resolvedHeroCaptureUrl ? ('\n📸 *Latest Site Capture:*\n' + (resolvedHeroCaptureUrl)) : '',
      '\n_Serve. Love. — Bounce Padel_'
    ]
      .filter(Boolean)
      .join('\n');
  }

  return {
    siteFields,
    reportFields,
    joyCannonMessage,
    workerPunchCardSummary: namedWorkerSummary,
    heroImageUrl: resolvedHeroCaptureUrl,
    templateParams: {
      courtName: siteRecord ? getSiteDisplayName(siteRecord) : 'Bounce Padel Court',
      phaseLabel: isMaintenance ? 'Maintenance Complete' : progress.milestoneTitleEn,
      progressLabel: isMaintenance ? '100% — Ready for Play' : (progress.percentInt + '% (' + progress.verifiedActiveCount + '/' + progress.totalActiveGates + ') — On Track'),
      latestUpdate: namedEnglishSummary
    }
  };
}

CONFIG.buildForensicLedgerPayloads = buildForensicLedgerPayloads;

function createForensicAirtableWriter(baseWriteFn, batchContext) {
  return async function forensicAirtableWriter(tableName, payload, recordId = null, retries = 2) {
    if (!payload || typeof payload !== 'object') {
      return await baseWriteFn(tableName, payload, recordId, retries);
    }

    const enrichedPayload = { ...payload };
    const resolvedCachedSite = recordId && Array.isArray(memoryCache.sites)
      ? memoryCache.sites.find(s => s.id === recordId)
      : null;
    const targetSite = resolvedCachedSite || batchContext?.site || null;
    const isMaintenance = targetSite?.fields?.['Workflow Mode'] === 'MAINTENANCE' && enrichedPayload['Workflow Mode'] !== 'MAINTENANCE';

    if (tableName === 'Sites' || tableName === airtableSchemaCache.sitesTable) {
      const gateStr = String(enrichedPayload['Current Gate'] || '');
      const singleGateMatch = gateStr.match(/Gate\s*(\d+)/i);
      const ratioMatch = gateStr.match(/(\d+)\s*\/\s*(\d+)/);
      const compColType = airtableSchemaCache.sitesFieldTypes['Completion %'];
      const compIsComputed = isComputedAirtableFieldType(compColType);

      if (compIsComputed && enrichedPayload['Completion %'] !== undefined) {
        delete enrichedPayload['Completion %'];
      }

      if (!isMaintenance) {
        if (singleGateMatch) {
          const gNum = parseInt(singleGateMatch[1], 10);
          if (targetSite) fireAutonomousGateBomTriggers(targetSite, gNum);

          const progress = computeSiteGateProgress(targetSite, gNum);

          enrichedPayload['Current Gate'] = progress.currentGateLabel;
          if (!compIsComputed && enrichedPayload['Completion %'] === undefined) {
            enrichedPayload['Completion %'] = compColType === 'number'
              ? progress.percentInt
              : Number(progress.ratio.toFixed(2));
          }

          if (
            progress.verifiedActiveCount >= 1 &&
            targetSite?.fields?.['Workflow Mode'] === 'INSTALLATION' &&
            targetSite?.fields?.['Site Status'] === 'PLANNING' &&
            !enrichedPayload['Site Status']
          ) {
            enrichedPayload['Site Status'] = 'ACTIVE';
          }
        } else if (ratioMatch) {
          const verifiedCount = parseInt(ratioMatch[1], 10);
          const totalCount = parseInt(ratioMatch[2], 10) || 9;
          const ratio = Math.min(1, Math.max(0, verifiedCount / totalCount));

          if (targetSite) {
            const lowerG = gateStr.toLowerCase();
            if (lowerG.includes('turf installed')) fireAutonomousGateBomTriggers(targetSite, 7);
            else if (lowerG.includes('perimeter led') || lowerG.includes('lighting up')) fireAutonomousGateBomTriggers(targetSite, 6);
            else if (lowerG.includes('glass installed') || lowerG.includes('silicone')) fireAutonomousGateBomTriggers(targetSite, 5);
            else if (lowerG.includes('steel frame')) fireAutonomousGateBomTriggers(targetSite, 2);
          }

          enrichedPayload['Current Gate'] = replaceGateNumbersWithNames(gateStr, 'en', targetSite);
          if (!compIsComputed) {
            if (enrichedPayload['Completion %'] === undefined) {
              enrichedPayload['Completion %'] = compColType === 'number'
                ? Math.round(ratio * 100)
                : Number(ratio.toFixed(2));
            } else if (compColType === 'number' && enrichedPayload['Completion %'] <= 1 && ratio > 0) {
              enrichedPayload['Completion %'] = Math.round(enrichedPayload['Completion %'] * 100);
            }
          }
        } else if (gateStr) {
          if (targetSite) {
            const lowerG = gateStr.toLowerCase();
            if (lowerG.includes('turf installed')) fireAutonomousGateBomTriggers(targetSite, 7);
            else if (lowerG.includes('perimeter led') || lowerG.includes('lighting up')) fireAutonomousGateBomTriggers(targetSite, 6);
            else if (lowerG.includes('glass installed') || lowerG.includes('silicone')) fireAutonomousGateBomTriggers(targetSite, 5);
            else if (lowerG.includes('steel frame')) fireAutonomousGateBomTriggers(targetSite, 2);
          }
          enrichedPayload['Current Gate'] = replaceGateNumbersWithNames(gateStr, 'en', targetSite);
        }
      } else {
        delete enrichedPayload['Current Gate'];
        delete enrichedPayload['Completion %'];
      }

      if (enrichedPayload['Latest Video Link']) {
        const formattedSiteMedia = formatAirtableMediaValue(
          enrichedPayload['Latest Video Link'],
          airtableSchemaCache.sitesFieldTypes['Latest Video Link']
        );
        if (formattedSiteMedia) {
          enrichedPayload['Latest Video Link'] = formattedSiteMedia;
        }
      }

      if (typeof enrichedPayload['Last Note'] === 'string') {
        let noteText = enrichedPayload['Last Note'];
        const pinTagMatch = noteText.match(new RegExp('\\s*(\\[PIN_LEDGER:[^\\]]+\\])\\s*' + RX_END));
        const preservedPinTag = pinTagMatch ? ('\n' + (pinTagMatch[1])) : '';
        if (pinTagMatch) {
          noteText = noteText.slice(0, pinTagMatch.index);
        }

        if (looksNonEnglish(noteText)) {
          const vaultSplit = noteText.split('\nVault:');
          const mainNote = vaultSplit[0];
          const vaultSuffix = vaultSplit.length > 1 ? ('\nVault:' + (vaultSplit.slice(1).join('\nVault:'))) : '';
          const prefixMatch = mainNote.match(new RegExp('^(\\[[^\\]]+\\]\\s*[^:]+:\\s*[^.]+\\.\\s*)(.*)' + RX_END, 's'));
          if (prefixMatch && prefixMatch[2]) {
            const translatedBody = await translateTextToEnglish(prefixMatch[2]);
            noteText = ('' + (prefixMatch[1]) + (translatedBody) + (vaultSuffix));
          } else {
            const translatedMain = await translateTextToEnglish(mainNote);
            noteText = ('' + (translatedMain) + (vaultSuffix));
          }
        }
        enrichedPayload['Last Note'] = ('' + (replaceGateNumbersWithNames(noteText, 'en', targetSite)) + (preservedPinTag));
      }
    }

    if (tableName === 'Reports 2' || tableName === airtableSchemaCache.reportsTable) {
      const rCols = airtableSchemaCache.reportsFields || [];
      const rTypes = airtableSchemaCache.reportsFieldTypes || {};

      const rawGate = enrichedPayload['Active Gate'] || enrichedPayload['Current Gate'] || enrichedPayload['Last Note'] || '';
      const extractedMilestoneTitle = extractMilestoneTitleFromText(rawGate, targetSite);

      if (!isMaintenance) {
        if (extractedMilestoneTitle && rCols.includes('Client Milestone Title') && !enrichedPayload['Client Milestone Title']) {
          enrichedPayload['Client Milestone Title'] = extractedMilestoneTitle;
        }
        if (enrichedPayload['Active Gate']) {
          enrichedPayload['Active Gate'] = replaceGateNumbersWithNames(String(enrichedPayload['Active Gate']), 'en', targetSite);
        }
      } else {
        delete enrichedPayload['Active Gate'];
        delete enrichedPayload['Client Milestone Title'];
      }

      const rawNote = enrichedPayload['Last Note'] || enrichedPayload['Joy Cannon Update'] || enrichedPayload['Worker Summary'];
      if (rawNote) {
        const cleanRawNote = String(rawNote).split('\nVault:')[0].replace(/\[PIN_LEDGER:[^\]]+\]/g, '').trim();
        const translatedNote = await translateTextToEnglish(cleanRawNote);
        const namedEnglishNote = replaceGateNumbersWithNames(translatedNote, 'en', targetSite);
        delete enrichedPayload['Last Note'];
        if (rCols.includes('Joy Cannon Update')) {
          enrichedPayload['Joy Cannon Update'] = namedEnglishNote;
        }
        if (rCols.includes('Worker Summary')) {
          enrichedPayload['Worker Summary'] = namedEnglishNote;
        }
      }

      if (typeof enrichedPayload['Joy Cannon Update'] === 'string') {
        const translatedJC = await translateTextToEnglish(enrichedPayload['Joy Cannon Update']);
        enrichedPayload['Joy Cannon Update'] = replaceGateNumbersWithNames(translatedJC, 'en', targetSite);
      }
      if (typeof enrichedPayload['Worker Summary'] === 'string') {
        const translatedWS = await translateTextToEnglish(enrichedPayload['Worker Summary']);
        enrichedPayload['Worker Summary'] = replaceGateNumbersWithNames(translatedWS, 'en', targetSite);
      }

      const freshBatchImgUrl = batchContext?.freshHeroImageUrl || (targetSite?.id ? latestSiteBatchHeroUrls.get(targetSite.id)?.imageUrl : null);
      const rawMedia = freshBatchImgUrl || enrichedPayload['Media Links'] || enrichedPayload['Verified Image'] || enrichedPayload['Video Link'];
      if (rawMedia) {
        delete enrichedPayload['Media Links'];
        const mediaCol = rCols.find(c => ['Verified Image', 'Media Links', 'Video Link', 'Media URL', 'Latest Video Link'].includes(c));
        if (mediaCol) {
          const formattedReportMedia = formatAirtableMediaValue(rawMedia, rTypes[mediaCol]);
          if (formattedReportMedia) {
            enrichedPayload[mediaCol] = formattedReportMedia;
          }
        }
      }

      if (enrichedPayload['Worker'] !== undefined) {
        const val = enrichedPayload['Worker'];
        if (rTypes['Worker'] === 'multipleRecordLinks') {
          if (Array.isArray(val) && val[0]?.startsWith?.('rec')) {
            enrichedPayload['Worker'] = val;
          } else if (batchContext?.worker?.id) {
            enrichedPayload['Worker'] = [batchContext.worker.id];
          } else {
            delete enrichedPayload['Worker'];
          }
        } else {
          enrichedPayload['Worker'] = Array.isArray(val)
            ? (batchContext?.callerIdentity?.name || val.join(', '))
            : String(val);
        }
      }
    }

    return await baseWriteFn(tableName, enrichedPayload, recordId, retries);
  };
}

if (whatsapp && typeof whatsapp.sendWhatsAppMessage === 'function' && !whatsapp.__milestoneNamingWrapped) {
  const originalSendWhatsAppMessage = whatsapp.sendWhatsAppMessage.bind(whatsapp);
  whatsapp.sendWhatsAppMessage = async function wrappedSendWhatsAppMessage(cfg, target, messageText, ...rest) {
    try {
      if (typeof messageText === 'string') {
        const cleanTarget = String(target || '').replace(/\D/g, '');
        const recipientWorker = Array.isArray(memoryCache.workers)
          ? memoryCache.workers.find(w => {
              const rawNum = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '').replace(/\D/g, '');
              return rawNum && (rawNum === cleanTarget || cleanTarget.endsWith(rawNum) || rawNum.endsWith(cleanTarget));
            })
          : null;
        const recipientLang = String(recipientWorker?.fields?.['Language'] || 'English').toLowerCase().startsWith('span') ? 'es' : 'en';

        if (messageText.includes('BUILD MILESTONE UPDATE') || messageText.includes('COURT STATUS UPDATE')) {
          const projectMatch = messageText.match(/Project:\*?\s*([^\n]+)/i);
          const projectName = projectMatch ? projectMatch[1].trim() : '';
          const matchedSite = (projectName && Array.isArray(memoryCache.sites))
            ? memoryCache.sites.find(s => getSiteDisplayName(s).toLowerCase() === projectName.toLowerCase())
            : null;

          const gateMatch = messageText.match(/\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\b/i);
          const milestoneTitle = gateMatch
            ? getGateName(parseInt(gateMatch[1], 10), 'en', matchedSite)
            : extractMilestoneTitleFromText(messageText, matchedSite);

          const lines = messageText.split('\n');
          const captureIdx = lines.findIndex(l => l.includes('Latest Site Capture'));
          const dividerIndices = lines.reduce((acc, l, idx) => (l.startsWith('━━') || l.startsWith('──') ? [...acc, idx] : acc), []);
          const bodyStart = dividerIndices.length >= 2 ? dividerIndices[1] + 1 : 4;
          const bodyEnd = captureIdx > bodyStart ? captureIdx : lines.length;

          const headerLines = lines.slice(0, bodyStart).map(line => {
            if (gateMatch && matchedSite && line.includes('Progress:')) {
              const prog = computeSiteGateProgress(matchedSite, parseInt(gateMatch[1], 10));
              const filled = Math.round(prog.ratio * 10);
              const bar = ('[' + ('█'.repeat(filled)) + ('░'.repeat(10 - filled)) + '] ' + (prog.percentInt) + '%');
              return ('📊 *Progress:* ' + (bar));
            }
            return replaceGateNumbersWithNames(line, 'en', matchedSite);
          });

          if (milestoneTitle && !headerLines.some(l => l.includes('Milestone:') || l.includes('Phase:'))) {
            const projIdx = headerLines.findIndex(l => l.includes('Project:'));
            const insertAt = projIdx >= 0 ? projIdx + 1 : 2;
            headerLines.splice(insertAt, 0, ('🏁 *Phase:* ' + (milestoneTitle)));
          }

          const narrativeLines = lines.slice(bodyStart, bodyEnd).filter(l => l.trim().length > 0);
          let processedNarrative = '';
          if (narrativeLines.length > 0) {
            const englishNarrative = await translateTextToEnglish(narrativeLines.join('\n'));
            processedNarrative = replaceGateNumbersWithNames(englishNarrative, 'en', matchedSite);
          }

          let captureTail = captureIdx >= 0 ? ['', ...lines.slice(captureIdx)] : [];
          const freshSiteHeroUrl = matchedSite?.id ? latestSiteBatchHeroUrls.get(matchedSite.id)?.imageUrl : null;
          if (freshSiteHeroUrl && captureIdx >= 0) {
            captureTail = [
              '',
              '📸 *Latest Site Capture:*',
              freshSiteHeroUrl,
              '\n_Serve. Love. — Bounce Padel_'
            ];
          }

          const rebuiltLines = [
            ...headerLines,
            ...(processedNarrative ? [processedNarrative] : []),
            ...captureTail
          ];
          messageText = rebuiltLines.join('\n');
        } else if (/\b(?:Gate|Puerta|Fase)\s*#?\s*\d{1,2}\b/i.test(messageText)) {
          const boundId = whatsapp.getUserBoundSiteId ? whatsapp.getUserBoundSiteId(cleanTarget) : null;
          const boundSite = (boundId && Array.isArray(memoryCache.sites))
            ? memoryCache.sites.find(s => s.id === boundId)
            : null;
          messageText = replaceGateNumbersWithNames(messageText, recipientLang, boundSite);
        }
      }
    } catch (e) {
      console.warn('[Milestone Formatter] Fallback to original message:', e.message);
    }
    return await originalSendWhatsAppMessage(cfg, target, messageText, ...rest);
  };
  whatsapp.__milestoneNamingWrapped = true;
}
// === END OF CHUNK 3 OF 12 ===
// === START OF CHUNK 4 OF 12 ===
/**
 * Native Meta WhatsApp Interactive List Drawer (4–10 nearby courts within 800m).
 * Keeps multi-court venues (Fairgrounds 6 courts, Court X 10 courts) 100% tappable
 * inside WhatsApp with zero typing and automatic fallback to numbered text prompt.
 */
async function sendWhatsAppInteractiveList(config, targetPhone, bodyText, buttonText = 'Select Court', rows = [], sectionTitle = 'Nearby Courts') {
  const cfg = config || CONFIG;
  const cleanRecipient = String(targetPhone || '').replace(/\D/g, '');
  if (!cleanRecipient || !Array.isArray(rows) || rows.length === 0) return { ok: false };

  const safeRows = rows.slice(0, 10).map((r, idx) => {
    const rawTitle = String(r.title || ('Court ' + (idx + 1))).trim();
    const safeTitle = rawTitle.length > 24 ? (rawTitle.slice(0, 23).trim() + '…') : rawTitle;
    const rawDesc = String(r.description || '').trim();
    const safeDesc = rawDesc.length > 72 ? (rawDesc.slice(0, 71).trim() + '…') : rawDesc;
    const rowObj = {
      id: String(r.id || ('ROW_' + idx)).slice(0, 200),
      title: safeTitle || ('Court ' + (idx + 1))
    };
    if (safeDesc) rowObj.description = safeDesc;
    return rowObj;
  });

  const safeBtnLabel = String(buttonText || 'Select Court').trim().slice(0, 20) || 'Select Court';
  const safeSectionTitle = String(sectionTitle || 'Nearby Courts').trim().slice(0, 24) || 'Nearby Courts';

  try {
    if (!cfg?.meta?.accessToken || !cfg?.meta?.phoneNumberId) {
      throw new Error('Missing Meta accessToken or phoneNumberId');
    }

    const endpoint = ('' + (cfg.meta.graphApiUrl) + '/' + (cfg.meta.phoneNumberId) + '/messages');
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: cleanRecipient,
      type: 'interactive',
      interactive: {
        type: 'list',
        body: {
          text: String(bodyText || '📍 Multiple courts detected within 800m. Tap below to select your active court:').slice(0, 1024)
        },
        action: {
          button: safeBtnLabel,
          sections: [
            {
              title: safeSectionTitle,
              rows: safeRows
            }
          ]
        }
      }
    };

    const res = await fetchWithExponentialBackoff(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': ('Bearer ' + (cfg.meta.accessToken)),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }, 1, 15000);

    if (res && res.ok) {
      return { ok: true };
    }
    const errText = res ? await res.text().catch(() => '') : 'Network failure';
    console.warn('[Interactive List] Meta returned HTTP ' + (res ? res.status : 'NET') + ': ' + errText.slice(0, 160));
  } catch (err) {
    console.warn('[Interactive List] Exception, falling back to text prompt:', err.message);
  }

  const fallbackText =
    String(bodyText || '📍 Multiple courts detected within 800m:') +
    '\n\n' +
    rows.map((r, i) => ('' + (i + 1) + '. *' + (r.fullTitle || r.title) + '*' + (r.description ? (' — _' + r.description + '_') : ''))).join('\n') +
    '\n\n_Reply or speak the court number or name._';

  await whatsapp.sendWhatsAppMessage(cfg, cleanRecipient, fallbackText);
  return { ok: false, fallback: true };
}

CONFIG.sendWhatsAppInteractiveList = sendWhatsAppInteractiveList;

async function runForensicMediaBatch(batchObj) {
  if (metrics && typeof metrics.incrementMetric === 'function') {
    metrics.incrementMetric('remote_audits');
    if (batchObj?.site?.fields?.['Partner']) {
      metrics.incrementMetric('partner_installations_supervised');
    }
  }
  await prepareFreshBatchHeroFromLatestVideo(CONFIG, batchObj);
  const forensicWriter = createForensicAirtableWriter(airtableWriteWithAutoDrop, batchObj);
  await whatsapp.processMediaBatch(CONFIG, batchObj, forensicWriter, getActiveOracleURIs());
  await getCachedSites(true);
}

async function replayPendingUnboundMediaBatch(speakerPhone, boundSite, dispatchTarget) {
  const pending = pendingUnboundMediaBatches.get(speakerPhone);
  if (!pending) return;

  pendingUnboundMediaBatches.delete(speakerPhone);
  if (Date.now() - pending.timestamp > UNBOUND_MEDIA_TTL_MS) return;

  const siteName = getSiteDisplayName(boundSite);
  console.log('[Be Water Recovery] Replaying ' + (pending.batch.items.length) + ' buffered media file(s) from ' + (speakerPhone) + ' against bound site "' + (siteName) + '"...');

  try {
    await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      ('🔄 *Be Water Auto-Recovery:* Applying your recent site video/photo upload (' + (pending.batch.items.length) + ' file(s)) to *' + (siteName) + '* now...')
    );
    const hydratedBatch = {
      ...pending.batch,
      site: boundSite
    };
    await runForensicMediaBatch(hydratedBatch);
  } catch (err) {
    console.error('[Be Water Recovery Error]:', err.message);
  }
}

const STALE_SITE_BINDING_TTL_MS = 18 * 60 * 60 * 1000;
const workerSessionBoundAtMs = new Map();
const manuallyUnboundPhones = new Set();

function hydrateUserSiteMap(phone, siteId) {
  if (!phone || !siteId || !whatsapp.userActiveSiteMap) return;
  const cleanDigits = String(phone).replace(/\D/g, '');
  if (!cleanDigits) return;
  manuallyUnboundPhones.delete(cleanDigits);
  workerSessionBoundAtMs.set(cleanDigits, Date.now());
  whatsapp.userActiveSiteMap.set(cleanDigits, siteId);
  if (cleanDigits.length === 10) {
    manuallyUnboundPhones.delete('1' + cleanDigits);
    workerSessionBoundAtMs.set('1' + cleanDigits, Date.now());
    whatsapp.userActiveSiteMap.set('1' + cleanDigits, siteId);
  } else if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) {
    manuallyUnboundPhones.delete(cleanDigits.slice(1));
    workerSessionBoundAtMs.set(cleanDigits.slice(1), Date.now());
    whatsapp.userActiveSiteMap.set(cleanDigits.slice(1), siteId);
  }
}

function clearUserSiteBinding(phone) {
  const cleanDigits = String(phone || '').replace(/\D/g, '');
  if (!cleanDigits) return;

  const variants = [cleanDigits];
  if (cleanDigits.length === 10) variants.push('1' + cleanDigits);
  else if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) variants.push(cleanDigits.slice(1));

  for (const v of variants) {
    manuallyUnboundPhones.add(v);
    workerSessionBoundAtMs.delete(v);
    if (whatsapp.userActiveSiteMap) whatsapp.userActiveSiteMap.delete(v);
  }

  if (whatsapp && typeof whatsapp.clearDurableWorkerBinding === 'function') {
    whatsapp.clearDurableWorkerBinding(CONFIG, cleanDigits).catch(() => {});
  } else if (CONFIG?.supabase?.url && CONFIG?.supabase?.serviceRoleKey && CONFIG?.supabase?.tableWorkerBindings) {
    const table = CONFIG.supabase.tableWorkerBindings;
    const inList = variants.map(v => '"' + v + '"').join(',');
    const headers = {
      'apikey': CONFIG.supabase.serviceRoleKey,
      'Authorization': 'Bearer ' + CONFIG.supabase.serviceRoleKey
    };
    const e164Url = CONFIG.supabase.url + '/rest/v1/' + table + '?phone_e164=in.(' + encodeURIComponent(inList) + ')';
    fetch(e164Url, { method: 'DELETE', headers })
      .then(res => {
        if (!res || !res.ok) {
          const fallbackUrl = CONFIG.supabase.url + '/rest/v1/' + table + '?phone=in.(' + encodeURIComponent(inList) + ')';
          return fetch(fallbackUrl, { method: 'DELETE', headers });
        }
        return res;
      })
      .catch(err => {
        console.warn('[Session Clear] Supabase durable unbind warning:', err.message);
      });
  }
}

CONFIG.clearUserSiteBinding = clearUserSiteBinding;

async function completeSiteBindingFlow(selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone) {
  const userLat = whatsapp.lastDroppedCoordinates?.get(speakerPhone)?.lat;
  const userLon = whatsapp.lastDroppedCoordinates?.get(speakerPhone)?.lon;

  let dist = 0;
  if (userLat && userLon) {
    try {
      const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, selectedSite, airtableWriteWithAutoDrop);
      if (coords) {
        dist = whatsapp.haversineDistanceKm(userLat, userLon, coords.lat, coords.lon) * 1000;
      }
    } catch (geocodingBindingErr) {
      console.warn('[Geocoding Error] Failed to resolve coordinates for binding: ' + (geocodingBindingErr.message));
    }
  }

  let weatherStr = '';
  if (userLat && userLon) {
    try {
      const weatherCheck = await evaluateWeatherTripwires(userLat, userLon, selectedSite);
      if (weatherCheck.indoorBypass) {
        weatherStr = '';
      } else if (!weatherCheck.safe) {
        weatherStr = ('⚠️ *WEATHER HOLD*\n' + (weatherCheck.warnings.join('\n')));
      } else if (weatherCheck.fallbackUsed) {
        weatherStr = weatherCheck.warnings.join('\n');
      } else if (weatherCheck.telemetry) {
        weatherStr = ('🟢 *Conditions Clear:* Wind (' + (weatherCheck.telemetry.wind_gusts_10m) + ' km/h), Temp (' + (weatherCheck.telemetry.temperature_2m) + '°C).');
      }
    } catch (wError) {
      console.warn('[Meteorology Error] Failed to evaluate weather during binding: ' + (wError.message));
    }
  }

  try {
    hydrateUserSiteMap(speakerPhone, selectedSite.id);
    if (selectedSite.fields) {
      selectedSite.fields['Last Note'] = ('[SITE BOUND] ' + (callerIdentity.name) + ' checked in (' + (Math.round(dist)) + 'm from court).');
      selectedSite.fields['Last Report Time'] = new Date().toISOString();
    }
    await whatsapp.bindSiteContext(CONFIG, selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone, dist, userLat, userLon, airtableWriteWithAutoDrop, () => selectAlternatingMorningBonus(callerIdentity, speakerPhone), weatherStr);
    await replayPendingUnboundMediaBatch(speakerPhone, selectedSite, dispatchTarget);
  } catch (e) {
    console.error('[Context Binding Error]:', e.message);
  }
}

async function handleRemoteSiteCheckIn(rawSiteQuery, allSites, lookupMaps, worker, callerIdentity, dispatchTarget, speakerPhone, isAuthorized) {
  if (!isAuthorized) {
    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      '📍 Field check-ins require a live WhatsApp Location Pin within 800m of the court.'
    );
  }

  const cleanQuery = String(rawSiteQuery || '')
    .replace(/^(?:\/?(?:checkin|bind|link)(?:\s+site)?|check\s*me\s*in\s*to|check\s*in\s*to|check\s*into|bind\s*to|switch\s*to)\s*:?\s*/i, '')
    .trim();

  if (!cleanQuery) {
    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      '🏟️ Specify the court name to bind remotely—for example: *"Check into T10 Court 3"* or `/checkin T10 Court 3`.'
    );
  }

  const matchedSite = findMatchingSite(allSites, cleanQuery, null, lookupMaps);
  if (!matchedSite) {
    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      ('⚠️ Could not match "' + (cleanQuery) + '" to any court in the Sites ledger.')
    );
  }

  let siteCoords = null;
  try {
    siteCoords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, matchedSite, airtableWriteWithAutoDrop);
  } catch (err) {
    console.warn('[Remote Check-In] Coordinate lookup warning:', err.message);
  }

  let weatherStr = '';
  if (siteCoords && siteCoords.lat && siteCoords.lon) {
    try {
      const weatherCheck = await evaluateWeatherTripwires(siteCoords.lat, siteCoords.lon, matchedSite);
      if (weatherCheck.indoorBypass) {
        weatherStr = '';
      } else if (!weatherCheck.safe) {
        weatherStr = ('⚠️ *WEATHER HOLD*\n' + (weatherCheck.warnings.join('\n')));
      } else if (weatherCheck.fallbackUsed) {
        weatherStr = weatherCheck.warnings.join('\n');
      } else if (weatherCheck.telemetry) {
        weatherStr = ('🟢 *Conditions Clear:* Wind (' + (weatherCheck.telemetry.wind_gusts_10m) + ' km/h), Temp (' + (weatherCheck.telemetry.temperature_2m) + '°C).');
      }
    } catch (wErr) {
      console.warn('[Remote Check-In] Weather check skipped:', wErr.message);
    }
  }

  hydrateUserSiteMap(speakerPhone, matchedSite.id);
  if (matchedSite.fields) {
    matchedSite.fields['Last Note'] = ('[SITE BOUND] ' + (callerIdentity.name) + ' checked in (0m — Executive Remote Bind).');
    matchedSite.fields['Last Report Time'] = new Date().toISOString();
  }

  await whatsapp.bindSiteContext(
    CONFIG,
    matchedSite,
    worker,
    callerIdentity,
    dispatchTarget,
    speakerPhone,
    0,
    siteCoords?.lat || null,
    siteCoords?.lon || null,
    airtableWriteWithAutoDrop,
    () => selectAlternatingMorningBonus(callerIdentity, speakerPhone),
    weatherStr
  );

  await replayPendingUnboundMediaBatch(speakerPhone, matchedSite, dispatchTarget);
}

async function recoverPersistedSiteForWorker(allSites, worker, callerIdentity, speakerPhone, dispatchTarget) {
  const cleanSpeaker = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
  if (cleanSpeaker && manuallyUnboundPhones.has(cleanSpeaker)) {
    return null;
  }

  const isSiteReportFresh = (siteId) => {
    if (!siteId) return false;
    const sessionTs = workerSessionBoundAtMs.get(cleanSpeaker) || 0;
    if (sessionTs && (Date.now() - sessionTs <= STALE_SITE_BINDING_TTL_MS)) {
      return true;
    }
    const matched = Array.isArray(allSites) ? allSites.find(s => s.id === siteId) : null;
    if (!matched || isExecutiveOrOperationalSite(matched)) return false;
    const lastReportIso = matched.fields?.['Last Report Time'];
    if (!lastReportIso) return false;
    const ageMs = Date.now() - new Date(lastReportIso).getTime();
    return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= STALE_SITE_BINDING_TTL_MS;
  };

  let boundId = whatsapp.getUserBoundSiteId
    ? (whatsapp.getUserBoundSiteId(dispatchTarget) || whatsapp.getUserBoundSiteId(speakerPhone))
    : null;

  if (boundId && !isSiteReportFresh(boundId)) {
    console.log('[Session Recovery] Expired stale RAM binding ' + boundId + ' (>18h old) for ' + (callerIdentity?.name || speakerPhone));
    clearUserSiteBinding(cleanSpeaker);
    manuallyUnboundPhones.delete(cleanSpeaker);
    boundId = null;
  }

  if (!boundId && whatsapp && typeof whatsapp.recoverDurableWorkerBinding === 'function') {
    try {
      const durableId = await whatsapp.recoverDurableWorkerBinding(CONFIG, speakerPhone || dispatchTarget);
      if (durableId && isSiteReportFresh(durableId)) {
        boundId = durableId;
        hydrateUserSiteMap(speakerPhone, boundId);
        console.log('[Session Recovery] Restored fresh Supabase binding for ' + (callerIdentity?.name || speakerPhone) + ' -> ' + (boundId));
      } else if (durableId) {
        console.log('[Session Recovery] Ignored stale Supabase binding ' + durableId + ' (>18h old) for ' + (callerIdentity?.name || speakerPhone));
      }
    } catch (err) {
      console.warn('[Session Recovery] Durable Supabase binding lookup failed:', err.message);
    }
  }

  if (!boundId && worker?.fields?.['Current Site Bound']) {
    const persisted = worker.fields['Current Site Bound'];
    const persistedId = Array.isArray(persisted) ? persisted[0] : persisted;
    if (persistedId && typeof persistedId === 'string' && isSiteReportFresh(persistedId)) {
      boundId = persistedId;
      hydrateUserSiteMap(speakerPhone, boundId);
    }
  }

  if (!boundId && Array.isArray(allSites) && callerIdentity?.name) {
    const escapedName = String(callerIdentity.name).replace(new RegExp('[.*+?^\\x24{}()|[\\]\\\\]', 'g'), (m) => '\\' + m);
    const checkInRegex = new RegExp('\\[SITE BOUND\\]\\s*' + (escapedName) + '\\s+checked in', 'i');
    const matchingSites = allSites.filter(s =>
      !isExecutiveOrOperationalSite(s) &&
      checkInRegex.test(String(s.fields?.['Last Note'] || '')) &&
      isSiteReportFresh(s.id)
    );

    if (matchingSites.length > 0) {
      matchingSites.sort((a, b) => {
        const tA = new Date(a.fields?.['Last Report Time'] || a.createdTime || 0).getTime();
        const tB = new Date(b.fields?.['Last Report Time'] || b.createdTime || 0).getTime();
        return tB - tA;
      });
      boundId = matchingSites[0].id;
      hydrateUserSiteMap(speakerPhone, boundId);
      console.log('[Session Recovery] Restored fresh site check-in for ' + (callerIdentity.name) + ' -> ' + (getSiteDisplayName(matchingSites[0])));
    }
  }

  return boundId;
}

// ====================================================================
// 2C. SINGLE, BATCH & CONVERSATIONAL SUBSCRIBER ENGINE
// ====================================================================

function normalizeContactCardPhoneDigits(rawPhone) {
  if (!rawPhone) return '';
  const str = String(rawPhone).trim();
  const hasPlus = str.startsWith('+');
  let digits = str.replace(/\D/g, '');
  if (!digits) return '';
  if (!hasPlus && digits.length === 10) digits = ('1' + (digits));
  return digits;
}

function extractInboundWhatsAppContactCards(waMessage) {
  try {
    const contactsArr = Array.isArray(waMessage?.contacts) ? waMessage.contacts : [];
    if (contactsArr.length === 0) return [];

    const extracted = [];
    for (const entry of contactsArr) {
      if (!entry || typeof entry !== 'object') continue;
      const nameObj = entry.name || {};
      const fullName =
        String(nameObj.formatted_name || '').trim() ||
        [nameObj.first_name, nameObj.middle_name, nameObj.last_name]
          .map(p => String(p || '').trim())
          .filter(Boolean)
          .join(' ') ||
        'Subscriber';

      const phonesArr = Array.isArray(entry.phones) ? entry.phones : [];
      const primaryPhoneObj = phonesArr.find(p => p && (p.wa_id || p.phone)) || phonesArr[0] || {};
      const rawPhone = String(primaryPhoneObj.wa_id || primaryPhoneObj.phone || '').trim();
      const phoneE164 = normalizeContactCardPhoneDigits(rawPhone);

      const emailsArr = Array.isArray(entry.emails) ? entry.emails : [];
      const email = String(emailsArr[0]?.email || '').trim();
      const orgName = String(entry.org?.company || '').trim();

      extracted.push({ fullName, rawPhone, phoneE164, email, orgName });
    }
    return extracted;
  } catch (err) {
    console.warn('[Contact Card Extract Warning]:', err.message);
    return [];
  }
}

function normalizeVenueStemTokens(str) {
  const stop = new Set([
    'please', 'can', 'you', 'could', 'him', 'her', 'them', 'add', 'assign', 'set', 'link', 'put',
    'these', 'those', 'this', 'subscriber', 'subscribers', 'subscribe', 'as', 'a', 'to', 'for',
    'the', 'all', 'of', 'on', 'at', 'court', 'courts', 'site', 'sites', 'and', 'through', 'thru'
  ]);
  const pureDigitsRx = new RegExp('^\\d+' + RX_END);
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map(w => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w))
    .filter(w => w.length >= 3 && !stop.has(w) && !pureDigitsRx.test(w));
}

function resolveMultipleSitesForSubscriberAssignment(allSites = [], instructionText = '', lookupMaps = null, excludePersonNames = []) {
  const raw = String(instructionText || '').trim();
  if (!raw || !Array.isArray(allSites) || allSites.length === 0) {
    return [];
  }

  let cleanedRaw = raw;
  for (const pName of excludePersonNames) {
    const cleanP = String(pName || '').trim();
    if (cleanP.length >= 3) {
      const escaped = cleanP.replace(new RegExp('[.*+?^\\x24{}()|[\\]\\\\]', 'g'), (m) => '\\' + m);
      cleanedRaw = cleanedRaw.replace(new RegExp('\\b' + (escaped) + '\\b', 'gi'), ' ');
    }
  }

  const lowerRaw = cleanedRaw.toLowerCase();
  const matchedById = new Map();
  const validCustomerSites = allSites.filter(
    s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
  );

  for (const s of validCustomerSites) {
    const sName = getSiteDisplayName(s);
    if (sName && sName.length >= 3 && lowerRaw.includes(sName.toLowerCase())) {
      matchedById.set(s.id, s);
    }
  }

  const rangeRx = /([a-z0-9\s\-_']+?)\s*\bcourts?\s*(\d{1,2})\s*(?:to|through|thru|-|–)\s*(?:courts?\s*)?(\d{1,2})/gi;
  let rm;
  while ((rm = rangeRx.exec(cleanedRaw)) !== null) {
    const basePrefix = rm[1]
      .replace(/\b(please|can|you|him|her|them|assign|add|set|these|those|subscribers?|subscriber|as|a|to|for|the|all)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const startN = parseInt(rm[2], 10);
    const endN = parseInt(rm[3], 10);
    if (Number.isFinite(startN) && Number.isFinite(endN) && endN >= startN && (endN - startN) <= 30) {
      for (let n = startN; n <= endN; n++) {
        const hit =
          findMatchingSite(validCustomerSites, ('' + (basePrefix) + ' Court ' + (n)), null, lookupMaps) ||
          findMatchingSite(validCustomerSites, ('' + (basePrefix) + ' ' + (n)), null, lookupMaps);
        if (hit) matchedById.set(hit.id, hit);
      }
    }
  }

  const explicitNumbers = [...cleanedRaw.matchAll(/\bcourt\s*(\d{1,2})\b/gi)].map(m => parseInt(m[1], 10));
  if (explicitNumbers.length >= 2) {
    const beforeFirstCourt = cleanedRaw.split(/\bcourt\s*\d{1,2}\b/i)[0] || '';
    const venueTokens = normalizeVenueStemTokens(beforeFirstCourt);

    if (venueTokens.length > 0) {
      for (const num of explicitNumbers) {
        const numEndRx = new RegExp('(?:\\bcourt\\s*0*' + (num) + '|\\b0*' + (num) + ')\\b' + RX_END, 'i');
        const numberedCandidates = validCustomerSites.filter(s => {
          const disp = getSiteDisplayName(s);
          if (!numEndRx.test(disp.trim())) return false;
          const siteStems = normalizeVenueStemTokens(disp);
          return venueTokens.every(vt => siteStems.some(st => st.includes(vt) || vt.includes(st)));
        });
        numberedCandidates.forEach(s => matchedById.set(s.id, s));
      }
    }
  }

  const mentionsPluralCourts = /\bcourts\b|\ball\s+[a-z0-9\s]+?\bsites\b/i.test(cleanedRaw);
  const hasExplicitCourtNumber = /\bcourt\s*\d{1,2}\b|\b\d{1,2}\s*(?:to|through|thru|-)\s*\d{1,2}\b/i.test(cleanedRaw);
  if (mentionsPluralCourts && !hasExplicitCourtNumber) {
    const venueStems = normalizeVenueStemTokens(cleanedRaw);
    if (venueStems.length > 0) {
      const venueMatches = validCustomerSites.filter(s => {
        const disp = getSiteDisplayName(s);
        const parentVenue = String(s.fields?.['Parent Venue / Complex'] || '');
        const siteStems = normalizeVenueStemTokens('' + (disp) + ' ' + (parentVenue));
        return venueStems.every(vt => siteStems.some(st => st === vt || st.includes(vt) || vt.includes(st)));
      });
      if (venueMatches.length > 0) {
        venueMatches.forEach(s => matchedById.set(s.id, s));
      }
    }
  }

  if (matchedById.size === 0) {
    const normalizedSplits = cleanedRaw.replace(/\s+(?=\bcourt\s*\d{1,2}\b)/gi, ', ');
    const clauses = normalizedSplits
      .split(/[\n,;]+|\band\b/i)
      .map(c => c.replace(/\b(please|can|you|him|her|them|assign|add|set|these|those|subscribers?|subscriber|as|a|to|the|for|site|sites)\b/gi, ' ').replace(/\s+/g, ' ').trim())
      .filter(c => c.length >= 2);

    const prefixCapRx = new RegExp('^(.+?)\\s*\\bcourt\\s*\\d{1,2}' + RX_END, 'i');
    const bareCourtRx = new RegExp('^(?:court\\s*)?\\d{1,2}' + RX_END, 'i');
    let carryPrefix = '';
    for (const clause of clauses) {
      const prefixCapture = clause.match(prefixCapRx);
      if (prefixCapture && prefixCapture[1].trim().length >= 3) {
        carryPrefix = prefixCapture[1].trim();
      }

      let effectiveClause = clause;
      if (bareCourtRx.test(clause) && carryPrefix) {
        const idxDigits = clause.replace(/\D/g, '');
        effectiveClause = ('' + (carryPrefix) + ' ' + (idxDigits));
      }

      const hit = findMatchingSite(validCustomerSites, effectiveClause, null, lookupMaps);
      if (hit) matchedById.set(hit.id, hit);
    }
  }

  return Array.from(matchedById.values());
}

function mergeSubscriberPhonesIntoSiteField(existingRawValue, newPhoneDigitsList = []) {
  const existingStr = Array.isArray(existingRawValue)
    ? existingRawValue.join(', ')
    : String(existingRawValue || '');

  const existingTokens = existingStr
    .split(/[,;\n]+/)
    .map(t => t.trim())
    .filter(Boolean);

  const seenNormalized = new Set();
  const finalTokens = [];

  for (const tok of existingTokens) {
    const norm = normalizeContactCardPhoneDigits(tok);
    const key = norm.length >= 10 ? norm.slice(-10) : tok;
    if (!seenNormalized.has(key)) {
      seenNormalized.add(key);
      finalTokens.push(tok);
    }
  }

  let addedCount = 0;
  for (const newDigits of newPhoneDigitsList) {
    const clean = normalizeContactCardPhoneDigits(newDigits);
    if (!clean) continue;
    const key = clean.length >= 10 ? clean.slice(-10) : clean;
    if (!seenNormalized.has(key)) {
      seenNormalized.add(key);
      finalTokens.push('+' + (clean));
      addedCount++;
    }
  }

  return { mergedValue: finalTokens.join(', '), addedCount };
}

const CONV_ASSIGN_RX = new RegExp('^(?:can\\s+you\\s+|could\\s+you\\s+|please\\s+)?(?:assign|add|subscribe|link)\\s+([a-z][a-z\\s.\'-]{1,35}?)\\s+(?:as\\s+(?:a\\s+)?subscribers?\\s+)?(?:to|on|for)\\s+(.+)' + RX_END, 'i');
const CONV_PRONOUN_RX = new RegExp('\\b(him|her|them|that\\s+contact|this\\s+contact)\\b.*?\\b(?:to|on|for)\\s+(.+?)(?:\\s+as\\s+a?\\s*subscribers?)?' + RX_END, 'i');
const BARE_PRONOUN_RX = new RegExp('^(him|her|them)' + RX_END, 'i');

function detectConversationalSubscriberAssignment(rawText = '', speakerPhone = '', allContacts = []) {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;

  const hasExplicitSubWord = /\b(subscriber|subscribers|subscribe|joy\s*cannon)\b/i.test(s);
  const assignPattern = s.match(CONV_ASSIGN_RX);
  const pronounPattern = hasExplicitSubWord ? s.match(CONV_PRONOUN_RX) : null;

  if (!hasExplicitSubWord && !assignPattern) return null;
  if (/\b(worker|installer|crew|ticket|daily\s+assignment|hours|payout|bill|invoice|estimate)\b/i.test(s)) return null;

  const recentMem = recentAssignedSubscriberCards.get(speakerPhone);
  const recentValid = (recentMem && (Date.now() - recentMem.updatedAtMs <= RECENT_SUBSCRIBER_MEMORY_TTL_MS))
    ? recentMem.contacts
    : [];

  if (pronounPattern && recentValid.length > 0) {
    return {
      contacts: recentValid,
      targetInstruction: s,
      excludeNames: recentValid.map(c => c.fullName)
    };
  }

  if (assignPattern) {
    const personQuery = assignPattern[1]
      .replace(/\b(please|as|a|subscriber|subscribers)\b/gi, '')
      .trim();
    const targetCourtsPhrase = assignPattern[2].trim();

    if (BARE_PRONOUN_RX.test(personQuery) && recentValid.length > 0) {
      return {
        contacts: recentValid,
        targetInstruction: targetCourtsPhrase,
        excludeNames: recentValid.map(c => c.fullName)
      };
    }

    const pLower = personQuery.toLowerCase();
    const memMatches = recentValid.filter(c => {
      const fLower = String(c.fullName || '').toLowerCase();
      return fLower === pLower || fLower.split(/\s+/).includes(pLower) || fLower.includes(pLower);
    });
    if (memMatches.length > 0) {
      return {
        contacts: memMatches,
        targetInstruction: targetCourtsPhrase,
        excludeNames: [personQuery, ...memMatches.map(c => c.fullName)]
      };
    }

    const contactMatches = (Array.isArray(allContacts) ? allContacts : []).filter(c => {
      const f = c.fields || {};
      const full = String(f['Full Name'] || f['Name'] || f['First Name'] || '').trim();
      if (!full) return false;
      const fullLower = full.toLowerCase();
      return fullLower === pLower || fullLower.split(/\s+/).includes(pLower) || (pLower.length >= 4 && fullLower.includes(pLower));
    });

    if (contactMatches.length === 1 || (contactMatches.length > 1 && hasExplicitSubWord)) {
      const chosen = contactMatches[0];
      const cf = chosen.fields || {};
      const rawP = getContactRawPhone(cf);
      const phoneE164 = normalizeContactCardPhoneDigits(rawP);
      if (phoneE164) {
        const fullName = String(cf['Full Name'] || cf['Name'] || personQuery).trim();
        return {
          contacts: [{
            fullName,
            rawPhone: String(rawP),
            phoneE164,
            email: String(cf['Email'] || '').trim(),
            orgName: '',
            existingContactId: chosen.id
          }],
          targetInstruction: targetCourtsPhrase,
          excludeNames: [personQuery, fullName]
        };
      }
    }
  }

  return null;
}

const CANCEL_WORDS_RX = new RegExp('^(cancel|clear|discard|stop)' + RX_END, 'i');

function buildCanonicalContactPayload(card = {}, matchedSiteIds = [], noteText = '') {
  const cols = Array.isArray(airtableSchemaCache.contactsFields) ? airtableSchemaCache.contactsFields : [];
  const hasCol = (name) => cols.length === 0 || cols.includes(name);

  const payload = {
    'Full Name': card.fullName
  };
  if (cols.includes('Name')) payload['Name'] = card.fullName;

  if (card.phoneE164) {
    if (hasCol('Phone number')) payload['Phone number'] = card.phoneE164;
    if (cols.includes('WhatsApp Number')) payload['WhatsApp Number'] = card.phoneE164;
    if (cols.includes('Phone')) payload['Phone'] = ('+' + (card.phoneE164));
  }
  if (card.email && hasCol('Email')) {
    payload['Email'] = card.email;
  }
  if (Array.isArray(matchedSiteIds) && matchedSiteIds.length > 0 && cols.includes('Sites')) {
    payload['Sites'] = matchedSiteIds;
  }
  if (noteText && cols.includes('Notes')) {
    payload['Notes'] = noteText;
  }
  return payload;
}

async function handleContactCardSubscriberFlow({
  waMessage = null,
  instructionText = '',
  speakerPhone,
  dispatchTarget,
  callerIdentity,
  allSites = [],
  allContacts = [],
  lookupMaps = null,
  isAuthorized = false
}) {
  try {
    const now = Date.now();
    const incomingCards = waMessage ? extractInboundWhatsAppContactCards(waMessage) : [];

    let staged = [];
    const existingBatch = pendingContactCardBatches.get(speakerPhone);
    if (existingBatch && (now - existingBatch.updatedAtMs <= CONTACT_CARD_BUFFER_TTL_MS)) {
      staged = Array.isArray(existingBatch.contacts) ? [...existingBatch.contacts] : [];
    } else if (existingBatch) {
      pendingContactCardBatches.delete(speakerPhone);
    }

    if (incomingCards.length > 0) {
      if (!isAuthorized) {
        return await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          '🔒 Assigning court subscribers via contact card requires Supervisor, Sales, or Executive Leadership access.'
        );
      }

      for (const card of incomingCards) {
        const dup = staged.some(
          c => (c.phoneE164 && card.phoneE164 && c.phoneE164 === card.phoneE164) ||
               c.fullName.toLowerCase() === card.fullName.toLowerCase()
        );
        if (!dup) staged.push(card);
      }

      pendingContactCardBatches.set(speakerPhone, {
        contacts: staged,
        updatedAtMs: now
      });
    }

    const cleanInstr = String(instructionText || '').trim();
    const hasSubscriberIntent = /\b(subscriber|subscribers|subscribe|assign|joy\s*cannon)\b/i.test(cleanInstr);

    let excludeNames = staged.map(c => c.fullName);
    let effectiveInstr = cleanInstr;

    if (staged.length === 0 && cleanInstr && isAuthorized) {
      const convMatch = detectConversationalSubscriberAssignment(cleanInstr, speakerPhone, allContacts);
      if (convMatch && convMatch.contacts.length > 0) {
        staged = convMatch.contacts;
        effectiveInstr = convMatch.targetInstruction || cleanInstr;
        excludeNames = convMatch.excludeNames || [];
      }
    }

    if (staged.length === 0) {
      return { handled: false };
    }

    if (!effectiveInstr) {
      const preview = staged
        .map(c => ('• *' + (c.fullName) + '*' + (c.phoneE164 ? (' (+' + (c.phoneE164) + ')') : ' _(no phone on card)_')))
        .join('\n');
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('📇 *Staged ' + (staged.length) + ' Contact Card' + (staged.length === 1 ? '' : 's') + ':*\n' + (preview) + '\n\n') +
        ('Send a quick voice note or text with the court(s) to assign (e.g., *"Assign ' + (staged[0].fullName) + ' to Fairgrounds Leaside courts"* or *"Fairgrounds Leaside Court 1 through Court 6"*).')
      );
      return { handled: true, stagedOnly: true };
    }

    if (CANCEL_WORDS_RX.test(effectiveInstr)) {
      pendingContactCardBatches.delete(speakerPhone);
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🗑️ Cleared staged contact card(s).');
      return { handled: true, cancelled: true };
    }

    const matchedSites = resolveMultipleSitesForSubscriberAssignment(allSites, effectiveInstr, lookupMaps, excludeNames);
    if (matchedSites.length === 0) {
      if (!hasSubscriberIntent && !incomingCards.length && !pendingContactCardBatches.has(speakerPhone)) {
        return { handled: false };
      }
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('⚠️ Couldn\'t match any court in `Sites` from:\n*"' + (effectiveInstr.slice(0, 160)) + '"*\n\nReply with the exact court or venue name (e.g., *"Fairgrounds Leaside Court 1 to 6"*), or reply *cancel* to clear.')
      );
      return { handled: true, missingSite: true };
    }

    const validPhoneCards = staged.filter(c => Boolean(c.phoneE164));
    if (validPhoneCards.length === 0) {
      pendingContactCardBatches.delete(speakerPhone);
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        '⚠️ None of the contact card(s) contained a valid phone number.'
      );
      return { handled: true, ok: false };
    }

    const newPhones = validPhoneCards.map(c => c.phoneE164);
    const updatedSiteNames = [];
    const matchedSiteIds = matchedSites.map(s => s.id);

    for (const targetSite of matchedSites) {
      const sName = getSiteDisplayName(targetSite);
      const existingSubscribed = targetSite.fields?.['Subscribed Phones'] || '';
      const { mergedValue } = mergeSubscriberPhonesIntoSiteField(existingSubscribed, newPhones);
      const prevNote = String(targetSite.fields?.['Last Note'] || '');
      const stamp = ('[SUBSCRIBER ASSIGNED] ' + (callerIdentity?.name || 'Executive') + ' added ' + (validPhoneCards.map(c => ('' + (c.fullName) + ' (+' + (c.phoneE164) + ')')).join(', ')));

      const siteWrite = await airtableWriteWithAutoDrop('Sites', {
        'Subscribed Phones': mergedValue,
        'Last Note': prevNote ? ('' + (stamp) + '\n' + (prevNote.slice(0, 750))) : stamp
      }, targetSite.id);

      if (siteWrite?.success) {
        if (targetSite.fields) targetSite.fields['Subscribed Phones'] = mergedValue;
        updatedSiteNames.push(sName);
      }
    }

    const contactCols = Array.isArray(airtableSchemaCache.contactsFields) ? airtableSchemaCache.contactsFields : [];
    for (const card of validPhoneCards) {
      const matchedExistingContact = card.existingContactId
        ? (allContacts || []).find(c => c.id === card.existingContactId)
        : (allContacts || []).find(c => {
            const rawNum = getContactRawPhone(c.fields);
            const norm = normalizeContactCardPhoneDigits(rawNum);
            return norm && card.phoneE164 && norm.slice(-10) === card.phoneE164.slice(-10);
          });

      if (matchedExistingContact) {
        const patchObj = {};
        if (contactCols.includes('Sites')) {
          const prevSites = Array.isArray(matchedExistingContact.fields?.['Sites']) ? matchedExistingContact.fields['Sites'] : [];
          patchObj['Sites'] = [...new Set([...prevSites, ...matchedSiteIds])];
        }
        if (card.email && !matchedExistingContact.fields?.['Email']) {
          patchObj['Email'] = card.email;
        }
        if (Object.keys(patchObj).length > 0) {
          await airtableWriteWithAutoDrop('Contacts', patchObj, matchedExistingContact.id).catch(() => {});
        }
      } else {
        const noteStr = ('Assigned via WhatsApp Contact Card to: ' + (updatedSiteNames.join(', ')) + (card.email ? (' | Email: ' + (card.email)) : '') + (card.orgName ? (' | Org: ' + (card.orgName)) : ''));
        const contactPayload = buildCanonicalContactPayload(card, matchedSiteIds, noteStr);
        await airtableWriteWithAutoDrop('Contacts', contactPayload).catch(() => {});
      }
    }

    pendingContactCardBatches.delete(speakerPhone);
    recentAssignedSubscriberCards.set(speakerPhone, {
      contacts: validPhoneCards,
      updatedAtMs: Date.now()
    });

    getCachedSites(true).catch(() => {});
    getCachedContacts(true).catch(() => {});

    const subLines = validPhoneCards.map(c => ('• *' + (c.fullName) + '* (+' + (c.phoneE164) + ')')).join('\n');
    const courtLines = updatedSiteNames.map(n => ('• *' + (n) + '*')).join('\n');

    await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      '✅ *TITAN OS | SUBSCRIBERS ASSIGNED*\n' +
      '──────────────────────────────\n' +
      ('👤 *Subscriber' + (validPhoneCards.length === 1 ? '' : 's') + ' (' + (validPhoneCards.length) + '):*\n' + (subLines) + '\n\n') +
      ('🏟️ *Linked Court' + (updatedSiteNames.length === 1 ? '' : 's') + ' (' + (updatedSiteNames.length) + '):*\n' + (courtLines) + '\n') +
      '──────────────────────────────\n' +
      '✅ `Subscribed Phones` & `Contacts` synced — zero Airtable copy-paste.'
    );

    return { handled: true, ok: true, updatedSites: updatedSiteNames };
  } catch (err) {
    console.error('[Contact Card Subscriber Flow Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Error assigning subscriber(s): ' + (err.message)));
    return { handled: true, ok: false };
  }
}
// === END OF CHUNK 4 OF 12 ===
// === START OF CHUNK 5 OF 12 ===
// ====================================================================
// 2D. LEDGER SELF-HEALER, V1 FIELD REPORTS & iNOC MANAGER BRIEF
// ====================================================================

const CUSTOM_RENAME_RX = new RegExp('^/rename-site\\s+(.+?)\\s*=>\\s*(.+)' + RX_END, 'i');

async function healOverwrittenSiteName(rawCommand, allSites, dispatchTarget) {
  try {
    const primaryField = airtableSchemaCache.sitesPrimaryField || 'Site Name';
    const freshSites = await getCachedSites(true);
    const pool = Array.isArray(freshSites) && freshSites.length > 0 ? freshSites : allSites;

    const customRename = String(rawCommand || '').match(CUSTOM_RENAME_RX);
    let targetRecord = null;
    let restoredName = 'Avalon 1';

    if (customRename) {
      const fromName = customRename[1].trim().toLowerCase();
      restoredName = customRename[2].trim();
      targetRecord = pool.find(s => getSiteDisplayName(s).toLowerCase() === fromName);
    } else {
      targetRecord = pool.find(s => {
        const disp = getSiteDisplayName(s).toLowerCase();
        const lastNote = String(s.fields?.['Last Note'] || '').toLowerCase();
        return disp.includes('court 1 court 2 court 3') ||
               (disp.includes('fairgrounds court 1') && lastNote.includes('assign luis to fairgrounds'));
      });
    }

    if (!targetRecord) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('ℹ️ Could not find a corrupted site title matching that pattern (it may already be restored to *' + (restoredName) + '*).')
      );
    }

    const oldCorruptedName = getSiteDisplayName(targetRecord);
    const writeRes = await airtableWriteWithAutoDrop('Sites', {
      [primaryField]: restoredName
    }, targetRecord.id);

    await getCachedSites(true);

    if (writeRes?.success) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        '🛠️ *TITAN OS | LEDGER SELF-HEALED*\n' +
        '──────────────────────────────\n' +
        ('• *Record ID:* `' + (targetRecord.id) + '`\n') +
        ('• *Reverted From:* ' + (oldCorruptedName) + '\n') +
        ('• *Restored To:* *' + (restoredName) + '*\n') +
        '──────────────────────────────\n' +
        '🔒 Primary `Site Name` column is now permanently write-protected against conversational updates.'
      );
    }
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Airtable rejected restoring *' + (restoredName) + '*.'));
  } catch (err) {
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Self-heal error: ' + (err.message)));
  }
}

async function buildV1FieldOperationsReport(config) {
  try {
    const [sites, openAssignments] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true)
    ]);

    const customerSites = sites.filter(
      s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
    );

    const activeInstalls = customerSites.filter(s => {
      const f = s.fields || {};
      const mode = String(f['Workflow Mode'] || '').toUpperCase();
      const status = String(f['Site Status'] || '').toUpperCase();
      const comp = Number(String(f['Completion %'] || '0').replace('%', '').trim());
      return (mode === 'INSTALLATION' || status === 'IN_CONSTRUCTION') && status !== 'OPEN_FOR_PLAY' && (!Number.isFinite(comp) || comp < 100);
    });

    const activeHolds = customerSites.filter(s => {
      const f = s.fields || {};
      const readiness = String(f['Build Readiness Gate'] || '').toUpperCase();
      const note = String(f['Last Note'] || '').toUpperCase();
      return Boolean(f['Blocker Active']) || readiness.includes('HOLD') || readiness.includes('BLOCKED') || note.includes('WEATHER HOLD') || note.includes('PHYSICAL HOLD') || note.includes('SUBSTRATE / SCOPE HOLD');
    });

    const unretrievedReturnables = customerSites.filter(s => {
      const f = s.fields || {};
      const hasAFrame = String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' && !f['A-Frames Retrieved'];
      const hasCrates = String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';
      return hasAFrame || hasCrates;
    });

    const installLines = activeInstalls.length > 0
      ? activeInstalls.slice(0, 12).map(s => {
          const f = s.fields || {};
          const gate = replaceGateNumbersWithNames(String(f['Current Gate'] || 'Pre-Con / Unset'), 'en', s);
          const partnerTag = f['Partner'] ? (' _[Partner: ' + (f['Partner']) + ']_') : '';
          const crewTag = f['Assigned Crew'] ? (' (' + (f['Assigned Crew']) + ')') : '';
          return ('• *' + (getSiteDisplayName(s)) + '*' + (crewTag) + ': ' + (gate) + (partnerTag));
        }).join('\n') + (activeInstalls.length > 12 ? ('\n  _...and ' + (activeInstalls.length - 12) + ' more active install(s)_') : '')
      : '• _No active courts in INSTALLATION mode right now._';

    const holdLines = activeHolds.length > 0
      ? activeHolds.slice(0, 8).map(s => {
          const f = s.fields || {};
          const reason = f['Build Readiness Gate'] || String(f['Last Note'] || '').split('\n')[0].slice(0, 90) || 'Active Blocker';
          return ('• *' + (getSiteDisplayName(s)) + ':* ' + (reason));
        }).join('\n')
      : '• None (0 weather/substrate/pre-con holds active)';

    const maintTickets = openAssignments.filter(a => {
      const cat = String(a.fields?.['Task Category'] || '').toLowerCase();
      return cat === 'maintenance' || String(a.fields?.['Assignment Type'] || '').toLowerCase() === 'maintenance';
    });
    const salesTickets = openAssignments.filter(a => String(a.fields?.['Assignment Type'] || '').toLowerCase() === 'sales');
    const logisticsTickets = openAssignments.filter(a => String(a.fields?.['Task Category'] || '').toLowerCase() === 'logistics');
    const supplyTickets = openAssignments.filter(a => String(a.fields?.['Task Category'] || '').toLowerCase().includes('supply'));

    let leverageBlock = '';
    if (metrics && typeof metrics.getTelemetryReport === 'function') {
      const rawTel = String(metrics.getTelemetryReport() || '').trim();
      if (rawTel) {
        leverageBlock = ('\n⚡ *TITAN LEVERAGE TELEMETRY:*\n' + (rawTel.replace(/^.*?\n/, '').trim()) + '\n');
      }
    }

    return (
      '🏟️ *TITAN OS | V1 FIELD OPERATIONS REPORT*\n' +
      '──────────────────────────────\n' +
      ('🏗️ *ACTIVE INSTALLATIONS (' + (activeInstalls.length) + '):*\n' + (installLines) + '\n\n') +
      ('🛑 *HOLDS & BLOCKERS (' + (activeHolds.length) + '):*\n' + (holdLines) + '\n\n') +
      ('🛠️ *OPEN FIELD, SALES & DISPATCH QUEUE (' + (openAssignments.length) + ' Total):*\n') +
      ('• Maintenance Tickets: *' + (maintTickets.length) + '*\n') +
      ('• Sales & Referral Leads: *' + (salesTickets.length) + '*\n') +
      ('• Logistics / Team Dispatch Runs: *' + (logisticsTickets.length) + '*\n') +
      ('• Shop / Field Supply Requests: *' + (supplyTickets.length) + '*\n') +
      ('• Sites w/ Unretrieved A-Frames/Crates: *' + (unretrievedReturnables.length) + '*\n') +
      leverageBlock +
      '──────────────────────────────'
    ).slice(0, 4000);
  } catch (err) {
    console.error('[V1 Field Report Error]:', err.message);
    return ('⚠️ Could not compile V1 Field Report: ' + (err.message));
  }
}

async function buildINocManagerBrief(config) {
  try {
    const [sites, openAssignments, equipment] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true),
      inventory && typeof inventory.refreshEquipmentCache === 'function'
        ? inventory.refreshEquipmentCache(config, true)
        : Promise.resolve([])
    ]);

    const customerSites = sites.filter(
      s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
    );
    const siteNameById = new Map();
    sites.forEach(s => siteNameById.set(s.id, getSiteDisplayName(s)));

    const partnerBuilds = customerSites.filter(s => {
      const f = s.fields || {};
      return Boolean(f['Partner']) && String(f['Site Status'] || '').toUpperCase() !== 'WINTERIZED_CLOSED';
    });

    const activeBuilds = customerSites.filter(s => String(s.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION');
    const returnableSites = customerSites.filter(s => {
      const f = s.fields || {};
      return (String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' && !f['A-Frames Retrieved']) ||
             String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';
    });

    const equipLines = Array.isArray(equipment) && equipment.length > 0
      ? equipment.slice(0, 8).map(eq => {
          const name = String(eq.fields?.['Asset Name'] || eq.fields?.['Name'] || eq.id).trim();
          const locIds = Array.isArray(eq.fields?.['Current Location']) ? eq.fields['Current Location'] : [];
          const locLabel = locIds.length > 0 ? locIds.map(id => siteNameById.get(id) || id).join(', ') : 'Factory / Yard';
          return ('• *' + (name) + ':* 📍 ' + (locLabel));
        }).join('\n')
      : '• _No serialized assets loaded._';

    const partnerLines = partnerBuilds.length > 0
      ? partnerBuilds.slice(0, 8).map(s => {
          const f = s.fields || {};
          const gate = replaceGateNumbersWithNames(String(f['Current Gate'] || 'In Progress'), 'en', s);
          return ('• *' + (getSiteDisplayName(s)) + '* (' + (f['Partner']) + '): ' + (gate));
        }).join('\n')
      : '• _No active partner builds flagged._';

    return (
      '🛰️ *TITAN OS | iNOC CENTRAL NETWORK BRIEF*\n' +
      '──────────────────────────────\n' +
      ('🏗️ *Active Installations:* ' + (activeBuilds.length) + ' | 🤝 *Partner Sites:* ' + (partnerBuilds.length) + '\n') +
      ('🛠️ *Open Assignments:* ' + (openAssignments.length) + ' | 📦 *Stranded A-Frames/Crates:* ' + (returnableSites.length) + '\n\n') +
      ('🤝 *PARTNER & REMOTE SUPERVISION:*\n' + (partnerLines) + '\n\n') +
      ('🚜 *SERIALIZED FLEET & TRAILERS:*\n' + (equipLines) + '\n') +
      '──────────────────────────────'
    ).slice(0, 4000);
  } catch (err) {
    console.error('[iNOC Brief Error]:', err.message);
    return ('⚠️ Could not compile iNOC Central Brief: ' + (err.message));
  }
}

async function handleRoleScopedReportRequest(config, rawQuery, callerIdentity, isMasterAdmin, dispatchTarget) {
  const q = String(rawQuery || '').toLowerCase();
  const roles = (callerIdentity?.roles || []).map(r => String(r).toLowerCase());
  const isExec = isMasterAdmin || roles.some(r => r.includes('executive'));
  const isInoc = isExec || roles.some(r => r.includes('inoc') || r.includes('supervisor'));
  const isBookkeeping = isMasterAdmin || roles.some(r => r.includes('bookkeep') || r.includes('payroll') || r.includes('finance'));

  if (/\b(bookkeep|month[-\s]*end\s+inventory|weekly\s+payout\s+digest|vanessa)\b/i.test(q) || q === '/bookkeeping' || q === '/month-end') {
    if (!isBookkeeping) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '🔒 Bookkeeping digests require the *Bookkeeping* or *Payroll* role pill.');
    }
    if (/month|inventory/i.test(q) && inventory?.buildBookkeepingInventoryDigest) {
      const invDigest = await inventory.buildBookkeepingInventoryDigest(config);
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, invDigest);
    }
    if (finance?.buildWeeklyBookkeepingDigest) {
      const wkDigest = await finance.buildWeeklyBookkeepingDigest(config, 7);
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, wkDigest);
    }
  }

  if (/\b(inoc|noc\s+brief|network\s+brief|central\s+ops)\b/i.test(q) || q === '/inoc') {
    if (!isInoc) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '🔒 iNOC network briefs require the *iNOC Manager*, *Supervisor*, or *Executive Leadership* pill.');
    }
    const brief = await buildINocManagerBrief(config);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, brief);
  }

  if (!isExec && !isInoc) {
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '🔒 Executive Field & Fabrication reports require the *Executive Leadership* role pill.');
  }

  const wantsFabOnly = /\b(fab(?:rication)?\s+report|backlog\s+report|weld(?:ing)?\s+report|pace\s+report)\b/i.test(q) || q === '/fab';
  const wantsFieldOnly = /\b(field\s+report|install(?:ation)?\s+report)\b/i.test(q) || q === '/field';

  if (wantsFabOnly && inventory?.buildFabricationAndBacklogReport) {
    const fabCard = await inventory.buildFabricationAndBacklogReport(config);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fabCard);
  }

  if (wantsFieldOnly) {
    const fieldCard = await buildV1FieldOperationsReport(config);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fieldCard);
  }

  const fieldCard = await buildV1FieldOperationsReport(config);
  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fieldCard);

  if (inventory?.buildFabricationAndBacklogReport) {
    const fabCard = await inventory.buildFabricationAndBacklogReport(config);
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fabCard);
  }
}

// ====================================================================
// 3. LINKED RECORD ENRICHMENT, SMART SITE RESOLVER & FULL-LEDGER ANALYST
// ====================================================================

function buildRecordLookupMaps(sites = [], workers = [], contacts = []) {
  const sitesById = new Map();
  sites.forEach(s => sitesById.set(s.id, getSiteDisplayName(s)));

  const workersById = new Map();
  workers.forEach(w => {
    const f = w.fields || {};
    workersById.set(w.id, String(f['Full Name'] || f['Worker Name'] || f['Name'] || w.id).trim());
  });

  const contactsById = new Map();
  contacts.forEach(c => {
    const f = c.fields || {};
    const label = String(f['Full Name'] || f['Contact Name'] || f['Name'] || f['Company'] || f['Email'] || c.id).trim();
    contactsById.set(c.id, label);
  });

  return { sitesById, workersById, contactsById };
}

function enrichRecordFields(record, lookupMaps) {
  const f = record?.fields || {};
  const excludedKeys = new Set([
    'WhatsApp Group ID',
    'Client Whatsapp Group ID',
    'Client WhatsApp Group ID',
    'Subscribed Phones',
    'Maintenance Subscribers',
    'Summary (Subscribed Phones)',
    'Headline (Subscribed Phones)',
    'Map Cache'
  ]);
  const enriched = { record_id: record.id };

  for (const [key, val] of Object.entries(f)) {
    if (excludedKeys.has(key) || val === null || val === undefined || val === '') continue;

    if (Array.isArray(val)) {
      const resolvedArr = val.map(item => {
        if (typeof item === 'string' && item.startsWith('rec')) {
          return lookupMaps?.contactsById?.get(item) ||
                 lookupMaps?.workersById?.get(item) ||
                 lookupMaps?.sitesById?.get(item) ||
                 item;
        }
        return item;
      });
      enriched[key] = resolvedArr;
    } else if (typeof val === 'string' && val.startsWith('rec')) {
      enriched[key] = lookupMaps?.contactsById?.get(val) ||
                      lookupMaps?.workersById?.get(val) ||
                      lookupMaps?.sitesById?.get(val) ||
                      val;
    } else {
      enriched[key] = val;
    }
  }
  return enriched;
}

function levenshteinDistance(a, b) {
  const s = String(a || '');
  const t = String(b || '');
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const dp = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let i = 0; i <= s.length; i++) dp[i][0] = i;
  for (let j = 0; j <= t.length; j++) dp[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[s.length][t.length];
}

function normalizePhoneticToken(word) {
  return String(word || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^w/, 'v')
    .replace(/ei|ie|ey|y/g, 'i')
    .replace(/ck/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/([a-z])\1+/g, (m, c) => c);
}

const END_NUM_RX = new RegExp('\\b(\\d{1,2})' + RX_END);

function findMatchingSite(allSites, queryText, fallbackBoundSite = null, lookupMaps = null) {
  if (!Array.isArray(allSites) || allSites.length === 0) return fallbackBoundSite || null;

  const rawQuery = String(queryText || '').trim();
  if (!rawQuery || /^(none|null|n\/a|unknown|unbound)$/i.test(rawQuery)) return fallbackBoundSite || null;

  const qClean = rawQuery
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[?!.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const stopWords = new Set([
    'what', 'which', 'where', 'when', 'who', 'how', 'does', 'do', 'did', 'is', 'are', 'was', 'were',
    'can', 'could', 'would', 'should', 'have', 'has', 'had', 'the', 'a', 'an', 'for', 'to', 'of',
    'in', 'on', 'at', 'with', 'about', 'me', 'my', 'i', 'get', 'give', 'show', 'tell', 'send', 'please',
    'court', 'courts', 'site', 'sites', 'details', 'detail', 'config', 'configuration', 'specs',
    'specifications', 'directions', 'direction', 'location', 'map', 'lights', 'light', 'turf',
    'steel', 'color', 'colour', 'supplier', 'manufacturer', 'status', 'gate', 'address', 'info',
    'aframe', 'aframes', 'frame', 'frames', 'crate', 'crates', 'picked', 'picking', 'up', 'back', 'factory',
    'assign', 'subscriber', 'subscribers', 'install', 'kit', 'installkit', 'checklist'
  ]);

  const queryTokens = qClean
    .split(/\s+/)
    .filter(w => w.length >= 2 && !stopWords.has(w));

  let bestSite = null;
  let bestScore = 0;

  for (const site of allSites) {
    if (!String(site?.fields?.['Site Name'] || '').trim()) continue;
    if (isExecutiveOrOperationalSite(site) && !qClean.includes('factory')) continue;

    const enriched = enrichRecordFields(site, lookupMaps);
    const primaryDisplayName = getSiteDisplayName(site).toLowerCase();

    const searchableChunks = [];
    for (const [k, v] of Object.entries(enriched)) {
      if (k === 'record_id' || k === 'Last Note') continue;
      if (typeof v === 'string' && !v.startsWith('http') && !v.startsWith('rec')) {
        searchableChunks.push(v);
      } else if (Array.isArray(v)) {
        v.forEach(item => {
          if (typeof item === 'string' && !item.startsWith('http') && !item.startsWith('rec')) {
            searchableChunks.push(item);
          }
        });
      }
    }

    const fullBlobLower = searchableChunks.join(' ').toLowerCase();
    let score = 0;

    if (primaryDisplayName && primaryDisplayName === qClean) score += 130;
    else if (primaryDisplayName && primaryDisplayName.length >= 3 && (qClean.includes(primaryDisplayName) || primaryDisplayName.includes(qClean))) score += 95;

    for (const chunk of searchableChunks) {
      const cLower = chunk.toLowerCase().trim();
      if (cLower.length >= 4 && (qClean.includes(cLower) || cLower.includes(qClean))) {
        score += 80;
        break;
      }
    }

    const siteWords = fullBlobLower
      .replace(/['’]s\b/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 1 && !stopWords.has(w));

    for (const qTok of queryTokens) {
      if (qTok.length < 2) continue;

      if (siteWords.includes(qTok)) {
        score += 50;
        continue;
      }

      if (qTok.length >= 4 && siteWords.some(sw => sw.includes(qTok) || qTok.includes(sw))) {
        score += 35;
        continue;
      }

      if (qTok.length >= 4) {
        const qPhon = normalizePhoneticToken(qTok);
        for (const sw of siteWords) {
          if (sw.length < 4) continue;
          const swPhon = normalizePhoneticToken(sw);
          if (qPhon === swPhon) {
            score += 42;
            break;
          }
          const dist = levenshteinDistance(qTok, sw);
          if (dist === 1 || (qTok.length >= 6 && dist <= 2)) {
            score += 30;
            break;
          }
        }
      }
    }

    const qCourtIdx = qClean.match(/\bcourt\s*(\d{1,2})\b/i) || qClean.match(END_NUM_RX);
    const sCourtIdx = primaryDisplayName.match(/\bcourt\s*(\d{1,2})\b/i) || primaryDisplayName.match(END_NUM_RX);
    if (qCourtIdx && sCourtIdx) {
      if (qCourtIdx[1] === sCourtIdx[1]) score += 45;
      else score -= 40;
    }

    if (score > bestScore) {
      bestScore = score;
      bestSite = site;
    }
  }

  if (bestScore >= 30) {
    return bestSite;
  }

  return fallbackBoundSite || null;
}

async function sendSiteDirectionsCard(config, rawQueryText, siteHint, allSites, boundSite, lookupMaps, dispatchTarget) {
  try {
    let sitesPool = Array.isArray(allSites) && allSites.length > 0 ? allSites : await getCachedSites(true);
    const cleanedHint = (siteHint && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(siteHint).trim()))
      ? String(siteHint).trim()
      : String(rawQueryText || '')
          .replace(/^\/map\s*/i, '')
          .replace(/^(?:hey\s+titan[,\s]*)?(?:can\s+(?:i|you)\s+(?:get|have|send(?:\s+me)?|give(?:\s+me)?|show(?:\s+me)?)|could\s+you\s+(?:send(?:\s+me)?|give(?:\s+me)?)|i\s+need|give\s+me|show\s+me|send\s+me|please\s+send(?:\s+me)?)\s*/i, '')
          .replace(/^(?:the\s+)?(?:site\s+)?(?:driving\s+)?(?:directions?\s+(?:to|for)|location\s+(?:for|of|to)|address\s+(?:for|of|to)|map\s+(?:of|for|to)|how\s+do\s+i\s+get\s+to)\s*/i, '')
          .replace(/[?!.]+$/g, '')
          .trim();

    let targetSite = findMatchingSite(sitesPool, cleanedHint, boundSite, lookupMaps);
    if (!targetSite && cleanedHint) {
      sitesPool = await getCachedSites(true);
      targetSite = findMatchingSite(sitesPool, cleanedHint, boundSite, lookupMaps);
    }

    if (!targetSite) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('⚠️ Could not locate coordinates or address for "' + (cleanedHint || 'that site') + '".')
      );
    }

    let coords = null;
    try {
      coords = await whatsapp.resolveCoordinates(config, memoryCache, targetSite, airtableWriteWithAutoDrop);
    } catch (e) {
      console.warn('[Navigation Query] Coordinate lookup warning:', e.message);
    }

    let mapsUrl = '';
    let satUrl = '';
    let locDisp = '';

    if (coords && coords.lat && coords.lon) {
      mapsUrl = ('https://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
      satUrl = ('https://www.google.com/maps/@?api=1&map_action=map&center=' + (coords.lat) + ',' + (coords.lon) + '&zoom=19&basemap=satellite');
      locDisp = ('🌐 *Coordinates:* `' + (Number(coords.lat).toFixed(5)) + ', ' + (Number(coords.lon).toFixed(5)) + '`');
    } else {
      const rawLoc = targetSite.fields?.['Site location'] || targetSite.fields?.['Site Location'] || targetSite.fields?.['Address'];
      if (rawLoc) {
        mapsUrl = ('https://www.google.com/maps/search/?api=1&query=' + (encodeURIComponent(rawLoc)));
        satUrl = '_Satellite view unavailable for text addresses._';
        locDisp = ('📍 *Address:* ' + (rawLoc));
      }
    }

    if (mapsUrl) {
      const navCard =
        '🧭 *TITAN OS | DIGITAL SITE PASS*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Destination:* ' + (getSiteDisplayName(targetSite)) + '\n') +
        (locDisp + '\n') +
        '──────────────────────────────\n' +
        ('🚗 *Driving Directions:*\n' + (mapsUrl) + '\n\n') +
        ('🛰️ *Logistics View:*\n' + (satUrl));
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, navCard);
    }

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('⚠️ Could not locate coordinates or address for "' + (getSiteDisplayName(targetSite)) + '".')
    );
  } catch (err) {
    console.error('[sendSiteDirectionsCard Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Failed to build directions: ' + (err.message)));
  }
}

async function handleCourtSpecsQuery(config, rawQuestion, siteHint, boundSite, dispatchTarget) {
  let [allSites, workers, contacts] = await Promise.all([
    getCachedSites(),
    getCachedWorkers(),
    getCachedContacts()
  ]);

  if (!allSites || allSites.length === 0) {
    allSites = await getCachedSites(true);
  }

  if (!allSites || allSites.length === 0) {
    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '⚠️ Airtable connection returned 0 sites (check `AIRTABLE_API_KEY` authorization in Render).'
    );
  }

  const lookupMaps = buildRecordLookupMaps(allSites, workers, contacts);
  const targetSite = findMatchingSite(allSites, siteHint || rawQuestion, boundSite, lookupMaps);

  if (!targetSite) {
    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('⚠️ I couldn\'t match "' + (siteHint || rawQuestion) + '" across the ' + (allSites.length) + ' records in the Airtable ledger. Try specifying the court name or street address.')
    );
  }

  const enrichedRecord = enrichRecordFields(targetSite, lookupMaps);
  const siteName = getSiteDisplayName(targetSite);
  const lightingMode = getSiteLightingMode(targetSite);
  const lightingContextHint = lightingMode === 'perimeter'
    ? 'Perimeter Lighting (dedicated perimeter LED kit — does NOT use standard light posts or 2-LED post fixtures)'
    : (lightingMode === 'standard'
        ? 'Standard Court Lights (light posts & post-mounted LED fixtures)'
        : 'No lights in scope (lighting milestone excluded from completion gates)');

  const prompt = (
    'You are Titan OS, the head court operations assistant for Bounce Padel.\n' +
    'The user asked: "' + (rawQuestion) + '"\n\n' +
    'Here is the complete Airtable record for "' + (siteName) + '" (with linked Contacts/Workers resolved):\n' +
    (JSON.stringify(enrichedRecord, null, 2)) + '\n' +
    'Resolved Lighting Scope: ' + (lightingContextHint) + '\n\n' +
    'Instructions:\n' +
    '1. Answer the user\'s question directly and accurately using ONLY the record above.\n' +
    '2. If the user asks for general court configuration or court details, present a crisp WhatsApp summary covering:\n' +
    '  - Site Name, Client Name / Partner, & Site location\n' +
    '  - Model Type, Manufacturer, & Foundation Type (note: any BPC Outdoor Super Panoramic court uses galvanized steel)\n' +
    '  - Steel Color, Turf Color, & Turf Supplier\n' +
    '  - Lights (from the "Lights" field — note whether Standard Post Lights, Perimeter Lighting without light posts, or No Lights) & Returnables on site ("A-Frames On Site", "Steel Crates On Site") if populated\n' +
    '  - Current Milestone (from "Current Gate"), Completion %, Site Status, Workflow Mode, Year Installed, & Deposit Status (if populated)\n' +
    '3. If a specific field requested (such as Lights, Turf Supplier, or Steel Color) is not populated in the record, clearly state that it is not documented in the Airtable ledger yet.\n' +
    '4. Keep formatting concise, scannable, and WhatsApp-friendly (use *bold* bullets, no tables).'
  );

  try {
    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.0 }
    }, false);

    if (res && res.ok) {
      const data = await res.json();
      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (answer) {
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          ('🏟️ *TITAN OS | ' + (siteName.toUpperCase()) + '*\n──────────────────────────────\n' + (replaceGateNumbersWithNames(answer, 'en', targetSite)))
        );
      }
    }
  } catch (err) {
    console.warn('[Court Specs Query] Gemini fallback triggered:', err.message);
  }

  const f = enrichedRecord;
  const fallbackCard =
    ('🏟️ *TITAN OS | ' + (siteName.toUpperCase()) + '*\n') +
    '──────────────────────────────\n' +
    ('• *Client / Partner:* ' + (f['Client Name'] || f['Partner'] || 'Not specified') + '\n') +
    ('• *Site Location:* ' + (f['Site location'] || 'Not specified') + '\n') +
    ('• *Status / Milestone:* ' + (f['Site Status'] || 'Active') + ' (' + (replaceGateNumbersWithNames(f['Current Gate'] || 'Unset', 'en', targetSite)) + ')\n') +
    ('• *Manufacturer / Model:* ' + (f['Manufacturer'] || 'Unspecified') + ' — ' + (f['Model Type'] || 'Standard') + '\n') +
    ('• *Steel Color:* ' + (f['Steel Color'] || 'Unspecified') + '\n') +
    ('• *Turf:* ' + (f['Turf Color'] || 'Unspecified') + ' (' + (f['Turf Supplier'] || 'Unspecified') + ')\n') +
    ('• *Lights / Foundation:* Lights: ' + (f['Lights'] || 'No / Unspecified') + ' (' + (lightingContextHint) + ') | Foundation: ' + (f['Foundation Type'] || 'Unspecified') + '\n') +
    ('• *Deposit / Year:* ' + (f['Deposit Status'] || 'Unspecified') + ' | Year: ' + (f['Year Installed'] || 'Unspecified'));

  return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fallbackCard);
}

function deriveVenueGroupName(siteRecord) {
  const f = siteRecord?.fields || {};
  const explicitParent = String(f['Parent Venue / Complex'] || '').trim();
  if (explicitParent) return explicitParent;
  const disp = getSiteDisplayName(siteRecord);
  const stripped = disp
    .replace(/\s*[-–—]?\s*\b(?:court|ct)\s*#?\s*(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b.*$/i, '')
    .replace(/\s+#?\d{1,2}$/i, '')
    .trim();
  return stripped.length >= 3 ? stripped : disp;
}

function classifySiteBrand(siteRecord) {
  const f = siteRecord?.fields || {};
  const cls = String(f['Court Classification'] || f['Classification'] || '').trim().toLowerCase();
  const mfg = String(f['Manufacturer'] || '').trim().toLowerCase();
  const partner = String(f['Partner'] || '').trim();
  if (cls.includes('non-bpc') || cls.includes('non bpc')) return 'NON_BPC';
  if (cls.includes('bpc') || mfg.includes('bpc') || mfg.includes('bounce')) return 'BPC';
  if (mfg && !/unspecified|unknown|none/.test(mfg)) return 'NON_BPC';
  if (partner) return 'PARTNER_UNSPECIFIED';
  return 'UNSPECIFIED';
}

function normalizeSiteYearString(rawVal) {
  const s = String(rawVal ?? '').replace(/\.0+$/, '').trim();
  if (!s) return 'Unspecified';
  const exact4 = s.match(/\b(20\d{2})\b/);
  if (exact4) return exact4[1];
  // Auto-heal 5-digit double-digit typos in Airtable (e.g., 20226 -> 2026)
  const typo5 = s.match(/^20(\d)\1(\d)$/);
  if (typo5) return ('20' + typo5[1] + typo5[2]);
  if (/^20\d{3}$/.test(s)) return ('20' + s.slice(-2));
  return 'Unspecified';
}

function classifyDepositTier(rawDeposit) {
  const s = String(rawDeposit || '').trim().toLowerCase();
  if (!s) return 'Unspecified';
  if (s.includes('paid in full') || s === 'paid') return 'Paid in Full';
  if (s.includes('50%') || s.includes('deposit received') || s.includes('40%')) return '50% Deposit Received';
  if (s.includes('pending')) return 'Pending Deposit';
  return String(rawDeposit).trim();
}

function buildDeterministicSiteRollup(customerCourts = []) {
  const byYear = {};
  const byManufacturer = {};
  const byDepositStatus = {};
  const byWorkflowMode = {};
  const perimeterLightingCourts = [];
  let grandTotalCourts = 0;
  let grandBpcCourts = 0;
  let grandNonBpcCourts = 0;
  let grandUnspecifiedBrandCourts = 0;

  for (const s of customerCourts) {
    const f = s?.fields || {};
    const disp = getSiteDisplayName(s);
    const venue = deriveVenueGroupName(s);
    const rawTotal = Number(f['Total Courts']);
    const courtCount = Number.isFinite(rawTotal) && rawTotal >= 1 ? Math.round(rawTotal) : 1;
    const yearKey = normalizeSiteYearString(f['Year Installed'] || f['Est. Install Year']);
    const brand = classifySiteBrand(s);
    const mfgLabel = String(f['Manufacturer'] || (brand === 'BPC' ? 'BPC' : 'Unspecified')).trim() || 'Unspecified';
    const depositTier = classifyDepositTier(f['Deposit Status']);
    const workflowMode = String(f['Workflow Mode'] || 'UNSPECIFIED').trim().toUpperCase();
    const siteStatus = String(f['Site Status'] || 'UNSPECIFIED').trim().toUpperCase();
    const clientName = String(f['Client Name'] || f['Partner'] || '').trim() || null;
    const lightingMode = getSiteLightingMode(s);

    if (lightingMode === 'perimeter') {
      perimeterLightingCourts.push({
        name: disp,
        venue,
        year: yearKey,
        count: courtCount,
        clientName,
        workflowMode,
        depositStatus: depositTier
      });
    }

    byManufacturer[mfgLabel] = (byManufacturer[mfgLabel] || 0) + courtCount;
    byDepositStatus[depositTier] = (byDepositStatus[depositTier] || 0) + courtCount;
    byWorkflowMode[workflowMode] = (byWorkflowMode[workflowMode] || 0) + courtCount;

    if (!byYear[yearKey]) {
      byYear[yearKey] = {
        year: yearKey,
        totalCourts: 0,
        siteRecords: 0,
        bpcCourts: 0,
        nonBpcCourts: 0,
        unspecifiedBrandCourts: 0,
        byManufacturer: {},
        byDepositStatus: {},
        byWorkflowMode: {},
        venues: {}
      };
    }

    const bucket = byYear[yearKey];
    bucket.totalCourts += courtCount;
    bucket.siteRecords += 1;
    bucket.byManufacturer[mfgLabel] = (bucket.byManufacturer[mfgLabel] || 0) + courtCount;
    bucket.byDepositStatus[depositTier] = (bucket.byDepositStatus[depositTier] || 0) + courtCount;
    bucket.byWorkflowMode[workflowMode] = (bucket.byWorkflowMode[workflowMode] || 0) + courtCount;

    if (brand === 'BPC') {
      bucket.bpcCourts += courtCount;
      grandBpcCourts += courtCount;
    } else if (brand === 'NON_BPC' || brand === 'PARTNER_UNSPECIFIED') {
      bucket.nonBpcCourts += courtCount;
      grandNonBpcCourts += courtCount;
    } else {
      bucket.unspecifiedBrandCourts += courtCount;
      grandUnspecifiedBrandCourts += courtCount;
    }

    if (!bucket.venues[venue]) {
      bucket.venues[venue] = {
        venue,
        totalCourts: 0,
        bpcCourts: 0,
        nonBpcCourts: 0,
        courts: []
      };
    }
    const vEntry = bucket.venues[venue];
    vEntry.totalCourts += courtCount;
    if (brand === 'BPC') vEntry.bpcCourts += courtCount;
    else if (brand === 'NON_BPC' || brand === 'PARTNER_UNSPECIFIED') vEntry.nonBpcCourts += courtCount;
    vEntry.courts.push({
      name: disp,
      count: courtCount,
      brand,
      manufacturer: mfgLabel,
      depositStatus: depositTier,
      workflowMode,
      siteStatus,
      clientName,
      lights: f['Lights'] || 'Unspecified'
    });
    grandTotalCourts += courtCount;
  }

  return {
    grandTotalCourts,
    grandBpcCourts,
    grandNonBpcCourts,
    grandUnspecifiedBrandCourts,
    byManufacturer,
    byDepositStatus,
    byWorkflowMode,
    perimeterLightingCourts,
    byYear
  };
}

function tryBuildDeterministicInstallCountCard(queryText, customerCourts = []) {
  const q = String(queryText || '').trim();
  const lower = q.toLowerCase();

  if (/\b(a[-\s]?frame|crate|ticket|worker|contact|ar\b|invoice|overdue|turf\s+color|steel\s+color|foundation)\b/i.test(lower)) {
    return null;
  }

  const rollup = buildDeterministicSiteRollup(customerCourts);
  const requestedYears = [...new Set([...q.matchAll(/\b(20\d{2})\b/g)].map(m => m[1]))].sort();

  const asksPerimeter = /\bperimeter\s+(?:led\s+)?(?:lighting|lights?)\b/i.test(lower);
  if (asksPerimeter) {
    const matches = requestedYears.length > 0
      ? rollup.perimeterLightingCourts.filter(c => requestedYears.includes(c.year))
      : rollup.perimeterLightingCourts;
    const totalCount = matches.reduce((s, c) => s + c.count, 0);

    if (matches.length === 0) {
      return (
        '💡 *TITAN OS | PERIMETER LIGHTING COURTS*\n' +
        '──────────────────────────────\n' +
        '0 courts currently have `Lights` set to *Perimeter Lighting*' +
        (requestedYears.length > 0 ? (' for ' + requestedYears.join(', ')) : '') +
        ' in Airtable.'
      );
    }

    const lines = matches.map(c => {
      const meta = [c.clientName, c.year !== 'Unspecified' ? c.year : null, c.depositStatus !== 'Unspecified' ? c.depositStatus : null]
        .filter(Boolean)
        .join(' | ');
      return ('• *' + c.name + '*' + (c.count > 1 ? (' (' + c.count + ' courts)') : '') + (meta ? (' — _' + meta + '_') : ''));
    }).join('\n');

    return (
      '💡 *TITAN OS | PERIMETER LIGHTING COURTS (' + totalCount + ')*\n' +
      '──────────────────────────────\n' +
      lines
    ).slice(0, 4000);
  }

  const mentionsBounceOrBpc = /\b(bpc|bounce\s+pad(?:el|dle))\b/i.test(lower);
  const mentionsNonBpc = /\b(non[-\s]?(?:bpc|bounce(?:\s+pad(?:el|dle))?)|third[-\s]?party|3rd[-\s]?party|other\s+manufacturers?)\b/i.test(lower);
  const asksVersusOrManufacturer =
    (mentionsBounceOrBpc && mentionsNonBpc) ||
    (/\b(versus|vs\.?|by\s+manufacturer|manufacturer\s+breakdown)\b/i.test(lower) && /\bcourts?\b/i.test(lower));

  if (asksVersusOrManufacturer) {
    const targetYears = requestedYears.length > 0 ? requestedYears : Object.keys(rollup.byYear).sort();
    let bpcCount = 0;
    let nonBpcCount = 0;
    let unsetCount = 0;
    const mfgTotals = {};

    for (const yr of targetYears) {
      const b = rollup.byYear[yr];
      if (!b) continue;
      bpcCount += b.bpcCourts;
      nonBpcCount += b.nonBpcCourts;
      unsetCount += b.unspecifiedBrandCourts;
      for (const [m, cnt] of Object.entries(b.byManufacturer)) {
        mfgTotals[m] = (mfgTotals[m] || 0) + cnt;
      }
    }

    const grand = bpcCount + nonBpcCount + unsetCount;
    const mfgLines = Object.entries(mfgTotals)
      .sort((a, b) => b[1] - a[1])
      .map(([m, cnt]) => ('• *' + m + ':* ' + cnt + ' court' + (cnt === 1 ? '' : 's')))
      .join('\n');

    const scopeHdr = requestedYears.length > 0 ? (' (' + requestedYears.join(', ') + ')') : ' (ALL YEARS)';
    return (
      '📊 *TITAN OS | BOUNCE PADEL vs. NON-BPC' + scopeHdr + '*\n' +
      '──────────────────────────────\n' +
      ('🏆 *Total Fleet:* *' + grand + ' Courts*\n') +
      ('• *Bounce Padel (BPC):* *' + bpcCount + '*\n') +
      ('• *Non-Bounce Padel (3rd-Party):* *' + nonBpcCount + '*' + (unsetCount > 0 ? ('\n• *Unspecified:* ' + unsetCount) : '') + '\n\n') +
      '*Manufacturer Breakdown:*\n' +
      (mfgLines || '• _No manufacturer records_')
    ).slice(0, 4000);
  }

  const asksDepositOrPipeline = /\b(deposit|deposits|50%|paid\s+in\s+full|pending\s+deposit|pipeline)\b/i.test(lower);
  const asksInstallCount =
    /\b(how\s+many|count|total|number\s+of|what\s+is\s+our\s+court\s+count|which\s+courts|what\s+courts)\b/i.test(lower) &&
    /\b(court|courts|install|installed|installations?|built|build|pipeline|deposit)\b/i.test(lower);

  if (!asksInstallCount && !asksDepositOrPipeline) return null;

  if (asksDepositOrPipeline && requestedYears.length > 0) {
    const sections = [];
    for (const yr of requestedYears) {
      const bucket = rollup.byYear[yr];
      if (!bucket) {
        sections.push('📅 *' + yr + ':* 0 courts logged in `Year Installed`.');
        continue;
      }

      const allYrCourts = Object.values(bucket.venues).flatMap(v => v.courts);
      const tierOrder = ['Paid in Full', '50% Deposit Received', 'Pending Deposit', 'Unspecified'];
      const tierBlocks = [];

      for (const tier of tierOrder) {
        const tierCourts = allYrCourts.filter(c => c.depositStatus === tier);
        if (tierCourts.length === 0) continue;
        const tierCount = tierCourts.reduce((s, c) => s + c.count, 0);
        const lines = tierCourts.map(c => {
          const clientTag = c.clientName ? (' — ' + c.clientName) : '';
          const modeTag = c.workflowMode ? (' _(' + c.workflowMode + ')_') : '';
          return ('  • *' + c.name + '*' + (c.count > 1 ? (' [' + c.count + ']') : '') + clientTag + modeTag);
        }).join('\n');
        tierBlocks.push('*' + tier + ' (' + tierCount + '):*\n' + lines);
      }

      sections.push(
        '📅 *' + yr + ' PIPELINE — ' + bucket.totalCourts + ' Court' + (bucket.totalCourts === 1 ? '' : 's') + '* ' +
        '_(BPC: ' + bucket.bpcCourts + ', Non-BPC: ' + bucket.nonBpcCourts + ')_\n\n' +
        tierBlocks.join('\n\n')
      );
    }

    return (
      '📊 *TITAN OS | COURT PIPELINE & DEPOSIT STATUS*\n' +
      '──────────────────────────────\n' +
      sections.join('\n──────────────────────────────\n')
    ).slice(0, 4000);
  }

  if (asksDepositOrPipeline && requestedYears.length === 0) {
    return null;
  }

  const bpcOnly = mentionsBounceOrBpc && !mentionsNonBpc;
  const nonBpcOnly = mentionsNonBpc && !mentionsBounceOrBpc;

  let targetYears = requestedYears;
  if (targetYears.length === 0) {
    if (nonBpcOnly || bpcOnly || /\b(all[-\s]?time|ever|overall|in\s+total)\b/i.test(lower)) {
      targetYears = Object.keys(rollup.byYear).sort();
    } else {
      return null;
    }
  }

  const sections = [];
  let combinedTotal = 0;
  let combinedBpc = 0;

  for (const yr of targetYears) {
    const bucket = rollup.byYear[yr];
    if (!bucket) {
      sections.push('📅 *' + yr + ':* 0 courts logged in `Year Installed`.');
      continue;
    }

    const venueList = Object.values(bucket.venues)
      .map(v => {
        const filteredCourts = v.courts.filter(c => {
          if (bpcOnly) return c.brand === 'BPC';
          if (nonBpcOnly) return c.brand === 'NON_BPC' || c.brand === 'PARTNER_UNSPECIFIED';
          return true;
        });
        const count = filteredCourts.reduce((sum, c) => sum + c.count, 0);
        return { venue: v.venue, count, courts: filteredCourts };
      })
      .filter(v => v.count > 0)
      .sort((a, b) => b.count - a.count || a.venue.localeCompare(b.venue));

    const yrTotal = venueList.reduce((sum, v) => sum + v.count, 0);
    combinedTotal += yrTotal;
    combinedBpc += bucket.bpcCourts;

    const brandSummary = (!bpcOnly && !nonBpcOnly && (bucket.bpcCourts > 0 || bucket.nonBpcCourts > 0))
      ? (' _(BPC: ' + bucket.bpcCourts + (bucket.nonBpcCourts > 0 ? (', Non-BPC: ' + bucket.nonBpcCourts) : '') + (bucket.unspecifiedBrandCourts > 0 ? (', Unset: ' + bucket.unspecifiedBrandCourts) : '') + ')_')
      : '';

    const depParts = Object.entries(bucket.byDepositStatus)
      .filter(([k, cnt]) => k !== 'Unspecified' && cnt > 0)
      .map(([k, cnt]) => (k + ': ' + cnt));
    const depLine = depParts.length > 0 ? ('\n💰 _Deposits: ' + depParts.join(' | ') + '_') : '';

    const venueLines = venueList.map(v => {
      if (v.count > 1) {
        return ('• *' + v.venue + ':* ' + v.count + ' courts');
      }
      return ('• *' + v.venue + ':* 1 court');
    }).join('\n');

    sections.push(
      '📅 *' + yr + ' — ' + yrTotal + ' Court' + (yrTotal === 1 ? '' : 's') + '*' + brandSummary + depLine +
      (venueLines ? ('\n' + venueLines) : '')
    );
  }

  const scopeLabel = bpcOnly ? 'BPC COURTS INSTALLED' : (nonBpcOnly ? 'THIRD-PARTY / NON-BPC COURTS' : 'COURTS INSTALLED');
  const headerTotal = targetYears.length > 1
    ? ('🏆 *Combined (' + targetYears.join(', ') + '):* *' + combinedTotal + ' Courts*' + (!bpcOnly && !nonBpcOnly ? (' _(BPC: ' + combinedBpc + ')_') : '') + '\n──────────────────────────────\n')
    : '';

  return (
    '📊 *TITAN OS | ' + scopeLabel + '*\n' +
    '──────────────────────────────\n' +
    headerTotal +
    sections.join('\n\n')
  ).slice(0, 4000);
}

function detectQboExecutiveQueryIntent(rawText = '') {
  const s = String(rawText || '').trim().toLowerCase();
  if (!s || s.startsWith('/')) return false;
  if (/\b(create|make|build|draft|generate|convert|send|email|amend|add\s+hst)\b/i.test(s)) return false;

  const explicitQbo = /\b(quickbooks|qbo)\b/i.test(s);
  const financialAnalytics =
    /\b(p\s*&\s*l|profit\s+and\s+loss|net\s+income|open\s+estimates?|pending\s+estimates?|accounts?\s+payable|\bap\b|who\s+do\s+we\s+owe|bills?\s+we\s+owe|vendor\s+spend|how\s+much\s+have\s+we\s+(?:invoiced|collected|billed|paid)|cash\s+collected|revenue\s+(?:mtd|qtd|ytd|this\s+month|this\s+year))\b/i.test(s);

  return explicitQbo || financialAnalytics;
}

async function executeLedgerQuery(config, queryText, dispatchTarget) {
  if (/\b(a[-\s]?frames?|steel\s+crates?|forgotten\s+crates?|where\s+are\s+(?:my|the|our)\s+crates?)\b/i.test(String(queryText || '')) && whatsapp.buildReturnablesTrackerCard) {
    const freshSites = await getCachedSites(true);
    const card = whatsapp.buildReturnablesTrackerCard(freshSites);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, card);
  }

  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⏳ Querying Airtable ledgers...');
  try {
    let [sites, workers, contacts, openAssignments, equipment] = await Promise.all([
      getCachedSites(),
      getCachedWorkers(),
      getCachedContacts(),
      getCachedOpenAssignments(),
      inventory && typeof inventory.refreshEquipmentCache === 'function'
        ? inventory.refreshEquipmentCache(config, false).catch(() => [])
        : Promise.resolve([])
    ]);

    if (!sites || sites.length === 0) {
      sites = await getCachedSites(true);
    }

    if (!sites || sites.length === 0) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '⚠️ Airtable connection returned 0 sites (check `AIRTABLE_API_KEY` authorization in Render).'
      );
    }

    const customerCourts = sites.filter(
      s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
    );
    console.log('[Ledger Query] Analyzing ' + (customerCourts.length) + ' Customer Courts, ' + (openAssignments.length) + ' Open Assignments, ' + (workers.length) + ' Workers, ' + (contacts.length) + ' Contacts, ' + ((equipment || []).length) + ' Equipment Assets');

    const deterministicCard = tryBuildDeterministicInstallCountCard(queryText, customerCourts);
    if (deterministicCard) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, deterministicCard);
    }

    const lookupMaps = buildRecordLookupMaps(sites, workers, contacts);
    const deterministicRollup = buildDeterministicSiteRollup(customerCourts);
    const fullSites = customerCourts.map(s => {
      const enriched = enrichRecordFields(s, lookupMaps);
      delete enriched.record_id;
      enriched['Venue Group'] = deriveVenueGroupName(s);
      enriched['Brand Classification'] = classifySiteBrand(s);
      enriched['Normalized Year'] = normalizeSiteYearString(s.fields?.['Year Installed']);
      return enriched;
    });
    const fullAssignments = openAssignments.map(a => {
      const enriched = enrichRecordFields(a, lookupMaps);
      delete enriched.record_id;
      if (typeof enriched['Notes'] === 'string' && enriched['Notes'].length > 300) {
        enriched['Notes'] = enriched['Notes'].slice(0, 300);
      }
      return enriched;
    });
    const fullWorkers = workers.map(w => {
      const enriched = enrichRecordFields(w, lookupMaps);
      delete enriched.record_id;
      return enriched;
    });
    const fullContacts = contacts.slice(0, 150).map(c => {
      const enriched = enrichRecordFields(c, lookupMaps);
      delete enriched.record_id;
      return enriched;
    });
    const fullEquipment = (Array.isArray(equipment) ? equipment : []).map(eq => {
      const enriched = enrichRecordFields(eq, lookupMaps);
      delete enriched.record_id;
      return enriched;
    });

    const systemPrompt = (
      'You are Titan OS, the enterprise data analyst for Bounce Padel.\n' +
      'Current Date: ' + (new Date().toISOString().split('T')[0]) + '\n' +
      'The user asked: "' + (queryText) + '"\n\n' +
      'Calculate the exact answer strictly from the pre-computed deterministic rollup and live Airtable JSON tables provided below.\n' +
      'Rules:\n' +
      '1. ALWAYS trust the PRE-COMPUTED DETERMINISTIC YEAR, DEPOSIT, WORKFLOW & MANUFACTURER ROLLUP for court counts, multi-year totals, multi-court venue groupings, Deposit Status tiers ("Paid in Full", "50% Deposit Received", "Pending Deposit"), Perimeter Lighting courts, and Bounce Padel (BPC) vs Non-BPC splits. Never miscount.\n' +
      '2. Inspect all fields on every record when needed (including \'Deposit Status\', \'Year Installed\' / \'Normalized Year\', \'Total Courts\', \'Site Status\', \'Workflow Mode\', \'Slab Pour Date\', \'Current Gate\', \'Manufacturer\', \'Model Type\', \'Steel Color\', \'Turf Color\', \'Turf Supplier\', \'Lights\', \'A-Frames On Site\', \'Steel Crates On Site\', \'A-Frames Retrieved\', \'Site location\', \'Client Name\', \'Partner\', Equipment \'Asset Name\' & \'Current Location\', Contact \'Full Name\' / \'Email\' / \'Phone number\', and Worker \'Role\', \'Pay Tier\', \'Flat Court Rate\', \'Turf Rate\', \'Hourly Rate\', \'QBO Vendor Name\').\n' +
      '3. NEVER output raw Airtable record IDs (like rec...) in your response.\n' +
      '4. Format concisely for WhatsApp with *bold* highlights and bullet points (no markdown tables).\n\n' +
      'PRE-COMPUTED DETERMINISTIC ROLLUP:\n' +
      (JSON.stringify(deterministicRollup)) + '\n\n' +
      'AIRTABLE CUSTOMER SITES (' + (fullSites.length) + ' records):\n' +
      (JSON.stringify(fullSites)) + '\n\n' +
      'SERIALIZED EQUIPMENT & TRAILERS (' + (fullEquipment.length) + ' records):\n' +
      (JSON.stringify(fullEquipment)) + '\n\n' +
      'OPEN DAILY ASSIGNMENTS / TICKETS (' + (fullAssignments.length) + ' records):\n' +
      (JSON.stringify(fullAssignments)) + '\n\n' +
      'WORKERS (' + (fullWorkers.length) + ' records):\n' +
      (JSON.stringify(fullWorkers)) + '\n\n' +
      'CONTACTS (' + (fullContacts.length) + ' records):\n' +
      (JSON.stringify(fullContacts))
    );

    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts: [{ text: systemPrompt }] }],
      generationConfig: { temperature: 0.0 }
    }, false);

    if (res && res.ok) {
      const data = await res.json();
      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (answer) {
        return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('📊 *TITAN OS | LEDGER ANALYTICS*\n──────────────────────────────\n' + (replaceGateNumbersWithNames(answer.trim(), 'en'))));
      }
    }
    throw new Error('Gemini returned an empty query result.');
  } catch (err) {
    console.error('[Ledger Query Error]', err.message);
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Failed to execute ledger query: ' + (err.message)));
  }
}
// === END OF CHUNK 5 OF 12 ===
// === START OF CHUNK 6 OF 12 ===
// ====================================================================
// 3-BONUS. MORNING BONUS, OPEN-METEO WEATHER TRIPWIRES & VIRTUAL READINESS
// ====================================================================

async function fetchDadJoke() {
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 2000);
    const res = await fetch('https://icanhazdadjoke.com/', { headers: { 'Accept': 'application/json' }, signal: controller.signal });
    clearTimeout(id);
    if (res.ok) {
      const data = await res.json();
      return ('\n\n🎁 *Morning Bonus:* ' + (data.joke));
    }
  } catch (e) {}
  return '\n\n🎁 *Morning Bonus:* Keep up the great work!';
}

const morningBonusCycleByPhone = new Map();

const TITAN_ROLE_TIPS = {
  SUPERVISOR: [
    '💡 *Did You Know Titan?* Final site cleanliness is tracked independently—if tools or debris are present, structural progress is still credited while cleanup is flagged.',
    '💡 *Did You Know Titan?* You can check into a court remotely by saying *"Check me into [Court Name]"*, pull up `/installkit` for kit sign-off, or ping crew directly with `@FirstName`.'
  ],
  FIELD: [
    '💡 *Did You Know Titan?* Drop a location pin and send multiple court photos or videos together—Titan groups burst uploads into a single pass and hears spoken voice inside videos.',
    '💡 *Did You Know Titan?* Snap a photo of any store receipt and send it in chat to stage it automatically for weekly payroll review.'
  ],
  FINANCE: [
    '💡 *Did You Know Titan?* Spoken or typed rent notes (e.g., *"$800 rent e-transfer for January"* or cash confirmation) record straight into QuickBooks with a PDF voucher.'
  ],
  DEFAULT: [
    '💡 *Did You Know Titan?* Everything in Titan OS works right inside WhatsApp via voice notes, videos, photos, pins, and plain text—if you can text it, you can voice it.'
  ]
};

async function selectAlternatingMorningBonus(callerIdentity, speakerPhone) {
  const cleanKey = String(speakerPhone || 'default').replace(/\D/g, '') || 'default';
  const prevState = morningBonusCycleByPhone.get(cleanKey) || { count: 0, lastMode: 'TIP' };
  const nextCount = prevState.count + 1;

  if (prevState.lastMode === 'TIP') {
    morningBonusCycleByPhone.set(cleanKey, { count: nextCount, lastMode: 'JOKE' });
    return await fetchDadJoke();
  }

  const roles = Array.isArray(callerIdentity?.roles) ? callerIdentity.roles.map(r => String(r).toUpperCase()) : [];
  let pool = TITAN_ROLE_TIPS.DEFAULT;
  if (roles.some(r => r.includes('SUPERVISOR') || r.includes('LEAD') || r.includes('INOC'))) {
    pool = TITAN_ROLE_TIPS.SUPERVISOR;
  } else if (roles.some(r => r.includes('PAYROLL') || r.includes('BOOKKEEP') || r.includes('FINANCE') || r.includes('EXEC'))) {
    pool = TITAN_ROLE_TIPS.FINANCE;
  } else if (roles.some(r => r.includes('INSTALL') || r.includes('FIELD') || r.includes('CREW'))) {
    pool = TITAN_ROLE_TIPS.FIELD;
  }

  const tip = pool[nextCount % pool.length];
  morningBonusCycleByPhone.set(cleanKey, { count: nextCount, lastMode: 'TIP' });
  return '\n\n' + tip;
}

async function evaluateWeatherTripwires(lat, lon, siteRecord = null) {
  if (siteRecord && whatsapp && typeof whatsapp.isIndoorSite === 'function' && whatsapp.isIndoorSite(siteRecord)) {
    return { safe: true, telemetry: null, warnings: [], indoorBypass: true, fallbackUsed: false };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);
  try {
    const meteoUrl = ('https://api.open-meteo.com/v1/forecast?latitude=' + (lat) + '&longitude=' + (lon) + '&current=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m');
    const response = await fetch(meteoUrl, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) throw new Error('Open-Meteo HTTP ' + (response.status));
    const data = await response.json();
    const current = data.current || {};
    const issues = [];
    const gusts = Number(current.wind_gusts_10m || 0);
    const temp = Number(current.temperature_2m ?? 15);
    const dew = Number(current.dew_point_2m ?? 5);
    const humidity = Number(current.relative_humidity_2m || 0);
    const precip = Number(current.precipitation || 0);
    const wCode = Number(current.weather_code || 0);
    const dewPointDelta = temp - dew;

    if (wCode >= 95 && wCode <= 99) {
      issues.push('⛈️ SEVERE WEATHER / LIGHTNING: Evacuate court frame immediately.');
    }
    if (gusts > 60) {
      issues.push('🌪️ EXTREME WIND HAZARD (' + (gusts) + ' km/h): Secure all loose materials. Frame and glass hazard.');
    } else if (gusts > 37) {
      issues.push('⛔ WIND HOLD (' + (gusts) + ' km/h): Suction cup glass installation prohibited.');
    }
    if (temp < 10) {
      issues.push('❄️ TURF GLUE CURE HOLD (' + (temp) + '°C): Polyurethane adhesive failure risk. Do not glue turf seams.');
    }
    if (humidity > 85 || dewPointDelta <= 2.5) {
      issues.push('💧 CONDENSATION HOLD: Dew delta is ' + (dewPointDelta.toFixed(1)) + '°C (Humidity: ' + (humidity) + '%). Substrate moisture will ruin adhesive bond.');
    }
    if (precip > 0 || (wCode >= 51 && wCode <= 67) || (wCode >= 80 && wCode <= 82) || (wCode >= 95 && wCode <= 99)) {
      issues.push('🌧️ RAIN / SAND INFILL HOLD: Active precipitation detected. Hold outdoor gluing, glass, and silica sand infill.');
    }
    return { safe: issues.length === 0, telemetry: current, warnings: issues, indoorBypass: false, fallbackUsed: false };
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn('[Weather Fallback] [' + (new Date().toISOString()) + '] Open-Meteo unavailable (' + (error.message) + '); surfacing WEATHER_TELEMETRY_FALLBACK.');
    return {
      safe: true,
      telemetry: null,
      warnings: ['⚠️ *WEATHER_TELEMETRY_FALLBACK:* Open-Meteo offline. Verify wind, temp, and moisture visually before adhesive/glass work.'],
      indoorBypass: false,
      fallbackUsed: true
    };
  }
}

CONFIG.evaluateWeatherTripwires = evaluateWeatherTripwires;

async function evaluateVirtualSiteReadiness(config, siteNameStr, dispatchTarget) {
  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⏳ Computing virtual readiness matrix for ' + (siteNameStr) + '...'));
  if (metrics && metrics.incrementMetric) metrics.incrementMetric('readiness_checks');

  let [allSites, workers, contacts] = await Promise.all([
    getCachedSites(),
    getCachedWorkers(),
    getCachedContacts()
  ]);
  if (!allSites || allSites.length === 0) {
    allSites = await getCachedSites(true);
  }
  const lookupMaps = buildRecordLookupMaps(allSites, workers, contacts);
  const site = findMatchingSite(allSites, siteNameStr, null, lookupMaps);

  if (!site) return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Could not locate site matching "' + (siteNameStr) + '".'));

  const siteId = site.id;
  const siteName = getSiteDisplayName(site);

  let coords = null;
  try {
    coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, site, airtableWriteWithAutoDrop);
  } catch (e) {}

  const openAssignments = await getCachedOpenAssignments();
  const siteAssignments = openAssignments.filter(a => {
    const sIds = a.fields['Sites'] || a.fields['Site'] || [];
    return Array.isArray(sIds) && sIds.includes(siteId);
  });
  const hasCrew = siteAssignments.some(a => a.fields['Worker'] && a.fields['Worker'].length > 0) ||
                  Boolean(site.fields['Assigned Crew']) ||
                  Boolean(site.fields['Assigned Workers']?.length);
  const crewStatus = hasCrew ? '✅ Crew Assigned' : '❌ No Crew Assigned';
  let confidenceScore = 100;

  let weatherStatus = '❓ Unknown Weather';
  if (whatsapp && typeof whatsapp.isIndoorSite === 'function' && whatsapp.isIndoorSite(site)) {
    weatherStatus = '✅ Indoor Controlled Climate';
  } else if (coords && coords.lat && coords.lon) {
    const weather = await evaluateWeatherTripwires(coords.lat, coords.lon, site);
    if (weather.fallbackUsed) {
      weatherStatus = '⚠️ Weather Telemetry Offline (Visual Check Required)';
      confidenceScore -= 10;
    } else {
      weatherStatus = weather.safe ? '✅ Weather Clear' : '❌ Active Weather Holds';
      if (!weather.safe) confidenceScore -= 20;
    }
  } else {
    confidenceScore -= 10;
  }

  let financeStatus = '❓ Deposit Pending';
  try {
    const depositField = String(site.fields['Deposit Status'] || '');
    if (/50%|40%|paid/i.test(depositField)) {
      financeStatus = ('✅ ' + (depositField));
    } else {
      const qboCustomer = await finance.findOrCreateQboCustomer(config, siteName);
      if (qboCustomer) {
        const arQuery = ('select * from Invoice where CustomerRef.value = \'' + (qboCustomer.value) + '\' and Balance > \'0\' MAXRESULTS 1');
        const arRes = await finance.qboApiRequest(config, arQuery);
        if (arRes && arRes.QueryResponse && arRes.QueryResponse.Invoice && arRes.QueryResponse.Invoice.length > 0) {
          financeStatus = '❌ Open Balance Pending';
          confidenceScore -= 15;
        } else {
          financeStatus = '✅ Deposit/Account Cleared';
        }
      }
    }
  } catch (e) { confidenceScore -= 10; }

  let inventoryStatus = '✅ Core Materials Ready';
  if (inventory && inventory.refreshInventoryCache) {
    const stock = await inventory.refreshInventoryCache(config);
    const isOutdoorBpc = String(site.fields['Manufacturer'] || 'BPC').toLowerCase().includes('bpc') &&
                         String(site.fields['Model Type'] || '').toLowerCase().includes('outdoor');
    const lightingMode = getSiteLightingMode(site);
    const criticalItems = ['Glass', 'Steel', 'Turf', 'Neoprene'];
    if (lightingMode === 'perimeter') criticalItems.push('Perimeter');
    const missing = [];
    for (const crit of criticalItems) {
      const match = stock.find(i => (i.fields['Item Name'] || '').toLowerCase().includes(crit.toLowerCase()));
      if (match) {
        const qty = Number(match.fields['Quantity on hand'] || match.fields['Quantity'] || 0);
        if (qty <= 0) missing.push(crit);
      } else {
        missing.push(crit);
      }
    }
    if (missing.length > 0) {
      inventoryStatus = ('❌ Missing: ' + (missing.join(', ')));
      confidenceScore -= 30;
    } else if (isOutdoorBpc) {
      inventoryStatus = '✅ Core Materials Ready (Outdoor BPC — Galvanized Rule Active)';
    }
  }

  const isReady = hasCrew && (weatherStatus.includes('✅')) && (financeStatus.includes('✅')) && (inventoryStatus.includes('✅'));
  const overall = isReady ? '✅ *READY TO MOBILIZE*' : '❌ *NOT READY*';

  const card = '📊 *TITAN OS | VIRTUAL SITE READINESS*\n' +
               '──────────────────────────────\n' +
               ('📍 *Site:* ' + (siteName) + '\n') +
               '──────────────────────────────\n' +
               ('👥 ' + (crewStatus) + '\n') +
               ('🌤️ ' + (weatherStatus) + '\n') +
               ('💰 ' + (financeStatus) + '\n') +
               ('📦 ' + (inventoryStatus) + '\n') +
               '──────────────────────────────\n' +
               ('*OVERALL:* ' + (overall) + '\n') +
               ('*Confidence:* ' + (confidenceScore) + '%');

  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, card);
}

// ====================================================================
// 3A. ROLE-PILL BROADCAST & CLAIM ENGINE
// ====================================================================

const CH5_ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}' + RX_END);

function workerHasAnyRolePill(workerRecord, allowedSubstrings = []) {
  if (!workerRecord || !workerRecord.fields) return false;
  if (workerRecord.fields['Active'] === false) return false;

  const rawRoles = workerRecord.fields['Role'];
  const roles = Array.isArray(rawRoles)
    ? rawRoles.map(r => String(r || '').trim().toLowerCase())
    : String(rawRoles || '').split(',').map(r => r.trim().toLowerCase());

  const targets = (Array.isArray(allowedSubstrings) ? allowedSubstrings : [allowedSubstrings])
    .map(s => String(s || '').trim().toLowerCase())
    .filter(Boolean);

  return roles.some(r => targets.some(t => r.includes(t)));
}

/**
 * Window-aware internal team dispatch helper:
 * - If recipient's 24h window is OPEN -> sends rich interactive buttons or free-form message.
 * - If recipient is COLD (>24h silent) -> dispatches via live APPROVED WABA template.
 */
async function sendInternalOpsMessageWindowAware(config, recipientPhone, opts = {}) {
  const cfg = config || CONFIG;
  const cleanPhone = String(recipientPhone || '').replace(/\D/g, '');
  if (!cleanPhone) return { ok: false };

  const {
    text = '',
    buttons = null,
    alertTitle = 'Bounce Padel Operations',
    alertDetails = '',
    requestedBy = 'Titan OS'
  } = opts;

  let windowOpen = true;
  const check24hFn = whatsapp?.isWithin24hWindow || whatsapp?.isWithin24HourWindow;
  if (typeof check24hFn === 'function') {
    try {
      windowOpen = Boolean(check24hFn(cleanPhone));
    } catch (e) {
      windowOpen = true;
    }
  }

  if (!windowOpen && typeof cfg.dispatchColdOpsAlertTemplate === 'function') {
    const coldRes = await cfg.dispatchColdOpsAlertTemplate(cfg, cleanPhone, {
      alertOrSite: alertTitle,
      details: alertDetails || text,
      requestedBy
    }).catch(err => ({ ok: false, reason: err.message }));

    if (coldRes && coldRes.ok) {
      return coldRes;
    }
  }

  if (Array.isArray(buttons) && buttons.length > 0 && whatsapp && typeof whatsapp.sendWhatsAppButtons === 'function') {
    return await whatsapp.sendWhatsAppButtons(cfg, cleanPhone, text, buttons);
  }
  return await whatsapp.sendWhatsAppMessage(cfg, cleanPhone, text);
}

CONFIG.sendInternalOpsMessageWindowAware = sendInternalOpsMessageWindowAware;

async function notifyRolePillAdditive(config, allWorkers = [], roleSubstrings = [], messageText = '', excludePhones = [], opsMeta = {}) {
  try {
    if (!config || !messageText || !whatsapp || typeof whatsapp.sendWhatsAppMessage !== 'function') {
      return [];
    }

    const workersList = Array.isArray(allWorkers) && allWorkers.length > 0
      ? allWorkers
      : await getCachedWorkers(false);

    const botDigits = String(config?.meta?.botPhoneNumber || '12892217329').replace(/\D/g, '');
    const excludedSet = new Set(
      (Array.isArray(excludePhones) ? excludePhones : [excludePhones])
        .map(p => String(p || '').replace(/\D/g, ''))
        .filter(Boolean)
    );

    const notified = [];
    for (const w of workersList) {
      if (!workerHasAnyRolePill(w, roleSubstrings)) continue;

      let digits = String(
        w.fields?.['WhatsApp Number'] ||
        w.fields?.['Phone E164'] ||
        w.fields?.['Phone'] ||
        w.fields?.['Mobile'] ||
        ''
      ).replace(/\D/g, '');

      if (digits.length === 10) digits = '1' + digits;
      if (!digits || digits === botDigits || excludedSet.has(digits)) continue;

      excludedSet.add(digits);
      await sendInternalOpsMessageWindowAware(config, digits, {
        text: messageText,
        alertTitle: opsMeta.alertTitle || 'Payroll & Operations Queue',
        alertDetails: opsMeta.alertDetails || messageText,
        requestedBy: opsMeta.requestedBy || 'Titan OS'
      }).catch(err => {
        console.warn('[Role Pill Additive Notify] Failed for ' + digits + ':', err.message);
      });
      notified.push(w.fields?.['Full Name'] || ('+' + digits));
    }

    return notified;
  } catch (err) {
    console.warn('[Role Pill Additive Notify Error]:', err.message);
    return [];
  }
}

function pruneExpiredBroadcastTrackers() {
  const now = Date.now();
  for (const [id, entry] of activeAssignmentBroadcasts.entries()) {
    if (now - (entry.createdAtMs || 0) > BROADCAST_TRACKER_TTL_MS) {
      activeAssignmentBroadcasts.delete(id);
    }
  }
}

async function broadcastAssignableTicket(config, opts = {}) {
  try {
    pruneExpiredBroadcastTrackers();
    const {
      existingAssignmentId = null,
      assignmentType = 'Service',
      taskCategory = 'Maintenance',
      scheduledDate = new Date().toISOString().split('T')[0],
      priority = 'High',
      site = null,
      allWorkers = null,
      title = 'Actionable Ticket',
      summary = '',
      requesterLabel = 'Titan OS',
      clientPhone = null,
      clientName = null,
      photoUrl = null,
      excludePhone = null
    } = opts;

    const workersList = Array.isArray(allWorkers) && allWorkers.length > 0
      ? allWorkers
      : await getCachedWorkers();

    let assignmentId = existingAssignmentId;
    const siteName = site ? getSiteDisplayName(site) : 'Unbound / General';

    if (!assignmentId) {
      const payload = {
        'Assignment Type': assignmentType,
        'Task Category': taskCategory,
        'Date': scheduledDate,
        'Status': 'Open',
        'Priority': priority,
        'Notes': ('[' + String(assignmentType).toUpperCase() + ' BROADCAST] ' + title + ' | From: ' + requesterLabel + (summary ? ('\n' + summary) : '') + (photoUrl ? ('\nPhoto: ' + photoUrl) : ''))
      };
      if (site?.id) payload['Sites'] = [site.id];
      const created = await airtableWriteWithAutoDrop('Daily Assignments', payload);
      assignmentId = created?.record?.id || ('tmp_' + Date.now());
    }

    const isSales = String(assignmentType).toLowerCase() === 'sales' || String(taskCategory).toLowerCase() === 'sales';
    const botDigits = String(config?.meta?.botPhoneNumber || '12892217329').replace(/\D/g, '');
    const cleanExclude = excludePhone ? String(excludePhone).replace(/\D/g, '') : '';

    const targets = [];
    const notifiedNames = [];

    for (const w of workersList) {
      if (!w?.fields || w.fields['Active'] === false) continue;
      const rawRoles = w.fields['Role'];
      const roles = Array.isArray(rawRoles)
        ? rawRoles.map(r => String(r || '').trim().toLowerCase())
        : String(rawRoles || '').split(',').map(r => r.trim().toLowerCase());

      const matchesPill = isSales
        ? roles.some(r => r.includes('sales') || r.includes('executive'))
        : roles.some(r => r.includes('supervisor') || r.includes('inoc') || r.includes('executive'));
      if (!matchesPill) continue;

      let digits = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '').replace(/\D/g, '');
      if (digits.length === 10) digits = '1' + digits;
      if (!digits || digits === botDigits || (cleanExclude && digits === cleanExclude)) continue;
      if (!targets.includes(digits)) {
        targets.push(digits);
        notifiedNames.push(w.fields['Full Name'] || ('+' + digits));
      }
    }

    if (targets.length === 0 && config?.meta?.targetVerifiedPhone && config.meta.targetVerifiedPhone !== cleanExclude) {
      targets.push(config.meta.targetVerifiedPhone);
      notifiedNames.push('Executive HQ');
    }

    activeAssignmentBroadcasts.set(assignmentId, {
      assignmentId,
      assignmentType,
      taskCategory,
      siteName,
      title,
      summary,
      requesterLabel,
      clientPhone,
      clientName,
      targetPhones: targets,
      claimedByName: null,
      claimedByPhone: null,
      createdAtMs: Date.now()
    });

    const headerEmoji = isSales ? '💼' : '🛠️';
    const pillLabel = isSales ? 'SALES LEAD' : 'SUPERVISOR TICKET';
    const card =
      headerEmoji + ' *TITAN OS | ' + pillLabel + '*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      (site ? ('🏟️ *Court:* ' + siteName + '\n') : '') +
      ('📌 *Title:* ' + title + '\n') +
      ('👤 *From:* ' + requesterLabel + '\n') +
      (summary ? ('📝 *Details:* ' + String(summary).slice(0, 420) + '\n') : '') +
      (photoUrl ? ('📸 *Photo:* ' + photoUrl + '\n') : '') +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      'Tap below to claim ownership:';

    const buttons = [
      { id: ('CLAIM_ASSIGN_' + assignmentId), title: isSales ? 'Claim Lead' : 'Claim Ticket' },
      { id: ('DONE_ASSIGN_' + assignmentId), title: 'Mark Complete' }
    ];
    if (clientPhone) {
      buttons.push({ id: ('REPLY_CLIENT_' + clientPhone), title: 'Reply to Client' });
    }

    const templateTitle = (pillLabel + (site ? (' — ' + siteName) : ''));
    const templateDetails = (title + (summary ? (' | ' + String(summary).replace(/\s+/g, ' ').slice(0, 260)) : ''));

    for (const phone of targets) {
      if (clientPhone) {
        clientReplySessions.set(phone, {
          active: false,
          targetPhone: clientPhone,
          clientName: clientName || ('+' + clientPhone),
          siteName,
          timestamp: Date.now()
        });
      }
      await sendInternalOpsMessageWindowAware(config, phone, {
        text: card,
        buttons,
        alertTitle: templateTitle,
        alertDetails: templateDetails,
        requestedBy: requesterLabel
      }).catch(err => {
        console.warn('[Broadcast Ticket Send Warning] ' + phone + ':', err.message);
      });
    }

    return { assignmentId, notifiedNames, targetPhones: targets };
  } catch (err) {
    console.error('[broadcastAssignableTicket Error]:', err.message);
    return { assignmentId: null, notifiedNames: [], targetPhones: [] };
  }
}

async function handleBroadcastAssignmentAction(buttonId, worker, callerIdentity, speakerPhone, dispatchTarget, allSites = [], allWorkers = []) {
  try {
    const isDone = buttonId.startsWith('DONE_ASSIGN_');
    const assignmentId = buttonId.replace(/^(?:CLAIM_ASSIGN_|DONE_ASSIGN_)/, '').trim();
    const tracker = activeAssignmentBroadcasts.get(assignmentId) || null;
    const nowIso = new Date().toISOString();

    if (!isDone && tracker?.claimedByPhone && tracker.claimedByPhone !== speakerPhone) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('🔒 *Already Claimed*\n*' + tracker.claimedByName + '* already claimed "' + tracker.title + '" (' + tracker.siteName + ').')
      );
    }

    if (assignmentId && !assignmentId.startsWith('tmp_')) {
      const patch = { 'Status': isDone ? 'Complete' : 'In Progress' };
      if (worker?.id) patch['Worker'] = [worker.id];
      if (isDone) patch['End Time'] = nowIso;
      else patch['Start Time'] = nowIso;
      await airtableWriteWithAutoDrop('Daily Assignments', patch, assignmentId);
      getCachedOpenAssignments(true).catch(() => {});
    }

    const label = tracker ? ('*' + tracker.title + '* (' + tracker.siteName + ')') : ('ticket `' + assignmentId + '`');

    if (tracker) {
      if (isDone) {
        activeAssignmentBroadcasts.delete(assignmentId);
      } else {
        tracker.claimedByName = callerIdentity.name;
        tracker.claimedByPhone = speakerPhone;
      }
    }

    await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      isDone
        ? ('✅ *Ticket Completed*\n' + callerIdentity.name + ' marked ' + label + ' as Complete.')
        : ('✅ *Ownership Claimed*\n' + callerIdentity.name + ' is now assigned to ' + label + '.')
    );

    if (tracker && Array.isArray(tracker.targetPhones)) {
      const peerMsg = isDone
        ? ('✅ *Completed by ' + callerIdentity.name + ':* ' + label)
        : ('🔒 *Claimed by ' + callerIdentity.name + ':* ' + label + '\n_Stand down — ' + callerIdentity.name + ' owns this ticket._');
      for (const peerPhone of tracker.targetPhones) {
        if (peerPhone === speakerPhone || peerPhone === dispatchTarget) continue;
        await whatsapp.sendWhatsAppMessage(CONFIG, peerPhone, peerMsg).catch(() => {});
      }
    }
  } catch (err) {
    console.error('[handleBroadcastAssignmentAction Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to update ticket status: ' + err.message));
  }
}
// === END OF CHUNK 6 OF 12 ===
// === START OF CHUNK 7 OF 12 ===
// ====================================================================
// 3B. THREAD-AWARE GMAIL COPILOT & OAUTH2 DISPATCH (WITH SAAS/DEPLOY NOISE GUARD)
// ====================================================================

function isAutomatedSaaSOrDeployNoiseEmail(fromHeader = '', subjectLine = '', bodySnippet = '') {
  const f = String(fromHeader || '').toLowerCase();
  const s = String(subjectLine || '').toLowerCase();
  const b = String(bodySnippet || '').toLowerCase();

  // Never block direct replies or forwarded threads from real people
  if (/^(?:re|fwd|fw)\s*:/i.test(String(subjectLine || '').trim())) {
    return false;
  }

  // Block Render deploy/build notifications so they never spawn false Sales leads in Daily Assignments
  if (
    /@render\.com\b|no-reply@render\.com/i.test(f) ||
    (/\b(?:deploy\s+(?:failed|succeeded|canceled|live)|build\s+failed)\b/i.test(s) && /\brender\.com\b/i.test(f + ' ' + b))
  ) {
    return true;
  }

  // Block automated bounce / daemon / SaaS system receipts
  if (
    /^(?:mailer-daemon|postmaster|no-?reply|donotreply)@(?:render\.com|github\.com|supabase\.io|supabase\.com|google\.com|accounts\.google\.com)/i.test(f) &&
    !/\b(padel|court|bounce|quote|estimate|invoice|glass|turf)\b/i.test(s)
  ) {
    return true;
  }

  return false;
}

function registerCriticalEmailSession(emailContextObj = {}) {
  try {
    const senderEmail = extractEmailsClean(emailContextObj.targetEmail || emailContextObj.from)[0] || '';
    const selfEmail = String(CONFIG?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
    const ccList = extractEmailsClean(emailContextObj.ccList || emailContextObj.cc).filter(
      e => e && e !== senderEmail && e !== selfEmail
    );
    const rawSubject = String(emailContextObj.subject || 'Bounce Padel Commercial Inquiry').trim();
    const replySubject = /^re:/i.test(rawSubject) ? rawSubject : ('Re: ' + rawSubject);

    const sessionPayload = {
      active: false,
      targetEmail: senderEmail || null,
      ccList,
      activeCcList: [],
      subject: replySubject,
      context: String(emailContextObj.context || emailContextObj.body || emailContextObj.summary || '').slice(0, 4000),
      suggestedDraft: emailContextObj.suggestedDraft ? String(emailContextObj.suggestedDraft).trim() : null,
      draftedBody: null,
      threadId: emailContextObj.threadId || null,
      messageIdHeader: emailContextObj.messageIdHeader || null,
      referencesHeader: emailContextObj.referencesHeader || null,
      salesTicketId: emailContextObj.salesTicketId || null,
      lockedUntil: Date.now() + (2 * 60 * 60 * 1000)
    };

    if (senderEmail) {
      recentEmailThreadsBySender.set(senderEmail, sessionPayload);
    }
    if (CONFIG.meta.targetVerifiedPhone) {
      const existingActive = draftingSessions.get(CONFIG.meta.targetVerifiedPhone);
      if (!existingActive || !existingActive.active) {
        draftingSessions.set(CONFIG.meta.targetVerifiedPhone, { ...sessionPayload });
      }
    }
    return sessionPayload;
  } catch (err) {
    console.warn('[registerCriticalEmailSession Warning]:', err.message);
    return null;
  }
}

CONFIG.registerCriticalEmailSession = registerCriticalEmailSession;

function applyConversationalCcDirectives(textInput, session, allContacts = []) {
  if (!session || !textInput) return session;
  const raw = String(textInput).trim();
  const lower = raw.toLowerCase();
  const selfEmail = String(CONFIG?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();

  const updatedCc = new Set(Array.isArray(session.activeCcList) ? session.activeCcList : []);

  if (/\b(reply\s+all|send\s+to\s+all|include\s+(?:all|everyone|cc)|keep\s+cc|copy\s+everyone)\b/i.test(lower)) {
    (session.ccList || []).forEach(addr => {
      if (addr && addr !== session.targetEmail && addr !== selfEmail) updatedCc.add(addr);
    });
  }

  if (/\b(only\s+to\s+sender|just\s+to\s+sender|drop\s+cc|remove\s+cc|without\s+cc|no\s+cc|sender\s+only)\b/i.test(lower)) {
    updatedCc.clear();
  }

  const ccClauseMatch = raw.match(/\bcc\b\s*:?\s*([^\n.;]+)/i);
  if (ccClauseMatch && ccClauseMatch[1] && !/\b(drop|remove|without|no|include|keep)\s+cc\b/i.test(lower)) {
    const explicitAddrs = extractEmailsClean(ccClauseMatch[1]);
    explicitAddrs.forEach(addr => {
      if (addr !== session.targetEmail && addr !== selfEmail) updatedCc.add(addr);
    });

    if (explicitAddrs.length === 0 && Array.isArray(allContacts) && allContacts.length > 0) {
      const nameChunk = ccClauseMatch[1]
        .replace(/\b(and\s+send|please|on\s+this|email|it|now)\b/gi, '')
        .trim()
        .toLowerCase();
      if (nameChunk.length >= 3) {
        const matchedContact = allContacts.find(c => {
          const full = String(c.fields?.['Full Name'] || c.fields?.['Name'] || c.fields?.['First Name'] || '').toLowerCase();
          return full && (full.includes(nameChunk) || nameChunk.includes(full));
        });
        const cEmail = extractEmailsClean(matchedContact?.fields?.['Email'])[0];
        if (cEmail && cEmail !== session.targetEmail && cEmail !== selfEmail) {
          updatedCc.add(cEmail);
        }
      }
    }
  }

  session.activeCcList = [...updatedCc];
  return session;
}

const EQUALS_END_RX = new RegExp('=+' + RX_END);

async function sendGmailViaOAuth(config, toEmail, subject, bodyText, emailOptions = {}) {
  try {
    if (gmail && typeof gmail.sendOutboundEmail === 'function') {
      try {
        const modRes = await gmail.sendOutboundEmail(config, toEmail, subject, bodyText, emailOptions);
        if (modRes === true || (modRes && modRes.ok === true)) {
          return { ok: true };
        }
      } catch (modErr) {
        console.warn('[Gmail Dispatch] gmail.sendOutboundEmail threw, falling back to direct OAuth2 REST:', modErr.message);
      }
    }

    const clientId = cleanEnv(config?.gmail?.clientId || process.env.GMAIL_CLIENT_ID || process.env.GOOGLE_CLIENT_ID);
    const clientSecret = cleanEnv(config?.gmail?.clientSecret || process.env.GMAIL_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET);
    const refreshToken = cleanEnv(config?.gmail?.refreshToken || process.env.GMAIL_REFRESH_TOKEN || process.env.GOOGLE_REFRESH_TOKEN);
    const selfEmail = cleanEnv(config?.gmail?.authenticatedEmail || process.env.GMAIL_ADDRESS || process.env.GMAIL_USER, 'bburk@bouncepadelcourts.com').toLowerCase();

    const missingKeys = [];
    if (!clientId) missingKeys.push('GMAIL_CLIENT_ID');
    if (!clientSecret) missingKeys.push('GMAIL_CLIENT_SECRET');
    if (!refreshToken) missingKeys.push('GMAIL_REFRESH_TOKEN');

    if (missingKeys.length > 0) {
      const reason = ('Missing ' + missingKeys.join(', ') + ' in Render Environment');
      console.warn('[Gmail Dispatch] ' + reason);
      return { ok: false, reason };
    }

    if (!toEmail) {
      return { ok: false, reason: 'Missing recipient email address' };
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
      })
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text().catch(() => '');
      let parsedReason = '';
      try {
        const j = JSON.parse(errBody);
        parsedReason = (j.error_description || j.error || '').trim();
      } catch (e) {
        parsedReason = errBody.slice(0, 140);
      }
      console.error('[Gmail Dispatch] OAuth token exchange failed:', tokenRes.status, errBody);
      return {
        ok: false,
        reason: ('Google OAuth HTTP ' + tokenRes.status + (parsedReason ? (': ' + parsedReason) : ' — verify GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN match the same OAuth client & have gmail.send scope'))
      };
    }

    const tokenData = await tokenRes.json().catch(() => ({}));
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return { ok: false, reason: 'No access_token returned from Google OAuth' };
    }

    const primaryTo = extractEmailsClean(toEmail)[0] || String(toEmail).trim();
    const ccClean = extractEmailsClean(emailOptions?.cc).filter(
      e => e !== primaryTo.toLowerCase() && e !== selfEmail
    );

    const cleanSubject = String(subject || 'Re: Bounce Padel Commercial Inquiry').replace(/[\r\n]+/g, ' ').trim();
    const utf8Subject = ('=?utf-8?B?' + (Buffer.from(cleanSubject).toString('base64')) + '?=');

    const mimeLines = [('To: ' + (primaryTo))];
    if (ccClean.length > 0) mimeLines.push('Cc: ' + (ccClean.join(', ')));
    mimeLines.push('Subject: ' + (utf8Subject));
    if (emailOptions?.inReplyTo) {
      const cleanReplyId = String(emailOptions.inReplyTo).replace(/[\r\n]+/g, '').trim();
      if (cleanReplyId) {
        mimeLines.push('In-Reply-To: ' + (cleanReplyId));
        mimeLines.push('References: ' + (String(emailOptions.references || cleanReplyId).replace(/[\r\n]+/g, ' ').trim()));
      }
    }
    mimeLines.push(
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: 7bit',
      '',
      bodyText
    );

    const rawEncoded = Buffer.from(mimeLines.join('\r\n'))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(EQUALS_END_RX, '');

    const reqBody = { raw: rawEncoded };
    if (emailOptions?.threadId) reqBody.threadId = String(emailOptions.threadId).trim();

    let sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': ('Bearer ' + (accessToken)),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(reqBody)
    });

    if (!sendRes.ok && reqBody.threadId && (sendRes.status === 400 || sendRes.status === 404)) {
      sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': ('Bearer ' + (accessToken)),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: rawEncoded })
      });
    }

    if (!sendRes.ok) {
      const sendErrText = await sendRes.text().catch(() => '');
      let apiMsg = '';
      try {
        const sj = JSON.parse(sendErrText);
        apiMsg = sj?.error?.message || '';
      } catch (e) {
        apiMsg = sendErrText.slice(0, 140);
      }
      console.error('[Gmail Dispatch] Gmail API send rejected:', sendRes.status, sendErrText);
      return {
        ok: false,
        reason: ('Gmail API HTTP ' + sendRes.status + (apiMsg ? (': ' + apiMsg) : ' — ensure refresh token includes https://www.googleapis.com/auth/gmail.send scope'))
      };
    }

    return { ok: true };
  } catch (err) {
    console.error('[Gmail Dispatch] Exception:', err.message);
    return { ok: false, reason: err.message };
  }
}

async function handleInternalEmailRouting(emailPayload) {
  const fromAddr = String(emailPayload.from || '').trim();
  const subjectLine = String(emailPayload.subject || 'Inbound Commercial Inquiry').trim();
  const cleanText = String(emailPayload.text || '').replace(/<[^>]*>?/gm, '').trim();
  const htmlText = String(emailPayload.html || '').trim();

  if (cleanText.length < 5 && htmlText.length < 5) return;

  if (isAutomatedSaaSOrDeployNoiseEmail(fromAddr, subjectLine, (cleanText || htmlText).slice(0, 400))) {
    console.log('[Email Gatekeeper] Blocked automated SaaS/deploy notification from ' + fromAddr + ': "' + subjectLine + '" (zero Daily Assignments noise).');
    return;
  }

  const senderClean = extractEmailsClean(emailPayload.replyTo || fromAddr)[0] || '';
  if (senderClean) {
    registerCriticalEmailSession({
      targetEmail: senderClean,
      from: fromAddr,
      cc: emailPayload.cc || '',
      subject: subjectLine,
      context: cleanText || htmlText,
      threadId: emailPayload.threadId || null,
      messageIdHeader: emailPayload.messageIdHeader || null,
      referencesHeader: emailPayload.referencesHeader || null
    });
  }

  const wrappedEmailConfig = {
    ...CONFIG,
    registerCriticalEmailSession,
    airtableWriteWithAutoDrop: async (tableName, fields, recordId = null) => {
      if (!recordId && tableName === 'Daily Assignments' && isAutomatedSaaSOrDeployNoiseEmail(fromAddr, subjectLine, String(fields?.['Notes'] || ''))) {
        return { success: false, writtenFields: {}, droppedFields: [], record: null };
      }
      const writeRes = await airtableWriteWithAutoDrop(tableName, fields, recordId);
      if (!recordId && tableName === 'Daily Assignments' && writeRes?.record?.id) {
        if (senderClean && recentEmailThreadsBySender.has(senderClean)) {
          recentEmailThreadsBySender.get(senderClean).salesTicketId = writeRes.record.id;
        }
        const aType = String(fields?.['Assignment Type'] || '').trim();
        if (aType === 'Sales' || aType === 'Service') {
          broadcastAssignableTicket(CONFIG, {
            existingAssignmentId: writeRes.record.id,
            assignmentType: aType,
            taskCategory: aType === 'Service' ? 'Maintenance' : 'Sales',
            priority: fields?.['Priority'] || 'High',
            title: ('Email: ' + (subjectLine.slice(0, 90))),
            summary: String(fields?.['Notes'] || cleanText).slice(0, 420),
            requesterLabel: fromAddr || 'Inbound Email',
            excludePhone: CONFIG.meta.targetVerifiedPhone
          }).catch(err => console.warn('[Email Broadcast Hook Warning]:', err.message));
        }
      }
      return writeRes;
    }
  };

  if (whatsapp && whatsapp.handleInboundEmail) {
    await whatsapp.handleInboundEmail(wrappedEmailConfig, {
      from: fromAddr,
      replyTo: emailPayload.replyTo || '',
      to: emailPayload.to || '',
      cc: emailPayload.cc || '',
      subject: subjectLine,
      text: cleanText,
      html: htmlText,
      threadId: emailPayload.threadId || null,
      messageIdHeader: emailPayload.messageIdHeader || null,
      referencesHeader: emailPayload.referencesHeader || null
    }, getCachedContacts);
  }
}

async function pollUnreadInboundEmails() {
  if (gmail && typeof gmail.pollUnreadInboundEmails === 'function') {
    if (!globalThis.__GMAIL_DIAGNOSTIC_RAN__ && typeof gmail.verifyGmailConnection === 'function') {
      globalThis.__GMAIL_DIAGNOSTIC_RAN__ = true;
      const ok = await gmail.verifyGmailConnection(CONFIG);
      if (!ok) return;
    }
    return await gmail.pollUnreadInboundEmails(CONFIG, handleInternalEmailRouting, processedGmailIds);
  }
  if (!globalThis.__GMAIL_MODULE_WARNED__) {
    globalThis.__GMAIL_MODULE_WARNED__ = true;
    console.warn('[Gmail Poller] gmail.js module or pollUnreadInboundEmails() not loaded. Inbound polling skipped.');
  }
}

async function appendSalesTicketDispatchNote(salesTicketId, targetEmail, ccList = []) {
  if (!salesTicketId || !targetEmail) return;
  try {
    const fetchRes = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + (salesTicketId) + '\''));
    if (fetchRes.length > 0) {
      const existingNotes = String(fetchRes[0].fields?.['Notes'] || '');
      const ccNote = Array.isArray(ccList) && ccList.length > 0 ? (' (CC: ' + (ccList.join(', ')) + ')') : '';
      const stampLine = ('[' + (new Date().toISOString()) + '] Executive reply dispatched via Gmail to ' + (targetEmail) + (ccNote) + '.');
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Notes': existingNotes ? ('' + (existingNotes) + '\n\n' + (stampLine)) : stampLine
      }, salesTicketId);
    }
  } catch (err) {
    console.warn('[Sales Ticket Note] Could not append dispatch confirmation:', err.message);
  }
}

async function dispatchSessionEmail(config, session, targetOverride, speakerPhone, dispatchTarget, allContacts = []) {
  try {
    if (!session) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Drafting session expired. Tap a reply button on the email card first.');
    }
    if (targetOverride) session.targetEmail = targetOverride;

    const finalTo = session.targetEmail;
    const bodyToSend = session.draftedBody || session.suggestedDraft || null;
    const activeCc = Array.isArray(session.activeCcList)
      ? session.activeCcList.filter(addr => addr && addr !== finalTo)
      : [];

    if (!finalTo || !bodyToSend) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Drafting session missing recipient email or message body.');
    }

    const ccLabel = activeCc.length > 0 ? (' (CC: ' + (activeCc.join(', ')) + ')') : '';
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⏳ Dispatching email to ' + (finalTo) + (ccLabel) + '...'));

    const sendResult = await sendGmailViaOAuth(
      config,
      finalTo,
      session.subject || 'Re: Bounce Padel Commercial Inquiry',
      bodyToSend,
      {
        cc: activeCc,
        threadId: session.threadId || null,
        inReplyTo: session.messageIdHeader || null,
        references: session.referencesHeader || null
      }
    );

    const isSent = sendResult === true || Boolean(sendResult && sendResult.ok === true);
    if (isSent) {
      await appendSalesTicketDispatchNote(session.salesTicketId, finalTo, activeCc);
      draftingSessions.delete(speakerPhone);
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('✅ *Email Dispatched Successfully*\n*To:* ' + (finalTo) + (activeCc.length > 0 ? ('\n*CC:* ' + (activeCc.join(', '))) : ''))
      );
    }

    session.lockedUntil = Date.now() + (30 * 60 * 1000);
    draftingSessions.set(speakerPhone, session);

    const detailSuffix = (sendResult && sendResult.reason) ? ('\n_' + sendResult.reason + '_') : '';
    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '⚠️ Failed to send email via Gmail API. Check GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN in Render.' + detailSuffix + '\n_(Your draft is preserved in RAM—reply "Send email" once updated.)_'
    );
  } catch (err) {
    console.error('[dispatchSessionEmail Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Error dispatching email: ' + (err.message)));
  }
}

async function executeDraftingMode(config, rawText, audioBuffer, mimeType, existingSession, speakerPhone, dispatchTarget, allContacts = []) {
  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⏳ Structuring professional executive response...');

  if (rawText) {
    applyConversationalCcDirectives(rawText, existingSession, allContacts);
  }

  const draftContext = existingSession?.context || '';
  const priorDraft = existingSession?.draftedBody ? ('\nPrevious / Suggested Draft (apply requested edits if the user is modifying it, otherwise replace cleanly with their dictation):\n"""\n' + (existingSession.draftedBody) + '\n"""') : '';

  const prompt = (
    'You are a professional executive assistant for Bob Burk, Founder of Bounce Padel.\n' +
    'The user has provided a raw dictation (via voice or text) intended to reply to a specific message or email.\n' +
    'Your task is to transcribe and meticulously clean it up into a highly professional, decisive reply.\n' +
    '- Remove all filler words and strip out any meta-instructions directed at you (such as "reply all", "CC accounting", "drop CC", or "only to sender").\n' +
    '- Fix grammar and conversational flow.\n' +
    '- Sign off warmly as "Best regards,\\nBob Burk" if it is an email reply.\n' +
    '- Output ONLY the final polished message text.\n\n' +
    'Original Context:\n"""\n' + (draftContext || 'No context provided.') + '\n"""' + (priorDraft) + '\n\n' +
    (rawText ? ('Raw Text:\n"' + (rawText) + '"') : 'Process attached audio dictation.')
  );

  const parts = [{ text: prompt }];
  if (audioBuffer) {
    parts.push({ inline_data: { mime_type: mimeType, data: audioBuffer.toString('base64') } });
  }

  try {
    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.2 }
    }, false);

    if (!res || !res.ok) throw new Error('Gemini Draft failed: ' + (res ? res.status : 'Network timeout'));
    const data = await res.json();
    const draftedText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();

    const updatedSession = {
      ...(existingSession || {}),
      active: false,
      draftedBody: draftedText,
      lockedUntil: Date.now() + DRAFT_LOCK_TTL_MS
    };
    draftingSessions.set(speakerPhone, updatedSession);
    if (updatedSession.targetEmail) {
      recentEmailThreadsBySender.set(updatedSession.targetEmail, updatedSession);
    }

    const activeCc = Array.isArray(updatedSession.activeCcList) ? updatedSession.activeCcList : [];
    const availableCc = Array.isArray(updatedSession.ccList) ? updatedSession.ccList : [];

    let recipientBlock = '';
    if (updatedSession.targetEmail) {
      recipientBlock = ('📧 *To:* ' + (updatedSession.targetEmail));
      if (activeCc.length > 0) {
        recipientBlock += ('\n👥 *CC:* ' + (activeCc.join(', ')));
      } else if (availableCc.length > 0) {
        recipientBlock += ('\n_CC excluded (' + (availableCc.length) + ' on original thread — say "Reply all and send" to copy them)_');
      }
      recipientBlock += '\n_Tap Dispatch, reply "Send email", or voice edits._';
    } else {
      recipientBlock = '_Reply "Send to name@domain.com" to dispatch via Gmail, or send edits._';
    }

    const finalMsg = ('✅ *Drafted Response:*\n──────────────────────────────\n' + (draftedText) + '\n──────────────────────────────\n' + (recipientBlock));

    if (updatedSession.targetEmail) {
      const buttons = [{ id: 'SEND_DRAFTED_EMAIL', title: 'Dispatch via Email' }];
      if (activeCc.length === 0 && availableCc.length > 0) {
        buttons.push({ id: 'SEND_DRAFTED_RALL', title: ('Send + CC (' + (availableCc.length) + ')') });
      }
      await whatsapp.sendWhatsAppButtons(config, dispatchTarget, finalMsg, buttons);
    } else {
      await whatsapp.sendWhatsAppMessage(config, dispatchTarget, finalMsg);
    }
  } catch (e) {
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Failed to draft response: ' + (e.message)));
  }
}

// ====================================================================
// 3C. MULTIMODAL TWO-WAY CLIENT JOY CANNON CONCIERGE & EXECUTIVE REPLY
// ====================================================================
async function downloadMetaMediaBuffer(config, mediaId, timeoutMs = 20000) {
  if (!config?.meta?.accessToken || !mediaId) return null;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const metaRes = await fetch(('' + (config.meta.graphApiUrl) + '/' + (mediaId)), {
      headers: { 'Authorization': ('Bearer ' + (config.meta.accessToken)) },
      signal: controller.signal
    });
    const metaData = await metaRes.json().catch(() => ({}));
    if (metaRes.ok && metaData?.url) {
      const binRes = await fetch(metaData.url, {
        headers: { 'Authorization': ('Bearer ' + (config.meta.accessToken)) },
        signal: controller.signal
      });
      if (binRes.ok) {
        return Buffer.from(await binRes.arrayBuffer());
      }
    }
  } catch (err) {
    console.warn('[Client Media Download] Failed for ' + (mediaId) + ':', err.message);
  } finally {
    clearTimeout(timeoutId);
  }
  return null;
}

async function archiveClientMediaToSupabase(config, buffer, mimeType) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !buffer) return null;
  try {
    if (whatsapp && typeof whatsapp.uploadMediaToSupabaseVault === 'function') {
      return await whatsapp.uploadMediaToSupabaseVault(config, { buffer, mimeType: mimeType || 'image/jpeg' });
    }
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const ext = mimeType.includes('png') ? 'png' : (mimeType.includes('audio') || mimeType.includes('ogg') ? 'ogg' : 'jpg');
    const filePath = ('' + (yyyy) + '/' + (mm) + '/client_' + (crypto.randomUUID()) + '.' + (ext));
    const bucket = config.supabase.bucket || 'titan-private-media';
    const uploadUrl = ('' + (config.supabase.url) + '/storage/v1/object/' + (bucket) + '/' + (filePath));

    if (whatsapp && typeof whatsapp.postRawHttpsBuffer === 'function') {
      const rawUp = await whatsapp.postRawHttpsBuffer(uploadUrl, {
        'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': mimeType
      }, buffer, 30000);
      if (!rawUp || !rawUp.ok) return null;
    } else {
      const uploadRes = await fetchWithExponentialBackoff(uploadUrl, {
        method: 'POST',
        headers: {
          'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
          'apikey': config.supabase.serviceRoleKey,
          'Content-Type': mimeType
        },
        body: buffer
      }, 1);
      if (!uploadRes || !uploadRes.ok) return null;
    }

    const signRes = await fetchWithExponentialBackoff(('' + (config.supabase.url) + '/storage/v1/object/sign/' + (bucket) + '/' + (filePath)), {
      method: 'POST',
      headers: {
        'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 604800 })
    }, 1);

    if (!signRes || !signRes.ok) return null;
    const signData = await signRes.json();
    return signData?.signedURL ? ('' + (config.supabase.url) + '/storage/v1' + (signData.signedURL)) : null;
  } catch (err) {
    console.warn('[Client Media Vault] Archival skipped:', err.message);
    return null;
  }
}

function resolveExternalSubscriberContext(speakerPhone, allSites = [], allContacts = []) {
  const cleanSpeaker = whatsapp.normalizeE164Phone
    ? whatsapp.normalizeE164Phone(speakerPhone)
    : String(speakerPhone || '').replace(/\D/g, '');
  if (!cleanSpeaker) return { matchedSites: [], clientName: null, contactRecord: null };

  const phoneMatches = (rawCandidate) => {
    const norm = whatsapp.normalizeE164Phone
      ? whatsapp.normalizeE164Phone(rawCandidate)
      : String(rawCandidate || '').replace(/\D/g, '');
    if (!norm || norm.length < 10) return false;
    return norm === cleanSpeaker || cleanSpeaker.endsWith(norm) || norm.endsWith(cleanSpeaker);
  };

  const matchedSites = allSites.filter(s => {
    if (isExecutiveOrOperationalSite(s)) return false;
    const f = s.fields || {};
    if (!String(f['Site Name'] || '').trim()) return false;
    const combinedRaw = [
      f['Subscribed Phones'],
      f['Subscriber Phones'],
      f['Maintenance Subscribers'],
      f['Client Phone']
    ]
      .filter(Boolean)
      .flatMap(val => Array.isArray(val) ? val : String(val).split(/[,;\n]+/));

    return combinedRaw.some(num => phoneMatches(num));
  });

  const contactRecord = allContacts.find(c => {
    const f = c.fields || {};
    const rawContactPhone = getContactRawPhone(f);
    const candidates = [rawContactPhone, f['Phone number'], f['WhatsApp Number'], f['Phone'], f['Mobile'], f['Phone E164']].filter(Boolean);
    return candidates.some(num => phoneMatches(num));
  }) || null;

  const clientName = contactRecord
    ? String(contactRecord.fields?.['First Name'] || contactRecord.fields?.['Full Name'] || contactRecord.fields?.['Name'] || '').trim()
    : null;

  return { matchedSites, clientName, contactRecord };
}

async function dispatchExecutiveClientReply(cSession, rawText, audioBuffer, mimeType, speakerPhone, dispatchTarget) {
  try {
    if (!cSession || !cSession.targetPhone) {
      clientReplySessions.delete(speakerPhone);
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Client reply session expired.');
    }

    let finalReply = String(rawText || '').trim();
    if (audioBuffer && CONFIG.gemini.apiKey) {
      const prompt = (
        'You are a friendly executive assistant for Bounce Padel.\n' +
        'Transcribe and lightly polish this voice reply to client ' + (cSession.clientName || 'the client') + ' regarding ' + (cSession.siteName || 'their padel court') + '.\n' +
        'Keep it warm, natural, and concise for WhatsApp (under 400 characters, no subject line). Output ONLY the final reply text.'
      );
      const res = await callGeminiResilient(CONFIG, {
        contents: [{
          role: 'user',
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType || 'audio/ogg', data: audioBuffer.toString('base64') } }
          ]
        }],
        generationConfig: { temperature: 0.2, thinkingConfig: { thinkingBudget: 0 } }
      }, true);

      if (res && res.ok) {
        const data = await res.json();
        finalReply = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      }
    }

    if (!finalReply) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Could not capture a message to send. Please send text or re-record.');
    }

    clientReplySessions.delete(speakerPhone);
    await whatsapp.sendWhatsAppMessage(CONFIG, cSession.targetPhone, finalReply);
    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      ('✅ *Sent to ' + (cSession.clientName || ('+' + cSession.targetPhone)) + '* (' + (cSession.siteName || 'Bounce Padel') + '):\n"' + finalReply + '"')
    );
  } catch (err) {
    console.error('[dispatchExecutiveClientReply Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to send client reply: ' + (err.message)));
  }
}

async function handleExternalSubscriberReply(message, speakerPhone, dispatchTarget, allSites, allContacts, allWorkers = []) {
  try {
    const { matchedSites, clientName } = resolveExternalSubscriberContext(speakerPhone, allSites, allContacts);
    const displayClient = clientName ? ('' + (clientName) + ' (+' + (speakerPhone) + ')') : ('+' + (speakerPhone));
    const msgType = message.type || 'text';

    const sharedContactCards = (msgType === 'contacts' || Array.isArray(message.contacts))
      ? extractInboundWhatsAppContactCards(message)
      : [];

    let rawMsgText = String(
      message.text?.body ||
      message.interactive?.button_reply?.title ||
      message.interactive?.list_reply?.title ||
      message.image?.caption ||
      message.video?.caption ||
      ''
    ).trim();

    if (sharedContactCards.length > 0) {
      const cardDesc = sharedContactCards
        .map(c => ('' + (c.fullName) + (c.phoneE164 ? (' (+' + (c.phoneE164) + ')') : '') + (c.email ? (' <' + (c.email) + '>') : '')))
        .join(', ');
      rawMsgText = rawMsgText
        ? ('' + (rawMsgText) + ' [Shared Contact Card: ' + (cardDesc) + ']')
        : ('[Shared Referral Contact Card: ' + (cardDesc) + ']');
    }

    let inlineMediaPart = null;
    let clientPhotoVaultUrl = null;

    if (msgType === 'audio' || msgType === 'voice') {
      const audioObj = message[msgType];
      const mimeType = audioObj?.mime_type || 'audio/ogg';
      const audioBuf = await downloadMetaMediaBuffer(CONFIG, audioObj?.id, 20000);
      if (audioBuf) {
        inlineMediaPart = { inline_data: { mime_type: mimeType, data: audioBuf.toString('base64') } };
      }
      if (!rawMsgText) rawMsgText = '[Voice Note]';
    } else if (msgType === 'image') {
      const imgObj = message.image;
      const mimeType = imgObj?.mime_type || 'image/jpeg';
      const imgBuf = await downloadMetaMediaBuffer(CONFIG, imgObj?.id, 20000);
      if (imgBuf) {
        inlineMediaPart = { inline_data: { mime_type: mimeType, data: imgBuf.toString('base64') } };
        clientPhotoVaultUrl = await archiveClientMediaToSupabase(CONFIG, imgBuf, mimeType);
      }
      if (!rawMsgText) rawMsgText = '[Photo]';
    } else if (!rawMsgText) {
      rawMsgText = ('[' + (msgType) + ']');
    }

    if (matchedSites.length > 0) {
      const primarySite = matchedSites[0];
      const primarySiteName = getSiteDisplayName(primarySite);
      const siteNamesList = matchedSites.map(s => getSiteDisplayName(s)).join(', ');

      const safeCourtProfiles = matchedSites.map(s => {
        const f = s.fields || {};
        return {
          court_name: getSiteDisplayName(s),
          current_milestone: replaceGateNumbersWithNames(String(f['Current Gate'] || 'In Progress'), 'en', s),
          workflow_mode: f['Workflow Mode'] || 'INSTALLATION',
          site_status: f['Site Status'] || 'ACTIVE',
          model_type: f['Model Type'] || 'Bounce Padel Court',
          steel_color: f['Steel Color'] || null,
          turf_color: f['Turf Color'] || null,
          turf_supplier: f['Turf Supplier'] || null,
          lights: f['Lights'] || null
        };
      });

      let isServiceRequest = false;
      let serviceScope = null;
      let isReferralOrSales = sharedContactCards.length > 0;
      let salesScope = sharedContactCards.length > 0 ? ('Client Referral: ' + (sharedContactCards.map(c => c.fullName).join(', '))) : null;
      let extractedSummary = rawMsgText;
      let clientReplyText = ('🎾 Thanks' + (clientName ? (' ' + (clientName)) : '') + '! We\'ve logged your note for *' + (primarySiteName) + '* and shared it directly with our team.');

      try {
        const conciergePrompt = (
          'You are the friendly Bounce Padel Client Concierge replying on WhatsApp to a client who just responded to a court update.\n' +
          'Client Name: ' + (clientName || 'Valued Client') + '\n' +
          'Message Type: ' + (msgType) + '\n' +
          'Text / Caption: "' + (rawMsgText) + '"\n\n' +
          'Authorized Court Data (ONLY share facts from this JSON—never invent dates or pricing, and never mention internal tools/Airtable):\n' +
          (JSON.stringify(safeCourtProfiles, null, 2)) + '\n\n' +
          'Return STRICTLY JSON:\n' +
          '{\n' +
          '  "extracted_message": "if audio is attached, provide the exact English transcript; if an image is attached, describe what the photo shows (combining any caption); otherwise return the client\'s text",\n' +
          '  "is_service_request": boolean (true if the client is requesting court maintenance, sand top-up, turf brushing/grooming, seam work, net tightening, glass/mesh/light attention, or showing/reporting a physical defect on their court),\n' +
          '  "service_scope": "short 3-10 word summary of the requested maintenance work if is_service_request is true, else null",\n' +
          '  "is_referral_or_sales": boolean (true if the client is referring a friend/club, sharing a contact for a new court, asking to buy/build additional courts, canopies, or requesting a quote/pricing),\n' +
          '  "sales_scope": "short 3-10 word summary of the referral or new court inquiry if is_referral_or_sales is true, else null",\n' +
          '  "reply_text": "warm, crisp WhatsApp reply under 320 characters (use \'maintenance\' rather than \'repair\' if discussing service)"\n' +
          '}'
        );

        const parts = [{ text: conciergePrompt }];
        if (inlineMediaPart) parts.push(inlineMediaPart);

        const aiRes = await callGeminiResilient(CONFIG, {
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
        }, true);

        if (aiRes && aiRes.ok) {
          const aiData = await aiRes.json();
          const rawJson = (aiData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          const parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());
          if (parsed.extracted_message) {
            extractedSummary = String(parsed.extracted_message).trim();
          }
          if (parsed.is_service_request === true) {
            isServiceRequest = true;
            serviceScope = String(parsed.service_scope || extractedSummary).trim().slice(0, 180);
          }
          if (parsed.is_referral_or_sales === true) {
            isReferralOrSales = true;
            salesScope = String(parsed.sales_scope || salesScope || extractedSummary).trim().slice(0, 180);
          }
          if (parsed.reply_text) {
            clientReplyText = String(parsed.reply_text).trim();
          }
        }
      } catch (conciergeErr) {
        console.warn('[Client Concierge] Using warm default reply:', conciergeErr.message);
      }

      const existingNote = String(primarySite.fields?.['Last Note'] || '');
      const photoSuffix = clientPhotoVaultUrl ? (' | Photo: ' + (clientPhotoVaultUrl)) : '';
      const clientStamp = ('[CLIENT REPLY] ' + (displayClient) + ': "' + (extractedSummary.slice(0, 300)) + '"' + (photoSuffix));
      airtableWriteWithAutoDrop('Sites', {
        'Last Note': existingNote ? ('' + (clientStamp) + '\n' + (existingNote.slice(0, 800))) : clientStamp
      }, primarySite.id).catch(() => {});

      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, clientReplyText);

      if (isServiceRequest) {
        try {
          const nowIso = new Date().toISOString();
          const openAssignments = await getCachedOpenAssignments(true);
          const existingTicket = openAssignments.find(a => {
            const f = a.fields || {};
            const linkedSites = f['Sites'] || f['Site'] || [];
            const matchesSite = Array.isArray(linkedSites) && linkedSites.includes(primarySite.id);
            const aType = String(f['Assignment Type'] || '').toLowerCase();
            const tCat = String(f['Task Category'] || '').toLowerCase();
            return matchesSite && (aType === 'service' || aType === 'maintenance') && tCat !== 'logistics';
          });

          const noteEntry = ('[' + (nowIso) + '] [JOY CANNON MAINTENANCE REQUEST] ' + (displayClient) + ': ' + (serviceScope) + ' ("' + (extractedSummary.slice(0, 240)) + '")' + (photoSuffix));
          const targetTicketId = existingTicket?.id || null;

          if (existingTicket) {
            const prevNotes = String(existingTicket.fields?.['Notes'] || '');
            await airtableWriteWithAutoDrop('Daily Assignments', {
              'Notes': prevNotes ? ('' + (prevNotes) + '\n' + (noteEntry)) : noteEntry
            }, existingTicket.id);
          }

          await broadcastAssignableTicket(CONFIG, {
            existingAssignmentId: targetTicketId,
            assignmentType: 'Service',
            taskCategory: 'Maintenance',
            priority: 'High',
            site: primarySite,
            allWorkers,
            title: serviceScope || 'Client Court Maintenance Request',
            summary: ('Client Message: "' + (extractedSummary.slice(0, 360)) + '"\n🤖 Concierge Replied: "' + (clientReplyText.slice(0, 180)) + '"'),
            requesterLabel: displayClient,
            clientPhone: speakerPhone,
            clientName: clientName || ('+' + (speakerPhone)),
            photoUrl: clientPhotoVaultUrl
          });
        } catch (svcErr) {
          console.error('[Joy Cannon Supervisor Broadcast Error]:', svcErr.message);
        }
      }

      if (isReferralOrSales) {
        try {
          for (const refCard of sharedContactCards) {
            if (!refCard.phoneE164 && !refCard.email) continue;
            const refNote = ('Referred via Joy Cannon by ' + (displayClient) + ' (' + (primarySiteName) + '): "' + (extractedSummary.slice(0, 200)) + '"');
            const cPayload = buildCanonicalContactPayload(refCard, [primarySite.id], refNote);
            airtableWriteWithAutoDrop('Contacts', cPayload).catch(() => {});
          }

          await broadcastAssignableTicket(CONFIG, {
            assignmentType: 'Sales',
            taskCategory: 'Sales',
            priority: 'High',
            site: primarySite,
            allWorkers,
            title: salesScope || 'Subscriber Referral / Court Expansion Inquiry',
            summary: ('Client Message: "' + (extractedSummary.slice(0, 360)) + '"\n🤖 Concierge Replied: "' + (clientReplyText.slice(0, 180)) + '"'),
            requesterLabel: displayClient,
            clientPhone: speakerPhone,
            clientName: clientName || ('+' + (speakerPhone)),
            photoUrl: clientPhotoVaultUrl
          });
        } catch (salesErr) {
          console.error('[Joy Cannon Sales Broadcast Error]:', salesErr.message);
        }
      }

      if (!isServiceRequest && !isReferralOrSales) {
        const photoRelayLine = clientPhotoVaultUrl ? ('\n📸 *Client Photo:* ' + (clientPhotoVaultUrl)) : '';
        const relayCard =
          '💬 *CLIENT JOY CANNON REPLY*\n' +
          '━━━━━━━━━━━━━━━━━━━━\n' +
          ('🏟️ *Court:* ' + (siteNamesList) + '\n') +
          ('👤 *Client:* ' + (displayClient) + '\n') +
          ('💭 *Message:* "' + (extractedSummary.slice(0, 400)) + '"' + (photoRelayLine) + '\n') +
          '━━━━━━━━━━━━━━━━━━━━\n' +
          ('🤖 *Concierge Replied:* "' + (clientReplyText.slice(0, 200)) + '"');

        clientReplySessions.set(CONFIG.meta.targetVerifiedPhone, {
          active: false,
          targetPhone: speakerPhone,
          clientName: clientName || ('+' + (speakerPhone)),
          siteName: primarySiteName,
          timestamp: Date.now()
        });

        await sendInternalOpsMessageWindowAware(CONFIG, CONFIG.meta.targetVerifiedPhone, {
          text: relayCard,
          buttons: [{ id: ('REPLY_CLIENT_' + (speakerPhone)), title: 'Reply to Client' }],
          alertTitle: ('Client Reply — ' + primarySiteName),
          alertDetails: extractedSummary.slice(0, 280),
          requestedBy: displayClient
        });
      }
      return;
    }

    let leadSummary = rawMsgText;
    if (inlineMediaPart) {
      try {
        const leadPrompt = 'Briefly transcribe this voice note or describe this photo from a prospective Bounce Padel customer in 1-2 sentences. Output ONLY plain text.';
        const leadRes = await callGeminiResilient(CONFIG, {
          contents: [{ role: 'user', parts: [{ text: leadPrompt }, inlineMediaPart] }],
          generationConfig: { temperature: 0.1, thinkingConfig: { thinkingBudget: 0 } }
        }, true);
        if (leadRes && leadRes.ok) {
          const leadData = await leadRes.json();
          const txtOut = (leadData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          if (txtOut) leadSummary = txtOut;
        }
      } catch (e) {}
    }

    await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      '🎾 Thanks for reaching out to *Bounce Padel*! Your message has been shared with our team—we\'ll be in touch shortly.'
    );

    await broadcastAssignableTicket(CONFIG, {
      assignmentType: 'Sales',
      taskCategory: 'Sales',
      priority: 'High',
      site: null,
      allWorkers,
      title: 'Inbound WhatsApp Commercial / Referral Inquiry',
      summary: ('Prospect Message: "' + (leadSummary.slice(0, 400)) + '"'),
      requesterLabel: displayClient,
      clientPhone: speakerPhone,
      clientName: clientName || ('+' + (speakerPhone)),
      photoUrl: clientPhotoVaultUrl
    });
  } catch (err) {
    console.error('[External Subscriber Handler Error]:', err.message);
  }
}
// === END OF CHUNK 7 OF 12 ===
  // === START OF CHUNK 8 OF 12 ===
// ====================================================================
// 3D. SCHEDULED ROLE-PILL DIGESTS, 8 AM MAINT RADAR & HEALTH PULSE
// ====================================================================

let lastMonthEndDigestPeriod = '';
let lastMaintenanceRadarDate = '';
const sentMaintenanceReminderKeys = new Set();

function resolveActivePhonesByRolePill(workers = [], pillMatcherFn) {
  const botDigits = String(CONFIG.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');
  const phones = [];
  for (const w of workers) {
    if (!w || !w.fields || w.fields['Active'] === false) continue;
    const rawRoles = w.fields['Role'];
    const roles = Array.isArray(rawRoles)
      ? rawRoles.map(r => String(r || '').trim().toLowerCase())
      : String(rawRoles || '').split(',').map(r => r.trim().toLowerCase());
    if (!pillMatcherFn(roles)) continue;

    let digits = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || '').replace(/\D/g, '');
    if (digits.length === 10) digits = ('1' + (digits));
    if (digits && digits !== botDigits && !phones.includes(digits)) {
      phones.push(digits);
    }
  }
  return phones;
}

async function checkAndDispatchScheduledMaintenanceReminders(config, manualReplyTarget = null) {
  try {
    const torontoNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
    const todayIso = torontoNow.toISOString().split('T')[0];
    const tomorrowDate = new Date(torontoNow.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowIso = tomorrowDate.toISOString().split('T')[0];

    const [openAssignments, allSites, allWorkers] = await Promise.all([
      getCachedOpenAssignments(true),
      getCachedSites(false),
      getCachedWorkers(false)
    ]);

    const siteById = new Map();
    allSites.forEach(s => siteById.set(s.id, s));

    const upcomingMaint = openAssignments.filter(a => {
      const f = a.fields || {};
      const cat = String(f['Task Category'] || f['Assignment Type'] || '').toLowerCase();
      const d = String(f['Date'] || '').trim();
      return (cat.includes('maint') || cat.includes('service')) && (d === todayIso || d === tomorrowIso);
    });

    if (upcomingMaint.length === 0) {
      if (manualReplyTarget) {
        await whatsapp.sendWhatsAppMessage(config, manualReplyTarget, ('🗓️ *MAINTENANCE RADAR*\nNo open maintenance visits scheduled for today (' + todayIso + ') or tomorrow (' + tomorrowIso + ').'));
      }
      return;
    }

    const lines = upcomingMaint.slice(0, 12).map(a => {
      const f = a.fields || {};
      const sIds = Array.isArray(f['Sites']) ? f['Sites'] : [];
      const sObj = sIds[0] ? siteById.get(sIds[0]) : null;
      const sName = sObj ? getSiteDisplayName(sObj) : 'General Fleet';
      const d = String(f['Date'] || todayIso);
      const note = String(f['Notes'] || 'Scheduled court maintenance').split('\n')[0].slice(0, 90);
      return ('• *' + sName + '* (' + d + '): ' + note);
    });

    const radarCard =
      '🗓️ *TITAN OS | 8 AM MAINTENANCE RADAR*\n' +
      '──────────────────────────────\n' +
      ('Scheduled Today/Tomorrow (*' + (upcomingMaint.length) + '*):\n') +
      lines.join('\n') + '\n' +
      '──────────────────────────────';

    if (manualReplyTarget) {
      return await whatsapp.sendWhatsAppMessage(config, manualReplyTarget, radarCard);
    }

    const dedupKey = todayIso + ':' + upcomingMaint.map(a => a.id).sort().join(',');
    if (sentMaintenanceReminderKeys.has(dedupKey)) return;
    sentMaintenanceReminderKeys.add(dedupKey);

    const supPhones = resolveActivePhonesByRolePill(
      allWorkers,
      roles => roles.some(r => r.includes('supervisor') || r.includes('inoc'))
    );
    const targets = supPhones.length > 0 ? supPhones : [config.meta.targetVerifiedPhone];
    const flatSummary = lines.join(' | ').slice(0, 320);

    for (const p of targets) {
      await sendInternalOpsMessageWindowAware(config, p, {
        text: radarCard,
        alertTitle: ('8 AM Maintenance Radar (' + upcomingMaint.length + ' Scheduled)'),
        alertDetails: flatSummary,
        requestedBy: 'Titan OS Scheduler'
      }).catch(() => {});
    }
  } catch (err) {
    console.warn('[Maintenance Radar Warning]:', err.message);
  }
}

function startProactiveMaintenanceReminderCron() {
  setInterval(async () => {
    try {
      const torontoNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
      const todayKey = torontoNow.toISOString().split('T')[0];
      if (torontoNow.getHours() === 8 && lastMaintenanceRadarDate !== todayKey) {
        lastMaintenanceRadarDate = todayKey;
        await checkAndDispatchScheduledMaintenanceReminders(CONFIG, null);
      }
    } catch (e) {}
  }, 15 * 60 * 1000);
}

async function buildMonthlyRagHealthPulse(config) {
  try {
    const [sites, workers, contacts, openAssignments, alignment] = await Promise.all([
      getCachedSites(false),
      getCachedWorkers(false),
      getCachedContacts(false),
      getCachedOpenAssignments(false),
      typeof verifyWabaPhoneAlignmentDirect === 'function'
        ? verifyWabaPhoneAlignmentDirect(config)
        : Promise.resolve({ phoneFoundInWaba: true, configuredWabaId: config?.meta?.wabaId || 'configured' })
    ]);

    const oracleCount = getActiveOracleURIs().length;
    const wabaOk = alignment.phoneFoundInWaba;
    const qboOk = Boolean(config.qbo.accessToken);
    const gmailOk = Boolean(config.gmail.clientId && config.gmail.clientSecret && config.gmail.refreshToken);

    return (
      '🩺 *TITAN OS V6.4.5 | SYSTEM & RAG HEALTH PULSE*\n' +
      '──────────────────────────────\n' +
      ('• *Airtable Ledger:* 🟢 ' + (sites.length) + ' Sites | ' + (workers.length) + ' Workers | ' + (contacts.length) + ' Contacts\n') +
      ('• *Open Queue:* ' + (openAssignments.length) + ' Active Tickets | Schema Drift Events: ' + (schemaDriftEventCount) + '\n') +
      ('• *Oracle Blueprints (Gemini File API):* ' + (oracleCount > 0 ? ('🟢 ' + oracleCount + ' PDFs Active') : '🟡 0 PDFs Cached') + '\n') +
      ('• *Meta WABA Alignment:* ' + (wabaOk ? ('🟢 Matched (`' + (alignment.owningWabaId || alignment.configuredWabaId) + '`)') : ('🔴 Mismatch (`' + alignment.configuredWabaId + '`)')) + '\n') +
      ('• *QuickBooks Vault:* ' + (qboOk ? '🟢 Token Hydrated' : '🟡 Pending Refresh') + '\n') +
      ('• *Gmail OAuth2 Copilot:* ' + (gmailOk ? '🟢 Credentials Loaded' : '🟡 Missing OAuth Key(s)') + '\n') +
      '──────────────────────────────'
    );
  } catch (err) {
    return ('⚠️ Failed to build Health Pulse: ' + (err.message));
  }
}

function startFridayNewsletterCron() {
  const now = new Date();
  const estDateString = now.toLocaleString('en-US', { timeZone: 'America/Toronto' });
  const estDate = new Date(estDateString);

  let daysUntilFriday = 5 - estDate.getDay();
  if (daysUntilFriday < 0 || (daysUntilFriday === 0 && estDate.getHours() >= 16)) {
    daysUntilFriday += 7;
  }

  const nextFriday = new Date(estDate.getFullYear(), estDate.getMonth(), estDate.getDate() + daysUntilFriday, 16, 0, 0, 0);
  const msUntilNextFriday = Math.max(60000, nextFriday - estDate);

  setTimeout(async () => {
    try {
      await dispatchExecutiveNewsletter();
      if (finance && typeof finance.dispatchBookkeepingWeeklyDigest === 'function') {
        await finance.dispatchBookkeepingWeeklyDigest(CONFIG, (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m));
      }
    } catch (cronErr) {
      console.error('[Friday Digest Cron Error]:', cronErr.message);
    }
    startFridayNewsletterCron();
  }, msUntilNextFriday);
}

function startMonthEndBookkeepingInventoryCron() {
  setInterval(async () => {
    try {
      const torontoNowStr = new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' });
      const torontoDate = new Date(torontoNowStr);
      const year = torontoDate.getFullYear();
      const month = torontoDate.getMonth();
      const day = torontoDate.getDate();
      const hour = torontoDate.getHours();

      const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
      const periodKey = ('' + (year) + '-' + (String(month + 1).padStart(2, '0')));

      if (day === lastDayOfMonth && hour >= 17 && lastMonthEndDigestPeriod !== periodKey) {
        lastMonthEndDigestPeriod = periodKey;
        if (inventory && typeof inventory.buildBookkeepingInventoryDigest === 'function') {
          const workers = await getCachedWorkers(true);
          const bookkeeperPhones = resolveActivePhonesByRolePill(
            workers,
            roles => roles.some(r => r === 'bookkeeping' || r === 'bookkeeper')
          );
          if (bookkeeperPhones.length > 0) {
            const digest = await inventory.buildBookkeepingInventoryDigest(CONFIG);
            for (const phone of bookkeeperPhones) {
              await sendInternalOpsMessageWindowAware(CONFIG, phone, {
                text: digest,
                alertTitle: ('Month-End Inventory Summary (' + periodKey + ')'),
                alertDetails: 'Automated month-end inventory & valuation digest ready. Reply "month-end" to view full card.',
                requestedBy: 'Titan OS Bookkeeping Rollup'
              });
            }
            console.log('[Month-End Inventory Digest] Dispatched ' + (periodKey) + ' valuation snapshot to ' + (bookkeeperPhones.length) + ' Bookkeeping recipient(s).');
          }
        }
      }
    } catch (eomErr) {
      console.warn('[Month-End Bookkeeping Cron Warning]:', eomErr.message);
    }
  }, 6 * 60 * 60 * 1000);
}

async function dispatchExecutiveNewsletter() {
  console.log('[Newsletter Engine] Compiling Friday Executive Briefing (Executive Leadership Pill)...');
  const [sites, assignments, workers] = await Promise.all([
    getCachedSites(true),
    getCachedOpenAssignments(true),
    getCachedWorkers(true)
  ]);

  const customerSites = sites.filter(
    s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
  );
  const activeBuilds = customerSites.filter(s => s.fields['Workflow Mode'] === 'INSTALLATION').length;
  const nominalMaintenance = customerSites.filter(s => s.fields['Workflow Mode'] === 'MAINTENANCE' && s.fields['Site Status'] !== 'WINTERIZED_CLOSED').length;
  const forgottenReturnables = customerSites.filter(s => {
    const f = s.fields || {};
    const hasItems = (String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' && !f['A-Frames Retrieved']) ||
                     String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';
    return hasItems && (f['Workflow Mode'] === 'MAINTENANCE' || f['Site Status'] === 'OPEN_FOR_PLAY');
  }).length;
  const openTickets = assignments.length;
  let darkMatterContent = '• No actionable field intelligence signals detected this week.';

  if (CONFIG.supabase.url && CONFIG.supabase.serviceRoleKey) {
    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const url = ('' + (CONFIG.supabase.url) + '/rest/v1/' + (CONFIG.supabase.tableDarkMatter) + '?created_at=gte.' + (sevenDaysAgo) + '&order=created_at.desc&limit=50');

      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.supabase.serviceRoleKey,
          'Authorization': ('Bearer ' + (CONFIG.supabase.serviceRoleKey))
        }
      });

      if (res.ok) {
        const rawVault = await res.json();
        if (rawVault && rawVault.length > 0) {
          const chatterContext = rawVault.map(v => ('[' + (v.site_name || 'Fleet') + '] ' + (v.distilled_context || v.raw_text))).join('\n');
          const radarPrompt = (
            'You are the Operations Director for Bounce Padel.\n' +
            'Review the following unstructured field & team pulse notes collected over the past 7 days:\n"""\n' +
            (chatterContext) + '\n"""\n' +
            'Synthesize into a neutral, bulleted FIELD INTELLIGENCE SIGNAL for leadership:\n' +
            '1. Material / Hardware observations (highlight any [MISSING_KIT_ITEM] shortages)\n' +
            '2. Installation friction\n' +
            '3. Inventory or supplier issues\n' +
            '4. Team / Seasonal pressure patterns (keep strictly neutral & non-disciplinary)\n' +
            '5. Technical knowledge gaps\n' +
            'Only report categories with actual evidence. Be concise. No preamble.'
          );

          const aiRes = await callGeminiResilient(CONFIG, {
            contents: [{ role: 'user', parts: [{ text: radarPrompt }] }],
            generationConfig: { temperature: 0.2 }
          }, false);

          if (aiRes && aiRes.ok) {
            const aiData = await aiRes.json();
            const text = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (text) darkMatterContent = text;
          }
        }
      }
    } catch (e) {
      console.error('[Newsletter Engine] Error compiling field signals:', e.message);
    }
  }

  const returnablesLine = forgottenReturnables > 0
    ? ('\n🚨 Completed Courts Awaiting A-Frame/Crate Pickup: ' + (forgottenReturnables))
    : '';

  let leverageSection = '';
  if (metrics && typeof metrics.getTelemetryReport === 'function') {
    const tel = String(metrics.getTelemetryReport() || '').trim();
    if (tel) {
      leverageSection = ('━━━━━━━━━━━━━━━━━━━━\n⚡ *TITAN LEVERAGE METRICS*\n' + (tel.replace(/^.*?\n/, '').trim()) + '\n');
    }
  }

  const msg = '📊 *TITAN OS | WEEKLY EXECUTIVE BRIEFING*\n' +
              '━━━━━━━━━━━━━━━━━━━━\n' +
              '*FLEET CAPACITY*\n' +
              ('🏗️ Active Installs Underway: ' + (activeBuilds) + '\n') +
              ('🎾 Maintained VIP Assets: ' + (nominalMaintenance) + '\n') +
              ('🛠️ Open Fleet Work Orders: ' + (openTickets) + (returnablesLine) + '\n') +
              ('' + (leverageSection)) +
              '━━━━━━━━━━━━━━━━━━━━\n' +
              '🌑 *FIELD INTELLIGENCE SIGNAL (7-Day Exhaust)*\n' +
              ('' + (darkMatterContent) + '\n\n') +
              '_Generated autonomously for Executive Leadership._';

  const fabReport = (inventory && typeof inventory.buildFabricationAndBacklogReport === 'function')
    ? await inventory.buildFabricationAndBacklogReport(CONFIG)
    : null;

  const execTargets = resolveActivePhonesByRolePill(
    workers,
    roles => roles.some(r => r === 'executive leadership')
  );
  const recipients = execTargets.length > 0 ? execTargets : [CONFIG.meta.targetVerifiedPhone];

  for (const phone of recipients) {
    await whatsapp.sendWhatsAppMessage(CONFIG, phone, msg);
    if (fabReport) {
      await whatsapp.sendWhatsAppMessage(CONFIG, phone, fabReport);
    }
  }
}

// ====================================================================
// 4A-KIT. INSTALL KIT BOM CHECKLIST (/INSTALLKIT) + VOICE/VIDEO SIGN-OFF
// ====================================================================

function stripServerJsonFences(raw) {
  return String(raw || '')
    .replace(/^```json\s*/i, '')
    .replace(new RegExp('```\\s*' + RX_END, 'i'), '')
    .trim();
}

function isInstallKitBomFlagged(itemFields = {}) {
  const bomVal = itemFields['Install Kit BOM'];
  if (bomVal === true) return true;
  if (typeof bomVal === 'string') {
    const clean = bomVal.trim().toLowerCase();
    return clean === 'yes' || clean === 'true' || clean === '1';
  }
  return false;
}

async function fetchInstallKitBomItems(config, forceRefresh = false) {
  let records = [];
  if (inventory && typeof inventory.refreshInventoryCache === 'function') {
    try {
      records = await inventory.refreshInventoryCache(config, forceRefresh);
    } catch (err) {
      console.warn('[Install Kit BOM] Inventory cache refresh fallback:', err.message);
    }
  }

  if (!Array.isArray(records) || records.length === 0) {
    try {
      records = await fetchAllAirtableRecords('Inventory');
    } catch (err) {
      console.warn('[Install Kit BOM] Direct Airtable Inventory fetch failed:', err.message);
      records = [];
    }
  }

  return (Array.isArray(records) ? records : [])
    .filter(rec => {
      const f = rec?.fields || {};
      const name = String(f['Item Name'] || f['Name'] || '').trim();
      if (!name) return false;
      const isTurfOrLight = /\b(turf|grass|carpet|led\s+light|flood\s*light|light\s*post|perimeter\s*light|luminaire)\b/i.test(name);
      return isInstallKitBomFlagged(f) && !isTurfOrLight;
    })
    .map(rec => {
      const f = rec.fields || {};
      const name = String(f['Item Name'] || f['Name'] || '').trim();
      const qtyRaw = f['Available'] ?? f['Quantity on hand'] ?? f['Quantity'] ?? 0;
      const qtyNum = Number(qtyRaw);
      const availLabel = Number.isFinite(qtyNum) ? String(qtyNum) : String(qtyRaw || '0');
      const stdBomQty = f['Standard BOM Qty'] ? String(f['Standard BOM Qty']).trim() : null;
      const category = String(f['Category'] || 'Kit Item').trim();
      return {
        id: rec.id,
        name,
        category,
        availLabel,
        stdBomQty,
        isAvailable: Number.isFinite(qtyNum) ? qtyNum > 0 : true
      };
    });
}

async function handleInstallKitCommand({
  config,
  rawText = '',
  allSites = [],
  boundSite = null,
  lookupMaps = null,
  worker = null,
  callerIdentity = null,
  speakerPhone,
  dispatchTarget
}) {
  try {
    const queryArg = String(rawText || '')
      .replace(/^\/?(?:install[-\s]?kit|kit)\b/i, '')
      .trim();

    const targetSite = queryArg
      ? findMatchingSite(allSites, queryArg, boundSite, lookupMaps)
      : boundSite;
    const siteName = targetSite ? getSiteDisplayName(targetSite) : 'Unbound / General Kit';

    const kitItems = await fetchInstallKitBomItems(config, false);

    if (kitItems.length === 0) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '🧰 *TITAN OS | INSTALL KIT BOM*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Target:* ' + siteName + '\n') +
        'No `Inventory` records currently have `Install Kit BOM` set to `Yes`.\n' +
        '_Update `Install Kit BOM = Yes` on your kit items and run `/installkit` again._'
      );
    }

    const lines = kitItems.map((it, idx) => {
      const stockIcon = it.isAvailable ? '•' : '⚠️';
      const bomTag = it.stdBomQty ? (' [BOM: ' + it.stdBomQty + ']') : '';
      const stockNote = it.isAvailable ? (' _(Avail: ' + it.availLabel + ')_') : ' *(0 in stock)*';
      return ('' + (idx + 1) + '. ' + stockIcon + ' *' + it.name + '*' + bomTag + stockNote);
    });

    pendingInstallKitSignoffs.set(speakerPhone, {
      siteId: targetSite?.id || null,
      siteName,
      items: kitItems.map(i => i.name),
      createdAtMs: Date.now()
    });

    const cardText =
      '🧰 *TITAN OS | INSTALL KIT CHECKLIST (' + kitItems.length + ')*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Target:* ' + siteName + '\n\n') +
      lines.join('\n') + '\n' +
      '──────────────────────────────\n' +
      '🎙️ *Sign-Off:* Send a *voice note* or *video* reviewing this checklist to confirm all kit pieces are packed & ready (or call out any missing items).';

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, cardText.slice(0, 4000));
  } catch (err) {
    console.error('[handleInstallKitCommand Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('⚠️ Failed to load Install Kit BOM checklist: ' + err.message)
    );
  }
}

function detectInstallKitBomCheckIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return false;
  if (/\b(create\s+estimate|invoice|assign\s+.*\s+subscriber|who\s+owes|directions?\s+to)\b/i.test(s)) return false;

  const explicitKitPhrase = /\b(install\s*kit|installation\s*kit|hardware\s*kit|kit\s*check|bom\s*check|packing\s*list|kit\s*inventory)\b/i.test(s);
  const partialCheckWithMissing =
    /\b(got\s+(?:all|most|the)|checked\s+(?:the\s+)?(?:box|crate|kit|hardware)|everything\s+is\s+here)\b/i.test(s) &&
    /\b(missing|short\s+on|didn'?t\s+(?:pack|send|include)|no\s+shims|missing\s+shims)\b/i.test(s);

  return explicitKitPhrase || partialCheckWithMissing;
}

async function recordMissingKitItemSignal(config, {
  missingItems = [],
  site = null,
  worker = null,
  callerIdentity = null,
  rawNote = ''
}) {
  try {
    const cleaned = (Array.isArray(missingItems) ? missingItems : [missingItems])
      .map(i => String(i || '').trim())
      .filter(Boolean);
    if (cleaned.length === 0) return false;

    const siteName = site ? getSiteDisplayName(site) : 'Unbound Field Site';
    const speaker = callerIdentity?.name || 'Field Installer';
    const joinedItems = cleaned.join(', ');
    const todayIso = new Date().toISOString().split('T')[0];

    const daPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': todayIso,
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[MISSING_KIT_ITEM] ' + speaker + ' @ ' + siteName + ' — Missing from Install Kit: ' + joinedItems + (rawNote ? ('\nRaw Note: "' + String(rawNote).slice(0, 240) + '"') : ''))
    };
    if (site?.id) daPayload['Sites'] = [site.id];
    if (worker?.id) daPayload['Worker'] = [worker.id];

    await airtableWriteWithAutoDrop('Daily Assignments', daPayload).catch(err => {
      console.warn('[MISSING_KIT_ITEM Daily Assignments Warning]:', err.message);
    });

    if (config?.supabase?.url && config?.supabase?.serviceRoleKey) {
      const url = ('' + (config.supabase.url) + '/rest/v1/' + (config.supabase.tableDarkMatter));
      await fetch(url, {
        method: 'POST',
        headers: {
          'apikey': config.supabase.serviceRoleKey,
          'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          site_name: siteName,
          raw_text: ('[MISSING_KIT_ITEM] ' + speaker + ': ' + String(rawNote || joinedItems).slice(0, 500)),
          distilled_context: ('[MISSING_KIT_ITEM] Install Kit shortage at ' + siteName + ': ' + joinedItems)
        })
      }).catch(err => {
        console.warn('[MISSING_KIT_ITEM Dark Matter Warning]:', err.message);
      });
    }

    return true;
  } catch (err) {
    console.warn('[recordMissingKitItemSignal Error]:', err.message);
    return false;
  }
}

async function handleInstallKitVoiceOrVideoSignoff({
  config,
  audioBuffer = null,
  mimeType = null,
  videoItem = null,
  transcriptHint = '',
  allSites = [],
  boundSite = null,
  lookupMaps = null,
  worker = null,
  callerIdentity = null,
  speakerPhone,
  dispatchTarget
}) {
  try {
    const pending = pendingInstallKitSignoffs.get(speakerPhone);
    const hasFreshPending = Boolean(pending && (Date.now() - pending.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS));
    if (pending && !hasFreshPending) {
      pendingInstallKitSignoffs.delete(speakerPhone);
    }

    const checklistItems = hasFreshPending && Array.isArray(pending.items) && pending.items.length > 0
      ? pending.items
      : (await fetchInstallKitBomItems(config, false)).map(i => i.name);

    const resolvedSite = (hasFreshPending && pending.siteId)
      ? (allSites.find(s => s.id === pending.siteId) || boundSite)
      : boundSite;
    const siteName = resolvedSite
      ? getSiteDisplayName(resolvedSite)
      : (hasFreshPending ? pending.siteName : 'Active Install Kit');

    let fullSignoffPhrase = /\b(?:all\s+(?:of\s+the\s+)?(?:kit\s+)?(?:pieces|items|things|parts)|everything\s+in\s+(?:the\s+|an\s+)?(?:install(?:ation)?\s*)?kit|complete\s+kit|kit\s+is\s+(?:ready|complete|all\s+here)|we\s+have\s+all)\b/i.test(transcriptHint);
    let confirmedItems = [];
    let missingItems = [];
    let spokenSummary = String(transcriptHint || '').trim();

    const mediaPart = audioBuffer && audioBuffer.length > 0
      ? { inline_data: { mime_type: mimeType || 'audio/ogg', data: audioBuffer.toString('base64') } }
      : (videoItem ? buildGeminiMediaPart(videoItem) : null);

    if (config?.gemini?.apiKey && mediaPart) {
      const prompt =
        'You are the Install Kit Sign-Off Auditor for Bounce Padel.\n' +
        'The team member responsible for putting the installation kit together is reviewing the checklist below via voice or video.\n' +
        'Checklist items:\n' + JSON.stringify(checklistItems) + '\n\n' +
        'Rules (Additive Ingestion):\n' +
        '1. Transcribe what the speaker says into `spoken_transcript`.\n' +
        '2. If the speaker actually is NOT talking about an install kit / hardware box / checklist at all (for example asking an unrelated QuickBooks or directions question), set `is_kit_signoff = false`.\n' +
        '3. Otherwise set `is_kit_signoff = true`. If they confirm all items/pieces in the installation kit are present/ready (e.g., "we have all the things in the installation kit" or "everything on the list is here"), set `all_confirmed = true` and list every checklist item in `confirmed_items`.\n' +
        '4. If they confirm specific items/groups, list them in `confirmed_items`.\n' +
        '5. If they mention ANY missing, short, or absent items (whether on the checklist or unlisted like "shims"), list them in `missing_items` and set `all_confirmed = false`.\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "is_kit_signoff": true,\n' +
        '  "spoken_transcript": "string",\n' +
        '  "all_confirmed": true,\n' +
        '  "confirmed_items": ["string"],\n' +
        '  "missing_items": ["string"]\n' +
        '}';

      const aiRes = await callGeminiResilient(config, {
        contents: [{ role: 'user', parts: [{ text: prompt }, mediaPart] }],
        generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
      }, true);

      if (aiRes && aiRes.ok) {
        const aiData = await aiRes.json();
        const rawJson = (aiData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        const parsed = JSON.parse(stripServerJsonFences(rawJson));
        if (parsed.is_kit_signoff === false) {
          return false;
        }
        spokenSummary = String(parsed.spoken_transcript || spokenSummary).trim();
        missingItems = Array.isArray(parsed.missing_items) ? parsed.missing_items.filter(Boolean) : [];
        if (parsed.all_confirmed === true && missingItems.length === 0) {
          fullSignoffPhrase = true;
          confirmedItems = [...checklistItems];
        } else {
          confirmedItems = Array.isArray(parsed.confirmed_items) ? parsed.confirmed_items.filter(Boolean) : [];
        }
      }
    }

    if (fullSignoffPhrase && missingItems.length === 0) {
      confirmedItems = [...checklistItems];
    }

    if (missingItems.length > 0) {
      await recordMissingKitItemSignal(config, {
        missingItems,
        site: resolvedSite,
        worker,
        callerIdentity,
        rawNote: spokenSummary || transcriptHint
      });
    }

    pendingInstallKitSignoffs.delete(speakerPhone);

    const statusLabel = missingItems.length > 0
      ? '🟡 *SIGNED OFF WITH SHORTAGES*'
      : '🟢 *INSTALL KIT SIGNED OFF & READY*';

    const stampNote =
      '[INSTALL KIT SIGN-OFF] ' + (callerIdentity?.name || 'Kit Lead') + ' @ ' + siteName +
      ' | Confirmed: ' + confirmedItems.length + '/' + checklistItems.length +
      (missingItems.length > 0 ? (' | [MISSING_KIT_ITEM]: ' + missingItems.join(', ')) : ' | All Kit Items Confirmed') +
      (spokenSummary ? (' | Note: "' + spokenSummary.slice(0, 220) + '"') : '');

    if (resolvedSite?.id) {
      const prevNote = String(resolvedSite.fields?.['Last Note'] || '');
      await airtableWriteWithAutoDrop('Sites', {
        'Last Note': prevNote ? (stampNote + '\n' + prevNote.slice(0, 750)) : stampNote
      }, resolvedSite.id).catch(() => {});
    } else {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Assignment Type': 'Service',
        'Task Category': 'Logistics',
        'Date': new Date().toISOString().split('T')[0],
        'Status': missingItems.length > 0 ? 'Open' : 'Complete',
        'Priority': missingItems.length > 0 ? 'High' : 'Normal',
        'Notes': stampNote
      }).catch(() => {});
    }

    const lines = [
      '✅ *TITAN OS | INSTALL KIT SIGN-OFF RECORDED*',
      '──────────────────────────────',
      statusLabel,
      '🏟️ *Target:* ' + siteName,
      '👤 *Signed Off By:* ' + (callerIdentity?.name || 'Kit Lead'),
      '📦 *Confirmed Items:* ' + confirmedItems.length + ' / ' + checklistItems.length
    ];
    if (spokenSummary) {
      lines.push('🗣️ *Heard:* "' + spokenSummary.slice(0, 240) + '"');
    }
    if (missingItems.length > 0) {
      lines.push('⚠️ *Missing / Flagged (`[MISSING_KIT_ITEM]`):* ' + missingItems.join(', '));
    }
    lines.push('──────────────────────────────');

    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, lines.join('\n').slice(0, 4000));
    return true;
  } catch (err) {
    console.error('[Install Kit Sign-Off Error]:', err.message);
    return false;
  }
}

async function handleAdditiveInstallKitBomCheck({
  config,
  rawText,
  allSites = [],
  boundSite = null,
  lookupMaps = null,
  worker = null,
  callerIdentity = null,
  dispatchTarget
}) {
  try {
    const targetSite = findMatchingSite(allSites, rawText, boundSite, lookupMaps);
    const siteName = targetSite ? getSiteDisplayName(targetSite) : 'Active Install Kit';

    const kitBomItems = await fetchInstallKitBomItems(config, false);
    const kitBomCatalog = kitBomItems.map(i => i.name);

    let confirmedItems = [];
    let missingListedItems = [];
    let missingUnlistedItems = [];

    if (config?.gemini?.apiKey) {
      const prompt =
        'You are the Additive Install Kit BOM Auditor for Bounce Padel.\n' +
        'Field installer note: "' + String(rawText || '').trim() + '"\n' +
        'Official Install Kit BOM items (Turf and Lights are excluded intentionally): ' + JSON.stringify(kitBomCatalog) + '\n\n' +
        'Rules (Additive Ingestion):\n' +
        '1. Credit every item or group the installer confirms is present ("got all bolts, glue, gaskets" -> list those under confirmed_items; if they say everything in the kit is present, list all Official Install Kit BOM items).\n' +
        '2. Put any missing/short items that match Official Install Kit BOM items into `missing_bom_items`.\n' +
        '3. Put any missing/short items mentioned by the installer that are NOT in Official Install Kit BOM (for example "shims", "plastic shims", "washers", etc.) into `missing_unlisted_items`.\n' +
        '4. Never penalize or reject partial input.\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "confirmed_items": ["string"],\n' +
        '  "missing_bom_items": ["string"],\n' +
        '  "missing_unlisted_items": ["string"]\n' +
        '}';

      const aiRes = await callGeminiResilient(config, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
      }, true);

      if (aiRes && aiRes.ok) {
        const aiData = await aiRes.json();
        const rawJson = (aiData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        const parsed = JSON.parse(stripServerJsonFences(rawJson));
        confirmedItems = Array.isArray(parsed.confirmed_items) ? parsed.confirmed_items.filter(Boolean) : [];
        missingListedItems = Array.isArray(parsed.missing_bom_items) ? parsed.missing_bom_items.filter(Boolean) : [];
        missingUnlistedItems = Array.isArray(parsed.missing_unlisted_items) ? parsed.missing_unlisted_items.filter(Boolean) : [];
      }
    }

    if (confirmedItems.length === 0 && missingListedItems.length === 0 && missingUnlistedItems.length === 0) {
      const mMatch = String(rawText || '').match(/\b(?:missing|short\s+on|need|no)\s+([a-z0-9\s,&/-]{2,60})/i);
      if (mMatch && mMatch[1]) {
        missingUnlistedItems.push(mMatch[1].trim());
      }
    }

    const allMissing = [...new Set([...missingListedItems, ...missingUnlistedItems])];
    if (allMissing.length > 0) {
      await recordMissingKitItemSignal(config, {
        missingItems: allMissing,
        site: targetSite,
        worker,
        callerIdentity,
        rawNote: rawText
      });
    }

    if (targetSite) {
      const prevNote = String(targetSite.fields?.['Last Note'] || '');
      const kitStamp =
        '[INSTALL KIT CHECK] ' + (callerIdentity?.name || 'Installer') +
        (confirmedItems.length > 0 ? (' | Confirmed: ' + confirmedItems.join(', ')) : ' | Kit checked') +
        (allMissing.length > 0 ? (' | [MISSING_KIT_ITEM]: ' + allMissing.join(', ')) : ' | Complete');
      await airtableWriteWithAutoDrop('Sites', {
        'Last Note': prevNote ? (kitStamp + '\n' + prevNote.slice(0, 750)) : kitStamp
      }, targetSite.id).catch(() => {});
    }

    const confirmedBlock = confirmedItems.length > 0
      ? ('✅ *Credited On Site:* ' + confirmedItems.join(', ') + '\n')
      : '✅ *Install Kit Note Logged* _(Turf & Lights tracked separately)_\n';

    const missingBlock = allMissing.length > 0
      ? ('📦 *Shortage Logged for HQ (`[MISSING_KIT_ITEM]`):* ' + allMissing.join(', ') + '\n_Queued cleanly in `Daily Assignments` & Field Intelligence without holding your progress._')
      : '🟢 *Zero Missing Kit Hardware Flagged*';

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '🧰 *TITAN OS | INSTALL KIT BOM CHECK*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Court:* ' + siteName + '\n') +
      confirmedBlock +
      missingBlock
    );

    return { handled: true, confirmedItems, missingItems: allMissing };
  } catch (err) {
    console.error('[Install Kit BOM Check Error]:', err.message);
    return { handled: false };
  }
}

CONFIG.handleInstallKitCommand = handleInstallKitCommand;
CONFIG.handleInstallKitVoiceOrVideoSignoff = handleInstallKitVoiceOrVideoSignoff;
CONFIG.handleAdditiveInstallKitBomCheck = handleAdditiveInstallKitBomCheck;
CONFIG.recordMissingKitItemSignal = recordMissingKitItemSignal;
// === END OF CHUNK 8 OF 12 ===
// === START OF CHUNK 9 OF 12 ===
// ====================================================================
// 4A-PRE. PEER-LOCKED TEAM DISPATCH, JFAB PIPELINE & PRE-WEBHOOK HELPERS
// ====================================================================

const activeLogisticsSwarms = new Map();
const LOGISTICS_SWARM_TTL_MS = 72 * 60 * 60 * 1000;

function pruneExpiredLogisticsSwarms() {
  const now = Date.now();
  for (const [id, entry] of activeLogisticsSwarms.entries()) {
    if (now - (entry.createdAtMs || 0) > LOGISTICS_SWARM_TTL_MS) {
      activeLogisticsSwarms.delete(id);
    }
  }
}

function isFabricationDefectOrSteelIssue(text = '') {
  const s = String(text || '').toLowerCase();
  if (!s) return false;
  return /\b(tabs?|weld(?:s|ed|ing)?|misalign(?:ed|ment)?|holes?\s+(?:off|missing|wrong|don'?t\s+line)|wrong\s+(?:cut|size|length|dimension)|bent\s+(?:post|frame|steel|beam|ring)|warped|gussets?|brackets?|base\s*plates?\s+(?:off|wrong|defect)|re[-\s]?fab(?:ricate)?|fab(?:rication)?\s+(?:defect|issue|error|mistake)|defect(?:ive)?\s+(?:steel|post|frame|mesh|tab|weld)|missing\s+(?:tabs?|welds?|gussets?|brackets?))\b/i.test(s);
}

async function dispatchLogisticsSwarmBroadcast({
  triage,
  rawText,
  allSites,
  boundSite,
  lookupMaps,
  allWorkers,
  callerIdentity,
  speakerPhone,
  dispatchTarget,
  displayBotPhone,
  dM
}) {
  try {
    pruneExpiredLogisticsSwarms();

    const requestedItem = String(triage?.structured_payload?.item || triage?.transcript_en || rawText || '').trim();
    const normalizedItem = requestedItem.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    const blockedGenericSwarmWords = new Set([
      '', 'deliveries', 'delivery', 'delivery receipts', 'templates', 'template',
      'checkout', 'check out', 'unbind', 'status', 'update', 'updates',
      'help', 'test', 'check', 'ok', 'okay', 'thanks', 'thank you', 'yes', 'no',
      'logistics', 'logistics items', 'pulse', 'refresh', 'kit', 'installkit', 'install kit'
    ]);

    if (blockedGenericSwarmWords.has(normalizedItem)) {
      console.warn('[Team Dispatch Guardrail] Blocked generic non-item broadcast: "' + requestedItem + '"');
      return await dM(
        dispatchTarget,
        '📦 *Clarify Dispatch Request:* Tell me what item(s) you need delivered (e.g., *"Need 2 boxes of M8 bolts and silicone at Trounce Court 1"*), send `/installkit` for the Install Kit BOM checklist, or send `/deliveries` to view Meta delivery receipts.'
      );
    }

    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? triage.referenced_site_name
      : null;
    const resolvedSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, boundSite, lookupMaps)
      : boundSite;
    const siteId = resolvedSite ? resolvedSite.id : null;
    const rawPin = whatsapp.lastDroppedCoordinates?.get(speakerPhone) || null;

    const targetSiteName = resolvedSite
      ? getSiteDisplayName(resolvedSite)
      : (rawPin ? ('Field GPS (' + (Number(rawPin.lat).toFixed(5)) + ', ' + (Number(rawPin.lon).toFixed(5)) + ')') : 'Unbound Field Site');

    const isFabDefect = isFabricationDefectOrSteelIssue(requestedItem + ' ' + String(rawText || ''));
    const isMissingKitHardware = /\b(missing\s+from\s+(?:the\s+)?(?:kit|crate|box)|missing\s+shims|short\s+on\s+shims|no\s+shims)\b/i.test(requestedItem + ' ' + String(rawText || ''));
    const gpsNoteSuffix = (!resolvedSite && rawPin) ? ('\nGPS: ' + (rawPin.lat) + ', ' + (rawPin.lon)) : '';
    const defectTag = isFabDefect
      ? '[FAB DEFECT / FIELD REQUEST]'
      : (isMissingKitHardware ? '[MISSING_KIT_ITEM] [FIELD REQUEST]' : '[FIELD REQUEST]');

    if (isMissingKitHardware) {
      recordMissingKitItemSignal(CONFIG, {
        missingItems: [requestedItem],
        site: resolvedSite,
        worker: callerIdentity?.workerRecord || null,
        callerIdentity,
        rawNote: rawText
      }).catch(() => {});
    }

    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': new Date().toISOString().split('T')[0],
      'Status': 'Open',
      'Priority': 'High',
      'Notes': (defectTag + ' ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') at ' + (targetSiteName) + ': ' + (requestedItem) + (gpsNoteSuffix))
    };
    if (siteId) ticketPayload['Sites'] = [siteId];

    const assignment = await airtableWriteWithAutoDrop('Daily Assignments', ticketPayload);

    if (!assignment.success || !assignment.record?.id) {
      return await dM(dispatchTarget, '⚠️ Failed to log dispatch request to the ledger.');
    }
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('logistics_dispatches');

    const ticketId = assignment.record.id;

    const runnerRoles = [
      'logistics',
      'supervisor',
      'inoc',
      'central warehouse',
      'warehouse',
      'inventory'
    ];
    if (isFabDefect) {
      runnerRoles.push('fabrication');
    }

    const swarmRunners = allWorkers.filter(w => {
      if (w.fields?.['Active'] === false) return false;
      const wPhone = String(w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || w.fields?.['Mobile'] || '').replace(/\D/g, '');
      const e164 = wPhone.length === 10 ? ('1' + wPhone) : wPhone;
      if (!e164 || e164 === displayBotPhone) return false;

      const rawRole = w.fields?.['Role'];
      const wRole = Array.isArray(rawRole)
        ? rawRole.join(',').toLowerCase()
        : String(rawRole || '').toLowerCase();

      const isRunner = runnerRoles.some(r => wRole.includes(r));
      const isPinnedToSite = Boolean(siteId && whatsapp.getUserBoundSiteId && (whatsapp.getUserBoundSiteId(e164) === siteId || whatsapp.getUserBoundSiteId(wPhone) === siteId));
      const isRequester = e164 === speakerPhone;

      if (isRequester) return isRunner;
      return isRunner || isPinnedToSite;
    });

    let mapLink = 'Coordinates pending';
    if (resolvedSite) {
      try {
        const c = await whatsapp.resolveCoordinates(CONFIG, memoryCache, resolvedSite, airtableWriteWithAutoDrop);
        if (c) mapLink = ('https://www.google.com/maps/dir/?api=1&destination=' + (c.lat) + ',' + (c.lon));
      } catch (e) {}
    } else if (rawPin) {
      mapLink = ('https://www.google.com/maps/dir/?api=1&destination=' + (rawPin.lat) + ',' + (rawPin.lon));
    }

    const headerBanner = isFabDefect
      ? '🛠️ *FABRICATION DEFECT & FIELD DISPATCH*'
      : '🚚 *FIELD & SHOP DISPATCH*';

    const broadcastMsg = (headerBanner + '\n━━━━━━━━━━━━━━━━━━━━\n📍 *Site:* ' + (targetSiteName) + '\n🗺️ *Routing:* ' + (mapLink) + '\n\n🗣️ *Requested By:* ' + (callerIdentity.name) + '\n📦 *Items:* "' + (requestedItem) + '"\n━━━━━━━━━━━━━━━━━━━━\nTap below to claim this ticket:');

    const buttons = [
      { id: ('CLAIM_LOG_' + (ticketId)), title: 'Claim Ticket' },
      { id: ('DONE_LOG_' + (ticketId)), title: 'Mark Complete' }
    ];

    const recipientNames = [];
    const uniqueTargets = [];
    for (const r of swarmRunners) {
      const p = String(r.fields?.['WhatsApp Number'] || r.fields?.['Phone E164'] || r.fields?.['Phone'] || r.fields?.['Mobile'] || '').replace(/\D/g, '');
      const e164 = p.length === 10 ? ('1' + p) : p;
      if (e164 && !uniqueTargets.includes(e164)) {
        uniqueTargets.push(e164);
        recipientNames.push(r.fields?.['Full Name'] || e164);
      }
    }

    activeLogisticsSwarms.set(ticketId, {
      ticketId,
      targetSiteName,
      requestedItem,
      requesterPhone: speakerPhone,
      requesterName: callerIdentity.name,
      targetPhones: uniqueTargets,
      claimedByName: null,
      claimedByPhone: null,
      completedByName: null,
      createdAtMs: Date.now()
    });

    const pinReminder = (!resolvedSite && !rawPin) ? '\n\n_Tip: Drop a 📍 Location Pin so future tickets automatically bind to your court._' : '';
    const fabNotice = isFabDefect ? '\n🔧 _Fabrication pill included (defect/steel flag detected)._' : '';
    await dM(
      dispatchTarget,
      ('✅ *TITAN OS | FIELD & SHOP DISPATCH*\nTicket logged for *' + (targetSiteName) + '*.\n📣 *Team Notified:* ' + (recipientNames.join(', ') || 'Fleet') + (fabNotice) + (pinReminder))
    );

    const templateAlertTitle = (isFabDefect ? ('Fab Defect — ' + targetSiteName) : ('Field Dispatch — ' + targetSiteName));
    for (const runnerPhone of uniqueTargets) {
      await sendInternalOpsMessageWindowAware(CONFIG, runnerPhone, {
        text: broadcastMsg,
        buttons,
        alertTitle: templateAlertTitle,
        alertDetails: requestedItem,
        requestedBy: callerIdentity.name
      }).catch(err => {
        console.warn('[Team Dispatch Send Warning] ' + (runnerPhone) + ':', err.message);
      });
    }
  } catch (err) {
    console.error('[Team Dispatch Broadcast Error]:', err.message);
    await dM(dispatchTarget, ('⚠️ Error broadcasting team dispatch: ' + (err.message)));
  }
}

function resolveSupplierAndLogisticsContacts(allWorkers = [], allContacts = [], includeFabrication = false) {
  const botDigits = String(CONFIG.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');
  let jfabPhone = cleanEnv(process.env.JFAB_WHATSAPP_PHONE || process.env.SUPPLIER_JFAB_PHONE).replace(/\D/g, '');
  if (jfabPhone.length === 10) jfabPhone = '1' + jfabPhone;

  let jfabName = 'John (JFab)';

  if (!jfabPhone) {
    const jfabWorker = allWorkers.find(w => {
      if (w?.fields?.['Active'] === false) return false;
      const blob = ('' + (w?.fields?.['Full Name'] || '') + ' ' + (w?.fields?.['QBO Vendor Name'] || '') + ' ' + (w?.fields?.['Role'] || '')).toLowerCase();
      return /\bjfab\b|\bpaint\s*shop\b|\bjohn\s+jfab\b/i.test(blob);
    });
    if (jfabWorker) {
      jfabPhone = whatsapp.normalizeE164Phone(jfabWorker.fields?.['WhatsApp Number'] || jfabWorker.fields?.['Phone'] || '');
      jfabName = jfabWorker.fields?.['Full Name'] || jfabName;
    }
  }

  if (!jfabPhone) {
    const jfabContact = allContacts.find(c => {
      const f = c?.fields || {};
      const blob = ('' + (f['Full Name'] || '') + ' ' + (f['Name'] || '') + ' ' + (f['Company'] || '') + ' ' + (f['Notes'] || '')).toLowerCase();
      return /\bjfab\b|\bpaint\s*shop\b/i.test(blob);
    });
    if (jfabContact) {
      jfabPhone = whatsapp.normalizeE164Phone(getContactRawPhone(jfabContact.fields));
      jfabName = jfabContact.fields?.['Full Name'] || jfabContact.fields?.['Name'] || jfabName;
    }
  }

  const pickupStakeholders = new Map();
  if (CONFIG.meta.targetVerifiedPhone) {
    pickupStakeholders.set(CONFIG.meta.targetVerifiedPhone, 'Bob');
  }

  for (const w of allWorkers) {
    if (!w?.fields || w.fields['Active'] === false) continue;
    const fullName = String(w.fields['Full Name'] || '').trim();
    const rolesStr = Array.isArray(w.fields['Role']) ? w.fields['Role'].join(',').toLowerCase() : String(w.fields['Role'] || '').toLowerCase();

    const isCoreStakeholder = /\b(logistics|executive|central warehouse|warehouse)\b/i.test(rolesStr);
    const isFabWhenFlagged = Boolean(includeFabrication && /\bfabrication\b/i.test(rolesStr));
    if (!isCoreStakeholder && !isFabWhenFlagged) continue;

    const p = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || '');
    if (p && p !== botDigits && p !== jfabPhone) {
      pickupStakeholders.set(p, fullName || p);
    }
  }

  return { jfabPhone: jfabPhone || null, jfabName, pickupStakeholders };
}

async function handleSupplierPipelineIntent({
  intent,
  triage,
  rawText,
  mediaUrls = [],
  crateAudit = null,
  allSites,
  allWorkers,
  allContacts,
  boundSite,
  lookupMaps,
  callerIdentity,
  speakerPhone,
  dispatchTarget
}) {
  try {
    const missingItems = Array.isArray(crateAudit?.missing_or_pending_items)
      ? crateAudit.missing_or_pending_items.filter(Boolean)
      : (triage?.structured_payload?.missing_caveats && !/^none$/i.test(String(triage.structured_payload.missing_caveats))
          ? [String(triage.structured_payload.missing_caveats)]
          : []);

    const hasMissingSteelParts = missingItems.length > 0 || (crateAudit ? crateAudit.ready_for_site_pickup === false : false);
    const { jfabPhone, jfabName, pickupStakeholders } = resolveSupplierAndLogisticsContacts(
      allWorkers,
      allContacts,
      intent !== 'SUPPLIER_STEEL_DISPATCH' && hasMissingSteelParts
    );

    const explicitHint = crateAudit?.kit_or_site_label || triage?.referenced_site_name || triage?.structured_payload?.kit_label || null;
    const matchedSite = (explicitHint && !/^(none|null|n\/a|unknown|unspecified kit)$/i.test(String(explicitHint).trim()))
      ? findMatchingSite(allSites, explicitHint, null, lookupMaps)
      : boundSite;

    const kitLabel = matchedSite
      ? getSiteDisplayName(matchedSite)
      : (explicitHint && !/^(none|null|n\/a|unknown)$/i.test(String(explicitHint).trim()) ? String(explicitHint).trim() : 'Standard Court Steel Kit');

    const paintColor = crateAudit?.paint_color || triage?.structured_payload?.paint_color || matchedSite?.fields?.['Steel Color'] || 'As Tagged on Crate';
    const todayIso = new Date().toISOString().split('T')[0];
    const mediaSuffix = mediaUrls.length > 0 ? ('\nMedia: ' + (mediaUrls.join(', '))) : '';

    if (intent === 'SUPPLIER_STEEL_DISPATCH') {
      const notesDetail = triage?.structured_payload?.notes || triage?.transcript_en || rawText || 'Raw court steel en route for paint & crating.';
      const daPayload = {
        'Assignment Type': 'Service',
        'Task Category': 'Logistics',
        'Date': todayIso,
        'Status': 'In Progress',
        'Priority': 'Normal',
        'Notes': ('[SUPPLIER DISPATCH -> JFAB] ' + (callerIdentity.name) + ' departed with ' + (kitLabel) + ' (Color: ' + (paintColor) + '). Notes: ' + (notesDetail) + (mediaSuffix))
      };
      if (matchedSite?.id) daPayload['Sites'] = [matchedSite.id];
      if (callerIdentity?.workerRecord?.id) daPayload['Worker'] = [callerIdentity.workerRecord.id];
      await airtableWriteWithAutoDrop('Daily Assignments', daPayload);

      let supplierPingStatus = '_Add JFab\'s number to Contacts/Workers (with "JFab" in Name/Company) or `JFAB_WHATSAPP_PHONE` in Render to auto-ping John._';
      if (jfabPhone) {
        const jfabTitle = ('Steel En Route for Paint — ' + (kitLabel));
        const jfabDetails = ('Driver: ' + (callerIdentity.name) + ' | Paint Color: ' + (paintColor) + ' | Note: ' + (notesDetail) + (mediaUrls[0] ? (' | Load Photo: ' + (mediaUrls[0])) : ''));
        let sentJfab = { ok: false, reason: 'template pending' };
        if (typeof CONFIG.dispatchColdOpsAlertTemplate === 'function') {
          sentJfab = await CONFIG.dispatchColdOpsAlertTemplate(CONFIG, jfabPhone, {
            alertOrSite: jfabTitle,
            details: jfabDetails,
            requestedBy: callerIdentity.name
          });
        }
        if (!sentJfab?.ok && whatsapp && typeof whatsapp.sendOpsAlertTemplate === 'function') {
          sentJfab = await whatsapp.sendOpsAlertTemplate(CONFIG, jfabPhone, jfabTitle, jfabDetails, mediaUrls[0] || null);
        }
        supplierPingStatus = sentJfab?.ok
          ? ('✅ *Notified Supplier:* ' + (jfabName) + ' (+' + (jfabPhone) + ')')
          : ('⚠️ *Supplier Ping Pending:* ' + (jfabName) + ' (' + (sentJfab?.reason || 'check template') + ')');
      }

      const transitCard =
        '🚛 *SUPPLY CHAIN | STEEL EN ROUTE TO JFAB*\n' +
        '──────────────────────────────\n' +
        ('📦 *Kit / Court:* ' + (kitLabel) + '\n') +
        ('🎨 *Paint Color:* ' + (paintColor) + '\n') +
        ('👤 *Driver:* ' + (callerIdentity.name) + '\n') +
        ('📝 *Note:* ' + (notesDetail) + (mediaUrls[0] ? ('\n📸 *Load:* ' + (mediaUrls[0])) : ''));

      for (const [stakePhone] of pickupStakeholders.entries()) {
        if (stakePhone === speakerPhone || stakePhone === dispatchTarget) continue;
        await sendInternalOpsMessageWindowAware(CONFIG, stakePhone, {
          text: transitCard,
          alertTitle: ('Steel En Route to JFab — ' + kitLabel),
          alertDetails: ('Color: ' + paintColor + ' | Note: ' + notesDetail),
          requestedBy: callerIdentity.name
        }).catch(() => {});
      }

      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        '🚛 *TITAN OS | JFAB PAINT DISPATCH LOGGED*\n' +
        '──────────────────────────────\n' +
        ('📦 *Kit / Court:* ' + (kitLabel) + '\n') +
        ('🎨 *Paint Color:* ' + (paintColor) + '\n') +
        ('' + (supplierPingStatus))
      );
    }

    if (missingItems.length > 0) {
      recordMissingKitItemSignal(CONFIG, {
        missingItems,
        site: matchedSite,
        worker: callerIdentity?.workerRecord || null,
        callerIdentity,
        rawNote: ('JFab Crate Hold: ' + (crateAudit?.spoken_transcript || rawText || ''))
      }).catch(() => {});
    }

    const visibleGroups = Array.isArray(crateAudit?.visible_assemblies) && crateAudit.visible_assemblies.length > 0
      ? crateAudit.visible_assemblies.join(', ')
      : 'Painted Steel Crate';

    const spokenNote = crateAudit?.spoken_transcript || triage?.transcript_en || rawText || 'Crate staged at JFab.';
    const isCompleteForPickup = !hasMissingSteelParts;
    const gateBadge = isCompleteForPickup
      ? '🟢 *READY FOR PICKUP (NO MISSING PARTS FLAGGED)*'
      : '🟡 *HOLD PICKUP — CAVEATS / GALVANIZED PARTS PENDING*';

    const daReadyPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': todayIso,
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[JFAB CRATE GATE] ' + (kitLabel) + ' (' + (paintColor) + ') reported by ' + (callerIdentity.name) + '. Ready=' + (isCompleteForPickup) + '. Visible: ' + (visibleGroups) + '. Caveats: ' + (missingItems.join('; ') || 'None') + '. Audio/Note: "' + (spokenNote) + '"' + (mediaSuffix))
    };
    if (matchedSite?.id) daReadyPayload['Sites'] = [matchedSite.id];
    await airtableWriteWithAutoDrop('Daily Assignments', daReadyPayload);

    const readyCard =
      '🏗️ *TITAN OS | JFAB CRATE READY GATE*\n' +
      '──────────────────────────────\n' +
      ('' + (gateBadge) + '\n') +
      ('📦 *Kit / Court:* ' + (kitLabel) + '\n') +
      ('🎨 *Paint Finish:* ' + (paintColor) + '\n') +
      ('🔩 *Observed Assemblies:* ' + (visibleGroups) + '\n') +
      ('🗣️ *Shop Audio / Note:* "' + (String(spokenNote).slice(0, 260)) + '"\n') +
      (missingItems.length > 0 ? ('⚠️ *Pending / Missing:* ' + (missingItems.join('; ')) + '\n') : '') +
      (mediaUrls[0] ? ('🎥 *Crate Sweep:* ' + (mediaUrls[0]) + '\n') : '') +
      '──────────────────────────────\n' +
      '_Cross-checked against Standard Court Steel BOM._';

    const notifiedList = [];
    for (const [stakePhone, stakeName] of pickupStakeholders.entries()) {
      if (stakePhone === speakerPhone) continue;
      await sendInternalOpsMessageWindowAware(CONFIG, stakePhone, {
        text: readyCard,
        alertTitle: ('JFab Crate Gate — ' + kitLabel + (isCompleteForPickup ? ' (READY)' : ' (HOLD)')),
        alertDetails: (missingItems.length > 0 ? ('Pending: ' + missingItems.join('; ')) : ('Paint: ' + paintColor + ' | ' + String(spokenNote).slice(0, 180))),
        requestedBy: callerIdentity.name
      }).catch(() => {});
      notifiedList.push(stakeName);
    }

    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      ('✅ *Thanks ' + (callerIdentity.name) + '!* Logged *' + (kitLabel) + '* (' + (paintColor) + ') and shared the crate check with Bounce Padel dispatch (' + (notifiedList.join(', ') || 'HQ') + ').')
    );
  } catch (err) {
    console.error('[Supplier Pipeline Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Error logging supplier steel update: ' + (err.message)));
  }
}

CONFIG.routeSupplierMediaIfApplicable = async ({
  currentBatch,
  coldGroundTruth,
  combinedCaptions,
  oracleFileURIs: batchOracleUris,
  uploadMediaToSupabaseVault,
  evaluateSupplierCrateBatch
}) => {
  try {
    const { items, site, worker, dispatchTarget, callerIdentity } = currentBatch;
    const speakerPhone = whatsapp.normalizeE164Phone(callerIdentity?.phone || dispatchTarget);
    const [allSites, allWorkers, allContacts] = await Promise.all([
      getCachedSites(),
      getCachedWorkers(),
      getCachedContacts()
    ]);
    const { jfabPhone } = resolveSupplierAndLogisticsContacts(allWorkers, allContacts, false);

    const isSenderJfab = Boolean(jfabPhone && speakerPhone === jfabPhone) ||
      /\bjfab\b|\bpaint\s*shop\b/i.test('' + (worker?.fields?.['Full Name'] || '') + ' ' + (callerIdentity?.name || ''));

    const captionMentionsJfabDispatch = /\b(jfab|paint\s*shop|bruce\s*county|heading\s+to\s+john|taking.*to\s+john|en\s*route.*paint)\b/i.test(combinedCaptions || '');
    const captionMentionsCrateReady = /\b(painted\s+and\s+crated|crate\s+is\s+ready|ready\s+for\s+pickup|finished\s+painting)\b/i.test(combinedCaptions || '');

    const unboundCrateUpload = Boolean(coldGroundTruth?.is_supplier_crate === true && !site);
    if (!isSenderJfab && !captionMentionsJfabDispatch && !captionMentionsCrateReady && !unboundCrateUpload) {
      return false;
    }

    const uploadedUrls = [];
    for (const item of items) {
      const u = await uploadMediaToSupabaseVault(item);
      if (u) uploadedUrls.push(u);
    }

    const crateAudit = await evaluateSupplierCrateBatch(items, combinedCaptions, batchOracleUris || getActiveOracleURIs());
    const lookupMaps = buildRecordLookupMaps(allSites, allWorkers, allContacts);

    const inferredIntent = (captionMentionsJfabDispatch || (/raw|unpainted/i.test(String(crateAudit?.paint_color || '')) && !isSenderJfab && !captionMentionsCrateReady))
      ? 'SUPPLIER_STEEL_DISPATCH'
      : 'SUPPLIER_CRATE_READY';

    await handleSupplierPipelineIntent({
      intent: inferredIntent,
      triage: null,
      rawText: combinedCaptions,
      mediaUrls: uploadedUrls,
      crateAudit,
      allSites,
      allWorkers,
      allContacts,
      boundSite: site,
      lookupMaps,
      callerIdentity: callerIdentity || { name: isSenderJfab ? 'John (JFab)' : 'Driver' },
      speakerPhone,
      dispatchTarget
    });
    return true;
  } catch (err) {
    console.warn('[Supplier Media Hook Warning]:', err.message);
    return false;
  }
};

// ====================================================================
// 4A. RESTORED FIELD HELPERS: @MENTIONS, HOURS, DRAWS, BLOCKERS & TICKETS
// ====================================================================

function extractDeterministicWeeklyHours(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;
  if (/\b(ar\b|estimate|invoice|court\s*\d|mph|km\/h|degrees|%\b|dollars?|\$)/i.test(s)) return null;

  const explicitMatch =
    s.match(/\b(\d{1,2}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)\b.*\b(this\s+week|weekly|for\s+the\s+week|total|logged|worked)?/i) ||
    s.match(/\b(?:worked|logged|put\s+in|did|have)\s+(\d{1,2}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)?\s+(?:this\s+week|for\s+the\s+week)\b/i) ||
    s.match(/^(\d{1,2}(?:\.\d{1,2})?)\s+(?:this\s+week|for\s+the\s+week)$/i);

  if (!explicitMatch) return null;
  const hrs = parseFloat(explicitMatch[1]);
  if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 110) return null;
  return hrs;
}

async function handleWeeklyHoursSubmission(config, worker, callerIdentity, hoursNum, rawTranscript, dispatchTarget, dM, dB) {
  try {
    if (finance && typeof finance.stageWeeklyHoursPayout === 'function' && worker) {
      const staged = await finance.stageWeeklyHoursPayout(config, {
        worker,
        reportedHours: hoursNum,
        rawMessage: rawTranscript,
        executivePhone: config?.meta?.targetVerifiedPhone,
        workerDispatchTarget: dispatchTarget,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      if (staged) return staged;
    }

    if (finance && typeof finance.handleWeeklyHoursLog === 'function') {
      return await finance.handleWeeklyHoursLog(
        config,
        worker,
        callerIdentity,
        hoursNum,
        rawTranscript,
        dispatchTarget,
        dM,
        dB,
        airtableWriteWithAutoDrop
      );
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const payload = {
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Date': todayIso,
      'Status': 'Open',
      'Priority': 'Normal',
      'Notes': ('[WEEKLY HOURS STAGED] ' + (callerIdentity.name) + ' reported ' + (hoursNum) + ' hrs ("' + String(rawTranscript || '').slice(0, 180) + '"). Pending Payroll review.')
    };
    if (worker?.id) payload['Worker'] = [worker.id];
    await airtableWriteWithAutoDrop('Daily Assignments', payload);

    await notifyRolePillAdditive(
      config,
      memoryCache.workers || [],
      ['payroll'],
      ('⏱️ *WEEKLY HOURS STAGED*\n• *Worker:* ' + (callerIdentity.name) + '\n• *Hours:* *' + (hoursNum) + ' hrs*\n• *Note:* "' + String(rawTranscript || '').slice(0, 140) + '"'),
      [],
      {
        alertTitle: ('Weekly Hours Staged — ' + callerIdentity.name),
        alertDetails: (hoursNum + ' hrs | "' + String(rawTranscript || '').slice(0, 140) + '"'),
        requestedBy: callerIdentity.name
      }
    );

    return await dM(
      dispatchTarget,
      ('⏱️ *TITAN OS | WEEKLY HOURS LOGGED*\n──────────────────────────────\n• *Operative:* ' + (callerIdentity.name) + '\n• *Hours Staged:* *' + (hoursNum) + ' hrs*\n──────────────────────────────\n✅ Queued for weekly Payroll review.')
    );
  } catch (err) {
    console.error('[Weekly Hours Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to stage weekly hours: ' + (err.message)));
  }
}

function extractEarlyCourtPayoutRequest(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;
  const asksDraw = /\b(half\s*(?:a\s*)?court|early\s+(?:draw|payout|pay)|advance\s+on|50%\s+(?:draw|pay|court\s+pay)|partial\s+court\s+pay)\b/i.test(s);
  if (!asksDraw) return null;
  return { rawText: s, fraction: /half|50%/i.test(s) ? 0.5 : 0.5 };
}

async function handleEarlyCourtPayoutRequest(config, worker, callerIdentity, reqObj, allSites, lookupMaps, dispatchTarget, dM, dB) {
  try {
    if (finance && typeof finance.handleEarlyCourtPayout === 'function') {
      return await finance.handleEarlyCourtPayout(
        config,
        worker,
        callerIdentity,
        reqObj,
        allSites,
        dispatchTarget,
        dM,
        dB,
        airtableWriteWithAutoDrop
      );
    }

    const matchedSite = findMatchingSite(allSites, reqObj.rawText, null, lookupMaps);
    const siteLabel = matchedSite ? getSiteDisplayName(matchedSite) : 'Unspecified Court';
    const daPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Date': new Date().toISOString().split('T')[0],
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[EARLY COURT DRAW REQUEST] ' + (callerIdentity.name) + ' requested early/partial payout on ' + (siteLabel) + ': "' + (reqObj.rawText.slice(0, 220)) + '"')
    };
    if (matchedSite?.id) daPayload['Sites'] = [matchedSite.id];
    if (worker?.id) daPayload['Worker'] = [worker.id];
    await airtableWriteWithAutoDrop('Daily Assignments', daPayload);

    await notifyRolePillAdditive(
      config,
      memoryCache.workers || [],
      ['payroll'],
      ('💵 *EARLY COURT DRAW STAGED (APPROVAL REQUIRED)*\n• *Operative:* ' + (callerIdentity.name) + '\n• *Court:* ' + (siteLabel) + '\n• *Request:* "' + (reqObj.rawText.slice(0, 180)) + '"'),
      [],
      {
        alertTitle: ('Early Court Draw — ' + siteLabel),
        alertDetails: reqObj.rawText.slice(0, 180),
        requestedBy: callerIdentity.name
      }
    );

    return await dM(
      dispatchTarget,
      ('💵 *TITAN OS | EARLY DRAW STAGED*\nLogged your draw request for *' + (siteLabel) + '* and routed to Payroll for verification (no duplicate QBO bill auto-posted).')
    );
  } catch (err) {
    console.error('[Early Court Payout Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to stage draw request: ' + (err.message)));
  }
}

function detectFieldSubstrateOrBlockerReport(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/') || s.endsWith('?')) return false;
  if (/\b(how\s+many|what\s+is|directions?\s+to|assign\s+|create\s+estimate|invoice)\b/i.test(s)) return false;

  const hasBlockerSignal =
    /\b(slab\s+is\s+(?:off|out\s+of\s+level|cracked|unlevel|wet|flooded|too\s+high|too\s+low)|high\s+spot|low\s+spot|anchor\s+bolts?\s+(?:hit\s+rebar|sheared|pulling)|concrete\s+(?:spalling|cracked|unlevel)|pre[-\s]*con\s+hold|substrate\s+(?:issue|hold|problem)|blocked\s+from\s+installing|cannot\s+proceed|work\s+stopped|site\s+not\s+ready)\b/i.test(s);

  return hasBlockerSignal;
}

async function handleFieldBlockerOrProgressReport(
  config,
  triage,
  rawText,
  allSites,
  boundSite,
  lookupMaps,
  callerIdentity,
  worker,
  speakerPhone,
  dispatchTarget,
  allWorkers
) {
  try {
    const explicitHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? triage.referenced_site_name
      : null;
    const targetSite = explicitHint
      ? findMatchingSite(allSites, explicitHint, boundSite, lookupMaps)
      : findMatchingSite(allSites, rawText, boundSite, lookupMaps);

    const englishSummary = await translateTextToEnglish(triage?.transcript_en || rawText);
    const siteLabel = targetSite ? getSiteDisplayName(targetSite) : 'Unbound Field Site';

    if (targetSite) {
      const prevNote = String(targetSite.fields?.['Last Note'] || '');
      const stamp = ('[SUBSTRATE / SCOPE HOLD] ' + (callerIdentity.name) + ': ' + (englishSummary));
      await airtableWriteWithAutoDrop('Sites', {
        'Blocker Active': true,
        'Last Note': prevNote ? (stamp + '\n' + prevNote.slice(0, 700)) : stamp
      }, targetSite.id);
      getCachedSites(true).catch(() => {});
    }

    await broadcastAssignableTicket(config, {
      assignmentType: 'Service',
      taskCategory: 'Maintenance',
      priority: 'High',
      site: targetSite,
      allWorkers,
      title: ('Field Substrate / Blocker Hold — ' + (siteLabel)),
      summary: englishSummary,
      requesterLabel: callerIdentity.name,
      excludePhone: speakerPhone
    });

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('🛑 *TITAN OS | FIELD HOLD LOGGED & BROADCAST*\n──────────────────────────────\n🏟️ *Court:* ' + (siteLabel) + '\n📝 *Hold:* "' + (englishSummary.slice(0, 260)) + '"\n──────────────────────────────\n✅ Logged to ledger and broadcast to the *Supervisor* pill.')
    );
  } catch (err) {
    console.error('[Field Blocker Handler Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Failed to log field hold: ' + (err.message)));
  }
}

async function handleReturnablesPickupFlow(triage, rawText, allSites, boundSite, lookupMaps, callerIdentity, dispatchTarget, dM) {
  try {
    const explicitHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? triage.referenced_site_name
      : rawText;
    const targetSite = findMatchingSite(allSites, explicitHint, boundSite, lookupMaps);
    if (!targetSite) {
      return await dM(dispatchTarget, '⚠️ Which site did you retrieve the A-frames or steel crates from? Reply with the court name.');
    }

    const lower = String(rawText || '').toLowerCase();
    const mentionsCrates = /\bcrate|crates\b/i.test(lower);
    const mentionsAFrames = /\ba[-\s]?frame|a[-\s]?frames|frame|frames\b/i.test(lower) || !mentionsCrates;

    const patch = {};
    const clearedItems = [];
    if (mentionsAFrames) {
      patch['A-Frames On Site'] = 'No';
      patch['A-Frames Retrieved'] = true;
      clearedItems.push('A-Frames');
    }
    if (mentionsCrates) {
      patch['Steel Crates On Site'] = 'No';
      clearedItems.push('Steel Crates');
    }

    const prevNote = String(targetSite.fields?.['Last Note'] || '');
    const stamp = ('[RETURNABLES RETRIEVED] ' + (callerIdentity.name) + ' picked up ' + (clearedItems.join(' & ')) + '.');
    patch['Last Note'] = prevNote ? (stamp + '\n' + prevNote.slice(0, 750)) : stamp;

    await airtableWriteWithAutoDrop('Sites', patch, targetSite.id);
    await getCachedSites(true);

    return await dM(
      dispatchTarget,
      ('♻️ *TITAN OS | RETURNABLES CLEARED*\n──────────────────────────────\n🏟️ *Site:* ' + (getSiteDisplayName(targetSite)) + '\n📦 *Retrieved:* ' + (clearedItems.join(' & ')) + '\n👤 *Logged By:* ' + (callerIdentity.name) + '\n──────────────────────────────\n✅ Returnables ledger updated.')
    );
  } catch (err) {
    console.error('[Returnables Pickup Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to update returnables ledger: ' + (err.message)));
  }
}

async function handleMaintenanceTicketCreation(config, triage, rawText, allSites, boundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM) {
  try {
    const explicitHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? triage.referenced_site_name
      : null;
    const targetSite = explicitHint
      ? findMatchingSite(allSites, explicitHint, boundSite, lookupMaps)
      : findMatchingSite(allSites, rawText, boundSite, lookupMaps);

    const siteName = targetSite ? getSiteDisplayName(targetSite) : 'Unbound / General Fleet';
    const rawSched = String(triage?.scheduled_date || triage?.structured_payload?.scheduled_date || '').trim();
    const scheduledDate = CH5_ISO_DATE_RX.test(rawSched) ? rawSched : new Date().toISOString().split('T')[0];
    const englishScope = await translateTextToEnglish(triage?.structured_payload?.scope || triage?.transcript_en || rawText);

    const isOnSiteNow = Boolean(boundSite && targetSite && boundSite.id === targetSite.id && !triage?.scheduled_date);
    const statusVal = isOnSiteNow ? 'In Progress' : 'Open';

    const payload = {
      'Assignment Type': 'Service',
      'Task Category': 'Maintenance',
      'Date': scheduledDate,
      'Status': statusVal,
      'Priority': 'High',
      'Notes': ('[MAINTENANCE TICKET] ' + (callerIdentity.name) + ' (' + (siteName) + '): ' + (englishScope))
    };
    if (targetSite?.id) payload['Sites'] = [targetSite.id];
    if (isOnSiteNow && worker?.id) {
      payload['Worker'] = [worker.id];
      payload['Start Time'] = new Date().toISOString();
    }

    const writeRes = await airtableWriteWithAutoDrop('Daily Assignments', payload);
    const createdId = writeRes?.record?.id || null;
    getCachedOpenAssignments(true).catch(() => {});

    if (!isOnSiteNow && createdId) {
      await broadcastAssignableTicket(config, {
        existingAssignmentId: createdId,
        assignmentType: 'Service',
        taskCategory: 'Maintenance',
        scheduledDate,
        priority: 'High',
        site: targetSite,
        title: ('Maintenance — ' + (siteName)),
        summary: englishScope,
        requesterLabel: callerIdentity.name,
        excludePhone: speakerPhone
      });
    }

    return await dM(
      dispatchTarget,
      '🛠️ *TITAN OS | MAINTENANCE TICKET LOGGED*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Site:* ' + (siteName) + '\n') +
      ('📅 *Scheduled:* ' + (scheduledDate) + '\n') +
      ('🔧 *Scope:* ' + (englishScope.slice(0, 240)) + '\n') +
      ('📋 *Status:* ' + (isOnSiteNow ? ('In Progress (' + callerIdentity.name + ' — Auto-Started On-Site)') : 'Open (Broadcast to Supervisor Pill)') + '\n') +
      '──────────────────────────────\n' +
      '✅ Synced to `Daily Assignments`.'
    );
  } catch (err) {
    console.error('[Maintenance Ticket Creation Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to create maintenance ticket: ' + (err.message)));
  }
}

async function handleAmbientMentionRouting(
  config,
  rawText,
  callerIdentity,
  speakerPhone,
  dispatchTarget,
  allWorkers = [],
  allSites = [],
  lookupMaps = null
) {
  try {
    const s = String(rawText || '').trim();
    if (!s.includes('@')) return { handled: false };
    if (/[a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}/.test(s) && !/(?:^|\s)@[A-Za-z0-9]/.test(s)) {
      return { handled: false };
    }

    const mentionMatch = s.match(/(?:^|\s)@([A-Za-z0-9][A-Za-z0-9_-]{1,30})\b/);
    if (!mentionMatch) return { handled: false };

    const handleRaw = mentionMatch[1].trim();
    const handleLower = handleRaw.toLowerCase();
    const messageBody = s.replace(mentionMatch[0], ' ').replace(/\s+/g, ' ').trim();
    if (!messageBody) return { handled: false };

    const botDigits = String(config?.meta?.botPhoneNumber || '12892217329').replace(/\D/g, '');

    const matchedWorker = (allWorkers || []).find(w => {
      if (!w?.fields || w.fields['Active'] === false) return false;
      const full = String(w.fields['Full Name'] || w.fields['Name'] || '').trim().toLowerCase();
      if (!full) return false;
      const compact = full.replace(/\s+/g, '');
      const first = full.split(/\s+/)[0];
      return first === handleLower || compact === handleLower || full.startsWith(handleLower);
    });

    if (matchedWorker) {
      let wDigits = String(
        matchedWorker.fields['WhatsApp Number'] ||
        matchedWorker.fields['Phone E164'] ||
        matchedWorker.fields['Phone'] ||
        matchedWorker.fields['Mobile'] ||
        ''
      ).replace(/\D/g, '');
      if (wDigits.length === 10) wDigits = '1' + wDigits;

      if (wDigits && wDigits !== botDigits) {
        const wName = matchedWorker.fields['Full Name'] || handleRaw;
        await sendInternalOpsMessageWindowAware(config, wDigits, {
          text: ('📣 *DIRECT PING FROM ' + (callerIdentity.name.toUpperCase()) + '*\n──────────────────────────────\n"' + messageBody + '"'),
          alertTitle: ('Direct Message from ' + callerIdentity.name),
          alertDetails: messageBody,
          requestedBy: callerIdentity.name
        });
        await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          ('✅ Relayed your note directly to *' + wName + '*.')
        );
        return { handled: true };
      }
    }

    const spacedHandle = handleRaw.replace(/([a-zA-Z])(\d)/g, '$1 $2').replace(/[_-]+/g, ' ');
    const customerSites = (allSites || []).filter(
      st => !isExecutiveOrOperationalSite(st) && Boolean(String(st.fields?.['Site Name'] || '').trim())
    );
    const matchedSite = findMatchingSite(customerSites, spacedHandle, null, lookupMaps);

    if (matchedSite) {
      const siteName = getSiteDisplayName(matchedSite);
      const prevNote = String(matchedSite.fields?.['Last Note'] || '');
      const stamp = ('[EXEC NOTE] ' + (callerIdentity.name) + ': "' + messageBody + '"');
      await airtableWriteWithAutoDrop('Sites', {
        'Last Note': prevNote ? (stamp + '\n' + prevNote.slice(0, 750)) : stamp
      }, matchedSite.id);

      const notifiedCrew = [];
      for (const w of (allWorkers || [])) {
        if (!w?.fields || w.fields['Active'] === false) continue;
        let wDigits = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || '').replace(/\D/g, '');
        if (wDigits.length === 10) wDigits = '1' + wDigits;
        if (!wDigits || wDigits === botDigits || wDigits === speakerPhone) continue;

        const boundId = whatsapp.getUserBoundSiteId ? whatsapp.getUserBoundSiteId(wDigits) : null;
        const assignedCrewStr = String(matchedSite.fields?.['Assigned Crew'] || '').toLowerCase();
        const wFirst = String(w.fields['Full Name'] || '').trim().split(/\s+/)[0].toLowerCase();
        if (boundId === matchedSite.id || (wFirst.length >= 3 && assignedCrewStr.includes(wFirst))) {
          await sendInternalOpsMessageWindowAware(config, wDigits, {
            text: ('🏟️ *NOTE ON ' + (siteName.toUpperCase()) + '* _(from ' + (callerIdentity.name) + ')_\n──────────────────────────────\n"' + messageBody + '"'),
            alertTitle: ('Court Note — ' + siteName),
            alertDetails: messageBody,
            requestedBy: callerIdentity.name
          }).catch(() => {});
          notifiedCrew.push(w.fields['Full Name'] || wDigits);
        }
      }

      const relayLine = notifiedCrew.length > 0
        ? (' & relayed to crew (' + notifiedCrew.join(', ') + ')')
        : '';
      await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('✅ Logged note to *' + siteName + '*' + relayLine + '.')
      );
      return { handled: true };
    }

    return { handled: false };
  } catch (err) {
    console.warn('[Ambient @Mention Routing Warning]:', err.message);
    return { handled: false };
  }
}

// Native Meta Graph Webhook Verification (GET /webhook)
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = cleanEnv(req.query['hub.verify_token']);
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token && token === CONFIG.meta.verifyToken) {
    console.log('[Meta Webhook] Verification handshake succeeded.');
    return res.status(200).send(challenge);
  }
  console.warn('[Meta Webhook] Verification rejected — check META_VERIFY_TOKEN.');
  return res.sendStatus(403);
});

// ====================================================================
// 4B. PRE-WEBHOOK SITE UPDATE & MULTI-COURT SITE CREATION HELPERS
// ====================================================================

function recoverSubscriberFromSiteNotes(personQuery, allSites = []) {
  const cleanQ = String(personQuery || '').trim().toLowerCase();
  if (!cleanQ || cleanQ.length < 3 || !Array.isArray(allSites)) return null;

  for (const s of allSites) {
    const note = String(s.fields?.['Last Note'] || '');
    if (!note.includes('[SUBSCRIBER ASSIGNED]')) continue;
    const rx = /([A-Za-z][A-Za-z\s.'-]{1,40}?)\s*\(\+(\d{10,15})\)/g;
    let m;
    while ((m = rx.exec(note)) !== null) {
      const foundName = String(m[1] || '').trim();
      const foundDigits = String(m[2] || '').replace(/\D/g, '');
      const fLower = foundName.toLowerCase();
      if (foundDigits && (fLower === cleanQ || fLower.split(/\s+/).includes(cleanQ) || fLower.includes(cleanQ))) {
        return {
          fullName: foundName,
          rawPhone: ('+' + (foundDigits)),
          phoneE164: foundDigits,
          email: '',
          orgName: ''
        };
      }
    }
  }
  return null;
}

async function trySiteNoteBackedSubscriberFlow({
  instructionText = '',
  speakerPhone,
  dispatchTarget,
  callerIdentity,
  allSites = [],
  allContacts = [],
  lookupMaps = null,
  isAuthorized = false
}) {
  const primaryOutcome = await handleContactCardSubscriberFlow({
    waMessage: null,
    instructionText,
    speakerPhone,
    dispatchTarget,
    callerIdentity,
    allSites,
    allContacts,
    lookupMaps,
    isAuthorized
  });
  if (primaryOutcome?.handled) return primaryOutcome;

  if (!isAuthorized || !instructionText) return { handled: false };
  const s = String(instructionText).trim();
  const assignMatch = s.match(CONV_ASSIGN_RX);
  if (!assignMatch) return { handled: false };

  const personQuery = assignMatch[1].replace(/\b(please|as|a|subscriber|subscribers)\b/gi, '').trim();
  const recoveredCard = recoverSubscriberFromSiteNotes(personQuery, allSites);
  if (!recoveredCard) return { handled: false };

  pendingContactCardBatches.set(speakerPhone, {
    contacts: [recoveredCard],
    updatedAtMs: Date.now()
  });

  return await handleContactCardSubscriberFlow({
    waMessage: null,
    instructionText: assignMatch[2].trim(),
    speakerPhone,
    dispatchTarget,
    callerIdentity,
    allSites,
    allContacts,
    lookupMaps,
    isAuthorized
  });
}

async function handleDynamicSiteUpdate({
  config,
  rawText,
  triage,
  allSites,
  boundSite,
  lookupMaps,
  callerIdentity,
  dispatchTarget,
  sourceTag = 'TEXT UPDATE'
}) {
  try {
    const txt = String(rawText || '').trim();
    const explicitRef = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const activeTargetSite = explicitRef
      ? findMatchingSite(allSites, explicitRef, null, lookupMaps)
      : findMatchingSite(allSites, txt, boundSite, lookupMaps);

    if (!activeTargetSite) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        explicitRef
          ? ('⚠️ Could not match "' + (explicitRef) + '" in `Sites` — skipped update so no bound court was touched.')
          : 'Got it. Which site does this update apply to?'
      );
    }

    const sitesFieldTypes = airtableSchemaCache.sitesFieldTypes || {};
    const protectedColumns = [
      'Site Name', airtableSchemaCache.sitesPrimaryField || 'Site Name', 'Name', 'Court Name', 'Project Name',
      'Current Gate', 'Gate Number', 'Current Gate Rank', 'Completion %', 'Build Readiness Gate',
      'Workflow Mode', 'Site Mode', 'Site Status', 'Deposit Status',
      'WhatsApp Group ID', 'Client Whatsapp Group ID', 'Client WhatsApp Group ID', 'Subscribed Phones',
      'Last Note', 'Last Intent', 'Last Report Time', 'Worker', 'Assigned Workers',
      'Assignment ID', 'Daily Assignments', 'Open Tickets', 'Site Record ID',
      'Current Task ID', 'Current Pulse Report ID', 'Site location', 'Site Location', 'Map Cache',
      'Cleared Milestones', 'Verified Milestones', 'Milestone Timestamps',
      'Milestone Timestamps JSON', 'Reports 2', 'Reports 2 (2)', 'Inbound Messages 2',
      'Technical Docs', 'Latest Video Link', 'ToolKit URL', 'Finance & AR'
    ];

    const knownColumns = new Set([
      'Lights',
      'Maintenance Subscribers',
      'A-Frames On Site',
      'Steel Crates On Site',
      'A-Frames Retrieved'
    ]);

    allSites.forEach(s => {
      if (s.fields) {
        Object.keys(s.fields).forEach(k => {
          if (
            !protectedColumns.includes(k) &&
            !/^(Summary|Headline|Title)\s*\(/i.test(k) &&
            !isComputedAirtableFieldType(sitesFieldTypes[k])
          ) {
            knownColumns.add(k);
          }
        });
      }
    });

    const preExtracted = (triage?.structured_payload && Object.keys(triage.structured_payload).length > 0 && !triage.structured_payload.item)
      ? { ...triage.structured_payload }
      : null;

    let parsed = preExtracted;
    if (!parsed) {
      const extractPrompt = (
        'Extract key-value pairs for Airtable Sites table update:\n"' + (txt) + '"\n' +
        'Known Columns: ' + (JSON.stringify(Array.from(knownColumns))) + '\n' +
        'NEVER extract "Site Name" or rename a court.\n' +
        'For "Lights", you MUST use ONLY one of these exact Airtable Single Select strings:\n' +
        '- "Perimeter Lighting" (when perimeter lighting or perimeter LED kit is mentioned)\n' +
        '- "Yes" (for standard post lights)\n' +
        '- "No" (when no lights are included)\n' +
        'Format other Single Select dropdowns in Title Case and Checkboxes as boolean true/false.\n' +
        'Return JSON strictly matching Known Columns.'
      );
      const geminiRes = await callGeminiResilient(config, {
        contents: [{ role: 'user', parts: [{ text: extractPrompt }] }],
        generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
      }, false);

      if (geminiRes && geminiRes.ok) {
        const data = await geminiRes.json();
        const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawJson) {
          parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());
        }
      }
    }

    if (!parsed || Object.keys(parsed).length === 0) {
      if (/\bperimeter\s*(?:led\s*)?(?:lighting|lights?)(?:\s*kit)?\b/i.test(txt)) {
        parsed = { 'Lights': CANONICAL_LIGHTS_OPTIONS.PERIMETER };
      } else {
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          ('⚠️ Could not extract a valid column change for *' + (getSiteDisplayName(activeTargetSite)) + '*.')
        );
      }
    }

    const normalized = whatsapp.normalizeSitePayload ? whatsapp.normalizeSitePayload(parsed, activeTargetSite) : { ...parsed };

    if (/\bperimeter\s*(?:led\s*)?(?:lighting|lights?)(?:\s*kit)?\b/i.test(txt)) {
      normalized['Lights'] = CANONICAL_LIGHTS_OPTIONS.PERIMETER;
    } else if (normalized['Lights'] !== undefined && normalized['Lights'] !== null) {
      const exactLightOption = normalizeLightsSelectValue(normalized['Lights']);
      if (exactLightOption) {
        normalized['Lights'] = exactLightOption;
      } else {
        delete normalized['Lights'];
      }
    }

    const englishTxt = await translateTextToEnglish(txt);
    const payload = {
      'Last Note': ('[' + (sourceTag) + '] ' + (callerIdentity.name) + ': "' + (englishTxt) + '"'),
      'Last Intent': 'DYNAMIC_SITE_UPDATE'
    };

    for (const [key, value] of Object.entries(normalized)) {
      if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) continue;
      if (
        !protectedColumns.includes(key) &&
        !/^(Summary|Headline|Title)\s*\(/i.test(key) &&
        !isComputedAirtableFieldType(sitesFieldTypes[key])
      ) {
        payload[key] = value;
      }
    }

    const writeResult = await airtableWriteWithAutoDrop('Sites', payload, activeTargetSite.id);
    await getCachedSites(true);
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('sites_updated');

    if (writeResult && writeResult.success) {
      const writtenKeys = Object.keys(writeResult.writtenFields).filter(k => k !== 'Last Note' && k !== 'Last Intent');
      if (writtenKeys.length > 0) {
        const writtenSummary = writtenKeys.map(k => ('' + (k) + ': *' + (writeResult.writtenFields[k]) + '*')).join('\n• ');
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          ('✅ Logged to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger.\n\n*Successfully Updated:*\n• ' + (writtenSummary))
        );
      }
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('⚠️ Logged to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger, but Airtable rejected the specific column updates (Schema mismatch).')
      );
    }

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('❌ Failed to update the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger.')
    );
  } catch (err) {
    console.error('[handleDynamicSiteUpdate Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Failed to update site ledger: ' + (err.message)));
  }
}

function detectConversationalSiteCreationIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return false;
  if (/\b(estimate|quote|proposal|invoice|bill|change\s+order|assign\s+.*\s+subscriber|maintenance\s+ticket)\b/i.test(s)) {
    return false;
  }
  return (
    /^(?:create|add|new|register|set\s*up)\s+(?:a\s+|an\s+|the\s+)?(?:new\s+)?(?:\d+\s+|one\s+|two\s+|three\s+|four\s+|five\s+|six\s+|seven\s+|eight\s+|nine\s+|ten\s+)?(?:new\s+)?(?:court\s*sites?|courts?|sites?)\b/i.test(s) ||
    /\b(?:i'?d\s+like\s+to|i\s+want\s+to|please|can\s+you|let'?s|need\s+to)\s+(?:create|add|register|set\s*up)\s+(?:a\s+|an\s+)?(?:\d+\s+|one\s+|two\s+|three\s+|four\s+|five\s+|six\s+|seven\s+|eight\s+|nine\s+|ten\s+)?(?:new\s+)?(?:court\s*sites?|courts?|sites?)\b/i.test(s)
  );
}

function collectKnownSiteDropdownOptions(allSites = []) {
  const trackedFields = [
    'Manufacturer',
    'Model Type',
    'Steel Color',
    'Turf Color',
    'Turf Supplier',
    'Foundation Type',
    'Workflow Mode',
    'Site Status',
    'Deposit Status',
    'Court Classification'
  ];
  const optionSets = {};
  for (const col of trackedFields) optionSets[col] = new Set();

  for (const s of (Array.isArray(allSites) ? allSites : [])) {
    const f = s?.fields || {};
    for (const col of trackedFields) {
      const val = f[col];
      if (typeof val === 'string' && val.trim()) {
        optionSets[col].add(val.trim());
      }
    }
  }

  const out = {};
  for (const col of trackedFields) {
    out[col] = Array.from(optionSets[col]).slice(0, 30);
  }
  out['Lights'] = ['Yes', 'No', 'Perimeter Lighting'];
  return out;
}

function matchExistingOptionCaseInsensitive(rawVal, allowedList = []) {
  const clean = String(rawVal || '').trim();
  if (!clean) return null;
  const hit = (Array.isArray(allowedList) ? allowedList : []).find(
    opt => String(opt).trim().toLowerCase() === clean.toLowerCase()
  );
  return hit || clean;
}

async function handleConversationalSiteCreation({
  config,
  rawText = '',
  audioBuffer = null,
  mimeType = null,
  allSites = [],
  callerIdentity,
  speakerPhone,
  dispatchTarget,
  isAuthorized = false,
  sourceTag = 'VOICE SITE CREATE'
}) {
  try {
    const pendingGeo = pendingNewSiteRequests.get(speakerPhone) || null;
    if (!isAuthorized && !pendingGeo) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '🔒 Creating new court sites remotely requires *Executive Leadership*, *Supervisor*, *iNOC Manager*, or *Sales* access (field crew can drop an unmapped 📍 Location Pin on-site to register a court).'
      );
    }

    const cleanTrimmed = String(rawText || '').trim();
    if (!audioBuffer && /^yes[.!]?$/i.test(cleanTrimmed)) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '🏟️ Send or speak the new court name(s) and specs now (e.g., *"CREATE SITE: Fairgrounds Yorkdale Court 1"* or voice multiple courts with Manufacturer, Model Type, Colors, Lights, and Year Installed).'
      );
    }

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '🏗️ Extracting court specifications and creating digital twin(s) in Airtable...'
    );

    const primaryField = airtableSchemaCache.sitesPrimaryField || 'Site Name';
    const locationColName = (airtableSchemaCache.sitesFields || []).find(k => k.toLowerCase() === 'site location') || 'Site location';
    const sitesFieldTypes = airtableSchemaCache.sitesFieldTypes || {};
    const knownOptions = collectKnownSiteDropdownOptions(allSites);
    const currentYear = new Date().getFullYear();

    let parsed = null;
    try {
      const extractPrompt =
        'You are Titan OS, the headless ERP architect for Bounce Padel.\n' +
        'Listen to the ENTIRE audio clip (if attached) AND inspect the transcript/text carefully—do not miss details spoken after pauses (such as Year Installed, Lights, Turf Supplier, Deposit Status, or Address).\n' +
        'Extract ALL new court sites requested so each court becomes its own record in the Airtable `Sites` table.\n\n' +
        'Existing Airtable Dropdown Options (match exact spelling/casing whenever possible):\n' +
        JSON.stringify(knownOptions, null, 2) + '\n\n' +
        'Rules:\n' +
        '1. If the user asks for multiple courts (e.g., "Courtland Commons Court 1, Courtland Commons Court 2" or "3 courts at Courtland Commons"), output one object per court in the `sites` array and apply all shared specs (Manufacturer, Model Type, Steel Color, Turf Color, Turf Supplier, Lights, Year Installed, Client Name, Site location, etc.) to every court unless overridden per court.\n' +
        '2. Set `Parent Venue / Complex` to the shared venue/complex name when creating numbered courts (e.g., "Courtland Commons").\n' +
        '3. For `Lights`, output ONLY `"Perimeter Lighting"`, `"Yes"`, or `"No"` (or null if unmentioned).\n' +
        '4. For `Year Installed`, output a 4-digit integer (e.g., 2027) if stated, else null.\n' +
        '5. For `Workflow Mode`, default to `"INSTALLATION"` unless the user explicitly states it is an existing `"MAINTENANCE"` court.\n' +
        '6. For `Site Status`, use `"PLANNING"` for future builds (year > ' + currentYear + ' or unstarted), or `"ACTIVE"` if actively installing now.\n' +
        '7. Leave unmentioned fields as null. Never hallucinate addresses or specs.\n\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "full_transcript": "complete verbatim English transcript",\n' +
        '  "sites": [\n' +
        '    {\n' +
        '      "Site Name": "Exact Court Name",\n' +
        '      "Parent Venue / Complex": null,\n' +
        '      "Client Name": null,\n' +
        '      "Partner": null,\n' +
        '      "Site location": null,\n' +
        '      "Manufacturer": null,\n' +
        '      "Court Classification": null,\n' +
        '      "Model Type": null,\n' +
        '      "Steel Color": null,\n' +
        '      "Turf Color": null,\n' +
        '      "Turf Supplier": null,\n' +
        '      "Lights": null,\n' +
        '      "Foundation Type": null,\n' +
        '      "Year Installed": null,\n' +
        '      "Workflow Mode": "INSTALLATION",\n' +
        '      "Site Status": "PLANNING",\n' +
        '      "Deposit Status": null,\n' +
        '      "Slab Pour Date": null,\n' +
        '      "Notes": null\n' +
        '    }\n' +
        '  ]\n' +
        '}\n\n' +
        (cleanTrimmed ? ('Reference Text / Initial Transcript:\n"' + cleanTrimmed + '"') : 'Extract directly from the attached audio.');

      const parts = [{ text: extractPrompt }];
      if (audioBuffer && audioBuffer.length > 0) {
        parts.push({
          inline_data: {
            mime_type: mimeType || 'audio/ogg',
            data: audioBuffer.toString('base64')
          }
        });
      }

      const aiRes = await callGeminiResilient(config, {
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
      }, false);

      if (aiRes && aiRes.ok) {
        const aiData = await aiRes.json();
        const rawJson = (aiData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        if (rawJson) {
          parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());
        }
      }
    } catch (extractErr) {
      console.warn('[Site Creation Extractor Fallback]:', extractErr.message);
    }

    let requestedSites = Array.isArray(parsed?.sites)
      ? parsed.sites.filter(s => s && String(s['Site Name'] || '').trim().length >= 2)
      : [];

    if (requestedSites.length === 0 && cleanTrimmed) {
      const directMatch = cleanTrimmed.match(/^(?:create\s+site|new\s+site|site)\s*:?\s*(.+)$/i);
      if (directMatch && directMatch[1].trim().length >= 2) {
        requestedSites = [{
          'Site Name': directMatch[1].trim(),
          'Workflow Mode': 'INSTALLATION',
          'Site Status': pendingGeo ? 'ACTIVE' : 'PLANNING'
        }];
      }
    }

    if (requestedSites.length === 0) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '⚠️ I heard your site creation request, but couldn\'t isolate the exact court name(s). Try saying: *"Create two new court sites: Courtland Commons Court 1 and Courtland Commons Court 2..."*'
      );
    }

    const freshSites = await getCachedSites(true);
    const existingNamesLower = new Set(
      (Array.isArray(freshSites) ? freshSites : allSites)
        .filter(s => Boolean(String(s.fields?.['Site Name'] || '').trim()))
        .map(s => getSiteDisplayName(s).trim().toLowerCase())
        .filter(Boolean)
    );

    const allowedCreateColumns = [
      'Parent Venue / Complex',
      'Client Name',
      'Partner',
      'Manufacturer',
      'Court Classification',
      'Model Type',
      'Steel Color',
      'Turf Color',
      'Turf Supplier',
      'Lights',
      'Foundation Type',
      'Year Installed',
      'Workflow Mode',
      'Site Status',
      'Deposit Status',
      'Slab Pour Date',
      'Notes'
    ];

    const createdSummaries = [];
    const skippedDuplicates = [];
    const failedNames = [];
    const fullNoteTranscript = String(parsed?.full_transcript || cleanTrimmed || '').trim();

    for (const item of requestedSites) {
      const siteName = String(item['Site Name'] || '').trim();
      if (!siteName) continue;

      if (existingNamesLower.has(siteName.toLowerCase())) {
        skippedDuplicates.push(siteName);
        continue;
      }

      const payload = {
        [primaryField]: siteName,
        'Workflow Mode': matchExistingOptionCaseInsensitive(item['Workflow Mode'] || 'INSTALLATION', knownOptions['Workflow Mode']),
        'Site Status': matchExistingOptionCaseInsensitive(
          item['Site Status'] || (pendingGeo ? 'ACTIVE' : 'PLANNING'),
          knownOptions['Site Status']
        ),
        'Last Intent': 'CREATE_SITE',
        'Last Note': ('[' + sourceTag + '] ' + (callerIdentity?.name || 'Executive') + ': "' + fullNoteTranscript.slice(0, 420) + '"')
      };

      if (
        (airtableSchemaCache.sitesFields || []).includes('Total Courts') &&
        !isComputedAirtableFieldType(sitesFieldTypes['Total Courts'])
      ) {
        payload['Total Courts'] = 1;
      }

      const explicitLocation = String(item['Site location'] || '').trim();
      if (explicitLocation) {
        payload[locationColName] = explicitLocation;
      } else if (pendingGeo && pendingGeo.lat && pendingGeo.lon) {
        payload[locationColName] = ('' + pendingGeo.lat.toFixed(6) + ', ' + pendingGeo.lon.toFixed(6));
      }

      for (const col of allowedCreateColumns) {
        if (isComputedAirtableFieldType(sitesFieldTypes[col])) continue;
        const rawVal = item[col];
        if (rawVal === null || rawVal === undefined || String(rawVal).trim() === '') continue;

        if (col === 'Lights') {
          const normLight = normalizeLightsSelectValue(rawVal);
          if (normLight) payload['Lights'] = normLight;
        } else if (col === 'Year Installed') {
          const yrMatch = String(rawVal).match(/\b(20\d{2})\b/);
          if (yrMatch) {
            const yrNum = parseInt(yrMatch[1], 10);
            const colType = sitesFieldTypes['Year Installed'];
            payload['Year Installed'] = (colType === 'singleLineText' || colType === 'multilineText')
              ? String(yrNum)
              : yrNum;
          }
        } else if (knownOptions[col] && knownOptions[col].length > 0) {
          payload[col] = matchExistingOptionCaseInsensitive(rawVal, knownOptions[col]);
        } else {
          payload[col] = String(rawVal).trim();
        }
      }

      if (
        !payload['Court Classification'] &&
        payload['Manufacturer'] &&
        (airtableSchemaCache.sitesFields || []).includes('Court Classification') &&
        !isComputedAirtableFieldType(sitesFieldTypes['Court Classification'])
      ) {
        const mfgLower = String(payload['Manufacturer']).toLowerCase();
        if (mfgLower.includes('bpc') || mfgLower.includes('bounce')) {
          payload['Court Classification'] = matchExistingOptionCaseInsensitive('BPC', knownOptions['Court Classification']);
        }
      }

      const writeRes = await airtableWriteWithAutoDrop('Sites', payload);
      if (writeRes?.success) {
        existingNamesLower.add(siteName.toLowerCase());
        if (metrics && metrics.incrementMetric) metrics.incrementMetric('sites_updated');
        const wf = writeRes.writtenFields || payload;
        const specParts = [];
        if (wf['Manufacturer']) specParts.push('Mfg: ' + wf['Manufacturer']);
        if (wf['Model Type']) specParts.push('Model: ' + wf['Model Type']);
        if (wf['Steel Color']) specParts.push('Steel: ' + wf['Steel Color']);
        if (wf['Turf Color'] || wf['Turf Supplier']) {
          specParts.push('Turf: ' + [wf['Turf Color'], wf['Turf Supplier']].filter(Boolean).join(' / '));
        }
        if (wf['Lights']) specParts.push('Lights: ' + wf['Lights']);
        if (wf['Year Installed']) specParts.push('Year: ' + wf['Year Installed']);
        if (wf[locationColName]) specParts.push('Loc: ' + wf[locationColName]);

        createdSummaries.push('• *' + siteName + '*\n  _' + (specParts.join(' | ') || 'Digital twin active') + '_');
      } else {
        failedNames.push(siteName);
      }
    }

    if (createdSummaries.length > 0) {
      pendingNewSiteRequests.delete(speakerPhone);
      await getCachedSites(true);
    }

    const lines = [
      '🏟️ *TITAN OS | NEW SITE' + (createdSummaries.length === 1 ? '' : 'S') + ' REGISTERED*',
      '──────────────────────────────'
    ];
    if (createdSummaries.length > 0) {
      lines.push('✅ *Created (' + createdSummaries.length + '):*\n' + createdSummaries.join('\n'));
    }
    if (skippedDuplicates.length > 0) {
      lines.push('ℹ️ *Already Existed (Skipped):* ' + skippedDuplicates.join(', '));
    }
    if (failedNames.length > 0) {
      lines.push('⚠️ *Failed to Write:* ' + failedNames.join(', '));
    }
    lines.push('──────────────────────────────');
    lines.push('_RAM cache hydrated. Ready for check-ins, specs, subscribers, and BOM deductions._');

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, lines.join('\n'));
  } catch (err) {
    console.error('[handleConversationalSiteCreation Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('⚠️ Failed to create site(s) in Airtable: ' + (err.message))
    );
  }
}
// === END OF CHUNK 9 OF 12 ===
// === START OF CHUNK 10 OF 12 ===
// ====================================================================
// 4C-1. WEBHOOK SUB-CONTROLLERS: INTERACTIVE, LOCATION PIN & MEDIA BURST
// ====================================================================

async function handleWebhookInteractiveAction(ctx) {
  const {
    interactiveButtonId,
    message,
    worker,
    callerIdentity,
    speakerPhone,
    dispatchTarget,
    allSites,
    allWorkers,
    allContacts,
    hasPayrollAccess,
    hasFinanceAccess
  } = ctx;

  if (!interactiveButtonId) return false;

  if (interactiveButtonId.startsWith('CLAIM_ASSIGN_') || interactiveButtonId.startsWith('DONE_ASSIGN_')) {
    await handleBroadcastAssignmentAction(
      interactiveButtonId,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      allSites,
      allWorkers
    );
    return true;
  }

  if (interactiveButtonId.startsWith('RCPT_ACCEPT_') || interactiveButtonId.startsWith('RCPT_COMPANY_')) {
    if (!hasPayrollAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Receipt reimbursement triage requires the *Payroll* role pill.');
      return true;
    }
    if (finance && typeof finance.handleReceiptDecision === 'function') {
      await finance.handleReceiptDecision(
        CONFIG,
        interactiveButtonId,
        dispatchTarget,
        (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
        airtableWriteWithAutoDrop
      );
    }
    return true;
  }

  if (interactiveButtonId.startsWith('QBO_POST_BILLS_') || interactiveButtonId.startsWith('QBO_SKIP_BILLS_')) {
    if (!hasPayrollAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Approving crew payouts and Supplier Bills requires the *Payroll* role pill.');
      return true;
    }
    if (finance && typeof finance.executeApprovedQboPayoutBatch === 'function') {
      await finance.executeApprovedQboPayoutBatch(
        CONFIG,
        interactiveButtonId,
        dispatchTarget,
        (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
        airtableWriteWithAutoDrop
      );
    }
    return true;
  }

  if (interactiveButtonId.startsWith('RENT_CONFIRM_') || interactiveButtonId.startsWith('RENT_SKIP_')) {
    if (!hasPayrollAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Confirming rent receipts requires the *Payroll* role pill.');
      return true;
    }
    if (finance && typeof finance.handleRentDecision === 'function') {
      await finance.handleRentDecision(
        CONFIG,
        interactiveButtonId,
        dispatchTarget,
        (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
        airtableWriteWithAutoDrop
      );
    }
    return true;
  }

  if (interactiveButtonId.startsWith('REPLY_CLIENT_')) {
    const targetClientPhone = interactiveButtonId.replace('REPLY_CLIENT_', '').trim();
    const existing = clientReplySessions.get(speakerPhone) || {};
    const clientLabel = existing.targetPhone === targetClientPhone ? existing.clientName : ('+' + (targetClientPhone));
    const siteLabel = existing.targetPhone === targetClientPhone ? existing.siteName : 'Bounce Padel';

    clientReplySessions.set(speakerPhone, {
      active: true,
      targetPhone: targetClientPhone,
      clientName: clientLabel,
      siteName: siteLabel,
      timestamp: Date.now()
    });

    await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      ('🎙️ *Client Reply Mode Active*\nSend a voice note or text now to reply directly to *' + (clientLabel) + '* (' + (siteLabel) + ') on WhatsApp.\n_Reply "cancel" to exit._')
    );
    return true;
  }

  if (
    interactiveButtonId === 'DRAFT_REPLY' ||
    interactiveButtonId.startsWith('DRAFT_REPLY_') ||
    interactiveButtonId.startsWith('DRAFT_SONLY_') ||
    interactiveButtonId.startsWith('DRAFT_RALL_')
  ) {
    const isReplyAll = interactiveButtonId.startsWith('DRAFT_RALL_');
    const replyTargetEmail = interactiveButtonId
      .replace(/^(?:DRAFT_REPLY_|DRAFT_SONLY_|DRAFT_RALL_|DRAFT_REPLY)/, '')
      .trim()
      .toLowerCase() || null;

    const storedThread = (replyTargetEmail && recentEmailThreadsBySender.get(replyTargetEmail)) || null;
    const existingSession = storedThread ? { ...storedThread } : (draftingSessions.get(speakerPhone) || {});
    const threadCcList = Array.isArray(existingSession.ccList) ? [...existingSession.ccList] : [];
    const activeCcList = isReplyAll ? [...threadCcList] : [];

    draftingSessions.set(speakerPhone, {
      ...existingSession,
      active: true,
      targetEmail: replyTargetEmail || existingSession.targetEmail || null,
      ccList: threadCcList,
      activeCcList,
      lockedUntil: null
    });

    const toLabel = replyTargetEmail || existingSession.targetEmail || 'recipient';
    const suggestedHint = existingSession.suggestedDraft
      ? '\n💡 _Tip: Reply "Send suggested" to send the pre-written draft immediately, or dictate your own._'
      : '';
    const modeBanner = isReplyAll && activeCcList.length > 0
      ? ('🎙️ *Drafting Mode Active (Reply All)*\n*To:* ' + (toLabel) + '\n*CC:* ' + (activeCcList.join(', ')) + '\n\nSend a voice note or text now to draft your reply.' + (suggestedHint))
      : ('🎙️ *Drafting Mode Active' + (threadCcList.length > 0 ? ' (Sender Only)' : '') + '*\n*To:* ' + (toLabel) + (threadCcList.length > 0 ? ('\n_(Original CC excluded — say "Reply all" if you want them copied)_') : '') + '\n\nSend a voice note or text now to draft your reply.' + (suggestedHint));

    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, modeBanner);
    return true;
  }

  if (interactiveButtonId === 'SEND_DRAFTED_EMAIL' || interactiveButtonId === 'SEND_DRAFTED_RALL' || interactiveButtonId.startsWith('SEND_SUGGESTED_')) {
    const quickTargetEmail = interactiveButtonId.startsWith('SEND_SUGGESTED_')
      ? interactiveButtonId.replace('SEND_SUGGESTED_', '').trim().toLowerCase()
      : null;
    const session = (quickTargetEmail && recentEmailThreadsBySender.get(quickTargetEmail))
      ? { ...recentEmailThreadsBySender.get(quickTargetEmail) }
      : draftingSessions.get(speakerPhone);

    if (!session || !(session.draftedBody || session.suggestedDraft)) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Drafting session expired or target email missing.');
      return true;
    }
    if (interactiveButtonId === 'SEND_DRAFTED_RALL' && Array.isArray(session.ccList) && session.ccList.length > 0) {
      session.activeCcList = [...session.ccList];
    }
    await dispatchSessionEmail(CONFIG, session, quickTargetEmail, speakerPhone, dispatchTarget, allContacts);
    return true;
  }

  if (interactiveButtonId.startsWith('CLAIM_LOG_') || interactiveButtonId.startsWith('DONE_LOG_')) {
    const ticketId = interactiveButtonId.split('_').pop();
    const btnTitle = message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || 'Updated Status';
    const isDone = interactiveButtonId.startsWith('DONE_LOG_');
    const statusUpdate = isDone ? 'Complete' : 'In Progress';
    const nowIso = new Date().toISOString();

    try {
      const swarmEntry = activeLogisticsSwarms.get(ticketId) || null;

      if (!isDone && swarmEntry?.claimedByPhone && swarmEntry.claimedByPhone !== speakerPhone) {
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('🔒 *Already Claimed*\n*' + (swarmEntry.claimedByName) + '* already claimed this dispatch for *' + (swarmEntry.targetSiteName) + '* ("' + (swarmEntry.requestedItem) + '"). Stand down — no duplicate run needed.')
        );
        return true;
      }

      let existingNotes = '';
      let existingStartTime = null;
      let directionsStr = '';
      let targetSiteName = swarmEntry?.targetSiteName || 'the site';
      let requesterPhone = swarmEntry?.requesterPhone || null;
      let requestedItemSummary = swarmEntry?.requestedItem || 'logistics request';

      const openAssignments = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + (ticketId) + '\''));

      if (openAssignments.length > 0) {
        const recFields = openAssignments[0].fields || {};
        existingNotes = String(recFields['Notes'] || '');
        existingStartTime = recFields['Start Time'] || null;

        const reqMatch = existingNotes.match(/\[(?:MISSING_KIT_ITEM\]\s*\[)?(?:FAB DEFECT \/ )?FIELD REQUEST\]\s*[^(]+\((\d{10,15})\)\s*at\s*([^:]+):\s*([^\n]+)/i);
        if (reqMatch) {
          requesterPhone = reqMatch[1];
          targetSiteName = reqMatch[2].trim();
          requestedItemSummary = reqMatch[3].trim();
        }

        const siteArr = recFields['Sites'] || recFields['Site'];
        if (Array.isArray(siteArr) && siteArr.length > 0) {
          const boundSite = allSites.find(s => s.id === siteArr[0]);
          if (boundSite) {
            targetSiteName = getSiteDisplayName(boundSite);
            const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, boundSite, airtableWriteWithAutoDrop);
            if (coords) {
              directionsStr = ('\n\n🚗 *Tap to Navigate:*\nhttps://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
            }
          }
        }

        if (!directionsStr) {
          const gpsMatch = existingNotes.match(/GPS:\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i);
          if (gpsMatch) {
            directionsStr = ('\n\n🚗 *Tap to Navigate:*\nhttps://www.google.com/maps/dir/?api=1&destination=' + (gpsMatch[1]) + ',' + (gpsMatch[2]) + '&dir_action=navigate');
          }
        }
      }

      const stampLine = ('[' + (nowIso) + '] ' + (callerIdentity.name) + ' clicked: ' + (btnTitle));
      const updatedNotes = existingNotes ? ('' + (existingNotes) + '\n' + (stampLine)) : stampLine;

      const patchFields = {
        'Status': statusUpdate,
        'Notes': updatedNotes
      };
      if (worker && worker.id) {
        patchFields['Worker'] = [worker.id];
      }
      if (!isDone) {
        if (!existingStartTime) patchFields['Start Time'] = nowIso;
      } else {
        if (!existingStartTime) patchFields['Start Time'] = nowIso;
        patchFields['End Time'] = nowIso;
      }

      await airtableWriteWithAutoDrop('Daily Assignments', patchFields, ticketId);

      if (swarmEntry) {
        if (!isDone) {
          swarmEntry.claimedByName = callerIdentity.name;
          swarmEntry.claimedByPhone = speakerPhone;
        } else {
          swarmEntry.completedByName = callerIdentity.name;
          activeLogisticsSwarms.delete(ticketId);
        }
      }

      const updateMsg = isDone
        ? ('✅ *Dispatch Completed*\nTicket for *' + (targetSiteName) + '* sealed as Complete by ' + (callerIdentity.name) + '. Great job.')
        : ('✅ *Dispatch Claimed*\n' + (callerIdentity.name) + ' is now assigned to the ticket for *' + (targetSiteName) + '*. Drive safe.' + (directionsStr));

      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, updateMsg);

      if (requesterPhone && requesterPhone !== dispatchTarget && requesterPhone !== speakerPhone) {
        const requesterNotice = isDone
          ? ('✅ *Dispatch Completed:*\n' + (callerIdentity.name) + ' has marked your request (*' + (requestedItemSummary) + '*) for *' + (targetSiteName) + '* as Complete.')
          : ('🚚 *Dispatch Update:*\n' + (callerIdentity.name) + ' has claimed your request (*' + (requestedItemSummary) + '*) for *' + (targetSiteName) + '* and is en route.');
        await whatsapp.sendWhatsAppMessage(CONFIG, requesterPhone, requesterNotice).catch(() => {});
      }

      if (swarmEntry && Array.isArray(swarmEntry.targetPhones)) {
        const peerNotice = isDone
          ? ('✅ *Dispatch Completed by ' + (callerIdentity.name) + '*\n📍 *Site:* ' + (targetSiteName) + '\n📦 *Items:* "' + (requestedItemSummary) + '"')
          : ('🔒 *Dispatch Claimed by ' + (callerIdentity.name) + '*\n📍 *Site:* ' + (targetSiteName) + '\n📦 *Items:* "' + (requestedItemSummary) + '"\n_Stand down — ' + (callerIdentity.name) + ' has this run covered._');

        for (const peerPhone of swarmEntry.targetPhones) {
          if (peerPhone === speakerPhone || peerPhone === dispatchTarget || peerPhone === requesterPhone) continue;
          await whatsapp.sendWhatsAppMessage(CONFIG, peerPhone, peerNotice).catch(() => {});
        }
      }
    } catch (e) {
      console.warn('[Team Logistics Claim Error]', e.message);
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Failed to update dispatch ticket status on the ledger.');
    }
    return true;
  }

  if (interactiveButtonId.startsWith('CLAIM_DISPATCH_')) {
    const parts = interactiveButtonId.split('_');
    const assignmentId = parts[2];
    const requesterPhone = parts[3];

    try {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Worker': worker ? [worker.id] : [],
        'Status': 'In Progress'
      }, assignmentId);

      let directionsStr = '';
      let targetSiteName = 'the site';
      const openAssignments = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + (assignmentId) + '\''));

      if (openAssignments.length > 0) {
        const siteArr = openAssignments[0].fields['Sites'] || openAssignments[0].fields['Site'];
        if (siteArr && siteArr.length > 0) {
          const boundSite = allSites.find(s => s.id === siteArr[0]);
          if (boundSite) {
            targetSiteName = getSiteDisplayName(boundSite);
            const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, boundSite, airtableWriteWithAutoDrop);
            if (coords) {
              directionsStr = ('\n\n🚗 *Tap to Navigate:*\nhttps://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
            }
          }
        }
      }
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('✅ *Dispatch Claimed*\n' + (callerIdentity.name) + ' is now the owner of this ticket for ' + (targetSiteName) + '. Drive safe.' + (directionsStr)));

      if (requesterPhone && requesterPhone !== dispatchTarget) {
        await whatsapp.sendWhatsAppMessage(CONFIG, requesterPhone, ('🚚 *Dispatch Update:*\n' + (callerIdentity.name) + ' has accepted your request and is en route to ' + (targetSiteName) + '.'));
      }
    } catch (e) {
      console.warn('[Logistics Claim Error]', e);
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Failed to claim dispatch on the ledger.');
    }
    return true;
  }

  if (interactiveButtonId.startsWith('BIND_SITE_')) {
    pendingCourtSelections.delete(speakerPhone);
    const selectedSiteId = interactiveButtonId.replace('BIND_SITE_', '');
    const selectedSite = allSites.find(s => s.id === selectedSiteId);
    if (selectedSite) {
      await completeSiteBindingFlow(selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone);
    }
    return true;
  }

  if (interactiveButtonId.startsWith('QBO_EMAIL_EST_')) {
    if (!hasFinanceAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
      return true;
    }
    const estId = interactiveButtonId.replace('QBO_EMAIL_EST_', '');
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⏳ Dispatching Estimate PDF via QuickBooks...');
    try {
      const emailRes = await finance.sendQboTransactionEmail(CONFIG, 'estimate', estId);
      if (emailRes) {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '✅ *Estimate Dispatched:*\nOfficial QuickBooks PDF delivered to client.');
      } else {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ QuickBooks could not send email. Verify client email address.');
      }
    } catch (emailErr) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Failed to send estimate email.');
    }
    return true;
  }

  if (interactiveButtonId.startsWith('QBO_EMAIL_INV_')) {
    if (!hasFinanceAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
      return true;
    }
    const invId = interactiveButtonId.replace('QBO_EMAIL_INV_', '');
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⏳ Dispatching Invoice PDF via QuickBooks...');
    try {
      const emailRes = await finance.sendQboTransactionEmail(CONFIG, 'invoice', invId);
      if (emailRes) {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '✅ *Invoice Dispatched:*\nOfficial QuickBooks Invoice delivered to client.');
      } else {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ QuickBooks could not send invoice email.');
      }
    } catch (emailErr) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Failed to send invoice email.');
    }
    return true;
  }

  if (interactiveButtonId.startsWith('QBO_CONVERT_')) {
    if (!hasFinanceAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
      return true;
    }
    const parts = interactiveButtonId.split('_');
    const estimateId = parts[2];
    const percentage = parseFloat(parts[3]) || 100;
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⏳ Converting estimate into active ' + (percentage) + '% invoice...'));

    try {
      const estData = await finance.qboApiRequest(CONFIG, ('/estimate/' + (estimateId)));
      const estimate = estData?.Estimate;
      if (!estimate) {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Could not locate estimate #' + (estimateId) + '.'));
        return true;
      }

      const defaultItemRef = finance.getDefaultQboItemRef
        ? await finance.getDefaultQboItemRef(CONFIG)
        : { value: '1', name: 'Services' };
      const defaultTaxRef = finance.resolveQboTaxCode
        ? await finance.resolveQboTaxCode(CONFIG, true)
        : { value: 'TAX' };

      const invLines = [];
      const estLines = (estimate.Line || []).filter(l => l.DetailType === 'SalesItemLineDetail');

      if (estLines.length > 0) {
        for (const line of estLines) {
          const origAmt = parseFloat(line.Amount) || 0;
          const drawAmt = parseFloat((origAmt * (percentage / 100)).toFixed(2));
          invLines.push({
            Amount: drawAmt,
            DetailType: 'SalesItemLineDetail',
            Description: ('Progress Draw (' + (percentage) + '%) - ' + (line.Description || 'Bounce Padel Court Construction')),
            SalesItemLineDetail: {
              Qty: line.SalesItemLineDetail?.Qty || 1,
              UnitPrice: drawAmt,
              ItemRef: line.SalesItemLineDetail?.ItemRef || { value: String(defaultItemRef.value) },
              TaxCodeRef: line.SalesItemLineDetail?.TaxCodeRef || { value: String(defaultTaxRef.value) }
            }
          });
        }
      } else {
        const totalAmt = parseFloat(estimate.TotalAmt) || 0;
        const drawAmt = parseFloat((totalAmt * (percentage / 100)).toFixed(2));
        invLines.push({
          Amount: drawAmt,
          DetailType: 'SalesItemLineDetail',
          Description: ('Progress Draw (' + (percentage) + '%) against Estimate #' + (estimate.DocNumber || estimate.Id)),
          SalesItemLineDetail: {
            Qty: 1,
            UnitPrice: drawAmt,
            ItemRef: { value: String(defaultItemRef.value) },
            TaxCodeRef: { value: String(defaultTaxRef.value) }
          }
        });
      }

      const nextSeqDocNum = await getNextSequentialQboInvoiceNumber(CONFIG);
      const invPayload = {
        ...(nextSeqDocNum ? { DocNumber: nextSeqDocNum } : {}),
        CustomerRef: { value: String(estimate.CustomerRef.value), name: estimate.CustomerRef.name },
        GlobalTaxCalculation: 'TaxExcluded',
        Line: invLines,
        LinkedTxn: [{ TxnId: estimate.Id, TxnType: 'Estimate' }]
      };
      if (estimate.BillEmail) invPayload.BillEmail = estimate.BillEmail;
      if (estimate.BillAddr) invPayload.BillAddr = estimate.BillAddr;

      const cleanInvPayload = sanitizeOutgoingInvoicePayload(invPayload, {
        isRentInvoice: false,
        allowExplicitDocNumber: Boolean(nextSeqDocNum)
      });

      let invRes = null;
      try {
        invRes = await finance.qboApiRequest(CONFIG, '/invoice', 'POST', cleanInvPayload);
      } catch (docNumCollisionErr) {
        if (cleanInvPayload.DocNumber) {
          console.warn('[QBO Sequential DocNumber Retry] Retrying progress draw without explicit DocNumber:', docNumCollisionErr.message);
          const fallbackPayload = { ...cleanInvPayload };
          delete fallbackPayload.DocNumber;
          invRes = await finance.qboApiRequest(CONFIG, '/invoice', 'POST', fallbackPayload);
        } else {
          throw docNumCollisionErr;
        }
      }

      if ((!invRes || !invRes.Invoice?.Id) && cleanInvPayload.DocNumber) {
        const fallbackPayload = { ...cleanInvPayload };
        delete fallbackPayload.DocNumber;
        invRes = await finance.qboApiRequest(CONFIG, '/invoice', 'POST', fallbackPayload);
      }

      const inv = invRes?.Invoice;
      if (!inv || !inv.Id) {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ QuickBooks rejected the progress draw invoice payload.');
        return true;
      }
      if (metrics && metrics.incrementMetric) metrics.incrementMetric('invoices_generated');

      const invoiceNum = inv.DocNumber || inv.Id || 'Issued';
      const invTotal = inv.TotalAmt ? parseFloat(inv.TotalAmt).toFixed(2) : '0.00';

      const successCard = '🧾 *TITAN OS | PROGRESS DRAW INVOICE ISSUED*\n' +
                          '──────────────────────────────\n' +
                          ('*Invoice:* #' + (invoiceNum) + '\n') +
                          ('*Client:* ' + (estimate.CustomerRef.name) + '\n') +
                          ('*Estimate Ref:* #' + (estimate.DocNumber || estimate.Id) + '\n') +
                          ('*Draw Split:* ' + (percentage) + '%\n') +
                          ('*Total (Inc. Tax):* \x24' + (invTotal) + ' CAD\n') +
                          '──────────────────────────────\n' +
                          '✅ Invoice sealed in QuickBooks Online.';

      const buttons = [{ id: ('QBO_EMAIL_INV_' + (inv.Id)), title: 'Email Invoice' }];
      await whatsapp.sendWhatsAppButtons(CONFIG, dispatchTarget, successCard, buttons);
    } catch (convErr) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, 'Headquarters is finalizing the ledger sync for this invoice.');
    }
    return true;
  }

  if (interactiveButtonId.startsWith('QBO_APPROVE_CO_')) {
    if (!hasFinanceAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
      return true;
    }
    const coEstimateId = interactiveButtonId.replace('QBO_APPROVE_CO_', '');
    try {
      await finance.qboApiRequest(CONFIG, '/estimate?operation=update', 'POST', {
        Id: coEstimateId,
        SyncToken: '0',
        TxnStatus: 'Accepted'
      });
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('✅ *TITAN OS | CHANGE-ORDER SEALED*\nScope approved on QBO Estimate #' + (coEstimateId) + '. Authorized to proceed.'));
    } catch (coApproveErr) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, 'Headquarters is finalizing the change-order ledger sync.');
    }
    return true;
  }

  return false;
}

async function handleWebhookLocationPin(ctx) {
  const {
    message,
    messageId,
    speakerPhone,
    dispatchTarget,
    worker,
    callerIdentity
  } = ctx;

  console.log('[Location Triage] Received pin from ' + (speakerPhone) + ' in thread ' + (dispatchTarget) + '. Triggering reaction...');

  try {
    await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, '📍');
  } catch (e) {
    console.error('[Meta API] Reaction Error:', e.message);
  }
  const userLat = message.location?.latitude;
  const userLon = message.location?.longitude;

  if (!userLat || !userLon) return;

  whatsapp.lastDroppedCoordinates.set(speakerPhone, { lat: userLat, lon: userLon, timestamp: Date.now() });

  let currentSites = [];
  try {
    currentSites = await getCachedSites(true);
  } catch (cacheError) {
    console.error('[Cache Error] Failed to retrieve sites:', cacheError.message);
  }

  const nearby = [];

  for (const s of currentSites) {
    if (isExecutiveOrOperationalSite(s) || !String(s.fields?.['Site Name'] || '').trim()) continue;
    try {
      const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, s, airtableWriteWithAutoDrop);
      if (coords) {
        const dist = whatsapp.haversineDistanceKm(userLat, userLon, coords.lat, coords.lon) * 1000;
        if (dist <= 800) nearby.push({ site: s, distance: dist });
      }
    } catch (geocodeError) {
      console.warn('[Geocoding Error] Failed to resolve coordinates for site ' + (s.id) + ':', geocodeError.message);
    }
  }

  nearby.sort((a, b) => {
    const distDiff = Math.round(a.distance) - Math.round(b.distance);
    if (Math.abs(distDiff) > 5) return distDiff;
    return getSiteDisplayName(a.site).localeCompare(getSiteDisplayName(b.site), undefined, { numeric: true, sensitivity: 'base' });
  });

  if (nearby.length === 1) {
    console.log('[Location Triage] Single site found (' + (getSiteDisplayName(nearby[0].site)) + '). Binding context.');
    pendingCourtSelections.delete(speakerPhone);
    await completeSiteBindingFlow(nearby[0].site, worker, callerIdentity, dispatchTarget, speakerPhone);
  } else if (nearby.length > 1) {
    const candidateRecords = nearby.map(n => {
      n.site.distanceMeters = n.distance;
      return n.site;
    });
    pendingCourtSelections.set(speakerPhone, {
      candidates: candidateRecords,
      timestamp: Date.now()
    });

    if (nearby.length <= 3) {
      console.log('[Location Triage] ' + (nearby.length) + ' sites found within 800m. Dispatching interactive buttons.');
      const buttons = nearby.map((n) => {
        let safeTitle = getSiteDisplayName(n.site).trim();
        if (safeTitle.length > 20) {
          safeTitle = safeTitle.substring(0, 20).trim();
        }
        return {
          id: ('BIND_SITE_' + (n.site.id)),
          title: safeTitle
        };
      });
      await whatsapp.sendWhatsAppButtons(CONFIG, dispatchTarget, '📍 Multiple courts detected within 800m. Select or speak your active court:', buttons);
    } else if (nearby.length <= 10) {
      console.log('[Location Triage] ' + (nearby.length) + ' sites found within 800m. Dispatching Native Interactive List Drawer.');
      const rows = nearby.map((n) => {
        const fullTitle = getSiteDisplayName(n.site).trim();
        const rawGate = replaceGateNumbersWithNames(String(n.site.fields?.['Current Gate'] || n.site.fields?.['Workflow Mode'] || 'Ready'), 'en', n.site);
        const distLabel = (Math.round(n.distance || 0) + 'm • ' + rawGate).slice(0, 72);
        return {
          id: ('BIND_SITE_' + (n.site.id)),
          title: fullTitle,
          fullTitle,
          description: distLabel
        };
      });
      await sendWhatsAppInteractiveList(
        CONFIG,
        dispatchTarget,
        ('📍 *' + (nearby.length) + ' courts detected within 800m.*\nTap the menu below (or reply/speak the court name) to bind your active court:'),
        ('Select Court (' + (nearby.length) + ')'),
        rows,
        'Nearby Courts'
      );
    } else {
      console.log('[Location Triage] ' + (nearby.length) + ' sites found within 800m (>10 Meta list cap). Dispatching numbered prompt.');
      const multiPrompt = whatsapp.buildMultiCourtPrompt
        ? whatsapp.buildMultiCourtPrompt(candidateRecords, 800)
        : ('📍 Multiple courts found within 800m. Reply or speak the court number or name:\n' +
          (candidateRecords.map((s, idx) => ('' + (idx + 1) + '. ' + (getSiteDisplayName(s)) + ' (' + (Math.round(s.distanceMeters || 0)) + 'm)')).join('\n')));
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, multiPrompt);
    }
  } else {
    console.log('[Site Engine] Unmapped location pin dropped at (' + (userLat.toFixed(5)) + ', ' + (userLon.toFixed(5)) + ') by ' + (speakerPhone));

    pendingNewSiteRequests.set(speakerPhone, {
      lat: userLat,
      lon: userLon,
      timestamp: Date.now()
    });

    const promptMsg = '📍 *UNREGISTERED LOCATION DETECTED*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      ('Coordinates: `' + (userLat.toFixed(5)) + ', ' + (userLon.toFixed(5)) + '`\n') +
      'No Bounce Padel courts were located within 800m.\n\n' +
      'Would you like to register this as a *NEW SITE*?\n\n' +
      'Send a *voice note* or *text* with the site name & specs:\n' +
      '*CREATE SITE: [Site Name]*\n' +
      '_(e.g., CREATE SITE: Fairgrounds Yorkdale Court 1 — or voice multiple courts with specs)_';

    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, promptMsg);
  }
}

async function handleWebhookVisualMediaBurst(ctx) {
  const {
    message,
    messageId,
    speakerPhone,
    dispatchTarget,
    displayBotPhone,
    site,
    worker,
    callerIdentity,
    allSites,
    allWorkers,
    allContacts,
    lookupMaps,
    hasFinanceAccess
  } = ctx;

  const mediaObj = message[message.type];
  const mediaId = mediaObj?.id;
  const mimeType = mediaObj?.mime_type || (message.type === 'video' ? 'video/mp4' : 'image/jpeg');

  if (metrics && metrics.incrementMetric) metrics.incrementMetric('photos_processed');

  await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, message.type === 'video' ? '🎥' : '🧾').catch(() => {});

  let mediaBuffer = null;
  let mediaUri = null;

  if (CONFIG.meta.accessToken && mediaId) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    try {
      const metaMediaRes = await fetch(('' + (CONFIG.meta.graphApiUrl) + '/' + (mediaId)), {
        headers: { 'Authorization': ('Bearer ' + (CONFIG.meta.accessToken)) },
        signal: controller.signal
      });
      const metaMediaData = await metaMediaRes.json().catch(() => ({}));
      if (metaMediaRes.ok && metaMediaData?.url) {
        const mediaBufferRes = await fetch(metaMediaData.url, {
          headers: { 'Authorization': ('Bearer ' + (CONFIG.meta.accessToken)) },
          signal: controller.signal
        });
        if (mediaBufferRes.ok) {
          mediaBuffer = Buffer.from(await mediaBufferRes.arrayBuffer());
        }
      }
    } catch (downloadErr) {
      console.warn('[Media Ingress] Download failed/timed out for ' + (mediaId) + ':', downloadErr.message);
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('⚠️ *Media Download Timed Out*\nMeta\'s servers took too long to transfer that ' + (message.type) + '. Please resend it or try a slightly shorter clip.')
      );
      return;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (!mediaBuffer) {
    console.warn('[Media Ingress] Failed to download media buffer for id: ' + (mediaId));
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Could not retrieve that ' + (message.type) + ' from WhatsApp. Please resend it.'));
    return;
  }

  if (mediaBuffer.length > 12 * 1024 * 1024) {
    console.log('[Media Ingress] Large ' + (message.type) + ' (' + ((mediaBuffer.length / (1024 * 1024)).toFixed(1)) + ' MB). Uploading to Gemini File API...');
    mediaUri = await uploadMediaBufferToGeminiFileApi(CONFIG, mediaBuffer, mimeType, ('titan_' + (mediaId)));
    if (mediaUri) {
      console.log('[Media Ingress] Gemini File API ready: ' + (mediaUri));
    } else {
      console.warn('[Media Ingress] Gemini File API upload failed for ' + (mediaId) + '; falling back to inline buffer.');
    }
  }

  const queueKey = ('' + (dispatchTarget) + '_' + (site?.id || 'unbound'));

  if (!whatsapp.mediaDebounceQueues.has(queueKey)) {
    whatsapp.mediaDebounceQueues.set(queueKey, {
      items: [],
      timer: null,
      site,
      worker,
      dispatchTarget,
      callerIdentity
    });
  }

  const queue = whatsapp.mediaDebounceQueues.get(queueKey);
  queue.items.push({
    buffer: mediaBuffer,
    uri: mediaUri,
    mimeType,
    messageId,
    type: message.type,
    caption: mediaObj?.caption || ''
  });

  if (queue.timer) clearTimeout(queue.timer);
  queue.timer = setTimeout(async () => {
    const currentBatch = whatsapp.mediaDebounceQueues.get(queueKey);
    whatsapp.mediaDebounceQueues.delete(queueKey);
    if (!currentBatch || currentBatch.items.length === 0) return;

    console.log('[Batch Engine] Executing analysis on ' + (currentBatch.items.length) + ' files from ' + (dispatchTarget));

    try {
      const hasVideo = currentBatch.items.some(i => i.type === 'video');
      const hasReceiptKeyword = currentBatch.items.some(i => /receipt|expense|costco|depot|gas|fuel|food|lunch|dinner|invoice|hardware|bill|store/i.test(i.caption || ''));

      let isReceipt = hasReceiptKeyword;
      let isScreenshot = false;

      if (!hasVideo && currentBatch.items.length > 0) {
        try {
          const firstImg = currentBatch.items[0];
          const checkPrompt = 'Determine if this image is a paper/digital financial receipt/invoice/store bill, a screenshot of an email/text message, OR a construction/padel court scene. Return JSON strictly: {"is_receipt": boolean, "is_message_screenshot": boolean, "sender_name": "sender\'s name if visible on message screenshot, else null", "sender_email": "sender\'s email address if visible on message screenshot, else null", "cc_emails": ["any CC or secondary email addresses visible on screenshot"], "subject": "email subject if visible, else null", "ocr_text": "extracted text if message screenshot, else null"}';

          const imgPart = firstImg.uri
            ? { file_data: { mime_type: firstImg.mimeType, file_uri: firstImg.uri } }
            : { inline_data: { mime_type: firstImg.mimeType, data: firstImg.buffer.toString('base64') } };

          const checkRes = await callGeminiResilient(CONFIG, {
            contents: [{ role: 'user', parts: [{ text: checkPrompt }, imgPart] }],
            generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
          }, true);

          if (checkRes && checkRes.ok) {
            const checkData = await checkRes.json();
            const parsedCheck = JSON.parse(checkData.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
            if (parsedCheck.is_receipt === true) isReceipt = true;
            if (parsedCheck.is_message_screenshot === true) isScreenshot = true;

            if (isScreenshot) {
              const extractedOcr = String(parsedCheck.ocr_text || '');
              const selfEmail = String(CONFIG?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
              let resolvedTargetEmail = parsedCheck.sender_email ? String(parsedCheck.sender_email).trim().toLowerCase() : null;

              if (!resolvedTargetEmail) {
                const ocrEmailMatch = extractedOcr.match(/([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
                if (ocrEmailMatch && ocrEmailMatch[1].toLowerCase() !== selfEmail) {
                  resolvedTargetEmail = ocrEmailMatch[1].toLowerCase();
                }
              }

              const extractedScreenshotCc = extractEmailsClean(parsedCheck.cc_emails).filter(
                addr => addr && addr !== resolvedTargetEmail && addr !== selfEmail
              );

              let candidateName = parsedCheck.sender_name ? String(parsedCheck.sender_name).trim() : '';
              if (!candidateName) {
                const greetingMatch = extractedOcr.match(/\b(?:From:|Hi|Hello|Dear|Hey)\s+([A-Z][a-z]{2,20})\b/);
                if (greetingMatch) candidateName = greetingMatch[1];
              }

              let matchedContactLabel = null;
              if (!resolvedTargetEmail && candidateName && allContacts.length > 0) {
                const lowerName = candidateName.toLowerCase();
                const matches = allContacts.filter(c => {
                  const f = c.fields || {};
                  const full = String(f['Full Name'] || f['Contact Name'] || f['Name'] || f['First Name'] || '').toLowerCase();
                  const email = String(f['Email'] || '').trim();
                  return email && (full === lowerName || full.split(/\s+/).includes(lowerName) || full.includes(lowerName));
                });

                if (matches.length >= 1) {
                  resolvedTargetEmail = String(matches[0].fields['Email']).trim().toLowerCase();
                  matchedContactLabel = matches[0].fields['Full Name'] || matches[0].fields['First Name'] || candidateName;
                  console.log('[Sales Engine] Auto-matched screenshot contact "' + (candidateName) + '" -> ' + (resolvedTargetEmail));
                }
              }

              let salesTicketId = null;
              try {
                const assignmentPayload = {
                  'Assignment Type': 'Sales',
                  'Date': new Date().toISOString().split('T')[0],
                  'Status': 'Open',
                  'Priority': 'High',
                  'Notes': ('[COMMERCIAL LEAD - SCREENSHOT INGESTION] Follow up required.' + (resolvedTargetEmail ? ('\nMatched Contact: ' + (matchedContactLabel || candidateName || '') + ' (' + (resolvedTargetEmail) + ')') : '') + (extractedScreenshotCc.length > 0 ? ('\nCC: ' + (extractedScreenshotCc.join(', '))) : '') + '\n\nExtracted Text:\n' + (extractedOcr.slice(0, 500)) + '...')
                };

                const createdAssign = await airtableWriteWithAutoDrop('Daily Assignments', assignmentPayload);
                salesTicketId = createdAssign?.record?.id || null;
                console.log('[Sales Engine] Autonomous Sales Assignment created (' + (salesTicketId || 'untracked') + ') from screenshot ingestion by ' + (speakerPhone) + '.');

                if (salesTicketId) {
                  broadcastAssignableTicket(CONFIG, {
                    existingAssignmentId: salesTicketId,
                    assignmentType: 'Sales',
                    taskCategory: 'Sales',
                    priority: 'High',
                    allWorkers,
                    title: ('Screenshot Lead' + (matchedContactLabel || candidateName ? (': ' + (matchedContactLabel || candidateName)) : '')),
                    summary: extractedOcr.slice(0, 380),
                    requesterLabel: ('' + (callerIdentity.name) + ' (Screenshot)'),
                    excludePhone: speakerPhone
                  }).catch(bErr => console.warn('[Screenshot Sales Broadcast Warning]:', bErr.message));
                }
              } catch (assignErr) {
                console.error('[Sales Engine] Failed to create Daily Assignment from screenshot:', assignErr.message);
              }

              const draftSubject = parsedCheck.subject
                ? (String(parsedCheck.subject).startsWith('Re:') ? String(parsedCheck.subject) : ('Re: ' + (parsedCheck.subject)))
                : 'Re: Bounce Padel Commercial Inquiry';

              const screenshotSession = {
                active: false,
                context: extractedOcr,
                subject: draftSubject,
                targetEmail: resolvedTargetEmail,
                ccList: extractedScreenshotCc,
                activeCcList: [],
                salesTicketId: salesTicketId,
                draftedBody: null,
                lockedUntil: null
              };

              draftingSessions.set(speakerPhone, screenshotSession);
              if (resolvedTargetEmail) {
                recentEmailThreadsBySender.set(resolvedTargetEmail, screenshotSession);
              }

              const buttons = extractedScreenshotCc.length > 0 && resolvedTargetEmail
                ? [
                    { id: ('DRAFT_SONLY_' + (resolvedTargetEmail)), title: 'Reply Sender' },
                    { id: ('DRAFT_RALL_' + (resolvedTargetEmail)), title: ('Reply All (+' + (extractedScreenshotCc.length) + ')') }
                  ]
                : [{
                    id: resolvedTargetEmail ? ('DRAFT_REPLY_' + (resolvedTargetEmail)) : 'DRAFT_REPLY',
                    title: 'Draft Reply'
                  }];

              if (salesTicketId && buttons.length < 3) {
                buttons.push({ id: ('CLAIM_ASSIGN_' + (salesTicketId)), title: 'Claim Lead' });
              }

              const matchLine = resolvedTargetEmail
                ? ('\n📇 *Matched Contact:* ' + (matchedContactLabel ? ('' + (matchedContactLabel) + ' (' + (resolvedTargetEmail) + ')') : resolvedTargetEmail) + (extractedScreenshotCc.length > 0 ? ('\n👥 *CC:* ' + (extractedScreenshotCc.join(', '))) : ''))
                : '';

              await whatsapp.sendWhatsAppButtons(
                CONFIG,
                dispatchTarget,
                ('📸 *TITAN OS | MESSAGE SCREENSHOT DETECTED*\n──────────────────────────────\nWould you like to draft a professional reply or claim this lead?' + (matchLine) + '\n\n_Note: A Sales ticket has been logged & broadcast to the Sales pill._'),
                buttons
              );
              return;
            }
          }
        } catch (e) {
          console.warn('[Batch Triage] Fast visual classifier bypassed:', e.message);
        }
      }

      if (!hasVideo && isReceipt && finance && finance.handleReceiptUpload) {
        await finance.handleReceiptUpload(
          CONFIG,
          currentBatch,
          dispatchTarget,
          (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
          callerIdentity,
          airtableWriteWithAutoDrop,
          (cfg, target, bodyText, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, bodyText, btns)
        );
        return;
      }

      // Zero-UI Install Kit Sign-Off via Video or Photo after /installkit
      const pendingKitForMedia = pendingInstallKitSignoffs.get(speakerPhone);
      if (pendingKitForMedia && (Date.now() - pendingKitForMedia.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS)) {
        const latestVidForKit = getLatestVideoItemFromBatch(currentBatch.items);
        const combinedKitCaption = currentBatch.items.map(i => i.caption).filter(Boolean).join(' | ');
        const kitMediaSignedOff = await handleInstallKitVoiceOrVideoSignoff({
          config: CONFIG,
          audioBuffer: null,
          mimeType: null,
          videoItem: latestVidForKit ? latestVidForKit.item : currentBatch.items[0],
          transcriptHint: combinedKitCaption,
          allSites,
          boundSite: currentBatch.site || site,
          lookupMaps,
          worker,
          callerIdentity,
          speakerPhone,
          dispatchTarget
        });
        if (kitMediaSignedOff) return;
      } else if (pendingKitForMedia) {
        pendingInstallKitSignoffs.delete(speakerPhone);
      }

      const liveBoundId = whatsapp.getUserBoundSiteId
        ? (whatsapp.getUserBoundSiteId(dispatchTarget) || whatsapp.getUserBoundSiteId(speakerPhone))
        : null;
      if (!currentBatch.site && liveBoundId) {
        const freshSites = await getCachedSites();
        currentBatch.site = freshSites.find(s => s.id === liveBoundId) || null;
      }

      if (!currentBatch.site) {
        const combinedCaptionHint = currentBatch.items.map(i => i.caption).filter(Boolean).join(' ').trim();
        if (combinedCaptionHint.length >= 3) {
          const captionSiteMatch = findMatchingSite(allSites, combinedCaptionHint, null, lookupMaps);
          if (captionSiteMatch) {
            currentBatch.site = captionSiteMatch;
            hydrateUserSiteMap(speakerPhone, captionSiteMatch.id);
          }
        }
      }

      if (hasVideo && !currentBatch.site) {
        const latestVidHit = getLatestVideoItemFromBatch(currentBatch.items);
        if (latestVidHit) {
          const registeredNames = allSites
            .filter(s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim()))
            .map(s => getSiteDisplayName(s))
            .filter(Boolean);
          const vidSpeech = await extractVideoVisualAndSpokenIntent(CONFIG, latestVidHit.item, registeredNames, currentBatch.site);
          if (vidSpeech?.has_spoken_voice && vidSpeech?.spoken_transcript_en) {
            latestVidHit.item.caption = (latestVidHit.item.caption ? (latestVidHit.item.caption + ' | ') : '') + ('[Spoken in Video]: ' + vidSpeech.spoken_transcript_en);
            if (vidSpeech.is_pure_command_query) {
              const cmdIntent = vidSpeech.command_intent;
              if (cmdIntent === 'NAVIGATION_QUERY') {
                return await sendSiteDirectionsCard(CONFIG, vidSpeech.spoken_transcript_en, vidSpeech.referenced_site_name, allSites, currentBatch.site, lookupMaps, dispatchTarget);
              }
              if (cmdIntent === 'COURT_SPECS_QUERY') {
                return await handleCourtSpecsQuery(CONFIG, vidSpeech.spoken_transcript_en, vidSpeech.referenced_site_name, currentBatch.site, dispatchTarget);
              }
              if (cmdIntent === 'READINESS_QUERY' && vidSpeech.referenced_site_name) {
                return await evaluateVirtualSiteReadiness(CONFIG, vidSpeech.referenced_site_name, dispatchTarget);
              }
              if (cmdIntent === 'QBO_ANALYST_QUERY' && hasFinanceAccess && finance?.handleQboExecutiveQuery) {
                return await finance.handleQboExecutiveQuery(CONFIG, vidSpeech.spoken_transcript_en, dispatchTarget, (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m), callerIdentity);
              }
              if (cmdIntent === 'LEDGER_QUERY') {
                return await executeLedgerQuery(CONFIG, vidSpeech.spoken_transcript_en, dispatchTarget);
              }
              if (cmdIntent === 'LOGISTICS_DISPATCH') {
                return await dispatchLogisticsSwarmBroadcast({
                  triage: { referenced_site_name: vidSpeech.referenced_site_name, transcript_en: vidSpeech.spoken_transcript_en },
                  rawText: vidSpeech.spoken_transcript_en,
                  allSites,
                  boundSite: currentBatch.site,
                  lookupMaps,
                  allWorkers,
                  callerIdentity,
                  speakerPhone,
                  dispatchTarget,
                  displayBotPhone,
                  dM: (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m)
                });
              }
            }
            if (!currentBatch.site && vidSpeech.referenced_site_name) {
              const spokenSiteMatch = findMatchingSite(allSites, vidSpeech.referenced_site_name, null, lookupMaps);
              if (spokenSiteMatch) {
                currentBatch.site = spokenSiteMatch;
                hydrateUserSiteMap(speakerPhone, spokenSiteMatch.id);
              }
            }
          }
        }
      }

      if (!currentBatch.site) {
        const existingPending = pendingUnboundMediaBatches.get(speakerPhone);
        const mergedItems = existingPending && (Date.now() - existingPending.timestamp <= UNBOUND_MEDIA_TTL_MS)
          ? [...existingPending.batch.items, ...currentBatch.items]
          : [...currentBatch.items];

        pendingUnboundMediaBatches.set(speakerPhone, {
          timestamp: Date.now(),
          batch: {
            ...currentBatch,
            items: mergedItems
          }
        });

        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('📍 *SITE CONTEXT REQUIRED*\nBuffered *' + (mergedItems.length) + '* media file(s) in RAM for 10 minutes.\n\nDrop a 📍 *WhatsApp Location Pin* on-site (or reply *"Check into [Court Name]"*), and I will apply your upload automatically—no need to re-upload.')
        );
        return;
      }

      await runForensicMediaBatch(currentBatch);
    } catch (batchErr) {
      console.error('[Batch Engine Error]:', batchErr.message);
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Media batch encountered a temporary error: ' + (batchErr.message)));
    }
  }, 3500);
}
// === END OF CHUNK 10 OF 12 ===
// === START OF CHUNK 11 OF 12 ===
// ====================================================================
// 4C-2. WEBHOOK SUB-CONTROLLERS: VOICE TRIAGE, TEXT ROUTER & POST /WEBHOOK
// ====================================================================

async function handleWebhookVoiceMemo(ctx) {
  const {
    message,
    messageId,
    speakerPhone,
    dispatchTarget,
    displayBotPhone,
    site,
    worker,
    callerIdentity,
    allSites,
    allWorkers,
    allContacts,
    lookupMaps,
    hasFinanceAccess,
    hasInventoryAccess,
    hasBookkeepingAccess,
    canAssignSubscribers,
    send3Arg
  } = ctx;

  const audioObj = message[message.type];
  const mediaId = audioObj?.id;
  const mimeType = audioObj?.mime_type || 'audio/ogg';
  const dM = (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m);
  const dB = (cfg, t, m, b) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, t, m, b);

  if (metrics && metrics.incrementMetric) metrics.incrementMetric('voice_memos_processed');

  try {
    await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, '🎙️');
  } catch (e) {}

  let audioBuffer = null;
  if (CONFIG.meta.accessToken && mediaId) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    try {
      const mediaRes = await fetch(('' + (CONFIG.meta.graphApiUrl) + '/' + (mediaId)), {
        headers: { 'Authorization': ('Bearer ' + (CONFIG.meta.accessToken)) },
        signal: controller.signal
      });
      const mediaData = await mediaRes.json().catch(() => ({}));
      if (mediaRes.ok && mediaData?.url) {
        const audioRes = await fetch(mediaData.url, {
          headers: { 'Authorization': ('Bearer ' + (CONFIG.meta.accessToken)) },
          signal: controller.signal
        });
        if (audioRes.ok) {
          audioBuffer = Buffer.from(await audioRes.arrayBuffer());
        }
      }
    } catch (audioDlErr) {
      console.warn('[Audio Ingress] Download warning for ' + (mediaId) + ':', audioDlErr.message);
      return await dM(dispatchTarget, '⚠️ Could not download voice note from WhatsApp. Please resend.');
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (!audioBuffer || audioBuffer.length === 0) {
    return await dM(dispatchTarget, '⚠️ Empty audio clip received. Please try recording your voice note again.');
  }

  const activeDraftSession = draftingSessions.get(speakerPhone);
  if (activeDraftSession && (activeDraftSession.active || (activeDraftSession.lockedUntil && Date.now() < activeDraftSession.lockedUntil))) {
    return await executeDraftingMode(CONFIG, null, audioBuffer, mimeType, activeDraftSession, speakerPhone, dispatchTarget, allContacts);
  }

  const activeClientReply = clientReplySessions.get(speakerPhone);
  if (activeClientReply && activeClientReply.active && Date.now() - activeClientReply.timestamp <= CLIENT_REPLY_TTL_MS) {
    return await dispatchExecutiveClientReply(activeClientReply, null, audioBuffer, mimeType, speakerPhone, dispatchTarget);
  }

  // Zero-UI Install Kit Voice Sign-Off Hook (active for 20 minutes after /installkit)
  const pendingKitSignoff = pendingInstallKitSignoffs.get(speakerPhone);
  if (pendingKitSignoff && (Date.now() - pendingKitSignoff.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS)) {
    const signedOff = await handleInstallKitVoiceOrVideoSignoff({
      config: CONFIG,
      audioBuffer,
      mimeType,
      videoItem: null,
      transcriptHint: '',
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (signedOff) return;
  } else if (pendingKitSignoff) {
    pendingInstallKitSignoffs.delete(speakerPhone);
  }

  const registeredSiteNames = allSites
    .filter(s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim()))
    .map(s => getSiteDisplayName(s))
    .filter(Boolean);

  const triagePrompt =
    'You are the multimodal voice triage router for Titan OS (Bounce Padel).\n' +
    'Listen carefully to the voice memo and transcribe it in English (`transcript_en`).\n' +
    'Registered Courts in Ledger: ' + JSON.stringify(registeredSiteNames.slice(0, 140)) + '\n' +
    'Active Bound Site: ' + (site ? getSiteDisplayName(site) : 'None') + '\n\n' +
    'Classify into ONE intent:\n' +
    '- CREATE_SITE: Creating one or more new court site records in Airtable.\n' +
    '- RENT_PAYMENT: Reporting or confirming a monthly rent payment (e-transfer or cash).\n' +
    '- INSTALL_KIT_CHECKLIST: Asking to pull up, display, or show the installation kit BOM checklist.\n' +
    '- INSTALL_KIT_BOM: Checking off an install kit / hardware box or reporting missing/present kit items (excluding turf/lights).\n' +
    '- SUPPLIER_STEEL_DISPATCH: Heading to JFab / paint shop with raw steel.\n' +
    '- SUPPLIER_CRATE_READY: JFab crate painted/crated or reporting missing steel/crate parts.\n' +
    '- WEEKLY_HOURS: Reporting weekly hours worked.\n' +
    '- EARLY_COURT_DRAW: Asking for an early/partial court payout draw.\n' +
    '- BLOCKER_HOLD: Reporting a slab/concrete/substrate/anchor issue or work hold.\n' +
    '- RETURNABLES_PICKUP: Picking up or retrieving A-frames or steel crates from a site.\n' +
    '- MAINTENANCE_TICKET: Scheduling or logging a court maintenance/service ticket.\n' +
    '- NAVIGATION_QUERY: Asking for driving directions, address, or map link to a site.\n' +
    '- COURT_SPECS_QUERY: Asking about a specific court\'s specs, lights, turf, steel color, status, or details.\n' +
    '- QBO_ANALYST_QUERY: Asking about QuickBooks / QBO balances, P&L, open estimates, or AP bills.\n' +
    '- LEDGER_QUERY: Asking fleet/court counts, pipeline/deposit breakdowns, A-frames/crates, or general Airtable analytics.\n' +
    '- READINESS_QUERY: Asking whether a site is ready to mobilize / readiness check.\n' +
    '- CREATE_ESTIMATE: Dictating a new client estimate/quote.\n' +
    '- CONVERT_ESTIMATE: Converting an existing estimate into a draw/invoice.\n' +
    '- CREATE_INVOICE: Dictating a new client invoice.\n' +
    '- CHANGE_ORDER: Requesting a scope change-order.\n' +
    '- AR_LOOKUP: Asking who owes money / overdue invoices.\n' +
    '- ORACLE_QUERY: Asking technical/engineering/blueprint/spec questions.\n' +
    '- INVENTORY_QUERY: Asking inventory stock levels.\n' +
    '- INVENTORY_UPDATE: Adjusting/counting inventory quantities.\n' +
    '- EQUIPMENT_QUERY: Asking where serialized equipment/trailers are.\n' +
    '- EQUIPMENT_UPDATE: Moving/updating serialized equipment/trailers.\n' +
    '- LOGISTICS_DISPATCH: Requesting supplies/hardware/parts delivered to a site or crew.\n' +
    '- GENERAL_NOTE: Any other general note or comment.\n\n' +
    'Return STRICTLY JSON:\n' +
    '{\n' +
    '  "transcript_en": "string",\n' +
    '  "intent": "string",\n' +
    '  "referenced_site_name": "string or null",\n' +
    '  "qbo_customer_name": "string or null",\n' +
    '  "qbo_estimate_number": "string or null",\n' +
    '  "qbo_invoice_percentage": number or null,\n' +
    '  "scheduled_date": "YYYY-MM-DD or null",\n' +
    '  "structured_payload": {}\n' +
    '}';

  let spokenTriage = {
    transcript_en: '',
    intent: 'GENERAL_NOTE',
    referenced_site_name: null,
    qbo_customer_name: null,
    qbo_estimate_number: null,
    qbo_invoice_percentage: null,
    scheduled_date: null,
    structured_payload: {}
  };

  try {
    const tRes = await callGeminiResilient(CONFIG, {
      contents: [{
        role: 'user',
        parts: [
          { text: triagePrompt },
          { inline_data: { mime_type: mimeType, data: audioBuffer.toString('base64') } }
        ]
      }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, false);

    if (tRes && tRes.ok) {
      const tData = await tRes.json();
      const rawJson = (tData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      const parsedTriage = JSON.parse(stripServerJsonFences(rawJson));
      spokenTriage = { ...spokenTriage, ...parsedTriage };
    }
  } catch (triageErr) {
    console.warn('[Voice Triage Warning]:', triageErr.message);
  }

  const transcript = String(spokenTriage.transcript_en || '').trim();
  const transcriptLower = transcript.toLowerCase();
  console.log('[Voice Triage] Speaker ' + speakerPhone + ' -> Intent: ' + spokenTriage.intent + ' | Site: ' + (spokenTriage.referenced_site_name || 'none') + ' | "' + transcript.slice(0, 120) + '"');

  if (transcript) {
    const mentionOutcome = await handleAmbientMentionRouting(
      CONFIG,
      transcript,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      allWorkers,
      allSites,
      lookupMaps
    );
    if (mentionOutcome?.handled) return;
  }

  if (spokenTriage.intent === 'CREATE_SITE' || detectConversationalSiteCreationIntent(transcript)) {
    return await handleConversationalSiteCreation({
      config: CONFIG,
      rawText: transcript,
      audioBuffer,
      mimeType,
      allSites,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      isAuthorized: canAssignSubscribers,
      sourceTag: 'VOICE SITE CREATE'
    });
  }

  if (spokenTriage.intent === 'RENT_PAYMENT' && finance && typeof finance.handleConversationalRentPayment === 'function') {
    const rentRes = await finance.handleConversationalRentPayment(
      CONFIG,
      transcript,
      dispatchTarget,
      dM,
      dB,
      callerIdentity,
      airtableWriteWithAutoDrop
    );
    if (rentRes?.handled) return;
  }

  if (
    spokenTriage.intent === 'INSTALL_KIT_CHECKLIST' ||
    /\b(?:show|pull\s+up|open|get|display|send)\s+(?:me\s+)?(?:the\s+)?install(?:ation)?\s+kit(?:\s+bom|\s+checklist|\s+list)?\b/i.test(transcriptLower)
  ) {
    if (!hasInventoryAccess && !hasBookkeepingAccess) {
      return await dM(dispatchTarget, '🔒 Install Kit BOM checklists require Fabrication, Warehouse/Inventory, Bookkeeping, or Executive access.');
    }
    return await handleInstallKitCommand({
      config: CONFIG,
      rawText: spokenTriage.referenced_site_name || transcript,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
  }

  if (spokenTriage.intent === 'INSTALL_KIT_BOM' || detectInstallKitBomCheckIntent(transcript)) {
    const kitRes = await handleAdditiveInstallKitBomCheck({
      config: CONFIG,
      rawText: transcript,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      dispatchTarget
    });
    if (kitRes?.handled) return;
  }

  if (spokenTriage.intent === 'SUPPLIER_STEEL_DISPATCH' || spokenTriage.intent === 'SUPPLIER_CRATE_READY') {
    return await handleSupplierPipelineIntent({
      intent: spokenTriage.intent,
      triage: spokenTriage,
      rawText: transcript,
      mediaUrls: [],
      crateAudit: null,
      allSites,
      allWorkers,
      allContacts,
      boundSite: site,
      lookupMaps,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
  }

  const voiceHrs = extractDeterministicWeeklyHours(transcript);
  if (spokenTriage.intent === 'WEEKLY_HOURS' || voiceHrs !== null) {
    const hoursToStage = voiceHrs !== null ? voiceHrs : Number(spokenTriage.structured_payload?.hours || 0);
    if (hoursToStage > 0) {
      return await handleWeeklyHoursSubmission(CONFIG, worker, callerIdentity, hoursToStage, transcript, dispatchTarget, dM, dB);
    }
  }

  const voiceDraw = extractEarlyCourtPayoutRequest(transcript);
  if (spokenTriage.intent === 'EARLY_COURT_DRAW' || voiceDraw !== null) {
    return await handleEarlyCourtPayoutRequest(
      CONFIG,
      worker,
      callerIdentity,
      voiceDraw || { rawText: transcript, fraction: 0.5 },
      allSites,
      lookupMaps,
      dispatchTarget,
      dM,
      dB
    );
  }

  if (spokenTriage.intent === 'BLOCKER_HOLD' || detectFieldSubstrateOrBlockerReport(transcript)) {
    return await handleFieldBlockerOrProgressReport(
      CONFIG,
      spokenTriage,
      transcript,
      allSites,
      site,
      lookupMaps,
      callerIdentity,
      worker,
      speakerPhone,
      dispatchTarget,
      allWorkers
    );
  }

  if (spokenTriage.intent === 'RETURNABLES_PICKUP') {
    return await handleReturnablesPickupFlow(spokenTriage, transcript, allSites, site, lookupMaps, callerIdentity, dispatchTarget, dM);
  }

  if (spokenTriage.intent === 'MAINTENANCE_TICKET') {
    return await handleMaintenanceTicketCreation(CONFIG, spokenTriage, transcript, allSites, site, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM);
  }

  if (spokenTriage.intent === 'NAVIGATION_QUERY') {
    return await sendSiteDirectionsCard(CONFIG, transcript, spokenTriage.referenced_site_name, allSites, site, lookupMaps, dispatchTarget);
  }

  if (spokenTriage.intent === 'LOGISTICS_DISPATCH') {
    return await dispatchLogisticsSwarmBroadcast({
      triage: spokenTriage,
      rawText: transcript,
      allSites,
      boundSite: site,
      lookupMaps,
      allWorkers,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      displayBotPhone,
      dM
    });
  }

  if (spokenTriage.intent === 'LEDGER_QUERY') {
    return await executeLedgerQuery(CONFIG, transcript, dispatchTarget);
  }

  if (spokenTriage.intent === 'QBO_ANALYST_QUERY') {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries require Executive Leadership, Finance, or Sales roles.');
    if (finance && typeof finance.handleQboExecutiveQuery === 'function') {
      return await finance.handleQboExecutiveQuery(CONFIG, transcript, dispatchTarget, dM, callerIdentity);
    }
    if (finance && typeof finance.handleARLookup === 'function') {
      return await finance.handleARLookup(CONFIG, dispatchTarget, dM, callerIdentity, transcript);
    }
  }

  if (spokenTriage.intent === 'COURT_SPECS_QUERY') {
    return await handleCourtSpecsQuery(CONFIG, transcript, spokenTriage.referenced_site_name, site, dispatchTarget);
  }

  if (detectQboExecutiveQueryIntent(transcript)) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries require Executive Leadership, Finance, or Sales roles.');
    if (finance && typeof finance.handleQboExecutiveQuery === 'function') {
      return await finance.handleQboExecutiveQuery(CONFIG, transcript, dispatchTarget, dM, callerIdentity);
    }
  }

  const wantsVoiceEstimate =
    spokenTriage.intent === 'CREATE_ESTIMATE' ||
    (/\b(create|make|build|draft|generate|prepare|new)\b/i.test(transcriptLower) &&
     /\b(estimate|quote|proposal)\b/i.test(transcriptLower) &&
     !/\bconvert\b/i.test(transcriptLower));

  if (wantsVoiceEstimate && finance?.handleEstimateCreation) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    const estTriage = { ...spokenTriage, intent: 'CREATE_ESTIMATE' };
    return await finance.handleEstimateCreation(CONFIG, estTriage, dispatchTarget, getActiveOracleURIs(), dM, dB);
  }

  if (spokenTriage.intent === 'CONVERT_ESTIMATE' && finance?.handleInvoiceApproval) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleInvoiceApproval(CONFIG, spokenTriage, dispatchTarget, dM, dB);
  }

  if (spokenTriage.intent === 'CREATE_INVOICE' && finance?.handleInvoiceCreation) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleInvoiceCreation(CONFIG, spokenTriage, dispatchTarget, getActiveOracleURIs(), dM, dB);
  }

  if (spokenTriage.intent === 'CHANGE_ORDER' && finance?.handleConversationalChangeOrder) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleConversationalChangeOrder(CONFIG, spokenTriage, dispatchTarget, getActiveOracleURIs(), dM, dB, callerIdentity);
  }

  if (spokenTriage.intent === 'AR_LOOKUP') {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries are restricted to Executive Leadership, Finance, or Sales roles.');
    if (finance && typeof finance.handleQboExecutiveQuery === 'function') {
      return await finance.handleQboExecutiveQuery(CONFIG, transcript, dispatchTarget, dM, callerIdentity);
    }
    if (finance?.handleARLookup) return await finance.handleARLookup(CONFIG, dispatchTarget, dM, callerIdentity, transcript);
  }

  if (spokenTriage.intent === 'ORACLE_QUERY' && oracle?.handleOracleQuery) {
    return await oracle.handleOracleQuery(CONFIG, spokenTriage, dispatchTarget, getActiveOracleURIs(), dM);
  }

  if (spokenTriage.intent === 'INVENTORY_QUERY' && inventory?.handleSpokenInventorySnapshot) {
    if (!hasInventoryAccess && !hasBookkeepingAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Inventory queries require Fabrication, Central Warehouse and Inventory, Bookkeeping, or Executive roles.');
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('inventory_queries');
    return await inventory.handleSpokenInventorySnapshot(CONFIG, transcript, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (spokenTriage.intent === 'INVENTORY_UPDATE' && inventory?.handleSpokenInventoryUpdate) {
    if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Inventory mutations require Fabrication or Central Warehouse and Inventory roles.');
    callerIdentity.activeSite = site;
    return await inventory.handleSpokenInventoryUpdate(CONFIG, transcript, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (spokenTriage.intent === 'EQUIPMENT_QUERY' && inventory?.handleSpokenEquipmentQuery) {
    if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Equipment queries require Logistics, Warehouse, iNOC, or Executive roles.');
    return await inventory.handleSpokenEquipmentQuery(CONFIG, transcript, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (spokenTriage.intent === 'EQUIPMENT_UPDATE' && inventory?.handleSpokenEquipmentUpdate) {
    if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Equipment mutations require Logistics, Warehouse, iNOC, or Executive roles.');
    return await inventory.handleSpokenEquipmentUpdate(CONFIG, transcript, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (spokenTriage.intent === 'READINESS_QUERY') {
    const targetSiteName = spokenTriage.qbo_customer_name || spokenTriage.referenced_site_name || (site ? getSiteDisplayName(site) : null);
    if (!targetSiteName) return await dM(dispatchTarget, '⚠️ Please specify a court name.');
    return await evaluateVirtualSiteReadiness(CONFIG, targetSiteName, dispatchTarget);
  }

  if (transcript) {
    await dM(dispatchTarget, ('🎙️ *Heard:* "' + transcript.slice(0, 220) + '"\n_Logged. Drop a 📍 Pin or specify a court/action if you want me to update a ledger._'));
  }
}

async function handleWebhookTextAndCommands(ctx) {
  let { site } = ctx;
  const {
    message,
    interactiveButtonId,
    speakerPhone,
    dispatchTarget,
    displayBotPhone,
    worker,
    callerIdentity,
    userRoles,
    isMasterAdmin,
    allSites,
    allWorkers,
    allContacts,
    lookupMaps,
    hasPayrollAccess,
    hasBookkeepingAccess,
    hasFinanceAccess,
    hasInventoryAccess,
    canAssignSubscribers,
    canRemoteBind,
    send3Arg
  } = ctx;

  const payloadText = message.text?.body || message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || '';
  if (!(message.type === 'text' || message.type === 'interactive' || payloadText)) return;

  const txt = payloadText.trim();
  const lTxt = txt.toLowerCase();

  console.log('[Text Engine] Parsing payload: "' + (txt) + '" from ' + (dispatchTarget) + ' (Caller: ' + (callerIdentity.name) + ', Roles: [' + (userRoles.join(', ')) + '])');

  const textDarkMatterMatch = txt.match(/^(?:dark\s*matter|team\s*pulse)\s*:?\s*(.+)$/i);
  if (!interactiveButtonId && textDarkMatterMatch && textDarkMatterMatch[1]) {
    const saved = await storePassiveDarkMatterNote(
      CONFIG,
      textDarkMatterMatch[1].trim(),
      callerIdentity.name,
      site ? getSiteDisplayName(site) : 'Team Pulse'
    );
    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      saved
        ? '🌑 *Dark Matter Theme Noted* (passive pattern signal only — zero ticket or ledger change).'
        : '🌑 Noted quietly for pattern tracking.'
    );
  }

  if (!interactiveButtonId && (lTxt === '/fix-avalon' || lTxt === 'restore avalon 1' || lTxt.startsWith('/rename-site '))) {
    if (!canAssignSubscribers) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Restricted to Supervisor or Executive Leadership.');
    }
    return await healOverwrittenSiteName(txt, allSites, dispatchTarget);
  }

  if (!interactiveButtonId && (pendingContactCardBatches.has(speakerPhone) || /\b(subscriber|subscribers|subscribe|assign|add)\b/i.test(lTxt))) {
    const contactOutcome = await trySiteNoteBackedSubscriberFlow({
      instructionText: txt,
      speakerPhone,
      dispatchTarget,
      callerIdentity,
      allSites,
      allContacts,
      lookupMaps,
      isAuthorized: canAssignSubscribers
    });
    if (contactOutcome?.handled) return;
  }

  if (!interactiveButtonId && clientReplySessions.has(speakerPhone)) {
    const cSession = clientReplySessions.get(speakerPhone);
    if (cSession.active && Date.now() - cSession.timestamp <= CLIENT_REPLY_TTL_MS) {
      if (/^(cancel|stop|exit|nevermind)$/i.test(lTxt)) {
        clientReplySessions.delete(speakerPhone);
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🗑️ Client reply mode cancelled.');
      }
      return await dispatchExecutiveClientReply(cSession, txt, null, null, speakerPhone, dispatchTarget);
    }
  }

  if (!interactiveButtonId && pendingCourtSelections.has(speakerPhone)) {
    const pendingSel = pendingCourtSelections.get(speakerPhone);
    if (Date.now() - pendingSel.timestamp <= MULTI_COURT_SELECT_TTL_MS && whatsapp.resolveCourtSelection) {
      const chosenSite = whatsapp.resolveCourtSelection(txt, pendingSel.candidates);
      if (chosenSite) {
        pendingCourtSelections.delete(speakerPhone);
        await completeSiteBindingFlow(chosenSite, worker, callerIdentity, dispatchTarget, speakerPhone);
        return;
      }
    } else {
      pendingCourtSelections.delete(speakerPhone);
    }
  }

  if (/^rcpt_(?:accept|company)_/i.test(txt)) {
    if (!hasPayrollAccess) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Receipt triage requires the *Payroll* role pill.');
    }
    if (finance?.handleReceiptDecision) {
      await finance.handleReceiptDecision(CONFIG, txt.toUpperCase(), dispatchTarget, (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m), airtableWriteWithAutoDrop);
    }
    return;
  }

  if (/^rent_(?:confirm|skip)_/i.test(txt)) {
    if (!hasPayrollAccess) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Rent confirmation requires the *Payroll* role pill.');
    }
    if (finance?.handleRentDecision) {
      await finance.handleRentDecision(CONFIG, txt.toUpperCase(), dispatchTarget, (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m), airtableWriteWithAutoDrop);
    }
    return;
  }

  if (
    !interactiveButtonId &&
    (
      /^\/(?:amend-hst|fix-hst|add-hst)\b/i.test(lTxt) ||
      (/\b(?:add|amend|fix|include)\b.*\bhst\b/i.test(lTxt) && /\b(bill|voucher|invoice|oli|jorly)\b/i.test(lTxt))
    )
  ) {
    if (!hasPayrollAccess) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Amending QBO Supplier Bills requires the *Payroll* role pill.');
    }
    let targetRef = txt;
    if (!txt.startsWith('/')) {
      const docMatch = txt.match(/\b(WK-[A-Z0-9-]+|\d{4,8}|oli|jorly)\b/i);
      targetRef = docMatch ? docMatch[1] : txt;
    }
    if (finance && typeof finance.amendSubcontractorBillHst === 'function') {
      return await finance.amendSubcontractorBillHst(
        CONFIG,
        targetRef,
        dispatchTarget,
        (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m)
      );
    }
  }

  if (!interactiveButtonId && (/^\/?templates$/i.test(lTxt) || /^\/?joy-test(?:\s+.+)?$/i.test(lTxt))) {
    if (!canAssignSubscribers) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Template diagnostics require Executive Leadership, Supervisor, or Sales access.');
    }
    const normalizedCmd = lTxt === 'templates' ? '/templates' : (lTxt === 'joy-test' ? '/joy-test' : txt);
    return await handleMetaTemplateDiagnosticOrTest(CONFIG, normalizedCmd, site, dispatchTarget);
  }

  if (!interactiveButtonId && (lTxt === '/pulse' || /\bmonthly\s+(?:health|pulse|rag)\b/i.test(lTxt))) {
    if (!isMasterAdmin && !userRoles.some(r => r.includes('executive'))) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Monthly Health Pulse requires Executive Leadership.');
    }
    const pulseCard = await buildMonthlyRagHealthPulse(CONFIG);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, pulseCard);
  }

  if (!interactiveButtonId && (lTxt === '/reminders' || lTxt === '/maint-reminders')) {
    if (!canAssignSubscribers) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Restricted to Supervisor or Executive Leadership.');
    }
    await checkAndDispatchScheduledMaintenanceReminders(CONFIG, dispatchTarget);
    return;
  }

  if (!interactiveButtonId && /^\/?deliveries$/i.test(lTxt)) {
    if (!canAssignSubscribers && !hasInventoryAccess && !hasPayrollAccess) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Delivery receipts require Supervisor, Logistics, Payroll, or Executive access.');
    }
    const delCard = buildMetaDeliveriesCard(allWorkers, allContacts);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, delCard);
  }

  // On-Demand Install Kit BOM Checklist (/installkit, /install-kit, /kit)
  if (!interactiveButtonId && (/^\/(?:install[-\s]?kit|kit)(?:\s+.+)?$/i.test(lTxt) || /^(?:install[-\s]?kit)$/i.test(lTxt))) {
    if (!hasInventoryAccess && !hasBookkeepingAccess) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        '🔒 Install Kit BOM checklists require Fabrication, Warehouse/Inventory, Bookkeeping, or Executive access.'
      );
    }
    return await handleInstallKitCommand({
      config: CONFIG,
      rawText: txt,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
  }

  if (!interactiveButtonId && (lTxt === '/field' || lTxt === '/fab' || lTxt === '/inoc' || lTxt === '/bookkeeping' || lTxt === '/month-end' || /\b(?:field\s+report|fab(?:rication)?\s+report|backlog\s+report|inoc\s+brief|network\s+brief|bookkeeping\s+digest|month[-\s]*end\s+inventory)\b/i.test(lTxt))) {
    return await handleRoleScopedReportRequest(CONFIG, txt, callerIdentity, isMasterAdmin, dispatchTarget);
  }

  if (!interactiveButtonId && (lTxt === '/checkout' || lTxt === 'checkout' || lTxt === 'check out' || lTxt === '/unbind' || lTxt === 'unbind')) {
    const prevSiteName = site ? getSiteDisplayName(site) : null;
    clearUserSiteBinding(speakerPhone);
    clearUserSiteBinding(dispatchTarget);
    pendingCourtSelections.delete(speakerPhone);
    pendingNewSiteRequests.delete(speakerPhone);
    pendingInstallKitSignoffs.delete(speakerPhone);
    site = null;

    return await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      prevSiteName
        ? ('👋 *Checked Out:* Unbound from *' + prevSiteName + '* (RAM + Supabase). Drop a 📍 Location Pin or say *"Check into [Court]"* when ready for your next court.')
        : '👋 *Checked Out:* Cleared active court binding (RAM + Supabase). Drop a 📍 Location Pin when ready.'
    );
  }

  const activeDraft = draftingSessions.get(speakerPhone);
  if (!interactiveButtonId && activeDraft) {
    const isSendNow = /^(?:send(?:\s+(?:it|email|now|suggested))?|dispatch(?:\s+(?:it|email|now))?|approve(?:\s+(?:and\s+)?send)?|looks?\s+good,?\s*send)$/i.test(lTxt);
    const isReplyAllSend = /^(?:reply\s+all\s*(?:and\s*send)?|send\s+(?:to\s+)?all|include\s+(?:all|cc)\s*(?:and\s*send)?)$/i.test(lTxt);
    const isCancelDraft = /^(?:cancel|discard|clear|nevermind|drop\s+draft)$/i.test(lTxt);
    const sendToMatch = txt.match(/^(?:send|dispatch)\s+(?:it\s+)?to\s+([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);

    if (isCancelDraft) {
      draftingSessions.delete(speakerPhone);
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🗑️ Draft discarded.');
    }

    if (isReplyAllSend && (activeDraft.draftedBody || activeDraft.suggestedDraft)) {
      if (Array.isArray(activeDraft.ccList) && activeDraft.ccList.length > 0) {
        activeDraft.activeCcList = [...activeDraft.ccList];
      }
      await dispatchSessionEmail(CONFIG, activeDraft, null, speakerPhone, dispatchTarget, allContacts);
      return;
    }

    if (isSendNow && (activeDraft.draftedBody || activeDraft.suggestedDraft)) {
      await dispatchSessionEmail(CONFIG, activeDraft, null, speakerPhone, dispatchTarget, allContacts);
      return;
    }

    if (sendToMatch && (activeDraft.draftedBody || activeDraft.suggestedDraft)) {
      await dispatchSessionEmail(CONFIG, activeDraft, sendToMatch[1].trim().toLowerCase(), speakerPhone, dispatchTarget, allContacts);
      return;
    }

    const isDraftSessionActive = activeDraft.active || (activeDraft.lockedUntil && Date.now() < activeDraft.lockedUntil);
    if (isDraftSessionActive) {
      await executeDraftingMode(CONFIG, txt, null, null, activeDraft, speakerPhone, dispatchTarget, allContacts);
      return;
    }
  }

  if (!interactiveButtonId) {
    const mentionOutcome = await handleAmbientMentionRouting(
      CONFIG,
      txt,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      allWorkers,
      allSites,
      lookupMaps
    );
    if (mentionOutcome?.handled) return;
  }

  if (!interactiveButtonId && pendingNewSiteRequests.has(speakerPhone)) {
    const pendingSite = pendingNewSiteRequests.get(speakerPhone);
    const isExpired = (Date.now() - pendingSite.timestamp) > (15 * 60 * 1000);
    if (isExpired) {
      pendingNewSiteRequests.delete(speakerPhone);
    } else {
      if (/^create\s+site\s*:?\s*/i.test(lTxt) || detectConversationalSiteCreationIntent(txt) || !/^(?:no|nope|cancel|skip|ignore)$/i.test(lTxt)) {
        return await handleConversationalSiteCreation({
          config: CONFIG,
          rawText: txt,
          audioBuffer: null,
          mimeType: null,
          allSites,
          callerIdentity,
          speakerPhone,
          dispatchTarget,
          isAuthorized: true,
          sourceTag: 'PIN SITE CREATE'
        });
      } else {
        pendingNewSiteRequests.delete(speakerPhone);
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🗑️ Ignored unmapped location pin.');
      }
    }
  }

  if (!interactiveButtonId && detectConversationalSiteCreationIntent(txt)) {
    return await handleConversationalSiteCreation({
      config: CONFIG,
      rawText: txt,
      audioBuffer: null,
      mimeType: null,
      allSites,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      isAuthorized: canAssignSubscribers,
      sourceTag: 'TEXT SITE CREATE'
    });
  }

  const isRemoteCheckInPhrase =
    /^\/?(?:checkin|bind|link)(?:\s+site)?\b/i.test(lTxt) ||
    /^(?:check\s*(?:me\s*)?in\s*(?:to|into)|bind\s*(?:me\s*)?to|switch\s*(?:me\s*)?to)\s+/i.test(lTxt);

  if (!interactiveButtonId && isRemoteCheckInPhrase) {
    return await handleRemoteSiteCheckIn(
      txt,
      allSites,
      lookupMaps,
      worker,
      callerIdentity,
      dispatchTarget,
      speakerPhone,
      canRemoteBind
    );
  }

  const dM = (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m);
  const dB = (cfg, t, m, b) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, t, m, b);

  // Text Sign-Off Hook when /installkit checklist is actively staged
  const pendingTextKitSignoff = pendingInstallKitSignoffs.get(speakerPhone);
  if (!interactiveButtonId && !txt.startsWith('/') && pendingTextKitSignoff && (Date.now() - pendingTextKitSignoff.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS)) {
    if (/\b(all\s+(?:here|good|ready|packed|confirmed|accounted|pieces|items|things)|complete|missing|short\s+on|kit\s+is\s+ready|signed?\s*off)\b/i.test(lTxt)) {
      const textSigned = await handleInstallKitVoiceOrVideoSignoff({
        config: CONFIG,
        audioBuffer: null,
        mimeType: null,
        videoItem: null,
        transcriptHint: txt,
        allSites,
        boundSite: site,
        lookupMaps,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      if (textSigned) return;
    }
  }

  if (!interactiveButtonId && finance && typeof finance.handleConversationalRentPayment === 'function') {
    const rentResult = await finance.handleConversationalRentPayment(
      CONFIG,
      txt,
      dispatchTarget,
      dM,
      dB,
      callerIdentity,
      airtableWriteWithAutoDrop
    );
    if (rentResult?.handled) return;
  }

  if (!interactiveButtonId && detectInstallKitBomCheckIntent(txt)) {
    const kitResult = await handleAdditiveInstallKitBomCheck({
      config: CONFIG,
      rawText: txt,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      dispatchTarget
    });
    if (kitResult?.handled) return;
  }

  const textHrs = extractDeterministicWeeklyHours(txt);
  if (!interactiveButtonId && textHrs !== null) {
    return await handleWeeklyHoursSubmission(CONFIG, worker, callerIdentity, textHrs, txt, dispatchTarget, dM, dB);
  }

  const textDraw = extractEarlyCourtPayoutRequest(txt);
  if (!interactiveButtonId && textDraw !== null) {
    return await handleEarlyCourtPayoutRequest(
      CONFIG,
      worker,
      callerIdentity,
      textDraw,
      allSites,
      lookupMaps,
      dispatchTarget,
      dM,
      dB
    );
  }

  if (!interactiveButtonId && detectFieldSubstrateOrBlockerReport(txt)) {
    return await handleFieldBlockerOrProgressReport(
      CONFIG,
      { transcript_en: txt, intent: 'BLOCKER_HOLD' },
      txt,
      allSites,
      site,
      lookupMaps,
      callerIdentity,
      worker,
      speakerPhone,
      dispatchTarget,
      allWorkers
    );
  }

  if (!interactiveButtonId && /\b(picked\s+up|picking\s+up|retrieved|returned|loaded\s+back)\b.*\b(a[-\s]?frames?|frames?|steel\s+crates?|crates?)\b/i.test(lTxt)) {
    return await handleReturnablesPickupFlow({ transcript_en: txt }, txt, allSites, site, lookupMaps, callerIdentity, dispatchTarget, dM);
  }

  if (!interactiveButtonId && /\b(schedule|create|log|open)\s+(?:a\s+)?(?:court\s+)?maintenance(?:\s+ticket|\s+visit)?\b/i.test(lTxt)) {
    return await handleMaintenanceTicketCreation(CONFIG, { transcript_en: txt }, txt, allSites, site, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM);
  }

  if (!interactiveButtonId && (lTxt.startsWith('/map') || /^(?:hey\s+titan[,\s]*)?(?:can\s+(?:i|you)\s+(?:get|have|send(?:\s+me)?|give(?:\s+me)?|show(?:\s+me)?)|could\s+you\s+(?:send(?:\s+me)?|give(?:\s+me)?)|i\s+need|give\s+me|show\s+me|send\s+me|please\s+send(?:\s+me)?)\s+(?:the\s+)?(?:site\s+)?(?:driving\s+)?(?:directions?\s+(?:to|for)|location\s+(?:for|of|to)|address\s+(?:for|of|to)|map\s+(?:of|for|to)|how\s+do\s+i\s+get\s+to)\b/i.test(lTxt))) {
    return await sendSiteDirectionsCard(CONFIG, txt, null, allSites, site, lookupMaps, dispatchTarget);
  }

  if (!interactiveButtonId && !lTxt.startsWith('/')) {
    const isSpecQuestion =
      /\b(?:what|which|who|where)\b.*\b(?:lights?|turf|steel|color|colour|supplier|manufacturer|status|gate|model|config|configuration|specs?|specifications?|details?|address|location|deposit|year|installed|foundation)\b/i.test(lTxt) ||
      /^(?:(?:site|court)\s+(?:details?|config|configuration|specs?|specifications?|info)|(?:lights?|turf|steel\s+color|colour|manufacturer|model\s+type|supplier|foundation)\s+(?:for|on|at))\b/i.test(lTxt);

    if (isSpecQuestion) {
      const explicitSite = findMatchingSite(allSites, txt, null, lookupMaps);
      if (explicitSite || site) {
        return await handleCourtSpecsQuery(CONFIG, txt, null, explicitSite || site, dispatchTarget);
      }
    }
  }

  if (!interactiveButtonId && !lTxt.startsWith('/') && detectQboExecutiveQueryIntent(txt)) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries require Executive Leadership, Finance, or Sales roles.');
    if (finance && typeof finance.handleQboExecutiveQuery === 'function') {
      return await finance.handleQboExecutiveQuery(CONFIG, txt, dispatchTarget, dM, callerIdentity);
    }
  }

  if (!interactiveButtonId && !lTxt.startsWith('/') && /\b(how\s+many|count|total|number\s+of|what\s+is\s+our\s+court\s+count|which\s+courts|what\s+courts|deposit|deposits|50%|paid\s+in\s+full|pending\s+deposit|pipeline|perimeter\s+lighting|who\s+owes|a[-\s]?frames?|steel\s+crates?|forgotten\s+crates?|where\s+are\s+(?:my|the|our)\s+crates?)\b/i.test(lTxt)) {
    return await executeLedgerQuery(CONFIG, txt, dispatchTarget);
  }

  let triage = {
    intent: 'GENERAL_NOTE',
    referenced_site_name: null,
    qbo_customer_name: null,
    qbo_customer_email: null,
    qbo_estimate_number: null,
    qbo_invoice_percentage: null,
    qbo_line_items: null,
    qbo_amount: null,
    oracle_query: null,
    structured_payload: {},
    transcript_en: txt
  };

  const isExplicitSlash = txt.startsWith('/');
  const isShortAck = !isExplicitSlash && txt.length <= 28 && /^(?:ok|okay|k|yes|yeah|yep|no|nope|sure|got\s+it|thanks|thank\s+you|cool|great|nice|noted|will\s+do|copy|roger|done|sounds\s+good)[.!]?$/i.test(txt);

  const isStrongDispatchPhrase = !isExplicitSlash && (
    /\b(?:need|send|bring|deliver|grab|drop\s*off|pick\s*up|order|ship|restock)\b.*\b(?:bolts?|screws?|anchors?|gaskets?|silicone|glue|adhesive|turf|sand|glass|mesh|clips?|brackets?|shims?|tools?|drill|generator|lift|crates?|a[-\s]?frames?|parts?|supplies|hardware|material|materials|tape|zip\s*ties?|light|lights|wire|cable)\b/i.test(txt) ||
    /^(?:need|send|bring|deliver)\s+(?:a\s+|an\s+|some\s+|\d+\s+)?[a-z0-9\s-]{2,50}$/i.test(txt)
  );

  if (isExplicitSlash) {
    if (lTxt === '/help') {
      triage.intent = 'HELP_QUERY';
    } else if (lTxt.startsWith('/ar')) {
      triage.intent = 'AR_LOOKUP';
    } else if (lTxt.startsWith('/estimate') || lTxt.startsWith('/quote')) {
      triage.intent = 'CREATE_ESTIMATE';
      triage.qbo_line_items = txt.replace(/^\/(?:estimate|quote)\s*/i, '').trim();
    } else if (lTxt.startsWith('/invoice')) {
      triage.intent = 'CREATE_INVOICE';
      triage.qbo_line_items = txt.replace(/^\/invoice\s*/i, '').trim();
    } else if (lTxt.startsWith('/convert')) {
      triage.intent = 'CONVERT_ESTIMATE';
      const parts = txt.split(/\s+/);
      triage.qbo_customer_name = parts[1] || null;
      triage.qbo_invoice_percentage = parseFloat(parts[2]) || 100;
    } else if (lTxt.startsWith('/change-order') || lTxt.startsWith('/co')) {
      triage.intent = 'CHANGE_ORDER';
      triage.qbo_line_items = txt.replace(/^\/(?:change-order|co)\s*/i, '').trim();
    } else if (lTxt.startsWith('/oracle') || lTxt.startsWith('/spec')) {
      triage.intent = 'ORACLE_QUERY';
      triage.oracle_query = txt.replace(/^\/(?:oracle|spec)\s*/i, '').trim();
    } else if (lTxt.startsWith('/inv') || lTxt.startsWith('/inventory')) {
      triage.intent = 'INVENTORY_QUERY';
      triage.structured_payload = { query: txt.replace(/^\/(?:inv|inventory)\s*/i, '').trim() };
    } else if (lTxt.startsWith('/equip') || lTxt.startsWith('/equipment')) {
      triage.intent = 'EQUIPMENT_QUERY';
      triage.structured_payload = { query: txt.replace(/^\/(?:equip|equipment)\s*/i, '').trim() };
    } else if (lTxt.startsWith('/ready') || lTxt.startsWith('/readiness')) {
      triage.intent = 'READINESS_QUERY';
      triage.qbo_customer_name = txt.replace(/^\/(?:ready|readiness)\s*/i, '').trim() || (site ? getSiteDisplayName(site) : null);
    } else if (lTxt.startsWith('/query')) {
      triage.intent = 'LEDGER_QUERY';
    } else if (lTxt.startsWith('/dispatch') || lTxt.startsWith('/logistics')) {
      triage.intent = 'LOGISTICS_DISPATCH';
      triage.structured_payload = { item: txt.replace(/^\/(?:dispatch|logistics)\s*/i, '').trim() };
    }
  } else if (isStrongDispatchPhrase) {
    triage.intent = 'LOGISTICS_DISPATCH';
    const matchedSiteInDispatch = findMatchingSite(allSites, txt, null, lookupMaps);
    if (matchedSiteInDispatch) {
      triage.referenced_site_name = getSiteDisplayName(matchedSiteInDispatch);
    }
    triage.structured_payload = { item: txt };
  } else if (!isShortAck && CONFIG.gemini.apiKey) {
    const registeredSiteNames = allSites
      .filter(s => !isExecutiveOrOperationalSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim()))
      .map(s => getSiteDisplayName(s))
      .filter(Boolean);

    const routerPrompt =
      'You are the conversational intent router for Titan OS (Bounce Padel).\n' +
      'Registered Courts in Ledger: ' + JSON.stringify(registeredSiteNames.slice(0, 140)) + '\n' +
      'Active Bound Site: ' + (site ? getSiteDisplayName(site) : 'None') + '\n' +
      'Inbound Message: "' + txt + '"\n\n' +
      'Choose the single best intent:\n' +
      '- CREATE_ESTIMATE / CONVERT_ESTIMATE / CREATE_INVOICE / CHANGE_ORDER / AR_LOOKUP / QBO_ANALYST_QUERY\n' +
      '- ORACLE_QUERY (engineering/blueprint/spec questions)\n' +
      '- INSTALL_KIT_CHECKLIST (asking to display/show the installation kit BOM checklist)\n' +
      '- INVENTORY_QUERY / INVENTORY_UPDATE / EQUIPMENT_QUERY / EQUIPMENT_UPDATE\n' +
      '- READINESS_QUERY / COURT_SPECS_QUERY / NAVIGATION_QUERY / LEDGER_QUERY\n' +
      '- LOGISTICS_DISPATCH (requesting tools/parts/supplies/delivery)\n' +
      '- GENERAL_NOTE (casual/operational note)\n\n' +
      'Return STRICTLY JSON: {"intent":"string","referenced_site_name":null,"qbo_customer_name":null,"qbo_estimate_number":null,"qbo_invoice_percentage":null,"qbo_line_items":null,"oracle_query":null,"structured_payload":{}}';

    try {
      const rRes = await callGeminiResilient(CONFIG, {
        contents: [{ role: 'user', parts: [{ text: routerPrompt }] }],
        generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
      }, true);
      if (rRes && rRes.ok) {
        const rData = await rRes.json();
        const rawJson = (rData.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        const parsedR = JSON.parse(stripServerJsonFences(rawJson));
        triage = { ...triage, ...parsedR, transcript_en: txt };
      }
    } catch (rErr) {
      console.warn('[Text Intent Router Fallback]:', rErr.message);
    }
  }

  if (triage.intent === 'HELP_QUERY') {
    const helpCard =
      '⚡ *TITAN OS V6.4.5 | COMMANDS & ZERO-UI*\n' +
      '──────────────────────────────\n' +
      '• 📍 *Location Pin:* Bind active court (<=800m) + weather tripwires\n' +
      '• 🎥 *Photos / Video:* Forensic milestone audit + Joy Cannon\n' +
      '• 🎙️ *Voice / Text:* Natural language for almost everything\n' +
      '• `/installkit` — Live Install Kit BOM checklist + voice/video sign-off\n' +
      '• `/checkout` — Clear active court binding\n' +
      '• `/field` `/fab` `/inoc` `/bookkeeping` — Role-scoped briefs\n' +
      '• `/amend-hst [Ref]` — Retroactive 13% HST bill & PDF voucher\n' +
      '• `/templates` `/joy-test` `/deliveries` `/pulse` — Diagnostics';
    return await dM(dispatchTarget, helpCard);
  }

  if (triage.intent === 'INSTALL_KIT_CHECKLIST') {
    if (!hasInventoryAccess && !hasBookkeepingAccess) {
      return await dM(dispatchTarget, '🔒 Install Kit BOM checklists require Fabrication, Warehouse/Inventory, Bookkeeping, or Executive access.');
    }
    return await handleInstallKitCommand({
      config: CONFIG,
      rawText: triage.referenced_site_name || txt,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
  }

  if (triage.intent === 'NAVIGATION_QUERY') {
    return await sendSiteDirectionsCard(CONFIG, txt, triage.referenced_site_name, allSites, site, lookupMaps, dispatchTarget);
  }

  if (triage.intent === 'COURT_SPECS_QUERY') {
    return await handleCourtSpecsQuery(CONFIG, txt, triage.referenced_site_name, site, dispatchTarget);
  }

  if (triage.intent === 'QBO_ANALYST_QUERY') {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries require Executive Leadership, Finance, or Sales roles.');
    if (finance && typeof finance.handleQboExecutiveQuery === 'function') {
      return await finance.handleQboExecutiveQuery(CONFIG, txt, dispatchTarget, dM, callerIdentity);
    }
    if (finance && typeof finance.handleARLookup === 'function') {
      return await finance.handleARLookup(CONFIG, dispatchTarget, dM, callerIdentity, txt);
    }
  }

  if (triage.intent === 'LEDGER_QUERY') {
    return await executeLedgerQuery(CONFIG, txt, dispatchTarget);
  }

  if (triage.intent === 'CREATE_ESTIMATE' && finance?.handleEstimateCreation) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleEstimateCreation(CONFIG, triage, dispatchTarget, getActiveOracleURIs(), dM, dB);
  }

  if (triage.intent === 'CONVERT_ESTIMATE' && finance?.handleInvoiceApproval) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleInvoiceApproval(CONFIG, triage, dispatchTarget, dM, dB);
  }

  if (triage.intent === 'CREATE_INVOICE' && finance?.handleInvoiceCreation) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleInvoiceCreation(CONFIG, triage, dispatchTarget, getActiveOracleURIs(), dM, dB);
  }

  if (triage.intent === 'CHANGE_ORDER' && finance?.handleConversationalChangeOrder) {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
    return await finance.handleConversationalChangeOrder(CONFIG, triage, dispatchTarget, getActiveOracleURIs(), dM, dB, callerIdentity);
  }

  if (triage.intent === 'AR_LOOKUP') {
    if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries are restricted to Executive Leadership, Finance, or Sales roles.');
    if (finance && typeof finance.handleQboExecutiveQuery === 'function') {
      return await finance.handleQboExecutiveQuery(CONFIG, txt, dispatchTarget, dM, callerIdentity);
    }
    if (finance?.handleARLookup) return await finance.handleARLookup(CONFIG, dispatchTarget, dM, callerIdentity, txt);
  }

  if (triage.intent === 'ORACLE_QUERY' && oracle?.handleOracleQuery) {
    return await oracle.handleOracleQuery(CONFIG, triage, dispatchTarget, getActiveOracleURIs(), dM);
  }

  if (triage.intent === 'INVENTORY_QUERY' && inventory?.handleSpokenInventorySnapshot) {
    if (!hasInventoryAccess && !hasBookkeepingAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Inventory queries require Fabrication, Central Warehouse and Inventory, Bookkeeping, or Executive roles.');
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('inventory_queries');
    return await inventory.handleSpokenInventorySnapshot(CONFIG, txt, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (triage.intent === 'INVENTORY_UPDATE' && inventory?.handleSpokenInventoryUpdate) {
    if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Inventory mutations require Fabrication or Central Warehouse and Inventory roles.');
    callerIdentity.activeSite = site;
    return await inventory.handleSpokenInventoryUpdate(CONFIG, txt, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (triage.intent === 'EQUIPMENT_QUERY' && inventory?.handleSpokenEquipmentQuery) {
    if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Equipment queries require Logistics, Warehouse, iNOC, or Executive roles.');
    return await inventory.handleSpokenEquipmentQuery(CONFIG, txt, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (triage.intent === 'EQUIPMENT_UPDATE' && inventory?.handleSpokenEquipmentUpdate) {
    if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Equipment mutations require Logistics, Warehouse, iNOC, or Executive roles.');
    return await inventory.handleSpokenEquipmentUpdate(CONFIG, txt, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
  }

  if (triage.intent === 'READINESS_QUERY') {
    const targetSiteName = triage.qbo_customer_name || triage.referenced_site_name || (site ? getSiteDisplayName(site) : null);
    if (!targetSiteName) return await dM(dispatchTarget, '⚠️ Please specify a court name.');
    return await evaluateVirtualSiteReadiness(CONFIG, targetSiteName, dispatchTarget);
  }

  if (triage.intent === 'LOGISTICS_DISPATCH') {
    return await dispatchLogisticsSwarmBroadcast({
      triage,
      rawText: txt,
      allSites,
      boundSite: site,
      lookupMaps,
      allWorkers,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      displayBotPhone,
      dM
    });
  }

  if (isShortAck) {
    return;
  }

  await handleDynamicSiteUpdate({
    config: CONFIG,
    rawText: txt,
    triage,
    allSites,
    boundSite: site,
    lookupMaps,
    callerIdentity,
    dispatchTarget,
    sourceTag: 'TEXT UPDATE'
  });
}

// ====================================================================
// 4C. MAIN META GRAPH API WEBHOOK CONTROLLER (SINGLE-THREADED ATOMIC)
// ====================================================================

app.post('/webhook', async (req, res) => {
  res.sendStatus(200);

  try {
    const body = req.body;
    if (!body) return;

    const entry = body.entry?.[0];
    const changes = entry?.changes?.[0]?.value;

    if (Array.isArray(changes?.statuses) && changes.statuses.length > 0) {
      for (const st of changes.statuses) {
        recordMetaDeliveryStatus(st);
        const recipient = st.recipient_id || 'unknown';
        const status = String(st.status || 'unknown').toLowerCase();
        if (status === 'failed') {
          const errSummary = (st.errors || [])
            .map(e => ('' + (e.code) + ': ' + (e.title || e.message || 'Unknown error')))
            .join(' | ');
          console.error('[Meta Delivery FAILED] To: ' + (recipient) + ' | MsgID: ' + (st.id) + ' | ' + (errSummary));
          if (whatsapp && typeof whatsapp.handleAsyncDeliveryFailureReplay === 'function') {
            whatsapp.handleAsyncDeliveryFailureReplay(CONFIG, st).catch(repErr => {
              console.warn('[131047 Replay Hook Warning]:', repErr.message);
            });
          }
        } else if (status === 'delivered' || status === 'sent' || status === 'read') {
          console.log('[Meta Delivery] To: ' + (recipient) + ' | Status: ' + (status.toUpperCase()) + ' | MsgID: ' + (st.id));
        }
      }
      return;
    }

    const message = changes?.messages?.[0];
    if (!message) return;

    const rawFrom = message.from || '';
    const rawParticipant = message.participant || '';
    const messageId = message.id || ('msg_' + (Date.now()));

    const dispatchTarget = String(rawFrom).replace(/\D/g, '');
    const speakerPhone = rawParticipant
      ? String(rawParticipant).replace(/\D/g, '')
      : dispatchTarget;
    const isGroupMessage = Boolean(rawParticipant) || dispatchTarget.length > 13;

    const displayBotPhone = String(changes?.metadata?.display_phone_number || CONFIG.meta.botPhoneNumber || '').replace(/\D/g, '');
    if (displayBotPhone && speakerPhone === displayBotPhone) {
      console.log('[Meta Ingress] Ignored self-authored message from ' + (speakerPhone));
      return;
    }

    if (metrics && metrics.incrementMetric) metrics.incrementMetric('messages_processed');

    const now = Date.now();
    if (processedMessageIds.has(messageId)) {
      console.log('[Meta Ingress] Deduplicated messageId: ' + (messageId));
      return;
    }
    processedMessageIds.set(messageId, now);

    for (const [id, timestamp] of processedMessageIds.entries()) {
      if (now - timestamp > DEDUP_TTL_MS) processedMessageIds.delete(id);
    }

    console.log('[Meta Ingress] Processing message ' + (messageId) + ' | Thread: ' + (dispatchTarget) + ' | Speaker: ' + (speakerPhone) + ' | Group: ' + (isGroupMessage) + ' | Type: ' + (message.type || 'text'));

    if (!isGroupMessage && speakerPhone && whatsapp && typeof whatsapp.recordInboundWindowOpen === 'function') {
      const msgEpochMs = message.timestamp ? Number(message.timestamp) * 1000 : Date.now();
      whatsapp.recordInboundWindowOpen(CONFIG, speakerPhone, msgEpochMs).catch(() => {});
    }

    const callerIdentity = await resolveIdentity(speakerPhone);
    const userRoles = callerIdentity.roles.map(r => String(r).toLowerCase());
    console.log('[Bouncer] Resolved Speaker ' + (speakerPhone) + ': ' + (callerIdentity.type) + ' (' + (callerIdentity.name) + ') | Lang: ' + (callerIdentity.language) + ' | Roles: [' + (userRoles.join(', ')) + ']');

    const isMasterAdmin = speakerPhone === CONFIG.meta.targetVerifiedPhone || speakerPhone === '14379287172';
    const hasPayrollAccess = isMasterAdmin || userRoles.some(r => r === 'payroll');
    const hasBookkeepingAccess = hasPayrollAccess || userRoles.some(r => r.includes('bookkeep'));
    const hasFinanceAccess = hasPayrollAccess || userRoles.some(r => r.includes('finance') || r.includes('executive') || r.includes('sales'));
    const hasInventoryAccess = isMasterAdmin || userRoles.some(r =>
      r.includes('central warehouse') ||
      r.includes('warehouse') ||
      r.includes('inventory') ||
      r.includes('fabrication') ||
      r.includes('logistics') ||
      r.includes('inoc') ||
      r.includes('supervisor') ||
      r.includes('executive')
    );
    const canAssignSubscribers = isMasterAdmin || userRoles.some(r =>
      r.includes('executive') || r.includes('supervisor') || r.includes('inoc') || r.includes('sales')
    );
    const canRemoteBind = isMasterAdmin || userRoles.some(r =>
      r.includes('supervisor') || r.includes('executive') || r.includes('inoc')
    );

    const worker = callerIdentity.workerRecord;
    let site = null;
    let allSites = [];
    let allWorkers = [];
    let allContacts = [];

    try {
      [allSites, allWorkers, allContacts] = await Promise.all([
        getCachedSites(),
        getCachedWorkers(),
        getCachedContacts()
      ]);
      if (!allSites || allSites.length === 0) {
        allSites = await getCachedSites(true);
      }
    } catch (e) {
      console.warn('[Cache Log] Failed to retrieve caches: ' + (e.message));
    }

    try {
      let safeMessageType = message.type || 'text';
      if (safeMessageType === 'interactive' || safeMessageType === 'contacts') safeMessageType = 'text';

      await airtableWriteWithAutoDrop('Inbound Messages 2', {
        'Message ID': messageId,
        'Message Type': safeMessageType
      });
    } catch (e) {
      console.warn('[Airtable Log] Failed to write to Inbound Messages 2: ' + (e.message));
    }

    if (callerIdentity.type === 'UNKNOWN' && !isMasterAdmin) {
      const { jfabPhone, jfabName } = resolveSupplierAndLogisticsContacts(allWorkers, allContacts, false);
      const normSpeaker = whatsapp.normalizeE164Phone(speakerPhone);
      if (jfabPhone && normSpeaker === jfabPhone) {
        callerIdentity.type = 'SUPPLIER';
        callerIdentity.name = jfabName;
        callerIdentity.roles = ['Fabrication'];
        console.log('[Supplier Gate] Recognized registered paint supplier ' + (jfabName) + ' (+' + (normSpeaker) + '). Routing into Supplier Pipeline.');
      } else {
        console.log('[Client Concierge] Intercepted external message from +' + (speakerPhone) + '. Routing to Multimodal Two-Way Concierge & Broadcast Engine.');
        await handleExternalSubscriberReply(message, speakerPhone, dispatchTarget, allSites, allContacts, allWorkers);
        return;
      }
    }

    const sessionSiteId = await recoverPersistedSiteForWorker(allSites, worker, callerIdentity, speakerPhone, dispatchTarget);
    const lookupMaps = buildRecordLookupMaps(allSites, allWorkers, allContacts);

    if (sessionSiteId && allSites.length > 0) {
      site = allSites.find(s => s.id === sessionSiteId) || null;
    }

    if (!site && isGroupMessage && allSites.length > 0) {
      site = allSites.find(s => {
        const gid = String(s.fields['WhatsApp Group ID'] || s.fields['Client Whatsapp Group ID'] || s.fields['Client WhatsApp Group ID'] || '').replace(/\D/g, '');
        return gid && gid.length > 13 && (gid === dispatchTarget || dispatchTarget.includes(gid));
      }) || null;
    }

    const send3Arg = (cfg, target, msg) => whatsapp.sendWhatsAppMessage(cfg || CONFIG, target, msg);

    if (message.type === 'contacts' || Array.isArray(message.contacts)) {
      await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, '📇').catch(() => {});
      await handleContactCardSubscriberFlow({
        waMessage: message,
        instructionText: message.text?.body || '',
        speakerPhone,
        dispatchTarget,
        callerIdentity,
        allSites,
        allContacts,
        lookupMaps,
        isAuthorized: canAssignSubscribers
      });
      return;
    }

    const interactiveButtonId = message.interactive?.button_reply?.id || message.interactive?.list_reply?.id || '';

    const webhookCtx = {
      message,
      messageId,
      interactiveButtonId,
      speakerPhone,
      dispatchTarget,
      displayBotPhone,
      site,
      worker,
      callerIdentity,
      userRoles,
      isMasterAdmin,
      allSites,
      allWorkers,
      allContacts,
      lookupMaps,
      hasPayrollAccess,
      hasBookkeepingAccess,
      hasFinanceAccess,
      hasInventoryAccess,
      canAssignSubscribers,
      canRemoteBind,
      send3Arg
    };

    if (interactiveButtonId) {
      const handledInteractive = await handleWebhookInteractiveAction(webhookCtx);
      if (handledInteractive) return;
    }

    if (message.type === 'location') {
      await handleWebhookLocationPin(webhookCtx);
      return;
    }

    if (message.type === 'video' || message.type === 'image' || message.type === 'document') {
      await handleWebhookVisualMediaBurst(webhookCtx);
      return;
    }

    if (message.type === 'audio' || message.type === 'voice') {
      await handleWebhookVoiceMemo(webhookCtx);
      return;
    }

    await handleWebhookTextAndCommands(webhookCtx);
  } catch (err) {
    console.error('[CRITICAL] Webhook handler crash:', err.message);
  }
});
// === END OF CHUNK 11 OF 12 ===
// === START OF CHUNK 12 OF 12 ===
// ====================================================================
// 5. IDENTITY BOUNCER, DIRECT v25.0 MAID MEDIA ENGINE & ATOMIC BOOT
// ====================================================================

const zlib = require('zlib');

async function resolveIdentity(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  const e164 = whatsapp.normalizeE164Phone
    ? whatsapp.normalizeE164Phone(digits)
    : (digits.length === 10 ? ('1' + digits) : digits);

  if (e164 === CONFIG.meta.targetVerifiedPhone || digits === CONFIG.meta.targetVerifiedPhone || digits === '14379287172') {
    const workers = await getCachedWorkers();
    const match = workers.find(w => {
      const p = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '').replace(/\D/g, '');
      return p && (p === e164 || p === digits || p.slice(-10) === e164.slice(-10));
    });
    const rawRoles = match?.fields?.['Role'];
    const roles = Array.isArray(rawRoles) ? rawRoles : (rawRoles ? [String(rawRoles)] : ['Executive Leadership', 'Payroll', 'Bookkeeping']);
    return {
      type: 'WORKER',
      name: match?.fields?.['Full Name'] || 'Bob Burk',
      language: match?.fields?.['Language'] || 'English',
      roles,
      phone: e164,
      workerRecord: match || null
    };
  }

  try {
    const workers = await getCachedWorkers();
    const match = workers.find(w => {
      const p = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '').replace(/\D/g, '');
      return p && (p === e164 || p === digits || p.slice(-10) === e164.slice(-10));
    });
    if (match) {
      const rawRoles = match.fields['Role'];
      const roles = Array.isArray(rawRoles) ? rawRoles : (rawRoles ? [String(rawRoles)] : ['Field Installer']);
      return {
        type: 'WORKER',
        name: match.fields['Full Name'] || 'Field Operative',
        language: match.fields['Language'] || 'English',
        roles,
        phone: e164,
        workerRecord: match
      };
    }
  } catch (err) {
    console.warn('[Bouncer] Worker lookup warning:', err.message);
  }

  return {
    type: 'UNKNOWN',
    name: ('+' + (e164 || digits)),
    language: 'English',
    roles: [],
    phone: e164 || digits,
    workerRecord: null
  };
}

let cachedApprovedWabaTemplates = null;
let cachedApprovedWabaTemplatesAtMs = 0;
const WABA_TEMPLATE_CACHE_TTL_MS = 5 * 60 * 1000;
const cachedMetaHeroMediaIdsByUrl = new Map();
const outboundTemplatePayloadsByWamid = new Map();
let cachedGeneratedHeroPngBuffer = null;

/**
 * Generates a Meta-compliant 600x315 (1.91:1 WhatsApp Header aspect ratio) 24-bit RGB PNG
 * in pure Node.js using `zlib` + IEEE 802.3 CRC32 (Bounce Padel court turf navy/emerald
 * with crisp white padel court boundary & service lines). Zero external dependencies,
 * passes Meta's async header image transcoder with zero 131053 rejections.
 */
function buildMetaCompliantFallbackHeroPng() {
  if (Buffer.isBuffer(cachedGeneratedHeroPngBuffer)) {
    return cachedGeneratedHeroPngBuffer;
  }

  const width = 600;
  const height = 315;
  const rowStride = 1 + width * 3;
  const rawData = Buffer.alloc(rowStride * height);

  const padLeft = 60;
  const padRight = width - 60;
  const padTop = 35;
  const padBottom = height - 35;
  const midX = Math.floor(width / 2);
  const midY = Math.floor(height / 2);
  const svcLeft = padLeft + 95;
  const svcRight = padRight - 95;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowStride;
    rawData[rowOffset] = 0; // PNG filter type 0 (None)

    const inCourt = y >= padTop && y <= padBottom;
    for (let x = 0; x < width; x++) {
      const px = rowOffset + 1 + x * 3;
      let r = 14;
      let g = 34;
      let b = 56;

      if (inCourt && x >= padLeft && x <= padRight) {
        // Bounce Padel royal blue / emerald court surface gradient
        r = 19;
        g = 82 + Math.floor((y - padTop) * 0.08);
        b = 148;

        const isOuterBorder =
          y - padTop < 4 ||
          padBottom - y < 4 ||
          x - padLeft < 4 ||
          padRight - x < 4;

        const isNetLine = Math.abs(x - midX) <= 2;
        const isServiceLine = Math.abs(x - svcLeft) <= 2 || Math.abs(x - svcRight) <= 2;
        const isCenterServiceLine = x >= svcLeft && x <= svcRight && Math.abs(y - midY) <= 2;

        if (isOuterBorder || isNetLine || isServiceLine || isCenterServiceLine) {
          r = 245;
          g = 248;
          b = 252;
        }
      }

      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
    }
  }

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c >>> 0;
  }

  const crc32 = (buf) => {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  };

  const makeChunk = (typeStr, dataBuf) => {
    const typeBuf = Buffer.from(typeStr, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(dataBuf.length, 0);
    const crcInput = Buffer.concat([typeBuf, dataBuf]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(crcInput), 0);
    return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf]);
  };

  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // 8-bit depth
  ihdr[9] = 2;  // Truecolor RGB (type 2)
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const compressedIdat = zlib.deflateSync(rawData, { level: 6 });
  cachedGeneratedHeroPngBuffer = Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressedIdat),
    makeChunk('IEND', Buffer.alloc(0))
  ]);

  return cachedGeneratedHeroPngBuffer;
}

function detectValidImageBufferMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 256) return null;
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
    // Reject micro-PNGs (<100x100 px) that trip Meta's async 131053 header transcoder
    if (buf.length >= 24) {
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      if (w < 100 || h < 100) return null;
    }
    return 'image/png';
  }
  return null;
}

function parseWabaTemplateMetadata(rawTpl = {}) {
  const comps = Array.isArray(rawTpl.components) ? rawTpl.components : [];
  const headerComp = comps.find(c => String(c?.type || '').toUpperCase() === 'HEADER');
  const bodyComp = comps.find(c => String(c?.type || '').toUpperCase() === 'BODY');
  const headerFormat = String(headerComp?.format || 'NONE').toUpperCase();
  const bodyText = String(bodyComp?.text || '');
  const headerText = String(headerComp?.text || '');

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

  const parameterFormat = String(
    rawTpl.parameter_format || (uniqueNamed.length > 0 ? 'NAMED' : 'POSITIONAL')
  ).toUpperCase();

  return {
    id: String(rawTpl.id || '').trim(),
    name: String(rawTpl.name || '').trim(),
    language: String(rawTpl.language || 'en').trim(),
    status: String(rawTpl.status || 'APPROVED').trim().toUpperCase(),
    category: String(rawTpl.category || 'UTILITY').trim().toUpperCase(),
    parameterFormat,
    namedParams: uniqueNamed,
    headerNamedParams: [...new Set(headerNamedMatches)],
    headerFormat,
    hasImageHeader: headerFormat === 'IMAGE',
    hasTextHeader: headerFormat === 'TEXT',
    textHeaderParamCount,
    hasUnsupportedMediaHeader: headerFormat === 'VIDEO' || headerFormat === 'DOCUMENT',
    bodyParamCount
  };
}

async function ensureWabaSubscribedAppsSync(config, explicitWabaId = null) {
  const cfg = config || CONFIG;
  const wabaId = cleanEnv(explicitWabaId || cfg?.meta?.wabaId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);
  if (!wabaId || !accessToken) return { subscribed: false, apps: [] };

  const subUrl = (cfg.meta.graphApiUrl + '/' + encodeURIComponent(wabaId) + '/subscribed_apps');
  let apps = [];

  try {
    const getRes = await fetchWithExponentialBackoff(subUrl, {
      headers: { 'Authorization': ('Bearer ' + accessToken) }
    }, 1, 10000);
    if (getRes && getRes.ok) {
      const getJson = await getRes.json().catch(() => ({}));
      apps = Array.isArray(getJson?.data)
        ? getJson.data.map(item => item?.whatsapp_business_api_data?.name || item?.whatsapp_business_api_data?.id || 'App')
        : [];
    }

    if (apps.length === 0) {
      const postRes = await fetchWithExponentialBackoff(subUrl, {
        method: 'POST',
        headers: {
          'Authorization': ('Bearer ' + accessToken),
          'Content-Type': 'application/json'
        }
      }, 1, 10000);
      if (postRes && postRes.ok) {
        console.log('[WABA Namespace Sync] Subscribed Meta App to WABA ' + wabaId + ' (subscribed_apps=true).');
        return { subscribed: true, autoBound: true, apps: ['Auto-Subscribed'] };
      }
    } else {
      return { subscribed: true, autoBound: false, apps };
    }
  } catch (err) {
    console.warn('[WABA Namespace Sync Warning]:', err.message);
  }

  return { subscribed: apps.length > 0, autoBound: false, apps };
}

async function fetchLiveApprovedWabaTemplates(config, forceRefresh = false) {
  const cfg = config || CONFIG;
  const now = Date.now();
  if (!forceRefresh && Array.isArray(cachedApprovedWabaTemplates) && (now - cachedApprovedWabaTemplatesAtMs) < WABA_TEMPLATE_CACHE_TTL_MS) {
    return cachedApprovedWabaTemplates;
  }

  const wabaId = cleanEnv(cfg?.meta?.wabaId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);
  if (!wabaId || !accessToken) return cachedApprovedWabaTemplates || [];

  try {
    const fieldsParam = 'id,name,language,status,category,parameter_format,components';
    const url = (cfg.meta.graphApiUrl + '/' + encodeURIComponent(wabaId) + '/message_templates?limit=100&fields=' + fieldsParam);
    const res = await fetchWithExponentialBackoff(url, {
      headers: { 'Authorization': ('Bearer ' + accessToken) }
    }, 1, 12000);
    if (!res || !res.ok) return cachedApprovedWabaTemplates || [];

    const data = await res.json().catch(() => ({}));
    const rawList = Array.isArray(data?.data) ? data.data : [];
    const approved = rawList
      .filter(t => {
        const st = String(t?.status || '').trim().toUpperCase();
        return st.startsWith('APPROVED') || st === 'ACTIVE';
      })
      .map(parseWabaTemplateMetadata)
      .filter(t => t.name && !t.hasUnsupportedMediaHeader);

    cachedApprovedWabaTemplates = approved;
    cachedApprovedWabaTemplatesAtMs = now;
    return approved;
  } catch (err) {
    console.warn('[WABA Live Template Discovery Warning]:', err.message);
    return cachedApprovedWabaTemplates || [];
  }
}

async function verifyWabaPhoneAlignmentDirect(config) {
  const cfg = config || CONFIG;
  const configuredWabaId = cleanEnv(cfg?.meta?.wabaId);
  const configuredPhoneId = cleanEnv(cfg?.meta?.phoneNumberId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);

  const result = {
    configuredWabaId,
    configuredPhoneId,
    owningWabaId: configuredWabaId,
    phoneFoundInWaba: false,
    phoneDisplayNumber: '',
    phoneVerifiedName: '',
    phonePlatformType: '',
    phoneAccountMode: '',
    phoneStatus: '',
    templateNamespace: '',
    appSubscribed: false,
    subscribedApps: [],
    tokenScopedWabaIds: [],
    templatesByWaba: {},
    wabaPhones: []
  };

  if (!accessToken) return result;

  if (configuredPhoneId) {
    try {
      const pFields = 'id,display_phone_number,verified_name,code_verification_status,quality_rating,platform_type,account_mode,status,name_status';
      const pUrl = (cfg.meta.graphApiUrl + '/' + encodeURIComponent(configuredPhoneId) + '?fields=' + pFields);
      const pRes = await fetchWithExponentialBackoff(pUrl, {
        headers: { 'Authorization': ('Bearer ' + accessToken) }
      }, 1, 10000);
      if (pRes && pRes.ok) {
        const pData = await pRes.json().catch(() => ({}));
        result.phoneDisplayNumber = String(pData?.display_phone_number || '').trim();
        result.phoneVerifiedName = String(pData?.verified_name || '').trim();
        result.phonePlatformType = String(pData?.platform_type || '').trim();
        result.phoneAccountMode = String(pData?.account_mode || '').trim();
        result.phoneStatus = String(pData?.status || '').trim();
      }
    } catch (err) {
      console.warn('[Phone Node Inspection Warning]:', err.message);
    }
  }

  const discoveredWabaSet = new Set();
  if (configuredWabaId) discoveredWabaSet.add(configuredWabaId);

  try {
    const dbgUrl = (cfg.meta.graphApiUrl + '/debug_token?input_token=' + encodeURIComponent(accessToken) + '&access_token=' + encodeURIComponent(accessToken));
    const dbgRes = await fetchWithExponentialBackoff(dbgUrl, {}, 1, 10000);
    if (dbgRes && dbgRes.ok) {
      const dbgData = await dbgRes.json().catch(() => ({}));
      const scopes = Array.isArray(dbgData?.data?.granular_scopes) ? dbgData.data.granular_scopes : [];
      for (const sc of scopes) {
        if (
          (sc?.scope === 'whatsapp_business_management' || sc?.scope === 'whatsapp_business_messaging') &&
          Array.isArray(sc.target_ids)
        ) {
          sc.target_ids.forEach(id => {
            const cleanId = String(id || '').trim();
            if (cleanId) discoveredWabaSet.add(cleanId);
          });
        }
      }
    }
  } catch (err) {
    console.warn('[Token Scope Audit Warning]:', err.message);
  }

  try {
    const bizUrl = (cfg.meta.graphApiUrl + '/me/businesses?fields=id,name,owned_whatsapp_business_accounts{id,name,message_template_namespace},client_whatsapp_business_accounts{id,name,message_template_namespace}');
    const bizRes = await fetchWithExponentialBackoff(bizUrl, {
      headers: { 'Authorization': ('Bearer ' + accessToken) }
    }, 1, 10000);
    if (bizRes && bizRes.ok) {
      const bizJson = await bizRes.json().catch(() => ({}));
      const businesses = Array.isArray(bizJson?.data) ? bizJson.data : [];
      for (const b of businesses) {
        const owned = Array.isArray(b?.owned_whatsapp_business_accounts?.data) ? b.owned_whatsapp_business_accounts.data : [];
        const client = Array.isArray(b?.client_whatsapp_business_accounts?.data) ? b.client_whatsapp_business_accounts.data : [];
        [...owned, ...client].forEach(w => {
          const cleanId = String(w?.id || '').trim();
          if (cleanId) discoveredWabaSet.add(cleanId);
        });
      }
    }
  } catch (err) {}

  result.tokenScopedWabaIds = [...discoveredWabaSet];

  for (const candWabaId of result.tokenScopedWabaIds) {
    try {
      const [wabaMetaRes, phonesRes, tplsRes] = await Promise.all([
        fetchWithExponentialBackoff(
          cfg.meta.graphApiUrl + '/' + encodeURIComponent(candWabaId) + '?fields=id,name,message_template_namespace,account_review_status',
          { headers: { 'Authorization': ('Bearer ' + accessToken) } },
          1,
          10000
        ),
        fetchWithExponentialBackoff(
          cfg.meta.graphApiUrl + '/' + encodeURIComponent(candWabaId) + '/phone_numbers?fields=id,display_phone_number,verified_name',
          { headers: { 'Authorization': ('Bearer ' + accessToken) } },
          1,
          10000
        ),
        fetchWithExponentialBackoff(
          cfg.meta.graphApiUrl + '/' + encodeURIComponent(candWabaId) + '/message_templates?limit=50&fields=name,language,status',
          { headers: { 'Authorization': ('Bearer ' + accessToken) } },
          1,
          10000
        )
      ]);

      const wabaMeta = wabaMetaRes && wabaMetaRes.ok ? await wabaMetaRes.json().catch(() => ({})) : {};
      const phonesData = phonesRes && phonesRes.ok ? await phonesRes.json().catch(() => ({})) : {};
      const phoneList = Array.isArray(phonesData?.data) ? phonesData.data : [];
      const ownsConfiguredPhone = phoneList.some(p => String(p?.id || '').trim() === configuredPhoneId);

      const tplsData = tplsRes && tplsRes.ok ? await tplsRes.json().catch(() => ({})) : {};
      const tplList = (Array.isArray(tplsData?.data) ? tplsData.data : []).map(
        t => (t.name + '[' + t.language + ':' + t.status + ']')
      );

      result.templatesByWaba[candWabaId] = {
        wabaName: String(wabaMeta?.name || '').trim(),
        namespace: String(wabaMeta?.message_template_namespace || '').trim(),
        ownsPhone: ownsConfiguredPhone,
        phones: phoneList.map(p => (p.id + ' (' + (p.display_phone_number || p.verified_name || '') + ')')),
        templates: tplList
      };

      if (candWabaId === configuredWabaId) {
        result.wabaPhones = phoneList;
        if (wabaMeta?.message_template_namespace) {
          result.templateNamespace = String(wabaMeta.message_template_namespace).trim();
        }
        if (ownsConfiguredPhone) result.phoneFoundInWaba = true;
      }

      if (ownsConfiguredPhone) {
        result.owningWabaId = candWabaId;
        if (wabaMeta?.message_template_namespace) {
          result.templateNamespace = String(wabaMeta.message_template_namespace).trim();
        }
        if (candWabaId === configuredWabaId) result.phoneFoundInWaba = true;
      }
    } catch (err) {
      console.warn('[WABA Portfolio Audit Warning] ' + candWabaId + ':', err.message);
    }
  }

  if (result.owningWabaId) {
    const subCheck = await ensureWabaSubscribedAppsSync(cfg, result.owningWabaId);
    result.appSubscribed = subCheck.subscribed;
    result.subscribedApps = subCheck.apps;
  }

  return result;
}

function sanitizeColdTemplateParam(val, fallback = 'Bounce Padel') {
  const cleaned = String(val || fallback)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 500);
  return cleaned || fallback;
}

function buildOrderedApprovedTemplateCandidates(approvedList = [], preferredNames = []) {
  const ordered = [];
  const seen = new Set();

  for (const cand of preferredNames) {
    const cleanCand = String(cand || '').trim().toLowerCase();
    if (!cleanCand) continue;
    for (const tpl of approvedList) {
      const key = tpl.name + '::' + tpl.language;
      if (tpl.name.toLowerCase() === cleanCand && !seen.has(key)) {
        seen.add(key);
        ordered.push(tpl);
      }
    }
  }

  for (const tpl of approvedList) {
    if (tpl.category === 'AUTHENTICATION' || tpl.name === 'hello_world') continue;
    const key = tpl.name + '::' + tpl.language;
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(tpl);
    }
  }

  return ordered;
}

function isLikelyStaticHttpsImageUrl(u) {
  if (typeof u !== 'string') return false;
  const trimmed = u.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  if (/\.(?:mp4|mov|ogg|mp3|webm|pdf)(?:\?|$)/i.test(trimmed)) return false;
  return true;
}

function extractImageFromAirtableField(rawVal) {
  if (!rawVal) return null;
  if (Array.isArray(rawVal)) {
    for (let i = rawVal.length - 1; i >= 0; i--) {
      const entry = rawVal[i];
      const u = typeof entry === 'string' ? entry : (entry?.thumbnails?.large?.url || entry?.url || '');
      if (isLikelyStaticHttpsImageUrl(u)) return String(u).trim();
    }
    return null;
  }
  const lines = String(rawVal).split(/[\s,\n]+/).map(s => s.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (isLikelyStaticHttpsImageUrl(lines[i])) return lines[i];
  }
  return null;
}

async function resolveBestHeroImageUrlForSiteAsync(activeCfg, explicitImageUrl = null, targetSite = null) {
  if (isLikelyStaticHttpsImageUrl(explicitImageUrl)) return explicitImageUrl.trim();

  if (targetSite?.id && latestSiteBatchHeroUrls.has(targetSite.id)) {
    const cachedHero = latestSiteBatchHeroUrls.get(targetSite.id)?.imageUrl;
    if (isLikelyStaticHttpsImageUrl(cachedHero)) return cachedHero.trim();
  }

  if (targetSite?.fields) {
    const fromSiteField = extractImageFromAirtableField(targetSite.fields['Latest Video Link']);
    if (fromSiteField) return fromSiteField;
  }

  // Check Reports 2['Verified Image'] for an authentic court photo (first for targetSite, then latest across Reports 2)
  try {
    const reportsUrl =
      activeCfg.airtable.endpoint + '/' + activeCfg.airtable.baseId + '/' +
      encodeURIComponent(airtableSchemaCache.reportsTable || 'Reports 2') +
      '?pageSize=25&sort%5B0%5D%5Bfield%5D=Created%20Time&sort%5B0%5D%5Bdirection%5D=desc';
    const rRes = await airtablePacedFetch(reportsUrl, {
      headers: { 'Authorization': ('Bearer ' + activeCfg.airtable.apiKey) }
    }, 1);
    if (rRes && rRes.ok) {
      const rJson = await rRes.json().catch(() => ({}));
      const recs = Array.isArray(rJson?.records) ? rJson.records : [];
      if (targetSite?.id) {
        for (const rec of recs) {
          const linkedSites = rec?.fields?.['Sites'];
          if (Array.isArray(linkedSites) && linkedSites.includes(targetSite.id)) {
            const vImg = extractImageFromAirtableField(rec.fields['Verified Image']);
            if (vImg) return vImg;
          }
        }
      }
      for (const rec of recs) {
        const vImg = extractImageFromAirtableField(rec?.fields?.['Verified Image']);
        if (vImg) return vImg;
      }
    }
  } catch (e) {}

  if (Array.isArray(memoryCache.sites)) {
    for (const s of memoryCache.sites) {
      const hit = extractImageFromAirtableField(s?.fields?.['Latest Video Link']);
      if (hit) return hit;
    }
  }

  if (isLikelyStaticHttpsImageUrl(activeCfg?.meta?.defaultHeroImageUrl)) {
    return activeCfg.meta.defaultHeroImageUrl.trim();
  }

  return null;
}

/**
 * Uploads verified >=100x100 JPEG/PNG image bytes directly to Meta Graph v25.0 /{phoneNumberId}/media
 * WITH `messaging_account_id` in the multipart form, falling back to a generated 600x315 24-bit RGB
 * Bounce Padel court banner PNG so Meta's async header transcoder never rejects with 131053.
 */
async function uploadImageToMetaMediaId(activeCfg, imageUrl, optionalBuffer = null, owningWabaId = null) {
  if (!activeCfg?.meta?.phoneNumberId || !activeCfg?.meta?.accessToken) return null;

  const wabaId = cleanEnv(owningWabaId || activeCfg?.meta?.wabaId);
  const rawUrl = String(imageUrl || '').trim();
  const cacheKey = optionalBuffer ? null : ((wabaId || 'std') + '::600x315::' + (rawUrl || 'generated_court_banner'));

  if (cacheKey && cachedMetaHeroMediaIdsByUrl.has(cacheKey)) {
    const cached = cachedMetaHeroMediaIdsByUrl.get(cacheKey);
    if (Date.now() - cached.createdAtMs < 20 * 60 * 1000) {
      return cached.mediaId;
    }
    cachedMetaHeroMediaIdsByUrl.delete(cacheKey);
  }

  let imgBuf = Buffer.isBuffer(optionalBuffer) ? optionalBuffer : null;
  let mimeType = detectValidImageBufferMime(imgBuf);
  if (!mimeType) imgBuf = null;

  if (!imgBuf && rawUrl && /^https:\/\//i.test(rawUrl)) {
    try {
      const dlRes = await fetchWithExponentialBackoff(rawUrl, {
        headers: { 'User-Agent': 'TitanOS/6.4.7', 'Accept': 'image/jpeg,image/png' }
      }, 1, 12000);
      if (dlRes && dlRes.ok) {
        const arrBuf = await dlRes.arrayBuffer();
        const candidateBuf = arrBuf ? Buffer.from(arrBuf) : null;
        const detectedMime = detectValidImageBufferMime(candidateBuf);
        if (detectedMime) {
          imgBuf = candidateBuf;
          mimeType = detectedMime;
        } else {
          console.warn('[Meta Media Upload] Source URL was expired/video/non-image; using 600x315 Bounce Padel RGB PNG banner.');
        }
      }
    } catch (dlErr) {
      console.warn('[Meta Media Upload] Source image download warning:', dlErr.message);
    }
  }

  if (!imgBuf || !mimeType) {
    imgBuf = buildMetaCompliantFallbackHeroPng();
    mimeType = 'image/png';
  }

  const v25Base = String(activeCfg?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
  const cfgBase = String(activeCfg?.meta?.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');

  const uploadTargets = [
    ...(wabaId ? [{ label: 'v25+MAID', url: (v25Base + '/' + activeCfg.meta.phoneNumberId + '/media'), includeMaid: true }] : []),
    { label: 'v25', url: (v25Base + '/' + activeCfg.meta.phoneNumberId + '/media'), includeMaid: false },
    { label: 'cfg', url: (cfgBase + '/' + activeCfg.meta.phoneNumberId + '/media'), includeMaid: false }
  ];

  for (const ep of uploadTargets) {
    try {
      const boundary = '----TitanMetaMedia' + crypto.randomUUID().replace(/-/g, '');
      const ext = mimeType === 'image/png' ? 'png' : 'jpg';
      let formHeader =
        '--' + boundary + '\r\n' +
        'Content-Disposition: form-data; name="messaging_product"\r\n\r\n' +
        'whatsapp\r\n';

      if (ep.includeMaid && wabaId) {
        formHeader +=
          '--' + boundary + '\r\n' +
          'Content-Disposition: form-data; name="messaging_account_id"\r\n\r\n' +
          wabaId + '\r\n';
      }

      formHeader +=
        '--' + boundary + '\r\n' +
        'Content-Disposition: form-data; name="type"\r\n\r\n' +
        mimeType + '\r\n' +
        '--' + boundary + '\r\n' +
        'Content-Disposition: form-data; name="file"; filename="court_update.' + ext + '"\r\n' +
        'Content-Type: ' + mimeType + '\r\n\r\n';

      const pre = Buffer.from(formHeader, 'utf8');
      const post = Buffer.from('\r\n--' + boundary + '--\r\n', 'utf8');
      const multipartBody = Buffer.concat([pre, imgBuf, post]);

      let uploadJson = null;
      if (whatsapp && typeof whatsapp.postRawHttpsBuffer === 'function') {
        const rawUp = await whatsapp.postRawHttpsBuffer(
          ep.url,
          {
            'Authorization': ('Bearer ' + activeCfg.meta.accessToken),
            'Content-Type': ('multipart/form-data; boundary=' + boundary)
          },
          multipartBody,
          20000
        );
        if (rawUp && rawUp.ok) {
          uploadJson = JSON.parse(rawUp.bodyText || '{}');
        } else {
          console.warn('[Meta Media Upload] [' + ep.label + '] HTTP ' + (rawUp ? rawUp.status : 'NET') + ': ' + String(rawUp?.bodyText || '').slice(0, 160));
        }
      } else {
        const upRes = await fetchWithExponentialBackoff(ep.url, {
          method: 'POST',
          headers: {
            'Authorization': ('Bearer ' + activeCfg.meta.accessToken),
            'Content-Type': ('multipart/form-data; boundary=' + boundary)
          },
          body: multipartBody
        }, 1, 20000);
        if (upRes && upRes.ok) {
          uploadJson = await upRes.json().catch(() => ({}));
        }
      }

      const mediaId = uploadJson?.id ? String(uploadJson.id).trim() : null;
      if (mediaId) {
        if (cacheKey) {
          cachedMetaHeroMediaIdsByUrl.set(cacheKey, { mediaId, createdAtMs: Date.now() });
        }
        console.log('[Meta Media Upload] [' + ep.label + '] Uploaded verified ' + mimeType + ' (' + imgBuf.length + 'B) -> media_id=' + mediaId);
        return mediaId;
      }
    } catch (err) {
      console.warn('[Meta Media Upload] [' + ep.label + '] Exception:', err.message);
    }
  }

  return null;
}

function buildTemplateBodyParamsForSchema(tplMeta, fourSlots) {
  const [courtName, phaseLabel, progressLabel, latestUpdate] = fourSlots.map(v => sanitizeColdTemplateParam(v));

  if (tplMeta.parameterFormat === 'NAMED' && Array.isArray(tplMeta.namedParams) && tplMeta.namedParams.length > 0) {
    return tplMeta.namedParams.map((pName, idx) => {
      const lower = String(pName || '').toLowerCase();
      let val = latestUpdate;
      if (/project|site|court|club|venue|location|name/.test(lower)) val = courtName;
      else if (/milestone|stage|gate|phase|task|status|alert/.test(lower) && idx <= 1) val = phaseLabel;
      else if (/progress|readiness|percent|bar|request|from/.test(lower)) val = progressLabel;
      else if (/summary|detail|note|update|message|description/.test(lower)) val = latestUpdate;
      else if (idx === 0) val = courtName;
      else if (idx === 1) val = phaseLabel;
      else if (idx === 2) val = progressLabel;
      return { type: 'text', parameter_name: pName, text: val };
    });
  }

  const count = Number.isInteger(tplMeta.bodyParamCount) ? tplMeta.bodyParamCount : 4;
  if (count <= 0) return [];
  if (count === 1) {
    return [{ type: 'text', text: sanitizeColdTemplateParam(courtName + ' — ' + phaseLabel + ': ' + latestUpdate) }];
  }
  if (count === 2) {
    return [
      { type: 'text', text: sanitizeColdTemplateParam(courtName + ' (' + phaseLabel + ')') },
      { type: 'text', text: latestUpdate }
    ];
  }
  if (count === 3) {
    return [
      { type: 'text', text: courtName },
      { type: 'text', text: sanitizeColdTemplateParam(phaseLabel + ' (' + progressLabel + ') — ' + latestUpdate) },
      { type: 'text', text: sanitizeColdTemplateParam(progressLabel) }
    ];
  }

  const params = [
    { type: 'text', text: courtName },
    { type: 'text', text: phaseLabel },
    { type: 'text', text: progressLabel },
    { type: 'text', text: latestUpdate }
  ];
  while (params.length < count) {
    params.push({ type: 'text', text: 'Bounce Padel' });
  }
  return params.slice(0, count);
}

async function postDirectApprovedWabaTemplate(activeCfg, cleanRecipient, tpl, slotsObj = {}) {
  const phoneNumberId = cleanEnv(activeCfg?.meta?.phoneNumberId);
  const wabaId = cleanEnv(slotsObj.owningWabaId || activeCfg?.meta?.wabaId);
  const baseGraphUrl = String(activeCfg?.meta?.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');
  const v25GraphUrl = String(activeCfg?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
  const v22GraphUrl = 'https://graph.facebook.com/v22.0';

  const courtName = sanitizeColdTemplateParam(slotsObj.courtName, 'Bounce Padel Court');
  const phaseLabel = sanitizeColdTemplateParam(slotsObj.phaseLabel, 'In Progress');
  const progressLabel = sanitizeColdTemplateParam(slotsObj.progressLabel, 'On Track');
  const latestUpdate = sanitizeColdTemplateParam(slotsObj.latestUpdate, 'Field progress verified.');

  const bodyParams = Array.isArray(slotsObj.explicitBodyParams) && slotsObj.explicitBodyParams.length === tpl.bodyParamCount
    ? slotsObj.explicitBodyParams.map((v, idx) => {
        const pObj = { type: 'text', text: sanitizeColdTemplateParam(v) };
        if (tpl.parameterFormat === 'NAMED' && Array.isArray(tpl.namedParams) && tpl.namedParams[idx]) {
          pObj.parameter_name = tpl.namedParams[idx];
        }
        return pObj;
      })
    : buildTemplateBodyParamsForSchema(tpl, [courtName, phaseLabel, progressLabel, latestUpdate]);

  const headerVariants = [];
  if (tpl.hasImageHeader) {
    const heroBuf = slotsObj.targetSite?.id ? latestSiteBatchHeroUrls.get(slotsObj.targetSite.id)?.jpegBuffer : null;
    const heroUrl = slotsObj.heroImageUrl || await resolveBestHeroImageUrlForSiteAsync(activeCfg, null, slotsObj.targetSite || null);
    const uploadedMediaId = await uploadImageToMetaMediaId(activeCfg, heroUrl, heroBuf, wabaId);
    if (uploadedMediaId) {
      headerVariants.push({
        label: 'media_id',
        comp: { type: 'header', parameters: [{ type: 'image', image: { id: uploadedMediaId } }] }
      });
    }
    if (heroUrl) {
      headerVariants.push({
        label: 'image_link',
        comp: { type: 'header', parameters: [{ type: 'image', image: { link: heroUrl } }] }
      });
    }
  } else if (tpl.hasTextHeader && tpl.textHeaderParamCount > 0) {
    const hdrParams = [];
    for (let i = 0; i < tpl.textHeaderParamCount; i++) {
      const pObj = { type: 'text', text: courtName };
      if (Array.isArray(tpl.headerNamedParams) && tpl.headerNamedParams[i]) {
        pObj.parameter_name = tpl.headerNamedParams[i];
      }
      hdrParams.push(pObj);
    }
    headerVariants.push({
      label: 'text_hdr',
      comp: { type: 'header', parameters: hdrParams }
    });
  } else {
    headerVariants.push({ label: 'no_hdr', comp: null });
  }

  const localeCandidates = tpl.language === 'en' ? ['en', 'en_US'] : [tpl.language, 'en'];

  const transportModes = [];
  if (wabaId) {
    transportModes.push({
      label: 'MAID-v25',
      endpoint: (v25GraphUrl + '/' + phoneNumberId + '/messages'),
      includeMaid: true
    });
    if (baseGraphUrl !== v25GraphUrl && baseGraphUrl !== v22GraphUrl) {
      transportModes.push({
        label: 'MAID-cfg',
        endpoint: (baseGraphUrl + '/' + phoneNumberId + '/messages'),
        includeMaid: true
      });
    }
    transportModes.push({
      label: 'MAID-v22',
      endpoint: (v22GraphUrl + '/' + phoneNumberId + '/messages'),
      includeMaid: true
    });
  }
  transportModes.push({
    label: 'STD',
    endpoint: (baseGraphUrl + '/' + phoneNumberId + '/messages'),
    includeMaid: false
  });

  let lastReason = 'Rejected by Meta';

  for (const langCode of localeCandidates) {
    let sawNon132001Error = false;

    for (const mode of transportModes) {
      let modeUnsupported = false;

      for (const variant of headerVariants) {
        const components = [];
        if (variant.comp) components.push(variant.comp);
        if (bodyParams.length > 0) {
          components.push({ type: 'body', parameters: bodyParams });
        }

        const payload = {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanRecipient,
          ...(mode.includeMaid && wabaId ? { messaging_account_id: wabaId } : {}),
          type: 'template',
          template: {
            name: tpl.name,
            language: { code: langCode },
            ...(components.length > 0 ? { components } : {})
          }
        };

        try {
          const res = await fetchWithExponentialBackoff(mode.endpoint, {
            method: 'POST',
            headers: {
              'Authorization': ('Bearer ' + activeCfg.meta.accessToken),
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          }, 0, 15000);

          if (res && res.ok) {
            const resJson = await res.json().catch(() => ({}));
            const wamid = resJson?.messages?.[0]?.id || null;
            const msgStatus = resJson?.messages?.[0]?.message_status || 'accepted';
            if (wamid) {
              recordMetaDeliveryStatus({
                id: wamid,
                recipient_id: cleanRecipient,
                status: ('accepted:' + tpl.name)
              });
              if (tpl.hasImageHeader) {
                outboundTemplatePayloadsByWamid.set(wamid, {
                  recipient: cleanRecipient,
                  courtName,
                  phaseLabel,
                  progressLabel,
                  latestUpdate,
                  createdAtMs: Date.now()
                });
                for (const [oldId, entry] of outboundTemplatePayloadsByWamid.entries()) {
                  if (Date.now() - entry.createdAtMs > 10 * 60 * 1000) {
                    outboundTemplatePayloadsByWamid.delete(oldId);
                  }
                }
              }
            }
            console.log('[Direct WABA Template] Accepted "' + tpl.name + '" [' + langCode + ' | ' + mode.label + ' | ' + variant.label + '] to +' + cleanRecipient + ' (status=' + msgStatus + ', wamid=' + (wamid || 'ok') + ').');
            return {
              ok: true,
              templateName: tpl.name,
              language: langCode,
              transportMode: (mode.label + ':' + variant.label),
              messageStatus: msgStatus,
              wamid
            };
          }

          const errTxt = res ? await res.text().catch(() => '') : 'Network error';
          let errCode = 0;
          try {
            const parsed = JSON.parse(errTxt);
            const mErr = parsed?.error;
            errCode = Number(mErr?.code || 0);
            lastReason = mErr
              ? ('Code ' + mErr.code + ' (' + mode.label + '): ' + (mErr.error_data?.details || mErr.error_user_msg || mErr.message))
              : ('HTTP ' + (res ? res.status : 'NET') + ': ' + errTxt.slice(0, 140));
          } catch (e) {
            lastReason = ('HTTP ' + (res ? res.status : 'NET') + ': ' + errTxt.slice(0, 140));
          }

          console.warn('[Direct WABA Template] "' + tpl.name + '" [' + langCode + ' | ' + mode.label + ' | ' + variant.label + '] -> ' + lastReason);

          if (
            mode.includeMaid &&
            (errCode === 100 || errCode === 2500 || /messaging_account_id|unknown path|unsupported version/i.test(errTxt))
          ) {
            modeUnsupported = true;
            break;
          }

          if (errCode === 132001 || errTxt.includes('132001')) {
            break;
          } else {
            sawNon132001Error = true;
          }
        } catch (err) {
          lastReason = err.message;
          console.warn('[Direct WABA Template Exception] "' + tpl.name + '" [' + langCode + ' | ' + mode.label + ']:', err.message);
        }
      }

      if (modeUnsupported) continue;
    }

    if (sawNon132001Error) break;
  }

  return { ok: false, reason: lastReason };
}

CONFIG.dispatchColdJoyCannonTemplate = async (cfg, targetPhone, opts = {}) => {
  const activeCfg = cfg || CONFIG;
  const cleanRecipient = whatsapp.normalizeE164Phone
    ? whatsapp.normalizeE164Phone(targetPhone)
    : String(targetPhone || '').replace(/\D/g, '');
  if (!cleanRecipient) return { ok: false, reason: 'Missing recipient phone' };

  let approvedList = await fetchLiveApprovedWabaTemplates(activeCfg, false);
  if (!Array.isArray(approvedList) || approvedList.length === 0) {
    approvedList = await fetchLiveApprovedWabaTemplates(activeCfg, true);
  }

  const preferredNames = [
    opts.templateName,
    activeCfg?.meta?.clientTemplateName,
    ACTIVE_CLIENT_TEMPLATE_NAME,
    'court_status_update_v2',
    'court_status_update',
    'joy_cannon_update',
    'titan_ops_alert'
  ].filter(Boolean);

  const candidates = buildOrderedApprovedTemplateCandidates(approvedList, preferredNames);
  if (candidates.length === 0) {
    return {
      ok: false,
      reason: 'No live APPROVED/ACTIVE templates found on WABA ' + (activeCfg?.meta?.wabaId || 'unset')
    };
  }

  const heroImageUrl = await resolveBestHeroImageUrlForSiteAsync(activeCfg, opts.imageUrl, opts.targetSite || null);
  const failureReasons = [];

  for (const tpl of candidates) {
    const attempt = await postDirectApprovedWabaTemplate(activeCfg, cleanRecipient, tpl, {
      owningWabaId: activeCfg?.meta?.wabaId,
      targetSite: opts.targetSite || null,
      heroImageUrl,
      courtName: opts.courtName || 'Bounce Padel Court',
      phaseLabel: opts.phaseLabel || 'In Progress',
      progressLabel: opts.progressLabel || 'On Track',
      latestUpdate: opts.latestUpdate || 'Field progress verified.'
    });

    if (attempt.ok) {
      return attempt;
    }
    failureReasons.push(tpl.name + '[' + tpl.language + ']: ' + attempt.reason);
  }

  return {
    ok: false,
    reason: failureReasons.join(' | ').slice(0, 380) || 'All live approved templates rejected by Meta'
  };
};

CONFIG.dispatchColdOpsAlertTemplate = async (cfg, targetPhone, opts = {}) => {
  const activeCfg = cfg || CONFIG;
  const cleanRecipient = whatsapp.normalizeE164Phone
    ? whatsapp.normalizeE164Phone(targetPhone)
    : String(targetPhone || '').replace(/\D/g, '');
  if (!cleanRecipient) return { ok: false, reason: 'Missing recipient phone' };

  let approvedList = await fetchLiveApprovedWabaTemplates(activeCfg, false);
  if (!Array.isArray(approvedList) || approvedList.length === 0) {
    approvedList = await fetchLiveApprovedWabaTemplates(activeCfg, true);
  }

  const preferredNames = [
    opts.templateName,
    activeCfg?.meta?.opsAlertTemplateName,
    'titan_ops_alert',
    'court_status_update_v2',
    'court_status_update'
  ].filter(Boolean);

  const candidates = buildOrderedApprovedTemplateCandidates(approvedList, preferredNames);
  if (candidates.length === 0) {
    return { ok: false, reason: 'No live APPROVED/ACTIVE template on WABA' };
  }

  const alertTitle = sanitizeColdTemplateParam(opts.alertOrSite, 'Bounce Padel Ops');
  const detailsText = sanitizeColdTemplateParam(opts.details, 'Operational update available.');
  const requestedBy = sanitizeColdTemplateParam(opts.requestedBy, 'Titan OS');

  const failureReasons = [];
  for (const tpl of candidates) {
    const isOps3p = tpl.name === 'titan_ops_alert' && tpl.bodyParamCount === 3;
    const attempt = await postDirectApprovedWabaTemplate(activeCfg, cleanRecipient, tpl, {
      owningWabaId: activeCfg?.meta?.wabaId,
      explicitBodyParams: isOps3p ? [alertTitle, detailsText, requestedBy] : null,
      courtName: alertTitle,
      phaseLabel: 'Operations Alert',
      progressLabel: ('From: ' + requestedBy),
      latestUpdate: detailsText
    });

    if (attempt.ok) {
      return {
        ok: true,
        templateName: attempt.templateName,
        templateUsed: attempt.templateName,
        language: attempt.language,
        transportMode: attempt.transportMode,
        wamid: attempt.wamid
      };
    }
    failureReasons.push(tpl.name + '[' + tpl.language + ']: ' + attempt.reason);
  }

  return {
    ok: false,
    reason: failureReasons.join(' | ').slice(0, 340)
  };
};

function installDirectWabaTemplateBridgeOnWhatsappModule() {
  if (!whatsapp || whatsapp.__directTemplateBridgeInstalled) return;

  whatsapp.dispatchPriorityTemplateCascade = async (cfg, toTarget, variablesObj = {}, headerImageUrl = null) => {
    const res = await CONFIG.dispatchColdJoyCannonTemplate(cfg || CONFIG, toTarget, {
      imageUrl: headerImageUrl,
      courtName: variablesObj?.projectName || 'Bounce Padel Court',
      phaseLabel: variablesObj?.milestoneTitle || 'Milestone Reached',
      progressLabel: variablesObj?.progressStr || 'On Track',
      latestUpdate: variablesObj?.summary || 'Field progress verified.'
    });
    return {
      ok: Boolean(res?.ok),
      reason: res?.reason || null,
      templateUsed: res?.templateName || null,
      wamid: res?.wamid || null
    };
  };

  whatsapp.sendOpsAlertTemplate = async (cfg, toTarget, alertTitle, alertDetails) => {
    const res = await CONFIG.dispatchColdOpsAlertTemplate(cfg || CONFIG, toTarget, {
      alertOrSite: alertTitle,
      details: alertDetails,
      requestedBy: 'Titan OS'
    });
    return {
      ok: Boolean(res?.ok),
      reason: res?.reason || null,
      templateUsed: res?.templateName || null,
      wamid: res?.wamid || null
    };
  };

  const origFailureReplay = typeof whatsapp.handleAsyncDeliveryFailureReplay === 'function'
    ? whatsapp.handleAsyncDeliveryFailureReplay.bind(whatsapp)
    : null;

  whatsapp.handleAsyncDeliveryFailureReplay = async (cfg, statusObj) => {
    try {
      const failedWamid = String(statusObj?.id || '').trim();
      const errs = Array.isArray(statusObj?.errors) ? statusObj.errors : [];
      const hasMediaError131053 = errs.some(e => Number(e?.code) === 131053 || /131053|media upload/i.test(String(e?.title || e?.message || '')));

      if (hasMediaError131053 && failedWamid && outboundTemplatePayloadsByWamid.has(failedWamid)) {
        const saved = outboundTemplatePayloadsByWamid.get(failedWamid);
        outboundTemplatePayloadsByWamid.delete(failedWamid);
        console.warn('[131053 Media Self-Healer] Replaying failed IMAGE template ' + failedWamid + ' to +' + saved.recipient + ' via headerless titan_ops_alert...');
        return await CONFIG.dispatchColdOpsAlertTemplate(cfg || CONFIG, saved.recipient, {
          templateName: 'titan_ops_alert',
          alertOrSite: (saved.courtName + ' — ' + saved.phaseLabel),
          details: (saved.progressLabel + ' | ' + saved.latestUpdate),
          requestedBy: 'Bounce Padel'
        });
      }
    } catch (err) {
      console.warn('[131053 Media Self-Healer Warning]:', err.message);
    }

    if (origFailureReplay) {
      return await origFailureReplay(cfg || CONFIG, statusObj);
    }
    return null;
  };

  whatsapp.__directTemplateBridgeInstalled = true;
  console.log('[WABA Template Guard] Bridged whatsapp.js cold-window cascades to v25.0 MAID 600x315 media_id + 131053 self-healer.');
}

async function handleMetaTemplateDiagnosticOrTest(config, rawCommand, boundSite, dispatchTarget) {
  const cmd = String(rawCommand || '').trim();
  const isJoyTest = /^\/?joy-test\b/i.test(cmd);

  if (!isJoyTest) {
    const alignment = await verifyWabaPhoneAlignmentDirect(config);

    if (alignment.owningWabaId && alignment.owningWabaId !== config.meta.wabaId) {
      console.warn('[WABA Auto-Heal] Phone ' + alignment.configuredPhoneId + ' is owned by WABA ' + alignment.owningWabaId + ' (was ' + config.meta.wabaId + '). Updating active WABA in RAM.');
      config.meta.wabaId = alignment.owningWabaId;
      cachedApprovedWabaTemplates = null;
    }

    const approved = await fetchLiveApprovedWabaTemplates(config, true);

    const tplLines = approved.length > 0
      ? approved.map(t => {
          const hdrBadge = t.hasImageHeader ? 'IMAGE hdr' : (t.hasTextHeader ? ('TEXT hdr(' + t.textHeaderParamCount + ')') : 'no hdr');
          const fmtBadge = t.parameterFormat === 'NAMED' ? ', NAMED' : '';
          return ('• *' + t.name + '* (`' + t.language + '` — ' + t.status + ' | ' + t.bodyParamCount + 'p, ' + hdrBadge + fmtBadge + ')');
        }).join('\n')
      : '• _No live APPROVED/ACTIVE templates returned for WABA `' + (alignment.owningWabaId || alignment.configuredWabaId || 'unset') + '`._';

    const portfolioLines = Object.entries(alignment.templatesByWaba || {}).map(([wId, info]) => {
      const ownTag = info.ownsPhone ? '🟢 OWNS PHONE' : '⚪ Sibling WABA';
      const wName = info.wabaName ? (' ' + info.wabaName) : '';
      return ('• `' + wId + '`' + wName + ' (' + ownTag + '): ' + (info.templates.length > 0 ? info.templates.join(', ') : '_0 templates_'));
    }).join('\n');

    const phoneMetaParts = [
      alignment.phonePlatformType || null,
      alignment.phoneAccountMode || null,
      alignment.phoneStatus || null
    ].filter(Boolean).join(' / ');

    const card =
      '🧩 *TITAN OS | WABA PORTFOLIO & TEMPLATE AUDIT*\n' +
      '──────────────────────────────\n' +
      '• *Configured WABA:* `' + (alignment.configuredWabaId || 'unset') + '`\n' +
      '• *Phone-Owning WABA:* `' + (alignment.owningWabaId || 'unknown') + '`\n' +
      '• *Phone ID:* `' + (alignment.configuredPhoneId || 'unset') + '` ' +
      (alignment.phoneDisplayNumber ? ('(' + alignment.phoneDisplayNumber + ' — ') : '(') +
      (alignment.phoneFoundInWaba ? '🟢 Bound' : '🔴 MISMATCH') + ')\n' +
      (phoneMetaParts ? ('• *Phone Node:* `' + phoneMetaParts + '`\n') : '') +
      '• *App Subscribed:* ' + (alignment.appSubscribed ? ('🟢 Yes (' + (alignment.subscribedApps.join(', ') || 'Active') + ')') : '🔴 Not Subscribed') + '\n' +
      (alignment.templateNamespace ? ('• *Namespace:* `' + alignment.templateNamespace + '`\n') : '') +
      (portfolioLines ? ('──────────────────────────────\n*Token Portfolio WABAs:*\n' + portfolioLines + '\n') : '') +
      '──────────────────────────────\n' +
      tplLines;

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, card.slice(0, 4000));
  }

  const alignment = await verifyWabaPhoneAlignmentDirect(config);
  if (alignment.owningWabaId && alignment.owningWabaId !== config.meta.wabaId) {
    config.meta.wabaId = alignment.owningWabaId;
    await fetchLiveApprovedWabaTemplates(config, true);
  }

  let argText = cmd.replace(/^\/?joy-test\s*/i, '').trim();

  let forcedTemplateName = null;
  const tplMatch = argText.match(/^(ops|titan_ops_alert|court_status_update_v2|court_status_update|joy_cannon_update)\b/i);
  if (tplMatch) {
    forcedTemplateName = tplMatch[1].toLowerCase() === 'ops' ? 'titan_ops_alert' : tplMatch[1].toLowerCase();
    argText = argText.slice(tplMatch[0].length).trim();
  }

  const phoneMatch = argText.match(/(\+?\d[\d\s()-]{8,16})/);
  const targetPhone = phoneMatch
    ? (whatsapp.normalizeE164Phone ? whatsapp.normalizeE164Phone(phoneMatch[1]) : phoneMatch[1].replace(/\D/g, ''))
    : dispatchTarget;

  const siteQuery = argText.replace(phoneMatch ? phoneMatch[0] : '', '').trim();
  const allSites = await getCachedSites(false);
  const targetSite = siteQuery ? findMatchingSite(allSites, siteQuery, boundSite, null) : boundSite;
  const siteName = targetSite ? getSiteDisplayName(targetSite) : 'Bounce Padel Court';

  const res = forcedTemplateName === 'titan_ops_alert'
    ? await config.dispatchColdOpsAlertTemplate(config, targetPhone, {
        templateName: 'titan_ops_alert',
        alertOrSite: ('Milestone Check — ' + siteName),
        details: ('Direct v25.0 MAID Utility template test for ' + siteName + '.'),
        requestedBy: 'Titan OS'
      })
    : await config.dispatchColdJoyCannonTemplate(config, targetPhone, {
        templateName: forcedTemplateName || 'court_status_update_v2',
        targetSite,
        courtName: siteName,
        phaseLabel: 'Forensic Milestone Check',
        progressLabel: 'In Progress — Verified',
        latestUpdate: ('Test Joy Cannon dispatch for ' + siteName + '.')
      });

  return await whatsapp.sendWhatsAppMessage(
    config,
    dispatchTarget,
    res?.ok
      ? ('✅ *Template Accepted by Meta* for +' + targetPhone + '\n• *Template:* `' + res.templateName + '` (`' + res.language + '`)\n• *Transport:* `' + (res.transportMode || 'MAID-v25') + '`\n• *WAMID:* `' + (res.wamid || 'issued') + '`\n_Send `/deliveries` in 3s to confirm final handset receipt._')
      : ('⚠️ *Joy Cannon Template Test Failed:* ' + (res?.reason || 'Unknown error'))
  );
}

function installGlobalQboInvoiceSanitizerHook() {
  if (!finance || typeof finance.qboApiRequest !== 'function' || finance.__invoiceSanitizerWrapped) {
    return;
  }

  const origQboApiRequest = finance.qboApiRequest.bind(finance);
  finance.qboApiRequest = async function wrappedQboApiRequest(cfg, endpoint, method = 'GET', payload = null, ...rest) {
    const cleanEp = String(endpoint || '').trim();
    const upperMethod = String(method || 'GET').trim().toUpperCase();
    const isNewInvoicePost =
      upperMethod === 'POST' &&
      /^\/invoice(?:\?minorversion=\d+)?$/i.test(cleanEp) &&
      payload &&
      typeof payload === 'object' &&
      !payload.Id;

    if (!isNewInvoicePost) {
      return await origQboApiRequest(cfg, endpoint, method, payload, ...rest);
    }

    const lineBlob = JSON.stringify(payload.Line || []);
    const isExplicitRent = /\bmonthly\s+rent\b|\brent\s+payment\b|\btenant\s+rent\b/i.test(lineBlob);
    if (isExplicitRent) {
      return await origQboApiRequest(cfg, endpoint, method, payload, ...rest);
    }

    const hasCleanNumericDoc = /^\d+$/.test(String(payload.DocNumber || '').trim());
    const sanitized = sanitizeOutgoingInvoicePayload(payload, {
      isRentInvoice: false,
      allowExplicitDocNumber: hasCleanNumericDoc
    });

    let autoAssignedDocNum = false;
    if (!sanitized.DocNumber) {
      const nextNum = await getNextSequentialQboInvoiceNumber(cfg || CONFIG);
      if (nextNum) {
        sanitized.DocNumber = nextNum;
        autoAssignedDocNum = true;
      }
    }

    try {
      const firstRes = await origQboApiRequest(cfg, endpoint, method, sanitized, ...rest);
      if ((!firstRes || !firstRes.Invoice?.Id) && autoAssignedDocNum) {
        const retryPayload = { ...sanitized };
        delete retryPayload.DocNumber;
        return await origQboApiRequest(cfg, endpoint, method, retryPayload, ...rest);
      }
      return firstRes;
    } catch (qboErr) {
      if (autoAssignedDocNum) {
        console.warn('[Global QBO Invoice Guard] Retrying POST /invoice without explicit DocNumber:', qboErr.message);
        const retryPayload = { ...sanitized };
        delete retryPayload.DocNumber;
        return await origQboApiRequest(cfg, endpoint, method, retryPayload, ...rest);
      }
      throw qboErr;
    }
  };

  finance.__invoiceSanitizerWrapped = true;
  console.log('[Finance Guard] Installed global sequential numeric QBO Invoice sanitizer hook.');
}

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    version: '6.4.7',
    uptimeSec: Math.round(process.uptime()),
    oracleDocsCount: getActiveOracleURIs().length
  });
});

async function bootTitanSystem() {
  console.log('[Boot] Starting Titan OS V6.4.7 (Single-Threaded Atomic Orchestrator, WEB_CONCURRENCY=1)...');

  installGlobalQboInvoiceSanitizerHook();
  installDirectWabaTemplateBridgeOnWhatsappModule();

  await discoverAirtableBaseSchema(true).catch(err => {
    console.warn('[Boot Schema Discovery Warning]:', err.message);
  });

  const bootAlignment = await verifyWabaPhoneAlignmentDirect(CONFIG).catch(() => null);
  if (bootAlignment?.owningWabaId && bootAlignment.owningWabaId !== CONFIG.meta.wabaId) {
    console.warn('[Boot WABA Auto-Heal] Switching active WABA in RAM from ' + CONFIG.meta.wabaId + ' to phone-owning WABA ' + bootAlignment.owningWabaId);
    CONFIG.meta.wabaId = bootAlignment.owningWabaId;
  }

  await Promise.all([
    getCachedSites(true).catch(() => []),
    getCachedWorkers(true).catch(() => []),
    getCachedContacts(true).catch(() => []),
    getCachedOpenAssignments(true).catch(() => []),
    hydrateQBOCache().catch(() => null),
    fetchLiveApprovedWabaTemplates(CONFIG, true).catch(() => []),
    whatsapp && typeof whatsapp.hydrateWindowStatesFromSupabase === 'function'
      ? whatsapp.hydrateWindowStatesFromSupabase(CONFIG).catch(() => 0)
      : Promise.resolve(0)
  ]);

  if (oracle && typeof oracle.syncOracleDocs === 'function') {
    oracleFileURIs = await oracle.syncOracleDocs(CONFIG).catch(e => {
      console.warn('[Oracle Boot Warning]:', e.message);
      return [];
    });
    if (oracle && typeof oracle.setOracleFileURIs === 'function') {
      oracle.setOracleFileURIs(oracleFileURIs);
    }
  }

  if (gmail && typeof gmail.verifyGmailConnection === 'function') {
    globalThis.__GMAIL_DIAGNOSTIC_RAN__ = true;
    await gmail.verifyGmailConnection(CONFIG).catch(e => console.warn('[Gmail Boot Warning]:', e.message));
  }

  app.listen(CONFIG.port, () => {
    console.log('[Core Engine] System online and listening on PORT ' + (CONFIG.port));
    startFridayNewsletterCron();
    startMonthEndBookkeepingInventoryCron();
    startProactiveMaintenanceReminderCron();
    setInterval(() => {
      pollUnreadInboundEmails().catch(err => console.warn('[Gmail Poller Warning]:', err.message));
    }, 60 * 1000);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[Process Unhandled Rejection]:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Process Uncaught Exception]:', err.message, err.stack || '');
});

bootTitanSystem().catch(err => {
  console.error('[Fatal Boot Error]:', err);
});
// === END OF CHUNK 12 OF 12 ===
