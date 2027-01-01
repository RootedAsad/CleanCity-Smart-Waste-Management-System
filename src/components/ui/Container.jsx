export default function Container({ children, className = '' }) {
  return <div className={`container-page ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="border-b border-line bg-gradient-to-br from-brand-light via-white to-brand-tealLight">
      <Container className="py-12 sm:py-16">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-base sm:text-lg">{subtitle}</p>}
        {children}
      </Container>
    </div>
  );
}
