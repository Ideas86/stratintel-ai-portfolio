import { ArrowRight, ExternalLink, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractSpreadsheetId } from '../lib/sheetsApi';
import type { DiscoveredSpreadsheet } from '../types/intelligence';

interface SpreadsheetConnectViewProps {
  isSignedIn: boolean;
  isLoggingIn: boolean;
  userEmail: string | null;
  spreadsheets: DiscoveredSpreadsheet[];
  isDiscovering: boolean;
  discoverError: string | null;
  activeSpreadsheetId: string;
  onGoogleSignIn: () => void;
  onRediscover: () => void;
  onSelectSpreadsheet: (spreadsheetId: string) => void;
}

export function SpreadsheetConnectView({
  isSignedIn,
  isLoggingIn,
  userEmail,
  spreadsheets,
  isDiscovering,
  discoverError,
  activeSpreadsheetId,
  onGoogleSignIn,
  onRediscover,
  onSelectSpreadsheet,
}: SpreadsheetConnectViewProps) {
  const [manualInput, setManualInput] = useState(activeSpreadsheetId);
  const [inputError, setInputError] = useState<string | null>(null);

  const handleManualConnect = (e: FormEvent) => {
    e.preventDefault();
    setInputError(null);
    const id = extractSpreadsheetId(manualInput);
    if (!id || !/^[a-zA-Z0-9-_]{10,120}$/.test(id)) {
      setInputError('Please enter a valid Google Spreadsheet ID or full Google Sheets URL.');
      return;
    }
    onSelectSpreadsheet(id);
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <div className="rounded-lg border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="h-6 w-6 text-blue-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Connect Your StratIntel AI Spreadsheet
              </h2>
              <p className="text-xs text-slate-500">
                Authorized Google Sheets &amp; Drive read/write access
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Sign in with the Google account that has access to{' '}
            <span className="font-medium text-slate-900">
              StratIntel AI - Intelligence Database
            </span>
            . StratIntel AI reads your live worksheets and writes submissions and human review
            decisions directly to your spreadsheet without duplicating your Make.com automation.
          </p>

          <div className="mt-6 border-t border-slate-100 pt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={isLoggingIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
              </div>
            </button>

            <span className="text-xs text-slate-500">
              Tokens remain strictly in browser memory.
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Manual Spreadsheet ID / URL Input */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Connect Spreadsheet by ID or URL
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Signed in as <span className="font-medium text-slate-700">{userEmail}</span>. Paste your
          Google Sheets URL or Spreadsheet ID directly, or select from your Google Drive below.
        </p>

        <form onSubmit={handleManualConnect} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/... or Spreadsheet ID"
            aria-label="Google Spreadsheet ID or URL"
            className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <span>Connect Spreadsheet</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {inputError && <p className="mt-2 text-xs text-red-700">{inputError}</p>}
      </section>

      {/* Auto-Discovered Spreadsheets */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Available Google Spreadsheets
            </h3>
            <p className="text-xs text-slate-500">
              Looking for &ldquo;StratIntel AI - Intelligence Database&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={onRediscover}
            disabled={isDiscovering}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isDiscovering ? 'animate-spin' : ''}`} />
            <span>{isDiscovering ? 'Scanning Drive...' : 'Scan Google Drive'}</span>
          </button>
        </div>

        {discoverError && (
          <div className="border-b border-slate-200 bg-amber-50/70 px-6 py-3 text-xs text-amber-900">
            Could not list Drive files automatically ({discoverError}). You can still connect by
            pasting your Spreadsheet ID or URL above.
          </div>
        )}

        {isDiscovering ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Searching Google Drive for &ldquo;StratIntel AI - Intelligence Database&rdquo;...
          </div>
        ) : spreadsheets.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            No spreadsheets returned from Drive listing. Paste your Spreadsheet ID or URL above to
            connect directly.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {spreadsheets.map((sheet) => {
              const isSelected = sheet.id === activeSpreadsheetId;
              return (
                <li
                  key={sheet.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {sheet.name}
                      </span>
                      {sheet.isRecommendedMatch && (
                        <span className="text-xs font-semibold text-blue-700">
                          Recommended Match
                        </span>
                      )}
                      {isSelected && (
                        <span className="text-xs font-medium text-emerald-700">
                          Currently Connected
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                      <span>{sheet.id}</span>
                      {sheet.modifiedTime && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Updated {sheet.modifiedTime.slice(0, 10)}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {sheet.webViewLink && (
                      <a
                        href={sheet.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Open in Google Sheets"
                        aria-label={`Open ${sheet.name} in Google Sheets`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectSpreadsheet(sheet.id)}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        isSelected
                          ? 'border border-slate-200 bg-slate-100 text-slate-700'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {isSelected ? 'Reload' : 'Connect'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Expected Schema Reference */}
      <section className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600 space-y-2">
        <div className="font-semibold text-slate-800">Expected Worksheet Schema</div>
        <p>
          <span className="font-mono font-medium text-slate-800">Raw_Intelligence</span>:
          Intelligence_ID, Date_Added, Industry, Company, Source_Title, Source_URL, Source_Text
        </p>
        <p>
          <span className="font-mono font-medium text-slate-800">AI_Analysis</span>:
          Intelligence_ID, Company, Source_URL, AI_Model, Research_Report, Strategy_Model,
          Strategic_Report
        </p>
        <p>
          <span className="font-mono font-medium text-slate-800">Quality_Review</span>:
          Intelligence_ID, Company, Review_Model, Quality_Report, Human_Review_Status,
          Human_Feedback
        </p>
      </section>
    </div>
  );
}
