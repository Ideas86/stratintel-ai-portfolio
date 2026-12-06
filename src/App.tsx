import type { User } from 'firebase/auth';
import {
  Database,
  ExternalLink,
  FilePlus2,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { IntelligenceDetail } from './components/IntelligenceDetail';
import { IntelligenceLibrary } from './components/IntelligenceLibrary';
import { SpreadsheetConnectView } from './components/SpreadsheetConnectView';
import { SubmitIntelligence } from './components/SubmitIntelligence';
import {
  clearAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  ApiError,
  discoverSpreadsheets,
  fetchIntelligenceDataset,
  saveHumanReview,
  submitIntelligenceRecord,
  updateRecordStatus,
} from './lib/sheetsApi';
import type {
  DiscoveredSpreadsheet,
  HumanReviewDecision,
  IntelligenceDataset,
  IntelligenceRecord,
  RecordStatus,
  SubmitIntelligencePayload,
} from './types/intelligence';

type ActiveView = 'dashboard' | 'library' | 'detail' | 'submit' | 'connect';

const SAVED_SPREADSHEET_KEY = 'stratintel_spreadsheet_id';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [spreadsheetId, setSpreadsheetId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(SAVED_SPREADSHEET_KEY) || '';
    } catch {
      return '';
    }
  });
  const [spreadsheets, setSpreadsheets] = useState<DiscoveredSpreadsheet[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const [dataset, setDataset] = useState<IntelligenceDataset | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [libraryInitialStatus, setLibraryInitialStatus] = useState<string>('all');
  const [libraryInitialViewMode, setLibraryInitialViewMode] = useState<'active' | 'archived'>('active');

  const [pendingStatusChange, setPendingStatusChange] = useState<{
    record: IntelligenceRecord;
    targetStatus: RecordStatus;
  } | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const persistSpreadsheetId = (id: string) => {
    setSpreadsheetId(id);
    try {
      if (id) {
        window.localStorage.setItem(SAVED_SPREADSHEET_KEY, id);
      } else {
        window.localStorage.removeItem(SAVED_SPREADSHEET_KEY);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const handleAuthExpired = useCallback(() => {
    clearAccessToken();
    setAccessToken(null);
    setAuthError('Your Google session token expired. Please sign in again to refresh spreadsheet access.');
  }, []);

  const loadDataset = useCallback(
    async (targetId: string, token: string) => {
      if (!targetId) return;
      setIsLoadingData(true);
      setDataError(null);
      try {
        const result = await fetchIntelligenceDataset(targetId, token);
        setDataset(result);
        persistSpreadsheetId(result.schema.spreadsheetId);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleAuthExpired();
          return;
        }
        setDataError(
          err instanceof Error ? err.message : 'Unable to load data from Google Sheets.',
        );
      } finally {
        setIsLoadingData(false);
      }
    },
    [handleAuthExpired],
  );

  const runDiscovery = useCallback(
    async (token: string, autoLoadRecommended: boolean) => {
      setIsDiscovering(true);
      setDiscoverError(null);
      try {
        const res = await discoverSpreadsheets(token);
        setSpreadsheets(res.spreadsheets);

        if (autoLoadRecommended && res.recommendedSpreadsheet) {
          await loadDataset(res.recommendedSpreadsheet.id, token);
          setActiveView('dashboard');
          return true;
        }
        return false;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleAuthExpired();
          return false;
        }
        setDiscoverError(
          err instanceof Error ? err.message : 'Unable to scan Google Drive.',
        );
        return false;
      } finally {
        setIsDiscovering(false);
      }
    },
    [handleAuthExpired, loadDataset],
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedUser, token) => {
        setUser(signedUser);
        setAccessToken(token);
        setAuthError(null);
      },
      (signedUser) => {
        setUser(signedUser);
        setAccessToken(null);
      },
    );
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    setDataError(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);

      if (spreadsheetId) {
        await loadDataset(spreadsheetId, result.accessToken);
        runDiscovery(result.accessToken, false);
        setActiveView('dashboard');
      } else {
        const found = await runDiscovery(result.accessToken, true);
        if (!found) {
          setActiveView('connect');
        }
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In did not complete.',
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setDataset(null);
    setSpreadsheets([]);
    setSelectedRecordId(null);
    setDataError(null);
    setAuthError(null);
  };

  const handleRefreshData = async () => {
    const token = getAccessToken() || accessToken;
    if (!token) {
      handleAuthExpired();
      return;
    }
    if (!spreadsheetId) {
      setActiveView('connect');
      return;
    }
    await loadDataset(spreadsheetId, token);
  };

  const handleSelectSpreadsheet = async (newId: string) => {
    const token = getAccessToken() || accessToken;
    if (!token) {
      handleAuthExpired();
      return;
    }
    persistSpreadsheetId(newId);
    setSelectedRecordId(null);
    await loadDataset(newId, token);
    setActiveView('dashboard');
  };

  const handleSelectRecord = (record: IntelligenceRecord) => {
    setSelectedRecordId(record.intelligenceId);
    setActiveView('detail');
    setMobileNavOpen(false);
  };

  const handleSubmitIntelligence = async (payload: SubmitIntelligencePayload) => {
    const token = getAccessToken() || accessToken;
    if (!token) {
      handleAuthExpired();
      throw new Error('Authentication required. Please sign in again.');
    }
    if (!spreadsheetId) {
      throw new Error('No Google Spreadsheet is connected.');
    }

    const res = await submitIntelligenceRecord(spreadsheetId, payload, token);
    await loadDataset(spreadsheetId, token);
    return res;
  };

  const handleSaveHumanReview = async (payload: {
    intelligenceId: string;
    company: string;
    status: HumanReviewDecision;
    feedback: string;
  }) => {
    const token = getAccessToken() || accessToken;
    if (!token) {
      handleAuthExpired();
      throw new Error('Authentication required. Please sign in again.');
    }
    if (!spreadsheetId) {
      throw new Error('No Google Spreadsheet is connected.');
    }

    await saveHumanReview(spreadsheetId, payload, token);
    await loadDataset(spreadsheetId, token);
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    const token = getAccessToken() || accessToken;
    if (!token) {
      setPendingStatusChange(null);
      handleAuthExpired();
      return;
    }
    if (!spreadsheetId) {
      setPendingStatusChange(null);
      setDataError('No Google Spreadsheet is connected.');
      return;
    }

    setIsUpdatingStatus(true);
    setDataError(null);
    try {
      await updateRecordStatus(
        spreadsheetId,
        {
          intelligenceId: pendingStatusChange.record.intelligenceId,
          recordStatus: pendingStatusChange.targetStatus,
        },
        token,
      );
      setPendingStatusChange(null);
      await loadDataset(spreadsheetId, token);
    } catch (err) {
      setPendingStatusChange(null);
      if (err instanceof ApiError && err.status === 401) {
        handleAuthExpired();
        return;
      }
      setDataError(
        err instanceof Error ? err.message : 'Failed to update record status in Google Sheets.',
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const selectedRecord =
    dataset?.records.find((r) => r.intelligenceId === selectedRecordId) ?? null;

  const isConnected = Boolean(accessToken && dataset);

  const navItems: {
    id: ActiveView;
    label: string;
    icon: typeof LayoutDashboard;
    requiresConnection: boolean;
  }[] = [
    { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, requiresConnection: true },
    { id: 'library', label: 'Intelligence Library', icon: Library, requiresConnection: true },
    { id: 'submit', label: 'Submit Intelligence', icon: FilePlus2, requiresConnection: true },
    { id: 'connect', label: 'Spreadsheet Connection', icon: Database, requiresConnection: false },
  ];

  const getHeaderTitle = () => {
    if (!accessToken || !dataset) return 'Spreadsheet Connection';
    switch (activeView) {
      case 'dashboard':
        return 'Executive Dashboard';
      case 'library':
        return 'Intelligence Library';
      case 'detail':
        return selectedRecord
          ? `Intelligence Detail / ${selectedRecord.intelligenceId}`
          : 'Intelligence Detail';
      case 'submit':
        return 'Submit Intelligence';
      case 'connect':
      default:
        return 'Spreadsheet Connection';
    }
  };

  const formatSyncedTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const handleNavClick = (view: ActiveView) => {
    if (view === 'library') {
      setLibraryInitialStatus('all');
      setLibraryInitialViewMode('active');
    }
    setActiveView(view);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 flex flex-col bg-[#0B162C] text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary Navigation"
      >
        <div className="flex items-start justify-between border-b border-slate-800/80 px-5 py-5">
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-white">
              StratIntel AI
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
              Strategic Intelligence &amp; Decision Support System
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const disabled = item.requiresConnection && !isConnected;
            const isActive =
              activeView === item.id || (item.id === 'library' && activeView === 'detail');

            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : disabled
                      ? 'text-slate-500 cursor-not-allowed'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Connection & Account Footer */}
        <div className="border-t border-slate-800/80 px-4 py-4 space-y-3 text-xs">
          {dataset ? (
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-slate-400">Connected Database</div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-100 truncate">
                  {dataset.schema.spreadsheetTitle}
                </span>
                <a
                  href={dataset.schema.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-white shrink-0"
                  title="Open Spreadsheet in Google Sheets"
                  aria-label="Open connected spreadsheet in Google Sheets"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-slate-400">
              No spreadsheet loaded
            </div>
          )}

          {user && accessToken ? (
            <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
              <span className="truncate text-slate-300" title={user.email ?? undefined}>
                {user.email || user.displayName || 'Google Account'}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="border-t border-slate-800/80 pt-3 text-slate-400">
              Sign in to authorize Google Sheets
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 truncate">
              {getHeaderTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {dataset?.fetchedAt && (
              <span className="hidden md:inline font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                Synced {formatSyncedTime(dataset.fetchedAt)}
              </span>
            )}
            <button
              type="button"
              onClick={handleRefreshData}
              disabled={!accessToken || !spreadsheetId || isLoadingData}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span>{isLoadingData ? 'Refreshing...' : 'Refresh Data'}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-[1280px] space-y-6">
            {authError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 flex flex-wrap items-center justify-between gap-3">
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoggingIn}
                  className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  Sign in with Google
                </button>
              </div>
            )}

            {dataError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 flex flex-wrap items-center justify-between gap-3">
                <span>{dataError}</span>
                <button
                  type="button"
                  onClick={() => setActiveView('connect')}
                  className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-50 whitespace-nowrap"
                >
                  Check Spreadsheet Connection
                </button>
              </div>
            )}

            {isLoadingData && !dataset ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className="h-28 rounded-lg border border-slate-200 bg-white p-5"
                    >
                      <div className="h-3 w-28 rounded bg-slate-100" />
                      <div className="mt-4 h-7 w-14 rounded bg-slate-200" />
                    </div>
                  ))}
                </div>
                <div className="h-72 rounded-lg border border-slate-200 bg-white p-6">
                  <div className="h-4 w-48 rounded bg-slate-100" />
                  <div className="mt-6 space-y-3">
                    {[0, 1, 2, 3].map((row) => (
                      <div key={row} className="h-10 rounded bg-slate-50" />
                    ))}
                  </div>
                </div>
              </div>
            ) : !accessToken || !dataset || activeView === 'connect' ? (
              <SpreadsheetConnectView
                isSignedIn={Boolean(accessToken)}
                isLoggingIn={isLoggingIn}
                userEmail={user?.email ?? null}
                spreadsheets={spreadsheets}
                isDiscovering={isDiscovering}
                discoverError={discoverError}
                activeSpreadsheetId={spreadsheetId}
                onGoogleSignIn={handleGoogleSignIn}
                onRediscover={() => {
                  const token = getAccessToken() || accessToken;
                  if (token) runDiscovery(token, false);
                }}
                onSelectSpreadsheet={handleSelectSpreadsheet}
              />
            ) : activeView === 'dashboard' ? (
              <ExecutiveDashboard
                dataset={dataset}
                onSelectRecord={handleSelectRecord}
                onRequestArchive={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Archived' })
                }
                onRequestRestore={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Active' })
                }
                onNavigateLibrary={(statusFilter, viewMode) => {
                  setLibraryInitialStatus(statusFilter ?? 'all');
                  setLibraryInitialViewMode(viewMode ?? 'active');
                  setActiveView('library');
                }}
                onNavigateSubmit={() => setActiveView('submit')}
              />
            ) : activeView === 'library' ? (
              <IntelligenceLibrary
                key={`${libraryInitialViewMode}-${libraryInitialStatus}`}
                records={dataset.records}
                initialStatusFilter={libraryInitialStatus}
                initialViewMode={libraryInitialViewMode}
                onSelectRecord={handleSelectRecord}
                onRequestArchive={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Archived' })
                }
                onRequestRestore={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Active' })
                }
                onNavigateSubmit={() => setActiveView('submit')}
              />
            ) : activeView === 'detail' && selectedRecord ? (
              <IntelligenceDetail
                record={selectedRecord}
                onBack={() => setActiveView('library')}
                onRequestArchive={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Archived' })
                }
                onRequestRestore={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Active' })
                }
                onSaveReview={handleSaveHumanReview}
              />
            ) : activeView === 'submit' ? (
              <SubmitIntelligence
                spreadsheetTitle={dataset.schema.spreadsheetTitle}
                onSubmit={handleSubmitIntelligence}
                onViewPendingInLibrary={() => {
                  setLibraryInitialStatus('pending_processing');
                  setLibraryInitialViewMode('active');
                  setActiveView('library');
                }}
              />
            ) : (
              <IntelligenceLibrary
                records={dataset.records}
                onSelectRecord={handleSelectRecord}
                onRequestArchive={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Archived' })
                }
                onRequestRestore={(record) =>
                  setPendingStatusChange({ record, targetStatus: 'Active' })
                }
                onNavigateSubmit={() => setActiveView('submit')}
              />
            )}
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white/80 px-4 py-3 text-center text-xs text-slate-500 sm:px-8">
          StratIntel AI | Working AI Intelligence Prototype | Human oversight required.
        </footer>
      </div>

      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title={
          pendingStatusChange?.targetStatus === 'Archived'
            ? 'Archive Intelligence Record?'
            : 'Restore Intelligence Record?'
        }
        description={
          pendingStatusChange?.targetStatus === 'Archived'
            ? 'This will set Record_Status to Archived in Raw_Intelligence and exclude this record from active dashboard metrics and recent activity. All research reports, strategic reports, quality reviews, and human feedback remain preserved.'
            : 'This will set Record_Status to Active in Raw_Intelligence and return this record to the active library and dashboard metrics.'
        }
        details={
          pendingStatusChange
            ? [
                { label: 'Intelligence ID', value: pendingStatusChange.record.intelligenceId },
                { label: 'Company', value: pendingStatusChange.record.company || 'Unspecified' },
                { label: 'New Record_Status', value: pendingStatusChange.targetStatus },
              ]
            : undefined
        }
        confirmLabel={
          pendingStatusChange?.targetStatus === 'Archived'
            ? 'Confirm Archive'
            : 'Confirm Restore'
        }
        isSubmitting={isUpdatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setPendingStatusChange(null)}
      />
    </div>
  );
}
