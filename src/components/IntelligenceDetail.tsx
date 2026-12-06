import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  HumanReviewDecision,
  IntelligenceRecord,
} from '../types/intelligence';
import { ConfirmDialog } from './ConfirmDialog';
import { SafeReportView } from './SafeReportView';
import {
  getPipelineStageMeta,
  HumanStatusText,
  RecordOriginText,
} from './StatusIndicator';

interface IntelligenceDetailProps {
  record: IntelligenceRecord;
  onBack: () => void;
  onRequestArchive: (record: IntelligenceRecord) => void;
  onRequestRestore: (record: IntelligenceRecord) => void;
  onSaveReview: (payload: {
    intelligenceId: string;
    company: string;
    status: HumanReviewDecision;
    feedback: string;
  }) => Promise<void>;
}

const DECISION_OPTIONS: {
  value: HumanReviewDecision;
  label: string;
  description: string;
}[] = [
  {
    value: 'Approved',
    label: 'Approve',
    description: 'Endorse findings and strategic recommendations for executive use.',
  },
  {
    value: 'Revision Requested',
    label: 'Request Revision',
    description: 'Flag gaps or evidence concerns requiring rework before approval.',
  },
  {
    value: 'Rejected',
    label: 'Reject',
    description: 'Decline recommendation or mark intelligence as non-actionable.',
  },
];

