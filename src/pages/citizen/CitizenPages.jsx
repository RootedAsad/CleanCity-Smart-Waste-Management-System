import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ListChecks, Clock, CheckCircle2, Bell } from 'lucide-react';
import { DashTitle } from '../../components/dashboard/DashboardLayout.jsx';
import { Panel, StatCard } from '../../components/ui/Cards.jsx';
import { StatusBadge, EmptyState, Alert } from '../../components/ui/Feedback.jsx';
import { Input, Select } from '../../components/ui/Fields.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusTimeline from '../../components/ui/StatusTimeline.jsx';
import ReportWasteForm from '../../components/forms/ReportWasteForm.jsx';
import { Toast, useToast } from '../../components/dashboard/shared.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyComplaints, getComplaintById, getProfile, updateProfile } from '../../services/api.js';
import SecureComplaintImage from '../../components/ui/SecureComplaintImage.jsx';

const useMine = () => {
  const { token, user } = useAuth();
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
        const response = await getMyComplaints(token);
        if (active) setMine((response.complaints || []).map((complaint) => ({
          id: complaint._id,
          type: complaint.wasteType,
          address: complaint.location?.address || '',
          date: complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : '',
          status: complaint.status,
          priority: complaint.priority,
          citizen: user?.name || '',
          note: complaint.description,
        })));
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load complaints.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token, user?.name]);

  return { mine, loading, error };
};

export function CitizenOverview() {
  const { mine, loading, error } = useMine();
  const open = mine.filter((r) => !['resolved', 'rejected'].includes(r.status)).length;
  const resolved = mine.filter((r) => r.status === 'resolved').length;
  return (
    <>
      <DashTitle title="Welcome" subtitle="A summary of your complaints."><Button to="/citizen/report">Report waste</Button></DashTitle>
      {loading && <Alert type="info">Loading your complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ListChecks} label="Total requests" value={mine.length} />
        <StatCard icon={Clock} label="Open requests" value={open} tone="amber" />
        <StatCard icon={CheckCircle2} label="Completed" value={mine.length - open} tone="teal" />
        <StatCard icon={Bell} label="Resolved" value={resolved} tone="slate" />
      </div>
      <Panel title="Recent requests" className="mt-6" action={<Link to="/citizen/requests" className="text-sm font-semibold text-brand-dark hover:underline">View all</Link>}>
        <ul className="divide-y divide-line">{mine.slice(0, 3).map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span className="text-sm"><b className="text-heading">{r.id}</b> {r.type}</span><StatusBadge status={r.status} /></li>)}</ul>
      </Panel>
    </>
  );
}

export function CitizenReport() {
  return (<><DashTitle title="Report Waste" subtitle="Submit a complaint to the CleanCity waste management system." /><Panel className="max-w-2xl"><ReportWasteForm /></Panel></>);
}

