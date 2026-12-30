import React from 'react';
import { Wifi, WifiOff, RefreshCw, LogOut, User, Shield, Play } from 'lucide-react';

export function Header({
  connectionState,
  user,
  onOpenAuth,
  onLogout,
  onAdminStep,
  adminStepping,
}) {
  const statusConfig = {
    live: {
      label: 'Live',
      dot: 'bg-[#A3E635]',
      text: 'text-[#A3E635]',
      border: 'border-[#A3E635]/30 bg-[#A3E635]/10',
      Icon: Wifi,
    },
    reconnecting: {
      label: 'Reconnecting',
      dot: 'bg-amber-400',
      text: 'text-amber-300',
      border: 'border-amber-400/30 bg-amber-400/10',
      Icon: RefreshCw,
    },
    offline: {
      label: 'Offline',
      dot: 'bg-rose-400',
      text: 'text-rose-300',
      border: 'border-rose-400/30 bg-rose-400/10',
      Icon: WifiOff,
    },
  };

  const st = statusConfig[connectionState] || statusConfig.offline;
  const StatusIcon = st.Icon;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070D17]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/icon.svg"
            alt="Krikbuzz Live logo"
            className="h-9 w-9 shrink-0 rounded-xl"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display truncate text-lg font-bold tracking-tight text-white">
                Krikbuzz <span className="text-[#A3E635]">Live</span>
              </span>
              <span className="hidden rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-slate-300 uppercase sm:inline-block">
                Simulated Demo
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-slate-400 sm:block">
              AI-Powered Cricket Match Centre • Not an actual live match
            </p>
          </div>
        </div>

        {/* Status & Auth Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${st.border} ${st.text}`}
          >
            <StatusIcon
              className={`h-3.5 w-3.5 ${connectionState === 'reconnecting' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{st.label}</span>
          </div>

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={onAdminStep}
              disabled={adminStepping}
              title="Trigger next simulated ball (Admin only)"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-[#152138] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#A3E635]/50 hover:text-[#A3E635] disabled:opacity-50 md:inline-flex"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Next Ball</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0F172A] px-2.5 py-1.5 text-xs text-slate-200 sm:flex">
                {user.role === 'admin' ? (
                  <Shield className="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" />
                ) : (
                  <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                )}
                <span className="max-w-[120px] truncate font-medium">{user.name}</span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#101A2E] px-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-9 rounded-lg bg-[#A3E635] px-3.5 text-xs font-semibold text-[#070D17] transition hover:bg-[#BEF264]"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
