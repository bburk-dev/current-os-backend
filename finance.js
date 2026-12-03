/**
 * TITAN OS V6.3.0 — HEADLESS FINANCE, PAYROLL-PILL RBAC, OUT-OF-POCKET HST RECEIPT
 * PASS-THROUGH VS. COMPANY CARD QBO ROUTING, BOOKKEEPING DIGEST, QBO INVENTORY SYNC & PDF VOUCHERS
 * Module: finance.js
 * Purpose: Intuit OAuth2 & Supabase Vault Sync (28s AbortController Guard for 45s QBO Limit),
 *          "Payroll" Role Pill Exclusive Approver Routing (Bob Only), "Bookkeeping" Role Pill
 *          Digest Routing (Vanessa), Hold-Until-Payout Out-of-Pocket Receipt Reimbursements
 *          (100% Gross Receipt Total incl. HST Pass-Through) vs. Reject/Company-Card/Home Depot
 *          Account Direct QBO Expense Routing, CRA 13% Ontario HST Subcontractor Bill & 1-Page
 *          Native PDF Tax Voucher Generator (with Reimbursed Expense Line Support), Non-Blocking
 *          QBO Inventory QtyOnHand Sync + QBO Item ID Auto-Backfill, AR Aging, & Oracle Estimates.
 */

const crypto = require('crypto');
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
const ONTARIO_HST_RATE = 0.13;

const pendingPayoutBatches = new Map();
const pendingReceiptsById = new Map(); // receiptId -> staged receipt object
const settledWeeklyEvents = []; // rolling in-memory ledger for Bookkeeping weekly digest (Vanessa)

// ====================================================================
// 0. SHARED UTILITIES, HST HELPERS, PAYROLL & BOOKKEEPING PILL RBAC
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
 * Computes subcontractor tax breakdown while keeping accepted out-of-pocket receipts
 * strictly as an untaxed 100% gross pass-through (receipt total already includes merchant HST).
 */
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
 * Resolves the WhatsApp E.164 destination(s) of active Workers holding the "Payroll"
 * role pill in Airtable (Bob only, keeping payroll & receipt triage noise-free).
 */
async function resolvePayrollApproverPhones(config, preloadedWorkers = null) {
  let workers = Array.isArray(preloadedWorkers) && preloadedWorkers.length > 0
    ? preloadedWorkers
    : null;

  if (!workers && typeof config?.getCachedWorkers === 'function') {
    try {
      workers = await config.getCachedWorkers();
    } catch (err) {
      console.warn('[Payroll RBAC] Worker cache lookup warning:', err.message);
    }
  }

  const botDigits = normalizeE164Digits(config?.meta?.botPhoneNumber || '12892217329');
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

  const fallbackAdmin = normalizeE164Digits(config?.meta?.targetVerifiedPhone || '14379287172');
  return fallbackAdmin ? [fallbackAdmin] : [];
}

/**
 * Resolves the WhatsApp E.164 destination(s) of active Workers holding the "Bookkeeping"
 * role pill in Airtable (e.g., Vanessa Jackson).
 */
async function resolveBookkeepingPhones(config, preloadedWorkers = null) {
  let workers = Array.isArray(preloadedWorkers) && preloadedWorkers.length > 0
    ? preloadedWorkers
    : null;

  if (!workers && typeof config?.getCachedWorkers === 'function') {
    try {
      workers = await config.getCachedWorkers();
    } catch (err) {
      console.warn('[Bookkeeping RBAC] Worker cache lookup warning:', err.message);
    }
  }

  const botDigits = normalizeE164Digits(config?.meta?.botPhoneNumber || '12892217329');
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
  const cleanCaller = normalizeE164Digits(callerPhoneOrThread);
  const masterPhone = normalizeE164Digits(config?.meta?.targetVerifiedPhone || '14379287172');
  if (cleanCaller && cleanCaller === masterPhone) return true;

  const approverPhones = await resolvePayrollApproverPhones(config);
  return approverPhones.includes(cleanCaller);
}

function buildMultipartBuffer(parts = [], boundary = `----TitanOSBoundary${crypto.randomUUID().replace(/-/g, '')}`) {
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
  const proEndpoint = String(config?.gemini?.endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent').trim();
  const flashEndpoint = proEndpoint.replace('gemini-2.5-pro', 'gemini-2.5-flash');
  const apiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();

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
    // Keep bounded in RAM (last 250 financial events)
    if (settledWeeklyEvents.length > 250) {
      settledWeeklyEvents.splice(0, settledWeeklyEvents.length - 250);
    }
  } catch (e) {}
}

// ====================================================================
// 0B. ZERO-DEPENDENCY NATIVE PDF VOUCHER GENERATOR (WITH RECEIPT PASS-THROUGH)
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
  txt(48, 735, 'F1', 9.5, 0.78, 0.84, 0.92, 'SUBCONTRACTOR SELF-BILLING INVOICE & TAX REMITTANCE VOUCHER');
  txt(48, 719, 'F1', 8.5, 0.62, 0.70, 0.80, 'Ontario, Canada  |  Accounts Payable & Subcontractor Compliance Ledger');

  txt(430, 754, 'F2', 11, 0.45, 0.92, 0.62, 'APPROVED FOR PAYMENT');
  txt(430, 737, 'F1', 9, 0.90, 0.94, 0.98, `Voucher #: ${docNumber || billId || 'ISSUED'}`);
  txt(430, 722, 'F1', 8.5, 0.75, 0.82, 0.90, `Issue Date: ${issueDate}`);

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
    cleanHst ? 0.06 : 0.40,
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
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.3.0 on ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
  txt(412, 72, 'F1', 8, 0.48, 0.53, 0.60, 'Bounce Padel Courts Ltd. - Confidential');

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

// ====================================================================
// 0C. SUPABASE ARCHIVAL, QBO ATTACHABLE UPLOAD & META WHATSAPP PDF SEND
// ====================================================================

async function archiveBinaryToSupabaseVault(config, fileBuffer, fileName, contentType = 'application/pdf', prefix = 'vouchers') {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !fileBuffer) return null;
  try {
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const safeName = String(fileName || 'artifact.bin').replace(/[^A-Za-z0-9._-]/g, '_');
    const objectPath = `${yyyy}/${mm}/${prefix}_${crypto.randomUUID().slice(0, 8)}_${safeName}`;
    const bucket = config.supabase.bucket || 'titan-private-media';

    const upRes = await fetch(`${config.supabase.url}/storage/v1/object/${bucket}/${objectPath}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': contentType
      },
      body: fileBuffer
    });
    if (!upRes.ok) return null;

    const signRes = await fetch(`${config.supabase.url}/storage/v1/object/sign/${bucket}/${objectPath}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 604800 })
    });
    if (!signRes.ok) return null;

    const signData = await signRes.json();
    return signData?.signedURL ? `${config.supabase.url}/storage/v1${signData.signedURL}` : null;
  } catch (err) {
    console.warn('[Supabase Vault Archival] Skipped:', err.message);
    return null;
  }
}

async function archivePdfToSupabaseVault(config, pdfBuffer, fileName) {
  return await archiveBinaryToSupabaseVault(config, pdfBuffer, fileName, 'application/pdf', 'vouchers');
}

async function attachFileToQboEntity(config, entityType, entityId, fileBuffer, fileName, mimeType = 'application/pdf', isRetry = false) {
  const companyId = String(config?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
  if (!companyId || !entityType || !entityId || !fileBuffer) return false;

  if (!config?.qbo?.accessToken || !config?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(config);
  }

  const baseUrl = String(config?.qbo?.baseUrl || 'https://quickbooks.api.intuit.com/v3/company')
    .trim()
    .replace(/\/+$/, '');
  const uploadUrl = `${baseUrl}/${companyId}/upload?minorversion=73`;

  const metadataJson = JSON.stringify({
    AttachableRef: [{
      EntityRef: {
        type: entityType,
        value: String(entityId)
      }
    }],
    FileName: fileName,
    ContentType: mimeType
  });

  const { boundary, buffer } = buildMultipartBuffer([
    {
      headers: [
        `Content-Disposition: form-data; name="file_metadata_01"; filename="attachment.json"`,
        `Content-Type: application/json; charset=UTF-8`
      ],
      body: Buffer.from(metadataJson, 'utf8')
    },
    {
      headers: [
        `Content-Disposition: form-data; name="file_content_01"; filename="${fileName}"`,
        `Content-Type: ${mimeType}`
      ],
      body: fileBuffer
    }
  ]);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), QBO_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${String(config?.qbo?.accessToken || '').trim()}`,
        'Accept': 'application/json',
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: buffer,
      signal: controller.signal
    });
    clearTimeout(timer);

    if (res.status === 401 && !isRetry) {
      await syncQboCredentialsFromSupabase(config);
      const refreshed = await refreshQboToken(config);
      if (refreshed) {
        return await attachFileToQboEntity(config, entityType, entityId, fileBuffer, fileName, mimeType, true);
      }
      return false;
    }

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      console.warn(`[QBO Upload Warning] Could not attach ${fileName} to ${entityType} #${entityId} (${res.status}): ${errTxt.slice(0, 140)}`);
      return false;
    }

    console.log(`[QBO Attachable] Attached ${fileName} to QBO ${entityType} #${entityId}.`);
    return true;
  } catch (err) {
    clearTimeout(timer);
    console.warn(`[QBO Upload Exception] ${fileName}:`, err.message);
    return false;
  }
}

