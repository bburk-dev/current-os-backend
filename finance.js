// === START OF FINANCE.JS CHUNK 1 OF 5 ===
/**
 * TITAN OS V6.5.7 — HEADLESS FINANCE, SINGLE-FLIGHT QBO OAUTH MUTEX, SYMMETRICAL INTUIT
 * ERROR 6240 NAME-COLLISION RESOLVER (<Name> (Contractor) / <Name> (Tenant)), AMERICA/TORONTO
 * FISCAL YEAR-END TXNDATE LOCK (ZERO POST-7PM EST DEC 31 ROLLOVER), 90-DAY SLIDING DOCNUMBER
 * DEDUP WINDOW, HONEST QBO SYNC SKIPPED HEADER + N/A PDF NORMALIZATION, INTERAC_ALREADY_SENT
 * SETTLEMENT LOCK, SETTLED T-7 SAT-TO-FRI BOOKKEEPING DIGEST, UTF-8 MOJIBAKE SANITIZER,
 * COLD-WINDOW PDF VOUCHER QUEUE & AUTO-DROP, POLYMORPHIC 3-BUTTON RECEIPT TRIAGE & ZERO-RESEND
 * SUBCONTRACTOR LABOR RECLASSIFIER, 1-CARD-PER-WORKER SPLIT COURT VOUCHERS, PAGINATED AIRTABLE
 * HYDRATION, USPA-ISOLATED ESTIMATES/CHANGE-ORDERS & 6-LANGUAGE NATIVE PDF TAX VOUCHERS
 * Module: finance.js (CHUNK 1 OF 5)
 */

const crypto = require('crypto');
const https = require('https');
const fetch = globalThis.fetch || require('node-fetch');

let metrics;
try {
  metrics = require('./metrics');
} catch (e) {
  metrics = null;
}

let lazyWhatsappSingleton = null;
function getLazyWhatsappSingleton() {
  if (!lazyWhatsappSingleton) {
    try {
      lazyWhatsappSingleton = require('./whatsapp');
    } catch (e) {
      lazyWhatsappSingleton = null;
    }
  }
  return lazyWhatsappSingleton;
}

const QBO_REQUEST_TIMEOUT_MS = 28000;
const GEMINI_TIMEOUT_MS = 35000;
const PAYOUT_BATCH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days for weekly payout & receipt cycle
const RECEIPT_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days hold window for weekly receipts
const RENT_CLAIM_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 14 * 1000 / 14; // 14 days hold window for staged rent claims
const COLD_PDF_QUEUE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days auto-drop window once installer replies
const RECEIPT_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000; // 24h duplicate receipt upload guard
const QBO_ROTATION_GRACE_MS = 15 * 1000; // 15s grace window so sibling 401s reuse freshly rotated token
const QBO_DOCNUMBER_LOOKBACK_DAYS = 90; // 90-day sliding TxnDate window safe across 2026 -> 2027 cutover
const DEFAULT_MONTHLY_RENT_CAD = 800.00;
const ONTARIO_HST_RATE = 0.13;
const DEFAULT_USD_TO_CAD_RATE = 1.39;

const pendingPayoutBatches = new Map(); // batchId -> staged single-worker payout batch
const pendingReceiptsById = new Map(); // receiptId -> staged receipt object
const pendingRentClaimsById = new Map(); // claimId -> staged rent payment object
const pendingColdPdfDeliveries = new Map(); // cleanPhoneDigits -> Array<{ pdfBuffer, fileName, captionText, signedBackupUrl, queuedAtMs, awaitingAsyncBounceOnly }>
const settledWeeklyEvents = []; // rolling in-memory ledger merged with live QBO queries for Bookkeeping digest

// Single-Flight QBO OAuth2 Rotation, Pro->Flash Circuit Breaker & Last-Fault Diagnostics State
let inFlightQboRefreshPromise = null;
let lastQboTokenRotatedAtMs = 0;
let lastQboApiFault = null; // Captures { status, code, message, detail, rawText, atMs } on rejected QBO requests
const FINANCE_PRO_COOLDOWN_MS = 10 * 60 * 1000;
let financeProCircuitOpenUntil = 0;

function recordFinanceMetric(metricName, count = 1, detail = '') {
  try {
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric(metricName, count, detail);
    }
  } catch (e) {}
}

/**
 * Fiscal Year-End & Timezone-Safe `America/Toronto` Date Helpers (V6.5.7 Section 1A):
 * Guarantees post-7:00 PM EST approvals on December 31 stay stamped in `2026-12-31` (FY2026)
 * instead of rolling into `2027-01-01` via UTC `new Date().toISOString().slice(0, 10)`.
 */
function getTorontoFinanceDateIso(epochOrIso = null) {
  try {
    const d = (epochOrIso !== null && epochOrIso !== undefined) ? new Date(epochOrIso) : new Date();
    if (!Number.isFinite(d.getTime())) {
      return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    }
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function getTorontoFinanceDateOffsetIso(daysOffset = 0, baseDateIso = null) {
  try {
    const anchorIso = (baseDateIso && /^\d{4}-\d{2}-\d{2}$/.test(String(baseDateIso)))
      ? String(baseDateIso)
      : getTorontoFinanceDateIso();
    const parts = anchorIso.split('-').map(Number);
    const utcNoon = Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
    const shifted = new Date(utcNoon + (Number(daysOffset || 0) * 24 * 60 * 60 * 1000));
    return shifted.toISOString().slice(0, 10);
  } catch (e) {
    return getTorontoFinanceDateIso(Date.now() + (Number(daysOffset || 0) * 24 * 60 * 60 * 1000));
  }
}

/**
 * UTF-8 Double-Encoding / Mojibake Sanitizer (V6.5.7 Section 1A):
 * Repairs Latin-1-misdecoded UTF-8 sequences (e.g. `Ã©` -> `é`, `â€”` -> `—`, `ðŸ§¾` -> `🧾`)
 * on localized WhatsApp voucher captions, receipt cards, and contractor names while leaving
 * clean Unicode emojis and accents untouched.
 */
function sanitizeUtf8MojibakeText(rawInput = '') {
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

/**
 * Live synchronized Map view (`pendingReceiptTriages`) used by `server.js` V6.5.7
 * (`/pending` orphan sweeper, `*9840` / travel-float drawdown, and `REIMB_NOW_` lookups).
 * Resolves seamlessly by `receiptId` (`DA_ZCXB_9A1B`), `expenseRef` (`ZCXB`), `#ZCXB`,
 * button payload IDs (`REIMB_NOW_ZCXB`, `RCPT_CORP_FJT7`), modifier suffixes (`_PAID`, `_VOID`),
 * full Airtable `dailyAssignmentRecordId` (`rec...`), or 4-char record tails.
 */
function findPendingReceiptByAnyRef(rawKey) {
  if (!rawKey) return null;
  const stripped = String(rawKey)
    .replace(/^(?:PENDING_)?(?:REIMB_NOW_|RCPT_(?:NOW|LABOR|ACCEPT|REIMB|COMPANY|CORP)_|#)/i, '')
    .replace(/(?:[_\s]+)(?:LABOR|LABOUR|INVOICE|COURT|TURF|PAID|ALREADY[_\s-]?PAID|SENT|PLUS[_\s-]?HST|ADD[_\s-]?HST|GROSS|VOID|DISMISS|CANCEL|SKIP)+$/ig, '')
    .replace(/^#/, '')
    .trim();
  if (!stripped) return null;
  if (pendingReceiptsById.has(stripped)) return pendingReceiptsById.get(stripped);

  const upper = stripped.toUpperCase();
  if (pendingReceiptsById.has(upper)) return pendingReceiptsById.get(upper);

  const tokens = upper.split('_').filter(Boolean);
  const refPrefix = (tokens[0] === 'DA' && tokens[1]) ? tokens[1] : tokens[0];

  for (const entry of pendingReceiptsById.values()) {
    if (!entry) continue;
    const eId = String(entry.receiptId || '').toUpperCase();
    const eRef = String(entry.expenseRef || '').replace(/^#/, '').toUpperCase();
    const daId = String(entry.dailyAssignmentRecordId || '').trim();
    const daUpper = daId.toUpperCase();
    const daTail = daUpper.length >= 4 ? daUpper.slice(-4) : '';
    if (
      eId === upper ||
      eRef === upper ||
      (daUpper && daUpper === upper) ||
      (daTail && daTail === upper) ||
      (refPrefix && refPrefix.length >= 4 && eRef === refPrefix)
    ) {
      return entry;
    }
  }
  return null;
}

const pendingReceiptTriages = new Map();
pendingReceiptTriages.get = function (key) {
  return findPendingReceiptByAnyRef(key) || undefined;
};
pendingReceiptTriages.has = function (key) {
  return Boolean(findPendingReceiptByAnyRef(key));
};
pendingReceiptTriages.set = function (key, val) {
  const targetKey = String(val?.receiptId || key || '').replace(/^#/, '').trim();
  if (targetKey) pendingReceiptsById.set(targetKey, val);
  return pendingReceiptTriages;
};
pendingReceiptTriages.delete = function (key) {
  const hit = findPendingReceiptByAnyRef(key);
  if (!hit) return false;
  return pendingReceiptsById.delete(hit.receiptId);
};
pendingReceiptTriages.entries = function () {
  return pendingReceiptsById.entries();
};
pendingReceiptTriages.values = function () {
  return pendingReceiptsById.values();
};
pendingReceiptTriages.keys = function () {
  return pendingReceiptsById.keys();
};
pendingReceiptTriages[Symbol.iterator] = function () {
  return pendingReceiptsById[Symbol.iterator]();
};
Object.defineProperty(pendingReceiptTriages, 'size', {
  get: () => pendingReceiptsById.size
});

let lastKnownFinanceConfig = null;
let bootHydrationTriggered = false;

/**
 * Captures `CONFIG` from `server.js` and guarantees `config.sendWhatsAppMessage` and
 * `config.sendWhatsAppButtons` are always bound (polymorphic 2-arg/3-arg and 3-arg/4-arg)
 * via `./whatsapp` so 4-argument `server.js` delegations (like `executeImmediateReceiptReimbursement`)
 * never drop WhatsApp progress or voucher replies.
 */
function captureFinanceConfig(config) {
  if (config && typeof config === 'object' && (config.airtable || config.qbo || config.meta || config.supabase)) {
    if (typeof config.sendWhatsAppMessage !== 'function') {
      config.sendWhatsAppMessage = async function financeBoundSendWhatsAppMessage(arg1, arg2, arg3) {
        const hasCfgFirst = Boolean(arg1 && typeof arg1 === 'object');
        const active = hasCfgFirst ? arg1 : config;
        const target = hasCfgFirst ? arg2 : arg1;
        const body = hasCfgFirst ? arg3 : arg2;
        const wa = getLazyWhatsappSingleton();
        if (wa && typeof wa.sendWhatsAppMessage === 'function') {
          return await wa.sendWhatsAppMessage(active, target, body);
        }
        return false;
      };
    }
    if (typeof config.sendWhatsAppButtons !== 'function') {
      config.sendWhatsAppButtons = async function financeBoundSendWhatsAppButtons(arg1, arg2, arg3, arg4) {
        const hasCfgFirst = Boolean(arg1 && typeof arg1 === 'object');
        const active = hasCfgFirst ? arg1 : config;
        const target = hasCfgFirst ? arg2 : arg1;
        const body = hasCfgFirst ? arg3 : arg2;
        const btns = hasCfgFirst ? arg4 : arg3;
        const wa = getLazyWhatsappSingleton();
        if (wa && typeof wa.sendWhatsAppButtons === 'function') {
          return await wa.sendWhatsAppButtons(active, target, body, btns);
        }
        return false;
      };
    }
    lastKnownFinanceConfig = config;
  }
  return lastKnownFinanceConfig;
}

function getVerifiedCompanyCardsList(config) {
  const activeCfg = captureFinanceConfig(config) || config;
  const fromCfg = activeCfg?.companyCards?.verifiedLast4;
  if (Array.isArray(fromCfg) && fromCfg.length > 0) {
    return fromCfg.map(v => String(v || '').replace(/\D/g, '').slice(-4)).filter(v => v.length === 4);
  }
  const envRaw = String(process.env.VERIFIED_BPC_CARD_LAST4 || '9840');
  const parsed = envRaw.split(/[\s,;]+/).map(v => v.replace(/\D/g, '').slice(-4)).filter(v => v.length === 4);
  return parsed.length > 0 ? parsed : ['9840'];
}

function extractAnchoredCardLast4(paymentHint = '', explicitLast4 = '') {
  const direct = String(explicitLast4 || '').replace(/\D/g, '');
  if (direct.length === 4) return direct;
  const hint = String(paymentHint || '').trim();
  if (!hint || /^unknown$/i.test(hint)) return '';
  const anchored = hint.match(/(?:visa|mc|mastercard|amex|debit|interac|card|acct|auth|chip|\*{2,}|x{2,}|\*)[\s#*:-]*(\d{4})\b/i);
  return anchored ? anchored[1] : '';
}

function sanitizeQboInvoicePayload(rawPayload = {}, opts = {}) {
  try {
    const payload = JSON.parse(JSON.stringify(rawPayload && typeof rawPayload === 'object' ? rawPayload : {}));
    const allowRentDoc = opts.isRentInvoice === true;
    const staleRentOrTenantRegex = /\bRNT-[A-Z0-9]+-[A-Z0-9]+\b|\bMORR\b/gi;

    if (typeof payload.DocNumber === 'string') {
      const trimmedDoc = payload.DocNumber.trim();
      if (!trimmedDoc || (!allowRentDoc && (/^RNT[-_]/i.test(trimmedDoc) || staleRentOrTenantRegex.test(trimmedDoc)))) {
        delete payload.DocNumber;
      }
    }

    if (!allowRentDoc) {
      if (typeof payload.PrivateNote === 'string') {
        payload.PrivateNote = payload.PrivateNote.replace(staleRentOrTenantRegex, '').replace(/\s{2,}/g, ' ').trim();
        if (!payload.PrivateNote) delete payload.PrivateNote;
      }
      if (payload.CustomerMemo && typeof payload.CustomerMemo.value === 'string') {
        payload.CustomerMemo.value = payload.CustomerMemo.value.replace(staleRentOrTenantRegex, '').replace(/\s{2,}/g, ' ').trim();
        if (!payload.CustomerMemo.value) delete payload.CustomerMemo;
      }
      if (Array.isArray(payload.Line)) {
        payload.Line = payload.Line.map(line => {
          if (!line || typeof line !== 'object') return line;
          const nextLine = { ...line };
          if (typeof nextLine.Description === 'string') {
            nextLine.Description = nextLine.Description
              .replace(staleRentOrTenantRegex, '')
              .replace(/\(\s*\)|\[\s*\]/g, '')
              .replace(/\s{2,}/g, ' ')
              .trim();
          }
          return nextLine;
        });
      }
    }

    return payload;
  } catch (err) {
    console.warn('[Finance Invoice Sanitizer Warning]:', err.message);
    return rawPayload;
  }
}

// ====================================================================
// 0. SHARED UTILITIES, LIVE WORKER HYDRATION, HST HELPERS & RBAC PILLS
// ====================================================================

function normalizeE164Digits(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  const hasPlus = str.startsWith('+');
  const hasDoubleZero = !hasPlus && str.startsWith('00');
  let digits = str.replace(/\D/g, '');
  if (!digits) return '';
  if (hasDoubleZero && digits.startsWith('00')) digits = digits.slice(2);
  digits = digits.replace(/^(44|33|49|31|32|41|43|46|48|351|353|358)0(\d{7,11})$/, '$1$2');
  if (!hasPlus && !hasDoubleZero && digits.length === 10) digits = '1' + digits;
  return digits;
}

function normalizeHstNumber(rawVal) {
  if (!rawVal) return null;
  const cleaned = String(rawVal).trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned || /^(N\/A|NONE|EXEMPT|NO|NULL|-)$/i.test(cleaned)) return null;
  return cleaned;
}

async function fetchLiveWorkersPool(config, fallbackWorkers = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (typeof activeCfg?.getCachedWorkers === 'function') {
    try {
      const fresh = await activeCfg.getCachedWorkers(true);
      if (Array.isArray(fresh) && fresh.length > 0) {
        return fresh;
      }
    } catch (err) {
      console.warn('[Finance Live Workers] Force refresh warning, falling back to cached list:', err.message);
    }
  }
  return Array.isArray(fallbackWorkers) ? fallbackWorkers : [];
}

function resolveFreshWorkerRecord(liveWorkers = [], workerRecord = null, workerId = null, workerName = '', vendorName = '', workerPhone = '') {
  if (!Array.isArray(liveWorkers) || liveWorkers.length === 0) return workerRecord || null;

  const targetId = workerId || workerRecord?.id || null;
  if (targetId) {
    const byId = liveWorkers.find(w => w && w.id === targetId);
    if (byId) return byId;
  }

  const cleanPhone = normalizeE164Digits(workerPhone || workerRecord?.fields?.['WhatsApp Number'] || '');
  if (cleanPhone && cleanPhone.length >= 10) {
    const byPhone = liveWorkers.find(w => {
      const wPhone = normalizeE164Digits(w?.fields?.['WhatsApp Number'] || w?.fields?.['Phone E164'] || w?.fields?.['Phone'] || '');
      return wPhone && (wPhone === cleanPhone || wPhone.slice(-10) === cleanPhone.slice(-10));
    });
    if (byPhone) return byPhone;
  }

  const strippedVendorHint = String(vendorName || '').replace(/\s*\((?:contractor|tenant|client)\)\s*$/i, '').trim();
  const targetNameLower = String(workerName || workerRecord?.fields?.['Full Name'] || '').trim().toLowerCase();
  const targetVendorLower = String(strippedVendorHint || workerRecord?.fields?.['QBO Vendor Name'] || '').trim().toLowerCase();

  if (targetVendorLower) {
    const byVendor = liveWorkers.find(w => String(w?.fields?.['QBO Vendor Name'] || '').trim().toLowerCase() === targetVendorLower);
    if (byVendor) return byVendor;
  }

  if (targetNameLower) {
    const byName = liveWorkers.find(w => String(w?.fields?.['Full Name'] || '').trim().toLowerCase() === targetNameLower);
    if (byName) return byName;
  }

  if (typeof lastKnownFinanceConfig?.findMatchingWorkerByFuzzyName === 'function' && (workerName || strippedVendorHint)) {
    const fuzzy = lastKnownFinanceConfig.findMatchingWorkerByFuzzyName(liveWorkers, workerName || strippedVendorHint);
    if (fuzzy) return fuzzy;
  }

  return workerRecord || null;
}

function computeSubcontractorTaxBreakdown(laborSubtotalCad, rawHstNumber, reimbursementGrossCad = 0) {
  const subtotal = Number(Math.max(0, parseFloat(laborSubtotalCad || 0)).toFixed(2));
  const reimbursement = Number(Math.max(0, parseFloat(reimbursementGrossCad || 0)).toFixed(2));
  const hstNumber = normalizeHstNumber(rawHstNumber);
  const hasHst = Boolean(hstNumber);
  const hstAmount = hasHst ? Number((subtotal * ONTARIO_HST_RATE).toFixed(2)) : 0;
  const totalAmount = Number((subtotal + hstAmount + reimbursement).toFixed(2));
  return { subtotal, reimbursement, hstNumber, hasHst, hstAmount, totalAmount };
}

function getWorkerNormalizedRoles(workerRecord) {
  if (!workerRecord || !workerRecord.fields) return [];
  if (workerRecord.fields['Active'] === false) return [];
  const rawRole = workerRecord.fields['Role'];
  return Array.isArray(rawRole)
    ? rawRole.map(r => String(r || '').trim().toLowerCase()).filter(Boolean)
    : String(rawRole || '').split(',').map(r => r.trim().toLowerCase()).filter(Boolean);
}

function workerHasPayrollPill(workerRecord) {
  return getWorkerNormalizedRoles(workerRecord).some(r => r === 'payroll');
}

function workerHasBookkeepingPill(workerRecord) {
  return getWorkerNormalizedRoles(workerRecord).some(r => r === 'bookkeeping' || r === 'bookkeeper');
}

/**
 * Executive Non-Billable Self-Payout Guardrail:
 * Returns true if the worker has `Executive Leadership` (like Bob or Rob) AND has no active
 * subcontractor `Pay Tier` (`Senior` / `Mid` / `Junior` / `Hourly Only`) AND no explicit
 * `Flat Court Rate`, `Turf Rate`, or `Hourly Rate` populated in Airtable `Workers`.
 */
function isExecutiveNonBillableWorker(workerRecord) {
  if (!workerRecord || !workerRecord.fields) return false;
  const f = workerRecord.fields;
  const roles = getWorkerNormalizedRoles(workerRecord);
  const isExec = roles.some(r => r.includes('executive'));
  if (!isExec) return false;

  const tier = String(f['Pay Tier'] || '').trim().toUpperCase();
  const hasExplicitTier = Boolean(tier && tier !== 'N/A' && tier !== 'NONE' && tier !== 'NAN');
  const parseRate = (v) => {
    const n = parseFloat(String(v ?? '').replace(/[^0-9.-]/g, ''));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const hasAnyRate =
    parseRate(f['Flat Court Rate']) > 0 ||
    parseRate(f['Turf Rate']) > 0 ||
    parseRate(f['Hourly Rate']) > 0;

  return !hasExplicitTier && !hasAnyRate;
}

async function resolvePayrollApproverPhones(config, preloadedWorkers = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  let workers = Array.isArray(preloadedWorkers) && preloadedWorkers.length > 0
    ? preloadedWorkers
    : null;

  if (!workers && typeof activeCfg?.getCachedWorkers === 'function') {
    try {
      workers = await activeCfg.getCachedWorkers();
    } catch (err) {
      console.warn('[Payroll RBAC] Worker cache lookup warning:', err.message);
    }
  }

  const botDigits = normalizeE164Digits(activeCfg?.meta?.botPhoneNumber || '12892217329');
  const payrollTargets = [];

  if (Array.isArray(workers)) {
    for (const w of workers) {
      if (!workerHasPayrollPill(w)) continue;
      const rawPhone = w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || w.fields?.['Mobile'];
      const clean = normalizeE164Digits(rawPhone);
      if (clean && clean !== botDigits && !payrollTargets.includes(clean)) {
        payrollTargets.push(clean);
      }
    }
  }

  if (payrollTargets.length > 0) {
    return payrollTargets;
  }

  const fallbackAdmin = normalizeE164Digits(activeCfg?.meta?.targetVerifiedPhone || '14379287172');
  return fallbackAdmin ? [fallbackAdmin] : [];
}

async function resolveBookkeepingPhones(config, preloadedWorkers = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  let workers = Array.isArray(preloadedWorkers) && preloadedWorkers.length > 0
    ? preloadedWorkers
    : null;

  if (!workers && typeof activeCfg?.getCachedWorkers === 'function') {
    try {
      workers = await activeCfg.getCachedWorkers(true);
    } catch (err) {
      console.warn('[Bookkeeping RBAC] Worker cache lookup warning:', err.message);
    }
  }

  const botDigits = normalizeE164Digits(activeCfg?.meta?.botPhoneNumber || '12892217329');
  const bookkeepingTargets = [];

  if (Array.isArray(workers)) {
    for (const w of workers) {
      if (!workerHasBookkeepingPill(w)) continue;
      const rawPhone = w.fields?.['WhatsApp Number'] || w.fields?.['Phone E164'] || w.fields?.['Phone'] || w.fields?.['Mobile'];
      const clean = normalizeE164Digits(rawPhone);
      if (clean && clean !== botDigits && !bookkeepingTargets.includes(clean)) {
        bookkeepingTargets.push(clean);
      }
    }
  }

  return bookkeepingTargets;
}

async function isAuthorizedPayrollApprover(config, callerPhoneOrThread) {
  const activeCfg = captureFinanceConfig(config) || config;
  const cleanCaller = normalizeE164Digits(callerPhoneOrThread);
  const masterPhone = normalizeE164Digits(activeCfg?.meta?.targetVerifiedPhone || '14379287172');
  if (cleanCaller && cleanCaller === masterPhone) return true;

  const approverPhones = await resolvePayrollApproverPhones(activeCfg);
  return approverPhones.includes(cleanCaller);
}

function buildMultipartBuffer(parts = [], boundary = `TitanOSBoundary${crypto.randomUUID().replace(/-/g, '')}`) {
  const chunks = [];
  for (const part of parts) {
    chunks.push(Buffer.from(`--${boundary}\r\n`, 'utf8'));
    chunks.push(Buffer.from(part.headers.join('\r\n') + '\r\n\r\n', 'utf8'));
    chunks.push(Buffer.isBuffer(part.body) ? part.body : Buffer.from(String(part.body || ''), 'utf8'));
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return { boundary, buffer: Buffer.concat(chunks) };
}

async function callFinanceGeminiJson(config, payload, preferFlashFirst = false) {
  const activeCfg = captureFinanceConfig(config) || config;
  const proEndpoint = String(activeCfg?.gemini?.endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent').trim();
  const flashEndpoint = proEndpoint.replace('gemini-2.5-pro', 'gemini-2.5-flash');
  const apiKey = String(activeCfg?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
  const proOpen = Date.now() < financeProCircuitOpenUntil;

  const endpoints = preferFlashFirst
    ? [
        { label: 'gemini-2.5-flash', url: `${flashEndpoint}?key=${apiKey}`, timeoutMs: 25000 },
        ...(!proOpen ? [{ label: 'gemini-2.5-pro', url: `${proEndpoint}?key=${apiKey}`, timeoutMs: GEMINI_TIMEOUT_MS }] : [])
      ]
    : [
        ...(!proOpen ? [{ label: 'gemini-2.5-pro', url: `${proEndpoint}?key=${apiKey}`, timeoutMs: 22000 }] : []),
        { label: 'gemini-2.5-flash', url: `${flashEndpoint}?key=${apiKey}`, timeoutMs: GEMINI_TIMEOUT_MS }
      ];

  const bodyStr = JSON.stringify(payload);
  let lastError = null;

  for (const ep of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ep.timeoutMs);
    try {
      const res = await fetch(ep.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        signal: controller.signal
      });
      clearTimeout(timer);

      if (res && res.ok) {
        if (ep.label === 'gemini-2.5-pro' && financeProCircuitOpenUntil !== 0) {
          financeProCircuitOpenUntil = 0;
        }
        return await res.json();
      }

      const status = res ? res.status : 'NET';
      const errBody = res ? await res.text().catch(() => '') : 'No response';
      lastError = new Error(`${ep.label} HTTP ${status}: ${errBody.slice(0, 160)}`);
      if (ep.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
        financeProCircuitOpenUntil = Date.now() + FINANCE_PRO_COOLDOWN_MS;
        recordFinanceMetric('gemini_flash_failovers', 1, `Finance HTTP ${status}`);
      }
      console.warn(`[Finance Gemini Cascade] ${lastError.message} — trying fallback...`);
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (ep.label === 'gemini-2.5-pro') {
        financeProCircuitOpenUntil = Date.now() + FINANCE_PRO_COOLDOWN_MS;
        recordFinanceMetric('gemini_flash_failovers', 1, `Finance ${err.message}`);
      }
      console.warn(`[Finance Gemini Cascade] ${ep.label} exception (${err.message}) — trying fallback...`);
    }
  }

  throw lastError || new Error('All Gemini endpoints failed in finance module.');
}

function recordSettledBookkeepingEvent(entry) {
  try {
    settledWeeklyEvents.push({
      ...entry,
      recordedAtMs: Date.now(),
      recordedDate: getTorontoFinanceDateIso()
    });
    if (settledWeeklyEvents.length > 250) {
      settledWeeklyEvents.splice(0, settledWeeklyEvents.length - 250);
    }
  } catch (e) {}
}

// ====================================================================
// 0B. ZERO-DEPENDENCY NATIVE PDF VOUCHER GENERATORS (SUBCONTRACTOR & RENT)
// ====================================================================

function sanitizePdfWinAnsiText(input) {
  const unmojibaked = sanitizeUtf8MojibakeText(String(input ?? ''));
  const foldedDiacritics = typeof unmojibaked.normalize === 'function'
    ? unmojibaked.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    : unmojibaked;

  return foldedDiacritics
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapPlainTextLines(text, maxChars = 46) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current.length + 1 + word.length) <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

function compileSinglePagePdfBufferFromOps(ops = []) {
  const contentStream = ops.join('\n');
  const streamBytes = Buffer.from(contentStream, 'ascii');

  const pdfObjects = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`,
    Buffer.concat([
      Buffer.from(`6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`, 'ascii'),
      streamBytes,
      Buffer.from(`\nendstream\nendobj\n`, 'ascii')
    ])
  ];

  const headerBuf = Buffer.from(`%PDF-1.4\n%\xE2\xE3\xCF\xD3\n`, 'binary');
  const bodyChunks = [headerBuf];
  const offsets = [0];
  let currentOffset = headerBuf.length;

  for (const obj of pdfObjects) {
    offsets.push(currentOffset);
    const buf = Buffer.isBuffer(obj) ? obj : Buffer.from(obj, 'ascii');
    bodyChunks.push(buf);
    currentOffset += buf.length;
  }

  const xrefStart = currentOffset;
  let xrefStr = `xref\n0 ${pdfObjects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    xrefStr += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  xrefStr += `trailer\n<< /Size ${pdfObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  bodyChunks.push(Buffer.from(xrefStr, 'ascii'));

  return Buffer.concat(bodyChunks);
}

/**
 * Determines whether a `billId` passed into PDF synthesis is an actual QuickBooks numeric
 * transaction ID rather than a placeholder (`null`, `'N/A (QBO sync skipped)'`, `'PAY1A2B'`, etc.).
 */
function isConfirmedQboNumericBillId(rawBillId) {
  const s = String(rawBillId ?? '').trim().replace(/^#/, '');
  if (!s) return false;
  if (/^(?:n\/a|pending|none|null|skipped|recorded)/i.test(s)) return false;
  if (/^PAY[A-F0-9]{4}$/i.test(s)) return false;
  return /^\d+$/.test(s);
}

function buildSubcontractorVoucherPdfBuffer({
  docNumber,
  billId,
  issueDate,
  vendorName,
  workerName,
  workerPhone,
  hstNumber = null,
  siteOrContext,
  description,
  rateBasis,
  subtotalCad = null,
  hstAmountCad = 0,
  reimbursementCad = 0,
  reimbursementSummary = '',
  interacAlreadySent = false,
  interacSentAmountCad = null,
  isAmended = false,
  amountCad
}) {
  const ops = [];
  const num = (v, fb = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };
  const txt = (x, y, fontKey, size, r, g, b, str) => {
    let blue = b;
    let textVal = str;
    if (textVal === undefined && typeof blue === 'string') {
      textVal = blue;
      blue = 0.18;
    }
    ops.push(
      `BT /${fontKey} ${num(size, 9)} Tf ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(blue).toFixed(3)} rg 1 0 0 1 ${num(x).toFixed(1)} ${num(y).toFixed(1)} Tm (${sanitizePdfWinAnsiText(textVal)}) Tj ET`
    );
  };
  const rectFill = (x, y, w, h, r, g, b) => {
    ops.push(`${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} rg ${num(x).toFixed(1)} ${num(y).toFixed(1)} ${num(w).toFixed(1)} ${num(h).toFixed(1)} re f`);
  };
  const rectStroke = (x, y, w, h, lineW, r, g, b) => {
    ops.push(`${num(lineW, 0.75).toFixed(2)} w ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} RG ${num(x).toFixed(1)} ${num(y).toFixed(1)} ${num(w).toFixed(1)} ${num(h).toFixed(1)} re S`);
  };
  const hLine = (x1, x2, y, lineW, r, g, b) => {
    ops.push(`${num(lineW, 0.5).toFixed(2)} w ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} RG ${num(x1).toFixed(1)} ${num(y).toFixed(1)} m ${num(x2).toFixed(1)} ${num(y).toFixed(1)} l S`);
  };

  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(hstAmountCad || 0);
  const reimbVal = Number(reimbursementCad || 0);
  const totalVal = Number(amountCad || 0);
  const subVal = subtotalCad !== null && subtotalCad !== undefined
    ? Number(subtotalCad)
    : Number(Math.max(0, totalVal - hstVal - reimbVal).toFixed(2));

  const hasConfirmedQboId = isConfirmedQboNumericBillId(billId);
  const cleanNumericBillId = hasConfirmedQboId ? String(billId).trim().replace(/^#/, '') : '';
  const effectiveIssueDate = issueDate || getTorontoFinanceDateIso();

  const formattedTotal = `$${totalVal.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CAD`;
  const cleanPhone = workerPhone ? `+${normalizeE164Digits(workerPhone)}` : '';

  const headerStatusText = isAmended
    ? 'AMENDED WITH CRA HST'
    : (interacAlreadySent ? 'APPROVED & E-TRANSFER SETTLED' : 'APPROVED FOR PAYMENT');

  let settlementBoxLine = 'Settlement: Interac e-Transfer / Direct';
  if (interacAlreadySent) {
    const sentNum = Number(interacSentAmountCad);
    if (Number.isFinite(sentNum) && sentNum > 0 && Math.abs(totalVal - sentNum) >= 0.01) {
      settlementBoxLine = `Settlement: Interac Sent ($${sentNum.toFixed(2)}; diff $${Math.abs(totalVal - sentNum).toFixed(2)})`;
    } else {
      settlementBoxLine = 'Settlement: Interac Sent (Settled - Do Not Re-Pay)';
    }
  }

  rectFill(0, 704, 612, 88, 0.059, 0.090, 0.165);
  rectFill(0, 700, 612, 4, 0.086, 0.639, 0.290);

  txt(48, 754, 'F2', 18, 1, 1, 1, 'BOUNCE PADEL COURTS LTD.');
  txt(48, 735, 'F1', 9.5, 0.78, 0.84, 0.92, isAmended
    ? 'AMENDED SUBCONTRACTOR SELF-BILLING INVOICE & HST VOUCHER'
    : 'SUBCONTRACTOR SELF-BILLING INVOICE & TAX REMITTANCE VOUCHER');
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, 'Ontario, Canada  |  Accounts Payable & Subcontractor Compliance Ledger');

  txt(400, 754, 'F2', 9.5, 0.45, 0.92, 0.62, headerStatusText);
  txt(400, 737, 'F1', 9, 0.90, 0.94, 0.98, `Voucher #: ${docNumber || (hasConfirmedQboId ? cleanNumericBillId : 'ISSUED')}`);
  txt(400, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Issue Date: ${effectiveIssueDate}`);

  rectFill(48, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(48, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(60, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'ISSUED BY (INDEPENDENT CONTRACTOR)');
  txt(60, 640, 'F2', 12, 0.07, 0.10, 0.17, vendorName || workerName || 'Subcontractor');
  if (workerName && vendorName && workerName.toLowerCase() !== vendorName.toLowerCase()) {
    txt(60, 624, 'F1', 9.5, 0.25, 0.30, 0.38, `Operative: ${workerName}`);
  } else {
    txt(60, 624, 'F1', 9.5, 0.25, 0.30, 0.38, 'Status: Independent Subcontractor');
  }
  if (cleanPhone) {
    txt(60, 608, 'F1', 9, 0.35, 0.40, 0.48, `WhatsApp / Tel: ${cleanPhone}`);
  }
  txt(
    60,
    591,
    cleanHst ? 'F2' : 'F1',
    8.5,
    cleanHst ? 0.06 : 0.38,
    cleanHst ? 0.38 : 0.46,
    cleanHst ? 0.18 : 0.54,
    cleanHst ? `GST/HST #: ${cleanHst}` : 'GST/HST #: Small Supplier (Exempt)'
  );

  rectFill(316, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(316, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(328, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'BILLED TO (PAYOR)');
  txt(328, 640, 'F2', 12, 0.07, 0.10, 0.17, 'Bounce Padel Courts Ltd.');
  txt(328, 624, 'F1', 9.5, 0.25, 0.30, 0.38, `Project / Period: ${String(siteOrContext || 'Field Operations').slice(0, 34)}`);
  txt(
    328,
    608,
    hasConfirmedQboId ? 'F1' : 'F2',
    8.8,
    hasConfirmedQboId ? 0.35 : 0.68,
    hasConfirmedQboId ? 0.40 : 0.32,
    hasConfirmedQboId ? 0.48 : 0.08,
    hasConfirmedQboId ? `QBO Ledger Bill ID: #${cleanNumericBillId}` : 'QBO Ledger Bill ID: N/A (QBO sync skipped)'
  );
  txt(328, 591, 'F1', 8.3, 0.40, 0.46, 0.54, settlementBoxLine);

  rectFill(48, 534, 516, 26, 0.098, 0.145, 0.240);
  txt(60, 543, 'F2', 9, 1, 1, 1, 'DESCRIPTION OF SERVICES & REIMBURSEMENTS');
  txt(350, 543, 'F2', 9, 1, 1, 1, 'RATE BASIS');
  txt(482, 543, 'F2', 9, 1, 1, 1, 'AMOUNT (CAD)');

  const descLines = wrapPlainTextLines(description || 'Subcontractor Court Installation / Field Services', 46);
  const hasReimbLine = reimbVal > 0;
  const extraReimbHeight = hasReimbLine ? 26 : 0;
  const rowHeight = Math.max(58, 26 + descLines.length * 14 + extraReimbHeight);
  const rowBottomY = 534 - rowHeight;

  rectFill(48, rowBottomY, 516, rowHeight, 1, 1, 1);
  rectStroke(48, rowBottomY, 516, rowHeight, 0.75, 0.82, 0.86, 0.91);

  descLines.forEach((line, idx) => {
    txt(60, 514 - idx * 14, idx === 0 ? 'F2' : 'F1', 9.5, 0.10, 0.14, 0.20, line);
  });
  txt(350, 514, 'F1', 9.5, 0.20, 0.25, 0.33, String(rateBasis || 'Approved Rate').slice(0, 22));
  txt(482, 514, 'F2', 10, 0.07, 0.10, 0.17, `$${subVal.toFixed(2)}`);

  if (hasReimbLine) {
    const reimbY = 514 - descLines.length * 14 - 8;
    hLine(58, 554, reimbY + 11, 0.4, 0.86, 0.89, 0.93);
    const reimbDesc = String(reimbursementSummary || 'Out-of-Pocket Expense Receipt Reimbursement (Incl. Merchant HST)').slice(0, 48);
    txt(60, reimbY - 2, 'F1', 9, 0.14, 0.22, 0.32, reimbDesc);
    txt(350, reimbY - 2, 'F1', 8.5, 0.28, 0.34, 0.42, 'Receipt Pass-Through');
    txt(482, reimbY - 2, 'F2', 9.5, 0.07, 0.10, 0.17, `$${reimbVal.toFixed(2)}`);
  }

  const summaryBoxHeight = hasReimbLine ? 104 : 86;
  const summaryTopY = rowBottomY - 16;
  rectFill(316, summaryTopY - summaryBoxHeight, 248, summaryBoxHeight, 0.955, 0.985, 0.965);
  rectStroke(316, summaryTopY - summaryBoxHeight, 248, summaryBoxHeight, 1.0, 0.086, 0.639, 0.290);

  txt(330, summaryTopY - 20, 'F1', 9.5, 0.25, 0.30, 0.38, 'Services Subtotal:');
  txt(476, summaryTopY - 20, 'F1', 9.5, 0.15, 0.20, 0.28, `$${subVal.toFixed(2)}`);

  if (cleanHst && hstVal > 0) {
    txt(330, summaryTopY - 37, 'F1', 9, 0.20, 0.28, 0.38, 'Ontario HST (13%):');
    txt(476, summaryTopY - 37, 'F1', 9, 0.15, 0.20, 0.28, `$${hstVal.toFixed(2)}`);
  } else {
    txt(330, summaryTopY - 37, 'F1', 9, 0.35, 0.40, 0.48, 'Contractor HST:');
    txt(476, summaryTopY - 37, 'F1', 9, 0.35, 0.40, 0.48, '$0.00 (Exempt)');
  }

  if (hasReimbLine) {
    txt(330, summaryTopY - 54, 'F1', 9, 0.18, 0.26, 0.36, 'Receipts (Incl. HST):');
    txt(476, summaryTopY - 54, 'F1', 9, 0.15, 0.20, 0.28, `$${reimbVal.toFixed(2)}`);
    hLine(328, 552, summaryTopY - 64, 0.6, 0.72, 0.84, 0.76);
    txt(330, summaryTopY - 84, 'F2', 11, 0.06, 0.38, 0.18, 'TOTAL APPROVED:');
    txt(448, summaryTopY - 84, 'F2', 11.5, 0.06, 0.38, 0.18, formattedTotal);
  } else {
    hLine(328, 552, summaryTopY - 50, 0.6, 0.72, 0.84, 0.76);
    txt(330, summaryTopY - 70, 'F2', 11, 0.06, 0.38, 0.18, 'TOTAL APPROVED:');
    txt(448, summaryTopY - 70, 'F2', 11.5, 0.06, 0.38, 0.18, formattedTotal);
  }

  const noteBoxY = 124;
  rectFill(48, noteBoxY, 516, 86, 0.975, 0.978, 0.985);
  rectStroke(48, noteBoxY, 516, 86, 0.6, 0.84, 0.87, 0.92);

  txt(60, noteBoxY + 66, 'F2', 9, 0.15, 0.20, 0.30, 'INDEPENDENT CONTRACTOR TAX & RECORDKEEPING NOTICE');
  txt(60, noteBoxY + 49, 'F1', 8.5, 0.30, 0.35, 0.43, '1. Retain this PDF voucher for your annual income tax filing (CRA Form T2125 / Corporate return).');
  txt(60, noteBoxY + 35, 'F1', 8.5, 0.30, 0.35, 0.43, '2. Out-of-pocket expense reimbursements are paid at 100% gross receipt total (including merchant HST).');
  txt(60, noteBoxY + 22, 'F1', 8.5, 0.30, 0.35, 0.43, cleanHst
    ? `3. Contractor services HST collected under CRA Registration #${cleanHst} must be remitted to the CRA.`
    : '3. Independent subcontractors are responsible for applicable income tax, CPP, and GST/HST obligations.');
  txt(
    60,
    noteBoxY + 8,
    'F1',
    8.5,
    0.30,
    0.35,
    0.43,
    hasConfirmedQboId
      ? `4. Synchronized with QuickBooks Online AP (Bill #${docNumber || cleanNumericBillId} / Txn ID ${cleanNumericBillId}).`
      : `4. QuickBooks Online AP Status: N/A (QBO sync skipped for Voucher #${docNumber || 'ISSUED'} - queued for /resync-qbo).`
  );

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.7 on ${effectiveIssueDate} (America/Toronto)`);
  txt(412, 72, 'F1', 8, 0.48, 0.53, 0.60, 'Bounce Padel Courts Ltd. - Confidential');

  return compileSinglePagePdfBufferFromOps(ops);
}

function buildRentReceiptVoucherPdfBuffer({
  voucherNumber,
  qboSalesReceiptId,
  issueDate,
  tenantName,
  tenantPhone,
  rentalPeriodLabel,
  paymentMethodLabel,
  amountCad,
  notes = ''
}) {
  const ops = [];
  const num = (v, fb = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };
  const txt = (x, y, fontKey, size, r, g, b, str) => {
    let blue = b;
    let textVal = str;
    if (textVal === undefined && typeof blue === 'string') {
      textVal = blue;
      blue = 0.18;
    }
    ops.push(
      `BT /${fontKey} ${num(size, 9)} Tf ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(blue).toFixed(3)} rg 1 0 0 1 ${num(x).toFixed(1)} ${num(y).toFixed(1)} Tm (${sanitizePdfWinAnsiText(textVal)}) Tj ET`
    );
  };
  const rectFill = (x, y, w, h, r, g, b) => {
    ops.push(`${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} rg ${num(x).toFixed(1)} ${num(y).toFixed(1)} ${num(w).toFixed(1)} ${num(h).toFixed(1)} re f`);
  };
  const rectStroke = (x, y, w, h, lineW, r, g, b) => {
    ops.push(`${num(lineW, 0.75).toFixed(2)} w ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} RG ${num(x).toFixed(1)} ${num(y).toFixed(1)} ${num(w).toFixed(1)} ${num(h).toFixed(1)} re S`);
  };
  const hLine = (x1, x2, y, lineW, r, g, b) => {
    ops.push(`${num(lineW, 0.5).toFixed(2)} w ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} RG ${num(x1).toFixed(1)} ${num(y).toFixed(1)} m ${num(x2).toFixed(1)} ${num(y).toFixed(1)} l S`);
  };

  const totalVal = Number(Math.max(0, parseFloat(amountCad || DEFAULT_MONTHLY_RENT_CAD)).toFixed(2));
  const formattedTotal = `$${totalVal.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CAD`;
  const cleanPhone = tenantPhone ? `+${normalizeE164Digits(tenantPhone)}` : '';
  const effectiveIssueDate = issueDate || getTorontoFinanceDateIso();
  const hasRealSrId = isConfirmedQboNumericBillId(qboSalesReceiptId);
  const cleanSrId = hasRealSrId ? String(qboSalesReceiptId).trim().replace(/^#/, '') : '';

  rectFill(0, 704, 612, 88, 0.059, 0.090, 0.165);
  rectFill(0, 700, 612, 4, 0.086, 0.639, 0.290);

  txt(48, 754, 'F2', 18, 1, 1, 1, 'BOUNCE PADEL COURTS LTD.');
  txt(48, 735, 'F1', 10, 0.78, 0.84, 0.92, 'OFFICIAL RENT PAYMENT RECEIPT & LEDGER VOUCHER');
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, 'Ontario, Canada  |  Verified QuickBooks Online Receipt');

  txt(412, 754, 'F2', 11, 0.45, 0.92, 0.62, 'PAID & VERIFIED');
  txt(412, 737, 'F1', 9, 0.90, 0.94, 0.98, `Receipt #: ${voucherNumber}`);
  txt(412, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Date Issued: ${effectiveIssueDate}`);

  rectFill(48, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(48, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(60, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'RECEIVED FROM (TENANT / PAYOR)');
  txt(60, 638, 'F2', 12, 0.07, 0.10, 0.17, tenantName || 'Tenant');
  txt(60, 620, 'F1', 9.5, 0.25, 0.30, 0.38, `Rental Period: ${rentalPeriodLabel}`);
  if (cleanPhone) {
    txt(60, 603, 'F1', 9, 0.35, 0.40, 0.48, `WhatsApp / Tel: ${cleanPhone}`);
  }
  txt(60, 588, 'F1', 8.5, 0.38, 0.45, 0.54, `Method: ${paymentMethodLabel}`);

  rectFill(316, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(316, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(328, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'RECEIVED BY (LANDLORD / PAYEE)');
  txt(328, 638, 'F2', 12, 0.07, 0.10, 0.17, 'Bounce Padel Courts Ltd.');
  txt(328, 620, 'F1', 9.5, 0.25, 0.30, 0.38, 'Jurisdiction: Province of Ontario, Canada');
  txt(
    328,
    603,
    'F1',
    9,
    0.35,
    0.40,
    0.48,
    hasRealSrId ? `QBO SalesReceipt ID: #${cleanSrId}` : 'QBO SalesReceipt ID: N/A (QBO sync skipped)'
  );
  txt(328, 588, 'F1', 8.5, 0.40, 0.46, 0.54, 'Status: Cleared & Posted to General Ledger');

  rectFill(48, 530, 516, 26, 0.098, 0.145, 0.240);
  txt(60, 539, 'F2', 9, 1, 1, 1, 'DESCRIPTION');
  txt(335, 539, 'F2', 9, 1, 1, 1, 'PAYMENT METHOD');
  txt(482, 539, 'F2', 9, 1, 1, 1, 'AMOUNT (CAD)');

  rectFill(48, 462, 516, 68, 1, 1, 1);
  rectStroke(48, 462, 516, 68, 0.75, 0.82, 0.86, 0.91);

  txt(60, 508, 'F2', 10, 0.10, 0.14, 0.20, `Monthly Rent Payment - ${rentalPeriodLabel}`);
  txt(
    60,
    490,
    'F1',
    8.5,
    0.32,
    0.38,
    0.46,
    notes ? `Note: ${String(notes).slice(0, 65)}` : 'Rent payment received in full for specified rental period.'
  );
  txt(335, 508, 'F1', 9.5, 0.20, 0.25, 0.33, String(paymentMethodLabel).slice(0, 24));
  txt(482, 508, 'F2', 10.5, 0.07, 0.10, 0.17, `$${totalVal.toFixed(2)}`);

  rectFill(316, 366, 248, 78, 0.955, 0.985, 0.965);
  rectStroke(316, 366, 248, 78, 1.0, 0.086, 0.639, 0.290);

  txt(330, 424, 'F1', 9.5, 0.25, 0.30, 0.38, 'Rent Amount Received:');
  txt(476, 424, 'F1', 9.5, 0.15, 0.20, 0.28, `$${totalVal.toFixed(2)}`);
  txt(330, 407, 'F1', 9, 0.35, 0.40, 0.48, 'Balance Remaining (Period):');
  txt(476, 407, 'F1', 9, 0.35, 0.40, 0.48, '$0.00');
  hLine(328, 552, 396, 0.6, 0.72, 0.84, 0.76);
  txt(330, 378, 'F2', 11, 0.06, 0.38, 0.18, 'TOTAL PAID:');
  txt(448, 378, 'F2', 11.5, 0.06, 0.38, 0.18, formattedTotal);

  const noteBoxY = 124;
  rectFill(48, noteBoxY, 516, 74, 0.975, 0.978, 0.985);
  rectStroke(48, noteBoxY, 516, 74, 0.6, 0.84, 0.87, 0.92);

  txt(60, noteBoxY + 54, 'F2', 9, 0.15, 0.20, 0.30, 'ONTARIO RENT RECEIPT & RECORDKEEPING NOTICE');
  txt(60, noteBoxY + 37, 'F1', 8.5, 0.30, 0.35, 0.43, '1. Retain this official PDF receipt for personal recordkeeping and Ontario tax filings.');
  txt(
    60,
    noteBoxY + 23,
    'F1',
    8.5,
    0.30,
    0.35,
    0.43,
    hasRealSrId
      ? `2. Synchronized with QuickBooks Online (Receipt #${voucherNumber} / SalesReceipt ID #${cleanSrId}).`
      : `2. QuickBooks Online Status: N/A (QBO sync skipped for Receipt #${voucherNumber}).`
  );
  txt(60, noteBoxY + 9, 'F1', 8.5, 0.30, 0.35, 0.43, '3. Thank you for your prompt rent payment.');

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.7 on ${effectiveIssueDate} (America/Toronto)`);
  txt(412, 72, 'F1', 8, 0.48, 0.53, 0.60, 'Bounce Padel Courts Ltd. - Official Receipt');

  return compileSinglePagePdfBufferFromOps(ops);
}

// ====================================================================
// 0C. SUPABASE ARCHIVAL, QBO ATTACHABLE UPLOAD & COLD-SAFE WHATSAPP PDF ENGINE
// ====================================================================

function resolveMetaCredentials(config) {
  const activeCfg = captureFinanceConfig(config) || config;
  const clean = (v) => (v === undefined || v === null) ? '' : String(v).replace(/[\r\n\t]/g, '').trim();
  const phoneNumberId = clean(
    activeCfg?.meta?.phoneNumberId ||
    process.env.META_PHONE_NUMBER_ID ||
    process.env.WHATSAPP_PHONE_NUMBER_ID ||
    process.env.WA_PHONE_NUMBER_ID ||
    process.env.PHONE_NUMBER_ID
  );
  const accessToken = clean(
    activeCfg?.meta?.accessToken ||
    process.env.META_ACCESS_TOKEN ||
    process.env.WHATSAPP_ACCESS_TOKEN ||
    process.env.WA_ACCESS_TOKEN ||
    process.env.WHATSAPP_TOKEN ||
    process.env.WA_TOKEN
  );
  const graphApiUrl = (clean(activeCfg?.meta?.graphApiUrl) || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');
  return { phoneNumberId, accessToken, graphApiUrl };
}

function postRawHttpsBuffer(targetUrl, headers = {}, bodyBuffer, timeoutMs = 25000) {
  return new Promise((resolve, reject) => {
    try {
      const parsed = new URL(targetUrl);
      const payload = Buffer.isBuffer(bodyBuffer)
        ? bodyBuffer
        : Buffer.from(bodyBuffer || '');

      const reqHeaders = {
        ...headers,
        'Content-Length': String(payload.length)
      };

      const req = https.request(
        {
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port || 443,
          path: `${parsed.pathname}${parsed.search}`,
          method: 'POST',
          headers: reqHeaders
        },
        (res) => {
          const chunks = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => {
            const rawBody = Buffer.concat(chunks).toString('utf8');
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 0,
              bodyText: rawBody
            });
          });
        }
      );

      req.setTimeout(timeoutMs, () => {
        req.destroy(new Error(`HTTPS POST timeout after ${timeoutMs}ms`));
      });
      req.on('error', (err) => reject(err));
      req.write(payload);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}

async function fetchBinaryBufferFromUrl(remoteUrl, timeoutMs = 15000) {
  if (!remoteUrl || typeof remoteUrl !== 'string' || !/^https?:\/\//i.test(remoteUrl)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(remoteUrl, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    if (!res || !res.ok) return null;
    const rawMime = String(res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
    const mimeType = rawMime.includes('png') ? 'image/png' : (rawMime.includes('pdf') ? 'application/pdf' : 'image/jpeg');
    const arrBuf = await res.arrayBuffer();
    const buf = Buffer.from(arrBuf);
    if (!buf || buf.length < 256) return null;
    return { buffer: buf, mimeType };
  } catch (err) {
    clearTimeout(timer);
    console.warn('[Vault Binary Re-Fetch Warning]:', err.message);
    return null;
  }
}

async function archiveBinaryToSupabaseVault(config, fileBuffer, fileName, contentType = 'application/pdf', prefix = 'vouchers') {
  const activeCfg = captureFinanceConfig(config) || config;
  const supaUrl = String(activeCfg?.supabase?.url || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supaKey = String(activeCfg?.supabase?.serviceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!supaUrl || !supaKey || !fileBuffer) return null;

  try {
    const torontoIso = getTorontoFinanceDateIso();
    const yyyy = torontoIso.slice(0, 4);
    const mm = torontoIso.slice(5, 7);
    const safeName = String(fileName || 'artifact.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
    const objectPath = `${yyyy}/${mm}/${prefix}_${crypto.randomUUID().slice(0, 8)}_${safeName}`;
    const bucket = String(activeCfg?.supabase?.bucket || process.env.STORAGE_BUCKET || process.env.SUPABASE_MEDIA_BUCKET || 'titan-private-media').trim();
    const rawBuf = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);

    let upRes = await postRawHttpsBuffer(
      `${supaUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        'Authorization': `Bearer ${supaKey}`,
        'apikey': supaKey,
        'Content-Type': contentType,
        'x-upsert': 'true'
      },
      rawBuf,
      20000
    );

    if (!upRes.ok && contentType === 'application/pdf') {
      upRes = await postRawHttpsBuffer(
        `${supaUrl}/storage/v1/object/${bucket}/${objectPath}`,
        {
          'Authorization': `Bearer ${supaKey}`,
          'apikey': supaKey,
          'Content-Type': 'application/octet-stream',
          'x-upsert': 'true'
        },
        rawBuf,
        20000
      );
    }

    if (!upRes.ok) {
      console.warn(`[Supabase Vault Upload Warning] HTTP ${upRes.status} on ${bucket}/${objectPath}: ${upRes.bodyText.slice(0, 180)}`);
      return null;
    }

    const signCtrl = new AbortController();
    const signTimer = setTimeout(() => signCtrl.abort(), 15000);
    let signRes = null;
    try {
      signRes = await fetch(`${supaUrl}/storage/v1/object/sign/${bucket}/${objectPath}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supaKey}`,
          'apikey': supaKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ expiresIn: 604800 }),
        signal: signCtrl.signal
      });
    } finally {
      clearTimeout(signTimer);
    }

    if (!signRes || !signRes.ok) {
      const signErrTxt = signRes ? await signRes.text().catch(() => '') : '';
      console.warn(`[Supabase Vault Sign Warning] HTTP ${signRes ? signRes.status : 'NET'}: ${signErrTxt.slice(0, 160)}`);
      return null;
    }

    const signData = await signRes.json();
    const rawSigned = signData?.signedURL || signData?.signedUrl || '';
    if (!rawSigned) return null;
    return rawSigned.startsWith('http')
      ? rawSigned
      : `${supaUrl}/storage/v1${rawSigned.startsWith('/') ? '' : '/'}${rawSigned}`;
  } catch (err) {
    console.warn('[Supabase Vault Archival Exception]:', err.message);
    return null;
  }
}

async function archivePdfToSupabaseVault(config, pdfBuffer, fileName) {
  return await archiveBinaryToSupabaseVault(config, pdfBuffer, fileName, 'application/pdf', 'vouchers');
}

async function attachFileToQboEntity(config, entityType, entityId, fileBuffer, fileName, mimeType = 'application/pdf', signedVaultUrl = null, isRetry = false) {
  const activeCfg = captureFinanceConfig(config) || config;
  const companyId = String(activeCfg?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
  if (!companyId || !entityType || !entityId || !isConfirmedQboNumericBillId(entityId) || !fileBuffer) return false;

  if (!activeCfg?.qbo?.accessToken || !activeCfg?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(activeCfg);
  }

  const safeQboFileName = String(fileName || 'Voucher.pdf')
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/_+/g, '_');

  const baseUrl = String(activeCfg?.qbo?.baseUrl || 'https://quickbooks.api.intuit.com/v3/company')
    .trim()
    .replace(/\/+$/, '');
  const uploadUrl = `${baseUrl}/${companyId}/upload?minorversion=73`;

  const metadataJson = JSON.stringify({
    AttachableRef: [{
      EntityRef: {
        type: String(entityType),
        value: String(entityId)
      }
    }],
    FileName: safeQboFileName,
    ContentType: mimeType
  });

  const { boundary, buffer } = buildMultipartBuffer([
    {
      headers: [
        `Content-Disposition: form-data; name="file_metadata_01"; filename="attachment.json"`,
        `Content-Type: application/json; charset=UTF-8`,
        `Content-Transfer-Encoding: 8bit`
      ],
      body: Buffer.from(metadataJson, 'utf8')
    },
    {
      headers: [
        `Content-Disposition: form-data; name="file_content_01"; filename="${safeQboFileName}"`,
        `Content-Type: ${mimeType}`,
        `Content-Transfer-Encoding: binary`
      ],
      body: Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer)
    }
  ]);

  try {
    const res = await postRawHttpsBuffer(
      uploadUrl,
      {
        'Authorization': `Bearer ${String(activeCfg?.qbo?.accessToken || '').trim()}`,
        'Accept': 'application/json',
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      buffer,
      QBO_REQUEST_TIMEOUT_MS
    );

    if (res.status === 401 && !isRetry) {
      await refreshQboToken(activeCfg);
      if (activeCfg?.qbo?.accessToken) {
        return await attachFileToQboEntity(activeCfg, entityType, entityId, fileBuffer, safeQboFileName, mimeType, signedVaultUrl, true);
      }
      return false;
    }

    if (res.ok) {
      let data = {};
      try { data = JSON.parse(res.bodyText || '{}'); } catch (e) {}
      const attachResp = data?.AttachableResponse?.[0];
      if (attachResp?.Attachable?.Id || !attachResp?.Fault) {
        console.log(`[QBO Attachable] Attached ${safeQboFileName} to QBO ${entityType} #${entityId}.`);
        return true;
      }
      console.warn(`[QBO Upload Fault] ${safeQboFileName} on ${entityType} #${entityId}:`, JSON.stringify(attachResp.Fault).slice(0, 220));
    } else {
      console.warn(`[QBO Upload Warning] HTTP ${res.status} attaching ${safeQboFileName} to ${entityType} #${entityId}: ${res.bodyText.slice(0, 220)}`);
    }
  } catch (err) {
    console.warn(`[QBO Upload Exception] ${safeQboFileName}:`, err.message);
  }

  try {
    const noteBody = signedVaultUrl
      ? `Titan OS Tax Voucher PDF (${safeQboFileName}): ${signedVaultUrl}`
      : `Titan OS Tax Voucher (${safeQboFileName}) — verified on ${getTorontoFinanceDateIso()}.`;
    const noteAttachRes = await qboApiRequest(activeCfg, '/attachable', 'POST', {
      Note: noteBody,
      IncludeOnSend: false,
      AttachableRef: [{
        EntityRef: {
          type: String(entityType),
          value: String(entityId)
        }
      }]
    });
    if (noteAttachRes?.Attachable?.Id) {
      console.log(`[QBO Attachable Note Fallback] Linked ${safeQboFileName} note to QBO ${entityType} #${entityId}.`);
      return true;
    }
  } catch (noteErr) {
    console.warn('[QBO Attachable Note Fallback Warning]:', noteErr.message);
  }

  return false;
}
// === END OF FINANCE.JS CHUNK 1 OF 5 ===
// === START OF FINANCE.JS CHUNK 2 OF 5 ===
/**
 * 6-Language Localized Voucher Caption Builder (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`)
 * with UTF-8 Mojibake Sanitization & `INTERAC_ALREADY_SENT` Settlement Awareness (V6.5.7 Section 1A).
 */
function buildLocalizedVoucherCaption({
  workerLanguage,
  vendorName,
  docNumber,
  description,
  amountCad,
  hstNumber = null,
  hstAmountCad = 0,
  reimbursementCad = 0,
  interacAlreadySent = false,
  isAmended = false
}) {
  const lang = String(workerLanguage || 'en').trim().toLowerCase();
  const safeVendor = sanitizeUtf8MojibakeText(vendorName || 'Independent Contractor');
  const safeDesc = sanitizeUtf8MojibakeText(description || 'Subcontractor Services');
  const amtStr = `$${Number(amountCad || 0).toFixed(2)} CAD`;
  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(hstAmountCad || 0);
  const reimbVal = Number(reimbursementCad || 0);

  const hstLine = cleanHst && hstVal > 0 ? `\n🍁 *HST (13% | ${cleanHst}):* $${hstVal.toFixed(2)} CAD` : '';
  const reimbLineEn = reimbVal > 0 ? `\n🧾 *Receipts Reimbursed (100% Incl. HST):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLineEs = reimbVal > 0 ? `\n🧾 *Reembolso de Recibos (100% Inc. HST):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLineFr = reimbVal > 0 ? `\n🧾 *Remboursement des reçus (100 % taxes incl.) :* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLineSw = reimbVal > 0 ? `\n🧾 *Marejesho ya Risiti (100% pamoja na HST):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLineHi = reimbVal > 0 ? `\n🧾 *रसीद प्रतिपूर्ति (100% HST सहित):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLinePa = reimbVal > 0 ? `\n🧾 *ਰਸੀਦਾਂ ਦੀ ਵਾਪਸੀ (100% HST ਸਮੇਤ):* $${reimbVal.toFixed(2)} CAD` : '';

  let rawOut = '';

  if (lang === 'es' || lang.startsWith('span')) {
    rawOut =
      `🧾 *${isAmended ? 'COMPROBANTE ACTUALIZADO CON HST' : 'COMPROBANTE DE PAGO / FACTURA FISCAL'}*\n` +
      `──────────────────────────────\n` +
      `📄 *Ref:* #${docNumber}\n` +
      `👤 *Contratista:* ${safeVendor}\n` +
      `🛠️ *Detalle:* ${safeDesc}${hstLine}${reimbLineEs}\n` +
      `💰 *Total Aprobado:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Descarga y guarda este PDF adjunto para tus registros contables e impuestos.${interacAlreadySent ? ' (Transferencia Interac ya enviada).' : ''}_`;
  } else if (lang === 'fr' || lang.startsWith('fr')) {
    const frSettlement = interacAlreadySent
      ? 'Votre virement Interac a déjà été envoyé.'
      : "Votre virement Interac est en file d'attente.";
    rawOut =
      `🧾 *${isAmended ? 'BORDEREAU FISCAL MODIFIÉ (TVH AJOUTÉE)' : 'FACTURE / BORDEREAU FISCAL DE SOUS-TRAITANT (PDF)'}*\n` +
      `──────────────────────────────\n` +
      `📄 *Réf. :* #${docNumber}\n` +
      `👤 *Entrepreneur :* ${safeVendor}\n` +
      `🛠️ *Travaux :* ${safeDesc}${hstLine}${reimbLineFr}\n` +
      `💰 *Total approuvé :* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Téléchargez et conservez ce PDF ci-joint pour vos dossiers fiscaux. ${frSettlement}_`;
  } else if (lang === 'sw' || lang.startsWith('swah')) {
    rawOut =
      `🧾 *STAKABADHI YA MALIPO NA KODI (PDF)*\n` +
      `──────────────────────────────\n` +
      `📄 *Namba:* #${docNumber}\n` +
      `👤 *Mkandarasi:* ${safeVendor}\n` +
      `🛠️ *Kazi:* ${safeDesc}${hstLine}${reimbLineSw}\n` +
      `💰 *Jumla Iliyoidhinishwa:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Pakua na uhifadhi PDF hii kwa kumbukumbu zako za kodi na uhasibu._`;
  } else if (lang === 'hi' || lang.startsWith('hind')) {
    rawOut =
      `🧾 *भुगतान एवं टैक्स वाउचर (PDF)*\n` +
      `──────────────────────────────\n` +
      `📄 *वाउचर नं:* #${docNumber}\n` +
      `👤 *कॉन्ट्रैक्टर:* ${safeVendor}\n` +
      `🛠️ *कार्य विवरण:* ${safeDesc}${hstLine}${reimbLineHi}\n` +
      `💰 *कुल स्वीकृत राशि:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_कृपया अपने टैक्स रिकॉर्ड के लिए इस PDF को डाउनलोड करके सुरक्षित रखें।_`;
  } else if (lang === 'pa' || lang.startsWith('punj')) {
    rawOut =
      `🧾 *ਪੇਮੈਂਟ ਅਤੇ ਟੈਕਸ ਇਨਵੌਇਸ ਵਾਊਚਰ (PDF)*\n` +
      `──────────────────────────────\n` +
      `📄 *ਇਨਵੌਇਸ ਨੰ:* #${docNumber}\n` +
      `👤 *ਠੇਕੇਦਾਰ:* ${safeVendor}\n` +
      `🛠️ *ਵੇਰਵਾ:* ${safeDesc}${hstLine}${reimbLinePa}\n` +
      `💰 *ਕੁੱਲ ਮਨਜ਼ੂਰ ਰਕਮ:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਟੈਕਸ ਰਿਕਾਰਡ ਲਈ ਇਸ PDF ਨੂੰ ਡਾਊਨਲੋਡ ਕਰਕੇ ਸੰਭਾਲ ਲਵੋ।_`;
  } else {
    rawOut =
      `🧾 *${isAmended ? 'AMENDED SUBCONTRACTOR TAX VOUCHER (HST ADDED)' : 'SUBCONTRACTOR INVOICE / TAX VOUCHER'}*\n` +
      `──────────────────────────────\n` +
      `📄 *Invoice Ref:* #${docNumber}\n` +
      `👤 *Contractor:* ${safeVendor}\n` +
      `🛠️ *Scope:* ${safeDesc}${hstLine}${reimbLineEn}\n` +
      `💰 *Total Approved:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Download and save this attached PDF for your independent contractor tax records.${interacAlreadySent ? ' (Interac e-Transfer already settled).' : ''}_`;
  }

  return sanitizeUtf8MojibakeText(rawOut);
}

function pruneExpiredColdPdfQueue() {
  const now = Date.now();
  for (const [phoneKey, list] of pendingColdPdfDeliveries.entries()) {
    const fresh = (Array.isArray(list) ? list : []).filter(
      item => item && (now - (item.queuedAtMs || 0) <= COLD_PDF_QUEUE_TTL_MS)
    );
    if (fresh.length === 0) {
      pendingColdPdfDeliveries.delete(phoneKey);
    } else {
      pendingColdPdfDeliveries.set(phoneKey, fresh);
    }
  }
}

function enqueueColdPdfVoucherForAutoDrop(toPhone, entryObj) {
  const cleanPhone = normalizeE164Digits(toPhone);
  if (!cleanPhone || !entryObj?.pdfBuffer) return;
  pruneExpiredColdPdfQueue();

  const existing = pendingColdPdfDeliveries.get(cleanPhone) || [];
  const filtered = existing.filter(x => x.fileName !== entryObj.fileName);
  const resolvedVaultUrl = entryObj.signedVaultUrl || entryObj.signedBackupUrl || null;
  filtered.push({
    ...entryObj,
    signedBackupUrl: resolvedVaultUrl,
    signedVaultUrl: resolvedVaultUrl,
    captionText: sanitizeUtf8MojibakeText(entryObj.captionText || ''),
    queuedAtMs: Date.now()
  });
  pendingColdPdfDeliveries.set(cleanPhone, filtered.slice(-5));
}

function markQueuedPdfBouncedForAutoDrop(toPhone, wamid = null) {
  const cleanPhone = normalizeE164Digits(toPhone);
  if (!cleanPhone) return null;
  const list = pendingColdPdfDeliveries.get(cleanPhone);
  if (!Array.isArray(list) || list.length === 0) return null;
  let matchedItem = null;
  for (const item of list) {
    if (!wamid || item.wamid === wamid || item.awaitingAsyncBounceOnly) {
      item.awaitingAsyncBounceOnly = false;
      matchedItem = item;
    }
  }
  if (!matchedItem) return null;
  return {
    ...matchedItem,
    signedVaultUrl: matchedItem.signedVaultUrl || matchedItem.signedBackupUrl || null
  };
}

/**
 * Automatically flushes any queued cold-window PDF vouchers the moment an installer sends
 * any inbound WhatsApp message/tap (re-opening their 24h customer-service window).
 */
async function flushPendingColdPdfsForPhone(config, rawPhone) {
  const activeCfg = captureFinanceConfig(config) || config;
  const cleanPhone = normalizeE164Digits(rawPhone);
  if (!cleanPhone) return 0;

  pruneExpiredColdPdfQueue();
  const list = pendingColdPdfDeliveries.get(cleanPhone);
  if (!Array.isArray(list) || list.length === 0) return 0;

  const readyToDrop = list.filter(item => item && item.awaitingAsyncBounceOnly !== true);
  if (readyToDrop.length === 0) return 0;

  const remaining = list.filter(item => item && item.awaitingAsyncBounceOnly === true);
  if (remaining.length > 0) pendingColdPdfDeliveries.set(cleanPhone, remaining);
  else pendingColdPdfDeliveries.delete(cleanPhone);

  let delivered = 0;
  for (const item of readyToDrop) {
    try {
      const res = await uploadAndSendWhatsAppPdfDocument(
        activeCfg,
        cleanPhone,
        item.pdfBuffer,
        item.fileName,
        item.captionText,
        item.signedBackupUrl || null,
        null,
        { bypassColdWindowCheck: true }
      );
      if (res?.ok) {
        delivered++;
        console.log(`[Payroll PDF Auto-Drop] Delivered queued cold-window PDF "${item.fileName}" to +${cleanPhone} upon session re-open.`);
      }
    } catch (err) {
      console.warn(`[Payroll PDF Auto-Drop Warning] +${cleanPhone} (${item.fileName}):`, err.message);
    }
  }
  return delivered;
}

/**
 * Cold-Window Safe Native HTTPS WhatsApp PDF Uploader & Dispatcher (V6.5.7 Hardened):
 * 1. Sanitizes UTF-8 mojibake on outgoing captions.
 * 2. Proactively checks recipient's 24h inbound window (`config.isRecipient24hWindowOpenProactive`).
 *    - If COLD (>24h): Immediately dispatches `titan_ops_alert` Utility template (packing up to
 *      `opsAlertMaxDetailChars` = 780 chars) carrying the clickable 7-day `signedBackupUrl` AND
 *      queues the native `.pdf` buffer in `pendingColdPdfDeliveries` for instant auto-drop on reply.
 * 3. If WARM (<24h): Uploads raw PDF binary via deterministic `Content-Length` HTTPS multipart
 *    (`MAID-v25` aware when `wabaId` is present), sends `type: "document"`, and stages async-131047 safety net.
 */
async function uploadAndSendWhatsAppPdfDocument(
  config,
  toPhone,
  pdfBuffer,
  fileName,
  captionText,
  signedBackupUrl = null,
  sendWhatsAppMessage = null,
  opts = {}
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const cleanDestination = normalizeE164Digits(toPhone);
  const { phoneNumberId, accessToken, graphApiUrl } = resolveMetaCredentials(activeCfg);
  const wabaId = String(activeCfg?.meta?.wabaId || process.env.META_WABA_ID || '').replace(/\s+/g, '').trim();
  const graphV25Url = String(activeCfg?.meta?.graphV25ApiUrl || 'https://graph.facebook.com/v25.0').replace(/\/+$/, '');
  const cleanCaption = sanitizeUtf8MojibakeText(String(captionText || ''));
  const maxColdChars = Number(activeCfg?.meta?.opsAlertMaxDetailChars) || 780;

  if (!cleanDestination || !phoneNumberId || !accessToken || !pdfBuffer) {
    const diag = `dest=${cleanDestination || 'NONE'} phoneId=${Boolean(phoneNumberId)} token=${Boolean(accessToken)} pdf=${Boolean(pdfBuffer)}`;
    console.warn(`[Payroll PDF] Dispatch skipped (${diag})`);
    return { ok: false, reason: `Missing Meta creds (${diag})` };
  }

  const safeWaFileName = String(fileName || 'Invoice_Voucher.pdf').replace(/[^A-Za-z0-9._-]/g, '_');

  // 1. Proactive Cold-Window Check (prevents silent Meta async 131047 PDF drops!)
  if (!opts.bypassColdWindowCheck && typeof activeCfg?.isRecipient24hWindowOpenProactive === 'function') {
    try {
      const isWarm = await activeCfg.isRecipient24hWindowOpenProactive(activeCfg, cleanDestination);
      if (!isWarm) {
        console.log(`[Payroll PDF] +${cleanDestination} is outside 24h window for "${safeWaFileName}". Staging auto-drop PDF & sending 780-char Utility template with Vault link...`);
        enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
          pdfBuffer,
          fileName: safeWaFileName,
          captionText: cleanCaption,
          signedBackupUrl,
          awaitingAsyncBounceOnly: false
        });

        let templateSent = false;
        const cleanSummaryLine = cleanCaption
          .replace(/[*_~`]+/g, '')
          .replace(/[─━]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 320);
        const linkTail = signedBackupUrl
          ? ` | PDF Link: ${signedBackupUrl} (or reply "PDF" to receive file here)`
          : ` | Reply "PDF" to receive your attached tax voucher file right here.`;
        const packedColdDetails = `${cleanSummaryLine}${linkTail}`.slice(0, maxColdChars);

        if (typeof activeCfg?.dispatchColdOpsAlertTemplate === 'function') {
          const tplRes = await activeCfg.dispatchColdOpsAlertTemplate(activeCfg, cleanDestination, {
            alertOrSite: `Payroll Voucher Ready (${safeWaFileName.replace(/\.pdf$/i, '')})`,
            details: packedColdDetails,
            requestedBy: 'Bounce Padel Payroll'
          }).catch(err => ({ ok: false, reason: err.message }));
          templateSent = Boolean(tplRes && tplRes.ok);
        } else if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
          const winRes = await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, cleanDestination, {
            text: `${cleanCaption}${signedBackupUrl ? `\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}` : ''}`,
            alertTitle: `Payroll Voucher Ready (${safeWaFileName.replace(/\.pdf$/i, '')})`,
            alertDetails: packedColdDetails,
            requestedBy: 'Bounce Padel Payroll'
          }).catch(() => null);
          templateSent = Boolean(winRes && winRes.ok !== false);
        }

        if (templateSent && typeof recordFinanceMetric === 'function') {
          recordFinanceMetric('cold_template_rescues', 1, safeWaFileName);
        }
        console.log(`[Payroll PDF] Cold-window Utility notice for "${safeWaFileName}" to +${cleanDestination}: templateSent=${templateSent}, autoDropQueued=true`);
        return {
          ok: templateSent,
          mode: 'cold_template_with_queued_pdf',
          coldQueued: true,
          templateSent,
          reason: templateSent ? null : 'Recipient outside 24h window (queued for auto-drop)'
        };
      }
    } catch (winCheckErr) {
      console.warn(`[Payroll PDF] 24h window check warning for +${cleanDestination}:`, winCheckErr.message);
    }
  }

  const uploadEndpoints = [
    ...(wabaId ? [{ url: `${graphV25Url}/${phoneNumberId}/media`, includeMaid: true }] : []),
    { url: `${graphApiUrl}/${phoneNumberId}/media`, includeMaid: false }
  ];
  const messagesUrl = wabaId
    ? `${graphV25Url}/${phoneNumberId}/messages`
    : `${graphApiUrl}/${phoneNumberId}/messages`;

  let mediaId = null;
  let uploadErrorReason = '';

  for (const ep of uploadEndpoints) {
    try {
      const formParts = [
        {
          headers: [`Content-Disposition: form-data; name="messaging_product"`],
          body: 'whatsapp'
        },
        ...(ep.includeMaid && wabaId
          ? [{
              headers: [`Content-Disposition: form-data; name="messaging_account_id"`],
              body: wabaId
            }]
          : []),
        {
          headers: [`Content-Disposition: form-data; name="type"`],
          body: 'application/pdf'
        },
        {
          headers: [
            `Content-Disposition: form-data; name="file"; filename="${safeWaFileName}"`,
            `Content-Type: application/pdf`,
            `Content-Transfer-Encoding: binary`
          ],
          body: Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer)
        }
      ];

      const { boundary, buffer } = buildMultipartBuffer(formParts);
      const upRes = await postRawHttpsBuffer(
        ep.url,
        {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`
        },
        buffer,
        22000
      );

      if (upRes.ok) {
        const upData = JSON.parse(upRes.bodyText || '{}');
        mediaId = upData?.id || null;
        if (mediaId) {
          console.log(`[Payroll PDF] Uploaded "${safeWaFileName}" (${buffer.length}B) to Meta /media -> mediaId=${mediaId}`);
          break;
        }
      } else {
        uploadErrorReason = `Media HTTP ${upRes.status}: ${upRes.bodyText.slice(0, 140)}`;
        console.warn(`[Payroll PDF] Meta /media upload warning for "${safeWaFileName}": ${uploadErrorReason}`);
      }
    } catch (upErr) {
      uploadErrorReason = upErr.message;
      console.warn(`[Payroll PDF] Meta /media upload exception for "${safeWaFileName}":`, upErr.message);
    }
  }

  let lastMetaError = uploadErrorReason;
  if (mediaId || signedBackupUrl) {
    const docObject = mediaId
      ? { id: mediaId, filename: safeWaFileName, caption: cleanCaption.slice(0, 1020) }
      : { link: signedBackupUrl, filename: safeWaFileName, caption: cleanCaption.slice(0, 1020) };

    try {
      const jsonBody = Buffer.from(JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanDestination,
        ...(wabaId ? { messaging_account_id: wabaId } : {}),
        type: 'document',
        document: docObject
      }), 'utf8');

      const msgRes = await postRawHttpsBuffer(
        messagesUrl,
        {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        jsonBody,
        20000
      );

      if (msgRes.ok) {
        let parsedMsg = {};
        try { parsedMsg = JSON.parse(msgRes.bodyText || '{}'); } catch (e) {}
        const outWamid = parsedMsg?.messages?.[0]?.id || null;
        console.log(`[Payroll PDF] Delivered "${safeWaFileName}" to +${cleanDestination} (wamid=${outWamid || 'accepted'}, mode=${mediaId ? 'media_id' : 'signed_url'}).`);

        if (outWamid && typeof activeCfg?.rememberOutboundMessageFor131047Replay === 'function') {
          const compactCaption = cleanCaption.replace(/[*_~`]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 260);
          activeCfg.rememberOutboundMessageFor131047Replay(outWamid, cleanDestination, {
            alertTitle: `Payroll Voucher PDF (${safeWaFileName.replace(/\.pdf$/i, '')})`,
            alertDetails: signedBackupUrl
              ? `${compactCaption} | PDF: ${signedBackupUrl} (reply "PDF" for file)`.slice(0, maxColdChars)
              : `${compactCaption} | Reply "PDF" to receive voucher attachment.`.slice(0, maxColdChars),
            requestedBy: 'Bounce Padel Payroll'
          });
          enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
            pdfBuffer,
            fileName: safeWaFileName,
            captionText: cleanCaption,
            signedBackupUrl,
            wamid: outWamid,
            awaitingAsyncBounceOnly: true
          });
        }

        return { ok: true, mode: 'pdf_document', mediaId, wamid: outWamid };
      }

      lastMetaError = `Send HTTP ${msgRes.status}: ${msgRes.bodyText.slice(0, 160)}`;
      console.warn(`[Payroll PDF] Document send rejected for +${cleanDestination} ("${safeWaFileName}") — ${lastMetaError}`);

      if (/131047|131026|re-engagement|24\s*hour/i.test(msgRes.bodyText || '')) {
        enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
          pdfBuffer,
          fileName: safeWaFileName,
          captionText: cleanCaption,
          signedBackupUrl,
          awaitingAsyncBounceOnly: false
        });
      }
    } catch (docErr) {
      lastMetaError = docErr.message;
      console.warn(`[Payroll PDF] Document send exception for +${cleanDestination}:`, docErr.message);
    }
  }

  if (typeof sendWhatsAppMessage === 'function' && signedBackupUrl) {
    const sentFallback = await sendWhatsAppMessage(
      cleanDestination,
      `${cleanCaption}\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}`
    );
    if (sentFallback) {
      console.log(`[Payroll PDF] Delivered text+Vault link fallback for "${safeWaFileName}" to +${cleanDestination}.`);
      return { ok: true, mode: 'text_link_fallback', mediaId };
    }
  }

  if (signedBackupUrl && typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
    const winFallback = await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, cleanDestination, {
      text: `${cleanCaption}\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}`,
      alertTitle: `Payroll Voucher PDF (${safeWaFileName.replace(/\.pdf$/i, '')})`,
      alertDetails: `Download PDF: ${signedBackupUrl} (or reply "PDF" for file)`.slice(0, maxColdChars),
      requestedBy: 'Bounce Padel Payroll'
    }).catch(() => null);
    if (winFallback && winFallback.ok !== false) {
      enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
        pdfBuffer,
        fileName: safeWaFileName,
        captionText: cleanCaption,
        signedBackupUrl,
        awaitingAsyncBounceOnly: false
      });
      if (typeof recordFinanceMetric === 'function') {
        recordFinanceMetric('cold_template_rescues', 1, safeWaFileName);
      }
      return { ok: true, mode: 'window_aware_link_fallback', coldQueued: true, mediaId };
    }
  }

  return { ok: false, reason: lastMetaError || 'Document dispatch failed', mediaId };
}

// ====================================================================
// 1. QBO TRANSPORT, INTUIT FAULT DIAGNOSTICS, VAULT SYNC & SINGLE-FLIGHT OAUTH2
// ====================================================================

function parseIntuitFaultFromBody(status, rawText = '') {
  const txt = String(rawText || '').trim();
  let code = '';
  let message = '';
  let detail = '';

  try {
    const parsed = JSON.parse(txt);
    const errObj = parsed?.Fault?.Error?.[0] || parsed?.fault?.error?.[0] || null;
    if (errObj) {
      code = String(errObj.code || '').trim();
      message = String(errObj.Message || errObj.message || '').trim();
      detail = String(errObj.Detail || errObj.detail || '').trim();
    }
  } catch (e) {}

  const summary = code
    ? `QBO Error ${code} (${message || 'Fault'}): ${detail || txt.slice(0, 140)}`.trim()
    : `QBO HTTP ${status}: ${(txt || 'Request failed').slice(0, 180)}`;

  return {
    status: Number(status || 0),
    code,
    message,
    detail,
    rawText: txt.slice(0, 400),
    summary: summary.slice(0, 240),
    atMs: Date.now()
  };
}

function getLastQboFaultSummary(maxAgeMs = 20000) {
  if (!lastQboApiFault) return '';
  if (Date.now() - (lastQboApiFault.atMs || 0) > maxAgeMs) return '';
  return String(lastQboApiFault.summary || '');
}

function isRecentQboNameCollisionFault(maxAgeMs = 15000) {
  if (!lastQboApiFault) return false;
  if (Date.now() - (lastQboApiFault.atMs || 0) > maxAgeMs) return false;
  if (String(lastQboApiFault.code || '') === '6240') return true;
  const blob = `${lastQboApiFault.message || ''} ${lastQboApiFault.detail || ''} ${lastQboApiFault.rawText || ''}`;
  return /6240|duplicate\s+name\s+exists|already\s+using\s+this\s+name/i.test(blob);
}

async function syncQboCredentialsFromSupabase(config, opts = {}) {
  const activeCfg = captureFinanceConfig(config) || config;

  if (!bootHydrationTriggered && activeCfg) {
    bootHydrationTriggered = true;
    setTimeout(() => {
      if (typeof hydrateAllDurableFinanceQueues === 'function') {
        hydrateAllDurableFinanceQueues(activeCfg).catch(() => {});
      }
    }, 1500);
  }

  if (!activeCfg?.supabase?.url || !activeCfg?.supabase?.serviceRoleKey) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const url = `${activeCfg.supabase.url}/rest/v1/qbo_credentials?id=eq.primary_tenant&select=access_token,refresh_token,expires_at`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'apikey': activeCfg.supabase.serviceRoleKey,
        'Authorization': `Bearer ${activeCfg.supabase.serviceRoleKey}`,
        'Accept': 'application/json'
      },
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!res.ok) {
      console.warn(`[QBO Vault] Supabase read returned HTTP ${res.status}`);
      return false;
    }

    const rows = await res.json();
    const record = Array.isArray(rows) ? rows[0] : null;
    if (!record || !record.access_token || record.access_token.includes('pending_auth')) {
      return false;
    }

    activeCfg.qbo.accessToken = String(record.access_token).trim();
    if (record.refresh_token) {
      activeCfg.qbo.refreshToken = String(record.refresh_token).trim();
    }

    const expiresAtMs = record.expires_at ? new Date(record.expires_at).getTime() : 0;
    if (!opts.skipAutoRefresh && expiresAtMs && Date.now() >= expiresAtMs - 300000 && activeCfg.qbo.refreshToken) {
      return await refreshQboToken(activeCfg);
    }

    return true;
  } catch (err) {
    clearTimeout(timer);
    console.warn('[QBO Vault] Failed to sync credentials from Supabase:', err.message);
    return false;
  }
}

/**
 * Single-Flight Intuit OAuth2 Refresh Mutex:
 * Ensures concurrent `Promise.all` QBO requests hitting HTTP 401 at the exact same millisecond
 * share ONE token exchange instead of triple-rotating Intuit's single-use `refresh_token`.
 */
async function refreshQboToken(config) {
  const activeCfg = captureFinanceConfig(config) || config;

  if (inFlightQboRefreshPromise) {
    console.log('[QBO Auth] Joining in-flight OAuth token rotation mutex...');
    return await inFlightQboRefreshPromise;
  }

  if (lastQboTokenRotatedAtMs > 0 && (Date.now() - lastQboTokenRotatedAtMs < QBO_ROTATION_GRACE_MS) && activeCfg?.qbo?.accessToken) {
    console.log('[QBO Auth] Reusing freshly rotated QBO access token (<15s old).');
    return true;
  }

  inFlightQboRefreshPromise = (async () => {
    try {
      await syncQboCredentialsFromSupabase(activeCfg, { skipAutoRefresh: true });

      const clientId = String(activeCfg?.qbo?.clientId || process.env.QBO_CLIENT_ID || '').trim();
      const clientSecret = String(activeCfg?.qbo?.clientSecret || process.env.QBO_CLIENT_SECRET || '').trim();
      const refreshToken = String(activeCfg?.qbo?.refreshToken || process.env.QBO_REFRESH_TOKEN || '').trim();

      if (!clientId || !clientSecret || !refreshToken) {
        console.error('[QBO Auth] Missing clientId, clientSecret, or refreshToken for rotation.');
        return false;
      }

      const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      let res;
      try {
        res = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`
          },
          body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: refreshToken
          }),
          signal: controller.signal
        });
      } finally {
        clearTimeout(timer);
      }

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        lastQboApiFault = parseIntuitFaultFromBody(res.status, `OAuth Refresh Failed: ${errBody}`);
        console.error(`[QBO Auth] Token refresh rejected (${res.status}): ${errBody}`);
        return false;
      }

      const data = await res.json();

      if (data.access_token) {
        activeCfg.qbo.accessToken = String(data.access_token).trim();
        if (data.refresh_token) {
          activeCfg.qbo.refreshToken = String(data.refresh_token).trim();
        }
        if (activeCfg.memoryCache?.qbo) {
          activeCfg.memoryCache.qbo.accessToken = activeCfg.qbo.accessToken;
          activeCfg.memoryCache.qbo.refreshToken = activeCfg.qbo.refreshToken;
        }
        lastQboTokenRotatedAtMs = Date.now();

        const expiresInSec = Number(data.expires_in) || 3600;
        const newExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();

        if (activeCfg.supabase?.url && activeCfg.supabase?.serviceRoleKey) {
          const patchCtrl = new AbortController();
          const patchTimer = setTimeout(() => patchCtrl.abort(), 10000);
          await fetch(`${activeCfg.supabase.url}/rest/v1/qbo_credentials?id=eq.primary_tenant`, {
            method: 'PATCH',
            headers: {
              'apikey': activeCfg.supabase.serviceRoleKey,
              'Authorization': `Bearer ${activeCfg.supabase.serviceRoleKey}`,
              'Content-Type': 'application/json',
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
              access_token: activeCfg.qbo.accessToken,
              refresh_token: activeCfg.qbo.refreshToken,
              expires_at: newExpiresAt,
              updated_at: new Date().toISOString()
            }),
            signal: patchCtrl.signal
          }).catch(err => console.warn('[QBO Auth] Supabase vault persistence warning:', err.message))
            .finally(() => clearTimeout(patchTimer));
        }

        console.log('[QBO Auth] Access token rotated (single-flight mutex) and persisted to Supabase vault.');
        return true;
      }
      return false;
    } catch (e) {
      console.error('[QBO Auth] Token rotation exception:', e.message);
      return false;
    } finally {
      inFlightQboRefreshPromise = null;
    }
  })();

  return await inFlightQboRefreshPromise;
}

async function qboApiRequest(config, pathOrQuery, method = 'GET', body = null, isRetry = false) {
  const activeCfg = captureFinanceConfig(config) || config;
  const companyId = String(activeCfg?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
  if (!companyId) {
    lastQboApiFault = {
      status: 0,
      code: 'NO_COMPANY_ID',
      message: 'Missing QBO_COMPANY_ID',
      detail: '',
      rawText: '',
      summary: 'Missing QBO_COMPANY_ID in environment',
      atMs: Date.now()
    };
    console.error('[QBO API Error] Missing QBO_COMPANY_ID.');
    return null;
  }

  if (!activeCfg?.qbo?.accessToken || !activeCfg?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(activeCfg);
  }

  const baseUrl = String(activeCfg?.qbo?.baseUrl || 'https://quickbooks.api.intuit.com/v3/company')
    .trim()
    .replace(/\/+$/, '');

  const trimmedPath = String(pathOrQuery || '').trim();
  const isQuery = /^select\b/i.test(trimmedPath);

  let url;
  if (isQuery) {
    url = `${baseUrl}/${companyId}/query?query=${encodeURIComponent(trimmedPath)}&minorversion=73`;
  } else {
    const sep = trimmedPath.includes('?') ? '&' : '?';
    url = `${baseUrl}/${companyId}${trimmedPath.startsWith('/') ? '' : '/'}${trimmedPath}${sep}minorversion=73`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), QBO_REQUEST_TIMEOUT_MS);

  const options = {
    method,
    headers: {
      'Authorization': `Bearer ${String(activeCfg?.qbo?.accessToken || '').trim()}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    signal: controller.signal
  };

  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  } else if (method === 'POST') {
    options.headers['Content-Type'] = 'application/octet-stream';
  }

  try {
    const res = await fetch(url, options);
    clearTimeout(timer);

    if (res.status === 401 && !isRetry) {
      console.warn('[QBO API] HTTP 401 received. Entering single-flight OAuth token rotation...');
      const refreshed = await refreshQboToken(activeCfg);
      if (refreshed) {
        return await qboApiRequest(activeCfg, pathOrQuery, method, body, true);
      }
      lastQboApiFault = {
        status: 401,
        code: '401',
        message: 'QuickBooks OAuth 401 Unauthorized',
        detail: 'Token rotation failed — refresh QBO OAuth credentials',
        rawText: '',
        summary: 'QBO HTTP 401: OAuth token expired and refresh failed',
        atMs: Date.now()
      };
      return { __authError: true, status: 401 };
    }

    if (res.status === 503 || res.status === 504) {
      const errText = await res.text().catch(() => '');
      lastQboApiFault = parseIntuitFaultFromBody(res.status, errText || 'Intuit gateway timeout');
      console.warn(`[QBO API Timeout/Gateway Warning] HTTP ${res.status} on ${method} (avoiding duplicate write retry): ${errText.slice(0, 200)}`);
      return null;
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      lastQboApiFault = parseIntuitFaultFromBody(res.status, errText);
      console.error(`[QBO API Error]: QBO HTTP ${res.status}: ${errText}`);
      return null;
    }
    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    const timeoutMsg = err.name === 'AbortError'
      ? `QBO Timeout after ${QBO_REQUEST_TIMEOUT_MS}ms`
      : `QBO Network Error: ${err.message}`;
    lastQboApiFault = {
      status: 0,
      code: err.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK',
      message: timeoutMsg,
      detail: '',
      rawText: '',
      summary: timeoutMsg,
      atMs: Date.now()
    };
    if (err.name === 'AbortError') {
      console.error(`[QBO API Timeout]: Aborted after ${QBO_REQUEST_TIMEOUT_MS}ms (under Intuit 45s ceiling) for ${trimmedPath.slice(0, 80)}`);
    } else {
      console.error('[QBO API Error]:', err.message);
    }
    return null;
  }
}

// ====================================================================
// 1B. DYNAMIC CATALOG, QBO INVENTORY QTY SYNC, TAX, ACCOUNTS & SYMMETRICAL 6240 VENDORS
// ====================================================================

let cachedItems = null;
let cachedTaxCodes = null;
let cachedAccounts = null;
const cachedVendorsMap = new Map();

async function getCachedCatalogItems(config, forceRefresh = false) {
  if (!forceRefresh && cachedItems && cachedItems.length > 0) return cachedItems;
  try {
    const qboData = await qboApiRequest(config, `select * from Item where Active=true MAXRESULTS 500`);
    const rawItems = qboData?.QueryResponse?.Item || [];

    cachedItems = rawItems.filter(i => {
      const type = (i.Type || '').toLowerCase();
      return type !== 'category' && type !== 'bundle' && type !== 'group';
    });

    console.log(`[QBO Catalog] Filtered ${cachedItems.length} active items (excluded ${rawItems.length - cachedItems.length} categories/bundles/groups)`);
    return cachedItems;
  } catch (err) {
    console.warn('[QBO Catalog Discovery Error]:', err.message);
    return [];
  }
}

async function getCachedAccounts(config) {
  if (cachedAccounts && cachedAccounts.length > 0) return cachedAccounts;
  try {
    const res = await qboApiRequest(config, `select * from Account where Active=true MAXRESULTS 250`);
    cachedAccounts = res?.QueryResponse?.Account || [];
    return cachedAccounts;
  } catch (err) {
    console.warn('[QBO Accounts Discovery Error]:', err.message);
    return [];
  }
}

async function syncInventoryQtyToQbo(config, {
  skuName,
  qboItemId = null,
  newQty,
  recordId = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const companyId = String(activeCfg?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
    if (!companyId || newQty === undefined || newQty === null) {
      return { ok: false, skipped: true, reason: 'No QBO company configured or empty qty' };
    }

    const cleanTargetQty = Number(parseFloat(newQty).toFixed(2));
    if (!Number.isFinite(cleanTargetQty) || cleanTargetQty < 0) {
      return { ok: false, skipped: true, reason: 'Invalid numeric quantity' };
    }

    let liveQboItem = null;
    const cleanQboId = qboItemId ? String(qboItemId).trim() : '';

    if (cleanQboId && /^\d+$/.test(cleanQboId)) {
      const idRes = await qboApiRequest(activeCfg, `select * from Item where Id = '${cleanQboId}' MAXRESULTS 1`);
      liveQboItem = idRes?.QueryResponse?.Item?.[0] || null;
    }

    if (!liveQboItem && skuName) {
      const catalog = await getCachedCatalogItems(activeCfg, false);
      const normTarget = String(skuName).trim().toLowerCase().replace(/\s+/g, ' ');
      const strippedTarget = normTarget.replace(/^(inv|cons|fast|fab)\s*-\s*/i, '').trim();

      const matchedCached = catalog.find(i => String(i.Name || '').trim().toLowerCase() === normTarget) ||
                            catalog.find(i => String(i.Sku || '').trim().toLowerCase() === normTarget) ||
                            catalog.find(i => String(i.Name || '').trim().toLowerCase() === strippedTarget);

      if (matchedCached?.Id) {
        const freshRes = await qboApiRequest(activeCfg, `select * from Item where Id = '${matchedCached.Id}' MAXRESULTS 1`);
        liveQboItem = freshRes?.QueryResponse?.Item?.[0] || matchedCached;

        const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
        if (recordId && typeof writer === 'function' && !cleanQboId) {
          writer('Inventory', { 'QBO Item ID': String(liveQboItem.Id) }, recordId).catch(() => {});
        }
      }
    }

    if (!liveQboItem || !liveQboItem.Id) {
      return { ok: false, skipped: true, reason: `No matching QBO Item found for "${skuName}"` };
    }

    if (String(liveQboItem.Type || '').toLowerCase() !== 'inventory') {
      return { ok: true, skipped: true, reason: `QBO Item #${liveQboItem.Id} is Type=${liveQboItem.Type} (not Inventory)` };
    }

    const currentQboQty = Number(parseFloat(liveQboItem.QtyOnHand ?? 0).toFixed(2));
    const delta = Number((cleanTargetQty - currentQboQty).toFixed(2));
    if (Math.abs(delta) < 0.001) {
      return { ok: true, unchanged: true, qboItemId: String(liveQboItem.Id), qty: cleanTargetQty };
    }

    const accounts = await getCachedAccounts(activeCfg);
    const adjAccount = accounts.find(a => /inventory\s*shrinkage|inventory\s*adjustment|cost\s*of\s*goods\s*sold/i.test(`${a.Name} ${a.AccountSubType || ''}`)) ||
                       accounts.find(a => a.AccountType === 'Cost of Goods Sold') ||
                       accounts.find(a => a.AccountType === 'Expense');

    const todayIso = getTorontoFinanceDateIso();

    if (adjAccount?.Id) {
      const invAdjPayload = {
        AdjustAccountRef: {
          value: String(adjAccount.Id),
          name: adjAccount.Name
        },
        TxnDate: todayIso,
        PrivateNote: `Titan OS Sync: ${skuName} (${currentQboQty} -> ${cleanTargetQty})`,
        Line: [{
          DetailType: 'ItemAdjustmentLineDetail',
          ItemAdjustmentLineDetail: {
            ItemRef: {
              value: String(liveQboItem.Id),
              name: liveQboItem.Name
            },
            QtyDiff: delta
          }
        }]
      };

      const adjRes = await qboApiRequest(activeCfg, '/inventoryadjustment', 'POST', invAdjPayload);
      if (adjRes?.InventoryAdjustment?.Id) {
        console.log(`[QBO Inventory Sync] Updated "${liveQboItem.Name}" (#${liveQboItem.Id}) QtyOnHand ${currentQboQty} -> ${cleanTargetQty}`);
        return { ok: true, qboItemId: String(liveQboItem.Id), prevQty: currentQboQty, newQty: cleanTargetQty };
      }
    }

    const sparseItemRes = await qboApiRequest(activeCfg, '/item', 'POST', {
      Id: String(liveQboItem.Id),
      SyncToken: String(liveQboItem.SyncToken || '0'),
      sparse: true,
      Name: liveQboItem.Name,
      Type: 'Inventory',
      TrackQtyOnHand: true,
      QtyOnHand: cleanTargetQty,
      InvStartDate: liveQboItem.InvStartDate || todayIso
    });

    if (sparseItemRes?.Item?.Id) {
      console.log(`[QBO Inventory Sparse Sync] Updated "${liveQboItem.Name}" (#${liveQboItem.Id}) QtyOnHand -> ${cleanTargetQty}`);
      return { ok: true, qboItemId: String(liveQboItem.Id), prevQty: currentQboQty, newQty: cleanTargetQty };
    }

    return { ok: false, reason: 'QBO did not accept InventoryAdjustment or sparse Item QtyOnHand update' };
  } catch (err) {
    console.warn(`[QBO Inventory Sync Warning] "${skuName}":`, err.message);
    return { ok: false, reason: err.message };
  }
}

async function resolveQboExpenseAccount(config, categoryHint = '', descriptionHint = '') {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) return { value: "1", name: "Job Expenses" };

  const expensePool = accounts.filter(a =>
    a.AccountType === 'Expense' || a.AccountType === 'Cost of Goods Sold'
  );
  const pool = expensePool.length > 0 ? expensePool : accounts;
  const signal = `${categoryHint || ''} ${descriptionHint || ''}`.toLowerCase();

  let matched = null;

  if (/\b(subcontract|installer|installation|labour|labor|welder|fabrication|crew|payout|turf\s*install|maintenance\s*hours)\b/i.test(signal)) {
    matched = pool.find(a => /subcontract|contract\s*labour|contract\s*labor|direct\s*labour|installation|court\s*manufacturing|cost\s*of\s*labor/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`)) ||
              pool.find(a => a.AccountType === 'Cost of Goods Sold' && /labour|labor|subcontract|manufacturing|material/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(tools?\s*(?:&|and)?\s*equipment|power\s*tool|rotary\s*hammer|hammer\s*drill|sds|impact\s*driver|angle\s*grinder|laser\s*level|suction\s*cup|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(signal)) {
    matched = pool.find(a => /tools?\s*(?:&|and)?\s*equipment|small\s*tools?|equipment\s*rental|shop\s*tools?|tools/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`)) ||
              pool.find(a => /shop\s*expense|equipment|materials?\s*&\s*supplies/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(meal|restaurant|food|beverage|coffee|cafe|lunch|dinner|grocer|a\s*&\s*w|tim\s*hortons)/i.test(signal)) {
    matched = pool.find(a => /meal|entertainment|restaurant|food/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(fuel|gas|diesel|esso|petro|shell|uber|travel|flight|hotel|lodging|comfort\s*inn|holiday\s*inn|parking|toll)/i.test(signal)) {
    matched = pool.find(a => /travel|lodging|hotel|fuel|gas|vehicle\s*fuel|automobile/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`) && !/repair/i.test(a.Name || ''));
  } else if (/\b(oil\s*change|valvoline|napa|tire|vehicle\s*service|auto\s*repair|truck\s*repair)/i.test(signal)) {
    matched = pool.find(a => /auto\s*repair|vehicle\s*repair|repair.*maintenance/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(disposal|waste|recycling|dump|landfill)/i.test(signal)) {
    matched = pool.find(a => /disposal|waste|shop\s*expense|job\s*material|supplies/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(hardware|supplies|lumber|electric|sealant|silicone|home\s*depot|canadian\s*tire|rona|mcmaster|material|reimburs)/i.test(signal)) {
    matched = pool.find(a => /shop\s*expense|materials?\s*&\s*supplies|job\s*materials?|supplies|cost\s*of\s*goods/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(software|subscription|render|saas|hosting|office)/i.test(signal)) {
    matched = pool.find(a => /dues\s*&\s*subscriptions|software|office/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  }

  if (!matched) {
    matched = pool.find(a => /shop\s*expense|materials?\s*&\s*supplies|job\s*expense|supplies|general/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`)) ||
              pool.find(a => a.AccountType === 'Expense' && !/auto\s*repair|bank\s*&\s*interest|depreciation/i.test(a.Name || '')) ||
              pool[0];
  }

  return { value: String(matched.Id), name: matched.Name };
}

async function resolveQboPaymentAccount(config, cardLast4Hint = '') {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) return { value: "1", name: "Cash on Hand" };

  const clean4 = String(cardLast4Hint || '').replace(/\D/g, '').slice(-4);
  let matched = null;
  if (clean4.length === 4) {
    matched = accounts.find(a => a.AccountType === 'Credit Card' && String(a.Name || '').includes(clean4));
  }
  if (!matched) {
    matched = accounts.find(a => a.AccountType === 'Credit Card') ||
              accounts.find(a => a.AccountType === 'Bank' && /checking|chequing|operating|cash/i.test(a.Name)) ||
              accounts.find(a => a.AccountType === 'Bank') ||
              accounts.find(a => a.AccountType === 'Other Current Asset') ||
              accounts[0];
  }

  return { value: String(matched.Id), name: matched.Name };
}

/**
 * Symmetrical QuickBooks Vendor Resolver with Automatic Error `6240` Name-Collision Healing (V6.5.7 Section 1A):
 * Because Intuit shares one unique `DisplayName` pool across Customers, Vendors, and Employees,
 * a contractor who already exists as a QBO Customer (e.g. Morris Wambugu's monthly rent Customer record)
 * or Employee triggers Intuit Error `6240` (`Duplicate Name Exists Error`) on `POST /vendor`.
 * This resolver automatically falls back to resolving/creating `"<Name> (Contractor)"` while keeping
 * `PrintOnCheckName` set to their clean legal name (`"<Name>"`).
 */
async function findOrCreateQboVendor(config, vendorDisplayName, phone = null, hstNumber = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!vendorDisplayName) return null;
  const cleanDisplay = sanitizeUtf8MojibakeText(String(vendorDisplayName)).trim().replace(/\s+/g, ' ');
  if (!cleanDisplay || /^unknown\s*vendor$/i.test(cleanDisplay)) return null;

  const cleanHst = normalizeHstNumber(hstNumber);
  const cacheKey = cleanDisplay.toLowerCase();
  if (cachedVendorsMap.has(cacheKey) && !cleanHst) {
    return cachedVendorsMap.get(cacheKey);
  }

  const baseLegalName = cleanDisplay.replace(/\s*\(contractor\)\s*$/i, '').trim() || cleanDisplay;
  const contractorFallbackDisplay = /\(contractor\)$/i.test(cleanDisplay)
    ? cleanDisplay
    : `${baseLegalName} (Contractor)`;

  const hydrateAndCacheExistingVendor = async (existing) => {
    const existingNotes = String(existing.Notes || '');
    const needsReactivate = existing.Active === false;
    const needsHstStamp = Boolean(cleanHst && !existingNotes.includes(cleanHst) && existing.BusinessNumber !== cleanHst);

    if (needsReactivate || needsHstStamp) {
      const patchObj = {
        Id: existing.Id,
        SyncToken: existing.SyncToken,
        sparse: true,
        Active: true
      };
      if (cleanHst) {
        patchObj.BusinessNumber = cleanHst;
        patchObj.Notes = existingNotes
          ? `${existingNotes} | CRA GST/HST #: ${cleanHst}`.slice(0, 3900)
          : `CRA GST/HST #: ${cleanHst}`;
      }
      await qboApiRequest(activeCfg, '/vendor', 'POST', patchObj).catch(() => {});
    }
    const ref = { value: String(existing.Id), name: existing.DisplayName };
    cachedVendorsMap.set(cacheKey, ref);
    cachedVendorsMap.set(String(existing.DisplayName || '').trim().toLowerCase(), ref);
    return ref;
  };

  const escaped = cleanDisplay.replace(/'/g, "\\'");
  const escapedContractor = contractorFallbackDisplay.replace(/'/g, "\\'");

  try {
    // 1. Exact lookup on requested DisplayName OR its `(Contractor)` alias
    const exactQuery = escaped === escapedContractor
      ? `select * from Vendor where DisplayName = '${escaped}' and Active in (true, false) MAXRESULTS 1`
      : `select * from Vendor where DisplayName in ('${escaped}', '${escapedContractor}') and Active in (true, false) MAXRESULTS 3`;
    const exactRes = await qboApiRequest(activeCfg, exactQuery);
    const exactCandidates = exactRes?.QueryResponse?.Vendor || [];
    let existing =
      exactCandidates.find(v => String(v.DisplayName || '').toLowerCase() === cacheKey) ||
      exactCandidates.find(v => String(v.DisplayName || '').toLowerCase() === contractorFallbackDisplay.toLowerCase()) ||
      exactCandidates[0] ||
      null;

    if (!existing) {
      const escapedBase = baseLegalName.replace(/'/g, "\\'");
      const likeQuery = `select * from Vendor where DisplayName LIKE '%${escapedBase}%' and Active in (true, false) MAXRESULTS 5`;
      const likeRes = await qboApiRequest(activeCfg, likeQuery);
      const candidates = likeRes?.QueryResponse?.Vendor || [];
      existing =
        candidates.find(v => String(v.DisplayName || '').toLowerCase() === cacheKey) ||
        candidates.find(v => String(v.DisplayName || '').toLowerCase() === contractorFallbackDisplay.toLowerCase()) ||
        candidates[0] ||
        null;
    }

    if (existing) {
      return await hydrateAndCacheExistingVendor(existing);
    }

    // 2. Primary Vendor Creation
    const buildCreatePayload = (dispName) => {
      const p = {
        DisplayName: dispName,
        PrintOnCheckName: baseLegalName
      };
      if (phone) {
        p.PrimaryPhone = { FreeFormNumber: String(phone).replace(/[^\d+]/g, '') };
      }
      if (cleanHst) {
        p.BusinessNumber = cleanHst;
        p.Notes = `CRA GST/HST #: ${cleanHst}`;
      }
      return p;
    };

    const createRes = await qboApiRequest(activeCfg, '/vendor', 'POST', buildCreatePayload(cleanDisplay));
    if (createRes?.Vendor) {
      const ref = { value: String(createRes.Vendor.Id), name: createRes.Vendor.DisplayName };
      cachedVendorsMap.set(cacheKey, ref);
      return ref;
    }

    // 3. Symmetrical Intuit Error `6240` Name-Collision Fallback -> `"<Name> (Contractor)"`
    if (cleanDisplay.toLowerCase() !== contractorFallbackDisplay.toLowerCase() && (isRecentQboNameCollisionFault() || !createRes)) {
      console.warn(`[QBO Vendor 6240 Collision Resolver] "${cleanDisplay}" collided with an existing Customer/Employee in QBO. Resolving "${contractorFallbackDisplay}"...`);
      const checkColRes = await qboApiRequest(
        activeCfg,
        `select * from Vendor where DisplayName = '${escapedContractor}' and Active in (true, false) MAXRESULTS 1`
      );
      const existingContractor = checkColRes?.QueryResponse?.Vendor?.[0] || null;
      if (existingContractor) {
        return await hydrateAndCacheExistingVendor(existingContractor);
      }

      const fallbackCreateRes = await qboApiRequest(
        activeCfg,
        '/vendor',
        'POST',
        buildCreatePayload(contractorFallbackDisplay)
      );
      if (fallbackCreateRes?.Vendor) {
        const ref = {
          value: String(fallbackCreateRes.Vendor.Id),
          name: fallbackCreateRes.Vendor.DisplayName
        };
        cachedVendorsMap.set(cacheKey, ref);
        cachedVendorsMap.set(contractorFallbackDisplay.toLowerCase(), ref);
        console.log(`[QBO Vendor 6240 Collision Resolver] Provisioned "${ref.name}" (ID #${ref.value}) for "${baseLegalName}".`);
        return ref;
      }
    }
  } catch (err) {
    console.warn(`[QBO Vendor Resolution Warning] "${cleanDisplay}":`, err.message);
  }

  return null;
}

async function getDefaultQboItemRef(config) {
  const items = await getCachedCatalogItems(config);
  if (items && items.length > 0) {
    const preferred = items.find(i => i.Type === 'Service' && !/shoe|racket|racquet|ball|apparel|bag/i.test(i.Name)) || items[0];
    return { value: String(preferred.Id), name: preferred.Name };
  }
  return { value: "1", name: "Services" };
}

async function resolveCategoryItemRef(config, categoryName, descriptionContext = '') {
  const items = await getCachedCatalogItems(config);
  if (!items || items.length > 0 === false) return { value: "1", name: "Services" };

  const cat = String(categoryName || '').toLowerCase();
  const desc = String(descriptionContext || '').toLowerCase();
  let matched = null;

  const structuralItems = items.filter(i => {
    const n = (i.Name || '').toLowerCase();
    return !/shoe|sneaker|racket|racquet|ball|shirt|pant|short|apparel|hat|cap|bag|overgrip|clothing/i.test(n);
  });

  const searchPool = structuralItems.length > 0 ? structuralItems : items;

  if (cat.includes('court') || cat.includes('padel') || desc.includes('panoramic')) {
    matched = searchPool.find(i => /panoramic\s*court|padel\s*court|court\s*structure|panoramic/i.test(i.Name || '')) ||
              searchPool.find(i => /court/i.test(i.Name || '') && !/pickleball|glass|turf|sand|mesh|lights/i.test(i.Name || '')) ||
              searchPool.find(i => /padel/i.test(i.Name || '') && !/pickleball|glass|turf|sand|mesh|lights/i.test(i.Name || ''));
  } else if (cat.includes('install') || desc.includes('erect') || desc.includes('assembly')) {
    matched = searchPool.find(i => /install|assembly|labour|labor/i.test(i.Name || '') && !/delivery|logistics|freight/i.test(i.Name || '')) ||
              searchPool.find(i => /install/i.test(i.Description || ''));
  } else if (cat.includes('delivery') || cat.includes('freight') || desc.includes('forklift')) {
    matched = searchPool.find(i => /delivery|freight|shipping|transport|logistics/i.test(i.Name || '')) ||
              searchPool.find(i => /delivery|freight|logistics/i.test(i.Description || ''));
  }

  if (!matched) {
    matched = searchPool.find(i => i.Type === 'Service' && !/pickleball|glass/i.test(i.Name || '')) ||
              searchPool.find(i => i.Type === 'NonInventory') ||
              searchPool.find(i => /service|sales/i.test(i.Name || '')) ||
              searchPool[0];
  }

  return { value: String(matched.Id), name: matched.Name };
}

async function resolveQboTaxCode(config, isTaxable = false) {
  if (!cachedTaxCodes || cachedTaxCodes.length === 0) {
    try {
      const res = await qboApiRequest(config, `select * from TaxCode where Active=true MAXRESULTS 100`);
      cachedTaxCodes = res?.QueryResponse?.TaxCode || [];
    } catch (e) {
      console.warn('[QBO Tax] Failed to fetch tax codes:', e.message);
      cachedTaxCodes = [];
    }
  }

  if (cachedTaxCodes.length === 0) {
    return isTaxable ? { value: 'TAX' } : { value: 'NON' };
  }

  if (isTaxable) {
    const hstCode = cachedTaxCodes.find(t => t.Name === 'H' || t.Name === 'HST ON')
                    || cachedTaxCodes.find(t => /HST|13%/i.test(t.Name) && t.Taxable === true)
                    || cachedTaxCodes.find(t => t.Taxable === true && t.Name === 'TAX')
                    || cachedTaxCodes.find(t => t.Taxable === true)
                    || cachedTaxCodes[0];
    return { value: String(hstCode.Id) };
  } else {
    const exemptCode = cachedTaxCodes.find(t => t.Name === 'E' || t.Name === 'Exempt' || t.Name === 'Out of Scope')
                       || cachedTaxCodes.find(t => /exempt|zero|0%|non|out\s*of\s*scope/i.test(t.Name))
                       || cachedTaxCodes.find(t => t.Taxable === false)
                       || cachedTaxCodes[cachedTaxCodes.length - 1];
    return { value: String(exemptCode.Id) };
  }
}

async function getNextEstimateNumber(config) {
  try {
    const res = await qboApiRequest(config, `select DocNumber, Id from Estimate orderby MetaData.CreateTime desc MAXRESULTS 150`);
    const estimates = res?.QueryResponse?.Estimate || [];

    if (estimates.length > 0) {
      const numbers = estimates
        .map(e => parseInt(e.DocNumber || e.Id, 10))
        .filter(n => !isNaN(n) && n > 0 && n < 90000000);
      if (numbers.length > 0) {
        return String(Math.max(...numbers) + 1);
      }
    }
  } catch (e) {
    console.warn('[QBO Estimate Number Discovery Error]:', e.message);
  }
  return `1001`;
}

async function getNextInvoiceNumber(config) {
  try {
    const res = await qboApiRequest(config, `select DocNumber, Id from Invoice orderby MetaData.CreateTime desc MAXRESULTS 500`);
    const invoices = res?.QueryResponse?.Invoice || [];

    if (invoices.length > 0) {
      const numbers = invoices
        .map(inv => String(inv.DocNumber || '').trim())
        .filter(doc => /^\d+$/.test(doc))
        .map(doc => parseInt(doc, 10))
        .filter(n => Number.isFinite(n) && n > 0 && n < 90000000);
      if (numbers.length > 0) {
        return String(Math.max(...numbers) + 1);
      }
    }
  } catch (e) {
    console.warn('[QBO Invoice Number Discovery Error]:', e.message);
  }
  return `1001`;
}

// ====================================================================
// 2. ACCOUNTS RECEIVABLE & AGING
// ====================================================================

async function getAgingReport(config, minDaysPastDue = 0, clientFilter = null) {
  const query = `select * from Invoice where Balance > '0' MAXRESULTS 500`;
  const qboData = await qboApiRequest(config, query);

  if (qboData?.__authError) {
    return `⚠️ *TITAN OS | QBO AUTHENTICATION ERROR*\nQuickBooks rejected the OAuth token and auto-rotation failed. Verify your Intuit Refresh Token in Supabase \`qbo_credentials\`.`;
  }

  if (!qboData?.QueryResponse?.Invoice?.length) {
    return `🗄️ *TITAN OS | AR LOOKUP: FLEET AGING REPORT*\n\n💰 *Total Outstanding:* $0.00\n──────────────────────────────\nAll accounts are fully paid. Zero open invoices in QuickBooks.`;
  }

  const todayTorontoNoon = new Date(`${getTorontoFinanceDateIso()}T12:00:00Z`);
  let parsedInvoices = qboData.QueryResponse.Invoice.map(inv => {
    const dueDate = inv.DueDate ? new Date(`${String(inv.DueDate).slice(0, 10)}T12:00:00Z`) : todayTorontoNoon;
    const balance = parseFloat(inv.Balance) || 0;
    const diffTime = todayTorontoNoon.getTime() - dueDate.getTime();
    const daysLate = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const customerName = inv.CustomerRef?.name || 'Unknown Client';
    const invoiceNum = inv.DocNumber || inv.Id;

    return { id: inv.Id, customerName, invoiceNum, balance, daysLate };
  });

  if (clientFilter) {
    const needle = clientFilter.toLowerCase().trim();
    parsedInvoices = parsedInvoices.filter(inv =>
      inv.customerName.toLowerCase().includes(needle) ||
      String(inv.invoiceNum).toLowerCase().includes(needle)
    );
  }

  if (minDaysPastDue > 0) {
    parsedInvoices = parsedInvoices.filter(inv => inv.daysLate >= minDaysPastDue);
  }

  if (parsedInvoices.length === 0) {
    const scopeLabel = minDaysPastDue > 0 ? ` (${minDaysPastDue}+ days overdue)` : (clientFilter ? ` for "${clientFilter}"` : '');
    return `🗄️ *TITAN OS | AR LOOKUP*\n\n💰 *Total Matching Balance:* $0.00\n──────────────────────────────\nNo open invoices found${scopeLabel}.`;
  }

  let totalOutstanding = 0;
  parsedInvoices.forEach(inv => { totalOutstanding += inv.balance; });
  parsedInvoices.sort((a, b) => b.daysLate - a.daysLate);

  const invoiceLines = parsedInvoices.map(inv => {
    let statusText = 'Current';
    let emoji = '🟢';

    if (inv.daysLate > 30) {
      statusText = `${inv.daysLate} Days Late`;
      emoji = '🔴';
    } else if (inv.daysLate > 0) {
      statusText = `${inv.daysLate} Days Late`;
      emoji = '🟡';
    }

    return `• *${inv.customerName}* (Inv #${inv.invoiceNum}): $${inv.balance.toFixed(2)} — *${statusText}* ${emoji}`;
  });

  const headerTag = minDaysPastDue > 0
    ? `${minDaysPastDue}+ DAYS OVERDUE`
    : (clientFilter ? clientFilter.toUpperCase() : 'FLEET AGING REPORT');

  return `🗄️ *TITAN OS | AR LOOKUP: ${headerTag}*\n\n` +
         `💰 *Total Outstanding:* $${totalOutstanding.toFixed(2)}\n` +
         `──────────────────────────────\n` +
         invoiceLines.join('\n');
}

async function handleARLookup(config, dispatchTarget, dM, callerIdentity = null, queryContext = null) {
  const sendArMsg = (target, text) => {
    if (typeof dM === 'function') {
      return dM.length >= 3 ? dM(config, target, text) : dM(target, text);
    }
    return Promise.resolve(false);
  };

  await sendArMsg(dispatchTarget, "⏳ Pulling live AR ledger from QuickBooks...");

  try {
    let minDaysPastDue = 0;
    let clientFilter = null;

    const rawQuery = typeof queryContext === 'string'
      ? queryContext
      : (queryContext?.transcript_en || queryContext?.raw_text || '');

    if (/30\+|over\s*30|past\s*30|30\s*days/i.test(rawQuery)) {
      minDaysPastDue = 30;
    } else if (/60\+|over\s*60|past\s*60|60\s*days/i.test(rawQuery)) {
      minDaysPastDue = 60;
    } else if (/90\+|over\s*90|past\s*90|90\s*days/i.test(rawQuery)) {
      minDaysPastDue = 90;
    }

    if (typeof queryContext === 'object' && queryContext !== null) {
      const candidate = queryContext.qbo_customer_name || queryContext.referenced_site_name || null;
      if (candidate && !/all|aging|30|60|90|total|ar|receivable|balance|overdue/i.test(candidate)) {
        clientFilter = candidate;
      }
    }

    const report = await getAgingReport(config, minDaysPastDue, clientFilter);
    return await sendArMsg(dispatchTarget, report);
  } catch (error) {
    console.error('[CRITICAL] Headless Finance AR Exception:', error.message);
    return await sendArMsg(dispatchTarget, `⚠️ AR Ledger offline: ${error.message}`);
  }
}
// === END OF FINANCE.JS CHUNK 2 OF 5 ===
// === START OF FINANCE.JS CHUNK 3A OF 5 ===
// ====================================================================
// 3. HOLD-UNTIL-PAYOUT RECEIPTS, 24H DEDUP, POLYMORPHIC 3-BUTTON REIMBURSE-NOW,
//    ZERO-RESEND SUBCONTRACTOR LABOR RECLASSIFIER & PAGINATED AIRTABLE HYDRATION
// ====================================================================

const recentFinanceReceiptHashes = new Map(); // fingerprintKey -> { expenseRef, vendorName, totalAmountCad, submitterName, createdAtMs }
let inFlightQueueHydrationPromise = null;

/**
 * Registers a skipped/failed QuickBooks Supplier Bill voucher into both `server.js`'s
 * in-memory `QBO_RETRY_SYNC_<KEY>` map (if exposed on `config`) and returns the normalized
 * `retryKey` (`<= 38` chars so `QBO_RETRY_SYNC_<KEY>` fits Meta's 256-byte button ID ceiling).
 */
function stageQboRetryVoucherOnConfig(config, voucherObj = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const rawDoc = String(voucherObj.docNumber || voucherObj.retryKey || `VCH-${Date.now().toString(36).toUpperCase()}`).trim();
  const retryKey = rawDoc.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 36).toUpperCase() || `VCH${Date.now().toString(36).slice(-5).toUpperCase()}`;
  const entry = {
    retryKey,
    docNumber: rawDoc,
    subId: voucherObj.subId || retryKey,
    vendorName: voucherObj.vendorName || voucherObj.workerName || 'Subcontractor',
    workerName: voucherObj.workerName || voucherObj.vendorName || 'Subcontractor',
    workerPhone: voucherObj.workerPhone || '',
    workerLanguage: voucherObj.workerLanguage || 'en',
    workerId: voucherObj.workerId || null,
    subtotal: Number(voucherObj.subtotal || 0),
    subtotalCad: Number(voucherObj.subtotal || 0),
    reimbursement: Number(voucherObj.reimbursement || 0),
    reimbursementCad: Number(voucherObj.reimbursement || 0),
    reimbursementDescription: voucherObj.reimbursementDescription || '',
    reimbursementCategoryHint: voucherObj.reimbursementCategoryHint || 'Hardware & Supplies',
    hstNumber: voucherObj.hstNumber || null,
    hstAmount: Number(voucherObj.hstAmount || 0),
    hstAmountCad: Number(voucherObj.hstAmount || 0),
    amount: Number(voucherObj.amount || 0),
    totalAmountCad: Number(voucherObj.amount || 0),
    description: voucherObj.description || 'Subcontractor Services',
    memo: voucherObj.memo || voucherObj.description || 'Titan OS Approved Payout',
    txnDate: voucherObj.txnDate || getTorontoFinanceDateIso(),
    siteOrContext: voucherObj.siteOrContext || 'Field Operations',
    rateBasis: voucherObj.rateBasis || 'Approved Rate',
    interacAlreadySent: Boolean(voucherObj.interacAlreadySent),
    interacSentAmountCad: voucherObj.interacSentAmountCad ?? null,
    dailyAssignmentRecordId: voucherObj.dailyAssignmentRecordId || null,
    assignmentId: voucherObj.dailyAssignmentRecordId || null,
    signedReceiptUrl: voucherObj.signedReceiptUrl || null,
    errorReason: voucherObj.errorReason || 'QuickBooks Bill sync skipped',
    createdAtMs: Date.now()
  };

  try {
    if (typeof activeCfg?.registerQboRetryVoucher === 'function') {
      activeCfg.registerQboRetryVoucher(retryKey, entry);
    } else if (typeof activeCfg?.getQboRetryVoucherMap === 'function') {
      const retryMap = activeCfg.getQboRetryVoucherMap();
      if (retryMap && typeof retryMap.set === 'function') {
        retryMap.set(retryKey, entry);
      }
    } else if (activeCfg?.pendingQboSyncRetries instanceof Map) {
      activeCfg.pendingQboSyncRetries.set(retryKey, entry);
    }
  } catch (err) {
    console.warn('[Finance QBO Retry Staging Warning]:', err.message);
  }

  return retryKey;
}

/**
 * Polymorphic Receipt Button & Command Argument Normalizer (`normalizeReceiptActionArgs`):
 * Protects `handleImmediateReceiptReimbursement` and `handleReceiptDecision` against positional
 * argument shifts across all `server.js` call sites:
 *  - 5-arg `handleReceiptDecision` style: `(config, buttonId, dispatchTarget, dM, airtableWriteWithAutoDrop)`
 *  - 6-arg `approverIdentity` style: `(config, buttonId, approverIdentity, dispatchTarget, dM, airtableWriteWithAutoDrop)`
 *  - 6-arg trailing-identity style: `(config, buttonId, dispatchTarget, dM, approverIdentity, airtableWriteWithAutoDrop)`
 *  - Options-object style: `(config, { expenseRef, dispatchTarget, callerIdentity, sendWhatsAppMessage, airtableWriteWithAutoDrop })`
 * Normalizes both 2-arg `dM(to, body)` and 3-arg `whatsapp.sendWhatsAppMessage(config, to, body)`.
 */
function normalizeReceiptActionArgs(config, arg2, arg3, arg4, arg5, arg6) {
  const activeCfg = captureFinanceConfig(config) || config;
  let rawRef = '';
  let approverIdentity = null;
  let dispatchTarget = '';
  let rawSendFn = null;
  let rawButtonsFn = null;
  let writerFn = null;

  if (arg2 && typeof arg2 === 'object' && !Array.isArray(arg2)) {
    rawRef = String(arg2.rawExpenseRef || arg2.expenseRef || arg2.buttonId || arg2.buttonOrCommandId || arg2.ref || '').trim();
    approverIdentity = arg2.approverIdentity || arg2.callerIdentity || null;
    dispatchTarget = String(
      arg2.approverDispatchTarget ||
      arg2.dispatchTarget ||
      arg2.executivePhone ||
      arg2.fromPhone ||
      approverIdentity?.phone ||
      ''
    ).trim();
    rawSendFn = arg2.sendWhatsAppMessage || arg2.sendWhatsAppMessageOverride || arg2.dM || null;
    rawButtonsFn = arg2.sendWhatsAppButtons || null;
    writerFn = arg2.airtableWriteWithAutoDrop || arg2.airtableWriteOverride || null;
  } else {
    rawRef = String(arg2 || '').trim();
    const tailArgs = [arg3, arg4, arg5, arg6];
    const fnArgs = [];

    for (const item of tailArgs) {
      if (item === null || item === undefined) continue;
      if (typeof item === 'string') {
        if (!dispatchTarget && item.trim()) {
          dispatchTarget = item.trim();
        }
      } else if (typeof item === 'function') {
        fnArgs.push(item);
      } else if (typeof item === 'object') {
        if (!approverIdentity) {
          approverIdentity = item;
        }
      }
    }

    for (const fn of fnArgs) {
      const fnName = String(fn.name || '');
      if (/airtable|autodrop|write/i.test(fnName) && !/whatsapp|send|dm/i.test(fnName)) {
        if (!writerFn) writerFn = fn;
      } else if (/button/i.test(fnName)) {
        if (!rawButtonsFn) rawButtonsFn = fn;
      } else if (!rawSendFn) {
        rawSendFn = fn;
      } else if (!writerFn) {
        writerFn = fn;
      }
    }
  }

  if (!dispatchTarget && approverIdentity?.phone) {
    dispatchTarget = String(approverIdentity.phone).trim();
  }
  if (!dispatchTarget && activeCfg?.meta?.targetVerifiedPhone) {
    dispatchTarget = String(activeCfg.meta.targetVerifiedPhone).trim();
  }
  if (!writerFn && typeof activeCfg?.airtableWriteWithAutoDrop === 'function') {
    writerFn = activeCfg.airtableWriteWithAutoDrop;
  }

  const sendMsg = (target, text) => {
    const dest = target || dispatchTarget;
    if (typeof rawSendFn === 'function') {
      return rawSendFn.length >= 3 ? rawSendFn(activeCfg, dest, text) : rawSendFn(dest, text);
    }
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') {
      return activeCfg.sendWhatsAppMessage.length >= 3
        ? activeCfg.sendWhatsAppMessage(activeCfg, dest, text)
        : activeCfg.sendWhatsAppMessage(dest, text);
    }
    return Promise.resolve(false);
  };

  const sendBtns = (target, text, buttons) => {
    const dest = target || dispatchTarget;
    const btnCandidate = rawButtonsFn || activeCfg?.sendWhatsAppButtons;
    if (typeof btnCandidate === 'function') {
      return btnCandidate.length >= 4
        ? btnCandidate(activeCfg, dest, text, buttons)
        : btnCandidate(dest, text, buttons);
    }
    return sendMsg(dest, text);
  };

  return {
    activeCfg,
    rawRef,
    approverIdentity,
    dispatchTarget,
    sendMsg,
    sendBtns,
    writer: writerFn
  };
}

function pruneExpiredPendingReceipts() {
  const now = Date.now();
  for (const [id, rec] of pendingReceiptsById.entries()) {
    if (now - (rec.createdAtMs || 0) > RECEIPT_HOLD_TTL_MS) {
      pendingReceiptsById.delete(id);
    }
  }
  for (const [fpKey, meta] of recentFinanceReceiptHashes.entries()) {
    if (now - (meta.createdAtMs || 0) > RECEIPT_DEDUP_WINDOW_MS) {
      recentFinanceReceiptHashes.delete(fpKey);
    }
  }
}

function getWorkerReceiptLookupKeys(workerRecord, submitterName = '', callerPhone = '') {
  const keys = new Set();
  if (workerRecord?.id) keys.add(`id:${workerRecord.id}`);
  const cleanPhone = normalizeE164Digits(
    workerRecord?.fields?.['WhatsApp Number'] || workerRecord?.fields?.['Phone E164'] || workerRecord?.fields?.['Phone'] || callerPhone || ''
  );
  if (cleanPhone) keys.add(`phone:${cleanPhone}`);
  const cleanName = String(workerRecord?.fields?.['Full Name'] || submitterName || '').trim().toLowerCase();
  if (cleanName && cleanName !== 'field tech' && cleanName !== 'operative' && cleanName !== 'field operative') {
    keys.add(`name:${cleanName}`);
  }
  return Array.from(keys);
}

function resolveUsdToCadRate(config) {
  const activeCfg = captureFinanceConfig(config) || config;
  const cfgRate = Number(activeCfg?.companyCards?.usdToCadFallbackRate || process.env.USD_TO_CAD_RATE || DEFAULT_USD_TO_CAD_RATE);
  return (Number.isFinite(cfgRate) && cfgRate > 0.5 && cfgRate < 3.0) ? cfgRate : DEFAULT_USD_TO_CAD_RATE;
}

function resolveWorkerPreferredLanguage(config, workerRecord = null, workerPhone = '') {
  const activeCfg = captureFinanceConfig(config) || config;
  if (typeof activeCfg?.resolveCallerReplyLanguage === 'function') {
    try {
      return activeCfg.resolveCallerReplyLanguage(workerPhone, workerRecord, null) || 'en';
    } catch (e) {}
  }
  return String(workerRecord?.fields?.['Language'] || 'English').trim();
}

async function fetchOpenFinanceAssignmentsFromAirtable(config, forceDirectAirtable = false) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!activeCfg) return [];

  try {
    if (!forceDirectAirtable && typeof activeCfg.getCachedOpenAssignments === 'function') {
      const cached = await activeCfg.getCachedOpenAssignments(true);
      if (Array.isArray(cached) && cached.length > 0) return cached;
    }

    const apiKey = String(activeCfg?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
    const baseId = String(activeCfg?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
    if (!apiKey || !baseId) return [];

    const endpoint = String(activeCfg?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
    const filter = encodeURIComponent(`AND({Status}!="Complete", {Status}!="Closed", {Status}!="Cancelled")`);
    const allRecords = [];
    let offset = null;

    do {
      const url =
        `${endpoint}/${baseId}/Daily%20Assignments?pageSize=100&filterByFormula=${filter}` +
        (offset ? `&offset=${encodeURIComponent(offset)}` : '');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(url, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` },
          signal: controller.signal
        });
        clearTimeout(timer);
        if (!res || !res.ok) break;
        const data = await res.json();
        if (Array.isArray(data?.records)) {
          allRecords.push(...data.records);
        }
        offset = data?.offset || null;
      } finally {
        clearTimeout(timer);
      }
    } while (offset && allRecords.length < 500);

    return allRecords;
  } catch (err) {
    console.warn('[Finance Airtable Queue Fetch Warning]:', err.message);
    return [];
  }
}

/**
 * Targeted Single-Receipt Airtable Rescue (`rescueSingleReceiptFromAirtableByRef`):
 * Queries `Daily Assignments` directly by `#REF` (`ZCXB`, `FJT7`) or `rec...` Record ID if RAM
 * misses after a Render container redeploy, distinguishing already-closed receipts from open rows.
 */
async function rescueSingleReceiptFromAirtableByRef(config, cleanRef) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!activeCfg || !cleanRef) return { entry: null, alreadyClosedRow: null };

  try {
    const apiKey = String(activeCfg?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
    const baseId = String(activeCfg?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
    if (!apiKey || !baseId) return { entry: null, alreadyClosedRow: null };

    const endpoint = String(activeCfg?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
    const safeNeedle = String(cleanRef).replace(/["\\]/g, '').trim();
    if (!safeNeedle) return { entry: null, alreadyClosedRow: null };

    const formula = /^rec[A-Za-z0-9]{14}$/.test(safeNeedle)
      ? `RECORD_ID()="${safeNeedle}"`
      : `FIND("${safeNeedle.toUpperCase()}", UPPER({Notes}))>0`;

    const url = `${endpoint}/${baseId}/Daily%20Assignments?maxRecords=10&filterByFormula=${encodeURIComponent(formula)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let rows = [];
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res && res.ok) {
        const data = await res.json().catch(() => ({}));
        rows = Array.isArray(data?.records) ? data.records : [];
      }
    } finally {
      clearTimeout(timer);
    }

    if (rows.length === 0) return { entry: null, alreadyClosedRow: null };

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);
    for (const row of rows) {
      const parsed = parseAirtableReceiptAssignment(row, liveWorkers, activeCfg);
      if (parsed) {
        pendingReceiptsById.set(parsed.receiptId, parsed);
        return { entry: parsed, alreadyClosedRow: null };
      }
    }

    const closedHit = rows.find(r => {
      const st = String(r?.fields?.['Status'] || '').trim().toLowerCase();
      const nt = String(r?.fields?.['Notes'] || '');
      return (
        st === 'complete' ||
        st === 'closed' ||
        st === 'cancelled' ||
        /\[(?:REIMBURSED_IMMEDIATELY|RECEIPT REIMBURSED ON BILL|RECEIPT REIMBURSED ON VOUCHER|COMPANY CARD|ARCHIVED RETURN SLIP|ARCHIVED \$0\.00)/i.test(nt)
      );
    }) || null;

    return { entry: null, alreadyClosedRow: closedHit };
  } catch (err) {
    console.warn('[Single Receipt Airtable Rescue Warning]:', err.message);
    return { entry: null, alreadyClosedRow: null };
  }
}

function isEntrySubcontractorLaborInvoice(entry, explicitForceLabor = false) {
  if (explicitForceLabor) return true;
  if (!entry) return false;
  if (entry.isSubcontractorLaborInvoice === true) return true;
  const v = String(entry.vendorName || entry.merchant || '').trim();
  const cat = String(entry.categoryName || '').trim();
  return (
    /^(?:bounce\s+padel(?:\s+courts?)?(?:\s+ltd\.?)?|bpc|subcontractor\s+labor\s+invoice)$/i.test(v) ||
    /subcontractor.*labou?r/i.test(cat)
  );
}

function parseAirtableReceiptAssignment(record, liveWorkers = [], config = null) {
  try {
    if (!record || !record.id || !record.fields) return null;
    const f = record.fields;
    const statusStr = String(f['Status'] || '').trim().toLowerCase();
    const catStr = String(f['Task Category'] || '').trim().toLowerCase();
    const notes = sanitizeUtf8MojibakeText(String(f['Notes'] || '').trim());

    if (statusStr === 'complete' || statusStr === 'closed' || statusStr === 'cancelled') return null;

    // Strictly skip already-settled, company-card, immediate-reimbursed, or archived return/$0.00-slip rows
    if (/\[(?:COMPANY CARD RECEIPT|COMPANY CARD ROUTED|RECEIPT REIMBURSED ON BILL|RECEIPT REIMBURSED ON VOUCHER|REIMBURSED_IMMEDIATELY|ARCHIVED RETURN SLIP|ARCHIVED \$0\.00)/i.test(notes)) {
      return null;
    }

    const isReceiptRecord =
      catStr === 'expense receipt' ||
      /\[(?:RECEIPT\s+(?:PENDING PAYROLL|APPROVED FOR WORKER PAYOUT|STAGED|TRIAGE)|EXPENSE RECEIPT|UNTAPPED RECEIPT)/i.test(notes);
    if (!isReceiptRecord) return null;

    // Match Pattern A (V6.5.2+ Finance format):
    // [RECEIPT PENDING PAYROLL #GJ4M] Morris: $184.19 CAD (Inc. $21.19 tax) at Comfort Inn — Hotel room
    const headerMatchA = notes.match(
      /\[RECEIPT\s+(PENDING PAYROLL|APPROVED FOR WORKER PAYOUT)\s+#([A-Z0-9_-]+)\]\s*([^:]+):\s*\$([0-9,]+(?:\.[0-9]{1,2})?)\s*(CAD|USD)?/i
    );

    // Match Pattern B (`server.js` `/pending` & fallback formats):
    // [EXPENSE RECEIPT TRIAGE #ZCXB] Worker: Yeikol | Merchant: Bounce Padel Court | Gross: $1300.00 CAD
    const headerMatchB = !headerMatchA
      ? (notes.match(/\[(?:EXPENSE RECEIPT[^\]]*|RECEIPT[^\]]*)\s*#([A-Z0-9_-]+)\]/i) || notes.match(/#([A-Z0-9]{4,8})\b/i))
      : null;

    if (!headerMatchA && !headerMatchB && catStr !== 'expense receipt') return null;

    let tagState = 'PENDING PAYROLL';
    let expenseRef = record.id.slice(-4).toUpperCase();
    let submitterName = 'Field Tech';
    let rawOriginalAmount = 0;
    let currencyCode = 'CAD';
    let vendorName = 'Merchant';
    let itemsSummary = 'Out-of-pocket supplies';

    if (headerMatchA) {
      tagState = String(headerMatchA[1] || '').toUpperCase();
      expenseRef = String(headerMatchA[2] || expenseRef).trim().toUpperCase();
      submitterName = String(headerMatchA[3] || 'Field Tech').trim();
      rawOriginalAmount = Number(Math.max(0, parseFloat(String(headerMatchA[4] || '0').replace(/,/g, ''))).toFixed(2));
      currencyCode = String(headerMatchA[5] || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';

      const vendorMatch = notes.match(/(?:\)\s+at|\bat)\s+([^—\n|]+?)(?:\s+—|\s*\||\n|$)/i);
      if (vendorMatch) vendorName = String(vendorMatch[1]).trim();
      const summaryMatch = notes.match(/—\s*([^\n|]+)/);
      if (summaryMatch) itemsSummary = String(summaryMatch[1]).trim();
    } else {
      if (headerMatchB && headerMatchB[1]) {
        expenseRef = String(headerMatchB[1]).trim().toUpperCase();
      }
      const wHit =
        notes.match(/(?:Worker|Submitted By|Operative|Tech):\s*([^|\n—]+)/i) ||
        notes.match(/\]\s*([A-Za-zÀ-ÿ' .-]{2,36}):\s*\$/);
      if (wHit) submitterName = String(wHit[1]).trim();

      const mHit =
        notes.match(/(?:Merchant|Vendor|Store):\s*([^|\n($—]+)/i) ||
        notes.match(/\bat\s+([^—\n|]+?)(?:\s+—|\s*\||\n|$)/i);
      if (mHit) vendorName = String(mHit[1]).trim();

      const amtHit =
        notes.match(/(?:Gross(?:\s*Total)?|Total(?:\s*Approved)?|Amount)\s*:\s*\$\s*([0-9,]+(?:\.[0-9]{1,2})?)\s*(CAD|USD)?/i) ||
        notes.match(/\$\s*([0-9,]+(?:\.[0-9]{1,2})?)\s*(CAD|USD)?/i);
      if (amtHit) {
        rawOriginalAmount = Number(Math.max(0, parseFloat(String(amtHit[1] || '0').replace(/,/g, ''))).toFixed(2));
        currencyCode = String(amtHit[2] || (/\bUSD\b/i.test(notes) ? 'USD' : 'CAD')).toUpperCase() === 'USD' ? 'USD' : 'CAD';
      }

      const capHit =
        notes.match(/(?:Caption|Items|Summary):\s*"?([^"\n|]+)"?/i) ||
        notes.match(/—\s*([^\n|]+)/);
      if (capHit) itemsSummary = String(capHit[1]).trim();
    }

    // Hydrate open $0.00 thermal-fade OCR rows (`#FJT7`) so Payroll can clear/archive them in 1 tap
    const isZeroAmountHydrated = rawOriginalAmount <= 0;
    const isSubLaborInvoice = /^(?:bounce\s+padel(?:\s+courts?)?(?:\s+ltd\.?)?|bpc|subcontractor\s+labor\s+invoice)$/i.test(vendorName);

    const fxRate = currencyCode === 'USD' ? resolveUsdToCadRate(config) : 1;
    const cadExplicitMatch = notes.match(/CAD Equiv:\s*\$([0-9,]+(?:\.[0-9]{1,2})?)/i);
    const totalAmountCad = isZeroAmountHydrated
      ? 0
      : (cadExplicitMatch
          ? Number(parseFloat(cadExplicitMatch[1].replace(/,/g, '')).toFixed(2))
          : Number((rawOriginalAmount * fxRate).toFixed(2)));

    const taxMatch = notes.match(/Inc\.\s*\$([0-9,]+(?:\.[0-9]{1,2})?)\s*tax/i);
    const extractedTax = (!isZeroAmountHydrated && taxMatch)
      ? Number(Math.max(0, parseFloat(taxMatch[1].replace(/,/g, ''))).toFixed(2))
      : 0;

    const tenderMatch = notes.match(/\|\s*Tender:\s*([^\n|]+)/i);
    const paymentHint = tenderMatch ? String(tenderMatch[1]).trim() : '';
    const cardHit = notes.match(/(?:Card\s*\*|\*)(\d{4})\b/i);
    const cardLast4 = extractAnchoredCardLast4(paymentHint, cardHit ? cardHit[1] : '');

    const vaultMatch = notes.match(/(?:Vault|Receipt|Photo|Media):\s*(https?:\/\/\S+)/i);
    const signedReceiptUrl = vaultMatch ? String(vaultMatch[1]).trim() : null;

    const linkedWorkerIds = Array.isArray(f['Worker']) ? f['Worker'] : [];
    const linkedWorkerId = linkedWorkerIds[0] || null;
    const matchedWorker = resolveFreshWorkerRecord(liveWorkers, null, linkedWorkerId, submitterName, submitterName, '');
    const workerPhone = normalizeE164Digits(
      matchedWorker?.fields?.['WhatsApp Number'] || matchedWorker?.fields?.['Phone E164'] || matchedWorker?.fields?.['Phone'] || ''
    );
    const workerKeys = getWorkerReceiptLookupKeys(matchedWorker, submitterName, workerPhone);
    if (linkedWorkerId && !workerKeys.includes(`id:${linkedWorkerId}`)) {
      workerKeys.push(`id:${linkedWorkerId}`);
    }

    const linkedSiteIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f['Date'] || ''))
      ? String(f['Date'])
      : getTorontoFinanceDateIso();

    const createdMs = record.createdTime ? new Date(record.createdTime).getTime() : Date.now();
    const status = tagState.includes('APPROVED') ? 'REIMBURSE' : 'PENDING_PAYROLL';

    return {
      receiptId: `DA_${expenseRef}_${record.id.slice(-4).toUpperCase()}`,
      expenseRef,
      submitterName: sanitizeUtf8MojibakeText(matchedWorker?.fields?.['Full Name'] || submitterName),
      workerName: sanitizeUtf8MojibakeText(matchedWorker?.fields?.['Full Name'] || submitterName),
      workerRecord: matchedWorker || null,
      workerId: linkedWorkerId || matchedWorker?.id || null,
      workerPhone,
      workerKeys,
      siteId: linkedSiteIds[0] || null,
      vendorName: sanitizeUtf8MojibakeText(vendorName),
      merchant: sanitizeUtf8MojibakeText(vendorName),
      isSubcontractorLaborInvoice: isSubLaborInvoice,
      originalAmount: rawOriginalAmount,
      grossTotal: totalAmountCad,
      totalAmount: totalAmountCad, // Always normalized to CAD for QBO CAD Bill & Friday payout bundling
      extractedTax: currencyCode === 'CAD' ? extractedTax : 0,
      currencyCode,
      categoryName: isSubLaborInvoice
        ? 'Subcontractor Installation Labour'
        : (/\b(?:rotary\s*hammer|hammer\s*drill|sds|grinder|laser\s*level|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(itemsSummary) && totalAmountCad >= 150
            ? 'Tools & Equipment'
            : 'Hardware & Supplies'),
      itemsSummary: sanitizeUtf8MojibakeText(itemsSummary),
      summary: sanitizeUtf8MojibakeText(itemsSummary),
      paymentHint,
      cardLast4,
      txnDate,
      signedReceiptUrl,
      dailyAssignmentRecordId: record.id,
      mediaBuffers: [],
      status,
      settledInBillId: null,
      createdAtMs: Number.isFinite(createdMs) ? createdMs : Date.now(),
      hydratedFromAirtable: true,
      isZeroAmountHydrated
    };
  } catch (err) {
    console.warn('[Receipt Hydrate Parse Warning]:', err.message);
    return null;
  }
}

async function hydratePendingReceiptsFromAirtable(config, preloadedAssignments = null, opts = {}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    if (!activeCfg) return 0;

    const openAssignments = Array.isArray(preloadedAssignments)
      ? preloadedAssignments
      : await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);

    if (!Array.isArray(openAssignments) || openAssignments.length === 0) return 0;

    let liveWorkers = [];
    if (opts.useWarmWorkerCache && typeof activeCfg?.getCachedWorkers === 'function') {
      liveWorkers = await activeCfg.getCachedWorkers(false).catch(() => []);
    }
    if (!Array.isArray(liveWorkers) || liveWorkers.length === 0) {
      liveWorkers = await fetchLiveWorkersPool(activeCfg, null);
    }

    let hydratedCount = 0;

    for (const rec of openAssignments) {
      const parsed = parseAirtableReceiptAssignment(rec, liveWorkers, activeCfg);
      if (!parsed) continue;

      let existingMatch = null;
      for (const existing of pendingReceiptsById.values()) {
        if (
          (existing.dailyAssignmentRecordId && existing.dailyAssignmentRecordId === parsed.dailyAssignmentRecordId) ||
          (existing.expenseRef && existing.expenseRef === parsed.expenseRef)
        ) {
          existingMatch = existing;
          break;
        }
      }

      if (existingMatch) {
        if (parsed.status === 'REIMBURSE' && existingMatch.status === 'PENDING_PAYROLL') {
          existingMatch.status = 'REIMBURSE';
        }
        if (!existingMatch.dailyAssignmentRecordId) {
          existingMatch.dailyAssignmentRecordId = parsed.dailyAssignmentRecordId;
        }
        if (!existingMatch.signedReceiptUrl && parsed.signedReceiptUrl) {
          existingMatch.signedReceiptUrl = parsed.signedReceiptUrl;
        }
        if (!existingMatch.cardLast4 && parsed.cardLast4) {
          existingMatch.cardLast4 = parsed.cardLast4;
        }
        if (parsed.isSubcontractorLaborInvoice) {
          existingMatch.isSubcontractorLaborInvoice = true;
        }
      } else {
        pendingReceiptsById.set(parsed.receiptId, parsed);
        hydratedCount++;
      }
    }

    if (hydratedCount > 0) {
      console.log(`[Receipt Hydrator] Restored ${hydratedCount} open worker receipt(s) from Airtable Daily Assignments.`);
    }
    return hydratedCount;
  } catch (err) {
    console.warn('[Receipt Hydrator Warning]:', err.message);
    return 0;
  }
}

async function persistStagedPayoutBatchToAirtable(config, batch, airtableWriteWithAutoDrop = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    if (typeof writer !== 'function' || !batch || !batch.batchId || !Array.isArray(batch.items)) return null;

    const serializableBatch = {
      batchId: batch.batchId,
      type: batch.type,
      siteName: batch.siteName,
      createdAt: batch.createdAt || Date.now(),
      items: batch.items.map(it => ({
        workerId: it.workerId || null,
        workerName: it.workerName || '',
        vendorName: it.vendorName || '',
        workerPhone: it.workerPhone || '',
        workerLanguage: it.workerLanguage || 'English',
        payTier: it.payTier || '',
        pinDays: it.pinDays || 0,
        isLeadCloser: Boolean(it.isLeadCloser),
        hours: it.hours || null,
        hourlyRate: it.hourlyRate || null,
        subtotal: it.subtotal || 0,
        reimbursement: it.reimbursement || 0,
        reimbursementDescription: it.reimbursementDescription || '',
        bundledReceiptRefs: Array.isArray(it.bundledReceipts)
          ? it.bundledReceipts.map(r => r.expenseRef).filter(Boolean)
          : [],
        hstNumber: it.hstNumber || null,
        hstAmount: it.hstAmount || 0,
        amount: it.amount || 0,
        description: it.description || '',
        docNumber: it.docNumber || '',
        txnDate: it.txnDate || getTorontoFinanceDateIso(),
        interacAlreadySent: Boolean(it.interacAlreadySent),
        interacSentAmountCad: it.interacSentAmountCad ?? null
      }))
    };

    const primaryItem = batch.items[0] || {};
    const todayIso = getTorontoFinanceDateIso();
    const daPayload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Status': 'Open',
      'Priority': 'High',
      'Notes': `[PAYOUT_BATCH_STAGED #${batch.batchId}] ${primaryItem.workerName || 'Contractor'} — $${Number(primaryItem.amount || 0).toFixed(2)} CAD (${batch.siteName})\nBATCH_JSON:${JSON.stringify(serializableBatch)}`
    };
    if (primaryItem.workerId) {
      daPayload['Worker'] = [primaryItem.workerId];
    }

    const daRes = await writer('Daily Assignments', daPayload).catch(() => null);
    const recId = daRes?.record?.id || daRes?.id || null;
    if (recId) {
      batch.dailyAssignmentRecordId = recId;
    }
    return recId;
  } catch (err) {
    console.warn('[Payout Batch Persist Warning]:', err.message);
    return null;
  }
}

async function hydratePendingPayoutBatchesFromAirtable(config, preloadedAssignments = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    if (!activeCfg) return 0;

    const openAssignments = Array.isArray(preloadedAssignments)
      ? preloadedAssignments
      : await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);

    if (!Array.isArray(openAssignments) || openAssignments.length === 0) return 0;

    let restored = 0;
    for (const rec of openAssignments) {
      if (!rec?.id || !rec?.fields) continue;
      const statusStr = String(rec.fields['Status'] || '').trim().toLowerCase();
      if (statusStr === 'complete' || statusStr === 'closed' || statusStr === 'cancelled') continue;

      const notes = String(rec.fields['Notes'] || '');
      if (!notes.includes('[PAYOUT_BATCH_STAGED #') || !notes.includes('BATCH_JSON:')) continue;

      const jsonIdx = notes.indexOf('BATCH_JSON:');
      const rawJson = notes.slice(jsonIdx + 'BATCH_JSON:'.length).trim();
      if (!rawJson) continue;

      try {
        const parsedBatch = JSON.parse(rawJson);
        if (!parsedBatch?.batchId || !Array.isArray(parsedBatch.items)) continue;
        if (Date.now() - (parsedBatch.createdAt || 0) > PAYOUT_BATCH_TTL_MS) continue;

        if (!pendingPayoutBatches.has(parsedBatch.batchId)) {
          parsedBatch.dailyAssignmentRecordId = rec.id;
          pendingPayoutBatches.set(parsedBatch.batchId, parsedBatch);
          restored++;
        } else {
          const existing = pendingPayoutBatches.get(parsedBatch.batchId);
          if (!existing.dailyAssignmentRecordId) existing.dailyAssignmentRecordId = rec.id;
        }
      } catch (parseErr) {
        console.warn('[Payout Batch JSON Hydrate Warning]:', parseErr.message);
      }
    }

    if (restored > 0) {
      console.log(`[Payout Batch Hydrator] Restored ${restored} staged payout approval card(s) from Airtable.`);
    }
    return restored;
  } catch (err) {
    console.warn('[Payout Batch Hydrator Warning]:', err.message);
    return 0;
  }
}

async function hydrateAllDurableFinanceQueues(config) {
  if (inFlightQueueHydrationPromise) {
    return await inFlightQueueHydrationPromise;
  }

  inFlightQueueHydrationPromise = (async () => {
    try {
      const activeCfg = captureFinanceConfig(config) || config;
      if (!activeCfg) return { receipts: 0, payouts: 0, rentClaims: 0 };
      bootHydrationTriggered = true;

      const openAssignments = await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);
      const receipts = await hydratePendingReceiptsFromAirtable(activeCfg, openAssignments, { useWarmWorkerCache: true });
      const payouts = await hydratePendingPayoutBatchesFromAirtable(activeCfg, openAssignments);
      const rentClaims = typeof hydratePendingRentClaimsFromAirtable === 'function'
        ? await hydratePendingRentClaimsFromAirtable(activeCfg, openAssignments)
        : 0;

      return { receipts, payouts, rentClaims };
    } catch (err) {
      console.warn('[hydrateAllDurableFinanceQueues Warning]:', err.message);
      return { receipts: 0, payouts: 0, rentClaims: 0 };
    } finally {
      inFlightQueueHydrationPromise = null;
    }
  })();

  return await inFlightQueueHydrationPromise;
}

async function getStagedReimbursableReceiptsForWorker(configOrWorker, maybeWorkerOrName = '', maybeNameOrPhone = '', maybePhone = '') {
  pruneExpiredPendingReceipts();

  let activeCfg = lastKnownFinanceConfig;
  let workerRecord = null;
  let workerName = '';
  let workerPhone = '';

  const firstLooksLikeConfig = Boolean(
    configOrWorker &&
    typeof configOrWorker === 'object' &&
    !configOrWorker.fields &&
    (configOrWorker.airtable || configOrWorker.qbo || configOrWorker.meta || configOrWorker.supabase || typeof configOrWorker.getCachedWorkers === 'function')
  );

  if (firstLooksLikeConfig) {
    activeCfg = captureFinanceConfig(configOrWorker) || activeCfg;
    workerRecord = maybeWorkerOrName || null;
    workerName = String(maybeNameOrPhone || '');
    workerPhone = String(maybePhone || '');
  } else {
    workerRecord = configOrWorker || null;
    workerName = String(maybeWorkerOrName || '');
    workerPhone = String(maybeNameOrPhone || '');
  }

  if (activeCfg) {
    await hydratePendingReceiptsFromAirtable(activeCfg, null, { useWarmWorkerCache: true });
  }

  const targetKeys = new Set(getWorkerReceiptLookupKeys(workerRecord, workerName, workerPhone));
  if (targetKeys.size === 0) return [];

  const matches = [];
  for (const rec of pendingReceiptsById.values()) {
    if (rec.status !== 'REIMBURSE' && rec.status !== 'PENDING_PAYROLL') continue;
    if (rec.settledInBillId) continue;
    // Exclude $0.00 thermal-fade slips AND standalone Subcontractor Labor Invoices from out-of-pocket store receipt bundling
    if (!(Number(rec.totalAmount) > 0)) continue;
    if (isEntrySubcontractorLaborInvoice(rec, false)) continue;

    const recKeys = rec.workerKeys || [];
    if (recKeys.some(k => targetKeys.has(k))) {
      matches.push(rec);
    }
  }
  return matches;
}

async function postCompanyExpenseReceiptToQbo(config, receiptEntry) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!activeCfg?.qbo?.companyId || (!activeCfg.qbo.accessToken && !activeCfg.qbo.refreshToken)) {
    recordFinanceMetric('qbo_sync_skips', 1, `Purchase #${receiptEntry?.expenseRef || 'N/A'}: QBO credentials offline`);
    return { ok: false, statusText: 'QBO Offline (Saved in Airtable)' };
  }

  try {
    const paymentAccount = await resolveQboPaymentAccount(activeCfg, receiptEntry.cardLast4 || '');
    const expenseAccount = await resolveQboExpenseAccount(
      activeCfg,
      receiptEntry.categoryName,
      `${receiptEntry.vendorName || ''} ${receiptEntry.itemsSummary || ''}`
    );
    const vendorRef = await findOrCreateQboVendor(activeCfg, receiptEntry.vendorName);

    const hasValidCanadianTax =
      receiptEntry.currencyCode === 'CAD' &&
      receiptEntry.extractedTax > 0 &&
      receiptEntry.extractedTax < receiptEntry.totalAmount;

    const taxCodeRef = await resolveQboTaxCode(activeCfg, hasValidCanadianTax);
    const netAmount = hasValidCanadianTax
      ? Number((receiptEntry.totalAmount - receiptEntry.extractedTax).toFixed(2))
      : Number(receiptEntry.totalAmount.toFixed(2));

    const fxMemo = receiptEntry.currencyCode === 'USD' && receiptEntry.originalAmount
      ? ` [Converted from $${Number(receiptEntry.originalAmount).toFixed(2)} USD]`
      : '';
    const cardMemo = receiptEntry.cardLast4
      ? ` [Card *${receiptEntry.cardLast4}]`
      : (receiptEntry.paymentHint ? ` (${receiptEntry.paymentHint})` : '');
    const effectiveTxnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(receiptEntry.txnDate || ''))
      ? receiptEntry.txnDate
      : getTorontoFinanceDateIso();

    const purchasePayload = {
      PaymentType: 'Cash',
      TxnDate: effectiveTxnDate,
      AccountRef: paymentAccount,
      GlobalTaxCalculation: hasValidCanadianTax ? 'TaxExcluded' : 'NotApplicable',
      PrivateNote: `Titan OS Company/Float Expense Receipt #${receiptEntry.expenseRef} — Submitted by ${receiptEntry.submitterName}${cardMemo}${fxMemo}`,
      Line: [{
        Amount: netAmount,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: `${receiptEntry.categoryName} - ${receiptEntry.vendorName} (${receiptEntry.submitterName} — Company/Float${fxMemo})`,
        AccountBasedExpenseLineDetail: {
          AccountRef: expenseAccount,
          TaxCodeRef: { value: String(taxCodeRef.value) }
        }
      }]
    };

    if (vendorRef && vendorRef.value) {
      purchasePayload.EntityRef = {
        value: String(vendorRef.value),
        name: vendorRef.name,
        type: 'Vendor'
      };
    }

    if (hasValidCanadianTax) {
      purchasePayload.TxnTaxDetail = {
        TotalTax: Number(receiptEntry.extractedTax.toFixed(2))
      };
    }

    let purchaseRes = await qboApiRequest(activeCfg, '/purchase', 'POST', purchasePayload);

    if (!purchaseRes && hasValidCanadianTax) {
      const simplePayload = {
        PaymentType: 'Cash',
        TxnDate: effectiveTxnDate,
        AccountRef: paymentAccount,
        PrivateNote: `Titan OS Company/Float Expense Receipt #${receiptEntry.expenseRef} — Submitted by ${receiptEntry.submitterName} (Inc. $${receiptEntry.extractedTax.toFixed(2)} tax)${cardMemo}${fxMemo}`,
        Line: [{
          Amount: Number(receiptEntry.totalAmount.toFixed(2)),
          DetailType: 'AccountBasedExpenseLineDetail',
          Description: `${receiptEntry.categoryName} - ${receiptEntry.vendorName} (${receiptEntry.submitterName})`,
          AccountBasedExpenseLineDetail: {
            AccountRef: expenseAccount
          }
        }]
      };
      if (vendorRef && vendorRef.value) {
        simplePayload.EntityRef = {
          value: String(vendorRef.value),
          name: vendorRef.name,
          type: 'Vendor'
        };
      }
      purchaseRes = await qboApiRequest(activeCfg, '/purchase', 'POST', simplePayload);
    }

    if (purchaseRes?.Purchase?.Id) {
      const purchaseId = purchaseRes.Purchase.Id;
      let attachedCount = 0;

      let buffersToAttach = Array.isArray(receiptEntry.mediaBuffers)
        ? receiptEntry.mediaBuffers.filter(m => m?.buffer)
        : [];

      if (buffersToAttach.length === 0 && receiptEntry.signedReceiptUrl) {
        const refetched = await fetchBinaryBufferFromUrl(receiptEntry.signedReceiptUrl);
        if (refetched?.buffer) {
          buffersToAttach = [refetched];
        }
      }

      for (let idx = 0; idx < buffersToAttach.length; idx++) {
        const m = buffersToAttach[idx];
        if (m?.buffer) {
          const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
          const safeVendorSlug = receiptEntry.vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 20) || 'Receipt';
          const attached = await attachFileToQboEntity(
            activeCfg,
            'Purchase',
            purchaseId,
            m.buffer,
            `Receipt_${safeVendorSlug}_${receiptEntry.expenseRef}_${idx + 1}.${ext}`,
            m.mimeType || 'image/jpeg',
            receiptEntry.signedReceiptUrl || null
          );
          if (attached) attachedCount++;
        }
      }

      recordSettledBookkeepingEvent({
        kind: 'COMPANY_CARD_RECEIPT',
        expenseRef: receiptEntry.expenseRef,
        submitterName: receiptEntry.submitterName,
        vendorName: receiptEntry.vendorName,
        totalAmount: receiptEntry.totalAmount,
        taxAmount: receiptEntry.extractedTax,
        currencyCode: 'CAD',
        accountName: expenseAccount.name,
        txnDate: effectiveTxnDate,
        qboTxnId: purchaseId
      });

      recordFinanceMetric('admin_hours_eliminated', 1);
      recordFinanceMetric('receipts_triaged', 1);

      return {
        ok: true,
        purchaseId,
        accountName: expenseAccount.name,
        attachedCount,
        statusText: attachedCount > 0 ? 'Posted to QBO Expense + Photo Attached' : 'Posted to QBO Expense'
      };
    }

    const faultDetail = getLastQboFaultSummary() || 'QBO Rejected Purchase Payload';
    recordFinanceMetric('qbo_sync_skips', 1, `Purchase #${receiptEntry.expenseRef}: ${faultDetail}`);
    return { ok: false, statusText: `⚠️ QBO Sync Skipped (${faultDetail})` };
  } catch (err) {
    console.warn('[Company Card Receipt QBO Error]:', err.message);
    recordFinanceMetric('qbo_sync_skips', 1, `Purchase #${receiptEntry?.expenseRef || 'N/A'}: ${err.message}`);
    return { ok: false, statusText: `⚠️ QBO Error: ${err.message}` };
  }
}
// === END OF FINANCE.JS CHUNK 3A OF 5 ===
// === START OF FINANCE.JS CHUNK 3B OF 5 ===
async function handleReceiptUpload(
  config,
  batch,
  dispatchTarget,
  sendWhatsAppMessage,
  callerIdentity = null,
  airtableWriteWithAutoDrop = null,
  sendWhatsAppButtons = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;

  pruneExpiredPendingReceipts();
  const submitterName = sanitizeUtf8MojibakeText(callerIdentity?.name || 'Field Tech');
  const workerRecord = callerIdentity?.workerRecord || batch.worker || null;
  const callerPhone = callerIdentity?.phone || batch.speakerPhone || dispatchTarget || '';
  const boundSite = batch.site || null;
  const workerLang = resolveWorkerPreferredLanguage(activeCfg, workerRecord, callerPhone);

  const sendWorkerMsg = (target, text) => {
    if (typeof sendWhatsAppMessage === 'function') {
      return sendWhatsAppMessage.length >= 3
        ? sendWhatsAppMessage(activeCfg, target, text)
        : sendWhatsAppMessage(target, text);
    }
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') {
      return activeCfg.sendWhatsAppMessage(target, text);
    }
    return Promise.resolve(false);
  };

  // Check exact binary SHA-256 duplicate before calling Gemini Vision
  const firstBuf = batch.items[0]?.buffer || null;
  const binarySha = Buffer.isBuffer(firstBuf)
    ? crypto.createHash('sha256').update(firstBuf).digest('hex')
    : null;

  if (binarySha && recentFinanceReceiptHashes.has(`sha:${binarySha}`)) {
    const dup = recentFinanceReceiptHashes.get(`sha:${binarySha}`);
    let dupMsg = `🧾 *Duplicate Receipt Skipped (#${dup.expenseRef}):* This exact *${dup.vendorName}* receipt ($${Number(dup.totalAmountCad).toFixed(2)} CAD) is already staged for Payroll review.`;
    if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
      dupMsg = await activeCfg.translateTextToTargetLanguage(dupMsg, workerLang).catch(() => dupMsg);
    }
    await sendWorkerMsg(dispatchTarget, sanitizeUtf8MojibakeText(dupMsg));
    return;
  }

  let analyzingNotice = "⏳ Analyzing receipt & staging for Payroll review...";
  if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
    analyzingNotice = await activeCfg.translateTextToTargetLanguage(analyzingNotice, workerLang).catch(() => analyzingNotice);
  }
  await sendWorkerMsg(dispatchTarget, sanitizeUtf8MojibakeText(analyzingNotice));

  const combinedCaption = batch.items.map(i => String(i.caption || '').trim()).filter(Boolean).join(' ');

  const prompt = `You are the Titan OS Financial Copilot for Bounce Padel.
Extract from this receipt/invoice/hotel folio:
- vendor: merchant/hotel/store name (if this is a subcontractor's own labor invoice billed TO Bounce Padel Courts, set vendor to "Subcontractor Labor Invoice", NOT "Bounce Padel Court" as the merchant!)
- is_subcontractor_labor_invoice: true ONLY if this document is a contractor/installer billing Bounce Padel Courts for court installation, turf, or labor services rather than a retail/hotel/hardware store expense receipt
- merchant_city: city/municipality printed on receipt header if visible, else ""
- total_amount: gross total paid (including all taxes/HST); 0 if $0.00 return/exchange slip or completely faded/illegible thermal total
- is_return_or_zero_slip: true ONLY if explicitly a $0.00 return slip, refund, or void copy (false if thermal ink is faded/illegible)
- tax_amount: printed tax/HST/GST/QST amount (0 if none or exempt)
- currency: "USD" ONLY if US$, USD, or a US state/ZIP address is printed; otherwise "CAD"
- category: best fit from ["Tools & Equipment", "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office"] (choose "Tools & Equipment" for power tools >= $150 like rotary hammer drills, grinders, laser levels, suction lifters)
- date: transaction date (YYYY-MM-DD)
- items_summary: concise 4-10 word summary of purchased items, court/turf scope, or room # / folio #
- payment_hint: visible tender line (e.g., "Visa *9840", "Mastercard *4556", "Home Depot Pro Account", "Debit", "Cash", or "Unknown")
- card_last4: 4 digits ONLY if printed on a payment card tender line explicitly anchored next to VISA, MASTERCARD, MC, AMEX, DEBIT, INTERAC, CARD, ACCT, AUTH, CHIP, or ****/XXXX. NEVER put store #, phone #, postal code, or invoice/folio # into card_last4 (use "" if not present)!
${combinedCaption ? `\nWorker Caption Context: "${combinedCaption}"` : ''}
Return strictly JSON.`;

  const parts = [{ text: prompt }];
  const mediaBuffers = [];

  for (let i = 0; i < batch.items.length; i++) {
    const item = batch.items[i];
    if (item.uri) {
      parts.push({
        file_data: { mime_type: item.mimeType || 'image/jpeg', file_uri: item.uri }
      });
    } else if (item.buffer) {
      parts.push({
        inline_data: { mime_type: item.mimeType || 'image/jpeg', data: item.buffer.toString('base64') }
      });
    }
    if (item.buffer) {
      mediaBuffers.push({ buffer: item.buffer, mimeType: item.mimeType || 'image/jpeg' });
    }
  }

  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'object',
        properties: {
          vendor: { type: 'string' },
          is_subcontractor_labor_invoice: { type: 'boolean' },
          merchant_city: { type: 'string' },
          total_amount: { type: 'number' },
          is_return_or_zero_slip: { type: 'boolean' },
          tax_amount: { type: 'number' },
          currency: { type: 'string' },
          category: { type: 'string' },
          date: { type: 'string' },
          items_summary: { type: 'string' },
          payment_hint: { type: 'string' },
          card_last4: { type: 'string' }
        },
        required: ['vendor', 'total_amount', 'category']
      }
    }
  };

  try {
    const data = await callFinanceGeminiJson(activeCfg, payload, true);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const extracted = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    const rawVendor = sanitizeUtf8MojibakeText(String(extracted.vendor || 'Merchant').trim());
    const isSubLaborInvoice = Boolean(
      extracted.is_subcontractor_labor_invoice === true ||
      /^(?:bounce\s+padel(?:\s+courts?)?(?:\s+ltd\.?)?|bpc|subcontractor\s+labor\s+invoice)$/i.test(rawVendor)
    );
    const vendorName = isSubLaborInvoice ? 'Subcontractor Labor Invoice' : rawVendor;
    const merchantCity = sanitizeUtf8MojibakeText(String(extracted.merchant_city || '').trim());
    const rawTotal = Number(Math.max(0, parseFloat(extracted.total_amount) || 0).toFixed(2));
    const isExplicitReturnSlip = Boolean(extracted.is_return_or_zero_slip === true);
    const isFadedZeroOcr = !isExplicitReturnSlip && rawTotal <= 0.01;
    const extractedTaxRaw = Number(Math.max(0, parseFloat(extracted.tax_amount) || 0).toFixed(2));
    const currencyCode = String(extracted.currency || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';
    const fxRate = currencyCode === 'USD' ? resolveUsdToCadRate(activeCfg) : 1;
    const totalAmountCad = Number((rawTotal * fxRate).toFixed(2));
    const extractedTaxCad = currencyCode === 'CAD' ? extractedTaxRaw : 0;

    if (isFadedZeroOcr) {
      recordFinanceMetric('thermal_fade_zero_ocr', 1, `${submitterName} @ ${vendorName}`);
    }

    // Cross-city receipt travel drift check (clears stale court bindings when crew travels to a new city)
    if (!isSubLaborInvoice && (vendorName || merchantCity) && typeof activeCfg?.evaluateCrossCityReceiptBindingDrift === 'function') {
      await activeCfg.evaluateCrossCityReceiptBindingDrift({
        config: activeCfg,
        speakerPhone: callerPhone,
        dispatchTarget,
        merchantText: vendorName,
        cityOrAddressHint: merchantCity,
        worker: workerRecord,
        callerIdentity
      }).catch(() => {});
    }

    let categoryName = isSubLaborInvoice
      ? 'Subcontractor Installation Labour'
      : String(extracted.category || 'Hardware & Supplies').trim();
    const itemsSummary = sanitizeUtf8MojibakeText(String(extracted.items_summary || combinedCaption || categoryName).trim());
    if (
      !isSubLaborInvoice &&
      totalAmountCad >= 150 &&
      /\b(?:rotary\s*hammer|hammer\s*drill|sds|angle\s*grinder|laser\s*level|suction\s*cup|power\s*tool|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(`${itemsSummary} ${combinedCaption}`)
    ) {
      categoryName = 'Tools & Equipment';
    }

    const paymentHint = String(extracted.payment_hint || '').trim();
    const cardLast4 = extractAnchoredCardLast4(paymentHint, extracted.card_last4 || '');
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(extracted.date || ''))
      ? extracted.date
      : getTorontoFinanceDateIso();

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    // Quietly archive $0.00 return/exchange slips or unreadable $0.00 faded slips without cluttering `/pending`
    if (isExplicitReturnSlip || isFadedZeroOcr) {
      let slipUrl = null;
      if (mediaBuffers[0]?.buffer) {
        const ext = String(mediaBuffers[0].mimeType || '').includes('png') ? 'png' : 'jpg';
        slipUrl = await archiveBinaryToSupabaseVault(
          activeCfg,
          mediaBuffers[0].buffer,
          `return_slip_${vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 18)}.${ext}`,
          mediaBuffers[0].mimeType,
          'receipts'
        );
      }
      if (typeof writer === 'function') {
        const daZero = {
          'Date': txnDate,
          'Assignment Type': 'Service',
          'Task Category': 'Expense Receipt',
          'Status': 'Complete',
          'Priority': 'Normal',
          'Notes': `[ARCHIVED RETURN SLIP / $0.00] ${submitterName} at ${vendorName} — ${itemsSummary}${cardLast4 ? ` | Card *${cardLast4}` : ''}${slipUrl ? `\nVault: ${slipUrl}` : ''}`
        };
        if (workerRecord?.id) daZero['Worker'] = [workerRecord.id];
        if (boundSite?.id) daZero['Sites'] = [boundSite.id];
        await writer('Daily Assignments', daZero).catch(() => {});
      }
      let zeroAck = isFadedZeroOcr
        ? `🧾 *Receipt Photo Archived ($0.00 / Faded Ink):* I couldn't read a clear dollar total on your *${vendorName}* slip, so I archived the photo. If you need reimbursement, reply with the exact dollar total (e.g., *"${vendorName} receipt was $48.50"*).`
        : `🧾 *Return / $0.00 Slip Archived:* Logged your *${vendorName}* slip to the audit vault (\`$0.00\` payout impact).`;
      if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        zeroAck = await activeCfg.translateTextToTargetLanguage(zeroAck, workerLang).catch(() => zeroAck);
      }
      await sendWorkerMsg(dispatchTarget, sanitizeUtf8MojibakeText(zeroAck));
      return;
    }

    // Semantic 24h Duplicate Receipt Fingerprint Check (same worker + vendor + gross CAD + date)
    const normWorkerPhone = normalizeE164Digits(workerRecord?.fields?.['WhatsApp Number'] || callerPhone);
    const semanticFpKey = `sem:${normWorkerPhone || submitterName.toLowerCase()}|${vendorName.toLowerCase().replace(/[^a-z0-9]/g, '')}|${totalAmountCad.toFixed(2)}|${txnDate}`;
    const existingDup = recentFinanceReceiptHashes.get(semanticFpKey) ||
      Array.from(pendingReceiptsById.values()).find(r =>
        r &&
        !r.settledInBillId &&
        (Date.now() - (r.createdAtMs || 0) <= RECEIPT_DEDUP_WINDOW_MS) &&
        (r.workerPhone === normWorkerPhone || String(r.submitterName || '').toLowerCase() === submitterName.toLowerCase()) &&
        String(r.vendorName || '').toLowerCase().replace(/[^a-z0-9]/g, '') === vendorName.toLowerCase().replace(/[^a-z0-9]/g, '') &&
        Math.abs(Number(r.totalAmount || 0) - totalAmountCad) < 0.01 &&
        r.txnDate === txnDate
      );

    if (existingDup) {
      let dupSemAck = `🧾 *Already Staged (#${existingDup.expenseRef}):* Your *${vendorName}* receipt (*$${totalAmountCad.toFixed(2)} CAD* on ${txnDate}) is already in the Payroll review queue — skipped duplicate.`;
      if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        dupSemAck = await activeCfg.translateTextToTargetLanguage(dupSemAck, workerLang).catch(() => dupSemAck);
      }
      await sendWorkerMsg(dispatchTarget, sanitizeUtf8MojibakeText(dupSemAck));
      return;
    }

    let expenseRef = `R${Math.floor(1000 + Math.random() * 9000)}`;
    let dailyAssignmentRecordId = null;

    if (typeof writer === 'function') {
      const r2Payload = {
        'Workflow Mode': 'EXPENSE',
        'Action Items': `Pending Payroll Triage: $${totalAmountCad.toFixed(2)} CAD${currencyCode === 'USD' ? ` ($${rawTotal.toFixed(2)} USD)` : ''} at ${vendorName} (${submitterName}).`,
        'Last Note': `[RECEIPT STAGED] $${totalAmountCad.toFixed(2)} CAD at ${vendorName} (${itemsSummary}) submitted by ${submitterName}.`
      };
      if (workerRecord?.id) r2Payload['Worker'] = [workerRecord.id];
      if (boundSite?.id) r2Payload['Sites'] = [boundSite.id];
      const reportRec = await writer('Reports 2', r2Payload).catch(() => null);
      const rId = reportRec?.record?.id || reportRec?.id || null;
      if (rId) expenseRef = rId.slice(-4).toUpperCase();
    }

    let signedReceiptUrl = null;
    if (mediaBuffers[0]?.buffer) {
      const ext = String(mediaBuffers[0].mimeType || '').includes('png') ? 'png' : 'jpg';
      signedReceiptUrl = await archiveBinaryToSupabaseVault(
        activeCfg,
        mediaBuffers[0].buffer,
        `receipt_${vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 18)}_${expenseRef}.${ext}`,
        mediaBuffers[0].mimeType,
        'receipts'
      );
    }

    if (typeof writer === 'function') {
      const tenderStamp = cardLast4
        ? ` | Tender: Card *${cardLast4}${paymentHint ? ` (${paymentHint})` : ''}`
        : (paymentHint && paymentHint !== 'Unknown' ? ` | Tender: ${paymentHint}` : '');
      const usdStamp = currencyCode === 'USD' ? ` | Orig: $${rawTotal.toFixed(2)} USD | CAD Equiv: $${totalAmountCad.toFixed(2)}` : '';

      const daPayload = {
        'Date': txnDate,
        'Assignment Type': 'Service',
        'Task Category': 'Expense Receipt',
        'Status': 'Open',
        'Priority': 'Medium',
        'Notes': `[RECEIPT PENDING PAYROLL #${expenseRef}] ${submitterName}: $${totalAmountCad.toFixed(2)} CAD (Inc. $${extractedTaxCad.toFixed(2)} tax) at ${vendorName} — ${itemsSummary}${tenderStamp}${usdStamp}${signedReceiptUrl ? `\nVault: ${signedReceiptUrl}` : ''}`
      };
      if (workerRecord?.id) daPayload['Worker'] = [workerRecord.id];
      if (boundSite?.id) daPayload['Sites'] = [boundSite.id];

      const daRes = await writer('Daily Assignments', daPayload).catch(() => null);
      dailyAssignmentRecordId = daRes?.record?.id || daRes?.id || null;
    }

    const receiptId = `${expenseRef}_${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const workerKeys = getWorkerReceiptLookupKeys(workerRecord, submitterName, normWorkerPhone);

    const receiptEntry = {
      receiptId,
      expenseRef,
      submitterName,
      workerName: submitterName,
      workerRecord: workerRecord || null,
      workerId: workerRecord?.id || null,
      workerPhone: normWorkerPhone,
      workerKeys,
      siteId: boundSite?.id || null,
      vendorName,
      merchant: vendorName,
      isSubcontractorLaborInvoice: isSubLaborInvoice,
      originalAmount: rawTotal,
      grossTotal: totalAmountCad,
      totalAmount: totalAmountCad,
      extractedTax: extractedTaxCad,
      currencyCode,
      categoryName,
      itemsSummary,
      summary: itemsSummary,
      paymentHint: paymentHint && paymentHint !== 'Unknown' ? paymentHint : '',
      cardLast4,
      txnDate,
      signedReceiptUrl,
      dailyAssignmentRecordId,
      mediaBuffers,
      status: 'PENDING_PAYROLL',
      settledInBillId: null,
      createdAtMs: Date.now()
    };

    pendingReceiptsById.set(receiptId, receiptEntry);
    const hashMeta = { expenseRef, vendorName, totalAmountCad, submitterName, createdAtMs: Date.now() };
    recentFinanceReceiptHashes.set(semanticFpKey, hashMeta);
    if (binarySha) recentFinanceReceiptHashes.set(`sha:${binarySha}`, hashMeta);

    if (typeof activeCfg?.rememberRecentMediaContext === 'function' && normWorkerPhone) {
      activeCfg.rememberRecentMediaContext(normWorkerPhone, {
        kind: 'receipt',
        refId: expenseRef,
        assignmentId: dailyAssignmentRecordId,
        amount: totalAmountCad,
        merchant: vendorName
      });
    }

    const taxLine = extractedTaxCad > 0 ? ` _(incl. $${extractedTaxCad.toFixed(2)} tax)_` : '';
    const usdNoteWorker = currencyCode === 'USD' ? ` _($${rawTotal.toFixed(2)} USD)_` : '';
    let workerAck = isSubLaborInvoice
      ? `📄 *Subcontractor Invoice Captured (#${expenseRef})*\n` +
        `• *Total:* $${totalAmountCad.toFixed(2)} CAD${usdNoteWorker}${taxLine}\n` +
        `• *Scope:* ${itemsSummary}\n` +
        `_Staged for Payroll Supplier Bill approval._`
      : `🧾 *Receipt Captured (#${expenseRef})*\n` +
        `• *Merchant:* ${vendorName}\n` +
        `• *Total:* $${totalAmountCad.toFixed(2)} CAD${usdNoteWorker}${taxLine}\n` +
        `_Staged for Payroll review._`;

    if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
      workerAck = await activeCfg.translateTextToTargetLanguage(workerAck, workerLang).catch(() => workerAck);
    }
    await sendWorkerMsg(dispatchTarget, sanitizeUtf8MojibakeText(workerAck));

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg);
    const buttonsFn = sendWhatsAppButtons || activeCfg?.sendWhatsAppButtons;

    const verifiedCards = getVerifiedCompanyCardsList(activeCfg);
    const fuzzyTarget = cardLast4 ? (activeCfg?.companyCards?.thermalFuzzyHints?.[cardLast4] || null) : null;
    const activeFloat = typeof activeCfg?.getActiveTravelFloatForWorker === 'function'
      ? activeCfg.getActiveTravelFloatForWorker(workerRecord, normWorkerPhone)
      : null;

    let tenderBadge = '';
    if (isSubLaborInvoice) {
      tenderBadge = `\n👷 *SUBCONTRACTOR LABOR INVOICE DETECTED:* Tapping *⚡ Reimburse Now* automatically posts this as a *Subcontractor Installation Labour* QBO Supplier Bill (attaching ${submitterName}'s uploaded invoice + 1-page PDF tax voucher).`;
    } else if (cardLast4 && verifiedCards.includes(cardLast4)) {
      tenderBadge = `\n💳 *VERIFIED BPC COMPANY CARD (*${cardLast4})* — _Tap Company Card → QBO_`;
    } else if (cardLast4 && fuzzyTarget) {
      tenderBadge = `\n🔍 *Thermal OCR Hint:* Read *${cardLast4} _(possible faded BPC Visa *${fuzzyTarget} — verify before tapping)_`;
    } else if (/commercial|pro\s*xtra|house|account|company/i.test(paymentHint)) {
      tenderBadge = `\n⚠️ *Tender Flag:* Looks like Company / Store Account (${paymentHint})`;
    } else if (cardLast4) {
      tenderBadge = `\n💳 *Personal / Unregistered Card (*${cardLast4})*`;
    } else if (paymentHint && paymentHint !== 'Unknown') {
      tenderBadge = `\n💳 *Tender Seen:* ${paymentHint}`;
    }

    const floatLine = activeFloat
      ? `\n💰 *Active Travel Float:* *$${Number(activeFloat.remainingCad).toFixed(2)} CAD* remaining _(of $${Number(activeFloat.initialCad).toFixed(2)})_`
      : '';
    const usdCardLine = currencyCode === 'USD'
      ? `\n🇺🇸 *USD Receipt:* $${rawTotal.toFixed(2)} USD → *$${totalAmountCad.toFixed(2)} CAD* (@ ${fxRate})`
      : '';

    const payrollCard = sanitizeUtf8MojibakeText(
      `🧾 *TITAN OS | PAYROLL RECEIPT TRIAGE (#${expenseRef})*\n` +
      `──────────────────────────────\n` +
      `👤 *Worker:* *${submitterName}*\n` +
      `🏪 *Merchant:* ${vendorName} (${txnDate}) _(${categoryName})_\n` +
      `💰 *Gross Total:* *$${totalAmountCad.toFixed(2)} CAD*` +
      `${extractedTaxCad > 0 ? ` (incl. $${extractedTaxCad.toFixed(2)} HST)` : ''}${usdCardLine}${tenderBadge}${floatLine}\n` +
      `──────────────────────────────\n` +
      `• *Reimburse (Friday):* Bundles 100% gross onto ${submitterName}'s Friday payout.\n` +
      `• *⚡ Reimburse Now:* Posts immediate QBO Bill + PDF Voucher for instant e-Transfer.\n` +
      `• *Company Card → QBO:* Posts to QBO Expenses ($0.00 worker payout / deducts float).`
    );

    const threeButtons = [
      { id: `RCPT_REIMB_${expenseRef}`, title: 'Reimburse (Friday)' },
      { id: `REIMB_NOW_${expenseRef}`, title: '⚡ Reimburse Now' },
      { id: `RCPT_CORP_${expenseRef}`, title: 'Company Card → QBO' }
    ];

    for (const approverPhone of payrollApprovers) {
      if (sendWhatsAppButtons && sendWhatsAppButtons !== activeCfg?.sendWhatsAppButtons) {
        await (sendWhatsAppButtons.length >= 4
          ? sendWhatsAppButtons(activeCfg, approverPhone, payrollCard, threeButtons)
          : sendWhatsAppButtons(approverPhone, payrollCard, threeButtons));
      } else if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, approverPhone, {
          text: payrollCard,
          buttons: threeButtons,
          alertTitle: `Receipt #${expenseRef} — ${submitterName}`,
          alertDetails: `${vendorName} ($${totalAmountCad.toFixed(2)} CAD) — reply "Pending" to review.`,
          requestedBy: submitterName
        });
      } else if (typeof buttonsFn === 'function') {
        await (buttonsFn.length >= 4
          ? buttonsFn(activeCfg, approverPhone, payrollCard, threeButtons)
          : buttonsFn(approverPhone, payrollCard, threeButtons));
      } else {
        await sendWorkerMsg(
          approverPhone,
          `${payrollCard}\n\nReply \`RCPT_REIMB_${expenseRef}\`, \`REIMB_NOW_${expenseRef}\`, or \`RCPT_CORP_${expenseRef}\`.`
        );
      }
    }
  } catch (e) {
    console.error('[Receipt Engine Error]:', e);
    await sendWorkerMsg(dispatchTarget, `⚠️ Failed to extract receipt data: ${e.message}`);
  }
}

/**
 * Native 3rd-Button `⚡ Reimburse Now` & Zero-Resend Subcontractor Labor Reclassifier
 * (`handleImmediateReceiptReimbursement` — V6.5.7 Hardened):
 * - Polymorphic argument normalizer handles BOTH 5-arg `(config, buttonId, dispatchTarget, dM, writer)`
 *   AND 6-arg `(config, buttonId, approverIdentity, dispatchTarget, dM, writer)` call sites.
 * - Zero-Resend Subcontractor Labor Reclassification (`#ZCXB` fix):
 *   Whenever `entry.vendorName` is `"Bounce Padel Court(s)"` / `"Subcontractor Labor Invoice"` OR
 *   Payroll sends `REIMB_NOW_<REF>_LABOR`, `REIMB_NOW_<REF>_PAID`, `REIMB_NOW_<REF>_PLUS_HST`, or `REIMB_NOW_<REF>_VOID`:
 *   1. `..._VOID`: Marks Airtable `Daily Assignments` `Complete` (`$0.00` QBO impact, zero messages sent to worker).
 *   2. Subcontractor Labor Mode: Reclassifies the staged upload into a **Subcontractor Installation Labour**
 *      QBO Supplier Bill (`LABOR-MMDD-<REF>`), re-fetches the worker's already-uploaded invoice photo from
 *      Supabase Vault (`entry.signedReceiptUrl`) without asking them to resend, applies live Airtable HST
 *      rules, attaches both the uploaded invoice photo and 1-page CRA PDF Payment Voucher to QBO, honors
 *      `..._PAID` (`INTERAC_ALREADY_SENT`), and stages `QBO_RETRY_SYNC_<KEY>` if QBO skips!
 */
async function handleImmediateReceiptReimbursement(
  config,
  arg2,
  arg3 = null,
  arg4 = '',
  arg5 = null,
  arg6 = null
) {
  const {
    activeCfg,
    rawRef,
    approverIdentity,
    dispatchTarget: approverDispatchTarget,
    sendMsg,
    sendBtns,
    writer
  } = normalizeReceiptActionArgs(config, arg2, arg3, arg4, arg5, arg6);

  try {
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, approverDispatchTarget);
    if (!authorized) {
      await sendMsg(approverDispatchTarget, `🔒 *Payroll Access Restricted*\nImmediate receipt reimbursement requires the *Payroll* role pill.`);
      return true;
    }

    const remainder = String(rawRef || '')
      .replace(/^(?:PENDING_)?(?:REIMB_NOW_|RCPT_NOW_|RCPT_LABOR_|\/?(?:reclassify-labor|receipt-to-labor|convert-receipt|void-receipt)\s+|#)/i, '')
      .replace(/^#/, '')
      .trim();

    const isVoidCommand = /^\/?void-receipt\b/i.test(String(rawRef || '').trim()) ||
      /(?:[_\s]+)(?:VOID|DISMISS|CANCEL|SKIP)$/i.test(remainder);
    const forcePlusHst = /(?:[_\s]+)(?:PLUS[_\s-]?HST|ADD[_\s-]?HST)$/i.test(remainder);
    const forcePaidLock = /(?:[_\s]+)(?:PAID|ALREADY[_\s-]?PAID|SENT)$/i.test(remainder);
    const forceLaborMode = /^RCPT_LABOR_/i.test(String(rawRef || '').trim()) ||
      /^\/?(?:reclassify-labor|receipt-to-labor|convert-receipt)\b/i.test(String(rawRef || '').trim()) ||
      /(?:[_\s]+)(?:LABOR|LABOUR|INVOICE|COURT|TURF|PAID|ALREADY[_\s-]?PAID|PLUS[_\s-]?HST|ADD[_\s-]?HST|GROSS)$/i.test(remainder);

    const cleanRef = remainder
      .replace(/(?:[_\s]+)(?:LABOR|LABOUR|INVOICE|COURT|TURF|PAID|ALREADY[_\s-]?PAID|SENT|PLUS[_\s-]?HST|ADD[_\s-]?HST|GROSS|VOID|DISMISS|CANCEL|SKIP)+$/ig, '')
      .replace(/^#/, '')
      .trim();

    if (!cleanRef) {
      await sendMsg(approverDispatchTarget, `⚠️ Missing receipt reference. Example: \`REIMB_NOW_ZCXB\`, \`REIMB_NOW_ZCXB_PAID\`, or \`REIMB_NOW_ZCXB_VOID\`.`);
      return true;
    }

    let entry = findPendingReceiptByAnyRef(cleanRef);
    if (!entry) {
      const freshOpen = await fetchOpenFinanceAssignmentsFromAirtable(activeCfg, true);
      await hydratePendingReceiptsFromAirtable(activeCfg, freshOpen, { useWarmWorkerCache: true });
      entry = findPendingReceiptByAnyRef(cleanRef);
    }

    if (!entry) {
      const rescued = await rescueSingleReceiptFromAirtableByRef(activeCfg, cleanRef);
      if (rescued.entry) {
        entry = rescued.entry;
      } else if (rescued.alreadyClosedRow) {
        await sendMsg(
          approverDispatchTarget,
          `ℹ️ *Receipt #${cleanRef.toUpperCase()} Already Closed*\nThis row is already marked *${rescued.alreadyClosedRow.fields?.['Status'] || 'Complete'}* in Airtable \`Daily Assignments\` (no duplicate QBO Bill was created).`
        );
        return true;
      }
    }

    if (!entry) {
      await sendMsg(
        approverDispatchTarget,
        `⚠️ *Receipt #${cleanRef.toUpperCase()} Not Found in Open Queue*\nNo open reimburseable item matched \`#${cleanRef.toUpperCase()}\`. Run \`/pending\` to refresh active items.`
      );
      return true;
    }

    if (isVoidCommand) {
      pendingReceiptsById.delete(entry.receiptId);
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        await writer('Daily Assignments', {
          'Status': 'Complete',
          'End Time': new Date().toISOString(),
          'Notes': (
            `[ARCHIVED RETURN SLIP / VOIDED BY PAYROLL #${entry.expenseRef}] Cleared without QBO write by ${approverIdentity?.name || 'Payroll'} | ` +
            `Worker: ${entry.submitterName} | Original Merchant: ${entry.vendorName} ($${Number(entry.totalAmount || 0).toFixed(2)} CAD)` +
            (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '')
          )
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }
      await sendMsg(
        approverDispatchTarget,
        `🗑️ *Cleared #${entry.expenseRef} From Pending Queue ($0.00 QBO Impact)*\n` +
        `• *Worker:* ${entry.submitterName} (${entry.vendorName} — $${Number(entry.totalAmount || 0).toFixed(2)} CAD)\n` +
        `• *Action:* Marked *Complete* in Airtable \`Daily Assignments\`, excluded from Friday payroll bundling, and sent zero messages to ${entry.submitterName}.`
      );
      return true;
    }

    if (entry.status === 'SETTLED' || entry.settledInBillId) {
      await sendMsg(approverDispatchTarget, `ℹ️ Receipt *#${entry.expenseRef}* was already processed on Voucher #${entry.settledInBillId || 'Issued'}.`);
      return true;
    }

    const grossCad = Number(Number(entry.totalAmount || entry.grossTotal || 0).toFixed(2));
    if (!Number.isFinite(grossCad) || grossCad <= 0) {
      await sendMsg(
        approverDispatchTarget,
        `⚠️ *Receipt #${entry.expenseRef} Has a $0.00 OCR Total*\n` +
        `• *Submitted By:* ${entry.submitterName} (${entry.vendorName})\n` +
        `• Tap *Company Card → QBO* on \`#${entry.expenseRef}\` (or send \`REIMB_NOW_${entry.expenseRef}_VOID\`) to archive & clear this $0.00 slip from \`/pending\`.`
      );
      return true;
    }

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);
    const freshWorker = resolveFreshWorkerRecord(
      liveWorkers,
      entry.workerRecord,
      entry.workerId,
      entry.submitterName,
      entry.submitterName,
      entry.workerPhone
    );
    const wf = freshWorker?.fields || {};
    const workerName = sanitizeUtf8MojibakeText(String(wf['Full Name'] || entry.submitterName || 'Field Operative').trim());
    const vendorName = sanitizeUtf8MojibakeText(String(wf['QBO Vendor Name'] || workerName).trim());
    const normWorkerPhone = normalizeE164Digits(wf['WhatsApp Number'] || entry.workerPhone || '');
    const workerLang = resolveWorkerPreferredLanguage(activeCfg, freshWorker, normWorkerPhone);
    const workerHstNumber = normalizeHstNumber(wf['HST Number'] || null);

    const isLaborInvoiceReclass = isEntrySubcontractorLaborInvoice(entry, forceLaborMode);
    const issueDate = getTorontoFinanceDateIso();
    const mmdd = issueDate.slice(5).replace('-', '');
    const usdTag = entry.currencyCode === 'USD' && entry.originalAmount
      ? ` [Converted from $${Number(entry.originalAmount).toFixed(2)} USD]`
      : '';

    let targetDocNum = '';
    let billSubtotal = 0;
    let billHstAmount = 0;
    let billReimbAmount = 0;
    let billTotalCad = grossCad;
    let billHstNumberToUse = null;
    let reimbSummary = '';
    let reimbDescriptionFull = '';
    let billPrimaryDesc = '';
    let billMemo = '';
    let pdfSiteOrContext = '';
    let pdfRateBasis = '';

    if (isLaborInvoiceReclass) {
      targetDocNum = `LABOR-${mmdd}-${entry.expenseRef}`.slice(0, 21);
      const cleanScopeNote = (entry.itemsSummary && !/^out-of-pocket supplies$/i.test(entry.itemsSummary))
        ? entry.itemsSummary
        : 'Subcontractor Court / Turf Installation Services';

      if (workerHstNumber) {
        billHstNumberToUse = workerHstNumber;
        if (forcePlusHst) {
          billSubtotal = grossCad;
          billHstAmount = Number((grossCad * ONTARIO_HST_RATE).toFixed(2));
          billTotalCad = Number((billSubtotal + billHstAmount).toFixed(2));
          pdfRateBasis = `Subcontractor Labor ($${billSubtotal.toFixed(2)} + 13% HST)`;
        } else if (Number(entry.extractedTax || 0) > 0 && Number(entry.extractedTax) < grossCad) {
          billHstAmount = Number(Number(entry.extractedTax).toFixed(2));
          billSubtotal = Number((grossCad - billHstAmount).toFixed(2));
          billTotalCad = grossCad;
          pdfRateBasis = `Subcontractor Invoice Total ($${grossCad.toFixed(2)} Incl. HST)`;
        } else {
          billSubtotal = Number((grossCad / (1 + ONTARIO_HST_RATE)).toFixed(2));
          billHstAmount = Number((grossCad - billSubtotal).toFixed(2));
          billTotalCad = grossCad;
          pdfRateBasis = `Subcontractor Invoice Total ($${grossCad.toFixed(2)} Incl. 13% HST)`;
        }
      } else {
        billSubtotal = grossCad;
        billHstAmount = 0;
        billTotalCad = grossCad;
        billHstNumberToUse = null;
        pdfRateBasis = 'Subcontractor Labor Invoice (Small Supplier HST Exempt)';
      }

      billReimbAmount = 0;
      billPrimaryDesc = `Subcontractor Installation Labor (#${entry.expenseRef}) — ${cleanScopeNote}${usdTag}`;
      billMemo = `Titan OS Reclassified Subcontractor Labor Invoice (#${entry.expenseRef}) — ${workerName}`;
      pdfSiteOrContext = `Subcontractor Invoice #${entry.expenseRef}`;

      await sendMsg(
        approverDispatchTarget,
        `👷 Reclassifying *#${entry.expenseRef}* from Expense Receipt → *Subcontractor Installation Labour* QBO Supplier Bill & attaching *${workerName}*'s uploaded invoice (*$${billTotalCad.toFixed(2)} CAD*)...`
      );
    } else {
      targetDocNum = `RMB-${mmdd}-${entry.expenseRef}`.slice(0, 21);
      reimbSummary = `${entry.vendorName} ($${grossCad.toFixed(2)} CAD${usdTag} — ${String(entry.itemsSummary || '').slice(0, 85)})`;
      reimbDescriptionFull = `Immediate Out-of-Pocket Receipt #${entry.expenseRef} (${entry.categoryName || 'Supplies'}): ${reimbSummary}`;
      billPrimaryDesc = `Immediate Field Reimbursement #${entry.expenseRef} — ${entry.vendorName}`;
      billMemo = `Titan OS Immediate Reimbursement (#${entry.expenseRef}) — ${workerName} — Excluded from Friday batch`;
      billSubtotal = 0;
      billHstAmount = 0;
      billReimbAmount = grossCad;
      billTotalCad = grossCad;
      billHstNumberToUse = null;
      pdfSiteOrContext = `Immediate Receipt #${entry.expenseRef} (${entry.vendorName})`;
      pdfRateBasis = '100% Gross Receipt Pass-Through';

      await sendMsg(
        approverDispatchTarget,
        `⚡ Processing immediate 100% pass-through Supplier Bill & 1-page PDF Reimbursement Voucher for *${workerName}* (\`#${entry.expenseRef}\` — *$${grossCad.toFixed(2)} CAD*)...`
      );
    }

    const billRes = await createQboVendorBill(activeCfg, {
      vendorName,
      workerPhone: normWorkerPhone,
      amount: billTotalCad,
      subtotal: billSubtotal,
      reimbursement: billReimbAmount,
      reimbursementDescription: reimbDescriptionFull,
      reimbursementCategoryHint: isLaborInvoiceReclass
        ? 'Subcontractor Installation Labour'
        : (entry.categoryName || 'Hardware & Supplies'),
      hstNumber: billHstNumberToUse,
      hstAmount: billHstAmount,
      description: billPrimaryDesc,
      memo: billMemo,
      txnDate: issueDate,
      docNumber: targetDocNum,
      interacAlreadySent: forcePaidLock
    });

    const hasConfirmedQboSync = Boolean(billRes?.ok && isConfirmedQboNumericBillId(billRes.billId));
    const qboBillId = hasConfirmedQboSync ? String(billRes.billId).trim() : '';
    const qboDocNumber = (billRes?.ok && billRes.docNumber) ? String(billRes.docNumber) : targetDocNum;
    const effectiveVendorLabel = (billRes?.ok && billRes.vendorName) ? billRes.vendorName : vendorName;
    const qboSkipReason = !hasConfirmedQboSync
      ? (billRes?.error || getLastQboFaultSummary() || 'QuickBooks Bill creation skipped')
      : '';

    if (hasConfirmedQboSync) {
      recordFinanceMetric('payroll_vouchers_issued', 1);
      recordFinanceMetric('receipts_triaged', 1);
    } else {
      recordFinanceMetric('qbo_sync_skips', 1, `${qboDocNumber}: ${qboSkipReason.slice(0, 90)}`);
    }

    let receiptPhotoAttached = false;
    if (hasConfirmedQboSync) {
      let buffersToAttach = Array.isArray(entry.mediaBuffers) ? entry.mediaBuffers.filter(m => m?.buffer) : [];
      if (buffersToAttach.length === 0 && entry.signedReceiptUrl) {
        const refetched = await fetchBinaryBufferFromUrl(entry.signedReceiptUrl);
        if (refetched?.buffer) buffersToAttach = [refetched];
      }
      for (let idx = 0; idx < buffersToAttach.length; idx++) {
        const m = buffersToAttach[idx];
        const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
        const attachPrefix = isLaborInvoiceReclass ? 'SubcontractorInvoice' : 'ImmediateReceipt';
        const ok = await attachFileToQboEntity(
          activeCfg,
          'Bill',
          qboBillId,
          m.buffer,
          `${attachPrefix}_${entry.expenseRef}_${idx + 1}.${ext}`,
          m.mimeType || 'image/jpeg',
          entry.signedReceiptUrl || null
        );
        if (ok) receiptPhotoAttached = true;
      }
    }

    const pdfBuffer = buildSubcontractorVoucherPdfBuffer({
      docNumber: qboDocNumber,
      billId: hasConfirmedQboSync ? qboBillId : null,
      issueDate,
      vendorName: effectiveVendorLabel,
      workerName,
      workerPhone: normWorkerPhone,
      hstNumber: billHstNumberToUse,
      siteOrContext: pdfSiteOrContext,
      description: isLaborInvoiceReclass
        ? billPrimaryDesc
        : `100% Out-of-Pocket Expense Reimbursement — ${entry.vendorName}`,
      rateBasis: pdfRateBasis,
      subtotalCad: billSubtotal,
      hstAmountCad: billHstAmount,
      reimbursementCad: billReimbAmount,
      reimbursementSummary: reimbSummary,
      interacAlreadySent: forcePaidLock,
      isAmended: false,
      amountCad: billTotalCad
    });

    const safeVendorSlug = vendorName.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 22) || 'Contractor';
    const pdfFileName = isLaborInvoiceReclass
      ? `PaymentVoucher_${safeVendorSlug}_${qboDocNumber}.pdf`
      : `Reimbursement_${safeVendorSlug}_${qboDocNumber}.pdf`;
    const signedPdfUrl = await archivePdfToSupabaseVault(activeCfg, pdfBuffer, pdfFileName);
    const qboPdfAttached = hasConfirmedQboSync
      ? await attachFileToQboEntity(activeCfg, 'Bill', qboBillId, pdfBuffer, pdfFileName, 'application/pdf', signedPdfUrl)
      : false;

    let toolReg = null;
    if (!isLaborInvoiceReclass && typeof activeCfg?.upsertDurableToolPurchaseToEquipmentTable === 'function') {
      toolReg = await activeCfg.upsertDurableToolPurchaseToEquipmentTable(activeCfg, {
        assetSummary: entry.itemsSummary || entry.vendorName,
        merchantName: entry.vendorName,
        grossAmountCad: billTotalCad,
        purchaseDateIso: entry.txnDate || issueDate,
        receiptPhotoUrl: entry.signedReceiptUrl,
        workerRecord: freshWorker,
        workerName,
        siteRecord: null
      }).catch(() => null);
    }

    entry.status = 'SETTLED';
    entry.settledInBillId = qboBillId || qboDocNumber;
    pendingReceiptsById.delete(entry.receiptId);

    if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
      const qboAuditHeader = hasConfirmedQboSync
        ? `[REIMBURSED_IMMEDIATELY ON BILL #${qboDocNumber}]`
        : `[REIMBURSED_IMMEDIATELY — VOUCHER #${qboDocNumber}] [QBO_SYNC_SKIPPED_NEEDS_RETRY]`;

      await writer('Daily Assignments', {
        'Status': 'Complete',
        'Task Category': isLaborInvoiceReclass ? 'Payroll' : 'Expense Receipt',
        'End Time': new Date().toISOString(),
        'Notes': (
          `${qboAuditHeader} Approved by ${approverIdentity?.name || 'Payroll'} | ` +
          `Voucher #: ${qboDocNumber} | TxnDate: ${issueDate} | Worker: ${workerName} | Vendor: ${effectiveVendorLabel} | ` +
          `Merchant: ${entry.vendorName} | Subtotal: $${billSubtotal.toFixed(2)} | HST: $${billHstAmount.toFixed(2)}${billHstNumberToUse ? ` (${billHstNumberToUse})` : ''} | ` +
          `Receipts: $${billReimbAmount.toFixed(2)} | Total Approved: $${billTotalCad.toFixed(2)} CAD` +
          (forcePaidLock ? ` | [INTERAC_ALREADY_SENT]` : '') +
          (hasConfirmedQboSync ? ` | QBO Bill ID #${qboBillId}` : ` | QBO Sync Skipped (${qboSkipReason})`) +
          (toolReg?.registered ? ` | Registered to Equipment: ${toolReg.assetTitle}` : '') +
          (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '') +
          (signedPdfUrl ? `\nVoucher PDF: ${signedPdfUrl}` : '')
        )
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    let retryKey = null;
    if (hasConfirmedQboSync) {
      recordSettledBookkeepingEvent({
        kind: 'SUBCONTRACTOR_BILL',
        docNumber: qboDocNumber,
        qboBillId,
        workerName,
        vendorName: effectiveVendorLabel,
        subtotal: billSubtotal,
        hstAmount: billHstAmount,
        hstNumber: billHstNumberToUse,
        reimbursement: billReimbAmount,
        totalAmount: billTotalCad,
        txnDate: issueDate,
        context: isLaborInvoiceReclass ? `Subcontractor Labor Invoice #${entry.expenseRef}` : `Immediate Receipt #${entry.expenseRef}`
      });
    } else {
      retryKey = stageQboRetryVoucherOnConfig(activeCfg, {
        docNumber: qboDocNumber,
        vendorName,
        workerName,
        workerPhone: normWorkerPhone,
        workerLanguage: workerLang,
        workerId: freshWorker?.id || entry.workerId || null,
        subtotal: billSubtotal,
        reimbursement: billReimbAmount,
        reimbursementDescription: reimbDescriptionFull,
        reimbursementCategoryHint: isLaborInvoiceReclass
          ? 'Subcontractor Installation Labour'
          : (entry.categoryName || 'Hardware & Supplies'),
        hstNumber: billHstNumberToUse,
        hstAmount: billHstAmount,
        amount: billTotalCad,
        description: billPrimaryDesc,
        memo: billMemo,
        txnDate: issueDate,
        siteOrContext: pdfSiteOrContext,
        rateBasis: pdfRateBasis,
        interacAlreadySent: forcePaidLock,
        dailyAssignmentRecordId: entry.dailyAssignmentRecordId || null,
        signedReceiptUrl: entry.signedReceiptUrl || null,
        errorReason: qboSkipReason
      });
    }

    let workerPdfMode = 'skipped';
    if (normWorkerPhone) {
      const workerCaption = buildLocalizedVoucherCaption({
        workerLanguage: workerLang,
        vendorName: effectiveVendorLabel,
        docNumber: qboDocNumber,
        description: isLaborInvoiceReclass
          ? `Subcontractor Installation Labor (#${entry.expenseRef})`
          : `Immediate Reimbursement — ${entry.vendorName} (#${entry.expenseRef})`,
        amountCad: billTotalCad,
        hstNumber: billHstNumberToUse,
        hstAmountCad: billHstAmount,
        reimbursementCad: billReimbAmount,
        interacAlreadySent: forcePaidLock,
        isAmended: false
      });
      const waWorkerRes = await uploadAndSendWhatsAppPdfDocument(
        activeCfg,
        normWorkerPhone,
        pdfBuffer,
        pdfFileName,
        workerCaption,
        signedPdfUrl,
        sendMsg
      );
      workerPdfMode = waWorkerRes?.mode || (waWorkerRes?.ok ? 'delivered' : 'failed');
    }

    const crewPdfStatusLine = workerPdfMode === 'pdf_document'
      ? `📲 *Crew PDF:* Delivered directly on WhatsApp\n`
      : (workerPdfMode === 'cold_template_with_queued_pdf'
          ? `📲 *Crew PDF:* Sent Vault Link via Utility Template + Queued PDF Auto-Drop on reply\n`
          : `📲 *Crew PDF:* Copy attached below to forward\n`);

    const settlementFooterLine = forcePaidLock
      ? `🔒 *SETTLEMENT STATUS:* Interac e-Transfer Already Sent — *DO NOT RE-PAY*`
      : `🏦 *SEND INTERAC E-TRANSFER NOW:* *$${billTotalCad.toFixed(2)} CAD* to *${workerName}*${normWorkerPhone ? ` (+${normWorkerPhone})` : ''}.`;

    const breakdownBlock = isLaborInvoiceReclass
      ? (billHstAmount > 0
          ? `💵 *Labor Breakdown:* $${billSubtotal.toFixed(2)} Labor + $${billHstAmount.toFixed(2)} HST (${billHstNumberToUse}) = *$${billTotalCad.toFixed(2)} CAD*\n`
          : `💵 *Labor Total:* *$${billTotalCad.toFixed(2)} CAD* _(Subcontractor Labor — HST Exempt)_\n`)
      : `🏪 *Merchant:* ${entry.vendorName}${usdTag}\n` +
        `💰 *Immediate Payout:* *$${billTotalCad.toFixed(2)} CAD* _(100% incl. tax)_\n`;

    const approverSummary = hasConfirmedQboSync
      ? (
          `${isLaborInvoiceReclass ? `👷 *TITAN OS | SUBCONTRACTOR LABOR BILL POSTED (#${entry.expenseRef})*` : `⚡ *TITAN OS | IMMEDIATE REIMBURSEMENT POSTED (#${entry.expenseRef})*`}\n` +
          `──────────────────────────────\n` +
          `👤 *Operative:* *${workerName}* (_${effectiveVendorLabel}_)\n` +
          breakdownBlock +
          `📄 *QBO Bill / Voucher:* \`#${qboDocNumber}\` (QBO Bill ID #${qboBillId})\n` +
          `📎 *QBO Attachments:* ${receiptPhotoAttached ? (isLaborInvoiceReclass ? 'Uploaded Invoice Photo' : 'Receipt Photo') : 'Photo Link'} + ${qboPdfAttached ? '1-Page PDF Voucher' : 'Vault PDF'}\n` +
          crewPdfStatusLine +
          (toolReg?.registered ? `🧰 *Equipment Registry:* Auto-added *${toolReg.assetTitle}* to Airtable \`Equipment\`\n` : '') +
          `🔒 *Friday Dedup Lock:* Marked \`REIMBURSED_IMMEDIATELY\` (excluded from Friday payroll)\n` +
          `──────────────────────────────\n` +
          settlementFooterLine
        )
      : (
          `⚠️ *TITAN OS | QBO SYNC SKIPPED — VOUCHER ISSUED (#${entry.expenseRef})*\n` +
          `──────────────────────────────\n` +
          `👤 *Operative:* *${workerName}* (_${vendorName}_)\n` +
          breakdownBlock +
          `📄 *Voucher #:* \`#${qboDocNumber}\` • *QBO Bill ID:* \`N/A (QBO sync skipped)\`\n` +
          `⚠️ *QBO Reason:* ${qboSkipReason}\n` +
          crewPdfStatusLine +
          (toolReg?.registered ? `🧰 *Equipment Registry:* Auto-added *${toolReg.assetTitle}* to Airtable \`Equipment\`\n` : '') +
          `🔒 *Friday Dedup Lock:* Marked \`REIMBURSED_IMMEDIATELY\` (excluded from Friday payroll)\n` +
          `──────────────────────────────\n` +
          `${settlementFooterLine}\n` +
          `_Tap Retry QBO Sync below (or run \`/resync-qbo ${qboDocNumber}\`) to post this Supplier Bill into QuickBooks._`
        );

    const waApproverRes = await uploadAndSendWhatsAppPdfDocument(
      activeCfg,
      approverDispatchTarget,
      pdfBuffer,
      pdfFileName,
      approverSummary,
      signedPdfUrl,
      sendMsg,
      { bypassColdWindowCheck: true }
    );
    if (!waApproverRes?.ok) {
      await sendMsg(approverDispatchTarget, approverSummary + (signedPdfUrl ? `\n📥 *PDF:* ${signedPdfUrl}` : ''));
    }

    if (!hasConfirmedQboSync && retryKey) {
      await sendBtns(
        approverDispatchTarget,
        `🔄 *QuickBooks Sync Pending for \`#${qboDocNumber}\` ($${billTotalCad.toFixed(2)} CAD)*\nTap below to retry posting this Supplier Bill to QuickBooks Online:`,
        [{ id: `QBO_RETRY_SYNC_${retryKey}`, title: '🔄 Retry QBO Sync' }]
      ).catch(() => {});
    }

    return true;
  } catch (err) {
    console.error('[handleImmediateReceiptReimbursement Error]:', err.message);
    await sendMsg(approverDispatchTarget, `⚠️ Immediate reimbursement error: ${err.message}`);
    return true;
  }
}

async function handleReceiptDecision(
  config,
  arg2,
  arg3 = '',
  arg4 = null,
  arg5 = null,
  arg6 = null
) {
  const {
    activeCfg,
    rawRef: raw,
    approverIdentity,
    dispatchTarget,
    sendMsg,
    writer
  } = normalizeReceiptActionArgs(config, arg2, arg3, arg4, arg5, arg6);

  try {
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendMsg(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nReceipt reimbursement decisions require the *Payroll* role pill.`
      );
      return null;
    }

    if (/^(?:PENDING_)?(?:REIMB_NOW_|RCPT_NOW_|RCPT_LABOR_|\/?(?:reclassify-labor|receipt-to-labor|convert-receipt|void-receipt)\b)/i.test(raw)) {
      return await handleImmediateReceiptReimbursement(
        activeCfg,
        raw,
        approverIdentity,
        dispatchTarget,
        sendMsg,
        writer
      );
    }

    const isAccept = /^(?:PENDING_)?RCPT_(?:ACCEPT|REIMB)_/i.test(raw);
    const isCompany = /^(?:PENDING_)?RCPT_(?:COMPANY|CORP)_/i.test(raw);
    if (!isAccept && !isCompany) return null;

    const receiptLookupKey = raw.replace(/^(?:PENDING_)?RCPT_(?:ACCEPT|REIMB|COMPANY|CORP)_/i, '').replace(/^#/, '').trim();
    let entry = findPendingReceiptByAnyRef(receiptLookupKey);

    if (!entry) {
      const freshOpen = await fetchOpenFinanceAssignmentsFromAirtable(activeCfg, true);
      await hydratePendingReceiptsFromAirtable(activeCfg, freshOpen, { useWarmWorkerCache: true });
      entry = findPendingReceiptByAnyRef(receiptLookupKey);
    }

    if (!entry) {
      const rescued = await rescueSingleReceiptFromAirtableByRef(activeCfg, receiptLookupKey);
      if (rescued.entry) {
        entry = rescued.entry;
      } else if (rescued.alreadyClosedRow) {
        await sendMsg(
          dispatchTarget,
          `ℹ️ *Receipt #${receiptLookupKey.toUpperCase()} Already Closed*\nThis receipt row is already marked *${rescued.alreadyClosedRow.fields?.['Status'] || 'Complete'}* in Airtable \`Daily Assignments\`.`
        );
        return { ok: true, mode: 'ALREADY_CLOSED', expenseRef: receiptLookupKey.toUpperCase() };
      }
    }

    if (!entry) {
      await sendMsg(dispatchTarget, `⚠️ Receipt *#${receiptLookupKey}* was already processed or expired.`);
      return null;
    }

    // Guardrail: prevent Subcontractor Labor Invoices (`Bounce Padel Court`) from being mis-booked as Company Card store purchases
    if (isEntrySubcontractorLaborInvoice(entry, false)) {
      if (isAccept) {
        return await handleImmediateReceiptReimbursement(
          activeCfg,
          `REIMB_NOW_${entry.expenseRef}_LABOR`,
          approverIdentity,
          dispatchTarget,
          sendMsg,
          writer
        );
      }
      if (isCompany && Number(entry.totalAmount || 0) > 0) {
        await sendMsg(
          dispatchTarget,
          `⚠️ *Subcontractor Labor Invoice Guard (#${entry.expenseRef})*\n` +
          `*${entry.submitterName}*'s *$${Number(entry.totalAmount).toFixed(2)} CAD* upload is billed to *Bounce Padel Courts* (Subcontractor Labor, not a Company Card purchase).\n` +
          `• Tap *⚡ Reimburse Now* (or reply \`REIMB_NOW_${entry.expenseRef}\`) to post it as a *Subcontractor Labor QBO Supplier Bill* with ${entry.submitterName}'s uploaded invoice attached.\n` +
          `• Already paid ${entry.submitterName}? Reply \`REIMB_NOW_${entry.expenseRef}_PAID\`.\n` +
          `• Duplicate / want to void without QBO? Reply \`REIMB_NOW_${entry.expenseRef}_VOID\`.`
        );
        return null;
      }
    }

    const entryTotal = Number(Number(entry.totalAmount || entry.grossTotal || 0).toFixed(2));

    if (isAccept) {
      if (!Number.isFinite(entryTotal) || entryTotal <= 0) {
        await sendMsg(
          dispatchTarget,
          `⚠️ *Receipt #${entry.expenseRef} Has a $0.00 OCR Total*\n` +
          `Cannot bundle a \`$0.00\` slip onto ${entry.submitterName}'s Friday payout. Tap *Company Card → QBO* (or reply \`REIMB_NOW_${entry.expenseRef}_VOID\`) to archive & clear this $0.00 slip from \`/pending\`.`
        );
        return null;
      }

      entry.status = 'REIMBURSE';
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        const taxTag = `(Inc. $${Number(entry.extractedTax || 0).toFixed(2)} tax)`;
        const tenderTag = entry.cardLast4 ? ` | Tender: Card *${entry.cardLast4}` : (entry.paymentHint ? ` | Tender: ${entry.paymentHint}` : '');
        const vaultTag = entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '';
        await writer('Daily Assignments', {
          'Notes': `[RECEIPT APPROVED FOR WORKER PAYOUT #${entry.expenseRef}] ${entry.submitterName}: $${entryTotal.toFixed(2)} CAD ${taxTag} at ${entry.vendorName} — ${entry.itemsSummary || 'queued for weekly payout'}${tenderTag}${vaultTag}`
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendMsg(
        dispatchTarget,
        `✅ *Approved for Friday Reimbursement (#${entry.expenseRef})*\n` +
        `• *Worker:* ${entry.submitterName}\n` +
        `• *Pass-Through Amount:* *$${entryTotal.toFixed(2)} CAD* (100% incl. HST)\n` +
        `_Durably staged in Airtable & automatically bundled onto ${entry.submitterName}'s next weekly hours / court payout card._`
      );
      return { ok: true, mode: 'REIMBURSE', receiptId: entry.receiptId, expenseRef: entry.expenseRef };
    }

    pendingReceiptsById.delete(entry.receiptId);

    // Clean $0.00 thermal-fade Company Card / Home Depot slip archival (`#FJT7`) — skips invalid $0.00 QBO write!
    if (!Number.isFinite(entryTotal) || entryTotal <= 0) {
      entry.status = 'ARCHIVED_ZERO_SLIP';
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        await writer('Daily Assignments', {
          'Status': 'Complete',
          'End Time': new Date().toISOString(),
          'Notes': (
            `[ARCHIVED $0.00 THERMAL-FADE COMPANY SLIP #${entry.expenseRef}] Cleared by ${approverIdentity?.name || 'Payroll'} | ` +
            `Worker: ${entry.submitterName} | Merchant: ${entry.vendorName}${entry.cardLast4 ? ` | Card *${entry.cardLast4}` : ''}` +
            (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '')
          )
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendMsg(
        dispatchTarget,
        `🏢 *Archived $0.00 OCR Slip (#${entry.expenseRef})*\n` +
        `• *Worker / Store:* ${entry.submitterName} — ${entry.vendorName}${entry.cardLast4 ? ` (Card *${entry.cardLast4})` : ''}\n` +
        `• *Action:* Marked *Complete* in Airtable \`Daily Assignments\` & cleared from \`/pending\` _(skipped $0.00 QBO write; verify statement amount if needed)_.`
      );
      return { ok: true, mode: 'ARCHIVED_ZERO_SLIP', receiptId: entry.receiptId, expenseRef: entry.expenseRef };
    }

    entry.status = 'COMPANY_CARD';

    await sendMsg(
      dispatchTarget,
      `⏳ Routing *#${entry.expenseRef}* (${entry.vendorName} — $${entryTotal.toFixed(2)} CAD) directly to QuickBooks as a Company Card / Float expense...`
    );

    const qboOutcome = await postCompanyExpenseReceiptToQbo(activeCfg, entry);

    // Auto-register durable power tools (>= $150) purchased on company card / float to Airtable `Equipment`
    let corpToolReg = null;
    if (typeof activeCfg?.upsertDurableToolPurchaseToEquipmentTable === 'function') {
      corpToolReg = await activeCfg.upsertDurableToolPurchaseToEquipmentTable(activeCfg, {
        assetSummary: entry.itemsSummary || entry.vendorName,
        merchantName: entry.vendorName,
        grossAmountCad: entryTotal,
        purchaseDateIso: entry.txnDate,
        receiptPhotoUrl: entry.signedReceiptUrl,
        workerRecord: entry.workerRecord || null,
        workerName: entry.submitterName,
        siteRecord: null
      }).catch(() => null);
    }

    if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
      await writer('Daily Assignments', {
        'Status': 'Complete',
        'End Time': new Date().toISOString(),
        'Notes': (
          `[COMPANY CARD RECEIPT -> QBO #${entry.expenseRef}] ${entry.submitterName}: $${entryTotal.toFixed(2)} CAD at ${entry.vendorName} (${qboOutcome.statusText}). Excluded from personal reimbursement.` +
          (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '')
        )
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    const corpHeader = qboOutcome.ok
      ? `🏢 *Company Card / Float Receipt Routed (#${entry.expenseRef})*`
      : `⚠️ *Company Card / Float Receipt Logged — QBO Sync Skipped (#${entry.expenseRef})*`;

    await sendMsg(
      dispatchTarget,
      `${corpHeader}\n` +
      `• *Merchant:* ${entry.vendorName} ($${entryTotal.toFixed(2)} CAD)\n` +
      `• *Worker Payout:* Excluded ($0.00 personal reimbursement)\n` +
      (corpToolReg?.registered ? `• *Equipment Registry:* Added *${corpToolReg.assetTitle}*\n` : '') +
      `• *QuickBooks:* ${qboOutcome.statusText}${qboOutcome.accountName ? ` (_${qboOutcome.accountName}_)` : ''}`
    );

    return { ok: qboOutcome.ok, mode: 'COMPANY_CARD', receiptId: entry.receiptId, expenseRef: entry.expenseRef, qboOutcome };
  } catch (err) {
    console.error('[handleReceiptDecision Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Error processing receipt decision: ${err.message}`);
    return null;
  }
}

// ====================================================================
// 3B. PAYROLL-PILL SUBCONTRACTOR & WEEKLY HOURS -> QBO BILLS + PDF VOUCHER
// ====================================================================

function parseNumericCurrency(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return 0;
  if (typeof rawVal === 'number') return Number.isFinite(rawVal) ? rawVal : 0;
  const cleaned = String(rawVal).replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pruneExpiredPayoutBatches() {
  const now = Date.now();
  for (const [batchId, entry] of pendingPayoutBatches.entries()) {
    if (now - entry.createdAt > PAYOUT_BATCH_TTL_MS) {
      pendingPayoutBatches.delete(batchId);
    }
  }
}
// === END OF FINANCE.JS CHUNK 3B OF 5 ===
// === START OF FINANCE.JS CHUNK 4A OF 5 ===
/**
 * Creates or idempotently resolves a QuickBooks Online Supplier Bill (`POST /bill`) with:
 * - Fiscal Year-End `America/Toronto` `TxnDate` Lock (never rolls Dec 31 evening into Jan 1 UTC).
 * - Symmetrical Intuit Error `6240` Vendor Collision Resolution (`"<Name> (Contractor)"`).
 * - 90-Day Sliding `DocNumber` Deduplication Window (`QBO_DOCNUMBER_LOOKBACK_DAYS = 90`):
 *   Reuses matching `DocNumber` + `TotalAmt` within 90 days across the `2026 -> 2027` year cutover
 *   while deterministically suffixing `-2`, `-3`, or `-YY` if a >90-day prior-year `MMDD` Bill or
 *   same-day distinct draw already occupies that `DocNumber`.
 * - `INTERAC_ALREADY_SENT` memo stamping & exact Intuit `Fault.Error[0]` diagnostics.
 */
async function createQboVendorBill(config, {
  vendorName,
  workerPhone = null,
  amount,
  subtotal = null,
  reimbursement = 0,
  reimbursementDescription = '',
  reimbursementCategoryHint = 'Hardware & Supplies Reimbursement',
  hstNumber = null,
  hstAmount = 0,
  description,
  memo = '',
  txnDate = null,
  docNumber = null,
  interacAlreadySent = false,
  interacSentAmountCad = null
}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const cleanHst = normalizeHstNumber(hstNumber);
    const hasHst = Boolean(cleanHst);
    const cleanReimb = Number(Math.max(0, parseFloat(reimbursement || 0)).toFixed(2));
    const cleanSubtotal = subtotal !== null && subtotal !== undefined
      ? Number(Math.max(0, parseFloat(subtotal || 0)).toFixed(2))
      : Number(Math.max(0, parseFloat(amount || 0) - cleanReimb).toFixed(2));

    const cleanHstAmount = hasHst && cleanSubtotal > 0
      ? Number((hstAmount > 0 ? parseFloat(hstAmount) : cleanSubtotal * ONTARIO_HST_RATE).toFixed(2))
      : 0;
    const expectedTotal = Number((cleanSubtotal + cleanHstAmount + cleanReimb).toFixed(2));

    if (!vendorName || expectedTotal <= 0) {
      return { ok: false, error: 'Invalid vendor name or zero bill amount' };
    }

    const vendorRef = await findOrCreateQboVendor(activeCfg, vendorName, workerPhone, cleanHst);
    if (!vendorRef || !vendorRef.value) {
      const vendorFault = getLastQboFaultSummary();
      return {
        ok: false,
        error: `Could not resolve or create QBO Supplier "${vendorName}"${vendorFault ? ` (${vendorFault})` : ''}`
      };
    }

    const laborAccount = await resolveQboExpenseAccount(activeCfg, 'Subcontractor Installation Labour', description);
    const reimbAccount = cleanReimb > 0
      ? await resolveQboExpenseAccount(activeCfg, reimbursementCategoryHint, reimbursementDescription || 'Out-of-pocket receipt reimbursement')
      : laborAccount;

    const laborTaxCodeRef = await resolveQboTaxCode(activeCfg, hasHst);
    const exemptTaxCodeRef = await resolveQboTaxCode(activeCfg, false);
    const effectiveDate = (txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(txnDate)))
      ? String(txnDate)
      : getTorontoFinanceDateIso();
    const slidingCutoffIso = getTorontoFinanceDateOffsetIso(-QBO_DOCNUMBER_LOOKBACK_DAYS, effectiveDate);
    let cleanDocNum = docNumber ? String(docNumber).trim().slice(0, 21) : null;

    const hstMemoSuffix = hasHst && cleanSubtotal > 0
      ? ` | CRA HST #: ${cleanHst} (13% HST: $${cleanHstAmount.toFixed(2)})`
      : ' | HST: Not Registered / Exempt';
    const reimbMemoSuffix = cleanReimb > 0
      ? ` | Out-of-Pocket Receipts (100% Gross Incl. HST): $${cleanReimb.toFixed(2)}`
      : '';
    const sentAmtNum = Number(interacSentAmountCad);
    const settlementMemoSuffix = interacAlreadySent
      ? (Number.isFinite(sentAmtNum) && sentAmtNum > 0
          ? ` | Settlement: Interac e-Transfer Already Sent ($${sentAmtNum.toFixed(2)} CAD)`
          : ' | Settlement: Interac e-Transfer Already Sent')
      : '';
    const finalMemo = `${memo || description}${hstMemoSuffix}${reimbMemoSuffix}${settlementMemoSuffix}`.slice(0, 3950);

    if (cleanDocNum) {
      const escapedDoc = cleanDocNum.replace(/'/g, "\\'");
      const dupCheck = await qboApiRequest(
        activeCfg,
        `select Id, DocNumber, TotalAmt, TxnDate from Bill where VendorRef = '${vendorRef.value}' and DocNumber = '${escapedDoc}' orderby TxnDate desc MAXRESULTS 5`
      );
      const matchingBills = Array.isArray(dupCheck?.QueryResponse?.Bill) ? dupCheck.QueryResponse.Bill : [];

      // 1. Check 90-day sliding window first (idempotent retry across 2026 -> 2027 year-end cutover)
      const recentIdempotentBill = matchingBills.find(b => {
        const bDate = String(b?.TxnDate || '');
        const bTotal = Number(parseFloat(b?.TotalAmt || 0).toFixed(2));
        const within90d = !bDate || bDate >= slidingCutoffIso;
        return within90d && Math.abs(bTotal - expectedTotal) <= 0.02;
      });

      if (recentIdempotentBill) {
        const existingTotal = Number(parseFloat(recentIdempotentBill.TotalAmt || 0).toFixed(2));
        console.log(`[QBO Bill Idempotency] Bill #${cleanDocNum} ($${existingTotal.toFixed(2)}, TxnDate=${recentIdempotentBill.TxnDate || effectiveDate}) already exists within 90d window (ID ${recentIdempotentBill.Id}). Reusing.`);
        return {
          ok: true,
          alreadyExisted: true,
          billId: String(recentIdempotentBill.Id),
          docNumber: recentIdempotentBill.DocNumber || String(recentIdempotentBill.Id),
          vendorName: vendorRef.name,
          subtotal: cleanSubtotal,
          reimbursement: cleanReimb,
          hstNumber: cleanHst,
          hstAmount: cleanHstAmount,
          amount: existingTotal || expectedTotal,
          txnDate: recentIdempotentBill.TxnDate || effectiveDate,
          accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name
        };
      }

      // 2. If `cleanDocNum` is occupied by a different-amount same-day draw OR a >90d prior-year MMDD bill, suffix cleanly
      if (matchingBills.length > 0) {
        const hasPriorYearCollision = matchingBills.some(b => b?.TxnDate && String(b.TxnDate) < slidingCutoffIso);
        const baseDoc = cleanDocNum;
        let resolvedUniqueDoc = null;
        const candidateSuffixes = hasPriorYearCollision
          ? [`-${effectiveDate.slice(2, 4)}`, '-2', '-3', '-4']
          : ['-2', '-3', '-4', '-5'];

        for (const sfx of candidateSuffixes) {
          const candidate = `${baseDoc.slice(0, 21 - sfx.length)}${sfx}`;
          const escCand = candidate.replace(/'/g, "\\'");
          const candRes = await qboApiRequest(
            activeCfg,
            `select Id, DocNumber, TotalAmt, TxnDate from Bill where VendorRef = '${vendorRef.value}' and DocNumber = '${escCand}' orderby TxnDate desc MAXRESULTS 3`
          );
          const candBills = Array.isArray(candRes?.QueryResponse?.Bill) ? candRes.QueryResponse.Bill : [];
          const candIdem = candBills.find(b => {
            const bDate = String(b?.TxnDate || '');
            const bTotal = Number(parseFloat(b?.TotalAmt || 0).toFixed(2));
            return (!bDate || bDate >= slidingCutoffIso) && Math.abs(bTotal - expectedTotal) <= 0.02;
          });
          if (candIdem) {
            const existingTotal = Number(parseFloat(candIdem.TotalAmt || 0).toFixed(2));
            console.log(`[QBO Bill Idempotency] Suffixed Bill #${candidate} ($${existingTotal.toFixed(2)}) already exists (ID ${candIdem.Id}). Reusing.`);
            return {
              ok: true,
              alreadyExisted: true,
              billId: String(candIdem.Id),
              docNumber: candIdem.DocNumber || String(candIdem.Id),
              vendorName: vendorRef.name,
              subtotal: cleanSubtotal,
              reimbursement: cleanReimb,
              hstNumber: cleanHst,
              hstAmount: cleanHstAmount,
              amount: existingTotal || expectedTotal,
              txnDate: candIdem.TxnDate || effectiveDate,
              accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name
            };
          }
          if (candBills.length === 0) {
            resolvedUniqueDoc = candidate;
            break;
          }
        }

        if (!resolvedUniqueDoc) {
          const randSfx = `-${Math.floor(2 + Math.random() * 88)}`;
          resolvedUniqueDoc = `${baseDoc.slice(0, 21 - randSfx.length)}${randSfx}`;
        }
        cleanDocNum = resolvedUniqueDoc;
      }
    }

    const billLines = [];
    if (cleanSubtotal > 0) {
      billLines.push({
        Id: String(billLines.length + 1),
        Amount: cleanSubtotal,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: sanitizeUtf8MojibakeText(description),
        AccountBasedExpenseLineDetail: {
          AccountRef: laborAccount,
          TaxCodeRef: { value: String(laborTaxCodeRef.value) }
        }
      });
    }

    if (cleanReimb > 0) {
      billLines.push({
        Id: String(billLines.length + 1),
        Amount: cleanReimb,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: sanitizeUtf8MojibakeText(reimbursementDescription || 'Out-of-Pocket Expense Reimbursement (100% Gross Incl. Merchant HST)'),
        AccountBasedExpenseLineDetail: {
          AccountRef: reimbAccount,
          TaxCodeRef: { value: String(exemptTaxCodeRef.value) }
        }
      });
    }

    const billPayload = {
      VendorRef: {
        value: String(vendorRef.value),
        name: vendorRef.name
      },
      TxnDate: effectiveDate,
      GlobalTaxCalculation: (hasHst && cleanSubtotal > 0) ? 'TaxExcluded' : 'NotApplicable',
      PrivateNote: finalMemo,
      Line: billLines
    };

    if (hasHst && cleanHstAmount > 0) {
      billPayload.TxnTaxDetail = { TotalTax: cleanHstAmount };
    }
    if (cleanDocNum) {
      billPayload.DocNumber = cleanDocNum;
    }

    let res = await qboApiRequest(activeCfg, '/bill', 'POST', billPayload);

    if ((!res || !res.Bill) && hasHst && cleanSubtotal > 0) {
      const autoTaxPayload = { ...billPayload };
      delete autoTaxPayload.TxnTaxDetail;
      res = await qboApiRequest(activeCfg, '/bill', 'POST', autoTaxPayload);
    }

    if (!res || !res.Bill) {
      const fallbackLines = [];
      if (cleanSubtotal > 0) {
        fallbackLines.push({
          Id: String(fallbackLines.length + 1),
          Amount: Number((cleanSubtotal + cleanHstAmount).toFixed(2)),
          DetailType: 'AccountBasedExpenseLineDetail',
          Description: sanitizeUtf8MojibakeText(hasHst ? `${description} (Inc. 13% HST #${cleanHst})` : description),
          AccountBasedExpenseLineDetail: {
            AccountRef: laborAccount
          }
        });
      }
      if (cleanReimb > 0) {
        fallbackLines.push({
          Id: String(fallbackLines.length + 1),
          Amount: cleanReimb,
          DetailType: 'AccountBasedExpenseLineDetail',
          Description: sanitizeUtf8MojibakeText(reimbursementDescription || 'Out-of-Pocket Expense Reimbursement (100% Gross Incl. Merchant HST)'),
          AccountBasedExpenseLineDetail: {
            AccountRef: reimbAccount
          }
        });
      }

      const fallbackPayload = {
        VendorRef: {
          value: String(vendorRef.value),
          name: vendorRef.name
        },
        TxnDate: effectiveDate,
        PrivateNote: finalMemo,
        Line: fallbackLines
      };
      if (cleanDocNum) fallbackPayload.DocNumber = cleanDocNum;
      res = await qboApiRequest(activeCfg, '/bill', 'POST', fallbackPayload);
    }

    if (res && res.Bill) {
      if (metrics && typeof metrics.incrementMetric === 'function') {
        metrics.incrementMetric('admin_hours_eliminated');
      }
      const postedTotal = res.Bill.TotalAmt ? Number(parseFloat(res.Bill.TotalAmt).toFixed(2)) : expectedTotal;
      return {
        ok: true,
        alreadyExisted: false,
        billId: String(res.Bill.Id),
        docNumber: res.Bill.DocNumber || String(res.Bill.Id),
        vendorName: vendorRef.name,
        subtotal: cleanSubtotal,
        reimbursement: cleanReimb,
        hstNumber: cleanHst,
        hstAmount: cleanHstAmount,
        amount: postedTotal,
        txnDate: res.Bill.TxnDate || effectiveDate,
        accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name
      };
    }

    const qboFault = getLastQboFaultSummary();
    return {
      ok: false,
      error: qboFault || 'QuickBooks rejected Bill creation payload'
    };
  } catch (err) {
    console.error('[QBO Bill Creation Error]:', err.message);
    return { ok: false, error: err.message };
  }
}

function billResultObjSafeDoc(billResult) {
  return String(billResult?.docNumber || billResult?.billId || 'ISSUED');
}

async function generateAndDispatchWorkerPdfVoucher(
  config,
  item,
  billResult,
  batchContext,
  sendWhatsAppMessage,
  payrollFallbackTarget = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const issueDate = (item?.txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(item.txnDate)))
    ? String(item.txnDate)
    : ((billResult?.txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(billResult.txnDate)))
        ? String(billResult.txnDate)
        : getTorontoFinanceDateIso());
  const rateBasis = item.hours && item.hourlyRate
    ? `${item.hours} hrs @ $${Number(item.hourlyRate).toFixed(2)}/hr`
    : (item.payTier ? `Flat Rate (${item.payTier})` : (item.rateBasis || 'Approved Rate'));

  const resolvedVendorName = sanitizeUtf8MojibakeText(String(billResult?.vendorName || item.vendorName || item.workerName || 'Contractor').trim());
  const resolvedDocNumber = String(billResult?.docNumber || item.docNumber || billResult?.billId || 'Voucher').trim();
  const hasConfirmedQbo = isConfirmedQboNumericBillId(billResult?.billId);

  const safeVendorSlug = resolvedVendorName
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26) || 'Contractor';
  const safeDocSlug = resolvedDocNumber.replace(/[^A-Za-z0-9_-]+/g, '') || 'Voucher';
  const fileName = `Invoice_${safeVendorSlug}_${safeDocSlug}.pdf`;

  const effectiveTotal = Number(billResult?.amount ?? item.amount ?? 0);
  const effectiveHstNumber = billResult?.hstNumber || item.hstNumber || null;
  const effectiveHstAmount = Number(billResult?.hstAmount ?? item.hstAmount ?? 0);
  const effectiveReimb = Number(billResult?.reimbursement ?? item.reimbursement ?? 0);
  const effectiveSubtotal = Number(billResult?.subtotal ?? item.subtotal ?? Math.max(0, effectiveTotal - effectiveHstAmount - effectiveReimb));
  const interacAlreadySent = Boolean(item?.interacAlreadySent || billResult?.interacAlreadySent);
  const interacSentAmountCad = item?.interacSentAmountCad ?? billResult?.interacSentAmountCad ?? null;
  const isAmended = Boolean(billResult?.isAmended);

  let pdfBuffer = null;
  let qboAttached = false;
  let whatsappSent = false;
  let coldTemplateQueued = false;
  let deliveredToPayrollCopy = false;
  let receiptPhotosAttached = 0;

  try {
    pdfBuffer = buildSubcontractorVoucherPdfBuffer({
      docNumber: resolvedDocNumber,
      billId: hasConfirmedQbo ? billResult.billId : null,
      issueDate,
      vendorName: resolvedVendorName,
      workerName: item.workerName,
      workerPhone: item.workerPhone,
      hstNumber: effectiveHstNumber,
      siteOrContext: batchContext?.siteName || 'Bounce Padel Operations',
      description: item.description,
      rateBasis,
      subtotalCad: effectiveSubtotal,
      hstAmountCad: effectiveHstAmount,
      reimbursementCad: effectiveReimb,
      reimbursementSummary: item.reimbursementDescription || '',
      interacAlreadySent,
      interacSentAmountCad,
      isAmended,
      amountCad: effectiveTotal
    });
  } catch (pdfErr) {
    console.error('[Payroll PDF Build Error]:', pdfErr.message);
    return { whatsappSent: false, coldTemplateQueued: false, deliveredToPayrollCopy: false, qboAttached: false, receiptPhotosAttached: 0 };
  }

  const signedVaultUrl = await archivePdfToSupabaseVault(activeCfg, pdfBuffer, fileName);

  if (hasConfirmedQbo) {
    if (!billResult.alreadyExisted || billResult.forceReattachPdf) {
      qboAttached = await attachFileToQboEntity(
        activeCfg,
        'Bill',
        billResult.billId,
        pdfBuffer,
        fileName,
        'application/pdf',
        signedVaultUrl
      );
    } else {
      qboAttached = true;
    }

    if (!billResult.alreadyExisted && Array.isArray(item.bundledReceipts) && item.bundledReceipts.length > 0) {
      for (const rcpt of item.bundledReceipts) {
        let buffersToAttach = Array.isArray(rcpt.mediaBuffers)
          ? rcpt.mediaBuffers.filter(m => m?.buffer)
          : [];

        if (buffersToAttach.length === 0 && rcpt.signedReceiptUrl) {
          const refetched = await fetchBinaryBufferFromUrl(rcpt.signedReceiptUrl);
          if (refetched?.buffer) {
            buffersToAttach = [refetched];
          }
        }

        for (let idx = 0; idx < buffersToAttach.length; idx++) {
          const m = buffersToAttach[idx];
          if (m?.buffer) {
            const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
            const ok = await attachFileToQboEntity(
              activeCfg,
              'Bill',
              billResult.billId,
              m.buffer,
              `ReimbReceipt_${rcpt.expenseRef}_${idx + 1}.${ext}`,
              m.mimeType || 'image/jpeg',
              rcpt.signedReceiptUrl || null
            );
            if (ok) receiptPhotosAttached++;
          }
        }
      }
    }
  }

  const resolvedLang = resolveWorkerPreferredLanguage(activeCfg, null, item.workerPhone) || item.workerLanguage || 'English';
  const captionText = buildLocalizedVoucherCaption({
    workerLanguage: resolvedLang,
    vendorName: resolvedVendorName,
    docNumber: resolvedDocNumber,
    description: item.description,
    amountCad: effectiveTotal,
    hstNumber: effectiveHstNumber,
    hstAmountCad: effectiveHstAmount,
    reimbursementCad: effectiveReimb,
    interacAlreadySent,
    isAmended
  });

  if (item.workerPhone) {
    const waRes = await uploadAndSendWhatsAppPdfDocument(
      activeCfg,
      item.workerPhone,
      pdfBuffer,
      fileName,
      captionText,
      signedVaultUrl,
      sendWhatsAppMessage
    );
    whatsappSent = Boolean(waRes?.ok && waRes.mode === 'pdf_document');
    coldTemplateQueued = Boolean(waRes?.coldQueued);
  }

  const cleanPayrollTarget = normalizeE164Digits(payrollFallbackTarget || activeCfg?.meta?.targetVerifiedPhone);
  const cleanWorkerTarget = normalizeE164Digits(item.workerPhone);
  if (cleanPayrollTarget && (!whatsappSent || isAmended || !hasConfirmedQbo) && cleanPayrollTarget !== cleanWorkerTarget) {
    const qboSkipNote = !hasConfirmedQbo ? '\n⚠️ _Note: QBO Ledger Bill ID marked N/A (QBO sync skipped — queued for Retry QBO Sync)._' : '';
    const payrollCaption = !whatsappSent
      ? (coldTemplateQueued
          ? `📎 *PAYROLL COPY (${item.workerName || resolvedVendorName} >24h Window)*${qboSkipNote}\nTitan sent their Vault PDF link via Utility template & queued the PDF to auto-drop when they reply (backup copy attached here):\n\n${captionText}`
          : `📎 *PAYROLL COPY (Contractor 24h Window Closed)*${qboSkipNote}\nForward this PDF voucher to *${item.workerName || resolvedVendorName}*${interacAlreadySent ? '' : ' alongside your e-Transfer'}:\n\n${captionText}`)
      : (isAmended
          ? `📎 *AMENDED PDF TAX VOUCHER COPY (#${resolvedDocNumber})*\n${resolvedVendorName} — *$${effectiveTotal.toFixed(2)} CAD* (incl. $${effectiveHstAmount.toFixed(2)} HST)`
          : `📎 *PAYROLL VOUCHER COPY (#${resolvedDocNumber} — QBO Sync Skipped)*\n${resolvedVendorName} — *$${effectiveTotal.toFixed(2)} CAD*${qboSkipNote}`);

    const payrollCopyRes = await uploadAndSendWhatsAppPdfDocument(
      activeCfg,
      cleanPayrollTarget,
      pdfBuffer,
      fileName,
      payrollCaption,
      signedVaultUrl,
      sendWhatsAppMessage,
      { bypassColdWindowCheck: true }
    );
    deliveredToPayrollCopy = Boolean(payrollCopyRes?.ok);
  }

  return {
    whatsappSent,
    coldTemplateQueued,
    deliveredToPayrollCopy,
    qboAttached,
    receiptPhotosAttached,
    signedVaultUrl,
    fileName
  };
}

async function stageInstallerCourtPayouts(config, {
  site,
  leadWorker,
  allWorkers = [],
  sitePinDaysByWorkerId = {},
  isTurfReplacement = false,
  executivePhone,
  sendWhatsAppMessage,
  sendWhatsAppButtons
}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    pruneExpiredPayoutBatches();
    pruneExpiredPendingReceipts();
    if (!site) return null;

    await hydratePendingReceiptsFromAirtable(activeCfg, null, { useWarmWorkerCache: true });

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, allWorkers);
    const freshLeadWorker = resolveFreshWorkerRecord(liveWorkers, leadWorker, leadWorker?.id);

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const targetApprovers = payrollApprovers.length > 0
      ? payrollApprovers
      : (executivePhone ? [normalizeE164Digits(executivePhone)] : []);

    if (targetApprovers.length === 0) return null;

    const siteName = sanitizeUtf8MojibakeText(String(site.fields?.['Site Name'] || 'Completed Court').trim());
    const assignedWorkerIds = Array.isArray(site.fields?.['Assigned Workers']) ? site.fields['Assigned Workers'] : [];
    const assignedCrewName = String(site.fields?.['Assigned Crew'] || '').trim().toLowerCase();

    const candidateMap = new Map();
    if (freshLeadWorker?.id && !isExecutiveNonBillableWorker(freshLeadWorker)) {
      candidateMap.set(freshLeadWorker.id, freshLeadWorker);
    }

    for (const w of liveWorkers) {
      if (!w || !w.id || !w.fields) continue;
      if (w.fields['Active'] === false) continue;
      if (isExecutiveNonBillableWorker(w)) continue;

      const tier = String(w.fields['Pay Tier'] || '').trim();
      if (!tier || tier === 'N/A' || /hourly/i.test(tier)) continue;

      const inAssignedIds = assignedWorkerIds.includes(w.id);
      const wCrew = String(w.fields['Assigned Crew'] || '').trim().toLowerCase();
      const inAssignedCrew = assignedCrewName && wCrew && wCrew === assignedCrewName;
      const pinSet = sitePinDaysByWorkerId[w.id];
      const pinCount = pinSet ? (Array.isArray(pinSet) ? pinSet.length : pinSet.size || 0) : 0;

      if (inAssignedIds || inAssignedCrew || pinCount > 0) {
        candidateMap.set(w.id, w);
      }
    }

    const approvedItems = [];
    const reviewWarnings = [];
    const torontoTodayIso = getTorontoFinanceDateIso();
    const torontoMmdd = torontoTodayIso.slice(5, 10).replace('-', '');

    for (const [workerId, w] of candidateMap.entries()) {
      if (isExecutiveNonBillableWorker(w)) continue;
      const f = w.fields || {};
      const fullName = sanitizeUtf8MojibakeText(String(f['Full Name'] || 'Installer').trim());
      const qboVendorName = sanitizeUtf8MojibakeText(String(f['QBO Vendor Name'] || fullName).trim());
      const payTier = String(f['Pay Tier'] || '').trim();
      const workerPhone = String(f['WhatsApp Number'] || '').trim();
      const workerLanguage = String(f['Language'] || 'English').trim();
      const rawHst = f['HST Number'] || null;

      if (!payTier || payTier === 'N/A' || /hourly/i.test(payTier)) continue;

      let rate = isTurfReplacement
        ? parseNumericCurrency(f['Turf Rate'])
        : parseNumericCurrency(f['Flat Court Rate']);

      if (!rate && !isTurfReplacement) {
        if (payTier === 'Senior') rate = 2000;
        else if (payTier === 'Mid') rate = 1500;
        else if (payTier === 'Junior') rate = 1200;
      } else if (!rate && isTurfReplacement) {
        rate = 800;
      }

      if (rate <= 0) continue;

      const isLeadCloser = freshLeadWorker && freshLeadWorker.id === workerId;
      const rawPins = sitePinDaysByWorkerId[workerId];
      const distinctPinDays = rawPins
        ? (Array.isArray(rawPins) ? new Set(rawPins).size : (rawPins.size || 0))
        : 0;

      const qualifiesAutomatically = isLeadCloser || isTurfReplacement || distinctPinDays >= 3;

      if (qualifiesAutomatically) {
        const workerReceipts = await getStagedReimbursableReceiptsForWorker(activeCfg, w, fullName, workerPhone);
        const reimbTotal = Number(workerReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
        const reimbSummary = workerReceipts.length > 0
          ? `Receipts (${workerReceipts.map(r => `${r.vendorName} $${r.totalAmount.toFixed(2)}`).join(', ')})`
          : '';

        const tax = computeSubcontractorTaxBreakdown(rate, rawHst, reimbTotal);
        const scopeLabel = isTurfReplacement ? 'Turf Replacement' : `Court Installation (${payTier || 'Flat'})`;

        approvedItems.push({
          workerId,
          workerName: fullName,
          vendorName: qboVendorName,
          workerPhone,
          workerLanguage,
          payTier,
          pinDays: distinctPinDays,
          isLeadCloser,
          subtotal: tax.subtotal,
          reimbursement: tax.reimbursement,
          reimbursementDescription: reimbSummary,
          bundledReceipts: workerReceipts,
          hstNumber: tax.hstNumber,
          hstAmount: tax.hstAmount,
          amount: tax.totalAmount,
          txnDate: torontoTodayIso,
          description: `${siteName} — ${scopeLabel} (${fullName})`,
          docNumber: `${siteName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10)}-${fullName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase()}-${torontoMmdd}`
        });
      } else {
        recordFinanceMetric('held_payouts_under_3_pins', 1, `${fullName} @ ${siteName} (${distinctPinDays}/3 pins)`);
        reviewWarnings.push(`• *${fullName}* (${payTier}: $${rate.toFixed(0)}) — ⚠️ Held: ${distinctPinDays}/3 location pin days logged`);
      }
    }

    if (approvedItems.length === 0 && reviewWarnings.length === 0) {
      return null;
    }

    const createdBatchIds = [];
    const totalPayout = Number(approvedItems.reduce((sum, i) => sum + i.amount, 0).toFixed(2));
    const totalHst = Number(approvedItems.reduce((sum, i) => sum + (i.hstAmount || 0), 0).toFixed(2));
    const totalReimb = Number(approvedItems.reduce((sum, i) => sum + (i.reimbursement || 0), 0).toFixed(2));
    const scopeTitle = isTurfReplacement ? 'Turf Replacement' : 'Turnkey Court Installation';
    const baseTs = Date.now().toString(36).toUpperCase();

    for (let idx = 0; idx < approvedItems.length; idx++) {
      const item = approvedItems[idx];
      const workerSlug = item.workerName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || String(idx + 1);
      const batchId = `COURT_${baseTs}_${workerSlug}`;
      createdBatchIds.push(batchId);

      const singleWorkerBatch = {
        batchId,
        type: isTurfReplacement ? 'TURF_PAYOUT' : 'COURT_PAYOUT',
        siteName,
        items: [item],
        createdAt: Date.now()
      };

      pendingPayoutBatches.set(batchId, singleWorkerBatch);
      await persistStagedPayoutBatchToAirtable(activeCfg, singleWorkerBatch);

      const badge = item.isLeadCloser ? '🏁 Lead Sweep' : `📍 ${item.pinDays}d Pins`;
      const hstBlock = item.hstNumber
        ? `\n🍁 *13% Contractor HST (${item.hstNumber}):* $${item.hstAmount.toFixed(2)} CAD`
        : `\n🧾 *HST:* $0.00 (Not Registered)`;
      const reimbBlock = item.reimbursement > 0
        ? `\n🧾 *Out-of-Pocket Receipts (${item.bundledReceipts.length} — 100% Incl. HST):* $${item.reimbursement.toFixed(2)} CAD\n` +
          item.bundledReceipts.map(r => `  • #${r.expenseRef} ${r.vendorName}: $${r.totalAmount.toFixed(2)}${r.status === 'PENDING_PAYROLL' ? ' _(auto-bundled)_' : ' _(Approved)_'}`).join('\n')
        : '';

      const workerCard =
        `💸 *TITAN OS | INDIVIDUAL COURT PAYOUT APPROVAL*\n` +
        `──────────────────────────────\n` +
        `🏟️ *Site:* ${siteName}\n` +
        `🛠️ *Scope:* ${scopeTitle}\n` +
        `👤 *Installer:* *${item.workerName}* → _${item.vendorName}_ (${badge})\n` +
        `──────────────────────────────\n` +
        `💵 *Court Rate:* $${item.subtotal.toFixed(2)} CAD${hstBlock}${reimbBlock}\n` +
        `💰 *Total QBO Bill:* *$${item.amount.toFixed(2)} CAD*\n` +
        `Tap below to post ${item.workerName}'s Supplier Bill to QBO & send their individual PDF tax voucher.`;

      for (const approverPhone of targetApprovers) {
        if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
          await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, approverPhone, {
            text: workerCard,
            buttons: [
              { id: `QBO_POST_BILLS_${batchId}`, title: 'Post Bill to QBO' },
              { id: `QBO_SKIP_BILLS_${batchId}`, title: 'Hold / Skip' }
            ],
            alertTitle: `Court Payout — ${item.workerName}`,
            alertDetails: `${siteName} ($${item.amount.toFixed(2)} CAD) — reply "Pending" to approve.`,
            requestedBy: item.workerName
          });
        } else if (typeof sendWhatsAppButtons === 'function') {
          const courtBtns = [
            { id: `QBO_POST_BILLS_${batchId}`, title: 'Post Bill to QBO' },
            { id: `QBO_SKIP_BILLS_${batchId}`, title: 'Hold / Skip' }
          ];
          await (sendWhatsAppButtons.length >= 4
            ? sendWhatsAppButtons(activeCfg, approverPhone, workerCard, courtBtns)
            : sendWhatsAppButtons(approverPhone, workerCard, courtBtns));
        } else if (typeof sendWhatsAppMessage === 'function') {
          await (sendWhatsAppMessage.length >= 3
            ? sendWhatsAppMessage(activeCfg, approverPhone, workerCard)
            : sendWhatsAppMessage(approverPhone, workerCard));
        }
      }
    }

    if (reviewWarnings.length > 0 && typeof sendWhatsAppMessage === 'function') {
      const heldNotice =
        `⚠️ *TITAN OS | HELD CREW PAYOUTS (${siteName})*\n` +
        `──────────────────────────────\n` +
        `${reviewWarnings.join('\n')}\n` +
        `──────────────────────────────\n` +
        `_Excluded from auto-payout (<3 pin days). Have them send a WhatsApp pay request if a partial share is owed._`;
      for (const approverPhone of targetApprovers) {
        await (sendWhatsAppMessage.length >= 3
          ? sendWhatsAppMessage(activeCfg, approverPhone, heldNotice)
          : sendWhatsAppMessage(approverPhone, heldNotice));
      }
    }

    return {
      batchId: createdBatchIds[0] || null,
      batchIds: createdBatchIds,
      approvedCount: approvedItems.length,
      totalPayout,
      totalHst,
      totalReimb,
      routedTo: targetApprovers
    };
  } catch (err) {
    console.error('[stageInstallerCourtPayouts Error]:', err.message);
    return null;
  }
}

async function stageWeeklyHoursPayout(config, {
  worker,
  reportedHours,
  rawMessage = '',
  titanLoggedMaintHours = null,
  executivePhone,
  workerDispatchTarget,
  sendWhatsAppMessage,
  sendWhatsAppButtons
}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    pruneExpiredPayoutBatches();
    pruneExpiredPendingReceipts();

    const hours = Number(parseFloat(reportedHours || 0).toFixed(2));
    if (!worker || !worker.fields || hours <= 0 || hours > 140) return null;

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, [worker]);
    const freshWorker = resolveFreshWorkerRecord(liveWorkers, worker, worker.id) || worker;
    if (isExecutiveNonBillableWorker(freshWorker)) {
      console.log(`[Payroll Guard] Skipped hourly self-billing voucher for non-billable Executive profile "${freshWorker.fields?.['Full Name'] || 'Executive'}".`);
      return null;
    }

    const f = freshWorker.fields || {};
    const workerName = sanitizeUtf8MojibakeText(String(f['Full Name'] || 'Crew Member').trim());
    const vendorName = sanitizeUtf8MojibakeText(String(f['QBO Vendor Name'] || workerName).trim());
    const workerPhone = String(f['WhatsApp Number'] || '').trim();
    const workerLanguage = resolveWorkerPreferredLanguage(activeCfg, freshWorker, workerPhone);
    const hourlyRate = parseNumericCurrency(f['Hourly Rate']);
    const rawHst = f['HST Number'] || null;

    const workerReceipts = await getStagedReimbursableReceiptsForWorker(activeCfg, freshWorker, workerName, workerPhone);
    const reimbTotal = Number(workerReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
    const reimbSummary = workerReceipts.length > 0
      ? `Receipts (${workerReceipts.map(r => `${r.vendorName} $${r.totalAmount.toFixed(2)}`).join(', ')})`
      : '';

    if (workerDispatchTarget && typeof sendWhatsAppMessage === 'function') {
      const rcptNote = workerReceipts.length > 0
        ? ` (+ ${workerReceipts.length} staged receipt${workerReceipts.length === 1 ? '' : 's'} totaling $${reimbTotal.toFixed(2)})`
        : '';
      let ackText = `✅ *Hours Logged*\nGot it, ${workerName} — *${hours} hrs*${rcptNote} recorded for this week and sent to Payroll.`;
      if (workerLanguage !== 'en' && !/^en/i.test(workerLanguage) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        ackText = await activeCfg.translateTextToTargetLanguage(ackText, workerLanguage).catch(() => ackText);
      }
      await (sendWhatsAppMessage.length >= 3
        ? sendWhatsAppMessage(activeCfg, workerDispatchTarget, sanitizeUtf8MojibakeText(ackText))
        : sendWhatsAppMessage(workerDispatchTarget, sanitizeUtf8MojibakeText(ackText)));
    }

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const targetApprovers = payrollApprovers.length > 0
      ? payrollApprovers
      : (executivePhone ? [normalizeE164Digits(executivePhone)] : []);

    if (targetApprovers.length === 0) return null;

    if (hourlyRate <= 0) {
      if (typeof sendWhatsAppMessage === 'function') {
        const missingRateCard = `⏱️ *WEEKLY HOURS RECEIVED (PAYROLL DESK)*\n👤 *Worker:* ${workerName}\n🕒 *Reported:* ${hours} hrs\n💬 *Message:* "${rawMessage}"\n⚠️ No \`Hourly Rate\` set in Airtable Workers.`;
        for (const approverPhone of targetApprovers) {
          await (sendWhatsAppMessage.length >= 3
            ? sendWhatsAppMessage(activeCfg, approverPhone, missingRateCard)
            : sendWhatsAppMessage(approverPhone, missingRateCard));
        }
      }
      return null;
    }

    const subtotal = Number((hours * hourlyRate).toFixed(2));
    const tax = computeSubcontractorTaxBreakdown(subtotal, rawHst, reimbTotal);
    const weekEnding = getTorontoFinanceDateIso();
    const workerSlug = workerName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'CREW';
    const batchId = `HRS_${Date.now().toString(36).toUpperCase()}_${workerSlug}`;

    const wtdSnap = typeof activeCfg?.getWorkerWeekToDateApprovedPayoutSummary === 'function'
      ? await activeCfg.getWorkerWeekToDateApprovedPayoutSummary(freshWorker, workerName).catch(() => null)
      : null;
    const wtdLine = wtdSnap?.summaryLine
      ? `\n⚠️ *Already Approved Last 7d:* *${wtdSnap.summaryLine}*`
      : '';

    let deltaBlock = '';
    if (titanLoggedMaintHours !== null && Number.isFinite(Number(titanLoggedMaintHours)) && Number(titanLoggedMaintHours) > 0) {
      const tHrs = Number(Number(titanLoggedMaintHours).toFixed(2));
      const diff = Number((hours - tHrs).toFixed(2));
      const sign = diff >= 0 ? `+${diff}` : `${diff}`;
      deltaBlock = `\n📊 *Titan Pin-to-Sweep Span:* ${tHrs} hrs (Delta: ${sign} hrs)`;
    }

    const billItem = {
      workerId: freshWorker.id,
      workerName,
      vendorName,
      workerPhone,
      workerLanguage,
      hours,
      hourlyRate,
      subtotal: tax.subtotal,
      reimbursement: tax.reimbursement,
      reimbursementDescription: reimbSummary,
      bundledReceipts: workerReceipts,
      hstNumber: tax.hstNumber,
      hstAmount: tax.hstAmount,
      amount: tax.totalAmount,
      txnDate: weekEnding,
      description: `Weekly Hours (${weekEnding}): ${hours} hrs @ $${hourlyRate.toFixed(2)}/hr — ${workerName}`,
      docNumber: `WK-${weekEnding.slice(5).replace('-', '')}-${workerName.replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase()}`
    };

    const hoursBatch = {
      batchId,
      type: 'WEEKLY_HOURS',
      siteName: `Week Ending ${weekEnding}`,
      items: [billItem],
      createdAt: Date.now()
    };

    pendingPayoutBatches.set(batchId, hoursBatch);
    await persistStagedPayoutBatchToAirtable(activeCfg, hoursBatch);

    const hstCardBlock = tax.hasHst
      ? `\n🧾 *HST #:* ${tax.hstNumber}\n🍁 *Ontario HST (13%):* $${tax.hstAmount.toFixed(2)} CAD`
      : `\n🧾 *HST #:* Not Registered ($0.00 Tax)`;

    const reimbCardBlock = workerReceipts.length > 0
      ? `\n🧾 *Out-of-Pocket Receipts (${workerReceipts.length} — 100% Incl. HST):* $${tax.reimbursement.toFixed(2)} CAD\n` +
        workerReceipts.map(r => `  • #${r.expenseRef} ${r.vendorName}: $${r.totalAmount.toFixed(2)}${r.status === 'PENDING_PAYROLL' ? ' _(auto-bundled; tap Company Card above first if store account)_' : ' _(Approved)_'}`).join('\n')
      : '';

    const execCard = `⏱️ *TITAN OS | WEEKLY HOURS → QBO BILL*\n` +
                     `──────────────────────────────\n` +
                     `👤 *Worker:* ${workerName} (_${vendorName}_)\n` +
                     `🕒 *Reported Hours:* ${hours} hrs\n` +
                     `💵 *Hourly Rate:* $${hourlyRate.toFixed(2)}/hr${deltaBlock}${wtdLine}\n` +
                     `💬 *Raw Note:* "${sanitizeUtf8MojibakeText(String(rawMessage).slice(0, 90))}"\n` +
                     `──────────────────────────────\n` +
                     `💵 *Labor Subtotal:* $${tax.subtotal.toFixed(2)} CAD${hstCardBlock}${reimbCardBlock}\n` +
                     `💰 *Total Payout / QBO Bill:* *$${tax.totalAmount.toFixed(2)} CAD*\n` +
                     `Tap below to post Supplier Bill to QBO & send downloadable PDF voucher.`;

    const buttons = [
      { id: `QBO_POST_BILLS_${batchId}`, title: 'Post Bill to QBO' },
      { id: `QBO_SKIP_BILLS_${batchId}`, title: 'Hold / Skip' }
    ];

    for (const approverPhone of targetApprovers) {
      if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, approverPhone, {
          text: execCard,
          buttons,
          alertTitle: `Weekly Hours — ${workerName}`,
          alertDetails: `${hours} hrs ($${tax.totalAmount.toFixed(2)} CAD) — reply "Pending" to approve.`,
          requestedBy: workerName
        });
      } else if (typeof sendWhatsAppButtons === 'function') {
        await (sendWhatsAppButtons.length >= 4
          ? sendWhatsAppButtons(activeCfg, approverPhone, execCard, buttons)
          : sendWhatsAppButtons(approverPhone, execCard, buttons));
      } else if (typeof sendWhatsAppMessage === 'function') {
        await (sendWhatsAppMessage.length >= 3
          ? sendWhatsAppMessage(activeCfg, approverPhone, execCard)
          : sendWhatsAppMessage(approverPhone, execCard));
      }
    }

    return {
      batchId,
      totalAmount: tax.totalAmount,
      subtotal: tax.subtotal,
      reimbursement: tax.reimbursement,
      hstAmount: tax.hstAmount,
      hours,
      hourlyRate,
      routedTo: targetApprovers
    };
  } catch (err) {
    console.error('[stageWeeklyHoursPayout Error]:', err.message);
    return null;
  }
}
// === END OF FINANCE.JS CHUNK 4A OF 5 ===
// === START OF FINANCE.JS CHUNK 4B OF 5 ===
/**
 * Executes an approved single-worker or multi-worker QBO Payout Batch (`QBO_POST_BILLS_<ID>`):
 * - Enforces V6.5.7 Honest QBO Sync Header (`⚠️ TITAN OS | QBO SYNC SKIPPED — VOUCHER ISSUED` whenever
 *   QuickBooks skips or rejects a Bill, never falsely displaying `✅ QBO SUPPLIER BILLS`!).
 * - Still synthesizes and delivers the contractor's 1-page PDF Tax Voucher (`QBO Ledger Bill ID: N/A (QBO sync skipped)`),
 *   persists `[QBO_SYNC_SKIPPED_NEEDS_RETRY]` to Airtable `Daily Assignments`, and dispatches a 1-tap
 *   `🔄 Retry QBO Sync` button (`QBO_RETRY_SYNC_<KEY>`).
 */
async function executeApprovedQboPayoutBatch(config, batchId, dispatchTarget, sendWhatsAppMessage, airtableWriteWithAutoDrop = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  const sendBatchMsg = (target, text) => {
    if (typeof sendWhatsAppMessage === 'function') {
      return sendWhatsAppMessage.length >= 3
        ? sendWhatsAppMessage(activeCfg, target, text)
        : sendWhatsAppMessage(target, text);
    }
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') {
      return activeCfg.sendWhatsAppMessage.length >= 3
        ? activeCfg.sendWhatsAppMessage(activeCfg, target, text)
        : activeCfg.sendWhatsAppMessage(target, text);
    }
    return Promise.resolve(false);
  };

  try {
    pruneExpiredPayoutBatches();

    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendBatchMsg(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nApproving crew payouts and Supplier Bills requires the *Payroll* role pill in Airtable.`
      );
      return null;
    }

    const rawId = String(batchId || '').trim();
    const cleanId = rawId.replace(/^QBO_POST_BILLS_/, '').trim();
    const skipId = rawId.replace(/^QBO_SKIP_BILLS_/, '').trim();
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    if (rawId.startsWith('QBO_SKIP_BILLS_')) {
      let skippedBatch = pendingPayoutBatches.get(skipId);
      if (!skippedBatch) {
        await hydratePendingPayoutBatchesFromAirtable(activeCfg);
        skippedBatch = pendingPayoutBatches.get(skipId);
      }
      pendingPayoutBatches.delete(skipId);
      if (skippedBatch?.dailyAssignmentRecordId && typeof writer === 'function') {
        writer('Daily Assignments', {
          'Status': 'Cancelled',
          'Notes': `[PAYOUT_BATCH_SKIPPED #${skipId}] Held by Payroll on ${getTorontoFinanceDateIso()}.`
        }, skippedBatch.dailyAssignmentRecordId).catch(() => {});
      }
      await sendBatchMsg(dispatchTarget, `⏸️ Payout batch *#${skipId}* held — no Bill posted to QuickBooks and no PDF voucher sent.`);
      return { skipped: true };
    }

    let batch = pendingPayoutBatches.get(cleanId);
    if (!batch) {
      await hydratePendingPayoutBatchesFromAirtable(activeCfg);
      batch = pendingPayoutBatches.get(cleanId);
    }

    if (!batch) {
      await sendBatchMsg(dispatchTarget, `⚠️ Payout batch *#${cleanId}* already processed or expired.`);
      return null;
    }

    pendingPayoutBatches.delete(cleanId);

    await hydratePendingReceiptsFromAirtable(activeCfg, null, { useWarmWorkerCache: true });
    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);

    await sendBatchMsg(
      dispatchTarget,
      `⏳ Processing ${batch.items.length} Supplier Bill(s) in QuickBooks & generating PDF tax voucher(s)...`
    );

    const successes = [];
    const failures = [];
    const retryButtons = [];
    let pdfsDelivered = 0;
    let qboPdfsAttached = 0;
    let totalPosted = 0;
    let totalApprovedAll = 0;
    let anyInteracAlreadySent = false;

    for (const item of batch.items) {
      const freshW = resolveFreshWorkerRecord(liveWorkers, null, item.workerId, item.workerName, item.vendorName, item.workerPhone);
      if (freshW?.fields) {
        const liveHst = normalizeHstNumber(freshW.fields['HST Number']);
        if (liveHst) item.hstNumber = liveHst;
        if (freshW.fields['QBO Vendor Name']) item.vendorName = sanitizeUtf8MojibakeText(String(freshW.fields['QBO Vendor Name']).trim());
        if (freshW.fields['WhatsApp Number']) item.workerPhone = String(freshW.fields['WhatsApp Number']).trim();
        item.workerLanguage = resolveWorkerPreferredLanguage(activeCfg, freshW, item.workerPhone);
      }

      const activeReceipts = await getStagedReimbursableReceiptsForWorker(
        activeCfg,
        freshW,
        item.workerName,
        item.workerPhone
      );

      const finalReimb = Number(activeReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
      const finalReimbDesc = activeReceipts.length > 0
        ? `Receipts (${activeReceipts.map(r => `${r.vendorName} $${r.totalAmount.toFixed(2)}`).join(', ')})`
        : '';
      const recomputedTax = computeSubcontractorTaxBreakdown(item.subtotal, item.hstNumber, finalReimb);
      const itemTxnDate = (item.txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(item.txnDate)))
        ? String(item.txnDate)
        : getTorontoFinanceDateIso();

      item.bundledReceipts = activeReceipts;
      item.hstNumber = recomputedTax.hstNumber;
      item.hstAmount = recomputedTax.hstAmount;
      item.reimbursement = recomputedTax.reimbursement;
      item.reimbursementDescription = finalReimbDesc;
      item.amount = recomputedTax.totalAmount;
      item.txnDate = itemTxnDate;
      totalApprovedAll = Number((totalApprovedAll + item.amount).toFixed(2));
      if (item.interacAlreadySent) anyInteracAlreadySent = true;

      const billMemo = `Titan OS Approved Payout (${batch.siteName}) — ${item.workerName}`;
      const res = await createQboVendorBill(activeCfg, {
        vendorName: item.vendorName,
        workerPhone: item.workerPhone,
        amount: item.amount,
        subtotal: item.subtotal,
        reimbursement: item.reimbursement,
        reimbursementDescription: item.reimbursementDescription,
        hstNumber: item.hstNumber,
        hstAmount: item.hstAmount,
        description: item.description,
        memo: billMemo,
        txnDate: itemTxnDate,
        docNumber: item.docNumber,
        interacAlreadySent: Boolean(item.interacAlreadySent),
        interacSentAmountCad: item.interacSentAmountCad ?? null
      });

      const hasConfirmedQbo = Boolean(res.ok && isConfirmedQboNumericBillId(res.billId));

      for (const r of activeReceipts) {
        r.settledInBillId = hasConfirmedQbo ? res.billId : (item.docNumber || batch.batchId);
        r.status = 'SETTLED';
        pendingReceiptsById.delete(r.receiptId);
        if (r.dailyAssignmentRecordId && typeof writer === 'function') {
          const rcptNote = hasConfirmedQbo
            ? `[RECEIPT REIMBURSED ON BILL #${res.docNumber}] ${r.submitterName}: $${r.totalAmount.toFixed(2)} CAD (100% incl. HST) at ${r.vendorName} — QBO Bill ID #${res.billId}.`
            : `[RECEIPT REIMBURSED ON VOUCHER #${item.docNumber || batch.batchId}] [QBO_SYNC_SKIPPED_NEEDS_RETRY] ${r.submitterName}: $${r.totalAmount.toFixed(2)} CAD (100% incl. HST) at ${r.vendorName}.`;
          writer('Daily Assignments', {
            'Status': 'Complete',
            'Notes': rcptNote
          }, r.dailyAssignmentRecordId).catch(() => {});
        }
      }

      if (hasConfirmedQbo) {
        totalPosted = Number((totalPosted + res.amount).toFixed(2));
        recordFinanceMetric('payroll_vouchers_issued', 1);
        if (activeReceipts.length > 0) {
          recordFinanceMetric('receipts_triaged', activeReceipts.length);
        }

        const voucherOutcome = await generateAndDispatchWorkerPdfVoucher(
          activeCfg,
          item,
          res,
          batch,
          sendBatchMsg,
          dispatchTarget
        );
        if (voucherOutcome.whatsappSent || voucherOutcome.coldTemplateQueued || voucherOutcome.deliveredToPayrollCopy) pdfsDelivered++;
        if (voucherOutcome.qboAttached) qboPdfsAttached++;

        recordSettledBookkeepingEvent({
          kind: 'SUBCONTRACTOR_BILL',
          docNumber: res.docNumber,
          qboBillId: res.billId,
          workerName: item.workerName,
          vendorName: res.vendorName,
          subtotal: res.subtotal,
          hstAmount: res.hstAmount,
          hstNumber: res.hstNumber,
          reimbursement: res.reimbursement,
          totalAmount: res.amount,
          txnDate: itemTxnDate,
          context: batch.siteName
        });

        const hstTag = res.hstNumber ? ` [HST #${res.hstNumber}: $${res.hstAmount.toFixed(2)}]` : '';
        const reimbTag = res.reimbursement > 0 ? ` [+$${res.reimbursement.toFixed(2)} Receipts]` : '';
        const badges = [
          voucherOutcome.whatsappSent
            ? '📄 PDF→Crew'
            : (voucherOutcome.coldTemplateQueued ? '📲 Link+AutoPDF→Crew' : (voucherOutcome.deliveredToPayrollCopy ? '📄 PDF→Payroll' : null)),
          voucherOutcome.qboAttached ? '📎 PDF→QBO' : null,
          voucherOutcome.receiptPhotosAttached > 0 ? `📸 ${voucherOutcome.receiptPhotosAttached} Rcpt→QBO` : null
        ].filter(Boolean).join(', ');

        successes.push(
          `• *${res.vendorName}*: $${res.amount.toFixed(2)}${hstTag}${reimbTag} (Bill #${res.docNumber} | ID #${res.billId} → _${res.accountName}_)${badges ? ` [${badges}]` : ''}`
        );
      } else {
        const fallbackDoc = item.docNumber || `VCH-${itemTxnDate.slice(5).replace('-', '')}`;
        const skipErr = res.error || getLastQboFaultSummary() || 'QuickBooks Bill sync skipped';
        recordFinanceMetric('qbo_sync_skips', 1, `${fallbackDoc}: ${String(skipErr).slice(0, 90)}`);

        // Still synthesize & deliver the contractor's PDF voucher with `QBO Ledger Bill ID: N/A (QBO sync skipped)`!
        const skippedVoucherOutcome = await generateAndDispatchWorkerPdfVoucher(
          activeCfg,
          item,
          {
            ok: false,
            billId: null,
            docNumber: fallbackDoc,
            vendorName: item.vendorName,
            subtotal: item.subtotal,
            reimbursement: item.reimbursement,
            hstNumber: item.hstNumber,
            hstAmount: item.hstAmount,
            amount: item.amount,
            txnDate: itemTxnDate,
            interacAlreadySent: Boolean(item.interacAlreadySent),
            interacSentAmountCad: item.interacSentAmountCad ?? null
          },
          batch,
          sendBatchMsg,
          dispatchTarget
        );
        if (skippedVoucherOutcome.whatsappSent || skippedVoucherOutcome.coldTemplateQueued || skippedVoucherOutcome.deliveredToPayrollCopy) {
          pdfsDelivered++;
        }

        const retryKey = stageQboRetryVoucherOnConfig(activeCfg, {
          docNumber: fallbackDoc,
          vendorName: item.vendorName,
          workerName: item.workerName,
          workerPhone: item.workerPhone,
          workerLanguage: item.workerLanguage,
          workerId: item.workerId || null,
          subtotal: item.subtotal,
          reimbursement: item.reimbursement,
          reimbursementDescription: item.reimbursementDescription,
          hstNumber: item.hstNumber,
          hstAmount: item.hstAmount,
          amount: item.amount,
          description: item.description,
          memo: billMemo,
          txnDate: itemTxnDate,
          siteOrContext: batch.siteName,
          interacAlreadySent: Boolean(item.interacAlreadySent),
          interacSentAmountCad: item.interacSentAmountCad ?? null,
          dailyAssignmentRecordId: batch.dailyAssignmentRecordId || null,
          errorReason: skipErr
        });

        if (retryKey && retryButtons.length < 3) {
          retryButtons.push({
            id: `QBO_RETRY_SYNC_${retryKey}`,
            title: retryButtons.length === 0 ? '🔄 Retry QBO Sync' : `🔄 Retry ${fallbackDoc.slice(0, 11)}`
          });
        }

        failures.push(
          `• *${item.vendorName}* (\`#${fallbackDoc}\` — *$${item.amount.toFixed(2)} CAD*): \`N/A (QBO sync skipped)\` — ${skipErr}`
        );
      }
    }

    if (batch.dailyAssignmentRecordId && typeof writer === 'function') {
      if (failures.length === 0) {
        writer('Daily Assignments', {
          'Status': 'Complete',
          'Notes': `[PAYROLL APPROVED — PAYOUT_BATCH_POSTED #${batch.batchId}] Total Approved: $${totalPosted.toFixed(2)} CAD posted to QBO AP (${batch.siteName}).`
        }, batch.dailyAssignmentRecordId).catch(() => {});
      } else {
        const primary = batch.items[0] || {};
        const pDoc = primary.docNumber || batch.batchId;
        const pDate = primary.txnDate || getTorontoFinanceDateIso();
        writer('Daily Assignments', {
          'Status': 'Complete',
          'Notes': (
            `[PAYROLL APPROVED — VOUCHER #${pDoc}] [QBO_SYNC_SKIPPED_NEEDS_RETRY] ` +
            `Voucher #: ${pDoc} | TxnDate: ${pDate} | Worker: ${primary.workerName || 'Contractor'} | Vendor: ${primary.vendorName || primary.workerName || 'Contractor'} | ` +
            `Scope: ${primary.description || batch.siteName} | Subtotal: $${Number(primary.subtotal || 0).toFixed(2)} | ` +
            `HST: $${Number(primary.hstAmount || 0).toFixed(2)}${primary.hstNumber ? ` (${primary.hstNumber})` : ''} | ` +
            `Receipts: $${Number(primary.reimbursement || 0).toFixed(2)} | Total Approved: $${totalApprovedAll.toFixed(2)} CAD | ` +
            `QBO Sync Skipped (${failures.join('; ').slice(0, 220)})`
          )
        }, batch.dailyAssignmentRecordId).catch(() => {});
      }
    }

    const headerBanner = failures.length === 0
      ? `✅ *TITAN OS | QBO SUPPLIER BILLS & PDF VOUCHERS*`
      : (successes.length > 0
          ? `⚠️ *TITAN OS | PARTIAL QBO SYNC — VOUCHERS ISSUED*`
          : `⚠️ *TITAN OS | QBO SYNC SKIPPED — VOUCHER ISSUED*`);

    const settlementFooter = anyInteracAlreadySent
      ? `🔒 *SETTLEMENT STATUS:* Interac e-Transfer Already Sent — *DO NOT RE-PAY*`
      : `Ready to match against your e-transfer(s).`;

    let summary = `${headerBanner}\n` +
                  `──────────────────────────────\n` +
                  `📋 *Context:* ${batch.siteName}\n` +
                  (successes.length > 0 ? `${successes.join('\n')}\n` : '');

    if (failures.length > 0) {
      summary += `──────────────────────────────\n` +
                 `⚠️ *QBO Sync Skipped (PDF Voucher Still Issued w/ N/A Bill ID):*\n${failures.join('\n')}\n` +
                 `──────────────────────────────\n` +
                 `💰 *Total Approved:* $${totalApprovedAll.toFixed(2)} CAD _(Posted to QBO AP: $${totalPosted.toFixed(2)} CAD)_\n` +
                 `📄 *PDF Tax Vouchers Delivered / Queued:* ${pdfsDelivered}/${batch.items.length}\n` +
                 `${settlementFooter}\n` +
                 `_Tap Retry QBO Sync below (or run \`/resync-qbo\`) to post skipped Supplier Bill(s) into QuickBooks._`;
    } else {
      summary += `──────────────────────────────\n` +
                 `💰 *Total Posted to QBO AP:* $${totalPosted.toFixed(2)} CAD\n` +
                 `📄 *PDF Tax Vouchers Delivered / Queued:* ${pdfsDelivered}/${successes.length}\n` +
                 `📎 *PDFs Attached Inside QBO:* ${qboPdfsAttached}/${successes.length}\n` +
                 `${settlementFooter}`;
    }

    if (retryButtons.length > 0 && typeof activeCfg?.sendWhatsAppButtons === 'function') {
      await (activeCfg.sendWhatsAppButtons.length >= 4
        ? activeCfg.sendWhatsAppButtons(activeCfg, dispatchTarget, summary, retryButtons)
        : activeCfg.sendWhatsAppButtons(dispatchTarget, summary, retryButtons));
    } else {
      await sendBatchMsg(dispatchTarget, summary);
    }

    return { successes, failures, pdfsDelivered, qboPdfsAttached, totalPosted, totalApprovedAll };
  } catch (err) {
    console.error('[executeApprovedQboPayoutBatch Error]:', err.message);
    await sendBatchMsg(dispatchTarget, `⚠️ Error posting Supplier Bills to QuickBooks: ${err.message}`);
    return null;
  }
}

async function amendSubcontractorBillHst(config, rawQueryText, dispatchTarget, rawSendWhatsAppMessage) {
  const activeCfg = captureFinanceConfig(config) || config;
  const sendWhatsAppMessage = (target, text) => {
    if (typeof rawSendWhatsAppMessage === 'function') {
      return rawSendWhatsAppMessage.length >= 3
        ? rawSendWhatsAppMessage(activeCfg, target, text)
        : rawSendWhatsAppMessage(target, text);
    }
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') {
      return activeCfg.sendWhatsAppMessage.length >= 3
        ? activeCfg.sendWhatsAppMessage(activeCfg, target, text)
        : activeCfg.sendWhatsAppMessage(target, text);
    }
    return Promise.resolve(false);
  };
  try {
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendWhatsAppMessage(dispatchTarget, `🔒 *Payroll Access Restricted*\nAmending QBO Supplier Bills requires the *Payroll* role pill.`);
      return null;
    }

    const cleanArg = String(rawQueryText || '')
      .replace(/^\/?(?:amend-hst|fix-hst|add-hst)\s*/i, '')
      .trim();

    if (!cleanArg) {
      await sendWhatsAppMessage(
        dispatchTarget,
        `🧾 Specify the Voucher #, QBO Bill ID, or Worker name—for example:\n\`/amend-hst WK-1204-OLI\` or \`/amend-hst 14878\` or \`/amend-hst Oli\``
      );
      return null;
    }

    await sendWhatsAppMessage(dispatchTarget, `⏳ Refreshing live Airtable Workers & looking up QBO Bill for *"${cleanArg}"*...`);

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);
    const argLower = cleanArg.toLowerCase();

    let matchedWorker = liveWorkers.find(w => {
      const full = String(w?.fields?.['Full Name'] || '').trim().toLowerCase();
      const vend = String(w?.fields?.['QBO Vendor Name'] || '').trim().toLowerCase();
      return (full && (argLower === full || argLower.includes(full))) ||
             (vend && (argLower === vend || argLower.includes(vend)));
    }) || null;

    if (!matchedWorker && typeof activeCfg?.findMatchingWorkerByFuzzyName === 'function') {
      matchedWorker = activeCfg.findMatchingWorkerByFuzzyName(liveWorkers, cleanArg);
    }

    let existingBill = null;

    if (/^\d+$/.test(cleanArg)) {
      const byIdRes = await qboApiRequest(activeCfg, `select * from Bill where Id = '${cleanArg}' MAXRESULTS 1`);
      existingBill = byIdRes?.QueryResponse?.Bill?.[0] || null;
    }

    if (!existingBill) {
      const escapedDoc = cleanArg.replace(/'/g, "\\'");
      const byDocRes = await qboApiRequest(activeCfg, `select * from Bill where DocNumber = '${escapedDoc}' orderby TxnDate desc MAXRESULTS 1`);
      existingBill = byDocRes?.QueryResponse?.Bill?.[0] || null;
    }

    if (!existingBill && matchedWorker) {
      const vName = String(matchedWorker.fields?.['QBO Vendor Name'] || matchedWorker.fields?.['Full Name'] || '').trim();
      const vendorRef = await findOrCreateQboVendor(
        activeCfg,
        vName,
        matchedWorker.fields?.['WhatsApp Number'] || null,
        matchedWorker.fields?.['HST Number'] || null
      );
      if (vendorRef?.value) {
        const recentRes = await qboApiRequest(
          activeCfg,
          `select * from Bill where VendorRef = '${vendorRef.value}' ORDERBY Metadata.CreateTime DESC MAXRESULTS 1`
        );
        existingBill = recentRes?.QueryResponse?.Bill?.[0] || null;
      }
    }

    if (!existingBill) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Could not locate a QBO Supplier Bill matching *"${cleanArg}"*.`);
      return null;
    }

    if (!matchedWorker) {
      const billVendorName = String(existingBill.VendorRef?.name || '').trim();
      matchedWorker = resolveFreshWorkerRecord(liveWorkers, null, null, billVendorName, billVendorName, '');
    }

    const rawHst = matchedWorker?.fields?.['HST Number'] || null;
    const cleanHst = normalizeHstNumber(rawHst);
    if (!cleanHst) {
      await sendWhatsAppMessage(
        dispatchTarget,
        `⚠️ Found QBO Bill *#${existingBill.DocNumber || existingBill.Id}* (${existingBill.VendorRef?.name || 'Vendor'}), ` +
        `but \`HST Number\` is still blank on Airtable \`Workers\`. Add the HST Number in Airtable and run \`/amend-hst ${existingBill.DocNumber || existingBill.Id}\` again.`
      );
      return null;
    }

    if (existingBill.VendorRef?.name) {
      await findOrCreateQboVendor(
        activeCfg,
        existingBill.VendorRef.name,
        matchedWorker?.fields?.['WhatsApp Number'] || null,
        cleanHst
      ).catch(() => {});
    }

    const lines = Array.isArray(existingBill.Line)
      ? existingBill.Line.filter(l => l.DetailType === 'AccountBasedExpenseLineDetail')
      : [];

    let laborSubtotal = 0;
    let reimbSubtotal = 0;
    let primaryDesc = '';
    let reimbDesc = '';

    for (const ln of lines) {
      const desc = String(ln.Description || '');
      const amt = Number(parseFloat(ln.Amount || 0).toFixed(2));
      if (/reimburs|receipt|pass-through/i.test(desc)) {
        reimbSubtotal = Number((reimbSubtotal + amt).toFixed(2));
        if (!reimbDesc) reimbDesc = desc;
      } else {
        laborSubtotal = Number((laborSubtotal + amt).toFixed(2));
        if (!primaryDesc) primaryDesc = desc;
      }
    }

    if (laborSubtotal <= 0) {
      laborSubtotal = Number(Math.max(0, parseFloat(existingBill.TotalAmt || 0) - reimbSubtotal).toFixed(2));
    }

    const tax = computeSubcontractorTaxBreakdown(laborSubtotal, cleanHst, reimbSubtotal);
    const prevTotal = Number(parseFloat(existingBill.TotalAmt || 0).toFixed(2));
    const hstDeltaToTransfer = Number(Math.max(0, tax.totalAmount - prevTotal).toFixed(2));

    const hstTaxCodeRef = await resolveQboTaxCode(activeCfg, true);
    const exemptTaxCodeRef = await resolveQboTaxCode(activeCfg, false);

    const updatedLines = lines.map((ln, idx) => {
      const desc = String(ln.Description || '');
      const isReimb = /reimburs|receipt|pass-through/i.test(desc);
      return {
        Id: ln.Id || String(idx + 1),
        Amount: Number(parseFloat(ln.Amount || 0).toFixed(2)),
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: desc,
        AccountBasedExpenseLineDetail: {
          ...(ln.AccountBasedExpenseLineDetail || {}),
          TaxCodeRef: { value: String(isReimb ? exemptTaxCodeRef.value : hstTaxCodeRef.value) }
        }
      };
    });

    const baseMemo = String(existingBill.PrivateNote || primaryDesc || 'Titan OS Amended Payout')
      .replace(/\s*\|\s*HST:\s*Not Registered(?:\s*\/\s*Exempt|\s*\(Exempt\))?/gi, '')
      .replace(/\s*\|\s*Amended w\/ CRA HST #:.*$/gi, '')
      .trim();
    const updatedMemo = `${baseMemo} | Amended w/ CRA HST #: ${cleanHst} (13% HST: $${tax.hstAmount.toFixed(2)})`;

    const updatePayload = {
      Id: String(existingBill.Id),
      SyncToken: String(existingBill.SyncToken || '0'),
      VendorRef: existingBill.VendorRef,
      TxnDate: existingBill.TxnDate,
      DocNumber: existingBill.DocNumber,
      GlobalTaxCalculation: 'TaxExcluded',
      TxnTaxDetail: { TotalTax: tax.hstAmount },
      PrivateNote: updatedMemo,
      Line: updatedLines
    };

    let updatedRes = await qboApiRequest(activeCfg, '/bill', 'POST', updatePayload);
    if (!updatedRes?.Bill) {
      const autoTaxPayload = { ...updatePayload };
      delete autoTaxPayload.TxnTaxDetail;
      updatedRes = await qboApiRequest(activeCfg, '/bill', 'POST', autoTaxPayload);
    }

    if (!updatedRes?.Bill) {
      const faultReason = getLastQboFaultSummary();
      recordFinanceMetric('qbo_sync_skips', 1, `Amend #${existingBill.DocNumber || existingBill.Id}: ${faultReason || 'Rejected'}`);
      await sendWhatsAppMessage(
        dispatchTarget,
        `⚠️ QuickBooks rejected updating Bill #${existingBill.DocNumber || existingBill.Id}${faultReason ? ` (${faultReason})` : ''}.`
      );
      return null;
    }

    const finalBill = updatedRes.Bill;
    const finalTotal = finalBill.TotalAmt ? Number(parseFloat(finalBill.TotalAmt).toFixed(2)) : tax.totalAmount;

    const workerName = sanitizeUtf8MojibakeText(String(matchedWorker?.fields?.['Full Name'] || finalBill.VendorRef?.name || 'Contractor').trim());
    const workerPhone = String(matchedWorker?.fields?.['WhatsApp Number'] || '').trim();
    const workerLanguage = resolveWorkerPreferredLanguage(activeCfg, matchedWorker, workerPhone);
    const hrsMatch = primaryDesc.match(/(\d+(?:\.\d+)?)\s*hrs\s*@\s*\$?(\d+(?:\.\d+)?)/i);

    const voucherItem = {
      workerId: matchedWorker?.id || null,
      workerName,
      vendorName: sanitizeUtf8MojibakeText(String(finalBill.VendorRef?.name || workerName).trim()),
      workerPhone,
      workerLanguage,
      hours: hrsMatch ? parseFloat(hrsMatch[1]) : null,
      hourlyRate: hrsMatch ? parseFloat(hrsMatch[2]) : null,
      subtotal: tax.subtotal,
      reimbursement: tax.reimbursement,
      reimbursementDescription: reimbDesc,
      hstNumber: cleanHst,
      hstAmount: tax.hstAmount,
      amount: finalTotal,
      txnDate: finalBill.TxnDate || getTorontoFinanceDateIso(),
      description: primaryDesc || `Subcontractor Services — ${workerName}`
    };

    const billResultObj = {
      ok: true,
      alreadyExisted: false,
      forceReattachPdf: true,
      isAmended: true,
      billId: String(finalBill.Id),
      docNumber: finalBill.DocNumber || String(finalBill.Id),
      vendorName: voucherItem.vendorName,
      subtotal: tax.subtotal,
      reimbursement: tax.reimbursement,
      hstNumber: cleanHst,
      hstAmount: tax.hstAmount,
      amount: finalTotal,
      txnDate: voucherItem.txnDate
    };

    const voucherOutcome = await generateAndDispatchWorkerPdfVoucher(
      activeCfg,
      voucherItem,
      billResultObj,
      { siteName: `Week Ending ${finalBill.TxnDate || getTorontoFinanceDateIso()}` },
      sendWhatsAppMessage,
      dispatchTarget
    );

    recordSettledBookkeepingEvent({
      kind: 'SUBCONTRACTOR_BILL',
      docNumber: billResultObj.docNumber,
      qboBillId: String(finalBill.Id),
      workerName,
      vendorName: voucherItem.vendorName,
      subtotal: tax.subtotal,
      hstAmount: tax.hstAmount,
      hstNumber: cleanHst,
      reimbursement: tax.reimbursement,
      totalAmount: finalTotal,
      txnDate: voucherItem.txnDate,
      context: 'Amended w/ HST'
    });

    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric('admin_hours_eliminated');
    }

    const deltaLine = hstDeltaToTransfer > 0
      ? `\n💸 *Remaining HST Top-Up to e-Transfer:* *$${hstDeltaToTransfer.toFixed(2)} CAD*`
      : `\n✅ *Already at Full HST Total:* *$${finalTotal.toFixed(2)} CAD*`;

    const deliveryStatusText = voucherOutcome.whatsappSent
      ? 'Delivered directly on WhatsApp (+ Payroll Copy)'
      : (voucherOutcome.coldTemplateQueued
          ? `Sent Vault link via Utility template + queued PDF auto-drop on reply (+ backup copy here)`
          : (voucherOutcome.deliveredToPayrollCopy
              ? `Sent PDF to your chat (24h window closed for ${workerName} — forward in 1 tap)`
              : (voucherOutcome.signedVaultUrl ? `Vault Link Ready: ${voucherOutcome.signedVaultUrl}` : 'Pending')));

    await sendWhatsAppMessage(
      dispatchTarget,
      `✅ *TITAN OS | QBO BILL & PDF VOUCHER AMENDED WITH HST*\n` +
      `──────────────────────────────\n` +
      `👤 *Contractor:* ${voucherItem.vendorName} (${workerName})\n` +
      `📄 *Voucher / QBO Bill:* #${billResultObj.docNumber} (ID #${finalBill.Id})\n` +
      `🧾 *CRA HST #:* ${cleanHst}\n` +
      `💵 *Services Subtotal:* $${tax.subtotal.toFixed(2)} CAD\n` +
      `🍁 *13% Ontario HST Added:* *$${tax.hstAmount.toFixed(2)} CAD*\n` +
      `💰 *Updated Bill Total:* *$${finalTotal.toFixed(2)} CAD* _(was $${prevTotal.toFixed(2)})_${deltaLine}\n` +
      `──────────────────────────────\n` +
      `📎 *Revised PDF Attached to QBO:* ${voucherOutcome.qboAttached ? 'Yes' : 'No'}\n` +
      `📲 *Revised PDF Voucher:* ${deliveryStatusText}`
    );

    return { ok: true, billId: finalBill.Id, hstAmount: tax.hstAmount, finalTotal, hstDeltaToTransfer };
  } catch (err) {
    console.error('[amendSubcontractorBillHst Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error amending QBO Bill with HST: ${err.message}`);
    return null;
  }
}

// ====================================================================
// 3C. SETTLED T-7 SATURDAY-TO-FRIDAY BOOKKEEPING DIGEST & 780-CHAR COLD PACKER (VANESSA — V6.5.7)
// ====================================================================

/**
 * Resolves the closed, bank-feed-settled Saturday-through-Friday payout window in `America/Toronto`
 * (Entry #190):
 * - On Friday (4:00 PM EST automated cron), `daysSinceFriday === 0` -> returns `T-13` (Saturday)
 *   through `T-7` (prior Friday), matching settled bank feeds rather than Friday's still-in-flight transfers.
 * - On Saturday/Sunday (`daysSinceFriday` 1..2), keeps that same settled `Saturday..Friday` window.
 * - On Monday..Thursday (`daysSinceFriday` 3..6), advances to last week's closed `Saturday..Friday` cycle.
 */
function resolveSettledSaturdayToFridayWindow(anchorTorontoIso = null) {
  const todayIso = (anchorTorontoIso && /^\d{4}-\d{2}-\d{2}$/.test(String(anchorTorontoIso)))
    ? String(anchorTorontoIso)
    : getTorontoFinanceDateIso();
  const [y, m, d] = todayIso.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun..5=Fri..6=Sat
  const daysSinceFriday = (dow - 5 + 7) % 7;
  const daysToSettledFriday = daysSinceFriday < 3 ? (daysSinceFriday + 7) : daysSinceFriday;
  const endIso = getTorontoFinanceDateOffsetIso(-daysToSettledFriday, todayIso);
  const startIso = getTorontoFinanceDateOffsetIso(-6, endIso);
  return { todayIso, startIso, endIso };
}

async function buildWeeklyBookkeepingDigest(config, lookbackDays = 7, opts = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  pruneExpiredPendingReceipts();
  await hydratePendingReceiptsFromAirtable(activeCfg, null, { useWarmWorkerCache: true });

  const todayIso = getTorontoFinanceDateIso();
  const useRolling = opts.rollingLookback === true || (Number(lookbackDays) > 0 && Number(lookbackDays) !== 7);
  const settledWin = resolveSettledSaturdayToFridayWindow(todayIso);
  const startIso = useRolling
    ? getTorontoFinanceDateOffsetIso(-Math.max(1, Number(lookbackDays || 7)), todayIso)
    : settledWin.startIso;
  const endIso = useRolling ? todayIso : settledWin.endIso;

  const billsByKey = new Map();
  const purchasesByKey = new Map();
  const rentReceiptsByKey = new Map();
  let inFlightCurrentWeekBillsCount = 0;
  let inFlightCurrentWeekBillsTotal = 0;

  for (const e of settledWeeklyEvents) {
    const evDate = String(e.txnDate || e.recordedDate || '');
    if (evDate && (evDate < startIso || evDate > endIso)) {
      if (!useRolling && e.kind === 'SUBCONTRACTOR_BILL' && evDate > endIso) {
        inFlightCurrentWeekBillsCount++;
        inFlightCurrentWeekBillsTotal = Number((inFlightCurrentWeekBillsTotal + (Number(e.totalAmount) || 0)).toFixed(2));
      }
      continue;
    }
    if (e.kind === 'SUBCONTRACTOR_BILL') {
      billsByKey.set(String(e.qboBillId || e.docNumber), e);
    } else if (e.kind === 'COMPANY_CARD_RECEIPT') {
      purchasesByKey.set(String(e.qboTxnId || e.expenseRef), e);
    } else if (e.kind === 'RENT_SALES_RECEIPT') {
      rentReceiptsByKey.set(String(e.qboSalesReceiptId || e.voucherNumber), e);
    }
  }

  try {
    await syncQboCredentialsFromSupabase(activeCfg);

    const [liveBillsRes, livePurchasesRes, liveSalesReceiptsRes] = await Promise.all([
      qboApiRequest(activeCfg, `select * from Bill where TxnDate >= '${startIso}' MAXRESULTS 150`),
      qboApiRequest(activeCfg, `select * from Purchase where TxnDate >= '${startIso}' MAXRESULTS 150`),
      qboApiRequest(activeCfg, `select * from SalesReceipt where TxnDate >= '${startIso}' MAXRESULTS 60`)
    ]);

    let seenInFlightQboIds = new Set();
    const qboBills = liveBillsRes?.QueryResponse?.Bill || [];
    for (const b of qboBills) {
      const bDate = String(b.TxnDate || '');
      const idStr = String(b.Id);
      const totalAmt = Number(parseFloat(b.TotalAmt || 0).toFixed(2));

      if (!useRolling && bDate && bDate > endIso) {
        if (!seenInFlightQboIds.has(idStr)) {
          seenInFlightQboIds.add(idStr);
        }
        continue;
      }
      if (bDate && bDate < startIso) continue;

      const hstAmt = Number(parseFloat(b.TxnTaxDetail?.TotalTax || 0).toFixed(2));
      let reimbAmt = 0;
      for (const ln of (b.Line || [])) {
        if (/reimburs|receipt|pass-through/i.test(String(ln.Description || ''))) {
          reimbAmt = Number((reimbAmt + (parseFloat(ln.Amount) || 0)).toFixed(2));
        }
      }
      billsByKey.set(idStr, {
        kind: 'SUBCONTRACTOR_BILL',
        qboBillId: idStr,
        docNumber: b.DocNumber || idStr,
        vendorName: b.VendorRef?.name || 'Supplier',
        totalAmount: totalAmt,
        hstAmount: hstAmt,
        reimbursement: reimbAmt,
        txnDate: bDate
      });
    }

    if (!useRolling && seenInFlightQboIds.size > 0) {
      inFlightCurrentWeekBillsCount = seenInFlightQboIds.size;
      inFlightCurrentWeekBillsTotal = Number(
        qboBills
          .filter(b => b?.TxnDate && String(b.TxnDate) > endIso)
          .reduce((s, b) => s + (parseFloat(b.TotalAmt || 0) || 0), 0)
          .toFixed(2)
      );
    }

    const qboPurchases = livePurchasesRes?.QueryResponse?.Purchase || [];
    for (const p of qboPurchases) {
      if (!/Titan OS/i.test(String(p.PrivateNote || ''))) continue;
      const pDate = String(p.TxnDate || '');
      if (pDate && (pDate < startIso || pDate > endIso)) continue;
      const idStr = String(p.Id);
      if (!purchasesByKey.has(idStr)) {
        const firstLine = Array.isArray(p.Line) ? p.Line[0] : null;
        purchasesByKey.set(idStr, {
          kind: 'COMPANY_CARD_RECEIPT',
          qboTxnId: idStr,
          expenseRef: idStr,
          submitterName: 'Crew',
          vendorName: p.EntityRef?.name || 'Merchant',
          totalAmount: Number(parseFloat(p.TotalAmt || 0).toFixed(2)),
          currencyCode: p.CurrencyRef?.value || 'CAD',
          accountName: firstLine?.AccountBasedExpenseLineDetail?.AccountRef?.name || 'Expenses',
          txnDate: pDate
        });
      }
    }

    const qboSalesReceipts = liveSalesReceiptsRes?.QueryResponse?.SalesReceipt || [];
    for (const sr of qboSalesReceipts) {
      if (!/Titan OS Rent/i.test(String(sr.PrivateNote || ''))) continue;
      const srDate = String(sr.TxnDate || '');
      if (srDate && (srDate < startIso || srDate > endIso)) continue;
      const idStr = String(sr.Id);
      if (!rentReceiptsByKey.has(idStr)) {
        rentReceiptsByKey.set(idStr, {
          kind: 'RENT_SALES_RECEIPT',
          qboSalesReceiptId: idStr,
          voucherNumber: sr.PaymentRefNum || sr.DocNumber || idStr,
          tenantName: sr.CustomerRef?.name || 'Tenant',
          totalAmount: Number(parseFloat(sr.TotalAmt || 0).toFixed(2)),
          txnDate: srDate
        });
      }
    }
  } catch (qboDigestErr) {
    console.warn('[Bookkeeping Digest Live QBO Hydrate Warning]:', qboDigestErr.message);
  }

  const bills = Array.from(billsByKey.values());
  const companyReceipts = Array.from(purchasesByKey.values());
  const rentReceipts = Array.from(rentReceiptsByKey.values());
  const openReceipts = Array.from(pendingReceiptsById.values()).filter(r => r && !r.settledInBillId && Number(r.totalAmount) > 0);
  const pendingQboRetriesCount = typeof activeCfg?.getQboRetryVoucherMap === 'function'
    ? (activeCfg.getQboRetryVoucherMap()?.size || 0)
    : 0;

  const totalApPosted = Number(bills.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0).toFixed(2));
  const totalReimbPosted = Number(bills.reduce((s, b) => s + (Number(b.reimbursement) || 0), 0).toFixed(2));
  const totalHstOnBills = Number(bills.reduce((s, b) => s + (Number(b.hstAmount) || 0), 0).toFixed(2));
  const totalCompanyCard = Number(companyReceipts.reduce((s, c) => s + (Number(c.totalAmount) || 0), 0).toFixed(2));
  const totalRentCollected = Number(rentReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));

  const periodLabel = useRolling
    ? `Rolling ${Math.max(1, Number(lookbackDays || 7))}d (${startIso} → ${endIso})`
    : `Settled Sat–Fri Cycle (${startIso} → ${endIso})`;

  const billLines = bills.length > 0
    ? bills.map(b => {
        const docStr = String(b.docNumber || '');
        const isImmediate = /^RMB-/i.test(docStr);
        const isReclassLabor = /^LABOR-/i.test(docStr);
        const hstPart = b.hstAmount > 0 ? ` | HST $${b.hstAmount.toFixed(2)}` : '';
        const reimbPart = b.reimbursement > 0
          ? ` | ${isImmediate ? '⚡ Immediate Reimb' : `Incl. $${b.reimbursement.toFixed(2)} Receipts`}`
          : (isReclassLabor ? ' | 👷 Reclassified Labor' : '');
        return `• *${b.vendorName}* (Bill #${b.docNumber}): *$${b.totalAmount.toFixed(2)}*${hstPart}${reimbPart}`;
      }).join('\n')
    : `• _No subcontractor bills posted in ${startIso} → ${endIso}._`;

  const companyLines = companyReceipts.length > 0
    ? companyReceipts.map(c =>
        `• *${c.vendorName}* (#${c.expenseRef} by ${c.submitterName}): *$${c.totalAmount.toFixed(2)} ${c.currencyCode}* → _${c.accountName}_ (QBO #${c.qboTxnId})`
      ).join('\n')
    : `• _No company/float receipts routed in ${startIso} → ${endIso}._`;

  const rentBlock = rentReceipts.length > 0
    ? `\n\n🏠 *RENT RECEIPTS RECORDED IN QBO (${rentReceipts.length} — Total: $${totalRentCollected.toFixed(2)} CAD):*\n` +
      rentReceipts.map(r => `• *${r.tenantName}* (Receipt #${r.voucherNumber}): *$${r.totalAmount.toFixed(2)} CAD* (QBO #${r.qboSalesReceiptId})`).join('\n')
    : '';

  const openLines = openReceipts.length > 0
    ? `\n\n⏳ *STAGED / UNSETTLED WORKER RECEIPTS (${openReceipts.length}):*\n` +
      openReceipts.map(r => `• #${r.expenseRef} *${r.submitterName}* — ${r.vendorName}: $${r.totalAmount.toFixed(2)} CAD (${r.status})`).join('\n')
    : '';

  const inFlightFooter = (!useRolling && inFlightCurrentWeekBillsCount > 0)
    ? `\n📌 *Current In-Flight Cycle (> ${endIso}):* ${inFlightCurrentWeekBillsCount} AP Bill(s) totaling *$${inFlightCurrentWeekBillsTotal.toFixed(2)} CAD* _(will appear on next settled Friday digest)_.`
    : '';

  const retryFooter = pendingQboRetriesCount > 0
    ? `\n⚠️ *Pending QBO Sync Retries:* ${pendingQboRetriesCount} voucher(s) awaiting \`/resync-qbo\`.`
    : '';

  const fullText = (
    `📚 *TITAN OS | WEEKLY BOOKKEEPING DIGEST*\n` +
    `🗓️ *Period:* ${periodLabel}\n` +
    `──────────────────────────────\n` +
    `💸 *QBO AP BILLS (${bills.length} — Total: $${totalApPosted.toFixed(2)} CAD):*\n` +
    `_(Includes $${totalHstOnBills.toFixed(2)} Input Tax Credit HST & $${totalReimbPosted.toFixed(2)} Reimbursed Receipts)_\n` +
    `${billLines}\n\n` +
    `🏢 *COMPANY CARD / FLOAT EXPENSES IN QBO (${companyReceipts.length} — Total: $${totalCompanyCard.toFixed(2)}):*\n` +
    `${companyLines}` +
    `${rentBlock}` +
    `${openLines}` +
    `${inFlightFooter}` +
    `${retryFooter}\n` +
    `──────────────────────────────\n` +
    `_Synchronized live against QuickBooks Online AP, Expense & SalesReceipt ledgers._`
  ).slice(0, 4000);

  if (opts.returnStructured === true) {
    const topBillCompact = bills.slice(0, 6).map(b => `${b.vendorName} #${b.docNumber} $${b.totalAmount.toFixed(2)}`).join('; ');
    const maxColdChars = Number(activeCfg?.meta?.opsAlertMaxDetailChars) || 780;
    const coldPackedDetails = (
      `Settled ${startIso}..${endIso}: AP Bills (${bills.length})=$${totalApPosted.toFixed(2)} CAD [ITC HST $${totalHstOnBills.toFixed(2)}, Reimb $${totalReimbPosted.toFixed(2)}]` +
      (topBillCompact ? ` (${topBillCompact})` : '') +
      ` | Corp Card *9840 (${companyReceipts.length})=$${totalCompanyCard.toFixed(2)}` +
      (rentReceipts.length > 0 ? ` | Rent (${rentReceipts.length})=$${totalRentCollected.toFixed(2)}` : '') +
      (openReceipts.length > 0 ? ` | Open Rcpts=${openReceipts.length}` : '') +
      (pendingQboRetriesCount > 0 ? ` | QBO Retry Pending=${pendingQboRetriesCount}` : '') +
      ` — Reply "Bookkeeping" for full breakdown.`
    ).slice(0, maxColdChars);

    return {
      text: fullText,
      startIso,
      endIso,
      coldPackedDetails
    };
  }

  return fullText;
}

async function dispatchBookkeepingWeeklyDigest(config, rawSendWhatsAppMessage, overrideTarget = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  const sendDigestMsg = (target, text) => {
    if (typeof rawSendWhatsAppMessage === 'function') {
      return rawSendWhatsAppMessage.length >= 3
        ? rawSendWhatsAppMessage(activeCfg, target, text)
        : rawSendWhatsAppMessage(target, text);
    }
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') {
      return activeCfg.sendWhatsAppMessage.length >= 3
        ? activeCfg.sendWhatsAppMessage(activeCfg, target, text)
        : activeCfg.sendWhatsAppMessage(target, text);
    }
    return Promise.resolve(false);
  };

  try {
    const built = await buildWeeklyBookkeepingDigest(activeCfg, 7, { returnStructured: true });
    const digest = built.text;

    if (overrideTarget) {
      await sendDigestMsg(overrideTarget, digest);
      return { ok: true, sentTo: [overrideTarget] };
    }

    const targets = await resolveBookkeepingPhones(activeCfg);
    for (const phone of targets) {
      if (typeof activeCfg?.queueColdTextReportForAutoDrop === 'function') {
        activeCfg.queueColdTextReportForAutoDrop(phone, `Weekly Bookkeeping Digest (${built.startIso} → ${built.endIso})`, digest);
      }
      if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, phone, {
          text: digest,
          alertTitle: `Bookkeeping Digest (${built.startIso} to ${built.endIso})`,
          alertDetails: built.coldPackedDetails,
          requestedBy: 'Titan OS Finance'
        });
      } else {
        await sendDigestMsg(phone, digest);
      }
    }
    return { ok: true, sentTo: targets, startIso: built.startIso, endIso: built.endIso };
  } catch (err) {
    console.error('[Bookkeeping Weekly Digest Error]:', err.message);
    return { ok: false, error: err.message };
  }
}
// === END OF FINANCE.JS CHUNK 4B OF 5 ===
// === START OF FINANCE.JS CHUNK 5 OF 5 ===
// ====================================================================
// 4. SUBCONTRACTOR & PROJECT CHANGE-ORDER ENGINE (PHYSICAL FILE-URI USPA vs. HURRICANE ISOLATION)
// ====================================================================

/**
 * Physical `file_uri` USPA vs. Hurricane Blueprint Isolator for Quotes, Invoices & Change-Orders (V6.5.7 Section 1D):
 * Prevents 160-mph Hurricane PDFs (`HurricaneBouncePadelCourtStampedUSPA.pdf`, `BPC Hurricane Foundation.pdf`)
 * from being attached to Standard / USPA commercial estimates, invoices, and change-orders unless Hurricane
 * high-wind framing is explicitly requested. Evaluates `hurricane` BEFORE `uspa` substrings and sorts
 * `Standard Bounce Padel Court USPA.pdf` ahead of legacy engineering plans.
 */
function selectModelScopedFinanceOracleDocs(oracleFileURIs = [], isExplicitHurricane = false) {
  if (!Array.isArray(oracleFileURIs) || oracleFileURIs.length === 0) return [];
  const validDocs = oracleFileURIs.filter(item => item && item.uri);
  if (validDocs.length === 0) return [];

  const isHurricaneDoc = (doc) => {
    const fam = String(doc.modelFamily || doc.modelTag || '').trim().toUpperCase();
    if (fam === 'HURRICANE') return true;
    if (fam === 'STANDARD_USPA' || fam === 'SINGLES' || fam === 'SHARED') return false;
    const hay = `${doc.title || ''} ${doc.name || ''} ${doc.filename || ''}`.toLowerCase();
    return /\bhurricane\b/.test(hay);
  };

  if (isExplicitHurricane) {
    const hurricaneScoped = validDocs.filter(doc => {
      const fam = String(doc.modelFamily || '').trim().toUpperCase();
      if (isHurricaneDoc(doc)) return true;
      if (fam === 'SHARED') return true;
      const hay = `${doc.title || ''} ${doc.name || ''} ${doc.filename || ''}`.toLowerCase();
      return /\b(?:estimate|brochure|light)\b/.test(hay);
    });
    return hurricaneScoped.some(isHurricaneDoc) ? hurricaneScoped : validDocs;
  }

  const standardScoped = validDocs.filter(doc => !isHurricaneDoc(doc));
  if (standardScoped.length === 0) return validDocs;

  return [...standardScoped].sort((a, b) => {
    const aUspa = /uspa/i.test(`${a.title || ''} ${a.name || ''} ${a.filename || ''}`) ? 1 : 0;
    const bUspa = /uspa/i.test(`${b.title || ''} ${b.name || ''} ${b.filename || ''}`) ? 1 : 0;
    return bUspa - aUspa;
  });
}

function wrapFinanceSenders(activeCfg, rawSendMsg, rawSendBtns) {
  const sendMsg = (target, text) => {
    if (typeof rawSendMsg === 'function') {
      return rawSendMsg.length >= 3 ? rawSendMsg(activeCfg, target, text) : rawSendMsg(target, text);
    }
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') {
      return activeCfg.sendWhatsAppMessage.length >= 3
        ? activeCfg.sendWhatsAppMessage(activeCfg, target, text)
        : activeCfg.sendWhatsAppMessage(target, text);
    }
    return Promise.resolve(false);
  };

  const sendBtns = (target, text, buttons) => {
    const btnFn = rawSendBtns || activeCfg?.sendWhatsAppButtons;
    if (typeof btnFn === 'function') {
      return btnFn.length >= 4 ? btnFn(activeCfg, target, text, buttons) : btnFn(target, text, buttons);
    }
    return sendMsg(target, text);
  };

  return { sendMsg, sendBtns };
}

async function handleConversationalChangeOrder(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons, callerIdentity = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);
  const submitterName = sanitizeUtf8MojibakeText(callerIdentity?.name || 'Field Operative');
  const rawInput = typeof nlp === 'string' ? nlp : (nlp?.transcript_en || nlp?.raw_text || '');
  const siteNameTarget = sanitizeUtf8MojibakeText(
    (typeof nlp === 'object' && nlp !== null ? (nlp.referenced_site_name || nlp.qbo_customer_name) : '') || 'Active Site'
  );
  const boundModelHint = String((typeof nlp === 'object' && nlp !== null ? (nlp.site?.fields?.['Model Type'] || nlp.model_type || '') : '') || '');
  const isExplicitHurricane = /\bhurricane\b|\b160\s*mph\b|\bhigh[-\s]*wind\s+hurricane\b/i.test(`${rawInput} ${siteNameTarget} ${boundModelHint}`);

  await sendMsg(dispatchTarget, "⏳ Pricing change-order against technical blueprints & standard rate sheets...");

  const scopedDocs = selectModelScopedFinanceOracleDocs(oracleFileURIs, isExplicitHurricane);
  const parts = scopedDocs.map(item => ({
    file_data: { mime_type: item.mimeType || 'application/pdf', file_uri: item.uri }
  }));

  const hotPatchLines = scopedDocs
    .filter(d => d.hotPatchNotes && String(d.hotPatchNotes).trim())
    .map(d => `- [${d.title || d.name || 'Blueprint'} Addendum]: ${String(d.hotPatchNotes).trim().slice(0, 400)}`);
  const hotPatchSection = hotPatchLines.length > 0
    ? `\nVerified Architect Addenda:\n${hotPatchLines.join('\n')}\n`
    : '';

  const prompt = `You are the Lead Estimator for Titan OS / Bounce Padel.
A field operative or executive requested a scope modification / change-order:
"${rawInput}"

Court Model Context: ${isExplicitHurricane ? 'Hurricane / High-Wind Padel Court' : 'Standard / USPA Panoramic Padel Court (DEFAULT — Hurricane 160-mph blueprints excluded; do NOT cite Hurricane / 160 MPH specs)'}
${hotPatchSection}
Task:
1. Break down the scope changes into discrete construction line items.
2. Estimate realistic market pricing for padel court modifications (or client site-delay standby / remobilization / out-of-level concrete shimming & grinding remediation if applicable).
3. If specific dollar amounts were mentioned, honor those exact values.
4. Output STRICTLY JSON conforming to the schema.

JSON SCHEMA:
{
  "client_name": "string (site or client name, e.g. '${siteNameTarget}')",
  "scope_summary": "string (concise summary of modification)",
  "total_amount": number,
  "line_items": [
    {
      "category": "COURT" | "INSTALLATION" | "DELIVERY" | "ACCESSORY",
      "description": "string",
      "quantity": number,
      "unit_price": number,
      "amount": number,
      "taxable": boolean
    }
  ]
}`;

  parts.push({ text: prompt });

  try {
    const data = await callFinanceGeminiJson(activeCfg, {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
    }, false);

    const rawJSON = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const changeOrder = JSON.parse(rawJSON.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    const customerRef = await findOrCreateQboCustomer(activeCfg, changeOrder.client_name || siteNameTarget);
    if (!customerRef) {
      const custFault = getLastQboFaultSummary();
      recordFinanceMetric('qbo_sync_skips', 1, `ChangeOrder Customer: ${custFault || 'Not provisioned'}`);
      await sendMsg(
        dispatchTarget,
        `⚠️ Failed to bind change-order: Customer "${changeOrder.client_name || siteNameTarget}" could not be provisioned in QuickBooks${custFault ? ` (${custFault})` : ''}.`
      );
      return;
    }

    const hstTaxRef = await resolveQboTaxCode(activeCfg, true);
    const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);

    const qboLines = [];
    for (const item of (Array.isArray(changeOrder.line_items) ? changeOrder.line_items : [])) {
      const cleanDesc = sanitizeUtf8MojibakeText(item.description || 'Change-Order Scope Adjustment');
      const itemRef = await resolveCategoryItemRef(activeCfg, item.category, cleanDesc);
      const lineAmt = Number(parseFloat(item.amount || 0).toFixed(2));
      qboLines.push({
        Amount: lineAmt,
        DetailType: 'SalesItemLineDetail',
        Description: cleanDesc,
        SalesItemLineDetail: {
          Qty: item.quantity || 1,
          UnitPrice: item.unit_price !== undefined ? Number(parseFloat(item.unit_price).toFixed(2)) : lineAmt,
          ItemRef: { value: String(itemRef.value) },
          TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
        }
      });
    }

    const estDocNum = await getNextEstimateNumber(activeCfg);
    const torontoTxnDate = getTorontoFinanceDateIso();

    const estPayload = {
      DocNumber: estDocNum,
      TxnDate: torontoTxnDate,
      CustomerRef: {
        value: String(customerRef.value),
        name: customerRef.name
      },
      GlobalTaxCalculation: 'TaxExcluded',
      TxnTaxDetail: {
        TxnTaxCodeRef: { value: String(hstTaxRef.value) }
      },
      Line: qboLines,
      TxnStatus: 'Pending',
      CustomField: [{
        DefinitionId: '1',
        StringValue: 'CHANGE_ORDER',
        Type: 'StringTypeBasic'
      }]
    };

    const qboRes = await qboApiRequest(activeCfg, '/estimate', 'POST', estPayload);
    if (!qboRes?.Estimate?.Id) {
      const estFault = getLastQboFaultSummary();
      recordFinanceMetric('qbo_sync_skips', 1, `ChangeOrder Estimate #${estDocNum}: ${estFault || 'Rejected'}`);
      await sendMsg(
        dispatchTarget,
        `⚠️ QuickBooks rejected the Change-Order Estimate payload for *${customerRef.name}*${estFault ? ` (${estFault})` : ''}.`
      );
      return;
    }

    recordFinanceMetric('estimates_generated', 1);
    recordFinanceMetric('admin_hours_eliminated', 1);

    const estimateDocNumber = qboRes.Estimate.DocNumber || estDocNum;
    const totalFormatted = Number(changeOrder.total_amount || 0).toFixed(2);
    const finalTotal = qboRes.Estimate.TotalAmt || totalFormatted;

    const breakdownText = (Array.isArray(changeOrder.line_items) ? changeOrder.line_items : [])
      .map(i => `• ${sanitizeUtf8MojibakeText(String(i.description || '')).replace(/\n/g, ' ').slice(0, 34)}.. (x${i.quantity || 1}): $${Number(i.amount || 0).toFixed(2)}`)
      .join('\n');

    const card = `📝 *TITAN OS | CHANGE-ORDER DRAFTED*\n` +
                 `──────────────────────────────\n` +
                 `🏟️ *Project:* ${customerRef.name}\n` +
                 `👤 *Requested By:* ${submitterName}\n` +
                 `📋 *Scope:* ${sanitizeUtf8MojibakeText(changeOrder.scope_summary || '')}\n` +
                 `──────────────────────────────\n` +
                 `${breakdownText}\n` +
                 `──────────────────────────────\n` +
                 `💰 *Subtotal Adjustment:* $${totalFormatted} CAD\n` +
                 `💵 *Total (Inc. Tax):* $${parseFloat(finalTotal).toFixed(2)} CAD\n` +
                 `🧾 *Estimate Ref:* #${estimateDocNumber} (QBO ID #${qboRes.Estimate.Id})`;

    if (typeof sendWhatsAppButtons === 'function' || typeof activeCfg?.sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_APPROVE_CO_${qboRes.Estimate.Id}`, title: 'Approve & Lock' },
        { id: `QBO_EMAIL_EST_${qboRes.Estimate.Id}`, title: 'Email to Client' }
      ];
      await sendBtns(dispatchTarget, card, buttons);
    } else {
      await sendMsg(dispatchTarget, card);
    }
  } catch (err) {
    console.error('[Change-Order Engine Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Failed to compute change-order scope: ${err.message}`);
  }
}

// ====================================================================
// 5. CUSTOMER PROVISIONING WITH SYMMETRICAL ERROR 6240 COLLISION RESOLVER
// ====================================================================

/**
 * Symmetrical QuickBooks Customer Resolver with Automatic Error `6240` Name-Collision Healing (V6.5.7 Section 1A):
 * - Prioritizes exact `DisplayName` (or existing `"<Name> (Tenant)"` / `"<Name> (Client)"` collision alias)
 *   before falling back to partial `LIKE` matching.
 * - If `POST /customer` hits Intuit Error `6240` because the person already exists in QBO as a Vendor
 *   or Employee (e.g. a subcontractor paying monthly shop/apartment rent), deterministically resolves or
 *   creates `"<Name> (Tenant)"` (for rent) or `"<Name> (Client)"` (for commercial A/R) instead of minting
 *   throwaway date-stamped Customer rows every month.
 */
async function findOrCreateQboCustomer(config, clientName, email = null, phone = null, address = null, opts = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!clientName) return null;
  const cleanDisplay = sanitizeUtf8MojibakeText(String(clientName)).trim().replace(/\s+/g, ' ');
  if (!cleanDisplay) return null;

  const roleTag = String(opts?.collisionSuffix || 'Client').trim() || 'Client';
  const baseLegalName = cleanDisplay.replace(/\s*\((?:tenant|client|customer)\)\s*$/i, '').trim() || cleanDisplay;
  const collisionAliasDisplay = new RegExp(`\\(${roleTag}\\)$`, 'i').test(cleanDisplay)
    ? cleanDisplay
    : `${baseLegalName} (${roleTag})`;

  const billAddrPayload = address ? {
    Line1: typeof address === 'string' ? address : (address.line1 || address.street || ''),
    City: typeof address === 'object' ? (address.city || 'Aurora') : 'Aurora',
    CountrySubDivisionCode: typeof address === 'object' ? (address.province || 'ON') : 'ON',
    PostalCode: typeof address === 'object' ? (address.postal_code || '') : '',
    Country: (typeof address === 'object' && address.country) ? address.country : 'Canada'
  } : null;

  const hydrateExistingCustomer = async (existing) => {
    let needsPatch = false;
    const patchPayload = { Id: existing.Id, SyncToken: existing.SyncToken, sparse: true };

    if (!existing.Active) {
      patchPayload.Active = true;
      needsPatch = true;
    }

    if (email && (!existing.PrimaryEmailAddr || !existing.PrimaryEmailAddr.Address)) {
      patchPayload.PrimaryEmailAddr = { Address: email.trim().toLowerCase() };
      needsPatch = true;
    }

    if (billAddrPayload && billAddrPayload.Line1 && (!existing.BillAddr || !existing.BillAddr.Line1)) {
      patchPayload.BillAddr = billAddrPayload;
      needsPatch = true;
    }

    if (needsPatch) {
      await qboApiRequest(activeCfg, '/customer', 'POST', patchPayload).catch(() => {});
    }

    return {
      value: String(existing.Id),
      name: existing.DisplayName,
      email: existing.PrimaryEmailAddr?.Address || email
    };
  };

  const escExact = cleanDisplay.replace(/'/g, "\\'");
  const escAlias = collisionAliasDisplay.replace(/'/g, "\\'");
  const escBase = baseLegalName.replace(/'/g, "\\'");

  // 1. Exact DisplayName or collision-alias lookup first
  const exactQuery = escExact === escAlias
    ? `select * from Customer where DisplayName = '${escExact}' and Active in (true, false) MAXRESULTS 1`
    : `select * from Customer where DisplayName in ('${escExact}', '${escAlias}') and Active in (true, false) MAXRESULTS 3`;
  const exactData = await qboApiRequest(activeCfg, exactQuery);
  const exactMatches = exactData?.QueryResponse?.Customer || [];
  let matchedCustomer =
    exactMatches.find(c => String(c.DisplayName || '').toLowerCase() === cleanDisplay.toLowerCase()) ||
    exactMatches.find(c => String(c.DisplayName || '').toLowerCase() === collisionAliasDisplay.toLowerCase()) ||
    exactMatches[0] ||
    null;

  // 2. Partial LIKE fallback only when no exact match exists
  if (!matchedCustomer) {
    const likeData = await qboApiRequest(
      activeCfg,
      `select * from Customer where DisplayName LIKE '%${escBase}%' and Active in (true, false) MAXRESULTS 3`
    );
    const likeMatches = likeData?.QueryResponse?.Customer || [];
    matchedCustomer =
      likeMatches.find(c => String(c.DisplayName || '').toLowerCase() === cleanDisplay.toLowerCase()) ||
      likeMatches.find(c => String(c.DisplayName || '').toLowerCase() === collisionAliasDisplay.toLowerCase()) ||
      likeMatches[0] ||
      null;
  }

  if (matchedCustomer) {
    return await hydrateExistingCustomer(matchedCustomer);
  }

  const buildCustomerPayload = (dispName) => {
    const p = {
      DisplayName: dispName,
      PrintOnCheckName: baseLegalName
    };
    if (email) p.PrimaryEmailAddr = { Address: email.trim().toLowerCase() };
    if (phone) p.PrimaryPhone = { FreeFormNumber: String(phone).replace(/[^\d+]/g, '') };
    if (billAddrPayload && billAddrPayload.Line1) p.BillAddr = billAddrPayload;
    return p;
  };

  // 3. Primary Customer Creation
  const createRes = await qboApiRequest(activeCfg, '/customer', 'POST', buildCustomerPayload(cleanDisplay));
  if (createRes?.Customer) {
    return {
      value: String(createRes.Customer.Id),
      name: createRes.Customer.DisplayName,
      email: createRes.Customer.PrimaryEmailAddr?.Address || email
    };
  }

  // 4. Symmetrical Intuit Error `6240` Name-Collision Fallback -> `"<Name> (Tenant)"` / `"<Name> (Client)"`
  if (cleanDisplay.toLowerCase() !== collisionAliasDisplay.toLowerCase() && (isRecentQboNameCollisionFault() || !createRes)) {
    console.warn(`[QBO Customer 6240 Collision Resolver] "${cleanDisplay}" collided with an existing Vendor/Employee in QBO. Resolving "${collisionAliasDisplay}"...`);
    const aliasCheck = await qboApiRequest(
      activeCfg,
      `select * from Customer where DisplayName = '${escAlias}' and Active in (true, false) MAXRESULTS 1`
    );
    const existingAlias = aliasCheck?.QueryResponse?.Customer?.[0] || null;
    if (existingAlias) {
      return await hydrateExistingCustomer(existingAlias);
    }

    const aliasCreateRes = await qboApiRequest(activeCfg, '/customer', 'POST', buildCustomerPayload(collisionAliasDisplay));
    if (aliasCreateRes?.Customer) {
      console.log(`[QBO Customer 6240 Collision Resolver] Provisioned "${aliasCreateRes.Customer.DisplayName}" (ID #${aliasCreateRes.Customer.Id}).`);
      return {
        value: String(aliasCreateRes.Customer.Id),
        name: aliasCreateRes.Customer.DisplayName,
        email: aliasCreateRes.Customer.PrimaryEmailAddr?.Address || email
      };
    }
  }

  const fallbackDatedName = `${baseLegalName} (${getTorontoFinanceDateIso()})`;
  const fallbackRes = await qboApiRequest(activeCfg, '/customer', 'POST', buildCustomerPayload(fallbackDatedName));
  if (fallbackRes?.Customer) {
    return {
      value: String(fallbackRes.Customer.Id),
      name: fallbackRes.Customer.DisplayName,
      email: fallbackRes.Customer.PrimaryEmailAddr?.Address || email
    };
  }

  return null;
}

// ====================================================================
// 6. RAG ORACLE MULTI-LINE ESTIMATE COMPILER (PHYSICAL FILE-URI USPA vs. HURRICANE ISOLATED)
// ====================================================================

async function expandLineItemsWithOracle(config, rawInput, fallbackAmount, oracleFileURIs) {
  const activeCfg = captureFinanceConfig(config) || config;
  const isExplicitHurricane = /\bhurricane\b|\b160\s*mph\b|\bhigh[-\s]*wind\s+hurricane\b/i.test(String(rawInput || ''));
  const scopedDocs = selectModelScopedFinanceOracleDocs(oracleFileURIs, isExplicitHurricane);

  const parts = scopedDocs.map(item => ({
    file_data: { mime_type: item.mimeType || 'application/pdf', file_uri: item.uri }
  }));

  const hotPatchLines = scopedDocs
    .filter(d => d.hotPatchNotes && String(d.hotPatchNotes).trim())
    .map(d => `- [${d.title || d.name || 'Blueprint'} Addendum]: ${String(d.hotPatchNotes).trim().slice(0, 400)}`);
  const hotPatchSection = hotPatchLines.length > 0
    ? `\nVERIFIED ARCHITECT ADDENDA:\n${hotPatchLines.join('\n')}\n`
    : '';

  const prompt = `You are the Lead Forensic Estimator for Bounce Padel courts worldwide.
A field operative or executive verbally dictated an estimate or invoice through WhatsApp:
"${rawInput}"

COURT MODEL GUARDRAIL:
- Default Baseline Model: **Standard / USPA Panoramic Padel Court** (12mm tempered glass, structural steel frame & mesh, LED court lighting, monofilament turf, kiln-dried silica sand).
- Active Model for This Quote: **${isExplicitHurricane ? 'Hurricane / High-Wind Padel Court' : 'Standard / USPA Panoramic Padel Court'}**.
- Do NOT mention Hurricane / 160 MPH high-wind framing unless Active Model above is Hurricane.
${hotPatchSection}
TASK:
1. Extract the Customer's Full Name, Email Address, and Street Address:
  - Respect exact letter-by-letter spelling.
  - Extract spelled-out emails.
  - Extract street address, city, and province/state.
2. Deconstruct the order into individual construction line items.
3. For each line item:
  - Identify category: "COURT", "INSTALLATION", "DELIVERY", or "ACCESSORY".
  - Extract the EXACT line item descriptions from the technical specifications for the corresponding category:
    - For "COURT", describe the Panoramic Padel Court steel structure, mesh, 12mm glass, LED lighting, silica sand, and turf.
    - For "INSTALLATION", describe turnkey physical assembly.
    - For "DELIVERY", output: "ALL INCLUSIVE\n• Delivery to final installation\n• Forklift 12K to unload\n• Unloading team and tools"
  - Extract unit price and line total.
  - Determine taxability: mark "taxable": true ONLY if "plus HST", "add tax", or standard Ontario/Canadian taxable scope is implied. Mark "taxable": false if explicitly exempt or US export.

OUTPUT STRICTLY JSON:
{
  "customer": {
    "name": "string",
    "email": "string or null",
    "address": {
      "line1": "string or null",
      "city": "string or null",
      "province": "string or null",
      "country": "string or null"
    }
  },
  "line_items": [
    {
      "category": "COURT" | "INSTALLATION" | "DELIVERY" | "ACCESSORY",
      "description": "string",
      "quantity": number,
      "unit_price": number,
      "amount": number,
      "taxable": boolean
    }
  ]
}`;

  parts.push({ text: prompt });

  try {
    const data = await callFinanceGeminiJson(activeCfg, {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
    }, false);

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    if (parsed.line_items && parsed.line_items.length > 0) {
      return parsed;
    }
    throw new Error('Gemini returned invalid line items schema.');
  } catch (err) {
    console.error('[Finance RAG Multi-Line Error]:', err.message);
    return null;
  }
}

// ====================================================================
// 7. INVOICE & ESTIMATE ORCHESTRATION (ONE-TAP DISPATCH + STRICT NUMERIC SEQUENCE)
// ====================================================================

async function handleEstimateCreation(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);
  await sendMsg(dispatchTarget, "⏳ Deconstructing multi-line scope against architectural blueprints & tax engine...");

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = nlp.qbo_amount || 70000;

  const compiled = await expandLineItemsWithOracle(activeCfg, rawInput, fallbackAmount, oracleFileURIs);

  if (!compiled) {
    return await sendMsg(dispatchTarget, `⚠️ Failed to parse structural scope from audio. Please try dictating the estimate details again.`);
  }

  const customerNameTarget = sanitizeUtf8MojibakeText(compiled.customer?.name || nlp.qbo_customer_name || nlp.referenced_entity_name || 'New Client');
  const customerEmail = nlp.qbo_customer_email || compiled.customer?.email || nlp.email || null;
  const customerAddress = compiled.customer?.address || null;

  const customerRef = await findOrCreateQboCustomer(activeCfg, customerNameTarget, customerEmail, nlp.phone, customerAddress);
  if (!customerRef) {
    const fault = getLastQboFaultSummary();
    recordFinanceMetric('qbo_sync_skips', 1, `Estimate Customer: ${fault || customerNameTarget}`);
    return await sendMsg(
      dispatchTarget,
      `⚠️ Failed to resolve or provision client "${customerNameTarget}" in QuickBooks${fault ? ` (${fault})` : ''}.`
    );
  }

  const hstTaxRef = await resolveQboTaxCode(activeCfg, true);
  const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);

  let computedSubtotal = 0;
  const qboLines = [];

  for (const item of compiled.line_items) {
    const lineAmt = Number(parseFloat(item.amount || 0).toFixed(2));
    const cleanDesc = sanitizeUtf8MojibakeText(item.description || '');
    computedSubtotal += lineAmt;
    const itemRef = await resolveCategoryItemRef(activeCfg, item.category, cleanDesc);

    qboLines.push({
      Amount: lineAmt,
      DetailType: 'SalesItemLineDetail',
      Description: cleanDesc,
      SalesItemLineDetail: {
        Qty: item.quantity || 1,
        UnitPrice: item.unit_price !== undefined ? Number(parseFloat(item.unit_price).toFixed(2)) : lineAmt,
        ItemRef: { value: String(itemRef.value) },
        TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
      }
    });
  }

  const nextEstimateNum = await getNextEstimateNumber(activeCfg);

  const estPayload = {
    DocNumber: nextEstimateNum,
    TxnDate: getTorontoFinanceDateIso(),
    CustomerRef: {
      value: String(customerRef.value),
      name: customerRef.name
    },
    GlobalTaxCalculation: 'TaxExcluded',
    Line: qboLines
  };

  if (hstTaxRef && hstTaxRef.value) {
    estPayload.TxnTaxDetail = {
      TxnTaxCodeRef: { value: String(hstTaxRef.value) }
    };
  }

  if (customerRef.email) {
    estPayload.BillEmail = { Address: customerRef.email.trim().toLowerCase() };
  } else if (customerEmail) {
    estPayload.BillEmail = { Address: customerEmail.trim().toLowerCase() };
  }

  if (customerAddress) {
    const addrLine1 = typeof customerAddress === 'string' ? customerAddress : (customerAddress.line1 || customerAddress.street || '');
    if (addrLine1) {
      estPayload.BillAddr = {
        Line1: addrLine1,
        City: typeof customerAddress === 'object' ? (customerAddress.city || 'Aurora') : 'Aurora',
        CountrySubDivisionCode: typeof customerAddress === 'object' ? (customerAddress.province || 'ON') : 'ON',
        PostalCode: typeof customerAddress === 'object' ? (customerAddress.postal_code || '') : '',
        Country: (typeof customerAddress === 'object' && customerAddress.country) ? customerAddress.country : 'Canada'
      };
    }
  }

  const createRes = await qboApiRequest(activeCfg, '/estimate', 'POST', estPayload);

  if (createRes && createRes.Estimate) {
    recordFinanceMetric('estimates_generated', 1);
    recordFinanceMetric('admin_hours_eliminated', 1);

    const est = createRes.Estimate;
    const estDocNumber = est.DocNumber || est.Id || nextEstimateNum;
    const finalTotal = est.TotalAmt ? parseFloat(est.TotalAmt).toFixed(2) : (computedSubtotal * 1.13).toFixed(2);
    const taxAmt = (parseFloat(finalTotal) - computedSubtotal).toFixed(2);

    const lineBreakdown = compiled.line_items.map(li =>
      `• *${li.category}:* $${Number(li.amount || 0).toFixed(2)} ${li.taxable ? '(+HST)' : '(Exempt)'}\n${sanitizeUtf8MojibakeText(li.description || '')}`
    ).join('\n\n');

    const addressStr = customerAddress?.line1 ? `\n📍 *Site:* ${customerAddress.line1}, ${customerAddress.city || ''}` : '';
    const emailStr = (customerRef.email || customerEmail) ? `\n✉️ *Email:* ${customerRef.email || customerEmail}` : '';

    const estCard = `🧾 *TITAN OS | ESTIMATE #${estDocNumber} DRAFTED*\n` +
                    `──────────────────────────────\n` +
                    `👤 *Client:* ${customerRef.name}${emailStr}${addressStr}\n` +
                    `──────────────────────────────\n` +
                    `${lineBreakdown}\n` +
                    `──────────────────────────────\n` +
                    `💰 *Subtotal:* $${computedSubtotal.toFixed(2)} CAD\n` +
                    `🍁 *HST (13%):* $${taxAmt} CAD\n` +
                    `💵 *Total Amount:* $${finalTotal} CAD\n` +
                    `──────────────────────────────\n` +
                    `✅ Verified and sealed in QuickBooks Online.`;

    if (typeof sendWhatsAppButtons === 'function' || typeof activeCfg?.sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_EMAIL_EST_${est.Id}`, title: 'Email to Client' },
        { id: `QBO_CONVERT_${est.Id}_50`, title: 'Bill 50% Draw' },
        { id: `QBO_CONVERT_${est.Id}_100`, title: 'Bill 100% Full' }
      ];
      await sendBtns(dispatchTarget, estCard, buttons);
    } else {
      await sendMsg(dispatchTarget, estCard);
    }
  } else {
    const estFault = getLastQboFaultSummary();
    recordFinanceMetric('qbo_sync_skips', 1, `Estimate #${nextEstimateNum}: ${estFault || 'Rejected'}`);
    await sendMsg(
      dispatchTarget,
      `⚠️ Failed to create estimate in QuickBooks${estFault ? ` (${estFault})` : '. Check Intuit ledger authorization.'}`
    );
  }
}

async function handleInvoiceCreation(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);
  await sendMsg(dispatchTarget, "⏳ Generating formal multi-line invoice...");

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = nlp.qbo_amount || 70000;

  const compiled = await expandLineItemsWithOracle(activeCfg, rawInput, fallbackAmount, oracleFileURIs);

  if (!compiled) {
    return await sendMsg(dispatchTarget, `⚠️ Failed to parse structural scope from audio. Please try dictating the invoice details again.`);
  }

  const customerNameTarget = sanitizeUtf8MojibakeText(compiled.customer?.name || nlp.qbo_customer_name || nlp.referenced_entity_name || 'New Client');
  const customerEmail = nlp.qbo_customer_email || compiled.customer?.email || nlp.email || null;
  const customerAddress = compiled.customer?.address || null;

  const customerRef = await findOrCreateQboCustomer(activeCfg, customerNameTarget, customerEmail, nlp.phone, customerAddress);
  if (!customerRef) {
    const fault = getLastQboFaultSummary();
    recordFinanceMetric('qbo_sync_skips', 1, `Invoice Customer: ${fault || customerNameTarget}`);
    return await sendMsg(
      dispatchTarget,
      `⚠️ Failed to resolve or provision client "${customerNameTarget}"${fault ? ` (${fault})` : ''}.`
    );
  }

  const hstTaxRef = await resolveQboTaxCode(activeCfg, true);
  const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);

  let computedSubtotal = 0;
  const qboLines = [];

  for (const item of compiled.line_items) {
    const lineAmt = Number(parseFloat(item.amount || 0).toFixed(2));
    const cleanDesc = sanitizeUtf8MojibakeText(item.description || '');
    computedSubtotal += lineAmt;
    const itemRef = await resolveCategoryItemRef(activeCfg, item.category, cleanDesc);

    qboLines.push({
      Amount: lineAmt,
      DetailType: 'SalesItemLineDetail',
      Description: cleanDesc,
      SalesItemLineDetail: {
        Qty: item.quantity || 1,
        UnitPrice: item.unit_price !== undefined ? Number(parseFloat(item.unit_price).toFixed(2)) : lineAmt,
        ItemRef: { value: String(itemRef.value) },
        TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
      }
    });
  }

  const nextInvoiceNum = typeof activeCfg?.getNextSequentialQboInvoiceNumber === 'function'
    ? ((await activeCfg.getNextSequentialQboInvoiceNumber(activeCfg)) || (await getNextInvoiceNumber(activeCfg)))
    : await getNextInvoiceNumber(activeCfg);

  const invoicePayload = {
    DocNumber: nextInvoiceNum,
    TxnDate: getTorontoFinanceDateIso(),
    CustomerRef: {
      value: String(customerRef.value),
      name: customerRef.name
    },
    GlobalTaxCalculation: 'TaxExcluded',
    Line: qboLines
  };

  if (hstTaxRef && hstTaxRef.value) {
    invoicePayload.TxnTaxDetail = {
      TxnTaxCodeRef: { value: String(hstTaxRef.value) }
    };
  }

  if (customerRef.email) {
    invoicePayload.BillEmail = { Address: customerRef.email.trim().toLowerCase() };
  } else if (customerEmail) {
    invoicePayload.BillEmail = { Address: customerEmail.trim().toLowerCase() };
  }

  if (customerAddress) {
    const addrLine1 = typeof customerAddress === 'string' ? customerAddress : (customerAddress.line1 || customerAddress.street || '');
    if (addrLine1) {
      invoicePayload.BillAddr = {
        Line1: addrLine1,
        City: typeof customerAddress === 'object' ? (customerAddress.city || 'Aurora') : 'Aurora',
        CountrySubDivisionCode: typeof customerAddress === 'object' ? (customerAddress.province || 'ON') : 'ON',
        PostalCode: typeof customerAddress === 'object' ? (customerAddress.postal_code || '') : '',
        Country: (typeof customerAddress === 'object' && customerAddress.country) ? customerAddress.country : 'Canada'
      };
    }
  }

  const cleanInvoicePayload = sanitizeQboInvoicePayload(invoicePayload, { isRentInvoice: false });
  let createRes = await qboApiRequest(activeCfg, '/invoice', 'POST', cleanInvoicePayload);

  if ((!createRes || !createRes.Invoice) && cleanInvoicePayload.DocNumber) {
    console.warn(`[QBO Invoice DocNumber Retry] Retrying invoice without explicit DocNumber (${cleanInvoicePayload.DocNumber})...`);
    const fallbackPayload = { ...cleanInvoicePayload };
    delete fallbackPayload.DocNumber;
    createRes = await qboApiRequest(activeCfg, '/invoice', 'POST', fallbackPayload);
  }

  if (createRes && createRes.Invoice) {
    recordFinanceMetric('invoices_generated', 1);
    recordFinanceMetric('admin_hours_eliminated', 1);

    const inv = createRes.Invoice;
    const invDocNumber = inv.DocNumber || inv.Id || nextInvoiceNum;
    const finalTotal = inv.TotalAmt ? parseFloat(inv.TotalAmt).toFixed(2) : computedSubtotal.toFixed(2);
    const taxAmt = (parseFloat(finalTotal) - computedSubtotal).toFixed(2);

    const invCard = `🧾 *TITAN OS | INVOICE #${invDocNumber} CREATED*\n` +
                    `──────────────────────────────\n` +
                    `👤 *Client:* ${customerRef.name}\n` +
                    `💰 *Subtotal:* $${computedSubtotal.toFixed(2)} CAD\n` +
                    `🍁 *HST (13%):* $${taxAmt} CAD\n` +
                    `💵 *Total Amount:* $${finalTotal} CAD\n` +
                    `──────────────────────────────\n` +
                    `✅ Invoice active in QuickBooks ledger.`;

    if (typeof sendWhatsAppButtons === 'function' || typeof activeCfg?.sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_EMAIL_INV_${inv.Id}`, title: 'Email Invoice' }
      ];
      await sendBtns(dispatchTarget, invCard, buttons);
    } else {
      await sendMsg(dispatchTarget, invCard);
    }
  } else {
    const invFault = getLastQboFaultSummary();
    recordFinanceMetric('qbo_sync_skips', 1, `Invoice #${nextInvoiceNum}: ${invFault || 'Rejected'}`);
    await sendMsg(
      dispatchTarget,
      `⚠️ Failed to create invoice in QuickBooks${invFault ? ` (${invFault})` : ''}.`
    );
  }
}

async function handleInvoiceApproval(config, nlp, dispatchTarget, sendWhatsAppMessage, sendWhatsAppButtons) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);
  const estimateNum = nlp.qbo_estimate_number;
  const customerNameTarget = nlp.qbo_customer_name || nlp.referenced_entity_name;
  const percentage = parseFloat(nlp.qbo_invoice_percentage) || 100;

  if (!estimateNum && !customerNameTarget) {
    return await sendMsg(dispatchTarget, `⚠️ Please specify the estimate number or client name (e.g., "Convert Burke to 50% invoice").`);
  }

  const estQuery = estimateNum
    ? `select * from Estimate where DocNumber = '${String(estimateNum).replace(/'/g, "\\'")}'`
    : `select * from Estimate where CustomerRef.name LIKE '%${String(customerNameTarget).replace(/'/g, "\\'")}%' and TxnStatus='Pending' MAXRESULTS 1`;

  const qboData = await qboApiRequest(activeCfg, estQuery);

  if (!qboData?.QueryResponse?.Estimate?.length) {
    return await sendMsg(dispatchTarget, `⚠️ Could not locate a pending Estimate for ${estimateNum ? '#' + estimateNum : customerNameTarget} in QuickBooks.`);
  }

  const estimate = qboData.QueryResponse.Estimate[0];
  const totalAmount = parseFloat(estimate.TotalAmt);
  const drawAmount = (totalAmount * (percentage / 100)).toFixed(2);

  const invCard = `🧾 *TITAN OS | PROGRESS DRAW APPROVAL*\n` +
                  `──────────────────────────────\n` +
                  `*Estimate:* #${estimate.DocNumber || estimate.Id}\n` +
                  `*Client:* ${estimate.CustomerRef.name}\n` +
                  `*Draw Split:* ${percentage}%\n` +
                  `*Estimate Total:* $${totalAmount.toFixed(2)} CAD\n` +
                  `*Draw Amount:* $${drawAmount} CAD\n` +
                  `──────────────────────────────\n` +
                  `Tap below to execute and dispatch directly to client.`;

  const buttons = [{ id: `QBO_CONVERT_${estimate.Id}_${percentage}`, title: `Execute ${percentage}% Draw` }];
  await sendBtns(dispatchTarget, invCard, buttons);
}

async function sendQboTransactionEmail(config, txnType, txnId, targetEmail = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  const endpoint = targetEmail
    ? `/${txnType}/${txnId}/send?sendTo=${encodeURIComponent(targetEmail)}`
    : `/${txnType}/${txnId}/send`;
  return await qboApiRequest(activeCfg, endpoint, 'POST');
}

// ====================================================================
// 8. ZERO-UI CONVERSATIONAL RENT ENGINE ($800 E-TRANSFER / CASH -> QBO SALESRECEIPT + PDF VOUCHER)
// ====================================================================

function pruneExpiredRentClaims() {
  const now = Date.now();
  for (const [claimId, entry] of pendingRentClaimsById.entries()) {
    if (now - (entry.createdAtMs || 0) > RENT_CLAIM_HOLD_TTL_MS) {
      pendingRentClaimsById.delete(claimId);
    }
  }
}

async function persistStagedRentClaimToAirtable(config, claim, tenantWorkerId = null, airtableWriteWithAutoDrop = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    if (typeof writer !== 'function' || !claim || !claim.claimId) return null;

    const serializableClaim = {
      claimId: claim.claimId,
      voucherNumber: claim.voucherNumber,
      tenantName: claim.tenantName,
      tenantPhone: claim.tenantPhone || '',
      amountCad: claim.amountCad,
      paymentMethodLabel: claim.paymentMethodLabel,
      rentalPeriodLabel: claim.rentalPeriodLabel,
      rawNote: claim.rawNote || '',
      createdAtMs: claim.createdAtMs || Date.now()
    };

    const todayIso = getTorontoFinanceDateIso();
    const daPayload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Status': 'Open',
      'Priority': 'Medium',
      'Notes': `[RENT_CLAIM_STAGED #${claim.claimId}] ${claim.tenantName} — $${Number(claim.amountCad || 0).toFixed(2)} CAD (${claim.rentalPeriodLabel})\nRENT_JSON:${JSON.stringify(serializableClaim)}`
    };
    if (tenantWorkerId) {
      daPayload['Worker'] = [tenantWorkerId];
    }

    const daRes = await writer('Daily Assignments', daPayload).catch(() => null);
    const recId = daRes?.record?.id || daRes?.id || null;
    if (recId) {
      claim.dailyAssignmentRecordId = recId;
    }
    return recId;
  } catch (err) {
    console.warn('[Rent Claim Persist Warning]:', err.message);
    return null;
  }
}

async function hydratePendingRentClaimsFromAirtable(config, preloadedAssignments = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    if (!activeCfg) return 0;

    const openAssignments = Array.isArray(preloadedAssignments)
      ? preloadedAssignments
      : await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);

    if (!Array.isArray(openAssignments) || openAssignments.length === 0) return 0;

    let restored = 0;
    for (const rec of openAssignments) {
      if (!rec?.id || !rec?.fields) continue;
      const statusStr = String(rec.fields['Status'] || '').trim().toLowerCase();
      if (statusStr === 'complete' || statusStr === 'closed' || statusStr === 'cancelled') continue;

      const notes = String(rec.fields['Notes'] || '');
      if (!notes.includes('[RENT_CLAIM_STAGED #') || !notes.includes('RENT_JSON:')) continue;

      const jsonIdx = notes.indexOf('RENT_JSON:');
      const rawJson = notes.slice(jsonIdx + 'RENT_JSON:'.length).trim();
      if (!rawJson) continue;

      try {
        const parsedClaim = JSON.parse(rawJson);
        if (!parsedClaim?.claimId || !parsedClaim?.voucherNumber) continue;
        if (Date.now() - (parsedClaim.createdAtMs || 0) > RENT_CLAIM_HOLD_TTL_MS) continue;

        if (!pendingRentClaimsById.has(parsedClaim.claimId)) {
          parsedClaim.dailyAssignmentRecordId = rec.id;
          pendingRentClaimsById.set(parsedClaim.claimId, parsedClaim);
          restored++;
        } else {
          const existing = pendingRentClaimsById.get(parsedClaim.claimId);
          if (!existing.dailyAssignmentRecordId) existing.dailyAssignmentRecordId = rec.id;
        }
      } catch (parseErr) {
        console.warn('[Rent Claim JSON Hydrate Warning]:', parseErr.message);
      }
    }

    if (restored > 0) {
      console.log(`[Rent Claim Hydrator] Restored ${restored} staged rent confirmation card(s) from Airtable.`);
    }
    return restored;
  } catch (err) {
    console.warn('[Rent Claim Hydrator Warning]:', err.message);
    return 0;
  }
}

async function resolveQboRentDepositAccount(config) {
  const activeCfg = captureFinanceConfig(config) || config;
  const explicitEnvId = String(process.env.QBO_RENT_DEPOSIT_ACCOUNT_ID || '').trim();
  const accounts = await getCachedAccounts(activeCfg);

  if (explicitEnvId && Array.isArray(accounts)) {
    const exact = accounts.find(a => String(a.Id) === explicitEnvId);
    if (exact) return { value: String(exact.Id), name: exact.Name };
    return { value: explicitEnvId, name: 'Designated Rent Bank Account' };
  }

  if (Array.isArray(accounts) && accounts.length > 0) {
    const undeposited = accounts.find(a =>
      a.AccountSubType === 'UndepositedFunds' || /undeposited\s*funds/i.test(a.Name || '')
    );
    const operatingBank = accounts.find(a =>
      a.AccountType === 'Bank' && /checking|chequing|operating|rbc|td|bmo|scotia|cibc/i.test(a.Name || '')
    ) || accounts.find(a => a.AccountType === 'Bank');

    const chosen = operatingBank || undeposited || null;
    if (chosen) {
      return { value: String(chosen.Id), name: chosen.Name };
    }
  }

  return null;
}

async function resolveQboRentItemRef(config) {
  const activeCfg = captureFinanceConfig(config) || config;
  const items = await getCachedCatalogItems(activeCfg);
  if (Array.isArray(items) && items.length > 0) {
    const rentItem = items.find(i =>
      /\b(rent|sublease|sub-lease|tenant|lease)\b/i.test(`${i.Name || ''} ${i.Description || ''}`)
    );
    if (rentItem) {
      return { value: String(rentItem.Id), name: rentItem.Name };
    }
  }
  return await getDefaultQboItemRef(activeCfg);
}

async function postVerifiedRentReceiptToQboAndDispatchVoucher(
  config,
  claim,
  rawSendWhatsAppMessage,
  approverTarget = null,
  airtableWriteWithAutoDrop = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg } = wrapFinanceSenders(activeCfg, rawSendWhatsAppMessage, null);

  try {
    const customerName = sanitizeUtf8MojibakeText(String(claim.tenantName || process.env.QBO_RENT_TENANT_NAME || 'Tenant Rent').trim());
    // Symmetrical 6240 guard: passes `{ collisionSuffix: 'Tenant' }` so contractor-tenants resolve to `<Name> (Tenant)` cleanly
    const customerRef = await findOrCreateQboCustomer(
      activeCfg,
      customerName,
      null,
      claim.tenantPhone || null,
      null,
      { collisionSuffix: 'Tenant' }
    );
    if (!customerRef || !customerRef.value) {
      const custFault = getLastQboFaultSummary();
      recordFinanceMetric('qbo_sync_skips', 1, `Rent Customer ${customerName}: ${custFault || 'Not provisioned'}`);
      return {
        ok: false,
        error: `Could not resolve or create QBO Customer "${customerName}"${custFault ? ` (${custFault})` : ''}`
      };
    }

    const itemRef = await resolveQboRentItemRef(activeCfg);
    const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);
    const depositAccount = await resolveQboRentDepositAccount(activeCfg);
    const issueDate = getTorontoFinanceDateIso();
    const cleanVoucherRef = String(claim.voucherNumber).slice(0, 21);

    const escapedRef = cleanVoucherRef.replace(/'/g, "\\'");
    const dupRes = await qboApiRequest(
      activeCfg,
      `select Id, DocNumber, PaymentRefNum, TotalAmt from SalesReceipt where PaymentRefNum = '${escapedRef}' MAXRESULTS 1`
    );
    const existingReceipt = dupRes?.QueryResponse?.SalesReceipt?.[0] || null;
    let qboSalesReceiptId = existingReceipt?.Id ? String(existingReceipt.Id) : null;

    if (!existingReceipt) {
      // Intentionally omit DocNumber on SalesReceipt so QBO's shared Invoice/SalesReceipt
      // auto-numbering sequence stays strictly numeric and never inherits "RNT-..." prefixes (Entry #184).
      const srPayload = {
        TxnDate: issueDate,
        CustomerRef: {
          value: String(customerRef.value),
          name: customerRef.name
        },
        PaymentRefNum: cleanVoucherRef,
        GlobalTaxCalculation: 'NotApplicable',
        PrivateNote: `Titan OS Rent Receipt #${cleanVoucherRef} | Period: ${claim.rentalPeriodLabel} | Method: ${claim.paymentMethodLabel} | Tenant: ${customerName} | Note: ${sanitizeUtf8MojibakeText(String(claim.rawNote || '').slice(0, 180))}`,
        Line: [{
          Amount: Number(claim.amountCad.toFixed(2)),
          DetailType: 'SalesItemLineDetail',
          Description: `Monthly Rent Payment — ${claim.rentalPeriodLabel} (${claim.paymentMethodLabel})`,
          SalesItemLineDetail: {
            Qty: 1,
            UnitPrice: Number(claim.amountCad.toFixed(2)),
            ItemRef: { value: String(itemRef.value), name: itemRef.name },
            TaxCodeRef: { value: String(exemptTaxRef.value) }
          }
        }]
      };

      if (depositAccount?.value) {
        srPayload.DepositToAccountRef = {
          value: String(depositAccount.value),
          name: depositAccount.name
        };
      }

      let srRes = await qboApiRequest(activeCfg, '/salesreceipt', 'POST', srPayload);

      if (!srRes?.SalesReceipt) {
        const simplePayload = {
          ...srPayload,
          Line: [{
            Amount: Number(claim.amountCad.toFixed(2)),
            DetailType: 'SalesItemLineDetail',
            Description: `Monthly Rent Payment — ${claim.rentalPeriodLabel} (${claim.paymentMethodLabel})`,
            SalesItemLineDetail: {
              Qty: 1,
              UnitPrice: Number(claim.amountCad.toFixed(2)),
              ItemRef: { value: String(itemRef.value), name: itemRef.name }
            }
          }]
        };
        srRes = await qboApiRequest(activeCfg, '/salesreceipt', 'POST', simplePayload);
      }

      if (!srRes?.SalesReceipt?.Id) {
        const srFault = getLastQboFaultSummary();
        recordFinanceMetric('qbo_sync_skips', 1, `Rent SalesReceipt #${cleanVoucherRef}: ${srFault || 'Rejected'}`);
        return {
          ok: false,
          error: srFault || 'QuickBooks rejected SalesReceipt payload for rent payment'
        };
      }
      qboSalesReceiptId = String(srRes.SalesReceipt.Id);
    }

    const pdfBuffer = buildRentReceiptVoucherPdfBuffer({
      voucherNumber: cleanVoucherRef,
      qboSalesReceiptId,
      issueDate,
      tenantName: customerName,
      tenantPhone: claim.tenantPhone,
      rentalPeriodLabel: claim.rentalPeriodLabel,
      paymentMethodLabel: claim.paymentMethodLabel,
      amountCad: claim.amountCad,
      notes: claim.rawNote
    });

    const safeTenantSlug = customerName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 22) || 'Tenant';
    const pdfFileName = `Rent_Receipt_${safeTenantSlug}_${cleanVoucherRef}.pdf`;
    const signedVaultUrl = await archivePdfToSupabaseVault(activeCfg, pdfBuffer, pdfFileName);

    const qboAttached = await attachFileToQboEntity(
      activeCfg,
      'SalesReceipt',
      qboSalesReceiptId,
      pdfBuffer,
      pdfFileName,
      'application/pdf',
      signedVaultUrl
    );

    const caption =
      `🧾 *OFFICIAL RENT RECEIPT VOUCHER (#${cleanVoucherRef})*\n` +
      `──────────────────────────────\n` +
      `👤 *Tenant:* ${customerName}\n` +
      `📅 *Period:* ${claim.rentalPeriodLabel}\n` +
      `💳 *Method:* ${claim.paymentMethodLabel}\n` +
      `💰 *Amount Paid:* *$${claim.amountCad.toFixed(2)} CAD*\n` +
      `🏦 *QBO Ledger ID:* #${qboSalesReceiptId}\n` +
      `──────────────────────────────\n` +
      `_Download and save this attached PDF receipt for your records._`;

    let tenantPdfDelivered = false;
    let tenantColdQueued = false;
    const cleanTenantPhone = normalizeE164Digits(claim.tenantPhone);
    const cleanApproverPhone = normalizeE164Digits(approverTarget || activeCfg?.meta?.targetVerifiedPhone);

    if (cleanTenantPhone) {
      const waTenantRes = await uploadAndSendWhatsAppPdfDocument(
        activeCfg,
        cleanTenantPhone,
        pdfBuffer,
        pdfFileName,
        caption,
        signedVaultUrl,
        sendMsg
      );
      tenantPdfDelivered = Boolean(waTenantRes?.ok && waTenantRes.mode === 'pdf_document');
      tenantColdQueued = Boolean(waTenantRes?.coldQueued);
    }

    if (cleanApproverPhone && cleanApproverPhone !== cleanTenantPhone) {
      const tenantDeliveryLabel = tenantPdfDelivered
        ? 'Delivered on WhatsApp'
        : (tenantColdQueued ? 'Sent Vault link + queued PDF auto-drop on reply' : 'Copy attached here to forward');

      const adminCaption =
        `✅ *RENT POSTED TO QUICKBOOKS (#${cleanVoucherRef})*\n` +
        `• *Tenant:* ${customerName} (_${customerRef.name}_)\n` +
        `• *Period:* ${claim.rentalPeriodLabel}\n` +
        `• *Amount:* *$${claim.amountCad.toFixed(2)} CAD* (${claim.paymentMethodLabel})\n` +
        `• *QBO SalesReceipt:* #${qboSalesReceiptId}${depositAccount?.name ? ` → _${depositAccount.name}_` : ''}\n` +
        `• *QBO PDF Attached:* ${qboAttached ? 'Yes' : 'No'}\n` +
        `• *Tenant Voucher Sent:* ${tenantDeliveryLabel}`;

      await uploadAndSendWhatsAppPdfDocument(
        activeCfg,
        cleanApproverPhone,
        pdfBuffer,
        pdfFileName,
        adminCaption,
        signedVaultUrl,
        sendMsg,
        { bypassColdWindowCheck: true }
      );
    }

    recordSettledBookkeepingEvent({
      kind: 'RENT_SALES_RECEIPT',
      voucherNumber: cleanVoucherRef,
      qboSalesReceiptId,
      tenantName: customerName,
      rentalPeriodLabel: claim.rentalPeriodLabel,
      paymentMethodLabel: claim.paymentMethodLabel,
      totalAmount: claim.amountCad,
      txnDate: issueDate
    });

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    if (typeof writer === 'function') {
      if (claim.dailyAssignmentRecordId) {
        writer('Daily Assignments', {
          'Status': 'Complete',
          'Notes': `[RENT_CLAIM_POSTED #${cleanVoucherRef}] $${claim.amountCad.toFixed(2)} CAD (${claim.paymentMethodLabel}) for ${claim.rentalPeriodLabel} — ${customerName} (QBO SalesReceipt #${qboSalesReceiptId})`
        }, claim.dailyAssignmentRecordId).catch(() => {});
      }
      writer('Event Log', {
        'Event Type': 'RENT_RECEIPT_POSTED_QBO',
        'Notes': `[#${cleanVoucherRef}] $${claim.amountCad.toFixed(2)} CAD (${claim.paymentMethodLabel}) for ${claim.rentalPeriodLabel} — ${customerName} (QBO SalesReceipt #${qboSalesReceiptId})`
      }).catch(() => {});
    }

    recordFinanceMetric('admin_hours_eliminated', 1);

    return {
      ok: true,
      voucherNumber: cleanVoucherRef,
      qboSalesReceiptId,
      qboAttached,
      tenantPdfDelivered,
      tenantColdQueued
    };
  } catch (err) {
    console.error('[Rent QBO Post & PDF Voucher Error]:', err.message);
    return { ok: false, error: err.message };
  }
}

async function handleConversationalRentPayment(
  config,
  rawInputOrNlp,
  dispatchTarget,
  rawSendWhatsAppMessage,
  rawSendWhatsAppButtons = null,
  callerIdentity = null,
  airtableWriteWithAutoDrop = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, rawSendWhatsAppMessage, rawSendWhatsAppButtons);

  try {
    pruneExpiredRentClaims();

    const rawText = typeof rawInputOrNlp === 'string'
      ? rawInputOrNlp.trim()
      : String(rawInputOrNlp?.transcript_en || rawInputOrNlp?.raw_text || '').trim();

    if (!rawText) return { handled: false };

    const hasRentWord = /\b(rent)\b/i.test(rawText);
    const hasPaymentIntent = /\b(paid|pay|sent|send|e-?transfer|etransfer|interac|cash|received|got|voucher|receipt|\$?\s*800)\b/i.test(rawText);
    if (!hasRentWord || !hasPaymentIntent) {
      return { handled: false };
    }

    const callerPhone = normalizeE164Digits(callerIdentity?.phone || dispatchTarget);
    const isPayrollAdmin = await isAuthorizedPayrollApprover(activeCfg, callerPhone);

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);
    const senderWorker = resolveFreshWorkerRecord(
      liveWorkers,
      callerIdentity?.workerRecord || null,
      callerIdentity?.workerRecord?.id || null,
      callerIdentity?.name || '',
      '',
      callerPhone
    );

    let targetTenantWorker = senderWorker;
    let extractedTenantName = sanitizeUtf8MojibakeText(String(
      senderWorker?.fields?.['Full Name'] ||
      callerIdentity?.name ||
      process.env.QBO_RENT_TENANT_NAME ||
      'Sub-Tenant'
    ).trim());

    if (isPayrollAdmin && Array.isArray(liveWorkers)) {
      const lowerMsg = rawText.toLowerCase();
      const mentionedWorker = liveWorkers.find(w => {
        const wPhone = normalizeE164Digits(w?.fields?.['WhatsApp Number'] || '');
        if (wPhone === callerPhone) return false;
        const fullName = String(w?.fields?.['Full Name'] || '').trim();
        const firstName = fullName.split(/\s+/)[0] || '';
        return (fullName.length > 2 && lowerMsg.includes(fullName.toLowerCase())) ||
               (firstName.length >= 3 && new RegExp(`\\b${firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(rawText));
      });

      if (mentionedWorker) {
        targetTenantWorker = mentionedWorker;
        extractedTenantName = sanitizeUtf8MojibakeText(String(mentionedWorker.fields?.['Full Name'] || extractedTenantName).trim());
      } else {
        const fromMatch = rawText.match(/\b(?:from|for|by)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/);
        if (fromMatch && !/^(January|February|March|April|May|June|July|August|September|October|November|December|Rent|Cash)$/i.test(fromMatch[1])) {
          extractedTenantName = sanitizeUtf8MojibakeText(fromMatch[1].trim());
        } else if (process.env.QBO_RENT_TENANT_NAME) {
          extractedTenantName = sanitizeUtf8MojibakeText(String(process.env.QBO_RENT_TENANT_NAME).trim());
        }
      }
    }

    const tenantPhone = isPayrollAdmin
      ? normalizeE164Digits(targetTenantWorker?.fields?.['WhatsApp Number'] || process.env.QBO_RENT_TENANT_PHONE || '')
      : callerPhone;

    const amtMatch = rawText.match(/\$\s*(\d{2,5}(?:\.\d{1,2})?)|\b(\d{3,4}(?:\.\d{1,2})?)\s*(?:dollars|cad|bucks)?\b/i);
    const parsedAmt = amtMatch ? parseFloat(amtMatch[1] || amtMatch[2]) : DEFAULT_MONTHLY_RENT_CAD;
    const amountCad = (Number.isFinite(parsedAmt) && parsedAmt >= 50 && parsedAmt <= 10000)
      ? Number(parsedAmt.toFixed(2))
      : DEFAULT_MONTHLY_RENT_CAD;

    const isCash = /\bcash\b/i.test(rawText);
    const paymentMethodLabel = isCash ? 'Cash' : 'Interac e-Transfer';

    const monthMatch = rawText.match(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i
    );
    const torontoTodayIso = getTorontoFinanceDateIso();
    const currentYear = parseInt(torontoTodayIso.slice(0, 4), 10);
    const currentMonthIdx = parseInt(torontoTodayIso.slice(5, 7), 10) - 1; // 0..11 in America/Toronto
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const defaultMonth = currentMonthIdx === 11 ? 'January' : monthNames[currentMonthIdx];
    const monthName = monthMatch
      ? monthMatch[1].charAt(0).toUpperCase() + monthMatch[1].slice(1).toLowerCase()
      : defaultMonth;

    const targetYear = (monthName === 'January' && currentMonthIdx === 11)
      ? currentYear + 1
      : currentYear;
    const rentalPeriodLabel = `${monthName} ${targetYear}`;

    const monthCode = monthName.slice(0, 3).toUpperCase();
    const yrCode = String(targetYear).slice(-2);
    const nameSlug = extractedTenantName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'TNT';
    const voucherNumber = `RNT-${monthCode}${yrCode}-${nameSlug}`;

    const claim = {
      claimId: `${voucherNumber}_${Date.now().toString(36).slice(-4).toUpperCase()}`,
      voucherNumber,
      tenantName: extractedTenantName,
      tenantPhone,
      amountCad,
      paymentMethodLabel,
      rentalPeriodLabel,
      rawNote: rawText,
      createdAtMs: Date.now()
    };

    if (isPayrollAdmin) {
      await sendMsg(
        dispatchTarget,
        `⏳ Recording *$${amountCad.toFixed(2)} CAD* ${paymentMethodLabel} rent (${rentalPeriodLabel} — *${extractedTenantName}*) in QuickBooks & generating PDF voucher...`
      );

      const postRes = await postVerifiedRentReceiptToQboAndDispatchVoucher(
        activeCfg,
        claim,
        sendMsg,
        dispatchTarget,
        airtableWriteWithAutoDrop
      );

      if (!postRes.ok) {
        await sendMsg(dispatchTarget, `⚠️ Rent QBO sync error: ${postRes.error}`);
      }
      return { handled: true, mode: 'DIRECT_POSTED', outcome: postRes };
    }

    pendingRentClaimsById.set(claim.claimId, claim);
    await persistStagedRentClaimToAirtable(
      activeCfg,
      claim,
      targetTenantWorker?.id || null,
      airtableWriteWithAutoDrop
    );

    await sendMsg(
      dispatchTarget,
      `🏠 *Rent Payment Notice Logged*\n` +
      `Got it, *${extractedTenantName}* — your *$${amountCad.toFixed(2)} CAD* (${paymentMethodLabel}) rent note for *${rentalPeriodLabel}* has been sent for confirmation. Your official PDF Rent Voucher will arrive right here in WhatsApp once cleared!`
    );

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const hasButtonsFn = Boolean(rawSendWhatsAppButtons || activeCfg?.sendWhatsAppButtons);

    const approvalCard =
      `🏠 *TITAN OS | RENT PAYMENT CONFIRMATION*\n` +
      `──────────────────────────────\n` +
      `👤 *Tenant:* ${extractedTenantName}${tenantPhone ? ` (+${tenantPhone})` : ''}\n` +
      `📅 *Period:* ${rentalPeriodLabel}\n` +
      `💳 *Method:* ${paymentMethodLabel}\n` +
      `💰 *Amount:* *$${amountCad.toFixed(2)} CAD*\n` +
      `💬 *Note:* "${sanitizeUtf8MojibakeText(rawText.slice(0, 110))}"\n` +
      `──────────────────────────────\n` +
      `Tap below once funds are in hand / deposited to post the QuickBooks SalesReceipt & send *${extractedTenantName}* their official PDF Rent Voucher.`;

    const rentButtons = [
      { id: `RENT_CONFIRM_${claim.claimId}`, title: 'Confirm & Send PDF' },
      { id: `RENT_SKIP_${claim.claimId}`, title: 'Hold / Not Yet' }
    ];

    for (const approverPhone of payrollApprovers) {
      if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, approverPhone, {
          text: approvalCard,
          buttons: rentButtons,
          alertTitle: `Rent Notice — ${extractedTenantName}`,
          alertDetails: `$${amountCad.toFixed(2)} CAD (${rentalPeriodLabel}) — reply "Pending" to confirm.`,
          requestedBy: extractedTenantName
        });
      } else if (hasButtonsFn) {
        await sendBtns(approverPhone, approvalCard, rentButtons);
      } else {
        await sendMsg(
          approverPhone,
          `${approvalCard}\n\nReply \`RENT_CONFIRM_${claim.claimId}\` to post & issue PDF voucher.`
        );
      }
    }

    return { handled: true, mode: 'STAGED_FOR_APPROVAL', claimId: claim.claimId };
  } catch (err) {
    console.error('[handleConversationalRentPayment Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Error logging rent payment: ${err.message}`);
    return { handled: true, error: err.message };
  }
}

async function handleRentDecision(
  config,
  buttonOrCommandId,
  dispatchTarget,
  rawSendWhatsAppMessage,
  airtableWriteWithAutoDrop = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg } = wrapFinanceSenders(activeCfg, rawSendWhatsAppMessage, null);

  try {
    pruneExpiredRentClaims();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendMsg(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nConfirming rent receipts in QuickBooks requires the *Payroll* role pill.`
      );
      return null;
    }

    const raw = String(buttonOrCommandId || '').trim();
    const isConfirm = raw.startsWith('RENT_CONFIRM_');
    const isSkip = raw.startsWith('RENT_SKIP_');
    if (!isConfirm && !isSkip) return null;

    const claimId = raw.replace(/^RENT_(?:CONFIRM|SKIP)_/, '').trim();
    let claim = pendingRentClaimsById.get(claimId);

    if (!claim) {
      await hydratePendingRentClaimsFromAirtable(activeCfg);
      claim = pendingRentClaimsById.get(claimId);
    }

    if (!claim) {
      await sendMsg(dispatchTarget, `⚠️ Rent claim *#${claimId}* was already processed or expired.`);
      return null;
    }

    pendingRentClaimsById.delete(claimId);
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    if (isSkip) {
      if (claim.dailyAssignmentRecordId && typeof writer === 'function') {
        writer('Daily Assignments', {
          'Status': 'Cancelled',
          'Notes': `[RENT_CLAIM_SKIPPED #${claim.claimId}] Held by Payroll for ${claim.tenantName} ($${claim.amountCad.toFixed(2)} — ${claim.rentalPeriodLabel}).`
        }, claim.dailyAssignmentRecordId).catch(() => {});
      }
      await sendMsg(
        dispatchTarget,
        `⏸️ Held rent claim for *${claim.tenantName}* ($${claim.amountCad.toFixed(2)} — ${claim.rentalPeriodLabel}). Nothing posted to QuickBooks.`
      );
      return { ok: true, skipped: true, claimId };
    }

    await sendMsg(
      dispatchTarget,
      `⏳ Posting *$${claim.amountCad.toFixed(2)} CAD* rent receipt for *${claim.tenantName}* (${claim.rentalPeriodLabel}) to QuickBooks & dispatching PDF voucher...`
    );

    const outcome = await postVerifiedRentReceiptToQboAndDispatchVoucher(
      activeCfg,
      claim,
      sendMsg,
      dispatchTarget,
      airtableWriteWithAutoDrop
    );

    if (!outcome.ok) {
      await sendMsg(dispatchTarget, `⚠️ Failed posting rent receipt to QuickBooks: ${outcome.error}`);
    }

    return outcome;
  } catch (err) {
    console.error('[handleRentDecision Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Error processing rent confirmation: ${err.message}`);
    return null;
  }
}

module.exports = {
  pendingReceiptTriages,
  pendingReceiptsById,
  pendingPayoutBatches,
  pendingRentClaimsById,
  pendingColdPdfDeliveries,
  recordFinanceMetric,
  getTorontoFinanceDateIso,
  getTorontoFinanceDateOffsetIso,
  sanitizeUtf8MojibakeText,
  findPendingReceiptByAnyRef,
  isConfirmedQboNumericBillId,
  getLastQboFaultSummary,
  resolveSettledSaturdayToFridayWindow,
  stageQboRetryVoucherOnConfig,
  normalizeReceiptActionArgs,
  rescueSingleReceiptFromAirtableByRef,
  isEntrySubcontractorLaborInvoice,
  selectModelScopedFinanceOracleDocs,
  syncQboCredentialsFromSupabase,
  refreshQboToken,
  qboApiRequest,
  syncInventoryQtyToQbo,
  fetchLiveWorkersPool,
  resolveFreshWorkerRecord,
  resolvePayrollApproverPhones,
  resolveBookkeepingPhones,
  isAuthorizedPayrollApprover,
  isExecutiveNonBillableWorker,
  normalizeHstNumber,
  computeSubcontractorTaxBreakdown,
  findOrCreateQboCustomer,
  findOrCreateQboVendor,
  createQboVendorBill,
  buildSubcontractorVoucherPdfBuffer,
  buildRentReceiptVoucherPdfBuffer,
  buildLocalizedVoucherCaption,
  archivePdfToSupabaseVault,
  attachFileToQboEntity,
  uploadAndSendWhatsAppPdfDocument,
  enqueueColdPdfVoucherForAutoDrop,
  markQueuedPdfBouncedForAutoDrop,
  flushPendingColdPdfsForPhone,
  stageInstallerCourtPayouts,
  stageWeeklyHoursPayout,
  executeApprovedQboPayoutBatch,
  amendSubcontractorBillHst,
  handleReceiptUpload,
  handleReceiptDecision,
  handleImmediateReceiptReimbursement,
  getStagedReimbursableReceiptsForWorker,
  hydratePendingReceiptsFromAirtable,
  hydratePendingPayoutBatchesFromAirtable,
  hydratePendingRentClaimsFromAirtable,
  hydrateAllDurableFinanceQueues,
  buildWeeklyBookkeepingDigest,
  dispatchBookkeepingWeeklyDigest,
  expandLineItemsWithOracle,
  getNextEstimateNumber,
  getNextInvoiceNumber,
  handleEstimateCreation,
  handleInvoiceCreation,
  handleInvoiceApproval,
  handleConversationalChangeOrder,
  getAgingReport,
  handleARLookup,
  getDefaultQboItemRef,
  resolveCategoryItemRef,
  resolveQboTaxCode,
  sendQboTransactionEmail,
  postVerifiedRentReceiptToQboAndDispatchVoucher,
  handleConversationalRentPayment,
  handleRentDecision
};
// === END OF FINANCE.JS CHUNK 5 OF 5 ===
