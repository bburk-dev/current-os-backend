/**
 * TITAN OS V6.5.3 — TECHNICAL ORACLE RAG ENGINE
 * Module: oracle.js
 * Purpose: Gemini File API Ingestion, Single-Flight RAM Caching, Explicit AbortController
 *          Timeouts, Adaptive 10-Min Pro->Flash 503 Circuit Breaker, Bound-Site Spec
 *          Context Injection (Standard / Indoor Super Panoramic / Hurricane / Perimeter Lighting),
 *          Clickable Blueprint PDF Delivery, Defensive 48-Hour File API TTL Self-Healing,
 *          Supabase Dark Matter Knowledge-Gap Capture, and Full `queryOracle` +
 *          `answerTechnicalQuestion` + `handleOracleQuery` Interface Parity with server.js V6.5.3.
 */

const fetch = globalThis.fetch || require('node-fetch');

let metrics;
try {
  metrics = require('./metrics');
} catch (e) {
  metrics = null;
}

// Module-level RAM Cache, Single-Flight Lock & Pro->Flash Circuit Breaker
let activeOracleURIs = [];
let lastSyncTimestamp = 0;
let syncInFlight = null;
const RESYNC_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24-hour proactive rotation (well under 48h Gemini File API TTL)
const PRO_CIRCUIT_COOLDOWN_MS = 10 * 60 * 1000; // 10-minute cooldown on Gemini 2.5 Pro 503/429 brownouts
let proCircuitOpenUntil = 0;

// ====================================================================
// 0. RESILIENT NETWORK TRANSPORT & PRO->FLASH CIRCUIT BREAKER
// ====================================================================

function isProCircuitOpen() {
  return Date.now() < proCircuitOpenUntil;
}

function tripProCircuit(reason) {
  proCircuitOpenUntil = Date.now() + PRO_CIRCUIT_COOLDOWN_MS;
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
      timeoutMs: 32000
    });
  }
  candidates.push({
    label: 'gemini-2.5-flash',
    url: `${flashEndpoint}?key=${apiKey}`,
    retries: 1,
    timeoutMs: 38000
  });
  return candidates;
}

async function logOracleKnowledgeGapToDarkMatter(config, userQuery, boundSite = null) {
  try {
    const supaUrl = String(config?.supabase?.url || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const supaKey = String(config?.supabase?.serviceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const tableName = String(config?.supabase?.tableDarkMatter || 'dark_matter_vault').trim();
    if (!supaUrl || !supaKey || !userQuery) return;

    const siteName = boundSite?.fields?.['Site Name']
      ? String(boundSite.fields['Site Name']).trim()
      : 'Oracle Field Query';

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
        worker_name: 'Technical Oracle',
        category: 'ORACLE_KNOWLEDGE_GAP',
        raw_text: String(userQuery).slice(0, 500),
        distilled_context: `Unanswered blueprint query flagged for Oracle Docs backlog: "${String(userQuery).slice(0, 240)}"`
      })
    }, 1, 8000);
  } catch (err) {
    console.warn('[Oracle Knowledge-Gap Log Warning]:', err.message);
  }
}

// ====================================================================
// 1. KNOWLEDGE BASE SYNCHRONIZATION (AIRTABLE -> GEMINI FILE API)
// ====================================================================

