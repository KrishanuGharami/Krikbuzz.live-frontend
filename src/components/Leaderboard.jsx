import React from 'react';
import { Trophy } from 'lucide-react';

export function Leaderboard({ leaderboard, currentUserId, isLoading }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-[#0E1627] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-white">
          <Trophy className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
          Live Leaderboard
        </h2>
        <span className="text-[11px] text-slate-400">
          {leaderboard?.length || 0} fan{leaderboard?.length === 1 ? '' : 's'}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-800/50" />
          ))}
        </div>
      ) : !leaderboard || leaderboard.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-500">
          No predictions ranked yet. Be the first to score points!
        </p>
      ) : (
        <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {leaderboard.map((entry) => {
            const isMe = currentUserId && Number(entry.userId) === Number(currentUserId);
            return (
              <li
                key={entry.userId}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  isMe
                    ? 'border-[#A3E635]/40 bg-[#A3E635]/10'
                    : 'border-slate-800 bg-[#0A111F]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums ${
                      entry.rank === 1
                        ? 'bg-[#A3E635] text-[#070D17]'
                        : entry.rank === 2
                          ? 'bg-slate-300 text-slate-900'
                          : entry.rank === 3
                            ? 'bg-amber-600/80 text-white'
                            : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {entry.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">
                      {entry.name} {isMe && <span className="text-[10px] text-[#A3E635]">(You)</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {entry.correctPredictions} exact • {entry.settledCount} settled
                    </div>
                  </div>
                </div>
                <div className="shrink-0 font-display text-sm font-bold text-[#A3E635] tabular-nums">
                  {entry.points} <span className="text-[10px] font-normal text-slate-400">pts</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
