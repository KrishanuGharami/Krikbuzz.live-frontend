import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed right-4 bottom-20 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 lg:bottom-5"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const cls =
          t.type === 'error'
            ? 'border-rose-500/40 bg-[#1A0E14] text-rose-200'
            : t.type === 'success'
              ? 'border-[#A3E635]/40 bg-[#101C12] text-[#D9F99D]'
              : 'border-slate-700 bg-[#0F172A] text-slate-100';
        const Icon =
          t.type === 'error' ? AlertCircle : t.type === 'success' ? CheckCircle2 : Info;
        return (
          <div
            key={t.id}
            role="status"
            className={`animate-ball-in flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-xl ${cls}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
