import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Bug,
  ShieldAlert,
  Plus,
  ArrowRight,
  Activity,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import EmptyState from '../components/EmptyState';
import { formatDateShort } from '../utils/validators';

const SEVERITY_COLORS = {
  Critical: '#e11d48',
  High: '#f97316',
  Medium: '#f59e0b',
  Low: '#3b82f6',
  Informational: '#64748b',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { metrics, projects, testRuns, testCases, bugReports } = useApp();

  const statCards = [
    {
      label: 'Total Projects',
      value: metrics.totalProjects,
      icon: FolderKanban,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Total Test Runs',
      value: metrics.totalTestRuns,
      icon: PlayCircle,
      color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      label: 'Passed Tests',
      value: metrics.passedTests,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Failed Tests',
      value: metrics.failedTests,
      icon: XCircle,
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      label: 'Detected Bugs',
      value: metrics.detectedBugs,
      icon: Bug,
      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      label: 'Critical Bugs',
      value: metrics.criticalBugs,
      icon: ShieldAlert,
      color: 'text-red-600 bg-red-50 dark:bg-red-950/60 dark:text-red-400',
    },
  ];

  // Chart 1: Testing Activity by date (from actual saved runs)
  const activityData = useMemo(() => {
    if (testRuns.length === 0) return [];
    const grouped = new Map();
    [...testRuns].reverse().forEach((run) => {
      const label = formatDateShort(run.createdAt);
      const prev = grouped.get(label) || { date: label, runs: 0, cases: 0 };
      prev.runs += 1;
      prev.cases += run.testCaseCount || 0;
      grouped.set(label, prev);
    });
    return Array.from(grouped.values()).slice(-10);
  }, [testRuns]);

  // Chart 2: Test Pass vs Fail (from actual testCases)
  const passFailData = useMemo(() => {
    if (testCases.length === 0) return [];
    return [
      { name: 'Passed', count: metrics.passedTests, fill: '#10b981' },
      { name: 'Failed', count: metrics.failedTests, fill: '#f43f5e' },
      { name: 'Blocked', count: metrics.blockedTests, fill: '#f59e0b' },
      { name: 'Pending Exec', count: metrics.pendingTests, fill: '#3b82f6' },
    ];
  }, [testCases.length, metrics]);

  // Chart 3: Bug Severity Distribution (from actual bugReports)
  const severityData = useMemo(() => {
    if (bugReports.length === 0) return [];
    const order = ['Critical', 'High', 'Medium', 'Low', 'Informational'];
    return order
      .map((sev) => ({
        name: sev,
        value: bugReports.filter((b) => b.severity === sev).length,
        color: SEVERITY_COLORS[sev],
      }))
      .filter((item) => item.value > 0);
  }, [bugReports]);

  const recentRuns = testRuns.slice(0, 5);
  const recentBugs = bugReports.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
      >
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300">
            <Activity className="h-3.5 w-3.5" />
            AI QA Workspace Ready
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome to AI TestPilot
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your intelligent software quality assurance workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/api-testing"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            API Tester
          </Link>
          <Link
            to="/new-test"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            + Start New Test
          </Link>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{card.value}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Onboarding Empty State for brand-new workspace */}
      {testRuns.length === 0 && projects.length === 0 && bugReports.length === 0 && (
        <EmptyState
          icon={PlayCircle}
          title="No tests or projects recorded yet"
          description="All metrics above start at zero. Launch your first AI-powered test analysis, run a live API request, or create a project to populate your workspace."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/new-test"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Start First AI Test
              </Link>
              <Link
                to="/projects"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Create a Project
              </Link>
            </div>
          }
        />
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 1. Testing Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Testing Activity</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Runs & generated cases over time</p>
            </div>
          </div>
          {activityData.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400 dark:bg-slate-800/50">
              No testing activity recorded yet
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="colorCases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Area type="monotone" dataKey="cases" name="Test Cases" stroke="#2563eb" fill="url(#colorCases)" strokeWidth={2} />
                  <Area type="monotone" dataKey="runs" name="Test Runs" stroke="#0ea5e9" fill="none" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Test Pass vs Fail */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Test Pass vs Fail</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Confirmed execution vs pending plans</p>
          </div>
          {passFailData.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400 dark:bg-slate-800/50">
              No test cases available yet
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={passFailData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar dataKey="count" name="Cases" radius={[6, 6, 0, 0]}>
                    {passFailData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 3. Bug Severity Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Bug Severity Distribution</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Confirmed defects & AI-identified risks</p>
          </div>
          {severityData.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400 dark:bg-slate-800/50">
              No bugs or risks logged yet
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {severityData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Testing Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recent Testing Activity</h3>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentRuns.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-10 text-center text-sm text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
              No test runs yet. Click <span className="font-semibold text-blue-600">+ Start New Test</span> to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="pb-3 pr-3 font-medium">Project Name</th>
                    <th className="pb-3 pr-3 font-medium">Test Type</th>
                    <th className="pb-3 pr-3 font-medium">Date</th>
                    <th className="pb-3 pr-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentRuns.map((run) => (
                    <tr key={run.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-900 dark:text-white">{run.appName}</p>
                        <a
                          href={run.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex max-w-[180px] items-center gap-1 truncate text-xs text-slate-500 hover:text-blue-600 dark:text-slate-400"
                        >
                          {run.websiteUrl}
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600 dark:text-slate-300">{run.testingType}</td>
                      <td className="py-3 pr-3 text-xs text-slate-500 dark:text-slate-400">
                        {formatDateShort(run.createdAt)}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={run.status} />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/reports/${run.id}`)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Bugs */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recent Bugs & Risks</h3>
            <Link
              to="/bug-reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentBugs.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-10 text-center text-sm text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
              No bugs or AI-identified issues recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="pb-3 pr-3 font-medium">Bug Title</th>
                    <th className="pb-3 pr-3 font-medium">Severity</th>
                    <th className="pb-3 pr-3 font-medium">Feature</th>
                    <th className="pb-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentBugs.map((bug) => (
                    <tr
                      key={bug.id}
                      onClick={() => navigate('/bug-reports')}
                      className="cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 pr-3">
                        <p className="max-w-[220px] truncate font-medium text-slate-900 dark:text-white">{bug.title}</p>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {bug.isConfirmed ? 'Confirmed Bug' : 'AI Potential Issue'}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <SeverityBadge severity={bug.severity} />
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600 dark:text-slate-300">{bug.affectedFeature}</td>
                      <td className="py-3 text-right">
                        <StatusBadge status={bug.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
