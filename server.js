const RX_END = String.fromCharCode(36);
/**
 * TITAN OS V6.4.0 — HEADLESS WHATSAPP ERP ORCHESTRATOR, 24H WINDOW ENGINE & SUPPLIER PIPELINE
 * Module: server.js (CHUNK 1 OF 10)
 * Purpose: Single-Threaded Atomic Boot (WEB_CONCURRENCY=1), Loud Module Boot Diagnostics,
 *          Native Meta Webhooks (v21.0) with Async Delivery Telemetry, /deliveries Ring Buffer &
 *          Error 131047 Auto-Replay Hook, Supabase-Backed 24h Window State Hydration,
 *          Template-First Deduplicated 8 AM Maintenance Radar, Maintenance Date Reschedule Sync,
 *          Peer-Locked Warehouse Logistics Swarm, Phase 1 Supplier Pipeline (Shop -> JFab -> Site),
 *          Credential Sanitization, Rate-Limited Airtable Pacer & Universal 422 Schema Auto-Healer,
 *          Primary-Key Write-Lock & Zero-UI Ledger Self-Healer (/fix-avalon),
 *          Adaptive 10-Min Pro->Flash Circuit Breaker, Single/Batch & Conversational
 *          Contact-Name Subscriber Assignment with Plural Venue Expansion ('Subscribed Phones' +
 *          Deduplicated 'Contacts'), Additive Field Substrate/Blocker Hold Capture -> 'Supervisor'
 *          Broadcast, One-Tap Payroll Receipt Triage & Early Court Payout Staging, Autonomous
 *          Gate 2/5/7 BOM Depletion Trigger, Role-Scoped V1 Reports, Thread-Aware Gmail Copilot,
 *          and Two-Way Client Concierge with 'Sales' & 'Supervisor' Broadcast-and-Claim Ownership.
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
  return String(val).replace(/[\r\n\t]/g, '').trim() || fallback;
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

const crypto = require('crypto');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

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

// ====================================================================
// 1. GLOBAL CONFIGURATION & SECRETS
// ====================================================================
const PORT = process.env.PORT || 3000;

const CONFIG = {
  port: PORT,
  meta: {
    verifyToken: cleanEnv(process.env.META_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN),
    accessToken: cleanEnv(process.env.META_ACCESS_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_TOKEN),
    appSecret: cleanEnv(process.env.META_APP_SECRET),
    phoneNumberId: cleanEnv(process.env.META_PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.PHONE_NUMBER_ID),
    wabaId: cleanEnv(process.env.META_WABA_ID || process.env.WHATSAPP_WABA_ID || process.env.WABA_ID),
    clientTemplateName: cleanEnv(process.env.WA_CLIENT_TEMPLATE_NAME, 'court_status_update'),
    opsAlertTemplateName: cleanEnv(process.env.WA_OPS_ALERT_TEMPLATE_NAME, 'titan_ops_alert'),
    maintenanceReminderTemplateName: cleanEnv(process.env.WA_MAINT_REMINDER_TEMPLATE_NAME, 'maintenance_reminder'),
    targetVerifiedPhone: '14379287172',
    botPhoneNumber: '12892217329',
    graphApiUrl: 'https://graph.facebook.com/v21.0'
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
    authenticatedEmail: cleanEnv(process.env.GMAIL_ADDRESS, 'bburk@bouncepadelcourts.com').toLowerCase()
  }
};

// ====================================================================
// 1B. CANONICAL 9-GATE MILESTONE ENGINE (PASSIVE & CONDITIONAL RULES)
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

function siteHasLights(siteRecord) {
  if (!siteRecord || !siteRecord.fields) return false;
  const raw = siteRecord.fields['Lights'];
  if (raw === true) return true;
  const val = String(raw || '').trim().toLowerCase();
  return val === 'yes' || val === 'y' || val === 'true' || val === '1';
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

function getGateName(gateNumber, lang = 'en') {
  const num = parseInt(gateNumber, 10);
  const entry = GATE_CATALOG[num];
  if (!entry) return lang === 'es' ? ('Etapa ' + (num)) : ('Milestone ' + (num));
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
    const activeCleared = nums.filter(n => activeGateNums.includes(n));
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
  const milestoneTitleEn = getGateName(latestMilestoneNum, 'en');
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
      const name = getGateName(gNum, lang);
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
        const name = getGateName(n, lang);
        return GATE_CATALOG[n]?.passive ? ('' + (name) + ' (' + (passiveWord) + ')') : name;
      });
    }
  );

  out = out.replace(
    /\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\b/gi,
    (_, gNumStr) => {
      const gNum = parseInt(gNumStr, 10);
      const name = getGateName(gNum, lang);
      return GATE_CATALOG[gNum]?.passive ? ('' + (name) + ' (' + (passiveWord) + ')') : name;
    }
  );

  return out;
}

function extractMilestoneTitleFromText(text) {
  const s = String(text || '');
  const gateNumMatch = s.match(/\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\b/i);
  if (gateNumMatch) {
    return getGateName(gateNumMatch[1], 'en');
  }
  for (const entry of Object.values(GATE_CATALOG)) {
    if (s.toLowerCase().includes(entry.en.toLowerCase())) {
      return entry.en;
    }
  }
  return null;
}

CONFIG.GATE_CATALOG = GATE_CATALOG;
CONFIG.siteHasLights = siteHasLights;
CONFIG.getActiveGateNumbersForSite = getActiveGateNumbersForSite;
CONFIG.getGateName = getGateName;
CONFIG.computeSiteGateProgress = computeSiteGateProgress;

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
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_DELIVERY_RING_SIZE = 30;
let serverProCircuitOpenUntil = 0;

const pendingNewSiteRequests = new Map();
const pendingUnboundMediaBatches = new Map();
const pendingCourtSelections = new Map();
const pendingContactCardBatches = new Map();
const recentAssignedSubscriberCards = new Map();
const processedMessageIds = new Map();
const processedGmailIds = new Set();
const DEDUP_TTL_MS = 300 * 1000;
const draftingSessions = new Map();
const recentEmailThreadsBySender = new Map();
const clientReplySessions = new Map();
const activeAssignmentBroadcasts = new Map();
const recentMetaDeliveries = [];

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
    const raw = String(c.fields?.['WhatsApp Number'] || c.fields?.['Phone'] || c.fields?.['Mobile'] || '').replace(/\D/g, '');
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
  return mode === 'EXECUTIVE' || readiness.includes('OPERATIONAL') || name === 'factory';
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
      if (contactsMeta) airtableSchemaCache.contactsTable = contactsMeta.name;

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

CONFIG.getCachedOpenAssignments = getCachedOpenAssignments;
CONFIG.getCachedContacts = getCachedContacts;
CONFIG.getCachedSites = getCachedSites;
CONFIG.getCachedWorkers = getCachedWorkers;
CONFIG.airtableWriteWithAutoDrop = airtableWriteWithAutoDrop;
CONFIG.sendWhatsAppButtons = (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || CONFIG, target, body, btns);

// ====================================================================
// 2B. MULTILINGUAL FORENSIC PAYLOAD BUILDER, BOM HOOK & SITE BINDING
// ====================================================================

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
      generationConfig: { temperature: 0.0 }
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
    return urls[0];
  }
  return urls.join('\n');
}

function fireAutonomousGateBomTriggers(siteRecord, gateNumbers = []) {
  if (!siteRecord?.id || !inventory || typeof inventory.processMilestoneBOMDeduction !== 'function') return;
  const nums = Array.isArray(gateNumbers) ? gateNumbers : [gateNumbers];
  const bomTargets = new Set();

  for (const rawG of nums) {
    const g = parseInt(rawG, 10);
    if (!Number.isFinite(g)) continue;
    if (g >= 2) bomTargets.add(2);
    if (g >= 4) bomTargets.add(5);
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
}

function buildForensicLedgerPayloads({
  siteRecord,
  workerRecord,
  workerName,
  verifiedGates,
  workerNativeSummary,
  englishLedgerSummary,
  signedMediaUrls,
  discoveredSchema
}) {
  const isMaintenance = siteRecord?.fields?.['Workflow Mode'] === 'MAINTENANCE';
  const progress = computeSiteGateProgress(siteRecord, verifiedGates);
  const namedEnglishSummary = replaceGateNumbersWithNames(englishLedgerSummary, 'en', siteRecord);
  const namedWorkerSummary = replaceGateNumbersWithNames(workerNativeSummary || englishLedgerSummary, 'es', siteRecord);
  const primaryVideoUrl = Array.isArray(signedMediaUrls) && signedMediaUrls.length > 0 ? signedMediaUrls[0] : '';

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
    if (sitesColumns.length === 0 || sitesColumns.includes('Completion %')) {
      const colType = sitesTypes['Completion %'];
      siteFields['Completion %'] = colType === 'number' ? progress.percentInt : Number(progress.ratio.toFixed(2));
    }
  }

  if (primaryVideoUrl && (sitesColumns.length === 0 || sitesColumns.includes('Latest Video Link'))) {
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

  if (Array.isArray(signedMediaUrls) && signedMediaUrls.length > 0) {
    const mediaCandidates = ['Verified Image', 'Media Links', 'Video Link', 'Media URL', 'Latest Video Link'];
    const mediaCol = reportsColumns.find((col) => mediaCandidates.includes(col));
    if (mediaCol) {
      const formattedReportMedia = formatAirtableMediaValue(signedMediaUrls, reportsTypes[mediaCol]);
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
      ('🏁 *Milestone:* ' + (progress.milestoneTitleEn)),
      ('📊 *Progress:* ' + (progressBar)),
      '━━━━━━━━━━━━━━━━━━━━',
      namedEnglishSummary,
      primaryVideoUrl ? ('\n📸 *Latest Site Capture:*\n' + (primaryVideoUrl)) : ''
    ]
      .filter(Boolean)
      .join('\n');
  }

  return {
    siteFields,
    reportFields,
    joyCannonMessage,
    workerPunchCardSummary: namedWorkerSummary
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

      if (!isMaintenance) {
        if (singleGateMatch) {
          const gNum = parseInt(singleGateMatch[1], 10);
          if (targetSite) fireAutonomousGateBomTriggers(targetSite, gNum);

          const progress = computeSiteGateProgress(targetSite, gNum);
          const colType = airtableSchemaCache.sitesFieldTypes['Completion %'];

          enrichedPayload['Current Gate'] = progress.currentGateLabel;
          if (enrichedPayload['Completion %'] === undefined) {
            enrichedPayload['Completion %'] = colType === 'number'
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
          const colType = airtableSchemaCache.sitesFieldTypes['Completion %'];

          enrichedPayload['Current Gate'] = replaceGateNumbersWithNames(gateStr, 'en', targetSite);
          if (enrichedPayload['Completion %'] === undefined) {
            enrichedPayload['Completion %'] = colType === 'number'
              ? Math.round(ratio * 100)
              : Number(ratio.toFixed(2));
          } else if (colType === 'number' && enrichedPayload['Completion %'] <= 1 && ratio > 0) {
            enrichedPayload['Completion %'] = Math.round(enrichedPayload['Completion %'] * 100);
          }
        } else if (gateStr) {
          if (targetSite) {
            const lowerG = gateStr.toLowerCase();
            if (lowerG.includes('turf installed')) fireAutonomousGateBomTriggers(targetSite, 7);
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
      const extractedMilestoneTitle = extractMilestoneTitleFromText(rawGate);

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

      const rawMedia = enrichedPayload['Media Links'] || enrichedPayload['Verified Image'] || enrichedPayload['Video Link'];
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
            ? getGateName(parseInt(gateMatch[1], 10), 'en')
            : extractMilestoneTitleFromText(messageText);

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

          if (milestoneTitle && !headerLines.some(l => l.includes('Milestone:'))) {
            const projIdx = headerLines.findIndex(l => l.includes('Project:'));
            const insertAt = projIdx >= 0 ? projIdx + 1 : 2;
            headerLines.splice(insertAt, 0, ('🏁 *Milestone:* ' + (milestoneTitle)));
          }

          const narrativeLines = lines.slice(bodyStart, bodyEnd).filter(l => l.trim().length > 0);
          let processedNarrative = '';
          if (narrativeLines.length > 0) {
            const englishNarrative = await translateTextToEnglish(narrativeLines.join('\n'));
            processedNarrative = replaceGateNumbersWithNames(englishNarrative, 'en', matchedSite);
          }

          const rebuiltLines = [
            ...headerLines,
            ...(processedNarrative ? [processedNarrative] : []),
            ...(captureIdx >= 0 ? ['', ...lines.slice(captureIdx)] : [])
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

async function runForensicMediaBatch(batchObj) {
  if (metrics && typeof metrics.incrementMetric === 'function') {
    metrics.incrementMetric('remote_audits');
    if (batchObj?.site?.fields?.['Partner']) {
      metrics.incrementMetric('partner_installations_supervised');
    }
  }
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

function hydrateUserSiteMap(phone, siteId) {
  if (!phone || !siteId || !whatsapp.userActiveSiteMap) return;
  const cleanDigits = String(phone).replace(/\D/g, '');
  if (!cleanDigits) return;
  whatsapp.userActiveSiteMap.set(cleanDigits, siteId);
  if (cleanDigits.length === 10) whatsapp.userActiveSiteMap.set('1' + cleanDigits, siteId);
  else if (cleanDigits.length === 11 && cleanDigits.startsWith('1')) whatsapp.userActiveSiteMap.set(cleanDigits.slice(1), siteId);
}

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
    await whatsapp.bindSiteContext(CONFIG, selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone, dist, userLat, userLon, airtableWriteWithAutoDrop, fetchDadJoke, weatherStr);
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
    .replace(/^(?:\/?(?:checkin|bind)|check\s*me\s*in\s*to|check\s*in\s*to|check\s*into|bind\s*to|switch\s*to)\s*:?\s*/i, '')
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
    fetchDadJoke,
    weatherStr
  );

  await replayPendingUnboundMediaBatch(speakerPhone, matchedSite, dispatchTarget);
}

async function recoverPersistedSiteForWorker(allSites, worker, callerIdentity, speakerPhone, dispatchTarget) {
  let boundId = whatsapp.getUserBoundSiteId
    ? (whatsapp.getUserBoundSiteId(dispatchTarget) || whatsapp.getUserBoundSiteId(speakerPhone))
    : null;

  if (!boundId && whatsapp && typeof whatsapp.recoverDurableWorkerBinding === 'function') {
    try {
      const durableId = await whatsapp.recoverDurableWorkerBinding(CONFIG, speakerPhone || dispatchTarget);
      if (durableId) {
        boundId = durableId;
        hydrateUserSiteMap(speakerPhone, boundId);
        console.log('[Session Recovery] Restored durable Supabase binding for ' + (callerIdentity?.name || speakerPhone) + ' -> ' + (boundId));
      }
    } catch (err) {
      console.warn('[Session Recovery] Durable Supabase binding lookup failed:', err.message);
    }
  }

  if (!boundId && worker?.fields?.['Current Site Bound']) {
    const persisted = worker.fields['Current Site Bound'];
    const persistedId = Array.isArray(persisted) ? persisted[0] : persisted;
    if (persistedId && typeof persistedId === 'string') {
      boundId = persistedId;
      hydrateUserSiteMap(speakerPhone, boundId);
    }
  }

  if (!boundId && Array.isArray(allSites) && callerIdentity?.name) {
    const escapedName = String(callerIdentity.name).replace(new RegExp('[.*+?^\\x24{}()|[\\]\\\\]', 'g'), (m) => '\\' + m);
    const checkInRegex = new RegExp('\\[SITE BOUND\\]\\s*' + (escapedName) + '\\s+checked in', 'i');
    const matchingSites = allSites.filter(s => !isExecutiveOrOperationalSite(s) && checkInRegex.test(String(s.fields?.['Last Note'] || '')));

    if (matchingSites.length > 0) {
      matchingSites.sort((a, b) => {
        const tA = new Date(a.fields?.['Last Report Time'] || a.createdTime || 0).getTime();
        const tB = new Date(b.fields?.['Last Report Time'] || b.createdTime || 0).getTime();
        return tB - tA;
      });
      boundId = matchingSites[0].id;
      hydrateUserSiteMap(speakerPhone, boundId);
      console.log('[Session Recovery] Restored persisted site check-in for ' + (callerIdentity.name) + ' -> ' + (getSiteDisplayName(matchingSites[0])));
    }
  }

  return boundId;
}
// ====================================================================
// 2C. SINGLE, BATCH & CONVERSATIONAL SUBSCRIBER ENGINE + LEDGER HEALER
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
  const validCustomerSites = allSites.filter(s => !isExecutiveOrOperationalSite(s));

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
      const rawP = cf['WhatsApp Number'] || cf['Phone'] || cf['Mobile'] || cf['Phone E164'] || '';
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
        ('Send a quick voice note or text with the court(s) to assign (e.g., *"Assign ' + (staged[0].fullName) + ' to Fairgrounds Leaside courts"* or *"Fairgrounds Leaside Court 1 through Court 4"*).')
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
        ('⚠️ Couldn\'t match any court in `Sites` from:\n*"' + (effectiveInstr.slice(0, 160)) + '"*\n\nReply with the exact court or venue name (e.g., *"Fairgrounds Leaside Court 1 to 4"*), or reply *cancel* to clear.')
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

    for (const card of validPhoneCards) {
      const matchedExistingContact = card.existingContactId
        ? (allContacts || []).find(c => c.id === card.existingContactId)
        : (allContacts || []).find(c => {
            const cf = c.fields || {};
            const rawNum = cf['WhatsApp Number'] || cf['Phone'] || cf['Mobile'] || cf['Phone E164'] || '';
            const norm = normalizeContactCardPhoneDigits(rawNum);
            return norm && card.phoneE164 && norm.slice(-10) === card.phoneE164.slice(-10);
          });

      if (matchedExistingContact) {
        const prevSites = Array.isArray(matchedExistingContact.fields?.['Sites']) ? matchedExistingContact.fields['Sites'] : [];
        const mergedSiteLinks = [...new Set([...prevSites, ...matchedSiteIds])];
        await airtableWriteWithAutoDrop('Contacts', {
          'Sites': mergedSiteLinks
        }, matchedExistingContact.id).catch(() => {});
      } else {
        const contactPayload = {
          'Full Name': card.fullName,
          'Name': card.fullName,
          'WhatsApp Number': card.phoneE164,
          'Phone': ('+' + (card.phoneE164)),
          'Sites': matchedSiteIds,
          'Notes': ('Assigned via WhatsApp Contact Card to: ' + (updatedSiteNames.join(', ')) + (card.email ? (' | Email: ' + (card.email)) : '') + (card.orgName ? (' | Org: ' + (card.orgName)) : ''))
        };
        if (card.email) contactPayload['Email'] = card.email;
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

// ====================================================================
// 2D. V1 FIELD + FABRICATION REPORTS (EXECUTIVE) & iNOC MANAGER BRIEF
// ====================================================================

async function buildV1FieldOperationsReport(config) {
  try {
    const [sites, openAssignments] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true)
    ]);

    const customerSites = sites.filter(s => !isExecutiveOrOperationalSite(s));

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
      ('• Logistics / Swarm Runs: *' + (logisticsTickets.length) + '*\n') +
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

    const customerSites = sites.filter(s => !isExecutiveOrOperationalSite(s));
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
    'in', 'on', 'at', 'with', 'about', 'me', 'my', 'i', 'get', 'give', 'show', 'tell', 'please',
    'court', 'courts', 'site', 'sites', 'details', 'detail', 'config', 'configuration', 'specs',
    'specifications', 'directions', 'direction', 'location', 'map', 'lights', 'light', 'turf',
    'steel', 'color', 'colour', 'supplier', 'manufacturer', 'status', 'gate', 'address', 'info',
    'aframe', 'aframes', 'frame', 'frames', 'crate', 'crates', 'picked', 'picking', 'up', 'back', 'factory',
    'assign', 'subscriber', 'subscribers'
  ]);

  const queryTokens = qClean
    .split(/\s+/)
    .filter(w => w.length >= 2 && !stopWords.has(w));

  let bestSite = null;
  let bestScore = 0;

  for (const site of allSites) {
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

  const prompt = (
    'You are Titan OS, the head court operations assistant for Bounce Padel.\n' +
    'The user asked: "' + (rawQuestion) + '"\n\n' +
    'Here is the complete Airtable record for "' + (siteName) + '" (with linked Contacts/Workers resolved):\n' +
    (JSON.stringify(enrichedRecord, null, 2)) + '\n\n' +
    'Instructions:\n' +
    '1. Answer the user\'s question directly and accurately using ONLY the record above.\n' +
    '2. If the user asks for general court configuration or court details, present a crisp WhatsApp summary covering:\n' +
    '  - Site Name, Client Name / Partner, & Site location\n' +
    '  - Model Type, Manufacturer, & Foundation Type (note: any BPC Outdoor Super Panoramic court uses galvanized steel)\n' +
    '  - Steel Color, Turf Color, & Turf Supplier\n' +
    '  - Lights (from the "Lights" field) & Returnables on site ("A-Frames On Site", "Steel Crates On Site") if populated\n' +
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
    ('• *Lights / Foundation:* Lights: ' + (f['Lights'] || 'Unspecified') + ' | Foundation: ' + (f['Foundation Type'] || 'Unspecified') + '\n') +
    ('• *Deposit / Year:* ' + (f['Deposit Status'] || 'Unspecified') + ' | Year: ' + (f['Year Installed'] || 'Unspecified'));

  return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, fallbackCard);
}

