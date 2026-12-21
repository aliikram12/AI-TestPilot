import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { History, Search, Trash2, FileBarChart2, PlayCircle, Info, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { StatusBadge, SourceBadge } from '../components/Badges';
import { ConfirmDialog } from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDateTime } from '../utils/validators';

export default function TestHistoryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { testRuns, deleteTestRun, clearAllHistory } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState(searchParams.get('projectId') || 'All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);

  const testingTypes = useMemo(() => {
    const unique = new Set(testRuns.map((r) => r.testingType).filter(Boolean));
    return ['All', ...Array.from(unique)];
  }, [testRuns]);

  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return testRuns.filter((r) => {
      if (typeFilter !== 'All' && r.testingType !== typeFilter) return false;
      if (projectFilter !== 'All' && r.projectId !== projectFilter) return false;
      if (!q) return true;
      return (
        (r.appName || '').toLowerCase().includes(q) ||
        (r.websiteUrl || '').toLowerCase().includes(q) ||
        (r.summary || '').toLowerCase().includes(q)
      );
    });
  }, [testRuns, search, typeFilter, projectFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Test History</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Browse previous AI test plans and live test runs saved in this browser.
          </p>
        </div>

        {testRuns.length > 0 && (
          <button
            type="button"
            onClick={() => setClearAllOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear All History
          </button>
        )}
      </div>

      {/* Browser localStorage Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-100/70 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p>
          <strong>Local Browser Storage:</strong> Test History is saved in <code className="font-mono">localStorage</code> on this browser only and does not synchronize across devices. No API keys, passwords, or authentication tokens are stored.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project name, URL, or summary..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {testingTypes.map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All Testing Types' : t}
            </option>
          ))}
        </select>

        {projectFilter !== 'All' && (
          <button
            type="button"
            onClick={() => setProjectFilter('All')}
            className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
          >
            Clear Project Filter
          </button>
        )}
      </div>

      {filteredRuns.length === 0 ? (
        <EmptyState
          icon={History}
          title="No test history recorded"
          description="Your completed AI test runs and live API/UI verifications will appear here."
          action={
            <Link
              to="/new-test"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              + Start New Test
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRuns.map((run) => (
            <div
              key={run.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800 md:flex-row md:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{run.appName}</h3>
                  <StatusBadge status={run.status} />
                  <SourceBadge
                    confirmed={run.hasLiveExecution}
                    labels={{ confirmed: 'Live Execution', ai: 'AI Test Plan' }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <a
                    href={run.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-blue-600"
                  >
                    {run.websiteUrl} <ExternalLink className="h-3 w-3" />
                  </a>
                  <span>• {run.testingType}</span>
                  <span>• {formatDateTime(run.createdAt)}</span>
                  <span>• {run.testCaseCount || 0} test cases</span>
                </div>
                {run.summary && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{run.summary}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/execution/${run.id}`)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <PlayCircle className="h-3.5 w-3.5" /> Analysis
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/reports/${run.id}`)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FileBarChart2 className="h-3.5 w-3.5" /> Open Report
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(run)}
                  title="Delete run"
                  className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteTestRun(deleteTarget.id);
          toast.success('Test run deleted from history.');
        }}
        title="Delete Test Run"
        message={`Delete "${deleteTarget?.appName}" and its associated test cases and AI issues from local history?`}
        confirmLabel="Delete Run"
      />

      <ConfirmDialog
        isOpen={clearAllOpen}
        onClose={() => setClearAllOpen(false)}
        onConfirm={() => {
          clearAllHistory();
          toast.success('Cleared all local test history.');
        }}
        title="Clear All Test History"
        message="This removes all locally stored test runs, generated test cases, and bug reports from this browser. Projects and settings are preserved."
        confirmLabel="Clear Everything"
      />
    </div>
  );
}
