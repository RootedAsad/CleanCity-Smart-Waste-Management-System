import { useState } from 'react';
import { Search } from 'lucide-react';
import Container, { PageHeader } from '../../components/ui/Container.jsx';
import Button from '../../components/ui/Button.jsx';
import { Alert, EmptyState, StatusBadge } from '../../components/ui/Feedback.jsx';
import { Input } from '../../components/ui/Fields.jsx';
import StatusTimeline from '../../components/ui/StatusTimeline.jsx';
import { trackComplaint } from '../../services/api.js';

export default function TrackingPage() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState(undefined);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!q.trim()) { setError('Enter a valid complaint ID.'); setResult(undefined); return; }
    setError('');
    setLoading(true);
    setResult(undefined);
    try {
      const response = await trackComplaint(q.trim());
      setResult(response.complaint);
    } catch (requestError) {
      setResult(null);
      setError(requestError.message || 'Complaint not found.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader title="Collection Tracking" subtitle="Look up a saved complaint using its complaint ID." />
      <Container className="max-w-3xl py-12">
        <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1"><Input label="Complaint ID" value={q} onChange={(e) => setQ(e.target.value)} error={error} placeholder="MongoDB complaint ID" /></div>
          <Button type="submit" icon={Search} className="sm:mb-0" disabled={loading}>{loading ? 'Looking up...' : 'Track'}</Button>
        </form>
        <div className="mt-8" aria-live="polite">
          {result === null && <EmptyState title="Complaint not found" text="Check the complaint ID and try again." />}
          {result && (
            <div className="card p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{result.id}: {result.type}</h2><StatusBadge status={result.status} />
              </div>
              <p className="mb-5 text-sm">
                {result.address} &middot; reported {result.date ? new Date(result.date).toLocaleDateString() : 'Unknown'}
              </p>
              <StatusTimeline status={result.status} />
            </div>
          )}
        </div>
      </Container>
    </>
  );
}
