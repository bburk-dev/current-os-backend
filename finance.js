/**
 * TITAN OS V6.2.3 — FINANCE, PAYROLL-PILL RBAC, SUBCONTRACTOR BILLS, HST, PDF VOUCHERS & QBO
 * Module: finance.js
 * Purpose: Intuit OAuth2 & Supabase Vault Sync (28s AbortController Guard for 45s QBO Limit),
 *          "Payroll" Role Pill Exclusive Approver Routing (Hours, Court Installs, Turf),
 *          CRA HST Number Auto-Detection & 13% Ontario HST Supplier Bill / PDF Voucher Support,
 *          Vendor Provisioning, Smart Receipt Expense + Tax Mapping + Receipt Photo Attachment
 *          to QBO Purchases, Duplicate Bill Idempotency Guard, Zero-Dependency Native 1-Page PDF
 *          Subcontractor Tax Voucher Generator, Direct Meta WhatsApp PDF Dispatch (EN/ES/SW/PA) +
 *          QBO Bill PDF Audit Attachment + Supabase Vault Archival, AR Aging, & Oracle Estimates.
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
const PAYOUT_BATCH_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours for executive approval
const ONTARIO_HST_RATE = 0.13;
const pendingPayoutBatches = new Map();

// ====================================================================
// 0. SHARED UTILITIES, HST HELPERS, PAYROLL-PILL RBAC & GEMINI CASCADE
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

function computeSubcontractorTaxBreakdown(subtotalCad, rawHstNumber) {
  const subtotal = Number(Math.max(0, parseFloat(subtotalCad || 0)).toFixed(2));
  const hstNumber = normalizeHstNumber(rawHstNumber);
  const hasHst = Boolean(hstNumber);
  const hstAmount = hasHst ? Number((subtotal * ONTARIO_HST_RATE).toFixed(2)) : 0;
  const totalAmount = Number((subtotal + hstAmount).toFixed(2));
  return { subtotal, hstNumber, hasHst, hstAmount, totalAmount };
}

function workerHasPayrollPill(workerRecord) {
  if (!workerRecord || !workerRecord.fields) return false;
  if (workerRecord.fields['Active'] === false) return false;
  const rawRole = workerRecord.fields['Role'];
  const roles = Array.isArray(rawRole)
    ? rawRole.map(r => String(r || '').trim().toLowerCase())
    : String(rawRole || '').split(',').map(r => r.trim().toLowerCase());
  return roles.some(r => r === 'payroll');
}

/**
 * Resolves the WhatsApp E.164 destination(s) of active Workers holding the "Payroll"
 * role pill in Airtable (e.g., Bob only, excluding broader Admin/Finance staff).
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

// ====================================================================
// 0B. ZERO-DEPENDENCY NATIVE PDF VOUCHER GENERATOR (PURE NODE BUFFER)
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
  const totalVal = Number(amountCad || 0);
  const subVal = subtotalCad !== null && subtotalCad !== undefined
    ? Number(subtotalCad)
    : Number((totalVal - hstVal).toFixed(2));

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
  txt(60, 543, 'F2', 9, 1, 1, 1, 'DESCRIPTION OF SERVICES');
  txt(350, 543, 'F2', 9, 1, 1, 1, 'RATE BASIS');
  txt(482, 543, 'F2', 9, 1, 1, 1, 'AMOUNT (CAD)');

  const descLines = wrapPlainTextLines(description || 'Subcontractor Court Installation / Field Services', 46);
  const rowHeight = Math.max(58, 26 + descLines.length * 14);
  const rowBottomY = 534 - rowHeight;

  rectFill(48, rowBottomY, 516, rowHeight, 1, 1, 1);
  rectStroke(48, rowBottomY, 516, rowHeight, 0.75, 0.82, 0.86, 0.91);

  descLines.forEach((line, idx) => {
    txt(60, 514 - idx * 14, idx === 0 ? 'F2' : 'F1', 9.5, 0.10, 0.14, 0.20, line);
  });
  txt(350, 514, 'F1', 9.5, 0.20, 0.25, 0.33, String(rateBasis || 'Approved Rate').slice(0, 22));
  txt(482, 514, 'F2', 10, 0.07, 0.10, 0.17, `$${subVal.toFixed(2)}`);

  const summaryTopY = rowBottomY - 18;
  rectFill(316, summaryTopY - 86, 248, 86, 0.955, 0.985, 0.965);
  rectStroke(316, summaryTopY - 86, 248, 86, 1.0, 0.086, 0.639, 0.290);

  txt(330, summaryTopY - 22, 'F1', 9.5, 0.25, 0.30, 0.38, 'Subtotal (Before Tax):');
  txt(476, summaryTopY - 22, 'F1', 9.5, 0.15, 0.20, 0.28, `$${subVal.toFixed(2)}`);

  if (cleanHst && hstVal > 0) {
    txt(330, summaryTopY - 40, 'F1', 9, 0.20, 0.28, 0.38, 'Ontario HST (13%):');
    txt(476, summaryTopY - 40, 'F1', 9, 0.15, 0.20, 0.28, `$${hstVal.toFixed(2)}`);
  } else {
    txt(330, summaryTopY - 40, 'F1', 9, 0.35, 0.40, 0.48, 'GST / HST Included:');
    txt(476, summaryTopY - 40, 'F1', 9, 0.35, 0.40, 0.48, '$0.00 (Exempt/Self)');
  }

  hLine(328, 552, summaryTopY - 50, 0.6, 0.72, 0.84, 0.76);

  txt(330, summaryTopY - 70, 'F2', 11, 0.06, 0.38, 0.18, 'TOTAL APPROVED:');
  txt(448, summaryTopY - 70, 'F2', 11.5, 0.06, 0.38, 0.18, formattedTotal);

  const noteBoxY = 128;
  rectFill(48, noteBoxY, 516, 86, 0.975, 0.978, 0.985);
  rectStroke(48, noteBoxY, 516, 86, 0.6, 0.84, 0.87, 0.92);

  txt(60, noteBoxY + 66, 'F2', 9, 0.15, 0.20, 0.30, 'INDEPENDENT CONTRACTOR TAX & RECORDKEEPING NOTICE');
  txt(60, noteBoxY + 49, 'F1', 8.5, 0.30, 0.35, 0.43, '1. Retain this PDF voucher for your annual income tax filing (CRA Form T2125 / Corporate return).');
  txt(60, noteBoxY + 35, 'F1', 8.5, 0.30, 0.35, 0.43, '2. As an independent subcontractor, you are responsible for remitting applicable income taxes, CPP,');
  txt(60, noteBoxY + 22, 'F1', 8.5, 0.30, 0.35, 0.43, cleanHst
    ? `   and collected HST under CRA Registration #${cleanHst} to the Canada Revenue Agency (CRA).`
    : '   and any applicable GST/HST registration obligations to the Canada Revenue Agency (CRA).');
  txt(60, noteBoxY + 8, 'F1', 8.5, 0.30, 0.35, 0.43, `3. Synchronized with QuickBooks Online AP (Bill #${docNumber || billId} / Txn ID ${billId}).`);

  hLine(48, 564, 88, 0.5, 0.82, 0.85, 0.90);
  txt(48, 72, 'F1', 8, 0.48, 0.53, 0.60, `Generated autonomously by Titan OS V6.2.3 on ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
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
  for (let i = 1; i <= pdfObjects.length; i++) {
    xrefStr += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xrefStr += `trailer\n<< /Size ${pdfObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  bodyChunks.push(Buffer.from(xrefStr, 'ascii'));

  return Buffer.concat(bodyChunks);
}

// ====================================================================
// 0C. SUPABASE ARCHIVAL, QBO ATTACHABLE UPLOAD & META WHATSAPP PDF SEND
// ====================================================================

async function archivePdfToSupabaseVault(config, pdfBuffer, fileName) {
  if (!config?.supabase?.url || !config?.supabase?.serviceRoleKey || !pdfBuffer) return null;
  try {
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const safeName = String(fileName || 'voucher.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
    const objectPath = `${yyyy}/${mm}/vouchers_${crypto.randomUUID().slice(0, 8)}_${safeName}`;
    const bucket = config.supabase.bucket || 'titan-private-media';

    const upRes = await fetch(`${config.supabase.url}/storage/v1/object/${bucket}/${objectPath}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.supabase.serviceRoleKey}`,
        'apikey': config.supabase.serviceRoleKey,
        'Content-Type': 'application/pdf'
      },
      body: pdfBuffer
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
    console.warn('[Voucher Supabase Vault] Archival skipped:', err.message);
    return null;
  }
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

function buildLocalizedVoucherCaption({ workerLanguage, vendorName, docNumber, description, amountCad, hstNumber = null, hstAmountCad = 0 }) {
  const lang = String(workerLanguage || 'English').trim().toLowerCase();
  const amtStr = `$${Number(amountCad || 0).toFixed(2)} CAD`;
  const cleanHst = normalizeHstNumber(hstNumber);
  const hstVal = Number(hstAmountCad || 0);
  const hstLine = cleanHst && hstVal > 0 ? `\n🍁 *HST (13% | ${cleanHst}):* $${hstVal.toFixed(2)} CAD` : '';

  if (lang.startsWith('span')) {
    return (
      `🧾 *COMPROBANTE DE PAGO / FACTURA FISCAL*\n` +
      `──────────────────────────────\n` +
      `📄 *Ref:* #${docNumber}\n` +
      `👤 *Contratista:* ${vendorName}\n` +
      `🛠️ *Detalle:* ${description}${hstLine}\n` +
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
      `🛠️ *Kazi:* ${description}${hstLine}\n` +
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
      `🛠️ *ਵੇਰਵਾ:* ${description}${hstLine}\n` +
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
    `🛠️ *Scope:* ${description}${hstLine}\n` +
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
// 1B. DYNAMIC CATALOG, TAX CODE, ACCOUNTS, VENDORS & NUMBER RESOLUTION
// ====================================================================

let cachedItems = null;
let cachedTaxCodes = null;
let cachedAccounts = null;
const cachedVendorsMap = new Map();

async function getCachedCatalogItems(config) {
  if (cachedItems && cachedItems.length > 0) return cachedItems;
  try {
    const qboData = await qboApiRequest(config, `select * from Item where Active=true MAXRESULTS 500`);
    const rawItems = qboData?.QueryResponse?.Item || [];

    cachedItems = rawItems.filter(i => {
      const type = (i.Type || '').toLowerCase();
      return type !== 'category' && type !== 'bundle' && type !== 'group';
    });

    console.log(`[QBO Catalog] Filtered ${cachedItems.length} sellable items (excluded ${rawItems.length - cachedItems.length} categories/bundles/groups)`);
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
  } else if (/\b(hardware|supplies|lumber|electric|sealant|silicone|home\s*depot|canadian\s*tire|mcmaster|material)/i.test(signal)) {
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
// 3. MULTIMODAL RECEIPT PROCESSING (PAYEE ID + CATEGORY + TAX + PHOTO ATTACH)
// ====================================================================

async function handleReceiptUpload(config, batch, dispatchTarget, sendWhatsAppMessage, callerIdentity = null, airtableWriteWithAutoDrop = null) {
  if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;

  await sendWhatsAppMessage(dispatchTarget, "⏳ Analyzing receipt data...");
  const submitterName = callerIdentity?.name || 'Field Tech';
  const workerRecord = callerIdentity?.workerRecord;

  const prompt = `You are the Titan OS Financial Copilot. Extract ONLY the merchant/vendor name, total amount (including tax), tax amount (0 if none or USD/exempt), currency ("CAD" or "USD"), general category (choose best fit: "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office"), and transaction date (YYYY-MM-DD) from this receipt. Return strictly JSON.`;

  const parts = [{ text: prompt }];
  batch.items.forEach(item => {
    if (item.uri) {
      parts.push({
        file_data: { mime_type: item.mimeType || 'image/jpeg', file_uri: item.uri }
      });
    } else if (item.buffer) {
      parts.push({
        inline_data: { mime_type: item.mimeType || 'image/jpeg', data: item.buffer.toString('base64') }
      });
    }
  });

  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json',
      responseSchema: {
        type: "object",
        properties: {
          vendor: { type: "string" },
          total_amount: { type: "number" },
          tax_amount: { type: "number" },
          currency: { type: "string" },
          category: { type: "string" },
          date: { type: "string" }
        },
        required: ["vendor", "total_amount", "category"]
      }
    }
  };

  try {
    const data = await callFinanceGeminiJson(config, payload, true);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const extracted = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    const vendorName = String(extracted.vendor || 'Unknown Vendor').trim();
    const totalAmount = Math.max(0, parseFloat(extracted.total_amount) || 0.00);
    const extractedTax = Math.max(0, parseFloat(extracted.tax_amount) || 0.00);
    const currencyCode = String(extracted.currency || 'CAD').toUpperCase() === 'USD' ? 'USD' : 'CAD';
    const categoryName = String(extracted.category || 'Hardware & Supplies').trim();
    const txnDate = /^\d{4}-\d{2}-\d{2}$/.test(String(extracted.date || ''))
      ? extracted.date
      : new Date().toISOString().slice(0, 10);

    let expenseRef = Math.floor(100 + Math.random() * 900);
    if (airtableWriteWithAutoDrop) {
      const airtablePayload = {
        'Workflow Mode': 'EXPENSE',
        'Action Items': `QBO expense logged: $${totalAmount.toFixed(2)} ${currencyCode} at ${vendorName} (${categoryName}).`,
        'Last Note': `[RECEIPT LOGGED] $${totalAmount.toFixed(2)} ${currencyCode} at ${vendorName} (${categoryName}) submitted by ${submitterName}.`
      };

      if (workerRecord?.id) airtablePayload['Worker'] = [workerRecord.id];
      const reportRec = await airtableWriteWithAutoDrop('Reports 2', airtablePayload);
      if (reportRec?.record?.id) expenseRef = reportRec.record.id.slice(-4).toUpperCase();
      else if (reportRec?.id) expenseRef = reportRec.id.slice(-4).toUpperCase();
    }

    let qboStatusText = "Dispatched to QuickBooks";
    let mappedAccountName = categoryName;

    if (config?.qbo?.companyId && (config.qbo.accessToken || config.qbo.refreshToken)) {
      try {
        const paymentAccount = await resolveQboPaymentAccount(config);
        const expenseAccount = await resolveQboExpenseAccount(config, categoryName, vendorName);
        mappedAccountName = expenseAccount.name || categoryName;

        const vendorRef = await findOrCreateQboVendor(config, vendorName);
        const hasValidCanadianTax = currencyCode === 'CAD' && extractedTax > 0 && extractedTax < totalAmount;
        const taxCodeRef = await resolveQboTaxCode(config, hasValidCanadianTax);
        const netAmount = hasValidCanadianTax
          ? Number((totalAmount - extractedTax).toFixed(2))
          : Number(totalAmount.toFixed(2));

        const purchasePayload = {
          PaymentType: "Cash",
          TxnDate: txnDate,
          AccountRef: paymentAccount,
          GlobalTaxCalculation: hasValidCanadianTax ? "TaxExcluded" : "NotApplicable",
          PrivateNote: `Titan OS WhatsApp Receipt #${expenseRef} — Submitted by ${submitterName}`,
          Line: [{
            Amount: netAmount,
            DetailType: "AccountBasedExpenseLineDetail",
            Description: `${categoryName} - ${vendorName} (Submitted by ${submitterName})`,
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
            type: "Vendor"
          };
        }

        if (hasValidCanadianTax) {
          purchasePayload.TxnTaxDetail = {
            TotalTax: Number(extractedTax.toFixed(2))
          };
        }

        let purchaseRes = await qboApiRequest(config, '/purchase', 'POST', purchasePayload);

        // Fallback without tax split if QBO tenant rejects explicit tax code on Cash purchase
        if (!purchaseRes && hasValidCanadianTax) {
          const simplePayload = {
            PaymentType: "Cash",
            TxnDate: txnDate,
            AccountRef: paymentAccount,
            PrivateNote: `Titan OS WhatsApp Receipt #${expenseRef} — Submitted by ${submitterName} (Inc. $${extractedTax.toFixed(2)} tax)`,
            Line: [{
              Amount: Number(totalAmount.toFixed(2)),
              DetailType: "AccountBasedExpenseLineDetail",
              Description: `${categoryName} - ${vendorName} (Submitted by ${submitterName})`,
              AccountBasedExpenseLineDetail: {
                AccountRef: expenseAccount
              }
            }]
          };
          if (vendorRef && vendorRef.value) {
            simplePayload.EntityRef = {
              value: String(vendorRef.value),
              name: vendorRef.name,
              type: "Vendor"
            };
          }
          purchaseRes = await qboApiRequest(config, '/purchase', 'POST', simplePayload);
        }

        if (purchaseRes && purchaseRes.Purchase && purchaseRes.Purchase.Id) {
          const purchaseId = purchaseRes.Purchase.Id;
          let attachedCount = 0;

          for (let idx = 0; idx < batch.items.length; idx++) {
            const imgItem = batch.items[idx];
            if (imgItem?.buffer) {
              const ext = String(imgItem.mimeType || '').includes('png') ? 'png' : 'jpg';
              const safeVendorSlug = vendorName.replace(/[^A-Za-z0-9]/g, '_').slice(0, 20) || 'Receipt';
              const attached = await attachFileToQboEntity(
                config,
                'Purchase',
                purchaseId,
                imgItem.buffer,
                `Receipt_${safeVendorSlug}_${expenseRef}_${idx + 1}.${ext}`,
                imgItem.mimeType || 'image/jpeg'
              );
              if (attached) attachedCount++;
            }
          }

          qboStatusText = attachedCount > 0
            ? "Dispatched + Image Attached in QuickBooks"
            : "Dispatched to QuickBooks";
        } else if (!purchaseRes || purchaseRes.__authError) {
          qboStatusText = "Dispatched to Ghost Ledger (QBO Pending)";
        }
      } catch (qboErr) {
        console.warn('[QBO Expense Sync] Push warning:', qboErr.message);
        qboStatusText = "Dispatched to Ghost Ledger (QBO Pending)";
      }
    }

    const taxLine = extractedTax > 0 ? `\n🍁 *Tax Extracted:* $${extractedTax.toFixed(2)} ${currencyCode}` : '';

    const card = `🧾 *TITAN OS | EXPENSE RECEIPT LOGGED*\n` +
                 `──────────────────────────────\n` +
                 `👤 *Submitted By:* ${submitterName}\n` +
                 `💰 *Total Amount:* $${totalAmount.toFixed(2)} ${currencyCode}${taxLine}\n` +
                 `📸 *Receipt Count:* ${batch.items.length} photo(s)\n` +
                 `──────────────────────────────\n` +
                 `📋 *Merchant Breakdown:*\n` +
                 `• *${vendorName}:* $${totalAmount.toFixed(2)} → _${mappedAccountName}_\n` +
                 `──────────────────────────────\n` +
                 `🧾 *Expense Ref:* #${expenseRef} (${qboStatusText})`;

    await sendWhatsAppMessage(dispatchTarget, card);
  } catch (e) {
    console.error("[Receipt Engine Error]", e);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to extract receipt data: ${e.message}`);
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
  hstNumber = null,
  hstAmount = 0,
  description,
  memo = '',
  txnDate = null,
  docNumber = null
}) {
  try {
    const cleanHst = normalizeHstNumber(hstNumber);
    const hasHst = Boolean(cleanHst);
    const cleanSubtotal = subtotal !== null && subtotal !== undefined
      ? Number(parseFloat(subtotal || 0).toFixed(2))
      : Number(parseFloat(amount || 0).toFixed(2));
    const cleanHstAmount = hasHst
      ? Number((hstAmount > 0 ? parseFloat(hstAmount) : cleanSubtotal * ONTARIO_HST_RATE).toFixed(2))
      : 0;
    const expectedTotal = Number((cleanSubtotal + cleanHstAmount).toFixed(2));

    if (!vendorName || cleanSubtotal <= 0) {
      return { ok: false, error: 'Invalid vendor name or zero bill amount' };
    }

    const vendorRef = await findOrCreateQboVendor(config, vendorName, workerPhone);
    if (!vendorRef || !vendorRef.value) {
      return { ok: false, error: `Could not resolve or create QBO Supplier "${vendorName}"` };
    }

    const expenseAccount = await resolveQboExpenseAccount(config, 'Subcontractor Installation Labour', description);
    const taxCodeRef = await resolveQboTaxCode(config, hasHst);
    const effectiveDate = txnDate || new Date().toISOString().slice(0, 10);
    const cleanDocNum = docNumber ? String(docNumber).slice(0, 21) : null;
    const hstMemoSuffix = hasHst
      ? ` | CRA HST #: ${cleanHst} (13% HST: $${cleanHstAmount.toFixed(2)})`
      : ' | HST: Not Registered (Exempt)';
    const finalMemo = `${memo || description}${hstMemoSuffix}`;

    // Idempotency Guard: Check if this exact DocNumber already exists for this Vendor in QBO
    if (cleanDocNum) {
      const escapedDoc = cleanDocNum.replace(/'/g, "\\'");
      const dupCheck = await qboApiRequest(
        config,
        `select Id, DocNumber, TotalAmt from Bill where VendorRef = '${vendorRef.value}' and DocNumber = '${escapedDoc}' MAXRESULTS 1`
      );
      const existingBill = dupCheck?.QueryResponse?.Bill?.[0];
      if (existingBill) {
        console.log(`[QBO Bill Idempotency] Bill #${cleanDocNum} already exists (ID ${existingBill.Id}). Reusing existing record.`);
        return {
          ok: true,
          alreadyExisted: true,
          billId: existingBill.Id,
          docNumber: existingBill.DocNumber || existingBill.Id,
          vendorName: vendorRef.name,
          subtotal: cleanSubtotal,
          hstNumber: cleanHst,
          hstAmount: cleanHstAmount,
          amount: parseFloat(existingBill.TotalAmt) || expectedTotal,
          accountName: expenseAccount.name
        };
      }
    }

    const billPayload = {
      VendorRef: {
        value: String(vendorRef.value),
        name: vendorRef.name
      },
      TxnDate: effectiveDate,
      GlobalTaxCalculation: hasHst ? "TaxExcluded" : "NotApplicable",
      PrivateNote: finalMemo,
      Line: [{
        Id: "1",
        Amount: cleanSubtotal,
        DetailType: "AccountBasedExpenseLineDetail",
        Description: description,
        AccountBasedExpenseLineDetail: {
          AccountRef: expenseAccount,
          TaxCodeRef: { value: String(taxCodeRef.value) }
        }
      }]
    };

    if (hasHst && cleanHstAmount > 0) {
      billPayload.TxnTaxDetail = { TotalTax: cleanHstAmount };
    }
    if (cleanDocNum) {
      billPayload.DocNumber = cleanDocNum;
    }

    let res = await qboApiRequest(config, '/bill', 'POST', billPayload);

    // Defensive Fallback 1: Retry without explicit TxnTaxDetail if QBO auto-calculates HST from TaxCodeRef
    if ((!res || !res.Bill) && hasHst) {
      const autoTaxPayload = { ...billPayload };
      delete autoTaxPayload.TxnTaxDetail;
      res = await qboApiRequest(config, '/bill', 'POST', autoTaxPayload);
    }

    // Defensive Fallback 2: Retry without TaxCodeRef if QBO tenant has AP tax codes disabled on Bills
    if (!res || !res.Bill) {
      const fallbackPayload = {
        VendorRef: {
          value: String(vendorRef.value),
          name: vendorRef.name
        },
        TxnDate: effectiveDate,
        PrivateNote: finalMemo,
        Line: [{
          Id: "1",
          Amount: expectedTotal,
          DetailType: "AccountBasedExpenseLineDetail",
          Description: hasHst ? `${description} (Inc. 13% HST #${cleanHst})` : description,
          AccountBasedExpenseLineDetail: {
            AccountRef: expenseAccount
          }
        }]
      };
      if (cleanDocNum) fallbackPayload.DocNumber = cleanDocNum;
      res = await qboApiRequest(config, '/bill', 'POST', fallbackPayload);
    }

    if (res && res.Bill) {
      const postedTotal = res.Bill.TotalAmt ? Number(parseFloat(res.Bill.TotalAmt).toFixed(2)) : expectedTotal;
      return {
        ok: true,
        alreadyExisted: false,
        billId: res.Bill.Id,
        docNumber: res.Bill.DocNumber || res.Bill.Id,
        vendorName: vendorRef.name,
        subtotal: cleanSubtotal,
        hstNumber: cleanHst,
        hstAmount: cleanHstAmount,
        amount: postedTotal,
        accountName: expenseAccount.name
      };
    }

    return { ok: false, error: 'QuickBooks rejected Bill creation payload' };
  } catch (err) {
    console.error('[QBO Bill Creation Error]:', err.message);
    return { ok: false, error: err.message };
  }
}

/**
 * Generates the Subcontractor Tax Voucher PDF, attaches it onto the QBO Supplier Bill for
 * Bounce Padel's bookkeeper, archives a backup in Supabase, and sends the downloadable
 * PDF document directly into the subcontractor's WhatsApp thread.
 */
