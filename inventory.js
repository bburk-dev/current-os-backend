/**
 * TITAN OS V6.1.3 — SUPPLY CHAIN & LOGISTICS ORCHESTRATOR
 * Module: inventory.js
 * Purpose: Full-Ledger (Unclipped 172+ SKU) AI Extraction, Multi-SKU Inventory
 *          Batching (SET / DEDUCT / RESTOCK), Multi-Asset Equipment Relocation
 *          Batching (with Linked Record resolution for Sites & Workers),
 *          Category/Keyword FILTER Queries, Actionable Low-Stock Snapshot,
 *          Auto-Reorder Dark Matter Escalation, Idempotent Milestone BOM
 *          Depletion (Gates 2 Steel, 5 Glass, 7 Turf), Multi-Page Airtable
 *          Pagination, Per-Table RAM Cache, 422 Auto-Healer, and Polymorphic Dispatch.
 */

if (typeof fetch === 'undefined') {
  console.warn('[Logistics Engine] Global fetch is not defined. Falling back to native require.');
  try {
    globalThis.fetch = require('node-fetch');
  } catch (e) {
    console.error('[Logistics Engine] CRITICAL: node-fetch missing.');
  }
}

let metrics = null;
try {
  metrics = require('./metrics');
} catch (e) {
  metrics = null;
}

// Per-table In-Memory Cache-Aside Storage (isolates Inventory, Equipment, Sites, Workers)
const tableCaches = new Map(); // Key: tableName -> { records: [], fetchedAt: number }
const CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute TTL
const processedBomGates = new Set(); // Key: `${siteId}_gate_${gateNumber}`

// ====================================================================
// 1. LOGISTICS CACHE HYDRATION, LINKED RECORD RESOLVER & AIRTABLE TRANSPORT
// ====================================================================

function resolveQtyFieldName(fields) {
  if (!fields || typeof fields !== 'object') return 'Quantity on hand';
  if ('Quantity on hand' in fields) return 'Quantity on hand';
  if ('Quantity on Hand' in fields) return 'Quantity on Hand';
  if ('Quantity' in fields) return 'Quantity';
  if ('Stock Level' in fields) return 'Stock Level';
  return 'Quantity on hand';
}

function getItemQty(fields) {
  if (!fields || typeof fields !== 'object') return 0;
  return Number(
    fields['Quantity on hand'] ??
    fields['Quantity on Hand'] ??
    fields['Quantity'] ??
    fields['Stock Level'] ??
    0
  );
}

function getReorderPoint(fields) {
  if (!fields || typeof fields !== 'object') return 2;
  const val = fields['Reorder Point'] ?? fields['Min Stock'] ?? fields['Minimum Stock'];
  return (val !== undefined && val !== null && !isNaN(Number(val))) ? Number(val) : 2;
}

function formatLinkedFieldDisplay(rawValue, cachedLookupRecords = [], primaryFieldNames = ['Site Name', 'Full Name', 'Name'], fallback = 'Yard (Unassigned)') {
  try {
    if (rawValue === null || rawValue === undefined) return fallback;

    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    if (values.length === 0) return fallback;

    const resolved = values.map((val) => {
      const strVal = String(val || '').trim();
      if (!strVal) return null;

      if (strVal.startsWith('rec') && Array.isArray(cachedLookupRecords) && cachedLookupRecords.length > 0) {
        const match = cachedLookupRecords.find((r) => r.id === strVal);
        if (match && match.fields) {
          for (const fieldName of primaryFieldNames) {
            if (match.fields[fieldName]) return String(match.fields[fieldName]).trim();
          }
        }
      }
      return strVal;
    }).filter(Boolean);

    return resolved.length > 0 ? resolved.join(', ') : fallback;
  } catch (err) {
    return fallback;
  }
}

