import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, Globe, Sliders, Info, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { generateAiTestSuite } from '../services/aiService';
import { validateUrl } from '../utils/validators';

const APPLICATION_TYPES = ['Website', 'Web Application', 'REST API'];
const TESTING_TYPES = [
  'Complete Testing',
  'Functional Testing',
  'UI Testing',
  'API Testing',
  'Regression Testing',
  'Performance Analysis',
  'Security Analysis',
];

export default function NewTestPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { projects, settings, addProject, recordAiTestRun, setActiveExecution } = useApp();
  const abortRef = useRef(null);

  const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('projectId') || '');
  const [form, setForm] = useState({
    appName: '',
    websiteUrl: '',
    appType: 'Web Application',
    testingType: settings.defaultTestingType || 'Complete Testing',
    description: '',
    instructions: '',
    apiBaseUrl: '',
    apiEndpoints: '',
    expectedBehavior: '',
  });

  const [config, setConfig] = useState({
    includeSecurityChecks: true,
    includeBoundaryEdgeCases: true,
    saveAsProject: false,
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prefill from project if selected
  useEffect(() => {
    if (!selectedProjectId) return;
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (proj) {
      setForm((prev) => ({
        ...prev,
        appName: proj.name,
        websiteUrl: proj.websiteUrl,
        appType: proj.appType || 'Web Application',
        description: proj.description,
      }));
    }
  }, [selectedProjectId, projects]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.appName.trim()) nextErrors.appName = 'Application Name is required.';

    const urlResult = validateUrl(form.websiteUrl);
    if (!urlResult.valid) nextErrors.websiteUrl = urlResult.error;

    if (!form.description.trim() || form.description.trim().length < 15) {
      nextErrors.description = 'Please provide a clear application description (at least 15 characters).';
    }

    if (form.apiBaseUrl.trim()) {
      const apiUrlResult = validateUrl(form.apiBaseUrl);
      if (!apiUrlResult.valid) nextErrors.apiBaseUrl = `API Base URL: ${apiUrlResult.error}`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the highlighted form errors before starting.');
      return;
    }

    let projectId = selectedProjectId || null;
    if (config.saveAsProject && !projectId) {
      const created = addProject({
        name: form.appName,
        websiteUrl: form.websiteUrl,
        description: form.description,
        appType: form.appType,
      });
      projectId = created.id;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsSubmitting(true);

    setActiveExecution({
      appName: form.appName.trim(),
      websiteUrl: form.websiteUrl.trim(),
      testingType: form.testingType,
      status: 'Analyzing Requirements & Generating Test Cases',
      startedAt: new Date().toISOString(),
      mode: 'ai-planning',
      completedRunId: null,
      error: null,
      abort: () => controller.abort(),
    });

    navigate('/execution');

    try {
      const aiResult = await generateAiTestSuite(
        {
          ...form,
          projectId,
          config,
        },
        { signal: controller.signal, timeoutMs: settings.requestTimeoutMs || 50000 }
      );

      const { run } = recordAiTestRun({
        formInput: { ...form, projectId },
        aiResult,
      });

      setActiveExecution((prev) =>
        prev
          ? {
              ...prev,
              status: 'Completed',
              completedRunId: run.id,
              run,
            }
          : null
      );

      toast.success(`Generated ${run.testCaseCount} test cases for ${run.appName}`);
    } catch (err) {
      setActiveExecution((prev) =>
        prev
          ? {
              ...prev,
              status: err.isCancelled ? 'Cancelled' : 'Error',
              error: err.message,
            }
          : null
      );
      toast.error(err.message || 'AI test generation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Start New Software Test
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Let AI analyze your application and identify potential issues.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
            <Info className="h-3.5 w-3.5" />
            AI Test Planning Mode
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          AI TestPilot sends your testing specifications through our secure <code className="font-mono">POST /api/grok</code> serverless proxy. Generated test cases are labeled <strong>AI Planned</strong> until verified with live execution evidence.
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Optional Project Prefill */}
          {projects.length > 0 && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Link Existing Project (Optional)
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">— Standalone Test Run —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.appType})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Core Application Details */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Application Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.appName}
                onChange={(e) => handleChange('appName', e.target.value)}
                placeholder="e.g., Acme Checkout Portal"
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-slate-800 dark:text-white ${
                  errors.appName
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-300 focus:border-blue-500 dark:border-slate-700'
                }`}
              />
              {errors.appName && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" /> {errors.appName}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Website URL <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <Globe className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="url"
                  value={form.websiteUrl}
                  onChange={(e) => handleChange('websiteUrl', e.target.value)}
                  placeholder="https://example.com"
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-slate-800 dark:text-white ${
                    errors.websiteUrl
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-300 focus:border-blue-500 dark:border-slate-700'
                  }`}
                />
              </div>
              {errors.websiteUrl && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" /> {errors.websiteUrl}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Application Type
              </label>
              <select
                value={form.appType}
                onChange={(e) => handleChange('appType', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {APPLICATION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Testing Type
              </label>
              <select
                value={form.testingType}
                onChange={(e) => handleChange('testingType', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {TESTING_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Application Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Describe key features, user workflows, inputs, forms, and critical business logic..."
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-slate-800 dark:text-white ${
                errors.description
                  ? 'border-rose-400 focus:border-rose-500'
                  : 'border-slate-300 focus:border-blue-500 dark:border-slate-700'
              }`}
            />
            {errors.description && (
              <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
                <AlertCircle className="h-3.5 w-3.5" /> {errors.description}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Testing Instructions
            </label>
            <textarea
              rows={3}
              value={form.instructions}
              onChange={(e) => handleChange('instructions', e.target.value)}
              placeholder="Specific edge cases, workflows, roles, or validation rules you want AI TestPilot to focus on..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Optional API & Expected Behavior */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Optional API & Behavior Details</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Optional API Base URL
                </label>
                <input
                  type="url"
                  value={form.apiBaseUrl}
                  onChange={(e) => handleChange('apiBaseUrl', e.target.value)}
                  placeholder="https://api.example.com/v1"
                  className={`mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:bg-slate-900 dark:text-white ${
                    errors.apiBaseUrl ? 'border-rose-400' : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                {errors.apiBaseUrl && <p className="mt-1 text-xs text-rose-600">{errors.apiBaseUrl}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Optional API Endpoints
                </label>
                <input
                  type="text"
                  value={form.apiEndpoints}
                  onChange={(e) => handleChange('apiEndpoints', e.target.value)}
                  placeholder="GET /orders, POST /checkout, DELETE /cart/:id"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Optional Expected Behavior
                </label>
                <textarea
                  rows={2}
                  value={form.expectedBehavior}
                  onChange={(e) => handleChange('expectedBehavior', e.target.value)}
                  placeholder="e.g., Discount codes apply once per order; invalid payloads return HTTP 400 with field errors."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Testing Configuration Section */}
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Sliders className="h-4 w-4 text-blue-600" />
              Testing Configuration
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={config.includeBoundaryEdgeCases}
                  onChange={(e) => setConfig((c) => ({ ...c, includeBoundaryEdgeCases: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Boundary & Edge Cases
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={config.includeSecurityChecks}
                  onChange={(e) => setConfig((c) => ({ ...c, includeSecurityChecks: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Input & Security Risks
              </label>

              {!selectedProjectId && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60">
                  <input
                    type="checkbox"
                    checked={config.saveAsProject}
                    onChange={(e) => setConfig((c) => ({ ...c, saveAsProject: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Save to Projects List
                </label>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Start AI Testing
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
