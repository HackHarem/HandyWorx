const API = '/api';

function getToken() {
  try {
    const raw = localStorage.getItem('handyworx_user');
    return raw ? JSON.parse(raw).token : null;
  } catch {
    return null;
  }
}

export async function api(url, opts = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...opts.headers };
  if (token) headers.Authorization = 'Bearer ' + token;
  let res;
  try {
    res = await fetch(API + url, { ...opts, headers });
  } catch (err) {
    throw new Error('Cannot reach server. Is the backend running? Start it with: npm run dev (from project root) or cd backend && npm run dev');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error || (res.status >= 500 ? 'Server error. Check the backend terminal for details.' : 'Request failed (' + res.status + ')');
    throw new Error(msg);
  }
  return data;
}

export const auth = {
  login: (email, password) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (body) => api('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
};

export const users = {
  list: () => api('/users'),
  get: (id) => api('/users/' + id),
  create: (body) => api('/users', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => api('/users/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => api('/users/' + id, { method: 'DELETE' }),
};

export const services = {
  publicList: () => api('/services/public'),
  publicProviders: () => api('/services/public/providers'),
  myList: () => api('/services/my'),
  myCreate: (body) => api('/services/my', { method: 'POST', body: JSON.stringify(body) }),
  myUpdate: (id, body) => api('/services/my/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  myDelete: (id) => api('/services/my/' + id, { method: 'DELETE' }),
  adminList: () => api('/services/admin'),
  adminUpdate: (id, body) => api('/services/admin/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  adminDelete: (id) => api('/services/admin/' + id, { method: 'DELETE' }),
};

export const complaints = {
  submit: (body) => api('/complaints', { method: 'POST', body: JSON.stringify(body) }),
  list: () => api('/complaints'),
  updateStatus: (id, status) => api('/complaints/' + id, { method: 'PUT', body: JSON.stringify({ status }) }),
};

export const profile = {
  get: () => api('/profile'),
  update: (body) => api('/profile', { method: 'PUT', body: JSON.stringify(body) }),
  deleteSelf: () => api('/profile', { method: 'DELETE' }),
  uploadAvatar: (formData) => {
    const token = getToken();
    return fetch('/api/profile/avatar', {
      method: 'POST',
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      body: formData,
    }).then((r) => (r.ok ? r.json() : r.json().then((d) => { throw new Error(d.error || 'Upload failed'); })));
  },
  uploadWorkPhoto: (formData) => {
    const token = getToken();
    return fetch('/api/profile/works', {
      method: 'POST',
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      body: formData,
    }).then((r) => (r.ok ? r.json() : r.json().then((d) => { throw new Error(d.error || 'Upload failed'); })));
  },
  deleteWorkPhoto: (filename) => api('/profile/works/' + encodeURIComponent(filename), { method: 'DELETE' }),
};
