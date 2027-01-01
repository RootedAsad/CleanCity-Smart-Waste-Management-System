import { useEffect, useState } from 'react';
import { MapPin, User } from 'lucide-react';
import { DashTitle } from '../../components/dashboard/DashboardLayout.jsx';
import { Panel } from '../../components/ui/Cards.jsx';
import { StatusBadge, EmptyState, Alert } from '../../components/ui/Feedback.jsx';
import { Select } from '../../components/ui/Fields.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getAssignedComplaints,
  updateComplaintStatus,
  acceptComplaintAssignment,
  rejectComplaintAssignment,
  uploadCollectionPhoto,
  deleteCollectionPhoto
} from '../../services/api.js';
import SecureComplaintImage from '../../components/ui/SecureComplaintImage.jsx';
import SecureCollectionPhoto from '../../components/ui/SecureCollectionPhoto.jsx';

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
          collectionPhotos: complaint.collectionPhotos || [],
          collectionVerification: complaint.collectionVerification || { status: 'not_required' },
          assignment: complaint.assignment || null,
          resolvedAt: complaint.resolvedAt || null,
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
  const [messageType, setMessageType] = useState('info');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState('');

  async function changeStatus(id, status) {
    setBusyId(id);
    setMessage('');
    try {
      await updateComplaintStatus(id, status, '', token);
      setMessageType('success');
      setMessage(status === 'in_progress'
        ? 'Collection started successfully.'
        : 'Collection resolved and sent for admin verification.');
      window.location.reload();
    } catch (requestError) {
      setMessageType('error');
      setMessage(requestError.message || 'Unable to update complaint status.');
    } finally {
      setBusyId('');
    }
  }

  async function accept(id) {
    setBusyId(id);
    setMessage('');
    try {
      await acceptComplaintAssignment(id, token);
      setMessageType('success');
      setMessage('Assignment accepted.');
      window.location.reload();
    } catch (requestError) {
      setMessageType('error');
      setMessage(requestError.message || 'Unable to accept assignment.');
    } finally {
      setBusyId('');
    }
  }

  async function reject(id) {
    if (!rejectReason.trim()) {
      setMessageType('error');
      setMessage('A rejection reason is required.');
      return;
    }
    setBusyId(id);
    setMessage('');
    try {
      await rejectComplaintAssignment(id, rejectReason.trim(), token);
      setMessageType('success');
      setMessage('Assignment rejected.');
      setRejectingId('');
      setRejectReason('');
      window.location.reload();
    } catch (requestError) {
      setMessageType('error');
      setMessage(requestError.message || 'Unable to reject assignment.');
    } finally {
      setBusyId('');
    }
  }
  return (
    <>
      <DashTitle title="Assigned Collections" />
      {loading && <Alert type="info">Loading assigned complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load assignments">{error}</Alert>}
      {message && <Alert type={messageType}>{message}</Alert>}
      {mine.length === 0 && !loading ? <EmptyState title="No assigned collections" /> : null}
      {mine.length ? <DataTable rowKey="id" rows={mine} columns={[
        { key: 'id', header: 'ID' }, { key: 'type', header: 'Type' }, { key: 'address', header: 'Location' },
        { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
        { key: 'status', header: 'Assignment / status', render: (r) => (
          <div className="space-y-2">
            {r.assignment?.status === 'pending' && r.status === 'assigned' ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={busyId === r.id} onClick={() => accept(r.id)}>Accept</Button>
                <Button size="sm" variant="ghost" disabled={busyId === r.id} onClick={() => setRejectingId(r.id)}>Reject</Button>
              </div>
            ) : r.assignment?.status === 'accepted' && r.status === 'assigned' ? (
              <Button size="sm" disabled={busyId === r.id} onClick={() => changeStatus(r.id, 'in_progress')}>
                {busyId === r.id ? 'Starting...' : 'Start'}
              </Button>
            ) : r.status === 'in_progress' ? (
              <Button size="sm" disabled={busyId === r.id} onClick={() => changeStatus(r.id, 'resolved')}>
                {busyId === r.id ? 'Resolving...' : 'Resolve'}
              </Button>
            ) : <StatusBadge status={r.status} />}
            {rejectingId === r.id && (
              <div className="max-w-xs space-y-2 rounded-md border border-line bg-surface p-2">
                <label className="block text-xs font-semibold">Rejection reason</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  maxLength={500}
                  className="input min-h-20 w-full"
                  placeholder="Explain why this assignment is rejected"
                />
                <div className="flex gap-2">
                  <Button size="sm" disabled={busyId === r.id} onClick={() => reject(r.id)}>Submit rejection</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setRejectingId(''); setRejectReason(''); }}>Cancel</Button>
                </div>
              </div>
            )}
          </div>
        ) },
      ]} /> : null}
    </>
  );
}

