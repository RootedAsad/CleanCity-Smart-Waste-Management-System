import { useEffect, useState } from 'react';
import { ClipboardList, Users, Truck, CheckCircle2 } from 'lucide-react';
import { DashTitle } from '../../components/dashboard/DashboardLayout.jsx';
import { Panel, StatCard } from '../../components/ui/Cards.jsx';
import { StatusBadge, EmptyState, Alert } from '../../components/ui/Feedback.jsx';
import { Input, Select } from '../../components/ui/Fields.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getAllComplaints, getComplaintAnalytics, getUsers, updateUserStatus, assignComplaint } from '../../services/api.js';
import SecureComplaintImage from '../../components/ui/SecureComplaintImage.jsx';

function BarChart({ data, label }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div role="img" aria-label={label} className="flex h-48 items-end gap-3">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-semibold text-heading">{d.value}</span>
          <div className="w-full rounded-t bg-brand" style={{ height: `${(d.value / max) * 100}%`, minHeight: 4 }} />
          <span className="text-xs">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function AdminOverview() {
  const { token } = useAuth();
  const [reports, setReports] = useState([]);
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
        const response = await getAllComplaints(token);
        if (active) setReports(response.complaints || []);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load complaints.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token]);

  const byStatus = [
    ['pending', 'Pending'], ['verified', 'Verified'], ['assigned', 'Assigned'],
    ['in_progress', 'In Progress'], ['resolved', 'Resolved'], ['rejected', 'Rejected'],
  ].map(([value, label]) => ({ label, value: reports.filter((report) => report.status === value).length }));
  return (
    <>
      <DashTitle title="Overview" subtitle="Live complaint statistics." />
      {loading && <Alert type="info">Loading complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total reports" value={reports.length} />
        <StatCard icon={Truck} label="Assigned" value={reports.filter((r) => r.status === 'assigned').length} tone="amber" />
        <StatCard icon={CheckCircle2} label="Resolved" value={reports.filter((r) => r.status === 'resolved').length} tone="teal" />
        <StatCard icon={Users} label="Pending" value={reports.filter((r) => r.status === 'pending').length} tone="slate" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Reports by status"><BarChart data={byStatus} label="Bar chart of live complaints by status" /></Panel>
        <Panel title="Recent reports"><ul className="divide-y divide-line">{reports.slice(0, 5).map((r) => <li key={r._id} className="flex items-center justify-between gap-2 py-2.5 text-sm"><span><b className="text-heading">{r._id}</b> {r.wasteType}</span><StatusBadge status={r.status} /></li>)}</ul></Panel>
      </div>
    </>
  );
}

export function AdminReports() {
  const { token } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) {
        setLoading(false);
        setError('Authentication required.');
        return;
      }
      try {
        const response = await getAllComplaints(token, { status });
        if (active) setReports(response.complaints || []);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load complaints.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token, status]);

  const rows = reports.filter((report) => {
    const citizenName = report.citizen?.name || '';
    const address = report.location?.address || '';
    return `${report._id} ${report.wasteType} ${address} ${citizenName}`.toLowerCase().includes(q.toLowerCase());
  });
  return (
    <>
      <DashTitle title="Waste Report Management" />
      {loading && <Alert type="info">Loading complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="search" aria-label="Search complaints" placeholder="Search complaints..." value={q} onChange={(e) => setQ(e.target.value)} className="input sm:max-w-xs" />
        <div className="sm:w-48"><Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={['pending', 'verified', 'assigned', 'in_progress', 'resolved', 'rejected']} placeholder="All statuses" /></div>
      </div>
      {rows.length ? <DataTable rowKey="_id" rows={rows} columns={[
        { key: '_id', header: 'ID' }, { key: 'wasteType', header: 'Type' },
        { key: 'image', header: 'Image', render: (r) => r.images?.length ? (
          <SecureComplaintImage complaintId={r._id} image={r.images[0]} alt={`Complaint ${r._id} waste image`} className="h-16 w-16 rounded-md border border-line object-cover" />
        ) : <span className="text-xs text-slate-500">No image</span> },
        { key: 'address', header: 'Address', render: (r) => r.location?.address || '' },
        { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority?.[0]?.toUpperCase() + r.priority?.slice(1)} /> },
        { key: 'citizen', header: 'Citizen', render: (r) => r.citizen?.name || 'Unknown' },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} /> : <EmptyState title="No reports match" text="Clear the search or status filter." />}
    </>
  );
}

