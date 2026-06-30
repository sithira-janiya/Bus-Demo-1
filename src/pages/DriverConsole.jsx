import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useTripRealtime } from '../lib/useTripRealtime.js';
import {
  selectCurrentHaltOrder,
  confirmHalt,
  setTripStatus,
  undoLastEvent,
} from '../store/tripSlice.js';
import TripBanner from '../components/TripBanner.jsx';
import HaltTimeline from '../components/HaltTimeline.jsx';

const REPORT_STATUSES = [
  { value: 'picked_up', label: 'Picked up passengers' },
  { value: 'overloaded_skip', label: 'Full — skipped this halt' },
  { value: 'delayed', label: 'Delayed here' },
];

export default function DriverConsole() {
  const { tripId } = useParams();
  useTripRealtime(tripId);
  const dispatch = useDispatch();

  const { trip, halts, events, status } = useSelector((s) => s.trip);
  const currentOrder = useSelector(selectCurrentHaltOrder);

  const [haltId, setHaltId] = useState('');
  const [reportStatus, setReportStatus] = useState('picked_up');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'loading' && !trip) return <p className="text-slate-500">Loading…</p>;
  if (!trip) return <p className="text-red-600">Trip not found.</p>;

  // 🔑 Locked dropdown: only halts AHEAD of the current position are selectable.
  // Confirmed halts (order <= currentOrder) are locked out — no going backwards.
  const aheadHalts = halts.filter((h) => h.order > currentOrder);
  const isFinished = trip.status === 'completed' || trip.status === 'cancelled';

  async function handleConfirm() {
    if (!haltId) return;
    setBusy(true);
    try {
      await dispatch(confirmHalt({ tripId, haltId, status: reportStatus, note })).unwrap();
      setHaltId('');
      setNote('');
      setReportStatus('picked_up');
    } finally {
      setBusy(false);
    }
  }

  async function changeTrip(newStatus) {
    setBusy(true);
    try {
      await dispatch(setTripStatus({ tripId, status: newStatus })).unwrap();
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    setBusy(true);
    try {
      await dispatch(undoLastEvent()).unwrap();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">Driver · {trip.bus_number || 'Bus'}</h1>
        <Link to={`/trip/${tripId}`} className="text-xs text-brand underline">
          Passenger view
        </Link>
      </div>

      <TripBanner status={trip.status} />

      {!isFinished && (
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-700">Confirm next halt</h2>

          <label className="block">
            <span className="mb-1 block text-xs text-slate-500">Halt reached (only stops ahead)</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              value={haltId}
              onChange={(e) => setHaltId(e.target.value)}
            >
              <option value="">Select halt…</option>
              {aheadHalts.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.order}. {h.name}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 gap-2">
            {REPORT_STATUSES.map((s) => (
              <label
                key={s.value}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                  reportStatus === s.value ? 'border-brand bg-blue-50' : 'border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="reportStatus"
                  value={s.value}
                  checked={reportStatus === s.value}
                  onChange={(e) => setReportStatus(e.target.value)}
                />
                {s.label}
              </label>
            ))}
          </div>

          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <button
            onClick={handleConfirm}
            disabled={busy || !haltId}
            className="w-full rounded-lg bg-brand px-3 py-2.5 font-semibold text-white disabled:opacity-50"
          >
            Bus reached here
          </button>

          {aheadHalts.length === 0 && (
            <p className="text-center text-xs text-slate-500">All halts confirmed.</p>
          )}
        </section>
      )}

      <section className="flex flex-wrap gap-2">
        {trip.status !== 'delayed' && !isFinished && (
          <button
            onClick={() => changeTrip('delayed')}
            disabled={busy}
            className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Mark delayed
          </button>
        )}
        {!isFinished && (
          <button
            onClick={() => changeTrip('cancelled')}
            disabled={busy}
            className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Cancel trip
          </button>
        )}
        {events.length > 0 && (
          <button
            onClick={handleUndo}
            disabled={busy}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
          >
            Undo last
          </button>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Progress</h2>
        <HaltTimeline halts={halts} events={events} currentOrder={currentOrder} myHaltId="" />
      </section>
    </div>
  );
}