async function logLowStockToDarkMatter(config, itemName, newQty, reorderPt, actor, contextNote) {
  const url = config?.supabase?.url || process.env.SUPABASE_URL;
  const key = config?.supabase?.serviceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const table = config?.supabase?.tableDarkMatter || 'dark_matter_vault';
  if (!url || !key) return;

  try {
    await fetch(`${url}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        site_name: 'Fleet Yard Inventory',
        worker_name: actor || 'Titan OS',
        category: 'INVENTORY_REORDER_ALERT',
        raw_text: contextNote || `${itemName} reached ${newQty}`,
        distilled_context: `LOW STOCK ALERT: "${itemName}" is at ${newQty} (reorder threshold: ${reorderPt}).`
      })
    });
  } catch (err) {
    console.warn('[Logistics Dark Matter Warning]:', err.message);
  }
}

async function refreshLogisticsCache(config, tableName, force = false) {
  const now = Date.now();
  const cached = tableCaches.get(tableName);

  if (!force && cached && cached.records.length > 0 && (now - cached.fetchedAt < CACHE_TTL_MS)) {
    return cached.records;
  }

  const endpoint = config?.airtable?.endpoint || process.env.AIRTABLE_ENDPOINT || 'https://api.airtable.com/v0';
  const baseId = config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || 'apppNFEBAt2iQLVEP';
  const apiKey = config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;

  if (!apiKey) {
    console.warn(`[Logistics Engine] Airtable API credentials missing for ${tableName}.`);
    return cached ? cached.records : [];
  }

  try {
    let allRecords = [];
    let offset = null;

    do {
      const offsetParam = offset ? `&offset=${encodeURIComponent(offset)}` : '';
      const url = `${endpoint}/${baseId}/${encodeURIComponent(tableName)}?pageSize=100${offsetParam}`;

      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText}`);
      }

      const data = await res.json();
      allRecords = allRecords.concat(data.records || []);
      offset = data.offset || null;
    } while (offset);

    tableCaches.set(tableName, { records: allRecords, fetchedAt: now });
    console.log(`[Logistics Engine] Successfully cached ${allRecords.length} items from ${tableName} into RAM`);
    return allRecords;
  } catch (err) {
    console.error(`❌ [Logistics Engine] Failed to cache ${tableName}:`, err.message);
    return cached ? cached.records : [];
  }
}

async function resolveLinkedRecordId(config, tableName, primaryFieldNames, searchValue) {
  if (!searchValue) return null;
  try {
    const records = await refreshLogisticsCache(config, tableName);
    if (!Array.isArray(records) || records.length === 0) return null;

    const target = String(searchValue).trim().toLowerCase();
    if (!target) return null;

    const getLabel = (rec) => {
      for (const fieldName of primaryFieldNames) {
        if (rec.fields && rec.fields[fieldName]) {
          return String(rec.fields[fieldName]).trim().toLowerCase();
        }
      }
      return '';
    };

    // 1. Exact match
    const exact = records.find((r) => getLabel(r) === target);
    if (exact) return exact.id;

    // 2. Substring / token match (e.g., "Courtside Court 1" -> "Courtside Burlington 1")
    const tokens = target.split(/\s+/).filter((t) => t.length > 0 && t !== 'court' && t !== 'site');
    const partial = records.find((r) => {
      const label = getLabel(r);
      return label && (
        label.includes(target) ||
        target.includes(label) ||
        (tokens.length > 0 && tokens.every((t) => label.includes(t)))
      );
    });

    return partial ? partial.id : null;
  } catch (err) {
    console.warn(`[Logistics Link Resolver] Failed resolving "${searchValue}" in ${tableName}:`, err.message);
    return null;
  }
}

async function writeAirtableLogistics(config, tableName, recordId, fields) {
  const endpoint = config?.airtable?.endpoint || process.env.AIRTABLE_ENDPOINT || 'https://api.airtable.com/v0';
  const baseId = config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || 'apppNFEBAt2iQLVEP';
  const apiKey = config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;

  if (!apiKey || !recordId) {
    console.error(`[Logistics Write Error on ${tableName}]: Missing Airtable API key or recordId (${recordId}).`);
    return null;
  }

  const url = `${endpoint}/${baseId}/${encodeURIComponent(tableName)}/${recordId}`;
  let currentPayload = { fields: { ...(fields || {}) }, typecast: true };

  // Pre-resolve Linked Record fields on Equipment table so Airtable receives valid record ID arrays
  if (tableName === 'Equipment') {
    if (typeof currentPayload.fields['Current Location'] === 'string') {
      const siteId = await resolveLinkedRecordId(config, 'Sites', ['Site Name', 'Name'], currentPayload.fields['Current Location']);
      if (siteId) {
        currentPayload.fields['Current Location'] = [siteId];
      } else {
        // Non-site location (e.g., "Yard"): clear linked field and keep location recorded in Last Note
        delete currentPayload.fields['Current Location'];
      }
    }

    if (typeof currentPayload.fields['Last Updated By'] === 'string') {
      const workerId = await resolveLinkedRecordId(config, 'Workers', ['Full Name', 'Name'], currentPayload.fields['Last Updated By']);
      if (workerId) {
        currentPayload.fields['Last Updated By'] = [workerId];
      } else {
        delete currentPayload.fields['Last Updated By'];
      }
    }
  }

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      if (Object.keys(currentPayload.fields).length === 0) {
        console.warn(`[Logistics Write on ${tableName}:${recordId}]: No writable fields left to patch.`);
        return null;
      }

      const res = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(currentPayload)
      });

      if (res.ok) {
        if (metrics && metrics.incrementMetric) metrics.incrementMetric('database_mutations');
        return await res.json();
      }

      const errData = await res.json().catch(() => ({}));
      const errMsg = errData?.error?.message || `HTTP ${res.status}`;
      console.warn(`[Logistics Write Attempt ${attempt + 1}] ${tableName}:${recordId} (${res.status}): ${errMsg}`);

      if (res.status === 422) {
        const match =
          errMsg.match(/field\s*["'\\]+([^"'\\]+)["'\\]+/i) ||
          errMsg.match(/Unknown field name\s*["'\\]+([^"'\\]+)["'\\]+/i) ||
          errMsg.match(/Field\s+["'\\]+([^"'\\]+)["'\\]+/i);

        if (match && match[1] && match[1] in currentPayload.fields) {
          const badField = match[1];
          console.warn(`[Logistics Auto-Healer] Dropping incompatible field: "${badField}" from ${tableName}`);
          delete currentPayload.fields[badField];
          continue;
        }

        if ('Last Updated By' in currentPayload.fields) {
          console.warn(`[Logistics Auto-Healer] Dropping "Last Updated By" on ${tableName} after 422 rejection.`);
          delete currentPayload.fields['Last Updated By'];
          continue;
        }

        if ('Current Location' in currentPayload.fields) {
          console.warn(`[Logistics Auto-Healer] Dropping "Current Location" on ${tableName} after 422 rejection.`);
          delete currentPayload.fields['Current Location'];
          continue;
        }

        if ('Last Note' in currentPayload.fields) {
          console.warn(`[Logistics Auto-Healer] Dropping "Last Note" on ${tableName} after 422 rejection.`);
          delete currentPayload.fields['Last Note'];
          continue;
        }
      }

      throw new Error(`Airtable write rejected (${res.status}): ${errMsg}`);
    } catch (err) {
      console.error(`[Logistics Write Error on ${tableName}:${recordId} (attempt ${attempt + 1})]:`, err?.message || err);
      if (attempt === 3) {
        return null;
      }
    }
  }
  return null;
}

