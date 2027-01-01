import { useEffect, useState } from 'react';
import { ClipboardList, Users, Truck, CheckCircle2 } from 'lucide-react';
import { DashTitle } from '../../components/dashboard/DashboardLayout.jsx';
import { Panel, StatCard } from '../../components/ui/Cards.jsx';
import { StatusBadge, EmptyState, Alert } from '../../components/ui/Feedback.jsx';
import { Select } from '../../components/ui/Fields.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getAllComplaints,
  getComplaintAnalytics,
  getUsers,
  createStaff,
  updateUserStatus,
  assignComplaint,
  updateComplaintStatus,
  verifyCollectionCompletion
} from '../../services/api.js';
import SecureComplaintImage from '../../components/ui/SecureComplaintImage.jsx';
import SecureCollectionPhoto from '../../components/ui/SecureCollectionPhoto.jsx';

function BarChart({ data, label }) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div role="img" aria-label={label} className="flex h-48 items-end gap-3">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-semibold text-heading">{d.value}</span>
          <div
            className="w-full rounded-t bg-brand"
            style={{ height: `${(d.value / max) * 100}%`, minHeight: 4 }}
          />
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
    ['pending', 'Pending'],
    ['verified', 'Verified'],
    ['assigned', 'Assigned'],
    ['in_progress', 'In Progress'],
    ['resolved', 'Resolved'],
    ['rejected', 'Rejected'],
  ].map(([value, label]) => ({
    label,
    value: reports.filter((report) => report.status === value).length
  }));

  return (
    <>
      <DashTitle title="Overview" subtitle="Live complaint statistics." />

      {loading && <Alert type="info">Loading complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total reports" value={reports.length} />
        <StatCard
          icon={Truck}
          label="Assigned"
          value={reports.filter((r) => r.status === 'assigned').length}
          tone="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={reports.filter((r) => r.status === 'resolved').length}
          tone="teal"
        />
        <StatCard
          icon={Users}
          label="Pending"
          value={reports.filter((r) => r.status === 'pending').length}
          tone="slate"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Reports by status">
          <BarChart data={byStatus} label="Bar chart of live complaints by status" />
        </Panel>

        <Panel title="Recent reports">
          <ul className="divide-y divide-line">
            {reports.slice(0, 5).map((r) => (
              <li
                key={r._id}
                className="flex items-center justify-between gap-2 py-2.5 text-sm"
              >
                <span>
                  <b className="text-heading">{r._id}</b> {r.wasteType}
                </span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </Panel>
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

    return `${report._id} ${report.wasteType} ${address} ${citizenName}`
      .toLowerCase()
      .includes(q.toLowerCase());
  });

  return (
    <>
      <DashTitle title="Waste Report Management" />

      {loading && <Alert type="info">Loading complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load complaints">{error}</Alert>}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <input
          type="search"
          aria-label="Search complaints"
          placeholder="Search complaints..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="input sm:max-w-xs"
        />

        <div className="sm:w-48">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              'pending',
              'verified',
              'assigned',
              'in_progress',
              'resolved',
              'rejected'
            ]}
            placeholder="All statuses"
          />
        </div>
      </div>

      {rows.length ? (
        <DataTable
          rowKey="_id"
          rows={rows}
          columns={[
            { key: '_id', header: 'ID' },
            { key: 'wasteType', header: 'Type' },
            {
              key: 'image',
              header: 'Image',
              render: (r) => r.images?.length ? (
                <SecureComplaintImage
                  complaintId={r._id}
                  image={r.images[0]}
                  alt={`Complaint ${r._id} waste image`}
                  className="h-16 w-16 rounded-md border border-line object-cover"
                />
              ) : (
                <span className="text-xs text-slate-500">No image</span>
              )
            },
            {
              key: 'address',
              header: 'Address',
              render: (r) => r.location?.address || ''
            },
            {
              key: 'priority',
              header: 'Priority',
              render: (r) => (
                <StatusBadge
                  status={r.priority?.[0]?.toUpperCase() + r.priority?.slice(1)}
                />
              )
            },
            {
              key: 'citizen',
              header: 'Citizen',
              render: (r) => r.citizen?.name || 'Unknown'
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />
            },
          ]}
        />
      ) : (
        <EmptyState title="No reports match" text="Clear the search or status filter." />
      )}
    </>
  );
}

export function AdminUsers() {
  const { token } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);

  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    area: ''
  });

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

  function handleStaffChange(e) {
    const { name, value } = e.target;

    setStaffForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  async function handleCreateStaff(e) {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!staffForm.name.trim() || !staffForm.email.trim() || !staffForm.password) {
      setError('Name, email and password are required.');
      return;
    }

    if (staffForm.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    try {
      setCreating(true);

      const response = await createStaff(
        {
          name: staffForm.name.trim(),
          email: staffForm.email.trim(),
          password: staffForm.password,
          phone: staffForm.phone.trim(),
          area: staffForm.area.trim()
        },
        token
      );

      if (response.user) {
        setUsers((current) => [response.user, ...current]);
      }

      setStaffForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        area: ''
      });

      setSuccess(response.message || 'Staff account created successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to create staff account.');
    } finally {
      setCreating(false);
    }
  }

  async function toggleUser(id, isActive) {
    setError('');
    setSuccess('');

    try {
      await updateUserStatus(id, isActive, token);

      setUsers((current) =>
        current.map((user) =>
          user._id === id || user.id === id
            ? { ...user, isActive }
            : user
        )
      );
    } catch (requestError) {
      setError(requestError.message || 'Unable to update user.');
    }
  }

  return (
    <>
      <DashTitle title="User Management" subtitle="Manage citizens and collection staff." />

      <Panel title="Create Collection Staff">
        <form onSubmit={handleCreateStaff} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="staff-name" className="mb-1 block text-sm font-medium">
              Full Name *
            </label>
            <input
              id="staff-name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={staffForm.name}
              onChange={handleStaffChange}
              placeholder="Enter staff name"
              className="input w-full"
            />
          </div>

          <div>
            <label htmlFor="staff-email" className="mb-1 block text-sm font-medium">
              Email Address *
            </label>
            <input
              id="staff-email"
              name="email"
              type="email"
              required
              value={staffForm.email}
              onChange={handleStaffChange}
              placeholder="staff@example.com"
              className="input w-full"
            />
          </div>

          <div>
            <label htmlFor="staff-password" className="mb-1 block text-sm font-medium">
              Password *
            </label>
            <input
              id="staff-password"
              name="password"
              type="password"
              required
              minLength={8}
              value={staffForm.password}
              onChange={handleStaffChange}
              placeholder="Minimum 8 characters"
              className="input w-full"
            />
          </div>

          <div>
            <label htmlFor="staff-phone" className="mb-1 block text-sm font-medium">
              Phone Number
            </label>
            <input
              id="staff-phone"
              name="phone"
              type="tel"
              maxLength={30}
              value={staffForm.phone}
              onChange={handleStaffChange}
              placeholder="Enter phone number"
              className="input w-full"
            />
          </div>

          <div>
            <label htmlFor="staff-area" className="mb-1 block text-sm font-medium">
              Assigned Area
            </label>
            <input
              id="staff-area"
              name="area"
              type="text"
              maxLength={120}
              value={staffForm.area}
              onChange={handleStaffChange}
              placeholder="Enter collection area"
              className="input w-full"
            />
          </div>

          <div className="flex items-end">
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating Staff...' : 'Create Staff Account'}
            </Button>
          </div>
        </form>
      </Panel>

      {success && (
        <div className="mt-4">
          <Alert type="success">{success}</Alert>
        </div>
      )}

      {error && (
        <div className="mt-4">
          <Alert type="error" title="Operation failed">{error}</Alert>
        </div>
      )}

      <div className="mt-6">
        <h3 className="mb-3 text-lg font-semibold text-heading">All Users</h3>

        {loading && <Alert type="info">Loading users...</Alert>}

        <input
          type="search"
          aria-label="Search users"
          placeholder="Search users..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="input mb-4 sm:max-w-xs"
        />

        {users.length ? (
          <DataTable
            rowKey="_id"
            rows={users}
            columns={[
              { key: 'name', header: 'Name' },
              { key: 'email', header: 'Email' },
              { key: 'role', header: 'Role' },
              {
                key: 'isActive',
                header: 'Status',
                render: (u) => (
                  <StatusBadge status={u.isActive ? 'Active' : 'Inactive'} />
                )
              },
              {
                key: 'a',
                header: 'Action',
                render: (u) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleUser(u._id || u.id, !u.isActive)}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                )
              },
            ]}
          />
        ) : (
          !loading && <EmptyState title="No users found" />
        )}
      </div>
    </>
  );
}

