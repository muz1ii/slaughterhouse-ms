// Small fetch wrapper. In production the host forwards /api to the backend (see vercel.json).
const BASE = import.meta.env.VITE_API_URL || '';

const store = () => (localStorage.getItem('token') ? localStorage : sessionStorage);
export const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');
export const setToken = (t, remember) => {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem('token', t);
};
export const clearToken = () => { localStorage.removeItem('token'); sessionStorage.removeItem('token'); };

// records saved by the first version were HTML-escaped; show them as normal text
const plain = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[c]));

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + '/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(getToken() && { Authorization: 'Bearer ' + getToken() }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection.', 0);
  }
  const data = await res.text().then(t => JSON.parse(t || '{}', (k, v) => (typeof v === 'string' ? plain(v) : v))).catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('auth:expired'));
    throw new ApiError(data.error || 'Something went wrong', res.status);
  }
  return data;
}
