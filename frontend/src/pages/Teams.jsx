import { useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';

export default function Teams() {
  const { data: teams, error, loading, reload } = useAsync(() => api.teams());
  const [name, setName] = useState('');
  const [formError, setFormError] = useState('');
  const isAdmin = api.isAdmin();

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.createTeam({ name });
      setName('');
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const editTeam = async (team) => {
    const newName = window.prompt('Team name', team.name);
    if (!newName) return;
    const purseInput = window.prompt('Remaining purse (Cr)', String(team.purse));
    if (purseInput === null) return;
    const purse = Number(purseInput);
    try {
      await api.updateTeam(team._id, { name: newName, purse });
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const deleteTeam = async (team) => {
    if (!window.confirm(`Delete ${team.name}? Teams with squads or auction history cannot be deleted.`)) return;
    try {
      await api.deleteTeam(team._id);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <div>
      <header className="page-heading">
        <span className="eyebrow">Franchise standings</span>
        <h1>Teams &amp; squads</h1>
        <p>Keep an eye on every franchise purse and the players they have secured.</p>
      </header>

      <form className="card" onSubmit={submit}>
        <span className="eyebrow">Create a franchise</span>
        <h2>Register a team</h2>
        <p className="muted">Every team enters the auction with a 100 Cr purse.</p>
        {formError && <div className="notice error">{formError}</div>}
        <div className="row">
          <label className="form-label">
            Team name
            <input placeholder="Enter franchise name" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <button type="submit">Create team · 100 Cr</button>
        </div>
      </form>
      {formError && <div className="notice error">{formError}</div>}
      {isAdmin ? (
        <form className="card" onSubmit={submit}>
          <h2>Register team</h2>
          <div className="row">
            <input placeholder="Team name" value={name} onChange={(e) => setName(e.target.value)} required />
            <button type="submit">Create (100 Cr purse)</button>
          </div>
        </form>
      ) : <p className="muted">Sign in as admin to add, edit or delete teams.</p>}

      <div className="section-heading">
        <div>
          <span className="eyebrow">League table</span>
          <h2>Franchises <span className="muted">({(teams || []).length})</span></h2>
        </div>
      </div>
      {loading && <p className="empty-state">Loading franchises…</p>}
      {error && <div className="notice error">{error}</div>}
      {!loading && !error && (teams || []).length === 0 && (
        <section className="card empty-state">No franchises have joined the auction yet.</section>
      )}
      <div className="grid">
        {(teams || []).map((t) => (
          <section className="card team-card" key={t._id}>
            <span className="eyebrow">Franchise</span>
            <h2>{t.name}</h2>
            <div className="row">
              <span className="pill">Purse · {t.purse} Cr</span>
              <span className="pill">Squad · {t.players.length}</span>
            </div>
          <section className="card" key={t._id}>
            <div className="row between">
              <h2>{t.name}</h2>
              {isAdmin && <span><button className="secondary" onClick={() => editTeam(t)}>Edit</button>{' '}<button className="danger" onClick={() => deleteTeam(t)}>Delete</button></span>}
            </div>
            <p className="pill">Purse left: {t.purse} Cr · {t.players.length} players</p>
            {t.players.length === 0 ? (
              <p className="empty-state">No players acquired yet.</p>
            ) : (
              <ul aria-label={`${t.name} squad`}>
                {t.players.map((p) => (
                  <li key={p._id}>{p.name} <span className="muted">({p.role})</span><strong> · {p.soldPrice} Cr</strong></li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