async function executeLedgerQuery(config, queryText, dispatchTarget) {
  if (/\b(a[-\s]?frames?|steel\s+crates?|forgotten\s+crates?|where\s+are\s+(?:my|the|our)\s+crates?)\b/i.test(String(queryText || '')) && whatsapp.buildReturnablesTrackerCard) {
    const freshSites = await getCachedSites(true);
    const card = whatsapp.buildReturnablesTrackerCard(freshSites);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, card);
  }

  await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⏳ Querying Airtable ledgers...');
  try {
    let [sites, workers, contacts, openAssignments] = await Promise.all([
      getCachedSites(),
      getCachedWorkers(),
      getCachedContacts(),
      getCachedOpenAssignments()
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

    const customerCourts = sites.filter(s => !isExecutiveOrOperationalSite(s));
    console.log('[Ledger Query] Analyzing ' + (customerCourts.length) + ' Customer Courts, ' + (openAssignments.length) + ' Open Assignments, ' + (workers.length) + ' Workers, ' + (contacts.length) + ' Contacts');

    const lookupMaps = buildRecordLookupMaps(sites, workers, contacts);
    const fullSites = customerCourts.map(s => enrichRecordFields(s, lookupMaps));
    const fullAssignments = openAssignments.map(a => {
      const enriched = enrichRecordFields(a, lookupMaps);
      if (typeof enriched['Notes'] === 'string' && enriched['Notes'].length > 300) {
        enriched['Notes'] = enriched['Notes'].slice(0, 300);
      }
      return enriched;
    });
    const fullWorkers = workers.map(w => enrichRecordFields(w, lookupMaps));
    const fullContacts = contacts.slice(0, 150).map(c => enrichRecordFields(c, lookupMaps));

    const systemPrompt = (
      'You are Titan OS, the enterprise data analyst for Bounce Padel.\n' +
      'Current Date: ' + (new Date().toISOString().split('T')[0]) + '\n' +
      'The user asked: "' + (queryText) + '"\n\n' +
      'Calculate the exact answer strictly from the live Airtable JSON tables provided below.\n' +
      'Rules:\n' +
      '1. Count and list matching records accurately (inspect all fields on every record, including \'Deposit Status\', \'Year Installed\', \'Total Courts\', \'Site Status\', \'Workflow Mode\', \'Slab Pour Date\', \'Current Gate\', \'Manufacturer\', \'Model Type\', \'Steel Color\', \'Turf Color\', \'Turf Supplier\', \'Lights\', \'A-Frames On Site\', \'Steel Crates On Site\', \'A-Frames Retrieved\', \'Site location\', \'Client Name\', \'Partner\', and Worker \'Role\', \'Pay Tier\', \'Flat Court Rate\', \'Turf Rate\', \'Hourly Rate\', \'QBO Vendor Name\').\n' +
      '2. If \'Total Courts\' is specified on a site record, report both the site record count and the sum of courts.\n' +
      '3. Never hallucinate numbers or records. If a specific year does not appear on any record, list what deposit statuses or installation years ARE currently documented in the ledger.\n' +
      '4. Format concisely for WhatsApp with *bold* highlights and bullet points (no markdown tables).\n\n' +
      'AIRTABLE CUSTOMER SITES (' + (fullSites.length) + ' records):\n' +
      (JSON.stringify(fullSites)) + '\n\n' +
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
    const criticalItems = ['Glass', 'Steel', 'Turf', 'Neoprene'];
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
// 3A. ROLE-PILL BROADCAST & CLAIM ENGINE ('SALES' & 'SUPERVISOR' PILLS)
// ====================================================================

const CH5_ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}' + RX_END);

function resolveBroadcastRecipientWorkers(allWorkers = [], assignmentType = 'Service', botPhoneDigits = '') {
  try {
    const workersList = Array.isArray(allWorkers) ? allWorkers : [];
    const normalizedType = String(assignmentType || '').trim().toLowerCase();
    const isSales = normalizedType === 'sales';

    const matched = [];
    const seenPhones = new Set();

    const extractWorkerRoles = (worker) => {
      const rawRoles = worker?.fields?.['Role'];
      return Array.isArray(rawRoles)
        ? rawRoles.map(r => String(r || '').trim().toLowerCase()).filter(Boolean)
        : String(rawRoles || '').split(',').map(r => r.trim().toLowerCase()).filter(Boolean);
    };

    for (const worker of workersList) {
      if (!worker || !worker.fields || worker.fields['Active'] === false) continue;
      const roles = extractWorkerRoles(worker);
      const isPrimaryMatch = isSales
        ? roles.some(r => r === 'sales' || r.includes('sales'))
        : roles.some(r => r === 'supervisor' || r.includes('supervisor'));

      if (!isPrimaryMatch) continue;

      const rawPhone = String(
        worker.fields['WhatsApp Number'] ||
        worker.fields['Phone E164'] ||
        worker.fields['Phone'] ||
        worker.fields['Mobile'] ||
        ''
      ).trim();
      const digits = rawPhone.replace(/\D/g, '');
      const e164 = digits.length === 10 ? ('1' + (digits)) : digits;

      if (e164 && e164.length >= 10 && e164.length <= 15 && e164 !== botPhoneDigits && !seenPhones.has(e164)) {
        seenPhones.add(e164);
        matched.push({
          id: worker.id,
          name: String(worker.fields['Full Name'] || e164).trim(),
          phone: e164
        });
      }
    }

    if (isSales || matched.length === 0) {
      for (const worker of workersList) {
        if (!worker || !worker.fields || worker.fields['Active'] === false) continue;
        const roles = extractWorkerRoles(worker);
        if (!roles.some(r => r === 'executive leadership' || r.includes('executive'))) continue;

        const rawPhone = String(
          worker.fields['WhatsApp Number'] ||
          worker.fields['Phone E164'] ||
          worker.fields['Phone'] ||
          worker.fields['Mobile'] ||
          ''
        ).trim();
        const digits = rawPhone.replace(/\D/g, '');
        const e164 = digits.length === 10 ? ('1' + (digits)) : digits;

        if (e164 && e164.length >= 10 && e164.length <= 15 && e164 !== botPhoneDigits && !seenPhones.has(e164)) {
          seenPhones.add(e164);
          matched.push({
            id: worker.id,
            name: String(worker.fields['Full Name'] || e164).trim(),
            phone: e164
          });
        }
      }
    }

    if (matched.length === 0 && CONFIG.meta.targetVerifiedPhone) {
      matched.push({
        id: null,
        name: 'Executive HQ',
        phone: String(CONFIG.meta.targetVerifiedPhone).replace(/\D/g, '')
      });
    }

    return matched;
  } catch (err) {
    console.warn('[Broadcast Role Resolver Warning]:', err.message);
    return CONFIG.meta.targetVerifiedPhone
      ? [{ id: null, name: 'Executive HQ', phone: String(CONFIG.meta.targetVerifiedPhone).replace(/\D/g, '') }]
      : [];
  }
}

async function broadcastAssignableTicket(config, options = {}) {
  const {
    existingAssignmentId = null,
    assignmentType = 'Service',
    taskCategory = null,
    scheduledDate = null,
    priority = 'High',
    site = null,
    allWorkers = null,
    title = 'Assignment',
    summary = '',
    requesterLabel = 'Inbound Channel',
    clientPhone = null,
    clientName = null,
    photoUrl = null,
    excludePhone = null
  } = options;

  try {
    const workersPool = Array.isArray(allWorkers) && allWorkers.length > 0
      ? allWorkers
      : await getCachedWorkers();
    const botDigits = String(config?.meta?.botPhoneNumber || CONFIG.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');
    const siteName = site ? getSiteDisplayName(site) : 'General / Prospective Lead';
    const todayIso = new Date().toISOString().split('T')[0];
    const effectiveDate = scheduledDate && CH5_ISO_DATE_RX.test(String(scheduledDate))
      ? String(scheduledDate)
      : todayIso;

    let assignmentId = existingAssignmentId;

    if (!assignmentId) {
      const photoNote = photoUrl ? ('\nPhoto: ' + (photoUrl)) : '';
      const clientPhoneTag = clientPhone ? (' (+' + (String(clientPhone).replace(/\D/g, '')) + ')') : '';
      const ticketFields = {
        'Assignment Type': assignmentType,
        'Date': effectiveDate,
        'Status': 'Open',
        'Priority': priority,
        'Notes': ('[' + (String(assignmentType).toUpperCase()) + ' BROADCAST] ' + (title) + '\nFrom: ' + (requesterLabel) + (clientPhoneTag) + ' | Site: ' + (siteName) + '\n' + (summary) + (photoNote)).trim()
      };
      if (taskCategory) ticketFields['Task Category'] = taskCategory;
      if (site?.id) ticketFields['Sites'] = [site.id];

      const created = await airtableWriteWithAutoDrop('Daily Assignments', ticketFields);
      assignmentId = created?.record?.id || null;
      getCachedOpenAssignments(true).catch(() => {});
    }

    if (!assignmentId) {
      console.warn('[Broadcast Ticket] Could not obtain Daily Assignments record ID.');
      return { ok: false, assignmentId: null, notifiedNames: [] };
    }

    const cleanExclude = excludePhone ? String(excludePhone).replace(/\D/g, '') : '';
    const recipients = resolveBroadcastRecipientWorkers(workersPool, assignmentType, botDigits)
      .filter(r => !cleanExclude || r.phone !== cleanExclude);

    if (recipients.length === 0) {
      return { ok: true, assignmentId, notifiedNames: [] };
    }

    const now = Date.now();
    for (const [k, v] of activeAssignmentBroadcasts.entries()) {
      if (now - (v.createdAtMs || 0) > BROADCAST_TRACKER_TTL_MS) {
        activeAssignmentBroadcasts.delete(k);
      }
    }

    const cleanClientDigits = clientPhone ? String(clientPhone).replace(/\D/g, '') : null;
    activeAssignmentBroadcasts.set(assignmentId, {
      recipients,
      assignmentType,
      title: String(title || 'Assignment').slice(0, 120),
      siteName,
      siteId: site?.id || null,
      clientPhone: cleanClientDigits,
      clientName: clientName || requesterLabel,
      createdAtMs: now
    });

    const isSales = String(assignmentType).toLowerCase() === 'sales';
    const headerBadge = isSales
      ? '💼 *TITAN OS | SALES & REFERRAL BROADCAST*'
      : '🛠️ *TITAN OS | SUPERVISOR ACTION BROADCAST*';
    const pillLabel = isSales ? 'Sales' : 'Supervisor';
    const dateLine = effectiveDate !== todayIso ? ('\n📅 *Scheduled:* ' + (effectiveDate)) : '';
    const photoLine = photoUrl ? ('\n📸 *Media:* ' + (photoUrl)) : '';

    const cardText =
      ('' + (headerBadge) + '\n') +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      ('📌 *Scope:* ' + (String(title).slice(0, 130)) + '\n') +
      ('🏟️ *Site:* ' + (siteName) + (dateLine) + '\n') +
      ('👤 *Source:* ' + (String(requesterLabel).slice(0, 100)) + '\n') +
      ('🎯 *Broadcast Pill:* ' + (pillLabel) + ' (' + (recipients.map(r => r.name).join(', ')) + ')\n') +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      ('' + (String(summary || 'Follow-up required.').slice(0, 480)) + (photoLine) + '\n\n') +
      'Tap below to claim and own this Daily Assignment:';

    const buttons = [
      { id: ('CLAIM_ASSIGN_' + (assignmentId)), title: isSales ? 'Claim Lead' : 'Claim Ticket' },
      { id: ('DONE_ASSIGN_' + (assignmentId)), title: 'Mark Complete' }
    ];

    if (cleanClientDigits && cleanClientDigits.length >= 10) {
      buttons.push({ id: ('REPLY_CLIENT_' + (cleanClientDigits)), title: 'Reply to Client' });
    }

    const notifiedNames = [];
    for (const recipient of recipients) {
      try {
        if (cleanClientDigits) {
          clientReplySessions.set(recipient.phone, {
            active: false,
            targetPhone: cleanClientDigits,
            clientName: clientName || requesterLabel || ('+' + (cleanClientDigits)),
            siteName,
            timestamp: now
          });
        }
        await whatsapp.sendWhatsAppButtons(config, recipient.phone, cardText, buttons);
        notifiedNames.push(recipient.name);
      } catch (sendErr) {
        console.warn('[Broadcast Ticket] Failed sending to ' + (recipient.name) + ' (' + (recipient.phone) + '):', sendErr.message);
      }
    }

    console.log('[Broadcast Engine] Dispatched ' + (assignmentType) + ' ticket (' + (assignmentId) + ') to [' + (notifiedNames.join(', ')) + '].');
    return { ok: true, assignmentId, notifiedNames };
  } catch (err) {
    console.error('[Broadcast Engine Exception]:', err.message);
    return { ok: false, assignmentId: null, notifiedNames: [] };
  }
}

CONFIG.broadcastAssignableTicket = (opts) => broadcastAssignableTicket(CONFIG, opts);

async function handleBroadcastAssignmentAction(interactiveButtonId, worker, callerIdentity, speakerPhone, dispatchTarget, allSites, allWorkers) {
  const isDone = interactiveButtonId.startsWith('DONE_ASSIGN_');
  const assignmentId = interactiveButtonId.replace(/^(?:CLAIM_ASSIGN_|DONE_ASSIGN_)/, '').trim();
  if (!assignmentId) return;

  const nowIso = new Date().toISOString();

  try {
    const records = await fetchAllAirtableRecords(airtableSchemaCache.assignmentsTable, ('RECORD_ID()=\'' + (assignmentId) + '\''));
    const existingRec = records[0] || null;
    const recFields = existingRec?.fields || {};
    const existingStatus = String(recFields['Status'] || 'Open').trim();
    const existingWorkers = Array.isArray(recFields['Worker']) ? recFields['Worker'] : [];
    const existingNotes = String(recFields['Notes'] || '');
    const existingStart = recFields['Start Time'] || null;
    const assignType = String(recFields['Assignment Type'] || 'Service').trim();

    const broadcastMeta = activeAssignmentBroadcasts.get(assignmentId) || null;
    let siteName = broadcastMeta?.siteName || 'General / Lead';
    let boundSite = null;

    const siteIds = recFields['Sites'] || recFields['Site'] || (broadcastMeta?.siteId ? [broadcastMeta.siteId] : []);
    if (Array.isArray(siteIds) && siteIds.length > 0) {
      boundSite = allSites.find(s => s.id === siteIds[0]) || null;
      if (boundSite) siteName = getSiteDisplayName(boundSite);
    }

    if (!isDone && existingStatus === 'In Progress' && existingWorkers.length > 0 && (!worker || !existingWorkers.includes(worker.id))) {
      const ownerRec = allWorkers.find(w => w.id === existingWorkers[0]);
      const ownerName = ownerRec?.fields?.['Full Name'] || 'Another teammate';
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('🔒 *Already Claimed*\n*' + (ownerName) + '* already claimed this ' + (assignType) + ' assignment for *' + (siteName) + '*.')
      );
    }

    const actionVerb = isDone ? 'marked COMPLETE' : 'CLAIMED';
    const stampLine = ('[' + (nowIso) + '] ' + (callerIdentity.name) + ' ' + (actionVerb) + ' via WhatsApp broadcast.');
    const patchFields = {
      'Status': isDone ? 'Complete' : 'In Progress',
      'Notes': existingNotes ? ('' + (existingNotes) + '\n' + (stampLine)) : stampLine
    };
    if (worker?.id) {
      patchFields['Worker'] = [worker.id];
    }
    if (!isDone) {
      if (!existingStart) patchFields['Start Time'] = nowIso;
    } else {
      if (!existingStart) patchFields['Start Time'] = nowIso;
      patchFields['End Time'] = nowIso;
    }

    await airtableWriteWithAutoDrop('Daily Assignments', patchFields, assignmentId);

    if (isDone && boundSite?.id && boundSite.fields?.['Blocker Active']) {
      airtableWriteWithAutoDrop('Sites', { 'Blocker Active': false }, boundSite.id).catch(() => {});
    }

    getCachedOpenAssignments(true).catch(() => {});

    let navLine = '';
    if (!isDone && boundSite) {
      try {
        const coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, boundSite, airtableWriteWithAutoDrop);
        if (coords && coords.lat && coords.lon) {
          navLine = ('\n\n🚗 *Site Directions:*\nhttps://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
        }
      } catch (e) {}
    }

    let clientPhone = broadcastMeta?.clientPhone || null;
    if (!clientPhone) {
      const phoneMatch = existingNotes.match(/\(\+(\d{10,15})\)/);
      if (phoneMatch) clientPhone = phoneMatch[1];
    }

    const scopeLabel = broadcastMeta?.title || assignType;
    const ownerConfirm = isDone
      ? ('✅ *Assignment Completed*\n*' + (scopeLabel) + '* (' + (siteName) + ') sealed as *Complete* by ' + (callerIdentity.name) + '.')
      : ('✅ *Assignment Claimed — You Own This*\n*' + (callerIdentity.name) + '* is now the assigned owner on `Daily Assignments` for *' + (scopeLabel) + '* (' + (siteName) + ').' + (navLine));

    if (!isDone && clientPhone) {
      clientReplySessions.set(speakerPhone, {
        active: false,
        targetPhone: clientPhone,
        clientName: broadcastMeta?.clientName || ('+' + (clientPhone)),
        siteName,
        timestamp: Date.now()
      });
      await whatsapp.sendWhatsAppButtons(
        CONFIG,
        dispatchTarget,
        ownerConfirm,
        [
          { id: ('REPLY_CLIENT_' + (clientPhone)), title: 'Reply to Client' },
          { id: ('DONE_ASSIGN_' + (assignmentId)), title: 'Mark Complete' }
        ]
      );
    } else {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ownerConfirm);
    }

    if (broadcastMeta && Array.isArray(broadcastMeta.recipients)) {
      const peers = broadcastMeta.recipients.filter(r => r.phone !== speakerPhone && r.phone !== dispatchTarget);
      const peerNotice = isDone
        ? ('✅ *Assignment Closed:* *' + (callerIdentity.name) + '* marked *' + (scopeLabel) + '* (' + (siteName) + ') Complete.')
        : ('🔒 *Assignment Claimed:* *' + (callerIdentity.name) + '* claimed *' + (scopeLabel) + '* (' + (siteName) + ') — no duplicate follow-up needed.');

      for (const peer of peers) {
        whatsapp.sendWhatsAppMessage(CONFIG, peer.phone, peerNotice).catch(() => {});
      }
      if (isDone) {
        activeAssignmentBroadcasts.delete(assignmentId);
      }
    }
  } catch (err) {
    console.error('[Broadcast Assignment Claim Error]:', err.message);
    await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Could not update assignment status on Airtable: ' + (err.message)));
  }
}

// ====================================================================
// 3B. THREAD-AWARE EXECUTIVE EMAIL COPILOT, CC ROUTING & GMAIL POLLER
// ====================================================================

function extractEmailsClean(raw) {
  if (!raw) return [];
  const joined = Array.isArray(raw) ? raw.join(', ') : String(raw);
  const m = joined.match(/([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi);
  return m ? [...new Set(m.map(e => e.toLowerCase().trim()))] : [];
}

function registerCriticalEmailSession(meta) {
  if (!meta || !meta.primaryReplyEmail) return;
  const senderKey = String(meta.primaryReplyEmail).toLowerCase().trim();
  const cleanSubj = String(meta.subject || 'Bounce Padel Inquiry').trim();
  const replySubject = /^re:/i.test(cleanSubj) ? cleanSubj : ('Re: ' + (cleanSubj));
  const ccList = Array.isArray(meta.ccRecipients) ? [...meta.ccRecipients] : [];
  const suggestedBody = String(meta.suggestedDraft || '').trim() || null;

  const threadRecord = {
    active: false,
    context: ('From: ' + (meta.from) + '\nSubject: ' + (cleanSubj) + (ccList.length > 0 ? ('\nCC: ' + (ccList.join(', '))) : '') + '\n\n' + (String(meta.bodyText || '').slice(0, 2000))),
    subject: replySubject,
    targetEmail: senderKey,
    ccList,
    activeCcList: [],
    threadId: meta.threadId || null,
    messageIdHeader: meta.messageIdHeader || null,
    referencesHeader: meta.referencesHeader || null,
    suggestedDraft: suggestedBody,
    draftedBody: suggestedBody,
    salesTicketId: null,
    lockedUntil: Date.now() + DRAFT_LOCK_TTL_MS
  };

  recentEmailThreadsBySender.set(senderKey, threadRecord);
  if (recentEmailThreadsBySender.size > 40) {
    const oldestKey = recentEmailThreadsBySender.keys().next().value;
    recentEmailThreadsBySender.delete(oldestKey);
  }

  draftingSessions.set(CONFIG.meta.targetVerifiedPhone, { ...threadRecord });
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
  if (gmail && typeof gmail.sendOutboundEmail === 'function') {
    return await gmail.sendOutboundEmail(config, toEmail, subject, bodyText, emailOptions);
  }

  const clientId = config?.gmail?.clientId || process.env.GMAIL_CLIENT_ID;
  const clientSecret = config?.gmail?.clientSecret || process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = config?.gmail?.refreshToken || process.env.GMAIL_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken || !toEmail) {
    console.warn('[Gmail Dispatch] Missing Gmail OAuth2 credentials or target recipient.');
    return false;
  }

  try {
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
      console.error('[Gmail Dispatch] OAuth token exchange failed:', await tokenRes.text());
      return false;
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) return false;

    const selfEmail = String(config?.gmail?.authenticatedEmail || 'bburk@bouncepadelcourts.com').toLowerCase().trim();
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
      console.error('[Gmail Dispatch] Gmail API send rejected:', await sendRes.text());
      return false;
    }

    return true;
  } catch (err) {
    console.error('[Gmail Dispatch] Exception:', err.message);
    return false;
  }
}

async function handleInternalEmailRouting(emailPayload) {
  const fromAddr = String(emailPayload.from || '').trim();
  const subjectLine = String(emailPayload.subject || 'Inbound Commercial Inquiry').trim();
  const cleanText = String(emailPayload.text || '').replace(/<[^>]*>?/gm, '').trim();
  const htmlText = String(emailPayload.html || '').trim();

  if (cleanText.length < 5 && htmlText.length < 5) return;

  const wrappedEmailConfig = {
    ...CONFIG,
    airtableWriteWithAutoDrop: async (tableName, fields, recordId = null) => {
      const writeRes = await airtableWriteWithAutoDrop(tableName, fields, recordId);
      if (!recordId && tableName === 'Daily Assignments' && writeRes?.record?.id) {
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

  const success = await sendGmailViaOAuth(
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

  if (success) {
    await appendSalesTicketDispatchNote(session.salesTicketId, finalTo, activeCc);
    draftingSessions.delete(speakerPhone);
    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('✅ *Email Dispatched Successfully*\n*To:* ' + (finalTo) + (activeCc.length > 0 ? ('\n*CC:* ' + (activeCc.join(', '))) : ''))
    );
  }

  return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Failed to send email via Gmail API. Check GMAIL_CLIENT_ID / GMAIL_REFRESH_TOKEN in Render.');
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
// 3C. MULTIMODAL TWO-WAY CLIENT JOY CANNON CONCIERGE (SUPERVISOR & SALES BROADCAST)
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
    const candidates = [f['WhatsApp Number'], f['Phone'], f['Mobile'], f['Phone E164']].filter(Boolean);
    return candidates.some(num => phoneMatches(num));
  }) || null;

  const clientName = contactRecord
    ? String(contactRecord.fields?.['First Name'] || contactRecord.fields?.['Full Name'] || contactRecord.fields?.['Name'] || '').trim()
    : null;

  return { matchedSites, clientName, contactRecord };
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
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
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
            const cPayload = {
              'Full Name': refCard.fullName,
              'Name': refCard.fullName,
              'Notes': ('Referred via Joy Cannon by ' + (displayClient) + ' (' + (primarySiteName) + '): "' + (extractedSummary.slice(0, 200)) + '"')
            };
            if (refCard.phoneE164) {
              cPayload['WhatsApp Number'] = refCard.phoneE164;
              cPayload['Phone'] = ('+' + (refCard.phoneE164));
            }
            if (refCard.email) cPayload['Email'] = refCard.email;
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

        await whatsapp.sendWhatsAppButtons(
          CONFIG,
          CONFIG.meta.targetVerifiedPhone,
          relayCard,
          [{ id: ('REPLY_CLIENT_' + (speakerPhone)), title: 'Reply to Client' }]
        );
      }
      return;
    }

    let leadSummary = rawMsgText;
    if (inlineMediaPart) {
      try {
        const leadPrompt = 'Briefly transcribe this voice note or describe this photo from a prospective Bounce Padel customer in 1-2 sentences. Output ONLY plain text.';
        const leadRes = await callGeminiResilient(CONFIG, {
          contents: [{ role: 'user', parts: [{ text: leadPrompt }, inlineMediaPart] }],
          generationConfig: { temperature: 0.1 }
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

// ====================================================================
// 3D. SCHEDULED ROLE-PILL DIGESTS (FRIDAY EXECUTIVE + BOOKKEEPING WEEKLY & EOM)
// ====================================================================

let lastMonthEndDigestPeriod = '';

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
              await whatsapp.sendWhatsAppMessage(CONFIG, phone, digest);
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

  const customerSites = sites.filter(s => !isExecutiveOrOperationalSite(s));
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
            'Review the following unstructured field notes collected over the past 7 days:\n"""\n' +
            (chatterContext) + '\n"""\n' +
            'Synthesize into a bulleted FIELD INTELLIGENCE SIGNAL for leadership:\n' +
            '1. Material / Hardware observations\n' +
            '2. Installation friction\n' +
            '3. Inventory or supplier issues\n' +
            '4. Technical knowledge gaps\n' +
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
// 4A. PRE-WEBHOOK OPERATIONAL HELPERS (HOURS, EARLY PAYOUTS, MAINT, SUBSTRATE HOLDS)
// ====================================================================

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use((req, res, next) => {
  if (req.path === '/webhook') {
    console.log('[HTTP INGRESS] ' + (req.method) + ' /webhook from ' + (req.ip || req.headers['x-forwarded-for']));
  }
  next();
});

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === CONFIG.meta.verifyToken) {
    console.log('[Meta Handshake] Webhook Verified Successfully with Meta.');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

function detectFieldSubstrateOrBlockerReport(text) {
  const s = String(text || '').trim();
  if (!s || s.length < 12 || s.includes('?') || s.startsWith('/')) return false;
  if (/\b(invoice|estimate|ar|overdue|payout|pay\s+me|subscriber|assign)\b/i.test(s)) return false;

  const hasPhysicalDefect = /\b(uneven|unlevel|not\s+level|not\s+flat|out\s+of\s+level|dip|dips|hump|crack|cracks|slope|puddle|moisture|wet\s+slab|blocker|issue\s+with\s+the\s+(?:floor|slab|foundation|concrete)|fix\s+(?:the|those).*?(?:floor|slab|foundation|concrete)|desnivel|irregular|piso|losa)\b/i.test(s);
  const hasScopeContext = /\b(floor|slab|foundation|concrete|pad|subbase|asphalt|turf|lawn|carpet|glue|court|install|hold|stop|pause|wait\s+until)\b/i.test(s);
  return hasPhysicalDefect && hasScopeContext;
}

async function handleFieldBlockerOrProgressReport(config, triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, allWorkers) {
  try {
    const explicitRef = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const targetSite = explicitRef
      ? findMatchingSite(allSites, explicitRef, activeBoundSite, lookupMaps)
      : activeBoundSite;

    const englishNote = await translateTextToEnglish(rawText);
    const isSpanish = String(callerIdentity?.language || '').toLowerCase().startsWith('span');

    if (!targetSite) {
      const promptPin = isSpanish
        ? ('📍 *Nota recibida:* "' + (rawText.slice(0, 180)) + '"\nEnvía un Pin de Ubicación de WhatsApp (o indica el nombre de la cancha, ej. *Courtside 1*) para vincular este reporte de base/bloqueo al registro correcto.')
        : ('📍 *Field Note Captured:* "' + (englishNote.slice(0, 180)) + '"\nDrop a WhatsApp Location Pin (or reply with the court name, e.g., *Courtside 1*) so I can log this substrate/blocker hold to the right court.');
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, promptPin);
    }

    const siteName = getSiteDisplayName(targetSite);
    const prevNote = String(targetSite.fields?.['Last Note'] || '');
    const holdStamp = ('[SUBSTRATE / SCOPE HOLD] ' + (callerIdentity.name) + ': "' + (englishNote.slice(0, 380)) + '"');

    await airtableWriteWithAutoDrop('Sites', {
      'Blocker Active': true,
      'Last Note': prevNote ? ('' + (holdStamp) + '\n' + (prevNote.slice(0, 700))) : holdStamp,
      'Last Report Time': new Date().toISOString()
    }, targetSite.id);

    if (config?.supabase?.url && config?.supabase?.serviceRoleKey) {
      fetch(('' + (config.supabase.url) + '/rest/v1/' + (config.supabase.tableDarkMatter)), {
        method: 'POST',
        headers: {
          'apikey': config.supabase.serviceRoleKey,
          'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          site_name: siteName,
          worker_name: callerIdentity.name,
          raw_text: rawText,
          distilled_context: ('[SUBSTRATE / SCOPE HOLD] ' + (englishNote))
        })
      }).catch(() => {});
    }

    const bRes = await broadcastAssignableTicket(config, {
      assignmentType: 'Service',
      taskCategory: 'Maintenance',
      priority: 'High',
      site: targetSite,
      allWorkers,
      title: ('Field Substrate / Scope Hold — ' + (siteName)),
      summary: ('Logged by ' + (callerIdentity.name) + ': "' + (englishNote.slice(0, 380)) + '"'),
      requesterLabel: ('' + (callerIdentity.name) + ' (Field Crew)'),
      excludePhone: speakerPhone
    });

    getCachedSites(true).catch(() => {});

    const ackMsg = isSpanish
      ? '🛑 *TITAN OS | BLOQUEO DE BASE REGISTRADO*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Cancha:* ' + (siteName) + '\n') +
        ('📝 *Detalle:* "' + (rawText.slice(0, 240)) + '"\n') +
        ('📣 *Supervisores Notificados:* ' + (bRes.notifiedNames.join(', ') || 'HQ') + '\n') +
        '──────────────────────────────\n' +
        ('✅ Registrado en *' + (siteName) + '* (`Blocker Active`). Puedes continuar con las demás etapas o la siguiente cancha.')
      : '🛑 *TITAN OS | SUBSTRATE & SCOPE HOLD LOGGED*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (siteName) + '\n') +
        ('📝 *Logged Note:* "' + (englishNote.slice(0, 240)) + '"\n') +
        ('📣 *Supervisors Notified:* ' + (bRes.notifiedNames.join(', ') || 'HQ') + '\n') +
        '──────────────────────────────\n' +
        ('✅ `Blocker Active` flagged on *' + (siteName) + '* & claimable ticket dispatched to Supervisors.');

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ackMsg);
  } catch (err) {
    console.error('[Field Blocker Handler Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Error logging field hold: ' + (err.message)));
  }
}

function extractDeterministicWeeklyHours(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const s = rawText.trim();
  if (s.length > 140) return null;

  if (/\b(ar|overdue|days\s+late|court\s*\d+|gate\s*\d+|estimate|invoice|\x24|cad|usd|panes?|rolls?|bags?|buckets?)\b/i.test(s)) {
    return null;
  }

  const patterns = [
    /\b(?:total\s+hours?|weekly\s+hours?|hours?\s+this\s+week|hrs?\s+this\s+week)\s*[:=-]?\s*(\d{1,3}(?:\.\d{1,2})?)\b/i,
    /\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:hours?|hrs?)\s*(?:this\s+week|for\s+the\s+week|total|worked)?\b/i,
    /\b(?:worked|logged|did)\s+(\d{1,3}(?:\.\d{1,2})?)\s*(?:hours?|hrs?)?\s*(?:this\s+week)\b/i,
    /^(?:hey\s+boss[\s.,!-]*|hello\s+boss[\s.,!-]*|hi\s+boss[\s.,!-]*|good\s+evening[\s.,!-]*)*(\d{1,3}(?:\.\d{1,2})?)\s+this\s+week\b/i
  ];

  for (const rx of patterns) {
    const m = s.match(rx);
    if (m && m[1]) {
      const hrs = parseFloat(m[1]);
      if (Number.isFinite(hrs) && hrs > 0 && hrs <= 120) {
        return hrs;
      }
    }
  }
  return null;
}

async function handleWeeklyHoursSubmission(config, worker, callerIdentity, reportedHours, rawText, dispatchTarget, dM, dB) {
  try {
    const hrs = parseFloat(reportedHours);
    if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 140) {
      return await dM(dispatchTarget, ('⚠️ Could not verify a valid weekly hour count from "' + (rawText) + '". Please reply with your total hours (e.g., *"52 hours this week"*).'));
    }

    if (!worker || !worker.fields) {
      return await dM(dispatchTarget, '⚠️ Your phone number is not linked to an active Worker profile in Airtable yet.');
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const titanMaintSpan = (whatsapp && typeof whatsapp.getWorkerWeeklyMaintHours === 'function')
      ? whatsapp.getWorkerWeeklyMaintHours(worker.id)
      : null;

    try {
      const tsPayload = {
        'Assignment Type': 'Service',
        'Date': todayIso,
        'Status': 'Complete',
        'Priority': 'Low',
        'Worker': [worker.id],
        'Assignment Duration (hrs)': hrs,
        'Notes': ('[WEEKLY HOURS LOGGED] ' + (callerIdentity.name) + ' reported ' + (hrs) + ' hrs on ' + (todayIso) + '. Raw message: "' + (String(rawText || '').slice(0, 200)) + '"' + (titanMaintSpan ? (' | Titan Pin-to-Sweep Maint Span: ' + (titanMaintSpan) + ' hrs') : ''))
      };
      await airtableWriteWithAutoDrop('Daily Assignments', tsPayload);
    } catch (tsErr) {
      console.warn('[Weekly Hours Ledger Log Warning]:', tsErr.message);
    }

    if (finance && typeof finance.stageWeeklyHoursPayout === 'function') {
      await finance.stageWeeklyHoursPayout(config, {
        worker,
        reportedHours: hrs,
        rawMessage: rawText,
        titanLoggedMaintHours: titanMaintSpan,
        executivePhone: config.meta.targetVerifiedPhone,
        workerDispatchTarget: dispatchTarget,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      return;
    }

    return await dM(dispatchTarget, ('✅ Got it, ' + (callerIdentity.name) + ' — logged *' + (hrs) + ' hrs* for this week.'));
  } catch (err) {
    console.error('[Weekly Hours Handler Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Error logging weekly hours: ' + (err.message)));
  }
}

const EARLY_FOR_SITE_RX = new RegExp('\\b(?:for|on|at)\\s+([a-z0-9][a-z0-9\\s\\-_\']{2,45}?)(?:\\s*[-–—|,.]|\\s+bob\\b|\\s+early\\b|\\s+approved\\b|' + RX_END + ')', 'i');

function extractEarlyCourtPayoutRequest(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;

  const mentionsPayOrPayout = /\b(pay\s+me|early\s+payout|half\s+(?:a\s+)?court|0\.5\s*court|50%\s*(?:court|draw|payout)|partial\s+payout|payout|court\s+install|install\s+payout|flat\s+rate|pay\s+for\s+(?:half|one|two|three|0\.5|1|2|3)?\s*court)\b/i.test(s);
  const mentionsCourtOrSite = /\b(court|courts|site|trounce|panoramic|turf|install|half)\b/i.test(s);
  if (!mentionsPayOrPayout || !mentionsCourtOrSite) return null;

  const forSiteMatch = s.match(EARLY_FOR_SITE_RX);
  const courtMatch = s.match(/\b([a-z0-9][a-z0-9\s\-_']*?\bcourt(?:\s+\d{1,2})?)\b/i);
  const siteHint = (forSiteMatch && forSiteMatch[1] ? forSiteMatch[1].trim() : null) ||
                   (courtMatch && courtMatch[1] ? courtMatch[1].trim() : null);

  let courtsCount = 1;
  if (/\b(half(?:\s+a)?\s+court|0\.5\s*courts?|1\/2\s*court|50%\s*(?:of\s+)?(?:a\s+)?court|half\s+pay(?:out)?)\b/i.test(s)) {
    courtsCount = 0.5;
  } else {
    const decMatch = s.match(/\b(\d+(?:\.\d+)?)\s*(?:court|courts)\b/i);
    const wordMatch = s.match(/\b(one|two|three|four)\s+(?:court|courts)\b/i);
    const wordToNum = { one: 1, two: 2, three: 3, four: 4 };
    if (decMatch && Number.isFinite(parseFloat(decMatch[1]))) {
      courtsCount = parseFloat(decMatch[1]);
    } else if (wordMatch) {
      courtsCount = wordToNum[wordMatch[1].toLowerCase()] || 1;
    }
  }

  const isHalfDraw = courtsCount > 0 && courtsCount < 1;
  const isEarlyApproved = isHalfDraw || /\bearly\b|\bbob\s+approved\b|\bapproved\s+early\b|\bnot\s+finished\b|\bpartial\b/i.test(s);

  return {
    siteHint,
    courtsCount,
    isHalfDraw,
    isEarlyApproved,
    rawMessage: s
  };
}

async function handleEarlyCourtPayoutRequest(config, worker, callerIdentity, payoutReq, allSites, lookupMaps, dispatchTarget, dM, dB) {
  try {
    const liveWorkers = await getCachedWorkers(true);
    const freshWorker = (worker?.id && Array.isArray(liveWorkers))
      ? (liveWorkers.find(w => w.id === worker.id) || worker)
      : worker;

    if (!freshWorker || !freshWorker.fields) {
      return await dM(dispatchTarget, '⚠️ Your phone number is not linked to an active Worker profile in Airtable yet.');
    }

    const f = freshWorker.fields;
    const workerName = String(f['Full Name'] || callerIdentity?.name || 'Installer').trim();
    const vendorName = String(f['QBO Vendor Name'] || workerName).trim();
    const workerPhone = String(f['WhatsApp Number'] || '').trim();
    const payTier = String(f['Pay Tier'] || '').trim();
    const rawHst = f['HST Number'] || null;

    let flatRate = parseFloat(String(f['Flat Court Rate'] ?? '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(flatRate) || flatRate <= 0) {
      if (payTier === 'Senior') flatRate = 2000;
      else if (payTier === 'Mid') flatRate = 1500;
      else if (payTier === 'Junior') flatRate = 1200;
      else flatRate = 0;
    }

    const matchedSite = payoutReq.siteHint
      ? findMatchingSite(allSites, payoutReq.siteHint, null, lookupMaps)
      : null;
    const siteLabel = matchedSite
      ? getSiteDisplayName(matchedSite)
      : (payoutReq.siteHint || 'Requested Court');

    let priorDrawWarning = '';
    try {
      const openAssignments = await getCachedOpenAssignments(true);
      const priorDraws = openAssignments.filter(a => {
        const notes = String(a.fields?.['Notes'] || '');
        const wIds = Array.isArray(a.fields?.['Worker']) ? a.fields['Worker'] : [];
        const sIds = Array.isArray(a.fields?.['Sites']) ? a.fields['Sites'] : [];
        const sameWorker = wIds.includes(freshWorker.id) || notes.toLowerCase().includes(workerName.toLowerCase());
        const sameSite = (matchedSite?.id && sIds.includes(matchedSite.id)) || notes.toLowerCase().includes(siteLabel.toLowerCase());
        return sameWorker && sameSite && /\[(EARLY COURT PAYOUT|PARTIAL COURT DRAW)/i.test(notes);
      });
      if (priorDraws.length > 0) {
        priorDrawWarning = ('\n⚠️ *DOUBLE-PAY GUARDRAIL:* Found ' + (priorDraws.length) + ' prior partial/early draw note(s) on `Daily Assignments` for *' + (workerName) + '* on *' + (siteLabel) + '* — verify remaining balance before approving!');
      }
    } catch (guardErr) {
      console.warn('[Double-Pay Guardrail Check Warning]:', guardErr.message);
    }

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const courtsQty = Math.max(0.25, Number(payoutReq.courtsCount || 1));
    const laborSubtotal = Number((flatRate * courtsQty).toFixed(2));
    const workerReceipts = (finance && typeof finance.getStagedReimbursableReceiptsForWorker === 'function')
      ? finance.getStagedReimbursableReceiptsForWorker(freshWorker, workerName, workerPhone)
      : [];
    const reimbTotal = Number(workerReceipts.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0).toFixed(2));

    const tax = finance && typeof finance.computeSubcontractorTaxBreakdown === 'function'
      ? finance.computeSubcontractorTaxBreakdown(laborSubtotal, rawHst, reimbTotal)
      : { subtotal: laborSubtotal, reimbursement: reimbTotal, hstNumber: rawHst || null, hasHst: Boolean(rawHst), hstAmount: 0, totalAmount: Number((laborSubtotal + reimbTotal).toFixed(2)) };

    const drawTag = payoutReq.isHalfDraw ? ('[PARTIAL COURT DRAW: ' + (courtsQty) + 'x]') : '[EARLY COURT PAYOUT REQUEST]';

    try {
      const daPayload = {
        'Date': todayIso,
        'Assignment Type': 'Service',
        'Task Category': 'Payroll / Early Payout',
        'Status': 'Open',
        'Priority': 'High',
        'Worker': [freshWorker.id],
        'Notes': ('' + (drawTag) + ' ' + (workerName) + ' (' + (vendorName) + ') requested ' + (courtsQty) + 'x court install for "' + (siteLabel) + '" (Full Court Rate: \x24' + (flatRate.toFixed(2)) + ' | Subtotal: \x24' + (tax.subtotal.toFixed(2)) + ' | Total w/ HST: \x24' + (tax.totalAmount.toFixed(2)) + '). Raw: "' + (payoutReq.rawMessage.slice(0, 200)) + '"')
      };
      if (matchedSite?.id) daPayload['Sites'] = [matchedSite.id];
      await airtableWriteWithAutoDrop('Daily Assignments', daPayload);
    } catch (daErr) {
      console.warn('[Early Payout Ledger Log Warning]:', daErr.message);
    }

    await dM(
      dispatchTarget,
      ('✅ *' + (payoutReq.isHalfDraw ? 'Half-Court Draw' : 'Early Payout') + ' Request Sent to Payroll*\n') +
      ('Got it, ' + (workerName) + ' — logged *' + (courtsQty) + 'x court* (*\x24' + (tax.subtotal.toFixed(2)) + '*' + (tax.hasHst ? (' + \x24' + (tax.hstAmount.toFixed(2)) + ' HST') : '') + ') on *' + (siteLabel) + '* and routed to Payroll.')
    );

    const approvers = (finance && typeof finance.resolvePayrollApproverPhones === 'function')
      ? await finance.resolvePayrollApproverPhones(config, liveWorkers)
      : [config.meta.targetVerifiedPhone];

    if (flatRate <= 0) {
      for (const phone of approvers) {
        await dM(
          phone,
          ('💸 *COURT DRAW REQUEST (PAYROLL)*\n👤 *Worker:* ' + (workerName) + ' (_' + (vendorName) + '_)\n🏟️ *Site:* ' + (siteLabel) + ' (' + (courtsQty) + 'x court)\n💬 *Message:* "' + (payoutReq.rawMessage) + '"\n⚠️ No `Flat Court Rate` found on Worker record.')
        );
      }
      return;
    }

    if (courtsQty !== 1 && finance && typeof finance.stageInstallerCourtPayouts === 'function') {
      const fractionalWorkerSnapshot = {
        ...freshWorker,
        fields: {
          ...freshWorker.fields,
          'Flat Court Rate': laborSubtotal,
          'Pay Tier': ('' + (payTier || 'Standard') + ' — ' + (courtsQty) + 'x Partial Draw')
        }
      };
      const effectiveSite = {
        id: matchedSite?.id || ('draw_' + (Date.now())),
        fields: {
          ...(matchedSite?.fields || {}),
          'Site Name': ('' + (siteLabel) + ' (' + (courtsQty) + 'x Draw)')
        }
      };
      const pinMapForSite = { [freshWorker.id]: ['draw-1', 'draw-2', 'draw-3'] };

      await finance.stageInstallerCourtPayouts(config, {
        site: effectiveSite,
        leadWorker: fractionalWorkerSnapshot,
        allWorkers: [fractionalWorkerSnapshot],
        sitePinDaysByWorkerId: pinMapForSite,
        isTurfReplacement: false,
        executivePhone: config.meta.targetVerifiedPhone,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });

      if (priorDrawWarning) {
        for (const phone of approvers) {
          await dM(phone, priorDrawWarning.trim());
        }
      }
      return;
    }

    if (finance && typeof finance.stageInstallerCourtPayouts === 'function') {
      const effectiveSite = matchedSite || { id: ('early_' + (Date.now())), fields: { 'Site Name': siteLabel } };
      const pinMapForSite = { [freshWorker.id]: ['early-1', 'early-2', 'early-3'] };
      await finance.stageInstallerCourtPayouts(config, {
        site: effectiveSite,
        leadWorker: freshWorker,
        allWorkers: [freshWorker],
        sitePinDaysByWorkerId: pinMapForSite,
        isTurfReplacement: false,
        executivePhone: config.meta.targetVerifiedPhone,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      if (priorDrawWarning) {
        for (const phone of approvers) {
          await dM(phone, priorDrawWarning.trim());
        }
      }
    }
  } catch (err) {
    console.error('[handleEarlyCourtPayoutRequest Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Could not stage court payout request: ' + (err.message)));
  }
}

async function handleMetaTemplateDiagnosticOrTest(config, rawCommand, activeSite, dispatchTarget) {
  try {
    const trimmed = String(rawCommand || '').trim();
    const isTestFire = /^\/joy-test\b/i.test(trimmed);

    if (!isTestFire) {
      const templates = (whatsapp && typeof whatsapp.discoverApprovedWabaTemplates === 'function')
        ? await whatsapp.discoverApprovedWabaTemplates(config, true)
        : [];

      if (!templates || templates.length === 0) {
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          '📡 *TITAN OS | WABA TEMPLATE INSPECTOR*\n' +
          '──────────────────────────────\n' +
          '⚠️ Zero templates returned from Graph API introspection (either `META_WABA_ID` is unset and token lacks `whatsapp_business_management` read scope, or no templates are Approved yet).\n\n' +
          ('✅ *Self-Healing Blind Cascade Active:* Titan will still probe `' + (config.meta.clientTemplateName || 'court_status_update') + '` across `[\'en\', \'en_US\', \'en_CA\', \'en_GB\']` and `0..5` body/header parameter shapes automatically!\n\n') +
          '👉 Run `/joy-test +13053046492` (or `/joy-test` for yourself) to fire a live cold-template test.'
        );
      }

      const lines = templates.map(t =>
        ('• *' + (t.name) + '* — `' + (t.language) + '` | ' + (t.category) + ' | ' + (t.parameterFormat || 'POSITIONAL') + ' | Body Params: *' + (t.bodyParamCount) + '* | Header: ' + (t.hasImageHeader ? '🖼️ IMAGE' : (t.hasTextHeader ? ('📝 TEXT (' + (t.textHeaderParamCount) + 'p)') : 'None')))
      );

      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('📡 *TITAN OS | APPROVED META TEMPLATES (' + (templates.length) + ')*\n') +
        '──────────────────────────────\n' +
        ('' + (lines.join('\n')) + '\n') +
        '──────────────────────────────\n' +
        ('_Run `/joy-test +1XXXXXXXXXX` to test firing `' + (config.meta.clientTemplateName) + '` directly._')
      );
    }

    const argPhoneRaw = trimmed.replace(/^\/joy-test\s*/i, '').trim();
    const targetDigits = whatsapp.normalizeE164Phone(argPhoneRaw || dispatchTarget);
    if (!targetDigits || targetDigits.length < 10) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Provide a valid E.164 phone number, e.g. `/joy-test +14379287172`.');
    }

    const siteLabel = activeSite ? getSiteDisplayName(activeSite) : 'Fairgrounds Leaside Indoor';
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⏳ Firing live Utility template cascade to *+' + (targetDigits) + '* (' + (siteLabel) + ')...'));

    const testVars = {
      projectName: siteLabel,
      milestoneTitle: 'Maintenance Complete',
      progressStr: 'Ready for Play',
      summary: 'Scheduled turf and court maintenance has been completed. All ball fluff and debris extracted, evenly groomed, and ready for play.'
    };
    const sampleImg = 'https://images.unsplash.com/photo-1698246479704-aebc2fdfbc02?q=80&w=600&auto=format&fit=crop';

    const res = (whatsapp && typeof whatsapp.dispatchPriorityTemplateCascade === 'function')
      ? await whatsapp.dispatchPriorityTemplateCascade(config, targetDigits, testVars, sampleImg, false)
      : { ok: false, reason: 'dispatchPriorityTemplateCascade not exported on whatsapp.js' };

    if (res.ok) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '🎉 *COLD JOY CANNON FIRED SUCCESSFULLY!*\n' +
        '──────────────────────────────\n' +
        ('• *Recipient:* +' + (targetDigits) + '\n') +
        ('• *Winning Template:* `' + (res.templateUsed) + '`\n') +
        ('• *Court:* ' + (siteLabel) + '\n\n') +
        '_Check `/deliveries` in 5 seconds to confirm Meta `SENT` / `DELIVERED` status!_'
      );
    }

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '❌ *Joy Cannon Template Rejected by Meta*\n' +
      ('• *Recipient:* +' + (targetDigits) + '\n') +
      ('• *Exact Meta Error:* ' + (res.reason || 'Unknown template error'))
    );
  } catch (err) {
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Template test error: ' + (err.message)));
  }
}

