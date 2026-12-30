import React from 'react';
import { Sparkles, Radio } from 'lucide-react';

function OutcomePill({ ball }) {
  const label = ball.label || (ball.isWicket ? 'W' : String(ball.totalRuns));
  let cls = 'bg-slate-800 text-slate-200 border-slate-700';
  if (ball.isWicket) cls = 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  else if (label === '6') cls = 'bg-[#A3E635] text-[#070D17] border-[#A3E635]';
  else if (label === '4') cls = 'bg-sky-400/20 text-sky-200 border-sky-400/40';
  else if (!ball.isLegalBall) cls = 'bg-amber-400/15 text-amber-200 border-amber-400/40';
  else if (label === '0') cls = 'bg-[#0A111F] text-slate-500 border-slate-800';

  return (
    <span className={`inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-lg border text-xs font-bold tabular-nums ${cls}`}>
      {label}
    </span>
  );
}

export function BallFeed({ balls, isLoading }) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-800/50" />
        ))}
      </div>
    );
  }

  if (!balls || balls.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <Radio className="mb-3 h-8 w-8 text-slate-600" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-300">Waiting for live deliveries</p>
        <p className="mt-1 text-xs text-slate-500">
          The simulated match generates a ball every few seconds.
        </p>
      </div>
    );
  }

  return (
    <div
      className="max-h-[540px] space-y-2.5 overflow-y-auto p-4 pr-3"
      aria-label="Ball-by-ball commentary feed"
      aria-live="polite"
    >
      {balls.map((ball) => (
        <article
          key={ball.seq}
          className="animate-ball-in flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#0A111F] p-3 transition hover:border-slate-700"
        >
          <div className="flex w-12 shrink-0 flex-col items-center gap-1">
            <span className="text-xs font-semibold text-slate-300 tabular-nums">
              {ball.overDisplay}
            </span>
            <OutcomePill ball={ball} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-slate-300">
                {ball.bowler} <span className="text-slate-500">to</span>{' '}
                <strong className="text-white">{ball.batter}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                {ball.commentarySource === 'ai' ? (
                  <span className="inline-flex items-center gap-1 rounded bg-[#A3E635]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#A3E635]">
                    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                    AI
                  </span>
                ) : (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                    Fallback
                  </span>
                )}
                <span className="tabular-nums text-[10px] text-slate-500">#{ball.seq}</span>
              </div>
            </div>

            <p className="mt-1 text-sm leading-relaxed text-slate-200">
              {ball.commentary}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
