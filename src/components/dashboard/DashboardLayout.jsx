import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X, LogOut, Home } from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import { dashboards } from '../../config/dashboards.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth();
  const cfg = dashboards[role];
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  const nav = (
    <nav aria-label={`${cfg.title} menu`} className="flex-1 space-y-1 overflow-y-auto p-3">
      {cfg.nav.map(({ label, to, icon: Icon }) => (
        <NavLink key={label} to={`${cfg.base}${to ? '/' + to : ''}`} end={!to}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand text-white' : 'text-heading hover:bg-slate-100'}`}>
          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />{label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-page lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-white lg:flex lg:sticky lg:top-0 lg:h-screen">
        <div className="border-b border-line p-4"><Logo /></div>
        {nav}
        <div className="border-t border-line p-3 text-xs text-slate-500">CleanCity account dashboard</div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-72 max-w-[85%] flex-col bg-white">
            <div className="flex items-center justify-between border-b border-line p-4"><Logo /><button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded p-1"><X className="h-6 w-6" /></button></div>
            {nav}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-line bg-white px-4 py-3 sm:px-6">
          <button type="button" className="rounded-md p-2 hover:bg-slate-100 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="h-6 w-6" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-heading">{cfg.title}</p>
            <p className="truncate text-xs text-slate-500">Signed in as {user?.name || cfg.user}</p>
          </div>
          <Link to="/" className="hidden items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-slate-100 sm:inline-flex"><Home className="h-4 w-4" aria-hidden="true" />Site</Link>
          <button type="button" onClick={() => { logout(); window.location.assign('/login'); }} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-slate-100"><LogOut className="h-4 w-4" aria-hidden="true" />Exit</button>
        </header>
        <main className="flex-1 p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}

export function DashTitle({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1>{subtitle && <p className="mt-1 text-sm">{subtitle}</p>}</div>
      {children}
    </div>
  );
}