export function StaffDetails() {
  const { mine, loading, error } = useMyJobs();
  const { token } = useAuth();
  const [id, setId] = useState(mine[0]?.id || '');
  const [photoMessage, setPhotoMessage] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [uploadingKind, setUploadingKind] = useState('');
  const sel = mine.find((r) => r.id === id);

  useEffect(() => {
    if (!id && mine.length > 0) {
      setId(mine[0].id);
    }
  }, [mine, id]);

  async function handlePhotoUpload(kind, event) {
    const file = event.target.files?.[0];
    if (!file || !sel) return;
    setPhotoMessage('');
    setPhotoError('');
    setUploadingKind(kind);
    try {
      await uploadCollectionPhoto(sel.id, kind, file, token);
      setPhotoMessage(`${kind === 'before' ? 'Before' : 'After'}-collection photo uploaded successfully.`);
      window.location.reload();
    } catch (requestError) {
      setPhotoError(requestError.message || 'Unable to upload collection photo.');
    } finally {
      setUploadingKind('');
      event.target.value = '';
    }
  }

  async function handlePhotoDelete(photoId) {
    if (!sel) return;
    setPhotoMessage('');
    setPhotoError('');
    try {
      await deleteCollectionPhoto(sel.id, photoId, token);
      setPhotoMessage('Collection photo deleted successfully.');
      window.location.reload();
    } catch (requestError) {
      setPhotoError(requestError.message || 'Unable to delete collection photo.');
    }
  }
  return (
    <>
      <DashTitle title="Collection Details" />
      {loading && <Alert type="info">Loading assigned complaints...</Alert>}
      {error && <Alert type="error" title="Unable to load assignments">{error}</Alert>}
      {photoMessage && <Alert type="success">{photoMessage}</Alert>}
      {photoError && <Alert type="error">{photoError}</Alert>}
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
              {sel.assignment && (
                <div className="rounded-lg border border-line p-4">
                  <p className="text-sm font-semibold">Assignment status: <StatusBadge status={sel.assignment.status} /></p>
                  {sel.assignment.history?.length ? (
                    <ul className="mt-3 space-y-2 text-xs text-slate-600">
                      {sel.assignment.history.slice().reverse().map((entry, index) => (
                        <li key={entry._id || index}>
                          <span className="font-semibold">{entry.action.replaceAll('_', ' ')}</span>
                          {entry.note ? ` — ${entry.note}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )}
              {['accepted', 'in_progress'].includes(sel.assignment?.status) && sel.status !== 'resolved' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {['before', 'after'].map((kind) => (
                    <div key={kind} className="rounded-lg border border-line p-4">
                      <label className="mb-2 block text-sm font-semibold">
                        {kind === 'before' ? 'Before' : 'After'}-collection photo
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => handlePhotoUpload(kind, event)}
                        disabled={uploadingKind === kind}
                        className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-2 file:text-white"
                      />
                    </div>
                  ))}
                </div>
              )}
              {sel.collectionPhotos?.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {sel.collectionPhotos.map((photo) => (
                    <div key={photo._id} className="rounded-lg border border-line p-3">
                      <p className="mb-2 text-xs font-semibold capitalize">{photo.kind} collection photo</p>
                      <SecureCollectionPhoto
                        complaintId={sel.id}
                        photo={photo}
                        alt={`${photo.kind} collection evidence`}
                        className="h-52 w-full rounded-md object-contain"
                      />
                      {sel.status !== 'resolved' && (
                        <Button size="sm" variant="ghost" className="mt-2" onClick={() => handlePhotoDelete(photo._id)}>
                          Delete photo
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : <p className="text-xs text-slate-500">No collection photos uploaded.</p>}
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
