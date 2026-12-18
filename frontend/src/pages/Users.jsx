import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun, useUI } from '../lib/ui.jsx';
import { Async, Badge, Card, Field, PageHead, ROLE_TONE, Stat } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { fmtTime } from '../lib/format.js';
import { roleLabel } from '../lib/auth.jsx';

const ROLES = [['ADMIN', 'Administrator', 'Everything, including users and the activity log'], ['MANAGER', 'Manager', 'Livestock, slaughter, stock, expenses, reports and sales'], ['STAFF', 'Cashier', 'Sales, customers and payments only']];

function UserForm({ u, onClose }) {
  const [f, bind] = useForm(u ? { name: u.name, role: u.role } : { username: '', name: '', role: 'STAFF', password: '' });
  const [show, setShow] = useState(false);
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    const call = u ? api(`/users/${u.id}`, { method: 'PUT', body: f }) : api('/users', { method: 'POST', body: f });
    if (await run(() => call, u ? 'User updated' : 'User created')) { refresh('/users'); onClose(); }
  }
  return (
    <Modal title={u ? `Edit ${u.id}` : 'Create user'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="usr" disabled={busy}>{u ? 'Save changes' : 'Create user'}</button></>}>
      <form id="usr" className="form-grid" onSubmit={save} autoComplete="off">
        {!u && <Field label="Username" hint="Letters, numbers, dot or underscore"><input {...bind('username')} autoCapitalize="none" required autoFocus /></Field>}
        <Field label="Full name"><input {...bind('name')} required /></Field>
        <Field label="Role" className="full"><select {...bind('role')}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <small className="muted">{ROLES.find(r => r[0] === f.role)[2]}</small></Field>
        {!u && <Field label="Password" hint="At least 8 characters. Share it with the user; they can change it later." className="full">
          <div className="row" style={{ flexWrap: 'nowrap' }}><input type={show ? 'text' : 'password'} {...bind('password')} minLength={8} required autoComplete="new-password" />
            <button type="button" className="btn small" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></Field>}
      </form>
    </Modal>
  );
}

function Reset({ u, onClose }) {
  const [pw, setPw] = useState('');
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    if (await run(() => api(`/users/${u.id}/password`, { method: 'POST', body: { password: pw } }), 'Password reset')) onClose();
  }
  return (
    <Modal title={`Reset password for ${u.id}`} onClose={onClose} small
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="rst" disabled={busy || pw.length < 8}>Reset password</button></>}>
      <form id="rst" onSubmit={save}><Field label="New password" hint="At least 8 characters"><input type="text" value={pw} onChange={e => setPw(e.target.value)} autoFocus autoComplete="off" /></Field></form>
    </Modal>
  );
}

export default function Users() {
  const { user } = useAuth();
  const q = useData('/users');
  const { confirm } = useUI();
  const [run] = useRun();
  const [form, setForm] = useState(null);
  const [reset, setReset] = useState(null);

  const toggle = async u => {
    if (u.active && !(await confirm({ title: `Disable ${u.id}?`, message: 'They are signed out and cannot sign in until you enable the account again.', action: 'Disable', danger: true }))) return;
    if (await run(() => api(`/users/${u.id}`, { method: 'PUT', body: { active: !u.active } }), u.active ? 'Account disabled' : 'Account enabled')) refresh('/users');
  };
  const remove = async u => {
    if (!(await confirm({ title: `Delete ${u.id}?`, message: 'The account is removed for good. Their past activity stays in the log.', action: 'Delete', danger: true }))) return;
    if (await run(() => api(`/users/${u.id}`, { method: 'DELETE' }), 'User deleted')) refresh('/users');
  };

  return (
    <>
      <PageHead title="Users" sub="Only you create accounts. Staff cannot register themselves.">
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} />Create user</button>
      </PageHead>
      <Async q={q}>{users => (
        <>
          <div className="grid cols-3" style={{ marginBottom: 16 }}>
            <Stat label="Accounts" value={users.length} />
            <Stat label="Active" value={users.filter(u => u.active).length} tone="ok" />
            <Stat label="Disabled" value={users.filter(u => !u.active).length} />
          </div>
          <Card flush>
            <table className="responsive">
              <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last sign-in</th><th /></tr></thead>
              <tbody>{users.map(u => (
                <tr key={u.id}>
                  <td className="title" data-label="User"><strong>{u.name}</strong><span className="sub">{u.id}{u.id === user.username && ' (you)'}</span></td>
                  <td data-label="Role"><Badge tone={ROLE_TONE[u.role]}>{roleLabel(u.role)}</Badge></td>
                  <td data-label="Status">{u.active ? <Badge tone="ok">Active</Badge> : <Badge tone="muted">Disabled</Badge>}</td>
                  <td data-label="Last sign-in">{u.lastLogin ? fmtTime(u.lastLogin) : 'Never'}</td>
                  <td className="actions" data-label="">
                    <button className="icon-btn small" aria-label={`Edit ${u.id}`} onClick={() => setForm(u)}><Icon name="edit" size={17} /></button>
                    <button className="icon-btn small" aria-label={`Reset password of ${u.id}`} onClick={() => setReset(u)}><Icon name="key" size={17} /></button>
                    {u.id !== user.username && <>
                      <button className="btn small" onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</button>{' '}
                      <button className="icon-btn small" aria-label={`Delete ${u.id}`} onClick={() => remove(u)}><Icon name="trash" size={17} /></button>
                    </>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
        </>
      )}</Async>
      {form && <UserForm u={form.id ? form : null} onClose={() => setForm(null)} />}
      {reset && <Reset u={reset} onClose={() => setReset(null)} />}
    </>
  );
}