async function generateAndDispatchWorkerPdfVoucher(config, item, billResult, batchContext, sendWhatsAppMessage) {
  const issueDate = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  const rateBasis = item.hours && item.hourlyRate
    ? `${item.hours} hrs @ $${Number(item.hourlyRate).toFixed(2)}/hr`
    : (item.payTier ? `Flat Rate (${item.payTier})` : 'Approved Flat Rate');

  const safeVendorSlug = String(billResult.vendorName || item.workerName || 'Contractor')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26);
  const safeDocSlug = String(billResult.docNumber || billResult.billId || 'Voucher')
    .replace(/[^A-Za-z0-9_-]+/g, '');
  const fileName = `Invoice_${safeVendorSlug}_${safeDocSlug}.pdf`;

  const effectiveHstNumber = billResult.hstNumber || item.hstNumber || null;
  const effectiveHstAmount = Number(billResult.hstAmount ?? item.hstAmount ?? 0);
  const effectiveSubtotal = Number(billResult.subtotal ?? item.subtotal ?? (billResult.amount - effectiveHstAmount));

  let pdfBuffer = null;
  let qboAttached = false;
  let whatsappSent = false;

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
      amountCad: billResult.amount
    });
  } catch (pdfErr) {
    console.error('[PDF Voucher Build Error]:', pdfErr.message);
    return { whatsappSent: false, qboAttached: false };
  }

  // 1. Archive backup copy in Supabase Vault + Attach PDF directly onto QBO Supplier Bill in parallel
  const [signedVaultUrl, attachedOk] = await Promise.all([
    archivePdfToSupabaseVault(config, pdfBuffer, fileName),
    !billResult.alreadyExisted
      ? attachFileToQboEntity(config, 'Bill', billResult.billId, pdfBuffer, fileName, 'application/pdf')
      : Promise.resolve(true)
  ]);
  qboAttached = Boolean(attachedOk);

  // 2. Dispatch downloadable PDF document directly to worker's WhatsApp chat
  if (item.workerPhone) {
    const captionText = buildLocalizedVoucherCaption({
      workerLanguage: item.workerLanguage || 'English',
      vendorName: billResult.vendorName,
      docNumber: billResult.docNumber,
      description: item.description,
      amountCad: billResult.amount,
      hstNumber: effectiveHstNumber,
      hstAmountCad: effectiveHstAmount
    });

    const waRes = await uploadAndSendWhatsAppPdfDocument(
      config,
      item.workerPhone,
      pdfBuffer,
      fileName,
      captionText,
      signedVaultUrl,
      sendWhatsAppMessage
    );
    whatsappSent = Boolean(waRes?.ok);
  }

  return { whatsappSent, qboAttached, signedVaultUrl, fileName };
}

