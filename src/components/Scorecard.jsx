import React, { useState, useEffect } from 'react';
import { Sparkles, FileText } from 'lucide-react';

export function Scorecard({ scoreboard, summaries }) {
  const [selectedInnings, setSelectedInnings] = useState(scoreboard?.currentInnings || 1);

  useEffect(() => {
    if (scoreboard?.currentInnings) {
      setSelectedInnings(scoreboard.currentInnings);
    }
  }, [scoreboard?.matchCycle, scoreboard?.currentInnings]);

  if (!scoreboard) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        Scorecard will appear once match data loads.
      </div>
    );
  }

  const inn = selectedInnings === 2 ? scoreboard.innings2 : scoreboard.innings1;
  const innSummary = (summaries || []).find(
    (s) => s.innings === selectedInnings && s.matchCycle === scoreboard.matchCycle
  );

  return (
    <div className="space-y-5 p-4">
      {/* Innings Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-800 bg-[#0A111F] p-1">
          {[1, 2].map((num) => {
            const targetInn = num === 1 ? scoreboard.innings1 : scoreboard.innings2;
            const active = selectedInnings === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => setSelectedInnings(num)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#A3E635] text-[#070D17]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {targetInn?.battingTeamShort || `Inn ${num}`} ({targetInn?.runs ?? 0}/{targetInn?.wickets ?? 0})
              </button>
            );
          })}
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          Extras: <strong className="text-slate-200">{inn?.extras?.total ?? 0}</strong>{' '}
          (wd {inn?.extras?.wides ?? 0}, nb {inn?.extras?.noBalls ?? 0})
        </span>
      </div>

      {/* G2 Innings Summary Card */}
      {innSummary && (
        <div className="rounded-xl border border-[#A3E635]/25 bg-[#A3E635]/5 p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
              {innSummary.source === 'ai' ? (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Innings {innSummary.innings} Summary — {innSummary.battingTeam}
            </div>
            <span className="rounded bg-slate-900/70 px-2 py-0.5 text-[10px] text-slate-400">
              {innSummary.source === 'ai' ? 'AI Highlights' : 'Verified Summary'}
            </span>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-200">
            {(innSummary.highlights || []).map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A3E635]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Batting Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full min-w-[440px] text-left text-xs">
          <thead className="bg-[#0A111F] text-slate-400">
            <tr>
              <th className="px-3 py-2.5 font-medium">Batter</th>
              <th className="px-2 py-2.5 text-right font-medium">R</th>
              <th className="px-2 py-2.5 text-right font-medium">B</th>
              <th className="px-2 py-2.5 text-right font-medium">4s</th>
              <th className="px-2 py-2.5 text-right font-medium">6s</th>
              <th className="px-3 py-2.5 text-right font-medium">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {(!inn?.battingCard || inn.battingCard.length === 0) ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                  No batting entries yet for Innings {selectedInnings}.
                </td>
              </tr>
            ) : (
              inn.battingCard.map((b) => {
                const isOnStrike =
                  selectedInnings === scoreboard.currentInnings &&
                  scoreboard.striker?.name === b.name &&
                  !b.isOut;
                return (
                  <tr key={b.name} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-white">
                        {b.name} {isOnStrike && <span className="text-[#A3E635]">*</span>}
                      </div>
                      <div className="text-[11px] text-slate-500">{b.dismissal}</div>
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold text-white tabular-nums">{b.runs}</td>
                    <td className="px-2 py-2.5 text-right text-slate-300 tabular-nums">{b.balls}</td>
                    <td className="px-2 py-2.5 text-right text-slate-300 tabular-nums">{b.fours}</td>
                    <td className="px-2 py-2.5 text-right text-slate-300 tabular-nums">{b.sixes}</td>
                    <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">{b.strikeRate}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Bowling Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full min-w-[440px] text-left text-xs">
          <thead className="bg-[#0A111F] text-slate-400">
            <tr>
              <th className="px-3 py-2.5 font-medium">Bowler</th>
              <th className="px-2 py-2.5 text-right font-medium">O</th>
              <th className="px-2 py-2.5 text-right font-medium">R</th>
              <th className="px-2 py-2.5 text-right font-medium">W</th>
              <th className="px-2 py-2.5 text-right font-medium">WD</th>
              <th className="px-2 py-2.5 text-right font-medium">NB</th>
              <th className="px-3 py-2.5 text-right font-medium">Econ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {(!inn?.bowlingCard || inn.bowlingCard.length === 0) ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                  No bowling entries yet for Innings {selectedInnings}.
                </td>
              </tr>
            ) : (
              inn.bowlingCard.map((bw) => (
                <tr key={bw.name} className="hover:bg-slate-800/30">
                  <td className="px-3 py-2.5 font-medium text-white">{bw.name}</td>
                  <td className="px-2 py-2.5 text-right text-slate-300 tabular-nums">{bw.oversDisplay}</td>
                  <td className="px-2 py-2.5 text-right text-slate-300 tabular-nums">{bw.runsConceded}</td>
                  <td className="px-2 py-2.5 text-right font-semibold text-[#A3E635] tabular-nums">{bw.wickets}</td>
                  <td className="px-2 py-2.5 text-right text-slate-400 tabular-nums">{bw.wides}</td>
                  <td className="px-2 py-2.5 text-right text-slate-400 tabular-nums">{bw.noBalls}</td>
                  <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">{bw.economy}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
