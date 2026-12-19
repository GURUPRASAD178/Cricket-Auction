import { useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';

const ROLES = ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper'];
const empty = { name: '', role: 'Batter', country: '', isCapped: true };

const formatStats = (player) => {
  if (!player.stats) return '—';
  const entries = [
    ['M', player.stats.matches],
    ['Runs', player.stats.runs],
    ['W', player.stats.wickets],
    ['SR', player.stats.strikeRate],
    ['Econ', player.stats.economy],
    ['Best', player.stats.careerBest],
  ].filter(([, value]) => value !== undefined && value !== null && value !== '');
  if (entries.length === 0) return '—';
  const summary = entries.map(([label, value]) => `${label} ${value}`).join(' · ');
  return player.statsSeason ? `${player.statsSeason}: ${summary}` : summary;
};

export default function Players() {
  const { data: players, error, loading, reload } = useAsync(() => api.players());
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState('');
  const [filter, setFilter] = useState('all');
  const isAdmin = api.isAdmin();

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.createPlayer(form);
      setForm(empty);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const shown = (players || []).filter((p) => filter === 'all' || p.status === filter);

  const renamePlayer = async (player) => {
    const name = window.prompt('Player name', player.name);
    if (!name || name === player.name) return;
    try {
      await api.updatePlayer(player._id, { name });
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const deletePlayer = async (player) => {
    if (!window.confirm(`Delete ${player.name}? Players with auction history cannot be deleted.`)) return;
    try {
      await api.deletePlayer(player._id);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <div>
      <header className="page-heading">
        <span className="eyebrow">The player pool</span>
        <h1>Player register</h1>
        <p>Scout the available talent, track auction outcomes, and add players to the pool.</p>
      </header>

      <form className="card" onSubmit={submit}>
        <span className="eyebrow">Expand the pool</span>
        <h2>Add a player</h2>
        <p className="muted">Player type sets the starting price for the auction.</p>
        {formError && <div className="notice error">{formError}</div>}
        <div className="row">
          <label className="form-label">
            Player name
            <input placeholder="Enter player name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="form-label">
            Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="form-label">
            Country
            <input placeholder="e.g. India" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required />
          </label>
          <label className="base-price">
            <input
              type="checkbox"
              checked={form.isCapped}
              onChange={(e) => setForm({ ...form, isCapped: e.target.checked })}
            />
            {' '}Capped · {form.isCapped ? '2 Cr' : '0.3 Cr base'}
          </label>
          <button type="submit">Add</button>
        </div>
      </form>
      {formError && <div className="notice error">{formError}</div>}
      {isAdmin ? (
        <form className="card" onSubmit={submit}>
          <h2>Add player</h2>
          <div className="row">
            <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
            <input placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required />
            <label>
              <input
                type="checkbox"
                checked={form.isCapped}
                onChange={(e) => setForm({ ...form, isCapped: e.target.checked })}
              />
              Capped player
            </label>
            <span>Base price: {form.isCapped ? '2 Cr' : '0.3 Cr (30 lakh)'}</span>
            <button type="submit">Add</button>
          </div>
        </form>
      ) : <p className="muted">Sign in as admin to add, edit or delete players.</p>}

      <section className="card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Squad overview</span>
            <h2>All players <span className="muted">({shown.length})</span></h2>
          </div>
          <label className="form-label">
            Filter by status
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {['all', 'available', 'live', 'sold', 'unsold'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        {loading && <p className="empty-state">Loading player register…</p>}
        {error && <div className="notice error">{error}</div>}
        {!loading && !error && shown.length === 0 && <p className="empty-state">No players match this filter yet.</p>}
        {shown.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Role</th><th>Country</th><th>Capped</th><th>Base</th><th>IPL stats</th><th>Status</th><th>Sold to</th></tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p._id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.role}</td>
                    <td>{p.country}</td>
                    <td>{p.isCapped ? 'Yes' : 'No'}</td>
                    <td>{p.basePrice} Cr</td>
                    <td>{formatStats(p)}</td>
                    <td><span className={`status ${p.status}`}>{p.status}</span></td>
                    <td>{p.soldTo ? `${p.soldTo.name} (${p.soldPrice} Cr)` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <table>
            <thead>
              <tr><th>Name</th><th>Role</th><th>Country</th><th>Capped</th><th>Base</th><th>IPL stats</th><th>Status</th><th>Sold to</th>{isAdmin && <th>Admin</th>}</tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}</td>
                  <td>{p.role}</td>
                  <td>{p.country}</td>
                  <td>{p.isCapped ? 'Yes' : 'No'}</td>
                  <td>{p.basePrice} Cr</td>
                  <td>{formatStats(p)}</td>
                  <td><span className={`status ${p.status}`}>{p.status}</span></td>
                  <td>{p.soldTo ? `${p.soldTo.name} (${p.soldPrice} Cr)` : '—'}</td>
                  {isAdmin && <td><button className="secondary" onClick={() => renamePlayer(p)}>Edit</button>{' '}<button className="danger" onClick={() => deletePlayer(p)}>Delete</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