export function AdminSchedules() {
  return (
    <>
      <DashTitle title="Collection Schedule Management" />
      <Alert type="info" title="Schedule management unavailable">
        No schedule model or schedule API is implemented.
      </Alert>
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
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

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

  async function updateStatus(id, status) {
    setError('');
    setSuccess('');
    setBusyId(id);

    try {
      const response = await updateComplaintStatus(
        id,
        status,
        `Complaint status updated to ${status} by admin`,
        token
      );

      setReports((current) =>
        current.map((report) =>
          report._id === id
            ? { ...report, ...(response.complaint || {}), status }
            : report
        )
      );

      setSuccess(`Complaint status updated to ${status}.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update complaint status.');
    } finally {
      setBusyId('');
    }
  }

  async function assign(id, staffId) {
    if (!staffId) return;

    setError('');
    setSuccess('');
    setBusyId(id);

    try {
      const response = await assignComplaint(id, staffId, token);

      setReports((current) =>
        current.map((report) =>
          report._id === id
            ? { ...report, ...(response.complaint || {}), status: 'assigned' }
            : report
        )
      );

      setSuccess('Complaint assigned successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to assign complaint.');
    } finally {
      setBusyId('');
    }
  }

  async function verifyCompletion(id, decision) {
    setError('');
    setSuccess('');

    if (decision === 'reject' && !rejectionReason.trim()) {
      setError('A rejection reason is required.');
      return;
    }

    setBusyId(id);
    try {
      const response = await verifyCollectionCompletion(
        id,
        decision,
        decision === 'reject' ? rejectionReason.trim() : '',
        token
      );

      setReports((current) =>
        current.map((report) =>
          report._id === id
            ? { ...report, ...(response.complaint || {}) }
            : report
        )
      );
      setSuccess(decision === 'approve'
        ? 'Collection completion approved.'
        : 'Collection completion rejected and reopened.');
      setRejectingId('');
      setRejectionReason('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to verify collection completion.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <>
      <DashTitle
        title="Staff Assignment"
        subtitle="Verify complaints and assign verified complaints to collection staff."
      />

      {loading && <Alert type="info">Loading complaints and staff...</Alert>}

      {error && (
        <Alert type="error" title="Operation failed">
          {error}
        </Alert>
      )}

      {success && <Alert type="success">{success}</Alert>}

      {!loading && reports.length > 0 && (
        <div className="mb-4 rounded-lg border border-line bg-surface p-4 text-sm">
          <p className="font-semibold text-heading">Assignment workflow</p>
          <p className="mt-1 text-slate-600">
            Pending complaints must be verified before they can be assigned.
            Resolved and rejected complaints cannot be assigned.
          </p>
        </div>
      )}

      {reports.length ? (
        <DataTable
          rowKey="_id"
          rows={reports}
          columns={[
            {
              key: '_id',
              header: 'Complaint ID',
              render: (r) => (
                <span className="font-medium">{r._id}</span>
              )
            },
            {
              key: 'address',
              header: 'Address',
              render: (r) => r.location?.address || 'Not provided'
            },
            {
              key: 'status',
              header: 'Current Status',
              render: (r) => <StatusBadge status={r.status} />
            },
            {
              key: 'verification',
              header: 'Verify / Reject',
              render: (r) => (
                r.status === 'pending' ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={busyId === r._id}
                      onClick={() => updateStatus(r._id, 'verified')}
                    >
                      {busyId === r._id ? 'Updating...' : 'Verify'}
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busyId === r._id}
                      onClick={() => updateStatus(r._id, 'rejected')}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="text-sm text-slate-500">
                    {r.status === 'verified' ? 'Verified' : 'Not available'}
                  </span>
                )
              )
            },
            {
              key: 'staff',
              header: 'Assigned to',
              render: (r) => (
                <select
                  aria-label={`Assign staff for complaint ${r._id}`}
                  className="input !w-auto !py-1.5"
                  value={r.assignedTo?._id || r.assignedTo || ''}
                  disabled={r.status !== 'verified' || busyId === r._id}
                  onChange={(e) => assign(r._id, e.target.value)}
                >
                  <option value="">
                    {r.status === 'verified' ? 'Select staff' : 'Verify first'}
                  </option>

                  {staff
                    .filter((member) => member.isActive !== false)
                    .map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                </select>
              )
            },
          ]}
        />
      ) : !loading ? (
        <EmptyState title="No complaints available" />
      ) : null}

      {!loading && (
        <div className="mt-8">
          <h2 className="mb-4 text-xl font-bold text-heading">Collection Completion Verification</h2>
          {reports.filter((report) => report.collectionVerification?.status === 'pending').length ? (
            <div className="grid gap-4">
              {reports.filter((report) => report.collectionVerification?.status === 'pending').map((report) => (
                <Panel key={report._id} title={`Complaint ${report._id}`}>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2 text-sm">
                      <p><span className="font-semibold">Waste type:</span> {report.wasteType}</p>
                      <p><span className="font-semibold">Address:</span> {report.location?.address || 'Not provided'}</p>
                      <p><span className="font-semibold">Resolved at:</span> {report.resolvedAt ? new Date(report.resolvedAt).toLocaleString() : 'Not recorded'}</p>
                      {report.assignment?.history?.length ? (
                        <ul className="space-y-1 text-xs text-slate-600">
                          {report.assignment.history.slice().reverse().map((entry, index) => (
                            <li key={entry._id || index}>
                              <span className="font-semibold">{entry.action.replaceAll('_', ' ')}</span>
                              {entry.note ? ` — ${entry.note}` : ''}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(report.collectionPhotos || []).map((photo) => (
                        <div key={photo._id} className="rounded-lg border border-line p-2">
                          <p className="mb-2 text-xs font-semibold capitalize">{photo.kind} photo</p>
                          <SecureCollectionPhoto
                            complaintId={report._id}
                            photo={photo}
                            alt={`${photo.kind} collection evidence`}
                            className="h-44 w-full rounded-md object-contain"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  {rejectingId === report._id ? (
                    <div className="mt-4 max-w-xl space-y-2">
                      <label className="block text-sm font-semibold">Completion rejection reason</label>
                      <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        maxLength={500}
                        className="input min-h-24 w-full"
                        placeholder="Explain why collection completion is rejected"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" disabled={busyId === report._id} onClick={() => verifyCompletion(report._id, 'reject')}>
                          Submit rejection
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => { setRejectingId(''); setRejectionReason(''); }}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" disabled={busyId === report._id} onClick={() => verifyCompletion(report._id, 'approve')}>
                        Approve completion
                      </Button>
                      <Button size="sm" variant="ghost" disabled={busyId === report._id} onClick={() => setRejectingId(report._id)}>
                        Reject completion
                      </Button>
                    </div>
                  )}
                </Panel>
              ))}
            </div>
          ) : (
            <EmptyState title="No collection completions awaiting verification" />
          )}
        </div>
      )}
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
    return () => { active = false; };
  }, [token]);

  const byStatus =
    analytics?.byStatus.map((item) => ({
      label: item._id,
      value: item.value
    })) || [];

  const byType =
    analytics?.byWasteType.map((item) => ({
      label: item._id,
      value: item.value
    })) || [];

  return (
    <>
      <DashTitle title="Reports and Charts" subtitle="MongoDB complaint aggregates." />

      {loading && <Alert type="info">Loading analytics...</Alert>}
      {error && <Alert type="error" title="Unable to load analytics">{error}</Alert>}

      {!loading && analytics?.total === 0 ? (
        <EmptyState
          title="No complaint analytics"
          text="Analytics will appear after complaints are submitted."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Complaints by status">
            {byStatus.length ? (
              <BarChart data={byStatus} label="Complaints by status" />
            ) : (
              <EmptyState title="No status data" />
            )}
          </Panel>

          <Panel title="Complaints by waste type">
            {byType.length ? (
              <BarChart data={byType} label="Complaints by waste type" />
            ) : (
              <EmptyState title="No waste-type data" />
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

export function AdminInsights() {
  return (
    <>
      <DashTitle title="AI Insights" />
      <Panel>
        <Alert type="info" title="Placeholder: not implemented">
          AI-assisted insights (for example hotspot detection and waste-type suggestions)
          are planned for a later step. No AI model or API is connected, and no results
          are generated here.
        </Alert>
      </Panel>
    </>
  );
}

export function AdminSettings() {
  return (
    <>
      <DashTitle title="Settings" />
      <Alert type="info" title="Settings unavailable">
        No organization settings model or persistence API is implemented.
      </Alert>
      <EmptyState title="No settings available" />
    </>
  );
}