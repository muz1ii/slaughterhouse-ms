import { useAuth, roleLabel } from '../lib/auth.jsx';
import { api, setToken } from '../lib/api.js';
import { refresh } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun, useUI } from '../lib/ui.jsx';
import { Card, Field, PageHead } from '../components/Common.jsx';
import { initials } from '../lib/format.js';

export default function Profile() {
  const { user, logout } = useAuth();
  const { confirm } = useUI();
  const [f, bind, set] = useForm({ current: '', password: '', again: '' });
  const [run, busy] = useRun();
  const mismatch = f.again && f.password !== f.again;

  async function save(e) {
    e.preventDefault();
    if (mismatch) return;
    const r = await run(() => api('/auth/password', { method: 'POST', body: { current: f.current, password: f.password } }), 'Password changed');
    if (r) { if (r.token) setToken(r.token, !!localStorage.getItem('token')); set({ current: '', password: '', again: '' }); }
  }
  async function reset() {
    if (!(await confirm({ title: 'Reset demo data?', message: 'All animals, sales, expenses and customers are replaced by the demo data. User accounts are kept.', action: 'Reset data', danger: true }))) return;
    if (await run(() => api('/reset', { method: 'POST' }), 'Demo data restored')) refresh('/');
  }

  return (
    <>
      <PageHead title="Your account" />
      <div className="grid cols-2">
        <Card>
          <div className="profile-card">
            <span className="avatar">{initials(user.name)}</span>
            <div><h2>{user.name}</h2><p className="muted">{user.username} · {roleLabel(user.role)}</p></div>
          </div>
          <button className="btn mt" onClick={logout}>Sign out</button>
        </Card>
        <Card title="Change password">
          <form className="grid" style={{ gap: 14 }} onSubmit={save}>
            <Field label="Current password"><input type="password" autoComplete="current-password" {...bind('current')} required /></Field>
            <Field label="New password" hint="At least 8 characters"><input type="password" autoComplete="new-password" minLength={8} {...bind('password')} required /></Field>
            <Field label="Repeat new password" error={mismatch && 'The passwords do not match'}><input type="password" autoComplete="new-password" {...bind('again')} required /></Field>
            <button className="btn primary" disabled={busy || mismatch}>Change password</button>
          </form>
        </Card>
      </div>
      {user.role === 'ADMIN' && (
        <Card title="Demo data" className="mt">
          <p className="muted">Restores the sample animals, sales and expenses. It is switched off on the live site unless ALLOW_RESET is set.</p>
          <button className="btn danger mt" onClick={reset}>Reset demo data</button>
        </Card>
      )}
    </>
  );
}
