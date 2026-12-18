import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken } from './api.js';
import { clearCache } from './data.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const saved = () => { try { return JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user')); } catch { return null; } };

export function AuthProvider({ children }) {
  // show the app immediately from the saved profile, then confirm with the server in the background
  const [user, setUser] = useState(() => (getToken() ? saved() : null));
  const [checking, setChecking] = useState(() => !!getToken() && !saved());

  const logout = useCallback(() => {
    clearToken(); localStorage.removeItem('user'); sessionStorage.removeItem('user');
    clearCache(); setUser(null); setChecking(false);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me').then(r => setUser(r.user)).catch(() => {}).finally(() => setChecking(false));
  }, []);
  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  const login = useCallback(async (username, password, remember) => {
    const r = await api('/auth/login', { method: 'POST', body: { username, password } });
    setToken(r.token, remember);
    (remember ? localStorage : sessionStorage).setItem('user', JSON.stringify(r.user));
    setUser(r.user);
  }, []);

  const value = useMemo(() => ({ user, checking, login, logout }), [user, checking, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const isManager = u => u && (u.role === 'ADMIN' || u.role === 'MANAGER');
export const roleLabel = r => ({ ADMIN: 'Administrator', MANAGER: 'Manager', STAFF: 'Cashier' }[r] || r);
