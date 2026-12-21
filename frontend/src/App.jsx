import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { AppProvider } from './context/AppContext';
import MainLayout from './layouts/MainLayout';
import ErrorBoundary from './components/ErrorBoundary';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const NewTestPage = lazy(() => import('./pages/NewTestPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const TestCasesPage = lazy(() => import('./pages/TestCasesPage'));
const ApiTestingPage = lazy(() => import('./pages/ApiTestingPage'));
const UiTestingPage = lazy(() => import('./pages/UiTestingPage'));
const BugReportsPage = lazy(() => import('./pages/BugReportsPage'));
const TestHistoryPage = lazy(() => import('./pages/TestHistoryPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const TestExecutionPage = lazy(() => import('./pages/TestExecutionPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const HelpSupportPage = lazy(() => import('./pages/HelpSupportPage'));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-slate-500 dark:text-slate-400">
      <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
      <span className="text-sm font-medium">Loading workspace...</span>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <MainLayout>
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/new-test" element={<NewTestPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/test-cases" element={<TestCasesPage />} />
                <Route path="/api-testing" element={<ApiTestingPage />} />
                <Route path="/ui-testing" element={<UiTestingPage />} />
                <Route path="/bug-reports" element={<BugReportsPage />} />
                <Route path="/history" element={<TestHistoryPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/reports/:runId" element={<ReportsPage />} />
                <Route path="/execution" element={<TestExecutionPage />} />
                <Route path="/execution/:runId" element={<TestExecutionPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/help" element={<HelpSupportPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </MainLayout>
      </BrowserRouter>
    </AppProvider>
  );
}
