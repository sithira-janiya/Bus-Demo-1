import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DriverConsole from './pages/DriverConsole.jsx';

export default function App() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <span>🚌</span> Bus-Eka
        </Link>
        <span className="text-xs text-slate-400">live halt tracker</span>
      </header>

      <main className="flex-1 px-4 py-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trip/:tripId" element={<Dashboard />} />
          <Route path="/drive/:tripId" element={<DriverConsole />} />
        </Routes>
      </main>

      <footer className="px-4 py-3 text-center text-xs text-slate-400">
        Bus-Eka · works on any phone browser
      </footer>
    </div>
  );
}
