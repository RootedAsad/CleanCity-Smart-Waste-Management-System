import { CheckCircle2, AlertCircle, Info, Loader2, Inbox } from 'lucide-react';

const tones = {
  success: ['border-green-200 bg-green-50 text-green-900', CheckCircle2],
  error: ['border-red-200 bg-red-50 text-red-900', AlertCircle],
  info: ['border-sky-200 bg-sky-50 text-sky-900', Info],
};

export function Alert({ type = 'info', title, children }) {
  const [cls, Icon] = tones[type];
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-lg border p-4 text-sm ${cls}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div>{title && <p className="font-semibold">{title}</p>}<div>{children}</div></div>
    </div>
  );
}

export function Spinner({ label = 'Loading...' }) {
  return <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /><span>{label}</span></span>;
}

export function EmptyState({ title = 'Nothing to show', text, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
      <Inbox className="h-10 w-10 text-slate-400" aria-hidden="true" />
      <h3 className="mt-3 text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const badge = {
  Reported: 'bg-slate-100 text-slate-700', Assigned: 'bg-sky-100 text-sky-800', 'In Progress': 'bg-amber-100 text-amber-800',
  Collected: 'bg-teal-100 text-teal-800', Closed: 'bg-green-100 text-green-800',
  High: 'bg-red-100 text-red-800', Medium: 'bg-amber-100 text-amber-800', Low: 'bg-slate-100 text-slate-700',
  Active: 'bg-green-100 text-green-800', Inactive: 'bg-slate-200 text-slate-700',
};
export function StatusBadge({ status }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge[status] || badge.Reported}`}>{status}</span>;
}
