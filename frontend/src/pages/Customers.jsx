import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, isManager } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun, useUI } from '../lib/ui.jsx';
import { Async, Badge, Card, Empty, Field, PageHead, SearchBox, Stat, Tabs } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { fmtDate, money } from '../lib/format.js';

const TYPES = ['Retail', 'Wholesale', 'Business'];

export function CustomerForm({ customer, onClose, onSaved }) {
  const [f, bind] = useForm(customer || { name: '', phone: '', type: 'Retail' });
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    const r = await run(() => api(customer ? `/customers/${customer.id}` : '/customers', { method: customer ? 'PUT' : 'POST', body: f }), customer ? 'Customer updated' : 'Customer added');
    if (r) { refresh('/customers'); onSaved?.(r.id); onClose(); }
  }
  return (
    <Modal title={customer ? 'Edit customer' : 'Add customer'} onClose={onClose} small
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="cust" disabled={busy}>Save customer</button></>}>
      <form id="cust" className="grid" style={{ gap: 14 }} onSubmit={save}>
        <Field label="Name"><input {...bind('name')} required autoFocus /></Field>
        <Field label="Phone"><input type="tel" inputMode="tel" {...bind('phone')} /></Field>
        <Field label="Customer type"><select {...bind('type')}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
      </form>
    </Modal>
  );
}

export default function Customers() {
  const { user } = useAuth();
  const mgr = isManager(user);
  const q = useData('/customers');
  const nav = useNavigate();
  const { confirm } = useUI();
  const [run] = useRun();
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);

  const rows = useMemo(() => (q.data || []).filter(c =>
    (tab === 'all' || (tab === 'owing' ? c.balance > 0.5 : c.type === tab)) &&
    `${c.name} ${c.phone} ${c.id}`.toLowerCase().includes(search.toLowerCase())), [q.data, tab, search]);
  const owed = (q.data || []).reduce((a, c) => a + Math.max(c.balance, 0), 0);

  async function remove(c) {
    if (!(await confirm({ title: `Delete ${c.name}?`, message: 'Customers with invoices cannot be deleted.', action: 'Delete', danger: true }))) return;
    if (await run(() => api(`/customers/${c.id}`, { method: 'DELETE' }), 'Customer deleted')) refresh('/customers');
  }

  return (
    <>
      <PageHead title="Customers" sub="Who you sell to, and what they owe.">
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} />Add customer</button>
      </PageHead>
      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        <Stat label="Customers" value={(q.data || []).length} />
        <Stat label="Total owed to you" value={money(owed)} tone={owed > 0 ? 'warn' : undefined} />
        <Stat label="Customers with dues" value={(q.data || []).filter(c => c.balance > 0.5).length} />
      </div>
      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} options={[['all', 'All'], ['owing', 'Owing'], ...TYPES.map(t => [t, t])]} />
        <SearchBox value={search} onChange={setSearch} placeholder="Search customers" />
      </div>
      <Card flush>
        <Async q={q}>{() => rows.length === 0 ? <Empty title="No customers found" text="Add a customer or change the filter." /> : (
          <table className="responsive">
            <thead><tr><th>Customer</th><th>Phone</th><th>Type</th><th>Last sale</th><th className="right">Balance due</th><th /></tr></thead>
            <tbody>{rows.map(c => (
              <tr key={c.id} className="clickable" onClick={() => nav(`/customers/${c.id}`)}>
                <td className="title" data-label="Customer"><strong>{c.name}</strong><span className="sub">{c.id}</span></td>
                <td data-label="Phone">{c.phone || '-'}</td>
                <td data-label="Type"><Badge tone="muted">{c.type}</Badge></td>
                <td data-label="Last sale">{c.lastSale ? fmtDate(c.lastSale) : '-'}</td>
                <td className="right" data-label="Balance due">{c.balance > 0.5 ? <strong className="warn-text">{money(c.balance)}</strong> : <span className="muted">Paid up</span>}</td>
                <td className="actions" data-label="" onClick={e => e.stopPropagation()}>
                  {mgr && <>
                    <button className="icon-btn small" aria-label={`Edit ${c.name}`} onClick={() => setForm(c)}><Icon name="edit" size={17} /></button>
                    <button className="icon-btn small" aria-label={`Delete ${c.name}`} onClick={() => remove(c)}><Icon name="trash" size={17} /></button>
                  </>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}</Async>
      </Card>
      {form && <CustomerForm customer={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
