import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input, PasswordInput, Checkbox } from '../ui/Fields.jsx';
import Button from '../ui/Button.jsx';
import { Alert, Spinner } from '../ui/Feedback.jsx';
import { validateLogin, validateRegister } from '../../utils/validators.js';
import { loginUser, registerUser } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
export function LoginForm() {
  const [v, setV] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  async function onSubmit(e) {
    e.preventDefault();
    const err = validateLogin(v);
    setErrors(err);
    setMessage('');
    if (Object.keys(err).length) return;
    setStatus('loading');
    try {
      const response = await loginUser(v);
      const user = response.user;
      const token = response.token;
      if (!token || !user) {
        throw new Error('The server returned an incomplete login response.');
      }
      login(token, user);
      const rolePath = {
        citizen: '/citizen',
        admin: '/admin',
        collection_staff: '/staff',
        staff: '/staff',
      };
      navigate(rolePath[user.role] || '/login', { replace: true });
    } catch (error) {
      setMessage(error.message || 'Unable to log in. Please try again.');
      setStatus('failure');
    }
  }
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Login">
      {status === 'failure' && <Alert type="error" title="Login failed">{message}</Alert>}
      <Input label="Email" type="email" required value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
      <PasswordInput label="Password" required value={v.password} onChange={set('password')} error={errors.password} autoComplete="current-password" />
      <Button type="submit" className="w-full" disabled={status === 'loading'}>
        {status === 'loading' ? <Spinner label="Signing in..." /> : 'Login'}
      </Button>
      <p className="text-center text-sm">No account? <Link to="/register" className="font-semibold text-brand-dark hover:underline">Register</Link></p>
    </form>
  );
}
const emptyReg = { name: '', email: '', phone: '', password: '', confirm: '', agree: false };
export function RegisterForm() {
  const [v, setV] = useState(emptyReg);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: k === 'agree' ? e.target.checked : e.target.value }));
  async function onSubmit(e) {
    e.preventDefault();
    const err = validateRegister(v);
    setErrors(err);
    if (Object.keys(err).length) return;
    setStatus('loading');
    try {
      await registerUser(v);
      setStatus('success');
      setV(emptyReg);
    } catch {
      setStatus('failure');
    }
  }
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Register">
      {status === 'success' && <Alert type="success" title="Account created">Your account has been created. You can now log in.</Alert>}
      {status === 'failure' && <Alert type="error" title="Registration failed">Please check your details or try another email address.</Alert>}
      <Input label="Full name" required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
      <Input label="Email" type="email" required value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
      <Input label="Phone (optional)" type="tel" value={v.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
      <PasswordInput label="Password" required hint="At least 8 characters with letters and numbers." value={v.password} onChange={set('password')} error={errors.password} autoComplete="new-password" />
      <PasswordInput label="Confirm password" required value={v.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
      <Checkbox label="I understand that my account information will be stored." checked={v.agree} onChange={set('agree')} error={errors.agree} />
      <Button type="submit" className="w-full" disabled={status === 'loading'}>
        {status === 'loading' ? <Spinner label="Creating account..." /> : 'Create account'}
      </Button>
      <p className="text-center text-sm">Already registered? <Link to="/login" className="font-semibold text-brand-dark hover:underline">Login</Link></p>
    </form>
  );
}
