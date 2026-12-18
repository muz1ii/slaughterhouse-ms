import { useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun, useUI } from '../lib/ui.jsx';
import { Async, Badge, Card, Empty, Field, PageHead, SearchBox, Stat } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { downloadCsv, fmtDate, monthStartStr, money, todayStr } from '../lib/format.js';

export const CATEGORIES = ['Employee salaries', 'Labor charges', 'Electricity', 'Water', 'Transportation', 'Equipment maintenance', 'Packaging', 'Rent', 'Other expenses'];

function ExpenseForm({ expense, onClose }) {
  const [f, bind] = useForm(expense || { cat: CATEGORIES[0], desc: '', amt: '', date: todayStr() });
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    if (await run(() => api(expense ? `/expenses/${expense.id}` : '/expenses', { method: expense ? 'PUT' : 'POST', body: { ...f, amt: Number(f.amt) } }), expense ? 'Expense updated' : 'Expense added')) { refresh('/expenses', '/dashboard', '/reports'); onClose(); }
  }
  return (
    <Modal title={expense ? 'Edit expense' : 'Add expense'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="exp" disabled={busy}>Save expense</button></>}>
      <form id="exp" className="form-grid" onSubmit={save}>
        <Field label="Category"><select {...bind('cat')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Date"><input type="date" {...bind('date')} required /></Field>
        <Field label="Amount (Rs)"><input type="number" min="1" step="1" inputMode="numeric" {...bind('amt')} required autoFocus /></Field>
        <Field label="Note"><input {...bind('desc')} placeholder="e.g. Cold room power" /></Field>
      </form>
    </Modal>
  );
}

export default function Expenses() {
  const q = useData('/expenses');
  const { confirm } = useUI();
  const [run] = useRun();
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [from, setFrom] = useState(monthStartStr());
  const [to, setTo] = useState(todayStr());

  const rows = useMemo(() => (q.data || []).filter(e =>
    (!cat || e.cat === cat) && (!from || e.date >= from) && (!to || e.date <= to) &&
    `${e.cat} ${e.desc}`.toLowerCase().includes(search.toLowerCase())), [q.data, cat, from, to, search]);
  const total = rows.reduce((a, e) => a + e.amt, 0);

  async function remove(e) {
    if (!(await confirm({ title: 'Delete this expense?', message: `${e.cat}, ${money(e.amt)} on ${fmtDate(e.date)}.`, action: 'Delete', danger: true }))) return;
    if (await run(() => api(`/expenses/${e.id}`, { method: 'DELETE' }), 'Expense deleted')) refresh('/expenses', '/dashboard', '/reports');
  }

  return (
    <>
      <PageHead title="Expenses" sub="Running costs that come out of profit. Animal purchases are counted through stock, not here.">
        <button className="btn" disabled={!rows.length} onClick={() => downloadCsv('expenses.csv', [['Date', 'Category', 'Note', 'Amount'], ...rows.map(e => [e.date, e.cat, e.desc, e.amt])])}><Icon name="download" size={18} />Export CSV</button>
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} />Add expense</button>
      </PageHead>
      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        <Stat label="Total for this view" value={money(total)} tone="bad" />
        <Stat label="Entries" value={rows.length} />
        <Stat label="Biggest category" value={(() => { const m = {}; rows.forEach(e => m[e.cat] = (m[e.cat] || 0) + e.amt); const t = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return t ? t[0] : '-'; })()} />
      </div>
      <div className="toolbar">
        <select value={cat} onChange={e => setCat(e.target.value)} aria-label="Category" style={{ width: 210 }}>
          <option value="">All categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <div className="row"><input type="date" aria-label="From date" value={from} onChange={e => setFrom(e.target.value)} style={{ width: 150 }} />
          <span className="muted">to</span><input type="date" aria-label="To date" value={to} onChange={e => setTo(e.target.value)} style={{ width: 150 }} /></div>
        <SearchBox value={search} onChange={setSearch} placeholder="Search notes" />
      </div>
      <Card flush>
        <Async q={q}>{() => rows.length === 0 ? <Empty title="No expenses in this view" text="Widen the dates or add an expense." /> : (
          <table className="responsive">
            <thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="right">Amount</th><th /></tr></thead>
            <tbody>{rows.map(e => (
              <tr key={e.id}>
                <td className="title" data-label="Date">{fmtDate(e.date)}</td>
                <td data-label="Category"><Badge tone="info">{e.cat}</Badge></td>
                <td data-label="Note">{e.desc || '-'}</td>
                <td className="right" data-label="Amount"><strong>{money(e.amt)}</strong></td>
                <td className="actions" data-label="">
                  <button className="icon-btn small" aria-label="Edit expense" onClick={() => setForm(e)}><Icon name="edit" size={17} /></button>
                  <button className="icon-btn small" aria-label="Delete expense" onClick={() => remove(e)}><Icon name="trash" size={17} /></button>
                </td>
              </tr>
            ))}</tbody>
            <tfoot><tr><td data-label="">Total</td><td /><td /><td className="right" data-label="">{money(total)}</td><td /></tr></tfoot>
          </table>
        )}</Async>
      </Card>
      {form && <ExpenseForm expense={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
