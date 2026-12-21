import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Loader2,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  FileBarChart2,
  ClipboardCheck,
  Ban,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import AiAnalysisPanel from '../components/AiAnalysisPanel';
import EmptyState from '../components/EmptyState';
import { StatusBadge } from '../components/Badges';

export default function TestExecutionPage() {
  const { runId } = useParams();
  const navigate = useNavigate();
  const { activeExecution, testRuns, testCases } = useApp();

  const targetRun = runId
    ? testRuns.find((r) => r.id === runId)
    : activeExecution?.completedRunId
      ? testRuns.find((r) => r.id === activeExecution.completedRunId)
      : null;

  const isRunning = activeExecution && !targetRun && !activeExecution.error && activeExecution.status !== 'Cancelled';

  const displayName = targetRun?.appName || activeExecution?.appName;
  const displayUrl = targetRun?.websiteUrl || activeExecution?.websiteUrl;
  const displayType = targetRun?.testingType || activeExecution?.testingType;
  const displayStatus = targetRun?.status || activeExecution?.status;

  const runCases = targetRun ? testCases.filter((tc) => tc.runId === targetRun.id) : [];
  const passedCount = runCases.filter((tc) => tc.status === 'Passed').length;
  const failedCount = runCases.filter((tc) => tc.status === 'Failed').length;
  const executedCount = runCases.filter((tc) => tc.status !== 'Pending Execution').length;

  if (!activeExecution && !targetRun) {
    return (
      <EmptyState
        icon={Sparkles}
        title="No active test execution"
        description="Start a new AI software test or select a test run from Test History to inspect execution details."
        action={
          <div className="flex gap-3">
            <Link
              to="/new-test"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Start New Test
            </Link>
            <Link
              to="/history"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              View History
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{displayName}</h2>
              <StatusBadge status={displayStatus} />
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {displayUrl} • {displayType}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isRunning && activeExecution?.abort && (
              <button
                type="button"
                onClick={activeExecution.abort}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Ban className="h-4 w-4" />
                Cancel Test
              </button>
            )}

            {targetRun && (
              <>
                <Link
                  to="/test-cases"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  View Test Cases ({runCases.length})
                </Link>
                <Link
                  to={`/reports/${targetRun.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <FileBarChart2 className="h-4 w-4" />
                  View Results Report
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Dashboard
            </button>
          </div>
        </div>

        {/* Progress Indicator — Indeterminate phase bar for AI-only planning (no fake percentages) */}
        <div className="mt-6">
          {isRunning && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-sm font-semibold text-blue-950 dark:text-blue-100">
                    AI QA Analysis & Test Plan Generation in Progress...
                  </p>
                  <p className="text-xs text-blue-800/80 dark:text-blue-300/80">
                    Communicating securely via <code className="font-mono">/api/grok</code>. AI test design uses phase-based loading rather than synthetic execution percentages.
                  </p>
                </div>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-blue-200/70 dark:bg-blue-900/60">
                <motion.div
                  className="h-full w-1/3 rounded-full bg-blue-600"
                  animate={{ x: ['-100%', '300%'] }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                />
              </div>
            </div>
          )}

          {activeExecution?.error && !targetRun && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div>
                  <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                    {activeExecution.status === 'Cancelled' ? 'Test Cancelled' : 'AI Request Failed'}
                  </p>
                  <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{activeExecution.error}</p>
                  <Link
                    to="/new-test"
                    className="mt-3 inline-block rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    Try Again
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Metrics Summary */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Generated Cases</p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{runCases.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Completed Execution</p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{executedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Passed Cases
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{passedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400">
              <XCircle className="h-3.5 w-3.5" /> Failed Cases
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{failedCount}</p>
          </div>
        </div>
      </div>

      {targetRun && (
        <AiAnalysisPanel
          analysis={targetRun.analysis}
          qaAssessment={targetRun.qaAssessment}
          summary={targetRun.summary}
          hasLiveExecution={targetRun.hasLiveExecution}
        />
      )}
    </div>
  );
}