/**
 * Stages flat-rate court installation (or turf replacement) payouts and routes approval
 * EXCLUSIVELY to active Workers carrying the "Payroll" role pill (e.g., Bob only).
 */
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
    pruneExpiredPayoutBatches();
    if (!site) return null;

    const payrollApprovers = await resolvePayrollApproverPhones(config, allWorkers);
    const targetApprovers = payrollApprovers.length > 0
      ? payrollApprovers
      : (executivePhone ? [normalizeE164Digits(executivePhone)] : []);

    if (targetApprovers.length === 0) return null;

    const siteName = String(site.fields?.['Site Name'] || 'Completed Court').trim();
    const assignedWorkerIds = Array.isArray(site.fields?.['Assigned Workers']) ? site.fields['Assigned Workers'] : [];
    const assignedCrewName = String(site.fields?.['Assigned Crew'] || '').trim().toLowerCase();

    const candidateMap = new Map();
    if (leadWorker?.id) candidateMap.set(leadWorker.id, leadWorker);

    for (const w of allWorkers) {
      if (!w || !w.id || !w.fields) continue;
      if (w.fields['Active'] === false) continue;

      const tier = String(w.fields['Pay Tier'] || '').trim();
      if (!tier || tier === 'N/A' || tier === 'Hourly Only') continue;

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
      const f = w.fields || {};
      const fullName = String(f['Full Name'] || 'Installer').trim();
      const qboVendorName = String(f['QBO Vendor Name'] || fullName).trim();
      const payTier = String(f['Pay Tier'] || '').trim();
      const workerPhone = String(f['WhatsApp Number'] || '').trim();
      const workerLanguage = String(f['Language'] || 'English').trim();
      const rawHst = f['HST Number'] || null;

      if (payTier === 'N/A' || payTier === 'Hourly Only') continue;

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

      const tax = computeSubcontractorTaxBreakdown(rate, rawHst);
      const isLeadCloser = leadWorker && leadWorker.id === workerId;
      const rawPins = sitePinDaysByWorkerId[workerId];
      const distinctPinDays = rawPins
        ? (Array.isArray(rawPins) ? new Set(rawPins).size : (rawPins.size || 0))
        : 0;

      const qualifiesAutomatically = isLeadCloser || isTurfReplacement || distinctPinDays >= 3;

      if (qualifiesAutomatically) {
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

    const batchId = `COURT_${Date.now().toString(36).toUpperCase()}`;
    const totalPayout = Number(approvedItems.reduce((sum, i) => sum + i.amount, 0).toFixed(2));
    const totalHst = Number(approvedItems.reduce((sum, i) => sum + (i.hstAmount || 0), 0).toFixed(2));

    pendingPayoutBatches.set(batchId, {
      batchId,
      type: isTurfReplacement ? 'TURF_PAYOUT' : 'COURT_PAYOUT',
      siteName,
      items: approvedItems,
      createdAt: Date.now()
    });

    const itemLines = approvedItems.length > 0
      ? approvedItems.map(i => {
          const badge = i.isLeadCloser ? '🏁 Lead Sweep' : `📍 ${i.pinDays}d Pins`;
          const hstTag = i.hstNumber
            ? ` + $${i.hstAmount.toFixed(2)} HST (${i.hstNumber})`
            : ' (No HST)';
          return `• *${i.workerName}* → _${i.vendorName}_: *$${i.amount.toFixed(2)}*${hstTag} (${badge})`;
        }).join('\n')
      : '• _No auto-verified crew items yet._';

    const warningBlock = reviewWarnings.length > 0
      ? `\n──────────────────────────────\n⚠️ *Needs Pin Review (<3 Days):*\n${reviewWarnings.join('\n')}`
      : '';

    const hstSummaryLine = totalHst > 0 ? `\n🍁 *Includes 13% Ontario HST:* $${totalHst.toFixed(2)} CAD` : '';

    const card = `💸 *TITAN OS | PAYROLL & SUBCONTRACTOR APPROVAL*\n` +
                 `──────────────────────────────\n` +
                 `🏟️ *Site:* ${siteName}\n` +
                 `🛠️ *Scope:* ${isTurfReplacement ? 'Turf Replacement' : 'Turnkey Court Installation'}\n` +
                 `──────────────────────────────\n` +
                 `${itemLines}${warningBlock}\n` +
                 `──────────────────────────────\n` +
                 `💰 *Total Ready for QBO:* $${totalPayout.toFixed(2)} CAD${hstSummaryLine}\n` +
                 `Tap below to post Supplier Bill(s) to QBO & send PDF tax vouchers to the crew.`;

    for (const approverPhone of targetApprovers) {
      if (approvedItems.length > 0 && typeof sendWhatsAppButtons === 'function') {
        const buttons = [
          { id: `QBO_POST_BILLS_${batchId}`, title: "Post Bills to QBO" },
          { id: `QBO_SKIP_BILLS_${batchId}`, title: "Hold / Skip" }
        ];
        await sendWhatsAppButtons(config, approverPhone, card, buttons);
      } else if (typeof sendWhatsAppMessage === 'function') {
        await sendWhatsAppMessage(approverPhone, card);
      }
    }

    return { batchId, approvedCount: approvedItems.length, totalPayout, totalHst, routedTo: targetApprovers };
  } catch (err) {
    console.error('[stageInstallerCourtPayouts Error]:', err.message);
    return null;
  }
}

