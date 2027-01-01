// === START OF ORACLE.JS (1 OF 1) ===
/**
 * TITAN OS V6.5.9 — TECHNICAL ORACLE RAG ENGINE & PHYSICAL USPA vs. HURRICANE BLUEPRINT ISOLATION
 * Module: oracle.js
 * Purpose: Gemini File API Ingestion (`syncOracleDocs`), Single-Flight RAM Caching,
 *          90-Minute Airtable Signed Download-URL Auto-Refresher (preventing 2-hour
 *          `dl.airtableusercontent.com` link expiry inside 24-hour File API caches),
 *          Explicit AbortController Timeouts + Bounded Thinking Budgets, Adaptive
 *          10-Min Pro->Flash 503 Circuit Breaker, Strict USPA Standard (`Standard Bounce
 *          Padel Court USPA.pdf` / `Standard Engineering Plans`) vs. Hurricane
 *          (`HurricaneBouncePadelCourtStampedUSPA.pdf` / `Hurricane Foundation Plans`)
 *          Physical `file_uri` Isolation, Partner/Catalog Context (`Mejor Set`, `Padel Tech`,
 *          `Sky Padel`, `Real Turf`, `Mondo`, 3-Mode `Perimeter Lighting`), Live
 *          `[ORACLE_HOT_PATCH]` / `Oracle Docs -> Notes` Addendum Injection, `/docs`
 *          Blueprint Directory & Clickable PDF Delivery, 48-Hour File API TTL Self-Healing,
 *          Schema-Safe Supabase `dark_matter_vault` Knowledge-Gap Capture, and Full
 *          `queryOracle` + `answerTechnicalQuestion` + `handleOracleQuery` Parity with server.js V6.5.9.
 */

const fetch = globalThis.fetch || require('node-fetch');

let metrics = null;
try {
  metrics = require('./metrics');
} catch (e) {
  metrics = null;
}

// Module-level RAM Cache, Signed-URL Freshness Clock, Single-Flight Lock & Pro->Flash Circuit Breaker
let activeOracleURIs = [];
let lastSyncTimestamp = 0;
let lastDownloadUrlRefreshMs = 0;
let syncInFlight = null;
let metadataRefreshInFlight = null;

const RESYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;          // 24-hour Gemini File API rotation (well under 48h TTL)
const AIRTABLE_SIGNED_URL_TTL_MS = 90 * 60 * 1000;       // 90-minute signed URL refresh (Airtable attachment URLs expire at ~120m)
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000;          // 10-minute cooldown on Gemini 2.5 Pro 503/429 brownouts
let proCircuitOpenUntil = 0;

// ====================================================================
// 0. RESILIENT NETWORK TRANSPORT, UTF-8 HYGIENE & PRO->FLASH CIRCUIT BREAKER
// ====================================================================

function recordOracleMetric(metricName, count = 1, detail = '') {
  try {
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric(metricName, count, detail);
    }
  } catch (e) {}
}

function sanitizeOracleUtf8(rawInput = '') {
  let s = String(rawInput ?? '');
  if (!s) return '';
  if (/[\u00C2-\u00F4][\u0080-\u00BF]/.test(s)) {
    try {
      const repaired = Buffer.from(s, 'latin1').toString('utf8');
      if (!repaired.includes('\uFFFD')) s = repaired;
    } catch (e) {}
  }
  return s.replace(/\s*\((?:Contractor|Vendor|Client|Customer|Tenant)\)/gi, '');
}

function isProCircuitOpen() {
  return Date.now() < proCircuitOpenUntil;
}

function tripProCircuit(reason) {
  proCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
  recordOracleMetric('gemini_flash_failovers', 1, `Oracle: ${reason}`);
  console.warn(`[Oracle Circuit Breaker] Tripped gemini-2.5-pro cooldown for 10m (${reason}). Routing directly to gemini-2.5-flash.`);
}

async function fetchWithExponentialBackoff(url, options = {}, retries = 2, timeoutMs = 35000) {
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
      const delay = 1000 * Math.pow(2, attempt);
      console.warn(`[Oracle Network Retry] Attempt ${attempt + 1} failed for ${safeUrl} (${err.message}). Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

function buildGeminiModelCandidates(config) {
  const apiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
  const baseEndpoint = String(
    config?.gemini?.endpoint ||
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent'
  ).trim();
  const flashEndpoint = baseEndpoint.includes('gemini-2.5-pro')
    ? baseEndpoint.replace('gemini-2.5-pro', 'gemini-2.5-flash')
    : baseEndpoint.replace(/gemini-[^:]+/, 'gemini-2.5-flash');

  const candidates = [];
  if (!isProCircuitOpen()) {
    candidates.push({
      label: 'gemini-2.5-pro',
      url: `${baseEndpoint}?key=${apiKey}`,
      retries: 0,
      timeoutMs: 32000,
      thinkingBudget: 1024
    });
  }
  candidates.push({
    label: 'gemini-2.5-flash',
    url: `${flashEndpoint}?key=${apiKey}`,
    retries: 1,
    timeoutMs: 36000,
    thinkingBudget: 0
  });
  return candidates;
}

/**
 * Logs unanswered field blueprint questions into Supabase `dark_matter_vault` (`V6.5.9`):
 * Uses the exact PostgREST column contract (`site_name`, `raw_text`, `distilled_context`)
 * matching `server.js` V6.5.9 so Supabase never rejects inserts with HTTP 400 `PGRST204`.
 */
async function logOracleKnowledgeGapToDarkMatter(config, userQuery, boundSite = null, modelScope = 'STANDARD_USPA') {
  try {
    recordOracleMetric('oracle_knowledge_gaps', 1, String(userQuery || '').slice(0, 80));
    const supaUrl = String(config?.supabase?.url || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const supaKey = String(config?.supabase?.serviceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const tableName = String(config?.supabase?.tableDarkMatter || 'dark_matter_vault').trim();
    if (!supaUrl || !supaKey || !userQuery) return;

    const siteName = boundSite?.fields?.['Site Name']
      ? sanitizeOracleUtf8(String(boundSite.fields['Site Name']).trim())
      : `Oracle Field Query (${modelScope})`;

    const cleanQuery = sanitizeOracleUtf8(String(userQuery)).slice(0, 460);
    await fetchWithExponentialBackoff(`${supaUrl}/rest/v1/${tableName}`, {
      method: 'POST',
      headers: {
        'apikey': supaKey,
        'Authorization': `Bearer ${supaKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        site_name: siteName,
        raw_text: `[ORACLE_KNOWLEDGE_GAP] ${cleanQuery}`,
        distilled_context: `[ORACLE BLUEPRINT GAP | Scope=${modelScope}] Unanswered blueprint query flagged for Oracle Docs backlog: "${cleanQuery.slice(0, 220)}"`
      })
    }, 1, 8000);
  } catch (err) {
    console.warn('[Oracle Knowledge-Gap Log Warning]:', err.message);
  }
}

