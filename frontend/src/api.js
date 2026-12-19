const BASE = import.meta.env.VITE_API_URL || '/api';
const TEAM_SESSION_KEY = 'cricket-auction-team-session';

function setTeamSession(session) {
  if (session) localStorage.setItem(TEAM_SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(TEAM_SESSION_KEY);
  window.dispatchEvent(new Event('team-session-change'));
}

function getTeamSession() {
  try {
    const session = JSON.parse(localStorage.getItem(TEAM_SESSION_KEY) || 'null');
    if (session && (typeof session.token !== 'string' || typeof session.team?.id !== 'string' || typeof session.team?.name !== 'string')) {
      setTeamSession(null);
      return null;
    }
    return session;
  } catch {
    setTeamSession(null);
    return null;
  }
const ADMIN_TOKEN_KEY = 'cricket-auction-admin-token';

function setAdminToken(token) {
  if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
  else localStorage.removeItem(ADMIN_TOKEN_KEY);
  window.dispatchEvent(new Event('admin-session-change'));
}

async function request(path, options = {}) {
  let res;
  try {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the API running?');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || `Request failed (${res.status})`);
  return json;
}

export const api = {
  teamSession: getTeamSession,
  setTeamSession,
  loginTeam: (teamName, password) => request('/team-auth/login', {
    method: 'POST',
    body: { teamName, password },
  }).then((response) => {
    setTeamSession(response.data);
    return response.data.team;
  }),
  isAdmin: () => Boolean(localStorage.getItem(ADMIN_TOKEN_KEY)),
  setAdminToken,
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }).then((r) => {
    setAdminToken(r.data.token);
    return r.data.admin;
  }),
  currentAdmin: () => request('/auth/me').then((r) => r.data),
  players: (status) => request(`/players${status ? `?status=${status}` : ''}`).then((r) => r.data),
  createPlayer: (body) => request('/players', { method: 'POST', body }).then((r) => r.data),
  updatePlayer: (id, body) => request(`/players/${id}`, { method: 'PATCH', body }).then((r) => r.data),
  deletePlayer: (id) => request(`/players/${id}`, { method: 'DELETE' }).then((r) => r.data),
  teams: () => request('/teams').then((r) => r.data),
  createTeam: (body) => request('/teams', { method: 'POST', body }).then((r) => r.data),
  updateTeam: (id, body) => request(`/teams/${id}`, { method: 'PATCH', body }).then((r) => r.data),
  deleteTeam: (id) => request(`/teams/${id}`, { method: 'DELETE' }).then((r) => r.data),
  current: () => request('/auction/current').then((r) => r.data),
  start: (playerId) => request(`/auction/start/${playerId}`, { method: 'POST' }),
  bid: (amount) => {
    const session = getTeamSession();
    return request('/auction/bid', {
      method: 'POST',
      headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
      body: { amount },
    });
  },
  close: () => request('/auction/close', { method: 'POST' }),
};
