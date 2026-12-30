import React, { useState, useId } from 'react';
import { Sparkles, Send, Mic, MicOff, ShieldCheck } from 'lucide-react';
import { api } from '../api.js';

const SAMPLE_QUESTIONS = [
  'Who is the top scorer?',
  'What is the current score?',
  'What is the current run rate?',
  'Who hit the most sixes?',
  'What happened in the last over?',
  'Who is leading the predictions leaderboard?',
];

export function AskMatch({ matchId }) {
  const id = useId();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  const supportsSpeech =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const ask = async (rawQ) => {
    const q = String(rawQ || '').trim();
    if (!q) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.askMatch(matchId, q);
      setHistory((prev) => [
        {
          id: Date.now() + Math.random(),
          question: q,
          answer: res.answer,
          source: res.source || 'verified_data',
        },
        ...prev.slice(0, 9),
      ]);
      setQuestion('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    ask(question);
  };

  const startVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setQuestion(transcript);
          ask(transcript);
        }
      };
      recognition.onerror = () => setListening(false);
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
          <h3 className="font-display text-sm font-bold text-white">Ask the Match</h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#A3E635]/25 bg-[#A3E635]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#A3E635]">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Grounded in PostgreSQL facts
        </span>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => ask(q)}
            className="rounded-lg border border-slate-700/80 bg-[#0A111F] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-[#A3E635]/50 hover:text-[#A3E635] disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor={`${id}-ask-input`} className="sr-only">
          Ask a question about the match
        </label>
        <input
          id={`${id}-ask-input`}
          type="text"
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about scores, wickets, sixes, last over..."
          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0A111F] px-3.5 text-sm text-white placeholder-slate-500 focus:border-[#A3E635] focus:outline-none"
        />
        {supportsSpeech && (
          <button
            type="button"
            onClick={startVoiceInput}
            aria-label={listening ? 'Listening for voice input' : 'Ask with voice'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
              listening
                ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                : 'border-slate-700 bg-[#0A111F] text-slate-300 hover:border-[#A3E635] hover:text-[#A3E635]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        )}
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#A3E635] px-4 text-xs font-bold text-[#070D17] transition hover:bg-[#BEF264] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{loading ? '...' : 'Ask'}</span>
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {/* Answers */}
      <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
        {history.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 px-4 py-8 text-center text-xs text-slate-500">
            Ask any factual question about this simulated match. Answers are strictly grounded in stored ball-by-ball statistics.
          </p>
        ) : (
          history.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-800 bg-[#0A111F] p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-300">Q: {item.question}</span>
                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {item.source === 'ai_grounded'
                    ? 'AI Grounded'
                    : item.source === 'guardrail'
                      ? 'Guardrail'
                      : 'Verified Data'}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">{item.answer}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