async function handleAmbientMentionRouting(config, rawText, callerIdentity, speakerPhone, dispatchTarget, allWorkers, allSites, lookupMaps) {
  try {
    const s = String(rawText || '').trim();
    if (!s || !s.includes('@') || /\S+@\S+\.\S+/.test(s)) return { handled: false };

    const mentionMatches = [...s.matchAll(/(?:^|\s)@([A-Za-z][A-Za-z0-9_-]{1,28})/g)].map(m => m[1]);
    if (mentionMatches.length === 0) return { handled: false };

    const botDigits = String(config.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');
    const recipients = new Map();
    let matchedSiteContext = null;

    for (const token of mentionMatches) {
      const lowerTok = token.toLowerCase();

      if (lowerTok.startsWith('team') && lowerTok.length > 4) {
        const siteHint = token.slice(4).replace(/[_-]+/g, ' ').trim();
        const hitSite = findMatchingSite(allSites, siteHint, null, lookupMaps);
        if (hitSite) {
          matchedSiteContext = hitSite;
          const assignedIds = Array.isArray(hitSite.fields?.['Assigned Workers']) ? hitSite.fields['Assigned Workers'] : [];
          const assignedCrew = String(hitSite.fields?.['Assigned Crew'] || '').trim().toLowerCase();

          for (const w of allWorkers) {
            if (!w?.fields || w.fields['Active'] === false) continue;
            const wPhone = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
            if (!wPhone || wPhone === botDigits || wPhone === speakerPhone) continue;

            const inIds = assignedIds.includes(w.id);
            const inCrew = assignedCrew && String(w.fields['Assigned Crew'] || '').trim().toLowerCase() === assignedCrew;
            const boundHere = whatsapp.getUserBoundSiteId && whatsapp.getUserBoundSiteId(wPhone) === hitSite.id;
            if (inIds || inCrew || boundHere) {
              recipients.set(wPhone, w.fields['Full Name'] || wPhone);
            }
          }
        }
        continue;
      }

      for (const w of allWorkers) {
        if (!w?.fields || w.fields['Active'] === false) continue;
        const fullName = String(w.fields['Full Name'] || '').trim();
        const firstName = fullName.split(/\s+/)[0]?.toLowerCase() || '';
        if (firstName === lowerTok || fullName.toLowerCase().replace(/\s+/g, '') === lowerTok) {
          const wPhone = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
          if (wPhone && wPhone !== botDigits && wPhone !== speakerPhone) {
            recipients.set(wPhone, fullName);
          }
        }
      }
    }

    if (recipients.size === 0) return { handled: false };

    const siteLine = matchedSiteContext ? ('\n🏟️ *Site:* ' + (getSiteDisplayName(matchedSiteContext))) : '';
    const relayBody =
      ('📣 *TITAN OS | DIRECT MENTION FROM ' + (callerIdentity.name.toUpperCase()) + '*' + (siteLine) + '\n') +
      '──────────────────────────────\n' +
      ('"' + (s.slice(0, 600)) + '"');

    const notifiedNames = [];
    for (const [phone, name] of recipients.entries()) {
      await whatsapp.sendWhatsAppMessage(config, phone, relayBody);
      notifiedNames.push(name);
    }

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('📣 Routed mention to *' + (notifiedNames.join(', ')) + '*' + (matchedSiteContext ? (' (' + (getSiteDisplayName(matchedSiteContext)) + ')') : '') + '.')
    );
    return { handled: true, notifiedNames };
  } catch (err) {
    console.warn('[Ambient Mention Router Warning]:', err.message);
    return { handled: false };
  }
}

const ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}' + RX_END);
const sentProactiveMaintReminderKeys = new Set();

async function checkAndDispatchScheduledMaintenanceReminders(config, forcePreviewTarget = null) {
  try {
    const [openAssignments, allSites, allWorkers] = await Promise.all([
      getCachedOpenAssignments(true),
      getCachedSites(false),
      getCachedWorkers(false)
    ]);

    const siteById = new Map();
    allSites.forEach(s => siteById.set(s.id, s));

    const torontoTodayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const todayNoonMs = Date.parse('' + (torontoTodayStr) + 'T12:00:00Z');
    const dayMs = 24 * 60 * 60 * 1000;
    const dueBySiteAndDate = new Map();

    for (const row of openAssignments) {
      const f = row?.fields || {};
      const aType = String(f['Assignment Type'] || '').toLowerCase();
      const tCat = String(f['Task Category'] || '').toLowerCase();
      if (aType === 'sales' || tCat === 'sales' || tCat === 'logistics') continue;

      const notes = String(f['Notes'] || '');
      const isMaint = aType === 'maintenance' || tCat === 'maintenance' || notes.includes('[MAINTENANCE TICKET]');
      if (!isMaint) continue;

      const rawDate = String(f['Date'] || '').slice(0, 10);
      if (!ISO_DATE_RX.test(rawDate)) continue;

      const targetNoonMs = Date.parse('' + (rawDate) + 'T12:00:00Z');
      const daysOut = Math.round((targetNoonMs - todayNoonMs) / dayMs);

      let windowLabel = null;
      if (daysOut === 14) windowLabel = '14-DAY';
      else if (daysOut === 3) windowLabel = '3-DAY';
      else if (forcePreviewTarget && daysOut >= 0 && daysOut <= 21) windowLabel = ('' + (daysOut) + '-DAY');

      if (!windowLabel) continue;

      const sIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
      const siteKey = sIds.length > 0 ? sIds[0] : row.id;
      const siteRec = sIds.length > 0 ? siteById.get(sIds[0]) : null;
      const siteName = siteRec ? getSiteDisplayName(siteRec) : 'Scheduled Court';

      const dedupeKey = ('' + (siteKey) + ':' + (rawDate) + ':' + (windowLabel));
      const cleanScope = notes.replace(/\[MAINTENANCE TICKET\]\s*/i, '').trim().slice(0, 220);

      if (dueBySiteAndDate.has(dedupeKey)) {
        const existingItem = dueBySiteAndDate.get(dedupeKey);
        if (cleanScope && !existingItem.notes.includes(cleanScope)) {
          existingItem.notes = ('' + (existingItem.notes) + ' | ' + (cleanScope)).slice(0, 260);
        }
        continue;
      }

      dueBySiteAndDate.set(dedupeKey, {
        dedupeKey,
        windowLabel,
        daysOut,
        dateStr: rawDate,
        siteName,
        notes: cleanScope
      });
    }

    const dueItems = Array.from(dueBySiteAndDate.values());

    if (forcePreviewTarget && dueItems.length === 0) {
      await whatsapp.sendWhatsAppMessage(
        config,
        forcePreviewTarget,
        '🛠️ *TITAN OS | MAINTENANCE REMINDER RADAR*\nNo open maintenance tickets scheduled within the next 21 days.'
      );
      return 0;
    }

    const targets = forcePreviewTarget
      ? [forcePreviewTarget]
      : [
          config.meta.targetVerifiedPhone,
          ...resolveActivePhonesByRolePill(allWorkers, roles => roles.some(r => r.includes('supervisor')))
        ].filter(Boolean);
    const uniqueTargets = [...new Set(targets.map(t => String(t).replace(/\D/g, '')))];

    let sentCount = 0;
    for (const item of dueItems) {
      if (!forcePreviewTarget && sentProactiveMaintReminderKeys.has(item.dedupeKey)) continue;

      const bestPractice = item.daysOut >= 10
        ? 'Confirm crew availability, silica sand / brush heads / extractor consumables, and facility court block-off.'
        : 'Final readiness check: confirm tech dispatch, gear loaded, indoor/weather check, and two-sweep video protocol.';

      const scheduledLabel = ('' + (item.dateStr) + ' (' + (item.daysOut) + ' day' + (item.daysOut === 1 ? '' : 's') + ' out)');
      const card =
        ('🛠️ *TITAN OS | ' + (item.windowLabel) + ' MAINTENANCE REMINDER*\n') +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (item.siteName) + '\n') +
        ('📅 *Scheduled:* ' + (scheduledLabel) + '\n') +
        ('✅ *Best Practice:* ' + (bestPractice) + '\n') +
        (item.notes ? ('📝 *Scope:* ' + (item.notes) + '\n') : '') +
        '──────────────────────────────\n' +
        '_Reply naturally to reschedule, add prep notes, or ping crew with @Name._';

      for (const phone of uniqueTargets) {
        if (whatsapp && typeof whatsapp.sendMaintenanceReminderSmart === 'function') {
          await whatsapp.sendMaintenanceReminderSmart(config, phone, {
            courtName: item.siteName,
            scheduledLabel,
            scopeText: item.notes || bestPractice,
            fullFallbackCard: card
          });
        } else {
          await whatsapp.sendWhatsAppMessage(config, phone, card);
        }
      }
      if (!forcePreviewTarget) sentProactiveMaintReminderKeys.add(item.dedupeKey);
      sentCount++;
    }
    return sentCount;
  } catch (err) {
    console.warn('[Proactive Maintenance Reminder Warning]:', err.message);
    return 0;
  }
}

function startProactiveMaintenanceReminderCron() {
  setInterval(() => {
    const torontoHour = Number(
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', hour: 'numeric', hour12: false }).format(new Date())
    );
    if (torontoHour === 8) {
      checkAndDispatchScheduledMaintenanceReminders(CONFIG, null).catch(() => {});
    }
  }, 60 * 60 * 1000);
}

async function buildMonthlyRagHealthPulse(config) {
  try {
    const [sites, openAssignments, invItems] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true),
      inventory && typeof inventory.refreshInventoryCache === 'function'
        ? inventory.refreshInventoryCache(config, false)
        : Promise.resolve([])
    ]);

    const customerSites = sites.filter(s => !isExecutiveOrOperationalSite(s));
    const completedCourts = customerSites.filter(s => {
      const mode = String(s.fields?.['Workflow Mode'] || '').toUpperCase();
      const status = String(s.fields?.['Site Status'] || '').toUpperCase();
      return mode === 'MAINTENANCE' || status === 'OPEN_FOR_PLAY';
    });
    const activeInstalls = customerSites.filter(s => String(s.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION');
    const blockedCourts = activeInstalls.filter(s => Boolean(s.fields?.['Blocker Active']));

    const openEarlyDraws = openAssignments.filter(a => /\[(EARLY COURT PAYOUT|PARTIAL COURT DRAW)/i.test(String(a.fields?.['Notes'] || '')));
    const strandedReturnables = customerSites.filter(s => {
      const f = s.fields || {};
      const hasGear = (String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' && !f['A-Frames Retrieved']) ||
                      String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';
      return hasGear && (String(f['Workflow Mode'] || '').toUpperCase() === 'MAINTENANCE' || String(f['Site Status'] || '').toUpperCase() === 'OPEN_FOR_PLAY');
    });

    const zeroCriticalSkus = (Array.isArray(invItems) ? invItems : []).filter(r => {
      const name = String(r.fields?.['Item Name'] || '').toLowerCase();
      const qty = Number(r.fields?.['Quantity on hand'] ?? 1);
      return qty <= 0 && /12mm glass|steel kit|mapei|silicone clear|mondo/i.test(name);
    });

    const payoutSignal = openEarlyDraws.length === 0
      ? '🟢 GREEN (Aligned)'
      : (openEarlyDraws.length <= 2 ? ('🟡 YELLOW (' + (openEarlyDraws.length) + ' partial/early draw open)') : ('🔴 RED (' + (openEarlyDraws.length) + ' unsettled early draws)'));

    const buildSignal = blockedCourts.length === 0
      ? ('🟢 GREEN (' + (activeInstalls.length) + ' active, 0 holds)')
      : (blockedCourts.length <= 2 ? ('🟡 YELLOW (' + (blockedCourts.length) + ' substrate/scope hold)') : ('🔴 RED (' + (blockedCourts.length) + ' courts on hold)'));

    const stockSignal = zeroCriticalSkus.length === 0
      ? '🟢 GREEN (Core BOM stocked)'
      : (zeroCriticalSkus.length <= 2 ? ('🟡 YELLOW (' + (zeroCriticalSkus.length) + ' core SKU at 0)') : ('🔴 RED (' + (zeroCriticalSkus.length) + ' core SKUs depleted)'));

    const returnSignal = strandedReturnables.length === 0
      ? '🟢 GREEN (0 stranded A-frames/crates)'
      : (strandedReturnables.length <= 3 ? ('🟡 YELLOW (' + (strandedReturnables.length) + ' finished site awaiting pickup)') : ('🔴 RED (' + (strandedReturnables.length) + ' sites awaiting pickup)'));

    const exceptionBullets = [];
    if (openEarlyDraws.length > 0) {
      exceptionBullets.push('• *Payout Alignment:* ' + (openEarlyDraws.length) + ' open partial/early draw ticket(s) pending final court completion reconciliation.');
    }
    if (blockedCourts.length > 0) {
      exceptionBullets.push('• *Active Holds:* ' + (blockedCourts.map(s => getSiteDisplayName(s)).slice(0, 4).join(', ')));
    }
    if (zeroCriticalSkus.length > 0) {
      exceptionBullets.push('• *BOM Reorder Watch:* ' + (zeroCriticalSkus.map(r => r.fields?.['Item Name']).slice(0, 4).join(', ')));
    }
    if (strandedReturnables.length > 0) {
      exceptionBullets.push('• *Returnables Pickup:* ' + (strandedReturnables.map(s => getSiteDisplayName(s)).slice(0, 4).join(', ')));
    }

    const monthLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Toronto' });
    const exceptionSection = exceptionBullets.length > 0
      ? ('\n🔎 *YELLOW / RED EXCEPTION SIGNALS:*\n' + (exceptionBullets.join('\n')) + '\n')
      : '\n✨ *All operational & payout lanes nominal — zero exceptions flagged.*\n';

    return (
      ('🧭 *TITAN OS | MONTHLY HEALTH PULSE (' + (monthLabel.toUpperCase()) + ')*\n') +
      '──────────────────────────────\n' +
      ('⚖️ *Install-to-Payout Alignment:* ' + (payoutSignal) + '\n') +
      ('🏗️ *Build Velocity (' + (completedCourts.length) + ' Live / ' + (activeInstalls.length) + ' Building):* ' + (buildSignal) + '\n') +
      ('📦 *Core BOM & Fabrication Posture:* ' + (stockSignal) + '\n') +
      ('🚚 *Asset & Returnables Stewardship:* ' + (returnSignal) + '\n') +
      '──────────────────────────────' +
      ('' + (exceptionSection))
    ).slice(0, 4000);
  } catch (err) {
    return ('⚠️ Could not compile Monthly Health Pulse: ' + (err.message));
  }
}

async function handleMaintenanceTicketCreation(config, triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM) {
  try {
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const resolvedSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, activeBoundSite, lookupMaps)
      : activeBoundSite;

    const targetSiteName = resolvedSite
      ? getSiteDisplayName(resolvedSite)
      : (explicitSiteHint || 'Unbound Site');

    const todayIso = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const rawDate = String(triage?.scheduled_date || '').trim();
    const isValidIsoDate = ISO_DATE_RX.test(rawDate);
    const scheduledDate = isValidIsoDate ? rawDate : todayIso;

    const isOnSiteToday = Boolean(
      resolvedSite &&
      activeBoundSite &&
      resolvedSite.id === activeBoundSite.id &&
      scheduledDate === todayIso
    );

    const issueSummary = triage?.structured_payload?.item || triage?.transcript_en || rawText || 'Scheduled Maintenance';

    if (resolvedSite?.id) {
      const openAssignments = await getCachedOpenAssignments(true);
      const existingTicket = openAssignments.find(a => {
        const f = a.fields || {};
        const linkedSites = f['Sites'] || f['Site'] || [];
        const matchesSite = Array.isArray(linkedSites) && linkedSites.includes(resolvedSite.id);
        const aType = String(f['Assignment Type'] || '').toLowerCase();
        const tCat = String(f['Task Category'] || '').toLowerCase();
        const isMaint = (aType === 'service' || aType === 'maintenance') && tCat !== 'logistics';
        return matchesSite && isMaint;
      });

      if (existingTicket) {
        const prevNotes = String(existingTicket.fields?.['Notes'] || '');
        const existingDate = String(existingTicket.fields?.['Date'] || '').slice(0, 10);
        const isReschedule = Boolean(isValidIsoDate && scheduledDate !== existingDate);
        const effectiveScheduledDate = isReschedule ? scheduledDate : (existingDate || scheduledDate);

        const rescheduleTag = isReschedule
          ? (' [RESCHEDULED: ' + (existingDate || 'Unset') + ' -> ' + (scheduledDate) + ']')
          : '';
        const appendLine = ('[' + (nowIso) + '] ' + (callerIdentity.name) + ' (' + (isOnSiteToday ? 'ON-SITE UPDATE' : (isReschedule ? 'RESCHEDULE' : 'NOTE')) + ')' + (rescheduleTag) + ': ' + (issueSummary));

        const patchPayload = {
          'Notes': prevNotes ? ('' + (prevNotes) + '\n' + (appendLine)) : appendLine
        };

        if (isReschedule) {
          patchPayload['Date'] = scheduledDate;
        }

        if (isOnSiteToday) {
          patchPayload['Status'] = 'In Progress';
          if (worker?.id) patchPayload['Worker'] = [worker.id];
          if (!existingTicket.fields?.['Start Time']) patchPayload['Start Time'] = nowIso;
        }

        const updated = await airtableWriteWithAutoDrop('Daily Assignments', patchPayload, existingTicket.id);
        if (!updated.success) {
          return await dM(dispatchTarget, '⚠️ Failed to update existing maintenance ticket on Airtable.');
        }

        await getCachedOpenAssignments(true);
        const statusLabel = isOnSiteToday ? ('In Progress (' + (callerIdentity.name) + ' on-site)') : (existingTicket.fields?.['Status'] || 'Open');
        const dateLine = isReschedule
          ? ('📅 *Rescheduled:* ' + (effectiveScheduledDate) + ' _(was ' + (existingDate || 'Unset') + ')_')
          : ('📅 *Scheduled:* ' + (effectiveScheduledDate));

        return await dM(
          dispatchTarget,
          '🛠️ *TITAN OS | MAINTENANCE TICKET UPDATED*\n' +
          '──────────────────────────────\n' +
          ('🏟️ *Site:* ' + (targetSiteName) + '\n') +
          ('' + (dateLine) + '\n') +
          ('🔧 *Added Scope:* ' + (issueSummary) + '\n') +
          ('📋 *Status:* ' + (statusLabel) + '\n') +
          '──────────────────────────────\n' +
          ('✅ Appended to existing ticket (no duplicate created).' + (isOnSiteToday ? ' Send your clean court photo/video when finished to close & notify subscribers.' : ''))
        );
      }
    }

    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Maintenance',
      'Date': scheduledDate,
      'Status': isOnSiteToday ? 'In Progress' : 'Open',
      'Priority': 'Normal',
      'Notes': ('[MAINTENANCE TICKET] Logged by ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') for ' + (targetSiteName) + ' (Scheduled: ' + (scheduledDate) + '): ' + (issueSummary))
    };

    if (resolvedSite?.id) {
      ticketPayload['Sites'] = [resolvedSite.id];
    }
    if (isOnSiteToday) {
      if (worker?.id) ticketPayload['Worker'] = [worker.id];
      ticketPayload['Start Time'] = nowIso;
    }

    const assignment = await airtableWriteWithAutoDrop('Daily Assignments', ticketPayload);
    if (!assignment.success || !assignment.record?.id) {
      return await dM(dispatchTarget, '⚠️ Failed to log maintenance ticket to Airtable.');
    }

    await getCachedOpenAssignments(true);

    let broadcastLine = '';
    if (!isOnSiteToday) {
      const bRes = await broadcastAssignableTicket(config, {
        existingAssignmentId: assignment.record.id,
        assignmentType: 'Service',
        taskCategory: 'Maintenance',
        scheduledDate,
        priority: 'Normal',
        site: resolvedSite,
        title: issueSummary,
        summary: ('Scheduled for ' + (scheduledDate) + ' by ' + (callerIdentity.name) + '.'),
        requesterLabel: callerIdentity.name,
        excludePhone: speakerPhone
      });
      if (bRes.notifiedNames.length > 0) {
        broadcastLine = ('\n📣 *Supervisors Notified to Claim:* ' + (bRes.notifiedNames.join(', ')));
      }
    }

    const siteWarning = !resolvedSite && explicitSiteHint
      ? ('\n⚠️ _Note: "' + (explicitSiteHint) + '" was not auto-linked to a Sites record — verify site link in Airtable._')
      : '';

    const statusLine = isOnSiteToday
      ? ('In Progress (' + (callerIdentity.name) + ' — Auto-Started On-Site)')
      : 'Open (Claimable by Supervisors)';
    const footerLine = isOnSiteToday
      ? '✅ Shift started on *Daily Assignments*. Send a clean court photo/video when done to close & notify subscribers.'
      : ('✅ Added to *Daily Assignments* — zero manual Airtable assignment needed.' + (broadcastLine));

    const confirmCard =
      '🛠️ *TITAN OS | MAINTENANCE TICKET LOGGED*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Site:* ' + (targetSiteName) + '\n') +
      ('📅 *Scheduled:* ' + (scheduledDate) + '\n') +
      ('🔧 *Scope:* ' + (issueSummary) + '\n') +
      ('📋 *Status:* ' + (statusLine) + '\n') +
      '──────────────────────────────\n' +
      ('' + (footerLine) + (siteWarning));

    return await dM(dispatchTarget, confirmCard);
  } catch (err) {
    console.error('[Maintenance Ticket Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Error creating maintenance ticket: ' + (err.message)));
  }
}

async function handleReturnablesPickupFlow(triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, dispatchTarget, dM) {
  try {
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const targetSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, activeBoundSite, lookupMaps)
      : activeBoundSite;

    if (!targetSite) {
      return await dM(
        dispatchTarget,
        '📍 *SITE REQUIRED FOR PICKUP*\nDrop a WhatsApp Location Pin at the court or specify the court name (e.g., *"Picked up A-frame and crates from Courtside 1"*).'
      );
    }

    const siteName = getSiteDisplayName(targetSite);
    let ok = false;

    if (whatsapp && typeof whatsapp.executeReturnablesPickup === 'function') {
      ok = await whatsapp.executeReturnablesPickup(CONFIG, targetSite, callerIdentity.name, rawText, airtableWriteWithAutoDrop);
    } else {
      const lower = String(rawText || '').toLowerCase();
      const onlyAFrame = /a[-\s]?frame/i.test(lower) && !/crate/i.test(lower);
      const onlyCrates = /crate/i.test(lower) && !/a[-\s]?frame/i.test(lower);
      const patch = {
        'Last Note': ('[RETURNABLES PICKUP] ' + (callerIdentity.name) + ' retrieved ' + (onlyAFrame ? 'A-Frame' : (onlyCrates ? 'Steel Crates' : 'A-Frame & Steel Crates')) + ' on ' + (new Date().toLocaleDateString('en-CA')) + '.')
      };
      if (!onlyCrates) {
        patch['A-Frames On Site'] = 'No';
        patch['A-Frames Retrieved'] = true;
      }
      if (!onlyAFrame) {
        patch['Steel Crates On Site'] = 'No';
      }
      const res = await airtableWriteWithAutoDrop('Sites', patch, targetSite.id);
      ok = Boolean(res?.success);
    }

    await getCachedSites(true);

    if (ok) {
      return await dM(
        dispatchTarget,
        '🏗️ *TITAN OS | RETURNABLES CLEARED*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (siteName) + '\n') +
        ('👤 *Operative:* ' + (callerIdentity.name) + '\n') +
        '📦 *Status:* Cleared from site (Returned to Factory)\n' +
        '──────────────────────────────\n' +
        '✅ Master court ledger & map pins updated.'
      );
    }
    return await dM(dispatchTarget, ('⚠️ Could not update returnables status on *' + (siteName) + '*.'));
  } catch (err) {
    console.error('[Returnables Pickup Flow Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Returnables update error: ' + (err.message)));
  }
}

async function dispatchExecutiveClientReply(session, rawText, audioBuffer, mimeType, speakerPhone, dispatchTarget) {
  try {
    let finalReplyText = String(rawText || '').trim();

    if (audioBuffer) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⏳ Polishing voice reply for ' + (session.clientName) + '...'));
      const prompt = ('Transcribe this voice message from Bounce Padel leadership into a warm, clear, natural WhatsApp reply to client (' + (session.clientName) + ') regarding ' + (session.siteName) + '. Remove filler words, keep it conversational and concise. Output ONLY the message text.');
      const res = await callGeminiResilient(CONFIG, {
        contents: [{
          role: 'user',
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: audioBuffer.toString('base64') } }
          ]
        }],
        generationConfig: { temperature: 0.2 }
      }, true);

      if (res && res.ok) {
        const data = await res.json();
        finalReplyText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      }
    }

    if (!finalReplyText) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Could not capture your reply text. Please try again or type *cancel*.');
    }

    const sent = await whatsapp.sendWhatsAppMessage(CONFIG, session.targetPhone, finalReplyText);
    clientReplySessions.delete(speakerPhone);

    if (sent) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('✅ *Reply Sent to ' + (session.clientName) + '* (' + (session.siteName) + '):\n──────────────────────────────\n' + (finalReplyText))
      );
    }
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to deliver reply to +' + (session.targetPhone) + '.'));
  } catch (err) {
    console.error('[Executive Client Reply Error]:', err.message);
    clientReplySessions.delete(speakerPhone);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Error sending client reply: ' + (err.message)));
  }
}

// ====================================================================
// 4B-PRE. PEER-LOCKED LOGISTICS SWARM & PHASE 1 SUPPLIER PIPELINE (JFAB)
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

    const requestedItem = triage?.structured_payload?.item || triage?.transcript_en || rawText || 'Logistics Items';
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

    const gpsNoteSuffix = (!resolvedSite && rawPin) ? ('\nGPS: ' + (rawPin.lat) + ', ' + (rawPin.lon)) : '';
    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': new Date().toISOString().split('T')[0],
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[FIELD REQUEST] ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') at ' + (targetSiteName) + ': ' + (requestedItem) + (gpsNoteSuffix))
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
      'fabrication',
      'inoc',
      'central warehouse',
      'warehouse',
      'inventory'
    ];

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

    const broadcastMsg = ('🚚 *FIELD & SHOP DISPATCH*\n━━━━━━━━━━━━━━━━━━━━\n📍 *Site:* ' + (targetSiteName) + '\n🗺️ *Routing:* ' + (mapLink) + '\n\n🗣️ *Requested By:* ' + (callerIdentity.name) + '\n📦 *Items:* "' + (requestedItem) + '"\n━━━━━━━━━━━━━━━━━━━━\nTap below to claim this ticket:');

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
    await dM(dispatchTarget, ('✅ *TITAN OS | FIELD & SHOP DISPATCH*\nTicket logged for *' + (targetSiteName) + '*.\n📣 *Swarm Notified:* ' + (recipientNames.join(', ') || 'Fleet') + (pinReminder)));

    for (const runnerPhone of uniqueTargets) {
      await whatsapp.sendWhatsAppButtons(CONFIG, runnerPhone, broadcastMsg, buttons).catch(err => {
        console.warn('[Logistics Swarm Send Warning] ' + (runnerPhone) + ':', err.message);
      });
    }
  } catch (err) {
    console.error('[Logistics Swarm Broadcast Error]:', err.message);
    await dM(dispatchTarget, ('⚠️ Error broadcasting logistics dispatch: ' + (err.message)));
  }
}

