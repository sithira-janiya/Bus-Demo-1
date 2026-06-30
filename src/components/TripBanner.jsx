import { TRIP_STATUS_LABELS } from '../lib/format.js';

const STYLES = {
  scheduled: 'bg-slate-600',
  running: 'bg-green-600',
  delayed: 'bg-amber-500',
  completed: 'bg-blue-600',
  cancelled: 'bg-red-600',
};

const ICONS = {
  scheduled: '🕒',
  running: '🟢',
  delayed: '🟡',
  completed: '🏁',
  cancelled: '🔴',
};

export default function TripBanner({ status }) {
  return (
    <div className={`flex items-center gap-2 rounded-xl px-4 py-3 text-white ${STYLES[status] || 'bg-slate-600'}`}>
      <span className="text-lg">{ICONS[status] || '🚌'}</span>
      <span className="font-semibold">{TRIP_STATUS_LABELS[status] || status}</span>
    </div>
  );
}
