import type {
  DiscoveredSpreadsheet,
  IntelligenceDataset,
  RecordStatus,
  SaveHumanReviewPayload,
  SubmitIntelligencePayload,
} from '../types/intelligence';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }
  return trimmed;
}

async function apiRequest<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed with status ${res.status}`, res.status);
  }
  return data;
}

export async function discoverSpreadsheets(accessToken: string): Promise<{
  targetName: string;
  recommendedSpreadsheet: DiscoveredSpreadsheet | null;
  spreadsheets: DiscoveredSpreadsheet[];
}> {
  return apiRequest('/api/sheets/discover', accessToken);
}

export async function fetchIntelligenceDataset(
  spreadsheetId: string,
  accessToken: string,
): Promise<IntelligenceDataset> {
  return apiRequest(`/api/sheets/${encodeURIComponent(spreadsheetId)}/records`, accessToken);
}

export async function submitIntelligenceRecord(
  spreadsheetId: string,
  payload: SubmitIntelligencePayload,
  accessToken: string,
): Promise<{
  intelligenceId: string;
  dateAdded: string;
  status: string;
  message: string;
}> {
  return apiRequest(`/api/sheets/${encodeURIComponent(spreadsheetId)}/submit`, accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function saveHumanReview(
  spreadsheetId: string,
  payload: SaveHumanReviewPayload,
  accessToken: string,
): Promise<{
  intelligenceId: string;
  humanReviewStatus: string;
  humanFeedback: string;
  updatedExistingRow: boolean;
}> {
  return apiRequest(`/api/sheets/${encodeURIComponent(spreadsheetId)}/review`, accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateRecordStatus(
  spreadsheetId: string,
  payload: { intelligenceId: string; recordStatus: RecordStatus },
  accessToken: string,
): Promise<{
  intelligenceId: string;
  recordStatus: RecordStatus;
}> {
  return apiRequest(`/api/sheets/${encodeURIComponent(spreadsheetId)}/record-status`, accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
