import { Link, useParams } from 'react-router-dom';
import { useData } from '../lib/data.js';
import { useAuth, isManager } from '../lib/auth.jsx';
import { Async, Badge, Card, PageHead } from '../components/Common.jsx';
import Icon from '../components/Icon.jsx';
import { fmtDate, kg, money } from '../lib/format.js';

export default function Invoice() {
  const { id } = useParams();
  const { user } = useAuth();
  const q = useData(`/sales/${id}`);
  return (
    <>
      <PageHead title={id} sub="Invoice">
        <Link to="/sales" className="btn">Back</Link>
        <button className="btn primary" onClick={() => window.print()}><Icon name="print" size={18} />Print</button>
      </PageHead>
      <Async q={q}>{({ sale: s, customer: c }) => (
        <Card className="invoice">
          <header>
            <div><h2>Slaughterhouse</h2><p className="muted">Fresh meat, weighed and recorded</p></div>
            <div className="right"><strong>{s.id}</strong><p className="muted">{fmtDate(s.date)}</p>{s.due > 0.5 ? <Badge tone="warn">Balance due</Badge> : <Badge tone="ok">Paid</Badge>}</div>
          </header>
          <div className="meta">
            <div><span className="muted">Billed to</span><p><strong>{c?.name || s.cid}</strong></p>{c?.phone && <p>{c.phone}</p>}</div>
            {s.by && <div><span className="muted">Served by</span><p><strong>{s.by}</strong></p></div>}
          </div>
          <table>
            <thead><tr><th>Product</th><th className="right">Weight</th><th className="right">Rate per kg</th><th className="right">Amount</th></tr></thead>
            <tbody>{s.items.map((i, n) => (
              <tr key={n}><td>{i.inv}</td><td className="right">{kg(i.kg)}</td><td className="right">{money(i.price)}</td><td className="right">{money(i.kg * i.price)}</td></tr>
            ))}</tbody>
          </table>
          <div className="totals">
            <div><span>Subtotal</span><span>{money(s.gross)}</span></div>
            {s.disc > 0 && <div><span>Discount</span><span>- {money(s.disc)}</span></div>}
            <div><span>Total</span><strong>{money(s.total)}</strong></div>
            <div><span>Paid</span><span>{money(s.paid)}</span></div>
            <div className="due"><span>Balance due</span><span>{money(Math.max(s.due, 0))}</span></div>
          </div>
          {isManager(user) && <p className="muted no-print mt" style={{ fontSize: '.85rem' }}>Cost {money(s.cost)} · profit {money(s.profit)} (only managers see this, and it is not printed)</p>}
        </Card>
      )}</Async>
    </>
  );
}