/**
 * Synchronizes technical blueprints, hurricane stamps, foundation drawings, lighting specs,
 * and sample estimates from Airtable "Oracle Docs" into the Google Gemini File API.
 * Uses a single-flight lock to prevent overlapping sync collisions.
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
    const geminiApiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();

    if (!apiKey) {
      console.warn('[Oracle Engine] Missing Airtable API key. Sync aborted.');
      return activeOracleURIs;
    }

    if (!geminiApiKey) {
      console.warn('[Oracle Engine] Missing Gemini API key. Sync aborted.');
      return activeOracleURIs;
    }

    try {
      console.log('[Oracle Engine] Commencing synchronization with Airtable Knowledge Base...');
      let records = [];
      let offset = null;

      do {
        const offsetParam = offset ? `&offset=${encodeURIComponent(offset)}` : '';
        const url = `${endpoint}/${baseId}/Oracle%20Docs?pageSize=100${offsetParam}`;
        const res = await fetchWithExponentialBackoff(url, {
          headers: { 'Authorization': `Bearer ${apiKey}` }
        }, 2, 15000);

        if (!res || !res.ok) {
          console.warn(`[Oracle Engine] Table "Oracle Docs" returned HTTP ${res ? res.status : 'Network Error'}. Preserving existing cache.`);
          return activeOracleURIs;
        }

        const data = await res.json();
        if (Array.isArray(data.records)) {
          records = records.concat(data.records);
        }
        offset = data.offset || null;
      } while (offset);

      const newUris = [];

      for (const rec of records) {
        const f = rec?.fields || {};
        const attachments = f['Attachments'] || f['Attachment'] || f['Document'] || f['Files'] || [];
        const docTitle = String(f['Name'] || f['Title'] || 'Technical Document').trim();

        if (!Array.isArray(attachments) || attachments.length === 0) continue;

        for (const att of attachments) {
          const downloadUrl = att?.url;
          const fileName = String(att?.filename || 'manual.pdf').trim();
          const mimeType = String(att?.type || '').toLowerCase();
          const isPdf =
            mimeType === 'application/pdf' ||
            (downloadUrl && downloadUrl.toLowerCase().includes('.pdf')) ||
            fileName.toLowerCase().endsWith('.pdf');

          if (!downloadUrl || !isPdf) continue;

          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              const pdfRes = await fetchWithExponentialBackoff(downloadUrl, {}, 1, 25000);
              if (!pdfRes || !pdfRes.ok) {
                console.warn(`[Oracle Engine] Failed to fetch PDF (${pdfRes ? pdfRes.status : 'NET'}) for ${docTitle}`);
                break;
              }
              const pdfBuffer = Buffer.from(await pdfRes.arrayBuffer());
              if (!pdfBuffer || pdfBuffer.length < 256) {
                console.warn(`[Oracle Engine] Empty PDF buffer skipped for ${docTitle}`);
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
                  console.error(`[Oracle Engine] Gemini File API upload error for ${docTitle}:`, errTxt.slice(0, 220));
                }
                await new Promise(r => setTimeout(r, 1000 * attempt));
                continue;
              }

              const uploadData = await uploadRes.json();
              if (uploadData?.file?.uri) {
                newUris.push({
                  uri: uploadData.file.uri,
                  name: docTitle,
                  title: docTitle,
                  filename: fileName,
                  mimeType: 'application/pdf',
                  downloadUrl
                });
                console.log(`[Oracle Engine] Successfully ingested: "${docTitle}" (${fileName})`);
                break;
              }
            } catch (fetchErr) {
              if (attempt === 3) {
                console.error(`[Oracle Engine] Exception streaming ${docTitle}:`, fetchErr.message);
              }
              await new Promise(r => setTimeout(r, 1000 * attempt));
            }
          }
        }
      }

      if (newUris.length > 0) {
        activeOracleURIs = newUris;
        lastSyncTimestamp = Date.now();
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
// 2. CORE GROUNDED BLUEPRINT QUERY ENGINE (`queryOracle` & `handleOracleQuery`)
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
          filename: `blueprint_${idx + 1}.pdf`,
          mimeType: 'application/pdf',
          downloadUrl: null
        };
      }
      const uri = String(item.uri || item.fileUri || '').trim();
      if (!uri) return null;
      const title = String(item.title || item.name || item.filename || `Blueprint Document #${idx + 1}`).trim();
      const filename = String(item.filename || `${title.replace(/[^A-Za-z0-9._-]+/g, '_')}.pdf`).trim();
      return {
        uri,
        title,
        filename,
        mimeType: item.mimeType || 'application/pdf',
        downloadUrl: item.downloadUrl || item.url || null
      };
    })
    .filter(Boolean);
}

function buildBoundSiteEngineeringContext(boundSite) {
  if (!boundSite || !boundSite.fields) return '';
  const f = boundSite.fields;
  const siteName = String(f['Site Name'] || '').trim();
  if (!siteName) return '';

  const details = [
    `Active Court: ${siteName}`,
    f['Manufacturer'] ? `Manufacturer: ${f['Manufacturer']}` : null,
    f['Model Type'] ? `Model Type: ${f['Model Type']}` : null,
    f['Foundation Type'] ? `Foundation Type: ${f['Foundation Type']}` : null,
    f['Steel Color'] ? `Steel Color: ${f['Steel Color']}` : null,
    f['Turf Supplier'] || f['Turf Color']
      ? `Turf: ${[f['Turf Color'], f['Turf Supplier']].filter(Boolean).join(' ')}`
      : null,
    f['Lights'] ? `Lighting Configuration: ${f['Lights']}` : null,
    f['Half-Load Zone'] ? `Half-Load Zone: ${f['Half-Load Zone']}` : null
  ].filter(Boolean);

  return `\nACTIVE BOUND COURT CONTEXT:\n${details.join(' | ')}\n(Tailor your blueprint lookup to this court's Model Type, Foundation Type, and Lighting Configuration unless the installer explicitly asks about a different court model.)\n`;
}

function matchDirectDocumentDownloadCard(userQuery, fileList) {
  const lQuery = String(userQuery || '').toLowerCase();
  const isDirectDocRequest =
    /\b(send|get|download|pdf|blueprint|drawing|plan|brochure|stamped)\b/i.test(lQuery) &&
    !/\b(how|why|what|calculate|torque|psi|mpa|concrete|cure|dimension|thickness|spacing|wind|bolt|many)\b/i.test(lQuery);

  if (!isDirectDocRequest) return null;

  const matchedDoc = fileList.find(d => {
    const tLower = String(d.title || '').toLowerCase();
    const fLower = String(d.filename || '').toLowerCase();
    return (
      (tLower && (lQuery.includes(tLower) || tLower.split(/\s+/).filter(w => w.length >= 4).every(w => lQuery.includes(w)))) ||
      (fLower && lQuery.includes(fLower)) ||
      (/\bhurricane\b/i.test(lQuery) && /\bfoundation\b/i.test(lQuery) && /hurricane.*foundation/i.test(tLower)) ||
      (/\bhurricane\b/i.test(lQuery) && !/\bfoundation\b/i.test(lQuery) && /hurricane.*engineering/i.test(tLower)) ||
      (!/\bhurricane\b/i.test(lQuery) && /\bfoundation\b/i.test(lQuery) && /^foundation plans/i.test(tLower)) ||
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
    `──────────────────────────────\n` +
    `🔗 *Click to Download Official PDF:*\n` +
    `${matchedDoc.downloadUrl}\n\n` +
    `_Access authorized via Bounce Padel Engineering._`
  );
}

/**
 * Pure string-returning Technical Oracle RAG engine called directly by `server.js` V6.5.3:
 * `oracle.queryOracle(CONFIG, trimmed, getActiveOracleURIs(), site)`
 * Returns a complete WhatsApp-formatted Markdown card (so `server.js` can mirror it into the
 * caller's spoken language `['en','es','fr','sw','hi']` before sending).
 */
