import { Link } from 'react-router-dom';

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark border-transparent',
  secondary: 'bg-surface text-brand-dark border-brand hover:bg-brand-light',
  teal: 'bg-brand-teal text-white hover:bg-teal-800 border-transparent',
  ghost: 'bg-transparent text-heading border-line hover:bg-slate-100',
  light: 'bg-white text-brand-dark border-transparent hover:bg-brand-light',
  outlineLight: 'bg-transparent text-white border-white/70 hover:bg-white/10',
  danger: 'bg-red-600 text-white hover:bg-red-700 border-transparent',
};
const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-5 py-2.5 text-sm', lg: 'px-6 py-3 text-base' };

/** Renders a router <Link> when `to` is given, otherwise a <button>. */
export default function Button({ to, variant = 'primary', size = 'md', className = '', children, icon: Icon, ...rest }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`;
  const content = (<>{children}{Icon && <Icon className="h-4 w-4" aria-hidden="true" />}</>);
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  return <button type="button" className={cls} {...rest}>{content}</button>;
}
