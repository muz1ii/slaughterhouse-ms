import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, isManager } from '../lib/auth.jsx';
import { useData } from '../lib/data.js';
import { Async, Badge, Card, Empty, Field, PageHead, SearchBox, Stat, Tabs } from '../components/Common.jsx';
import Icon from '../components/Icon.jsx';
import { downloadCsv, fmtDate, money } from '../lib/format.js';

export default function Sales() {
  const { user } = useAuth();
  const mgr = isManager(user);
  const nav = useNavigate();
  const sales = useData('/sales');
  const customers = useData('/customers');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const names = useMemo(() => Object.fromEntries((customers.data || []).map(c => [c.id, c.name])), [customers.data]);
  const rows = useMemo(() => (sales.data || []).filter(s =>
    (tab === 'all' || (tab === 'due' ? s.due > 0.5 : s.due <= 0.5)) && (!from || s.date >= from) && (!to || s.date <= to) &&
    `${s.id} ${names[s.cid] || ''}`.toLowerCase().includes(search.toLowerCase())), [sales.data, tab, search, from, to, names]);
  const total = rows.reduce((a, s) => a + s.total, 0), due = rows.reduce((a, s) => a + Math.max(s.due, 0), 0);

  const exportCsv = () => downloadCsv('invoices.csv', [['Invoice', 'Date', 'Customer', 'Products', 'Total', 'Paid', 'Due'],
    ...rows.map(s => [s.id, s.date, names[s.cid] || s.cid, s.items.map(i => `${i.inv} ${i.kg}kg`).join('; '), s.total, s.paid, s.due])]);

  return (
    <>
      <PageHead title="Invoices" sub="Every sale, newest first.">
        {mgr && <button className="btn" onClick={exportCsv} disabled={!rows.length}><Icon name="download" size={18} />Export CSV</button>}
        <Link to="/sales/new" className="btn primary"><Icon name="cart" size={18} />New sale</Link>
      </PageHead>
      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        <Stat label="Invoices shown" value={rows.length} />
        <Stat label="Billed" value={money(total)} tone="ok" />
        <Stat label="Still to collect" value={money(due)} tone={due > 0.5 ? 'warn' : undefined} />
      </div>
      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} options={[['all', 'All'], ['due', 'Unpaid'], ['paid', 'Paid']]} />
        <SearchBox value={search} onChange={setSearch} placeholder="Invoice or customer" />
        <div className="row"><input type="date" aria-label="From date" value={from} onChange={e => setFrom(e.target.value)} style={{ width: 150 }} />
          <span className="muted">to</span><input type="date" aria-label="To date" value={to} onChange={e => setTo(e.target.value)} style={{ width: 150 }} /></div>
      </div>
      <Card flush>
        <Async q={sales}>{() => rows.length === 0 ? <Empty title="No invoices found" text="Change the filters or create a new sale." /> : (
          <table className="responsive">
            <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Products</th><th className="right">Total</th><th className="right">Due</th></tr></thead>
            <tbody>{rows.map(s => (
              <tr key={s.id} className="clickable" onClick={() => nav(`/sales/${s.id}`)}>
                <td className="title" data-label="Invoice"><strong>{s.id}</strong></td>
                <td data-label="Date">{fmtDate(s.date)}</td>
                <td data-label="Customer">{names[s.cid] || s.cid}</td>
                <td data-label="Products">{s.items.map(i => i.inv).join(', ')}</td>
                <td className="right" data-label="Total">{money(s.total)}</td>
                <td className="right" data-label="Due">{s.due > 0.5 ? <Badge tone="warn">{money(s.due)}</Badge> : <Badge tone="ok">Paid</Badge>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}</Async>
      </Card>
    </>
  );
}
