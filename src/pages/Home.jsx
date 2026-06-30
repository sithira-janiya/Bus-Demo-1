import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchRoutes } from '../store/routesSlice.js';
import { createTrip } from '../store/tripSlice.js';
import { pb } from '../lib/pocketbase.js';
import { TRIP_STATUS_LABELS } from '../lib/format.js';

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const routes = useSelector((s) => s.routes.items);
  const status = useSelector((s) => s.routes.status);

  const [routeId, setRouteId] = useState('');
  const [trips, setTrips] = useState([]);
  const [busNumber, setBusNumber] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    dispatch(fetchRoutes());
  }, [dispatch]);

  // Load active trips whenever the chosen route changes.
  useEffect(() => {
    if (!routeId) {
      setTrips([]);
      return;
    }
    pb.collection('trips')
      .getFullList({
        filter: `route = "${routeId}" && (status = "running" || status = "delayed" || status = "scheduled")`,
        sort: '-started_at',
      })
      .then(setTrips)
      .catch(() => setTrips([]));
  }, [routeId]);

  async function handleStart() {
    if (!routeId) return;
    setStarting(true);
    try {
      const trip = await dispatch(createTrip({ routeId, busNumber })).unwrap();
      navigate(`/drive/${trip.id}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-lg font-bold">Find your bus</h1>
        <p className="text-sm text-slate-500">Pick a route to see live trips, or start one as a driver.</p>
      </section>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Route</span>
        <select
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          value={routeId}
          onChange={(e) => setRouteId(e.target.value)}
        >
          <option value="">{status === 'loading' ? 'Loading…' : 'Select a route'}</option>
          {routes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.number ? `${r.number} · ` : ''}
              {r.name}
            </option>
          ))}
        </select>
      </label>

      {routeId && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-700">Live trips</h2>
          {trips.length === 0 ? (
            <p className="rounded-lg bg-white p-3 text-sm text-slate-500">No active trips right now.</p>
          ) : (
            trips.map((t) => (
              <button
                key={t.id}
                onClick={() => navigate(`/trip/${t.id}`)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-3 text-left"
              >
                <span className="font-medium">{t.bus_number || 'Bus'}</span>
                <span className="text-xs text-slate-500">{TRIP_STATUS_LABELS[t.status]}</span>
              </button>
            ))
          )}
        </section>
      )}

      {routeId && (
        <section className="space-y-2 rounded-xl border border-dashed border-slate-300 p-3">
          <h2 className="text-sm font-semibold text-slate-700">I'm the driver</h2>
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Bus number (optional)"
            value={busNumber}
            onChange={(e) => setBusNumber(e.target.value)}
          />
          <button
            onClick={handleStart}
            disabled={starting}
            className="w-full rounded-lg bg-brand px-3 py-2.5 font-semibold text-white disabled:opacity-50"
          >
            {starting ? 'Starting…' : 'Start trip'}
          </button>
        </section>
      )}
    </div>
  );
}