export function CitizenRequests() {
  const { mine, loading, error } = useMine();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const rows = mine.filter((item) =>
    (!status || item.status === status)
    && `${item.id} ${item.type} ${item.address}`.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <>
      <DashTitle title="My Collection Requests" />
      {loading && <Alert type="info">Loading complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input label="Search complaints" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ID, type or address" />
        <div className="sm:w-48"><Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={['pending', 'verified', 'assigned', 'in_progress', 'resolved', 'rejected']} placeholder="All statuses" /></div>
      </div>
      {rows.length ? (
        <DataTable rows={rows} columns={[
          { key: 'id', header: 'ID' }, { key: 'type', header: 'Type' }, { key: 'address', header: 'Address' }, { key: 'date', header: 'Date' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]} />
      ) : <EmptyState title="No requests found" text="Adjust your search or report new waste." action={<Button to="/citizen/report" size="sm">Report waste</Button>} />}
    </>
  );
}

export function CitizenTrack() {
  const { mine, loading, error } = useMine();
  const { token } = useAuth();
  const [id, setId] = useState(mine[0]?.id || '');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    if (!id || !token) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    setDetailError('');
    getComplaintById(id, token)
      .then((response) => {
        if (active) setDetail(response.complaint);
      })
      .catch((requestError) => {
        if (active) setDetailError(requestError.message || 'Unable to load complaint details.');
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => { active = false; };
  }, [id, token]);

  useEffect(() => {
    if (!id && mine.length) setId(mine[0].id);
  }, [mine, id]);

  const sel = detail ? {
    id: detail._id,
    type: detail.wasteType,
    address: detail.location?.address || '',
    status: detail.status,
    images: detail.images || [],
  } : null;
  return (
    <>
      <DashTitle title="Track Collection Status" subtitle="Track your saved complaint status." />
      {loading && <Alert type="info">Loading complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}
      {detailError && <Alert type="error" title="Unable to load complaint">{detailError}</Alert>}
      {mine.length === 0 && !loading ? <EmptyState title="No complaints to track" /> : (
        <Panel>
          {detailLoading && <Alert type="info">Loading complaint details...</Alert>}
          <div className="mb-5 max-w-sm"><Select label="Request" value={id} onChange={(e) => setId(e.target.value)} options={mine.map((r) => r.id)} placeholder="Choose request" /></div>
          {sel ? (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-2"><h2 className="font-semibold">{sel.type}</h2><StatusBadge status={sel.status} /></div>
              <p className="mb-5 text-sm">{sel.address}</p>
              {sel.images.length ? (
                <div className="mb-5 grid gap-3 sm:grid-cols-2">
                  {sel.images.map((image) => (
                    <SecureComplaintImage key={image._id} complaintId={sel.id} image={image} alt={`Waste complaint image ${image._id}`} className="h-52 w-full rounded-lg border border-line object-cover" />
                  ))}
                </div>
              ) : <p className="mb-5 text-xs text-slate-500">No image attached.</p>}
              <StatusTimeline status={sel.status} />
            </>
          ) : <p className="text-sm">Select a request to view its progress.</p>}
        </Panel>
      )}
    </>
  );
}

export function CitizenSchedule() {
  return (<><DashTitle title="Collection Schedule" /><Alert type="info" title="Schedule service unavailable">No real collection schedule has been configured.</Alert><EmptyState title="No schedules available" /></>);
}

export function CitizenNotifications() {
  return (
    <>
      <DashTitle title="Notifications" />
      <Alert type="info" title="Notifications unavailable">A database-backed notification service is not implemented yet.</Alert>
      <EmptyState title="No notifications" />
    </>
  );
}

export function CitizenProfile() {
  const { token } = useAuth();
  const [v, setV] = useState({ name: '', email: '', phone: '', area: '' });
  const [msg, show] = useToast();
  const [err, setErr] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await getProfile(token);
        if (active) setV({
          name: response.user.name || '',
          email: response.user.email || '',
          phone: response.user.phone || '',
          area: response.user.area || ''
        });
      } catch (error) {
        show(error.message || 'Unable to load profile.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token]);

  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  async function save(e) {
    e.preventDefault();
    const x = {};
    if (v.name.trim().length < 2) x.name = 'Enter your name.';
    setErr(x);
    if (Object.keys(x).length || !token) return;
    setSaving(true);
    try {
      const response = await updateProfile({ name: v.name, phone: v.phone, area: v.area }, token);
      setV((current) => ({ ...current, name: response.user.name, phone: response.user.phone, area: response.user.area }));
      show('Profile updated successfully.');
    } catch (error) {
      show(error.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <DashTitle title="Profile Settings" />
      <Toast message={msg} />
      <Panel className="max-w-xl"><form onSubmit={save} noValidate className="space-y-4">
        <Input label="Full name" value={v.name} onChange={set('name')} error={err.name} />
        <Input label="Email" type="email" value={v.email} disabled />
        <Input label="Phone" value={v.phone} onChange={set('phone')} />
        <Input label="Area" value={v.area} onChange={set('area')} />
        {loading && <Alert type="info">Loading profile...</Alert>}
        <Button type="submit" disabled={loading || saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
      </form></Panel>
    </>
  );
}
