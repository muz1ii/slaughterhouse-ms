import { useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun, useUI } from '../lib/ui.jsx';
import { Async, Card, Empty, Field, PageHead, SearchBox } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { money } from '../lib/format.js';

function SupplierForm({ supplier, onClose }) {
  const [f, bind] = useForm(supplier || { name: '', phone: '', address: '' });
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    if (await run(() => api(supplier ? `/suppliers/${supplier.id}` : '/suppliers', { method: supplier ? 'PUT' : 'POST', body: f }), supplier ? 'Supplier updated' : 'Supplier added')) { refresh('/suppliers'); onClose(); }
  }
  return (
    <Modal title={supplier ? 'Edit supplier' : 'Add supplier'} onClose={onClose} small
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="sup" disabled={busy}>Save supplier</button></>}>
      <form id="sup" className="grid" style={{ gap: 14 }} onSubmit={save}>
        <Field label="Name"><input {...bind('name')} required autoFocus /></Field>
        <Field label="Phone"><input type="tel" {...bind('phone')} /></Field>
        <Field label="Address"><input {...bind('address')} /></Field>
      </form>
    </Modal>
  );
}

export default function Suppliers() {
  const q = useData('/suppliers');
  const animals = useData('/livestock');
  const { confirm } = useUI();
  const [run] = useRun();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null);

  const bought = useMemo(() => {
    const m = {};
    for (const a of animals.data || []) { const s = m[a.supplier] ||= { n: 0, total: 0 }; s.n++; s.total += a.price; }
    return m;
  }, [animals.data]);
  const rows = (q.data || []).filter(s => `${s.name} ${s.phone} ${s.address}`.toLowerCase().includes(search.toLowerCase()));

  async function remove(s) {
    if (!(await confirm({ title: `Delete ${s.name}?`, message: 'Past animal records keep the supplier name.', action: 'Delete', danger: true }))) return;
    if (await run(() => api(`/suppliers/${s.id}`, { method: 'DELETE' }), 'Supplier deleted')) refresh('/suppliers');
  }

  return (
    <>
      <PageHead title="Suppliers" sub="Farms and traders you buy animals from.">
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} />Add supplier</button>
      </PageHead>
      <div className="toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search suppliers" /></div>
      <Card flush>
        <Async q={q}>{() => rows.length === 0 ? <Empty title="No suppliers found" /> : (
          <table className="responsive">
            <thead><tr><th>Supplier</th><th>Phone</th><th>Address</th><th className="right">Animals bought</th><th className="right">Total purchases</th><th /></tr></thead>
            <tbody>{rows.map(s => (
              <tr key={s.id}>
                <td className="title" data-label="Supplier"><strong>{s.name}</strong></td>
                <td data-label="Phone">{s.phone || '-'}</td>
                <td data-label="Address">{s.address || '-'}</td>
                <td className="right" data-label="Animals">{bought[s.name]?.n || 0}</td>
                <td className="right" data-label="Purchases">{money(bought[s.name]?.total || 0)}</td>
                <td className="actions" data-label="">
                  <button className="icon-btn small" aria-label={`Edit ${s.name}`} onClick={() => setForm(s)}><Icon name="edit" size={17} /></button>
                  <button className="icon-btn small" aria-label={`Delete ${s.name}`} onClick={() => remove(s)}><Icon name="trash" size={17} /></button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}</Async>
      </Card>
      {form && <SupplierForm supplier={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
