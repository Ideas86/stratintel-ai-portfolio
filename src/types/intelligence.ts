export type HumanReviewDecision = 'Approved' | 'Rejected' | 'Revision Requested';

export type RecordStatus = 'Active' | 'Archived';

export type HumanReviewStatusNormalized =
  | 'not_ready'
  | 'awaiting_review'
  | 'approved'
  | 'rejected'
  | 'revision_requested';

export type PipelineStage =
  | 'pending_processing'
  | 'research_complete'
  | 'strategy_complete'
  | 'ai_review_complete'
  | 'human_approved'
  | 'revision_requested'
  | 'human_rejected';

export interface IntelligenceRecord {
  intelligenceId: string;
  dateAdded: string;
  industry: string;
  company: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceText: string;
  recordStatus: RecordStatus;

  // From AI_Analysis
  aiModel: string;
  researchReport: string;
  strategyModel: string;
  strategicReport: string;

  // From Quality_Review
  reviewModel: string;
  qualityReport: string;
  aiQualityScore: string | null;
  aiQualityVerdict: string | null;
  humanReviewStatus: string;
  humanFeedback: string;

  // Derived & Integrity Metadata
  hasRawRecord: boolean;
  hasAnalysisRecord: boolean;
  hasQualityRecord: boolean;
  pipelineStage: PipelineStage;
  humanReviewStatusNormalized: HumanReviewStatusNormalized;
  isTestRecord: boolean;
  testClassificationReason: string | null;
  hasDuplicateId: boolean;
  duplicateSources: string[];
  missingFields: string[];
}

export interface DashboardMetrics {
  totalRecords: number;
  realRecordsCount: number;
  testRecordsCount: number;
  archivedRecordsCount: number;
  pendingProcessingCount: number;
  completedResearchReports: number;
  completedStrategicReports: number;
  completedQualityReports: number;
  awaitingHumanReview: number;
  requiringRevision: number;
  approvedCount: number;
  rejectedCount: number;
  duplicateIdCount: number;
}

export interface SheetSchemaStatus {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  foundSheets: {
    rawIntelligence: string | null;
    aiAnalysis: string | null;
    qualityReview: string | null;
  };
  missingSheets: string[];
  columnWarnings: string[];
  duplicateIds: { id: string; sheets: string[] }[];
}

export interface IntelligenceDataset {
  schema: SheetSchemaStatus;
  metrics: DashboardMetrics;
  records: IntelligenceRecord[];
  fetchedAt: string;
}

export interface DiscoveredSpreadsheet {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
  isRecommendedMatch: boolean;
}

export interface SubmitIntelligencePayload {
  industry: string;
  company: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceText: string;
}

export interface SaveHumanReviewPayload {
  intelligenceId: string;
  company: string;
  status: HumanReviewDecision;
  feedback: string;
}
