export default function Logo({ collapsed = false, showTagline = false }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 shadow-sm ring-1 ring-blue-400/30">
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M18 4L30 9.2V17.6C30 24.9 24.9 30.9 18 32.8C11.1 30.9 6 24.9 6 17.6V9.2L18 4Z"
            fill="rgba(255,255,255,0.12)"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M13 18.2L16.5 21.7L23.5 14.5"
            stroke="#93C5FD"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-navy-900" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-base font-bold tracking-tight text-white">AI TestPilot</span>
          </div>
          {showTagline && (
            <p className="truncate text-[11px] text-slate-400">Intelligent QA Automation</p>
          )}
        </div>
      )}
    </div>
  );
}