// ====================================================================
// 1. BLUEPRINT MODEL-FAMILY CLASSIFIER & USPA vs. HURRICANE ISOLATION
// ====================================================================

/**
 * Classifies an ingested `Oracle Docs` file descriptor into its structural model family:
 *  - `'HURRICANE'`: Any title/filename/model tag containing `hurricane` (checked FIRST so
 *    `HurricaneBouncePadelCourtStampedUSPA.pdf` never misclassifies as Standard USPA).
 *  - `'SINGLES'`: Any title/filename/model tag explicitly for `singles` courts.
 *  - `'STANDARD_USPA'`: Standard Super Panoramic / USPA engineering & foundation blueprints
 *    (`Standard Bounce Padel Court USPA.pdf`, `Standard Court Engineering Plans.pdf`,
 *    `BPC Foundation Drawings.pdf`).
 *  - `'SHARED'`: Cross-model specs (`Bounce Lighting Specs.pdf`, `BPC Brochure.pdf`, `Sample Estimate.pdf`).
 */
function classifyOracleDocModelFamily(doc) {
  if (!doc) return 'SHARED';
  const explicitTag = String(doc.modelTag || '').trim().toUpperCase();
  if (explicitTag === 'HURRICANE' || explicitTag === 'SINGLES' || explicitTag === 'STANDARD_USPA' || explicitTag === 'SHARED') {
    return explicitTag;
  }

  const hay = `${doc.title || ''} ${doc.name || ''} ${doc.filename || ''}`.toLowerCase();

  // CRITICAL ORDERING: Check "hurricane" BEFORE "uspa" because HurricaneBouncePadelCourtStampedUSPA.pdf contains both
  if (/\bhurricane\b/.test(hay)) {
    return 'HURRICANE';
  }
  if (/\bsingles?\b/.test(hay)) {
    return 'SINGLES';
  }
  if (/\b(?:standard|uspa|foundation|engineering|super\s*panoramic|panoramic\s*court|structural)\b/.test(hay)) {
    return 'STANDARD_USPA';
  }
  return 'SHARED';
}

/**
 * Resolves the active structural model scope (`STANDARD_USPA` | `HURRICANE` | `SINGLES` | `COMPARISON`)
 * from BOTH the user's question AND the bound court's Airtable `Model Type` (`V6.5.9` Section 1D):
 * 1. Explicit comparison questions ("difference between standard and hurricane", "compare USPA vs hurricane")
 *    keep BOTH families (`COMPARISON`).
 * 2. Explicit model mention in the question overrides the bound site (so an installer standing at a
 *    Standard court can still explicitly ask "What is the Hurricane footing depth?").
 * 3. Otherwise, inherits the bound court's `Sites -> Model Type` (`Hurricane Super Panoramic` vs `Singles`
 *    vs `Indoor/Outdoor Super Panoramic` / `Mejor Set` / `Padel Tech` / `Sky Padel`).
 * 4. Unbound queries that do NOT mention Hurricane/160mph high-wind default to `STANDARD_USPA` so
 *    160-mph Hurricane footing/anchor schedules never bleed into everyday Bounce Padel shop & field lookups.
 */
function resolveOracleModelScope(userQuery = '', boundSite = null) {
  const qLower = String(userQuery || '').toLowerCase();
  const siteModelRaw = sanitizeOracleUtf8(String(boundSite?.fields?.['Model Type'] || '').trim());
  const siteModelLower = siteModelRaw.toLowerCase();

  const queryMentionsHurricane = /\b(?:hurricane|160\s*mph|150\s*mph|miami[-\s]*dade|high[-\s]*wind\s+stamp(?:ed)?|coastal\s+hurricane)\b/i.test(qLower);
  const queryMentionsSingles = /\bsingles?\s+(?:court|padel|panoramic|plan|blueprint|slab|foundation)\b|\bfor\s+singles\b/i.test(qLower);
  const queryMentionsStandard = /\b(?:standard\s+(?:court|uspa|bounce|panoramic|plan|foundation|slab)|(?:indoor|outdoor)\s+super\s+panoramic|super\s+panoramic|uspa\s+standard|non[-\s]*hurricane|regular\s+court|\bp1\b|\bp2\b|\bp3\b|\bp4\b|\bs6\b|\bc2\b|\bc3\b|\bd12\b)\b/i.test(qLower);
  const queryAsksComparison =
    (queryMentionsHurricane && (queryMentionsStandard || queryMentionsSingles)) ||
    (/\b(?:compare|comparison|difference\s+between|vs\.?|versus)\b/i.test(qLower) && /\bhurricane\b/i.test(qLower));

  if (queryAsksComparison) {
    return {
      scope: 'COMPARISON',
      label: 'Standard / USPA vs. Hurricane Comparison',
      source: 'explicit_query_comparison',
      siteModelRaw
    };
  }

  if (queryMentionsHurricane) {
    return {
      scope: 'HURRICANE',
      label: 'Hurricane Stamped High-Wind Court',
      source: 'explicit_query',
      siteModelRaw
    };
  }

  if (queryMentionsSingles) {
    return {
      scope: 'SINGLES',
      label: 'Singles Panoramic Court',
      source: 'explicit_query',
      siteModelRaw
    };
  }

  if (queryMentionsStandard) {
    return {
      scope: 'STANDARD_USPA',
      label: 'Standard / USPA Super Panoramic Court',
      source: 'explicit_query',
      siteModelRaw
    };
  }

  // Inherit from bound court's Airtable `Model Type`
  if (siteModelLower.includes('hurricane')) {
    return {
      scope: 'HURRICANE',
      label: `Hurricane Court (${siteModelRaw})`,
      source: 'bound_site_model',
      siteModelRaw
    };
  }

  if (siteModelLower.includes('single')) {
    return {
      scope: 'SINGLES',
      label: `Singles Court (${siteModelRaw})`,
      source: 'bound_site_model',
      siteModelRaw
    };
  }

  if (boundSite?.fields?.['Site Name']) {
    return {
      scope: 'STANDARD_USPA',
      label: siteModelRaw ? `Standard / USPA (${siteModelRaw})` : 'Standard / USPA Super Panoramic Court',
      source: 'bound_site_model',
      siteModelRaw
    };
  }

  // Unbound default: isolate to Standard / USPA so Hurricane specs never bleed into general shop/field lookups
  return {
    scope: 'STANDARD_USPA',
    label: 'Standard / USPA Super Panoramic Baseline',
    source: 'default_uspa_isolation',
    siteModelRaw: ''
  };
}

