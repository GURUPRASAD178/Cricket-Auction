import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { usePolling } from '../hooks.js';
import { Link } from 'react-router-dom';

export default function AuctionRoom() {
  const [current, setCurrent] = useState(null);
  const [teams, setTeams] = useState([]);
  const [available, setAvailable] = useState([]);
  const [teamId, setTeamId] = useState('');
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

  const bid = (amount) => {
    if (!teamId) return setNotice({ type: 'error', text: 'Select your team first' });
    return run(() => api.bid(teamId, amount), `Bid of ${amount} Cr placed`);
  };

  const team = teams.find((t) => t._id === teamId);

  return (
    <div>
      {notice && (
        <div className={`notice ${notice.type}`} onClick={() => setNotice(null)}>
          {notice.text}
        </div>
      )}

      <section className="card">
        <label>
          Bidding as{' '}
          <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">— select team —</option>
            {teams.map((t) => (
              <option key={t._id} value={t._id}>{t.name}</option>
            ))}
          </select>
        </label>
        {team && <span className="pill">Purse: {team.purse} Cr · Squad: {team.players.length}</span>}
      </section>

      {current ? (
        <section className="card live">
          <span className="badge">LIVE</span>
          <h2>{current.name}</h2>
          <p>{current.role} · {current.country} · Base {current.basePrice} Cr</p>
          <div className="price">{current.currentBid ? `${current.currentBid} Cr` : 'No bids yet'}</div>
          <p>{current.highestBidder ? `Highest bidder: ${current.highestBidder.name}` : 'Waiting for the opening bid'}</p>

          <div className="row">
            <button disabled={busy} onClick={() => bid(current.minimumNextBid)}>
              Bid {current.minimumNextBid} Cr
            </button>
            <input
              type="number"
              step="0.25"
              min={current.minimumNextBid}
              placeholder="Custom amount"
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

          <h3>Bid history</h3>
          {current.bids.length === 0 ? (
            <p className="muted">No bids yet.</p>
          ) : (
            <ul className="history">
              {[...current.bids].reverse().map((b, i) => (
                <li key={i}>{b.team?.name} — {b.amount} Cr</li>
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
          <h2>No player on the block</h2>
          {available.length === 0 ? (
            <p className="muted">All players have been auctioned. Add more on the Players page.</p>
          ) : isAdmin ? (
            <div className="row">
              <select value={startId} onChange={(e) => setStartId(e.target.value)}>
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
