const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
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
  players: (status) => request(`/players${status ? `?status=${status}` : ''}`).then((r) => r.data),
  createPlayer: (body) => request('/players', { method: 'POST', body }).then((r) => r.data),
  teams: () => request('/teams').then((r) => r.data),
  createTeam: (body) => request('/teams', { method: 'POST', body }).then((r) => r.data),
  current: () => request('/auction/current').then((r) => r.data),
  start: (playerId) => request(`/auction/start/${playerId}`, { method: 'POST' }),
  bid: (teamId, amount) => request('/auction/bid', { method: 'POST', body: { teamId, amount } }),
  close: () => request('/auction/close', { method: 'POST' }),
};
