import { AlertTriangle, Archive, ArrowRight, PlusCircle } from 'lucide-react';
import type { IntelligenceDataset, IntelligenceRecord } from '../types/intelligence';
import { RecordActionsMenu } from './RecordActionsMenu';
import {
  getPipelineStageMeta,
  HumanStatusText,
  RecordOriginText,
} from './StatusIndicator';

interface ExecutiveDashboardProps {
  dataset: IntelligenceDataset;
  onSelectRecord: (record: IntelligenceRecord) => void;
  onRequestArchive: (record: IntelligenceRecord) => void;
  onRequestRestore: (record: IntelligenceRecord) => void;
  onNavigateLibrary: (statusFilter?: string, viewMode?: 'active' | 'archived') => void;
  onNavigateSubmit: () => void;
}

export function ExecutiveDashboard({
  dataset,
  onSelectRecord,
  onRequestArchive,
  onRequestRestore,
  onNavigateLibrary,
  onNavigateSubmit,
}: ExecutiveDashboardProps) {
  const { metrics, records, schema } = dataset;
  const activeRecords = records.filter((r) => r.recordStatus !== 'Archived');
  const recentRecords = activeRecords.slice(0, 8);

  const kpiCards = [
    {
      label: 'Total Active Records',
      value: metrics.totalRecords,
      subtext: `${metrics.realRecordsCount} business · ${metrics.testRecordsCount} test`,
      onClick: () => onNavigateLibrary('all', 'active'),
    },
    {
      label: 'Completed Research Reports',
      value: metrics.completedResearchReports,
      subtext: `of ${metrics.totalRecords} active records`,
      onClick: () => onNavigateLibrary('all', 'active'),
    },
    {
      label: 'Completed Strategic Reports',
      value: metrics.completedStrategicReports,
      subtext: `${metrics.completedQualityReports} AI quality reviewed`,
      onClick: () => onNavigateLibrary('all', 'active'),
    },
    {
      label: 'Awaiting Human Review',
      value: metrics.awaitingHumanReview,
      subtext: 'AI reviewed · Pending Review',
      onClick: () => onNavigateLibrary('awaiting_review', 'active'),
    },
    {
      label: 'Requiring Revision',
      value: metrics.requiringRevision,
      subtext: `${metrics.pendingProcessingCount} pending processing`,
      onClick: () => onNavigateLibrary('revision_requested', 'active'),
    },
  ];

  const hasIntegrityWarnings =
    schema.missingSheets.length > 0 ||
    schema.columnWarnings.length > 0 ||
    schema.duplicateIds.length > 0;

  return (
    <div className="space-y-6">
      {/* Active KPI Grid */}
      <section aria-label="Active Intelligence Portfolio Metrics" className="space-y-3">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpiCards.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
              <span className="mt-3 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {kpi.value}
              </span>
              <span className="mt-2 text-xs text-slate-500 tabular-nums">{kpi.subtext}</span>
            </button>
          ))}
        </div>

        {/* Separate Archived Records Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-5 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-600">
            <Archive className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <span>
              Archived Intelligence Records:{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {metrics.archivedRecordsCount}
              </span>
            </span>
            <span className="hidden sm:inline text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-slate-500">
              Excluded from active dashboard metrics and recent activity
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateLibrary('all', 'archived')}
            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            <span>View archived records</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Spreadsheet Integrity Notices (only when real issues exist) */}
      {hasIntegrityWarnings && (
        <section
          aria-label="Spreadsheet Integrity Warnings"
          className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-900"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-semibold text-amber-950">Spreadsheet Structure Warnings</p>
              {schema.missingSheets.length > 0 && (
                <p>
                  Missing expected worksheet(s):{' '}
                  <span className="font-mono text-xs">{schema.missingSheets.join(', ')}</span>
                </p>
              )}
              {schema.columnWarnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
              {schema.duplicateIds.length > 0 && (
                <p>
                  Duplicate Intelligence_ID detected ({schema.duplicateIds.length}):{' '}
                  <span className="font-mono text-xs">
                    {schema.duplicateIds
                      .slice(0, 5)
                      .map((d) => `${d.id} (${d.sheets.join(', ')})`)
                      .join('; ')}
                  </span>
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Recent Intelligence Activity */}
      <section aria-label="Recent Intelligence Activity" className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Intelligence Activity</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Active records synced from {schema.spreadsheetTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateLibrary('all', 'active')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            <span>View full library</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No active intelligence records found</p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              {metrics.archivedRecordsCount > 0
                ? 'All current records are archived. Restore an archived record or submit new intelligence to continue.'
                : 'Your connected spreadsheet currently has no rows in Raw_Intelligence, AI_Analysis, or Quality_Review. Submit your first intelligence item to begin.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onNavigateSubmit}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Submit Intelligence</span>
              </button>
              {metrics.archivedRecordsCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateLibrary('all', 'archived')}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  View Archived ({metrics.archivedRecordsCount})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3 sm:pl-6 min-w-[148px] max-w-[180px]">
                    Intelligence ID
                  </th>
                  <th className="px-3 py-2.5">Company &amp; Source</th>
                  <th className="hidden md:table-cell px-3 py-2.5 w-[15%]">Industry</th>
                  <th className="hidden sm:table-cell px-3 py-2.5 w-[13%]">Origin</th>
                  <th className="px-3 py-2.5 w-[16%]">Pipeline Status</th>
                  <th className="hidden lg:table-cell px-3 py-2.5 w-[15%]">Human Review</th>
                  <th className="hidden xl:table-cell py-2.5 pl-3 pr-2 w-[100px] text-right">
                    Date Added
                  </th>
                  <th className="py-2.5 pl-1 pr-4 sm:pr-5 w-[48px] text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentRecords.map((record) => {
                  const stageMeta = getPipelineStageMeta(record.pipelineStage);
                  return (
                    <tr
                      key={record.intelligenceId}
                      onClick={() => onSelectRecord(record)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectRecord(record);
                        }
                      }}
                      tabIndex={0}
                      className="cursor-pointer align-middle transition-colors hover:bg-slate-50 focus-visible:bg-blue-50/50 focus-visible:outline-none"
                    >
                      <td className="py-2.5 pl-5 pr-3 sm:pl-6 min-w-[148px] max-w-[180px]">
                        <div
                          className="truncate font-mono text-[11px] font-medium text-slate-700 tabular-nums"
                          title={record.intelligenceId}
                        >
                          {record.intelligenceId}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums xl:hidden">
                          {record.dateAdded || '—'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 min-w-[180px]">
                        <div className="text-sm font-medium text-slate-900 leading-snug break-words">
                          {record.company || 'Unspecified Company'}
                        </div>
                        <div
                          className="text-xs text-slate-500 leading-snug line-clamp-1 break-words"
                          title={record.sourceTitle || undefined}
                        >
                          {record.sourceTitle || 'Untitled source'}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 md:hidden">
                          {record.industry && <span>{record.industry}</span>}
                          <span className="sm:hidden">
                            <RecordOriginText
                              isTestRecord={record.isTestRecord}
                              reason={record.testClassificationReason}
                            />
                          </span>
                        </div>
                      </td>
                      <td className="hidden md:table-cell px-3 py-2.5 text-xs text-slate-600 leading-snug break-words">
                        {record.industry || '—'}
                      </td>
                      <td className="hidden sm:table-cell px-3 py-2.5">
                        <RecordOriginText
                          isTestRecord={record.isTestRecord}
                          reason={record.testClassificationReason}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className={`text-xs font-medium leading-snug ${stageMeta.textClass}`}>
                          {stageMeta.label}
                        </div>
                        <div className="mt-0.5 lg:hidden">
                          <HumanStatusText status={record.humanReviewStatusNormalized} />
                        </div>
                      </td>
                      <td className="hidden lg:table-cell px-3 py-2.5">
                        <HumanStatusText status={record.humanReviewStatusNormalized} />
                      </td>
                      <td className="hidden xl:table-cell py-2.5 pl-3 pr-2 text-right font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {record.dateAdded || '—'}
                      </td>
                      <td className="py-2.5 pl-1 pr-4 sm:pr-5 text-right">
                        <RecordActionsMenu
                          record={record}
                          onView={onSelectRecord}
                          onRequestArchive={onRequestArchive}
                          onRequestRestore={onRequestRestore}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