/**
 * Filters `fileList` according to the resolved `modelScope` so incompatible structural blueprints
 * are physically omitted from the Gemini `file_data` payload (true RAG isolation, not prompt-only).
 * Includes a defensive non-empty guard so if a scope's dedicated PDFs aren't uploaded yet, it
 * retains `fileList` rather than failing empty.
 */
function isolateOracleFilesForModelScope(fileList = [], modelScopeObj = { scope: 'STANDARD_USPA' }) {
  if (!Array.isArray(fileList) || fileList.length === 0) return [];
  const scope = modelScopeObj?.scope || 'STANDARD_USPA';

  if (scope === 'COMPARISON') {
    return fileList;
  }

  let isolated = [];
  if (scope === 'HURRICANE') {
    isolated = fileList.filter(doc => {
      const fam = classifyOracleDocModelFamily(doc);
      return fam === 'HURRICANE' || fam === 'SHARED';
    });
    const hasHurricaneDoc = isolated.some(doc => classifyOracleDocModelFamily(doc) === 'HURRICANE');
    if (!hasHurricaneDoc) return fileList;
    return isolated;
  }

  if (scope === 'SINGLES') {
    isolated = fileList.filter(doc => {
      const fam = classifyOracleDocModelFamily(doc);
      return fam === 'SINGLES' || fam === 'STANDARD_USPA' || fam === 'SHARED';
    });
    return isolated.length > 0 ? isolated : fileList;
  }

  // Default: `STANDARD_USPA` — strictly exclude `HURRICANE` blueprints
  isolated = fileList.filter(doc => {
    const fam = classifyOracleDocModelFamily(doc);
    return fam === 'STANDARD_USPA' || fam === 'SHARED';
  });

  const hasStandardStructuralDoc = isolated.some(doc => classifyOracleDocModelFamily(doc) === 'STANDARD_USPA');
  if (!hasStandardStructuralDoc) {
    return fileList;
  }

  // Favor newest `Standard Bounce Padel Court USPA.pdf` ahead of legacy `Standard Court Engineering Plans.pdf`
  isolated.sort((a, b) => {
    const aUspa = /uspa/i.test(`${a.title} ${a.filename}`) && !/hurricane/i.test(`${a.title} ${a.filename}`) ? 1 : 0;
    const bUspa = /uspa/i.test(`${b.title} ${b.filename}`) && !/hurricane/i.test(`${b.title} ${b.filename}`) ? 1 : 0;
    return bUspa - aUspa;
  });

  return isolated;
}

// ====================================================================
// 2. AIRTABLE `ORACLE DOCS` METADATA & GEMINI FILE API SYNCHRONIZATION
// ====================================================================

async function fetchAirtableOracleDocAttachments(config) {
  const apiKey = String(
    config?.airtable?.apiKey ||
    process.env.AIRTABLE_API_KEY ||
    process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN ||
    ''
  ).trim();
  const baseId = String(
    config?.airtable?.baseId ||
    process.env.AIRTABLE_BASE_ID ||
    'apppNFEBAt2iQLVEP'
  ).trim();
  const endpoint = String(config?.airtable?.endpoint || 'https://api.airtable.com/v0').replace(/\/+$/, '');
  if (!apiKey) return [];

  let records = [];
  let offset = null;
  do {
    const offsetParam = offset ? `&offset=${encodeURIComponent(offset)}` : '';
    const url = `${endpoint}/${baseId}/Oracle%20Docs?pageSize=100${offsetParam}`;
    const res = await fetchWithExponentialBackoff(url, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    }, 2, 14000);
    if (!res || !res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data.records)) {
      records = records.concat(data.records);
    }
    offset = data.offset || null;
  } while (offset);

  const items = [];
  for (const rec of records) {
    const f = rec?.fields || {};
    if (f['Active'] === false || f['Archived'] === true) continue;

    const attachments = f['Attachments'] || f['Attachment'] || f['Document'] || f['Files'] || [];
    const docTitle = sanitizeOracleUtf8(String(f['Name'] || f['Title'] || 'Technical Document').trim());
    const rawDocNotes = sanitizeOracleUtf8(String(f['Notes'] || f['Addendum'] || f['Hot Patch'] || '').trim());
    const explicitModelField = String(f['Model Type'] || f['Court Model'] || '').trim();
    if (!Array.isArray(attachments) || attachments.length === 0) continue;

    let explicitModelTag = '';
    if (/hurricane/i.test(explicitModelField)) explicitModelTag = 'HURRICANE';
    else if (/single/i.test(explicitModelField)) explicitModelTag = 'SINGLES';
    else if (/standard|uspa|panoramic/i.test(explicitModelField)) explicitModelTag = 'STANDARD_USPA';

    for (const att of attachments) {
      const downloadUrl = att?.url;
      const fileName = sanitizeOracleUtf8(String(att?.filename || 'manual.pdf').trim());
      const mimeType = String(att?.type || '').toLowerCase();
      const isPdf =
        mimeType === 'application/pdf' ||
        (downloadUrl && downloadUrl.toLowerCase().includes('.pdf')) ||
        fileName.toLowerCase().endsWith('.pdf');
      if (!downloadUrl || !isPdf) continue;

      const meta = {
        recordId: rec.id || null,
        name: docTitle,
        title: docTitle,
        filename: fileName,
        mimeType: 'application/pdf',
        downloadUrl,
        hotPatchNotes: rawDocNotes || '',
        modelTag: explicitModelTag || ''
      };
      meta.modelFamily = classifyOracleDocModelFamily(meta);
      items.push(meta);
    }
  }
  return items;
}

