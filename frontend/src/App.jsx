import { NavLink, Route, Routes } from 'react-router-dom';
import Admin from './pages/Admin.jsx';
import AuctionRoom from './pages/AuctionRoom.jsx';
import Players from './pages/Players.jsx';
import Teams from './pages/Teams.jsx';

export default function App() {
  return (
    <>
      <header className="nav">
        <h1>🏏 Cricket Auction</h1>
        <nav>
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
    </>
  );
}
