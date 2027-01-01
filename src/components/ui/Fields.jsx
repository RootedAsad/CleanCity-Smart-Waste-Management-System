import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

function Wrap({ id, label, error, hint, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-heading">
        {label}{required && <span className="text-red-600" aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
const aria = (id, error, hint) => ({ 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined });

export function Input({ label, error, hint, required, className = '', ...props }) {
  const id = useId();
  return (
    <Wrap {...{ id, label, error, hint, required }}>
      <input id={id} required={false} className={`input ${error ? 'input-error' : ''} ${className}`} {...aria(id, error, hint)} {...props} />
    </Wrap>
  );
}

export function PasswordInput({ label, error, hint, required, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <Wrap {...{ id, label, error, hint, required }}>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} className={`input pr-11 ${error ? 'input-error' : ''}`} {...aria(id, error, hint)} {...props} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-heading">
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </Wrap>
  );
}

export function Select({ label, error, hint, required, options, placeholder = 'Select...', ...props }) {
  const id = useId();
  return (
    <Wrap {...{ id, label, error, hint, required }}>
      <select id={id} className={`input ${error ? 'input-error' : ''}`} {...aria(id, error, hint)} {...props}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </Wrap>
  );
}

export function Textarea({ label, error, hint, required, rows = 4, ...props }) {
  const id = useId();
  return (
    <Wrap {...{ id, label, error, hint, required }}>
      <textarea id={id} rows={rows} className={`input ${error ? 'input-error' : ''}`} {...aria(id, error, hint)} {...props} />
    </Wrap>
  );
}

export function Checkbox({ label, error, ...props }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex items-start gap-2 text-sm">
        <input id={id} type="checkbox" className="mt-0.5 h-4 w-4 rounded border-line text-brand focus:ring-brand" {...props} />
        <span>{label}</span>
      </label>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search...', label = 'Search' }) {
  return <input type="search" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input sm:max-w-xs" />;
}
