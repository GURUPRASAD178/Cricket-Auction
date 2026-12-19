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

      {loading && <p>Loading…</p>}
      {error && <div className="notice error">{error}</div>}
      <div className="grid">
        {(teams || []).map((t) => (
          <section className="card" key={t._id}>
            <div className="row between">
              <h2>{t.name}</h2>
              {isAdmin && <span><button className="secondary" onClick={() => editTeam(t)}>Edit</button>{' '}<button className="danger" onClick={() => deleteTeam(t)}>Delete</button></span>}
            </div>
            <p className="pill">Purse left: {t.purse} Cr · {t.players.length} players</p>
            {t.players.length === 0 ? (
              <p className="muted">No players bought yet.</p>
            ) : (
              <ul>
                {t.players.map((p) => (
                  <li key={p._id}>{p.name} <span className="muted">({p.role})</span> — {p.soldPrice} Cr</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
