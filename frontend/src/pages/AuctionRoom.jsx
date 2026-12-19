import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { usePolling } from '../hooks.js';
import { Link } from 'react-router-dom';

export default function AuctionRoom() {
  const [current, setCurrent] = useState(null);
  const [teams, setTeams] = useState([]);
  const [available, setAvailable] = useState([]);
  const [teamSession, setTeamSession] = useState(api.teamSession());
  const [teamName, setTeamName] = useState('');
  const [teamPassword, setTeamPassword] = useState('');
  const [startId, setStartId] = useState('');
  const [customBid, setCustomBid] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'error' | 'success', text }
  const [busy, setBusy] = useState(false);
  const [isAdmin, setIsAdmin] = useState(api.isAdmin());

  useEffect(() => {
    const updateAdminState = () => setIsAdmin(api.isAdmin());
    window.addEventListener('admin-session-change', updateAdminState);
    return () => window.removeEventListener('admin-session-change', updateAdminState);
  }, []);

  useEffect(() => {
    const updateTeamSession = () => setTeamSession(api.teamSession());
    window.addEventListener('team-session-change', updateTeamSession);
    return () => window.removeEventListener('team-session-change', updateTeamSession);
  }, []);

  usePolling(async () => {
    try {
      const [c, t, a] = await Promise.all([api.current(), api.teams(), api.players('available')]);
      setCurrent(c);
      setTeams(t);
      setAvailable(a);
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    }
  }, 2000);

  const run = async (fn, successText) => {
    setBusy(true);
    try {
      const res = await fn();
      setNotice({ type: 'success', text: res?.message || successText });
      setCurrent(await api.current());
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const login = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.loginTeam(teamName, teamPassword);
      setTeamPassword('');
      setNotice({ type: 'success', text: `Signed in as ${teamName}` });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    api.setTeamSession(null);
    setNotice({ type: 'success', text: 'Team signed out' });
  };

  const bid = (amount) => {
    if (!teamSession) return setNotice({ type: 'error', text: 'Sign in with your team credentials to bid' });
    return run(() => api.bid(amount), `Bid of ${amount} Cr placed`);
  };

  const team = teamSession && teams.find((t) => t._id === teamSession.team.id);

  return (
    <div>
      <header className="page-heading">
        <span className="eyebrow">Match day · live room</span>
        <h1>The auction floor</h1>
        <p>Follow every bid as it happens. Team representatives can sign in to join the action.</p>
      </header>

      {notice && (
        <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          {notice.text}
          <button className="notice-dismiss" type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}>×</button>
        </div>
      )}

      <section className={`card ${teamSession ? 'session-card' : 'signin-form'}`}>
        {teamSession ? (
          <>
            <div>
              <span className="eyebrow">Team representative</span>
              <div><strong>Signed in as {teamSession.team.name}</strong></div>
              {team && (
                <div className="row">
                  <span className="pill">Purse · {team.purse} Cr</span>
                  <span className="pill">Squad · {team.players.length}</span>
                </div>
              )}
            </div>
            <button className="secondary" onClick={logout}>Sign out</button>
          </>
        ) : (
          <form onSubmit={login}>
            <span className="eyebrow">Represent your franchise</span>
            <h2>Sign in to bid</h2>
            <p className="muted">Live bidding is public. Sign in as your franchise to place bids.</p>
            <div className="row">
              <label className="form-label">
                Franchise
                <select value={teamName} onChange={(event) => setTeamName(event.target.value)} required>
                  <option value="">Choose your team</option>
                  {teams.map((t) => (
                    <option key={t._id} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </label>
              <label className="form-label">
                Team password
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={teamPassword}
                  onChange={(event) => setTeamPassword(event.target.value)}
                  required
                />
              </label>
              <button type="submit" disabled={busy || !teamName || !teamPassword}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </div>
          </form>
        )}
      </section>

      {current ? (
        <section className="card live">
          <div className="auction-live-heading">
            <div>
              <span className="eyebrow">Now on the block</span>
              <h2>{current.name}</h2>
              <p className="player-meta">{current.role} · {current.country} · Base price {current.basePrice} Cr</p>
            </div>
            <span className="badge">Live bidding</span>
          </div>
          <div className="price">{current.currentBid ? `${current.currentBid} Cr` : 'No bids yet'}</div>
          <p className="highest-bidder">{current.highestBidder ? `Highest bidder · ${current.highestBidder.name}` : 'Waiting for the opening bid'}</p>

          {teamSession ? (
            <div className="row bid-actions">
              <button disabled={busy} onClick={() => bid(current.minimumNextBid)}>
                Bid {current.minimumNextBid} Cr
              </button>
              <input
                type="number"
                step="0.25"
                min={current.minimumNextBid}
                placeholder="Custom amount"
                aria-label="Custom bid amount in crore"
                value={customBid}
                onChange={(e) => setCustomBid(e.target.value)}
              />
              <button
                className="secondary"
                disabled={busy || !customBid}
                onClick={() => bid(Number(customBid))}
              >
                Bid custom
              </button>
            </div>
          ) : <p className="muted">Sign in with your team credentials above to place a bid.</p>}

          <h3>Recent bids</h3>
          {current.bids.length === 0 ? (
            <p className="muted">No bids yet.</p>
          ) : (
            <ul className="history">
              {[...current.bids].reverse().map((b, i) => (
                <li key={i}><span>{b.team?.name}</span><span>{b.amount} Cr</span></li>
              ))}
            </ul>
          )}

          {isAdmin ? (
            <button className="danger" disabled={busy} onClick={() => run(api.close, 'Bidding closed')}>
              {current.highestBidder ? 'Sold! Close bidding' : 'Close as unsold'}
            </button>
          ) : <p className="muted">Only the auctioneer can close bidding. <Link to="/admin">Admin sign in</Link></p>}
        </section>
      ) : (
        <section className="card">
          <span className="eyebrow">Up next</span>
          <h2>No player on the block</h2>
          {available.length === 0 ? (
            <p className="empty-state">All players have been auctioned. Add more on the Players page to keep the auction moving.</p>
          ) : (
            <p className="muted">All players have been auctioned. Add more on the Players page.</p>
          ) : isAdmin ? (
            <div className="row">
              <select aria-label="Choose the next player" value={startId} onChange={(e) => setStartId(e.target.value)}>
                <option value="">— choose next player —</option>
                {available.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} ({p.role}, {p.basePrice} Cr)</option>
                ))}
              </select>
              <button
                disabled={busy || !startId}
                onClick={() => run(() => api.start(startId), 'Auction started')}
              >
                Start bidding
              </button>
            </div>
          ) : <p className="muted">Only the auctioneer can start bidding. <Link to="/admin">Admin sign in</Link></p>}
        </section>
      )}
    </div>
  );
}
