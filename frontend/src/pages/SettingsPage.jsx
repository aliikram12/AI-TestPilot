import { useEffect, useState } from 'react';
import {
  Sun,
  Moon,
  Trash2,
  Download,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Server,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { checkAiProxyHealth } from '../services/aiService';
import { exportAsJson } from '../utils/exporters';
import { ConfirmDialog } from '../components/Modal';

export default function SettingsPage() {
  const {
    settings,
    updateSettings,
    resetSettings,
    clearAllHistory,
    projects,
    testRuns,
    testCases,
    bugReports,
  } = useApp();

  const [proxyHealth, setProxyHealth] = useState({ loading: true, configured: false, provider: null, model: null });
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    checkAiProxyHealth().then((res) => {
      setProxyHealth({
        loading: false,
        configured: Boolean(res?.configured),
        provider: res?.provider || null,
        model: res?.model || null,
      });
    });
  }, []);

  const handleExportAllData = () => {
    exportAsJson(
      {
        exportedAt: new Date().toISOString(),
        app: 'AI TestPilot',
        projects,
        testRuns,
        testCases,
        bugReports,
        settings,
      },
      'ai-testpilot-workspace-backup.json'
    );
    toast.success('Exported local workspace data.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* General Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">General Settings</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Customize your local AI TestPilot QA workspace preferences.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Workspace Name</label>
            <input
              type="text"
              value={settings.workspaceName}
              onChange={(e) => updateSettings({ workspaceName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Default Testing Type
            </label>
            <select
              value={settings.defaultTestingType}
              onChange={(e) => updateSettings({ defaultTestingType: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {[
                'Complete Testing',
                'Functional Testing',
                'UI Testing',
                'API Testing',
                'Regression Testing',
                'Performance Analysis',
                'Security Analysis',
              ].map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Appearance & Theme */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Appearance & Theme</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Choose between Light Mode and Dark Mode.</p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              updateSettings({ theme: 'light' });
              toast.success('Switched to Light Mode');
            }}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              settings.theme === 'light'
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 dark:bg-blue-950/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Light Mode</p>
              <p className="text-xs text-slate-500">Clean white workspace with dark navy sidebar</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              updateSettings({ theme: 'dark' });
              toast.success('Switched to Dark Mode');
            }}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              settings.theme === 'dark'
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 dark:bg-blue-950/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Moon className="h-5 w-5 text-blue-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Dark Mode</p>
              <p className="text-xs text-slate-500">Low-glare slate theme for extended QA sessions</p>
            </div>
          </button>
        </div>
      </section>

      {/* Testing Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Testing Preferences</h2>
        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Confirm Destructive API Operations (PUT / PATCH / DELETE)
              </p>
              <p className="text-xs text-slate-500">Require explicit confirmation before sending mutating requests.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.confirmDestructiveApi}
              onChange={(e) => updateSettings({ confirmDestructiveApi: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Auto-Save AI Runs to Test History</p>
              <p className="text-xs text-slate-500">
                Persist non-sensitive test summaries and generated test cases in browser localStorage.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSaveHistory}
              onChange={(e) => updateSettings({ autoSaveHistory: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
          </label>
        </div>
      </section>

      {/* Serverless Security Status (NO API key input field!) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Serverless AI Proxy Security</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          API credentials are never stored or entered in the browser. They are loaded exclusively inside the serverless <code className="font-mono">/api/grok</code> proxy.
        </p>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            {proxyHealth.configured ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-amber-600" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {proxyHealth.loading
                  ? 'Checking /api/grok status...'
                  : proxyHealth.configured
                    ? `Connected (${proxyHealth.provider} • ${proxyHealth.model})`
                    : 'Server-side API Key Not Configured'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure <code className="font-mono">XAI_API_KEY</code> or <code className="font-mono">GROQ_API_KEY</code> in <code className="font-mono">.env.local</code> or Vercel Environment Variables.
              </p>
            </div>
          </div>
          <ShieldCheck className="h-5 w-5 text-slate-400" />
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Data Management</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Export or clear non-sensitive data stored locally in this browser.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportAllData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" /> Export Application Data
          </button>

          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <Trash2 className="h-4 w-4" /> Clear Local History
          </button>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            <RotateCcw className="h-4 w-4" /> Reset Settings
          </button>
        </div>
      </section>

      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          clearAllHistory();
          toast.success('Local test history cleared.');
        }}
        title="Clear Local History"
        message="This will permanently delete all saved test runs, test cases, and bug reports from this browser's localStorage."
        confirmLabel="Clear History"
      />

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetSettings();
          toast.success('Settings reset to defaults.');
        }}
        title="Reset Settings"
        message="Restore default workspace name, light theme, and testing preferences?"
        confirmLabel="Reset Settings"
        variant="warning"
      />
    </div>
  );
}
