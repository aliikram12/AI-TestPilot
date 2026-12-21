import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FileBarChart2, Download, Printer, FileJson, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { SeverityBadge, SourceBadge, StatusBadge } from '../components/Badges';
import EmptyState from '../components/EmptyState';
import { downloadQaPdfReport, exportAsCsv, exportAsJson } from '../utils/exporters';
import { formatDateTime } from '../utils/validators';

export default function ReportsPage() {
  const { runId } = useParams();
  const { testRuns, testCases, bugReports, projects } = useApp();
  const [selectedRunId, setSelectedRunId] = useState(runId || 'all');

  const activeRun = useMemo(() => {
    if (selectedRunId === 'all') return testRuns[0] || null;
    return testRuns.find((r) => r.id === selectedRunId) || testRuns[0] || null;
  }, [selectedRunId, testRuns]);

  const scopedCases = useMemo(() => {
    if (!activeRun || selectedRunId === 'all') return testCases;
    return testCases.filter((tc) => tc.runId === activeRun.id);
  }, [activeRun, selectedRunId, testCases]);

  const scopedBugs = useMemo(() => {
    if (!activeRun || selectedRunId === 'all') return bugReports;
    return bugReports.filter((b) => b.runId === activeRun.id);
  }, [activeRun, selectedRunId, bugReports]);

  const stats = useMemo(() => {
    const passed = scopedCases.filter((c) => c.status === 'Passed').length;
    const failed = scopedCases.filter((c) => c.status === 'Failed').length;
    const blocked = scopedCases.filter((c) => c.status === 'Blocked').length;
    const pending = scopedCases.filter((c) => c.status === 'Pending Execution').length;
    const confirmedBugs = scopedBugs.filter((b) => b.isConfirmed).length;
    const aiPotentialIssues = scopedBugs.filter((b) => !b.isConfirmed).length;

    const severityDist = ['Critical', 'High', 'Medium', 'Low', 'Informational'].map((sev) => ({
      severity: sev,
      count: scopedBugs.filter((b) => b.severity === sev).length,
    }));

    return {
      totalCases: scopedCases.length,
      passed,
      failed,
      blocked,
      pending,
      confirmedBugs,
      aiPotentialIssues,
      severityDist,
    };
  }, [scopedCases, scopedBugs]);

  if (testRuns.length === 0 && testCases.length === 0 && bugReports.length === 0) {
    return (
      <EmptyState
        icon={FileBarChart2}
        title="No report data available"
        description="Run an AI Software Test or log API/UI execution results to generate downloadable QA reports."
        action={
          <Link
            to="/new-test"
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            + Start New Test
          </Link>
        }
      />
    );
  }

  const handleDownloadPdf = () => {
    downloadQaPdfReport({
      run: selectedRunId === 'all' ? null : activeRun,
      testCases: scopedCases,
      bugs: scopedBugs,
      stats,
    });
    toast.success('Downloaded PDF QA Report.');
  };

  const handleExportJson = () => {
    exportAsJson(
      {
        exportedAt: new Date().toISOString(),
        scope: selectedRunId === 'all' ? 'All Workspace Runs' : activeRun,
        metrics: stats,
        testCases: scopedCases,
        bugs: scopedBugs,
      },
      'ai-testpilot-report.json'
    );
    toast.success('Exported report as JSON.');
  };

  const handleExportCsv = () => {
    exportAsCsv(
      scopedCases,
      [
        { label: 'Test Case ID', key: 'testCaseId' },
        { label: 'Title', key: 'title' },
        { label: 'Feature', key: 'featureName' },
        { label: 'Category', key: 'category' },
        { label: 'Severity', key: 'severity' },
        { label: 'Status', key: 'status' },
        { label: 'Source', accessor: (r) => (r.executionVerified ? 'Execution Confirmed' : 'AI Planned') },
        { label: 'Expected Result', key: 'expectedResult' },
        { label: 'Actual Result', key: 'actualResult' },
      ],
      'ai-testpilot-report.csv'
    );
    toast.success('Exported report summary as CSV.');
  };

  const linkedProject = activeRun?.projectId ? projects.find((p) => p.id === activeRun.projectId) : null;
  const recommendations = activeRun?.analysis?.suggestedImprovements || [];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Report Scope:</label>
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Workspace Combined Summary ({testRuns.length} runs)</option>
            {testRuns.map((r) => (
              <option key={r.id} value={r.id}>
                {r.appName} — {r.testingType} ({formatDateTime(r.createdAt)})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" /> PDF Download
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileJson className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" /> Print Report
          </button>
        </div>
      </div>

      {/* Printable Report Body */}
      <div className="print-container space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {/* Report Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              AI TestPilot Official QA Report
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {selectedRunId === 'all' ? 'Workspace QA Summary Report' : activeRun?.appName}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Generated on {formatDateTime(new Date().toISOString())}
            </p>
          </div>
          <SourceBadge
            confirmed={Boolean(activeRun?.hasLiveExecution)}
            labels={{ confirmed: 'Contains Execution Evidence', ai: 'AI-Generated Test Plan' }}
          />
        </div>

        {/* 1-4: Project Info, URL, Date, Testing Type */}
        <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">1. Project Information</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {linkedProject?.name || (selectedRunId === 'all' ? `${projects.length} Saved Projects` : activeRun?.appName)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">2. Application URL</p>
            <p className="mt-1 truncate text-sm text-blue-600 dark:text-blue-400">
              {selectedRunId === 'all' ? 'Multiple Applications' : activeRun?.websiteUrl || '—'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">3. Testing Date</p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              {activeRun ? formatDateTime(activeRun.createdAt) : '—'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">4. Testing Type</p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              {selectedRunId === 'all' ? 'Combined Testing Types' : activeRun?.testingType || '—'}
            </p>
          </div>
        </div>

        {/* 5. Testing Summary */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
            5. Testing Summary
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {activeRun?.summary ||
              'Aggregated report across all locally stored AI test plans and execution-verified runs in this workspace.'}
          </p>
        </div>

        {/* 6-9: Counts */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
            6–9. Test Execution Breakdown
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500">6. Total Test Cases</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{stats.totalCases}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <p className="text-xs text-emerald-700 dark:text-emerald-300">7. Passed Tests</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">{stats.passed}</p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
              <p className="text-xs text-rose-700 dark:text-rose-300">8. Failed Tests</p>
              <p className="mt-1 text-2xl font-bold text-rose-700 dark:text-rose-300">{stats.failed}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
              <p className="text-xs text-amber-700 dark:text-amber-300">9. Blocked Tests</p>
              <p className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300">{stats.blocked}</p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
              <p className="text-xs text-blue-700 dark:text-blue-300">AI Planned (Pending)</p>
              <p className="mt-1 text-2xl font-bold text-blue-700 dark:text-blue-300">{stats.pending}</p>
            </div>
          </div>
        </div>

        {/* 10 & 11: Bug Summary & Severity Distribution */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              10. Bug Summary ({scopedBugs.length})
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {stats.confirmedBugs} Confirmed Bugs • {stats.aiPotentialIssues} AI Potential Issues
            </p>
            <div className="mt-3 space-y-2">
              {scopedBugs.length === 0 ? (
                <p className="text-xs text-slate-500">No bugs logged for this scope.</p>
              ) : (
                scopedBugs.slice(0, 8).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-white">{b.title}</p>
                      <span className="text-[11px] text-slate-400">
                        {b.isConfirmed ? 'Confirmed Bug' : 'AI Potential Issue'} • {b.affectedFeature}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <SeverityBadge severity={b.severity} />
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              11. Severity Distribution
            </h3>
            <div className="mt-3 space-y-2.5">
              {stats.severityDist.map((item) => (
                <div key={item.severity} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800">
                  <SeverityBadge severity={item.severity} />
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 12 & 13: AI Recommendations & Final QA Assessment */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              12. AI Recommendations
            </h3>
            {recommendations.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Select a specific AI test run above to view tailored engineering recommendations.
              </p>
            ) : (
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                {recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
            <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-blue-900 dark:text-blue-200">
              <ShieldCheck className="h-4 w-4" /> 13. Final QA Assessment
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {activeRun?.qaAssessment?.readinessNote ||
                'Execution-confirmed metrics reflect only tests actually verified in the API Tester, Playwright integration, or manual test case runner. AI-planned test cases and potential risks require live execution before sign-off.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
