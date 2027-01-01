import { Check } from 'lucide-react';
const BACKEND_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

export default function StatusTimeline({ status }) {
  const normalized = String(status).toLowerCase();
  const current = BACKEND_STATUSES.findIndex((item) => item.value === normalized);
  return (
    <ol className="grid gap-3 sm:grid-cols-5" aria-label="Complaint progress">
      {BACKEND_STATUSES.map((item, i) => {
        const done = current >= 0 && i <= current;
        return (
          <li key={item.value} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-brand text-white' : 'bg-slate-200 text-slate-600'}`}>{done ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}</span>
            <span className={`text-sm ${i === current ? 'font-bold text-heading' : ''}`}>{item.label}{i === current && <span className="sr-only"> (current)</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}
