
import { Link } from 'react-router-dom';

const LOGO_SRC = '/images/logo.png';

export default function Logo({
  variant = 'light',
  tagline = false,
  to = '/',
  className = '',
}) {
  return (
    <Link
      to={to}
      aria-label="CleanCity home"
      className={`inline-flex shrink-0 items-center rounded-lg border-0 bg-transparent p-0 outline-offset-4 ${className}`}
    >
      <img
        src={LOGO_SRC}
        alt="CleanCity"
        className="block h-auto w-[150px] object-contain sm:w-[165px]"
        onError={(event) => {
          event.currentTarget.style.display = 'none';
        }}
      />
      {tagline && (
        <span className="sr-only">Smart Tracking for Cleaner Streets</span>
      )}
    </Link>
  );
}
