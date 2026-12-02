/**
 * TITAN OS V6.1.6 — HEADLESS INVENTORY, FLEET EQUIPMENT & AUTONOMOUS BOM ENGINE
 * Module: inventory.js
 * Purpose: Isolated RAM Cache-Aside for Inventory (172+ SKUs) & Equipment,
 *          Pro->Flash Gemini 2.5 SKU Matching Cascade (English, Swahili,
 *          Spanish, Punjabi, Hindi), Schema-Exact Airtable Writes (strictly
 *          protects read-only 'Available' formula column on Inventory),
 *          Linked-Record Equipment Relocation (Workers + Sites/Factory), and
 *          Idempotent Structural Gate BOM Depletion (Gates 2, 5, 7).
 */

const INVENTORY_CACHE_TTL_MS = 5 * 60 * 1000;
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
// 0. DEFENSIVE NETWORK & GEMINI PRO->FLASH FAST-JSON HELPERS
// ====================================================================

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

  const candidates = [
    { label: 'gemini-2.5-pro', url: proUrl, timeoutMs: 35000 },
    { label: 'gemini-2.5-flash', url: flashUrl, timeoutMs: 25000 }
  ];

  let lastErr = 'Network timeout';
  for (const candidate of candidates) {
    try {
      const res = await fetchWithRetry(candidate.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 0, candidate.timeoutMs);

      if (!res || !res.ok) {
        const errBody = res ? await res.text().catch(() => '') : 'Network timeout';
        lastErr = `${candidate.label} HTTP ${res ? res.status : 'TIMEOUT'}: ${errBody.slice(0, 140)}`;
        console.warn(`[Logistics Gemini] ${lastErr}`);
        continue;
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
      console.warn(`[Logistics Gemini] Exception on ${lastErr}`);
    }
  }

  throw new Error(`Gemini Logistics failed: ${lastErr}`);
}

