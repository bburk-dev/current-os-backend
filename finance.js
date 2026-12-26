// === START OF FINANCE.JS CHUNK 1 OF 3 ===
/**
 * TITAN OS V6.5.4 — HEADLESS FINANCE, SINGLE-FLIGHT QBO OAUTH MUTEX, COLD-WINDOW PDF
 * VOUCHER QUEUE & AUTO-DROP, 3-BUTTON RECEIPT TRIAGE (FRIDAY / REIMBURSE-NOW / *9840 CORP),
 * 1-CARD-PER-WORKER SPLIT COURT VOUCHERS, REBOOT-PROOF AIRTABLE RECEIPT & PAYOUT BATCH HYDRATION,
 * VAULT PHOTO RE-ATTACHMENT, STRICT SEQUENTIAL NUMERIC INVOICE GUARD, LIVE WORKER HST REFRESH,
 * PAYROLL-PILL RBAC, EXECUTIVE NON-BILLABLE GUARD, ZERO-UI RENT LEDGER (NO DOCNUMBER POLLUTION),
 * RETROACTIVE QBO BILL HST AMENDER, LIVE QBO-BACKED BOOKKEEPING DIGEST, QBO INVENTORY SYNC &
 * 5-LANGUAGE NATIVE PDF TAX VOUCHERS
 * Module: finance.js (CHUNK 1 OF 3)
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

const QBO_REQUEST_TIMEOUT_MS = 28000;
const GEMINI_TIMEOUT_MS = 35000;
const PAYOUT_BATCH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days for weekly payout & receipt cycle
const RECEIPT_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days hold window for weekly receipts
const RENT_CLAIM_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days hold window for staged rent claims
const COLD_PDF_QUEUE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days auto-drop window once installer replies
const RECEIPT_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000; // 24h duplicate receipt upload guard
const QBO_ROTATION_GRACE_MS = 15 * 1000; // 15s grace window so sibling 401s reuse freshly rotated token
const DEFAULT_MONTHLY_RENT_CAD = 800.00;
const ONTARIO_HST_RATE = 0.13;
const DEFAULT_USD_TO_CAD_RATE = 1.39;

const pendingPayoutBatches = new Map(); // batchId -> staged single-worker payout batch
const pendingReceiptsById = new Map(); // receiptId -> staged receipt object
const pendingRentClaimsById = new Map(); // claimId -> staged rent payment object
const pendingColdPdfDeliveries = new Map(); // cleanPhoneDigits -> Array<{ pdfBuffer, fileName, captionText, signedBackupUrl, queuedAtMs, awaitingAsyncBounceOnly }>
const settledWeeklyEvents = []; // rolling in-memory ledger merged with live QBO queries for Bookkeeping digest

// Single-Flight QBO OAuth2 Rotation State (prevents parallel 401 refresh_token clobbering)
let inFlightQboRefreshPromise = null;
let lastQboTokenRotatedAtMs = 0;

/**
 * Live synchronized Map view (`pendingReceiptTriages`) used by `server.js` V6.5.4
 * (`/pending` orphan sweeper, `*9840` / travel-float drawdown, and `REIMB_NOW_` lookups).
 * Resolves seamlessly by `receiptId`, `expenseRef` (`GJ4M`), or `#GJ4M` without duplicating state.
 */
