import { useEffect, useState } from 'react';
import {
  MonitorCheck,
  Sparkles,
  Play,
  Loader2,
  Info,
  AlertTriangle,
  CheckCircle2,
  Globe,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  checkPlaywrightStatus,
  generateUiTestPlan,
  runPlaywrightExecution,
} from '../services/aiService';
import { useApp } from '../context/AppContext';
import { SeverityBadge, SourceBadge } from '../components/Badges';
import { validateUrl } from '../utils/validators';

const UI_CHECK_OPTIONS = [
  'Homepage loading',
  'Navigation checks',
  'Button checks',
  'Form validation',
  'Input field validation',
  'Broken link checks',
  'Responsive layout checks',
  'Error message checks',
];

export default function UiTestingPage() {
  const { recordLiveTestRun } = useApp();
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [instructions, setInstructions] = useState('');
  const [selectedChecks, setSelectedChecks] = useState(UI_CHECK_OPTIONS);
  const [authorizedConfirmed, setAuthorizedConfirmed] = useState(false);

  const [playwrightStatus, setPlaywrightStatus] = useState({ checked: false, configured: false });
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [loadingBrowser, setLoadingBrowser] = useState(false);
  const [uiPlan, setUiPlan] = useState(null);
  const [browserEvidence, setBrowserEvidence] = useState(null);

  useEffect(() => {
    checkPlaywrightStatus().then((res) => {
      setPlaywrightStatus({ checked: true, configured: Boolean(res?.configured) });
    });
  }, []);

  const toggleCheck = (label) => {
    setSelectedChecks((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    const check = validateUrl(websiteUrl);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    if (selectedChecks.length === 0) {
      toast.error('Select at least one UI check category.');
      return;
    }

    setLoadingPlan(true);
    try {
      const res = await generateUiTestPlan({
        websiteUrl: check.normalized,
        instructions,
        checks: selectedChecks,
      });
      setUiPlan(res.data);
      toast.success(`Generated ${res.data.scenarios.length} AI UI test scenarios.`);
    } catch (err) {
      toast.error(err.message || 'Failed to generate UI test plan.');
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleRunPlaywright = async () => {
    const check = validateUrl(websiteUrl);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    if (!authorizedConfirmed) {
      toast.error('Confirm that you are authorized to run automated browser checks on this URL.');
      return;
    }

    setLoadingBrowser(true);
    setBrowserEvidence(null);
    try {
      const res = await runPlaywrightExecution({
        websiteUrl: check.normalized,
        instructions,
        checks: selectedChecks,
        authorizedConfirmed,
      });
      setBrowserEvidence(res.evidence);
      recordLiveTestRun({
        appName: new URL(check.normalized).hostname,
        websiteUrl: check.normalized,
        testingType: 'UI Testing',
        summary: 'Playwright automated browser execution completed.',
        testCase: {
          title: `Playwright UI Check on ${check.normalized}`,
          featureName: 'UI & Navigation',
          category: 'UI Testing',
          scenario: selectedChecks.join(', '),
          steps: ['Launch headless Chromium', 'Visit target URL', 'Capture console and network errors'],
          testInput: check.normalized,
          expectedResult: 'Zero console or failed network errors',
          actualResult: `Console errors: ${res.evidence?.consoleErrors?.length || 0}`,
          status: (res.evidence?.consoleErrors?.length || 0) > 0 ? 'Failed' : 'Passed',
          severity: 'Medium',
        },
      });
      toast.success('Live Playwright execution completed.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingBrowser(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Architecture Honesty & Playwright Status Banner */}
      <div
        className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 ${
          playwrightStatus.configured
            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
            : 'border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/30'
        }`}
      >
        <div className="flex items-start gap-3">
          {playwrightStatus.configured ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          )}
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {playwrightStatus.configured
                ? 'External Playwright Browser Service Connected'
                : 'AI UI Test Planning Mode (External Playwright Runner Not Configured)'}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {playwrightStatus.configured
                ? 'You can generate AI UI scenarios and execute real headless browser checks through /api/playwright.'
                : 'Grok/Groq AI cannot independently control a browser. AI-generated UI test plans are shown clearly as plans. To enable live screenshots, DOM checks, console error capture, and network failure capture, set PLAYWRIGHT_SERVICE_URL on your serverless deployment.'}
            </p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <MonitorCheck className="h-5 w-5 text-blue-600" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">UI Testing Module</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Generate structured UI testing scenarios or trigger an optional external Playwright browser runner.
        </p>

        <form onSubmit={handleGeneratePlan} className="mt-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Website URL <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <Globe className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">UI Check Categories</label>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {UI_CHECK_OPTIONS.map((check) => (
                <label
                  key={check}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60"
                >
                  <input
                    type="checkbox"
                    checked={selectedChecks.includes(check)}
                    onChange={() => toggleCheck(check)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  {check}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              UI Testing Instructions
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Describe critical buttons, forms, responsive breakpoints, or error states to check..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={authorizedConfirmed}
              onChange={(e) => setAuthorizedConfirmed(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            I confirm I am authorized to test this target URL (required for external Playwright execution).
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loadingPlan}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {loadingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate AI UI Test Plan
            </button>

            <button
              type="button"
              onClick={handleRunPlaywright}
              disabled={loadingBrowser || !playwrightStatus.configured}
              title={
                playwrightStatus.configured
                  ? 'Run live Playwright check'
                  : 'Configure PLAYWRIGHT_SERVICE_URL to enable live browser automation'
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {loadingBrowser ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Run Live Playwright Check
            </button>
          </div>
        </form>
      </div>

      {/* Browser Evidence (if external service ran) */}
      {browserEvidence && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-900/60 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Live Browser Execution Evidence</h3>
            <SourceBadge confirmed labels={{ confirmed: 'Playwright Verified' }} />
          </div>
          <pre className="mt-4 max-h-80 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-slate-100">
            {JSON.stringify(browserEvidence, null, 2)}
          </pre>
        </div>
      )}

      {/* AI Generated UI Test Plan */}
      {uiPlan && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Generated UI Test Plan</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{uiPlan.summary}</p>
            </div>
            <SourceBadge confirmed={false} labels={{ ai: 'AI UI Test Plan (Not Executed)' }} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {uiPlan.scenarios.map((sc, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {sc.id || `UI-${idx + 1}`}
                    </span>
                    <h4 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{sc.title}</h4>
                  </div>
                  <SeverityBadge severity={sc.severity} />
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {sc.checkType} • Target: {sc.targetElement}
                </p>
                {Array.isArray(sc.steps) && (
                  <ol className="mt-2.5 list-decimal space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    {sc.steps.map((step, sIdx) => (
                      <li key={sIdx}>{step}</li>
                    ))}
                  </ol>
                )}
                <p className="mt-2.5 rounded-lg bg-slate-50 p-2 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                  <strong>Expected:</strong> {sc.expectedResult}
                </p>
              </div>
            ))}
          </div>

          {(uiPlan.uiRisks?.length > 0 || uiPlan.recommendations?.length > 0) && (
            <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
              {uiPlan.uiRisks?.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4" /> Potential UI Risks
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                    {uiPlan.uiRisks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {uiPlan.recommendations?.length > 0 && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
                  <h4 className="text-xs font-semibold uppercase text-blue-800 dark:text-blue-300">
                    QA UI Recommendations
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                    {uiPlan.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
