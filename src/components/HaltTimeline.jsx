import StatusBadge from './StatusBadge.jsx';
import { formatTime, etaMinutes } from '../lib/format.js';

export default function HaltTimeline({ halts, events, currentOrder, myHaltId }) {
  const eventByHalt = new Map(events.map((e) => [e.halt, e]));

  return (
    <ol className="relative space-y-1">
      {halts.map((halt) => {
        const event = eventByHalt.get(halt.id);
        const confirmed = Boolean(event);
        const isCurrent = halt.order === currentOrder;
        const stopsAhead = halt.order - currentOrder;
        const eta = !confirmed && stopsAhead > 0 ? etaMinutes(events, stopsAhead) : null;
        const isMine = halt.id === myHaltId;

        return (
          <li
            key={halt.id}
            className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
              isMine ? 'border-brand bg-blue-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                isCurrent ? 'bg-brand' : confirmed ? 'bg-green-500' : 'bg-slate-300'
              }`}
            >
              {halt.order}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className={`truncate font-medium ${confirmed ? 'text-slate-900' : 'text-slate-500'}`}>
                  {halt.name}
                </span>
                {isMine && <span className="text-xs font-semibold text-brand">Your halt</span>}
              </div>
              {event?.note && <p className="truncate text-xs text-slate-500">{event.note}</p>}
            </div>

            <div className="shrink-0 text-right">
              {confirmed ? (
                <>
                  <div className="text-sm font-semibold text-slate-700">{formatTime(event.arrived_at)}</div>
                  <StatusBadge status={event.status} />
                </>
              ) : eta != null ? (
                <div className="text-xs text-slate-500">≈ {eta} min</div>
              ) : (
                <div className="text-xs text-slate-400">upcoming</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
