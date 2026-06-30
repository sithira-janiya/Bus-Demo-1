import { STATUS_LABELS } from '../lib/format.js';

const STYLES = {
  picked_up: 'bg-green-100 text-green-800',
  overloaded_skip: 'bg-red-100 text-red-800',
  delayed: 'bg-amber-100 text-amber-800',
};

export default function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status] || 'bg-slate-100 text-slate-700'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}
