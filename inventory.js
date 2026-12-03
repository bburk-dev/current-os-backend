/**
 * TITAN OS V6.2.0 — HEADLESS INVENTORY, FLEET EQUIPMENT, PIECE-RATE LOGGING & AUTONOMOUS BOM ENGINE
 * Module: inventory.js
 * Purpose: Isolated RAM Cache-Aside for Inventory (172+ Master / 51 Weekly Count
 *          SKUs) & Serialized Fleet Equipment, Adaptive 10-Min Pro->Flash 503
 *          Circuit Breaker, Kit-Pack ('QTY X') vs. Loose Piece Spoken Math,
 *          Multilingual Scribe Support (English, Swahili, Spanish, Punjabi,
 *          Hindi), Zero-UI Weekly Count & Shortage Radar, Schema-Exact Airtable
 *          Writes (strictly protects read-only 'Available' formula column),
 *          Non-Blocking QBO QtyOnHand Sync via finance.js, Individual Welder
 *          Piece-Rate Credit Logging to Daily Assignments, Linked-Record
 *          Equipment Relocation (Workers + Sites/Factory), Manufacturer-Aware
 *          Idempotent Gate 2 / 5 / 7 BOM Depletion, and Proactive Reorder Alerts.
 */

let financeModule;
try {
  financeModule = require('./finance');
} catch (e) {
  financeModule = null;
}

const INVENTORY_CACHE_TTL_MS = 5 * 60 * 1000;
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000; // 10-min fast bypass during Google 503 spikes
let proCircuitOpenUntil = 0;

const bomDeductionLedger = new Set(); // Key: `${siteId}_GATE_${gateNum}`

const ramState = {
  inventory: [],
  inventoryLastFetched: 0,
  equipment: [],
  equipmentLastFetched: 0,
  sites: [],
  sitesLastFetched: 0,
  workers: [],
  workersLastFetched: 0
};

// ====================================================================
// 0. DEFENSIVE NETWORK & ADAPTIVE PRO->FLASH FAST-JSON HELPERS
// ====================================================================

function isProCircuitOpen() {
  return Date.now() < proCircuitOpenUntil;
}

function tripProCircuit(reason) {
  proCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
  console.warn(`[Logistics Circuit Breaker] ⚡ Tripped gemini-2.5-pro cooldown for 10m (${reason}). Routing directly to gemini-2.5-flash.`);
}

async function fetchWithRetry(url, options = {}, retries = 2, timeoutMs = 25000) {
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
      const backoff = 1000 * Math.pow(2, attempt);
      console.warn(`[Logistics Retry] Attempt ${attempt + 1} failed on ${safeUrl} (${err.message}). Retrying in ${backoff}ms...`);
      await new Promise(r => setTimeout(r, backoff));
    }
  }
}

async function callGeminiLogisticsJson(config, promptText) {
  const proUrl = `${config.gemini.endpoint}?key=${config.gemini.apiKey}`;
  const flashUrl = `${String(config.gemini.endpoint || '').replace('gemini-2.5-pro', 'gemini-2.5-flash')}?key=${config.gemini.apiKey}`;
  const payload = {
    contents: [{ role: 'user', parts: [{ text: promptText }] }],
    generationConfig: {
      temperature: 0.0,
      responseMimeType: 'application/json'
    }
  };

  const candidates = [];
  if (!isProCircuitOpen()) {
    candidates.push({ label: 'gemini-2.5-pro', url: proUrl, timeoutMs: 22000, retries: 0 });
  }
  candidates.push({ label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 25000, retries: 1 });

  let lastErr = 'Network timeout';
  for (const candidate of candidates) {
    try {
      const res = await fetchWithRetry(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, candidate.retries, candidate.timeoutMs);

      if (!res || !res.ok) {
        const status = res ? res.status : 'TIMEOUT';
        const errBody = res ? await res.text().catch(() => '') : 'Network timeout';
        lastErr = `${candidate.label} HTTP ${status}: ${errBody.slice(0, 140)}`;
        if (candidate.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
          tripProCircuit(`HTTP ${status}`);
        } else {
          console.warn(`[Logistics Gemini] ${lastErr}`);
        }
        continue;
      }

      if (candidate.label === 'gemini-2.5-pro' && proCircuitOpenUntil !== 0) {
        proCircuitOpenUntil = 0;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawText) {
        lastErr = `${candidate.label} returned empty JSON`;
        continue;
      }

      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (err) {
      lastErr = `${candidate.label}: ${err.message}`;
      if (candidate.label === 'gemini-2.5-pro') {
        tripProCircuit(err.message || 'Timeout');
      } else {
        console.warn(`[Logistics Gemini] Exception on ${lastErr}`);
      }
    }
  }

  throw new Error(`Gemini Logistics failed: ${lastErr}`);
}

// ====================================================================
// 1. ISOLATED AIRTABLE TABLE FETCHERS & SCHEMA-SAFE HELPERS
// ====================================================================

async function fetchAirtableTableAll(config, tableName) {
  if (!config?.airtable?.apiKey || !config?.airtable?.baseId) return [];
  const baseEndpoint = config.airtable.endpoint || 'https://api.airtable.com/v0';
  const records = [];
  let offset = null;

  do {
    let url = `${baseEndpoint}/${config.airtable.baseId}/${encodeURIComponent(tableName)}?pageSize=100`;
    if (offset) url += `&offset=${encodeURIComponent(offset)}`;

    const res = await fetchWithRetry(url, {
      headers: { 'Authorization': `Bearer ${config.airtable.apiKey}` }
    }, 2, 15000);

    if (!res || !res.ok) {
      const txt = res ? await res.text().catch(() => '') : 'Network error';
      throw new Error(`Airtable ${tableName} fetch failed (${res ? res.status : 'NET'}): ${txt.slice(0, 120)}`);
    }

    const data = await res.json();
    if (Array.isArray(data.records)) records.push(...data.records);
    offset = data.offset || null;
  } while (offset);

  return records;
}

async function patchAirtableRecordSafe(config, tableName, recordId, fieldsPayload, airtableWriteWithAutoDrop = null) {
  // Hard schema guard: NEVER allow 'Available' (computed formula) to be sent in an Inventory PATCH
  const safeFields = { ...fieldsPayload };
  if (tableName === 'Inventory') {
    delete safeFields['Available'];
  }

  const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
  if (typeof writer === 'function') {
    const result = await writer(tableName, safeFields, recordId);
    return Boolean(result && result.success !== false);
  }

  const baseEndpoint = config?.airtable?.endpoint || 'https://api.airtable.com/v0';
  const url = `${baseEndpoint}/${config.airtable.baseId}/${encodeURIComponent(tableName)}/${recordId}`;
  const res = await fetchWithRetry(url, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${config.airtable.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields: safeFields, typecast: true })
  }, 2, 15000);

  if (!res || !res.ok) {
    const errTxt = res ? await res.text().catch(() => '') : 'Network error';
    console.error(`[Logistics Write Error] ${tableName}/${recordId}: ${errTxt}`);
    return false;
  }
  return true;
}

