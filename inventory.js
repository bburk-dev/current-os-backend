/**
- TITAN OS V6.1.2 — SUPPLY CHAIN & LOGISTICS ORCHESTRATOR
- Module: inventory.js
- Purpose: Full-Ledger (Unclipped 172+ SKU) AI Extraction, Multi-SKU Voice
-          Batching (SET / DEDUCT / RESTOCK), Actionable Low-Stock Snapshot,
-          Zero-UI Voice-to-Stock Ledger for Inventory & Equipment, Idempotent
-          Milestone BOM Depletion (Gates 2 Steel, 5 Glass, 7 Turf), Multi-Page
-          Airtable Pagination, 422 Auto-Healer, and Polymorphic Dispatch.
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

// In-memory Cache-Aside Storage for dual ledgers & BOM idempotency guard
let inventoryCache = [];
let equipmentCache = [];
let lastInventoryFetch = 0;
let lastEquipmentFetch = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute TTL
const processedBomGates = new Set(); // Key: `${siteId}_gate_${gateNumber}`

// ====================================================================
// 1. LOGISTICS CACHE HYDRATION & MULTI-PAGE AIRTABLE TRANSPORT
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

async function refreshLogisticsCache(config, tableName, force = false) {
  const now = Date.now();
  const isInventory = tableName === 'Inventory';

  if (!force) {
    if (isInventory && inventoryCache.length > 0 && (now - lastInventoryFetch < CACHE_TTL_MS)) return inventoryCache;
    if (!isInventory && equipmentCache.length > 0 && (now - lastEquipmentFetch < CACHE_TTL_MS)) return equipmentCache;
  }

  const endpoint = config?.airtable?.endpoint || process.env.AIRTABLE_ENDPOINT || 'https://api.airtable.com/v0';
  const baseId = config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || 'apppNFEBAt2iQLVEP';
  const apiKey = config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;

  if (!apiKey) {
    console.warn(`[Logistics Engine] Airtable API credentials missing for ${tableName}.`);
    return isInventory ? inventoryCache : equipmentCache;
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

    if (isInventory) {
      inventoryCache = allRecords;
      lastInventoryFetch = now;
    } else {
      equipmentCache = allRecords;
      lastEquipmentFetch = now;
    }

    console.log(`[Logistics Engine] Successfully cached ${allRecords.length} items from ${tableName} into RAM`);
    return allRecords;
  } catch (err) {
    console.error(`❌ [Logistics Engine] Failed to cache ${tableName}:`, err.message);
    return isInventory ? inventoryCache : equipmentCache;
  }
}

async function writeAirtableLogistics(config, tableName, recordId, fields) {
  const endpoint = config?.airtable?.endpoint || process.env.AIRTABLE_ENDPOINT || 'https://api.airtable.com/v0';
  const baseId = config?.airtable?.baseId || process.env.AIRTABLE_BASE_ID || 'apppNFEBAt2iQLVEP';
  const apiKey = config?.airtable?.apiKey || process.env.AIRTABLE_API_KEY || process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;

  const url = `${endpoint}/${baseId}/${encodeURIComponent(tableName)}/${recordId}`;
  let currentPayload = { fields: { ...fields } };

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (Object.keys(currentPayload.fields).length === 0) return null;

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
      const errMsg = errData?.error?.message || '';

      if (res.status === 422) {
        const match = errMsg.match(/field\s*["'\\]+([^"'\\]+)["'\\]+/i) || errMsg.match(/Unknown field name\s*["'\\]+([^"'\\]+)["'\\]+/i);
        if (match && match[1]) {
          const badField = match[1];
          console.warn(`[Logistics Auto-Healer] Dropping incompatible field: "${badField}" from ${tableName}`);
          delete currentPayload.fields[badField];
          continue;
        }
      }

      throw new Error(`Airtable write rejected (${res.status}): ${errMsg}`);
    } catch (err) {
      if (attempt === 2) {
        console.error(`[Logistics Write Error on ${tableName}]:`, err.message);
        return null;
      }
    }
  }
  return null;
}

// ====================================================================
// 2. CONVERSATIONAL LEDGER CARDS & UNCLIPPED MULTI-SKU GEMINI PARSER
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

  const outOfStock = items.filter(i => {
    const qty = getItemQty(i.fields);
    const committed = Number(i.fields?.['Committed'] ?? 0);
    return (qty - committed) <= 0;
  });

  const lowStock = items.filter(i => {
    const qty = getItemQty(i.fields);
    const committed = Number(i.fields?.['Committed'] ?? 0);
    const avail = qty - committed;
    const reorderPt = Number(i.fields?.['Reorder Point'] ?? i.fields?.['Min Stock'] ?? 2);
    return avail > 0 && avail <= reorderPt;
  });

  const turf = items.filter(i => /turf/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const glass = items.filter(i => /glass/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const steel = items.filter(i => /steel|mesh|frame|entrance/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const lights = items.filter(i => /light|led/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));
  const consumables = items.filter(i => /consumable|fastener|hardware|adhesive|glue|sand|silicone/i.test(i.fields?.['Category'] || i.fields?.['Item Name'] || ''));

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

  card += `──────────────────────────────\n_Ask for any SKU, or voice yard counts: "We have 14 panes of 12mm glass and 6 rolls of blue turf"_`;
  return card.trim();
}

function buildEquipmentSnapshotCard(equipment) {
  if (!equipment || equipment.length === 0) {
    return `🚜 *TITAN OS | FLEET EQUIPMENT*\n──────────────────────────────\nNo equipment records located in the master ledger.`;
  }

  const formatLine = (rec) => {
    const f = rec.fields || {};
    const name = f['Asset Name'] || f['Name'] || 'Equipment';
    const loc = f['Current Location'] || 'Yard (Unassigned)';
    return `• *${name}:* ${loc}`;
  };

  const trailers = equipment.filter(e => /trailer/i.test(e.fields?.['Asset Name'] || ''));
  const lifts = equipment.filter(e => /glass mover|lift|forklift/i.test(e.fields?.['Asset Name'] || ''));
  const other = equipment.filter(e => !trailers.includes(e) && !lifts.includes(e));

  let card = `🚜 *TITAN OS | EQUIPMENT TRACKER (${equipment.length} Assets)*\n──────────────────────────────\n`;

  if (trailers.length > 0) {
    card += `🚛 *Trailers & Transport:*\n${trailers.map(formatLine).join('\n')}\n\n`;
  }
  if (lifts.length > 0) {
    card += `🏗️ *Lifts & Heavy Machinery:*\n${lifts.map(formatLine).join('\n')}\n\n`;
  }
  if (other.length > 0) {
    card += `🔧 *Other Fleet Assets:*\n${other.slice(0, 6).map(formatLine).join('\n')}\n\n`;
  }

  card += `──────────────────────────────\n_To update, voice: "Move the flatbed trailer to RCOR Court 1"_`;
  return card.trim();
}

function buildTargetedCard(record, isEquipment) {
  const f = record.fields || {};
  const name = isEquipment ? (f['Asset Name'] || f['Name'] || 'Equipment') : (f['Item Name'] || f['Name'] || 'Material');

  if (isEquipment) {
    const loc = f['Current Location'] || 'Yard (Unassigned)';
    const lastNote = f['Last Note'] || 'No recent notes.';
    return `🚜 *TITAN OS | ASSET TRACKER*\n──────────────────────────────\n🔧 *Asset:* ${name}\n📍 *Current Location:* ${loc}\n📝 *Status:* ${lastNote}\n──────────────────────────────\n_To relocate, voice: "Move ${name} to [Site]"_`;
  }

  const qty = getItemQty(f);
  const committed = Number(f['Committed'] ?? 0);
  const avail = Math.max(0, qty - committed);
  const unit = f['Unit'] || 'units';
  const category = f['Category'] || 'General';
  const statusEmoji = avail <= 0 ? '🔴 Out of Stock' : (avail <= 2 ? '🟡 Low Buffer' : '🟢');

  return `📦 *TITAN OS | STOCK CHECK*\n──────────────────────────────\n🔧 *Material:* ${name}\n📂 *Category:* ${category}\n──────────────────────────────\n📊 *Available:* ${avail} ${unit} ${statusEmoji}\n📦 *On Hand:* ${qty} ${unit}\n🔒 *Committed:* ${committed} ${unit}\n──────────────────────────────\n_To adjust, voice: "Used 2 ${name}" or "Set ${name} to 10"_`;
}

async function parseLogisticsAdjustmentWithAI(config, rawText, availableItems, isEquipment) {
  const geminiEndpoint = config?.gemini?.endpoint || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent';
  const geminiKey = config?.gemini?.apiKey || process.env.GEMINI_API_KEY;

  if (!geminiKey) return null;

  // V6.1.2: Unclipped full-ledger list (all 172+ SKUs) in compact form for Gemini 2.5 Pro
  const listFormatted = availableItems.map(i => {
    if (isEquipment) {
      return {
        id: i.id,
        name: i.fields?.['Asset Name'] || i.fields?.['Name'] || 'Equipment',
        loc: i.fields?.['Current Location'] || 'Yard'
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
    ? `{"intent": "QUERY" | "ADJUST" | "GENERAL_SNAPSHOT" | "UNKNOWN", "record_id": "string or null", "asset_name": "string or null", "new_location": "string or null", "notes": "string or null"}`
    : `{"intent": "QUERY" | "ADJUST" | "GENERAL_SNAPSHOT" | "UNKNOWN", "record_id": "string or null (for single SKU QUERY)", "adjustments": [{"record_id": "string", "item_name": "string", "adjustment_type": "SET" | "DEDUCT" | "RESTOCK", "quantity": number, "notes": "string"}]}`;

  const prompt = `You are the Titan OS Logistics Copilot.
User input: "${rawText}"
Active ${isEquipment ? 'Equipment' : 'Inventory'} Database (${listFormatted.length} records):
${JSON.stringify(listFormatted)}

RULES:
1. If the user asks for their general inventory/equipment list (e.g. "Can I have my inventory list?", "Show stock", "Check inventory"), return intent "GENERAL_SNAPSHOT".
2. If the user asks about a specific SKU or asset (e.g. "How many glass panes do we have?", "Where is the glass mover?"), return intent "QUERY" and its exact "record_id".
3. If the user reports yard counts, deliveries, or usage (single or multiple items in one message), return intent "ADJUST" and populate the "adjustments" array:
   - Use "SET" when stating an absolute on-hand count (e.g. "We have 14 panes of glass", "Set blue turf to 6").
   - Use "DEDUCT" when reporting usage/consumption (e.g. "Used 4 tubs of adhesive").
   - Use "RESTOCK" when adding/receiving stock (e.g. "Received 20 bags of silica sand").
4. Only use exact "record_id" values from the database above. Never invent IDs.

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

    // 1. Pure General Snapshot (slash commands or general "inventory list" voice asks)
    const isPureGeneralQuery =
      !cleanText ||
      /^\/?(inv|inventory|stock|equipment)$/i.test(lText) ||
      /^(can i have |give me |show me |check |get )?(my |the )?(full )?(inventory|stock|equipment)( list| snapshot| report)?\??$/i.test(lText);

    if (isPureGeneralQuery) {
      const card = isEquipment ? buildEquipmentSnapshotCard(records) : buildInventorySnapshotCard(records);
      await sendWhatsAppMessage(config, dispatchTarget, card);
      return;
    }

    // 2. AI Evaluation across all cached records
    await sendWhatsAppMessage(config, dispatchTarget, `⏳ Reconciling ${tableName.toLowerCase()} ledger (${records.length} records)...`);
    const parsed = await parseLogisticsAdjustmentWithAI(config, cleanText, records, isEquipment);

    if (!parsed || parsed.intent === 'GENERAL_SNAPSHOT') {
      await sendWhatsAppMessage(config, dispatchTarget, isEquipment ? buildEquipmentSnapshotCard(records) : buildInventorySnapshotCard(records));
      return;
    }

    // 3. Targeted Single-Record Query Branch
    if (parsed.intent === 'QUERY' && parsed.record_id) {
      const targetRecord = records.find(r => r.id === parsed.record_id);
      if (targetRecord) {
        await sendWhatsAppMessage(config, dispatchTarget, buildTargetedCard(targetRecord, isEquipment));
        return;
      }
    }

    // 4. Execution Branch — Equipment Relocation
    if (isEquipment) {
      if (parsed.intent !== 'ADJUST' || !parsed.record_id) {
        await sendWhatsAppMessage(config, dispatchTarget, buildEquipmentSnapshotCard(records));
        return;
      }

      const targetRecord = records.find(r => r.id === parsed.record_id);
      if (!targetRecord) {
        await sendWhatsAppMessage(config, dispatchTarget, `⚠️ Asset "${parsed.asset_name || 'Item'}" could not be reconciled in Airtable.`);
        return;
      }

      const newLoc = parsed.new_location || 'Yard';
      const patchPayload = {
        'Current Location': newLoc,
        'Last Note': `[RELOCATED] Moved to ${newLoc} by ${callerIdentity?.name || 'Operative'} on ${new Date().toLocaleDateString('en-CA')}`
      };

      const updated = await writeAirtableLogistics(config, tableName, targetRecord.id, patchPayload);
      if (updated) {
        await refreshLogisticsCache(config, tableName, true);
        const confirmCard =
          `🚜 *TITAN OS | EQUIPMENT MOVED*\n` +
          `──────────────────────────────\n` +
          `👤 *Operative:* ${callerIdentity?.name || 'HQ'}\n` +
          `🔧 *Asset:* ${targetRecord.fields['Asset Name'] || targetRecord.fields['Name']}\n` +
          `📍 *New Location:* ${newLoc}\n` +
          `──────────────────────────────\n` +
          `✅ Master equipment ledger updated.`;
        await sendWhatsAppMessage(config, dispatchTarget, confirmCard);
      } else {
        await sendWhatsAppMessage(config, dispatchTarget, `❌ Failed to update equipment record in Airtable.`);
      }
      return;
    }

    // 5. Execution Branch — Multi-SKU Inventory Batching (SET / DEDUCT / RESTOCK)
    const adjustments = Array.isArray(parsed.adjustments) && parsed.adjustments.length > 0
      ? parsed.adjustments
      : (parsed.record_id && parsed.quantity !== null && parsed.quantity !== undefined ? [parsed] : []);

    if (parsed.intent !== 'ADJUST' || adjustments.length === 0) {
      await sendWhatsAppMessage(config, dispatchTarget, buildInventorySnapshotCard(records));
      return;
    }

    const updatedLines = [];
    const failedItems = [];
    const dateStamp = new Date().toLocaleDateString('en-CA');
    const actor = callerIdentity?.name || 'HQ';

    for (const adj of adjustments) {
      const targetRecord = records.find(r => r.id === adj.record_id);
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

    const matchedSku = items.find(i => {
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

    const patchPayload = { [qtyFieldName]: newQty };
    if ('Notes' in fields) {
      patchPayload['Notes'] = `[BOM_G${gateNumber}] Auto-deducted -${bomSpec.qtyPerCourt} for ${siteName} on ${new Date().toLocaleDateString('en-CA')}`;
    }

    const updated = await writeAirtableLogistics(config, 'Inventory', matchedSku.id, patchPayload);
    if (updated) {
      processedBomGates.add(dedupKey);
      await refreshLogisticsCache(config, 'Inventory', true);
      console.log(`[BOM Engine] ✅ Gate ${gateNumber} depleted "${fields['Item Name'] || bomSpec.label}" (${currentQty} -> ${newQty}) for ${siteName}.`);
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
