// === START OF FINANCE.JS CHUNK 1 OF 10 ===
/**
 * TITAN OS V6.5.8 — HEADLESS FINANCE, UNIFIED PAYROLL-PILL GOVERNANCE (RECEIPTS, CONTRACTOR
 * BILLS, BONUSES, INTEREST-FREE WORKER LOANS & RENT), CRA T5018 `SUBCONTRACTORS` ACCOUNT
 * HYGIENE + WAREHOUSE-CLUB (`COSTCO`) EXPENSE ROUTING, 5% / 10% / SKIP LOAN REPAYMENT TIERS
 * (ALEXIS VALENCIA $2,700 SEEDED), SAME-VENUE COURT PROGRESS STRIP & COURT REBINDING,
 * SIGNATURE-AWARE WHATSAPP BUTTON DISPATCH (ZERO DEFAULT-PARAM ARITY DROPS), COMMA-SAFE
 * CURRENCY & ORDINAL UNIT PARSERS, CONTRACTOR-PAYROLL PRECEDENCE OVER RENT, SINGLE-FLIGHT
 * QBO OAUTH2 MUTEX, SYMMETRICAL ERROR 6240 ENTITY RESOLVER, AMERICA/TORONTO FISCAL TXNDATE
 * LOCK, 90-DAY SLIDING DOCNUMBER DEDUP, PHYSICAL USPA/HURRICANE RAG ISOLATION & 6-LANGUAGE
 * NATIVE 1-PAGE PDF TAX & LOAN VOUCHERS
 * Module: finance.js (CHUNK 1 OF 10)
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

// ====================================================================
// 0A. CORE CONSTANTS, STATE MAPS, SEEDED LOANS & SINGLE-FLIGHT MUTEXES
// ====================================================================

const QBO_REQUEST_TIMEOUT_MS = 28000;
const GEMINI_TIMEOUT_MS = 35000;
const PAYOUT_BATCH_TTL_MS = 7 * 24 * 60 * 60 * 1000;      // 7 days for weekly payout & receipt cycle
const RECEIPT_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 1000;     // 14 days hold window for weekly receipts
const RENT_CLAIM_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 1000;  // 14 days hold window for staged rent claims
const LOAN_STAGE_HOLD_TTL_MS = 14 * 24 * 60 * 60 * 1000;  // 14 days hold window for staged loan approvals
const COLD_PDF_QUEUE_TTL_MS = 7 * 24 * 60 * 60 * 1000;    // 7 days auto-drop window once worker replies
const RECEIPT_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;      // 24h duplicate receipt upload guard
const QBO_ROTATION_GRACE_MS = 15 * 1000;                  // 15s grace window so sibling 401s reuse rotated token
const QBO_DOCNUMBER_LOOKBACK_DAYS = 90;                   // 90-day sliding TxnDate window safe across year cutovers
const DEFAULT_MONTHLY_RENT_CAD = 800.00;
const ONTARIO_HST_RATE = 0.13;
const DEFAULT_USD_TO_CAD_RATE = 1.39;

// Friendly Interest-Free Worker Loan Repayment Tiers (5%, 10%, 15% + Skip; capped at 45% of single payout unless explicit)
const LOAN_REPAYMENT_DEFAULT_TIERS = [0.05, 0.10, 0.15];
const LOAN_MAX_SAFE_PAYOUT_DEDUCTION_RATIO = 0.45;

/**
 * Confirmed Baseline Interest-Free Worker Loans (Hydrated at boot & overridden by newer Airtable
 * `[WORKER_LOAN_LEDGER]` rows in `Daily Assignments` once repayments or adjustments occur).
 * - Alexis Valencia (`+14375595098`, Airtable `Workers` -> `Alexia` / QBO Vendor `Alexia Valencia`): $2,700.00 CAD (car insurance).
 * - Morris Wambugu (`+14168415168`): Unseeded ($0.00) until confirmed via `/loan Morris <amount>`.
 */
const SEEDED_DEFAULT_WORKER_LOANS = [
  {
    phoneDigits: '14375595098',
    displayWorkerName: 'Alexis Valencia',
    airtableFullName: 'Alexia',
    qboVendorName: 'Alexia Valencia',
    initialCad: 2700.00,
    remainingCad: 2700.00,
    note: 'Interest-free personal advance (auto insurance)'
  }
];

const pendingPayoutBatches = new Map();        // batchId -> staged single-worker payout / bonus batch
const pendingReceiptsById = new Map();         // receiptId -> staged receipt object
const pendingRentClaimsById = new Map();       // claimId -> staged rent payment object
const pendingColdPdfDeliveries = new Map();    // cleanPhoneDigits -> Array<{ pdfBuffer, fileName, captionText, signedBackupUrl, signedVaultUrl, queuedAtMs, awaitingAsyncBounceOnly }>
const activeWorkerLoansByKey = new Map();      // canonicalLoanKey (`phone:14375595098` or `id:rec...`) -> loan state object
const pendingLoanIssuanceRequests = new Map(); // loanReqId -> staged new loan issuance request awaiting Payroll pill tap
const settledWeeklyEvents = [];                // rolling in-memory ledger merged with live QBO queries for Bookkeeping digest

// Single-Flight QBO OAuth2 Rotation, Pro->Flash Circuit Breaker & Last-Fault Diagnostics State
let inFlightQboRefreshPromise = null;
let lastQboTokenRotatedAtMs = 0;
let lastQboApiFault = null; // Captures { status, code, message, detail, rawText, summary, atMs } on rejected QBO requests
const FINANCE_PRO_COOLDOWN_MS = 10 * 60 * 1000;
let financeProCircuitOpenUntil = 0;

let lastKnownFinanceConfig = null;
let bootHydrationTriggered = false;

function recordFinanceMetric(metricName, count = 1, detail = '') {
  try {
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric(metricName, count, detail);
    }
  } catch (e) {}
}

/**
 * Fiscal Year-End & Timezone-Safe `America/Toronto` Date Helpers:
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
 * UTF-8 Double-Encoding / Mojibake Sanitizer:
 * Repairs Latin-1-misdecoded UTF-8 sequences (e.g. `Ã©` -> `é`, `â€”` -> `—`, `ðŸ§¾` -> `🧾`)
 * on localized WhatsApp voucher captions, receipt cards, and contractor names while leaving
 * clean Unicode emojis, accents, and Gurmukhi/Devanagari scripts untouched.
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

// ====================================================================
// 0B. COMMA-SAFE CURRENCY, ORDINAL UNIT & CONTRACTOR-PRECEDENCE PARSERS
// ====================================================================

/**
 * Comma-Safe Currency Parser (`parseCommaSafeCurrency` / `parseNumericCurrency`):
 * Parses `"$1,500"`, `"$2,250.00 CAD"`, `1500`, or `"$800"` -> `1500`, `2250`, `800`.
 * Never truncates at comma separators (`$1,500` -> `1500`, NEVER `500`).
 */
function parseCommaSafeCurrency(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return 0;
  if (typeof rawVal === 'number') return Number.isFinite(rawVal) ? Number(rawVal.toFixed(2)) : 0;
  const cleaned = String(rawVal).replace(/,/g, '').replace(/[^0-9.-]/g, '');
  if (!cleaned) return 0;
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? Number(parsed.toFixed(2)) : 0;
}

function parseNumericCurrency(rawVal) {
  return parseCommaSafeCurrency(rawVal);
}

/**
 * Extracts explicit dollar amounts from free-form WhatsApp messages with full comma-grouping
 * support (`$1,500`, `$2,250.00`, `1,500 CAD`, `750 dollars`) so comma-formatted figures
 * like `"$1,500"` are never misread as `"$500"`.
 */
function extractAllCommaSafeDollarAmounts(rawText = '') {
  const s = String(rawText || '');
  if (!s) return [];
  const results = [];
  const rx = /\$\s*(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,6}(?:\.\d{1,2})?)\b|\b(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{2,6}(?:\.\d{1,2})?)\s*(?:cad|usd|dollars?|bucks?)\b/gi;
  let m;
  while ((m = rx.exec(s)) !== null) {
    const token = (m[1] || m[2] || '').replace(/,/g, '');
    const val = parseFloat(token);
    if (Number.isFinite(val) && val > 0) {
      results.push(Number(val.toFixed(2)));
    }
  }
  return results;
}

/**
 * Ordinal, Cardinal & Fractional Unit Parser (`parseOrdinalOrCardinalUnits`):
 * Recognizes `"first"` / `"1st"` (`1` unit), `"second"` / `"2nd"` (contextual `1` unit when referring
 * to `"the second court"`, or cardinal `2` when `"two courts"`), `"half"` / `"0.5"` / `"50%"` (`0.5`),
 * and Spanish/French equivalents (`"primera"`, `"una"`, `"media"`, `"première"`, `"demi"`).
 */
function parseOrdinalOrCardinalUnits(rawToken = '', isOrdinalSingleUnitContext = false) {
  const tok = String(rawToken || '').trim().toLowerCase();
  if (!tok) return 1;
  if (/^(?:half|0\.5|\.5|50%|1\/2|medio|media|mitad|demi|moiti[eé])$/i.test(tok)) {
    return 0.5;
  }
  const ordinalsSingle = new Set([
    'first', '1st', 'second', '2nd', 'third', '3rd', 'fourth', '4th', 'fifth', '5th', 'sixth', '6th',
    'primera', 'primer', 'segunda', 'segundo', 'premiere', 'première', 'deuxieme', 'deuxième'
  ]);
  if (ordinalsSingle.has(tok)) {
    return isOrdinalSingleUnitContext ? 1 : (tok.startsWith('first') || tok === '1st' || tok.startsWith('primer') || tok.startsWith('premi') ? 1 : 1);
  }
  const cardinals = {
    a: 1, an: 1, one: 1, un: 1, una: 1, une: 1,
    two: 2, dos: 2, deux: 2,
    three: 3, tres: 3, trois: 3,
    four: 4, cuatro: 4, quatre: 4,
    five: 5, cinco: 5, cinq: 5,
    six: 6, seis: 6
  };
  if (cardinals[tok] !== undefined) return cardinals[tok];
  const num = parseFloat(tok.replace(/,/g, ''));
  return (Number.isFinite(num) && num > 0 && num <= 20) ? num : 1;
}

/**
 * Contractor-Payroll Precedence Guard (`hasContractorPayrollPrecedenceCues`):
 * Returns `true` whenever an inbound message contains clear subcontractor labor, court/turf installation,
 * weekly hours, or advance/payment-request cues (e.g., Alexis's *"First court installation ... advance on
 * the second court ... unpaid hours ... because I need to pay my rent today"*).
 * Used by `handleConversationalRentPayment` so crew labor requests mentioning personal rent needs NEVER
 * get hijacked into a tenant `SalesReceipt`!
 */
function hasContractorPayrollPrecedenceCues(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return false;
  return (
    /\b(?:court\s+instal(?:l|lation)?s?|turf\s+instal(?:l|lation)?s?|first\s+court|second\s+court|1st\s+court|2nd\s+court|half\s+(?:a\s+)?court|0\.5\s*court|full\s+instal(?:l|lation)|half\s+instal(?:l|lation)|unpaid\s+hours?|hours?\s+from\s+previous|worked\s+\d+(?:\.\d+)?\s*(?:hrs?|hours?)|\d+(?:\.\d+)?\s*(?:hrs?|hours?)\s+this\s+week|submitting\s+my\s+payment\s+request|advance\s+on\s+the\s+(?:second|next)\s+court|primary\s+installation\s+ready|cancha\s+lista|pago\s+de\s+instalaci[oó]n)\b/i.test(s) ||
    /(?:^|\n)\s*[•\-*]\s*(?:first|second|1st|2nd|one|two|half|full)?\s*(?:court|turf)\s+instal/i.test(s)
  );
}

// ====================================================================
// 0C. SIGNATURE-AWARE WHATSAPP SENDERS (ZERO DEFAULT-PARAM ARITY DROPS)
// ====================================================================

/**
 * Inspects a callback's actual parameter signature rather than relying solely on `fn.length`.
 * Fixes the JavaScript default-parameter trap where `async (cfg, target, bodyText, btns = []) => ...`
 * reports `fn.length === 3` (stopping before `btns = []`), which previously caused `fn.length >= 4`
 * checks to omit `cfg` and drop live 3-button receipt cards like `#PZHY` (`Costco Wholesale`).
 */
function doesCallbackExpectLeadingConfig(fn, nonConfigArity = 2) {
  if (typeof fn !== 'function') return false;
  if (fn.length > nonConfigArity) return true;
  try {
    const src = Function.prototype.toString.call(fn)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '')
      .trim();
    const parenMatch = src.match(/^(?:async\s+)?(?:function(?:\s+[A-Za-z0-9_$]+)?\s*)?\(\s*([A-Za-z0-9_$]+)/);
    const arrowMatch = !parenMatch ? src.match(/^(?:async\s+)?([A-Za-z0-9_$]+)\s*=>/) : null;
    const firstParam = (parenMatch && parenMatch[1]) || (arrowMatch && arrowMatch[1]) || '';
    if (/^(?:cfg|config|activeCfg|_cfg|_config)$/i.test(firstParam)) {
      return true;
    }
  } catch (e) {}
  return false;
}

async function invokeFinanceTextSend(activeCfg, rawSendFn, target, text) {
  const cleanText = sanitizeUtf8MojibakeText(String(text ?? ''));
  if (!target || !cleanText) return false;
  const candidate = typeof rawSendFn === 'function'
    ? rawSendFn
    : (typeof activeCfg?.sendWhatsAppMessage === 'function' ? activeCfg.sendWhatsAppMessage : null);

  if (candidate) {
    if (doesCallbackExpectLeadingConfig(candidate, 2)) {
      return await candidate(activeCfg, target, cleanText);
    }
    return await candidate(target, cleanText);
  }

  const wa = getLazyWhatsappSingleton();
  if (wa && typeof wa.sendWhatsAppMessage === 'function') {
    return await wa.sendWhatsAppMessage(activeCfg, target, cleanText);
  }
  return false;
}

async function invokeFinanceButtonsSend(activeCfg, rawButtonsFn, rawTextFallbackFn, target, bodyText, buttons = []) {
  const cleanBody = sanitizeUtf8MojibakeText(String(bodyText ?? ''));
  const safeButtons = Array.isArray(buttons) ? buttons.slice(0, 3) : [];
  if (!target || !cleanBody) return false;
  if (safeButtons.length === 0) {
    return await invokeFinanceTextSend(activeCfg, rawTextFallbackFn, target, cleanBody);
  }

  const candidate = typeof rawButtonsFn === 'function'
    ? rawButtonsFn
    : (typeof activeCfg?.sendWhatsAppButtons === 'function' ? activeCfg.sendWhatsAppButtons : null);

  if (candidate) {
    if (doesCallbackExpectLeadingConfig(candidate, 3)) {
      return await candidate(activeCfg, target, cleanBody, safeButtons);
    }
    return await candidate(target, cleanBody, safeButtons);
  }

  const wa = getLazyWhatsappSingleton();
  if (wa && typeof wa.sendWhatsAppButtons === 'function') {
    return await wa.sendWhatsAppButtons(activeCfg, target, cleanBody, safeButtons);
  }
  return await invokeFinanceTextSend(activeCfg, rawTextFallbackFn, target, cleanBody);
}

function wrapFinanceSenders(activeCfg, rawSendMsg = null, rawSendBtns = null) {
  return {
    sendMsg: (target, text) => invokeFinanceTextSend(activeCfg, rawSendMsg, target, text),
    sendBtns: (target, bodyText, buttons) => invokeFinanceButtonsSend(activeCfg, rawSendBtns, rawSendMsg, target, bodyText, buttons)
  };
}

// ====================================================================
// 0D. SYNCHRONIZED RECEIPT MAP VIEW & CONFIG / PAYLOAD SANITIZERS
// ====================================================================

/**
 * Live synchronized Map view (`pendingReceiptTriages`) used by `server.js`
 * (`/pending` orphan sweeper, `*9840` / travel-float drawdown, and `REIMB_NOW_` / `RCPT_SKIP_` lookups).
 * Resolves seamlessly by `receiptId` (`DA_ZCXB_9A1B`), `expenseRef` (`ZCXB`), `#ZCXB`,
 * button payload IDs (`REIMB_NOW_ZCXB`, `RCPT_CORP_PZHY`, `RCPT_SKIP_FJT7`), modifier suffixes
 * (`_PAID`, `_VOID`, `_LABOR`), full Airtable `dailyAssignmentRecordId` (`rec...`), or 4-char tails.
 */
function findPendingReceiptByAnyRef(rawKey) {
  if (!rawKey) return null;
  const stripped = String(rawKey)
    .replace(/^(?:PENDING_)?(?:REIMB_NOW_|RCPT_(?:NOW|LABOR|ACCEPT|REIMB|COMPANY|CORP|SKIP|VOID)_|#)/i, '')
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

/**
 * Captures `CONFIG` from `server.js` and guarantees `config.sendWhatsAppMessage` and
 * `config.sendWhatsAppButtons` are bound polymorphically via `./whatsapp` so 4-arg delegations
 * never drop WhatsApp progress or PDF voucher replies.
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
          return await wa.sendWhatsAppMessage(active, target, sanitizeUtf8MojibakeText(body));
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
          return await wa.sendWhatsAppButtons(active, target, sanitizeUtf8MojibakeText(body), btns);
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
// 0E. LIVE WORKER HYDRATION, PHONETIC / LEGACY QBO ALIASES & PAYROLL-PILL RBAC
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

/**
 * Authoritative Phonetic, Spoken & Legacy QuickBooks Payee Alias Registry
 * (Grounded directly in Airtable `Workers` CSV + QuickBooks `Expenses.xls` 2026 Payees):
 * Ensures spoken transcriptions ("Maurice", "Yikel", "Alexis", "Jorly", "Daanish") and historical
 * QBO Payee strings ("Alex V", "Diledson De Olo (subcontractor)", "Edison Martinez (Jessica Mart)",
 * "Yeikol Esteban Paulino Tejada", "Michael BPC") resolve deterministically to the exact `Workers` row.
 */
const WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE = {
  'alexis': '14375595098',
  'alexis valencia': '14375595098',
  'alexia': '14375595098',
  'alexia valencia': '14375595098',
  'alex': '14375595098',
  'alex v': '14375595098',
  'morris': '14168415168',
  'maurice': '14168415168',
  'moris': '14168415168',
  'morris wambugu': '14168415168',
  'yeikol': '17053502706',
  'yikel': '17053502706',
  'jaicol': '17053502706',
  'yeikol esteban': '17053502706',
  'yeikol esteban paulino tejada': '17053502706',
  'dee': '16475619953',
  'diledson': '16475619953',
  'diledson mondero': '16475619953',
  'diledson de olo': '16475619953',
  'diledson de olo subcontractor': '16475619953',
  'edison': '19059617399',
  'edison martinez': '19059617399',
  'edison martinez jessica mart': '19059617399',
  'oli': '16475287345',
  'jorly': '16475287345',
  'jorlys': '16475287345',
  'jorly gomez': '16475287345',
  'jorlys norona': '16475287345',
  'danish': '16476564108',
  'daanish': '16476564108',
  'danish ali': '16476564108',
  'daanish renovation': '16476564108',
  'david': '16133154611',
  'david kihika': '16133154611',
  'michael': '14378558577',
  'michael githinji': '14378558577',
  'michael bpc': '14378558577',
  'edwin': '16729992335',
  'edwin nyaga': '16729992335',
  'ranjit': '14377557783',
  'ranji': '14377557783',
  'ranjit singh': '14377557783',
  'kevon': '16476883978',
  'vanessa': '12044301892',
  'vanessa jackson': '12044301892',
  'hertford advisors': '12044301892'
};

function normalizeAliasLookupKey(rawStr = '') {
  return sanitizeUtf8MojibakeText(String(rawStr || ''))
    .toLowerCase()
    .replace(/\s*\((?:contractor|subcontractor|tenant|client)\)\s*$/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Clean Operative Display Name Resolver (`resolveWorkerDisplayName`):
 * Displays **"Alexis"** / **"Alexis Valencia"** on WhatsApp cards and PDF Operative lines for `+14375595098`
 * even if Airtable `Workers` still has the `"Alexia"` typo, while `resolveWorkerQboVendorName` keeps
 * `"Alexia Valencia"` intact so QuickBooks Online binds to his existing Vendor ID without duplicating!
 */
function resolveWorkerDisplayName(workerRecord = null, fallbackName = '') {
  const f = workerRecord?.fields || {};
  const wPhone = normalizeE164Digits(f['WhatsApp Number'] || '');
  const rawFull = sanitizeUtf8MojibakeText(String(f['Full Name'] || fallbackName || 'Field Operative').trim());
  if (wPhone === '14375595098' || /^alexia(?:\s+valencia)?$/i.test(rawFull)) {
    return /valencia/i.test(rawFull) ? 'Alexis Valencia' : 'Alexis';
  }
  return rawFull || 'Field Operative';
}

function resolveWorkerQboVendorName(workerRecord = null, fallbackVendorName = '') {
  const f = workerRecord?.fields || {};
  const qboCol = sanitizeUtf8MojibakeText(String(f['QBO Vendor Name'] || '').trim());
  if (qboCol) return qboCol;
  const cleanFallback = sanitizeUtf8MojibakeText(String(fallbackVendorName || f['Full Name'] || '').trim());
  return cleanFallback || 'Independent Contractor';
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

  let cleanPhone = normalizeE164Digits(workerPhone || workerRecord?.fields?.['WhatsApp Number'] || '');
  if (!cleanPhone) {
    const aliasKeyName = normalizeAliasLookupKey(workerName);
    const aliasKeyVendor = normalizeAliasLookupKey(vendorName);
    const mappedPhone =
      WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE[aliasKeyName] ||
      WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE[aliasKeyVendor] ||
      '';
    if (mappedPhone) cleanPhone = mappedPhone;
  }

  if (cleanPhone && cleanPhone.length >= 10) {
    const byPhone = liveWorkers.find(w => {
      const wPhone = normalizeE164Digits(w?.fields?.['WhatsApp Number'] || w?.fields?.['Phone E164'] || w?.fields?.['Phone'] || '');
      return wPhone && (wPhone === cleanPhone || wPhone.slice(-10) === cleanPhone.slice(-10));
    });
    if (byPhone) return byPhone;
  }

  const strippedVendorHint = String(vendorName || '').replace(/\s*\((?:contractor|subcontractor|tenant|client)\)\s*$/i, '').trim();
  const targetNameLower = String(workerName || workerRecord?.fields?.['Full Name'] || '').trim().toLowerCase();
  const targetVendorLower = String(strippedVendorHint || workerRecord?.fields?.['QBO Vendor Name'] || '').trim().toLowerCase();

  // Check alias table even if `workerPhone` wasn't passed
  const secondAliasPhone =
    WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE[normalizeAliasLookupKey(targetNameLower)] ||
    WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE[normalizeAliasLookupKey(targetVendorLower)] ||
    '';
  if (secondAliasPhone) {
    const byAliasPhone = liveWorkers.find(w => {
      const wPhone = normalizeE164Digits(w?.fields?.['WhatsApp Number'] || '');
      return wPhone && (wPhone === secondAliasPhone || wPhone.slice(-10) === secondAliasPhone.slice(-10));
    });
    if (byAliasPhone) return byAliasPhone;
  }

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

/**
 * Computes CRA-compliant Subcontractor Tax & Net Settlement Breakdown:
 * - Preserves 100% backwards-compatible fields (`subtotal`, `reimbursement`, `hstNumber`, `hasHst`,
 *   `hstAmount`, `totalAmount`) where `totalAmount` is the net payable Bill / Interac amount after
 *   any optional `loanDeductionCad`.
 * - Also exposes `grossApprovedAmount` (Labor + 13% HST + Reimbursements BEFORE loan deduction) and
 *   `loanDeduction` + `netPayableAmount` so CRA T5018 gross labor (`subtotal`) stays untouched while
 *   your Scotiabank Interac e-Transfer matches `netPayableAmount` down to the cent.
 */
function computeSubcontractorTaxBreakdown(laborSubtotalCad, rawHstNumber, reimbursementGrossCad = 0, loanDeductionCad = 0) {
  const subtotal = Number(Math.max(0, parseCommaSafeCurrency(laborSubtotalCad)).toFixed(2));
  const reimbursement = Number(Math.max(0, parseCommaSafeCurrency(reimbursementGrossCad)).toFixed(2));
  const hstNumber = normalizeHstNumber(rawHstNumber);
  const hasHst = Boolean(hstNumber);
  const hstAmount = hasHst ? Number((subtotal * ONTARIO_HST_RATE).toFixed(2)) : 0;
  const grossApprovedAmount = Number((subtotal + hstAmount + reimbursement).toFixed(2));
  const rawDeduction = Math.max(0, parseCommaSafeCurrency(loanDeductionCad));
  const loanDeduction = Number(Math.min(grossApprovedAmount, rawDeduction).toFixed(2));
  const netPayableAmount = Number(Math.max(0, grossApprovedAmount - loanDeduction).toFixed(2));

  return {
    subtotal,
    reimbursement,
    hstNumber,
    hasHst,
    hstAmount,
    grossApprovedAmount,
    loanDeduction,
    netPayableAmount,
    totalAmount: netPayableAmount
  };
}

function getWorkerNormalizedRoles(workerRecord) {
  if (!workerRecord || !workerRecord.fields) return [];
  const activeVal = workerRecord.fields['Active'];
  if (activeVal === false || String(activeVal || '').trim().toLowerCase() === 'false') return [];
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
 * Identifies Orillia shop-only fabrication welders (e.g. David Kihika & Michael Githinji, whose
 * `Role` in `Workers` is `Fabrication` without `Installer` or `Maintenance`) so `resolveQboExpenseAccount`
 * can automatically select `Subcontractors: Shop Fabrication` if Vanessa creates sub-accounts under `Subcontractors`.
 */
function workerIsFabricationOnlyRole(workerRecord) {
  const roles = getWorkerNormalizedRoles(workerRecord);
  if (roles.length === 0) return false;
  const hasFab = roles.some(r => r.includes('fabrication'));
  const hasFieldInstallOrMaint = roles.some(r => r.includes('installer') || r.includes('maintenance'));
  return hasFab && !hasFieldInstallOrMaint;
}

/**
 * Executive Non-Billable Self-Payout Guardrail:
 * Returns true if the worker has `Executive Leadership` (Bob or Rob in `Workers`) AND has no active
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
  const hasAnyRate =
    parseCommaSafeCurrency(f['Flat Court Rate']) > 0 ||
    parseCommaSafeCurrency(f['Turf Rate']) > 0 ||
    parseCommaSafeCurrency(f['Hourly Rate']) > 0;

  return !hasExplicitTier && !hasAnyRate;
}

/**
 * Unified `Payroll`-Pill Recipient Resolver:
 * Routes 100% of expense receipts, contractor court/turf/hours bills, bonuses, interest-free
 * worker loans, and tenant rent confirmation cards strictly to active `Workers` holding the
 * `Payroll` role pill (currently Bob `+14379287172`), falling back to `targetVerifiedPhone`
 * ONLY if zero active workers hold `Payroll`.
 */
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
  if (!cleanCaller) return false;

  const approverPhones = await resolvePayrollApproverPhones(activeCfg);
  if (approverPhones.includes(cleanCaller)) return true;

  const masterPhone = normalizeE164Digits(activeCfg?.meta?.targetVerifiedPhone || '14379287172');
  return Boolean(approverPhones.length === 0 && cleanCaller === masterPhone);
}

// ====================================================================
// 0F. MULTIPART BUILDER, RESILIENT GEMINI CASCADE & DIGEST EVENT LOG
// ====================================================================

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
    if (settledWeeklyEvents.length > 300) {
      settledWeeklyEvents.splice(0, settledWeeklyEvents.length - 300);
    }
  } catch (e) {}
}
// === END OF FINANCE.JS CHUNK 1 OF 10 ===
// === START OF FINANCE.JS CHUNK 2 OF 10 ===
// ====================================================================
// 0G. ZERO-DEPENDENCY NATIVE PDF 1.4 VOUCHER & STATEMENT GENERATORS
//     (SUBCONTRACTOR BILLS, BONUSES, INTEREST-FREE LOANS & RENT RECEIPTS)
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

function wrapPlainTextLines(text, maxChars = 46, maxLines = 4) {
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
  return lines.slice(0, Math.max(1, maxLines));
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
 * Shared Type-Safe PDF Drawing Primitives Factory (`createPdfDrawingPrimitives`):
 * Enforces numeric coercion on every coordinate and RGB channel and guards against
 * missing blue-channel arguments so `toFixed` can never throw at runtime.
 */
function createPdfDrawingPrimitives(ops) {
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
    const safeFont = fontKey === 'F2' ? 'F2' : 'F1';
    ops.push(
      `BT /${safeFont} ${num(size, 9)} Tf ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(blue).toFixed(3)} rg 1 0 0 1 ${num(x).toFixed(1)} ${num(y).toFixed(1)} Tm (${sanitizePdfWinAnsiText(textVal)}) Tj ET`
    );
  };
  const rectFill = (x, y, w, h, r, g, b) => {
    ops.push(
      `${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} rg ${num(x).toFixed(1)} ${num(y).toFixed(1)} ${num(w).toFixed(1)} ${num(h).toFixed(1)} re f`
    );
  };
  const rectStroke = (x, y, w, h, lineW, r, g, b) => {
    ops.push(
      `${num(lineW, 0.75).toFixed(2)} w ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} RG ${num(x).toFixed(1)} ${num(y).toFixed(1)} ${num(w).toFixed(1)} ${num(h).toFixed(1)} re S`
    );
  };
  const hLine = (x1, x2, y, lineW, r, g, b) => {
    ops.push(
      `${num(lineW, 0.5).toFixed(2)} w ${num(r).toFixed(3)} ${num(g).toFixed(3)} ${num(b).toFixed(3)} RG ${num(x1).toFixed(1)} ${num(y).toFixed(1)} m ${num(x2).toFixed(1)} ${num(y).toFixed(1)} l S`
    );
  };
  return { num, txt, rectFill, rectStroke, hLine };
}

/**
 * Determines whether a `billId` / `txnId` passed into PDF synthesis is an actual QuickBooks
 * numeric transaction ID rather than a placeholder (`null`, `'N/A (QBO sync skipped)'`, `'PAY1A2B'`).
 */
function isConfirmedQboNumericBillId(rawBillId) {
  const s = String(rawBillId ?? '').trim().replace(/^#/, '');
  if (!s) return false;
  if (/^(?:n\/a|pending|none|null|skipped|recorded)/i.test(s)) return false;
  if (/^PAY[A-F0-9]{4}$/i.test(s)) return false;
  return /^\d+$/.test(s);
}

function formatCadCurrencyForPdf(val) {
  const n = Number(parseCommaSafeCurrency(val));
  const absFormatted = Math.abs(n).toLocaleString('en-CA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return n < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

/**
 * 1-Page CRA-Compliant Subcontractor Self-Billing, Bonus & Loan-Deduction PDF Generator
 * (`buildSubcontractorVoucherPdfBuffer` — V6.5.8):
 * - Preserves 100% compatibility with all existing `server.js` and `finance.js` callers.
 * - Supports Bonus Vouchers (`isBonusVoucher` / `BONUS-`), CRA T5018 `Subcontractors` ledger tags,
 *   and itemized interest-free loan repayments (`loanDeductionCad`, `loanPriorBalanceCad`,
 *   `loanRemainingBalanceCad`) so gross `Subcontractors` labor stays accurate for tax reporting
 *   while `NET APPROVED PAYOUT` matches the exact Scotiabank Interac e-Transfer amount.
 */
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
  loanDeductionCad = 0,
  loanDeductionRateLabel = '',
  loanPriorBalanceCad = null,
  loanRemainingBalanceCad = null,
  isBonusVoucher = false,
  qboAccountLabel = 'Subcontractors',
  interacAlreadySent = false,
  interacSentAmountCad = null,
  isAmended = false,
  amountCad
}) {
  const ops = [];
  const { txt, rectFill, rectStroke, hLine } = createPdfDrawingPrimitives(ops);

  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(Math.max(0, parseCommaSafeCurrency(hstAmountCad)).toFixed(2));
  const reimbVal = Number(Math.max(0, parseCommaSafeCurrency(reimbursementCad)).toFixed(2));
  const loanDedVal = Number(Math.max(0, parseCommaSafeCurrency(loanDeductionCad)).toFixed(2));
  const passedAmountVal = Number(Math.max(0, parseCommaSafeCurrency(amountCad)).toFixed(2));

  const subVal = (subtotalCad !== null && subtotalCad !== undefined)
    ? Number(Math.max(0, parseCommaSafeCurrency(subtotalCad)).toFixed(2))
    : Number(Math.max(0, passedAmountVal + loanDedVal - hstVal - reimbVal).toFixed(2));

  const grossVal = Number((subVal + hstVal + reimbVal).toFixed(2));
  const netPayableVal = loanDedVal > 0
    ? Number(Math.max(0, grossVal - loanDedVal).toFixed(2))
    : (passedAmountVal > 0 ? passedAmountVal : grossVal);

  const hasConfirmedQboId = isConfirmedQboNumericBillId(billId);
  const cleanNumericBillId = hasConfirmedQboId ? String(billId).trim().replace(/^#/, '') : '';
  const effectiveIssueDate = issueDate || getTorontoFinanceDateIso();
  const cleanPhone = workerPhone ? `+${normalizeE164Digits(workerPhone)}` : '';

  const cleanDisplayWorker = resolveWorkerDisplayName(
    workerPhone ? { fields: { 'WhatsApp Number': workerPhone, 'Full Name': workerName || '' } } : null,
    workerName || vendorName || 'Subcontractor'
  );
  const cleanVendorDisplay = sanitizeUtf8MojibakeText(String(vendorName || cleanDisplayWorker || 'Subcontractor').trim());
  const detectedBonus = Boolean(isBonusVoucher || /^BONUS[-_]/i.test(String(docNumber || '')) || /\bbonus\b/i.test(String(description || '')));

  const formattedNetTotal = `${formatCadCurrencyForPdf(netPayableVal)} CAD`;

  let headerSubtitle = 'SUBCONTRACTOR SELF-BILLING INVOICE & TAX REMITTANCE VOUCHER';
  if (isAmended) {
    headerSubtitle = 'AMENDED SUBCONTRACTOR SELF-BILLING INVOICE & HST VOUCHER';
  } else if (detectedBonus) {
    headerSubtitle = 'SUBCONTRACTOR BONUS & INCENTIVE SELF-BILLING TAX VOUCHER';
  }

  const headerStatusText = isAmended
    ? 'AMENDED WITH CRA HST'
    : (interacAlreadySent
        ? 'APPROVED & E-TRANSFER SETTLED'
        : (detectedBonus ? 'BONUS APPROVED FOR PAYMENT' : 'APPROVED FOR PAYMENT'));

  let settlementBoxLine = 'Settlement: Interac e-Transfer / Direct';
  if (interacAlreadySent) {
    const sentNum = parseCommaSafeCurrency(interacSentAmountCad);
    if (sentNum > 0 && Math.abs(netPayableVal - sentNum) >= 0.01) {
      settlementBoxLine = `Settlement: Interac Sent ($${sentNum.toFixed(2)}; diff $${Math.abs(netPayableVal - sentNum).toFixed(2)})`;
    } else {
      settlementBoxLine = 'Settlement: Interac Sent (Settled - Do Not Re-Pay)';
    }
  } else if (loanDedVal > 0) {
    settlementBoxLine = `Net Interac Payout: $${netPayableVal.toFixed(2)} CAD (after loan deduct)`;
  }

  // Top Navy & Emerald Header Banner
  rectFill(0, 704, 612, 88, 0.059, 0.090, 0.165);
  rectFill(0, 700, 612, 4, 0.086, 0.639, 0.290);

  txt(48, 754, 'F2', 18, 1, 1, 1, 'BOUNCE PADEL COURTS LTD.');
  txt(48, 735, 'F1', 9.5, 0.78, 0.84, 0.92, headerSubtitle);
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, `Ontario, Canada  |  Accounts Payable (${qboAccountLabel || 'Subcontractors'} / CRA T5018 Ledger)`);

  txt(396, 754, 'F2', 9.3, 0.45, 0.92, 0.62, headerStatusText);
  txt(396, 737, 'F1', 9, 0.90, 0.94, 0.98, `Voucher #: ${docNumber || (hasConfirmedQboId ? cleanNumericBillId : 'ISSUED')}`);
  txt(396, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Issue Date: ${effectiveIssueDate}`);

  // Left Contractor Identity Card
  rectFill(48, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(48, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(60, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'ISSUED BY (INDEPENDENT CONTRACTOR)');
  txt(60, 640, 'F2', 12, 0.07, 0.10, 0.17, cleanVendorDisplay);
  if (cleanDisplayWorker && cleanDisplayWorker.toLowerCase() !== cleanVendorDisplay.toLowerCase()) {
    txt(60, 624, 'F1', 9.5, 0.25, 0.30, 0.38, `Operative: ${cleanDisplayWorker}`);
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

  // Right Payor & QuickBooks Sync Card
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
  txt(328, 591, 'F1', 8.2, 0.40, 0.46, 0.54, settlementBoxLine.slice(0, 48));

  // Line Items Table Header
  rectFill(48, 534, 516, 26, 0.098, 0.145, 0.240);
  txt(60, 543, 'F2', 9, 1, 1, 1, 'DESCRIPTION OF SERVICES, REIMBURSEMENTS & DEDUCTIONS');
  txt(350, 543, 'F2', 9, 1, 1, 1, 'RATE BASIS');
  txt(482, 543, 'F2', 9, 1, 1, 1, 'AMOUNT (CAD)');

  const descLines = wrapPlainTextLines(
    description || (detectedBonus ? 'Subcontractor Performance Bonus / Incentive' : 'Subcontractor Court Installation / Field Services'),
    46,
    3
  );
  const hasReimbLine = reimbVal > 0;
  const hasLoanDedLine = loanDedVal > 0;
  const extraRowsHeight = (hasReimbLine ? 24 : 0) + (hasLoanDedLine ? 24 : 0);
  const rowHeight = Math.max(58, 26 + descLines.length * 14 + extraRowsHeight);
  const rowBottomY = 534 - rowHeight;

  rectFill(48, rowBottomY, 516, rowHeight, 1, 1, 1);
  rectStroke(48, rowBottomY, 516, rowHeight, 0.75, 0.82, 0.86, 0.91);

  descLines.forEach((line, idx) => {
    txt(60, 514 - idx * 14, idx === 0 ? 'F2' : 'F1', 9.5, 0.10, 0.14, 0.20, line);
  });
  txt(350, 514, 'F1', 9.3, 0.20, 0.25, 0.33, String(rateBasis || 'Approved Rate').slice(0, 22));
  txt(482, 514, 'F2', 10, 0.07, 0.10, 0.17, `$${subVal.toFixed(2)}`);

  let nextExtraLineY = 514 - descLines.length * 14 - 8;

  if (hasReimbLine) {
    hLine(58, 554, nextExtraLineY + 11, 0.4, 0.86, 0.89, 0.93);
    const reimbDesc = String(reimbursementSummary || 'Out-of-Pocket Expense Receipt Reimbursement (Incl. Merchant HST)').slice(0, 48);
    txt(60, nextExtraLineY - 2, 'F1', 8.8, 0.14, 0.22, 0.32, reimbDesc);
    txt(350, nextExtraLineY - 2, 'F1', 8.5, 0.28, 0.34, 0.42, 'Receipt Pass-Through');
    txt(482, nextExtraLineY - 2, 'F2', 9.5, 0.07, 0.10, 0.17, `$${reimbVal.toFixed(2)}`);
    nextExtraLineY -= 24;
  }

  if (hasLoanDedLine) {
    hLine(58, 554, nextExtraLineY + 11, 0.4, 0.86, 0.89, 0.93);
    const loanLabel = String(loanDeductionRateLabel || 'Interest-Free Personal Loan / Advance Repayment').slice(0, 48);
    const remHint = (loanRemainingBalanceCad !== null && loanRemainingBalanceCad !== undefined)
      ? `Rem: $${Number(parseCommaSafeCurrency(loanRemainingBalanceCad)).toFixed(2)}`
      : '0% Interest Advance';
    txt(60, nextExtraLineY - 2, 'F1', 8.8, 0.45, 0.22, 0.08, loanLabel);
    txt(350, nextExtraLineY - 2, 'F1', 8.3, 0.45, 0.28, 0.12, remHint.slice(0, 22));
    txt(478, nextExtraLineY - 2, 'F2', 9.5, 0.58, 0.20, 0.08, `-$${loanDedVal.toFixed(2)}`);
  }

  // Right Summary Totals Box
  const summaryLines = [
    { label: detectedBonus ? 'Bonus Subtotal:' : 'Services Subtotal:', val: `$${subVal.toFixed(2)}`, bold: false, muted: false }
  ];
  if (cleanHst && hstVal > 0) {
    summaryLines.push({ label: 'Ontario HST (13%):', val: `$${hstVal.toFixed(2)}`, bold: false, muted: false });
  } else {
    summaryLines.push({ label: 'Contractor HST:', val: '$0.00 (Exempt)', bold: false, muted: true });
  }
  if (hasReimbLine) {
    summaryLines.push({ label: 'Receipts (Incl. HST):', val: `$${reimbVal.toFixed(2)}`, bold: false, muted: false });
  }
  if (hasLoanDedLine) {
    summaryLines.push({ label: 'Gross Approved:', val: `$${grossVal.toFixed(2)}`, bold: false, muted: false });
    summaryLines.push({ label: 'Less Loan Repayment:', val: `-$${loanDedVal.toFixed(2)}`, bold: true, warn: true });
  }

  const summaryBoxHeight = 36 + summaryLines.length * 16;
  const summaryTopY = rowBottomY - 14;
  rectFill(306, summaryTopY - summaryBoxHeight, 258, summaryBoxHeight, 0.955, 0.985, 0.965);
  rectStroke(306, summaryTopY - summaryBoxHeight, 258, summaryBoxHeight, 1.0, 0.086, 0.639, 0.290);

  summaryLines.forEach((sl, idx) => {
    const yPos = summaryTopY - 18 - idx * 16;
    const rCol = sl.warn ? 0.58 : (sl.muted ? 0.35 : 0.22);
    const gCol = sl.warn ? 0.20 : (sl.muted ? 0.40 : 0.28);
    const bCol = sl.warn ? 0.08 : (sl.muted ? 0.48 : 0.38);
    txt(318, yPos, sl.bold ? 'F2' : 'F1', 9, rCol, gCol, bCol, sl.label);
    txt(474, yPos, sl.bold ? 'F2' : 'F1', 9, rCol, gCol, bCol, sl.val);
  });

  const dividerY = summaryTopY - 12 - summaryLines.length * 16;
  hLine(318, 552, dividerY, 0.6, 0.72, 0.84, 0.76);
  txt(318, dividerY - 17, 'F2', 10.5, 0.06, 0.38, 0.18, hasLoanDedLine ? 'NET PAYOUT:' : 'TOTAL APPROVED:');
  txt(446, dividerY - 17, 'F2', 11.2, 0.06, 0.38, 0.18, formattedNetTotal);

  // Bottom Compliance & Loan Audit Box
  const hasLoanBalanceMeta = hasLoanDedLine || (loanRemainingBalanceCad !== null && loanRemainingBalanceCad !== undefined && Number(loanRemainingBalanceCad) > 0);
  const noteBoxHeight = hasLoanBalanceMeta ? 98 : 86;
  const noteBoxY = 112;
  rectFill(48, noteBoxY, 516, noteBoxHeight, 0.975, 0.978, 0.985);
  rectStroke(48, noteBoxY, 516, noteBoxHeight, 0.6, 0.84, 0.87, 0.92);

  txt(60, noteBoxY + noteBoxHeight - 18, 'F2', 9, 0.15, 0.20, 0.30, 'INDEPENDENT CONTRACTOR TAX & RECORDKEEPING NOTICE');
  txt(60, noteBoxY + noteBoxHeight - 34, 'F1', 8.3, 0.30, 0.35, 0.43, '1. Retain this PDF voucher for your annual income tax filing (CRA Form T2125 / T5018 Subcontractor compliance).');
  txt(60, noteBoxY + noteBoxHeight - 47, 'F1', 8.3, 0.30, 0.35, 0.43, '2. Out-of-pocket expense reimbursements are paid at 100% gross receipt total (excluded from taxable labor subtotal).');
  txt(
    60,
    noteBoxY + noteBoxHeight - 60,
    'F1',
    8.3,
    0.30,
    0.35,
    0.43,
    cleanHst
      ? `3. Contractor services HST collected under CRA Registration #${cleanHst} must be remitted to the CRA.`
      : '3. Independent subcontractors are responsible for applicable income tax, CPP, and GST/HST obligations.'
  );
  txt(
    60,
    noteBoxY + noteBoxHeight - 73,
    'F1',
    8.3,
    0.30,
    0.35,
    0.43,
    hasConfirmedQboId
      ? `4. Synchronized with QuickBooks Online AP (${qboAccountLabel || 'Subcontractors'} — Bill #${docNumber || cleanNumericBillId} / Txn ID ${cleanNumericBillId}).`
      : `4. QuickBooks Online AP Status: N/A (QBO sync skipped for Voucher #${docNumber || 'ISSUED'} - queued for /resync-qbo).`
  );

  if (hasLoanBalanceMeta) {
    const priorNum = loanPriorBalanceCad !== null && loanPriorBalanceCad !== undefined
      ? Number(parseCommaSafeCurrency(loanPriorBalanceCad))
      : Number((parseCommaSafeCurrency(loanRemainingBalanceCad || 0) + loanDedVal).toFixed(2));
    const remNum = loanRemainingBalanceCad !== null && loanRemainingBalanceCad !== undefined
      ? Number(parseCommaSafeCurrency(loanRemainingBalanceCad))
      : Math.max(0, Number((priorNum - loanDedVal).toFixed(2)));
    txt(
      60,
      noteBoxY + noteBoxHeight - 86,
      'F2',
      8.2,
      0.16,
      0.32,
      0.46,
      `5. Interest-Free Advance Balance: Prior $${priorNum.toFixed(2)}  |  Applied -$${loanDedVal.toFixed(2)}  |  Remaining $${remNum.toFixed(2)} CAD (0% Interest).`
    );
  }

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.8 on ${effectiveIssueDate} (America/Toronto)`);
  txt(412, 72, 'F1', 8, 0.48, 0.53, 0.60, 'Bounce Padel Courts Ltd. - Confidential');

  return compileSinglePagePdfBufferFromOps(ops);
}

/**
 * 1-Page Interest-Free Subcontractor Loan / Personal Advance Statement PDF Generator
 * (`buildWorkerLoanStatementPdfBuffer` — V6.5.8):
 * Synthesizes an official 0%-interest advance & principal repayment statement whenever a worker
 * loan is issued, adjusted, repaid via payout deduction, or settled in full.
 */
function buildWorkerLoanStatementPdfBuffer({
  statementNumber,
  qboTxnId = null,
  issueDate = null,
  workerName,
  vendorName = '',
  workerPhone = '',
  actionType = 'STATEMENT',
  initialLoanCad = 0,
  priorBalanceCad = 0,
  changeAmountCad = 0,
  remainingBalanceCad = 0,
  linkedVoucherNumber = '',
  notes = ''
}) {
  const ops = [];
  const { txt, rectFill, rectStroke, hLine } = createPdfDrawingPrimitives(ops);

  const effectiveDate = issueDate || getTorontoFinanceDateIso();
  const cleanDisplayWorker = resolveWorkerDisplayName(
    workerPhone ? { fields: { 'WhatsApp Number': workerPhone, 'Full Name': workerName || '' } } : null,
    workerName || vendorName || 'Contractor'
  );
  const cleanVendor = sanitizeUtf8MojibakeText(String(vendorName || cleanDisplayWorker).trim());
  const cleanPhone = workerPhone ? `+${normalizeE164Digits(workerPhone)}` : '';
  const stmtRef = String(statementNumber || `LN-${effectiveDate.slice(5).replace('-', '')}`).trim();

  const initVal = Number(Math.max(0, parseCommaSafeCurrency(initialLoanCad)).toFixed(2));
  const priorVal = Number(Math.max(0, parseCommaSafeCurrency(priorBalanceCad)).toFixed(2));
  const deltaVal = Number(parseCommaSafeCurrency(changeAmountCad).toFixed(2));
  const remVal = Number(Math.max(0, parseCommaSafeCurrency(remainingBalanceCad)).toFixed(2));
  const hasQboId = isConfirmedQboNumericBillId(qboTxnId);
  const cleanQboId = hasQboId ? String(qboTxnId).trim().replace(/^#/, '') : '';

  const normAction = String(actionType || 'STATEMENT').toUpperCase();
  const statusBanner = remVal <= 0.009
    ? 'PAID IN FULL ($0.00)'
    : (normAction === 'ISSUED' ? 'ADVANCE ISSUED (0% INT)' : 'ACTIVE — 0% INTEREST');

  let activityTitle = 'Interest-Free Personal Advance Balance Snapshot';
  if (normAction === 'ISSUED') {
    activityTitle = 'New Interest-Free Personal Advance Disbursed';
  } else if (normAction === 'REPAYMENT' || normAction === 'PAYOFF') {
    activityTitle = linkedVoucherNumber
      ? `Principal Repayment Applied on Voucher #${linkedVoucherNumber}`
      : 'Direct Principal Repayment Applied';
  } else if (normAction === 'ADJUSTMENT') {
    activityTitle = 'Payroll-Approved Principal Balance Adjustment';
  }

  // Top Navy & Emerald Header Banner
  rectFill(0, 704, 612, 88, 0.059, 0.090, 0.165);
  rectFill(0, 700, 612, 4, 0.086, 0.639, 0.290);

  txt(48, 754, 'F2', 18, 1, 1, 1, 'BOUNCE PADEL COURTS LTD.');
  txt(48, 735, 'F1', 10, 0.78, 0.84, 0.92, 'INTEREST-FREE SUBCONTRACTOR ADVANCE & REPAYMENT STATEMENT');
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, 'Ontario, Canada  |  0.00% Annual Interest  |  Friendly Crew Advance Ledger');

  txt(400, 754, 'F2', 10, 0.45, 0.92, 0.62, statusBanner);
  txt(400, 737, 'F1', 9, 0.90, 0.94, 0.98, `Statement #: ${stmtRef}`);
  txt(400, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Date Issued: ${effectiveDate}`);

  // Left Contractor Box
  rectFill(48, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(48, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(60, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'RECIPIENT (INDEPENDENT CONTRACTOR)');
  txt(60, 638, 'F2', 12, 0.07, 0.10, 0.17, cleanDisplayWorker);
  txt(60, 621, 'F1', 9.2, 0.25, 0.30, 0.38, `QBO Supplier: ${cleanVendor}`);
  if (cleanPhone) {
    txt(60, 605, 'F1', 9, 0.35, 0.40, 0.48, `WhatsApp / Tel: ${cleanPhone}`);
  }
  txt(60, 589, 'F2', 8.5, 0.06, 0.38, 0.18, 'Interest Rate: 0.00% (Interest-Free)');

  // Right Issuer Box
  rectFill(316, 578, 248, 98, 0.969, 0.976, 0.988);
  rectStroke(316, 578, 248, 98, 0.75, 0.82, 0.86, 0.91);

  txt(328, 658, 'F2', 8.5, 0.35, 0.42, 0.52, 'ISSUED BY (ADVANCE HOLDER)');
  txt(328, 638, 'F2', 12, 0.07, 0.10, 0.17, 'Bounce Padel Courts Ltd.');
  txt(328, 621, 'F1', 9.2, 0.25, 0.30, 0.38, `Original Advance Principal: $${initVal.toFixed(2)} CAD`);
  txt(
    328,
    605,
    'F1',
    8.8,
    0.35,
    0.40,
    0.48,
    hasQboId ? `QBO Ledger Ref: #${cleanQboId}` : 'Ledger: Titan OS Durable Advance Tracker'
  );
  txt(328, 589, 'F1', 8.3, 0.40, 0.46, 0.54, 'Flexible Repayment: 5% / 10% / Skip on Weekly Payout');

  // Activity Table
  rectFill(48, 530, 516, 26, 0.098, 0.145, 0.240);
  txt(60, 539, 'F2', 9, 1, 1, 1, 'ADVANCE / REPAYMENT ACTIVITY');
  txt(348, 539, 'F2', 9, 1, 1, 1, 'PRIOR PRINCIPAL');
  txt(472, 539, 'F2', 9, 1, 1, 1, 'CHANGE (CAD)');

  rectFill(48, 456, 516, 74, 1, 1, 1);
  rectStroke(48, 456, 516, 74, 0.75, 0.82, 0.86, 0.91);

  txt(60, 506, 'F2', 9.8, 0.10, 0.14, 0.20, activityTitle.slice(0, 52));
  const noteLines = wrapPlainTextLines(
    notes || 'Friendly interest-free advance tracked cleanly across weekly & court payouts.',
    54,
    2
  );
  noteLines.forEach((nl, i) => {
    txt(60, 489 - i * 13, 'F1', 8.5, 0.32, 0.38, 0.46, nl);
  });
  txt(348, 506, 'F1', 9.8, 0.20, 0.25, 0.33, `$${priorVal.toFixed(2)}`);
  const changeSignStr = deltaVal < 0
    ? `-$${Math.abs(deltaVal).toFixed(2)}`
    : (deltaVal > 0 ? `+$${deltaVal.toFixed(2)}` : '$0.00');
  txt(
    472,
    506,
    'F2',
    10,
    deltaVal < 0 ? 0.06 : 0.12,
    deltaVal < 0 ? 0.40 : 0.22,
    deltaVal < 0 ? 0.18 : 0.36,
    changeSignStr
  );

  // Remaining Principal Summary Box
  rectFill(306, 354, 258, 86, 0.955, 0.985, 0.965);
  rectStroke(306, 354, 258, 86, 1.0, 0.086, 0.639, 0.290);

  txt(320, 420, 'F1', 9.2, 0.25, 0.30, 0.38, 'Prior Balance:');
  txt(474, 420, 'F1', 9.2, 0.15, 0.20, 0.28, `$${priorVal.toFixed(2)}`);
  txt(320, 403, 'F1', 9.2, 0.25, 0.30, 0.38, deltaVal <= 0 ? 'Repayment Applied:' : 'Advance Added:');
  txt(474, 403, 'F2', 9.2, 0.15, 0.20, 0.28, changeSignStr);
  hLine(318, 552, 391, 0.6, 0.72, 0.84, 0.76);
  txt(320, 371, 'F2', 10.5, 0.06, 0.38, 0.18, 'REMAINING BALANCE:');
  txt(448, 371, 'F2', 11.2, 0.06, 0.38, 0.18, `${formatCadCurrencyForPdf(remVal)} CAD`);

  const noteBoxY = 124;
  rectFill(48, noteBoxY, 516, 74, 0.975, 0.978, 0.985);
  rectStroke(48, noteBoxY, 516, 74, 0.6, 0.84, 0.87, 0.92);

  txt(60, noteBoxY + 54, 'F2', 9, 0.15, 0.20, 0.30, 'INTEREST-FREE CREW ADVANCE TERMS & RECORDKEEPING');
  txt(60, noteBoxY + 37, 'F1', 8.5, 0.30, 0.35, 0.43, '1. This personal advance carries 0.00% interest and zero administrative fees.');
  txt(60, noteBoxY + 23, 'F1', 8.5, 0.30, 0.35, 0.43, '2. Repayments reduce remaining principal directly and do not reduce CRA gross subcontractor earnings.');
  txt(60, noteBoxY + 9, 'F1', 8.5, 0.30, 0.35, 0.43, '3. Retain this PDF statement alongside your weekly payout vouchers for personal recordkeeping.');

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.8 on ${effectiveDate} (America/Toronto)`);
  txt(412, 72, 'F1', 8, 0.48, 0.53, 0.60, 'Bounce Padel Courts Ltd. - Advance Ledger');

  return compileSinglePagePdfBufferFromOps(ops);
}

/**
 * 1-Page Official Ontario Rent Payment Receipt & QuickBooks SalesReceipt Voucher PDF
 * (`buildRentReceiptVoucherPdfBuffer` — V6.5.8):
 */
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
  const { txt, rectFill, rectStroke, hLine } = createPdfDrawingPrimitives(ops);

  const totalVal = Number(Math.max(0, parseCommaSafeCurrency(amountCad || DEFAULT_MONTHLY_RENT_CAD)).toFixed(2));
  const formattedTotal = `${formatCadCurrencyForPdf(totalVal)} CAD`;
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
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.5.8 on ${effectiveIssueDate} (America/Toronto)`);
  txt(412, 72, 'F1', 8, 0.48, 0.53, 0.60, 'Bounce Padel Courts Ltd. - Official Receipt');

  return compileSinglePagePdfBufferFromOps(ops);
}

// ====================================================================
// 0H. SUPABASE VAULT BINARY ARCHIVAL & QUICKBOOKS ATTACHABLE UPLOADER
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
// === END OF FINANCE.JS CHUNK 2 OF 10 ===
// === START OF FINANCE.JS CHUNK 3 OF 10 ===
// ====================================================================
// 0I. 6-LANGUAGE LOCALIZED VOUCHER, BONUS, LOAN & RENT CAPTION BUILDERS
//     (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`) + UTF-8 MOJIBAKE GUARD
// ====================================================================

function normalizeFinanceLocaleCode(rawLanguage = 'en') {
  const s = sanitizeUtf8MojibakeText(String(rawLanguage || 'en')).trim().toLowerCase();
  if (!s) return 'en';
  if (s === 'es' || s.startsWith('span') || s.startsWith('espa')) return 'es';
  if (s === 'fr' || s === 'fr-ca' || s === 'fr_ca' || s.startsWith('fren') || s.startsWith('fran')) return 'fr';
  if (s === 'sw' || s.startsWith('swah') || s.startsWith('kisw')) return 'sw';
  if (s === 'hi' || s.startsWith('hind')) return 'hi';
  if (s === 'pa' || s.startsWith('punj') || s.startsWith('panj') || s.startsWith('gurm')) return 'pa';
  return 'en';
}

/**
 * 6-Language Localized Subcontractor Invoice, Bonus & Loan-Deduction Caption Builder
 * (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`) with UTF-8 Mojibake Sanitization,
 * `INTERAC_ALREADY_SENT` Settlement Awareness & Interest-Free Loan Repayment Breakdown (V6.5.8).
 */
function buildLocalizedVoucherCaption({
  workerLanguage,
  vendorName,
  workerName = '',
  docNumber,
  description,
  amountCad,
  grossApprovedCad = null,
  hstNumber = null,
  hstAmountCad = 0,
  reimbursementCad = 0,
  loanDeductionCad = 0,
  loanDeductionLabel = '',
  loanRemainingBalanceCad = null,
  isBonusVoucher = false,
  interacAlreadySent = false,
  isAmended = false
}) {
  const lang = normalizeFinanceLocaleCode(workerLanguage);
  const safeVendor = sanitizeUtf8MojibakeText(vendorName || workerName || 'Independent Contractor');
  const safeDesc = sanitizeUtf8MojibakeText(description || 'Subcontractor Services');

  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(Math.max(0, parseCommaSafeCurrency(hstAmountCad)).toFixed(2));
  const reimbVal = Number(Math.max(0, parseCommaSafeCurrency(reimbursementCad)).toFixed(2));
  const loanDedVal = Number(Math.max(0, parseCommaSafeCurrency(loanDeductionCad)).toFixed(2));
  const netVal = Number(Math.max(0, parseCommaSafeCurrency(amountCad)).toFixed(2));
  const grossVal = (grossApprovedCad !== null && grossApprovedCad !== undefined)
    ? Number(Math.max(0, parseCommaSafeCurrency(grossApprovedCad)).toFixed(2))
    : Number((netVal + loanDedVal).toFixed(2));
  const hasRemLoan = loanRemainingBalanceCad !== null && loanRemainingBalanceCad !== undefined && Number(parseCommaSafeCurrency(loanRemainingBalanceCad)) >= 0;
  const remLoanVal = hasRemLoan ? Number(Math.max(0, parseCommaSafeCurrency(loanRemainingBalanceCad)).toFixed(2)) : null;

  const detectedBonus = Boolean(
    isBonusVoucher ||
    /^BONUS[-_]/i.test(String(docNumber || '')) ||
    /\bbonus\b/i.test(safeDesc)
  );

  const netAmtStr = `$${netVal.toFixed(2)} CAD`;
  const grossAmtStr = `$${grossVal.toFixed(2)} CAD`;
  const cleanRateTag = loanDeductionLabel ? ` (${sanitizeUtf8MojibakeText(loanDeductionLabel)})` : '';

  const hstLine = cleanHst && hstVal > 0 ? `\n🍁 *HST (13% | ${cleanHst}):* $${hstVal.toFixed(2)} CAD` : '';

  let rawOut = '';

  if (lang === 'es') {
    const titleEs = isAmended
      ? 'COMPROBANTE ACTUALIZADO CON HST'
      : (detectedBonus ? 'COMPROBANTE DE BONO / FACTURA FISCAL' : 'COMPROBANTE DE PAGO / FACTURA FISCAL');
    const reimbLineEs = reimbVal > 0 ? `\n🧾 *Reembolso de Recibos (100% Inc. HST):* $${reimbVal.toFixed(2)} CAD` : '';
    const loanBlockEs = loanDedVal > 0
      ? `\n💵 *Total Bruto Aprobado:* ${grossAmtStr}` +
        `\n🏦 *Abono a Préstamo (0% Interés${cleanRateTag}):* -$${loanDedVal.toFixed(2)} CAD` +
        (remLoanVal !== null ? `\n📉 *Saldo Restante del Préstamo:* $${remLoanVal.toFixed(2)} CAD` : '')
      : (remLoanVal !== null && remLoanVal > 0 ? `\n🏦 *Saldo de Préstamo (Sin descuento hoy):* $${remLoanVal.toFixed(2)} CAD` : '');
    const totalLabelEs = loanDedVal > 0 ? 'Pago Neto a Transferir' : 'Total Aprobado';

    rawOut =
      `🧾 *${titleEs}*\n` +
      `──────────────────────────────\n` +
      `📄 *Ref:* #${docNumber}\n` +
      `👤 *Contratista:* ${safeVendor}\n` +
      `🛠️ *Detalle:* ${safeDesc}${hstLine}${reimbLineEs}${loanBlockEs}\n` +
      `💰 *${totalLabelEs}:* *${netAmtStr}*\n` +
      `──────────────────────────────\n` +
      `_Descarga y guarda este PDF adjunto para tus registros contables e impuestos.${interacAlreadySent ? ' (Transferencia Interac ya enviada).' : ''}_`;
  } else if (lang === 'fr') {
    const titleFr = isAmended
      ? 'BORDEREAU FISCAL MODIFIÉ (TVH AJOUTÉE)'
      : (detectedBonus ? 'BORDEREAU DE PRIME / FACTURE FISCALE (PDF)' : 'FACTURE / BORDEREAU FISCAL DE SOUS-TRAITANT (PDF)');
    const reimbLineFr = reimbVal > 0 ? `\n🧾 *Remboursement des reçus (100 % taxes incl.) :* $${reimbVal.toFixed(2)} CAD` : '';
    const loanBlockFr = loanDedVal > 0
      ? `\n💵 *Montant brut approuvé :* ${grossAmtStr}` +
        `\n🏦 *Remboursement d'avance (0 % intérêt${cleanRateTag}) :* -$${loanDedVal.toFixed(2)} CAD` +
        (remLoanVal !== null ? `\n📉 *Solde restant de l'avance :* $${remLoanVal.toFixed(2)} CAD` : '')
      : (remLoanVal !== null && remLoanVal > 0 ? `\n🏦 *Solde de l'avance (aucune retenue) :* $${remLoanVal.toFixed(2)} CAD` : '');
    const totalLabelFr = loanDedVal > 0 ? 'Paiement net approuvé' : 'Total approuvé';
    const frSettlement = interacAlreadySent
      ? 'Votre virement Interac a déjà été envoyé.'
      : "Votre virement Interac est en file d'attente.";

    rawOut =
      `🧾 *${titleFr}*\n` +
      `──────────────────────────────\n` +
      `📄 *Réf. :* #${docNumber}\n` +
      `👤 *Entrepreneur :* ${safeVendor}\n` +
      `🛠️ *Travaux :* ${safeDesc}${hstLine}${reimbLineFr}${loanBlockFr}\n` +
      `💰 *${totalLabelFr} :* *${netAmtStr}*\n` +
      `──────────────────────────────\n` +
      `_Téléchargez et conservez ce PDF ci-joint pour vos dossiers fiscaux. ${frSettlement}_`;
  } else if (lang === 'sw') {
    const titleSw = isAmended
      ? 'STAKABADHI YA MALIPO ILIYOSASISHWA (HST)'
      : (detectedBonus ? 'STAKABADHI YA BONASI NA KODI (PDF)' : 'STAKABADHI YA MALIPO NA KODI (PDF)');
    const reimbLineSw = reimbVal > 0 ? `\n🧾 *Marejesho ya Risiti (100% pamoja na HST):* $${reimbVal.toFixed(2)} CAD` : '';
    const loanBlockSw = loanDedVal > 0
      ? `\n💵 *Jumla Kabla ya Makato:* ${grossAmtStr}` +
        `\n🏦 *Makato ya Mkopo (0% Riba${cleanRateTag}):* -$${loanDedVal.toFixed(2)} CAD` +
        (remLoanVal !== null ? `\n📉 *Salio la Mkopo Lililobaki:* $${remLoanVal.toFixed(2)} CAD` : '')
      : (remLoanVal !== null && remLoanVal > 0 ? `\n🏦 *Salio la Mkopo (Hakuna makato wiki hii):* $${remLoanVal.toFixed(2)} CAD` : '');
    const totalLabelSw = loanDedVal > 0 ? 'Malipo Halisi (Net)' : 'Jumla Iliyoidhinishwa';
    const swSettlement = interacAlreadySent ? ' (Malipo ya Interac tayari yametumwa).' : '';

    rawOut =
      `🧾 *${titleSw}*\n` +
      `──────────────────────────────\n` +
      `📄 *Namba:* #${docNumber}\n` +
      `👤 *Mkandarasi:* ${safeVendor}\n` +
      `🛠️ *Kazi:* ${safeDesc}${hstLine}${reimbLineSw}${loanBlockSw}\n` +
      `💰 *${totalLabelSw}:* *${netAmtStr}*\n` +
      `──────────────────────────────\n` +
      `_Pakua na uhifadhi PDF hii kwa kumbukumbu zako za kodi na uhasibu.${swSettlement}_`;
  } else if (lang === 'hi') {
    const titleHi = isAmended
      ? 'संशोधित भुगतान एवं HST टैक्स वाउचर (PDF)'
      : (detectedBonus ? 'बोनस भुगतान एवं टैक्स वाउचर (PDF)' : 'भुगतान एवं टैक्स वाउचर (PDF)');
    const reimbLineHi = reimbVal > 0 ? `\n🧾 *रसीद प्रतिपूर्ति (100% HST सहित):* $${reimbVal.toFixed(2)} CAD` : '';
    const loanBlockHi = loanDedVal > 0
      ? `\n💵 *कुल स्वीकृत राशि (Gross):* ${grossAmtStr}` +
        `\n🏦 *एडवांस/लोन कटौती (0% ब्याज${cleanRateTag}):* -$${loanDedVal.toFixed(2)} CAD` +
        (remLoanVal !== null ? `\n📉 *शेष लोन राशि:* $${remLoanVal.toFixed(2)} CAD` : '')
      : (remLoanVal !== null && remLoanVal > 0 ? `\n🏦 *शेष लोन राशि (इस बार कोई कटौती नहीं):* $${remLoanVal.toFixed(2)} CAD` : '');
    const totalLabelHi = loanDedVal > 0 ? 'शुद्ध भुगतान राशि (Net)' : 'कुल स्वीकृत राशि';
    const hiSettlement = interacAlreadySent ? ' (Interac ई-ट्रांसफर पहले ही भेजा जा चुका है)।' : '';

    rawOut =
      `🧾 *${titleHi}*\n` +
      `──────────────────────────────\n` +
      `📄 *वाउचर नं:* #${docNumber}\n` +
      `👤 *कॉन्ट्रैक्टर:* ${safeVendor}\n` +
      `🛠️ *कार्य विवरण:* ${safeDesc}${hstLine}${reimbLineHi}${loanBlockHi}\n` +
      `💰 *${totalLabelHi}:* *${netAmtStr}*\n` +
      `──────────────────────────────\n` +
      `_कृपया अपने टैक्स रिकॉर्ड के लिए इस PDF को डाउनलोड करके सुरक्षित रखें।${hiSettlement}_`;
  } else if (lang === 'pa') {
    const titlePa = isAmended
      ? 'ਸੋਧਿਆ ਹੋਇਆ ਪੇਮੈਂਟ ਅਤੇ HST ਟੈਕਸ ਵਾਊਚਰ (PDF)'
      : (detectedBonus ? 'ਬੋਨਸ ਪੇਮੈਂਟ ਅਤੇ ਟੈਕਸ ਵਾਊਚਰ (PDF)' : 'ਪੇਮੈਂਟ ਅਤੇ ਟੈਕਸ ਇਨਵੌਇਸ ਵਾਊਚਰ (PDF)');
    const reimbLinePa = reimbVal > 0 ? `\n🧾 *ਰਸੀਦਾਂ ਦੀ ਵਾਪਸੀ (100% HST ਸਮੇਤ):* $${reimbVal.toFixed(2)} CAD` : '';
    const loanBlockPa = loanDedVal > 0
      ? `\n💵 *ਕੁੱਲ ਮਨਜ਼ੂਰ ਰਕਮ (Gross):* ${grossAmtStr}` +
        `\n🏦 *ਐਡਵਾਂਸ/ਲੋਨ ਕਟੌਤੀ (0% ਵਿਆਜ${cleanRateTag}):* -$${loanDedVal.toFixed(2)} CAD` +
        (remLoanVal !== null ? `\n📉 *ਬਾਕੀ ਲੋਨ ਬਕਾਇਆ:* $${remLoanVal.toFixed(2)} CAD` : '')
      : (remLoanVal !== null && remLoanVal > 0 ? `\n🏦 *ਬਾਕੀ ਲੋਨ ਬਕਾਇਆ (ਇਸ ਹਫ਼ਤੇ ਕੋਈ ਕਟੌਤੀ ਨਹੀਂ):* $${remLoanVal.toFixed(2)} CAD` : '');
    const totalLabelPa = loanDedVal > 0 ? 'ਸ਼ੁੱਧ ਭੁਗਤਾਨ ਰਕਮ (Net)' : 'ਕੁੱਲ ਮਨਜ਼ੂਰ ਰਕਮ';
    const paSettlement = interacAlreadySent ? ' (Interac ਈ-ਟ੍ਰਾਂਸਫਰ ਪਹਿਲਾਂ ਹੀ ਭੇਜਿਆ ਜਾ ਚੁੱਕਾ ਹੈ)।' : '';

    rawOut =
      `🧾 *${titlePa}*\n` +
      `──────────────────────────────\n` +
      `📄 *ਇਨਵੌਇਸ ਨੰ:* #${docNumber}\n` +
      `👤 *ਠੇਕੇਦਾਰ:* ${safeVendor}\n` +
      `🛠️ *ਵੇਰਵਾ:* ${safeDesc}${hstLine}${reimbLinePa}${loanBlockPa}\n` +
      `💰 *${totalLabelPa}:* *${netAmtStr}*\n` +
      `──────────────────────────────\n` +
      `_ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਟੈਕਸ ਰਿਕਾਰਡ ਲਈ ਇਸ PDF ਨੂੰ ਡਾਊਨਲੋਡ ਕਰਕੇ ਸੰਭਾਲ ਲਵੋ।${paSettlement}_`;
  } else {
    const titleEn = isAmended
      ? 'AMENDED SUBCONTRACTOR TAX VOUCHER (HST ADDED)'
      : (detectedBonus ? 'SUBCONTRACTOR BONUS & TAX VOUCHER' : 'SUBCONTRACTOR INVOICE / TAX VOUCHER');
    const reimbLineEn = reimbVal > 0 ? `\n🧾 *Receipts Reimbursed (100% Incl. HST):* $${reimbVal.toFixed(2)} CAD` : '';
    const loanBlockEn = loanDedVal > 0
      ? `\n💵 *Gross Approved:* ${grossAmtStr}` +
        `\n🏦 *Interest-Free Advance Repayment${cleanRateTag}:* -$${loanDedVal.toFixed(2)} CAD` +
        (remLoanVal !== null ? `\n📉 *Remaining Advance Balance (0% Int):* $${remLoanVal.toFixed(2)} CAD` : '')
      : (remLoanVal !== null && remLoanVal > 0 ? `\n🏦 *Open Advance Balance (Skipped This Cycle):* $${remLoanVal.toFixed(2)} CAD` : '');
    const totalLabelEn = loanDedVal > 0 ? 'Net Payout Approved' : 'Total Approved';

    rawOut =
      `🧾 *${titleEn}*\n` +
      `──────────────────────────────\n` +
      `📄 *Invoice Ref:* #${docNumber}\n` +
      `👤 *Contractor:* ${safeVendor}\n` +
      `🛠️ *Scope:* ${safeDesc}${hstLine}${reimbLineEn}${loanBlockEn}\n` +
      `💰 *${totalLabelEn}:* *${netAmtStr}*\n` +
      `──────────────────────────────\n` +
      `_Download and save this attached PDF for your independent contractor tax records.${interacAlreadySent ? ' (Interac e-Transfer already settled).' : ''}_`;
  }

  return sanitizeUtf8MojibakeText(rawOut);
}

/**
 * 6-Language Localized Interest-Free Loan / Advance Statement Caption Builder (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`).
 */
function buildLocalizedLoanStatementCaption({
  workerLanguage = 'en',
  workerName = 'Contractor',
  statementNumber = '',
  actionType = 'STATEMENT',
  priorBalanceCad = 0,
  changeAmountCad = 0,
  remainingBalanceCad = 0,
  linkedVoucherNumber = ''
}) {
  const lang = normalizeFinanceLocaleCode(workerLanguage);
  const safeName = sanitizeUtf8MojibakeText(workerName || 'Contractor');
  const priorVal = Number(Math.max(0, parseCommaSafeCurrency(priorBalanceCad)).toFixed(2));
  const deltaVal = Number(parseCommaSafeCurrency(changeAmountCad).toFixed(2));
  const remVal = Number(Math.max(0, parseCommaSafeCurrency(remainingBalanceCad)).toFixed(2));
  const deltaStr = deltaVal < 0
    ? `-$${Math.abs(deltaVal).toFixed(2)} CAD`
    : (deltaVal > 0 ? `+$${deltaVal.toFixed(2)} CAD` : '$0.00 CAD');
  const refStr = statementNumber || 'ADVANCE';
  const vchSuffix = linkedVoucherNumber ? ` (#${linkedVoucherNumber})` : '';
  const normAction = String(actionType || 'STATEMENT').toUpperCase();

  let rawOut = '';
  if (lang === 'es') {
    const hdr = normAction === 'ISSUED' ? 'ESTADO DE ADELANTO PERSONAL (0% INTERÉS)' : 'ESTADO DE CUENTA DE ADELANTO (0% INTERÉS)';
    rawOut =
      `🏦 *${hdr}*\n` +
      `──────────────────────────────\n` +
      `📄 *Ref:* #${refStr}${vchSuffix}\n` +
      `👤 *Contratista:* ${safeName}\n` +
      `📊 *Saldo Anterior:* $${priorVal.toFixed(2)} CAD\n` +
      `🔄 *Movimiento:* ${deltaStr}\n` +
      `💰 *Saldo Restante (0% Interés):* *$${remVal.toFixed(2)} CAD*\n` +
      `──────────────────────────────\n` +
      `_Guarda este estado en PDF para tu control personal (0% de interés)._`;
  } else if (lang === 'fr') {
    rawOut =
      `🏦 *RELEVÉ D'AVANCE SANS INTÉRÊT (0 %)*\n` +
      `──────────────────────────────\n` +
      `📄 *Réf. :* #${refStr}${vchSuffix}\n` +
      `👤 *Entrepreneur :* ${safeName}\n` +
      `📊 *Solde précédent :* $${priorVal.toFixed(2)} CAD\n` +
      `🔄 *Variation :* ${deltaStr}\n` +
      `💰 *Solde restant (0 % intérêt) :* *$${remVal.toFixed(2)} CAD*\n` +
      `──────────────────────────────\n` +
      `_Conservez ce relevé PDF pour vos dossiers personnels (avance à 0 % d'intérêt)._`;
  } else if (lang === 'sw') {
    rawOut =
      `🏦 *TAARIFA YA MKOPO BILA RIBA (0% RIBA)*\n` +
      `──────────────────────────────\n` +
      `📄 *Namba:* #${refStr}${vchSuffix}\n` +
      `👤 *Mkandarasi:* ${safeName}\n` +
      `📊 *Salio la Awali:* $${priorVal.toFixed(2)} CAD\n` +
      `🔄 *Mabadiliko:* ${deltaStr}\n` +
      `💰 *Salio Lililobaki (0% Riba):* *$${remVal.toFixed(2)} CAD*\n` +
      `──────────────────────────────\n` +
      `_Pakua na uhifadhi PDF hii kwa kumbukumbu zako (mkopo huu hauna riba)._`;
  } else if (lang === 'hi') {
    rawOut =
      `🏦 *ब्याज-मुक्त एडवांस विवरण (0% ब्याज)*\n` +
      `──────────────────────────────\n` +
      `📄 *स्टेटमेंट नं:* #${refStr}${vchSuffix}\n` +
      `👤 *कॉन्ट्रैक्टर:* ${safeName}\n` +
      `📊 *पिछली शेष राशि:* $${priorVal.toFixed(2)} CAD\n` +
      `🔄 *बदलाव:* ${deltaStr}\n` +
      `💰 *नई शेष राशि (0% ब्याज):* *$${remVal.toFixed(2)} CAD*\n` +
      `──────────────────────────────\n` +
      `_कृपया अपने व्यक्तिगत रिकॉर्ड के लिए इस PDF स्टेटमेंट को सुरक्षित रखें।_`;
  } else if (lang === 'pa') {
    rawOut =
      `🏦 *ਵਿਆਜ-ਮੁਕਤ ਐਡਵਾਂਸ ਸਟੇਟਮੈਂਟ (0% ਵਿਆਜ)*\n` +
      `──────────────────────────────\n` +
      `📄 *ਸਟੇਟਮੈਂਟ ਨੰ:* #${refStr}${vchSuffix}\n` +
      `👤 *ਠੇਕੇਦਾਰ:* ${safeName}\n` +
      `📊 *ਪਿਛਲਾ ਬਕਾਇਆ:* $${priorVal.toFixed(2)} CAD\n` +
      `🔄 *ਤਬਦੀਲੀ:* ${deltaStr}\n` +
      `💰 *ਬਾਕੀ ਬਕਾਇਆ (0% ਵਿਆਜ):* *$${remVal.toFixed(2)} CAD*\n` +
      `──────────────────────────────\n` +
      `_ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਰਿਕਾਰਡ ਲਈ ਇਸ PDF ਸਟੇਟਮੈਂਟ ਨੂੰ ਸੰਭਾਲ ਕੇ ਰੱਖੋ।_`;
  } else {
    rawOut =
      `🏦 *INTEREST-FREE ADVANCE STATEMENT (0% INTEREST)*\n` +
      `──────────────────────────────\n` +
      `📄 *Statement Ref:* #${refStr}${vchSuffix}\n` +
      `👤 *Contractor:* ${safeName}\n` +
      `📊 *Prior Balance:* $${priorVal.toFixed(2)} CAD\n` +
      `🔄 *Activity:* ${deltaStr}\n` +
      `💰 *Remaining Balance (0% Int):* *$${remVal.toFixed(2)} CAD*\n` +
      `──────────────────────────────\n` +
      `_Download and save this attached PDF statement for your personal records._`;
  }

  return sanitizeUtf8MojibakeText(rawOut);
}

/**
 * 6-Language Localized Ontario Rent Receipt PDF Caption Builder (`en`, `es`, `fr-CA`, `sw`, `hi`, `pa`).
 */
function buildLocalizedRentVoucherCaption({
  tenantLanguage = 'en',
  voucherNumber,
  tenantName,
  rentalPeriodLabel,
  paymentMethodLabel,
  amountCad,
  qboSalesReceiptId = null
}) {
  const lang = normalizeFinanceLocaleCode(tenantLanguage);
  const safeTenant = sanitizeUtf8MojibakeText(tenantName || 'Tenant');
  const safePeriod = sanitizeUtf8MojibakeText(rentalPeriodLabel || getTorontoFinanceDateIso());
  const safeMethod = sanitizeUtf8MojibakeText(paymentMethodLabel || 'Interac e-Transfer');
  const amtStr = `$${Number(Math.max(0, parseCommaSafeCurrency(amountCad))).toFixed(2)} CAD`;
  const hasQbo = isConfirmedQboNumericBillId(qboSalesReceiptId);
  const qboLine = hasQbo ? `\n🏦 *QBO Ledger ID:* #${String(qboSalesReceiptId).trim().replace(/^#/, '')}` : '';

  let rawOut = '';
  if (lang === 'es') {
    rawOut =
      `🧾 *RECIBO OFICIAL DE ALQUILER (#${voucherNumber})*\n` +
      `──────────────────────────────\n` +
      `👤 *Inquilino:* ${safeTenant}\n` +
      `📅 *Período:* ${safePeriod}\n` +
      `💳 *Método:* ${safeMethod}\n` +
      `💰 *Total Pagado:* *${amtStr}*${qboLine}\n` +
      `──────────────────────────────\n` +
      `_Descarga y guarda este recibo PDF oficial para tus registros._`;
  } else if (lang === 'fr') {
    rawOut =
      `🧾 *REÇU OFFICIEL DE LOYER (#${voucherNumber})*\n` +
      `──────────────────────────────\n` +
      `👤 *Locataire :* ${safeTenant}\n` +
      `📅 *Période :* ${safePeriod}\n` +
      `💳 *Méthode :* ${safeMethod}\n` +
      `💰 *Montant payé :* *${amtStr}*${qboLine}\n` +
      `──────────────────────────────\n` +
      `_Téléchargez et conservez ce reçu PDF officiel pour vos dossiers._`;
  } else if (lang === 'sw') {
    rawOut =
      `🧾 *RISITI RASMI YA KODI YA NYUMBA (#${voucherNumber})*\n` +
      `──────────────────────────────\n` +
      `👤 *Mpangaji:* ${safeTenant}\n` +
      `📅 *Kipindi:* ${safePeriod}\n` +
      `💳 *Njia ya Malipo:* ${safeMethod}\n` +
      `💰 *Kiasi Kilicholipwa:* *${amtStr}*${qboLine}\n` +
      `──────────────────────────────\n` +
      `_Pakua na uhifadhi risiti hii rasmi ya PDF kwa kumbukumbu zako._`;
  } else {
    rawOut =
      `🧾 *OFFICIAL RENT RECEIPT VOUCHER (#${voucherNumber})*\n` +
      `──────────────────────────────\n` +
      `👤 *Tenant:* ${safeTenant}\n` +
      `📅 *Period:* ${safePeriod}\n` +
      `💳 *Method:* ${safeMethod}\n` +
      `💰 *Amount Paid:* *${amtStr}*${qboLine}\n` +
      `──────────────────────────────\n` +
      `_Download and save this attached PDF receipt for your records._`;
  }

  return sanitizeUtf8MojibakeText(rawOut);
}

// ====================================================================
// 0J. COLD-WINDOW PDF AUTO-DROP QUEUE, ASYNC 131047 HOOK & PAYROLL-PILL DISPATCH
// ====================================================================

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
  pendingColdPdfDeliveries.set(cleanPhone, filtered.slice(-6));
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
 * Automatically flushes any queued cold-window PDF vouchers/statements the moment a worker
 * sends any inbound WhatsApp message, pin, media item, or button tap (re-opening their 24h window).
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

// Explicit alias supporting `server.js` fallback check (`finance.flushPendingColdPdfsForRecipient`)
const flushPendingColdPdfsForRecipient = flushPendingColdPdfsForPhone;

/**
 * Cold-Window Safe Native HTTPS WhatsApp PDF Uploader & Dispatcher (V6.5.8 Hardened):
 * 1. Sanitizes UTF-8 mojibake on outgoing captions.
 * 2. Proactively checks recipient's 24h inbound window (`config.isRecipient24hWindowOpenProactive`).
 *    - If COLD (>24h): Dispatches `titan_ops_alert` Utility template (packing up to 780 chars)
 *      carrying the clickable 7-day `signedBackupUrl` AND queues the native `.pdf` buffer in
 *      `pendingColdPdfDeliveries` for instant auto-drop when the recipient replies.
 * 3. If WARM (<24h): Uploads raw PDF binary via deterministic `Content-Length` HTTPS multipart
 *    (`MAID-v25` aware when `wabaId` is present), sends `type: "document"`, stages async-131047
 *    safety net, and uses signature-aware `invokeFinanceTextSend` on link fallback.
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

  // 1. Proactive Cold-Window Check (prevents silent Meta async 131047 PDF drops)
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

        if (templateSent) {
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
        let upData = {};
        try { upData = JSON.parse(upRes.bodyText || '{}'); } catch (e) {}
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

  // Signature-aware fallback (prevents 2-arg vs 3-arg `sendWhatsAppMessage` shift)
  if (signedBackupUrl && (typeof sendWhatsAppMessage === 'function' || typeof activeCfg?.sendWhatsAppMessage === 'function')) {
    const sentFallback = await invokeFinanceTextSend(
      activeCfg,
      sendWhatsAppMessage,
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
      recordFinanceMetric('cold_template_rescues', 1, safeWaFileName);
      return { ok: true, mode: 'window_aware_link_fallback', coldQueued: true, mediaId };
    }
  }

  return { ok: false, reason: lastMetaError || 'Document dispatch failed', mediaId };
}

/**
 * Unified `Payroll`-Pill Interactive Card Dispatcher (`dispatchCardToPayrollPillApprovers` — V6.5.8):
 * Guarantees that EVERY Receipt Triage card, Contractor Court/Turf/Hours Bill card, Bonus card,
 * Interest-Free Worker Loan card, and Tenant Rent Confirmation card routes strictly to active
 * `Payroll` pill holders in Airtable `Workers` (using signature-aware button invocation so
 * custom wrappers with default parameters like `btns = []` never drop live cards).
 */
async function dispatchCardToPayrollPillApprovers(config, {
  cardText,
  buttons = [],
  alertTitle = 'Payroll Review Required',
  alertDetails = '',
  requestedBy = 'Titan OS Finance',
  preloadedWorkers = null,
  fallbackExecutivePhone = null,
  rawSendWhatsAppButtons = null,
  rawSendWhatsAppMessage = null
} = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const cleanCard = sanitizeUtf8MojibakeText(String(cardText || '').trim());
  if (!cleanCard) return [];

  const safeButtons = Array.isArray(buttons) ? buttons.slice(0, 3) : [];
  let approverPhones = await resolvePayrollApproverPhones(activeCfg, preloadedWorkers);
  if (approverPhones.length === 0 && fallbackExecutivePhone) {
    const cleanFb = normalizeE164Digits(fallbackExecutivePhone);
    if (cleanFb) approverPhones = [cleanFb];
  }

  const hasCustomButtonOverride = Boolean(
    typeof rawSendWhatsAppButtons === 'function' &&
    rawSendWhatsAppButtons !== activeCfg?.sendWhatsAppButtons
  );

  const deliveredTo = [];
  for (const approverPhone of approverPhones) {
    try {
      if (hasCustomButtonOverride && safeButtons.length > 0) {
        await invokeFinanceButtonsSend(
          activeCfg,
          rawSendWhatsAppButtons,
          rawSendWhatsAppMessage,
          approverPhone,
          cleanCard,
          safeButtons
        );
        deliveredTo.push(approverPhone);
      } else if (typeof activeCfg?.sendInternalOpsMessageWindowAware === 'function') {
        if (typeof activeCfg?.queueColdTextReportForAutoDrop === 'function') {
          activeCfg.queueColdTextReportForAutoDrop(approverPhone, alertTitle, cleanCard);
        }
        await activeCfg.sendInternalOpsMessageWindowAware(activeCfg, approverPhone, {
          text: cleanCard,
          buttons: safeButtons.length > 0 ? safeButtons : undefined,
          alertTitle,
          alertDetails: alertDetails || `${alertTitle} — reply "Pending" to review.`,
          requestedBy
        });
        deliveredTo.push(approverPhone);
      } else if (safeButtons.length > 0) {
        await invokeFinanceButtonsSend(
          activeCfg,
          rawSendWhatsAppButtons,
          rawSendWhatsAppMessage,
          approverPhone,
          cleanCard,
          safeButtons
        );
        deliveredTo.push(approverPhone);
      } else {
        await invokeFinanceTextSend(activeCfg, rawSendWhatsAppMessage, approverPhone, cleanCard);
        deliveredTo.push(approverPhone);
      }
    } catch (err) {
      console.warn(`[Payroll-Pill Card Dispatch Warning] +${approverPhone} (${alertTitle}):`, err.message);
    }
  }

  return deliveredTo;
}
// === END OF FINANCE.JS CHUNK 3 OF 10 ===
// === START OF FINANCE.JS CHUNK 4 OF 10 ===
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
// 1B. DYNAMIC CATALOG, QBO INVENTORY QTY SYNC, CRA T5018 `SUBCONTRACTORS`
//     & WAREHOUSE-CLUB (`COSTCO`) ACCOUNT HYGIENE + SYMMETRICAL 6240 VENDORS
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

async function getCachedAccounts(config, forceRefresh = false) {
  if (!forceRefresh && cachedAccounts && cachedAccounts.length > 0) return cachedAccounts;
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

/**
 * QuickBooks Online Expense & COGS Account Resolver (`resolveQboExpenseAccount` — V6.5.8 Hygiene):
 * 1. CRA T5018 `Subcontractors` Priority: Routes all human independent-contractor labor, weekly hours,
 *    court/turf installs, and contractor bonuses to `Subcontractors` FIRST (automatically picking up
 *    `Subcontractors: Shop Fabrication` or `Subcontractors: Field Installation` sub-accounts if added
 *    in QBO), keeping `Court Installation Costs` strictly for third-party B2B site/freight vendors.
 * 2. Warehouse-Club Hygiene (`Costco`, `Costco Wholesale`, `Walmart`): Routes warehouse-club runs to
 *    `Tools and Supplies` / `Materials & Supplies` instead of `Meals & Entertainment` unless the
 *    receipt is explicitly a prepared food-court / restaurant / crew meal purchase.
 */
async function resolveQboExpenseAccount(config, categoryHint = '', descriptionHint = '', opts = {}) {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) return { value: '1', name: 'Tools and Supplies' };

  const expensePool = accounts.filter(a =>
    a.AccountType === 'Expense' || a.AccountType === 'Cost of Goods Sold'
  );
  const pool = expensePool.length > 0 ? expensePool : accounts;
  const signal = `${categoryHint || ''} ${descriptionHint || ''}`.toLowerCase();
  const acctText = (a) => `${a.Name || ''} ${a.FullyQualifiedName || ''}`;

  const findToolsOrSuppliesAccount = () =>
    pool.find(a => /^tools\s*(?:&|and)\s*supplies$/i.test(String(a.Name || '').trim())) ||
    pool.find(a => /tools?\s*(?:&|and)?\s*(?:supplies|equipment)|shop\s*expense|materials?\s*(?:&|and)\s*supplies|job\s*materials?/i.test(acctText(a))) ||
    pool.find(a => /supplies|cost\s*of\s*goods/i.test(acctText(a)));

  let matched = null;

  const isHumanContractorLabor =
    opts.isSubcontractorLabor === true ||
    (!opts.isB2bThirdPartyInstallVendor &&
      /\b(subcontract|subcontractor|installer|installation\s*labou?r|court\s*install|turf\s*install|weekly\s*hours|maintenance\s*hours|welder|fabrication\s*hours|contractor\s*bonus|incentive\s*payout|labour|labor|crew\s*payout)\b/i.test(signal));

  const isWarehouseClub = /\b(costco|costco\s*wholesale|wholesale\s*club|walmart|sam'?s\s*club)\b/i.test(signal);
  const isExplicitPreparedMealAtClub =
    isWarehouseClub &&
    /\b(food\s*court|pizza\s*slice|hot\s*dog|catering\s*platter|team\s*lunch|crew\s*dinner|restaurant\s*meal)\b/i.test(String(descriptionHint || '')) &&
    !/\b(towels?|wipes?|water\s*cases?|gatorade|batteries|gloves?|trash\s*bags?|cleaning|soap|detergent|supplies|tools?|storage|bins?)\b/i.test(String(descriptionHint || ''));

  if (opts.isB2bThirdPartyInstallVendor === true) {
    matched =
      pool.find(a => /^court\s*installation\s*costs$/i.test(String(a.Name || '').trim())) ||
      pool.find(a => /court\s*installation|court\s*manufacturing/i.test(acctText(a)));
  } else if (isHumanContractorLabor) {
    // 1. Optional sub-account detection if Vanessa splits Shop Fabrication vs. Field Installation under Subcontractors
    if (opts.isFabricationOnlyWorker === true || /\b(orillia\s*shop|welding\s*bay|shop\s*fabrication)\b/i.test(signal)) {
      matched = pool.find(a => /subcontractors?.*(?:fab|weld|shop|manufactur)/i.test(acctText(a)));
    } else {
      matched = pool.find(a => /subcontractors?.*(?:field|install)/i.test(acctText(a)));
    }
    // 2. Primary CRA T5018 `Subcontractors` parent account (strictly ahead of `Court Installation Costs`!)
    if (!matched) {
      matched =
        pool.find(a => /^subcontractors?$/i.test(String(a.Name || '').trim())) ||
        pool.find(a => /\bsubcontractors?\b|\bcontract\s*labou?r\b/i.test(acctText(a))) ||
        pool.find(a => /court\s*installation\s*costs|direct\s*labou?r|cost\s*of\s*labor/i.test(acctText(a)));
    }
  } else if (isWarehouseClub && !isExplicitPreparedMealAtClub) {
    // Costco / Walmart runs default to `Tools and Supplies` / `Materials & Supplies` unless fuel/gas pump
    if (/\b(costco\s*gas|fuel|gasoline|diesel|regular\s*pump)\b/i.test(signal)) {
      matched = pool.find(a => /^travel\s*costs$/i.test(String(a.Name || '').trim()) || /travel|fuel|gas|automobile/i.test(acctText(a)));
    } else {
      matched = findToolsOrSuppliesAccount();
    }
  } else if (/\b(forklift\s*repair|forklift\s*service|propane\s*forklift)\b/i.test(signal)) {
    matched =
      pool.find(a => /forklift\s*repairs?/i.test(acctText(a))) ||
      findToolsOrSuppliesAccount();
  } else if (/\b(tools?\s*(?:&|and)?\s*(?:equipment|supplies)|power\s*tool|rotary\s*hammer|hammer\s*drill|sds|impact\s*driver|angle\s*grinder|laser\s*level|suction\s*cup|milwaukee|dewalt|makita|hilti|bosch|wurth|ihl)\b/i.test(signal)) {
    matched = findToolsOrSuppliesAccount();
  } else if (/\b(fuel|gas|diesel|esso|petro|shell|uber|lyft|travel|flight|air\s*canada|westjet|hotel|lodging|booking\.com|wynn'?s|garden\s*inn|comfort\s*inn|holiday\s*inn|superpass|407\s*etr|parking|toll)\b/i.test(signal)) {
    matched =
      pool.find(a => /^travel\s*costs$/i.test(String(a.Name || '').trim())) ||
      pool.find(a => /travel|lodging|hotel|fuel|gas|vehicle\s*fuel|automobile/i.test(acctText(a)) && !/repair/i.test(a.Name || ''));
  } else if (/\b(meal|restaurant|food|beverage|coffee|cafe|lunch|dinner|breakfast|a\s*&\s*w|tim\s*horton|mcdonald|osmow|wendy'?s|subway|starbucks)\b/i.test(signal)) {
    matched =
      pool.find(a => /^meals?\s*(?:&|and)\s*entertainment$/i.test(String(a.Name || '').trim())) ||
      pool.find(a => /meal|entertainment|restaurant|food/i.test(acctText(a)));
  } else if (/\b(oil\s*change|valvoline|napa|tire|vehicle\s*service|auto\s*repair|truck\s*repair|brake)\b/i.test(signal)) {
    matched = pool.find(a => /auto\s*repair|vehicle\s*repair|repair.*maintenance/i.test(acctText(a)) && !/deleted/i.test(a.Name || ''));
  } else if (/\b(disposal|waste|recycling|dump|landfill|bin\s*rental)\b/i.test(signal)) {
    matched =
      pool.find(a => /disposal|waste|court\s*installation\s*costs/i.test(acctText(a))) ||
      findToolsOrSuppliesAccount();
  } else if (/\b(hardware|supplies|lumber|electric|sealant|silicone|home\s*depot|canadian\s*tire|rona|lowe'?s|home\s*hardware|brafasco|fastenal|mcmaster|simcoe\s*gases|material|reimburs)\b/i.test(signal)) {
    matched = findToolsOrSuppliesAccount();
  } else if (/\b(software|subscription|render|supabase|openai|google\s*cloud|saas|hosting)\b/i.test(signal)) {
    matched =
      pool.find(a => /^dues\s*(?:&|and)\s*subscriptions$/i.test(String(a.Name || '').trim())) ||
      pool.find(a => /dues\s*(?:&|and)\s*subscriptions|software|office\s*expenses?/i.test(acctText(a)));
  } else if (/\b(office|printer|staples|paper|postage|courier)\b/i.test(signal)) {
    matched = pool.find(a => /^office\s*expenses?$/i.test(String(a.Name || '').trim()) || /office/i.test(acctText(a)));
  }

  if (!matched) {
    matched =
      findToolsOrSuppliesAccount() ||
      pool.find(a => a.AccountType === 'Expense' && !/auto\s*repair|bank|interest|depreciation|deleted/i.test(a.Name || '')) ||
      pool[0];
  }

  return { value: String(matched.Id), name: matched.Name };
}

/**
 * Resolves the QuickBooks Asset Account used for Interest-Free Subcontractor Loans / Advances
 * & `-5%` / `-10%` / `-15%` Payout Deductions (`resolveQboLoanAdvanceAccount` — V6.5.8):
 * - Automatically binds to `Subcontractor Advances` / `Worker Advances` (`Other Current Asset`) as soon
 *   as Vanessa creates it in QBO.
 * - Gracefully falls back to `Prepaid Expenses` or `Uncategorized Asset` (both confirmed active in
 *   Bounce Padel's QBO ledger) so loan deductions reduce net Bill payables cleanly without reducing
 *   gross `Subcontractors` T5018 labor!
 */
async function resolveQboLoanAdvanceAccount(config) {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) {
    return { value: '1', name: 'Prepaid Expenses', isDedicatedAdvanceAsset: false };
  }

  const acctText = (a) => `${a.Name || ''} ${a.FullyQualifiedName || ''}`;
  const assetPool = accounts.filter(a =>
    /other\s*current\s*asset|asset/i.test(String(a.AccountType || '')) &&
    !/inventory\s*asset|undeposited\s*funds|accounts\s*receivable/i.test(`${a.Name || ''} ${a.AccountSubType || ''}`)
  );

  const dedicated =
    assetPool.find(a => /subcontractor\s*advances?|worker\s*advances?|contractor\s*advances?|employee\s*advances?|crew\s*(?:loans?|advances?)|loans?\s*receivable/i.test(acctText(a))) ||
    accounts.find(a => /subcontractor\s*advances?|worker\s*advances?|contractor\s*advances?|crew\s*(?:loans?|advances?)/i.test(acctText(a)));

  if (dedicated) {
    return {
      value: String(dedicated.Id),
      name: dedicated.Name,
      isDedicatedAdvanceAsset: true
    };
  }

  const fallbackAsset =
    assetPool.find(a => /^prepaid\s*expenses?$/i.test(String(a.Name || '').trim())) ||
    assetPool.find(a => /^uncategorized\s*asset$/i.test(String(a.Name || '').trim())) ||
    assetPool[0] ||
    null;

  if (fallbackAsset) {
    return {
      value: String(fallbackAsset.Id),
      name: fallbackAsset.Name,
      isDedicatedAdvanceAsset: false
    };
  }

  const expFallback = await resolveQboExpenseAccount(config, 'Subcontractors', 'Subcontractor Advance Offset');
  return {
    value: expFallback.value,
    name: expFallback.name,
    isDedicatedAdvanceAsset: false
  };
}

async function resolveQboPaymentAccount(config, cardLast4Hint = '') {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) return { value: '1', name: 'Cash on Hand' };

  const clean4 = String(cardLast4Hint || '').replace(/\D/g, '').slice(-4);
  let matched = null;
  if (clean4.length === 4) {
    matched = accounts.find(a => a.AccountType === 'Credit Card' && String(a.Name || '').includes(clean4));
  }
  if (!matched) {
    matched = accounts.find(a => a.AccountType === 'Credit Card') ||
              accounts.find(a => a.AccountType === 'Bank' && /checking|chequing|operating|scotiabank|rbc|td|bmo|cash/i.test(a.Name || '')) ||
              accounts.find(a => a.AccountType === 'Bank') ||
              accounts.find(a => a.AccountType === 'Other Current Asset') ||
              accounts[0];
  }

  return { value: String(matched.Id), name: matched.Name };
}

/**
 * Symmetrical QuickBooks Vendor Resolver with Automatic Error `6240` Name-Collision Healing
 * & Legacy QBO Payee Awareness (`findOrCreateQboVendor` — V6.5.8):
 * - Because Intuit shares one unique `DisplayName` namespace across Customers, Vendors, and Employees,
 *   a contractor who already exists as a QBO Customer (e.g. Morris Wambugu's monthly rent Customer record)
 *   or Employee triggers Intuit Error `6240` (`Duplicate Name Exists Error`) on `POST /vendor`.
 * - Automatically falls back to resolving/creating `"<Name> (Contractor)"` while keeping `PrintOnCheckName`
 *   set to their clean legal name (`"<Name>"`).
 * - Preserves `"Alexia Valencia"` QBO Vendor binding when `vendorDisplayName` is `"Alexia Valencia"` or
 *   when phone `+14375595098` resolves to Alexis's existing QBO Vendor record.
 */
async function findOrCreateQboVendor(config, vendorDisplayName, phone = null, hstNumber = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!vendorDisplayName) return null;
  let cleanDisplay = sanitizeUtf8MojibakeText(String(vendorDisplayName)).trim().replace(/\s+/g, ' ');
  if (!cleanDisplay || /^unknown\s*vendor$/i.test(cleanDisplay)) return null;

  const cleanPhone = normalizeE164Digits(phone || '');
  // If caller passed display alias "Alexis" / "Alexis Valencia" for +14375595098, check existing QBO "Alexia Valencia" first so we never mint a duplicate supplier
  if (cleanPhone === '14375595098' && /^alexis(?:\s+valencia)?$/i.test(cleanDisplay)) {
    cleanDisplay = 'Alexia Valencia';
  }

  const cleanHst = normalizeHstNumber(hstNumber);
  const cacheKey = cleanDisplay.toLowerCase();
  if (cachedVendorsMap.has(cacheKey) && !cleanHst) {
    return cachedVendorsMap.get(cacheKey);
  }

  const baseLegalName = cleanDisplay.replace(/\s*\((?:contractor|subcontractor)\)\s*$/i, '').trim() || cleanDisplay;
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
      const likeQuery = `select * from Vendor where DisplayName LIKE '%${escapedBase}%' and Active in (true, false) MAXRESULTS 6`;
      const likeRes = await qboApiRequest(activeCfg, likeQuery);
      const candidates = likeRes?.QueryResponse?.Vendor || [];
      existing =
        candidates.find(v => String(v.DisplayName || '').toLowerCase() === cacheKey) ||
        candidates.find(v => String(v.DisplayName || '').toLowerCase() === contractorFallbackDisplay.toLowerCase()) ||
        candidates.find(v => String(v.DisplayName || '').toLowerCase().startsWith(baseLegalName.toLowerCase())) ||
        candidates[0] ||
        null;
    }

    if (existing) {
      return await hydrateAndCacheExistingVendor(existing);
    }

    // 2. Primary Vendor Creation
    const printName = cleanPhone === '14375595098' ? 'Alexis Valencia' : baseLegalName;
    const buildCreatePayload = (dispName) => {
      const p = {
        DisplayName: dispName,
        PrintOnCheckName: printName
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
  return { value: '1', name: 'Services' };
}

async function resolveCategoryItemRef(config, categoryName, descriptionContext = '') {
  const items = await getCachedCatalogItems(config);
  if (!items || items.length === 0) return { value: '1', name: 'Services' };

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
  return '1001';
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
  return '1001';
}

// ====================================================================
// 2. ACCOUNTS RECEIVABLE & AGING (`/ar`)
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
    const customerName = sanitizeUtf8MojibakeText(inv.CustomerRef?.name || 'Unknown Client');
    const invoiceNum = inv.DocNumber || inv.Id;

    return { id: inv.Id, customerName, invoiceNum, balance, daysLate };
  });

  if (clientFilter) {
    const needle = String(clientFilter).toLowerCase().trim();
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
    : (clientFilter ? String(clientFilter).toUpperCase() : 'FLEET AGING REPORT');

  return `🗄️ *TITAN OS | AR LOOKUP: ${headerTag}*\n\n` +
         `💰 *Total Outstanding:* $${totalOutstanding.toFixed(2)}\n` +
         `──────────────────────────────\n` +
         invoiceLines.join('\n');
}

async function handleARLookup(config, dispatchTarget, dM, callerIdentity = null, queryContext = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  const sendArMsg = (target, text) => invokeFinanceTextSend(activeCfg, dM, target, text);

  await sendArMsg(dispatchTarget, '⏳ Pulling live AR ledger from QuickBooks...');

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

    const report = await getAgingReport(activeCfg, minDaysPastDue, clientFilter);
    return await sendArMsg(dispatchTarget, report);
  } catch (error) {
    console.error('[CRITICAL] Headless Finance AR Exception:', error.message);
    return await sendArMsg(dispatchTarget, `⚠️ AR Ledger offline: ${error.message}`);
  }
}
// === END OF FINANCE.JS CHUNK 4 OF 10 ===
// === START OF FINANCE.JS CHUNK 5 OF 10 ===
// ====================================================================
// 3. DURABLE AIRTABLE QUEUE HYDRATION (RECEIPTS, PAYOUT/BONUS BATCHES,
//    INTEREST-FREE WORKER LOANS & RENT), QBO RETRY STAGING & COMPANY CARD QBO POSTER
// ====================================================================

const recentFinanceReceiptHashes = new Map(); // fingerprintKey -> { expenseRef, vendorName, totalAmountCad, submitterName, createdAtMs }
let inFlightQueueHydrationPromise = null;
let seededLoansInitialized = false;

/**
 * Registers a skipped/failed QuickBooks Supplier Bill voucher into `server.js`'s
 * `pendingQboRetryVouchers` Map (exposed on `CONFIG`) and returns a normalized
 * `retryKey` (`<= 36` chars so `QBO_RETRY_SYNC_<KEY>` fits Meta's 256-byte button ID ceiling).
 * Populates both `server.js`'s `billParams` structure and `finance.js` flat properties.
 */
function stageQboRetryVoucherOnConfig(config, voucherObj = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const rawDoc = String(voucherObj.docNumber || voucherObj.retryKey || `VCH-${Date.now().toString(36).toUpperCase()}`).trim();
  const retryKey = rawDoc.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 36).toUpperCase() || `VCH${Date.now().toString(36).slice(-5).toUpperCase()}`;

  const issueDate = voucherObj.txnDate || voucherObj.issueDate || getTorontoFinanceDateIso();
  const vendorName = sanitizeUtf8MojibakeText(voucherObj.vendorName || voucherObj.workerName || 'Subcontractor');
  const workerName = sanitizeUtf8MojibakeText(voucherObj.workerName || vendorName || 'Subcontractor');
  const subtotal = Number(parseCommaSafeCurrency(voucherObj.subtotal || voucherObj.subtotalCad || 0));
  const reimbursement = Number(parseCommaSafeCurrency(voucherObj.reimbursement || voucherObj.reimbursementCad || 0));
  const hstAmount = Number(parseCommaSafeCurrency(voucherObj.hstAmount || voucherObj.hstAmountCad || 0));
  const loanDeduction = Number(parseCommaSafeCurrency(voucherObj.loanDeduction || voucherObj.loanDeductionCad || 0));
  const amount = Number(parseCommaSafeCurrency(voucherObj.amount || voucherObj.totalAmountCad || 0));
  const description = sanitizeUtf8MojibakeText(voucherObj.description || voucherObj.descriptionText || 'Subcontractor Services');
  const memo = sanitizeUtf8MojibakeText(voucherObj.memo || description || 'Titan OS Approved Payout');
  const siteOrContext = sanitizeUtf8MojibakeText(voucherObj.siteOrContext || voucherObj.siteLabel || 'Field Operations');
  const rateBasis = sanitizeUtf8MojibakeText(voucherObj.rateBasis || voucherObj.rateBasisText || 'Approved Rate');
  const errorReason = String(voucherObj.errorReason || voucherObj.lastError || 'QuickBooks Bill sync skipped').trim();
  const safeVendorSlug = vendorName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 26) || 'Contractor';
  const pdfFileName = voucherObj.pdfFileName || `Invoice_${safeVendorSlug}_${retryKey}.pdf`;

  const billParams = {
    vendorName,
    workerPhone: voucherObj.workerPhone || '',
    amount,
    subtotal,
    reimbursement,
    reimbursementDescription: voucherObj.reimbursementDescription || '',
    reimbursementCategoryHint: voucherObj.reimbursementCategoryHint || 'Tools and Supplies',
    loanDeduction,
    loanDeductionDescription: voucherObj.loanDeductionDescription || '',
    hstNumber: voucherObj.hstNumber || null,
    hstAmount,
    description,
    memo,
    txnDate: issueDate,
    docNumber: rawDoc,
    isFabricationOnlyWorker: Boolean(voucherObj.isFabricationOnlyWorker),
    interacAlreadySent: Boolean(voucherObj.interacAlreadySent),
    interacSentAmountCad: voucherObj.interacSentAmountCad ?? null
  };

  const entry = {
    retryKey,
    docNumber: rawDoc,
    subId: voucherObj.subId || retryKey,
    vendorName,
    workerName,
    workerPhone: voucherObj.workerPhone || '',
    workerLanguage: voucherObj.workerLanguage || 'en',
    workerId: voucherObj.workerId || null,
    subtotal,
    subtotalCad: subtotal,
    reimbursement,
    reimbursementCad: reimbursement,
    reimbursementDescription: voucherObj.reimbursementDescription || '',
    reimbursementCategoryHint: voucherObj.reimbursementCategoryHint || 'Tools and Supplies',
    loanDeduction,
    loanDeductionCad: loanDeduction,
    loanDeductionDescription: voucherObj.loanDeductionDescription || '',
    hstNumber: voucherObj.hstNumber || null,
    hstAmount,
    hstAmountCad: hstAmount,
    amount,
    totalAmountCad: amount,
    description,
    descriptionText: description,
    memo,
    txnDate: issueDate,
    issueDate,
    siteOrContext,
    siteLabel: siteOrContext,
    rateBasis,
    rateBasisText: rateBasis,
    billParams,
    pdfFileName,
    signedPdfUrl: voucherObj.signedPdfUrl || null,
    bundledReceipts: Array.isArray(voucherObj.bundledReceipts)
      ? voucherObj.bundledReceipts
      : (voucherObj.signedReceiptUrl ? [{ expenseRef: retryKey.slice(-4), signedReceiptUrl: voucherObj.signedReceiptUrl }] : []),
    interacAlreadySent: Boolean(voucherObj.interacAlreadySent),
    interacSentAmountCad: voucherObj.interacSentAmountCad ?? null,
    dailyAssignmentRecordId: voucherObj.dailyAssignmentRecordId || voucherObj.assignmentRecordId || null,
    assignmentRecordId: voucherObj.assignmentRecordId || voucherObj.dailyAssignmentRecordId || null,
    assignmentId: voucherObj.dailyAssignmentRecordId || voucherObj.assignmentRecordId || null,
    signedReceiptUrl: voucherObj.signedReceiptUrl || null,
    errorReason,
    lastError: errorReason,
    createdAtMs: Date.now()
  };

  try {
    if (typeof activeCfg?.registerQboRetryVoucher === 'function') {
      activeCfg.registerQboRetryVoucher(retryKey, entry);
    }
    if (typeof activeCfg?.getQboRetryVoucherMap === 'function') {
      const retryMap = activeCfg.getQboRetryVoucherMap();
      if (retryMap && typeof retryMap.set === 'function') {
        retryMap.set(retryKey, entry);
      }
    }
    if (activeCfg?.pendingQboRetryVouchers instanceof Map) {
      activeCfg.pendingQboRetryVouchers.set(retryKey, entry);
    }
    if (activeCfg?.pendingQboSyncRetries instanceof Map) {
      activeCfg.pendingQboSyncRetries.set(retryKey, entry);
    }
  } catch (err) {
    console.warn('[Finance QBO Retry Staging Warning]:', err.message);
  }

  return retryKey;
}

/**
 * Polymorphic Receipt, Loan & Payroll Action Argument Normalizer (`normalizeReceiptActionArgs` — V6.5.8):
 * Protects receipt/loan/bonus handlers against positional shifts across all `server.js` call sites AND
 * routes outgoing replies through signature-aware `invokeFinanceTextSend` / `invokeFinanceButtonsSend`
 * so default-parameter wrappers (`btns = []`) never drop interactive cards.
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

  const sendMsg = (target, text) =>
    invokeFinanceTextSend(activeCfg, rawSendFn, target || dispatchTarget, text);

  const sendBtns = (target, text, buttons) =>
    invokeFinanceButtonsSend(activeCfg, rawButtonsFn, rawSendFn, target || dispatchTarget, text, buttons);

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
  let cleanPhone = normalizeE164Digits(
    workerRecord?.fields?.['WhatsApp Number'] || workerRecord?.fields?.['Phone E164'] || workerRecord?.fields?.['Phone'] || callerPhone || ''
  );
  if (!cleanPhone && submitterName) {
    const mapped = WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE[normalizeAliasLookupKey(submitterName)];
    if (mapped) cleanPhone = mapped;
  }
  if (cleanPhone) keys.add(`phone:${cleanPhone}`);

  const rawFullName = String(workerRecord?.fields?.['Full Name'] || '').trim().toLowerCase();
  const displayFullName = resolveWorkerDisplayName(workerRecord, submitterName).trim().toLowerCase();
  const subLower = String(submitterName || '').trim().toLowerCase();

  for (const candidate of [rawFullName, displayFullName, subLower]) {
    if (candidate && !['field tech', 'operative', 'field operative', 'field crew'].includes(candidate)) {
      keys.add(`name:${candidate}`);
    }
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

// ====================================================================
// 3A. DURABLE INTEREST-FREE WORKER LOAN LEDGER & 5% / 10% / SKIP TIER MATH
// ====================================================================

function getWorkerCanonicalLoanKeys(workerRecord = null, workerName = '', workerPhone = '') {
  const keys = [];
  let cleanPhone = normalizeE164Digits(
    workerPhone ||
    workerRecord?.fields?.['WhatsApp Number'] ||
    workerRecord?.fields?.['Phone E164'] ||
    workerRecord?.fields?.['Phone'] ||
    ''
  );
  if (!cleanPhone && workerName) {
    const aliasPhone = WORKER_PHONETIC_AND_QBO_ALIAS_TO_PHONE[normalizeAliasLookupKey(workerName)];
    if (aliasPhone) cleanPhone = aliasPhone;
  }
  if (cleanPhone && cleanPhone.length >= 10) {
    keys.push(`phone:${cleanPhone}`);
  }
  if (workerRecord?.id) {
    keys.push(`id:${workerRecord.id}`);
  }
  const cleanName = normalizeAliasLookupKey(resolveWorkerDisplayName(workerRecord, workerName));
  if (cleanName && !['field operative', 'field crew', 'field tech', 'contractor'].includes(cleanName)) {
    keys.push(`name:${cleanName}`);
  }
  return keys;
}

function registerWorkerLoanInRam(loanObj = {}) {
  if (!loanObj) return null;
  const cleanPhone = normalizeE164Digits(loanObj.phoneDigits || loanObj.workerPhone || '');
  const normalized = {
    assignmentRecordId: loanObj.assignmentRecordId || null,
    workerId: loanObj.workerId || null,
    workerName: sanitizeUtf8MojibakeText(loanObj.workerName || loanObj.displayWorkerName || 'Contractor'),
    vendorName: sanitizeUtf8MojibakeText(loanObj.vendorName || loanObj.qboVendorName || loanObj.workerName || 'Contractor'),
    phoneDigits: cleanPhone,
    initialCad: Number(Math.max(0, parseCommaSafeCurrency(loanObj.initialCad)).toFixed(2)),
    remainingCad: Number(Math.max(0, parseCommaSafeCurrency(loanObj.remainingCad)).toFixed(2)),
    note: sanitizeUtf8MojibakeText(loanObj.note || 'Interest-free personal advance'),
    isSeededDefault: Boolean(loanObj.isSeededDefault),
    updatedDateIso: loanObj.updatedDateIso || getTorontoFinanceDateIso(),
    updatedAtMs: Number(loanObj.updatedAtMs) || Date.now()
  };

  const keys = getWorkerCanonicalLoanKeys(
    normalized.workerId ? { id: normalized.workerId, fields: { 'WhatsApp Number': cleanPhone, 'Full Name': normalized.workerName } } : null,
    normalized.workerName,
    cleanPhone
  );
  for (const k of keys) {
    activeWorkerLoansByKey.set(k, normalized);
  }
  return normalized;
}

function ensureSeededWorkerLoansLoaded(liveWorkers = []) {
  if (seededLoansInitialized) return;
  seededLoansInitialized = true;

  for (const seed of SEEDED_DEFAULT_WORKER_LOANS) {
    const cleanPhone = normalizeE164Digits(seed.phoneDigits);
    if (cleanPhone && activeWorkerLoansByKey.has(`phone:${cleanPhone}`)) {
      continue;
    }
    const matchedW = resolveFreshWorkerRecord(
      liveWorkers,
      null,
      null,
      seed.displayWorkerName || seed.airtableFullName,
      seed.qboVendorName,
      cleanPhone
    );
    registerWorkerLoanInRam({
      workerId: matchedW?.id || null,
      workerName: resolveWorkerDisplayName(matchedW, seed.displayWorkerName),
      vendorName: resolveWorkerQboVendorName(matchedW, seed.qboVendorName),
      phoneDigits: cleanPhone,
      initialCad: seed.initialCad,
      remainingCad: seed.remainingCad,
      note: seed.note,
      isSeededDefault: true,
      updatedAtMs: 1
    });
  }
}

function getActiveLoanForWorker(config, workerRecord = null, workerName = '', workerPhone = '') {
  captureFinanceConfig(config);
  ensureSeededWorkerLoansLoaded(config?.memoryCache?.workers || []);

  const keys = getWorkerCanonicalLoanKeys(workerRecord, workerName, workerPhone);
  for (const k of keys) {
    const hit = activeWorkerLoansByKey.get(k);
    if (hit && Number(hit.remainingCad) > 0.009) {
      return hit;
    }
  }
  return null;
}

function listAllActiveWorkerLoans(config) {
  captureFinanceConfig(config);
  ensureSeededWorkerLoansLoaded(config?.memoryCache?.workers || []);

  const unique = new Map();
  for (const entry of activeWorkerLoansByKey.values()) {
    if (!entry || !(Number(entry.remainingCad) > 0.009)) continue;
    const dedupKey = entry.phoneDigits || entry.workerId || entry.workerName.toLowerCase();
    if (!unique.has(dedupKey)) {
      unique.set(dedupKey, entry);
    }
  }
  return Array.from(unique.values()).sort((a, b) => b.remainingCad - a.remainingCad);
}

/**
 * Computes the Friendly 0%-Interest Repayment Tiers (`5%`, `10%`, `15%`, and `Skip`) on a worker's
 * remaining loan principal against a specific gross payout (`computeLoanRepaymentTiersForPayout`):
 * - Caps any auto-button percentage deduction at `LOAN_MAX_SAFE_PAYOUT_DEDUCTION_RATIO` (45% of gross payout)
 *   so a worker submitting a small partial hours check never has their take-home pay wiped out.
 * - Formats compact `<= 20`-char Meta WhatsApp button labels (`5% Loan (-$135)` | `10% Loan (-$270)` | `Skip Loan`).
 */
function computeLoanRepaymentTiersForPayout(loanEntry, grossPayoutCad = 0) {
  const remaining = Number(Math.max(0, parseCommaSafeCurrency(loanEntry?.remainingCad || 0)).toFixed(2));
  const gross = Number(Math.max(0, parseCommaSafeCurrency(grossPayoutCad)).toFixed(2));
  if (remaining <= 0.009 || gross <= 0.009) {
    return null;
  }

  const maxSafeDeduct = Number((gross * LOAN_MAX_SAFE_PAYOUT_DEDUCTION_RATIO).toFixed(2));
  const buildTier = (pct) => {
    const pctInt = Math.round(pct * 100);
    const rawDed = Number((remaining * pct).toFixed(2));
    const cappedBySafety = rawDed > maxSafeDeduct;
    const appliedDed = Number(Math.min(remaining, cappedBySafety ? maxSafeDeduct : rawDed).toFixed(2));
    const netPayout = Number(Math.max(0, gross - appliedDed).toFixed(2));
    const nextRemaining = Number(Math.max(0, remaining - appliedDed).toFixed(2));
    const amtCompact = Number.isInteger(appliedDed) ? `${appliedDed}` : appliedDed.toFixed(2);
    let btnTitle = `${pctInt}% Loan (-$${amtCompact})`;
    if (btnTitle.length > 20) {
      btnTitle = `${pctInt}% (-$${amtCompact})`;
    }
    if (btnTitle.length > 20) {
      btnTitle = `${pctInt}% Loan Deduct`.slice(0, 20);
    }

    return {
      pct,
      pctInt,
      rawDeductCad: rawDed,
      deductCad: appliedDed,
      cappedBySafety,
      netPayoutCad: netPayout,
      remainingAfterCad: nextRemaining,
      buttonTitle: btnTitle,
      rateLabel: cappedBySafety
        ? `${pctInt}% Advance Repayment (capped at 45% of payout)`
        : `${pctInt}% Interest-Free Advance Repayment`
    };
  };

  return {
    priorBalanceCad: remaining,
    initialLoanCad: Number(loanEntry?.initialCad || remaining),
    grossPayoutCad: gross,
    maxSafeDeductCad: maxSafeDeduct,
    tier5: buildTier(0.05),
    tier10: buildTier(0.10),
    tier15: buildTier(0.15)
  };
}

/**
 * Durably persists a worker's updated interest-free loan balance to Airtable `Daily Assignments`
 * (`[WORKER_LOAN_LEDGER]`). Marks `Status: 'In Progress'` while `remainingCad > 0` and
 * `Status: 'Complete'` once paid down to `$0.00` so settled loans clear the open iNOC queue
 * while preventing seeded balances from re-activating after container restarts.
 */
async function persistWorkerLoanStateToAirtable(config, loanEntry, airtableWriteWithAutoDrop = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    if (!loanEntry) return null;

    const todayIso = getTorontoFinanceDateIso();
    const updated = registerWorkerLoanInRam({
      ...loanEntry,
      isSeededDefault: false,
      updatedDateIso: todayIso,
      updatedAtMs: Date.now()
    });
    if (typeof writer !== 'function') return updated;

    const serializableLoan = {
      workerId: updated.workerId || null,
      workerName: updated.workerName,
      vendorName: updated.vendorName,
      phoneDigits: updated.phoneDigits || '',
      initialCad: updated.initialCad,
      remainingCad: updated.remainingCad,
      note: updated.note || '',
      updatedDateIso: todayIso,
      updatedAtMs: updated.updatedAtMs
    };

    const statusValue = updated.remainingCad > 0.009 ? 'In Progress' : 'Complete';
    const noteText =
      `[WORKER_LOAN_LEDGER] Worker: ${updated.workerName} | Initial: $${updated.initialCad.toFixed(2)} | ` +
      `Remaining: $${updated.remainingCad.toFixed(2)} CAD | 0% Interest | Updated: ${todayIso}` +
      (updated.note ? ` | Note: ${String(updated.note).slice(0, 140)}` : '') +
      `\nLOAN_JSON:${JSON.stringify(serializableLoan)}`;

    if (updated.assignmentRecordId) {
      await writer('Daily Assignments', {
        'Status': statusValue,
        'Notes': noteText
      }, updated.assignmentRecordId).catch(() => null);
      return updated;
    }

    const daPayload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Status': statusValue,
      'Priority': 'Normal',
      'Notes': noteText
    };
    if (updated.workerId) {
      daPayload['Worker'] = [updated.workerId];
    }

    const created = await writer('Daily Assignments', daPayload).catch(() => null);
    const recId = created?.record?.id || created?.id || null;
    if (recId) {
      updated.assignmentRecordId = recId;
      registerWorkerLoanInRam(updated);
    }
    return updated;
  } catch (err) {
    console.warn('[Worker Loan Airtable Persist Warning]:', err.message);
    return loanEntry;
  }
}

async function hydrateActiveWorkerLoansFromAirtable(config, preloadedAssignments = null, preloadedWorkers = null) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const liveWorkers = Array.isArray(preloadedWorkers) && preloadedWorkers.length > 0
      ? preloadedWorkers
      : await fetchLiveWorkersPool(activeCfg, activeCfg?.memoryCache?.workers || []);

    ensureSeededWorkerLoansLoaded(liveWorkers);
    if (!activeCfg) return listAllActiveWorkerLoans(activeCfg).length;

    const candidateRecords = new Map();
    if (Array.isArray(preloadedAssignments)) {
      for (const r of preloadedAssignments) {
        if (r?.id) candidateRecords.set(r.id, r);
      }
    }

    // Query `[WORKER_LOAN_` directly (including `Complete` paid-off rows so a $0.00 paid-off seeded loan stays $0.00)
    const apiKey = String(activeCfg?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || '').trim();
    const baseId = String(activeCfg?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || '').trim();
    if (apiKey && baseId) {
      const endpoint = String(activeCfg?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
      const formula = encodeURIComponent(`FIND("[WORKER_LOAN_", {Notes})>0`);
      const url = `${endpoint}/${baseId}/Daily%20Assignments?maxRecords=60&filterByFormula=${formula}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetch(url, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` },
          signal: ctrl.signal
        });
        if (res && res.ok) {
          const data = await res.json().catch(() => ({}));
          for (const rec of (Array.isArray(data?.records) ? data.records : [])) {
            if (rec?.id) candidateRecords.set(rec.id, rec);
          }
        }
      } catch (fetchErr) {
        console.warn('[Worker Loan Direct Fetch Warning]:', fetchErr.message);
      } finally {
        clearTimeout(timer);
      }
    }

    const sortedRecords = Array.from(candidateRecords.values()).sort((a, b) => {
      const tA = a?.createdTime ? new Date(a.createdTime).getTime() : 0;
      const tB = b?.createdTime ? new Date(b.createdTime).getTime() : 0;
      return tA - tB;
    });

    let hydratedLoans = 0;
    for (const rec of sortedRecords) {
      if (!rec?.id || !rec?.fields) continue;
      const f = rec.fields;
      const notes = sanitizeUtf8MojibakeText(String(f['Notes'] || ''));
      const statusLower = String(f['Status'] || '').trim().toLowerCase();

      // 1. Hydrate Pending Loan Issuance Requests (`[WORKER_LOAN_REQUEST_STAGED #LNREQ...]`)
      if (notes.includes('[WORKER_LOAN_REQUEST_STAGED #') && notes.includes('LOAN_REQ_JSON:')) {
        if (statusLower === 'complete' || statusLower === 'closed' || statusLower === 'cancelled') continue;
        const idx = notes.indexOf('LOAN_REQ_JSON:');
        const rawJson = notes.slice(idx + 'LOAN_REQ_JSON:'.length).trim();
        try {
          const parsedReq = JSON.parse(rawJson);
          if (parsedReq?.loanReqId && (Date.now() - (parsedReq.createdAtMs || 0) <= LOAN_STAGE_HOLD_TTL_MS)) {
            parsedReq.dailyAssignmentRecordId = rec.id;
            pendingLoanIssuanceRequests.set(parsedReq.loanReqId, parsedReq);
          }
        } catch (e) {}
        continue;
      }

      // 2. Hydrate Active or Paid-Off Loan Ledger Rows (`[WORKER_LOAN_LEDGER]`)
      if (!notes.includes('[WORKER_LOAN_LEDGER]')) continue;
      let parsedLoan = null;
      if (notes.includes('LOAN_JSON:')) {
        const idx = notes.indexOf('LOAN_JSON:');
        const rawJson = notes.slice(idx + 'LOAN_JSON:'.length).trim();
        try { parsedLoan = JSON.parse(rawJson); } catch (e) {}
      }

      const linkedWorkerIds = Array.isArray(f['Worker']) ? f['Worker'] : [];
      const wId = parsedLoan?.workerId || linkedWorkerIds[0] || null;
      const nameFromNote = notes.match(/Worker:\s*([^|\n]+)/i)?.[1]?.trim() || '';
      const initFromNote = notes.match(/Initial:\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i)?.[1] || '';
      const remFromNote = notes.match(/Remaining:\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i)?.[1] || '';

      const matchedWorker = resolveFreshWorkerRecord(
        liveWorkers,
        null,
        wId,
        parsedLoan?.workerName || nameFromNote,
        parsedLoan?.vendorName || nameFromNote,
        parsedLoan?.phoneDigits || ''
      );

      const remainingCad = parsedLoan?.remainingCad !== undefined
        ? parseCommaSafeCurrency(parsedLoan.remainingCad)
        : parseCommaSafeCurrency(remFromNote);
      const initialCad = parsedLoan?.initialCad !== undefined
        ? parseCommaSafeCurrency(parsedLoan.initialCad)
        : (parseCommaSafeCurrency(initFromNote) || remainingCad);

      registerWorkerLoanInRam({
        assignmentRecordId: rec.id,
        workerId: matchedWorker?.id || wId,
        workerName: resolveWorkerDisplayName(matchedWorker, parsedLoan?.workerName || nameFromNote),
        vendorName: resolveWorkerQboVendorName(matchedWorker, parsedLoan?.vendorName || nameFromNote),
        phoneDigits: parsedLoan?.phoneDigits || matchedWorker?.fields?.['WhatsApp Number'] || '',
        initialCad,
        remainingCad: statusLower === 'cancelled' ? 0 : remainingCad,
        note: parsedLoan?.note || '',
        isSeededDefault: false,
        updatedDateIso: parsedLoan?.updatedDateIso || f['Date'] || getTorontoFinanceDateIso(),
        updatedAtMs: parsedLoan?.updatedAtMs || (rec.createdTime ? new Date(rec.createdTime).getTime() : Date.now())
      });
      hydratedLoans++;
    }

    if (hydratedLoans > 0) {
      console.log(`[Worker Loan Hydrator] Synced ${hydratedLoans} durable worker loan ledger row(s) from Airtable.`);
    }
    return listAllActiveWorkerLoans(activeCfg).length;
  } catch (err) {
    console.warn('[Worker Loan Hydrator Warning]:', err.message);
    return listAllActiveWorkerLoans(config).length;
  }
}

// ====================================================================
// 3B. PAGINATED AIRTABLE RECEIPT & PAYOUT BATCH HYDRATION + SINGLE-REF RESCUE
// ====================================================================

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
 * Queries `Daily Assignments` directly by `#REF` (`ZCXB`, `FJT7`, `PZHY`) or `rec...` Record ID
 * if RAM misses after a container redeploy, distinguishing already-closed/skipped receipts from open rows.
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
        /\[(?:REIMBURSED_IMMEDIATELY|RECEIPT REIMBURSED ON BILL|RECEIPT REIMBURSED ON VOUCHER|COMPANY CARD|ARCHIVED RETURN SLIP|ARCHIVED \$0\.00|RECEIPT SKIPPED BY PAYROLL|VOIDED BY PAYROLL)/i.test(nt)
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

    // Strictly skip already-settled, company-card, immediate-reimbursed, skipped/voided, or archived $0.00-slip rows
    if (/\[(?:COMPANY CARD RECEIPT|COMPANY CARD ROUTED|RECEIPT REIMBURSED ON BILL|RECEIPT REIMBURSED ON VOUCHER|REIMBURSED_IMMEDIATELY|ARCHIVED RETURN SLIP|ARCHIVED \$0\.00|RECEIPT SKIPPED BY PAYROLL|VOIDED BY PAYROLL)/i.test(notes)) {
      return null;
    }

    const isReceiptRecord =
      catStr === 'expense receipt' ||
      /\[(?:RECEIPT\s+(?:PENDING PAYROLL|APPROVED FOR WORKER PAYOUT|STAGED|TRIAGE)|EXPENSE RECEIPT|UNTAPPED RECEIPT)/i.test(notes);
    if (!isReceiptRecord) return null;

    // Match Pattern A (Finance format):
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
      rawOriginalAmount = parseCommaSafeCurrency(headerMatchA[4]);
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
        rawOriginalAmount = parseCommaSafeCurrency(amtHit[1]);
        currencyCode = String(amtHit[2] || (/\bUSD\b/i.test(notes) ? 'USD' : 'CAD')).toUpperCase() === 'USD' ? 'USD' : 'CAD';
      }

      const capHit =
        notes.match(/(?:Caption|Items|Summary):\s*"?([^"\n|]+)"?/i) ||
        notes.match(/—\s*([^\n|]+)/);
      if (capHit) itemsSummary = String(capHit[1]).trim();
    }

    const isZeroAmountHydrated = rawOriginalAmount <= 0;
    const isSubLaborInvoice = /^(?:bounce\s+padel(?:\s+courts?)?(?:\s+ltd\.?)?|bpc|subcontractor\s+labor\s+invoice)$/i.test(vendorName);

    const fxRate = currencyCode === 'USD' ? resolveUsdToCadRate(config) : 1;
    const cadExplicitMatch = notes.match(/CAD Equiv:\s*\$([0-9,]+(?:\.[0-9]{1,2})?)/i);
    const totalAmountCad = isZeroAmountHydrated
      ? 0
      : (cadExplicitMatch
          ? parseCommaSafeCurrency(cadExplicitMatch[1])
          : Number((rawOriginalAmount * fxRate).toFixed(2)));

    const taxMatch = notes.match(/Inc\.\s*\$([0-9,]+(?:\.[0-9]{1,2})?)\s*tax/i);
    const extractedTax = (!isZeroAmountHydrated && taxMatch)
      ? parseCommaSafeCurrency(taxMatch[1])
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
    const resolvedDisplayName = resolveWorkerDisplayName(matchedWorker, submitterName);
    const workerKeys = getWorkerReceiptLookupKeys(matchedWorker, resolvedDisplayName, workerPhone);
    if (linkedWorkerId && !workerKeys.includes(`id:${linkedWorkerId}`)) {
      workerKeys.push(`id:${linkedWorkerId}`);
    }

    const linkedSiteIds = Array.isArray(f['Sites']) ? f['Sites'] : (Array.isArray(f['Site']) ? f['Site'] : []);
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f['Date'] || ''))
      ? String(f['Date'])
      : getTorontoFinanceDateIso();

    let inferredCategory = 'Hardware & Supplies';
    if (isSubLaborInvoice) {
      inferredCategory = 'Subcontractor';
    } else if (/\b(?:rotary\s*hammer|hammer\s*drill|sds|grinder|laser\s*level|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(itemsSummary) && totalAmountCad >= 150) {
      inferredCategory = 'Tools & Equipment';
    } else if (/\b(?:hotel|comfort\s*inn|holiday\s*inn|booking\.com|wynn'?s|garden\s*inn|uber|flight|esso|petro|shell|fuel|gas)\b/i.test(`${vendorName} ${itemsSummary}`)) {
      inferredCategory = 'Travel & Lodging';
    } else if (/\b(?:costco|walmart|home\s*depot|canadian\s*tire|rona|wurth|ihl)\b/i.test(vendorName)) {
      inferredCategory = 'Hardware & Supplies';
    }

    const createdMs = record.createdTime ? new Date(record.createdTime).getTime() : Date.now();
    const status = tagState.includes('APPROVED') ? 'REIMBURSE' : 'PENDING_PAYROLL';

    return {
      receiptId: `DA_${expenseRef}_${record.id.slice(-4).toUpperCase()}`,
      expenseRef,
      submitterName: resolvedDisplayName,
      workerName: resolvedDisplayName,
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
      totalAmount: totalAmountCad,
      extractedTax: currencyCode === 'CAD' ? extractedTax : 0,
      currencyCode,
      categoryName: inferredCategory,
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
      siteId: batch.siteId || null,
      siteName: batch.siteName,
      venueGroupName: batch.venueGroupName || '',
      createdAt: batch.createdAt || Date.now(),
      items: batch.items.map(it => ({
        workerId: it.workerId || null,
        workerName: it.workerName || '',
        vendorName: it.vendorName || '',
        workerPhone: it.workerPhone || '',
        workerLanguage: it.workerLanguage || 'English',
        isFabricationOnlyWorker: Boolean(it.isFabricationOnlyWorker),
        isBonusVoucher: Boolean(it.isBonusVoucher),
        payTier: it.payTier || '',
        pinDays: it.pinDays || 0,
        isLeadCloser: Boolean(it.isLeadCloser),
        hours: it.hours || null,
        hourlyRate: it.hourlyRate || null,
        courtUnits: it.courtUnits || null,
        turfUnits: it.turfUnits || null,
        rateBasis: it.rateBasis || '',
        subtotal: it.subtotal || 0,
        reimbursement: it.reimbursement || 0,
        reimbursementDescription: it.reimbursementDescription || '',
        bundledReceiptRefs: Array.isArray(it.bundledReceipts)
          ? it.bundledReceipts.map(r => r.expenseRef).filter(Boolean)
          : [],
        hstNumber: it.hstNumber || null,
        hstAmount: it.hstAmount || 0,
        grossApprovedAmount: it.grossApprovedAmount || it.amount || 0,
        loanDeduction: it.loanDeduction || 0,
        loanDeductionPct: it.loanDeductionPct || 0,
        loanDeductionLabel: it.loanDeductionLabel || '',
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
    const noteBody =
      `[PAYOUT_BATCH_STAGED #${batch.batchId}] ${primaryItem.workerName || 'Contractor'} — ` +
      `$${Number(primaryItem.amount || 0).toFixed(2)} CAD (${batch.siteName})\nBATCH_JSON:${JSON.stringify(serializableBatch)}`;

    if (batch.dailyAssignmentRecordId) {
      const patchObj = { 'Notes': noteBody };
      if (batch.siteId) patchObj['Sites'] = [batch.siteId];
      await writer('Daily Assignments', patchObj, batch.dailyAssignmentRecordId).catch(() => null);
      return batch.dailyAssignmentRecordId;
    }

    const daPayload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Payroll',
      'Status': 'Open',
      'Priority': 'High',
      'Notes': noteBody
    };
    if (primaryItem.workerId) {
      daPayload['Worker'] = [primaryItem.workerId];
    }
    if (batch.siteId) {
      daPayload['Sites'] = [batch.siteId];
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
      if (!activeCfg) return { receipts: 0, payouts: 0, loans: 0, rentClaims: 0 };
      bootHydrationTriggered = true;

      const openAssignments = await fetchOpenFinanceAssignmentsFromAirtable(activeCfg);
      const receipts = await hydratePendingReceiptsFromAirtable(activeCfg, openAssignments, { useWarmWorkerCache: true });
      const payouts = await hydratePendingPayoutBatchesFromAirtable(activeCfg, openAssignments);
      const loans = await hydrateActiveWorkerLoansFromAirtable(activeCfg, openAssignments);
      const rentClaims = typeof hydratePendingRentClaimsFromAirtable === 'function'
        ? await hydratePendingRentClaimsFromAirtable(activeCfg, openAssignments)
        : 0;

      return { receipts, payouts, loans, rentClaims };
    } catch (err) {
      console.warn('[hydrateAllDurableFinanceQueues Warning]:', err.message);
      return { receipts: 0, payouts: 0, loans: 0, rentClaims: 0 };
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
    if (!(Number(rec.totalAmount) > 0)) continue;
    if (isEntrySubcontractorLaborInvoice(rec, false)) continue;

    const recKeys = rec.workerKeys || [];
    if (recKeys.some(k => targetKeys.has(k))) {
      matches.push(rec);
    }
  }
  return matches;
}

// ====================================================================
// 3C. COMPANY CARD (`*9840`) & PRE-FUNDED FLOAT -> QBO EXPENSE POSTER
// ====================================================================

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
      `${receiptEntry.categoryName || ''} ${receiptEntry.vendorName || ''}`,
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
// === END OF FINANCE.JS CHUNK 5 OF 10 ===
// === START OF FINANCE.JS CHUNK 6 OF 10 ===
// ====================================================================
// 3D. SMART 3-BUTTON PAYROLL-PILL RECEIPT & CONTRACTOR-INVOICE INTAKE
//     (`handleReceiptUpload`, COSTCO HYGIENE, $0.00 FADE RESCUE & SKIP)
// ====================================================================

const FADED_ZERO_RECEIPT_RESCUE_TTL_MS = 45 * 60 * 1000; // 45-min window for worker to reply with exact dollar total on faded slip
const recentFadedZeroReceiptsByPhone = new Map(); // cleanPhoneDigits -> { vendorName, slipUrl, cardLast4, paymentHint, txnDate, dailyAssignmentRecordId, workerRecord, workerId, submitterName, siteId, createdAtMs }

function pruneExpiredFadedZeroReceipts() {
  const now = Date.now();
  for (const [phoneKey, item] of recentFadedZeroReceiptsByPhone.entries()) {
    if (!item || (now - (item.createdAtMs || 0) > FADED_ZERO_RECEIPT_RESCUE_TTL_MS)) {
      recentFadedZeroReceiptsByPhone.delete(phoneKey);
    }
  }
}

/**
 * Determines whether a staged receipt should surface `Company Card → QBO` as Button 1
 * instead of `Reimburse (Friday)` (while keeping Meta's 3-button ceiling intact with `Skip`):
 * - Verified Bounce Padel Company Visa (`*9840`) or thermal-fade hint (`*0640`, `*9640`, `*0840`)
 * - Store commercial / house account tender (`Pro Xtra`, `Commercial Account`, `House Account`)
 * - Worker currently holds an open pre-funded Travel Float (`activeFloat.remainingCad > 0`)
 * - Uploaded directly by a non-billable Executive (`Bob` or `Rob`, e.g., `#PZHY` Costco / `#C38A` Amazon)
 */
function shouldPrioritizeCompanyCardButtonOnReceipt(config, receiptEntry = {}, activeFloat = null) {
  const activeCfg = captureFinanceConfig(config) || config;
  if (!receiptEntry || isEntrySubcontractorLaborInvoice(receiptEntry, false)) {
    return false;
  }

  const verifiedCards = getVerifiedCompanyCardsList(activeCfg);
  const card4 = String(receiptEntry.cardLast4 || '').replace(/\D/g, '').slice(-4);
  const fuzzyTarget = card4 ? (activeCfg?.companyCards?.thermalFuzzyHints?.[card4] || null) : null;
  const paymentHint = String(receiptEntry.paymentHint || '');

  if (card4 && (verifiedCards.includes(card4) || Boolean(fuzzyTarget))) {
    return true;
  }
  if (/commercial|pro\s*xtra|house|account|company/i.test(paymentHint)) {
    return true;
  }
  if (activeFloat && Number(activeFloat.remainingCad) > 0) {
    return true;
  }
  if (receiptEntry.workerRecord && isExecutiveNonBillableWorker(receiptEntry.workerRecord)) {
    return true;
  }
  return false;
}

/**
 * Smart Context-Switched 3-Button Layout Builder (`buildReceiptTriageButtonsForEntry` — V6.5.8):
 * Respects WhatsApp's 3-button interactive cap while giving the `Payroll` pill holder the exact
 * high-frequency actions needed for each upload class:
 * 1. Subcontractor Labor Invoice (`#ZCXB`):
 *    `⚡ Approve Bill Now` (`REIMB_NOW_<REF>_LABOR`) | `✅ Already Paid` (`REIMB_NOW_<REF>_PAID`) | `⏭️ Skip / Void` (`RCPT_SKIP_<REF>`)
 * 2. Company Card `*9840` / House Account / Travel Float / Executive Receipt (`#PZHY`, `#C38A`):
 *    `Company Card → QBO` (`RCPT_CORP_<REF>`) | `⚡ Reimburse Now` (`REIMB_NOW_<REF>`) | `⏭️ Skip / Void` (`RCPT_SKIP_<REF>`)
 * 3. Standard Crew Out-of-Pocket Receipt:
 *    `⚡ Reimburse Now` (`REIMB_NOW_<REF>`) | `Reimburse (Friday)` (`RCPT_REIMB_<REF>`) | `⏭️ Skip / Void` (`RCPT_SKIP_<REF>`)
 */
function buildReceiptTriageButtonsForEntry(config, receiptEntry = {}, opts = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const ref = String(receiptEntry?.expenseRef || opts.expenseRef || '').replace(/^#/, '').trim().toUpperCase();
  if (!ref) return [];

  const grossVal = Number(parseCommaSafeCurrency(receiptEntry?.totalAmount ?? receiptEntry?.grossTotal ?? 0));

  // $0.00 hydrated thermal-fade slips: surface 1-tap Archive/Skip + Company Card Archive
  if (grossVal <= 0) {
    return [
      { id: `RCPT_SKIP_${ref}`, title: '⏭️ Skip / Archive' },
      { id: `RCPT_CORP_${ref}`, title: 'Company Card → QBO' }
    ];
  }

  if (isEntrySubcontractorLaborInvoice(receiptEntry, Boolean(opts.forceLaborInvoice))) {
    return [
      { id: `REIMB_NOW_${ref}_LABOR`, title: '⚡ Approve Bill Now' },
      { id: `REIMB_NOW_${ref}_PAID`, title: '✅ Already Paid' },
      { id: `RCPT_SKIP_${ref}`, title: '⏭️ Skip / Void' }
    ];
  }

  const activeFloat = opts.activeFloat !== undefined
    ? opts.activeFloat
    : (typeof activeCfg?.getActiveTravelFloatForWorker === 'function'
        ? activeCfg.getActiveTravelFloatForWorker(receiptEntry.workerRecord || null, receiptEntry.workerPhone || '')
        : null);

  if (shouldPrioritizeCompanyCardButtonOnReceipt(activeCfg, receiptEntry, activeFloat)) {
    return [
      { id: `RCPT_CORP_${ref}`, title: 'Company Card → QBO' },
      { id: `REIMB_NOW_${ref}`, title: '⚡ Reimburse Now' },
      { id: `RCPT_SKIP_${ref}`, title: '⏭️ Skip / Void' }
    ];
  }

  return [
    { id: `REIMB_NOW_${ref}`, title: '⚡ Reimburse Now' },
    { id: `RCPT_REIMB_${ref}`, title: 'Reimburse (Friday)' },
    { id: `RCPT_SKIP_${ref}`, title: '⏭️ Skip / Void' }
  ];
}

/**
 * Shared `Payroll`-Pill Receipt & Uploaded Contractor Invoice Triage Card Builder
 * (`buildReceiptTriageCardPayload` — V6.5.8):
 * Used by both live `handleReceiptUpload` and `/pending` orphan sweeps so cards stay clean
 * (no noisy itemized `Items:` dump), display `*9840` / Travel Float / Open Loan badges, and
 * attach the context-switched 3-button layout.
 */
function buildReceiptTriageCardPayload(config, receiptEntry = {}, opts = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const expenseRef = String(receiptEntry.expenseRef || '').replace(/^#/, '').trim().toUpperCase() || 'RCPT';
  const submitterName = resolveWorkerDisplayName(receiptEntry.workerRecord || null, receiptEntry.submitterName || receiptEntry.workerName || 'Field Crew');
  const vendorName = sanitizeUtf8MojibakeText(receiptEntry.vendorName || receiptEntry.merchant || 'Merchant');
  const categoryName = sanitizeUtf8MojibakeText(receiptEntry.categoryName || 'Tools and Supplies');
  const txnDate = receiptEntry.txnDate || getTorontoFinanceDateIso();
  const totalAmountCad = Number(parseCommaSafeCurrency(receiptEntry.totalAmount ?? receiptEntry.grossTotal ?? 0));
  const extractedTaxCad = Number(parseCommaSafeCurrency(receiptEntry.extractedTax || 0));
  const rawOriginal = Number(parseCommaSafeCurrency(receiptEntry.originalAmount ?? totalAmountCad));
  const currencyCode = String(receiptEntry.currencyCode || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';
  const fxRate = resolveUsdToCadRate(activeCfg);
  const cardLast4 = String(receiptEntry.cardLast4 || '').replace(/\D/g, '').slice(-4);
  const paymentHint = sanitizeUtf8MojibakeText(receiptEntry.paymentHint || '');
  const isSubLabor = isEntrySubcontractorLaborInvoice(receiptEntry, Boolean(opts.forceLaborInvoice));

  const verifiedCards = getVerifiedCompanyCardsList(activeCfg);
  const fuzzyTarget = cardLast4 ? (activeCfg?.companyCards?.thermalFuzzyHints?.[cardLast4] || null) : null;
  const activeFloat = opts.activeFloat !== undefined
    ? opts.activeFloat
    : (typeof activeCfg?.getActiveTravelFloatForWorker === 'function'
        ? activeCfg.getActiveTravelFloatForWorker(receiptEntry.workerRecord || null, receiptEntry.workerPhone || '')
        : null);
  const activeLoan = getActiveLoanForWorker(
    activeCfg,
    receiptEntry.workerRecord || null,
    submitterName,
    receiptEntry.workerPhone || ''
  );

  let tenderBadge = '';
  if (isSubLabor) {
    tenderBadge =
      `\n👷 *CONTRACTOR LABOR INVOICE:* Tapping *⚡ Approve Bill Now* posts this directly to QBO *Subcontractors* ` +
      `(attaching ${submitterName}'s uploaded invoice + 1-page PDF tax voucher).`;
  } else if (cardLast4 && verifiedCards.includes(cardLast4)) {
    tenderBadge = `\n💳 *VERIFIED BPC COMPANY CARD (*${cardLast4})* — _Tap Company Card → QBO_`;
  } else if (cardLast4 && fuzzyTarget) {
    tenderBadge = `\n🔍 *Thermal OCR Hint:* Read *${cardLast4} _(possible faded BPC Visa *${fuzzyTarget} — verify before tapping)_`;
  } else if (/commercial|pro\s*xtra|house|account|company/i.test(paymentHint)) {
    tenderBadge = `\n⚠️ *Tender Flag:* Looks like Company / Store Account (${paymentHint})`;
  } else if (cardLast4) {
    tenderBadge = `\n💳 *Personal / Unregistered Card (*${cardLast4})*`;
  } else if (paymentHint && !/^unknown$/i.test(paymentHint)) {
    tenderBadge = `\n💳 *Tender Seen:* ${paymentHint}`;
  }

  const floatLine = activeFloat && Number(activeFloat.remainingCad) > 0
    ? `\n💰 *Active Travel Float:* *$${Number(activeFloat.remainingCad).toFixed(2)} CAD* remaining _(of $${Number(activeFloat.initialCad).toFixed(2)})_`
    : '';
  const loanLine = activeLoan && Number(activeLoan.remainingCad) > 0
    ? `\n🏦 *Open 0% Advance Balance:* $${Number(activeLoan.remainingCad).toFixed(2)} CAD`
    : '';
  const usdCardLine = currencyCode === 'USD' && rawOriginal > 0
    ? `\n🇺🇸 *USD Receipt:* $${rawOriginal.toFixed(2)} USD → *$${totalAmountCad.toFixed(2)} CAD* (@ ${fxRate})`
    : '';
  const siteHintLine = receiptEntry.referencedCourtName
    ? `\n🏟️ *Court Mentioned:* ${sanitizeUtf8MojibakeText(receiptEntry.referencedCourtName)}`
    : '';
  const toolBadgeLine = opts.registeredToolTitle
    ? `\n🧰 *Equipment Registry:* Auto-registered \`${sanitizeUtf8MojibakeText(opts.registeredToolTitle)}\``
    : '';

  const buttons = buildReceiptTriageButtonsForEntry(activeCfg, receiptEntry, {
    activeFloat,
    forceLaborInvoice: isSubLabor
  });

  const isCompanyCardPrimary = !isSubLabor && shouldPrioritizeCompanyCardButtonOnReceipt(activeCfg, receiptEntry, activeFloat);

  let actionGuideBlock = '';
  if (totalAmountCad <= 0) {
    actionGuideBlock =
      `• *⏭️ Skip / Archive:* Clears this \`$0.00\` faded slip from \`/pending\` ($0.00 QBO impact).`;
  } else if (isSubLabor) {
    actionGuideBlock =
      `• *⚡ Approve Bill Now:* Posts QBO \`Subcontractors\` Bill + PDF Tax Voucher for e-Transfer.\n` +
      `• *✅ Already Paid:* Posts QBO Bill locked \`INTERAC_ALREADY_SENT\` (no re-pay prompt).\n` +
      `• *⏭️ Skip / Void:* Archives & clears from queue ($0.00 QBO impact).`;
  } else if (isCompanyCardPrimary) {
    actionGuideBlock =
      `• *Company Card → QBO:* Posts to QBO Expenses ($0.00 worker payout / deducts float).\n` +
      `• *⚡ Reimburse Now:* Posts immediate 100% QBO Bill + PDF Voucher for e-Transfer.\n` +
      `• *⏭️ Skip / Void:* Clears without QBO write _(or reply \`RCPT_REIMB_${expenseRef}\` for Friday)_.`;
  } else {
    actionGuideBlock =
      `• *⚡ Reimburse Now:* Posts immediate 100% QBO Bill + PDF Voucher for instant e-Transfer.\n` +
      `• *Reimburse (Friday):* Bundles 100% gross onto ${submitterName}'s Friday payout.\n` +
      `• *⏭️ Skip / Void:* Clears without QBO write _(Company card? Reply \`/corp ${expenseRef}\`)_.`;
  }

  const headerBanner = opts.isPendingSweep
    ? `🧾 *UNTAPPED RECEIPT (#${expenseRef})*`
    : (isSubLabor
        ? `👷 *TITAN OS | CONTRACTOR INVOICE TRIAGE (#${expenseRef})*`
        : `🧾 *TITAN OS | PAYROLL RECEIPT TRIAGE (#${expenseRef})*`);

  const cardText = sanitizeUtf8MojibakeText(
    `${headerBanner}\n` +
    `──────────────────────────────\n` +
    `👤 *Worker:* *${submitterName}*\n` +
    `🏪 *${isSubLabor ? 'Type' : 'Merchant'}:* ${vendorName} (${txnDate}) _(${categoryName})_\n` +
    `💰 *Gross Total:* *$${totalAmountCad.toFixed(2)} CAD*` +
    `${extractedTaxCad > 0 ? ` (incl. $${extractedTaxCad.toFixed(2)} HST)` : ''}` +
    `${usdCardLine}${siteHintLine}${tenderBadge}${floatLine}${loanLine}${toolBadgeLine}\n` +
    `──────────────────────────────\n` +
    actionGuideBlock
  );

  return {
    cardText,
    buttons,
    isSubLabor,
    isCompanyCardPrimary
  };
}

/**
 * Zero-Resend Spoken/Typed Dollar Rescue for Faded Thermal Receipts
 * (`recoverFadedReceiptWithSpokenAmount` — V6.5.8):
 * If an installer uploads a faded `$0.00` thermal receipt (receiving the prompt
 * *"reply with the exact dollar total, e.g. 'Home Depot receipt was $48.50'"*) and replies
 * within 45 minutes with a dollar amount, promotes the already-archived Vault photo into an
 * active `Payroll`-pill 3-button triage card—zero re-upload required!
 */
async function recoverFadedReceiptWithSpokenAmount(config, {
  speakerPhone,
  rawText = '',
  callerIdentity = null,
  dispatchTarget = '',
  sendWhatsAppMessage = null,
  sendWhatsAppButtons = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  try {
    pruneExpiredFadedZeroReceipts();
    const cleanPhone = normalizeE164Digits(speakerPhone || callerIdentity?.phone || dispatchTarget);
    if (!cleanPhone) return { handled: false };

    const faded = recentFadedZeroReceiptsByPhone.get(cleanPhone);
    if (!faded) return { handled: false };

    const text = String(rawText || '').trim();
    if (!text || text.startsWith('/')) return { handled: false };

    // Do not hijack court/turf/hours payroll claims
    if (hasContractorPayrollPrecedenceCues(text)) return { handled: false };

    const amounts = extractAllCommaSafeDollarAmounts(text);
    const looksLikeReceiptClarification =
      /\b(?:receipt|slip|total|was|is|paid|spent|cost|home\s*depot|costco|canadian\s*tire|rona|esso|shell|petro|hotel)\b/i.test(text) ||
      /^\$?\s*\d{1,4}(?:,\d{3})*(?:\.\d{1,2})?\s*(?:cad|usd|dollars?)?$/i.test(text);

    if (amounts.length === 0 || !looksLikeReceiptClarification) {
      return { handled: false };
    }

    const rawAmt = amounts[0];
    if (!(rawAmt > 0 && rawAmt <= 15000)) return { handled: false };

    recentFadedZeroReceiptsByPhone.delete(cleanPhone);

    const isUsd = /\bUSD\b|US\$/i.test(text);
    const fxRate = isUsd ? resolveUsdToCadRate(activeCfg) : 1;
    const totalAmountCad = Number((rawAmt * fxRate).toFixed(2));
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    const expenseRef = faded.dailyAssignmentRecordId
      ? faded.dailyAssignmentRecordId.slice(-4).toUpperCase()
      : `R${Math.floor(1000 + Math.random() * 9000)}`;

    if (faded.dailyAssignmentRecordId && typeof writer === 'function') {
      const tenderStamp = faded.cardLast4 ? ` | Tender: Card *${faded.cardLast4}` : '';
      await writer('Daily Assignments', {
        'Status': 'Open',
        'Priority': 'Medium',
        'Notes':
          `[RECEIPT PENDING PAYROLL #${expenseRef}] ${faded.submitterName}: $${totalAmountCad.toFixed(2)} CAD (Inc. $0.00 tax) at ${faded.vendorName} — Worker confirmed faded-slip total ("${text.slice(0, 90)}")${tenderStamp}` +
          (faded.slipUrl ? `\nVault: ${faded.slipUrl}` : '')
      }, faded.dailyAssignmentRecordId).catch(() => {});
    }

    const receiptId = `${expenseRef}_${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const workerKeys = getWorkerReceiptLookupKeys(faded.workerRecord, faded.submitterName, cleanPhone);

    const rescuedEntry = {
      receiptId,
      expenseRef,
      submitterName: faded.submitterName,
      workerName: faded.submitterName,
      workerRecord: faded.workerRecord || null,
      workerId: faded.workerId || null,
      workerPhone: cleanPhone,
      workerKeys,
      siteId: faded.siteId || null,
      vendorName: faded.vendorName,
      merchant: faded.vendorName,
      isSubcontractorLaborInvoice: false,
      originalAmount: rawAmt,
      grossTotal: totalAmountCad,
      totalAmount: totalAmountCad,
      extractedTax: 0,
      currencyCode: isUsd ? 'USD' : 'CAD',
      categoryName: faded.categoryName || 'Hardware & Supplies',
      itemsSummary: `Worker-confirmed total for faded ${faded.vendorName} slip`,
      summary: `Worker-confirmed total for faded ${faded.vendorName} slip`,
      paymentHint: faded.paymentHint || '',
      cardLast4: faded.cardLast4 || '',
      txnDate: faded.txnDate || getTorontoFinanceDateIso(),
      signedReceiptUrl: faded.slipUrl || null,
      dailyAssignmentRecordId: faded.dailyAssignmentRecordId || null,
      mediaBuffers: [],
      status: 'PENDING_PAYROLL',
      settledInBillId: null,
      createdAtMs: Date.now()
    };

    pendingReceiptsById.set(receiptId, rescuedEntry);

    const workerLang = resolveWorkerPreferredLanguage(activeCfg, faded.workerRecord, cleanPhone);
    let workerAck =
      `🧾 *Receipt Total Updated (#${expenseRef})*\n` +
      `• *Merchant:* ${faded.vendorName}\n` +
      `• *Confirmed Total:* $${totalAmountCad.toFixed(2)} CAD\n` +
      `_Attached to your archived photo and staged for Payroll review._`;
    if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
      workerAck = await activeCfg.translateTextToTargetLanguage(workerAck, workerLang).catch(() => workerAck);
    }
    await invokeFinanceTextSend(activeCfg, sendWhatsAppMessage, dispatchTarget || cleanPhone, workerAck);

    const built = buildReceiptTriageCardPayload(activeCfg, rescuedEntry);
    await dispatchCardToPayrollPillApprovers(activeCfg, {
      cardText: built.cardText,
      buttons: built.buttons,
      alertTitle: `Receipt #${expenseRef} — ${faded.submitterName}`,
      alertDetails: `${faded.vendorName} ($${totalAmountCad.toFixed(2)} CAD) — faded slip total confirmed.`,
      requestedBy: faded.submitterName,
      rawSendWhatsAppButtons: sendWhatsAppButtons,
      rawSendWhatsAppMessage: sendWhatsAppMessage
    });

    return { handled: true, expenseRef, totalAmountCad };
  } catch (err) {
    console.warn('[Faded Receipt Spoken Rescue Warning]:', err.message);
    return { handled: false };
  }
}

/**
 * Primary Receipt & Uploaded Contractor Invoice Intake Engine (`handleReceiptUpload` — V6.5.8):
 * - Deduplicates exact binary SHA-256 uploads & 24h semantic worker+vendor+amount+date fingerprints.
 * - Distinguishes retail/hotel/fuel/Costco receipts from Subcontractor Labor Invoices (`Bounce Padel`).
 * - Enforces Costco / warehouse-club category hygiene (`Hardware & Supplies` / `Tools & Equipment`, NOT `Meals`).
 * - Quietly archives `$0.00` return slips and arms 45-min zero-resend dollar recovery on faded thermal ink.
 * - Dispatches the context-switched 3-button card strictly to `Payroll` pill holders via signature-safe sender.
 */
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
  pruneExpiredFadedZeroReceipts();

  const liveWorkers = await fetchLiveWorkersPool(activeCfg, activeCfg?.memoryCache?.workers || []);
  const rawCallerPhone = callerIdentity?.phone || batch.speakerPhone || dispatchTarget || '';
  const freshWorker = resolveFreshWorkerRecord(
    liveWorkers,
    callerIdentity?.workerRecord || batch.worker || null,
    (callerIdentity?.workerRecord || batch.worker)?.id || null,
    callerIdentity?.name || '',
    '',
    rawCallerPhone
  );
  const submitterName = resolveWorkerDisplayName(freshWorker, callerIdentity?.name || 'Field Tech');
  const callerPhone = normalizeE164Digits(freshWorker?.fields?.['WhatsApp Number'] || rawCallerPhone);
  const boundSite = batch.site || null;
  const workerLang = resolveWorkerPreferredLanguage(activeCfg, freshWorker, callerPhone);

  const sendWorkerMsg = (target, text) =>
    invokeFinanceTextSend(activeCfg, sendWhatsAppMessage, target, text);

  // 1. Exact binary SHA-256 duplicate check before calling Gemini Vision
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
    await sendWorkerMsg(dispatchTarget, dupMsg);
    return;
  }

  let analyzingNotice = '⏳ Analyzing receipt & staging for Payroll review...';
  if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
    analyzingNotice = await activeCfg.translateTextToTargetLanguage(analyzingNotice, workerLang).catch(() => analyzingNotice);
  }
  await sendWorkerMsg(dispatchTarget, analyzingNotice);

  const combinedCaption = batch.items.map(i => String(i.caption || '').trim()).filter(Boolean).join(' ');

  const prompt = `You are the Titan OS Financial Copilot for Bounce Padel Courts Ltd.
Extract structured data from this uploaded receipt, hotel folio, or contractor labor invoice:
- vendor: merchant/hotel/store name. CRITICAL: If this document is an independent subcontractor's own labor invoice billed TO "Bounce Padel Courts" / "BPC" for court installation, turf installation, welding, or hourly work, set vendor to "Subcontractor Labor Invoice" (NEVER set vendor to "Bounce Padel Court" as if Bounce Padel were a retail store!).
- is_subcontractor_labor_invoice: true ONLY if this is a worker/subcontractor billing Bounce Padel Courts for court install, turf install, fabrication/welding, or labor services rather than a store/hotel/fuel expense receipt.
- referenced_court_name: specific court or project name written on the contractor invoice or caption if visible (e.g., "The Pad Court 1", "Trounce Court 2", "Carpell"), else "".
- merchant_city: city/municipality printed on the store/hotel receipt header if visible, else "".
- total_amount: gross total paid including all taxes/HST (number; 0 ONLY if $0.00 return/exchange slip or completely faded/illegible thermal ink).
- is_return_or_zero_slip: true ONLY if explicitly printed as a $0.00 return, refund, exchange, or void slip (false if thermal ink is merely faded/illegible).
- tax_amount: printed tax/HST/GST/QST amount (0 if none or exempt).
- currency: "USD" ONLY if US$, USD, or a US state/ZIP address is printed; otherwise "CAD".
- category: best fit from ["Tools & Equipment", "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office", "Subcontractor"].
  * WAREHOUSE-CLUB RULE: Purchases at Costco, Costco Wholesale, Walmart, Home Depot, Canadian Tire, Rona, Wurth, or IHL for shop supplies, water/hydration cases, cleaning supplies, batteries, gloves, or hardware MUST be "Hardware & Supplies" (or "Tools & Equipment" for power tools >= $150) — NEVER "Meals & Restaurant" unless strictly a restaurant/food-court prepared meal!
  * POWER-TOOL RULE: Choose "Tools & Equipment" for durable tools >= $150 (rotary hammer drills, grinders, laser levels, suction glass lifters).
- date: transaction date in YYYY-MM-DD format if legible, else "".
- items_summary: concise 4-10 word summary of purchased items, court/turf labor scope, or hotel room/folio #.
- payment_hint: visible tender line (e.g., "Visa *9840", "Mastercard *4556", "Home Depot Pro Xtra", "Debit", "Cash", or "Unknown").
- card_last4: 4 digits ONLY if printed on a payment card tender line explicitly anchored next to VISA, MASTERCARD, MC, AMEX, DEBIT, INTERAC, CARD, ACCT, AUTH, CHIP, or ****/XXXX. NEVER put store #, phone #, postal code, or invoice/folio # into card_last4 (use "" if absent)!
${combinedCaption ? `\nUploader Caption Context: "${combinedCaption}"` : ''}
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
          referenced_court_name: { type: 'string' },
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
      /^subcontractor$/i.test(String(extracted.category || '').trim()) ||
      /^(?:bounce\s+padel(?:\s+courts?)?(?:\s+ltd\.?)?|bpc|subcontractor\s+labor\s+invoice)$/i.test(rawVendor)
    );
    const vendorName = isSubLaborInvoice ? 'Subcontractor Labor Invoice' : rawVendor;
    const referencedCourtName = sanitizeUtf8MojibakeText(String(extracted.referenced_court_name || '').trim());
    const merchantCity = sanitizeUtf8MojibakeText(String(extracted.merchant_city || '').trim());
    const rawTotal = Number(Math.max(0, parseCommaSafeCurrency(extracted.total_amount)).toFixed(2));
    const isExplicitReturnSlip = Boolean(extracted.is_return_or_zero_slip === true);
    const isFadedZeroOcr = !isExplicitReturnSlip && rawTotal <= 0.01;
    const extractedTaxRaw = Number(Math.max(0, parseCommaSafeCurrency(extracted.tax_amount)).toFixed(2));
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
        worker: freshWorker,
        callerIdentity
      }).catch(() => {});
    }

    const itemsSummary = sanitizeUtf8MojibakeText(String(extracted.items_summary || combinedCaption || 'Field purchase').trim());
    let categoryName = isSubLaborInvoice
      ? 'Subcontractors'
      : String(extracted.category || 'Hardware & Supplies').trim();

    // Deterministic Warehouse-Club & Power-Tool Hygiene Override (`Costco Wholesale` -> `Hardware & Supplies`, NOT `Meals`)
    if (!isSubLaborInvoice) {
      if (
        totalAmountCad >= 150 &&
        /\b(?:rotary\s*hammer|hammer\s*drill|sds|angle\s*grinder|laser\s*level|suction\s*cup|glass\s*lifter|power\s*tool|milwaukee|dewalt|makita|hilti|bosch)\b/i.test(`${itemsSummary} ${combinedCaption}`)
      ) {
        categoryName = 'Tools & Equipment';
      } else if (
        /\b(?:costco|costco\s*wholesale|walmart|sam'?s\s*club)\b/i.test(vendorName) &&
        /meal|restaurant|food/i.test(categoryName) &&
        !/\b(?:food\s*court|pizza\s*slice|hot\s*dog|catering\s*platter|team\s*lunch|crew\s*dinner)\b/i.test(`${itemsSummary} ${combinedCaption}`)
      ) {
        categoryName = 'Hardware & Supplies';
      }
    }

    const paymentHint = String(extracted.payment_hint || '').trim();
    const cardLast4 = extractAnchoredCardLast4(paymentHint, extracted.card_last4 || '');
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(extracted.date || ''))
      ? extracted.date
      : getTorontoFinanceDateIso();

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    // 2. Quietly archive $0.00 return/exchange slips or unreadable $0.00 faded slips + arm 45m spoken-dollar rescue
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
      let zeroDaId = null;
      if (typeof writer === 'function') {
        const daZero = {
          'Date': txnDate,
          'Assignment Type': 'Service',
          'Task Category': 'Expense Receipt',
          'Status': 'Complete',
          'Priority': 'Normal',
          'Notes': `[ARCHIVED RETURN SLIP / $0.00] ${submitterName} at ${vendorName} — ${itemsSummary}${cardLast4 ? ` | Card *${cardLast4}` : ''}${slipUrl ? `\nVault: ${slipUrl}` : ''}`
        };
        if (freshWorker?.id) daZero['Worker'] = [freshWorker.id];
        if (boundSite?.id) daZero['Sites'] = [boundSite.id];
        const zRes = await writer('Daily Assignments', daZero).catch(() => null);
        zeroDaId = zRes?.record?.id || zRes?.id || null;
      }

      if (isFadedZeroOcr && callerPhone) {
        recentFadedZeroReceiptsByPhone.set(callerPhone, {
          vendorName,
          slipUrl,
          cardLast4,
          paymentHint,
          txnDate,
          categoryName,
          dailyAssignmentRecordId: zeroDaId,
          workerRecord: freshWorker || null,
          workerId: freshWorker?.id || null,
          submitterName,
          siteId: boundSite?.id || null,
          createdAtMs: Date.now()
        });
      }

      let zeroAck = isFadedZeroOcr
        ? `🧾 *Receipt Photo Archived ($0.00 / Faded Ink):* I couldn't read a clear dollar total on your *${vendorName}* slip, so I archived the photo. If you need reimbursement, reply with the exact dollar total (e.g., *"${vendorName} receipt was $48.50"*).`
        : `🧾 *Return / $0.00 Slip Archived:* Logged your *${vendorName}* slip to the audit vault (\`$0.00\` payout impact).`;
      if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        zeroAck = await activeCfg.translateTextToTargetLanguage(zeroAck, workerLang).catch(() => zeroAck);
      }
      await sendWorkerMsg(dispatchTarget, zeroAck);
      return;
    }

    // 3. Semantic 24h Duplicate Receipt Fingerprint Check (same worker + vendor + gross CAD + date)
    const semanticFpKey = `sem:${callerPhone || submitterName.toLowerCase()}|${vendorName.toLowerCase().replace(/[^a-z0-9]/g, '')}|${totalAmountCad.toFixed(2)}|${txnDate}`;
    const existingDup = recentFinanceReceiptHashes.get(semanticFpKey) ||
      Array.from(pendingReceiptsById.values()).find(r =>
        r &&
        !r.settledInBillId &&
        (Date.now() - (r.createdAtMs || 0) <= RECEIPT_DEDUP_WINDOW_MS) &&
        (r.workerPhone === callerPhone || String(r.submitterName || '').toLowerCase() === submitterName.toLowerCase()) &&
        String(r.vendorName || '').toLowerCase().replace(/[^a-z0-9]/g, '') === vendorName.toLowerCase().replace(/[^a-z0-9]/g, '') &&
        Math.abs(Number(r.totalAmount || 0) - totalAmountCad) < 0.01 &&
        r.txnDate === txnDate
      );

    if (existingDup) {
      let dupSemAck = `🧾 *Already Staged (#${existingDup.expenseRef}):* Your *${vendorName}* receipt (*$${totalAmountCad.toFixed(2)} CAD* on ${txnDate}) is already in the Payroll review queue — skipped duplicate.`;
      if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        dupSemAck = await activeCfg.translateTextToTargetLanguage(dupSemAck, workerLang).catch(() => dupSemAck);
      }
      await sendWorkerMsg(dispatchTarget, dupSemAck);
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
      if (freshWorker?.id) r2Payload['Worker'] = [freshWorker.id];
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
      const courtStamp = referencedCourtName ? ` | Court: ${referencedCourtName}` : '';

      const daPayload = {
        'Date': txnDate,
        'Assignment Type': 'Service',
        'Task Category': 'Expense Receipt',
        'Status': 'Open',
        'Priority': 'Medium',
        'Notes': `[RECEIPT PENDING PAYROLL #${expenseRef}] ${submitterName}: $${totalAmountCad.toFixed(2)} CAD (Inc. $${extractedTaxCad.toFixed(2)} tax) at ${vendorName} — ${itemsSummary}${courtStamp}${tenderStamp}${usdStamp}${signedReceiptUrl ? `\nVault: ${signedReceiptUrl}` : ''}`
      };
      if (freshWorker?.id) daPayload['Worker'] = [freshWorker.id];
      if (boundSite?.id) daPayload['Sites'] = [boundSite.id];

      const daRes = await writer('Daily Assignments', daPayload).catch(() => null);
      dailyAssignmentRecordId = daRes?.record?.id || daRes?.id || null;
    }

    const receiptId = `${expenseRef}_${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const workerKeys = getWorkerReceiptLookupKeys(freshWorker, submitterName, callerPhone);

    const receiptEntry = {
      receiptId,
      expenseRef,
      submitterName,
      workerName: submitterName,
      workerRecord: freshWorker || null,
      workerId: freshWorker?.id || null,
      workerPhone: callerPhone,
      workerKeys,
      siteId: boundSite?.id || null,
      referencedCourtName: referencedCourtName || (boundSite?.fields?.['Site Name'] ? String(boundSite.fields['Site Name']).trim() : ''),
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

    if (typeof activeCfg?.rememberRecentMediaContext === 'function' && callerPhone) {
      activeCfg.rememberRecentMediaContext(callerPhone, {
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
    await sendWorkerMsg(dispatchTarget, workerAck);

    // 4. Build clean context-switched 3-button card & route strictly to `Payroll` pill holders!
    const builtCard = buildReceiptTriageCardPayload(activeCfg, receiptEntry);
    await dispatchCardToPayrollPillApprovers(activeCfg, {
      cardText: builtCard.cardText,
      buttons: builtCard.buttons,
      alertTitle: `${isSubLaborInvoice ? 'Contractor Invoice' : 'Receipt'} #${expenseRef} — ${submitterName}`,
      alertDetails: `${vendorName} ($${totalAmountCad.toFixed(2)} CAD) — reply "Pending" to review.`,
      requestedBy: submitterName,
      preloadedWorkers: liveWorkers,
      rawSendWhatsAppButtons: sendWhatsAppButtons,
      rawSendWhatsAppMessage: sendWhatsAppMessage
    });
  } catch (e) {
    console.error('[Receipt Engine Error]:', e);
    await sendWorkerMsg(dispatchTarget, `⚠️ Failed to extract receipt data: ${e.message}`);
  }
}
// === END OF FINANCE.JS CHUNK 6 OF 10 ===
// === START OF FINANCE.JS CHUNK 7 OF 10 ===
// ====================================================================
// 3E. POLYMORPHIC RECEIPT DECISIONS (`⚡ REIMBURSE NOW`, `REIMBURSE FRIDAY`,
//     `COMPANY CARD -> QBO`, `⏭️ SKIP / VOID` & `/corp` OVERRIDE) +
//     ZERO-RESEND `SUBCONTRACTORS` LABOR INVOICE RECLASSIFIER (CRA T5018)
// ====================================================================

/**
 * Detects plain-text button IDs or slash commands typed directly in WhatsApp by a `Payroll`
 * pill holder (e.g., `REIMB_NOW_ZCXB`, `REIMB_NOW_ZCXB_PAID`, `RCPT_SKIP_FJT7`, `/corp PZHY`,
 * `/skip-receipt FJT7`, `/void-receipt ZCXB`, `/reimburse-now ZCXB`, `/reclassify-labor ZCXB`)
 * so typed finance codes never fall through to ambient "logged to Titan Pulse" handlers.
 */
function detectDirectReceiptActionCommand(rawText = '') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  // 1. Raw interactive button IDs typed as text
  if (
    /^(?:PENDING_)?(?:REIMB_NOW_|RCPT_(?:NOW|LABOR|ACCEPT|REIMB|COMPANY|CORP|SKIP|VOID)_)[A-Z0-9_-]{3,40}$/i.test(trimmed)
  ) {
    return {
      normalizedActionId: trimmed.toUpperCase(),
      invokedViaTypedCommand: true
    };
  }

  // 2. Slash / conversational Payroll receipt commands
  const corpCmd = trimmed.match(/^\/?(?:corp|company-card|companycard|corp-card)\s+#?([A-Z0-9_-]{3,24})$/i);
  if (corpCmd) {
    return {
      normalizedActionId: `RCPT_CORP_${corpCmd[1].toUpperCase()}`,
      invokedViaTypedCommand: true
    };
  }

  const skipCmd = trimmed.match(/^\/?(?:skip-receipt|void-receipt|dismiss-receipt|archive-receipt)\s+#?([A-Z0-9_-]{3,24})$/i);
  if (skipCmd) {
    return {
      normalizedActionId: `RCPT_SKIP_${skipCmd[1].toUpperCase()}`,
      invokedViaTypedCommand: true
    };
  }

  const friCmd = trimmed.match(/^\/?(?:reimb-friday|friday-receipt|bundle-receipt)\s+#?([A-Z0-9_-]{3,24})$/i);
  if (friCmd) {
    return {
      normalizedActionId: `RCPT_REIMB_${friCmd[1].toUpperCase()}`,
      invokedViaTypedCommand: true
    };
  }

  const nowCmd = trimmed.match(
    /^\/?(?:reimburse-now|reimb-now)\s+#?([A-Z0-9_-]{3,24})(?:\s+(paid|already[_\s-]?paid|plus[_\s-]?hst|add[_\s-]?hst|labor|labour|void|skip))?$/i
  );
  if (nowCmd) {
    const ref = nowCmd[1].toUpperCase();
    const mod = nowCmd[2] ? `_${nowCmd[2].toUpperCase().replace(/[\s-]+/g, '_')}` : '';
    return {
      normalizedActionId: `REIMB_NOW_${ref}${mod}`,
      invokedViaTypedCommand: true
    };
  }

  const laborCmd = trimmed.match(
    /^\/?(?:reclassify-labor|receipt-to-labor|convert-receipt)\s+#?([A-Z0-9_-]{3,24})(?:\s+(.+))?$/i
  );
  if (laborCmd) {
    const ref = laborCmd[1].toUpperCase();
    const tail = String(laborCmd[2] || '').trim();
    const hasPaid = /\b(?:paid|already[_\s-]?paid|sent)\b/i.test(tail);
    const hasPlusHst = /\b(?:plus[_\s-]?hst|add[_\s-]?hst)\b/i.test(tail);
    const courtOverride = tail
      .replace(/\b(?:paid|already[_\s-]?paid|sent|plus[_\s-]?hst|add[_\s-]?hst|labor|labour)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const suffix = `${hasPlusHst ? '_PLUS_HST' : ''}${hasPaid ? '_PAID' : '_LABOR'}`;
    return {
      normalizedActionId: `REIMB_NOW_${ref}${suffix}`,
      courtOverrideHint: courtOverride || null,
      invokedViaTypedCommand: true
    };
  }

  return null;
}

/**
 * Shared Helper: Marks a staged Receipt / Contractor-Invoice row `Skipped / Voided` in Airtable
 * `Daily Assignments` (`Status: 'Complete'`, `$0.00` QuickBooks impact, excluded from Friday
 * bundling, zero messages sent to the worker) and confirms cleanly to the `Payroll` pill holder.
 */
async function archiveOrSkipStagedReceiptEntry(activeCfg, entry, {
  approverIdentity = null,
  dispatchTarget = '',
  sendMsg,
  writer,
  reasonLabel = 'SKIPPED BY PAYROLL'
} = {}) {
  if (!entry) return false;
  pendingReceiptsById.delete(entry.receiptId);
  entry.status = 'SKIPPED_VOID';

  const displayWorker = resolveWorkerDisplayName(entry.workerRecord || null, entry.submitterName || entry.workerName || 'Field Crew');
  const amtNum = Number(parseCommaSafeCurrency(entry.totalAmount ?? entry.grossTotal ?? 0));

  if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
    await writer('Daily Assignments', {
      'Status': 'Complete',
      'End Time': new Date().toISOString(),
      'Notes': (
        `[RECEIPT ${reasonLabel} / VOIDED BY PAYROLL #${entry.expenseRef}] Cleared without QBO write by ${approverIdentity?.name || 'Payroll'} | ` +
        `Worker: ${displayWorker} | Merchant: ${entry.vendorName} ($${amtNum.toFixed(2)} CAD)` +
        (entry.cardLast4 ? ` | Card *${entry.cardLast4}` : '') +
        (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '')
      )
    }, entry.dailyAssignmentRecordId).catch(() => {});
  }

  await sendMsg(
    dispatchTarget,
    `⏭️ *Skipped & Cleared #${entry.expenseRef} ($0.00 QBO Impact)*\n` +
    `• *Worker / Item:* ${displayWorker} — ${entry.vendorName} ($${amtNum.toFixed(2)} CAD)\n` +
    `• *Action:* Marked *Complete* in Airtable \`Daily Assignments\`, excluded from Friday payroll bundling, and sent zero messages to ${displayWorker}.`
  );
  return true;
}

/**
 * Native `⚡ Reimburse Now` & Zero-Resend Subcontractor Labor Reclassifier
 * (`handleImmediateReceiptReimbursement` — V6.5.8 Hardened):
 * - Enforces strict `Payroll`-pill authorization (`isAuthorizedPayrollApprover`).
 * - Polymorphic argument normalizer handles 4-arg, 5-arg, 6-arg, and options-object call sites.
 * - Zero-Resend Subcontractor Labor Reclassification (`#ZCXB` -> QBO `Subcontractors` Account):
 *   Whenever `isEntrySubcontractorLaborInvoice(entry)` is true OR Payroll taps/sends `REIMB_NOW_<REF>_LABOR`,
 *   `REIMB_NOW_<REF>_PAID`, or `/reclassify-labor <REF> [Court Name]`:
 *   1. Posts a CRA T5018 **`Subcontractors`** QBO Supplier Bill (`LABOR-MMDD-<REF>`), automatically
 *      tagging Orillia shop welders (`isFabricationOnlyWorker`) if sub-accounts exist.
 *   2. Re-fetches the worker's already-uploaded invoice photo from Supabase Vault (`entry.signedReceiptUrl`)
 *      with zero resend required, attaches both the invoice photo and 1-page CRA PDF Tax Voucher to QBO,
 *      displays clean Operative name (`Alexis Valencia` while binding QBO `Alexia Valencia`), honors
 *      `_PAID` (`INTERAC_ALREADY_SENT`), and stages `QBO_RETRY_SYNC_<KEY>` if QBO skips.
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

  const explicitCourtOverride = (arg2 && typeof arg2 === 'object' && arg2.courtOverrideHint)
    ? String(arg2.courtOverrideHint).trim()
    : '';

  try {
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, approverDispatchTarget);
    if (!authorized) {
      await sendMsg(approverDispatchTarget, `🔒 *Payroll Access Restricted*\nImmediate receipt & contractor invoice approvals require the *Payroll* role pill.`);
      return true;
    }

    const parsedTyped = detectDirectReceiptActionCommand(rawRef);
    const effectiveCourtHint = explicitCourtOverride || parsedTyped?.courtOverrideHint || '';

    const remainder = String(parsedTyped?.normalizedActionId || rawRef || '')
      .replace(/^(?:PENDING_)?(?:REIMB_NOW_|RCPT_NOW_|RCPT_LABOR_|RCPT_SKIP_|RCPT_VOID_|\/?(?:reclassify-labor|receipt-to-labor|convert-receipt|void-receipt|skip-receipt|reimburse-now|reimb-now)\s+|#)/i, '')
      .replace(/^#/, '')
      .trim();

    const isVoidCommand =
      /^(?:PENDING_)?RCPT_(?:SKIP|VOID)_/i.test(String(rawRef || '').trim()) ||
      /^\/?(?:void-receipt|skip-receipt|dismiss-receipt)\b/i.test(String(rawRef || '').trim()) ||
      /(?:[_\s]+)(?:VOID|DISMISS|CANCEL|SKIP)$/i.test(remainder);
    const forcePlusHst = /(?:[_\s]+)(?:PLUS[_\s-]?HST|ADD[_\s-]?HST)/i.test(remainder);
    const forcePaidLock = /(?:[_\s]+)(?:PAID|ALREADY[_\s-]?PAID|SENT)$/i.test(remainder);
    const forceLaborMode =
      /^(?:PENDING_)?RCPT_LABOR_/i.test(String(rawRef || '').trim()) ||
      /^\/?(?:reclassify-labor|receipt-to-labor|convert-receipt)\b/i.test(String(rawRef || '').trim()) ||
      /(?:[_\s]+)(?:LABOR|LABOUR|INVOICE|COURT|TURF|PAID|ALREADY[_\s-]?PAID|PLUS[_\s-]?HST|ADD[_\s-]?HST|GROSS)/i.test(remainder);

    const cleanRef = remainder
      .replace(/(?:[_\s]+)(?:LABOR|LABOUR|INVOICE|COURT|TURF|PAID|ALREADY[_\s-]?PAID|SENT|PLUS[_\s-]?HST|ADD[_\s-]?HST|GROSS|VOID|DISMISS|CANCEL|SKIP)+$/ig, '')
      .replace(/^#/, '')
      .trim();

    if (!cleanRef) {
      await sendMsg(approverDispatchTarget, `⚠️ Missing receipt reference. Example: \`REIMB_NOW_ZCXB\`, \`REIMB_NOW_ZCXB_PAID\`, or \`RCPT_SKIP_ZCXB\`.`);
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
      await archiveOrSkipStagedReceiptEntry(activeCfg, entry, {
        approverIdentity,
        dispatchTarget: approverDispatchTarget,
        sendMsg,
        writer,
        reasonLabel: 'SKIPPED'
      });
      return true;
    }

    if (entry.status === 'SETTLED' || entry.settledInBillId) {
      await sendMsg(approverDispatchTarget, `ℹ️ Receipt *#${entry.expenseRef}* was already processed on Voucher #${entry.settledInBillId || 'Issued'}.`);
      return true;
    }

    const grossCad = Number(parseCommaSafeCurrency(entry.totalAmount ?? entry.grossTotal ?? 0));
    if (!Number.isFinite(grossCad) || grossCad <= 0) {
      await sendMsg(
        approverDispatchTarget,
        `⚠️ *Receipt #${entry.expenseRef} Has a $0.00 OCR Total*\n` +
        `• *Submitted By:* ${entry.submitterName} (${entry.vendorName})\n` +
        `• Tap *⏭️ Skip / Archive* (or reply \`/skip-receipt ${entry.expenseRef}\`) to archive & clear this \`$0.00\` slip from \`/pending\`.`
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
    const workerName = resolveWorkerDisplayName(freshWorker, entry.submitterName || 'Field Operative');
    const vendorName = resolveWorkerQboVendorName(freshWorker, workerName);
    const normWorkerPhone = normalizeE164Digits(wf['WhatsApp Number'] || entry.workerPhone || '');
    const workerLang = resolveWorkerPreferredLanguage(activeCfg, freshWorker, normWorkerPhone);
    const workerHstNumber = normalizeHstNumber(wf['HST Number'] || null);
    const isFabOnly = workerIsFabricationOnlyRole(freshWorker);

    const isLaborInvoiceReclass = isEntrySubcontractorLaborInvoice(entry, forceLaborMode);
    const issueDate = getTorontoFinanceDateIso();
    const mmdd = issueDate.slice(5).replace('-', '');
    const usdTag = entry.currencyCode === 'USD' && entry.originalAmount
      ? ` [Converted from $${Number(entry.originalAmount).toFixed(2)} USD]`
      : '';

    const courtContextLabel = sanitizeUtf8MojibakeText(
      effectiveCourtHint || entry.referencedCourtName || ''
    );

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
        : (isFabOnly ? 'Orillia Shop Fabrication / Welding Services' : 'Subcontractor Court / Turf Installation Services');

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
      const courtPrefix = courtContextLabel ? `${courtContextLabel} — ` : '';
      billPrimaryDesc = `${courtPrefix}Subcontractor Labor (#${entry.expenseRef}) — ${cleanScopeNote}${usdTag}`;
      billMemo = `Titan OS Subcontractor Labor Bill (#${entry.expenseRef}) — ${workerName}${courtContextLabel ? ` @ ${courtContextLabel}` : ''}`;
      pdfSiteOrContext = courtContextLabel || `Subcontractor Invoice #${entry.expenseRef}`;

      await sendMsg(
        approverDispatchTarget,
        `👷 Posting *#${entry.expenseRef}* to QBO *Subcontractors* & attaching *${workerName}*'s uploaded invoice (*$${billTotalCad.toFixed(2)} CAD*)...`
      );
    } else {
      targetDocNum = `RMB-${mmdd}-${entry.expenseRef}`.slice(0, 21);
      reimbSummary = `${entry.vendorName} ($${grossCad.toFixed(2)} CAD${usdTag} — ${String(entry.itemsSummary || '').slice(0, 85)})`;
      reimbDescriptionFull = `Immediate Out-of-Pocket Receipt #${entry.expenseRef} (${entry.categoryName || 'Tools and Supplies'}): ${reimbSummary}`;
      billPrimaryDesc = `Immediate Field Reimbursement #${entry.expenseRef} — ${entry.vendorName}`;
      billMemo = `Titan OS Immediate Reimbursement (#${entry.expenseRef}) — ${workerName} — Excluded from Friday batch`;
      billSubtotal = 0;
      billHstAmount = 0;
      billReimbAmount = grossCad;
      billTotalCad = grossCad;
      billHstNumberToUse = null;
      pdfSiteOrContext = courtContextLabel
        ? `${courtContextLabel} — Receipt #${entry.expenseRef}`
        : `Immediate Receipt #${entry.expenseRef} (${entry.vendorName})`;
      pdfRateBasis = '100% Gross Receipt Pass-Through';

      await sendMsg(
        approverDispatchTarget,
        `⚡ Posting immediate 100% pass-through Supplier Bill & 1-page PDF Reimbursement Voucher for *${workerName}* (\`#${entry.expenseRef}\` — *$${grossCad.toFixed(2)} CAD*)...`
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
        ? 'Subcontractors'
        : `${entry.categoryName || 'Tools and Supplies'} ${entry.vendorName || ''}`,
      hstNumber: billHstNumberToUse,
      hstAmount: billHstAmount,
      description: billPrimaryDesc,
      memo: billMemo,
      txnDate: issueDate,
      docNumber: targetDocNum,
      isFabricationOnlyWorker: isFabOnly,
      interacAlreadySent: forcePaidLock
    });

    const hasConfirmedQboSync = Boolean(billRes?.ok && isConfirmedQboNumericBillId(billRes.billId));
    const qboBillId = hasConfirmedQboSync ? String(billRes.billId).trim() : '';
    const qboDocNumber = (billRes?.ok && billRes.docNumber) ? String(billRes.docNumber) : targetDocNum;
    const effectiveVendorLabel = (billRes?.ok && billRes.vendorName) ? billRes.vendorName : vendorName;
    const resolvedAccountLabel = billRes?.accountName || (isLaborInvoiceReclass ? 'Subcontractors' : 'Tools and Supplies');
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

    const activeLoan = getActiveLoanForWorker(activeCfg, freshWorker, workerName, normWorkerPhone);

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
      loanRemainingBalanceCad: activeLoan ? activeLoan.remainingCad : null,
      qboAccountLabel: resolvedAccountLabel,
      interacAlreadySent: forcePaidLock,
      isAmended: false,
      amountCad: billTotalCad
    });

    const safeVendorSlug = workerName.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 22) || 'Contractor';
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
          `Account: ${resolvedAccountLabel} | Merchant: ${entry.vendorName} | Subtotal: $${billSubtotal.toFixed(2)} | ` +
          `HST: $${billHstAmount.toFixed(2)}${billHstNumberToUse ? ` (${billHstNumberToUse})` : ''} | ` +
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
        accountName: resolvedAccountLabel,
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
        isFabricationOnlyWorker: isFabOnly,
        subtotal: billSubtotal,
        reimbursement: billReimbAmount,
        reimbursementDescription: reimbDescriptionFull,
        reimbursementCategoryHint: isLaborInvoiceReclass
          ? 'Subcontractors'
          : `${entry.categoryName || 'Tools and Supplies'} ${entry.vendorName || ''}`,
        hstNumber: billHstNumberToUse,
        hstAmount: billHstAmount,
        amount: billTotalCad,
        description: billPrimaryDesc,
        memo: billMemo,
        txnDate: issueDate,
        siteOrContext: pdfSiteOrContext,
        rateBasis: pdfRateBasis,
        pdfFileName,
        signedPdfUrl,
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
        workerName,
        docNumber: qboDocNumber,
        description: isLaborInvoiceReclass
          ? `${courtContextLabel ? `${courtContextLabel} — ` : ''}Subcontractor Labor (#${entry.expenseRef})`
          : `Immediate Reimbursement — ${entry.vendorName} (#${entry.expenseRef})`,
        amountCad: billTotalCad,
        hstNumber: billHstNumberToUse,
        hstAmountCad: billHstAmount,
        reimbursementCad: billReimbAmount,
        loanRemainingBalanceCad: activeLoan ? activeLoan.remainingCad : null,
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
          : `💵 *Labor Total:* *$${billTotalCad.toFixed(2)} CAD* _(QBO \`${resolvedAccountLabel}\` — HST Exempt)_\n`)
      : `🏪 *Merchant:* ${entry.vendorName}${usdTag}\n` +
        `💰 *Immediate Payout:* *$${billTotalCad.toFixed(2)} CAD* _(100% incl. tax → \`${resolvedAccountLabel}\`)_\n`;

    const approverSummary = hasConfirmedQboSync
      ? (
          `${isLaborInvoiceReclass ? `👷 *TITAN OS | SUBCONTRACTOR LABOR BILL POSTED (#${entry.expenseRef})*` : `⚡ *TITAN OS | IMMEDIATE REIMBURSEMENT POSTED (#${entry.expenseRef})*`}\n` +
          `──────────────────────────────\n` +
          `👤 *Operative:* *${workerName}* (_${effectiveVendorLabel}_)\n` +
          breakdownBlock +
          `📄 *QBO Bill / Voucher:* \`#${qboDocNumber}\` (QBO Bill ID #${qboBillId} → _${resolvedAccountLabel}_)\n` +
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

/**
 * Unified `Payroll`-Pill Receipt & Uploaded Contractor Invoice Decision Router
 * (`handleReceiptDecision` — V6.5.8):
 * Handles:
 *  - `REIMB_NOW_<REF>` / `REIMB_NOW_<REF>_LABOR` / `REIMB_NOW_<REF>_PAID` / `/reclassify-labor <REF>`
 *  - `RCPT_REIMB_<REF>` / `RCPT_ACCEPT_<REF>` / `/reimb-friday <REF>` (Friday bundling)
 *  - `RCPT_CORP_<REF>` / `RCPT_COMPANY_<REF>` / `/corp <REF>` (Company Card `*9840` / Travel Float -> QBO Expense)
 *  - `RCPT_SKIP_<REF>` / `RCPT_VOID_<REF>` / `/skip-receipt <REF>` / `/void-receipt <REF>` ($0.00 Skip / Void)
 */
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
        `🔒 *Payroll Access Restricted*\nReceipt & contractor invoice decisions require the *Payroll* role pill.`
      );
      return null;
    }

    const parsedTyped = detectDirectReceiptActionCommand(raw);
    const effectiveRaw = parsedTyped?.normalizedActionId || String(raw || '').trim();
    const invokedViaTypedCommand = Boolean(
      parsedTyped?.invokedViaTypedCommand &&
      /^\/?(?:corp|company-card|companycard|corp-card)\b/i.test(String(raw || '').trim())
    );

    if (
      /^(?:PENDING_)?(?:REIMB_NOW_|RCPT_NOW_|RCPT_LABOR_)/i.test(effectiveRaw) ||
      /^\/?(?:reclassify-labor|receipt-to-labor|convert-receipt|void-receipt|reimburse-now|reimb-now)\b/i.test(String(raw || '').trim())
    ) {
      return await handleImmediateReceiptReimbursement(
        activeCfg,
        {
          rawExpenseRef: effectiveRaw,
          courtOverrideHint: parsedTyped?.courtOverrideHint || null,
          approverIdentity,
          approverDispatchTarget: dispatchTarget,
          sendWhatsAppMessage: sendMsg,
          airtableWriteWithAutoDrop: writer
        }
      );
    }

    const isAccept = /^(?:PENDING_)?RCPT_(?:ACCEPT|REIMB)_/i.test(effectiveRaw);
    const isCompany = /^(?:PENDING_)?RCPT_(?:COMPANY|CORP)_/i.test(effectiveRaw);
    const isSkipVoid = /^(?:PENDING_)?RCPT_(?:SKIP|VOID)_/i.test(effectiveRaw);
    if (!isAccept && !isCompany && !isSkipVoid) return null;

    const receiptLookupKey = effectiveRaw
      .replace(/^(?:PENDING_)?RCPT_(?:ACCEPT|REIMB|COMPANY|CORP|SKIP|VOID)_/i, '')
      .replace(/^#/, '')
      .trim();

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
      await sendMsg(dispatchTarget, `⚠️ Receipt *#${receiptLookupKey.toUpperCase()}* was already processed or expired.`);
      return null;
    }

    // 1. Handle 1-Tap `⏭️ Skip / Void` (`RCPT_SKIP_<REF>` / `RCPT_VOID_<REF>` / `/skip-receipt <REF>`)
    if (isSkipVoid) {
      await archiveOrSkipStagedReceiptEntry(activeCfg, entry, {
        approverIdentity,
        dispatchTarget,
        sendMsg,
        writer,
        reasonLabel: 'SKIPPED'
      });
      return { ok: true, mode: 'SKIPPED_VOID', receiptId: entry.receiptId, expenseRef: entry.expenseRef };
    }

    // 2. Guardrail: prevent Subcontractor Labor Invoices (`Bounce Padel Court`) from being mis-booked as Company Card store purchases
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
          `• Tap *⚡ Approve Bill Now* (or reply \`/reclassify-labor ${entry.expenseRef}\`) to post it to QBO *Subcontractors* with ${entry.submitterName}'s uploaded invoice attached.\n` +
          `• Already paid ${entry.submitterName}? Tap *✅ Already Paid* (or reply \`REIMB_NOW_${entry.expenseRef}_PAID\`).\n` +
          `• Duplicate / want to skip without QBO? Tap *⏭️ Skip / Void* (or reply \`/skip-receipt ${entry.expenseRef}\`).`
        );
        return null;
      }
    }

    const entryTotal = Number(parseCommaSafeCurrency(entry.totalAmount ?? entry.grossTotal ?? 0));
    const displayWorker = resolveWorkerDisplayName(entry.workerRecord || null, entry.submitterName || entry.workerName || 'Field Crew');

    // 3. Handle `Reimburse (Friday)` (`RCPT_REIMB_<REF>`)
    if (isAccept) {
      if (!Number.isFinite(entryTotal) || entryTotal <= 0) {
        await sendMsg(
          dispatchTarget,
          `⚠️ *Receipt #${entry.expenseRef} Has a $0.00 OCR Total*\n` +
          `Cannot bundle a \`$0.00\` slip onto ${displayWorker}'s Friday payout. Tap *⏭️ Skip / Void* (or reply \`/skip-receipt ${entry.expenseRef}\`) to archive & clear this $0.00 slip from \`/pending\`.`
        );
        return null;
      }

      entry.status = 'REIMBURSE';
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        const taxTag = `(Inc. $${Number(entry.extractedTax || 0).toFixed(2)} tax)`;
        const tenderTag = entry.cardLast4 ? ` | Tender: Card *${entry.cardLast4}` : (entry.paymentHint ? ` | Tender: ${entry.paymentHint}` : '');
        const vaultTag = entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '';
        await writer('Daily Assignments', {
          'Notes': `[RECEIPT APPROVED FOR WORKER PAYOUT #${entry.expenseRef}] ${displayWorker}: $${entryTotal.toFixed(2)} CAD ${taxTag} at ${entry.vendorName} — ${entry.itemsSummary || 'queued for weekly payout'}${tenderTag}${vaultTag}`
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendMsg(
        dispatchTarget,
        `✅ *Approved for Friday Reimbursement (#${entry.expenseRef})*\n` +
        `• *Worker:* ${displayWorker}\n` +
        `• *Pass-Through Amount:* *$${entryTotal.toFixed(2)} CAD* (100% incl. HST)\n` +
        `_Durably staged in Airtable & automatically bundled onto ${displayWorker}'s next weekly hours / court payout card._`
      );
      return { ok: true, mode: 'REIMBURSE', receiptId: entry.receiptId, expenseRef: entry.expenseRef };
    }

    // 4. Handle `Company Card → QBO` (`RCPT_CORP_<REF>` / `/corp <REF>`)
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
            `Worker: ${displayWorker} | Merchant: ${entry.vendorName}${entry.cardLast4 ? ` | Card *${entry.cardLast4}` : ''}` +
            (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '')
          )
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendMsg(
        dispatchTarget,
        `🏢 *Archived $0.00 OCR Slip (#${entry.expenseRef})*\n` +
        `• *Worker / Store:* ${displayWorker} — ${entry.vendorName}${entry.cardLast4 ? ` (Card *${entry.cardLast4})` : ''}\n` +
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
        workerName: displayWorker,
        siteRecord: null
      }).catch(() => null);
    }

    if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
      await writer('Daily Assignments', {
        'Status': 'Complete',
        'End Time': new Date().toISOString(),
        'Notes': (
          `[COMPANY CARD RECEIPT -> QBO #${entry.expenseRef}] ${displayWorker}: $${entryTotal.toFixed(2)} CAD at ${entry.vendorName} (${qboOutcome.statusText}). Excluded from personal reimbursement.` +
          (entry.signedReceiptUrl ? `\nVault: ${entry.signedReceiptUrl}` : '')
        )
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    // Apply Travel Float drawdown ONLY when invoked via typed `/corp <REF>` command (since interactive `RCPT_CORP_` button taps run drawdown in `server.js`)
    let floatDrawdownLine = '';
    if (invokedViaTypedCommand && typeof activeCfg?.applyReceiptDrawdownToWorkerFloat === 'function') {
      const verifiedCards = getVerifiedCompanyCardsList(activeCfg);
      const card4 = String(entry.cardLast4 || '').replace(/\D/g, '').slice(-4);
      if (!(card4 && verifiedCards.includes(card4))) {
        const drawdown = await activeCfg.applyReceiptDrawdownToWorkerFloat(
          activeCfg,
          entry.workerRecord || null,
          entry.workerPhone || '',
          entryTotal,
          entry.vendorName
        ).catch(() => null);
        if (drawdown) {
          floatDrawdownLine =
            `\n• *Travel Float Deducted:* -$${Number(drawdown.appliedToFloat).toFixed(2)} CAD → Remaining: *$${Number(drawdown.remainingCad).toFixed(2)} CAD*` +
            (drawdown.excessOverFloat > 0 ? ` _(+$${Number(drawdown.excessOverFloat).toFixed(2)} excess owed)_` : '');
        }
      }
    }

    const corpHeader = qboOutcome.ok
      ? `🏢 *Company Card / Float Receipt Routed (#${entry.expenseRef})*`
      : `⚠️ *Company Card / Float Receipt Logged — QBO Sync Skipped (#${entry.expenseRef})*`;

    await sendMsg(
      dispatchTarget,
      `${corpHeader}\n` +
      `• *Merchant:* ${entry.vendorName} ($${entryTotal.toFixed(2)} CAD)\n` +
      `• *Worker Payout:* Excluded ($0.00 personal reimbursement)` +
      floatDrawdownLine +
      (corpToolReg?.registered ? `\n• *Equipment Registry:* Added *${corpToolReg.assetTitle}*` : '') +
      `\n• *QuickBooks:* ${qboOutcome.statusText}${qboOutcome.accountName ? ` (_${qboOutcome.accountName}_)` : ''}`
    );

    return { ok: qboOutcome.ok, mode: 'COMPANY_CARD', receiptId: entry.receiptId, expenseRef: entry.expenseRef, qboOutcome };
  } catch (err) {
    console.error('[handleReceiptDecision Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Error processing receipt decision: ${err.message}`);
    return null;
  }
}

function pruneExpiredPayoutBatches() {
  const now = Date.now();
  for (const [batchId, entry] of pendingPayoutBatches.entries()) {
    if (!entry || (now - (entry.createdAt || 0) > PAYOUT_BATCH_TTL_MS)) {
      pendingPayoutBatches.delete(batchId);
    }
  }
  for (const [reqId, req] of pendingLoanIssuanceRequests.entries()) {
    if (!req || (now - (req.createdAtMs || 0) > LOAN_STAGE_HOLD_TTL_MS)) {
      pendingLoanIssuanceRequests.delete(reqId);
    }
  }
}
// === END OF FINANCE.JS CHUNK 7 OF 10 ===
// === START OF FINANCE.JS CHUNK 8 OF 10 ===
// ====================================================================
// 3F. CRA T5018 `SUBCONTRACTORS` QBO BILL ENGINE (WITH 0% LOAN DEDUCTION LINE),
//     SAME-VENUE COURT PROGRESS STRIP & COURT REBINDER, 1-CARD-PER-WORKER
//     COURT / WEEKLY HOURS / BONUS STAGING (`Payroll`-PILL UNIFIED)
// ====================================================================

/**
 * Creates or idempotently resolves a QuickBooks Online Supplier Bill (`POST /bill` — V6.5.8):
 * - Fiscal Year-End `America/Toronto` `TxnDate` Lock (zero post-7PM EST Dec 31 UTC rollover).
 * - CRA T5018 `Subcontractors` Account Priority (`isSubcontractorLabor: true`, plus optional
 *   `isFabricationOnlyWorker` sub-account detection for Orillia welders).
 * - Symmetrical Intuit Error `6240` Vendor Collision Resolution (`"<Name> (Contractor)"`) &
 *   `Alexia Valencia` QBO Vendor preservation for `+14375595098`.
 * - Separate 2nd Line for 100% Gross Out-of-Pocket Expense Reimbursements (`Tools and Supplies` / `Travel Costs`).
 * - Separate 3rd Negative Line (`-cleanLoanDeduct`) against `Subcontractor Advances` (`Other Current Asset`,
 *   or `Prepaid Expenses` fallback) whenever a `5%` / `10%` / `15%` interest-free loan repayment is selected,
 *   keeping gross T5018 `Subcontractors` labor intact while matching net Bill `TotalAmt` to the e-Transfer!
 * - 90-Day Sliding `DocNumber` Deduplication Window (`QBO_DOCNUMBER_LOOKBACK_DAYS = 90`).
 */
async function createQboVendorBill(config, {
  vendorName,
  workerPhone = null,
  amount,
  subtotal = null,
  reimbursement = 0,
  reimbursementDescription = '',
  reimbursementCategoryHint = 'Tools and Supplies',
  loanDeduction = 0,
  loanDeductionDescription = '',
  hstNumber = null,
  hstAmount = 0,
  description,
  memo = '',
  txnDate = null,
  docNumber = null,
  isFabricationOnlyWorker = false,
  interacAlreadySent = false,
  interacSentAmountCad = null
}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    const cleanHst = normalizeHstNumber(hstNumber);
    const hasHst = Boolean(cleanHst);
    const cleanReimb = Number(Math.max(0, parseCommaSafeCurrency(reimbursement)).toFixed(2));
    const rawLoanDed = Number(Math.max(0, parseCommaSafeCurrency(loanDeduction)).toFixed(2));
    const cleanSubtotal = (subtotal !== null && subtotal !== undefined)
      ? Number(Math.max(0, parseCommaSafeCurrency(subtotal)).toFixed(2))
      : Number(Math.max(0, parseCommaSafeCurrency(amount) + rawLoanDed - cleanReimb).toFixed(2));

    const cleanHstAmount = (hasHst && cleanSubtotal > 0)
      ? Number((parseCommaSafeCurrency(hstAmount) > 0 ? parseCommaSafeCurrency(hstAmount) : cleanSubtotal * ONTARIO_HST_RATE).toFixed(2))
      : 0;
    const grossTotal = Number((cleanSubtotal + cleanHstAmount + cleanReimb).toFixed(2));
    const cleanLoanDeduct = Number(Math.min(grossTotal, rawLoanDed).toFixed(2));
    const expectedTotal = Number(Math.max(0, grossTotal - cleanLoanDeduct).toFixed(2));

    if (!vendorName || grossTotal <= 0) {
      return { ok: false, error: 'Invalid vendor name or zero gross bill amount' };
    }

    const vendorRef = await findOrCreateQboVendor(activeCfg, vendorName, workerPhone, cleanHst);
    if (!vendorRef || !vendorRef.value) {
      const vendorFault = getLastQboFaultSummary();
      return {
        ok: false,
        error: `Could not resolve or create QBO Supplier "${vendorName}"${vendorFault ? ` (${vendorFault})` : ''}`
      };
    }

    const laborAccount = await resolveQboExpenseAccount(activeCfg, 'Subcontractors', description, {
      isSubcontractorLabor: true,
      isFabricationOnlyWorker: Boolean(isFabricationOnlyWorker)
    });
    const reimbAccount = cleanReimb > 0
      ? await resolveQboExpenseAccount(activeCfg, reimbursementCategoryHint, reimbursementDescription || 'Out-of-pocket receipt reimbursement')
      : laborAccount;
    const loanAdvanceAccount = cleanLoanDeduct > 0
      ? await resolveQboLoanAdvanceAccount(activeCfg)
      : null;

    const laborTaxCodeRef = await resolveQboTaxCode(activeCfg, hasHst);
    const exemptTaxCodeRef = await resolveQboTaxCode(activeCfg, false);
    const effectiveDate = (txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(txnDate)))
      ? String(txnDate)
      : getTorontoFinanceDateIso();
    const slidingCutoffIso = getTorontoFinanceDateOffsetIso(-QBO_DOCNUMBER_LOOKBACK_DAYS, effectiveDate);
    let cleanDocNum = docNumber ? String(docNumber).trim().slice(0, 21) : null;

    const hstMemoSuffix = (hasHst && cleanSubtotal > 0)
      ? ` | CRA HST #: ${cleanHst} (13% HST: $${cleanHstAmount.toFixed(2)})`
      : ' | HST: Not Registered / Exempt';
    const reimbMemoSuffix = cleanReimb > 0
      ? ` | Out-of-Pocket Receipts (100% Gross Incl. HST): $${cleanReimb.toFixed(2)}`
      : '';
    const loanMemoSuffix = cleanLoanDeduct > 0
      ? ` | Less 0% Advance Repayment: -$${cleanLoanDeduct.toFixed(2)} (${loanAdvanceAccount?.name || 'Advance Offset'}; Gross: $${grossTotal.toFixed(2)} -> Net Payable: $${expectedTotal.toFixed(2)})`
      : '';
    const sentAmtNum = parseCommaSafeCurrency(interacSentAmountCad);
    const settlementMemoSuffix = interacAlreadySent
      ? (sentAmtNum > 0
          ? ` | Settlement: Interac e-Transfer Already Sent ($${sentAmtNum.toFixed(2)} CAD)`
          : ' | Settlement: Interac e-Transfer Already Sent')
      : '';
    const finalMemo = `${memo || description}${hstMemoSuffix}${reimbMemoSuffix}${loanMemoSuffix}${settlementMemoSuffix}`.slice(0, 3950);

    if (cleanDocNum) {
      const escapedDoc = cleanDocNum.replace(/'/g, "\\'");
      const dupCheck = await qboApiRequest(
        activeCfg,
        `select Id, DocNumber, TotalAmt, TxnDate from Bill where VendorRef = '${vendorRef.value}' and DocNumber = '${escapedDoc}' orderby TxnDate desc MAXRESULTS 5`
      );
      const matchingBills = Array.isArray(dupCheck?.QueryResponse?.Bill) ? dupCheck.QueryResponse.Bill : [];

      // 1. Check 90-day sliding window first (idempotent retry across year-end cutover)
      const recentIdempotentBill = matchingBills.find(b => {
        const bDate = String(b?.TxnDate || '');
        const bTotal = Number(parseFloat(b?.TotalAmt || 0).toFixed(2));
        const within90d = !bDate || bDate >= slidingCutoffIso;
        return within90d && (Math.abs(bTotal - expectedTotal) <= 0.02 || Math.abs(bTotal - grossTotal) <= 0.02);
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
          loanDeduction: cleanLoanDeduct,
          grossAmount: grossTotal,
          hstNumber: cleanHst,
          hstAmount: cleanHstAmount,
          amount: existingTotal || expectedTotal,
          txnDate: recentIdempotentBill.TxnDate || effectiveDate,
          accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name,
          loanAccountName: loanAdvanceAccount?.name || null
        };
      }

      // 2. Suffix cleanly if `cleanDocNum` is occupied by a distinct same-day draw or >90d prior-year MMDD bill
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
            return (!bDate || bDate >= slidingCutoffIso) && (Math.abs(bTotal - expectedTotal) <= 0.02 || Math.abs(bTotal - grossTotal) <= 0.02);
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
              loanDeduction: cleanLoanDeduct,
              grossAmount: grossTotal,
              hstNumber: cleanHst,
              hstAmount: cleanHstAmount,
              amount: existingTotal || expectedTotal,
              txnDate: candIdem.TxnDate || effectiveDate,
              accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name,
              loanAccountName: loanAdvanceAccount?.name || null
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

    if (cleanLoanDeduct > 0 && loanAdvanceAccount) {
      billLines.push({
        Id: String(billLines.length + 1),
        Amount: Number((-cleanLoanDeduct).toFixed(2)),
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: sanitizeUtf8MojibakeText(
          loanDeductionDescription || `Interest-Free Personal Advance Repayment (-$${cleanLoanDeduct.toFixed(2)} CAD)`
        ),
        AccountBasedExpenseLineDetail: {
          AccountRef: { value: String(loanAdvanceAccount.value), name: loanAdvanceAccount.name },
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
      if (cleanLoanDeduct > 0 && loanAdvanceAccount) {
        fallbackLines.push({
          Id: String(fallbackLines.length + 1),
          Amount: Number((-cleanLoanDeduct).toFixed(2)),
          DetailType: 'AccountBasedExpenseLineDetail',
          Description: sanitizeUtf8MojibakeText(
            loanDeductionDescription || `Interest-Free Personal Advance Repayment (-$${cleanLoanDeduct.toFixed(2)} CAD)`
          ),
          AccountBasedExpenseLineDetail: {
            AccountRef: { value: String(loanAdvanceAccount.value), name: loanAdvanceAccount.name }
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

    // Defensive 3rd fallback if a QBO company file rejects negative offset lines on a Bill
    if ((!res || !res.Bill) && cleanLoanDeduct > 0 && expectedTotal > 0) {
      const netFallbackPayload = {
        VendorRef: {
          value: String(vendorRef.value),
          name: vendorRef.name
        },
        TxnDate: effectiveDate,
        PrivateNote: finalMemo,
        Line: [{
          Id: '1',
          Amount: expectedTotal,
          DetailType: 'AccountBasedExpenseLineDetail',
          Description: sanitizeUtf8MojibakeText(
            `${description} [Gross $${grossTotal.toFixed(2)} less -$${cleanLoanDeduct.toFixed(2)} 0% Advance Repayment]`
          ),
          AccountBasedExpenseLineDetail: {
            AccountRef: laborAccount
          }
        }]
      };
      if (cleanDocNum) netFallbackPayload.DocNumber = cleanDocNum;
      res = await qboApiRequest(activeCfg, '/bill', 'POST', netFallbackPayload);
    }

    if (res && res.Bill) {
      recordFinanceMetric('admin_hours_eliminated', 1);
      const postedTotal = res.Bill.TotalAmt !== undefined
        ? Number(parseFloat(res.Bill.TotalAmt).toFixed(2))
        : expectedTotal;
      return {
        ok: true,
        alreadyExisted: false,
        billId: String(res.Bill.Id),
        docNumber: res.Bill.DocNumber || String(res.Bill.Id),
        vendorName: vendorRef.name,
        subtotal: cleanSubtotal,
        reimbursement: cleanReimb,
        loanDeduction: cleanLoanDeduct,
        grossAmount: grossTotal,
        hstNumber: cleanHst,
        hstAmount: cleanHstAmount,
        amount: postedTotal,
        txnDate: res.Bill.TxnDate || effectiveDate,
        accountName: cleanSubtotal > 0 ? laborAccount.name : reimbAccount.name,
        loanAccountName: loanAdvanceAccount?.name || null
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
  const rateBasis = item.rateBasis
    ? item.rateBasis
    : (item.hours && item.hourlyRate
        ? `${item.hours} hrs @ $${Number(item.hourlyRate).toFixed(2)}/hr`
        : (item.payTier ? `Flat Rate (${item.payTier})` : 'Approved Rate'));

  const displayWorkerName = resolveWorkerDisplayName(
    item.workerPhone ? { fields: { 'WhatsApp Number': item.workerPhone, 'Full Name': item.workerName || '' } } : null,
    item.workerName || billResult?.vendorName || 'Contractor'
  );
  const resolvedVendorName = sanitizeUtf8MojibakeText(String(billResult?.vendorName || item.vendorName || displayWorkerName || 'Contractor').trim());
  const resolvedDocNumber = String(billResult?.docNumber || item.docNumber || billResult?.billId || 'Voucher').trim();
  const hasConfirmedQbo = isConfirmedQboNumericBillId(billResult?.billId);

  const safeVendorSlug = displayWorkerName
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26) || 'Contractor';
  const safeDocSlug = resolvedDocNumber.replace(/[^A-Za-z0-9_-]+/g, '') || 'Voucher';
  const isBonus = Boolean(item.isBonusVoucher || batchContext?.type === 'BONUS_PAYOUT' || /^BONUS[-_]/i.test(resolvedDocNumber));
  const fileName = `${isBonus ? 'BonusVoucher' : 'Invoice'}_${safeVendorSlug}_${safeDocSlug}.pdf`;

  const effectiveLoanDeduct = Number(parseCommaSafeCurrency(billResult?.loanDeduction ?? item.loanDeduction ?? 0));
  const effectiveNetTotal = Number(parseCommaSafeCurrency(billResult?.amount ?? item.amount ?? 0));
  const effectiveHstNumber = billResult?.hstNumber || item.hstNumber || null;
  const effectiveHstAmount = Number(parseCommaSafeCurrency(billResult?.hstAmount ?? item.hstAmount ?? 0));
  const effectiveReimb = Number(parseCommaSafeCurrency(billResult?.reimbursement ?? item.reimbursement ?? 0));
  const effectiveSubtotal = Number(parseCommaSafeCurrency(
    billResult?.subtotal ?? item.subtotal ?? Math.max(0, effectiveNetTotal + effectiveLoanDeduct - effectiveHstAmount - effectiveReimb)
  ));
  const effectiveGrossTotal = Number((effectiveSubtotal + effectiveHstAmount + effectiveReimb).toFixed(2));
  const qboAccountLabel = billResult?.accountName || 'Subcontractors';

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
      workerName: displayWorkerName,
      workerPhone: item.workerPhone,
      hstNumber: effectiveHstNumber,
      siteOrContext: batchContext?.siteName || 'Bounce Padel Operations',
      description: item.description,
      rateBasis,
      subtotalCad: effectiveSubtotal,
      hstAmountCad: effectiveHstAmount,
      reimbursementCad: effectiveReimb,
      reimbursementSummary: item.reimbursementDescription || '',
      loanDeductionCad: effectiveLoanDeduct,
      loanDeductionRateLabel: item.loanDeductionLabel || '',
      loanPriorBalanceCad: item.loanPriorBalanceCad ?? null,
      loanRemainingBalanceCad: item.loanRemainingBalanceCad ?? null,
      isBonusVoucher: isBonus,
      qboAccountLabel,
      interacAlreadySent,
      interacSentAmountCad,
      isAmended,
      amountCad: effectiveNetTotal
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
    workerName: displayWorkerName,
    docNumber: resolvedDocNumber,
    description: item.description,
    amountCad: effectiveNetTotal,
    grossApprovedCad: effectiveGrossTotal,
    hstNumber: effectiveHstNumber,
    hstAmountCad: effectiveHstAmount,
    reimbursementCad: effectiveReimb,
    loanDeductionCad: effectiveLoanDeduct,
    loanDeductionLabel: item.loanDeductionLabel || '',
    loanRemainingBalanceCad: item.loanRemainingBalanceCad ?? null,
    isBonusVoucher: isBonus,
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
          ? `📎 *PAYROLL COPY (${displayWorkerName} >24h Window)*${qboSkipNote}\nTitan sent their Vault PDF link via Utility template & queued the PDF to auto-drop when they reply (backup copy attached here):\n\n${captionText}`
          : `📎 *PAYROLL COPY (Contractor 24h Window Closed)*${qboSkipNote}\nForward this PDF voucher to *${displayWorkerName}*${interacAlreadySent ? '' : ' alongside your e-Transfer'}:\n\n${captionText}`)
      : (isAmended
          ? `📎 *AMENDED PDF TAX VOUCHER COPY (#${resolvedDocNumber})*\n${displayWorkerName} — *$${effectiveNetTotal.toFixed(2)} CAD* (incl. $${effectiveHstAmount.toFixed(2)} HST)`
          : `📎 *PAYROLL VOUCHER COPY (#${resolvedDocNumber} — QBO Sync Skipped)*\n${displayWorkerName} — *$${effectiveNetTotal.toFixed(2)} CAD*${qboSkipNote}`);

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

// ====================================================================
// 3G. SAME-VENUE COURT PROGRESS STRIP, COMPACT COURT REBINDER &
//     LOAN-AWARE (`5%` / `10%` / `SKIP`) PAYROLL CARD BUILDER
// ====================================================================

function deriveFinanceVenueStem(siteRecordOrName) {
  if (!siteRecordOrName) return '';
  if (typeof siteRecordOrName === 'object' && siteRecordOrName.fields) {
    const parentCol = String(siteRecordOrName.fields['Parent Venue / Complex'] || '').trim();
    if (parentCol) return sanitizeUtf8MojibakeText(parentCol);
  }
  const rawName = typeof siteRecordOrName === 'string'
    ? siteRecordOrName
    : String(siteRecordOrName?.fields?.['Site Name'] || '');
  const stripped = sanitizeUtf8MojibakeText(rawName)
    .replace(/\s*[-–—]?\s*\b(?:court|ct\.?|pista|cancha|terrain)\s*#?\s*(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b.*$/i, '')
    .replace(/\s+#?\d{1,2}$/i, '')
    .trim();
  return stripped.length >= 3 ? stripped : sanitizeUtf8MojibakeText(rawName).trim();
}

function extractCompactCourtIndexLabel(siteName = '', fallbackIdx = 1) {
  const clean = String(siteName || '').trim();
  const m = clean.match(/\b(?:court|ct\.?)\s*#?\s*(\d{1,2}|[A-Z])\b/i) || clean.match(/\s#?(\d{1,2})$/);
  return m && m[1] ? `Ct${m[1]}` : `Ct${fallbackIdx}`;
}

function extractCompactGateFractionBadge(siteRecord) {
  const f = siteRecord?.fields || {};
  const gateStr = String(f['Current Gate'] || '').trim();
  const ratioHit = gateStr.match(/(\d+)\s*\/\s*(\d+)/);
  if (ratioHit) {
    return `${ratioHit[1]}/${ratioHit[2]}`;
  }
  const statusUpper = String(f['Site Status'] || '').trim().toUpperCase();
  if (statusUpper === 'OPEN_FOR_PLAY' || statusUpper === 'COMPLETE') {
    return '8/8';
  }
  const rawComp = f['Completion %'];
  if (typeof rawComp === 'number' && rawComp > 0) {
    const pct = rawComp <= 1 ? Math.round(rawComp * 100) : Math.round(rawComp);
    return `${pct}%`;
  }
  if (typeof rawComp === 'string' && rawComp.trim() && rawComp.trim() !== '0%') {
    return rawComp.trim();
  }
  return '0/8';
}

/**
 * Builds a 1-line Same-Venue Gate Progress Strip from `memoryCache.sites`
 * (e.g. `📊 *The Pad Sweeps:* Ct1:5/8 • Ct2:4/8 • Ct3:1/8 • Ct4:0/8 • Ct5:1/8 • *Ct6:1/8*`)
 * so when Edison asks to be paid on Court 6 (`1/8`), the `Payroll` pill holder immediately
 * sees which sibling courts actually have verified sweeps and can rebind in 1 tap!
 */
async function resolveSameVenueSiblingCourtsAndStrip(config, siteRecordOrName) {
  const activeCfg = captureFinanceConfig(config) || config;
  const venueStem = deriveFinanceVenueStem(siteRecordOrName);
  if (!venueStem || venueStem.length < 3 || /^week\s+(?:ending|field)/i.test(venueStem)) {
    return { venueStem: '', siblings: [], stripLine: '' };
  }

  let allSites = Array.isArray(activeCfg?.memoryCache?.sites) ? activeCfg.memoryCache.sites : [];
  if (allSites.length === 0 && typeof activeCfg?.getCachedSites === 'function') {
    allSites = await activeCfg.getCachedSites(false).catch(() => []);
  }
  if (!Array.isArray(allSites) || allSites.length === 0) {
    return { venueStem, siblings: [], stripLine: '' };
  }

  const stemLower = venueStem.toLowerCase();
  const siblings = allSites
    .filter(s => {
      if (!s?.id || !s?.fields) return false;
      if (typeof activeCfg?.isArchivedOrLostSite === 'function' && activeCfg.isArchivedOrLostSite(s)) return false;
      const sName = String(s.fields['Site Name'] || '').trim();
      if (!sName) return false;
      const sStem = deriveFinanceVenueStem(s).toLowerCase();
      return sStem === stemLower;
    })
    .sort((a, b) => {
      const aNum = parseInt((String(a.fields['Site Name'] || '').match(/(\d{1,2})\s*$/) || [])[1] || '99', 10);
      const bNum = parseInt((String(b.fields['Site Name'] || '').match(/(\d{1,2})\s*$/) || [])[1] || '99', 10);
      if (aNum !== bNum) return aNum - bNum;
      return String(a.fields['Site Name'] || '').localeCompare(String(b.fields['Site Name'] || ''));
    });

  if (siblings.length <= 1) {
    return { venueStem, siblings, stripLine: '' };
  }

  const currentNameLower = String(
    typeof siteRecordOrName === 'string'
      ? siteRecordOrName
      : (siteRecordOrName?.fields?.['Site Name'] || '')
  ).trim().toLowerCase();

  const badges = siblings.slice(0, 10).map((s, idx) => {
    const sName = String(s.fields['Site Name'] || '').trim();
    const ctTag = extractCompactCourtIndexLabel(sName, idx + 1);
    const frac = extractCompactGateFractionBadge(s);
    const isCurrent = sName.toLowerCase() === currentNameLower;
    return isCurrent ? `*${ctTag}:${frac}*` : `${ctTag}:${frac}`;
  });

  return {
    venueStem,
    siblings,
    stripLine: `📊 *${venueStem} Sweeps:* ${badges.join(' • ')}`
  };
}

/**
 * Builds the `Payroll`-Pill Approval Card & Context-Aware 3-Button Layout for any staged
 * Court Install, Turf Install, Weekly Hours, or Contractor Bonus batch (`buildPayoutBatchApprovalCardAndButtons`):
 * - If the contractor has an open 0%-interest loan (`activeLoan.remainingCad > 0`, e.g., Alexis `$2,700.00`),
 *   surfaces **`5% Loan (-$X)`** | **`10% Loan (-$Y)`** | **`Skip Loan (Pay Full)`** right on the card!
 * - Otherwise, if same-venue sibling courts exist (e.g., `The Pad Court 1–6`), surfaces
 *   **`Post Bill to QBO`** | **`🔄 Change Court`** | **`Hold / Skip`** alongside the 1-line Venue Sweep Strip!
 */
async function buildPayoutBatchApprovalCardAndButtons(config, batch, item, opts = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const displayWorker = resolveWorkerDisplayName(
    item.workerPhone ? { fields: { 'WhatsApp Number': item.workerPhone, 'Full Name': item.workerName || '' } } : null,
    item.workerName
  );
  const isBonus = Boolean(item.isBonusVoucher || batch.type === 'BONUS_PAYOUT');
  const isWeeklyHours = batch.type === 'WEEKLY_HOURS';

  const venueInfo = (!isWeeklyHours && batch.siteName)
    ? await resolveSameVenueSiblingCourtsAndStrip(activeCfg, batch.siteRecord || batch.siteName)
    : { venueStem: '', siblings: [], stripLine: '' };

  const activeLoan = getActiveLoanForWorker(activeCfg, null, displayWorker, item.workerPhone);
  const grossBeforeLoan = Number(parseCommaSafeCurrency(item.grossApprovedAmount ?? item.amount ?? 0));
  const loanTiers = activeLoan ? computeLoanRepaymentTiersForPayout(activeLoan, grossBeforeLoan) : null;

  const hstBlock = item.hstNumber
    ? `\n🍁 *13% Contractor HST (${item.hstNumber}):* $${Number(item.hstAmount || 0).toFixed(2)} CAD`
    : `\n🧾 *HST:* $0.00 (Not Registered)`;

  const reimbList = Array.isArray(item.bundledReceipts) ? item.bundledReceipts : [];
  const reimbBlock = Number(item.reimbursement || 0) > 0
    ? `\n🧾 *Out-of-Pocket Receipts (${reimbList.length} — 100% Incl. HST):* $${Number(item.reimbursement).toFixed(2)} CAD` +
      (reimbList.length > 0
        ? '\n' + reimbList.map(r => `  • #${r.expenseRef} ${r.vendorName}: $${Number(r.totalAmount || 0).toFixed(2)}`).join('\n')
        : '')
    : '';

  const venueStripBlock = venueInfo.stripLine ? `\n${venueInfo.stripLine}` : '';
  const interacBlock = item.interacAlreadySent
    ? `\n🔒 *Interac Settlement:* Already Sent — _Scotiabank re-pay prompt suppressed_`
    : '';

  let loanCardBlock = '';
  if (loanTiers) {
    loanCardBlock =
      `\n🏦 *Open 0% Advance:* *$${loanTiers.priorBalanceCad.toFixed(2)} CAD*\n` +
      `  • *5%:* -$${loanTiers.tier5.deductCad.toFixed(2)} → Net e-Transfer *$${loanTiers.tier5.netPayoutCad.toFixed(2)}* _(Rem $${loanTiers.tier5.remainingAfterCad.toFixed(2)})_\n` +
      `  • *10%:* -$${loanTiers.tier10.deductCad.toFixed(2)} → Net e-Transfer *$${loanTiers.tier10.netPayoutCad.toFixed(2)}* _(Rem $${loanTiers.tier10.remainingAfterCad.toFixed(2)})_`;
  }

  let headerTitle = '💸 *TITAN OS | INDIVIDUAL COURT PAYOUT APPROVAL*';
  if (isBonus) headerTitle = '🎁 *TITAN OS | CONTRACTOR BONUS APPROVAL*';
  else if (isWeeklyHours) headerTitle = '⏱️ *TITAN OS | WEEKLY HOURS → QBO BILL*';

  const badge = item.isLeadCloser
    ? '🏁 Lead Sweep'
    : (item.pinDays ? `📍 ${item.pinDays}d Pins` : (item.payTier || (isBonus ? 'Bonus' : 'Hourly')));

  const extraNoteLines = opts.extraDetailLines ? `\n${opts.extraDetailLines}` : '';
  const rebindHintFooter = venueInfo.siblings.length > 1
    ? `\n_Wrong court? ${loanTiers ? `Reply \`Rebind ${batch.batchId} Court #\`` : 'Tap 🔄 Change Court'} to pay on a sibling court._`
    : '';
  const loan15Footer = loanTiers
    ? `\n_Or reply \`15% ${batch.batchId}\` (-$${loanTiers.tier15.deductCad.toFixed(2)}) or \`Hold ${batch.batchId}\`._`
    : '';

  const cardText = sanitizeUtf8MojibakeText(
    `${headerTitle}\n` +
    `──────────────────────────────\n` +
    `🆔 *Batch:* \`${batch.batchId}\` • *Account:* \`Subcontractors\`\n` +
    `🏟️ *Context:* *${batch.siteName}*${venueStripBlock}\n` +
    `👤 *Operative:* *${displayWorker}* → _${item.vendorName}_ (${badge})${extraNoteLines}\n` +
    `──────────────────────────────\n` +
    `💵 *${isBonus ? 'Bonus' : 'Labor'} Subtotal:* $${Number(item.subtotal || 0).toFixed(2)} CAD${hstBlock}${reimbBlock}${interacBlock}\n` +
    `💰 *Gross QBO Bill:* *$${grossBeforeLoan.toFixed(2)} CAD*${loanCardBlock}\n` +
    `──────────────────────────────` +
    (loanTiers
      ? `\nTap *5%*, *10%*, or *Skip Loan* below to post to QBO & send PDF voucher:${loan15Footer}${rebindHintFooter}`
      : `\nTap below to post ${displayWorker}'s Supplier Bill to QBO & send PDF tax voucher.${rebindHintFooter}`)
  );

  let buttons = [];
  if (loanTiers) {
    buttons = [
      { id: `QBO_POST_LOAN5_${batch.batchId}`, title: loanTiers.tier5.buttonTitle },
      { id: `QBO_POST_LOAN10_${batch.batchId}`, title: loanTiers.tier10.buttonTitle },
      { id: `QBO_POST_BILLS_${batch.batchId}`, title: 'Skip Loan (Pay Full)' }
    ];
  } else if (venueInfo.siblings.length > 1) {
    buttons = [
      { id: `QBO_POST_BILLS_${batch.batchId}`, title: 'Post Bill to QBO' },
      { id: `QBO_REBIND_MENU_${batch.batchId}`, title: '🔄 Change Court' },
      { id: `QBO_SKIP_BILLS_${batch.batchId}`, title: 'Hold / Skip' }
    ];
  } else {
    buttons = [
      { id: `QBO_POST_BILLS_${batch.batchId}`, title: isBonus ? 'Post Bonus Bill' : 'Post Bill to QBO' },
      { id: `QBO_SKIP_BILLS_${batch.batchId}`, title: 'Hold / Skip' }
    ];
  }

  return { cardText, buttons, loanTiers, venueInfo };
}

/**
 * Compact Same-Venue Court Switcher & Inline Rebinder (`rebindStagedPayoutBatchCourt` — V6.5.8):
 * Lets the `Payroll` pill holder switch a staged payout batch from e.g. `The Pad Court 6` (`1/8`)
 * to `The Pad Court 1` (`5/8`) or `The Pad Court 4` via:
 *  - 1-tap `QBO_REBIND_MENU_<batchId>` -> opens a compact WhatsApp list/buttons of ONLY that venue's
 *    sibling courts (never all 120 sites!).
 *  - 1-tap `QBO_REBIND_SET_<batchId>_<siteId>` or typed `Rebind <batchId> The Pad Court 4` -> updates
 *    the batch's `siteId`, `siteName`, `description`, and `docNumber`, persists to Airtable, and
 *    re-sends the updated approval card!
 */
async function rebindStagedPayoutBatchCourt(
  config,
  batchIdOrButtonId,
  newSiteHintOrId = '',
  dispatchTarget = '',
  rawSendWhatsAppMessage = null,
  rawSendWhatsAppButtons = null,
  airtableWriteWithAutoDrop = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, rawSendWhatsAppMessage, rawSendWhatsAppButtons);

  try {
    pruneExpiredPayoutBatches();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendMsg(dispatchTarget, `🔒 *Payroll Access Restricted*\nRebinding payout courts requires the *Payroll* role pill.`);
      return null;
    }

    const rawToken = String(batchIdOrButtonId || '').trim();
    let batchId = rawToken;
    let targetHint = String(newSiteHintOrId || '').trim();
    let isMenuRequest = false;

    if (/^QBO_REBIND_MENU_/i.test(rawToken)) {
      isMenuRequest = true;
      batchId = rawToken.replace(/^QBO_REBIND_MENU_/i, '').trim();
    } else if (/^QBO_REBIND_SET_/i.test(rawToken)) {
      const rest = rawToken.replace(/^QBO_REBIND_SET_/i, '').trim();
      const recIdx = rest.lastIndexOf('_rec');
      if (recIdx > 0) {
        batchId = rest.slice(0, recIdx).trim();
        targetHint = rest.slice(recIdx + 1).trim();
      }
    }

    let batch = pendingPayoutBatches.get(batchId);
    if (!batch) {
      await hydratePendingPayoutBatchesFromAirtable(activeCfg);
      batch = pendingPayoutBatches.get(batchId);
    }
    if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) {
      await sendMsg(dispatchTarget, `⚠️ Staged payout batch *#${batchId}* was already processed or expired.`);
      return null;
    }

    let allSites = Array.isArray(activeCfg?.memoryCache?.sites) ? activeCfg.memoryCache.sites : [];
    if (allSites.length === 0 && typeof activeCfg?.getCachedSites === 'function') {
      allSites = await activeCfg.getCachedSites(false).catch(() => []);
    }

    const venueInfo = await resolveSameVenueSiblingCourtsAndStrip(activeCfg, batch.siteName);

    // 1. Render Compact Same-Venue Court Picker (Buttons for <=3 siblings, Interactive List Drawer for 4..10)
    if (isMenuRequest || !targetHint) {
      const choices = venueInfo.siblings.filter(
        s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() !== String(batch.siteName || '').trim().toLowerCase()
      );
      if (choices.length === 0) {
        await sendMsg(
          dispatchTarget,
          `🏟️ Reply \`Rebind ${batch.batchId} <Court Name>\` to move *${batch.items[0]?.workerName || 'this payout'}* to another court.`
        );
        return { ok: true, mode: 'TEXT_PROMPT' };
      }

      const menuBody =
        `🔄 *SWITCH PAYOUT COURT (\`${batch.batchId}\`)*\n` +
        `Currently bound to *${batch.siteName}* for *${resolveWorkerDisplayName(null, batch.items[0]?.workerName)}*.\n` +
        (venueInfo.stripLine ? `${venueInfo.stripLine}\n` : '') +
        `Select the sibling court to pay against:`;

      if (choices.length <= 3) {
        const btns = choices.map(s => {
          const sName = String(s.fields?.['Site Name'] || '').trim();
          const frac = extractCompactGateFractionBadge(s);
          const ctLabel = `${extractCompactCourtIndexLabel(sName)} (${frac})`.slice(0, 20);
          return {
            id: `QBO_REBIND_SET_${batch.batchId}_${s.id}`,
            title: ctLabel
          };
        });
        await sendBtns(dispatchTarget, menuBody, btns);
        return { ok: true, mode: 'BUTTON_PICKER', count: btns.length };
      }

      if (typeof activeCfg?.sendWhatsAppInteractiveList === 'function') {
        const rows = choices.slice(0, 10).map(s => {
          const sName = String(s.fields?.['Site Name'] || '').trim();
          const frac = extractCompactGateFractionBadge(s);
          const gateClean = String(s.fields?.['Current Gate'] || 'No sweep yet').trim().slice(0, 58);
          return {
            id: `QBO_REBIND_SET_${batch.batchId}_${s.id}`,
            title: `${sName} (${frac})`,
            fullTitle: `${sName} (${frac})`,
            description: gateClean
          };
        });
        await activeCfg.sendWhatsAppInteractiveList(
          activeCfg,
          dispatchTarget,
          menuBody,
          'Select Court',
          rows,
          `${venueInfo.venueStem || 'Sibling'} Courts`.slice(0, 24)
        );
        return { ok: true, mode: 'LIST_PICKER', count: rows.length };
      }

      const numbered = choices.map(s => `• *${s.fields?.['Site Name']}* (\`${extractCompactGateFractionBadge(s)}\`)`).join('\n');
      await sendMsg(dispatchTarget, `${menuBody}\n${numbered}\n\nReply \`Rebind ${batch.batchId} <Court Name>\`.`);
      return { ok: true, mode: 'NUMBERED_FALLBACK' };
    }

    // 2. Resolve Selected Target Court (by Airtable `rec...` ID, shorthand `"Court 4"` within same venue, or full court name)
    let matchedSite = null;
    if (/^rec[A-Za-z0-9]{14}$/.test(targetHint)) {
      matchedSite = allSites.find(s => s.id === targetHint) || null;
    }
    if (!matchedSite && /^(?:court|ct\.?)?\s*#?\s*(\d{1,2})$/i.test(targetHint) && venueInfo.siblings.length > 0) {
      const wantedNum = targetHint.replace(/\D/g, '');
      matchedSite = venueInfo.siblings.find(s => {
        const sName = String(s.fields?.['Site Name'] || '').trim();
        const m = sName.match(/(\d{1,2})\s*$/);
        return m && m[1] === wantedNum;
      }) || null;
    }
    if (!matchedSite && typeof activeCfg?.findMatchingSite === 'function') {
      matchedSite = activeCfg.findMatchingSite(allSites, targetHint, null, null, { strictExplicitOnly: true });
    }
    if (!matchedSite) {
      const lowerHint = targetHint.toLowerCase();
      matchedSite = allSites.find(s => String(s?.fields?.['Site Name'] || '').trim().toLowerCase() === lowerHint) ||
                    allSites.find(s => String(s?.fields?.['Site Name'] || '').trim().toLowerCase().includes(lowerHint)) ||
                    null;
    }

    if (!matchedSite) {
      await sendMsg(dispatchTarget, `⚠️ Could not match *"${targetHint}"* to an active court in \`Sites\`.`);
      return null;
    }

    const oldSiteName = batch.siteName || 'Previous Court';
    const newSiteName = sanitizeUtf8MojibakeText(String(matchedSite.fields?.['Site Name'] || targetHint).trim());
    const torontoMmdd = getTorontoFinanceDateIso().slice(5, 10).replace('-', '');

    batch.siteId = matchedSite.id;
    batch.siteName = newSiteName;
    batch.siteRecord = matchedSite;
    batch.venueGroupName = deriveFinanceVenueStem(matchedSite);

    for (const it of batch.items) {
      const dispWorker = resolveWorkerDisplayName(null, it.workerName);
      if (oldSiteName && it.description && it.description.includes(oldSiteName)) {
        it.description = it.description.replace(oldSiteName, newSiteName);
      } else {
        it.description = `${newSiteName} — ${it.description || `Court Installation (${dispWorker})`}`;
      }
      it.docNumber = `${newSiteName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10)}-${dispWorker.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase()}-${torontoMmdd}`.slice(0, 21);
    }

    pendingPayoutBatches.set(batch.batchId, batch);
    await persistStagedPayoutBatchToAirtable(activeCfg, batch, airtableWriteWithAutoDrop);

    const rebuilt = await buildPayoutBatchApprovalCardAndButtons(activeCfg, batch, batch.items[0], {
      extraDetailLines: `🔄 *Court Rebound:* _${oldSiteName}_ → *${newSiteName}*`
    });
    await sendBtns(dispatchTarget, rebuilt.cardText, rebuilt.buttons);
    return { ok: true, mode: 'REBOUND', batchId: batch.batchId, fromSite: oldSiteName, toSite: newSiteName };
  } catch (err) {
    console.error('[rebindStagedPayoutBatchCourt Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Could not rebind payout court: ${err.message}`);
    return null;
  }
}

// ====================================================================
// 3H. COURT INSTALL, WEEKLY HOURS & FIRST-CLASS BONUS STAGING (`Payroll` PILL)
// ====================================================================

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

    await hydrateAllDurableFinanceQueues(activeCfg);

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
      const displayName = resolveWorkerDisplayName(w, f['Full Name'] || 'Installer');
      const qboVendorName = resolveWorkerQboVendorName(w, displayName);
      const payTier = String(f['Pay Tier'] || '').trim();
      const workerPhone = String(f['WhatsApp Number'] || '').trim();
      const workerLanguage = String(f['Language'] || 'English').trim();
      const rawHst = f['HST Number'] || null;

      if (!payTier || payTier === 'N/A' || /hourly/i.test(payTier)) continue;

      let rate = isTurfReplacement
        ? parseCommaSafeCurrency(f['Turf Rate'])
        : parseCommaSafeCurrency(f['Flat Court Rate']);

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
        const workerReceipts = await getStagedReimbursableReceiptsForWorker(activeCfg, w, displayName, workerPhone);
        const reimbTotal = Number(workerReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
        const reimbSummary = workerReceipts.length > 0
          ? `Receipts (${workerReceipts.map(r => `${r.vendorName} $${r.totalAmount.toFixed(2)}`).join(', ')})`
          : '';

        const tax = computeSubcontractorTaxBreakdown(rate, rawHst, reimbTotal, 0);
        const scopeLabel = isTurfReplacement ? 'Turf Replacement' : `Court Installation (${payTier || 'Flat'})`;

        approvedItems.push({
          workerId,
          workerName: displayName,
          vendorName: qboVendorName,
          workerPhone,
          workerLanguage,
          isFabricationOnlyWorker: workerIsFabricationOnlyRole(w),
          payTier,
          pinDays: distinctPinDays,
          isLeadCloser,
          courtUnits: isTurfReplacement ? 0 : 1,
          turfUnits: isTurfReplacement ? 1 : 0,
          subtotal: tax.subtotal,
          reimbursement: tax.reimbursement,
          reimbursementDescription: reimbSummary,
          bundledReceipts: workerReceipts,
          hstNumber: tax.hstNumber,
          hstAmount: tax.hstAmount,
          grossApprovedAmount: tax.grossApprovedAmount,
          loanDeduction: 0,
          amount: tax.totalAmount,
          txnDate: torontoTodayIso,
          description: `${siteName} — ${scopeLabel} (${displayName})`,
          docNumber: `${siteName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10)}-${displayName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase()}-${torontoMmdd}`
        });
      } else {
        recordFinanceMetric('held_payouts_under_3_pins', 1, `${displayName} @ ${siteName} (${distinctPinDays}/3 pins)`);
        reviewWarnings.push(`• *${displayName}* (${payTier}: $${rate.toFixed(0)}) — ⚠️ Held: ${distinctPinDays}/3 location pin days logged`);
      }
    }

    if (approvedItems.length === 0 && reviewWarnings.length === 0) {
      return null;
    }

    const createdBatchIds = [];
    const totalPayout = Number(approvedItems.reduce((sum, i) => sum + i.amount, 0).toFixed(2));
    const totalHst = Number(approvedItems.reduce((sum, i) => sum + (i.hstAmount || 0), 0).toFixed(2));
    const totalReimb = Number(approvedItems.reduce((sum, i) => sum + (i.reimbursement || 0), 0).toFixed(2));
    const baseTs = Date.now().toString(36).toUpperCase();

    for (let idx = 0; idx < approvedItems.length; idx++) {
      const item = approvedItems[idx];
      const workerSlug = item.workerName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || String(idx + 1);
      const batchId = `COURT_${baseTs}_${workerSlug}`;
      createdBatchIds.push(batchId);

      const singleWorkerBatch = {
        batchId,
        type: isTurfReplacement ? 'TURF_PAYOUT' : 'COURT_PAYOUT',
        siteId: site.id || null,
        siteName,
        siteRecord: site,
        venueGroupName: deriveFinanceVenueStem(site),
        items: [item],
        createdAt: Date.now()
      };

      pendingPayoutBatches.set(batchId, singleWorkerBatch);
      await persistStagedPayoutBatchToAirtable(activeCfg, singleWorkerBatch);

      const built = await buildPayoutBatchApprovalCardAndButtons(activeCfg, singleWorkerBatch, item);
      await dispatchCardToPayrollPillApprovers(activeCfg, {
        cardText: built.cardText,
        buttons: built.buttons,
        alertTitle: `Court Payout — ${item.workerName}`,
        alertDetails: `${siteName} ($${item.amount.toFixed(2)} CAD) — reply "Pending" to approve.`,
        requestedBy: item.workerName,
        preloadedWorkers: liveWorkers,
        fallbackExecutivePhone: executivePhone,
        rawSendWhatsAppButtons: sendWhatsAppButtons,
        rawSendWhatsAppMessage: sendWhatsAppMessage
      });
    }

    if (reviewWarnings.length > 0) {
      const heldNotice =
        `⚠️ *TITAN OS | HELD CREW PAYOUTS (${siteName})*\n` +
        `──────────────────────────────\n` +
        `${reviewWarnings.join('\n')}\n` +
        `──────────────────────────────\n` +
        `_Excluded from auto-payout (<3 pin days). Have them send a WhatsApp pay request if a partial share is owed._`;
      for (const approverPhone of targetApprovers) {
        await invokeFinanceTextSend(activeCfg, sendWhatsAppMessage, approverPhone, heldNotice);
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

    await hydrateAllDurableFinanceQueues(activeCfg);

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, [worker]);
    const freshWorker = resolveFreshWorkerRecord(liveWorkers, worker, worker.id) || worker;
    if (isExecutiveNonBillableWorker(freshWorker)) {
      console.log(`[Payroll Guard] Skipped hourly self-billing voucher for non-billable Executive profile "${freshWorker.fields?.['Full Name'] || 'Executive'}".`);
      return null;
    }

    const f = freshWorker.fields || {};
    const workerName = resolveWorkerDisplayName(freshWorker, f['Full Name'] || 'Crew Member');
    const vendorName = resolveWorkerQboVendorName(freshWorker, workerName);
    const workerPhone = String(f['WhatsApp Number'] || '').trim();
    const workerLanguage = resolveWorkerPreferredLanguage(activeCfg, freshWorker, workerPhone);
    const hourlyRate = parseCommaSafeCurrency(f['Hourly Rate']);
    const rawHst = f['HST Number'] || null;
    const isFabOnly = workerIsFabricationOnlyRole(freshWorker);

    const workerReceipts = await getStagedReimbursableReceiptsForWorker(activeCfg, freshWorker, workerName, workerPhone);
    const reimbTotal = Number(workerReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
    const reimbSummary = workerReceipts.length > 0
      ? `Receipts (${workerReceipts.map(r => `${r.vendorName} $${r.totalAmount.toFixed(2)}`).join(', ')})`
      : '';

    if (workerDispatchTarget) {
      const rcptNote = workerReceipts.length > 0
        ? ` (+ ${workerReceipts.length} staged receipt${workerReceipts.length === 1 ? '' : 's'} totaling $${reimbTotal.toFixed(2)})`
        : '';
      let ackText = `✅ *Hours Logged*\nGot it, ${workerName} — *${hours} hrs*${rcptNote} recorded for this week and sent to Payroll.`;
      if (workerLanguage !== 'en' && !/^en/i.test(workerLanguage) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        ackText = await activeCfg.translateTextToTargetLanguage(ackText, workerLanguage).catch(() => ackText);
      }
      await invokeFinanceTextSend(activeCfg, sendWhatsAppMessage, workerDispatchTarget, ackText);
    }

    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg, liveWorkers);
    const targetApprovers = payrollApprovers.length > 0
      ? payrollApprovers
      : (executivePhone ? [normalizeE164Digits(executivePhone)] : []);

    if (targetApprovers.length === 0) return null;

    if (hourlyRate <= 0) {
      const missingRateCard = `⏱️ *WEEKLY HOURS RECEIVED (PAYROLL DESK)*\n👤 *Worker:* ${workerName}\n🕒 *Reported:* ${hours} hrs\n💬 *Message:* "${rawMessage}"\n⚠️ No \`Hourly Rate\` set in Airtable Workers.`;
      for (const approverPhone of targetApprovers) {
        await invokeFinanceTextSend(activeCfg, sendWhatsAppMessage, approverPhone, missingRateCard);
      }
      return null;
    }

    const subtotal = Number((hours * hourlyRate).toFixed(2));
    const tax = computeSubcontractorTaxBreakdown(subtotal, rawHst, reimbTotal, 0);
    const weekEnding = getTorontoFinanceDateIso();
    const workerSlug = workerName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'CREW';
    const batchId = `HRS_${Date.now().toString(36).toUpperCase()}_${workerSlug}`;

    const wtdSnap = typeof activeCfg?.getWorkerWeekToDateApprovedPayoutSummary === 'function'
      ? await activeCfg.getWorkerWeekToDateApprovedPayoutSummary(freshWorker, workerName).catch(() => null)
      : null;

    const extraLines = [
      `🕒 *Reported:* ${hours} hrs @ $${hourlyRate.toFixed(2)}/hr`
    ];
    if (titanLoggedMaintHours !== null && Number.isFinite(Number(titanLoggedMaintHours)) && Number(titanLoggedMaintHours) > 0) {
      const tHrs = Number(Number(titanLoggedMaintHours).toFixed(2));
      const diff = Number((hours - tHrs).toFixed(2));
      extraLines.push(`📊 *Pin-to-Sweep Span:* ${tHrs} hrs (Delta: ${diff >= 0 ? `+${diff}` : diff} hrs)`);
    }
    if (wtdSnap?.summaryLine) {
      extraLines.push(`⚠️ *Already Approved Last 7d:* *${wtdSnap.summaryLine}*`);
    }
    if (rawMessage) {
      extraLines.push(`💬 *Note:* "${sanitizeUtf8MojibakeText(String(rawMessage).slice(0, 90))}"`);
    }

    const billItem = {
      workerId: freshWorker.id,
      workerName,
      vendorName,
      workerPhone,
      workerLanguage,
      isFabricationOnlyWorker: isFabOnly,
      hours,
      hourlyRate,
      rateBasis: `${hours} hrs @ $${hourlyRate.toFixed(2)}/hr`,
      subtotal: tax.subtotal,
      reimbursement: tax.reimbursement,
      reimbursementDescription: reimbSummary,
      bundledReceipts: workerReceipts,
      hstNumber: tax.hstNumber,
      hstAmount: tax.hstAmount,
      grossApprovedAmount: tax.grossApprovedAmount,
      loanDeduction: 0,
      amount: tax.totalAmount,
      txnDate: weekEnding,
      description: `${isFabOnly ? 'Orillia Shop Fabrication Hours' : 'Weekly Hours'} (${weekEnding}): ${hours} hrs @ $${hourlyRate.toFixed(2)}/hr — ${workerName}`,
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

    const built = await buildPayoutBatchApprovalCardAndButtons(activeCfg, hoursBatch, billItem, {
      extraDetailLines: extraLines.join('\n')
    });

    await dispatchCardToPayrollPillApprovers(activeCfg, {
      cardText: built.cardText,
      buttons: built.buttons,
      alertTitle: `Weekly Hours — ${workerName}`,
      alertDetails: `${hours} hrs ($${tax.totalAmount.toFixed(2)} CAD) — reply "Pending" to approve.`,
      requestedBy: workerName,
      preloadedWorkers: liveWorkers,
      fallbackExecutivePhone: executivePhone,
      rawSendWhatsAppButtons: sendWhatsAppButtons,
      rawSendWhatsAppMessage: sendWhatsAppMessage
    });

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

/**
 * First-Class `Payroll`-Pill Subcontractor Bonus Staging Engine (`stageSubcontractorBonusPayout` — V6.5.8):
 * Routes any bonus/incentive payout (`"Bonus $500 for Yeikol"`, `/bonus Morris 1000 Holiday bonus`)
 * strictly to active `Payroll` pill holders in `Workers`, posts to QBO `Subcontractors` (`BONUS-MMDD-SLUG`),
 * and generates a 1-page CRA Subcontractor Bonus Tax Voucher PDF.
 */
async function stageSubcontractorBonusPayout(config, {
  worker = null,
  workerHint = '',
  bonusAmountCad = 0,
  reasonNote = '',
  site = null,
  explicitNoHst = false,
  interacAlreadySent = false,
  interacSentAmountCad = null,
  callerIdentity = null,
  dispatchTarget = '',
  sendWhatsAppMessage = null,
  sendWhatsAppButtons = null
} = {}) {
  try {
    const activeCfg = captureFinanceConfig(config) || config;
    pruneExpiredPayoutBatches();
    await hydrateAllDurableFinanceQueues(activeCfg);

    const amt = Number(parseCommaSafeCurrency(bonusAmountCad));
    if (!(amt > 0 && amt <= 50000)) return null;

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, activeCfg?.memoryCache?.workers || []);
    const freshWorker = resolveFreshWorkerRecord(liveWorkers, worker, worker?.id || null, workerHint, workerHint, '');
    if (!freshWorker) {
      if (dispatchTarget) {
        await invokeFinanceTextSend(activeCfg, sendWhatsAppMessage, dispatchTarget, `⚠️ Could not match *"${workerHint}"* in Airtable \`Workers\` for bonus staging.`);
      }
      return null;
    }

    const wf = freshWorker.fields || {};
    const displayName = resolveWorkerDisplayName(freshWorker, wf['Full Name'] || workerHint);
    const vendorName = resolveWorkerQboVendorName(freshWorker, displayName);
    const workerPhone = String(wf['WhatsApp Number'] || '').trim();
    const workerLanguage = resolveWorkerPreferredLanguage(activeCfg, freshWorker, workerPhone);
    const rawHst = explicitNoHst ? null : (wf['HST Number'] || null);
    const isFabOnly = workerIsFabricationOnlyRole(freshWorker);

    const tax = computeSubcontractorTaxBreakdown(amt, rawHst, 0, 0);
    const todayIso = getTorontoFinanceDateIso();
    const mmdd = todayIso.slice(5).replace('-', '');
    const slug = displayName.replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase() || 'CREW';
    const batchId = `BONUS_${Date.now().toString(36).toUpperCase()}_${slug.slice(0, 4)}`;
    const siteLabel = site?.fields?.['Site Name']
      ? sanitizeUtf8MojibakeText(String(site.fields['Site Name']).trim())
      : 'Performance / Incentive Bonus';
    const cleanReason = sanitizeUtf8MojibakeText(String(reasonNote || 'Subcontractor Performance Bonus').trim()).slice(0, 140);

    const bonusItem = {
      workerId: freshWorker.id,
      workerName: displayName,
      vendorName,
      workerPhone,
      workerLanguage,
      isFabricationOnlyWorker: isFabOnly,
      isBonusVoucher: true,
      rateBasis: 'Approved Subcontractor Bonus',
      subtotal: tax.subtotal,
      reimbursement: 0,
      reimbursementDescription: '',
      bundledReceipts: [],
      hstNumber: tax.hstNumber,
      hstAmount: tax.hstAmount,
      grossApprovedAmount: tax.grossApprovedAmount,
      loanDeduction: 0,
      amount: tax.totalAmount,
      txnDate: todayIso,
      interacAlreadySent: Boolean(interacAlreadySent),
      interacSentAmountCad: interacSentAmountCad ?? null,
      description: `Subcontractor Bonus (${todayIso}) — ${displayName}: ${cleanReason}`,
      docNumber: `BONUS-${mmdd}-${slug}`.slice(0, 21)
    };

    const bonusBatch = {
      batchId,
      type: 'BONUS_PAYOUT',
      siteId: site?.id || null,
      siteName: siteLabel,
      items: [bonusItem],
      createdAt: Date.now()
    };

    pendingPayoutBatches.set(batchId, bonusBatch);
    await persistStagedPayoutBatchToAirtable(activeCfg, bonusBatch);

    const built = await buildPayoutBatchApprovalCardAndButtons(activeCfg, bonusBatch, bonusItem, {
      extraDetailLines: `🎯 *Reason:* "${cleanReason}"\n👤 *Staged By:* ${callerIdentity?.name || 'Executive / Payroll'}`
    });

    const deliveredTo = await dispatchCardToPayrollPillApprovers(activeCfg, {
      cardText: built.cardText,
      buttons: built.buttons,
      alertTitle: `Bonus Approval — ${displayName}`,
      alertDetails: `$${tax.totalAmount.toFixed(2)} CAD Bonus (${cleanReason}) — reply "Pending" to approve.`,
      requestedBy: callerIdentity?.name || displayName,
      preloadedWorkers: liveWorkers,
      rawSendWhatsAppButtons: sendWhatsAppButtons,
      rawSendWhatsAppMessage: sendWhatsAppMessage
    });

    const cleanCaller = normalizeE164Digits(dispatchTarget);
    if (cleanCaller && !deliveredTo.includes(cleanCaller)) {
      await invokeFinanceTextSend(
        activeCfg,
        sendWhatsAppMessage,
        dispatchTarget,
        `🎁 *Bonus Staged for Payroll Approval (\`${batchId}\`)*\nSent *$${tax.totalAmount.toFixed(2)} CAD* bonus voucher for *${displayName}* to the Payroll desk.`
      );
    }

    return { batchId, totalAmount: tax.totalAmount, workerName: displayName, routedTo: deliveredTo };
  } catch (err) {
    console.error('[stageSubcontractorBonusPayout Error]:', err.message);
    return null;
  }
}
// === END OF FINANCE.JS CHUNK 8 OF 10 ===
// === START OF FINANCE.JS CHUNK 9 OF 10 ===
// ====================================================================
// 3I. UNIFIED PAYROLL-PILL INTEREST-FREE WORKER LOAN ENGINE
//     (`/loans`, `/loan <Name> <Amount>`, `/payoff-loan <Name>`, STAGED REQUESTS & PDF STATEMENT)
// ====================================================================

function detectWorkerLoanCommand(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return null;

  if (/^\/?(?:loans|worker-loans|crew-loans|list-loans)\s*$/i.test(s)) {
    return { action: 'LIST_LOANS' };
  }

  // Direct payoff / clear: `/payoff-loan Alexis`, `Pay off loan Alexis`, `Clear loan Morris`
  const payoffMatch =
    s.match(/^\/?(?:payoff-loan|pay-off-loan|clear-loan|close-loan)\s+([A-Za-z][A-Za-z'-]{1,24})(?:\s+(.+))?$/i) ||
    s.match(/^(?:pay\s+off|clear)\s+loan\s+(?:for\s+)?([A-Za-z][A-Za-z'-]{1,24})(?:\s+(.+))?$/i);
  if (payoffMatch) {
    return {
      action: 'PAYOFF_LOAN',
      workerHint: payoffMatch[1].trim(),
      note: String(payoffMatch[2] || 'Direct principal payoff settled').trim()
    };
  }

  // Direct partial repayment: `/loan-repay Alexis 300`, `Loan repayment Alexis $300`
  const repayMatch = s.match(
    /^\/?(?:loan-repay|repay-loan|loan\s+repayment)\s+([A-Za-z][A-Za-z'-]{1,24})\s+\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d{1,5}(?:\.\d{1,2})?)(?:\s+(.+))?$/i
  );
  if (repayMatch) {
    return {
      action: 'REPAY_LOAN',
      workerHint: repayMatch[1].trim(),
      amountCad: parseCommaSafeCurrency(repayMatch[2]),
      note: String(repayMatch[3] || 'Direct principal repayment').trim()
    };
  }

  // Set / Issue / Adjust loan balance: `/loan Morris 6000 Kenya family support`, `/loan set Alexis 2700`
  const setOrIssueMatch = s.match(
    /^\/loan\s+(?:(set|add|issue)\s+)?([A-Za-z][A-Za-z'-]{1,24})\s+\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d{1,5}(?:\.\d{1,2})?)(?:\s+(.+))?$/i
  );
  if (setOrIssueMatch) {
    const modeVerb = String(setOrIssueMatch[1] || 'set').toLowerCase();
    return {
      action: modeVerb === 'add' || modeVerb === 'issue' ? 'ADD_LOAN' : 'SET_LOAN',
      workerHint: setOrIssueMatch[2].trim(),
      amountCad: parseCommaSafeCurrency(setOrIssueMatch[3]),
      note: String(setOrIssueMatch[4] || 'Interest-free personal advance (0% interest)').trim()
    };
  }

  return null;
}

async function dispatchWorkerLoanPdfStatement(activeCfg, loanEntry, {
  actionType = 'STATEMENT',
  priorBalanceCad = 0,
  changeAmountCad = 0,
  linkedVoucherNumber = '',
  qboTxnId = null,
  approverTarget = '',
  sendMsg = null
} = {}) {
  try {
    const todayIso = getTorontoFinanceDateIso();
    const mmdd = todayIso.slice(5).replace('-', '');
    const slug = String(loanEntry.workerName || 'CREW').replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase();
    const statementNumber = `ADV-${mmdd}-${slug}`;
    const pdfBuffer = buildWorkerLoanStatementPdfBuffer({
      statementNumber,
      qboTxnId,
      issueDate: todayIso,
      workerName: loanEntry.workerName,
      vendorName: loanEntry.vendorName,
      workerPhone: loanEntry.phoneDigits,
      actionType,
      initialLoanCad: loanEntry.initialCad,
      priorBalanceCad,
      changeAmountCad,
      remainingBalanceCad: loanEntry.remainingCad,
      linkedVoucherNumber,
      notes: loanEntry.note
    });

    const pdfFileName = `AdvanceStatement_${slug}_${statementNumber}.pdf`;
    const signedUrl = await archivePdfToSupabaseVault(activeCfg, pdfBuffer, pdfFileName);
    const workerLang = resolveWorkerPreferredLanguage(activeCfg, null, loanEntry.phoneDigits);

    const workerCaption = buildLocalizedLoanStatementCaption({
      workerLanguage: workerLang,
      workerName: loanEntry.workerName,
      statementNumber,
      actionType,
      priorBalanceCad,
      changeAmountCad,
      remainingBalanceCad: loanEntry.remainingCad,
      linkedVoucherNumber
    });

    let workerSent = false;
    if (loanEntry.phoneDigits) {
      const wRes = await uploadAndSendWhatsAppPdfDocument(
        activeCfg,
        loanEntry.phoneDigits,
        pdfBuffer,
        pdfFileName,
        workerCaption,
        signedUrl,
        sendMsg
      );
      workerSent = Boolean(wRes?.ok);
    }

    if (approverTarget && normalizeE164Digits(approverTarget) !== normalizeE164Digits(loanEntry.phoneDigits)) {
      const payrollCaption =
        `🏦 *TITAN OS | 0% ADVANCE LEDGER UPDATED (#${statementNumber})*\n` +
        `──────────────────────────────\n` +
        `👤 *Contractor:* *${loanEntry.workerName}* (_${loanEntry.vendorName}_)\n` +
        `📊 *Prior Principal:* $${Number(priorBalanceCad).toFixed(2)} CAD\n` +
        `🔄 *Change Applied:* ${changeAmountCad < 0 ? `-$${Math.abs(changeAmountCad).toFixed(2)}` : `+$${Number(changeAmountCad).toFixed(2)}`} CAD\n` +
        `💰 *Remaining Balance (0% Int):* *$${Number(loanEntry.remainingCad).toFixed(2)} CAD*\n` +
        `📲 *Statement Sent to Crew:* ${workerSent ? 'Yes' : 'Copy Attached Below'}`;

      await uploadAndSendWhatsAppPdfDocument(
        activeCfg,
        approverTarget,
        pdfBuffer,
        pdfFileName,
        payrollCaption,
        signedUrl,
        sendMsg,
        { bypassColdWindowCheck: true }
      );
    }

    return { ok: true, statementNumber, signedUrl, workerSent };
  } catch (err) {
    console.warn('[dispatchWorkerLoanPdfStatement Warning]:', err.message);
    return { ok: false, error: err.message };
  }
}

/**
 * Stages a Worker / Supervisor Personal Advance Request to the `Payroll` Pill Holder
 * (`stageWorkerLoanIssuanceRequest` — V6.5.8):
 * Routes an interactive `Approve Advance` | `Hold / Skip` card strictly to active `Payroll`
 * pill holders in `Workers` and persists `LOAN_REQ_JSON:` to Airtable `Daily Assignments`.
 */
async function stageWorkerLoanIssuanceRequest(config, {
  worker = null,
  workerHint = '',
  requestedAmountCad = 0,
  reasonNote = '',
  callerIdentity = null,
  dispatchTarget = '',
  sendWhatsAppMessage = null,
  sendWhatsAppButtons = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);

  try {
    pruneExpiredPayoutBatches();
    await hydrateActiveWorkerLoansFromAirtable(activeCfg);

    const amt = Number(parseCommaSafeCurrency(requestedAmountCad));
    if (!(amt > 0 && amt <= 25000)) return null;

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, activeCfg?.memoryCache?.workers || []);
    const matchedWorker = resolveFreshWorkerRecord(
      liveWorkers,
      worker,
      worker?.id || null,
      workerHint || callerIdentity?.name || '',
      '',
      callerIdentity?.phone || ''
    );
    if (!matchedWorker) {
      if (dispatchTarget) {
        await sendMsg(dispatchTarget, `⚠️ Could not match *"${workerHint || 'worker'}"* in Airtable \`Workers\` to stage an advance request.`);
      }
      return null;
    }

    const displayName = resolveWorkerDisplayName(matchedWorker, workerHint);
    const vendorName = resolveWorkerQboVendorName(matchedWorker, displayName);
    const workerPhone = normalizeE164Digits(matchedWorker.fields?.['WhatsApp Number'] || '');
    const existingLoan = getActiveLoanForWorker(activeCfg, matchedWorker, displayName, workerPhone);
    const priorBal = existingLoan ? Number(existingLoan.remainingCad) : 0;

    const slug = displayName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'CREW';
    const loanReqId = `LNREQ_${Date.now().toString(36).slice(-5).toUpperCase()}_${slug}`;
    const cleanReason = sanitizeUtf8MojibakeText(String(reasonNote || 'Interest-free personal advance request').trim()).slice(0, 160);

    const reqEntry = {
      loanReqId,
      workerId: matchedWorker.id,
      workerName: displayName,
      vendorName,
      workerPhone,
      amountCad: amt,
      priorBalanceCad: priorBal,
      note: cleanReason,
      requestedBy: callerIdentity?.name || displayName,
      createdAtMs: Date.now()
    };

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    if (typeof writer === 'function') {
      const daRes = await writer('Daily Assignments', {
        'Date': getTorontoFinanceDateIso(),
        'Assignment Type': 'Service',
        'Task Category': 'Payroll',
        'Status': 'Open',
        'Priority': 'High',
        'Worker': [matchedWorker.id],
        'Notes':
          `[WORKER_LOAN_REQUEST_STAGED #${loanReqId}] ${displayName} — $${amt.toFixed(2)} CAD (0% Interest) | Note: ${cleanReason}\n` +
          `LOAN_REQ_JSON:${JSON.stringify(reqEntry)}`
      }).catch(() => null);
      reqEntry.dailyAssignmentRecordId = daRes?.record?.id || daRes?.id || null;
    }

    pendingLoanIssuanceRequests.set(loanReqId, reqEntry);

    const cardText =
      `🏦 *TITAN OS | 0% ADVANCE REQUEST (\`${loanReqId}\`)*\n` +
      `──────────────────────────────\n` +
      `👤 *Operative:* *${displayName}* (_${vendorName}_)\n` +
      `💰 *Requested Advance:* *$${amt.toFixed(2)} CAD* _(0% Interest)_\n` +
      (priorBal > 0 ? `📊 *Current Open Advance:* $${priorBal.toFixed(2)} CAD → *New Total: $${(priorBal + amt).toFixed(2)} CAD*\n` : '') +
      `💬 *Reason:* "${cleanReason}"\n` +
      `──────────────────────────────\n` +
      `Tap below to approve & issue their 1-page PDF Advance Statement (activating 5% / 10% / Skip buttons on upcoming payouts):`;

    const buttons = [
      { id: `LOAN_APPROVE_${loanReqId}`, title: 'Approve Advance' },
      { id: `LOAN_SKIP_${loanReqId}`, title: 'Hold / Skip' }
    ];

    const deliveredTo = await dispatchCardToPayrollPillApprovers(activeCfg, {
      cardText,
      buttons,
      alertTitle: `0% Advance Request — ${displayName}`,
      alertDetails: `$${amt.toFixed(2)} CAD (${cleanReason}) — reply "Pending" to review.`,
      requestedBy: reqEntry.requestedBy,
      preloadedWorkers: liveWorkers,
      rawSendWhatsAppButtons: sendWhatsAppButtons,
      rawSendWhatsAppMessage: sendWhatsAppMessage
    });

    const cleanCaller = normalizeE164Digits(dispatchTarget);
    if (cleanCaller && !deliveredTo.includes(cleanCaller)) {
      const workerLang = resolveWorkerPreferredLanguage(activeCfg, matchedWorker, cleanCaller);
      let ack = `🏦 *Advance Request Sent:* Your *$${amt.toFixed(2)} CAD* interest-free advance note has been routed to Payroll for review.`;
      if (workerLang !== 'en' && !/^en/i.test(workerLang) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
        ack = await activeCfg.translateTextToTargetLanguage(ack, workerLang).catch(() => ack);
      }
      await sendMsg(dispatchTarget, ack);
    }

    return { ok: true, loanReqId, workerName: displayName, amountCad: amt, routedTo: deliveredTo };
  } catch (err) {
    console.error('[stageWorkerLoanIssuanceRequest Error]:', err.message);
    return null;
  }
}

async function handleWorkerLoanCommand(config, {
  rawText = '',
  loanIntent = null,
  callerIdentity = null,
  dispatchTarget = '',
  sendWhatsAppMessage = null,
  sendWhatsAppButtons = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);

  try {
    const parsed = loanIntent || detectWorkerLoanCommand(rawText);
    if (!parsed) return false;

    await hydrateActiveWorkerLoansFromAirtable(activeCfg);

    const authorized = await isAuthorizedPayrollApprover(activeCfg, callerIdentity?.phone || dispatchTarget);
    if (!authorized) {
      await sendMsg(dispatchTarget, `🔒 *Payroll Access Restricted*\nViewing or modifying interest-free crew loan balances requires the *Payroll* role pill.`);
      return true;
    }

    if (parsed.action === 'LIST_LOANS') {
      const openLoans = listAllActiveWorkerLoans(activeCfg);
      if (openLoans.length === 0) {
        await sendMsg(
          dispatchTarget,
          `🏦 *TITAN OS | INTEREST-FREE CREW ADVANCES (0%)*\n──────────────────────────────\nZero open worker loan balances.\n_Record one anytime with \`/loan Morris 6000\` or \`/loan Alexis 2700\`._`
        );
        return true;
      }

      const totalOpen = openLoans.reduce((s, l) => s + Number(l.remainingCad || 0), 0);
      const lines = openLoans.map(l => {
        const d5 = Number((l.remainingCad * 0.05).toFixed(2));
        const d10 = Number((l.remainingCad * 0.10).toFixed(2));
        return (
          `• *${l.workerName}:* *$${l.remainingCad.toFixed(2)} CAD* remaining _(of $${l.initialCad.toFixed(2)})_\n` +
          `  ↳ _Payout buttons: 5% (-$${d5.toFixed(2)}) | 10% (-$${d10.toFixed(2)}) | Skip_`
        );
      }).join('\n');

      await sendMsg(
        dispatchTarget,
        `🏦 *TITAN OS | ACTIVE 0% CREW ADVANCES (${openLoans.length} — Total: $${totalOpen.toFixed(2)} CAD)*\n` +
        `──────────────────────────────\n` +
        `${lines}\n` +
        `──────────────────────────────\n` +
        `_Commands: \`/loan <Name> <Amount>\` • \`/loan-repay <Name> <Amount>\` • \`/payoff-loan <Name>\`_`
      );
      return true;
    }

    const liveWorkers = await fetchLiveWorkersPool(activeCfg, activeCfg?.memoryCache?.workers || []);
    const matchedWorker = resolveFreshWorkerRecord(liveWorkers, null, null, parsed.workerHint, parsed.workerHint, '');
    if (!matchedWorker) {
      await sendMsg(dispatchTarget, `⚠️ Could not match *"${parsed.workerHint}"* in Airtable \`Workers\`.`);
      return true;
    }

    const displayName = resolveWorkerDisplayName(matchedWorker, parsed.workerHint);
    const vendorName = resolveWorkerQboVendorName(matchedWorker, displayName);
    const workerPhone = normalizeE164Digits(matchedWorker.fields?.['WhatsApp Number'] || '');
    const existing = getActiveLoanForWorker(activeCfg, matchedWorker, displayName, workerPhone);
    const priorBal = existing ? Number(existing.remainingCad) : 0;

    let nextInitial = existing ? Number(existing.initialCad) : 0;
    let nextRemaining = priorBal;
    let changeDelta = 0;
    let actionType = 'ADJUSTMENT';

    if (parsed.action === 'PAYOFF_LOAN') {
      if (priorBal <= 0.009) {
        await sendMsg(dispatchTarget, `ℹ️ *${displayName}* already has a \`$0.00 CAD\` loan balance.`);
        return true;
      }
      changeDelta = Number((-priorBal).toFixed(2));
      nextRemaining = 0;
      actionType = 'PAYOFF';
    } else if (parsed.action === 'REPAY_LOAN') {
      const repAmt = Number(Math.min(priorBal, Math.max(0, parsed.amountCad)).toFixed(2));
      if (repAmt <= 0) {
        await sendMsg(dispatchTarget, `⚠️ Specify a positive repayment amount (current balance for *${displayName}*: *$${priorBal.toFixed(2)} CAD*).`);
        return true;
      }
      changeDelta = Number((-repAmt).toFixed(2));
      nextRemaining = Number(Math.max(0, priorBal - repAmt).toFixed(2));
      actionType = nextRemaining <= 0.009 ? 'PAYOFF' : 'REPAYMENT';
    } else if (parsed.action === 'ADD_LOAN') {
      const addAmt = Number(Math.max(0, parsed.amountCad).toFixed(2));
      changeDelta = addAmt;
      nextInitial = Number((nextInitial + addAmt).toFixed(2));
      nextRemaining = Number((priorBal + addAmt).toFixed(2));
      actionType = 'ISSUED';
    } else {
      const targetAmt = Number(Math.max(0, parsed.amountCad).toFixed(2));
      changeDelta = Number((targetAmt - priorBal).toFixed(2));
      nextInitial = Math.max(nextInitial, targetAmt);
      nextRemaining = targetAmt;
      actionType = priorBal === 0 && targetAmt > 0 ? 'ISSUED' : 'ADJUSTMENT';
    }

    const updatedLoan = await persistWorkerLoanStateToAirtable(
      activeCfg,
      {
        assignmentRecordId: existing?.assignmentRecordId || null,
        workerId: matchedWorker.id,
        workerName: displayName,
        vendorName,
        phoneDigits: workerPhone,
        initialCad: nextInitial,
        remainingCad: nextRemaining,
        note: parsed.note || existing?.note || 'Interest-free personal advance'
      },
      airtableWriteWithAutoDrop
    );

    await dispatchWorkerLoanPdfStatement(activeCfg, updatedLoan, {
      actionType,
      priorBalanceCad: priorBal,
      changeAmountCad: changeDelta,
      approverTarget: dispatchTarget,
      sendMsg
    });

    return true;
  } catch (err) {
    console.error('[handleWorkerLoanCommand Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Error updating crew loan ledger: ${err.message}`);
    return true;
  }
}

async function handleWorkerLoanDecision(
  config,
  buttonOrCommandId,
  dispatchTarget,
  rawSendWhatsAppMessage = null,
  airtableWriteWithAutoDrop = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg } = wrapFinanceSenders(activeCfg, rawSendWhatsAppMessage, null);

  try {
    pruneExpiredPayoutBatches();
    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendMsg(dispatchTarget, `🔒 *Payroll Access Restricted*\nApproving crew advances requires the *Payroll* role pill.`);
      return null;
    }

    const raw = String(buttonOrCommandId || '').trim();
    const isApprove = /^LOAN_APPROVE_/i.test(raw);
    const isSkip = /^LOAN_SKIP_/i.test(raw);
    if (!isApprove && !isSkip) return null;

    const reqId = raw.replace(/^LOAN_(?:APPROVE|SKIP)_/i, '').trim();
    let stagedReq = pendingLoanIssuanceRequests.get(reqId);
    if (!stagedReq) {
      await hydrateActiveWorkerLoansFromAirtable(activeCfg);
      stagedReq = pendingLoanIssuanceRequests.get(reqId);
    }
    if (!stagedReq) {
      await sendMsg(dispatchTarget, `⚠️ Staged advance request *#${reqId}* was already processed or expired.`);
      return null;
    }

    pendingLoanIssuanceRequests.delete(reqId);
    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    if (isSkip) {
      if (stagedReq.dailyAssignmentRecordId && typeof writer === 'function') {
        await writer('Daily Assignments', {
          'Status': 'Cancelled',
          'Notes': `[WORKER_LOAN_REQUEST_SKIPPED #${reqId}] Declined/Held by Payroll for ${stagedReq.workerName} ($${Number(stagedReq.amountCad || 0).toFixed(2)} CAD).`
        }, stagedReq.dailyAssignmentRecordId).catch(() => {});
      }
      await sendMsg(dispatchTarget, `⏸️ Held advance request for *${stagedReq.workerName}* ($${Number(stagedReq.amountCad || 0).toFixed(2)} CAD).`);
      return { ok: true, skipped: true, loanReqId: reqId };
    }

    if (stagedReq.dailyAssignmentRecordId && typeof writer === 'function') {
      await writer('Daily Assignments', {
        'Status': 'Complete',
        'Notes': `[WORKER_LOAN_REQUEST_APPROVED #${reqId}] Approved $${Number(stagedReq.amountCad || 0).toFixed(2)} CAD 0% advance for ${stagedReq.workerName}.`
      }, stagedReq.dailyAssignmentRecordId).catch(() => {});
    }

    await handleWorkerLoanCommand(activeCfg, {
      loanIntent: {
        action: 'ADD_LOAN',
        workerHint: stagedReq.workerName,
        amountCad: stagedReq.amountCad,
        note: stagedReq.note || 'Approved interest-free personal advance'
      },
      callerIdentity: { phone: dispatchTarget, name: 'Payroll' },
      dispatchTarget,
      sendWhatsAppMessage: sendMsg,
      airtableWriteWithAutoDrop: writer
    });

    return { ok: true, approved: true, loanReqId: reqId };
  } catch (err) {
    console.error('[handleWorkerLoanDecision Error]:', err.message);
    await sendMsg(dispatchTarget, `⚠️ Error processing advance decision: ${err.message}`);
    return null;
  }
}

// ====================================================================
// 3J. UNIFIED PAYOUT, BONUS & LOAN-DEDUCTION (`5%` / `10%` / `15%` / `SKIP`)
//     BATCH EXECUTOR + RETROACTIVE `/amend-hst` BILL UPDATER
// ====================================================================

/**
 * Executes an approved single-worker or multi-worker QBO Payout / Bonus Batch (`executeApprovedQboPayoutBatch` — V6.5.8):
 * - Intercepts `QBO_REBIND_MENU_<ID>`, `QBO_REBIND_SET_<ID>_<SITE>`, and typed `Rebind <ID> <Court>`
 *   directly into `rebindStagedPayoutBatchCourt` so same-venue court switching works out of the box.
 * - Handles `QBO_POST_LOAN5_<ID>` (5% remaining loan deduction), `QBO_POST_LOAN10_<ID>` (10% deduction),
 *   `QBO_POST_LOAN15_<ID>` / `15% <ID>` (15% deduction), `QBO_POST_BILLS_<ID>` (0% / Skip Loan),
 *   and `QBO_SKIP_BILLS_<ID>` / `Hold <ID>`.
 * - Posts to QBO `Subcontractors` with negative `Subcontractor Advances` loan-offset line, updates
 *   Airtable `[WORKER_LOAN_LEDGER]`, enforces Honest QBO Sync Headers, and uses signature-safe button dispatch.
 */
async function executeApprovedQboPayoutBatch(
  config,
  batchId,
  dispatchTarget,
  sendWhatsAppMessage,
  airtableWriteWithAutoDrop = null,
  sendWhatsAppButtons = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg: sendBatchMsg, sendBtns: sendBatchBtns } = wrapFinanceSenders(
    activeCfg,
    sendWhatsAppMessage,
    sendWhatsAppButtons
  );

  try {
    pruneExpiredPayoutBatches();

    const authorized = await isAuthorizedPayrollApprover(activeCfg, dispatchTarget);
    if (!authorized) {
      await sendBatchMsg(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nApproving crew payouts, bonuses, loan deductions, and Supplier Bills requires the *Payroll* role pill in Airtable.`
      );
      return null;
    }

    const rawId = String(batchId || '').trim();

    // 1. Same-Venue Court Switcher Passthrough (`QBO_REBIND_MENU_` / `QBO_REBIND_SET_` / `Rebind <batchId> <Court>`)
    if (/^QBO_REBIND_(?:MENU|SET)_/i.test(rawId)) {
      return await rebindStagedPayoutBatchCourt(
        activeCfg,
        rawId,
        '',
        dispatchTarget,
        sendWhatsAppMessage,
        sendWhatsAppButtons,
        airtableWriteWithAutoDrop
      );
    }
    const typedRebindMatch = rawId.match(/^(?:\/?rebind|switch\s+court)\s+([A-Z0-9_]+)\s+(?:to\s+|->\s*)?(.+)$/i);
    if (typedRebindMatch) {
      return await rebindStagedPayoutBatchCourt(
        activeCfg,
        typedRebindMatch[1].trim(),
        typedRebindMatch[2].trim(),
        dispatchTarget,
        sendWhatsAppMessage,
        sendWhatsAppButtons,
        airtableWriteWithAutoDrop
      );
    }

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;

    // 2. Parse Hold / Skip vs. Loan-Tier Percentage (`5%` / `10%` / `15%` / `0% Skip Loan`)
    let requestedLoanPct = 0;
    let isSkipBatch = false;
    let cleanId = rawId;

    if (/^QBO_SKIP_BILLS_/i.test(rawId)) {
      isSkipBatch = true;
      cleanId = rawId.replace(/^QBO_SKIP_BILLS_/i, '').trim();
    } else if (/^(?:hold|skip)\s+([A-Z0-9_]+)$/i.test(rawId)) {
      isSkipBatch = true;
      cleanId = rawId.replace(/^(?:hold|skip)\s+/i, '').trim();
    } else if (/^QBO_POST_LOAN5_/i.test(rawId)) {
      requestedLoanPct = 0.05;
      cleanId = rawId.replace(/^QBO_POST_LOAN5_/i, '').trim();
    } else if (/^QBO_POST_LOAN10_/i.test(rawId)) {
      requestedLoanPct = 0.10;
      cleanId = rawId.replace(/^QBO_POST_LOAN10_/i, '').trim();
    } else if (/^QBO_POST_LOAN15_/i.test(rawId)) {
      requestedLoanPct = 0.15;
      cleanId = rawId.replace(/^QBO_POST_LOAN15_/i, '').trim();
    } else if (/^(5|10|15)%\s+([A-Z0-9_]+)$/i.test(rawId)) {
      const m = rawId.match(/^(5|10|15)%\s+([A-Z0-9_]+)$/i);
      requestedLoanPct = parseInt(m[1], 10) / 100;
      cleanId = m[2].trim();
    } else {
      cleanId = rawId.replace(/^QBO_POST_BILLS_/i, '').trim();
    }

    await hydrateAllDurableFinanceQueues(activeCfg);

    if (isSkipBatch) {
      const skippedBatch = pendingPayoutBatches.get(cleanId);
      pendingPayoutBatches.delete(cleanId);
      if (skippedBatch?.dailyAssignmentRecordId && typeof writer === 'function') {
        writer('Daily Assignments', {
          'Status': 'Cancelled',
          'Notes': `[PAYOUT_BATCH_SKIPPED #${cleanId}] Held by Payroll on ${getTorontoFinanceDateIso()}.`
        }, skippedBatch.dailyAssignmentRecordId).catch(() => {});
      }
      await sendBatchMsg(dispatchTarget, `⏸️ Payout batch *#${cleanId}* held — no Bill posted to QuickBooks and no PDF voucher sent.`);
      return { skipped: true };
    }

    const batch = pendingPayoutBatches.get(cleanId);
    if (!batch) {
      await sendBatchMsg(dispatchTarget, `⚠️ Payout batch *#${cleanId}* already processed or expired.`);
      return null;
    }

    pendingPayoutBatches.delete(cleanId);
    const liveWorkers = await fetchLiveWorkersPool(activeCfg, null);

    await sendBatchMsg(
      dispatchTarget,
      `⏳ Processing ${batch.items.length} Supplier Bill(s) in QuickBooks \`Subcontractors\` & generating PDF tax voucher(s)...`
    );

    const successes = [];
    const failures = [];
    const retryButtons = [];
    let pdfsDelivered = 0;
    let qboPdfsAttached = 0;
    let totalNetPosted = 0;
    let totalGrossAll = 0;
    let totalNetApprovedAll = 0;
    let totalLoanRepaidAll = 0;
    let anyInteracAlreadySent = false;

    for (const item of batch.items) {
      const freshW = resolveFreshWorkerRecord(liveWorkers, null, item.workerId, item.workerName, item.vendorName, item.workerPhone);
      if (freshW?.fields) {
        const liveHst = item.isBonusVoucher && item.hstNumber === null
          ? normalizeHstNumber(freshW.fields['HST Number'])
          : (normalizeHstNumber(freshW.fields['HST Number']) || item.hstNumber);
        if (liveHst) item.hstNumber = liveHst;
        item.workerName = resolveWorkerDisplayName(freshW, item.workerName);
        item.vendorName = resolveWorkerQboVendorName(freshW, item.vendorName || item.workerName);
        if (freshW.fields['WhatsApp Number']) item.workerPhone = String(freshW.fields['WhatsApp Number']).trim();
        item.workerLanguage = resolveWorkerPreferredLanguage(activeCfg, freshW, item.workerPhone);
        item.isFabricationOnlyWorker = workerIsFabricationOnlyRole(freshW);
      }

      const activeReceipts = item.isBonusVoucher
        ? []
        : await getStagedReimbursableReceiptsForWorker(
            activeCfg,
            freshW,
            item.workerName,
            item.workerPhone
          );

      const finalReimb = Number(activeReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
      const finalReimbDesc = activeReceipts.length > 0
        ? `Receipts (${activeReceipts.map(r => `${r.vendorName} $${r.totalAmount.toFixed(2)}`).join(', ')})`
        : '';

      // Evaluate 0% Interest Advance Deduction if `5%` / `10%` / `15%` button or command was chosen
      const prelimTax = computeSubcontractorTaxBreakdown(item.subtotal, item.hstNumber, finalReimb, 0);
      const activeLoan = getActiveLoanForWorker(activeCfg, freshW, item.workerName, item.workerPhone);
      let appliedLoanDeduct = 0;
      let appliedLoanLabel = '';
      let priorLoanBal = activeLoan ? Number(activeLoan.remainingCad) : null;
      let nextLoanBal = priorLoanBal;

      if (activeLoan && requestedLoanPct > 0) {
        const tiers = computeLoanRepaymentTiersForPayout(activeLoan, prelimTax.grossApprovedAmount);
        const chosenTier = requestedLoanPct === 0.05
          ? tiers?.tier5
          : (requestedLoanPct === 0.15 ? tiers?.tier15 : tiers?.tier10);
        if (chosenTier && chosenTier.deductCad > 0) {
          appliedLoanDeduct = chosenTier.deductCad;
          appliedLoanLabel = chosenTier.rateLabel;
          nextLoanBal = chosenTier.remainingAfterCad;
        }
      }

      const recomputedTax = computeSubcontractorTaxBreakdown(
        item.subtotal,
        item.hstNumber,
        finalReimb,
        appliedLoanDeduct
      );
      const itemTxnDate = (item.txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(item.txnDate)))
        ? String(item.txnDate)
        : getTorontoFinanceDateIso();

      item.bundledReceipts = activeReceipts;
      item.hstNumber = recomputedTax.hstNumber;
      item.hstAmount = recomputedTax.hstAmount;
      item.reimbursement = recomputedTax.reimbursement;
      item.reimbursementDescription = finalReimbDesc;
      item.grossApprovedAmount = recomputedTax.grossApprovedAmount;
      item.loanDeduction = recomputedTax.loanDeduction;
      item.loanDeductionPct = requestedLoanPct;
      item.loanDeductionLabel = appliedLoanLabel;
      item.loanPriorBalanceCad = priorLoanBal;
      item.loanRemainingBalanceCad = nextLoanBal;
      item.amount = recomputedTax.netPayableAmount;
      item.txnDate = itemTxnDate;

      totalGrossAll = Number((totalGrossAll + recomputedTax.grossApprovedAmount).toFixed(2));
      totalNetApprovedAll = Number((totalNetApprovedAll + item.amount).toFixed(2));
      totalLoanRepaidAll = Number((totalLoanRepaidAll + recomputedTax.loanDeduction).toFixed(2));
      if (item.interacAlreadySent) anyInteracAlreadySent = true;

      const loanLineDesc = recomputedTax.loanDeduction > 0
        ? `${appliedLoanLabel || '0% Advance Repayment'} (Prior $${Number(priorLoanBal || 0).toFixed(2)} -> Rem $${Number(nextLoanBal || 0).toFixed(2)} CAD)`
        : '';

      const billMemo = `Titan OS Approved ${item.isBonusVoucher ? 'Bonus' : 'Payout'} (${batch.siteName}) — ${item.workerName}`;
      const res = await createQboVendorBill(activeCfg, {
        vendorName: item.vendorName,
        workerPhone: item.workerPhone,
        amount: item.amount,
        subtotal: item.subtotal,
        reimbursement: item.reimbursement,
        reimbursementDescription: item.reimbursementDescription,
        loanDeduction: item.loanDeduction,
        loanDeductionDescription: loanLineDesc,
        hstNumber: item.hstNumber,
        hstAmount: item.hstAmount,
        description: item.description,
        memo: billMemo,
        txnDate: itemTxnDate,
        docNumber: item.docNumber,
        isFabricationOnlyWorker: Boolean(item.isFabricationOnlyWorker),
        interacAlreadySent: Boolean(item.interacAlreadySent),
        interacSentAmountCad: item.interacSentAmountCad ?? null
      });

      const hasConfirmedQbo = Boolean(res.ok && isConfirmedQboNumericBillId(res.billId));

      // Persist decremented loan balance durably to Airtable once Payroll approves the payout
      if (activeLoan && recomputedTax.loanDeduction > 0) {
        await persistWorkerLoanStateToAirtable(
          activeCfg,
          {
            ...activeLoan,
            remainingCad: nextLoanBal,
            note: `-$${recomputedTax.loanDeduction.toFixed(2)} applied on Voucher #${res.docNumber || item.docNumber || batch.batchId}`
          },
          writer
        );
      }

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
        totalNetPosted = Number((totalNetPosted + res.amount).toFixed(2));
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
          accountName: res.accountName,
          subtotal: res.subtotal,
          hstAmount: res.hstAmount,
          hstNumber: res.hstNumber,
          reimbursement: res.reimbursement,
          loanDeduction: res.loanDeduction || 0,
          grossAmount: res.grossAmount || recomputedTax.grossApprovedAmount,
          totalAmount: res.amount,
          txnDate: itemTxnDate,
          context: batch.siteName
        });

        const hstTag = res.hstNumber ? ` [HST #${res.hstNumber}: $${res.hstAmount.toFixed(2)}]` : '';
        const reimbTag = res.reimbursement > 0 ? ` [+$${res.reimbursement.toFixed(2)} Receipts]` : '';
        const loanTag = (res.loanDeduction || 0) > 0
          ? ` [-$${Number(res.loanDeduction).toFixed(2)} Loan → Rem $${Number(nextLoanBal || 0).toFixed(2)}]`
          : '';
        const badges = [
          voucherOutcome.whatsappSent
            ? '📄 PDF→Crew'
            : (voucherOutcome.coldTemplateQueued ? '📲 Link+AutoPDF→Crew' : (voucherOutcome.deliveredToPayrollCopy ? '📄 PDF→Payroll' : null)),
          voucherOutcome.qboAttached ? '📎 PDF→QBO' : null,
          voucherOutcome.receiptPhotosAttached > 0 ? `📸 ${voucherOutcome.receiptPhotosAttached} Rcpt→QBO` : null
        ].filter(Boolean).join(', ');

        successes.push(
          `• *${item.workerName}* (_${res.vendorName}_): Net *$${res.amount.toFixed(2)}*${hstTag}${reimbTag}${loanTag} (Bill #${res.docNumber} | ID #${res.billId} → _${res.accountName}_)${badges ? ` [${badges}]` : ''}`
        );
      } else {
        const fallbackDoc = item.docNumber || `VCH-${itemTxnDate.slice(5).replace('-', '')}`;
        const skipErr = res.error || getLastQboFaultSummary() || 'QuickBooks Bill sync skipped';
        recordFinanceMetric('qbo_sync_skips', 1, `${fallbackDoc}: ${String(skipErr).slice(0, 90)}`);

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
            loanDeduction: item.loanDeduction || 0,
            hstNumber: item.hstNumber,
            hstAmount: item.hstAmount,
            amount: item.amount,
            txnDate: itemTxnDate,
            accountName: 'Subcontractors',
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
          isFabricationOnlyWorker: Boolean(item.isFabricationOnlyWorker),
          subtotal: item.subtotal,
          reimbursement: item.reimbursement,
          reimbursementDescription: item.reimbursementDescription,
          loanDeduction: item.loanDeduction || 0,
          loanDeductionDescription: loanLineDesc,
          hstNumber: item.hstNumber,
          hstAmount: item.hstAmount,
          amount: item.amount,
          description: item.description,
          memo: billMemo,
          txnDate: itemTxnDate,
          siteOrContext: batch.siteName,
          pdfFileName: skippedVoucherOutcome.fileName || null,
          signedPdfUrl: skippedVoucherOutcome.signedVaultUrl || null,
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
          `• *${item.workerName}* (\`#${fallbackDoc}\` — Net *$${item.amount.toFixed(2)} CAD*): \`N/A (QBO sync skipped)\` — ${skipErr}`
        );
      }
    }

    if (batch.dailyAssignmentRecordId && typeof writer === 'function') {
      if (failures.length === 0) {
        writer('Daily Assignments', {
          'Status': 'Complete',
          'Notes':
            `[PAYROLL APPROVED — PAYOUT_BATCH_POSTED #${batch.batchId}] Gross: $${totalGrossAll.toFixed(2)} CAD` +
            (totalLoanRepaidAll > 0 ? ` | Less 0% Loan Repayment: -$${totalLoanRepaidAll.toFixed(2)}` : '') +
            ` | Net Posted to QBO AP: $${totalNetPosted.toFixed(2)} CAD (${batch.siteName}).`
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
            `Receipts: $${Number(primary.reimbursement || 0).toFixed(2)}` +
            (totalLoanRepaidAll > 0 ? ` | Loan Deduct: -$${totalLoanRepaidAll.toFixed(2)}` : '') +
            ` | Total Approved: $${totalNetApprovedAll.toFixed(2)} CAD | QBO Sync Skipped (${failures.join('; ').slice(0, 220)})`
          )
        }, batch.dailyAssignmentRecordId).catch(() => {});
      }
    }

    const headerBanner = failures.length === 0
      ? `✅ *TITAN OS | QBO SUPPLIER BILLS & PDF VOUCHERS*`
      : (successes.length > 0
          ? `⚠️ *TITAN OS | PARTIAL QBO SYNC — VOUCHERS ISSUED*`
          : `⚠️ *TITAN OS | QBO SYNC SKIPPED — VOUCHER ISSUED*`);

    const primaryWorker = batch.items[0] || {};
    const settlementFooter = anyInteracAlreadySent
      ? `🔒 *SETTLEMENT STATUS:* Interac e-Transfer Already Sent — *DO NOT RE-PAY*`
      : (batch.items.length === 1
          ? `🏦 *READY FOR INTERAC E-TRANSFER:* Send *$${totalNetApprovedAll.toFixed(2)} CAD* to *${primaryWorker.workerName || 'Contractor'}*${primaryWorker.workerPhone ? ` (+${normalizeE164Digits(primaryWorker.workerPhone)})` : ''}.`
          : `🏦 *Total Net Interac e-Transfers:* *$${totalNetApprovedAll.toFixed(2)} CAD*`);

    const loanSummaryLine = totalLoanRepaidAll > 0
      ? `🏦 *0% Advance Principal Repaid:* -$${totalLoanRepaidAll.toFixed(2)} CAD _(Gross Bill: $${totalGrossAll.toFixed(2)} CAD)_\n`
      : '';

    let summary = `${headerBanner}\n` +
                  `──────────────────────────────\n` +
                  `📋 *Context:* ${batch.siteName}\n` +
                  (successes.length > 0 ? `${successes.join('\n')}\n` : '');

    if (failures.length > 0) {
      summary += `──────────────────────────────\n` +
                 `⚠️ *QBO Sync Skipped (PDF Voucher Still Issued w/ N/A Bill ID):*\n${failures.join('\n')}\n` +
                 `──────────────────────────────\n` +
                 loanSummaryLine +
                 `💰 *Net Approved:* $${totalNetApprovedAll.toFixed(2)} CAD _(Posted to QBO AP: $${totalNetPosted.toFixed(2)} CAD)_\n` +
                 `📄 *PDF Tax Vouchers Delivered / Queued:* ${pdfsDelivered}/${batch.items.length}\n` +
                 `${settlementFooter}\n` +
                 `_Tap Retry QBO Sync below (or run \`/resync-qbo\`) to post skipped Supplier Bill(s) into QuickBooks._`;
    } else {
      summary += `──────────────────────────────\n` +
                 loanSummaryLine +
                 `💰 *Net Posted to QBO AP:* $${totalNetPosted.toFixed(2)} CAD\n` +
                 `📄 *PDF Tax Vouchers Delivered / Queued:* ${pdfsDelivered}/${successes.length}\n` +
                 `📎 *PDFs Attached Inside QBO:* ${qboPdfsAttached}/${successes.length}\n` +
                 `${settlementFooter}`;
    }

    if (retryButtons.length > 0) {
      await sendBatchBtns(dispatchTarget, summary, retryButtons);
    } else {
      await sendBatchMsg(dispatchTarget, summary);
    }

    return {
      successes,
      failures,
      pdfsDelivered,
      qboPdfsAttached,
      totalPosted: totalNetPosted,
      totalApprovedAll: totalNetApprovedAll,
      totalLoanRepaidAll
    };
  } catch (err) {
    console.error('[executeApprovedQboPayoutBatch Error]:', err.message);
    await sendBatchMsg(dispatchTarget, `⚠️ Error posting Supplier Bills to QuickBooks: ${err.message}`);
    return null;
  }
}

async function amendSubcontractorBillHst(config, rawQueryText, dispatchTarget, rawSendWhatsAppMessage) {
  const activeCfg = captureFinanceConfig(config) || config;
  const sendWhatsAppMessage = (target, text) =>
    invokeFinanceTextSend(activeCfg, rawSendWhatsAppMessage, target, text);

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
    let matchedWorker = resolveFreshWorkerRecord(liveWorkers, null, null, cleanArg, cleanArg, '');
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
      const vName = resolveWorkerQboVendorName(matchedWorker);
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
    let loanDeductExisting = 0;
    let primaryDesc = '';
    let reimbDesc = '';

    for (const ln of lines) {
      const desc = String(ln.Description || '');
      const amt = Number(parseFloat(ln.Amount || 0).toFixed(2));
      if (amt < 0 || /advance\s*repayment|loan\s*repayment/i.test(desc)) {
        loanDeductExisting = Number((loanDeductExisting + Math.abs(amt)).toFixed(2));
      } else if (/reimburs|receipt|pass-through/i.test(desc)) {
        reimbSubtotal = Number((reimbSubtotal + amt).toFixed(2));
        if (!reimbDesc) reimbDesc = desc;
      } else {
        laborSubtotal = Number((laborSubtotal + amt).toFixed(2));
        if (!primaryDesc) primaryDesc = desc;
      }
    }

    if (laborSubtotal <= 0) {
      laborSubtotal = Number(Math.max(0, parseFloat(existingBill.TotalAmt || 0) + loanDeductExisting - reimbSubtotal).toFixed(2));
    }

    const tax = computeSubcontractorTaxBreakdown(laborSubtotal, cleanHst, reimbSubtotal, loanDeductExisting);
    const prevTotal = Number(parseFloat(existingBill.TotalAmt || 0).toFixed(2));
    const hstDeltaToTransfer = Number(Math.max(0, tax.totalAmount - prevTotal).toFixed(2));

    const hstTaxCodeRef = await resolveQboTaxCode(activeCfg, true);
    const exemptTaxCodeRef = await resolveQboTaxCode(activeCfg, false);

    const updatedLines = lines.map((ln, idx) => {
      const desc = String(ln.Description || '');
      const amt = Number(parseFloat(ln.Amount || 0).toFixed(2));
      const isExemptLine = amt < 0 || /reimburs|receipt|pass-through|advance\s*repayment|loan\s*repayment/i.test(desc);
      return {
        Id: ln.Id || String(idx + 1),
        Amount: amt,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: desc,
        AccountBasedExpenseLineDetail: {
          ...(ln.AccountBasedExpenseLineDetail || {}),
          TaxCodeRef: { value: String(isExemptLine ? exemptTaxCodeRef.value : hstTaxCodeRef.value) }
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
    const finalTotal = finalBill.TotalAmt !== undefined
      ? Number(parseFloat(finalBill.TotalAmt).toFixed(2))
      : tax.totalAmount;

    const workerName = resolveWorkerDisplayName(matchedWorker, finalBill.VendorRef?.name || 'Contractor');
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
      loanDeduction: loanDeductExisting,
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
      loanDeduction: loanDeductExisting,
      hstNumber: cleanHst,
      hstAmount: tax.hstAmount,
      amount: finalTotal,
      txnDate: voucherItem.txnDate,
      accountName: 'Subcontractors'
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
      loanDeduction: loanDeductExisting,
      totalAmount: finalTotal,
      txnDate: voucherItem.txnDate,
      context: 'Amended w/ HST'
    });

    recordFinanceMetric('admin_hours_eliminated', 1);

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
      `👤 *Contractor:* ${workerName} (_${voucherItem.vendorName}_)\n` +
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
// 3K. SETTLED T-7 SATURDAY-TO-FRIDAY BOOKKEEPING DIGEST, LOAN RECONCILIATION
//     & 780-CHAR COLD PACKER (VANESSA — V6.5.8)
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
  await hydrateAllDurableFinanceQueues(activeCfg);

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

    const seenInFlightQboIds = new Set();
    const qboBills = liveBillsRes?.QueryResponse?.Bill || [];
    for (const b of qboBills) {
      const bDate = String(b.TxnDate || '');
      const idStr = String(b.Id);
      const totalAmt = Number(parseFloat(b.TotalAmt || 0).toFixed(2));

      if (!useRolling && bDate && bDate > endIso) {
        seenInFlightQboIds.add(idStr);
        continue;
      }
      if (bDate && bDate < startIso) continue;

      const hstAmt = Number(parseFloat(b.TxnTaxDetail?.TotalTax || 0).toFixed(2));
      let reimbAmt = 0;
      let loanDeductAmt = 0;
      let primaryAcctName = 'Subcontractors';

      for (const ln of (b.Line || [])) {
        const lnAmt = parseFloat(ln.Amount) || 0;
        const lnDesc = String(ln.Description || '');
        const lnAcct = ln.AccountBasedExpenseLineDetail?.AccountRef?.name || '';
        if (lnAmt < 0 || /advance\s*repayment|loan\s*repayment/i.test(lnDesc)) {
          loanDeductAmt = Number((loanDeductAmt + Math.abs(lnAmt)).toFixed(2));
        } else if (/reimburs|receipt|pass-through/i.test(lnDesc)) {
          reimbAmt = Number((reimbAmt + lnAmt).toFixed(2));
        } else if (lnAcct) {
          primaryAcctName = lnAcct;
        }
      }
      billsByKey.set(idStr, {
        kind: 'SUBCONTRACTOR_BILL',
        qboBillId: idStr,
        docNumber: b.DocNumber || idStr,
        vendorName: b.VendorRef?.name || 'Supplier',
        accountName: primaryAcctName,
        totalAmount: totalAmt,
        hstAmount: hstAmt,
        reimbursement: reimbAmt,
        loanDeduction: loanDeductAmt,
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
          accountName: firstLine?.AccountBasedExpenseLineDetail?.AccountRef?.name || 'Tools and Supplies',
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
  const openLoans = listAllActiveWorkerLoans(activeCfg);

  const retryMapRef = typeof activeCfg?.getQboRetryVoucherMap === 'function'
    ? activeCfg.getQboRetryVoucherMap()
    : (activeCfg?.pendingQboRetryVouchers instanceof Map ? activeCfg.pendingQboRetryVouchers : null);
  const pendingQboRetriesCount = retryMapRef ? (retryMapRef.size || 0) : 0;

  const totalApPosted = Number(bills.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0).toFixed(2));
  const totalReimbPosted = Number(bills.reduce((s, b) => s + (Number(b.reimbursement) || 0), 0).toFixed(2));
  const totalLoanRepaidOnBills = Number(bills.reduce((s, b) => s + (Number(b.loanDeduction) || 0), 0).toFixed(2));
  const totalHstOnBills = Number(bills.reduce((s, b) => s + (Number(b.hstAmount) || 0), 0).toFixed(2));
  const totalCompanyCard = Number(companyReceipts.reduce((s, c) => s + (Number(c.totalAmount) || 0), 0).toFixed(2));
  const totalRentCollected = Number(rentReceipts.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0).toFixed(2));
  const totalOpenLoansCad = Number(openLoans.reduce((s, l) => s + (Number(l.remainingCad) || 0), 0).toFixed(2));

  const periodLabel = useRolling
    ? `Rolling ${Math.max(1, Number(lookbackDays || 7))}d (${startIso} → ${endIso})`
    : `Settled Sat–Fri Cycle (${startIso} → ${endIso})`;

  const billLines = bills.length > 0
    ? bills.map(b => {
        const docStr = String(b.docNumber || '');
        const isImmediate = /^RMB-/i.test(docStr);
        const isReclassLabor = /^LABOR-/i.test(docStr);
        const isBonus = /^BONUS-/i.test(docStr);
        const hstPart = b.hstAmount > 0 ? ` | HST $${b.hstAmount.toFixed(2)}` : '';
        const reimbPart = b.reimbursement > 0
          ? ` | ${isImmediate ? '⚡ Immediate Reimb' : `Incl. $${b.reimbursement.toFixed(2)} Receipts`}`
          : (isReclassLabor ? ' | 👷 Reclassified Labor' : (isBonus ? ' | 🎁 Bonus' : ''));
        const loanPart = (b.loanDeduction || 0) > 0 ? ` | 🏦 -$${Number(b.loanDeduction).toFixed(2)} Advance Repaid` : '';
        return `• *${b.vendorName}* (Bill #${b.docNumber}): *$${b.totalAmount.toFixed(2)}*${hstPart}${reimbPart}${loanPart}`;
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

  const loansBlock = openLoans.length > 0
    ? `\n\n🏦 *OPEN 0% SUBCONTRACTOR ADVANCES (${openLoans.length} — Remaining: $${totalOpenLoansCad.toFixed(2)} CAD):*\n` +
      openLoans.map(l => `• *${l.workerName}* (_${l.vendorName}_): *$${l.remainingCad.toFixed(2)} CAD* _(of $${l.initialCad.toFixed(2)})_`).join('\n')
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

  const loanDigestSubtitle = totalLoanRepaidOnBills > 0
    ? `, & -$${totalLoanRepaidOnBills.toFixed(2)} Advance Principal Repaid`
    : '';

  const fullText = (
    `📚 *TITAN OS | WEEKLY BOOKKEEPING DIGEST*\n` +
    `🗓️ *Period:* ${periodLabel}\n` +
    `──────────────────────────────\n` +
    `💸 *QBO AP BILLS (${bills.length} — Net Payable: $${totalApPosted.toFixed(2)} CAD):*\n` +
    `_(Includes $${totalHstOnBills.toFixed(2)} ITC HST, $${totalReimbPosted.toFixed(2)} Reimbursed Receipts${loanDigestSubtitle})_\n` +
    `${billLines}\n\n` +
    `🏢 *COMPANY CARD / FLOAT EXPENSES IN QBO (${companyReceipts.length} — Total: $${totalCompanyCard.toFixed(2)}):*\n` +
    `${companyLines}` +
    `${rentBlock}` +
    `${loansBlock}` +
    `${openLines}` +
    `${inFlightFooter}` +
    `${retryFooter}\n` +
    `──────────────────────────────\n` +
    `_Synchronized live against QuickBooks Online Subcontractors AP, Expense & SalesReceipt ledgers._`
  ).slice(0, 4000);

  if (opts.returnStructured === true) {
    const topBillCompact = bills.slice(0, 6).map(b => `${b.vendorName} #${b.docNumber} $${b.totalAmount.toFixed(2)}`).join('; ');
    const maxColdChars = Number(activeCfg?.meta?.opsAlertMaxDetailChars) || 780;
    const coldPackedDetails = (
      `Settled ${startIso}..${endIso}: AP Bills (${bills.length})=$${totalApPosted.toFixed(2)} CAD [ITC HST $${totalHstOnBills.toFixed(2)}, Reimb $${totalReimbPosted.toFixed(2)}` +
      (totalLoanRepaidOnBills > 0 ? `, LoanRepaid -$${totalLoanRepaidOnBills.toFixed(2)}` : '') + `]` +
      (topBillCompact ? ` (${topBillCompact})` : '') +
      ` | Corp Card *9840 (${companyReceipts.length})=$${totalCompanyCard.toFixed(2)}` +
      (rentReceipts.length > 0 ? ` | Rent (${rentReceipts.length})=$${totalRentCollected.toFixed(2)}` : '') +
      (openLoans.length > 0 ? ` | Open 0% Advances=$${totalOpenLoansCad.toFixed(2)}` : '') +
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
  const sendDigestMsg = (target, text) =>
    invokeFinanceTextSend(activeCfg, rawSendWhatsAppMessage, target, text);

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
// === END OF FINANCE.JS CHUNK 9 OF 10 ===
// === START OF FINANCE.JS CHUNK 10 OF 10 ===
// ====================================================================
// 4. SUBCONTRACTOR & PROJECT CHANGE-ORDER ENGINE (PHYSICAL FILE-URI USPA vs. HURRICANE ISOLATION)
// ====================================================================

/**
 * Physical `file_uri` USPA vs. Hurricane Blueprint Isolator for Quotes, Invoices & Change-Orders:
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

async function handleConversationalChangeOrder(
  config,
  nlp,
  dispatchTarget,
  oracleFileURIs,
  sendWhatsAppMessage,
  sendWhatsAppButtons,
  callerIdentity = null
) {
  const activeCfg = captureFinanceConfig(config) || config;
  const { sendMsg, sendBtns } = wrapFinanceSenders(activeCfg, sendWhatsAppMessage, sendWhatsAppButtons);
  const submitterName = sanitizeUtf8MojibakeText(callerIdentity?.name || 'Field Operative');
  const rawInput = typeof nlp === 'string' ? nlp : (nlp?.transcript_en || nlp?.raw_text || '');
  const siteNameTarget = sanitizeUtf8MojibakeText(
    (typeof nlp === 'object' && nlp !== null ? (nlp.referenced_site_name || nlp.qbo_customer_name) : '') || 'Active Site'
  );
  const boundModelHint = String(
    (typeof nlp === 'object' && nlp !== null ? (nlp.site?.fields?.['Model Type'] || nlp.model_type || '') : '') || ''
  );
  const isExplicitHurricane = /\bhurricane\b|\b160\s*mph\b|\bhigh[-\s]*wind\s+hurricane\b/i.test(
    `${rawInput} ${siteNameTarget} ${boundModelHint}`
  );

  await sendMsg(dispatchTarget, '⏳ Pricing change-order against technical blueprints & standard rate sheets...');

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

    let computedLineSum = 0;
    const qboLines = [];
    for (const item of (Array.isArray(changeOrder.line_items) ? changeOrder.line_items : [])) {
      const cleanDesc = sanitizeUtf8MojibakeText(item.description || 'Change-Order Scope Adjustment');
      const itemRef = await resolveCategoryItemRef(activeCfg, item.category, cleanDesc);
      const lineAmt = Number(parseCommaSafeCurrency(item.amount || 0).toFixed(2));
      const qtyNum = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
      const unitNum = item.unit_price !== undefined
        ? Number(parseCommaSafeCurrency(item.unit_price).toFixed(2))
        : Number((lineAmt / qtyNum).toFixed(2));
      computedLineSum = Number((computedLineSum + lineAmt).toFixed(2));

      qboLines.push({
        Amount: lineAmt,
        DetailType: 'SalesItemLineDetail',
        Description: cleanDesc,
        SalesItemLineDetail: {
          Qty: qtyNum,
          UnitPrice: unitNum,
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
    const subtotalBase = parseCommaSafeCurrency(changeOrder.total_amount) || computedLineSum;
    const totalFormatted = subtotalBase.toFixed(2);
    const finalTotal = qboRes.Estimate.TotalAmt !== undefined
      ? Number(parseFloat(qboRes.Estimate.TotalAmt).toFixed(2))
      : subtotalBase;

    const breakdownText = (Array.isArray(changeOrder.line_items) ? changeOrder.line_items : [])
      .map(i => `• ${sanitizeUtf8MojibakeText(String(i.description || '')).replace(/\n/g, ' ').slice(0, 34)}.. (x${i.quantity || 1}): $${parseCommaSafeCurrency(i.amount).toFixed(2)}`)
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
                 `💵 *Total (Inc. Tax):* $${finalTotal.toFixed(2)} CAD\n` +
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
 * Symmetrical QuickBooks Customer Resolver with Automatic Error `6240` Name-Collision Healing:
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
  await sendMsg(dispatchTarget, '⏳ Deconstructing multi-line scope against architectural blueprints & tax engine...');

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = parseCommaSafeCurrency(nlp.qbo_amount) || 70000;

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
    const lineAmt = Number(parseCommaSafeCurrency(item.amount || 0).toFixed(2));
    const qtyNum = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
    const unitNum = item.unit_price !== undefined
      ? Number(parseCommaSafeCurrency(item.unit_price).toFixed(2))
      : Number((lineAmt / qtyNum).toFixed(2));
    const cleanDesc = sanitizeUtf8MojibakeText(item.description || '');
    computedSubtotal = Number((computedSubtotal + lineAmt).toFixed(2));
    const itemRef = await resolveCategoryItemRef(activeCfg, item.category, cleanDesc);

    qboLines.push({
      Amount: lineAmt,
      DetailType: 'SalesItemLineDetail',
      Description: cleanDesc,
      SalesItemLineDetail: {
        Qty: qtyNum,
        UnitPrice: unitNum,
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
      `• *${li.category}:* $${parseCommaSafeCurrency(li.amount).toFixed(2)} ${li.taxable ? '(+HST)' : '(Exempt)'}\n${sanitizeUtf8MojibakeText(li.description || '')}`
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
  await sendMsg(dispatchTarget, '⏳ Generating formal multi-line invoice...');

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = parseCommaSafeCurrency(nlp.qbo_amount) || 70000;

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
    const lineAmt = Number(parseCommaSafeCurrency(item.amount || 0).toFixed(2));
    const qtyNum = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
    const unitNum = item.unit_price !== undefined
      ? Number(parseCommaSafeCurrency(item.unit_price).toFixed(2))
      : Number((lineAmt / qtyNum).toFixed(2));
    const cleanDesc = sanitizeUtf8MojibakeText(item.description || '');
    computedSubtotal = Number((computedSubtotal + lineAmt).toFixed(2));
    const itemRef = await resolveCategoryItemRef(activeCfg, item.category, cleanDesc);

    qboLines.push({
      Amount: lineAmt,
      DetailType: 'SalesItemLineDetail',
      Description: cleanDesc,
      SalesItemLineDetail: {
        Qty: qtyNum,
        UnitPrice: unitNum,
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
//    WITH CONTRACTOR-PAYROLL PRECEDENCE GUARD, COMMA-SAFE CURRENCY & PAYROLL-PILL GOVERNANCE
// ====================================================================

function pruneExpiredRentClaims() {
  const now = Date.now();
  for (const [claimId, entry] of pendingRentClaimsById.entries()) {
    if (now - (entry.createdAtMs || 0) > RENT_CLAIM_HOLD_TTL_MS) {
      pendingRentClaimsById.delete(claimId);
    }
  }
}

/**
 * Guardrail Helper (`isPersonalRentNeedOrEquipmentRentalNotTenantPayment` — V6.5.8):
 * Prevents two common field false-positives from triggering a tenant monthly rent `SalesReceipt`:
 * 1. An installer requesting payout/hours/advances *"because I need to pay my rent today"* (Alexis 12:49 PM bug).
 * 2. Jobsite equipment, scissor-lift, bin, forklift, trailer, or tool rentals (`"scissor lift rental"`).
 */
function isPersonalRentNeedOrEquipmentRentalNotTenantPayment(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return false;
  if (hasContractorPayrollPrecedenceCues(s)) return true;

  // Worker asking Bounce Padel to pay THEM so they can pay their own landlord
  if (
    /\b(?:need\s+to\s+pay\s+(?:my\s+)?rent|have\s+to\s+pay\s+(?:my\s+)?rent|to\s+pay\s+my\s+rent|cover\s+my\s+rent|for\s+my\s+rent|help\s+with\s+(?:my\s+)?rent)\b/i.test(s) &&
    /\b(?:pay\s+me|send\s+me|receive|payment\s+request|my\s+pay(?:ment)?|unpaid|advance|loan|hours?|court|turf|instal)\b/i.test(s)
  ) {
    return true;
  }

  // Construction equipment / tool / disposal bin / vehicle rental
  if (
    /\b(?:scissor\s*lift|boom\s*lift|forklift|telehandler|bin|dumpster|trailer|truck|van|car|tool|hammer\s*drill|generator|equipment|cooper|sunbelt|united|proline)\s+rent(?:al)?\b/i.test(s) ||
    /\brent(?:ed|ing)\s+(?:a\s+|an\s+|the\s+)?(?:scissor\s*lift|forklift|lift|bin|dumpster|trailer|truck|tool|drill|equipment)\b/i.test(s)
  ) {
    return true;
  }

  return false;
}

/**
 * Extracts a comma-safe monthly rent dollar amount (`$800`, `$1,200.00`, `850 CAD`) while
 * ignoring 4-digit calendar years (`2024..2035`) when someone writes `"paid rent for January 2027"`.
 */
function extractCommaSafeRentAmountCad(rawText = '') {
  const explicitAmounts = extractAllCommaSafeDollarAmounts(rawText);
  for (const val of explicitAmounts) {
    if (val >= 50 && val <= 10000) {
      return Number(val.toFixed(2));
    }
  }

  const bareRx = /\b(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{3,4}(?:\.\d{1,2})?)\b/g;
  let m;
  while ((m = bareRx.exec(String(rawText || ''))) !== null) {
    const token = m[1].replace(/,/g, '');
    const val = parseFloat(token);
    if (!Number.isFinite(val)) continue;
    // Never mistake a 4-digit calendar year (e.g. "December 2026" or "January 2027") for a dollar rent amount!
    if (Number.isInteger(val) && val >= 2024 && val <= 2035 && !m[1].includes(',')) {
      continue;
    }
    if (val >= 50 && val <= 10000) {
      return Number(val.toFixed(2));
    }
  }

  return DEFAULT_MONTHLY_RENT_CAD;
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
      tenantLanguage: claim.tenantLanguage || 'en',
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
    const rentAmount = Number(parseCommaSafeCurrency(claim.amountCad || DEFAULT_MONTHLY_RENT_CAD).toFixed(2));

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
          Amount: rentAmount,
          DetailType: 'SalesItemLineDetail',
          Description: `Monthly Rent Payment — ${claim.rentalPeriodLabel} (${claim.paymentMethodLabel})`,
          SalesItemLineDetail: {
            Qty: 1,
            UnitPrice: rentAmount,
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
            Amount: rentAmount,
            DetailType: 'SalesItemLineDetail',
            Description: `Monthly Rent Payment — ${claim.rentalPeriodLabel} (${claim.paymentMethodLabel})`,
            SalesItemLineDetail: {
              Qty: 1,
              UnitPrice: rentAmount,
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
      amountCad: rentAmount,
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

    const tenantLang = claim.tenantLanguage || resolveWorkerPreferredLanguage(activeCfg, null, claim.tenantPhone);
    const caption = buildLocalizedRentVoucherCaption({
      tenantLanguage: tenantLang,
      voucherNumber: cleanVoucherRef,
      tenantName: customerName,
      rentalPeriodLabel: claim.rentalPeriodLabel,
      paymentMethodLabel: claim.paymentMethodLabel,
      amountCad: rentAmount,
      qboSalesReceiptId
    });

    let tenantPdfDelivered = false;
    let tenantColdQueued = false;
    const cleanTenantPhone = normalizeE164Digits(claim.tenantPhone);
    const payrollApprovers = await resolvePayrollApproverPhones(activeCfg);
    const targetAdminPhones = approverTarget
      ? [normalizeE164Digits(approverTarget)]
      : payrollApprovers;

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

    const tenantDeliveryLabel = tenantPdfDelivered
      ? 'Delivered on WhatsApp'
      : (tenantColdQueued ? 'Sent Vault link + queued PDF auto-drop on reply' : 'Copy attached here to forward');

    const adminCaption =
      `✅ *RENT POSTED TO QUICKBOOKS (#${cleanVoucherRef})*\n` +
      `• *Tenant:* ${customerName} (_${customerRef.name}_)\n` +
      `• *Period:* ${claim.rentalPeriodLabel}\n` +
      `• *Amount:* *$${rentAmount.toFixed(2)} CAD* (${claim.paymentMethodLabel})\n` +
      `• *QBO SalesReceipt:* #${qboSalesReceiptId}${depositAccount?.name ? ` → _${depositAccount.name}_` : ''}\n` +
      `• *QBO PDF Attached:* ${qboAttached ? 'Yes' : 'No'}\n` +
      `• *Tenant Voucher Sent:* ${tenantDeliveryLabel}`;

    for (const adminPhone of targetAdminPhones) {
      if (adminPhone && adminPhone !== cleanTenantPhone) {
        await uploadAndSendWhatsAppPdfDocument(
          activeCfg,
          adminPhone,
          pdfBuffer,
          pdfFileName,
          adminCaption,
          signedVaultUrl,
          sendMsg,
          { bypassColdWindowCheck: true }
        );
      }
    }

    recordSettledBookkeepingEvent({
      kind: 'RENT_SALES_RECEIPT',
      voucherNumber: cleanVoucherRef,
      qboSalesReceiptId,
      tenantName: customerName,
      rentalPeriodLabel: claim.rentalPeriodLabel,
      paymentMethodLabel: claim.paymentMethodLabel,
      totalAmount: rentAmount,
      txnDate: issueDate
    });

    const writer = airtableWriteWithAutoDrop || activeCfg?.airtableWriteWithAutoDrop;
    if (typeof writer === 'function') {
      if (claim.dailyAssignmentRecordId) {
        writer('Daily Assignments', {
          'Status': 'Complete',
          'Notes': `[RENT_CLAIM_POSTED #${cleanVoucherRef}] $${rentAmount.toFixed(2)} CAD (${claim.paymentMethodLabel}) for ${claim.rentalPeriodLabel} — ${customerName} (QBO SalesReceipt #${qboSalesReceiptId})`
        }, claim.dailyAssignmentRecordId).catch(() => {});
      }
      writer('Event Log', {
        'Event Type': 'RENT_RECEIPT_POSTED_QBO',
        'Notes': `[#${cleanVoucherRef}] $${rentAmount.toFixed(2)} CAD (${claim.paymentMethodLabel}) for ${claim.rentalPeriodLabel} — ${customerName} (QBO SalesReceipt #${qboSalesReceiptId})`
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
  const { sendMsg } = wrapFinanceSenders(activeCfg, rawSendWhatsAppMessage, rawSendWhatsAppButtons);

  try {
    pruneExpiredRentClaims();

    const rawText = typeof rawInputOrNlp === 'string'
      ? rawInputOrNlp.trim()
      : String(rawInputOrNlp?.transcript_en || rawInputOrNlp?.raw_text || '').trim();

    if (!rawText) return { handled: false };

    // 1. CRITICAL V6.5.8 PRECEDENCE GUARD:
    // Yield immediately whenever the message contains court/turf/hours payroll cues, personal rent-need explanations
    // ("because I need to pay my rent today"), or jobsite equipment/lift/bin rentals!
    if (isPersonalRentNeedOrEquipmentRentalNotTenantPayment(rawText)) {
      return { handled: false, yieldedToContractorPayroll: true };
    }

    const hasRentWord = /\b(rent)\b/i.test(rawText);
    const hasPaymentIntent = /\b(paid|pay|paying|sent|send|sending|e-?transfer|etransfer|interac|cash|received|got|voucher|receipt|\$\s*\d{1,3}(?:,\d{3})*|\b800\b)\b/i.test(rawText);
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
    let extractedTenantName = resolveWorkerDisplayName(
      senderWorker,
      callerIdentity?.name || process.env.QBO_RENT_TENANT_NAME || 'Sub-Tenant'
    );

    if (isPayrollAdmin && Array.isArray(liveWorkers)) {
      const lowerMsg = rawText.toLowerCase();
      let mentionedWorker = liveWorkers.find(w => {
        const wPhone = normalizeE164Digits(w?.fields?.['WhatsApp Number'] || '');
        if (wPhone === callerPhone) return false;
        const fullName = resolveWorkerDisplayName(w, w?.fields?.['Full Name'] || '');
        const rawFull = String(w?.fields?.['Full Name'] || '').trim();
        const firstName = fullName.split(/\s+/)[0] || '';
        return (fullName.length > 2 && lowerMsg.includes(fullName.toLowerCase())) ||
               (rawFull.length > 2 && lowerMsg.includes(rawFull.toLowerCase())) ||
               (firstName.length >= 3 && new RegExp(`\\b${firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(rawText));
      }) || null;

      if (!mentionedWorker) {
        const fromMatch = rawText.match(/\b(?:from|for|by)\s+([A-Za-z][A-Za-z'-]{1,22}(?:\s+[A-Za-z][A-Za-z'-]{1,22})?)\b/);
        if (fromMatch && !/^(January|February|March|April|May|June|July|August|September|October|November|December|Rent|Cash|Interac)$/i.test(fromMatch[1])) {
          const candidateHint = fromMatch[1].trim();
          const aliasResolved = resolveFreshWorkerRecord(liveWorkers, null, null, candidateHint, candidateHint, '');
          if (aliasResolved && normalizeE164Digits(aliasResolved.fields?.['WhatsApp Number'] || '') !== callerPhone) {
            mentionedWorker = aliasResolved;
          } else {
            extractedTenantName = sanitizeUtf8MojibakeText(candidateHint);
          }
        } else if (process.env.QBO_RENT_TENANT_NAME) {
          extractedTenantName = sanitizeUtf8MojibakeText(String(process.env.QBO_RENT_TENANT_NAME).trim());
        }
      }

      if (mentionedWorker) {
        targetTenantWorker = mentionedWorker;
        extractedTenantName = resolveWorkerDisplayName(mentionedWorker, extractedTenantName);
      }
    }

    const tenantPhone = isPayrollAdmin
      ? normalizeE164Digits(targetTenantWorker?.fields?.['WhatsApp Number'] || process.env.QBO_RENT_TENANT_PHONE || '')
      : callerPhone;
    const tenantLanguage = resolveWorkerPreferredLanguage(activeCfg, targetTenantWorker, tenantPhone);

    // 2. Comma-safe & year-safe rent amount extraction (`$1,200` -> `1200`, `"January 2027"` -> `$800` default)
    const amountCad = extractCommaSafeRentAmountCad(rawText);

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

    const explicitYearMatch = rawText.match(/\b(202[5-9]|203\d)\b/);
    const targetYear = explicitYearMatch
      ? parseInt(explicitYearMatch[1], 10)
      : ((monthName === 'January' && currentMonthIdx === 11) ? currentYear + 1 : currentYear);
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
      tenantLanguage,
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

    let tenantAck =
      `🏠 *Rent Payment Notice Logged*\n` +
      `Got it, *${extractedTenantName}* — your *$${amountCad.toFixed(2)} CAD* (${paymentMethodLabel}) rent note for *${rentalPeriodLabel}* has been sent to Payroll for confirmation. Your official PDF Rent Voucher will arrive right here in WhatsApp once cleared!`;
    if (tenantLanguage !== 'en' && !/^en/i.test(tenantLanguage) && typeof activeCfg?.translateTextToTargetLanguage === 'function') {
      tenantAck = await activeCfg.translateTextToTargetLanguage(tenantAck, tenantLanguage).catch(() => tenantAck);
    }
    await sendMsg(dispatchTarget, tenantAck);

    const approvalCard =
      `🏠 *TITAN OS | RENT PAYMENT CONFIRMATION*\n` +
      `──────────────────────────────\n` +
      `👤 *Tenant:* *${extractedTenantName}*${tenantPhone ? ` (+${tenantPhone})` : ''}\n` +
      `📅 *Period:* ${rentalPeriodLabel}\n` +
      `💳 *Method:* ${paymentMethodLabel}\n` +
      `💰 *Amount:* *$${amountCad.toFixed(2)} CAD*\n` +
      `💬 *Note:* "${sanitizeUtf8MojibakeText(rawText.slice(0, 140))}"\n` +
      `──────────────────────────────\n` +
      `Tap below once funds are in hand / deposited to post the QuickBooks SalesReceipt & send *${extractedTenantName}* their official PDF Rent Voucher.`;

    const rentButtons = [
      { id: `RENT_CONFIRM_${claim.claimId}`, title: 'Confirm & Send PDF' },
      { id: `RENT_SKIP_${claim.claimId}`, title: 'Hold / Skip' }
    ];

    // 3. Route strictly to active `Payroll` pill holders in `Workers` via unified dispatcher
    await dispatchCardToPayrollPillApprovers(activeCfg, {
      cardText: approvalCard,
      buttons: rentButtons,
      alertTitle: `Rent Notice — ${extractedTenantName}`,
      alertDetails: `$${amountCad.toFixed(2)} CAD (${rentalPeriodLabel}) — reply "Pending" to confirm.`,
      requestedBy: extractedTenantName,
      preloadedWorkers: liveWorkers,
      rawSendWhatsAppButtons,
      rawSendWhatsAppMessage
    });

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
    const isConfirm = /^RENT_CONFIRM_/i.test(raw);
    const isSkip = /^RENT_SKIP_/i.test(raw);
    if (!isConfirm && !isSkip) return null;

    const claimId = raw.replace(/^RENT_(?:CONFIRM|SKIP)_/i, '').trim();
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
          'Notes': `[RENT_CLAIM_SKIPPED #${claim.claimId}] Held by Payroll for ${claim.tenantName} ($${Number(claim.amountCad || 0).toFixed(2)} — ${claim.rentalPeriodLabel}).`
        }, claim.dailyAssignmentRecordId).catch(() => {});
      }
      await sendMsg(
        dispatchTarget,
        `⏸️ Held rent claim for *${claim.tenantName}* ($${Number(claim.amountCad || 0).toFixed(2)} — ${claim.rentalPeriodLabel}). Nothing posted to QuickBooks.`
      );
      return { ok: true, skipped: true, claimId };
    }

    await sendMsg(
      dispatchTarget,
      `⏳ Posting *$${Number(claim.amountCad || 0).toFixed(2)} CAD* rent receipt for *${claim.tenantName}* (${claim.rentalPeriodLabel}) to QuickBooks & dispatching PDF voucher...`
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

// ====================================================================
// 9. UNIFIED V6.5.8 EXPORTS MANIFEST (100% BACKWARDS & FORWARDS COMPATIBLE)
// ====================================================================

module.exports = {
  // Live Synchronized Maps & Queues
  pendingReceiptTriages,
  pendingReceiptsById,
  pendingPayoutBatches,
  pendingRentClaimsById,
  pendingColdPdfDeliveries,
  activeWorkerLoansByKey,
  pendingLoanIssuanceRequests,
  recentFadedZeroReceiptsByPhone,

  // Clock, Mojibake, Comma-Safe Currency, Ordinal & Precedence Guards
  recordFinanceMetric,
  getTorontoFinanceDateIso,
  getTorontoFinanceDateOffsetIso,
  sanitizeUtf8MojibakeText,
  parseCommaSafeCurrency,
  parseNumericCurrency,
  extractAllCommaSafeDollarAmounts,
  parseOrdinalOrCardinalUnits,
  hasContractorPayrollPrecedenceCues,
  isPersonalRentNeedOrEquipmentRentalNotTenantPayment,
  extractCommaSafeRentAmountCad,

  // Signature-Aware WhatsApp Senders & `Payroll`-Pill Card Dispatcher
  doesCallbackExpectLeadingConfig,
  invokeFinanceTextSend,
  invokeFinanceButtonsSend,
  wrapFinanceSenders,
  dispatchCardToPayrollPillApprovers,

  // Lookup, Worker Alias & `Payroll` / `Bookkeeping` Role-Pill RBAC
  findPendingReceiptByAnyRef,
  isConfirmedQboNumericBillId,
  getLastQboFaultSummary,
  resolveSettledSaturdayToFridayWindow,
  stageQboRetryVoucherOnConfig,
  normalizeReceiptActionArgs,
  rescueSingleReceiptFromAirtableByRef,
  isEntrySubcontractorLaborInvoice,
  selectModelScopedFinanceOracleDocs,
  fetchLiveWorkersPool,
  resolveFreshWorkerRecord,
  resolveWorkerDisplayName,
  resolveWorkerQboVendorName,
  workerIsFabricationOnlyRole,
  resolvePayrollApproverPhones,
  resolveBookkeepingPhones,
  isAuthorizedPayrollApprover,
  isExecutiveNonBillableWorker,
  normalizeHstNumber,
  computeSubcontractorTaxBreakdown,

  // QBO Transport, Single-Flight OAuth2, CRA T5018 `Subcontractors` & Symmetrical 6240 Entities
  syncQboCredentialsFromSupabase,
  refreshQboToken,
  qboApiRequest,
  getCachedCatalogItems,
  getCachedAccounts,
  syncInventoryQtyToQbo,
  resolveQboExpenseAccount,
  resolveQboLoanAdvanceAccount,
  resolveQboPaymentAccount,
  findOrCreateQboCustomer,
  findOrCreateQboVendor,
  createQboVendorBill,

  // Zero-Dependency 1-Page PDF 1.4 Generators, 6-Language Captions & Cold Auto-Drop
  buildSubcontractorVoucherPdfBuffer,
  buildSelfBillingVoucherPdfBuffer: buildSubcontractorVoucherPdfBuffer,
  generateSelfBillingPdfBuffer: buildSubcontractorVoucherPdfBuffer,
  buildWorkerLoanStatementPdfBuffer,
  buildRentReceiptVoucherPdfBuffer,
  buildLocalizedVoucherCaption,
  buildLocalizedLoanStatementCaption,
  buildLocalizedRentVoucherCaption,
  archiveBinaryToSupabaseVault,
  archivePdfToSupabaseVault,
  attachFileToQboEntity,
  uploadAndSendWhatsAppPdfDocument,
  enqueueColdPdfVoucherForAutoDrop,
  markQueuedPdfBouncedForAutoDrop,
  flushPendingColdPdfsForPhone,
  flushPendingColdPdfsForRecipient,

  // Smart 3-Button Receipt Triage, Faded-Slip Rescue & Zero-Resend Labor Reclassifier
  shouldPrioritizeCompanyCardButtonOnReceipt,
  buildReceiptTriageButtonsForEntry,
  buildReceiptTriageCardPayload,
  recoverFadedReceiptWithSpokenAmount,
  detectDirectReceiptActionCommand,
  handleReceiptUpload,
  handleReceiptDecision,
  handleImmediateReceiptReimbursement,
  getStagedReimbursableReceiptsForWorker,
  postCompanyExpenseReceiptToQbo,

  // Contractor Payroll, Same-Venue Court Rebinder, Bonuses & Interest-Free Worker Loans
  resolveSameVenueSiblingCourtsAndStrip,
  buildPayoutBatchApprovalCardAndButtons,
  rebindStagedPayoutBatchCourt,
  stageInstallerCourtPayouts,
  stageWeeklyHoursPayout,
  stageSubcontractorBonusPayout,
  getActiveLoanForWorker,
  listAllActiveWorkerLoans,
  computeLoanRepaymentTiersForPayout,
  persistWorkerLoanStateToAirtable,
  hydrateActiveWorkerLoansFromAirtable,
  detectWorkerLoanCommand,
  stageWorkerLoanIssuanceRequest,
  handleWorkerLoanCommand,
  handleWorkerLoanDecision,
  executeApprovedQboPayoutBatch,
  amendSubcontractorBillHst,

  // Durable Airtable Queue Hydrators & Settled T-7 Bookkeeping Digest
  hydratePendingReceiptsFromAirtable,
  hydratePendingPayoutBatchesFromAirtable,
  hydratePendingRentClaimsFromAirtable,
  hydrateAllDurableFinanceQueues,
  buildWeeklyBookkeepingDigest,
  dispatchBookkeepingWeeklyDigest,

  // Commercial Estimates, Sequential Numeric Invoices, Change-Orders, AR & Rent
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
// === END OF FINANCE.JS CHUNK 10 OF 10 ===