/**
 * Lightweight 90-Minute Airtable Signed-URL & Hot-Patch Metadata Refresher (`V6.5.9`):
 * Airtable `dl.airtableusercontent.com` attachment URLs expire after ~2 hours, whereas Gemini
 * File API `file_uri` handles stay valid for 48 hours. This refreshes `downloadUrl` and live
 * `Hot-Patch Notes` in `<400ms` WITHOUT re-uploading binary PDFs to Gemini!
 */
async function refreshFreshAirtableDownloadUrlsIfExpired(config, fileList = []) {
  if (!Array.isArray(fileList) || fileList.length === 0) return fileList;

  const missingMetadata = fileList.some(d => !d.downloadUrl || /^Blueprint Document #\d+$/i.test(String(d.title || '')));
  const urlsExpired = !lastDownloadUrlRefreshMs || (Date.now() - lastDownloadUrlRefreshMs > AIRTABLE_SIGNED_URL_TTL_MS);
  if (!missingMetadata && !urlsExpired) {
    return fileList;
  }

  if (!metadataRefreshInFlight) {
    metadataRefreshInFlight = fetchAirtableOracleDocAttachments(config)
      .catch(err => {
        console.warn('[Oracle URL Refresh Warning]:', err.message);
        return [];
      })
      .finally(() => {
        metadataRefreshInFlight = null;
      });
  }

  const freshMetaList = await metadataRefreshInFlight;
  if (!Array.isArray(freshMetaList) || freshMetaList.length === 0) {
    return fileList;
  }

  lastDownloadUrlRefreshMs = Date.now();

  const applyMetaMatch = (doc, idx) => {
    const byRecAndFile = freshMetaList.find(m =>
      (doc.recordId && m.recordId === doc.recordId && m.filename.toLowerCase() === String(doc.filename || '').toLowerCase())
    );
    const byFilename = freshMetaList.find(m =>
      m.filename.toLowerCase() === String(doc.filename || '').toLowerCase()
    );
    const byTitle = freshMetaList.find(m =>
      m.title.toLowerCase() === String(doc.title || '').toLowerCase()
    );
    const byIndex = freshMetaList.length === fileList.length ? freshMetaList[idx] : null;
    const hit = byRecAndFile || byFilename || byTitle || byIndex;
    if (!hit) return doc;

    const merged = {
      ...doc,
      recordId: hit.recordId || doc.recordId || null,
      name: hit.title || doc.name,
      title: hit.title || doc.title,
      filename: hit.filename || doc.filename,
      downloadUrl: hit.downloadUrl || doc.downloadUrl,
      hotPatchNotes: hit.hotPatchNotes || doc.hotPatchNotes || '',
      modelTag: hit.modelTag || doc.modelTag || ''
    };
    merged.modelFamily = classifyOracleDocModelFamily(merged);
    return merged;
  };

  if (activeOracleURIs.length > 0) {
    activeOracleURIs = activeOracleURIs.map(applyMetaMatch);
  }
  return fileList.map(applyMetaMatch);
}

/**
 * Synchronizes technical blueprints (`Standard Bounce Padel Court USPA.pdf`, `Standard Engineering Plans`,
 * `Foundation Plans`, `Hurricane Engineering Plans`, `Hurricane Foundation Plans`, `Lighting Specs`,
 * `Brochure`, `Sample Estimate`) AND any `[ORACLE_HOT_PATCH]` / `Notes` addenda from Airtable
 * `Oracle Docs` into the Google Gemini File API.
 *
 * Accepts either:
 * - `syncOracleDocs(config, setOracleFileURIsCallback)`
 * - `syncOracleDocs(config, forceBoolean)`
 */
async function syncOracleDocs(config, forceOrCallback = null) {
  const setCallback = typeof forceOrCallback === 'function' ? forceOrCallback : null;
  const forceRefresh = forceOrCallback === true;

  if (
    !forceRefresh &&
    !syncInFlight &&
    activeOracleURIs.length > 0 &&
    lastSyncTimestamp > 0 &&
    (Date.now() - lastSyncTimestamp < RESYNC_INTERVAL_MS)
  ) {
    if (setCallback) setCallback(activeOracleURIs);
    return activeOracleURIs;
  }

  if (syncInFlight) {
    console.log('[Oracle Engine] Sync already in progress. Awaiting active ingestion pass...');
    const existingResult = await syncInFlight;
    if (setCallback && existingResult.length > 0) {
      setCallback(existingResult);
    }
    return existingResult;
  }

  syncInFlight = (async () => {
    const geminiApiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!geminiApiKey) {
      console.warn('[Oracle Engine] Missing Gemini API key. Sync aborted.');
      return activeOracleURIs;
    }

    try {
      console.log('[Oracle Engine] Commencing synchronization with Airtable Knowledge Base...');
      const docAttachments = await fetchAirtableOracleDocAttachments(config);
      if (docAttachments.length === 0) {
        console.warn('[Oracle Engine] Airtable "Oracle Docs" returned 0 active PDFs; preserving existing RAM cache.');
        return activeOracleURIs;
      }

      const newUris = [];

      for (const meta of docAttachments) {
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const pdfRes = await fetchWithExponentialBackoff(meta.downloadUrl, {}, 1, 25000);
            if (!pdfRes || !pdfRes.ok) {
              console.warn(`[Oracle Engine] Failed to fetch PDF (${pdfRes ? pdfRes.status : 'NET'}) for ${meta.title}`);
              break;
            }
            const pdfBuffer = Buffer.from(await pdfRes.arrayBuffer());
            if (!pdfBuffer || pdfBuffer.length < 256) {
              console.warn(`[Oracle Engine] Empty PDF buffer skipped for ${meta.title}`);
              break;
            }

            const uploadRes = await fetchWithExponentialBackoff(
              `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${geminiApiKey}`,
              {
                method: 'POST',
                headers: {
                  'X-Goog-Upload-Protocol': 'raw',
                  'X-Goog-Upload-Command': 'start, upload, finalize',
                  'X-Goog-Upload-Header-Content-Length': String(pdfBuffer.length),
                  'X-Goog-Upload-Header-Content-Type': 'application/pdf',
                  'Content-Type': 'application/pdf'
                },
                body: pdfBuffer
              },
              0,
              40000
            );

            if (!uploadRes || !uploadRes.ok) {
              const errTxt = uploadRes ? await uploadRes.text().catch(() => '') : 'Timeout';
              if (attempt === 3) {
                console.error(`[Oracle Engine] Gemini File API upload error for ${meta.title}:`, errTxt.slice(0, 220));
              }
              await new Promise(r => setTimeout(r, 1000 * attempt));
              continue;
            }

            const uploadData = await uploadRes.json();
            if (uploadData?.file?.uri) {
              const descriptor = {
                ...meta,
                uri: uploadData.file.uri
              };
              descriptor.modelFamily = classifyOracleDocModelFamily(descriptor);
              newUris.push(descriptor);
              console.log(`[Oracle Engine] Successfully ingested: "${descriptor.title}" (${descriptor.filename}) [Family=${descriptor.modelFamily}]`);
              break;
            }
          } catch (fetchErr) {
            if (attempt === 3) {
              console.error(`[Oracle Engine] Exception streaming ${meta.title}:`, fetchErr.message);
            }
            await new Promise(r => setTimeout(r, 1000 * attempt));
          }
        }
      }

      if (newUris.length > 0) {
        activeOracleURIs = newUris;
        lastSyncTimestamp = Date.now();
        lastDownloadUrlRefreshMs = Date.now();
        if (setCallback) {
          setCallback(newUris);
        }
      } else {
        console.warn('[Oracle Engine] Sync returned 0 ingested files; retaining previous active RAM cache.');
      }

      console.log(`[Oracle Engine] Sync complete. ${activeOracleURIs.length} technical documents active in AI memory.`);
      return activeOracleURIs;
    } catch (e) {
      console.error('[Oracle Engine] Sync failed:', e.message);
      return activeOracleURIs;
    }
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

/**
 * Accessor for the active in-memory Oracle file URIs
 */
function getOracleFileURIs() {
  return activeOracleURIs;
}

// ====================================================================
// 3. CORE GROUNDED BLUEPRINT QUERY ENGINE (`queryOracle` & `handleOracleQuery`)
// ====================================================================

function normalizeOracleDescriptorList(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  return rawList
    .map((item, idx) => {
      if (!item) return null;
      if (typeof item === 'string') {
        return {
          uri: item.trim(),
          title: `Blueprint Document #${idx + 1}`,
          name: `Blueprint Document #${idx + 1}`,
          filename: `blueprint_${idx + 1}.pdf`,
          mimeType: 'application/pdf',
          downloadUrl: null,
          hotPatchNotes: '',
          modelFamily: 'SHARED'
        };
      }
      const uri = String(item.uri || item.fileUri || '').trim();
      if (!uri) return null;
      const title = sanitizeOracleUtf8(String(item.title || item.name || item.filename || `Blueprint Document #${idx + 1}`).trim());
      const filename = sanitizeOracleUtf8(String(item.filename || `${title.replace(/[^A-Za-z0-9._-]+/g, '_')}.pdf`).trim());
      const normalized = {
        recordId: item.recordId || null,
        uri,
        title,
        name: title,
        filename,
        mimeType: item.mimeType || 'application/pdf',
        downloadUrl: item.downloadUrl || item.url || null,
        hotPatchNotes: sanitizeOracleUtf8(String(item.hotPatchNotes || '')),
        modelTag: item.modelTag || ''
      };
      normalized.modelFamily = item.modelFamily || classifyOracleDocModelFamily(normalized);
      return normalized;
    })
    .filter(Boolean);
}

function buildBoundSiteEngineeringContext(boundSite, modelScopeObj) {
  const scopeBanner =
    `ACTIVE STRUCTURAL BLUEPRINT SCOPE: ${modelScopeObj.label} [${modelScopeObj.scope}]\n` +
    (modelScopeObj.scope === 'STANDARD_USPA'
      ? `(Hurricane 160-mph blueprints have been physically isolated out of this lookup so Standard / USPA structural & foundation specs remain 100% pure.)\n`
      : (modelScopeObj.scope === 'HURRICANE'
          ? `(Standard non-Hurricane structural plans have been physically isolated out of this lookup so 160-mph Hurricane stamped specs govern.)\n`
          : ''));

  if (!boundSite || !boundSite.fields) {
    return `\n${scopeBanner}`;
  }

  const f = boundSite.fields;
  const siteName = sanitizeOracleUtf8(String(f['Site Name'] || '').trim());
  if (!siteName) return `\n${scopeBanner}`;

  const details = [
    `Active Court: ${siteName}`,
    f['Manufacturer'] ? `Manufacturer: ${sanitizeOracleUtf8(f['Manufacturer'])}` : null,
    f['Partner'] ? `Partner: ${sanitizeOracleUtf8(f['Partner'])}` : null,
    f['Model Type'] ? `Model Type: ${sanitizeOracleUtf8(f['Model Type'])}` : 'Model Type: Standard / USPA',
    f['Foundation Type'] ? `Foundation Type: ${sanitizeOracleUtf8(f['Foundation Type'])}` : null,
    f['Steel Color'] ? `Steel Color: ${sanitizeOracleUtf8(f['Steel Color'])}` : null,
    f['Turf Supplier'] || f['Turf Color']
      ? `Turf: ${sanitizeOracleUtf8([f['Turf Color'], f['Turf Supplier']].filter(Boolean).join(' '))}`
      : null,
    f['Lights'] ? `Lighting Configuration: ${sanitizeOracleUtf8(f['Lights'])}` : null,
    f['Current Gate'] ? `Current Stage: ${sanitizeOracleUtf8(f['Current Gate'])}` : null,
    f['Half-Load Zone'] ? `Half-Load Zone: ${f['Half-Load Zone']}` : null
  ].filter(Boolean);

  return (
    `\n${scopeBanner}` +
    `ACTIVE BOUND COURT CONTEXT:\n${details.join(' | ')}\n` +
    `(Tailor your blueprint answer strictly to this court's Manufacturer, Model Type, Foundation Type, and Lighting Configuration unless the installer explicitly asks about another model.)\n`
  );
}

function buildScopedHotPatchAddendumBlock(scopedFiles = []) {
  const notesBlocks = scopedFiles
    .filter(d => d.hotPatchNotes && d.hotPatchNotes.trim().length > 0)
    .map(d => `• [${d.title} — Field/Architect Addendum]: ${d.hotPatchNotes.trim().slice(0, 600)}`);

  if (notesBlocks.length === 0) return '';
  return (
    `\nVERIFIED ARCHITECT HOT-PATCH ADDENDA (FROM AIRTABLE ORACLE DOCS NOTES — SUPERSEDES AMBIGUOUS DRAWING CALLOUTS):\n` +
    `${notesBlocks.join('\n')}\n`
  );
}

function buildFullBlueprintDirectoryCard(fullFileList = []) {
  const docsWithLinks = fullFileList.filter(d => d && d.downloadUrl);
  if (docsWithLinks.length === 0) return null;

  const grouped = {
    STANDARD_USPA: [],
    HURRICANE: [],
    SINGLES: [],
    SHARED: []
  };
  for (const d of docsWithLinks) {
    const fam = classifyOracleDocModelFamily(d);
    (grouped[fam] || grouped.SHARED).push(d);
  }

  const sections = [];
  if (grouped.STANDARD_USPA.length > 0) {
    sections.push(`*Standard / USPA Blueprints:*\n` + grouped.STANDARD_USPA.map(d => `• *${d.title}* (\`${d.filename}\`)\n  ${d.downloadUrl}`).join('\n'));
  }
  if (grouped.HURRICANE.length > 0) {
    sections.push(`*Hurricane (160-MPH Stamped) Blueprints:*\n` + grouped.HURRICANE.map(d => `• *${d.title}* (\`${d.filename}\`)\n  ${d.downloadUrl}`).join('\n'));
  }
  if (grouped.SINGLES.length > 0) {
    sections.push(`*Singles Panoramic Blueprints:*\n` + grouped.SINGLES.map(d => `• *${d.title}* (\`${d.filename}\`)\n  ${d.downloadUrl}`).join('\n'));
  }
  if (grouped.SHARED.length > 0) {
    sections.push(`*Lighting, Specs & Commercial Docs:*\n` + grouped.SHARED.map(d => `• *${d.title}* (\`${d.filename}\`)\n  ${d.downloadUrl}`).join('\n'));
  }

  return (
    `📚 *TITAN OS | ACTIVE ENGINEERING BLUEPRINTS (${docsWithLinks.length})*\n` +
    `──────────────────────────────\n` +
    sections.join('\n\n') +
    `\n──────────────────────────────\n` +
    `_Ask any structural, slab, anchor, mesh, glass, or lighting question in chat for grounded citations._`
  ).slice(0, 3950);
}

function matchDirectDocumentDownloadCard(userQuery, fullFileList, modelScopeObj, wasBareDocsCommand = false) {
  const lQuery = String(userQuery || '').toLowerCase();

  if (
    wasBareDocsCommand ||
    /^(?:list|show|all)\s+(?:the\s+)?(?:blueprints?|drawings?|plans?|oracle\s+docs?|pdfs?|specs?)$/i.test(lQuery)
  ) {
    return buildFullBlueprintDirectoryCard(fullFileList);
  }

  const isDirectDocRequest =
    /\b(send|get|download|pdf|blueprint|drawing|plan|brochure|stamped)\b/i.test(lQuery) &&
    !/\b(how|why|what|calculate|torque|psi|mpa|concrete|cure|dimension|thickness|spacing|wind|bolt|many|size|weight|depth|rebar)\b/i.test(lQuery);

  if (!isDirectDocRequest) return null;

  const wantsHurricane = modelScopeObj?.scope === 'HURRICANE' || /\bhurricane\b/i.test(lQuery);
  const candidatePool = wantsHurricane
    ? fullFileList
    : fullFileList.filter(d => classifyOracleDocModelFamily(d) !== 'HURRICANE');
  const pool = candidatePool.length > 0 ? candidatePool : fullFileList;

  const matchedDoc = pool.find(d => {
    const tLower = String(d.title || '').toLowerCase();
    const fLower = String(d.filename || '').toLowerCase();
    const fam = classifyOracleDocModelFamily(d);

    if (!wantsHurricane && fam === 'HURRICANE') return false;

    return (
      (tLower && (lQuery.includes(tLower) || tLower.split(/\s+/).filter(w => w.length >= 4).every(w => lQuery.includes(w)))) ||
      (fLower && lQuery.includes(fLower)) ||
      (wantsHurricane && /\bfoundation\b/i.test(lQuery) && /hurricane.*foundation/i.test(`${tLower} ${fLower}`)) ||
      (wantsHurricane && !/\bfoundation\b/i.test(lQuery) && fam === 'HURRICANE') ||
      (!wantsHurricane && /\buspa\b/i.test(lQuery) && /uspa/i.test(`${tLower} ${fLower}`) && fam === 'STANDARD_USPA') ||
      (!wantsHurricane && /\b(?:standard|engineering)\b/i.test(lQuery) && fam === 'STANDARD_USPA' && !/foundation/i.test(tLower)) ||
      (!wantsHurricane && /\bfoundation\b/i.test(lQuery) && /foundation/i.test(`${tLower} ${fLower}`) && fam === 'STANDARD_USPA') ||
      (/\blight/i.test(lQuery) && /light/i.test(tLower)) ||
      (/\bbrochure\b/i.test(lQuery) && /brochure/i.test(tLower))
    );
  });

  if (!matchedDoc || !matchedDoc.downloadUrl) return null;

  return (
    `📐 *TITAN OS | TECHNICAL BLUEPRINT*\n` +
    `──────────────────────────────\n` +
    `📄 *Document:* ${matchedDoc.title}\n` +
    `📎 *File:* \`${matchedDoc.filename}\`\n` +
    `🏷️ *Model Scope:* ${matchedDoc.modelFamily === 'HURRICANE' ? 'Hurricane Stamped' : 'Standard / USPA'}\n` +
    `──────────────────────────────\n` +
    `🔗 *Click to Download Official PDF:*\n` +
    `${matchedDoc.downloadUrl}\n\n` +
    `_Access authorized via Bounce Padel Engineering._`
  );
}

/**
 * Pure string-returning Technical Oracle RAG engine called directly by `server.js` V6.5.9:
 * `oracle.queryOracle(CONFIG, trimmed, modelFilteredUris, oracleTargetSite)`
 * Returns a complete WhatsApp-formatted Markdown card (so `server.js` can mirror it into the
 * caller's spoken language `['en','es','fr','sw','hi','pa']` before sending).
 */
async function queryOracle(config, rawQuestionOrNlp, externalOracleUris = null, boundSite = null, isRetry = false) {
  const externalNormalized = normalizeOracleDescriptorList(externalOracleUris);
  const internalNormalized = normalizeOracleDescriptorList(activeOracleURIs);

  // Merge rich metadata (title, filename, downloadUrl, hotPatchNotes, modelFamily) from internal cache
  let fullFileList = externalNormalized.length > 0
    ? externalNormalized.map(ext => {
        const matchInternal = internalNormalized.find(i => i.uri === ext.uri);
        return matchInternal ? { ...ext, ...matchInternal, uri: ext.uri } : ext;
      })
    : internalNormalized;

  const isStale = lastSyncTimestamp > 0 && (Date.now() - lastSyncTimestamp > RESYNC_INTERVAL_MS);

  if (fullFileList.length === 0 || isStale) {
    console.log('[Oracle Engine] Memory empty or >24h stale on inbound query. Synchronizing Oracle Docs...');
    const synced = await syncOracleDocs(config, true);
    fullFileList = normalizeOracleDescriptorList(synced);
  } else {
    // Refresh Airtable signed download URLs (<400ms metadata-only GET) if >90m old or missing metadata
    fullFileList = await refreshFreshAirtableDownloadUrlsIfExpired(config, fullFileList);
  }

  if (fullFileList.length === 0) {
    return (
      `⚠️ *TITAN OS | TECHNICAL ORACLE*\n` +
      `──────────────────────────────\n` +
      `The Technical Oracle is currently synchronizing blueprints.\n\n` +
      `Verify engineering PDFs are attached inside the *Oracle Docs* Airtable table or run \`/refresh\`.`
    );
  }

  let resolvedBoundSite = boundSite || null;
  let rawInputStr = '';
  if (typeof rawQuestionOrNlp === 'string') {
    rawInputStr = rawQuestionOrNlp.trim();
  } else if (typeof rawQuestionOrNlp === 'object' && rawQuestionOrNlp !== null) {
    if (!resolvedBoundSite && (rawQuestionOrNlp.site || rawQuestionOrNlp.boundSite)) {
      resolvedBoundSite = rawQuestionOrNlp.site || rawQuestionOrNlp.boundSite;
    }
    rawInputStr = String(
      rawQuestionOrNlp.transcript_en ||
      rawQuestionOrNlp.update_note ||
      rawQuestionOrNlp.raw_text ||
      rawQuestionOrNlp.query ||
      ''
    ).trim();
  }

  const wasBareDocsCommand = /^\/(?:docs|blueprints|plans)$/i.test(rawInputStr);
  let userQuery = rawInputStr.replace(/^\/(docs|blueprints|specs|plan|plans|oracle)\s*/i, '').trim();
  if (!userQuery && !wasBareDocsCommand) {
    userQuery = 'Explain structural specifications.';
  }

  // V6.5.9 Section 1D: Resolve Model Scope & Physically Isolate Attached `file_uri` Blueprints
  const modelScopeObj = resolveOracleModelScope(userQuery, resolvedBoundSite);
  const directDownloadCard = matchDirectDocumentDownloadCard(userQuery, fullFileList, modelScopeObj, wasBareDocsCommand);
  if (directDownloadCard) {
    recordOracleMetric('oracle_queries', 1);
    return directDownloadCard;
  }

  const scopedFileList = isolateOracleFilesForModelScope(fullFileList, modelScopeObj);

  const apiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.warn('[Oracle Engine] Missing Gemini API key for querying.');
    return `⚠️ Technical Oracle query failed: Gemini API configuration missing.`;
  }

  const siteContextBlock = buildBoundSiteEngineeringContext(resolvedBoundSite, modelScopeObj);
  const hotPatchBlock = buildScopedHotPatchAddendumBlock(scopedFileList);
  const attachedDocInventory = scopedFileList
    .map((d, i) => `${i + 1}. "${d.title}" (File: ${d.filename} | Scope: ${d.modelFamily})`)
    .join('\n');

  const parts = scopedFileList.map(item => ({
    file_data: {
      mime_type: item.mimeType || 'application/pdf',
      file_uri: item.uri
    }
  }));

  const prompt =
    `You are the Lead Structural Engineer and Master Technical Oracle for Bounce Padel Courts.\n` +
    `Answer the installer, shop fabricator, or executive's field engineering question based STRICTLY and EXCLUSIVELY on the attached proprietary engineering blueprints, foundation drawings, lighting specifications, and verified architect hot-patch addenda.\n` +
    `${siteContextBlock}` +
    `\nATTACHED BLUEPRINTS IN THIS SCOPED LOOKUP:\n${attachedDocInventory}\n` +
    `${hotPatchBlock}\n` +
    `STRICT ENGINEERING RULES:\n` +
    `1. Ground every single number, dimension, piece count (e.g., P1..P4 frames, C2/C3 columns, S6 spliced truss halves, D12 light post extensions), bolt diameter/embedment, concrete thickness/PSI/MPa, wind-load rating, glass thickness/tolerance, LED wattage/mounting height (including 3-mode Perimeter Lighting vs. standard 4-mast setups), and adhesive cure rule directly in the attached documents.\n` +
    `2. Cite the specific document title inline where each specification comes from (e.g., *Standard Bounce Padel Court USPA*, *Standard Engineering Plans*, *Foundation Plans*, *Hurricane Engineering Plans*, *Lighting Specs*).\n` +
    `3. NEVER mix Hurricane 160-mph anchor/column/footing schedules into a Standard / USPA lookup (and when comparing both models, label Standard / USPA vs. Hurricane bullets separately).\n` +
    `4. If the answer cannot be verified within the attached documents, state clearly: "Not specified in active technical documentation." Never guess or invent engineering tolerances.\n` +
    `5. Format with clean, concise WhatsApp Markdown bullets built for trade installers and welders.\n\n` +
    `Question: "${userQuery}"`;

  parts.push({ text: prompt });

  const candidates = buildGeminiModelCandidates(config);
  let lastErrorText = 'Gemini Oracle unavailable';

  for (const candidate of candidates) {
    const payload = {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.0,
        thinkingConfig: { thinkingBudget: candidate.thinkingBudget }
      }
    };

    try {
      const res = await fetchWithExponentialBackoff(
        candidate.url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        },
        candidate.retries,
        candidate.timeoutMs
      );

      if (!res || !res.ok) {
        const status = res ? res.status : 'TIMEOUT';
        const errTxt = res ? await res.text().catch(() => '') : 'Network timeout';
        lastErrorText = `${candidate.label} HTTP ${status}: ${errTxt.slice(0, 200)}`;

        // Autonomous 48-Hour Gemini File API URI Expiration Self-Healer (syncs both server.js & oracle.js caches)
        const isExpiredFile =
          res &&
          (res.status === 400 || res.status === 403 || res.status === 404) &&
          /file|uri|expired|not[_\s-]?found|permission/i.test(errTxt);

        if (isExpiredFile && !isRetry) {
          console.warn('[Oracle Engine] Detected expired/invalid Gemini File API URIs (48h TTL). Forcing fresh File API re-upload...');
          if (typeof config?.syncOracleDocs === 'function') {
            await config.syncOracleDocs(true).catch(() => {});
          }
          const refreshedList = await syncOracleDocs(config, true);
          return await queryOracle(config, userQuery, refreshedList, resolvedBoundSite, true);
        }

        if (candidate.label === 'gemini-2.5-pro' && (status === 503 || status === 429 || status === 500 || status === 504)) {
          tripProCircuit(`HTTP ${status}`);
        } else {
          console.warn(`[Oracle Engine] ${lastErrorText}`);
        }
        continue;
      }

      if (candidate.label === 'gemini-2.5-pro' && proCircuitOpenUntil !== 0) {
        proCircuitOpenUntil = 0;
      }

      const data = await res.json();
      const responseParts = Array.isArray(data?.candidates?.[0]?.content?.parts)
        ? data.candidates[0].content.parts
        : [];
      const nonThoughtText = responseParts
        .filter(p => p && !p.thought && typeof p.text === 'string')
        .map(p => p.text)
        .join('\n')
        .trim();
      const answer = sanitizeOracleUtf8(nonThoughtText || String(responseParts[0]?.text || '').trim());

      if (!answer) {
        lastErrorText = `${candidate.label} returned empty response`;
        continue;
      }

      recordOracleMetric('oracle_queries', 1);

      if (/not specified in active technical documentation/i.test(answer)) {
        logOracleKnowledgeGapToDarkMatter(config, userQuery, resolvedBoundSite, modelScopeObj.scope).catch(() => {});
      }

      // Surface clickable PDF links strictly from the isolated `scopedFileList` so Hurricane PDFs never appear under a Standard USPA answer
      const answerLower = answer.toLowerCase();
      const citedDocs = scopedFileList.filter(d =>
        d.downloadUrl &&
        (answerLower.includes(String(d.title || '').toLowerCase()) ||
         answerLower.includes(String(d.filename || '').toLowerCase().replace(/\.pdf$/i, '')))
      );
      const docsToShow = (citedDocs.length > 0 ? citedDocs : scopedFileList.filter(d => d.downloadUrl)).slice(0, 4);

      const docCitations = docsToShow.length > 0
        ? `\n\n──────────────────────────────\n📚 *Referenced Blueprints (${modelScopeObj.scope === 'HURRICANE' ? 'Hurricane Scope' : (modelScopeObj.scope === 'COMPARISON' ? 'Comparison Scope' : 'Standard / USPA Scope')}):*\n` +
          docsToShow.map(d => `• *${d.title}* (\`${d.filename}\`)\n  ${d.downloadUrl}`).join('\n')
        : '';

      const scopeHintFooter = modelScopeObj.source === 'default_uspa_isolation'
        ? `\n_Scope: Standard / USPA baseline (mention "Hurricane" for 160-mph stamped plans)._`
        : '';

      const boundBadge = resolvedBoundSite?.fields?.['Site Name']
        ? `🏟️ *Court Context:* ${sanitizeOracleUtf8(String(resolvedBoundSite.fields['Site Name']).trim())} _(${modelScopeObj.label})_\n──────────────────────────────\n`
        : `📐 *Blueprint Scope:* ${modelScopeObj.label}\n──────────────────────────────\n`;

      return (
        `🧠 *TITAN OS | TECHNICAL ORACLE*\n` +
        `──────────────────────────────\n` +
        `${boundBadge}` +
        `${answer}` +
        `${docCitations}${scopeHintFooter}`
      ).slice(0, 3950);
    } catch (err) {
      lastErrorText = `${candidate.label}: ${err.message}`;
      if (candidate.label === 'gemini-2.5-pro') {
        tripProCircuit(err.message || 'Timeout');
      } else {
        console.warn(`[Oracle Query Exception] ${lastErrorText}`);
      }
    }
  }

  console.error('[Oracle Query Error]: All Gemini candidates failed:', lastErrorText);
  return `⚠️ Technical Oracle lookup encountered a temporary upstream interruption. Re-ask your spec question in a moment or send \`/docs\` for direct blueprint PDF links.`;
}