function buildLocalizedVoucherCaption({
  workerLanguage,
  vendorName,
  docNumber,
  description,
  amountCad,
  hstNumber = null,
  hstAmountCad = 0,
  reimbursementCad = 0
}) {
  const lang = String(workerLanguage || 'English').trim().toLowerCase();
  const amtStr = `$${Number(amountCad || 0).toFixed(2)} CAD`;
  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(hstAmountCad || 0);
  const reimbVal = Number(reimbursementCad || 0);

  const hstLine = cleanHst && hstVal > 0 ? `\n🍁 *HST (13% | ${cleanHst}):* $${hstVal.toFixed(2)} CAD` : '';
  const reimbLineEn = reimbVal > 0 ? `\n🧾 *Receipts Reimbursed (100% Incl. HST):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLineEs = reimbVal > 0 ? `\n🧾 *Reembolso de Recibos (100% Inc. HST):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLineSw = reimbVal > 0 ? `\n🧾 *Marejesho ya Risiti (100% pamoja na HST):* $${reimbVal.toFixed(2)} CAD` : '';
  const reimbLinePa = reimbVal > 0 ? `\n🧾 *ਰਸੀਦਾਂ ਦੀ ਵਾਪਸੀ (100% HST ਸਮੇਤ):* $${reimbVal.toFixed(2)} CAD` : '';

  if (lang.startsWith('span')) {
    return (
      `🧾 *COMPROBANTE DE PAGO / FACTURA FISCAL*\n` +
      `──────────────────────────────\n` +
      `📄 *Ref:* #${docNumber}\n` +
      `👤 *Contratista:* ${vendorName}\n` +
      `🛠️ *Detalle:* ${description}${hstLine}${reimbLineEs}\n` +
      `💰 *Total Aprobado:* *${amtStr}*\n` +
      `──────────────────────────────\n` +
      `_Descarga y guarda este PDF adjunto para tus registros contables e impuestos._`
    );
  }

  if (lang.startsWith('swah')) {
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

  if (lang.startsWith('punj')) {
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
    `🧾 *SUBCONTRACTOR INVOICE / TAX VOUCHER*\n` +
    `──────────────────────────────\n` +
    `📄 *Invoice Ref:* #${docNumber}\n` +
    `👤 *Contractor:* ${vendorName}\n` +
    `🛠️ *Scope:* ${description}${hstLine}${reimbLineEn}\n` +
    `💰 *Total Approved:* *${amtStr}*\n` +
    `──────────────────────────────\n` +
    `_Download and save this attached PDF for your independent contractor tax records._`
  );
}

async function uploadAndSendWhatsAppPdfDocument(config, toPhone, pdfBuffer, fileName, captionText, signedBackupUrl = null, sendWhatsAppMessage = null) {
  const cleanDestination = normalizeE164Digits(toPhone);
  if (!cleanDestination || !config?.meta?.phoneNumberId || !config?.meta?.accessToken || !pdfBuffer) {
    return { ok: false, reason: 'Missing WhatsApp credentials or phone' };
  }

  const graphBase = String(config.meta.graphApiUrl || 'https://graph.facebook.com/v21.0').replace(/\/+$/, '');
  const mediaUploadUrl = `${graphBase}/${config.meta.phoneNumberId}/media`;
  const messagesUrl = `${graphBase}/${config.meta.phoneNumberId}/messages`;

  let mediaId = null;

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
          `Content-Disposition: form-data; name="file"; filename="${fileName}"`,
          `Content-Type: application/pdf`
        ],
        body: pdfBuffer
      }
    ]);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const upRes = await fetch(mediaUploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.meta.accessToken}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: buffer,
      signal: controller.signal
    });
    clearTimeout(timer);

    if (upRes.ok) {
      const upData = await upRes.json();
      mediaId = upData?.id || null;
    } else {
      const errTxt = await upRes.text().catch(() => '');
      console.warn(`[WhatsApp PDF Media Upload Warning] HTTP ${upRes.status}: ${errTxt.slice(0, 150)}`);
    }
  } catch (upErr) {
    console.warn('[WhatsApp PDF Media Upload Exception]:', upErr.message);
  }

  if (mediaId || signedBackupUrl) {
    const docObject = mediaId
      ? { id: mediaId, filename: fileName, caption: String(captionText || '').slice(0, 1020) }
      : { link: signedBackupUrl, filename: fileName, caption: String(captionText || '').slice(0, 1020) };

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const msgRes = await fetch(messagesUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.meta.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanDestination,
          type: 'document',
          document: docObject
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (msgRes.ok) {
        return { ok: true, mode: 'pdf_document' };
      }

      const errTxt = await msgRes.text().catch(() => '');
      console.warn(`[WhatsApp Document Send Warning] HTTP ${msgRes.status}: ${errTxt.slice(0, 160)}`);
    } catch (docErr) {
      console.warn('[WhatsApp Document Send Exception]:', docErr.message);
    }
  }

  if (typeof sendWhatsAppMessage === 'function') {
    const linkSuffix = signedBackupUrl ? `\n\n📥 *Download PDF Voucher:*\n${signedBackupUrl}` : '';
    const sentFallback = await sendWhatsAppMessage(cleanDestination, `${captionText}${linkSuffix}`);
    return { ok: Boolean(sentFallback), mode: 'text_link_fallback' };
  }

  return { ok: false, reason: 'Document and text fallback failed' };
}
// ====================================================================
// 1. QBO TRANSPORT, SUPABASE VAULT SYNC & OAUTH2 ROTATION
// ====================================================================

async function syncQboCredentialsFromSupabase(config) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return false;

  try {
    const url = `${config.supabase.url}/rest/v1/qbo_credentials?id=eq.primary_tenant&select=access_token,refresh_token,expires_at`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
        'Accept': 'application/json'
      }
    });

    if (!res.ok) {
      console.warn(`[QBO Vault] Supabase read returned HTTP ${res.status}`);
      return false;
    }

    const rows = await res.json();
    const record = Array.isArray(rows) ? rows[0] : null;
    if (!record || !record.access_token || record.access_token.includes('pending_auth')) {
      return false;
    }

    config.qbo.accessToken = String(record.access_token).trim();
    if (record.refresh_token) {
      config.qbo.refreshToken = String(record.refresh_token).trim();
    }

    const expiresAtMs = record.expires_at ? new Date(record.expires_at).getTime() : 0;
    if (expiresAtMs && Date.now() >= expiresAtMs - 300000 && config.qbo.refreshToken) {
      return await refreshQboToken(config);
    }

    return true;
  } catch (err) {
    console.warn('[QBO Vault] Failed to sync credentials from Supabase:', err.message);
    return false;
  }
}

async function refreshQboToken(config) {
  if (!config?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(config);
  }

  const clientId = String(config?.qbo?.clientId || process.env.QBO_CLIENT_ID || '').trim();
  const clientSecret = String(config?.qbo?.clientSecret || process.env.QBO_CLIENT_SECRET || '').trim();
  const refreshToken = String(config?.qbo?.refreshToken || process.env.QBO_REFRESH_TOKEN || '').trim();

  if (!clientId || !clientSecret || !refreshToken) {
    console.error('[QBO Auth] Missing clientId, clientSecret, or refreshToken for rotation.');
    return false;
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  try {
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
      config.qbo.accessToken = String(data.access_token).trim();
      if (data.refresh_token) {
        config.qbo.refreshToken = String(data.refresh_token).trim();
      }

      const expiresInSec = Number(data.expires_in) || 3600;
      const newExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();

      if (config.supabase?.url && config.supabase?.serviceRoleKey) {
        await fetch(`${config.supabase.url}/rest/v1/qbo_credentials?id=eq.primary_tenant`, {
          method: 'PATCH',
          headers: {
            'apikey': config.supabase.serviceRoleKey,
            'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            access_token: config.qbo.accessToken,
            refresh_token: config.qbo.refreshToken,
            expires_at: newExpiresAt,
            updated_at: new Date().toISOString()
          })
        }).catch(err => console.warn('[QBO Auth] Supabase vault persistence warning:', err.message));
      }

      console.log('[QBO Auth] Access token rotated and persisted to Supabase vault.');
      return true;
    }
  } catch (e) {
    console.error('[QBO Auth] Token rotation exception:', e.message);
  }
  return false;
}

