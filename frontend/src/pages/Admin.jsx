import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Admin() {
  const [admin, setAdmin] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (api.isAdmin()) {
      api.currentAdmin()
        .then((current) => { if (active) setAdmin(current); })
        .catch((err) => {
          api.setAdminToken(null);
          if (active) setError(err.message);
        });
    }
    return () => { active = false; };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      setAdmin(await api.login(email, password));
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    api.setAdminToken(null);
    setAdmin(null);
  };

  if (admin) {
    return (
      <section className="card">
        <h2>Admin session</h2>
        <p>Signed in as {admin.email}. You can manage players and teams and control the auction.</p>
        <button className="secondary" onClick={logout}>Sign out</button>
      </section>
    );
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Auctioneer / admin sign in</h2>
      <p className="muted">Use the credentials configured in the backend environment.</p>
      {error && <div className="notice error">{error}</div>}
      <div className="row">
        <input
          type="email"
          autoComplete="username"
          placeholder="Admin email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </div>
    </form>
  );
}