function resolveSupplierAndLogisticsContacts(allWorkers = [], allContacts = []) {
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
      return /\bjfab\b|\bpaint\s*shop\b/i.test(Paste **Chunk 7 of 10** directly below the closing `}` of `dispatchExecutiveNewsletter()` in `server.js` (press `Enter` once after that closing `}`, then paste). Do **not** click Commit yet.

---

### 📦 `server.js` (V6.4.0) — CHUNK 7 OF 10
*(Starts at `// 4A. PRE-WEBHOOK OPERATIONAL HELPERS...` → ends at `CONFIG.routeSupplierMediaIfApplicable` closing `};`)*

```javascript
// ====================================================================
// 4A. PRE-WEBHOOK OPERATIONAL HELPERS (HOURS, EARLY PAYOUTS, MAINT, SUBSTRATE HOLDS)
// ====================================================================

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use((req, res, next) => {
  if (req.path === '/webhook') {
    console.log('[HTTP INGRESS] ' + (req.method) + ' /webhook from ' + (req.ip || req.headers['x-forwarded-for']));
  }
  next();
});

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === CONFIG.meta.verifyToken) {
    console.log('[Meta Handshake] Webhook Verified Successfully with Meta.');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

function detectFieldSubstrateOrBlockerReport(text) {
  const s = String(text || '').trim();
  if (!s || s.length < 12 || s.includes('?') || s.startsWith('/')) return false;
  if (/\b(invoice|estimate|ar|overdue|payout|pay\s+me|subscriber|assign)\b/i.test(s)) return false;

  const hasPhysicalDefect = /\b(uneven|unlevel|not\s+level|not\s+flat|out\s+of\s+level|dip|dips|hump|crack|cracks|slope|puddle|moisture|wet\s+slab|blocker|issue\s+with\s+the\s+(?:floor|slab|foundation|concrete)|fix\s+(?:the|those).*?(?:floor|slab|foundation|concrete)|desnivel|irregular|piso|losa)\b/i.test(s);
  const hasScopeContext = /\b(floor|slab|foundation|concrete|pad|subbase|asphalt|turf|lawn|carpet|glue|court|install|hold|stop|pause|wait\s+until)\b/i.test(s);
  return hasPhysicalDefect && hasScopeContext;
}

async function handleFieldBlockerOrProgressReport(config, triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, allWorkers) {
  try {
    const explicitRef = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const targetSite = explicitRef
      ? findMatchingSite(allSites, explicitRef, activeBoundSite, lookupMaps)
      : activeBoundSite;

    const englishNote = await translateTextToEnglish(rawText);
    const isSpanish = String(callerIdentity?.language || '').toLowerCase().startsWith('span');

    if (!targetSite) {
      const promptPin = isSpanish
        ? ('📍 *Nota recibida:* "' + (rawText.slice(0, 180)) + '"\nEnvía un Pin de Ubicación de WhatsApp (o indica el nombre de la cancha, ej. *Courtside 1*) para vincular este reporte de base/bloqueo al registro correcto.')
        : ('📍 *Field Note Captured:* "' + (englishNote.slice(0, 180)) + '"\nDrop a WhatsApp Location Pin (or reply with the court name, e.g., *Courtside 1*) so I can log this substrate/blocker hold to the right court.');
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, promptPin);
    }

    const siteName = getSiteDisplayName(targetSite);
    const prevNote = String(targetSite.fields?.['Last Note'] || '');
    const holdStamp = ('[SUBSTRATE / SCOPE HOLD] ' + (callerIdentity.name) + ': "' + (englishNote.slice(0, 380)) + '"');

    await airtableWriteWithAutoDrop('Sites', {
      'Blocker Active': true,
      'Last Note': prevNote ? ('' + (holdStamp) + '\n' + (prevNote.slice(0, 700))) : holdStamp,
      'Last Report Time': new Date().toISOString()
    }, targetSite.id);

    if (config?.supabase?.url && config?.supabase?.serviceRoleKey) {
      fetch(('' + (config.supabase.url) + '/rest/v1/' + (config.supabase.tableDarkMatter)), {
        method: 'POST',
        headers: {
          'apikey': config.supabase.serviceRoleKey,
          'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          site_name: siteName,
          worker_name: callerIdentity.name,
          raw_text: rawText,
          distilled_context: ('[SUBSTRATE / SCOPE HOLD] ' + (englishNote))
        })
      }).catch(() => {});
    }

    const bRes = await broadcastAssignableTicket(config, {
      assignmentType: 'Service',
      taskCategory: 'Maintenance',
      priority: 'High',
      site: targetSite,
      allWorkers,
      title: ('Field Substrate / Scope Hold — ' + (siteName)),
      summary: ('Logged by ' + (callerIdentity.name) + ': "' + (englishNote.slice(0, 380)) + '"'),
      requesterLabel: ('' + (callerIdentity.name) + ' (Field Crew)'),
      excludePhone: speakerPhone
    });

    getCachedSites(true).catch(() => {});

    const ackMsg = isSpanish
      ? '🛑 *TITAN OS | BLOQUEO DE BASE REGISTRADO*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Cancha:* ' + (siteName) + '\n') +
        ('📝 *Detalle:* "' + (rawText.slice(0, 240)) + '"\n') +
        ('📣 *Supervisores Notificados:* ' + (bRes.notifiedNames.join(', ') || 'HQ') + '\n') +
        '──────────────────────────────\n' +
        ('✅ Registrado en *' + (siteName) + '* (`Blocker Active`). Puedes continuar con las demás etapas o la siguiente cancha.')
      : '🛑 *TITAN OS | SUBSTRATE & SCOPE HOLD LOGGED*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (siteName) + '\n') +
        ('📝 *Logged Note:* "' + (englishNote.slice(0, 240)) + '"\n') +
        ('📣 *Supervisors Notified:* ' + (bRes.notifiedNames.join(', ') || 'HQ') + '\n') +
        '──────────────────────────────\n' +
        ('✅ `Blocker Active` flagged on *' + (siteName) + '* & claimable ticket dispatched to Supervisors.');

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ackMsg);
  } catch (err) {
    console.error('[Field Blocker Handler Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Error logging field hold: ' + (err.message)));
  }
}

function extractDeterministicWeeklyHours(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const s = rawText.trim();
  if (s.length > 140) return null;

  if (/\b(ar|overdue|days\s+late|court\s*\d+|gate\s*\d+|estimate|invoice|\x24|cad|usd|panes?|rolls?|bags?|buckets?)\b/i.test(s)) {
    return null;
  }

  const patterns = [
    /\b(?:total\s+hours?|weekly\s+hours?|hours?\s+this\s+week|hrs?\s+this\s+week)\s*[:=-]?\s*(\d{1,3}(?:\.\d{1,2})?)\b/i,
    /\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:hours?|hrs?)\s*(?:this\s+week|for\s+the\s+week|total|worked)?\b/i,
    /\b(?:worked|logged|did)\s+(\d{1,3}(?:\.\d{1,2})?)\s*(?:hours?|hrs?)?\s*(?:this\s+week)\b/i,
    /^(?:hey\s+boss[\s.,!-]*|hello\s+boss[\s.,!-]*|hi\s+boss[\s.,!-]*|good\s+evening[\s.,!-]*)*(\d{1,3}(?:\.\d{1,2})?)\s+this\s+week\b/i
  ];

  for (const rx of patterns) {
    const m = s.match(rx);
    if (m && m[1]) {
      const hrs = parseFloat(m[1]);
      if (Number.isFinite(hrs) && hrs > 0 && hrs <= 120) {
        return hrs;
      }
    }
  }
  return null;
}

async function handleWeeklyHoursSubmission(config, worker, callerIdentity, reportedHours, rawText, dispatchTarget, dM, dB) {
  try {
    const hrs = parseFloat(reportedHours);
    if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 140) {
      return await dM(dispatchTarget, ('⚠️ Could not verify a valid weekly hour count from "' + (rawText) + '". Please reply with your total hours (e.g., *"52 hours this week"*).'));
    }

    if (!worker || !worker.fields) {
      return await dM(dispatchTarget, '⚠️ Your phone number is not linked to an active Worker profile in Airtable yet.');
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const titanMaintSpan = (whatsapp && typeof whatsapp.getWorkerWeeklyMaintHours === 'function')
      ? whatsapp.getWorkerWeeklyMaintHours(worker.id)
      : null;

    try {
      const tsPayload = {
        'Assignment Type': 'Service',
        'Date': todayIso,
        'Status': 'Complete',
        'Priority': 'Low',
        'Worker': [worker.id],
        'Assignment Duration (hrs)': hrs,
        'Notes': ('[WEEKLY HOURS LOGGED] ' + (callerIdentity.name) + ' reported ' + (hrs) + ' hrs on ' + (todayIso) + '. Raw message: "' + (String(rawText || '').slice(0, 200)) + '"' + (titanMaintSpan ? (' | Titan Pin-to-Sweep Maint Span: ' + (titanMaintSpan) + ' hrs') : ''))
      };
      await airtableWriteWithAutoDrop('Daily Assignments', tsPayload);
    } catch (tsErr) {
      console.warn('[Weekly Hours Ledger Log Warning]:', tsErr.message);
    }

    if (finance && typeof finance.stageWeeklyHoursPayout === 'function') {
      await finance.stageWeeklyHoursPayout(config, {
        worker,
        reportedHours: hrs,
        rawMessage: rawText,
        titanLoggedMaintHours: titanMaintSpan,
        executivePhone: config.meta.targetVerifiedPhone,
        workerDispatchTarget: dispatchTarget,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      return;
    }

    return await dM(dispatchTarget, ('✅ Got it, ' + (callerIdentity.name) + ' — logged *' + (hrs) + ' hrs* for this week.'));
  } catch (err) {
    console.error('[Weekly Hours Handler Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Error logging weekly hours: ' + (err.message)));
  }
}

const EARLY_FOR_SITE_RX = new RegExp('\\b(?:for|on|at)\\s+([a-z0-9][a-z0-9\\s\\-_\']{2,45}?)(?:\\s*[-–—|,.]|\\s+bob\\b|\\s+early\\b|\\s+approved\\b|' + RX_END + ')', 'i');

function extractEarlyCourtPayoutRequest(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;

  const mentionsPayOrPayout = /\b(pay\s+me|early\s+payout|half\s+(?:a\s+)?court|0\.5\s*court|50%\s*(?:court|draw|payout)|partial\s+payout|payout|court\s+install|install\s+payout|flat\s+rate|pay\s+for\s+(?:half|one|two|three|0\.5|1|2|3)?\s*court)\b/i.test(s);
  const mentionsCourtOrSite = /\b(court|courts|site|trounce|panoramic|turf|install|half)\b/i.test(s);
  if (!mentionsPayOrPayout || !mentionsCourtOrSite) return null;

  const forSiteMatch = s.match(EARLY_FOR_SITE_RX);
  const courtMatch = s.match(/\b([a-z0-9][a-z0-9\s\-_']*?\bcourt(?:\s+\d{1,2})?)\b/i);
  const siteHint = (forSiteMatch && forSiteMatch[1] ? forSiteMatch[1].trim() : null) ||
                   (courtMatch && courtMatch[1] ? courtMatch[1].trim() : null);

  let courtsCount = 1;
  if (/\b(half(?:\s+a)?\s+court|0\.5\s*courts?|1\/2\s*court|50%\s*(?:of\s+)?(?:a\s+)?court|half\s+pay(?:out)?)\b/i.test(s)) {
    courtsCount = 0.5;
  } else {
    const decMatch = s.match(/\b(\d+(?:\.\d+)?)\s*(?:court|courts)\b/i);
    const wordMatch = s.match(/\b(one|two|three|four)\s+(?:court|courts)\b/i);
    const wordToNum = { one: 1, two: 2, three: 3, four: 4 };
    if (decMatch && Number.isFinite(parseFloat(decMatch[1]))) {
      courtsCount = parseFloat(decMatch[1]);
    } else if (wordMatch) {
      courtsCount = wordToNum[wordMatch[1].toLowerCase()] || 1;
    }
  }

  const isHalfDraw = courtsCount > 0 && courtsCount < 1;
  const isEarlyApproved = isHalfDraw || /\bearly\b|\bbob\s+approved\b|\bapproved\s+early\b|\bnot\s+finished\b|\bpartial\b/i.test(s);

  return {
    siteHint,
    courtsCount,
    isHalfDraw,
    isEarlyApproved,
    rawMessage: s
  };
}

async function handleEarlyCourtPayoutRequest(config, worker, callerIdentity, payoutReq, allSites, lookupMaps, dispatchTarget, dM, dB) {
  try {
    const liveWorkers = await getCachedWorkers(true);
    const freshWorker = (worker?.id && Array.isArray(liveWorkers))
      ? (liveWorkers.find(w => w.id === worker.id) || worker)
      : worker;

    if (!freshWorker || !freshWorker.fields) {
      return await dM(dispatchTarget, '⚠️ Your phone number is not linked to an active Worker profile in Airtable yet.');
    }

    const f = freshWorker.fields;
    const workerName = String(f['Full Name'] || callerIdentity?.name || 'Installer').trim();
    const vendorName = String(f['QBO Vendor Name'] || workerName).trim();
    const workerPhone = String(f['WhatsApp Number'] || '').trim();
    const payTier = String(f['Pay Tier'] || '').trim();
    const rawHst = f['HST Number'] || null;

    let flatRate = parseFloat(String(f['Flat Court Rate'] ?? '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(flatRate) || flatRate <= 0) {
      if (payTier === 'Senior') flatRate = 2000;
      else if (payTier === 'Mid') flatRate = 1500;
      else if (payTier === 'Junior') flatRate = 1200;
      else flatRate = 0;
    }

    const matchedSite = payoutReq.siteHint
      ? findMatchingSite(allSites, payoutReq.siteHint, null, lookupMaps)
      : null;
    const siteLabel = matchedSite
      ? getSiteDisplayName(matchedSite)
      : (payoutReq.siteHint || 'Requested Court');

    let priorDrawWarning = '';
    try {
      const openAssignments = await getCachedOpenAssignments(true);
      const priorDraws = openAssignments.filter(a => {
        const notes = String(a.fields?.['Notes'] || '');
        const wIds = Array.isArray(a.fields?.['Worker']) ? a.fields['Worker'] : [];
        const sIds = Array.isArray(a.fields?.['Sites']) ? a.fields['Sites'] : [];
        const sameWorker = wIds.includes(freshWorker.id) || notes.toLowerCase().includes(workerName.toLowerCase());
        const sameSite = (matchedSite?.id && sIds.includes(matchedSite.id)) || notes.toLowerCase().includes(siteLabel.toLowerCase());
        return sameWorker && sameSite && /\[(EARLY COURT PAYOUT|PARTIAL COURT DRAW)/i.test(notes);
      });
      if (priorDraws.length > 0) {
        priorDrawWarning = ('\n⚠️ *DOUBLE-PAY GUARDRAIL:* Found ' + (priorDraws.length) + ' prior partial/early draw note(s) on `Daily Assignments` for *' + (workerName) + '* on *' + (siteLabel) + '* — verify remaining balance before approving!');
      }
    } catch (guardErr) {
      console.warn('[Double-Pay Guardrail Check Warning]:', guardErr.message);
    }

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const courtsQty = Math.max(0.25, Number(payoutReq.courtsCount || 1));
    const laborSubtotal = Number((flatRate * courtsQty).toFixed(2));
    const workerReceipts = (finance && typeof finance.getStagedReimbursableReceiptsForWorker === 'function')
      ? finance.getStagedReimbursableReceiptsForWorker(freshWorker, workerName, workerPhone)
      : [];
    const reimbTotal = Number(workerReceipts.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0).toFixed(2));

    const tax = finance && typeof finance.computeSubcontractorTaxBreakdown === 'function'
      ? finance.computeSubcontractorTaxBreakdown(laborSubtotal, rawHst, reimbTotal)
      : { subtotal: laborSubtotal, reimbursement: reimbTotal, hstNumber: rawHst || null, hasHst: Boolean(rawHst), hstAmount: 0, totalAmount: Number((laborSubtotal + reimbTotal).toFixed(2)) };

    const drawTag = payoutReq.isHalfDraw ? ('[PARTIAL COURT DRAW: ' + (courtsQty) + 'x]') : '[EARLY COURT PAYOUT REQUEST]';

    try {
      const daPayload = {
        'Date': todayIso,
        'Assignment Type': 'Service',
        'Task Category': 'Payroll / Early Payout',
        'Status': 'Open',
        'Priority': 'High',
        'Worker': [freshWorker.id],
        'Notes': ('' + (drawTag) + ' ' + (workerName) + ' (' + (vendorName) + ') requested ' + (courtsQty) + 'x court install for "' + (siteLabel) + '" (Full Court Rate: \x24' + (flatRate.toFixed(2)) + ' | Subtotal: \x24' + (tax.subtotal.toFixed(2)) + ' | Total w/ HST: \x24' + (tax.totalAmount.toFixed(2)) + '). Raw: "' + (payoutReq.rawMessage.slice(0, 200)) + '"')
      };
      if (matchedSite?.id) daPayload['Sites'] = [matchedSite.id];
      await airtableWriteWithAutoDrop('Daily Assignments', daPayload);
    } catch (daErr) {
      console.warn('[Early Payout Ledger Log Warning]:', daErr.message);
    }

    await dM(
      dispatchTarget,
      ('✅ *' + (payoutReq.isHalfDraw ? 'Half-Court Draw' : 'Early Payout') + ' Request Sent to Payroll*\n') +
      ('Got it, ' + (workerName) + ' — logged *' + (courtsQty) + 'x court* (*\x24' + (tax.subtotal.toFixed(2)) + '*' + (tax.hasHst ? (' + \x24' + (tax.hstAmount.toFixed(2)) + ' HST') : '') + ') on *' + (siteLabel) + '* and routed to Payroll.')
    );

    const approvers = (finance && typeof finance.resolvePayrollApproverPhones === 'function')
      ? await finance.resolvePayrollApproverPhones(config, liveWorkers)
      : [config.meta.targetVerifiedPhone];

    if (flatRate <= 0) {
      for (const phone of approvers) {
        await dM(
          phone,
          ('💸 *COURT DRAW REQUEST (PAYROLL)*\n👤 *Worker:* ' + (workerName) + ' (_' + (vendorName) + '_)\n🏟️ *Site:* ' + (siteLabel) + ' (' + (courtsQty) + 'x court)\n💬 *Message:* "' + (payoutReq.rawMessage) + '"\n⚠️ No `Flat Court Rate` found on Worker record.')
        );
      }
      return;
    }

    if (courtsQty !== 1 && finance && typeof finance.stageInstallerCourtPayouts === 'function') {
      const fractionalWorkerSnapshot = {
        ...freshWorker,
        fields: {
          ...freshWorker.fields,
          'Flat Court Rate': laborSubtotal,
          'Pay Tier': ('' + (payTier || 'Standard') + ' — ' + (courtsQty) + 'x Partial Draw')
        }
      };
      const effectiveSite = {
        id: matchedSite?.id || ('draw_' + (Date.now())),
        fields: {
          ...(matchedSite?.fields || {}),
          'Site Name': ('' + (siteLabel) + ' (' + (courtsQty) + 'x Draw)')
        }
      };
      const pinMapForSite = { [freshWorker.id]: ['draw-1', 'draw-2', 'draw-3'] };

      await finance.stageInstallerCourtPayouts(config, {
        site: effectiveSite,
        leadWorker: fractionalWorkerSnapshot,
        allWorkers: [fractionalWorkerSnapshot],
        sitePinDaysByWorkerId: pinMapForSite,
        isTurfReplacement: false,
        executivePhone: config.meta.targetVerifiedPhone,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });

      if (priorDrawWarning) {
        for (const phone of approvers) {
          await dM(phone, priorDrawWarning.trim());
        }
      }
      return;
    }

    if (finance && typeof finance.stageInstallerCourtPayouts === 'function') {
      const effectiveSite = matchedSite || { id: ('early_' + (Date.now())), fields: { 'Site Name': siteLabel } };
      const pinMapForSite = { [freshWorker.id]: ['early-1', 'early-2', 'early-3'] };
      await finance.stageInstallerCourtPayouts(config, {
        site: effectiveSite,
        leadWorker: freshWorker,
        allWorkers: [freshWorker],
        sitePinDaysByWorkerId: pinMapForSite,
        isTurfReplacement: false,
        executivePhone: config.meta.targetVerifiedPhone,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      if (priorDrawWarning) {
        for (const phone of approvers) {
          await dM(phone, priorDrawWarning.trim());
        }
      }
    }
  } catch (err) {
    console.error('[handleEarlyCourtPayoutRequest Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Could not stage court payout request: ' + (err.message)));
  }
}

async function handleMetaTemplateDiagnosticOrTest(config, rawCommand, activeSite, dispatchTarget) {
  try {
    const trimmed = String(rawCommand || '').trim();
    const isTestFire = /^\/joy-test\b/i.test(trimmed);

    if (!isTestFire) {
      const templates = (whatsapp && typeof whatsapp.discoverApprovedWabaTemplates === 'function')
        ? await whatsapp.discoverApprovedWabaTemplates(config, true)
        : [];

      if (!templates || templates.length === 0) {
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          '📡 *TITAN OS | WABA TEMPLATE INSPECTOR*\n' +
          '──────────────────────────────\n' +
          '⚠️ Zero templates returned from Graph API introspection (either `META_WABA_ID` is unset and token lacks `whatsapp_business_management` read scope, or no templates are Approved yet).\n\n' +
          ('✅ *Self-Healing Blind Cascade Active:* Titan will still probe `' + (config.meta.clientTemplateName || 'court_status_update') + '` across `[\'en\', \'en_US\', \'en_CA\', \'en_GB\']` and `0..5` body/header parameter shapes automatically!\n\n') +
          '👉 Run `/joy-test +13053046492` (or `/joy-test` for yourself) to fire a live cold-template test.'
        );
      }

      const lines = templates.map(t =>
        ('• *' + (t.name) + '* — `' + (t.language) + '` | ' + (t.category) + ' | ' + (t.parameterFormat || 'POSITIONAL') + ' | Body Params: *' + (t.bodyParamCount) + '* | Header: ' + (t.hasImageHeader ? '🖼️ IMAGE' : (t.hasTextHeader ? ('📝 TEXT (' + (t.textHeaderParamCount) + 'p)') : 'None')))
      );

      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('📡 *TITAN OS | APPROVED META TEMPLATES (' + (templates.length) + ')*\n') +
        '──────────────────────────────\n' +
        ('' + (lines.join('\n')) + '\n') +
        '──────────────────────────────\n' +
        ('_Run `/joy-test +1XXXXXXXXXX` to test firing `' + (config.meta.clientTemplateName) + '` directly._')
      );
    }

    const argPhoneRaw = trimmed.replace(/^\/joy-test\s*/i, '').trim();
    const targetDigits = whatsapp.normalizeE164Phone(argPhoneRaw || dispatchTarget);
    if (!targetDigits || targetDigits.length < 10) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Provide a valid E.164 phone number, e.g. `/joy-test +14379287172`.');
    }

    const siteLabel = activeSite ? getSiteDisplayName(activeSite) : 'Fairgrounds Leaside Indoor';
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⏳ Firing live Utility template cascade to *+' + (targetDigits) + '* (' + (siteLabel) + ')...'));

    const testVars = {
      projectName: siteLabel,
      milestoneTitle: 'Maintenance Complete',
      progressStr: 'Ready for Play',
      summary: 'Scheduled turf and court maintenance has been completed. All ball fluff and debris extracted, evenly groomed, and ready for play.'
    };
    const sampleImg = '[https://images.unsplash.com/photo-1698246479704-aebc2fdfbc02?q=80&w=600&auto=format&fit=crop](https://images.unsplash.com/photo-1698246479704-aebc2fdfbc02?q=80&w=600&auto=format&fit=crop)';

    const res = (whatsapp && typeof whatsapp.dispatchPriorityTemplateCascade === 'function')
      ? await whatsapp.dispatchPriorityTemplateCascade(config, targetDigits, testVars, sampleImg, false)
      : { ok: false, reason: 'dispatchPriorityTemplateCascade not exported on whatsapp.js' };

    if (res.ok) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '🎉 *COLD JOY CANNON FIRED SUCCESSFULLY!*\n' +
        '──────────────────────────────\n' +
        ('• *Recipient:* +' + (targetDigits) + '\n') +
        ('• *Winning Template:* `' + (res.templateUsed) + '`\n') +
        ('• *Court:* ' + (siteLabel) + '\n\n') +
        '_Check `/deliveries` in 5 seconds to confirm Meta `SENT` / `DELIVERED` status!_'
      );
    }

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '❌ *Joy Cannon Template Rejected by Meta*\n' +
      ('• *Recipient:* +' + (targetDigits) + '\n') +
      ('• *Exact Meta Error:* ' + (res.reason || 'Unknown template error'))
    );
  } catch (err) {
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Template test error: ' + (err.message)));
  }
}

async function handleAmbientMentionRouting(config, rawText, callerIdentity, speakerPhone, dispatchTarget, allWorkers, allSites, lookupMaps) {
  try {
    const s = String(rawText || '').trim();
    if (!s || !s.includes('@') || /\S+@\S+\.\S+/.test(s)) return { handled: false };

    const mentionMatches = [...s.matchAll(/(?:^|\s)@([A-Za-z][A-Za-z0-9_-]{1,28})/g)].map(m => m[1]);
    if (mentionMatches.length === 0) return { handled: false };

    const botDigits = String(config.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');
    const recipients = new Map();
    let matchedSiteContext = null;

    for (const token of mentionMatches) {
      const lowerTok = token.toLowerCase();

      if (lowerTok.startsWith('team') && lowerTok.length > 4) {
        const siteHint = token.slice(4).replace(/[_-]+/g, ' ').trim();
        const hitSite = findMatchingSite(allSites, siteHint, null, lookupMaps);
        if (hitSite) {
          matchedSiteContext = hitSite;
          const assignedIds = Array.isArray(hitSite.fields?.['Assigned Workers']) ? hitSite.fields['Assigned Workers'] : [];
          const assignedCrew = String(hitSite.fields?.['Assigned Crew'] || '').trim().toLowerCase();

          for (const w of allWorkers) {
            if (!w?.fields || w.fields['Active'] === false) continue;
            const wPhone = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
            if (!wPhone || wPhone === botDigits || wPhone === speakerPhone) continue;

            const inIds = assignedIds.includes(w.id);
            const inCrew = assignedCrew && String(w.fields['Assigned Crew'] || '').trim().toLowerCase() === assignedCrew;
            const boundHere = whatsapp.getUserBoundSiteId && whatsapp.getUserBoundSiteId(wPhone) === hitSite.id;
            if (inIds || inCrew || boundHere) {
              recipients.set(wPhone, w.fields['Full Name'] || wPhone);
            }
          }
        }
        continue;
      }

      for (const w of allWorkers) {
        if (!w?.fields || w.fields['Active'] === false) continue;
        const fullName = String(w.fields['Full Name'] || '').trim();
        const firstName = fullName.split(/\s+/)[0]?.toLowerCase() || '';
        if (firstName === lowerTok || fullName.toLowerCase().replace(/\s+/g, '') === lowerTok) {
          const wPhone = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
          if (wPhone && wPhone !== botDigits && wPhone !== speakerPhone) {
            recipients.set(wPhone, fullName);
          }
        }
      }
    }

    if (recipients.size === 0) return { handled: false };

    const siteLine = matchedSiteContext ? ('\n🏟️ *Site:* ' + (getSiteDisplayName(matchedSiteContext))) : '';
    const relayBody =
      ('📣 *TITAN OS | DIRECT MENTION FROM ' + (callerIdentity.name.toUpperCase()) + '*' + (siteLine) + '\n') +
      '──────────────────────────────\n' +
      ('"' + (s.slice(0, 600)) + '"');

    const notifiedNames = [];
    for (const [phone, name] of recipients.entries()) {
      await whatsapp.sendWhatsAppMessage(config, phone, relayBody);
      notifiedNames.push(name);
    }

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('📣 Routed mention to *' + (notifiedNames.join(', ')) + '*' + (matchedSiteContext ? (' (' + (getSiteDisplayName(matchedSiteContext)) + ')') : '') + '.')
    );
    return { handled: true, notifiedNames };
  } catch (err) {
    console.warn('[Ambient Mention Router Warning]:', err.message);
    return { handled: false };
  }
}

const sentProactiveMaintReminderKeys = new Set();

async function checkAndDispatchScheduledMaintenanceReminders(config, forcePreviewTarget = null) {
  try {
    const [openAssignments, allSites, allWorkers] = await Promise.all([
      getCachedOpenAssignments(true),
      getCachedSites(false),
      getCachedWorkers(false)
    ]);

    const siteById = new Map();
    allSites.forEach(s => siteById.set(s.id, s));

    const torontoTodayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const todayNoonMs = Date.parse('' + (torontoTodayStr) + 'T12:00:00Z');
    const dayMs = 24 * 60 * 60 * 1000;
    const dueBySiteAndDate = new Map();

    for (const row of openAssignments) {
      const f = row?.fields || {};
      const aType = String(f['Assignment Type'] || '').toLowerCase();
      const tCat = String(f['Task Category'] || '').toLowerCase();
      if (aType === 'sales' || tCat === 'sales' || tCat === 'logistics') continue;

      const notes = String(f['Notes'] || '');
      const isMaint = aType === 'maintenance' || tCat === 'maintenance' || notes.includes('[MAINTENANCE TICKET]');
      if (!isMaint) continue;

      const rawDate = String(f['Date'] || '').slice(0, 10);
      if (!CH5_ISO_DATE_RX.test(rawDate)) continue;

      const targetNoonMs = Date.parse('' + (rawDate) + 'T12:00:00Z');
      const daysOut = Math.round((targetNoonMs - todayNoonMs) / dayMs);

      let windowLabel = null;
      if (daysOut === 14) windowLabel = '14-DAY';
      else if (daysOut === 3) windowLabel = '3-DAY';
      else if (forcePreviewTarget && daysOut >= 0 && daysOut <= 21) windowLabel = ('' + (daysOut) + '-DAY');

      if (!windowLabel) continue;

      const sIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
      const siteKey = sIds.length > 0 ? sIds[0] : row.id;
      const siteRec = sIds.length > 0 ? siteById.get(sIds[0]) : null;
      const siteName = siteRec ? getSiteDisplayName(siteRec) : 'Scheduled Court';

      const dedupeKey = ('' + (siteKey) + ':' + (rawDate) + ':' + (windowLabel));
      const cleanScope = notes.replace(/\[MAINTENANCE TICKET\]\s*/i, '').trim().slice(0, 220);

      if (dueBySiteAndDate.has(dedupeKey)) {
        const existingItem = dueBySiteAndDate.get(dedupeKey);
        if (cleanScope && !existingItem.notes.includes(cleanScope)) {
          existingItem.notes = ('' + (existingItem.notes) + ' | ' + (cleanScope)).slice(0, 260);
        }
        continue;
      }

      dueBySiteAndDate.set(dedupeKey, {
        dedupeKey,
        windowLabel,
        daysOut,
        dateStr: rawDate,
        siteName,
        notes: cleanScope
      });
    }

    const dueItems = Array.from(dueBySiteAndDate.values());

    if (forcePreviewTarget && dueItems.length === 0) {
      await whatsapp.sendWhatsAppMessage(
        config,
        forcePreviewTarget,
        '🛠️ *TITAN OS | MAINTENANCE REMINDER RADAR*\nNo open maintenance tickets scheduled within the next 21 days.'
      );
      return 0;
    }

    const targets = forcePreviewTarget
      ? [forcePreviewTarget]
      : [
          config.meta.targetVerifiedPhone,
          ...resolveActivePhonesByRolePill(allWorkers, roles => roles.some(r => r.includes('supervisor')))
        ].filter(Boolean);
    const uniqueTargets = [...new Set(targets.map(t => String(t).replace(/\D/g, '')))];

    let sentCount = 0;
    for (const item of dueItems) {
      if (!forcePreviewTarget && sentProactiveMaintReminderKeys.has(item.dedupeKey)) continue;

      const bestPractice = item.daysOut >= 10
        ? 'Confirm crew availability, silica sand / brush heads / extractor consumables, and facility court block-off.'
        : 'Final readiness check: confirm tech dispatch, gear loaded, indoor/weather check, and two-sweep video protocol.';

      const scheduledLabel = ('' + (item.dateStr) + ' (' + (item.daysOut) + ' day' + (item.daysOut === 1 ? '' : 's') + ' out)');
      const card =
        ('🛠️ *TITAN OS | ' + (item.windowLabel) + ' MAINTENANCE REMINDER*\n') +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (item.siteName) + '\n') +
        ('📅 *Scheduled:* ' + (scheduledLabel) + '\n') +
        ('✅ *Best Practice:* ' + (bestPractice) + '\n') +
        (item.notes ? ('📝 *Scope:* ' + (item.notes) + '\n') : '') +
        '──────────────────────────────\n' +
        '_Reply naturally to reschedule, add prep notes, or ping crew with @Name._';

      for (const phone of uniqueTargets) {
        if (whatsapp && typeof whatsapp.sendMaintenanceReminderSmart === 'function') {
          await whatsapp.sendMaintenanceReminderSmart(config, phone, {
            courtName: item.siteName,
            scheduledLabel,
            scopeText: item.notes || bestPractice,
            fullFallbackCard: card
          });
        } else {
          await whatsapp.sendWhatsAppMessage(config, phone, card);
        }
      }
      if (!forcePreviewTarget) sentProactiveMaintReminderKeys.add(item.dedupeKey);
      sentCount++;
    }
    return sentCount;
  } catch (err) {
    console.warn('[Proactive Maintenance Reminder Warning]:', err.message);
    return 0;
  }
}

function startProactiveMaintenanceReminderCron() {
  setInterval(() => {
    const torontoHour = Number(
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', hour: 'numeric', hour12: false }).format(new Date())
    );
    if (torontoHour === 8) {
      checkAndDispatchScheduledMaintenanceReminders(CONFIG, null).catch(() => {});
    }
  }, 60 * 60 * 1000);
}