/**
 * Stages a weekly hourly worker submission ("52 this week", "total hours 56", "67 hrs this week")
 * and routes the one-tap QBO Bill + PDF Voucher approval card EXCLUSIVELY to "Payroll" pill holders.
 */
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
    pruneExpiredPayoutBatches();
    const hours = Number(parseFloat(reportedHours || 0).toFixed(2));
    if (!worker || !worker.fields || hours <= 0 || hours > 140) return null;

    const f = worker.fields;
    const workerName = String(f['Full Name'] || 'Crew Member').trim();
    const vendorName = String(f['QBO Vendor Name'] || workerName).trim();
    const workerPhone = String(f['WhatsApp Number'] || '').trim();
    const workerLanguage = String(f['Language'] || 'English').trim();
    const hourlyRate = parseNumericCurrency(f['Hourly Rate']);
    const rawHst = f['HST Number'] || null;

    // 1. Confirm receipt to worker in a clean, natural Zero-UI reply
    if (workerDispatchTarget && typeof sendWhatsAppMessage === 'function') {
      await sendWhatsAppMessage(
        workerDispatchTarget,
        `✅ *Hours Logged*\nGot it, ${workerName} — *${hours} hrs* recorded for this week and sent to Payroll.`
      );
    }

    const payrollApprovers = await resolvePayrollApproverPhones(config);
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
    const tax = computeSubcontractorTaxBreakdown(subtotal, rawHst);
    const weekEnding = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const batchId = `HRS_${Date.now().toString(36).toUpperCase()}`;

    let deltaBlock = '';
    if (titanLoggedMaintHours !== null && Number.isFinite(Number(titanLoggedMaintHours)) && Number(titanLoggedMaintHours) > 0) {
      const tHrs = Number(Number(titanLoggedMaintHours).toFixed(2));
      const diff = Number((hours - tHrs).toFixed(2));
      const sign = diff >= 0 ? `+${diff}` : `${diff}`;
      deltaBlock = `\n📊 *Titan Pin-to-Sweep Span:* ${tHrs} hrs (Delta: ${sign} hrs)`;
    }

    const billItem = {
      workerId: worker.id,
      workerName,
      vendorName,
      workerPhone,
      workerLanguage,
      hours,
      hourlyRate,
      subtotal: tax.subtotal,
      hstNumber: tax.hstNumber,
      hstAmount: tax.hstAmount,
      amount: tax.totalAmount,
      description: `Weekly Hours (${weekEnding}): ${hours} hrs @ $${hourlyRate.toFixed(2)}/hr — ${workerName}`,
      docNumber: `WK-${weekEnding.slice(5).replace('-', '')}-${workerName.replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase()}`
    };

    pendingPayoutBatches.set(batchId, {
      batchId,
      type: 'WEEKLY_HOURS',
      siteName: `Week Ending ${weekEnding}`,
      items: [billItem],
      createdAt: Date.now()
    });

    const hstCardBlock = tax.hasHst
      ? `\n🧾 *HST #:* ${tax.hstNumber}\n🍁 *Ontario HST (13%):* $${tax.hstAmount.toFixed(2)} CAD`
      : `\n🧾 *HST #:* Not Registered ($0.00 Tax)`;

    const execCard = `⏱️ *TITAN OS | WEEKLY HOURS → QBO BILL*\n` +
                     `──────────────────────────────\n` +
                     `👤 *Worker:* ${workerName} (_${vendorName}_)\n` +
                     `🕒 *Reported Hours:* ${hours} hrs\n` +
                     `💵 *Hourly Rate:* $${hourlyRate.toFixed(2)}/hr${deltaBlock}\n` +
                     `💬 *Raw Note:* "${String(rawMessage).slice(0, 90)}"\n` +
                     `──────────────────────────────\n` +
                     `💵 *Subtotal:* $${tax.subtotal.toFixed(2)} CAD${hstCardBlock}\n` +
                     `💰 *Total Bill:* $${tax.totalAmount.toFixed(2)} CAD\n` +
                     `Tap below to post Supplier Bill to QBO & send downloadable PDF voucher.`;

    for (const approverPhone of targetApprovers) {
      if (typeof sendWhatsAppButtons === 'function') {
        const buttons = [
          { id: `QBO_POST_BILLS_${batchId}`, title: "Post Bill to QBO" },
          { id: `QBO_SKIP_BILLS_${batchId}`, title: "Hold / Skip" }
        ];
        await sendWhatsAppButtons(config, approverPhone, execCard, buttons);
      } else if (typeof sendWhatsAppMessage === 'function') {
        await sendWhatsAppMessage(approverPhone, execCard);
      }
    }

    return { batchId, totalAmount: tax.totalAmount, subtotal: tax.subtotal, hstAmount: tax.hstAmount, hours, hourlyRate, routedTo: targetApprovers };
  } catch (err) {
    console.error('[stageWeeklyHoursPayout Error]:', err.message);
    return null;
  }
}

