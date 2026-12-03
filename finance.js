/**
 * TITAN OS V6.2.0 — FINANCE, SUBCONTRACTOR BILLS & QBO ORCHESTRATOR
 * Module: finance.js
 * Purpose: Intuit OAuth2 & Supabase Vault Sync (28s AbortController Guard for 45s QBO Limit),
 *          Vendor Provisioning, Smart Receipt Expense & Tax Mapping, Traffic-Light AR Aging,
 *          Subcontractor Flat-Rate & Weekly Hourly QBO Bill Staging/Execution,
 *          Conversational Multi-Line Estimate & Invoice Compiler, and One-Tap Dispatch.
 */

const fetch = globalThis.fetch || require('node-fetch');

let metrics;
try {
  metrics = require('./metrics');
} catch (e) {
  metrics = null;
}

const QBO_REQUEST_TIMEOUT_MS = 28000;
const PAYOUT_BATCH_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours for executive approval
const pendingPayoutBatches = new Map();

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
    // 1. Exact DisplayName lookup first
    const exactQuery = `select * from Vendor where DisplayName = '${escaped}' and Active in (true, false) MAXRESULTS 1`;
    const exactRes = await qboApiRequest(config, exactQuery);
    let existing = exactRes?.QueryResponse?.Vendor?.[0] || null;

    // 2. Fuzzy LIKE fallback if exact match not found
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

    // 3. Auto-provision Vendor in QBO if missing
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
// 3. MULTIMODAL RECEIPT PROCESSING (PAYEE ID + SMART CATEGORY + TAX)
// ====================================================================

