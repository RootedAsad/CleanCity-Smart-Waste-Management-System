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
  verifyCollectionCompletion,
  getTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  addTeamMember,
  removeTeamMember,
  updateTeamLeader,
  getTeamWorkload,
  assignComplaintToTeam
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
  const [teams, setTeams] = useState([]);
  const [assignmentMode, setAssignmentMode] = useState('staff');
  const [teamId, setTeamId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState('');
  const [selectedVerificationId, setSelectedVerificationId] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [complaintsResponse, staffResponse, teamsResponse] = await Promise.all([
          getAllComplaints(token),
          getUsers(token, { role: 'collection_staff' }),
          getTeams(token)
        ]);

        if (active) {
          setReports(complaintsResponse.complaints || []);
          setStaff(staffResponse.users || []);
          setTeams(teamsResponse.teams || []);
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

  async function assignTeam(id, selectedTeamId) {
    if (!selectedTeamId) return;
    setError('');
    setSuccess('');
    setBusyId(id);
    try {
      const response = await assignComplaintToTeam(id, selectedTeamId, token);
      setReports((current) =>
        current.map((report) =>
          report._id === id
            ? { ...report, ...(response.complaint || {}), status: 'assigned' }
            : report
        )
      );
      setSuccess('Complaint assigned to team successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to assign complaint to team.');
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
      setSelectedVerificationId('');
      setRejectingId('');
      setRejectionReason('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to verify collection completion.');
    } finally {
      setBusyId('');
    }
  }

  const pendingVerifications = reports.filter(
    (report) => report.collectionVerification?.status === 'pending'
  );
  const selectedVerification = pendingVerifications.find(
    (report) => report._id === selectedVerificationId
  );
  const selectedStaffId = selectedVerification && (
    selectedVerification.assignedTo
    || selectedVerification.assignment?.staff
    || selectedVerification.assignment?.claimedBy
  );
  const selectedStaff = staff.find(
    (member) => member._id === (selectedStaffId?._id || selectedStaffId)
  );
  const selectedTeamId = selectedVerification && (
    selectedVerification.assignedTeam || selectedVerification.assignment?.team
  );
  const selectedTeam = teams.find(
    (team) => team._id === (selectedTeamId?._id || selectedTeamId)
  );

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
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label className="mb-1 block text-xs font-semibold">Assignment type</label>
              <select className="input" value={assignmentMode} onChange={e => setAssignmentMode(e.target.value)}>
                <option value="staff">Individual staff</option>
                <option value="team">Collection team</option>
              </select>
            </div>
            {assignmentMode === 'team' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Active team</label>
                <select className="input" value={teamId} onChange={e => setTeamId(e.target.value)}>
                  <option value="">Select team</option>
                  {teams.filter(team => team.isActive).map(team => (
                    <option key={team._id} value={team._id}>{team.name} — {team.area}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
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
              render: (r) => assignmentMode === 'team' ? (
                <select
                  aria-label={`Assign team for complaint ${r._id}`}
                  className="input !w-auto !py-1.5"
                  value={r.assignment?.assignmentType === 'team' ? r.assignment.team || '' : teamId}
                  disabled={r.status !== 'verified' || busyId === r._id}
                  onChange={(e) => {
                    setTeamId(e.target.value);
                    if (e.target.value) assignTeam(r._id, e.target.value);
                  }}
                >
                  <option value="">Select team</option>
                  {teams.filter(team => team.isActive).map(team => (
                    <option key={team._id} value={team._id}>{team.name}</option>
                  ))}
                </select>
              ) : (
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
          {pendingVerifications.length ? (
            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3">Complaint ID</th>
                    <th scope="col" className="px-4 py-3">Waste type</th>
                    <th scope="col" className="px-4 py-3">Address</th>
                    <th scope="col" className="px-4 py-3">Resolved date</th>
                    <th scope="col" className="px-4 py-3">Verification status</th>
                    <th scope="col" className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pendingVerifications.map((report) => (
                    <tr
                      key={report._id}
                      role="button"
                      tabIndex={0}
                      aria-current={selectedVerificationId === report._id ? 'true' : undefined}
                      onClick={() => setSelectedVerificationId(report._id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedVerificationId(report._id);
                        }
                      }}
                      className={`cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${
                        selectedVerificationId === report._id ? 'bg-brand-light' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-4 py-3 font-medium text-heading">{report._id}</td>
                      <td className="px-4 py-3">{report.wasteType}</td>
                      <td className="px-4 py-3">{report.location?.address || 'Not provided'}</td>
                      <td className="px-4 py-3">
                        {report.resolvedAt ? new Date(report.resolvedAt).toLocaleString() : 'Not recorded'}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={report.collectionVerification.status} /></td>
                      <td className="px-4 py-3 font-semibold text-brand">View Details</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No collection completions awaiting verification" />
          )}

          {selectedVerification ? (
            <Panel title={`Complaint ${selectedVerification._id}`} className="mt-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2 text-sm">
                  <p><span className="font-semibold">Complaint ID:</span> {selectedVerification._id}</p>
                  <p><span className="font-semibold">Waste type:</span> {selectedVerification.wasteType}</p>
                  <p><span className="font-semibold">Address:</span> {selectedVerification.location?.address || 'Not provided'}</p>
                  <p><span className="font-semibold">Description:</span> {selectedVerification.description || 'Not provided'}</p>
                  <p><span className="font-semibold">Resolved date:</span> {selectedVerification.resolvedAt ? new Date(selectedVerification.resolvedAt).toLocaleString() : 'Not recorded'}</p>
                  <p>
                    <span className="font-semibold">Responsible staff:</span>{' '}
                    {selectedStaff?.name || selectedStaffId?.name || 'Not assigned'}
                  </p>
                  {selectedTeamId && (
                    <p>
                      <span className="font-semibold">Assigned team:</span>{' '}
                      {selectedTeam?.name || selectedTeamId?.name || 'Team assignment'}
                    </p>
                  )}
                  {selectedVerification.assignment?.history?.length ? (
                    <div>
                      <p className="font-semibold">Assignment history:</p>
                      <ul className="mt-1 space-y-1 text-xs text-slate-600">
                        {selectedVerification.assignment.history.slice().reverse().map((entry, index) => (
                          <li key={entry._id || index}>
                            <span className="font-semibold">{entry.action.replaceAll('_', ' ')}</span>
                            {entry.note ? ` — ${entry.note}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p><span className="font-semibold">Assignment history:</span> No assignment history recorded.</p>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(selectedVerification.collectionPhotos || []).map((photo) => (
                    <div key={photo._id} className="rounded-lg border border-line p-2">
                      <p className="mb-2 text-xs font-semibold capitalize">{photo.kind} photo</p>
                      <SecureCollectionPhoto
                        complaintId={selectedVerification._id}
                        photo={photo}
                        alt={`${photo.kind} collection evidence`}
                        className="h-44 w-full rounded-md object-contain"
                      />
                    </div>
                  ))}
                </div>
              </div>
              {rejectingId === selectedVerification._id ? (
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
                    <Button size="sm" disabled={busyId === selectedVerification._id} onClick={() => verifyCompletion(selectedVerification._id, 'reject')}>
                      Submit rejection
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setRejectingId(''); setRejectionReason(''); }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" disabled={busyId === selectedVerification._id} onClick={() => verifyCompletion(selectedVerification._id, 'approve')}>
                    Approve completion
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busyId === selectedVerification._id} onClick={() => setRejectingId(selectedVerification._id)}>
                    Reject completion
                  </Button>
                </div>
              )}
            </Panel>
          ) : (
            <p className="mt-4 rounded-lg border border-line bg-surface p-4 text-sm text-slate-600">
              Select a complaint to view completion details.
            </p>
          )}
        </div>
      )}
    </>
  );
}

export function AdminTeams() {
  const { token } = useAuth();
  const [teams, setTeams] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [workload, setWorkload] = useState(null);
  const [memberWorkload, setMemberWorkload] = useState([]);
  const [staffId, setStaffId] = useState('');
  const [form, setForm] = useState({ name: '', description: '', area: '', isActive: true });
  const [editing, setEditing] = useState(false);

  async function loadTeams() {
    setLoading(true);
    setError('');
    try {
      const [teamsResponse, staffResponse] = await Promise.all([
        getTeams(token),
        getUsers(token, { role: 'collection_staff' })
      ]);
      const nextTeams = teamsResponse.teams || [];
      setTeams(nextTeams);
      setStaff(staffResponse.users || []);
      if (!selectedId && nextTeams.length) setSelectedId(nextTeams[0]._id);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load teams.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadTeams();
  }, [token]);

  useEffect(() => {
    const team = teams.find(item => item._id === selectedId);
    if (!team) {
      setEditing(false);
      setWorkload(null);
      setMemberWorkload([]);
      return;
    }
    setForm({
      name: team.name || '',
      description: team.description || '',
      area: team.area || '',
      isActive: team.isActive !== false
    });
    setEditing(true);
    getTeamWorkload(team._id, token)
      .then(response => {
        setWorkload(response.workload);
        setMemberWorkload(response.memberWorkload || []);
      })
      .catch(requestError => setError(requestError.message || 'Unable to load team workload.'));
  }, [selectedId, teams, token]);

  function resetForm() {
    setSelectedId('');
    setEditing(false);
    setForm({ name: '', description: '', area: '', isActive: true });
  }

  async function saveTeam(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!form.name.trim() || !form.area.trim()) {
      setError('Team name and operational area are required.');
      return;
    }
    setBusy(true);
    try {
      if (editing && selectedId) {
        const response = await updateTeam(selectedId, form, token);
        setTeams(current => current.map(team => team._id === selectedId ? response.team : team));
        setSuccess('Team updated successfully.');
      } else {
        const response = await createTeam(form, token);
        setTeams(current => [response.team, ...current]);
        setSelectedId(response.team._id);
        setSuccess('Team created successfully.');
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to save team.');
    } finally {
      setBusy(false);
    }
  }

  async function changeTeamStatus(team, isActive) {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const response = await updateTeam(team._id, { isActive }, token);
      setTeams(current => current.map(item => item._id === team._id ? response.team : item));
      setForm(current => ({ ...current, isActive }));
      setSuccess(isActive ? 'Team activated.' : 'Team deactivated.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to change team status.');
    } finally {
      setBusy(false);
    }
  }

  async function removeTeam() {
    if (!selectedId) return;
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await deleteTeam(selectedId, token);
      setTeams(current => current.filter(team => team._id !== selectedId));
      resetForm();
      setSuccess('Team deleted successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete team.');
    } finally {
      setBusy(false);
    }
  }

  async function addMember() {
    if (!selectedId || !staffId) return;
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const response = await addTeamMember(selectedId, staffId, token);
      setTeams(current => current.map(team => team._id === selectedId ? response.team : team));
      setStaffId('');
      setSuccess('Team member added successfully.');
      await loadTeams();
    } catch (requestError) {
      setError(requestError.message || 'Unable to add team member.');
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(memberId) {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const response = await removeTeamMember(selectedId, memberId, token);
      setTeams(current => current.map(team => team._id === selectedId ? response.team : team));
      setSuccess('Team member removed successfully.');
      await loadTeams();
    } catch (requestError) {
      setError(requestError.message || 'Unable to remove team member.');
    } finally {
      setBusy(false);
    }
  }

  async function changeLeader(leaderId) {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const response = await updateTeamLeader(selectedId, leaderId || null, token);
      setTeams(current => current.map(team => team._id === selectedId ? response.team : team));
      setSuccess(leaderId ? 'Team leader updated successfully.' : 'Team leader removed.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update team leader.');
    } finally {
      setBusy(false);
    }
  }

  const selectedTeam = teams.find(team => team._id === selectedId);

  return (
    <>
      <DashTitle title="Team Management" subtitle="Create and manage collection teams." />
      {loading && <Alert type="info">Loading teams...</Alert>}
      {error && <Alert type="error" title="Team operation failed">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Teams" className="lg:col-span-1">
          <Button size="sm" onClick={resetForm} className="mb-4">Create team</Button>
          {teams.length ? (
            <div className="space-y-2">
              {teams.map(team => (
                <button
                  key={team._id}
                  type="button"
                  onClick={() => setSelectedId(team._id)}
                  className={`w-full rounded-lg border p-3 text-left ${selectedId === team._id ? 'border-brand bg-brand-light' : 'border-line bg-surface'}`}
                >
                  <p className="font-semibold text-heading">{team.name}</p>
                  <p className="mt-1 text-xs text-slate-600">{team.area}</p>
                  <StatusBadge status={team.isActive ? 'Active' : 'Inactive'} />
                </button>
              ))}
            </div>
          ) : !loading ? <EmptyState title="No teams created" /> : null}
        </Panel>

        <div className="space-y-6 lg:col-span-2">
          <Panel title={editing ? 'Edit team' : 'Create team'}>
            <form onSubmit={saveTeam} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Team name *</label>
                <input className="input w-full" value={form.name} maxLength={100} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Operational area *</label>
                <input className="input w-full" value={form.area} maxLength={120} onChange={e => setForm(current => ({ ...current, area: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Description</label>
                <textarea className="input min-h-24 w-full" value={form.description} maxLength={1000} onChange={e => setForm(current => ({ ...current, description: e.target.value }))} />
              </div>
              {editing && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.isActive} onChange={e => changeTeamStatus(selectedTeam, e.target.checked)} />
                  Team active
                </label>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <Button type="submit" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Create team'}</Button>
                {editing && <Button type="button" variant="ghost" disabled={busy} onClick={removeTeam}>Delete team</Button>}
              </div>
            </form>
          </Panel>

          {selectedTeam && (
            <>
              <Panel title="Team members">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                  <select className="input sm:max-w-xs" value={staffId} onChange={e => setStaffId(e.target.value)}>
                    <option value="">Select active staff</option>
                    {staff.filter(member => member.isActive !== false).map(member => (
                      <option key={member._id} value={member._id}>{member.name}</option>
                    ))}
                  </select>
                  <Button size="sm" disabled={busy || !staffId} onClick={addMember}>Add member</Button>
                </div>

                {selectedTeam.members?.length ? (
                  <div className="space-y-2">
                    {selectedTeam.members.map(member => (
                      <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-3">
                        <div>
                          <p className="font-semibold text-heading">{member.name}</p>
                          <p className="text-xs text-slate-600">{member.email}{selectedTeam.leader?._id === member._id ? ' — Team leader' : ''}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => changeLeader(selectedTeam.leader?._id === member._id ? null : member._id)}>
                            {selectedTeam.leader?._id === member._id ? 'Remove leader' : 'Make leader'}
                          </Button>
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => removeMember(member._id)}>Remove</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState title="No team members" />}
              </Panel>

              {workload && (
                <Panel title="Team workload">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard label="Total assigned" value={workload.totalAssigned} />
                    <StatCard label="Pending" value={workload.pending} tone="amber" />
                    <StatCard label="In progress" value={workload.inProgress} tone="slate" />
                    <StatCard label="Verified" value={workload.verified} tone="teal" />
                  </div>
                  {memberWorkload.length > 0 && (
                    <div className="mt-4">
                      {memberWorkload.map(item => (
                        <p key={item.staffId} className="text-sm text-slate-600">
                          Staff {item.staffId}: {item.total} total, {item.inProgress} in progress, {item.verified} verified
                        </p>
                      ))}
                    </div>
                  )}
                </Panel>
              )}
            </>
          )}
        </div>
      </div>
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