/**
 * Executes a staged QBO Vendor Bill batch when a "Payroll" pill holder taps "Post Bill(s) to QBO",
 * attaches the PDF voucher directly onto the QBO Bill, and sends the downloadable PDF file to each worker.
 */
async function executeApprovedQboPayoutBatch(config, batchId, dispatchTarget, sendWhatsAppMessage) {
  try {
    pruneExpiredPayoutBatches();

    // Enforce Payroll-Pill RBAC Lock (blocks general Finance/Admin users without Payroll pill)
    const authorized = await isAuthorizedPayrollApprover(config, dispatchTarget);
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

    if (rawId.startsWith('QBO_SKIP_BILLS_')) {
      pendingPayoutBatches.delete(skipId);
      await sendWhatsAppMessage(dispatchTarget, `⏸️ Payout batch *#${skipId}* held — no Bills posted to QuickBooks and no PDF vouchers sent.`);
      return { skipped: true };
    }

    const batch = pendingPayoutBatches.get(cleanId);
    if (!batch) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Payout batch *#${cleanId}* already processed or expired.`);
      return null;
    }

    // Remove immediately to prevent double-tap duplicate bills
    pendingPayoutBatches.delete(cleanId);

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
      const res = await createQboVendorBill(config, {
        vendorName: item.vendorName,
        workerPhone: item.workerPhone,
        amount: item.amount,
        subtotal: item.subtotal,
        hstNumber: item.hstNumber,
        hstAmount: item.hstAmount,
        description: item.description,
        memo: `Titan OS Approved Payout (${batch.siteName}) — ${item.workerName}`,
        docNumber: item.docNumber
      });

      if (res.ok) {
        totalPosted += res.amount;
        const voucherOutcome = await generateAndDispatchWorkerPdfVoucher(
          config,
          item,
          res,
          batch,
          sendWhatsAppMessage
        );
        if (voucherOutcome.whatsappSent) pdfsDelivered++;
        if (voucherOutcome.qboAttached) qboPdfsAttached++;

        const hstTag = res.hstNumber ? ` [HST #${res.hstNumber}]` : '';
        const badges = [
          voucherOutcome.whatsappSent ? '📄 PDF→Crew' : null,
          voucherOutcome.qboAttached ? '📎 PDF→QBO' : null
        ].filter(Boolean).join(', ');

        successes.push(
          `• *${res.vendorName}*: $${res.amount.toFixed(2)}${hstTag} (Bill #${res.docNumber} → _${res.accountName}_)${badges ? ` [${badges}]` : ''}`
        );
      } else {
        failures.push(`• *${item.vendorName}* ($${item.amount.toFixed(2)}): ${res.error}`);
      }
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
                 `📄 *PDF Tax Vouchers Sent to Crew:* ${pdfsDelivered}/${successes.length}\n` +
                 `📎 *PDFs Attached Inside QBO:* ${qboPdfsAttached}/${successes.length}\n` +
                 `Ready to match against your e-transfer(s).`;
    }

    await sendWhatsAppMessage(dispatchTarget, summary);
    return { successes, failures, pdfsDelivered, qboPdfsAttached };
  } catch (err) {
    console.error('[executeApprovedQboPayoutBatch Error]:', err.message);
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Error posting Supplier Bills to QuickBooks: ${err.message}`);
    return null;
  }
}

// ====================================================================
// 4. SUBCONTRACTOR CHANGE-ORDER ENGINE
// ====================================================================

async function handleConversationalChangeOrder(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons, callerIdentity = null) {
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
    const data = await callFinanceGeminiJson(config, {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
    }, false);

    const rawJSON = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const changeOrder = JSON.parse(rawJSON.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    const customerRef = await findOrCreateQboCustomer(config, changeOrder.client_name || siteNameTarget);
    if (!customerRef) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to bind change-order: Customer "${changeOrder.client_name}" not found in QuickBooks.`);
      return;
    }

    const hstTaxRef = await resolveQboTaxCode(config, true);
    const exemptTaxRef = await resolveQboTaxCode(config, false);

    const qboLines = [];
    for (const item of changeOrder.line_items) {
      const itemRef = await resolveCategoryItemRef(config, item.category, item.description);
      qboLines.push({
        Amount: item.amount,
        DetailType: "SalesItemLineDetail",
        Description: item.description,
        SalesItemLineDetail: {
          Qty: item.quantity,
          UnitPrice: item.unit_price,
          ItemRef: { value: String(itemRef.value) },
          TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
        }
      });
    }

    const estDocNum = await getNextEstimateNumber(config);

    const estPayload = {
      DocNumber: estDocNum,
      CustomerRef: {
        value: String(customerRef.value),
        name: customerRef.name
      },
      GlobalTaxCalculation: "TaxExcluded",
      TxnTaxDetail: {
        TxnTaxCodeRef: { value: String(hstTaxRef.value) }
      },
      Line: qboLines,
      TxnStatus: "Pending",
      CustomField: [{
        DefinitionId: "1",
        StringValue: "CHANGE_ORDER",
        Type: "StringTypeBasic"
      }]
    };

    const qboRes = await qboApiRequest(config, '/estimate', 'POST', estPayload);
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('estimates_generated');

    const estimateDocNumber = qboRes?.Estimate?.DocNumber || estDocNum;
    const totalFormatted = Number(changeOrder.total_amount || 0).toFixed(2);
    const finalTotal = qboRes?.Estimate?.TotalAmt || totalFormatted;

    const breakdownText = changeOrder.line_items.map(i => `• ${i.description.replace(/\n/g, ' ').slice(0, 32)}.. (x${i.quantity}): $${Number(i.amount || 0).toFixed(2)}`).join('\n');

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
        { id: `QBO_APPROVE_CO_${qboRes?.Estimate?.Id || '0'}`, title: "Approve & Lock" },
        { id: `QBO_EMAIL_EST_${qboRes?.Estimate?.Id || '0'}`, title: "Email to Client" }
      ];
      await sendWhatsAppButtons(config, dispatchTarget, card, buttons);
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
  if (!clientName) return null;
  const cleanName = clientName.trim().replace(/'/g, "\\'");

  const query = `select * from Customer where DisplayName LIKE '%${cleanName}%' and Active in (true, false) MAXRESULTS 1`;
  const qboData = await qboApiRequest(config, query);

  const billAddrPayload = address ? {
    Line1: typeof address === 'string' ? address : (address.line1 || address.street || ''),
    City: typeof address === 'object' ? (address.city || 'Aurora') : 'Aurora',
    CountrySubDivisionCode: typeof address === 'object' ? (address.province || 'ON') : 'ON',
    PostalCode: typeof address === 'object' ? (address.postal_code || '') : '',
    Country: 'Canada'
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

    if (billAddrPayload && (!existing.BillAddr || !existing.BillAddr.Line1)) {
      patchPayload.BillAddr = billAddrPayload;
      needsPatch = true;
    }

    if (needsPatch) {
      await qboApiRequest(config, '/customer', 'POST', patchPayload);
    }

    return {
      value: existing.Id,
      name: existing.DisplayName,
      email: existing.PrimaryEmailAddr?.Address || email
    };
  }

  const payload = {
    DisplayName: clientName.trim(),
    PrintOnCheckName: clientName.trim()
  };

  if (email) payload.PrimaryEmailAddr = { Address: email.trim().toLowerCase() };
  if (phone) payload.PrimaryPhone = { FreeFormNumber: String(phone).replace(/[^\d+]/g, '') };
  if (billAddrPayload) payload.BillAddr = billAddrPayload;

  const createRes = await qboApiRequest(config, '/customer', 'POST', payload);
  if (createRes?.Customer) {
    return {
      value: createRes.Customer.Id,
      name: createRes.Customer.DisplayName,
      email: createRes.Customer.PrimaryEmailAddr?.Address || email
    };
  }

  const fallbackName = `${clientName.trim()} (${new Date().toLocaleDateString('en-CA')})`;
  payload.DisplayName = fallbackName;
  const fallbackRes = await qboApiRequest(config, '/customer', 'POST', payload);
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
    const data = await callFinanceGeminiJson(config, {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
    }, false);

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    if (parsed.line_items && parsed.line_items.length > 0) {
      return parsed;
    }
    throw new Error("Gemini returned invalid line items schema.");
  } catch (err) {
    console.error('[Finance RAG Multi-Line Error]:', err.message);
    return null;
  }
}