// ====================================================================
// 2. CONVERSATIONAL LEDGER CARDS & UNCLIPPED MULTI-ITEM GEMINI PARSER
// ====================================================================

function buildInventorySnapshotCard(items) {
  if (!items || items.length === 0) {
    return `📦 *TITAN OS | FLEET INVENTORY*\n──────────────────────────────\nNo tracked inventory records located in the master ledger.`;
  }

  const formatLine = (rec) => {
    const f = rec.fields || {};
    const name = f['Item Name'] || f['Name'] || 'Material';
    const qty = getItemQty(f);
    const committed = Number(f['Committed'] ?? 0);
    const avail = Math.max(0, qty - committed);
    return `• *${name}:* ${avail} Avail / ${qty} On Hand`;
  };

  const outOfStock = items.filter((i) => {
    const qty = getItemQty(i.fields);
    const committed = Number(i.fields?.['Committed'] ?? 0);
    return (qty - committed) <= 0;
  });

  const lowStock = items.filter((i) => {
    const qty = getItemQty(i.fields);
    const committed = Number(i.fields?.['Committed'] ?? 0);
    const avail = qty - committed;
    const reorderPt = getReorderPoint(i.fields);
    return avail > 0 && avail <= reorderPt;
  });

  const turf = items.filter((i) => /turf/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const glass = items.filter((i) => /glass/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const steel = items.filter((i) => /steel|mesh|frame|entrance/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const lights = items.filter((i) => /light|led/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const consumables = items.filter((i) => /consumable|fastener|hardware|adhesive|glue|sand|silicone/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));

  let card = `📦 *TITAN OS | YARD & FLEET INVENTORY (${items.length} SKUs)*\n──────────────────────────────\n`;

  if (outOfStock.length > 0) {
    card += `🔴 *Out of Stock (${outOfStock.length}):*\n${outOfStock.slice(0, 5).map(formatLine).join('\n')}\n\n`;
  }
  if (lowStock.length > 0) {
    card += `🟡 *Low Buffer (${lowStock.length}):*\n${lowStock.slice(0, 5).map(formatLine).join('\n')}\n\n`;
  }

  if (turf.length > 0) card += `🌱 *Turf (${turf.length} SKUs):*\n${turf.slice(0, 3).map(formatLine).join('\n')}\n\n`;
  if (glass.length > 0) card += `🪟 *Glass (${glass.length} SKUs):*\n${glass.slice(0, 3).map(formatLine).join('\n')}\n\n`;
  if (steel.length > 0) card += `🏗️ *Steel & Mesh (${steel.length} SKUs):*\n${steel.slice(0, 3).map(formatLine).join('\n')}\n\n`;
  if (lights.length > 0) card += `💡 *Lighting (${lights.length} SKUs):*\n${lights.slice(0, 2).map(formatLine).join('\n')}\n\n`;
  if (consumables.length > 0) card += `🧪 *Consumables (${consumables.length} SKUs):*\n${consumables.slice(0, 3).map(formatLine).join('\n')}\n\n`;

  card += `──────────────────────────────\n_Ask for any SKU/category, or voice yard counts: "We have 14 panes of 12mm glass and 6 rolls of blue turf"_`;
  return card.trim();
}

function buildEquipmentSnapshotCard(equipment, cachedSites = []) {
  if (!equipment || equipment.length === 0) {
    return `🚜 *TITAN OS | FLEET EQUIPMENT*\n──────────────────────────────\nNo equipment records located in the master ledger.`;
  }

  const formatLine = (rec) => {
    const f = rec.fields || {};
    const name = f['Asset Name'] || f['Name'] || 'Equipment';
    const loc = formatLinkedFieldDisplay(f['Current Location'], cachedSites, ['Site Name', 'Name'], 'Yard (Unassigned)');
    return `• *${name}:* ${loc}`;
  };

  const trailers = equipment.filter((e) => /trailer/i.test(e.fields?.['Asset Name'] || ''));
  const lifts = equipment.filter((e) => /glass mover|lift|forklift/i.test(e.fields?.['Asset Name'] || ''));
  const other = equipment.filter((e) => !trailers.includes(e) && !lifts.includes(e));

  let card = `🚜 *TITAN OS | EQUIPMENT TRACKER (${equipment.length} Assets)*\n──────────────────────────────\n`;

  if (trailers.length > 0) {
    card += `🚛 *Trailers & Transport:*\n${trailers.map(formatLine).join('\n')}\n\n`;
  }
  if (lifts.length > 0) {
    card += `🏗️ *Glass Movers & Lifts:*\n${lifts.map(formatLine).join('\n')}\n\n`;
  }
  if (other.length > 0) {
    card += `🔧 *Other Fleet Assets:*\n${other.slice(0, 8).map(formatLine).join('\n')}\n\n`;
  }

  card += `──────────────────────────────\n_Voice single or batch moves: "Flatbed trailer is at Austin and Auto glass mover one is at the yard"_`;
  return card.trim();
}

function buildFilteredListCard(matchedRecords, filterLabel, isEquipment, cachedSites = []) {
  if (!matchedRecords || matchedRecords.length === 0) {
    return isEquipment
      ? `🚜 *TITAN OS | EQUIPMENT FILTER*\nNo fleet assets matched "${filterLabel}".`
      : `📦 *TITAN OS | INVENTORY FILTER*\nNo SKUs matched "${filterLabel}".`;
  }

  const header = isEquipment
    ? `🚜 *TITAN OS | EQUIPMENT: ${String(filterLabel || 'RESULTS').toUpperCase()} (${matchedRecords.length})*`
    : `📦 *TITAN OS | INVENTORY: ${String(filterLabel || 'RESULTS').toUpperCase()} (${matchedRecords.length})*`;

  const lines = matchedRecords.slice(0, 20).map((rec) => {
    const f = rec.fields || {};
    if (isEquipment) {
      const name = f['Asset Name'] || f['Name'] || 'Asset';
      const loc = formatLinkedFieldDisplay(f['Current Location'], cachedSites, ['Site Name', 'Name'], 'Yard (Unassigned)');
      return `• *${name}:* ${loc}`;
    }
    const name = f['Item Name'] || f['Name'] || 'Material';
    const qty = getItemQty(f);
    const committed = Number(f['Committed'] ?? 0);
    const avail = Math.max(0, qty - committed);
    const badge = avail <= 0 ? '🔴' : (avail <= getReorderPoint(f) ? '🟡' : '🟢');
    return `${badge} *${name}:* ${avail} Avail / ${qty} On Hand`;
  });

  const overflowNote = matchedRecords.length > 20 ? `\n_...and ${matchedRecords.length - 20} more matching records._` : '';
  return `${header}\n──────────────────────────────\n${lines.join('\n')}${overflowNote}`;
}

function buildTargetedCard(record, isEquipment, cachedSites = [], cachedWorkers = []) {
  const f = record.fields || {};
  const name = isEquipment ? (f['Asset Name'] || f['Name'] || 'Equipment') : (f['Item Name'] || f['Name'] || 'Material');

  if (isEquipment) {
    const loc = formatLinkedFieldDisplay(f['Current Location'], cachedSites, ['Site Name', 'Name'], 'Yard (Unassigned)');
    const lastNote = f['Last Note'] || 'No recent notes.';
    const updatedByVal = formatLinkedFieldDisplay(f['Last Updated By'], cachedWorkers, ['Full Name', 'Name'], '');
    const updatedBy = updatedByVal ? `\n👤 *Updated By:* ${updatedByVal}` : '';
    return `🚜 *TITAN OS | ASSET TRACKER*\n──────────────────────────────\n🔧 *Asset:* ${name}\n📍 *Current Location:* ${loc}${updatedBy}\n📝 *Status:* ${lastNote}\n──────────────────────────────\n_To relocate, voice: "Move ${name} to [Site]"_`;
  }

  const qty = getItemQty(f);
  const committed = Number(f['Committed'] ?? 0);
  const avail = Math.max(0, qty - committed);
  const unit = f['Unit'] || 'units';
  const category = f['Category'] || 'General';
  const statusEmoji = avail <= 0 ? '🔴 Out of Stock' : (avail <= getReorderPoint(f) ? '🟡 Low Buffer' : '🟢');

  return `📦 *TITAN OS | STOCK CHECK*\n──────────────────────────────\n🔧 *Material:* ${name}\n📂 *Category:* ${category}\n──────────────────────────────\n📊 *Available:* ${avail} ${unit} ${statusEmoji}\n📦 *On Hand:* ${qty} ${unit}\n🔒 *Committed:* ${committed} ${unit}\n──────────────────────────────\n_To adjust, voice: "Used 2 ${name}" or "Set ${name} to 10"_`;
}

async function parseLogisticsAdjustmentWithAI(config, rawText, availableItems, isEquipment, cachedSites = []) {
  const geminiEndpoint = config?.gemini?.endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent';
  const geminiKey = config?.gemini?.apiKey || process.env.GEMINI_API_KEY;

  if (!geminiKey) return null;

  // Unclipped full-ledger list (all 172+ SKUs or all Equipment assets) in compact form
  const listFormatted = availableItems.map((i) => {
    if (isEquipment) {
      return {
        id: i.id,
        name: i.fields?.['Asset Name'] || i.fields?.['Name'] || 'Equipment',
        loc: formatLinkedFieldDisplay(i.fields?.['Current Location'], cachedSites, ['Site Name', 'Name'], 'Yard')
      };
    }
    return {
      id: i.id,
      name: i.fields?.['Item Name'] || i.fields?.['Name'] || 'Item',
      cat: i.fields?.['Category'] || '',
      qty: getItemQty(i.fields)
    };
  });

  const schemaStr = isEquipment
    ? `{"intent": "QUERY" | "FILTER" | "ADJUST" | "GENERAL_SNAPSHOT" | "UNKNOWN", "record_id": "string or null (for single asset QUERY)", "filter_keyword": "string or null (for FILTER)", "matched_ids": ["string"], "adjustments": [{"record_id": "string", "asset_name": "string", "new_location": "string", "notes": "string"}]}`
    : `{"intent": "QUERY" | "FILTER" | "ADJUST" | "GENERAL_SNAPSHOT" | "UNKNOWN", "record_id": "string or null (for single SKU QUERY)", "filter_keyword": "string or null (for FILTER)", "matched_ids": ["string"], "adjustments": [{"record_id": "string", "item_name": "string", "adjustment_type": "SET" | "DEDUCT" | "RESTOCK", "quantity": number, "notes": "string"}]}`;

  const prompt = `You are the Titan OS Logistics Copilot.
User input: "${rawText}"
Active ${isEquipment ? 'Equipment' : 'Inventory'} Database (${listFormatted.length} records):
${JSON.stringify(listFormatted)}

RULES:
1. GENERAL_SNAPSHOT: If the user asks for their general inventory/equipment list (e.g. "Can I have my inventory list?", "Where is all my equipment?", "Show stock"), return intent "GENERAL_SNAPSHOT".
2. QUERY: If the user asks about ONE specific SKU or asset (e.g. "Where is the flatbed trailer?", "How many 12mm glass panes do we have?"), return intent "QUERY" and its exact "record_id".
3. FILTER: If the user asks to list a category or group (e.g. "Where are all the trailers?", "Show me all glass", "List all turf"), return intent "FILTER", set "filter_keyword", and populate "matched_ids" with all matching record IDs.
4. ADJUST: If the user reports counts, usage, restocks, or equipment relocations (SINGLE or MULTIPLE items in one voice note), return intent "ADJUST" and populate the "adjustments" array:
   ${isEquipment
     ? `- For each mentioned equipment asset, match its exact "record_id" and set "new_location" (e.g., "Austin", "Yard", "RCOR Court 1").`
     : `- Use "SET" for absolute on-hand counts ("We have 14 panes of glass", "Set blue turf to 6").\n   - Use "DEDUCT" for usage/consumption ("Used 4 tubs of adhesive").\n   - Use "RESTOCK" for additions/deliveries ("Received 20 bags of silica sand").`}
5. Only use exact "record_id" values from the database above. Never invent IDs.

Output STRICTLY JSON: ${schemaStr}`;

  const payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.0, responseMimeType: 'application/json' }
  };

  try {
    const res = await fetch(`${geminiEndpoint}?key=${geminiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const data = await res.json();
    const rawJSON = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJSON) return null;
    return JSON.parse(rawJSON.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
  } catch (err) {
    console.error('[Logistics AI Parse Error]:', err.message);
    return null;
  }
}

// ====================================================================
// 3. MASTER LOGISTICS ORCHESTRATOR (INVENTORY & EQUIPMENT)
// ====================================================================

async function handleSpokenLogisticsQuery(arg1, arg2, arg3, arg4, arg5, arg6, isEquipmentRequest = false) {
  let config, rawText, dispatchTarget, sendWhatsAppMessage, callerIdentity;

  if (typeof arg1 === 'object' && arg1 !== null && arg1.meta) {
    config = arg1;
    rawText = typeof arg2 === 'string' ? arg2 : '';
    dispatchTarget = arg3;
    sendWhatsAppMessage = arg4;
    callerIdentity = arg5;
  } else {
    dispatchTarget = String(arg1 || '');
    sendWhatsAppMessage = arg2;
    rawText = typeof arg3 === 'string' ? arg3 : '';
    config = {
      airtable: {
        endpoint: process.env.AIRTABLE_ENDPOINT || 'https://api.airtable.com/v0',
        baseId: process.env.AIRTABLE_BASE_ID || 'apppNFEBAt2iQLVEP',
        apiKey: process.env.AIRTABLE_API_KEY || process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN
      },
      gemini: {
        apiKey: process.env.GEMINI_API_KEY,
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent'
      }
    };
  }

  if (typeof sendWhatsAppMessage !== 'function') return;

  try {
    const cleanText = String(rawText || '').trim();
    const lText = cleanText.toLowerCase();

    const isEquipment = isEquipmentRequest || lText.includes('equip') || lText.includes('trailer') || lText.includes('mover') || lText.includes('forklift');
    const tableName = isEquipment ? 'Equipment' : 'Inventory';

    const records = await refreshLogisticsCache(config, tableName);
    const cachedSites = isEquipment ? await refreshLogisticsCache(config, 'Sites') : [];
    const cachedWorkers = isEquipment ? await refreshLogisticsCache(config, 'Workers') : [];

    // 1. Pure General Snapshot (slash commands or general list asks)
    const isPureGeneralQuery =
      !cleanText ||
      /^\/?(inv|inventory|stock|equipment)$/i.test(lText) ||
      /^(can i have |give me |show me |check |get |locate |where is )?(all )?(my |the )?(full )?(inventory|stock|equipment)( list| snapshot| report| locations?)?\??$/i.test(lText);

    if (isPureGeneralQuery) {
      const card = isEquipment ? buildEquipmentSnapshotCard(records, cachedSites) : buildInventorySnapshotCard(records);
      await sendWhatsAppMessage(config, dispatchTarget, card);
      return;
    }

    // 2. AI Evaluation across all cached records
    await sendWhatsAppMessage(config, dispatchTarget, `⏳ Reconciling ${tableName.toLowerCase()} ledger (${records.length} records)...`);
    const parsed = await parseLogisticsAdjustmentWithAI(config, cleanText, records, isEquipment, cachedSites);

    if (!parsed || parsed.intent === 'GENERAL_SNAPSHOT') {
      await sendWhatsAppMessage(config, dispatchTarget, isEquipment ? buildEquipmentSnapshotCard(records, cachedSites) : buildInventorySnapshotCard(records));
      return;
    }

    // 3. Category / Keyword Filter Branch
    if (parsed.intent === 'FILTER' && Array.isArray(parsed.matched_ids) && parsed.matched_ids.length > 0) {
      const idSet = new Set(parsed.matched_ids);
      const matchedRecords = records.filter((r) => idSet.has(r.id));
      await sendWhatsAppMessage(config, dispatchTarget, buildFilteredListCard(matchedRecords, parsed.filter_keyword || cleanText, isEquipment, cachedSites));
      return;
    }

    // 4. Targeted Single-Record Query Branch
    if (parsed.intent === 'QUERY' && parsed.record_id) {
      const targetRecord = records.find((r) => r.id === parsed.record_id);
      if (targetRecord) {
        await sendWhatsAppMessage(config, dispatchTarget, buildTargetedCard(targetRecord, isEquipment, cachedSites, cachedWorkers));
        return;
      }
    }

    const dateStamp = new Date().toLocaleDateString('en-CA');
    const actor = callerIdentity?.name || 'HQ';

    // 5. Execution Branch — Multi-Asset Equipment Relocation (with Linked Record Resolution)
    if (isEquipment) {
      const adjustments = Array.isArray(parsed.adjustments) && parsed.adjustments.length > 0
        ? parsed.adjustments
        : (parsed.record_id ? [{ record_id: parsed.record_id, asset_name: parsed.asset_name, new_location: parsed.new_location, notes: parsed.notes }] : []);

      if (parsed.intent !== 'ADJUST' || adjustments.length === 0) {
        await sendWhatsAppMessage(config, dispatchTarget, buildEquipmentSnapshotCard(records, cachedSites));
        return;
      }

      const updatedLines = [];
      const failedAssets = [];

      for (const adj of adjustments) {
        const targetRecord = records.find((r) => r.id === adj.record_id);
        if (!targetRecord) {
          failedAssets.push(adj.asset_name || adj.record_id || 'Unknown Asset');
          continue;
        }

        const newLoc = String(adj.new_location || 'Yard').trim();
        const assetName = targetRecord.fields?.['Asset Name'] || targetRecord.fields?.['Name'] || adj.asset_name || 'Equipment';
        const patchPayload = {
          'Current Location': newLoc,
          'Last Updated By': actor,
          'Last Note': `[RELOCATED] Moved to ${newLoc} by ${actor} on ${dateStamp}${adj.notes ? ` — ${adj.notes}` : ''}`
        };

        const updated = await writeAirtableLogistics(config, 'Equipment', targetRecord.id, patchPayload);
        if (updated) {
          updatedLines.push(`• *${assetName}:* 📍 ${newLoc}`);
        } else {
          failedAssets.push(assetName);
        }
      }

      if (updatedLines.length > 0) {
        await refreshLogisticsCache(config, 'Equipment', true);
        let confirmCard =
          `🚜 *TITAN OS | EQUIPMENT UPDATED (${updatedLines.length} Asset${updatedLines.length > 1 ? 's' : ''})*\n` +
          `──────────────────────────────\n` +
          `👤 *Operative:* ${actor}\n` +
          `${updatedLines.join('\n')}\n` +
          `──────────────────────────────\n` +
          `✅ Master equipment ledger synced.`;

        if (failedAssets.length > 0) {
          confirmCard += `\n⚠️ *Could not update:* ${failedAssets.join(', ')}`;
        }
        await sendWhatsAppMessage(config, dispatchTarget, confirmCard);
      } else {
        await sendWhatsAppMessage(config, dispatchTarget, `❌ Failed to update equipment records in Airtable.`);
      }
      return;
    }

    // 6. Execution Branch — Multi-SKU Inventory Batching (SET / DEDUCT / RESTOCK + Reorder Alerts)
    const adjustments = Array.isArray(parsed.adjustments) && parsed.adjustments.length > 0
      ? parsed.adjustments
      : (parsed.record_id && parsed.quantity !== null && parsed.quantity !== undefined ? [parsed] : []);

    if (parsed.intent !== 'ADJUST' || adjustments.length === 0) {
      await sendWhatsAppMessage(config, dispatchTarget, buildInventorySnapshotCard(records));
      return;
    }

    const updatedLines = [];
    const reorderAlerts = [];
    const failedItems = [];

    for (const adj of adjustments) {
      const targetRecord = records.find((r) => r.id === adj.record_id);
      if (!targetRecord) {
        failedItems.push(adj.item_name || adj.record_id || 'Unknown SKU');
        continue;
      }

      const fields = targetRecord.fields || {};
      const qtyFieldName = resolveQtyFieldName(fields);
      const currentQty = getItemQty(fields);
      const rawQty = Number(adj.quantity);
      if (isNaN(rawQty)) {
        failedItems.push(fields['Item Name'] || adj.item_name || 'Item');
        continue;
      }

      const mode = String(adj.adjustment_type || 'SET').toUpperCase();
      let newQty = currentQty;
      let actionLabel = '';

      if (mode === 'SET') {
        newQty = Math.max(0, rawQty);
        actionLabel = `Set → *${newQty}* (was ${currentQty})`;
      } else if (mode === 'DEDUCT') {
        const delta = Math.abs(rawQty);
        newQty = Math.max(0, currentQty - delta);
        actionLabel = `-${delta} → *${newQty}*`;
      } else {
        const delta = Math.abs(rawQty);
        newQty = currentQty + delta;
        actionLabel = `+${delta} → *${newQty}*`;
      }

      const patchPayload = { [qtyFieldName]: newQty };
      if ('Notes' in fields) {
        patchPayload['Notes'] = `[${mode}] ${actor} on ${dateStamp}: ${adj.notes || cleanText}`.slice(0, 500);
      }

      const updated = await writeAirtableLogistics(config, 'Inventory', targetRecord.id, patchPayload);
      const unit = fields['Unit'] || 'units';
      const itemName = fields['Item Name'] || fields['Name'] || adj.item_name || 'Material';

      if (updated) {
        updatedLines.push(`• *${itemName}:* ${actionLabel} ${unit}`);
        const reorderPt = getReorderPoint(fields);
        if (newQty <= reorderPt) {
          const alertLabel = newQty <= 0 ? `🔴 ${itemName} (OUT OF STOCK)` : `🟡 ${itemName} (${newQty} left, min ${reorderPt})`;
          reorderAlerts.push(alertLabel);
          logLowStockToDarkMatter(config, itemName, newQty, reorderPt, actor, cleanText).catch(() => {});
        }
      } else {
        failedItems.push(itemName);
      }
    }

    if (updatedLines.length > 0) {
      await refreshLogisticsCache(config, 'Inventory', true);
      let confirmCard =
        `📦 *TITAN OS | INVENTORY UPDATED (${updatedLines.length} SKU${updatedLines.length > 1 ? 's' : ''})*\n` +
        `──────────────────────────────\n` +
        `👤 *Operative:* ${actor}\n` +
        `${updatedLines.join('\n')}\n` +
        `──────────────────────────────\n` +
        `✅ Master stock ledger synced.`;

      if (reorderAlerts.length > 0) {
        confirmCard += `\n\n🚨 *REORDER ALERTS:*\n${reorderAlerts.map((a) => `• ${a}`).join('\n')}`;
      }
      if (failedItems.length > 0) {
        confirmCard += `\n⚠️ *Could not update:* ${failedItems.join(', ')}`;
      }
      await sendWhatsAppMessage(config, dispatchTarget, confirmCard);
    } else {
      await sendWhatsAppMessage(config, dispatchTarget, `❌ Failed to reconcile inventory updates in Airtable.`);
    }
  } catch (err) {
    console.error(`[Logistics Orchestrator Error]:`, err);
    await sendWhatsAppMessage(config, dispatchTarget, `⚠️ Logistics Engine error: ${err.message}`);
  }
}

// ====================================================================
// 4. IDEMPOTENT MILESTONE BOM DEPLETION (GATES 2, 5, 7)
// ====================================================================

const GATE_BOM_MAP = {
  2: { label: 'Steel Frame', matchRegex: /steel\s*(frame|kit|structure)/i, qtyPerCourt: 1 },
  5: { label: 'Tempered Glass', matchRegex: /12mm.*glass|tempered.*glass|glass\s*kit/i, qtyPerCourt: 1 },
  7: { label: 'Artificial Turf', matchRegex: /turf\s*(roll|kit|carpet)|mondo/i, qtyPerCourt: 1 }
};

async function processMilestoneBOMDeduction(config, site, gateNumber) {
  try {
    if (!site || !site.id || !GATE_BOM_MAP[gateNumber]) return false;

    const dedupKey = `${site.id}_gate_${gateNumber}`;
    if (processedBomGates.has(dedupKey)) return false;

    // Cross-restart idempotency check via Sites 'Last Note'
    const lastNote = String(site.fields?.['Last Note'] || '');
    if (lastNote.includes(`[BOM_G${gateNumber}]`)) {
      processedBomGates.add(dedupKey);
      return false;
    }

    const bomSpec = GATE_BOM_MAP[gateNumber];
    const items = await refreshLogisticsCache(config, 'Inventory');
    if (!items || items.length === 0) return false;

    const matchedSku = items.find((i) => {
      const name = String(i.fields?.['Item Name'] || i.fields?.['Name'] || '');
      const cat = String(i.fields?.['Category'] || '');
      return bomSpec.matchRegex.test(name) || bomSpec.matchRegex.test(cat);
    });

    if (!matchedSku) {
      console.log(`[BOM Engine] No matching Inventory SKU for Gate ${gateNumber} (${bomSpec.label}). Skipping.`);
      processedBomGates.add(dedupKey);
      return false;
    }

    const fields = matchedSku.fields || {};
    const qtyFieldName = resolveQtyFieldName(fields);
    const currentQty = getItemQty(fields);
    const newQty = Math.max(0, currentQty - bomSpec.qtyPerCourt);
    const siteName = site.fields?.['Site Name'] || site.id;
    const itemName = fields['Item Name'] || fields['Name'] || bomSpec.label;

    const patchPayload = { [qtyFieldName]: newQty };
    if ('Notes' in fields) {
      patchPayload['Notes'] = `[BOM_G${gateNumber}] Auto-deducted -${bomSpec.qtyPerCourt} for ${siteName} on ${new Date().toLocaleDateString('en-CA')}`;
    }

    const updated = await writeAirtableLogistics(config, 'Inventory', matchedSku.id, patchPayload);
    if (updated) {
      processedBomGates.add(dedupKey);
      await refreshLogisticsCache(config, 'Inventory', true);
      console.log(`[BOM Engine] ✅ Gate ${gateNumber} depleted "${itemName}" (${currentQty} -> ${newQty}) for ${siteName}.`);

      const reorderPt = getReorderPoint(fields);
      if (newQty <= reorderPt) {
        logLowStockToDarkMatter(config, itemName, newQty, reorderPt, 'BOM Engine', `Gate ${gateNumber} passed at ${siteName}`).catch(() => {});
      }
      return true;
    }
    return false;
  } catch (err) {
    console.warn(`[BOM Engine Warning] Gate ${gateNumber} deduction skipped:`, err.message);
    return false;
  }
}

module.exports = {
  refreshInventoryCache: (c, f) => refreshLogisticsCache(c, 'Inventory', f),
  handleSpokenInventorySnapshot: (c, r, d, s, i) => handleSpokenLogisticsQuery(c, r, d, s, i, null, false),
  handleSpokenInventoryUpdate: (c, r, d, s, i) => handleSpokenLogisticsQuery(c, r, d, s, i, null, false),
  handleSpokenEquipmentQuery: (c, r, d, s, i) => handleSpokenLogisticsQuery(c, r, d, s, i, null, true),
  handleSpokenEquipmentUpdate: (c, r, d, s, i) => handleSpokenLogisticsQuery(c, r, d, s, i, null, true),
  processMilestoneBOMDeduction
};