export function AdminUsers() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) {
        setLoading(false);
        setError('Authentication required.');
        return;
      }
      try {
        const response = await getUsers(token, { search: q });
        if (active) setUsers(response.users || []);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load users.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token, q]);

  async function toggleUser(id, isActive) {
    try {
      await updateUserStatus(id, isActive, token);
      setUsers((current) => current.map((user) => user._id === id ? { ...user, isActive } : user));
    } catch (requestError) {
      setError(requestError.message || 'Unable to update user.');
    }
  }
  return (
    <>
      <DashTitle title="User Management" />
      {loading && <Alert type="info">Loading users...</Alert>}
      {error && <Alert type="error" title="Unable to load users">{error}</Alert>}
      <input type="search" aria-label="Search users" placeholder="Search users..." value={q} onChange={(e) => setQ(e.target.value)} className="input mb-4 sm:max-w-xs" />
      {users.length ? <DataTable rowKey="_id" rows={users} columns={[
        { key: 'name', header: 'Name' }, { key: 'email', header: 'Email' }, { key: 'role', header: 'Role' },
        { key: 'isActive', header: 'Status', render: (u) => <StatusBadge status={u.isActive ? 'Active' : 'Inactive'} /> },
        { key: 'a', header: 'Action', render: (u) => <Button size="sm" variant="ghost" onClick={() => toggleUser(u._id, !u.isActive)}>{u.isActive ? 'Deactivate' : 'Activate'}</Button> },
      ]} /> : <EmptyState title="No users found" />}
    </>
  );
}

export function AdminSchedules() {
  return (
    <>
      <DashTitle title="Collection Schedule Management" />
      <Alert type="info" title="Schedule management unavailable">No schedule model or schedule API is implemented.</Alert>
      <EmptyState title="No schedule operations available" />
    </>
  );
}

export function AdminAssignment() {
  const { token } = useAuth();
  const [reports, setReports] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [complaintsResponse, staffResponse] = await Promise.all([
          getAllComplaints(token),
          getUsers(token, { role: 'collection_staff' })
        ]);
        if (active) {
          setReports(complaintsResponse.complaints || []);
          setStaff(staffResponse.users || []);
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load assignment data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token]);
  async function assign(id, staffId) {
    if (!staffId) return;
    try {
      await assignComplaint(id, staffId, token);
      setReports((current) => current.map((report) => report._id === id ? { ...report, status: 'assigned', assignedTo: staffId } : report));
    } catch (requestError) {
      setError(requestError.message || 'Unable to assign complaint.');
    }
  }
  return (
    <>
      <DashTitle title="Staff Assignment" />
      {loading && <Alert type="info">Loading complaints and staff...</Alert>}
      {error && <Alert type="error" title="Unable to load assignments">{error}</Alert>}
      {reports.length ? <DataTable rowKey="_id" rows={reports} columns={[
        { key: '_id', header: 'ID' }, { key: 'address', header: 'Address', render: (r) => r.location?.address || '' },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        { key: 'staff', header: 'Assigned to', render: (r) => (
          <select aria-label={`Assign staff for ${r._id}`} className="input !w-auto !py-1.5" value={r.assignedTo || ''} onChange={(e) => assign(r._id, e.target.value)}>
            <option value="">Unassigned</option>{staff.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>) },
      ]} /> : !loading ? <EmptyState title="No complaints available" /> : null}
    </>
  );
}

export function AdminAnalytics() {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await getComplaintAnalytics(token);
        if (active) setAnalytics(response.analytics);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load analytics.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false };
  }, [token]);
  const byStatus = analytics?.byStatus.map((item) => ({ label: item._id, value: item.value })) || [];
  const byType = analytics?.byWasteType.map((item) => ({ label: item._id, value: item.value })) || [];
  return (
    <>
      <DashTitle title="Reports and Charts" subtitle="MongoDB complaint aggregates." />
      {loading && <Alert type="info">Loading analytics...</Alert>}
      {error && <Alert type="error" title="Unable to load analytics">{error}</Alert>}
      {!loading && analytics?.total === 0 ? <EmptyState title="No complaint analytics" text="Analytics will appear after complaints are submitted." /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Complaints by status">{byStatus.length ? <BarChart data={byStatus} label="Complaints by status" /> : <EmptyState title="No status data" />}</Panel>
          <Panel title="Complaints by waste type">{byType.length ? <BarChart data={byType} label="Complaints by waste type" /> : <EmptyState title="No waste-type data" />}</Panel>
        </div>
      )}
    </>
  );
}

export function AdminInsights() {
  return (
    <>
      <DashTitle title="AI Insights" />
      <Panel><Alert type="info" title="Placeholder: not implemented">AI-assisted insights (for example hotspot detection and waste-type suggestions) are planned for a later step. No AI model or API is connected, and no results are generated here.</Alert></Panel>
    </>
  );
}

export function AdminSettings() {
  return (
    <>
      <DashTitle title="Settings" />
      <Alert type="info" title="Settings unavailable">No organization settings model or persistence API is implemented.</Alert>
      <EmptyState title="No settings available" />
    </>
  );
}
