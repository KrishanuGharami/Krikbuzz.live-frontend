import React, { useState, useEffect, useId } from 'react';
import { Target, Lock, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { api } from '../api.js';

const BUCKETS = [
  { id: '0-5', label: '0–5 runs', hint: 'Quiet over' },
  { id: '6-10', label: '6–10 runs', hint: 'Balanced over' },
  { id: '11+', label: '11+ runs', hint: 'Big over' },
];

export function Predictions({ matchId, scoreboard, user, token, predictions, onRefreshPredictions, onOpenAuth, onToast }) {
  const id = useId();
  const maxOvers = scoreboard?.oversPerInnings || 5;
  const currentInnings = scoreboard?.currentInnings || 1;
  // Next over that hasn't started yet (1-indexed)
  const currentOverInProgress = Math.floor((scoreboard?.legalBalls || 0) / 6) + 1;
  const suggestedOver =
    scoreboard?.legalBalls % 6 === 0 && !scoreboard?.recentBalls?.some((b) => b.innings === currentInnings && b.overNumber === currentOverInProgress)
      ? currentOverInProgress
      : currentOverInProgress + 1;

  const targetInnings = suggestedOver <= maxOvers ? currentInnings : currentInnings === 1 ? 2 : 1;
  const defaultOver = suggestedOver <= maxOvers ? suggestedOver : 1;

  const [innings, setInnings] = useState(targetInnings);
  const [over, setOver] = useState(defaultOver);
  const [bucket, setBucket] = useState('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setInnings(targetInnings);
    setOver(defaultOver);
  }, [scoreboard?.matchCycle, targetInnings, defaultOver]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!user || !token) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      await api.submitPrediction(matchId, { innings: Number(innings), over: Number(over), bucket }, token);
      onToast?.(`Prediction locked in: Inn ${innings}, Over ${over} → ${bucket}`, 'success');
      onRefreshPredictions?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'settled') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#A3E635]/15 px-2 py-0.5 text-[10px] font-semibold text-[#A3E635]">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Settled
        </span>
      );
    }
    if (status === 'locked') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
          <Lock className="h-3 w-3" aria-hidden="true" />
          Locked
        </span>
      );
    }
    if (status === 'void') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-700/70 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Void
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
        <Clock className="h-3 w-3" aria-hidden="true" />
        Pending
      </span>
    );
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-[#0E1627] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-white">
          <Target className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
          Next-Over Prediction
        </h2>
        <span className="text-[11px] text-slate-400">Exact 10 • Adj 3 pts</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`${id}-innings`} className="mb-1 block text-[11px] text-slate-400">
              Innings
            </label>
            <select
              id={`${id}-innings`}
              value={innings}
              onChange={(e) => setInnings(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-slate-700 bg-[#0A111F] px-2.5 text-xs text-white"
            >
              <option value={1}>Innings 1</option>
              <option value={2}>Innings 2</option>
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-over`} className="mb-1 block text-[11px] text-slate-400">
              Over (1-indexed)
            </label>
            <select
              id={`${id}-over`}
              value={over}
              onChange={(e) => setOver(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-slate-700 bg-[#0A111F] px-2.5 text-xs text-white"
            >
              {Array.from({ length: maxOvers }, (_, idx) => idx + 1).map((ov) => (
                <option key={ov} value={ov}>
                  Over {ov}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Runs bucket">
          {BUCKETS.map((b) => {
            const active = bucket === b.id;
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setBucket(b.id)}
                className={`rounded-xl border px-2 py-2.5 text-center transition ${
                  active
                    ? 'border-[#A3E635] bg-[#A3E635]/15 text-[#A3E635]'
                    : 'border-slate-700/80 bg-[#0A111F] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold tabular-nums">{b.id}</div>
                <div className="mt-0.5 text-[10px] opacity-80">{b.hint}</div>
              </button>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="h-10 w-full rounded-xl bg-[#A3E635] text-xs font-bold text-[#070D17] transition hover:bg-[#BEF264] disabled:opacity-50"
        >
          {user
            ? submitting
              ? 'Submitting...'
              : `Predict ${bucket} runs (Inn ${innings}, Over ${over})`
            : 'Sign in to predict'}
        </button>
      </form>

      {/* User's predictions list */}
      <div className="mt-4 border-t border-slate-800/80 pt-3">
        <div className="mb-2 text-[11px] font-medium text-slate-400">Your Predictions</div>
        {!user ? (
          <p className="text-xs text-slate-500">Sign in to track pending, locked, and settled predictions.</p>
        ) : !predictions || predictions.length === 0 ? (
          <p className="text-xs text-slate-500">No predictions yet. Pick a bucket before the next over begins!</p>
        ) : (
          <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {predictions.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0A111F] px-2.5 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-200 tabular-nums">
                    C{p.matchCycle} • Inn {p.innings} Ov {p.over}{' '}
                    <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-[#A3E635]">
                      {p.bucket}
                    </span>
                  </div>
                  {p.status === 'settled' && (
                    <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                      Actual: {p.actualRuns} ({p.actualBucket}) • +{p.points} pts
                    </div>
                  )}
                </div>
                {statusBadge(p.status)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