/**
 * Alias matching `server.js` V6.5.9 secondary fallback (`oracle.answerTechnicalQuestion`)
 */
async function answerTechnicalQuestion(config, rawQuestion, oracleFileURIs = null, boundSite = null) {
  return await queryOracle(config, rawQuestion, oracleFileURIs, boundSite, false);
}

/**
 * Push-style wrapper (`handleOracleQuery`) preserved with `boundSite` option support
 */
async function handleOracleQuery(config, nlp, dispatchTarget, oracleFileURIs = null, sendWhatsAppMessage, isRetryOrBoundSite = false) {
  const explicitSite = (isRetryOrBoundSite && typeof isRetryOrBoundSite === 'object' && isRetryOrBoundSite.fields)
    ? isRetryOrBoundSite
    : null;
  const isRetry = isRetryOrBoundSite === true;
  const boundSite = explicitSite || ((typeof nlp === 'object' && nlp !== null) ? (nlp.site || nlp.boundSite || null) : null);
  const responseCard = await queryOracle(config, nlp, oracleFileURIs, boundSite, isRetry);
  if (typeof sendWhatsAppMessage === 'function') {
    if (sendWhatsAppMessage.length >= 3) {
      return await sendWhatsAppMessage(config, dispatchTarget, responseCard);
    }
    return await sendWhatsAppMessage(dispatchTarget, responseCard);
  }
  return responseCard;
}

module.exports = {
  classifyOracleDocModelFamily,
  resolveOracleModelScope,
  isolateOracleFilesForModelScope,
  refreshFreshAirtableDownloadUrlsIfExpired,
  syncOracleDocs,
  getOracleFileURIs,
  queryOracle,
  answerTechnicalQuestion,
  handleOracleQuery
};
// === END OF ORACLE.JS (1 OF 1) ===