async function buildMonthlyRagHealthPulse(config) {
  try {
    const [sites, openAssignments, invItems] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true),
      inventory && typeof inventory.refreshInventoryCache === 'function'
        ? inventory.refreshInventoryCache(config, false)
        : Promise.resolve([])
    ]);

    const customerSites = sites.filter(s => !isExecutiveOrOperationalSite(s));
    const completedCourts = customerSites.filter(s => {
      const mode = String(s.fields?.['Workflow Mode'] || '').toUpperCase();
      const status = String(s.fields?.['Site Status'] || '').toUpperCase();
      return mode === 'MAINTENANCE' || status === 'OPEN_FOR_PLAY';
    });
    const activeInstalls = customerSites.filter(s => String(s.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION');
    const blockedCourts = activeInstalls.filter(s => Boolean(s.fields?.['Blocker Active']));

    const openEarlyDraws = openAssignments.filter(a => /\[(EARLY COURT PAYOUT|PARTIAL COURT DRAW)/i.test(String(a.fields?.['Notes'] || '')));
    const strandedReturnables = customerSites.filter(s => {
      const f = s.fields || {};
      const hasGear = (String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' && !f['A-Frames Retrieved']) ||
                      String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';
      return hasGear && (String(f['Workflow Mode'] || '').toUpperCase() === 'MAINTENANCE' || String(f['Site Status'] || '').toUpperCase() === 'OPEN_FOR_PLAY');
    });

    const zeroCriticalSkus = (Array.isArray(invItems) ? invItems : []).filter(r => {
      const name = String(r.fields?.['Item Name'] || '').toLowerCase();
      const qty = Number(r.fields?.['Quantity on hand'] ?? 1);
      return qty <= 0 && /12mm glass|steel kit|mapei|silicone clear|mondo/i.test(name);
    });

    const payoutSignal = openEarlyDraws.length === 0
      ? '🟢 GREEN (Aligned)'
      : (openEarlyDraws.length <= 2 ? ('🟡 YELLOW (' + (openEarlyDraws.length) + ' partial/early draw open)') : ('🔴 RED (' + (openEarlyDraws.length) + ' unsettled early draws)'));

    const buildSignal = blockedCourts.length === 0
      ? ('🟢 GREEN (' + (activeInstalls.length) + ' active, 0 holds)')
      : (blockedCourts.length <= 2 ? ('🟡 YELLOW (' + (blockedCourts.length) + ' substrate/scope hold)') : ('🔴 RED (' + (blockedCourts.length) + ' courts on hold)'));

    const stockSignal = zeroCriticalSkus.length === 0
      ? '🟢 GREEN (Core BOM stocked)'
      : (zeroCriticalSkus.length <= 2 ? ('🟡 YELLOW (' + (zeroCriticalSkus.length) + ' core SKU at 0)') : ('🔴 RED (' + (zeroCriticalSkus.length) + ' core SKUs depleted)'));

    const returnSignal = strandedReturnables.length === 0
      ? '🟢 GREEN (0 stranded A-frames/crates)'
      : (strandedReturnables.length <= 3 ? ('🟡 YELLOW (' + (strandedReturnables.length) + ' finished site awaiting pickup)') : ('🔴 RED (' + (strandedReturnables.length) + ' sites awaiting pickup)'));

    const exceptionBullets = [];
    if (openEarlyDraws.length > 0) {
      exceptionBullets.push('• *Payout Alignment:* ' + (openEarlyDraws.length) + ' open partial/early draw ticket(s) pending final court completion reconciliation.');
    }
    if (blockedCourts.length > 0) {
      exceptionBullets.push('• *Active Holds:* ' + (blockedCourts.map(s => getSiteDisplayName(s)).slice(0, 4).join(', ')));
    }
    if (zeroCriticalSkus.length > 0) {
      exceptionBullets.push('• *BOM Reorder Watch:* ' + (zeroCriticalSkus.map(r => r.fields?.['Item Name']).slice(0, 4).join(', ')));
    }
    if (strandedReturnables.length > 0) {
      exceptionBullets.push('• *Returnables Pickup:* ' + (strandedReturnables.map(s => getSiteDisplayName(s)).slice(0, 4).join(', ')));
    }

    const monthLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Toronto' });
    const exceptionSection = exceptionBullets.length > 0
      ? ('\n🔎 *YELLOW / RED EXCEPTION SIGNALS:*\n' + (exceptionBullets.join('\n')) + '\n')
      : '\n✨ *All operational & payout lanes nominal — zero exceptions flagged.*\n';

    return (
      ('🧭 *TITAN OS | MONTHLY HEALTH PULSE (' + (monthLabel.toUpperCase()) + ')*\n') +
      '──────────────────────────────\n' +
      ('⚖️ *Install-to-Payout Alignment:* ' + (payoutSignal) + '\n') +
      ('🏗️ *Build Velocity (' + (completedCourts.length) + ' Live / ' + (activeInstalls.length) + ' Building):* ' + (buildSignal) + '\n') +
      ('📦 *Core BOM & Fabrication Posture:* ' + (stockSignal) + '\n') +
      ('🚚 *Asset & Returnables Stewardship:* ' + (returnSignal) + '\n') +
      '──────────────────────────────' +
      ('' + (exceptionSection))
    ).slice(0, 4000);
  } catch (err) {
    return ('⚠️ Could not compile Monthly Health Pulse: ' + (err.message));
  }
}

async function handleMaintenanceTicketCreation(config, triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM) {
  try {
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const resolvedSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, activeBoundSite, lookupMaps)
      : activeBoundSite;

    const targetSiteName = resolvedSite
      ? getSiteDisplayName(resolvedSite)
      : (explicitSiteHint || 'Unbound Site');

    const todayIso = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const rawDate = String(triage?.scheduled_date || '').trim();
    const isValidIsoDate = CH5_ISO_DATE_RX.test(rawDate);
    const scheduledDate = isValidIsoDate ? rawDate : todayIso;

    const isOnSiteToday = Boolean(
      resolvedSite &&
      activeBoundSite &&
      resolvedSite.id === activeBoundSite.id &&
      scheduledDate === todayIso
    );

    const issueSummary = triage?.structured_payload?.item || triage?.transcript_en || rawText || 'Scheduled Maintenance';

    if (resolvedSite?.id) {
      const openAssignments = await getCachedOpenAssignments(true);
      const existingTicket = openAssignments.find(a => {
        const f = a.fields || {};
        const linkedSites = f['Sites'] || f['Site'] || [];
        const matchesSite = Array.isArray(linkedSites) && linkedSites.includes(resolvedSite.id);
        const aType = String(f['Assignment Type'] || '').toLowerCase();
        const tCat = String(f['Task Category'] || '').toLowerCase();
        const isMaint = (aType === 'service' || aType === 'maintenance') && tCat !== 'logistics';
        return matchesSite && isMaint;
      });

      if (existingTicket) {
        const prevNotes = String(existingTicket.fields?.['Notes'] || '');
        const existingDate = String(existingTicket.fields?.['Date'] || '').slice(0, 10);
        const isReschedule = Boolean(isValidIsoDate && scheduledDate !== existingDate);
        const effectiveScheduledDate = isReschedule ? scheduledDate : (existingDate || scheduledDate);

        const rescheduleTag = isReschedule
          ? (' [RESCHEDULED: ' + (existingDate || 'Unset') + ' -> ' + (scheduledDate) + ']')
          : '';
        const appendLine = ('[' + (nowIso) + '] ' + (callerIdentity.name) + ' (' + (isOnSiteToday ? 'ON-SITE UPDATE' : (isReschedule ? 'RESCHEDULE' : 'NOTE')) + ')' + (rescheduleTag) + ': ' + (issueSummary));

        const patchPayload = {
          'Notes': prevNotes ? ('' + (prevNotes) + '\n' + (appendLine)) : appendLine
        };

        if (isReschedule) {
          patchPayload['Date'] = scheduledDate;
        }

        if (isOnSiteToday) {
          patchPayload['Status'] = 'In Progress';
          if (worker?.id) patchPayload['Worker'] = [worker.id];
          if (!existingTicket.fields?.['Start Time']) patchPayload['Start Time'] = nowIso;
        }

        const updated = await airtableWriteWithAutoDrop('Daily Assignments', patchPayload, existingTicket.id);
        if (!updated.success) {
          return await dM(dispatchTarget, '⚠️ Failed to update existing maintenance ticket on Airtable.');
        }

        await getCachedOpenAssignments(true);
        const statusLabel = isOnSiteToday ? ('In Progress (' + (callerIdentity.name) + ' on-site)') : (existingTicket.fields?.['Status'] || 'Open');
        const dateLine = isReschedule
          ? ('📅 *Rescheduled:* ' + (effectiveScheduledDate) + ' _(was ' + (existingDate || 'Unset') + ')_')
          : ('📅 *Scheduled:* ' + (effectiveScheduledDate));

        return await dM(
          dispatchTarget,
          '🛠️ *TITAN OS | MAINTENANCE TICKET UPDATED*\n' +
          '──────────────────────────────\n' +
          ('🏟️ *Site:* ' + (targetSiteName) + '\n') +
          ('' + (dateLine) + '\n') +
          ('🔧 *Added Scope:* ' + (issueSummary) + '\n') +
          ('📋 *Status:* ' + (statusLabel) + '\n') +
          '──────────────────────────────\n' +
          ('✅ Appended to existing ticket (no duplicate created).' + (isOnSiteToday ? ' Send your clean court photo/video when finished to close & notify subscribers.' : ''))
        );
      }
    }

    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Maintenance',
      'Date': scheduledDate,
      'Status': isOnSiteToday ? 'In Progress' : 'Open',
      'Priority': 'Normal',
      'Notes': ('[MAINTENANCE TICKET] Logged by ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') for ' + (targetSiteName) + ' (Scheduled: ' + (scheduledDate) + '): ' + (issueSummary))
    };

    if (resolvedSite?.id) {
      ticketPayload['Sites'] = [resolvedSite.id];
    }
    if (isOnSiteToday) {
      if (worker?.id) ticketPayload['Worker'] = [worker.id];
      ticketPayload['Start Time'] = nowIso;
    }

    const assignment = await airtableWriteWithAutoDrop('Daily Assignments', ticketPayload);
    if (!assignment.success || !assignment.record?.id) {
      return await dM(dispatchTarget, '⚠️ Failed to log maintenance ticket to Airtable.');
    }

    await getCachedOpenAssignments(true);

    let broadcastLine = '';
    if (!isOnSiteToday) {
      const bRes = await broadcastAssignableTicket(config, {
        existingAssignmentId: assignment.record.id,
        assignmentType: 'Service',
        taskCategory: 'Maintenance',
        scheduledDate,
        priority: 'Normal',
        site: resolvedSite,
        title: issueSummary,
        summary: ('Scheduled for ' + (scheduledDate) + ' by ' + (callerIdentity.name) + '.'),
        requesterLabel: callerIdentity.name,
        excludePhone: speakerPhone
      });
      if (bRes.notifiedNames.length > 0) {
        broadcastLine = ('\n📣 *Supervisors Notified to Claim:* ' + (bRes.notifiedNames.join(', ')));
      }
    }

    const siteWarning = !resolvedSite && explicitSiteHint
      ? ('\n⚠️ _Note: "' + (explicitSiteHint) + '" was not auto-linked to a Sites record — verify site link in Airtable._')
      : '';

    const statusLine = isOnSiteToday
      ? ('In Progress (' + (callerIdentity.name) + ' — Auto-Started On-Site)')
      : 'Open (Claimable by Supervisors)';
    const footerLine = isOnSiteToday
      ? '✅ Shift started on *Daily Assignments*. Send a clean court photo/video when done to close & notify subscribers.'
      : ('✅ Added to *Daily Assignments* — zero manual Airtable assignment needed.' + (broadcastLine));

    const confirmCard =
      '🛠️ *TITAN OS | MAINTENANCE TICKET LOGGED*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Site:* ' + (targetSiteName) + '\n') +
      ('📅 *Scheduled:* ' + (scheduledDate) + '\n') +
      ('🔧 *Scope:* ' + (issueSummary) + '\n') +
      ('📋 *Status:* ' + (statusLine) + '\n') +
      '──────────────────────────────\n' +
      ('' + (footerLine) + (siteWarning));

    return await dM(dispatchTarget, confirmCard);
  } catch (err) {
    console.error('[Maintenance Ticket Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Error creating maintenance ticket: ' + (err.message)));
  }
}

async function handleReturnablesPickupFlow(triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, dispatchTarget, dM) {
  try {
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const targetSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, activeBoundSite, lookupMaps)
      : activeBoundSite;

    if (!targetSite) {
      return await dM(
        dispatchTarget,
        '📍 *SITE REQUIRED FOR PICKUP*\nDrop a WhatsApp Location Pin at the court or specify the court name (e.g., *"Picked up A-frame and crates from Courtside 1"*).'
      );
    }

    const siteName = getSiteDisplayName(targetSite);
    let ok = false;

    if (whatsapp && typeof whatsapp.executeReturnablesPickup === 'function') {
      ok = await whatsapp.executeReturnablesPickup(CONFIG, targetSite, callerIdentity.name, rawText, airtableWriteWithAutoDrop);
    } else {
      const lower = String(rawText || '').toLowerCase();
      const onlyAFrame = /a[-\s]?frame/i.test(lower) && !/crate/i.test(lower);
      const onlyCrates = /crate/i.test(lower) && !/a[-\s]?frame/i.test(lower);
      const patch = {
        'Last Note': ('[RETURNABLES PICKUP] ' + (callerIdentity.name) + ' retrieved ' + (onlyAFrame ? 'A-Frame' : (onlyCrates ? 'Steel Crates' : 'A-Frame & Steel Crates')) + ' on ' + (new Date().toLocaleDateString('en-CA')) + '.')
      };
      if (!onlyCrates) {
        patch['A-Frames On Site'] = 'No';
        patch['A-Frames Retrieved'] = true;
      }
      if (!onlyAFrame) {
        patch['Steel Crates On Site'] = 'No';
      }
      const res = await airtableWriteWithAutoDrop('Sites', patch, targetSite.id);
      ok = Boolean(res?.success);
    }

    await getCachedSites(true);

    if (ok) {
      return await dM(
        dispatchTarget,
        '🏗️ *TITAN OS | RETURNABLES CLEARED*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (siteName) + '\n') +
        ('👤 *Operative:* ' + (callerIdentity.name) + '\n') +
        '📦 *Status:* Cleared from site (Returned to Factory)\n' +
        '──────────────────────────────\n' +
        '✅ Master court ledger & map pins updated.'
      );
    }
    return await dM(dispatchTarget, ('⚠️ Could not update returnables status on *' + (siteName) + '*.'));
  } catch (err) {
    console.error('[Returnables Pickup Flow Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Returnables update error: ' + (err.message)));
  }
}

async function dispatchExecutiveClientReply(session, rawText, audioBuffer, mimeType, speakerPhone, dispatchTarget) {
  try {
    let finalReplyText = String(rawText || '').trim();

    if (audioBuffer) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⏳ Polishing voice reply for ' + (session.clientName) + '...'));
      const prompt = ('Transcribe this voice message from Bounce Padel leadership into a warm, clear, natural WhatsApp reply to client (' + (session.clientName) + ') regarding ' + (session.siteName) + '. Remove filler words, keep it conversational and concise. Output ONLY the message text.');
      const res = await callGeminiResilient(CONFIG, {
        contents: [{
          role: 'user',
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: audioBuffer.toString('base64') } }
          ]
        }],
        generationConfig: { temperature: 0.2 }
      }, true);

      if (res && res.ok) {
        const data = await res.json();
        finalReplyText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      }
    }

    if (!finalReplyText) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Could not capture your reply text. Please try again or type *cancel*.');
    }

    const sent = await whatsapp.sendWhatsAppMessage(CONFIG, session.targetPhone, finalReplyText);
    clientReplySessions.delete(speakerPhone);

    if (sent) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('✅ *Reply Sent to ' + (session.clientName) + '* (' + (session.siteName) + '):\n──────────────────────────────\n' + (finalReplyText))
      );
    }
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to deliver reply to +' + (session.targetPhone) + '.'));
  } catch (err) {
    console.error('[Executive Client Reply Error]:', err.message);
    clientReplySessions.delete(speakerPhone);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Error sending client reply: ' + (err.message)));
  }
}

// ====================================================================
// 4B-PRE. PEER-LOCKED LOGISTICS SWARM & PHASE 1 SUPPLIER PIPELINE (JFAB)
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

    const requestedItem = triage?.structured_payload?.item || triage?.transcript_en || rawText || 'Logistics Items';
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

    const gpsNoteSuffix = (!resolvedSite && rawPin) ? ('\nGPS: ' + (rawPin.lat) + ', ' + (rawPin.lon)) : '';
    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': new Date().toISOString().split('T')[0],
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[FIELD REQUEST] ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') at ' + (targetSiteName) + ': ' + (requestedItem) + (gpsNoteSuffix))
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
      'fabrication',
      'inoc',
      'central warehouse',
      'warehouse',
      'inventory'
    ];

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
        if (c) mapLink = ('[https://www.google.com/maps/dir/?api=1&destination=](https://www.google.com/maps/dir/?api=1&destination=)' + (c.lat) + ',' + (c.lon));
      } catch (e) {}
    } else if (rawPin) {
      mapLink = ('[https://www.google.com/maps/dir/?api=1&destination=](https://www.google.com/maps/dir/?api=1&destination=)' + (rawPin.lat) + ',' + (rawPin.lon));
    }

    const broadcastMsg = ('🚚 *FIELD & SHOP DISPATCH*\n━━━━━━━━━━━━━━━━━━━━\n📍 *Site:* ' + (targetSiteName) + '\n🗺️ *Routing:* ' + (mapLink) + '\n\n🗣️ *Requested By:* ' + (callerIdentity.name) + '\n📦 *Items:* "' + (requestedItem) + '"\n━━━━━━━━━━━━━━━━━━━━\nTap below to claim this ticket:');

    const buttons = [
      { id: ('CLAIM_LOG_' + (ticketId)), title: 'Claim Ticket' },
      { id: ('DONE_LOG_' + (ticketId)), title: 'Mark Complete' }
    ];

    const recipientNames = [];
    const uniqueTargets = [];
    for (const r of swarmRunners) {
      const p = String(r.fields?.['WhatsApp Number'] || r.fields?.['Phone E164'] || r.fields?.['Phone'] || r.Paste **Chunk 7 of 10** directly below the closing `}` of `dispatchExecutiveNewsletter()` in `server.js` (press `Enter` once after that closing `}`, then paste). Do **not** click Commit yet.

---

### 📦 `server.js` (V6.4.0) — CHUNK 7 OF 10
*(Starts at `// 4A. PRE-WEBHOOK OPERATIONAL HELPERS...` → ends at `CONFIG.routeSupplierMediaIfApplicable` closing `};`)*

```javascript
// ====================================================================
// 4A. PRE-WEBHOOK OPERATIONAL HELPERS (HOURS, EARLY PAYOUTS, MAINT, SUBSTRATE HOLDS)
// ====================================================================

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use((req, res, next) => {
  if (req.path === '/webhook') {
    console.log('[HTTP INGRESS] ' + (req.method) + ' /webhook from ' + (req.ip || req.headers['x-forwarded-for']));
  }
  next();
});

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === CONFIG.meta.verifyToken) {
    console.log('[Meta Handshake] Webhook Verified Successfully with Meta.');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

function detectFieldSubstrateOrBlockerReport(text) {
  const s = String(text || '').trim();
  if (!s || s.length < 12 || s.includes('?') || s.startsWith('/')) return false;
  if (/\b(invoice|estimate|ar|overdue|payout|pay\s+me|subscriber|assign)\b/i.test(s)) return false;

  const hasPhysicalDefect = /\b(uneven|unlevel|not\s+level|not\s+flat|out\s+of\s+level|dip|dips|hump|crack|cracks|slope|puddle|moisture|wet\s+slab|blocker|issue\s+with\s+the\s+(?:floor|slab|foundation|concrete)|fix\s+(?:the|those).*?(?:floor|slab|foundation|concrete)|desnivel|irregular|piso|losa)\b/i.test(s);
  const hasScopeContext = /\b(floor|slab|foundation|concrete|pad|subbase|asphalt|turf|lawn|carpet|glue|court|install|hold|stop|pause|wait\s+until)\b/i.test(s);
  return hasPhysicalDefect && hasScopeContext;
}

async function handleFieldBlockerOrProgressReport(config, triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, allWorkers) {
  try {
    const explicitRef = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const targetSite = explicitRef
      ? findMatchingSite(allSites, explicitRef, activeBoundSite, lookupMaps)
      : activeBoundSite;

    const englishNote = await translateTextToEnglish(rawText);
    const isSpanish = String(callerIdentity?.language || '').toLowerCase().startsWith('span');

    if (!targetSite) {
      const promptPin = isSpanish
        ? ('📍 *Nota recibida:* "' + (rawText.slice(0, 180)) + '"\nEnvía un Pin de Ubicación de WhatsApp (o indica el nombre de la cancha, ej. *Courtside 1*) para vincular este reporte de base/bloqueo al registro correcto.')
        : ('📍 *Field Note Captured:* "' + (englishNote.slice(0, 180)) + '"\nDrop a WhatsApp Location Pin (or reply with the court name, e.g., *Courtside 1*) so I can log this substrate/blocker hold to the right court.');
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, promptPin);
    }

    const siteName = getSiteDisplayName(targetSite);
    const prevNote = String(targetSite.fields?.['Last Note'] || '');
    const holdStamp = ('[SUBSTRATE / SCOPE HOLD] ' + (callerIdentity.name) + ': "' + (englishNote.slice(0, 380)) + '"');

    await airtableWriteWithAutoDrop('Sites', {
      'Blocker Active': true,
      'Last Note': prevNote ? ('' + (holdStamp) + '\n' + (prevNote.slice(0, 700))) : holdStamp,
      'Last Report Time': new Date().toISOString()
    }, targetSite.id);

    if (config?.supabase?.url && config?.supabase?.serviceRoleKey) {
      fetch(('' + (config.supabase.url) + '/rest/v1/' + (config.supabase.tableDarkMatter)), {
        method: 'POST',
        headers: {
          'apikey': config.supabase.serviceRoleKey,
          'Authorization': ('Bearer ' + (config.supabase.serviceRoleKey)),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          site_name: siteName,
          worker_name: callerIdentity.name,
          raw_text: rawText,
          distilled_context: ('[SUBSTRATE / SCOPE HOLD] ' + (englishNote))
        })
      }).catch(() => {});
    }

    const bRes = await broadcastAssignableTicket(config, {
      assignmentType: 'Service',
      taskCategory: 'Maintenance',
      priority: 'High',
      site: targetSite,
      allWorkers,
      title: ('Field Substrate / Scope Hold — ' + (siteName)),
      summary: ('Logged by ' + (callerIdentity.name) + ': "' + (englishNote.slice(0, 380)) + '"'),
      requesterLabel: ('' + (callerIdentity.name) + ' (Field Crew)'),
      excludePhone: speakerPhone
    });

    getCachedSites(true).catch(() => {});

    const ackMsg = isSpanish
      ? '🛑 *TITAN OS | BLOQUEO DE BASE REGISTRADO*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Cancha:* ' + (siteName) + '\n') +
        ('📝 *Detalle:* "' + (rawText.slice(0, 240)) + '"\n') +
        ('📣 *Supervisores Notificados:* ' + (bRes.notifiedNames.join(', ') || 'HQ') + '\n') +
        '──────────────────────────────\n' +
        ('✅ Registrado en *' + (siteName) + '* (`Blocker Active`). Puedes continuar con las demás etapas o la siguiente cancha.')
      : '🛑 *TITAN OS | SUBSTRATE & SCOPE HOLD LOGGED*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (siteName) + '\n') +
        ('📝 *Logged Note:* "' + (englishNote.slice(0, 240)) + '"\n') +
        ('📣 *Supervisors Notified:* ' + (bRes.notifiedNames.join(', ') || 'HQ') + '\n') +
        '──────────────────────────────\n' +
        ('✅ `Blocker Active` flagged on *' + (siteName) + '* & claimable ticket dispatched to Supervisors.');

    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ackMsg);
  } catch (err) {
    console.error('[Field Blocker Handler Error]:', err.message);
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Error logging field hold: ' + (err.message)));
  }
}

function extractDeterministicWeeklyHours(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const s = rawText.trim();
  if (s.length > 140) return null;

  if (/\b(ar|overdue|days\s+late|court\s*\d+|gate\s*\d+|estimate|invoice|\x24|cad|usd|panes?|rolls?|bags?|buckets?)\b/i.test(s)) {
    return null;
  }

  const patterns = [
    /\b(?:total\s+hours?|weekly\s+hours?|hours?\s+this\s+week|hrs?\s+this\s+week)\s*[:=-]?\s*(\d{1,3}(?:\.\d{1,2})?)\b/i,
    /\b(\d{1,3}(?:\.\d{1,2})?)\s*(?:hours?|hrs?)\s*(?:this\s+week|for\s+the\s+week|total|worked)?\b/i,
    /\b(?:worked|logged|did)\s+(\d{1,3}(?:\.\d{1,2})?)\s*(?:hours?|hrs?)?\s*(?:this\s+week)\b/i,
    /^(?:hey\s+boss[\s.,!-]*|hello\s+boss[\s.,!-]*|hi\s+boss[\s.,!-]*|good\s+evening[\s.,!-]*)*(\d{1,3}(?:\.\d{1,2})?)\s+this\s+week\b/i
  ];

  for (const rx of patterns) {
    const m = s.match(rx);
    if (m && m[1]) {
      const hrs = parseFloat(m[1]);
      if (Number.isFinite(hrs) && hrs > 0 && hrs <= 120) {
        return hrs;
      }
    }
  }
  return null;
}

async function handleWeeklyHoursSubmission(config, worker, callerIdentity, reportedHours, rawText, dispatchTarget, dM, dB) {
  try {
    const hrs = parseFloat(reportedHours);
    if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 140) {
      return await dM(dispatchTarget, ('⚠️ Could not verify a valid weekly hour count from "' + (rawText) + '". Please reply with your total hours (e.g., *"52 hours this week"*).'));
    }

    if (!worker || !worker.fields) {
      return await dM(dispatchTarget, '⚠️ Your phone number is not linked to an active Worker profile in Airtable yet.');
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const titanMaintSpan = (whatsapp && typeof whatsapp.getWorkerWeeklyMaintHours === 'function')
      ? whatsapp.getWorkerWeeklyMaintHours(worker.id)
      : null;

    try {
      const tsPayload = {
        'Assignment Type': 'Service',
        'Date': todayIso,
        'Status': 'Complete',
        'Priority': 'Low',
        'Worker': [worker.id],
        'Assignment Duration (hrs)': hrs,
        'Notes': ('[WEEKLY HOURS LOGGED] ' + (callerIdentity.name) + ' reported ' + (hrs) + ' hrs on ' + (todayIso) + '. Raw message: "' + (String(rawText || '').slice(0, 200)) + '"' + (titanMaintSpan ? (' | Titan Pin-to-Sweep Maint Span: ' + (titanMaintSpan) + ' hrs') : ''))
      };
      await airtableWriteWithAutoDrop('Daily Assignments', tsPayload);
    } catch (tsErr) {
      console.warn('[Weekly Hours Ledger Log Warning]:', tsErr.message);
    }

    if (finance && typeof finance.stageWeeklyHoursPayout === 'function') {
      await finance.stageWeeklyHoursPayout(config, {
        worker,
        reportedHours: hrs,
        rawMessage: rawText,
        titanLoggedMaintHours: titanMaintSpan,
        executivePhone: config.meta.targetVerifiedPhone,
        workerDispatchTarget: dispatchTarget,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      return;
    }

    return await dM(dispatchTarget, ('✅ Got it, ' + (callerIdentity.name) + ' — logged *' + (hrs) + ' hrs* for this week.'));
  } catch (err) {
    console.error('[Weekly Hours Handler Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Error logging weekly hours: ' + (err.message)));
  }
}

const EARLY_FOR_SITE_RX = new RegExp('\\b(?:for|on|at)\\s+([a-z0-9][a-z0-9\\s\\-_\']{2,45}?)(?:\\s*[-–—|,.]|\\s+bob\\b|\\s+early\\b|\\s+approved\\b|' + RX_END + ')', 'i');

function extractEarlyCourtPayoutRequest(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;

  const mentionsPayOrPayout = /\b(pay\s+me|early\s+payout|half\s+(?:a\s+)?court|0\.5\s*court|50%\s*(?:court|draw|payout)|partial\s+payout|payout|court\s+install|install\s+payout|flat\s+rate|pay\s+for\s+(?:half|one|two|three|0\.5|1|2|3)?\s*court)\b/i.test(s);
  const mentionsCourtOrSite = /\b(court|courts|site|trounce|panoramic|turf|install|half)\b/i.test(s);
  if (!mentionsPayOrPayout || !mentionsCourtOrSite) return null;

  const forSiteMatch = s.match(EARLY_FOR_SITE_RX);
  const courtMatch = s.match(/\b([a-z0-9][a-z0-9\s\-_']*?\bcourt(?:\s+\d{1,2})?)\b/i);
  const siteHint = (forSiteMatch && forSiteMatch[1] ? forSiteMatch[1].trim() : null) ||
                   (courtMatch && courtMatch[1] ? courtMatch[1].trim() : null);

  let courtsCount = 1;
  if (/\b(half(?:\s+a)?\s+court|0\.5\s*courts?|1\/2\s*court|50%\s*(?:of\s+)?(?:a\s+)?court|half\s+pay(?:out)?)\b/i.test(s)) {
    courtsCount = 0.5;
  } else {
    const decMatch = s.match(/\b(\d+(?:\.\d+)?)\s*(?:court|courts)\b/i);
    const wordMatch = s.match(/\b(one|two|three|four)\s+(?:court|courts)\b/i);
    const wordToNum = { one: 1, two: 2, three: 3, four: 4 };
    if (decMatch && Number.isFinite(parseFloat(decMatch[1]))) {
      courtsCount = parseFloat(decMatch[1]);
    } else if (wordMatch) {
      courtsCount = wordToNum[wordMatch[1].toLowerCase()] || 1;
    }
  }

  const isHalfDraw = courtsCount > 0 && courtsCount < 1;
  const isEarlyApproved = isHalfDraw || /\bearly\b|\bbob\s+approved\b|\bapproved\s+early\b|\bnot\s+finished\b|\bpartial\b/i.test(s);

  return {
    siteHint,
    courtsCount,
    isHalfDraw,
    isEarlyApproved,
    rawMessage: s
  };
}

async function handleEarlyCourtPayoutRequest(config, worker, callerIdentity, payoutReq, allSites, lookupMaps, dispatchTarget, dM, dB) {
  try {
    const liveWorkers = await getCachedWorkers(true);
    const freshWorker = (worker?.id && Array.isArray(liveWorkers))
      ? (liveWorkers.find(w => w.id === worker.id) || worker)
      : worker;

    if (!freshWorker || !freshWorker.fields) {
      return await dM(dispatchTarget, '⚠️ Your phone number is not linked to an active Worker profile in Airtable yet.');
    }

    const f = freshWorker.fields;
    const workerName = String(f['Full Name'] || callerIdentity?.name || 'Installer').trim();
    const vendorName = String(f['QBO Vendor Name'] || workerName).trim();
    const workerPhone = String(f['WhatsApp Number'] || '').trim();
    const payTier = String(f['Pay Tier'] || '').trim();
    const rawHst = f['HST Number'] || null;

    let flatRate = parseFloat(String(f['Flat Court Rate'] ?? '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(flatRate) || flatRate <= 0) {
      if (payTier === 'Senior') flatRate = 2000;
      else if (payTier === 'Mid') flatRate = 1500;
      else if (payTier === 'Junior') flatRate = 1200;
      else flatRate = 0;
    }

    const matchedSite = payoutReq.siteHint
      ? findMatchingSite(allSites, payoutReq.siteHint, null, lookupMaps)
      : null;
    const siteLabel = matchedSite
      ? getSiteDisplayName(matchedSite)
      : (payoutReq.siteHint || 'Requested Court');

    let priorDrawWarning = '';
    try {
      const openAssignments = await getCachedOpenAssignments(true);
      const priorDraws = openAssignments.filter(a => {
        const notes = String(a.fields?.['Notes'] || '');
        const wIds = Array.isArray(a.fields?.['Worker']) ? a.fields['Worker'] : [];
        const sIds = Array.isArray(a.fields?.['Sites']) ? a.fields['Sites'] : [];
        const sameWorker = wIds.includes(freshWorker.id) || notes.toLowerCase().includes(workerName.toLowerCase());
        const sameSite = (matchedSite?.id && sIds.includes(matchedSite.id)) || notes.toLowerCase().includes(siteLabel.toLowerCase());
        return sameWorker && sameSite && /\[(EARLY COURT PAYOUT|PARTIAL COURT DRAW)/i.test(notes);
      });
      if (priorDraws.length > 0) {
        priorDrawWarning = ('\n⚠️ *DOUBLE-PAY GUARDRAIL:* Found ' + (priorDraws.length) + ' prior partial/early draw note(s) on `Daily Assignments` for *' + (workerName) + '* on *' + (siteLabel) + '* — verify remaining balance before approving!');
      }
    } catch (guardErr) {
      console.warn('[Double-Pay Guardrail Check Warning]:', guardErr.message);
    }

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const courtsQty = Math.max(0.25, Number(payoutReq.courtsCount || 1));
    const laborSubtotal = Number((flatRate * courtsQty).toFixed(2));
    const workerReceipts = (finance && typeof finance.getStagedReimbursableReceiptsForWorker === 'function')
      ? finance.getStagedReimbursableReceiptsForWorker(freshWorker, workerName, workerPhone)
      : [];
    const reimbTotal = Number(workerReceipts.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0).toFixed(2));

    const tax = finance && typeof finance.computeSubcontractorTaxBreakdown === 'function'
      ? finance.computeSubcontractorTaxBreakdown(laborSubtotal, rawHst, reimbTotal)
      : { subtotal: laborSubtotal, reimbursement: reimbTotal, hstNumber: rawHst || null, hasHst: Boolean(rawHst), hstAmount: 0, totalAmount: Number((laborSubtotal + reimbTotal).toFixed(2)) };

    const drawTag = payoutReq.isHalfDraw ? ('[PARTIAL COURT DRAW: ' + (courtsQty) + 'x]') : '[EARLY COURT PAYOUT REQUEST]';

    try {
      const daPayload = {
        'Date': todayIso,
        'Assignment Type': 'Service',
        'Task Category': 'Payroll / Early Payout',
        'Status': 'Open',
        'Priority': 'High',
        'Worker': [freshWorker.id],
        'Notes': ('' + (drawTag) + ' ' + (workerName) + ' (' + (vendorName) + ') requested ' + (courtsQty) + 'x court install for "' + (siteLabel) + '" (Full Court Rate: \x24' + (flatRate.toFixed(2)) + ' | Subtotal: \x24' + (tax.subtotal.toFixed(2)) + ' | Total w/ HST: \x24' + (tax.totalAmount.toFixed(2)) + '). Raw: "' + (payoutReq.rawMessage.slice(0, 200)) + '"')
      };
      if (matchedSite?.id) daPayload['Sites'] = [matchedSite.id];
      await airtableWriteWithAutoDrop('Daily Assignments', daPayload);
    } catch (daErr) {
      console.warn('[Early Payout Ledger Log Warning]:', daErr.message);
    }

    await dM(
      dispatchTarget,
      ('✅ *' + (payoutReq.isHalfDraw ? 'Half-Court Draw' : 'Early Payout') + ' Request Sent to Payroll*\n') +
      ('Got it, ' + (workerName) + ' — logged *' + (courtsQty) + 'x court* (*\x24' + (tax.subtotal.toFixed(2)) + '*' + (tax.hasHst ? (' + \x24' + (tax.hstAmount.toFixed(2)) + ' HST') : '') + ') on *' + (siteLabel) + '* and routed to Payroll.')
    );

    const approvers = (finance && typeof finance.resolvePayrollApproverPhones === 'function')
      ? await finance.resolvePayrollApproverPhones(config, liveWorkers)
      : [config.meta.targetVerifiedPhone];

    if (flatRate <= 0) {
      for (const phone of approvers) {
        await dM(
          phone,
          ('💸 *COURT DRAW REQUEST (PAYROLL)*\n👤 *Worker:* ' + (workerName) + ' (_' + (vendorName) + '_)\n🏟️ *Site:* ' + (siteLabel) + ' (' + (courtsQty) + 'x court)\n💬 *Message:* "' + (payoutReq.rawMessage) + '"\n⚠️ No `Flat Court Rate` found on Worker record.')
        );
      }
      return;
    }

    if (courtsQty !== 1 && finance && typeof finance.stageInstallerCourtPayouts === 'function') {
      const fractionalWorkerSnapshot = {
        ...freshWorker,
        fields: {
          ...freshWorker.fields,
          'Flat Court Rate': laborSubtotal,
          'Pay Tier': ('' + (payTier || 'Standard') + ' — ' + (courtsQty) + 'x Partial Draw')
        }
      };
      const effectiveSite = {
        id: matchedSite?.id || ('draw_' + (Date.now())),
        fields: {
          ...(matchedSite?.fields || {}),
          'Site Name': ('' + (siteLabel) + ' (' + (courtsQty) + 'x Draw)')
        }
      };
      const pinMapForSite = { [freshWorker.id]: ['draw-1', 'draw-2', 'draw-3'] };

      await finance.stageInstallerCourtPayouts(config, {
        site: effectiveSite,
        leadWorker: fractionalWorkerSnapshot,
        allWorkers: [fractionalWorkerSnapshot],
        sitePinDaysByWorkerId: pinMapForSite,
        isTurfReplacement: false,
        executivePhone: config.meta.targetVerifiedPhone,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });

      if (priorDrawWarning) {
        for (const phone of approvers) {
          await dM(phone, priorDrawWarning.trim());
        }
      }
      return;
    }

    if (finance && typeof finance.stageInstallerCourtPayouts === 'function') {
      const effectiveSite = matchedSite || { id: ('early_' + (Date.now())), fields: { 'Site Name': siteLabel } };
      const pinMapForSite = { [freshWorker.id]: ['early-1', 'early-2', 'early-3'] };
      await finance.stageInstallerCourtPayouts(config, {
        site: effectiveSite,
        leadWorker: freshWorker,
        allWorkers: [freshWorker],
        sitePinDaysByWorkerId: pinMapForSite,
        isTurfReplacement: false,
        executivePhone: config.meta.targetVerifiedPhone,
        sendWhatsAppMessage: dM,
        sendWhatsAppButtons: (cfg, target, body, btns) => whatsapp.sendWhatsAppButtons(cfg || config, target, body, btns)
      });
      if (priorDrawWarning) {
        for (const phone of approvers) {
          await dM(phone, priorDrawWarning.trim());
        }
      }
    }
  } catch (err) {
    console.error('[handleEarlyCourtPayoutRequest Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Could not stage court payout request: ' + (err.message)));
  }
}

async function handleMetaTemplateDiagnosticOrTest(config, rawCommand, activeSite, dispatchTarget) {
  try {
    const trimmed = String(rawCommand || '').trim();
    const isTestFire = /^\/joy-test\b/i.test(trimmed);

    if (!isTestFire) {
      const templates = (whatsapp && typeof whatsapp.discoverApprovedWabaTemplates === 'function')
        ? await whatsapp.discoverApprovedWabaTemplates(config, true)
        : [];

      if (!templates || templates.length === 0) {
        return await whatsapp.sendWhatsAppMessage(
          config,
          dispatchTarget,
          '📡 *TITAN OS | WABA TEMPLATE INSPECTOR*\n' +
          '──────────────────────────────\n' +
          '⚠️ Zero templates returned from Graph API introspection (either `META_WABA_ID` is unset and token lacks `whatsapp_business_management` read scope, or no templates are Approved yet).\n\n' +
          ('✅ *Self-Healing Blind Cascade Active:* Titan will still probe `' + (config.meta.clientTemplateName || 'court_status_update') + '` across `[\'en\', \'en_US\', \'en_CA\', \'en_GB\']` and `0..5` body/header parameter shapes automatically!\n\n') +
          '👉 Run `/joy-test +13053046492` (or `/joy-test` for yourself) to fire a live cold-template test.'
        );
      }

      const lines = templates.map(t =>
        ('• *' + (t.name) + '* — `' + (t.language) + '` | ' + (t.category) + ' | ' + (t.parameterFormat || 'POSITIONAL') + ' | Body Params: *' + (t.bodyParamCount) + '* | Header: ' + (t.hasImageHeader ? '🖼️ IMAGE' : (t.hasTextHeader ? ('📝 TEXT (' + (t.textHeaderParamCount) + 'p)') : 'None')))
      );

      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        ('📡 *TITAN OS | APPROVED META TEMPLATES (' + (templates.length) + ')*\n') +
        '──────────────────────────────\n' +
        ('' + (lines.join('\n')) + '\n') +
        '──────────────────────────────\n' +
        ('_Run `/joy-test +1XXXXXXXXXX` to test firing `' + (config.meta.clientTemplateName) + '` directly._')
      );
    }

    const argPhoneRaw = trimmed.replace(/^\/joy-test\s*/i, '').trim();
    const targetDigits = whatsapp.normalizeE164Phone(argPhoneRaw || dispatchTarget);
    if (!targetDigits || targetDigits.length < 10) {
      return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, '⚠️ Provide a valid E.164 phone number, e.g. `/joy-test +14379287172`.');
    }

    const siteLabel = activeSite ? getSiteDisplayName(activeSite) : 'Fairgrounds Leaside Indoor';
    await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⏳ Firing live Utility template cascade to *+' + (targetDigits) + '* (' + (siteLabel) + ')...'));

    const testVars = {
      projectName: siteLabel,
      milestoneTitle: 'Maintenance Complete',
      progressStr: 'Ready for Play',
      summary: 'Scheduled turf and court maintenance has been completed. All ball fluff and debris extracted, evenly groomed, and ready for play.'
    };
    const sampleImg = 'https://images.unsplash.com/photo-1698246479704-aebc2fdfbc02?q=80&w=600&auto=format&fit=crop';

    const res = (whatsapp && typeof whatsapp.dispatchPriorityTemplateCascade === 'function')
      ? await whatsapp.dispatchPriorityTemplateCascade(config, targetDigits, testVars, sampleImg, false)
      : { ok: false, reason: 'dispatchPriorityTemplateCascade not exported on whatsapp.js' };

    if (res.ok) {
      return await whatsapp.sendWhatsAppMessage(
        config,
        dispatchTarget,
        '🎉 *COLD JOY CANNON FIRED SUCCESSFULLY!*\n' +
        '──────────────────────────────\n' +
        ('• *Recipient:* +' + (targetDigits) + '\n') +
        ('• *Winning Template:* `' + (res.templateUsed) + '`\n') +
        ('• *Court:* ' + (siteLabel) + '\n\n') +
        '_Check `/deliveries` in 5 seconds to confirm Meta `SENT` / `DELIVERED` status!_'
      );
    }

    return await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      '❌ *Joy Cannon Template Rejected by Meta*\n' +
      ('• *Recipient:* +' + (targetDigits) + '\n') +
      ('• *Exact Meta Error:* ' + (res.reason || 'Unknown template error'))
    );
  } catch (err) {
    return await whatsapp.sendWhatsAppMessage(config, dispatchTarget, ('⚠️ Template test error: ' + (err.message)));
  }
}

