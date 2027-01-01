
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || `Request failed (${response.status})`);
  }

  return data;
}

export async function loginUser(payload) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
    }),
  });
}

export async function registerUser(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      password: payload.password,
    }),
  });
}

export async function getCurrentUser(token) {
  return apiRequest('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function submitComplaint(payload, token) {
  return apiRequest('/complaints/', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(payload),
  });
}

export async function attachComplaintImage(complaintId, file, token) {
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch(
    `${API_BASE_URL}/complaints/${encodeURIComponent(complaintId)}/images`,
    {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || `Image upload failed (${response.status})`);
  }

  return data;
}

export async function getMyComplaints(token, page = 1, limit = 100) {
  return apiRequest(`/complaints/my?page=${page}&limit=${limit}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getComplaintById(id, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getAllComplaints(token, params = {}) {
  const query = new URLSearchParams();

  if (params.status) query.set('status', params.status);
  if (params.wasteType) query.set('wasteType', params.wasteType);

  query.set('page', String(params.page || 1));
  query.set('limit', String(params.limit || 100));

  return apiRequest(`/complaints/all?${query.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getProfile(token) {
  return apiRequest('/users/profile', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateProfile(payload, token) {
  return apiRequest('/users/profile', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function getUsers(token, params = {}) {
  const query = new URLSearchParams();

  if (params.role) query.set('role', params.role);
  if (params.search) query.set('search', params.search);

  query.set('page', String(params.page || 1));
  query.set('limit', String(params.limit || 100));

  return apiRequest(`/users/?${query.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createStaff(payload, token) {
  return apiRequest('/users/staff', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
}

export async function updateUserStatus(id, isActive, token) {
  return apiRequest(`/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ isActive }),
  });
}

export async function assignComplaint(id, staffId, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/assign`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ staffId }),
  });
}

export async function updateComplaintStatus(id, status, note, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status, note }),
  });
}

export async function getComplaintAssignment(id, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/assignment`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function acceptComplaintAssignment(id, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/assignment/accept`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function rejectComplaintAssignment(id, reason, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/assignment/reject`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason }),
  });
}

export async function uploadCollectionPhoto(id, kind, file, token) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await fetch(
    `${API_BASE_URL}/complaints/${encodeURIComponent(id)}/collection-photos/${encodeURIComponent(kind)}`,
    {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error || `Photo upload failed (${response.status})`);
  }
  return data;
}

export async function deleteCollectionPhoto(id, photoId, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/collection-photos/${encodeURIComponent(photoId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function verifyCollectionCompletion(id, decision, reason, token) {
  return apiRequest(`/complaints/${encodeURIComponent(id)}/verification`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ decision, reason }),
  });
}

export async function getAssignedComplaints(token) {
  return apiRequest('/complaints/assigned', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getComplaintAnalytics(token) {
  return apiRequest('/complaints/analytics', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function trackComplaint(id) {
  return apiRequest(`/complaints/track/${encodeURIComponent(id)}`);
}
