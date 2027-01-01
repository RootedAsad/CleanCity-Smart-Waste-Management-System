import Logo from '../../components/ui/Logo.jsx';
import { LoginForm, RegisterForm } from '../../components/forms/AuthForms.jsx';
import { Alert } from '../../components/ui/Feedback.jsx';

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gradient-to-br from-brand-light via-white to-brand-tealLight px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo tagline /></div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mb-5 mt-1 text-sm">{subtitle}</p>
          <div className="mb-5"><Alert type="info">Prototype: forms are validated in the browser. No account or password is stored.</Alert></div>
          {children}
        </div>
      </div>
    </div>
  );
}
export const LoginPage = () => <AuthShell title="Welcome back" subtitle="Log in to your CleanCity account."><LoginForm /></AuthShell>;
export const RegisterPage = () => <AuthShell title="Create your account" subtitle="Join CleanCity as a citizen."><RegisterForm /></AuthShell>;