async function qboApiRequest(config, pathOrQuery, method = 'GET', body = null, isRetry = false) {
  const companyId = String(config?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
  if (!companyId) {
    console.error('[QBO API Error] Missing QBO_COMPANY_ID.');
    return null;
  }

  if (!config?.qbo?.accessToken || !config?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(config);
  }

  const baseUrl = String(config?.qbo?.baseUrl || 'https://quickbooks.api.intuit.com/v3/company')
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
      'Authorization': `Bearer ${String(config?.qbo?.accessToken || '').trim()}`,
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
      console.warn('[QBO API] HTTP 401 received. Syncing vault & rotating token...');
      await syncQboCredentialsFromSupabase(config);
      const refreshed = await refreshQboToken(config);
      if (refreshed) {
        return await qboApiRequest(config, pathOrQuery, method, body, true);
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

/**
 * Non-blocking QBO Inventory QtyOnHand synchronization called by inventory.js.
 * Matches QBO Item by `QBO Item ID` or normalized SKU name, backfills `QBO Item ID`
 * into Airtable `Inventory` when discovered, and adjusts QBO `QtyOnHand` if tracked as Inventory.
 */
async function syncInventoryQtyToQbo(config, {
  skuName,
  qboItemId = null,
  newQty,
  recordId = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  try {
    const companyId = String(config?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
    if (!companyId || newQty === undefined || newQty === null) {
      return { ok: false, skipped: true, reason: 'No QBO company configured or empty qty' };
    }

    const cleanTargetQty = Number(parseFloat(newQty).toFixed(2));
    if (!Number.isFinite(cleanTargetQty) || cleanTargetQty < 0) {
      return { ok: false, skipped: true, reason: 'Invalid numeric quantity' };
    }

    let liveQboItem = null;
    const cleanQboId = qboItemId ? String(qboItemId).trim() : '';

    // 1. Fetch fresh Item directly by ID if QBO Item ID is already known (ensures fresh SyncToken)
    if (cleanQboId && /^\d+$/.test(cleanQboId)) {
      const idRes = await qboApiRequest(config, `select * from Item where Id = '${cleanQboId}' MAXRESULTS 1`);
      liveQboItem = idRes?.QueryResponse?.Item?.[0] || null;
    }

    // 2. Otherwise search QBO Catalog by exact or normalized SKU name
    if (!liveQboItem && skuName) {
      const catalog = await getCachedCatalogItems(config, false);
      const normTarget = String(skuName).trim().toLowerCase().replace(/\s+/g, ' ');
      const strippedTarget = normTarget.replace(/^(inv|cons|fast|fab)\s*-\s*/i, '').trim();

      const matchedCached = catalog.find(i => String(i.Name || '').trim().toLowerCase() === normTarget) ||
                            catalog.find(i => String(i.Sku || '').trim().toLowerCase() === normTarget) ||
                            catalog.find(i => String(i.Name || '').trim().toLowerCase() === strippedTarget);

      if (matchedCached?.Id) {
        const freshRes = await qboApiRequest(config, `select * from Item where Id = '${matchedCached.Id}' MAXRESULTS 1`);
        liveQboItem = freshRes?.QueryResponse?.Item?.[0] || matchedCached;

        // Backfill discovered QBO Item ID into Airtable Inventory so future syncs hit O(1)
        const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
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

    const accounts = await getCachedAccounts(config);
    const adjAccount = accounts.find(a => /inventory\s*shrinkage|inventory\s*adjustment|cost\s*of\s*goods\s*sold/i.test(`${a.Name} ${a.AccountSubType || ''}`)) ||
                       accounts.find(a => a.AccountType === 'Cost of Goods Sold') ||
                       accounts.find(a => a.AccountType === 'Expense');

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    // Attempt standard QBO InventoryAdjustment entity first (supported on QBO Plus / Advanced)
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

      const adjRes = await qboApiRequest(config, '/inventoryadjustment', 'POST', invAdjPayload);
      if (adjRes?.InventoryAdjustment?.Id) {
        console.log(`[QBO Inventory Sync] Updated "${liveQboItem.Name}" (#${liveQboItem.Id}) QtyOnHand ${currentQboQty} -> ${cleanTargetQty}`);
        return { ok: true, qboItemId: String(liveQboItem.Id), prevQty: currentQboQty, newQty: cleanTargetQty };
      }
    }

    // Fallback sparse Item update if InventoryAdjustment endpoint is unavailable on QBO tier
    const sparseItemRes = await qboApiRequest(config, '/item', 'POST', {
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
  } else if (/\b(meal|restaurant|food|beverage|coffee|cafe|lunch|dinner|grocer)/i.test(signal)) {
    matched = pool.find(a => /meal|entertainment|restaurant|food/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(fuel|gas|diesel|esso|petro|shell|uber|travel|flight|hotel|lodging|parking|toll)/i.test(signal)) {
    matched = pool.find(a => /travel|fuel|gas|vehicle\s*fuel|automobile/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`) && !/repair/i.test(a.Name || ''));
  } else if (/\b(oil\s*change|valvoline|napa|tire|vehicle\s*service|auto\s*repair|truck\s*repair)/i.test(signal)) {
    matched = pool.find(a => /auto\s*repair|vehicle\s*repair|repair.*maintenance/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(disposal|waste|recycling|dump|landfill)/i.test(signal)) {
    matched = pool.find(a => /disposal|waste|shop\s*expense|job\s*material|supplies/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(hardware|supplies|lumber|electric|sealant|silicone|home\s*depot|canadian\s*tire|mcmaster|material|reimburs)/i.test(signal)) {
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

async function resolveQboPaymentAccount(config) {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) return { value: "1", name: "Cash on Hand" };

  const matched = accounts.find(a => a.AccountType === 'Credit Card') ||
                  accounts.find(a => a.AccountType === 'Bank' && /checking|chequing|operating|cash/i.test(a.Name)) ||
                  accounts.find(a => a.AccountType === 'Bank') ||
                  accounts.find(a => a.AccountType === 'Other Current Asset') ||
                  accounts[0];

  return { value: String(matched.Id), name: matched.Name };
}

async function findOrCreateQboVendor(config, vendorDisplayName, phone = null) {
  if (!vendorDisplayName) return null;
  const cleanDisplay = String(vendorDisplayName).trim().replace(/\s+/g, ' ');
  if (!cleanDisplay || /^unknown\s*vendor$/i.test(cleanDisplay)) return null;

  const cacheKey = cleanDisplay.toLowerCase();
  if (cachedVendorsMap.has(cacheKey)) {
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
      if (existing.Active === false) {
        await qboApiRequest(config, '/vendor', 'POST', {
          Id: existing.Id,
          SyncToken: existing.SyncToken,
          sparse: true,
          Active: true
        });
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
  if (!items || items.length === 0) return { value: "1", name: "Services" };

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

    return { customerName, invoiceNum, balance, daysLate };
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
      if (candidate && !/all|aging|30|60|90|total|ar|receivable|balance/i.test(candidate)) {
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

// ====================================================================
// 3. HOLD-UNTIL-PAYOUT RECEIPTS (OUT-OF-POCKET 100% INCL. HST VS. COMPANY CARD -> QBO)
// ====================================================================

function pruneExpiredPendingReceipts() {
  const now = Date.now();
  for (const [id, rec] of pendingReceiptsById.entries()) {
    if (now - (rec.createdAtMs || 0) > RECEIPT_HOLD_TTL_MS) {
      pendingReceiptsById.delete(id);
    }
  }
}

function getWorkerReceiptLookupKeys(workerRecord, submitterName = '', callerPhone = '') {
  const keys = new Set();
  if (workerRecord?.id) keys.add(`id:${workerRecord.id}`);
  const cleanPhone = normalizeE164Digits(
    workerRecord?.fields?.['WhatsApp Number'] || callerPhone || ''
  );
  if (cleanPhone) keys.add(`phone:${cleanPhone}`);
  const cleanName = String(workerRecord?.fields?.['Full Name'] || submitterName || '').trim().toLowerCase();
  if (cleanName && cleanName !== 'field tech' && cleanName !== 'operative') {
    keys.add(`name:${cleanName}`);
  }
  return Array.from(keys);
}

function getStagedReimbursableReceiptsForWorker(workerRecord, workerName = '', workerPhone = '') {
  pruneExpiredPendingReceipts();
  const targetKeys = new Set(getWorkerReceiptLookupKeys(workerRecord, workerName, workerPhone));
  if (targetKeys.size === 0) return [];

  const matches = [];
  for (const rec of pendingReceiptsById.values()) {
    // Include receipts explicitly marked 'REIMBURSE' or still 'PENDING_PAYROLL' (unless rejected as Company Card)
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
  if (!config?.qbo?.companyId || (!config.qbo.accessToken && !config.qbo.refreshToken)) {
    return { ok: false, statusText: 'QBO Offline (Saved in Airtable)' };
  }

  try {
    const paymentAccount = await resolveQboPaymentAccount(config);
    const expenseAccount = await resolveQboExpenseAccount(config, receiptEntry.categoryName, receiptEntry.vendorName);
    const vendorRef = await findOrCreateQboVendor(config, receiptEntry.vendorName);

    const hasValidCanadianTax =
      receiptEntry.currencyCode === 'CAD' &&
      receiptEntry.extractedTax > 0 &&
      receiptEntry.extractedTax < receiptEntry.totalAmount;

    const taxCodeRef = await resolveQboTaxCode(config, hasValidCanadianTax);
    const netAmount = hasValidCanadianTax
      ? Number((receiptEntry.totalAmount - receiptEntry.extractedTax).toFixed(2))
      : Number(receiptEntry.totalAmount.toFixed(2));

    const purchasePayload = {
      PaymentType: 'Cash',
      TxnDate: receiptEntry.txnDate,
      AccountRef: paymentAccount,
      GlobalTaxCalculation: hasValidCanadianTax ? 'TaxExcluded' : 'NotApplicable',
      PrivateNote: `Titan OS Company/House Account Receipt #${receiptEntry.expenseRef} — Submitted by ${receiptEntry.submitterName}${receiptEntry.paymentHint ? ` (${receiptEntry.paymentHint})` : ''}`,
      Line: [{
        Amount: netAmount,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: `${receiptEntry.categoryName} - ${receiptEntry.vendorName} (${receiptEntry.submitterName} — Company/House Card)`,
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

    let purchaseRes = await qboApiRequest(config, '/purchase', 'POST', purchasePayload);

    if (!purchaseRes && hasValidCanadianTax) {
      const simplePayload = {
        PaymentType: 'Cash',
        TxnDate: receiptEntry.txnDate,
        AccountRef: paymentAccount,
        PrivateNote: `Titan OS Company/House Account Receipt #${receiptEntry.expenseRef} — Submitted by ${receiptEntry.submitterName} (Inc. $${receiptEntry.extractedTax.toFixed(2)} tax)`,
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
      purchaseRes = await qboApiRequest(config, '/purchase', 'POST', simplePayload);
    }

    if (purchaseRes?.Purchase?.Id) {
      const purchaseId = purchaseRes.Purchase.Id;
      let attachedCount = 0;

      if (Array.isArray(receiptEntry.mediaBuffers)) {
        for (let idx = 0; idx < receiptEntry.mediaBuffers.length; idx++) {
          const m = receiptEntry.mediaBuffers[idx];
          if (m?.buffer) {
            const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
            const safeVendorSlug = receiptEntry.vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 20) || 'Receipt';
            const attached = await attachFileToQboEntity(
              config,
              'Purchase',
              purchaseId,
              m.buffer,
              `Receipt_${safeVendorSlug}_${receiptEntry.expenseRef}_${idx + 1}.${ext}`,
              m.mimeType || 'image/jpeg'
            );
            if (attached) attachedCount++;
          }
        }
      }

      recordSettledBookkeepingEvent({
        kind: 'COMPANY_CARD_RECEIPT',
        expenseRef: receiptEntry.expenseRef,
        submitterName: receiptEntry.submitterName,
        vendorName: receiptEntry.vendorName,
        totalAmount: receiptEntry.totalAmount,
        taxAmount: receiptEntry.extractedTax,
        currencyCode: receiptEntry.currencyCode,
        accountName: expenseAccount.name,
        qboTxnId: purchaseId
      });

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
  if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;

  pruneExpiredPendingReceipts();
  await sendWhatsAppMessage(dispatchTarget, "⏳ Analyzing receipt & staging for weekly payroll review...");

  const submitterName = callerIdentity?.name || 'Field Tech';
  const workerRecord = callerIdentity?.workerRecord || null;
  const callerPhone = callerIdentity?.phone || dispatchTarget || '';

  const prompt = `You are the Titan OS Financial Copilot for Bounce Padel.
Extract the merchant/vendor name, total amount (including all taxes/HST), tax amount (0 if none or exempt), currency ("CAD" or "USD"), general category (choose best fit: "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office"), transaction date (YYYY-MM-DD), a concise 4-8 word item summary, and any visible payment method hint (e.g., "Home Depot Commercial/Pro Account", "Visa *4821", "Debit", "Cash", or "Unknown").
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
          total_amount: { type: 'number' },
          tax_amount: { type: 'number' },
          currency: { type: 'string' },
          category: { type: 'string' },
          date: { type: 'string' },
          items_summary: { type: 'string' },
          payment_hint: { type: 'string' }
        },
        required: ['vendor', 'total_amount', 'category']
      }
    }
  };

  try {
    const data = await callFinanceGeminiJson(config, payload, true);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const extracted = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    const vendorName = String(extracted.vendor || 'Merchant').trim();
    const totalAmount = Number(Math.max(0, parseFloat(extracted.total_amount) || 0).toFixed(2));
    const extractedTax = Number(Math.max(0, parseFloat(extracted.tax_amount) || 0).toFixed(2));
    const currencyCode = String(extracted.currency || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';
    const categoryName = String(extracted.category || 'Hardware & Supplies').trim();
    const itemsSummary = String(extracted.items_summary || categoryName).trim();
    const paymentHint = String(extracted.payment_hint || '').trim();
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(extracted.date || ''))
      ? extracted.date
      : new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    let expenseRef = `R${Math.floor(1000 + Math.random() * 9000)}`;

    // Archive first receipt image to Supabase Vault so Bookkeeper / Payroll always has a 7-day signed audit URL
    let signedReceiptUrl = null;
    if (mediaBuffers[0]?.buffer) {
      const ext = String(mediaBuffers[0].mimeType || '').includes('png') ? 'png' : 'jpg';
      signedReceiptUrl = await archiveBinaryToSupabaseVault(
        config,
        mediaBuffers[0].buffer,
        `receipt_${vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 18)}_${expenseRef}.${ext}`,
        mediaBuffers[0].mimeType,
        'receipts'
      );
    }

    const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
    let dailyAssignmentRecordId = null;

    if (typeof writer === 'function') {
      // 1. Log additively into Daily Assignments (holds open until weekly Payroll Accept/Reject)
      const daPayload = {
        'Date': txnDate,
        'Assignment Type': 'Service',
        'Task Category': 'Expense Receipt',
        'Status': 'Open',
        'Priority': 'Medium',
        'Notes': `[RECEIPT PENDING PAYROLL #${expenseRef}] ${submitterName}: $${totalAmount.toFixed(2)} ${currencyCode} (Inc. $${extractedTax.toFixed(2)} tax) at ${vendorName} — ${itemsSummary}${paymentHint && paymentHint !== 'Unknown' ? ` | Tender: ${paymentHint}` : ''}${signedReceiptUrl ? `\nVault: ${signedReceiptUrl}` : ''}`
      };
      if (workerRecord?.id) daPayload['Worker'] = [workerRecord.id];

      const daRes = await writer('Daily Assignments', daPayload).catch(() => null);
      dailyAssignmentRecordId = daRes?.record?.id || daRes?.id || null;

      // 2. Mirror audit row into Reports 2
      const r2Payload = {
        'Workflow Mode': 'EXPENSE',
        'Action Items': `Pending Payroll Triage (#${expenseRef}): $${totalAmount.toFixed(2)} ${currencyCode} at ${vendorName} (${submitterName}).`,
        'Last Note': `[RECEIPT STAGED] $${totalAmount.toFixed(2)} ${currencyCode} at ${vendorName} (${itemsSummary}) submitted by ${submitterName}.`
      };
      if (workerRecord?.id) r2Payload['Worker'] = [workerRecord.id];
      const reportRec = await writer('Reports 2', r2Payload).catch(() => null);
      const rId = reportRec?.record?.id || reportRec?.id || null;
      if (rId) expenseRef = rId.slice(-4).toUpperCase();
    }

    const receiptId = `${expenseRef}_${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const workerKeys = getWorkerReceiptLookupKeys(workerRecord, submitterName, callerPhone);

    const receiptEntry = {
      receiptId,
      expenseRef,
      submitterName,
      workerId: workerRecord?.id || null,
      workerPhone: normalizeE164Digits(workerRecord?.fields?.['WhatsApp Number'] || callerPhone),
      workerKeys,
      vendorName,
      totalAmount,
      extractedTax,
      currencyCode,
      categoryName,
      itemsSummary,
      paymentHint: paymentHint && paymentHint !== 'Unknown' ? paymentHint : '',
      txnDate,
      signedReceiptUrl,
      dailyAssignmentRecordId,
      mediaBuffers, // Held in RAM for QBO Purchase / Bill attachment
      status: 'PENDING_PAYROLL',
      settledInBillId: null,
      createdAtMs: Date.now()
    };

    pendingReceiptsById.set(receiptId, receiptEntry);

    // 1. Clean Zero-UI confirmation back to the worker who snapped the photo
    const taxLine = extractedTax > 0 ? ` _(incl. $${extractedTax.toFixed(2)} tax)_` : '';
    const workerAck =
      `🧾 *Receipt Captured (#${expenseRef})*\n` +
      `• *Merchant:* ${vendorName}\n` +
      `• *Total:* $${totalAmount.toFixed(2)} ${currencyCode}${taxLine}\n` +
      `• *Summary:* ${itemsSummary}\n` +
      `_Staged for weekly Payroll review._`;

    await sendWhatsAppMessage(dispatchTarget, workerAck);

    // 2. Route Accept (Out-of-Pocket 100% incl. HST) vs. Reject (Company/Home Depot Card -> QBO) exclusively to Payroll (Bob)
    const payrollApprovers = await resolvePayrollApproverPhones(config);
    const buttonsFn = sendWhatsAppButtons || config?.sendWhatsAppButtons;

    const tenderWarning = /commercial|pro\s*xtra|house|account|company/i.test(paymentHint)
      ? `\n⚠️ *Tender Flag:* Looks like Company / Store Account (${paymentHint})`
      : (paymentHint ? `\n💳 *Tender Seen:* ${paymentHint}` : '');

    const payrollCard =
      `🧾 *TITAN OS | PAYROLL RECEIPT TRIAGE (#${expenseRef})*\n` +
      `──────────────────────────────\n` +
      `👤 *Worker:* ${submitterName}\n` +
      `🏪 *Merchant:* ${vendorName} (${txnDate})\n` +
      `🛠️ *Items:* ${itemsSummary}\n` +
      `💰 *Gross Receipt Total:* *$${totalAmount.toFixed(2)} ${currencyCode}*` +
      `${extractedTax > 0 ? ` (incl. $${extractedTax.toFixed(2)} HST)` : ''}${tenderWarning}\n` +
      `──────────────────────────────\n` +
      `• *Reimburse Worker:* Holds full *$${totalAmount.toFixed(2)}* (incl. HST) for ${submitterName}'s weekly payout.\n` +
      `• *Company Card → QBO:* Excludes from worker pay & posts directly to QuickBooks Expenses.`;

    for (const approverPhone of payrollApprovers) {
      if (typeof buttonsFn === 'function') {
        await buttonsFn(config, approverPhone, payrollCard, [
          { id: `RCPT_ACCEPT_${receiptId}`, title: 'Reimburse Worker' },
          { id: `RCPT_COMPANY_${receiptId}`, title: 'Company Card → QBO' }
        ]);
      } else {
        await sendWhatsAppMessage(
          approverPhone,
          `${payrollCard}\n\nReply \`RCPT_ACCEPT_${receiptId}\` or \`RCPT_COMPANY_${receiptId}\`.`
        );
      }
    }
  } catch (e) {
    console.error('[Receipt Engine Error]:', e);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to extract receipt data: ${e.message}`);
  }
}

/**
 * Handles Payroll approver's one-tap decision on a worker's receipt:
 * - RCPT_ACCEPT_<receiptId>: Locks 100% gross amount (incl. HST) for worker's weekly payout (or immediate solo payout if requested).
 * - RCPT_COMPANY_<receiptId>: Rejects personal reimbursement and posts receipt + photo directly to QBO as a company/house-card Purchase.
 */
async function handleReceiptDecision(
  config,
  buttonOrCommandId,
  dispatchTarget,
  sendWhatsAppMessage,
  airtableWriteWithAutoDrop = null
) {
  try {
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(config, dispatchTarget);
    if (!authorized) {
      await sendWhatsAppMessage(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nReceipt reimbursement decisions require the *Payroll* role pill.`
      );
      return null;
    }

    const raw = String(buttonOrCommandId || '').trim();
    const isAccept = raw.startsWith('RCPT_ACCEPT_');
    const isCompany = raw.startsWith('RCPT_COMPANY_');
    if (!isAccept && !isCompany) return null;

    const receiptId = raw.replace(/^RCPT_(?:ACCEPT|COMPANY)_/, '').trim();
    const entry = pendingReceiptsById.get(receiptId);
    if (!entry) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Receipt *#${receiptId}* was already processed or expired.`);
      return null;
    }

    const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;

    if (isAccept) {
      entry.status = 'REIMBURSE';
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        writer('Daily Assignments', {
          'Notes': `[RECEIPT APPROVED FOR WORKER PAYOUT #${entry.expenseRef}] ${entry.submitterName}: $${entry.totalAmount.toFixed(2)} ${entry.currencyCode} (100% gross incl. HST) at ${entry.vendorName} — queued for weekly payout.`
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendWhatsAppMessage(
        dispatchTarget,
        `✅ *Approved for Weekly Reimbursement (#${entry.expenseRef})*\n` +
        `• *Worker:* ${entry.submitterName}\n` +
        `• *Pass-Through Amount:* *$${entry.totalAmount.toFixed(2)} ${entry.currencyCode}* (100% incl. HST)\n` +
        `_Automatically bundled onto ${entry.submitterName}'s next weekly hours / court payout card._`
      );
      return { ok: true, mode: 'REIMBURSE', receiptId };
    }

    // Company / Home Depot House Card -> Exclude from worker payout & push directly to QBO Expenses
    entry.status = 'COMPANY_CARD';
    pendingReceiptsById.delete(receiptId);

    await sendWhatsAppMessage(
      dispatchTarget,
      `⏳ Routing *#${entry.expenseRef}* (${entry.vendorName} — $${entry.totalAmount.toFixed(2)}) directly to QuickBooks as a Company/House Card expense...`
    );

    const qboOutcome = await postCompanyExpenseReceiptToQbo(config, entry);

    if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
      writer('Daily Assignments', {
        'Status': 'Complete',
        'Notes': `[COMPANY CARD RECEIPT -> QBO #${entry.expenseRef}] ${entry.submitterName}: $${entry.totalAmount.toFixed(2)} ${entry.currencyCode} at ${entry.vendorName} (${qboOutcome.statusText}). Excluded from personal reimbursement.`
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    await sendWhatsAppMessage(
      dispatchTarget,
      `🏢 *Company / House Card Receipt Routed (#${entry.expenseRef})*\n` +
      `• *Merchant:* ${entry.vendorName} ($${entry.totalAmount.toFixed(2)} ${entry.currencyCode})\n` +
      `• *Worker Payout:* Excluded ($0.00 personal reimbursement)\n` +
      `• *QuickBooks:* ${qboOutcome.statusText}${qboOutcome.accountName ? ` (_${qboOutcome.accountName}_)` : ''}`
    );

    return { ok: qboOutcome.ok, mode: 'COMPANY_CARD', receiptId, qboOutcome };
  } catch (err) {
    console.error('[handleReceiptDecision Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error processing receipt decision: ${err.message}`);
    return null;
  }
}
// ====================================================================
// 1. QBO TRANSPORT, SUPABASE VAULT SYNC & OAUTH2 ROTATION
// ====================================================================

async function syncQboCredentialsFromSupabase(config) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey) return false;

  try {
    const url = `${config.supabase.url}/rest/v1/qbo_credentials?id=eq.primary_tenant&select=access_token,refresh_token,expires_at`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'apikey': config.supabase.serviceRoleKey,
        'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
        'Accept': 'application/json'
      }
    });

    if (!res.ok) {
      console.warn(`[QBO Vault] Supabase read returned HTTP ${res.status}`);
      return false;
    }

    const rows = await res.json();
    const record = Array.isArray(rows) ? rows[0] : null;
    if (!record || !record.access_token || record.access_token.includes('pending_auth')) {
      return false;
    }

    config.qbo.accessToken = String(record.access_token).trim();
    if (record.refresh_token) {
      config.qbo.refreshToken = String(record.refresh_token).trim();
    }

    const expiresAtMs = record.expires_at ? new Date(record.expires_at).getTime() : 0;
    if (expiresAtMs && Date.now() >= expiresAtMs - 300000 && config.qbo.refreshToken) {
      return await refreshQboToken(config);
    }

    return true;
  } catch (err) {
    console.warn('[QBO Vault] Failed to sync credentials from Supabase:', err.message);
    return false;
  }
}

async function refreshQboToken(config) {
  if (!config?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(config);
  }

  const clientId = String(config?.qbo?.clientId || process.env.QBO_CLIENT_ID || '').trim();
  const clientSecret = String(config?.qbo?.clientSecret || process.env.QBO_CLIENT_SECRET || '').trim();
  const refreshToken = String(config?.qbo?.refreshToken || process.env.QBO_REFRESH_TOKEN || '').trim();

  if (!clientId || !clientSecret || !refreshToken) {
    console.error('[QBO Auth] Missing clientId, clientSecret, or refreshToken for rotation.');
    return false;
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  try {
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
      config.qbo.accessToken = String(data.access_token).trim();
      if (data.refresh_token) {
        config.qbo.refreshToken = String(data.refresh_token).trim();
      }

      const expiresInSec = Number(data.expires_in) || 3600;
      const newExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();

      if (config.supabase?.url && config.supabase?.serviceRoleKey) {
        await fetch(`${config.supabase.url}/rest/v1/qbo_credentials?id=eq.primary_tenant`, {
          method: 'PATCH',
          headers: {
            'apikey': config.supabase.serviceRoleKey,
            'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            access_token: config.qbo.accessToken,
            refresh_token: config.qbo.refreshToken,
            expires_at: newExpiresAt,
            updated_at: new Date().toISOString()
          })
        }).catch(err => console.warn('[QBO Auth] Supabase vault persistence warning:', err.message));
      }

      console.log('[QBO Auth] Access token rotated and persisted to Supabase vault.');
      return true;
    }
  } catch (e) {
    console.error('[QBO Auth] Token rotation exception:', e.message);
  }
  return false;
}

async function qboApiRequest(config, pathOrQuery, method = 'GET', body = null, isRetry = false) {
  const companyId = String(config?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
  if (!companyId) {
    console.error('[QBO API Error] Missing QBO_COMPANY_ID.');
    return null;
  }

  if (!config?.qbo?.accessToken || !config?.qbo?.refreshToken) {
    await syncQboCredentialsFromSupabase(config);
  }

  const baseUrl = String(config?.qbo?.baseUrl || 'https://quickbooks.api.intuit.com/v3/company')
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
      'Authorization': `Bearer ${String(config?.qbo?.accessToken || '').trim()}`,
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
      console.warn('[QBO API] HTTP 401 received. Syncing vault & rotating token...');
      await syncQboCredentialsFromSupabase(config);
      const refreshed = await refreshQboToken(config);
      if (refreshed) {
        return await qboApiRequest(config, pathOrQuery, method, body, true);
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

/**
 * Non-blocking QBO Inventory QtyOnHand synchronization called by inventory.js.
 * Matches QBO Item by `QBO Item ID` or normalized SKU name, backfills `QBO Item ID`
 * into Airtable `Inventory` when discovered, and adjusts QBO `QtyOnHand` if tracked as Inventory.
 */
async function syncInventoryQtyToQbo(config, {
  skuName,
  qboItemId = null,
  newQty,
  recordId = null,
  airtableWriteWithAutoDrop = null
} = {}) {
  try {
    const companyId = String(config?.qbo?.companyId || process.env.QBO_COMPANY_ID || '').trim();
    if (!companyId || newQty === undefined || newQty === null) {
      return { ok: false, skipped: true, reason: 'No QBO company configured or empty qty' };
    }

    const cleanTargetQty = Number(parseFloat(newQty).toFixed(2));
    if (!Number.isFinite(cleanTargetQty) || cleanTargetQty < 0) {
      return { ok: false, skipped: true, reason: 'Invalid numeric quantity' };
    }

    let liveQboItem = null;
    const cleanQboId = qboItemId ? String(qboItemId).trim() : '';

    // 1. Fetch fresh Item directly by ID if QBO Item ID is already known (ensures fresh SyncToken)
    if (cleanQboId && /^\d+$/.test(cleanQboId)) {
      const idRes = await qboApiRequest(config, `select * from Item where Id = '${cleanQboId}' MAXRESULTS 1`);
      liveQboItem = idRes?.QueryResponse?.Item?.[0] || null;
    }

    // 2. Otherwise search QBO Catalog by exact or normalized SKU name
    if (!liveQboItem && skuName) {
      const catalog = await getCachedCatalogItems(config, false);
      const normTarget = String(skuName).trim().toLowerCase().replace(/\s+/g, ' ');
      const strippedTarget = normTarget.replace(/^(inv|cons|fast|fab)\s*-\s*/i, '').trim();

      const matchedCached = catalog.find(i => String(i.Name || '').trim().toLowerCase() === normTarget) ||
                            catalog.find(i => String(i.Sku || '').trim().toLowerCase() === normTarget) ||
                            catalog.find(i => String(i.Name || '').trim().toLowerCase() === strippedTarget);

      if (matchedCached?.Id) {
        const freshRes = await qboApiRequest(config, `select * from Item where Id = '${matchedCached.Id}' MAXRESULTS 1`);
        liveQboItem = freshRes?.QueryResponse?.Item?.[0] || matchedCached;

        // Backfill discovered QBO Item ID into Airtable Inventory so future syncs hit O(1)
        const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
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

    const accounts = await getCachedAccounts(config);
    const adjAccount = accounts.find(a => /inventory\s*shrinkage|inventory\s*adjustment|cost\s*of\s*goods\s*sold/i.test(`${a.Name} ${a.AccountSubType || ''}`)) ||
                       accounts.find(a => a.AccountType === 'Cost of Goods Sold') ||
                       accounts.find(a => a.AccountType === 'Expense');

    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    // Attempt standard QBO InventoryAdjustment entity first (supported on QBO Plus / Advanced)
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

      const adjRes = await qboApiRequest(config, '/inventoryadjustment', 'POST', invAdjPayload);
      if (adjRes?.InventoryAdjustment?.Id) {
        console.log(`[QBO Inventory Sync] Updated "${liveQboItem.Name}" (#${liveQboItem.Id}) QtyOnHand ${currentQboQty} -> ${cleanTargetQty}`);
        return { ok: true, qboItemId: String(liveQboItem.Id), prevQty: currentQboQty, newQty: cleanTargetQty };
      }
    }

    // Fallback sparse Item update if InventoryAdjustment endpoint is unavailable on QBO tier
    const sparseItemRes = await qboApiRequest(config, '/item', 'POST', {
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
  } else if (/\b(meal|restaurant|food|beverage|coffee|cafe|lunch|dinner|grocer)/i.test(signal)) {
    matched = pool.find(a => /meal|entertainment|restaurant|food/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(fuel|gas|diesel|esso|petro|shell|uber|travel|flight|hotel|lodging|parking|toll)/i.test(signal)) {
    matched = pool.find(a => /travel|fuel|gas|vehicle\s*fuel|automobile/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`) && !/repair/i.test(a.Name || ''));
  } else if (/\b(oil\s*change|valvoline|napa|tire|vehicle\s*service|auto\s*repair|truck\s*repair)/i.test(signal)) {
    matched = pool.find(a => /auto\s*repair|vehicle\s*repair|repair.*maintenance/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(disposal|waste|recycling|dump|landfill)/i.test(signal)) {
    matched = pool.find(a => /disposal|waste|shop\s*expense|job\s*material|supplies/i.test(`${a.Name} ${a.FullyQualifiedName || ''}`));
  } else if (/\b(hardware|supplies|lumber|electric|sealant|silicone|home\s*depot|canadian\s*tire|mcmaster|material|reimburs)/i.test(signal)) {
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

async function resolveQboPaymentAccount(config) {
  const accounts = await getCachedAccounts(config);
  if (!accounts || accounts.length === 0) return { value: "1", name: "Cash on Hand" };

  const matched = accounts.find(a => a.AccountType === 'Credit Card') ||
                  accounts.find(a => a.AccountType === 'Bank' && /checking|chequing|operating|cash/i.test(a.Name)) ||
                  accounts.find(a => a.AccountType === 'Bank') ||
                  accounts.find(a => a.AccountType === 'Other Current Asset') ||
                  accounts[0];

  return { value: String(matched.Id), name: matched.Name };
}

async function findOrCreateQboVendor(config, vendorDisplayName, phone = null) {
  if (!vendorDisplayName) return null;
  const cleanDisplay = String(vendorDisplayName).trim().replace(/\s+/g, ' ');
  if (!cleanDisplay || /^unknown\s*vendor$/i.test(cleanDisplay)) return null;

  const cacheKey = cleanDisplay.toLowerCase();
  if (cachedVendorsMap.has(cacheKey)) {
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
      if (existing.Active === false) {
        await qboApiRequest(config, '/vendor', 'POST', {
          Id: existing.Id,
          SyncToken: existing.SyncToken,
          sparse: true,
          Active: true
        });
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
  if (!items || items.length === 0) return { value: "1", name: "Services" };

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

    return { customerName, invoiceNum, balance, daysLate };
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
      if (candidate && !/all|aging|30|60|90|total|ar|receivable|balance/i.test(candidate)) {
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

// ====================================================================
// 3. HOLD-UNTIL-PAYOUT RECEIPTS (OUT-OF-POCKET 100% INCL. HST VS. COMPANY CARD -> QBO)
// ====================================================================

function pruneExpiredPendingReceipts() {
  const now = Date.now();
  for (const [id, rec] of pendingReceiptsById.entries()) {
    if (now - (rec.createdAtMs || 0) > RECEIPT_HOLD_TTL_MS) {
      pendingReceiptsById.delete(id);
    }
  }
}

function getWorkerReceiptLookupKeys(workerRecord, submitterName = '', callerPhone = '') {
  const keys = new Set();
  if (workerRecord?.id) keys.add(`id:${workerRecord.id}`);
  const cleanPhone = normalizeE164Digits(
    workerRecord?.fields?.['WhatsApp Number'] || callerPhone || ''
  );
  if (cleanPhone) keys.add(`phone:${cleanPhone}`);
  const cleanName = String(workerRecord?.fields?.['Full Name'] || submitterName || '').trim().toLowerCase();
  if (cleanName && cleanName !== 'field tech' && cleanName !== 'operative') {
    keys.add(`name:${cleanName}`);
  }
  return Array.from(keys);
}

function getStagedReimbursableReceiptsForWorker(workerRecord, workerName = '', workerPhone = '') {
  pruneExpiredPendingReceipts();
  const targetKeys = new Set(getWorkerReceiptLookupKeys(workerRecord, workerName, workerPhone));
  if (targetKeys.size === 0) return [];

  const matches = [];
  for (const rec of pendingReceiptsById.values()) {
    // Include receipts explicitly marked 'REIMBURSE' or still 'PENDING_PAYROLL' (unless rejected as Company Card)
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
  if (!config?.qbo?.companyId || (!config.qbo.accessToken && !config.qbo.refreshToken)) {
    return { ok: false, statusText: 'QBO Offline (Saved in Airtable)' };
  }

  try {
    const paymentAccount = await resolveQboPaymentAccount(config);
    const expenseAccount = await resolveQboExpenseAccount(config, receiptEntry.categoryName, receiptEntry.vendorName);
    const vendorRef = await findOrCreateQboVendor(config, receiptEntry.vendorName);

    const hasValidCanadianTax =
      receiptEntry.currencyCode === 'CAD' &&
      receiptEntry.extractedTax > 0 &&
      receiptEntry.extractedTax < receiptEntry.totalAmount;

    const taxCodeRef = await resolveQboTaxCode(config, hasValidCanadianTax);
    const netAmount = hasValidCanadianTax
      ? Number((receiptEntry.totalAmount - receiptEntry.extractedTax).toFixed(2))
      : Number(receiptEntry.totalAmount.toFixed(2));

    const purchasePayload = {
      PaymentType: 'Cash',
      TxnDate: receiptEntry.txnDate,
      AccountRef: paymentAccount,
      GlobalTaxCalculation: hasValidCanadianTax ? 'TaxExcluded' : 'NotApplicable',
      PrivateNote: `Titan OS Company/House Account Receipt #${receiptEntry.expenseRef} — Submitted by ${receiptEntry.submitterName}${receiptEntry.paymentHint ? ` (${receiptEntry.paymentHint})` : ''}`,
      Line: [{
        Amount: netAmount,
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: `${receiptEntry.categoryName} - ${receiptEntry.vendorName} (${receiptEntry.submitterName} — Company/House Card)`,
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

    let purchaseRes = await qboApiRequest(config, '/purchase', 'POST', purchasePayload);

    if (!purchaseRes && hasValidCanadianTax) {
      const simplePayload = {
        PaymentType: 'Cash',
        TxnDate: receiptEntry.txnDate,
        AccountRef: paymentAccount,
        PrivateNote: `Titan OS Company/House Account Receipt #${receiptEntry.expenseRef} — Submitted by ${receiptEntry.submitterName} (Inc. $${receiptEntry.extractedTax.toFixed(2)} tax)`,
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
      purchaseRes = await qboApiRequest(config, '/purchase', 'POST', simplePayload);
    }

    if (purchaseRes?.Purchase?.Id) {
      const purchaseId = purchaseRes.Purchase.Id;
      let attachedCount = 0;

      if (Array.isArray(receiptEntry.mediaBuffers)) {
        for (let idx = 0; idx < receiptEntry.mediaBuffers.length; idx++) {
          const m = receiptEntry.mediaBuffers[idx];
          if (m?.buffer) {
            const ext = String(m.mimeType || '').includes('png') ? 'png' : 'jpg';
            const safeVendorSlug = receiptEntry.vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 20) || 'Receipt';
            const attached = await attachFileToQboEntity(
              config,
              'Purchase',
              purchaseId,
              m.buffer,
              `Receipt_${safeVendorSlug}_${receiptEntry.expenseRef}_${idx + 1}.${ext}`,
              m.mimeType || 'image/jpeg'
            );
            if (attached) attachedCount++;
          }
        }
      }

      recordSettledBookkeepingEvent({
        kind: 'COMPANY_CARD_RECEIPT',
        expenseRef: receiptEntry.expenseRef,
        submitterName: receiptEntry.submitterName,
        vendorName: receiptEntry.vendorName,
        totalAmount: receiptEntry.totalAmount,
        taxAmount: receiptEntry.extractedTax,
        currencyCode: receiptEntry.currencyCode,
        accountName: expenseAccount.name,
        qboTxnId: purchaseId
      });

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
  if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;

  pruneExpiredPendingReceipts();
  await sendWhatsAppMessage(dispatchTarget, "⏳ Analyzing receipt & staging for weekly payroll review...");

  const submitterName = callerIdentity?.name || 'Field Tech';
  const workerRecord = callerIdentity?.workerRecord || null;
  const callerPhone = callerIdentity?.phone || dispatchTarget || '';

  const prompt = `You are the Titan OS Financial Copilot for Bounce Padel.
Extract the merchant/vendor name, total amount (including all taxes/HST), tax amount (0 if none or exempt), currency ("CAD" or "USD"), general category (choose best fit: "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office"), transaction date (YYYY-MM-DD), a concise 4-8 word item summary, and any visible payment method hint (e.g., "Home Depot Commercial/Pro Account", "Visa *4821", "Debit", "Cash", or "Unknown").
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
          total_amount: { type: 'number' },
          tax_amount: { type: 'number' },
          currency: { type: 'string' },
          category: { type: 'string' },
          date: { type: 'string' },
          items_summary: { type: 'string' },
          payment_hint: { type: 'string' }
        },
        required: ['vendor', 'total_amount', 'category']
      }
    }
  };

  try {
    const data = await callFinanceGeminiJson(config, payload, true);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const extracted = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    const vendorName = String(extracted.vendor || 'Merchant').trim();
    const totalAmount = Number(Math.max(0, parseFloat(extracted.total_amount) || 0).toFixed(2));
    const extractedTax = Number(Math.max(0, parseFloat(extracted.tax_amount) || 0).toFixed(2));
    const currencyCode = String(extracted.currency || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';
    const categoryName = String(extracted.category || 'Hardware & Supplies').trim();
    const itemsSummary = String(extracted.items_summary || categoryName).trim();
    const paymentHint = String(extracted.payment_hint || '').trim();
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(extracted.date || ''))
      ? extracted.date
      : new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

    let expenseRef = `R${Math.floor(1000 + Math.random() * 9000)}`;

    // Archive first receipt image to Supabase Vault so Bookkeeper / Payroll always has a 7-day signed audit URL
    let signedReceiptUrl = null;
    if (mediaBuffers[0]?.buffer) {
      const ext = String(mediaBuffers[0].mimeType || '').includes('png') ? 'png' : 'jpg';
      signedReceiptUrl = await archiveBinaryToSupabaseVault(
        config,
        mediaBuffers[0].buffer,
        `receipt_${vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 18)}_${expenseRef}.${ext}`,
        mediaBuffers[0].mimeType,
        'receipts'
      );
    }

    const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
    let dailyAssignmentRecordId = null;

    if (typeof writer === 'function') {
      // 1. Log additively into Daily Assignments (holds open until weekly Payroll Accept/Reject)
      const daPayload = {
        'Date': txnDate,
        'Assignment Type': 'Service',
        'Task Category': 'Expense Receipt',
        'Status': 'Open',
        'Priority': 'Medium',
        'Notes': `[RECEIPT PENDING PAYROLL #${expenseRef}] ${submitterName}: $${totalAmount.toFixed(2)} ${currencyCode} (Inc. $${extractedTax.toFixed(2)} tax) at ${vendorName} — ${itemsSummary}${paymentHint && paymentHint !== 'Unknown' ? ` | Tender: ${paymentHint}` : ''}${signedReceiptUrl ? `\nVault: ${signedReceiptUrl}` : ''}`
      };
      if (workerRecord?.id) daPayload['Worker'] = [workerRecord.id];

      const daRes = await writer('Daily Assignments', daPayload).catch(() => null);
      dailyAssignmentRecordId = daRes?.record?.id || daRes?.id || null;

      // 2. Mirror audit row into Reports 2
      const r2Payload = {
        'Workflow Mode': 'EXPENSE',
        'Action Items': `Pending Payroll Triage (#${expenseRef}): $${totalAmount.toFixed(2)} ${currencyCode} at ${vendorName} (${submitterName}).`,
        'Last Note': `[RECEIPT STAGED] $${totalAmount.toFixed(2)} ${currencyCode} at ${vendorName} (${itemsSummary}) submitted by ${submitterName}.`
      };
      if (workerRecord?.id) r2Payload['Worker'] = [workerRecord.id];
      const reportRec = await writer('Reports 2', r2Payload).catch(() => null);
      const rId = reportRec?.record?.id || reportRec?.id || null;
      if (rId) expenseRef = rId.slice(-4).toUpperCase();
    }

    const receiptId = `${expenseRef}_${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const workerKeys = getWorkerReceiptLookupKeys(workerRecord, submitterName, callerPhone);

    const receiptEntry = {
      receiptId,
      expenseRef,
      submitterName,
      workerId: workerRecord?.id || null,
      workerPhone: normalizeE164Digits(workerRecord?.fields?.['WhatsApp Number'] || callerPhone),
      workerKeys,
      vendorName,
      totalAmount,
      extractedTax,
      currencyCode,
      categoryName,
      itemsSummary,
      paymentHint: paymentHint && paymentHint !== 'Unknown' ? paymentHint : '',
      txnDate,
      signedReceiptUrl,
      dailyAssignmentRecordId,
      mediaBuffers, // Held in RAM for QBO Purchase / Bill attachment
      status: 'PENDING_PAYROLL',
      settledInBillId: null,
      createdAtMs: Date.now()
    };

    pendingReceiptsById.set(receiptId, receiptEntry);

    // 1. Clean Zero-UI confirmation back to the worker who snapped the photo
    const taxLine = extractedTax > 0 ? ` _(incl. $${extractedTax.toFixed(2)} tax)_` : '';
    const workerAck =
      `🧾 *Receipt Captured (#${expenseRef})*\n` +
      `• *Merchant:* ${vendorName}\n` +
      `• *Total:* $${totalAmount.toFixed(2)} ${currencyCode}${taxLine}\n` +
      `• *Summary:* ${itemsSummary}\n` +
      `_Staged for weekly Payroll review._`;

    await sendWhatsAppMessage(dispatchTarget, workerAck);

    // 2. Route Accept (Out-of-Pocket 100% incl. HST) vs. Reject (Company/Home Depot Card -> QBO) exclusively to Payroll (Bob)
    const payrollApprovers = await resolvePayrollApproverPhones(config);
    const buttonsFn = sendWhatsAppButtons || config?.sendWhatsAppButtons;

    const tenderWarning = /commercial|pro\s*xtra|house|account|company/i.test(paymentHint)
      ? `\n⚠️ *Tender Flag:* Looks like Company / Store Account (${paymentHint})`
      : (paymentHint ? `\n💳 *Tender Seen:* ${paymentHint}` : '');

    const payrollCard =
      `🧾 *TITAN OS | PAYROLL RECEIPT TRIAGE (#${expenseRef})*\n` +
      `──────────────────────────────\n` +
      `👤 *Worker:* ${submitterName}\n` +
      `🏪 *Merchant:* ${vendorName} (${txnDate})\n` +
      `🛠️ *Items:* ${itemsSummary}\n` +
      `💰 *Gross Receipt Total:* *$${totalAmount.toFixed(2)} ${currencyCode}*` +
      `${extractedTax > 0 ? ` (incl. $${extractedTax.toFixed(2)} HST)` : ''}${tenderWarning}\n` +
      `──────────────────────────────\n` +
      `• *Reimburse Worker:* Holds full *$${totalAmount.toFixed(2)}* (incl. HST) for ${submitterName}'s weekly payout.\n` +
      `• *Company Card → QBO:* Excludes from worker pay & posts directly to QuickBooks Expenses.`;

    for (const approverPhone of payrollApprovers) {
      if (typeof buttonsFn === 'function') {
        await buttonsFn(config, approverPhone, payrollCard, [
          { id: `RCPT_ACCEPT_${receiptId}`, title: 'Reimburse Worker' },
          { id: `RCPT_COMPANY_${receiptId}`, title: 'Company Card → QBO' }
        ]);
      } else {
        await sendWhatsAppMessage(
          approverPhone,
          `${payrollCard}\n\nReply \`RCPT_ACCEPT_${receiptId}\` or \`RCPT_COMPANY_${receiptId}\`.`
        );
      }
    }
  } catch (e) {
    console.error('[Receipt Engine Error]:', e);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to extract receipt data: ${e.message}`);
  }
}

/**
 * Handles Payroll approver's one-tap decision on a worker's receipt:
 * - RCPT_ACCEPT_<receiptId>: Locks 100% gross amount (incl. HST) for worker's weekly payout (or immediate solo payout if requested).
 * - RCPT_COMPANY_<receiptId>: Rejects personal reimbursement and posts receipt + photo directly to QBO as a company/house-card Purchase.
 */
async function handleReceiptDecision(
  config,
  buttonOrCommandId,
  dispatchTarget,
  sendWhatsAppMessage,
  airtableWriteWithAutoDrop = null
) {
  try {
    pruneExpiredPendingReceipts();
    const authorized = await isAuthorizedPayrollApprover(config, dispatchTarget);
    if (!authorized) {
      await sendWhatsAppMessage(
        dispatchTarget,
        `🔒 *Payroll Access Restricted*\nReceipt reimbursement decisions require the *Payroll* role pill.`
      );
      return null;
    }

    const raw = String(buttonOrCommandId || '').trim();
    const isAccept = raw.startsWith('RCPT_ACCEPT_');
    const isCompany = raw.startsWith('RCPT_COMPANY_');
    if (!isAccept && !isCompany) return null;

    const receiptId = raw.replace(/^RCPT_(?:ACCEPT|COMPANY)_/, '').trim();
    const entry = pendingReceiptsById.get(receiptId);
    if (!entry) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Receipt *#${receiptId}* was already processed or expired.`);
      return null;
    }

    const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;

    if (isAccept) {
      entry.status = 'REIMBURSE';
      if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
        writer('Daily Assignments', {
          'Notes': `[RECEIPT APPROVED FOR WORKER PAYOUT #${entry.expenseRef}] ${entry.submitterName}: $${entry.totalAmount.toFixed(2)} ${entry.currencyCode} (100% gross incl. HST) at ${entry.vendorName} — queued for weekly payout.`
        }, entry.dailyAssignmentRecordId).catch(() => {});
      }

      await sendWhatsAppMessage(
        dispatchTarget,
        `✅ *Approved for Weekly Reimbursement (#${entry.expenseRef})*\n` +
        `• *Worker:* ${entry.submitterName}\n` +
        `• *Pass-Through Amount:* *$${entry.totalAmount.toFixed(2)} ${entry.currencyCode}* (100% incl. HST)\n` +
        `_Automatically bundled onto ${entry.submitterName}'s next weekly hours / court payout card._`
      );
      return { ok: true, mode: 'REIMBURSE', receiptId };
    }

    // Company / Home Depot House Card -> Exclude from worker payout & push directly to QBO Expenses
    entry.status = 'COMPANY_CARD';
    pendingReceiptsById.delete(receiptId);

    await sendWhatsAppMessage(
      dispatchTarget,
      `⏳ Routing *#${entry.expenseRef}* (${entry.vendorName} — $${entry.totalAmount.toFixed(2)}) directly to QuickBooks as a Company/House Card expense...`
    );

    const qboOutcome = await postCompanyExpenseReceiptToQbo(config, entry);

    if (entry.dailyAssignmentRecordId && typeof writer === 'function') {
      writer('Daily Assignments', {
        'Status': 'Complete',
        'Notes': `[COMPANY CARD RECEIPT -> QBO #${entry.expenseRef}] ${entry.submitterName}: $${entry.totalAmount.toFixed(2)} ${entry.currencyCode} at ${entry.vendorName} (${qboOutcome.statusText}). Excluded from personal reimbursement.`
      }, entry.dailyAssignmentRecordId).catch(() => {});
    }

    await sendWhatsAppMessage(
      dispatchTarget,
      `🏢 *Company / House Card Receipt Routed (#${entry.expenseRef})*\n` +
      `• *Merchant:* ${entry.vendorName} ($${entry.totalAmount.toFixed(2)} ${entry.currencyCode})\n` +
      `• *Worker Payout:* Excluded ($0.00 personal reimbursement)\n` +
      `• *QuickBooks:* ${qboOutcome.statusText}${qboOutcome.accountName ? ` (_${qboOutcome.accountName}_)` : ''}`
    );

    return { ok: qboOutcome.ok, mode: 'COMPANY_CARD', receiptId, qboOutcome };
  } catch (err) {
    console.error('[handleReceiptDecision Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error processing receipt decision: ${err.message}`);
    return null;
  }
}
