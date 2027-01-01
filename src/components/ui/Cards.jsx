import { Link } from 'react-router-dom';

export function SectionHeading({ title, subtitle, align = 'center', as: Tag = 'h2' }) {
  return (
    <div className={`mb-10 max-w-2xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      <Tag className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</Tag>
      {subtitle && <p className="mt-3 text-base text-body">{subtitle}</p>}
    </div>
  );
}

export function FeatureCard({ icon: Icon, title, text, to, linkLabel = 'Learn more' }) {
  return (
    <div className="card flex h-full flex-col p-6">
      <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-brand-light text-brand-dark"><Icon className="h-6 w-6" aria-hidden="true" /></span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed">{text}</p>
      {to && <Link to={to} className="mt-4 text-sm font-semibold text-brand-dark hover:underline">{linkLabel}</Link>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, note, tone = 'green' }) {
  const tones = { green: 'bg-brand-light text-brand-dark', teal: 'bg-brand-tealLight text-brand-teal', amber: 'bg-amber-100 text-amber-700', slate: 'bg-slate-100 text-slate-700' };
  return (
    <div className="card flex items-center gap-4 p-5">
      {Icon && <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>}
      <div className="min-w-0">
        <p className="text-2xl font-extrabold text-heading">{value}</p>
        <p className="text-sm font-medium text-body">{label}</p>
        {note && <p className="text-xs text-slate-500">{note}</p>}
      </div>
    </div>
  );
}

export function Panel({ title, action, children, className = '' }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