// ====================================================================
// 7. INVOICE & ESTIMATE ORCHESTRATION (ONE-TAP DISPATCH)
// ====================================================================

async function handleEstimateCreation(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons) {
  await sendWhatsAppMessage(dispatchTarget, "⏳ Deconstructing multi-line scope against architectural blueprints & tax engine...");

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = nlp.qbo_amount || 70000;

  const compiled = await expandLineItemsWithOracle(config, rawInput, fallbackAmount, oracleFileURIs);

  if (!compiled) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to parse structural scope from audio. Please try dictating the estimate details again.`);
  }

  const customerNameTarget = compiled.customer?.name || nlp.qbo_customer_name || nlp.referenced_entity_name || 'New Client';
  const customerEmail = nlp.qbo_customer_email || compiled.customer?.email || nlp.email || null;
  const customerAddress = compiled.customer?.address || null;

  const customerRef = await findOrCreateQboCustomer(config, customerNameTarget, customerEmail, nlp.phone, customerAddress);
  if (!customerRef) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to resolve or provision client "${customerNameTarget}" in QuickBooks.`);
  }

  const hstTaxRef = await resolveQboTaxCode(config, true);
  const exemptTaxRef = await resolveQboTaxCode(config, false);

  let computedSubtotal = 0;
  const qboLines = [];

  for (const item of compiled.line_items) {
    computedSubtotal += item.amount;
    const itemRef = await resolveCategoryItemRef(config, item.category, item.description);

    qboLines.push({
      Amount: item.amount,
      DetailType: "SalesItemLineDetail",
      Description: item.description,
      SalesItemLineDetail: {
        Qty: item.quantity || 1,
        UnitPrice: item.unit_price !== undefined ? item.unit_price : item.amount,
        ItemRef: { value: String(itemRef.value) },
        TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
      }
    });
  }

  const nextEstimateNum = await getNextEstimateNumber(config);

  const estPayload = {
    DocNumber: nextEstimateNum,
    CustomerRef: {
      value: String(customerRef.value),
      name: customerRef.name
    },
    GlobalTaxCalculation: "TaxExcluded",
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

  const createRes = await qboApiRequest(config, '/estimate', 'POST', estPayload);

  if (createRes && createRes.Estimate) {
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('estimates_generated');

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
        { id: `QBO_EMAIL_EST_${est.Id}`, title: "Email to Client" },
        { id: `QBO_CONVERT_${est.Id}_50`, title: "Bill 50% Draw" },
        { id: `QBO_CONVERT_${est.Id}_100`, title: "Bill 100% Full" }
      ];
      await sendWhatsAppButtons(config, dispatchTarget, estCard, buttons);
    } else {
      await sendWhatsAppMessage(dispatchTarget, estCard);
    }

  } else {
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to create estimate in QuickBooks. Check Intuit ledger authorization.`);
  }
}

async function handleInvoiceCreation(config, nlp, dispatchTarget, oracleFileURIs, sendWhatsAppMessage, sendWhatsAppButtons) {
  await sendWhatsAppMessage(dispatchTarget, "⏳ Generating formal multi-line invoice...");

  const rawInput = nlp.transcript_en || nlp.qbo_line_items || '';
  const fallbackAmount = nlp.qbo_amount || 70000;

  const compiled = await expandLineItemsWithOracle(config, rawInput, fallbackAmount, oracleFileURIs);

  if (!compiled) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to parse structural scope from audio. Please try dictating the invoice details again.`);
  }

  const customerNameTarget = compiled.customer?.name || nlp.qbo_customer_name || nlp.referenced_entity_name || 'New Client';
  const customerEmail = nlp.qbo_customer_email || compiled.customer?.email || nlp.email || null;
  const customerAddress = compiled.customer?.address || null;

  const customerRef = await findOrCreateQboCustomer(config, customerNameTarget, customerEmail, nlp.phone, customerAddress);
  if (!customerRef) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to resolve or provision client "${customerNameTarget}".`);
  }

  const hstTaxRef = await resolveQboTaxCode(config, true);
  const exemptTaxRef = await resolveQboTaxCode(config, false);

  let computedSubtotal = 0;
  const qboLines = [];

  for (const item of compiled.line_items) {
    computedSubtotal += item.amount;
    const itemRef = await resolveCategoryItemRef(config, item.category, item.description);

    qboLines.push({
      Amount: item.amount,
      DetailType: "SalesItemLineDetail",
      Description: item.description,
      SalesItemLineDetail: {
        Qty: item.quantity || 1,
        UnitPrice: item.unit_price !== undefined ? item.unit_price : item.amount,
        ItemRef: { value: String(itemRef.value) },
        TaxCodeRef: { value: String(item.taxable ? hstTaxRef.value : exemptTaxRef.value) }
      }
    });
  }

  const invoicePayload = {
    CustomerRef: {
      value: String(customerRef.value),
      name: customerRef.name
    },
    GlobalTaxCalculation: "TaxExcluded",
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

  const createRes = await qboApiRequest(config, '/invoice', 'POST', invoicePayload);

  if (createRes && createRes.Invoice) {
    if (metrics && metrics.incrementMetric) metrics.incrementMetric('invoices_generated');

    const inv = createRes.Invoice;
    const invDocNumber = inv.DocNumber || inv.Id || 'Issued';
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
        { id: `QBO_EMAIL_INV_${inv.Id}`, title: "Email Invoice" }
      ];
      await sendWhatsAppButtons(config, dispatchTarget, invCard, buttons);
    } else {
      await sendWhatsAppMessage(dispatchTarget, invCard);
    }

  } else {
    await sendWhatsAppMessage(dispatchTarget, `⚠️ Failed to create invoice in QuickBooks.`);
  }
}

async function handleInvoiceApproval(config, nlp, dispatchTarget, sendWhatsAppMessage, sendWhatsAppButtons) {
  const estimateNum = nlp.qbo_estimate_number;
  const customerNameTarget = nlp.qbo_customer_name || nlp.referenced_entity_name;
  const percentage = parseFloat(nlp.qbo_invoice_percentage) || 100;

  if (!estimateNum && !customerNameTarget) {
    return await sendWhatsAppMessage(dispatchTarget, `⚠️ Please specify the estimate number or client name (e.g., "Convert Burke to 50% invoice").`);
  }

  let estQuery = estimateNum
    ? `select * from Estimate where DocNumber = '${estimateNum}'`
    : `select * from Estimate where CustomerRef.name LIKE '%${customerNameTarget.replace(/'/g, "\\'")}%' and TxnStatus='Pending' MAXRESULTS 1`;

  const qboData = await qboApiRequest(config, estQuery);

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
  await sendWhatsAppButtons(config, dispatchTarget, invCard, buttons);
}