async function refreshInventoryCache(config, force = false) {
  const now = Date.now();
  if (!force && ramState.inventory.length > 0 && (now - ramState.inventoryLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.inventory;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Inventory');
    if (Array.isArray(fresh) && fresh.length > 0) {
      ramState.inventory = fresh;
      ramState.inventoryLastFetched = Date.now();
      console.log(`[Logistics Engine] Successfully cached ${fresh.length} items from Inventory into RAM`);
    }
  } catch (err) {
    console.warn('[Logistics Engine] Inventory cache refresh warning:', err.message);
  }
  return ramState.inventory;
}

async function refreshEquipmentCache(config, force = false) {
  const now = Date.now();
  if (!force && ramState.equipment.length > 0 && (now - ramState.equipmentLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.equipment;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Equipment');
    if (Array.isArray(fresh)) {
      ramState.equipment = fresh;
      ramState.equipmentLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Equipment cache refresh warning:', err.message);
  }
  return ramState.equipment;
}

async function getSitesLookup(config, force = false) {
  if (!force && typeof config?.getCachedSites === 'function') {
    try {
      const shared = await config.getCachedSites(false);
      if (Array.isArray(shared) && shared.length > 0) return shared;
    } catch (e) {}
  }
  const now = Date.now();
  if (!force && ramState.sites.length > 0 && (now - ramState.sitesLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.sites;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Sites');
    if (Array.isArray(fresh) && fresh.length > 0) {
      ramState.sites = fresh;
      ramState.sitesLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Sites lookup warning:', err.message);
  }
  return ramState.sites;
}

async function getWorkersLookup(config, force = false) {
  if (!force && typeof config?.getCachedWorkers === 'function') {
    try {
      const shared = await config.getCachedWorkers(false);
      if (Array.isArray(shared) && shared.length > 0) return shared;
    } catch (e) {}
  }
  const now = Date.now();
  if (!force && ramState.workers.length > 0 && (now - ramState.workersLastFetched < INVENTORY_CACHE_TTL_MS)) {
    return ramState.workers;
  }
  try {
    const fresh = await fetchAirtableTableAll(config, 'Workers');
    if (Array.isArray(fresh) && fresh.length > 0) {
      ramState.workers = fresh;
      ramState.workersLastFetched = Date.now();
    }
  } catch (err) {
    console.warn('[Logistics Engine] Workers lookup warning:', err.message);
  }
  return ramState.workers;
}

function getSkuName(record) {
  const f = record?.fields || {};
  return String(f['Item Name'] || f['SKU'] || f['Name'] || record?.id || 'Unnamed SKU').trim();
}

function getQtyOnHandFieldKey(record) {
  const keys = Object.keys(record?.fields || {});
  return keys.find(k => k.toLowerCase() === 'quantity on hand') ||
         keys.find(k => k.toLowerCase() === 'quantity') ||
         'Quantity on hand';
}

function isSkuUncounted(record) {
  const f = record?.fields || {};
  const raw = f['Quantity on hand'] ?? f['Quantity On Hand'] ?? f['Quantity'];
  return raw === undefined || raw === null || raw === '';
}

function getQtyOnHandValue(record) {
  const f = record?.fields || {};
  const raw = f['Quantity on hand'] ?? f['Quantity On Hand'] ?? f['Quantity'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

function getAvailableValue(record) {
  const f = record?.fields || {};
  const raw = f['Available'];
  if (raw !== undefined && raw !== null && raw !== '') {
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  const committed = Number(f['Committed'] || 0);
  return Math.max(0, getQtyOnHandValue(record) - (Number.isFinite(committed) ? committed : 0));
}

function extractPackQtyFromName(skuName) {
  // Matches "QTY 16", "QTY 800", or typo "QYT 250" in Airtable SKU names
  const m = String(skuName || '').match(/\b(?:QTY|QYT)\s*(\d+)\b/i);
  if (!m) return null;
  const packSize = parseInt(m[1], 10);
  return Number.isFinite(packSize) && packSize > 1 ? packSize : null;
}

function getFabricationPieceRate(record) {
  const raw = record?.fields?.['Fabrication Piece Rate'];
  if (raw === undefined || raw === null || raw === '') return 0;
  const cleaned = typeof raw === 'number'
    ? raw
    : parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(cleaned) && cleaned > 0 ? Number(cleaned.toFixed(2)) : 0;
}

function fireQboInventorySyncAsync(config, targetRec, nextQty, airtableWriteWithAutoDrop = null) {
  if (!financeModule || typeof financeModule.syncInventoryQtyToQbo !== 'function' || !targetRec) return;
  const skuName = getSkuName(targetRec);
  const qboItemId = targetRec.fields?.['QBO Item ID'] || null;
  financeModule.syncInventoryQtyToQbo(config, {
    skuName,
    qboItemId,
    newQty: nextQty,
    recordId: targetRec.id,
    airtableWriteWithAutoDrop: airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop
  }).catch(err => console.warn(`[QBO Inventory Sync Async Warning] ${skuName}:`, err.message));
}

async function logFabricationPieceCreditsToLedger(config, operativeName, workerRecord, pieceRateCredits, airtableWriteWithAutoDrop) {
  if (!Array.isArray(pieceRateCredits) || pieceRateCredits.length === 0) return 0;
  const totalCredit = Number(pieceRateCredits.reduce((sum, c) => sum + c.credit, 0).toFixed(2));
  const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
  if (typeof writer !== 'function' || totalCredit <= 0) return totalCredit;

  try {
    const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
    const breakdownStr = pieceRateCredits
      .map(c => `${c.qty}x ${c.skuName} @ $${c.rate.toFixed(2)} = $${c.credit.toFixed(2)}`)
      .join(' | ');

    const payload = {
      'Date': todayIso,
      'Assignment Type': 'Service',
      'Task Category': 'Shop QA / Fabrication',
      'Status': 'Complete',
      'Priority': 'Medium',
      'Notes': `[FABRICATION PIECE LOG] ${operativeName}: ${breakdownStr} | Total Piece Credit: $${totalCredit.toFixed(2)} CAD`
    };
    if (workerRecord?.id) {
      payload['Worker'] = [workerRecord.id];
    }

    await writer('Daily Assignments', payload);
  } catch (err) {
    console.warn('[Piece-Rate Daily Assignments Log Warning]:', err.message);
  }

  return totalCredit;
}

function classifyInventoryBucket(rec) {
  const cat = String(rec.fields?.['Category'] || '').toLowerCase();
  const nameLower = getSkuName(rec).toLowerCase();

  // Check item name lighting keywords BEFORE generic 'steel inventory' category (fixes Row #50 "lights" under Steel Inventory)
  if (
    cat.includes('light') ||
    /\b(led\s+lights?|^lights$)\b/i.test(nameLower)
  ) {
    return '💡 Lighting';
  }
  if (cat.includes('glass') || (nameLower.includes('12mm glass') && !nameLower.includes('bolt') && !nameLower.includes('washer') && !nameLower.includes('gasket'))) {
    return '🪟 Glass';
  }
  if (cat.includes('turf') || nameLower.includes('turf') || nameLower.includes('mondo')) {
    return '🌱 Turf';
  }
  if (cat.includes('steel') || nameLower.includes('steel') || nameLower.includes('mesh') || nameLower.includes('light post') || nameLower.startsWith('inv - stl')) {
    return '🏗️ Steel & Mesh';
  }
  if (cat.includes('fastener') || cat.includes('padding') || nameLower.startsWith('fast') || nameLower.includes('cushion') || nameLower.includes('bolt')) {
    return '🔩 Fasteners & Padding';
  }
  return '🧪 Consumables & Other';
}
// ====================================================================
// 2. INVENTORY SNAPSHOT, WEEKLY COUNT RADAR & VOICE/TEXT MUTATIONS
// ====================================================================

async function handleSpokenInventorySnapshot(config, queryText, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => sendFn(config, dispatchTarget, msg);

  try {
    const items = await refreshInventoryCache(config, false);
    if (!items || items.length === 0) {
      return await reply(`⚠️ Inventory ledger returned 0 SKUs. Run \`/refresh\` or verify Airtable connectivity.`);
    }

    const rawQ = String(queryText || '').trim();
    const qLower = rawQ.toLowerCase();

    // "Be Water" Weekly Count / Low-Stock / Out-of-Stock Radar
    const isCountOrShortageRadar = /\b(uncounted|need(?:s)?\s+(?:to\s+be\s+)?count(?:ed)?|weekly\s+count|physical\s+count|missing\s+count|low\s+stock|out\s+of\s+stock|shortage|reorder|empty|zero)\b/i.test(qLower);

    if (isCountOrShortageRadar) {
      const uncounted = items.filter(r => isSkuUncounted(r));
      const zeroStock = items.filter(r => !isSkuUncounted(r) && getQtyOnHandValue(r) <= 0);
      const lowStock = items.filter(r => !isSkuUncounted(r) && getQtyOnHandValue(r) > 0 && getQtyOnHandValue(r) <= 2);

      const blocks = [`📋 *TITAN OS | WEEKLY COUNT & SHORTAGE RADAR*\n──────────────────────────────`];

      if (uncounted.length > 0) {
        blocks.push(
          `📝 *UNCOUNTED ITEMS — NEED YARD COUNT (${uncounted.length}):*\n` +
          uncounted.map(r => `• *${getSkuName(r)}* _(${r.fields?.['Category'] || 'Uncategorized'})_`).join('\n')
        );
      } else {
        blocks.push(`🟢 *Uncounted SKUs:* None (100% counted)`);
      }

      if (zeroStock.length > 0) {
        blocks.push(
          `🔴 *OUT OF STOCK — 0 ON HAND (${zeroStock.length}):*\n` +
          zeroStock.slice(0, 20).map(r => `• *${getSkuName(r)}*`).join('\n') +
          (zeroStock.length > 20 ? `\n  _...and ${zeroStock.length - 20} more at 0_` : '')
        );
      }

      if (lowStock.length > 0) {
        blocks.push(
          `⚠️ *LOW STOCK — ≤ 2 ON HAND (${lowStock.length}):*\n` +
          lowStock.slice(0, 15).map(r => `• *${getSkuName(r)}:* ${getQtyOnHandValue(r)} left`).join('\n')
        );
      }

      blocks.push(`──────────────────────────────\n_Voice your walk-through naturally: "Bottom steel is 6, top steel galvanized is 8, base plates are 24."_`);
      return await reply(blocks.join('\n\n').slice(0, 4000));
    }

    const qClean = qLower
      .replace(/^(can i have|show me|what is|what are|give me|check|my|the|our|current|inventory|list|stock|levels?|snapshot)\b/gi, '')
      .replace(/[?!.,]/g, ' ')
      .trim();

    const searchTokens = qClean
      .split(/\s+/)
      .filter(w => w.length >= 3 && !['inventory', 'list', 'stock', 'have', 'many', 'much', 'for', 'and', 'the', 'what', 'check', 'how'].includes(w));

    // Focused SKU search if user asked about a specific material (e.g., "glass", "turf", "M8", "glue", "silicone")
    if (searchTokens.length > 0) {
      const matched = items.filter(rec => {
        const hay = `${getSkuName(rec)} ${rec.fields?.['Category'] || ''}`.toLowerCase();
        return searchTokens.some(tok => hay.includes(tok));
      });

      if (matched.length > 0 && matched.length <= 35) {
        const lines = matched.map(rec => {
          const name = getSkuName(rec);
          if (isSkuUncounted(rec)) {
            return `• *${name}:* ⚠️ _Uncounted_ (0 Avail)`;
          }
          const onHand = getQtyOnHandValue(rec);
          const avail = getAvailableValue(rec);
          const badge = onHand <= 0 ? ' 🔴' : (onHand <= 2 ? ' ⚠️' : '');
          return `• *${name}:* ${avail} Avail / ${onHand} On Hand${badge}`;
        });

        const card =
          `📦 *TITAN OS | INVENTORY FILTER (${matched.length} SKUs)*\n` +
          `──────────────────────────────\n` +
          lines.join('\n');

        return await reply(card.slice(0, 3900));
      }
    }

    // Grouped Master Snapshot across all SKUs
    const buckets = {
      '🪟 Glass': [],
      '🏗️ Steel & Mesh': [],
      '🌱 Turf': [],
      '💡 Lighting': [],
      '🔩 Fasteners & Padding': [],
      '🧪 Consumables & Other': []
    };

    let uncountedCount = 0;
    let zeroCount = 0;

    for (const rec of items) {
      if (isSkuUncounted(rec)) uncountedCount++;
      else if (getQtyOnHandValue(rec) <= 0) zeroCount++;

      const bucketKey = classifyInventoryBucket(rec);
      buckets[bucketKey].push(rec);
    }

    const sections = [`📦 *TITAN OS | YARD INVENTORY (${items.length} SKUs)*\n──────────────────────────────`];

    for (const [label, list] of Object.entries(buckets)) {
      if (list.length === 0) continue;
      // Prioritize stocked items first, then zero-stock, then uncounted so active stock is immediately scannable
      const sorted = [...list].sort((a, b) => {
        const aUnc = isSkuUncounted(a) ? -1 : getQtyOnHandValue(a);
        const bUnc = isSkuUncounted(b) ? -1 : getQtyOnHandValue(b);
        return bUnc - aUnc;
      });

      const preview = sorted.slice(0, 8).map(rec => {
        const name = getSkuName(rec);
        if (isSkuUncounted(rec)) {
          return `• *${name}:* _Uncounted_`;
        }
        const onHand = getQtyOnHandValue(rec);
        const avail = getAvailableValue(rec);
        const flag = onHand === 0 ? ' 🔴' : '';
        return `• *${name}:* ${avail} Avail / ${onHand} On Hand${flag}`;
      });
      const moreLine = sorted.length > 8 ? `  _...and ${sorted.length - 8} more in category_` : '';
      sections.push(`*${label} (${list.length} SKUs):*\n${preview.join('\n')}${moreLine ? `\n${moreLine}` : ''}`);
    }

    const radarHint = (uncountedCount > 0 || zeroCount > 0)
      ? `\n📊 *Count Radar:* ${uncountedCount} uncounted | ${zeroCount} at 0 stock _(ask "Weekly count" to list them)_`
      : '';

    sections.push(`──────────────────────────────${radarHint}\n_Voice updates naturally: "We have 18 panes of 12mm Super Panoramic glass" or "Used 2 kits of Mapei glue"._`);
    return await reply(sections.join('\n\n').slice(0, 4000));
  } catch (err) {
    console.error('[Inventory Snapshot Error]:', err.message);
    return await reply(`⚠️ Could not load inventory snapshot: ${err.message}`);
  }
}

async function handleSpokenInventoryUpdate(config, rawTranscript, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => sendFn(config, dispatchTarget, msg);
  const operativeName = callerIdentity?.name || 'Operative';

  try {
    const cleanInput = String(rawTranscript || '').trim();
    if (!cleanInput) {
      return await reply(`🎙️ I didn't catch any item counts in that message. Tell me the item and quantity (e.g., *"We have 20 12mm Super Panoramic glass panes"* or *"Bottom steel is 6, top steel galvanized is 8"*).`);
    }

    const items = await refreshInventoryCache(config, true);
    if (!items || items.length === 0) {
      return await reply(`⚠️ Cannot update inventory: Airtable returned 0 SKUs.`);
    }

    await reply(`⏳ Reconciling inventory ledger (${items.length} SKUs)...`);

    // Compact catalog including pack_qty metadata so Gemini handles kit-pack vs. loose piece counts cleanly
    const compactCatalog = items.map(rec => {
      const name = getSkuName(rec);
      const packQty = extractPackQtyFromName(name);
      const entry = {
        id: rec.id,
        name,
        cat: rec.fields?.['Category'] || '',
        qty: isSkuUncounted(rec) ? null : getQtyOnHandValue(rec)
      };
      if (packQty) entry.kit_contains_pieces = packQty;
      return entry;
    });

    const prompt = `You are the Titan OS Warehouse Ledger Scribe for Bounce Padel (supports English, Swahili, Spanish, Punjabi, and Hindi).
Operative: ${operativeName}
Spoken/Text Update: "${cleanInput}"

Match every item mentioned by the operative to the closest SKU in the Master Inventory Catalog below.
Catalog JSON:
${JSON.stringify(compactCatalog)}

Rules:
1. Determine the exact operation for each matched SKU:
  - "set": The operative is stating a physical count on hand (e.g., "We have 15 panes of glass", "Counted 40 LED lights", "top steel galvanized is at 12", "side mesh is 8", "Zero base plates left").
  - "add": The operative received, fabricated, welded, built, or added stock (e.g., "Added 10 base plates", "Received 6 rolls of blue turf", "Built 4 corners", "Welded 6 upper mesh").
  - "subtract": The operative used, consumed, shipped, or pulled stock (e.g., "Used 2 kits of Mapei PU glue", "Pulled 2 rolls of green Mondo turf", "Sent 1 Super Panoramic steel kit").
2. KIT-PACK ("QTY X") CONVERSION RULE:
  - Several SKUs have "kit_contains_pieces" (e.g., "CONS - Silicone Clear - QTY 16 - Tubes" has kit_contains_pieces=16, meaning 1 unit on the ledger = 1 court kit of 16 tubes; "CONS - Mapei 2k PU Glue - QTY 2 - 2 Gallon" = 1 kit of 2 tubs).
  - If the operative explicitly specifies individual pieces/tubes/bolts/washers/nuts that are a multiple of kit_contains_pieces (e.g., "32 tubes of clear silicone" on a QTY 16 SKU, or "4 tubs of Mapei glue" on a QTY 2 SKU), divide by kit_contains_pieces to output the kit count (e.g., 2) and explain briefly in "conversion_note" (e.g., "32 tubes = 2 kits of 16").
  - If the operative says "kits", "packs", "sets", "boxes", or just a raw number during a physical count (e.g., "Mapei glue is 16", "Silicone clear is 4"), DO NOT divide—use the exact number stated.
3. SPOKEN WALK-THROUGH SKUs: Pay close attention to exact short-name SKUs in the catalog such as "side mesh (lower mesh)", "upper mesh", "bottom steel", "top steel", "top steel galvanized", "lights", and "FAB - Base plates".
4. Distinguish carefully between standard SKUs and "- Hurricane" SKUs (only select Hurricane if the user mentions Hurricane; note "200 WATT LED Lights - Hurricane" vs plain "lights").
5. For generic "12mm glass" on standard builds, prefer "INV - 12mm Glass - Super Panoramic Padel Court" unless specified otherwise.
6. Ignore fleet trailers or glass movers (those belong in Equipment, not Inventory).
7. Return STRICTLY JSON:
{
  "updates": [
    {
      "record_id": "exact id from Catalog JSON",
      "sku_name": "exact name from Catalog JSON",
      "operation": "set|add|subtract",
      "amount": number,
      "conversion_note": "string or null"
    }
  ],
  "unmatched_mentions": ["any item mentioned that had no plausible SKU match"]
}`;

    const parsed = await callGeminiLogisticsJson(config, prompt);
    const updates = Array.isArray(parsed?.updates) ? parsed.updates : [];
    const unmatched = Array.isArray(parsed?.unmatched_mentions) ? parsed.unmatched_mentions.filter(Boolean) : [];

    if (updates.length === 0) {
      const unmatchedHint = unmatched.length > 0 ? `\nUnmatched terms: _${unmatched.join(', ')}_` : '';
      return await reply(
        `⚠️ *No SKU Matched*\nI heard: *"${cleanInput}"*${unmatchedHint}\n\nTry naming the item closer to its ledger title (e.g., *"12mm Super Panoramic Glass"*, *"Mapei 2k PU Glue"*, *"FAB - Base plates"*, *"bottom steel"*, or *"Mondo Supercourt turf"*).`
      );
    }

    // Resolve Worker record if callerIdentity didn't attach full workerRecord
    let resolvedWorkerRecord = callerIdentity?.workerRecord || null;
    if (!resolvedWorkerRecord?.id && operativeName && operativeName !== 'Operative') {
      const workers = await getWorkersLookup(config, false);
      resolvedWorkerRecord = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      ) || null;
    }

    const appliedLines = [];
    const pieceRateCredits = [];
    const lowStockWarnings = [];
    const failedLines = [];

    for (const u of updates) {
      const targetRec = items.find(r => r.id === u.record_id) ||
                        items.find(r => getSkuName(r).toLowerCase() === String(u.sku_name || '').trim().toLowerCase());

      if (!targetRec) {
        failedLines.push(`${u.sku_name || u.record_id} (Record not found)`);
        continue;
      }

      const qtyKey = getQtyOnHandFieldKey(targetRec);
      const wasUncounted = isSkuUncounted(targetRec);
      const prevQty = getQtyOnHandValue(targetRec);
      const amt = Math.round(Number(u.amount) * 100) / 100;
      if (!Number.isFinite(amt) || amt < 0) continue;

      let nextQty = prevQty;
      const op = String(u.operation || 'set').toLowerCase();
      if (op === 'add') nextQty = Math.round((prevQty + amt) * 100) / 100;
      else if (op === 'subtract') nextQty = Math.max(0, Math.round((prevQty - amt) * 100) / 100);
      else nextQty = Math.max(0, amt);

      // CRITICAL SCHEMA GUARD: Write ONLY 'Quantity on hand' on Inventory (never write formula 'Available')
      const writeOk = await patchAirtableRecordSafe(
        config,
        'Inventory',
        targetRec.id,
        { [qtyKey]: nextQty },
        airtableWriteWithAutoDrop
      );

      if (writeOk) {
        if (targetRec.fields) targetRec.fields[qtyKey] = nextQty;
        fireQboInventorySyncAsync(config, targetRec, nextQty, airtableWriteWithAutoDrop);

        const skuLabel = getSkuName(targetRec);
        let pieceSuffix = '';
        if (op === 'add') {
          const pieceRate = getFabricationPieceRate(targetRec);
          if (pieceRate > 0) {
            const lineCredit = Number((amt * pieceRate).toFixed(2));
            pieceRateCredits.push({
              skuName: skuLabel,
              qty: amt,
              rate: pieceRate,
              credit: lineCredit
            });
            pieceSuffix = ` _(+$${lineCredit.toFixed(2)} piece credit)_`;
          }
        }

        const prevLabel = wasUncounted ? 'Uncounted' : String(prevQty);
        const deltaBadge = op === 'add' ? `(+${amt})` : (op === 'subtract' ? `(-${amt})` : `(count set)`);
        const convSuffix = u.conversion_note ? ` _[${u.conversion_note}]_` : '';
        appliedLines.push(`• *${skuLabel}:* ${prevLabel} ➡️ *${nextQty}* ${deltaBadge}${convSuffix}${pieceSuffix}`);

        if (nextQty <= 2 && (op === 'subtract' || nextQty === 0)) {
          lowStockWarnings.push(`• *${skuLabel}:* *${nextQty}* remaining`);
        }
      } else {
        failedLines.push(getSkuName(targetRec));
      }
    }

    // Refresh RAM cache in background so subsequent queries reflect exact Airtable formula recalculations
    refreshInventoryCache(config, true).catch(() => {});

    if (appliedLines.length === 0) {
      return await reply(`❌ Airtable rejected the inventory update for: ${failedLines.join(', ')}.`);
    }

    const totalPieceCredit = await logFabricationPieceCreditsToLedger(
      config,
      operativeName,
      resolvedWorkerRecord,
      pieceRateCredits,
      airtableWriteWithAutoDrop
    );

    const pieceCreditBlock = totalPieceCredit > 0
      ? `\n💰 *Fabrication Piece Credit Logged (${operativeName}):* $${totalPieceCredit.toFixed(2)} CAD`
      : '';
    const reorderBlock = lowStockWarnings.length > 0
      ? `\n🔴 *LOW / ZERO STOCK ALERT:*\n${lowStockWarnings.join('\n')}`
      : '';
    const unmatchedFooter = unmatched.length > 0
      ? `\n⚠️ *Skipped (No SKU Match):* ${unmatched.join(', ')}`
      : '';
    const failedFooter = failedLines.length > 0
      ? `\n⚠️ *Failed Write:* ${failedLines.join(', ')}`
      : '';

    const receiptCard =
      `📦 *TITAN OS | INVENTORY UPDATED (${appliedLines.length} ${appliedLines.length === 1 ? 'SKU' : 'SKUs'})*\n` +
      `──────────────────────────────\n` +
      `👤 *Operative:* ${operativeName}\n` +
      `${appliedLines.join('\n')}` +
      `${pieceCreditBlock}${reorderBlock}${unmatchedFooter}${failedFooter}\n` +
      `──────────────────────────────\n` +
      `✅ Master inventory ledger synced.`;

    return await reply(receiptCard);
  } catch (err) {
    console.error('[Inventory Update Error]:', err.message);
    return await reply(
      `⚠️ *Inventory Update Interrupted*\nHeard: *"${String(rawTranscript || '').slice(0, 140)}"*\nReason: ${err.message}\n\nPlease repeat the item and quantity.`
    );
  }
}
// ====================================================================
// 3. FLEET EQUIPMENT TRACKER & LINKED-RECORD RELOCATION ENGINE
// ====================================================================

async function handleSpokenEquipmentQuery(config, queryText, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => sendFn(config, dispatchTarget, msg);

  try {
    const [assets, sites, workers] = await Promise.all([
      refreshEquipmentCache(config, true),
      getSitesLookup(config, false),
      getWorkersLookup(config, false)
    ]);

    if (!assets || assets.length === 0) {
      return await reply(`🚜 *TITAN OS | FLEET EQUIPMENT*\nNo serialized assets found in the Equipment table.`);
    }

    const siteNameById = new Map();
    sites.forEach(s => siteNameById.set(s.id, String(s.fields?.['Site Name'] || s.id).trim()));

    const workerNameById = new Map();
    workers.forEach(w => workerNameById.set(w.id, String(w.fields?.['Full Name'] || w.id).trim()));

    const lines = assets.map(asset => {
      const f = asset.fields || {};
      const name = String(f['Asset Name'] || f['Name'] || asset.id).trim();
      const locLinks = Array.isArray(f['Current Location']) ? f['Current Location'] : [];
      const resolvedLoc = locLinks.length > 0
        ? locLinks.map(id => siteNameById.get(id) || id).join(', ')
        : 'Yard / Factory (Unassigned)';

      const updLinks = Array.isArray(f['Last Updated By']) ? f['Last Updated By'] : [];
      const updatedBy = updLinks.length > 0
        ? ` _(by ${updLinks.map(id => workerNameById.get(id) || id).join(', ')})_`
        : '';

      return `• *${name}:* 📍 ${resolvedLoc}${updatedBy}`;
    });

    const card =
      `🚜 *TITAN OS | FLEET EQUIPMENT (${assets.length} Assets)*\n` +
      `──────────────────────────────\n` +
      `${lines.join('\n')}\n` +
      `──────────────────────────────\n` +
      `_Voice relocations naturally: "Black install trailer is at Courtside 1, flatbed trailer is at Factory."_`;

    return await reply(card);
  } catch (err) {
    console.error('[Equipment Query Error]:', err.message);
    return await reply(`⚠️ Could not load equipment ledger: ${err.message}`);
  }
}

async function handleSpokenEquipmentUpdate(config, rawTranscript, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => sendFn(config, dispatchTarget, msg);
  const operativeName = callerIdentity?.name || 'Operative';

  try {
    const cleanInput = String(rawTranscript || '').trim();
    if (!cleanInput) {
      return await reply(`🎙️ Please specify which trailer or glass mover moved and to which site.`);
    }

    const [assets, sites, workers] = await Promise.all([
      refreshEquipmentCache(config, true),
      getSitesLookup(config, false),
      getWorkersLookup(config, false)
    ]);

    if (!assets || assets.length === 0) {
      return await reply(`⚠️ Equipment table returned 0 records.`);
    }

    await reply(`⏳ Reconciling equipment ledger (${assets.length} records)...`);

    const assetCatalog = assets.map(a => ({
      id: a.id,
      name: String(a.fields?.['Asset Name'] || a.fields?.['Name'] || a.id).trim()
    }));
    const siteCatalog = sites.map(s => ({
      id: s.id,
      name: String(s.fields?.['Site Name'] || s.id).trim()
    }));

    const prompt = `You are the Titan OS Fleet Equipment Coordinator.
Operative: ${operativeName}
Input: "${cleanInput}"

Match each relocated asset to the Equipment Catalog and its destination to the Sites Catalog (note: "Factory" is in Sites Catalog if registered; if user says "yard" or "unassigned" and no Yard site exists, match "Factory" if available or set site_id to null).

Equipment Catalog:
${JSON.stringify(assetCatalog)}

Sites Catalog:
${JSON.stringify(siteCatalog)}

Return STRICTLY JSON:
{
  "relocations": [
    {
      "asset_id": "exact id from Equipment Catalog",
      "asset_name": "exact name from Equipment Catalog",
      "site_id": "exact id from Sites Catalog or null",
      "destination_label": "Site Name or Yard/Factory"
    }
  ]
}`;

    const parsed = await callGeminiLogisticsJson(config, prompt);
    const relocations = Array.isArray(parsed?.relocations) ? parsed.relocations : [];

    if (relocations.length === 0) {
      return await reply(`⚠️ Could not match any serialized trailer or glass mover in: *"${cleanInput}"*`);
    }

    // Resolve Worker record ID for linked 'Last Updated By' field
    let workerId = callerIdentity?.workerRecord?.id || callerIdentity?.id || null;
    if (!workerId && workers.length > 0) {
      const matchedWorker = workers.find(w =>
        String(w.fields?.['Full Name'] || '').trim().toLowerCase() === operativeName.toLowerCase()
      );
      if (matchedWorker) workerId = matchedWorker.id;
    }

    const summaryLines = [];

    for (const rel of relocations) {
      const assetRec = assets.find(a => a.id === rel.asset_id);
      if (!assetRec) continue;

      let resolvedSite = rel.site_id ? sites.find(s => s.id === rel.site_id) : null;
      if (!resolvedSite && rel.destination_label) {
        const destLower = String(rel.destination_label).trim().toLowerCase();
        resolvedSite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === destLower) || null;
        if (!resolvedSite && (destLower === 'yard' || destLower === 'shop' || destLower === 'warehouse')) {
          resolvedSite = sites.find(s => String(s.fields?.['Site Name'] || '').trim().toLowerCase() === 'factory') || null;
        }
      }

      const destLabel = resolvedSite
        ? String(resolvedSite.fields?.['Site Name'] || rel.destination_label).trim()
        : (rel.destination_label || 'Yard');

      const patch = {
        'Last Note': `[RELOCATED] Moved to ${destLabel} by ${operativeName} (${new Date().toLocaleDateString('en-CA')})`
      };

      if (workerId) {
        patch['Last Updated By'] = [workerId];
      }
      if (resolvedSite?.id) {
        patch['Current Location'] = [resolvedSite.id];
      } else if (/yard|factory|shop|unassigned|home/i.test(destLabel)) {
        patch['Current Location'] = [];
      }

      const ok = await patchAirtableRecordSafe(config, 'Equipment', assetRec.id, patch, airtableWriteWithAutoDrop);
      if (ok) {
        summaryLines.push(`• *${String(assetRec.fields?.['Asset Name'] || rel.asset_name).trim()}:* 📍 ${destLabel}`);
      }
    }

    refreshEquipmentCache(config, true).catch(() => {});

    if (summaryLines.length === 0) {
      return await reply(`❌ Failed to write equipment relocation to Airtable.`);
    }

    const card =
      `🚜 *TITAN OS | EQUIPMENT UPDATED (${summaryLines.length} ${summaryLines.length === 1 ? 'Asset' : 'Assets'})*\n` +
      `──────────────────────────────\n` +
      `👤 *Operative:* ${operativeName}\n` +
      `${summaryLines.join('\n')}\n` +
      `──────────────────────────────\n` +
      `✅ Master equipment ledger synced.`;

    return await reply(card);
  } catch (err) {
    console.error('[Equipment Update Error]:', err.message);
    return await reply(`⚠️ Equipment update interrupted: ${err.message}`);
  }
}

// ====================================================================
// 4. AUTONOMOUS STRUCTURAL GATE BOM DEPLETION (GATES 2, 5, 7 — IDEMPOTENT)
// ====================================================================

function resolveBestTurfSkuForSite(items, turfColor, turfSupplier) {
  const color = String(turfColor || 'blue').trim().toLowerCase();
  const supplier = String(turfSupplier || '').trim().toLowerCase();

  const turfCandidates = items.filter(r => {
    const n = getSkuName(r).toLowerCase();
    const cat = String(r.fields?.['Category'] || '').toLowerCase();
    if (n.includes('decorative')) return false;
    return (cat.includes('turf') || n.includes('turf') || n.includes('mondo')) && n.includes(color);
  });

  if (turfCandidates.length === 0) return null;

  // 1. Exact supplier match (Real Turf, Mondo, or BPC)
  if (supplier.includes('real')) {
    const realMatch = turfCandidates.find(r => getSkuName(r).toLowerCase().includes('real turf'));
    return realMatch || null; // Do NOT deduct BPC/Mondo turf if Real Turf SKU is missing (e.g. Blue Real Turf)
  }
  if (supplier.includes('mondo')) {
    const mondoMatches = turfCandidates.filter(r => getSkuName(r).toLowerCase().includes('mondo'));
    // Prefer stocked Mondo SKU (e.g. Supercourt XN or X3) over 0-stock Royal Blue
    mondoMatches.sort((a, b) => getQtyOnHandValue(b) - getQtyOnHandValue(a));
    if (mondoMatches.length > 0) return mondoMatches[0];
  }
  if (supplier.includes('bpc') || supplier.includes('bounce')) {
    const bpcMatch = turfCandidates.find(r => getSkuName(r).toLowerCase().includes('bpc'));
    if (bpcMatch) return bpcMatch;
  }

  // 2. Fallback: highest stocked matching-color turf
  const sorted = [...turfCandidates].sort((a, b) => getQtyOnHandValue(b) - getQtyOnHandValue(a));
  return sorted[0] || null;
}

async function processMilestoneBOMDeduction(config, siteRecord, gateNumber) {
  try {
    const gNum = Number(gateNumber);
    if (!siteRecord?.id || ![2, 5, 7].includes(gNum)) return false;

    const dedupKey = `${siteRecord.id}_GATE_${gNum}`;
    if (bomDeductionLedger.has(dedupKey)) return false;

    // Guard against repeated deductions if Current Gate already passed this stage prior to reboot
    const existingGateStr = String(siteRecord.fields?.['Current Gate'] || '').toLowerCase();
    if (gNum === 2 && /steel frame|side mesh|glass installed|turf installed|net posts|ready for play/i.test(existingGateStr)) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gNum === 5 && /glass installed|turf installed|net posts|ready for play/i.test(existingGateStr)) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gNum === 7 && /turf installed|net posts|ready for play/i.test(existingGateStr)) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }

    bomDeductionLedger.add(dedupKey);

    const items = await refreshInventoryCache(config, false);
    if (!items || items.length === 0) return false;

    const siteName = String(siteRecord.fields?.['Site Name'] || 'Active Site').trim();
    const totalCourts = Math.max(1, Number(siteRecord.fields?.['Total Courts'] || 1));
    const manufacturer = String(siteRecord.fields?.['Manufacturer'] || 'BPC').trim().toLowerCase();
    const isBpcManufactured = !manufacturer || manufacturer.includes('bpc') || manufacturer.includes('bounce');
    const turfColor = String(siteRecord.fields?.['Turf Color'] || 'Blue').toLowerCase();
    const turfSupplier = String(siteRecord.fields?.['Turf Supplier'] || '').toLowerCase();
    const modelType = String(siteRecord.fields?.['Model Type'] || '').toLowerCase();
    const isHurricane = modelType.includes('hurricane');
    const isSingles = modelType.includes('single');

    const targetsToDeduct = [];

    if (gNum === 2 && isBpcManufactured && !isHurricane) {
      // Gate 2: BPC Steel Kit per court (skips third-party Mejor Set / Jubo frames so yard BPC kits stay accurate)
      const steelKitRec = items.find(r => {
        const n = getSkuName(r).toLowerCase();
        return isSingles
          ? n.includes('singles panoramic padel court')
          : n.includes('inv - super panoramic padel court steel kit');
      });
      if (steelKitRec && !isSkuUncounted(steelKitRec)) {
        const stdBom = Number(steelKitRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: steelKitRec, deduct: stdBom * totalCourts });
      }
    } else if (gNum === 5 && isBpcManufactured) {
      // Gate 5: 12mm Glass kit per court
      const glassRec = items.find(r => {
        const n = getSkuName(r).toLowerCase();
        return isHurricane
          ? (n.includes('12mm') && n.includes('hurricane'))
          : n.includes('inv - 12mm glass - super panoramic');
      });
      if (glassRec && !isSkuUncounted(glassRec)) {
        const stdBom = Number(glassRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: glassRec, deduct: stdBom * totalCourts });
      }
    } else if (gNum === 7) {
      // Gate 7: Supplier-matched Turf kit + 1 kit of Mapei 2k PU Glue (CONS - Mapei 2k PU Glue - QTY 2 - 2 Gallon = 1 court kit) + 1 kit Clear Silicone
      const turfRec = resolveBestTurfSkuForSite(items, turfColor, turfSupplier);
      if (turfRec && !isSkuUncounted(turfRec)) {
        const stdBom = Number(turfRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: turfRec, deduct: stdBom * totalCourts });
      }

      const glueRec = items.find(r => getSkuName(r).toLowerCase().includes('mapei 2k pu glue'));
      if (glueRec && !isSkuUncounted(glueRec)) {
        // Default 1 kit (contains QTY 2 x 2-Gallon tubs) per court when Standard BOM Qty is blank
        const stdBom = Number(glueRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: glueRec, deduct: stdBom * totalCourts });
      }

      const siliconeRec = items.find(r => getSkuName(r).toLowerCase().includes('cons - silicone clear'));
      if (siliconeRec && !isSkuUncounted(siliconeRec)) {
        const stdBom = Number(siliconeRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: siliconeRec, deduct: stdBom * totalCourts });
      }
    }

    const depletedAlerts = [];

    for (const entry of targetsToDeduct) {
      const qtyKey = getQtyOnHandFieldKey(entry.rec);
      const currentQty = getQtyOnHandValue(entry.rec);
      const newQty = Math.max(0, currentQty - entry.deduct);
      if (newQty !== currentQty) {
        const ok = await patchAirtableRecordSafe(config, 'Inventory', entry.rec.id, { [qtyKey]: newQty });
        if (ok) {
          if (entry.rec.fields) entry.rec.fields[qtyKey] = newQty;
          fireQboInventorySyncAsync(config, entry.rec, newQty, config?.airtableWriteWithAutoDrop);
          console.log(`[BOM Engine] Auto-deducted ${entry.deduct} from "${getSkuName(entry.rec)}" (${currentQty} -> ${newQty}) for ${siteName} Gate ${gNum}`);
          if (newQty <= 1) {
            depletedAlerts.push(`• *${getSkuName(entry.rec)}:* ${currentQty} ➡️ *${newQty}* remaining`);
          }
        }
      }
    }

    // Proactive Zero-UI Reorder Alert to HQ when autonomous BOM depletion hits critical 0-1 stock
    if (depletedAlerts.length > 0 && config?.meta?.targetVerifiedPhone && config?.meta?.phoneNumberId) {
      try {
        const alertBody =
          `🔴 *TITAN OS | BOM REORDER TRIPWIRE*\n` +
          `──────────────────────────────\n` +
          `🏟️ *Triggered By:* ${siteName} (Milestone ${gNum})\n` +
          `${depletedAlerts.join('\n')}\n` +
          `──────────────────────────────\n` +
          `_Yard stock hit critical threshold after autonomous BOM deduction._`;

        await fetchWithRetry(`${config.meta.graphApiUrl}/${config.meta.phoneNumberId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${config.meta.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: String(config.meta.targetVerifiedPhone).replace(/\D/g, ''),
            type: 'text',
            text: { body: alertBody }
          })
        }, 1, 10000);
      } catch (alertErr) {
        console.warn('[BOM Reorder Alert] Skipped:', alertErr.message);
      }
    }

    return true;
  } catch (err) {
    console.warn('[BOM Engine Warning]:', err.message);
    return false;
  }
}

module.exports = {
  refreshInventoryCache,
  refreshEquipmentCache,
  handleSpokenInventorySnapshot,
  handleSpokenInventoryUpdate,
  handleSpokenEquipmentQuery,
  handleSpokenEquipmentUpdate,
  processMilestoneBOMDeduction
};
