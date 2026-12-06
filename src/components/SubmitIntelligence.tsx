import { CheckCircle2, Clock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SubmitIntelligencePayload } from '../types/intelligence';
import { ConfirmDialog } from './ConfirmDialog';

interface SubmitIntelligenceProps {
  spreadsheetTitle: string;
  onSubmit: (payload: SubmitIntelligencePayload) => Promise<{
    intelligenceId: string;
    dateAdded: string;
    message: string;
  }>;
  onViewPendingInLibrary: () => void;
}

export function SubmitIntelligence({
  spreadsheetTitle,
  onSubmit,
  onViewPendingInLibrary,
}: SubmitIntelligenceProps) {
  const [industry, setIndustry] = useState('');
  const [company, setCompany] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceText, setSourceText] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    intelligenceId: string;
    dateAdded: string;
    company: string;
    sourceTitle: string;
  } | null>(null);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!industry.trim() || !company.trim() || !sourceTitle.trim() || !sourceText.trim()) {
      setValidationError('Please complete Industry, Company, Source Title, and Source Text.');
      return;
    }

    if (sourceUrl.trim()) {
      try {
        const parsed = new URL(sourceUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setValidationError('Source URL must begin with http:// or https://.');
          return;
        }
      } catch {
        setValidationError('Please enter a valid Source URL (including https://).');
        return;
      }
    }

    setConfirmOpen(true);
  };

  const handleConfirmedSubmit = async () => {
    setIsSubmitting(true);
    setValidationError(null);
    try {
      const result = await onSubmit({
        industry: industry.trim(),
        company: company.trim(),
        sourceTitle: sourceTitle.trim(),
        sourceUrl: sourceUrl.trim(),
        sourceText: sourceText.trim(),
      });

      setSubmittedRecord({
        intelligenceId: result.intelligenceId,
        dateAdded: result.dateAdded,
        company: company.trim(),
        sourceTitle: sourceTitle.trim(),
      });

      setIndustry('');
      setCompany('');
      setSourceTitle('');
      setSourceUrl('');
      setSourceText('');
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setValidationError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {submittedRecord && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-5">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Submitted — Pending Make.com Automation
                </h3>
                <span className="font-mono text-xs font-medium text-blue-800 tabular-nums">
                  {submittedRecord.intelligenceId}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                <span className="font-medium">{submittedRecord.company}</span> ({submittedRecord.sourceTitle})
                has been saved to <span className="font-mono">Raw_Intelligence</span> on{' '}
                <span className="font-mono tabular-nums">{submittedRecord.dateAdded}</span>.
                Submissions are processed through the existing Make.com workflow and will remain in
                Pending Processing—submitting intelligence does not immediately trigger processing
                while Make.com scheduling is inactive.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onViewPendingInLibrary}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>View in Intelligence Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Dismiss notice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4 space-y-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Submit Raw Market Intelligence</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Appends a new record with an auto-generated Intelligence_ID and submission date to{' '}
              <span className="font-medium text-slate-700">{spreadsheetTitle}</span> (Raw_Intelligence).
            </p>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            Intelligence submissions are processed through the existing Make.com workflow.
            Submitting a record saves it to Google Sheets and does not immediately trigger AI
            processing while Make.com scheduling is inactive.
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="submit-company" className="block text-xs font-medium text-slate-700">
                Company <span className="text-red-600">*</span>
              </label>
              <input
                id="submit-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. NVIDIA Corporation"
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="submit-industry" className="block text-xs font-medium text-slate-700">
                Industry <span className="text-red-600">*</span>
              </label>
              <input
                id="submit-industry"
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Semiconductors & AI Infrastructure"
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="submit-title" className="block text-xs font-medium text-slate-700">
              Source Title <span className="text-red-600">*</span>
            </label>
            <input
              id="submit-title"
              type="text"
              required
              value={sourceTitle}
              onChange={(e) => setSourceTitle(e.target.value)}
              placeholder="e.g. Q3 Data Center Capital Expenditure Disclosure"
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="submit-url" className="block text-xs font-medium text-slate-700">
              Source URL
            </label>
            <input
              id="submit-url"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://example.com/report"
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="submit-text" className="block text-xs font-medium text-slate-700">
              Source Text <span className="text-red-600">*</span>
            </label>
            <textarea
              id="submit-text"
              required
              rows={8}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste the raw market intelligence, announcement excerpt, or filing notes to be queued for Make.com analysis..."
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {validationError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {validationError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Intelligence_ID and Date_Added are assigned automatically upon submission.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              Submit to Raw_Intelligence
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Intelligence Submission"
        description="This will append a new row to Raw_Intelligence in your connected Google Spreadsheet for processing through the existing Make.com workflow. Submitting intelligence does not immediately trigger processing while Make.com scheduling is inactive."
        details={[
          { label: 'Company', value: company.trim() },
          { label: 'Industry', value: industry.trim() },
          { label: 'Source Title', value: sourceTitle.trim() },
          { label: 'Source URL', value: sourceUrl.trim() || '(None)' },
        ]}
        confirmLabel="Save to Raw_Intelligence"
        isSubmitting={isSubmitting}
        onConfirm={handleConfirmedSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
