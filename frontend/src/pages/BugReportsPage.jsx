import { useMemo, useState } from 'react';
import {
  Bug,
  Search,
  Download,
  Eye,
  Trash2,
  Sparkles,
  Loader2,
  ArrowUpDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { SeverityBadge, StatusBadge, SourceBadge } from '../components/Badges';
import { Modal, ConfirmDialog } from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { exportAsCsv, exportAsJson } from '../utils/exporters';
import { analyzeFailureWithAi } from '../services/aiService';

const SEVERITY_WEIGHT = { Critical: 5, High: 4, Medium: 3, Low: 2, Informational: 1 };
const BUG_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const SEVERITY_LEVELS = ['All', 'Critical', 'High', 'Medium', 'Low', 'Informational'];

export default function BugReportsPage() {
  const { bugReports, addBugReport, updateBugReport, deleteBugReport } = useApp();

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [sortBySeverity, setSortBySeverity] = useState(true);

  const [selectedBug, setSelectedBug] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [analyzeOpen, setAnalyzeOpen] = useState(false);
  const [evidenceContext, setEvidenceContext] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const filteredBugs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = bugReports.filter((b) => {
      if (severityFilter !== 'All' && b.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (classFilter === 'Confirmed' && !b.isConfirmed) return false;
      if (classFilter === 'AI' && b.isConfirmed) return false;
      if (!q) return true;
      return (
        (b.bugId || '').toLowerCase().includes(q) ||
        (b.title || '').toLowerCase().includes(q) ||
        (b.affectedFeature || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q)
      );
    });

    if (sortBySeverity) {
      return [...list].sort((a, b) => (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0));
    }
    return list;
  }, [bugReports, search, severityFilter, statusFilter, classFilter, sortBySeverity]);

  const handleAnalyzeSubmit = async (e) => {
    e.preventDefault();
    if (!evidenceText.trim()) {
      toast.error('Provide actual failure logs or error evidence.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await analyzeFailureWithAi({
        context: evidenceContext.trim() || 'Manual Failure Evidence',
        evidence: evidenceText.trim(),
      });
      addBugReport({
        ...res.data,
        appName: evidenceContext.trim() || 'Workspace',
        isConfirmed: true,
        evidence: evidenceText.trim(),
      });
      setAnalyzeOpen(false);
      setEvidenceContext('');
      setEvidenceText('');
      toast.success('AI root cause analysis completed and logged as a Confirmed Bug.');
    } catch (err) {
      toast.error(err.message || 'AI failure analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExportCsv = () => {
    exportAsCsv(
      filteredBugs,
      [
        { label: 'Bug ID', key: 'bugId' },
        { label: 'Title', key: 'title' },
        { label: 'Classification', accessor: (b) => (b.isConfirmed ? 'Confirmed Bug' : 'AI Potential Issue') },
        { label: 'Severity', key: 'severity' },
        { label: 'Status', key: 'status' },
        { label: 'Affected Feature', key: 'affectedFeature' },
        { label: 'Expected Result', key: 'expectedResult' },
        { label: 'Actual Result', key: 'actualResult' },
        { label: 'Possible Root Cause', key: 'possibleRootCause' },
        { label: 'Recommended Solution', key: 'recommendedSolution' },
      ],
      'ai-testpilot-bug-reports.csv'
    );
    toast.success('Exported bug reports as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Bug Reports & Risk Analysis</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Confirmed defects from execution evidence are clearly separated from AI-suggested potential issues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportAsJson(filteredBugs, 'ai-testpilot-bug-reports.json');
              toast.success('Exported bug reports as JSON.');
            }}
            disabled={filteredBugs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredBugs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setAnalyzeOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Sparkles className="h-4 w-4" /> Analyze Failure Evidence
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bug ID, title, feature..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {SEVERITY_LEVELS.map((s) => (
            <option key={s} value={s}>
              Severity: {s}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="All">Status: All</option>
          {BUG_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="All">Type: All</option>
          <option value="Confirmed">Confirmed Bugs Only</option>
          <option value="AI">AI Potential Issues Only</option>
        </select>

        <button
          type="button"
          onClick={() => setSortBySeverity((s) => !s)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            sortBySeverity
              ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
              : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          <ArrowUpDown className="h-3.5 w-3.5" /> Sort by Severity
        </button>
      </div>

      {filteredBugs.length === 0 ? (
        <EmptyState
          icon={Bug}
          title="No bug reports recorded"
          description="Confirmed bugs from failed API/UI executions and AI-identified potential issues will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Bug ID</th>
                  <th className="px-4 py-3 font-medium">Bug Title</th>
                  <th className="px-4 py-3 font-medium">Classification</th>
                  <th className="px-4 py-3 font-medium">Affected Feature</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBugs.map((bug) => (
                  <tr key={bug.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {bug.bugId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-xs truncate font-medium text-slate-900 dark:text-white">{bug.title}</p>
                      <p className="text-xs text-slate-400">{bug.appName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <SourceBadge
                        confirmed={bug.isConfirmed}
                        labels={{ confirmed: 'Confirmed Bug', ai: 'AI Potential Issue' }}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{bug.affectedFeature}</td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={bug.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={bug.status}
                        onChange={(e) => {
                          updateBugReport(bug.id, { status: e.target.value });
                          toast.success(`Bug status updated to ${e.target.value}`);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {BUG_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedBug(bug)}
                          title="View Detailed Bug Report"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(bug)}
                          title="Delete Bug Report"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bug Details Modal */}
      <Modal
        isOpen={Boolean(selectedBug)}
        onClose={() => setSelectedBug(null)}
        title={selectedBug ? `${selectedBug.bugId}: ${selectedBug.title}` : ''}
        subtitle={selectedBug ? `Affected Feature: ${selectedBug.affectedFeature}` : ''}
      >
        {selectedBug && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selectedBug.severity} />
              <StatusBadge status={selectedBug.status} />
              <SourceBadge
                confirmed={selectedBug.isConfirmed}
                labels={{ confirmed: 'Confirmed Bug', ai: 'AI Potential Issue' }}
              />
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500">Description</h4>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{selectedBug.description || '—'}</p>
            </div>

            {selectedBug.stepsToReproduce?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase text-slate-500">Steps to Reproduce</h4>
                <ol className="mt-1 list-decimal space-y-1 pl-5 text-slate-700 dark:text-slate-300">
                  {selectedBug.stepsToReproduce.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <h4 className="text-xs font-semibold uppercase text-slate-500">Expected Result</h4>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{selectedBug.expectedResult || '—'}</p>
              </div>
              <div className="rounded-xl bg-rose-50/70 p-3 dark:bg-rose-950/30">
                <h4 className="text-xs font-semibold uppercase text-rose-700 dark:text-rose-300">Actual Result</h4>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{selectedBug.actualResult || '—'}</p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <h4 className="text-xs font-semibold uppercase text-slate-500">Possible Root Cause</h4>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{selectedBug.possibleRootCause || '—'}</p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <h4 className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                Recommended Solution
              </h4>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{selectedBug.recommendedSolution || '—'}</p>
            </div>

            {selectedBug.evidence && (
              <div className="rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-200">
                <span className="text-slate-400">Evidence: </span>
                {selectedBug.evidence}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Analyze Failed Test Evidence Modal */}
      <Modal
        isOpen={analyzeOpen}
        onClose={() => setAnalyzeOpen(false)}
        title="Analyze Failure Evidence with AI"
        subtitle="Paste actual console logs, HTTP errors, or failed test output to generate a structured bug report."
      >
        <form onSubmit={handleAnalyzeSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Application / Feature Context
            </label>
            <input
              type="text"
              value={evidenceContext}
              onChange={(e) => setEvidenceContext(e.target.value)}
              placeholder="e.g., Checkout API — POST /api/orders"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Actual Failure Evidence <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={5}
              required
              value={evidenceText}
              onChange={(e) => setEvidenceText(e.target.value)}
              placeholder="Paste stack trace, HTTP 500 payload, assertion error, or browser console output..."
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAnalyzeOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Analyze & Log Bug
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteBugReport(deleteTarget.id);
          toast.success('Bug report deleted.');
        }}
        title="Delete Bug Report"
        message={`Delete "${deleteTarget?.title}" from local bug reports?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
