'use strict';

const RX_END = String.fromCharCode(36);
/**
 * TITAN OS V6.4.0 — HEADLESS WHATSAPP ERP ORCHESTRATOR, 24H WINDOW ENGINE & SUPPLIER PIPELINE
 * Module: server.js
 */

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
    console.error(`${tag} Failed loading "${modulePath}": ${err.message}\n${err.stack || ''}`);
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

const GATE_CATALOG = {
  1: { en: 'Foundation and site readiness', es: 'Preparación de base y sitio', passive: false, requiresLights: false },
  2: { en: 'Steel frame up', es: 'Estructura de acero levantada', passive: false, requiresLights: false },
  3: { en: 'Side mesh and upper mesh up', es: 'Malla lateral y malla superior instaladas', passive: false, requiresLights: false },
  4: { en: 'Glass installed', es: 'Vidrio instalado', passive: false, requiresLights: false },
  5: { en: 'Silicone applied', es: 'Silicona aplicada', passive: true, requiresLights: false },
  6: { en: 'Lighting up', es: 'Iluminación instalada', passive: false, requiresLights: true },
  7: { en: 'Turf installed and sand is in', es: 'Césped instalado y arena colocada', passive: false, requiresLights: false },
  8: { en: 'Net posts and net are up', es: 'Postes de red y red instalados', passive: false, requiresLights: false },
  9: { en: 'Site is clean and ready for play!', es: '¡Sitio limpio y listo para jugar!', passive: false, requiresLights: false }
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
  if (!entry) return lang === 'es' ? `Etapa ${num}` : `Milestone ${num}`;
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
  const currentGateLabel = `${milestoneTitleEn} (${verifiedActiveCount}/${totalActiveGates} Verified)`;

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
        return `${name} (${passiveWord})`;
      }
      if (siteRecord) {
        const prog = computeSiteGateProgress(siteRecord, gNum);
        return `${name} (${prog.verifiedActiveCount}/${prog.totalActiveGates} ${verifiedWord})`;
      }
      const denom = activeTotal || totalStr;
      return `${name} (${doneStr}/${denom} ${verifiedWord})`;
    }
  );

  out = out.replace(
    /\b(?:Gates|Puertas|Fases)\s+((?:#?\d{1,2}(?:\s*,\s*|\s+(?:and|y)\s+)?)+)/gi,
    (_, listChunk) => {
      return listChunk.replace(/#?(\d{1,2})/g, (__, nStr) => {
        const n = parseInt(nStr, 10);
        const name = getGateName(n, lang);
        return GATE_CATALOG[n]?.passive ? `${name} (${passiveWord})` : name;
      });
    }
  );

  out = out.replace(
    /\b(?:Gate|Puerta|Fase)\s*#?\s*(\d{1,2})\b/gi,
    (_, gNumStr) => {
      const gNum = parseInt(gNumStr, 10);
      const name = getGateName(gNum, lang);
      return GATE_CATALOG[gNum]?.passive ? `${name} (${passiveWord})` : name;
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
      ? statusObj.errors.map(e => `${e.code}: ${e.title || e.message || 'Unknown error'}`).join(' | ')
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
    const label = nameByDigits.get(d.recipient.slice(-10)) || `+${d.recipient}`;
    const icon = d.status === 'failed' ? '❌' : (d.status === 'read' ? '👀' : (d.status === 'delivered' ? '✅' : '📤'));
    const errPart = d.error ? ` — _${d.error.slice(0, 80)}_` : '';
    return `${icon} *${label}* (${d.updatedAt}): ${d.status.toUpperCase()}${errPart}`;
  });

  const failCount = recentMetaDeliveries.filter(d => d.status === 'failed').length;
  return (
    '📡 *TITAN OS | META DELIVERY RECEIPTS*\n' +
    '──────────────────────────────\n' +
    `Showing latest *${lines.length}* (${failCount} failed since boot):\n\n` +
    `${lines.join('\n')}\n` +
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
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      if (attempt === retries) throw err;
      const delay = 1000 * Math.pow(2, attempt);
      console.warn(`[Network Retry] Attempt ${attempt + 1} failed for ${safeUrl} (${err.message}). Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

async function callGeminiResilient(config, bodyObj, preferFlash = false) {
  const proUrl = `${config.gemini.endpoint}?key=${config.gemini.apiKey}`;
  const flashUrl = `${String(config.gemini.endpoint || '').replace('gemini-2.5-pro', 'gemini-2.5-flash')}?key=${config.gemini.apiKey}`;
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
        console.warn(`[Server Circuit Breaker] Tripped gemini-2.5-pro cooldown for 10m (HTTP ${status}). Failing over to gemini-2.5-flash.`);
      } else {
        console.warn(`[Server Gemini Cascade] ${target.label} returned HTTP ${status}. Failing over...`);
      }
    } catch (err) {
      if (target.label === 'gemini-2.5-pro') {
        serverProCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
        console.warn(`[Server Circuit Breaker] Tripped gemini-2.5-pro cooldown for 10m (${err.message}). Failing over to gemini-2.5-flash.`);
      } else {
        console.warn(`[Server Gemini Cascade] ${target.label} exception (${err.message}).`);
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
        console.warn(`[Airtable Pacer] HTTP ${res.status} received. Backing off ${backoffMs}ms (attempt ${attempt + 1}/${retries})...`);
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
    const schemaUrl = `${CONFIG.airtable.endpoint}/meta/bases/${CONFIG.airtable.baseId}/tables`;
    const res = await airtablePacedFetch(schemaUrl, {
      headers: { 'Authorization': `Bearer ${CONFIG.airtable.apiKey}` }
    }, 2);

    if (!res || !res.ok) {
      console.warn(`[Airtable Schema] Meta lookup returned HTTP ${res ? res.status : 'Network Error'} (using default table names).`);
      return airtableSchemaCache;
    }

    const data = await res.json();
    const tables = data.tables || [];

    if (tables.length > 0) {
      console.log(`[Airtable Schema] Discovered ${tables.length} tables: ${tables.map(t => `${t.name} (${t.id})`).join(', ')}`);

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
        console.log(`[Airtable Schema] Bound Sites -> "${sitesMeta.name}" | Primary: "${airtableSchemaCache.sitesPrimaryField}" | Columns: [${airtableSchemaCache.sitesFields.join(', ')}]`);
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
        console.log(`[Airtable Schema] Bound Reports -> "${reportsMeta.name}" | Columns: [${airtableSchemaCache.reportsFields.join(', ')}]`);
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
    let url = `${CONFIG.airtable.endpoint}/${CONFIG.airtable.baseId}/${encodeURIComponent(tableNameOrId)}?pageSize=100&`;
    if (filterFormula) url += `filterByFormula=${encodeURIComponent(filterFormula)}&`;
    if (sortConfig) url += `${sortConfig}&`;
    if (offset) url += `offset=${encodeURIComponent(offset)}`;

    const res = await airtablePacedFetch(url, {
      headers: { 'Authorization': `Bearer ${CONFIG.airtable.apiKey}` }
    }, 3);

    if (!res || !res.ok) {
      const errBody = res ? await res.text().catch(() => '') : 'Network error';
      throw new Error(`HTTP ${res ? res.status : 'NET'} on ${tableNameOrId}: ${errBody.slice(0, 140)}`);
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
        console.log(`[Cache Engine] Refreshed ${memoryCache.sites.length} Sites from Airtable into RAM`);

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
        console.log(`[Cache Engine] Refreshed ${memoryCache.workers.length} Workers from Airtable into RAM`);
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
      console.log(`[Cache Engine] Refreshed ${memoryCache.contacts.length} Contacts from Airtable into RAM`);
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
        const basicAuth = Buffer.from(`${CONFIG.qbo.clientId}:${CONFIG.qbo.clientSecret}`).toString('base64');
        const refreshRes = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', 'Authorization': `Basic ${basicAuth}` },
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
    ? `${CONFIG.airtable.endpoint}/${CONFIG.airtable.baseId}/${encodeURIComponent(resolvedTable)}/${recordId}`
    : `${CONFIG.airtable.endpoint}/${CONFIG.airtable.baseId}/${encodeURIComponent(resolvedTable)}`;
  const method = recordId ? 'PATCH' : 'POST';
  const currentPayload = { fields: { ...payload }, typecast: true };
  const droppedFields = [];
  const targetLabel = recordId ? `${resolvedTable}:${recordId}` : `${resolvedTable}:NEW`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (Object.keys(currentPayload.fields).length === 0) {
        console.warn(`[Airtable Auto-Healer] [${new Date().toISOString()}] All fields dropped on ${targetLabel}; skipping empty write.`);
        return { success: false, writtenFields: {}, droppedFields, record: null };
      }
      const res = await airtablePacedFetch(url, {
        method,
        headers: { 'Authorization': `Bearer ${CONFIG.airtable.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(currentPayload)
      }, 2);
      if (res && res.ok) {
        let data = await res.json();
        if (droppedFields.length > 0) {
          schemaDriftEventCount += droppedFields.length;
          const driftStamp = `[SCHEMA_DRIFT ${new Date().toISOString()}] Dropped on ${targetLabel}: ${droppedFields.join(', ')}`;
          console.warn(driftStamp);

          if (recordId && typeof currentPayload.fields['Last Note'] === 'string' && !currentPayload.fields['Last Note'].includes('[SCHEMA_DRIFT')) {
            const noteWithDrift = `${driftStamp}\n${currentPayload.fields['Last Note']}`;
            const noteRes = await airtablePacedFetch(url, {
              method: 'PATCH',
              headers: { 'Authorization': `Bearer ${CONFIG.airtable.apiKey}`, 'Content-Type': 'application/json' },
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
          droppedFields.push(`${badField}(field)`);
          console.warn(`[Airtable Auto-Healer] [${new Date().toISOString()}] Dropping invalid schema field "${badField}" on ${targetLabel}: ${errorMsg.slice(0, 140)}`);
          delete currentPayload.fields[badField];
          continue;
        }
        const optMatch = errorMsg.match(/create new select option\s*["'\\]+([^"'\\]+)["'\\]+/i);
        if (optMatch && optMatch[1]) {
          const badOption = optMatch[1];
          const offendingKey = Object.keys(currentPayload.fields).find(k => String(currentPayload.fields[k]) === badOption);
          if (offendingKey) {
            droppedFields.push(`${offendingKey}="${badOption}"(option)`);
            console.warn(`[Airtable Auto-Healer] [${new Date().toISOString()}] Dropping invalid select option "${badOption}" on "${offendingKey}" (${targetLabel})`);
            delete currentPayload.fields[offendingKey];
            continue;
          }
        }
      }
      throw new Error(`HTTP ${res ? res.status : 'NET'}: ${errorMsg}`);
    } catch (err) {
      console.error(`[Airtable Write Error] [${new Date().toISOString()}] ${targetLabel}:`, err.message);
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

async function resolveIdentity(phone) {
  const clean = String(phone || '').replace(/\D/g, '');
  const workers = await getCachedWorkers();
  const worker = workers.find(w => {
    const raw = String(w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || w.fields?.['Mobile'] || '').replace(/\D/g, '');
    return raw && (raw === clean || clean.endsWith(raw) || raw.endsWith(clean));
  });

  if (worker) {
    const rawRole = worker.fields?.['Role'];
    const roles = Array.isArray(rawRole)
      ? rawRole.map(r => String(r || '').trim())
      : String(rawRole || 'Installer').split(',').map(r => r.trim()).filter(Boolean);
    return {
      type: 'WORKER',
      name: String(worker.fields?.['Full Name'] || 'Field Worker').trim(),
      phone: clean,
      language: String(worker.fields?.['Language'] || 'English').trim(),
      roles,
      workerRecord: worker
    };
  }

  const contacts = await getCachedContacts();
  const contact = contacts.find(c => {
    const raw = String(c.fields?.['WhatsApp Number'] || c.fields?.['Phone'] || c.fields?.['Mobile'] || '').replace(/\D/g, '');
    return raw && (raw === clean || clean.endsWith(raw) || raw.endsWith(clean));
  });

  if (contact) {
    return {
      type: 'CONTACT',
      name: String(contact.fields?.['Full Name'] || contact.fields?.['Name'] || 'Contact').trim(),
      phone: clean,
      language: 'English',
      roles: ['Client'],
      workerRecord: null
    };
  }

  return {
    type: 'UNKNOWN',
    name: 'External Caller',
    phone: clean,
    language: 'English',
    roles: [],
    workerRecord: null
  };
}

app.get('/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    version: 'V6.4.0',
    mode: 'single-threaded',
    sitesCached: memoryCache.sites?.length || 0,
    workersCached: memoryCache.workers?.length || 0,
    contactsCached: memoryCache.contacts?.length || 0
  });
});

app.post('/api/telemetry/iot', async (req, res) => {
  res.status(202).json({ status: 'Accepted', message: 'In-situ sensor telemetry ingested.' });
  try {
    const { site_id, site_name, slab_moisture_pct, slab_temp_c } = req.body || {};
    const allSites = await getCachedSites();
    const site = allSites.find(s => s.id === site_id) || allSites.find(s => getSiteDisplayName(s).toLowerCase() === String(site_name || '').toLowerCase());
    if (!site) return;

    const holds = [];
    if (slab_moisture_pct !== undefined && Number(slab_moisture_pct) > 3.0) {
      holds.push(`💧 IN-SITU SLAB MOISTURE CRITICAL (${slab_moisture_pct}%): Exceeds 3.0% threshold.`);
    }
    if (slab_temp_c !== undefined && Number(slab_temp_c) < 10.0) {
      holds.push(`❄️ SUBSTRATE TEMP CRITICAL (${slab_temp_c}°C): Below 10.0°C curing threshold.`);
    }

    const noteLine = `[IoT TELEMETRY] ${getSiteDisplayName(site)}: Moisture=${slab_moisture_pct ?? 'N/A'}%, Temp=${slab_temp_c ?? 'N/A'}°C${holds.length > 0 ? ' | ' + holds.join(' ; ') : ''}`;
    await airtableWriteWithAutoDrop('Sites', {
      'Blocker Active': holds.length > 0 ? true : Boolean(site.fields?.['Blocker Active']),
      'Last Note': noteLine
    }, site.id);
  } catch (err) {
    console.warn('[IoT Telemetry Error]:', err.message);
  }
});

async function startServer() {
  const server = app.listen(CONFIG.port, () => {
    console.log('====================================================================');
    console.log('🚀 TITAN OS V6.4.0 SINGLE-THREADED ORCHESTRATOR RUNNING');
    console.log(`🔑 Airtable Auth: ${CONFIG.airtable.apiKey ? CONFIG.airtable.apiKey.slice(0, 6) + '...' + CONFIG.airtable.apiKey.slice(-4) : 'MISSING'} | Base: ${CONFIG.airtable.baseId}`);
    console.log('====================================================================');
    console.log(`[Core Engine] System online and listening on PORT ${CONFIG.port}`);
  });

  await discoverAirtableBaseSchema();
  await Promise.all([
    getCachedSites(true),
    getCachedWorkers(true),
    getCachedContacts(true),
    hydrateQBOCache()
  ]);

  if (whatsapp && typeof whatsapp.hydrateWindowStatesFromSupabase === 'function') {
    whatsapp.hydrateWindowStatesFromSupabase(CONFIG, true).catch(() => {});
  }

  if (oracle && typeof oracle.syncOracleDocs === 'function') {
    oracle.syncOracleDocs(CONFIG).then(uris => {
      if (Array.isArray(uris)) oracleFileURIs = uris;
    }).catch(() => {});
  }

  const shutdown = (signal) => {
    console.log(`[Core Engine] ${signal} received. Shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch(err => {
  console.error('[Core Engine] Fatal startup error:', err.message);
  process.exit(1);
});
