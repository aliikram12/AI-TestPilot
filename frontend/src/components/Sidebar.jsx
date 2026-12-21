import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FolderKanban,
  ClipboardCheck,
  Bug,
  History,
  FileBarChart2,
  Settings,
  HelpCircle,
  Info,
  Tag,
  ChevronLeft,
  ChevronRight,
  Webhook,
  MonitorCheck,
  X,
} from 'lucide-react';
import Logo from './Logo';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/new-test', label: 'New Test', icon: PlusCircle },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/test-cases', label: 'Test Cases', icon: ClipboardCheck },
  { to: '/api-testing', label: 'API Testing', icon: Webhook },
  { to: '/ui-testing', label: 'UI Testing', icon: MonitorCheck },
  { to: '/bug-reports', label: 'Bug Reports', icon: Bug },
  { to: '/history', label: 'Test History', icon: History },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenAbout,
  onOpenVersion,
}) {
  const navContent = (isMobile = false) => {
    const isCollapsed = isMobile ? false : collapsed;
    return (
      <div className="flex h-full flex-col bg-navy-900 text-slate-300">
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          <NavLink to="/" onClick={isMobile ? onCloseMobile : undefined} className="min-w-0">
            <Logo collapsed={isCollapsed} showTagline />
          </NavLink>
          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation drawer"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white lg:inline-flex"
            >
              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {PRIMARY_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={isMobile ? onCloseMobile : undefined}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                } ${isCollapsed ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!isCollapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800/80 px-3 py-3 space-y-1">
          <NavLink
            to="/help"
            onClick={isMobile ? onCloseMobile : undefined}
            title={isCollapsed ? 'Help & Support' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              } ${isCollapsed ? 'justify-center px-2' : ''}`
            }
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Help & Support</span>}
          </NavLink>

          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              onOpenAbout();
            }}
            title={isCollapsed ? 'About AI TestPilot' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-200 ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <Info className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>About</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              onOpenVersion();
            }}
            title={isCollapsed ? 'Version 1.0.0' : undefined}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-200 ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <span className="flex items-center gap-3">
              <Tag className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>Version Info</span>}
            </span>
            {!isCollapsed && (
              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-blue-400">v1.0.0</span>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800 lg:block transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{navContent(true)}</div>
        </div>
      )}
    </>
  );
}
