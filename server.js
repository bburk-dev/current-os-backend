// === START OF CHUNK 1 OF 18 ===
const RX_END = String.fromCharCode(36);
/**
 * // ====================================================================
 * // BOUNCE PADEL COURTS — "SERVE. LOVE."
 * // TITAN OS V6.5.4 | Headless WhatsApp ERP, Payroll Engine & Oracle RAG
 * // ====================================================================
 * Module: server.js (CHUNK 1 OF 18)
 * Purpose: Single-Threaded Atomic Boot (WEB_CONCURRENCY=1), Loud Module Boot Diagnostics,
 *          Express Singleton Initialization, Global Outgoing QBO Invoice Sanitizer &
 *          Sequential Numeric DocNumber Resolver (Zero Stale Rent/MORR Bleed), Valid 600x315
 *          zlib PNG Banner Generator (Error 131053 Self-Healer), Hard-Pinned *9840 BPC Visa
 *          Anchor + 3-Button Reimburse-Now & Travel-Float Config, 6-Language Audio/Text-First
 *          1:1 Mirroring (['en', 'es', 'fr', 'sw', 'hi', 'pa']) + Geospatial Quebec (fr-CA)
 *          Joy Cannon Locale Resolver, Proactive /joy Multi-Court Broadcast & Cold PDF/Report
 *          Auto-Drop Config, Conditional 3-Mode Lighting Engine ('No' | 'Yes' |
 *          'Perimeter Lighting' + Gate 6 BOM Trigger), and Container /health Fingerprinting.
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
// 1. GLOBAL CONFIGURATION, RUNTIME TELEMETRY & SECRETS
// ====================================================================
const PORT = Number(process.env.PORT) || 3000;
const RAW_GRAPH_VER = cleanEnv(process.env.GRAPH_API_VERSION, 'v21.0');
const NORMALIZED_GRAPH_VER = RAW_GRAPH_VER.startsWith('v') ? RAW_GRAPH_VER : ('v' + RAW_GRAPH_VER);

// Verified Bounce Padel company card last-4 list (hard-pinned to *9840; never auto-learns personal advance cards)
const RAW_COMPANY_CARDS = cleanEnv(process.env.COMPANY_CARD_LAST4 || process.env.BPC_COMPANY_CARDS, '9840');
const VERIFIED_COMPANY_CARD_LAST4_SET = new Set(
  RAW_COMPANY_CARDS.split(/[,;\s]+/)
    .map(s => s.replace(/\D/g, '').slice(-4))
    .filter(s => s.length === 4)
);
if (VERIFIED_COMPANY_CARD_LAST4_SET.size === 0) {
  VERIFIED_COMPANY_CARD_LAST4_SET.add('9840');
}

// 6 supported crew languages (including Punjabi 'pa' matching Airtable Workers -> Language)
const SUPPORTED_WORKER_LANGUAGES = ['en', 'es', 'fr', 'sw', 'hi', 'pa'];

const CONFIG = {
  port: PORT,
  version: 'V6.5.4',
  bootedAtIso: new Date().toISOString(),
  bootedAtMs: Date.now(),
  mediaDebounceMs: Number(whatsapp?.DEBOUNCE_DELAY_MS) || 12000,
  joyBroadcast: {
    armTtlMs: 10 * 60 * 1000,
    previewTtlMs: 30 * 60 * 1000
  },
  runtimeHost: {
    externalUrl: cleanEnv(process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_BASE_URL, 'local/unset'),
    serviceName: cleanEnv(process.env.RENDER_SERVICE_NAME, 'titan-os'),
    serviceId: cleanEnv(process.env.RENDER_SERVICE_ID, 'unset'),
    instanceId: cleanEnv(process.env.RENDER_INSTANCE_ID, 'single-thread'),
    gitCommit: cleanEnv(process.env.RENDER_GIT_COMMIT, 'HEAD').slice(0, 7)
  },
  supportedWorkerLanguages: SUPPORTED_WORKER_LANGUAGES,
  companyCards: {
    verifiedLast4: Array.from(VERIFIED_COMPANY_CARD_LAST4_SET),
    thermalFuzzyHints: { '0640': '9840', '9640': '9840', '0840': '9840' }, // Thermal fade hint only; never auto-posts without tap
    toolAssetThresholdCad: Number(process.env.TOOL_ASSET_THRESHOLD_CAD) || 150,
    usdToCadFallbackRate: Number(process.env.USD_TO_CAD_FALLBACK_RATE) || 1.39
  },
  meta: {
    verifyToken: cleanEnv(process.env.META_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN),
    accessToken: cleanEnv(process.env.META_ACCESS_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_TOKEN),
    appSecret: cleanEnv(process.env.META_APP_SECRET),
    phoneNumberId: cleanEnv(process.env.META_PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.PHONE_NUMBER_ID),
    wabaId: cleanEnv(process.env.META_WABA_ID || process.env.WHATSAPP_WABA_ID || process.env.WABA_ID),
    clientTemplateName: ACTIVE_CLIENT_TEMPLATE_NAME,
    clientTemplateNameFr: cleanEnv(process.env.WA_CLIENT_TEMPLATE_NAME_FR, ACTIVE_CLIENT_TEMPLATE_NAME),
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
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent',
    oracleUriRefreshTtlMs: 24 * 60 * 60 * 1000 // Force File API re-upload every 24h (well inside Google's 48h URI expiry)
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
// 1A. 6-LANGUAGE AUDIO/TEXT-FIRST LOCALIZATION & QUEBEC (fr-CA) RESOLVER
// ====================================================================
function normalizeWorkerLanguageIso(rawLang, fallback = 'en') {
  if (!rawLang) return fallback;
  const s = String(rawLang).trim().toLowerCase();
  if (s === 'es' || s.startsWith('span') || s.startsWith('espa')) return 'es';
  if (s === 'fr' || s === 'fr-ca' || s === 'fr_ca' || s.startsWith('fren') || s.startsWith('fran')) return 'fr';
  if (s === 'sw' || s.startsWith('swah') || s.startsWith('kisw')) return 'sw';
  if (s === 'hi' || s.startsWith('hind')) return 'hi';
  if (s === 'pa' || s.startsWith('punj') || s.startsWith('panj') || s.startsWith('gurm')) return 'pa';
  if (s === 'en' || s.startsWith('eng')) return 'en';
  return SUPPORTED_WORKER_LANGUAGES.includes(s) ? s : fallback;
}

/**
 * Deterministically detects clearly typed non-English worker messages across Bounce Padel's
 * 6 supported crew languages (['en', 'es', 'fr', 'sw', 'hi', 'pa']). Never infers language
 * from worker surnames or crew assignments; defaults safely to 'en' on ambiguous/numeric text.
 */
function detectTypedMessageLanguageIso(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return null;
  // Gurmukhi script -> Punjabi
  if (/[\u0A00-\u0A7F]/.test(s)) return 'pa';
  // Devanagari script -> Hindi
  if (/[\u0900-\u097F]/.test(s)) return 'hi';
  // Romanized Punjabi markers
  if (/\b(sat\s+sri\s+akal|shukriya\s+veere|veere|paaji|kamm|ghante\s+ho\s+gaye|theek\s+aa)\b/i.test(s)) return 'pa';
  // Romanized Hindi markers
  if (/\b(namaste|dhanyavad|kaam|ghante|paisa|zaroorat|khatam|theek\s+hai|bhai|aaj|kal\s+kaam)\b/i.test(s)) return 'hi';
  // Swahili lexical markers
  if (/\b(habari|asante|sawa|kazi|uwanja|vioo|chuma|tayari|tafadhali|leo|kesho|nimemaliza|tumemaliza|hakuna)\b/i.test(s)) return 'sw';
  // Canadian French lexical markers
  if (/\b(bonjour|merci|terrain|vitre|vitres|lumière|lumières|gazon|travail|terminé|installé|facture|reçu|équipe|aujourd'hui|demain)\b/i.test(s)) return 'fr';
  // Spanish lexical markers
  if (/[¿¡ñÑ]/.test(s) || /\b(hola|gracias|cancha|pista|jaula|vidrio|vidrios|luces|césped|cesped|instalación|instalacion|completado|terminado|horas|recibo|trabajo|falta|listo)\b/i.test(s)) return 'es';
  // Clear English lexical markers (ensures English messages from Spanish/Swahili/Hindi/Punjabi workers get English back)
  if (/\b(the|and|for|with|hours|hrs|week|weak|worked|court|turf|install|completed|installed|ready|missing|need|receipt|invoice|check|broke|broken|tomorrow|today|signing|kit)\b/i.test(s)) return 'en';
  return null;
}

/**
 * Geospatial & Address check for Quebec courts so Client Joy Cannon broadcasts
 * automatically fire in Québécois French (fr-CA) while all other North American
 * courts broadcast in English (en).
 */
function isQuebecSite(siteRecord, cachedCoords = null) {
  try {
    if (!siteRecord || !siteRecord.fields) return false;
    const f = siteRecord.fields;
    const locBlob = [
      f['Site location'],
      f['Site Location'],
      f['Address'],
      f['City'],
      f['Province'],
      f['Site Name']
    ].filter(Boolean).join(' ');

    if (/\b(QC|Québec|Quebec|Sherbrooke|Montréal|Montreal|Laval|Gatineau|Longueuil|Trois-Rivières|Trois-Rivieres|Brossard|Terrebonne|Lévis|Levis|Magog|Bromont|Tremblant|Mont-Tremblant|Saint-Sauveur|Dorval|Pointe-Claire|Westmount|Outremont|Verdun|Boucherville|Blainville|Boisbriand|Repentigny|Drummondville|Granby|Saint-Hyacinthe|Shawinigan|Rimouski|Saguenay|Chicoutimi)\b/i.test(locBlob)) {
      return true;
    }
    // Canadian Quebec Forward Sortation Area postal prefixes (G, H, J)
    if (/\b[GHJ]\d[A-Z]\s*\d[A-Z]\d\b/i.test(locBlob)) {
      return true;
    }
    const coords = cachedCoords || (CONFIG.memoryCache?.coordinates?.get?.(siteRecord.id)) || null;
    if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
      const { lat, lon } = coords;
      // Bounding polygon approximation for settled Southern/Eastern Quebec (excludes Ottawa/Cornwall ON south-west of Ottawa River)
      if (lat >= 45.0 && lat <= 49.5 && lon >= -74.35 && lon <= -64.0) {
        return true;
      }
      if (lat >= 45.45 && lat <= 48.5 && lon >= -76.0 && lon < -74.35 && /\b(gatineau|hull|aylmer|chelsea|wakefield)\b/i.test(locBlob)) {
        return true;
      }
    }
    return false;
  } catch (e) {
    return false;
  }
}

function getClientBroadcastLanguageForSite(siteRecord, cachedCoords = null) {
  return isQuebecSite(siteRecord, cachedCoords) ? 'fr' : 'en';
}

// ====================================================================
// 1B. CANONICAL 9-GATE MILESTONE ENGINE ('NO' | 'YES' | 'PERIMETER LIGHTING')
// ====================================================================
const GATE_CATALOG = {
  1: {
    en: 'Foundation and site readiness',
    es: 'Preparación de base y sitio',
    fr: 'Préparation de la dalle et du chantier',
    sw: 'Maandalizi ya msingi na eneo',
    hi: 'फाउंडेशन और साइट की तैयारी',
    pa: 'ਫਾਊਂਡੇਸ਼ਨ ਅਤੇ ਸਾਈਟ ਦੀ ਤਿਆਰੀ',
    passive: false,
    requiresLights: false
  },
  2: {
    en: 'Steel frame up',
    es: 'Estructura de acero levantada',
    fr: 'Structure en acier assemblée',
    sw: 'Fremu ya chuma imesimamishwa',
    hi: 'स्टील फ्रेम खड़ा हो गया',
    pa: 'ਸਟੀਲ ਫਰੇਮ ਖੜ੍ਹਾ ਹੋ ਗਿਆ',
    passive: false,
    requiresLights: false
  },
  3: {
    en: 'Side mesh and upper mesh up',
    es: 'Malla lateral y malla superior instaladas',
    fr: 'Grillages latéraux et supérieurs installés',
    sw: 'Wavu wa pembeni na wa juu umewekwa',
    hi: 'साइड मेश और ऊपरी जाली लग गई',
    pa: 'ਸਾਈਡ ਮੈਸ਼ ਅਤੇ ਉੱਪਰੀ ਜਾਲੀ ਲੱਗ ਗਈ',
    passive: false,
    requiresLights: false
  },
  4: {
    en: 'Glass installed',
    es: 'Vidrio instalado',
    fr: 'Panneaux de verre trempé installés',
    sw: 'Vioo vimewekwa',
    hi: 'ग्लास इंस्टॉल हो गया',
    pa: 'ਗਲਾਸ ਇੰਸਟਾਲ ਹੋ ਗਿਆ',
    passive: false,
    requiresLights: false
  },
  5: {
    en: 'Silicone applied',
    es: 'Silicona aplicada',
    fr: 'Joints de silicone appliqués',
    sw: 'Silikoni imewekwa',
    hi: 'सिलिकॉन लगाया गया',
    pa: 'ਸਿਲੀਕੋਨ ਲਗਾਇਆ ਗਿਆ',
    passive: true,
    requiresLights: false
  },
  6: {
    en: 'Lighting up',
    es: 'Iluminación instalada',
    fr: 'Système d’éclairage installé',
    sw: 'Taa zimewekwa',
    hi: 'लाइटिंग लग गई',
    pa: 'ਲਾਈਟਿੰਗ ਲੱਗ ਗਈ',
    passive: false,
    requiresLights: true
  },
  7: {
    en: 'Turf installed and sand is in',
    es: 'Césped instalado y arena colocada',
    fr: 'Surface de gazon et sable de silice installés',
    sw: 'Nyasi bandia na mchanga vimewekwa',
    hi: 'टर्फ और सिलिका सैंड लग गई',
    pa: 'ਟਰਫ ਅਤੇ ਸਿਲਿਕਾ ਰੇਤ ਲੱਗ ਗਈ',
    passive: false,
    requiresLights: false
  },
  8: {
    en: 'Net posts and net are up',
    es: 'Postes de red y red instalados',
    fr: 'Poteaux et filet installés',
    sw: 'Nguzo za wavu na wavu vimewekwa',
    hi: 'नेट पोस्ट और नेट लग गए',
    pa: 'ਨੈੱਟ ਪੋਸਟ ਅਤੇ ਨੈੱਟ ਲੱਗ ਗਏ',
    passive: false,
    requiresLights: false
  },
  9: {
    en: 'Site is clean and ready for play!',
    es: '¡Sitio limpio y listo para jugar!',
    fr: 'Terrain propre et prêt à jouer !',
    sw: 'Uwanja ni safi na uko tayari kwa mchezo!',
    hi: 'कोर्ट साफ है और खेलने के लिए तैयार है!',
    pa: 'ਕੋਰਟ ਸਾਫ਼ ਹੈ ਅਤੇ ਖੇਡਣ ਲਈ ਤਿਆਰ ਹੈ!',
    passive: false,
    requiresLights: false
  }
};

const PERIMETER_GATE6_LABELS = {
  en: 'Perimeter LED lighting installed',
  es: 'Iluminación perimetral LED instalada',
  fr: 'Éclairage DEL périmétrique installé',
  sw: 'Taa za LED za pembezoni zimewekwa',
  hi: 'पेरिमीटर LED लाइटिंग लग गई',
  pa: 'ਪੈਰੀਮੀਟਰ LED ਲਾਈਟਿੰਗ ਲੱਗ ਗਈ'
};

const VERIFIED_WORD_BY_LANG = {
  en: 'Verified',
  es: 'Verificado',
  fr: 'Vérifié',
  sw: 'Imethibitishwa',
  hi: 'सत्यापित',
  pa: 'ਤਸਦੀਕਸ਼ੁਦਾ'
};

const PASSIVE_WORD_BY_LANG = {
  en: 'acknowledged',
  es: 'reconocido',
  fr: 'confirmé',
  sw: 'imepokelewa',
  hi: 'पुष्टि की गई',
  pa: 'ਪੁਸ਼ਟੀ ਕੀਤੀ ਗਈ'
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
  const normLang = normalizeWorkerLanguageIso(lang, 'en');
  const entry = GATE_CATALOG[num];
  if (!entry) {
    if (normLang === 'es') return ('Etapa ' + num);
    if (normLang === 'fr') return ('Étape ' + num);
    if (normLang === 'sw') return ('Hatua ' + num);
    if (normLang === 'hi') return ('चरण ' + num);
    if (normLang === 'pa') return ('ਪੜਾਅ ' + num);
    return ('Milestone ' + num);
  }
  if (num === 6 && getSiteLightingMode(siteRecord) === 'perimeter') {
    return PERIMETER_GATE6_LABELS[normLang] || PERIMETER_GATE6_LABELS.en;
  }
  return entry[normLang] || entry.en;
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
  const milestoneTitleFr = getGateName(latestMilestoneNum, 'fr', siteRecord);
  const currentGateLabel = ('' + (milestoneTitleEn) + ' (' + (verifiedActiveCount) + '/' + (totalActiveGates) + ' Verified)');

  return {
    activeGateNums,
    totalActiveGates,
    verifiedActiveCount,
    passiveSiliconeApplied,
    latestMilestoneNum,
    milestoneTitleEn,
    milestoneTitleFr,
    currentGateLabel,
    ratio,
    percentInt
  };
}

function replaceGateNumbersWithNames(text, lang = 'en', siteRecord = null) {
  if (!text || typeof text !== 'string') return text;
  const normLang = normalizeWorkerLanguageIso(lang, 'en');
  const verifiedWord = VERIFIED_WORD_BY_LANG[normLang] || 'Verified';
  const passiveWord = PASSIVE_WORD_BY_LANG[normLang] || 'acknowledged';
  const activeTotal = siteRecord ? getActiveGateNumbersForSite(siteRecord).length : null;

  let out = text;

  out = out.replace(
    /\b(?:Gate|Puerta|Fase|Étape|Etape|Hatua)\s*#?\s*(\d{1,2})\s*\((\d+)\s*\/\s*(\d+)\s*(?:Verified|Verificado|Vérifié|Imethibitishwa)?\)/gi,
    (_, gNumStr, doneStr, totalStr) => {
      const gNum = parseInt(gNumStr, 10);
      const name = getGateName(gNum, normLang, siteRecord);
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
    /\b(?:Gates|Puertas|Fases|Étapes|Hatua)\s+((?:#?\d{1,2}(?:\s*,\s*|\s+(?:and|y|et|na)\s+)?)+)/gi,
    (_, listChunk) => {
      return listChunk.replace(/#?(\d{1,2})/g, (__, nStr) => {
        const n = parseInt(nStr, 10);
        const name = getGateName(n, normLang, siteRecord);
        return GATE_CATALOG[n]?.passive ? ('' + (name) + ' (' + (passiveWord) + ')') : name;
      });
    }
  );

  out = out.replace(
    /\b(?:Gate|Puerta|Fase|Étape|Etape|Hatua)\s*#?\s*(\d{1,2})\b/gi,
    (_, gNumStr) => {
      const gNum = parseInt(gNumStr, 10);
      const name = getGateName(gNum, normLang, siteRecord);
      return GATE_CATALOG[gNum]?.passive ? ('' + (name) + ' (' + (passiveWord) + ')') : name;
    }
  );

  return out;
}

function extractMilestoneTitleFromText(text, siteRecord = null) {
  const s = String(text || '');
  const gateNumMatch = s.match(/\b(?:Gate|Puerta|Fase|Étape|Etape|Hatua)\s*#?\s*(\d{1,2})\b/i);
  if (gateNumMatch) {
    return getGateName(gateNumMatch[1], 'en', siteRecord);
  }
  if (s.toLowerCase().includes('perimeter led lighting') || s.toLowerCase().includes('éclairage del périmétrique')) {
    return 'Perimeter LED lighting installed';
  }
  for (const entry of Object.values(GATE_CATALOG)) {
    if (
      s.toLowerCase().includes(entry.en.toLowerCase()) ||
      (entry.fr && s.toLowerCase().includes(entry.fr.toLowerCase())) ||
      (entry.es && s.toLowerCase().includes(entry.es.toLowerCase()))
    ) {
      return entry.en;
    }
  }
  return null;
}

CONFIG.GATE_CATALOG = GATE_CATALOG;
CONFIG.CANONICAL_LIGHTS_OPTIONS = CANONICAL_LIGHTS_OPTIONS;
CONFIG.normalizeWorkerLanguageIso = normalizeWorkerLanguageIso;
CONFIG.detectTypedMessageLanguageIso = detectTypedMessageLanguageIso;
CONFIG.isQuebecSite = isQuebecSite;
CONFIG.getClientBroadcastLanguageForSite = getClientBroadcastLanguageForSite;
CONFIG.normalizeLightsSelectValue = normalizeLightsSelectValue;
CONFIG.getSiteLightingMode = getSiteLightingMode;
CONFIG.siteHasLights = siteHasLights;
CONFIG.getActiveGateNumbersForSite = getActiveGateNumbersForSite;
CONFIG.getGateName = getGateName;
CONFIG.computeSiteGateProgress = computeSiteGateProgress;
CONFIG.sanitizeOutgoingInvoicePayload = sanitizeOutgoingInvoicePayload;
CONFIG.getNextSequentialQboInvoiceNumber = getNextSequentialQboInvoiceNumber;
CONFIG.generateValidBouncePadelBannerPngBuffer = generateValidBouncePadelBannerPngBuffer;
// === END OF CHUNK 1 OF 18 ===
// === START OF CHUNK 2 OF 18 ===
// ====================================================================
// 2. STATE MACHINES, LANGUAGE/MEDIA MEMORY, CRON LOCK, CIRCUIT BREAKER & AIRTABLE PACER
// ====================================================================
let oracleFileURIs = [];
let lastOracleSyncAtMs = 0;
let schemaDriftEventCount = 0;
let nextInstallKitSequence = 1;
let lastWebhookReceivedAtIso = null;
let lastWebhookSummary = 'None since boot';
let totalWebhooksSinceBoot = 0;

const CACHE_TTL_MS = 10 * 60 * 1000;
const ASSIGNMENTS_CACHE_TTL_MS = 3 * 60 * 1000;
const UNBOUND_MEDIA_TTL_MS = 10 * 60 * 1000;
const MULTI_COURT_SELECT_TTL_MS = 15 * 60 * 1000;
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
const SPOKEN_LANG_MEMORY_TTL_MS = 12 * 60 * 60 * 1000;
const POST_MEDIA_CONTEXT_TTL_MS = 90 * 1000;
const PROSPECT_COALESCE_WINDOW_MS = 8 * 1000;
const PROSPECT_OPEN_LEAD_MERGE_TTL_MS = 10 * 60 * 1000;
const RECENT_SWEEP_SWITCH_TTL_MS = 2 * 60 * 60 * 1000;
const STRAY_TICKET_CORRECTION_TTL_MS = 20 * 60 * 1000;
const RECEIPT_FINGERPRINT_TTL_MS = 24 * 60 * 60 * 1000;
const DAILY_WEATHER_CHECK_CACHE_TTL_MS = 3 * 60 * 60 * 1000;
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

// V6.5.4 Zero-UI Field Ergonomics, /joy Broadcast & Accounting Guard State Maps
const lastSpokenLanguageByPhone = new Map();        // phoneDigits -> { lang: 'en'|'es'|'fr'|'sw'|'hi'|'pa', updatedAtMs }
const lastMediaEventByPhone = new Map();            // phoneDigits -> { kind: 'receipt'|'sweep'|'tool', refId, siteId, siteName, assignmentId, reportId, amount, merchant, updatedAtMs }
const pendingProspectCoalescer = new Map();         // phoneDigits -> { timer, lines: [], photoUrls: [], firstMsg, allSites, allContacts, allWorkers, dispatchTarget }
const recentUnclaimedProspectLeads = new Map();     // phoneDigits -> { assignmentId, summaryLines: [], updatedAtMs }
const recentLoggedSweepsByPhone = new Map();        // sweepKey / phoneDigits -> { sweepKey, reportRecordId, siteId, siteName, workerId, workerName, verifiedGates, englishSummary, signedMediaUrls, heroUrl, updatedAtMs }
const recentWorkerMaintenanceTickets = new Map();   // phoneDigits -> { assignmentId, siteName, rawText, createdAtMs }
const recentReceiptFingerprints = new Map();        // fingerprintKey -> { refCode, workerName, merchant, amount, folio, room, sha256, createdAtMs }
const activeWorkerTravelFloats = new Map();         // workerId / phoneDigits -> { workerId, workerName, phoneDigits, assignmentId, initialCad, remainingCad, updatedAtMs }
const dailySiteWeatherCheckedCache = new Map();     // siteId -> { checkedAtMs, safe, warnings }
const localAtomicCronLocks = new Set();             // In-process fallback for Supabase cron deduplication
const pendingJoyBroadcastSessions = new Map();      // phoneDigits -> { phase, targetSites, uniqueSubscribers, heroBuffer, heroImageUrl, captionText, milestoneLabel, createdAtMs, updatedAtMs }
const pendingColdTextReports = new Map();           // phoneDigits -> [{ title, fullText, queuedAtMs }]
const COLD_REPORT_QUEUE_TTL_MS = 72 * 60 * 60 * 1000;
const geoOutlierWarnedSiteIds = new Set();

function recordInboundWebhookFingerprint(callerLabel, roleLabel, msgType, summarySnippet) {
  totalWebhooksSinceBoot += 1;
  lastWebhookReceivedAtIso = new Date().toISOString();
  const cleanSummary = String(summarySnippet || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  lastWebhookSummary = (callerLabel + ' (' + roleLabel + ') | ' + msgType + (cleanSummary ? (' | ' + cleanSummary) : ''));
  console.log('[Titan Ingress] ' + lastWebhookSummary);
}

function getWebhookTelemetrySnapshot() {
  return {
    totalWebhooksSinceBoot,
    lastWebhookReceivedAtIso,
    lastWebhookSummary
  };
}

/**
 * Records the actual language spoken or typed by a 1:1 field caller.
 * Always takes precedence over static Airtable `Workers -> Language` so a Spanish
 * speaker on a shared phone or site never receives a Swahili reply.
 */
function recordCallerSpokenLanguage(phone, rawLangIso) {
  const cleanDigits = String(phone || '').replace(/\D/g, '');
  if (!cleanDigits || !rawLangIso) return;
  const norm = CONFIG.normalizeWorkerLanguageIso(rawLangIso, 'en');
  const entry = { lang: norm, updatedAtMs: Date.now() };
  lastSpokenLanguageByPhone.set(cleanDigits, entry);
  if (cleanDigits.length === 10) lastSpokenLanguageByPhone.set('1' + cleanDigits, entry);
  else if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) lastSpokenLanguageByPhone.set(cleanDigits.slice(1), entry);
}

/**
 * Resolves the 1:1 reply language for a worker:
 * 1. Explicit language detected in the current voice note / video / typed text (highest priority)
 * 2. Active 12-hour shift spoken-language memory for that phone
 * 3. Fallback to verified phone owner's `Workers -> Language` (clamped to ['en','es','fr','sw','hi','pa'])
 */
function resolveCallerReplyLanguage(phone, workerRecord = null, currentDetectedLang = null) {
  if (currentDetectedLang) {
    const normCurrent = CONFIG.normalizeWorkerLanguageIso(currentDetectedLang, 'en');
    recordCallerSpokenLanguage(phone, normCurrent);
    return normCurrent;
  }
  const cleanDigits = String(phone || '').replace(/\D/g, '');
  if (cleanDigits) {
    const mem = lastSpokenLanguageByPhone.get(cleanDigits);
    if (mem && (Date.now() - mem.updatedAtMs <= SPOKEN_LANG_MEMORY_TTL_MS)) {
      return mem.lang;
    }
  }
  const profileLang = workerRecord?.fields?.['Language'];
  return CONFIG.normalizeWorkerLanguageIso(profileLang, 'en');
}

function rememberRecentMediaContext(phone, contextObj = {}) {
  const cleanDigits = String(phone || '').replace(/\D/g, '');
  if (!cleanDigits) return;
  const payload = { ...contextObj, updatedAtMs: Date.now() };
  lastMediaEventByPhone.set(cleanDigits, payload);
  if (cleanDigits.length === 10) lastMediaEventByPhone.set('1' + cleanDigits, payload);
  else if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) lastMediaEventByPhone.set(cleanDigits.slice(1), payload);
}

function getFreshMediaContextForPhone(phone, maxAgeMs = POST_MEDIA_CONTEXT_TTL_MS) {
  const cleanDigits = String(phone || '').replace(/\D/g, '');
  if (!cleanDigits) return null;
  const entry = lastMediaEventByPhone.get(cleanDigits);
  if (!entry) return null;
  if (Date.now() - (entry.updatedAtMs || 0) > maxAgeMs) {
    lastMediaEventByPhone.delete(cleanDigits);
    return null;
  }
  return entry;
}

/**
 * Acquires a once-and-only-once atomic cron lock across container instances using
 * Supabase (`dark_matter_vault` marker check + insert) with local RAM guard fallback,
 * preventing duplicate 8 AM Radar, Friday 4 PM Briefing, and Month-End digests.
 */
async function acquireAtomicCronLock(config, lockKey) {
  const cleanKey = String(lockKey || '').trim();
  if (!cleanKey) return false;
  if (localAtomicCronLocks.has(cleanKey)) return false;
  localAtomicCronLocks.add(cleanKey);

  const cfg = config || CONFIG;
  if (!cfg?.supabase?.url || !cfg?.supabase?.serviceRoleKey) {
    return true;
  }

  try {
    const marker = '[CRON_LOCK:' + cleanKey + ']';
    const checkUrl =
      cfg.supabase.url +
      '/rest/v1/' +
      cfg.supabase.tableDarkMatter +
      '?site_name=eq.__CRON_LOCK__&raw_text=eq.' +
      encodeURIComponent(marker) +
      '&select=id&limit=1';

    const checkRes = await fetch(checkUrl, {
      method: 'GET',
      headers: {
        'apikey': cfg.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + cfg.supabase.serviceRoleKey
      }
    });

    if (checkRes && checkRes.ok) {
      const rows = await checkRes.json().catch(() => []);
      if (Array.isArray(rows) && rows.length > 0) {
        console.log('[Cron Lock] Skipping duplicate execution across container for ' + marker);
        return false;
      }
    }

    await fetch(cfg.supabase.url + '/rest/v1/' + cfg.supabase.tableDarkMatter, {
      method: 'POST',
      headers: {
        'apikey': cfg.supabase.serviceRoleKey,
        'Authorization': 'Bearer ' + cfg.supabase.serviceRoleKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        site_name: '__CRON_LOCK__',
        raw_text: marker,
        distilled_context: 'Atomic cron execution lock acquired by ' + (cfg.runtimeHost?.serviceId || 'primary')
      })
    }).catch(() => {});

    return true;
  } catch (err) {
    console.warn('[Cron Lock Fallback Warning]:', err.message);
    return true;
  }
}

function allocateNextInstallKitCode() {
  const seq = nextInstallKitSequence++;
  return 'KIT-' + String(seq).padStart(2, '0');
}

function normalizePhoneLookupKey(rawPhone) {
  if (whatsapp && typeof whatsapp.normalizeE164Phone === 'function') {
    const norm = whatsapp.normalizeE164Phone(rawPhone);
    if (norm) return norm;
  }
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return '1' + digits;
  return digits;
}

/**
 * Queues a full (>240-char) operational report or interactive card when a cold-window
 * recipient receives a concise <=165-char `titan_ops_alert`, auto-delivering the full
 * card the moment they reply and re-open their 24h WhatsApp session.
 */
function queueColdTextReportForAutoDrop(recipientPhone, reportTitle, fullText) {
  try {
    const cleanPhone = normalizePhoneLookupKey(recipientPhone);
    const bodyStr = String(fullText || '').trim();
    if (!cleanPhone || bodyStr.length < 40) return false;

    const now = Date.now();
    const existing = (pendingColdTextReports.get(cleanPhone) || []).filter(
      item => (now - (item.queuedAtMs || 0)) <= COLD_REPORT_QUEUE_TTL_MS
    );

    const safeTitle = String(reportTitle || 'Operations Update').trim().slice(0, 100);
    const deduped = existing.filter(item => item.title !== safeTitle && item.fullText !== bodyStr);
    deduped.push({
      title: safeTitle,
      fullText: bodyStr.slice(0, 4000),
      queuedAtMs: now
    });

    pendingColdTextReports.set(cleanPhone, deduped.slice(-4));
    return true;
  } catch (err) {
    console.warn('[Cold Report Queue Warning]:', err.message);
    return false;
  }
}

/**
 * Flushes BOTH queued cold-window PDF tax vouchers (`finance.flushPendingColdPdfsForRecipient`)
 * AND queued full-text executive/fabrication digests whenever a cold recipient replies.
 */
async function flushQueuedColdDeliveriesOnInboundReply(config, speakerPhone) {
  const cfg = config || CONFIG;
  const cleanPhone = normalizePhoneLookupKey(speakerPhone);
  if (!cleanPhone) return { pdfCount: 0, textCount: 0 };

  let pdfCount = 0;
  let textCount = 0;

  try {
    if (finance && typeof finance.flushPendingColdPdfsForRecipient === 'function') {
      const pdfFlush = await finance.flushPendingColdPdfsForRecipient(cfg, cleanPhone);
      pdfCount = Number(pdfFlush?.flushed || pdfFlush?.deliveredCount || 0);
    }
  } catch (pdfErr) {
    console.warn('[Cold PDF Auto-Drop Flush Warning]:', pdfErr.message);
  }

  try {
    const queuedReports = pendingColdTextReports.get(cleanPhone);
    if (Array.isArray(queuedReports) && queuedReports.length > 0) {
      pendingColdTextReports.delete(cleanPhone);
      const now = Date.now();
      const freshReports = queuedReports.filter(
        r => r?.fullText && (now - (r.queuedAtMs || 0)) <= COLD_REPORT_QUEUE_TTL_MS
      );
      for (const rep of freshReports) {
        await whatsapp.sendWhatsAppMessage(cfg, cleanPhone, rep.fullText, 1, false).catch(() => {});
        textCount += 1;
      }
      if (textCount > 0) {
        console.log('[Cold Report Auto-Drop] Flushed ' + textCount + ' queued full report(s) to +' + cleanPhone + ' on reply.');
      }
    }
  } catch (txtErr) {
    console.warn('[Cold Report Auto-Drop Flush Warning]:', txtErr.message);
  }

  return { pdfCount, textCount };
}

function rememberOutboundMessageFor131047Replay(wamid, recipientPhone, replayContext = {}) {
  try {
    const cleanId = String(wamid || '').trim();
    const cleanPhone = normalizePhoneLookupKey(recipientPhone);
    if (!cleanId || !cleanPhone) return;

    const now = Date.now();
    for (const [k, v] of outboundMessagePayloadsByWamid.entries()) {
      if (now - (v.timestamp || 0) > OUTBOUND_WAMID_CACHE_TTL_MS) {
        outboundMessagePayloadsByWamid.delete(k);
      }
    }

    const rawText = String(replayContext.text || replayContext.alertDetails || '').trim();
    let conciseTitle = String(replayContext.alertTitle || 'Bounce Padel Operations').slice(0, 100);
    let conciseDetails = String(replayContext.alertDetails || rawText).replace(/\s+/g, ' ').trim().slice(0, 165);

    if (rawText && whatsapp && typeof whatsapp.summarizeMessageForOpsTemplate === 'function') {
      const summarized = whatsapp.summarizeMessageForOpsTemplate(rawText, conciseTitle);
      if (!replayContext.alertTitle || replayContext.alertTitle === 'Bounce Padel Operations') {
        conciseTitle = summarized.title;
      }
      conciseDetails = summarized.details;
    }

    outboundMessagePayloadsByWamid.set(cleanId, {
      recipientPhone: cleanPhone,
      alertTitle: conciseTitle,
      alertDetails: conciseDetails,
      fullText: rawText.length > 240 ? rawText.slice(0, 4000) : null,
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
    const recipient = normalizePhoneLookupKey(statusObj.recipient_id || '') || 'unknown';
    const status = String(statusObj.status || 'unknown').toLowerCase();
    const msgId = String(statusObj.id || '').trim();
    const errorsArr = Array.isArray(statusObj.errors) ? statusObj.errors : [];
    const has131047 = errorsArr.some(e => {
      const code = Number(e?.code || 0);
      return code === 131047 || code === 131026 || String(e?.code || '').includes('131047');
    });

    if ((status === 'delivered' || status === 'read') && msgId && whatsapp && typeof whatsapp.markOutboundWamidDeliveredOrRead === 'function') {
      whatsapp.markOutboundWamidDeliveredOrRead(msgId);
    }

    let errSummary = errorsArr.length > 0
      ? errorsArr.map(e => ('' + (e.code) + ': ' + (e.error_data?.details || e.title || e.message || 'Unknown error'))).join(' | ')
      : null;

    if (status === 'failed' && has131047 && recipient !== 'unknown' && msgId && !replayed131047Wamids.has(msgId)) {
      replayed131047Wamids.add(msgId);

      // Mark any in-flight native PDF voucher as bounced so it auto-drops on next worker reply
      let bouncedPdf = null;
      try {
        if (finance && typeof finance.markQueuedPdfBouncedForAutoDrop === 'function') {
          bouncedPdf = finance.markQueuedPdfBouncedForAutoDrop(recipient);
        }
      } catch (e) {}

      const cachedPayload = outboundMessagePayloadsByWamid.get(msgId) || null;
      if (cachedPayload?.fullText) {
        queueColdTextReportForAutoDrop(recipient, cachedPayload.alertTitle, cachedPayload.fullText);
      }

      const replayTitle = bouncedPdf?.fileName
        ? ('Tax / Payment PDF Ready (' + bouncedPdf.fileName + ')')
        : (cachedPayload?.alertTitle || 'Bounce Padel Operations');
      const replayDetails = bouncedPdf?.signedVaultUrl
        ? ('Download PDF: ' + bouncedPdf.signedVaultUrl)
        : (cachedPayload?.alertDetails || 'New Bounce Padel update waiting — reply to open.');

      if (typeof CONFIG.dispatchColdOpsAlertTemplate === 'function') {
        CONFIG.dispatchColdOpsAlertTemplate(CONFIG, recipient, {
          alertOrSite: replayTitle,
          details: replayDetails,
          requestedBy: cachedPayload?.requestedBy || 'Titan OS'
        }).then(repRes => {
          if (repRes && repRes.ok) {
            console.log('[131047 Async Auto-Replay] Replayed concise Utility template to +' + recipient + ' for failed wamid ' + msgId);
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

  const nameByFullE164 = new Map();
  const nameByLast10 = new Map();

  for (const w of workers) {
    const full = normalizePhoneLookupKey(w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || '');
    const dispName = String(w.fields?.['Full Name'] || '').trim();
    if (full && dispName) {
      nameByFullE164.set(full, dispName);
      if (full.length <= 11) nameByLast10.set(full.slice(-10), dispName);
    }
  }
  for (const c of contacts) {
    const full = normalizePhoneLookupKey(getContactRawPhone(c.fields));
    const dispName = String(c.fields?.['Full Name'] || c.fields?.['Name'] || '').trim();
    if (full && dispName) {
      if (!nameByFullE164.has(full)) nameByFullE164.set(full, dispName);
      if (full.length <= 11 && !nameByLast10.has(full.slice(-10))) nameByLast10.set(full.slice(-10), dispName);
    }
  }

  const lines = recentMetaDeliveries.slice(0, 15).map(d => {
    const normRecip = normalizePhoneLookupKey(d.recipient);
    const label =
      nameByFullE164.get(normRecip) ||
      (normRecip.length <= 11 ? nameByLast10.get(normRecip.slice(-10)) : null) ||
      ('+' + (normRecip || d.recipient));
    const isHeld = d.status.includes('held');
    const icon = d.status === 'failed' ? '❌' : (d.status === 'read' ? '👀' : (d.status === 'delivered' ? '✅' : (isHeld ? '⏸️' : '📤')));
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
    '_Error 131047 = outside 24h window (auto-replayed via concise Utility template + auto-drop on reply)._'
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
  reportsFieldTypes: {},
  equipmentTable: 'Equipment',
  equipmentFields: []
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

/**
 * Returns active Gemini File API blueprint URIs, triggering a background forced re-upload
 * whenever cached URIs approach 24 hours of age (preventing Google's 48h File API TTL expiry
 * on containers running 3+ days continuously).
 */
function getActiveOracleURIs() {
  const ttlMs = CONFIG.gemini?.oracleUriRefreshTtlMs || (24 * 60 * 60 * 1000);
  if (lastOracleSyncAtMs > 0 && (Date.now() - lastOracleSyncAtMs >= ttlMs)) {
    lastOracleSyncAtMs = Date.now();
    syncOracleDocs(true).catch(err => {
      console.warn('[Oracle TTL Auto-Refresh Warning]:', err.message);
    });
  }
  if (Array.isArray(oracleFileURIs) && oracleFileURIs.length > 0) {
    return oracleFileURIs;
  }
  if (oracle && typeof oracle.getOracleFileURIs === 'function') {
    const live = oracle.getOracleFileURIs();
    if (Array.isArray(live) && live.length > 0) {
      oracleFileURIs = live;
      if (!lastOracleSyncAtMs) lastOracleSyncAtMs = Date.now();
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
    const ttlMs = CONFIG.gemini?.oracleUriRefreshTtlMs || (24 * 60 * 60 * 1000);
    const isStaleBeyond24h = lastOracleSyncAtMs === 0 || (Date.now() - lastOracleSyncAtMs >= (ttlMs - 60000));
    const effectiveForce = Boolean(forceRefresh || isStaleBeyond24h);

    const synced = await oracle.syncOracleDocs(CONFIG, effectiveForce);
    if (Array.isArray(synced) && synced.length > 0) {
      oracleFileURIs = synced;
      lastOracleSyncAtMs = Date.now();
    } else if (typeof oracle.getOracleFileURIs === 'function') {
      const fallbackUris = oracle.getOracleFileURIs();
      if (Array.isArray(fallbackUris)) {
        oracleFileURIs = fallbackUris;
        if (fallbackUris.length > 0) lastOracleSyncAtMs = Date.now();
      }
    }
    console.log('[Oracle RAG Engine] Active blueprint URIs synced in Gemini File API: ' + oracleFileURIs.length + (effectiveForce ? ' (Fresh 24h File API Upload)' : ''));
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
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 28000);
      try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timer);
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
      } catch (err) {
        clearTimeout(timer);
        if (attempt === retries) throw err;
        await new Promise(r => setTimeout(r, 1200 * Math.pow(2, attempt)));
      }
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

      const equipmentMeta =
        tables.find(t => t.name.trim().toLowerCase() === 'equipment') ||
        tables.find(t => /\bequipment|asset|tool\b/i.test(t.name));
      if (equipmentMeta) {
        airtableSchemaCache.equipmentTable = equipmentMeta.name;
        airtableSchemaCache.equipmentFields = (equipmentMeta.fields || []).map(f => f.name);
      }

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
        for (const rec of fresh) {
          if (rec?.fields && typeof rec.fields['Site Name'] === 'string') {
            rec.fields['Site Name'] = rec.fields['Site Name'].trim();
          }
          const rawLoc = String(rec?.fields?.['Site location'] || '').trim();
          const coordMatch = rawLoc.match(/^(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
          if (coordMatch && !geoOutlierWarnedSiteIds.has(rec.id)) {
            const lat = parseFloat(coordMatch[1]);
            const lon = parseFloat(coordMatch[2]);
            // Flag probable geocoding typos outside North America / Caribbean (e.g. lon > -45 in Europe or lat > 60 in remote Alaska)
            if (Number.isFinite(lat) && Number.isFinite(lon) && (lon > -45 || lat > 60 || lat < 15)) {
              geoOutlierWarnedSiteIds.add(rec.id);
              console.warn('[Geo Outlier Watch] Site "' + (rec.fields['Site Name'] || rec.id) + '" has non-standard coordinates (' + lat + ', ' + lon + ') — verify Site location in Airtable.');
            }
          }
        }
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
        for (const rec of freshData) {
          if (rec?.fields && typeof rec.fields['Site Name'] === 'string') {
            rec.fields['Site Name'] = rec.fields['Site Name'].trim();
          }
        }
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
  else if (tableName === 'Equipment') resolvedTable = airtableSchemaCache.equipmentTable;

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
CONFIG.recordInboundWebhookFingerprint = recordInboundWebhookFingerprint;
CONFIG.getWebhookTelemetrySnapshot = getWebhookTelemetrySnapshot;
CONFIG.recordCallerSpokenLanguage = recordCallerSpokenLanguage;
CONFIG.resolveCallerReplyLanguage = resolveCallerReplyLanguage;
CONFIG.rememberRecentMediaContext = rememberRecentMediaContext;
CONFIG.getFreshMediaContextForPhone = getFreshMediaContextForPhone;
CONFIG.acquireAtomicCronLock = acquireAtomicCronLock;
CONFIG.recentLoggedSweepsByPhone = recentLoggedSweepsByPhone;
CONFIG.recentReceiptFingerprints = recentReceiptFingerprints;
CONFIG.activeWorkerTravelFloats = activeWorkerTravelFloats;
CONFIG.pendingJoyBroadcastSessions = pendingJoyBroadcastSessions;
CONFIG.pendingColdTextReports = pendingColdTextReports;
CONFIG.queueColdTextReportForAutoDrop = queueColdTextReportForAutoDrop;
CONFIG.flushQueuedColdDeliveriesOnInboundReply = flushQueuedColdDeliveriesOnInboundReply;
CONFIG.registerRecentSweepForSwitch = (speakerPhone, sweepObj = {}) => {
  const cleanSpeaker = normalizePhoneLookupKey(speakerPhone);
  if (!cleanSpeaker) return null;
  const sweepKey = String(sweepObj.reportId || ('swp_' + Date.now()));
  const snapshot = {
    sweepKey,
    reportRecordId: sweepObj.reportId || null,
    siteId: sweepObj.siteId || null,
    siteName: sweepObj.siteName || 'Previous Court',
    priorSiteGate: sweepObj.previousSiteSnapshot?.currentGate || null,
    priorSiteNote: sweepObj.previousSiteSnapshot?.lastNote || '',
    patchedSiteFields: sweepObj.appliedSitePatch || null,
    heroUrl: Array.isArray(sweepObj.mediaLinks) ? (sweepObj.mediaLinks[0] || null) : null,
    updatedAtMs: Date.now()
  };
  recentLoggedSweepsByPhone.set(cleanSpeaker, snapshot);
  recentLoggedSweepsByPhone.set(sweepKey, snapshot);
  return sweepKey;
};
CONFIG.sendWhatsAppButtons = (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, body, btns);
// === END OF CHUNK 2 OF 18 ===
// === START OF CHUNK 3 OF 18 ===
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

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    let uploadRes = null;
    try {
      uploadRes = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Content-Length': String(buffer.length),
          'X-Goog-Upload-Offset': '0',
          'X-Goog-Upload-Command': 'upload, finalize'
        },
        body: buffer,
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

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
        const pollCtrl = new AbortController();
        const pollTimer = setTimeout(() => pollCtrl.abort(), 12000);
        try {
          const pollRes = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/' + (fileName) + '?key=' + (config.gemini.apiKey),
            { signal: pollCtrl.signal }
          );
          if (pollRes && pollRes.ok) {
            const pollData = await pollRes.json();
            if (pollData.state === 'ACTIVE') return fileUri;
            if (pollData.state === 'FAILED') {
              console.warn('[Gemini File API] Video processing failed for ' + (fileName));
              return null;
            }
          }
        } catch (pollErr) {
          console.warn('[Gemini File API] Poll warning:', pollErr.message);
        } finally {
          clearTimeout(pollTimer);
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

/**
 * Inspects a field video for spoken voice instructions, ACTUAL spoken language ISO
 * (strictly clamped to ['en', 'es', 'fr', 'sw', 'hi', 'pa'] — never inferred from crew names),
 * spoken sibling/new court names (for automatic court binding switch), broken-tool flags,
 * and visual court-framing presence (clamping `is_pure_command_query = false` whenever
 * physical padel court framing/glass/mesh/turf is visible in the video).
 */
async function extractVideoVisualAndSpokenIntent(config, mediaItem, registeredSiteNames = [], boundSite = null) {
  try {
    if (!config?.gemini?.apiKey || !mediaItem) return null;
    const mediaPart = buildGeminiMediaPart(mediaItem);
    if (!mediaPart) return null;

    const boundSiteName = boundSite ? getSiteDisplayName(boundSite) : 'None';
    const captionHint = String(mediaItem.caption || '').trim();

    const prompt =
      'Inspect this Bounce Padel video for BOTH spoken voice audio and visual evidence.\n' +
      'Bound Site: ' + (boundSiteName) + '\n' +
      (captionHint ? ('Attached Caption: "' + captionHint + '"\n') : '') +
      'Registered Sites: ' + (JSON.stringify(registeredSiteNames.slice(0, 140))) + '\n' +
      'Return STRICTLY JSON:\n' +
      '{\n' +
      '  "has_spoken_voice": false,\n' +
      '  "detected_language_iso": "en",\n' +
      '  "spoken_transcript_native": "",\n' +
      '  "spoken_transcript_en": "",\n' +
      '  "referenced_site_name": null,\n' +
      '  "shows_physical_court_framing": false,\n' +
      '  "reports_broken_tool_or_equipment": false,\n' +
      '  "broken_tool_summary": null,\n' +
      '  "is_pure_command_query": false,\n' +
      '  "command_intent": "NONE | NAVIGATION_QUERY | COURT_SPECS_QUERY | LEDGER_QUERY | QBO_ANALYST_QUERY | READINESS_QUERY | INVENTORY_QUERY | EQUIPMENT_QUERY | LOGISTICS_DISPATCH | INSTALL_KIT_SIGNOFF | PAYROLL_SUBMISSION"\n' +
      '}\n' +
      'Rules:\n' +
      '1. `detected_language_iso` MUST be detected strictly from the actual spoken words in the audio waveform (or caption if silent) and MUST be one of ["en", "es", "fr", "sw", "hi", "pa"]. If silent or background noise only, output "en". NEVER guess language from worker or site names.\n' +
      '2. Set `shows_physical_court_framing = true` if a padel court slab, steel posts/frames, wire mesh panels, glass panels, lights, or turf are visually shown in the video.\n' +
      '3. If the speaker names a specific court or sibling court (e.g. "Court 2", "Trounce Court 3", "Carpell", "Sherbrooke"), populate `referenced_site_name` (matching Registered Sites if present, or their spoken court name).\n' +
      '4. Set `reports_broken_tool_or_equipment = true` if the video/caption shows or reports a broken drill, hammer drill, suction cup lifter, grinder, laser, or trailer issue.\n' +
      '5. Set `is_pure_command_query = true` ONLY if `shows_physical_court_framing` is FALSE AND the speaker is explicitly executing a command, signing off on a hardware kit (INSTALL_KIT_SIGNOFF), submitting hours/pay (PAYROLL_SUBMISSION), asking a direct question, or requesting a logistics run. If physical court build/maintenance progress is visible, `is_pure_command_query` MUST be `false`.';

    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts: [{ text: prompt }, mediaPart] }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (!res || !res.ok) return null;
    const data = await res.json();
    const rawJson = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    const parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());

    parsed.detected_language_iso = CONFIG.normalizeWorkerLanguageIso(parsed.detected_language_iso, 'en');
    // Hard deterministic clamp: never hijack a physical court progress video into a pure command query
    if (parsed.shows_physical_court_framing === true && parsed.command_intent !== 'INSTALL_KIT_SIGNOFF') {
      parsed.is_pure_command_query = false;
    }
    return parsed;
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
  if (/\b(el|la|los|las|está|están|pista|jaula|vidrio|luces|progreso|trabajo|instalación|completado|pendiente|cancha|malla|césped|habari|sawa|kazi|uwanja|vioo|chuma|asante|tayari|terrain|vitres|lumières|gazon|terminé|installé|kaam|ghante|theek|veere|paaji|kamm|shukriya)\b/i.test(s)) {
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

/**
 * Translates an operational 1:1 worker reply or Quebec (fr-CA) client Joy Cannon narrative
 * into one of Bounce Padel's 6 supported languages (['en', 'es', 'fr', 'sw', 'hi', 'pa']).
 * Preserves URLs, codes (`KIT-01`, `#RKMD`), court names, and numbers verbatim.
 */
async function translateTextToTargetLanguage(text, targetLangIso = 'en', dialectHint = '') {
  const raw = String(text || '').trim();
  const normLang = CONFIG.normalizeWorkerLanguageIso(targetLangIso, 'en');
  if (!raw || normLang === 'en' || !CONFIG.gemini.apiKey) return raw;

  const langLabelMap = {
    es: 'natural Latin American / Spanish construction field Spanish',
    fr: dialectHint === 'fr-CA'
      ? 'professional Québécois / Canadian French (fr-CA) for a padel court client in Quebec'
      : 'natural Canadian French (fr-CA)',
    sw: 'natural East African Swahili (Kiswahili)',
    hi: 'natural, clear Hindi',
    pa: 'natural, clear Punjabi (Gurmukhi script)'
  };
  const targetLabel = langLabelMap[normLang] || 'English';

  try {
    const prompt =
      'Translate the following Bounce Padel court operations message into ' + targetLabel + '.\n' +
      'Rules:\n' +
      '1. Preserve all WhatsApp *bold* formatting, emojis, URLs, proper court/client names, dollar amounts, and reference codes (like KIT-01 or #RKMD) exactly.\n' +
      '2. Output ONLY the translated message with zero preamble or quotes:\n\n' +
      raw;

    const res = await callGeminiResilient(CONFIG, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (res && res.ok) {
      const data = await res.json();
      const out = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      if (out) return out;
    }
  } catch (err) {
    console.warn('[Target Language Translator] Fallback (' + normLang + '):', err.message);
  }
  return raw;
}

CONFIG.translateTextToEnglish = translateTextToEnglish;
CONFIG.translateTextToTargetLanguage = translateTextToTargetLanguage;

function detectBrokenToolOrEquipmentSignal(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return false;
  return /\b(?:(?:drill|hammer\s*drill|rotary\s*hammer|sds|impact|grinder|angle\s*grinder|saw|laser|level|suction\s*cup|glass\s*lifter|generator|compressor|vacuum|charger|battery|trailer)\s+(?:is\s+|was\s+|just\s+)?(?:broke|broken|dead|died|burned\s+out|burnt\s+out|fried|snapped|stopped\s+working|not\s+working|damaged)|(?:broke|broken|burned\s+out|burnt\s+out|fried)\s+(?:the\s+|our\s+|my\s+|a\s+)?(?:drill|hammer\s*drill|rotary\s*hammer|sds|impact|grinder|saw|laser|suction\s*cup|glass\s*lifter|generator|compressor|vacuum)|buy\s+(?:a\s+)?new\s+(?:drill|hammer\s*drill|grinder|saw|laser|battery))\b/i.test(s);
}

CONFIG.detectBrokenToolOrEquipmentSignal = detectBrokenToolOrEquipmentSignal;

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
        'Reject photos that are heavily motion-blurred, pointed mostly at the ceiling/roof/floor, dark/unreadable, or extreme close-ups of trash/broken tools.\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "best_index": 0,\n' +
        '  "score": 8,\n' +
        '  "is_client_worthy": true,\n' +
        '  "is_broken_tool_closeup": false,\n' +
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
    const worthy = parsed.is_client_worthy === true && score >= 6 && parsed.is_broken_tool_closeup !== true;
    const reason = String(parsed.reason || '').trim();

    console.log('[Joy Cannon Hero Gate] Best idx=' + idx + ' | Score=' + score + '/10 | ClientWorthy=' + worthy + ' | ' + reason);

    return {
      heroUrl: worthy ? recentImages[idx].url : newestSignedUrl,
      heroBuffer: recentImages[idx]?.item?.buffer || generateValidBouncePadelBannerPngBuffer(600, 315),
      isClientWorthy: worthy,
      isBrokenToolCloseup: parsed.is_broken_tool_closeup === true,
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
  workerReplyLang = null,
  verifiedGates,
  workerNativeSummary,
  englishLedgerSummary,
  signedMediaUrls,
  discoveredSchema,
  clientHeroUrl = undefined
}) {
  const isMaintenance = siteRecord?.fields?.['Workflow Mode'] === 'MAINTENANCE';
  const progress = computeSiteGateProgress(siteRecord, verifiedGates);
  const resolvedWorkerLang = CONFIG.normalizeWorkerLanguageIso(workerReplyLang || 'en', 'en');
  const clientLang = CONFIG.getClientBroadcastLanguageForSite(siteRecord);
  const namedEnglishSummary = replaceGateNumbersWithNames(englishLedgerSummary, 'en', siteRecord);
  const namedWorkerSummary = replaceGateNumbersWithNames(workerNativeSummary || englishLedgerSummary, resolvedWorkerLang, siteRecord);
  const latestMediaUrl = Array.isArray(signedMediaUrls) && signedMediaUrls.length > 0
    ? signedMediaUrls[signedMediaUrls.length - 1]
    : '';
  const cachedFreshSiteHero = siteRecord?.id ? latestSiteBatchHeroUrls.get(siteRecord.id)?.imageUrl : null;
  const resolvedHeroCaptureUrl = clientHeroUrl || cachedFreshSiteHero || latestMediaUrl;

  if (!isMaintenance && siteRecord) {
    fireAutonomousGateBomTriggers(siteRecord, progress.latestMilestoneNum);
  }

  // All Airtable `Sites` and `Reports 2` ledger fields stay strictly in English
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
  const isQcFrench = clientLang === 'fr';
  if (!isMaintenance) {
    const filledBlocks = Math.round(progress.ratio * 10);
    const progressBar = ('[' + ('█'.repeat(filledBlocks)) + ('░'.repeat(10 - filledBlocks)) + '] ' + (progress.percentInt) + '%');

    if (isQcFrench) {
      joyCannonMessage = [
        '🎾 *BOUNCE PADEL | MISE À JOUR DU CHANTIER*',
        '━━━━━━━━━━━━━━━━━━━━',
        ('🏟️ *Projet :* ' + (siteRecord ? getSiteDisplayName(siteRecord) : 'Terrain actif')),
        ('🏁 *Étape :* ' + (progress.milestoneTitleFr || progress.milestoneTitleEn)),
        ('📊 *Progression :* ' + (progressBar)),
        '━━━━━━━━━━━━━━━━━━━━',
        namedEnglishSummary,
        resolvedHeroCaptureUrl ? ('\n📸 *Dernière photo du chantier :*\n' + (resolvedHeroCaptureUrl)) : '',
        '\n_Serve. Love. — Bounce Padel_'
      ]
        .filter(Boolean)
        .join('\n');
    } else {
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
  }

  return {
    siteFields,
    reportFields,
    joyCannonMessage,
    workerPunchCardSummary: namedWorkerSummary,
    heroImageUrl: resolvedHeroCaptureUrl,
    clientLanguage: clientLang,
    templateParams: {
      locale: isQcFrench ? 'fr' : 'en',
      courtName: siteRecord ? getSiteDisplayName(siteRecord) : 'Bounce Padel Court',
      phaseLabel: isMaintenance
        ? (isQcFrench ? 'Entretien terminé' : 'Maintenance Complete')
        : (isQcFrench ? (progress.milestoneTitleFr || progress.milestoneTitleEn) : progress.milestoneTitleEn),
      progressLabel: isMaintenance
        ? (isQcFrench ? '100 % — Prêt à jouer' : '100% — Ready for Play')
        : (isQcFrench
            ? (progress.percentInt + ' % (' + progress.verifiedActiveCount + '/' + progress.totalActiveGates + ') — En bonne voie')
            : (progress.percentInt + '% (' + progress.verifiedActiveCount + '/' + progress.totalActiveGates + ') — On Track')),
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
        const pinTagMatch = noteText.match(new RegExp('\\s*((?:\\[PIN_LEDGER:[^\\]]+\\]|\\[JC_CH:[0-5]\\])(?:\\s+(?:\\[PIN_LEDGER:[^\\]]+\\]|\\[JC_CH:[0-5]\\]))*)\\s*' + RX_END));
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
        const cleanRawNote = String(rawNote).split('\nVault:')[0].replace(/\[PIN_LEDGER:[^\]]+\]/g, '').replace(/\[JC_CH:[0-5]\]/g, '').trim();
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

    const writeResult = await baseWriteFn(tableName, enrichedPayload, recordId, retries);

    // Track logged field sweeps on `Reports 2` & `Sites` so the worker can tap `🔄 Wrong Court? Switch`
    // and atomically move the sweep + trigger Executive Joy-Cannon preview on unsubscribed new installs.
    try {
      if (writeResult?.success && batchContext) {
        const cleanSpeaker = String(batchContext.speakerPhone || batchContext.dispatchTarget || '').replace(/\D/g, '');
        if ((tableName === 'Reports 2' || tableName === airtableSchemaCache.reportsTable) && writeResult.record?.id) {
          batchContext.lastCreatedReportId = writeResult.record.id;
          batchContext.lastReportPayload = { ...enrichedPayload };
        }
        if ((tableName === 'Sites' || tableName === airtableSchemaCache.sitesTable) && targetSite?.id) {
          batchContext.lastPatchedSiteId = targetSite.id;
          batchContext.lastPatchedSiteFields = { ...enrichedPayload };
        }
        if (cleanSpeaker && (batchContext.lastCreatedReportId || batchContext.lastPatchedSiteId) && targetSite?.id) {
          const sweepKey = (batchContext.lastCreatedReportId || ('swp_' + Date.now()));
          const sweepSnapshot = {
            sweepKey,
            reportRecordId: batchContext.lastCreatedReportId || null,
            reportPayload: batchContext.lastReportPayload || null,
            siteId: targetSite.id,
            siteName: getSiteDisplayName(targetSite),
            priorSiteGate: targetSite.fields?.['Current Gate'] || null,
            priorSiteNote: targetSite.fields?.['Last Note'] || '',
            patchedSiteFields: batchContext.lastPatchedSiteFields || null,
            workerId: batchContext.worker?.id || null,
            workerName: batchContext.callerIdentity?.name || 'Field Installer',
            heroUrl: batchContext.freshHeroImageUrl || null,
            updatedAtMs: Date.now()
          };
          recentLoggedSweepsByPhone.set(cleanSpeaker, sweepSnapshot);
          recentLoggedSweepsByPhone.set(sweepKey, sweepSnapshot);
          rememberRecentMediaContext(cleanSpeaker, {
            kind: 'sweep',
            sweepKey,
            reportId: sweepSnapshot.reportRecordId,
            siteId: targetSite.id,
            siteName: sweepSnapshot.siteName
          });
        }
      }
    } catch (trackErr) {
      console.warn('[Sweep Mover Tracker Warning]:', trackErr.message);
    }

    return writeResult;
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

        // Audio/message-first 6-language resolution (never blind static profile override)
        const recipientLang = resolveCallerReplyLanguage(cleanTarget, recipientWorker, null);

        if (
          messageText.includes('BUILD MILESTONE UPDATE') ||
          messageText.includes('COURT STATUS UPDATE') ||
          messageText.includes('MISE À JOUR DU CHANTIER')
        ) {
          const projectMatch = messageText.match(/(?:Project|Projet)\s*:\*?\s*([^\n]+)/i);
          const projectName = projectMatch ? projectMatch[1].trim() : '';
          const matchedSite = (projectName && Array.isArray(memoryCache.sites))
            ? memoryCache.sites.find(s => getSiteDisplayName(s).toLowerCase() === projectName.toLowerCase())
            : null;

          const isQcSite = matchedSite ? CONFIG.isQuebecSite(matchedSite) : messageText.includes('MISE À JOUR DU CHANTIER');
          const clientLang = isQcSite ? 'fr' : 'en';

          const gateMatch = messageText.match(/\b(?:Gate|Puerta|Fase|Étape|Etape|Hatua)\s*#?\s*(\d{1,2})\b/i);
          const milestoneTitle = gateMatch
            ? getGateName(parseInt(gateMatch[1], 10), clientLang, matchedSite)
            : extractMilestoneTitleFromText(messageText, matchedSite);

          const lines = messageText.split('\n');
          const captureIdx = lines.findIndex(l => l.includes('Latest Site Capture') || l.includes('Dernière photo du chantier'));
          const dividerIndices = lines.reduce((acc, l, idx) => (l.startsWith('━━') || l.startsWith('──') ? [...acc, idx] : acc), []);
          const bodyStart = dividerIndices.length >= 2 ? dividerIndices[1] + 1 : 4;
          const bodyEnd = captureIdx > bodyStart ? captureIdx : lines.length;

          const headerLines = lines.slice(0, bodyStart).map(line => {
            if (isQcSite) {
              if (line.includes('BUILD MILESTONE UPDATE') || line.includes('COURT STATUS UPDATE')) {
                return '🎾 *BOUNCE PADEL | MISE À JOUR DU CHANTIER*';
              }
              if (/Project:\*?/i.test(line) && projectName) {
                return ('🏟️ *Projet :* ' + projectName);
              }
            }
            if (gateMatch && matchedSite && (line.includes('Progress:') || line.includes('Progression :'))) {
              const prog = computeSiteGateProgress(matchedSite, parseInt(gateMatch[1], 10));
              const filled = Math.round(prog.ratio * 10);
              const bar = ('[' + ('█'.repeat(filled)) + ('░'.repeat(10 - filled)) + '] ' + (prog.percentInt) + '%');
              return isQcSite ? ('📊 *Progression :* ' + bar) : ('📊 *Progress:* ' + bar);
            }
            return replaceGateNumbersWithNames(line, clientLang, matchedSite);
          });

          if (milestoneTitle && !headerLines.some(l => l.includes('Milestone:') || l.includes('Phase:') || l.includes('Étape :'))) {
            const projIdx = headerLines.findIndex(l => l.includes('Project:') || l.includes('Projet :'));
            const insertAt = projIdx >= 0 ? projIdx + 1 : 2;
            const displayPhase = isQcSite && gateMatch
              ? getGateName(parseInt(gateMatch[1], 10), 'fr', matchedSite)
              : milestoneTitle;
            headerLines.splice(insertAt, 0, isQcSite ? ('🏁 *Étape :* ' + displayPhase) : ('🏁 *Phase:* ' + displayPhase));
          }

          const narrativeLines = lines.slice(bodyStart, bodyEnd).filter(l => l.trim().length > 0);
          let processedNarrative = '';
          if (narrativeLines.length > 0) {
            const englishNarrative = await translateTextToEnglish(narrativeLines.join('\n'));
            const namedEnglish = replaceGateNumbersWithNames(englishNarrative, 'en', matchedSite);
            processedNarrative = isQcSite
              ? await translateTextToTargetLanguage(namedEnglish, 'fr', 'fr-CA')
              : namedEnglish;
          }

          let captureTail = captureIdx >= 0 ? ['', ...lines.slice(captureIdx)] : [];
          const freshSiteHeroUrl = matchedSite?.id ? latestSiteBatchHeroUrls.get(matchedSite.id)?.imageUrl : null;
          const heroOut = freshSiteHeroUrl || (captureIdx >= 0 ? (lines[captureIdx + 1] || '') : '');
          if (heroOut && heroOut.startsWith('http')) {
            captureTail = [
              '',
              isQcSite ? '📸 *Dernière photo du chantier :*' : '📸 *Latest Site Capture:*',
              heroOut,
              '\n_Serve. Love. — Bounce Padel_'
            ];
          }

          const rebuiltLines = [
            ...headerLines,
            ...(processedNarrative ? [processedNarrative] : []),
            ...captureTail
          ];
          messageText = rebuiltLines.join('\n');
        } else if (/\b(?:Gate|Puerta|Fase|Étape|Etape|Hatua)\s*#?\s*\d{1,2}\b/i.test(messageText)) {
          // Only localize 1:1 worker punch cards; back-office/iNOC/ledger cards (`TITAN OS |`) stay strictly English
          const isBackOfficeCard = /TITAN OS\s*\||WEEKLY EXECUTIVE|FIELD OPERATIONS REPORT|iNOC CENTRAL|PAYROLL PILL|SUPPLIER BILLS|MAINTENANCE RADAR|SALES LEAD|SUPERVISOR TICKET|FIELD & SHOP DISPATCH/i.test(messageText);
          const boundId = whatsapp.getUserBoundSiteId ? whatsapp.getUserBoundSiteId(cleanTarget) : null;
          const boundSite = (boundId && Array.isArray(memoryCache.sites))
            ? memoryCache.sites.find(s => s.id === boundId)
            : null;
          messageText = replaceGateNumbersWithNames(messageText, isBackOfficeCard ? 'en' : recipientLang, boundSite);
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
CONFIG.uploadFreshBufferToSupabaseSignedUrl = uploadFreshBufferToSupabaseSignedUrl;
CONFIG.extractFreshKeyframeJpegFromVideoBuffer = extractFreshKeyframeJpegFromVideoBuffer;
// === END OF CHUNK 3 OF 18 ===
// === START OF CHUNK 4 OF 18 ===
// ====================================================================
// 2B-LIST & 2C. INTERACTIVE LIST DRAWER, CROSS-CITY PIN DRIFT, 1-TAP COURT MOVER & SUBSCRIBER ENGINE
// ====================================================================

/**
 * Tail-preserving 20-character button title formatter so sibling courts with long
 * shared venue prefixes (e.g. "North Padel Club Court 1/2/3" or "Fairgrounds Leaside Court 4")
 * preserve their distinguishing trailing court number ("North Padel…Ct 1") instead of
 * colliding into three identical "North Padel Club Co…" buttons.
 */
function formatTailPreservingCourtButtonLabel(rawCourtName, maxLen = 20) {
  const clean = String(rawCourtName || 'Select Court').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;

  const courtTailMatch = clean.match(/^(.*?)\s*(?:[-–—]\s*)?\b(?:court|ct\.?|pista|cancha|terrain)\s*#?\s*(\d{1,2}|[A-Z])\b$/i);
  if (courtTailMatch && courtTailMatch[1] && courtTailMatch[2]) {
    const tail = (' Ct ' + courtTailMatch[2]);
    const headBudget = maxLen - tail.length - 1; // 1 char for '…'
    if (headBudget >= 4) {
      return (courtTailMatch[1].trim().slice(0, headBudget).trim() + '…' + tail).slice(0, maxLen);
    }
  }

  const trailingNumMatch = clean.match(/^(.*?)\s+(#?\d{1,2}|[A-Z])$/);
  if (trailingNumMatch && trailingNumMatch[1] && trailingNumMatch[2]) {
    const tail = (' ' + trailingNumMatch[2]);
    const headBudget = maxLen - tail.length - 1;
    if (headBudget >= 4) {
      return (trailingNumMatch[1].trim().slice(0, headBudget).trim() + '…' + tail).slice(0, maxLen);
    }
  }

  return (clean.slice(0, maxLen - 1).trim() + '…').slice(0, maxLen);
}

CONFIG.formatTailPreservingCourtButtonLabel = formatTailPreservingCourtButtonLabel;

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
    const safeTitle = formatTailPreservingCourtButtonLabel(rawTitle, 24);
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

/**
 * Evaluates hyperlocal Open-Meteo wind, rain, temperature, and dew-point tripwires on the
 * FIRST daily field interaction with any outdoor court (even when the crew checks in via
 * spoken court name or morning video sweep without dropping a GPS pin). Cached 3h per court.
 */
async function ensureFirstTouchDailyWeatherTripwire(siteRecord, callerName = 'Field Crew', dispatchTarget = null, speakerPhone = '') {
  try {
    if (!siteRecord?.id || isExecutiveOrOperationalSite(siteRecord)) return null;
    if (whatsapp && typeof whatsapp.isIndoorSite === 'function' && whatsapp.isIndoorSite(siteRecord)) {
      return { safe: true, indoorBypass: true };
    }

    const cached = dailySiteWeatherCheckedCache.get(siteRecord.id);
    if (cached && (Date.now() - cached.checkedAtMs <= DAILY_WEATHER_CHECK_CACHE_TTL_MS)) {
      return cached;
    }

    let lat = null;
    let lon = null;
    const pin = speakerPhone ? whatsapp.lastDroppedCoordinates?.get(String(speakerPhone).replace(/\D/g, '')) : null;
    if (pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lon)) {
      lat = pin.lat;
      lon = pin.lon;
    } else {
      const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, siteRecord, airtableWriteWithAutoDrop).catch(() => null);
      if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
        lat = coords.lat;
        lon = coords.lon;
      }
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || typeof evaluateWeatherTripwires !== 'function') {
      return null;
    }

    const weatherCheck = await evaluateWeatherTripwires(lat, lon, siteRecord);
    dailySiteWeatherCheckedCache.set(siteRecord.id, {
      checkedAtMs: Date.now(),
      safe: weatherCheck.safe,
      warnings: weatherCheck.warnings || []
    });

    await syncAutonomousWeatherHoldToSite(siteRecord, weatherCheck, callerName);

    if (!weatherCheck.safe && !weatherCheck.indoorBypass && dispatchTarget && Array.isArray(weatherCheck.warnings) && weatherCheck.warnings.length > 0) {
      const siteName = getSiteDisplayName(siteRecord);
      const workerLang = resolveCallerReplyLanguage(speakerPhone || dispatchTarget, null, null);
      let holdAlert =
        '⚠️ *WEATHER & ADHESIVE SAFETY HOLD — ' + siteName + '*\n' +
        weatherCheck.warnings.join('\n');
      if (workerLang !== 'en') {
        holdAlert = await translateTextToTargetLanguage(holdAlert, workerLang);
      }
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, holdAlert).catch(() => {});
    }

    return weatherCheck;
  } catch (err) {
    console.warn('[First-Touch Weather Tripwire Warning]:', err.message);
    return null;
  }
}

CONFIG.ensureFirstTouchDailyWeatherTripwire = ensureFirstTouchDailyWeatherTripwire;

/**
 * Dispatches an Executive / iNOC Joy-Cannon Preview whenever a net-new structural
 * milestone clears on an active installation whose `Subscribed Phones` column is still
 * blank (typical on Day-1 / Week-1 new installs before client vCards are dropped),
 * ensuring Executive HQ never misses a new build going up.
 */
async function maybeSendUnsubscribedInstallJoyPreview(siteRecord, preSweepGateStr, updatedSiteRecord, workerName = 'Field Crew', heroUrl = null) {
  try {
    if (!siteRecord?.id || !updatedSiteRecord?.fields || !CONFIG.meta?.targetVerifiedPhone) return;
    if (isExecutiveOrOperationalSite(updatedSiteRecord) || isArchivedOrLostSite(updatedSiteRecord)) return;
    const f = updatedSiteRecord.fields;
    if (String(f['Workflow Mode'] || '').toUpperCase() === 'MAINTENANCE') return;

    const rawSubs = [
      f['Subscribed Phones'],
      f['Subscriber Phones'],
      f['Client Phone']
    ].filter(Boolean).join(',').replace(/\D/g, '');

    if (rawSubs.length >= 10) {
      return; // Site already has external client subscribers receiving normal Joy Cannon fan-out
    }

    const newGateStr = String(f['Current Gate'] || '').trim();
    if (!newGateStr || newGateStr === String(preSweepGateStr || '').trim()) {
      return; // No net-new milestone progression on this sweep
    }

    const siteName = getSiteDisplayName(updatedSiteRecord);
    const compRaw = f['Completion %'];
    const compPct = typeof compRaw === 'number'
      ? (compRaw <= 1 && compRaw > 0 ? Math.round(compRaw * 100) : Math.round(compRaw))
      : (parseInt(String(compRaw || '0').replace('%', ''), 10) || 0);
    const filled = Math.max(0, Math.min(10, Math.round(compPct / 10)));
    const bar = ('[' + ('█'.repeat(filled)) + ('░'.repeat(10 - filled)) + '] ' + compPct + '%');
    const latestNoteLine = String(f['Last Note'] || '')
      .split('\n')[0]
      .replace(/^\[FORENSIC SWEEP\]\s*[^:]+:\s*/i, '')
      .trim()
      .slice(0, 340);

    const resolvedHero = heroUrl || latestSiteBatchHeroUrls.get(updatedSiteRecord.id)?.imageUrl || '';
    const qcTag = CONFIG.isQuebecSite(updatedSiteRecord) ? ' _(QC `fr-CA` Ready)_' : '';

    const previewCard = [
      '🎾 *TITAN OS | INTERNAL JOY CANNON PREVIEW*' + qcTag,
      '━━━━━━━━━━━━━━━━━━━━',
      ('🏟️ *New Install:* *' + siteName + '*'),
      ('👷 *Crew Lead:* ' + workerName),
      ('🏁 *Milestone Cleared:* ' + replaceGateNumbersWithNames(newGateStr, 'en', updatedSiteRecord)),
      ('📊 *Progress:* ' + bar),
      '━━━━━━━━━━━━━━━━━━━━',
      (latestNoteLine || 'Milestone verified via field media sweep.'),
      (resolvedHero ? ('\n📸 *Latest Site Capture:*\n' + resolvedHero) : ''),
      '\nℹ️ _No client `Subscribed Phones` linked to *' + siteName + '* yet — drop a client Contact Card anytime to enable external Joy Cannon broadcasts._'
    ].filter(Boolean).join('\n');

    if (typeof sendInternalOpsMessageWindowAware === 'function') {
      await sendInternalOpsMessageWindowAware(CONFIG, CONFIG.meta.targetVerifiedPhone, {
        text: previewCard,
        alertTitle: ('New Install Milestone — ' + siteName),
        alertDetails: (newGateStr + ' by ' + workerName),
        requestedBy: workerName
      });
    } else {
      await whatsapp.sendWhatsAppMessage(CONFIG, CONFIG.meta.targetVerifiedPhone, previewCard);
    }
  } catch (err) {
    console.warn('[Unsubscribed Joy Preview Warning]:', err.message);
  }
}

/**
 * Appends a Zero-UI 1-tap `🔄 Wrong Court? Switch` quick-reply rescue card after a field
 * sweep logs to a bound court so if an installer was still bound to last week's court
 * (e.g. Mary's Padel Court instead of Sherbrooke), 1 tap moves the report & milestone cleanly.
 */
async function dispatchPostSweepCourtVerifyPrompt(speakerPhone, dispatchTarget, siteRecord, sweepSnapshot, workerRecord = null) {
  try {
    if (!dispatchTarget || !siteRecord?.id || !sweepSnapshot?.sweepKey) return;
    const siteName = getSiteDisplayName(siteRecord);
    const workerLang = resolveCallerReplyLanguage(speakerPhone || dispatchTarget, workerRecord, null);

    let promptBody = ('📍 Logged to *' + siteName + '*. Working on a different court? Tap below (or reply *"Switch to [Court Name]"*) to move this update:');
    let btnTitle = 'Wrong Court? Switch';

    if (workerLang === 'es') {
      promptBody = ('📍 Registrado en *' + siteName + '*. ¿Estás en otra cancha? Toca abajo (o responde *"Cambiar a [Cancha]"*) para mover este reporte:');
      btnTitle = '¿Otra cancha?';
    } else if (workerLang === 'fr') {
      promptBody = ('📍 Enregistré sur *' + siteName + '*. Vous êtes sur un autre terrain ? Appuyez ci-dessous pour déplacer cette mise à jour :');
      btnTitle = 'Changer terrain';
    } else if (workerLang === 'sw') {
      promptBody = ('📍 Imehifadhiwa kwenye *' + siteName + '*. Uko uwanja mwingine? Gusa hapa chini kuhamisha ripoti hii:');
      btnTitle = 'Badili Uwanja';
    } else if (workerLang === 'hi') {
      promptBody = ('📍 *' + siteName + '* पर लॉग किया गया। किसी दूसरे कोर्ट पर हैं? इस अपडेट को शिफ्ट करने के लिए नीचे टैप करें:');
      btnTitle = 'कोर्ट बदलें';
    } else if (workerLang === 'pa') {
      promptBody = ('📍 *' + siteName + '* ’ਤੇ ਲੌਗ ਕੀਤਾ ਗਿਆ। ਕਿਸੇ ਹੋਰ ਕੋਰਟ ’ਤੇ ਕੰਮ ਕਰ ਰਹੇ ਹੋ? ਇਸ ਅੱਪਡੇਟ ਨੂੰ ਬਦਲਣ ਲਈ ਹੇਠਾਂ ਟੈਪ ਕਰੋ:');
      btnTitle = 'ਕੋਰਟ ਬਦਲੋ';
    }

    await whatsapp.sendWhatsAppButtons(
      CONFIG,
      dispatchTarget,
      promptBody,
      [{ id: ('SWITCH_SWEEP_' + sweepSnapshot.sweepKey), title: btnTitle.slice(0, 20) }]
    ).catch(() => {});
  } catch (err) {
    console.warn('[Post-Sweep Switch Prompt Warning]:', err.message);
  }
}

/**
 * Atomically relocates a mis-bound field media sweep (`Reports 2` record + `Sites` milestone
 * & `Last Note` + worker durable binding) from `oldSite` to `newSite`, and fires the
 * Joy Cannon / Executive Preview on `newSite` if a milestone cleared.
 */
async function relocateRecentFieldSweepToCourt({
  config,
  speakerPhone,
  dispatchTarget,
  targetSite,
  sweepKey = null,
  worker = null,
  callerIdentity = null
}) {
  const cfg = config || CONFIG;
  try {
    const cleanPhone = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
    const snapshot = (sweepKey && recentLoggedSweepsByPhone.get(sweepKey)) || recentLoggedSweepsByPhone.get(cleanPhone) || null;
    if (!targetSite?.id) return { moved: false, reason: 'missing_target_site' };

    const newSiteName = getSiteDisplayName(targetSite);
    hydrateUserSiteMap(cleanPhone, targetSite.id);
    if (whatsapp && typeof whatsapp.persistDurableWorkerBinding === 'function') {
      whatsapp.persistDurableWorkerBinding(cfg, cleanPhone, targetSite.id, newSiteName).catch(() => {});
    }

    if (!snapshot || (Date.now() - (snapshot.updatedAtMs || 0) > RECENT_SWEEP_SWITCH_TTL_MS)) {
      await completeSiteBindingFlow(targetSite, worker, callerIdentity || { name: 'Field Crew' }, dispatchTarget, cleanPhone);
      return { moved: true, reboundOnly: true, toSiteName: newSiteName };
    }

    if (snapshot.siteId === targetSite.id) {
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, ('✅ This update is already logged under *' + newSiteName + '*.'));
      return { moved: true, alreadyOnTarget: true, toSiteName: newSiteName };
    }

    const oldSiteName = snapshot.siteName || 'Previous Court';
    const preTargetGate = targetSite.fields?.['Current Gate'] || '';

    // 1. Re-link `Reports 2` row to the corrected court
    if (snapshot.reportRecordId) {
      const rCols = airtableSchemaCache.reportsFields || [];
      const rTypes = airtableSchemaCache.reportsFieldTypes || {};
      const reportPatch = {};
      if (rCols.includes('Sites') && rTypes['Sites'] === 'multipleRecordLinks') {
        reportPatch['Sites'] = [targetSite.id];
      }
      if (Object.keys(reportPatch).length > 0) {
        await airtableWriteWithAutoDrop('Reports 2', reportPatch, snapshot.reportRecordId).catch(() => {});
      }
    }

    // 2. Restore old court's `Current Gate` / `Last Note` so last week's court isn't polluted
    if (snapshot.siteId) {
      const revertPayload = {};
      if (snapshot.priorSiteGate) revertPayload['Current Gate'] = snapshot.priorSiteGate;
      const cleanOldNote = String(snapshot.priorSiteNote || '').trim();
      revertPayload['Last Note'] = cleanOldNote || ('[SWEEP MOVED] Relocated mistaken upload to ' + newSiteName + '.');
      await airtableWriteWithAutoDrop('Sites', revertPayload, snapshot.siteId).catch(() => {});
    }

    // 3. Apply the sweep fields & milestone onto the true target court
    const movedFields = { ...(snapshot.patchedSiteFields || {}) };
    const existingNewNote = String(targetSite.fields?.['Last Note'] || '');
    const movedNoteHeader = String(movedFields['Last Note'] || ('[FORENSIC SWEEP MOVED -> ' + newSiteName + '] ' + (snapshot.workerName || 'Field Crew')));
    movedFields['Last Note'] = existingNewNote ? (movedNoteHeader + '\n' + existingNewNote.slice(0, 650)) : movedNoteHeader;
    movedFields['Last Report Time'] = new Date().toISOString();

    await airtableWriteWithAutoDrop('Sites', movedFields, targetSite.id);
    const refreshedSites = await getCachedSites(true);
    const updatedTarget = refreshedSites.find(s => s.id === targetSite.id) || targetSite;

    if (snapshot.heroUrl) {
      latestSiteBatchHeroUrls.set(targetSite.id, {
        jpegBuffer: null,
        imageUrl: snapshot.heroUrl,
        updatedAtMs: Date.now()
      });
    }

    // Update snapshot in RAM in case worker switches again
    snapshot.siteId = targetSite.id;
    snapshot.siteName = newSiteName;
    snapshot.updatedAtMs = Date.now();
    recentLoggedSweepsByPhone.set(cleanPhone, snapshot);

    // Fire Executive Joy-Cannon Preview (or client Joy Cannon if subscribers exist)
    await maybeSendUnsubscribedInstallJoyPreview(
      targetSite,
      preTargetGate,
      updatedTarget,
      snapshot.workerName || callerIdentity?.name || 'Field Crew',
      snapshot.heroUrl
    );

    const workerLang = resolveCallerReplyLanguage(cleanPhone, worker, null);
    let confirmMsg =
      '🔄 *Court Updated:* Moved your recent media update from *' + oldSiteName + '* -> *' + newSiteName + '* and locked your active session to *' + newSiteName + '*.';
    if (workerLang !== 'en') {
      confirmMsg = await translateTextToTargetLanguage(confirmMsg, workerLang);
    }
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, confirmMsg);

    return { moved: true, fromSiteName: oldSiteName, toSiteName: newSiteName };
  } catch (err) {
    console.error('[relocateRecentFieldSweepToCourt Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, ('⚠️ Could not relocate sweep: ' + err.message));
    return { moved: false, reason: err.message };
  }
}

CONFIG.relocateRecentFieldSweepToCourt = relocateRecentFieldSweepToCourt;

async function runForensicMediaBatch(batchObj) {
  if (metrics && typeof metrics.incrementMetric === 'function') {
    metrics.incrementMetric('remote_audits');
    if (batchObj?.site?.fields?.['Partner']) {
      metrics.incrementMetric('partner_installations_supervised');
    }
  }

  const preSweepSite = batchObj?.site || null;
  const preSweepGate = preSweepSite?.fields?.['Current Gate'] || '';
  const cleanSpeaker = String(batchObj?.speakerPhone || batchObj?.dispatchTarget || '').replace(/\D/g, '');

  if (preSweepSite) {
    await ensureFirstTouchDailyWeatherTripwire(
      preSweepSite,
      batchObj?.callerIdentity?.name || 'Field Crew',
      batchObj?.dispatchTarget || null,
      cleanSpeaker
    );
  }

  // Check if any video in the burst explicitly names a DIFFERENT registered court (spoken-in-video court switch)
  try {
    const allSites = await getCachedSites(false);
    const registeredNames = allSites
      .filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s))
      .map(s => getSiteDisplayName(s))
      .filter(Boolean);

    const latestVidHit = getLatestVideoItemFromBatch(batchObj?.items || []);
    if (latestVidHit?.item) {
      const vidIntent = await extractVideoVisualAndSpokenIntent(CONFIG, latestVidHit.item, registeredNames, preSweepSite);
      if (vidIntent?.detected_language_iso && cleanSpeaker) {
        recordCallerSpokenLanguage(cleanSpeaker, vidIntent.detected_language_iso);
      }
      if (vidIntent?.reports_broken_tool_or_equipment && typeof CONFIG.recordBrokenToolFieldSignal === 'function') {
        CONFIG.recordBrokenToolFieldSignal(CONFIG, {
          summary: vidIntent.broken_tool_summary || vidIntent.spoken_transcript_en || 'Broken tool reported in field video',
          site: preSweepSite,
          worker: batchObj?.worker || null,
          callerIdentity: batchObj?.callerIdentity || null,
          speakerPhone: cleanSpeaker
        }).catch(() => {});
      }
      if (vidIntent?.referenced_site_name && typeof findMatchingSite === 'function') {
        const lookupMaps = buildRecordLookupMaps(allSites, memoryCache.workers || [], memoryCache.contacts || []);
        const spokenSite = findMatchingSite(allSites, vidIntent.referenced_site_name, null, lookupMaps, {
          speakerPhone: cleanSpeaker,
          strictExplicitOnly: true
        });
        if (spokenSite && (!preSweepSite || spokenSite.id !== preSweepSite.id)) {
          console.log('[Video Spoken Court Auto-Switch] Switching batch site from "' + (preSweepSite ? getSiteDisplayName(preSweepSite) : 'Unbound') + '" -> "' + getSiteDisplayName(spokenSite) + '"');
          batchObj.site = spokenSite;
          hydrateUserSiteMap(cleanSpeaker, spokenSite.id);
        }
      }
    }
  } catch (vidSwitchErr) {
    console.warn('[Video Spoken Court Auto-Switch Warning]:', vidSwitchErr.message);
  }

  // Check image captions for broken-tool alerts (e.g. Morris: "Drill broke, we will buy new drill tomorrow.")
  try {
    for (const it of (batchObj?.items || [])) {
      const cap = String(it?.caption || '').trim();
      if (cap) {
        const capLang = CONFIG.detectTypedMessageLanguageIso(cap);
        if (capLang && cleanSpeaker) recordCallerSpokenLanguage(cleanSpeaker, capLang);
        if (detectBrokenToolOrEquipmentSignal(cap) && typeof CONFIG.recordBrokenToolFieldSignal === 'function') {
          await CONFIG.recordBrokenToolFieldSignal(CONFIG, {
            summary: cap,
            site: batchObj?.site || null,
            worker: batchObj?.worker || null,
            callerIdentity: batchObj?.callerIdentity || null,
            speakerPhone: cleanSpeaker
          });
        }
      }
    }
  } catch (capErr) {
    console.warn('[Batch Caption Signal Warning]:', capErr.message);
  }

  await prepareFreshBatchHeroFromLatestVideo(CONFIG, batchObj);
  const forensicWriter = createForensicAirtableWriter(airtableWriteWithAutoDrop, batchObj);
  await whatsapp.processMediaBatch(CONFIG, batchObj, forensicWriter, getActiveOracleURIs());
  const refreshedSites = await getCachedSites(true);

  if (batchObj?.site?.id) {
    const updatedSite = refreshedSites.find(s => s.id === batchObj.site.id) || batchObj.site;
    await maybeSendUnsubscribedInstallJoyPreview(
      batchObj.site,
      preSweepGate,
      updatedSite,
      batchObj?.callerIdentity?.name || 'Field Crew',
      batchObj?.freshHeroImageUrl || null
    );

    // Only emit a separate post-sweep switch prompt if `whatsapp.processMediaBatch` did NOT already attach the 1-tap `🔄 Wrong Court?` button directly onto the punch card
    const latestSnap = cleanSpeaker ? recentLoggedSweepsByPhone.get(cleanSpeaker) : null;
    if (latestSnap && batchObj?.dispatchTarget && typeof CONFIG.registerRecentSweepForSwitch !== 'function') {
      await dispatchPostSweepCourtVerifyPrompt(
        cleanSpeaker,
        batchObj.dispatchTarget,
        updatedSite,
        latestSnap,
        batchObj?.worker || null
      );
    }
  }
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

/**
 * Cross-City Receipt & Geolocation Drift Detector (Item #21):
 * When a field installer uploads a hotel, fuel, or hardware receipt in a distant city
 * (e.g., "Comfort Inn Sherbrooke" while still bound in RAM/Supabase to "Mary's Padel Court"
 * in Ontario), automatically clears the stale cross-city binding and, if exactly 1 active
 * build exists in that city, offers a 1-tap bind or auto-binds so their next build video
 * never lands on last week's court.
 */
async function evaluateCrossCityReceiptBindingDrift({
  config,
  speakerPhone,
  dispatchTarget,
  merchantText = '',
  cityOrAddressHint = '',
  worker = null,
  callerIdentity = null
}) {
  const cfg = config || CONFIG;
  try {
    const cleanPhone = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
    if (!cleanPhone) return { drifted: false };

    const allSites = await getCachedSites(false);
    const boundId = whatsapp.getUserBoundSiteId ? whatsapp.getUserBoundSiteId(cleanPhone) : null;
    const currentBoundSite = boundId ? allSites.find(s => s.id === boundId) : null;

    const combinedHint = (String(merchantText || '') + ' ' + String(cityOrAddressHint || '')).trim();
    if (combinedHint.length < 4) return { drifted: false };

    // Extract recognizable Canadian / US install municipalities from merchant / receipt header
    const cityMatch = combinedHint.match(/\b(Sherbrooke|Montréal|Montreal|Laval|Québec|Quebec|Gatineau|Trois-Rivières|Magog|Bromont|Toronto|Mississauga|Brampton|Vaughan|Markham|Oakville|Burlington|Waterdown|Hamilton|Collingwood|Barrie|London|Ottawa|Kingston|Kitchener|Waterloo|Cambridge|Guelph|Niagara|St\.?\s*Catharines|Windsor|Sudbury|Vancouver|Burnaby|Richmond|Surrey|Kelowna|Victoria|Calgary|Edmonton|Winnipeg|Halifax|Miami|Orlando|Tampa|Austin|Houston|Dallas)\b/i);
    if (!cityMatch) return { drifted: false };

    const detectedCity = cityMatch[1].trim();
    const detectedCityLower = detectedCity.toLowerCase();

    if (currentBoundSite) {
      const boundBlob = (
        getSiteDisplayName(currentBoundSite) + ' ' +
        String(currentBoundSite.fields?.['Site location'] || currentBoundSite.fields?.['Address'] || '')
      ).toLowerCase();

      // Burlington <-> Waterdown / Aldershot / Oakville are adjacent metro neighbors (do not unbind)
      const isBurlingtonNeighbor =
        ['burlington', 'waterdown', 'oakville', 'hamilton'].includes(detectedCityLower) &&
        /\b(burlington|waterdown|aldershot|oakville|hamilton)\b/i.test(boundBlob);

      if (boundBlob.includes(detectedCityLower) || isBurlingtonNeighbor) {
        return { drifted: false };
      }

      const oldSiteName = getSiteDisplayName(currentBoundSite);
      console.log('[Cross-City Drift Guard] Clearing stale binding "' + oldSiteName + '" for ' + (callerIdentity?.name || cleanPhone) + ' after receipt in ' + detectedCity);
      clearUserSiteBinding(cleanPhone);

      const cityCandidates = allSites.filter(s => {
        if (isExecutiveOrOperationalSite(s) || isArchivedOrLostSite(s)) return false;
        const mode = String(s.fields?.['Workflow Mode'] || '').toUpperCase();
        const status = String(s.fields?.['Site Status'] || '').toUpperCase();
        if (mode === 'MAINTENANCE' || status === 'OPEN_FOR_PLAY' || status === 'WINTERIZED_CLOSED') return false;
        const sBlob = (getSiteDisplayName(s) + ' ' + String(s.fields?.['Site location'] || '')).toLowerCase();
        return sBlob.includes(detectedCityLower);
      });

      if (cityCandidates.length === 1) {
        const autoTarget = cityCandidates[0];
        hydrateUserSiteMap(cleanPhone, autoTarget.id);
        if (whatsapp && typeof whatsapp.persistDurableWorkerBinding === 'function') {
          whatsapp.persistDurableWorkerBinding(cfg, cleanPhone, autoTarget.id, getSiteDisplayName(autoTarget)).catch(() => {});
        }
        if (dispatchTarget) {
          const workerLang = resolveCallerReplyLanguage(cleanPhone, worker, null);
          let driftMsg = ('🧭 *Cross-City Travel Detected (' + detectedCity + '):* Switched your active court session from *' + oldSiteName + '* -> *' + getSiteDisplayName(autoTarget) + '*.');
          if (workerLang !== 'en') driftMsg = await translateTextToTargetLanguage(driftMsg, workerLang);
          await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, driftMsg).catch(() => {});
        }
        return { drifted: true, reboundTo: getSiteDisplayName(autoTarget) };
      }

      if (dispatchTarget) {
        const workerLang = resolveCallerReplyLanguage(cleanPhone, worker, null);
        let unbindMsg = ('🧭 *Travel Detected (' + detectedCity + '):* Unbound your old session from *' + oldSiteName + '*. Drop a 📍 Location Pin at your new court (or mention the court name) when posting updates!');
        if (workerLang !== 'en') unbindMsg = await translateTextToTargetLanguage(unbindMsg, workerLang);
        await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, unbindMsg).catch(() => {});
      }
      return { drifted: true, unboundOld: oldSiteName };
    }
  } catch (err) {
    console.warn('[Cross-City Drift Guard Warning]:', err.message);
  }
  return { drifted: false };
}

CONFIG.evaluateCrossCityReceiptBindingDrift = evaluateCrossCityReceiptBindingDrift;

/**
 * Day-1 Ungeocoded Install Pin Bootstrap ("Coordinates pending" Auto-Survey — Item #25):
 * When a field worker drops a 📍 WhatsApp Location Pin on Day 1 of a brand-new install
 * whose Airtable `Sites` record doesn't have geocodable coordinates yet (0 courts within 800m),
 * clears any stale prior-city binding, reverse-geocodes the pin's municipality, surfaces
 * matching ungeocoded/planning `Sites` as 1-tap buttons, and writes the exact slab GPS
 * coordinates back into Airtable `Sites` so the crew self-surveys the fleet.
 */
async function handleUngeocodedDayOnePinBootstrap({
  config,
  lat,
  lon,
  allSites = [],
  worker = null,
  callerIdentity = null,
  speakerPhone,
  dispatchTarget
}) {
  const cfg = config || CONFIG;
  try {
    const cleanPhone = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
    // Always clear stale binding when a worker physically drops a GPS pin >800m away from every geocoded site
    clearUserSiteBinding(cleanPhone);

    let reverseCity = '';
    let reverseFormatted = '';
    if (cfg.google?.apiKey && Number.isFinite(lat) && Number.isFinite(lon)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const geoUrl = 'https://maps.googleapis.com/maps/api/geocode/json?latlng=' + lat + ',' + lon + '&key=' + cfg.google.apiKey;
        const res = await fetch(geoUrl, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          const first = data?.results?.[0];
          reverseFormatted = String(first?.formatted_address || '').trim();
          const comps = Array.isArray(first?.address_components) ? first.address_components : [];
          const locality = comps.find(c => Array.isArray(c.types) && (c.types.includes('locality') || c.types.includes('sublocality') || c.types.includes('administrative_area_level_2')));
          reverseCity = String(locality?.long_name || '').trim();
        }
      } catch (geoErr) {
        console.warn('[Day-1 Pin Reverse Geocode Warning]:', geoErr.message);
      } finally {
        clearTimeout(timer);
      }
    }

    const activeInstalls = (Array.isArray(allSites) ? allSites : []).filter(s => {
      if (isExecutiveOrOperationalSite(s) || isArchivedOrLostSite(s)) return false;
      const mode = String(s.fields?.['Workflow Mode'] || '').toUpperCase();
      const status = String(s.fields?.['Site Status'] || '').toUpperCase();
      return mode !== 'MAINTENANCE' && status !== 'OPEN_FOR_PLAY' && status !== 'WINTERIZED_CLOSED';
    });

    const ungeocodedOrCityMatches = activeInstalls.filter(s => {
      const hasCachedCoords = memoryCache.coordinates?.has(s.id);
      const locStr = String(s.fields?.['Site location'] || s.fields?.['Address'] || '').trim();
      const cityHit = reverseCity && (locStr.toLowerCase().includes(reverseCity.toLowerCase()) || getSiteDisplayName(s).toLowerCase().includes(reverseCity.toLowerCase()));
      return cityHit || !locStr || !hasCachedCoords;
    });

    const candidates = (ungeocodedOrCityMatches.length > 0 ? ungeocodedOrCityMatches : activeInstalls).slice(0, 10);
    if (candidates.length === 0) return false;

    pendingCourtSelections.set(cleanPhone, {
      sites: candidates,
      surveyLat: lat,
      surveyLon: lon,
      surveyAddress: reverseFormatted || (lat.toFixed(5) + ', ' + lon.toFixed(5)),
      timestamp: Date.now()
    });

    const locLabel = reverseCity ? (' near *' + reverseCity + '*') : '';
    const promptBody =
      '📍 *New Pin Captured' + locLabel + '* (`' + Number(lat).toFixed(5) + ', ' + Number(lon).toFixed(5) + '`)\n' +
      'No existing court coordinates matched within 800m. Select the court you are installing to lock these GPS coordinates into Airtable:';

    if (candidates.length <= 3) {
      const btns = candidates.map((s, idx) => ({
        id: ('SURVEY_PIN_SITE_' + idx + '_' + s.id),
        title: formatTailPreservingCourtButtonLabel(getSiteDisplayName(s), 20)
      }));
      await whatsapp.sendWhatsAppButtons(cfg, dispatchTarget, promptBody, btns);
    } else {
      const rows = candidates.map((s, idx) => ({
        id: ('SURVEY_PIN_SITE_' + idx + '_' + s.id),
        title: getSiteDisplayName(s),
        fullTitle: getSiteDisplayName(s),
        description: String(s.fields?.['Site location'] || s.fields?.['Client Name'] || 'Tap to lock GPS pin to this court').slice(0, 70)
      }));
      await sendWhatsAppInteractiveList(cfg, dispatchTarget, promptBody, 'Lock Court Pin', rows, 'Active Installs');
    }
    return true;
  } catch (err) {
    console.warn('[Day-1 Pin Bootstrap Warning]:', err.message);
    return false;
  }
}

CONFIG.handleUngeocodedDayOnePinBootstrap = handleUngeocodedDayOnePinBootstrap;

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
      dailySiteWeatherCheckedCache.set(selectedSite.id, {
        checkedAtMs: Date.now(),
        safe: weatherCheck.safe,
        warnings: weatherCheck.warnings || []
      });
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
      dailySiteWeatherCheckedCache.set(matchedSite.id, {
        checkedAtMs: Date.now(),
        safe: weatherCheck.safe,
        warnings: weatherCheck.warnings || []
      });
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

  const rangeRx = /([a-z0-9\s\-_']+?)\s*(?:\b(?:courts?|sites?|cts?)\s*)?(\d{1,2})\s*(?:to|through|thru|-|–)\s*(?:\b(?:courts?|sites?|cts?)\s*)?(\d{1,2})/gi;
  let rm;
  while ((rm = rangeRx.exec(cleanedRaw)) !== null) {
    const basePrefix = rm[1]
      .replace(/\b(please|can|you|him|her|them|assign|add|set|send|broadcast|joy|update|these|those|subscribers?|subscriber|as|a|to|for|on|at|all|courts?|sites?|cts?)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (basePrefix.length < 2) continue;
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
    const key = norm.length > 11 ? norm : (norm.length >= 10 ? norm.slice(-10) : tok);
    if (!seenNormalized.has(key)) {
      seenNormalized.add(key);
      finalTokens.push(tok);
    }
  }

  let addedCount = 0;
  for (const newDigits of newPhoneDigitsList) {
    const clean = normalizeContactCardPhoneDigits(newDigits);
    if (!clean) continue;
    const key = clean.length > 11 ? clean : (clean.length >= 10 ? clean.slice(-10) : clean);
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

// ====================================================================
// 2C-JOY. PROACTIVE MULTI-COURT `/joy` STAGING & DEDUPLICATED BROADCAST ENGINE
// ====================================================================

function collectDeduplicatedSubscribersAcrossSites(sitesList = [], contactsList = []) {
  const uniqueByKey = new Map();
  const contactNameByKey = new Map();

  for (const c of (Array.isArray(contactsList) ? contactsList : [])) {
    const rawP = getContactRawPhone(c?.fields || {});
    const norm = whatsapp?.normalizeE164Phone
      ? whatsapp.normalizeE164Phone(rawP)
      : normalizeContactCardPhoneDigits(rawP);
    if (!norm || norm.length < 10) continue;
    const key = norm.length > 11 ? norm : norm.slice(-10);
    const name = String(c?.fields?.['Full Name'] || c?.fields?.['Name'] || '').trim();
    if (name) contactNameByKey.set(key, name);
  }

  for (const s of (Array.isArray(sitesList) ? sitesList : [])) {
    const f = s?.fields || {};
    const rawBlob = [
      f['Subscribed Phones'],
      f['Subscriber Phones'],
      f['Maintenance Subscribers'],
      f['Client Phone']
    ].filter(Boolean).join(',');

    const tokens = rawBlob.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean);
    for (const tok of tokens) {
      const norm = whatsapp?.normalizeE164Phone
        ? whatsapp.normalizeE164Phone(tok)
        : normalizeContactCardPhoneDigits(tok);
      if (!norm || norm.length < 10 || norm.length > 15) continue;
      const key = norm.length > 11 ? norm : norm.slice(-10);
      if (!uniqueByKey.has(key)) {
        uniqueByKey.set(key, {
          phoneE164: norm,
          displayLabel: contactNameByKey.get(key)
            ? (contactNameByKey.get(key) + ' (+' + norm + ')')
            : ('+' + norm)
        });
      }
    }
  }

  return Array.from(uniqueByKey.values());
}

function summarizeSiteRangeHeading(sitesList = []) {
  if (!Array.isArray(sitesList) || sitesList.length === 0) return 'Selected Court';
  if (sitesList.length === 1) return getSiteDisplayName(sitesList[0]);
  const names = sitesList.map(s => getSiteDisplayName(s));
  const first = names[0];
  const last = names[names.length - 1];
  const mFirst = first.match(/^(.*?)\s+(?:Court\s*)?(\d+)$/i);
  const mLast = last.match(/^(.*?)\s+(?:Court\s*)?(\d+)$/i);
  if (mFirst && mLast && mFirst[1].trim().toLowerCase() === mLast[1].trim().toLowerCase()) {
    return (mFirst[1].trim() + ' (Courts ' + mFirst[2] + '–' + mLast[2] + ')');
  }
  return names.length <= 3 ? names.join(', ') : (first + ' + ' + (names.length - 1) + ' Courts');
}

function getActiveJoySessionForSpeaker(speakerPhone) {
  const clean = normalizePhoneLookupKey(speakerPhone);
  if (!clean) return null;
  const sess = pendingJoyBroadcastSessions.get(clean);
  if (!sess) return null;
  const ttl = sess.phase === 'ARMED'
    ? (CONFIG.joyBroadcast?.armTtlMs || (10 * 60 * 1000))
    : (CONFIG.joyBroadcast?.previewTtlMs || (30 * 60 * 1000));
  if (Date.now() - (sess.updatedAtMs || sess.createdAtMs || 0) > ttl) {
    pendingJoyBroadcastSessions.delete(clean);
    return null;
  }
  return sess;
}

async function sendJoyBroadcastPreviewCard(config, sess, speakerPhone, dispatchTarget) {
  const cfg = config || CONFIG;
  const clean = normalizePhoneLookupKey(speakerPhone);
  sess.phase = 'PREVIEW';
  sess.updatedAtMs = Date.now();
  pendingJoyBroadcastSessions.set(clean, sess);

  const projectHeading = summarizeSiteRangeHeading(sess.targetSites);
  const courtBullets = sess.targetSites.map(s => ('• *' + getSiteDisplayName(s) + '*')).join('\n');
  const subPreview = sess.uniqueSubscribers.length > 0
    ? sess.uniqueSubscribers.slice(0, 8).map(u => ('• ' + u.displayLabel)).join('\n') +
      (sess.uniqueSubscribers.length > 8 ? ('\n_...+' + (sess.uniqueSubscribers.length - 8) + ' more_') : '')
    : '• _0 external subscribers linked (HQ Preview only)_';

  const mediaBadge = sess.heroImageUrl
    ? '🖼️ Photo / Video Keyframe Ready'
    : '🟦 Clean Bounce Padel Banner (no media attached)';

  const previewCard =
    '📣 *TITAN OS | PROACTIVE /JOY STAGED PREVIEW*\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    ('🏟️ *Project Heading:* ' + projectHeading + '\n') +
    ('📌 *Subject:* ' + (sess.milestoneLabel || 'Project Update') + '\n') +
    ('📸 *Header Media:* ' + mediaBadge + '\n') +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '*Courts Covered (' + sess.targetSites.length + '):*\n' + courtBullets + '\n\n' +
    '*Deduplicated Recipients (' + sess.uniqueSubscribers.length + ' — 1 msg each):*\n' + subPreview + '\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '*Client Message:*\n' +
    (sess.captionText || '_Tap Edit Message or voice your update before sending._') + '\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '_Does NOT advance automated 5-Chapter build milestones (`[JC_CH]`)._';

  const buttons = [
    { id: 'JOY_BCAST_SEND', title: '🚀 Send Broadcast' },
    { id: 'JOY_BCAST_EDIT', title: '✏️ Edit Message' },
    { id: 'JOY_BCAST_CANCEL', title: '🗑️ Cancel' }
  ];

  await whatsapp.sendWhatsAppButtons(cfg, dispatchTarget, previewCard, buttons);
}

async function armProactiveJoyBroadcastSession({
  config,
  rawCommand = '',
  speakerPhone,
  dispatchTarget,
  callerIdentity,
  isAuthorized = false,
  allSites = [],
  allContacts = [],
  boundSite = null,
  lookupMaps = null
}) {
  const cfg = config || CONFIG;
  if (!isAuthorized) {
    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🔒 Proactive `/joy` client broadcasts require *Executive Leadership*, *Supervisor*, *iNOC Manager*, or *Sales* access.'
    );
    return true;
  }

  const cleanSpeaker = normalizePhoneLookupKey(speakerPhone);
  const inlineTail = String(rawCommand || '').replace(/^\/joy(?:\s+|$)/i, '').trim();

  if (/^(?:cancel|clear|stop|abort)$/i.test(inlineTail)) {
    pendingJoyBroadcastSessions.delete(cleanSpeaker);
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, '🗑️ Cancelled staged `/joy` broadcast session.');
    return true;
  }

  let inlineSiteHint = inlineTail;
  let inlineCaption = '';
  const sepMatch = inlineTail.match(/^([^:\n|—–]+?)\s*(?:[:|]|\s+[—–-]\s+)\s*([\s\S]+)$/);
  if (sepMatch) {
    inlineSiteHint = sepMatch[1].trim();
    inlineCaption = sepMatch[2].trim();
  }

  let matchedSites = [];
  if (inlineSiteHint) {
    matchedSites = resolveMultipleSitesForSubscriberAssignment(allSites, inlineSiteHint, lookupMaps, []);
    if (matchedSites.length === 0) {
      const singleHit = findMatchingSite(allSites, inlineSiteHint, null, lookupMaps, { strictExplicitOnly: true });
      if (singleHit) matchedSites = [singleHit];
    }
  }
  if (matchedSites.length === 0 && boundSite && !isExecutiveOrOperationalSite(boundSite)) {
    matchedSites = [boundSite];
  }

  const uniqueSubscribers = matchedSites.length > 0
    ? collectDeduplicatedSubscribersAcrossSites(matchedSites, allContacts)
    : [];

  const sess = {
    phase: (matchedSites.length > 0 && inlineCaption) ? 'PREVIEW' : 'ARMED',
    targetSites: matchedSites,
    uniqueSubscribers,
    heroImageUrl: null,
    captionText: inlineCaption || '',
    milestoneLabel: 'Project Update',
    createdBy: callerIdentity?.name || 'Executive',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now()
  };

  // Seed default hero from the first matched court's latest cached hero if available
  if (matchedSites.length > 0) {
    for (const s of matchedSites) {
      const cachedHero = latestSiteBatchHeroUrls.get(s.id)?.imageUrl;
      if (cachedHero) {
        sess.heroImageUrl = cachedHero;
        break;
      }
    }
  }

  pendingJoyBroadcastSessions.set(cleanSpeaker, sess);

  if (matchedSites.length > 0 && inlineCaption) {
    await sendJoyBroadcastPreviewCard(cfg, sess, cleanSpeaker, dispatchTarget);
    return true;
  }

  const boundBanner = matchedSites.length > 0
    ? ('🎯 *Target Locked:* *' + summarizeSiteRangeHeading(matchedSites) + '* (' + uniqueSubscribers.length + ' unique subscriber' + (uniqueSubscribers.length === 1 ? '' : 's') + ')\n\n')
    : '';

  await whatsapp.sendWhatsAppMessage(
    cfg,
    dispatchTarget,
    '📣 *TITAN OS | PROACTIVE /JOY ARMED (10m)*\n' +
    '──────────────────────────────\n' +
    boundBanner +
    'Drop your *photo or video* + *voice note or caption* now ' +
    (matchedSites.length > 0
      ? '(or name different court(s) like *"The Pad 1 to 6: Steel and lights are going up smoothly!"*).'
      : 'naming the court(s) (e.g., *"The Pad 1 to 6: Steel and glass progress looking sharp today!"*).') +
    '\n\n_Titan will stage a deduplicated preview with *Send / Edit / Cancel* before anything goes to clients._'
  );
  return true;
}

async function polishProactiveJoyClientCopy(config, rawNotes, projectHeading) {
  const clean = String(rawNotes || '').trim();
  if (!clean || !config?.gemini?.apiKey) return clean;
  try {
    const prompt =
      'You are the Executive Client Communications Editor for Bounce Padel.\n' +
      'Project: ' + (projectHeading || 'Bounce Padel Court') + '\n' +
      'Raw Dictation / Caption: "' + clean + '"\n\n' +
      'Lightly polish this into a warm, crisp, executive 1-to-3 sentence client update (remove any meta-instructions like "send this to The Pad 1 through 6" or "broadcast to subscribers", keep every factual detail accurate, never invent dates or milestones, under 420 characters).\n' +
      'Return STRICTLY JSON: {"subject": "short 2-5 word update title (e.g. Construction Progress Update)", "message": "polished client message"}';

    const res = await callGeminiResilient(config, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (res && res.ok) {
      const data = await res.json();
      const rawJson = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      const parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());
      return {
        subject: String(parsed.subject || 'Project Update').trim().slice(0, 80),
        message: String(parsed.message || clean).trim().slice(0, 460)
      };
    }
  } catch (e) {}
  return { subject: 'Project Update', message: clean.slice(0, 460) };
}

async function ingestProactiveJoyPayload({
  config,
  speakerPhone,
  dispatchTarget,
  textOrTranscript = '',
  mediaItems = [],
  allSites = [],
  allContacts = [],
  lookupMaps = null
}) {
  const cfg = config || CONFIG;
  const cleanSpeaker = normalizePhoneLookupKey(speakerPhone);
  const sess = getActiveJoySessionForSpeaker(cleanSpeaker);
  if (!sess) return false;

  const rawText = String(textOrTranscript || '').trim();
  if (/^(?:\/?cancel|clear|discard|abort)$/i.test(rawText)) {
    pendingJoyBroadcastSessions.delete(cleanSpeaker);
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, '🗑️ Cancelled staged `/joy` broadcast.');
    return true;
  }

  // 1. Extract fresh hero image or video keyframe if media was dropped while `/joy` is armed
  if (Array.isArray(mediaItems) && mediaItems.length > 0) {
    const vidHit = getLatestVideoItemFromBatch(mediaItems);
    if (vidHit?.item?.buffer) {
      const frameBuf = await extractFreshKeyframeJpegFromVideoBuffer(vidHit.item.buffer);
      if (frameBuf) {
        const signedUrl = await uploadFreshBufferToSupabaseSignedUrl(cfg, frameBuf, 'image/jpeg', 'joy_proactive_vid');
        if (signedUrl) sess.heroImageUrl = signedUrl;
      }
    } else {
      for (let i = mediaItems.length - 1; i >= 0; i--) {
        const it = mediaItems[i];
        if (it?.type === 'image' && it.buffer) {
          const signedUrl = await uploadFreshBufferToSupabaseSignedUrl(cfg, it.buffer, it.mimeType || 'image/jpeg', 'joy_proactive_img');
          if (signedUrl) {
            sess.heroImageUrl = signedUrl;
            break;
          }
        }
      }
    }
  }

  const combinedCaptions = Array.isArray(mediaItems)
    ? mediaItems.map(i => i?.caption).filter(Boolean).join(' ')
    : '';
  const effectiveText = [rawText, combinedCaptions].filter(Boolean).join(' ').trim();

  // 2. If user is editing caption in EDIT_CAPTION mode, replace message directly and re-preview
  if (sess.phase === 'EDIT_CAPTION' && effectiveText) {
    const polished = await polishProactiveJoyClientCopy(cfg, effectiveText, summarizeSiteRangeHeading(sess.targetSites));
    sess.milestoneLabel = polished.subject || sess.milestoneLabel || 'Project Update';
    sess.captionText = polished.message || effectiveText;
    await sendJoyBroadcastPreviewCard(cfg, sess, cleanSpeaker, dispatchTarget);
    return true;
  }

  // 3. Resolve target court(s) from spoken/typed text if not already locked (or if explicitly named)
  if (effectiveText) {
    const candidateSites = resolveMultipleSitesForSubscriberAssignment(allSites, effectiveText, lookupMaps, []);
    if (candidateSites.length > 0) {
      sess.targetSites = candidateSites;
      sess.uniqueSubscribers = collectDeduplicatedSubscribersAcrossSites(candidateSites, allContacts);
    } else if (sess.targetSites.length === 0) {
      const single = findMatchingSite(allSites, effectiveText, null, lookupMaps, { strictExplicitOnly: true });
      if (single) {
        sess.targetSites = [single];
        sess.uniqueSubscribers = collectDeduplicatedSubscribersAcrossSites([single], allContacts);
      }
    }
  }

  if (effectiveText) {
    const polished = await polishProactiveJoyClientCopy(cfg, effectiveText, summarizeSiteRangeHeading(sess.targetSites));
    sess.milestoneLabel = polished.subject || 'Project Update';
    sess.captionText = polished.message || effectiveText;
  }

  sess.updatedAtMs = Date.now();
  pendingJoyBroadcastSessions.set(cleanSpeaker, sess);

  if (sess.targetSites.length === 0) {
    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      (sess.heroImageUrl ? '📸 *Media Staged!* ' : '') +
      'Which court(s) should receive this `/joy` broadcast? (e.g., *"The Pad 1 to 6"* or *"Carpell"*)'
    );
    return true;
  }

  if (!sess.captionText) {
    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '🎯 *Courts Locked:* *' + summarizeSiteRangeHeading(sess.targetSites) + '* (' + sess.uniqueSubscribers.length + ' unique subscriber' + (sess.uniqueSubscribers.length === 1 ? '' : 's') + ')' +
      (sess.heroImageUrl ? ' | 📸 *Media Staged*' : '') +
      '\n\nSend a quick voice note or text with the message you want clients to receive.'
    );
    return true;
  }

  await sendJoyBroadcastPreviewCard(cfg, sess, cleanSpeaker, dispatchTarget);
  return true;
}

async function executeProactiveJoyBroadcastAction({
  config,
  actionId,
  speakerPhone,
  dispatchTarget,
  callerIdentity
}) {
  const cfg = config || CONFIG;
  const cleanSpeaker = normalizePhoneLookupKey(speakerPhone);
  const sess = getActiveJoySessionForSpeaker(cleanSpeaker);

  if (!sess) {
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, '⚠️ No active `/joy` broadcast preview found (send `/joy` to start a new broadcast).');
    return true;
  }

  if (actionId === 'JOY_BCAST_CANCEL') {
    pendingJoyBroadcastSessions.delete(cleanSpeaker);
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, '🗑️ Cancelled staged `/joy` broadcast — nothing was sent to subscribers.');
    return true;
  }

  if (actionId === 'JOY_BCAST_EDIT') {
    sess.phase = 'EDIT_CAPTION';
    sess.updatedAtMs = Date.now();
    pendingJoyBroadcastSessions.set(cleanSpeaker, sess);
    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '✏️ *Edit `/joy` Message*\nSend a voice note or text now with your updated client message (or drop a new photo/video to swap the image).'
    );
    return true;
  }

  if (actionId === 'JOY_BCAST_SEND') {
    if (!Array.isArray(sess.targetSites) || sess.targetSites.length === 0) {
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, '⚠️ Please specify at least one target court before sending.');
      return true;
    }

    pendingJoyBroadcastSessions.delete(cleanSpeaker);

    let heroUrl = sess.heroImageUrl;
    if (!heroUrl) {
      const bannerBuf = generateValidBouncePadelBannerPngBuffer(600, 315);
      if (bannerBuf) {
        heroUrl = await uploadFreshBufferToSupabaseSignedUrl(cfg, bannerBuf, 'image/png', 'joy_proactive_banner');
      }
    }

    const projectHeading = summarizeSiteRangeHeading(sess.targetSites);
    const dedupPhones = sess.uniqueSubscribers.map(u => u.phoneE164);
    const anyQcSite = sess.targetSites.some(s => CONFIG.isQuebecSite(s));
    const primarySite = sess.targetSites[0] || null;

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '⏳ Broadcasting proactive `/joy` update for *' + projectHeading + '* to *' + dedupPhones.length + '* deduplicated subscriber(s)...'
    );

    const fanRes = await whatsapp.fanOutToSubscribers(
      cfg,
      dedupPhones,
      {
        projectName: projectHeading,
        milestoneTitle: sess.milestoneLabel || 'Project Update',
        progressStr: 'On Schedule',
        summary: sess.captionText || 'Project progressing on schedule.'
      },
      heroUrl,
      primarySite,
      airtableWriteWithAutoDrop,
      {
        isProactiveBroadcast: true,
        forceFrench: anyQcSite
      }
    );

    // Log a clean audit breadcrumb on each covered court's `Last Note` WITHOUT touching `Current Gate`, `Completion %`, or `[JC_CH]`!
    const stampDate = new Date().toISOString().split('T')[0];
    const auditLine = '[PROACTIVE /JOY BROADCAST ' + stampDate + '] ' + (callerIdentity?.name || 'Executive') +
      ' -> ' + dedupPhones.length + ' unique subscriber(s): "' + String(sess.captionText || '').slice(0, 220) + '"' +
      (heroUrl ? (' | Media: ' + heroUrl) : '');

    for (const s of sess.targetSites) {
      const prevNote = String(s.fields?.['Last Note'] || '');
      airtableWriteWithAutoDrop('Sites', {
        'Last Note': prevNote ? (auditLine + '\n' + prevNote.slice(0, 750)) : auditLine
      }, s.id).catch(() => {});
    }

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '✅ *TITAN OS | PROACTIVE /JOY SENT*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Project:* ' + projectHeading + ' (' + sess.targetSites.length + ' court' + (sess.targetSites.length === 1 ? '' : 's') + ')\n') +
      ('👥 *Unique Subscribers Delivered:* ' + ((fanRes?.deliveredCount || 0) + (fanRes?.fallbackCount || 0)) + '/' + dedupPhones.length +
        (fanRes?.internalPreviewOnly ? ' _(HQ Internal Preview)_' : '') + '\n') +
      (fanRes?.blockedCount > 0 ? ('⚠️ *Blocked / Pending:* ' + fanRes.blockedCount + '\n') : '') +
      '🛡️ *5-Chapter Gate State:* Untouched (`[JC_CH]` preserved).'
    );
    return true;
  }

  return false;
}

CONFIG.getActiveJoySessionForSpeaker = getActiveJoySessionForSpeaker;
CONFIG.armProactiveJoyBroadcastSession = armProactiveJoyBroadcastSession;
CONFIG.ingestProactiveJoyPayload = ingestProactiveJoyPayload;
CONFIG.executeProactiveJoyBroadcastAction = executeProactiveJoyBroadcastAction;

// === END OF CHUNK 4 OF 18 ===
// === START OF CHUNK 5 OF 18 ===
// ====================================================================
// 2D. LEDGER SELF-HEALER, BROKEN-TOOL & EQUIPMENT REGISTRY, PROCESS FRICTION, 5-DAY SCHEDULER & iNOC BRIEF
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
 * Records a Broken-Tool / Field Equipment Failure signal (`[BROKEN_TOOL_SIGNAL]` — Item #22)
 * when an installer sends a photo or message like "Drill broke, we will buy new drill tomorrow".
 * Logs to `Daily Assignments`, `dark_matter_vault`, and notifies Supervisor / Warehouse / Executive
 * while pre-flagging the worker's phone for an upcoming replacement tool receipt.
 */
async function recordBrokenToolFieldSignal(config, {
  summary = '',
  photoUrl = null,
  site = null,
  worker = null,
  callerIdentity = null,
  speakerPhone = '',
  dispatchTarget = null
}) {
  const cfg = config || CONFIG;
  try {
    const cleanSummary = String(summary || 'Broken field tool reported').trim();
    const speaker = callerIdentity?.name || 'Field Installer';
    const siteName = site ? getSiteDisplayName(site) : 'Active Field Build';
    const todayIso = new Date().toISOString().split('T')[0];

    const daPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': todayIso,
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[BROKEN_TOOL_SIGNAL] ' + speaker + ' @ ' + siteName + ': "' + cleanSummary.slice(0, 280) + '"' + (photoUrl ? ('\nPhoto: ' + photoUrl) : ''))
    };
    if (site?.id) daPayload['Sites'] = [site.id];
    if (worker?.id) daPayload['Worker'] = [worker.id];

    const created = await airtableWriteWithAutoDrop('Daily Assignments', daPayload).catch(() => null);

    if (cfg?.supabase?.url && cfg?.supabase?.serviceRoleKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        await fetch(cfg.supabase.url + '/rest/v1/' + cfg.supabase.tableDarkMatter, {
          method: 'POST',
          headers: {
            'apikey': cfg.supabase.serviceRoleKey,
            'Authorization': 'Bearer ' + cfg.supabase.serviceRoleKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            site_name: siteName,
            raw_text: ('[BROKEN_TOOL_SIGNAL] ' + speaker + ': ' + cleanSummary.slice(0, 500)),
            distilled_context: ('[BROKEN_TOOL_SIGNAL] Tool failure reported by ' + speaker + ' at ' + siteName + ': ' + cleanSummary.slice(0, 260))
          }),
          signal: controller.signal
        });
      } catch (dmErr) {
        console.warn('[Broken Tool Dark Matter Warning]:', dmErr.message);
      } finally {
        clearTimeout(timer);
      }
    }

    if (speakerPhone) {
      rememberRecentMediaContext(speakerPhone, {
        kind: 'tool',
        assignmentId: created?.record?.id || null,
        siteId: site?.id || null,
        siteName,
        summary: cleanSummary
      });
    }

    if (typeof broadcastAssignableTicket === 'function') {
      await broadcastAssignableTicket(cfg, {
        existingAssignmentId: created?.record?.id || null,
        assignmentType: 'Service',
        taskCategory: 'Logistics',
        scheduledDate: todayIso,
        priority: 'High',
        site: site || null,
        title: ('Field Tool Failure — ' + siteName),
        summary: (speaker + ' reported: "' + cleanSummary.slice(0, 240) + '"\n_Replacement tool receipt (>= $' + (cfg.companyCards?.toolAssetThresholdCad || 150) + ') will auto-register to Airtable `Equipment` & QBO `Tools & Equipment`._'),
        requesterLabel: speaker,
        photoUrl,
        excludePhone: speakerPhone,
        extraRolePills: ['warehouse', 'logistics', 'inventory']
      }).catch(() => {});
    }

    if (dispatchTarget) {
      const workerLang = resolveCallerReplyLanguage(speakerPhone || dispatchTarget, worker, null);
      let ack =
        '🧰 *Broken Tool Logged (' + siteName + ')*\n' +
        'Notified Supervisor & Warehouse. Snap the receipt here when you pick up the replacement tool—Titan will log the asset and fast-track reimbursement (`⚡ Reimburse Now`) if purchased on a personal card.';
      if (workerLang !== 'en') {
        ack = await translateTextToTargetLanguage(ack, workerLang);
      }
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, ack).catch(() => {});
    }

    return { ok: true, assignmentId: created?.record?.id || null };
  } catch (err) {
    console.warn('[recordBrokenToolFieldSignal Error]:', err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Autonomous Power-Tool Asset Registration (`Equipment` Table Upsert):
 * Whenever a receipt >= $150 CAD contains a durable power/field tool (rotary hammer drill,
 * SDS drill, grinder, laser level, suction cup glass lifter, generator, vacuum, saw),
 * automatically creates an asset row in Airtable `Equipment` linked to the purchasing
 * worker and active court (relying on `airtableWriteWithAutoDrop` for zero-422 schema safety).
 */
function isDurablePowerToolReceiptItem(itemsSummary = '', merchantName = '', grossAmountCad = 0) {
  const threshold = CONFIG.companyCards?.toolAssetThresholdCad || 150;
  if (Number(grossAmountCad) < threshold) return false;
  const blob = (String(itemsSummary || '') + ' ' + String(merchantName || '')).toLowerCase();
  // Exclude rentals (e.g., Cooper Equipment Rentals / Sunbelt / United Rentals) from permanent asset purchase registry
  if (/\b(rental|rentals|rented|cooper\s+equipment|sunbelt|united\s+rentals|herc\s+rentals)\b/i.test(blob)) {
    return false;
  }
  return /\b(rotary\s*hammer|hammer\s*drill|sds\s*(?:plus|max)?|cordless\s*drill|impact\s*(?:driver|wrench)|angle\s*grinder|grinder|circular\s*saw|miter\s*saw|reciprocating\s*saw|sawzall|laser\s*level|rotary\s*laser|suction\s*cup|glass\s*lifter|vacuum\s*lifter|shop\s*vac|dust\s*extractor|air\s*compressor|generator|milwaukee|dewalt|makita|bosch|hilti)\b/i.test(blob);
}

async function upsertDurableToolPurchaseToEquipmentTable(config, {
  assetSummary = '',
  merchantName = '',
  grossAmountCad = 0,
  purchaseDateIso = null,
  receiptPhotoUrl = null,
  workerRecord = null,
  workerName = 'Field Crew',
  siteRecord = null
}) {
  const cfg = config || CONFIG;
  try {
    if (!isDurablePowerToolReceiptItem(assetSummary, merchantName, grossAmountCad)) {
      return { registered: false };
    }

    await discoverAirtableBaseSchema(false);
    const eqCols = Array.isArray(airtableSchemaCache.equipmentFields) ? airtableSchemaCache.equipmentFields : [];
    const hasEqCol = (col) => eqCols.length === 0 || eqCols.includes(col);
    const dateStr = purchaseDateIso || new Date().toISOString().split('T')[0];
    const cleanTitle = (String(assetSummary || 'Field Power Tool').split(/[,;\n]/)[0].trim().slice(0, 75) || 'Field Power Tool') +
      ' (' + workerName + ' — ' + dateStr + ')';

    const eqPayload = {};
    if (hasEqCol('Asset Name')) eqPayload['Asset Name'] = cleanTitle;
    else if (hasEqCol('Name')) eqPayload['Name'] = cleanTitle;
    else eqPayload['Asset Name'] = cleanTitle;

    if (hasEqCol('Status')) eqPayload['Status'] = 'In Field';
    if (siteRecord?.id && hasEqCol('Current Location')) {
      eqPayload['Current Location'] = [siteRecord.id];
    }
    if (workerRecord?.id) {
      if (hasEqCol('Assigned Worker')) eqPayload['Assigned Worker'] = [workerRecord.id];
      else if (hasEqCol('Worker')) eqPayload['Worker'] = [workerRecord.id];
    }
    if (hasEqCol('Purchase Cost')) eqPayload['Purchase Cost'] = Number(grossAmountCad);
    if (hasEqCol('Purchase Date')) eqPayload['Purchase Date'] = dateStr;

    const noteLine =
      '[AUTO-REGISTERED TOOL ASSET ' + dateStr + '] Purchased at ' + (merchantName || 'Hardware Supplier') +
      ' ($' + Number(grossAmountCad).toFixed(2) + ' CAD) by ' + workerName +
      (siteRecord ? (' @ ' + getSiteDisplayName(siteRecord)) : '') +
      (receiptPhotoUrl ? ('\nReceipt Vault: ' + receiptPhotoUrl) : '');

    if (hasEqCol('Notes')) eqPayload['Notes'] = noteLine;
    else if (hasEqCol('Last Note')) eqPayload['Last Note'] = noteLine;

    const writeRes = await airtableWriteWithAutoDrop('Equipment', eqPayload);
    if (writeRes?.success && inventory && typeof inventory.refreshEquipmentCache === 'function') {
      inventory.refreshEquipmentCache(cfg, true).catch(() => {});
    }

    console.log('[Tool Asset Auto-Registry] Registered "' + cleanTitle + '" ($' + Number(grossAmountCad).toFixed(2) + ') to Airtable Equipment table.');
    return {
      registered: Boolean(writeRes?.success),
      recordId: writeRes?.record?.id || null,
      assetTitle: cleanTitle
    };
  } catch (err) {
    console.warn('[Tool Asset Auto-Registry Warning]:', err.message);
    return { registered: false, reason: err.message };
  }
}

CONFIG.recordBrokenToolFieldSignal = recordBrokenToolFieldSignal;
CONFIG.isDurablePowerToolReceiptItem = isDurablePowerToolReceiptItem;
CONFIG.upsertDurableToolPurchaseToEquipmentTable = upsertDurableToolPurchaseToEquipmentTable;

/**
 * Passively estimates directional Process Friction Costs ("Cost of Poor Quality") & Upstream Shop Saves
 * from organic operational signals already recorded on `Daily Assignments` and `Sites` — zero extra UI.
 */
function computePassiveProcessFrictionTelemetry(allSites = [], assignments = []) {
  const RUBRIC_CAD = {
    UPSTREAM_SHOP_SAVE: 25,       // Caught at KIT-01 packing, Orillia Pre-Paint QC, or JFab Crate Gate before truck leaves
    STORE_RECEIPT_RUN_BURN: 125,  // Emergency retail hardware run labor/fuel burn (+ receipt total)
    NON_BLOCKING_DISPATCH: 225,   // Forgotten item hotshot while crew kept working
    BROKEN_TOOL_DOWNTIME: 275,    // Mid-shift tool failure + emergency replacement store run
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
  let shopEquipmentHolds = 0;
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

    // 1. Upstream catches at Orillia Pre-Paint 3-Point QC, JFab Paint Gate, or Unbound Shop KIT-XX Packing (Save vs. $550+ field stall)
    const isOrilliaPrePaintCatch = /\[JFAB CRATE GATE \/ ORILLIA PRE-PAINT HOLD\]|\[ORILLIA PRE-PAINT HOLD\]/i.test(notes);
    const isJfabHold = /\[JFAB CRATE GATE\]/i.test(notes) && /Ready=false|HOLD/i.test(notes);
    const isShopKitCatch = /\[MISSING_KIT_ITEM\]\s*\[KIT-\d+\]/i.test(notes) && !linkedSite;
    if (isOrilliaPrePaintCatch || isJfabHold || isShopKitCatch) {
      upstreamCatches += 1;
      upstreamCostCad += RUBRIC_CAD.UPSTREAM_SHOP_SAVE;
      upstreamAvoidedCad += (RUBRIC_CAD.BLOCKING_DISPATCH - RUBRIC_CAD.UPSTREAM_SHOP_SAVE);
      continue;
    }

    // 1B. Orillia Shop Machinery / Facility Breakdown (isolated from customer-court field friction)
    if (/\[SHOP_EQUIPMENT_MAINTENANCE\]/i.test(notes)) {
      shopEquipmentHolds += 1;
      continue;
    }

    // 2. Broken Tool / Equipment Failure in Field
    if (/\[BROKEN_TOOL_SIGNAL\]/i.test(notes)) {
      fieldFrictionEvents += 1;
      fieldFrictionCad += RUBRIC_CAD.BROKEN_TOOL_DOWNTIME;
      bumpSite(siteName, RUBRIC_CAD.BROKEN_TOOL_DOWNTIME, 'Tool Failure');
      continue;
    }

    // 3. On-Site Fabrication / Steel Defect Escape
    if (/\[FAB DEFECT\s*\/\s*FIELD REQUEST\]/i.test(notes)) {
      fieldFrictionEvents += 1;
      fieldFrictionCad += RUBRIC_CAD.ONSITE_FAB_DEFECT;
      bumpSite(siteName, RUBRIC_CAD.ONSITE_FAB_DEFECT, 'Fab Defect');
      continue;
    }

    // 4. Missing Kit Item or Emergency Field Logistics Dispatch
    if (/\[MISSING_KIT_ITEM\]|\[FIELD REQUEST\]/i.test(notes)) {
      const est = isBlockingSite ? RUBRIC_CAD.BLOCKING_DISPATCH : RUBRIC_CAD.NON_BLOCKING_DISPATCH;
      fieldFrictionEvents += 1;
      fieldFrictionCad += est;
      bumpSite(siteName, est, /\[MISSING_KIT_ITEM\]/i.test(notes) ? 'Missing Kit Item' : 'Field Run');
      continue;
    }

    // 5. Substrate / Pre-Con Mobilization Hold
    if (/Field Substrate\s*\/\s*Blocker Hold|\[SUBSTRATE\s*\/\s*SCOPE HOLD\]/i.test(notes)) {
      fieldFrictionEvents += 1;
      fieldFrictionCad += RUBRIC_CAD.UNREADY_SUBSTRATE_HOLD;
      bumpSite(siteName, RUBRIC_CAD.UNREADY_SUBSTRATE_HOLD, 'Substrate Hold');
      continue;
    }

    // 6. Mid-Install Hardware Store Bailout Receipt (linked to active INSTALLATION court)
    if (
      /\[(?:EXPENSE RECEIPT|RECEIPT REIMBURSED|REIMBURSED_IMMEDIATELY)/i.test(notes) &&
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
    shopEquipmentHolds,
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
  const bufferedDays2027 = Math.round(pureBuildDays2027 + (target2027Courts * 1.25));
  const crewWeeksPure2Crews = Number((pureBuildDays2027 / (5 * 2)).toFixed(1));
  const crewWeeksBuffered2Crews = Number((bufferedDays2027 / (5 * 2)).toFixed(1));
  const crewWeeksBuffered3Crews = Number((bufferedDays2027 / (5 * 3)).toFixed(1));

  const peakOutdoorWindowWeeks = 20;
  const peakClusterCourts = 14;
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

    const shopQaTickets = openAssignments.filter(a => {
      const cat = String(a.fields?.['Task Category'] || '').toLowerCase();
      const notes = String(a.fields?.['Notes'] || '');
      return cat.includes('shop qa') || cat.includes('fabrication') || /\[SHOP_EQUIPMENT_MAINTENANCE\]|\[ORILLIA PRE-PAINT/i.test(notes);
    });
    const maintTickets = openAssignments.filter(a => {
      if (shopQaTickets.includes(a)) return false;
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
      ('• Court Maintenance Tickets: *' + (maintTickets.length) + '*\n') +
      (shopQaTickets.length > 0 ? ('• Orillia Shop QA / Machinery Holds: *' + (shopQaTickets.length) + '*\n') : '') +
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
      ? equipment.slice(0, 12).map(eq => {
          const name = String(eq.fields?.['Asset Name'] || eq.fields?.['Name'] || eq.id).trim();
          const locIds = Array.isArray(eq.fields?.['Current Location']) ? eq.fields['Current Location'] : [];
          const locLabel = locIds.length > 0 ? locIds.map(id => siteNameById.get(id) || id).join(', ') : 'Factory / Yard';
          const statusVal = String(eq.fields?.['Status'] || eq.fields?.['Condition'] || '').trim();
          const statusBadge = statusVal && /needs\s+service|out\s+of\s+service|broken|down/i.test(statusVal)
            ? (' 🔴 _[' + statusVal + ']_')
            : '';
          return ('• *' + (name) + ':* 📍 ' + (locLabel) + statusBadge);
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
      ('🚜 *SERIALIZED FLEET, TOOLS & TRAILERS:*\n' + (equipLines) + '\n') +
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
// === END OF CHUNK 5 OF 18 ===
// === START OF CHUNK 6 OF 18 ===
// ====================================================================
// 3. LINKED RECORD ENRICHMENT, IDENTITY-ONLY SMART SITE RESOLVER & FULL-LEDGER ANALYST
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

const GEO_METRO_SYNONYMS = {
  orillia: ['factory', 'harvie'],
  factory: ['orillia', 'harvie'],
  burlington: ['waterdown', 'aldershot', 'plains'],
  waterdown: ['burlington', 'aldershot'],
  collingwood: ['blue', 'mountains', 'thornbury', 'stayner'],
  sherbrooke: ['magog', 'lennoxville', 'estrie'],
  montreal: ['montréal', 'laval', 'dorval', 'brossard', 'longueuil'],
  toronto: ['leaside', 'etobicoke', 'scarborough', 'northyork', 'downsview']
};

/**
 * Identity-Only Smart Site Resolver (V6.5.4 Hardened — Items #3, #21 & Orillia Factory Alias):
 * - Matches strictly against court identity & geography columns (`Site Name`, `Parent Venue / Complex`,
 *   `Client Name`, `Partner`, `Site location`, `Address`) — NEVER scoring `Assigned Workers`,
 *   `Assigned Crew`, `Current Gate`, `Site Status`, `Workflow Mode`, or `Last Note` (which previously
 *   allowed "Mary's Padel Court" or worker names to hijack unrelated field posts and `@mentions`).
 * - Strips generic padel/construction/payout/media words (`padel`, `paddle`, `bounce`, `bpc`, `complete`,
 *   `completed`, `finished`, `done`, `work`, `worked`, `ready`, `invoice`, `receipt`, `drill`, `broke`,
 *   `video`, `latest`, `last`) so generic tokens never accumulate false match points.
 * - Supports `opts.strictExplicitOnly = true` (returns `null` instead of `fallbackBoundSite` when no
 *   real court identity token matched above threshold).
 */
function findMatchingSite(allSites, queryText, fallbackBoundSite = null, lookupMaps = null, opts = {}) {
  const fallbackOut = opts.strictExplicitOnly === true ? null : (fallbackBoundSite || null);
  if (!Array.isArray(allSites) || allSites.length === 0) return fallbackOut;

  const rawQuery = String(queryText || '').trim();
  if (!rawQuery || /^(none|null|n\/a|unknown|unbound)$/i.test(rawQuery)) return fallbackOut;

  const includeArchived = opts.includeArchived === true;
  const speakerPhone = opts.speakerPhone ? String(opts.speakerPhone).replace(/\D/g, '') : '';
  const recentPin = (speakerPhone && whatsapp?.lastDroppedCoordinates?.get(speakerPhone)) || null;

  const qClean = rawQuery
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[?!.,;:()[\]"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const stopWords = new Set([
    'what', 'which', 'where', 'when', 'who', 'how', 'does', 'do', 'did', 'is', 'are', 'was', 'were',
    'can', 'could', 'would', 'should', 'have', 'has', 'had', 'the', 'a', 'an', 'for', 'to', 'of',
    'in', 'on', 'at', 'with', 'about', 'from', 'by', 'me', 'my', 'we', 'our', 'you', 'your', 'i',
    'get', 'give', 'show', 'tell', 'send', 'please', 'need', 'needs', 'only', 'this', 'that', 'these',
    'padel', 'paddle', 'bounce', 'bpc', 'club', 'project', 'indoor', 'outdoor', 'panoramic', 'super',
    'court', 'courts', 'ct', 'pista', 'cancha', 'terrain', 'site', 'sites', 'details', 'detail',
    'config', 'configuration', 'specs', 'specifications', 'directions', 'direction', 'location',
    'map', 'lights', 'light', 'perimeter', 'turf', 'grass', 'carpet', 'sand', 'glass', 'mesh',
    'steel', 'color', 'colour', 'supplier', 'manufacturer', 'status', 'gate', 'address', 'info',
    'aframe', 'aframes', 'frame', 'frames', 'crate', 'crates', 'picked', 'picking', 'up', 'back',
    'assign', 'assigned', 'subscriber', 'subscribers', 'install', 'installed', 'installation',
    'installing', 'kit', 'installkit', 'checklist', 'signing', 'off', 'sign', 'half', 'full',
    'draw', 'payment', 'pay', 'paid', 'money', 'dollars', 'cad', 'usd', 'hours', 'hour', 'hrs',
    'worked', 'work', 'working', 'complete', 'completed', 'finish', 'finished', 'done', 'ready',
    'clean', 'active', 'planning', 'maintenance', 'delivered', 'delivery', 'ticket', 'claim',
    'unclaim', 'receipt', 'invoice', 'bill', 'etransfer', 'transfer', 'card', 'canadian', 'tire',
    'home', 'depot', 'shutter', 'drill', 'broke', 'broken', 'buy', 'new', 'tomorrow', 'today', 'here',
    'video', 'videos', 'latest', 'last', 'recent', 'clip', 'footage', 'sweep', 'link', 'photo', 'photos'
  ]);

  const wordNumMap = {
    one: '1', two: '2', three: '3', four: '4', five: '5',
    six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
    eleven: '11', twelve: '12'
  };
  const normalizedQueryWithDigits = qClean.replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/gi,
    (m) => wordNumMap[m.toLowerCase()] || m
  );

  const pureDigitRx = /^\d+$/;
  const queryTokens = normalizedQueryWithDigits
    .split(/\s+/)
    .filter(w => w.length >= 2 && !stopWords.has(w) && !pureDigitRx.test(w));

  // Explicit "Court N" reference without any venue word (e.g., "Court 2") -> only match sibling of boundSite
  const qCourtIdx =
    normalizedQueryWithDigits.match(/\b(?:court|ct|pista|cancha|terrain)\s*#?\s*(\d{1,2})\b/i) ||
    (queryTokens.length > 0 ? normalizedQueryWithDigits.match(END_NUM_RX) : null);

  if (queryTokens.length === 0) {
    if (qCourtIdx && fallbackBoundSite) {
      const boundVenue = deriveVenueGroupName(fallbackBoundSite).toLowerCase();
      if (boundVenue && boundVenue.length >= 3) {
        const targetIdx = qCourtIdx[1];
        const sibling = allSites.find(s => {
          if (isExecutiveOrOperationalSite(s) || (!includeArchived && isArchivedOrLostSite(s))) return false;
          const disp = getSiteDisplayName(s).toLowerCase();
          const sVenue = deriveVenueGroupName(s).toLowerCase();
          const sIdx = disp.match(/\b(?:court|ct)\s*#?\s*(\d{1,2})\b/i) || disp.match(END_NUM_RX);
          return sVenue === boundVenue && sIdx && sIdx[1] === targetIdx;
        });
        if (sibling) return sibling;
      }
    }
    return fallbackOut;
  }

  // Expand geographic metro synonyms (e.g. "Burlington" <-> "Waterdown" / "Plains", "Orillia" <-> "Factory")
  const expandedGeoTokens = new Set();
  for (const qt of queryTokens) {
    const syns = GEO_METRO_SYNONYMS[qt];
    if (Array.isArray(syns)) {
      syns.forEach(s => expandedGeoTokens.add(s));
    }
  }

  let bestSite = null;
  let bestScore = 0;

  for (const site of allSites) {
    if (!String(site?.fields?.['Site Name'] || '').trim()) continue;
    const mentionsShopOrFactory = /\b(?:factory|orillia|harvie|shop)\b/i.test(qClean);
    if (isExecutiveOrOperationalSite(site)) {
      const sDispLower = getSiteDisplayName(site).toLowerCase();
      if (!(mentionsShopOrFactory && sDispLower === 'factory')) continue;
    }
    if (!includeArchived && isArchivedOrLostSite(site)) continue;

    const enriched = enrichRecordFields(site, lookupMaps);
    const primaryDisplayName = getSiteDisplayName(site)
      .toLowerCase()
      .replace(/['’]s\b/g, '')
      .trim();

    // Strip generic words ("padel", "court", "bounce") from display name to get true distinctive stem
    const distinctiveNameWords = primaryDisplayName
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2 && !stopWords.has(w) && !pureDigitRx.test(w));

    const distinctiveNamePhrase = distinctiveNameWords.join(' ');
    const siteLocationLower = String(
      enriched['Site location'] || enriched['Site Location'] || enriched['Address'] || ''
    ).toLowerCase();

    const identityFields = [
      enriched['Parent Venue / Complex'],
      enriched['Client Name'],
      enriched['Partner'],
      enriched['Site location'],
      enriched['Site Location'],
      enriched['Address']
    ];

    const searchableChunks = [];
    for (const val of identityFields) {
      if (!val) continue;
      if (typeof val === 'string' && !val.startsWith('http') && !val.startsWith('rec')) {
        searchableChunks.push(val);
      } else if (Array.isArray(val)) {
        val.forEach(item => {
          if (typeof item === 'string' && !item.startsWith('http') && !item.startsWith('rec')) {
            searchableChunks.push(item);
          }
        });
      }
    }

    const identityBlobLower = searchableChunks.join(' ').toLowerCase();
    let score = 0;
    let matchedDistinctiveToken = false;

    if (primaryDisplayName && primaryDisplayName === normalizedQueryWithDigits) {
      score += 160;
      matchedDistinctiveToken = true;
    } else if (
      distinctiveNamePhrase.length >= 4 &&
      new RegExp('\\b' + distinctiveNamePhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(normalizedQueryWithDigits)
    ) {
      score += 115;
      matchedDistinctiveToken = true;
    }

    const siteIdentityWords = identityBlobLower
      .replace(/['’]s\b/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2 && !stopWords.has(w) && !pureDigitRx.test(w));

    for (const qTok of queryTokens) {
      if (qTok.length < 2) continue;

      if (distinctiveNameWords.includes(qTok)) {
        score += 68;
        matchedDistinctiveToken = true;
        continue;
      }

      if (siteIdentityWords.includes(qTok)) {
        score += siteLocationLower.includes(qTok) ? 56 : 50;
        matchedDistinctiveToken = true;
        continue;
      }

      // Prefix / substring match ONLY when token is >= 4 chars and covers >= 65% of target word
      // (prevents 4-letter "@alex" from matching "mary's" or random short substrings)
      if (qTok.length >= 4) {
        const strongNamePrefix = distinctiveNameWords.some(
          nw => nw.length >= 4 && (nw.startsWith(qTok) || qTok.startsWith(nw)) && (Math.min(nw.length, qTok.length) / Math.max(nw.length, qTok.length) >= 0.62)
        );
        if (strongNamePrefix) {
          score += 46;
          matchedDistinctiveToken = true;
          continue;
        }

        const strongIdentityPrefix = siteIdentityWords.some(
          sw => sw.length >= 4 && (sw.startsWith(qTok) || qTok.startsWith(sw)) && (Math.min(sw.length, qTok.length) / Math.max(sw.length, qTok.length) >= 0.65)
        );
        if (strongIdentityPrefix) {
          score += 36;
          matchedDistinctiveToken = true;
          continue;
        }

        const qPhon = normalizePhoneticToken(qTok);
        let fuzzyMatched = false;
        for (const nw of distinctiveNameWords) {
          if (nw.length < 4) continue;
          if (qPhon.length >= 4 && qPhon === normalizePhoneticToken(nw)) {
            score += 50;
            matchedDistinctiveToken = true;
            fuzzyMatched = true;
            break;
          }
          const dist = levenshteinDistance(qTok, nw);
          if ((qTok.length >= 5 && dist === 1) || (qTok.length >= 7 && dist <= 2)) {
            score += 40;
            matchedDistinctiveToken = true;
            fuzzyMatched = true;
            break;
          }
        }
        if (fuzzyMatched) continue;

        for (const sw of siteIdentityWords) {
          if (sw.length < 4) continue;
          const dist = levenshteinDistance(qTok, sw);
          if ((qTok.length >= 5 && dist === 1) || (qTok.length >= 7 && dist <= 2)) {
            score += 30;
            matchedDistinctiveToken = true;
            break;
          }
        }
      }
    }

    // Metro geo-alias match (e.g. query "Burlington" matching a court located on Plains Rd / Waterdown, or "Orillia" matching "Factory")
    if (!matchedDistinctiveToken && expandedGeoTokens.size > 0) {
      for (const syn of expandedGeoTokens) {
        if (distinctiveNameWords.includes(syn) || siteIdentityWords.includes(syn)) {
          score += 46;
          matchedDistinctiveToken = true;
          break;
        }
      }
    }

    if (!matchedDistinctiveToken) continue;

    const sCourtIdx =
      primaryDisplayName.match(/\b(?:court|ct)\s*#?\s*(\d{1,2})\b/i) ||
      primaryDisplayName.match(END_NUM_RX);

    if (qCourtIdx && sCourtIdx) {
      if (qCourtIdx[1] === sCourtIdx[1]) score += 52;
      else score -= 45;
    } else if (!qCourtIdx && sCourtIdx && score >= 45) {
      if (sCourtIdx[1] === '1') score += 4;
      if (String(site.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION') score += 5;
    }

    if (score >= 45 && fallbackBoundSite && site.id === fallbackBoundSite.id) {
      score += 12;
    }
    if (score >= 45 && recentPin && memoryCache.coordinates?.has(site.id) && whatsapp?.haversineDistanceKm) {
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

  if (bestScore >= 42 && bestSite) {
    return bestSite;
  }

  return fallbackOut;
}

CONFIG.findMatchingSite = findMatchingSite;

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

  // Fast-Path (<50ms, zero Gemini wait): "Can I have last video of site carpell" / "Latest video at The Pad"
  const asksLatestVideoOnly =
    /\b(?:last|latest|recent|newest)\s+(?:video|media|sweep|clip|footage)\b|\b(?:video|footage|clip)\s+(?:of|for|at|from)\b/i.test(String(rawQuestion || '')) &&
    !/\b(?:color|turf|steel|deposit|foundation|manufacturer|specs?|configuration)\b/i.test(String(rawQuestion || ''));

  if (asksLatestVideoOnly) {
    const rawVidField = targetSite.fields?.['Latest Video Link'];
    let resolvedVideoUrl = '';
    if (typeof rawVidField === 'string' && rawVidField.trim().startsWith('http')) {
      resolvedVideoUrl = rawVidField.trim();
    } else if (Array.isArray(rawVidField) && rawVidField.length > 0) {
      const lastItem = rawVidField[rawVidField.length - 1];
      resolvedVideoUrl = typeof lastItem === 'string' ? lastItem : String(lastItem?.url || '').trim();
    }
    if (!resolvedVideoUrl) {
      const noteUrls = String(targetSite.fields?.['Last Note'] || '').match(/https?:\/\/[^\s,\x29]+/g) || [];
      resolvedVideoUrl = noteUrls.find(u => /\.mp4/i.test(u)) || noteUrls[0] || '';
    }

    const gateClean = replaceGateNumbersWithNames(String(targetSite.fields?.['Current Gate'] || 'In Progress'), 'en', targetSite);
    const statusClean = String(targetSite.fields?.['Site Status'] || targetSite.fields?.['Workflow Mode'] || 'Active').trim();

    if (resolvedVideoUrl) {
      const videoCard =
        '🏟️ *TITAN OS | ' + siteName.toUpperCase() + '*\n' +
        '──────────────────────────────\n' +
        '🎥 *Latest Field Media:*\n' +
        resolvedVideoUrl + '\n\n' +
        '• *Current Milestone:* ' + gateClean + '\n' +
        '• *Status:* ' + statusClean;
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, videoCard);
    }

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '🏟️ *TITAN OS | ' + siteName.toUpperCase() + '*\n' +
      '──────────────────────────────\n' +
      'ℹ️ No field video or photo link is archived on *' + siteName + '* yet.\n' +
      '• *Current Milestone:* ' + gateClean + '\n' +
      '• *Status:* ' + statusClean
    );
  }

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
// === END OF CHUNK 6 OF 18 ===
// === START OF CHUNK 7 OF 18 ===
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
    '💡 *Did You Know Titan?* Posted to the wrong court? Tap *Wrong Court? Switch* right underneath any punch card to move the update cleanly in one tap.'
  ],
  FINANCE: [
    '💡 *Did You Know Titan?* Worker receipt cards include *Reimburse (Friday)*, *⚡ Reimburse Now* (instant QBO Bill + PDF voucher), and *Company Card → QBO* (`*9840`).'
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
    dailySiteWeatherCheckedCache.set(targetSite.id, {
      checkedAtMs: Date.now(),
      safe: true,
      warnings: []
    });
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
// 3A. ROLE-PILL BROADCAST, PROACTIVE COLD-WINDOW CHECK, CLEAN 3-BUTTON RECEIPTS & CLAIM / UNCLAIM ENGINE
// ====================================================================

const CH5_ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}' + RX_END);
const WINDOW_24H_SAFETY_MS = (23 * 60 + 50) * 60 * 1000; // 23h 50m safety margin so boundary calls never hit 131047
const cachedSupabaseWindowTimestamps = new Map();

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
 * Proactive Cold-Window Pre-Check (Item #15):
 * Checks both `whatsapp.js` RAM window trackers AND durable Supabase `whatsapp_window_state`
 * (cached 90s in RAM on cold lookups) BEFORE firing internal ops messages or peer-lock
 * broadcasts (`Claimed by Bob`, `Completed by Bob`, `Re-Opened`), eliminating the round-trip
 * `131047` bounce failure for teammates like Rob, Thomas, Morris, or Ranjit after container reboots.
 */
async function isRecipient24hWindowOpenProactive(config, recipientPhone) {
  const cfg = config || CONFIG;
  const cleanPhone = String(recipientPhone || '').replace(/\D/g, '');
  if (!cleanPhone) return false;

  // 1. Check in-memory whatsapp.js 24h tracker first
  const check24hFn = whatsapp?.isWithin24hWindow || whatsapp?.isWithin24HourWindow;
  if (typeof check24hFn === 'function') {
    try {
      const memResult = check24hFn(cleanPhone);
      if (memResult === true) return true;
    } catch (e) {}
  }

  // 2. Check local 90s Supabase lookup cache
  const localHit = cachedSupabaseWindowTimestamps.get(cleanPhone);
  if (localHit && (Date.now() - localHit.checkedAtMs <= 90 * 1000)) {
    return (Date.now() - localHit.lastInboundMs) <= WINDOW_24H_SAFETY_MS;
  }

  // 3. Query durable Supabase `whatsapp_window_state` so post-deploy containers don't guess "open" when cold
  if (cfg?.supabase?.url && cfg?.supabase?.serviceRoleKey && cfg?.supabase?.tableWindowState) {
    const variants = [cleanPhone];
    if (cleanPhone.length === 10) variants.push('1' + cleanPhone);
    else if (cleanPhone.length === 11 && cleanPhone.startsWith('1')) variants.push(cleanPhone.slice(1));
    const inList = variants.map(v => '"' + v + '"').join(',');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const url =
        cfg.supabase.url +
        '/rest/v1/' +
        cfg.supabase.tableWindowState +
        '?phone_e164=in.(' +
        encodeURIComponent(inList) +
        ')&select=*&limit=2';

      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'apikey': cfg.supabase.serviceRoleKey,
          'Authorization': 'Bearer ' + cfg.supabase.serviceRoleKey
        },
        signal: controller.signal
      });
      if (res.ok) {
        const rows = await res.json().catch(() => []);
        if (Array.isArray(rows) && rows.length > 0) {
          let newestMs = 0;
          for (const r of rows) {
            const rawTs = r.last_inbound_at || r.updated_at || r.last_message_at || null;
            const parsedMs = rawTs ? new Date(rawTs).getTime() : 0;
            if (Number.isFinite(parsedMs) && parsedMs > newestMs) newestMs = parsedMs;
          }
          if (newestMs > 0) {
            cachedSupabaseWindowTimestamps.set(cleanPhone, { lastInboundMs: newestMs, checkedAtMs: Date.now() });
            return (Date.now() - newestMs) <= WINDOW_24H_SAFETY_MS;
          }
        } else {
          // Confirmed no 24h record in Supabase -> cold window
          cachedSupabaseWindowTimestamps.set(cleanPhone, { lastInboundMs: 0, checkedAtMs: Date.now() });
          return false;
        }
      }
    } catch (supErr) {
      console.warn('[Proactive 24h Window Lookup Fallback]:', supErr.message);
    } finally {
      clearTimeout(timer);
    }
  }

  // Fallback to whatsapp.js boolean if available
  if (typeof check24hFn === 'function') {
    try {
      return Boolean(check24hFn(cleanPhone));
    } catch (e) {}
  }
  return true;
}

function markRecipient24hWindowWarmInServerCache(phone) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone) return;
  const now = Date.now();
  cachedSupabaseWindowTimestamps.set(cleanPhone, { lastInboundMs: now, checkedAtMs: now });
  if (cleanPhone.length === 10) cachedSupabaseWindowTimestamps.set('1' + cleanPhone, { lastInboundMs: now, checkedAtMs: now });
  else if (cleanPhone.length === 11 && cleanPhone.startsWith('1')) cachedSupabaseWindowTimestamps.set(cleanPhone.slice(1), { lastInboundMs: now, checkedAtMs: now });
}

CONFIG.isRecipient24hWindowOpenProactive = isRecipient24hWindowOpenProactive;
CONFIG.markRecipient24hWindowWarmInServerCache = markRecipient24hWindowWarmInServerCache;

/**
 * Clean 3-Button Receipt Triage Formatter (No Itemized `Items:` Line):
 * - Strips `🛠️ Items: ...` / `• Items: ...` from ALL `PAYROLL RECEIPT TRIAGE` & `EXPENSE RECEIPT` cards
 *   (whether emitted by `finance.js`, `whatsapp.js`, `server.js`, or `/pending`).
 * - Deduplicates repeated `💳 Personal / Unregistered Card (*XXXX)` lines.
 * - Enforces the 3-button layout (`Reimburse (Friday)` | `⚡ Reimburse Now` | `Company Card → QBO`).
 */
function sanitizeReceiptTriageCardAndButtons(rawBodyText = '', rawButtons = []) {
  let text = String(rawBodyText || '');
  let buttons = Array.isArray(rawButtons) ? [...rawButtons] : [];

  const isReceiptTriageCard =
    /PAYROLL RECEIPT TRIAGE|UNTAPPED RECEIPT|EXPENSE RECEIPT\s*\x28`?#[A-Z0-9]{4,6}/i.test(text) ||
    buttons.some(b => /^(?:RCPT_REIMB_|REIMB_NOW_|RCPT_CORP_|RCPT_ACCEPT_|RCPT_COMPANY_)/i.test(String(b?.id || '')));

  if (!isReceiptTriageCard) {
    return { text, buttons, isReceiptTriageCard: false };
  }

  const seenCardKeys = new Set();
  const cleanedLines = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^(?:🛠️\s*|•\s*)?\*?Items:\*?/i.test(trimmed)) {
      continue;
    }
    if (/^💳\s*\*?(?:Personal\s*\/\s*Unregistered\s*Card|VERIFIED\s+BPC\s+COMPANY\s+CARD|Tender\s+Seen)/i.test(trimmed)) {
      const digitsMatch = trimmed.match(/\*(\d{4})/);
      const dedupKey = digitsMatch ? ('card_' + digitsMatch[1]) : 'card_generic';
      if (seenCardKeys.has(dedupKey)) continue;
      seenCardKeys.add(dedupKey);
    }
    cleanedLines.push(line);
  }
  text = cleanedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();

  const refMatch =
    text.match(/#([A-Z0-9]{4,6})\b/) ||
    (buttons[0]?.id ? String(buttons[0].id).match(/(?:RCPT_ACCEPT_|RCPT_REIMB_|REIMB_NOW_|RCPT_CORP_|RCPT_COMPANY_)([A-Z0-9]{4,6})/i) : null);

  if (refMatch && refMatch[1]) {
    const refCode = refMatch[1].toUpperCase();
    buttons = [
      { id: ('RCPT_REIMB_' + refCode), title: 'Reimburse (Friday)' },
      { id: ('REIMB_NOW_' + refCode), title: '⚡ Reimburse Now' },
      { id: ('RCPT_CORP_' + refCode), title: 'Company Card → QBO' }
    ];
  }

  return { text, buttons, isReceiptTriageCard: true };
}

function buildConciseColdOpsSummary(cleanText = '', fallbackTitle = 'Operations Update') {
  const lines = String(cleanText || '')
    .split(/\r?\n/)
    .map(l => l.replace(/[*_~`]+/g, '').trim())
    .filter(l => l && !/^[─━\-=\s]+$/.test(l) && !/^(?:•|·)\s*(?:Reimburse|⚡|Company Card)/i.test(l));

  const workerLine = lines.find(l => /^(?:👤\s*)?(?:Worker|From):/i.test(l));
  const merchantLine = lines.find(l => /^(?:🏪\s*|•\s*)?Merchant:/i.test(l));
  const totalLine = lines.find(l => /(?:Gross(?:\s+Receipt)?\s+Total|Total Amount|Gross Total):/i.test(l));
  const cardLine = lines.find(l => /^💳/i.test(l));

  if (workerLine || merchantLine || totalLine) {
    const parts = [workerLine, merchantLine, totalLine, cardLine]
      .filter(Boolean)
      .map(s => s.replace(/^[^A-Za-z0-9$#*]+/, '').trim());
    return (parts.join(' · ').slice(0, 128) + ' — Reply to open 3-button card.').slice(0, 165);
  }

  if (whatsapp && typeof whatsapp.summarizeMessageForOpsTemplate === 'function') {
    return whatsapp.summarizeMessageForOpsTemplate(cleanText, fallbackTitle).details;
  }
  return String(cleanText || fallbackTitle).replace(/\s+/g, ' ').trim().slice(0, 160);
}

function queueColdInteractiveCardForAutoDrop(recipientPhone, cardTitle, bodyText, buttons = null) {
  try {
    const cleanPhone = normalizePhoneLookupKey(recipientPhone);
    const cleanBody = String(bodyText || '').trim();
    if (!cleanPhone || !cleanBody) return false;

    const sanitized = sanitizeReceiptTriageCardAndButtons(cleanBody, buttons || []);
    const now = Date.now();
    const existing = (pendingColdTextReports.get(cleanPhone) || []).filter(
      item => (now - (item.queuedAtMs || 0)) <= COLD_REPORT_QUEUE_TTL_MS
    );

    const safeTitle = String(cardTitle || 'Actionable Card').trim().slice(0, 100);
    const deduped = existing.filter(item => item.title !== safeTitle && item.fullText !== sanitized.text);
    deduped.push({
      title: safeTitle,
      fullText: sanitized.text.slice(0, 4000),
      buttons: Array.isArray(sanitized.buttons) && sanitized.buttons.length > 0 ? sanitized.buttons.slice(0, 3) : null,
      queuedAtMs: now
    });

    pendingColdTextReports.set(cleanPhone, deduped.slice(-6));
    return true;
  } catch (err) {
    console.warn('[Cold Interactive Queue Warning]:', err.message);
    return false;
  }
}

CONFIG.sanitizeReceiptTriageCardAndButtons = sanitizeReceiptTriageCardAndButtons;
CONFIG.queueColdInteractiveCardForAutoDrop = queueColdInteractiveCardForAutoDrop;

CONFIG.queueColdTextReportForAutoDrop = (recipientPhone, reportTitle, fullText, buttons = null) => {
  const strippedActions = String(fullText || '').replace(/\n+Actions:\s*[^\n]+$/i, '').trim();
  const sanitized = sanitizeReceiptTriageCardAndButtons(strippedActions, buttons || []);
  if ((sanitized.isReceiptTriageCard || (Array.isArray(buttons) && buttons.length > 0)) && sanitized.buttons.length > 0) {
    return queueColdInteractiveCardForAutoDrop(recipientPhone, reportTitle, sanitized.text, sanitized.buttons);
  }
  return queueColdTextReportForAutoDrop(recipientPhone, reportTitle, sanitized.text);
};

const _baseFlushColdDeliveries = flushQueuedColdDeliveriesOnInboundReply;
CONFIG.flushQueuedColdDeliveriesOnInboundReply = async function upgradedFlushColdDeliveries(config, speakerPhone) {
  const cfg = config || CONFIG;
  const cleanPhone = normalizePhoneLookupKey(speakerPhone);
  if (!cleanPhone) return { pdfCount: 0, textCount: 0, buttonCardCount: 0 };

  let buttonCardCount = 0;
  const queued = pendingColdTextReports.get(cleanPhone);
  if (Array.isArray(queued) && queued.some(q => Array.isArray(q?.buttons) && q.buttons.length > 0)) {
    const now = Date.now();
    const remainingTextOnly = [];
    for (const item of queued) {
      if (!item?.fullText || (now - (item.queuedAtMs || 0)) > COLD_REPORT_QUEUE_TTL_MS) continue;
      if (Array.isArray(item.buttons) && item.buttons.length > 0) {
        await whatsapp.sendWhatsAppButtons(cfg, cleanPhone, item.fullText, item.buttons).catch(() => {});
        buttonCardCount += 1;
      } else {
        remainingTextOnly.push(item);
      }
    }
    if (remainingTextOnly.length > 0) {
      pendingColdTextReports.set(cleanPhone, remainingTextOnly);
    } else {
      pendingColdTextReports.delete(cleanPhone);
    }
  }

  const baseRes = await _baseFlushColdDeliveries(cfg, cleanPhone);
  return {
    pdfCount: baseRes?.pdfCount || 0,
    textCount: (baseRes?.textCount || 0) + buttonCardCount,
    buttonCardCount
  };
};

if (whatsapp && typeof whatsapp.sendWhatsAppButtons === 'function' && !whatsapp.__receiptCardSanitizerWrapped) {
  const prevSendButtons = whatsapp.sendWhatsAppButtons.bind(whatsapp);
  whatsapp.sendWhatsAppButtons = async function receiptSanitizedSendButtons(cfg, target, bodyText, buttons, ...rest) {
    const sanitized = sanitizeReceiptTriageCardAndButtons(bodyText, buttons);
    const activeCfg = cfg || CONFIG;
    const cleanDest = normalizePhoneLookupKey(target);

    if (
      sanitized.isReceiptTriageCard &&
      cleanDest &&
      !(await isRecipient24hWindowOpenProactive(activeCfg, cleanDest))
    ) {
      const refMatch = sanitized.text.match(/#([A-Z0-9]{4,6})\b/);
      const title = 'PAYROLL RECEIPT TRIAGE' + (refMatch ? (' (#' + refMatch[1] + ')') : '');
      queueColdInteractiveCardForAutoDrop(cleanDest, title, sanitized.text, sanitized.buttons);
      const conciseDetails = buildConciseColdOpsSummary(sanitized.text, title);
      if (typeof activeCfg.dispatchColdOpsAlertTemplate === 'function') {
        const coldOut = await activeCfg.dispatchColdOpsAlertTemplate(activeCfg, cleanDest, {
          alertOrSite: title,
          details: conciseDetails,
          requestedBy: 'Titan OS'
        }).catch(() => null);
        if (coldOut?.ok) return true;
      }
    }

    return await prevSendButtons(activeCfg, target, sanitized.text, sanitized.buttons, ...rest);
  };
  whatsapp.__receiptCardSanitizerWrapped = true;
}

/**
 * Window-aware internal team dispatch helper:
 * 1. Proactively verifies 24h session state across RAM + Supabase `whatsapp_window_state`.
 *    If COLD -> dispatches immediately via live APPROVED WABA Utility template (`titan_ops_alert`)
 *    with zero `131047` bounce delay + queues the full interactive 3-button card for instant auto-drop on reply.
 * 2. If OPEN -> sends rich interactive buttons or free-form message, with synchronous & async
 *    `131047` template fallback safety net.
 */
async function sendInternalOpsMessageWindowAware(config, recipientPhone, opts = {}) {
  const cfg = config || CONFIG;
  const cleanPhone = normalizePhoneLookupKey(recipientPhone);
  if (!cleanPhone) return { ok: false };

  const rawOptsText = opts.text || '';
  const rawOptsButtons = Array.isArray(opts.buttons) ? opts.buttons : null;
  const sanitizedCard = sanitizeReceiptTriageCardAndButtons(rawOptsText, rawOptsButtons || []);
  const text = sanitizedCard.text;
  const buttons = (sanitizedCard.buttons && sanitizedCard.buttons.length > 0) ? sanitizedCard.buttons : rawOptsButtons;
  const alertTitle = String(opts.alertTitle || 'Bounce Padel Operations').slice(0, 100);
  const requestedBy = String(opts.requestedBy || 'Titan OS').slice(0, 80);

  const rawDetailsCandidate = String(opts.alertDetails || '').trim();
  const conciseColdDetails = (rawDetailsCandidate && rawDetailsCandidate.length <= 165 && !/Items:/i.test(rawDetailsCandidate))
    ? rawDetailsCandidate
    : buildConciseColdOpsSummary(text || rawDetailsCandidate, alertTitle);

  const windowOpen = await isRecipient24hWindowOpenProactive(cfg, cleanPhone);

  const stageFullCardForAutoDropOnReply = () => {
    if (Array.isArray(buttons) && buttons.length > 0) {
      queueColdInteractiveCardForAutoDrop(cleanPhone, alertTitle, text, buttons);
    } else if (text && text.length > 240) {
      queueColdTextReportForAutoDrop(cleanPhone, alertTitle, text);
    }
  };

  const sendColdTemplateFallback = async () => {
    stageFullCardForAutoDropOnReply();
    if (typeof cfg.dispatchColdOpsAlertTemplate === 'function') {
      const coldRes = await cfg.dispatchColdOpsAlertTemplate(cfg, cleanPhone, {
        alertOrSite: alertTitle,
        details: conciseColdDetails,
        requestedBy
      }).catch(err => ({ ok: false, reason: err.message }));
      if (coldRes && coldRes.ok) return coldRes;
    }
    if (whatsapp && typeof whatsapp.sendOpsAlertTemplate === 'function') {
      const legacyCold = await whatsapp.sendOpsAlertTemplate(
        cfg,
        cleanPhone,
        alertTitle,
        conciseColdDetails,
        null
      ).catch(err => ({ ok: false, reason: err.message }));
      if (legacyCold && legacyCold.ok) return legacyCold;
    }
    return null;
  };

  if (!windowOpen) {
    const coldAttempt = await sendColdTemplateFallback();
    if (coldAttempt && coldAttempt.ok) {
      console.log('[Proactive Cold-Window Dispatch] Sent concise Utility template + staged auto-drop card for +' + cleanPhone + ' (' + alertTitle + ')');
      return coldAttempt;
    }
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

      const digits = normalizePhoneLookupKey(
        w.fields?.['WhatsApp Number'] ||
        w.fields?.['Phone E164'] ||
        w.fields?.['Phone'] ||
        w.fields?.['Mobile'] ||
        ''
      );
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

      const digits = normalizePhoneLookupKey(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '');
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
        ('🔒 *Already Claimed*\n*' + tracker.claimedByName + '* currently holds "' + tracker.title + '" (' + tracker.siteName + '). Ask them to tap *Unclaim / Give Back* (or say *"Ranjit/I have the ticket now"*) to transfer it.')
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

    // Clear open prospect merge state once a Sales Lead is claimed or completed
    if (tracker?.clientPhone) {
      const cleanClient = String(tracker.clientPhone).replace(/\D/g, '');
      if (cleanClient) recentUnclaimedProspectLeads.delete(cleanClient);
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

    // Route peer-lock notifications through `sendInternalOpsMessageWindowAware` (Item #15)
    // so cold-window teammates (Rob, Thomas, Ranjit) receive `titan_ops_alert` directly with zero 131047 failure!
    if (tracker && Array.isArray(tracker.targetPhones)) {
      const peerMsg = isDone
        ? ('✅ *Completed by ' + callerIdentity.name + ':* ' + label)
        : ('🔒 *Claimed by ' + callerIdentity.name + ':* ' + label + '\n_Stand down — ' + callerIdentity.name + ' owns this ticket._');
      const peerAlertTitle = isDone
        ? ('Completed by ' + callerIdentity.name + ' — ' + (tracker.siteName || 'Bounce Padel'))
        : ('Claimed by ' + callerIdentity.name + ' — ' + (tracker.siteName || 'Bounce Padel'));
      const peerAlertDetails = (tracker.title || 'Ticket') + (isDone ? ' marked complete.' : (' claimed by ' + callerIdentity.name + ' — stand down.'));

      for (const peerPhone of tracker.targetPhones) {
        if (peerPhone === speakerPhone || peerPhone === dispatchTarget) continue;
        await sendInternalOpsMessageWindowAware(CONFIG, peerPhone, {
          text: peerMsg,
          alertTitle: peerAlertTitle,
          alertDetails: peerAlertDetails,
          requestedBy: callerIdentity.name
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.error('[handleBroadcastAssignmentAction Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to update ticket status: ' + err.message));
  }
}
// === END OF CHUNK 7 OF 18 ===
// === START OF CHUNK 8 OF 18 ===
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
    const senderEmail = extractEmailsClean(
      emailContextObj.targetEmail || emailContextObj.primaryReplyEmail || emailContextObj.from
    )[0] || '';
    const selfEmail = String(CONFIG?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
    const ccList = extractEmailsClean(
      emailContextObj.ccList || emailContextObj.ccRecipients || emailContextObj.cc
    ).filter(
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
      context: String(
        emailContextObj.context || emailContextObj.bodyText || emailContextObj.body || emailContextObj.summary || ''
      ).slice(0, 4000),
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

    const tokenCtrl = new AbortController();
    const tokenTimer = setTimeout(() => tokenCtrl.abort(), 15000);
    let tokenRes = null;
    try {
      tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: refreshToken,
          grant_type: 'refresh_token'
        }),
        signal: tokenCtrl.signal
      });
    } finally {
      clearTimeout(tokenTimer);
    }

    if (!tokenRes || !tokenRes.ok) {
      const errBody = tokenRes ? await tokenRes.text().catch(() => '') : '';
      let parsedReason = '';
      try {
        const j = JSON.parse(errBody);
        parsedReason = (j.error_description || j.error || '').trim();
      } catch (e) {
        parsedReason = errBody.slice(0, 140);
      }
      console.error('[Gmail Dispatch] OAuth token exchange failed:', tokenRes ? tokenRes.status : 'NET', errBody);
      return {
        ok: false,
        reason: ('Google OAuth HTTP ' + (tokenRes ? tokenRes.status : 'NET') + (parsedReason ? (': ' + parsedReason) : ' — verify GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN match the same OAuth client & have gmail.send scope'))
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

    const sendCtrl = new AbortController();
    const sendTimer = setTimeout(() => sendCtrl.abort(), 20000);
    let sendRes = null;
    try {
      sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': ('Bearer ' + (accessToken)),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(reqBody),
        signal: sendCtrl.signal
      });
    } finally {
      clearTimeout(sendTimer);
    }

    if (sendRes && !sendRes.ok && reqBody.threadId && (sendRes.status === 400 || sendRes.status === 404)) {
      const retryCtrl = new AbortController();
      const retryTimer = setTimeout(() => retryCtrl.abort(), 20000);
      try {
        sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          headers: {
            'Authorization': ('Bearer ' + (accessToken)),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ raw: rawEncoded }),
          signal: retryCtrl.signal
        });
      } finally {
        clearTimeout(retryTimer);
      }
    }

    if (!sendRes || !sendRes.ok) {
      const sendErrText = sendRes ? await sendRes.text().catch(() => '') : '';
      let apiMsg = '';
      try {
        const sj = JSON.parse(sendErrText);
        apiMsg = sj?.error?.message || '';
      } catch (e) {
        apiMsg = sendErrText.slice(0, 140);
      }
      console.error('[Gmail Dispatch] Gmail API send rejected:', sendRes ? sendRes.status : 'NET', sendErrText);
      return {
        ok: false,
        reason: ('Gmail API HTTP ' + (sendRes ? sendRes.status : 'NET') + (apiMsg ? (': ' + apiMsg) : ' — ensure refresh token includes https://www.googleapis.com/auth/gmail.send scope'))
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
// 3C. MULTIMODAL TWO-WAY CLIENT JOY CANNON CONCIERGE & 8S PROSPECT LEAD COALESCER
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
    if (norm === cleanSpeaker) return true;
    if (norm.length <= 11 && cleanSpeaker.length <= 11) {
      return norm.slice(-10) === cleanSpeaker.slice(-10);
    }
    return false;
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
        'Keep it warm, natural, and concise for WhatsApp (under 400 characters, no subject line). If the speaker dictates in French, polish in Canadian French (fr-CA); otherwise polish in English. Output ONLY the final reply text.'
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

/**
 * 8-Second External Prospect Opener Coalescer & 10-Minute Unclaimed Lead Merger (Item #16):
 * When an unrecognized phone (like a new prospect or un-onboarded installer typing
 * "Hey" -> "Titan" -> "It's Kevon" across 3 rapid bubbles) messages Titan OS:
 * 1. Coalesces all burst lines arriving within 8 seconds into ONE prospect acknowledgment
 *    and ONE `TITAN OS | SALES LEAD` broadcast card + ONE `Daily Assignments` row.
 * 2. If the same unrecognized number sends follow-up lines within 10 minutes while their
 *    Sales Lead ticket is still open/unclaimed, appends the note cleanly onto that existing
 *    Airtable `Daily Assignments` row instead of spawning duplicate lead tickets.
 */
async function flushCoalescedExternalProspectLead(cleanSpeaker) {
  const bucket = pendingProspectCoalescer.get(cleanSpeaker);
  if (!bucket) return;
  pendingProspectCoalescer.delete(cleanSpeaker);

  try {
    const mergedText = bucket.lines.filter(Boolean).join(' — ').slice(0, 650) || '[Inbound Prospect Inquiry]';
    const firstPhoto = bucket.photoUrls.find(Boolean) || null;
    const displayClient = bucket.displayClient || ('+' + cleanSpeaker);

    // Check if an unclaimed open Sales Lead already exists for this phone within the last 10 minutes
    const existingOpen = recentUnclaimedProspectLeads.get(cleanSpeaker);
    if (
      existingOpen &&
      existingOpen.assignmentId &&
      !existingOpen.assignmentId.startsWith('tmp_') &&
      (Date.now() - (existingOpen.updatedAtMs || 0) <= PROSPECT_OPEN_LEAD_MERGE_TTL_MS)
    ) {
      const tracker = activeAssignmentBroadcasts.get(existingOpen.assignmentId);
      const isAlreadyClaimed = Boolean(tracker?.claimedByPhone);

      if (!isAlreadyClaimed) {
        existingOpen.summaryLines.push(mergedText);
        existingOpen.updatedAtMs = Date.now();
        try {
          const recs = await fetchAllAirtableRecords(
            airtableSchemaCache.assignmentsTable,
            ('RECORD_ID()=\'' + existingOpen.assignmentId + '\'')
          );
          if (recs.length > 0) {
            const prevNotes = String(recs[0].fields?.['Notes'] || '');
            const appendLine = ('[' + new Date().toISOString() + '] Follow-up from ' + displayClient + ': "' + mergedText + '"' + (firstPhoto ? (' | Photo: ' + firstPhoto) : ''));
            await airtableWriteWithAutoDrop('Daily Assignments', {
              'Notes': prevNotes ? (prevNotes + '\n' + appendLine) : appendLine
            }, existingOpen.assignmentId);
          }
        } catch (mergeErr) {
          console.warn('[Prospect Lead Merge Warning]:', mergeErr.message);
        }

        // Send a lightweight 1-line update to Sales/Executive without creating a second ticket or second auto-ack
        const targetPhones = Array.isArray(tracker?.targetPhones) && tracker.targetPhones.length > 0
          ? tracker.targetPhones
          : (CONFIG.meta?.targetVerifiedPhone ? [CONFIG.meta.targetVerifiedPhone] : []);

        const followMsg =
          '💬 *Prospect Follow-Up (' + displayClient + ')*\n' +
          '📝 _Appended to open Sales Lead:_ "' + mergedText + '"' +
          (firstPhoto ? ('\n📸 ' + firstPhoto) : '');

        for (const p of targetPhones) {
          await sendInternalOpsMessageWindowAware(CONFIG, p, {
            text: followMsg,
            buttons: [
              { id: ('CLAIM_ASSIGN_' + existingOpen.assignmentId), title: 'Claim Lead' },
              { id: ('DONE_ASSIGN_' + existingOpen.assignmentId), title: 'Mark Complete' },
              { id: ('REPLY_CLIENT_' + cleanSpeaker), title: 'Reply to Client' }
            ],
            alertTitle: ('Prospect Follow-Up — ' + displayClient),
            alertDetails: mergedText.slice(0, 260),
            requestedBy: displayClient
          }).catch(() => {});
        }
        return;
      }
    }

    const typedLang = CONFIG.detectTypedMessageLanguageIso(mergedText);
    const ackText = typedLang === 'fr'
      ? '🎾 Merci d\'avoir contacté *Bounce Padel* ! Votre message a été transmis à notre équipe — nous vous répondrons sous peu.'
      : '🎾 Thanks for reaching out to *Bounce Padel*! Your message has been shared with our team—we\'ll be in touch shortly.';

    await whatsapp.sendWhatsAppMessage(CONFIG, bucket.dispatchTarget, ackText);

    const bcast = await broadcastAssignableTicket(CONFIG, {
      assignmentType: 'Sales',
      taskCategory: 'Sales',
      priority: 'High',
      site: null,
      allWorkers: bucket.allWorkers,
      title: 'Inbound WhatsApp Commercial / Referral Inquiry',
      summary: ('Prospect Message' + (bucket.lines.length > 1 ? (' (' + bucket.lines.length + ' messages coalesced)') : '') + ': "' + mergedText.slice(0, 420) + '"'),
      requesterLabel: displayClient,
      clientPhone: cleanSpeaker,
      clientName: bucket.clientName || ('+' + cleanSpeaker),
      photoUrl: firstPhoto
    });

    if (bcast?.assignmentId) {
      recentUnclaimedProspectLeads.set(cleanSpeaker, {
        assignmentId: bcast.assignmentId,
        summaryLines: [mergedText],
        updatedAtMs: Date.now()
      });
    }
  } catch (err) {
    console.error('[Prospect Coalescer Flush Error]:', err.message);
  }
}

async function handleExternalSubscriberReply(message, speakerPhone, dispatchTarget, allSites, allContacts, allWorkers = []) {
  try {
    const { matchedSites, clientName } = resolveExternalSubscriberContext(speakerPhone, allSites, allContacts);
    const cleanSpeaker = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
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
      const isQcClient = matchedSites.some(s => CONFIG.isQuebecSite(s)) || CONFIG.detectTypedMessageLanguageIso(rawMsgText) === 'fr';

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
      let clientReplyText = isQcClient
        ? ('🎾 Merci' + (clientName ? (' ' + clientName) : '') + ' ! Nous avons bien noté votre message pour *' + primarySiteName + '* et l\'avons partagé avec notre équipe.')
        : ('🎾 Thanks' + (clientName ? (' ' + (clientName)) : '') + '! We\'ve logged your note for *' + (primarySiteName) + '* and shared it directly with our team.');

      try {
        const conciergePrompt = (
          'You are the friendly Bounce Padel Client Concierge replying on WhatsApp to a client who just responded to a court update.\n' +
          'Client Name: ' + (clientName || 'Valued Client') + '\n' +
          'Client Region Hint: ' + (isQcClient ? 'Quebec / French-speaking (reply in natural Québécois Canadian French fr-CA unless the client explicitly wrote in English)' : 'English North America (reply in English, or mirror the client if they wrote in French/Spanish)') + '\n' +
          'Message Type: ' + (msgType) + '\n' +
          'Text / Caption: "' + (rawMsgText) + '"\n\n' +
          'Authorized Court Data (ONLY share facts from this JSON—never invent dates or pricing, and never mention internal tools/Airtable):\n' +
          (JSON.stringify(safeCourtProfiles, null, 2)) + '\n\n' +
          'Return STRICTLY JSON:\n' +
          '{\n' +
          '  "extracted_message": "English summary/transcript for internal Bounce Padel engineering ledger (if audio or French/Spanish text, translate cleanly to English here)",\n' +
          '  "is_service_request": boolean (true if the client is requesting court maintenance, sand top-up, turf brushing/grooming, seam work, net tightening, glass/mesh/light attention, or showing/reporting a physical defect on their court),\n' +
          '  "service_scope": "short 3-10 word English summary of the requested maintenance work if is_service_request is true, else null",\n' +
          '  "is_referral_or_sales": boolean (true if the client is referring a friend/club, sharing a contact for a new court, asking to buy/build additional courts, canopies, or requesting a quote/pricing),\n' +
          '  "sales_scope": "short 3-10 word English summary of the referral or new court inquiry if is_referral_or_sales is true, else null",\n' +
          '  "reply_text": "warm, crisp WhatsApp reply under 320 characters in the appropriate client language (use \'maintenance\' / \'entretien\' rather than \'repair\' if discussing service)"\n' +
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

    // Unrecognized external prospect -> transcribe media if present, then route into 8-second sliding coalescer
    let leadSummary = rawMsgText;
    if (inlineMediaPart) {
      try {
        const leadPrompt = 'Briefly transcribe this voice note or describe this photo from a prospective Bounce Padel customer in 1-2 English sentences. Output ONLY plain text.';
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

    const existingBucket = pendingProspectCoalescer.get(cleanSpeaker);
    if (existingBucket) {
      if (existingBucket.timer) clearTimeout(existingBucket.timer);
      if (leadSummary) existingBucket.lines.push(leadSummary);
      if (clientPhotoVaultUrl) existingBucket.photoUrls.push(clientPhotoVaultUrl);
      existingBucket.timer = setTimeout(() => {
        flushCoalescedExternalProspectLead(cleanSpeaker).catch(() => {});
      }, PROSPECT_COALESCE_WINDOW_MS);
      return;
    }

    const bucket = {
      lines: leadSummary ? [leadSummary] : [],
      photoUrls: clientPhotoVaultUrl ? [clientPhotoVaultUrl] : [],
      displayClient,
      clientName,
      dispatchTarget,
      allWorkers,
      timer: null
    };
    bucket.timer = setTimeout(() => {
      flushCoalescedExternalProspectLead(cleanSpeaker).catch(() => {});
    }, PROSPECT_COALESCE_WINDOW_MS);
    pendingProspectCoalescer.set(cleanSpeaker, bucket);
  } catch (err) {
    console.error('[External Subscriber Handler Error]:', err.message);
  }
}
// === END OF CHUNK 8 OF 18 ===
// === START OF CHUNK 9 OF 18 ===
// ====================================================================
// 3D. SCHEDULED ROLE-PILL DIGESTS, 8 AM MAINT RADAR & HEALTH PULSE
// ====================================================================

let lastMonthEndDigestPeriod = '';
let lastMaintenanceRadarDate = '';
let lastFridayNewsletterDate = '';
let maintenanceCronStarted = false;
let fridayCronStarted = false;
let monthEndCronStarted = false;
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

    const digits = normalizePhoneLookupKey(
      w.fields['WhatsApp Number'] ||
      w.fields['Phone E164'] ||
      w.fields['Phone'] ||
      w.fields['Mobile'] ||
      ''
    );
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

    // Strictly match maintenance/service visits — exclude Payroll, Sales, Logistics, Expense Receipts, Shop QA, and Advances
    const upcomingMaint = openAssignments.filter(a => {
      const f = a.fields || {};
      const cat = String(f['Task Category'] || '').trim().toLowerCase();
      const aType = String(f['Assignment Type'] || '').trim().toLowerCase();
      const notes = String(f['Notes'] || '');

      if (
        cat.includes('payroll') ||
        cat.includes('expense') ||
        cat.includes('receipt') ||
        cat.includes('logistics') ||
        cat.includes('sales') ||
        cat.includes('shop qa') ||
        cat.includes('fabrication') ||
        aType.includes('payroll') ||
        aType.includes('sales')
      ) {
        return false;
      }

      if (/\[(?:EXPENSE RECEIPT|RECEIPT PENDING|RECEIPT REIMBURSED|REIMBURSED_IMMEDIATELY|PAYOUT_BATCH_STAGED|PAYROLL PILL|PAYROLL SUBMISSION|ADVANCE_FLOAT|MISSING_KIT_ITEM|FIELD REQUEST|FAB DEFECT|BROKEN_TOOL_SIGNAL|SHOP_EQUIPMENT_MAINTENANCE|ORILLIA PRE-PAINT|JFAB CRATE GATE)/i.test(notes)) {
        return false;
      }

      const d = String(f['Date'] || '').trim();
      const isMaint =
        cat.includes('maint') ||
        aType.includes('maint') ||
        (aType === 'service' && (!cat || cat.includes('maint') || cat.includes('service')));
      return isMaint && (d === todayIso || d === tomorrowIso);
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
      const sIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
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

    if (typeof acquireAtomicCronLock === 'function') {
      const lockAcquired = await acquireAtomicCronLock(config, 'MAINT_RADAR_' + todayIso);
      if (!lockAcquired) return;
    }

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
  if (maintenanceCronStarted) return;
  maintenanceCronStarted = true;
  setInterval(async () => {
    try {
      const torontoNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
      const todayKey = torontoNow.toISOString().split('T')[0];
      if (torontoNow.getHours() === 8 && lastMaintenanceRadarDate !== todayKey) {
        lastMaintenanceRadarDate = todayKey;
        await checkAndDispatchScheduledMaintenanceReminders(CONFIG, null);
      }
    } catch (e) {
      console.warn('[Maintenance Reminder Interval Warning]:', e.message);
    }
  }, 15 * 60 * 1000);
}

async function buildMonthlyRagHealthPulse(config) {
  try {
    const cfg = config || CONFIG;
    const [sites, workers, contacts, openAssignments, alignment] = await Promise.all([
      getCachedSites(false),
      getCachedWorkers(false),
      getCachedContacts(false),
      getCachedOpenAssignments(false),
      typeof verifyWabaPhoneAlignmentDirect === 'function'
        ? verifyWabaPhoneAlignmentDirect(cfg)
        : Promise.resolve({ phoneFoundInWaba: true, configuredWabaId: cfg?.meta?.wabaId || 'configured' })
    ]);

    const activeSitesCount = sites.filter(s => !isArchivedOrLostSite(s)).length;
    const archivedSitesCount = sites.length - activeSitesCount;
    const oracleCount = getActiveOracleURIs().length;
    const wabaOk = alignment.phoneFoundInWaba;
    const qboOk = Boolean(cfg.qbo?.accessToken);
    const gmailSendOk = Boolean(cfg.gmail?.clientId && cfg.gmail?.clientSecret && cfg.gmail?.refreshToken);
    const hostInfo = cfg.runtimeHost || {};
    const whSnap = typeof getWebhookTelemetrySnapshot === 'function'
      ? getWebhookTelemetrySnapshot()
      : { totalWebhooksSinceBoot: 0, lastWebhookReceivedAtIso: null, lastWebhookSummary: 'None since boot' };

    const uptimeTotalMins = Math.max(0, Math.floor((Date.now() - (cfg.bootedAtMs || Date.now())) / 60000));
    const uptimeHours = Math.floor(uptimeTotalMins / 60);
    const uptimeRemMins = uptimeTotalMins % 60;
    const uptimeLabel = uptimeHours > 0 ? (uptimeHours + 'h ' + uptimeRemMins + 'm') : (uptimeRemMins + 'm');

    const cardsList = (cfg.companyCards?.verifiedLast4 || ['9840']).map(c => '*' + c).join(', ');
    const oracleAgeHours = lastOracleSyncAtMs > 0
      ? ((Date.now() - lastOracleSyncAtMs) / (60 * 60 * 1000)).toFixed(1) + 'h ago'
      : 'boot pending';

    const pendingReceiptsCount = (finance && finance.pendingReceiptTriages instanceof Map)
      ? finance.pendingReceiptTriages.size
      : 0;
    const combinedPendingPayroll = pendingPayrollSubmissions.size + pendingReceiptsCount;

    return (
      '🩺 *TITAN OS ' + (cfg.version || 'V6.5.4') + ' | SYSTEM & RAG HEALTH PULSE*\n' +
      '──────────────────────────────\n' +
      ('• *Active Host:* `' + (hostInfo.externalUrl || 'local/unset') + '`\n') +
      ('• *Container / Commit:* `' + (hostInfo.serviceId || 'unset') + '` (`' + (hostInfo.gitCommit || 'HEAD') + '`) | Uptime: *' + uptimeLabel + '*\n') +
      ('• *Webhook Ingress:* *' + whSnap.totalWebhooksSinceBoot + '* hit(s)' + (whSnap.lastWebhookReceivedAtIso ? (' | Last: `' + whSnap.lastWebhookReceivedAtIso + '`') : ' _(0 since boot)_') + '\n') +
      ('• *Airtable Ledger:* 🟢 ' + (activeSitesCount) + ' Active Sites (' + archivedSitesCount + ' Archived) | ' + (workers.length) + ' Workers | ' + (contacts.length) + ' Contacts\n') +
      ('• *Open Queue:* ' + (openAssignments.length) + ' Active Tickets | Staged Kits: ' + (activeInstallKitBatches.size) + ' | Pending Payroll/Receipts: ' + combinedPendingPayroll + ' | Floats: ' + (activeWorkerTravelFloats.size) + '\n') +
      ('• *Schema Auto-Healer:* ' + (schemaDriftEventCount) + ' Drift Events Handled\n') +
      ('• *Oracle Blueprints (Gemini File API):* ' + (oracleCount > 0 ? ('🟢 ' + oracleCount + ' PDFs Active _(Synced ' + oracleAgeHours + ' — 24h TTL)_') : '🟡 0 PDFs Cached') + '\n') +
      ('• *Meta WABA Alignment:* ' + (wabaOk ? ('🟢 Matched (`' + (alignment.owningWabaId || alignment.configuredWabaId) + '`)') : ('🔴 Mismatch (`' + alignment.configuredWabaId + '`)')) + '\n') +
      ('• *QuickBooks & Cards:* ' + (qboOk ? '🟢 Token Hydrated (Sequential Numeric Invoices)' : '🟡 Pending Refresh') + ' | Verified BPC Visa: `' + cardsList + '`\n') +
      ('• *Transport & Auto-Drop:* 🟢 ' + Math.round((cfg.mediaDebounceMs || 12000) / 1000) + 's Media Coalescer | Queued Cold Cards: ' + (pendingColdTextReports.size) + '\n') +
      ('• *Lead & Email Mode:* 🟢 Screenshot -> Sales Fan-Out Active (Gmail Auto-Poller Off' + (gmailSendOk ? ', Outbound OAuth Ready' : '') + ')\n') +
      '──────────────────────────────'
    ).slice(0, 4000);
  } catch (err) {
    return ('⚠️ Failed to build Health Pulse: ' + (err.message));
  }
}

function startFridayNewsletterCron() {
  if (fridayCronStarted) return;
  fridayCronStarted = true;

  // Deterministic Toronto Friday 4:00 PM check (eliminates setTimeout sub-second early-fire 4:00 + 4:01 PM double blast)
  setInterval(async () => {
    try {
      const torontoNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
      const yyyy = torontoNow.getFullYear();
      const mm = String(torontoNow.getMonth() + 1).padStart(2, '0');
      const dd = String(torontoNow.getDate()).padStart(2, '0');
      const todayKey = yyyy + '-' + mm + '-' + dd;

      if (torontoNow.getDay() === 5 && torontoNow.getHours() === 16 && lastFridayNewsletterDate !== todayKey) {
        lastFridayNewsletterDate = todayKey;
        const friKey = 'FRIDAY_BRIEF_' + todayKey;
        const canRun = typeof acquireAtomicCronLock === 'function'
          ? await acquireAtomicCronLock(CONFIG, friKey)
          : true;
        if (!canRun) return;

        await dispatchExecutiveNewsletter();
        if (finance && typeof finance.dispatchBookkeepingWeeklyDigest === 'function') {
          await finance.dispatchBookkeepingWeeklyDigest(CONFIG, (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m));
        }
      }
    } catch (cronErr) {
      console.error('[Friday Digest Cron Error]:', cronErr.message);
    }
  }, 60 * 1000);
}

function startMonthEndBookkeepingInventoryCron() {
  if (monthEndCronStarted) return;
  monthEndCronStarted = true;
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
        const canRun = typeof acquireAtomicCronLock === 'function'
          ? await acquireAtomicCronLock(CONFIG, 'MONTH_END_INV_' + periodKey)
          : true;
        if (!canRun) return;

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
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const url = ('' + (CONFIG.supabase.url) + '/rest/v1/' + (CONFIG.supabase.tableDarkMatter) + '?site_name=neq.__CRON_LOCK__&created_at=gte.' + (sevenDaysAgo) + '&order=created_at.desc&limit=50');

      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.supabase.serviceRoleKey,
          'Authorization': ('Bearer ' + (CONFIG.supabase.serviceRoleKey))
        },
        signal: controller.signal
      });
      clearTimeout(timer);

      if (res.ok) {
        const rawVault = await res.json();
        if (rawVault && rawVault.length > 0) {
          const chatterContext = rawVault.map(v => ('[' + (v.site_name || 'Fleet') + '] ' + (v.distilled_context || v.raw_text))).join('\n');
          const radarPrompt = (
            'You are the Operations Director for Bounce Padel.\n' +
            'Review the following unstructured field & team pulse notes collected over the past 7 days:\n"""\n' +
            (chatterContext) + '\n"""\n' +
            'Synthesize into a neutral, bulleted FIELD INTELLIGENCE SIGNAL for leadership:\n' +
            '1. Material / Hardware observations (highlight any [MISSING_KIT_ITEM] shortages or [BROKEN_TOOL_SIGNAL] tool failures)\n' +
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
      clearTimeout(timer);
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

  const pendingPayrollWarning = pendingPayrollSubmissions.size > 0
    ? ('\n⏳ *Untapped Staged Payroll Items:* ' + pendingPayrollSubmissions.size + ' _(send `/pending` to review)_')
    : '';

  const msg = (
    '📊 *TITAN OS | WEEKLY EXECUTIVE BRIEFING*\n' +
    '━━━━━━━━━━━━━━━━━━━━\n' +
    '*FLEET CAPACITY*\n' +
    ('🏗️ Active Installs Underway: ' + (activeBuilds) + '\n') +
    ('🎾 Maintained VIP Assets: ' + (nominalMaintenance) + '\n') +
    ('🛠️ Open Fleet Work Orders: ' + (openTickets) + (returnablesLine) + (pendingPayrollWarning) + '\n') +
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
    const cleanRecip = normalizePhoneLookupKey(phone);
    if (!cleanRecip) continue;
    const isWarm = await isRecipient24hWindowOpenProactive(CONFIG, cleanRecip);

    if (!isWarm) {
      queueColdTextReportForAutoDrop(cleanRecip, 'Friday Executive Briefing', msg);
      if (fabReport) {
        queueColdTextReportForAutoDrop(cleanRecip, 'Friday Fabrication & Backlog Digest', fabReport);
      }
      await sendInternalOpsMessageWindowAware(CONFIG, cleanRecip, {
        text: msg,
        alertTitle: 'Friday Executive & Fabrication Briefing',
        alertDetails: ('Active Installs: ' + activeBuilds + ' · Open Orders: ' + openTickets + ' — Reply to open full reports.'),
        requestedBy: 'Titan OS Weekly Scheduler'
      }).catch(() => {});
      continue;
    }

    await whatsapp.sendWhatsAppMessage(CONFIG, cleanRecip, msg, 1, false).catch(() => {});
    if (fabReport) {
      await whatsapp.sendWhatsAppMessage(CONFIG, cleanRecip, fabReport, 1, false).catch(() => {});
    }
  }
}

CONFIG.resolveActivePhonesByRolePill = resolveActivePhonesByRolePill;
CONFIG.checkAndDispatchScheduledMaintenanceReminders = checkAndDispatchScheduledMaintenanceReminders;
CONFIG.buildMonthlyRagHealthPulse = buildMonthlyRagHealthPulse;
CONFIG.dispatchExecutiveNewsletter = dispatchExecutiveNewsletter;
// === END OF CHUNK 9 OF 18 ===
// === START OF CHUNK 10 OF 18 ===
// ====================================================================
// 4A-KIT. INSTALL KIT BOM CHECKLIST, KIT-01 BULK CUSTODY, 19/19 GUARD & HQ BREADCRUMB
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

function normalizeKitSessionPhone(rawPhone) {
  if (typeof normalizePhoneLookupKey === 'function') {
    return normalizePhoneLookupKey(rawPhone);
  }
  const d = String(rawPhone || '').replace(/\D/g, '');
  return d.length === 10 ? ('1' + d) : d;
}

/**
 * Deterministic check for explicit shortage words across English, Spanish, French, Swahili, Hindi, and Punjabi.
 * Strips negated-shortage phrases ("not missing anything", "no items missing", "nothing left out",
 * "without any shortages") FIRST so affirmative sign-offs never trigger false `[MISSING_KIT_ITEM]` alerts.
 */
function textHasExplicitShortageLanguage(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return false;

  const strippedSafeNegations = s
    .replace(/\b(?:nothing|none|zero|0|no\s+(?:kit\s+)?(?:items?|parts?|pieces?|hardware|bolts?|things?)|not\s+a\s+(?:single\s+)?(?:thing|item|part|piece))\s+(?:is\s+|are\s+|was\s+|were\s+)?(?:missing|short|left\s+out|forgotten)\b/gi, ' ')
    .replace(/\b(?:not|aren'?t|isn'?t|ain'?t|never)\s+(?:missing|short(?:\s+on)?)\s+(?:anything|any\s+(?:items?|parts?|pieces?|hardware)|a\s+thing)\b/gi, ' ')
    .replace(/\b(?:don'?t|do\s+not|doesn'?t)\s+have\s+any\s+(?:missing|shortages?)\b/gi, ' ')
    .replace(/\bwithout\s+(?:any\s+)?(?:missing|shortages?|issues?)\b/gi, ' ')
    .replace(/\b(?:no|zero|0)\s+(?:missing|shortages?)\b/gi, ' ')
    .replace(/\b(?:sin\s+faltantes|nada\s+falta|no\s+falta\s+nada|rien\s+ne\s+manque|aucun\s+manquant|hakuna\s+kinachokosekana|kuch\s+kam\s+nahi|kujh\s+nahi\s+ghatt)\b/gi, ' ');

  return /\b(?:missing|short\s+on|shortage|except(?:\s+for)?|minus|without|forgot|forgotten|left\s+out|didn'?t\s+(?:pack|send|include|have)|don'?t\s+have|out\s+of|need\s+more|no\s+shims|falta|faltan|faltante|manque|manquent|manquant|inakosekana|kosekana|kam\s+hai|nahi\s+hai|ghatt\s+hai)\b/i.test(strippedSafeNegations);
}

/**
 * Item-Level Shortage Grounding Filter:
 * Prevents mass-dump hallucinations (such as logging all 19/19 BOM SKUs missing on `Courtside 1`
 * when the speaker never named those 19 SKUs as missing). Any BOM SKU flagged as missing MUST share
 * at least one concrete hardware token (or field synonym) with the spoken/typed transcript unless
 * the speaker explicitly reported that the entire kit/crate itself is missing.
 */
function filterExplicitlyMentionedShortages(candidateItems = [], utteranceText = '', checklistTotal = 19) {
  const list = (Array.isArray(candidateItems) ? candidateItems : [])
    .map(x => String(x || '').trim())
    .filter(Boolean);
  if (list.length === 0) return [];

  const uLower = String(utteranceText || '').toLowerCase();
  if (!uLower) return [];

  const saysWholeKitMissing = /\b(?:entire|whole|full|complete)\s+(?:install(?:ation)?\s+)?(?:kit|crate|box)\s+(?:is\s+)?(?:missing|not\s+here|didn'?t\s+arrive|never\s+arrived)\b/i.test(uLower);
  if (saysWholeKitMissing) return list;

  const stopTokens = new Set([
    'inv', 'fast', 'cons', 'fab', 'stl', 'qty', 'qyt', 'for', 'and', 'the', 'with', 'base', 'big',
    'small', 'large', 'clear', 'black', 'blue', 'green', 'padel', 'court', 'upper', 'lower', 'mm'
  ]);

  const synonymGroups = [
    { rx: /\b(?:glue|adhesive|mapei|urethane|pu)\b/i, matchSku: /glue|mapei|adhesive/i },
    { rx: /\b(?:silicone|caulk|sealant)\b/i, matchSku: /silicone|sealant/i },
    { rx: /\b(?:neoprene|foam|tape)\b/i, matchSku: /neoprene|foam|tape/i },
    { rx: /\b(?:gaskets?|plastics?\s+gaskets?)\b/i, matchSku: /gasket/i },
    { rx: /\b(?:washers?|rubber\s+washers?|flat\s+washers?)\b/i, matchSku: /washer/i },
    { rx: /\b(?:nuts?|lock\s*nuts?|nylon|hex)\b/i, matchSku: /\bnuts?\b|nylon|hex/i },
    { rx: /\b(?:caps?|plugs?|covers?|edge\s+caps?)\b/i, matchSku: /\bcaps?\b/i },
    { rx: /\b(?:bolts?|screws?|fasteners?|anchors?|concrete\s+screws?)\b/i, matchSku: /bolt|screw|fastener|anchor/i },
    { rx: /\b(?:cushions?|pads?|padding)\b/i, matchSku: /cushion|padding/i },
    { rx: /\b(?:wires?|electrical|cables?)\b/i, matchSku: /wire|electrical/i },
    { rx: /\b(?:shims?|spacers?)\b/i, matchSku: /shim/i }
  ];

  const grounded = list.filter(sku => {
    const skuLower = sku.toLowerCase();
    if (uLower.includes(skuLower)) return true;

    for (const grp of synonymGroups) {
      if (grp.matchSku.test(skuLower) && grp.rx.test(uLower)) {
        return true;
      }
    }

    const skuTokens = skuLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(t => t.length >= 4 && !stopTokens.has(t) && !/^\d+$/.test(t));

    return skuTokens.some(tok => uLower.includes(tok));
  });

  // If Gemini dumped >=65% of the entire BOM as missing without grounding, return only grounded items (0 if none named)
  if (list.length >= Math.max(7, Math.floor(checklistTotal * 0.65))) {
    return grounded;
  }

  // For smaller lists, keep grounded BOM items PLUS short custom/unlisted callouts (e.g. "plastic shims") that aren't full SKU titles
  return list.filter(item => {
    const looksLikeCatalogSku = /^(?:FAST|INV|CONS|FAB)\b/i.test(item);
    return looksLikeCatalogSku ? grounded.includes(item) : true;
  });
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

/**
 * Sends a concise 2-line Executive / iNOC HQ breadcrumb whenever a shop or field worker
 * stages, binds, or signs off on an Install Kit (unless Executive HQ is the caller themselves).
 */
async function notifyExecutiveKitLifecycleBreadcrumb(config, callerPhone, dispatchTarget, titleLine, detailLine) {
  const cfg = config || CONFIG;
  try {
    const execPhone = String(cfg?.meta?.targetVerifiedPhone || '').replace(/\D/g, '');
    const cleanCaller = String(callerPhone || '').replace(/\D/g, '');
    const cleanTarget = String(dispatchTarget || '').replace(/\D/g, '');
    if (!execPhone || execPhone === cleanCaller || execPhone === cleanTarget) return;

    const msg = ('🧰 *' + titleLine + '*\n' + detailLine).slice(0, 900);
    if (typeof sendInternalOpsMessageWindowAware === 'function') {
      await sendInternalOpsMessageWindowAware(cfg, execPhone, {
        text: msg,
        alertTitle: titleLine,
        alertDetails: detailLine,
        requestedBy: 'Titan OS Kit Custody'
      });
    } else {
      await whatsapp.sendWhatsAppMessage(cfg, execPhone, msg);
    }
  } catch (err) {
    console.warn('[Kit HQ Breadcrumb Warning]:', err.message);
  }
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
    console.log('[Install Kit Custody] ' + (callerIdentity?.name || speakerPhone) + ' requested active kit list (' + activeInstallKitBatches.size + ' staged).');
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
    const kitItems = await fetchInstallKitBomItems(cfg, true);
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

    pendingInstallKitSignoffs.set(normalizeKitSessionPhone(speakerPhone), {
      kitCode,
      siteId: null,
      siteName: ('Unbound Bulk Batch ' + kitCode),
      items: kitItems.map(i => i.name),
      createdAtMs: Date.now()
    });

    console.log('[Install Kit Custody] Staged unbound bulk batch ' + kitCode + ' (' + kitItems.length + ' BOM items) by ' + packer + '.');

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

    await notifyExecutiveKitLifecycleBreadcrumb(
      cfg,
      speakerPhone,
      dispatchTarget,
      ('INSTALL KIT STAGED — ' + kitCode),
      (packer + ' opened unbound hardware batch `' + kitCode + '` (' + kitItems.length + ' BOM SKUs — awaiting sign-off).')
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

    const targetSite = findMatchingSite(allSites, strippedHint || rawText, boundSite, lookupMaps, {
      speakerPhone,
      strictExplicitOnly: Boolean(strippedHint)
    });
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

    console.log('[Install Kit Custody] Bound ' + kitCode + ' -> "' + siteName + '" by ' + (callerIdentity?.name || speakerPhone) + ' (signedOff=' + existingBatch.signedOff + ').');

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

    await notifyExecutiveKitLifecycleBreadcrumb(
      cfg,
      speakerPhone,
      dispatchTarget,
      ('KIT CUSTODY BOUND — ' + kitCode + ' -> ' + siteName),
      ((callerIdentity?.name || 'Logistics') + ' assigned `' + kitCode + '` to *' + siteName + '* (' + (existingBatch.signedOff ? 'Signed Off' : 'Pending Sign-Off') + ').')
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
    /\b(?:sign(?:ing|ed)?|check(?:ing|ed)?)\s+off\s+(?:on\s+)?(?:the\s+|an?\s+)?(?:install(?:ation)?\s+kit|hardware\s+kit|kit\b|kit[-\s]?\d+)/i.test(s) ||
    /\b(?:install(?:ation)?\s+kit|hardware\s+kit|kit[-\s]?\d+)\s+(?:for\s+[a-z0-9\s'-]+?\s+)?(?:is\s+)?(?:signed\s+off|checked\s+off|packed\s+and\s+ready|complete(?:\s+and\s+ready)?|all\s+packed|all\s+here|good\s+to\s+go|100%\s*(?:packed|ready|complete))/i.test(s) ||
    /\b(?:all\s+(?:items|pieces|parts|hardware)\s+(?:in|for)\s+(?:the\s+)?(?:install(?:ation)?\s+kit|kit[-\s]?\d+)\s+are\s+(?:here|packed|checked|ready))/i.test(s)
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
      ? findMatchingSite(allSites, queryArg, boundSite, lookupMaps, { speakerPhone, strictExplicitOnly: true })
      : (existingBatch?.boundSiteId ? allSites.find(s => s.id === existingBatch.boundSiteId) : boundSite);

    const kitCode = explicitKitCode || (!targetSite ? allocateNextInstallKitCode() : null);
    // Always force-refresh inventory cache on explicit `/installkit` command so recent Airtable `Install Kit BOM = Yes` edits show up immediately
    const kitItems = await fetchInstallKitBomItems(config, true);

    if (kitCode && !activeInstallKitBatches.has(kitCode)) {
      activeInstallKitBatches.set(kitCode, {
        kitCode,
        packedBy: callerIdentity?.name || 'Shop Lead',
        boundSiteId: targetSite?.id || null,
        boundSiteName: targetSite ? getSiteDisplayName(targetSite) : null,
        signedOff: false,
        confirmedCount: 0,
        totalCount: kitItems.length,
        missingItems: [],
        createdAtMs: Date.now()
      });
    }

    const siteName = targetSite
      ? getSiteDisplayName(targetSite)
      : (kitCode ? ('Unbound Bulk Batch ' + kitCode) : 'Unbound / General Kit');

    console.log('[Install Kit Checklist] ' + (callerIdentity?.name || speakerPhone) + ' pulled /installkit for "' + siteName + '" (' + kitItems.length + ' BOM items' + (kitCode ? (', batch=' + kitCode) : '') + ').');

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

    pendingInstallKitSignoffs.set(normalizeKitSessionPhone(speakerPhone), {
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

    console.log('[Install Kit Shortage] ' + speaker + ' @ "' + siteName + '"' + kitTag + ' flagged missing: ' + joinedItems);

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
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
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
          }),
          signal: controller.signal
        });
      } catch (err) {
        console.warn('[MISSING_KIT_ITEM Dark Matter Warning]:', err.message);
      } finally {
        clearTimeout(timer);
      }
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
    const cleanKitPhone = normalizeKitSessionPhone(speakerPhone);
    const pending = pendingInstallKitSignoffs.get(cleanKitPhone) || pendingInstallKitSignoffs.get(speakerPhone);
    const hasFreshPending = Boolean(pending && (Date.now() - pending.createdAtMs <= INSTALL_KIT_SIGNOFF_TTL_MS));
    if (pending && !hasFreshPending) {
      pendingInstallKitSignoffs.delete(cleanKitPhone);
      pendingInstallKitSignoffs.delete(speakerPhone);
    }

    const checklistItems = hasFreshPending && Array.isArray(pending.items) && pending.items.length > 0
      ? pending.items
      : (await fetchInstallKitBomItems(config, false)).map(i => i.name);

    let fullSignoffPhrase = /\b(?:sign(?:ing|ed)?\s+off\s+(?:on\s+)?(?:the\s+|an?\s+)?(?:install(?:ation)?\s*kit|hardware\s*kit|kit\b|kit[-\s]?\d+)|all\s+(?:of\s+the\s+)?(?:kit\s+)?(?:pieces|items|things|parts)|everything\s+(?:in\s+(?:the\s+|an\s+)?(?:install(?:ation)?\s*)?kit|is\s+(?:here|packed|ready))|complete\s+kit|kit\s+is\s+(?:ready|complete|all\s+here|packed)|we\s+have\s+all|100%\s*(?:packed|ready|complete)|todo\s+(?:completo|listo)|tout\s+est\s+(?:complet|prêt)|kila\s+kitu\s+kiko\s+tayari)\b/i.test(transcriptHint);
    let confirmedItems = [];
    let missingItems = [];
    let spokenSummary = String(transcriptHint || '').trim();
    let detectedLangIso = null;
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
        'Checklist items (' + checklistItems.length + ' total):\n' + JSON.stringify(checklistItems) + '\n' +
        'Registered Courts:\n' + JSON.stringify(registeredSiteNames) + '\n\n' +
        'Rules (Additive Ingestion & 19/19 False-Shortage Prevention):\n' +
        '1. Transcribe what the speaker says into English in `spoken_transcript`, and set `detected_language_iso` strictly from the actual audio/text to one of ["en", "es", "fr", "sw", "hi", "pa"].\n' +
        '2. If the speaker is NOT talking about an installation kit / hardware box / checklist sign-off at all, set `is_kit_signoff = false`.\n' +
        '3. If they mention a court name (e.g., "signing off on installation kit for Courtside 1") or kit batch code (e.g., "KIT-01"), extract `referenced_site_name` (matching Registered Courts when applicable) and `kit_code`.\n' +
        '4. CRITICAL 19/19 RULE: Do NOT put unmentioned checklist items into `missing_items`! If the speaker says they are signing off, or that the kit is packed/complete/ready, WITHOUT explicitly calling out a specific missing/short item, you MUST set `all_confirmed = true`, `missing_items = []`, and list all ' + checklistItems.length + ' checklist items in `confirmed_items`.\n' +
        '5. Populate `missing_items` ONLY with items the speaker EXPLICITLY states are missing, short, absent, or forgotten.\n' +
        'Return STRICTLY JSON:\n' +
        '{\n' +
        '  "is_kit_signoff": true,\n' +
        '  "detected_language_iso": "en",\n' +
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
        if (parsed.detected_language_iso) {
          detectedLangIso = CONFIG.normalizeWorkerLanguageIso(parsed.detected_language_iso, 'en');
          recordCallerSpokenLanguage(speakerPhone, detectedLangIso);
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

    // Hard Deterministic 19/19 False-Shortage & Grounding Clamp (Item #11):
    const combinedTranscriptCheck = (spokenSummary + ' ' + String(transcriptHint || '')).trim();
    if (!textHasExplicitShortageLanguage(combinedTranscriptCheck)) {
      if (missingItems.length > 0) {
        console.log('[19/19 False-Shortage Guard] Cleared ' + missingItems.length + ' unmentioned item(s) on affirmative sign-off (zero explicit shortage words in transcript).');
      }
      missingItems = [];
      fullSignoffPhrase = true;
      confirmedItems = [...checklistItems];
    } else if (missingItems.length > 0) {
      const preFilterLen = missingItems.length;
      missingItems = filterExplicitlyMentionedShortages(missingItems, combinedTranscriptCheck, checklistItems.length);
      if (missingItems.length === 0 && preFilterLen > 0) {
        console.log('[19/19 Grounding Guard] Rejected ' + preFilterLen + ' ungrounded BOM shortage(s) not named in transcript.');
        fullSignoffPhrase = true;
        confirmedItems = [...checklistItems];
      } else if (confirmedItems.length === 0 && checklistItems.length > missingItems.length) {
        const missingLower = new Set(missingItems.map(m => m.toLowerCase()));
        confirmedItems = checklistItems.filter(it => !missingLower.has(it.toLowerCase()));
      }
    }

    if (!extractedKitCode && spokenSummary) {
      extractedKitCode = extractKitBatchCodeFromText(spokenSummary);
    }

    const activeBatchObj = extractedKitCode ? activeInstallKitBatches.get(extractedKitCode) : null;

    let resolvedSite = null;
    if (extractedSiteHint) {
      resolvedSite = findMatchingSite(allSites, extractedSiteHint, null, lookupMaps, {
        speakerPhone,
        strictExplicitOnly: true
      });
    }
    if (!resolvedSite && spokenSummary) {
      resolvedSite = findMatchingSite(allSites, spokenSummary, null, lookupMaps, {
        speakerPhone,
        strictExplicitOnly: true
      });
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

    const signerName = callerIdentity?.name || 'Kit Lead';
    console.log(
      '[Install Kit Sign-Off] ' + signerName + ' signed off ' +
      (extractedKitCode || 'KIT') + ' @ "' + siteName + '" | Confirmed ' +
      confirmedItems.length + '/' + checklistItems.length +
      (missingItems.length > 0 ? (' | Shortages: ' + missingItems.join(', ')) : ' | 100% Complete')
    );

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

    pendingInstallKitSignoffs.delete(cleanKitPhone);
    pendingInstallKitSignoffs.delete(speakerPhone);

    const statusLabel = missingItems.length > 0
      ? '🟡 *SIGNED OFF WITH SHORTAGES (ESCALATED TO SUPERVISOR & LOGISTICS)*'
      : '🟢 *INSTALL KIT SIGNED OFF & READY*';

    const kitBadge = extractedKitCode ? (' [' + extractedKitCode + ']') : '';
    const stampNote =
      '[INSTALL KIT SIGN-OFF]' + kitBadge + ' ' + signerName + ' @ ' + siteName +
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
      '👤 *Signed Off By:* ' + signerName,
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

    let workerCard = lines.join('\n').slice(0, 4000);
    const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, detectedLangIso);
    if (replyLang !== 'en') {
      workerCard = await translateTextToTargetLanguage(workerCard, replyLang);
    }

    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, workerCard);

    // 2-line Executive HQ sign-off ping (Item #5) when complete (shortages already escalate via recordMissingKitItemSignal)
    if (missingItems.length === 0) {
      await notifyExecutiveKitLifecycleBreadcrumb(
        config,
        speakerPhone,
        dispatchTarget,
        ('INSTALL KIT SIGNED OFF' + (extractedKitCode ? (' — ' + extractedKitCode) : '') + ' (' + confirmedItems.length + '/' + checklistItems.length + ')'),
        (signerName + ' confirmed 100% kit readiness for *' + siteName + '*' + (spokenSummary ? (' ("' + spokenSummary.slice(0, 130) + '")') : '.'))
      );
    }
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
        'Rules (Additive Ingestion & 19/19 False-Shortage Guard):\n' +
        '1. Credit every item or group the installer confirms is present ("got all bolts, glue, gaskets" -> list those under confirmed_items; if they say everything in the kit is present, list all Official Install Kit BOM items).\n' +
        '2. NEVER mark an item missing just because the installer did not mention it! Only populate `missing_bom_items` or `missing_unlisted_items` with items the installer EXPLICITLY states are missing, short, or absent.\n' +
        '3. Put any explicitly missing/short items that match Official Install Kit BOM items into `missing_bom_items`, and any unlisted ones (like "shims") into `missing_unlisted_items`.\n' +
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

    // Apply 19/19 deterministic shortage + item-grounding clamp
    if (!textHasExplicitShortageLanguage(rawText)) {
      missingListedItems = [];
      missingUnlistedItems = [];
      if (confirmedItems.length === 0 && kitBomCatalog.length > 0) {
        confirmedItems = [...kitBomCatalog];
      }
    } else {
      missingListedItems = filterExplicitlyMentionedShortages(missingListedItems, rawText, kitBomCatalog.length);
      missingUnlistedItems = filterExplicitlyMentionedShortages(missingUnlistedItems, rawText, kitBomCatalog.length);
      if (confirmedItems.length === 0 && missingListedItems.length === 0 && missingUnlistedItems.length === 0) {
        const mMatch = String(rawText || '').match(/\b(?:missing|short\s+on|except(?:\s+for)?)\s+([a-z0-9\s,&/-]{2,60})/i);
        if (mMatch && mMatch[1]) {
          missingUnlistedItems.push(mMatch[1].trim());
        } else if (kitBomCatalog.length > 0) {
          confirmedItems = [...kitBomCatalog];
        }
      } else if (confirmedItems.length === 0 && kitBomCatalog.length > missingListedItems.length) {
        const missSet = new Set(missingListedItems.map(m => m.toLowerCase()));
        confirmedItems = kitBomCatalog.filter(it => !missSet.has(it.toLowerCase()));
      }
    }

    const allMissing = [...new Set([...missingListedItems, ...missingUnlistedItems])];
    console.log(
      '[Install Kit BOM Check] ' + (callerIdentity?.name || speakerPhone) + ' @ "' + siteName + '" | Credited=' +
      confirmedItems.length + ' | Missing=' + (allMissing.join(', ') || '0')
    );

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
        (confirmedItems.length > 0 ? (' | Confirmed: ' + confirmedItems.length + ' item(s)') : ' | Kit checked') +
        (allMissing.length > 0 ? (' | [MISSING_KIT_ITEM]: ' + allMissing.join(', ')) : ' | Complete');
      await airtableWriteWithAutoDrop('Sites', {
        'Last Note': prevNote ? (kitStamp + '\n' + prevNote.slice(0, 750)) : kitStamp
      }, targetSite.id).catch(() => {});
    }

    const confirmedBlock = confirmedItems.length > 0
      ? ('✅ *Credited On Site (' + confirmedItems.length + '):* ' + confirmedItems.slice(0, 12).join(', ') + (confirmedItems.length > 12 ? (' _...+' + (confirmedItems.length - 12) + ' more_') : '') + '\n')
      : '✅ *Install Kit Note Logged* _(Turf & Lights tracked separately)_\n';

    const missingBlock = allMissing.length > 0
      ? ('📦 *Shortage Escalated (`[MISSING_KIT_ITEM]`):* ' + allMissing.join(', ') + '\n_Broadcast to Supervisor & Logistics pills and logged to Field Intelligence._')
      : '🟢 *Zero Missing Kit Hardware Flagged*';

    const detectedTypedLang = CONFIG.detectTypedMessageLanguageIso(rawText);
    const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, detectedTypedLang);
    let replyCard =
      '🧰 *TITAN OS | INSTALL KIT BOM CHECK*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Target:* ' + siteName + '\n') +
      confirmedBlock +
      missingBlock;

    if (replyLang !== 'en') {
      replyCard = await translateTextToTargetLanguage(replyCard, replyLang);
    }

    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, replyCard);

    if (allMissing.length === 0) {
      await notifyExecutiveKitLifecycleBreadcrumb(
        config,
        speakerPhone,
        dispatchTarget,
        ('INSTALL KIT VERIFIED — ' + siteName),
        ((callerIdentity?.name || 'Field Crew') + ' verified hardware kit on site (' + confirmedItems.length + ' items credited, 0 shortages).')
      );
    }

    return { handled: true, confirmedItems, missingItems: allMissing };
  } catch (err) {
    console.error('[Install Kit BOM Check Error]:', err.message);
    return { handled: false };
  }
}

CONFIG.textHasExplicitShortageLanguage = textHasExplicitShortageLanguage;
CONFIG.filterExplicitlyMentionedShortages = filterExplicitlyMentionedShortages;
CONFIG.detectBulkKitCustodyOrBindIntent = detectBulkKitCustodyOrBindIntent;
CONFIG.handleBulkKitCustodyFlow = handleBulkKitCustodyFlow;
CONFIG.detectColdInstallKitSignoffIntent = detectColdInstallKitSignoffIntent;
CONFIG.handleInstallKitCommand = handleInstallKitCommand;
CONFIG.handleInstallKitVoiceOrVideoSignoff = handleInstallKitVoiceOrVideoSignoff;
CONFIG.handleAdditiveInstallKitBomCheck = handleAdditiveInstallKitBomCheck;
CONFIG.recordMissingKitItemSignal = recordMissingKitItemSignal;
// === END OF CHUNK 10 OF 18 ===
// === START OF CHUNK 11 OF 18 ===
// ====================================================================
// 4A-PRE. PEER-LOCKED TEAM DISPATCH (3-BUTTON + VOICE HANDOFF), FUZZY WORKER RESOLVER & JFAB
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

/**
 * Resolves a worker record from `Workers` by exact name, >=3-char prefix (`alex` -> `Alexia`,
 * `ranj` -> `Ranjit`, `edis` -> `Edison`), phonetic match (`ranjeet` -> `Ranjit`), or
 * Levenshtein distance <= 2 (`alecia` -> `Alexia`, `ranji` -> `Ranjit`).
 * Shared across ticket handoffs and `@worker` direct relays so typos never fall through into Sites.
 */
function findMatchingWorkerByFuzzyName(allWorkers = [], rawNameHint = '') {
  const cleanHint = String(rawNameHint || '')
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!cleanHint || cleanHint.length < 2 || !Array.isArray(allWorkers) || allWorkers.length === 0) {
    return null;
  }

  const hintFirst = cleanHint.split(/\s+/)[0];
  const hintPhon = normalizePhoneticToken(hintFirst);

  let bestWorker = null;
  let bestScore = 0;

  for (const w of allWorkers) {
    if (!w?.fields || w.fields['Active'] === false) continue;
    const full = String(w.fields['Full Name'] || w.fields['Worker Name'] || w.fields['Name'] || '').trim();
    if (!full) continue;

    const fullLower = full.toLowerCase();
    const parts = fullLower.split(/\s+/).filter(Boolean);
    const first = parts[0] || '';
    const last = parts.length > 1 ? parts[parts.length - 1] : '';
    let score = 0;

    if (fullLower === cleanHint) {
      score = 150;
    } else if (first === cleanHint || first === hintFirst) {
      score = 135;
    } else if (last && (last === cleanHint || last === hintFirst)) {
      score = 120;
    } else if (cleanHint.length >= 3 && first.startsWith(cleanHint)) {
      // Prefix match e.g. "alex" -> "alexia", "ranj" -> "ranjit", "mor" -> "morris"
      score = 105 + Math.min(10, cleanHint.length);
    } else if (hintFirst.length >= 3 && first.startsWith(hintFirst)) {
      score = 100;
    } else if (hintPhon.length >= 3 && normalizePhoneticToken(first) === hintPhon) {
      score = 98;
    } else if (hintFirst.length >= 4) {
      const distFirst = levenshteinDistance(hintFirst, first);
      if (distFirst === 1) {
        score = 92;
      } else if (distFirst === 2 && first.length >= 5 && hintFirst.length >= 5) {
        // Handles 1-letter swap or 2-char drift like "alecia" -> "alexia" or "ranjeet" -> "ranjit"
        score = 84;
      } else if (last && last.length >= 5 && levenshteinDistance(hintFirst, last) <= 1) {
        score = 80;
      }
    } else if (cleanHint.length === 2 && first.startsWith(cleanHint)) {
      score = 72;
    }

    if (score > bestScore) {
      bestScore = score;
      bestWorker = w;
    }
  }

  return bestScore >= 72 ? bestWorker : null;
}

CONFIG.findMatchingWorkerByFuzzyName = findMatchingWorkerByFuzzyName;

/**
 * Detects whether a conversational message is merely explaining a receipt / return slip / store invoice
 * rather than requesting a physical logistics delivery truck from the warehouse.
 * Prevents Danish's "This one for a return slip for one bag of cement and a shovel" and
 * Alexia's "Is it by the receipt from Canadian Tire" from firing FIELD & SHOP DISPATCH tickets!
 */
function isReceiptOrReturnSlipClarificationNotDispatch(rawText = '', speakerPhone = '') {
  const s = String(rawText || '').trim();
  if (!s) return false;

  const explicitReceiptWords = /\b(?:return\s+slip|refund\s+slip|this\s+(?:receipt|invoice|slip|bill)|for\s+(?:a|the)\s+return\s+slip|receipt\s+from\s+(?:home\s*depot|canadian\s*tire|rona|lowe'?s|costco|petro|walmart)|pay\s+(?:only\s+)?this\s+invoice|no\s+pay\s+w(?:ith|h)?\s+card|bought\s+(?:at|from)\s+(?:home\s*depot|canadian\s*tire|rona))\b/i.test(s);
  if (explicitReceiptWords) return true;

  const freshMedia = speakerPhone ? getFreshMediaContextForPhone(speakerPhone, POST_MEDIA_CONTEXT_TTL_MS) : null;
  if (freshMedia && freshMedia.kind === 'receipt') {
    const asksForActualDelivery = /\b(?:need\s+(?:delivered|someone\s+to\s+bring|a\s+run|more)|send\s+(?:out|over|us|more)|can\s+(?:someone|rob|ranjit|warehouse)\s+(?:bring|drop|deliver)|short\s+on|missing\s+from\s+kit)\b/i.test(s);
    if (!asksForActualDelivery) {
      return true;
    }
  }
  return false;
}

CONFIG.isReceiptOrReturnSlipClarificationNotDispatch = isReceiptOrReturnSlipClarificationNotDispatch;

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
    const combinedRaw = (String(rawText || '') + ' ' + requestedItem).trim();

    // 1. Guard: Post-Receipt / Return-Slip explanation -> append note to recent receipt instead of spawning a fake delivery ticket!
    if (isReceiptOrReturnSlipClarificationNotDispatch(combinedRaw, speakerPhone)) {
      const freshReceipt = getFreshMediaContextForPhone(speakerPhone, 5 * 60 * 1000);
      console.log('[Team Dispatch Guardrail] Intercepted post-receipt/return-slip note from ' + (callerIdentity?.name || speakerPhone) + ' (prevented bogus dispatch ticket): "' + combinedRaw.slice(0, 140) + '"');

      if (freshReceipt && freshReceipt.assignmentId) {
        try {
          const recs = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + freshReceipt.assignmentId + '\''));
          if (recs.length > 0) {
            const prevNotes = String(recs[0].fields?.['Notes'] || '');
            const noteAdd = ('[WORKER RECEIPT NOTE ' + new Date().toISOString() + '] ' + (callerIdentity?.name || 'Worker') + ': "' + combinedRaw.slice(0, 240) + '"');
            await airtableWriteWithAutoDrop('Daily Assignments', {
              'Notes': prevNotes ? (prevNotes + '\n' + noteAdd) : noteAdd
            }, freshReceipt.assignmentId);
          }
        } catch (e) {}
      }

      const replyLang = resolveCallerReplyLanguage(speakerPhone, callerIdentity?.workerRecord || null, CONFIG.detectTypedMessageLanguageIso(rawText));
      let ackMsg = '🧾 *Receipt Note Attached:* Added your clarification (`"' + String(rawText || requestedItem).slice(0, 120) + '"`) to your receipt record — no delivery dispatch ticket created.';
      if (replyLang !== 'en') ackMsg = await translateTextToTargetLanguage(ackMsg, replyLang);
      return await dM(dispatchTarget, ackMsg);
    }

    // 2. Guard: Ticket Handoff / Takeover / Delivery Confirmation misclassified by NLP as a new LOGISTICS_DISPATCH
    // (e.g. "I spoke with Ranjit. He's going to take the material requested to Dee from factory to Collingwood")
    const embeddedLifecycle = detectConversationalTicketLifecycleIntent(String(rawText || requestedItem));
    if (embeddedLifecycle) {
      const handledLifecycle = await handleConversationalTicketLifecycleAction({
        config: CONFIG,
        lifecycleIntent: embeddedLifecycle,
        allSites,
        allWorkers,
        lookupMaps,
        worker: callerIdentity?.workerRecord || null,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      if (handledLifecycle) return;
    }

    // 2B. Guard: Broken Tool report ("Drill broke, we will buy new drill tomorrow") -> route to Broken Tool Signal & Equipment pre-auth
    if (detectBrokenToolOrEquipmentSignal(combinedRaw) && typeof CONFIG.recordBrokenToolFieldSignal === 'function') {
      await CONFIG.recordBrokenToolFieldSignal(CONFIG, {
        summary: String(rawText || requestedItem).trim(),
        site: boundSite || null,
        worker: callerIdentity?.workerRecord || null,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      return;
    }

    const normalizedItem = requestedItem.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    const blockedGenericSwarmWords = new Set([
      '', 'deliveries', 'delivery', 'delivery receipts', 'templates', 'template',
      'checkout', 'check out', 'unbind', 'status', 'update', 'updates',
      'help', 'test', 'check', 'ok', 'okay', 'thanks', 'thank you', 'yes', 'no',
      'logistics', 'logistics items', 'pulse', 'refresh', 'kit', 'installkit', 'install kit',
      'pending', 'advance', 'float', 'cards'
    ]);

    if (blockedGenericSwarmWords.has(normalizedItem)) {
      console.warn('[Team Dispatch Guardrail] Blocked generic non-item broadcast: "' + requestedItem + '"');
      return await dM(
        dispatchTarget,
        '📦 *Clarify Dispatch Request:* Tell me what item(s) you need delivered (e.g., *"Need 2 boxes of M8 bolts and silicone at Trounce Court 1"*), send `/installkit` for the Install Kit BOM checklist, or send `/deliveries` to view Meta delivery receipts.'
      );
    }

    // Never allow hallucinated non-existent site strings (like "algheuser") to display as a fake court name!
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    let resolvedSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, null, lookupMaps, { speakerPhone, strictExplicitOnly: true })
      : findMatchingSite(allSites, combinedRaw, null, lookupMaps, { speakerPhone, strictExplicitOnly: true });

    if (!resolvedSite && whatsapp && typeof whatsapp.resolveParentVenueToRegistrySite === 'function') {
      const activeRegistryNames = (Array.isArray(allSites) ? allSites : [])
        .filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s))
        .map(s => getSiteDisplayName(s))
        .filter(Boolean);
      const venueSiteName = whatsapp.resolveParentVenueToRegistrySite(explicitSiteHint, combinedRaw, activeRegistryNames);
      if (venueSiteName) {
        resolvedSite = allSites.find(s => getSiteDisplayName(s) === venueSiteName) || null;
      }
    }
    if (!resolvedSite) {
      resolvedSite = boundSite || null;
    }

    const siteId = resolvedSite ? resolvedSite.id : null;
    const candidatePin = whatsapp.lastDroppedCoordinates?.get(speakerPhone) || null;
    const pinAgeMs = candidatePin?.timestamp ? (Date.now() - candidatePin.timestamp) : 0;
    const rawPin = (candidatePin && (!candidatePin.timestamp || pinAgeMs <= 12 * 60 * 60 * 1000))
      ? candidatePin
      : null;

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

    // Remember recent worker-created ticket for 20-minute "Correction:" stray-ticket auto-closer (Item #10)
    const cleanSpeaker = String(speakerPhone || '').replace(/\D/g, '');
    if (cleanSpeaker) {
      recentWorkerMaintenanceTickets.set(cleanSpeaker, {
        assignmentId: ticketId,
        kind: 'LOGISTICS',
        siteName: targetSiteName,
        rawText: requestedItem,
        createdAtMs: Date.now()
      });
    }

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
      const wPhone = String(w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || w.fields?.['Mobile'] || '').trim();
      const e164 = normalizePhoneLookupKey(wPhone);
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
      const e164 = normalizePhoneLookupKey(r.fields?.['WhatsApp Number'] || r.fields?.['Phone E164'] || r.fields?.['Phone'] || r.fields?.['Mobile'] || '');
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
    const replyLang = resolveCallerReplyLanguage(speakerPhone, callerIdentity?.workerRecord || null, CONFIG.detectTypedMessageLanguageIso(rawText));
    let requesterAck = ('✅ *TITAN OS | FIELD & SHOP DISPATCH*\nTicket logged for *' + (targetSiteName) + '*.\n📣 *Team Notified:* ' + (recipientNames.join(', ') || 'Fleet') + (fabNotice) + (pinReminder));
    if (replyLang !== 'en') {
      requesterAck = await translateTextToTargetLanguage(requesterAck, replyLang);
    }
    await dM(dispatchTarget, requesterAck);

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

/**
 * Natural Supervisor & Field Ticket Lifecycle Detector (Item #9):
 * Recognizes real spoken/typed handoff phrasing such as:
 * - "Hand off ticket to Ranjit" / "Pass run over to Ranji"
 * - "Ranjit has taken over" / "Ranjeet is taking over" / "Rob has the ticket now"
 * - "I spoke with Ranjit. He's going to take the material requested..."
 */
function detectConversationalTicketLifecycleIntent(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/') || s.endsWith('?')) return null;
  if (/\b(invoice|estimate|quote|hours\s+this\s+week|half\s+(?:install|court|draw|payment)|subscriber|create\s+site)\b/i.test(s)) {
    return null;
  }

  const blockedNonPersonTokens = /^(?:me|us|it|them|him|her|he|she|his|hers|i|we|they|you|archive|sites|qbo|titan|someone|anybody|nobody|everyone|warehouse|factory|shop|court|client|please|team|crew)$/i;

  const directHandoffMatch =
    s.match(/\b(?:hand\s*off|handoff|pass|transfer|reassign|assign\s+(?:the\s+|this\s+)?(?:ticket|run|dispatch|delivery)|give)\s+(?:the\s+|this\s+|that\s+|my\s+)?(?:ticket|run|delivery|dispatch|pickup|order|material|hardware)?\s*(?:for\s+[a-z0-9\s'-]+?\s+)?(?:over\s+)?to\s+([A-Za-z][A-Za-z'-]{1,24})\b/i) ||
    s.match(/\b([A-Za-z][A-Za-z'-]{2,24})(?:'s|\s+is|\s+has|\s+will(?:\s+be)?|\s+going\s+to|\s+is\s+going\s+to)?\s+(?:taking\s+over|taken\s+over|took\s+over|take\s+over|got\s+(?:the\s+|this\s+)?(?:ticket|run|delivery|dispatch)|has\s+(?:the\s+|this\s+|that\s+)?(?:run|ticket|delivery|dispatch|pickup)(?:\s+now)?|(?:going\s+to\s+)?(?:take|taking|bring|bringing|deliver|delivering|drop\s+off|dropping\s+off|pick\s+up|picking\s+up|handle|handling)\s+(?:over\s+)?(?:the\s+|this\s+|that\s+|those\s+)?(?:requested\s+)?(?:material|materials|hardware|bolts|silicone|shims|items?|stuff|ticket|run|delivery|dispatch|pickup))\b/i) ||
    s.match(/\b(?:spoke|talked|checked)\s+(?:with|to)\s+([A-Za-z][A-Za-z'-]{2,24})[.,;\s]+(?:and\s+)?(?:he|she|they)(?:'s|'ll|\s+is|\s+will)?\s+(?:going\s+to\s+)?(?:take|taking|bring|bringing|deliver|delivering|handle|handling|pick\s+up|picking\s+up)\s+(?:the\s+|this\s+|that\s+)?(?:material|materials|hardware|items?|ticket|run|delivery|dispatch)\b/i);

  if (directHandoffMatch && directHandoffMatch[1]) {
    const candidatePerson = directHandoffMatch[1].replace(/'s$/i, '').trim();
    if (!blockedNonPersonTokens.test(candidatePerson)) {
      return { action: 'HANDOFF', targetWorkerHint: candidatePerson, rawText: s };
    }
  }

  if (
    /\b(?:unclaim|give\s+back|giving\s+it\s+back|release|put\s+back|drop\s+my\s+claim|can'?t\s+(?:make|do|take)\s+(?:the|that|this)\s+(?:run|ticket|delivery|pickup))\b/i.test(s)
  ) {
    return { action: 'UNCLAIM', rawText: s };
  }

  if (
    /^(?:claim|claimed|claiming|i'?ll\s+take\s+it|i\s+got\s+it|i\s+have\s+(?:the\s+)?(?:ticket|run)\s+now|on\s+it|i'?m\s+on\s+it|taking\s+this\s+run)\b/i.test(s) ||
    /\b(?:i'?ll\s+(?:claim|take|grab|handle|bring)|i\s+(?:claimed|got|am\s+taking|am\s+bringing|have)|claim(?:ing)?\s+(?:the|that|this))\s+(?:the\s+|that\s+|this\s+)?(?:[a-z0-9\s'-]{0,30}?\s+)?(?:ticket|run|dispatch|delivery|pickup|material|hardware)\b/i.test(s)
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

  const matchedSite = findMatchingSite(allSites, rawText, null, lookupMaps, {
    speakerPhone,
    strictExplicitOnly: true
  });
  const matchedSiteNameLower = matchedSite ? getSiteDisplayName(matchedSite).toLowerCase() : '';
  const textLower = String(rawText || '').toLowerCase();

  const swarmEntries = Array.from(activeLogisticsSwarms.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  for (const entry of swarmEntries) {
    const siteMatch =
      (matchedSite && entry.siteId && entry.siteId === matchedSite.id) ||
      (matchedSiteNameLower && String(entry.targetSiteName || '').toLowerCase().includes(matchedSiteNameLower)) ||
      (entry.targetSiteName && entry.targetSiteName !== 'Unbound Field Site' && textLower.includes(String(entry.targetSiteName).toLowerCase()));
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
      const cat = String(a.fields?.['Task Category'] || '').toLowerCase();
      if (cat === 'payroll') return false;
      const sIds = a.fields?.['Sites'] || a.fields?.['Site'] || [];
      return Array.isArray(sIds) && sIds.includes(matchedSite.id);
    });
    if (bySite) return { kind: 'AIRTABLE_ONLY', id: bySite.id, record: bySite };
  }
  if (worker?.id) {
    const byWorker = openAssignments.find(a => {
      const cat = String(a.fields?.['Task Category'] || '').toLowerCase();
      if (cat === 'payroll') return false;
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
      const targetWorker = findMatchingWorkerByFuzzyName(allWorkers, lifecycleIntent.targetWorkerHint);

      if (!targetWorker) {
        await whatsapp.sendWhatsAppMessage(
          cfg,
          dispatchTarget,
          ('⚠️ Could not match "' + lifecycleIntent.targetWorkerHint + '" in `Workers`. Check the name or tap *Unclaim / Give Back* to return the ticket to the team pool.')
        );
        return true;
      }

      const targetName = String(targetWorker.fields['Full Name'] || lifecycleIntent.targetWorkerHint).trim();
      const targetDigits = normalizePhoneLookupKey(
        targetWorker.fields['WhatsApp Number'] ||
        targetWorker.fields['Phone E164'] ||
        targetWorker.fields['Phone'] ||
        targetWorker.fields['Mobile'] ||
        ''
      );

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
      let peerPhones = [];
      if (targetTicket.swarm) {
        targetTicket.swarm.claimedByName = targetName;
        targetTicket.swarm.claimedByPhone = targetDigits || null;
        siteLabel = targetTicket.swarm.targetSiteName || siteLabel;
        itemLabel = targetTicket.swarm.requestedItem || itemLabel;
        peerPhones = Array.isArray(targetTicket.swarm.targetPhones) ? targetTicket.swarm.targetPhones : [];
      } else if (targetTicket.broadcast) {
        targetTicket.broadcast.claimedByName = targetName;
        targetTicket.broadcast.claimedByPhone = targetDigits || null;
        siteLabel = targetTicket.broadcast.siteName || siteLabel;
        itemLabel = targetTicket.broadcast.title || itemLabel;
        peerPhones = Array.isArray(targetTicket.broadcast.targetPhones) ? targetTicket.broadcast.targetPhones : [];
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

      // Notify remaining peer runners window-aware so cold teammates stay in sync without 131047 bounces
      for (const peerPhone of peerPhones) {
        if (peerPhone === speakerPhone || peerPhone === dispatchTarget || peerPhone === targetDigits) continue;
        await sendInternalOpsMessageWindowAware(cfg, peerPhone, {
          text: ('🤝 *Ticket Reassigned to ' + targetName + ':* *' + itemLabel + '* (' + siteLabel + ') — handed off by ' + (callerIdentity?.name || 'Teammate') + '.'),
          alertTitle: ('Ticket Reassigned — ' + siteLabel),
          alertDetails: (targetName + ' now owns: ' + itemLabel),
          requestedBy: callerIdentity?.name || 'Titan OS'
        }).catch(() => {});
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
// === END OF CHUNK 11 OF 18 ===
// === START OF CHUNK 12 OF 18 ===
// ====================================================================
// 4A-PAY-1. SUBCONTRACTOR RATE PARSER, TRAVEL FLOAT LEDGER & PAYROLL PAYOUT GUARDS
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

function isWorkerHourlyOnlyTier(workerRecord = null) {
  const wf = workerRecord?.fields || {};
  const payTier = String(wf['Pay Tier'] || '').trim().toLowerCase();
  if (payTier.includes('hourly')) return true;
  const hourlyRate = parseCurrencyNumber(wf['Hourly Rate']);
  const flatRate = parseCurrencyNumber(wf['Flat Court Rate']);
  const turfRate = parseCurrencyNumber(wf['Turf Rate']);
  return Boolean(hourlyRate && hourlyRate > 0 && !flatRate && !turfRate && !payTier);
}

/**
 * Guards against payment-method questions, hypothetical rate math equations, and
 * small-dollar out-of-pocket hardware receipt clarifications hijacking into $960/$1,000
 * `1 Court Installation` QBO Bill approval cards (Item #18):
 * - Blocks: "E-Transfer?", "I thought 960 dollars was the correct amount of money?",
 *           "50 hours in an equation 1,200", "When do we get paid?"
 * - Flags `OUT_OF_POCKET_RECEIPT_CLAIM` for small hardware amounts (< $350) or explicit
 *   receipt/invoice clarifications like "$45.19", "Only the 45.19 for the shutter",
 *   "Yes, no pay wh card, I need pay only this invoice".
 */
function inspectPayrollMessageGuardrails(rawText = '', speakerPhone = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return { blocked: false, kind: 'ALLOW' };

  // 1. Hypothetical math / equation / payment-method questions
  const isTrailingQuestion = /\?\s*$/.test(s);
  const isPaymentMethodOrMathChat =
    /^(?:interac\s+)?e[-\s]?transfer\??$/i.test(s) ||
    /\b(?:in\s+an?\s+equation|was\s+the\s+correct\s+amount|i\s+thought\s+\$?\d+|is\s+that\s+right|how\s+much\s+(?:do\s+i|is\s+my)|when\s+(?:do\s+i|do\s+we|will\s+i)\s+get\s+paid|did\s+you\s+send\s+(?:the\s+)?(?:e[-\s]?transfer|payment|money))\b/i.test(s);

  const hasExplicitCompletedWorkVerb =
    /\b(?:i\s+worked|we\s+worked|logged|put\s+in|my\s+hours\s+are|completed|finished|installed)\s+\d/i.test(s) ||
    /\b\d{1,3}(?:\.\d{1,2})?\s*(?:hrs?|hours?)\s+(?:this\s+week|for\s+the\s+week|worked|logged|total)\b/i.test(s);

  if ((isPaymentMethodOrMathChat || (isTrailingQuestion && !hasExplicitCompletedWorkVerb))) {
    return {
      blocked: true,
      kind: 'PAYMENT_QUESTION_OR_MATH_CHAT',
      reason: 'Question or rate math check without an explicit work/hours submission.'
    };
  }

  // 2. Small-dollar out-of-pocket receipt/hardware claim or post-receipt invoice clarification
  const bareAmountMatch = s.match(/^\$?\s*(\d{1,3}(?:\.\d{2}))\s*(?:cad|usd)?$/i);
  const inlineSmallAmountMatch = s.match(/\$?\b(\d{1,3}\.\d{2})\b/);
  const smallDollarVal = bareAmountMatch
    ? parseFloat(bareAmountMatch[1])
    : (inlineSmallAmountMatch ? parseFloat(inlineSmallAmountMatch[1]) : null);

  const mentionsReceiptOrHardware =
    /\b(?:receipt|this\s+invoice|only\s+this\s+invoice|no\s+pay\s+w(?:ith|h)?\s+card|out\s+of\s+pocket|reimburse(?:ment)?|canadian\s*tire|home\s*depot|rona|lowe'?s|walmart|costco|shutter|bolts?|silicone|cement|shovel|hardware|store|return\s+slip)\b/i.test(s);

  const freshMedia = speakerPhone ? getFreshMediaContextForPhone(speakerPhone, 5 * 60 * 1000) : null;
  const hasRecentReceiptUpload = Boolean(freshMedia && freshMedia.kind === 'receipt');

  const hasExplicitCourtOrHoursUnit =
    /\b(?:\d{1,3}(?:\.\d{1,2})?\s*(?:hrs?|hours?)|half\s+(?:a\s+)?(?:court|install|draw|payment)|(?:1|2|3|one|two|three|full)\s+(?:full\s+)?(?:court|turf)\s+install(?:ation)?s?)\b/i.test(s);

  if (!hasExplicitCourtOrHoursUnit) {
    if (
      mentionsReceiptOrHardware ||
      (smallDollarVal !== null && smallDollarVal > 0 && smallDollarVal < 350) ||
      (hasRecentReceiptUpload && /\b(?:pay|only|card|invoice|dollar|\$)\b/i.test(s))
    ) {
      return {
        blocked: true,
        kind: 'OUT_OF_POCKET_RECEIPT_CLARIFICATION',
        claimedReceiptAmount: smallDollarVal,
        recentReceiptContext: freshMedia,
        reason: 'Small-dollar hardware / out-of-pocket receipt claim — do not default to 1 Court Installation.'
      };
    }
  }

  return { blocked: false, kind: 'ALLOW' };
}

CONFIG.inspectPayrollMessageGuardrails = inspectPayrollMessageGuardrails;

function extractDeterministicWeeklyHours(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;
  if (/\b(ar\b|estimate|invoice|mph|km\/h|degrees|%\b|dollars?|\$|equation)\b/i.test(s)) return null;
  if (/\?\s*$/.test(s)) return null;

  const guard = inspectPayrollMessageGuardrails(s);
  if (guard.blocked) return null;

  // Exclude compound court+hours strings so `parseCompoundSubcontractorClaim` captures ALL components together
  if (/\b(?:turf|half\s+(?:court|install|draw)|(?:\d|one|two|three|full)\s+(?:full\s+)?court\s*install)/i.test(s)) {
    return null;
  }

  const explicitMatch =
    s.match(/\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)\b.*\b(this\s+week|weekly|for\s+the\s+week|total|logged|worked)?/i) ||
    s.match(/\b(?:i\s+worked|we\s+worked|worked|logged|put\s+in|my\s+hours\s+(?:are|is))\s+(\d{1,3}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)\b/i) ||
    s.match(/^(\d{1,3}(?:\.\d{1,2})?)\s+(?:hrs?|hours?)\s*(?:this\s+week|for\s+the\s+week)?$/i);

  if (!explicitMatch) return null;
  const hrs = parseFloat(explicitMatch[1]);
  if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 115) return null;
  return hrs;
}

/**
 * Compound & Turf-Aware Subcontractor Claim Parser (Items #1 & #2):
 * Cleanly parses:
 * - Turf-only claims: "1 turf", "2 turfs", "did turf on Trounce Court 1", "half turf"
 * - Bare-number court installs: "1 install", "two installs", "completed 1 court install", "half court draw"
 * - Compound multi-line claims: "1 court install + 1 turf + 12 hours", "2 turfs and 8 hrs"
 */
function parseCompoundSubcontractorClaim(rawText = '', workerRecord = null) {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;
  if (/\b(create\s+estimate|convert\s+estimate|email\s+invoice|send\s+invoice\s+to\s+client|who\s+owes\s+us|ar\s+aging|\brent\b)\b/i.test(s)) {
    return null;
  }

  const guard = inspectPayrollMessageGuardrails(s);
  if (guard.blocked) return null;

  const wordNum = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const toUnits = (tok) => {
    if (!tok) return 1;
    const lower = String(tok).trim().toLowerCase();
    if (wordNum[lower] !== undefined) return wordNum[lower];
    const parsed = parseFloat(lower);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  };

  let turfUnits = 0;
  let courtUnits = 0;
  let hoursUnits = 0;

  // 1. Extract Turf Install units FIRST (so "1 turf install" is never swallowed as a $2,000 Flat Court Install!)
  let remainder = s;
  const halfTurfRx = /\b(?:half(?:\s+a)?|0\.5|50%)\s+turf(?:\s+(?:install(?:ation)?|job|draw|share|court))?\b/gi;
  if (halfTurfRx.test(remainder)) {
    turfUnits += 0.5;
    remainder = remainder.replace(halfTurfRx, ' ');
  }

  const turfCountRx = /\b(one|two|three|four|five|six|\d(?:\.\d)?)\s+(?:full\s+)?turfs?(?:\s+(?:install(?:ation)?s?|jobs?|courts?|completed|done))?\b/gi;
  let tm;
  while ((tm = turfCountRx.exec(remainder)) !== null) {
    turfUnits += toUnits(tm[1]);
  }
  remainder = remainder.replace(turfCountRx, ' ');

  if (turfUnits === 0 && /\b(?:completed|finished|installed|did|pay(?:ment)?\s+for)\s+(?:the\s+)?turf\b/i.test(remainder)) {
    turfUnits = 1;
    remainder = remainder.replace(/\b(?:completed|finished|installed|did|pay(?:ment)?\s+for)\s+(?:the\s+)?turf\b/gi, ' ');
  }

  // 2. Extract Half-Court / Full-Court Installation units from remaining text
  const halfCourtRx = /\b(?:half\s+(?:a\s+|an\s+)?(?:payment|pay|share|court|install(?:ation)?(?:\s+draw)?|draw)|0\.5\s*(?:court|install(?:ation)?)|50%\s+(?:court\s+)?(?:draw|pay|payment|share)|partial\s+(?:court\s+)?(?:draw|pay|payment)|early\s+(?:court\s+)?(?:draw|payout|pay))\b/gi;
  if (halfCourtRx.test(remainder)) {
    courtUnits += 0.5;
    remainder = remainder.replace(halfCourtRx, ' ');
  }

  const fullCourtRx =
    /\b(one|two|three|four|five|\d(?:\.\d)?)\s+(?:full\s+)?(?:court\s+)?install(?:ation)?s?\b/gi;
  let cm;
  while ((cm = fullCourtRx.exec(remainder)) !== null) {
    const u = toUnits(cm[1]);
    if (u > 0 && u <= 6) courtUnits += u;
  }
  remainder = remainder.replace(fullCourtRx, ' ');

  if (
    courtUnits === 0 &&
    /\b(?:full\s+(?:court\s+)?(?:install(?:ation)?\s+)?(?:draw|payment|payout)|pay(?:ment)?\s+for\s+(?:a|an|full)\s+(?:court\s+)?install(?:ation)?)\b/i.test(remainder)
  ) {
    courtUnits = 1;
  }

  // 3. Extract Extra / Weekly Hours component (if present alongside or standalone)
  const hrsMatch =
    remainder.match(/\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)\b/i) ||
    remainder.match(/\b(?:i\s+worked|worked|logged)\s+(\d{1,3}(?:\.\d{1,2})?)\s*(?:hrs?|hours?)\b/i);
  if (hrsMatch) {
    const h = parseFloat(hrsMatch[1]);
    if (Number.isFinite(h) && h > 0 && h <= 115) {
      hoursUnits = h;
    }
  }

  // Guard `[Hourly Only]` workers: never stage flat court or turf units for an `[Hourly Only]` operative
  if (workerRecord && isWorkerHourlyOnlyTier(workerRecord) && (courtUnits > 0 || turfUnits > 0) && hoursUnits === 0) {
    return {
      isHourlyOnlyMismatch: true,
      rawText: s
    };
  }

  if (turfUnits === 0 && courtUnits === 0 && hoursUnits === 0) {
    return null;
  }

  let kind = 'COURT_INSTALL';
  if (turfUnits > 0 && courtUnits === 0 && hoursUnits === 0) kind = 'TURF_INSTALL';
  else if (hoursUnits > 0 && turfUnits === 0 && courtUnits === 0) kind = 'HOURS';
  else if ((turfUnits > 0 ? 1 : 0) + (courtUnits > 0 ? 1 : 0) + (hoursUnits > 0 ? 1 : 0) >= 2) kind = 'COMPOUND_PAYROLL';
  else if (courtUnits === 0.5) kind = 'HALF_COURT_DRAW';

  return {
    rawText: s,
    kind,
    courtUnits,
    turfUnits,
    hoursUnits,
    installUnits: courtUnits > 0 ? courtUnits : (turfUnits > 0 ? turfUnits : null),
    fraction: courtUnits > 0 ? courtUnits : (turfUnits > 0 ? turfUnits : 0.5)
  };
}

function extractEarlyCourtPayoutRequest(rawText = '', workerRecord = null) {
  const parsed = parseCompoundSubcontractorClaim(rawText, workerRecord);
  if (!parsed || parsed.isHourlyOnlyMismatch) return null;
  if (parsed.kind === 'HOURS') return null; // Handled by weekly hours path unless compound
  return parsed;
}

CONFIG.isWorkerHourlyOnlyTier = isWorkerHourlyOnlyTier;
CONFIG.parseCompoundSubcontractorClaim = parseCompoundSubcontractorClaim;

/**
 * Detects Executive / Payroll custom contractor AP bills or bonus voucher requests
 * (e.g. "Can you create $1000 bonus voucher payment for Yeikol",
 * "Payroll / AP bonus: log a $1,000.00 CAD end-of-year bonus QBO Supplier Bill for Yeikol, no HST")
 * so they stage a 1-tap Payroll Pill Supplier Bill + PDF Tax Voucher instead of misrouting to Customer AR.
 */
function detectExecutiveContractorBonusOrBillRequest(rawText = '', allWorkers = []) {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;

  const hasApOrBonusCue =
    /\b(?:bonus\s+(?:voucher|payment|bill|payout)|(?:end[-\s]*of[-\s]*year|holiday|year[-\s]*end|christmas|performance)\s+bonus|qbo\s+supplier\s+bill|subcontractor\s+(?:payroll|bonus|voucher|bill)|voucher\s+payment\s+for)\b/i.test(s);
  if (!hasApOrBonusCue) return null;

  const amtMatch = s.match(/\$\s*([\d,]+(?:\.\d{1,2})?)|\b(\d{2,5}(?:\.\d{1,2})?)\s*(?:cad|dollars?)\b/i);
  const rawAmt = amtMatch ? (amtMatch[1] || amtMatch[2] || '').replace(/,/g, '') : '';
  const amountCad = parseFloat(rawAmt);
  if (!Number.isFinite(amountCad) || amountCad <= 0 || amountCad > 50000) return null;

  let matchedWorker = null;
  const forMatch = s.match(/\b(?:for|to)\s+([A-Za-z][A-Za-z'-]{1,24})(?:\s+([A-Za-z][A-Za-z'-]{1,24}))?/i);
  if (forMatch && typeof findMatchingWorkerByFuzzyName === 'function') {
    const twoWord = (forMatch[1] + (forMatch[2] ? (' ' + forMatch[2]) : '')).trim();
    matchedWorker =
      findMatchingWorkerByFuzzyName(allWorkers, forMatch[1]) ||
      findMatchingWorkerByFuzzyName(allWorkers, twoWord);
  }
  if (!matchedWorker && Array.isArray(allWorkers)) {
    for (const w of allWorkers) {
      if (!w?.fields || w.fields['Active'] === false) continue;
      const first = String(w.fields['Full Name'] || '').trim().split(/\s+/)[0];
      if (first && first.length >= 3 && new RegExp('\\b' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(s)) {
        matchedWorker = w;
        break;
      }
    }
  }

  if (!matchedWorker) return null;

  const isBonus = /\bbonus\b/i.test(s);
  const explicitNoHst = /\b(?:no\s+hst|exempt|0\s*hst|without\s+hst)\b/i.test(s);
  const scopeLabel = isBonus
    ? 'Subcontractor Bonus / Incentive Payout'
    : 'Custom Subcontractor AP Voucher';

  return {
    workerRecord: matchedWorker,
    amountCad: Number(amountCad.toFixed(2)),
    scopeLabel,
    explicitNoHst,
    rawText: s
  };
}

CONFIG.detectExecutiveContractorBonusOrBillRequest = detectExecutiveContractorBonusOrBillRequest;

/**
 * Pure-Node deterministic 1-page PDF 1.4 Tax Remittance Voucher Builder + Finance Module Bridge.
 * Guarantees `resolveSubcontractorVoucherPdfBuffer` NEVER returns `null` even if `finance.js`
 * exports the builder under a different function name (`generateSelfBillingPdfBuffer`), eliminating
 * silent `PDF Attached to QBO: No` fallbacks on `Approve Voucher` and `⚡ Reimburse Now`.
 */
function escapePdfLiteralText(str = '') {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\x28/g, '\\x28'.replace('x28', '('))
    .replace(/\x29/g, '\\x29'.replace('x29', ')'))
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildStandaloneSelfBillingPdfBuffer(opts = {}) {
  const docNumber = String(opts.docNumber || 'VOUCHER').trim();
  const billId = String(opts.billId || 'PENDING').trim();
  const issueDate = String(opts.issueDate || new Date().toISOString().split('T')[0]).trim();
  const vendorName = String(opts.vendorName || opts.workerName || 'Independent Contractor').trim();
  const workerPhone = String(opts.workerPhone || 'On File').trim();
  const hstNumber = opts.hstNumber ? String(opts.hstNumber).trim() : null;
  const siteOrContext = String(opts.siteOrContext || 'Field Operations').trim();
  const description = String(opts.description || 'Subcontractor Services').trim();
  const rateBasis = String(opts.rateBasis || 'Approved Contract Basis').trim();
  const subtotal = Number(opts.subtotalCad || 0).toFixed(2);
  const hstAmt = Number(opts.hstAmountCad || 0).toFixed(2);
  const reimbAmt = Number(opts.reimbursementCad || 0).toFixed(2);
  const totalAmt = Number(opts.amountCad || (Number(subtotal) + Number(hstAmt) + Number(reimbAmt))).toFixed(2);

  const lines = [
    { y: 742, size: 15, bold: true, text: 'BOUNCE PADEL COURTS LTD.' },
    { y: 724, size: 10, bold: false, text: 'SUBCONTRACTOR SELF-BILLING INVOICE & TAX REMITTANCE VOUCHER' },
    { y: 696, size: 11, bold: true, text: 'Voucher / Bill #: ' + docNumber + '   |   QBO Bill ID: #' + billId },
    { y: 678, size: 10, bold: false, text: 'Issue Date: ' + issueDate + '   |   Status: APPROVED FOR PAYMENT' },
    { y: 650, size: 11, bold: true, text: 'ISSUED BY (INDEPENDENT CONTRACTOR):' },
    { y: 633, size: 10, bold: false, text: 'Contractor / Vendor: ' + vendorName },
    { y: 617, size: 10, bold: false, text: 'WhatsApp / Tel: +' + workerPhone.replace(/^\+/, '') },
    { y: 601, size: 10, bold: false, text: 'CRA GST/HST Registration: ' + (hstNumber ? ('13% HST - ' + hstNumber) : 'Small Supplier (Exempt - $0.00 HST)') },
    { y: 573, size: 11, bold: true, text: 'BILLED TO (PAYOR): Bounce Padel Courts Ltd. (Orillia / Aurora, ON)' },
    { y: 556, size: 10, bold: false, text: 'Project / Period: ' + siteOrContext },
    { y: 528, size: 11, bold: true, text: 'SERVICES & FINANCIAL BREAKDOWN:' },
    { y: 510, size: 10, bold: false, text: 'Scope: ' + description.slice(0, 88) },
    { y: 494, size: 10, bold: false, text: 'Rate Basis: ' + rateBasis.slice(0, 88) },
    { y: 468, size: 10, bold: false, text: 'Services Subtotal (CAD): $' + subtotal },
    { y: 452, size: 10, bold: false, text: 'Ontario HST (13%): $' + hstAmt },
    ...(Number(reimbAmt) > 0 ? [{ y: 436, size: 10, bold: false, text: 'Approved Out-of-Pocket Receipts (100% Incl. HST): $' + reimbAmt }] : []),
    { y: 408, size: 13, bold: true, text: 'TOTAL APPROVED REMITTANCE: $' + totalAmt + ' CAD' },
    { y: 374, size: 9, bold: false, text: 'Settlement Method: Interac e-Transfer / Direct AP Remittance.' },
    { y: 358, size: 9, bold: false, text: 'Retain this document for annual CRA tax filing (Form T2125 / Corporate T2).' }
  ];

  const streamOps = [
    '0.05 0.11 0.16 rg',
    '42 714 528 2 re f',
    '42 424 528 1 re f',
    '0 0 0 rg'
  ];

  for (const row of lines) {
    const fontRef = row.bold ? '/F2' : '/F1';
    const safeTxt = escapePdfLiteralText(row.text);
    streamOps.push('BT ' + fontRef + ' ' + row.size + ' Tf 44 ' + row.y + ' Td (' + safeTxt + ') Tj ET');
  }

  const streamContent = streamOps.join('\n');
  const streamByteLen = Buffer.byteLength(streamContent, 'ascii');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '6 0 obj\n<< /Length ' + streamByteLen + ' >>\nstream\n' + streamContent + '\nendstream\nendobj\n'
  ];

  let pdfStr = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdfStr, 'ascii'));
    pdfStr += obj;
  }
  const xrefStart = Buffer.byteLength(pdfStr, 'ascii');
  pdfStr += 'xref\n0 ' + (objects.length + 1) + '\n';
  pdfStr += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdfStr += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdfStr += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF\n';
  return Buffer.from(pdfStr, 'ascii');
}

async function resolveSubcontractorVoucherPdfBuffer(opts = {}) {
  try {
    if (finance) {
      const candidateFn =
        (typeof finance.buildSubcontractorVoucherPdfBuffer === 'function' && finance.buildSubcontractorVoucherPdfBuffer) ||
        (typeof finance.generateSelfBillingPdfBuffer === 'function' && finance.generateSelfBillingPdfBuffer) ||
        (typeof finance.buildSelfBillingVoucherPdfBuffer === 'function' && finance.buildSelfBillingVoucherPdfBuffer) ||
        null;
      if (candidateFn) {
        const out = await candidateFn(opts);
        if (Buffer.isBuffer(out) && out.length > 200) {
          return out;
        }
      }
    }
  } catch (err) {
    console.warn('[Voucher PDF Finance Builder Fallback]:', err.message);
  }
  return buildStandaloneSelfBillingPdfBuffer(opts);
}

CONFIG.resolveSubcontractorVoucherPdfBuffer = resolveSubcontractorVoucherPdfBuffer;

// ====================================================================
// 4A-FLOAT. ZERO-UI TRAVEL ADVANCE / FLOAT DRAWDOWN TRACKER & WTD TALLY
// ====================================================================

/**
 * Hydrates active `[ADVANCE_FLOAT]` balances from open `Daily Assignments` on boot or demand
 * so travel floats (like Morris's $1,000 hotel/travel advance) survive Render restarts.
 */
async function hydrateActiveTravelFloatsFromAirtable(config) {
  try {
    const [openAssignments, allWorkers] = await Promise.all([
      getCachedOpenAssignments(true),
      getCachedWorkers(false)
    ]);

    for (const rec of (Array.isArray(openAssignments) ? openAssignments : [])) {
      const f = rec?.fields || {};
      const notes = String(f['Notes'] || '');
      if (!/\[ADVANCE_FLOAT\b/i.test(notes)) continue;

      const remMatch = notes.match(/Remaining:\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i);
      const initMatch = notes.match(/Initial:\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i);
      const remainingCad = remMatch ? parseFloat(remMatch[1].replace(/,/g, '')) : 0;
      const initialCad = initMatch ? parseFloat(initMatch[1].replace(/,/g, '')) : remainingCad;
      if (!Number.isFinite(remainingCad) || remainingCad <= 0) continue;

      const wIds = Array.isArray(f['Worker']) ? f['Worker'] : [];
      const wRec = wIds[0] ? allWorkers.find(w => w.id === wIds[0]) : null;
      const workerName = String(wRec?.fields?.['Full Name'] || notes.match(/Worker:\s*([^|\n]+)/i)?.[1] || 'Field Crew').trim();
      let phoneDigits = String(wRec?.fields?.['WhatsApp Number'] || wRec?.fields?.['Phone E164'] || wRec?.fields?.['Phone'] || '').replace(/\D/g, '');
      if (phoneDigits.length === 10) phoneDigits = '1' + phoneDigits;

      const entry = {
        assignmentId: rec.id,
        workerId: wRec?.id || null,
        workerName,
        phoneDigits,
        initialCad: Number(initialCad.toFixed(2)),
        remainingCad: Number(remainingCad.toFixed(2)),
        updatedAtMs: Date.now()
      };
      if (entry.workerId) activeWorkerTravelFloats.set(entry.workerId, entry);
      if (entry.phoneDigits) activeWorkerTravelFloats.set(entry.phoneDigits, entry);
    }
    return activeWorkerTravelFloats.size;
  } catch (err) {
    console.warn('[Travel Float Hydrate Warning]:', err.message);
    return 0;
  }
}

function getActiveTravelFloatForWorker(workerRecord = null, workerPhone = '') {
  const cleanPhone = String(workerPhone || '').replace(/\D/g, '');
  const normPhone = cleanPhone.length === 10 ? ('1' + cleanPhone) : cleanPhone;
  if (workerRecord?.id && activeWorkerTravelFloats.has(workerRecord.id)) {
    const f = activeWorkerTravelFloats.get(workerRecord.id);
    if (f && f.remainingCad > 0) return f;
  }
  if (normPhone && activeWorkerTravelFloats.has(normPhone)) {
    const f = activeWorkerTravelFloats.get(normPhone);
    if (f && f.remainingCad > 0) return f;
  }
  return null;
}

function detectTravelAdvanceCommand(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return null;

  if (/^\/(?:advance|advances|float|floats)\s*$/i.test(s)) {
    return { action: 'LIST_FLOATS' };
  }

  const slashSet = s.match(/^\/(?:advance|float)\s+([A-Za-z][A-Za-z'-]{1,24})\s+\$?\s*(\d{2,5}(?:\.\d{1,2})?)(?:\s+(.+))?$/i);
  if (slashSet) {
    return {
      action: 'RECORD_FLOAT',
      workerHint: slashSet[1].trim(),
      amountCad: parseFloat(slashSet[2]),
      memo: String(slashSet[3] || 'Travel / Hotel Float').trim()
    };
  }

  const naturalSet =
    s.match(/\b(?:sent|gave|advanced|wired|e[-\s]?transferred)\s+([A-Za-z][A-Za-z'-]{2,24})\s+\$?\s*(\d{2,5}(?:\.\d{1,2})?)\s*(?:cad\s+)?(?:in\s+)?(?:travel\s+advance|advance|float|hotel\s+(?:float|advance|money)|for\s+(?:hotel|rooms?|travel|expenses?))\b/i) ||
    s.match(/\blog\s+\$?\s*(\d{2,5}(?:\.\d{1,2})?)\s+(?:travel\s+)?(?:advance|float)\s+for\s+([A-Za-z][A-Za-z'-]{2,24})\b/i);

  if (naturalSet) {
    const firstIsWorker = isNaN(parseFloat(naturalSet[1]));
    const workerHint = firstIsWorker ? naturalSet[1].trim() : naturalSet[2].trim();
    const amountCad = parseFloat(firstIsWorker ? naturalSet[2] : naturalSet[1]);
    if (Number.isFinite(amountCad) && amountCad > 0) {
      return {
        action: 'RECORD_FLOAT',
        workerHint,
        amountCad,
        memo: s.slice(0, 140)
      };
    }
  }

  return null;
}

async function handleTravelAdvanceCommand({
  config,
  advanceIntent,
  allWorkers = [],
  callerIdentity = null,
  dispatchTarget
}) {
  const cfg = config || CONFIG;
  try {
    if (!advanceIntent) return false;
    await hydrateActiveTravelFloatsFromAirtable(cfg);

    if (advanceIntent.action === 'LIST_FLOATS') {
      const uniqueFloats = new Map();
      for (const f of activeWorkerTravelFloats.values()) {
        if (f && f.remainingCad > 0) uniqueFloats.set(f.assignmentId || f.workerName, f);
      }
      if (uniqueFloats.size === 0) {
        await whatsapp.sendWhatsAppMessage(
          cfg,
          dispatchTarget,
          '💰 *TITAN OS | ACTIVE TRAVEL ADVANCES / FLOATS*\n──────────────────────────────\nNo active travel floats open.\n_Record one anytime with: `/advance Morris 1000` or `"Sent Morris $1000 travel advance"`._'
        );
        return true;
      }
      const lines = Array.from(uniqueFloats.values()).map(f =>
        ('• *' + f.workerName + ':* *$' + f.remainingCad.toFixed(2) + ' CAD* remaining _(of $' + f.initialCad.toFixed(2) + ' float)_')
      );
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '💰 *TITAN OS | ACTIVE TRAVEL ADVANCES (' + lines.length + ')*\n──────────────────────────────\n' +
        lines.join('\n') +
        '\n──────────────────────────────\n_Every receipt uploaded by a worker with an active float displays their live remaining balance._'
      );
      return true;
    }

    const workersPool = Array.isArray(allWorkers) && allWorkers.length > 0 ? allWorkers : await getCachedWorkers(true);
    const targetWorker = findMatchingWorkerByFuzzyName(workersPool, advanceIntent.workerHint);
    if (!targetWorker) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        ('⚠️ Could not match "' + advanceIntent.workerHint + '" in `Workers` to log travel advance.')
      );
      return true;
    }

    const workerName = String(targetWorker.fields?.['Full Name'] || advanceIntent.workerHint).trim();
    let phoneDigits = String(targetWorker.fields?.['WhatsApp Number'] || targetWorker.fields?.['Phone E164'] || targetWorker.fields?.['Phone'] || '').replace(/\D/g, '');
    if (phoneDigits.length === 10) phoneDigits = '1' + phoneDigits;

    const existing = getActiveTravelFloatForWorker(targetWorker, phoneDigits);
    const addAmt = Number(Number(advanceIntent.amountCad).toFixed(2));
    const newInitial = existing ? Number((existing.initialCad + addAmt).toFixed(2)) : addAmt;
    const newRemaining = existing ? Number((existing.remainingCad + addAmt).toFixed(2)) : addAmt;
    const todayIso = new Date().toISOString().split('T')[0];

    const noteBody =
      '[ADVANCE_FLOAT] Worker: ' + workerName +
      ' | Initial: $' + newInitial.toFixed(2) +
      ' | Remaining: $' + newRemaining.toFixed(2) + ' CAD' +
      ' | Logged by ' + (callerIdentity?.name || 'Executive') + ' (' + todayIso + ')' +
      (advanceIntent.memo ? ('\nNote: ' + advanceIntent.memo) : '');

    let assignmentId = existing?.assignmentId || null;
    if (assignmentId) {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Status': 'In Progress',
        'Notes': noteBody
      }, assignmentId);
    } else {
      const created = await airtableWriteWithAutoDrop('Daily Assignments', {
        'Assignment Type': 'Service',
        'Task Category': 'Payroll',
        'Date': todayIso,
        'Status': 'In Progress',
        'Priority': 'Normal',
        'Worker': [targetWorker.id],
        'Notes': noteBody
      });
      assignmentId = created?.record?.id || null;
    }

    const floatObj = {
      assignmentId,
      workerId: targetWorker.id,
      workerName,
      phoneDigits,
      initialCad: newInitial,
      remainingCad: newRemaining,
      updatedAtMs: Date.now()
    };
    activeWorkerTravelFloats.set(targetWorker.id, floatObj);
    if (phoneDigits) activeWorkerTravelFloats.set(phoneDigits, floatObj);
    getCachedOpenAssignments(true).catch(() => {});

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '💰 *TITAN OS | TRAVEL ADVANCE LOGGED*\n' +
      '──────────────────────────────\n' +
      ('• *Operative:* *' + workerName + '*\n') +
      ('• *Added Float:* $' + addAmt.toFixed(2) + ' CAD\n') +
      ('• *Active Float Balance:* *$' + newRemaining.toFixed(2) + ' CAD* _(of $' + newInitial.toFixed(2) + ')_\n') +
      '──────────────────────────────\n' +
      '_Receipts uploaded by ' + workerName + ' will automatically show live float drawdown math on your triage cards._'
    );
    return true;
  } catch (err) {
    console.warn('[handleTravelAdvanceCommand Error]:', err.message);
    return false;
  }
}

/**
 * Deducts a receipt amount against an operative's active travel advance when routed as
 * `Company Card / Pre-Funded Float -> QBO` so you never lose track of remaining float dollars.
 */
async function applyReceiptDrawdownToWorkerFloat(config, workerRecord, workerPhone, receiptAmountCad, merchantLabel = '') {
  try {
    const floatObj = getActiveTravelFloatForWorker(workerRecord, workerPhone);
    if (!floatObj || !Number.isFinite(Number(receiptAmountCad)) || Number(receiptAmountCad) <= 0) {
      return null;
    }

    const spend = Number(Number(receiptAmountCad).toFixed(2));
    const appliedToFloat = Math.min(floatObj.remainingCad, spend);
    const excessOverFloat = Number(Math.max(0, spend - floatObj.remainingCad).toFixed(2));
    const updatedRemaining = Number(Math.max(0, floatObj.remainingCad - spend).toFixed(2));

    floatObj.remainingCad = updatedRemaining;
    floatObj.updatedAtMs = Date.now();

    if (floatObj.assignmentId) {
      const statusVal = updatedRemaining <= 0 ? 'Complete' : 'In Progress';
      const noteStamp =
        '[ADVANCE_FLOAT] Worker: ' + floatObj.workerName +
        ' | Initial: $' + floatObj.initialCad.toFixed(2) +
        ' | Remaining: $' + updatedRemaining.toFixed(2) + ' CAD' +
        '\n[' + new Date().toISOString() + '] Applied $' + appliedToFloat.toFixed(2) + ' at ' + (merchantLabel || 'Merchant') +
        (excessOverFloat > 0 ? (' ($' + excessOverFloat.toFixed(2) + ' exceeded float — worker owed net difference)') : '');

      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Status': statusVal,
        'Notes': noteStamp
      }, floatObj.assignmentId).catch(() => {});
    }

    if (updatedRemaining <= 0) {
      if (floatObj.workerId) activeWorkerTravelFloats.delete(floatObj.workerId);
      if (floatObj.phoneDigits) activeWorkerTravelFloats.delete(floatObj.phoneDigits);
    }

    return {
      workerName: floatObj.workerName,
      initialCad: floatObj.initialCad,
      appliedToFloat,
      remainingCad: updatedRemaining,
      excessOverFloat
    };
  } catch (err) {
    console.warn('[Float Drawdown Warning]:', err.message);
    return null;
  }
}

CONFIG.hydrateActiveTravelFloatsFromAirtable = hydrateActiveTravelFloatsFromAirtable;
CONFIG.getActiveTravelFloatForWorker = getActiveTravelFloatForWorker;
CONFIG.detectTravelAdvanceCommand = detectTravelAdvanceCommand;
CONFIG.handleTravelAdvanceCommand = handleTravelAdvanceCommand;
CONFIG.applyReceiptDrawdownToWorkerFloat = applyReceiptDrawdownToWorkerFloat;

/**
 * Computes Week-to-Date (last 7 days) already-approved subcontractor payouts for a worker
 * across RAM + completed Airtable `Daily Assignments` (Item #26) so multi-claim afternoons
 * (e.g. Kevon submitting 24h, then 35h, then 20h) prominently warn the Payroll approver!
 */
async function getWorkerWeekToDateApprovedPayoutSummary(workerRecord = null, workerName = '') {
  try {
    const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const formula = "AND({Task Category} = 'Payroll', {Status} = 'Complete', IS_AFTER({Date}, '" + sevenDaysAgoIso + "'))";
    const completedPayroll = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, formula).catch(() => []);

    const targetId = workerRecord?.id || null;
    const cleanNameLower = String(workerName || workerRecord?.fields?.['Full Name'] || '').trim().toLowerCase();
    let approvedTotalCad = 0;
    let approvedCount = 0;
    const snippets = [];

    for (const rec of (Array.isArray(completedPayroll) ? completedPayroll : [])) {
      const f = rec?.fields || {};
      const notes = String(f['Notes'] || '');
      if (!/\[(?:PAYROLL APPROVED|REIMBURSED_IMMEDIATELY|QBO BILL POSTED)/i.test(notes)) continue;

      const wIds = Array.isArray(f['Worker']) ? f['Worker'] : [];
      const matchesWorker =
        (targetId && wIds.includes(targetId)) ||
        (cleanNameLower && cleanNameLower.length >= 3 && notes.toLowerCase().includes(cleanNameLower));
      if (!matchesWorker) continue;

      const amtMatch =
        notes.match(/Total Approved:\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i) ||
        notes.match(/Posted:\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i) ||
        notes.match(/\$\s*([\d,]+(?:\.\d{1,2})?)\s*CAD/i);
      const amt = amtMatch ? parseFloat(amtMatch[1].replace(/,/g, '')) : 0;
      if (Number.isFinite(amt) && amt > 0) {
        approvedTotalCad += amt;
        approvedCount += 1;
        const hrsHit = notes.match(/(\d{1,3}(?:\.\d{1,2})?)\s*hrs?\s*@/i);
        snippets.push('$' + amt.toFixed(2) + (hrsHit ? (' (' + hrsHit[1] + 'h)') : ''));
      }
    }

    return {
      approvedCount,
      approvedTotalCad: Number(approvedTotalCad.toFixed(2)),
      summaryLine: approvedCount > 0
        ? ('$' + approvedTotalCad.toFixed(2) + ' CAD across ' + approvedCount + ' bill(s) [' + snippets.slice(0, 3).join(', ') + ']')
        : null
    };
  } catch (err) {
    return { approvedCount: 0, approvedTotalCad: 0, summaryLine: null };
  }
}

CONFIG.getWorkerWeekToDateApprovedPayoutSummary = getWorkerWeekToDateApprovedPayoutSummary;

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
  const cleanDest = normalizePhoneLookupKey(toPhone);
  if (!cleanDest || !cfg?.meta?.accessToken || !cfg?.meta?.phoneNumberId || !Buffer.isBuffer(pdfBuffer)) {
    return { ok: false, reason: 'Missing Meta credentials or PDF buffer' };
  }

  const safeName = String(fileName || 'Invoice_Voucher.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
  const wabaId = String(cfg?.meta?.wabaId || '').replace(/\s+/g, '').trim();
  const v25Base = String(cfg.meta.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
  const graphBase = String(cfg.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');
  let mediaId = null;

  // 1. Primary Deterministic Node Native HTTPS Multipart Upload (immune to Node v26 undici chunked FormData drops)
  if (whatsapp && typeof whatsapp.postRawHttpsBuffer === 'function') {
    try {
      const boundary = 'TitanPdfBoundary' + crypto.randomUUID().replace(/-/g, '');
      const buildMultipart = (includeMaid) => {
        const parts = [
          Buffer.from('--' + boundary + '\r\nContent-Disposition: form-data; name="messaging_product"\r\n\r\nwhatsapp\r\n', 'utf8'),
          ...(includeMaid && wabaId
            ? [Buffer.from('--' + boundary + '\r\nContent-Disposition: form-data; name="messaging_account_id"\r\n\r\n' + wabaId + '\r\n', 'utf8')]
            : []),
          Buffer.from('--' + boundary + '\r\nContent-Disposition: form-data; name="type"\r\n\r\napplication/pdf\r\n', 'utf8'),
          Buffer.from(
            '--' + boundary + '\r\nContent-Disposition: form-data; name="file"; filename="' + safeName + '"\r\nContent-Type: application/pdf\r\n\r\n',
            'utf8'
          ),
          pdfBuffer,
          Buffer.from('\r\n--' + boundary + '--\r\n', 'utf8')
        ];
        return Buffer.concat(parts);
      };

      const endpoints = [
        ...(wabaId ? [{ url: v25Base + '/' + cfg.meta.phoneNumberId + '/media', maid: true }] : []),
        { url: graphBase + '/' + cfg.meta.phoneNumberId + '/media', maid: false }
      ];

      for (const ep of endpoints) {
        const bodyBuf = buildMultipart(ep.maid);
        const upRes = await whatsapp.postRawHttpsBuffer(
          ep.url,
          {
            'Authorization': 'Bearer ' + cfg.meta.accessToken,
            'Content-Type': 'multipart/form-data; boundary=' + boundary
          },
          bodyBuf,
          25000
        ).catch(() => null);

        if (upRes && upRes.ok) {
          const parsed = JSON.parse(upRes.bodyText || '{}');
          if (parsed?.id) {
            mediaId = String(parsed.id);
            console.log('[Payroll PDF Media] Uploaded ' + safeName + ' (' + pdfBuffer.length + 'B) -> mediaId=' + mediaId);
            break;
          }
        }
      }
    } catch (rawUpErr) {
      console.warn('[Payroll PDF Raw Multipart Warning]:', rawUpErr.message);
    }
  }

  // 2. Secondary FormData Fallback
  if (!mediaId) {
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
  }

  // 3. Proactive Cold-Window Check: if recipient is outside 23h50m window, Meta rejects native `type: "document"` with 131047.
  // Queue the PDF for auto-drop on their next reply and return `{ ok: false, windowClosed: true }` so caller dispatches concise `titan_ops_alert` + Vault link immediately!
  const isWarm = await isRecipient24hWindowOpenProactive(cfg, cleanDest);
  if (!isWarm) {
    console.log('[Payroll PDF Cold-Window Guard] +' + cleanDest + ' is outside 24h window for ' + safeName + '. Staging PDF for auto-drop on reply.');
    if (signedBackupUrl) {
      queueColdTextReportForAutoDrop(
        cleanDest,
        'Tax Voucher PDF — ' + safeName,
        String(captionText || 'Approved Tax Voucher PDF') + '\n\n📥 *Download PDF Voucher:*\n' + signedBackupUrl
      );
    }
    return { ok: false, windowClosed: true, reason: 'Recipient outside 24h WhatsApp window' };
  }

  const docObj = mediaId
    ? { id: mediaId, filename: safeName, caption: String(captionText || '').slice(0, 1020) }
    : (signedBackupUrl ? { link: signedBackupUrl, filename: safeName, caption: String(captionText || '').slice(0, 1020) } : null);

  if (!docObj) {
    return { ok: false, reason: 'No Meta mediaId or signed backup URL available' };
  }

  try {
    const msgUrl = wabaId
      ? (v25Base + '/' + cfg.meta.phoneNumberId + '/messages')
      : (graphBase + '/' + cfg.meta.phoneNumberId + '/messages');
    const sendRes = await fetchWithExponentialBackoff(
      msgUrl,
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
          ...(wabaId ? { messaging_account_id: wabaId } : {}),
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
      console.log('[Payroll PDF Dispatch] Sent native PDF ' + safeName + ' to +' + cleanDest + ' (wamid=' + (outWamid || 'ok') + ')');
      if (outWamid) {
        rememberOutboundMessageFor131047Replay(outWamid, cleanDest, {
          alertTitle: 'Payroll Voucher PDF (' + safeName + ')',
          alertDetails: signedBackupUrl ? ('Download PDF: ' + signedBackupUrl) : captionText,
          requestedBy: 'Bounce Padel Payroll'
        });
      }
      return { ok: true, mode: 'pdf_document', mediaId, wamid: outWamid };
    }
    const errTxt = sendRes ? await sendRes.text().catch(() => '') : 'Network failure';
    console.warn('[Payroll PDF Dispatch Failed] +' + cleanDest + ': HTTP ' + (sendRes ? sendRes.status : 'NET') + ' ' + errTxt.slice(0, 160));
    return { ok: false, reason: 'HTTP ' + (sendRes ? sendRes.status : 'NET') + ': ' + errTxt.slice(0, 140) };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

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
// === END OF CHUNK 12 OF 18 ===
// === START OF CHUNK 13 OF 18 ===
// ====================================================================
// 4A-PAY-2. STAGED QBO BILL CARDS, WTD TALLY, 15M DEDUP, 3-BUTTON REIMBURSE-NOW & /PENDING SWEEPER
// ====================================================================

/**
 * Stages a Worker's Court Install / Turf Install / Half-Court Draw / Compound Claim / Weekly Hours
 * submission, enforces `[Hourly Only]` & small-dollar hardware receipt guardrails, merges 15-minute
 * duplicate retries, appends Week-to-Date already-approved payout tallies, logs a reboot-proof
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
  turfUnits = null,
  courtUnits = null,
  customAmountCad = null,
  customScopeLabel = null,
  explicitNoHst = false,
  stagedByExecutive = false,
  matchedSite = null,
  rawTranscript = ''
}) {
  const cfg = config || CONFIG;
  try {
    pruneExpiredPayrollSubmissions();

    // 1. Live Airtable Worker Refresh so HST Number, Pay Tier, Turf Rate, Flat Court Rate & Hourly Rate are never stale
    const liveWorkers = (finance && typeof finance.fetchLiveWorkersPool === 'function')
      ? await finance.fetchLiveWorkersPool(cfg, memoryCache.workers || [])
      : await getCachedWorkers(true);

    const freshWorker = (finance && typeof finance.resolveFreshWorkerRecord === 'function')
      ? (finance.resolveFreshWorkerRecord(liveWorkers, worker, worker?.id, callerIdentity?.name || '', '', speakerPhone) || worker)
      : worker;

    const wf = freshWorker?.fields || {};
    const workerName = String(wf['Full Name'] || callerIdentity?.name || 'Field Operative').trim();
    const vendorName = String(wf['QBO Vendor Name'] || workerName).trim();
    const rawHst = explicitNoHst ? null : (wf['HST Number'] || null);

    const cleanWorkerPhone = String(
      speakerPhone ||
      wf['WhatsApp Number'] ||
      wf['Phone E164'] ||
      wf['Phone'] ||
      dispatchTarget ||
      ''
    ).replace(/\D/g, '');
    const normWorkerPhone = cleanWorkerPhone.length === 10 ? ('1' + cleanWorkerPhone) : cleanWorkerPhone;
    const replyLang = resolveCallerReplyLanguage(normWorkerPhone, freshWorker, CONFIG.detectTypedMessageLanguageIso(rawTranscript));

    // 2. Enforce Payment-Question & Small-Dollar Out-of-Pocket Receipt Guardrail (Item #18)
    const isCustomBonusOrAp = Number.isFinite(Number(customAmountCad)) && Number(customAmountCad) > 0;
    const guardCheck = isCustomBonusOrAp
      ? { blocked: false, kind: 'ALLOW' }
      : inspectPayrollMessageGuardrails(rawTranscript, normWorkerPhone);
    if (guardCheck.blocked) {
      console.log('[Payroll Guardrail] Blocked false court/bill staging for ' + workerName + ' (' + guardCheck.kind + '): "' + String(rawTranscript || '').slice(0, 140) + '"');

      if (guardCheck.kind === 'OUT_OF_POCKET_RECEIPT_CLARIFICATION') {
        const recentRcpt = guardCheck.recentReceiptContext;
        if (recentRcpt && recentRcpt.assignmentId) {
          try {
            const recs = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + recentRcpt.assignmentId + '\''));
            if (recs.length > 0) {
              const prevNotes = String(recs[0].fields?.['Notes'] || '');
              const noteAdd = ('[OUT-OF-POCKET CLARIFICATION ' + new Date().toISOString() + '] ' + workerName + ': "' + String(rawTranscript || '').slice(0, 220) + '"');
              await airtableWriteWithAutoDrop('Daily Assignments', {
                'Notes': prevNotes ? (prevNotes + '\n' + noteAdd) : noteAdd
              }, recentRcpt.assignmentId);
            }
          } catch (e) {}

          let linkedReply =
            '🧾 *Receipt Clarification Logged:* Attached your note (`"' + String(rawTranscript || '').slice(0, 110) + '"`) to your staged receipt' +
            (recentRcpt.refId ? (' `#' + recentRcpt.refId + '`') : '') +
            ' — Payroll can approve *Reimburse (Friday)* or *⚡ Reimburse Now* directly.';
          if (replyLang !== 'en') linkedReply = await translateTextToTargetLanguage(linkedReply, replyLang);
          await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, linkedReply);
          return null;
        }

        const amtBadge = guardCheck.claimedReceiptAmount ? (' ($' + Number(guardCheck.claimedReceiptAmount).toFixed(2) + ')') : '';
        let promptPhotoMsg =
          '📸 *Out-of-Pocket Receipt Needed' + amtBadge + ':* Snap and send a clear photo of the store receipt/invoice right here in WhatsApp so Titan can stage your 100% reimbursement (or *⚡ Reimburse Now* for large purchases).';
        if (replyLang !== 'en') promptPhotoMsg = await translateTextToTargetLanguage(promptPhotoMsg, replyLang);
        await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, promptPhotoMsg);
        return null;
      }

      let questionReply =
        '💬 *Payroll Note:* Approved payouts settle via *Interac e-Transfer*. To submit your time for this week, send your total hours worked (e.g., *"I worked 35 hours this week"*)' +
        (isWorkerHourlyOnlyTier(freshWorker) ? '.' : ' or completed court/turf scope (e.g., *"1 turf on Trounce Court 1"*).');
      if (replyLang !== 'en') questionReply = await translateTextToTargetLanguage(questionReply, replyLang);
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, questionReply);
      return null;
    }

    // 3. Enforce `[Hourly Only]` Scope Guard (Item #2 — Kevon protection)
    const hourlyOnlyWorker = isWorkerHourlyOnlyTier(freshWorker);
    const hourlyRate = parseCurrencyNumber(wf['Hourly Rate']) || 25;
    const flatCourtRate = parseCurrencyNumber(wf['Flat Court Rate']);
    const turfRate = parseCurrencyNumber(wf['Turf Rate']);
    const payTier = String(wf['Pay Tier'] || '').trim();
    const siteLabel = matchedSite ? getSiteDisplayName(matchedSite) : 'Week Field Operations';
    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    const compoundParsed = isCustomBonusOrAp ? null : parseCompoundSubcontractorClaim(rawTranscript, freshWorker);
    if (!isCustomBonusOrAp && hourlyOnlyWorker && submissionKind !== 'HOURS' && (!Number.isFinite(hoursClaimed) || hoursClaimed <= 0)) {
      if (!compoundParsed || compoundParsed.isHourlyOnlyMismatch || !(compoundParsed.hoursUnits > 0)) {
        let hourlyPrompt =
          '⏱️ *Hourly Rate Profile (`$' + hourlyRate.toFixed(2) + '/hr`):* Please reply with the exact number of hours you worked this week (for example: *"I worked 35 hours"*).';
        if (replyLang !== 'en') hourlyPrompt = await translateTextToTargetLanguage(hourlyPrompt, replyLang);
        await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, hourlyPrompt);
        return null;
      }
    }

    let computedSubtotal = 0;
    let rateBasisText = '';
    let descriptionText = '';
    let amountNeedsManualQuote = false;

    const resolvedHours = (Number.isFinite(hoursClaimed) && hoursClaimed > 0)
      ? Number(hoursClaimed)
      : (compoundParsed?.hoursUnits > 0 ? Number(compoundParsed.hoursUnits) : 0);

    const resolvedTurfUnits = (Number.isFinite(turfUnits) && turfUnits > 0)
      ? Number(turfUnits)
      : (compoundParsed?.turfUnits > 0 ? Number(compoundParsed.turfUnits) : 0);

    let resolvedCourtUnits = (Number.isFinite(courtUnits) && courtUnits > 0)
      ? Number(courtUnits)
      : (compoundParsed?.courtUnits > 0 ? Number(compoundParsed.courtUnits) : 0);

    if (resolvedCourtUnits === 0 && resolvedTurfUnits === 0 && resolvedHours === 0 && Number.isFinite(installUnits) && installUnits > 0) {
      if (/\bturfs?\b/i.test(String(rawTranscript || ''))) {
        return await stagePayrollPillApprovalSubmission(cfg, {
          worker: freshWorker,
          callerIdentity,
          speakerPhone,
          dispatchTarget,
          submissionKind: 'TURF_INSTALL',
          turfUnits: installUnits,
          matchedSite,
          rawTranscript
        });
      }
      resolvedCourtUnits = Number(installUnits);
    }

    const explicitDollarMatch = String(rawTranscript || '').match(/\$\s*(\d{3,5}(?:\.\d{1,2})?)/);
    const explicitDollars = explicitDollarMatch ? parseFloat(explicitDollarMatch[1]) : null;

    const basisParts = [];
    const descParts = [];

    if (isCustomBonusOrAp) {
      const cleanCustomAmt = Number(Number(customAmountCad).toFixed(2));
      computedSubtotal += cleanCustomAmt;
      basisParts.push('Approved Flat AP / Bonus Amount ($' + cleanCustomAmt.toFixed(2) + ' CAD)');
      descParts.push(customScopeLabel || 'Subcontractor Bonus / AP Payout');
    }

    if (!isCustomBonusOrAp && resolvedTurfUnits > 0 && !hourlyOnlyWorker) {
      const effectiveTurfRate = (turfRate && turfRate > 0) ? turfRate : 800;
      const turfSub = Number((resolvedTurfUnits * effectiveTurfRate).toFixed(2));
      computedSubtotal += turfSub;
      basisParts.push(resolvedTurfUnits + ' turf' + (resolvedTurfUnits === 1 ? '' : 's') + ' @ $' + effectiveTurfRate.toFixed(2) + '/turf');
      descParts.push((resolvedTurfUnits === 0.5 ? 'Half Turf Install (0.5x)' : (resolvedTurfUnits + ' Turf Install' + (resolvedTurfUnits === 1 ? '' : 's'))));
    }

    if (!isCustomBonusOrAp && resolvedCourtUnits > 0 && !hourlyOnlyWorker) {
      const unitLabel = resolvedCourtUnits === 0.5
        ? 'Half Court Install Draw (0.5x)'
        : (resolvedCourtUnits + ' Court Installation' + (resolvedCourtUnits === 1 ? '' : 's'));

      if (explicitDollars && explicitDollars >= 350 && resolvedTurfUnits === 0 && resolvedHours === 0) {
        computedSubtotal += Number(explicitDollars.toFixed(2));
        basisParts.push(unitLabel + ' ($' + explicitDollars.toFixed(2) + ' CAD requested)');
      } else if (flatCourtRate && flatCourtRate > 0) {
        const ctSub = Number((flatCourtRate * resolvedCourtUnits).toFixed(2));
        computedSubtotal += ctSub;
        basisParts.push(resolvedCourtUnits + ' court' + (resolvedCourtUnits === 1 ? '' : 's') + ' @ $' + flatCourtRate.toFixed(2) + '/court');
      } else if (payTier === 'Senior' || payTier === 'Mid' || payTier === 'Junior') {
        const tierFlat = payTier === 'Senior' ? 2000 : (payTier === 'Mid' ? 1500 : 1200);
        const ctSub = Number((tierFlat * resolvedCourtUnits).toFixed(2));
        computedSubtotal += ctSub;
        basisParts.push(resolvedCourtUnits + ' court' + (resolvedCourtUnits === 1 ? '' : 's') + ' @ $' + tierFlat.toFixed(2) + '/court (' + payTier + ')');
      } else {
        const eqHours = Number((resolvedCourtUnits * 40).toFixed(1));
        const ctSub = Number((eqHours * hourlyRate).toFixed(2));
        computedSubtotal += ctSub;
        basisParts.push(unitLabel + ' (Est. ' + eqHours + 'h eq @ $' + hourlyRate.toFixed(2) + '/hr)');
        amountNeedsManualQuote = !wf['Hourly Rate'] && !flatCourtRate;
      }
      descParts.push(unitLabel);
    }

    if (!isCustomBonusOrAp && resolvedHours > 0) {
      const hrsSub = Number((resolvedHours * hourlyRate).toFixed(2));
      computedSubtotal += hrsSub;
      basisParts.push(resolvedHours + ' hrs @ $' + hourlyRate.toFixed(2) + '/hr');
      descParts.push(
        (resolvedTurfUnits > 0 || resolvedCourtUnits > 0)
          ? (resolvedHours + ' Extra Hrs')
          : ('Weekly Hours (' + todayIso + '): ' + resolvedHours + ' hrs')
      );
    }

    computedSubtotal = Number(computedSubtotal.toFixed(2));
    if (computedSubtotal <= 0) {
      let clarifyMsg = hourlyOnlyWorker
        ? ('⏱️ Please send your hours worked this week (e.g., *"I worked 35 hours"*).')
        : ('📋 Please specify your completed hours, turf install, or court draw (e.g., *"35 hours this week"*, *"1 turf on Trounce Court 1"*, or *"half court draw"*).');
      if (replyLang !== 'en') clarifyMsg = await translateTextToTargetLanguage(clarifyMsg, replyLang);
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, clarifyMsg);
      return null;
    }

    rateBasisText = basisParts.join(' + ');
    descriptionText = (resolvedHours > 0 && resolvedTurfUnits === 0 && resolvedCourtUnits === 0)
      ? ('Weekly Hours (' + todayIso + '): ' + rateBasisText)
      : (descParts.join(' + ') + ' — ' + siteLabel);

    const DEDUP_WINDOW_MS = 15 * 60 * 1000;
    const duplicateExisting = Array.from(pendingPayrollSubmissions.values()).find(p =>
      p.status === 'PENDING' &&
      ((freshWorker?.id && p.workerId === freshWorker.id) || (normWorkerPhone && p.workerPhone === normWorkerPhone)) &&
      Math.abs(Number(p.subtotalCad || 0) - computedSubtotal) < 0.01 &&
      (Date.now() - (p.createdAtMs || 0) <= DEDUP_WINDOW_MS)
    );

    if (duplicateExisting) {
      console.log('[Payroll 15m Dedup] Merged duplicate submission from ' + workerName + ' into existing #' + duplicateExisting.subId + ' ($' + computedSubtotal.toFixed(2) + ').');
      let dupAck =
        '🧾 *Already Staged (`' + duplicateExisting.subId + '`)*\nYour request (*' + duplicateExisting.descriptionText + '* — *$' + duplicateExisting.totalAmountCad.toFixed(2) + ' CAD*) is already in the Payroll approval queue.';
      if (replyLang !== 'en') dupAck = await translateTextToTargetLanguage(dupAck, replyLang);
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, dupAck);
      return {
        subId: duplicateExisting.subId,
        subtotalCad: duplicateExisting.subtotalCad,
        totalAmountCad: duplicateExisting.totalAmountCad,
        deduplicated: true
      };
    }

    const [stagedReceiptsRaw, wtdApproved] = await Promise.all([
      (finance && typeof finance.getStagedReimbursableReceiptsForWorker === 'function')
        ? finance.getStagedReimbursableReceiptsForWorker(cfg, freshWorker, workerName, normWorkerPhone).catch(() => [])
        : Promise.resolve([]),
      getWorkerWeekToDateApprovedPayoutSummary(freshWorker, workerName)
    ]);

    const stagedReceipts = Array.isArray(stagedReceiptsRaw) ? stagedReceiptsRaw : [];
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

    const effectiveKind = (resolvedTurfUnits > 0 && resolvedCourtUnits === 0 && resolvedHours === 0)
      ? 'TURF_INSTALL'
      : ((resolvedHours > 0 && resolvedTurfUnits === 0 && resolvedCourtUnits === 0) ? 'HOURS' : submissionKind);

    pendingPayrollSubmissions.set(subId, {
      subId,
      assignmentRecordId,
      workerId: freshWorker?.id || null,
      workerRecord: freshWorker || null,
      workerName,
      vendorName,
      workerPhone: normWorkerPhone,
      workerLanguage: replyLang,
      siteId: matchedSite?.id || null,
      siteLabel,
      submissionKind: effectiveKind,
      hoursClaimed: resolvedHours || null,
      installUnits: resolvedCourtUnits || resolvedTurfUnits || null,
      turfUnits: resolvedTurfUnits || null,
      courtUnits: resolvedCourtUnits || null,
      hourlyRate,
      flatCourtRate,
      turfRate,
      payTier,
      subtotalCad: tax.subtotal,
      hstNumber: tax.hstNumber,
      hstAmount: tax.hstAmount,
      reimbursementCad: tax.reimbursement,
      reimbursementDescription: reimbDesc,
      bundledReceipts: stagedReceipts,
      totalAmountCad: tax.totalAmount,
      wtdPriorApprovedCount: wtdApproved.approvedCount || 0,
      wtdPriorApprovedCad: wtdApproved.approvedTotalCad || 0,
      rateBasisText,
      descriptionText,
      rawTranscript: String(rawTranscript || '').slice(0, 300),
      status: 'PENDING',
      createdAtMs: Date.now()
    });

    const workerTaxLine = tax.hasHst ? ('\n• *Ontario HST (13%):* $' + tax.hstAmount.toFixed(2) + ' CAD') : '';
    const workerReimbLine = tax.reimbursement > 0 ? ('\n• *Staged Receipts:* $' + tax.reimbursement.toFixed(2) + ' CAD') : '';
    let workerReceiptMsg =
      '🧾 *TITAN OS | PAYROLL REQUEST SUBMITTED (`' + subId + '`)*\n' +
      '──────────────────────────────\n' +
      ('• *Operative:* ' + workerName + '\n') +
      ('• *Item:* ' + descriptionText + '\n') +
      ('• *Basis:* ' + rateBasisText + workerTaxLine + workerReimbLine + '\n') +
      ('• *Staged Total:* *$' + tax.totalAmount.toFixed(2) + ' CAD*\n') +
      '──────────────────────────────\n' +
      '✅ Routed to *Payroll* for approval. Once approved, your PDF Self-Billing Tax Voucher will arrive right here and your Interac e-Transfer will be queued.';

    if (!stagedByExecutive) {
      if (replyLang !== 'en') {
        workerReceiptMsg = await translateTextToTargetLanguage(workerReceiptMsg, replyLang);
      }
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, workerReceiptMsg);
    }

    const hstCardLine = tax.hasHst
      ? ('\n🍁 *13% HST (' + tax.hstNumber + '):* $' + tax.hstAmount.toFixed(2) + ' CAD')
      : '\n🧾 *HST #:* Not Registered ($0.00 Tax)';
    const reimbCardLine = tax.reimbursement > 0
      ? ('\n🧾 *Bundled Receipts (100% Incl. HST):* $' + tax.reimbursement.toFixed(2) + ' CAD')
      : '';
    const activeFloat = getActiveTravelFloatForWorker(freshWorker, normWorkerPhone);
    const floatCardLine = activeFloat
      ? ('\n💰 *Active Travel Float:* $' + activeFloat.remainingCad.toFixed(2) + ' CAD remaining _(of $' + activeFloat.initialCad.toFixed(2) + ')_')
      : '';
    const wtdWarningLine = wtdApproved.summaryLine
      ? ('\n⚠️ *Already Approved Last 7d:* *' + wtdApproved.summaryLine + '*')
      : '';

    const payrollCard =
      '💳 *TITAN OS | PAYROLL PILL APPROVAL (`' + subId + '`)*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      ('👤 *Operative:* *' + workerName + '* (_' + vendorName + '_)' + (payTier ? (' [' + payTier + ']') : (hourlyOnlyWorker ? ' [Hourly Only]' : '')) + '\n') +
      ('🏟️ *Court / Scope:* ' + siteLabel + '\n') +
      ('📋 *Submission:* ' + descriptionText + '\n') +
      ('🧮 *Rate Basis:* ' + rateBasisText + hstCardLine + reimbCardLine + floatCardLine + wtdWarningLine + '\n') +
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

/**
 * Executes Payroll-pill approval with Reboot-Proof Airtable Recovery, Live HST Refresh,
 * Multi-Draw `-2` / `-3` QBO DocNumber Suffixing, Reboot-Proof Receipt Bundling & Daily
 * Assignments Closeout, `finance.createQboVendorBill`, 1-Page Native PDF Tax Voucher,
 * QBO PDF & Receipt Photo Attachment, and WhatsApp PDF Delivery.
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

    const wtdSnap = await getWorkerWeekToDateApprovedPayoutSummary(freshWorker, entry.workerName);
    const drawSeq = (wtdSnap.approvedCount || 0) + 1;
    const seqSuffix = drawSeq > 1 ? ('-' + drawSeq) : '';

    const mmdd = issueDate.slice(5).replace('-', '');
    const siteSlug = String(entry.siteLabel || 'COURT').replace(/[^A-Za-z0-9]/g, '').slice(0, 7).toUpperCase() || 'COURT';
    const nameSlug = String(entry.workerName || 'OP').replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'OP';
    const targetDocNumber = (siteSlug + '-' + nameSlug + '-' + mmdd + seqSuffix).slice(0, 21);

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

    let pdfBuffer = null;
    let signedPdfUrl = null;
    let qboPdfAttached = false;
    let workerPdfDelivered = false;
    let approverPdfDelivered = false;

    const safeVendorSlug = resolvedVendorName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'Contractor';
    const safeDocSlug = String(qboDocNumber).replace(/[^A-Za-z0-9_-]+/g, '');
    const pdfFileName = 'Invoice_' + safeVendorSlug + '_' + safeDocSlug + '.pdf';

    try {
      pdfBuffer = await resolveSubcontractorVoucherPdfBuffer({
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

      if (Buffer.isBuffer(pdfBuffer) && pdfBuffer.length > 100) {
        signedPdfUrl = await archivePayrollPdfToSupabase(cfg, pdfBuffer, pdfFileName);
        console.log('[Payroll PDF Pipeline] Generated ' + pdfFileName + ' (' + pdfBuffer.length + 'B) | Vault=' + Boolean(signedPdfUrl) + ' | QBO BillId=' + (qboBillId || 'none'));
        if (qboBillId && finance && typeof finance.attachFileToQboEntity === 'function') {
          qboPdfAttached = Boolean(await finance.attachFileToQboEntity(
            cfg,
            'Bill',
            qboBillId,
            pdfBuffer,
            pdfFileName,
            'application/pdf',
            signedPdfUrl
          ));
          console.log('[Payroll PDF QBO Attach] Bill #' + qboDocNumber + ' (ID ' + qboBillId + ') -> attached=' + qboPdfAttached);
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
    pendingPayrollSubmissions.delete(cleanSubId);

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

    if (normWorkerPhone) {
      let workerCaption =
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

      const workerLang = resolveCallerReplyLanguage(normWorkerPhone, freshWorker, null);
      if (workerLang !== 'en') {
        workerCaption = await translateTextToTargetLanguage(workerCaption, workerLang);
      }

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

/**
 * 3rd-Button `⚡ Reimburse Now` Immediate Out-of-Pocket Reimbursement Engine (`REIMB_NOW_<REF>`):
 * Posts an immediate 100% pass-through QBO Supplier Bill (`RMB-MMDD-<REF>`), attaches both the
 * receipt photo and 1-page CRA PDF Reimbursement Voucher in QBO, marks the Airtable
 * `Daily Assignments` row `Complete` (`[REIMBURSED_IMMEDIATELY]`) so Friday payroll cannot
 * double-pay it, registers `>= $150` durable tools to Airtable `Equipment`, and sends the PDF
 * voucher to Payroll & the worker.
 */
async function executeImmediateReceiptReimbursement(config, {
  expenseRef,
  approverIdentity = null,
  approverDispatchTarget = ''
}) {
  const cfg = config || CONFIG;
  try {
    const cleanRef = String(expenseRef || '').replace(/^#/, '').trim().toUpperCase();
    if (!cleanRef) return false;

    if (finance && typeof finance.handleImmediateReceiptReimbursement === 'function') {
      const delegated = await finance.handleImmediateReceiptReimbursement(cfg, cleanRef, approverIdentity, approverDispatchTarget);
      if (delegated) return true;
    }

    let receiptEntry = null;
    if (finance && finance.pendingReceiptTriages instanceof Map) {
      receiptEntry = finance.pendingReceiptTriages.get(cleanRef) || finance.pendingReceiptTriages.get('#' + cleanRef) || null;
    }

    const [openAssignments, liveWorkers, allSites] = await Promise.all([
      getCachedOpenAssignments(true),
      getCachedWorkers(true),
      getCachedSites(false)
    ]);

    const matchingDa = (Array.isArray(openAssignments) ? openAssignments : []).find(a => {
      const notes = String(a.fields?.['Notes'] || '');
      return notes.includes('#' + cleanRef) || notes.includes('[' + cleanRef + ']');
    });

    if (!receiptEntry && !matchingDa) {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        approverDispatchTarget,
        ('⚠️ Receipt `#' + cleanRef + '` was not found in active RAM or open `Daily Assignments` (it may already be reimbursed or routed to QBO Expenses).')
      );
      return true;
    }

    const daNotes = String(matchingDa?.fields?.['Notes'] || '');
    if (/\[(?:REIMBURSED_IMMEDIATELY|RECEIPT REIMBURSED|COMPANY CARD ROUTED)/i.test(daNotes) || receiptEntry?.status === 'SETTLED') {
      await whatsapp.sendWhatsAppMessage(
        cfg,
        approverDispatchTarget,
        ('ℹ️ Receipt `#' + cleanRef + '` was already settled and closed.')
      );
      return true;
    }

    const wIds = Array.isArray(matchingDa?.fields?.['Worker']) ? matchingDa.fields['Worker'] : [];
    const workerRec = receiptEntry?.workerRecord ||
      (wIds[0] ? liveWorkers.find(w => w.id === wIds[0]) : null) ||
      (receiptEntry?.workerName ? findMatchingWorkerByFuzzyName(liveWorkers, receiptEntry.workerName) : null);

    const wf = workerRec?.fields || {};
    const workerName = String(receiptEntry?.submitterName || receiptEntry?.workerName || wf['Full Name'] || daNotes.match(/Worker:\s*([^|\n]+)/i)?.[1] || 'Field Operative').trim();
    const vendorName = String(wf['QBO Vendor Name'] || workerName).trim();
    let workerPhone = String(receiptEntry?.workerPhone || wf['WhatsApp Number'] || wf['Phone E164'] || wf['Phone'] || '').replace(/\D/g, '');
    if (workerPhone.length === 10) workerPhone = '1' + workerPhone;

    const merchantName = String(
      receiptEntry?.vendorName ||
      receiptEntry?.merchant ||
      daNotes.match(/(?:Merchant|at)\s*:?\s*([^|\n($]+)/i)?.[1] ||
      'Field Supplier'
    ).trim();

    const amtMatch = daNotes.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/);
    const rawAmt = receiptEntry?.totalAmount ??
      receiptEntry?.grossTotal ??
      (amtMatch?.[1] ? parseFloat(amtMatch[1].replace(/,/g, '')) : 0);

    const currencyCode = String(receiptEntry?.currencyCode || (/\bUSD\b|US\$/i.test(daNotes) ? 'USD' : 'CAD')).toUpperCase();
    const fxRate = currencyCode === 'USD' ? (cfg.companyCards?.usdToCadFallbackRate || 1.39) : 1;
    const grossCad = Number((Number(rawAmt || 0) * fxRate).toFixed(2));
    const itemsSummary = String(receiptEntry?.itemsSummary || receiptEntry?.summary || daNotes.split('\n')[0] || merchantName).trim().slice(0, 180);
    const signedReceiptUrl = receiptEntry?.signedReceiptUrl || daNotes.match(/https?:\/\/[^\s)]+/)?.[0] || null;

    if (!Number.isFinite(grossCad) || grossCad <= 0) {
      await whatsapp.sendWhatsAppMessage(cfg, approverDispatchTarget, ('⚠️ Receipt `#' + cleanRef + '` has a $0.00 amount and cannot be reimbursed.'));
      return true;
    }

    await whatsapp.sendWhatsAppMessage(
      cfg,
      approverDispatchTarget,
      ('⚡ Posting immediate 100% pass-through QBO Supplier Bill & 1-page PDF Reimbursement Voucher for *' + workerName + '* (`#' + cleanRef + '` — *$' + grossCad.toFixed(2) + ' CAD*)...')
    );

    const issueDate = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const mmdd = issueDate.slice(5).replace('-', '');
    const docNumber = ('RMB-' + mmdd + '-' + cleanRef).slice(0, 21);
    const reimbSummary = (merchantName + ' ($' + grossCad.toFixed(2) + ' CAD' + (currencyCode === 'USD' ? (' [converted from $' + Number(rawAmt).toFixed(2) + ' USD]') : '') + ' — ' + itemsSummary.slice(0, 90) + ')');

    let qboBillId = null;
    let qboDocNumber = docNumber;
    if (finance && typeof finance.createQboVendorBill === 'function') {
      const billRes = await finance.createQboVendorBill(cfg, {
        vendorName,
        workerPhone,
        amount: grossCad,
        subtotal: 0,
        reimbursement: grossCad,
        reimbursementDescription: ('Immediate Out-of-Pocket Receipt #' + cleanRef + ': ' + reimbSummary),
        hstNumber: null,
        hstAmount: 0,
        description: ('Immediate Field Reimbursement #' + cleanRef + ' — ' + merchantName),
        memo: ('Titan OS Immediate Reimbursement (#' + cleanRef + ') — ' + workerName + ' — Excluded from Friday batch'),
        txnDate: issueDate,
        docNumber
      }).catch(err => ({ ok: false, error: err.message }));

      if (billRes && billRes.ok) {
        qboBillId = String(billRes.billId || '');
        qboDocNumber = String(billRes.docNumber || docNumber);
      }
    }

    if (qboBillId && finance && typeof finance.attachFileToQboEntity === 'function') {
      try {
        let imgBuf = receiptEntry?.mediaBuffers?.[0]?.buffer || receiptEntry?.imageBuffer || null;
        let imgMime = receiptEntry?.mediaBuffers?.[0]?.mimeType || 'image/jpeg';
        if (!imgBuf && signedReceiptUrl) {
          const imgRes = await fetchWithExponentialBackoff(signedReceiptUrl, {}, 1, 15000).catch(() => null);
          if (imgRes && imgRes.ok) {
            imgMime = String(imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
            imgBuf = Buffer.from(await imgRes.arrayBuffer());
          }
        }
        if (imgBuf && imgBuf.length > 256) {
          const ext = imgMime.includes('png') ? 'png' : 'jpg';
          await finance.attachFileToQboEntity(cfg, 'Bill', qboBillId, imgBuf, ('ImmediateReceipt_' + cleanRef + '.' + ext), imgMime, signedReceiptUrl);
        }
      } catch (attErr) {
        console.warn('[Immediate Reimb Photo Attach Warning]:', attErr.message);
      }
    }

    let pdfBuffer = null;
    let signedPdfUrl = null;
    let qboPdfAttached = false;
    const safeVendorSlug = vendorName.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 22) || 'Contractor';
    const pdfFileName = ('Reimbursement_' + safeVendorSlug + '_' + qboDocNumber + '.pdf');

    try {
      pdfBuffer = await resolveSubcontractorVoucherPdfBuffer({
        docNumber: qboDocNumber,
        billId: qboBillId || cleanRef,
        issueDate,
        vendorName,
        workerName,
        workerPhone,
        hstNumber: null,
        siteOrContext: ('Immediate Receipt #' + cleanRef + ' (' + merchantName + ')'),
        description: ('100% Out-of-Pocket Expense Reimbursement — ' + merchantName),
        rateBasis: '100% Gross Receipt Pass-Through (Incl. Merchant Tax)',
        subtotalCad: 0,
        hstAmountCad: 0,
        reimbursementCad: grossCad,
        reimbursementSummary: reimbSummary,
        isAmended: false,
        amountCad: grossCad
      });
      if (Buffer.isBuffer(pdfBuffer) && pdfBuffer.length > 100) {
        signedPdfUrl = await archivePayrollPdfToSupabase(cfg, pdfBuffer, pdfFileName);
        if (qboBillId && finance && typeof finance.attachFileToQboEntity === 'function') {
          qboPdfAttached = Boolean(await finance.attachFileToQboEntity(cfg, 'Bill', qboBillId, pdfBuffer, pdfFileName, 'application/pdf', signedPdfUrl));
          console.log('[Immediate Reimb PDF QBO Attach] Bill #' + qboDocNumber + ' (ID ' + qboBillId + ') -> attached=' + qboPdfAttached);
        }
      }
    } catch (pdfErr) {
      console.warn('[Immediate Reimb PDF Warning]:', pdfErr.message);
    }

    const sIds = Array.isArray(matchingDa?.fields?.['Sites']) ? matchingDa.fields['Sites'] : [];
    const siteRec = sIds[0] ? allSites.find(s => s.id === sIds[0]) : null;
    const toolReg = await upsertDurableToolPurchaseToEquipmentTable(cfg, {
      assetSummary: itemsSummary,
      merchantName,
      grossAmountCad: grossCad,
      purchaseDateIso: issueDate,
      receiptPhotoUrl: signedReceiptUrl,
      workerRecord: workerRec,
      workerName,
      siteRecord: siteRec
    });

    if (receiptEntry) {
      receiptEntry.status = 'SETTLED';
      receiptEntry.settledInBillId = qboBillId || qboDocNumber;
    }
    if (finance && finance.pendingReceiptTriages instanceof Map) {
      finance.pendingReceiptTriages.delete(cleanRef);
      finance.pendingReceiptTriages.delete('#' + cleanRef);
    }
    if (matchingDa?.id) {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Status': 'Complete',
        'End Time': new Date().toISOString(),
        'Notes': (
          '[REIMBURSED_IMMEDIATELY ON BILL #' + qboDocNumber + '] Approved by ' + (approverIdentity?.name || 'Payroll') +
          ' | Worker: ' + workerName + ' | Merchant: ' + merchantName +
          ' | Total Approved: $' + grossCad.toFixed(2) + ' CAD' +
          (qboBillId ? (' | QBO Bill ID #' + qboBillId) : '') +
          (toolReg?.registered ? (' | Registered to Equipment: ' + toolReg.assetTitle) : '') +
          (signedReceiptUrl ? ('\nReceipt Photo: ' + signedReceiptUrl) : '') +
          (signedPdfUrl ? ('\nVoucher PDF: ' + signedPdfUrl) : '')
        )
      }, matchingDa.id).catch(() => {});
      getCachedOpenAssignments(true).catch(() => {});
    }

    if (workerPhone) {
      const workerLang = resolveCallerReplyLanguage(workerPhone, workerRec, null);
      let workerNotice =
        '⚡ *IMMEDIATE REIMBURSEMENT APPROVED (`' + qboDocNumber + '`)*\n' +
        '──────────────────────────────\n' +
        '🏪 *Merchant:* ' + merchantName + '\n' +
        '💰 *Approved Payout:* *$' + grossCad.toFixed(2) + ' CAD* _(100% incl. tax)_\n' +
        '──────────────────────────────\n' +
        '✅ Your Interac e-Transfer is queued immediately (settled outside Friday batch so you don\'t have to wait).';
      if (workerLang !== 'en') {
        workerNotice = await translateTextToTargetLanguage(workerNotice, workerLang);
      }
      if (pdfBuffer) {
        const sentDoc = await sendPdfDocumentToWhatsAppDirect(cfg, workerPhone, pdfBuffer, pdfFileName, workerNotice, signedPdfUrl);
        if (!sentDoc?.ok) {
          await sendInternalOpsMessageWindowAware(cfg, workerPhone, {
            text: workerNotice + (signedPdfUrl ? ('\n📥 *PDF Voucher:* ' + signedPdfUrl) : ''),
            alertTitle: ('Immediate Reimbursement — $' + grossCad.toFixed(2) + ' CAD'),
            alertDetails: (merchantName + ' (' + qboDocNumber + ') — Interac e-Transfer queued now.'),
            requestedBy: 'Bounce Padel Payroll'
          });
        }
      } else {
        await sendInternalOpsMessageWindowAware(cfg, workerPhone, {
          text: workerNotice,
          alertTitle: ('Immediate Reimbursement — $' + grossCad.toFixed(2) + ' CAD'),
          alertDetails: (merchantName + ' (' + qboDocNumber + ') — Interac e-Transfer queued now.'),
          requestedBy: 'Bounce Padel Payroll'
        });
      }
    }

    const approverSummary =
      '⚡ *TITAN OS | IMMEDIATE REIMBURSEMENT POSTED (`#' + cleanRef + '`)*\n' +
      '──────────────────────────────\n' +
      ('👤 *Operative:* *' + workerName + '* (_' + vendorName + '_)\n') +
      ('🏪 *Merchant:* ' + merchantName + '\n') +
      ('📄 *QBO Bill / Voucher:* `#' + qboDocNumber + '`' + (qboBillId ? (' (ID #' + qboBillId + ')') : '') + '\n') +
      ('💰 *Immediate Payout:* *$' + grossCad.toFixed(2) + ' CAD*' + (currencyCode === 'USD' ? (' _($' + Number(rawAmt).toFixed(2) + ' USD)_') : '') + '\n') +
      ('📎 *QBO Attachments:* Receipt Photo + ' + (qboPdfAttached ? '1-Page PDF Voucher' : 'Vault Link') + '\n') +
      (toolReg?.registered ? ('🧰 *Equipment Registry:* Auto-added *' + toolReg.assetTitle + '* to Airtable `Equipment`\n') : '') +
      '🔒 *Friday Dedup Lock:* Marked `REIMBURSED_IMMEDIATELY` (excluded from Friday payroll)\n' +
      '──────────────────────────────\n' +
      ('🏦 *SEND INTERAC E-TRANSFER NOW:* *$' + grossCad.toFixed(2) + ' CAD* to *' + workerName + '*' + (workerPhone ? (' (+' + workerPhone + ')') : '') + '.');

    if (pdfBuffer) {
      const aDoc = await sendPdfDocumentToWhatsAppDirect(cfg, approverDispatchTarget, pdfBuffer, pdfFileName, approverSummary, signedPdfUrl);
      if (!aDoc?.ok) {
        await whatsapp.sendWhatsAppMessage(cfg, approverDispatchTarget, approverSummary + (signedPdfUrl ? ('\n📥 *PDF:* ' + signedPdfUrl) : ''));
      }
    } else {
      await whatsapp.sendWhatsAppMessage(cfg, approverDispatchTarget, approverSummary);
    }

    return true;
  } catch (err) {
    console.error('[executeImmediateReceiptReimbursement Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(cfg, approverDispatchTarget, ('⚠️ Immediate reimbursement failed: ' + err.message));
    return false;
  }
}

CONFIG.executeImmediateReceiptReimbursement = executeImmediateReceiptReimbursement;

/**
 * `/pending` Scrollback Orphan Sweeper:
 * Re-surfaces all untapped Payroll Pill Approval cards (`PAYXXXX`) and untapped Receipt Triage
 * cards (`#XXXX`) from RAM + open Airtable `Daily Assignments` over the last 7 days with fresh
 * 1-tap interactive buttons so buried scrollback items are never missed before Friday payroll.
 */
async function buildAndSendPendingPayrollOrphansCard(config, dispatchTarget) {
  const cfg = config || CONFIG;
  try {
    pruneExpiredPayrollSubmissions();
    const openAssignments = await getCachedOpenAssignments(true);

    for (const a of (Array.isArray(openAssignments) ? openAssignments : [])) {
      const notes = String(a.fields?.['Notes'] || '');
      const payMatch = notes.match(/\[PAYROLL PILL STAGED #(PAY[A-F0-9]{4})\]/i);
      if (payMatch && !pendingPayrollSubmissions.has(payMatch[1].toUpperCase())) {
        await recoverPayrollSubmissionFromAirtable(payMatch[1].toUpperCase());
      }
    }

    const pendingBills = Array.from(pendingPayrollSubmissions.values()).filter(p => p.status === 'PENDING');

    const openReceipts = [];
    const seenRefs = new Set();

    if (finance && finance.pendingReceiptTriages instanceof Map) {
      for (const [k, r] of finance.pendingReceiptTriages.entries()) {
        if (!r || r.status === 'SETTLED') continue;
        const ref = String(r.expenseRef || k).replace(/^#/, '').toUpperCase();
        if (!ref || seenRefs.has(ref)) continue;
        seenRefs.add(ref);
        openReceipts.push({
          ref,
          workerName: r.submitterName || r.workerName || 'Field Crew',
          merchant: r.vendorName || r.merchant || 'Merchant',
          amountCad: Number(r.totalAmount || r.grossTotal || 0),
          cardLast4: r.cardLast4 || ''
        });
      }
    }

    for (const a of (Array.isArray(openAssignments) ? openAssignments : [])) {
      const notes = String(a.fields?.['Notes'] || '');
      if (/\[(?:RECEIPT REIMBURSED|REIMBURSED_IMMEDIATELY|COMPANY CARD ROUTED)/i.test(notes)) continue;
      const rcptHit = notes.match(/\[(?:EXPENSE RECEIPT TRIAGE|RECEIPT STAGED|RECEIPT PENDING(?:\s+PAYROLL)?)[^\]]*?#([A-Z0-9]{4,6})\]/i);
      if (!rcptHit) continue;
      const ref = rcptHit[1].toUpperCase();
      if (seenRefs.has(ref)) continue;
      seenRefs.add(ref);
      const amt = notes.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/)?.[1];
      const fallbackWorker = notes.match(/\]\s*([A-Za-z][A-Za-z\s'-]{1,28}):\s*\$/)?.[1] || 'Field Crew';
      const fallbackMerch = notes.match(/\bat\s+([^—|\n]+?)(?:\s*[—|]|\n|$)/i)?.[1] || 'Merchant';
      openReceipts.push({
        ref,
        workerName: String(notes.match(/Worker:\s*([^|\n]+)/i)?.[1] || fallbackWorker).trim(),
        merchant: String(notes.match(/Merchant:\s*([^|\n($]+)/i)?.[1] || fallbackMerch).trim(),
        amountCad: amt ? parseFloat(amt.replace(/,/g, '')) : 0,
        cardLast4: String(notes.match(/\*(\d{4})\b/)?.[1] || '')
      });
    }

    if (pendingBills.length === 0 && openReceipts.length === 0) {
      return await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '✅ *TITAN OS | PENDING PAYROLL & RECEIPT SWEEP*\n──────────────────────────────\nZero untapped payroll bills or receipt triage cards in scrollback — your queue is 100% clear!'
      );
    }

    const summaryHeader =
      '📋 *TITAN OS | UNTAPPED PAYROLL & RECEIPT QUEUE*\n' +
      '──────────────────────────────\n' +
      ('• *Pending Labor / Court Bills:* *' + pendingBills.length + '*\n') +
      ('• *Untapped Expense Receipts:* *' + openReceipts.length + '*\n') +
      '──────────────────────────────\n' +
      '_Re-surfacing interactive cards below (newest first):_';
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, summaryHeader);

    for (const p of pendingBills.slice(0, 6)) {
      const card =
        '💳 *PENDING PAYROLL (`' + p.subId + '`)*\n' +
        ('👤 *' + p.workerName + '* — ' + p.descriptionText + '\n') +
        ('🧮 *Basis:* ' + p.rateBasisText + '\n') +
        ('💵 *Total:* *$' + Number(p.totalAmountCad || p.subtotalCad || 0).toFixed(2) + ' CAD*');
      await whatsapp.sendWhatsAppButtons(cfg, dispatchTarget, card, [
        { id: ('PAY_APPROVE_' + p.subId), title: 'Approve Voucher' },
        { id: ('PAY_SKIP_' + p.subId), title: 'Hold / Skip' }
      ]);
    }

    for (const r of openReceipts.slice(0, 6)) {
      const isBpcCard = r.cardLast4 && (cfg.companyCards?.verifiedLast4 || ['9840']).includes(r.cardLast4);
      const cardBadge = r.cardLast4
        ? (isBpcCard ? (' | 💳 *VERIFIED BPC VISA (*' + r.cardLast4 + ')*') : (' | Card *' + r.cardLast4))
        : '';
      const rCard =
        '🧾 *UNTAPPED RECEIPT (`#' + r.ref + '`)*\n' +
        ('👤 *' + r.workerName + '* — *' + r.merchant + '*\n') +
        ('💵 *Gross Total:* *$' + Number(r.amountCad || 0).toFixed(2) + ' CAD*' + cardBadge);
      await whatsapp.sendWhatsAppButtons(cfg, dispatchTarget, rCard, [
        { id: ('RCPT_REIMB_' + r.ref), title: 'Reimburse (Friday)' },
        { id: ('REIMB_NOW_' + r.ref), title: '⚡ Reimburse Now' },
        { id: ('RCPT_CORP_' + r.ref), title: 'Company Card → QBO' }
      ]);
    }

    return true;
  } catch (err) {
    console.error('[Pending Payroll Sweeper Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, ('⚠️ Could not sweep pending items: ' + err.message));
  }
}

CONFIG.buildAndSendPendingPayrollOrphansCard = buildAndSendPendingPayrollOrphansCard;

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
      submissionKind: reqObj?.kind || 'COURT_INSTALL',
      installUnits: reqObj?.installUnits || reqObj?.fraction || null,
      turfUnits: reqObj?.turfUnits || null,
      courtUnits: reqObj?.courtUnits || null,
      hoursClaimed: reqObj?.hoursUnits || null,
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

/**
 * `/resend-pdf [Worker Name | Bill DocNumber | QBO Bill ID]` Backfill & Re-Delivery Engine:
 * Looks up the matching QuickBooks Online `Bill` (e.g. `/resend-pdf Ranjit`,
 * `/resend-pdf FIELDOP-RANJ-1226`, or `/resend-pdf 15170`), generates a fresh 1-page
 * Self-Billing PDF Tax Voucher, attaches it directly onto the QBO Bill (`PDF Attached to QBO: Yes`),
 * sends a native PDF copy to the caller, and delivers (or stages cold-window auto-drop) to the worker.
 */
async function resendOrBackfillContractorPdfVoucher(config, rawCommand = '', allWorkers = [], dispatchTarget = '') {
  const cfg = config || CONFIG;
  try {
    const query = String(rawCommand || '')
      .replace(/^\/(?:resend-pdf|resendpdf|backfill-pdf|voucher-pdf)\b/i, '')
      .replace(/^#/, '')
      .trim();

    if (!query) {
      return await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '📄 *Usage:* `/resend-pdf [Worker Name or Bill #]`\nExamples:\n• `/resend-pdf Ranjit`\n• `/resend-pdf FIELDOP-RANJ-1226`\n• `/resend-pdf David`'
      );
    }

    if (!finance || typeof finance.qboApiRequest !== 'function') {
      return await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, '⚠️ QuickBooks Online module is unavailable.');
    }

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      '⏳ Looking up QBO Supplier Bill for *"' + query + '"* to regenerate, attach to QBO & re-deliver PDF voucher...'
    );

    const workersPool = Array.isArray(allWorkers) && allWorkers.length > 0 ? allWorkers : await getCachedWorkers(true);
    const matchedWorker = typeof findMatchingWorkerByFuzzyName === 'function'
      ? findMatchingWorkerByFuzzyName(workersPool, query)
      : null;

    const qRes = await finance.qboApiRequest(
      cfg,
      'select Id, DocNumber, TxnDate, TotalAmt, PrivateNote, VendorRef, Line from Bill orderby MetaData.CreateTime desc MAXRESULTS 80'
    );
    const bills = Array.isArray(qRes?.QueryResponse?.Bill) ? qRes.QueryResponse.Bill : [];
    const qLower = query.toLowerCase();
    const targetVendorLower = matchedWorker
      ? String(matchedWorker.fields?.['QBO Vendor Name'] || matchedWorker.fields?.['Full Name'] || '').trim().toLowerCase()
      : '';
    const targetFirstLower = matchedWorker
      ? String(matchedWorker.fields?.['Full Name'] || '').trim().split(/\s+/)[0].toLowerCase()
      : '';

    const matchedBill =
      bills.find(b => String(b?.DocNumber || '').trim().toLowerCase() === qLower) ||
      bills.find(b => String(b?.Id || '').trim() === query) ||
      bills.find(b => String(b?.DocNumber || '').trim().toLowerCase().includes(qLower) && qLower.length >= 4) ||
      (matchedWorker
        ? bills.find(b => {
            const vName = String(b?.VendorRef?.name || '').toLowerCase();
            const pNote = String(b?.PrivateNote || '').toLowerCase();
            return (targetVendorLower && vName.includes(targetVendorLower)) ||
                   (targetFirstLower && (vName.includes(targetFirstLower) || pNote.includes(targetFirstLower)));
          })
        : null) ||
      bills.find(b => String(b?.VendorRef?.name || '').toLowerCase().includes(qLower));

    if (!matchedBill) {
      return await whatsapp.sendWhatsAppMessage(
        cfg,
        dispatchTarget,
        '⚠️ Could not find a recent QBO Supplier Bill matching *"' + query + '"*.'
      );
    }

    const billId = String(matchedBill.Id || '');
    const docNumber = String(matchedBill.DocNumber || ('BILL-' + billId));
    const issueDate = String(matchedBill.TxnDate || new Date().toISOString().split('T')[0]);
    const totalAmt = Number(matchedBill.TotalAmt || 0);
    const vendorName = String(matchedBill.VendorRef?.name || matchedWorker?.fields?.['QBO Vendor Name'] || 'Subcontractor').trim();

    const resolvedWorker = matchedWorker || (typeof findMatchingWorkerByFuzzyName === 'function'
      ? findMatchingWorkerByFuzzyName(workersPool, vendorName)
      : null);
    const wf = resolvedWorker?.fields || {};
    const workerName = String(wf['Full Name'] || vendorName).trim();
    const workerPhone = normalizePhoneLookupKey(wf['WhatsApp Number'] || wf['Phone E164'] || wf['Phone'] || '');
    const rawHst = wf['HST Number'] || null;
    const cleanHst = (finance && typeof finance.normalizeHstNumber === 'function')
      ? finance.normalizeHstNumber(rawHst)
      : (rawHst ? String(rawHst).trim() : null);

    const lineDescs = (Array.isArray(matchedBill.Line) ? matchedBill.Line : [])
      .map(l => String(l?.Description || '').trim())
      .filter(Boolean);
    const descriptionText = lineDescs[0] || String(matchedBill.PrivateNote || ('Approved Supplier Bill #' + docNumber)).slice(0, 140);

    // Infer subtotal vs HST if contractor has a registered HST number and bill reflects 13% tax
    let subtotalCad = totalAmt;
    let hstAmountCad = 0;
    if (cleanHst && totalAmt > 0) {
      const impliedSub = Number((totalAmt / 1.13).toFixed(2));
      const impliedTax = Number((totalAmt - impliedSub).toFixed(2));
      subtotalCad = impliedSub;
      hstAmountCad = impliedTax;
    }

    const safeVendorSlug = vendorName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'Contractor';
    const safeDocSlug = docNumber.replace(/[^A-Za-z0-9_-]+/g, '');
    const pdfFileName = 'Invoice_' + safeVendorSlug + '_' + safeDocSlug + '.pdf';

    const pdfBuffer = await resolveSubcontractorVoucherPdfBuffer({
      docNumber,
      billId,
      issueDate,
      vendorName,
      workerName,
      workerPhone,
      hstNumber: cleanHst,
      siteOrContext: ('QBO Bill #' + docNumber),
      description: descriptionText,
      rateBasis: 'Verified QBO Supplier Bill Remittance',
      subtotalCad,
      hstAmountCad,
      reimbursementCad: 0,
      isAmended: false,
      amountCad: totalAmt
    });

    const signedPdfUrl = await archivePayrollPdfToSupabase(cfg, pdfBuffer, pdfFileName);
    let qboAttached = false;
    if (billId && finance && typeof finance.attachFileToQboEntity === 'function') {
      qboAttached = Boolean(await finance.attachFileToQboEntity(
        cfg,
        'Bill',
        billId,
        pdfBuffer,
        pdfFileName,
        'application/pdf',
        signedPdfUrl
      ));
    }

    let crewDeliveredStatus = 'No phone on file';
    if (workerPhone) {
      const workerCaption =
        '🧾 *SUBCONTRACTOR TAX VOUCHER PDF (`#' + docNumber + '`)*\n' +
        '👤 *Contractor:* ' + vendorName + '\n' +
        '💰 *Total Approved:* *$' + totalAmt.toFixed(2) + ' CAD*';
      const wSend = await sendPdfDocumentToWhatsAppDirect(cfg, workerPhone, pdfBuffer, pdfFileName, workerCaption, signedPdfUrl);
      if (wSend?.ok) {
        crewDeliveredStatus = 'Delivered (Native WhatsApp PDF)';
      } else {
        await sendInternalOpsMessageWindowAware(cfg, workerPhone, {
          text: workerCaption + (signedPdfUrl ? ('\n\n📥 *Download PDF:*\n' + signedPdfUrl) : ''),
          alertTitle: ('Tax Voucher PDF — #' + docNumber),
          alertDetails: (signedPdfUrl ? ('Download PDF: ' + signedPdfUrl) : ('Approved Total: $' + totalAmt.toFixed(2) + ' CAD')),
          requestedBy: 'Bounce Padel Payroll'
        });
        crewDeliveredStatus = wSend?.windowClosed
          ? 'Cold 24h Window — Sent Download Link + Staged PDF Auto-Drop on Reply'
          : 'Sent Fallback Link';
      }
    }

    const summaryCaption =
      '✅ *TITAN OS | PDF VOUCHER BACKFILLED & DELIVERED*\n' +
      '──────────────────────────────\n' +
      ('👤 *Contractor:* ' + vendorName + ' (' + workerName + ')\n') +
      ('📄 *QBO Bill:* `#' + docNumber + '` (ID #' + billId + ')\n') +
      ('💰 *Bill Total:* *$' + totalAmt.toFixed(2) + ' CAD*\n') +
      ('📎 *PDF Attached to QBO:* *' + (qboAttached ? 'Yes' : 'No') + '*\n') +
      ('📲 *Crew Delivery:* ' + crewDeliveredStatus);

    const callerPdf = await sendPdfDocumentToWhatsAppDirect(cfg, dispatchTarget, pdfBuffer, pdfFileName, summaryCaption, signedPdfUrl);
    if (!callerPdf?.ok) {
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, summaryCaption + (signedPdfUrl ? ('\n\n📥 *PDF:* ' + signedPdfUrl) : ''));
    }
    return true;
  } catch (err) {
    console.error('[resendOrBackfillContractorPdfVoucher Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, ('⚠️ Failed to backfill/resend PDF voucher: ' + err.message));
  }
}

CONFIG.resendOrBackfillContractorPdfVoucher = resendOrBackfillContractorPdfVoucher;

// === END OF CHUNK 13 OF 18 ===
// === START OF CHUNK 14 OF 18 ===
// ====================================================================
// 4A-CONT. FIELD BLOCKERS, RETURNABLES, MAINT TICKETS, 20M CORRECTION AUTO-CLOSER & STRICT @MENTIONS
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
      ? findMatchingSite(allSites, explicitHint, boundSite, lookupMaps, { speakerPhone, strictExplicitOnly: true }) || boundSite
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

    const bcast = await broadcastAssignableTicket(config, {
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

    const cleanSpeaker = String(speakerPhone || '').replace(/\D/g, '');
    if (cleanSpeaker && bcast?.assignmentId) {
      recentWorkerMaintenanceTickets.set(cleanSpeaker, {
        assignmentId: bcast.assignmentId,
        kind: 'BLOCKER',
        siteId: targetSite?.id || null,
        siteName: siteLabel,
        rawText: englishSummary,
        createdAtMs: Date.now()
      });
    }

    const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, CONFIG.detectTypedMessageLanguageIso(rawText));
    let confirmCard =
      '🛑 *TITAN OS | FIELD HOLD LOGGED & BROADCAST*\n──────────────────────────────\n🏟️ *Court:* ' +
      siteLabel + '\n📝 *Hold:* "' + englishSummary.slice(0, 260) +
      '"\n──────────────────────────────\n✅ Logged to ledger and broadcast to the *Supervisor* pill.';
    if (replyLang !== 'en') {
      confirmCard = await translateTextToTargetLanguage(confirmCard, replyLang);
    }

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, confirmCard);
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

// ====================================================================
// 4A-SHOP. ORILLIA SHOP MACHINERY BREAKDOWN & PRE-PAINT 3-POINT QC GATE
// ====================================================================

function detectOrilliaShopEquipmentOrPrePaintQcSignal(rawText = '', boundSite = null) {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/') || s.endsWith('?')) return null;
  if (/\b(invoice|estimate|quote|hours\s+this\s+week|subscriber)\b/i.test(s)) return null;

  // 1. Orillia Pre-Paint 3-Point QC Gate (before shipping raw steel to JFab / Bruce County)
  const hasPrePaintCue =
    /\b(?:pre[-\s]?paint(?:\s+qc|\s+check|\s+hold|\s+inspection)?|3[-\s]?point\s+qc|three[-\s]?point\s+qc|(?:before|prior\s+to)\s+(?:paint(?:ing)?|powder\s*coat|jfab)|cleared\s+for\s+(?:jfab|paint|powder\s*coat))\b/i.test(s) ||
    (/\b(?:corner\s+tabs?|tab\s+squareness|out\s+of\s+square|m12\s+(?:anchor\s+)?holes?|base\s*plate\s+holes?|weld\s+spatter|weld\s+slag)\b/i.test(s) &&
     /\b(?:crate|kit|jfab|paint|shop|orillia|factory|weld|frame|post|hold|check|qc|pass(?:ed)?)\b/i.test(s));

  if (hasPrePaintCue) {
    const hasDefectHold =
      /\b(?:hold|held|fail(?:ed)?|out\s+of\s+square|misalign(?:ed|ment)?|blocked|off\s+by|spatter|slag|re[-\s]?weld|rework|grind|not\s+ready|don'?t\s+ship|do\s+not\s+ship|fix)\b/i.test(s) &&
      !/\b(?:no\s+(?:spatter|slag|defects?|issues?)|zero\s+(?:spatter|defects?)|spatter\s+(?:cleaned|ground|dressed|cleared))\b/i.test(s);
    return {
      kind: 'ORILLIA_PRE_PAINT_QC',
      isHold: hasDefectHold,
      rawText: s
    };
  }

  // 2. Orillia Shop Machinery / Facility Breakdown (Forklift, MIG/TIG Welder, Band/Cold Saw, Drill Press, Crane, Compressor)
  const boundIsFactory = boundSite && getSiteDisplayName(boundSite).toLowerCase() === 'factory';
  const mentionsShopHeavyAsset =
    /\b(?:forklift|tow\s*motor|pallet\s*jack|mig\s*welder|tig\s*welder|welding\s+machine|welder|band\s*saw|cold\s*saw|chop\s*saw|ironworker|drill\s*press|plasma\s*cutter|overhead\s*crane|gantry\s*crane|shop\s+compressor|air\s+compressor|bay\s+door|overhead\s+door|shop\s+heater|exhaust\s+hood)\b/i.test(s);
  const mentionsShopLocation = /\b(?:orillia|harvie|at\s+the\s+(?:shop|factory)|in\s+the\s+(?:shop|factory)|fab\s+shop)\b/i.test(s) || boundIsFactory;
  const mentionsBreakdown =
    /\b(?:down|broke|broken|dead|died|leaking|hydraulic\s+leak|out\s+of\s+service|needs?\s+service|needs?\s+repair|not\s+working|stopped\s+working|jammed|tripping|fault|blown|overheating|won'?t\s+start)\b/i.test(s);

  if ((mentionsShopHeavyAsset && mentionsBreakdown) || (mentionsShopLocation && mentionsBreakdown && /\b(?:machine|equipment|saw|drill|grinder|compressor|lift|crane|welder|door)\b/i.test(s))) {
    return {
      kind: 'SHOP_EQUIPMENT_MAINTENANCE',
      rawText: s
    };
  }

  return null;
}

async function handleOrilliaShopEquipmentOrPrePaintQcFlow({
  config,
  signalObj = null,
  rawText = '',
  photoUrl = null,
  allSites = [],
  allWorkers = [],
  boundSite = null,
  lookupMaps = null,
  worker = null,
  callerIdentity = null,
  speakerPhone = '',
  dispatchTarget = ''
}) {
  const cfg = config || CONFIG;
  try {
    const sig = signalObj || detectOrilliaShopEquipmentOrPrePaintQcSignal(rawText, boundSite);
    if (!sig) return false;

    const sitesPool = Array.isArray(allSites) && allSites.length > 0 ? allSites : await getCachedSites(false);
    const workersPool = Array.isArray(allWorkers) && allWorkers.length > 0 ? allWorkers : await getCachedWorkers(false);
    const factorySite = sitesPool.find(s => getSiteDisplayName(s).toLowerCase() === 'factory') || null;
    const speaker = callerIdentity?.name || 'Orillia Shop';
    const todayIso = new Date().toISOString().split('T')[0];
    const englishNote = await translateTextToEnglish(sig.rawText || rawText);
    const replyLang = resolveCallerReplyLanguage(speakerPhone || dispatchTarget, worker, CONFIG.detectTypedMessageLanguageIso(rawText));

    if (sig.kind === 'SHOP_EQUIPMENT_MAINTENANCE') {
      let matchedEquip = null;
      try {
        const equipRecords = (inventory && typeof inventory.refreshEquipmentCache === 'function')
          ? await inventory.refreshEquipmentCache(cfg, true)
          : await fetchAllAirtableRecords('Equipment');

        const lowerNote = englishNote.toLowerCase();
        for (const eq of (Array.isArray(equipRecords) ? equipRecords : [])) {
          const aName = String(eq?.fields?.['Asset Name'] || eq?.fields?.['Name'] || '').trim();
          if (!aName) continue;
          const aTokens = aName.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t.length >= 4);
          if (lowerNote.includes(aName.toLowerCase()) || aTokens.some(tok => lowerNote.includes(tok))) {
            matchedEquip = eq;
            break;
          }
        }

        if (matchedEquip?.id) {
          const prevEqNotes = String(matchedEquip.fields?.['Notes'] || matchedEquip.fields?.['Last Note'] || '');
          const eqStamp = '[SHOP BREAKDOWN ' + todayIso + '] ' + speaker + ': "' + englishNote.slice(0, 220) + '"' + (photoUrl ? (' | Photo: ' + photoUrl) : '');
          await airtableWriteWithAutoDrop('Equipment', {
            'Status': 'Needs Service',
            'Notes': prevEqNotes ? (eqStamp + '\n' + prevEqNotes.slice(0, 700)) : eqStamp
          }, matchedEquip.id).catch(() => {});
          if (inventory && typeof inventory.refreshEquipmentCache === 'function') {
            inventory.refreshEquipmentCache(cfg, true).catch(() => {});
          }
        }
      } catch (eqErr) {
        console.warn('[Shop Equipment Lookup Warning]:', eqErr.message);
      }

      const equipLabel = matchedEquip
        ? String(matchedEquip.fields?.['Asset Name'] || matchedEquip.fields?.['Name']).trim()
        : 'Orillia Shop Machinery';

      const daPayload = {
        'Assignment Type': 'Service',
        'Task Category': 'Shop QA / Fabrication',
        'Date': todayIso,
        'Status': 'Open',
        'Priority': 'High',
        'Notes': (
          '[SHOP_EQUIPMENT_MAINTENANCE] ' + speaker + ' @ Factory (Orillia) — ' + equipLabel + ': "' +
          englishNote.slice(0, 260) + '"' + (photoUrl ? ('\nPhoto: ' + photoUrl) : '')
        )
      };
      if (factorySite?.id) daPayload['Sites'] = [factorySite.id];
      if (worker?.id) daPayload['Worker'] = [worker.id];

      const createdDa = await airtableWriteWithAutoDrop('Daily Assignments', daPayload).catch(() => null);
      getCachedOpenAssignments(true).catch(() => {});

      if (cfg?.supabase?.url && cfg?.supabase?.serviceRoleKey) {
        fetch(cfg.supabase.url + '/rest/v1/' + cfg.supabase.tableDarkMatter, {
          method: 'POST',
          headers: {
            'apikey': cfg.supabase.serviceRoleKey,
            'Authorization': 'Bearer ' + cfg.supabase.serviceRoleKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            site_name: 'Factory (Orillia)',
            raw_text: ('[SHOP_EQUIPMENT_MAINTENANCE] ' + speaker + ': ' + englishNote.slice(0, 450)),
            distilled_context: ('[SHOP_EQUIPMENT_MAINTENANCE] Orillia shop asset (' + equipLabel + ') flagged Needs Service: ' + englishNote.slice(0, 240))
          })
        }).catch(() => {});
      }

      await broadcastAssignableTicket(cfg, {
        existingAssignmentId: createdDa?.record?.id || null,
        assignmentType: 'Service',
        taskCategory: 'Shop QA / Fabrication',
        scheduledDate: todayIso,
        priority: 'High',
        site: factorySite,
        allWorkers: workersPool,
        title: ('Orillia Shop Machinery Hold — ' + equipLabel),
        summary: (
          speaker + ' reported: "' + englishNote.slice(0, 240) + '"' +
          (matchedEquip ? ('\n🔴 Airtable `Equipment` -> *' + equipLabel + '* set to `Needs Service`.') : '')
        ),
        requesterLabel: speaker,
        photoUrl,
        excludePhone: speakerPhone,
        extraRolePills: ['fabrication', 'warehouse', 'logistics']
      });

      let ack =
        '🏭 *TITAN OS | ORILLIA SHOP EQUIPMENT HOLD*\n' +
        '──────────────────────────────\n' +
        ('• *Asset:* *' + equipLabel + '*' + (matchedEquip ? ' _(Airtable `Equipment` -> `Needs Service`)_' : '') + '\n') +
        '• *Facility:* Factory (169 Harvie Settlement Rd, Orillia)\n' +
        ('• *Issue:* "' + englishNote.slice(0, 200) + '"\n') +
        '──────────────────────────────\n' +
        '✅ Escalated to *Fabrication*, *Warehouse*, *Supervisor*, and *Executive* (customer court ledgers untouched).';
      if (replyLang !== 'en') ack = await translateTextToTargetLanguage(ack, replyLang);
      await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, ack);
      return true;
    }

    // 2. Orillia Pre-Paint 3-Point QC Gate (before shipping raw steel to JFab / Bruce County)
    const strippedCourtQuery = englishNote
      .replace(/\b(?:orillia|factory|harvie|jfab|pre[-\s]?paint|qc|corner\s+tabs?|m12|anchor\s+holes?|weld\s+spatter|slag)\b/gi, ' ')
      .trim();
    const customerOnlySites = sitesPool.filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s));
    const referencedCourt = findMatchingSite(customerOnlySites, strippedCourtQuery, null, lookupMaps, {
      speakerPhone,
      strictExplicitOnly: true
    });
    const kitOrCourtLabel = referencedCourt ? getSiteDisplayName(referencedCourt) : 'Orillia Raw Steel Crate';

    const tagHeader = sig.isHold
      ? '[JFAB CRATE GATE / ORILLIA PRE-PAINT HOLD]'
      : '[ORILLIA PRE-PAINT QC PASSED]';

    const daQcPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Shop QA / Fabrication',
      'Date': todayIso,
      'Status': sig.isHold ? 'Open' : 'Complete',
      'Priority': sig.isHold ? 'High' : 'Normal',
      'Notes': (
        tagHeader + ' ' + speaker + ' @ Factory (Orillia) — Kit/Court: ' + kitOrCourtLabel +
        ' | 3-Point Pre-Paint Check (Corner Tabs / M12 Anchor Holes / Weld Spatter): "' +
        englishNote.slice(0, 260) + '"' + (photoUrl ? ('\nPhoto: ' + photoUrl) : '')
      )
    };
    if (referencedCourt?.id) daQcPayload['Sites'] = [referencedCourt.id];
    else if (factorySite?.id) daQcPayload['Sites'] = [factorySite.id];
    if (worker?.id) daQcPayload['Worker'] = [worker.id];

    const createdQc = await airtableWriteWithAutoDrop('Daily Assignments', daQcPayload).catch(() => null);
    getCachedOpenAssignments(true).catch(() => {});

    if (sig.isHold) {
      await broadcastAssignableTicket(cfg, {
        existingAssignmentId: createdQc?.record?.id || null,
        assignmentType: 'Service',
        taskCategory: 'Shop QA / Fabrication',
        scheduledDate: todayIso,
        priority: 'High',
        site: referencedCourt || factorySite,
        allWorkers: workersPool,
        title: ('Orillia Pre-Paint QC HOLD — ' + kitOrCourtLabel),
        summary: (
          '🛑 Hold shipment to JFab Powder Coat until resolved:\n"' + englishNote.slice(0, 240) + '"\n' +
          '_Upstream shop catch credited (~$525 field-stall avoided)._'
        ),
        requesterLabel: speaker,
        photoUrl,
        excludePhone: speakerPhone,
        extraRolePills: ['fabrication', 'logistics', 'warehouse']
      });
    } else {
      await notifyRolePillAdditive(
        cfg,
        workersPool,
        ['fabrication', 'logistics', 'executive'],
        (
          '🟢 *ORILLIA PRE-PAINT 3-POINT QC CLEARED*\n' +
          '──────────────────────────────\n' +
          '📦 *Kit / Court:* *' + kitOrCourtLabel + '*\n' +
          '👤 *Cleared By:* ' + speaker + '\n' +
          '✅ Corner Tabs Square · M12 Anchor Holes Clear · Weld Spatter Dressed\n' +
          '🚛 *Cleared to load for JFab Powder Coat.*'
        ),
        [speakerPhone],
        {
          alertTitle: ('Pre-Paint QC Cleared — ' + kitOrCourtLabel),
          alertDetails: (speaker + ' cleared ' + kitOrCourtLabel + ' for JFab paint transport.'),
          requestedBy: speaker
        }
      );
    }

    let qcReply = sig.isHold
      ? (
          '🛑 *TITAN OS | ORILLIA PRE-PAINT QC HOLD*\n' +
          '──────────────────────────────\n' +
          '📦 *Kit / Court:* *' + kitOrCourtLabel + '*\n' +
          '🔍 *Finding:* "' + englishNote.slice(0, 220) + '"\n' +
          '──────────────────────────────\n' +
          '🛡️ Crate held at Orillia before JFab powder coat — Fabrication & Logistics notified (credited as an upstream shop save).'
        )
      : (
          '🟢 *TITAN OS | ORILLIA PRE-PAINT 3-POINT QC PASSED*\n' +
          '──────────────────────────────\n' +
          '📦 *Kit / Court:* *' + kitOrCourtLabel + '*\n' +
          '✅ Corner Tabs · M12 Anchor Holes · Weld Spatter Verified\n' +
          '🚛 Cleared for JFab powder-coat dispatch.'
        );
    if (replyLang !== 'en') qcReply = await translateTextToTargetLanguage(qcReply, replyLang);
    await whatsapp.sendWhatsAppMessage(cfg, dispatchTarget, qcReply);
    return true;
  } catch (err) {
    console.warn('[Orillia Shop / Pre-Paint QC Flow Warning]:', err.message);
    return false;
  }
}

CONFIG.detectOrilliaShopEquipmentOrPrePaintQcSignal = detectOrilliaShopEquipmentOrPrePaintQcSignal;
CONFIG.handleOrilliaShopEquipmentOrPrePaintQcFlow = handleOrilliaShopEquipmentOrPrePaintQcFlow;

async function handleMaintenanceTicketCreation(config, triage, rawText, allSites, boundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM) {
  try {
    // Guard 0: Orillia Shop Machinery Breakdown or Pre-Paint 3-Point QC -> route to Shop QA / Equipment instead of customer courts
    const shopSignal = detectOrilliaShopEquipmentOrPrePaintQcSignal(rawText, boundSite);
    if (shopSignal) {
      return await handleOrilliaShopEquipmentOrPrePaintQcFlow({
        config,
        signalObj: shopSignal,
        rawText,
        allSites,
        allWorkers: memoryCache.workers || [],
        boundSite,
        lookupMaps,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
    }

    // Guard 1: Do not spawn maintenance tickets from post-receipt explanations or broken-tool notes
    if (isReceiptOrReturnSlipClarificationNotDispatch(rawText, speakerPhone)) {
      return await dM(
        dispatchTarget,
        '🧾 *Receipt Clarification Noted:* Attached your note to your recent receipt — no maintenance ticket created.'
      );
    }

    const explicitHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? triage.referenced_site_name
      : null;
    const targetSite = explicitHint
      ? findMatchingSite(allSites, explicitHint, boundSite, lookupMaps, { speakerPhone, strictExplicitOnly: true }) || boundSite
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

    const cleanSpeaker = String(speakerPhone || '').replace(/\D/g, '');
    if (cleanSpeaker && createdId) {
      recentWorkerMaintenanceTickets.set(cleanSpeaker, {
        assignmentId: createdId,
        kind: 'MAINTENANCE',
        siteId: targetSite?.id || null,
        siteName,
        rawText: englishScope,
        createdAtMs: Date.now()
      });
    }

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

    const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, CONFIG.detectTypedMessageLanguageIso(rawText));
    let ticketCard =
      '🛠️ *TITAN OS | MAINTENANCE TICKET LOGGED*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Site:* ' + (siteName) + '\n') +
      ('📅 *Scheduled:* ' + (scheduledDate) + '\n') +
      ('🔧 *Scope:* ' + (englishScope.slice(0, 240)) + '\n') +
      ('📋 *Status:* ' + (isOnSiteNow ? ('In Progress (' + callerIdentity.name + ' — Auto-Started On-Site)') : 'Open (Broadcast to Supervisor Pill)') + '\n') +
      '──────────────────────────────\n' +
      '✅ Synced to `Daily Assignments`.\n_Created by mistake? Reply `"Cancel ticket"` or `"Correction: ..."` within 20 minutes to auto-close._';
    if (replyLang !== 'en') {
      ticketCard = await translateTextToTargetLanguage(ticketCard, replyLang);
    }

    return await dM(dispatchTarget, ticketCard);
  } catch (err) {
    console.error('[Maintenance Ticket Creation Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Failed to create maintenance ticket: ' + (err.message)));
  }
}

/**
 * 20-Minute Stray-Ticket "Correction:" & "Cancel Ticket" Auto-Closer:
 * When a caller sends a follow-up starting with `"Correction:"`, `"Ignore that ticket"`,
 * `"Cancel that ticket"`, `"Disregard last ticket"`, or `"Wrong ticket"` within 20 minutes
 * of an accidentally generated Maintenance, Logistics, or Blocker ticket:
 * 1. Automatically marks the stray `Daily Assignments` row `Cancelled` in Airtable.
 * 2. Purges its RAM swarm/broadcast tracker and notifies any notified peers to stand down.
 * 3. If the message carries a replacement instruction after `"Correction:"` (e.g.
 *    `"Correction: @alexia did you get the e-transfer?"`), returns `continueWithCleanedText`
 *    so the router immediately executes their real intended message in the same turn!
 */
function detectRecentStrayTicketCorrection(rawText = '', speakerPhone = '') {
  const s = String(rawText || '').trim();
  if (!s || s.startsWith('/')) return null;

  const cleanSpeaker = String(speakerPhone || '').replace(/\D/g, '');
  const recent = cleanSpeaker ? recentWorkerMaintenanceTickets.get(cleanSpeaker) : null;
  const hasFreshTicket = Boolean(recent && (Date.now() - (recent.createdAtMs || 0) <= STRAY_TICKET_CORRECTION_TTL_MS));

  const correctionPrefixMatch = s.match(/^(?:correction|my\s+bad[,\s]+meant|sorry[,\s]+meant|oops[,\s]+meant)\s*[:\-–—]?\s*(.+)$/i);
  if (correctionPrefixMatch && hasFreshTicket) {
    return {
      recentTicket: recent,
      pureCancelOnly: false,
      followUpText: String(correctionPrefixMatch[1] || '').trim()
    };
  }

  const explicitCancelMatch =
    /^(?:cancel|delete|close|void|ignore|disregard)\s+(?:that|the|my|last|previous)\s+(?:maintenance\s+|dispatch\s+|logistics\s+)?(?:ticket|request|run|alert|hold)\b/i.test(s) ||
    /^(?:that\s+was\s+not\s+a\s+ticket|didn'?t\s+mean\s+to\s+(?:open|create|log)\s+a\s+ticket|wrong\s+ticket)\b/i.test(s);

  if (explicitCancelMatch && hasFreshTicket) {
    return {
      recentTicket: recent,
      pureCancelOnly: true,
      followUpText: ''
    };
  }

  return null;
}

async function autoCloseRecentStrayTicket(config, correctionObj, callerIdentity, speakerPhone, dispatchTarget) {
  const cfg = config || CONFIG;
  try {
    const cleanSpeaker = String(speakerPhone || '').replace(/\D/g, '');
    const ticket = correctionObj?.recentTicket;
    if (!ticket?.assignmentId) return { closed: false };

    recentWorkerMaintenanceTickets.delete(cleanSpeaker);
    const assignmentId = ticket.assignmentId;
    const nowIso = new Date().toISOString();

    if (!assignmentId.startsWith('tmp_')) {
      await airtableWriteWithAutoDrop('Daily Assignments', {
        'Status': 'Cancelled',
        'End Time': nowIso,
        'Notes': (
          '[AUTO-CLOSED STRAY TICKET ' + nowIso + '] Cancelled via 20m Correction Guard by ' +
          (callerIdentity?.name || 'Caller') + '.\nOriginal Scope: ' + (ticket.rawText || '')
        )
      }, assignmentId).catch(() => {});
      getCachedOpenAssignments(true).catch(() => {});
    }

    // Notify any peers who received the accidental broadcast to stand down
    const bcastTracker = activeAssignmentBroadcasts.get(assignmentId);
    const swarmTracker = activeLogisticsSwarms.get(assignmentId);
    activeAssignmentBroadcasts.delete(assignmentId);
    activeLogisticsSwarms.delete(assignmentId);

    const peerPhones = [
      ...(Array.isArray(bcastTracker?.targetPhones) ? bcastTracker.targetPhones : []),
      ...(Array.isArray(swarmTracker?.targetPhones) ? swarmTracker.targetPhones : [])
    ];

    const uniquePeers = [...new Set(peerPhones)];
    for (const peer of uniquePeers) {
      if (peer === cleanSpeaker || peer === dispatchTarget) continue;
      await sendInternalOpsMessageWindowAware(cfg, peer, {
        text: ('🗑️ *Ticket Cancelled (' + (ticket.siteName || 'Field') + '):* ' + (callerIdentity?.name || 'Caller') + ' retracted accidental ticket (`"' + String(ticket.rawText || '').slice(0, 90) + '"`). Stand down.'),
        alertTitle: ('Ticket Cancelled — ' + (ticket.siteName || 'Bounce Padel')),
        alertDetails: ((callerIdentity?.name || 'Caller') + ' cancelled accidental ticket — stand down.'),
        requestedBy: callerIdentity?.name || 'Titan OS'
      }).catch(() => {});
    }

    await whatsapp.sendWhatsAppMessage(
      cfg,
      dispatchTarget,
      ('🗑️ *Stray Ticket Auto-Closed:* Cancelled accidental `' + (ticket.kind || 'MAINTENANCE') + '` ticket on *' + (ticket.siteName || 'Daily Assignments') + '*.')
    );

    return {
      closed: true,
      continueWithCleanedText: (!correctionObj.pureCancelOnly && correctionObj.followUpText) ? correctionObj.followUpText : null
    };
  } catch (err) {
    console.warn('[Stray Ticket Auto-Closer Warning]:', err.message);
    return { closed: false };
  }
}

CONFIG.detectRecentStrayTicketCorrection = detectRecentStrayTicketCorrection;
CONFIG.autoCloseRecentStrayTicket = autoCloseRecentStrayTicket;

/**
 * Hardened Ambient `@mention` Router:
 * 1. Matches `@handle` against active `Workers` FIRST using `findMatchingWorkerByFuzzyName`
 *    (supporting exact name, >=3-char prefix `@alex` -> `Alexia`, `@ranj` -> `Ranjit`,
 *    phonetic normalization, and Levenshtein distance <= 2 `@alecia` -> `Alexia`).
 * 2. Supports `@factory`, `@orillia`, and `@shop` to log directly onto `Factory` and notify Fabrication/Warehouse pills.
 * 3. Falls back to `@site` ONLY with `strictExplicitOnly: true` AND only when the `@handle`
 *    contains a court digit or matches a true distinctive venue stem (len >= 5), preventing
 *    person-name typos from ever falling through into `Court 11` or `Mary's Padel Court`.
 * 4. If an `@handle` matches neither a worker nor an explicit court, returns a safe 1-line
 *    clarification prompt (`handled: true`) so the message NEVER leaks into Maintenance Ticket creation!
 */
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
    // Ignore email addresses (e.g. name@domain.com) unless there is also a standalone @handle
    if (/[a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}/.test(s) && !/(?:^|\s)@[A-Za-z0-9]/.test(s)) {
      return { handled: false };
    }

    const mentionMatch = s.match(/(?:^|\s)@([A-Za-z0-9][A-Za-z0-9_-]{1,30})\b/);
    if (!mentionMatch) return { handled: false };

    const handleRaw = mentionMatch[1].trim();
    const messageBody = s.replace(mentionMatch[0], ' ').replace(/^[\s,:\-–—]+/, '').replace(/\s+/g, ' ').trim();
    if (!messageBody) return { handled: false };

    const botDigits = String(config?.meta?.botPhoneNumber || '12892217329').replace(/\D/g, '');

    // 1. Worker Resolution First (Exact, >=3-char Prefix, Phonetic, Levenshtein <= 2)
    const matchedWorker = findMatchingWorkerByFuzzyName(allWorkers, handleRaw);

    if (matchedWorker) {
      const wDigits = normalizePhoneLookupKey(
        matchedWorker.fields['WhatsApp Number'] ||
        matchedWorker.fields['Phone E164'] ||
        matchedWorker.fields['Phone'] ||
        matchedWorker.fields['Mobile'] ||
        ''
      );

      if (wDigits && wDigits !== botDigits) {
        const wName = String(matchedWorker.fields['Full Name'] || handleRaw).trim();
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
        return { handled: true, targetType: 'WORKER', targetName: wName };
      }
    }

    // 1B. Orillia Factory / Shop Handle (`@factory`, `@orillia`, `@shop`) -> log to Factory & relay to Fabrication + Warehouse pills
    if (/^(?:factory|orillia|shop|fabshop)$/i.test(handleRaw)) {
      const factorySite = (allSites || []).find(st => getSiteDisplayName(st).toLowerCase() === 'factory') || null;
      if (factorySite?.id) {
        const prevNote = String(factorySite.fields?.['Last Note'] || '');
        const stamp = ('[ORILLIA SHOP NOTE] ' + callerIdentity.name + ': "' + messageBody + '"');
        await airtableWriteWithAutoDrop('Sites', {
          'Last Note': prevNote ? (stamp + '\n' + prevNote.slice(0, 750)) : stamp
        }, factorySite.id).catch(() => {});
      }
      const notifiedShop = await notifyRolePillAdditive(
        config,
        allWorkers,
        ['fabrication', 'warehouse', 'logistics'],
        ('🏭 *ORILLIA FACTORY NOTE* _(from ' + callerIdentity.name + ')_\n──────────────────────────────\n"' + messageBody + '"'),
        [speakerPhone],
        {
          alertTitle: 'Orillia Factory Note',
          alertDetails: messageBody,
          requestedBy: callerIdentity.name
        }
      );
      await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('✅ Logged note to *Factory (Orillia)*' + (notifiedShop.length > 0 ? (' & notified shop team (' + notifiedShop.join(', ') + ')') : '') + '.')
      );
      return { handled: true, targetType: 'FACTORY', targetName: 'Factory (Orillia)' };
    }

    // 2. Strict Explicit Court Handle Check (only if handle has digits/separators or >=5-char exact venue stem)
    const hasCourtShape = /\d|[_-]/.test(handleRaw) || handleRaw.length >= 5;
    let matchedSite = null;
    if (hasCourtShape) {
      const spacedHandle = handleRaw.replace(/([a-zA-Z])(\d)/g, '$1 $2').replace(/[_-]+/g, ' ');
      const customerSites = (allSites || []).filter(
        st => !isExecutiveOrOperationalSite(st) && !isArchivedOrLostSite(st) && Boolean(String(st.fields?.['Site Name'] || '').trim())
      );
      const candidateSite = findMatchingSite(customerSites, spacedHandle, null, lookupMaps, {
        strictExplicitOnly: true
      });
      // Extra guard: verify the handle's primary letters actually appear in the matched court's display name
      if (candidateSite) {
        const handleAlpha = handleRaw.toLowerCase().replace(/[^a-z]/g, '');
        const dispLower = getSiteDisplayName(candidateSite).toLowerCase().replace(/[^a-z]/g, '');
        if (handleAlpha.length >= 4 && (dispLower.includes(handleAlpha.slice(0, 4)) || levenshteinDistance(handleAlpha, dispLower.slice(0, handleAlpha.length)) <= 1)) {
          matchedSite = candidateSite;
        }
      }
    }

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
        const wDigits = normalizePhoneLookupKey(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || '');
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
      return { handled: true, targetType: 'SITE', targetName: siteName };
    }

    // 3. Unmatched `@handle` Safety Net: Never leak an `@mention` into Maintenance Ticket creation!
    const rosterSample = (allWorkers || [])
      .filter(w => w?.fields && w.fields['Active'] !== false)
      .map(w => String(w.fields['Full Name'] || '').trim().split(/\s+/)[0])
      .filter(Boolean)
      .slice(0, 10)
      .join(', ');

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('⚠️ Could not match `@' + handleRaw + '` to an active teammate or court (no ticket was created).\n' +
       (rosterSample ? ('_Active teammates: ' + rosterSample + '_') : '_Check the spelling after `@` and resend._'))
    );
    return { handled: true, unmatchedHandle: handleRaw };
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
      ? findMatchingSite(allSites, explicitRef, null, lookupMaps, { strictExplicitOnly: true })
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
// === END OF CHUNK 14 OF 18 ===
// === START OF CHUNK 15 OF 18 ===
// ====================================================================
// 4C-1. WEBHOOK SUB-CONTROLLERS: INTERACTIVE, LOCATION PIN, RECEIPT FORENSICS & MEDIA BURST
// ====================================================================

function pruneExpiredReceiptFingerprints() {
  const now = Date.now();
  for (const [k, v] of recentReceiptFingerprints.entries()) {
    if (now - (v.createdAtMs || 0) > RECEIPT_FINGERPRINT_TTL_MS) {
      recentReceiptFingerprints.delete(k);
    }
  }
}

/**
 * Lightweight pre-finance forensic inspection of a receipt image buffer:
 * Extracts merchant, city/province, gross total, currency (CAD vs. USD), strictly anchored
 * payment card last-4 (ONLY next to VISA/MC/AMEX/DEBIT/ACCT/CARD/AUTH/CHIP/AID — never
 * store #, invoice #, or phone digits!), hotel folio # & room #, return-slip status,
 * and line-item summary for `$0.00` archiving, 24h folio dedup, cross-city drift, and
 * `>= $150` durable power-tool registration.
 */
async function extractPreScreenReceiptForensics(config, firstItem, combinedCaptions = '') {
  const cfg = config || CONFIG;
  if (!cfg?.gemini?.apiKey || !firstItem) return null;
  try {
    const mediaPart = buildGeminiMediaPart(firstItem);
    if (!mediaPart) return null;

    const prompt =
      'Perform strict forensic OCR on this paper or digital receipt/folio/return slip.\n' +
      (combinedCaptions ? ('Worker Caption: "' + combinedCaptions + '"\n') : '') +
      'Return STRICTLY JSON:\n' +
      '{\n' +
      '  "merchant_name": "Merchant / Hotel / Store Name",\n' +
      '  "merchant_city": "City and Province/State if visible on header, else null",\n' +
      '  "gross_total": 0.00,\n' +
      '  "is_zero_or_return_slip": false,\n' +
      '  "currency_code": "CAD",\n' +
      '  "card_tender_last4": null,\n' +
      '  "hotel_folio_number": null,\n' +
      '  "hotel_room_number": null,\n' +
      '  "txn_date_iso": null,\n' +
      '  "items_summary": "concise summary of purchased items or room stay"\n' +
      '}\n' +
      'STRICT ACCOUNTING RULES:\n' +
      '1. `card_tender_last4`: Extract 4 digits ONLY if printed on a payment card tender line explicitly anchored next to VISA, MASTERCARD, MC, AMEX, DEBIT, INTERAC, CARD, ACCT, AUTH, CHIP, or ****/XXXX. NEVER extract store numbers, phone numbers, postal codes, cashier IDs, or invoice/folio numbers into `card_tender_last4`!\n' +
      '2. `is_zero_or_return_slip`: Set `true` if total is $0.00, negative/refund, or header says RETURN SLIP / EXCHANGE / VOID / CUSTOMER COPY $0.00.\n' +
      '3. `currency_code`: Output "USD" ONLY if US$, USD, or a US state/ZIP address is printed; otherwise "CAD".';

    const res = await callGeminiResilient(cfg, {
      contents: [{ role: 'user', parts: [{ text: prompt }, mediaPart] }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (!res || !res.ok) return null;
    const data = await res.json();
    const rawTxt = (data.candidates?.[0]?.content?.parts?.[0]?.text || '{}').trim();
    const parsed = JSON.parse(stripServerJsonFences(rawTxt));

    const cleanLast4 = parsed.card_tender_last4
      ? String(parsed.card_tender_last4).replace(/\D/g, '').slice(-4)
      : '';
    parsed.card_tender_last4 = cleanLast4.length === 4 ? cleanLast4 : null;
    parsed.gross_total = Number.isFinite(Number(parsed.gross_total)) ? Number(parsed.gross_total) : 0;
    parsed.currency_code = String(parsed.currency_code || 'CAD').trim().toUpperCase() === 'USD' ? 'USD' : 'CAD';
    return parsed;
  } catch (err) {
    console.warn('[Receipt Pre-Screen OCR Fallback]:', err.message);
    return null;
  }
}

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

  // 0-JOY. Proactive `/joy` Broadcast Staged Preview Actions (`JOY_BCAST_SEND` | `JOY_BCAST_EDIT` | `JOY_BCAST_CANCEL`)
  if (
    interactiveButtonId === 'JOY_BCAST_SEND' ||
    interactiveButtonId === 'JOY_BCAST_EDIT' ||
    interactiveButtonId === 'JOY_BCAST_CANCEL'
  ) {
    await executeProactiveJoyBroadcastAction({
      config: CONFIG,
      actionId: interactiveButtonId,
      speakerPhone,
      dispatchTarget,
      callerIdentity
    });
    return true;
  }

  // 0A. 1-Tap `🔄 Wrong Court? Switch` Prompt Opener (`SWITCH_SWEEP_<KEY>`)
  if (interactiveButtonId.startsWith('SWITCH_SWEEP_')) {
    const sweepKey = interactiveButtonId.replace('SWITCH_SWEEP_', '').trim();
    const cleanSpeaker = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
    const snap = recentLoggedSweepsByPhone.get(sweepKey) || recentLoggedSweepsByPhone.get(cleanSpeaker) || null;

    const activePool = (Array.isArray(allSites) ? allSites : []).filter(s => {
      if (isExecutiveOrOperationalSite(s) || isArchivedOrLostSite(s) || !String(s.fields?.['Site Name'] || '').trim()) return false;
      if (snap?.siteId && s.id === snap.siteId) return false;
      const status = String(s.fields?.['Site Status'] || '').toUpperCase();
      return status !== 'WINTERIZED_CLOSED';
    });

    // Prioritize sibling courts at the same venue first, then active installations
    const oldSiteObj = snap?.siteId ? allSites.find(s => s.id === snap.siteId) : null;
    const oldVenue = oldSiteObj ? deriveVenueGroupName(oldSiteObj).toLowerCase() : '';
    activePool.sort((a, b) => {
      const aSib = oldVenue && deriveVenueGroupName(a).toLowerCase() === oldVenue ? 1 : 0;
      const bSib = oldVenue && deriveVenueGroupName(b).toLowerCase() === oldVenue ? 1 : 0;
      if (aSib !== bSib) return bSib - aSib;
      const aInst = String(a.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION' ? 1 : 0;
      const bInst = String(b.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION' ? 1 : 0;
      if (aInst !== bInst) return bInst - aInst;
      return getSiteDisplayName(a).localeCompare(getSiteDisplayName(b), undefined, { numeric: true, sensitivity: 'base' });
    });

    const topChoices = activePool.slice(0, 10);
    if (topChoices.length === 0) {
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        '🏟️ Reply with *"Switch to [Court Name]"* (or drop a 📍 Location Pin at your court) and Titan will move that update immediately.'
      );
      return true;
    }

    const promptHdr =
      '🔄 *Move Update From ' + (snap?.siteName || 'Current Court') + '*\n' +
      'Select the correct court below (or reply/voice *"Switch to [Court Name]"*):';

    if (topChoices.length <= 3) {
      const btns = topChoices.map(s => ({
        id: ('MOVE_SWEEP_TO_' + s.id + '_' + (snap?.sweepKey || '')),
        title: formatTailPreservingCourtButtonLabel(getSiteDisplayName(s), 20)
      }));
      await whatsapp.sendWhatsAppButtons(CONFIG, dispatchTarget, promptHdr, btns);
    } else {
      const rows = topChoices.map(s => ({
        id: ('MOVE_SWEEP_TO_' + s.id + '_' + (snap?.sweepKey || '')),
        title: getSiteDisplayName(s),
        fullTitle: getSiteDisplayName(s),
        description: String(s.fields?.['Site location'] || s.fields?.['Workflow Mode'] || 'Tap to move report & bind session').slice(0, 70)
      }));
      await sendWhatsAppInteractiveList(CONFIG, dispatchTarget, promptHdr, 'Move To Court', rows, 'Active Courts');
    }
    return true;
  }

  // 0B. 1-Tap Atomic Sweep Relocation Execution (`MOVE_SWEEP_TO_<SITE_ID>_<SWEEP_KEY>`)
  if (interactiveButtonId.startsWith('MOVE_SWEEP_TO_')) {
    const rest = interactiveButtonId.replace('MOVE_SWEEP_TO_', '');
    const splitIdx = rest.indexOf('_');
    const targetSiteId = splitIdx > 0 ? rest.slice(0, splitIdx) : rest;
    const sweepKey = splitIdx > 0 ? rest.slice(splitIdx + 1) : null;
    const targetSite = (Array.isArray(allSites) ? allSites : []).find(s => s.id === targetSiteId);
    if (targetSite) {
      await relocateRecentFieldSweepToCourt({
        config: CONFIG,
        speakerPhone,
        dispatchTarget,
        targetSite,
        sweepKey,
        worker,
        callerIdentity
      });
    } else {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Could not locate that target court in `Sites`.');
    }
    return true;
  }

  // 0C. Day-1 Ungeocoded Install Pin Survey Lock (`SURVEY_PIN_SITE_<IDX>_<SITE_ID>`)
  if (interactiveButtonId.startsWith('SURVEY_PIN_SITE_')) {
    const cleanPhone = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
    const pendingSel = pendingCourtSelections.get(cleanPhone) || pendingCourtSelections.get(speakerPhone) || null;
    pendingCourtSelections.delete(cleanPhone);
    pendingCourtSelections.delete(speakerPhone);

    const parts = interactiveButtonId.replace('SURVEY_PIN_SITE_', '').split('_');
    const targetSiteId = parts.length >= 2 ? parts.slice(1).join('_') : parts[0];
    const selectedSite = (Array.isArray(allSites) ? allSites : []).find(s => s.id === targetSiteId);

    if (selectedSite) {
      const pinCoords = (pendingSel && Number.isFinite(pendingSel.surveyLat) && Number.isFinite(pendingSel.surveyLon))
        ? { lat: pendingSel.surveyLat, lon: pendingSel.surveyLon }
        : (whatsapp.lastDroppedCoordinates?.get(speakerPhone) || null);

      if (pinCoords && Number.isFinite(pinCoords.lat) && Number.isFinite(pinCoords.lon)) {
        const locationColName = (airtableSchemaCache.sitesFields || []).find(k => k.toLowerCase() === 'site location') || 'Site location';
        const coordString = (pinCoords.lat.toFixed(6) + ', ' + pinCoords.lon.toFixed(6));
        const existingLoc = String(selectedSite.fields?.[locationColName] || '').trim();
        const prevNote = String(selectedSite.fields?.['Last Note'] || '');
        const surveyStamp = ('[DAY-1 GPS PIN SURVEYED] ' + (callerIdentity?.name || 'Field Crew') + ' locked court slab coordinates (' + coordString + ')' + (pendingSel?.surveyAddress ? (' — ' + pendingSel.surveyAddress) : '') + '.');

        const sitePatch = {
          'Last Note': prevNote ? (surveyStamp + '\n' + prevNote.slice(0, 700)) : surveyStamp
        };
        if (!existingLoc) {
          sitePatch[locationColName] = pendingSel?.surveyAddress
            ? (pendingSel.surveyAddress + ' (' + coordString + ')')
            : coordString;
        }
        memoryCache.coordinates.set(selectedSite.id, { lat: pinCoords.lat, lon: pinCoords.lon });
        await airtableWriteWithAutoDrop('Sites', sitePatch, selectedSite.id).catch(() => {});
        getCachedSites(true).catch(() => {});
      }

      await completeSiteBindingFlow(selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone);
    }
    return true;
  }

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

  // 3A. 3rd-Button Immediate Out-of-Pocket Receipt Reimbursement (`REIMB_NOW_<REF>`)
  if (interactiveButtonId.startsWith('REIMB_NOW_') || interactiveButtonId.startsWith('RCPT_NOW_')) {
    if (!hasPayrollAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Immediate receipt reimbursement requires the *Payroll* role pill.');
      return true;
    }
    const expenseRef = interactiveButtonId.replace(/^(?:REIMB_NOW_|RCPT_NOW_)/, '').trim();
    await executeImmediateReceiptReimbursement(CONFIG, {
      expenseRef,
      approverIdentity: callerIdentity,
      approverDispatchTarget: dispatchTarget
    });
    return true;
  }

  // 3B. Receipt Reimbursement (Friday) vs. Company Card / Pre-Funded Float -> QBO Triage (Payroll Pill)
  if (
    interactiveButtonId.startsWith('RCPT_ACCEPT_') ||
    interactiveButtonId.startsWith('RCPT_REIMB_') ||
    interactiveButtonId.startsWith('RCPT_COMPANY_') ||
    interactiveButtonId.startsWith('RCPT_CORP_')
  ) {
    if (!hasPayrollAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Receipt reimbursement triage requires the *Payroll* role pill.');
      return true;
    }

    const isCorpOrFloat = interactiveButtonId.startsWith('RCPT_COMPANY_') || interactiveButtonId.startsWith('RCPT_CORP_');
    const cleanRef = interactiveButtonId.replace(/^(?:RCPT_ACCEPT_|RCPT_REIMB_|RCPT_COMPANY_|RCPT_CORP_)/, '').trim().toUpperCase();
    // Normalize button ID prefix so both legacy `finance.js` (`RCPT_ACCEPT_` / `RCPT_COMPANY_`) and V6.5.3 `finance.js` accept it seamlessly
    const normalizedFinanceBtnId = isCorpOrFloat ? ('RCPT_COMPANY_' + cleanRef) : ('RCPT_ACCEPT_' + cleanRef);

    // Grab staged receipt metadata before `finance.handleReceiptDecision` mutates/deletes it so we can deduct travel float if applicable
    let stagedSnap = null;
    if (finance && finance.pendingReceiptTriages instanceof Map) {
      stagedSnap = finance.pendingReceiptTriages.get(cleanRef) || finance.pendingReceiptTriages.get('#' + cleanRef) || null;
    }

    if (finance && typeof finance.handleReceiptDecision === 'function') {
      await finance.handleReceiptDecision(
        CONFIG,
        normalizedFinanceBtnId,
        dispatchTarget,
        (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
        airtableWriteWithAutoDrop
      );
    }

    // If routed as `Company Card / Pre-Funded Float -> QBO` AND the worker did NOT use verified BPC Visa *9840
    // while holding an active travel advance (e.g. Morris's $1,000 hotel float on personal card *4556), deduct from float!
    if (isCorpOrFloat && stagedSnap) {
      const card4 = String(stagedSnap.cardLast4 || '').replace(/\D/g, '').slice(-4);
      const isVerifiedBpcVisa = card4 && (CONFIG.companyCards?.verifiedLast4 || ['9840']).includes(card4);
      if (!isVerifiedBpcVisa) {
        const wRec = stagedSnap.workerRecord || findMatchingWorkerByFuzzyName(allWorkers, stagedSnap.submitterName || stagedSnap.workerName || '');
        const wPhone = stagedSnap.workerPhone || '';
        const amtCad = Number(stagedSnap.totalAmount || stagedSnap.grossTotal || 0);
        const drawdown = await applyReceiptDrawdownToWorkerFloat(
          CONFIG,
          wRec,
          wPhone,
          amtCad,
          stagedSnap.vendorName || stagedSnap.merchant || 'Merchant'
        );
        if (drawdown) {
          const excessLine = drawdown.excessOverFloat > 0
            ? ('\n⚠️ *Float Exhausted:* Receipt exceeded remaining float by *$' + drawdown.excessOverFloat.toFixed(2) + ' CAD* (net difference owed to ' + drawdown.workerName + ').')
            : '';
          await whatsapp.sendWhatsAppMessage(
            CONFIG,
            dispatchTarget,
            ('💰 *Travel Float Updated (' + drawdown.workerName + '):* Deducted *$' + drawdown.appliedToFloat.toFixed(2) + ' CAD* → Remaining Float: *$' + drawdown.remainingCad.toFixed(2) + ' CAD* _(of $' + drawdown.initialCad.toFixed(2) + ')_.' + excessLine)
          );
        }
      }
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
          await sendInternalOpsMessageWindowAware(CONFIG, requesterPhone, {
            text: ('🔓 *Dispatch Update:*\n*' + (callerIdentity.name) + '* released the claim on *' + (requestedItemSummary) + '* (*' + (targetSiteName) + '*) so another runner can grab it.'),
            alertTitle: ('Dispatch Re-Opened — ' + targetSiteName),
            alertDetails: (callerIdentity.name + ' released claim on: ' + requestedItemSummary),
            requestedBy: callerIdentity.name
          }).catch(() => {});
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
        await sendInternalOpsMessageWindowAware(CONFIG, requesterPhone, {
          text: requesterNotice,
          alertTitle: (isDone ? ('Dispatch Complete — ' + targetSiteName) : ('Runner En Route — ' + targetSiteName)),
          alertDetails: (callerIdentity.name + ': ' + requestedItemSummary),
          requestedBy: callerIdentity.name
        }).catch(() => {});
      }

      // Proactive cold-window-aware peer lock notification (Item #15 — zero 131047 bounce failures!)
      if (swarmEntry && Array.isArray(swarmEntry.targetPhones)) {
        const peerNotice = isDone
          ? ('✅ *Dispatch Completed by ' + (callerIdentity.name) + '*\n📍 *Site:* ' + (targetSiteName) + '\n📦 *Items:* "' + (requestedItemSummary) + '"')
          : ('🔒 *Dispatch Claimed by ' + (callerIdentity.name) + '*\n📍 *Site:* ' + (targetSiteName) + '\n📦 *Items:* "' + (requestedItemSummary) + '"\n_Stand down — ' + (callerIdentity.name) + ' has this run covered._');

        const peerTitle = isDone
          ? ('Dispatch Completed — ' + targetSiteName)
          : ('Claimed by ' + callerIdentity.name + ' — ' + targetSiteName);

        for (const peerPhone of swarmEntry.targetPhones) {
          if (peerPhone === speakerPhone || peerPhone === dispatchTarget || peerPhone === requesterPhone) continue;
          await sendInternalOpsMessageWindowAware(CONFIG, peerPhone, {
            text: peerNotice,
            alertTitle: peerTitle,
            alertDetails: (requestedItemSummary + (isDone ? ' (Complete)' : (' — Stand down, ' + callerIdentity.name + ' owns this run.'))),
            requestedBy: callerIdentity.name
          }).catch(() => {});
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
        await sendInternalOpsMessageWindowAware(CONFIG, requesterPhone, {
          text: ('🚚 *Dispatch Update:*\n' + (callerIdentity.name) + ' has accepted your request and is en route to ' + (targetSiteName) + '.'),
          alertTitle: ('Runner En Route — ' + targetSiteName),
          alertDetails: (callerIdentity.name + ' claimed your dispatch request.'),
          requestedBy: callerIdentity.name
        });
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

  if (interactiveButtonId.startsWith('QBO_EMAIL_INV_') || interactiveButtonId.startsWith('QBO_REMIND_INV_')) {
    if (!hasFinanceAccess) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Customer invoicing and QuickBooks AR operations require Executive Leadership, Finance, or Sales roles.');
      return true;
    }
    const isReminder = interactiveButtonId.startsWith('QBO_REMIND_INV_');
    const invId = interactiveButtonId.replace(/^(?:QBO_EMAIL_INV_|QBO_REMIND_INV_)/, '');
    await whatsapp.sendWhatsAppMessage(
      CONFIG,
      dispatchTarget,
      isReminder ? '⏳ Sending official QuickBooks Overdue Invoice Reminder PDF to client...' : '⏳ Dispatching Invoice PDF via QuickBooks...'
    );
    try {
      const emailRes = await finance.sendQboTransactionEmail(CONFIG, 'invoice', invId);
      if (emailRes) {
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          isReminder
            ? '✅ *AR Reminder Dispatched:*\nOfficial QuickBooks Invoice PDF re-sent directly to client email on file.'
            : '✅ *Invoice Dispatched:*\nOfficial QuickBooks Invoice delivered to client.'
        );
      } else {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ QuickBooks could not send invoice email (verify `BillEmail` on the QBO Customer/Invoice).');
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
        ('*Total (Inc. Tax):* $' + (invTotal) + ' CAD\n') +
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
      sites: candidateRecords,
      timestamp: Date.now()
    });

    if (nearby.length <= 3) {
      console.log('[Location Triage] ' + (nearby.length) + ' sites found within 800m. Dispatching tail-preserving interactive buttons.');
      const buttons = nearby.map((n) => ({
        id: ('BIND_SITE_' + (n.site.id)),
        title: formatTailPreservingCourtButtonLabel(getSiteDisplayName(n.site), 20)
      }));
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

    // Day-1 Ungeocoded Install Pin Bootstrap (Item #25):
    // First clear any stale cross-city court binding and surface existing ungeocoded / matching-city `Sites`
    // as 1-tap GPS lock buttons so field crews self-survey brand-new installs in 1 tap!
    const bootstrappedExisting = await handleUngeocodedDayOnePinBootstrap({
      config: CONFIG,
      lat: userLat,
      lon: userLon,
      allSites: currentSites,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });

    if (!bootstrappedExisting) {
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
      speakerPhone,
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
      if (combinedCaptions) {
        const capLang = CONFIG.detectTypedMessageLanguageIso(combinedCaptions);
        if (capLang) recordCallerSpokenLanguage(speakerPhone, capLang);
      }

      // 0. Proactive `/joy` Armed Media Drop -> stage photo/video keyframe + caption into deduplicated `/joy` preview
      if (typeof getActiveJoySessionForSpeaker === 'function' && getActiveJoySessionForSpeaker(speakerPhone)) {
        const handledJoyMedia = await ingestProactiveJoyPayload({
          config: CONFIG,
          speakerPhone,
          dispatchTarget,
          textOrTranscript: '',
          mediaItems: currentBatch.items,
          allSites,
          allContacts,
          lookupMaps
        });
        if (handledJoyMedia) return;
      }

      // 0B. Orillia Shop Machinery Breakdown or Pre-Paint 3-Point QC Photo/Video + Caption
      const shopCaptionSignal = combinedCaptions
        ? detectOrilliaShopEquipmentOrPrePaintQcSignal(combinedCaptions, currentBatch.site)
        : null;
      if (shopCaptionSignal) {
        const firstMedia = currentBatch.items[0];
        const shopMediaUrl = firstMedia?.buffer
          ? await archiveClientMediaToSupabase(CONFIG, firstMedia.buffer, firstMedia.mimeType).catch(() => null)
          : null;
        const handledShopMedia = await handleOrilliaShopEquipmentOrPrePaintQcFlow({
          config: CONFIG,
          signalObj: shopCaptionSignal,
          rawText: combinedCaptions,
          photoUrl: shopMediaUrl,
          allSites,
          allWorkers,
          boundSite: currentBatch.site,
          lookupMaps,
          worker,
          callerIdentity,
          speakerPhone,
          dispatchTarget
        });
        if (handledShopMedia) return;
      }

      const hasReceiptKeyword = /\b(receipt|return\s+slip|expense|costco|home\s*depot|canadian\s*tire|rona|gas|fuel|food|lunch|dinner|hotel|comfort\s*inn|holiday\s*inn|folio|invoice|bill)\b/i.test(combinedCaptions);

      let isReceipt = hasReceiptKeyword;
      let isScreenshot = false;
      let isBrokenToolOnlyPhoto = false;

      // 1. Image Triage: Paper/Digital Expense Receipt vs. External Email/Lead Screenshot vs. Broken Tool Photo vs. Court Photo
      if (!hasVideo && currentBatch.items.length > 0) {
        try {
          const firstImg = currentBatch.items[0];
          const checkPrompt =
            'Determine if this image is: (A) a paper/digital financial receipt/invoice/hotel folio/store return slip, (B) a screenshot of an external email/lead/text message, (C) a close-up photo of a broken power tool/equipment (e.g. broken drill, snapped bit, damaged suction lifter) with NO padel court progress sweep, OR (D) a construction/padel court scene. ' +
            'Return JSON strictly: {"is_receipt": boolean, "is_message_screenshot": boolean, "is_broken_tool_photo": boolean, "is_titan_os_self_screenshot": boolean (true if this is a screenshot of a WhatsApp chat with Titan OS itself showing Titan OS bot replies or Access Denied messages), "sender_name": "sender\'s name if visible on message screenshot, else null", "sender_email": "sender\'s email address if visible on message screenshot, else null", "cc_emails": ["any CC or secondary email addresses visible on screenshot"], "subject": "email subject if visible, else null", "ocr_text": "extracted text if message screenshot or broken tool description, else null"}';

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
            if (parsedCheck.is_broken_tool_photo === true && !isReceipt && currentBatch.items.length === 1) {
              isBrokenToolOnlyPhoto = true;
            }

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

            // Broken-Tool Close-Up Photo + Caption (e.g. Morris snapping broken rotary hammer drill: "Drill broke, we will buy new drill tomorrow.")
            if (isBrokenToolOnlyPhoto || (!isReceipt && !isScreenshot && currentBatch.items.length === 1 && detectBrokenToolOrEquipmentSignal(combinedCaptions))) {
              const toolPhotoUrl = await archiveClientMediaToSupabase(CONFIG, firstImg.buffer, firstImg.mimeType).catch(() => null);
              await recordBrokenToolFieldSignal(CONFIG, {
                summary: combinedCaptions || extractedOcrCheck || 'Broken field power tool photo uploaded',
                photoUrl: toolPhotoUrl,
                site: currentBatch.site || null,
                worker,
                callerIdentity,
                speakerPhone,
                dispatchTarget
              });
              return;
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

      // 2. Expense Receipt Triage -> Pre-Finance Forensic Guards ($0.00 Return Slips, 24h Folio Dedup, Cross-City Drift, *9840 + Float + 3-Button Reimburse-Now)
      if (isReceipt && !hasVideo) {
        pruneExpiredReceiptFingerprints();
        const firstItem = currentBatch.items[0];
        const sha256 = firstItem?.buffer
          ? crypto.createHash('sha256').update(firstItem.buffer).digest('hex')
          : null;

        const preScreen = await extractPreScreenReceiptForensics(CONFIG, firstItem, combinedCaptions);
        const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, null);

        // 2A. Cross-City Receipt Binding Drift Check (e.g. Comfort Inn Sherbrooke clearing stale Mary's Padel Court Ontario binding)
        if (preScreen && (preScreen.merchant_name || preScreen.merchant_city)) {
          await evaluateCrossCityReceiptBindingDrift({
            config: CONFIG,
            speakerPhone,
            dispatchTarget,
            merchantText: preScreen.merchant_name || '',
            cityOrAddressHint: preScreen.merchant_city || '',
            worker,
            callerIdentity
          });
        }

        // 2B. `$0.00` / Negative Return-Slip Quiet Archiver (Item #12 — Danish's Home Depot return slip)
        if (
          preScreen &&
          (preScreen.is_zero_or_return_slip === true || Number(preScreen.gross_total) <= 0 || /\breturn\s+slip\b/i.test(combinedCaptions))
          && Number(preScreen.gross_total) <= 0.01
        ) {
          const slipUrl = await archiveClientMediaToSupabase(CONFIG, firstItem.buffer, firstItem.mimeType).catch(() => null);
          const todayIso = new Date().toISOString().split('T')[0];
          const archivedRec = await airtableWriteWithAutoDrop('Daily Assignments', {
            'Assignment Type': 'Service',
            'Task Category': 'Payroll',
            'Date': todayIso,
            'Status': 'Complete',
            'Priority': 'Normal',
            'Worker': worker?.id ? [worker.id] : undefined,
            'Sites': currentBatch.site?.id ? [currentBatch.site.id] : undefined,
            'Notes': (
              '[ARCHIVED RETURN SLIP / $0.00] ' + (callerIdentity?.name || 'Worker') + ' @ ' +
              (preScreen.merchant_name || 'Store') + ' — Items: ' + (preScreen.items_summary || combinedCaptions || 'Return / Exchange Slip') +
              (slipUrl ? ('\nVault: ' + slipUrl) : '')
            )
          });

          rememberRecentMediaContext(speakerPhone, {
            kind: 'receipt',
            isReturnSlip: true,
            assignmentId: archivedRec?.record?.id || null,
            merchant: preScreen.merchant_name || 'Store',
            amount: 0
          });

          let slipAck =
            '🧾 *Return / $0.00 Slip Archived:* Logged your *' + (preScreen.merchant_name || 'store') + '* return slip to the audit vault (`$0.00` payout impact — no action needed).';
          if (replyLang !== 'en') slipAck = await translateTextToTargetLanguage(slipAck, replyLang);
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, slipAck);
          return;
        }

        // 2C. 24-Hour Image Hash & Hotel Folio / Merchant+Total Deduplication + Multi-Room Hotel Flag (Item #20 — Morris's double Comfort Inn upload)
        const cleanMerchantKey = String(preScreen?.merchant_name || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18);
        const amtFixed = Number(preScreen?.gross_total || 0).toFixed(2);
        const cleanFolio = String(preScreen?.hotel_folio_number || '').trim().toLowerCase();
        const cleanRoom = String(preScreen?.hotel_room_number || '').trim().toLowerCase();
        const cleanWorkerKey = String(worker?.id || speakerPhone || '').trim();

        const hashKey = sha256 ? ('SHA:' + sha256) : null;
        const folioKey = (cleanFolio && cleanMerchantKey)
          ? ('FOLIO:' + cleanMerchantKey + ':' + cleanFolio + ':' + amtFixed)
          : null;
        const merchAmtKey = (cleanMerchantKey && Number(amtFixed) > 0 && !cleanRoom)
          ? ('MERCH:' + cleanWorkerKey + ':' + cleanMerchantKey + ':' + amtFixed)
          : null;

        const existingDup =
          (hashKey && recentReceiptFingerprints.get(hashKey)) ||
          (folioKey && recentReceiptFingerprints.get(folioKey)) ||
          (merchAmtKey && recentReceiptFingerprints.get(merchAmtKey)) ||
          null;

        if (existingDup) {
          console.log('[Receipt 24h Dedup] Blocked duplicate receipt upload from ' + (callerIdentity?.name || speakerPhone) + ' matching ' + (existingDup.merchant || cleanMerchantKey) + ' ($' + amtFixed + ').');
          let dupMsg =
            '🧾 *Duplicate Receipt Ignored:* This *' + (preScreen?.merchant_name || existingDup.merchant || 'receipt') + '* (*$' + amtFixed + '*) was already captured' +
            (existingDup.refCode ? (' under `#' + existingDup.refCode + '`') : '') + ' — skipped duplicate staging.';
          if (replyLang !== 'en') dupMsg = await translateTextToTargetLanguage(dupMsg, replyLang);
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, dupMsg);
          return;
        }

        // Check if worker already uploaded a DIFFERENT room folio at the same hotel today (Multi-Room Crew Stay Flag!)
        let multiRoomCrewBadge = '';
        if (cleanMerchantKey && cleanRoom) {
          for (const fp of recentReceiptFingerprints.values()) {
            if (fp.workerKey === cleanWorkerKey && fp.merchantKey === cleanMerchantKey && fp.room && fp.room !== cleanRoom) {
              multiRoomCrewBadge = '🏨 *Multi-Room Crew Stay:* Room ' + cleanRoom.toUpperCase() + ' _(distinct from Room ' + fp.room.toUpperCase() + ')_';
              break;
            }
          }
        }

        const fpEntry = {
          workerKey: cleanWorkerKey,
          workerName: callerIdentity?.name || 'Field Crew',
          merchant: preScreen?.merchant_name || 'Merchant',
          merchantKey: cleanMerchantKey,
          amount: Number(amtFixed),
          folio: cleanFolio || null,
          room: cleanRoom || null,
          sha256,
          refCode: null,
          createdAtMs: Date.now()
        };
        if (hashKey) recentReceiptFingerprints.set(hashKey, fpEntry);
        if (folioKey) recentReceiptFingerprints.set(folioKey, fpEntry);
        if (merchAmtKey) recentReceiptFingerprints.set(merchAmtKey, fpEntry);

        // Stamp 90-second post-photo media context so follow-up voice/text ("This receipt was for shutter $45.19") binds cleanly
        rememberRecentMediaContext(speakerPhone, {
          kind: 'receipt',
          merchant: preScreen?.merchant_name || 'Merchant',
          amount: Number(preScreen?.gross_total || 0),
          siteId: currentBatch.site?.id || null,
          siteName: currentBatch.site ? getSiteDisplayName(currentBatch.site) : null
        });

        // Pre-compute `*9840` verified card badge, thermal-fade hint, USD warning, tool-asset badge & active travel-float line
        const detectedLast4 = preScreen?.card_tender_last4 || null;
        const verifiedSet = CONFIG.companyCards?.verifiedLast4 || ['9840'];
        const fuzzyHintTarget = detectedLast4 ? (CONFIG.companyCards?.thermalFuzzyHints?.[detectedLast4] || null) : null;
        const activeFloat = getActiveTravelFloatForWorker(worker, speakerPhone);
        const grossOrig = Number(preScreen?.gross_total || 0);
        const isUsd = preScreen?.currency_code === 'USD';
        const grossCadEquiv = isUsd ? Number((grossOrig * (CONFIG.companyCards?.usdToCadFallbackRate || 1.39)).toFixed(2)) : grossOrig;

        let toolAssetBadge = '';
        if (isDurablePowerToolReceiptItem(preScreen?.items_summary || combinedCaptions, preScreen?.merchant_name || '', grossCadEquiv)) {
          const receiptVaultForTool = await archiveClientMediaToSupabase(CONFIG, firstItem.buffer, firstItem.mimeType).catch(() => null);
          const regOut = await upsertDurableToolPurchaseToEquipmentTable(CONFIG, {
            assetSummary: preScreen?.items_summary || combinedCaptions || 'Field Power Tool',
            merchantName: preScreen?.merchant_name || 'Hardware Store',
            grossAmountCad: grossCadEquiv,
            purchaseDateIso: preScreen?.txn_date_iso || new Date().toISOString().split('T')[0],
            receiptPhotoUrl: receiptVaultForTool,
            workerRecord: worker,
            workerName: callerIdentity?.name || 'Field Crew',
            siteRecord: currentBatch.site || null
          });
          if (regOut?.registered) {
            toolAssetBadge = '🧰 *Equipment Registry:* Auto-registered `' + regOut.assetTitle + '` → QBO `Tools & Equipment`';
          }
        }

        const extraContextBadges = [];
        if (detectedLast4 && verifiedSet.includes(detectedLast4)) {
          extraContextBadges.push('💳 *VERIFIED BPC COMPANY CARD (`*' + detectedLast4 + '`)* — _Tap Company Card → QBO_');
        } else if (detectedLast4 && fuzzyHintTarget) {
          extraContextBadges.push('🔍 *Thermal OCR Hint:* Read `*' + detectedLast4 + '` _(possible faded BPC Visa `*' + fuzzyHintTarget + '` — verify before tapping)_');
        } else if (detectedLast4) {
          extraContextBadges.push('💳 *Personal / Unregistered Card (`*' + detectedLast4 + '`)*');
        }
        if (activeFloat) {
          const projRem = Math.max(0, Number((activeFloat.remainingCad - grossCadEquiv).toFixed(2)));
          extraContextBadges.push('💰 *Active Travel Float:* *$' + activeFloat.remainingCad.toFixed(2) + ' CAD* remaining _(after this receipt: $' + projRem.toFixed(2) + ' if tapped Company Card / Float)_');
        }
        if (isUsd && grossOrig > 0) {
          extraContextBadges.push('🇺🇸 *USD Receipt Detected:* $' + grossOrig.toFixed(2) + ' USD (~$' + grossCadEquiv.toFixed(2) + ' CAD)');
        }
        if (multiRoomCrewBadge) extraContextBadges.push(multiRoomCrewBadge);
        if (toolAssetBadge) extraContextBadges.push(toolAssetBadge);

        if (finance && typeof finance.handleReceiptUpload === 'function') {
          // Wrap `sendButtons` callback so outgoing Payroll receipt triage cards ALWAYS upgrade to our clean 3-button layout
          // (`Reimburse (Friday)` | `⚡ Reimburse Now` | `Company Card → QBO`) with zero `Items:` itemization!
          const upgradedReceiptButtonSender = async (cfg, target, bodyText, btns = []) => {
            let enrichedBody = String(bodyText || '');
            const refMatch =
              enrichedBody.match(/#([A-Z0-9]{4,6})\b/) ||
              (btns[0]?.id ? String(btns[0].id).match(/(?:RCPT_ACCEPT_|RCPT_REIMB_|RCPT_COMPANY_)([A-Z0-9]{4,6})/i) : null);

            const extractedRef = refMatch ? refMatch[1].toUpperCase() : null;
            if (extractedRef) {
              fpEntry.refCode = extractedRef;
              rememberRecentMediaContext(speakerPhone, {
                kind: 'receipt',
                refId: extractedRef,
                merchant: preScreen?.merchant_name || 'Merchant',
                amount: grossCadEquiv,
                siteId: currentBatch.site?.id || null
              });
            }

            const nonDupBadges = extraContextBadges.filter(b => {
              if (/Card\s*\x28`?\*\d{4}/i.test(b) && /Personal\s*\/\s*Unregistered\s*Card|VERIFIED\s+BPC\s+COMPANY\s+CARD/i.test(enrichedBody)) {
                return false;
              }
              return true;
            });
            if (nonDupBadges.length > 0 && !enrichedBody.includes('Active Travel Float:')) {
              enrichedBody = enrichedBody + '\n' + nonDupBadges.join('\n');
            }

            let upgradedButtons = btns;
            if (extractedRef) {
              upgradedButtons = [
                { id: ('RCPT_REIMB_' + extractedRef), title: 'Reimburse (Friday)' },
                { id: ('REIMB_NOW_' + extractedRef), title: '⚡ Reimburse Now' },
                { id: ('RCPT_CORP_' + extractedRef), title: 'Company Card → QBO' }
              ];
            }
            const cleanOut = sanitizeReceiptTriageCardAndButtons(enrichedBody, upgradedButtons);
            return await whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, cleanOut.text, cleanOut.buttons);
          };

          await finance.handleReceiptUpload(
            CONFIG,
            currentBatch,
            dispatchTarget,
            (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m),
            callerIdentity,
            airtableWriteWithAutoDrop,
            upgradedReceiptButtonSender
          );
          return;
        }

        // Fallback staging if finance.handleReceiptUpload is unavailable
        for (const item of currentBatch.items) {
          const receiptUrl = await archiveClientMediaToSupabase(CONFIG, item.buffer, item.mimeType).catch(() => null);
          const todayIso = new Date().toISOString().split('T')[0];
          const refCode = crypto.randomBytes(2).toString('hex').toUpperCase();
          fpEntry.refCode = refCode;

          const rcptPayload = {
            'Assignment Type': 'Service',
            'Task Category': 'Payroll',
            'Date': todayIso,
            'Status': 'Open',
            'Priority': 'Normal',
            'Notes': (
              '[EXPENSE RECEIPT TRIAGE #' + refCode + '] Worker: ' + (callerIdentity.name) +
              ' | Merchant: ' + (preScreen?.merchant_name || 'Merchant') +
              ' | Gross: $' + grossCadEquiv.toFixed(2) + ' CAD' +
              (detectedLast4 ? (' | Card *' + detectedLast4) : '') +
              (item.caption ? ('\nCaption: "' + item.caption + '"') : '') +
              (receiptUrl ? ('\nReceipt: ' + receiptUrl) : '')
            )
          };
          if (currentBatch.site?.id) rcptPayload['Sites'] = [currentBatch.site.id];
          if (worker?.id) rcptPayload['Worker'] = [worker.id];
          const daCreated = await airtableWriteWithAutoDrop('Daily Assignments', rcptPayload);

          rememberRecentMediaContext(speakerPhone, {
            kind: 'receipt',
            refId: refCode,
            assignmentId: daCreated?.record?.id || null,
            merchant: preScreen?.merchant_name || 'Merchant',
            amount: grossCadEquiv
          });

          const fallbackCard =
            '🧾 *TITAN OS | EXPENSE RECEIPT (`#' + refCode + '`)*\n' +
            '──────────────────────────────\n' +
            ('• *From:* *' + callerIdentity.name + '*\n') +
            ('• *Merchant:* ' + (preScreen?.merchant_name || 'Store Receipt') + '\n') +
            ('• *Gross Total:* *$' + grossCadEquiv.toFixed(2) + ' CAD*\n') +
            (extraContextBadges.length > 0 ? (extraContextBadges.join('\n') + '\n') : '') +
            (receiptUrl ? ('• *Photo:* ' + receiptUrl + '\n') : '') +
            '──────────────────────────────';

          await notifyRolePillAdditive(
            CONFIG,
            allWorkers,
            ['payroll'],
            fallbackCard,
            [],
            {
              buttons: [
                { id: ('RCPT_REIMB_' + refCode), title: 'Reimburse (Friday)' },
                { id: ('REIMB_NOW_' + refCode), title: '⚡ Reimburse Now' },
                { id: ('RCPT_CORP_' + refCode), title: 'Company Card → QBO' }
              ],
              alertTitle: ('Receipt #' + refCode + ' — ' + callerIdentity.name),
              alertDetails: ((preScreen?.merchant_name || 'Receipt') + ' | $' + grossCadEquiv.toFixed(2) + ' CAD'),
              requestedBy: callerIdentity.name
            }
          );

          let workerRcptAck =
            '🧾 *TITAN OS | RECEIPT STAGED (`#' + refCode + '`)*\nArchived your *' +
            (preScreen?.merchant_name || 'store') + '* receipt (*$' + grossCadEquiv.toFixed(2) +
            ' CAD*) and routed it to *Payroll*.';
          if (replyLang !== 'en') workerRcptAck = await translateTextToTargetLanguage(workerRcptAck, replyLang);
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, workerRcptAck);
        }
        return;
      }

      // 3. Pending or Cold Video Install Kit Sign-Off & Spoken-Command Video Parity
      if (hasVideo) {
        const latestVideoHit = getLatestVideoItemFromBatch(currentBatch.items);
        const videoItem = latestVideoHit?.item || currentBatch.items.find(i => i.type === 'video');
        const cleanKitPhone = typeof normalizeKitSessionPhone === 'function' ? normalizeKitSessionPhone(speakerPhone) : speakerPhone;
        const pendingKit = pendingInstallKitSignoffs.get(cleanKitPhone) || pendingInstallKitSignoffs.get(speakerPhone);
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
        if (spokenCheck?.detected_language_iso) {
          recordCallerSpokenLanguage(speakerPhone, spokenCheck.detected_language_iso);
        }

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

          // Only divert to pure payroll/command handlers if `shows_physical_court_framing` is FALSE (`is_pure_command_query === true`)
          if (spokenCheck.command_intent === 'PAYROLL_SUBMISSION' && spokenCheck.shows_physical_court_framing !== true) {
            const vHours = extractDeterministicWeeklyHours(vText);
            if (vHours !== null) {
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
            const vDraw = detectNaturalWorkerPayoutRequest(vText, hasFinanceAccess, worker);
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

          // Spoken court name inside video overrides or binds court session (strictExplicitOnly prevents false "Mary's Padel Court" drift)
          if (spokenCheck.referenced_site_name) {
            const inferredSite = findMatchingSite(
              allSites,
              spokenCheck.referenced_site_name,
              null,
              lookupMaps,
              { speakerPhone, strictExplicitOnly: true }
            );
            if (inferredSite) {
              currentBatch.site = inferredSite;
              hydrateUserSiteMap(speakerPhone, inferredSite.id);
            }
          } else if (!currentBatch.site && vText) {
            const inferredFromSpeech = findMatchingSite(
              allSites,
              vText,
              null,
              lookupMaps,
              { speakerPhone, strictExplicitOnly: true }
            );
            if (inferredFromSpeech) {
              currentBatch.site = inferredFromSpeech;
              hydrateUserSiteMap(speakerPhone, inferredFromSpeech.id);
            }
          }
        }
      }

      // 4. Check caption for an explicit court or parent-venue name (even if currently bound to an older site, explicit caption court wins!)
      if (combinedCaptions) {
        let captionSite = findMatchingSite(allSites, combinedCaptions, null, lookupMaps, {
          speakerPhone,
          strictExplicitOnly: true
        });
        if (!captionSite && whatsapp && typeof whatsapp.resolveParentVenueToRegistrySite === 'function') {
          const activeRegNames = allSites
            .filter(s => !isExecutiveOrOperationalSite(s) && !isArchivedOrLostSite(s))
            .map(s => getSiteDisplayName(s))
            .filter(Boolean);
          const venueHit = whatsapp.resolveParentVenueToRegistrySite('', combinedCaptions, activeRegNames);
          if (venueHit) {
            captionSite = allSites.find(s => getSiteDisplayName(s) === venueHit) || null;
          }
        }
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

        const workerLang = resolveCallerReplyLanguage(speakerPhone, worker, null);
        let bufferPrompt =
          '📍 *Media Buffered (' + (currentBatch.items.length) + ' file' + (currentBatch.items.length === 1 ? '' : 's') + ')*\nDrop a *Location Pin* (or reply with the *Court Name*) within 10 minutes and Titan OS will automatically apply this upload to that court.';
        if (workerLang !== 'en') bufferPrompt = await translateTextToTargetLanguage(bufferPrompt, workerLang);

        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, bufferPrompt);
        return;
      }

      // 5. Execute Bound Forensic Media Sweep, Asymmetric Joy Cannon (QC fr-CA aware), Executive Preview & 1-Tap Wrong-Court Switch Button
      await runForensicMediaBatch(currentBatch);
    } catch (batchErr) {
      console.error('[Batch Engine Error]:', batchErr.message);
      await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('⚠️ Encountered an issue processing your media upload: ' + (batchErr.message))
      );
    }
  }, CONFIG.mediaDebounceMs || 12000);
}
// === END OF CHUNK 15 OF 18 ===
// === START OF CHUNK 16 OF 18 ===
// ====================================================================
// 4C-2. VOICE & TEXT CONVERSATIONAL ROUTER (ZERO-UI "BE WATER" CORE)
// ====================================================================

/**
 * Broad "Be Water" worker self-payout detector (V6.5.4 Turf-First, Compound & Guardrail Aware).
 * Catches natural field phrasing ("I'd like payment for Trounce Court 3", "1 turf on Courtside 1",
 * "1 court install + 1 turf + 12 hours", "half share", "pago de instalación") while enforcing
 * `inspectPayrollMessageGuardrails` (never firing on "$45.19 shutter" or "E-Transfer?") and
 * `[Hourly Only]` contractor scope protection.
 */
function detectNaturalWorkerPayoutRequest(rawText = '', hasFinanceAccess = false, workerRecord = null, speakerPhone = '') {
  try {
    const s = String(rawText || '').trim();
    if (!s || s.startsWith('/')) return null;

    // Never hijack customer-facing QBO AR / accounting / client invoicing / rent commands
    if (
      /\b(?:create\s+(?:an?\s+)?(?:estimate|invoice|quote)|make\s+(?:an?\s+)?(?:estimate|invoice)|draft\s+(?:an?\s+)?(?:estimate|invoice)|convert\s+estimate|email\s+(?:the\s+)?(?:invoice|estimate)|send\s+(?:the\s+)?(?:invoice|estimate)\s+to|invoice\s+(?:the\s+)?client|bill\s+(?:the\s+)?client|charge\s+(?:the\s+)?client|who\s+owes\s+us|ar\s+aging|accounts?\s+(?:receivable|payable)|p\s*&\s*l|profit\s+and\s+loss|net\s+income|add\s+hst|amend\s+hst|change\s+order|\brent\b)\b/i.test(s)
    ) {
      return null;
    }

    // Check payment-question & small-dollar out-of-pocket receipt guardrails first
    const guard = inspectPayrollMessageGuardrails(s, speakerPhone);
    if (guard.blocked) {
      return null;
    }

    // Check Turf-first, bare-number & compound subcontractor parser
    if (typeof parseCompoundSubcontractorClaim === 'function') {
      const compoundMatch = parseCompoundSubcontractorClaim(s, workerRecord);
      if (compoundMatch && !compoundMatch.isHourlyOnlyMismatch && compoundMatch.kind !== 'HOURS') {
        return compoundMatch;
      }
    }

    if (typeof extractEarlyCourtPayoutRequest === 'function') {
      const baseMatch = extractEarlyCourtPayoutRequest(s, workerRecord);
      if (baseMatch) return baseMatch;
    }

    const isPersonalOrInstallPayAsk =
      /\b(?:send\s+me|give\s+me|can\s+(?:i|you)\s+(?:get|have|send\s+me)|i'?d\s+like|i\s+would\s+like|i\s+need|requesting|asking\s+for|pay\s+me|get\s+paid)\b.*\b(?:payment|pay|payout|money|draw|advance|share|turf|install(?:ation)?\s+(?:money|pay|payment|payout|draw))\b/i.test(s) ||
      /\b(?:install(?:ation)?\s+(?:payment|money|payout|pay|draw)|turf\s+(?:payment|money|payout|pay|draw)|court\s+(?:payment|money|payout|pay)|my\s+(?:pay|payment|payout|draw|money))\b/i.test(s) ||
      /\b(?:pago\s+de\s+(?:instalaci[oó]n|c[eé]sped)|necesito\s+mi\s+pago|medio\s+pago|pago\s+por\s+(?:la\s+)?(?:cancha|pista|instalaci[oó]n)|paiement\s+(?:d'installation|pour\s+le\s+terrain)|malipo\s+ya\s+uwanja)\b/i.test(s);

    if (!isPersonalOrInstallPayAsk) return null;

    if (
      hasFinanceAccess &&
      !/\b(?:send\s+me|pay\s+me|i'?d\s+like|i\s+would\s+like|my\s+(?:pay|payment|payout|draw)|can\s+i\s+(?:get|have))\b/i.test(s)
    ) {
      return null;
    }

    // Never force an `[Hourly Only]` operative into a 1 Court Installation draw
    if (workerRecord && isWorkerHourlyOnlyTier(workerRecord)) {
      return null;
    }

    const mentionsTurf = /\b(?:turfs?|c[eé]sped|gazon)\b/i.test(s);
    const isHalf = /\b(?:half|50%|0\.5|partial|medio|mitad|moiti[eé])\b/i.test(s);
    const wordMap = { one: 1, two: 2, three: 3, four: 4, five: 5 };
    const multiMatch = s.match(/\b(one|two|three|four|five|[1-5])\s+(?:full\s+)?(?:(?:court|turf)\s+)?install(?:ation)?s?\b/i);

    let units = 1;
    if (isHalf) {
      units = 0.5;
    } else if (multiMatch && multiMatch[1]) {
      const tok = String(multiMatch[1]).toLowerCase();
      units = wordMap[tok] || Number(tok) || 1;
    }

    if (mentionsTurf) {
      return {
        rawText: s,
        kind: 'TURF_INSTALL',
        turfUnits: units,
        courtUnits: 0,
        hoursUnits: 0,
        installUnits: units,
        fraction: units
      };
    }

    return {
      rawText: s,
      kind: isHalf ? 'HALF_COURT_DRAW' : (units === 1 ? 'FULL_COURT_INSTALL' : ('MULTI_COURT_INSTALL_' + units)),
      courtUnits: units,
      turfUnits: 0,
      hoursUnits: 0,
      installUnits: units,
      fraction: units
    };
  } catch (err) {
    console.warn('[Natural Worker Payout Detector Warning]:', err.message);
    return null;
  }
}

/**
 * Surfaces up to 3 actionable 1-tap `📨 Send AR Reminder` buttons (`QBO_REMIND_INV_<ID>`)
 * right beneath `/ar` & overdue-invoice queries so Executive Leadership / Finance / Sales
 * can nudge overdue QuickBooks invoices in a single WhatsApp tap.
 */
async function attachOneTapOverdueArReminderButtons(config, dispatchTarget, customerHint = '') {
  try {
    if (!finance || typeof finance.qboApiRequest !== 'function') return;
    const todayIso = new Date().toISOString().split('T')[0];
    const query = "select Id, DocNumber, CustomerRef, Balance, DueDate, BillEmail from Invoice where Balance > '0' orderby DueDate asc MAXRESULTS 25";
    const qboRes = await finance.qboApiRequest(config, query).catch(() => null);
    const openInvs = Array.isArray(qboRes?.QueryResponse?.Invoice) ? qboRes.QueryResponse.Invoice : [];
    if (openInvs.length === 0) return;

    const cleanHint = String(customerHint || '').trim().toLowerCase();
    const filtered = openInvs.filter(inv => {
      if (!inv?.Id) return false;
      const custName = String(inv?.CustomerRef?.name || '').toLowerCase();
      if (cleanHint && cleanHint.length >= 3 && !/^(none|null|all|ar|overdue)$/i.test(cleanHint)) {
        if (!custName.includes(cleanHint)) return false;
      }
      return true;
    });

    // Prefer genuinely past-due invoices with an email on file, falling back to oldest open balances
    const overdueFirst = filtered.sort((a, b) => {
      const aOver = a.DueDate && a.DueDate < todayIso ? 1 : 0;
      const bOver = b.DueDate && b.DueDate < todayIso ? 1 : 0;
      if (aOver !== bOver) return bOver - aOver;
      return Number(b.Balance || 0) - Number(a.Balance || 0);
    });

    const topRemindable = overdueFirst.slice(0, 3);
    if (topRemindable.length === 0) return;

    const lines = topRemindable.map(inv => {
      const doc = inv.DocNumber || inv.Id;
      const cust = String(inv.CustomerRef?.name || 'Client').trim();
      const bal = Number(inv.Balance || 0).toFixed(2);
      const due = inv.DueDate ? (' • Due ' + inv.DueDate) : '';
      return ('• *#' + doc + '* — ' + cust + ': *$' + bal + ' CAD*' + due);
    });

    const btns = topRemindable.map(inv => {
      const doc = String(inv.DocNumber || inv.Id).trim();
      return {
        id: ('QBO_REMIND_INV_' + inv.Id),
        title: ('Remind #' + doc).slice(0, 20)
      };
    });

    await whatsapp.sendWhatsAppButtons(
      config,
      dispatchTarget,
      ('📨 *1-Tap QuickBooks AR Reminders:*\n' + lines.join('\n') + '\n_Tap below to re-send the official QuickBooks Invoice PDF directly to the client:_'),
      btns
    ).catch(() => {});
  } catch (err) {
    console.warn('[AR 1-Tap Reminder Helper Warning]:', err.message);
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

  // 2. AR / Aging / Overdue Balances Lookup + 1-Tap Invoice Reminder Buttons
  if (
    (/^\/ar\b/i.test(txt) || /\b(?:ar\b|aging|overdue|past\s+due|who\s+owes|unpaid\s+invoices?|open\s+balances?|accounts?\s+receivable)\b/i.test(lower)) &&
    finance &&
    typeof finance.handleARLookup === 'function'
  ) {
    const arRes = await finance.handleARLookup(config, dispatchTarget, dM, callerIdentity, nlpPayload);
    await attachOneTapOverdueArReminderButtons(config, dispatchTarget, nlpPayload.qbo_customer_name || '');
    return arRes;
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
    const fallbackAr = await finance.handleARLookup(config, dispatchTarget, dM, callerIdentity, nlpPayload);
    await attachOneTapOverdueArReminderButtons(config, dispatchTarget, nlpPayload.qbo_customer_name || '');
    return fallbackAr;
  }

  return await dM(dispatchTarget, '💼 Specify whether you want an *AR Aging* lookup, *Estimate*, *Invoice*, *Progress Draw*, or *Change Order*.');
}

/**
 * Audio-First 6-Language Voice Note Transcriber (Item #13):
 * Extracts BOTH the clean English operational transcript AND the actual spoken language ISO
 * (`['en', 'es', 'fr', 'sw', 'hi', 'pa']`) directly from the caller's voice waveform — never guessing
 * language from worker names or static Airtable `Workers -> Language` tags.
 */
async function transcribeInboundAudioNote(config, audioBuffer, mimeType = 'audio/ogg', speakerPhone = '') {
  if (!config?.gemini?.apiKey || !audioBuffer || audioBuffer.length === 0) return '';
  try {
    const prompt =
      'Listen to this WhatsApp voice note from a Bounce Padel team member.\n' +
      '1. Detect the ACTUAL language spoken in the audio waveform as `detected_language_iso` — strictly one of ["en", "es", "fr", "sw", "hi", "pa"]. Default to "en" if English or unclear.\n' +
      '2. Translate/transcribe the message into clean, accurate English in `transcript_en`, preserving exact court names (e.g., Trounce Court 3, Courtside 1, Fairgrounds Leaside, Sherbrooke, Carpell), worker names (e.g., Ranjit, Edison, Jorly, Morris, Rob, Alexia, Danish, Kevon), numbers, hours, kit codes (e.g., KIT-01), rent details, and dollar amounts.\n' +
      'Return STRICTLY JSON:\n' +
      '{\n' +
      '  "detected_language_iso": "en",\n' +
      '  "transcript_en": "clean English transcript"\n' +
      '}';

    const res = await callGeminiResilient(config, {
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType || 'audio/ogg', data: audioBuffer.toString('base64') } }
        ]
      }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } }
    }, true);

    if (res && res.ok) {
      const data = await res.json();
      const rawOut = String(data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      try {
        const parsed = JSON.parse(stripServerJsonFences(rawOut));
        const langIso = CONFIG.normalizeWorkerLanguageIso(parsed.detected_language_iso, 'en');
        if (speakerPhone) {
          recordCallerSpokenLanguage(speakerPhone, langIso);
        }
        return String(parsed.transcript_en || '').trim();
      } catch (jsonParseFallback) {
        return stripServerJsonFences(rawOut);
      }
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
      '- PAYROLL_SUBMISSION (a field worker, installer, welder, or subcontractor explicitly submitting completed weekly hours, turf install units, or a half/full court draw for Payroll approval — NEVER classify payment-method questions like "E-Transfer?", hypothetical rate equations, or small store hardware receipt clarifications like "$45.19 shutter" as PAYROLL_SUBMISSION or QBO_FINANCE_ACTION!)\n' +
      '- RENT_PAYMENT (reporting, logging, or confirming monthly rent payment via e-transfer or cash)\n' +
      '- NAVIGATION_QUERY (asking for directions, address, GPS, map link to a court)\n' +
      '- COURT_SPECS_QUERY (asking for specs, steel color, turf color/supplier, lights, model, foundation, status, or details of a specific court)\n' +
      '- LEDGER_QUERY (counting courts, pipeline/deposit reports, returnables/A-frames/crates tracking, open tickets, worker/contact lookups)\n' +
      '- READINESS_QUERY (asking if a court is ready to mobilize / readiness matrix)\n' +
      '- ORACLE_ENGINEERING_QUERY (technical construction/installation/torque/concrete/glass/turf/mesh/lighting/blueprint/spec questions)\n' +
      '- LOGISTICS_DISPATCH (requesting physical delivery of tools, hardware, bolts, silicone, sand, materials, or a fabrication defect replacement to a site — NEVER classify explanations of a store receipt or return slip as LOGISTICS_DISPATCH!)\n' +
      '- BROKEN_TOOL_REPORT (reporting that a drill, hammer drill, grinder, laser, suction lifter, or field tool broke / died / needs replacement)\n' +
      '- RETURNABLES_PICKUP (reporting A-frames or steel crates picked up / retrieved from a site)\n' +
      '- MAINTENANCE_TICKET (reporting or scheduling a court maintenance/service visit)\n' +
      '- SUPPLIER_STEEL_DISPATCH (driver taking raw court steel to JFab / paint shop)\n' +
      '- SUPPLIER_CRATE_READY (JFab / paint shop reporting painted steel crate ready for pickup or missing galvanized parts)\n' +
      '- INVENTORY_QUERY (checking warehouse stock, BOM inventory, or logging physical inventory count)\n' +
      '- EQUIPMENT_QUERY (locating or logging trailers, glass lifters, forklifts, power brooms, drills, or serialized fleet assets)\n' +
      '- QBO_FINANCE_ACTION (executive/sales/finance creating, amending, or emailing customer QuickBooks estimates, customer invoices, change orders, or AR aging)\n' +
      '- FIELD_BLOCKER (reporting a physical substrate, concrete slab, rebar, or site blocker hold)\n' +
      '- DYNAMIC_SITE_UPDATE (updating a specific spec/column on a court record like steel color, turf supplier, deposit status, lights, year installed, or foundation type)\n' +
      '- PASSIVE_CHITCHAT (greetings, acknowledgments, receipt notes, payment-method questions, or team pulse notes requiring no ledger mutation)\n\n' +
      'CRITICAL GROUNDING RULE: For `referenced_site_name`, output ONLY an EXACT string from Registered Courts above if clearly referenced, otherwise `null`. NEVER invent or guess phonetic words (like "algheuser") that are not in Registered Courts!\n\n' +
      'Return STRICTLY JSON:\n' +
      '{\n' +
      '  "intent": "INTENT_NAME",\n' +
      '  "transcript_en": "clean English version of the message",\n' +
      '  "referenced_site_name": null,\n' +
      '  "scheduled_date": "YYYY-MM-DD if a future date is mentioned, else null",\n' +
      '  "structured_payload": {\n' +
      '    "hours_claimed": null,\n' +
      '    "install_units": null,\n' +
      '    "turf_units": null,\n' +
      '    "item": null,\n' +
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

  // Detect typed message language immediately (if non-audio) so 1:1 replies mirror the worker's actual typed language
  if (!isAudioMsg && rawText) {
    const typedLang = CONFIG.detectTypedMessageLanguageIso(rawText);
    if (typedLang) {
      recordCallerSpokenLanguage(speakerPhone, typedLang);
    }
  }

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

  // Transcribe voice note now (recording spoken language ISO directly from waveform)
  if (isAudioMsg) {
    rawText = await transcribeInboundAudioNote(CONFIG, audioBuffer, audioMimeType, speakerPhone);
    if (!rawText) {
      return await dM(dispatchTarget, '⚠️ Could not transcribe that voice note clearly. Please try again.');
    }
    console.log('[Voice Ingress] ' + (callerIdentity.name) + ' [' + resolveCallerReplyLanguage(speakerPhone, worker, null) + ']: "' + rawText.slice(0, 180) + '"');
  }

  if (!rawText) return;
  let trimmed = rawText.trim();

  // 2A. Auto-Drop Queued Cold-Window 3-Button Receipt Cards / Reports & Short-Circuit Wake-Up Replies ("Update", "Open", "View")
  if (typeof CONFIG.flushQueuedColdDeliveriesOnInboundReply === 'function') {
    const flushedCold = await CONFIG.flushQueuedColdDeliveriesOnInboundReply(CONFIG, speakerPhone).catch(() => null);
    const droppedAnyCold = ((flushedCold?.textCount || 0) + (flushedCold?.pdfCount || 0) + (flushedCold?.buttonCardCount || 0)) > 0;
    if (droppedAnyCold && /^(?:update|updates|view|open|show|card|cards|full|yes|ok|okay|ready)[.!]?$/i.test(trimmed)) {
      return;
    }
  }

  // 2A-JOY. Active Proactive `/joy` Broadcast Session (Armed or Editing Message)
  const activeJoySess = typeof getActiveJoySessionForSpeaker === 'function'
    ? getActiveJoySessionForSpeaker(speakerPhone)
    : null;
  if (activeJoySess && (activeJoySess.phase === 'ARMED' || activeJoySess.phase === 'EDIT_CAPTION') && !trimmed.startsWith('/')) {
    const handledJoyText = await ingestProactiveJoyPayload({
      config: CONFIG,
      speakerPhone,
      dispatchTarget,
      textOrTranscript: trimmed,
      mediaItems: [],
      allSites,
      allContacts,
      lookupMaps
    });
    if (handledJoyText) return;
  }

  // 2B. 20-Minute Stray-Ticket "Correction:" / "Cancel Ticket" Auto-Closer (Item #10)
  const strayCorrection = detectRecentStrayTicketCorrection(trimmed, speakerPhone);
  if (strayCorrection) {
    const closeOut = await autoCloseRecentStrayTicket(CONFIG, strayCorrection, callerIdentity, speakerPhone, dispatchTarget);
    if (closeOut.closed) {
      if (!closeOut.continueWithCleanedText) {
        return;
      }
      trimmed = closeOut.continueWithCleanedText.trim();
    }
  }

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

  // 4. Pending Multi-Court Location Selection (Supports Full Conversational Voice Sentences > 45 chars — Item #7!)
  const cleanSpeaker = String(speakerPhone || dispatchTarget || '').replace(/\D/g, '');
  const pendingSelection = pendingCourtSelections.get(speakerPhone) || pendingCourtSelections.get(cleanSpeaker) || null;
  if (pendingSelection && (Date.now() - pendingSelection.timestamp <= MULTI_COURT_SELECT_TTL_MS)) {
    const candidates = Array.isArray(pendingSelection.candidates)
      ? pendingSelection.candidates
      : (Array.isArray(pendingSelection.sites) ? pendingSelection.sites : []);

    const isLikelyUnrelatedCommand =
      trimmed.startsWith('/') ||
      trimmed.endsWith('?') ||
      /\b(?:hours\s+this\s+week|i\s+worked\s+\d+|approve\s+pay|create\s+estimate|who\s+owes)\b/i.test(trimmed);

    if (!isLikelyUnrelatedCommand && candidates.length > 0) {
      const numOnlyMatch =
        trimmed.match(/^(?:option\s*#?\s*|number\s*#?\s*|#\s*)?(\d{1,2})[.]?$/i) ||
        trimmed.match(/\b(?:option|number)\s*(\d{1,2})\b/i);

      let chosenSite = null;
      if (numOnlyMatch) {
        const idx = parseInt(numOnlyMatch[1], 10) - 1;
        if (candidates[idx]) chosenSite = candidates[idx];
      }

      // Match spoken court index (e.g. "I'm working over on Court 4 today") against candidates first
      if (!chosenSite) {
        const spokenCtNum = trimmed.match(/\b(?:court|ct|pista|cancha|terrain)\s*#?\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b/i);
        if (spokenCtNum) {
          const wordToDigit = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' };
          const targetNum = wordToDigit[spokenCtNum[1].toLowerCase()] || spokenCtNum[1];
          const numHits = candidates.filter(c => {
            const disp = getSiteDisplayName(c).toLowerCase();
            const cMatch = disp.match(/\b(?:court|ct)\s*#?\s*(\d{1,2})\b/i) || disp.match(END_NUM_RX);
            return cMatch && cMatch[1] === targetNum;
          });
          if (numHits.length === 1) {
            chosenSite = numHits[0];
          }
        }
      }

      if (!chosenSite && trimmed.length <= 240) {
        chosenSite = findMatchingSite(candidates, trimmed, null, lookupMaps, {
          speakerPhone,
          strictExplicitOnly: true
        });
      }

      if (chosenSite) {
        pendingCourtSelections.delete(speakerPhone);
        pendingCourtSelections.delete(cleanSpeaker);

        // If this pending selection came from a Day-1 ungeocoded pin drop, lock the GPS coordinates into Airtable `Sites` too!
        if (Number.isFinite(pendingSelection.surveyLat) && Number.isFinite(pendingSelection.surveyLon)) {
          const locationColName = (airtableSchemaCache.sitesFields || []).find(k => k.toLowerCase() === 'site location') || 'Site location';
          const coordStr = pendingSelection.surveyLat.toFixed(6) + ', ' + pendingSelection.surveyLon.toFixed(6);
          const existingLoc = String(chosenSite.fields?.[locationColName] || '').trim();
          const prevNote = String(chosenSite.fields?.['Last Note'] || '');
          const stamp = ('[DAY-1 GPS PIN SURVEYED] ' + (callerIdentity?.name || 'Field Crew') + ' locked coordinates (' + coordStr + ').');
          const patch = { 'Last Note': prevNote ? (stamp + '\n' + prevNote.slice(0, 700)) : stamp };
          if (!existingLoc) {
            patch[locationColName] = pendingSelection.surveyAddress ? (pendingSelection.surveyAddress + ' (' + coordStr + ')') : coordStr;
          }
          memoryCache.coordinates.set(chosenSite.id, { lat: pendingSelection.surveyLat, lon: pendingSelection.surveyLon });
          await airtableWriteWithAutoDrop('Sites', patch, chosenSite.id).catch(() => {});
          getCachedSites(true).catch(() => {});
        }

        return await completeSiteBindingFlow(chosenSite, worker, callerIdentity, dispatchTarget, speakerPhone);
      }
    }
  } else if (pendingSelection) {
    pendingCourtSelections.delete(speakerPhone);
    pendingCourtSelections.delete(cleanSpeaker);
  }

  // 4B. Conversational "Switch to [Court Name]" / "Wrong court, move to [Court Name]" Field Sweep Mover
  const switchSweepMatch = trimmed.match(/^(?:wrong\s+court[,\s:-]*|move\s+(?:that|this|update|report|video|sweep)\s+to\s+|switch\s+(?:court\s+)?to\s+|cambiar\s+a\s+|changer\s+pour\s+)(.+)$/i);
  if (switchSweepMatch && switchSweepMatch[1]) {
    const targetCourtQuery = switchSweepMatch[1].trim();
    const recentSweep = recentLoggedSweepsByPhone.get(cleanSpeaker);
    const hasRecentSweep = Boolean(recentSweep && (Date.now() - (recentSweep.updatedAtMs || 0) <= RECENT_SWEEP_SWITCH_TTL_MS));

    if (hasRecentSweep || !hasSupervisorAccess) {
      const targetSite = findMatchingSite(allSites, targetCourtQuery, null, lookupMaps, {
        speakerPhone,
        strictExplicitOnly: true
      });
      if (targetSite) {
        await relocateRecentFieldSweepToCourt({
          config: CONFIG,
          speakerPhone,
          dispatchTarget,
          targetSite,
          sweepKey: recentSweep?.sweepKey || null,
          worker,
          callerIdentity
        });
        return;
      }
    }
  }

  // 5. Pending Unbound Media Recovery (User Replied With Court Name After Buffered Photo/Video — up to 180 chars for voice!)
  const pendingMedia = pendingUnboundMediaBatches.get(speakerPhone);
  if (pendingMedia && (Date.now() - pendingMedia.timestamp <= UNBOUND_MEDIA_TTL_MS)) {
    if (trimmed.length <= 180 && !trimmed.startsWith('/') && !trimmed.endsWith('?')) {
      const recoverySite = findMatchingSite(allSites, trimmed, null, lookupMaps, {
        speakerPhone,
        strictExplicitOnly: true
      });
      if (recoverySite) {
        hydrateUserSiteMap(speakerPhone, recoverySite.id);
        return await replayPendingUnboundMediaBatch(speakerPhone, recoverySite, dispatchTarget);
      }
    }
  } else if (pendingMedia) {
    pendingUnboundMediaBatches.delete(speakerPhone);
  }

  // 6. Pending Install Kit Sign-Off Session (Right After `/installkit` or `Pack new kit`)
  const normKitSpeaker = typeof normalizeKitSessionPhone === 'function' ? normalizeKitSessionPhone(speakerPhone) : speakerPhone;
  const pendingKitSession = pendingInstallKitSignoffs.get(normKitSpeaker) || pendingInstallKitSignoffs.get(speakerPhone);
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
    pendingInstallKitSignoffs.delete(normKitSpeaker);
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

  if (/^(?:\/(?:checkin|bind)|check\s*me\s*in\s*to|check\s*in\s*to|check\s*into)\b/i.test(trimmed)) {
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

  // `/joy` Proactive Multi-Court Client Broadcast Staging & Deduplicated Preview
  if (/^\/joy(?:\s+|$)/i.test(trimmed)) {
    return await armProactiveJoyBroadcastSession({
      config: CONFIG,
      rawCommand: trimmed,
      speakerPhone,
      dispatchTarget,
      callerIdentity,
      isAuthorized: hasSupervisorAccess || hasFinanceAccess,
      allSites,
      allContacts,
      boundSite: site,
      lookupMaps
    });
  }

  // `/resend-pdf` QBO Supplier Bill PDF Voucher Backfill & Re-Delivery
  if (/^\/(?:resend-pdf|resendpdf|backfill-pdf|voucher-pdf)\b/i.test(trimmed)) {
    if (!hasPayrollAccess && !isMasterAdmin) {
      return await dM(dispatchTarget, '🔒 Backfilling or re-sending contractor PDF Tax Vouchers requires the *Payroll* or *Executive Leadership* role pill.');
    }
    return await resendOrBackfillContractorPdfVoucher(CONFIG, trimmed, allWorkers, dispatchTarget);
  }

  // `/pending` Scrollback Orphan Payroll & Receipt Sweeper
  if (/^(?:\/pending\b|show\s+pending\s+(?:payroll|receipts?|bills?)|pending\s+(?:payroll|receipts?))$/i.test(trimmed)) {
    if (!hasPayrollAccess) {
      return await dM(dispatchTarget, '🔒 Viewing and approving pending payroll & receipt cards requires the *Payroll* role pill.');
    }
    return await buildAndSendPendingPayrollOrphansCard(CONFIG, dispatchTarget);
  }

  // `/advance` / Travel-Float Ledger Command
  const advanceCmd = detectTravelAdvanceCommand(trimmed);
  if (advanceCmd) {
    if (!hasPayrollAccess && !isMasterAdmin) {
      return await dM(dispatchTarget, '🔒 Recording or inspecting travel advances requires the *Payroll* or *Executive Leadership* role pill.');
    }
    const handledAdv = await handleTravelAdvanceCommand({
      config: CONFIG,
      advanceIntent: advanceCmd,
      allWorkers,
      callerIdentity,
      dispatchTarget
    });
    if (handledAdv) return;
  }

  // `/ar` Direct Slash Command (with 1-Tap Overdue Invoice Reminder Buttons)
  if (/^\/ar\b/i.test(trimmed)) {
    if (!hasFinanceAccess) {
      return await dM(dispatchTarget, '⚠️ Access Denied. QuickBooks AR Aging lookups require *Executive Leadership*, *Finance*, or *Sales* access.');
    }
    return await routeFinanceQboActionToModule({
      config: CONFIG,
      rawText: trimmed.replace(/^\/ar\s*/i, '') || 'AR Aging overdue balances',
      triage: null,
      callerIdentity,
      dispatchTarget,
      dM,
      sendButtonsWithConfig
    });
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

  // `/refresh` -> Flushes Sites, Workers, Contacts, Assignments, Inventory, Equipment AND Oracle Blueprints!
  if (/^\/refresh\b/i.test(trimmed)) {
    const [ , , , , , invList, equipList ] = await Promise.all([
      getCachedSites(true),
      getCachedWorkers(true),
      getCachedContacts(true),
      getCachedOpenAssignments(true),
      syncOracleDocs(true),
      (inventory && typeof inventory.refreshInventoryCache === 'function')
        ? inventory.refreshInventoryCache(CONFIG, true).catch(() => [])
        : Promise.resolve([]),
      (inventory && typeof inventory.refreshEquipmentCache === 'function')
        ? inventory.refreshEquipmentCache(CONFIG, true).catch(() => [])
        : Promise.resolve([])
    ]);
    return await dM(
      dispatchTarget,
      '🔄 *TITAN OS | RAM, INVENTORY & ORACLE REFRESHED*\n' +
      '• Sites: ' + (memoryCache.sites?.length || 0) +
      ' | Workers: ' + (memoryCache.workers?.length || 0) +
      ' | Contacts: ' + (memoryCache.contacts?.length || 0) +
      '\n• Inventory SKUs: ' + (Array.isArray(invList) ? invList.length : 'Synced') +
      ' | Equipment Assets: ' + (Array.isArray(equipList) ? equipList.length : 'Synced') +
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

  // 9A-00. First-Touch Daily Outdoor Psychrometric Check on Active Bound Court (3h RAM cached)
  if (site && !isExecutiveOrOperationalSite(site)) {
    ensureFirstTouchDailyWeatherTripwire(site, callerIdentity?.name || 'Field Crew', dispatchTarget, speakerPhone).catch(() => {});
  }

  // 9A-0. 90-Second Post-Photo Receipt Clarification Interceptor (Prevents post-receipt notes from turning into Court Bills or Dispatch Runs!)
  if (isReceiptOrReturnSlipClarificationNotDispatch(trimmed, speakerPhone)) {
    const freshMedia = getFreshMediaContextForPhone(speakerPhone, 5 * 60 * 1000);
    if (freshMedia && freshMedia.assignmentId) {
      try {
        const recs = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + freshMedia.assignmentId + '\''));
        if (recs.length > 0) {
          const prevNotes = String(recs[0].fields?.['Notes'] || '');
          const noteAdd = ('[WORKER RECEIPT NOTE ' + new Date().toISOString() + '] ' + callerIdentity.name + ': "' + trimmed.slice(0, 240) + '"');
          await airtableWriteWithAutoDrop('Daily Assignments', {
            'Notes': prevNotes ? (prevNotes + '\n' + noteAdd) : noteAdd
          }, freshMedia.assignmentId);
        }
      } catch (e) {}
    }
    const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, null);
    let rcptNoteAck =
      '🧾 *Receipt Note Logged:* Attached your clarification (`"' + trimmed.slice(0, 120) + '"`) to your receipt' +
      (freshMedia?.refId ? (' `#' + freshMedia.refId + '`') : '') + '.';
    if (replyLang !== 'en') rcptNoteAck = await translateTextToTargetLanguage(rcptNoteAck, replyLang);
    return await dM(dispatchTarget, rcptNoteAck);
  }

  // 9A-0A. Orillia Shop Machinery Breakdown & Pre-Paint 3-Point QC Gate (Runs BEFORE generic broken-tool or customer court maintenance)
  const orilliaShopSig = typeof detectOrilliaShopEquipmentOrPrePaintQcSignal === 'function'
    ? detectOrilliaShopEquipmentOrPrePaintQcSignal(trimmed, site)
    : null;
  if (orilliaShopSig) {
    const handledOrillia = await handleOrilliaShopEquipmentOrPrePaintQcFlow({
      config: CONFIG,
      signalObj: orilliaShopSig,
      rawText: trimmed,
      allSites,
      allWorkers,
      boundSite: site,
      lookupMaps,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    if (handledOrillia) return;
  }

  // 9A-0B. Broken-Tool / Field Equipment Failure Detector ("Drill broke, we will buy new drill tomorrow")
  if (detectBrokenToolOrEquipmentSignal(trimmed)) {
    await recordBrokenToolFieldSignal(CONFIG, {
      summary: trimmed,
      site: site || null,
      worker,
      callerIdentity,
      speakerPhone,
      dispatchTarget
    });
    return;
  }

  // 9A-1. Zero-UI Conversational Rent Payment Workflow ($800 E-Transfer / Cash -> QBO SalesReceipt + PDF Voucher)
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

  // 9A-2. Executive AP Bonus / Custom Subcontractor Voucher Staging ("Can you create $1000 bonus voucher payment for Yeikol")
  const execBonusReq = typeof detectExecutiveContractorBonusOrBillRequest === 'function'
    ? detectExecutiveContractorBonusOrBillRequest(trimmed, allWorkers)
    : null;
  if (execBonusReq) {
    if (!hasPayrollAccess && !isMasterAdmin) {
      return await dM(dispatchTarget, '🔒 Creating subcontractor bonus or custom AP Supplier Bill vouchers requires the *Payroll* or *Executive Leadership* role pill.');
    }
    const bonusWorker = execBonusReq.workerRecord;
    const bonusPhone = normalizePhoneLookupKey(
      bonusWorker?.fields?.['WhatsApp Number'] ||
      bonusWorker?.fields?.['Phone E164'] ||
      bonusWorker?.fields?.['Phone'] ||
      ''
    );
    const bonusSite = findMatchingSite(allSites, trimmed, null, lookupMaps, { strictExplicitOnly: true });
    await stagePayrollPillApprovalSubmission(CONFIG, {
      worker: bonusWorker,
      callerIdentity: { name: String(bonusWorker?.fields?.['Full Name'] || 'Subcontractor').trim() },
      speakerPhone: bonusPhone,
      dispatchTarget,
      submissionKind: 'BONUS_AP_VOUCHER',
      customAmountCad: execBonusReq.amountCad,
      customScopeLabel: execBonusReq.scopeLabel,
      explicitNoHst: execBonusReq.explicitNoHst,
      stagedByExecutive: true,
      matchedSite: bonusSite,
      rawTranscript: trimmed
    });
    return;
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

  // 9B. Worker Weekly Hours Submission -> Unified Payroll Pill Engine (with WTD tally + 15m dedup + PDF voucher)
  const deterministicHours = extractDeterministicWeeklyHours(trimmed);
  if (deterministicHours !== null) {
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

  // 9C. Natural Worker Turf / Court / Compound / Half-Court Draw Request
  const naturalWorkerPayout = detectNaturalWorkerPayoutRequest(trimmed, hasFinanceAccess, worker, speakerPhone);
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

  // 9J. Ambient @Mention Direct Relay (@FirstName or @SiteName — Strict Fuzzy Guard)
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

    case 'BROKEN_TOOL_REPORT': {
      await recordBrokenToolFieldSignal(CONFIG, {
        summary: triage?.transcript_en || trimmed,
        site: site || null,
        worker,
        callerIdentity,
        speakerPhone,
        dispatchTarget
      });
      return;
    }

    case 'PAYROLL_SUBMISSION': {
      // Run `stagePayrollPillApprovalSubmission` guardrails first so small-dollar hardware ("$45.19 shutter")
      // or payment questions ("E-Transfer?") or `[Hourly Only]` workers NEVER slip through AI triage into Court Bills!
      const aiHours = Number(triage?.structured_payload?.hours_claimed);
      const aiTurf = Number(triage?.structured_payload?.turf_units);
      const aiUnitsRaw = Number(triage?.structured_payload?.install_units);

      if (Number.isFinite(aiHours) && aiHours > 0 && aiHours <= 115 && !(aiTurf > 0) && !(aiUnitsRaw > 0)) {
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

      const mentionsTurfFallback = /\b(?:turfs?|c[eé]sped|gazon)\b/i.test(trimmed);
      const isHalfHint = /\b(?:half|50%|0\.5|partial|medio|moiti[eé])\b/i.test(trimmed);
      const resolvedUnits = (Number.isFinite(aiUnitsRaw) && aiUnitsRaw > 0)
        ? aiUnitsRaw
        : (isHalfHint ? 0.5 : (isWorkerHourlyOnlyTier(worker) ? null : 1));

      return await handleEarlyCourtPayoutRequest(
        CONFIG,
        worker,
        callerIdentity,
        {
          rawText: triage?.transcript_en || trimmed,
          kind: (aiTurf > 0 || mentionsTurfFallback)
            ? 'TURF_INSTALL'
            : (resolvedUnits === 0.5 ? 'HALF_COURT_DRAW' : 'FULL_COURT_INSTALL'),
          turfUnits: (aiTurf > 0) ? aiTurf : (mentionsTurfFallback ? (resolvedUnits || 1) : 0),
          courtUnits: (aiTurf > 0 || mentionsTurfFallback) ? 0 : (resolvedUnits || 0),
          hoursUnits: (Number.isFinite(aiHours) && aiHours > 0) ? aiHours : 0,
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
      const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, null);
      let answer = null;
      if (oracle && typeof oracle.queryOracle === 'function') {
        answer = await oracle.queryOracle(CONFIG, trimmed, getActiveOracleURIs(), site);
      } else if (oracle && typeof oracle.answerTechnicalQuestion === 'function') {
        answer = await oracle.answerTechnicalQuestion(CONFIG, trimmed, getActiveOracleURIs(), site);
      }
      if (answer) {
        const localizedAnswer = replyLang !== 'en'
          ? await translateTextToTargetLanguage(answer, replyLang)
          : answer;
        return await dM(dispatchTarget, localizedAnswer);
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
      // Safety net: if a non-Finance field worker is asking about pay/reimbursements, route through guarded Payroll handler
      if (
        !hasFinanceAccess &&
        /\b(?:pay|payment|payout|money|draw|advance|hours|turf|install(?:ation)?|share|receipt|invoice)\b/i.test(trimmed) &&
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
            installUnits: isHalfFallback ? 0.5 : (isWorkerHourlyOnlyTier(worker) ? null : 1),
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
      // Check if a worker hit PASSIVE_CHITCHAT with a payment-method question or small-dollar receipt clarification
      const passivePayGuard = inspectPayrollMessageGuardrails(trimmed, speakerPhone);
      if (passivePayGuard.blocked && passivePayGuard.kind === 'PAYMENT_QUESTION_OR_MATH_CHAT' && !hasFinanceAccess) {
        const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, null);
        let noteReply =
          '💬 *Payroll Note:* Approved payouts settle via *Interac e-Transfer*. Whenever you\'re ready to submit for this week, send your total hours worked (e.g., *"I worked 35 hours"*)' +
          (isWorkerHourlyOnlyTier(worker) ? '.' : ' or completed court/turf scope.');
        if (replyLang !== 'en') noteReply = await translateTextToTargetLanguage(noteReply, replyLang);
        return await dM(dispatchTarget, noteReply);
      }

      if (trimmed.length >= 18 && !/^(hi|hello|hey|ok|okay|thanks|thank you|good morning|morning|sounds good|got it|copy|roger)\b/i.test(trimmed)) {
        storePassiveDarkMatterNote(
          CONFIG,
          trimmed,
          callerIdentity.name,
          site ? getSiteDisplayName(site) : 'Team Pulse'
        ).catch(() => {});
      }

      const replyLang = resolveCallerReplyLanguage(speakerPhone, worker, null);
      let greeting = /^(hi|hello|hey|good morning|morning|hola|bonjour|habari|namaste)\b/i.test(trimmed)
        ? ('👋 Morning ' + (callerIdentity.name.split(/\s+/)[0]) + '! ' + (site ? ('Bound to *' + getSiteDisplayName(site) + '*. ') : '') + 'Send a pin, site video, kit sign-off, hours, or question anytime.')
        : ('👍 Got it, ' + (callerIdentity.name.split(/\s+/)[0]) + ' — logged to Titan Pulse.');

      if (replyLang !== 'en') {
        greeting = await translateTextToTargetLanguage(greeting, replyLang);
      }
      return await dM(dispatchTarget, greeting);
    }
  }
}
// === END OF CHUNK 16 OF 18 ===
// === START OF CHUNK 17 OF 18 ===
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

function summarizeInboundMessageForFlightRecorder(message = {}) {
  try {
    const mType = String(message.type || 'unknown');
    if (mType === 'text') {
      return String(message.text?.body || '').slice(0, 110);
    }
    if (mType === 'interactive') {
      const btnId = message.interactive?.button_reply?.id || message.interactive?.list_reply?.id || '';
      const btnTitle = message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || '';
      return ('[' + btnId + '] ' + btnTitle).trim().slice(0, 110);
    }
    if (mType === 'location') {
      const lat = message.location?.latitude;
      const lon = message.location?.longitude;
      return ('GPS ' + (Number.isFinite(lat) ? lat.toFixed(5) : '?') + ', ' + (Number.isFinite(lon) ? lon.toFixed(5) : '?'));
    }
    if (mType === 'image' || mType === 'video') {
      const cap = String(message[mType]?.caption || '').trim();
      return cap ? ('Caption: "' + cap.slice(0, 90) + '"') : ('Media ID ' + String(message[mType]?.id || '').slice(0, 18));
    }
    if (mType === 'audio' || mType === 'voice') {
      return ('Audio ID ' + String(message[mType]?.id || '').slice(0, 18));
    }
    if (mType === 'contacts' || Array.isArray(message.contacts)) {
      const count = Array.isArray(message.contacts) ? message.contacts.length : 1;
      return (count + ' Contact Card(s)');
    }
    return mType;
  } catch (e) {
    return 'webhook_event';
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

            // Mark 24-hour customer service window warm in both server proactive cache and whatsapp.js + Supabase
            markRecipient24hWindowWarmInServerCache(speakerPhone);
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
              const norm = normalizePhoneLookupKey(
                w.fields['WhatsApp Number'] ||
                w.fields['Phone E164'] ||
                w.fields['Phone'] ||
                w.fields['Mobile'] ||
                ''
              );
              if (!norm || norm.length < 10) return false;
              if (norm === speakerPhone) return true;
              if (norm.length <= 11 && speakerPhone.length <= 11) {
                return norm.slice(-10) === speakerPhone.slice(-10);
              }
              return false;
            }) || null;

            const snippetForLog = summarizeInboundMessageForFlightRecorder(message);

            if (!worker && speakerPhone !== CONFIG.meta.targetVerifiedPhone) {
              const extCtx = resolveExternalSubscriberContext(speakerPhone, allSites, allContacts);
              const extRoleTag = extCtx.matchedSites.length > 0 ? 'Subscriber' : 'External Prospect';
              const extNameTag = extCtx.clientName ? (extCtx.clientName + ' +' + speakerPhone) : ('+' + speakerPhone);
              recordInboundWebhookFingerprint(extNameTag, extRoleTag, message.type || 'text', snippetForLog);
              console.log('[Webhook Ingress] ' + extNameTag + ' [' + extRoleTag + '] | type=' + (message.type || 'text') + ' | ' + snippetForLog);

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

            const roleSiteBadge = (rolesList[0] || (isMasterAdmin ? 'Executive Leadership' : 'Field Crew')) + (site ? (' @ ' + getSiteDisplayName(site)) : '');
            recordInboundWebhookFingerprint(
              callerIdentity.name,
              roleSiteBadge,
              message.type || 'text',
              snippetForLog
            );
            console.log('[Webhook Ingress] ' + callerIdentity.name + ' (' + roleSiteBadge + ') | type=' + (message.type || 'text') + ' | ' + snippetForLog);

            // If caller re-opened their 24h window via pin, photo, video, contact card, or button tap (non-text/audio), auto-drop any queued cold 3-button cards / PDFs now
            if (
              message.type !== 'text' &&
              message.type !== 'audio' &&
              message.type !== 'voice' &&
              typeof CONFIG.flushQueuedColdDeliveriesOnInboundReply === 'function'
            ) {
              await CONFIG.flushQueuedColdDeliveriesOnInboundReply(CONFIG, speakerPhone).catch(() => {});
            }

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

// ====================================================================
// 5. DIRECT META WABA / MAID-v25 COLD TEMPLATE ENGINE (PART 1: MEDIA-ID & INTROSPECTION)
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
 * or `fetchWithExponentialBackoff` fallback), guaranteeing multi-WABA System User tokens bind media
 * to the phone-owning WABA without signed-URL expiry or Error 131053 rejections.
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
          headers: { 'User-Agent': 'TitanOS/6.5.4', 'Accept': 'image/jpeg,image/png' }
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

/**
 * Builds ordered candidate WABA template shapes, prioritizing:
 * 1. Exact preferred template names matching `preferredLocalePrefix` (e.g. `fr` / `fr_CA` for Quebec Joy Cannon, `en` otherwise)
 * 2. Exact preferred template names in any introspected approved locale (so Quebec falls back cleanly to `en` wrapper if no `fr` template exists yet)
 * 3. Other non-ops approved client templates (isolating internal `titan_ops_alert` unless `allowOpsFallback` is true)
 */
function buildOrderedTemplateCandidates(approvedShapes = [], preferredNames = [], opts = {}) {
  const ordered = [];
  const seen = new Set();
  const prefLocalePrefix = String(opts.preferredLocale || 'en').trim().toLowerCase().slice(0, 2);
  const allowOpsFallback = opts.allowOpsFallback !== false;

  const pushIfNew = (tpl) => {
    if (!tpl) return;
    if (!allowOpsFallback && tpl.name.toLowerCase() === 'titan_ops_alert') return;
    const key = tpl.name + '::' + tpl.language;
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(tpl);
    }
  };

  // Pass 1: Preferred names matching preferred locale family (e.g. `fr` / `fr_CA` for Quebec, `en` / `en_US` for ROC/US)
  for (const rawPref of preferredNames) {
    const pref = String(rawPref || '').trim().toLowerCase();
    if (!pref) continue;
    for (const tpl of approvedShapes) {
      if (tpl.name.toLowerCase() === pref && String(tpl.language || '').toLowerCase().startsWith(prefLocalePrefix)) {
        pushIfNew(tpl);
      }
    }
  }

  // Pass 2: Preferred names in any approved WABA locale (e.g. `en` template carrying French body parameters when `fr` template isn't registered yet)
  for (const rawPref of preferredNames) {
    const pref = String(rawPref || '').trim().toLowerCase();
    if (!pref) continue;
    for (const tpl of approvedShapes) {
      if (tpl.name.toLowerCase() === pref) {
        pushIfNew(tpl);
      }
    }
  }

  // Pass 3: Remaining non-auth approved templates
  for (const tpl of approvedShapes) {
    if (tpl.category === 'AUTHENTICATION' || tpl.name === 'hello_world') continue;
    pushIfNew(tpl);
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
      if (/project|site|court|club|venue|location|name|terrain/.test(lower)) val = courtName;
      else if (/milestone|stage|gate|phase|task|status|alert|etape/.test(lower) && idx <= 1) val = phaseLabel;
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
 * Core Multi-WABA Safe Template Sender (ENTRY #185 Strict Locale Lock):
 * Sends via Meta Graph `v25.0` WITH `messaging_account_id: wabaId` (`MAID-v25`), falling back across
 * `v22.0` + MAID and standard `v21.0`, probing `media_id` -> `image_link` and locking strictly to the
 * introspected `shape.language` (never probing unapproved `en_GB` / cross-locale codes that mask real errors).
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

  // Strict introspected locale lock (only probes fallback `en` if shape came from a synthetic non-introspected stub)
  const localeCandidates = shape.id
    ? [shape.language || 'en']
    : [...new Set([shape.language || 'en', 'en'].filter(Boolean))];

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
// === END OF CHUNK 17 OF 18 ===
// === START OF CHUNK 18 OF 18 ===
// ====================================================================
// 5. DIRECT META WABA / MAID-v25 COLD TEMPLATE ENGINE (PART 2: OPS & QC fr-CA JOY CANNON)
// ====================================================================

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

    let candidates = buildOrderedTemplateCandidates(approvedShapes, preferredNames, {
      preferredLocale: 'en',
      allowOpsFallback: true
    });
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
    const detailsText = sanitizeMetaTemplateParam(opts.details, 'Actionable field or dispatch update waiting. Reply to open session.', 165);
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
 * over Meta Graph v25.0 + `messaging_account_id` (`MAID-v25`), with automatic geospatial
 * Quebec (`fr-CA`) French parameter & template locale negotiation so Quebec subscribers
 * receive Québécois French outside the 24h window without leaking internal `titan_ops_alert`
 * cards to external clients.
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

    const matchedSite = opts.targetSite || (
      opts.courtName && Array.isArray(memoryCache.sites)
        ? memoryCache.sites.find(s => getSiteDisplayName(s).toLowerCase() === String(opts.courtName).trim().toLowerCase())
        : null
    );

    const isQcClient = Boolean(
      opts.clientLanguage === 'fr' ||
      (matchedSite && typeof CONFIG.isQuebecSite === 'function' && CONFIG.isQuebecSite(matchedSite))
    );
    const preferredLocale = isQcClient ? 'fr' : 'en';

    const preferredNames = [
      opts.templateName,
      isQcClient ? cfg?.meta?.clientTemplateNameFr : null,
      cfg?.meta?.clientTemplateName,
      ACTIVE_CLIENT_TEMPLATE_NAME,
      'court_status_update_v2',
      'court_status_update',
      'joy_cannon_update'
    ].filter(Boolean);

    let candidates = buildOrderedTemplateCandidates(approvedShapes, preferredNames, {
      preferredLocale,
      allowOpsFallback: false
    });
    if (candidates.length === 0) {
      candidates = [{
        name: String(opts.templateName || cfg?.meta?.clientTemplateName || 'court_status_update_v2').trim(),
        language: isQcClient ? 'fr' : 'en',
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

    let rawCourtName = String(opts.courtName || (matchedSite ? getSiteDisplayName(matchedSite) : 'Bounce Padel Court'));
    let rawPhaseLabel = String(opts.phaseLabel || (isQcClient ? 'Étape vérifiée' : 'Maintenance Complete'));
    let rawProgressLabel = String(opts.progressLabel || (isQcClient ? 'Prêt à jouer' : 'Ready for Play'));
    let rawLatestUpdate = String(opts.latestUpdate || (isQcClient
      ? 'L’étape du chantier Bounce Padel a été vérifiée sur place.'
      : 'Scheduled court maintenance is complete and the court is ready for play.'));

    if (isQcClient && typeof translateTextToTargetLanguage === 'function') {
      const [frPhase, frProg, frUpdate] = await Promise.all([
        translateTextToTargetLanguage(rawPhaseLabel, 'fr', 'fr-CA').catch(() => rawPhaseLabel),
        translateTextToTargetLanguage(rawProgressLabel, 'fr', 'fr-CA').catch(() => rawProgressLabel),
        translateTextToTargetLanguage(rawLatestUpdate, 'fr', 'fr-CA').catch(() => rawLatestUpdate)
      ]);
      rawPhaseLabel = frPhase || rawPhaseLabel;
      rawProgressLabel = frProg || rawProgressLabel;
      rawLatestUpdate = frUpdate || rawLatestUpdate;
    }

    const courtName = sanitizeMetaTemplateParam(rawCourtName, 'Bounce Padel Court', 110);
    const phaseLabel = sanitizeMetaTemplateParam(rawPhaseLabel, isQcClient ? 'Étape vérifiée' : 'Maintenance Complete', 120);
    const progressLabel = sanitizeMetaTemplateParam(rawProgressLabel, isQcClient ? 'Prêt à jouer' : 'Ready for Play', 100);
    const latestUpdate = sanitizeMetaTemplateParam(rawLatestUpdate, 'Scheduled court maintenance is complete and the court is ready for play.', 400);

    const failureReasons = [];
    for (const shape of candidates) {
      const attempt = await postApprovedTemplateMaidAware(cfg, cleanPhone, shape, {
        owningWabaId: cfg?.meta?.wabaId,
        targetSite: matchedSite || null,
        heroBuffer: opts.heroBuffer || null,
        heroImageUrl: opts.heroImageUrl || opts.imageUrl || null,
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

  whatsapp.dispatchPriorityTemplateCascade = async (cfg, toTarget, variablesObj = {}, headerImageUrl = null, explicitOpts = {}) => {
    const projectName = variablesObj?.projectName || 'Bounce Padel Court';
    const matchedSite = explicitOpts?.targetSite || (Array.isArray(memoryCache.sites)
      ? memoryCache.sites.find(s => getSiteDisplayName(s).toLowerCase() === String(projectName).trim().toLowerCase())
      : null);

    const resolvedClientLang = explicitOpts?.forceFrench === true
      ? 'fr'
      : (matchedSite && typeof CONFIG.getClientBroadcastLanguageForSite === 'function'
          ? CONFIG.getClientBroadcastLanguageForSite(matchedSite)
          : 'en');

    const res = await dispatchColdClientTemplate(cfg || CONFIG, toTarget, {
      targetSite: matchedSite || null,
      clientLanguage: resolvedClientLang,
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
  const whSnap = typeof getWebhookTelemetrySnapshot === 'function'
    ? getWebhookTelemetrySnapshot()
    : { totalWebhooksSinceBoot: 0, lastWebhookReceivedAtIso: null, lastWebhookSummary: 'None since boot' };

  res.status(200).json({
    ok: true,
    service: 'titan-os',
    version: CONFIG.version,
    runtimeHost: CONFIG.runtimeHost,
    bootedAtIso: CONFIG.bootedAtIso,
    webhookTelemetry: whSnap,
    wabaBridgeActive: Boolean(whatsapp && whatsapp.__directTemplateBridgeInstalled),
    gmailAutoPollEnabled: CONFIG.gmail.autoPollEnabled,
    screenshotSalesFanoutEnabled: CONFIG.gmail.screenshotSalesFanoutEnabled,
    oracleDocsActive: getActiveOracleURIs().length,
    sitesCached: Array.isArray(memoryCache.sites) ? memoryCache.sites.length : 0,
    workersCached: Array.isArray(memoryCache.workers) ? memoryCache.workers.length : 0
  });
});

app.get('/healthz', (_req, res) => {
  const whSnap = typeof getWebhookTelemetrySnapshot === 'function'
    ? getWebhookTelemetrySnapshot()
    : { totalWebhooksSinceBoot: 0, lastWebhookReceivedAtIso: null, lastWebhookSummary: 'None since boot' };

  res.status(200).json({
    ok: true,
    version: CONFIG.version,
    runtimeHost: CONFIG.runtimeHost,
    bootedAtIso: CONFIG.bootedAtIso,
    webhookTelemetry: whSnap,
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
    const tokenCtrl = new AbortController();
    const tokenTimer = setTimeout(() => tokenCtrl.abort(), 15000);
    let tokenRes = null;
    try {
      tokenRes = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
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
        }),
        signal: tokenCtrl.signal
      });
    } finally {
      clearTimeout(tokenTimer);
    }

    if (!tokenRes || !tokenRes.ok) {
      const errTxt = tokenRes ? await tokenRes.text().catch(() => '') : '';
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
  console.log('🌐 Host=' + (CONFIG.runtimeHost?.externalUrl || 'local/unset') + ' | Commit=' + (CONFIG.runtimeHost?.gitCommit || 'HEAD'));
  console.log('⚙️  WEB_CONCURRENCY=' + (process.env.WEB_CONCURRENCY || '1') + ' | Port=' + PORT);
  console.log('💳 Verified BPC Card=' + (CONFIG.companyCards?.verifiedLast4 || ['9840']).map(c => '*' + c).join(', ') + ' | 6-Lang Mirror=[' + (CONFIG.supportedWorkerLanguages || ['en','es','fr','sw','hi','pa']).join(',') + ']');
  console.log('📣 Joy Cannon V6.5.4: 5-Chapter Milestones + Armed /joy Broadcasts + ' + Math.round((CONFIG.mediaDebounceMs || 12000) / 1000) + 's Media Coalescer');
  console.log('🏭 Orillia Shop Guards: Equipment Needs-Service + Pre-Paint 3-Point QC ACTIVE');
  console.log('📧 Gmail Auto-Poller: DISABLED (Screenshot -> Sales Fan-Out ACTIVE)');
  console.log('💳 Payroll Pill Engine: ACTIVE (Clean 3-Btn Receipts + Guaranteed PDF Vouchers + /resend-pdf)');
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

  // Stage 1: Prime core Airtable & QBO/WABA caches ONCE so downstream queue hydrators reuse warm RAM instead of re-fetching Workers 4x
  await Promise.allSettled([
    getCachedSites(true),
    getCachedWorkers(true),
    getCachedContacts(true),
    getCachedOpenAssignments(true),
    hydrateQBOCache(),
    ensureWabaSubscribedAppsDirect(CONFIG),
    fetchApprovedWabaTemplatesDirect(CONFIG, true),
    (whatsapp && typeof whatsapp.hydrateWindowStatesFromSupabase === 'function')
      ? whatsapp.hydrateWindowStatesFromSupabase(CONFIG, true)
      : Promise.resolve()
  ]);

  // Stage 2: Hydrate durable finance/float queues & sync 7 Oracle blueprints into Gemini File API
  await Promise.allSettled([
    syncOracleDocs(true),
    (finance && typeof finance.hydrateAllDurableFinanceQueues === 'function')
      ? finance.hydrateAllDurableFinanceQueues(CONFIG)
      : Promise.resolve(),
    hydrateActiveTravelFloatsFromAirtable(CONFIG)
  ]);

  // 24-hour proactive Oracle RAG blueprint re-sync into Gemini File API (well under 48h URI expiration)
  setInterval(() => {
    syncOracleDocs(true).catch(err => {
      console.warn('[Oracle 24h Cron Warning]:', err.message);
    });
  }, CONFIG.gemini?.oracleUriRefreshTtlMs || (24 * 60 * 60 * 1000));

  // Scheduled operational crons (8 AM Maint Radar, Friday 4 PM Executive + 5-Day Schedule Briefing, Month-End Bookkeeping)
  startProactiveMaintenanceReminderCron();
  startFridayNewsletterCron();
  startMonthEndBookkeepingInventoryCron();

  console.log('[Titan OS] Atomic boot complete. Ready for Zero-UI WhatsApp field traffic.');
}

bootTitanOS().catch(err => {
  console.error('[Titan OS CRITICAL BOOT ERROR]:', err.message, err.stack || '');
});
// === END OF CHUNK 18 OF 18 ===