function findPendingReceiptByAnyRef(rawKey) {
  if (!rawKey) return null;
  const clean = String(rawKey).replace(/^#/, '').trim();
  if (!clean) return null;
  if (pendingReceiptsById.has(clean)) return pendingReceiptsById.get(clean);

  const upper = clean.toUpperCase();
  if (pendingReceiptsById.has(upper)) return pendingReceiptsById.get(upper);

  const refPrefix = upper.split('_')[0];
  for (const entry of pendingReceiptsById.values()) {
    if (!entry) continue;
    const eId = String(entry.receiptId || '').toUpperCase();
    const eRef = String(entry.expenseRef || '').replace(/^#/, '').toUpperCase();
    if (eId === upper || eRef === upper || (refPrefix.length >= 4 && eRef === refPrefix)) {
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

function captureFinanceConfig(config) {
  if (config && typeof config === 'object' && (config.airtable || config.qbo || config.meta || config.supabase)) {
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

  const targetNameLower = String(workerName || workerRecord?.fields?.['Full Name'] || '').trim().toLowerCase();
  const targetVendorLower = String(vendorName || workerRecord?.fields?.['QBO Vendor Name'] || '').trim().toLowerCase();

  if (targetVendorLower) {
    const byVendor = liveWorkers.find(w => String(w?.fields?.['QBO Vendor Name'] || '').trim().toLowerCase() === targetVendorLower);
    if (byVendor) return byVendor;
  }

  if (targetNameLower) {
    const byName = liveWorkers.find(w => String(w?.fields?.['Full Name'] || '').trim().toLowerCase() === targetNameLower);
    if (byName) return byName;
  }

  if (typeof lastKnownFinanceConfig?.findMatchingWorkerByFuzzyName === 'function' && (workerName || vendorName)) {
    const fuzzy = lastKnownFinanceConfig.findMatchingWorkerByFuzzyName(liveWorkers, workerName || vendorName);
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
 * Prevents executive admin voice notes mentioning "turf" or "court" from ever staging accidental
 * $800 / $2,000 self-billing QBO vouchers (e.g., `PAY95EA`).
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

  const endpoints = preferFlashFirst
    ? [
        { label: 'gemini-2.5-flash', url: `${flashEndpoint}?key=${apiKey}`, timeoutMs: 25000 },
        { label: 'gemini-2.5-pro', url: `${proEndpoint}?key=${apiKey}`, timeoutMs: GEMINI_TIMEOUT_MS }
      ]
    : [
        { label: 'gemini-2.5-pro', url: `${proEndpoint}?key=${apiKey}`, timeoutMs: 22000 },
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
        return await res.json();
      }

      const errBody = res ? await res.text().catch(() => '') : 'No response';
      lastError = new Error(`${ep.label} HTTP ${res ? res.status : 'NET'}: ${errBody.slice(0, 160)}`);
      console.warn(`[Finance Gemini Cascade] ${lastError.message} — trying fallback...`);
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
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
      recordedDate: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' })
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
  return String(input ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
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
  isAmended = false,
  amountCad
}) {
  const ops = [];
  const txt = (x, y, fontKey, size, r, g, b, str) => {
    ops.push(
      `BT /${fontKey} ${size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${sanitizePdfWinAnsiText(str)}) Tj ET`
    );
  };
  const rectFill = (x, y, w, h, r, g, b) => {
    ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  };
  const rectStroke = (x, y, w, h, lineW, r, g, b) => {
    ops.push(`${lineW.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
  };
  const hLine = (x1, x2, y, lineW, r, g, b) => {
    ops.push(`${lineW.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${x1.toFixed(1)} ${y.toFixed(1)} m ${x2.toFixed(1)} ${y.toFixed(1)} l S`);
  };

  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(hstAmountCad || 0);
  const reimbVal = Number(reimbursementCad || 0);
  const totalVal = Number(amountCad || 0);
  const subVal = subtotalCad !== null && subtotalCad !== undefined
    ? Number(subtotalCad)
    : Number(Math.max(0, totalVal - hstVal - reimbVal).toFixed(2));

  const formattedTotal = `$${totalVal.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CAD`;
  const cleanPhone = workerPhone ? `+${normalizeE164Digits(workerPhone)}` : '';

  rectFill(0, 704, 612, 88, 0.059, 0.090, 0.165);
  rectFill(0, 700, 612, 4, 0.086, 0.639, 0.290);

  txt(48, 754, 'F2', 18, 1, 1, 1, 'BOUNCE PADEL COURTS LTD.');
  txt(48, 735, 'F1', 9.5, 0.78, 0.84, 0.92, isAmended
    ? 'AMENDED SUBCONTRACTOR SELF-BILLING INVOICE & HST VOUCHER'
    : 'SUBCONTRACTOR SELF-BILLING INVOICE & TAX REMITTANCE VOUCHER');
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, 'Ontario, Canada  |  Accounts Payable & Subcontractor Compliance Ledger');

  txt(418, 754, 'F2', 10.5, 0.45, 0.92, 0.62, isAmended ? 'AMENDED WITH CRA HST' : 'APPROVED FOR PAYMENT');
  txt(418, 737, 'F1', 9, 0.90, 0.94, 0.98, `Voucher #: ${docNumber || billId || 'ISSUED'}`);
  txt(418, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Issue Date: ${issueDate}`);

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
  txt(328, 608, 'F1', 9, 0.35, 0.40, 0.48, `QBO Ledger Bill ID: #${billId || 'Recorded'}`);
  txt(328, 591, 'F1', 8.5, 0.40, 0.46, 0.54, 'Settlement: Interac e-Transfer / Direct');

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
    txt(448, summaryTopY - 70, 'F2', 11.5, 0.06, 0.38, formattedTotal);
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
  txt(60, noteBoxY + 8, 'F1', 8.5, 0.30, 0.35, 0.43, `4. Synchronized with QuickBooks Online AP (Bill #${docNumber || billId} / Txn ID ${billId}).`);

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.4 on ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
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
  const txt = (x, y, fontKey, size, r, g, b, str) => {
    ops.push(
      `BT /${fontKey} ${size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${sanitizePdfWinAnsiText(str)}) Tj ET`
    );
  };
  const rectFill = (x, y, w, h, r, g, b) => {
    ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  };
  const rectStroke = (x, y, w, h, lineW, r, g, b) => {
    ops.push(`${lineW.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
  };
  const hLine = (x1, x2, y, lineW, r, g, b) => {
    ops.push(`${lineW.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${x1.toFixed(1)} ${y.toFixed(1)} m ${x2.toFixed(1)} ${y.toFixed(1)} l S`);
  };

  const totalVal = Number(Math.max(0, parseFloat(amountCad || DEFAULT_MONTHLY_RENT_CAD)).toFixed(2));
  const formattedTotal = `$${totalVal.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CAD`;
  const cleanPhone = tenantPhone ? `+${normalizeE164Digits(tenantPhone)}` : '';

  rectFill(0, 704, 612, 88, 0.059, 0.090, 0.165);
  rectFill(0, 700, 612, 4, 0.086, 0.639, 0.290);

  txt(48, 754, 'F2', 18, 1, 1, 1, 'BOUNCE PADEL COURTS LTD.');
  txt(48, 735, 'F1', 10, 0.78, 0.84, 0.92, 'OFFICIAL RENT PAYMENT RECEIPT & LEDGER VOUCHER');
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, 'Ontario, Canada  |  Verified QuickBooks Online Receipt');

  txt(412, 754, 'F2', 11, 0.45, 0.92, 0.62, 'PAID & VERIFIED');
  txt(412, 737, 'F1', 9, 0.90, 0.94, 0.98, `Receipt #: ${voucherNumber}`);
  txt(412, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Date Issued: ${issueDate}`);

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
  txt(328, 603, 'F1', 9, 0.35, 0.40, 0.48, `QBO SalesReceipt ID: #${qboSalesReceiptId || 'Synced'}`);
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
  txt(60, noteBoxY + 23, 'F1', 8.5, 0.30, 0.35, 0.43, `2. Synchronized with QuickBooks Online (Receipt #${voucherNumber} / SalesReceipt ID #${qboSalesReceiptId}).`);
  txt(60, noteBoxY + 9, 'F1', 8.5, 0.30, 0.35, 0.43, '3. Thank you for your prompt rent payment.');

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.4 on ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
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
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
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
  if (!companyId || !entityType || !entityId || !fileBuffer) return false;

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
      : `Titan OS Tax Voucher (${safeQboFileName}) — verified on ${new Date().toISOString().slice(0, 10)}.`;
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

/**
 * 5-Language (+ Punjabi) Localized Voucher Caption Builder (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`).
 * Accepts either full language names (`Spanish`, `French`, `Swahili`, `Hindi`) or ISO codes (`es`, `fr`, `sw`, `hi`).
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
  isAmended = false
}) {
  const lang = String(workerLanguage || 'en').trim().toLowerCase();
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

  if (lang === 'es' || lang.startsWith('span')) {
    return (
      `🧾 *${isAmended ? 'COMPROBANTE ACTUALIZADO CON HST' : 'COMPROBANTE DE PAGO / FACTURA FISCAL'}*\n` +
      `──────────────────────────────\n` +
      `📄 *Ref:* #${docNumber}\n` +
      `👤 *Contratista:* ${vendorName}\n` +
      `🛠️ *Detalle:* ${description}${hstLine}${reimbLineEs}\n` +
      `💰 *Total Aprobado:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Descarga y guarda este PDF adjunto para tus registros contables e impuestos._`
    );
  }

  if (lang === 'fr' || lang.startsWith('fr')) {
    return (
      `🧾 *${isAmended ? 'BORDEREAU FISCAL MODIFIÉ (TVH AJOUTÉE)' : 'FACTURE / BORDEREAU FISCAL DE SOUS-TRAITANT (PDF)'}*\n` +
      `──────────────────────────────\n` +
      `📄 *Réf. :* #${docNumber}\n` +
      `👤 *Entrepreneur :* ${vendorName}\n` +
      `🛠️ *Travaux :* ${description}${hstLine}${reimbLineFr}\n` +
      `💰 *Total approuvé :* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Téléchargez et conservez ce PDF ci-joint pour vos dossiers fiscaux. Votre virement Interac est en file d'attente._`
    );
  }

  if (lang === 'sw' || lang.startsWith('swah')) {
    return (
      `🧾 *STAKABADHI YA MALIPO NA KODI (PDF)*\n` +
      `──────────────────────────────\n` +
      `📄 *Namba:* #${docNumber}\n` +
      `👤 *Mkandarasi:* ${vendorName}\n` +
      `🛠️ *Kazi:* ${description}${hstLine}${reimbLineSw}\n` +
      `💰 *Jumla Iliyoidhinishwa:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Pakua na uhifadhi PDF hii kwa kumbukumbu zako za kodi na uhasibu._`
    );
  }

  if (lang === 'hi' || lang.startsWith('hind')) {
    return (
      `🧾 *भुगतान एवं टैक्स वाउचर (PDF)*\n` +
      `──────────────────────────────\n` +
      `📄 *वाउचर नं:* #${docNumber}\n` +
      `👤 *कॉन्ट्रैक्टर:* ${vendorName}\n` +
      `🛠️ *कार्य विवरण:* ${description}${hstLine}${reimbLineHi}\n` +
      `💰 *कुल स्वीकृत राशि:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_कृपया अपने टैक्स रिकॉर्ड के लिए इस PDF को डाउनलोड करके सुरक्षित रखें।_`
    );
  }

  if (lang === 'pa' || lang.startsWith('punj')) {
    return (
      `🧾 *ਪੇਮੈਂਟ ਅਤੇ ਟੈਕਸ ਇਨਵੌਇਸ ਵਾਊਚਰ (PDF)*\n` +
      `──────────────────────────────\n` +
      `📄 *ਇਨਵੌਇਸ ਨੰ:* #${docNumber}\n` +
      `👤 *ਠੇਕੇਦਾਰ:* ${vendorName}\n` +
      `🛠️ *ਵੇਰਵਾ:* ${description}${hstLine}${reimbLinePa}\n` +
      `💰 *ਕੁੱਲ ਮਨਜ਼ੂਰ ਰਕਮ:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਟੈਕਸ ਰਿਕਾਰਡ ਲਈ ਇਸ PDF ਨੂੰ ਡਾਊਨਲੋਡ ਕਰਕੇ ਸੰਭਾਲ ਲਵੋ।_`
    );
  }

  return (
    `🧾 *${isAmended ? 'AMENDED SUBCONTRACTOR TAX VOUCHER (HST ADDED)' : 'SUBCONTRACTOR INVOICE / TAX VOUCHER'}*\n` +
    `──────────────────────────────\n` +
    `📄 *Invoice Ref:* #${docNumber}\n` +
    `👤 *Contractor:* ${vendorName}\n` +
    `🛠️ *Scope:* ${description}${hstLine}${reimbLineEn}\n` +
    `💰 *Total Approved:* *${amtStr}*\n` +
    `──────────────────────────────\n` +
    `_Download and save this attached PDF for your independent contractor tax records._`
  );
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
  filtered.push({
    ...entryObj,
    queuedAtMs: Date.now()
  });
  pendingColdPdfDeliveries.set(cleanPhone, filtered.slice(-5));
}

function markQueuedPdfBouncedForAutoDrop(toPhone, wamid = null) {
  const cleanPhone = normalizeE164Digits(toPhone);
  if (!cleanPhone) return false;
  const list = pendingColdPdfDeliveries.get(cleanPhone);
  if (!Array.isArray(list) || list.length === 0) return false;
  let marked = false;
  for (const item of list) {
    if (!wamid || item.wamid === wamid || item.awaitingAsyncBounceOnly) {
      item.awaitingAsyncBounceOnly = false;
      marked = true;
    }
  }
  return marked;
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
 * Cold-Window Safe Native HTTPS WhatsApp PDF Uploader & Dispatcher:
 * 1. Proactively checks recipient's 24h inbound window (`config.isRecipient24hWindowOpenProactive`).
 *    - If COLD (>24h): Immediately dispatches `titan_ops_alert` Utility template carrying the
 *      clickable 7-day `signedBackupUrl` AND queues the native `.pdf` buffer in `pendingColdPdfDeliveries`
 *      so replying drops the actual PDF attachment into their thread automatically.
 * 2. If WARM (<24h): Uploads raw PDF binary via deterministic `Content-Length` HTTPS multipart
 *    (`postRawHttpsBuffer`), sends `type: "document"`, logs loudly to Render Application logs,
 *    and registers `wamid` with `rememberOutboundMessageFor131047Replay` (including `signedBackupUrl`)
 *    so any async `131047` bounce still delivers the link and flips the PDF queue to auto-drop.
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
        console.log(`[Payroll PDF] +${cleanDestination} is outside 24h window for "${safeWaFileName}". Staging auto-drop PDF & sending Utility template with Vault link...`);
        enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
          pdfBuffer,
          fileName: safeWaFileName,
          captionText,
          signedBackupUrl,
          awaitingAsyncBounceOnly: false
        });

        let templateSent = false;
        const cleanSummaryLine = String(captionText || '')
          .replace(/[*_~`]+/g, '')
          .replace(/[─━]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 170);
        const linkTail = signedBackupUrl
          ? ` | PDF Link: ${signedBackupUrl} (or reply "PDF" to receive file here)`
          : ` | Reply "PDF" to receive your attached tax voucher file right here.`;

        if (typeof activeCfg?.dispatchColdOpsAlertTemplate === 'function') {
          const tplRes = await activeCfg.dispatchColdOpsAlertTemplate(activeCfg, cleanDestination, {
            alertOrSite: `Payroll Voucher Ready (${safeWaFileName.replace(/\.pdf$/i, '')})`,
            details: `${cleanSummaryLine}${linkTail}`.slice(0, 355),
            requestedBy: 'Bounce Padel Payroll'
          }).catch(err => ({ ok: false, reason: err.message }));
          templateSent = Boolean(tplRes && tplRes.ok);
        } else if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
          const winRes = await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, cleanDestination, {
            text: `${captionText}${signedBackupUrl ? `\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}` : ''}`,
            alertTitle: `Payroll Voucher Ready (${safeWaFileName.replace(/\.pdf$/i, '')})`,
            alertDetails: `${cleanSummaryLine}${linkTail}`.slice(0, 355),
            requestedBy: 'Bounce Padel Payroll'
          }).catch(() => null);
          templateSent = Boolean(winRes && winRes.ok !== false);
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

  const mediaUploadUrl = `${graphApiUrl}/${phoneNumberId}/media`;
  const messagesUrl = `${graphApiUrl}/${phoneNumberId}/messages`;

  let mediaId = null;
  let uploadErrorReason = '';

  try {
    const { boundary, buffer } = buildMultipartBuffer([
      {
        headers: [`Content-Disposition: form-data; name="messaging_product"`],
        body: 'whatsapp'
      },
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
    ]);

    const upRes = await postRawHttpsBuffer(
      mediaUploadUrl,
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
      console.log(`[Payroll PDF] Uploaded "${safeWaFileName}" (${buffer.length}B) to Meta /media -> mediaId=${mediaId}`);
    } else {
      uploadErrorReason = `Media HTTP ${upRes.status}: ${upRes.bodyText.slice(0, 140)}`;
      console.warn(`[Payroll PDF] Meta /media upload warning for "${safeWaFileName}": ${uploadErrorReason}`);
    }
  } catch (upErr) {
    uploadErrorReason = upErr.message;
    console.warn(`[Payroll PDF] Meta /media upload exception for "${safeWaFileName}":`, upErr.message);
  }

  let lastMetaError = uploadErrorReason;
  if (mediaId || signedBackupUrl) {
    const docObject = mediaId
      ? { id: mediaId, filename: safeWaFileName, caption: String(captionText || '').slice(0, 1020) }
      : { link: signedBackupUrl, filename: safeWaFileName, caption: String(captionText || '').slice(0, 1020) };

    try {
      const jsonBody = Buffer.from(JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanDestination,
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

        // Stage passive async-131047 safety net (includes signedBackupUrl in template replay if Meta bounces 1s later)
        if (outWamid && typeof activeCfg?.rememberOutboundMessageFor131047Replay === 'function') {
          const compactCaption = String(captionText || '').replace(/[*_~`]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 180);
          activeCfg.rememberOutboundMessageFor131047Replay(outWamid, cleanDestination, {
            alertTitle: `Payroll Voucher PDF (${safeWaFileName.replace(/\.pdf$/i, '')})`,
            alertDetails: signedBackupUrl
              ? `${compactCaption} | PDF: ${signedBackupUrl} (reply "PDF" for file)`
              : `${compactCaption} | Reply "PDF" to receive voucher attachment.`,
            requestedBy: 'Bounce Padel Payroll'
          });
          enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
            pdfBuffer,
            fileName: safeWaFileName,
            captionText,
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
          captionText,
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
      `${captionText}\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}`
    );
    if (sentFallback) {
      console.log(`[Payroll PDF] Delivered text+Vault link fallback for "${safeWaFileName}" to +${cleanDestination}.`);
      return { ok: true, mode: 'text_link_fallback', mediaId };
    }
  }

  if (signedBackupUrl && typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
    const winFallback = await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, cleanDestination, {
      text: `${captionText}\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}`,
      alertTitle: `Payroll Voucher PDF (${safeWaFileName.replace(/\.pdf$/i, '')})`,
      alertDetails: `Download PDF: ${signedBackupUrl} (or reply "PDF" for file)`,
      requestedBy: 'Bounce Padel Payroll'
    }).catch(() => null);
    if (winFallback && winFallback.ok !== false) {
      enqueueColdPdfVoucherForAutoDrop(cleanDestination, {
        pdfBuffer,
        fileName: safeWaFileName,
        captionText,
        signedBackupUrl,
        awaitingAsyncBounceOnly: false
      });
      return { ok: true, mode: 'window_aware_link_fallback', coldQueued: true, mediaId };
    }
  }

  return { ok: false, reason: lastMetaError || 'Document dispatch failed', mediaId };
}

// ====================================================================
// 1. QBO TRANSPORT, SUPABASE VAULT SYNC & SINGLE-FLIGHT OAUTH2 ROTATION
// ====================================================================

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
      // Pull latest refresh_token from Supabase WITHOUT recursing back into refreshQboToken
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
      return { __authError: true, status: 401 };
    }

    if (res.status === 503 || res.status === 504) {
      const errText = await res.text().catch(() => '');
      console.warn(`[QBO API Timeout/Gateway Warning] HTTP ${res.status} on ${method} (avoiding duplicate write retry): ${errText.slice(0, 200)}`);
      return null;
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`[QBO API Error]: QBO HTTP ${res.status}: ${errText}`);
      return null;
    }
    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      console.error(`[QBO API Timeout]: Aborted after ${QBO_REQUEST_TIMEOUT_MS}ms (under Intuit 45s ceiling) for ${trimmedPath.slice(0, 80)}`);
    } else {
      console.error('[QBO API Error]:', err.message);
    }
    return null;
  }
}

// ====================================================================
// 1B. DYNAMIC CATALOG, QBO INVENTORY QTY SYNC, TAX, ACCOUNTS & VENDORS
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

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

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

async function findOrCreateQboVendor(config, vendorDisplayName, phone = null, hstNumber = null) {
  if (!vendorDisplayName) return null;
  const cleanDisplay = String(vendorDisplayName).trim().replace(/\s+/g, ' ');
  if (!cleanDisplay || /^unknown\s*vendor$/i.test(cleanDisplay)) return null;

  const cleanHst = normalizeHstNumber(hstNumber);
  const cacheKey = cleanDisplay.toLowerCase();
  if (cachedVendorsMap.has(cacheKey) && !cleanHst) {
    return cachedVendorsMap.get(cacheKey);
  }

  const escaped = cleanDisplay.replace(/'/g, "\\'");

  try {
    const exactQuery = `select * from Vendor where DisplayName = '${escaped}' and Active in (true, false) MAXRESULTS 1`;
    const exactRes = await qboApiRequest(config, exactQuery);
    let existing = exactRes?.QueryResponse?.Vendor?.[0] || null;

    if (!existing) {
      const likeQuery = `select * from Vendor where DisplayName LIKE '%${escaped}%' and Active in (true, false) MAXRESULTS 3`;
      const likeRes = await qboApiRequest(config, likeQuery);
      const candidates = likeRes?.QueryResponse?.Vendor || [];
      existing = candidates.find(v => String(v.DisplayName || '').toLowerCase() === cacheKey) || candidates[0] || null;
    }

    if (existing) {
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
        await qboApiRequest(config, '/vendor', 'POST', patchObj).catch(() => {});
      }
      const ref = { value: String(existing.Id), name: existing.DisplayName };
      cachedVendorsMap.set(cacheKey, ref);
      return ref;
    }

    const createPayload = {
      DisplayName: cleanDisplay,
      PrintOnCheckName: cleanDisplay
    };
    if (phone) {
      createPayload.PrimaryPhone = { FreeFormNumber: String(phone).replace(/[^\d+]/g, '') };
    }
    if (cleanHst) {
      createPayload.BusinessNumber = cleanHst;
      createPayload.Notes = `CRA GST/HST #: ${cleanHst}`;
    }

    const createRes = await qboApiRequest(config, '/vendor', 'POST', createPayload);
    if (createRes?.Vendor) {
      const ref = { value: String(createRes.Vendor.Id), name: createRes.Vendor.DisplayName };
      cachedVendorsMap.set(cacheKey, ref);
      return ref;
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
    const res = await qboApiRequest(config, `select DocNumber, Id from Estimate MAXRESULTS 100`);
    const estimates = res?.QueryResponse?.Estimate || [];

    if (estimates.length > 0) {
      const numbers = estimates
        .map(e => parseInt(e.DocNumber || e.Id, 10))
        .filter(n => !isNaN(n));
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
    const res = await qboApiRequest(config, `select DocNumber, Id from Invoice MAXRESULTS 500`);
    const invoices = res?.QueryResponse?.Invoice || [];

    if (invoices.length > 0) {
      const numbers = invoices
        .map(inv => String(inv.DocNumber || '').trim())
        .filter(doc => /^\d+$/.test(doc))
        .map(doc => parseInt(doc, 10))
        .filter(n => Number.isFinite(n) && n > 0);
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

  const now = new Date();
  let parsedInvoices = qboData.QueryResponse.Invoice.map(inv => {
    const dueDate = inv.DueDate ? new Date(inv.DueDate) : now;
    const balance = parseFloat(inv.Balance) || 0;
    const diffTime = now.getTime() - dueDate.getTime();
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
  await dM(dispatchTarget, "⏳ Pulling live AR ledger from QuickBooks...");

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
    return await dM(dispatchTarget, report);
  } catch (error) {
    console.error('[CRITICAL] Headless Finance AR Exception:', error.message);
    return await dM(dispatchTarget, `⚠️ AR Ledger offline: ${error.message}`);
  }
}
// === END OF FINANCE.JS CHUNK 1 OF 3 ===
// === START OF FINANCE.JS CHUNK 2 OF 3 ===
// ====================================================================
// 3. HOLD-UNTIL-PAYOUT RECEIPTS, 24H DEDUP, 3-BUTTON REIMBURSE-NOW & REBOOT-PROOF AIRTABLE HYDRATION
// ====================================================================

const recentFinanceReceiptHashes = new Map(); // fingerprintKey -> { expenseRef, vendorName, totalAmountCad, submitterName, createdAtMs }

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

async function fetchOpenFinanceAssignmentsFromAirtable(config) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!activeCfg) return [];

  try {
    if (typeof activeCfg.getCachedOpenAssignments === 'function') {
      const cached = await activeCfg.getCachedOpenAssignments(true);
      if (Array.isArray(cached)) return cached;
    }

    const apiKey = String(activeCfg?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
    const baseId = String(activeCfg?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
    if (!apiKey || !baseId) return [];

    const endpoint = String(activeCfg?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
    const filter = encodeURIComponent(`AND({Status}!="Complete", {Status}!="Closed", {Status}!="Cancelled")`);
    const url = `${endpoint}/${baseId}/Daily%20Assignments?filterByFormula=${filter}&maxRecords=100`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res || !res.ok) return [];
      const data = await res.json();
      return Array.isArray(data?.records) ? data.records : [];
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.warn('[Finance Airtable Queue Fetch Warning]:', err.message);
    return [];
  }
}

function parseAirtableReceiptAssignment(record, liveWorkers = [], config = null) {
  try {
    if (!record || !record.id || !record.fields) return null;
    const f = record.fields;
    const statusStr = String(f['Status'] || '').trim().toLowerCase();
    const catStr = String(f['Task Category'] || '').trim().toLowerCase();
    const notes = String(f['Notes'] || '').trim();

    if (statusStr === 'complete' || statusStr === 'closed' || statusStr === 'cancelled') return null;

    // Strictly skip already-settled, company-card, immediate-reimbursed, or $0.00 return-slip rows
    if (/\[(?:COMPANY CARD RECEIPT|COMPANY CARD ROUTED|RECEIPT REIMBURSED ON BILL|REIMBURSED_IMMEDIATELY|ARCHIVED RETURN SLIP)/i.test(notes)) {
      return null;
    }

    const isReceiptRecord =
      catStr === 'expense receipt' ||
      /\[(?:RECEIPT\s+(?:PENDING PAYROLL|APPROVED FOR WORKER PAYOUT|STAGED)|EXPENSE RECEIPT TRIAGE)/i.test(notes);
    if (!isReceiptRecord) return null;

    // Match Pattern A (V6.5.2 / V6.5.4 Finance format):
    // [RECEIPT PENDING PAYROLL #GJ4M] Morris: $184.19 CAD (Inc. $21.19 tax) at Comfort Inn — Hotel room
    const headerMatchA = notes.match(
      /\[RECEIPT\s+(PENDING PAYROLL|APPROVED FOR WORKER PAYOUT)\s+#([A-Z0-9_-]+)\]\s*([^:]+):\s*\$([0-9,]+(?:\.[0-9]{1,2})?)\s*(CAD|USD)?/i
    );

    // Match Pattern B (`server.js` fallback format):
    // [EXPENSE RECEIPT TRIAGE #GJ4M] Worker: Morris | Merchant: Comfort Inn | Gross: $184.19 CAD
    const headerMatchB = !headerMatchA
      ? notes.match(/\[(?:EXPENSE RECEIPT TRIAGE|RECEIPT STAGED)[^\]]*?#([A-Z0-9_-]+)\]/i)
      : null;

    if (!headerMatchA && !headerMatchB) return null;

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

      const vendorMatch = notes.match(/\)\s+at\s+([^—\n|]+?)(?:\s+—|\s*\||\n|$)/i);
      if (vendorMatch) vendorName = String(vendorMatch[1]).trim();
      const summaryMatch = notes.match(/—\s*([^\n|]+)/);
      if (summaryMatch) itemsSummary = String(summaryMatch[1]).trim();
    } else if (headerMatchB) {
      expenseRef = String(headerMatchB[1] || expenseRef).trim().toUpperCase();
      const wHit = notes.match(/Worker:\s*([^|\n]+)/i);
      if (wHit) submitterName = String(wHit[1]).trim();
      const mHit = notes.match(/Merchant:\s*([^|\n($]+)/i);
      if (mHit) vendorName = String(mHit[1]).trim();
      const amtHit = notes.match(/\$\s*([0-9,]+(?:\.[0-9]{1,2})?)\s*(CAD|USD)?/i);
      if (amtHit) {
        rawOriginalAmount = Number(Math.max(0, parseFloat(String(amtHit[1] || '0').replace(/,/g, ''))).toFixed(2));
        currencyCode = String(amtHit[2] || (/\bUSD\b/i.test(notes) ? 'USD' : 'CAD')).toUpperCase() === 'USD' ? 'USD' : 'CAD';
      }
      const capHit = notes.match(/Caption:\s*"([^"]+)"/i);
      if (capHit) itemsSummary = String(capHit[1]).trim();
    }

    if (rawOriginalAmount <= 0) return null;

    const fxRate = currencyCode === 'USD' ? resolveUsdToCadRate(config) : 1;
    const cadExplicitMatch = notes.match(/CAD Equiv:\s*\$([0-9,]+(?:\.[0-9]{1,2})?)/i);
    const totalAmountCad = cadExplicitMatch
      ? Number(parseFloat(cadExplicitMatch[1].replace(/,/g, '')).toFixed(2))
      : Number((rawOriginalAmount * fxRate).toFixed(2));

    const taxMatch = notes.match(/Inc\.\s*\$([0-9,]+(?:\.[0-9]{1,2})?)\s*tax/i);
    const extractedTax = taxMatch ? Number(Math.max(0, parseFloat(taxMatch[1].replace(/,/g, ''))).toFixed(2)) : 0;

    const tenderMatch = notes.match(/\|\s*Tender:\s*([^\n|]+)/i);
    const paymentHint = tenderMatch ? String(tenderMatch[1]).trim() : '';
    const cardHit = notes.match(/(?:Card\s*\*|\*)(\d{4})\b/i);
    const cardLast4 = extractAnchoredCardLast4(paymentHint, cardHit ? cardHit[1] : '');

    const vaultMatch = notes.match(/(?:Vault|Receipt):\s*(https?:\/\/\S+)/i);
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
      : new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    const createdMs = record.createdTime ? new Date(record.createdTime).getTime() : Date.now();
    const status = tagState.includes('APPROVED') ? 'REIMBURSE' : 'PENDING_PAYROLL';

    return {
      receiptId: `DA_${expenseRef}_${record.id.slice(-4).toUpperCase()}`,
      expenseRef,
      submitterName: matchedWorker?.fields?.['Full Name'] || submitterName,
      workerName: matchedWorker?.fields?.['Full Name'] || submitterName,
      workerRecord: matchedWorker || null,
      workerId: linkedWorkerId || matchedWorker?.id || null,
      workerPhone,
      workerKeys,
      siteId: linkedSiteIds[0] || null,
      vendorName,
      merchant: vendorName,
      originalAmount: rawOriginalAmount,
      grossTotal: totalAmountCad,
      totalAmount: totalAmountCad, // Always normalized to CAD for QBO CAD Bill & Friday payout bundling
      extractedTax: currencyCode === 'CAD' ? extractedTax : 0,
      currencyCode,
      categoryName: /\b(?:rotary\s*hammer|hammer\s*drill|sds|grinder|laser\s*level|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(itemsSummary) && totalAmountCad >= 150
        ? 'Tools & Equipment'
        : 'Hardware & Supplies',
      itemsSummary,
      summary: itemsSummary,
      paymentHint,
      cardLast4,
      txnDate,
      signedReceiptUrl,
      dailyAssignmentRecordId: record.id,
      mediaBuffers: [],
      status,
      settledInBillId: null,
      createdAtMs: Number.isFinite(createdMs) ? createdMs : Date.now(),
      hydratedFromAirtable: true
    };
  } catch (err) {
    console.warn('[Receipt Hydrate Parse Warning]:', err.message);
    return null;
  }
}

async function hydratePendingReceiptsFromAirtable(config, preloadedAssignments = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    if (!activeCfg) return 0;

    const openAssignments = Array.isArray(preloadedAssignments)
      ? preloadedAssignments
      : await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);

    if (!Array.isArray(openAssignments) || openAssignments.length === 0) return 0;

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);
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
        docNumber: it.docNumber || ''
      }))
    };

    const primaryItem = batch.items[0] || {};
    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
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
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    if (!activeCfg) return { receipts: 0, payouts: 0, rentClaims: 0 };

    const openAssignments = await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);
    const receipts = await hydratePendingReceiptsFromAirtable(activeCfg, openAssignments);
    const payouts = await hydratePendingPayoutBatchesFromAirtable(activeCfg, openAssignments);
    const rentClaims = typeof hydratePendingRentClaimsFromAirtable === 'function'
      ? await hydratePendingRentClaimsFromAirtable(activeCfg, openAssignments)
      : 0;

    return { receipts, payouts, rentClaims };
  } catch (err) {
    console.warn('[hydrateAllDurableFinanceQueues Warning]:', err.message);
    return { receipts: 0, payouts: 0, rentClaims: 0 };
  }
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
    await hydratePendingReceiptsFromAirtable(activeCfg);
  }

  const targetKeys = new Set(getWorkerReceiptLookupKeys(workerRecord, workerName, workerPhone));
  if (targetKeys.size === 0) return [];

  const matches = [];
  for (const rec of pendingReceiptsById.values()) {
    if (rec.status !== 'REIMBURSE' && rec.status !== 'PENDING_PAYROLL') continue;
    if (rec.settledInBillId) continue;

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

    const purchasePayload = {
      PaymentType: 'Cash',
      TxnDate: receiptEntry.txnDate,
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
        TxnDate: receiptEntry.txnDate,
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
        qboTxnId: purchaseId
      });

      if (metrics && typeof metrics.incrementMetric === 'function') {
        metrics.incrementMetric('admin_hours_eliminated');
      }

      return {
        ok: true,
        purchaseId,
        accountName: expenseAccount.name,
        attachedCount,
        statusText: attachedCount > 0 ? 'Posted to QBO Expense + Photo Attached' : 'Posted to QBO Expense'
      };
    }

    return { ok: false, statusText: 'QBO Rejected Purchase Payload' };
  } catch (err) {
    console.warn('[Company Card Receipt QBO Error]:', err.message);
    return { ok: false, statusText: `QBO Error: ${err.message}` };
  }
}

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
  const submitterName = callerIdentity?.name || 'Field Tech';
  const workerRecord = callerIdentity?.workerRecord || batch.worker || null;
  const callerPhone = callerIdentity?.phone || batch.speakerPhone || dispatchTarget || '';
  const boundSite = batch.site || null;
  const workerLang = resolveWorkerPreferredLanguage(activeCfg, workerRecord, callerPhone);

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
    await sendWhatsAppMessage(dispatchTarget, dupMsg);
    return;
  }

  let analyzingNotice = "⏳ Analyzing receipt & staging for Payroll review...";
  if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
    analyzingNotice = await activeCfg.translateTextToTargetLanguage(analyzingNotice, workerLang).catch(() => analyzingNotice);
  }
  await sendWhatsAppMessage(dispatchTarget, analyzingNotice);

  const combinedCaption = batch.items.map(i => String(i.caption || '').trim()).filter(Boolean).join(' ');

  const prompt = `You are the Titan OS Financial Copilot for Bounce Padel.
Extract from this receipt/invoice/hotel folio:
- vendor: merchant/hotel/store name
- merchant_city: city/municipality printed on receipt header if visible, else ""
- total_amount: gross total paid (including all taxes/HST); 0 if $0.00 return/exchange slip
- is_return_or_zero_slip: true if $0.00 return slip, refund, or void copy
- tax_amount: printed tax/HST/GST/QST amount (0 if none or exempt)
- currency: "USD" ONLY if US$, USD, or a US state/ZIP address is printed; otherwise "CAD"
- category: best fit from ["Tools & Equipment", "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office"] (choose "Tools & Equipment" for power tools >= $150 like rotary hammer drills, grinders, laser levels, suction lifters)
- date: transaction date (YYYY-MM-DD)
- items_summary: concise 4-10 word summary of purchased items or room # / folio #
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

    const vendorName = String(extracted.vendor || 'Merchant').trim();
    const merchantCity = String(extracted.merchant_city || '').trim();
    const rawTotal = Number(Math.max(0, parseFloat(extracted.total_amount) || 0).toFixed(2));
    const isZeroOrReturn = Boolean(extracted.is_return_or_zero_slip === true || rawTotal <= 0.01);
    const extractedTaxRaw = Number(Math.max(0, parseFloat(extracted.tax_amount) || 0).toFixed(2));
    const currencyCode = String(extracted.currency || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';
    const fxRate = currencyCode === 'USD' ? resolveUsdToCadRate(activeCfg) : 1;
    const totalAmountCad = Number((rawTotal * fxRate).toFixed(2));
    const extractedTaxCad = currencyCode === 'CAD' ? extractedTaxRaw : 0;

    // Cross-city receipt travel drift check (clears stale court bindings when crew travels to a new city)
    if ((vendorName || merchantCity) && typeof activeCfg?.evaluateCrossCityReceiptBindingDrift === 'function') {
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

    let categoryName = String(extracted.category || 'Hardware & Supplies').trim();
    const itemsSummary = String(extracted.items_summary || combinedCaption || categoryName).trim();
    if (
      totalAmountCad >= 150 &&
      /\b(?:rotary\s*hammer|hammer\s*drill|sds|angle\s*grinder|laser\s*level|suction\s*cup|power\s*tool|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(`${itemsSummary} ${combinedCaption}`)
    ) {
      categoryName = 'Tools & Equipment';
    }

    const paymentHint = String(extracted.payment_hint || '').trim();
    const cardLast4 = extractAnchoredCardLast4(paymentHint, extracted.card_last4 || '');
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(extracted.date || ''))
      ? extracted.date
      : new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    // Quietly archive $0.00 return/exchange slips without firing a Payroll approval card
    if (isZeroOrReturn) {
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
          'Notes': `[ARCHIVED RETURN SLIP / $0.00] ${submitterName} at ${vendorName} — ${itemsSummary}${slipUrl ? `\nVault: ${slipUrl}` : ''}`
        };
        if (workerRecord?.id) daZero['Worker'] = [workerRecord.id];
        if (boundSite?.id) daZero['Sites'] = [boundSite.id];
        await writer('Daily Assignments', daZero).catch(() => {});
      }
      let zeroAck = `🧾 *Return / $0.00 Slip Archived:* Logged your *${vendorName}* slip to the audit vault (\`$0.00\` payout impact).`;
      if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        zeroAck = await activeCfg.translateTextToTargetLanguage(zeroAck, workerLang).catch(() => zeroAck);
      }
      await sendWhatsAppMessage(dispatchTarget, zeroAck);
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
      await sendWhatsAppMessage(dispatchTarget, dupSemAck);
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
    let workerAck =
      `🧾 *Receipt Captured (#${expenseRef})*\n` +
      `• *Merchant:* ${vendorName}\n` +
      `• *Total:* $${totalAmountCad.toFixed(2)} CAD${usdNoteWorker}${taxLine}\n` +
      `• *Summary:* ${itemsSummary}\n` +
      `_Staged for Payroll review._`;

    if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
      workerAck = await activeCfg.translateTextToTargetLanguage(workerAck, workerLang).catch(() => workerAck);
    }
    await sendWhatsAppMessage(dispatchTarget, workerAck);

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg);
    const buttonsFn = sendWhatsAppButtons || activeCfg?.sendWhatsAppButtons;

    const verifiedCards = getVerifiedCompanyCardsList(activeCfg);
    const fuzzyTarget = cardLast4 ? (activeCfg?.companyCards?.thermalFuzzyHints?.[cardLast4] || null) : null;
    const activeFloat = typeof activeCfg?.getActiveTravelFloatForWorker === 'function'
      ? activeCfg.getActiveTravelFloatForWorker(workerRecord, normWorkerPhone)
      : null;

    let tenderBadge = '';
    if (cardLast4 && verifiedCards.includes(cardLast4)) {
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

    const payrollCard =
      `🧾 *TITAN OS | PAYROLL RECEIPT TRIAGE (#${expenseRef})*\n` +
      `──────────────────────────────\n` +
      `👤 *Worker:* *${submitterName}*\n` +
      `🏪 *Merchant:* ${vendorName} (${txnDate})\n` +
      `🛠️ *Items:* ${itemsSummary} _(${categoryName})_\n` +
      `💰 *Gross Total:* *$${totalAmountCad.toFixed(2)} CAD*` +
      `${extractedTaxCad > 0 ? ` (incl. $${extractedTaxCad.toFixed(2)} HST)` : ''}${usdCardLine}${tenderBadge}${floatLine}\n` +
      `──────────────────────────────\n` +
      `• *Reimburse (Friday):* Bundles 100% gross onto ${submitterName}'s Friday payout.\n` +
      `• *⚡ Reimburse Now:* Posts immediate QBO Bill + PDF Voucher for instant e-Transfer.\n` +
      `• *Company Card → QBO:* Posts to QBO Expenses ($0.00 worker payout / deducts float).`;

    const threeButtons = [
      { id: `RCPT_REIMB_${expenseRef}`, title: 'Reimburse (Friday)' },
      { id: `REIMB_NOW_${expenseRef}`, title: '⚡ Reimburse Now' },
      { id: `RCPT_CORP_${expenseRef}`, title: 'Company Card → QBO' }
    ];

    for (const approverPhone of payrollApprovers) {
      if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, approverPhone, {
          text: payrollCard,
          buttons: threeButtons,
          alertTitle: `Receipt #${expenseRef} — ${submitterName}`,
          alertDetails: `${vendorName} ($${totalAmountCad.toFixed(2)} CAD) — reply "Pending" to review.`,
          requestedBy: submitterName
        });
      } else if (typeof buttonsFn === 'function') {
        await buttonsFn(activeCfg, approverPhone, payrollCard, threeButtons);
      } else {
        await sendWhatsAppMessage(
          approverPhone,
          `${payrollCard}\n\nReply \`RCPT_REIMB_${expenseRef}\`, \`REIMB_NOW_${expenseRef}\`, or \`RCPT_CORP_${expenseRef}\`.`
        );
      }
    }
  } catch (e) {
    console.error('[Receipt Engine Error]:', e);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to extract receipt data: ${e.message}`);
  }
}

/**
 * Native 3rd-Button `⚡ Reimburse Now` Handler (`handleImmediateReceiptReimbursement`):
 * Posts an immediate standalone 100% pass-through QBO Supplier Bill (`RMB-MMDD-<REF>`, `$0.00`
 * double-tax on gross receipt total), attaches both the receipt image and 1-page CRA PDF
 * Reimbursement Voucher in QBO, marks the Airtable `Daily Assignments` row `Complete`
 * (`[REIMBURSED_IMMEDIATELY ON BILL #...]`) and removes it from `pendingReceiptsById` so Friday
 * payroll CANNOT double-pay it, registers `>= $150` durable tools to `Equipment`, and sends the PDF
 * voucher to both Payroll and the worker (cold-window safe + auto-drop queued).
 */
async function handleImmediateReceiptReimbursement(
  config,
  rawExpenseRef,
  approverIdentity = null,
  approverDispatchTarget = '',
  sendWhatsAppMessageOverride = null,
  airtableWriteOverride = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const sendMsg = sendWhatsAppMessageOverride || ((t, m) => {
    if (typeof activeCfg?.sendWhatsAppMessage === 'function') return activeCfg.sendWhatsAppMessage(t, m);
    return Promise.resolve(false);
  });
  const writer = airtableWriteOverride || activeCfg?.airtableWriteWithAutoDrop;

  try {
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, approverDispatchTarget);
    if (!authorized) {
      await sendMsg(approverDispatchTarget, `🔒 *Payroll Access Restricted*\nImmediate receipt reimbursement requires the *Payroll* role pill.`);
      return true;
    }

    const cleanRef = String(rawExpenseRef || '').replace(/^(?:REIMB_NOW_|RCPT_NOW_|#)/i, '').trim().toUpperCase();
    if (!cleanRef) return false;

    let entry = findPendingReceiptByAnyRef(cleanRef);
    if (!entry) {
      await hydratePendingReceiptsFromAirtable(activeCfg);
      entry = findPendingReceiptByAnyRef(cleanRef);
    }

    if (!entry) {
      return false;
    }

    if (entry.status === 'SETTLED' || entry.settledInBillId) {
      await sendMsg(approverDispatchTarget, `ℹ️ Receipt *#${entry.expenseRef}* was already reimbursed on Bill #${entry.settledInBillId || 'Issued'}.`);
      return true;
    }

    const grossCad = Number(Number(entry.totalAmount || entry.grossTotal || 0).toFixed(2));
    if (!Number.isFinite(grossCad) || grossCad <= 0) {
      await sendMsg(approverDispatchTarget, `⚠️ Receipt *#${entry.expenseRef}* has a $0.00 amount and cannot be reimbursed.`);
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
    const workerName = String(wf['Full Name'] || entry.submitterName || 'Field Operative').trim();
    const vendorName = String(wf['QBO Vendor Name'] || workerName).trim();
    const normWorkerPhone = normalizeE164Digits(wf['WhatsApp Number'] || entry.workerPhone || '');
    const workerLang = resolveWorkerPreferredLanguage(activeCfg, freshWorker, normWorkerPhone);

    await sendMsg(
      approverDispatchTarget,
      `⚡ Posting immediate 100% pass-through QBO Supplier Bill & 1-page PDF Reimbursement Voucher for *${workerName}* (\`#${entry.expenseRef}\` — *$${grossCad.toFixed(2)} CAD*)...`
    );

    const issueDate = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const mmdd = issueDate.slice(5).replace('-', '');
    const targetDocNum = `RMB-${mmdd}-${entry.expenseRef}`.slice(0, 21);
    const usdTag = entry.currencyCode === 'USD' && entry.originalAmount
      ? ` [Converted from $${Number(entry.originalAmount).toFixed(2)} USD]`
      : '';
    const reimbSummary = `${entry.vendorName} ($${grossCad.toFixed(2)} CAD${usdTag} — ${String(entry.itemsSummary || '').slice(0, 85)})`;

    const billRes = await createQboVendorBill(activeCfg, {
      vendorName,
      workerPhone: normWorkerPhone,
      amount: grossCad,
      subtotal: 0,
      reimbursement: grossCad,
      reimbursementDescription: `Immediate Out-of-Pocket Receipt #${entry.expenseRef} (${entry.categoryName || 'Supplies'}): ${reimbSummary}`,
      reimbursementCategoryHint: entry.categoryName || 'Hardware & Supplies',
      hstNumber: null,
      hstAmount: 0,
      description: `Immediate Field Reimbursement #${entry.expenseRef} — ${entry.vendorName}`,
      memo: `Titan OS Immediate Reimbursement (#${entry.expenseRef}) — ${workerName} — Excluded from Friday batch`,
      txnDate: issueDate,
      docNumber: targetDocNum
    });

    const qboBillId = billRes?.ok ? String(billRes.billId || '') : '';
    const qboDocNumber = billRes?.ok ? String(billRes.docNumber || targetDocNum) : targetDocNum;

    let receiptPhotoAttached = false;
    if (qboBillId) {
      let buffersToAttach = Array.isArray(entry.mediaBuffers) ? entry.mediaBuffers.filter(m => m?.buffer) : [];
      if (buffersToAttach.length === 0 && entry.signedReceiptUrl) {
        const refetched = await fetchBinaryBufferFromUrl(entry.signedReceiptUrl);
        if (refetched?.buffer) buffersToAttach = [refetched];
      }
      for (let idx = 0; idx < buffersToAttach.length; idx++) {
        const m = buffersToAttach[idx];
        const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
        const ok = await attachFileToQboEntity(
          activeCfg,
          'Bill',
          qboBillId,
          m.buffer,
          `ImmediateReceipt_${entry.expenseRef}_${idx + 1}.${ext}`,
          m.mimeType || 'image/jpeg',
          entry.signedReceiptUrl || null
        );
        if (ok) receiptPhotoAttached = true;
      }
    }

    const pdfBuffer = buildSubcontractorVoucherPdfBuffer({
      docNumber: qboDocNumber,
      billId: qboBillId || entry.expenseRef,
      issueDate,
      vendorName,
      workerName,
      workerPhone: normWorkerPhone,
      hstNumber: null,
      siteOrContext: `Immediate Receipt #${entry.expenseRef} (${entry.vendorName})`,
      description: `100% Out-of-Pocket Expense Reimbursement — ${entry.vendorName}`,
      rateBasis: '100% Gross Receipt Pass-Through',
      subtotalCad: 0,
      hstAmountCad: 0,
      reimbursementCad: grossCad,
      reimbursementSummary: reimbSummary,
      isAmended: false,
      amountCad: grossCad
    });

    const safeVendorSlug = vendorName.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 22) || 'Contractor';
    const pdfFileName = `Reimbursement_${safeVendorSlug}_${qboDocNumber}.pdf`;
    const signedPdfUrl = await archivePdfToSupabaseVault(activeCfg, pdfBuffer, pdfFileName);
    const qboPdfAttached = qboBillId
      ? await attachFileToQboEntity(activeCfg, 'Bill', qboBillId, pdfBuffer, pdfFileName, 'application/pdf', signedPdfUrl)
      : false;

    let toolReg = null;
    if (typeof activeCfg?.upsertDurableToolPurchaseToEquipmentTable === 'function') {
      toolReg = await activeCfg.upsertDurableToolPurchaseToEquipmentTable(activeCfg, {
        assetSummary: entry.itemsSummary || entry.vendorName,
        merchantName: entry.vendorName,
        grossAmountCad: grossCad,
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
      await writer('Daily Assignments', {
        'Status': 'Complete',
        'End Time': new Date().toISOString(),
        'Notes': (
          `[REIMBURSED_IMMEDIATELY ON BILL #${qboDocNumber}] Approved by ${approverIdentity?.name || 'Payroll'} | ` +
          `Worker: ${workerName} | Merchant: ${entry.vendorName} | Total Approved: $${grossCad.toFixed(2)} CAD` +
          (qboBillId ? ` | QBO Bill ID #${qboBillId}` : '') +
          (toolReg?.registered ? ` | Registered to Equipment: ${toolReg.assetTitle}` : '') +
          (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '') +
          (signedPdfUrl ? `\nVoucher PDF: ${signedPdfUrl}` : '')
        )
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    recordSettledBookkeepingEvent({
      kind: 'SUBCONTRACTOR_BILL',
      docNumber: qboDocNumber,
      qboBillId: qboBillId || qboDocNumber,
      workerName,
      vendorName,
      subtotal: 0,
      hstAmount: 0,
      hstNumber: null,
      reimbursement: grossCad,
      totalAmount: grossCad,
      context: `Immediate Receipt #${entry.expenseRef}`
    });

    let workerPdfMode = 'skipped';
    if (normWorkerPhone) {
      const workerCaption = buildLocalizedVoucherCaption({
        workerLanguage: workerLang,
        vendorName,
        docNumber: qboDocNumber,
        description: `Immediate Reimbursement — ${entry.vendorName} (#${entry.expenseRef})`,
        amountCad: grossCad,
        hstNumber: null,
        hstAmountCad: 0,
        reimbursementCad: grossCad,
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

    const approverSummary =
      `⚡ *TITAN OS | IMMEDIATE REIMBURSEMENT POSTED (#${entry.expenseRef})*\n` +
      `──────────────────────────────\n` +
      `👤 *Operative:* *${workerName}* (_${vendorName}_)\n` +
      `🏪 *Merchant:* ${entry.vendorName}${usdTag}\n` +
      `📄 *QBO Bill / Voucher:* \`#${qboDocNumber}\`${qboBillId ? ` (ID #${qboBillId})` : ''}\n` +
      `💰 *Immediate Payout:* *$${grossCad.toFixed(2)} CAD* _(100% incl. tax)_\n` +
      `📎 *QBO Attachments:* ${receiptPhotoAttached ? 'Receipt Photo' : 'Photo Link'} + ${qboPdfAttached ? '1-Page PDF Voucher' : 'Vault PDF'}\n` +
      crewPdfStatusLine +
      (toolReg?.registered ? `🧰 *Equipment Registry:* Auto-added *${toolReg.assetTitle}* to Airtable \`Equipment\`\n` : '') +
      `🔒 *Friday Dedup Lock:* Marked \`REIMBURSED_IMMEDIATELY\` (excluded from Friday payroll)\n` +
      `──────────────────────────────\n` +
      `🏦 *SEND INTERAC E-TRANSFER NOW:* *$${grossCad.toFixed(2)} CAD* to *${workerName}*${normWorkerPhone ? ` (+${normWorkerPhone})` : ''}.`;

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

    return true;
  } catch (err) {
    console.error('[handleImmediateReceiptReimbursement Error]:', err.message);
    await sendMsg(approverDispatchTarget, `⚠️ Immediate reimbursement error: ${err.message}`);
    return true;
  }
}

async function handleReceiptDecision(
  config,
  buttonOrCommandId,
  dispatchTarget,
  sendWhatsAppMessage,
  airtableWriteWithAutoDrop = null
) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendWhatsAppMessage(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nReceipt reimbursement decisions require the *Payroll* role pill.`
      );
      return null;
    }

    const raw = String(buttonOrCommandId || '').trim();
    if (raw.startsWith('REIMB_NOW_') || raw.startsWith('RCPT_NOW_')) {
      return await handleImmediateReceiptReimbursement(
        activeCfg,
        raw,
        null,
        dispatchTarget,
        sendWhatsAppMessage,
        airtableWriteWithAutoDrop
      );
    }

    const isAccept = raw.startsWith('RCPT_ACCEPT_') || raw.startsWith('RCPT_REIMB_');
    const isCompany = raw.startsWith('RCPT_COMPANY_') || raw.startsWith('RCPT_CORP_');
    if (!isAccept && !isCompany) return null;

    const receiptLookupKey = raw.replace(/^RCPT_(?:ACCEPT|REIMB|COMPANY|CORP)_/i, '').trim();
    let entry = findPendingReceiptByAnyRef(receiptLookupKey);

    if (!entry) {
      await hydratePendingReceiptsFromAirtable(activeCfg);
      entry = findPendingReceiptByAnyRef(receiptLookupKey);
    }

    if (!entry) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Receipt *#${receiptLookupKey}* was already processed or expired.`);
      return null;
    }

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    if (isAccept) {
      entry.status = 'REIMBURSE';
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        const taxTag = `(Inc. $${Number(entry.extractedTax || 0).toFixed(2)} tax)`;
        const tenderTag = entry.cardLast4 ? ` | Tender: Card *${entry.cardLast4}` : (entry.paymentHint ? ` | Tender: ${entry.paymentHint}` : '');
        const vaultTag = entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '';
        writer('Daily Assignments', {
          'Notes': `[RECEIPT APPROVED FOR WORKER PAYOUT #${entry.expenseRef}] ${entry.submitterName}: $${entry.totalAmount.toFixed(2)} CAD ${taxTag} at ${entry.vendorName} — ${entry.itemsSummary || 'queued for weekly payout'}${tenderTag}${vaultTag}`
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendWhatsAppMessage(
        dispatchTarget,
        `✅ *Approved for Friday Reimbursement (#${entry.expenseRef})*\n` +
        `• *Worker:* ${entry.submitterName}\n` +
        `• *Pass-Through Amount:* *$${entry.totalAmount.toFixed(2)} CAD* (100% incl. HST)\n` +
        `_Durably staged in Airtable & automatically bundled onto ${entry.submitterName}'s next weekly hours / court payout card._`
      );
      return { ok: true, mode: 'REIMBURSE', receiptId: entry.receiptId, expenseRef: entry.expenseRef };
    }

    entry.status = 'COMPANY_CARD';
    pendingReceiptsById.delete(entry.receiptId);

    await sendWhatsAppMessage(
      dispatchTarget,
      `⏳ Routing *#${entry.expenseRef}* (${entry.vendorName} — $${entry.totalAmount.toFixed(2)} CAD) directly to QuickBooks as a Company Card / Float expense...`
    );

    const qboOutcome = await postCompanyExpenseReceiptToQbo(activeCfg, entry);

    // Auto-register durable power tools (>= $150) purchased on company card / float to Airtable `Equipment`
    let corpToolReg = null;
    if (typeof activeCfg?.upsertDurableToolPurchaseToEquipmentTable === 'function') {
      corpToolReg = await activeCfg.upsertDurableToolPurchaseToEquipmentTable(activeCfg, {
        assetSummary: entry.itemsSummary || entry.vendorName,
        merchantName: entry.vendorName,
        grossAmountCad: entry.totalAmount,
        purchaseDateIso: entry.txnDate,
        receiptPhotoUrl: entry.signedReceiptUrl,
        workerRecord: entry.workerRecord || null,
        workerName: entry.submitterName,
        siteRecord: null
      }).catch(() => null);
    }

    if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
      writer('Daily Assignments', {
        'Status': 'Complete',
        'Notes': `[COMPANY CARD RECEIPT -> QBO #${entry.expenseRef}] ${entry.submitterName}: $${entry.totalAmount.toFixed(2)} CAD at ${entry.vendorName} (${qboOutcome.statusText}). Excluded from personal reimbursement.`
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    await sendWhatsAppMessage(
      dispatchTarget,
      `🏢 *Company Card / Float Receipt Routed (#${entry.expenseRef})*\n` +
      `• *Merchant:* ${entry.vendorName} ($${entry.totalAmount.toFixed(2)} CAD)\n` +
      `• *Worker Payout:* Excluded ($0.00 personal reimbursement)\n` +
      (corpToolReg?.registered ? `• *Equipment Registry:* Added *${corpToolReg.assetTitle}*\n` : '') +
      `• *QuickBooks:* ${qboOutcome.statusText}${qboOutcome.accountName ? ` (_${qboOutcome.accountName}_)` : ''}`
    );

    return { ok: qboOutcome.ok, mode: 'COMPANY_CARD', receiptId: entry.receiptId, expenseRef: entry.expenseRef, qboOutcome };
  } catch (err) {
    console.error('[handleReceiptDecision Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error processing receipt decision: ${err.message}`);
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
  docNumber = null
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
      return { ok: false, error: `Could not resolve or create QBO Supplier "${vendorName}"` };
    }

    const laborAccount = await resolveQboExpenseAccount(activeCfg, 'Subcontractor Installation Labour', description);
    const reimbAccount = cleanReimb > 0
      ? await resolveQboExpenseAccount(activeCfg, reimbursementCategoryHint, reimbursementDescription || 'Out-of-pocket receipt reimbursement')
      : laborAccount;

    const laborTaxCodeRef = await resolveQboTaxCode(activeCfg, hasHst);
    const exemptTaxCodeRef = await resolveQboTaxCode(activeCfg, false);
    const effectiveDate = txnDate || new Date().toISOString().slice(0, 10);
    let cleanDocNum = docNumber ? String(docNumber).slice(0, 21) : null;

    const hstMemoSuffix = hasHst && cleanSubtotal > 0
      ? ` | CRA HST #: ${cleanHst} (13% HST: $${cleanHstAmount.toFixed(2)})`
      : ' | HST: Not Registered / Exempt';
    const reimbMemoSuffix = cleanReimb > 0
      ? ` | Out-of-Pocket Receipts (100% Gross Incl. HST): $${cleanReimb.toFixed(2)}`
      : '';
    const finalMemo = `${memo || description}${hstMemoSuffix}${reimbMemoSuffix}`;

    if (cleanDocNum) {
      const escapedDoc = cleanDocNum.replace(/'/g, "\\'");
      const dupCheck = await qboApiRequest(
        activeCfg,
        `select Id, DocNumber, TotalAmt from Bill where VendorRef = '${vendorRef.value}' and DocNumber = '${escapedDoc}' MAXRESULTS 1`
      );
      const existingBill = dupCheck?.QueryResponse?.Bill?.[0];
      if (existingBill) {
        const existingTotal = Number(parseFloat(existingBill.TotalAmt || 0).toFixed(2));
        if (Math.abs(existingTotal - expectedTotal) <= 0.02) {
          console.log(`[QBO Bill Idempotency] Bill #${cleanDocNum} ($${existingTotal.toFixed(2)}) already exists (ID ${existingBill.Id}). Reusing.`);
          return {
            ok: true,
            alreadyExisted: true,
            billId: existingBill.Id,
            docNumber: existingBill.DocNumber || existingBill.Id,
            vendorName: vendorRef.name,
            subtotal: cleanSubtotal,
            reimbursement: cleanReimb,
            hstNumber: cleanHst,
            hstAmount: cleanHstAmount,
            amount: existingTotal || expectedTotal,
            accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name
          };
        }
        const suffix = `-${Math.floor(2 + Math.random() * 8)}`;
        cleanDocNum = `${cleanDocNum.slice(0, 21 - suffix.length)}${suffix}`;
      }
    }

    const billLines = [];
    if (cleanSubtotal > 0) {
      billLines.push({
        Id: String(billLines.length + 1),
        Amount: cleanSubtotal,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: description,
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
        Description: reimbursementDescription || 'Out-of-Pocket Expense Reimbursement (100% Gross Incl. Merchant HST)',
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
          Description: hasHst ? `${description} (Inc. 13% HST #${cleanHst})` : description,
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
          Description: reimbursementDescription || 'Out-of-Pocket Expense Reimbursement (100% Gross Incl. Merchant HST)',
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
        billId: res.Bill.Id,
        docNumber: res.Bill.DocNumber || res.Bill.Id,
        vendorName: vendorRef.name,
        subtotal: cleanSubtotal,
        reimbursement: cleanReimb,
        hstNumber: cleanHst,
        hstAmount: cleanHstAmount,
        amount: postedTotal,
        accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name
      };
    }

    return { ok: false, error: 'QuickBooks rejected Bill creation payload' };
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
  const issueDate = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  const rateBasis = item.hours && item.hourlyRate
    ? `${item.hours} hrs @ $${Number(item.hourlyRate).toFixed(2)}/hr`
    : (item.payTier ? `Flat Rate (${item.payTier})` : 'Approved Rate');

  const safeVendorSlug = String(billResult.vendorName || item.workerName || 'Contractor')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26);
  const safeDocSlug = String(billResult.docNumber || billResult.billId || 'Voucher')
    .replace(/[^A-Za-z0-9_-]+/g, '');
  const fileName = `Invoice_${safeVendorSlug}_${safeDocSlug}.pdf`;

  const effectiveHstNumber = billResult.hstNumber || item.hstNumber || null;
  const effectiveHstAmount = Number(billResult.hstAmount ?? item.hstAmount ?? 0);
  const effectiveReimb = Number(billResult.reimbursement ?? item.reimbursement ?? 0);
  const effectiveSubtotal = Number(billResult.subtotal ?? item.subtotal ?? Math.max(0, billResult.amount - effectiveHstAmount - effectiveReimb));
  const isAmended = Boolean(billResult.isAmended);

  let pdfBuffer = null;
  let qboAttached = false;
  let whatsappSent = false;
  let coldTemplateQueued = false;
  let deliveredToPayrollCopy = false;
  let receiptPhotosAttached = 0;

  try {
    pdfBuffer = buildSubcontractorVoucherPdfBuffer({
      docNumber: billResult.docNumber,
      billId: billResult.billId,
      issueDate,
      vendorName: billResult.vendorName,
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
      isAmended,
      amountCad: billResult.amount
    });
  } catch (pdfErr) {
    console.error('[Payroll PDF Build Error]:', pdfErr.message);
    return { whatsappSent: false, coldTemplateQueued: false, deliveredToPayrollCopy: false, qboAttached: false, receiptPhotosAttached: 0 };
  }

  const signedVaultUrl = await archivePdfToSupabaseVault(activeCfg, pdfBuffer, fileName);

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

  const resolvedLang = resolveWorkerPreferredLanguage(activeCfg, null, item.workerPhone) || item.workerLanguage || 'English';
  const captionText = buildLocalizedVoucherCaption({
    workerLanguage: resolvedLang,
    vendorName: billResult.vendorName,
    docNumber: billResult.docNumber,
    description: item.description,
    amountCad: billResult.amount,
    hstNumber: effectiveHstNumber,
    hstAmountCad: effectiveHstAmount,
    reimbursementCad: effectiveReimb,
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
  if (cleanPayrollTarget && (!whatsappSent || isAmended) && cleanPayrollTarget !== cleanWorkerTarget) {
    const payrollCaption = !whatsappSent
      ? (coldTemplateQueued
          ? `📎 *PAYROLL COPY (${item.workerName || billResult.vendorName} >24h Window)*\nTitan sent their Vault PDF link via Utility template & queued the PDF to auto-drop when they reply (backup copy attached here):\n\n${captionText}`
          : `📎 *PAYROLL COPY (Contractor 24h Window Closed)*\nForward this PDF voucher to *${item.workerName || billResult.vendorName}* alongside your e-Transfer:\n\n${captionText}`)
      : `📎 *AMENDED PDF TAX VOUCHER COPY (#${billResultObjSafeDoc(billResult)})*\n${billResult.vendorName} — *$${Number(billResult.amount || 0).toFixed(2)} CAD* (incl. $${effectiveHstAmount.toFixed(2)} HST)`;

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

    await hydratePendingReceiptsFromAirtable(activeCfg);

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, allWorkers);
    const freshLeadWorker = resolveFreshWorkerRecord(liveWorkers, leadWorker, leadWorker?.id);

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const targetApprovers = payrollApprovers.length > 0
      ? payrollApprovers
      : (executivePhone ? [normalizeE164Digits(executivePhone)] : []);

    if (targetApprovers.length === 0) return null;

    const siteName = String(site.fields?.['Site Name'] || 'Completed Court').trim();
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

    for (const [workerId, w] of candidateMap.entries()) {
      if (isExecutiveNonBillableWorker(w)) continue;
      const f = w.fields || {};
      const fullName = String(f['Full Name'] || 'Installer').trim();
      const qboVendorName = String(f['QBO Vendor Name'] || fullName).trim();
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
          description: `${siteName} — ${scopeLabel} (${fullName})`,
          docNumber: `${siteName.replace(/[^A-Za-z0-9]/g, '').slice(0, 10)}-${fullName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase()}-${new Date().toISOString().slice(5, 10).replace('-', '')}`
        });
      } else {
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
          await sendWhatsAppButtons(activeCfg, approverPhone, workerCard, [
            { id: `QBO_POST_BILLS_${batchId}`, title: 'Post Bill to QBO' },
            { id: `QBO_SKIP_BILLS_${batchId}`, title: 'Hold / Skip' }
          ]);
        } else if (typeof sendWhatsAppMessage === 'function') {
          await sendWhatsAppMessage(approverPhone, workerCard);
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
        await sendWhatsAppMessage(approverPhone, heldNotice);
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
    const workerName = String(f['Full Name'] || 'Crew Member').trim();
    const vendorName = String(f['QBO Vendor Name'] || workerName).trim();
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
      await sendWhatsAppMessage(workerDispatchTarget, ackText);
    }

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const targetApprovers = payrollApprovers.length > 0
      ? payrollApprovers
      : (executivePhone ? [normalizeE164Digits(executivePhone)] : []);

    if (targetApprovers.length === 0) return null;

    if (hourlyRate <= 0) {
      if (typeof sendWhatsAppMessage === 'function') {
        for (const approverPhone of targetApprovers) {
          await sendWhatsAppMessage(
            approverPhone,
            `⏱️ *WEEKLY HOURS RECEIVED (PAYROLL DESK)*\n👤 *Worker:* ${workerName}\n🕒 *Reported:* ${hours} hrs\n💬 *Message:* "${rawMessage}"\n⚠️ No \`Hourly Rate\` set in Airtable Workers.`
          );
        }
      }
      return null;
    }

    const subtotal = Number((hours * hourlyRate).toFixed(2));
    const tax = computeSubcontractorTaxBreakdown(subtotal, rawHst, reimbTotal);
    const weekEnding = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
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
                     `💬 *Raw Note:* "${String(rawMessage).slice(0, 90)}"\n` +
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
        await sendWhatsAppButtons(activeCfg, approverPhone, execCard, buttons);
      } else if (typeof sendWhatsAppMessage === 'function') {
        await sendWhatsAppMessage(approverPhone, execCard);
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

async function executeApprovedQboPayoutBatch(config, batchId, dispatchTarget, sendWhatsAppMessage, airtableWriteWithAutoDrop = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    pruneExpiredPayoutBatches();

    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendWhatsAppMessage(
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
          'Notes': `[PAYOUT_BATCH_SKIPPED #${skipId}] Held by Payroll on ${new Date().toISOString().slice(0, 10)}.`
        }, skippedBatch.dailyAssignmentRecordId).catch(() => {});
      }
      await sendWhatsAppMessage(dispatchTarget, `⏸️ Payout batch *#${skipId}* held — no Bill posted to QuickBooks and no PDF voucher sent.`);
      return { skipped: true };
    }

    let batch = pendingPayoutBatches.get(cleanId);
    if (!batch) {
      await hydratePendingPayoutBatchesFromAirtable(activeCfg);
      batch = pendingPayoutBatches.get(cleanId);
    }

    if (!batch) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Payout batch *#${cleanId}* already processed or expired.`);
      return null;
    }

    pendingPayoutBatches.delete(cleanId);

    await hydratePendingReceiptsFromAirtable(activeCfg);
    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);

    await sendWhatsAppMessage(
      dispatchTarget,
      `⏳ Posting ${batch.items.length} Supplier Bill(s) to QuickBooks & generating PDF tax voucher(s)...`
    );

    const successes = [];
    const failures = [];
    let pdfsDelivered = 0;
    let qboPdfsAttached = 0;
    let totalPosted = 0;

    for (const item of batch.items) {
      const freshW = resolveFreshWorkerRecord(liveWorkers, null, item.workerId, item.workerName, item.vendorName, item.workerPhone);
      if (freshW?.fields) {
        const liveHst = normalizeHstNumber(freshW.fields['HST Number']);
        if (liveHst) item.hstNumber = liveHst;
        if (freshW.fields['QBO Vendor Name']) item.vendorName = String(freshW.fields['QBO Vendor Name']).trim();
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

      item.bundledReceipts = activeReceipts;
      item.hstNumber = recomputedTax.hstNumber;
      item.hstAmount = recomputedTax.hstAmount;
      item.reimbursement = recomputedTax.reimbursement;
      item.reimbursementDescription = finalReimbDesc;
      item.amount = recomputedTax.totalAmount;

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
        memo: `Titan OS Approved Payout (${batch.siteName}) — ${item.workerName}`,
        docNumber: item.docNumber
      });

      if (res.ok) {
        totalPosted += res.amount;

        for (const r of activeReceipts) {
          r.settledInBillId = res.billId;
          r.status = 'SETTLED';
          pendingReceiptsById.delete(r.receiptId);
          if (r.dailyAssignmentRecordId && typeof writer === 'function') {
            writer('Daily Assignments', {
              'Status': 'Complete',
              'Notes': `[RECEIPT REIMBURSED ON BILL #${res.docNumber}] ${r.submitterName}: $${r.totalAmount.toFixed(2)} CAD (100% incl. HST) at ${r.vendorName} — QBO Bill ID #${res.billId}.`
            }, r.dailyAssignmentRecordId).catch(() => {});
          }
        }

        const voucherOutcome = await generateAndDispatchWorkerPdfVoucher(
          activeCfg,
          item,
          res,
          batch,
          sendWhatsAppMessage,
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
          `• *${res.vendorName}*: $${res.amount.toFixed(2)}${hstTag}${reimbTag} (Bill #${res.docNumber} → _${res.accountName}_)${badges ? ` [${badges}]` : ''}`
        );
      } else {
        failures.push(`• *${item.vendorName}* ($${item.amount.toFixed(2)}): ${res.error}`);
      }
    }

    if (batch.dailyAssignmentRecordId && failures.length === 0 && typeof writer === 'function') {
      writer('Daily Assignments', {
        'Status': 'Complete',
        'Notes': `[PAYROLL APPROVED — PAYOUT_BATCH_POSTED #${batch.batchId}] Total Approved: $${totalPosted.toFixed(2)} CAD posted to QBO AP (${batch.siteName}).`
      }, batch.dailyAssignmentRecordId).catch(() => {});
    }

    let summary = `✅ *TITAN OS | QBO SUPPLIER BILLS & PDF VOUCHERS*\n` +
                  `──────────────────────────────\n` +
                  `📋 *Context:* ${batch.siteName}\n` +
                  (successes.length > 0 ? `${successes.join('\n')}\n` : '');

    if (failures.length > 0) {
      summary += `──────────────────────────────\n⚠️ *Failed Items:*\n${failures.join('\n')}\n`;
    } else {
      summary += `──────────────────────────────\n` +
                 `💰 *Total Posted to QBO AP:* $${totalPosted.toFixed(2)} CAD\n` +
                 `📄 *PDF Tax Vouchers Delivered / Queued:* ${pdfsDelivered}/${successes.length}\n` +
                 `📎 *PDFs Attached Inside QBO:* ${qboPdfsAttached}/${successes.length}\n` +
                 `Ready to match against your e-transfer(s).`;
    }

    await sendWhatsAppMessage(dispatchTarget, summary);
    return { successes, failures, pdfsDelivered, qboPdfsAttached, totalPosted };
  } catch (err) {
    console.error('[executeApprovedQboPayoutBatch Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error posting Supplier Bills to QuickBooks: ${err.message}`);
    return null;
  }
}

async function amendSubcontractorBillHst(config, rawQueryText, dispatchTarget, sendWhatsAppMessage) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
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
      const byDocRes = await qboApiRequest(activeCfg, `select * from Bill where DocNumber = '${escapedDoc}' MAXRESULTS 1`);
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
      await sendWhatsAppMessage(dispatchTarget, `⚠️ QuickBooks rejected updating Bill #${existingBill.DocNumber || existingBill.Id}.`);
      return null;
    }

    const finalBill = updatedRes.Bill;
    const finalTotal = finalBill.TotalAmt ? Number(parseFloat(finalBill.TotalAmt).toFixed(2)) : tax.totalAmount;

    const workerName = String(matchedWorker?.fields?.['Full Name'] || finalBill.VendorRef?.name || 'Contractor').trim();
    const workerPhone = String(matchedWorker?.fields?.['WhatsApp Number'] || '').trim();
    const workerLanguage = resolveWorkerPreferredLanguage(activeCfg, matchedWorker, workerPhone);
    const hrsMatch = primaryDesc.match(/(\d+(?:\.\d+)?)\s*hrs\s*@\s*\$?(\d+(?:\.\d+)?)/i);

    const voucherItem = {
      workerId: matchedWorker?.id || null,
      workerName,
      vendorName: String(finalBill.VendorRef?.name || workerName).trim(),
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
      description: primaryDesc || `Subcontractor Services — ${workerName}`
    };

    const billResultObj = {
      ok: true,
      alreadyExisted: false,
      forceReattachPdf: true,
      isAmended: true,
      billId: finalBill.Id,
      docNumber: finalBill.DocNumber || finalBill.Id,
      vendorName: voucherItem.vendorName,
      subtotal: tax.subtotal,
      reimbursement: tax.reimbursement,
      hstNumber: cleanHst,
      hstAmount: tax.hstAmount,
      amount: finalTotal
    };

    const voucherOutcome = await generateAndDispatchWorkerPdfVoucher(
      activeCfg,
      voucherItem,
      billResultObj,
      { siteName: `Week Ending ${finalBill.TxnDate || new Date().toISOString().slice(0, 10)}` },
      sendWhatsAppMessage,
      dispatchTarget
    );

    recordSettledBookkeepingEvent({
      kind: 'SUBCONTRACTOR_BILL',
      docNumber: billResultObj.docNumber,
      qboBillId: finalBill.Id,
      workerName,
      vendorName: voucherItem.vendorName,
      subtotal: tax.subtotal,
      hstAmount: tax.hstAmount,
      hstNumber: cleanHst,
      reimbursement: tax.reimbursement,
      totalAmount: finalTotal,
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
// 3C. REBOOT-PROOF LIVE QBO + RAM BOOKKEEPING DIGEST (VANESSA — "BOOKKEEPING" PILL)
// ====================================================================

async function buildWeeklyBookkeepingDigest(config, lookbackDays = 7) {
  const activeCfg = captureFinanceConfig(config) || config;
  pruneExpiredPendingReceipts();
  await hydratePendingReceiptsFromAirtable(activeCfg);

  const days = Math.max(1, Number(lookbackDays || 7));
  const cutoffMs = Date.now() - (days * 24 * 60 * 60 * 1000);
  const cutoffIsoDate = new Date(cutoffMs).toISOString().slice(0, 10);
  const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

  const recentRam = settledWeeklyEvents.filter(e => (e.recordedAtMs || 0) >= cutoffMs);
  const billsByKey = new Map();
  const purchasesByKey = new Map();
  const rentReceiptsByKey = new Map();

  for (const e of recentRam) {
    if (e.kind === 'SUBCONTRACTOR_BILL') {
      billsByKey.set(String(e.qboBillId || e.docNumber), e);
    } else if (e.kind === 'COMPANY_CARD_RECEIPT') {
      purchasesByKey.set(String(e.qboTxnId || e.expenseRef), e);
    } else if (e.kind === 'RENT_SALES_RECEIPT') {
      rentReceiptsByKey.set(String(e.qboSalesReceiptId || e.voucherNumber), e);
    }
  }

  try {
    // Pre-warm QBO credentials ONCE before Promise.all so all 3 queries share a fresh token cleanly
    await syncQboCredentialsFromSupabase(activeCfg);

    const [liveBillsRes, livePurchasesRes, liveSalesReceiptsRes] = await Promise.all([
      qboApiRequest(activeCfg, `select * from Bill where TxnDate >= '${cutoffIsoDate}' MAXRESULTS 100`),
      qboApiRequest(activeCfg, `select * from Purchase where TxnDate >= '${cutoffIsoDate}' MAXRESULTS 100`),
      qboApiRequest(activeCfg, `select * from SalesReceipt where TxnDate >= '${cutoffIsoDate}' MAXRESULTS 50`)
    ]);

    const qboBills = liveBillsRes?.QueryResponse?.Bill || [];
    for (const b of qboBills) {
      const idStr = String(b.Id);
      const totalAmt = Number(parseFloat(b.TotalAmt || 0).toFixed(2));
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
        reimbursement: reimbAmt
      });
    }

    const qboPurchases = livePurchasesRes?.QueryResponse?.Purchase || [];
    for (const p of qboPurchases) {
      if (!/Titan OS/i.test(String(p.PrivateNote || ''))) continue;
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
          accountName: firstLine?.AccountBasedExpenseLineDetail?.AccountRef?.name || 'Expenses'
        });
      }
    }

    const qboSalesReceipts = liveSalesReceiptsRes?.QueryResponse?.SalesReceipt || [];
    for (const sr of qboSalesReceipts) {
      if (!/Titan OS Rent/i.test(String(sr.PrivateNote || ''))) continue;
      const idStr = String(sr.Id);
      if (!rentReceiptsByKey.has(idStr)) {
        rentReceiptsByKey.set(idStr, {
          kind: 'RENT_SALES_RECEIPT',
          qboSalesReceiptId: idStr,
          voucherNumber: sr.PaymentRefNum || sr.DocNumber || idStr,
          tenantName: sr.CustomerRef?.name || 'Tenant',
          totalAmount: Number(parseFloat(sr.TotalAmt || 0).toFixed(2))
        });
      }
    }
  } catch (qboDigestErr) {
    console.warn('[Bookkeeping Digest Live QBO Hydrate Warning]:', qboDigestErr.message);
  }

  const bills = Array.from(billsByKey.values());
  const companyReceipts = Array.from(purchasesByKey.values());
  const rentReceipts = Array.from(rentReceiptsByKey.values());
  const openReceipts = Array.from(pendingReceiptsById.values());

  const totalApPosted = Number(bills.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0).toFixed(2));
  const totalReimbPosted = Number(bills.reduce((s, b) => s + (Number(b.reimbursement) || 0), 0).toFixed(2));
  const totalHstOnBills = Number(bills.reduce((s, b) => s + (Number(b.hstAmount) || 0), 0).toFixed(2));
  const totalCompanyCard = Number(companyReceipts.reduce((s, c) => s + (Number(c.totalAmount) || 0), 0).toFixed(2));
  const totalRentCollected = Number(rentReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));

  const billLines = bills.length > 0
    ? bills.map(b => {
        const isImmediate = /^RMB-/i.test(String(b.docNumber || ''));
        const hstPart = b.hstAmount > 0 ? ` | HST $${b.hstAmount.toFixed(2)}` : '';
        const reimbPart = b.reimbursement > 0 ? ` | ${isImmediate ? '⚡ Immediate Reimb' : `Incl. $${b.reimbursement.toFixed(2)} Receipts`}` : '';
        return `• *${b.vendorName}* (Bill #${b.docNumber}): *$${b.totalAmount.toFixed(2)}*${hstPart}${reimbPart}`;
      }).join('\n')
    : `• _No subcontractor bills posted in the last ${days} days._`;

  const companyLines = companyReceipts.length > 0
    ? companyReceipts.map(c =>
        `• *${c.vendorName}* (#${c.expenseRef} by ${c.submitterName}): *$${c.totalAmount.toFixed(2)} ${c.currencyCode}* → _${c.accountName}_ (QBO #${c.qboTxnId})`
      ).join('\n')
    : `• _No company/float receipts routed in the last ${days} days._`;

  const rentBlock = rentReceipts.length > 0
    ? `\n\n🏠 *RENT RECEIPTS RECORDED IN QBO (${rentReceipts.length} — Total: $${totalRentCollected.toFixed(2)} CAD):*\n` +
      rentReceipts.map(r => `• *${r.tenantName}* (Receipt #${r.voucherNumber}): *$${r.totalAmount.toFixed(2)} CAD* (QBO #${r.qboSalesReceiptId})`).join('\n')
    : '';

  const openLines = openReceipts.length > 0
    ? `\n\n⏳ *STAGED / UNSETTLED WORKER RECEIPTS (${openReceipts.length}):*\n` +
      openReceipts.map(r => `• #${r.expenseRef} *${r.submitterName}* — ${r.vendorName}: $${r.totalAmount.toFixed(2)} CAD (${r.status})`).join('\n')
    : '';

  return (
    `📚 *TITAN OS | WEEKLY BOOKKEEPING DIGEST (${todayIso})*\n` +
    `──────────────────────────────\n` +
    `💸 *QBO AP BILLS (${bills.length} — Total: $${totalApPosted.toFixed(2)} CAD):*\n` +
    `_(Includes $${totalHstOnBills.toFixed(2)} Input Tax Credit HST & $${totalReimbPosted.toFixed(2)} Reimbursed Receipts)_\n` +
    `${billLines}\n\n` +
    `🏢 *COMPANY CARD / FLOAT EXPENSES IN QBO (${companyReceipts.length} — Total: $${totalCompanyCard.toFixed(2)}):*\n` +
    `${companyLines}` +
    `${rentBlock}` +
    `${openLines}\n` +
    `──────────────────────────────\n` +
    `_Synchronized live against QuickBooks Online AP, Expense & SalesReceipt ledgers._`
  ).slice(0, 4000);
}

async function dispatchBookkeepingWeeklyDigest(config, sendWhatsAppMessage, overrideTarget = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const digest = await buildWeeklyBookkeepingDigest(activeCfg, 7);
    if (overrideTarget) {
      await sendWhatsAppMessage(overrideTarget, digest);
      return { ok: true, sentTo: [overrideTarget] };
    }

    const targets = await resolveBookkeepingPhones(activeCfg);
    for (const phone of targets) {
      if (typeof activeCfg?.queueColdTextReportForAutoDrop === 'function') {
        activeCfg.queueColdTextReportForAutoDrop(phone, 'Weekly Bookkeeping Digest', digest);
      }
      if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, phone, {
          text: digest,
          alertTitle: 'Weekly Bookkeeping Digest Ready',
          alertDetails: 'QuickBooks AP, Card & Rent summary compiled. Reply "Bookkeeping" to view full ledger card.',
          requestedBy: 'Titan OS Finance'
        });
      } else {
        await sendWhatsAppMessage(phone, digest);
      }
    }
    return { ok: true, sentTo: targets };
  } catch (err) {
    console.error('[Bookkeeping Weekly Digest Error]:', err.message);
    return { ok: false, error: err.message };
  }
}
// === END OF FINANCE.JS CHUNK 2 OF 3 ===
// === START OF FINANCE.JS CHUNK 3 OF 3 ===
// ====================================================================
// 4. SUBCONTRACTOR CHANGE-ORDER ENGINE
// ====================================================================

async function handleConversationalChangeOrder(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons, callerIdentity = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  const submitterName = callerIdentity?.name || 'Field Operative';
  const rawInput = typeof nlp === 'string' ? nlp : (nlp.transcript_en || nlp.raw_text || '');
  const siteNameTarget = nlp.referenced_site_name || nlp.qbo_customer_name || 'Active Site';

  await sendWhatsAppMessage(dispatchTarget, "⏳ Pricing change-order against technical blueprints & standard rate sheets...");

  const parts = [];
  if (oracleFileURIs && oracleFileURIs.length > 0) {
    oracleFileURIs.forEach(item => {
      parts.push({ file_data: { mime_type: 'application/pdf', file_uri: item.uri } });
    });
  }

  const prompt = `You are the Lead Estimator for Titan OS / Bounce Padel.
A field operative verbally requested a scope modification / change-order:
"${rawInput}"

Task:
1. Break down the scope changes into discrete construction line items.
2. Estimate realistic market pricing for padel court modifications.
3. If specific amounts were mentioned, honor those values.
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
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to bind change-order: Customer "${changeOrder.client_name}" not found in QuickBooks.`);
      return;
    }

    const hstTaxRef = await resolveQboTaxCode(activeCfg, true);
    const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);

    const qboLines = [];
    for (const item of (Array.isArray(changeOrder.line_items) ? changeOrder.line_items : [])) {
      const itemRef = await resolveCategoryItemRef(activeCfg, item.category, item.description);
      qboLines.push({
        Amount: Number(parseFloat(item.amount || 0).toFixed(2)),
        DetailType: 'SalesItemLineDetail',
        Description: item.description,
        SalesItemLineDetail: {
          Qty: item.quantity || 1,
          UnitPrice: item.unit_price !== undefined ? Number(parseFloat(item.unit_price).toFixed(2)) : Number(parseFloat(item.amount || 0).toFixed(2)),
          ItemRef: { value: String(itemRef.value) },
          TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
        }
      });
    }

    const estDocNum = await getNextEstimateNumber(activeCfg);

    const estPayload = {
      DocNumber: estDocNum,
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
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric('estimates_generated');
      metrics.incrementMetric('admin_hours_eliminated');
    }

    const estimateDocNumber = qboRes?.Estimate?.DocNumber || estDocNum;
    const totalFormatted = Number(changeOrder.total_amount || 0).toFixed(2);
    const finalTotal = qboRes?.Estimate?.TotalAmt || totalFormatted;

    const breakdownText = (Array.isArray(changeOrder.line_items) ? changeOrder.line_items : [])
      .map(i => `• ${String(i.description || '').replace(/\n/g, ' ').slice(0, 32)}.. (x${i.quantity || 1}): $${Number(i.amount || 0).toFixed(2)}`)
      .join('\n');

    const card = `📝 *TITAN OS | CHANGE-ORDER DRAFTED*\n` +
                 `──────────────────────────────\n` +
                 `🏟️ *Project:* ${customerRef.name}\n` +
                 `👤 *Requested By:* ${submitterName}\n` +
                 `📋 *Scope:* ${changeOrder.scope_summary}\n` +
                 `──────────────────────────────\n` +
                 `${breakdownText}\n` +
                 `──────────────────────────────\n` +
                 `💰 *Subtotal Adjustment:* $${totalFormatted} CAD\n` +
                 `💵 *Total (Inc. Tax):* $${parseFloat(finalTotal).toFixed(2)} CAD\n` +
                 `🧾 *Estimate Ref:* #${estimateDocNumber} (Pending HQ Approval)`;

    if (typeof sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_APPROVE_CO_${qboRes?.Estimate?.Id || '0'}`, title: 'Approve & Lock' },
        { id: `QBO_EMAIL_EST_${qboRes?.Estimate?.Id || '0'}`, title: 'Email to Client' }
      ];
      await sendWhatsAppButtons(activeCfg, dispatchTarget, card, buttons);
    } else {
      await sendWhatsAppMessage(dispatchTarget, card);
    }
  } catch (err) {
    console.error('[Change-Order Engine Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to compute change-order scope: ${err.message}`);
  }
}

// ====================================================================
// 5. CUSTOMER PROVISIONING & DATA HYDRATION
// ====================================================================

async function findOrCreateQboCustomer(config, clientName, email = null, phone = null, address = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!clientName) return null;
  const cleanName = String(clientName).trim().replace(/'/g, "\\'");

  const query = `select * from Customer where DisplayName LIKE '%${cleanName}%' and Active in (true, false) MAXRESULTS 1`;
  const qboData = await qboApiRequest(activeCfg, query);

  const billAddrPayload = address ? {
    Line1: typeof address === 'string' ? address : (address.line1 || address.street || ''),
    City: typeof address === 'object' ? (address.city || 'Aurora') : 'Aurora',
    CountrySubDivisionCode: typeof address === 'object' ? (address.province || 'ON') : 'ON',
    PostalCode: typeof address === 'object' ? (address.postal_code || '') : '',
    Country: (typeof address === 'object' && address.country) ? address.country : 'Canada'
  } : null;

  if (qboData?.QueryResponse?.Customer?.[0]) {
    const existing = qboData.QueryResponse.Customer[0];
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
      value: existing.Id,
      name: existing.DisplayName,
      email: existing.PrimaryEmailAddr?.Address || email
    };
  }

  const payload = {
    DisplayName: String(clientName).trim(),
    PrintOnCheckName: String(clientName).trim()
  };

  if (email) payload.PrimaryEmailAddr = { Address: email.trim().toLowerCase() };
  if (phone) payload.PrimaryPhone = { FreeFormNumber: String(phone).replace(/[^\d+]/g, '') };
  if (billAddrPayload && billAddrPayload.Line1) payload.BillAddr = billAddrPayload;

  const createRes = await qboApiRequest(activeCfg, '/customer', 'POST', payload);
  if (createRes?.Customer) {
    return {
      value: createRes.Customer.Id,
      name: createRes.Customer.DisplayName,
      email: createRes.Customer.PrimaryEmailAddr?.Address || email
    };
  }

  const fallbackName = `${String(clientName).trim()} (${new Date().toLocaleDateString('en-CA')})`;
  payload.DisplayName = fallbackName;
  const fallbackRes = await qboApiRequest(activeCfg, '/customer', 'POST', payload);
  if (fallbackRes?.Customer) {
    return {
      value: fallbackRes.Customer.Id,
      name: fallbackRes.Customer.DisplayName,
      email: fallbackRes.Customer.PrimaryEmailAddr?.Address || email
    };
  }

  return null;
}

// ====================================================================
// 6. RAG ORACLE MULTI-LINE ESTIMATE COMPILER
// ====================================================================

async function expandLineItemsWithOracle(config, rawInput, fallbackAmount, oracleFileURIs) {
  const activeCfg = captureFinanceConfig(config) || config;
  const parts = [];

  if (oracleFileURIs && oracleFileURIs.length > 0) {
    oracleFileURIs.forEach(item => {
      parts.push({ file_data: { mime_type: 'application/pdf', file_uri: item.uri } });
    });
  }

  const prompt = `You are the Lead Forensic Estimator for Bounce Padel courts worldwide.
A field operative has verbally dictated an estimate through a voice memo:
"${rawInput}"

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
  - Determine taxability: mark "taxable": true ONLY if "plus HST", "add tax", or standard taxable is implied. Mark "taxable": false if explicitly exempt.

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
  await sendWhatsAppMessage(dispatchTarget, "⏳ Deconstructing multi-line scope against architectural blueprints & tax engine...");

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = nlp.qbo_amount || 70000;

  const compiled = await expandLineItemsWithOracle(activeCfg, rawInput, fallbackAmount, oracleFileURIs);

  if (!compiled) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to parse structural scope from audio. Please try dictating the estimate details again.`);
  }

  const customerNameTarget = compiled.customer?.name || nlp.qbo_customer_name || nlp.referenced_entity_name || 'New Client';
  const customerEmail = nlp.qbo_customer_email || compiled.customer?.email || nlp.email || null;
  const customerAddress = compiled.customer?.address || null;

  const customerRef = await findOrCreateQboCustomer(activeCfg, customerNameTarget, customerEmail, nlp.phone, customerAddress);
  if (!customerRef) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to resolve or provision client "${customerNameTarget}" in QuickBooks.`);
  }

  const hstTaxRef = await resolveQboTaxCode(activeCfg, true);
  const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);

  let computedSubtotal = 0;
  const qboLines = [];

  for (const item of compiled.line_items) {
    const lineAmt = Number(parseFloat(item.amount || 0).toFixed(2));
    computedSubtotal += lineAmt;
    const itemRef = await resolveCategoryItemRef(activeCfg, item.category, item.description);

    qboLines.push({
      Amount: lineAmt,
      DetailType: 'SalesItemLineDetail',
      Description: item.description,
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
        Country: 'Canada'
      };
    }
  }

  const createRes = await qboApiRequest(activeCfg, '/estimate', 'POST', estPayload);

  if (createRes && createRes.Estimate) {
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric('estimates_generated');
      metrics.incrementMetric('admin_hours_eliminated');
    }

    const est = createRes.Estimate;
    const estDocNumber = est.DocNumber || est.Id || nextEstimateNum;
    const finalTotal = est.TotalAmt ? parseFloat(est.TotalAmt).toFixed(2) : (computedSubtotal * 1.13).toFixed(2);
    const taxAmt = (parseFloat(finalTotal) - computedSubtotal).toFixed(2);

    const lineBreakdown = compiled.line_items.map(li =>
      `• *${li.category}:* $${Number(li.amount || 0).toFixed(2)} ${li.taxable ? '(+HST)' : '(Exempt)'}\n${li.description}`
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

    if (typeof sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_EMAIL_EST_${est.Id}`, title: 'Email to Client' },
        { id: `QBO_CONVERT_${est.Id}_50`, title: 'Bill 50% Draw' },
        { id: `QBO_CONVERT_${est.Id}_100`, title: 'Bill 100% Full' }
      ];
      await sendWhatsAppButtons(activeCfg, dispatchTarget, estCard, buttons);
    } else {
      await sendWhatsAppMessage(dispatchTarget, estCard);
    }
  } else {
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to create estimate in QuickBooks. Check Intuit ledger authorization.`);
  }
}

async function handleInvoiceCreation(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons) {
  const activeCfg = captureFinanceConfig(config) || config;
  await sendWhatsAppMessage(dispatchTarget, "⏳ Generating formal multi-line invoice...");

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = nlp.qbo_amount || 70000;

  const compiled = await expandLineItemsWithOracle(activeCfg, rawInput, fallbackAmount, oracleFileURIs);

  if (!compiled) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to parse structural scope from audio. Please try dictating the invoice details again.`);
  }

  const customerNameTarget = compiled.customer?.name || nlp.qbo_customer_name || nlp.referenced_entity_name || 'New Client';
  const customerEmail = nlp.qbo_customer_email || compiled.customer?.email || nlp.email || null;
  const customerAddress = compiled.customer?.address || null;

  const customerRef = await findOrCreateQboCustomer(activeCfg, customerNameTarget, customerEmail, nlp.phone, customerAddress);
  if (!customerRef) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to resolve or provision client "${customerNameTarget}".`);
  }

  const hstTaxRef = await resolveQboTaxCode(activeCfg, true);
  const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);

  let computedSubtotal = 0;
  const qboLines = [];

  for (const item of compiled.line_items) {
    const lineAmt = Number(parseFloat(item.amount || 0).toFixed(2));
    computedSubtotal += lineAmt;
    const itemRef = await resolveCategoryItemRef(activeCfg, item.category, item.description);

    qboLines.push({
      Amount: lineAmt,
      DetailType: 'SalesItemLineDetail',
      Description: item.description,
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
        Country: 'Canada'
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
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric('invoices_generated');
      metrics.incrementMetric('admin_hours_eliminated');
    }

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

    if (typeof sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_EMAIL_INV_${inv.Id}`, title: 'Email Invoice' }
      ];
      await sendWhatsAppButtons(activeCfg, dispatchTarget, invCard, buttons);
    } else {
      await sendWhatsAppMessage(dispatchTarget, invCard);
    }
  } else {
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to create invoice in QuickBooks.`);
  }
}

async function handleInvoiceApproval(config, nlp, dispatchTarget, sendWhatsAppMessage, sendWhatsAppButtons) {
  const activeCfg = captureFinanceConfig(config) || config;
  const estimateNum = nlp.qbo_estimate_number;
  const customerNameTarget = nlp.qbo_customer_name || nlp.referenced_entity_name;
  const percentage = parseFloat(nlp.qbo_invoice_percentage) || 100;

  if (!estimateNum && !customerNameTarget) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Please specify the estimate number or client name (e.g., "Convert Burke to 50% invoice").`);
  }

  const estQuery = estimateNum
    ? `select * from Estimate where DocNumber = '${String(estimateNum).replace(/'/g, "\\'")}'`
    : `select * from Estimate where CustomerRef.name LIKE '%${String(customerNameTarget).replace(/'/g, "\\'")}%' and TxnStatus='Pending' MAXRESULTS 1`;

  const qboData = await qboApiRequest(activeCfg, estQuery);

  if (!qboData?.QueryResponse?.Estimate?.length) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Could not locate a pending Estimate for ${estimateNum ? '#' + estimateNum : customerNameTarget} in QuickBooks.`);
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
  await sendWhatsAppButtons(activeCfg, dispatchTarget, invCard, buttons);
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

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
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
  sendWhatsAppMessage,
  approverTarget = null,
  airtableWriteWithAutoDrop = null
) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const customerName = String(claim.tenantName || process.env.QBO_RENT_TENANT_NAME || 'Tenant Rent').trim();
    const customerRef = await findOrCreateQboCustomer(activeCfg, customerName, null, claim.tenantPhone || null, null);
    if (!customerRef || !customerRef.value) {
      return { ok: false, error: `Could not resolve or create QBO Customer "${customerName}"` };
    }

    const itemRef = await resolveQboRentItemRef(activeCfg);
    const exemptTaxRef = await resolveQboTaxCode(activeCfg, false);
    const depositAccount = await resolveQboRentDepositAccount(activeCfg);
    const issueDate = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const cleanVoucherRef = String(claim.voucherNumber).slice(0, 21);

    const escapedRef = cleanVoucherRef.replace(/'/g, "\\'");
    const dupRes = await qboApiRequest(
      activeCfg,
      `select Id, DocNumber, PaymentRefNum, TotalAmt from SalesReceipt where PaymentRefNum = '${escapedRef}' MAXRESULTS 1`
    );
    const existingReceipt = dupRes?.QueryResponse?.SalesReceipt?.[0] || null;
    let qboSalesReceiptId = existingReceipt?.Id || null;

    if (!existingReceipt) {
      // Intentionally omit DocNumber on SalesReceipt so QBO's shared Invoice/SalesReceipt
      // auto-numbering sequence stays strictly numeric and never inherits "RNT-..." prefixes.
      const srPayload = {
        TxnDate: issueDate,
        CustomerRef: {
          value: String(customerRef.value),
          name: customerRef.name
        },
        PaymentRefNum: cleanVoucherRef,
        GlobalTaxCalculation: 'NotApplicable',
        PrivateNote: `Titan OS Rent Receipt #${cleanVoucherRef} | Period: ${claim.rentalPeriodLabel} | Method: ${claim.paymentMethodLabel} | Tenant: ${customerName} | Note: ${String(claim.rawNote || '').slice(0, 180)}`,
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
        return { ok: false, error: 'QuickBooks rejected SalesReceipt payload for rent payment' };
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
        sendWhatsAppMessage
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
        `• *Tenant:* ${customerName}\n` +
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
        sendWhatsAppMessage,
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
      totalAmount: claim.amountCad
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

    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric('admin_hours_eliminated');
    }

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
  sendWhatsAppMessage,
  sendWhatsAppButtons = null,
  callerIdentity = null,
  airtableWriteWithAutoDrop = null
) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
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
    let extractedTenantName = String(
      senderWorker?.fields?.['Full Name'] ||
      callerIdentity?.name ||
      process.env.QBO_RENT_TENANT_NAME ||
      'Sub-Tenant'
    ).trim();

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
        extractedTenantName = String(mentionedWorker.fields?.['Full Name'] || extractedTenantName).trim();
      } else {
        const fromMatch = rawText.match(/\b(?:from|for|by)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/);
        if (fromMatch && !/^(January|February|March|April|May|June|July|August|September|October|November|December|Rent|Cash)$/i.test(fromMatch[1])) {
          extractedTenantName = fromMatch[1].trim();
        } else if (process.env.QBO_RENT_TENANT_NAME) {
          extractedTenantName = String(process.env.QBO_RENT_TENANT_NAME).trim();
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
    const torontoNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
    const currentMonthIdx = torontoNow.getMonth();
    const defaultMonth = currentMonthIdx === 11
      ? 'January'
      : torontoNow.toLocaleString('en-CA', { month: 'long' });
    const monthName = monthMatch
      ? monthMatch[1].charAt(0).toUpperCase() + monthMatch[1].slice(1).toLowerCase()
      : defaultMonth;

    const targetYear = (monthName === 'January' && currentMonthIdx === 11)
      ? torontoNow.getFullYear() + 1
      : torontoNow.getFullYear();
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
      await sendWhatsAppMessage(
        dispatchTarget,
        `⏳ Recording *$${amountCad.toFixed(2)} CAD* ${paymentMethodLabel} rent (${rentalPeriodLabel} — *${extractedTenantName}*) in QuickBooks & generating PDF voucher...`
      );

      const postRes = await postVerifiedRentReceiptToQboAndDispatchVoucher(
        activeCfg,
        claim,
        sendWhatsAppMessage,
        dispatchTarget,
        airtableWriteWithAutoDrop
      );

      if (!postRes.ok) {
        await sendWhatsAppMessage(dispatchTarget, `⚠️ Rent QBO sync error: ${postRes.error}`);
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

    await sendWhatsAppMessage(
      dispatchTarget,
      `🏠 *Rent Payment Notice Logged*\n` +
      `Got it, *${extractedTenantName}* — your *$${amountCad.toFixed(2)} CAD* (${paymentMethodLabel}) rent note for *${rentalPeriodLabel}* has been sent for confirmation. Your official PDF Rent Voucher will arrive right here in WhatsApp once cleared!`
    );

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const buttonsFn = sendWhatsAppButtons || activeCfg?.sendWhatsAppButtons;

    const approvalCard =
      `🏠 *TITAN OS | RENT PAYMENT CONFIRMATION*\n` +
      `──────────────────────────────\n` +
      `👤 *Tenant:* ${extractedTenantName}${tenantPhone ? ` (+${tenantPhone})` : ''}\n` +
      `📅 *Period:* ${rentalPeriodLabel}\n` +
      `💳 *Method:* ${paymentMethodLabel}\n` +
      `💰 *Amount:* *$${amountCad.toFixed(2)} CAD*\n` +
      `💬 *Note:* "${rawText.slice(0, 110)}"\n` +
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
      } else if (typeof buttonsFn === 'function') {
        await buttonsFn(activeCfg, approverPhone, approvalCard, rentButtons);
      } else {
        await sendWhatsAppMessage(
          approverPhone,
          `${approvalCard}\n\nReply \`RENT_CONFIRM_${claim.claimId}\` to post & issue PDF voucher.`
        );
      }
    }

    return { handled: true, mode: 'STAGED_FOR_APPROVAL', claimId: claim.claimId };
  } catch (err) {
    console.error('[handleConversationalRentPayment Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error logging rent payment: ${err.message}`);
    return { handled: true, error: err.message };
  }
}

