import { useState } from 'react';

export function Toast({ message }) {
  return message ? <div role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-900">{message}</div> : null;
}

export function useToast() {
  const [message, setMessage] = useState('');
  const show = (m) => { setMessage(m); setTimeout(() => setMessage(''), 3000); };
  return [message, show];
}