async function handleReceiptUpload(config, batch, dispatchTarget, sendWhatsAppMessage, callerIdentity = null, airtableWriteWithAutoDrop = null) {
  if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) return;

  await sendWhatsAppMessage(dispatchTarget, "⏳ Analyzing receipt data...");
  const submitterName = callerIdentity?.name || 'Field Tech';
  const workerRecord = callerIdentity?.workerRecord;

  const prompt = `You are the Titan OS Financial Copilot. Extract ONLY the merchant/vendor name, total amount (including tax), tax amount (0 if none or USD/exempt), currency ("CAD" or "USD"), general category (choose best fit: "Hardware & Supplies", "Fuel", "Meals & Restaurant", "Disposal & Recycling", "Auto Service", "Travel & Lodging", "Software & Office"), and transaction date (YYYY-MM-DD) from this receipt. Return strictly JSON.`;

  const parts = [{ text: prompt }];
  batch.items.forEach(item => {
    parts.push({
      inline_data: { mime_type: item.mimeType, data: item.buffer.toString('base64') }
    });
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
    const res = await fetch(`${config.gemini.endpoint}?key=${config.gemini.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error(`Gemini Vision API rejected payload: ${res.status}`);
    const data = await res.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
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

        if (!purchaseRes || purchaseRes.__authError) {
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
// 3B. SUBCONTRACTOR COURT PAYOUTS & WEEKLY HOURS -> QBO VENDOR BILLS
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
  description,
  memo = '',
  txnDate = null,
  docNumber = null
}) {
  try {
    const cleanAmount = Number(parseFloat(amount || 0).toFixed(2));
    if (!vendorName || cleanAmount <= 0) {
      return { ok: false, error: 'Invalid vendor name or zero bill amount' };
    }

    const vendorRef = await findOrCreateQboVendor(config, vendorName, workerPhone);
    if (!vendorRef || !vendorRef.value) {
      return { ok: false, error: `Could not resolve or create QBO Supplier "${vendorName}"` };
    }

    const expenseAccount = await resolveQboExpenseAccount(config, 'Subcontractor Installation Labour', description);
    const exemptTaxRef = await resolveQboTaxCode(config, false);
    const effectiveDate = txnDate || new Date().toISOString().slice(0, 10);

    const billPayload = {
      VendorRef: {
        value: String(vendorRef.value),
        name: vendorRef.name
      },
      TxnDate: effectiveDate,
      PrivateNote: memo || description,
      Line: [{
        Id: "1",
        Amount: cleanAmount,
        DetailType: "AccountBasedExpenseLineDetail",
        Description: description,
        AccountBasedExpenseLineDetail: {
          AccountRef: expenseAccount,
          TaxCodeRef: { value: String(exemptTaxRef.value) }
        }
      }]
    };

    if (docNumber) {
      billPayload.DocNumber = String(docNumber).slice(0, 21);
    }

    let res = await qboApiRequest(config, '/bill', 'POST', billPayload);

    // Retry without TaxCodeRef if tenant has non-taxable AP preference disabled on Bills
    if (!res || !res.Bill) {
      const fallbackPayload = {
        VendorRef: {
          value: String(vendorRef.value),
          name: vendorRef.name
        },
        TxnDate: effectiveDate,
        PrivateNote: memo || description,
        Line: [{
          Id: "1",
          Amount: cleanAmount,
          DetailType: "AccountBasedExpenseLineDetail",
          Description: description,
          AccountBasedExpenseLineDetail: {
            AccountRef: expenseAccount
          }
        }]
      };
      if (docNumber) fallbackPayload.DocNumber = String(docNumber).slice(0, 21);
      res = await qboApiRequest(config, '/bill', 'POST', fallbackPayload);
    }

    if (res && res.Bill) {
      return {
        ok: true,
        billId: res.Bill.Id,
        docNumber: res.Bill.DocNumber || res.Bill.Id,
        vendorName: vendorRef.name,
        amount: cleanAmount,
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
 * Stages flat-rate court installation (or turf replacement) payouts for Executive WhatsApp approval.
 * Triggered automatically when the Lead/Senior installer closes a court sweep.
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
    if (!site || !executivePhone) return null;

    const siteName = String(site.fields?.['Site Name'] || 'Completed Court').trim();
    const assignedWorkerIds = Array.isArray(site.fields?.['Assigned Workers']) ? site.fields['Assigned Workers'] : [];
    const assignedCrewName = String(site.fields?.['Assigned Crew'] || '').trim().toLowerCase();

    const candidateMap = new Map();
    if (leadWorker?.id) candidateMap.set(leadWorker.id, leadWorker);

    for (const w of allWorkers) {
      if (!w || !w.id || !w.fields) continue;
      if (!w.fields['Active']) continue;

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
          payTier,
          pinDays: distinctPinDays,
          isLeadCloser,
          amount: rate,
          description: `${siteName} — ${scopeLabel} (${fullName})`,
          docNumber: `${siteName.replace(/[^A-Za-z0-9]/g, '').slice(0, 10)}-${fullName.slice(0, 4).toUpperCase()}-${new Date().toISOString().slice(5, 10).replace('-', '')}`
        });
      } else {
        reviewWarnings.push(`• *${fullName}* (${payTier}: $${rate.toFixed(0)}) — ⚠️ Held: ${distinctPinDays}/3 location pin days logged`);
      }
    }

    if (approvedItems.length === 0 && reviewWarnings.length === 0) {
      return null;
    }

    const batchId = `COURT_${Date.now().toString(36).toUpperCase()}`;
    const totalPayout = approvedItems.reduce((sum, i) => sum + i.amount, 0);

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
          return `• *${i.workerName}* → _${i.vendorName}_: *$${i.amount.toFixed(2)}* (${badge})`;
        }).join('\n')
      : '• _No auto-verified crew items yet._';

    const warningBlock = reviewWarnings.length > 0
      ? `\n──────────────────────────────\n⚠️ *Needs Pin Review (<3 Days):*\n${reviewWarnings.join('\n')}`
      : '';

    const card = `💸 *TITAN OS | SUBCONTRACTOR BILL APPROVAL*\n` +
                 `──────────────────────────────\n` +
                 `🏟️ *Site:* ${siteName}\n` +
                 `🛠️ *Scope:* ${isTurfReplacement ? 'Turf Replacement' : 'Turnkey Court Installation'}\n` +
                 `──────────────────────────────\n` +
                 `${itemLines}${warningBlock}\n` +
                 `──────────────────────────────\n` +
                 `💰 *Total Ready for QBO:* $${totalPayout.toFixed(2)} CAD\n` +
                 `Tap below to post Vendor Bill(s) directly to QuickBooks Online.`;

    if (approvedItems.length > 0 && typeof sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_POST_BILLS_${batchId}`, title: "Post Bills to QBO" },
        { id: `QBO_SKIP_BILLS_${batchId}`, title: "Hold / Skip" }
      ];
      await sendWhatsAppButtons(config, executivePhone, card, buttons);
    } else if (typeof sendWhatsAppMessage === 'function') {
      await sendWhatsAppMessage(executivePhone, card);
    }

    return { batchId, approvedCount: approvedItems.length, totalPayout };
  } catch (err) {
    console.error('[stageInstallerCourtPayouts Error]:', err.message);
    return null;
  }
}

