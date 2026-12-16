import { useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';

export default function Teams() {
  const { data: teams, error, loading, reload } = useAsync(() => api.teams());
  const [name, setName] = useState('');
  const [formError, setFormError] = useState('');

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

  return (
    <div>
      <form className="card" onSubmit={submit}>
        <h2>Register team</h2>
        {formError && <div className="notice error">{formError}</div>}
        <div className="row">
          <input placeholder="Team name" value={name} onChange={(e) => setName(e.target.value)} required />
          <button type="submit">Create (100 Cr purse)</button>
        </div>
      </form>

      {loading && <p>Loading…</p>}
      {error && <div className="notice error">{error}</div>}
      <div className="grid">
        {(teams || []).map((t) => (
          <section className="card" key={t._id}>
            <h2>{t.name}</h2>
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
