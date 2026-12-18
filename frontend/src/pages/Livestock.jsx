import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun, useUI } from '../lib/ui.jsx';
import { Async, Badge, Card, Empty, Field, PageHead, SearchBox, STATUS_TONE, Tabs } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { fmtDate, kg, money, todayStr } from '../lib/format.js';

const TYPES = ['Cow', 'Buffalo', 'Goat', 'Sheep'];
const STATUSES = ['Received', 'Approved', 'Rejected', 'Slaughtered'];

function AnimalForm({ animal, onClose }) {
  const suppliers = useData('/suppliers');
  const [f, bind] = useForm(animal || { type: 'Cow', breed: '', wt: '', supplier: '', price: '', date: todayStr() });
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    const body = { ...f, wt: Number(f.wt), price: Number(f.price) };
    const ok = await run(() => api(animal ? `/livestock/${animal.id}` : '/livestock', { method: animal ? 'PUT' : 'POST', body }), animal ? 'Animal updated' : 'Animal received');
    if (ok) { refresh('/livestock', '/dashboard'); onClose(); }
  }
  return (
    <Modal title={animal ? `Edit ${animal.id}` : 'Receive animal'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="animal" disabled={busy}>{animal ? 'Save changes' : 'Receive animal'}</button></>}>
      <form id="animal" className="form-grid" onSubmit={save}>
        <Field label="Animal type"><select {...bind('type')}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Breed"><input {...bind('breed')} placeholder="e.g. Sahiwal" required /></Field>
        <Field label="Live weight (kg)"><input type="number" step="0.1" min="0" inputMode="decimal" {...bind('wt')} required /></Field>
        <Field label="Purchase price (Rs)"><input type="number" step="1" min="0" inputMode="numeric" {...bind('price')} required /></Field>
        <Field label="Supplier"><input list="suppliers" {...bind('supplier')} placeholder="Choose or type a name" required />
          <datalist id="suppliers">{(suppliers.data || []).map(s => <option key={s.id} value={s.name} />)}</datalist></Field>
        <Field label="Date received"><input type="date" {...bind('date')} required /></Field>
      </form>
    </Modal>
  );
}

export default function Livestock() {
  const q = useData('/livestock');
  const nav = useNavigate();
  const { confirm } = useUI();
  const [run] = useRun();
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);

  const rows = useMemo(() => (q.data || []).filter(a =>
    (tab === 'all' || a.status === tab) &&
    `${a.id} ${a.type} ${a.breed} ${a.supplier}`.toLowerCase().includes(search.toLowerCase())), [q.data, tab, search]);
  const count = s => (q.data || []).filter(a => a.status === s).length;

  const setStatus = (a, status) => run(() => api(`/livestock/${a.id}/status`, { method: 'POST', body: { status } }), `${a.id} ${status.toLowerCase()}`).then(ok => ok && refresh('/livestock', '/dashboard'));
  async function remove(a) {
    if (!(await confirm({ title: `Delete ${a.id}?`, message: `${a.type} (${a.breed}) will be removed from the records.`, action: 'Delete', danger: true }))) return;
    if (await run(() => api(`/livestock/${a.id}`, { method: 'DELETE' }), 'Animal deleted')) refresh('/livestock', '/dashboard');
  }

  return (
    <>
      <PageHead title="Livestock" sub="Animals received at the plant, from gate to slaughter.">
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} />Receive animal</button>
      </PageHead>
      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} options={[['all', 'All', (q.data || []).length], ...STATUSES.map(s => [s, s, count(s)])]} />
        <SearchBox value={search} onChange={setSearch} placeholder="Search animals" />
      </div>
      <Card flush>
        <Async q={q}>{() => rows.length === 0 ? <Empty title="No animals here" text="Receive an animal to start tracking it." /> : (
          <table className="responsive">
            <thead><tr><th>Tag</th><th>Animal</th><th className="right">Weight</th><th>Supplier</th><th className="right">Price</th><th>Received</th><th>Status</th><th /></tr></thead>
            <tbody>{rows.map(a => (
              <tr key={a.id}>
                <td className="title" data-label="Tag"><strong>{a.id}</strong></td>
                <td data-label="Animal"><span>{a.type}<span className="sub">{a.breed}</span></span></td>
                <td className="right" data-label="Weight">{kg(a.wt)}</td>
                <td data-label="Supplier">{a.supplier}</td>
                <td className="right" data-label="Price">{money(a.price)}</td>
                <td data-label="Received">{fmtDate(a.date)}</td>
                <td data-label="Status"><Badge tone={STATUS_TONE[a.status]}>{a.status}</Badge></td>
                <td className="actions" data-label="">
                  {a.status === 'Received' && <>
                    <button className="btn small" onClick={() => setStatus(a, 'Approved')}>Approve</button>{' '}
                    <button className="btn small danger" onClick={() => setStatus(a, 'Rejected')}>Reject</button>{' '}
                  </>}
                  {a.status === 'Approved' && <><button className="btn small primary" onClick={() => nav(`/slaughter?animal=${a.id}`)}>Slaughter</button>{' '}</>}
                  {a.status !== 'Slaughtered' && <>
                    <button className="icon-btn small" aria-label={`Edit ${a.id}`} onClick={() => setForm(a)}><Icon name="edit" size={17} /></button>
                    <button className="icon-btn small" aria-label={`Delete ${a.id}`} onClick={() => remove(a)}><Icon name="trash" size={17} /></button>
                  </>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}</Async>
      </Card>
      {form && <AnimalForm animal={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
