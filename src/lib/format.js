// Time + ETA helpers.

export function formatTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Average minutes between consecutive confirmed halts on this trip so far.
// Returns null if we don't have at least two confirmations yet.
export function avgMinutesBetween(events) {
  const times = events
    .map((e) => new Date(e.arrived_at).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => a - b);
  if (times.length < 2) return null;
  let total = 0;
  for (let i = 1; i < times.length; i += 1) total += times[i] - times[i - 1];
  return total / (times.length - 1) / 60000;
}

// Rough ETA in minutes to a halt `stopsAhead` stops past the current position.
export function etaMinutes(events, stopsAhead) {
  const avg = avgMinutesBetween(events);
  if (avg == null || stopsAhead <= 0) return null;
  return Math.round(avg * stopsAhead);
}

export const STATUS_LABELS = {
  picked_up: 'Picked up',
  overloaded_skip: 'Full — skipped',
  delayed: 'Delayed',
};

export const TRIP_STATUS_LABELS = {
  scheduled: 'Scheduled',
  running: 'Running',
  delayed: 'Delayed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
