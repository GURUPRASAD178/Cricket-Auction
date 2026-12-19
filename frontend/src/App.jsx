import { NavLink, Route, Routes } from 'react-router-dom';
import Admin from './pages/Admin.jsx';
import AuctionRoom from './pages/AuctionRoom.jsx';
import Players from './pages/Players.jsx';
import Teams from './pages/Teams.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/" aria-label="Cricket Auction home">
          <span className="brand-mark" aria-hidden="true">CA</span>
          <span className="brand-copy">
            <strong>Cricket Auction</strong>
            <span>Franchise bidding room</span>
          </span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Auction Room</NavLink>
          <NavLink to="/players">Players</NavLink>
          <NavLink to="/teams">Teams</NavLink>
          <NavLink to="/admin">Admin</NavLink>
        </nav>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<AuctionRoom />} />
          <Route path="/players" element={<Players />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </div>
  );
}