async function queryOracle(config, rawQuestionOrNlp, externalOracleUris = null, boundSite = null, isRetry = false) {
  let externalNormalized = normalizeOracleDescriptorList(externalOracleUris);
  let internalNormalized = normalizeOracleDescriptorList(activeOracleURIs);

  // Merge rich metadata (title, filename, downloadUrl) from internal cache when external list only passed `{ uri }`
  let fileList = externalNormalized.length > 0
    ? externalNormalized.map(ext => {
        const matchInternal = internalNormalized.find(i => i.uri === ext.uri);
        return matchInternal ? { ...ext, ...matchInternal, uri: ext.uri } : ext;
      })
    : internalNormalized;

  const isStale = lastSyncTimestamp > 0 && (Date.now() - lastSyncTimestamp > RESYNC_INTERVAL_MS);

  if (fileList.length === 0 || isStale) {
    console.log('[Oracle Engine] Memory empty or >24h stale on inbound query. Synchronizing Oracle Docs...');
    const synced = await syncOracleDocs(config, true);
    fileList = normalizeOracleDescriptorList(synced);
  }

  if (fileList.length === 0) {
    return (
      `⚠️ *TITAN OS | TECHNICAL ORACLE*\n` +
      `──────────────────────────────\n` +
      `The Technical Oracle is currently synchronizing blueprints.\n\n` +
      `Verify engineering PDFs are attached inside the *Oracle Docs* Airtable table or run \`/refresh\`.`
    );
  }

  let userQuery = 'Explain structural specifications.';
  if (typeof rawQuestionOrNlp === 'string' && rawQuestionOrNlp.trim().length > 0) {
    userQuery = rawQuestionOrNlp.trim();
  } else if (typeof rawQuestionOrNlp === 'object' && rawQuestionOrNlp !== null) {
    userQuery =
      rawQuestionOrNlp.transcript_en ||
      rawQuestionOrNlp.update_note ||
      rawQuestionOrNlp.raw_text ||
      rawQuestionOrNlp.query ||
      'Explain structural specifications.';
  }

  userQuery = userQuery.replace(/^\/(docs|specs|plan|plans|oracle)\s*/i, '').trim();
  if (!userQuery) userQuery = 'Explain structural specifications.';

  const directDownloadCard = matchDirectDocumentDownloadCard(userQuery, fileList);
  if (directDownloadCard) {
    if (metrics && typeof metrics.incrementMetric === 'function') {
      metrics.incrementMetric('oracle_queries');
    }
    return directDownloadCard;
  }

  const apiKey = String(config?.gemini?.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.warn('[Oracle Engine] Missing Gemini API key for querying.');
    return `⚠️ Technical Oracle query failed: Gemini API configuration missing.`;
  }

  const siteContextBlock = buildBoundSiteEngineeringContext(boundSite);

  const parts = fileList.map(item => ({
    file_data: {
      mime_type: item.mimeType || 'application/pdf',
      file_uri: item.uri
    }
  }));

  const prompt =
    `You are the Lead Structural Engineer and Master Technical Oracle for Bounce Padel Courts.\n` +
    `Answer the installer or executive's field engineering question based STRICTLY and EXCLUSIVELY on the attached proprietary engineering blueprints, foundation drawings, USPA Hurricane stamped plans, lighting specifications, and court manuals.\n` +
    `${siteContextBlock}\n` +
    `STRICT ENGINEERING RULES:\n` +
    `1. Ground every single number, dimension, bolt diameter/embedment, concrete thickness/PSI/MPa, wind-load rating, glass thickness/tolerance, LED wattage/mounting height, and adhesive cure rule directly in the attached documents.\n` +
    `2. Cite the specific document name inline where each specification comes from (e.g., *Standard Engineering Plans*, *Foundation Plans*, *Hurricane Engineering Plans*, *Lighting Specs*).\n` +
    `3. Where Standard Super Panoramic specs differ from Hurricane Stamped specs, clearly distinguish them so field crews never mix anchor or footing schedules.\n` +
    `4. If the answer cannot be verified within the attached documents, state clearly: "Not specified in active technical documentation." Never guess or invent engineering tolerances.\n` +
    `5. Format with clean, concise WhatsApp Markdown bullets built for trade installers standing on a concrete slab.\n\n` +
    `Question: "${userQuery}"`;

  parts.push({ text: prompt });

  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.0
    }
  };

  const candidates = buildGeminiModelCandidates(config);
  let lastErrorText = 'Gemini Oracle unavailable';

  for (const candidate of candidates) {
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

        // Autonomous 48-Hour Gemini File API URI Expiration Self-Healer
        const isExpiredFile =
          res &&
          (res.status === 400 || res.status === 403 || res.status === 404) &&
          /file|uri|expired|not[_\s-]?found|permission/i.test(errTxt);

        if (isExpiredFile && !isRetry) {
          console.warn('[Oracle Engine] Detected expired/invalid Gemini File API URIs (48h TTL). Forcing fresh File API re-upload...');
          let refreshedList = [];
          if (typeof config?.syncOracleDocs === 'function') {
            await config.syncOracleDocs(true).catch(() => {});
          }
          refreshedList = await syncOracleDocs(config, true);
          return await queryOracle(config, userQuery, refreshedList, boundSite, true);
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
      const answer = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      if (!answer) {
        lastErrorText = `${candidate.label} returned empty response`;
        continue;
      }

      if (metrics && typeof metrics.incrementMetric === 'function') {
        metrics.incrementMetric('oracle_queries');
      }

      if (/not specified in active technical documentation/i.test(answer)) {
        logOracleKnowledgeGapToDarkMatter(config, userQuery, boundSite).catch(() => {});
      }

      // Surface concise, clickable PDF links only for the most relevant blueprints so WhatsApp cards stay scannable under 4,000 chars
      const answerLower = answer.toLowerCase();
      const citedDocs = fileList.filter(d =>
        d.downloadUrl &&
        (answerLower.includes(String(d.title || '').toLowerCase()) ||
         answerLower.includes(String(d.filename || '').toLowerCase().replace(/\.pdf$/i, '')))
      );
      const docsToShow = (citedDocs.length > 0 ? citedDocs : fileList.filter(d => d.downloadUrl)).slice(0, 4);

      const docCitations = docsToShow.length > 0
        ? `\n\n──────────────────────────────\n📚 *Referenced Blueprints:*\n` +
          docsToShow.map(d => `• *${d.title}* (\`${d.filename}\`)\n  ${d.downloadUrl}`).join('\n')
        : '';

      const boundBadge = boundSite?.fields?.['Site Name']
        ? `🏟️ *Court Context:* ${String(boundSite.fields['Site Name']).trim()}${boundSite.fields['Model Type'] ? ` _(${boundSite.fields['Model Type']})_` : ''}\n──────────────────────────────\n`
        : '';

      return (
        `🧠 *TITAN OS | TECHNICAL ORACLE*\n` +
        `──────────────────────────────\n` +
        `${boundBadge}` +
        `${answer}` +
        `${docCitations}`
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
 * Alias matching `server.js` V6.5.3 secondary fallback (`oracle.answerTechnicalQuestion`)
 */
async function answerTechnicalQuestion(config, rawQuestion, oracleFileURIs = null, boundSite = null) {
  return await queryOracle(config, rawQuestion, oracleFileURIs, boundSite, false);
}

/**
 * Legacy push-style wrapper (`handleOracleQuery`) preserved for full backward compatibility
 */
async function handleOracleQuery(config, nlp, dispatchTarget, oracleFileURIs = null, sendWhatsAppMessage, isRetry = false) {
  const boundSite = (typeof nlp === 'object' && nlp !== null) ? (nlp.site || nlp.boundSite || null) : null;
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
  syncOracleDocs,
  getOracleFileURIs,
  queryOracle,
  answerTechnicalQuestion,
  handleOracleQuery
};
