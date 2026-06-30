import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTripRealtime } from '../lib/useTripRealtime.js';
import { selectCurrentHaltOrder } from '../store/tripSlice.js';
import TripBanner from '../components/TripBanner.jsx';
import HaltTimeline from '../components/HaltTimeline.jsx';
import { etaMinutes } from '../lib/format.js';

export default function Dashboard() {
  const { tripId } = useParams();
  useTripRealtime(tripId);

  const { trip, halts, events, status } = useSelector((s) => s.trip);
  const currentOrder = useSelector(selectCurrentHaltOrder);
  const [myHaltId, setMyHaltId] = useState('');

  if (status === 'loading' && !trip) return <p className="text-slate-500">Loading trip…</p>;
  if (status === 'failed' || !trip) return <p className="text-red-600">Trip not found.</p>;

  const myHalt = halts.find((h) => h.id === myHaltId);
  const stopsAway = myHalt ? myHalt.order - currentOrder : null;
  const myEta = stopsAway && stopsAway > 0 ? etaMinutes(events, stopsAway) : null;
  const myConfirmed = events.some((e) => e.halt === myHaltId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">{trip.bus_number || 'Bus'}</h1>
        <Link to={`/drive/${tripId}`} className="text-xs text-brand underline">
          Driver view
        </Link>
      </div>

      <TripBanner status={trip.status} />

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Your halt</span>
        <select
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          value={myHaltId}
          onChange={(e) => setMyHaltId(e.target.value)}
        >
          <option value="">Select your halt</option>
          {halts.map((h) => (
            <option key={h.id} value={h.id}>
              {h.order}. {h.name}
            </option>
          ))}
        </select>
      </label>

      {myHalt && trip.status !== 'cancelled' && (
        <div className="rounded-xl bg-brand px-4 py-3 text-white">
          {myConfirmed ? (
            <p className="font-semibold">The bus has already passed your halt.</p>
          ) : stopsAway > 0 ? (
            <p className="font-semibold">
              Bus is {stopsAway} stop{stopsAway > 1 ? 's' : ''} away
              {myEta != null ? ` · ≈ ${myEta} min` : ''}
            </p>
          ) : (
            <p className="font-semibold">The bus should be at your halt now.</p>
          )}
        </div>
      )}

      {trip.status === 'cancelled' && (
        <div className="rounded-xl bg-red-600 px-4 py-3 font-semibold text-white">
          This trip was cancelled. Please make other arrangements.
        </div>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Halts</h2>
        <HaltTimeline halts={halts} events={events} currentOrder={currentOrder} myHaltId={myHaltId} />
      </section>
    </div>
  );
}
