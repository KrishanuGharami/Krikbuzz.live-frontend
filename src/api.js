const TOKEN_KEY = 'krikbuzz_token';
const USER_KEY = 'krikbuzz_user';
const OFFLINE_CACHE_KEY = 'krikbuzz_last_scorecard';
const API_BASE_URL = (import.meta.env.VITE_PUBLIC_API_URL || '').replace(/\/+$/, '');

export function getStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return { token: null, user: null };
    return { token, user: JSON.parse(rawUser) };
  } catch {
    return { token: null, user: null };
  }
}

export function setStoredAuth(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
}

export function saveOfflineScorecard(data) {
  try {
    localStorage.setItem(
      OFFLINE_CACHE_KEY,
      JSON.stringify({
        ...data,
        savedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore quota errors
  }
}

export function loadOfflineScorecard() {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getMeta: () => apiRequest('/api/meta'),
  getMatches: () => apiRequest('/api/matches'),
  getMatch: (matchId = 'demo') => apiRequest(`/api/matches/${encodeURIComponent(matchId)}`),
  getBallsSince: (matchId = 'demo', since = 0) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/balls?since=${encodeURIComponent(since)}`),
  signup: (payload) => apiRequest('/api/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  me: (token) => apiRequest('/api/auth/me', { token }),
  submitPrediction: (matchId, payload, token) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
      method: 'POST',
      body: payload,
      token,
    }),
  getMyPredictions: (matchId, token) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/predictions/me`, { token }),
  getLeaderboard: (matchId = 'demo') =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`),
  getChat: (matchId = 'demo') =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/chat`),
  sendChat: (matchId, text, token) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
      method: 'POST',
      body: { text },
      token,
    }),
  askMatch: (matchId, question) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
      method: 'POST',
      body: { question },
    }),
  simulateAction: (matchId, payload, token) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/simulate`, {
      method: 'POST',
      body: payload,
      token,
    }),
};
