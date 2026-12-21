import { HelpCircle, Shield, Terminal, Globe, MonitorCheck } from 'lucide-react';

export default function HelpSupportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="h-6 w-6 text-blue-600" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Help & Support</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Quick guide to configuring, running, and understanding AI TestPilot.
        </p>

        <div className="mt-6 space-y-5 text-sm text-slate-600 dark:text-slate-300">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Shield className="h-4 w-4 text-blue-600" /> 1. Secure Serverless AI Setup
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              AI TestPilot never exposes API keys in browser code. Place your key in <code className="font-mono">.env.local</code> (for local development) or in Vercel Environment Variables under <code className="font-mono">XAI_API_KEY</code> (or <code className="font-mono">GROQ_API_KEY</code>). Never prefix secret keys with <code className="font-mono">VITE_</code>.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Globe className="h-4 w-4 text-blue-600" /> 2. Browser API Testing & CORS
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              The API Testing page uses the browser Fetch API directly. External APIs that do not send <code className="font-mono">Access-Control-Allow-Origin</code> headers will be blocked by browser CORS policies. AI TestPilot explicitly reports CORS blocks instead of fabricating results.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <MonitorCheck className="h-4 w-4 text-blue-600" /> 3. Optional Playwright Browser Automation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              By default, UI Testing generates comprehensive AI UI test plans. To run real headless Chromium checks (screenshots, console errors, network failures), deploy a Playwright runner service and configure <code className="font-mono">PLAYWRIGHT_SERVICE_URL</code> and <code className="font-mono">PLAYWRIGHT_SERVICE_TOKEN</code> on your server.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Terminal className="h-4 w-4 text-blue-600" /> 4. Local Storage & Data Portability
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              Projects, test runs, test cases, and bug reports are stored locally in your browser&apos;s <code className="font-mono">localStorage</code>. Use Settings → Export Application Data to back up or transfer your workspace as JSON.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
