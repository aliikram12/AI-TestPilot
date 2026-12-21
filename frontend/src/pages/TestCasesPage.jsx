import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Download,
  Plus,
  Eye,
  Pencil,
  Trash2,
  ClipboardCheck,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { SeverityBadge, StatusBadge, SourceBadge } from '../components/Badges';
import { Modal, ConfirmDialog } from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { exportAsCsv, exportAsJson } from '../utils/exporters';
import { analyzeFailureWithAi } from '../services/aiService';

const STATUS_OPTIONS = ['All', 'Pending Execution', 'Passed', 'Failed', 'Blocked'];
const SEVERITY_OPTIONS = ['All', 'Critical', 'High', 'Medium', 'Low', 'Informational'];
const CATEGORY_OPTIONS = [
  'All',
  'Positive',
  'Negative',
  'Boundary Value',
  'Edge Case',
  'Functional',
  'Input Validation',
  'Error Handling',
  'API Testing',
  'UI Testing',
];

export default function TestCasesPage() {
  const { testCases, testRuns, addTestCase, updateTestCase, deleteTestCase, addBugReport } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [runFilter, setRunFilter] = useState('All');

  const [viewCase, setViewCase] = useState(null);
  const [editCase, setEditCase] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [analyzingBug, setAnalyzingBug] = useState(false);

  const [formState, setFormState] = useState({
    title: '',
    featureName: '',
    category: 'Functional',
    scenario: '',
    stepsText: '',
    testInput: '',
    expectedResult: '',
    actualResult: 'Not yet executed',
    status: 'Pending Execution',
    severity: 'Medium',
  });

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return testCases.filter((tc) => {
      if (statusFilter !== 'All' && tc.status !== statusFilter) return false;
      if (severityFilter !== 'All' && tc.severity !== severityFilter) return false;
      if (categoryFilter !== 'All' && tc.category !== categoryFilter) return false;
      if (runFilter !== 'All' && tc.runId !== runFilter) return false;
      if (!q) return true;
      return (
        (tc.testCaseId || '').toLowerCase().includes(q) ||
        (tc.title || '').toLowerCase().includes(q) ||
        (tc.featureName || '').toLowerCase().includes(q) ||
        (tc.scenario || '').toLowerCase().includes(q)
      );
    });
  }, [testCases, search, statusFilter, severityFilter, categoryFilter, runFilter]);

  const openEditModal = (tc) => {
    setEditCase(tc);
    setFormState({
      title: tc.title,
      featureName: tc.featureName,
      category: tc.category,
      scenario: tc.scenario,
      stepsText: (tc.steps || []).join('\n'),
      testInput: tc.testInput || '',
      expectedResult: tc.expectedResult || '',
      actualResult: tc.actualResult || '',
      status: tc.status,
      severity: tc.severity,
    });
  };

  const openCreateModal = () => {
    setFormState({
      title: '',
      featureName: '',
      category: 'Functional',
      scenario: '',
      stepsText: '',
      testInput: '',
      expectedResult: '',
      actualResult: 'Not yet executed',
      status: 'Pending Execution',
      severity: 'Medium',
    });
    setCreateOpen(true);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!formState.title.trim()) {
      toast.error('Test Title is required.');
      return;
    }
    const steps = formState.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    updateTestCase(editCase.id, {
      title: formState.title.trim(),
      featureName: formState.featureName.trim() || 'General',
      category: formState.category,
      scenario: formState.scenario.trim(),
      steps,
      testInput: formState.testInput,
      expectedResult: formState.expectedResult,
      actualResult: formState.actualResult,
      status: formState.status,
      severity: formState.severity,
    });
    setEditCase(null);
    toast.success('Test case updated.');
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!formState.title.trim()) {
      toast.error('Test Title is required.');
      return;
    }
    const steps = formState.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    addTestCase({
      ...formState,
      steps,
    });
    setCreateOpen(false);
    toast.success('Test case added.');
  };

  const handleExportCsv = () => {
    exportAsCsv(
      filteredCases,
      [
        { label: 'Test Case ID', key: 'testCaseId' },
        { label: 'Title', key: 'title' },
        { label: 'Feature', key: 'featureName' },
        { label: 'Category', key: 'category' },
        { label: 'Scenario', key: 'scenario' },
        { label: 'Steps', accessor: (r) => (r.steps || []).join(' -> ') },
        { label: 'Test Input', key: 'testInput' },
        { label: 'Expected Result', key: 'expectedResult' },
        { label: 'Actual Result', key: 'actualResult' },
        { label: 'Status', key: 'status' },
        { label: 'Severity', key: 'severity' },
        { label: 'Execution Verified', accessor: (r) => (r.executionVerified ? 'Yes' : 'AI Planned') },
      ],
      'ai-testpilot-test-cases.csv'
    );
    toast.success('Exported test cases as CSV.');
  };

  const handleCreateBugFromFailure = async (tc) => {
    setAnalyzingBug(true);
    try {
      const aiRes = await analyzeFailureWithAi({
        context: `${tc.appName} — ${tc.featureName} (${tc.testCaseId})`,
        evidence: `Test Title: ${tc.title}\nSteps: ${(tc.steps || []).join(' -> ')}\nInput: ${tc.testInput}\nExpected: ${tc.expectedResult}\nActual Failure Observed: ${tc.actualResult}`,
      });
      addBugReport({
        ...aiRes.data,
        runId: tc.runId,
        appName: tc.appName,
        isConfirmed: true,
        evidence: `Confirmed failure on ${tc.testCaseId}: ${tc.actualResult}`,
      });
      toast.success('AI analyzed failure and created a Confirmed Bug Report.');
      setViewCase(null);
    } catch (err) {
      // Fallback: still allow logging manual confirmed bug even if AI fails
      addBugReport({
        runId: tc.runId,
        appName: tc.appName,
        title: `Failed: ${tc.title}`,
        description: tc.scenario || tc.title,
        affectedFeature: tc.featureName,
        stepsToReproduce: tc.steps || [],
        expectedResult: tc.expectedResult,
        actualResult: tc.actualResult,
        severity: tc.severity,
        isConfirmed: true,
        evidence: `Logged manually from failed test case ${tc.testCaseId}`,
      });
      toast.warning(`AI analysis skipped (${err.message}). Logged confirmed bug directly.`);
      setViewCase(null);
    } finally {
      setAnalyzingBug(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Test Cases Repository</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Review AI-generated test plans, record real execution results, and export test suites.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportAsJson(filteredCases, 'ai-testpilot-test-cases.json');
              toast.success('Exported test cases as JSON.');
            }}
            disabled={filteredCases.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredCases.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Add Test Case
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, feature, scenario..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {SEVERITY_OPTIONS.map((s) => (
            <option key={s} value={s}>
              Severity: {s}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>

        {testRuns.length > 0 && (
          <div className="sm:col-span-2 lg:col-span-5">
            <select
              value={runFilter}
              onChange={(e) => setRunFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto"
            >
              <option value="All">All Test Runs ({testCases.length} cases)</option>
              {testRuns.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.appName} — {r.testingType} ({r.id})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Table */}
      {filteredCases.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No test cases found"
          description={
            testCases.length === 0
              ? 'Run an AI Software Test or add a test case manually to populate this repository.'
              : 'No test cases match your active search or filters.'
          }
          action={
            testCases.length === 0 ? (
              <Link
                to="/new-test"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                + Start New Test
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Test Title</th>
                  <th className="px-4 py-3 font-medium">Feature</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCases.map((tc) => (
                  <tr key={tc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {tc.testCaseId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-xs truncate font-medium text-slate-900 dark:text-white">{tc.title}</p>
                      <p className="text-xs text-slate-400">{tc.appName}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{tc.featureName}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{tc.category}</td>
                    <td className="px-4 py-3">
                      <SourceBadge confirmed={tc.executionVerified} />
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={tc.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={tc.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewCase(tc)}
                          title="View Details"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(tc)}
                          title="Edit Test Case"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tc)}
                          title="Delete Test Case"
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

      {/* View Test Case Modal */}
      <Modal
        isOpen={Boolean(viewCase)}
        onClose={() => setViewCase(null)}
        title={viewCase ? `${viewCase.testCaseId}: ${viewCase.title}` : ''}
        subtitle={viewCase ? `${viewCase.appName} • ${viewCase.featureName} • ${viewCase.category}` : ''}
        footer={
          viewCase && (
            <>
              {viewCase.status === 'Failed' && (
                <button
                  type="button"
                  disabled={analyzingBug}
                  onClick={() => handleCreateBugFromFailure(viewCase)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {analyzingBug ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Analyze Failure & Create Bug Report
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const target = viewCase;
                  setViewCase(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Edit / Record Execution Result
              </button>
            </>
          )
        }
      >
        {viewCase && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={viewCase.status} />
              <SeverityBadge severity={viewCase.severity} />
              <SourceBadge confirmed={viewCase.executionVerified} />
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500">Test Scenario</h4>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{viewCase.scenario || '—'}</p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500">Test Steps</h4>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-slate-700 dark:text-slate-300">
                {(viewCase.steps || []).map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <h4 className="text-xs font-semibold uppercase text-slate-500">Test Input</h4>
                <p className="mt-1 font-mono text-xs text-slate-800 dark:text-slate-200">{viewCase.testInput}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <h4 className="text-xs font-semibold uppercase text-slate-500">Expected Result</h4>
                <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">{viewCase.expectedResult}</p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <h4 className="text-xs font-semibold uppercase text-slate-500">Actual Result</h4>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{viewCase.actualResult}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit / Create Test Case Modal */}
      <Modal
        isOpen={Boolean(editCase) || createOpen}
        onClose={() => {
          setEditCase(null);
          setCreateOpen(false);
        }}
        title={editCase ? `Edit Test Case ${editCase.testCaseId}` : 'Add Manual Test Case'}
      >
        <form onSubmit={editCase ? handleSaveEdit : handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Test Title *</label>
              <input
                type="text"
                required
                value={formState.title}
                onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Feature Name</label>
              <input
                type="text"
                value={formState.featureName}
                onChange={(e) => setFormState((s) => ({ ...s, featureName: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Category</label>
              <select
                value={formState.category}
                onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {CATEGORY_OPTIONS.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Execution Status</label>
              <select
                value={formState.status}
                onChange={(e) => setFormState((s) => ({ ...s, status: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {STATUS_OPTIONS.filter((s) => s !== 'All').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Severity</label>
              <select
                value={formState.severity}
                onChange={(e) => setFormState((s) => ({ ...s, severity: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SEVERITY_OPTIONS.filter((s) => s !== 'All').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Scenario</label>
              <input
                type="text"
                value={formState.scenario}
                onChange={(e) => setFormState((s) => ({ ...s, scenario: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Test Steps (one per line)
              </label>
              <textarea
                rows={3}
                value={formState.stepsText}
                onChange={(e) => setFormState((s) => ({ ...s, stepsText: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Test Input</label>
              <input
                type="text"
                value={formState.testInput}
                onChange={(e) => setFormState((s) => ({ ...s, testInput: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Expected Result</label>
              <input
                type="text"
                value={formState.expectedResult}
                onChange={(e) => setFormState((s) => ({ ...s, expectedResult: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Actual Result</label>
              <textarea
                rows={2}
                value={formState.actualResult}
                onChange={(e) => setFormState((s) => ({ ...s, actualResult: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditCase(null);
                setCreateOpen(false);
              }}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {editCase ? 'Save Changes' : 'Create Test Case'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteTestCase(deleteTarget.id);
          toast.success('Test case deleted.');
        }}
        title="Delete Test Case"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
