import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopHeader from '../components/TopHeader';
import { Modal } from '../components/Modal';
import Logo from '../components/Logo';

const ROUTE_META = {
  '/': { title: 'Dashboard', breadcrumbs: [{ label: 'Dashboard' }] },
  '/new-test': { title: 'Start New Software Test', breadcrumbs: [{ label: 'New Test' }] },
  '/projects': { title: 'Projects', breadcrumbs: [{ label: 'Projects' }] },
  '/test-cases': { title: 'Test Cases', breadcrumbs: [{ label: 'Test Cases' }] },
  '/api-testing': { title: 'API Testing', breadcrumbs: [{ label: 'API Testing' }] },
  '/ui-testing': { title: 'UI Testing', breadcrumbs: [{ label: 'UI Testing' }] },
  '/bug-reports': { title: 'Bug Reports', breadcrumbs: [{ label: 'Bug Reports' }] },
  '/history': { title: 'Test History', breadcrumbs: [{ label: 'Test History' }] },
  '/reports': { title: 'QA Reports', breadcrumbs: [{ label: 'Reports' }] },
  '/execution': { title: 'Test Execution', breadcrumbs: [{ label: 'Test Execution' }] },
  '/settings': { title: 'Settings', breadcrumbs: [{ label: 'Settings' }] },
  '/help': { title: 'Help & Support', breadcrumbs: [{ label: 'Help & Support' }] },
};

export default function MainLayout({ children }) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);

  const basePath = `/${location.pathname.split('/')[1] || ''}`;
  const meta = ROUTE_META[basePath] || { title: 'AI TestPilot', breadcrumbs: [{ label: 'Workspace' }] };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenVersion={() => setVersionOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          pageTitle={meta.title}
          breadcrumbs={meta.breadcrumbs}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* About Modal */}
      <Modal
        isOpen={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="About AI TestPilot"
        subtitle="Intelligent Software Testing. Automated Bug Detection."
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <div className="rounded-xl bg-navy-900 p-4 text-white">
            <Logo showTagline />
          </div>
          <p className="leading-relaxed">
            AI TestPilot is a frontend-focused AI software testing and quality assurance workspace designed for modern
            engineering teams. It combines senior QA AI reasoning via a secure serverless API proxy with browser-based
            API testing, optional Playwright automation integration, structured bug tracking, and PDF/JSON/CSV reporting.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
            <p className="font-semibold text-slate-900 dark:text-white">Architecture & Privacy Guarantees</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              <li>No traditional backend database or user login required.</li>
              <li>Non-sensitive QA workspace history is stored locally in your browser via localStorage.</li>
              <li>AI API credentials stay strictly inside private server-side environment variables.</li>
              <li>AI-generated test plans are always clearly separated from execution-confirmed evidence.</li>
            </ul>
          </div>
        </div>
      </Modal>

      {/* Version Modal */}
      <Modal
        isOpen={versionOpen}
        onClose={() => setVersionOpen(false)}
        title="Version Information"
        subtitle="Build & runtime details"
        maxWidth="max-w-md"
      >
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Application</span>
            <span className="font-semibold text-slate-900 dark:text-white">AI TestPilot</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Version</span>
            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">v1.0.0</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Frontend Stack</span>
            <span className="font-medium text-slate-900 dark:text-white">React 18 + Vite + Tailwind</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">AI Proxy Endpoint</span>
            <span className="font-mono text-xs text-slate-800 dark:text-slate-200">POST /api/grok</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
