const API_BASE = '/api/v1';

// Core fetch wrapper with credentials and automatic 401 token refresh
export async function apiRequest(path, options = {}, retry = true) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  });

  // Attempt one silent refresh on 401 before failing
  if (response.status === 401 && retry && !path.startsWith('/users/login') && !path.startsWith('/users/refresh-token')) {
    const refreshRes = await fetch(`${API_BASE}/users/refresh-token`, {
      method: 'POST',
      credentials: 'include'
    });
    if (refreshRes.ok) {
      return apiRequest(path, options, false);
    }
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const err = new Error(payload?.message || `Request failed (${response.status})`);
    err.statusCode = response.status;
    err.errors = payload?.errors || [];
    throw err;
  }

  return payload?.data;
}

export const authApi = {
  register: (body) => apiRequest('/users/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => apiRequest('/users/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => apiRequest('/users/logout', { method: 'POST' }),
  me: () => apiRequest('/users/me')
};

export const videoApi = {
  submit: (body) => apiRequest('/videos', { method: 'POST', body: JSON.stringify(body) }),
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/videos${qs ? `?${qs}` : ''}`);
  },
  getDetails: (videoId) => apiRequest(`/videos/${videoId}`),
  getStatus: (videoId) => apiRequest(`/videos/${videoId}/status`),
  retry: (videoId) => apiRequest(`/videos/${videoId}/retry`, { method: 'POST' }),
  remove: (videoId) => apiRequest(`/videos/${videoId}`, { method: 'DELETE' }),
  downloadClip: (videoId, clipId) => apiRequest(`/videos/${videoId}/clips/${clipId}/download`),
  deleteClip: (videoId, clipId) => apiRequest(`/videos/${videoId}/clips/${clipId}`, { method: 'DELETE' })
};
