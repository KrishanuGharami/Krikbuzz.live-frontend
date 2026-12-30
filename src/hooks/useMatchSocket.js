import { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../api.js';

/**
 * Native WebSocket hook with:
 *  - Exact protocol selection (ws:// on http, wss:// on https)
 *  - Same-origin /ws?matchId=demo&since=LAST_SEQ
 *  - Exponential backoff reconnect (1s -> 2s -> 4s -> 8s -> max 15s)
 *  - Sequence gap detection & REST API recovery
 *  - Strict deduplication by sequence number
 *  - Connection status states: 'live' | 'reconnecting' | 'offline'
 */
export function useMatchSocket({
  matchId = 'demo',
  onBall,
  onCommentary,
  onChat,
  onLeaderboard,
  onInningsSummary,
  onPredictionLocked,
  onCycleChange,
  onMatchStatus,
}) {
  const [connectionState, setConnectionState] = useState('reconnecting');
  const [lastSeq, setLastSeq] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const lastSeqRef = useRef(0);
  const seenSeqsRef = useRef(new Set());
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const attemptRef = useRef(0);
  const isRecoveringGapRef = useRef(false);
  const unmountedRef = useRef(false);

  // Latest callbacks via refs so socket doesn't reconnect on re-renders
  const handlersRef = useRef({});
  handlersRef.current = {
    onBall,
    onCommentary,
    onChat,
    onLeaderboard,
    onInningsSummary,
    onPredictionLocked,
    onCycleChange,
    onMatchStatus,
  };

  const processBall = useCallback((ball) => {
    const seq = Number(ball?.seq);
    if (!Number.isFinite(seq) || seq <= 0) return false;
    if (seenSeqsRef.current.has(seq)) return false;

    seenSeqsRef.current.add(seq);
    if (seenSeqsRef.current.size > 512) {
      const oldestSeq = seenSeqsRef.current.values().next().value;
      seenSeqsRef.current.delete(oldestSeq);
    }
    if (seq > lastSeqRef.current) {
      lastSeqRef.current = seq;
      setLastSeq(seq);
    }
    setLastUpdatedAt(ball.timestamp || new Date().toISOString());
    handlersRef.current.onBall?.(ball);
    return true;
  }, []);

  const recoverGap = useCallback(
    async (fromSeq) => {
      if (isRecoveringGapRef.current) return;
      isRecoveringGapRef.current = true;
      try {
        const res = await api.getBallsSince(matchId, fromSeq);
        const balls = Array.isArray(res?.balls) ? res.balls : [];
        for (const b of balls) {
          processBall(b);
        }
      } catch {
        // Next reconnect will replay missed balls
      } finally {
        isRecoveringGapRef.current = false;
      }
    },
    [matchId, processBall]
  );

  const resetSeen = useCallback((seedSeq = 0) => {
    seenSeqsRef.current = new Set();
    lastSeqRef.current = seedSeq;
    setLastSeq(seedSeq);
  }, []);

  useEffect(() => {
    unmountedRef.current = false;

    const connect = () => {
      if (unmountedRef.current) return;

      if (!navigator.onLine) {
        setConnectionState('offline');
        scheduleReconnect();
        return;
      }

      const since = lastSeqRef.current;
      const wsUrl = new URL('/ws', import.meta.env.VITE_PUBLIC_API_URL || window.location.origin);
      wsUrl.protocol = wsUrl.protocol === 'https:' ? 'wss:' : 'ws:';
      wsUrl.searchParams.set('matchId', matchId);
      wsUrl.searchParams.set('since', String(since));

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (unmountedRef.current) {
            ws.close();
            return;
          }
          attemptRef.current = 0;
          setConnectionState('live');
        };

        ws.onmessage = (event) => {
          if (unmountedRef.current) return;
          let msg;
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          if (msg.type === 'ball') {
            const incomingSeq = Number(msg.seq);
            const expectedNext = lastSeqRef.current + 1;
            // Detect unexpected sequence gap and trigger REST catch-up
            if (lastSeqRef.current > 0 && incomingSeq > expectedNext && !seenSeqsRef.current.has(expectedNext)) {
              recoverGap(lastSeqRef.current);
            }
            processBall(msg);
          } else if (msg.type === 'commentary') {
            handlersRef.current.onCommentary?.(msg);
          } else if (msg.type === 'chat') {
            handlersRef.current.onChat?.(msg);
          } else if (msg.type === 'leaderboard') {
            handlersRef.current.onLeaderboard?.(msg);
          } else if (msg.type === 'innings_summary') {
            handlersRef.current.onInningsSummary?.(msg);
          } else if (msg.type === 'prediction_locked') {
            handlersRef.current.onPredictionLocked?.(msg);
          } else if (msg.type === 'match_cycle') {
            handlersRef.current.onCycleChange?.(msg);
          } else if (msg.type === 'match_status') {
            handlersRef.current.onMatchStatus?.(msg);
          } else if (msg.type === 'sync') {
            setConnectionState('live');
            if (Number(msg.lastSeq) > lastSeqRef.current) {
              recoverGap(lastSeqRef.current);
            }
          }
        };

        ws.onclose = () => {
          if (unmountedRef.current) return;
          setConnectionState(navigator.onLine ? 'reconnecting' : 'offline');
          scheduleReconnect();
        };

        ws.onerror = () => {
          // onclose handles backoff reconnect
        };
      } catch {
        setConnectionState(navigator.onLine ? 'reconnecting' : 'offline');
        scheduleReconnect();
      }
    };

    const scheduleReconnect = () => {
      if (unmountedRef.current) return;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      attemptRef.current += 1;
      const delay = Math.min(15000, 1000 * 2 ** Math.min(attemptRef.current - 1, 4));
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    const handleOnline = () => {
      attemptRef.current = 0;
      setConnectionState('reconnecting');
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        setConnectionState('live');
      } else {
        connect();
      }
    };

    const handleOffline = () => {
      setConnectionState('offline');
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    connect();

    return () => {
      unmountedRef.current = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, [matchId, processBall, recoverGap]);

  return { connectionState, lastSeq, lastUpdatedAt, resetSeen };
}