async function handleAmbientMentionRouting(config, rawText, callerIdentity, speakerPhone, dispatchTarget, allWorkers, allSites, lookupMaps) {
  try {
    const s = String(rawText || '').trim();
    if (!s || !s.includes('@') || /\S+@\S+\.\S+/.test(s)) return { handled: false };

    const mentionMatches = [...s.matchAll(/(?:^|\s)@([A-Za-z][A-Za-z0-9_-]{1,28})/g)].map(m => m[1]);
    if (mentionMatches.length === 0) return { handled: false };

    const botDigits = String(config.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');
    const recipients = new Map();
    let matchedSiteContext = null;

    for (const token of mentionMatches) {
      const lowerTok = token.toLowerCase();

      if (lowerTok.startsWith('team') && lowerTok.length > 4) {
        const siteHint = token.slice(4).replace(/[_-]+/g, ' ').trim();
        const hitSite = findMatchingSite(allSites, siteHint, null, lookupMaps);
        if (hitSite) {
          matchedSiteContext = hitSite;
          const assignedIds = Array.isArray(hitSite.fields?.['Assigned Workers']) ? hitSite.fields['Assigned Workers'] : [];
          const assignedCrew = String(hitSite.fields?.['Assigned Crew'] || '').trim().toLowerCase();

          for (const w of allWorkers) {
            if (!w?.fields || w.fields['Active'] === false) continue;
            const wPhone = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
            if (!wPhone || wPhone === botDigits || wPhone === speakerPhone) continue;

            const inIds = assignedIds.includes(w.id);
            const inCrew = assignedCrew && String(w.fields['Assigned Crew'] || '').trim().toLowerCase() === assignedCrew;
            const boundHere = whatsapp.getUserBoundSiteId && whatsapp.getUserBoundSiteId(wPhone) === hitSite.id;
            if (inIds || inCrew || boundHere) {
              recipients.set(wPhone, w.fields['Full Name'] || wPhone);
            }
          }
        }
        continue;
      }

      for (const w of allWorkers) {
        if (!w?.fields || w.fields['Active'] === false) continue;
        const fullName = String(w.fields['Full Name'] || '').trim();
        const firstName = fullName.split(/\s+/)[0]?.toLowerCase() || '';
        if (firstName === lowerTok || fullName.toLowerCase().replace(/\s+/g, '') === lowerTok) {
          const wPhone = whatsapp.normalizeE164Phone(w.fields['WhatsApp Number'] || w.fields['Phone'] || '');
          if (wPhone && wPhone !== botDigits && wPhone !== speakerPhone) {
            recipients.set(wPhone, fullName);
          }
        }
      }
    }

    if (recipients.size === 0) return { handled: false };

    const siteLine = matchedSiteContext ? ('\n🏟️ *Site:* ' + (getSiteDisplayName(matchedSiteContext))) : '';
    const relayBody =
      ('📣 *TITAN OS | DIRECT MENTION FROM ' + (callerIdentity.name.toUpperCase()) + '*' + (siteLine) + '\n') +
      '──────────────────────────────\n' +
      ('"' + (s.slice(0, 600)) + '"');

    const notifiedNames = [];
    for (const [phone, name] of recipients.entries()) {
      await whatsapp.sendWhatsAppMessage(config, phone, relayBody);
      notifiedNames.push(name);
    }

    await whatsapp.sendWhatsAppMessage(
      config,
      dispatchTarget,
      ('📣 Routed mention to *' + (notifiedNames.join(', ')) + '*' + (matchedSiteContext ? (' (' + (getSiteDisplayName(matchedSiteContext)) + ')') : '') + '.')
    );
    return { handled: true, notifiedNames };
  } catch (err) {
    console.warn('[Ambient Mention Router Warning]:', err.message);
    return { handled: false };
  }
}

const ISO_DATE_RX = new RegExp('^\\d{4}-\\d{2}-\\d{2}' + RX_END);
const sentProactiveMaintReminderKeys = new Set();

async function checkAndDispatchScheduledMaintenanceReminders(config, forcePreviewTarget = null) {
  try {
    const [openAssignments, allSites, allWorkers] = await Promise.all([
      getCachedOpenAssignments(true),
      getCachedSites(false),
      getCachedWorkers(false)
    ]);

    const siteById = new Map();
    allSites.forEach(s => siteById.set(s.id, s));

    const torontoTodayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const todayNoonMs = Date.parse('' + (torontoTodayStr) + 'T12:00:00Z');
    const dayMs = 24 * 60 * 60 * 1000;
    const dueBySiteAndDate = new Map();

    for (const row of openAssignments) {
      const f = row?.fields || {};
      const aType = String(f['Assignment Type'] || '').toLowerCase();
      const tCat = String(f['Task Category'] || '').toLowerCase();
      if (aType === 'sales' || tCat === 'sales' || tCat === 'logistics') continue;

      const notes = String(f['Notes'] || '');
      const isMaint = aType === 'maintenance' || tCat === 'maintenance' || notes.includes('[MAINTENANCE TICKET]');
      if (!isMaint) continue;

      const rawDate = String(f['Date'] || '').slice(0, 10);
      if (!ISO_DATE_RX.test(rawDate)) continue;

      const targetNoonMs = Date.parse('' + (rawDate) + 'T12:00:00Z');
      const daysOut = Math.round((targetNoonMs - todayNoonMs) / dayMs);

      let windowLabel = null;
      if (daysOut === 14) windowLabel = '14-DAY';
      else if (daysOut === 3) windowLabel = '3-DAY';
      else if (forcePreviewTarget && daysOut >= 0 && daysOut <= 21) windowLabel = ('' + (daysOut) + '-DAY');

      if (!windowLabel) continue;

      const sIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
      const siteKey = sIds.length > 0 ? sIds[0] : row.id;
      const siteRec = sIds.length > 0 ? siteById.get(sIds[0]) : null;
      const siteName = siteRec ? getSiteDisplayName(siteRec) : 'Scheduled Court';

      const dedupeKey = ('' + (siteKey) + ':' + (rawDate) + ':' + (windowLabel));
      const cleanScope = notes.replace(/\[MAINTENANCE TICKET\]\s*/i, '').trim().slice(0, 220);

      if (dueBySiteAndDate.has(dedupeKey)) {
        const existingItem = dueBySiteAndDate.get(dedupeKey);
        if (cleanScope && !existingItem.notes.includes(cleanScope)) {
          existingItem.notes = ('' + (existingItem.notes) + ' | ' + (cleanScope)).slice(0, 260);
        }
        continue;
      }

      dueBySiteAndDate.set(dedupeKey, {
        dedupeKey,
        windowLabel,
        daysOut,
        dateStr: rawDate,
        siteName,
        notes: cleanScope
      });
    }

    const dueItems = Array.from(dueBySiteAndDate.values());

    if (forcePreviewTarget && dueItems.length === 0) {
      await whatsapp.sendWhatsAppMessage(
        config,
        forcePreviewTarget,
        '🛠️ *TITAN OS | MAINTENANCE REMINDER RADAR*\nNo open maintenance tickets scheduled within the next 21 days.'
      );
      return 0;
    }

    const targets = forcePreviewTarget
      ? [forcePreviewTarget]
      : [
          config.meta.targetVerifiedPhone,
          ...resolveActivePhonesByRolePill(allWorkers, roles => roles.some(r => r.includes('supervisor')))
        ].filter(Boolean);
    const uniqueTargets = [...new Set(targets.map(t => String(t).replace(/\D/g, '')))];

    let sentCount = 0;
    for (const item of dueItems) {
      if (!forcePreviewTarget && sentProactiveMaintReminderKeys.has(item.dedupeKey)) continue;

      const bestPractice = item.daysOut >= 10
        ? 'Confirm crew availability, silica sand / brush heads / extractor consumables, and facility court block-off.'
        : 'Final readiness check: confirm tech dispatch, gear loaded, indoor/weather check, and two-sweep video protocol.';

      const scheduledLabel = ('' + (item.dateStr) + ' (' + (item.daysOut) + ' day' + (item.daysOut === 1 ? '' : 's') + ' out)');
      const card =
        ('🛠️ *TITAN OS | ' + (item.windowLabel) + ' MAINTENANCE REMINDER*\n') +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (item.siteName) + '\n') +
        ('📅 *Scheduled:* ' + (scheduledLabel) + '\n') +
        ('✅ *Best Practice:* ' + (bestPractice) + '\n') +
        (item.notes ? ('📝 *Scope:* ' + (item.notes) + '\n') : '') +
        '──────────────────────────────\n' +
        '_Reply naturally to reschedule, add prep notes, or ping crew with @Name._';

      for (const phone of uniqueTargets) {
        if (whatsapp && typeof whatsapp.sendMaintenanceReminderSmart === 'function') {
          await whatsapp.sendMaintenanceReminderSmart(config, phone, {
            courtName: item.siteName,
            scheduledLabel,
            scopeText: item.notes || bestPractice,
            fullFallbackCard: card
          });
        } else {
          await whatsapp.sendWhatsAppMessage(config, phone, card);
        }
      }
      if (!forcePreviewTarget) sentProactiveMaintReminderKeys.add(item.dedupeKey);
      sentCount++;
    }
    return sentCount;
  } catch (err) {
    console.warn('[Proactive Maintenance Reminder Warning]:', err.message);
    return 0;
  }
}

function startProactiveMaintenanceReminderCron() {
  setInterval(() => {
    const torontoHour = Number(
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', hour: 'numeric', hour12: false }).format(new Date())
    );
    if (torontoHour === 8) {
      checkAndDispatchScheduledMaintenanceReminders(CONFIG, null).catch(() => {});
    }
  }, 60 * 60 * 1000);
}

async function buildMonthlyRagHealthPulse(config) {
  try {
    const [sites, openAssignments, invItems] = await Promise.all([
      getCachedSites(true),
      getCachedOpenAssignments(true),
      inventory && typeof inventory.refreshInventoryCache === 'function'
        ? inventory.refreshInventoryCache(config, false)
        : Promise.resolve([])
    ]);

    const customerSites = sites.filter(s => !isExecutiveOrOperationalSite(s));
    const completedCourts = customerSites.filter(s => {
      const mode = String(s.fields?.['Workflow Mode'] || '').toUpperCase();
      const status = String(s.fields?.['Site Status'] || '').toUpperCase();
      return mode === 'MAINTENANCE' || status === 'OPEN_FOR_PLAY';
    });
    const activeInstalls = customerSites.filter(s => String(s.fields?.['Workflow Mode'] || '').toUpperCase() === 'INSTALLATION');
    const blockedCourts = activeInstalls.filter(s => Boolean(s.fields?.['Blocker Active']));

    const openEarlyDraws = openAssignments.filter(a => /\[(EARLY COURT PAYOUT|PARTIAL COURT DRAW)/i.test(String(a.fields?.['Notes'] || '')));
    const strandedReturnables = customerSites.filter(s => {
      const f = s.fields || {};
      const hasGear = (String(f['A-Frames On Site'] || '').toLowerCase() === 'yes' && !f['A-Frames Retrieved']) ||
                      String(f['Steel Crates On Site'] || '').toLowerCase() === 'yes';
      return hasGear && (String(f['Workflow Mode'] || '').toUpperCase() === 'MAINTENANCE' || String(f['Site Status'] || '').toUpperCase() === 'OPEN_FOR_PLAY');
    });

    const zeroCriticalSkus = (Array.isArray(invItems) ? invItems : []).filter(r => {
      const name = String(r.fields?.['Item Name'] || '').toLowerCase();
      const qty = Number(r.fields?.['Quantity on hand'] ?? 1);
      return qty <= 0 && /12mm glass|steel kit|mapei|silicone clear|mondo/i.test(name);
    });

    const payoutSignal = openEarlyDraws.length === 0
      ? '🟢 GREEN (Aligned)'
      : (openEarlyDraws.length <= 2 ? ('🟡 YELLOW (' + (openEarlyDraws.length) + ' partial/early draw open)') : ('🔴 RED (' + (openEarlyDraws.length) + ' unsettled early draws)'));

    const buildSignal = blockedCourts.length === 0
      ? ('🟢 GREEN (' + (activeInstalls.length) + ' active, 0 holds)')
      : (blockedCourts.length <= 2 ? ('🟡 YELLOW (' + (blockedCourts.length) + ' substrate/scope hold)') : ('🔴 RED (' + (blockedCourts.length) + ' courts on hold)'));

    const stockSignal = zeroCriticalSkus.length === 0
      ? '🟢 GREEN (Core BOM stocked)'
      : (zeroCriticalSkus.length <= 2 ? ('🟡 YELLOW (' + (zeroCriticalSkus.length) + ' core SKU at 0)') : ('🔴 RED (' + (zeroCriticalSkus.length) + ' core SKUs depleted)'));

    const returnSignal = strandedReturnables.length === 0
      ? '🟢 GREEN (0 stranded A-frames/crates)'
      : (strandedReturnables.length <= 3 ? ('🟡 YELLOW (' + (strandedReturnables.length) + ' finished site awaiting pickup)') : ('🔴 RED (' + (strandedReturnables.length) + ' sites awaiting pickup)'));

    const exceptionBullets = [];
    if (openEarlyDraws.length > 0) {
      exceptionBullets.push('• *Payout Alignment:* ' + (openEarlyDraws.length) + ' open partial/early draw ticket(s) pending final court completion reconciliation.');
    }
    if (blockedCourts.length > 0) {
      exceptionBullets.push('• *Active Holds:* ' + (blockedCourts.map(s => getSiteDisplayName(s)).slice(0, 4).join(', ')));
    }
    if (zeroCriticalSkus.length > 0) {
      exceptionBullets.push('• *BOM Reorder Watch:* ' + (zeroCriticalSkus.map(r => r.fields?.['Item Name']).slice(0, 4).join(', ')));
    }
    if (strandedReturnables.length > 0) {
      exceptionBullets.push('• *Returnables Pickup:* ' + (strandedReturnables.map(s => getSiteDisplayName(s)).slice(0, 4).join(', ')));
    }

    const monthLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Toronto' });
    const exceptionSection = exceptionBullets.length > 0
      ? ('\n🔎 *YELLOW / RED EXCEPTION SIGNALS:*\n' + (exceptionBullets.join('\n')) + '\n')
      : '\n✨ *All operational & payout lanes nominal — zero exceptions flagged.*\n';

    return (
      ('🧭 *TITAN OS | MONTHLY HEALTH PULSE (' + (monthLabel.toUpperCase()) + ')*\n') +
      '──────────────────────────────\n' +
      ('⚖️ *Install-to-Payout Alignment:* ' + (payoutSignal) + '\n') +
      ('🏗️ *Build Velocity (' + (completedCourts.length) + ' Live / ' + (activeInstalls.length) + ' Building):* ' + (buildSignal) + '\n') +
      ('📦 *Core BOM & Fabrication Posture:* ' + (stockSignal) + '\n') +
      ('🚚 *Asset & Returnables Stewardship:* ' + (returnSignal) + '\n') +
      '──────────────────────────────' +
      ('' + (exceptionSection))
    ).slice(0, 4000);
  } catch (err) {
    return ('⚠️ Could not compile Monthly Health Pulse: ' + (err.message));
  }
}

async function handleMaintenanceTicketCreation(config, triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM) {
  try {
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const resolvedSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, activeBoundSite, lookupMaps)
      : activeBoundSite;

    const targetSiteName = resolvedSite
      ? getSiteDisplayName(resolvedSite)
      : (explicitSiteHint || 'Unbound Site');

    const todayIso = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const rawDate = String(triage?.scheduled_date || '').trim();
    const isValidIsoDate = ISO_DATE_RX.test(rawDate);
    const scheduledDate = isValidIsoDate ? rawDate : todayIso;

    const isOnSiteToday = Boolean(
      resolvedSite &&
      activeBoundSite &&
      resolvedSite.id === activeBoundSite.id &&
      scheduledDate === todayIso
    );

    const issueSummary = triage?.structured_payload?.item || triage?.transcript_en || rawText || 'Scheduled Maintenance';

    if (resolvedSite?.id) {
      const openAssignments = await getCachedOpenAssignments(true);
      const existingTicket = openAssignments.find(a => {
        const f = a.fields || {};
        const linkedSites = f['Sites'] || f['Site'] || [];
        const matchesSite = Array.isArray(linkedSites) && linkedSites.includes(resolvedSite.id);
        const aType = String(f['Assignment Type'] || '').toLowerCase();
        const tCat = String(f['Task Category'] || '').toLowerCase();
        const isMaint = (aType === 'service' || aType === 'maintenance') && tCat !== 'logistics';
        return matchesSite && isMaint;
      });

      if (existingTicket) {
        const prevNotes = String(existingTicket.fields?.['Notes'] || '');
        const existingDate = String(existingTicket.fields?.['Date'] || '').slice(0, 10);
        const isReschedule = Boolean(isValidIsoDate && scheduledDate !== existingDate);
        const effectiveScheduledDate = isReschedule ? scheduledDate : (existingDate || scheduledDate);

        const rescheduleTag = isReschedule
          ? (' [RESCHEDULED: ' + (existingDate || 'Unset') + ' -> ' + (scheduledDate) + ']')
          : '';
        const appendLine = ('[' + (nowIso) + '] ' + (callerIdentity.name) + ' (' + (isOnSiteToday ? 'ON-SITE UPDATE' : (isReschedule ? 'RESCHEDULE' : 'NOTE')) + ')' + (rescheduleTag) + ': ' + (issueSummary));

        const patchPayload = {
          'Notes': prevNotes ? ('' + (prevNotes) + '\n' + (appendLine)) : appendLine
        };

        if (isReschedule) {
          patchPayload['Date'] = scheduledDate;
        }

        if (isOnSiteToday) {
          patchPayload['Status'] = 'In Progress';
          if (worker?.id) patchPayload['Worker'] = [worker.id];
          if (!existingTicket.fields?.['Start Time']) patchPayload['Start Time'] = nowIso;
        }

        const updated = await airtableWriteWithAutoDrop('Daily Assignments', patchPayload, existingTicket.id);
        if (!updated.success) {
          return await dM(dispatchTarget, '⚠️ Failed to update existing maintenance ticket on Airtable.');
        }

        await getCachedOpenAssignments(true);
        const statusLabel = isOnSiteToday ? ('In Progress (' + (callerIdentity.name) + ' on-site)') : (existingTicket.fields?.['Status'] || 'Open');
        const dateLine = isReschedule
          ? ('📅 *Rescheduled:* ' + (effectiveScheduledDate) + ' _(was ' + (existingDate || 'Unset') + ')_')
          : ('📅 *Scheduled:* ' + (effectiveScheduledDate));

        return await dM(
          dispatchTarget,
          '🛠️ *TITAN OS | MAINTENANCE TICKET UPDATED*\n' +
          '──────────────────────────────\n' +
          ('🏟️ *Site:* ' + (targetSiteName) + '\n') +
          ('' + (dateLine) + '\n') +
          ('🔧 *Added Scope:* ' + (issueSummary) + '\n') +
          ('📋 *Status:* ' + (statusLabel) + '\n') +
          '──────────────────────────────\n' +
          ('✅ Appended to existing ticket (no duplicate created).' + (isOnSiteToday ? ' Send your clean court photo/video when finished to close & notify subscribers.' : ''))
        );
      }
    }

    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Maintenance',
      'Date': scheduledDate,
      'Status': isOnSiteToday ? 'In Progress' : 'Open',
      'Priority': 'Normal',
      'Notes': ('[MAINTENANCE TICKET] Logged by ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') for ' + (targetSiteName) + ' (Scheduled: ' + (scheduledDate) + '): ' + (issueSummary))
    };

    if (resolvedSite?.id) {
      ticketPayload['Sites'] = [resolvedSite.id];
    }
    if (isOnSiteToday) {
      if (worker?.id) ticketPayload['Worker'] = [worker.id];
      ticketPayload['Start Time'] = nowIso;
    }

    const assignment = await airtableWriteWithAutoDrop('Daily Assignments', ticketPayload);
    if (!assignment.success || !assignment.record?.id) {
      return await dM(dispatchTarget, '⚠️ Failed to log maintenance ticket to Airtable.');
    }

    await getCachedOpenAssignments(true);

    let broadcastLine = '';
    if (!isOnSiteToday) {
      const bRes = await broadcastAssignableTicket(config, {
        existingAssignmentId: assignment.record.id,
        assignmentType: 'Service',
        taskCategory: 'Maintenance',
        scheduledDate,
        priority: 'Normal',
        site: resolvedSite,
        title: issueSummary,
        summary: ('Scheduled for ' + (scheduledDate) + ' by ' + (callerIdentity.name) + '.'),
        requesterLabel: callerIdentity.name,
        excludePhone: speakerPhone
      });
      if (bRes.notifiedNames.length > 0) {
        broadcastLine = ('\n📣 *Supervisors Notified to Claim:* ' + (bRes.notifiedNames.join(', ')));
      }
    }

    const siteWarning = !resolvedSite && explicitSiteHint
      ? ('\n⚠️ _Note: "' + (explicitSiteHint) + '" was not auto-linked to a Sites record — verify site link in Airtable._')
      : '';

    const statusLine = isOnSiteToday
      ? ('In Progress (' + (callerIdentity.name) + ' — Auto-Started On-Site)')
      : 'Open (Claimable by Supervisors)';
    const footerLine = isOnSiteToday
      ? '✅ Shift started on *Daily Assignments*. Send a clean court photo/video when done to close & notify subscribers.'
      : ('✅ Added to *Daily Assignments* — zero manual Airtable assignment needed.' + (broadcastLine));

    const confirmCard =
      '🛠️ *TITAN OS | MAINTENANCE TICKET LOGGED*\n' +
      '──────────────────────────────\n' +
      ('🏟️ *Site:* ' + (targetSiteName) + '\n') +
      ('📅 *Scheduled:* ' + (scheduledDate) + '\n') +
      ('🔧 *Scope:* ' + (issueSummary) + '\n') +
      ('📋 *Status:* ' + (statusLine) + '\n') +
      '──────────────────────────────\n' +
      ('' + (footerLine) + (siteWarning));

    return await dM(dispatchTarget, confirmCard);
  } catch (err) {
    console.error('[Maintenance Ticket Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Error creating maintenance ticket: ' + (err.message)));
  }
}

async function handleReturnablesPickupFlow(triage, rawText, allSites, activeBoundSite, lookupMaps, callerIdentity, dispatchTarget, dM) {
  try {
    const explicitSiteHint = triage?.referenced_site_name && !/^(none|null|n\/a|unknown)$/i.test(String(triage.referenced_site_name).trim())
      ? String(triage.referenced_site_name).trim()
      : null;

    const targetSite = explicitSiteHint
      ? findMatchingSite(allSites, explicitSiteHint, activeBoundSite, lookupMaps)
      : activeBoundSite;

    if (!targetSite) {
      return await dM(
        dispatchTarget,
        '📍 *SITE REQUIRED FOR PICKUP*\nDrop a WhatsApp Location Pin at the court or specify the court name (e.g., *"Picked up A-frame and crates from Courtside 1"*).'
      );
    }

    const siteName = getSiteDisplayName(targetSite);
    let ok = false;

    if (whatsapp && typeof whatsapp.executeReturnablesPickup === 'function') {
      ok = await whatsapp.executeReturnablesPickup(CONFIG, targetSite, callerIdentity.name, rawText, airtableWriteWithAutoDrop);
    } else {
      const lower = String(rawText || '').toLowerCase();
      const onlyAFrame = /a[-\s]?frame/i.test(lower) && !/crate/i.test(lower);
      const onlyCrates = /crate/i.test(lower) && !/a[-\s]?frame/i.test(lower);
      const patch = {
        'Last Note': ('[RETURNABLES PICKUP] ' + (callerIdentity.name) + ' retrieved ' + (onlyAFrame ? 'A-Frame' : (onlyCrates ? 'Steel Crates' : 'A-Frame & Steel Crates')) + ' on ' + (new Date().toLocaleDateString('en-CA')) + '.')
      };
      if (!onlyCrates) {
        patch['A-Frames On Site'] = 'No';
        patch['A-Frames Retrieved'] = true;
      }
      if (!onlyAFrame) {
        patch['Steel Crates On Site'] = 'No';
      }
      const res = await airtableWriteWithAutoDrop('Sites', patch, targetSite.id);
      ok = Boolean(res?.success);
    }

    await getCachedSites(true);

    if (ok) {
      return await dM(
        dispatchTarget,
        '🏗️ *TITAN OS | RETURNABLES CLEARED*\n' +
        '──────────────────────────────\n' +
        ('🏟️ *Court:* ' + (siteName) + '\n') +
        ('👤 *Operative:* ' + (callerIdentity.name) + '\n') +
        '📦 *Status:* Cleared from site (Returned to Factory)\n' +
        '──────────────────────────────\n' +
        '✅ Master court ledger & map pins updated.'
      );
    }
    return await dM(dispatchTarget, ('⚠️ Could not update returnables status on *' + (siteName) + '*.'));
  } catch (err) {
    console.error('[Returnables Pickup Flow Error]:', err.message);
    return await dM(dispatchTarget, ('⚠️ Returnables update error: ' + (err.message)));
  }
}

async function dispatchExecutiveClientReply(session, rawText, audioBuffer, mimeType, speakerPhone, dispatchTarget) {
  try {
    let finalReplyText = String(rawText || '').trim();

    if (audioBuffer) {
      await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⏳ Polishing voice reply for ' + (session.clientName) + '...'));
      const prompt = ('Transcribe this voice message from Bounce Padel leadership into a warm, clear, natural WhatsApp reply to client (' + (session.clientName) + ') regarding ' + (session.siteName) + '. Remove filler words, keep it conversational and concise. Output ONLY the message text.');
      const res = await callGeminiResilient(CONFIG, {
        contents: [{
          role: 'user',
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: audioBuffer.toString('base64') } }
          ]
        }],
        generationConfig: { temperature: 0.2 }
      }, true);

      if (res && res.ok) {
        const data = await res.json();
        finalReplyText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      }
    }

    if (!finalReplyText) {
      return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Could not capture your reply text. Please try again or type *cancel*.');
    }

    const sent = await whatsapp.sendWhatsAppMessage(CONFIG, session.targetPhone, finalReplyText);
    clientReplySessions.delete(speakerPhone);

    if (sent) {
      return await whatsapp.sendWhatsAppMessage(
        CONFIG,
        dispatchTarget,
        ('✅ *Reply Sent to ' + (session.clientName) + '* (' + (session.siteName) + '):\n──────────────────────────────\n' + (finalReplyText))
      );
    }
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to deliver reply to +' + (session.targetPhone) + '.'));
  } catch (err) {
    console.error('[Executive Client Reply Error]:', err.message);
    clientReplySessions.delete(speakerPhone);
    return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Error sending client reply: ' + (err.message)));
  }
}

// ====================================================================
// 4B-PRE. PEER-LOCKED LOGISTICS SWARM & PHASE 1 SUPPLIER PIPELINE (JFAB)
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

    const requestedItem = triage?.structured_payload?.item || triage?.transcript_en || rawText || 'Logistics Items';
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

    const gpsNoteSuffix = (!resolvedSite && rawPin) ? ('\nGPS: ' + (rawPin.lat) + ', ' + (rawPin.lon)) : '';
    const ticketPayload = {
      'Assignment Type': 'Service',
      'Task Category': 'Logistics',
      'Date': new Date().toISOString().split('T')[0],
      'Status': 'Open',
      'Priority': 'High',
      'Notes': ('[FIELD REQUEST] ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') at ' + (targetSiteName) + ': ' + (requestedItem) + (gpsNoteSuffix))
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
      'fabrication',
      'inoc',
      'central warehouse',
      'warehouse',
      'inventory'
    ];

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

    const broadcastMsg = ('🚚 *FIELD & SHOP DISPATCH*\n━━━━━━━━━━━━━━━━━━━━\n📍 *Site:* ' + (targetSiteName) + '\n🗺️ *Routing:* ' + (mapLink) + '\n\n🗣️ *Requested By:* ' + (callerIdentity.name) + '\n📦 *Items:* "' + (requestedItem) + '"\n━━━━━━━━━━━━━━━━━━━━\nTap below to claim this ticket:');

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
    await dM(dispatchTarget, ('✅ *TITAN OS | FIELD & SHOP DISPATCH*\nTicket logged for *' + (targetSiteName) + '*.\n📣 *Swarm Notified:* ' + (recipientNames.join(', ') || 'Fleet') + (pinReminder)));

    for (const runnerPhone of uniqueTargets) {
      await whatsapp.sendWhatsAppButtons(CONFIG, runnerPhone, broadcastMsg, buttons).catch(err => {
        console.warn('[Logistics Swarm Send Warning] ' + (runnerPhone) + ':', err.message);
      });
    }
  } catch (err) {
    console.error('[Logistics Swarm Broadcast Error]:', err.message);
    await dM(dispatchTarget, ('⚠️ Error broadcasting logistics dispatch: ' + (err.message)));
  }
}

