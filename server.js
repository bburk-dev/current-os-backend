// === START OF CHUNK 1 OF 14 ===
const RX_END = String.fromCharCode(36);
/**
 * // ====================================================================
 * // BOUNCE PADEL COURTS — "SERVE. LOVE."
 * // TITAN OS V6.5.2 | Headless WhatsApp ERP, Payroll Engine & Oracle RAG
 * // ====================================================================
 * Module: server.js (CHUNK 1 OF 14)
 * Purpose: Single-Threaded Atomic Boot (WEB_CONCURRENCY=1), Loud Module Boot Diagnostics,
 *          Express Singleton Initialization, Global Outgoing QBO Invoice Sanitizer &
 *          Sequential Numeric DocNumber Resolver (Zero Stale Rent/MORR Bleed), Valid 600x315
 *          zlib PNG Banner Generator (Error 131053 Self-Healer), Native Meta Webhooks
 *          (v21.0 / v25.0 MAID) with Error 131047 Cold-Window Utility Template Fallback,
 *          Interactive WhatsApp List Drawer for 4–10 Nearby Courts, Conditional 3-Mode
 *          Lighting Engine ('No' | 'Yes' | 'Perimeter Lighting' + Gate 6 BOM Trigger),
 *          Durable 18h Site-Binding Expiry + Supabase /checkout, Multi-Court Voice & Text
 *          Site Creation, 3-Button Logistics Swarm (Claim / Unclaim-Give-Back / Complete +
 *          Voice/Text Handoffs), KIT-01 Bulk Install Kit Custody & Cold Voice Kit Sign-Off,
 *          Restored Worker Hours / Half-Court / Full-Court Payroll Pill Approval & Self-Billing
 *          Voucher Engine, 5-Day / 3-Person Crew Scheduling & 2027 Capacity Forecaster,
 *          Sales Funnel Archive Hygiene, and Screenshot-Only Sales Lead Fan-Out (Gmail Poller Off).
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
const zlib = require('zlib');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

// Initialize Express Singleton immediately at top of module so `app` is ALWAYS defined
const app = express();
globalThis.__TITAN_EXPRESS_APP__ = app;
app.use(express.json({
  limit: '50mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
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
 * Generates a valid, non-corrupt 600x315 Navy-and-Emerald Bounce Padel PNG buffer
 * in-memory using native Node `zlib` so Meta's media transcoder never throws Error 131053
 * on micro-images or missing template header images.
 */
let cachedFallbackBannerPng = null;
function generateValidBouncePadelBannerPngBuffer(width = 600, height = 315) {
  if (cachedFallbackBannerPng && width === 600 && height === 315) {
    return cachedFallbackBannerPng;
  }
  try {
    const crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      crcTable[n] = c >>> 0;
    }
    const crc32 = (buf) => {
      let c = 0xffffffff;
      for (let i = 0; i < buf.length; i++) {
        c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
      }
      return (c ^ 0xffffffff) >>> 0;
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

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;  // bit depth
    ihdr[9] = 2;  // RGB truecolor
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const rowBytes = 1 + width * 3;
    const rawScanlines = Buffer.alloc(rowBytes * height);
    for (let y = 0; y < height; y++) {
      const rowOffset = y * rowBytes;
      rawScanlines[rowOffset] = 0; // Filter type 0
      const isAccentBar = y >= height - 18;
      const r = isAccentBar ? 16 : 13;
      const g = isAccentBar ? 185 : 27;
      const b = isAccentBar ? 129 : 42;
      for (let x = 0; x < width; x++) {
        const px = rowOffset + 1 + x * 3;
        rawScanlines[px] = r;
        rawScanlines[px + 1] = g;
        rawScanlines[px + 2] = b;
      }
    }

    const compressed = zlib.deflateSync(rawScanlines, { level: 6 });
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const pngBuf = Buffer.concat([
      signature,
      makeChunk('IHDR', ihdr),
      makeChunk('IDAT', compressed),
      makeChunk('IEND', Buffer.alloc(0))
    ]);

    if (width === 600 && height === 315) {
      cachedFallbackBannerPng = pngBuf;
    }
    return pngBuf;
  } catch (err) {
    console.warn('[Banner PNG Generator Warning]:', err.message);
    return null;
  }
}

/**
 * Resolves the next sequential numeric Invoice DocNumber from QuickBooks Online,
 * ignoring any legacy alphanumeric rent vouchers so customer invoices and progress
 * draws stay strictly sequential numeric ("Be the Water").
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
 * Strips any stale non-numeric DocNumbers or legacy tags from outgoing QBO Invoice payloads.
 * Preserves clean sequential numeric DocNumbers when allowExplicitDocNumber is true or numeric.
 */
function sanitizeOutgoingInvoicePayload(rawPayload = {}, opts = {}) {
  try {
    const payload = JSON.parse(JSON.stringify(rawPayload && typeof rawPayload === 'object' ? rawPayload : {}));
    const staleRentPattern = /\bRNT-[A-Z0-9]+-[A-Z0-9]+\b|\bMORR\b/gi;

    if (typeof payload.DocNumber === 'string') {
      const trimmedDoc = payload.DocNumber.trim();
      const isCleanNumericDoc = /^\d+$/.test(trimmedDoc);
      const hasLegacyAlphaTag =
        /^RNT[-_]/i.test(trimmedDoc) ||
        staleRentPattern.test(trimmedDoc) ||
        (!isCleanNumericDoc && opts.allowExplicitDocNumber !== true);

      if (!trimmedDoc || hasLegacyAlphaTag) {
        delete payload.DocNumber;
      } else {
        payload.DocNumber = trimmedDoc;
      }
    }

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
  version: 'V6.5.2',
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
    baseUrl: 'https://quickbooks.api.intuit.com/v3/company',
    strictNumericInvoices: true
  },
  google: {
    apiKey: cleanEnv(process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_GEO_KEY)
  },
  gmail: {
    autoPollEnabled: false, // Automatic Gmail-to-WhatsApp inbox polling disabled per architecture directive
    screenshotSalesFanoutEnabled: true, // Screenshot -> Sales pill fan-out active
    clientId: cleanEnv(process.env.GMAIL_CLIENT_ID),
    clientSecret: cleanEnv(process.env.GMAIL_CLIENT_SECRET),
    refreshToken: cleanEnv(process.env.GMAIL_REFRESH_TOKEN),
    authenticatedEmail: cleanEnv(process.env.GMAIL_ADDRESS || process.env.GMAIL_USER, 'bburk@bouncepadelcourts.com').toLowerCase()
  },
  scheduleModel: {
    installDaysPerCourt: 5,
    crewSize: 3,
    activeCrewCount: Number(process.env.ACTIVE_CREW_COUNT) || 2,
    outdoorWeatherBufferDays: 1,
    forecast2027TargetCourts: 20,
    forecast2027KnownSeeds: [
      { region: 'Toronto (Outdoor)', courts: 3, indoor: false },
      { region: 'Vancouver (Outdoor)', courts: 2, indoor: false },
      { region: 'Winnipeg (Indoor)', courts: 2, indoor: true }
    ]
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
CONFIG.generateValidBouncePadelBannerPngBuffer = generateValidBouncePadelBannerPngBuffer;
// === END OF CHUNK 1 OF 14 ===
// === START OF CHUNK 2 OF 14 ===
// ====================================================================
// 2. STATE MACHINES, DELIVERY RING BUFFER, CIRCUIT BREAKER & AIRTABLE PACER
// ====================================================================
let oracleFileURIs = [];
let schemaDriftEventCount = 0;
let nextInstallKitSequence = 1;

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
const INSTALL_KIT_BATCH_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const PAYROLL_SUBMISSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OUTBOUND_WAMID_CACHE_TTL_MS = 30 * 60 * 1000;
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_DELIVERY_RING_SIZE = 30;
let serverProCircuitOpenUntil = 0;

const pendingNewSiteRequests = new Map();
const pendingUnboundMediaBatches = new Map();
const pendingCourtSelections = new Map();
const pendingContactCardBatches = new Map();
const recentAssignedSubscriberCards = new Map();
const pendingInstallKitSignoffs = new Map();
const activeInstallKitBatches = new Map();
const pendingPayrollSubmissions = new Map();
const outboundMessagePayloadsByWamid = new Map();
const replayed131047Wamids = new Set();
const processedMessageIds = new Map();
const processedGmailIds = new Set();
const DEDUP_TTL_MS = 300 * 1000;
const draftingSessions = new Map();
const recentEmailThreadsBySender = new Map();
const clientReplySessions = new Map();
const activeAssignmentBroadcasts = new Map();
const recentMetaDeliveries = [];
const latestSiteBatchHeroUrls = new Map();

function allocateNextInstallKitCode() {
  const seq = nextInstallKitSequence++;
  return 'KIT-' + String(seq).padStart(2, '0');
}

function rememberOutboundMessageFor131047Replay(wamid, recipientPhone, replayContext = {}) {
  try {
    const cleanId = String(wamid || '').trim();
    const cleanPhone = String(recipientPhone || '').replace(/\D/g, '');
    if (!cleanId || !cleanPhone) return;

    const now = Date.now();
    for (const [k, v] of outboundMessagePayloadsByWamid.entries()) {
      if (now - (v.timestamp || 0) > OUTBOUND_WAMID_CACHE_TTL_MS) {
        outboundMessagePayloadsByWamid.delete(k);
      }
    }

    outboundMessagePayloadsByWamid.set(cleanId, {
      recipientPhone: cleanPhone,
      alertTitle: String(replayContext.alertTitle || 'Bounce Padel Operations').slice(0, 140),
      alertDetails: String(replayContext.alertDetails || replayContext.text || '').replace(/\s+/g, ' ').trim().slice(0, 420),
      requestedBy: String(replayContext.requestedBy || 'Titan OS').slice(0, 80),
      timestamp: now
    });
  } catch (e) {}
}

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
    const errorsArr = Array.isArray(statusObj.errors) ? statusObj.errors : [];
    const has131047 = errorsArr.some(e => Number(e?.code) === 131047 || String(e?.code || '').includes('131047'));

    let errSummary = errorsArr.length > 0
      ? errorsArr.map(e => ('' + (e.code) + ': ' + (e.title || e.message || 'Unknown error'))).join(' | ')
      : null;

    if (status === 'failed' && has131047 && recipient !== 'unknown' && msgId && !replayed131047Wamids.has(msgId)) {
      replayed131047Wamids.add(msgId);
      const cachedPayload = outboundMessagePayloadsByWamid.get(msgId) || null;
      if (typeof CONFIG.dispatchColdOpsAlertTemplate === 'function') {
        CONFIG.dispatchColdOpsAlertTemplate(CONFIG, recipient, {
          alertOrSite: cachedPayload?.alertTitle || 'Bounce Padel Operations Dispatch',
          details: cachedPayload?.alertDetails || 'New Bounce Padel dispatch or update waiting. Reply to open your 24h session.',
          requestedBy: cachedPayload?.requestedBy || 'Titan OS'
        }).then(repRes => {
          if (repRes && repRes.ok) {
            console.log('[131047 Async Auto-Replay] Replayed cold template to +' + recipient + ' for failed wamid ' + msgId);
          }
        }).catch(repErr => {
          console.warn('[131047 Async Auto-Replay Warning]:', repErr.message);
        });
        errSummary = (errSummary ? (errSummary + ' [Auto-Replayed via Utility Template]') : '131047 [Auto-Replayed via Utility Template]');
      }
    }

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
    const errPart = d.error ? (' — _' + (d.error.slice(0, 95)) + '_') : '';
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

function isArchivedOrLostSite(siteRecord) {
  if (!siteRecord || !siteRecord.fields) return false;
  const f = siteRecord.fields;
  const status = String(f['Site Status'] || '').trim().toUpperCase();
  const mode = String(f['Workflow Mode'] || '').trim().toUpperCase();
  const dep = String(f['Deposit Status'] || '').trim().toUpperCase();
  const lastNote = String(f['Last Note'] || '').trim();

  if (
    status === 'ARCHIVED' ||
    status === 'LOST' ||
    status === 'DEAD' ||
    status === 'CANCELLED' ||
    status === 'CANCELED' ||
    status === 'CLOSED_LOST' ||
    mode === 'ARCHIVED' ||
    dep === 'LOST' ||
    dep === 'CANCELLED'
  ) {
    return true;
  }
  if (/^\[OPPORTUNITY ARCHIVED\s*\/\s*LOST\]/i.test(lastNote)) {
    return true;
  }
  return false;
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

async function syncOracleDocs(forceRefresh = false) {
  try {
    if (!oracle || typeof oracle.syncOracleDocs !== 'function') {
      return oracleFileURIs;
    }
    const synced = await oracle.syncOracleDocs(CONFIG, forceRefresh);
    if (Array.isArray(synced) && synced.length > 0) {
      oracleFileURIs = synced;
    } else if (typeof oracle.getOracleFileURIs === 'function') {
      const fallbackUris = oracle.getOracleFileURIs();
      if (Array.isArray(fallbackUris)) oracleFileURIs = fallbackUris;
    }
    console.log('[Oracle RAG Engine] Active blueprint URIs synced in Gemini File API: ' + oracleFileURIs.length);
    return oracleFileURIs;
  } catch (err) {
    console.warn('[Oracle RAG Engine] syncOracleDocs fallback warning:', err.message);
    return oracleFileURIs;
  }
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

CONFIG.memoryCache = memoryCache;
CONFIG.getCachedOpenAssignments = getCachedOpenAssignments;
CONFIG.getCachedContacts = getCachedContacts;
CONFIG.getCachedSites = getCachedSites;
CONFIG.getCachedWorkers = getCachedWorkers;
CONFIG.isArchivedOrLostSite = isArchivedOrLostSite;
CONFIG.syncOracleDocs = syncOracleDocs;
CONFIG.getActiveOracleURIs = getActiveOracleURIs;
CONFIG.airtableWriteWithAutoDrop = airtableWriteWithAutoDrop;
CONFIG.storePassiveDarkMatterNote = storePassiveDarkMatterNote;
CONFIG.rememberOutboundMessageFor131047Replay = rememberOutboundMessageFor131047Replay;
CONFIG.allocateNextInstallKitCode = allocateNextInstallKitCode;
CONFIG.activeInstallKitBatches = activeInstallKitBatches;
CONFIG.pendingPayrollSubmissions = pendingPayrollSubmissions;
CONFIG.sendWhatsAppButtons = (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, body, btns);
// === END OF CHUNK 2 OF 14 ===
// === START OF CHUNK 3 OF 14 ===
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

/**
 * Inspects JPEG/PNG binary headers to verify width >= 100 and height >= 100
 * so Meta Graph API never rejects template media headers with Error 131053.
 */
function isImageBufferValidForMetaHeader(buf) {
  try {
    if (!Buffer.isBuffer(buf) || buf.length < 32) return false;
    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      return w >= 100 && h >= 100;
    }
    // JPEG magic bytes: FF D8
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) {
          offset++;
          continue;
        }
        const marker = buf[offset + 1];
        if (
          marker === 0xc0 || marker === 0xc1 || marker === 0xc2 || marker === 0xc3 ||
          marker === 0xc5 || marker === 0xc6 || marker === 0xc7 ||
          marker === 0xc9 || marker === 0xca || marker === 0xcb ||
          marker === 0xcd || marker === 0xce || marker === 0xcf
        ) {
          const h = buf.readUInt16BE(offset + 5);
          const w = buf.readUInt16BE(offset + 7);
          return w >= 100 && h >= 100;
        }
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
          offset += 2;
          continue;
        }
        const segLen = buf.readUInt16BE(offset + 2);
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
      return buf.length > 2048;
    }
    return false;
  } catch (e) {
    return false;
  }
}

CONFIG.isImageBufferValidForMetaHeader = isImageBufferValidForMetaHeader;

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
    if (frameBuf && frameBuf.length > 500 && isImageBufferValidForMetaHeader(frameBuf)) {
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
      if (fallbackFrameBuf && fallbackFrameBuf.length > 500 && isImageBufferValidForMetaHeader(fallbackFrameBuf)) {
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
      if (it && it.type === 'image' && it.buffer && isImageBufferValidForMetaHeader(it.buffer)) {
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

    const fallbackPng = generateValidBouncePadelBannerPngBuffer(600, 315);
    if (fallbackPng) {
      const fallbackUrl = await uploadFreshBufferToSupabaseSignedUrl(config, fallbackPng, 'image/png', 'joy_banner');
      batchObj.freshHeroJpegBuffer = fallbackPng;
      batchObj.freshHeroImageUrl = fallbackUrl || null;
      return { jpegBuffer: fallbackPng, imageUrl: fallbackUrl };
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
      '  "command_intent": "NONE | NAVIGATION_QUERY | COURT_SPECS_QUERY | LEDGER_QUERY | QBO_ANALYST_QUERY | READINESS_QUERY | INVENTORY_QUERY | EQUIPMENT_QUERY | LOGISTICS_DISPATCH | INSTALL_KIT_SIGNOFF | PAYROLL_SUBMISSION"\n' +
      '}\n' +
      'Rule: Set is_pure_command_query=true ONLY if the speaker in the video is explicitly executing a command, signing off on an installation hardware kit (INSTALL_KIT_SIGNOFF), submitting weekly hours/court install pay (PAYROLL_SUBMISSION), asking a direct question (directions, specs, readiness, QuickBooks/Airtable numbers), or requesting a logistics dispatch run rather than showing a court build/maintenance progress sweep.';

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
    .filter(e => e.item && e.item.type === 'image' && e.url && (!e.item.buffer || isImageBufferValidForMetaHeader(e.item.buffer)));

  if (imageEntries.length === 0 || !config?.gemini?.apiKey) {
    const fallbackBanner = generateValidBouncePadelBannerPngBuffer(600, 315);
    return {
      heroUrl: newestSignedUrl,
      heroBuffer: fallbackBanner,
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
      return {
        heroUrl: lastImg.url,
        heroBuffer: lastImg.item?.buffer || generateValidBouncePadelBannerPngBuffer(600, 315),
        isClientWorthy: true,
        score: null,
        reason: 'Vision gate unavailable — newest photo selected'
      };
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
      heroBuffer: recentImages[idx]?.item?.buffer || generateValidBouncePadelBannerPngBuffer(600, 315),
      isClientWorthy: worthy,
      score,
      reason
    };
  } catch (err) {
    console.warn('[Joy Cannon Hero Gate] Fallback due to error:', err.message);
    return {
      heroUrl: newestSignedUrl,
      heroBuffer: generateValidBouncePadelBannerPngBuffer(600, 315),
      isClientWorthy: true,
      score: null,
      reason: 'Fallback to newest media on exception'
    };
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

    const sendRes = await originalSendWhatsAppMessage(cfg, target, messageText, ...rest);
    const outWamid = sendRes?.messages?.[0]?.id || sendRes?.wamid || null;
    if (outWamid) {
      rememberOutboundMessageFor131047Replay(outWamid, target, {
        alertTitle: 'Bounce Padel Operations',
        text: typeof messageText === 'string' ? messageText : ''
      });
    }
    return sendRes;
  };
  whatsapp.__milestoneNamingWrapped = true;
}

if (whatsapp && typeof whatsapp.sendWhatsAppButtons === 'function' && !whatsapp.__buttons131047Wrapped) {
  const originalSendWhatsAppButtons = whatsapp.sendWhatsAppButtons.bind(whatsapp);
  whatsapp.sendWhatsAppButtons = async function wrappedSendWhatsAppButtons(cfg, target, bodyText, buttons, ...rest) {
    const sendRes = await originalSendWhatsAppButtons(cfg, target, bodyText, buttons, ...rest);
    const outWamid = sendRes?.messages?.[0]?.id || sendRes?.wamid || null;
    if (outWamid) {
      rememberOutboundMessageFor131047Replay(outWamid, target, {
        alertTitle: 'Bounce Padel Operations Dispatch',
        text: typeof bodyText === 'string' ? bodyText : ''
      });
    }
    return sendRes;
  };
  whatsapp.__buttons131047Wrapped = true;
}
// === END OF CHUNK 3 OF 14 ===
// === START OF CHUNK 4 OF 14 ===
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
      const resJson = await res.json().catch(() => ({}));
      const outWamid = resJson?.messages?.[0]?.id || null;
      if (outWamid) {
        rememberOutboundMessageFor131047Replay(outWamid, cleanRecipient, {
          alertTitle: safeSectionTitle,
          text: bodyText
        });
      }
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

async function syncAutonomousWeatherHoldToSite(selectedSite, weatherCheck, callerName = 'Field Crew') {
  try {
    if (!selectedSite?.id || !weatherCheck || weatherCheck.indoorBypass || weatherCheck.fallbackUsed) return;
    const prevNote = String(selectedSite.fields?.['Last Note'] || '');
    const hadPriorWeatherHold = /\[WEATHER HOLD\]/i.test(prevNote);

    if (!weatherCheck.safe && Array.isArray(weatherCheck.warnings) && weatherCheck.warnings.length > 0) {
      const holdStamp = ('[WEATHER HOLD] ' + callerName + ': ' + weatherCheck.warnings.join(' | '));
      await airtableWriteWithAutoDrop('Sites', {
        'Blocker Active': true,
        'Last Note': prevNote ? (holdStamp + '\n' + prevNote.slice(0, 750)) : holdStamp
      }, selectedSite.id);
      if (selectedSite.fields) selectedSite.fields['Blocker Active'] = true;
    } else if (weatherCheck.safe && hadPriorWeatherHold && selectedSite.fields?.['Blocker Active']) {
      const clearStamp = ('[WEATHER HOLD CLEARED] ' + callerName + ' checked in under clear conditions.');
      await airtableWriteWithAutoDrop('Sites', {
        'Blocker Active': false,
        'Last Note': clearStamp + '\n' + prevNote.replace(/\[WEATHER HOLD\]/gi, '[PRIOR WEATHER HOLD]').slice(0, 750)
      }, selectedSite.id);
      if (selectedSite.fields) selectedSite.fields['Blocker Active'] = false;
    }
  } catch (err) {
    console.warn('[Weather Hold Ledger Sync Warning]:', err.message);
  }
}

async function completeSiteBindingFlow(selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone) {
  const userLat = whatsapp.lastDroppedCoordinates?.get(speakerPhone)?.lat;
  const userLon = whatsapp.lastDroppedCoordinates?.get(speakerPhone)?.lon;

  let dist = 0;
  let evalLat = userLat || null;
  let evalLon = userLon || null;

  try {
    const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, selectedSite, airtableWriteWithAutoDrop);
    if (coords) {
      if (userLat && userLon) {
        dist = whatsapp.haversineDistanceKm(userLat, userLon, coords.lat, coords.lon) * 1000;
      } else {
        evalLat = coords.lat;
        evalLon = coords.lon;
      }
    }
  } catch (geocodingBindingErr) {
    console.warn('[Geocoding Error] Failed to resolve coordinates for binding: ' + (geocodingBindingErr.message));
  }

  let weatherStr = '';
  if (evalLat && evalLon) {
    try {
      const weatherCheck = await evaluateWeatherTripwires(evalLat, evalLon, selectedSite);
      await syncAutonomousWeatherHoldToSite(selectedSite, weatherCheck, callerIdentity?.name || 'Field Crew');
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
    await whatsapp.bindSiteContext(
      CONFIG,
      selectedSite,
      worker,
      callerIdentity,
      dispatchTarget,
      speakerPhone,
      dist,
      evalLat,
      evalLon,
      airtableWriteWithAutoDrop,
      () => selectAlternatingMorningBonus(callerIdentity, speakerPhone),
      weatherStr
    );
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
      '🏟️ Specify the court name to bind remotely—for example: *"Check into Trounce Court 1"* or `/checkin Trounce Court 1`.'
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
      await syncAutonomousWeatherHoldToSite(matchedSite, weatherCheck, callerIdentity?.name || 'Executive');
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
    if (!matched || isExecutiveOrOperationalSite(matched) || isArchivedOrLostSite(matched)) return false;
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
      !isArchivedOrLostSite(s) &&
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
    s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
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
  if (/\b(worker|installer|crew|ticket|daily\s+assignment|hours|payout|bill|invoice|estimate|kit-\d+)\b/i.test(s)) return null;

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
        ('⚠️ Couldn\'t match any active court in `Sites` from:\n*"' + (effectiveInstr.slice(0, 160)) + '"*\n\nReply with the exact court or venue name (e.g., *"Fairgrounds Leaside Court 1 to 6"*), or reply *cancel* to clear.')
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
// === END OF CHUNK 4 OF 14 ===
// === START OF CHUNK 5 OF 14 ===
// ====================================================================
// 2D. LEDGER SELF-HEALER, PROCESS FRICTION TELEMETRY, 5-DAY SCHEDULER & iNOC BRIEF
// ====================================================================

const CUSTOM_RENAME_RX = new RegExp('^/(?:rename-site|heal-site)\\s+(.+?)\\s*(?:=>|->|\\s+to\\s+)\\s*(.+)' + RX_END, 'i');
const HEAL_TARGET_ONLY_RX = new RegExp('^/heal-site\\s+(?!.+?(?:=>|->|\\s+to\\s+))(.+)' + RX_END, 'i');

function isCorruptedConcatenatedSiteTitle(siteRecord) {
  if (!siteRecord || !siteRecord.fields) return false;
  const disp = getSiteDisplayName(siteRecord).toLowerCase();
  const lastNote = String(siteRecord.fields['Last Note'] || '').toLowerCase();
  return (
    disp.includes('court 1 court 2 court 3') ||
    /\bcourt\s*1\b.*\bcourt\s*2\b.*\bcourt\s*3\b/i.test(disp) ||
    (disp.includes('fairgrounds court 1') && lastNote.includes('assign luis to fairgrounds'))
  );
}

async function healOverwrittenSiteName(rawCommand, allSites, dispatchTarget) {
  try {
    const primaryField = airtableSchemaCache.sitesPrimaryField || 'Site Name';
    const freshSites = await getCachedSites(true);
    const pool = Array.isArray(freshSites) && freshSites.length > 0 ? freshSites : (Array.isArray(allSites) ? allSites : []);

    const cleanCmd = String(rawCommand || '').trim();
    const customRename = cleanCmd.match(CUSTOM_RENAME_RX);
    const healTargetOnly = !customRename ? cleanCmd.match(HEAL_TARGET_ONLY_RX) : null;

    let targetRecord = null;
    let restoredName = 'Avalon 1';

    if (customRename) {
      const fromName = customRename[1].trim().replace(/^["']+|["']+$/g, '').toLowerCase();
      restoredName = customRename[2].trim().replace(/^["']+|["']+$/g, '');
      targetRecord =
        pool.find(s => getSiteDisplayName(s).toLowerCase() === fromName) ||
        pool.find(s => fromName.length >= 6 && getSiteDisplayName(s).toLowerCase().includes(fromName));
    } else {
      if (healTargetOnly && healTargetOnly[1].trim()) {
        restoredName = healTargetOnly[1].trim().replace(/^["']+|["']+$/g, '');
      }
      targetRecord = pool.find(s => isCorruptedConcatenatedSiteTitle(s));
    }

    if (!targetRecord) {
      if (dispatchTarget) {
        return await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('ℹ️ Could not find a corrupted site title matching that pattern (it may already be restored to *' + (restoredName) + '*).')
        );
      }
      return { healed: false, reason: 'not_found' };
    }

    const oldCorruptedName = getSiteDisplayName(targetRecord);
    const prevNote = String(targetRecord.fields?.['Last Note'] || '');
    const healStamp = ('[LEDGER SELF-HEALED ' + (new Date().toISOString().split('T')[0]) + '] Restored primary Site Name from "' + oldCorruptedName + '" to "' + restoredName + '".');

    const writeRes = await airtableWriteWithAutoDrop('Sites', {
      [primaryField]: restoredName,
      'Last Note': prevNote ? (healStamp + '\n' + prevNote.slice(0, 800)) : healStamp
    }, targetRecord.id);

    await getCachedSites(true);

    if (writeRes?.success) {
      console.log('[Ledger Self-Healer] Restored corrupted Site Name "' + oldCorruptedName + '" (' + targetRecord.id + ') -> "' + restoredName + '".');
      if (dispatchTarget) {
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
      return { healed: true, recordId: targetRecord.id, from: oldCorruptedName, to: restoredName };
    }

    if (dispatchTarget) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Airtable rejected restoring *' + (restoredName) + '*.'));
    }
    return { healed: false, reason: 'airtable_rejected' };
  } catch (err) {
    console.warn('[Ledger Self-Healer Warning]:', err.message);
    if (dispatchTarget) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Self-heal error: ' + (err.message)));
    }
    return { healed: false, reason: err.message };
  }
}

// One-time autonomous post-boot scan to heal any corrupted concatenated "Court 1 Court 2 Court 3..." Site Name
let bootCorruptedSiteSweepDone = false;
setTimeout(async () => {
  if (bootCorruptedSiteSweepDone) return;
  bootCorruptedSiteSweepDone = true;
  try {
    const sites = Array.isArray(memoryCache.sites) && memoryCache.sites.length > 0
      ? memoryCache.sites
      : await getCachedSites(false);
    if (!Array.isArray(sites) || sites.length === 0) return;

    const corrupted = sites.find(s => isCorruptedConcatenatedSiteTitle(s));
    if (!corrupted) return;

    const avalonExists = sites.some(s => s.id !== corrupted.id && getSiteDisplayName(s).toLowerCase() === 'avalon 1');
    const safeRestoredTitle = avalonExists ? 'Avalon Court 1 (Restored)' : 'Avalon 1';
    await healOverwrittenSiteName('/heal-site ' + safeRestoredTitle, sites, null);
  } catch (err) {
    console.warn('[Boot Site Title Self-Heal Skipped]:', err.message);
  }
}, 18000);

/**
 * Passively estimates directional Process Friction Costs ("Cost of Poor Quality") & Upstream Shop Saves
 * from organic operational signals already recorded on `Daily Assignments` and `Sites` — zero extra UI.
 */
function computePassiveProcessFrictionTelemetry(allSites = [], assignments = []) {
  const RUBRIC_CAD = {
    UPSTREAM_SHOP_SAVE: 25,       // Caught at KIT-01 packing or JFab Crate Gate before truck leaves
    STORE_RECEIPT_RUN_BURN: 125,  // Emergency retail hardware run labor/fuel burn (+ receipt total)
    NON_BLOCKING_DISPATCH: 225,   // Forgotten item hotshot while crew kept working
    BLOCKING_DISPATCH: 550,       // Forgotten item stalled 3-person crew on site
    ONSITE_FAB_DEFECT: 600,       // Misaligned tabs/welds discovered during erection
    UNREADY_SUBSTRATE_HOLD: 950   // Crew mobilized to unready/out-of-level slab
  };

  const siteById = new Map();
  const activeBlockerSiteIds = new Set();
  for (const s of (Array.isArray(allSites) ? allSites : [])) {
    if (!s?.id) continue;
    siteById.set(s.id, s);
    if (Boolean(s.fields?.['Blocker Active'])) {
      activeBlockerSiteIds.add(s.id);
    }
  }

  let upstreamCatches = 0;
  let upstreamCostCad = 0;
  let upstreamAvoidedCad = 0;
  let fieldFrictionEvents = 0;
  let fieldFrictionCad = 0;
  const bySite = new Map();

  const bumpSite = (siteName, addCad, tag) => {
    if (!siteName || siteName === 'General / Unbound') return;
    const prev = bySite.get(siteName) || { siteName, estCad: 0, count: 0, tags: new Set() };
    prev.estCad += addCad;
    prev.count += 1;
    if (tag) prev.tags.add(tag);
    bySite.set(siteName, prev);
  };

  for (const a of (Array.isArray(assignments) ? assignments : [])) {
    const f = a?.fields || {};
    const notes = String(f['Notes'] || '');
    if (!notes) continue;

    const linkedIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
    const linkedSite = linkedIds[0] ? siteById.get(linkedIds[0]) : null;
    const siteName = linkedSite ? getSiteDisplayName(linkedSite) : 'General / Unbound';
    const isBlockingSite = linkedSite ? activeBlockerSiteIds.has(linkedSite.id) : false;

    // 1. Upstream catches at JFab Paint Gate or Unbound Shop KIT-XX Packing (Save vs. $550+ field stall)
    const isJfabHold = /\[JFAB CRATE GATE\]/i.test(notes) && /Ready=false|HOLD/i.test(notes);
    const isShopKitCatch = /\[MISSING_KIT_ITEM\]\s*\[KIT-\d+\]/i.test(notes) && !linkedSite;
    if (isJfabHold || isShopKitCatch) {
      upstreamCatches += 1;
      upstreamCostCad += RUBRIC_CAD.UPSTREAM_SHOP_SAVE;
      upstreamAvoidedCad += (RUBRIC_CAD.BLOCKING_DISPATCH - RUBRIC_CAD.UPSTREAM_SHOP_SAVE);
      continue;
    }

    // 2. On-Site Fabrication / Steel Defect Escape
    if (/\[FAB DEFECT\s*\/\s*FIELD REQUEST\]/i.test(notes)) {
      fieldFrictionEvents += 1;
      fieldFrictionCad += RUBRIC_CAD.ONSITE_FAB_DEFECT;
      bumpSite(siteName, RUBRIC_CAD.ONSITE_FAB_DEFECT, 'Fab Defect');
      continue;
    }

    // 3. Missing Kit Item or Emergency Field Logistics Dispatch
    if (/\[MISSING_KIT_ITEM\]|\[FIELD REQUEST\]/i.test(notes)) {
      const est = isBlockingSite ? RUBRIC_CAD.BLOCKING_DISPATCH : RUBRIC_CAD.NON_BLOCKING_DISPATCH;
      fieldFrictionEvents += 1;
      fieldFrictionCad += est;
      bumpSite(siteName, est, /\[MISSING_KIT_ITEM\]/i.test(notes) ? 'Missing Kit Item' : 'Field Run');
      continue;
    }

    // 4. Substrate / Pre-Con Mobilization Hold
    if (/Field Substrate\s*\/\s*Blocker Hold|\[SUBSTRATE\s*\/\s*SCOPE HOLD\]/i.test(notes)) {
      fieldFrictionEvents += 1;
      fieldFrictionCad += RUBRIC_CAD.UNREADY_SUBSTRATE_HOLD;
      bumpSite(siteName, RUBRIC_CAD.UNREADY_SUBSTRATE_HOLD, 'Substrate Hold');
      continue;
    }

    // 5. Mid-Install Hardware Store Bailout Receipt (linked to active INSTALLATION court)
    if (
      /\[(?:EXPENSE RECEIPT|RECEIPT REIMBURSED)/i.test(notes) &&
      linkedSite &&
      String(linkedSite.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION' &&
      /\b(home\s*depot|rona|lowe'?s|brafasco|fastenal|canadian\s*tire|hardware|bolts?|silicone|anchors?|shims?)\b/i.test(notes)
    ) {
      const amtMatch = notes.match(/\$\s*(\d{1,4}(?:\.\d{1,2})?)/);
      const rcptAmt = amtMatch ? (parseFloat(amtMatch[1]) || 0) : 0;
      const est = Math.round(RUBRIC_CAD.STORE_RECEIPT_RUN_BURN + rcptAmt);
      fieldFrictionEvents += 1;
      fieldFrictionCad += est;
      bumpSite(siteName, est, 'Store Run');
    }
  }

  const topSites = Array.from(bySite.values())
    .sort((a, b) => b.estCad - a.estCad)
    .slice(0, 4)
    .map(x => ({
      siteName: x.siteName,
      estCad: Math.round(x.estCad),
      count: x.count,
      tags: Array.from(x.tags)
    }));

  return {
    upstreamCatches,
    upstreamCostCad: Math.round(upstreamCostCad),
    upstreamAvoidedCad: Math.round(upstreamAvoidedCad),
    fieldFrictionEvents,
    fieldFrictionCad: Math.round(fieldFrictionCad),
    topSites
  };
}

CONFIG.healOverwrittenSiteName = healOverwrittenSiteName;
CONFIG.computePassiveProcessFrictionTelemetry = computePassiveProcessFrictionTelemetry;

// ====================================================================
// 2E. FUNNEL HYGIENE (ARCHIVE / LOST) & 5-DAY / 3-PERSON CREW SCHEDULER
// ====================================================================

function detectArchiveOrLostDealIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return false;
  if (/\b(unarchive|restore|reopen)\b/i.test(s)) return true;
  return /\b(?:archive\s+(?:the\s+|this\s+)?|put\s+.*\s+in(?:to)?\s+archive|mark\s+.*\s+as\s+(?:lost|dead|archived|cancelled|canceled|closed\s+lost)|(?:deal|opportunity|lead|project)\s+fell\s+through|client\s+(?:backed\s+out|passed|went\s+another\s+direction))\b/i.test(s);
}

async function archiveOrMarkLostSiteOpportunity({
  config,
  rawText = '',
  allSites = [],
  boundSite = null,
  lookupMaps = null,
  callerIdentity = null,
  dispatchTarget
}) {
  const cfg = config || CONFIG;
  try {
    const cleanText = String(rawText || '').trim();
    const isRestore = /\b(unarchive|restore|reopen)\b/i.test(cleanText);
    const strippedHint = cleanText
      .replace(/\b(please|can\s+you|hey\s+titan|archive|unarchive|restore|reopen|mark|as|lost|dead|archived|cancelled|canceled|closed|the|this|deal|opportunity|project|court|site|fell\s+through|backed\s+out|went\s+another\s+direction)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const targetSite = findMatchingSite(allSites, strippedHint || cleanText, boundSite, lookupMaps, { includeArchived: true });
    if (!targetSite?.id) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '🗄️ Specify which court/opportunity in `Sites` to archive (e.g., *"Archive Riverdale Court 1 — deal fell through"*).'
      );
      return true;
    }

    const siteName = getSiteDisplayName(targetSite);
    const todayIso = new Date().toISOString().split('T')[0];
    const prevNote = String(targetSite.fields?.['Last Note'] || '');

    if (isRestore) {
      const cleanedPrev = prevNote.replace(/\[OPPORTUNITY ARCHIVED\s*\/\s*LOST\][^\n]*\n?/gi, '').trim();
      const restoreStamp = ('[OPPORTUNITY RESTORED ' + todayIso + '] ' + (callerIdentity?.name || 'Executive') + ': "' + cleanText.slice(0, 200) + '"');
      await airtableWriteWithAutoDrop('Sites', {
        'Site Status': 'PLANNING',
        'Last Note': cleanedPrev ? (restoreStamp + '\n' + cleanedPrev.slice(0, 900)) : restoreStamp
      }, targetSite.id);
      await getCachedSites(true);
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        ('♻️ *TITAN OS | OPPORTUNITY RESTORED*\n*' + siteName + '* is back in active `PLANNING` and included in installation & capacity forecasts.')
      );
      return true;
    }

    const archiveStamp = ('[OPPORTUNITY ARCHIVED / LOST] [' + todayIso + '] ' + (callerIdentity?.name || 'Executive') + ': "' + cleanText.slice(0, 220) + '"');
    await airtableWriteWithAutoDrop('Sites', {
      'Site Status': 'ARCHIVED',
      'Blocker Active': false,
      'Last Note': prevNote ? (archiveStamp + '\n' + prevNote.slice(0, 900)) : archiveStamp
    }, targetSite.id);

    await getCachedSites(true);

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🗄️ *TITAN OS | OPPORTUNITY ARCHIVED*\n' +
      '──────────────────────────────\n' +
      ('• *Site:* *' + siteName + '*\n') +
      '• *Action:* Preserved in `Sites` history & excluded from active installation queues, 2027 crew forecasts, and Friday executive rollups.\n' +
      '_Say "Restore ' + siteName + '" anytime if the client revives the project._'
    );
    return true;
  } catch (err) {
    console.warn('[Archive Opportunity Warning]:', err.message);
    return false;
  }
}

function parseCompletionRatio(siteRecord) {
  const f = siteRecord?.fields || {};
  const rawComp = f['Completion %'];
  if (typeof rawComp === 'number' && Number.isFinite(rawComp)) {
    return rawComp > 1 ? Math.min(1, rawComp / 100) : Math.max(0, rawComp);
  }
  const strComp = String(rawComp || '').replace('%', '').trim();
  if (strComp) {
    const parsed = parseFloat(strComp);
    if (Number.isFinite(parsed)) {
      return parsed > 1 ? Math.min(1, parsed / 100) : Math.max(0, parsed);
    }
  }
  const gateStr = String(f['Current Gate'] || '');
  const ratioMatch = gateStr.match(/(\d+)\s*\/\s*(\d+)/);
  if (ratioMatch) {
    const num = parseInt(ratioMatch[1], 10);
    const den = parseInt(ratioMatch[2], 10) || 8;
    return Math.min(1, Math.max(0, num / den));
  }
  return 0;
}

function hasExistingTennisCourtFoundation(siteRecord) {
  const f = siteRecord?.fields || {};
  const blob = (
    String(f['Foundation Type'] || '') + ' ' +
    String(f['Build Readiness Gate'] || '') + ' ' +
    String(f['Last Note'] || '')
  ).toLowerCase();
  return /\b(existing\s+tennis|tennis\s+court|existing\s+(?:pad|slab|asphalt|concrete\s+pad)|converting\s+tennis)\b/i.test(blob);
}

function needsNewFoundationWork(siteRecord) {
  if (hasExistingTennisCourtFoundation(siteRecord)) return false;
  const f = siteRecord?.fields || {};
  const fnd = String(f['Foundation Type'] || '').toLowerCase();
  const note = String(f['Last Note'] || '').toLowerCase();
  if (!fnd && !f['Slab Pour Date']) return true;
  return /\b(tbd|pending|needs?\s+(?:slab|foundation|pour|concrete)|new\s+pour|excavat)\b/i.test(fnd + ' ' + note);
}

function evaluateCourtFiveDayPace(siteRecord, baselineDays = 5) {
  const f = siteRecord?.fields || {};
  const compRatio = parseCompletionRatio(siteRecord);
  const startRaw = f['Install Started'];
  const note = String(f['Last Note'] || '');
  const hasWeatherHold = /\[WEATHER HOLD\]/i.test(note);
  const hasBlocker = Boolean(f['Blocker Active']) || /HOLD|BLOCKED/i.test(String(f['Build Readiness Gate'] || ''));
  const isIndoor = Boolean(whatsapp && typeof whatsapp.isIndoorSite === 'function' && whatsapp.isIndoorSite(siteRecord));
  const halfLoadTag = String(f['Half-Load Zone'] || '').trim();
  const hardwareStaged =
    String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' ||
    String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';

  let elapsedDays = 0;
  if (startRaw) {
    const startMs = new Date(startRaw).getTime();
    if (Number.isFinite(startMs) && startMs > 0) {
      elapsedDays = Math.max(0, (Date.now() - startMs) / (24 * 60 * 60 * 1000));
    }
  }

  const expectedRatio = elapsedDays > 0 ? Math.min(1, elapsedDays / baselineDays) : 0;
  const laggingPace = (elapsedDays >= 1.5 && (compRatio + 0.18) < expectedRatio) || (elapsedDays > baselineDays && compRatio < 0.95);
  let remainingDays = Math.max(1, Math.ceil((1 - compRatio) * baselineDays));
  if (compRatio >= 1 || String(f['Site Status'] || '').toUpperCase() === 'OPEN_FOR_PLAY' || f['Install Completed']) {
    remainingDays = 0;
  } else {
    if (hasWeatherHold && !isIndoor) remainingDays += 1;
    if (laggingPace) remainingDays += 1;
  }

  return {
    compRatio,
    percentInt: Math.round(compRatio * 100),
    elapsedDays: Number(elapsedDays.toFixed(1)),
    laggingPace,
    hasWeatherHold,
    hasBlocker,
    isIndoor,
    halfLoadTag,
    hardwareStaged,
    remainingDays
  };
}

function buildInstallationScheduleAndCrewForecastModel(allSites = []) {
  const baselineDays = CONFIG.scheduleModel?.installDaysPerCourt || 5;
  const crewSize = CONFIG.scheduleModel?.crewSize || 3;
  const currentCrews = CONFIG.scheduleModel?.activeCrewCount || 2;

  const activeCustomerSites = (Array.isArray(allSites) ? allSites : []).filter(
    s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s) && !isCorruptedConcatenatedSiteTitle(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
  );
  const archivedCount = (Array.isArray(allSites) ? allSites : []).filter(s => isArchivedOrLostSite(s)).length;

  const underwayBuilds = [];
  const tier1DepositLocked = [];
  const tier2TennisFastTrack = [];
  const tier3CircledPipeline = [];
  const paceAndHoldWatch = [];
  const live2027Sites = [];

  for (const s of activeCustomerSites) {
    const f = s.fields || {};
    const mode = String(f['Workflow Mode'] || '').trim().toUpperCase();
    const status = String(f['Site Status'] || '').trim().toUpperCase();
    const yearStr = normalizeSiteYearString(f['Year Installed'] || f['Est. Install Year']);
    const rawTotal = Number(f['Total Courts']);
    const courtUnits = Number.isFinite(rawTotal) && rawTotal >= 1 ? Math.round(rawTotal) : 1;

    if (yearStr === '2027') {
      live2027Sites.push({ site: s, name: getSiteDisplayName(s), units: courtUnits });
    }

    if (mode === 'MAINTENANCE' || status === 'OPEN_FOR_PLAY' || status === 'WINTERIZED_CLOSED' || Boolean(f['Install Completed'])) {
      continue;
    }

    const pace = evaluateCourtFiveDayPace(s, baselineDays);
    if (pace.remainingDays === 0) continue;

    const depTier = classifyDepositTier(f['Deposit Status']);
    const has50Plus = depTier === 'Paid in Full' || depTier === '50% Deposit Received';
    const tennisReady = hasExistingTennisCourtFoundation(s);
    const awaitingFoundation = needsNewFoundationWork(s);
    const totalRemainingCourtDays = pace.remainingDays * courtUnits;

    const item = {
      id: s.id,
      name: getSiteDisplayName(s),
      units: courtUnits,
      year: yearStr,
      depositTier: depTier,
      has50Plus,
      tennisReady,
      awaitingFoundation,
      pace,
      remainingCourtDays: totalRemainingCourtDays,
      location: String(f['Site location'] || '').trim()
    };

    if (pace.laggingPace || pace.hasWeatherHold || pace.hasBlocker) {
      paceAndHoldWatch.push(item);
    }

    if (status === 'ACTIVE' || status === 'IN_CONSTRUCTION' || pace.percentInt > 0) {
      underwayBuilds.push(item);
    } else if (has50Plus) {
      tier1DepositLocked.push(item);
    } else if (tennisReady) {
      tier2TennisFastTrack.push(item);
    } else {
      tier3CircledPipeline.push(item);
    }
  }

  // Within Tier 1 (50%+ deposit), existing tennis court / hardware-staged / non-blocked courts mobilize first
  tier1DepositLocked.sort((a, b) => {
    if (a.tennisReady !== b.tennisReady) return a.tennisReady ? -1 : 1;
    if (a.pace.hardwareStaged !== b.pace.hardwareStaged) return a.pace.hardwareStaged ? -1 : 1;
    if (a.awaitingFoundation !== b.awaitingFoundation) return a.awaitingFoundation ? 1 : -1;
    return a.name.localeCompare(b.name);
  });

  const sumDays = (arr) => arr.reduce((acc, x) => acc + x.remainingCourtDays, 0);
  const sumUnits = (arr) => arr.reduce((acc, x) => acc + x.units, 0);

  const underwayDays = sumDays(underwayBuilds);
  const tier1Days = sumDays(tier1DepositLocked);
  const tier2Days = sumDays(tier2TennisFastTrack);
  const tier3Days = sumDays(tier3CircledPipeline);
  const confirmedQueueDays = underwayDays + tier1Days;
  const fullFunnelDays = confirmedQueueDays + tier2Days + tier3Days;

  // 2027 Crew Capacity Forecast (20 installations baseline, 5 days/court, 3-person crews)
  const target2027Courts = Math.max(
    CONFIG.scheduleModel?.forecast2027TargetCourts || 20,
    live2027Sites.reduce((acc, x) => acc + x.units, 0)
  );
  const seeds = CONFIG.scheduleModel?.forecast2027KnownSeeds || [
    { region: 'Toronto (Outdoor)', courts: 3, indoor: false },
    { region: 'Vancouver (Outdoor)', courts: 2, indoor: false },
    { region: 'Winnipeg (Indoor)', courts: 2, indoor: true }
  ];
  const knownSeedCourts = seeds.reduce((acc, s) => acc + s.courts, 0);
  const tbd2027Courts = Math.max(0, target2027Courts - knownSeedCourts);
  const pureBuildDays2027 = target2027Courts * baselineDays; // 100 court-days for 20 courts
  // Outdoor weather/cure + inter-province travel buffer (~1.25d avg per court across Toronto/Vancouver/Winnipeg + TBD)
  const bufferedDays2027 = Math.round(pureBuildDays2027 + (target2027Courts * 1.25));
  const crewWeeksPure2Crews = Number((pureBuildDays2027 / (5 * 2)).toFixed(1));
  const crewWeeksBuffered2Crews = Number((bufferedDays2027 / (5 * 2)).toFixed(1));
  const crewWeeksBuffered3Crews = Number((bufferedDays2027 / (5 * 3)).toFixed(1));

  // Peak Canadian outdoor season (May–September = ~20 workable weeks). If >=12 of the 20 hit May–Sept + 2026 spillover:
  const peakOutdoorWindowWeeks = 20;
  const peakClusterCourts = 14; // e.g., 5 named outdoor + ~9 of 13 TBD landing in May-Sept outdoor window
  const peakClusterBufferedDays = Math.round(peakClusterCourts * (baselineDays + 1.3));
  const peakWeeksWith2Crews = Number((peakClusterBufferedDays / (5 * 2)).toFixed(1));
  const peakWeeksWith3Crews = Number((peakClusterBufferedDays / (5 * 3)).toFixed(1));
  const thirdCrewRecommendedTrigger = peakWeeksWith2Crews > (peakOutdoorWindowWeeks * 0.75) || (confirmedQueueDays / (5 * currentCrews)) > 8;

  return {
    baselineDays,
    crewSize,
    currentCrews,
    archivedCount,
    underwayBuilds,
    tier1DepositLocked,
    tier2TennisFastTrack,
    tier3CircledPipeline,
    paceAndHoldWatch,
    counts: {
      underwayUnits: sumUnits(underwayBuilds),
      tier1Units: sumUnits(tier1DepositLocked),
      tier2Units: sumUnits(tier2TennisFastTrack),
      tier3Units: sumUnits(tier3CircledPipeline)
    },
    days: {
      underwayDays,
      tier1Days,
      tier2Days,
      tier3Days,
      confirmedQueueDays,
      fullFunnelDays,
      confirmedWeeks2Crews: Number((confirmedQueueDays / (5 * 2)).toFixed(1)),
      confirmedWeeks3Crews: Number((confirmedQueueDays / (5 * 3)).toFixed(1)),
      fullFunnelWeeks2Crews: Number((fullFunnelDays / (5 * 2)).toFixed(1)),
      fullFunnelWeeks3Crews: Number((fullFunnelDays / (5 * 3)).toFixed(1))
    },
    forecast2027: {
      targetCourts: target2027Courts,
      seeds,
      tbdCourts: tbd2027Courts,
      live2027Count: live2027Sites.reduce((acc, x) => acc + x.units, 0),
      pureBuildDays: pureBuildDays2027,
      bufferedBuildDays: bufferedDays2027,
      crewWeeksPure2Crews,
      crewWeeksBuffered2Crews,
      crewWeeksBuffered3Crews,
      peakWeeksWith2Crews,
      peakWeeksWith3Crews,
      thirdCrewRecommendedTrigger
    }
  };
}

function buildInstallationScheduleAndForecastCard(allSites = []) {
  const m = buildInstallationScheduleAndCrewForecastModel(allSites);

  const fmtItem = (it) => {
    const badges = [];
    if (it.tennisReady) badges.push('🎾 Existing Tennis Fnd');
    else if (it.awaitingFoundation) badges.push('🧱 Needs Fnd');
    if (it.pace.hardwareStaged) badges.push('📦 Crates/Frames Staged');
    if (it.pace.halfLoadTag) badges.push('🚛 Half-Load: ' + it.pace.halfLoadTag);
    if (it.pace.percentInt > 0) badges.push(it.pace.percentInt + '%');
    if (it.pace.laggingPace) badges.push('⏱️ Behind 5d Pace');
    if (it.pace.hasWeatherHold) badges.push('🌧️ Weather Hold');
    else if (it.pace.hasBlocker) badges.push('🛑 Hold');
    const suffix = badges.length > 0 ? (' _(' + badges.join(' | ') + ')_') : '';
    return ('• *' + it.name + '*' + (it.units > 1 ? (' [' + it.units + ' cts]') : '') + ': ~' + it.remainingCourtDays + 'd' + suffix);
  };

  const underwayLines = m.underwayBuilds.length > 0
    ? m.underwayBuilds.slice(0, 6).map(fmtItem).join('\n')
    : '• _None actively mid-build_';

  const t1Lines = m.tier1DepositLocked.length > 0
    ? m.tier1DepositLocked.slice(0, 8).map(fmtItem).join('\n')
    : '• _No unstarted 50%-deposit courts queued_';

  const t2Lines = m.tier2TennisFastTrack.length > 0
    ? m.tier2TennisFastTrack.slice(0, 5).map(fmtItem).join('\n')
    : '• _None flagged with existing tennis court foundation_';

  const t3Lines = m.tier3CircledPipeline.length > 0
    ? m.tier3CircledPipeline.slice(0, 6).map(fmtItem).join('\n') +
      (m.tier3CircledPipeline.length > 6 ? ('\n  _...+' + (m.tier3CircledPipeline.length - 6) + ' more circled lead(s)_') : '')
    : '• _No circled unconfirmed leads in Sites_';

  const f27 = m.forecast2027;
  const seedSummary = f27.seeds.map(s => (s.region + ': *' + s.courts + '*')).join(' | ') + (' | TBD: *' + f27.tbdCourts + '*');

  const crewAdvice = f27.thirdCrewRecommendedTrigger
    ? ('🟠 *3rd Crew Trigger Watch:* If >=12–14 of the ' + f27.targetCourts + ' courts cluster in the May–Sept outdoor window (Toronto/Vancouver + summer TBD), *2 crews (' + (2 * m.crewSize) + ' installers)* face ~' + f27.peakWeeksWith2Crews + ' peak weeks + travel/cure squeeze. Bringing on a *3rd crew (' + m.crewSize + ' installers -> ' + (3 * m.crewSize) + ' total)* compresses peak load to ~' + f27.peakWeeksWith3Crews + ' wks. Lock 3rd crew hiring/sub-onboarding once *8+ outdoor 2027 deposits* land for Q2/Q3.')
    : ('🟢 *2 Crews Sufficient Currently:* Spread across the year (with Winnipeg indoor absorbing winter/shoulder weeks), 2 crews clear ' + f27.targetCourts + ' courts in ~' + f27.crewWeeksBuffered2Crews + ' calendar crew-weeks.');

  return (
    '🗓️ *TITAN OS | 5-DAY SCHEDULE & CREW CAPACITY FORECAST*\n' +
    '──────────────────────────────\n' +
    ('_Baseline: *' + m.baselineDays + ' days/court* • *' + m.crewSize + ' installers/crew* • Archived excluded: ' + m.archivedCount + '_\n\n') +
    ('🏗️ *ACTIVE / UNDERWAY (' + m.counts.underwayUnits + ' cts | ' + m.days.underwayDays + 'd rem):*\n' + underwayLines + '\n\n') +
    ('🟢 *TIER 1 — 50%+ DEPOSIT GREENLIGHT (' + m.counts.tier1Units + ' cts | ' + m.days.tier1Days + 'd):*\n' + t1Lines + '\n\n') +
    ('⚡ *TIER 2 — EXISTING TENNIS FOUNDATION FAST-TRACK (' + m.counts.tier2Units + ' cts | ' + m.days.tier2Days + 'd):*\n' + t2Lines + '\n\n') +
    ('⭕ *TIER 3 — CIRCLED / PROBABLE PIPELINE (No Deposit | ' + m.counts.tier3Units + ' cts | ' + m.days.tier3Days + 'd):*\n' + t3Lines + '\n\n') +
    '📊 *CURRENT QUEUE CLEARANCE:*\n' +
    ('• *Locked (Active + 50% Deposit = ' + m.days.confirmedQueueDays + 'd):* 2 Crews = *' + m.days.confirmedWeeks2Crews + ' wks* | 3 Crews = *' + m.days.confirmedWeeks3Crews + ' wks*\n') +
    ('• *If Circled Convert (' + m.days.fullFunnelDays + 'd):* 2 Crews = *' + m.days.fullFunnelWeeks2Crews + ' wks* | 3 Crews = *' + m.days.fullFunnelWeeks3Crews + ' wks*\n\n') +
    '──────────────────────────────\n' +
    ('🔭 *2027 CAPACITY EXERCISE (' + f27.targetCourts + ' INSTALLATIONS):*\n') +
    ('• *Mix:* ' + seedSummary + '\n') +
    ('• *Workload:* *' + f27.pureBuildDays + ' pure court-days* (~*' + f27.bufferedBuildDays + 'd* w/ outdoor weather/cure & inter-province travel)\n') +
    ('• *Annualized:* 2 Crews = *~' + f27.crewWeeksBuffered2Crews + ' wks* | 3 Crews = *~' + f27.crewWeeksBuffered3Crews + ' wks*\n') +
    crewAdvice
  ).slice(0, 4000);
}

function buildFridayExecutiveScheduleBlock(allSites = []) {
  try {
    const m = buildInstallationScheduleAndCrewForecastModel(allSites);
    const f27 = m.forecast2027;
    const lagNames = m.paceAndHoldWatch.slice(0, 4).map(x => {
      const tag = x.pace.hasWeatherHold ? 'Weather Hold' : (x.pace.laggingPace ? 'Behind 5d Pace' : 'Hold');
      return (x.name + ' (' + tag + ')');
    });

    const friction = computePassiveProcessFrictionTelemetry(allSites, memoryCache.assignments || []);
    const frictionLine = (friction.fieldFrictionEvents > 0 || friction.upstreamCatches > 0)
      ? ('• *Open Process Friction Guide:* ~$' + friction.fieldFrictionCad + ' CAD across ' + friction.fieldFrictionEvents + ' open field event(s)' +
         (friction.upstreamCatches > 0 ? (' | 🛡️ ' + friction.upstreamCatches + ' upstream shop catch(es) (~$' + friction.upstreamAvoidedCad + ' saved)') : '') + '\n')
      : '';

    return (
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '🗓️ *5-DAY SCHEDULE & CREW FORECAST (' + m.crewSize + '/Crew)*\n' +
      ('• *Active + 50% Deposit Locked:* ' + (m.counts.underwayUnits + m.counts.tier1Units) + ' cts (' + m.days.confirmedQueueDays + 'd -> *' + m.days.confirmedWeeks2Crews + ' wks* @ 2 crews)\n') +
      ('• *Tennis-Court Fast-Track / Circled:* ' + m.counts.tier2Units + ' fast-track | ' + m.counts.tier3Units + ' circled (' + (m.days.tier2Days + m.days.tier3Days) + 'd unconfirmed)\n') +
      (lagNames.length > 0 ? ('• *Pace / Weather Watch:* ' + lagNames.join(', ') + '\n') : '• *Pace / Weather Watch:* All active builds tracking 5-day baseline\n') +
      frictionLine +
      ('• *2027 Outlook (' + f27.targetCourts + ' cts = ' + f27.pureBuildDays + 'd base / ~' + f27.bufferedBuildDays + 'd buffered):* 2 Crews ~' + f27.crewWeeksBuffered2Crews + ' wks | 3 Crews ~' + f27.crewWeeksBuffered3Crews + ' wks' + (f27.thirdCrewRecommendedTrigger ? ' _(3rd crew watch active for May–Sept outdoor surge)_' : '') + '\n')
    );
  } catch (err) {
    console.warn('[Friday Schedule Block Warning]:', err.message);
    return '';
  }
}

function detectScheduleOrCrewForecastIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return false;
  if (/^\/(?:schedule|forecast|capacity|crews?)\b/i.test(s)) return true;
  return /\b(?:third\s+crew|3rd\s+crew|how\s+many\s+(?:crews?|teams?)\s+(?:do\s+we|will\s+we|we'?re\s+going\s+to)\s+need|crew\s+(?:capacity|forecast|schedule)|installation\s+schedule|5[-\s]?day\s+(?:build|pace|schedule)|2027\s+(?:forecast|schedule|crews?|installations?|capacity)|build\s+queue)\b/i.test(s);
}

CONFIG.detectArchiveOrLostDealIntent = detectArchiveOrLostDealIntent;
CONFIG.archiveOrMarkLostSiteOpportunity = archiveOrMarkLostSiteOpportunity;
CONFIG.buildInstallationScheduleAndCrewForecastModel = buildInstallationScheduleAndCrewForecastModel;
CONFIG.buildInstallationScheduleAndForecastCard = buildInstallationScheduleAndForecastCard;
CONFIG.buildFridayExecutiveScheduleBlock = buildFridayExecutiveScheduleBlock;
CONFIG.detectScheduleOrCrewForecastIntent = detectScheduleOrCrewForecastIntent;

async function buildV1FieldOperationsReport(config) {
  try {
    const [sites, openAssignments] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true)
    ]);

    const customerSites = sites.filter(
      s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s) && !isCorruptedConcatenatedSiteTitle(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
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
    const payrollTickets = openAssignments.filter(a => String(a.fields?.['Task Category'] || '').toLowerCase() === 'payroll');

    const friction = computePassiveProcessFrictionTelemetry(sites, openAssignments);
    const topFrictionLine = friction.topSites.length > 0
      ? ('\n• Top Site Exposure: ' + friction.topSites.map(t => ('*' + t.siteName + '* (~$' + t.estCad + ')')).join(', '))
      : '';
    const frictionBlock = (friction.fieldFrictionEvents > 0 || friction.upstreamCatches > 0)
      ? ('\n💸 *PROCESS FRICTION GUIDE (OPEN QUEUE):*\n' +
         '• Active Field Friction: *~$' + friction.fieldFrictionCad + ' CAD* (' + friction.fieldFrictionEvents + ' event' + (friction.fieldFrictionEvents === 1 ? '' : 's') + ')' +
         (friction.upstreamCatches > 0 ? ('\n• Upstream Shop/JFab Catches: *' + friction.upstreamCatches + '* (~$' + friction.upstreamAvoidedCad + ' CAD avoided)') : '') +
         topFrictionLine + '\n')
      : '';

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
      ('• Pending Payroll Approvals: *' + (payrollTickets.length) + '*\n') +
      ('• Sites w/ Unretrieved A-Frames/Crates: *' + (unretrievedReturnables.length) + '*\n') +
      frictionBlock +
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
      s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s) && !isCorruptedConcatenatedSiteTitle(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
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

  if (detectScheduleOrCrewForecastIntent(rawQuery)) {
    if (!isExec && !isInoc) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '🔒 Installation scheduling & crew capacity forecasts require *Executive Leadership*, *Supervisor*, or *iNOC Manager* access.');
    }
    const freshSites = await getCachedSites(true);
    const schedCard = buildInstallationScheduleAndForecastCard(freshSites);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, schedCard);
  }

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

  const schedCard = buildInstallationScheduleAndForecastCard(await getCachedSites(false));
  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, schedCard);

  if (inventory?.buildFabricationAndBacklogReport) {
    const fabCard = await inventory.buildFabricationAndBacklogReport(config);
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fabCard);
  }
}
// === END OF CHUNK 5 OF 14 ===
// === START OF CHUNK 6 OF 14 ===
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

/**
 * Resolves a court record from `Sites` using display name, venue, `Site location`
 * (city/township disambiguation such as "Collingwood" -> Trounce courts), and
 * optional speaker GPS Haversine tie-breaking when multiple courts share a city/venue.
 */
function findMatchingSite(allSites, queryText, fallbackBoundSite = null, lookupMaps = null, opts = {}) {
  if (!Array.isArray(allSites) || allSites.length === 0) return fallbackBoundSite || null;

  const rawQuery = String(queryText || '').trim();
  if (!rawQuery || /^(none|null|n\/a|unknown|unbound)$/i.test(rawQuery)) return fallbackBoundSite || null;

  const includeArchived = opts.includeArchived === true;
  const speakerPhone = opts.speakerPhone ? String(opts.speakerPhone).replace(/\D/g, '') : '';
  const recentPin = (speakerPhone && whatsapp?.lastDroppedCoordinates?.get(speakerPhone)) || null;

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
    'assign', 'subscriber', 'subscribers', 'install', 'installation', 'kit', 'installkit', 'checklist',
    'signing', 'off', 'sign', 'half', 'full', 'draw', 'payment', 'hours', 'delivered', 'ticket', 'claim'
  ]);

  const wordNumMap = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' };
  const normalizedQueryWithDigits = qClean.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, (m) => wordNumMap[m.toLowerCase()] || m);

  const queryTokens = normalizedQueryWithDigits
    .split(/\s+/)
    .filter(w => w.length >= 2 && !stopWords.has(w));

  let bestSite = null;
  let bestScore = 0;

  for (const site of allSites) {
    if (!String(site?.fields?.['Site Name'] || '').trim()) continue;
    if (isExecutiveOrOperationalSite(site) && !qClean.includes('factory')) continue;
    if (!includeArchived && isArchivedOrLostSite(site)) continue;

    const enriched = enrichRecordFields(site, lookupMaps);
    const primaryDisplayName = getSiteDisplayName(site).toLowerCase();
    const siteLocationLower = String(site.fields?.['Site location'] || site.fields?.['Site Location'] || '').toLowerCase();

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

    if (primaryDisplayName && primaryDisplayName === normalizedQueryWithDigits) score += 140;
    else if (primaryDisplayName && primaryDisplayName.length >= 3 && (normalizedQueryWithDigits.includes(primaryDisplayName) || primaryDisplayName.includes(normalizedQueryWithDigits))) score += 100;

    for (const chunk of searchableChunks) {
      const cLower = chunk.toLowerCase().trim();
      if (cLower.length >= 4 && (normalizedQueryWithDigits.includes(cLower) || cLower.includes(normalizedQueryWithDigits))) {
        score += 80;
        break;
      }
    }

    const siteWords = fullBlobLower
      .replace(/['’]s\b/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 1 && !stopWords.has(w));

    const nameWords = primaryDisplayName
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    for (const qTok of queryTokens) {
      if (qTok.length < 2) continue;

      if (nameWords.includes(qTok)) {
        score += 62;
        continue;
      }

      if (siteWords.includes(qTok)) {
        // City/township hit in `Site location` (e.g., "Collingwood" matching Trounce's Collingwood address)
        score += siteLocationLower.includes(qTok) ? 54 : 48;
        continue;
      }

      if (qTok.length >= 4 && nameWords.some(nw => nw.includes(qTok) || qTok.includes(nw))) {
        score += 44;
        continue;
      }

      if (qTok.length >= 4 && siteWords.some(sw => sw.includes(qTok) || qTok.includes(sw))) {
        score += 34;
        continue;
      }

      if (qTok.length >= 4) {
        const qPhon = normalizePhoneticToken(qTok);
        for (const sw of siteWords) {
          if (sw.length < 4) continue;
          const swPhon = normalizePhoneticToken(sw);
          if (qPhon === swPhon) {
            score += nameWords.includes(sw) ? 48 : 38;
            break;
          }
          const dist = levenshteinDistance(qTok, sw);
          if (dist === 1 || (qTok.length >= 6 && dist <= 2)) {
            score += nameWords.includes(sw) ? 38 : 28;
            break;
          }
        }
      }
    }

    const qCourtIdx = normalizedQueryWithDigits.match(/\bcourt\s*(\d{1,2})\b/i) || normalizedQueryWithDigits.match(END_NUM_RX);
    const sCourtIdx = primaryDisplayName.match(/\bcourt\s*(\d{1,2})\b/i) || primaryDisplayName.match(END_NUM_RX);
    if (qCourtIdx && sCourtIdx) {
      if (qCourtIdx[1] === sCourtIdx[1]) score += 50;
      else score -= 45;
    } else if (!qCourtIdx && sCourtIdx && score >= 45) {
      // When only a venue/township like "Collingwood" or "Trounce" is spoken without a court number, slightly prefer Court 1 or active installation
      if (sCourtIdx[1] === '1') score += 4;
      if (String(site.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION') score += 5;
    }

    // GPS tie-breaker when multiple courts match a region/city and user has a recent GPS pin or bound site
    if (score >= 35 && fallbackBoundSite && site.id === fallbackBoundSite.id) {
      score += 15;
    }
    if (score >= 35 && recentPin && memoryCache.coordinates?.has(site.id) && whatsapp?.haversineDistanceKm) {
      const c = memoryCache.coordinates.get(site.id);
      if (c && c.lat && c.lon) {
        const distKm = whatsapp.haversineDistanceKm(recentPin.lat, recentPin.lon, c.lat, c.lon);
        if (distKm <= 2.5) score += 25;
        else if (distKm <= 15) score += 12;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestSite = site;
    }
  }

  if (bestScore >= 32) {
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
  const targetSite = findMatchingSite(allSites, siteHint || rawQuestion, boundSite, lookupMaps, { includeArchived: true });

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
    if (isArchivedOrLostSite(s)) continue;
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

  if (detectScheduleOrCrewForecastIntent(q)) {
    return buildInstallationScheduleAndForecastCard(customerCourts);
  }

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
  if (detectScheduleOrCrewForecastIntent(queryText)) {
    const freshSites = await getCachedSites(true);
    const schedCard = buildInstallationScheduleAndForecastCard(freshSites);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, schedCard);
  }

  if (/\b(a[-\s]?frames?|steel\s+crates?|forgotten\s+crates?|where\s+are\s+(?:my|the|our)\s+crates?)\b/i.test(String(queryText || '')) && whatsapp.buildReturnablesTrackerCard) {
    const freshSites = await getCachedSites(true);
    const activeOnly = freshSites.filter(s => !isArchivedOrLostSite(s));
    const card = whatsapp.buildReturnablesTrackerCard(activeOnly);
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

    const asksArchivedExplicitly = /\b(archived?|lost\s+deals?|dead\s+deals?)\b/i.test(String(queryText || ''));
    const customerCourts = sites.filter(
      s => !isExecutiveOrOperationalSite(s) &&
           (asksArchivedExplicitly || !isArchivedOrLostSite(s)) &&
           Boolean(String(s.fields?.['Site Name'] || '').trim())
    );
    console.log('[Ledger Query] Analyzing ' + (customerCourts.length) + ' Customer Courts, ' + (openAssignments.length) + ' Open Assignments, ' + (workers.length) + ' Workers, ' + (contacts.length) + ' Contacts, ' + ((equipment || []).length) + ' Equipment Assets');

    const deterministicCard = tryBuildDeterministicInstallCountCard(queryText, customerCourts);
    if (deterministicCard) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, deterministicCard);
    }

    const lookupMaps = buildRecordLookupMaps(sites, workers, contacts);
    const deterministicRollup = buildDeterministicSiteRollup(customerCourts);
    const scheduleForecastModel = buildInstallationScheduleAndCrewForecastModel(sites);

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
      'Calculate the exact answer strictly from the pre-computed deterministic rollup, 5-day crew scheduling model, and live Airtable JSON tables provided below.\n' +
      'Rules:\n' +
      '1. ALWAYS trust the PRE-COMPUTED DETERMINISTIC ROLLUP & 5-DAY SCHEDULE MODEL for court counts, 50% deposit vs. existing tennis foundation fast-track vs. circled pipeline tiers, 3-person crew math (5 days per court), 2027 20-court crew forecasts, Perimeter Lighting courts, and Bounce Padel (BPC) vs Non-BPC splits.\n' +
      '2. Inspect all fields on every record when needed (including \'Deposit Status\', \'Year Installed\' / \'Normalized Year\', \'Total Courts\', \'Site Status\', \'Workflow Mode\', \'Foundation Type\', \'Half-Load Zone\', \'Install Started\', \'Install Completed\', \'Slab Pour Date\', \'Current Gate\', \'Manufacturer\', \'Model Type\', \'Steel Color\', \'Turf Color\', \'Turf Supplier\', \'Lights\', \'A-Frames On Site\', \'Steel Crates On Site\', \'A-Frames Retrieved\', \'Site location\', \'Client Name\', \'Partner\', Equipment \'Asset Name\' & \'Current Location\', Contact \'Full Name\' / \'Email\' / \'Phone number\', and Worker \'Role\', \'Pay Tier\', \'Flat Court Rate\', \'Turf Rate\', \'Hourly Rate\', \'QBO Vendor Name\').\n' +
      '3. NEVER output raw Airtable record IDs (like rec...) in your response.\n' +
      '4. Format concisely for WhatsApp with *bold* highlights and bullet points (no markdown tables).\n\n' +
      'PRE-COMPUTED DETERMINISTIC ROLLUP:\n' +
      (JSON.stringify(deterministicRollup)) + '\n\n' +
      '5-DAY / 3-PERSON CREW SCHEDULE & 2027 FORECAST SUMMARY:\n' +
      (JSON.stringify(scheduleForecastModel.forecast2027)) + '\n' +
      (JSON.stringify(scheduleForecastModel.days)) + '\n\n' +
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
// === END OF CHUNK 6 OF 14 ===
// === START OF CHUNK 7 OF 14 ===
// ====================================================================
// 3-BONUS. MORNING BONUS, OPEN-METEO WEATHER TRIPWIRES & VIRTUAL READINESS
// ====================================================================

async function fetchDadJoke() {
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 2000);
    const res = await fetch('https://icanhazdadjoke.com/', {
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    });
    clearTimeout(id);
    if (res.ok) {
      const data = await res.json();
      if (data && data.joke) {
        return ('\n\n🎁 *Morning Bonus:* ' + (data.joke));
      }
    }
  } catch (e) {}
  return '\n\n🎁 *Morning Bonus:* Keep up the great work!';
}

const morningBonusCycleByPhone = new Map();

const TITAN_ROLE_TIPS = {
  SUPERVISOR: [
    '💡 *Did You Know Titan?* Final site cleanliness is tracked independently—if tools or debris are present, structural progress is still credited while cleanup is flagged.',
    '💡 *Did You Know Titan?* Pack bulk hardware boxes with *"Pack new kit"* (`KIT-01`) and bind them to a court later, or tap *Unclaim / Give Back* anytime plans shift mid-run.'
  ],
  FIELD: [
    '💡 *Did You Know Titan?* Drop a location pin and send multiple court photos or videos together—Titan groups burst uploads into a single pass and hears spoken voice inside videos.',
    '💡 *Did You Know Titan?* Text or voice your weekly hours or court install draw (e.g., *"56 hours this week"* or *"half installation draw on Trounce Court 3"*) to route straight to Payroll for approval.'
  ],
  FINANCE: [
    '💡 *Did You Know Titan?* Approving a worker\'s staged hours or court draw generates a Subcontractor Self-Billing Voucher (`WK-...`), syncs QBO AP, and sends the worker their receipt.'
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
    const meteoUrl = (
      'https://api.open-meteo.com/v1/forecast?latitude=' + (lat) +
      '&longitude=' + (lon) +
      '&current=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m'
    );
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

function detectWeatherHoldClearanceIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/') || s.endsWith('?')) return false;
  return /\b(?:weather\s+(?:cleared|is\s+clear|hold\s+(?:cleared|lifted|over))|wind\s+(?:died\s+down|dropped|calmed\s+down|is\s+down)|rain\s+(?:stopped|cleared)|slab\s+is\s+dry(?:\s+now)?|(?:resuming|back\s+to)\s+(?:glass|turf|gluing|sand|install(?:ation)?|work)\s+after\s+(?:rain|wind|weather)|clear\s+(?:the\s+)?weather\s+hold)\b/i.test(s);
}

async function handleNaturalWeatherHoldClearance({
  config,
  rawText = '',
  allSites = [],
  boundSite = null,
  lookupMaps = null,
  callerIdentity = null,
  speakerPhone = '',
  dispatchTarget
}) {
  const cfg = config || CONFIG;
  try {
    const targetSite = findMatchingSite(allSites, rawText, boundSite, lookupMaps, { speakerPhone });
    if (!targetSite?.id) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '🌤️ Which court is clearing its weather hold? Mention the court name or drop a 📍 Location Pin on site.'
      );
      return true;
    }

    const siteName = getSiteDisplayName(targetSite);
    let coords = null;
    try {
      coords = await whatsapp.resolveCoordinates(cfg, memoryCache, targetSite, airtableWriteWithAutoDrop);
    } catch (e) {}

    const pinCoords = speakerPhone ? whatsapp.lastDroppedCoordinates?.get(speakerPhone) : null;
    const lat = pinCoords?.lat || coords?.lat || null;
    const lon = pinCoords?.lon || coords?.lon || null;

    let liveCheck = null;
    if (lat && lon) {
      liveCheck = await evaluateWeatherTripwires(lat, lon, targetSite);
    }

    const prevNote = String(targetSite.fields?.['Last Note'] || '');
    const speaker = callerIdentity?.name || 'Field Crew';

    if (liveCheck && !liveCheck.indoorBypass && !liveCheck.fallbackUsed && !liveCheck.safe) {
      const activeWarn = liveCheck.warnings.join('\n');
      const holdNote = ('[WEATHER HOLD ACTIVE - RE-CHECKED] ' + speaker + ': ' + liveCheck.warnings.join(' | '));
      await airtableWriteWithAutoDrop('Sites', {
        'Blocker Active': true,
        'Last Note': prevNote ? (holdNote + '\n' + prevNote.slice(0, 750)) : holdNote
      }, targetSite.id);
      await getCachedSites(true);

      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '⚠️ *TITAN OS | TELEMETRY TRIPWIRE STILL ACTIVE*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + siteName + '\n') +
        activeWarn + '\n' +
        '──────────────────────────────\n' +
        '_Open-Meteo still flags an atmospheric threshold breach on this court. Hold remains active until readings drop into safe range._'
      );
      return true;
    }

    const telemetryBadge = (liveCheck && liveCheck.telemetry)
      ? ('Wind ' + liveCheck.telemetry.wind_gusts_10m + ' km/h | Temp ' + liveCheck.telemetry.temperature_2m + '°C | RH ' + liveCheck.telemetry.relative_humidity_2m + '%')
      : 'Field visual confirmation';

    const clearStamp = ('[WEATHER HOLD CLEARED] ' + speaker + ' (' + telemetryBadge + '): "' + String(rawText || '').trim().slice(0, 180) + '"');
    const cleanedHistory = prevNote.replace(/\[WEATHER HOLD\]/gi, '[PRIOR WEATHER HOLD]');

    await airtableWriteWithAutoDrop('Sites', {
      'Blocker Active': false,
      'Last Note': cleanedHistory ? (clearStamp + '\n' + cleanedHistory.slice(0, 800)) : clearStamp
    }, targetSite.id);
    await getCachedSites(true);

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🟢 *TITAN OS | WEATHER HOLD CLEARED*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Court:* *' + siteName + '*\n') +
      ('🌤️ *Telemetry:* ' + telemetryBadge + '\n') +
      ('👤 *Cleared By:* ' + speaker + '\n') +
      '──────────────────────────────\n' +
      '✅ `Blocker Active` cleared on `Sites` — crew cleared to resume installation.'
    );
    return true;
  } catch (err) {
    console.warn('[Weather Hold Clearance Error]:', err.message);
    return false;
  }
}

CONFIG.detectWeatherHoldClearanceIntent = detectWeatherHoldClearanceIntent;
CONFIG.handleNaturalWeatherHoldClearance = handleNaturalWeatherHoldClearance;

async function evaluateVirtualSiteReadiness(config, siteNameStr, dispatchTarget) {
  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⏳ Computing virtual readiness matrix for ' + (siteNameStr) + '...'));
  if (metrics && metrics.incrementMetric) {
    metrics.incrementMetric('readiness_checks');
    if (typeof metrics.recordSiteVisitAvoided === 'function') {
      try { metrics.recordSiteVisitAvoided(); } catch (e) {}
    }
  }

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

  if (!site) return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Could not locate active site matching "' + (siteNameStr) + '".'));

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
  const crewStatus = hasCrew ? '✅ Crew Assigned (3-Installer Baseline)' : '❌ No Crew Assigned';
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
      weatherStatus = weather.safe ? '✅ Weather Clear' : ('❌ Active Weather Hold (' + weather.warnings[0] + ')');
      if (!weather.safe) confidenceScore -= 20;
    }
  } else {
    confidenceScore -= 10;
  }

  let foundationStatus = hasExistingTennisCourtFoundation(site)
    ? '✅ Existing Tennis Court Foundation (Fast-Track Ready)'
    : (site.fields['Foundation Type'] ? ('✅ Foundation: ' + site.fields['Foundation Type']) : '⚠️ Foundation Type Unverified');
  if (needsNewFoundationWork(site)) {
    foundationStatus = '⏳ Foundation / Slab Pending';
    confidenceScore -= 15;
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
  } catch (e) {
    confidenceScore -= 10;
  }

  const boundKitEntry = Array.from(activeInstallKitBatches.values()).find(k => k.boundSiteId === siteId);
  let inventoryStatus = boundKitEntry
    ? ('✅ Core Materials + Bound Kit `' + boundKitEntry.kitCode + '` Ready')
    : '✅ Core Materials Ready';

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
      inventoryStatus = (boundKitEntry ? ('✅ `' + boundKitEntry.kitCode + '` + ') : '✅ ') + 'Core Materials Ready (Outdoor BPC — Galvanized Rule Active)';
    }
  }

  const halfLoadLine = site.fields['Half-Load Zone']
    ? ('🚛 *Half-Load Zone:* ' + site.fields['Half-Load Zone'] + '\n')
    : '';

  const isReady =
    hasCrew &&
    weatherStatus.includes('✅') &&
    foundationStatus.includes('✅') &&
    financeStatus.includes('✅') &&
    inventoryStatus.includes('✅');
  const overall = isReady ? '✅ *READY TO MOBILIZE (5-DAY BUILD)*' : '❌ *NOT READY*';

  const card =
    '📊 *TITAN OS | VIRTUAL SITE READINESS*\n' +
    '──────────────────────────────\n' +
    ('📍 *Site:* ' + (siteName) + '\n') +
    halfLoadLine +
    '──────────────────────────────\n' +
    ('👥 ' + (crewStatus) + '\n') +
    ('🧱 ' + (foundationStatus) + '\n') +
    ('🌤️ ' + (weatherStatus) + '\n') +
    ('💰 ' + (financeStatus) + '\n') +
    ('📦 ' + (inventoryStatus) + '\n') +
    '──────────────────────────────\n' +
    ('*OVERALL:* ' + (overall) + '\n') +
    ('*Confidence:* ' + (Math.max(0, confidenceScore)) + '%');

  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, card);
}

// ====================================================================
// 3A. ROLE-PILL BROADCAST, 131047 FALLBACK & CLAIM / UNCLAIM ENGINE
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

function responseContains131047(sendResult) {
  if (!sendResult || typeof sendResult !== 'object') return false;
  const blob = JSON.stringify(sendResult);
  return blob.includes('131047') || /re-engagement\s+message|24\s*hour/i.test(blob);
}

/**
 * Window-aware internal team dispatch helper:
 * 1. If recipient's 24h window is known COLD -> dispatches via live APPROVED WABA Utility template.
 * 2. If recipient's 24h window appears OPEN -> sends rich interactive buttons or free-form message,
 *    and if Meta synchronously rejects with Error 131047 (e.g. cold after reboot for Rob, Morris, Ranjit),
 *    automatically falls back to the approved WABA template so delivery never drops.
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

  const sendColdTemplateFallback = async () => {
    if (typeof cfg.dispatchColdOpsAlertTemplate === 'function') {
      const coldRes = await cfg.dispatchColdOpsAlertTemplate(cfg, cleanPhone, {
        alertOrSite: alertTitle,
        details: alertDetails || text,
        requestedBy
      }).catch(err => ({ ok: false, reason: err.message }));
      if (coldRes && coldRes.ok) return coldRes;
    }
    if (whatsapp && typeof whatsapp.sendOpsAlertTemplate === 'function') {
      const legacyCold = await whatsapp.sendOpsAlertTemplate(
        cfg,
        cleanPhone,
        alertTitle,
        (alertDetails || text).slice(0, 320),
        null
      ).catch(err => ({ ok: false, reason: err.message }));
      if (legacyCold && legacyCold.ok) return legacyCold;
    }
    return null;
  };

  if (!windowOpen) {
    const coldAttempt = await sendColdTemplateFallback();
    if (coldAttempt && coldAttempt.ok) return coldAttempt;
  }

  try {
    let primaryRes = null;
    if (Array.isArray(buttons) && buttons.length > 0 && whatsapp && typeof whatsapp.sendWhatsAppButtons === 'function') {
      const safeButtons = buttons.slice(0, 3).map(b => ({
        id: String(b.id || '').slice(0, 256),
        title: String(b.title || 'Select').trim().slice(0, 20)
      }));
      primaryRes = await whatsapp.sendWhatsAppButtons(cfg, cleanPhone, text, safeButtons);
    } else {
      primaryRes = await whatsapp.sendWhatsAppMessage(cfg, cleanPhone, text);
    }

    const outWamid = primaryRes?.messages?.[0]?.id || primaryRes?.wamid || null;
    if (outWamid) {
      rememberOutboundMessageFor131047Replay(outWamid, cleanPhone, {
        alertTitle,
        alertDetails: alertDetails || text,
        requestedBy,
        text
      });
      return { ok: true, wamid: outWamid };
    }

    if (primaryRes === false || primaryRes?.ok === false || responseContains131047(primaryRes)) {
      const recovered = await sendColdTemplateFallback();
      if (recovered && recovered.ok) {
        console.log('[131047 Sync Fallback] Recovered cold delivery via approved template to +' + cleanPhone);
        return recovered;
      }
    }

    return primaryRes || { ok: true };
  } catch (sendErr) {
    if (/131047|24\s*hour|re-engagement/i.test(String(sendErr?.message || ''))) {
      const recovered = await sendColdTemplateFallback();
      if (recovered && recovered.ok) {
        console.log('[131047 Catch Fallback] Recovered cold delivery via approved template to +' + cleanPhone);
        return recovered;
      }
    }
    console.warn('[sendInternalOpsMessageWindowAware Warning] +' + cleanPhone + ':', sendErr.message);
    return { ok: false, reason: sendErr.message };
  }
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
        buttons: Array.isArray(opsMeta.buttons) ? opsMeta.buttons : null,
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

CONFIG.notifyRolePillAdditive = notifyRolePillAdditive;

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
      excludePhone = null,
      extraRolePills = null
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
    const extraRolesLower = Array.isArray(extraRolePills)
      ? extraRolePills.map(r => String(r || '').toLowerCase()).filter(Boolean)
      : [];

    const targets = [];
    const notifiedNames = [];

    for (const w of workersList) {
      if (!w?.fields || w.fields['Active'] === false) continue;
      const rawRoles = w.fields['Role'];
      const roles = Array.isArray(rawRoles)
        ? rawRoles.map(r => String(r || '').trim().toLowerCase())
        : String(rawRoles || '').split(',').map(r => r.trim().toLowerCase());

      let matchesPill = isSales
        ? roles.some(r => r.includes('sales') || r.includes('executive'))
        : roles.some(r => r.includes('supervisor') || r.includes('inoc') || r.includes('executive'));

      if (!matchesPill && extraRolesLower.length > 0) {
        matchesPill = roles.some(r => extraRolesLower.some(er => r.includes(er)));
      }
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
      siteId: site?.id || null,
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
      'Tap below (or reply in plain text/voice) to claim, give back, or complete:';

    // Meta interactive reply buttons strictly cap at 3 buttons per card (<= 20 chars each)
    const buttons = clientPhone
      ? [
          { id: ('CLAIM_ASSIGN_' + assignmentId), title: isSales ? 'Claim Lead' : 'Claim Ticket' },
          { id: ('DONE_ASSIGN_' + assignmentId), title: 'Mark Complete' },
          { id: ('REPLY_CLIENT_' + clientPhone), title: 'Reply to Client' }
        ]
      : [
          { id: ('CLAIM_ASSIGN_' + assignmentId), title: isSales ? 'Claim Lead' : 'Claim Ticket' },
          { id: ('UNCLAIM_ASSIGN_' + assignmentId), title: 'Unclaim / Give Back' },
          { id: ('DONE_ASSIGN_' + assignmentId), title: 'Mark Complete' }
        ];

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
    const isUnclaim = buttonId.startsWith('UNCLAIM_ASSIGN_');
    const assignmentId = buttonId.replace(/^(?:CLAIM_ASSIGN_|UNCLAIM_ASSIGN_|DONE_ASSIGN_)/, '').trim();
    const tracker = activeAssignmentBroadcasts.get(assignmentId) || null;
    const nowIso = new Date().toISOString();

    if (!isDone && !isUnclaim && tracker?.claimedByPhone && tracker.claimedByPhone !== speakerPhone) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('🔒 *Already Claimed*\n*' + tracker.claimedByName + '* currently holds "' + tracker.title + '" (' + tracker.siteName + '). Ask them to tap *Unclaim / Give Back* (or say *"Ranjeet/I have the ticket now"*) to transfer it.')
      );
    }

    const label = tracker ? ('*' + tracker.title + '* (' + tracker.siteName + ')') : ('ticket `' + assignmentId + '`');

    if (isUnclaim) {
      if (assignmentId && !assignmentId.startsWith('tmp_')) {
        let prevNotes = '';
        try {
          const recs = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + assignmentId + '\''));
          if (recs.length > 0) prevNotes = String(recs[0].fields?.['Notes'] || '');
        } catch (e) {}
        const releaseStamp = ('[' + nowIso + '] Released / Given back to open pool by ' + callerIdentity.name + '.');
        await airtableWriteWithAutoDrop('Daily Assignments', {
          'Status': 'Open',
          'Worker': [],
          'Notes': prevNotes ? (prevNotes + '\n' + releaseStamp) : releaseStamp
        }, assignmentId);
        getCachedOpenAssignments(true).catch(() => {});
      }

      if (tracker) {
        tracker.claimedByName = null;
        tracker.claimedByPhone = null;
      }

      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('🔓 *Ticket Released*\n' + callerIdentity.name + ' gave ' + label + ' back to the open dispatch pool.')
      );

      if (tracker && Array.isArray(tracker.targetPhones)) {
        const reopenButtons = [
          { id: ('CLAIM_ASSIGN_' + assignmentId), title: 'Claim Ticket' },
          { id: ('DONE_ASSIGN_' + assignmentId), title: 'Mark Complete' }
        ];
        const reopenMsg = ('🔓 *Ticket Re-Opened by ' + callerIdentity.name + '*\n📌 ' + label + '\n_Available to claim now:_');
        for (const peerPhone of tracker.targetPhones) {
          if (peerPhone === speakerPhone || peerPhone === dispatchTarget) continue;
          await sendInternalOpsMessageWindowAware(CONFIG, peerPhone, {
            text: reopenMsg,
            buttons: reopenButtons,
            alertTitle: ('Ticket Re-Opened — ' + (tracker.siteName || 'Bounce Padel')),
            alertDetails: (callerIdentity.name + ' released ' + tracker.title),
            requestedBy: callerIdentity.name
          }).catch(() => {});
        }
      }
      return;
    }

    if (assignmentId && !assignmentId.startsWith('tmp_')) {
      let prevNotes = '';
      try {
        const recs = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + assignmentId + '\''));
        if (recs.length > 0) prevNotes = String(recs[0].fields?.['Notes'] || '');
      } catch (e) {}
      const actionStamp = ('[' + nowIso + '] ' + callerIdentity.name + (isDone ? ' marked Complete.' : ' claimed ownership.'));
      const patch = {
        'Status': isDone ? 'Complete' : 'In Progress',
        'Notes': prevNotes ? (prevNotes + '\n' + actionStamp) : actionStamp
      };
      if (worker?.id) patch['Worker'] = [worker.id];
      if (isDone) patch['End Time'] = nowIso;
      else patch['Start Time'] = nowIso;
      await airtableWriteWithAutoDrop('Daily Assignments', patch, assignmentId);
      getCachedOpenAssignments(true).catch(() => {});
    }

    if (tracker) {
      if (isDone) {
        activeAssignmentBroadcasts.delete(assignmentId);
      } else {
        tracker.claimedByName = callerIdentity.name;
        tracker.claimedByPhone = speakerPhone;
      }
    }

    if (isDone) {
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('✅ *Ticket Completed*\n' + callerIdentity.name + ' marked ' + label + ' as Complete.')
      );
    } else {
      const claimerButtons = [
        { id: ('UNCLAIM_ASSIGN_' + assignmentId), title: 'Unclaim / Give Back' },
        { id: ('DONE_ASSIGN_' + assignmentId), title: 'Mark Complete' }
      ];
      if (tracker?.clientPhone) {
        claimerButtons.push({ id: ('REPLY_CLIENT_' + tracker.clientPhone), title: 'Reply to Client' });
      }
      await sendInternalOpsMessageWindowAware(CONFIG, dispatchTarget, {
        text: ('✅ *Ownership Claimed*\n' + callerIdentity.name + ' is now assigned to ' + label + '.\n_Plans change? Tap Unclaim / Give Back anytime._'),
        buttons: claimerButtons,
        alertTitle: 'Ticket Claimed',
        alertDetails: label,
        requestedBy: callerIdentity.name
      });
    }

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
// === END OF CHUNK 7 OF 14 ===
// === START OF CHUNK 8 OF 14 ===
// ====================================================================
// 3B. OUTBOUND GMAIL COPILOT FOR SCREENSHOT LEADS (AUTO-POLLER DISABLED)
// ====================================================================

function isAutomatedSaaSOrDeployNoiseEmail(fromHeader = '', subjectLine = '', bodySnippet = '') {
  const f = String(fromHeader || '').toLowerCase();
  const s = String(subjectLine || '').toLowerCase();
  const b = String(bodySnippet || '').toLowerCase();

  if (/^(?:re|fwd|fw)\s*:/i.test(String(subjectLine || '').trim())) {
    return false;
  }

  if (
    /@render\.com\b|no-reply@render\.com/i.test(f) ||
    (/\b(?:deploy\s+(?:failed|succeeded|canceled|live)|build\s+failed)\b/i.test(s) && /\brender\.com\b/i.test(f + ' ' + b))
  ) {
    return true;
  }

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

/**
 * Automatic Gmail-to-WhatsApp inbox routing is hard-disabled per operational directive
 * (`CONFIG.gmail.autoPollEnabled === false`). Sales lead fan-out runs strictly when an
 * inbox screenshot is dropped directly into WhatsApp.
 */
async function handleInternalEmailRouting(emailPayload) {
  if (!CONFIG.gmail?.autoPollEnabled) {
    return;
  }

  try {
    const fromAddr = String(emailPayload?.from || '').trim();
    const subjectLine = String(emailPayload?.subject || 'Inbound Commercial Inquiry').trim();
    const cleanText = String(emailPayload?.text || '').replace(/<[^>]*>?/gm, '').trim();
    const htmlText = String(emailPayload?.html || '').trim();

    if (cleanText.length < 5 && htmlText.length < 5) return;

    if (isAutomatedSaaSOrDeployNoiseEmail(fromAddr, subjectLine, (cleanText || htmlText).slice(0, 400))) {
      console.log('[Email Gatekeeper] Blocked automated SaaS/deploy notification from ' + fromAddr + ': "' + subjectLine + '"');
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
  } catch (err) {
    console.warn('[handleInternalEmailRouting Warning]:', err.message);
  }
}

/**
 * Background Gmail-to-WhatsApp auto-poller is intentionally disabled (`autoPollEnabled: false`).
 * Kept as a safe no-op export so external callers never crash if invoked.
 */
async function pollUnreadInboundEmails() {
  if (!CONFIG.gmail?.autoPollEnabled) {
    return { skipped: true, reason: 'Gmail-to-WhatsApp auto-polling disabled; screenshot Sales fan-out active.' };
  }
  if (gmail && typeof gmail.pollUnreadInboundEmails === 'function') {
    return await gmail.pollUnreadInboundEmails(CONFIG, handleInternalEmailRouting, processedGmailIds);
  }
  return { skipped: true, reason: 'gmail module not loaded' };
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
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Drafting session expired. Tap a reply button on the screenshot lead card first.');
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
  const priorDraft = existingSession?.draftedBody
    ? ('\nPrevious / Suggested Draft (apply requested edits if the user is modifying it, otherwise replace cleanly with their dictation):\n"""\n' + (existingSession.draftedBody) + '\n"""')
    : '';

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

  const allSubscriberSites = allSites.filter(s => {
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

  const activeMatchedSites = allSubscriberSites.filter(s => !isArchivedOrLostSite(s));
  const matchedSites = activeMatchedSites.length > 0 ? activeMatchedSites : allSubscriberSites;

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
// === END OF CHUNK 8 OF 14 ===
// === START OF CHUNK 9 OF 14 ===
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
        await whatsapp.sendWhatsAppMessage(
          config,
          manualReplyTarget,
          ('🗓️ *MAINTENANCE RADAR*\nNo open maintenance visits scheduled for today (' + todayIso + ') or tomorrow (' + tomorrowIso + ').')
        );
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

    const activeSitesCount = sites.filter(s => !isArchivedOrLostSite(s)).length;
    const archivedSitesCount = sites.length - activeSitesCount;
    const oracleCount = getActiveOracleURIs().length;
    const wabaOk = alignment.phoneFoundInWaba;
    const qboOk = Boolean(config.qbo.accessToken);
    const gmailSendOk = Boolean(config.gmail.clientId && config.gmail.clientSecret && config.gmail.refreshToken);

    return (
      '🩺 *TITAN OS V6.5.2 | SYSTEM & RAG HEALTH PULSE*\n' +
      '──────────────────────────────\n' +
      ('• *Airtable Ledger:* 🟢 ' + (activeSitesCount) + ' Active Sites (' + archivedSitesCount + ' Archived) | ' + (workers.length) + ' Workers | ' + (contacts.length) + ' Contacts\n') +
      ('• *Open Queue:* ' + (openAssignments.length) + ' Active Tickets | Staged Kits: ' + (activeInstallKitBatches.size) + ' | Pending Payroll: ' + (pendingPayrollSubmissions.size) + '\n') +
      ('• *Schema Auto-Healer:* ' + (schemaDriftEventCount) + ' Drift Events Handled\n') +
      ('• *Oracle Blueprints (Gemini File API):* ' + (oracleCount > 0 ? ('🟢 ' + oracleCount + ' PDFs Active') : '🟡 0 PDFs Cached') + '\n') +
      ('• *Meta WABA Alignment:* ' + (wabaOk ? ('🟢 Matched (`' + (alignment.owningWabaId || alignment.configuredWabaId) + '`)') : ('🔴 Mismatch (`' + alignment.configuredWabaId + '`)')) + '\n') +
      ('• *QuickBooks Vault:* ' + (qboOk ? '🟢 Token Hydrated (Strict Sequential Numeric Invoices)' : '🟡 Pending Refresh') + '\n') +
      ('• *Lead & Email Mode:* 🟢 Screenshot -> Sales Fan-Out Active (Gmail Auto-Poller Off' + (gmailSendOk ? ', Outbound OAuth Ready' : '') + ')\n') +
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
    s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s) && Boolean(String(s.fields?.['Site Name'] || '').trim())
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

  const scheduleBlock = typeof buildFridayExecutiveScheduleBlock === 'function'
    ? buildFridayExecutiveScheduleBlock(sites)
    : '';

  let leverageSection = '';
  if (metrics && typeof metrics.getTelemetryReport === 'function') {
    const tel = String(metrics.getTelemetryReport() || '').trim();
    if (tel) {
      leverageSection = ('━━━━━━━━━━━━━━━━━━━━\n⚡ *TITAN LEVERAGE METRICS*\n' + (tel.replace(/^.*?\n/, '').trim()) + '\n');
    }
  }

  const msg = (
    '📊 *TITAN OS | WEEKLY EXECUTIVE BRIEFING*\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '*FLEET CAPACITY*\n' +
    ('🏗️ Active Installs Underway: ' + (activeBuilds) + '\n') +
    ('🎾 Maintained VIP Assets: ' + (nominalMaintenance) + '\n') +
    ('🛠️ Open Fleet Work Orders: ' + (openTickets) + (returnablesLine) + '\n') +
    scheduleBlock +
    ('' + (leverageSection)) +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '🌑 *FIELD INTELLIGENCE SIGNAL (7-Day Exhaust)*\n' +
    ('' + (darkMatterContent) + '\n\n') +
    '_Generated autonomously for Executive Leadership._'
  ).slice(0, 4000);

  const fabReport = (inventory && typeof inventory.buildFabricationAndBacklogReport === 'function')
    ? await inventory.buildFabricationAndBacklogReport(CONFIG)
    : null;

  const execTargets = resolveActivePhonesByRolePill(
    workers,
    roles => roles.some(r => r === 'executive leadership')
  );
  const recipients = execTargets.length > 0 ? execTargets : [CONFIG.meta.targetVerifiedPhone];

  for (const phone of recipients) {
    await sendInternalOpsMessageWindowAware(CONFIG, phone, {
      text: msg,
      alertTitle: 'Friday Executive Briefing & 5-Day Schedule',
      alertDetails: ('Active Installs: ' + activeBuilds + ' | Open Work Orders: ' + openTickets),
      requestedBy: 'Titan OS Weekly Scheduler'
    });
    if (fabReport) {
      await whatsapp.sendWhatsAppMessage(CONFIG, phone, fabReport).catch(() => {});
    }
  }
}

// ====================================================================
// 4A-KIT. INSTALL KIT BOM CHECKLIST, KIT-01 BULK CUSTODY & COLD SIGN-OFF
// ====================================================================

function stripServerJsonFences(raw) {
  return String(raw || '')
    .replace(/^```json\s*/i, '')
    .replace(new RegExp('```\\s*' + RX_END, 'i'), '')
    .trim();
}

function pruneExpiredInstallKitBatches() {
  const now = Date.now();
  for (const [code, batch] of activeInstallKitBatches.entries()) {
    if (now - (batch.createdAtMs || 0) > INSTALL_KIT_BATCH_TTL_MS) {
      activeInstallKitBatches.delete(code);
    }
  }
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

function extractKitBatchCodeFromText(rawText = '') {
  const m = String(rawText || '').match(/\bKIT[-\s]?0*(\d{1,3})\b/i);
  if (!m) return null;
  const num = parseInt(m[1], 10);
  if (!Number.isFinite(num) || num <= 0) return null;
  return 'KIT-' + String(num).padStart(2, '0');
}

function detectBulkKitCustodyOrBindIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return null;

  if (/^(?:\/kits\b|list\s+(?:install\s+)?kits\b|show\s+(?:staged\s+|active\s+)?kits\b|what\s+kits\s+are\s+(?:packed|staged|ready))/i.test(s)) {
    return { action: 'LIST_KITS' };
  }

  if (
    /^\/?(?:install[-\s]?kit|kit)\s+(?:new|pack|stage|bulk)\b/i.test(s) ||
    /\b(?:pack(?:ing)?|stage|staging|build(?:ing)?|put(?:ting)?\s+together|create)\s+(?:a\s+)?(?:new\s+|bulk\s+|unbound\s+)?(?:install(?:ation)?\s+|hardware\s+)?kit\b/i.test(s)
  ) {
    return { action: 'STAGE_BULK_KIT' };
  }

  const kitCode = extractKitBatchCodeFromText(s);
  if (
    kitCode &&
    /\b(?:assign|bind|link|send|ship|load(?:ed)?|going|allocated?|for|to|at)\b/i.test(s) &&
    !/\b(?:sign(?:ing)?\s+off|missing|short\s+on)\b/i.test(s)
  ) {
    return { action: 'BIND_KIT_TO_SITE', kitCode };
  }

  return null;
}

async function handleBulkKitCustodyFlow({
  config,
  rawText = '',
  intentObj = null,
  allSites = [],
  boundSite = null,
  lookupMaps = null,
  worker = null,
  callerIdentity = null,
  speakerPhone,
  dispatchTarget
}) {
  const cfg = config || CONFIG;
  pruneExpiredInstallKitBatches();
  const resolved = intentObj || detectBulkKitCustodyOrBindIntent(rawText);
  if (!resolved) return false;

  if (resolved.action === 'LIST_KITS') {
    if (activeInstallKitBatches.size === 0) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '🧰 *TITAN OS | BULK INSTALL KIT CUSTODY*\n──────────────────────────────\nNo bulk `KIT-XX` batches are staged in RAM yet.\n_Say *"Pack new kit"* or `/installkit new` to generate `KIT-01`._'
      );
      return true;
    }

    const lines = Array.from(activeInstallKitBatches.values()).map(k => {
      const targetLabel = k.boundSiteName ? ('🏟️ *' + k.boundSiteName + '*') : '📦 _Unbound Shop Stock_';
      const statusBadge = k.signedOff
        ? (k.missingItems?.length > 0 ? ('🟡 Signed Off (Short: ' + k.missingItems.join(', ') + ')') : '🟢 Signed Off & Complete')
        : '⏳ Awaiting Voice/Video Sign-Off';
      return ('• *' + k.kitCode + '* -> ' + targetLabel + ' | ' + statusBadge + ' _(by ' + k.packedBy + ')_');
    });

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🧰 *TITAN OS | ACTIVE INSTALL KIT BATCHES (' + lines.length + ')*\n──────────────────────────────\n' +
      lines.join('\n') +
      '\n──────────────────────────────\n_Say "Assign KIT-01 to [Court Name]" anytime once custody is assigned._'
    );
    return true;
  }

  if (resolved.action === 'STAGE_BULK_KIT') {
    const kitCode = allocateNextInstallKitCode();
    const kitItems = await fetchInstallKitBomItems(cfg, false);
    const packer = callerIdentity?.name || 'Shop Lead';

    activeInstallKitBatches.set(kitCode, {
      kitCode,
      packedBy: packer,
      boundSiteId: null,
      boundSiteName: null,
      signedOff: false,
      confirmedCount: 0,
      totalCount: kitItems.length,
      missingItems: [],
      createdAtMs: Date.now()
    });

    pendingInstallKitSignoffs.set(speakerPhone, {
      kitCode,
      siteId: null,
      siteName: ('Unbound Bulk Batch ' + kitCode),
      items: kitItems.map(i => i.name),
      createdAtMs: Date.now()
    });

    const itemLines = kitItems.length > 0
      ? kitItems.map((it, idx) => ('' + (idx + 1) + '. ' + (it.isAvailable ? '•' : '⚠️') + ' *' + it.name + '*' + (it.stdBomQty ? (' [BOM: ' + it.stdBomQty + ']') : '')))
      : ['_No items flagged `Install Kit BOM = Yes` in Airtable Inventory yet._'];

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      ('🧰 *TITAN OS | BULK INSTALL KIT STAGED (`' + kitCode + '`)*\n' +
      '──────────────────────────────\n' +
      '📦 *Batch ID:* *' + kitCode + '* _(Unbound — no court required yet)_\n' +
      '👤 *Opened By:* ' + packer + '\n\n' +
      itemLines.join('\n') + '\n' +
      '──────────────────────────────\n' +
      '1️⃣ *Label Crate:* Write *' + kitCode + '* on the hardware crate.\n' +
      '2️⃣ *Sign-Off:* Send a voice note or video confirming `' + kitCode + '` is complete (or call out missing items).\n' +
      '3️⃣ *Bind Later:* When loading the truck, say *"Assign ' + kitCode + ' to [Court Name]"*.').slice(0, 4000)
    );
    return true;
  }

  if (resolved.action === 'BIND_KIT_TO_SITE' && resolved.kitCode) {
    const kitCode = resolved.kitCode;
    const strippedHint = String(rawText || '')
      .replace(new RegExp('\\bKIT[-\\s]?0*\\d{1,3}\\b', 'ig'), ' ')
      .replace(/\b(assign|bind|link|send|ship|loaded|load|going|allocate|allocated|kit|install|hardware|for|to|at|on|the)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const targetSite = findMatchingSite(allSites, strippedHint || rawText, boundSite, lookupMaps, { speakerPhone });
    if (!targetSite?.id) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        ('⚠️ Which court should *' + kitCode + '* bind to? Reply with *"Assign ' + kitCode + ' to [Court Name]"*.')
      );
      return true;
    }

    const siteName = getSiteDisplayName(targetSite);
    const existingBatch = activeInstallKitBatches.get(kitCode) || {
      kitCode,
      packedBy: callerIdentity?.name || 'Shop Lead',
      signedOff: false,
      confirmedCount: 0,
      totalCount: 0,
      missingItems: [],
      createdAtMs: Date.now()
    };

    existingBatch.boundSiteId = targetSite.id;
    existingBatch.boundSiteName = siteName;
    activeInstallKitBatches.set(kitCode, existingBatch);

    const prevNote = String(targetSite.fields?.['Last Note'] || '');
    const custodyStamp =
      '[KIT CUSTODY BOUND] ' + kitCode + ' -> ' + siteName + ' by ' + (callerIdentity?.name || 'Logistics') +
      (existingBatch.signedOff ? ' (Pre-Signed Off)' : ' (Pending Kit Sign-Off)') +
      (existingBatch.missingItems?.length > 0 ? (' | [MISSING_KIT_ITEM]: ' + existingBatch.missingItems.join(', ')) : '');

    await airtableWriteWithAutoDrop('Sites', {
      'Last Note': prevNote ? (custodyStamp + '\n' + prevNote.slice(0, 750)) : custodyStamp
    }, targetSite.id).catch(() => {});
    getCachedSites(true).catch(() => {});

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🔗 *TITAN OS | INSTALL KIT CUSTODY BOUND*\n' +
      '──────────────────────────────\n' +
      ('📦 *Kit Batch:* *' + kitCode + '*\n') +
      ('🏟️ *Assigned Court:* *' + siteName + '*\n') +
      ('📋 *Kit Status:* ' + (existingBatch.signedOff ? '🟢 Signed Off' : '⏳ Awaiting Sign-Off') +
        (existingBatch.missingItems?.length > 0 ? (' _(Short: ' + existingBatch.missingItems.join(', ') + ')_') : '') + '\n') +
      '──────────────────────────────\n' +
      '✅ Custody recorded on `Sites` ledger.'
    );
    return true;
  }

  return false;
}

function detectColdInstallKitSignoffIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return false;
  if (/\b(estimate|invoice|quote|hours\s+this\s+week|half\s+(?:install|court|payment|draw))\b/i.test(s)) return false;

  return (
    /\bsign(?:ing|ed)?\s+off\s+(?:on\s+)?(?:the\s+|an?\s+)?(?:install(?:ation)?\s+kit|hardware\s+kit|kit\b|kit[-\s]?\d+)/i.test(s) ||
    /\b(?:install(?:ation)?\s+kit|hardware\s+kit|kit[-\s]?\d+)\s+(?:for\s+[a-z0-9\s'-]+?\s+)?is\s+(?:signed\s+off|packed\s+and\s+ready|complete\s+and\s+ready|100%\s+packed)/i.test(s) ||
    /\b(?:all\s+(?:items|pieces|hardware)\s+(?:in|for)\s+(?:the\s+)?(?:install(?:ation)?\s+kit|kit[-\s]?\d+)\s+are\s+(?:here|packed|checked))/i.test(s)
  );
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
    const bulkIntent = detectBulkKitCustodyOrBindIntent(rawText);
    if (bulkIntent) {
      return await handleBulkKitCustodyFlow({
        config,
        rawText,
        intentObj: bulkIntent,
        allSites,
        boundSite,
        lookupMaps,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
    }

    const explicitKitCode = extractKitBatchCodeFromText(rawText);
    const queryArg = String(rawText || '')
      .replace(/^\/?(?:install[-\s]?kit|kit)\b/i, '')
      .replace(/\bKIT[-\s]?0*\d{1,3}\b/ig, '')
      .trim();

    const existingBatch = explicitKitCode ? activeInstallKitBatches.get(explicitKitCode) : null;
    const targetSite = queryArg
      ? findMatchingSite(allSites, queryArg, boundSite, lookupMaps, { speakerPhone })
      : (existingBatch?.boundSiteId ? allSites.find(s => s.id === existingBatch.boundSiteId) : boundSite);

    const kitCode = explicitKitCode || (!targetSite ? allocateNextInstallKitCode() : null);
    if (kitCode && !activeInstallKitBatches.has(kitCode)) {
      activeInstallKitBatches.set(kitCode, {
        kitCode,
        packedBy: callerIdentity?.name || 'Shop Lead',
        boundSiteId: targetSite?.id || null,
        boundSiteName: targetSite ? getSiteDisplayName(targetSite) : null,
        signedOff: false,
        confirmedCount: 0,
        totalCount: 0,
        missingItems: [],
        createdAtMs: Date.now()
      });
    }

    const siteName = targetSite
      ? getSiteDisplayName(targetSite)
      : (kitCode ? ('Unbound Bulk Batch ' + kitCode) : 'Unbound / General Kit');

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
      kitCode: kitCode || null,
      siteId: targetSite?.id || null,
      siteName,
      items: kitItems.map(i => i.name),
      createdAtMs: Date.now()
    });

    const cardText =
      '🧰 *TITAN OS | INSTALL KIT CHECKLIST (' + kitItems.length + ')*\n' +
      '──────────────────────────────\n' +
      (kitCode ? ('📦 *Batch Code:* *' + kitCode + '*\n') : '') +
      ('🏟️ *Target:* ' + siteName + '\n\n') +
      lines.join('\n') + '\n' +
      '──────────────────────────────\n' +
      '🎙️ *Sign-Off:* Send a *voice note* or *video* reviewing this checklist to confirm all kit pieces are packed & ready (or call out any missing items).' +
      (kitCode && !targetSite ? ('\n_Bind later anytime with: "Assign ' + kitCode + ' to [Court Name]"._') : '');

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
  if (detectBulkKitCustodyOrBindIntent(s)) return false;

  const explicitKitPhrase = /\b(install\s*kit|installation\s*kit|hardware\s*kit|kit\s*check|bom\s*check|packing\s*list|kit\s*inventory)\b/i.test(s);
  const partialCheckWithMissing =
    /\b(got\s+(?:all|most|the)|checked\s+(?:the\s+)?(?:box|crate|kit|hardware)|everything\s+is\s+here)\b/i.test(s) &&
    /\b(missing|short\s+on|didn'?t\s+(?:pack|send|include)|no\s+shims|missing\s+shims)\b/i.test(s);

  return explicitKitPhrase || partialCheckWithMissing;
}

/**
 * Logs `[MISSING_KIT_ITEM]` shortages to `Daily Assignments` + `dark_matter_vault` AND
 * immediately escalates an assignable alert card to Supervisor & Logistics/Warehouse pills.
 */
async function recordMissingKitItemSignal(config, {
  missingItems = [],
  kitCode = null,
  site = null,
  worker = null,
  callerIdentity = null,
  speakerPhone = null,
  rawNote = ''
}) {
  try {
    const cleaned = (Array.isArray(missingItems) ? missingItems : [missingItems])
      .map(i => String(i || '').trim())
      .filter(Boolean);
    if (cleaned.length === 0) return false;

    const siteName = site
      ? getSiteDisplayName(site)
      : (kitCode ? ('Install Kit Batch ' + kitCode) : 'Unbound Field Site');
    const speaker = callerIdentity?.name || 'Field Installer';
    const joinedItems = cleaned.join(', ');
    const todayIso = new Date().toISOString().split('T')[0];
    const kitTag = kitCode ? (' [' + kitCode + ']') : '';

    const daPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': todayIso,
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[MISSING_KIT_ITEM]' + kitTag + ' ' + speaker + ' @ ' + siteName + ' — Missing from Install Kit: ' + joinedItems + (rawNote ? ('\nRaw Note: "' + String(rawNote).slice(0, 240) + '"') : ''))
    };
    if (site?.id) daPayload['Sites'] = [site.id];
    if (worker?.id) daPayload['Worker'] = [worker.id];

    const createdShortageTicket = await airtableWriteWithAutoDrop('Daily Assignments', daPayload).catch(err => {
      console.warn('[MISSING_KIT_ITEM Daily Assignments Warning]:', err.message);
      return null;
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
          raw_text: ('[MISSING_KIT_ITEM]' + kitTag + ' ' + speaker + ': ' + String(rawNote || joinedItems).slice(0, 500)),
          distilled_context: ('[MISSING_KIT_ITEM]' + kitTag + ' Install Kit shortage at ' + siteName + ': ' + joinedItems)
        })
      }).catch(err => {
        console.warn('[MISSING_KIT_ITEM Dark Matter Warning]:', err.message);
      });
    }

    // Escalate immediately to Supervisor, iNOC, Logistics & Warehouse role pills with Claim/Unclaim/Complete buttons
    await broadcastAssignableTicket(config, {
      existingAssignmentId: createdShortageTicket?.record?.id || null,
      assignmentType: 'Service',
      taskCategory: 'Logistics',
      scheduledDate: todayIso,
      priority: 'High',
      site: site || null,
      title: ('Install Kit Shortage' + kitTag + ' — ' + joinedItems.slice(0, 70)),
      summary: ('Missing Hardware: ' + joinedItems + (rawNote ? ('\nReported Note: "' + String(rawNote).slice(0, 220) + '"') : '')),
      requesterLabel: speaker,
      excludePhone: speakerPhone,
      extraRolePills: ['logistics', 'warehouse', 'inventory']
    }).catch(err => {
      console.warn('[MISSING_KIT_ITEM Supervisor Escalation Warning]:', err.message);
    });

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
    pruneExpiredInstallKitBatches();
    const pending = pendingInstallKitSignoffs.get(speakerPhone);
    const hasFreshPending = Boolean(pending && (Date.now() - pending.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS));
    if (pending && !hasFreshPending) {
      pendingInstallKitSignoffs.delete(speakerPhone);
    }

    const checklistItems = hasFreshPending && Array.isArray(pending.items) && pending.items.length > 0
      ? pending.items
      : (await fetchInstallKitBomItems(config, false)).map(i => i.name);

    let fullSignoffPhrase = /\b(?:sign(?:ing|ed)?\s+off\s+(?:on\s+)?(?:the\s+|an?\s+)?(?:install(?:ation)?\s*kit|hardware\s*kit|kit\b|kit[-\s]?\d+)|all\s+(?:of\s+the\s+)?(?:kit\s+)?(?:pieces|items|things|parts)|everything\s+in\s+(?:the\s+|an\s+)?(?:install(?:ation)?\s*)?kit|complete\s+kit|kit\s+is\s+(?:ready|complete|all\s+here)|we\s+have\s+all)\b/i.test(transcriptHint);
    let confirmedItems = [];
    let missingItems = [];
    let spokenSummary = String(transcriptHint || '').trim();
    let extractedSiteHint = null;
    let extractedKitCode = extractKitBatchCodeFromText(transcriptHint) || (hasFreshPending ? pending.kitCode : null);

    const registeredSiteNames = (Array.isArray(allSites) ? allSites : [])
      .filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s))
      .map(s => getSiteDisplayName(s))
      .filter(Boolean)
      .slice(0, 140);

    const mediaPart = audioBuffer && audioBuffer.length > 0
      ? { inline_data: { mime_type: mimeType || 'audio/ogg', data: audioBuffer.toString('base64') } }
      : (videoItem ? buildGeminiMediaPart(videoItem) : null);

    if (config?.gemini?.apiKey && (mediaPart || spokenSummary)) {
      const prompt =
        'You are the Install Kit Sign-Off Auditor for Bounce Padel.\n' +
        'The team member is signing off on an installation hardware kit via voice, video, or text.\n' +
        'Checklist items:\n' + JSON.stringify(checklistItems) + '\n' +
        'Registered Courts:\n' + JSON.stringify(registeredSiteNames) + '\n\n' +
        'Rules (Additive Ingestion):\n' +
        '1. Transcribe what the speaker says into `spoken_transcript`.\n' +
        '2. If the speaker is NOT talking about an installation kit / hardware box / checklist sign-off at all, set `is_kit_signoff = false`.\n' +
        '3. If they mention a court name (e.g., "signing off on installation kit for Courtside 1") or kit batch code (e.g., "KIT-01"), extract `referenced_site_name` (matching Registered Courts when applicable) and `kit_code`.\n' +
        '4. If they say they are signing off on the installation kit or confirm all items are packed/ready without mentioning shortages, set `all_confirmed = true` and list every checklist item in `confirmed_items`.\n' +
        '5. If they mention ANY missing, short, or absent items (whether on the checklist or unlisted like "shims"), list them in `missing_items` and set `all_confirmed = false`.\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "is_kit_signoff": true,\n' +
        '  "spoken_transcript": "string",\n' +
        '  "referenced_site_name": null,\n' +
        '  "kit_code": null,\n' +
        '  "all_confirmed": true,\n' +
        '  "confirmed_items": ["string"],\n' +
        '  "missing_items": ["string"]\n' +
        '}';

      const userParts = [{ text: prompt + (spokenSummary ? ('\nInitial Transcript Hint: "' + spokenSummary + '"') : '') }];
      if (mediaPart) userParts.push(mediaPart);

      const aiRes = await callGeminiResilient(config, {
        contents: [{ role: 'user', parts: userParts }],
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
        if (parsed.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(parsed.referenced_site_name).trim())) {
          extractedSiteHint = String(parsed.referenced_site_name).trim();
        }
        if (parsed.kit_code) {
          const normCode = extractKitBatchCodeFromText(parsed.kit_code);
          if (normCode) extractedKitCode = normCode;
        }
        missingItems = Array.isArray(parsed.missing_items) ? parsed.missing_items.filter(Boolean) : [];
        if (parsed.all_confirmed === true && missingItems.length === 0) {
          fullSignoffPhrase = true;
          confirmedItems = [...checklistItems];
        } else {
          confirmedItems = Array.isArray(parsed.confirmed_items) ? parsed.confirmed_items.filter(Boolean) : [];
        }
      }
    }

    if (!extractedKitCode && spokenSummary) {
      extractedKitCode = extractKitBatchCodeFromText(spokenSummary);
    }

    const activeBatchObj = extractedKitCode ? activeInstallKitBatches.get(extractedKitCode) : null;

    // Resolve court directly from spoken phrase (e.g., "signing off on installation kit for Courtside 1"), pending session, or bound site
    let resolvedSite = null;
    if (extractedSiteHint) {
      resolvedSite = findMatchingSite(allSites, extractedSiteHint, null, lookupMaps, { speakerPhone });
    }
    if (!resolvedSite && spokenSummary) {
      resolvedSite = findMatchingSite(allSites, spokenSummary, null, lookupMaps, { speakerPhone });
    }
    if (!resolvedSite && activeBatchObj?.boundSiteId) {
      resolvedSite = allSites.find(s => s.id === activeBatchObj.boundSiteId) || null;
    }
    if (!resolvedSite && hasFreshPending && pending.siteId) {
      resolvedSite = allSites.find(s => s.id === pending.siteId) || null;
    }
    if (!resolvedSite) {
      resolvedSite = boundSite || null;
    }

    if (!resolvedSite && !extractedKitCode) {
      extractedKitCode = allocateNextInstallKitCode();
    }

    const siteName = resolvedSite
      ? getSiteDisplayName(resolvedSite)
      : (extractedKitCode ? ('Unbound Bulk Batch ' + extractedKitCode) : (hasFreshPending ? pending.siteName : 'Active Install Kit'));

    if (fullSignoffPhrase && missingItems.length === 0) {
      confirmedItems = [...checklistItems];
    }

    if (extractedKitCode) {
      const prevBatch = activeInstallKitBatches.get(extractedKitCode) || {
        kitCode: extractedKitCode,
        packedBy: callerIdentity?.name || 'Kit Lead',
        createdAtMs: Date.now()
      };
      prevBatch.boundSiteId = resolvedSite?.id || prevBatch.boundSiteId || null;
      prevBatch.boundSiteName = resolvedSite ? getSiteDisplayName(resolvedSite) : (prevBatch.boundSiteName || null);
      prevBatch.signedOff = true;
      prevBatch.confirmedCount = confirmedItems.length;
      prevBatch.totalCount = checklistItems.length;
      prevBatch.missingItems = missingItems;
      activeInstallKitBatches.set(extractedKitCode, prevBatch);
    }

    if (missingItems.length > 0) {
      await recordMissingKitItemSignal(config, {
        missingItems,
        kitCode: extractedKitCode,
        site: resolvedSite,
        worker,
        callerIdentity,
        speakerPhone,
        rawNote: spokenSummary || transcriptHint
      });
    }

    pendingInstallKitSignoffs.delete(speakerPhone);

    const statusLabel = missingItems.length > 0
      ? '🟡 *SIGNED OFF WITH SHORTAGES (ESCALATED TO SUPERVISOR & LOGISTICS)*'
      : '🟢 *INSTALL KIT SIGNED OFF & READY*';

    const kitBadge = extractedKitCode ? (' [' + extractedKitCode + ']') : '';
    const stampNote =
      '[INSTALL KIT SIGN-OFF]' + kitBadge + ' ' + (callerIdentity?.name || 'Kit Lead') + ' @ ' + siteName +
      ' | Confirmed: ' + confirmedItems.length + '/' + checklistItems.length +
      (missingItems.length > 0 ? (' | [MISSING_KIT_ITEM]: ' + missingItems.join(', ')) : ' | All Kit Items Confirmed') +
      (spokenSummary ? (' | Note: "' + spokenSummary.slice(0, 220) + '"') : '');

    if (resolvedSite?.id) {
      const prevNote = String(resolvedSite.fields?.['Last Note'] || '');
      await airtableWriteWithAutoDrop('Sites', {
        'Last Note': prevNote ? (stampNote + '\n' + prevNote.slice(0, 750)) : stampNote
      }, resolvedSite.id).catch(() => {});
      getCachedSites(true).catch(() => {});
    } else if (missingItems.length === 0) {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Assignment Type': 'Service',
        'Task Category': 'Logistics',
        'Date': new Date().toISOString().split('T')[0],
        'Status': 'Complete',
        'Priority': 'Normal',
        'Notes': stampNote
      }).catch(() => {});
    }

    const lines = [
      '✅ *TITAN OS | INSTALL KIT SIGN-OFF RECORDED*',
      '──────────────────────────────',
      statusLabel,
      ...(extractedKitCode ? ['📦 *Batch Code:* *' + extractedKitCode + '*'] : []),
      '🏟️ *Target:* *' + siteName + '*',
      '👤 *Signed Off By:* ' + (callerIdentity?.name || 'Kit Lead'),
      '📦 *Confirmed Items:* ' + confirmedItems.length + ' / ' + checklistItems.length
    ];
    if (spokenSummary) {
      lines.push('🗣️ *Heard:* "' + spokenSummary.slice(0, 240) + '"');
    }
    if (missingItems.length > 0) {
      lines.push('⚠️ *Shortage Escalated (`[MISSING_KIT_ITEM]`):* ' + missingItems.join(', '));
    } else if (extractedKitCode && !resolvedSite) {
      lines.push('_When loading for a court, say: "Assign ' + extractedKitCode + ' to [Court Name]"._');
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
  speakerPhone = null,
  dispatchTarget
}) {
  try {
    const bulkIntent = detectBulkKitCustodyOrBindIntent(rawText);
    if (bulkIntent) {
      const handledBulk = await handleBulkKitCustodyFlow({
        config,
        rawText,
        intentObj: bulkIntent,
        allSites,
        boundSite,
        lookupMaps,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      if (handledBulk) return { handled: true };
    }

    if (detectColdInstallKitSignoffIntent(rawText)) {
      const signedOff = await handleInstallKitVoiceOrVideoSignoff({
        config,
        transcriptHint: rawText,
        allSites,
        boundSite,
        lookupMaps,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      if (signedOff) return { handled: true };
    }

    const kitCode = extractKitBatchCodeFromText(rawText);
    const targetSite = findMatchingSite(allSites, rawText, boundSite, lookupMaps, { speakerPhone });
    const siteName = targetSite
      ? getSiteDisplayName(targetSite)
      : (kitCode ? ('Install Kit Batch ' + kitCode) : 'Active Install Kit');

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
        kitCode,
        site: targetSite,
        worker,
        callerIdentity,
        speakerPhone,
        rawNote: rawText
      });
    }

    if (targetSite) {
      const prevNote = String(targetSite.fields?.['Last Note'] || '');
      const kitStamp =
        '[INSTALL KIT CHECK]' + (kitCode ? (' [' + kitCode + ']') : '') + ' ' + (callerIdentity?.name || 'Installer') +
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
      ? ('📦 *Shortage Escalated (`[MISSING_KIT_ITEM]`):* ' + allMissing.join(', ') + '\n_Broadcast to Supervisor & Logistics pills and logged to Field Intelligence._')
      : '🟢 *Zero Missing Kit Hardware Flagged*';

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '🧰 *TITAN OS | INSTALL KIT BOM CHECK*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Target:* ' + siteName + '\n') +
      confirmedBlock +
      missingBlock
    );

    return { handled: true, confirmedItems, missingItems: allMissing };
  } catch (err) {
    console.error('[Install Kit BOM Check Error]:', err.message);
    return { handled: false };
  }
}

CONFIG.detectBulkKitCustodyOrBindIntent = detectBulkKitCustodyOrBindIntent;
CONFIG.handleBulkKitCustodyFlow = handleBulkKitCustodyFlow;
CONFIG.detectColdInstallKitSignoffIntent = detectColdInstallKitSignoffIntent;
CONFIG.handleInstallKitCommand = handleInstallKitCommand;
CONFIG.handleInstallKitVoiceOrVideoSignoff = handleInstallKitVoiceOrVideoSignoff;
CONFIG.handleAdditiveInstallKitBomCheck = handleAdditiveInstallKitBomCheck;
CONFIG.recordMissingKitItemSignal = recordMissingKitItemSignal;
// === END OF CHUNK 9 OF 14 ===
// === START OF CHUNK 10 OF 14 ===
// ====================================================================
// 4A-PRE. PEER-LOCKED TEAM DISPATCH (3-BUTTON + VOICE HANDOFF) & JFAB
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
      ? findMatchingSite(allSites, explicitSiteHint, boundSite, lookupMaps, { speakerPhone })
      : findMatchingSite(allSites, requestedItem, boundSite, lookupMaps, { speakerPhone });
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
        speakerPhone,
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

    const broadcastMsg = (
      headerBanner +
      '\n━━━━━━━━━━━━━━━━━━━━\n📍 *Site:* ' + (targetSiteName) +
      '\n🗺️ *Routing:* ' + (mapLink) +
      '\n\n🗣️ *Requested By:* ' + (callerIdentity.name) +
      '\n📦 *Items:* "' + (requestedItem) + '"' +
      '\n━━━━━━━━━━━━━━━━━━━━\nTap below (or reply by voice/text) to claim, give back, or complete:'
    );

    const buttons = [
      { id: ('CLAIM_LOG_' + (ticketId)), title: 'Claim Ticket' },
      { id: ('UNCLAIM_LOG_' + (ticketId)), title: 'Unclaim / Give Back' },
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
      siteId: siteId || null,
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

function detectConversationalTicketLifecycleIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/') || s.endsWith('?')) return null;
  if (/\b(invoice|estimate|quote|hours\s+this\s+week|half\s+(?:install|court|draw|payment)|subscriber|create\s+site)\b/i.test(s)) {
    return null;
  }

  const handoffMatch =
    s.match(/\b(?:hand\s*off|handoff|pass|transfer|reassign|give)\s+(?:the\s+|this\s+|that\s+|my\s+)?(?:ticket|run|delivery|dispatch|pickup|order)?\s*(?:for\s+[a-z0-9\s'-]+?\s+)?(?:over\s+)?to\s+([A-Za-z][A-Za-z'-]{2,24})\b/i) ||
    s.match(/\b([A-Za-z][A-Za-z'-]{2,24})\s+(?:is\s+taking\s+over|took\s+over|will\s+take\s+over|has\s+the\s+run\s+now)\b/i);
  if (handoffMatch && handoffMatch[1]) {
    const candidatePerson = handoffMatch[1].trim();
    if (!/^(me|us|it|them|him|her|archive|sites|qbo)$/i.test(candidatePerson)) {
      return { action: 'HANDOFF', targetWorkerHint: candidatePerson, rawText: s };
    }
  }

  if (
    /\b(?:unclaim|give\s+back|release|put\s+back|drop\s+my\s+claim|can'?t\s+(?:make|do|take)\s+(?:the|that|this)\s+(?:run|ticket|delivery|pickup))\b/i.test(s)
  ) {
    return { action: 'UNCLAIM', rawText: s };
  }

  if (
    /^(?:claim|claimed|claiming|i'?ll\s+take\s+it|i\s+got\s+it|on\s+it|i'?m\s+on\s+it|taking\s+this\s+run)\b/i.test(s) ||
    /\b(?:i'?ll\s+(?:claim|take|grab|handle)|i\s+(?:claimed|got|am\s+taking)|claim(?:ing)?\s+(?:the|that|this))\s+(?:the\s+|that\s+|this\s+)?(?:[a-z0-9\s'-]{0,30}?\s+)?(?:ticket|run|dispatch|delivery|pickup)\b/i.test(s)
  ) {
    return { action: 'CLAIM', rawText: s };
  }

  if (
    /\b(?:mark\s+(?:the\s+|that\s+|this\s+)?(?:ticket|run|dispatch|delivery)\s+(?:as\s+)?(?:complete|done)|(?:ticket|dispatch|delivery|run)\s+(?:is\s+)?(?:complete|completed|done)|(?:dropped\s+off|delivered)\s+(?:the\s+)?[a-z0-9\s,'-]+?(?:\s+(?:at|to|for)\s+[a-z0-9\s'-]+)?)\b/i.test(s) &&
    !/\b(jfab|paint\s*shop)\b/i.test(s)
  ) {
    return { action: 'COMPLETE', rawText: s };
  }

  return null;
}

async function resolveTargetOpenLogisticsOrServiceTicket(rawText, speakerPhone, worker, allSites = [], lookupMaps = null) {
  pruneExpiredLogisticsSwarms();
  pruneExpiredBroadcastTrackers();

  const matchedSite = findMatchingSite(allSites, rawText, null, lookupMaps, { speakerPhone });
  const matchedSiteNameLower = matchedSite ? getSiteDisplayName(matchedSite).toLowerCase() : '';
  const textLower = String(rawText || '').toLowerCase();

  const swarmEntries = Array.from(activeLogisticsSwarms.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  for (const entry of swarmEntries) {
    const siteMatch =
      (matchedSite && entry.siteId && entry.siteId === matchedSite.id) ||
      (matchedSiteNameLower && String(entry.targetSiteName || '').toLowerCase().includes(matchedSiteNameLower)) ||
      (entry.targetSiteName && textLower.includes(String(entry.targetSiteName).toLowerCase()));
    const itemTokens = String(entry.requestedItem || '').toLowerCase().split(/\W+/).filter(w => w.length >= 4);
    const itemMatch = itemTokens.some(tok => textLower.includes(tok));
    if (siteMatch || itemMatch) {
      return { kind: 'LOGISTICS', id: entry.ticketId, swarm: entry };
    }
  }

  const claimedBySpeaker = swarmEntries.find(e => e.claimedByPhone === speakerPhone);
  if (claimedBySpeaker) {
    return { kind: 'LOGISTICS', id: claimedBySpeaker.ticketId, swarm: claimedBySpeaker };
  }
  const targetedToSpeaker = swarmEntries.find(e => Array.isArray(e.targetPhones) && e.targetPhones.includes(speakerPhone));
  if (targetedToSpeaker) {
    return { kind: 'LOGISTICS', id: targetedToSpeaker.ticketId, swarm: targetedToSpeaker };
  }

  const bcastEntries = Array.from(activeAssignmentBroadcasts.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  for (const b of bcastEntries) {
    if (
      (matchedSite && b.siteId === matchedSite.id) ||
      (matchedSiteNameLower && String(b.siteName || '').toLowerCase().includes(matchedSiteNameLower)) ||
      b.claimedByPhone === speakerPhone
    ) {
      return { kind: 'ASSIGNMENT', id: b.assignmentId, broadcast: b };
    }
  }
  if (bcastEntries.length > 0 && bcastEntries[0].targetPhones?.includes(speakerPhone)) {
    return { kind: 'ASSIGNMENT', id: bcastEntries[0].assignmentId, broadcast: bcastEntries[0] };
  }

  const openAssignments = await getCachedOpenAssignments(true);
  if (matchedSite) {
    const bySite = openAssignments.find(a => {
      const sIds = a.fields?.['Sites'] || a.fields?.['Site'] || [];
      return Array.isArray(sIds) && sIds.includes(matchedSite.id);
    });
    if (bySite) return { kind: 'AIRTABLE_ONLY', id: bySite.id, record: bySite };
  }
  if (worker?.id) {
    const byWorker = openAssignments.find(a => {
      const wIds = a.fields?.['Worker'] || [];
      return Array.isArray(wIds) && wIds.includes(worker.id);
    });
    if (byWorker) return { kind: 'AIRTABLE_ONLY', id: byWorker.id, record: byWorker };
  }

  return null;
}

async function handleConversationalTicketLifecycleAction({
  config,
  lifecycleIntent,
  allSites = [],
  allWorkers = [],
  lookupMaps = null,
  worker = null,
  callerIdentity = null,
  speakerPhone,
  dispatchTarget
}) {
  const cfg = config || CONFIG;
  try {
    if (!lifecycleIntent) return false;

    const targetTicket = await resolveTargetOpenLogisticsOrServiceTicket(
      lifecycleIntent.rawText,
      speakerPhone,
      worker,
      allSites,
      lookupMaps
    );

    if (!targetTicket || !targetTicket.id) {
      return false;
    }

    const ticketId = targetTicket.id;
    const nowIso = new Date().toISOString();

    if (lifecycleIntent.action === 'HANDOFF' && lifecycleIntent.targetWorkerHint) {
      const hintLower = lifecycleIntent.targetWorkerHint.toLowerCase();
      const hintPhon = normalizePhoneticToken(hintLower);
      const targetWorker = (Array.isArray(allWorkers) ? allWorkers : []).find(w => {
        if (!w?.fields || w.fields['Active'] === false) return false;
        const full = String(w.fields['Full Name'] || w.fields['Name'] || '').trim();
        if (!full) return false;
        const first = full.split(/\s+/)[0].toLowerCase();
        return (
          first === hintLower ||
          full.toLowerCase().includes(hintLower) ||
          normalizePhoneticToken(first) === hintPhon ||
          levenshteinDistance(first, hintLower) <= 1
        );
      });

      if (!targetWorker) {
        await whatsapp.sendWhatsAppMessage(
          cfg,
          dispatchTarget,
          ('⚠️ Could not match "' + lifecycleIntent.targetWorkerHint + '" in `Workers`. Check the name or tap *Unclaim / Give Back* to return the ticket to the team pool.')
        );
        return true;
      }

      const targetName = String(targetWorker.fields['Full Name'] || lifecycleIntent.targetWorkerHint).trim();
      let targetDigits = String(
        targetWorker.fields['WhatsApp Number'] ||
        targetWorker.fields['Phone E164'] ||
        targetWorker.fields['Phone'] ||
        ''
      ).replace(/\D/g, '');
      if (targetDigits.length === 10) targetDigits = '1' + targetDigits;

      let prevNotes = '';
      try {
        const recs = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + ticketId + '\''));
        if (recs.length > 0) prevNotes = String(recs[0].fields?.['Notes'] || '');
      } catch (e) {}

      const handoffStamp = ('[' + nowIso + '] Handed off from ' + (callerIdentity?.name || 'Teammate') + ' to ' + targetName + '.');
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Status': 'In Progress',
        'Worker': [targetWorker.id],
        'Notes': prevNotes ? (prevNotes + '\n' + handoffStamp) : handoffStamp
      }, ticketId);
      getCachedOpenAssignments(true).catch(() => {});

      let siteLabel = 'Field Dispatch';
      let itemLabel = 'Assigned Ticket';
      if (targetTicket.swarm) {
        targetTicket.swarm.claimedByName = targetName;
        targetTicket.swarm.claimedByPhone = targetDigits || null;
        siteLabel = targetTicket.swarm.targetSiteName || siteLabel;
        itemLabel = targetTicket.swarm.requestedItem || itemLabel;
      } else if (targetTicket.broadcast) {
        targetTicket.broadcast.claimedByName = targetName;
        targetTicket.broadcast.claimedByPhone = targetDigits || null;
        siteLabel = targetTicket.broadcast.siteName || siteLabel;
        itemLabel = targetTicket.broadcast.title || itemLabel;
      }

      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        ('🤝 *Ticket Handed Off*\nTransferred *' + itemLabel + '* (*' + siteLabel + '*) to *' + targetName + '*.')
      );

      if (targetDigits) {
        const handoffButtons = targetTicket.kind === 'ASSIGNMENT'
          ? [
              { id: ('UNCLAIM_ASSIGN_' + ticketId), title: 'Unclaim / Give Back' },
              { id: ('DONE_ASSIGN_' + ticketId), title: 'Mark Complete' }
            ]
          : [
              { id: ('UNCLAIM_LOG_' + ticketId), title: 'Unclaim / Give Back' },
              { id: ('DONE_LOG_' + ticketId), title: 'Mark Complete' }
            ];

        await sendInternalOpsMessageWindowAware(cfg, targetDigits, {
          text: (
            '🤝 *TICKET HANDOFF FROM ' + (callerIdentity?.name || 'TEAM').toUpperCase() + '*\n' +
            '━━━━━━━━━━━━━━━━━━━━\n' +
            '📍 *Site:* ' + siteLabel + '\n' +
            '📦 *Scope:* "' + itemLabel + '"\n' +
            '━━━━━━━━━━━━━━━━━━━━\n' +
            'You now own this ticket. Tap below when complete (or tap *Unclaim / Give Back* if plans change):'
          ),
          buttons: handoffButtons,
          alertTitle: ('Ticket Handoff — ' + siteLabel),
          alertDetails: ((callerIdentity?.name || 'Teammate') + ' assigned you: ' + itemLabel),
          requestedBy: callerIdentity?.name || 'Titan OS'
        });
      }
      return true;
    }

    if (targetTicket.kind === 'ASSIGNMENT') {
      const prefix = lifecycleIntent.action === 'CLAIM'
        ? 'CLAIM_ASSIGN_'
        : (lifecycleIntent.action === 'UNCLAIM' ? 'UNCLAIM_ASSIGN_' : 'DONE_ASSIGN_');
      await handleBroadcastAssignmentAction(
        prefix + ticketId,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget,
        allSites,
        allWorkers
      );
      return true;
    }

    const logPrefix = lifecycleIntent.action === 'CLAIM'
      ? 'CLAIM_LOG_'
      : (lifecycleIntent.action === 'UNCLAIM' ? 'UNCLAIM_LOG_' : 'DONE_LOG_');

    await handleWebhookInteractiveAction({
      interactiveButtonId: logPrefix + ticketId,
      message: { interactive: { button_reply: { title: 'Voice/Text ' + lifecycleIntent.action } } },
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      allSites,
      allWorkers,
      allContacts: memoryCache.contacts || [],
      hasPayrollAccess: false,
      hasFinanceAccess: false
    });
    return true;
  } catch (err) {
    console.warn('[Conversational Ticket Lifecycle Warning]:', err.message);
    return false;
  }
}

CONFIG.detectConversationalTicketLifecycleIntent = detectConversationalTicketLifecycleIntent;
CONFIG.handleConversationalTicketLifecycleAction = handleConversationalTicketLifecycleAction;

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
      ? findMatchingSite(allSites, explicitHint, null, lookupMaps, { speakerPhone })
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
        speakerPhone,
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
// 4A. RESTORED PAYROLL-PILL ENGINE, REBOOT RECOVERY & NATIVE PDF VOUCHER
// ====================================================================

function pruneExpiredPayrollSubmissions() {
  const now = Date.now();
  for (const [subId, entry] of pendingPayrollSubmissions.entries()) {
    if (now - (entry.createdAtMs || 0) > PAYROLL_SUBMISSION_TTL_MS) {
      pendingPayrollSubmissions.delete(subId);
    }
  }
}

function parseCurrencyNumber(rawVal) {
  if (rawVal === undefined || rawVal === null || rawVal === '') return null;
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) return rawVal;
  const cleaned = String(rawVal).replace(/[^0-9.-]/g, '').trim();
  if (!cleaned) return null;
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function extractDeterministicWeeklyHours(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;
  if (/\b(ar\b|estimate|invoice|mph|km\/h|degrees|%\b|dollars?|\$)\b/i.test(s)) return null;

  const explicitMatch =
    s.match(/\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)\b.*\b(this\s+week|weekly|for\s+the\s+week|total|logged|worked)?/i) ||
    s.match(/\b(?:worked|logged|put\s+in|did|have|my\s+hours\s+(?:are|is))\s+(\d{1,3}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)?\s*(?:this\s+week|for\s+the\s+week)?\b/i) ||
    s.match(/^(\d{1,3}(?:\.\d{1,2})?)\s+(?:this\s+week|for\s+the\s+week)$/i);

  if (!explicitMatch) return null;
  const hrs = parseFloat(explicitMatch[1]);
  if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 115) return null;
  return hrs;
}

function extractEarlyCourtPayoutRequest(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;
  if (/\b(create\s+estimate|convert\s+estimate|email\s+invoice|send\s+invoice\s+to\s+client|who\s+owes\s+us|ar\s+aging|\brent\b)\b/i.test(s)) {
    return null;
  }

  const isHalfShare =
    /\b(?:half\s+(?:a\s+|an\s+)?(?:payment|pay|share|court|install(?:ation)?(?:\s+draw)?|draw)|50%\s+(?:court\s+)?(?:draw|pay|payment|share)|partial\s+(?:court\s+)?(?:draw|pay|payment)|early\s+(?:court\s+)?(?:draw|payout|pay)|advance\s+on\s+(?:court|install))\b/i.test(s);

  if (isHalfShare) {
    return {
      rawText: s,
      kind: 'HALF_COURT_DRAW',
      installUnits: 0.5,
      fraction: 0.5
    };
  }

  const wordMap = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  const fullInstallMatch =
    s.match(/\b(one|two|three|four|five|\d)\s+(?:full\s+)?(?:court\s+)?install(?:ation)?s?\s+(?:this\s+week|for\s+(?:this\s+|the\s+)?week|completed|done|for\s+payroll|pay(?:ment)?)\b/i) ||
    s.match(/\b(?:full\s+(?:court\s+)?(?:install(?:ation)?\s+)?(?:draw|payment|payout)|pay(?:ment)?\s+for\s+(?:one|two|1|2|\bfull\b)\s+(?:court\s+)?install(?:ation)?s?)\b/i);

  if (fullInstallMatch) {
    const tok = fullInstallMatch[1] ? String(fullInstallMatch[1]).toLowerCase() : '1';
    const units = wordMap[tok] || Number(tok) || 1;
    return {
      rawText: s,
      kind: units === 1 ? 'FULL_COURT_INSTALL' : ('MULTI_COURT_INSTALL_' + units),
      installUnits: units,
      fraction: units
    };
  }

  return null;
}

async function archivePayrollPdfToSupabase(config, pdfBuffer, fileName) {
  const supaUrl = String(config?.supabase?.url || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supaKey = String(config?.supabase?.serviceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!supaUrl || !supaKey || !Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) return null;

  try {
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const safeName = String(fileName || 'Payroll_Voucher.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
    const objectPath = yyyy + '/' + mm + '/vouchers_' + crypto.randomUUID().slice(0, 8) + '_' + safeName;
    const bucket = String(config?.supabase?.bucket || 'titan-private-media').trim();

    let upRes = await fetchWithExponentialBackoff(
      supaUrl + '/storage/v1/object/' + bucket + '/' + objectPath,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + supaKey,
          'apikey': supaKey,
          'Content-Type': 'application/pdf',
          'x-upsert': 'true'
        },
        body: pdfBuffer
      },
      1,
      20000
    );

    if (!upRes || !upRes.ok) {
      upRes = await fetchWithExponentialBackoff(
        supaUrl + '/storage/v1/object/' + bucket + '/' + objectPath,
        {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + supaKey,
            'apikey': supaKey,
            'Content-Type': 'application/octet-stream',
            'x-upsert': 'true'
          },
          body: pdfBuffer
        },
        1,
        20000
      );
    }

    if (!upRes || !upRes.ok) return null;

    const signRes = await fetchWithExponentialBackoff(
      supaUrl + '/storage/v1/object/sign/' + bucket + '/' + objectPath,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + supaKey,
          'apikey': supaKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ expiresIn: 604800 })
      },
      1,
      15000
    );

    if (!signRes || !signRes.ok) return null;
    const signData = await signRes.json().catch(() => ({}));
    const rawSigned = signData?.signedURL || signData?.signedUrl || '';
    if (!rawSigned) return null;
    return rawSigned.startsWith('http')
      ? rawSigned
      : (supaUrl + '/storage/v1' + (rawSigned.startsWith('/') ? '' : '/') + rawSigned);
  } catch (err) {
    console.warn('[Payroll PDF Supabase Archive Warning]:', err.message);
    return null;
  }
}

async function sendPdfDocumentToWhatsAppDirect(config, toPhone, pdfBuffer, fileName, captionText, signedBackupUrl = null) {
  const cfg = config || CONFIG;
  const cleanDigits = String(toPhone || '').replace(/\D/g, '');
  const cleanDest = cleanDigits.length === 10 ? ('1' + cleanDigits) : cleanDigits;
  if (!cleanDest || !cfg?.meta?.accessToken || !cfg?.meta?.phoneNumberId || !Buffer.isBuffer(pdfBuffer)) {
    return { ok: false, reason: 'Missing Meta credentials or PDF buffer' };
  }

  const safeName = String(fileName || 'Invoice_Voucher.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
  const graphBase = String(cfg.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');
  let mediaId = null;

  try {
    if (typeof FormData !== 'undefined' && typeof Blob !== 'undefined') {
      const form = new FormData();
      form.append('messaging_product', 'whatsapp');
      form.append('type', 'application/pdf');
      form.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), safeName);

      const upRes = await fetchWithExponentialBackoff(
        graphBase + '/' + cfg.meta.phoneNumberId + '/media',
        {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + cfg.meta.accessToken },
          body: form
        },
        1,
        20000
      );
      if (upRes && upRes.ok) {
        const upData = await upRes.json().catch(() => ({}));
        mediaId = upData?.id || null;
      }
    }
  } catch (upErr) {
    console.warn('[Payroll PDF Media Upload Warning]:', upErr.message);
  }

  const docObj = mediaId
    ? { id: mediaId, filename: safeName, caption: String(captionText || '').slice(0, 1020) }
    : (signedBackupUrl ? { link: signedBackupUrl, filename: safeName, caption: String(captionText || '').slice(0, 1020) } : null);

  if (!docObj) {
    return { ok: false, reason: 'No Meta mediaId or signed backup URL available' };
  }

  try {
    const sendRes = await fetchWithExponentialBackoff(
      graphBase + '/' + cfg.meta.phoneNumberId + '/messages',
      {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + cfg.meta.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanDest,
          type: 'document',
          document: docObj
        })
      },
      1,
      20000
    );

    if (sendRes && sendRes.ok) {
      const resJson = await sendRes.json().catch(() => ({}));
      const outWamid = resJson?.messages?.[0]?.id || null;
      if (outWamid) {
        rememberOutboundMessageFor131047Replay(outWamid, cleanDest, {
          alertTitle: 'Payroll Voucher PDF (' + safeName + ')',
          alertDetails: captionText,
          requestedBy: 'Bounce Padel Payroll'
        });
      }
      return { ok: true, mode: 'pdf_document', mediaId, wamid: outWamid };
    }
    const errTxt = sendRes ? await sendRes.text().catch(() => '') : 'Network failure';
    return { ok: false, reason: 'HTTP ' + (sendRes ? sendRes.status : 'NET') + ': ' + errTxt.slice(0, 140) };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

/**
 * Reboot-proof Airtable recovery for Payroll submissions (`PAYXXXX`).
 * If Render restarts while a Payroll approval card is waiting in WhatsApp,
 * this hydrates the submission directly from `Daily Assignments` so tapping
 * Approve Voucher / Hold never fails with "not found in active RAM".
 */
async function recoverPayrollSubmissionFromAirtable(cleanSubId) {
  try {
    const openAssignments = await getCachedOpenAssignments(true);
    const marker = '[PAYROLL PILL STAGED #' + cleanSubId + ']';
    const match = (Array.isArray(openAssignments) ? openAssignments : []).find(
      a => String(a.fields?.['Notes'] || '').includes(marker)
    );
    if (!match) return null;

    const f = match.fields || {};
    const notes = String(f['Notes'] || '');
    const [allWorkers, allSites] = await Promise.all([
      getCachedWorkers(true),
      getCachedSites(false)
    ]);

    const workerIds = Array.isArray(f['Worker']) ? f['Worker'] : [];
    const siteIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
    const workerRec = workerIds[0] ? allWorkers.find(w => w.id === workerIds[0]) : null;
    const siteRec = siteIds[0] ? allSites.find(s => s.id === siteIds[0]) : null;

    const firstLine = notes.split('\n')[0] || '';
    const segments = firstLine.replace(marker, '').trim().split('|').map(s => s.trim());
    const workerName = String(workerRec?.fields?.['Full Name'] || segments[0] || 'Field Operative').trim();
    const descriptionText = segments[1] || ('Court Installation — ' + (siteRec ? getSiteDisplayName(siteRec) : 'Field Operations'));
    const basisSeg = segments.find(s => /^Basis:/i.test(s)) || '';
    const rateBasisText = basisSeg.replace(/^Basis:\s*/i, '').trim() || 'Approved Contract Basis';
    const subtotalMatch = notes.match(/Subtotal:\s*\$?\s*([\d,]+(?:\.\d{1,2})?)/i) || notes.match(/Est\.\s*Total:\s*\$?\s*([\d,]+(?:\.\d{1,2})?)/i);
    const parsedSubtotal = subtotalMatch ? parseFloat(subtotalMatch[1].replace(/,/g, '')) : 0;

    let workerPhone = String(
      workerRec?.fields?.['WhatsApp Number'] ||
      workerRec?.fields?.['Phone E164'] ||
      workerRec?.fields?.['Phone'] ||
      ''
    ).replace(/\D/g, '');
    if (workerPhone.length === 10) workerPhone = '1' + workerPhone;

    const recovered = {
      subId: cleanSubId,
      assignmentRecordId: match.id,
      workerId: workerRec?.id || null,
      workerRecord: workerRec || null,
      workerName,
      vendorName: String(workerRec?.fields?.['QBO Vendor Name'] || workerName).trim(),
      workerPhone,
      workerLanguage: String(workerRec?.fields?.['Language'] || 'English').trim(),
      siteId: siteRec?.id || null,
      siteLabel: siteRec ? getSiteDisplayName(siteRec) : 'Field Operations',
      submissionKind: /Weekly Hours/i.test(descriptionText) ? 'HOURS' : 'COURT_INSTALL',
      subtotalCad: Number.isFinite(parsedSubtotal) && parsedSubtotal > 0 ? Number(parsedSubtotal.toFixed(2)) : 0,
      rateBasisText,
      descriptionText,
      rawTranscript: notes.slice(0, 300),
      status: 'PENDING',
      recoveredFromAirtable: true,
      createdAtMs: Date.now()
    };

    pendingPayrollSubmissions.set(cleanSubId, recovered);
    console.log('[Payroll Reboot Recovery] Hydrated submission ' + cleanSubId + ' (' + workerName + ', $' + recovered.subtotalCad.toFixed(2) + ') from Daily Assignments.');
    return recovered;
  } catch (err) {
    console.warn('[Payroll Reboot Recovery Warning]:', err.message);
    return null;
  }
}

function buildSubcontractorSelfBillingVoucher({
  submissionId = '',
  workerRecord = null,
  workerName = 'Independent Contractor',
  vendorName = '',
  workerPhone = '',
  operativeCode = '',
  periodEndIso = '',
  descriptionText = '',
  rateBasisText = '',
  subtotalCad = 0,
  hstCad = 0,
  reimbursementCad = 0,
  gstHstRegistration = '',
  qboBillId = null,
  qboDocNumber = null,
  siteLabel = 'Field Operations'
}) {
  const f = workerRecord?.fields || {};
  const resolvedName = String(workerName || f['Full Name'] || 'Independent Contractor').trim();
  const resolvedVendor = String(vendorName || f['QBO Vendor Name'] || resolvedName).trim();
  const rawPhone = String(workerPhone || f['WhatsApp Number'] || f['Phone E164'] || f['Phone'] || '').replace(/\D/g, '');
  const formattedPhone = rawPhone ? ('+' + (rawPhone.length === 10 ? ('1' + rawPhone) : rawPhone)) : 'On File';
  const issueDate = periodEndIso || new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  const mmdd = issueDate.slice(5).replace('-', '');

  const cleanCode = String(
    operativeCode ||
    f['Operative Code'] ||
    resolvedName.split(/\s+/)[0].slice(0, 4)
  ).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'OP';

  const voucherNumber = qboDocNumber || ('WK-' + mmdd + '-' + cleanCode);

  const rawGst = gstHstRegistration || f['HST Number'] || f['GST/HST Number'] || '';
  const cleanHst = finance && typeof finance.normalizeHstNumber === 'function'
    ? finance.normalizeHstNumber(rawGst)
    : (String(rawGst).trim() && !/^(N\/A|NONE|EXEMPT|NO|NULL|-)$/i.test(String(rawGst).trim()) ? String(rawGst).trim().toUpperCase() : null);

  const safeSubtotal = Number((Number(subtotalCad) || 0).toFixed(2));
  const safeReimb = Number((Number(reimbursementCad) || 0).toFixed(2));
  const computedHst = Number.isFinite(Number(hstCad)) && Number(hstCad) > 0
    ? Number(Number(hstCad).toFixed(2))
    : (cleanHst ? Number((safeSubtotal * 0.13).toFixed(2)) : 0);
  const totalApproved = Number((safeSubtotal + computedHst + safeReimb).toFixed(2));
  const taxBadge = cleanHst ? ('13% HST — ' + cleanHst) : 'Small Supplier (Exempt)';

  const voucherCard = [
    '📄 *BOUNCE PADEL COURTS LTD.*',
    '_SUBCONTRACTOR SELF-BILLING INVOICE & TAX REMITTANCE VOUCHER_',
    '🟢 *STATUS: APPROVED FOR PAYMENT*',
    '• *Voucher #:* `' + voucherNumber + '`' + (submissionId ? (' _(Ref: `' + submissionId + '`)_') : ''),
    '• *Issue Date:* ' + issueDate,
    '──────────────────────────────',
    '👤 *ISSUED BY (INDEPENDENT CONTRACTOR):*',
    '• *Contractor:* ' + resolvedVendor + (resolvedVendor.toLowerCase() !== resolvedName.toLowerCase() ? (' (' + resolvedName + ')') : ''),
    '• *WhatsApp / Tel:* ' + formattedPhone,
    '• *GST/HST #:* ' + taxBadge,
    '',
    '🏢 *BILLED TO (PAYOR):* Bounce Padel Courts Ltd.',
    '• *Project / Period:* ' + (siteLabel || ('Week Ending ' + issueDate)),
    ...(qboBillId ? ['• *QBO Ledger Bill ID:* #' + qboBillId] : []),
    '• *Settlement:* Interac e-Transfer / Direct',
    '──────────────────────────────',
    '📋 *SERVICES & RATE BASIS:*',
    '• ' + (descriptionText || ('Field Services — ' + siteLabel)),
    '• *Rate Basis:* ' + (rateBasisText || 'Approved Contract Basis'),
    '• *Services Subtotal:* $' + safeSubtotal.toFixed(2) + ' CAD',
    '• *Ontario HST (13%):* $' + computedHst.toFixed(2) + (cleanHst ? '' : ' (Exempt)'),
    ...(safeReimb > 0 ? ['• *Out-of-Pocket Receipts (100% Incl. HST):* $' + safeReimb.toFixed(2) + ' CAD'] : []),
    '💵 *TOTAL APPROVED:* *$' + totalApproved.toFixed(2) + ' CAD*',
    '──────────────────────────────',
    '_Retain this voucher & attached PDF for your annual CRA tax filing (Form T2125 / Corporate return)._'
  ].join('\n');

  return {
    voucherNumber,
    issueDate,
    contractorName: resolvedName,
    vendorName: resolvedVendor,
    contractorPhone: formattedPhone,
    siteLabel,
    descriptionText,
    rateBasisText,
    subtotalCad: safeSubtotal,
    hstCad: computedHst,
    reimbursementCad: safeReimb,
    totalApprovedCad: totalApproved,
    hstNumber: cleanHst,
    taxBadge,
    qboBillId,
    voucherCard
  };
}

/**
 * Stages a Worker's Court Install / Half-Court Draw (or fallback Weekly Hours) submission,
 * refreshes live Airtable HST & staged receipts via `finance.js`, logs a reboot-proof
 * `Daily Assignments` row, and sends the `Approve Voucher / Hold` card to the Payroll pill.
 */
async function stagePayrollPillApprovalSubmission(config, {
  worker = null,
  callerIdentity = null,
  speakerPhone = '',
  dispatchTarget = '',
  submissionKind = 'COURT_INSTALL',
  hoursClaimed = null,
  installUnits = null,
  matchedSite = null,
  rawTranscript = ''
}) {
  const cfg = config || CONFIG;
  try {
    pruneExpiredPayrollSubmissions();

    // Pull fresh Workers from Airtable so HST Number & rates are never stale
    const liveWorkers = (finance && typeof finance.fetchLiveWorkersPool === 'function')
      ? await finance.fetchLiveWorkersPool(cfg, memoryCache.workers || [])
      : await getCachedWorkers(true);

    const freshWorker = (finance && typeof finance.resolveFreshWorkerRecord === 'function')
      ? (finance.resolveFreshWorkerRecord(liveWorkers, worker, worker?.id, callerIdentity?.name || '', '', speakerPhone) || worker)
      : worker;

    const wf = freshWorker?.fields || {};
    const workerName = String(wf['Full Name'] || callerIdentity?.name || 'Field Operative').trim();
    const vendorName = String(wf['QBO Vendor Name'] || workerName).trim();
    const workerLanguage = String(wf['Language'] || 'English').trim();
    const rawHst = wf['HST Number'] || null;

    const cleanWorkerPhone = String(
      speakerPhone ||
      wf['WhatsApp Number'] ||
      wf['Phone E164'] ||
      wf['Phone'] ||
      dispatchTarget ||
      ''
    ).replace(/\D/g, '');
    const normWorkerPhone = cleanWorkerPhone.length === 10 ? ('1' + cleanWorkerPhone) : cleanWorkerPhone;

    const hourlyRate = parseCurrencyNumber(wf['Hourly Rate']) || 25;
    const flatCourtRate = parseCurrencyNumber(wf['Flat Court Rate']);
    const turfRate = parseCurrencyNumber(wf['Turf Rate']);
    const payTier = String(wf['Pay Tier'] || '').trim();
    const siteLabel = matchedSite ? getSiteDisplayName(matchedSite) : 'Week Field Operations';
    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    let computedSubtotal = 0;
    let rateBasisText = '';
    let descriptionText = '';
    let amountNeedsManualQuote = false;

    const explicitDollarMatch = String(rawTranscript || '').match(/\$\s*(\d{2,5}(?:\.\d{1,2})?)/);
    const explicitDollars = explicitDollarMatch ? parseFloat(explicitDollarMatch[1]) : null;

    if (submissionKind === 'HOURS' && Number.isFinite(hoursClaimed) && hoursClaimed > 0) {
      computedSubtotal = Number((hoursClaimed * hourlyRate).toFixed(2));
      rateBasisText = (hoursClaimed + ' hrs @ $' + hourlyRate.toFixed(2) + '/hr');
      descriptionText = ('Weekly Hours (' + todayIso + '): ' + rateBasisText);
    } else {
      const units = Number.isFinite(installUnits) && installUnits > 0 ? installUnits : 0.5;
      const unitLabel = units === 0.5 ? 'Half Court Install Draw (0.5x)' : (units + ' Court Installation' + (units === 1 ? '' : 's'));
      if (explicitDollars && explicitDollars > 0) {
        computedSubtotal = Number(explicitDollars.toFixed(2));
        rateBasisText = (unitLabel + ' ($' + computedSubtotal.toFixed(2) + ' CAD requested)');
      } else if (flatCourtRate && flatCourtRate > 0) {
        computedSubtotal = Number((flatCourtRate * units).toFixed(2));
        rateBasisText = (units + ' court' + (units === 1 ? '' : 's') + ' @ $' + flatCourtRate.toFixed(2) + '/court');
      } else if (turfRate && turfRate > 0 && /turf/i.test(rawTranscript)) {
        computedSubtotal = Number((turfRate * units).toFixed(2));
        rateBasisText = (units + ' turf install @ $' + turfRate.toFixed(2));
      } else if (payTier === 'Senior' || payTier === 'Mid' || payTier === 'Junior') {
        const tierFlat = payTier === 'Senior' ? 2000 : (payTier === 'Mid' ? 1500 : 1200);
        computedSubtotal = Number((tierFlat * units).toFixed(2));
        rateBasisText = (units + ' court' + (units === 1 ? '' : 's') + ' @ $' + tierFlat.toFixed(2) + '/court (' + payTier + ')');
      } else {
        const eqHours = Number((units * 40).toFixed(1));
        computedSubtotal = Number((eqHours * hourlyRate).toFixed(2));
        rateBasisText = (unitLabel + ' (Est. ' + eqHours + 'h eq @ $' + hourlyRate.toFixed(2) + '/hr' + (payTier ? (' | Tier: ' + payTier) : '') + ')');
        amountNeedsManualQuote = !wf['Hourly Rate'] && !flatCourtRate;
      }
      descriptionText = (unitLabel + ' — ' + siteLabel);
    }

    // Hydrate & bundle any staged out-of-pocket receipts from Airtable / `finance.js` and compute 13% HST consistently
    let stagedReceipts = [];
    if (finance && typeof finance.getStagedReimbursableReceiptsForWorker === 'function') {
      const resolvedReceipts = await finance.getStagedReimbursableReceiptsForWorker(
        cfg,
        freshWorker,
        workerName,
        normWorkerPhone
      );
      if (Array.isArray(resolvedReceipts)) {
        stagedReceipts = resolvedReceipts;
      }
    }

    const reimbTotal = Number(stagedReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
    const reimbDesc = stagedReceipts.length > 0
      ? ('Receipts (' + stagedReceipts.map(r => (r.vendorName + ' $' + Number(r.totalAmount || 0).toFixed(2))).join(', ') + ')')
      : '';

    const tax = (finance && typeof finance.computeSubcontractorTaxBreakdown === 'function')
      ? finance.computeSubcontractorTaxBreakdown(computedSubtotal, rawHst, reimbTotal)
      : { subtotal: computedSubtotal, reimbursement: reimbTotal, hstNumber: null, hasHst: false, hstAmount: 0, totalAmount: Number((computedSubtotal + reimbTotal).toFixed(2)) };

    const subId = 'PAY' + crypto.randomBytes(2).toString('hex').toUpperCase();

    const daPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Date': todayIso,
      'Status': 'Open',
      'Priority': 'High',
      'Notes': (
        '[PAYROLL PILL STAGED #' + subId + '] ' + workerName +
        ' | ' + descriptionText +
        ' | Basis: ' + rateBasisText +
        ' | Subtotal: $' + tax.subtotal.toFixed(2) +
        (tax.hasHst ? (' | HST (' + tax.hstNumber + '): $' + tax.hstAmount.toFixed(2)) : '') +
        (tax.reimbursement > 0 ? (' | Receipts: $' + tax.reimbursement.toFixed(2)) : '') +
        ' | Est. Total: $' + tax.totalAmount.toFixed(2) + ' CAD' +
        '\nRaw Message: "' + String(rawTranscript || '').slice(0, 220) + '"'
      )
    };
    if (matchedSite?.id) daPayload['Sites'] = [matchedSite.id];
    if (freshWorker?.id) daPayload['Worker'] = [freshWorker.id];

    const createdDa = await airtableWriteWithAutoDrop('Daily Assignments', daPayload);
    const assignmentRecordId = createdDa?.record?.id || null;

    pendingPayrollSubmissions.set(subId, {
      subId,
      assignmentRecordId,
      workerId: freshWorker?.id || null,
      workerRecord: freshWorker || null,
      workerName,
      vendorName,
      workerPhone: normWorkerPhone,
      workerLanguage,
      siteId: matchedSite?.id || null,
      siteLabel,
      submissionKind,
      hoursClaimed,
      installUnits,
      hourlyRate,
      flatCourtRate,
      payTier,
      subtotalCad: tax.subtotal,
      hstNumber: tax.hstNumber,
      hstAmount: tax.hstAmount,
      reimbursementCad: tax.reimbursement,
      reimbursementDescription: reimbDesc,
      bundledReceipts: stagedReceipts,
      totalAmountCad: tax.totalAmount,
      rateBasisText,
      descriptionText,
      rawTranscript: String(rawTranscript || '').slice(0, 300),
      status: 'PENDING',
      createdAtMs: Date.now()
    });

    // Confirm staging immediately to the field worker
    const workerTaxLine = tax.hasHst ? ('\n• *Ontario HST (13%):* $' + tax.hstAmount.toFixed(2) + ' CAD') : '';
    const workerReimbLine = tax.reimbursement > 0 ? ('\n• *Staged Receipts:* $' + tax.reimbursement.toFixed(2) + ' CAD') : '';
    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🧾 *TITAN OS | PAYROLL REQUEST SUBMITTED (`' + subId + '`)*\n' +
      '──────────────────────────────\n' +
      ('• *Operative:* ' + workerName + '\n') +
      ('• *Item:* ' + descriptionText + '\n') +
      ('• *Basis:* ' + rateBasisText + workerTaxLine + workerReimbLine + '\n') +
      ('• *Staged Total:* *$' + tax.totalAmount.toFixed(2) + ' CAD*\n') +
      '──────────────────────────────\n' +
      '✅ Routed to *Payroll* for approval. Once approved, your PDF Self-Billing Tax Voucher will arrive right here and your Interac e-Transfer will be queued.'
    );

    // Route interactive approval card strictly to holders of the `Payroll` role pill
    const hstCardLine = tax.hasHst
      ? ('\n🍁 *13% HST (' + tax.hstNumber + '):* $' + tax.hstAmount.toFixed(2) + ' CAD')
      : '\n🧾 *HST #:* Not Registered ($0.00 Tax)';
    const reimbCardLine = tax.reimbursement > 0
      ? ('\n🧾 *Bundled Receipts (100% Incl. HST):* $' + tax.reimbursement.toFixed(2) + ' CAD')
      : '';

    const payrollCard =
      '💳 *TITAN OS | PAYROLL PILL APPROVAL (`' + subId + '`)*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      ('👤 *Operative:* *' + workerName + '* (_' + vendorName + '_)' + (payTier ? (' [' + payTier + ']') : '') + '\n') +
      ('🏟️ *Court / Scope:* ' + siteLabel + '\n') +
      ('📋 *Submission:* ' + descriptionText + '\n') +
      ('🧮 *Rate Basis:* ' + rateBasisText + hstCardLine + reimbCardLine + '\n') +
      ('💵 *Total QBO Bill & Payout:* *$' + tax.totalAmount.toFixed(2) + ' CAD*\n') +
      ('🗣️ *Message:* "' + String(rawTranscript || '').slice(0, 200) + '"\n') +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      (amountNeedsManualQuote
        ? ('_Tap Approve for $' + tax.totalAmount.toFixed(2) + ' CAD, or reply `"Approve ' + subId + ' $AMOUNT"` to override the subtotal:_')
        : ('_Tap Approve to post QBO Bill, attach 1-page PDF voucher & send receipt (or reply `"Approve ' + subId + ' $AMOUNT"` to adjust):_'));

    const buttons = [
      { id: ('PAY_APPROVE_' + subId), title: 'Approve Voucher' },
      { id: ('PAY_SKIP_' + subId), title: 'Hold / Skip' }
    ];

    const notifiedPayroll = await notifyRolePillAdditive(
      cfg,
      liveWorkers,
      ['payroll'],
      payrollCard,
      [],
      {
        buttons,
        alertTitle: ('Payroll Approval (' + subId + ') — ' + workerName),
        alertDetails: (descriptionText + ' | $' + tax.totalAmount.toFixed(2) + ' CAD'),
        requestedBy: workerName
      }
    );

    if (notifiedPayroll.length === 0 && cfg?.meta?.targetVerifiedPhone) {
      await sendInternalOpsMessageWindowAware(cfg, cfg.meta.targetVerifiedPhone, {
        text: payrollCard,
        buttons,
        alertTitle: ('Payroll Approval (' + subId + ') — ' + workerName),
        alertDetails: (descriptionText + ' | $' + tax.totalAmount.toFixed(2) + ' CAD'),
        requestedBy: workerName
      });
    }

    return { subId, subtotalCad: tax.subtotal, totalAmountCad: tax.totalAmount };
  } catch (err) {
    console.error('[stagePayrollPillApprovalSubmission Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      ('⚠️ Failed to stage payroll submission: ' + err.message)
    );
    return null;
  }
}
// === END OF CHUNK 10 OF 14 ===
// === START OF CHUNK 11 OF 14 ===
/**
 * Executes Payroll-pill approval with Reboot-Proof Airtable Recovery, Live HST Refresh,
 * Reboot-Proof Receipt Bundling & Daily Assignments Closeout, `finance.createQboVendorBill`,
 * 1-Page Native PDF Tax Voucher (`finance.buildSubcontractorVoucherPdfBuffer`),
 * QBO PDF & Receipt Photo Attachment (`finance.attachFileToQboEntity`), and WhatsApp PDF Delivery.
 */
async function executePayrollPillDecision(config, {
  subId,
  approved = true,
  overrideAmountCad = null,
  approverIdentity = null,
  approverDispatchTarget = ''
}) {
  const cfg = config || CONFIG;
  try {
    pruneExpiredPayrollSubmissions();

    const cleanSubId = String(subId || '').trim().toUpperCase();
    let entry = pendingPayrollSubmissions.get(cleanSubId);

    if (!entry) {
      entry = await recoverPayrollSubmissionFromAirtable(cleanSubId);
    }

    if (!entry) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        approverDispatchTarget,
        ('⚠️ Payroll submission `' + cleanSubId + '` was not found in active RAM or open `Daily Assignments` (it may already be completed or cancelled).')
      );
      return true;
    }

    if (entry.status === 'APPROVED' && approved) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        approverDispatchTarget,
        ('ℹ️ Payroll submission `' + cleanSubId + '` for *' + entry.workerName + '* was already approved (`' + (entry.voucherNumber || 'Issued') + '`).')
      );
      return true;
    }

    const nowIso = new Date().toISOString();
    const issueDate = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    if (!approved) {
      entry.status = 'HELD';
      pendingPayrollSubmissions.delete(cleanSubId);
      if (entry.assignmentRecordId) {
        await airtableWriteWithAutoDrop('Daily Assignments', {
          'Status': 'Cancelled',
          'Notes': ('[' + nowIso + '] Held / Skipped by Payroll (' + (approverIdentity?.name || 'Payroll') + ').\n' + (entry.descriptionText || ''))
        }, entry.assignmentRecordId).catch(() => {});
        getCachedOpenAssignments(true).catch(() => {});
      }
      await whatsapp.sendWhatsAppMessage(
        cfg,
        approverDispatchTarget,
        ('⏸️ *Payroll Submission Held (`' + cleanSubId + '`)*\nMarked *' + entry.workerName + '*\'s request (*' + entry.descriptionText + '*) as Held/Skipped — no QBO Bill or PDF voucher was issued.')
      );
      return true;
    }

    await whatsapp.sendWhatsAppMessage(
      cfg,
      approverDispatchTarget,
      ('⏳ Posting QBO Supplier Bill & generating 1-page PDF Tax Voucher for *' + entry.workerName + '* (`' + cleanSubId + '`)...')
    );

    // 1. Live Airtable Worker Refresh (Zero stale HST misses)
    const liveWorkers = (finance && typeof finance.fetchLiveWorkersPool === 'function')
      ? await finance.fetchLiveWorkersPool(cfg, memoryCache.workers || [])
      : await getCachedWorkers(true);

    const freshWorker = (finance && typeof finance.resolveFreshWorkerRecord === 'function')
      ? (finance.resolveFreshWorkerRecord(liveWorkers, entry.workerRecord, entry.workerId, entry.workerName, entry.vendorName, entry.workerPhone) || entry.workerRecord)
      : entry.workerRecord;

    const wf = freshWorker?.fields || {};
    const resolvedVendorName = String(wf['QBO Vendor Name'] || entry.vendorName || entry.workerName).trim();
    const resolvedWorkerPhone = String(wf['WhatsApp Number'] || entry.workerPhone || '').replace(/\D/g, '');
    const normWorkerPhone = resolvedWorkerPhone.length === 10 ? ('1' + resolvedWorkerPhone) : resolvedWorkerPhone;
    const rawHst = wf['HST Number'] || entry.hstNumber || null;

    const baseSubtotal = (overrideAmountCad !== null && Number.isFinite(Number(overrideAmountCad)) && Number(overrideAmountCad) > 0)
      ? Number(Number(overrideAmountCad).toFixed(2))
      : Number(entry.subtotalCad || 0);

    const finalBasisText = (overrideAmountCad !== null && Number.isFinite(Number(overrideAmountCad)))
      ? (entry.rateBasisText + ' -> Payroll Override: $' + baseSubtotal.toFixed(2))
      : entry.rateBasisText;

    let activeReceipts = [];
    if (finance && typeof finance.getStagedReimbursableReceiptsForWorker === 'function') {
      const resolvedActive = await finance.getStagedReimbursableReceiptsForWorker(
        cfg,
        freshWorker,
        entry.workerName,
        normWorkerPhone
      );
      if (Array.isArray(resolvedActive)) {
        activeReceipts = resolvedActive;
      }
    } else if (Array.isArray(entry.bundledReceipts)) {
      activeReceipts = entry.bundledReceipts;
    }

    const finalReimb = Number(activeReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
    const finalReimbDesc = activeReceipts.length > 0
      ? ('Receipts (' + activeReceipts.map(r => (r.vendorName + ' $' + Number(r.totalAmount || 0).toFixed(2))).join(', ') + ')')
      : (entry.reimbursementDescription || '');

    const tax = (finance && typeof finance.computeSubcontractorTaxBreakdown === 'function')
      ? finance.computeSubcontractorTaxBreakdown(baseSubtotal, rawHst, finalReimb)
      : { subtotal: baseSubtotal, reimbursement: finalReimb, hstNumber: null, hasHst: false, hstAmount: 0, totalAmount: Number((baseSubtotal + finalReimb).toFixed(2)) };

    const mmdd = issueDate.slice(5).replace('-', '');
    const siteSlug = String(entry.siteLabel || 'COURT').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase() || 'COURT';
    const nameSlug = String(entry.workerName || 'OP').replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'OP';
    const targetDocNumber = (siteSlug + '-' + nameSlug + '-' + mmdd).slice(0, 21);

    // 2. Post Supplier Bill to QuickBooks Online AP via `finance.createQboVendorBill`
    let qboBillId = null;
    let qboDocNumber = targetDocNumber;
    let qboAccountName = '';
    let qboPostedTotal = tax.totalAmount;

    try {
      if (finance && typeof finance.createQboVendorBill === 'function') {
        const billRes = await finance.createQboVendorBill(cfg, {
          vendorName: resolvedVendorName,
          workerPhone: normWorkerPhone,
          amount: tax.totalAmount,
          subtotal: tax.subtotal,
          reimbursement: tax.reimbursement,
          reimbursementDescription: finalReimbDesc,
          hstNumber: tax.hstNumber,
          hstAmount: tax.hstAmount,
          description: entry.descriptionText,
          memo: ('Titan OS Approved Payroll (' + cleanSubId + ' — ' + entry.siteLabel + ') — ' + entry.workerName),
          txnDate: issueDate,
          docNumber: targetDocNumber
        });
        if (billRes && billRes.ok) {
          qboBillId = String(billRes.billId || '');
          qboDocNumber = String(billRes.docNumber || targetDocNumber);
          qboAccountName = String(billRes.accountName || '');
          qboPostedTotal = Number(billRes.amount || tax.totalAmount);
        } else {
          console.warn('[Payroll QBO Bill Warning]:', billRes?.error || 'Unknown QBO error');
        }
      }
    } catch (qboErr) {
      console.warn('[Payroll QBO Bill Sync Fallback]:', qboErr.message);
    }

    // Close out settled receipts in RAM & Airtable Daily Assignments and attach receipt images to QBO Bill
    if (activeReceipts.length > 0 && (qboBillId || qboPostedTotal > 0)) {
      for (const r of activeReceipts) {
        r.settledInBillId = qboBillId || qboDocNumber;
        r.status = 'SETTLED';
        if (r.dailyAssignmentRecordId) {
          await airtableWriteWithAutoDrop('Daily Assignments', {
            'Status': 'Complete',
            'Notes': (
              '[RECEIPT REIMBURSED ON BILL #' + qboDocNumber + '] ' +
              (r.submitterName || entry.workerName) + ': $' + Number(r.totalAmount || 0).toFixed(2) + ' ' +
              (r.currencyCode || 'CAD') + ' (100% incl. HST) at ' + (r.vendorName || 'Merchant') +
              (qboBillId ? (' — QBO Bill ID #' + qboBillId + '.') : '.')
            )
          }, r.dailyAssignmentRecordId).catch(() => {});
        }

        if (qboBillId && finance && typeof finance.attachFileToQboEntity === 'function') {
          try {
            let buffersToAttach = Array.isArray(r.mediaBuffers) ? r.mediaBuffers.filter(m => m?.buffer) : [];
            if (buffersToAttach.length === 0 && r.signedReceiptUrl) {
              const imgRes = await fetchWithExponentialBackoff(r.signedReceiptUrl, {}, 1, 15000).catch(() => null);
              if (imgRes && imgRes.ok) {
                const rawMime = String(imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
                const arrBuf = await imgRes.arrayBuffer();
                const buf = Buffer.from(arrBuf);
                if (buf && buf.length > 256) {
                  buffersToAttach = [{ buffer: buf, mimeType: rawMime.includes('png') ? 'image/png' : 'image/jpeg' }];
                }
              }
            }
            for (let idx = 0; idx < buffersToAttach.length; idx++) {
              const m = buffersToAttach[idx];
              const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
              await finance.attachFileToQboEntity(
                cfg,
                'Bill',
                qboBillId,
                m.buffer,
                'ReimbReceipt_' + (r.expenseRef || 'RCPT') + '_' + (idx + 1) + '.' + ext,
                m.mimeType || 'image/jpeg',
                r.signedReceiptUrl || null
              );
            }
          } catch (rcptAttachErr) {
            console.warn('[Payroll Receipt QBO Attach Warning]:', rcptAttachErr.message);
          }
        }
      }
    }

    // 3. Build 1-Page Native PDF Tax Voucher via `finance.buildSubcontractorVoucherPdfBuffer`
    let pdfBuffer = null;
    let signedPdfUrl = null;
    let qboPdfAttached = false;
    let workerPdfDelivered = false;
    let approverPdfDelivered = false;

    const safeVendorSlug = resolvedVendorName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'Contractor';
    const safeDocSlug = String(qboDocNumber).replace(/[^A-Za-z0-9_-]+/g, '');
    const pdfFileName = 'Invoice_' + safeVendorSlug + '_' + safeDocSlug + '.pdf';

    try {
      if (finance && typeof finance.buildSubcontractorVoucherPdfBuffer === 'function') {
        pdfBuffer = finance.buildSubcontractorVoucherPdfBuffer({
          docNumber: qboDocNumber,
          billId: qboBillId || cleanSubId,
          issueDate,
          vendorName: resolvedVendorName,
          workerName: entry.workerName,
          workerPhone: normWorkerPhone,
          hstNumber: tax.hstNumber,
          siteOrContext: entry.siteLabel,
          description: entry.descriptionText,
          rateBasis: finalBasisText,
          subtotalCad: tax.subtotal,
          hstAmountCad: tax.hstAmount,
          reimbursementCad: tax.reimbursement,
          reimbursementSummary: finalReimbDesc,
          isAmended: false,
          amountCad: qboPostedTotal
        });
      }

      if (pdfBuffer) {
        signedPdfUrl = await archivePayrollPdfToSupabase(cfg, pdfBuffer, pdfFileName);
        if (qboBillId && finance && typeof finance.attachFileToQboEntity === 'function') {
          qboPdfAttached = await finance.attachFileToQboEntity(
            cfg,
            'Bill',
            qboBillId,
            pdfBuffer,
            pdfFileName,
            'application/pdf',
            signedPdfUrl
          );
        }
      }
    } catch (pdfErr) {
      console.warn('[Payroll PDF Voucher Pipeline Warning]:', pdfErr.message);
    }

    const voucher = buildSubcontractorSelfBillingVoucher({
      submissionId: cleanSubId,
      workerRecord: freshWorker,
      workerName: entry.workerName,
      vendorName: resolvedVendorName,
      workerPhone: normWorkerPhone,
      periodEndIso: issueDate,
      descriptionText: entry.descriptionText,
      rateBasisText: finalBasisText,
      subtotalCad: tax.subtotal,
      hstCad: tax.hstAmount,
      reimbursementCad: tax.reimbursement,
      gstHstRegistration: tax.hstNumber || '',
      qboBillId,
      qboDocNumber,
      siteLabel: entry.siteLabel
    });

    entry.status = 'APPROVED';
    entry.voucherNumber = voucher.voucherNumber;

    if (entry.assignmentRecordId) {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Status': 'Complete',
        'End Time': nowIso,
        'Notes': (
          '[PAYROLL APPROVED — VOUCHER ' + voucher.voucherNumber + '] Approved by ' + (approverIdentity?.name || 'Payroll') +
          ' | Total Approved: $' + qboPostedTotal.toFixed(2) + ' CAD' +
          (qboBillId ? (' | QBO Bill #' + qboDocNumber + ' (ID ' + qboBillId + ')') : '') +
          (qboPdfAttached ? ' | PDF Attached to QBO' : '') +
          (signedPdfUrl ? ('\nPDF: ' + signedPdfUrl) : '') +
          '\n' + entry.descriptionText + ' (' + finalBasisText + ')'
        )
      }, entry.assignmentRecordId).catch(() => {});
      getCachedOpenAssignments(true).catch(() => {});
    }

    // 4. Send 1-Page PDF Voucher directly to the Contractor (or fallback to cold template + text)
    if (normWorkerPhone) {
      const workerCaption =
        '🧾 *SUBCONTRACTOR INVOICE / TAX VOUCHER (PDF)*\n' +
        '──────────────────────────────\n' +
        '📄 *Voucher #:* ' + voucher.voucherNumber + '\n' +
        '👤 *Contractor:* ' + resolvedVendorName + '\n' +
        '🛠️ *Scope:* ' + entry.descriptionText + '\n' +
        (tax.hasHst ? ('🍁 *Ontario HST (13%):* $' + tax.hstAmount.toFixed(2) + ' CAD\n') : '') +
        (tax.reimbursement > 0 ? ('🧾 *Receipts (100% Incl. HST):* $' + tax.reimbursement.toFixed(2) + ' CAD\n') : '') +
        '💰 *Total Approved:* *$' + qboPostedTotal.toFixed(2) + ' CAD*\n' +
        '──────────────────────────────\n' +
        '_Download and save this PDF for your independent contractor tax records. Your Interac e-Transfer is queued._';

      if (pdfBuffer) {
        const wPdfRes = await sendPdfDocumentToWhatsAppDirect(
          cfg,
          normWorkerPhone,
          pdfBuffer,
          pdfFileName,
          workerCaption,
          signedPdfUrl
        );
        workerPdfDelivered = Boolean(wPdfRes && wPdfRes.ok);
      }

      if (!workerPdfDelivered) {
        await sendInternalOpsMessageWindowAware(cfg, normWorkerPhone, {
          text: (
            '✅ *PAYROLL APPROVED — SELF-BILLING VOUCHER*\n' +
            '━━━━━━━━━━━━━━━━━━━━\n' +
            voucher.voucherCard +
            (signedPdfUrl ? ('\n\n📥 *Download PDF Voucher:*\n' + signedPdfUrl) : '')
          ),
          alertTitle: ('Payroll Approved — ' + voucher.voucherNumber),
          alertDetails: ('Approved Total: $' + qboPostedTotal.toFixed(2) + ' CAD (' + finalBasisText + ') — Interac e-Transfer queued.'),
          requestedBy: 'Bounce Padel Payroll'
        });
      }
    }

    // 5. Send 1-Page PDF Copy + Bank Interac e-Transfer Summary to Payroll Approver
    const approverSummary =
      '✅ *TITAN OS | PAYROLL APPROVED & QBO SYNCED*\n' +
      '──────────────────────────────\n' +
      '👤 *Contractor:* ' + resolvedVendorName + ' (' + entry.workerName + ')\n' +
      '📄 *Voucher / QBO Bill:* #' + voucher.voucherNumber + (qboBillId ? (' (ID #' + qboBillId + (qboAccountName ? (' → _' + qboAccountName + '_') : '') + ')') : ' _(QBO sync skipped)_') + '\n' +
      '🛠️ *Scope:* ' + entry.descriptionText + '\n' +
      '💵 *Services Subtotal:* $' + tax.subtotal.toFixed(2) + ' CAD\n' +
      (tax.hasHst ? ('🍁 *Ontario HST (13% | ' + tax.hstNumber + '):* $' + tax.hstAmount.toFixed(2) + ' CAD\n') : '🧾 *Contractor HST:* $0.00 (Exempt)\n') +
      (tax.reimbursement > 0 ? ('🧾 *Receipts (100% Incl. HST):* $' + tax.reimbursement.toFixed(2) + ' CAD\n') : '') +
      '💰 *TOTAL APPROVED:* *$' + qboPostedTotal.toFixed(2) + ' CAD*\n' +
      '──────────────────────────────\n' +
      '📎 *PDF Attached to QBO:* ' + (qboPdfAttached ? 'Yes' : 'No') + '\n' +
      '📲 *Crew PDF Delivered:* ' + (workerPdfDelivered ? 'Yes (WhatsApp PDF)' : 'Fallback Sent / Forward Copy Here') + '\n\n' +
      '🏦 *READY FOR BANK INTERAC E-TRANSFER:*\nSend *$' + qboPostedTotal.toFixed(2) + ' CAD* to *' + entry.workerName + '* (' + voucher.contractorPhone + ').';

    if (pdfBuffer) {
      const aPdfRes = await sendPdfDocumentToWhatsAppDirect(
        cfg,
        approverDispatchTarget,
        pdfBuffer,
        pdfFileName,
        approverSummary,
        signedPdfUrl
      );
      approverPdfDelivered = Boolean(aPdfRes && aPdfRes.ok);
    }

    if (!approverPdfDelivered) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        approverDispatchTarget,
        approverSummary + (signedPdfUrl ? ('\n\n📥 *PDF Voucher:* ' + signedPdfUrl) : '')
      );
    }

    return true;
  } catch (err) {
    console.error('[executePayrollPillDecision Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(
      cfg,
      approverDispatchTarget,
      ('⚠️ Error processing payroll decision: ' + err.message)
    );
    return false;
  }
}

function detectPayrollApprovalCommand(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;

  const explicitIdMatch = s.match(/^(?:approve|confirm|pay|release|hold|skip|reject)\s+(?:payroll\s+|voucher\s+)?(PAY[A-F0-9]{4})(?:\s+(?:at\s+|for\s+)?\$?\s*(\d{2,5}(?:\.\d{1,2})?))?/i);
  if (explicitIdMatch) {
    const isHold = /^(?:hold|skip|reject)\b/i.test(s);
    const overrideAmt = explicitIdMatch[2] ? parseFloat(explicitIdMatch[2]) : null;
    return {
      subId: explicitIdMatch[1].toUpperCase(),
      approved: !isHold,
      overrideAmountCad: Number.isFinite(overrideAmt) ? overrideAmt : null
    };
  }

  const byNameMatch = s.match(/^(?:approve|pay)\s+([A-Za-z][A-Za-z'-]{2,20})(?:'s\s+(?:draw|hours|payroll))?(?:\s+(?:for\s+|at\s+)?\$?\s*(\d{2,5}(?:\.\d{1,2})?))?$/i);
  if (byNameMatch) {
    const firstHint = byNameMatch[1].toLowerCase();
    const overrideAmt = byNameMatch[2] ? parseFloat(byNameMatch[2]) : null;
    const candidates = Array.from(pendingPayrollSubmissions.values())
      .filter(p => p.status === 'PENDING' && String(p.workerName || '').toLowerCase().includes(firstHint))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    if (candidates.length > 0) {
      return {
        subId: candidates[0].subId,
        approved: true,
        overrideAmountCad: Number.isFinite(overrideAmt) ? overrideAmt : null
      };
    }
  }

  return null;
}

async function handleWeeklyHoursSubmission(config, worker, callerIdentity, hoursNum, rawTranscript, dispatchTarget, dM, dB) {
  try {
    const allSites = await getCachedSites(false);
    const lookupMaps = buildRecordLookupMaps(allSites, memoryCache.workers || [], memoryCache.contacts || []);
    const speakerPhone = whatsapp.normalizeE164Phone
      ? whatsapp.normalizeE164Phone(callerIdentity?.phone || dispatchTarget)
      : String(dispatchTarget || '').replace(/\D/g, '');
    const boundId = whatsapp.getUserBoundSiteId ? whatsapp.getUserBoundSiteId(speakerPhone) : null;
    const boundSite = boundId ? allSites.find(s => s.id === boundId) : null;
    const matchedSite = findMatchingSite(allSites, rawTranscript, boundSite, lookupMaps, { speakerPhone });

    return await stagePayrollPillApprovalSubmission(config, {
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      submissionKind: 'HOURS',
      hoursClaimed: hoursNum,
      matchedSite,
      rawTranscript
    });
  } catch (err) {
    console.error('[Weekly Hours Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to stage weekly hours: ' + (err.message)));
  }
}

async function handleEarlyCourtPayoutRequest(config, worker, callerIdentity, reqObj, allSites, lookupMaps, dispatchTarget, dM, dB) {
  try {
    const speakerPhone = whatsapp.normalizeE164Phone
      ? whatsapp.normalizeE164Phone(callerIdentity?.phone || dispatchTarget)
      : String(dispatchTarget || '').replace(/\D/g, '');
    const boundId = whatsapp.getUserBoundSiteId ? whatsapp.getUserBoundSiteId(speakerPhone) : null;
    const boundSite = boundId ? (allSites || []).find(s => s.id === boundId) : null;
    const matchedSite = findMatchingSite(allSites, reqObj?.rawText || '', boundSite, lookupMaps, { speakerPhone });

    return await stagePayrollPillApprovalSubmission(config, {
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      submissionKind: 'COURT_INSTALL',
      installUnits: reqObj?.installUnits || reqObj?.fraction || 0.5,
      matchedSite,
      rawTranscript: reqObj?.rawText || ''
    });
  } catch (err) {
    console.error('[Early Court Payout Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to stage draw request: ' + (err.message)));
  }
}

CONFIG.buildSubcontractorSelfBillingVoucher = buildSubcontractorSelfBillingVoucher;
CONFIG.stagePayrollPillApprovalSubmission = stagePayrollPillApprovalSubmission;
CONFIG.executePayrollPillDecision = executePayrollPillDecision;
CONFIG.detectPayrollApprovalCommand = detectPayrollApprovalCommand;

// ====================================================================
// 4A-CONT. FIELD BLOCKERS, RETURNABLES, MAINT TICKETS & @MENTIONS
// ====================================================================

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
      ? findMatchingSite(allSites, explicitHint, boundSite, lookupMaps, { speakerPhone })
      : findMatchingSite(allSites, rawText, boundSite, lookupMaps, { speakerPhone });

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
      ? findMatchingSite(allSites, explicitHint, boundSite, lookupMaps, { speakerPhone })
      : findMatchingSite(allSites, rawText, boundSite, lookupMaps, { speakerPhone });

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
      return first === handleLower || compact === handleLower || full.startsWith(handleLower) || normalizePhoneticToken(first) === normalizePhoneticToken(handleLower);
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
      st => !isExecutiveOrOperationalSite(st) && !isArchivedOrLostSite(st) && Boolean(String(st.fields?.['Site Name'] || '').trim())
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
      'Workflow Mode', 'Site Mode', 'Site Status',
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
      'Deposit Status',
      'Foundation Type',
      'Half-Load Zone',
      'Maintenance Subscribers',
      'A-Frames On Site',
      'Steel Crates On Site',
      'A-Frames Retrieved',
      'Manufacturer',
      'Model Type',
      'Steel Color',
      'Turf Color',
      'Turf Supplier',
      'Year Installed',
      'Court Classification',
      'Maintenance Condition',
      'Notes'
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

    const knownDropdownOptions = collectKnownSiteDropdownOptions(allSites);

    const preExtracted = (triage?.structured_payload && Object.keys(triage.structured_payload).length > 0 && !triage.structured_payload.item)
      ? { ...triage.structured_payload }
      : null;

    let parsed = preExtracted;
    if (!parsed) {
      const extractPrompt = (
        'Extract key-value pairs for Airtable Sites table update:\n"' + (txt) + '"\n' +
        'Known Columns: ' + (JSON.stringify(Array.from(knownColumns))) + '\n' +
        'Existing Dropdown Options (MUST match one of these exact strings whenever updating a dropdown column):\n' +
        JSON.stringify(knownDropdownOptions, null, 2) + '\n' +
        'Rules:\n' +
        '1. NEVER extract "Site Name" or rename a court.\n' +
        '2. For "Lights", use ONLY "Perimeter Lighting", "Yes", or "No".\n' +
        '3. For any column listed in Existing Dropdown Options, pick the closest matching existing option verbatim (exact casing).\n' +
        '4. If the user asks to change an install date/year using only a 4-digit year (e.g., "2024 to 2025"), map it to "Year Installed" (NOT "Install Started" or "Install Completed").\n' +
        '5. For Checkboxes, output boolean true/false.\n' +
        '6. Return JSON strictly matching Known Columns.'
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

    // Rescue bare 4-digit year mistakenly placed in Install Started / Install Completed -> Year Installed
    for (const dateCol of ['Install Completed', 'Install Started']) {
      if (normalized[dateCol] !== undefined && normalized[dateCol] !== null) {
        const rawDateStr = String(normalized[dateCol]).trim();
        if (/^(20\d{2})$/.test(rawDateStr)) {
          normalized['Year Installed'] = rawDateStr;
          delete normalized[dateCol];
        }
      }
    }

    // Restore exact Airtable dropdown casing so Title-Case normalization never breaks Single Select options (e.g. "BPC")
    for (const [col, allowedList] of Object.entries(knownDropdownOptions)) {
      if (normalized[col] !== undefined && normalized[col] !== null && Array.isArray(allowedList) && allowedList.length > 0) {
        const rawCandidate = parsed[col] !== undefined ? parsed[col] : normalized[col];
        normalized[col] = matchExistingOptionCaseInsensitive(rawCandidate, allowedList);
      }
    }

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

    if (normalized['Year Installed'] !== undefined && normalized['Year Installed'] !== null) {
      const yrMatch = String(normalized['Year Installed']).match(/\b(20\d{2})\b/);
      if (yrMatch) {
        const yrNum = parseInt(yrMatch[1], 10);
        const colType = sitesFieldTypes['Year Installed'];
        normalized['Year Installed'] = (colType === 'singleLineText' || colType === 'multilineText' || colType === 'singleSelect')
          ? String(yrNum)
          : yrNum;
      }
    }

    const englishTxt = await translateTextToEnglish(txt);
    const payload = {
      'Last Note': ('[' + (sourceTag) + '] ' + (callerIdentity.name) + ': "' + (englishTxt) + '"'),
      'Last Intent': 'DYNAMIC_SITE_UPDATE'
    };

    const attemptedKeys = [];
    for (const [key, value] of Object.entries(normalized)) {
      if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) continue;
      if (
        !protectedColumns.includes(key) &&
        !/^(Summary|Headline|Title)\s*\(/i.test(key) &&
        !isComputedAirtableFieldType(sitesFieldTypes[key])
      ) {
        payload[key] = value;
        attemptedKeys.push(key);
      }
    }

    const writeResult = await airtableWriteWithAutoDrop('Sites', payload, activeTargetSite.id);
    await getCachedSites(true);
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('sites_updated');

    if (writeResult && writeResult.success) {
      const writtenKeys = Object.keys(writeResult.writtenFields).filter(k => k !== 'Last Note' && k !== 'Last Intent');
      const droppedKeys = attemptedKeys.filter(k => !writtenKeys.includes(k));

      if (writtenKeys.length > 0) {
        const writtenSummary = writtenKeys.map(k => ('' + (k) + ': *' + (writeResult.writtenFields[k]) + '*')).join('\n• ');
        const droppedNote = droppedKeys.length > 0
          ? ('\n\n_Skipped non-matching option(s): ' + droppedKeys.map(k => (k + '="' + payload[k] + '"')).join(', ') + '_')
          : '';
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          ('✅ Logged to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger.\n\n*Successfully Updated:*\n• ' + (writtenSummary) + droppedNote)
        );
      }

      const droppedDetail = droppedKeys.length > 0
        ? ('\n*Rejected by Airtable:* ' + droppedKeys.map(k => (k + ' = "' + payload[k] + '"')).join(', '))
        : '';
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('⚠️ Logged note to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger (Airtable auto-dropped non-matching select options).' + droppedDetail)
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
        'Listen to the ENTIRE audio clip (if attached) AND inspect the transcript/text carefully—do not miss details spoken after pauses (such as Year Installed, Lights, Turf Supplier, Deposit Status, Foundation Type, or Address).\n' +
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
// === END OF CHUNK 11 OF 14 ===
// === START OF CHUNK 12 OF 14 ===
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

  // 1. Supervisor / Sales Broadcast Ticket Claim, Unclaim/Give-Back & Complete
  if (
    interactiveButtonId.startsWith('CLAIM_ASSIGN_') ||
    interactiveButtonId.startsWith('UNCLAIM_ASSIGN_') ||
    interactiveButtonId.startsWith('DONE_ASSIGN_')
  ) {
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

  // 2. Payroll-Pill Subcontractor Self-Billing Voucher Approval / Hold
  if (interactiveButtonId.startsWith('PAY_APPROVE_') || interactiveButtonId.startsWith('PAY_SKIP_')) {
    if (!hasPayrollAccess) {
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        '🔒 Access Denied. Approving worker hours, court installation draws, and Self-Billing Vouchers requires the *Payroll* role pill.'
      );
      return true;
    }
    const isApproved = interactiveButtonId.startsWith('PAY_APPROVE_');
    const subId = interactiveButtonId.replace(/^(?:PAY_APPROVE_|PAY_SKIP_)/, '').trim();
    await executePayrollPillDecision(CONFIG, {
      subId,
      approved: isApproved,
      overrideAmountCad: null,
      approverIdentity: callerIdentity,
      approverDispatchTarget: dispatchTarget
    });
    return true;
  }

  // 3. Receipt Reimbursement Triage (Payroll Pill)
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

  // 4. QBO Batch Supplier Bills Post / Skip (Payroll Pill — Weekly Hours & Native PDF Vouchers)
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

  // 5. Rent Confirmation Hook (Payroll Pill)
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

  // 6. Direct Two-Way Client Joy Cannon Reply Session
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

  // 7. Outbound Email Drafting Copilot (For Inbox Screenshot Sales Leads)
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

  // 8. 3-Button Peer-Locked Field & Shop Logistics Swarm (Claim / Unclaim-Give-Back / Complete)
  if (
    interactiveButtonId.startsWith('CLAIM_LOG_') ||
    interactiveButtonId.startsWith('UNCLAIM_LOG_') ||
    interactiveButtonId.startsWith('DONE_LOG_')
  ) {
    const ticketId = interactiveButtonId.replace(/^(?:CLAIM_LOG_|UNCLAIM_LOG_|DONE_LOG_)/, '').trim();
    const isDone = interactiveButtonId.startsWith('DONE_LOG_');
    const isUnclaim = interactiveButtonId.startsWith('UNCLAIM_LOG_');
    const btnTitle = message?.interactive?.button_reply?.title || message?.interactive?.list_reply?.title || (isUnclaim ? 'Unclaim / Give Back' : (isDone ? 'Mark Complete' : 'Claim Ticket'));
    const nowIso = new Date().toISOString();

    try {
      const swarmEntry = activeLogisticsSwarms.get(ticketId) || null;

      if (!isDone && !isUnclaim && swarmEntry?.claimedByPhone && swarmEntry.claimedByPhone !== speakerPhone) {
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('🔒 *Already Claimed*\n*' + (swarmEntry.claimedByName) + '* currently holds this dispatch for *' + (swarmEntry.targetSiteName) + '* ("' + (swarmEntry.requestedItem) + '").\n_If plans changed, ask them to tap Unclaim / Give Back or say "hand off to [Name]"._')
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

      if (isUnclaim) {
        const releaseStamp = ('[' + (nowIso) + '] ' + (callerIdentity.name) + ' released / gave back ticket (' + (btnTitle) + ').');
        const updatedNotes = existingNotes ? ('' + (existingNotes) + '\n' + (releaseStamp)) : releaseStamp;

        await airtableWriteWithAutoDrop('Daily Assignments', {
          'Status': 'Open',
          'Worker': [],
          'Notes': updatedNotes
        }, ticketId);
        getCachedOpenAssignments(true).catch(() => {});

        if (swarmEntry) {
          swarmEntry.claimedByName = null;
          swarmEntry.claimedByPhone = null;
        }

        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('🔓 *Dispatch Released*\nReturned *' + (requestedItemSummary) + '* (*' + (targetSiteName) + '*) back to the open team dispatch pool.')
        );

        if (requesterPhone && requesterPhone !== dispatchTarget && requesterPhone !== speakerPhone) {
          await whatsapp.sendWhatsAppMessage(
            CONFIG,
            requesterPhone,
            ('🔓 *Dispatch Update:*\n*' + (callerIdentity.name) + '* released the claim on *' + (requestedItemSummary) + '* (*' + (targetSiteName) + '*) so another runner can grab it.')
          ).catch(() => {});
        }

        if (swarmEntry && Array.isArray(swarmEntry.targetPhones)) {
          const reopenButtons = [
            { id: ('CLAIM_LOG_' + ticketId), title: 'Claim Ticket' },
            { id: ('UNCLAIM_LOG_' + ticketId), title: 'Unclaim / Give Back' },
            { id: ('DONE_LOG_' + ticketId), title: 'Mark Complete' }
          ];
          const reopenCard =
            '🔓 *DISPATCH RE-OPENED BY ' + (callerIdentity.name.toUpperCase()) + '*\n' +
            '📍 *Site:* ' + (targetSiteName) + '\n' +
            '📦 *Items:* "' + (requestedItemSummary) + '"\n' +
            '_Available to claim now:_';

          for (const peerPhone of swarmEntry.targetPhones) {
            if (peerPhone === speakerPhone || peerPhone === dispatchTarget) continue;
            await sendInternalOpsMessageWindowAware(CONFIG, peerPhone, {
              text: reopenCard,
              buttons: reopenButtons,
              alertTitle: ('Dispatch Re-Opened — ' + targetSiteName),
              alertDetails: requestedItemSummary,
              requestedBy: callerIdentity.name
            }).catch(() => {});
          }
        }
        return true;
      }

      const statusUpdate = isDone ? 'Complete' : 'In Progress';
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
      getCachedOpenAssignments(true).catch(() => {});

      if (swarmEntry) {
        if (!isDone) {
          swarmEntry.claimedByName = callerIdentity.name;
          swarmEntry.claimedByPhone = speakerPhone;
        } else {
          swarmEntry.completedByName = callerIdentity.name;
          activeLogisticsSwarms.delete(ticketId);
        }
      }

      if (isDone) {
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('✅ *Dispatch Completed*\nTicket for *' + (targetSiteName) + '* sealed as Complete by ' + (callerIdentity.name) + '. Great job.')
        );
      } else {
        const ownerButtons = [
          { id: ('UNCLAIM_LOG_' + ticketId), title: 'Unclaim / Give Back' },
          { id: ('DONE_LOG_' + ticketId), title: 'Mark Complete' }
        ];
        await sendInternalOpsMessageWindowAware(CONFIG, dispatchTarget, {
          text: ('✅ *Dispatch Claimed*\n' + (callerIdentity.name) + ' is now assigned to *' + (requestedItemSummary) + '* for *' + (targetSiteName) + '*. Drive safe.' + (directionsStr) + '\n\n_Plans shift? Tap Unclaim / Give Back or say "hand off to [Name]"._'),
          buttons: ownerButtons,
          alertTitle: ('Claimed — ' + targetSiteName),
          alertDetails: requestedItemSummary,
          requestedBy: callerIdentity.name
        });
      }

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

  // 9. Legacy Single-Claim Dispatch Fallback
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

  // 10. Multi-Court Interactive Button / List Drawer Site Binding
  if (interactiveButtonId.startsWith('BIND_SITE_')) {
    pendingCourtSelections.delete(speakerPhone);
    const selectedSiteId = interactiveButtonId.replace('BIND_SITE_', '');
    const selectedSite = allSites.find(s => s.id === selectedSiteId);
    if (selectedSite) {
      await completeSiteBindingFlow(selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone);
    }
    return true;
  }

  // 11. Customer QuickBooks Online AR Operations (Executive Leadership / Finance / Sales)
  if (interactiveButtonId.startsWith('QBO_EMAIL_EST_')) {
    if (!hasFinanceAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Customer invoicing and QuickBooks AR operations require Executive Leadership, Finance, or Sales roles.');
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
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Customer invoicing and QuickBooks AR operations require Executive Leadership, Finance, or Sales roles.');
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
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Customer invoicing and QuickBooks AR operations require Executive Leadership, Finance, or Sales roles.');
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

      const successCard =
        '🧾 *TITAN OS | PROGRESS DRAW INVOICE ISSUED*\n' +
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
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Customer invoicing and QuickBooks AR operations require Executive Leadership, Finance, or Sales roles.');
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
    if (isExecutiveOrOperationalSite(s) || isArchivedOrLostSite(s) || !String(s.fields?.['Site Name'] || '').trim()) continue;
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

    const promptMsg =
      '📍 *UNREGISTERED LOCATION DETECTED*\n' +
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
      const combinedCaptions = currentBatch.items.map(i => String(i.caption || '').trim()).filter(Boolean).join(' ');
      const hasReceiptKeyword = /receipt|expense|costco|depot|gas|fuel|food|lunch|dinner|invoice|hardware|bill|store/i.test(combinedCaptions);

      let isReceipt = hasReceiptKeyword;
      let isScreenshot = false;

      // 1. Image Triage: Paper/Digital Expense Receipt vs. External Email/Lead Screenshot vs. Court Photo
      if (!hasVideo && currentBatch.items.length > 0) {
        try {
          const firstImg = currentBatch.items[0];
          const checkPrompt =
            'Determine if this image is a paper/digital financial receipt/invoice/store bill, a screenshot of an external email/lead/text message, OR a construction/padel court scene. ' +
            'Return JSON strictly: {"is_receipt": boolean, "is_message_screenshot": boolean, "is_titan_os_self_screenshot": boolean (true if this is a screenshot of a WhatsApp chat with Titan OS itself showing Titan OS bot replies or Access Denied messages), "sender_name": "sender\'s name if visible on message screenshot, else null", "sender_email": "sender\'s email address if visible on message screenshot, else null", "cc_emails": ["any CC or secondary email addresses visible on screenshot"], "subject": "email subject if visible, else null", "ocr_text": "extracted text if message screenshot, else null"}';

          const imgPart = firstImg.uri
            ? { file_data: { mime_type: firstImg.mimeType, file_uri: firstImg.uri } }
            : { inline_data: { mime_type: firstImg.mimeType, data: firstImg.buffer.toString('base64') } };

          const checkRes = await callGeminiResilient(CONFIG, {
            contents: [{ role: 'user', parts: [{ text: checkPrompt }, imgPart] }],
            generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
          }, true);

          if (checkRes && checkRes.ok) {
            const checkData = await checkRes.json();
            const rawCheckTxt = (checkData.candidates?.[0]?.content?.parts?.[0]?.text || '{}').trim();
            const parsedCheck = JSON.parse(stripServerJsonFences(rawCheckTxt));
            if (parsedCheck.is_receipt === true) isReceipt = true;

            const extractedOcrCheck = String(parsedCheck.ocr_text || '').trim();
            const senderNameCheck = String(parsedCheck.sender_name || '').trim();
            const looksLikeSelfTitanScreenshot =
              parsedCheck.is_titan_os_self_screenshot === true ||
              /^titan\s*os\b/i.test(senderNameCheck) ||
              /\b(?:TITAN OS\s*\||Access Denied\.\s*(?:Customer invoicing|Financial operations)|Cuenta de empresa.*Titan OS)\b/i.test(extractedOcrCheck);

            if (looksLikeSelfTitanScreenshot && parsedCheck.is_message_screenshot === true) {
              console.log('[Screenshot Guard] Ignored self-screenshot of Titan OS WhatsApp chat from ' + speakerPhone + ' (zero false Sales fan-out).');
              await whatsapp.sendWhatsAppMessage(
                CONFIG,
                dispatchTarget,
                '📸 Received your Titan OS chat screenshot — ignored by the Sales lead router so it doesn\'t create a duplicate ticket.'
              );
              return;
            }

            if (parsedCheck.is_message_screenshot === true && CONFIG.gmail?.screenshotSalesFanoutEnabled !== false) {
              isScreenshot = true;
            }

            // External Inbox / Lead Screenshot -> Sales Pill Fan-Out + Outbound Email Drafting Copilot
            if (isScreenshot) {
              const extractedOcr = extractedOcrCheck;
              const selfEmail = String(CONFIG?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
              let resolvedTargetEmail = parsedCheck.sender_email ? String(parsedCheck.sender_email).trim().toLowerCase() : null;

              if (!resolvedTargetEmail) {
                const ocrEmails = extractEmailsClean(extractedOcr).filter(e => e !== selfEmail);
                if (ocrEmails.length > 0) {
                  resolvedTargetEmail = ocrEmails[0];
                }
              }

              const extractedScreenshotCc = extractEmailsClean(parsedCheck.cc_emails).filter(
                addr => addr && addr !== resolvedTargetEmail && addr !== selfEmail
              );

              let candidateName = senderNameCheck;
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

              const screenshotVaultUrl = await archiveClientMediaToSupabase(CONFIG, firstImg.buffer, firstImg.mimeType).catch(() => null);

              let salesTicketId = null;
              try {
                const assignmentPayload = {
                  'Assignment Type': 'Sales',
                  'Task Category': 'Sales',
                  'Date': new Date().toISOString().split('T')[0],
                  'Status': 'Open',
                  'Priority': 'High',
                  'Notes': (
                    '[COMMERCIAL LEAD - SCREENSHOT INGESTION] Follow up required.' +
                    (resolvedTargetEmail ? ('\nMatched Contact: ' + (matchedContactLabel || candidateName || '') + ' (' + (resolvedTargetEmail) + ')') : '') +
                    (extractedScreenshotCc.length > 0 ? ('\nCC: ' + (extractedScreenshotCc.join(', '))) : '') +
                    (screenshotVaultUrl ? ('\nScreenshot: ' + screenshotVaultUrl) : '') +
                    '\n\nExtracted Text:\n' + (extractedOcr.slice(0, 500))
                  )
                };

                const createdAssign = await airtableWriteWithAutoDrop('Daily Assignments', assignmentPayload);
                salesTicketId = createdAssign?.record?.id || null;
                console.log('[Sales Engine] Autonomous Sales Assignment created (' + (salesTicketId || 'untracked') + ') from screenshot ingestion by ' + (speakerPhone) + '.');

                await broadcastAssignableTicket(CONFIG, {
                  existingAssignmentId: salesTicketId,
                  assignmentType: 'Sales',
                  taskCategory: 'Sales',
                  priority: 'High',
                  allWorkers,
                  title: ('Screenshot Lead' + (matchedContactLabel || candidateName ? (': ' + (matchedContactLabel || candidateName)) : '')),
                  summary: extractedOcr.slice(0, 380),
                  requesterLabel: ('' + (callerIdentity.name) + ' (Screenshot)'),
                  photoUrl: screenshotVaultUrl,
                  excludePhone: speakerPhone
                }).catch(bErr => console.warn('[Screenshot Sales Broadcast Warning]:', bErr.message));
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
                salesTicketId,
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

              const leadCard =
                '💼 *TITAN OS | SCREENSHOT LEAD -> SALES FAN-OUT*\n' +
                '──────────────────────────────\n' +
                (candidateName || matchedContactLabel ? ('👤 *Sender:* ' + (matchedContactLabel || candidateName) + '\n') : '') +
                (resolvedTargetEmail ? ('📧 *Email:* ' + (resolvedTargetEmail) + '\n') : '📧 *Email:* _Not visible (specify when sending)_\n') +
                (extractedScreenshotCc.length > 0 ? ('👥 *CC:* ' + (extractedScreenshotCc.join(', ')) + '\n') : '') +
                (parsedCheck.subject ? ('📌 *Subject:* ' + (parsedCheck.subject) + '\n') : '') +
                '──────────────────────────────\n' +
                (extractedOcr ? ('"' + extractedOcr.slice(0, 420) + (extractedOcr.length > 420 ? '…' : '') + '"\n──────────────────────────────\n') : '') +
                '✅ Broadcast to the *Sales* role pill & staged for executive reply.';

              await whatsapp.sendWhatsAppButtons(CONFIG, dispatchTarget, leadCard, buttons);
              return;
            }
          }
        } catch (imgCheckErr) {
          console.warn('[Media Ingress] Image classification fallback:', imgCheckErr.message);
        }
      }

      // 2. Expense Receipt Triage -> Direct `finance.handleReceiptUpload` (OCR + Reimburse vs. Company Card + QBO Photo)
      if (isReceipt && !hasVideo) {
        if (finance && typeof finance.handleReceiptUpload === 'function') {
          await finance.handleReceiptUpload(
            CONFIG,
            currentBatch,
            dispatchTarget,
            (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
            callerIdentity,
            airtableWriteWithAutoDrop,
            (cfg, t, b, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, t, b, btns)
          );
          return;
        }

        for (const item of currentBatch.items) {
          const receiptUrl = await archiveClientMediaToSupabase(CONFIG, item.buffer, item.mimeType).catch(() => null);
          const todayIso = new Date().toISOString().split('T')[0];
          const rcptPayload = {
            'Assignment Type': 'Service',
            'Task Category': 'Payroll',
            'Date': todayIso,
            'Status': 'Open',
            'Priority': 'Normal',
            'Notes': ('[EXPENSE RECEIPT STAGED] ' + (callerIdentity.name) + (site ? (' @ ' + getSiteDisplayName(site)) : '') + (item.caption ? (': "' + item.caption + '"') : '') + (receiptUrl ? ('\nReceipt: ' + receiptUrl) : ''))
          };
          if (site?.id) rcptPayload['Sites'] = [site.id];
          if (worker?.id) rcptPayload['Worker'] = [worker.id];
          await airtableWriteWithAutoDrop('Daily Assignments', rcptPayload);

          await notifyRolePillAdditive(
            CONFIG,
            allWorkers,
            ['payroll'],
            ('🧾 *EXPENSE RECEIPT STAGED*\n• *From:* ' + (callerIdentity.name) + '\n• *Site:* ' + (site ? getSiteDisplayName(site) : 'Field Expense') + (item.caption ? ('\n• *Caption:* "' + item.caption + '"') : '') + (receiptUrl ? ('\n• *Image:* ' + receiptUrl) : '')),
            [],
            {
              alertTitle: ('Receipt Staged — ' + callerIdentity.name),
              alertDetails: (item.caption || 'Store receipt uploaded for reimbursement review'),
              requestedBy: callerIdentity.name
            }
          );

          await whatsapp.sendWhatsAppMessage(
            CONFIG,
            dispatchTarget,
            ('🧾 *TITAN OS | RECEIPT STAGED FOR PAYROLL*\nArchived your receipt' + (site ? (' for *' + getSiteDisplayName(site) + '*') : '') + ' and routed it to *Payroll* for 100% gross reimbursement review.')
          );
        }
        return;
      }

      // 3. Pending or Cold Video Install Kit Sign-Off & Spoken-Command Video Parity
      if (hasVideo) {
        const latestVideoHit = getLatestVideoItemFromBatch(currentBatch.items);
        const videoItem = latestVideoHit?.item || currentBatch.items.find(i => i.type === 'video');
        const pendingKit = pendingInstallKitSignoffs.get(speakerPhone);
        const hasFreshPendingKit = Boolean(pendingKit && (Date.now() - pendingKit.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS));

        if (hasFreshPendingKit || detectColdInstallKitSignoffIntent(combinedCaptions)) {
          const kitHandled = await handleInstallKitVoiceOrVideoSignoff({
            config: CONFIG,
            videoItem,
            transcriptHint: combinedCaptions,
            allSites,
            boundSite: currentBatch.site,
            lookupMaps,
            worker,
            callerIdentity,
            speakerPhone,
            dispatchTarget
          });
          if (kitHandled) return;
        }

        const registeredNames = allSites
          .filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s))
          .map(s => getSiteDisplayName(s))
          .filter(Boolean);

        const spokenCheck = await extractVideoVisualAndSpokenIntent(CONFIG, videoItem, registeredNames, currentBatch.site);
        if (spokenCheck && spokenCheck.has_spoken_voice && spokenCheck.spoken_transcript_en) {
          const vText = String(spokenCheck.spoken_transcript_en).trim();

          if (spokenCheck.command_intent === 'INSTALL_KIT_SIGNOFF' || detectColdInstallKitSignoffIntent(vText)) {
            const kitDone = await handleInstallKitVoiceOrVideoSignoff({
              config: CONFIG,
              videoItem,
              transcriptHint: vText,
              allSites,
              boundSite: currentBatch.site,
              lookupMaps,
              worker,
              callerIdentity,
              speakerPhone,
              dispatchTarget
            });
            if (kitDone) return;
          }

          if (spokenCheck.command_intent === 'PAYROLL_SUBMISSION') {
            const vHours = extractDeterministicWeeklyHours(vText);
            if (vHours !== null) {
              if (finance && typeof finance.stageWeeklyHoursPayout === 'function' && worker) {
                const stagedPdf = await finance.stageWeeklyHoursPayout(CONFIG, {
                  worker,
                  reportedHours: vHours,
                  rawMessage: vText,
                  executivePhone: CONFIG.meta.targetVerifiedPhone,
                  workerDispatchTarget: dispatchTarget,
                  sendWhatsAppMessage: (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
                  sendWhatsAppButtons: (cfg, t, b, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, t, b, btns)
                });
                if (stagedPdf) return;
              }
              await handleWeeklyHoursSubmission(
                CONFIG,
                worker,
                callerIdentity,
                vHours,
                vText,
                dispatchTarget,
                (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
                (t, b, btns) => whatsapp.sendWhatsAppButtons(CONFIG, t, b, btns)
              );
              return;
            }
            const vDraw = detectNaturalWorkerPayoutRequest(vText, hasFinanceAccess);
            if (vDraw) {
              await handleEarlyCourtPayoutRequest(
                CONFIG,
                worker,
                callerIdentity,
                vDraw,
                allSites,
                lookupMaps,
                dispatchTarget,
                (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
                (t, b, btns) => whatsapp.sendWhatsAppButtons(CONFIG, t, b, btns)
              );
              return;
            }
          }

          if (spokenCheck.is_pure_command_query === true) {
            const cIntent = String(spokenCheck.command_intent || '');
            const cSiteHint = spokenCheck.referenced_site_name || null;

            if (cIntent === 'NAVIGATION_QUERY') {
              await sendSiteDirectionsCard(CONFIG, vText, cSiteHint, allSites, currentBatch.site, lookupMaps, dispatchTarget);
              return;
            }
            if (cIntent === 'COURT_SPECS_QUERY') {
              await handleCourtSpecsQuery(CONFIG, vText, cSiteHint, currentBatch.site, dispatchTarget);
              return;
            }
            if (cIntent === 'READINESS_QUERY') {
              const targetReadinessName = cSiteHint || (currentBatch.site ? getSiteDisplayName(currentBatch.site) : vText);
              await evaluateVirtualSiteReadiness(CONFIG, targetReadinessName, dispatchTarget);
              return;
            }
            if (cIntent === 'LEDGER_QUERY') {
              await executeLedgerQuery(CONFIG, vText, dispatchTarget);
              return;
            }
            if (cIntent === 'QBO_ANALYST_QUERY' && hasFinanceAccess) {
              await routeFinanceQboActionToModule({
                config: CONFIG,
                rawText: vText,
                triage: { referenced_site_name: cSiteHint, transcript_en: vText },
                callerIdentity,
                dispatchTarget,
                dM: (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
                sendButtonsWithConfig: (cfg, t, b, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, t, b, btns)
              });
              return;
            }
            if (cIntent === 'LOGISTICS_DISPATCH') {
              await dispatchLogisticsSwarmBroadcast({
                triage: { referenced_site_name: cSiteHint, transcript_en: vText, structured_payload: { item: vText } },
                rawText: vText,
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
              return;
            }
          }

          // If unbound, check whether the spoken audio inside the video explicitly named the court
          if (!currentBatch.site && (spokenCheck.referenced_site_name || vText)) {
            const inferredSite = findMatchingSite(
              allSites,
              spokenCheck.referenced_site_name || vText,
              null,
              lookupMaps,
              { speakerPhone }
            );
            if (inferredSite) {
              currentBatch.site = inferredSite;
              hydrateUserSiteMap(speakerPhone, inferredSite.id);
            }
          }
        }
      }

      // 4. If still unbound, check caption for an explicit court name or JFab supplier crate upload before buffering for Be Water recovery
      if (!currentBatch.site && combinedCaptions) {
        const captionSite = findMatchingSite(allSites, combinedCaptions, null, lookupMaps, { speakerPhone });
        if (captionSite) {
          currentBatch.site = captionSite;
          hydrateUserSiteMap(speakerPhone, captionSite.id);
        }
      }

      if (!currentBatch.site) {
        if (
          typeof CONFIG.routeSupplierMediaIfApplicable === 'function' &&
          whatsapp &&
          typeof whatsapp.uploadMediaToSupabaseVault === 'function' &&
          typeof whatsapp.evaluateSupplierCrateBatch === 'function'
        ) {
          const routedSupplier = await CONFIG.routeSupplierMediaIfApplicable({
            currentBatch,
            coldGroundTruth: null,
            combinedCaptions,
            oracleFileURIs: getActiveOracleURIs(),
            uploadMediaToSupabaseVault: (it) => whatsapp.uploadMediaToSupabaseVault(CONFIG, it),
            evaluateSupplierCrateBatch: (its, caps, uris) => whatsapp.evaluateSupplierCrateBatch(CONFIG, its, caps, uris)
          }).catch(() => false);
          if (routedSupplier) return;
        }

        pendingUnboundMediaBatches.set(speakerPhone, {
          batch: currentBatch,
          timestamp: Date.now()
        });

        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('📍 *Media Buffered (' + (currentBatch.items.length) + ' file' + (currentBatch.items.length === 1 ? '' : 's') + ')*\nDrop a *Location Pin* (or reply with the *Court Name*) within 10 minutes and Titan OS will automatically apply this upload to that court.')
        );
        return;
      }

      // 5. Execute Bound Forensic Media Sweep & Asymmetric Joy Cannon
      await runForensicMediaBatch(currentBatch);
    } catch (batchErr) {
      console.error('[Batch Engine Error]:', batchErr.message);
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('⚠️ Encountered an issue processing your media upload: ' + (batchErr.message))
      );
    }
  }, 3500);
}
// === END OF CHUNK 12 OF 14 ===
// === START OF CHUNK 13 OF 14 ===
// ====================================================================
// 4C-2. VOICE & TEXT CONVERSATIONAL ROUTER (ZERO-UI "BE WATER" CORE)
// ====================================================================

/**
 * Broad "Be Water" worker self-payout detector.
 * Catches natural field phrasing ("I'd like payment for Trounce Court 3",
 * "Send me installation payment for Trounce Court 3", "installation money",
 * "pay me for...", "half share", "full install draw") so registered Workers
 * route cleanly to the Payroll pill instead of hitting Finance AR Access Denied.
 */
function detectNaturalWorkerPayoutRequest(rawText = '', hasFinanceAccess = false) {
  try {
    const s = String(rawText || '').trim();
    if (!s || s.startsWith('/')) return null;

    // Never hijack customer-facing QBO AR / accounting / client invoicing / rent commands
    if (
      /\b(?:create\s+(?:an?\s+)?(?:estimate|invoice|quote)|make\s+(?:an?\s+)?(?:estimate|invoice)|draft\s+(?:an?\s+)?(?:estimate|invoice)|convert\s+estimate|email\s+(?:the\s+)?(?:invoice|estimate)|send\s+(?:the\s+)?(?:invoice|estimate)\s+to|invoice\s+(?:the\s+)?client|bill\s+(?:the\s+)?client|charge\s+(?:the\s+)?client|who\s+owes\s+us|ar\s+aging|accounts?\s+(?:receivable|payable)|p\s*&\s*l|profit\s+and\s+loss|net\s+income|add\s+hst|amend\s+hst|change\s+order|\brent\b)\b/i.test(s)
    ) {
      return null;
    }

    if (typeof extractEarlyCourtPayoutRequest === 'function') {
      const baseMatch = extractEarlyCourtPayoutRequest(s);
      if (baseMatch) return baseMatch;
    }

    const isPersonalOrInstallPayAsk =
      /\b(?:send\s+me|give\s+me|can\s+(?:i|you)\s+(?:get|have|send\s+me)|i'?d\s+like|i\s+would\s+like|i\s+need|requesting|asking\s+for|pay\s+me|get\s+paid)\b.*\b(?:payment|pay|payout|money|draw|advance|share|install(?:ation)?\s+(?:money|pay|payment|payout|draw))\b/i.test(s) ||
      /\b(?:install(?:ation)?\s+(?:payment|money|payout|pay|draw)|court\s+(?:payment|money|payout|pay)|my\s+(?:pay|payment|payout|draw|money))\b/i.test(s) ||
      /\b(?:pago\s+de\s+instalaci[oó]n|necesito\s+mi\s+pago|medio\s+pago|pago\s+por\s+(?:la\s+)?(?:cancha|pista|instalaci[oó]n))\b/i.test(s);

    if (!isPersonalOrInstallPayAsk) return null;

    if (
      hasFinanceAccess &&
      !/\b(?:send\s+me|pay\s+me|i'?d\s+like|i\s+would\s+like|my\s+(?:pay|payment|payout|draw)|can\s+i\s+(?:get|have))\b/i.test(s)
    ) {
      return null;
    }

    const isHalf = /\b(?:half|50%|0\.5|partial|medio|mitad)\b/i.test(s);
    const wordMap = { one: 1, two: 2, three: 3, four: 4, five: 5 };
    const multiMatch = s.match(/\b(one|two|three|four|five|[1-5])\s+(?:full\s+)?(?:court\s+)?install(?:ation)?s?\b/i);

    let installUnits = 1;
    let kind = 'FULL_COURT_INSTALL';
    if (isHalf) {
      installUnits = 0.5;
      kind = 'HALF_COURT_DRAW';
    } else if (multiMatch && multiMatch[1]) {
      const tok = String(multiMatch[1]).toLowerCase();
      installUnits = wordMap[tok] || Number(tok) || 1;
      kind = installUnits === 1 ? 'FULL_COURT_INSTALL' : ('MULTI_COURT_INSTALL_' + installUnits);
    }

    return {
      rawText: s,
      kind,
      installUnits,
      fraction: installUnits
    };
  } catch (err) {
    console.warn('[Natural Worker Payout Detector Warning]:', err.message);
    return null;
  }
}

async function routeFinanceQboActionToModule({
  config,
  rawText,
  triage,
  callerIdentity,
  dispatchTarget,
  dM,
  sendButtonsWithConfig
}) {
  const txt = String(rawText || '').trim();
  const lower = txt.toLowerCase();
  const estNumMatch = txt.match(/\b(?:estimate\s*#?|#)\s*(\d{3,6})\b/i);
  const pctMatch = txt.match(/\b(\d{1,3})\s*%/);

  const nlpPayload = {
    transcript_en: triage?.transcript_en || txt,
    raw_text: txt,
    referenced_site_name: triage?.referenced_site_name || null,
    referenced_entity_name: triage?.referenced_site_name || null,
    qbo_customer_name: triage?.structured_payload?.customer_name || triage?.referenced_site_name || null,
    qbo_estimate_number: estNumMatch ? estNumMatch[1] : (triage?.structured_payload?.estimate_number || null),
    qbo_invoice_percentage: pctMatch ? parseFloat(pctMatch[1]) : (triage?.structured_payload?.percentage || 100),
    qbo_amount: triage?.structured_payload?.amount || null,
    qbo_line_items: txt
  };

  // 1. Retroactive HST Bill Amendment
  if (/\b(?:amend\s+hst|add\s+hst|fix\s+hst)\b/i.test(lower) && finance && typeof finance.amendSubcontractorBillHst === 'function') {
    return await finance.amendSubcontractorBillHst(config, txt, dispatchTarget, dM);
  }

  // 2. AR / Aging / Overdue Balances Lookup
  if (
    /\b(?:ar\b|aging|overdue|past\s+due|who\s+owes|unpaid\s+invoices?|open\s+balances?|accounts?\s+receivable)\b/i.test(lower) &&
    finance &&
    typeof finance.handleARLookup === 'function'
  ) {
    return await finance.handleARLookup(config, dispatchTarget, dM, callerIdentity, nlpPayload);
  }

  // 3. Subcontractor / Project Change-Order
  if (
    /\b(?:change[-\s]?order|scope\s+(?:change|modification|add[-\s]?on))\b/i.test(lower) &&
    finance &&
    typeof finance.handleConversationalChangeOrder === 'function'
  ) {
    return await finance.handleConversationalChangeOrder(
      config,
      nlpPayload,
      dispatchTarget,
      getActiveOracleURIs(),
      dM,
      sendButtonsWithConfig,
      callerIdentity
    );
  }

  // 4. Convert Estimate -> Progress Draw Invoice (50% / 100%)
  if (
    /\b(?:convert\s+(?:estimate|quote)|progress\s+draw|bill\s+\d{1,3}%|execute\s+\d{1,3}%)\b/i.test(lower) &&
    finance &&
    typeof finance.handleInvoiceApproval === 'function'
  ) {
    return await finance.handleInvoiceApproval(config, nlpPayload, dispatchTarget, dM, sendButtonsWithConfig);
  }

  // 5. Create Multi-Line Estimate / Quote
  if (
    /\b(?:estimate|quote|proposal)\b/i.test(lower) &&
    finance &&
    typeof finance.handleEstimateCreation === 'function'
  ) {
    return await finance.handleEstimateCreation(
      config,
      nlpPayload,
      dispatchTarget,
      getActiveOracleURIs(),
      dM,
      sendButtonsWithConfig
    );
  }

  // 6. Create Direct Customer Invoice
  if (
    /\b(?:invoice|bill\s+(?:the\s+)?client)\b/i.test(lower) &&
    finance &&
    typeof finance.handleInvoiceCreation === 'function'
  ) {
    return await finance.handleInvoiceCreation(
      config,
      nlpPayload,
      dispatchTarget,
      getActiveOracleURIs(),
      dM,
      sendButtonsWithConfig
    );
  }

  // Fallback to live AR lookup if general QBO status was asked
  if (finance && typeof finance.handleARLookup === 'function') {
    return await finance.handleARLookup(config, dispatchTarget, dM, callerIdentity, nlpPayload);
  }

  return await dM(dispatchTarget, '💼 Specify whether you want an *AR Aging* lookup, *Estimate*, *Invoice*, *Progress Draw*, or *Change Order*.');
}

async function transcribeInboundAudioNote(config, audioBuffer, mimeType = 'audio/ogg') {
  if (!config?.gemini?.apiKey || !audioBuffer || audioBuffer.length === 0) return '';
  try {
    const prompt =
      'Transcribe this WhatsApp voice note from a Bounce Padel team member into clean, accurate English text. ' +
      'Preserve exact court names (e.g., Trounce Court 3, Courtside 1, Fairgrounds Leaside), worker names (e.g., Ranjeet, Ranjit, Edison, Jorly, Morris, Rob), numbers, hours, kit codes (e.g., KIT-01), rent details, and dollar amounts. ' +
      'Output ONLY the verbatim English transcript with no preamble or quotes.';

    const res = await callGeminiResilient(config, {
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType || 'audio/ogg', data: audioBuffer.toString('base64') } }
        ]
      }],
      generationConfig: { temperature: 0.0, thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (res && res.ok) {
      const data = await res.json();
      return String(data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    }
  } catch (err) {
    console.warn('[Voice Note Transcription Error]:', err.message);
  }
  return '';
}

async function runUnifiedConversationalTriage(config, rawText, allSites = [], boundSite = null) {
  if (!config?.gemini?.apiKey || !rawText) return null;
  try {
    const activeSiteNames = (Array.isArray(allSites) ? allSites : [])
      .filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s))
      .map(s => getSiteDisplayName(s))
      .filter(Boolean)
      .slice(0, 140);

    const boundName = boundSite ? getSiteDisplayName(boundSite) : 'None';
    const todayIso = new Date().toISOString().split('T')[0];

    const prompt =
      'You are the Intent Triage Router for Titan OS (Bounce Padel Courts headless WhatsApp ERP).\n' +
      'Current Date: ' + todayIso + '\n' +
      'Active Bound Court: ' + boundName + '\n' +
      'Registered Courts: ' + JSON.stringify(activeSiteNames) + '\n' +
      'Inbound Message: "' + String(rawText).trim() + '"\n\n' +
      'Classify the primary intent into EXACTLY ONE of:\n' +
      '- PAYROLL_SUBMISSION (a field worker, installer, welder, or subcontractor requesting personal payment, installation money, a half or full court draw, pay advance, or submitting weekly hours for Payroll approval — NEVER classify a worker asking to be paid as QBO_FINANCE_ACTION)\n' +
      '- RENT_PAYMENT (reporting, logging, or confirming monthly rent payment via e-transfer or cash)\n' +
      '- NAVIGATION_QUERY (asking for directions, address, GPS, map link to a court)\n' +
      '- COURT_SPECS_QUERY (asking for specs, steel color, turf color/supplier, lights, model, foundation, status, or details of a specific court)\n' +
      '- LEDGER_QUERY (counting courts, pipeline/deposit reports, returnables/A-frames/crates tracking, open tickets, worker/contact lookups)\n' +
      '- READINESS_QUERY (asking if a court is ready to mobilize / readiness matrix)\n' +
      '- ORACLE_ENGINEERING_QUERY (technical construction/installation/torque/concrete/glass/turf/mesh/lighting/blueprint/spec questions)\n' +
      '- LOGISTICS_DISPATCH (requesting tools, hardware, bolts, silicone, sand, materials, or a fabrication defect replacement delivered to a site)\n' +
      '- RETURNABLES_PICKUP (reporting A-frames or steel crates picked up / retrieved from a site)\n' +
      '- MAINTENANCE_TICKET (reporting or scheduling a court maintenance/service visit or repair)\n' +
      '- SUPPLIER_STEEL_DISPATCH (driver taking raw court steel to JFab / paint shop)\n' +
      '- SUPPLIER_CRATE_READY (JFab / paint shop reporting painted steel crate ready for pickup or missing galvanized parts)\n' +
      '- INVENTORY_QUERY (checking warehouse stock, BOM inventory, or logging physical inventory count)\n' +
      '- EQUIPMENT_QUERY (locating or logging trailers, glass lifters, forklifts, power brooms, or serialized fleet assets)\n' +
      '- QBO_FINANCE_ACTION (executive/sales/finance creating, amending, or emailing customer QuickBooks estimates, customer invoices, change orders, or AR aging)\n' +
      '- FIELD_BLOCKER (reporting a physical substrate, concrete slab, rebar, or site blocker hold)\n' +
      '- DYNAMIC_SITE_UPDATE (updating a specific spec/column on a court record like steel color, turf supplier, deposit status, lights, or foundation type)\n' +
      '- PASSIVE_CHITCHAT (greetings, acknowledgments, general commentary, or team pulse notes requiring no ledger mutation)\n\n' +
      'Return STRICTLY JSON:\n' +
      '{\n' +
      '  "intent": "INTENT_NAME",\n' +
      '  "transcript_en": "clean English version of the message",\n' +
      '  "referenced_site_name": "exact matching court name from Registered Courts if mentioned, else null",\n' +
      '  "scheduled_date": "YYYY-MM-DD if a future date is mentioned, else null",\n' +
      '  "structured_payload": {\n' +
      '    "hours_claimed": null,\n' +
      '    "install_units": null,\n' +
      '    "customer_name": null,\n' +
      '    "estimate_number": null,\n' +
      '    "percentage": null,\n' +
      '    "amount": null\n' +
      '  }\n' +
      '}';

    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (res && res.ok) {
      const data = await res.json();
      const rawJson = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      return JSON.parse(stripServerJsonFences(rawJson));
    }
  } catch (err) {
    console.warn('[Unified Intent Triage Fallback]:', err.message);
  }
  return null;
}

async function handleWebhookVoiceAndText(ctx) {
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
    isMasterAdmin,
    hasPayrollAccess,
    hasFinanceAccess,
    hasSupervisorAccess
  } = ctx;

  const dM = (target, text) => whatsapp.sendWhatsAppMessage(CONFIG, target, text);
  const dB = (target, text, buttons) => whatsapp.sendWhatsAppButtons(CONFIG, target, text, buttons);
  const sendButtonsWithConfig = (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, body, btns);

  const isAudioMsg = message.type === 'audio' || message.type === 'voice';
  let rawText = String(message.text?.body || '').trim();
  let audioBuffer = null;
  let audioMimeType = null;

  if (isAudioMsg) {
    const audioObj = message[message.type];
    audioMimeType = audioObj?.mime_type || 'audio/ogg';
    await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, '🎙️').catch(() => {});
    audioBuffer = await downloadMetaMediaBuffer(CONFIG, audioObj?.id, 25000);
    if (!audioBuffer) {
      return await dM(dispatchTarget, '⚠️ Could not download your voice note from WhatsApp. Please resend it.');
    }
  }

  // 1. Active Client Two-Way Reply Session
  const activeClientReply = clientReplySessions.get(speakerPhone);
  if (activeClientReply && activeClientReply.active) {
    if (Date.now() - (activeClientReply.timestamp || 0) > CLIENT_REPLY_TTL_MS) {
      clientReplySessions.delete(speakerPhone);
    } else {
      if (!isAudioMsg && CANCEL_WORDS_RX.test(rawText)) {
        clientReplySessions.delete(speakerPhone);
        return await dM(dispatchTarget, '🗑️ Exited client reply mode.');
      }
      return await dispatchExecutiveClientReply(
        activeClientReply,
        rawText,
        audioBuffer,
        audioMimeType,
        speakerPhone,
        dispatchTarget
      );
    }
  }

  // 2. Active Outbound Email Drafting Session (Screenshot Lead Replies)
  const activeDraft = draftingSessions.get(speakerPhone);
  if (activeDraft && activeDraft.active) {
    if (!isAudioMsg && CANCEL_WORDS_RX.test(rawText)) {
      draftingSessions.delete(speakerPhone);
      return await dM(dispatchTarget, '🗑️ Cancelled email drafting session.');
    }
    if (!isAudioMsg && /^(?:send\s+suggested|use\s+suggested)$/i.test(rawText) && activeDraft.suggestedDraft) {
      activeDraft.draftedBody = activeDraft.suggestedDraft;
      return await dispatchSessionEmail(CONFIG, activeDraft, null, speakerPhone, dispatchTarget, allContacts);
    }
    return await executeDraftingMode(
      CONFIG,
      rawText,
      audioBuffer,
      audioMimeType,
      activeDraft,
      speakerPhone,
      dispatchTarget,
      allContacts
    );
  }

  // Transcribe voice note now so all downstream zero-UI handlers work identically on voice & text
  if (isAudioMsg) {
    rawText = await transcribeInboundAudioNote(CONFIG, audioBuffer, audioMimeType);
    if (!rawText) {
      return await dM(dispatchTarget, '⚠️ Could not transcribe that voice note clearly. Please try again.');
    }
    console.log('[Voice Ingress] ' + (callerIdentity.name) + ': "' + rawText.slice(0, 180) + '"');
  }

  if (!rawText) return;
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();

  // 3. Locked (Ready-to-Send) Email Draft Follow-Up
  if (activeDraft && !activeDraft.active && activeDraft.draftedBody && (!activeDraft.lockedUntil || Date.now() <= activeDraft.lockedUntil)) {
    if (/^(?:send\s+(?:the\s+)?(?:email|it|draft)|dispatch\s+email|reply\s+all\s+and\s+send)\b/i.test(trimmed)) {
      applyConversationalCcDirectives(trimmed, activeDraft, allContacts);
      return await dispatchSessionEmail(CONFIG, activeDraft, null, speakerPhone, dispatchTarget, allContacts);
    }
    const sendToMatch = trimmed.match(/^send\s+(?:this\s+|email\s+|it\s+)?to\s+([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
    if (sendToMatch && sendToMatch[1]) {
      applyConversationalCcDirectives(trimmed, activeDraft, allContacts);
      return await dispatchSessionEmail(CONFIG, activeDraft, sendToMatch[1].toLowerCase(), speakerPhone, dispatchTarget, allContacts);
    }
  }

  // 4. Pending Multi-Court Location Selection (Number or Name Reply After Pin Drop)
  const pendingSelection = pendingCourtSelections.get(speakerPhone);
  if (pendingSelection && (Date.now() - pendingSelection.timestamp <= MULTI_COURT_SELECT_TTL_MS)) {
    const candidates = Array.isArray(pendingSelection.candidates) ? pendingSelection.candidates : [];
    const numOnlyMatch = trimmed.match(/^(?:court\s*#?\s*)?(\d{1,2})$/i);
    let chosenSite = null;
    if (numOnlyMatch) {
      const idx = parseInt(numOnlyMatch[1], 10) - 1;
      if (candidates[idx]) chosenSite = candidates[idx];
    }
    if (!chosenSite && candidates.length > 0 && trimmed.length <= 45) {
      chosenSite = findMatchingSite(candidates, trimmed, null, lookupMaps, { speakerPhone });
    }
    if (chosenSite) {
      pendingCourtSelections.delete(speakerPhone);
      return await completeSiteBindingFlow(chosenSite, worker, callerIdentity, dispatchTarget, speakerPhone);
    }
  } else if (pendingSelection) {
    pendingCourtSelections.delete(speakerPhone);
  }

  // 5. Pending Unbound Media Recovery (User Replied With Court Name After Buffered Photo/Video)
  const pendingMedia = pendingUnboundMediaBatches.get(speakerPhone);
  if (pendingMedia && (Date.now() - pendingMedia.timestamp <= UNBOUND_MEDIA_TTL_MS)) {
    if (trimmed.length <= 65 && !trimmed.startsWith('/') && !trimmed.endsWith('?')) {
      const recoverySite = findMatchingSite(allSites, trimmed, null, lookupMaps, { speakerPhone });
      if (recoverySite) {
        hydrateUserSiteMap(speakerPhone, recoverySite.id);
        return await replayPendingUnboundMediaBatch(speakerPhone, recoverySite, dispatchTarget);
      }
    }
  } else if (pendingMedia) {
    pendingUnboundMediaBatches.delete(speakerPhone);
  }

  // 6. Pending Install Kit Sign-Off Session (Right After `/installkit` or `Pack new kit`)
  const pendingKitSession = pendingInstallKitSignoffs.get(speakerPhone);
  if (pendingKitSession && (Date.now() - pendingKitSession.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS)) {
    if (!trimmed.startsWith('/')) {
      const kitSigned = await handleInstallKitVoiceOrVideoSignoff({
        config: CONFIG,
        audioBuffer,
        mimeType: audioMimeType,
        transcriptHint: trimmed,
        allSites,
        boundSite: site,
        lookupMaps,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      if (kitSigned) return;
    }
  } else if (pendingKitSession) {
    pendingInstallKitSignoffs.delete(speakerPhone);
  }

  // 7. Pending Unregistered Pin Site Creation ("CREATE SITE: ..." or Voice Reply After Unmapped Pin)
  const pendingPinCreate = pendingNewSiteRequests.get(speakerPhone);
  if (pendingPinCreate && (Date.now() - pendingPinCreate.timestamp <= 15 * 60 * 1000)) {
    if (/^(?:create\s+site|new\s+site|yes\b)/i.test(trimmed) || detectConversationalSiteCreationIntent(trimmed)) {
      return await handleConversationalSiteCreation({
        config: CONFIG,
        rawText: trimmed,
        audioBuffer,
        mimeType: audioMimeType,
        allSites,
        callerIdentity,
        speakerPhone,
        dispatchTarget,
        isAuthorized: true,
        sourceTag: isAudioMsg ? 'VOICE PIN SITE CREATE' : 'PIN SITE CREATE'
      });
    }
  } else if (pendingPinCreate) {
    pendingNewSiteRequests.delete(speakerPhone);
  }

  // 8. Slash Commands & Deterministic Utility Triggers
  if (/^\/?(?:checkout|check\s*out|unbind|leave\s+site)$/i.test(trimmed)) {
    clearUserSiteBinding(speakerPhone);
    return await dM(dispatchTarget, '🔓 *Checked Out*\nCleared your active court binding. Drop a 📍 Location Pin when you arrive at your next site.');
  }

  if (/^(?:\/(?:checkin|bind)|check\s*me\s*in\s*to|check\s*in\s*to|check\s*into|switch\s+to\s+court)\b/i.test(trimmed)) {
    return await handleRemoteSiteCheckIn(
      trimmed,
      allSites,
      lookupMaps,
      worker,
      callerIdentity,
      dispatchTarget,
      speakerPhone,
      hasSupervisorAccess
    );
  }

  if (/^\/?(?:amend-hst|fix-hst|add-hst)\b/i.test(trimmed)) {
    if (!hasPayrollAccess) {
      return await dM(dispatchTarget, '🔒 Access Denied. Amending QBO Supplier Bills with HST requires the *Payroll* role pill.');
    }
    if (finance && typeof finance.amendSubcontractorBillHst === 'function') {
      return await finance.amendSubcontractorBillHst(CONFIG, trimmed, dispatchTarget, dM);
    }
  }

  if (/^\/?(?:install[-\s]?kit|kit|kits)\b/i.test(trimmed)) {
    return await handleInstallKitCommand({
      config: CONFIG,
      rawText: trimmed,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
  }

  if (/^\/deliveries\b/i.test(trimmed)) {
    return await dM(dispatchTarget, buildMetaDeliveriesCard(allWorkers, allContacts));
  }

  if (/^\/(?:pulse|health|status-check)\b/i.test(trimmed)) {
    const pulse = await buildMonthlyRagHealthPulse(CONFIG);
    return await dM(dispatchTarget, pulse);
  }

  if (/^\/refresh\b/i.test(trimmed)) {
    await Promise.all([
      getCachedSites(true),
      getCachedWorkers(true),
      getCachedContacts(true),
      getCachedOpenAssignments(true),
      syncOracleDocs(true)
    ]);
    return await dM(
      dispatchTarget,
      '🔄 *TITAN OS | RAM & ORACLE REFRESHED*\n• Sites: ' + (memoryCache.sites?.length || 0) +
      ' | Workers: ' + (memoryCache.workers?.length || 0) +
      ' | Contacts: ' + (memoryCache.contacts?.length || 0) +
      '\n• Oracle Blueprints Active: ' + getActiveOracleURIs().length
    );
  }

  if (/^\/radar\b/i.test(trimmed)) {
    return await checkAndDispatchScheduledMaintenanceReminders(CONFIG, dispatchTarget);
  }

  if (/^\/newsletter\b/i.test(trimmed)) {
    if (!isMasterAdmin && !hasSupervisorAccess) {
      return await dM(dispatchTarget, '🔒 Triggering the Friday Executive Briefing requires *Executive Leadership* access.');
    }
    await dM(dispatchTarget, '⏳ Compiling and dispatching Weekly Executive Briefing...');
    await dispatchExecutiveNewsletter();
    return;
  }

  if (/^\/(?:heal-site|rename-site)\b/i.test(trimmed)) {
    if (!isMasterAdmin && !hasSupervisorAccess) {
      return await dM(dispatchTarget, '🔒 Site ledger self-healing requires *Executive Leadership* or *Supervisor* access.');
    }
    return await healOverwrittenSiteName(trimmed, allSites, dispatchTarget);
  }

  if (/^\/map\b/i.test(trimmed)) {
    return await sendSiteDirectionsCard(CONFIG, trimmed, null, allSites, site, lookupMaps, dispatchTarget);
  }

  if (/^\/(?:templates|waba)\b/i.test(trimmed) && typeof CONFIG.buildWabaTemplatesAuditCard === 'function') {
    const auditCard = await CONFIG.buildWabaTemplatesAuditCard(CONFIG);
    return await dM(dispatchTarget, auditCard);
  }

  if (/^\/(?:field|fab|inoc|bookkeeping|month-end|report|schedule|forecast|capacity|crews?)\b/i.test(trimmed)) {
    return await handleRoleScopedReportRequest(CONFIG, trimmed, callerIdentity, isMasterAdmin, dispatchTarget);
  }

  // 9. HIGH-PRIORITY DETERMINISTIC HANDLERS (RUN BEFORE GEMINI TRIAGE & SITE UPDATES)

  // 9A-0. Zero-UI Conversational Rent Payment Workflow ($800 E-Transfer / Cash -> QBO SalesReceipt + PDF Voucher)
  if (
    /\brent\b/i.test(trimmed) &&
    /\b(?:paid|pay|sent|send|e-?transfer|etransfer|interac|cash|received|got|voucher|receipt|\$?\s*\d{3,4})\b/i.test(trimmed) &&
    finance &&
    typeof finance.handleConversationalRentPayment === 'function'
  ) {
    const rentRes = await finance.handleConversationalRentPayment(
      CONFIG,
      trimmed,
      dispatchTarget,
      dM,
      sendButtonsWithConfig,
      callerIdentity,
      airtableWriteWithAutoDrop
    );
    if (rentRes && rentRes.handled) return;
  }

  // 9A. Payroll-Pill Approval / Override Command ("Approve PAY1A2B $950", "Approve Edison")
  const payrollDecision = detectPayrollApprovalCommand(trimmed);
  if (payrollDecision) {
    if (!hasPayrollAccess) {
      return await dM(
        dispatchTarget,
        '🔒 Access Denied. Approving worker payroll submissions and Self-Billing Vouchers requires the *Payroll* role pill.'
      );
    }
    return await executePayrollPillDecision(CONFIG, {
      subId: payrollDecision.subId,
      approved: payrollDecision.approved,
      overrideAmountCad: payrollDecision.overrideAmountCad,
      approverIdentity: callerIdentity,
      approverDispatchTarget: dispatchTarget
    });
  }

  // 9B. Worker Weekly Hours Submission -> Native PDF Voucher Pipeline (`finance.stageWeeklyHoursPayout`)
  const deterministicHours = extractDeterministicWeeklyHours(trimmed);
  if (deterministicHours !== null) {
    if (finance && typeof finance.stageWeeklyHoursPayout === 'function' && worker) {
      const stagedPdfBatch = await finance.stageWeeklyHoursPayout(CONFIG, {
        worker,
        reportedHours: deterministicHours,
        rawMessage: trimmed,
        executivePhone: CONFIG.meta.targetVerifiedPhone,
        workerDispatchTarget: dispatchTarget,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: sendButtonsWithConfig
      });
      if (stagedPdfBatch) return;
    }
    return await handleWeeklyHoursSubmission(
      CONFIG,
      worker,
      callerIdentity,
      deterministicHours,
      trimmed,
      dispatchTarget,
      dM,
      dB
    );
  }

  // 9C. Natural Worker Court Payment / Half-Court / Full-Court Draw Request
  // ("I'd like payment for Trounce Court 3", "Send me installation payment for Trounce Court 3", "half payment...")
  const naturalWorkerPayout = detectNaturalWorkerPayoutRequest(trimmed, hasFinanceAccess);
  if (naturalWorkerPayout) {
    return await handleEarlyCourtPayoutRequest(
      CONFIG,
      worker,
      callerIdentity,
      naturalWorkerPayout,
      allSites,
      lookupMaps,
      dispatchTarget,
      dM,
      dB
    );
  }

  // 9D. Conversational Ticket Claim / Unclaim / Handoff / Delivered (Runs BEFORE handleDynamicSiteUpdate!)
  const ticketLifecycle = detectConversationalTicketLifecycleIntent(trimmed);
  if (ticketLifecycle) {
    const handledLifecycle = await handleConversationalTicketLifecycleAction({
      config: CONFIG,
      lifecycleIntent: ticketLifecycle,
      allSites,
      allWorkers,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (handledLifecycle) return;
  }

  // 9E. Bulk KIT-01 Custody, Cold Voice/Text Install Kit Sign-Off & Additive BOM Checks
  const bulkKitIntent = detectBulkKitCustodyOrBindIntent(trimmed);
  if (bulkKitIntent) {
    const handledBulk = await handleBulkKitCustodyFlow({
      config: CONFIG,
      rawText: trimmed,
      intentObj: bulkKitIntent,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (handledBulk) return;
  }

  if (detectColdInstallKitSignoffIntent(trimmed)) {
    const signedOff = await handleInstallKitVoiceOrVideoSignoff({
      config: CONFIG,
      audioBuffer,
      mimeType: audioMimeType,
      transcriptHint: trimmed,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (signedOff) return;
  }

  if (detectInstallKitBomCheckIntent(trimmed)) {
    const kitRes = await handleAdditiveInstallKitBomCheck({
      config: CONFIG,
      rawText: trimmed,
      allSites,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (kitRes?.handled) return;
  }

  // 9F. Natural Weather Hold Clearance ("wind died down", "slab is dry now")
  if (detectWeatherHoldClearanceIntent(trimmed)) {
    const clearedWeather = await handleNaturalWeatherHoldClearance({
      config: CONFIG,
      rawText: trimmed,
      allSites,
      boundSite: site,
      lookupMaps,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (clearedWeather) return;
  }

  // 9G. Sales Funnel Archive / Restore ("archive Riverdale court — deal fell through")
  if (detectArchiveOrLostDealIntent(trimmed)) {
    if (!hasSupervisorAccess && !hasFinanceAccess) {
      return await dM(dispatchTarget, '🔒 Archiving or restoring pipeline opportunities requires *Executive Leadership*, *Supervisor*, or *Sales* access.');
    }
    const archived = await archiveOrMarkLostSiteOpportunity({
      config: CONFIG,
      rawText: trimmed,
      allSites,
      boundSite: site,
      lookupMaps,
      callerIdentity,
      dispatchTarget
    });
    if (archived) return;
  }

  // 9H. 5-Day / 3-Person Crew Scheduling & 2027 Crew Capacity Forecast
  if (detectScheduleOrCrewForecastIntent(trimmed)) {
    const freshSites = await getCachedSites(true);
    return await dM(dispatchTarget, buildInstallationScheduleAndForecastCard(freshSites));
  }

  // 9I. Staged Contact-Card & Conversational Subscriber Assignment
  const subOutcome = await trySiteNoteBackedSubscriberFlow({
    instructionText: trimmed,
    speakerPhone,
    dispatchTarget,
    callerIdentity,
    allSites,
    allContacts,
    lookupMaps,
    isAuthorized: hasSupervisorAccess
  });
  if (subOutcome?.handled) return;

  // 9J. Ambient @Mention Direct Relay (@FirstName or @SiteName)
  const mentionOutcome = await handleAmbientMentionRouting(
    CONFIG,
    trimmed,
    callerIdentity,
    speakerPhone,
    dispatchTarget,
    allWorkers,
    allSites,
    lookupMaps
  );
  if (mentionOutcome?.handled) return;

  // 9K. Conversational Multi-Court Site Creation ("Create two new court sites...")
  if (detectConversationalSiteCreationIntent(trimmed)) {
    return await handleConversationalSiteCreation({
      config: CONFIG,
      rawText: trimmed,
      audioBuffer,
      mimeType: audioMimeType,
      allSites,
      callerIdentity,
      speakerPhone,
      dispatchTarget,
      isAuthorized: hasSupervisorAccess,
      sourceTag: isAudioMsg ? 'VOICE SITE CREATE' : 'TEXT SITE CREATE'
    });
  }

  // 9L. Role-Scoped Executive / Bookkeeping / iNOC Report Requests
  if (/\b(?:field\s+report|fab(?:rication)?\s+report|inoc\s+brief|bookkeeping\s+digest|month[-\s]*end\s+inventory|weekly\s+payout\s+digest)\b/i.test(lower)) {
    return await handleRoleScopedReportRequest(CONFIG, trimmed, callerIdentity, isMasterAdmin, dispatchTarget);
  }

  // 9M. Executive QuickBooks Online AR / Aging Query
  if (detectQboExecutiveQueryIntent(trimmed)) {
    if (!hasFinanceAccess) {
      return await dM(dispatchTarget, '⚠️ Access Denied. QuickBooks financial analytics require Executive Leadership, Finance, or Sales roles.');
    }
    return await routeFinanceQboActionToModule({
      config: CONFIG,
      rawText: trimmed,
      triage: null,
      callerIdentity,
      dispatchTarget,
      dM,
      sendButtonsWithConfig
    });
  }

  // 9N. Field Substrate / Concrete Blocker Hold
  if (detectFieldSubstrateOrBlockerReport(trimmed)) {
    return await handleFieldBlockerOrProgressReport(
      CONFIG,
      null,
      trimmed,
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

  // 10. GEMINI UNIFIED NATURAL LANGUAGE INTENT TRIAGE
  const triage = await runUnifiedConversationalTriage(CONFIG, trimmed, allSites, site);
  const intent = String(triage?.intent || 'PASSIVE_CHITCHAT').toUpperCase();
  const siteHint = triage?.referenced_site_name || null;

  console.log('[Intent Router] ' + (callerIdentity.name) + ' -> ' + intent + (siteHint ? (' (' + siteHint + ')') : ''));

  switch (intent) {
    case 'RENT_PAYMENT': {
      if (finance && typeof finance.handleConversationalRentPayment === 'function') {
        const rentOut = await finance.handleConversationalRentPayment(
          CONFIG,
          triage?.transcript_en || trimmed,
          dispatchTarget,
          dM,
          sendButtonsWithConfig,
          callerIdentity,
          airtableWriteWithAutoDrop
        );
        if (rentOut && rentOut.handled) return;
      }
      return await dM(dispatchTarget, '🏠 Rent payment noted — include the month and method (e.g., *"$800 rent e-transfer for January"*) to generate your QBO SalesReceipt and PDF voucher.');
    }

    case 'PAYROLL_SUBMISSION': {
      const aiHours = Number(triage?.structured_payload?.hours_claimed);
      if (Number.isFinite(aiHours) && aiHours > 0 && aiHours <= 115) {
        if (finance && typeof finance.stageWeeklyHoursPayout === 'function' && worker) {
          const stagedPdfBatch = await finance.stageWeeklyHoursPayout(CONFIG, {
            worker,
            reportedHours: aiHours,
            rawMessage: triage?.transcript_en || trimmed,
            executivePhone: CONFIG.meta.targetVerifiedPhone,
            workerDispatchTarget: dispatchTarget,
            sendWhatsAppMessage: dM,
            sendWhatsAppButtons: sendButtonsWithConfig
          });
          if (stagedPdfBatch) return;
        }
        return await handleWeeklyHoursSubmission(
          CONFIG,
          worker,
          callerIdentity,
          aiHours,
          triage?.transcript_en || trimmed,
          dispatchTarget,
          dM,
          dB
        );
      }

      const aiUnitsRaw = Number(triage?.structured_payload?.install_units);
      const isHalfHint = /\b(?:half|50%|0\.5|partial|medio)\b/i.test(trimmed);
      const resolvedUnits = (Number.isFinite(aiUnitsRaw) && aiUnitsRaw > 0)
        ? aiUnitsRaw
        : (isHalfHint ? 0.5 : 1);

      return await handleEarlyCourtPayoutRequest(
        CONFIG,
        worker,
        callerIdentity,
        {
          rawText: triage?.transcript_en || trimmed,
          kind: resolvedUnits === 0.5 ? 'HALF_COURT_DRAW' : 'FULL_COURT_INSTALL',
          installUnits: resolvedUnits,
          fraction: resolvedUnits
        },
        allSites,
        lookupMaps,
        dispatchTarget,
        dM,
        dB
      );
    }

    case 'NAVIGATION_QUERY':
      return await sendSiteDirectionsCard(CONFIG, trimmed, siteHint, allSites, site, lookupMaps, dispatchTarget);

    case 'COURT_SPECS_QUERY':
      return await handleCourtSpecsQuery(CONFIG, trimmed, siteHint, site, dispatchTarget);

    case 'LEDGER_QUERY':
      return await executeLedgerQuery(CONFIG, trimmed, dispatchTarget);

    case 'READINESS_QUERY': {
      const targetName = siteHint || (site ? getSiteDisplayName(site) : trimmed);
      return await evaluateVirtualSiteReadiness(CONFIG, targetName, dispatchTarget);
    }

    case 'ORACLE_ENGINEERING_QUERY': {
      if (oracle && typeof oracle.queryOracle === 'function') {
        const answer = await oracle.queryOracle(CONFIG, trimmed, getActiveOracleURIs(), site);
        if (answer) {
          return await dM(dispatchTarget, answer);
        }
      }
      if (oracle && typeof oracle.answerTechnicalQuestion === 'function') {
        const answer = await oracle.answerTechnicalQuestion(CONFIG, trimmed, getActiveOracleURIs(), site);
        if (answer) {
          return await dM(dispatchTarget, answer);
        }
      }
      return await dM(dispatchTarget, '📘 Oracle engineering blueprints are syncing—try `/refresh` or re-ask your spec question in a moment.');
    }

    case 'LOGISTICS_DISPATCH':
      return await dispatchLogisticsSwarmBroadcast({
        triage,
        rawText: trimmed,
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

    case 'RETURNABLES_PICKUP':
      return await handleReturnablesPickupFlow(
        triage,
        trimmed,
        allSites,
        site,
        lookupMaps,
        callerIdentity,
        dispatchTarget,
        dM
      );

    case 'MAINTENANCE_TICKET':
      return await handleMaintenanceTicketCreation(
        CONFIG,
        triage,
        trimmed,
        allSites,
        site,
        lookupMaps,
        callerIdentity,
        worker,
        speakerPhone,
        dispatchTarget,
        dM
      );

    case 'SUPPLIER_STEEL_DISPATCH':
    case 'SUPPLIER_CRATE_READY':
      return await handleSupplierPipelineIntent({
        intent,
        triage,
        rawText: trimmed,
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

    case 'INVENTORY_QUERY': {
      if (inventory && typeof inventory.handleInventoryMessage === 'function') {
        return await inventory.handleInventoryMessage(CONFIG, trimmed, callerIdentity, dispatchTarget, dM, airtableWriteWithAutoDrop);
      }
      if (inventory && typeof inventory.handleInventoryQuery === 'function') {
        return await inventory.handleInventoryQuery(CONFIG, trimmed, dispatchTarget, dM);
      }
      return await executeLedgerQuery(CONFIG, trimmed, dispatchTarget);
    }

    case 'EQUIPMENT_QUERY': {
      if (inventory && typeof inventory.handleEquipmentMessage === 'function') {
        return await inventory.handleEquipmentMessage(CONFIG, trimmed, site, callerIdentity, dispatchTarget, dM, airtableWriteWithAutoDrop);
      }
      if (inventory && typeof inventory.handleEquipmentQuery === 'function') {
        return await inventory.handleEquipmentQuery(CONFIG, trimmed, dispatchTarget, dM);
      }
      return await executeLedgerQuery(CONFIG, trimmed, dispatchTarget);
    }

    case 'QBO_FINANCE_ACTION': {
      // Safety net: if a non-Finance field worker is asking to get paid, route to Payroll
      if (
        !hasFinanceAccess &&
        /\b(?:pay|payment|payout|money|draw|advance|hours|install(?:ation)?|share)\b/i.test(trimmed) &&
        !/\b(?:create\s+estimate|email\s+invoice|send\s+invoice|client\s+invoice|ar\s+aging|p\s*&\s*l)\b/i.test(trimmed)
      ) {
        const isHalfFallback = /\b(?:half|50%|0\.5|partial|medio)\b/i.test(trimmed);
        return await handleEarlyCourtPayoutRequest(
          CONFIG,
          worker,
          callerIdentity,
          {
            rawText: triage?.transcript_en || trimmed,
            kind: isHalfFallback ? 'HALF_COURT_DRAW' : 'FULL_COURT_INSTALL',
            installUnits: isHalfFallback ? 0.5 : 1,
            fraction: isHalfFallback ? 0.5 : 1
          },
          allSites,
          lookupMaps,
          dispatchTarget,
          dM,
          dB
        );
      }

      if (!hasFinanceAccess) {
        return await dM(
          dispatchTarget,
          '⚠️ Access Denied. Customer invoicing and QuickBooks AR operations require Executive Leadership, Finance, or Sales roles.'
        );
      }

      return await routeFinanceQboActionToModule({
        config: CONFIG,
        rawText: trimmed,
        triage,
        callerIdentity,
        dispatchTarget,
        dM,
        sendButtonsWithConfig
      });
    }

    case 'FIELD_BLOCKER':
      return await handleFieldBlockerOrProgressReport(
        CONFIG,
        triage,
        trimmed,
        allSites,
        site,
        lookupMaps,
        callerIdentity,
        worker,
        speakerPhone,
        dispatchTarget,
        allWorkers
      );

    case 'DYNAMIC_SITE_UPDATE':
      return await handleDynamicSiteUpdate({
        config: CONFIG,
        rawText: trimmed,
        triage,
        allSites,
        boundSite: site,
        lookupMaps,
        callerIdentity,
        dispatchTarget,
        sourceTag: isAudioMsg ? 'VOICE UPDATE' : 'TEXT UPDATE'
      });

    default: {
      if (trimmed.length >= 18 && !/^(hi|hello|hey|ok|okay|thanks|thank you|good morning|morning|sounds good|got it|copy|roger)\b/i.test(trimmed)) {
        storePassiveDarkMatterNote(
          CONFIG,
          trimmed,
          callerIdentity.name,
          site ? getSiteDisplayName(site) : 'Team Pulse'
        ).catch(() => {});
      }
      const greeting = /^(hi|hello|hey|good morning|morning)\b/i.test(trimmed)
        ? ('👋 Morning ' + (callerIdentity.name.split(/\s+/)[0]) + '! ' + (site ? ('Bound to *' + getSiteDisplayName(site) + '*. ') : '') + 'Send a pin, site video, kit sign-off, hours, or question anytime.')
        : ('👍 Got it, ' + (callerIdentity.name.split(/\s+/)[0]) + ' — logged to Titan Pulse.');
      return await dM(dispatchTarget, greeting);
    }
  }
}

// ====================================================================
// 4D. NATIVE META GRAPH WEBHOOK INGRESS (POST /webhook)
// ====================================================================

function verifyMetaWebhookSignatureIfConfigured(req) {
  try {
    if (!CONFIG.meta.appSecret) return true;
    const sigHeader = String(req.headers['x-hub-signature-256'] || '').trim();
    if (!sigHeader || !req.rawBody) return true;
    const expected = 'sha256=' + crypto.createHmac('sha256', CONFIG.meta.appSecret).update(req.rawBody).digest('hex');
    if (sigHeader.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(sigHeader), Buffer.from(expected));
  } catch (err) {
    console.warn('[Webhook Signature Warning]:', err.message);
    return true;
  }
}

app.post('/webhook', (req, res) => {
  if (!verifyMetaWebhookSignatureIfConfigured(req)) {
    console.warn('[Meta Webhook] Rejected invalid X-Hub-Signature-256.');
    return res.sendStatus(403);
  }

  res.sendStatus(200);

  setImmediate(async () => {
    try {
      const body = req.body;
      if (!body || body.object !== 'whatsapp_business_account') return;

      const entries = Array.isArray(body.entry) ? body.entry : [];
      const displayBotPhone = String(CONFIG.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');

      for (const entry of entries) {
        const changes = Array.isArray(entry.changes) ? entry.changes : [];
        for (const change of changes) {
          const val = change.value || {};

          if (Array.isArray(val.statuses) && val.statuses.length > 0) {
            for (const st of val.statuses) {
              recordMetaDeliveryStatus(st);
              if (
                String(st?.status || '').toLowerCase() === 'failed' &&
                st?.id &&
                !outboundMessagePayloadsByWamid.has(String(st.id).trim()) &&
                whatsapp &&
                typeof whatsapp.handleAsyncDeliveryFailureReplay === 'function'
              ) {
                whatsapp.handleAsyncDeliveryFailureReplay(CONFIG, st).catch(() => {});
              }
            }
          }

          const messages = Array.isArray(val.messages) ? val.messages : [];
          if (messages.length === 0) continue;

          for (const message of messages) {
            const messageId = String(message.id || '').trim();
            if (!messageId) continue;

            const now = Date.now();
            for (const [k, ts] of processedMessageIds.entries()) {
              if (now - ts > DEDUP_TTL_MS) processedMessageIds.delete(k);
            }
            if (processedMessageIds.has(messageId)) continue;
            processedMessageIds.set(messageId, now);

            const rawFrom = String(message.from || '').replace(/\D/g, '');
            const speakerPhone = rawFrom.length === 10 ? ('1' + rawFrom) : rawFrom;
            if (!speakerPhone || speakerPhone === displayBotPhone) continue;

            const dispatchTarget = speakerPhone;

            if (whatsapp && typeof whatsapp.recordInboundWindowOpen === 'function') {
              whatsapp.recordInboundWindowOpen(CONFIG, speakerPhone).catch(() => {});
            } else if (whatsapp && typeof whatsapp.recordInboundWindowActivity === 'function') {
              whatsapp.recordInboundWindowActivity(CONFIG, speakerPhone).catch(() => {});
            } else if (whatsapp && typeof whatsapp.markWindowOpen === 'function') {
              try { whatsapp.markWindowOpen(speakerPhone); } catch (e) {}
            }

            const [allSites, allWorkers, allContacts] = await Promise.all([
              getCachedSites(false),
              getCachedWorkers(false),
              getCachedContacts(false)
            ]);
            const lookupMaps = buildRecordLookupMaps(allSites, allWorkers, allContacts);

            const worker = (Array.isArray(allWorkers) ? allWorkers : []).find(w => {
              if (!w?.fields || w.fields['Active'] === false) return false;
              const rawNum = String(
                w.fields['WhatsApp Number'] ||
                w.fields['Phone E164'] ||
                w.fields['Phone'] ||
                w.fields['Mobile'] ||
                ''
              ).replace(/\D/g, '');
              if (!rawNum || rawNum.length < 10) return false;
              const norm = rawNum.length === 10 ? ('1' + rawNum) : rawNum;
              return norm === speakerPhone || norm.slice(-10) === speakerPhone.slice(-10);
            }) || null;

            if (!worker && speakerPhone !== CONFIG.meta.targetVerifiedPhone) {
              await handleExternalSubscriberReply(message, speakerPhone, dispatchTarget, allSites, allContacts, allWorkers);
              continue;
            }

            const rawRoles = worker?.fields?.['Role'];
            const rolesList = Array.isArray(rawRoles)
              ? rawRoles.map(r => String(r || '').trim()).filter(Boolean)
              : String(rawRoles || '').split(',').map(r => r.trim()).filter(Boolean);
            const rolesLower = rolesList.map(r => r.toLowerCase());

            const isMasterAdmin =
              speakerPhone === CONFIG.meta.targetVerifiedPhone ||
              rolesLower.some(r => r.includes('executive leadership'));
            const hasPayrollAccess =
              speakerPhone === CONFIG.meta.targetVerifiedPhone ||
              rolesLower.some(r => r.includes('payroll'));
            const hasFinanceAccess =
              isMasterAdmin ||
              hasPayrollAccess ||
              rolesLower.some(r => r.includes('finance') || r.includes('sales') || r.includes('bookkeep'));
            const hasSupervisorAccess =
              isMasterAdmin ||
              rolesLower.some(r => r.includes('supervisor') || r.includes('inoc') || r.includes('sales'));

            const callerIdentity = {
              name: String(worker?.fields?.['Full Name'] || (speakerPhone === CONFIG.meta.targetVerifiedPhone ? 'Bob Burk' : ('+' + speakerPhone))).trim(),
              phone: speakerPhone,
              roles: rolesList,
              language: String(worker?.fields?.['Language'] || 'English').trim(),
              workerRecord: worker
            };

            const boundSiteId = await recoverPersistedSiteForWorker(allSites, worker, callerIdentity, speakerPhone, dispatchTarget);
            const site = boundSiteId ? (allSites.find(s => s.id === boundSiteId) || null) : null;

            const interactiveButtonId =
              message.interactive?.button_reply?.id ||
              message.interactive?.list_reply?.id ||
              null;

            const ctx = {
              message,
              messageId,
              interactiveButtonId,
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
              isMasterAdmin,
              hasPayrollAccess,
              hasFinanceAccess,
              hasSupervisorAccess
            };

            if (message.type === 'contacts' || Array.isArray(message.contacts)) {
              await handleContactCardSubscriberFlow({
                waMessage: message,
                instructionText: '',
                speakerPhone,
                dispatchTarget,
                callerIdentity,
                allSites,
                allContacts,
                lookupMaps,
                isAuthorized: hasSupervisorAccess
              });
              continue;
            }

            if (message.type === 'interactive' && interactiveButtonId) {
              const handledBtn = await handleWebhookInteractiveAction(ctx);
              if (handledBtn) continue;
            }

            if (message.type === 'location') {
              await handleWebhookLocationPin(ctx);
              continue;
            }

            if (message.type === 'image' || message.type === 'video') {
              await handleWebhookVisualMediaBurst(ctx);
              continue;
            }

            if (message.type === 'audio' || message.type === 'voice' || message.type === 'text') {
              await handleWebhookVoiceAndText(ctx);
              continue;
            }

            console.log('[Meta Webhook] Unhandled message type "' + message.type + '" from ' + speakerPhone);
          }
        }
      }
    } catch (webhookErr) {
      console.error('[Meta Webhook Processing Error]:', webhookErr.message, webhookErr.stack || '');
    }
  });
});
// === END OF CHUNK 13 OF 14 ===
// === START OF CHUNK 14 OF 14 ===
// ====================================================================
// 5. DIRECT META WABA / MAID-v25 COLD TEMPLATE ENGINE, BRIDGE & 131053 GUARD
// ====================================================================

const wabaTemplateCache = {
  templates: [],
  fetchedAtMs: 0,
  ttlMs: 10 * 60 * 1000
};

const cachedMetaHeroMediaIdsByKey = new Map();
const outboundImageTemplatePayloadsByWamid = new Map();

function sanitizeMetaTemplateParam(rawVal, fallback = 'Bounce Padel', maxLen = 420) {
  const cleaned = String(rawVal || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? (cleaned.slice(0, maxLen - 1).trim() + '…') : cleaned;
}

function detectValidMetaHeaderImageMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 256) return null;
  if (typeof isImageBufferValidForMetaHeader === 'function' && !isImageBufferValidForMetaHeader(buf)) {
    return null;
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  return null;
}

function isStaticHttpsHeroUrl(u) {
  if (typeof u !== 'string') return false;
  const trimmed = u.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  if (/\.(?:mp4|mov|ogg|mp3|webm|pdf)(?:\?|$)/i.test(trimmed)) return false;
  return true;
}

function extractStaticImageFromAirtableField(rawVal) {
  if (!rawVal) return null;
  if (Array.isArray(rawVal)) {
    for (let i = rawVal.length - 1; i >= 0; i--) {
      const entry = rawVal[i];
      const u = typeof entry === 'string' ? entry : (entry?.thumbnails?.large?.url || entry?.url || '');
      if (isStaticHttpsHeroUrl(u)) return String(u).trim();
    }
    return null;
  }
  const tokens = String(rawVal).split(/[\s,\n]+/).map(s => s.trim()).filter(Boolean);
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (isStaticHttpsHeroUrl(tokens[i])) return tokens[i];
  }
  return null;
}

async function resolveBestHeroMediaForSite(config, explicitImageUrl = null, targetSite = null, explicitBuffer = null) {
  const cfg = config || CONFIG;
  let heroBuffer = detectValidMetaHeaderImageMime(explicitBuffer) ? explicitBuffer : null;
  let heroUrl = isStaticHttpsHeroUrl(explicitImageUrl) ? explicitImageUrl.trim() : null;

  if (targetSite?.id && latestSiteBatchHeroUrls.has(targetSite.id)) {
    const cachedBatchHero = latestSiteBatchHeroUrls.get(targetSite.id);
    if (!heroBuffer && detectValidMetaHeaderImageMime(cachedBatchHero?.jpegBuffer)) {
      heroBuffer = cachedBatchHero.jpegBuffer;
    }
    if (!heroUrl && isStaticHttpsHeroUrl(cachedBatchHero?.imageUrl)) {
      heroUrl = cachedBatchHero.imageUrl.trim();
    }
  }

  if (!heroUrl && targetSite?.fields) {
    heroUrl = extractStaticImageFromAirtableField(targetSite.fields['Latest Video Link']);
  }

  if (!heroUrl && isStaticHttpsHeroUrl(cfg?.meta?.defaultHeroImageUrl)) {
    heroUrl = cfg.meta.defaultHeroImageUrl.trim();
  }

  return { heroBuffer, heroUrl };
}

/**
 * Uploads verified >=100x100 JPEG/PNG bytes directly to Meta Graph v25.0 `/{phoneNumberId}/media`
 * WITH `messaging_account_id` in the multipart body (using deterministic `whatsapp.postRawHttpsBuffer`
 * or `fetch` fallback), guaranteeing multi-WABA System User tokens bind media to the phone-owning WABA.
 */
async function uploadBufferToMetaMediaId(config, bufferOrNull, mimeType = 'image/png', filename = 'court_update.png', remoteImageUrl = null, owningWabaId = null) {
  const cfg = config || CONFIG;
  try {
    const phoneNumberId = cleanEnv(cfg?.meta?.phoneNumberId);
    const accessToken = cleanEnv(cfg?.meta?.accessToken);
    const wabaId = cleanEnv(owningWabaId || cfg?.meta?.wabaId);
    if (!phoneNumberId || !accessToken) return null;

    const cleanUrl = String(remoteImageUrl || '').trim();
    const cacheKey = (!Buffer.isBuffer(bufferOrNull) && cleanUrl)
      ? ((wabaId || 'std') + '::' + cleanUrl)
      : null;

    if (cacheKey && cachedMetaHeroMediaIdsByKey.has(cacheKey)) {
      const hit = cachedMetaHeroMediaIdsByKey.get(cacheKey);
      if (Date.now() - hit.createdAtMs < 20 * 60 * 1000) {
        return hit.mediaId;
      }
      cachedMetaHeroMediaIdsByKey.delete(cacheKey);
    }

    let imgBuf = Buffer.isBuffer(bufferOrNull) ? bufferOrNull : null;
    let resolvedMime = detectValidMetaHeaderImageMime(imgBuf);
    if (!resolvedMime) imgBuf = null;

    if (!imgBuf && isStaticHttpsHeroUrl(cleanUrl)) {
      try {
        const dlRes = await fetchWithExponentialBackoff(cleanUrl, {
          headers: { 'User-Agent': 'TitanOS/6.5.2', 'Accept': 'image/jpeg,image/png' }
        }, 1, 14000);
        if (dlRes && dlRes.ok) {
          const arr = await dlRes.arrayBuffer();
          const dlBuf = arr ? Buffer.from(arr) : null;
          const dlMime = detectValidMetaHeaderImageMime(dlBuf);
          if (dlMime) {
            imgBuf = dlBuf;
            resolvedMime = dlMime;
          }
        }
      } catch (dlErr) {
        console.warn('[Meta Media Download Warning]:', dlErr.message);
      }
    }

    if (!imgBuf || !resolvedMime) {
      imgBuf = generateValidBouncePadelBannerPngBuffer(600, 315);
      resolvedMime = 'image/png';
    }
    if (!imgBuf) return null;

    const ext = resolvedMime === 'image/png' ? 'png' : 'jpg';
    const safeFile = filename && /\.(png|jpe?g)$/i.test(filename) ? filename : ('court_update.' + ext);
    const v25Base = String(cfg?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
    const cfgBase = String(cfg?.meta?.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');

    const uploadTargets = [
      ...(wabaId ? [{ label: 'v25+MAID', url: (v25Base + '/' + phoneNumberId + '/media'), includeMaid: true }] : []),
      { label: 'v25', url: (v25Base + '/' + phoneNumberId + '/media'), includeMaid: false },
      { label: 'cfg', url: (cfgBase + '/' + phoneNumberId + '/media'), includeMaid: false }
    ];

    for (const ep of uploadTargets) {
      try {
        const boundary = '----TitanMetaMedia' + crypto.randomUUID().replace(/-/g, '');
        let formHead =
          '--' + boundary + '\r\n' +
          'Content-Disposition: form-data; name="messaging_product"\r\n\r\n' +
          'whatsapp\r\n';

        if (ep.includeMaid && wabaId) {
          formHead +=
            '--' + boundary + '\r\n' +
            'Content-Disposition: form-data; name="messaging_account_id"\r\n\r\n' +
            wabaId + '\r\n';
        }

        formHead +=
          '--' + boundary + '\r\n' +
          'Content-Disposition: form-data; name="type"\r\n\r\n' +
          resolvedMime + '\r\n' +
          '--' + boundary + '\r\n' +
          'Content-Disposition: form-data; name="file"; filename="' + safeFile + '"\r\n' +
          'Content-Type: ' + resolvedMime + '\r\n\r\n';

        const multipartBuf = Buffer.concat([
          Buffer.from(formHead, 'utf8'),
          imgBuf,
          Buffer.from('\r\n--' + boundary + '--\r\n', 'utf8')
        ]);

        let parsedJson = null;
        if (whatsapp && typeof whatsapp.postRawHttpsBuffer === 'function') {
          const rawRes = await whatsapp.postRawHttpsBuffer(
            ep.url,
            {
              'Authorization': 'Bearer ' + accessToken,
              'Content-Type': 'multipart/form-data; boundary=' + boundary
            },
            multipartBuf,
            20000
          );
          if (rawRes && rawRes.ok) {
            parsedJson = JSON.parse(rawRes.bodyText || '{}');
          } else {
            console.warn('[Meta Media Upload] [' + ep.label + '] HTTP ' + (rawRes ? rawRes.status : 'NET') + ': ' + String(rawRes?.bodyText || '').slice(0, 160));
          }
        } else {
          const upRes = await fetchWithExponentialBackoff(ep.url, {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + accessToken,
              'Content-Type': 'multipart/form-data; boundary=' + boundary
            },
            body: multipartBuf
          }, 1, 20000);
          if (upRes && upRes.ok) {
            parsedJson = await upRes.json().catch(() => ({}));
          }
        }

        const mediaId = parsedJson?.id ? String(parsedJson.id).trim() : null;
        if (mediaId) {
          if (cacheKey) {
            cachedMetaHeroMediaIdsByKey.set(cacheKey, { mediaId, createdAtMs: Date.now() });
          }
          console.log('[Meta Media Upload] [' + ep.label + '] Uploaded ' + resolvedMime + ' (' + imgBuf.length + 'B) -> media_id=' + mediaId);
          return mediaId;
        }
      } catch (epErr) {
        console.warn('[Meta Media Upload] [' + ep.label + '] Exception:', epErr.message);
      }
    }
  } catch (err) {
    console.warn('[Meta Media Upload Exception]:', err.message);
  }
  return null;
}

function inspectTemplateShape(templateObj = {}) {
  const comps = Array.isArray(templateObj?.components) ? templateObj.components : [];
  const headerComp = comps.find(c => String(c?.type || '').toUpperCase() === 'HEADER') || null;
  const bodyComp = comps.find(c => String(c?.type || '').toUpperCase() === 'BODY') || null;

  const headerFormat = headerComp ? String(headerComp.format || 'NONE').toUpperCase() : 'NONE';
  const bodyText = String(bodyComp?.text || '');
  const headerText = String(headerComp?.text || '');

  const numMatches = [...bodyText.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map(m => parseInt(m[1], 10));
  const namedMatches = [...bodyText.matchAll(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g)].map(m => m[1]);
  const uniqueNamed = [...new Set(namedMatches)];
  const bodyParamCount = numMatches.length > 0
    ? Math.max(...numMatches)
    : uniqueNamed.length;

  const hdrNumMatches = [...headerText.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map(m => parseInt(m[1], 10));
  const hdrNamedMatches = [...headerText.matchAll(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g)].map(m => m[1]);
  const textHeaderParamCount = headerFormat === 'TEXT'
    ? (hdrNumMatches.length > 0 ? Math.max(...hdrNumMatches) : [...new Set(hdrNamedMatches)].length)
    : 0;

  const parameterFormat = String(
    templateObj?.parameter_format || (uniqueNamed.length > 0 ? 'NAMED' : 'POSITIONAL')
  ).toUpperCase();

  return {
    id: String(templateObj?.id || '').trim(),
    name: String(templateObj?.name || '').trim(),
    language: String(templateObj?.language || 'en').trim(),
    status: String(templateObj?.status || 'UNKNOWN').trim().toUpperCase(),
    category: String(templateObj?.category || 'UTILITY').trim().toUpperCase(),
    parameterFormat,
    namedParams: uniqueNamed,
    headerNamedParams: [...new Set(hdrNamedMatches)],
    headerFormat,
    hasImageHeader: headerFormat === 'IMAGE',
    hasTextHeader: headerFormat === 'TEXT',
    textHeaderParamCount,
    hasUnsupportedMediaHeader: headerFormat === 'VIDEO' || headerFormat === 'DOCUMENT',
    bodyParamCount
  };
}

async function fetchApprovedWabaTemplatesDirect(config, forceRefresh = false) {
  const cfg = config || CONFIG;
  const now = Date.now();
  if (!forceRefresh && wabaTemplateCache.templates.length > 0 && (now - wabaTemplateCache.fetchedAtMs <= wabaTemplateCache.ttlMs)) {
    return wabaTemplateCache.templates;
  }
  const wabaId = cleanEnv(cfg?.meta?.wabaId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);
  if (!accessToken || !wabaId) {
    return wabaTemplateCache.templates;
  }

  try {
    const base = String(cfg.meta.graphV25ApiUrl || cfg.meta.graphApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
    const url = (
      base + '/' + encodeURIComponent(wabaId) +
      '/message_templates?fields=id,name,status,category,language,parameter_format,components&limit=100'
    );
    const res = await fetchWithExponentialBackoff(url, {
      method: 'GET',
      headers: { 'Authorization': ('Bearer ' + accessToken) }
    }, 1, 15000);

    if (!res || !res.ok) {
      return wabaTemplateCache.templates;
    }

    const data = await res.json().catch(() => ({}));
    const list = Array.isArray(data?.data) ? data.data : [];
    wabaTemplateCache.templates = list;
    wabaTemplateCache.fetchedAtMs = now;
    return list;
  } catch (err) {
    console.warn('[WABA Templates Fetch Warning]:', err.message);
    return wabaTemplateCache.templates;
  }
}

function getApprovedParsedTemplatesFromList(rawTemplates = []) {
  return (Array.isArray(rawTemplates) ? rawTemplates : [])
    .map(inspectTemplateShape)
    .filter(t => {
      const isApproved = t.status.startsWith('APPROVED') || t.status === 'ACTIVE';
      return Boolean(t.name && isApproved && !t.hasUnsupportedMediaHeader);
    });
}

function buildOrderedTemplateCandidates(approvedShapes = [], preferredNames = []) {
  const ordered = [];
  const seen = new Set();

  for (const rawPref of preferredNames) {
    const pref = String(rawPref || '').trim().toLowerCase();
    if (!pref) continue;
    for (const tpl of approvedShapes) {
      const key = tpl.name + '::' + tpl.language;
      if (tpl.name.toLowerCase() === pref && !seen.has(key)) {
        seen.add(key);
        ordered.push(tpl);
      }
    }
  }

  for (const tpl of approvedShapes) {
    if (tpl.category === 'AUTHENTICATION' || tpl.name === 'hello_world') continue;
    const key = tpl.name + '::' + tpl.language;
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(tpl);
    }
  }

  return ordered;
}

function buildBodyParametersForShape(shape, fourSlots = [], explicitParams = null) {
  if (Array.isArray(explicitParams) && explicitParams.length === shape.bodyParamCount && shape.parameterFormat !== 'NAMED') {
    return explicitParams.map(val => ({ type: 'text', text: sanitizeMetaTemplateParam(val, 'Bounce Padel', 420) }));
  }

  const courtName = sanitizeMetaTemplateParam(fourSlots[0], 'Bounce Padel Court', 120);
  const phaseLabel = sanitizeMetaTemplateParam(fourSlots[1], 'Milestone Update', 140);
  const progressLabel = sanitizeMetaTemplateParam(fourSlots[2], 'Ready for Play', 120);
  const latestUpdate = sanitizeMetaTemplateParam(fourSlots[3], 'Field verification complete.', 420);

  if (shape.parameterFormat === 'NAMED' && Array.isArray(shape.namedParams) && shape.namedParams.length > 0) {
    return shape.namedParams.map((pName, idx) => {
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

  const count = Number.isInteger(shape.bodyParamCount) ? shape.bodyParamCount : 4;
  if (count <= 0) return [];
  if (count === 1) {
    return [{ type: 'text', text: sanitizeMetaTemplateParam(courtName + ' — ' + phaseLabel + ': ' + latestUpdate, 'Bounce Padel', 480) }];
  }
  if (count === 2) {
    return [
      { type: 'text', text: sanitizeMetaTemplateParam(courtName + ' (' + phaseLabel + ')', 'Bounce Padel', 160) },
      { type: 'text', text: latestUpdate }
    ];
  }
  if (count === 3) {
    return [
      { type: 'text', text: courtName },
      { type: 'text', text: sanitizeMetaTemplateParam(phaseLabel + ' (' + progressLabel + ') — ' + latestUpdate, 'Update', 420) },
      { type: 'text', text: progressLabel }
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

/**
 * Core Multi-WABA Safe Template Sender:
 * Sends via Meta Graph `v25.0` WITH `messaging_account_id: wabaId` (`MAID-v25`), falling back across
 * `v22.0` + MAID and standard `v21.0`, probing `media_id` -> `image_link` and exact WABA locales (`en`, `en_US`).
 */
async function postApprovedTemplateMaidAware(config, recipientPhone, shape, slotsObj = {}) {
  const cfg = config || CONFIG;
  const cleanRecipient = whatsapp && typeof whatsapp.normalizeE164Phone === 'function'
    ? whatsapp.normalizeE164Phone(recipientPhone)
    : String(recipientPhone || '').replace(/\D/g, '');
  const phoneNumberId = cleanEnv(cfg?.meta?.phoneNumberId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);
  const wabaId = cleanEnv(slotsObj.owningWabaId || cfg?.meta?.wabaId);

  if (!cleanRecipient || !phoneNumberId || !accessToken) {
    return { ok: false, reason: 'Missing Meta credentials or recipient phone' };
  }

  const v25Base = String(cfg?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
  const v22Base = 'https://graph.facebook.com/v22.0';
  const cfgBase = String(cfg?.meta?.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');

  const courtName = sanitizeMetaTemplateParam(slotsObj.courtName, 'Bounce Padel Court', 120);
  const phaseLabel = sanitizeMetaTemplateParam(slotsObj.phaseLabel, 'Maintenance Complete', 140);
  const progressLabel = sanitizeMetaTemplateParam(slotsObj.progressLabel, 'Ready for Play', 120);
  const latestUpdate = sanitizeMetaTemplateParam(slotsObj.latestUpdate, 'Scheduled court maintenance is complete and ready for play.', 420);

  const bodyParams = buildBodyParametersForShape(
    shape,
    [courtName, phaseLabel, progressLabel, latestUpdate],
    slotsObj.explicitBodyParams || null
  );

  const headerVariants = [];
  if (shape.hasImageHeader) {
    const { heroBuffer, heroUrl } = await resolveBestHeroMediaForSite(
      cfg,
      slotsObj.heroImageUrl || null,
      slotsObj.targetSite || null,
      slotsObj.heroBuffer || null
    );
    const mediaId = await uploadBufferToMetaMediaId(cfg, heroBuffer, 'image/jpeg', 'court_hero.jpg', heroUrl, wabaId);
    if (mediaId) {
      headerVariants.push({
        label: 'media_id',
        comp: { type: 'header', parameters: [{ type: 'image', image: { id: mediaId } }] }
      });
    }
    if (heroUrl) {
      headerVariants.push({
        label: 'image_link',
        comp: { type: 'header', parameters: [{ type: 'image', image: { link: heroUrl } }] }
      });
    }
  } else if (shape.hasTextHeader && shape.textHeaderParamCount > 0) {
    const hdrParams = [];
    for (let i = 0; i < shape.textHeaderParamCount; i++) {
      const pObj = { type: 'text', text: courtName };
      if (Array.isArray(shape.headerNamedParams) && shape.headerNamedParams[i]) {
        pObj.parameter_name = shape.headerNamedParams[i];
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

  const localeCandidates = [...new Set([
    shape.language || 'en',
    shape.language === 'en' ? 'en_US' : 'en'
  ].filter(Boolean))];

  const transportModes = [];
  if (wabaId) {
    transportModes.push({
      label: 'MAID-v25',
      endpoint: (v25Base + '/' + phoneNumberId + '/messages'),
      includeMaid: true
    });
    transportModes.push({
      label: 'MAID-v22',
      endpoint: (v22Base + '/' + phoneNumberId + '/messages'),
      includeMaid: true
    });
  }
  transportModes.push({
    label: 'STD-v25',
    endpoint: (v25Base + '/' + phoneNumberId + '/messages'),
    includeMaid: false
  });
  if (cfgBase !== v25Base) {
    transportModes.push({
      label: 'STD-cfg',
      endpoint: (cfgBase + '/' + phoneNumberId + '/messages'),
      includeMaid: false
    });
  }

  let lastReason = 'Template rejected by Meta';
  let lastCode = 0;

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
            name: shape.name,
            language: { code: langCode },
            ...(components.length > 0 ? { components } : {})
          }
        };

        try {
          const res = await fetchWithExponentialBackoff(mode.endpoint, {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + accessToken,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          }, 0, 15000);

          if (res && res.ok) {
            const resData = await res.json().catch(() => ({}));
            const wamid = resData?.messages?.[0]?.id || ('tpl_' + Date.now());
            const msgStatus = resData?.messages?.[0]?.message_status || 'accepted';

            recordMetaDeliveryStatus({
              id: wamid,
              recipient_id: cleanRecipient,
              status: ('accepted:' + shape.name)
            });

            if (shape.hasImageHeader && wamid) {
              outboundImageTemplatePayloadsByWamid.set(wamid, {
                recipient: cleanRecipient,
                courtName,
                phaseLabel,
                progressLabel,
                latestUpdate,
                createdAtMs: Date.now()
              });
              for (const [oldWamid, entry] of outboundImageTemplatePayloadsByWamid.entries()) {
                if (Date.now() - entry.createdAtMs > 15 * 60 * 1000) {
                  outboundImageTemplatePayloadsByWamid.delete(oldWamid);
                }
              }
            }

            console.log(
              '[Direct WABA Template] Accepted "' + shape.name + '" [' + langCode +
              ' | ' + mode.label + ' | ' + variant.label + '] to +' + cleanRecipient +
              ' (status=' + msgStatus + ', wamid=' + wamid + ').'
            );

            return {
              ok: true,
              wamid,
              templateName: shape.name,
              language: langCode,
              transportMode: (mode.label + ':' + variant.label),
              messageStatus: msgStatus
            };
          }

          const errTxt = res ? await res.text().catch(() => '') : 'Network error';
          let errCode = 0;
          try {
            const parsed = JSON.parse(errTxt || '{}');
            const mErr = parsed?.error;
            errCode = Number(mErr?.code || 0);
            lastCode = errCode;
            lastReason = mErr
              ? ('Code ' + mErr.code + ' (' + mode.label + '): ' + (mErr.error_data?.details || mErr.error_user_msg || mErr.message))
              : ('HTTP ' + (res ? res.status : 'NET') + ': ' + errTxt.slice(0, 150));
          } catch (e) {
            lastReason = 'HTTP ' + (res ? res.status : 'NET') + ': ' + errTxt.slice(0, 150);
          }

          console.warn('[Direct WABA Template] "' + shape.name + '" [' + langCode + ' | ' + mode.label + ' | ' + variant.label + '] -> ' + lastReason);

          if (
            mode.includeMaid &&
            (errCode === 100 || errCode === 2500 || /messaging_account_id|unknown path|unsupported/i.test(errTxt))
          ) {
            modeUnsupported = true;
            break;
          }

          if (errCode === 132001 || errTxt.includes('132001')) {
            // Try next transport mode (e.g. MAID-v22 or STD) before switching locale
            break;
          } else {
            sawNon132001Error = true;
          }
        } catch (err) {
          lastReason = err.message;
          console.warn('[Direct WABA Template Exception] "' + shape.name + '" [' + langCode + ' | ' + mode.label + ']:', err.message);
        }
      }

      if (modeUnsupported) continue;
    }

    if (sawNon132001Error) break;
  }

  return { ok: false, code: lastCode, reason: lastReason };
}

/**
 * Dispatches an approved Utility/Ops alert template directly over Meta Graph v25.0 + MAID
 * when a team member is outside their 24-hour customer service window (Error 131047 recovery).
 */
async function dispatchColdOpsAlertTemplate(config, recipientPhone, opts = {}) {
  const cfg = config || CONFIG;
  const cleanPhone = whatsapp && typeof whatsapp.normalizeE164Phone === 'function'
    ? whatsapp.normalizeE164Phone(recipientPhone)
    : String(recipientPhone || '').replace(/\D/g, '');
  if (!cleanPhone) return { ok: false, reason: 'Missing recipient phone' };

  try {
    let rawTemplates = await fetchApprovedWabaTemplatesDirect(cfg, false);
    let approvedShapes = getApprovedParsedTemplatesFromList(rawTemplates);
    if (approvedShapes.length === 0) {
      rawTemplates = await fetchApprovedWabaTemplatesDirect(cfg, true);
      approvedShapes = getApprovedParsedTemplatesFromList(rawTemplates);
    }

    const preferredNames = [
      opts.templateName,
      cfg?.meta?.opsAlertTemplateName,
      'titan_ops_alert',
      'court_status_update_v2',
      'court_status_update'
    ].filter(Boolean);

    let candidates = buildOrderedTemplateCandidates(approvedShapes, preferredNames);
    if (candidates.length === 0) {
      candidates = [{
        name: String(opts.templateName || cfg?.meta?.opsAlertTemplateName || 'titan_ops_alert').trim(),
        language: 'en',
        status: 'APPROVED',
        category: 'UTILITY',
        parameterFormat: 'POSITIONAL',
        namedParams: [],
        headerNamedParams: [],
        headerFormat: 'NONE',
        hasImageHeader: false,
        hasTextHeader: false,
        textHeaderParamCount: 0,
        bodyParamCount: 3
      }];
    }

    const alertTitle = sanitizeMetaTemplateParam(opts.alertOrSite, 'Bounce Padel Operations', 120);
    const detailsText = sanitizeMetaTemplateParam(opts.details, 'Actionable field or dispatch update waiting. Reply to open session.', 360);
    const requestedBy = sanitizeMetaTemplateParam(opts.requestedBy, 'Titan OS', 80);

    const failureReasons = [];
    for (const shape of candidates) {
      const isOps3p = shape.name === 'titan_ops_alert' && shape.bodyParamCount === 3;
      const attempt = await postApprovedTemplateMaidAware(cfg, cleanPhone, shape, {
        owningWabaId: cfg?.meta?.wabaId,
        explicitBodyParams: isOps3p ? [alertTitle, detailsText, requestedBy] : null,
        heroBuffer: opts.imageBuffer || null,
        heroImageUrl: opts.imageUrl || null,
        courtName: alertTitle,
        phaseLabel: 'Operations Alert',
        progressLabel: ('From: ' + requestedBy),
        latestUpdate: detailsText
      });

      if (attempt.ok) {
        return {
          ok: true,
          wamid: attempt.wamid,
          templateName: attempt.templateName,
          templateUsed: attempt.templateName,
          language: attempt.language,
          transportMode: attempt.transportMode
        };
      }
      failureReasons.push(shape.name + '[' + shape.language + ']: ' + attempt.reason);
    }

    const combinedErr = failureReasons.join(' | ').slice(0, 340) || 'Ops template rejected by Meta';
    recordMetaDeliveryStatus({
      id: ('sync_fail_ops_' + Date.now() + '_' + cleanPhone.slice(-4)),
      recipient_id: cleanPhone,
      status: 'failed',
      errors: [{ code: 132001, title: combinedErr }]
    });
    return { ok: false, reason: combinedErr };
  } catch (err) {
    console.warn('[dispatchColdOpsAlertTemplate Exception]:', err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Direct Cold Joy Cannon client milestone template dispatcher (`court_status_update_v2`)
 * over Meta Graph v25.0 + `messaging_account_id` (`MAID-v25`), cascading cleanly across all
 * live APPROVED WABA templates (including `titan_ops_alert` if an image template is still propagating).
 */
async function dispatchColdClientTemplate(config, recipientPhone, opts = {}) {
  const cfg = config || CONFIG;
  const cleanPhone = whatsapp && typeof whatsapp.normalizeE164Phone === 'function'
    ? whatsapp.normalizeE164Phone(recipientPhone)
    : String(recipientPhone || '').replace(/\D/g, '');
  if (!cleanPhone) return { ok: false, reason: 'Missing recipient phone' };

  try {
    let rawTemplates = await fetchApprovedWabaTemplatesDirect(cfg, false);
    let approvedShapes = getApprovedParsedTemplatesFromList(rawTemplates);
    if (approvedShapes.length === 0) {
      rawTemplates = await fetchApprovedWabaTemplatesDirect(cfg, true);
      approvedShapes = getApprovedParsedTemplatesFromList(rawTemplates);
    }

    const preferredNames = [
      opts.templateName,
      cfg?.meta?.clientTemplateName,
      ACTIVE_CLIENT_TEMPLATE_NAME,
      'court_status_update_v2',
      'court_status_update',
      'joy_cannon_update',
      'titan_ops_alert'
    ].filter(Boolean);

    let candidates = buildOrderedTemplateCandidates(approvedShapes, preferredNames);
    if (candidates.length === 0) {
      candidates = [{
        name: String(opts.templateName || cfg?.meta?.clientTemplateName || 'court_status_update_v2').trim(),
        language: 'en',
        status: 'APPROVED',
        category: 'UTILITY',
        parameterFormat: 'POSITIONAL',
        namedParams: [],
        headerNamedParams: [],
        headerFormat: 'IMAGE',
        hasImageHeader: true,
        hasTextHeader: false,
        textHeaderParamCount: 0,
        bodyParamCount: 4
      }];
    }

    const matchedSite = opts.targetSite || (
      opts.courtName && Array.isArray(memoryCache.sites)
        ? memoryCache.sites.find(s => getSiteDisplayName(s).toLowerCase() === String(opts.courtName).trim().toLowerCase())
        : null
    );

    const courtName = sanitizeMetaTemplateParam(opts.courtName, 'Bounce Padel Court', 110);
    const phaseLabel = sanitizeMetaTemplateParam(opts.phaseLabel, 'Maintenance Complete', 120);
    const progressLabel = sanitizeMetaTemplateParam(opts.progressLabel, 'Ready for Play', 100);
    const latestUpdate = sanitizeMetaTemplateParam(opts.latestUpdate, 'Scheduled court maintenance is complete and the court is ready for play.', 400);

    const failureReasons = [];
    for (const shape of candidates) {
      const isOps3p = shape.name === 'titan_ops_alert' && shape.bodyParamCount === 3;
      const attempt = await postApprovedTemplateMaidAware(cfg, cleanPhone, shape, {
        owningWabaId: cfg?.meta?.wabaId,
        targetSite: matchedSite || null,
        heroBuffer: opts.heroBuffer || null,
        heroImageUrl: opts.heroImageUrl || opts.imageUrl || null,
        explicitBodyParams: isOps3p
          ? [(courtName + ' — ' + phaseLabel), latestUpdate, 'Bounce Padel']
          : null,
        courtName,
        phaseLabel,
        progressLabel,
        latestUpdate
      });

      if (attempt.ok) {
        return {
          ok: true,
          wamid: attempt.wamid,
          templateName: attempt.templateName,
          templateUsed: attempt.templateName,
          language: attempt.language,
          transportMode: attempt.transportMode
        };
      }
      failureReasons.push(shape.name + '[' + shape.language + ']: ' + attempt.reason);
    }

    const combinedReason = failureReasons.join(' | ').slice(0, 380) || 'All WABA client templates rejected by Meta';
    recordMetaDeliveryStatus({
      id: ('sync_fail_joy_' + Date.now() + '_' + cleanPhone.slice(-4)),
      recipient_id: cleanPhone,
      status: 'failed',
      errors: [{ code: 132001, title: combinedReason }]
    });
    return { ok: false, reason: combinedReason };
  } catch (err) {
    console.warn('[dispatchColdClientTemplate Exception]:', err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * CRITICAL BRIDGE: Wires `whatsapp.js` (`fanOutToSubscribers`, `dispatchPriorityTemplateCascade`,
 * `sendOpsAlertTemplate`, and async `131053` image-transcoder fallback) directly into the
 * Multi-WABA `v25.0 + messaging_account_id` (`MAID-v25`) engine so cold subscriber Joy Cannon
 * dispatches never hit `v21.0` namespace `132001` rejections.
 */
function installDirectWabaTemplateBridgeOnWhatsappModule() {
  if (!whatsapp || whatsapp.__directTemplateBridgeInstalled) return;

  whatsapp.dispatchPriorityTemplateCascade = async (cfg, toTarget, variablesObj = {}, headerImageUrl = null) => {
    const projectName = variablesObj?.projectName || 'Bounce Padel Court';
    const matchedSite = Array.isArray(memoryCache.sites)
      ? memoryCache.sites.find(s => getSiteDisplayName(s).toLowerCase() === String(projectName).trim().toLowerCase())
      : null;

    const res = await dispatchColdClientTemplate(cfg || CONFIG, toTarget, {
      targetSite: matchedSite || null,
      heroImageUrl: headerImageUrl,
      courtName: projectName,
      phaseLabel: variablesObj?.milestoneTitle || 'Milestone Reached',
      progressLabel: variablesObj?.progressStr || 'Ready for Play',
      latestUpdate: variablesObj?.summary || 'Scheduled court maintenance is complete and ready for play.'
    });

    return {
      ok: Boolean(res?.ok),
      reason: res?.reason || null,
      templateUsed: res?.templateName || null,
      wamid: res?.wamid || null
    };
  };

  whatsapp.sendOpsAlertTemplate = async (cfg, toTarget, alertTitle, alertDetails, fallbackImageUrl = null) => {
    const res = await dispatchColdOpsAlertTemplate(cfg || CONFIG, toTarget, {
      alertOrSite: alertTitle,
      details: alertDetails,
      imageUrl: fallbackImageUrl || null,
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
      const has131053 = errs.some(e => Number(e?.code) === 131053 || /131053|media upload/i.test(String(e?.title || e?.message || '')));

      if (has131053 && failedWamid && outboundImageTemplatePayloadsByWamid.has(failedWamid)) {
        const saved = outboundImageTemplatePayloadsByWamid.get(failedWamid);
        outboundImageTemplatePayloadsByWamid.delete(failedWamid);
        console.warn('[131053 Media Self-Healer] Replaying failed IMAGE template ' + failedWamid + ' to +' + saved.recipient + ' via headerless titan_ops_alert...');
        return await dispatchColdOpsAlertTemplate(cfg || CONFIG, saved.recipient, {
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
  console.log('[WABA Template Bridge] Bridged whatsapp.js Joy Cannon & Ops cascades to v25.0 + messaging_account_id (MAID-v25) & 131053 self-healer.');
}

// ====================================================================
// 6. MULTI-WABA PORTFOLIO ALIGNMENT & subscribed_apps AUTO-HEALER
// ====================================================================

async function ensureWabaSubscribedAppsDirect(config, explicitWabaId = null) {
  const cfg = config || CONFIG;
  const wabaId = cleanEnv(explicitWabaId || cfg?.meta?.wabaId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);
  if (!accessToken || !wabaId) return false;

  try {
    const base = String(cfg.meta.graphV25ApiUrl || cfg.meta.graphApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
    const url = (base + '/' + encodeURIComponent(wabaId) + '/subscribed_apps');
    const checkRes = await fetchWithExponentialBackoff(url, {
      method: 'GET',
      headers: { 'Authorization': ('Bearer ' + accessToken) }
    }, 1, 12000);

    if (checkRes && checkRes.ok) {
      const data = await checkRes.json().catch(() => ({}));
      if (Array.isArray(data?.data) && data.data.length > 0) {
        console.log('[Meta WABA] Webhook subscribed_apps verified active for WABA ' + wabaId);
        return true;
      }
    }

    const subRes = await fetchWithExponentialBackoff(url, {
      method: 'POST',
      headers: {
        'Authorization': ('Bearer ' + accessToken),
        'Content-Type': 'application/json'
      }
    }, 1, 12000);

    if (subRes && subRes.ok) {
      console.log('[Meta WABA Auto-Healer] Successfully subscribed app to WABA ' + wabaId);
      return true;
    }
  } catch (err) {
    console.warn('[Meta WABA Auto-Healer Warning]:', err.message);
  }
  return false;
}

async function verifyWabaPhoneAlignmentDirect(config) {
  const cfg = config || CONFIG;
  const configuredWabaId = cleanEnv(cfg?.meta?.wabaId);
  const configuredPhoneNumberId = cleanEnv(cfg?.meta?.phoneNumberId);
  const accessToken = cleanEnv(cfg?.meta?.accessToken);

  const result = {
    configuredWabaId: configuredWabaId || null,
    configuredPhoneNumberId: configuredPhoneNumberId || null,
    phoneFoundInWaba: false,
    owningWabaId: configuredWabaId || null,
    phoneDisplayNumber: '',
    templateNamespace: '',
    templatesByWaba: {}
  };

  if (!accessToken || !configuredPhoneNumberId) {
    return result;
  }

  const base = String(cfg.meta.graphV25ApiUrl || cfg.meta.graphApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
  const candidateWabas = new Set();
  if (configuredWabaId) candidateWabas.add(configuredWabaId);

  try {
    const dbgUrl = (base + '/debug_token?input_token=' + encodeURIComponent(accessToken) + '&access_token=' + encodeURIComponent(accessToken));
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
            if (cleanId) candidateWabas.add(cleanId);
          });
        }
      }
    }
  } catch (err) {
    console.warn('[WABA Token Scope Check Warning]:', err.message);
  }

  for (const candId of candidateWabas) {
    try {
      const [metaRes, phonesRes, tplRes] = await Promise.all([
        fetchWithExponentialBackoff(
          base + '/' + encodeURIComponent(candId) + '?fields=id,name,message_template_namespace',
          { headers: { 'Authorization': ('Bearer ' + accessToken) } },
          1,
          10000
        ),
        fetchWithExponentialBackoff(
          base + '/' + encodeURIComponent(candId) + '/phone_numbers?fields=id,display_phone_number,verified_name',
          { headers: { 'Authorization': ('Bearer ' + accessToken) } },
          1,
          10000
        ),
        fetchWithExponentialBackoff(
          base + '/' + encodeURIComponent(candId) + '/message_templates?limit=50&fields=name,language,status',
          { headers: { 'Authorization': ('Bearer ' + accessToken) } },
          1,
          10000
        )
      ]);

      const wMeta = (metaRes && metaRes.ok) ? await metaRes.json().catch(() => ({})) : {};
      const pData = (phonesRes && phonesRes.ok) ? await phonesRes.json().catch(() => ({})) : {};
      const tData = (tplRes && tplRes.ok) ? await tplRes.json().catch(() => ({})) : {};

      const phones = Array.isArray(pData?.data) ? pData.data : [];
      const matchedPhone = phones.find(p => String(p?.id || '').trim() === configuredPhoneNumberId);
      const ownsPhone = Boolean(matchedPhone);

      result.templatesByWaba[candId] = {
        name: String(wMeta?.name || '').trim(),
        ownsPhone,
        templates: (Array.isArray(tData?.data) ? tData.data : []).map(t => (t.name + '[' + t.language + ':' + t.status + ']'))
      };

      if (ownsPhone) {
        result.owningWabaId = candId;
        result.phoneDisplayNumber = String(matchedPhone?.display_phone_number || '').trim();
        result.templateNamespace = String(wMeta?.message_template_namespace || '').trim();
        if (candId === configuredWabaId) {
          result.phoneFoundInWaba = true;
        }
      }
    } catch (err) {
      console.warn('[WABA Alignment Check Warning] ' + candId + ':', err.message);
    }
  }

  if (result.owningWabaId && result.owningWabaId !== cfg.meta.wabaId) {
    console.warn('[WABA Auto-Heal] Switching active WABA in RAM from ' + cfg.meta.wabaId + ' to phone-owning WABA ' + result.owningWabaId);
    cfg.meta.wabaId = result.owningWabaId;
    result.phoneFoundInWaba = true;
    wabaTemplateCache.templates = [];
    wabaTemplateCache.fetchedAtMs = 0;
  } else if (result.owningWabaId && result.owningWabaId === cfg.meta.wabaId) {
    result.phoneFoundInWaba = true;
  }

  return result;
}

async function buildWabaTemplatesAuditCard(config) {
  const cfg = config || CONFIG;
  const alignment = await verifyWabaPhoneAlignmentDirect(cfg);
  const templates = await fetchApprovedWabaTemplatesDirect(cfg, true);

  const portfolioLines = Object.entries(alignment.templatesByWaba || {}).map(([wId, info]) => {
    const badge = info.ownsPhone ? '🟢 OWNS BOT PHONE' : '⚪ Sibling WABA';
    const label = info.name ? (' (' + info.name + ')') : '';
    return ('• `' + wId + '`' + label + ' — ' + badge + ': ' + (info.templates.length > 0 ? info.templates.join(', ') : '_0 templates_'));
  }).join('\n');

  if (!Array.isArray(templates) || templates.length === 0) {
    return (
      '📋 *TITAN OS | WABA TEMPLATES AUDIT*\n' +
      '──────────────────────────────\n' +
      'Owning WABA: `' + (alignment.owningWabaId || cfg.meta.wabaId || 'UNSET') + '`\n' +
      (portfolioLines ? ('\n*Portfolio WABAs:*\n' + portfolioLines + '\n') : '') +
      '\nNo templates returned for active WABA.'
    ).slice(0, 4000);
  }

  const lines = templates.slice(0, 20).map(t => {
    const s = inspectTemplateShape(t);
    const icon = (s.status.startsWith('APPROVED') || s.status === 'ACTIVE') ? '🟢' : (s.status === 'PENDING' ? '🟡' : '🔴');
    return (
      icon + ' *' + s.name + '* [`' + s.language + '`] — ' + s.status +
      ' _(' + s.category + ', hdr:' + s.headerFormat + ', params:' + s.bodyParamCount + ')_'
    );
  });

  return (
    '📋 *TITAN OS | WABA TEMPLATES (' + templates.length + ')*\n' +
    '──────────────────────────────\n' +
    '• *Active Owning WABA:* `' + (alignment.owningWabaId || cfg.meta.wabaId || 'UNSET') + '` (' + (alignment.phoneFoundInWaba ? '🟢 Phone Aligned' : '🔴 Check') + ')\n' +
    '• *Transport Bridge:* 🟢 `v25.0 + messaging_account_id` (`MAID-v25`)\n' +
    (portfolioLines ? ('──────────────────────────────\n*Portfolio Scope:*\n' + portfolioLines + '\n') : '') +
    '──────────────────────────────\n' +
    lines.join('\n')
  ).slice(0, 4000);
}

CONFIG.uploadBufferToMetaMediaId = uploadBufferToMetaMediaId;
CONFIG.dispatchColdOpsAlertTemplate = dispatchColdOpsAlertTemplate;
CONFIG.dispatchColdClientTemplate = dispatchColdClientTemplate;
CONFIG.dispatchColdJoyCannonTemplate = dispatchColdClientTemplate;
CONFIG.buildWabaTemplatesAuditCard = buildWabaTemplatesAuditCard;
CONFIG.verifyWabaPhoneAlignmentDirect = verifyWabaPhoneAlignmentDirect;

// ====================================================================
// 7. HEALTH, DIAGNOSTICS & QUICKBOOKS ONLINE OAUTH2 CALLBACK ROUTES
// ====================================================================

app.get('/', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'titan-os',
    version: CONFIG.version,
    wabaBridgeActive: Boolean(whatsapp && whatsapp.__directTemplateBridgeInstalled),
    gmailAutoPollEnabled: CONFIG.gmail.autoPollEnabled,
    screenshotSalesFanoutEnabled: CONFIG.gmail.screenshotSalesFanoutEnabled,
    oracleDocsActive: getActiveOracleURIs().length,
    sitesCached: Array.isArray(memoryCache.sites) ? memoryCache.sites.length : 0,
    workersCached: Array.isArray(memoryCache.workers) ? memoryCache.workers.length : 0
  });
});

app.get('/healthz', (_req, res) => {
  res.status(200).json({
    ok: true,
    version: CONFIG.version,
    wabaBridgeActive: Boolean(whatsapp && whatsapp.__directTemplateBridgeInstalled),
    timestamp: new Date().toISOString(),
    sites: Array.isArray(memoryCache.sites) ? memoryCache.sites.length : 0,
    oracleUris: getActiveOracleURIs().length
  });
});

app.get('/qbo/auth', (_req, res) => {
  if (!CONFIG.qbo.clientId) {
    return res.status(500).send('Missing QBO_CLIENT_ID in environment.');
  }
  const redirectUri = cleanEnv(process.env.QBO_REDIRECT_URI);
  if (!redirectUri) {
    return res.status(500).send('Missing QBO_REDIRECT_URI in environment.');
  }
  const authUrl =
    'https://appcenter.intuit.com/connect/oauth2' +
    '?client_id=' + encodeURIComponent(CONFIG.qbo.clientId) +
    '&response_type=code' +
    '&scope=' + encodeURIComponent('com.intuit.quickbooks.accounting') +
    '&redirect_uri=' + encodeURIComponent(redirectUri) +
    '&state=' + encodeURIComponent('titan_os_qbo_' + Date.now());
  return res.redirect(authUrl);
});

app.get('/qbo/callback', async (req, res) => {
  try {
    const code = String(req.query.code || '').trim();
    const realmId = String(req.query.realmId || CONFIG.qbo.companyId || '').trim();
    const redirectUri = cleanEnv(process.env.QBO_REDIRECT_URI);

    if (!code || !CONFIG.qbo.clientId || !CONFIG.qbo.clientSecret || !redirectUri) {
      return res.status(400).send('Missing OAuth code or QuickBooks environment configuration.');
    }

    const basicAuth = Buffer.from(CONFIG.qbo.clientId + ':' + CONFIG.qbo.clientSecret).toString('base64');
    const tokenRes = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + basicAuth
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri
      })
    });

    if (!tokenRes.ok) {
      const errTxt = await tokenRes.text().catch(() => '');
      return res.status(500).send('QuickBooks token exchange failed: ' + errTxt.slice(0, 240));
    }

    const tokenData = await tokenRes.json();
    const expiresAt = new Date(Date.now() + ((Number(tokenData.expires_in) || 3600) * 1000)).toISOString();

    CONFIG.qbo.accessToken = tokenData.access_token;
    CONFIG.qbo.refreshToken = tokenData.refresh_token;
    if (realmId) CONFIG.qbo.companyId = realmId;
    memoryCache.qbo = {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresAt: new Date(expiresAt).getTime()
    };

    if (CONFIG.supabase.url && CONFIG.supabase.serviceRoleKey) {
      const supabase = createClient(CONFIG.supabase.url, CONFIG.supabase.serviceRoleKey);
      await supabase.from('qbo_credentials').upsert({
        id: 'primary_tenant',
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        expires_at: expiresAt,
        updated_at: new Date().toISOString()
      });
    }

    console.log('[QBO OAuth] Successfully rotated and persisted QuickBooks credentials.');
    return res.status(200).send('Titan OS QuickBooks Online connection verified and stored.');
  } catch (err) {
    console.error('[QBO Callback Error]:', err.message);
    return res.status(500).send('QBO OAuth callback error: ' + err.message);
  }
});

// ====================================================================
// 8. SINGLE-THREADED ATOMIC BOOT SEQUENCE (WEB_CONCURRENCY=1)
// ====================================================================

process.on('unhandledRejection', (reason) => {
  console.error('[Titan OS Guard] Unhandled Promise Rejection:', reason instanceof Error ? (reason.message + '\n' + reason.stack) : reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Titan OS Guard] Uncaught Exception:', err?.message || err, err?.stack || '');
});

async function bootTitanOS() {
  console.log('====================================================================');
  console.log('🎾 BOUNCE PADEL COURTS — TITAN OS ' + CONFIG.version + ' BOOTING...');
  console.log('⚙️  WEB_CONCURRENCY=' + (process.env.WEB_CONCURRENCY || '1') + ' | Port=' + PORT);
  console.log('📧 Gmail Auto-Poller: DISABLED (Screenshot -> Sales Fan-Out ACTIVE)');
  console.log('💳 Payroll Pill Engine: ACTIVE (Worker Hours & Court Draws -> Self-Billing Vouchers)');
  console.log('====================================================================');

  // Install Multi-WABA v25.0 + messaging_account_id bridge BEFORE accepting webhook traffic
  installDirectWabaTemplateBridgeOnWhatsappModule();

  app.listen(PORT, () => {
    console.log('[Titan OS] Express orchestrator listening on port ' + PORT);
  });

  try {
    await discoverAirtableBaseSchema(true);
  } catch (err) {
    console.warn('[Boot] Schema discovery warning:', err.message);
  }

  await verifyWabaPhoneAlignmentDirect(CONFIG).catch(err => {
    console.warn('[Boot] WABA alignment check warning:', err.message);
  });

  await Promise.allSettled([
    getCachedSites(true),
    getCachedWorkers(true),
    getCachedContacts(true),
    getCachedOpenAssignments(true),
    hydrateQBOCache(),
    syncOracleDocs(false),
    ensureWabaSubscribedAppsDirect(CONFIG),
    fetchApprovedWabaTemplatesDirect(CONFIG, true),
    (whatsapp && typeof whatsapp.hydrateWindowStatesFromSupabase === 'function')
      ? whatsapp.hydrateWindowStatesFromSupabase(CONFIG, true)
      : Promise.resolve(),
    (finance && typeof finance.hydrateAllDurableFinanceQueues === 'function')
      ? finance.hydrateAllDurableFinanceQueues(CONFIG)
      : Promise.resolve()
  ]);

  // 24-hour proactive Oracle RAG blueprint re-sync into Gemini File API
  setInterval(() => {
    syncOracleDocs(true).catch(err => {
      console.warn('[Oracle 24h Cron Warning]:', err.message);
    });
  }, 24 * 60 * 60 * 1000);

  // Scheduled operational crons (8 AM Maint Radar, Friday 4 PM Executive + 5-Day Schedule Briefing, Month-End Bookkeeping)
  startProactiveMaintenanceReminderCron();
  startFridayNewsletterCron();
  startMonthEndBookkeepingInventoryCron();

  console.log('[Titan OS] Atomic boot complete. Ready for Zero-UI WhatsApp field traffic.');
}

bootTitanOS().catch(err => {
  console.error('[Titan OS CRITICAL BOOT ERROR]:', err.message, err.stack || '');
});
// === END OF CHUNK 14 OF 14 ===
