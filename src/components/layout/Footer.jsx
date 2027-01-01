import { Link } from 'react-router-dom';
import Logo from '../ui/Logo.jsx';
import { dashboardLinks } from '../../config/navigation.js';

const cols = [
  { title: 'Platform', links: [['Services', '/services'], ['Collection Tracking', '/tracking'], ['Schedule', '/schedule'], ['Report Waste', '/register']] },
  { title: 'Resources', links: [['FAQs', '/resources#faqs'], ['Guidelines', '/resources#guidelines'], ['Announcements', '/resources#announcements'], ['Contact', '/contact']] },
  { title: 'Company', links: [['About CleanCity', '/about'], ['Login', '/login'], ['Register', '/register']] },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#0B3B22] text-emerald-50">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo variant="dark" tagline />
          <p className="mt-4 max-w-sm text-sm text-emerald-100/90">CleanCity: A Waste Management and Collection Tracking System. A Final Year Project prototype.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-semibold text-white">{c.title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([l, to]) => <li key={l}><Link to={to} className="text-emerald-100/90 hover:text-white hover:underline">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-emerald-100/80 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 CleanCity. Frontend prototype: no data is saved or sent.</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {dashboardLinks.map((d) => <li key={d.to}><Link to={d.to} className="hover:text-white hover:underline">{d.label}</Link></li>)}
          </ul>
        </div>
      </div>
    </footer>
  );
}