async function handleRentDecision(
  config,
  buttonOrCommandId,
  dispatchTarget,
  sendWhatsAppMessage,
  airtableWriteWithAutoDrop = null
) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    pruneExpiredRentClaims();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendWhatsAppMessage(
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
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Rent claim *#${claimId}* was already processed or expired.`);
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
      await sendWhatsAppMessage(
        dispatchTarget,
        `⏸️ Held rent claim for *${claim.tenantName}* ($${claim.amountCad.toFixed(2)} — ${claim.rentalPeriodLabel}). Nothing posted to QuickBooks.`
      );
      return { ok: true, skipped: true, claimId };
    }

    await sendWhatsAppMessage(
      dispatchTarget,
      `⏳ Posting *$${claim.amountCad.toFixed(2)} CAD* rent receipt for *${claim.tenantName}* (${claim.rentalPeriodLabel}) to QuickBooks & dispatching PDF voucher...`
    );

    const outcome = await postVerifiedRentReceiptToQboAndDispatchVoucher(
      activeCfg,
      claim,
      sendWhatsAppMessage,
      dispatchTarget,
      airtableWriteWithAutoDrop
    );

    if (!outcome.ok) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed posting rent receipt to QuickBooks: ${outcome.error}`);
    }

    return outcome;
  } catch (err) {
    console.error('[handleRentDecision Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error processing rent confirmation: ${err.message}`);
    return null;
  }
}

module.exports = {
  pendingReceiptTriages,
  pendingReceiptsById,
  pendingPayoutBatches,
  pendingRentClaimsById,
  pendingColdPdfDeliveries,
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
// === END OF FINANCE.JS CHUNK 3 OF 3 ===
