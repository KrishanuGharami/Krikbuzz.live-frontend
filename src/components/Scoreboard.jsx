import React from 'react';
import { Activity, Target, Trophy, AlertCircle } from 'lucide-react';

function BallChip({ ball }) {
  const label = ball.label || (ball.isWicket ? 'W' : String(ball.totalRuns ?? 0));
  let style = 'border-slate-700 bg-slate-800/90 text-slate-200';
  if (ball.isWicket) {
    style = 'border-rose-500/60 bg-rose-500/20 text-rose-300 font-bold';
  } else if (label === '6') {
    style = 'border-[#A3E635]/70 bg-[#A3E635] text-[#070D17] font-bold';
  } else if (label === '4') {
    style = 'border-sky-400/60 bg-sky-400/20 text-sky-200 font-bold';
  } else if (!ball.isLegalBall) {
    style = 'border-amber-400/50 bg-amber-400/15 text-amber-200 font-semibold';
  } else if (label === '0') {
    style = 'border-slate-800 bg-[#0B1322] text-slate-500';
  }

  return (
    <span
      title={`Over ${ball.overNumber} (${ball.overDisplay}) • ${label}`}
      className={`inline-flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-full border px-2 text-xs tabular-nums transition-transform ${style}`}
    >
      {label}
    </span>
  );
}

