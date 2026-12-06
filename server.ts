import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  DashboardMetrics,
  DiscoveredSpreadsheet,
  HumanReviewDecision,
  HumanReviewStatusNormalized,
  IntelligenceDataset,
  IntelligenceRecord,
  PipelineStage,
  RecordStatus,
  SheetSchemaStatus,
} from './src/types/intelligence.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TARGET_SPREADSHEET_NAME = 'StratIntel AI - Intelligence Database';
const VALID_SPREADSHEET_ID_RE = /^[a-zA-Z0-9-_]{10,120}$/;

const EXPECTED_SHEETS = {
  rawIntelligence: 'Raw_Intelligence',
  aiAnalysis: 'AI_Analysis',
  qualityReview: 'Quality_Review',
} as const;

const RAW_COLUMNS = [
  'Intelligence_ID',
  'Date_Added',
  'Industry',
  'Company',
  'Source_Title',
  'Source_URL',
  'Source_Text',
] as const;

const ANALYSIS_COLUMNS = [
  'Intelligence_ID',
  'Company',
  'Source_URL',
  'AI_Model',
  'Research_Report',
  'Strategy_Model',
  'Strategic_Report',
] as const;

const QUALITY_COLUMNS = [
  'Intelligence_ID',
  'Company',
  'Review_Model',
  'Quality_Report',
  'Human_Review_Status',
  'Human_Feedback',
] as const;

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function getBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 10 ? token : null;
}

function validateSpreadsheetId(id: string): boolean {
  return VALID_SPREADSHEET_ID_RE.test(id);
}

function sanitizeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function columnIndexToLetter(index: number): string {
  let temp = index;
  let letter = '';
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

function escapeSheetNameForA1(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

function buildHeaderIndexMap(headerRow: unknown[]): Map<string, number> {
  const map = new Map<string, number>();
  headerRow.forEach((cell, idx) => {
    const key = normalizeHeader(cell);
    if (key && !map.has(key)) {
      map.set(key, idx);
    }
  });
  return map;
}

function getCell(row: unknown[], headerMap: Map<string, number>, columnName: string): string {
  const idx = headerMap.get(normalizeHeader(columnName));
  if (idx === undefined || idx >= row.length) return '';
  return String(row[idx] ?? '').trim();
}

function classifyTestRecord(fields: {
  intelligenceId: string;
  company: string;
  industry: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceText: string;
  explicitType?: string;
}): { isTestRecord: boolean; reason: string | null } {
  const explicit = fields.explicitType?.trim().toLowerCase() ?? '';
  if (explicit === 'test' || explicit === 'fictional' || explicit === 'true' || explicit === 'demo') {
    return { isTestRecord: true, reason: `Marked as "${fields.explicitType?.trim()}" in spreadsheet` };
  }

  const idUpper = fields.intelligenceId.toUpperCase();
  if (/^(TEST|DEMO|MOCK|SAMPLE|FICT|DUMMY)[-_]?/.test(idUpper)) {
    return { isTestRecord: true, reason: `Test identifier prefix (${fields.intelligenceId})` };
  }

  const combinedTitleCompany = `${fields.company} ${fields.sourceTitle}`.toLowerCase();
  if (/\b(fictional|test record|sample record|dummy data|mock company|test corp|acme corp|demo corp)\b/.test(combinedTitleCompany)) {
    return { isTestRecord: true, reason: 'Contains explicit fictional/test marker in title or company' };
  }

  if (/\[(test|demo|sample|fictional)\]|\((test|demo|sample|fictional)\)/i.test(combinedTitleCompany)) {
    return { isTestRecord: true, reason: 'Tagged as test/sample in title or company' };
  }

  if (fields.sourceUrl && /(^https?:\/\/)?(www\.)?(example\.com|example\.org|test\.local)(\/|$)/i.test(fields.sourceUrl)) {
    return { isTestRecord: true, reason: 'Uses placeholder example.com source URL' };
  }

  return { isTestRecord: false, reason: null };
}

function normalizeHumanReviewStatus(
  rawStatus: string,
  hasCompletedQualityReport: boolean,
): HumanReviewStatusNormalized {
  const s = rawStatus.trim().toLowerCase();
  if (s.includes('approve')) return 'approved';
  if (s.includes('reject')) return 'rejected';
  if (s.includes('revision') || s.includes('revise') || s.includes('changes')) {
    return 'revision_requested';
  }
  if (
    hasCompletedQualityReport &&
    (s === '' || s.includes('pending') || s.includes('awaiting'))
  ) {
    return 'awaiting_review';
  }
  return 'not_ready';
}

function computePipelineStage(record: {
  researchReport: string;
  strategicReport: string;
  qualityReport: string;
  humanReviewStatusNormalized: HumanReviewStatusNormalized;
}): PipelineStage {
  if (record.humanReviewStatusNormalized === 'approved') {
    return 'human_approved';
  }
  if (record.humanReviewStatusNormalized === 'revision_requested') {
    return 'revision_requested';
  }
  if (record.humanReviewStatusNormalized === 'rejected') {
    return 'human_rejected';
  }
  if (record.qualityReport.trim()) return 'ai_review_complete';
  if (record.strategicReport.trim()) return 'strategy_complete';
  if (record.researchReport.trim()) return 'research_complete';
  return 'pending_processing';
}

function extractQualityScoreAndVerdict(qualityReport: string): {
  aiQualityScore: string | null;
  aiQualityVerdict: string | null;
} {
  const text = qualityReport.trim();
  if (!text) {
    return { aiQualityScore: null, aiQualityVerdict: null };
  }

  let aiQualityScore: string | null = null;
  const scoreRegex =
    /(?:^|\n)\s*(?:[-*#]+\s*)?(?:\*\*|__)?(?:overall\s+)?(?:quality\s+|evidence\s+|reliability\s+|confidence\s+)?(?:score|rating)(?:\*\*|__)?\s*[:\-]\s*(?:\*\*|__)?([0-9]+(?:\.[0-9]+)?\s*(?:\/\s*[0-9]+|%))(?:\*\*|__)?/i;
  const scoreMatch = text.match(scoreRegex);
  if (scoreMatch?.[1]) {
    aiQualityScore = scoreMatch[1].replace(/\s+/g, '');
  }

  let aiQualityVerdict: string | null = null;
  const verdictRegex =
    /(?:^|\n)\s*(?:[-*#]+\s*)?(?:\*\*|__)?(?:overall\s+)?(?:quality\s+)?(?:verdict|recommendation|disposition|assessment)(?:\*\*|__)?\s*[:\-]\s*(?:\*\*|__)?([^\n]{2,140})/i;
  const verdictMatch = text.match(verdictRegex);
  if (verdictMatch?.[1]) {
    const cleaned = verdictMatch[1]
      .replace(/(\*\*|__)+/g, '')
      .trim()
      .replace(/[.;,]+$/, '');
    if (cleaned.length >= 2 && cleaned.length <= 120) {
      aiQualityVerdict = cleaned;
    }
  }

  return { aiQualityScore, aiQualityVerdict };
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const errObj = data.error as { message?: string; status?: string; code?: number } | undefined;
    const message = errObj?.message || `Google API error (${res.status})`;
    const error = new Error(message) as Error & { statusCode?: number; googleStatus?: string };
    error.statusCode = res.status;
    error.googleStatus = errObj?.status;
    throw error;
  }

  return data;
}

function matchSheetTitle(availableTitles: string[], target: string): string | null {
  if (availableTitles.includes(target)) return target;
  const normalizedTarget = normalizeHeader(target);
  return availableTitles.find((t) => normalizeHeader(t) === normalizedTarget) ?? null;
}

async function fetchSpreadsheetDataset(spreadsheetId: string, accessToken: string): Promise<IntelligenceDataset> {
  const meta = (await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,properties.title,spreadsheetUrl,sheets.properties(sheetId,title)`,
    accessToken,
  )) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  };

  const availableTitles = (meta.sheets ?? [])
    .map((s) => s.properties?.title ?? '')
    .filter(Boolean);

  const rawTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.rawIntelligence);
  const analysisTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.aiAnalysis);
  const qualityTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.qualityReview);

  const missingSheets: string[] = [];
  if (!rawTab) missingSheets.push(EXPECTED_SHEETS.rawIntelligence);
  if (!analysisTab) missingSheets.push(EXPECTED_SHEETS.aiAnalysis);
  if (!qualityTab) missingSheets.push(EXPECTED_SHEETS.qualityReview);

  const ranges: string[] = [];
  if (rawTab) ranges.push(`${escapeSheetNameForA1(rawTab)}!A:Z`);
  if (analysisTab) ranges.push(`${escapeSheetNameForA1(analysisTab)}!A:Z`);
  if (qualityTab) ranges.push(`${escapeSheetNameForA1(qualityTab)}!A:Z`);

  const valuesByTab = new Map<string, unknown[][]>();

  if (ranges.length > 0) {
    const params = new URLSearchParams();
    ranges.forEach((r) => params.append('ranges', r));
    params.append('majorDimension', 'ROWS');

    const batchRes = (await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${params.toString()}`,
      accessToken,
    )) as {
      valueRanges?: { range?: string; values?: unknown[][] }[];
    };

    const valueRanges = batchRes.valueRanges ?? [];
    let cursor = 0;
    if (rawTab) {
      valuesByTab.set(rawTab, valueRanges[cursor++]?.values ?? []);
    }
    if (analysisTab) {
      valuesByTab.set(analysisTab, valueRanges[cursor++]?.values ?? []);
    }
    if (qualityTab) {
      valuesByTab.set(qualityTab, valueRanges[cursor++]?.values ?? []);
    }
  }

  const columnWarnings: string[] = [];
  const validateHeaders = (tabName: string | null, rows: unknown[][], expected: readonly string[]) => {
    if (!tabName) return new Map<string, number>();
    if (rows.length === 0) {
      columnWarnings.push(`Worksheet "${tabName}" is empty (no header row found).`);
      return new Map<string, number>();
    }
    const headerMap = buildHeaderIndexMap(rows[0]);
    const missingCols = expected.filter((col) => !headerMap.has(normalizeHeader(col)));
    if (missingCols.length > 0) {
      columnWarnings.push(`Worksheet "${tabName}" is missing column(s): ${missingCols.join(', ')}`);
    }
    return headerMap;
  };

  const rawRows = rawTab ? valuesByTab.get(rawTab) ?? [] : [];
  const analysisRows = analysisTab ? valuesByTab.get(analysisTab) ?? [] : [];
  const qualityRows = qualityTab ? valuesByTab.get(qualityTab) ?? [] : [];

  const rawHeader = validateHeaders(rawTab, rawRows, RAW_COLUMNS);
  const analysisHeader = validateHeaders(analysisTab, analysisRows, ANALYSIS_COLUMNS);
  const qualityHeader = validateHeaders(qualityTab, qualityRows, QUALITY_COLUMNS);

  const duplicateMap = new Map<string, Set<string>>();
  const markDuplicate = (id: string, sheetLabel: string) => {
    if (!duplicateMap.has(id)) duplicateMap.set(id, new Set());
    duplicateMap.get(id)!.add(sheetLabel);
  };

  interface RawEntry {
    intelligenceId: string;
    dateAdded: string;
    industry: string;
    company: string;
    sourceTitle: string;
    sourceUrl: string;
    sourceText: string;
    recordStatus: RecordStatus;
    explicitType: string;
  }

  interface AnalysisEntry {
    intelligenceId: string;
    company: string;
    sourceUrl: string;
    aiModel: string;
    researchReport: string;
    strategyModel: string;
    strategicReport: string;
  }

  interface QualityEntry {
    intelligenceId: string;
    company: string;
    reviewModel: string;
    qualityReport: string;
    humanReviewStatus: string;
    humanFeedback: string;
  }

  const rawMap = new Map<string, RawEntry>();
  const orderedIds: string[] = [];

  for (let i = 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;
    const id = getCell(row, rawHeader, 'Intelligence_ID');
    if (!id) continue;
    if (rawMap.has(id)) {
      markDuplicate(id, EXPECTED_SHEETS.rawIntelligence);
    } else {
      orderedIds.push(id);
      const rawRecordStatus = getCell(row, rawHeader, 'Record_Status').toLowerCase();
      const recordStatus: RecordStatus =
        rawRecordStatus === 'archived' ? 'Archived' : 'Active';
      rawMap.set(id, {
        intelligenceId: id,
        dateAdded: getCell(row, rawHeader, 'Date_Added'),
        industry: getCell(row, rawHeader, 'Industry'),
        company: getCell(row, rawHeader, 'Company'),
        sourceTitle: getCell(row, rawHeader, 'Source_Title'),
        sourceUrl: getCell(row, rawHeader, 'Source_URL'),
        sourceText: getCell(row, rawHeader, 'Source_Text'),
        recordStatus,
        explicitType:
          getCell(row, rawHeader, 'Record_Type') ||
          getCell(row, rawHeader, 'Is_Test') ||
          getCell(row, rawHeader, 'Environment'),
      });
    }
  }

  const analysisMap = new Map<string, AnalysisEntry>();
  for (let i = 1; i < analysisRows.length; i++) {
    const row = analysisRows[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;
    const id = getCell(row, analysisHeader, 'Intelligence_ID');
    if (!id) continue;
    if (analysisMap.has(id)) {
      markDuplicate(id, EXPECTED_SHEETS.aiAnalysis);
    } else {
      if (!rawMap.has(id) && !orderedIds.includes(id)) {
        orderedIds.push(id);
      }
      analysisMap.set(id, {
        intelligenceId: id,
        company: getCell(row, analysisHeader, 'Company'),
        sourceUrl: getCell(row, analysisHeader, 'Source_URL'),
        aiModel: getCell(row, analysisHeader, 'AI_Model'),
        researchReport: getCell(row, analysisHeader, 'Research_Report'),
        strategyModel: getCell(row, analysisHeader, 'Strategy_Model'),
        strategicReport: getCell(row, analysisHeader, 'Strategic_Report'),
      });
    }
  }

  const qualityMap = new Map<string, QualityEntry>();
  for (let i = 1; i < qualityRows.length; i++) {
    const row = qualityRows[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;
    const id = getCell(row, qualityHeader, 'Intelligence_ID');
    if (!id) continue;
    if (qualityMap.has(id)) {
      markDuplicate(id, EXPECTED_SHEETS.qualityReview);
    } else {
      if (!rawMap.has(id) && !orderedIds.includes(id)) {
        orderedIds.push(id);
      }
      qualityMap.set(id, {
        intelligenceId: id,
        company: getCell(row, qualityHeader, 'Company'),
        reviewModel: getCell(row, qualityHeader, 'Review_Model'),
        qualityReport: getCell(row, qualityHeader, 'Quality_Report'),
        humanReviewStatus: getCell(row, qualityHeader, 'Human_Review_Status'),
        humanFeedback: getCell(row, qualityHeader, 'Human_Feedback'),
      });
    }
  }

  const records: IntelligenceRecord[] = orderedIds.map((id) => {
    const raw = rawMap.get(id);
    const analysis = analysisMap.get(id);
    const quality = qualityMap.get(id);

    const company = raw?.company || analysis?.company || quality?.company || '';
    const sourceUrl = sanitizeHttpUrl(raw?.sourceUrl || analysis?.sourceUrl || '');
    const researchReport = analysis?.researchReport || '';
    const strategicReport = analysis?.strategicReport || '';
    const qualityReport = quality?.qualityReport || '';
    const humanReviewStatus = quality?.humanReviewStatus || '';

    const hasCompletedQualityReport = Boolean(qualityReport.trim());
    const humanReviewStatusNormalized = normalizeHumanReviewStatus(
      humanReviewStatus,
      hasCompletedQualityReport,
    );
    const pipelineStage = computePipelineStage({
      researchReport,
      strategicReport,
      qualityReport,
      humanReviewStatusNormalized,
    });
    const { aiQualityScore, aiQualityVerdict } = extractQualityScoreAndVerdict(qualityReport);

    const testCheck = classifyTestRecord({
      intelligenceId: id,
      company,
      industry: raw?.industry || '',
      sourceTitle: raw?.sourceTitle || '',
      sourceUrl: raw?.sourceUrl || analysis?.sourceUrl || '',
      sourceText: raw?.sourceText || '',
      explicitType: raw?.explicitType,
    });

    const dupSet = duplicateMap.get(id);
    const missingFields: string[] = [];
    if (!raw) missingFields.push('Raw_Intelligence row');
    if (!researchReport) missingFields.push('Research_Report');
    if (!strategicReport) missingFields.push('Strategic_Report');
    if (!qualityReport) missingFields.push('Quality_Report');

    return {
      intelligenceId: id,
      dateAdded: raw?.dateAdded || '',
      industry: raw?.industry || '',
      company,
      sourceTitle: raw?.sourceTitle || '',
      sourceUrl,
      sourceText: raw?.sourceText || '',
      recordStatus: raw?.recordStatus ?? 'Active',
      aiModel: analysis?.aiModel || '',
      researchReport,
      strategyModel: analysis?.strategyModel || '',
      strategicReport,
      reviewModel: quality?.reviewModel || '',
      qualityReport,
      aiQualityScore,
      aiQualityVerdict,
      humanReviewStatus,
      humanFeedback: quality?.humanFeedback || '',
      hasRawRecord: Boolean(raw),
      hasAnalysisRecord: Boolean(analysis),
      hasQualityRecord: Boolean(quality),
      pipelineStage,
      humanReviewStatusNormalized,
      isTestRecord: testCheck.isTestRecord,
      testClassificationReason: testCheck.reason,
      hasDuplicateId: Boolean(dupSet && dupSet.size > 0),
      duplicateSources: dupSet ? Array.from(dupSet) : [],
      missingFields,
    };
  });

  // Sort records newest Date_Added first (preserving original relative order on tie/missing)
  records.sort((a, b) => {
    const ta = Date.parse(a.dateAdded);
    const tb = Date.parse(b.dateAdded);
    if (!Number.isNaN(ta) && !Number.isNaN(tb)) return tb - ta;
    if (!Number.isNaN(tb)) return 1;
    if (!Number.isNaN(ta)) return -1;
    return b.dateAdded.localeCompare(a.dateAdded);
  });

  const activeRecords = records.filter((r) => r.recordStatus !== 'Archived');
  const archivedRecordsCount = records.length - activeRecords.length;

  const metrics: DashboardMetrics = {
    totalRecords: activeRecords.length,
    realRecordsCount: activeRecords.filter((r) => !r.isTestRecord).length,
    testRecordsCount: activeRecords.filter((r) => r.isTestRecord).length,
    archivedRecordsCount,
    pendingProcessingCount: activeRecords.filter(
      (r) => r.pipelineStage === 'pending_processing',
    ).length,
    completedResearchReports: activeRecords.filter((r) => Boolean(r.researchReport)).length,
    completedStrategicReports: activeRecords.filter((r) => Boolean(r.strategicReport)).length,
    completedQualityReports: activeRecords.filter((r) => Boolean(r.qualityReport)).length,
    awaitingHumanReview: activeRecords.filter(
      (r) =>
        Boolean(r.qualityReport.trim()) &&
        r.humanReviewStatusNormalized === 'awaiting_review',
    ).length,
    requiringRevision: activeRecords.filter(
      (r) => r.humanReviewStatusNormalized === 'revision_requested',
    ).length,
    approvedCount: activeRecords.filter((r) => r.humanReviewStatusNormalized === 'approved')
      .length,
    rejectedCount: activeRecords.filter((r) => r.humanReviewStatusNormalized === 'rejected')
      .length,
    duplicateIdCount: duplicateMap.size,
  };

  const schema: SheetSchemaStatus = {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.properties?.title || 'Untitled Spreadsheet',
    spreadsheetUrl: meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}`,
    foundSheets: {
      rawIntelligence: rawTab,
      aiAnalysis: analysisTab,
      qualityReview: qualityTab,
    },
    missingSheets,
    columnWarnings,
    duplicateIds: Array.from(duplicateMap.entries()).map(([id, sheets]) => ({
      id,
      sheets: Array.from(sheets),
    })),
  };

  return {
    schema,
    metrics,
    records,
    fetchedAt: new Date().toISOString(),
  };
}

function generateUniqueIntelligenceId(existingIds: Set<string>): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const candidate = `SI-${datePart}-${suffix}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `SI-${datePart}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Discover Google Sheets files accessible to the authenticated user
  app.get('/api/sheets/discover', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    try {
      const params = new URLSearchParams({
        q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
        fields: 'files(id,name,modifiedTime,webViewLink)',
        orderBy: 'modifiedTime desc',
        pageSize: '50',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      });

      const data = (await googleFetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        token,
      )) as {
        files?: { id: string; name: string; modifiedTime?: string; webViewLink?: string }[];
      };

      const targetLower = TARGET_SPREADSHEET_NAME.toLowerCase();
      const files: DiscoveredSpreadsheet[] = (data.files ?? []).map((f) => {
        const nameLower = f.name.trim().toLowerCase();
        return {
          id: f.id,
          name: f.name,
          modifiedTime: f.modifiedTime,
          webViewLink: f.webViewLink,
          isRecommendedMatch:
            nameLower === targetLower ||
            (nameLower.includes('stratintel') && nameLower.includes('intelligence database')),
        };
      });

      // Place recommended match first
      files.sort((a, b) => Number(b.isRecommendedMatch) - Number(a.isRecommendedMatch));

      res.json({
        targetName: TARGET_SPREADSHEET_NAME,
        recommendedSpreadsheet: files.find((f) => f.isRecommendedMatch) ?? null,
        spreadsheets: files,
      });
    } catch (err) {
      const error = err as Error & { statusCode?: number };
      const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;
      res.status(status).json({ error: error.message || 'Failed to search Google Drive spreadsheets.' });
    }
  });

  // Read and join Raw_Intelligence, AI_Analysis, and Quality_Review
  app.get('/api/sheets/:spreadsheetId/records', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    const { spreadsheetId } = req.params;
    if (!validateSpreadsheetId(spreadsheetId)) {
      return res.status(400).json({ error: 'Invalid Google Spreadsheet ID format.' });
    }

    try {
      const dataset = await fetchSpreadsheetDataset(spreadsheetId, token);
      res.json(dataset);
    } catch (err) {
      const error = err as Error & { statusCode?: number };
      const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;
      res.status(status).json({ error: error.message || 'Failed to read spreadsheet data.' });
    }
  });

  // Submit new raw intelligence record to Raw_Intelligence worksheet
  app.post('/api/sheets/:spreadsheetId/submit', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    const { spreadsheetId } = req.params;
    if (!validateSpreadsheetId(spreadsheetId)) {
      return res.status(400).json({ error: 'Invalid Google Spreadsheet ID format.' });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const industry = String(body.industry ?? '').trim();
    const company = String(body.company ?? '').trim();
    const sourceTitle = String(body.sourceTitle ?? '').trim();
    const rawSourceUrl = String(body.sourceUrl ?? '').trim();
    const sourceText = String(body.sourceText ?? '').trim();

    if (!industry || !company || !sourceTitle || !sourceText) {
      return res.status(400).json({
        error: 'Industry, Company, Source Title, and Source Text are required fields.',
      });
    }

    let safeUrl = '';
    if (rawSourceUrl) {
      safeUrl = sanitizeHttpUrl(rawSourceUrl);
      if (!safeUrl) {
        return res.status(400).json({
          error: 'Source URL must be a valid http:// or https:// web address.',
        });
      }
    }

    try {
      const meta = (await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties.title`,
        token,
      )) as { sheets?: { properties?: { title?: string } }[] };

      const availableTitles = (meta.sheets ?? [])
        .map((s) => s.properties?.title ?? '')
        .filter(Boolean);
      const rawTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.rawIntelligence);

      if (!rawTab) {
        return res.status(400).json({
          error: `Worksheet "${EXPECTED_SHEETS.rawIntelligence}" was not found in this spreadsheet.`,
        });
      }

      const existingRes = (await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(rawTab)}!A:Z`)}`,
        token,
      )) as { values?: unknown[][] };

      const rows = existingRes.values ?? [];
      let headerRow = rows[0] ?? [];
      let headerMap = buildHeaderIndexMap(headerRow);

      // If worksheet is completely empty, initialize standard header row
      if (rows.length === 0 || headerMap.size === 0) {
        headerRow = [...RAW_COLUMNS];
        headerMap = buildHeaderIndexMap(headerRow);
        await googleFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(rawTab)}!A1`)}?valueInputOption=RAW`,
          token,
          {
            method: 'PUT',
            body: JSON.stringify({ values: [headerRow] }),
          },
        );
      }

      const existingIds = new Set<string>();
      for (let i = 1; i < rows.length; i++) {
        const id = getCell(rows[i], headerMap, 'Intelligence_ID');
        if (id) existingIds.add(id);
      }

      const intelligenceId = generateUniqueIntelligenceId(existingIds);
      const dateAdded = new Date().toISOString().slice(0, 10);

      const fieldMap: Record<string, string> = {
        intelligence_id: intelligenceId,
        date_added: dateAdded,
        industry,
        company,
        source_title: sourceTitle,
        source_url: safeUrl,
        source_text: sourceText,
        record_status: 'Active',
      };

      const maxColCount = Math.max(headerRow.length, RAW_COLUMNS.length);
      const newRow = new Array<string>(maxColCount).fill('');

      for (const [key, val] of Object.entries(fieldMap)) {
        const idx = headerMap.get(key);
        if (idx !== undefined) {
          newRow[idx] = val;
        }
      }

      await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(rawTab)}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        token,
        {
          method: 'POST',
          body: JSON.stringify({ values: [newRow] }),
        },
      );

      res.status(201).json({
        intelligenceId,
        dateAdded,
        status: 'pending_processing',
        message: 'Intelligence submitted to Raw_Intelligence and awaiting Make.com automation processing.',
      });
    } catch (err) {
      const error = err as Error & { statusCode?: number };
      const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;
      res.status(status).json({ error: error.message || 'Failed to save submission to Google Sheets.' });
    }
  });

  // Update or insert Human Review decision and feedback in Quality_Review worksheet
  app.post('/api/sheets/:spreadsheetId/review', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    const { spreadsheetId } = req.params;
    if (!validateSpreadsheetId(spreadsheetId)) {
      return res.status(400).json({ error: 'Invalid Google Spreadsheet ID format.' });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const intelligenceId = String(body.intelligenceId ?? '').trim();
    const company = String(body.company ?? '').trim();
    const statusInput = String(body.status ?? '').trim() as HumanReviewDecision;
    const feedback = String(body.feedback ?? '').trim();

    const allowedStatuses: HumanReviewDecision[] = ['Approved', 'Rejected', 'Revision Requested'];
    if (!intelligenceId) {
      return res.status(400).json({ error: 'Intelligence_ID is required.' });
    }
    if (!allowedStatuses.includes(statusInput)) {
      return res.status(400).json({
        error: 'Human review status must be Approved, Rejected, or Revision Requested.',
      });
    }

    try {
      const meta = (await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties.title`,
        token,
      )) as { sheets?: { properties?: { title?: string } }[] };

      const availableTitles = (meta.sheets ?? [])
        .map((s) => s.properties?.title ?? '')
        .filter(Boolean);
      const qualityTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.qualityReview);

      if (!qualityTab) {
        return res.status(400).json({
          error: `Worksheet "${EXPECTED_SHEETS.qualityReview}" was not found in this spreadsheet.`,
        });
      }

      const existingRes = (await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(qualityTab)}!A:Z`)}`,
        token,
      )) as { values?: unknown[][] };

      const rows = existingRes.values ?? [];
      let headerRow = rows[0] ?? [];
      let headerMap = buildHeaderIndexMap(headerRow);

      if (rows.length === 0 || headerMap.size === 0) {
        headerRow = [...QUALITY_COLUMNS];
        headerMap = buildHeaderIndexMap(headerRow);
        await googleFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(qualityTab)}!A1`)}?valueInputOption=RAW`,
          token,
          {
            method: 'PUT',
            body: JSON.stringify({ values: [headerRow] }),
          },
        );
      }

      const idColIdx = headerMap.get('intelligence_id');
      const statusColIdx = headerMap.get('human_review_status');
      const feedbackColIdx = headerMap.get('human_feedback');

      if (idColIdx === undefined || statusColIdx === undefined || feedbackColIdx === undefined) {
        return res.status(400).json({
          error: `Worksheet "${qualityTab}" must include Intelligence_ID, Human_Review_Status, and Human_Feedback columns.`,
        });
      }

      let matchedRowNumber: number | null = null;
      for (let i = 1; i < rows.length; i++) {
        const rowId = String(rows[i]?.[idColIdx] ?? '').trim();
        if (rowId === intelligenceId) {
          matchedRowNumber = i + 1; // 1-indexed sheet row
          break;
        }
      }

      if (matchedRowNumber !== null) {
        const statusRange = `${escapeSheetNameForA1(qualityTab)}!${columnIndexToLetter(statusColIdx)}${matchedRowNumber}`;
        const feedbackRange = `${escapeSheetNameForA1(qualityTab)}!${columnIndexToLetter(feedbackColIdx)}${matchedRowNumber}`;

        await googleFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
          token,
          {
            method: 'POST',
            body: JSON.stringify({
              valueInputOption: 'RAW',
              data: [
                { range: statusRange, values: [[statusInput]] },
                { range: feedbackRange, values: [[feedback]] },
              ],
            }),
          },
        );
      } else {
        const maxColCount = Math.max(headerRow.length, QUALITY_COLUMNS.length);
        const newRow = new Array<string>(maxColCount).fill('');
        newRow[idColIdx] = intelligenceId;
        const companyColIdx = headerMap.get('company');
        if (companyColIdx !== undefined) newRow[companyColIdx] = company;
        newRow[statusColIdx] = statusInput;
        newRow[feedbackColIdx] = feedback;

        await googleFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(qualityTab)}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
          token,
          {
            method: 'POST',
            body: JSON.stringify({ values: [newRow] }),
          },
        );
      }

      res.json({
        intelligenceId,
        humanReviewStatus: statusInput,
        humanFeedback: feedback,
        updatedExistingRow: matchedRowNumber !== null,
      });
    } catch (err) {
      const error = err as Error & { statusCode?: number };
      const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;
      res.status(status).json({ error: error.message || 'Failed to save human review decision.' });
    }
  });

  // Archive or restore an intelligence record in Raw_Intelligence (Record_Status in column H)
  app.post('/api/sheets/:spreadsheetId/record-status', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    const { spreadsheetId } = req.params;
    if (!validateSpreadsheetId(spreadsheetId)) {
      return res.status(400).json({ error: 'Invalid Google Spreadsheet ID format.' });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const intelligenceId = String(body.intelligenceId ?? '').trim();
    const nextStatus = String(body.recordStatus ?? '').trim() as RecordStatus;

    if (!intelligenceId) {
      return res.status(400).json({ error: 'Intelligence_ID is required.' });
    }
    if (nextStatus !== 'Active' && nextStatus !== 'Archived') {
      return res.status(400).json({ error: 'Record_Status must be Active or Archived.' });
    }

    try {
      const meta = (await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties.title`,
        token,
      )) as { sheets?: { properties?: { title?: string } }[] };

      const availableTitles = (meta.sheets ?? [])
        .map((s) => s.properties?.title ?? '')
        .filter(Boolean);
      const rawTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.rawIntelligence);
      const qualityTab = matchSheetTitle(availableTitles, EXPECTED_SHEETS.qualityReview);

      if (!rawTab) {
        return res.status(400).json({
          error: `Worksheet "${EXPECTED_SHEETS.rawIntelligence}" was not found in this spreadsheet.`,
        });
      }

      // If archiving, verify that Quality_Report is completed for this Intelligence_ID
      if (nextStatus === 'Archived') {
        if (!qualityTab) {
          return res.status(400).json({
            error: 'Only records that have completed AI quality review can be archived.',
          });
        }

        const qualityRes = (await googleFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(qualityTab)}!A:Z`)}`,
          token,
        )) as { values?: unknown[][] };
        const qRows = qualityRes.values ?? [];
        const qHeader = qRows.length > 0 ? buildHeaderIndexMap(qRows[0]) : new Map<string, number>();

        let hasCompletedQuality = false;
        for (let i = 1; i < qRows.length; i++) {
          if (getCell(qRows[i], qHeader, 'Intelligence_ID') === intelligenceId) {
            if (getCell(qRows[i], qHeader, 'Quality_Report').trim()) {
              hasCompletedQuality = true;
            }
            break;
          }
        }

        if (!hasCompletedQuality) {
          return res.status(400).json({
            error: 'Only records that have completed AI quality review can be archived.',
          });
        }
      }

      const existingRes = (await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(rawTab)}!A:Z`)}`,
        token,
      )) as { values?: unknown[][] };

      const rows = existingRes.values ?? [];
      if (rows.length === 0) {
        return res.status(404).json({ error: `Worksheet "${rawTab}" has no header or records.` });
      }

      const headerRow = rows[0] ?? [];
      const headerMap = buildHeaderIndexMap(headerRow);
      const idColIdx = headerMap.get('intelligence_id');
      if (idColIdx === undefined) {
        return res.status(400).json({
          error: `Worksheet "${rawTab}" is missing the Intelligence_ID column.`,
        });
      }

      let matchedRowNumber: number | null = null;
      for (let i = 1; i < rows.length; i++) {
        const rowId = String(rows[i]?.[idColIdx] ?? '').trim();
        if (rowId === intelligenceId) {
          matchedRowNumber = i + 1;
          break;
        }
      }

      if (matchedRowNumber === null) {
        return res.status(404).json({
          error: `Record "${intelligenceId}" was not found in ${rawTab}.`,
        });
      }

      let statusColIdx = headerMap.get('record_status');
      if (statusColIdx === undefined) {
        // Place Record_Status in Column H (index 7) if vacant, otherwise next available column
        const columnHIndex = 7;
        const cellH1 = String(headerRow[columnHIndex] ?? '').trim();
        statusColIdx = cellH1 === '' ? columnHIndex : Math.max(headerRow.length, columnHIndex);

        const headerCellRange = `${escapeSheetNameForA1(rawTab)}!${columnIndexToLetter(statusColIdx)}1`;
        await googleFetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(headerCellRange)}?valueInputOption=RAW`,
          token,
          {
            method: 'PUT',
            body: JSON.stringify({ values: [['Record_Status']] }),
          },
        );
      }

      const targetCellRange = `${escapeSheetNameForA1(rawTab)}!${columnIndexToLetter(statusColIdx)}${matchedRowNumber}`;
      await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(targetCellRange)}?valueInputOption=RAW`,
        token,
        {
          method: 'PUT',
          body: JSON.stringify({ values: [[nextStatus]] }),
        },
      );

      res.json({
        intelligenceId,
        recordStatus: nextStatus,
      });
    } catch (err) {
      const error = err as Error & { statusCode?: number };
      const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;
      res.status(status).json({ error: error.message || 'Failed to update Record_Status.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`StratIntel AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
