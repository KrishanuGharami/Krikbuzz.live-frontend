import React, { useState, useEffect, useCallback } from 'react';
import {
  Radio,
  ClipboardList,
  Target,
  MessageSquare,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import {
  api,
  getStoredAuth,
  setStoredAuth,
  clearStoredAuth,
  saveOfflineScorecard,
  loadOfflineScorecard,
} from './api.js';
import { useMatchSocket } from './hooks/useMatchSocket.js';
import { Header } from './components/Header.jsx';
import { Scoreboard } from './components/Scoreboard.jsx';
import { BallFeed } from './components/BallFeed.jsx';
import { Scorecard } from './components/Scorecard.jsx';
import { Predictions } from './components/Predictions.jsx';
import { Leaderboard } from './components/Leaderboard.jsx';
import { FanChat } from './components/FanChat.jsx';
import { AskMatch } from './components/AskMatch.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { ToastContainer } from './components/Toast.jsx';

const MATCH_ID = 'demo';

const DESKTOP_TABS = [
  { id: 'commentary', label: 'Commentary', Icon: Radio },
  { id: 'scorecard', label: 'Scorecard', Icon: ClipboardList },
  { id: 'ask', label: 'Ask the Match', Icon: Sparkles },
];

const MOBILE_TABS = [
  { id: 'commentary', label: 'Live', Icon: Radio },
  { id: 'scorecard', label: 'Card', Icon: ClipboardList },
  { id: 'predictions', label: 'Predict', Icon: Target },
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
  { id: 'ask', label: 'AI', Icon: Sparkles },
];

export default function App() {
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [matchMeta, setMatchMeta] = useState(null);
  const [scoreboard, setScoreboard] = useState(null);
  const [balls, setBalls] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [offlineSavedAt, setOfflineSavedAt] = useState(null);

  const [desktopTab, setDesktopTab] = useState('commentary');
  const [mobileTab, setMobileTab] = useState('commentary');
  const [adminStepping, setAdminStepping] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshPredictions = useCallback(async () => {
    if (!auth.token) {
      setPredictions([]);
      return;
    }
    try {
      const res = await api.getMyPredictions(MATCH_ID, auth.token);
      setPredictions(res.predictions || []);
    } catch (err) {
      if (err.status === 401) {
        clearStoredAuth();
        setAuth({ token: null, user: null });
      }
    }
  }, [auth.token]);

  const handleBall = useCallback(
    (ball) => {
      setBalls((prev) => {
        if (prev.some((b) => b.seq === ball.seq)) return prev;
        return [ball, ...prev].slice(0, 120);
      });
      if (ball.scoreboard) {
        setScoreboard(ball.scoreboard);
        saveOfflineScorecard({
          scoreboard: ball.scoreboard,
          matchMeta,
          seq: ball.seq,
        });
      }
      if (ball.isWicket) {
        addToast(`WICKET! ${ball.bowler} dismisses ${ball.batter} (${ball.overDisplay})`, 'error');
      }
    },
    [addToast, matchMeta]
  );

  const handleCommentary = useCallback((update) => {
    setBalls((prev) =>
      prev.map((b) =>
        Number(b.seq) === Number(update.seq)
          ? {
              ...b,
              commentary: update.commentary,
              commentarySource: update.commentarySource,
              commentaryModel: update.commentaryModel,
            }
          : b
      )
    );
  }, []);

  const handleChat = useCallback((msg) => {
    setChatMessages((prev) => {
      if (prev.some((m) => Number(m.id) === Number(msg.id))) return prev;
      return [...prev, msg].slice(-100);
    });
  }, []);

  const handleLeaderboard = useCallback(
    (payload) => {
      if (Array.isArray(payload.leaderboard)) {
        setLeaderboard(payload.leaderboard);
      }
      refreshPredictions();
      if (payload.settledOver) {
        addToast(
          `Over ${payload.settledOver} settled — leaderboard updated!`,
          'success'
        );
      }
    },
    [refreshPredictions, addToast]
  );

  const handleInningsSummary = useCallback((summary) => {
    setSummaries((prev) => {
      const filtered = prev.filter(
        (s) => !(s.matchCycle === summary.matchCycle && s.innings === summary.innings)
      );
      return [...filtered, summary].sort((a, b) => a.innings - b.innings);
    });
  }, []);

  const handlePredictionLocked = useCallback(() => {
    refreshPredictions();
  }, [refreshPredictions]);

  const handleCycleChange = useCallback((evt) => {
    if (evt.scoreboard) setScoreboard(evt.scoreboard);
    setMatchMeta((prev) => (prev ? { ...prev, matchCycle: evt.matchCycle, status: 'live' } : prev));
    setSummaries([]);
    addToast(`New simulated match cycle #${evt.matchCycle} started!`, 'info');
  }, [addToast]);

  const handleMatchStatus = useCallback((evt) => {
    if (evt.scoreboard) setScoreboard(evt.scoreboard);
    if (evt.currentInnings === 2) {
      addToast('2nd innings chase has begun!', 'info');
    }
  }, [addToast]);

  const { connectionState, lastSeq, lastUpdatedAt, resetSeen } = useMatchSocket({
    matchId: MATCH_ID,
    onBall: handleBall,
    onCommentary: handleCommentary,
    onChat: handleChat,
    onLeaderboard: handleLeaderboard,
    onInningsSummary: handleInningsSummary,
    onPredictionLocked: handlePredictionLocked,
    onCycleChange: handleCycleChange,
    onMatchStatus: handleMatchStatus,
  });

  // Initial HTTP hydration (with offline cached scorecard fallback)
  useEffect(() => {
    let active = true;
    async function hydrate() {
      setIsLoading(true);
      setLoadError('');
      try {
        const [matchRes, lbRes, chatRes] = await Promise.all([
          api.getMatch(MATCH_ID),
          api.getLeaderboard(MATCH_ID),
          api.getChat(MATCH_ID),
        ]);
        if (!active) return;
        setMatchMeta(matchRes.match);
        setScoreboard(matchRes.match?.scoreboard || null);
        setSummaries(matchRes.summaries || []);
        setLeaderboard(lbRes.leaderboard || []);
        setChatMessages(chatRes.messages || []);
        saveOfflineScorecard({
          matchMeta: matchRes.match,
          scoreboard: matchRes.match?.scoreboard || null,
          seq: matchRes.match?.lastSeq || 0,
        });
      } catch (err) {
        if (!active) return;
        const cached = loadOfflineScorecard();
        if (cached?.scoreboard) {
          setScoreboard(cached.scoreboard);
          setMatchMeta(cached.matchMeta || null);
          setOfflineSavedAt(cached.savedAt);
          setLoadError('Showing last cached scorecard while offline.');
        } else {
          setLoadError(err.message || 'Unable to reach Krikbuzz Live server.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Verify persisted session token on mount
  useEffect(() => {
    if (!auth.token) return;
    api
      .me(auth.token)
      .then((res) => {
        if (res.user) {
          setStoredAuth(auth.token, res.user);
          setAuth((prev) => ({ ...prev, user: res.user }));
        }
      })
      .catch(() => {
        clearStoredAuth();
        setAuth({ token: null, user: null });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refreshPredictions();
  }, [refreshPredictions]);

  const handleAuthenticated = (token, user) => {
    setStoredAuth(token, user);
    setAuth({ token, user });
    addToast(`Welcome, ${user.name}!`, 'success');
  };

  const handleLogout = () => {
    clearStoredAuth();
    setAuth({ token: null, user: null });
    setPredictions([]);
    addToast('Signed out.', 'info');
  };

  const handleAdminStep = async () => {
    if (!auth.token || auth.user?.role !== 'admin') return;
    setAdminStepping(true);
    try {
      await api.simulateAction(MATCH_ID, { action: 'step' }, auth.token);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAdminStepping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070D17] text-slate-100">
      <Header
        connectionState={connectionState}
        user={auth.user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onAdminStep={handleAdminStep}
        adminStepping={adminStepping}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 pb-24 sm:px-6 lg:pb-10">
        {/* Offline / Error Banner */}
        {(loadError || connectionState === 'offline') && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {loadError || 'You are offline. Displaying the last known scorecard.'}
              {offlineSavedAt && ` (Saved ${new Date(offlineSavedAt).toLocaleTimeString()})`}
            </span>
          </div>
        )}

        {/* Hero Live Scoreboard */}
        <Scoreboard
          scoreboard={scoreboard}
          matchMeta={matchMeta}
          latestSeq={lastSeq}
          lastUpdatedAt={lastUpdatedAt || offlineSavedAt}
          connectionState={connectionState}
          isLoading={isLoading}
        />

        {/* DESKTOP LAYOUT (lg+) */}
        <div className="hidden gap-5 lg:grid lg:grid-cols-12">
          {/* Primary Left 8 columns: Commentary / Scorecard / Ask the Match */}
          <div className="space-y-5 lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1627]">
              <div
                className="flex items-center gap-1 border-b border-slate-800 bg-[#0A111F] p-2"
                role="tablist"
                aria-label="Match view"
              >
                {DESKTOP_TABS.map(({ id, label, Icon }) => {
                  const active = desktopTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDesktopTab(id)}
                      className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#A3E635] text-[#070D17]'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {desktopTab === 'commentary' && <BallFeed balls={balls} isLoading={isLoading} />}
              {desktopTab === 'scorecard' && (
                <Scorecard scoreboard={scoreboard} summaries={summaries} />
              )}
              {desktopTab === 'ask' && <AskMatch matchId={MATCH_ID} />}
            </div>

            {/* Always visible quick Ask the Match note or Leaderboard summary when viewing commentary */}
            {desktopTab !== 'ask' && (
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1627]">
                <AskMatch matchId={MATCH_ID} />
              </div>
            )}
          </div>

          {/* Right 4 columns: Predictions, Leaderboard, Live Chat */}
          <div className="space-y-5 lg:col-span-4">
            <Predictions
              matchId={MATCH_ID}
              scoreboard={scoreboard}
              user={auth.user}
              token={auth.token}
              predictions={predictions}
              onRefreshPredictions={refreshPredictions}
              onOpenAuth={() => setAuthModalOpen(true)}
              onToast={addToast}
            />
            <Leaderboard
              leaderboard={leaderboard}
              currentUserId={auth.user?.id}
              isLoading={isLoading}
            />
            <FanChat
              matchId={MATCH_ID}
              messages={chatMessages}
              user={auth.user}
              token={auth.token}
              onOpenAuth={() => setAuthModalOpen(true)}
              onToast={addToast}
            />
          </div>
        </div>

        {/* MOBILE / TABLET LAYOUT (< lg) */}
        <div className="space-y-4 lg:hidden">
          {mobileTab === 'commentary' && (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1627]">
              <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold text-white">
                Ball-by-Ball Commentary
              </div>
              <BallFeed balls={balls} isLoading={isLoading} />
            </div>
          )}

          {mobileTab === 'scorecard' && (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1627]">
              <Scorecard scoreboard={scoreboard} summaries={summaries} />
            </div>
          )}

          {mobileTab === 'predictions' && (
            <div className="space-y-4">
              <Predictions
                matchId={MATCH_ID}
                scoreboard={scoreboard}
                user={auth.user}
                token={auth.token}
                predictions={predictions}
                onRefreshPredictions={refreshPredictions}
                onOpenAuth={() => setAuthModalOpen(true)}
                onToast={addToast}
              />
              <Leaderboard
                leaderboard={leaderboard}
                currentUserId={auth.user?.id}
                isLoading={isLoading}
              />
            </div>
          )}

          {mobileTab === 'chat' && (
            <FanChat
              matchId={MATCH_ID}
              messages={chatMessages}
              user={auth.user}
              token={auth.token}
              onOpenAuth={() => setAuthModalOpen(true)}
              onToast={addToast}
            />
          )}

          {mobileTab === 'ask' && (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1627]">
              <AskMatch matchId={MATCH_ID} />
            </div>
          )}
        </div>

        {/* Clear Simulated Demo Footer */}
        <footer className="border-t border-slate-800/70 pt-5 text-center text-[11px] text-slate-500">
          Krikbuzz Live • Simulated T{scoreboard?.oversPerInnings || 5} demo match (not an actual live broadcast) • Over numbering is 1-indexed (Over 1 = legal balls 1–6)
        </footer>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile match navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-slate-800 bg-[#070D17]/95 px-2 py-2 backdrop-blur-md lg:hidden"
      >
        {MOBILE_TABS.map(({ id, label, Icon }) => {
          const active = mobileTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition ${
                active ? 'text-[#A3E635]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