async function sendQboTransactionEmail(config, txnType, txnId, targetEmail = null) {
  const endpoint = targetEmail
    ? `/${txnType}/${txnId}/send?sendTo=${encodeURIComponent(targetEmail)}`
    : `/${txnType}/${txnId}/send`;
  return await qboApiRequest(config, endpoint, 'POST');
}

module.exports = {
  syncQboCredentialsFromSupabase,
  refreshQboToken,
  qboApiRequest,
  resolvePayrollApproverPhones,
  isAuthorizedPayrollApprover,
  normalizeHstNumber,
  computeSubcontractorTaxBreakdown,
  findOrCreateQboCustomer,
  findOrCreateQboVendor,
  createQboVendorBill,
  buildSubcontractorVoucherPdfBuffer,
  attachFileToQboEntity,
  stageInstallerCourtPayouts,
  stageWeeklyHoursPayout,
  executeApprovedQboPayoutBatch,
  expandLineItemsWithOracle,
  handleEstimateCreation,
  handleInvoiceCreation,
  handleInvoiceApproval,
  handleConversationalChangeOrder,
  getAgingReport,
  handleARLookup,
  handleReceiptUpload,
  getDefaultQboItemRef,
  resolveCategoryItemRef,
  resolveQboTaxCode,
  sendQboTransactionEmail
};