/**
 * Stages a weekly hourly worker submission ("52 this week", "total hours 56", "67 hrs this week")
 * and dispatches a one-tap QBO Bill approval card to Executive WhatsApp.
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
    const hourlyRate = parseNumericCurrency(f['Hourly Rate']);

    // 1. Confirm receipt to worker in a clean, natural Zero-UI reply
    if (workerDispatchTarget && typeof sendWhatsAppMessage === 'function') {
      await sendWhatsAppMessage(
        workerDispatchTarget,
        `✅ *Hours Logged*\nGot it, ${workerName} — *${hours} hrs* recorded for this week and sent to HQ.`
      );
    }

    if (!executivePhone) return null;

    if (hourlyRate <= 0) {
      if (typeof sendWhatsAppMessage === 'function') {
        await sendWhatsAppMessage(
          executivePhone,
          `⏱️ *WEEKLY HOURS RECEIVED*\n👤 *Worker:* ${workerName}\n🕒 *Reported:* ${hours} hrs\n💬 *Message:* "${rawMessage}"\n⚠️ No \`Hourly Rate\` set in Airtable Workers.`
        );
      }
      return null;
    }

    const totalAmount = Number((hours * hourlyRate).toFixed(2));
    const weekEnding = new Date().toISOString().slice(0, 10);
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
      hours,
      hourlyRate,
      amount: totalAmount,
      description: `Weekly Hours (${weekEnding}): ${hours} hrs @ $${hourlyRate.toFixed(2)}/hr — ${workerName}`,
      docNumber: `WK-${weekEnding.slice(5).replace('-', '')}-${workerName.slice(0, 5).toUpperCase()}`
    };

    pendingPayoutBatches.set(batchId, {
      batchId,
      type: 'WEEKLY_HOURS',
      siteName: `Week Ending ${weekEnding}`,
      items: [billItem],
      createdAt: Date.now()
    });

    const execCard = `⏱️ *TITAN OS | WEEKLY HOURS → QBO BILL*\n` +
                     `──────────────────────────────\n` +
                     `👤 *Worker:* ${workerName} (_${vendorName}_)\n` +
                     `🕒 *Reported Hours:* ${hours} hrs\n` +
                     `💵 *Hourly Rate:* $${hourlyRate.toFixed(2)}/hr${deltaBlock}\n` +
                     `💬 *Raw Note:* "${String(rawMessage).slice(0, 90)}"\n` +
                     `──────────────────────────────\n` +
                     `💰 *Total Bill:* $${totalAmount.toFixed(2)} CAD\n` +
                     `Tap below to post this Supplier Bill to QuickBooks Online.`;

    if (typeof sendWhatsAppButtons === 'function') {
      const buttons = [
        { id: `QBO_POST_BILLS_${batchId}`, title: "Post Bill to QBO" },
        { id: `QBO_SKIP_BILLS_${batchId}`, title: "Hold / Skip" }
      ];
      await sendWhatsAppButtons(config, executivePhone, execCard, buttons);
    } else if (typeof sendWhatsAppMessage === 'function') {
      await sendWhatsAppMessage(executivePhone, execCard);
    }

    return { batchId, totalAmount, hours, hourlyRate };
  } catch (err) {
    console.error('[stageWeeklyHoursPayout Error]:', err.message);
    return null;
  }
}

/**
 * Executes a staged QBO Vendor Bill batch when Bob taps "Post Bill(s) to QBO" in WhatsApp.
 */