// ====================================================================
// 1. ISOLATED AIRTABLE TABLE FETCHERS & CACHE-ASIDE ENGINE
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
  const writer = airtableWriteWithAutoDrop || config?.airtableWriteWithAutoDrop;
  if (typeof writer === 'function') {
    const result = await writer(tableName, fieldsPayload, recordId);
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
    body: JSON.stringify({ fields: fieldsPayload, typecast: true })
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

function getQtyOnHandValue(record) {
  const f = record?.fields || {};
  const raw = f['Quantity on hand'] ?? f['Quantity On Hand'] ?? f['Quantity'] ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

function getAvailableValue(record) {
  const f = record?.fields || {};
  const raw = f['Available'] ?? f['Quantity on hand'] ?? f['Quantity'] ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : getQtyOnHandValue(record);
}

// ====================================================================
// 2. INVENTORY SNAPSHOT & VOICE/TEXT MUTATION ENGINE
// ====================================================================

async function handleSpokenInventorySnapshot(config, queryText, dispatchTarget, sendFn, callerIdentity, airtableWriteWithAutoDrop) {
  const reply = (msg) => sendFn(config, dispatchTarget, msg);

  try {
    const items = await refreshInventoryCache(config, false);
    if (!items || items.length === 0) {
      return await reply(`⚠️ Inventory ledger returned 0 SKUs. Run \`/refresh\` or verify Airtable connectivity.`);
    }

    const qClean = String(queryText || '')
      .replace(/^(can i have|show me|what is|give me|check|my|the|our|current|inventory|list|stock|levels?|snapshot)\b/gi, '')
      .replace(/[?!.,]/g, ' ')
      .trim()
      .toLowerCase();

    const searchTokens = qClean
      .split(/\s+/)
      .filter(w => w.length >= 3 && !['inventory', 'list', 'stock', 'have', 'many', 'much', 'for', 'and', 'the', 'what', 'check'].includes(w));

    // Focused SKU search if user asked about a specific material (e.g., "glass", "turf", "M8", "glue")
    if (searchTokens.length > 0) {
      const matched = items.filter(rec => {
        const hay = `${getSkuName(rec)} ${rec.fields?.['Category'] || ''}`.toLowerCase();
        return searchTokens.some(tok => hay.includes(tok));
      });

      if (matched.length > 0 && matched.length <= 35) {
        const lines = matched.map(rec => {
          const name = getSkuName(rec);
          const onHand = getQtyOnHandValue(rec);
          const avail = getAvailableValue(rec);
          return `• *${name}:* ${avail} Avail / ${onHand} On Hand`;
        });

        const card =
          `📦 *TITAN OS | INVENTORY FILTER (${matched.length} SKUs)*\n` +
          `──────────────────────────────\n` +
          lines.join('\n');

        return await reply(card.slice(0, 3900));
      }
    }

    // Grouped Master Snapshot across all 172 SKUs
    const buckets = {
      '🪟 Glass': [],
      '🏗️ Steel & Mesh': [],
      '🌱 Turf': [],
      '💡 Lighting': [],
      '🔩 Fasteners & Padding': [],
      '🧪 Consumables & Other': []
    };

    for (const rec of items) {
      const cat = String(rec.fields?.['Category'] || '').toLowerCase();
      const nameLower = getSkuName(rec).toLowerCase();

      if (cat.includes('glass') || nameLower.includes('glass')) buckets['🪟 Glass'].push(rec);
      else if (cat.includes('steel') || nameLower.includes('steel') || nameLower.includes('mesh')) buckets['🏗️ Steel & Mesh'].push(rec);
      else if (cat.includes('turf') || nameLower.includes('turf') || nameLower.includes('mondo')) buckets['🌱 Turf'].push(rec);
      else if (cat.includes('light') || nameLower.includes('light') || nameLower.includes('led')) buckets['💡 Lighting'].push(rec);
      else if (cat.includes('fastener') || cat.includes('padding') || nameLower.startsWith('fast')) buckets['🔩 Fasteners & Padding'].push(rec);
      else buckets['🧪 Consumables & Other'].push(rec);
    }

    const sections = [`📦 *TITAN OS | YARD INVENTORY (${items.length} SKUs)*\n──────────────────────────────`];

    for (const [label, list] of Object.entries(buckets)) {
      if (list.length === 0) continue;
      // Prioritize items with stock > 0 first, then alphabetical
      const sorted = [...list].sort((a, b) => getQtyOnHandValue(b) - getQtyOnHandValue(a));
      const preview = sorted.slice(0, 8).map(rec => {
        const name = getSkuName(rec);
        const onHand = getQtyOnHandValue(rec);
        const avail = getAvailableValue(rec);
        return `• *${name}:* ${avail} Avail / ${onHand} On Hand`;
      });
      const moreLine = sorted.length > 8 ? `  _...and ${sorted.length - 8} more in category_` : '';
      sections.push(`*${label} (${list.length} SKUs):*\n${preview.join('\n')}${moreLine ? `\n${moreLine}` : ''}`);
    }

    sections.push(`──────────────────────────────\n_Tip: Voice or text updates naturally (e.g., "We have 18 panes of 12mm Super Panoramic glass" or "Used 4 tubs of Mapei glue")._`);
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
      return await reply(`🎙️ I didn't catch any item counts in that message. Tell me the item and quantity (e.g., *"We have 20 12mm Super Panoramic glass panes"* or *"Used 4 tubs of Mapei glue"*).`);
    }

    const items = await refreshInventoryCache(config, true);
    if (!items || items.length === 0) {
      return await reply(`⚠️ Cannot update inventory: Airtable returned 0 SKUs.`);
    }

    await reply(`⏳ Reconciling inventory ledger (${items.length} SKUs)...`);

    // Compact catalog so Gemini resolves 172 SKUs quickly without token bloat
    const compactCatalog = items.map(rec => ({
      id: rec.id,
      name: getSkuName(rec),
      cat: rec.fields?.['Category'] || '',
      qty: getQtyOnHandValue(rec)
    }));

    const prompt = `You are the Titan OS Warehouse Ledger Scribe for Bounce Padel.
Operative: ${operativeName}
Spoken/Text Update: "${cleanInput}"

Match every item mentioned by the operative to the closest SKU in the Master Inventory Catalog below.
Catalog JSON:
${JSON.stringify(compactCatalog)}

Rules:
1. Determine the exact operation for each matched SKU:
  - "set": The operative is stating a physical count on hand (e.g., "We have 15 panes of glass", "Counted 40 LED lights", "top steel galvanized is at 12", "Zero base plates left").
  - "add": The operative received, fabricated, or added stock (e.g., "Added 10 base plates", "Received 6 rolls of blue turf", "Built 4 corners").
  - "subtract": The operative used, consumed, shipped, or pulled stock (e.g., "Used 3 tubs of Mapei PU glue", "Pulled 2 rolls of green Mondo turf", "Took 50 glass shims").
2. Distinguish carefully between standard SKUs and "- Hurricane" SKUs (only select Hurricane if the user mentions Hurricane).
3. For generic "12mm glass" on standard builds, prefer "INV - 12mm Glass - Super Panoramic Padel Court" if present unless specified otherwise.
4. Ignore fleet trailers or glass movers (those belong in Equipment, not Inventory).
5. Return STRICTLY JSON:
{
  "updates": [
    {
      "record_id": "exact id from Catalog JSON",
      "sku_name": "exact name from Catalog JSON",
      "operation": "set|add|subtract",
      "amount": number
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
        `⚠️ *No SKU Matched*\nI heard: *"${cleanInput}"*${unmatchedHint}\n\nTry naming the item closer to its ledger title (e.g., *"12mm Super Panoramic Glass"*, *"Mapei 2k PU Glue"*, *"Base plates"*, or *"Mondo Supercourt turf"*).`
      );
    }

    const appliedLines = [];
    const failedLines = [];

    for (const u of updates) {
      const targetRec = items.find(r => r.id === u.record_id) ||
                        items.find(r => getSkuName(r).toLowerCase() === String(u.sku_name || '').trim().toLowerCase());

      if (!targetRec) {
        failedLines.push(`${u.sku_name || u.record_id} (Record not found)`);
        continue;
      }

      const qtyKey = getQtyOnHandFieldKey(targetRec);
      const prevQty = getQtyOnHandValue(targetRec);
      const amt = Number(u.amount);
      if (!Number.isFinite(amt)) continue;

      let nextQty = prevQty;
      const op = String(u.operation || 'set').toLowerCase();
      if (op === 'add') nextQty = prevQty + amt;
      else if (op === 'subtract') nextQty = Math.max(0, prevQty - amt);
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
        const deltaBadge = op === 'add' ? `(+${amt})` : (op === 'subtract' ? `(-${amt})` : `(count set)`);
        appliedLines.push(`• *${getSkuName(targetRec)}:* ${prevQty} ➡️ *${nextQty}* ${deltaBadge}`);
      } else {
        failedLines.push(getSkuName(targetRec));
      }
    }

    // Refresh RAM cache in background so subsequent queries reflect exact Airtable formula recalculations
    refreshInventoryCache(config, true).catch(() => {});

    if (appliedLines.length === 0) {
      return await reply(`❌ Airtable rejected the inventory update for: ${failedLines.join(', ')}.`);
    }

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
      `${unmatchedFooter}${failedFooter}\n` +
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
// 4. AUTONOMOUS STRUCTURAL GATE BOM DEPLETION (IDEMPOTENT PER COURT)
// ====================================================================

async function processMilestoneBOMDeduction(config, siteRecord, gateNumber) {
  try {
    if (!siteRecord?.id || ![2, 5, 7].includes(Number(gateNumber))) return false;

    const dedupKey = `${siteRecord.id}_GATE_${gateNumber}`;
    if (bomDeductionLedger.has(dedupKey)) return false;

    // Also guard against repeated deductions if Current Gate already passed this stage prior to reboot
    const existingGateStr = String(siteRecord.fields?.['Current Gate'] || '').toLowerCase();
    if (gateNumber === 2 && /steel frame|side mesh|glass installed|turf installed|net posts|ready for play/i.test(existingGateStr)) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gateNumber === 5 && /glass installed|turf installed|net posts|ready for play/i.test(existingGateStr)) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }
    if (gateNumber === 7 && /turf installed|net posts|ready for play/i.test(existingGateStr)) {
      bomDeductionLedger.add(dedupKey);
      return false;
    }

    bomDeductionLedger.add(dedupKey);

    const items = await refreshInventoryCache(config, false);
    if (!items || items.length === 0) return false;

    const totalCourts = Math.max(1, Number(siteRecord.fields?.['Total Courts'] || 1));
    const turfColor = String(siteRecord.fields?.['Turf Color'] || 'Blue').toLowerCase();
    const turfSupplier = String(siteRecord.fields?.['Turf Supplier'] || '').toLowerCase();
    const modelType = String(siteRecord.fields?.['Model Type'] || '').toLowerCase();
    const isHurricane = modelType.includes('hurricane');

    const targetsToDeduct = [];

    if (Number(gateNumber) === 5) {
      // Gate 5: 12mm Glass per court
      const glassRec = items.find(r => {
        const n = getSkuName(r).toLowerCase();
        return isHurricane ? (n.includes('12mm') && n.includes('hurricane')) : n.includes('inv - 12mm glass - super panoramic');
      });
      if (glassRec) {
        const stdBom = Number(glassRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: glassRec, deduct: stdBom * totalCourts });
      }
    } else if (Number(gateNumber) === 7) {
      // Gate 7: Turf kit + Mapei 2k PU Glue
      const turfRec = items.find(r => {
        const n = getSkuName(r).toLowerCase();
        const cat = String(r.fields?.['Category'] || '').toLowerCase();
        if (!cat.includes('turf') && !n.includes('turf') && !n.includes('mondo')) return false;
        if (turfSupplier.includes('mondo') && !n.includes('mondo')) return false;
        return n.includes(turfColor);
      });
      if (turfRec) {
        const stdBom = Number(turfRec.fields?.['Standard BOM Qty'] || 1);
        targetsToDeduct.push({ rec: turfRec, deduct: stdBom * totalCourts });
      }

      const glueRec = items.find(r => getSkuName(r).toLowerCase().includes('mapei 2k pu glue'));
      if (glueRec) {
        const stdBom = Number(glueRec.fields?.['Standard BOM Qty'] || 2);
        targetsToDeduct.push({ rec: glueRec, deduct: stdBom * totalCourts });
      }
    }

    for (const entry of targetsToDeduct) {
      const qtyKey = getQtyOnHandFieldKey(entry.rec);
      const currentQty = getQtyOnHandValue(entry.rec);
      const newQty = Math.max(0, currentQty - entry.deduct);
      if (newQty !== currentQty) {
        await patchAirtableRecordSafe(config, 'Inventory', entry.rec.id, { [qtyKey]: newQty });
        console.log(`[BOM Engine] Auto-deducted ${entry.deduct} from "${getSkuName(entry.rec)}" (${currentQty} -> ${newQty}) for Gate ${gateNumber}`);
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
