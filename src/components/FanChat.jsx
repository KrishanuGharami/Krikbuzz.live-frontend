import React, { useState, useRef, useEffect, useId } from 'react';
import { MessageSquare, Send, ShieldAlert } from 'lucide-react';
import { api } from '../api.js';

export function FanChat({ matchId, messages, user, token, onOpenAuth, onToast }) {
  const id = useId();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages?.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!user || !token) {
      onOpenAuth();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please enter a message.');
      return;
    }
    setSending(true);
    try {
      await api.sendChat(matchId, trimmed, token);
      setText('');
    } catch (err) {
      setError(err.message);
      if (err.status === 422 || err.status === 429) {
        onToast?.(err.message, 'error');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="flex h-[380px] flex-col rounded-2xl border border-slate-800 bg-[#0E1627] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-white">
          <MessageSquare className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
          Live Fan Chat
        </h2>
        <span className="text-[10px] text-slate-400">Moderated • 5 / 10s</span>
      </div>

      {/* Messages */}
      <div
        className="flex-1 space-y-2 overflow-y-auto rounded-xl border border-slate-800/80 bg-[#0A111F] p-3"
        aria-live="polite"
      >
        {(!messages || messages.length === 0) ? (
          <p className="py-10 text-center text-xs text-slate-500">
            No messages yet. Say hello to fellow fans!
          </p>
        ) : (
          messages.map((m) => {
            const isMine = user && Number(m.userId) === Number(user.id);
            return (
              <div
                key={m.id}
                className={`rounded-lg px-2.5 py-2 text-xs ${
                  isMine ? 'bg-[#A3E635]/10 border border-[#A3E635]/20' : 'bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold ${isMine ? 'text-[#A3E635]' : 'text-sky-300'}`}>
                    {m.userName}
                  </span>
                  <span className="tabular-nums text-[10px] text-slate-500">
                    {m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
                {/* Plain text rendering prevents XSS */}
                <p className="mt-1 break-words text-slate-200">{m.text}</p>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-2.5 flex items-center gap-2">
        <label htmlFor={`${id}-chat-input`} className="sr-only">
          Send a chat message
        </label>
        <input
          id={`${id}-chat-input`}
          type="text"
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? 'React to the match...' : 'Sign in to join fan chat...'}
          className="h-10 min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0A111F] px-3 text-xs text-white placeholder-slate-500 focus:border-[#A3E635] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send chat message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A3E635] text-[#070D17] transition hover:bg-[#BEF264] disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