async function executeApprovedQboPayoutBatch(config, batchId, dispatchTarget, sendWhatsAppMessage) {
  try {
    pruneExpiredPayoutBatches();
    const cleanId = String(batchId || '').replace(/^QBO_POST_BILLS_/, '').trim();
    const skipId = String(batchId || '').replace(/^QBO_SKIP_BILLS_/, '').trim();

    if (String(batchId || '').startsWith('QBO_SKIP_BILLS_')) {
      pendingPayoutBatches.delete(skipId);
      await sendWhatsAppMessage(dispatchTarget, `⏸️ Payout batch *#${skipId}* held — no Bills posted to QuickBooks.`);
      return { skipped: true };
    }

    const batch = pendingPayoutBatches.get(cleanId);
    if (!batch) {
      await sendWhatsAppMessage(dispatchTarget, `⚠️ Payout batch *#${cleanId}* already processed or expired.`);
      return null;
    }

    // Remove immediately to prevent double-tap duplicate bills
    pendingPayoutBatches.delete(cleanId);

    await sendWhatsAppMessage(dispatchTarget, `⏳ Posting ${batch.items.length} Supplier Bill(s) to QuickBooks Online...`);

    const successes = [];
    const failures = [];

    for (const item of batch.items) {
      const res = await createQboVendorBill(config, {
        vendorName: item.vendorName,
        workerPhone: item.workerPhone,
        amount: item.amount,
        description: item.description,
        memo: `Titan OS Approved Payout (${batch.siteName}) — ${item.workerName}`,
        docNumber: item.docNumber
      });

      if (res.ok) {
        successes.push(`• *${res.vendorName}*: $${res.amount.toFixed(2)} (Bill #${res.docNumber} → _${res.accountName}_)`);
      } else {
        failures.push(`• *${item.vendorName}* ($${item.amount.toFixed(2)}): ${res.error}`);
      }
    }

    const totalPosted = batch.items
      .filter((_, idx) => idx < successes.length || failures.length === 0)
      .reduce((s, i) => s + i.amount, 0);

    let summary = `✅ *TITAN OS | QBO SUPPLIER BILLS POSTED*\n` +
                  `──────────────────────────────\n` +
                  `📋 *Context:* ${batch.siteName}\n` +
                  (successes.length > 0 ? `${successes.join('\n')}\n` : '');

    if (failures.length > 0) {
      summary += `──────────────────────────────\n⚠️ *Failed Items:*\n${failures.join('\n')}\n`;
    } else {
      summary += `──────────────────────────────\n💰 *Total Posted to QBO AP:* $${totalPosted.toFixed(2)} CAD\nReady to match against your e-transfer(s).`;
    }

    await sendWhatsAppMessage(dispatchTarget, summary);
    return { successes, failures };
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
    const aiRes = await fetch(`${config.gemini.endpoint}?key=${config.gemini.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
      })
    });

    if (!aiRes.ok) throw new Error(`Gemini Estimation rejected: ${aiRes.status}`);
    const data = await aiRes.json();
    const rawJSON = data.candidates?.[0]?.content?.parts?.[0]?.text;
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
    const totalFormatted = changeOrder.total_amount.toFixed(2);
    const finalTotal = qboRes?.Estimate?.TotalAmt || totalFormatted;

    const breakdownText = changeOrder.line_items.map(i => `• ${i.description.replace(/\n/g, ' ').slice(0, 32)}.. (x${i.quantity}): $${i.amount.toFixed(2)}`).join('\n');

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
  if (phone) payload.PrimaryPhone = { FreeFormNumber: phone.replace(/[^\d+]/g, '') };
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

  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
  };

  try {
    const res = await fetch(`${config.gemini.endpoint}?key=${config.gemini.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error(`Gemini RAG failed: ${res.status}`);
    const data = await res.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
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
      `• *${li.category}:* $${li.amount.toFixed(2)} ${li.taxable ? '(+HST)' : '(Exempt)'}\n${li.description}`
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
  findOrCreateQboCustomer,
  findOrCreateQboVendor,
  createQboVendorBill,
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
