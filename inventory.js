// === START OF METRICS.JS (1 OF 1) ===
/**
 * TITAN OS V6.5.7 — OPERATIONAL TELEMETRY, TITAN LEVERAGE METRICS & ZERO-LLM /CLINIC ENGINE
 * Module: metrics.js
 * Purpose: Grounded tracking of empirical Zero-UI WhatsApp system activity,
 *          defensible Titan Leverage Metrics (Readiness Checks Executed, Remote
 *          Audits Completed, Partner Installations Supervised, Likely Site Visits
 *          Avoided, and Administrative Hours Eliminated), and Trailing 7-Day
 *          Zero-LLM "Titan Clinic Core" operational health counters (QBO sync skips,
 *          faded $0.00 OCR slips, unmapped shop voice phrases, <3-pin held payouts,
 *          wrong-court sweep relocations, Gemini Pro->Flash circuit-breaker failovers,
 *          Airtable HTTP 422 auto-drops, cold 24h template rescues, billable site
 *          variances, and a dormant Phase 2 iNOC Meet slot).
 */

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CLINIC_RING_EVENTS = 1500;

function getTorontoMetricsTimestamp(epochMs = Date.now()) {
  try {
    return new Date(epochMs).toLocaleString('en-CA', {
      timeZone: 'America/Toronto',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace(',', '');
  } catch (e) {
    return new Date(epochMs).toISOString().slice(0, 16).replace('T', ' ');
  }
}

const telemetry = {
  bootTime: Date.now(),
  bootIso: new Date().toISOString(),
  bootToronto: getTorontoMetricsTimestamp(),
  voice_commands: 0,
  messages_processed: 0,
  photos_processed: 0,
  estimates_generated: 0,
  invoices_generated: 0,
  admin_hours_eliminated: 0, // Incremented directly by finance.js on QBO Bills, Receipts, Rent Vouchers, Estimates & Invoices
  payroll_vouchers_issued: 0,
  receipts_triaged: 0,
  oracle_queries: 0,
  sites_updated: 0,
  database_mutations: 0,
  readiness_checks: 0,
  remote_audits_completed: 0,
  partner_installations_supervised: 0,
  logistics_dispatches: 0,
  inventory_queries: 0,
  equipment_updates: 0,
  // V6.5.7 Titan Clinic Core & Additive Margin Counters
  qbo_sync_skips: 0,
  thermal_fade_zero_ocr: 0,
  unmapped_shop_skus: 0,
  held_payouts_under_3_pins: 0,
  wrong_court_relocations: 0,
  gemini_flash_failovers: 0,
  http_422_auto_drops: 0,
  cold_template_rescues: 0,
  billable_site_variances: 0,
  oracle_knowledge_gaps: 0,
  // Dormant Phase 2 slot (auto-lights up once inocMeet.js is activated)
  inoc_calls_handled: 0
};

const CLINIC_TRACKED_KEYS = new Set([
  'qbo_sync_skips',
  'thermal_fade_zero_ocr',
  'unmapped_shop_skus',
  'held_payouts_under_3_pins',
  'wrong_court_relocations',
  'gemini_flash_failovers',
  'http_422_auto_drops',
  'cold_template_rescues',
  'billable_site_variances',
  'oracle_knowledge_gaps',
  'inoc_calls_handled'
]);

const CLINIC_KEY_ALIASES = {
  http422AutoDrops: 'http_422_auto_drops',
  airtable_422_drops: 'http_422_auto_drops',
  geminiFlashFailovers: 'gemini_flash_failovers',
  pro_to_flash_failovers: 'gemini_flash_failovers',
  coldTemplateRescues: 'cold_template_rescues',
  wrongCourtRelocations: 'wrong_court_relocations',
  qboSyncSkips: 'qbo_sync_skips',
  unmappedShopSkus: 'unmapped_shop_skus',
  thermalFadeZeroOcr: 'thermal_fade_zero_ocr',
  heldPayoutsUnder3Pins: 'held_payouts_under_3_pins',
  billableSiteVariances: 'billable_site_variances',
  oracleKnowledgeGaps: 'oracle_knowledge_gaps',
  inocCallsHandled: 'inoc_calls_handled'
};

const customTelemetryCounters = Object.create(null);
const clinicEventRingBuffer = []; // [{ ts, key, count, detail }]

const MINUTES_SAVED_PER_STANDARD_ACTION = 15;
const MINUTES_SAVED_PER_FINANCE_QBO_ACTION = 20;
const AUDITS_PER_LIKELY_VISIT = 3;

function pruneClinicRingBuffer(cutoffMs = Date.now() - SEVEN_DAYS_MS) {
  while (clinicEventRingBuffer.length > 0 && clinicEventRingBuffer[0].ts < cutoffMs) {
    clinicEventRingBuffer.shift();
  }
  while (clinicEventRingBuffer.length > MAX_CLINIC_RING_EVENTS) {
    clinicEventRingBuffer.shift();
  }
}

function normalizeMetricKey(rawName) {
  const trimmed = String(rawName || '').trim();
  if (!trimmed) return '';
  return CLINIC_KEY_ALIASES[trimmed] || trimmed;
}

function pushClinicRingEntry(canonicalKey, safeDelta = 1, detail = '') {
  if (!CLINIC_TRACKED_KEYS.has(canonicalKey) || safeDelta <= 0) return;
  const now = Date.now();
  pruneClinicRingBuffer(now - SEVEN_DAYS_MS);
  clinicEventRingBuffer.push({
    ts: now,
    key: canonicalKey,
    count: safeDelta,
    detail: detail ? String(detail).replace(/\s+/g, ' ').trim().slice(0, 140) : ''
  });
}

function incrementMetric(metricName, count = 1, detail = '') {
  try {
    const key = normalizeMetricKey(metricName);
    if (!key) return;
    const delta = Number(count);
    const safeDelta = Number.isFinite(delta) ? delta : 1;

    if (Object.prototype.hasOwnProperty.call(telemetry, key) && typeof telemetry[key] === 'number') {
      telemetry[key] += safeDelta;
    } else {
      customTelemetryCounters[key] = (customTelemetryCounters[key] || 0) + safeDelta;
    }

    if (CLINIC_TRACKED_KEYS.has(key)) {
      pushClinicRingEntry(key, safeDelta, detail);
    }
  } catch (err) {
    console.warn('[Metrics Increment Warning]:', err.message);
  }
}

/**
 * Explicit Zero-LLM Clinic Event Recorder (`recordClinicEvent`):
 * Increments both the cumulative session counter and the 7-day rolling clinic buffer
 * with an optional diagnostic breadcrumb (e.g. dropped HTTP 422 column name or QBO error code).
 */
function recordClinicEvent(category, detail = '', count = 1) {
  incrementMetric(category, count, detail);
}

/**
 * Returns trailing N-day (default 7d) operational clinic counts and recent diagnostic notes
 * for Monday 7:00 AM EST `/clinic` digest with zero LLM calls.
 */
function getClinic7dSnapshot(windowDays = 7) {
  const safeDays = Math.max(1, Number(windowDays) || 7);
  const cutoffMs = Date.now() - (safeDays * 24 * 60 * 60 * 1000);
  pruneClinicRingBuffer(Date.now() - SEVEN_DAYS_MS);

  const counts = {};
  const recentDetails = {};
  for (const k of CLINIC_TRACKED_KEYS) {
    counts[k] = 0;
    recentDetails[k] = [];
  }

  for (const ev of clinicEventRingBuffer) {
    if (ev.ts < cutoffMs) continue;
    counts[ev.key] = (counts[ev.key] || 0) + (Number(ev.count) || 1);
    if (ev.detail && recentDetails[ev.key].length < 5 && !recentDetails[ev.key].includes(ev.detail)) {
      recentDetails[ev.key].push(ev.detail);
    }
  }

  return {
    windowDays: safeDays,
    bootToronto: telemetry.bootToronto,
    uptimeHours: Number(((Date.now() - telemetry.bootTime) / (1000 * 60 * 60)).toFixed(1)),
    counts,
    recentDetails,
    phase2InocActive: counts.inoc_calls_handled > 0 || telemetry.inoc_calls_handled > 0
  };
}

function formatClinicTelemetryBlock(windowDays = 7) {
  const cSnap = getClinic7dSnapshot(windowDays);
  const c = cSnap.counts;
  const lines = [
    `🩺 *Runtime Clinic Counters (Trailing ${cSnap.windowDays}d RAM Window):*`,
    `• Gemini Pro→Flash Failovers: *${c.gemini_flash_failovers}*`,
    `• Cold 24h Window Template Rescues: *${c.cold_template_rescues}*`,
    `• Airtable HTTP 422 Field Auto-Drops: *${c.http_422_auto_drops}*` +
      (cSnap.recentDetails.http_422_auto_drops.length > 0 ? ` _(${cSnap.recentDetails.http_422_auto_drops.join('; ')})_` : ''),
    `• Wrong-Court Sweep Relocations: *${c.wrong_court_relocations}*`,
    `• Unmapped Shop Voice Phrases: *${c.unmapped_shop_skus}*`,
    `• Billable Site Variances Captured: *${c.billable_site_variances}*`,
    `• Oracle Blueprint Gaps Logged: *${c.oracle_knowledge_gaps}*`
  ];

  // Dormant Phase 2 slot auto-lights up only once iNOC Meet calls are recorded
  if (cSnap.phase2InocActive) {
    lines.push(`• 📹 Phase 2 iNOC Video Calls Handled: *${c.inoc_calls_handled}*`);
  }

  return lines.join('\n');
}

function getTelemetrySnapshot() {
  const standardActionCount =
    telemetry.oracle_queries +
    telemetry.sites_updated +
    telemetry.logistics_dispatches +
    telemetry.inventory_queries +
    telemetry.equipment_updates;

  // Avoid double-counting estimates/invoices since finance.js increments both estimates_generated/invoices_generated AND admin_hours_eliminated
  const netFinanceActions = Math.max(
    telemetry.admin_hours_eliminated,
    telemetry.estimates_generated + telemetry.invoices_generated + telemetry.payroll_vouchers_issued + telemetry.receipts_triaged
  );

  const adminHoursSaved = Number((
    ((standardActionCount * MINUTES_SAVED_PER_STANDARD_ACTION) +
     (netFinanceActions * MINUTES_SAVED_PER_FINANCE_QBO_ACTION)) / 60
  ).toFixed(1));

  const likelyVisitsAvoided = Math.floor(
    (telemetry.remote_audits_completed + telemetry.readiness_checks + telemetry.partner_installations_supervised) /
    AUDITS_PER_LIKELY_VISIT
  );

  const uptimeHours = Number(((Date.now() - telemetry.bootTime) / (1000 * 60 * 60)).toFixed(1));
  const clinic7d = getClinic7dSnapshot(7);

  return {
    ...telemetry,
    customCounters: { ...customTelemetryCounters },
    clinic7d,
    computed: {
      netFinanceActions,
      adminHoursSaved,
      likelyVisitsAvoided,
      uptimeHours
    }
  };
}

function getTelemetryReport() {
  const snap = getTelemetrySnapshot();
  const c = snap.computed;
  const cl = snap.clinic7d.counts;

  const inocLine = snap.clinic7d.phase2InocActive
    ? `\n• iNOC Video Calls Supervised: ${cl.inoc_calls_handled}`
    : '';

  return (
    `📊 *TITAN OS V6.5.7 | OPERATIONAL TELEMETRY*\n` +
    `──────────────────────────────\n` +
    `*Empirical Field Telemetry*\n` +
    `• Remote Audits Completed: ${snap.remote_audits_completed}\n` +
    `• Readiness Checks Executed: ${snap.readiness_checks}\n` +
    `• Partner Installs Supervised: ${snap.partner_installations_supervised}${inocLine}\n` +
    `• Technical Oracle Lookups: ${snap.oracle_queries}\n` +
    `• Media Sweeps Ingested: ${snap.photos_processed}\n` +
    `• Voice Directives Executed: ${snap.voice_commands}\n` +
    `──────────────────────────────\n` +
    `*Commercial, QBO Finance & Logistics*\n` +
    `• Automated QBO / PDF Finance Actions: ${c.netFinanceActions}\n` +
    `• Estimates & Change-Orders Drafted: ${snap.estimates_generated}\n` +
    `• Customer Invoices & Draws Sealed: ${snap.invoices_generated}\n` +
    `• Billable Site Variances Captured: ${snap.billable_site_variances}\n` +
    `• Field Logistics Dispatched: ${snap.logistics_dispatches}\n` +
    `• Inventory & Fleet Lookups: ${snap.inventory_queries + snap.equipment_updates}\n` +
    `• Core Ledger Mutations: ${snap.database_mutations}\n` +
    `──────────────────────────────\n` +
    `*Runtime Hygiene (7d Clinic Counters)*\n` +
    `• Cold 24h Template Rescues: ${cl.cold_template_rescues} | Pro→Flash Failovers: ${cl.gemini_flash_failovers}\n` +
    `• HTTP 422 Auto-Drops: ${cl.http_422_auto_drops} | Wrong-Court Switches: ${cl.wrong_court_relocations}\n` +
    `──────────────────────────────\n` +
    `*Titan Leverage Metrics*\n` +
    `⏱️ Admin Hours Eliminated: ~${c.adminHoursSaved.toFixed(1)} hrs\n` +
    `🚗 Likely Site Visits Avoided: ~${c.likelyVisitsAvoided}\n` +
    `──────────────────────────────\n` +
    `_Orchestrator Uptime: ${c.uptimeHours.toFixed(1)} hrs (since ${snap.bootToronto} EST)_`
  );
}

module.exports = {
  telemetry,
  incrementMetric,
  recordClinicEvent,
  getClinic7dSnapshot,
  formatClinicTelemetryBlock,
  getTelemetrySnapshot,
  getTelemetryReport
};
// === END OF METRICS.JS (1 OF 1) ===
