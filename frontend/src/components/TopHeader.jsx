import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Moon, Sun, User, ChevronRight, CheckCheck, Trash2, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../utils/validators';

export default function TopHeader({ pageTitle, breadcrumbs = [], onOpenMobileMenu }) {
  const { settings, toggleTheme, notifications, markAllNotificationsRead, clearNotifications, metrics } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400">
              AI TestPilot
            </Link>
            {breadcrumbs.map((crumb, idx) => (
              <span key={idx} className="flex items-center gap-1.5 truncate">
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {crumb.to ? (
                  <Link to={crumb.to} className="hover:text-blue-600 dark:hover:text-blue-400">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">{crumb.label}</span>
                )}
              </span>
            ))}
          </div>
          <h1 className="truncate text-base font-semibold text-slate-900 dark:text-white sm:text-lg">{pageTitle}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={settings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          {settings.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</span>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        title="Mark all as read"
                        className="rounded p-1 text-xs text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
                      >
                        <CheckCheck className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={clearNotifications}
                        title="Clear notifications"
                        className="rounded p-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No notifications yet. Activity from AI test runs will appear here.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 text-xs ${
                        n.read ? 'bg-white dark:bg-slate-900' : 'bg-blue-50/50 dark:bg-blue-950/20'
                      }`}
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">{n.message}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(n.createdAt)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Placeholder */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-white">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="hidden sm:block">
              <p className="max-w-[120px] truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                QA Engineer
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {settings.workspaceName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Local Browser Workspace</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs dark:bg-slate-800/70">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{metrics.totalProjects}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Projects</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{metrics.totalTestRuns}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Test Runs</p>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                No login required. Non-sensitive workspace history is stored locally in this browser.
              </p>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="mt-3 block w-full rounded-lg bg-slate-900 py-1.5 text-center text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
              >
                Workspace Settings
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
