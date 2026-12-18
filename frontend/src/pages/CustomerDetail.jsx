import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useRun } from '../lib/ui.jsx';
import { Async, Badge, Card, Empty, Field, PageHead, Stat } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { fmtDate, money } from '../lib/format.js';

function Payment({ customer, balance, onClose }) {
  const [amt, setAmt] = useState(String(balance));
  const [run, busy] = useRun();
  async function save(e) {
    e.preventDefault();
    if (await run(() => api(`/customers/${customer.id}/payment`, { method: 'POST', body: { amt: Number(amt) } }), 'Payment received')) { refresh('/customers', '/sales', '/dashboard'); onClose(); }
  }
  return (
    <Modal title="Receive payment" onClose={onClose} small
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="pay" disabled={busy || !(Number(amt) > 0)}>Receive {money(amt)}</button></>}>
      <form id="pay" className="grid" style={{ gap: 14 }} onSubmit={save}>
        <p className="muted">{customer.name} owes <strong>{money(balance)}</strong>. The payment clears the oldest invoices first.</p>
        <Field label="Amount received (Rs)"><input type="number" min="1" max={balance} step="1" inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value)} autoFocus /></Field>
      </form>
    </Modal>
  );
}

export default function CustomerDetail() {
  const { id } = useParams();
  const q = useData(`/customers/${id}`);
  const nav = useNavigate();
  const [paying, setPaying] = useState(false);
  return (
    <Async q={q}>{d => {
      const billed = d.sales.reduce((a, s) => a + s.total, 0);
      return (
        <>
          <PageHead title={d.customer.name} sub={`${d.customer.id} · ${d.customer.type}${d.customer.phone ? ' · ' + d.customer.phone : ''}`}>
            <Link to="/customers" className="btn">Back</Link>
            {d.balance > 0.5 && <button className="btn" onClick={() => setPaying(true)}><Icon name="wallet" size={18} />Receive payment</button>}
            <button className="btn primary" onClick={() => nav(`/sales/new?cid=${d.customer.id}`)}><Icon name="cart" size={18} />New sale</button>
          </PageHead>
          <div className="grid cols-3">
            <Stat label="Balance due" value={money(d.balance)} tone={d.balance > 0.5 ? 'warn' : 'ok'} hint={d.balance > 0.5 ? 'unpaid invoices' : 'nothing owed'} />
            <Stat label="Invoices" value={d.sales.length} />
            <Stat label="Total billed" value={money(billed)} />
          </div>
          <div className="grid cols-main mt">
            <Card title="Invoices" flush>
              {d.sales.length === 0 ? <Empty title="No invoices yet" /> : (
                <table className="responsive">
                  <thead><tr><th>Invoice</th><th>Date</th><th className="right">Total</th><th className="right">Paid</th><th className="right">Due</th></tr></thead>
                  <tbody>{d.sales.map(s => (
                    <tr key={s.id}>
                      <td className="title" data-label="Invoice"><Link to={`/sales/${s.id}`}><strong>{s.id}</strong></Link></td>
                      <td data-label="Date">{fmtDate(s.date)}</td>
                      <td className="right" data-label="Total">{money(s.total)}</td>
                      <td className="right" data-label="Paid">{money(s.paid)}</td>
                      <td className="right" data-label="Due">{s.due > 0.5 ? <Badge tone="warn">{money(s.due)}</Badge> : <Badge tone="ok">Paid</Badge>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </Card>
            <Card title="Payments received" flush>
              {d.payments.length === 0 ? <Empty title="No separate payments" text="Money paid at the counter is on the invoice." /> : (
                <ul className="list">{d.payments.map(p => <li key={p.id}><div className="grow"><strong>{money(p.amt)}</strong><small>{fmtDate(p.date)}{p.by && ` · by ${p.by}`}</small></div></li>)}</ul>
              )}
            </Card>
          </div>
          {paying && <Payment customer={d.customer} balance={d.balance} onClose={() => setPaying(false)} />}
        </>
      );
    }}</Async>
  );
}