function resolveSupplierAndLogisticsContacts(allWorkers = [], allContacts = []) {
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
      jfabPhone = whatsapp.normalizeE164Phone(
        jfabContact.fields?.['WhatsApp Number'] || jfabContact.fields?.['Phone'] || jfabContact.fields?.['Mobile'] || ''
      );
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
    const isRobOrRanjeet = /\b(rob|ranjeet|ranjit)\b/i.test(fullName);
    const isLogOrExec = /\b(logistics|executive)\b/i.test(rolesStr);
    if (!isRobOrRanjeet && !isLogOrExec) continue;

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
    const { jfabPhone, jfabName, pickupStakeholders } = resolveSupplierAndLogisticsContacts(allWorkers, allContacts);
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
        const sentJfab = await whatsapp.sendOpsAlertTemplate(CONFIG, jfabPhone, jfabTitle, jfabDetails, mediaUrls[0] || null);
        supplierPingStatus = sentJfab.ok
          ? ('✅ *Notified Supplier:* ' + (jfabName) + ' (+' + (jfabPhone) + ')')
          : ('⚠️ *Supplier Ping Pending:* ' + (jfabName) + ' (' + (sentJfab.reason || 'check template') + ')');
      }

      for (const [stakePhone] of pickupStakeholders.entries()) {
        if (stakePhone === speakerPhone || stakePhone === dispatchTarget) continue;
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          stakePhone,
          '🚛 *SUPPLY CHAIN | STEEL EN ROUTE TO JFAB*\n' +
          '──────────────────────────────\n' +
          ('📦 *Kit / Court:* ' + (kitLabel) + '\n') +
          ('🎨 *Paint Color:* ' + (paintColor) + '\n') +
          ('👤 *Driver:* ' + (callerIdentity.name) + '\n') +
          ('📝 *Note:* ' + (notesDetail) + (mediaUrls[0] ? ('\n📸 *Load:* ' + (mediaUrls[0])) : ''))
        ).catch(() => {});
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

    const missingItems = Array.isArray(crateAudit?.missing_or_pending_items)
      ? crateAudit.missing_or_pending_items.filter(Boolean)
      : (triage?.structured_payload?.missing_caveats && !/^none$/i.test(String(triage.structured_payload.missing_caveats))
          ? [String(triage.structured_payload.missing_caveats)]
          : []);

    const visibleGroups = Array.isArray(crateAudit?.visible_assemblies) && crateAudit.visible_assemblies.length > 0
      ? crateAudit.visible_assemblies.join(', ')
      : 'Painted Steel Crate';

    const spokenNote = crateAudit?.spoken_transcript || triage?.transcript_en || rawText || 'Crate staged at JFab.';
    const isCompleteForPickup = missingItems.length === 0 && (crateAudit ? crateAudit.ready_for_site_pickup !== false : true);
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
      await whatsapp.sendWhatsAppMessage(CONFIG, stakePhone, readyCard).catch(() => {});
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
    const { jfabPhone } = resolveSupplierAndLogisticsContacts(allWorkers, allContacts);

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
// 4B. MAIN META GRAPH API WEBHOOK CONTROLLER (SINGLE-THREADED ATOMIC)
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
      const { jfabPhone, jfabName } = resolveSupplierAndLogisticsContacts(allWorkers, allContacts);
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

    if (!site && allSites.length > 0) {
      site = allSites.find(s => {
        const gid = String(s.fields['WhatsApp Group ID'] || s.fields['Client Whatsapp Group ID'] || s.fields['Client WhatsApp Group ID'] || '').trim();
        return gid && (gid === dispatchTarget || dispatchTarget.includes(gid));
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

    const interactiveButtonId = message.interactive?.button_reply?.id || '';
    if (interactiveButtonId) {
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
        return;
      }

      if (interactiveButtonId.startsWith('RCPT_ACCEPT_') || interactiveButtonId.startsWith('RCPT_COMPANY_')) {
        if (!hasPayrollAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Receipt reimbursement triage requires the *Payroll* role pill.');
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
        return;
      }

      if (interactiveButtonId.startsWith('QBO_POST_BILLS_') || interactiveButtonId.startsWith('QBO_SKIP_BILLS_')) {
        if (!hasPayrollAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Access Denied. Approving crew payouts and Supplier Bills requires the *Payroll* role pill.');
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
        return;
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
        return;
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
        return;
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
          return;
        }
        if (interactiveButtonId === 'SEND_DRAFTED_RALL' && Array.isArray(session.ccList) && session.ccList.length > 0) {
          session.activeCcList = [...session.ccList];
        }
        await dispatchSessionEmail(CONFIG, session, quickTargetEmail, speakerPhone, dispatchTarget, allContacts);
        return;
      }

      if (interactiveButtonId.startsWith('CLAIM_LOG_') || interactiveButtonId.startsWith('DONE_LOG_')) {
        const ticketId = interactiveButtonId.split('_').pop();
        const btnTitle = message.interactive?.button_reply?.title || 'Updated Status';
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
            return;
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

            const reqMatch = existingNotes.match(/\[FIELD REQUEST\]\s*[^(]+\((\d{10,15})\)\s*at\s*([^:]+):\s*([^\n]+)/i);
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
          console.warn('[Swarm Logistics Claim Error]', e.message);
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Failed to update dispatch ticket status on the ledger.');
        }
        return;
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
        return;
      }

      if (interactiveButtonId.startsWith('BIND_SITE_')) {
        pendingCourtSelections.delete(speakerPhone);
        const selectedSiteId = interactiveButtonId.replace('BIND_SITE_', '');
        const selectedSite = allSites.find(s => s.id === selectedSiteId);
        if (selectedSite) {
          await completeSiteBindingFlow(selectedSite, worker, callerIdentity, dispatchTarget, speakerPhone);
        }
        return;
      }

      if (interactiveButtonId.startsWith('QBO_EMAIL_EST_')) {
        if (!hasFinanceAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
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
        return;
      }

      if (interactiveButtonId.startsWith('QBO_EMAIL_INV_')) {
        if (!hasFinanceAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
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
        return;
      }

      if (interactiveButtonId.startsWith('QBO_CONVERT_')) {
        if (!hasFinanceAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
        }
        const parts = interactiveButtonId.split('_');
        const estimateId = parts[2];
        const percentage = parseFloat(parts[3]) || 100;
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⏳ Converting estimate into active ' + (percentage) + '% invoice...'));

        try {
          const estData = await finance.qboApiRequest(CONFIG, ('/estimate/' + (estimateId)));
          const estimate = estData?.Estimate;
          if (!estimate) {
            return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Could not locate estimate #' + (estimateId) + '.'));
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

          const invPayload = {
            CustomerRef: { value: String(estimate.CustomerRef.value), name: estimate.CustomerRef.name },
            GlobalTaxCalculation: 'TaxExcluded',
            Line: invLines,
            LinkedTxn: [{ TxnId: estimate.Id, TxnType: 'Estimate' }]
          };
          if (estimate.BillEmail) invPayload.BillEmail = estimate.BillEmail;
          if (estimate.BillAddr) invPayload.BillAddr = estimate.BillAddr;

          const invRes = await finance.qboApiRequest(CONFIG, '/invoice', 'POST', invPayload);
          const inv = invRes?.Invoice;
          if (inv && metrics && metrics.incrementMetric) metrics.incrementMetric('invoices_generated');

          const invoiceNum = inv?.DocNumber || inv?.Id || 'Issued';
          const invTotal = inv?.TotalAmt ? parseFloat(inv.TotalAmt).toFixed(2) : '0.00';

          const successCard = '🧾 *TITAN OS | PROGRESS DRAW INVOICE ISSUED*\n' +
                              '──────────────────────────────\n' +
                              ('*Invoice:* #' + (invoiceNum) + '\n') +
                              ('*Client:* ' + (estimate.CustomerRef.name) + '\n') +
                              ('*Estimate Ref:* #' + (estimate.DocNumber || estimate.Id) + '\n') +
                              ('*Draw Split:* ' + (percentage) + '%\n') +
                              ('*Total (Inc. Tax):* \x24' + (invTotal) + ' CAD\n') +
                              '──────────────────────────────\n' +
                              '✅ Invoice sealed in QuickBooks Online.';

          const buttons = [{ id: ('QBO_EMAIL_INV_' + (inv?.Id)), title: 'Email Invoice' }];
          await whatsapp.sendWhatsAppButtons(CONFIG, dispatchTarget, successCard, buttons);
        } catch (convErr) {
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, 'Headquarters is finalizing the ledger sync for this invoice.');
        }
        return;
      }

      if (interactiveButtonId.startsWith('QBO_APPROVE_CO_')) {
        if (!hasFinanceAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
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
        return;
      }
    }

    if (message.type === 'location') {
      console.log('[Location Triage] Received pin from ' + (speakerPhone) + ' in thread ' + (dispatchTarget) + '. Triggering reaction...');

      try {
        await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, '📍');
      } catch (e) {
        console.error('[Meta API] Reaction Error:', e.message);
      }

      const userLat = message.location?.latitude;
      const userLon = message.location?.longitude;

      if (userLat && userLon) {
        whatsapp.lastDroppedCoordinates.set(speakerPhone, { lat: userLat, lon: userLon, timestamp: Date.now() });

        let currentSites = [];
        try {
          currentSites = await getCachedSites(true);
        } catch (cacheError) {
          console.error('[Cache Error] Failed to retrieve sites:', cacheError.message);
        }

        const nearby = [];

        for (const s of currentSites) {
          if (isExecutiveOrOperationalSite(s)) continue;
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
          } else {
            console.log('[Location Triage] ' + (nearby.length) + ' sites found within 800m (>3 Meta button cap). Dispatching numbered prompt.');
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
            'Reply with the site name:\n' +
            '*CREATE SITE: [Site Name]*\n' +
            '_(e.g., CREATE SITE: Fairgrounds Yorkdale Court 1)_';

          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, promptMsg);
        }
      }
      return;
    }

    if (message.type === 'video' || message.type === 'image' || message.type === 'document') {
      const mediaObj = message[message.type];
      const mediaId = mediaObj.id;
      const mimeType = mediaObj.mime_type || (message.type === 'video' ? 'video/mp4' : 'image/jpeg');

      if (metrics && metrics.incrementMetric) metrics.incrementMetric('photos_processed');

      await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, message.type === 'video' ? '🎥' : '🧾');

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
        caption: mediaObj.caption || ''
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
                generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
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

          const liveBoundId = whatsapp.getUserBoundSiteId
            ? (whatsapp.getUserBoundSiteId(dispatchTarget) || whatsapp.getUserBoundSiteId(speakerPhone))
            : null;
          if (!currentBatch.site && liveBoundId) {
            const freshSites = await getCachedSites();
            currentBatch.site = freshSites.find(s => s.id === liveBoundId) || null;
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
          }

          await runForensicMediaBatch(currentBatch);
        } catch (batchErr) {
          console.error('[Batch Engine Failure]:', batchErr);
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Error processing media submission: ' + (batchErr.message)));
        }
      }, 3500);
     return;
    }
    // ------------------------------------------------------------------
    // ROUTE D: SPOKEN VOICE MEMOS (AUDIO / VOICE)
    // ------------------------------------------------------------------
    if (message.type === 'audio' || message.type === 'voice') {
      const mediaObj = message[message.type];
      const mediaId = mediaObj?.id;
      const mimeType = mediaObj?.mime_type || 'audio/ogg';

      if (metrics && metrics.incrementMetric) metrics.incrementMetric('voice_commands');
      await whatsapp.sendWhatsAppReaction(CONFIG, dispatchTarget, messageId, '🎙️');

      let audioBuffer = null;
      if (CONFIG.meta.accessToken && mediaId) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);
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
            if (mediaBufferRes.ok) audioBuffer = Buffer.from(await mediaBufferRes.arrayBuffer());
          }
        } catch (audioDlErr) {
          console.warn('[Audio Ingress] Download failed/timed out for ' + (mediaId) + ':', audioDlErr.message);
          await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Could not download that voice note from WhatsApp (' + (audioDlErr.message) + '). Please resend it.'));
          return;
        } finally {
          clearTimeout(timeoutId);
        }
      }

      if (!audioBuffer) {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Could not retrieve that voice note from WhatsApp. Please resend it.');
        return;
      }

      if (clientReplySessions.has(speakerPhone)) {
        const cSession = clientReplySessions.get(speakerPhone);
        if (cSession.active && Date.now() - cSession.timestamp <= CLIENT_REPLY_TTL_MS) {
          return await dispatchExecutiveClientReply(cSession, null, audioBuffer, mimeType, speakerPhone, dispatchTarget);
        }
      }

      if (draftingSessions.has(speakerPhone) && draftingSessions.get(speakerPhone).active) {
        const activeDraftSession = draftingSessions.get(speakerPhone);
        await executeDraftingMode(CONFIG, null, audioBuffer, mimeType, activeDraftSession, speakerPhone, dispatchTarget, allContacts);
        return;
      }

      const registeredSiteNames = allSites.filter(s => !isExecutiveOrOperationalSite(s)).map(s => getSiteDisplayName(s)).filter(Boolean);
      const boundSiteId = await recoverPersistedSiteForWorker(allSites, worker, callerIdentity, speakerPhone, dispatchTarget);
      const activeBoundSite = boundSiteId ? allSites.find(s => s.id === boundSiteId) : site;

      console.log('[Audio Ingress] Parsing spoken voice memo via Flash-First Triage from ' + (callerIdentity.name) + ' (' + (speakerPhone) + ') in ' + (dispatchTarget) + '...');

      let spokenTriage = null;
      try {
        spokenTriage = await whatsapp.triageSpokenOrTextNLP(
          CONFIG,
          '',
          registeredSiteNames,
          true,
          [{ buffer: audioBuffer, mimeType }],
          speakerPhone,
          activeBoundSite
        );
      } catch (triageErr) {
        console.error('[Audio Triage Error]:', triageErr.message);
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('⚠️ Could not transcribe that voice note cleanly (' + (triageErr.message) + '). Please try speaking a bit closer to the mic or send a quick text.')
        );
        return;
      }

      console.log('[Audio Ingress] Spoken Intent: ' + (spokenTriage?.intent || 'UNKNOWN') + ' | Site: ' + (spokenTriage?.referenced_site_name || 'None') + ' | Hours: ' + (spokenTriage?.reported_hours ?? 'None') + ' | Date: ' + (spokenTriage?.scheduled_date || 'None'));

      if (spokenTriage) {
        const dM = (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m);
        const dB = (t, m, b) => whatsapp.sendWhatsAppButtons(CONFIG, t, m, b);
        const transcript = spokenTriage.transcript_en || '';
        const transcriptLower = transcript.toLowerCase();

        if (/^(?:fix\s+avalon|restore\s+avalon\s*1)$/i.test(transcript.trim()) && canAssignSubscribers) {
          return await healOverwrittenSiteName('/fix-avalon', allSites, dispatchTarget);
        }

        if (transcript && (pendingContactCardBatches.has(speakerPhone) || /\b(subscriber|subscribers|subscribe|assign|add)\b/i.test(transcriptLower))) {
          const contactOutcome = await trySiteNoteBackedSubscriberFlow({
            instructionText: transcript,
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

        if (pendingCourtSelections.has(speakerPhone)) {
          const pendingSel = pendingCourtSelections.get(speakerPhone);
          if (Date.now() - pendingSel.timestamp <= MULTI_COURT_SELECT_TTL_MS && whatsapp.resolveCourtSelection) {
            const chosenSite = whatsapp.resolveCourtSelection(transcript, pendingSel.candidates);
            if (chosenSite) {
              console.log('[Voice Multi-Court Bind] Matched spoken "' + (transcript) + '" -> ' + (getSiteDisplayName(chosenSite)));
              pendingCourtSelections.delete(speakerPhone);
              await completeSiteBindingFlow(chosenSite, worker, callerIdentity, dispatchTarget, speakerPhone);
              return;
            }
          } else {
            pendingCourtSelections.delete(speakerPhone);
          }
        }

        if (/^(?:check\s*(?:me\s*)?in(?:to|\s+to)|bind\s+(?:me\s+)?to|switch\s+(?:me\s+)?to)\s+\S+/i.test(transcript.trim())) {
          return await handleRemoteSiteCheckIn(transcript, allSites, lookupMaps, worker, callerIdentity, dispatchTarget, speakerPhone, canRemoteBind);
        }

        if (draftingSessions.has(speakerPhone)) {
          const lockedSession = draftingSessions.get(speakerPhone);
          if (lockedSession.lockedUntil && Date.now() < lockedSession.lockedUntil && (lockedSession.draftedBody || lockedSession.suggestedDraft)) {
            if (/\b(send|dispatch|forward|reply\s+all)\b.*\b(email|it|reply|draft|suggested|all)\b|\bplease send\b/i.test(transcriptLower)) {
              applyConversationalCcDirectives(transcript, lockedSession, allContacts);
              const toMatch = transcript.match(/\bto\s+([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
              const overrideTo = (toMatch && toMatch[1]) ? toMatch[1].toLowerCase() : null;
              if (!overrideTo && !lockedSession.targetEmail) {
                return await dM(dispatchTarget, '📧 I have your draft ready, but no primary recipient is attached yet. Reply with *"Send to name@domain.com"* to dispatch it.');
              }
              return await dispatchSessionEmail(CONFIG, lockedSession, overrideTo, speakerPhone, dispatchTarget, allContacts);
            }
          }
        }

        if (/\b(field\s+report|fab(?:rication)?\s+report|backlog\s+report|executive\s+report|v1\s+report|inoc\s+(?:report|brief|status)|bookkeep(?:ing)?\s+(?:digest|summary|report)|month[-\s]*end\s+inventory)\b/i.test(transcriptLower)) {
          return await handleRoleScopedReportRequest(CONFIG, transcript, callerIdentity, isMasterAdmin, dispatchTarget);
        }

        if (
          inventory?.handleSpokenSupplyRequest &&
          /\b(need\s+more|low\s+on|out\s+of|running\s+low|we\s+need)\b/i.test(transcriptLower) &&
          /\b(grinding\s+discs?|discs?|metal\s+tabs?|tabs?|cutting\s+blades?|blades?|drills?|welding\s+wire|shielding\s+gas|gas|gloves?|consumables?)\b/i.test(transcriptLower)
        ) {
          callerIdentity.activeSite = activeBoundSite;
          return await inventory.handleSpokenSupplyRequest(CONFIG, transcript, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
        }

        const spokenEarlyPayoutReq = extractEarlyCourtPayoutRequest(transcript);
        if (spokenEarlyPayoutReq && !hasFinanceAccess) {
          return await handleEarlyCourtPayoutRequest(
            CONFIG,
            worker,
            callerIdentity,
            spokenEarlyPayoutReq,
            allSites,
            lookupMaps,
            dispatchTarget,
            dM,
            dB
          );
        }

        const extractedSpokenHours = spokenTriage.reported_hours ?? spokenTriage.structured_payload?.reported_hours ?? extractDeterministicWeeklyHours(transcript);
        if (spokenTriage.intent === 'WEEKLY_HOURS_LOG' || (extractedSpokenHours !== null && spokenTriage.intent === 'UNKNOWN')) {
          return await handleWeeklyHoursSubmission(CONFIG, worker, callerIdentity, extractedSpokenHours, transcript, dispatchTarget, dM, dB);
        }

        if (spokenTriage.intent === 'RETURNABLES_QUERY' || spokenTriage.structured_payload?.returnables_lookup === true) {
          const freshSites = await getCachedSites(true);
          return await dM(dispatchTarget, whatsapp.buildReturnablesTrackerCard(freshSites));
        }

        if (
          spokenTriage.intent === 'RETURNABLES_PICKUP' ||
          (
            /\b(pick(?:ed|ing)?\s+up|retriev(?:ed|ing)|grab(?:bed|bing)?|taking\s+back|clearing)\b/i.test(transcriptLower) &&
            /\b(a[-\s]?frames?|crates?)\b/i.test(transcriptLower)
          )
        ) {
          return await handleReturnablesPickupFlow(spokenTriage, transcript, allSites, activeBoundSite, lookupMaps, callerIdentity, dispatchTarget, dM);
        }

        if (detectFieldSubstrateOrBlockerReport(transcript)) {
          return await handleFieldBlockerOrProgressReport(
            CONFIG,
            spokenTriage,
            transcript,
            allSites,
            activeBoundSite,
            lookupMaps,
            callerIdentity,
            worker,
            speakerPhone,
            dispatchTarget,
            allWorkers
          );
        }

        if (spokenTriage.intent === 'CREATE_MAINTENANCE_TICKET') {
          return await handleMaintenanceTicketCreation(CONFIG, spokenTriage, transcript, allSites, activeBoundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM);
        }

        if (spokenTriage.intent === 'LEDGER_QUERY') {
          return await executeLedgerQuery(CONFIG, transcript, dispatchTarget);
        }

        if (spokenTriage.intent === 'COURT_SPECS_QUERY') {
          return await handleCourtSpecsQuery(CONFIG, transcript, spokenTriage.referenced_site_name, activeBoundSite, dispatchTarget);
        }

        if (spokenTriage.intent === 'CREATE_ESTIMATE' && finance?.handleEstimateCreation) {
          if (!hasFinanceAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Financial operations require Executive Leadership, Finance, or Sales roles.');
          return await finance.handleEstimateCreation(CONFIG, spokenTriage, dispatchTarget, getActiveOracleURIs(), dM, dB);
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
            boundSite: activeBoundSite,
            lookupMaps,
            callerIdentity,
            speakerPhone,
            dispatchTarget
          });
        }

        if (spokenTriage.intent === 'LOGISTICS_DISPATCH') {
          return await dispatchLogisticsSwarmBroadcast({
            triage: spokenTriage,
            rawText: transcript,
            allSites,
            boundSite: activeBoundSite,
            lookupMaps,
            allWorkers,
            callerIdentity,
            speakerPhone,
            dispatchTarget,
            displayBotPhone,
            dM
          });
        }

        if (spokenTriage.intent === 'AR_LOOKUP') {
          if (!hasFinanceAccess) {
            return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries are restricted to Executive Leadership, Finance, or Sales roles.');
          }
          if (finance?.handleARLookup) {
            return await finance.handleARLookup(CONFIG, dispatchTarget, dM, callerIdentity, spokenTriage);
          }
        }

        if (spokenTriage.intent === 'ORACLE_QUERY' && oracle?.handleOracleQuery) {
          return await oracle.handleOracleQuery(CONFIG, spokenTriage, dispatchTarget, getActiveOracleURIs(), dM);
        }

        if (spokenTriage.intent === 'INVENTORY_QUERY' && inventory?.handleSpokenInventorySnapshot) {
          if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Inventory queries require Fabrication, Central Warehouse and Inventory, or Executive roles.');
          if (metrics && metrics.incrementMetric) metrics.incrementMetric('inventory_queries');
          return await inventory.handleSpokenInventorySnapshot(CONFIG, transcript, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
        }

        if (spokenTriage.intent === 'INVENTORY_UPDATE' && inventory?.handleSpokenInventoryUpdate) {
          if (!hasInventoryAccess) return await dM(dispatchTarget, '⚠️ Access Denied. Inventory mutations require Fabrication or Central Warehouse and Inventory roles.');
          callerIdentity.activeSite = activeBoundSite;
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
          const targetSiteName = spokenTriage.qbo_customer_name || spokenTriage.referenced_site_name || (activeBoundSite ? getSiteDisplayName(activeBoundSite) : null);
          if (!targetSiteName) return await dM(dispatchTarget, '⚠️ Please specify a court name.');
          return await evaluateVirtualSiteReadiness(CONFIG, targetSiteName, dispatchTarget);
        }

        if (spokenTriage.intent === 'NAVIGATION_QUERY' || /directions to|direction to|location for|map of|how do i get to/i.test(transcriptLower)) {
          let targetSiteName = spokenTriage.referenced_site_name;
          if (!targetSiteName) {
            targetSiteName = transcriptLower
              .replace(/^(can i get |can i have |i need |give me |show me )?(site )?(directions to|direction to|location for|map of|how do i get to)\s*/i, '')
              .replace(/\?/g, '')
              .trim();
          }

          const activeTargetSite = findMatchingSite(allSites, targetSiteName, activeBoundSite, lookupMaps);

          if (activeTargetSite) {
            let coords = null;
            try { coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, activeTargetSite, airtableWriteWithAutoDrop); } catch (e) {}

            let mapsUrl, satUrl, locDisp;
            if (coords && coords.lat && coords.lon) {
              mapsUrl = ('https://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
              satUrl = ('https://www.google.com/maps/@?api=1&map_action=map&center=' + (coords.lat) + ',' + (coords.lon) + '&zoom=19&basemap=satellite');
              locDisp = ('🌐 *Coordinates:* `' + (Number(coords.lat).toFixed(5)) + ', ' + (Number(coords.lon).toFixed(5)) + '`');
            } else {
              const rawLoc = activeTargetSite.fields['Site location'] || activeTargetSite.fields['Site Location'] || activeTargetSite.fields['Address'];
              if (rawLoc) {
                mapsUrl = ('https://www.google.com/maps/search/?api=1&query=' + (encodeURIComponent(rawLoc)));
                satUrl = '_Satellite view unavailable for text addresses._';
                locDisp = ('📍 *Address:* ' + (rawLoc));
              }
            }

            if (mapsUrl) {
              const navCard = '🧭 *TITAN OS | DIGITAL SITE PASS*\n' +
                              '──────────────────────────────\n' +
                              ('🏟️ *Destination:* ' + (getSiteDisplayName(activeTargetSite)) + '\n') +
                              ('' + (locDisp) + '\n') +
                              '──────────────────────────────\n' +
                              ('🚗 *Driving Directions:*\n' + (mapsUrl) + '\n\n') +
                              ('🛰️ *Logistics View:*\n' + (satUrl));
              return await dM(dispatchTarget, navCard);
            }
          }
          return await dM(dispatchTarget, ('⚠️ Could not locate coordinates or address for "' + (targetSiteName || 'that site') + '".'));
        }

        const isFleetAnalytical = /\b(how many|count|total|list all|which sites|which courts|2024|2025|2026|2027|deposits?|a[-\s]?frames?)\b/i.test(transcriptLower);
        if (isFleetAnalytical && spokenTriage?.intent !== 'DYNAMIC_SITE_UPDATE') {
          return await executeLedgerQuery(CONFIG, transcript, dispatchTarget);
        }

        const isUpdate = /\b(update site|change site|set site|set maintenance subscribers|update)\b/i.test(transcriptLower) || spokenTriage?.intent === 'DYNAMIC_SITE_UPDATE';
        const isQuestion = /\b(what|who|when|where|which|how|does|do|is|are|tell me|details|config|lights?)\b/i.test(transcriptLower) || transcript.includes('?');

        if (isUpdate) {
          const explicitRef = spokenTriage.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(spokenTriage.referenced_site_name).trim())
            ? String(spokenTriage.referenced_site_name).trim()
            : null;
          const activeTargetSite = explicitRef
            ? findMatchingSite(allSites, explicitRef, null, lookupMaps)
            : findMatchingSite(allSites, transcript, activeBoundSite, lookupMaps);
          if (!activeTargetSite) {
            if (whatsapp.updateSessionContext) whatsapp.updateSessionContext(speakerPhone, { pendingText: transcript });
            return await dM(
              dispatchTarget,
              explicitRef
                ? ('⚠️ Could not match "' + (explicitRef) + '" in `Sites` — skipped update so no bound court was touched.')
                : 'Got it. Which site does this update apply to?'
            );
          }

          try {
            const protectedColumns = [
              'Site Name', airtableSchemaCache.sitesPrimaryField || 'Site Name', 'Name', 'Court Name', 'Project Name',
              'Current Gate', 'Gate Number', 'Current Gate Rank', 'Completion %',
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
              'Maintenance Subscribers',
              'A-Frames On Site',
              'Steel Crates On Site',
              'A-Frames Retrieved'
            ]);
            allSites.forEach(s => {
              if (s.fields) {
                Object.keys(s.fields).forEach(k => {
                  if (!protectedColumns.includes(k) && !/^(Summary|Headline|Title)\s*\(/i.test(k)) {
                    knownColumns.add(k);
                  }
                });
              }
            });

            const preExtracted = (spokenTriage.structured_payload && Object.keys(spokenTriage.structured_payload).length > 0 && !spokenTriage.structured_payload.item)
              ? spokenTriage.structured_payload
              : null;

            let parsed = preExtracted;
            if (!parsed) {
              const extractionPrompt = (
                'You are an AI extracting database patches for the \'Sites\' table.\n' +
                'Transcript: "' + (transcript) + '"\n' +
                'Known Airtable Columns: ' + (JSON.stringify(Array.from(knownColumns))) + '\n\n' +
                'Extract any fields the user wants updated. Match extracted keys EXACTLY to the \'Known Airtable Columns\' above.\n' +
                'NEVER extract \'Site Name\' or rename a court. DO NOT hallucinate or extract financial status, milestones, or system configuration columns.\n' +
                'Format Single Select dropdowns in Title Case (e.g. "Green", "Mondo", "Yes", "No").\n' +
                'Format Checkboxes as strictly boolean true or false.\n' +
                'Return ONLY valid JSON mapping exact field names to values.\n' +
                'Do not wrap in markdown quotes. Return empty JSON {} if no columns identified.'
              );

              const geminiRes = await callGeminiResilient(CONFIG, {
                contents: [{ role: 'user', parts: [{ text: extractionPrompt }] }],
                generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
              }, false);

              if (geminiRes && geminiRes.ok) {
                const data = await geminiRes.json();
                const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (rawJson) {
                  const cleanJson = rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim();
                  parsed = JSON.parse(cleanJson);
                }
              }
            }

            if (parsed && Object.keys(parsed).length > 0) {
              const normalized = whatsapp.normalizeSitePayload ? whatsapp.normalizeSitePayload(parsed, activeTargetSite) : parsed;
              const englishTranscript = await translateTextToEnglish(transcript);
              const payload = { 'Last Note': ('[VOICE UPDATE] ' + (callerIdentity.name) + ': "' + (englishTranscript) + '"'), 'Last Intent': 'DYNAMIC_SITE_UPDATE' };
              for (const [key, value] of Object.entries(normalized)) {
                if (!protectedColumns.includes(key) && !/^(Summary|Headline|Title)\s*\(/i.test(key)) {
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
                  return await dM(dispatchTarget, ('✅ Logged to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger.\n\n*Successfully Updated:*\n• ' + (writtenSummary)));
                }
              }
            }
          } catch (e) {
            console.error('[Dynamic Extraction Failure]', e.message);
          }
        }

        if (isQuestion) {
          const matchedSite = findMatchingSite(allSites, spokenTriage.referenced_site_name || transcript, activeBoundSite, lookupMaps);
          if (matchedSite) {
            return await handleCourtSpecsQuery(CONFIG, transcript, getSiteDisplayName(matchedSite), matchedSite, dispatchTarget);
          }
          return await executeLedgerQuery(CONFIG, transcript, dispatchTarget);
        }

        if (transcript) {
          return await dM(dispatchTarget, ('🎙️ *Heard:* "' + (transcript) + '"\n\nReply with a specific court name, `/help` for commands, or ask any question about your sites, AR, inventory, returnables, or blueprints.'));
        }
      }
      return;
    }
    // ------------------------------------------------------------------
    // ROUTE E: TEXT COMMANDS & NATURAL LANGUAGE TRIAGE
    // ------------------------------------------------------------------
    const payloadText = message.text?.body || message.interactive?.button_reply?.title || '';
    if (message.type === 'text' || message.type === 'interactive' || payloadText) {
      const txt = payloadText.trim();
      const lTxt = txt.toLowerCase();

      console.log('[Text Engine] Parsing payload: "' + (txt) + '" from ' + (dispatchTarget) + ' (Caller: ' + (callerIdentity.name) + ', Roles: [' + (userRoles.join(', ')) + '])');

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

      if (!interactiveButtonId && (lTxt === '/templates' || lTxt === '/joy-test' || lTxt.startsWith('/joy-test '))) {
        if (!canAssignSubscribers) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Template diagnostics require Executive Leadership, Supervisor, or Sales access.');
        }
        return await handleMetaTemplateDiagnosticOrTest(CONFIG, txt, site, dispatchTarget);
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

      if (!interactiveButtonId && txt.includes('@')) {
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

      if (lTxt === '/deliveries' || lTxt === '/delivery') {
        if (!canAssignSubscribers) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🔒 Outbound delivery logs require Executive Leadership, Supervisor, Sales, or iNOC Manager roles.');
        }
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, buildMetaDeliveriesCard(allWorkers, allContacts));
      }

      if (lTxt === '/refresh') {
        if (!userRoles.some(r => r.includes('executive')) && !isMasterAdmin) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Restricted to Executive Leadership.');
        }
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⏳ Manual cache bust initiated...');
        try {
          memoryCache.coordinates.clear();
          await discoverAirtableBaseSchema(true);
          await getCachedSites(true);
          await getCachedWorkers(true);
          await getCachedContacts(true);
          await getCachedOpenAssignments(true);
          if (inventory && inventory.refreshInventoryCache) {
            await inventory.refreshInventoryCache(CONFIG, true);
          }
          await hydrateQBOCache();
          if (whatsapp && typeof whatsapp.hydrateWindowStatesFromSupabase === 'function') {
            await whatsapp.hydrateWindowStatesFromSupabase(CONFIG, true);
          }
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('✅ *Titan OS RAM Hydrated.*\nSites (' + (memoryCache.sites?.length || 0) + '), Workers (' + (memoryCache.workers?.length || 0) + '), Contacts (' + (memoryCache.contacts?.length || 0) + '), Inventory, Assignments, and QBO tokens refreshed.'));
        } catch (e) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Failed to rebuild cache: ' + (e.message)));
        }
      }

      if (
        /^\/(?:report|reports|field|fab|fabrication|inoc|bookkeeping|month-end)\b/i.test(lTxt) ||
        /\b(field\s+report|fab(?:rication)?\s+report|backlog\s+report|executive\s+report|v1\s+report|inoc\s+(?:report|brief|status)|bookkeep(?:ing)?\s+(?:digest|summary|report)|month[-\s]*end\s+inventory)\b/i.test(lTxt)
      ) {
        return await handleRoleScopedReportRequest(CONFIG, txt, callerIdentity, isMasterAdmin, dispatchTarget);
      }

      if (/^(?:\/(?:checkin|bind)\b|(?:check\s*(?:me\s*)?in(?:to|\s+to)|bind\s+to)\s+\S+)/i.test(txt)) {
        return await handleRemoteSiteCheckIn(txt, allSites, lookupMaps, worker, callerIdentity, dispatchTarget, speakerPhone, canRemoteBind);
      }

      if (lTxt === '/returnables' || lTxt === '/aframes' || lTxt === '/crates') {
        const freshSites = await getCachedSites(true);
        if (whatsapp.buildReturnablesTrackerCard) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, whatsapp.buildReturnablesTrackerCard(freshSites));
        }
      }

      if (lTxt === '/inventory' || lTxt === '/stock' || lTxt.startsWith('/inventory ') || lTxt.startsWith('/stock ')) {
        if (!hasInventoryAccess && !hasBookkeepingAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Inventory queries require Fabrication, Central Warehouse and Inventory, Bookkeeping, or Executive roles.');
        }
        if (metrics && metrics.incrementMetric) metrics.incrementMetric('inventory_queries');
        const subQuery = txt.replace(/^\/(?:inventory|stock)\s*/i, '').trim();
        if (inventory?.handleSpokenInventorySnapshot) {
          return await inventory.handleSpokenInventorySnapshot(CONFIG, subQuery, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
        }
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Inventory module offline.');
      }

      if (lTxt === '/equipment' || lTxt.startsWith('/equipment ')) {
        if (!hasInventoryAccess) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Access Denied. Equipment queries require Logistics, Warehouse, iNOC, or Executive roles.');
        }
        const subQuery = txt.replace(/^\/equipment\s*/i, '').trim();
        if (inventory?.handleSpokenEquipmentQuery) {
          return await inventory.handleSpokenEquipmentQuery(CONFIG, subQuery, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
        }
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Equipment module offline.');
      }

      if (draftingSessions.has(speakerPhone) && !interactiveButtonId) {
        const session = draftingSessions.get(speakerPhone);

        if (session.active) {
          if (/^(cancel|discard|nevermind|stop)$/i.test(lTxt)) {
            session.active = false;
            draftingSessions.delete(speakerPhone);
            return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🗑️ Drafting mode cancelled.');
          }

          if (/^(?:please\s+)?(?:send|dispatch|use|approve)\s+(?:the\s+)?suggested(?:\s+(?:draft|reply))?(?:\s+to\s+all)?[.!]?$/i.test(lTxt) && session.suggestedDraft) {
            applyConversationalCcDirectives(txt, session, allContacts);
            session.active = false;
            session.draftedBody = session.suggestedDraft;
            return await dispatchSessionEmail(CONFIG, session, null, speakerPhone, dispatchTarget, allContacts);
          }

          await executeDraftingMode(CONFIG, txt, null, null, session, speakerPhone, dispatchTarget, allContacts);
          return;
        }

        if (session.lockedUntil && Date.now() < session.lockedUntil && (session.draftedBody || session.suggestedDraft)) {
          if (/^(cancel|discard|nevermind|stop)$/i.test(lTxt)) {
            draftingSessions.delete(speakerPhone);
            return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '🗑️ Draft cleared.');
          }

          if (/^(?:reply\s+all|include\s+cc|keep\s+cc|drop\s+cc|remove\s+cc|no\s+cc|only\s+to\s+sender|sender\s+only)$/i.test(lTxt)) {
            applyConversationalCcDirectives(txt, session, allContacts);
            draftingSessions.set(speakerPhone, session);
            const activeCc = session.activeCcList || [];
            return await whatsapp.sendWhatsAppMessage(
              CONFIG,
              dispatchTarget,
              ('✅ *Recipients Updated*\n*To:* ' + (session.targetEmail || 'Unset') + '\n*CC:* ' + (activeCc.length > 0 ? activeCc.join(', ') : 'None (Sender only)') + '\n_Tap Dispatch or reply "Send email" when ready._')
            );
          }

          const toOverrideMatch = txt.match(/\b(?:send|forward|dispatch|email)\s+(?:it\s+)?to\s+([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
          const isSendCommand =
            /^(?:please\s+)?(?:reply\s+all\s+and\s+send|send\s+to\s+all|send\s+suggested|(?:send|forward|dispatch|email)(?:\s+(?:it|this|the|my|email|draft|suggested|reply|now|all))?)(?:\s+(?:with\s+)?cc\b.+|\s+to\s+\S+)?[.!]?$/i.test(lTxt) ||
            Boolean(toOverrideMatch) ||
            (/\b(send|dispatch)\b/i.test(lTxt) && /\bcc\b/i.test(lTxt));

          if (isSendCommand) {
            applyConversationalCcDirectives(txt, session, allContacts);
            const overrideTo = (toOverrideMatch && toOverrideMatch[1]) ? toOverrideMatch[1].toLowerCase() : null;
            if (!overrideTo && !session.targetEmail) {
              return await whatsapp.sendWhatsAppMessage(
                CONFIG,
                dispatchTarget,
                '📧 I don\'t have a primary To address on file for this draft yet. Reply with *"Send to name@domain.com"* and I\'ll dispatch it immediately.'
              );
            }
            return await dispatchSessionEmail(CONFIG, session, overrideTo, speakerPhone, dispatchTarget, allContacts);
          }

          if (/^(change|edit|revise|update|make it|add|remove|replace)\b/i.test(lTxt)) {
            await executeDraftingMode(CONFIG, txt, null, null, session, speakerPhone, dispatchTarget, allContacts);
            return;
          }
        }
      }

      if (lTxt === '/help' || lTxt === 'help' || lTxt === '?') {
        const helpMenu = '🛠️ *TITAN OS V6.4.0 | COMMAND CENTER*\n' +
                         '━━━━━━━━━━━━━━━━━━━━\n' +
                         '*👷 Field, Shop & Weekly Receipts*\n' +
                         '• Drop a 📍 Pin to check in; snap receipt photos for weekly payout.\n' +
                         '• Welders: voice finished pieces (*"Completed 1 upper mesh, 2 lower mesh"*).\n' +
                         '• Supplies: voice consumable needs (*"Need grinding discs and metal tabs"*).\n' +
                         '• Hourly crew: text or voice weekly hours (*"52 this week"*).\n\n' +
                         '*📇 Subscribers, Sales & Maintenance Broadcast*\n' +
                         '• Forward WhatsApp Contact Cards or reference existing contacts (*"Assign Luis to Fairgrounds Leaside courts"*).\n' +
                         '• Client maintenance replies auto-broadcast to *Supervisor* pill; referrals & leads auto-broadcast to *Sales* pill.\n\n' +
                         '*📊 Role-Scoped V1 Reports & Telemetry*\n' +
                         '• `/report`, `/field`, `/fab` — V1 Field & Fabrication/Backlog (Executive)\n' +
                         '• `/inoc` — Central Network, Partners & Trailers (iNOC Manager)\n' +
                         '• `/bookkeeping`, `/month-end` — Weekly Payouts & EOM Inventory (Bookkeeping)\n' +
                         '• `/deliveries` — Live Meta Outbound Delivery Receipts\n\n' +
                         '*📦 Resources, Oracle & 💰 Finance*\n' +
                         '• `/inventory`, `/equipment`, `/returnables`, `/docs`, `/readiness [Site]`\n' +
                         '• "What is my 30+ AR?" | "Create an estimate for [Client]..."';
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, helpMenu);
      }

      const textEarlyPayoutReq = extractEarlyCourtPayoutRequest(txt);
      if (textEarlyPayoutReq && !hasFinanceAccess && !txt.startsWith('/')) {
        const dM = (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m);
        const dB = (t, m, b) => whatsapp.sendWhatsAppButtons(CONFIG, t, m, b);
        return await handleEarlyCourtPayoutRequest(
          CONFIG,
          worker,
          callerIdentity,
          textEarlyPayoutReq,
          allSites,
          lookupMaps,
          dispatchTarget,
          dM,
          dB
        );
      }

      const deterministicHours = extractDeterministicWeeklyHours(txt);
      if (deterministicHours !== null && !txt.startsWith('/')) {
        const dM = (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m);
        const dB = (t, m, b) => whatsapp.sendWhatsAppButtons(CONFIG, t, m, b);
        return await handleWeeklyHoursSubmission(CONFIG, worker, callerIdentity, deterministicHours, txt, dispatchTarget, dM, dB);
      }

      if (
        inventory?.handleSpokenSupplyRequest &&
        /\b(need\s+more|low\s+on|out\s+of|running\s+low|we\s+need)\b/i.test(lTxt) &&
        /\b(grinding\s+discs?|discs?|metal\s+tabs?|tabs?|cutting\s+blades?|blades?|drills?|welding\s+wire|shielding\s+gas|gas|gloves?|consumables?)\b/i.test(lTxt)
      ) {
        callerIdentity.activeSite = site;
        return await inventory.handleSpokenSupplyRequest(CONFIG, txt, dispatchTarget, send3Arg, callerIdentity, airtableWriteWithAutoDrop);
      }

      if (lTxt.startsWith('/map ') || /\b(directions to|direction to|location for|map of|how do i get to)\b/i.test(lTxt)) {
        const targetSiteName = txt
          .replace(/^\/map\s*/i, '')
          .replace(/^(can i get |can i have |i need |give me |show me )?(site )?(directions to|direction to|location for|map of|how do i get to)\s*/i, '')
          .replace(/\?/g, '')
          .trim();

        const targetSite = findMatchingSite(allSites, targetSiteName, site, lookupMaps);

        if (targetSite) {
          let coords = null;
          try { coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, targetSite, airtableWriteWithAutoDrop); } catch (e) {}

          let mapsUrl, satUrl, locDisp;
          if (coords && coords.lat && coords.lon) {
            mapsUrl = ('https://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
            satUrl = ('https://www.google.com/maps/@?api=1&map_action=map&center=' + (coords.lat) + ',' + (coords.lon) + '&zoom=19&basemap=satellite');
            locDisp = ('🌐 *Coordinates:* `' + (Number(coords.lat).toFixed(5)) + ', ' + (Number(coords.lon).toFixed(5)) + '`');
          } else {
            const rawLoc = targetSite.fields['Site location'] || targetSite.fields['Site Location'] || targetSite.fields['Address'];
            if (rawLoc) {
              mapsUrl = ('https://www.google.com/maps/search/?api=1&query=' + (encodeURIComponent(rawLoc)));
              satUrl = '_Satellite view unavailable for text addresses._';
              locDisp = ('📍 *Address:* ' + (rawLoc));
            }
          }

          if (mapsUrl) {
            const navCard = '🧭 *TITAN OS | DIGITAL SITE PASS*\n' +
                            '──────────────────────────────\n' +
                            ('🏟️ *Destination:* ' + (getSiteDisplayName(targetSite)) + '\n') +
                            ('' + (locDisp) + '\n') +
                            '──────────────────────────────\n' +
                            ('🚗 *Driving Directions:*\n' + (mapsUrl) + '\n\n') +
                            ('🛰️ *Logistics View:*\n' + (satUrl));
            return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, navCard);
          }
        }
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('⚠️ Could not locate coordinates or address for "' + (targetSiteName) + '".'));
      }

      if (lTxt === '/metrics' || lTxt === '/telemetry') {
        if (!userRoles.some(r => r.includes('executive')) && !isMasterAdmin) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Restricted to Executive Leadership.');
        }
        if (metrics && metrics.getTelemetryReport) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, metrics.getTelemetryReport());
        }
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ Metrics module offline.');
      }

      if (lTxt.startsWith('/readiness')) {
        const siteNameStr = txt.replace(/^\/readiness\s*/i, '').trim();
        return await evaluateVirtualSiteReadiness(CONFIG, siteNameStr, dispatchTarget);
      }

      if (lTxt.startsWith('/docs') || lTxt.startsWith('/specs') || lTxt.startsWith('/plan')) {
        if (oracle?.handleOracleQuery) {
          return await oracle.handleOracleQuery(CONFIG, txt, dispatchTarget, getActiveOracleURIs(), (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m));
        }
      }

      if (lTxt.startsWith('create site') || lTxt.startsWith('new site') || (pendingNewSiteRequests.has(speakerPhone) && (lTxt.startsWith('yes') || lTxt.startsWith('site:')))) {
        const siteName = txt.replace(/^create\s+site:?/i, '').replace(/^new\s+site:?/i, '').replace(/^site:?/i, '').trim();
        const pendingGeo = pendingNewSiteRequests.get(speakerPhone) || whatsapp.lastDroppedCoordinates.get(speakerPhone);

        if (!pendingGeo) {
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '📍 Drop a WhatsApp pin first, then reply with CREATE SITE: [Name]');
        }

        const primaryField = airtableSchemaCache.sitesPrimaryField || 'Site Name';
        const locationColName = (airtableSchemaCache.sitesFields || []).find(k => k.toLowerCase() === 'site location') || 'Site location';

        const newRecord = await airtableWriteWithAutoDrop('Sites', {
          [primaryField]: siteName,
          'Workflow Mode': 'INSTALLATION',
          'Site Status': 'ACTIVE',
          [locationColName]: ('' + (pendingGeo.lat.toFixed(6)) + ', ' + (pendingGeo.lon.toFixed(6)))
        });

        if (newRecord?.success) {
          pendingNewSiteRequests.delete(speakerPhone);
          await getCachedSites(true);
          return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, ('🏟️ *NEW SITE CREATED*\nDigital twin active for *' + (siteName) + '* at `' + (pendingGeo.lat.toFixed(5)) + ', ' + (pendingGeo.lon.toFixed(5)) + '`.'));
        }
        return;
      }

      if (/\b(where\s+are\s+(?:my|our|the)\s+(?:a[-\s]?frames?|crates?)|which\s+(?:courts?|sites?)\s+have\s+(?:a[-\s]?frames?|crates?))\b/i.test(lTxt) && whatsapp.buildReturnablesTrackerCard) {
        const freshSites = await getCachedSites(true);
        return await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, whatsapp.buildReturnablesTrackerCard(freshSites));
      }

      const registeredSiteNames = allSites.filter(s => !isExecutiveOrOperationalSite(s)).map(s => getSiteDisplayName(s)).filter(Boolean);
      const boundSiteId = await recoverPersistedSiteForWorker(allSites, worker, callerIdentity, speakerPhone, dispatchTarget);
      const boundSite = boundSiteId ? allSites.find(s => s.id === boundSiteId) : site;

      let triage = null;
      try {
        triage = await whatsapp.triageSpokenOrTextNLP(CONFIG, txt, registeredSiteNames, false, [], speakerPhone, boundSite);
      } catch (textTriageErr) {
        console.error('[Text Triage Error]:', textTriageErr.message);
        await whatsapp.sendWhatsAppMessage(
          CONFIG,
          dispatchTarget,
          ('⚠️ Could not parse that request cleanly (' + (textTriageErr.message) + '). Please rephrase or type `/help` for direct commands.')
        );
        return;
      }

      const dM = (t, m) => whatsapp.sendWhatsAppMessage(CONFIG, t, m);
      const dB = (t, m, b) => whatsapp.sendWhatsAppButtons(CONFIG, t, m, b);

      if (triage) {
        const nlpHours = triage.reported_hours ?? triage.structured_payload?.reported_hours;
        if (triage.intent === 'WEEKLY_HOURS_LOG' && nlpHours) {
          return await handleWeeklyHoursSubmission(CONFIG, worker, callerIdentity, nlpHours, txt, dispatchTarget, dM, dB);
        }

        if (triage.intent === 'RETURNABLES_QUERY' || triage.structured_payload?.returnables_lookup === true) {
          const freshSites = await getCachedSites(true);
          return await dM(dispatchTarget, whatsapp.buildReturnablesTrackerCard(freshSites));
        }

        if (
          triage.intent === 'RETURNABLES_PICKUP' ||
          (
            /\b(pick(?:ed|ing)?\s+up|retriev(?:ed|ing)|grab(?:bed|bing)?|taking\s+back|clearing)\b/i.test(lTxt) &&
            /\b(a[-\s]?frames?|crates?)\b/i.test(lTxt)
          )
        ) {
          return await handleReturnablesPickupFlow(triage, txt, allSites, boundSite, lookupMaps, callerIdentity, dispatchTarget, dM);
        }

        if (detectFieldSubstrateOrBlockerReport(triage.transcript_en || txt)) {
          return await handleFieldBlockerOrProgressReport(
            CONFIG,
            triage,
            txt,
            allSites,
            boundSite,
            lookupMaps,
            callerIdentity,
            worker,
            speakerPhone,
            dispatchTarget,
            allWorkers
          );
        }

        if (triage.intent === 'CREATE_MAINTENANCE_TICKET') {
          return await handleMaintenanceTicketCreation(CONFIG, triage, txt, allSites, boundSite, lookupMaps, callerIdentity, worker, speakerPhone, dispatchTarget, dM);
        }

        if (triage.intent === 'LEDGER_QUERY') {
          return await executeLedgerQuery(CONFIG, triage.transcript_en || txt, dispatchTarget);
        }

        if (triage.intent === 'COURT_SPECS_QUERY') {
          return await handleCourtSpecsQuery(CONFIG, txt, triage.referenced_site_name, boundSite, dispatchTarget);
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

        if (triage.intent === 'SUPPLIER_STEEL_DISPATCH' || triage.intent === 'SUPPLIER_CRATE_READY') {
          return await handleSupplierPipelineIntent({
            intent: triage.intent,
            triage,
            rawText: txt,
            mediaUrls: [],
            crateAudit: null,
            allSites,
            allWorkers,
            allContacts,
            boundSite,
            lookupMaps,
            callerIdentity,
            speakerPhone,
            dispatchTarget
          });
        }

        if (triage.intent === 'LOGISTICS_DISPATCH') {
          return await dispatchLogisticsSwarmBroadcast({
            triage,
            rawText: txt,
            allSites,
            boundSite,
            lookupMaps,
            allWorkers,
            callerIdentity,
            speakerPhone,
            dispatchTarget,
            displayBotPhone,
            dM
          });
        }

        if (triage.intent === 'AR_LOOKUP') {
          if (!hasFinanceAccess) {
            return await dM(dispatchTarget, '⚠️ Access Denied. Financial ledger queries are restricted to Executive Leadership, Finance, or Sales roles.');
          }
          if (finance?.handleARLookup) {
            return await finance.handleARLookup(CONFIG, dispatchTarget, dM, callerIdentity, txt);
          }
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
          callerIdentity.activeSite = boundSite;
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
          const targetSiteName = triage.qbo_customer_name || triage.referenced_site_name || (boundSite ? getSiteDisplayName(boundSite) : null);
          if (!targetSiteName) return await dM(dispatchTarget, '⚠️ Please specify a court name.');
          return await evaluateVirtualSiteReadiness(CONFIG, targetSiteName, dispatchTarget);
        }

        if (triage.intent === 'NAVIGATION_QUERY') {
          let targetSiteName = triage?.referenced_site_name;
          if (!targetSiteName) {
            targetSiteName = txt
              .replace(/^\/map\s*/i, '')
              .replace(/^(can i get |can i have |i need |give me |show me )?(site )?(directions to|direction to|location for|map of|how do i get to)\s*/i, '')
              .replace(/\?/g, '')
              .trim();
          }

          const activeTargetSite = findMatchingSite(allSites, targetSiteName, boundSite, lookupMaps);

          if (activeTargetSite) {
            let coords = null;
            try { coords = await whatsapp.resolveCoordinates(CONFIG, memoryCache, activeTargetSite, airtableWriteWithAutoDrop); } catch (e) {}

            let mapsUrl, satUrl, locDisp;
            if (coords && coords.lat && coords.lon) {
              mapsUrl = ('https://www.google.com/maps/dir/?api=1&destination=' + (coords.lat) + ',' + (coords.lon) + '&dir_action=navigate');
              satUrl = ('https://www.google.com/maps/@?api=1&map_action=map&center=' + (coords.lat) + ',' + (coords.lon) + '&zoom=19&basemap=satellite');
              locDisp = ('🌐 *Coordinates:* `' + (Number(coords.lat).toFixed(5)) + ', ' + (Number(coords.lon).toFixed(5)) + '`');
            } else {
              const rawLoc = activeTargetSite.fields['Site location'] || activeTargetSite.fields['Site Location'] || activeTargetSite.fields['Address'];
              if (rawLoc) {
                mapsUrl = ('https://www.google.com/maps/search/?api=1&query=' + (encodeURIComponent(rawLoc)));
                satUrl = '_Satellite view unavailable for text addresses._';
                locDisp = ('📍 *Address:* ' + (rawLoc));
              }
            }

            if (mapsUrl) {
              const navCard = '🧭 *TITAN OS | DIGITAL SITE PASS*\n' +
                              '──────────────────────────────\n' +
                              ('🏟️ *Destination:* ' + (getSiteDisplayName(activeTargetSite)) + '\n') +
                              ('' + (locDisp) + '\n') +
                              '──────────────────────────────\n' +
                              ('🚗 *Driving Directions:*\n' + (mapsUrl) + '\n\n') +
                              ('🛰️ *Logistics View:*\n' + (satUrl));
              return await dM(dispatchTarget, navCard);
            }
          }
          return await dM(dispatchTarget, ('⚠️ Could not locate coordinates or address for "' + (targetSiteName || 'that site') + '".'));
        }

        const isFleetAnalytical = /\b(how many|count|total|list all|which sites|which courts|2024|2025|2026|2027|deposits?|a[-\s]?frames?)\b/i.test(lTxt);
        if (isFleetAnalytical && triage?.intent !== 'DYNAMIC_SITE_UPDATE') {
          return await executeLedgerQuery(CONFIG, txt, dispatchTarget);
        }

        const isUpdate = /\b(update site|change site|set site|set maintenance subscribers)\b/i.test(lTxt) || triage?.intent === 'DYNAMIC_SITE_UPDATE';
        const isQuestion = /\b(what|who|when|where|which|how|does|do|is|are|tell me|details|config|lights?)\b/i.test(lTxt) || txt.endsWith('?');

        if (isUpdate) {
          const explicitRef = triage?.referenced_site_name && !/^(none|null|n\/a|unknown|unbound)$/i.test(String(triage.referenced_site_name).trim())
            ? String(triage.referenced_site_name).trim()
            : null;
          const activeTargetSite = explicitRef
            ? findMatchingSite(allSites, explicitRef, null, lookupMaps)
            : findMatchingSite(allSites, txt, boundSite, lookupMaps);
          if (!activeTargetSite) {
            return await dM(
              dispatchTarget,
              explicitRef
                ? ('⚠️ Could not match "' + (explicitRef) + '" in `Sites` — skipped update so no bound court was touched.')
                : 'Got it. Which site does this update apply to?'
            );
          }

          const protectedColumns = [
            'Site Name', airtableSchemaCache.sitesPrimaryField || 'Site Name', 'Name', 'Court Name', 'Project Name',
            'Current Gate', 'Gate Number', 'Current Gate Rank', 'Completion %',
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
            'Maintenance Subscribers',
            'A-Frames On Site',
            'Steel Crates On Site',
            'A-Frames Retrieved'
          ]);
          allSites.forEach(s => {
            if (s.fields) {
              Object.keys(s.fields).forEach(k => {
                if (!protectedColumns.includes(k) && !/^(Summary|Headline|Title)\s*\(/i.test(k)) {
                  knownColumns.add(k);
                }
              });
            }
          });

          const preExtracted = (triage.structured_payload && Object.keys(triage.structured_payload).length > 0 && !triage.structured_payload.item)
            ? triage.structured_payload
            : null;

          let parsed = preExtracted;
          if (!parsed) {
            const extractPrompt = ('Extract key-value pairs for Airtable Sites table update:\n"' + (txt) + '"\nKnown Columns: ' + (JSON.stringify(Array.from(knownColumns))) + '\nNEVER extract \'Site Name\' or rename a court. Format Single Select dropdowns in Title Case (e.g. "Yes", "No", "Blue") and Checkboxes as boolean true/false.\nReturn JSON strictly matching Known Columns.');
            const geminiRes = await callGeminiResilient(CONFIG, {
              contents: [{ role: 'user', parts: [{ text: extractPrompt }] }],
              generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
            }, false);

            if (geminiRes && geminiRes.ok) {
              const data = await geminiRes.json();
              const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
              if (rawJson) {
                parsed = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(new RegExp('```\\s*' + RX_END, 'i'), '').trim());
              }
            }
          }

          if (parsed && Object.keys(parsed).length > 0) {
            const normalized = whatsapp.normalizeSitePayload ? whatsapp.normalizeSitePayload(parsed, activeTargetSite) : parsed;
            const englishTxt = await translateTextToEnglish(txt);
            const payload = { 'Last Note': ('[TEXT UPDATE] ' + (callerIdentity.name) + ': "' + (englishTxt) + '"'), 'Last Intent': 'DYNAMIC_SITE_UPDATE' };
            for (const [key, value] of Object.entries(normalized)) {
              if (!protectedColumns.includes(key) && !/^(Summary|Headline|Title)\s*\(/i.test(key)) {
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
                return await dM(dispatchTarget, ('✅ Logged to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger.\n\n*Successfully Updated:*\n• ' + (writtenSummary)));
              }
              return await dM(dispatchTarget, ('⚠️ Logged to the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger, but Airtable rejected the specific column updates (Schema mismatch).'));
            }
            return await dM(dispatchTarget, ('❌ Failed to update the *' + (getSiteDisplayName(activeTargetSite)) + '* ledger.'));
          }
        }

        if (isQuestion) {
          const matchedSite = findMatchingSite(allSites, triage?.referenced_site_name || txt, boundSite, lookupMaps);
          if (matchedSite) {
            return await handleCourtSpecsQuery(CONFIG, txt, getSiteDisplayName(matchedSite), matchedSite, dispatchTarget);
          }
          return await executeLedgerQuery(CONFIG, txt, dispatchTarget);
        }
      }
      return;
    }
  } catch (err) {
    console.error('[Runtime Exception in /webhook]:', err.message);
    try {
      const body = req.body;
      const entry = body?.entry?.[0];
      const message = entry?.changes?.[0]?.value?.messages?.[0];
      const rawFrom = message?.from || '';
      const dispatchTarget = String(rawFrom).replace(/\D/g, '');
      if (dispatchTarget && dispatchTarget.length > 5) {
        await whatsapp.sendWhatsAppMessage(CONFIG, dispatchTarget, '⚠️ System processing error or timeout. Please try your request again.');
      }
    } catch (e) {}
  }
});

