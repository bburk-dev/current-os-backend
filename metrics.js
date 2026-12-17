/**
 * TITAN OS V6.5.3 — OPERATIONAL TELEMETRY & LEVERAGE METRICS LAYER
 * Module: metrics.js
 * Purpose: Grounded tracking of empirical Zero-UI WhatsApp system activity and
 *          defensible Titan Leverage Metrics (Readiness Checks Executed, Remote
 *          Audits Completed, Partner Installations Supervised, Likely Site Visits
 *          Avoided, and Administrative Hours Eliminated).
 */

const telemetry = {
  bootTime: Date.now(),
  bootIso: new Date().toISOString(),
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
  equipment_updates: 0
};

const customTelemetryCounters = Object.create(null);

const MINUTES_SAVED_PER_STANDARD_ACTION = 15;
const MINUTES_SAVED_PER_FINANCE_QBO_ACTION = 20;
const AUDITS_PER_LIKELY_VISIT = 3;

function incrementMetric(metricName, count = 1) {
  try {
    const key = String(metricName || '').trim();
    if (!key) return;
    const delta = Number(count);
    const safeDelta = Number.isFinite(delta) ? delta : 1;

    if (Object.prototype.hasOwnProperty.call(telemetry, key) && typeof telemetry[key] === 'number') {
      telemetry[key] += safeDelta;
    } else {
      customTelemetryCounters[key] = (customTelemetryCounters[key] || 0) + safeDelta;
    }
  } catch (err) {
    console.warn('[Metrics Increment Warning]:', err.message);
  }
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

  return {
    ...telemetry,
    customCounters: { ...customTelemetryCounters },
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

  return (
    `📊 *TITAN OS V6.5.3 | OPERATIONAL TELEMETRY*\n` +
    `──────────────────────────────\n` +
    `*Empirical Field Telemetry*\n` +
    `• Remote Audits Completed: ${snap.remote_audits_completed}\n` +
    `• Readiness Checks Executed: ${snap.readiness_checks}\n` +
    `• Partner Installs Supervised: ${snap.partner_installations_supervised}\n` +
    `• Technical Oracle Lookups: ${snap.oracle_queries}\n` +
    `• Media Sweeps Ingested: ${snap.photos_processed}\n` +
    `• Voice Directives Executed: ${snap.voice_commands}\n` +
    `──────────────────────────────\n` +
    `*Commercial, QBO Finance & Logistics*\n` +
    `• Automated QBO / PDF Finance Actions: ${c.netFinanceActions}\n` +
    `• Estimates & Change-Orders Drafted: ${snap.estimates_generated}\n` +
    `• Customer Invoices & Draws Sealed: ${snap.invoices_generated}\n` +
    `• Field Logistics Dispatched: ${snap.logistics_dispatches}\n` +
    `• Inventory & Fleet Lookups: ${snap.inventory_queries + snap.equipment_updates}\n` +
    `• Core Ledger Mutations: ${snap.database_mutations}\n` +
    `──────────────────────────────\n` +
    `*Titan Leverage Metrics*\n` +
    `⏱️ Admin Hours Eliminated: ~${c.adminHoursSaved.toFixed(1)} hrs\n` +
    `🚗 Likely Site Visits Avoided: ~${c.likelyVisitsAvoided}\n` +
    `──────────────────────────────\n` +
    `_Orchestrator Uptime: ${c.uptimeHours.toFixed(1)} hrs (since ${snap.bootIso.slice(0, 16).replace('T', ' ')} UTC)_`
  );
}

module.exports = {
  telemetry,
  incrementMetric,
  getTelemetrySnapshot,
  getTelemetryReport
};
