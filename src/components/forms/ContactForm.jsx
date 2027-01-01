import { useState } from 'react';
import { Input, Textarea } from '../ui/Fields.jsx';
import Button from '../ui/Button.jsx';
import { Alert } from '../ui/Feedback.jsx';
import { validateContact } from '../../utils/validators.js';

const empty = { name: '', email: '', subject: '', message: '' };

export default function ContactForm() {
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const err = validateContact(v);
    setErrors(err);
    if (Object.keys(err).length) { setStatus('idle'); return; }
    setStatus('failure');
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Contact form">
      {status === 'failure' && <Alert type="info" title="Contact submission unavailable">This form is not connected to a backend service yet. Your message was not sent or stored.</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Name" required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
        <Input label="Email" type="email" required value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
      </div>
      <Input label="Subject" required value={v.subject} onChange={set('subject')} error={errors.subject} />
      <Textarea label="Message" required rows={5} value={v.message} onChange={set('message')} error={errors.message} />
      <Button type="submit" disabled>Submission unavailable</Button>
    </form>
  );
}
