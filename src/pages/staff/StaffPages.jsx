import { useEffect, useState } from 'react';
import { MapPin, User } from 'lucide-react';
import { DashTitle } from '../../components/dashboard/DashboardLayout.jsx';
import { Panel } from '../../components/ui/Cards.jsx';
import { StatusBadge, EmptyState, Alert } from '../../components/ui/Feedback.jsx';
import { Select } from '../../components/ui/Fields.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getAssignedComplaints, updateComplaintStatus } from '../../services/api.js';
import SecureComplaintImage from '../../components/ui/SecureComplaintImage.jsx';

function useMyJobs() {
  const { token } = useAuth();
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) {
        setLoading(false);
        setError('Authentication required.');
        return;
      }
      try {
        const response = await getAssignedComplaints(token);
        if (active) setMine((response.complaints || []).map((complaint) => ({
          id: complaint._id,
          type: complaint.wasteType,
          address: complaint.location?.address || '',
          date: complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : '',
          status: complaint.status,
          priority: complaint.priority,
          citizen: complaint.citizen?.name || '',
          note: complaint.description,
          images: complaint.images || [],
        })));
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load assigned complaints.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token]);
  return { mine, loading, error };
}

export function StaffAssigned() {
  const { mine, loading, error } = useMyJobs();
  const { token } = useAuth();
  const [message, setMessage] = useState('');
  async function changeStatus(id, status) {
    try {
      await updateComplaintStatus(id, status, '', token);
      setMessage('Complaint status updated.');
      window.location.reload();
    } catch (requestError) {
      setMessage(requestError.message || 'Unable to update complaint status.');
    }
  }
  return (
    <>
      <DashTitle title="Assigned Collections" />
      {loading && <Alert type="info">Loading assigned complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load assignments">{error}</Alert>}
      {message && <Alert type="info">{message}</Alert>}
      {mine.length === 0 && !loading ? <EmptyState title="No assigned collections" /> : null}
      {mine.length ? <DataTable rowKey="id" rows={mine} columns={[
        { key: 'id', header: 'ID' }, { key: 'type', header: 'Type' }, { key: 'address', header: 'Location' },
        { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
        { key: 'status', header: 'Update status', render: (r) => (
          r.status === 'assigned' ? <Button size="sm" onClick={() => changeStatus(r.id, 'in_progress')}>Start</Button>
            : r.status === 'in_progress' ? <Button size="sm" onClick={() => changeStatus(r.id, 'resolved')}>Resolve</Button>
              : <StatusBadge status={r.status} />
        ) },
      ]} /> : null}
    </>
  );
}

export function StaffDetails() {
  const { mine, loading, error } = useMyJobs();
  const [id, setId] = useState(mine[0]?.id || '');
  const sel = mine.find((r) => r.id === id);
  return (
    <>
      <DashTitle title="Collection Details" />
      {loading && <Alert type="info">Loading assigned complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load assignments">{error}</Alert>}
      {!mine.length ? <EmptyState title="No assigned collections" /> : (
        <Panel>
          <div className="mb-5 max-w-sm"><Select label="Collection" value={id} onChange={(e) => setId(e.target.value)} options={mine.map((r) => r.id)} placeholder="Choose collection" /></div>
          {sel ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{sel.type}</h2><StatusBadge status={sel.status} /><StatusBadge status={sel.priority} /></div>
              <p className="flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />{sel.address}</p>
              <p className="flex items-start gap-2 text-sm"><User className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />Reported by {sel.citizen} on {sel.date}</p>
              <p className="text-sm">Note: {sel.note}</p>
              {sel.images.length ? (
                <SecureComplaintImage complaintId={sel.id} image={sel.images[0]} alt={`Assigned complaint ${sel.id} waste image`} className="h-52 w-full rounded-lg border border-line object-contain" />
              ) : <p className="text-xs text-slate-500">No image attached.</p>}
              <Alert type="info">Complaint image access is role protected and available only for authorized assigned complaints.</Alert>
              <Alert type="info">Status changes are available from Assigned Collections.</Alert>
            </div>
          ) : <p className="text-sm">Select a collection to view details.</p>}
        </Panel>
      )}
    </>
  );
}

export function StaffHistory() {
  const { mine } = useMyJobs();
  const done = mine.filter((r) => r.status === 'resolved');
  return (
    <>
      <DashTitle title="Collection History" />
      {done.length ? <DataTable rows={done} columns={[{ key: 'id', header: 'ID' }, { key: 'type', header: 'Type' }, { key: 'address', header: 'Location' }, { key: 'date', header: 'Date' }, { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> }]} /> : <EmptyState title="No completed collections yet" />}
    </>
  );
}

export function StaffSchedule() {
  return (
    <>
      <DashTitle title="Daily Schedule" />
      <Alert type="info" title="Schedule unavailable">No real staff schedule API or schedule records are configured.</Alert>
      <EmptyState title="No schedules available" />
    </>
  );
}