export function IntelligenceDetail({
  record,
  onBack,
  onRequestArchive,
  onRequestRestore,
  onSaveReview,
}: IntelligenceDetailProps) {
  const initialDecision = (): HumanReviewDecision => {
    if (record.humanReviewStatusNormalized === 'approved') return 'Approved';
    if (record.humanReviewStatusNormalized === 'rejected') return 'Rejected';
    if (record.humanReviewStatusNormalized === 'revision_requested') {
      return 'Revision Requested';
    }
    return 'Approved';
  };

  const [selectedDecision, setSelectedDecision] = useState<HumanReviewDecision>(initialDecision);
  const [feedback, setFeedback] = useState(record.humanFeedback);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [activeReportTab, setActiveReportTab] = useState<
    'research' | 'strategy' | 'quality' | 'source'
  >('research');

  useEffect(() => {
    setSelectedDecision(initialDecision());
    setFeedback(record.humanFeedback);
    setSaveError(null);
    setSaveSuccess(null);
  }, [record.intelligenceId, record.humanReviewStatus, record.humanFeedback]);

  const stageMeta = getPipelineStageMeta(record.pipelineStage);

  const handleConfirmSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      await onSaveReview({
        intelligenceId: record.intelligenceId,
        company: record.company,
        status: selectedDecision,
        feedback: feedback.trim(),
      });
      setConfirmOpen(false);
      setSaveSuccess(`Saved "${selectedDecision}" to Quality_Review.`);
    } catch (err) {
      setConfirmOpen(false);
      setSaveError(err instanceof Error ? err.message : 'Failed to save human review.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Intelligence Library</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {record.recordStatus === 'Archived' ? (
            <button
              type="button"
              onClick={() => onRequestRestore(record)}
              className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore to Active Library</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!record.qualityReport.trim() || !record.hasRawRecord}
              onClick={() => onRequestArchive(record)}
              title={
                record.qualityReport.trim() && record.hasRawRecord
                  ? 'Archive this intelligence record'
                  : 'Only records with completed AI quality review can be archived'
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archive Record</span>
            </button>
          )}

          {record.sourceUrl && (
            <a
              href={record.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              <span>Open Supporting Source</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {/* Record Header */}
      <header className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="font-mono font-medium text-slate-700 tabular-nums">
            {record.intelligenceId}
          </span>
          <span aria-hidden="true">·</span>
          <span>{record.industry || 'Unspecified Industry'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Added {record.dateAdded || 'Date unavailable'}
          </span>
          <span aria-hidden="true">·</span>
          <RecordOriginText
            isTestRecord={record.isTestRecord}
            reason={record.testClassificationReason}
          />
          {record.recordStatus === 'Archived' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">Archived</span>
            </>
          )}
        </div>

        <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900">
          {record.company || 'Unspecified Company'}
        </h2>
        <p className="mt-1 text-base text-slate-600">
          {record.sourceTitle || 'Untitled Intelligence Source'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs">
          <div>
            <span className="text-slate-500">Pipeline Status: </span>
            <span className={`font-medium ${stageMeta.textClass}`}>{stageMeta.label}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Human Review: </span>
            <HumanStatusText status={record.humanReviewStatusNormalized} />
          </div>
          <div>
            <span className="text-slate-500">Record Status: </span>
            <span className="font-medium text-slate-800">{record.recordStatus}</span>
          </div>
        </div>

        {record.pipelineStage === 'pending_processing' && (
          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
            This record is queued in <span className="font-mono text-slate-800">Raw_Intelligence</span> for
            the existing Make.com workflow. Submitting intelligence does not immediately trigger AI
            processing while Make.com scheduling is inactive.
          </div>
        )}

        {(record.hasDuplicateId || !record.hasRawRecord) && (
          <div className="mt-4 flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-0.5">
              {record.hasDuplicateId && (
                <p>
                  Duplicate Intelligence_ID detected in: {record.duplicateSources.join(', ')}.
                  Displaying the first matching row.
                </p>
              )}
              {!record.hasRawRecord && (
                <p>
                  No matching row was found in Raw_Intelligence for this Intelligence_ID.
                </p>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Two-Column Briefing + Human Governance Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left 8 Columns: Intelligence Reports & Source Material */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white">
            {/* Report Navigation Tabs */}
            <div
              className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/60 px-4 py-2.5"
              role="tablist"
              aria-label="Intelligence Briefing Sections"
            >
              {(
                [
                  { id: 'research', label: 'Research Analyst Report' },
                  { id: 'strategy', label: 'Business Strategist Report' },
                  { id: 'quality', label: 'AI Quality Review' },
                  { id: 'source', label: 'Original Source Material' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeReportTab === tab.id}
                  onClick={() => setActiveReportTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeReportTab === tab.id
                      ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Active Report Content */}
            <div className="p-6">
              {activeReportTab === 'research' && (
                <section aria-label="Research Analyst Report">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                    <h3 className="text-base font-semibold text-slate-900">
                      Research Analyst Report
                    </h3>
                    <span className="font-mono text-xs text-slate-500">
                      Model: {record.aiModel || 'Not yet recorded'}
                    </span>
                  </div>
                  <SafeReportView
                    text={record.researchReport}
                    emptyMessage="No Research Analyst report has been generated yet. Waiting for the Make.com automation to populate AI_Analysis."
                  />
                </section>
              )}

              {activeReportTab === 'strategy' && (
                <section aria-label="Business Strategist Report">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                    <h3 className="text-base font-semibold text-slate-900">
                      Business Strategist Report
                    </h3>
                    <span className="font-mono text-xs text-slate-500">
                      Model: {record.strategyModel || 'Not yet recorded'}
                    </span>
                  </div>
                  <SafeReportView
                    text={record.strategicReport}
                    emptyMessage="No Business Strategist report has been generated yet. Waiting for the Make.com automation to populate AI_Analysis."
                  />
                </section>
              )}

              {activeReportTab === 'quality' && (
                <section aria-label="AI Quality Reviewer Report">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        AI Quality Review
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        AI-generated assessment — not an independently verified accuracy score. Separate from human executive decisions.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-500">
                      Model: {record.reviewModel || 'Not yet recorded'}
                    </span>
                  </div>

                  {(record.aiQualityScore || record.aiQualityVerdict) && (
                    <div className="mb-5 grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                      <div>
                        <div className="text-[11px] font-medium text-slate-500">
                          AI Quality Score (AI-generated assessment)
                        </div>
                        <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                          {record.aiQualityScore || 'Not specified'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-slate-500">
                          AI Quality Verdict (AI-generated assessment)
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          {record.aiQualityVerdict || 'Not specified'}
                        </div>
                      </div>
                      <p className="sm:col-span-2 text-[11px] text-slate-500">
                        Extracted from the automated Quality Reviewer output; not an independently verified accuracy score.
                      </p>
                    </div>
                  )}

                  <SafeReportView
                    text={record.qualityReport}
                    emptyMessage="No AI Quality Review report has been recorded yet in Quality_Review."
                  />
                </section>
              )}

              {activeReportTab === 'source' && (
                <section aria-label="Original Source Material">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                    <h3 className="text-base font-semibold text-slate-900">
                      Original Source Material
                    </h3>
                    {record.sourceUrl ? (
                      <a
                        href={record.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                      >
                        <span className="max-w-xs truncate">{record.sourceUrl}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">No source URL provided</span>
                    )}
                  </div>
                  <SafeReportView
                    text={record.sourceText}
                    emptyMessage="No source text was found in Raw_Intelligence for this record."
                  />
                </section>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Separate AI Provenance + Human Review Panel */}
        <aside className="lg:col-span-4 space-y-6">
          {/* AI Review Summary vs Human Decision Separation */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                AI Review &amp; Model Provenance
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Automated outputs recorded by Make.com
              </p>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Research Model</dt>
                <dd className="font-mono text-slate-900 text-right">
                  {record.aiModel || 'Pending'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Strategy Model</dt>
                <dd className="font-mono text-slate-900 text-right">
                  {record.strategyModel || 'Pending'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Quality Review Model</dt>
                <dd className="font-mono text-slate-900 text-right">
                  {record.reviewModel || 'Pending'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-slate-100 pt-3 space-y-2.5">
              <div>
                <div className="text-xs font-medium text-slate-800">
                  AI Quality Verdict &amp; Score
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  AI-generated assessment, not an independently verified accuracy score.
                </p>
              </div>

              {record.qualityReport ? (
                <div className="space-y-2">
                  {(record.aiQualityScore || record.aiQualityVerdict) ? (
                    <dl className="space-y-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
                      {record.aiQualityScore && (
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-slate-500">AI Quality Score</dt>
                          <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                            {record.aiQualityScore}
                          </dd>
                        </div>
                      )}
                      {record.aiQualityVerdict && (
                        <div className="space-y-0.5">
                          <dt className="text-slate-500">AI Verdict</dt>
                          <dd className="font-medium text-slate-900 leading-snug">
                            {record.aiQualityVerdict}
                          </dd>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="text-xs leading-relaxed text-slate-600">
                      Automated review recorded; no separate score or verdict line was detected. Read the full AI quality report for details.
                    </p>
                  )}

                  {activeReportTab !== 'quality' && (
                    <button
                      type="button"
                      onClick={() => setActiveReportTab('quality')}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      Read full AI quality report
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Not yet evaluated by Quality Reviewer.
                </p>
              )}
            </div>
          </section>

          {/* Human Decision Form */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Human Executive Review</h3>
                <HumanStatusText status={record.humanReviewStatusNormalized} />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Independent human decision saved to Quality_Review
              </p>
            </div>

            <div className="space-y-2" role="radiogroup" aria-label="Human Review Decision">
              {DECISION_OPTIONS.map((option) => {
                const isSelected = selectedDecision === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedDecision(option.value)}
                    className={`w-full rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {option.value === 'Approved' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                      )}
                      {option.value === 'Revision Requested' && (
                        <RotateCcw className="h-4 w-4 text-amber-700 shrink-0" />
                      )}
                      {option.value === 'Rejected' && (
                        <XCircle className="h-4 w-4 text-red-700 shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-900">
                        {option.label}
                      </span>
                    </div>
                    <p className="mt-1 pl-6 text-xs text-slate-500">{option.description}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="human-feedback-input"
                className="block text-xs font-medium text-slate-700"
              >
                Human Feedback &amp; Rationale
              </label>
              <textarea
                id="human-feedback-input"
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Record executive guidance, verification notes, or revision requests..."
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {saveError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {saveError}
              </div>
            )}

            {saveSuccess && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {saveSuccess}
              </div>
            )}

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={isSaving}
              className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap"
            >
              {isSaving ? 'Saving to Google Sheets...' : 'Save Human Review'}
            </button>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Human Review Update"
        description="This action will update the Human_Review_Status and Human_Feedback columns in the Quality_Review worksheet of your connected Google Spreadsheet."
        details={[
          { label: 'Intelligence ID', value: record.intelligenceId },
          { label: 'Company', value: record.company || 'Unspecified' },
          { label: 'Decision', value: selectedDecision },
          {
            label: 'Feedback',
            value: feedback.trim() ? feedback.trim() : '(No feedback entered)',
          },
        ]}
        confirmLabel="Confirm & Save Decision"
        isSubmitting={isSaving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
