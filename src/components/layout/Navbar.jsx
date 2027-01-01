import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";

// TODO: replace with your real logo import, e.g. import logo from "../assets/logo.png";
const LOGO_SRC = "/images/logo.png";

// TODO: replace routes / labels with your real ones
const NAV_ITEMS = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  {
    label: "Services",
    children: [
      { label: "Waste Collection", to: "/services/collection" },
      { label: "Recycling", to: "/services/recycling" },
      { label: "Report an Issue", to: "/services/report" },
    ],
  },
  { label: "Tracking", to: "/tracking" },
  { label: "Schedule", to: "/schedule" },
  {
    label: "Resources",
    children: [
      { label: "Guides", to: "/resources/guides" },
      { label: "FAQ", to: "/resources/faq" },
      { label: "Blog", to: "/resources/blog" },
    ],
  },
  { label: "Contact", to: "/contact" },
];

function TopWave() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[34px]"
      aria-hidden="true"
    >
      {/* thin dark strip along the very top */}
      <div className="absolute inset-x-0 top-0 h-[4px] bg-[#14532d]" />

      <svg
        className="h-full w-full"
        viewBox="0 0 1440 40"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="cc-wave-fill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#14532d" />
            <stop offset="50%" stopColor="#166534" />
            <stop offset="100%" stopColor="#15803d" />
          </linearGradient>
        </defs>

        {/* dark band: flat top, sagging lower edge, flared ends */}
        <path
          d="M0,0 H1440 V36
             C1385,32 1310,8 1190,8
             C1010,8 910,27 720,27
             C530,27 430,8 250,8
             C140,8 70,10 0,26 Z"
          fill="url(#cc-wave-fill)"
        />

        {/* lime line along the lower edge */}
        <path
          d="M1440,36
             C1385,32 1310,8 1190,8
             C1010,8 910,27 720,27
             C530,27 430,8 250,8
             C140,8 70,10 0,26"
          fill="none"
          stroke="#84cc16"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

function DesktopDropdown({ item }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1 rounded-xl px-3 py-2 text-[15px] font-semibold text-slate-800 transition hover:bg-green-50"
      >
        {item.label}
        <ChevronDown
          size={15}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 min-w-[190px] pt-2">
          <div className="rounded-xl border border-green-100 bg-white p-1.5 shadow-lg">
            {item.children.map((c) => (
              <Link
                key={c.to}
                to={c.to}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-green-50 hover:text-green-800"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSub, setMobileSub] = useState(null);
  const location = useLocation();

  // close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
    setMobileSub(null);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="relative overflow-visible rounded-b-[2rem] bg-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)]">
        {/* clip wave to the rounded corners */}
        <div className="absolute inset-0 overflow-hidden rounded-b-[2rem]">
          <TopWave />
        </div>

        <nav className="relative z-10 mx-auto flex h-[82px] max-w-7xl items-center justify-between px-4 pt-3 sm:px-6">
          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center">
            <img
              src={LOGO_SRC}
              alt="CleanCity - Smart Tracking for Cleaner Streets"
              className="h-14 w-auto"
            />
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) =>
              item.children ? (
                <DesktopDropdown key={item.label} item={item} />
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2 text-[15px] font-semibold transition ${
                      isActive
                        ? "bg-lime-100 text-green-900"
                        : "text-slate-800 hover:bg-green-50"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </div>

          {/* Auth buttons */}
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800"
            >
              Register
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            className="rounded-lg p-2 text-green-900 hover:bg-green-50 lg:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </nav>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="relative z-10 border-t border-green-100 px-4 pb-5 pt-2 lg:hidden">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) =>
                item.children ? (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() =>
                        setMobileSub((s) => (s === item.label ? null : item.label))
                      }
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left font-semibold text-slate-800 hover:bg-green-50"
                    >
                      {item.label}
                      <ChevronDown
                        size={16}
                        className={`transition-transform ${
                          mobileSub === item.label ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {mobileSub === item.label && (
                      <ul className="ml-3 mt-1 space-y-1 border-l-2 border-lime-300 pl-3">
                        {item.children.map((c) => (
                          <li key={c.to}>
                            <Link
                              to={c.to}
                              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-green-50"
                            >
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ) : (
                  <li key={item.label}>
                    <NavLink
                      to={item.to}
                      end={item.to === "/"}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2.5 font-semibold ${
                          isActive
                            ? "bg-lime-100 text-green-900"
                            : "text-slate-800 hover:bg-green-50"
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                )
              )}
            </ul>

            <div className="mt-4 flex gap-3">
              <Link
                to="/login"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="flex-1 rounded-lg bg-green-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}