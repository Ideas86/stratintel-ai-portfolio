import { PlusCircle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { IntelligenceRecord } from '../types/intelligence';
import { RecordActionsMenu } from './RecordActionsMenu';
import {
  getPipelineStageMeta,
  HumanStatusText,
  RecordOriginText,
} from './StatusIndicator';

interface IntelligenceLibraryProps {
  records: IntelligenceRecord[];
  initialStatusFilter?: string;
  initialViewMode?: 'active' | 'archived';
  onSelectRecord: (record: IntelligenceRecord) => void;
  onRequestArchive: (record: IntelligenceRecord) => void;
  onRequestRestore: (record: IntelligenceRecord) => void;
  onNavigateSubmit: () => void;
}

export function IntelligenceLibrary({
  records,
  initialStatusFilter = 'all',
  initialViewMode = 'active',
  onSelectRecord,
  onRequestArchive,
  onRequestRestore,
  onNavigateSubmit,
}: IntelligenceLibraryProps) {
  const [viewMode, setViewMode] = useState<'active' | 'archived'>(initialViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [industryFilter, setIndustryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [originFilter, setOriginFilter] = useState<'all' | 'real' | 'test'>('all');

  const activeRecords = useMemo(
    () => records.filter((r) => r.recordStatus !== 'Archived'),
    [records],
  );
  const archivedRecords = useMemo(
    () => records.filter((r) => r.recordStatus === 'Archived'),
    [records],
  );

  const scopedRecords = viewMode === 'archived' ? archivedRecords : activeRecords;

  const companies = useMemo(() => {
    const set = new Set<string>();
    scopedRecords.forEach((r) => {
      if (r.company) set.add(r.company);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [scopedRecords]);

  const industries = useMemo(() => {
    const set = new Set<string>();
    scopedRecords.forEach((r) => {
      if (r.industry) set.add(r.industry);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [scopedRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedRecords.filter((record) => {
      if (originFilter === 'real' && record.isTestRecord) return false;
      if (originFilter === 'test' && !record.isTestRecord) return false;
      if (companyFilter !== 'all' && record.company !== companyFilter) return false;
      if (industryFilter !== 'all' && record.industry !== industryFilter) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'awaiting_review') {
          if (record.humanReviewStatusNormalized !== 'awaiting_review') return false;
        } else if (record.pipelineStage !== statusFilter) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          record.intelligenceId,
          record.company,
          record.industry,
          record.sourceTitle,
          record.sourceText,
          record.aiModel,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [scopedRecords, searchQuery, companyFilter, industryFilter, statusFilter, originFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setCompanyFilter('all');
    setIndustryFilter('all');
    setStatusFilter('all');
    setOriginFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Active vs Archived View Switch */}
            <div
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-1"
              role="group"
              aria-label="Library lifecycle view"
            >
              <button
                type="button"
                onClick={() => {
                  setViewMode('active');
                  setCompanyFilter('all');
                  setIndustryFilter('all');
                }}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  viewMode === 'active'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active Library ({activeRecords.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('archived');
                  setCompanyFilter('all');
                  setIndustryFilter('all');
                }}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  viewMode === 'archived'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Archived Intelligence ({archivedRecords.length})
              </button>
            </div>

            {/* Segmented control for Real vs Test records */}
            <div
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-1"
              role="group"
              aria-label="Filter by record classification"
            >
              {(
                [
                  { id: 'all', label: `All (${scopedRecords.length})` },
                  {
                    id: 'real',
                    label: `Business Intelligence (${scopedRecords.filter((r) => !r.isTestRecord).length})`,
                  },
                  {
                    id: 'test',
                    label: `Test Records (${scopedRecords.filter((r) => r.isTestRecord).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOriginFilter(tab.id)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    originFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-xs text-slate-500 tabular-nums">
            Showing {filteredRecords.length} of {scopedRecords.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, company, title..."
              aria-label="Search intelligence records"
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            aria-label="Filter by company"
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Companies</option>
            {companies.map((company) => (
              <option key={company} value={company}>
                {company}
              </option>
            ))}
          </select>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            aria-label="Filter by industry"
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Industries</option>
            {industries.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by pipeline or review status"
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Pipeline &amp; Review Statuses</option>
            <option value="awaiting_review">Awaiting Human Review (AI Complete + Pending)</option>
            <option value="pending_processing">Pending Processing</option>
            <option value="research_complete">Research Complete</option>
            <option value="strategy_complete">Strategy Complete</option>
            <option value="ai_review_complete">AI Review Complete</option>
            <option value="human_approved">Human Approved</option>
            <option value="revision_requested">Revision Requested</option>
            <option value="human_rejected">Human Rejected</option>
          </select>
        </div>
      </div>

      {/* Records Table */}
      <div className="rounded-lg border border-slate-200 bg-white">
        {scopedRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-900">
              {viewMode === 'archived'
                ? 'No archived intelligence records'
                : 'Your active intelligence library is empty'}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              {viewMode === 'archived'
                ? 'Completed records archived from the Active Library will appear here with all reports and human feedback preserved.'
                : 'No active intelligence entries were found in the connected spreadsheet.'}
            </p>
            {viewMode === 'archived' ? (
              <button
                type="button"
                onClick={() => setViewMode('active')}
                className="mt-5 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Return to Active Library
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateSubmit}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Submit Intelligence</span>
              </button>
            )}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No matching intelligence records</p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search query or filter selections to see records.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset filters
            </button>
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
                {filteredRecords.map((record) => {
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
                        {record.hasDuplicateId && (
                          <div className="text-[11px] text-amber-700 leading-tight">Duplicate ID</div>
                        )}
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums xl:hidden">
                          {record.dateAdded || '—'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 min-w-[180px]">
                        <div className="text-sm font-medium text-slate-900 leading-snug break-words">
                          {record.company || '—'}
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
      </div>
    </div>
  );
}