export function Scoreboard({ scoreboard, matchMeta, latestSeq, lastUpdatedAt, connectionState, isLoading }) {
  if (isLoading || !scoreboard) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5 sm:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-40 rounded bg-slate-800" />
          <div className="flex items-end justify-between gap-4">
            <div className="h-12 w-56 rounded bg-slate-800" />
            <div className="h-8 w-28 rounded bg-slate-800" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="h-14 rounded-xl bg-slate-800/70" />
            <div className="h-14 rounded-xl bg-slate-800/70" />
            <div className="h-14 rounded-xl bg-slate-800/70" />
          </div>
        </div>
      </section>
    );
  }

  const recent = scoreboard.recentBalls || [];
  const lastBall = recent[recent.length - 1];
  const isBoundary = lastBall && (lastBall.label === '4' || lastBall.label === '6');

  const statusBadgeText =
    scoreboard.status === 'completed'
      ? 'Match Complete'
      : scoreboard.status === 'innings_break'
        ? 'Innings Break'
        : `Innings ${scoreboard.currentInnings} Live`;

  return (
    <section
      aria-label="Live cricket scoreboard"
      className={`rounded-2xl border border-slate-800/90 bg-[#0E1627] p-5 shadow-xl shadow-black/30 sm:p-6 ${
        isBoundary ? 'animate-boundary' : ''
      }`}
    >
      {/* Top Meta Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A3E635]/30 bg-[#A3E635]/10 px-2.5 py-0.5 font-semibold text-[#A3E635]">
            <Activity className="h-3 w-3" aria-hidden="true" />
            {statusBadgeText}
          </span>
          <span className="rounded-full border border-slate-700/80 bg-slate-800/60 px-2.5 py-0.5 font-medium text-slate-300">
            {matchMeta?.format || `T${scoreboard.oversPerInnings} Simulated`} • Cycle #{scoreboard.matchCycle}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700/70 bg-slate-900 px-2.5 py-0.5 text-slate-400 sm:hidden">
            <AlertCircle className="h-3 w-3" aria-hidden="true" />
            Simulated Demo
          </span>
        </div>

        <div className="tabular-nums text-[11px] text-slate-400">
          Seq #{latestSeq || matchMeta?.lastSeq || 0}
          {connectionState === 'offline' && lastUpdatedAt && (
            <span className="ml-2 text-amber-300">
              • Cached {new Date(lastUpdatedAt).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* Main Score Row */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A3E635]/30 bg-[#152138] font-display text-sm font-bold text-[#A3E635]">
              {scoreboard.battingTeamShort}
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                {scoreboard.battingTeam}{' '}
                <span className="text-sm font-medium text-slate-400">
                  vs {scoreboard.bowlingTeam}
                </span>
              </h1>
              {scoreboard.firstInningsScore && (
                <p className="text-xs text-slate-400">
                  1st Inn: <span className="font-semibold text-slate-200">{scoreboard.firstInningsScore.battingTeamShort}</span>{' '}
                  <span className="tabular-nums text-slate-200">
                    {scoreboard.firstInningsScore.runs}/{scoreboard.firstInningsScore.wickets}
                  </span>{' '}
                  ({scoreboard.firstInningsScore.oversDisplay} ov)
                </p>
              )}
            </div>
          </div>

          {/* Big Score */}
          <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <div
              key={`${scoreboard.runs}-${scoreboard.wickets}-${scoreboard.legalBalls}`}
              className="animate-score-flash font-display text-5xl font-bold tracking-tight text-white tabular-nums sm:text-6xl"
              aria-live="polite"
            >
              {scoreboard.runs}
              <span className="text-slate-500">/</span>
              {scoreboard.wickets}
            </div>
            <div className="flex flex-col">
              <span className="font-display text-xl font-semibold text-[#A3E635] tabular-nums">
                {scoreboard.oversDisplay}
                <span className="ml-1 text-sm font-normal text-slate-400">
                  / {scoreboard.oversPerInnings}.0 ov
                </span>
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                CRR <span className="font-semibold text-slate-200">{Number(scoreboard.runRate).toFixed(2)}</span>
                {scoreboard.requiredRunRate !== null && (
                  <>
                    {' '}• RRR{' '}
                    <span className="font-semibold text-amber-300">
                      {Number(scoreboard.requiredRunRate).toFixed(2)}
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Match result / target chase callout */}
          {scoreboard.result ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#A3E635]/40 bg-[#A3E635]/10 px-3 py-1.5 text-sm font-semibold text-[#A3E635]">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {scoreboard.result} — next simulated match starting shortly
            </div>
          ) : scoreboard.target != null && scoreboard.currentInnings === 2 ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 text-xs font-medium text-sky-200 tabular-nums">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              Target <strong className="text-white">{scoreboard.target}</strong> • Need{' '}
              <strong className="text-white">{scoreboard.runsNeeded}</strong> runs from{' '}
              <strong className="text-white">{scoreboard.ballsRemaining}</strong> legal balls
            </div>
          ) : scoreboard.status === 'innings_break' ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200">
              Innings break • Target set at {scoreboard.target} • 2nd innings begins shortly
            </div>
          ) : null}
        </div>

        {/* Crease / Current Bowler Mini Cards */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-[440px] lg:shrink-0">
          <div className="rounded-xl border border-slate-800 bg-[#0A111F] p-3">
            <div className="text-[11px] font-medium text-[#A3E635]">On Strike *</div>
            <div className="mt-1 truncate text-sm font-semibold text-white">
              {scoreboard.striker?.name || '—'}
            </div>
            <div className="mt-1 text-xs text-slate-300 tabular-nums">
              <strong className="text-white">{scoreboard.striker?.runs ?? 0}</strong> ({scoreboard.striker?.balls ?? 0})
              <span className="ml-2 text-slate-500">SR {scoreboard.striker?.strikeRate ?? 0}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0A111F] p-3">
            <div className="text-[11px] font-medium text-slate-400">Non-Striker</div>
            <div className="mt-1 truncate text-sm font-semibold text-slate-200">
              {scoreboard.nonStriker?.name || '—'}
            </div>
            <div className="mt-1 text-xs text-slate-300 tabular-nums">
              <strong className="text-slate-100">{scoreboard.nonStriker?.runs ?? 0}</strong> ({scoreboard.nonStriker?.balls ?? 0})
              <span className="ml-2 text-slate-500">SR {scoreboard.nonStriker?.strikeRate ?? 0}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0A111F] p-3">
            <div className="text-[11px] font-medium text-sky-300">Bowling</div>
            <div className="mt-1 truncate text-sm font-semibold text-white">
              {scoreboard.currentBowler?.name || '—'}
            </div>
            <div className="mt-1 text-xs text-slate-300 tabular-nums">
              <strong className="text-white">
                {scoreboard.currentBowler?.wickets ?? 0}/{scoreboard.currentBowler?.runsConceded ?? 0}
              </strong>{' '}
              ({scoreboard.currentBowler?.oversDisplay ?? '0.0'})
            </div>
          </div>
        </div>
      </div>

      {/* Recent Balls Strip */}
      <div className="mt-5 flex items-center gap-3 border-t border-slate-800/80 pt-4">
        <span className="shrink-0 text-xs font-medium text-slate-400">Recent</span>
        <div
          className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-1"
          aria-label="Recent deliveries"
        >
          {recent.length === 0 ? (
            <span className="text-xs text-slate-500">Waiting for first delivery...</span>
          ) : (
            recent.map((b, i) => <BallChip key={`${b.seq ?? i}-${b.overDisplay}-${b.label}`} ball={b} />)
          )}
        </div>
      </div>
    </section>
  );
}