// ====================================================================
// 5. HEADLESS IN-SITU IOT TELEMETRY INGRESS
// ====================================================================
app.post('/api/telemetry/iot', async (req, res) => {
  res.status(202).json({ status: 'Accepted', message: 'In-situ sensor telemetry ingested.' });

  try {
    const { site_id, site_name, slab_moisture_pct, slab_temp_c, ambient_humidity_pct } = req.body;

    if (!site_id && !site_name) {
      console.warn('[IoT Telemetry] Discarded telemetry: No site reference.');
      return;
    }

    const allSites = await getCachedSites();
    const site = allSites.find(s => s.id === site_id) || findMatchingSite(allSites, site_name);

    if (!site) {
      console.warn('[IoT Telemetry] Site not found for identifier: ' + (site_id || site_name));
      return;
    }

    const displayName = getSiteDisplayName(site);
    console.log('[IoT Telemetry] Logging physical telemetry for ' + (displayName) + ': Moisture=' + (slab_moisture_pct) + '%, Temp=' + (slab_temp_c) + '°C');

    const holds = [];
    if (slab_moisture_pct !== undefined && slab_moisture_pct > 3.0) {
      holds.push('💧 *IN-SITU SLAB MOISTURE CRITICAL (' + (slab_moisture_pct) + '%):* Exceeds 3.0% threshold. Polyurethane turf glue will suffer osmotic blistering.');
    }

    if (slab_temp_c !== undefined && slab_temp_c < 10.0) {
      holds.push('❄️ *SUBSTRATE TEMP CRITICAL (' + (slab_temp_c) + '°C):* Concrete slab too cold for adhesive molecular curing.');
    }

    const note = ('[IoT SENSOR LOG] Moisture: ' + (slab_moisture_pct ?? 'N/A') + '% | Temp: ' + (slab_temp_c ?? 'N/A') + '°C | Humidity: ' + (ambient_humidity_pct ?? 'N/A') + '%');
    await airtableWriteWithAutoDrop('Sites', {
      'Last Note': note,
      'Last Intent': holds.length > 0 ? 'PHYSICAL_HOLD_ENGAGED' : 'IOT_TELEMETRY_LOG'
    }, site.id);

    if (holds.length > 0) {
      const alertCard = '⚠️ *TITAN OS | IN-SITU PHYSICAL HOLD*\n' +
                        '──────────────────────────────\n' +
                        ('🏟️ *Court:* ' + (displayName) + '\n') +
                        '📡 *Source:* Embedded Concrete Data Logger\n' +
                        '──────────────────────────────\n' +
                        ('' + (holds.join('\n')) + '\n\n') +
                        '_Physical turf gluing & glass seating automatically suspended on this asset._';

      const groupTarget = site.fields['WhatsApp Group ID'] || site.fields['Client Whatsapp Group ID'] || site.fields['Client WhatsApp Group ID'] || CONFIG.meta.targetVerifiedPhone;
      await whatsapp.sendWhatsAppMessage(CONFIG, groupTarget, alertCard);
    }
  } catch (err) {
    console.error('[IoT Ingress Runtime Error]:', err.message);
  }
});

// ====================================================================
// 6. COMMERCIAL EMAIL INGRESS, ORACLE SYNC & HEALTH ENDPOINTS
// ====================================================================
async function processInboundEmailWebhook(req, res) {
  res.sendStatus(200);

  try {
    const b = req.body || {};
    const fromAddr = b.from || b.sender || b.From || b.email || b.Email || '';
    const replyToAddr = b.replyTo || b.reply_to || b['Reply-To'] || '';
    const subjectLine = b.subject || b.Subject || b.title || 'Inbound Commercial Inquiry';

    let rawText = '';
    if (b.text || b.body_plain || b.content || b.message) {
      rawText = b.text || b.body_plain || b.content || b.message;
    } else if (!b.html) {
      rawText = JSON.stringify(b);
    }

    const cleanText = typeof rawText === 'string' ? rawText.replace(/<[^>]*>?/gm, '').trim() : JSON.stringify(rawText);
    const htmlBody = typeof b.html === 'string' ? b.html.trim() : '';

    if ((cleanText.length < 5 || cleanText === '{}') && htmlBody.length < 5) {
      console.warn('[Email Ingress] Ignored malformed empty payload.');
      return;
    }

    console.log('[Email Ingress] Processing webhook email from ' + (fromAddr || 'Unknown') + ': "' + (subjectLine) + '"');

    await handleInternalEmailRouting({
      from: fromAddr,
      replyTo: replyToAddr,
      to: b.to || b.To || '',
      cc: b.cc || b.Cc || b.CC || '',
      subject: subjectLine,
      text: cleanText,
      html: htmlBody,
      threadId: b.threadId || b.thread_id || null,
      messageIdHeader: b.messageId || b.message_id || b['Message-ID'] || null,
      referencesHeader: b.references || b.References || null
    });
  } catch (err) {
    console.error('[Runtime Exception in Inbound Email Webhook]:', err.message);
  }
}

app.post('/api/inbound-email', processInboundEmailWebhook);
app.post('/webhook/gmail', processInboundEmailWebhook);

app.post('/api/sync-oracle', async (req, res) => {
  try {
    const internalKey = req.headers['x-titan-internal-key'];
    if (process.env.INTERNAL_API_KEY && internalKey !== process.env.INTERNAL_API_KEY) {
      return res.status(403).json({ error: 'Unauthorized: Invalid Cryptographic Signature' });
    }

    console.log('[Titan OS Oracle] Manual synchronization triggered via webhook.');
    res.status(202).json({ status: 'Accepted', message: 'Oracle Sync Protocol Initiated in background.' });

    if (oracle && oracle.syncOracleDocs) {
      oracle.syncOracleDocs(CONFIG, (uris) => { oracleFileURIs = uris; });
    }
  } catch (error) {
    console.error('[Titan OS Oracle] Manual Sync execution failed:', error.message);
  }
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    version: '6.4.0',
    active24hWindows: whatsapp?.lastInboundByPhone ? whatsapp.lastInboundByPhone.size : 0,
    oracleDocsLoaded: getActiveOracleURIs().length,
    sitesCached: Array.isArray(memoryCache.sites) ? memoryCache.sites.length : 0,
    workersCached: Array.isArray(memoryCache.workers) ? memoryCache.workers.length : 0,
    activeBroadcastAssignments: activeAssignmentBroadcasts.size,
    sitesTableResolved: airtableSchemaCache.sitesTable,
    sitesPrimaryField: airtableSchemaCache.sitesPrimaryField,
    reportsTableResolved: airtableSchemaCache.reportsTable,
    schemaDriftEventsSinceBoot: schemaDriftEventCount,
    recentDeliveryCount: recentMetaDeliveries.length,
    recentDeliveryFailures: recentMetaDeliveries.filter(d => d.status === 'failed').length,
    geminiProCircuitOpen: Date.now() < serverProCircuitOpenUntil
  });
});

async function resolveIdentity(speakerPhone) {
  const workers = await getCachedWorkers();
  const cleanDigits = String(speakerPhone).replace(/\D/g, '');
  const botDigits = String(CONFIG.meta.botPhoneNumber || '12892217329').replace(/\D/g, '');

  const worker = workers.find(w => {
    if (!w || !w.fields || w.fields['Active'] === false) return false;
    const rawNumber = String(w.fields['WhatsApp Number'] || w.fields['Phone E164'] || w.fields['Phone'] || w.fields['Mobile'] || '').replace(/\D/g, '');
    if (!rawNumber || rawNumber === botDigits) return false;
    return rawNumber === cleanDigits || cleanDigits.endsWith(rawNumber) || rawNumber.endsWith(cleanDigits);
  });

  if (worker) {
    let roles = worker.fields['Role'];
    if (!roles) roles = ['Installer'];
    if (typeof roles === 'string') roles = roles.split(',').map(r => r.trim());
    if (!Array.isArray(roles)) roles = [roles];

    return {
      type: 'WORKER',
      id: worker.id,
      name: worker.fields['Full Name'] || 'Field Tech',
      roles: roles,
      workerRecord: worker,
      phone: speakerPhone,
      language: worker.fields['Language'] || 'English'
    };
  }
  return { type: 'UNKNOWN', name: 'External Caller', roles: ['Unknown'], phone: speakerPhone, language: 'English' };
}

// ====================================================================
// 7. SINGLE-THREADED ATOMIC BOOT SEQUENCE (WEB_CONCURRENCY=1)
// ====================================================================
if (!globalThis.__TITAN_SERVER_INITIALIZED__) {
  globalThis.__TITAN_SERVER_INITIALIZED__ = true;

  process.on('uncaughtException', (err) => console.error('[CRITICAL] Uncaught Exception:', err.message));
  process.on('unhandledRejection', (reason) => console.error('[CRITICAL] Unhandled Rejection:', reason));

  const keyFingerprint = CONFIG.airtable.apiKey
    ? ('' + (CONFIG.airtable.apiKey.slice(0, 6)) + '...' + (CONFIG.airtable.apiKey.slice(-4)) + ' (len: ' + (CONFIG.airtable.apiKey.length) + ')')
    : 'MISSING';

  console.log('====================================================================');
  console.log('🚀 TITAN OS V6.4.0 SINGLE-THREADED ORCHESTRATOR RUNNING');
  console.log('🔑 Airtable Auth: ' + (keyFingerprint) + ' | Base: ' + (CONFIG.airtable.baseId));
  console.log('====================================================================');

  const server = app.listen(PORT, '0.0.0.0', async () => {
    console.log('[Core Engine] System online and listening on PORT ' + (PORT));
    try {
      await discoverAirtableBaseSchema(true);
      await getCachedSites(true);
      await getCachedWorkers(true);
      await getCachedContacts(true);
      await getCachedOpenAssignments(true);

      if (inventory && inventory.refreshInventoryCache) {
        await inventory.refreshInventoryCache(CONFIG);
      }

      await hydrateQBOCache();
      if (whatsapp && typeof whatsapp.hydrateWindowStatesFromSupabase === 'function') {
        await whatsapp.hydrateWindowStatesFromSupabase(CONFIG, true);
      }

      startFridayNewsletterCron();
      startMonthEndBookkeepingInventoryCron();
      startProactiveMaintenanceReminderCron();

      setTimeout(() => { pollUnreadInboundEmails(); }, 15000);
      setInterval(() => { pollUnreadInboundEmails(); }, 120000);

      if (oracle && oracle.syncOracleDocs) {
        oracle.syncOracleDocs(CONFIG, (uris) => { oracleFileURIs = uris; });
        setInterval(() => { oracle.syncOracleDocs(CONFIG, (uris) => { oracleFileURIs = uris; }); }, 24 * 60 * 60 * 1000);
      }
    } catch (err) {
      console.error('[Cache Hydration Error]:', err.message);
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn('[Core Engine] Port ' + (PORT) + ' already bound in this process space. Bypassing secondary bind.');
    } else {
      console.error('[Core Engine] Listener Error:', err.message);
    }
  });

  process.on('SIGTERM', () => {
    console.log('[Core Engine] SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      process.exit(0);
    });
  });
}

module.exports = app;
      
