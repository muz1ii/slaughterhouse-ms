import { Link } from 'react-router-dom';
import { useAuth, isManager } from '../lib/auth.jsx';
import { useData } from '../lib/data.js';
import { Async, Badge, Card, PageHead, Progress, Stat, Empty } from '../components/Common.jsx';
import { BarChart, Ranked } from '../components/Charts.jsx';
import Icon from '../components/Icon.jsx';
import { fmtDate, kg, money } from '../lib/format.js';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default function Dashboard() {
  const { user } = useAuth();
  const mgr = isManager(user);
  const q = useData('/dashboard');
  return (
    <>
      <PageHead title={`${greeting()}, ${user.name.split(' ')[0]}`} sub={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <Link to="/sales/new" className="btn primary"><Icon name="cart" size={18} />New sale</Link>
        {mgr && <Link to="/livestock" className="btn"><Icon name="plus" size={18} />Receive animal</Link>}
      </PageHead>
      <Async q={q} rows={8}>{d => (
        <>
          <div className="grid cols-4">
            <Stat label="Sales today" value={money(d.today.sales)} hint={`${d.today.invoices} invoice${d.today.invoices === 1 ? '' : 's'}`} tone="ok" />
            <Stat label="Sales this month" value={money(d.month.sales)} hint={`${d.month.invoices} invoices`} />
            {mgr
              ? <Stat label="Net profit this month" value={money(d.month.net)} hint={`after ${money(d.month.expenses)} expenses`} tone={d.month.net < 0 ? 'bad' : 'ok'} />
              : <Stat label="Customers" value={d.customers} />}
            <Stat label="Customers owe you" value={money(d.receivables)} tone={d.receivables > 0 ? 'warn' : undefined} hint={d.receivables > 0 ? 'collect from the customers page' : 'all paid up'} />
          </div>
          {mgr && (
            <div className="grid cols-4 mt">
              <Stat label="Gross profit this month" value={money(d.month.gross)} />
              <Stat label="Meat in stock (at cost)" value={money(d.stockValue)} tone="info" />
              <Stat label="Animals waiting approval" value={d.livestock.Received || 0} hint={`${d.livestock.Approved || 0} approved, ready to slaughter`} />
              <Stat label="Low stock items" value={d.lowStock.length} tone={d.lowStock.length ? 'bad' : undefined} hint={d.lowStock.map(i => i.id).join(', ') || 'nothing below minimum'} />
            </div>
          )}

          <div className="grid cols-main mt">
            <Card title={mgr ? 'Sales and expenses, last 14 days' : 'Sales, last 14 days'}>
              <BarChart data={d.days} b={mgr ? 'expenses' : null} />
            </Card>
            <Card title="Meat stock" action={<Link to="/inventory">View all</Link>}>
              <div className="grid" style={{ gap: 14 }}>
                {d.stock.map(i => (
                  <div key={i.id}>
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <strong>{i.id}</strong>
                      <span className={i.kg <= i.min ? 'bad-text' : 'muted'}>{kg(i.kg)}{i.kg <= i.min && ' · low'}</span>
                    </div>
                    <Progress value={i.kg} max={Math.max(i.min * 3, i.kg)} tone={i.kg <= i.min ? 'bad' : ''} />
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid cols-main mt">
            <Card title="Latest invoices" action={<Link to="/sales">All invoices</Link>} flush>
              {d.recent.length === 0 ? <Empty title="No sales yet" text="Create the first invoice to see it here." /> : (
                <ul className="list">
                  {d.recent.map(s => (
                    <li key={s.id}>
                      <div className="grow"><Link to={`/sales/${s.id}`}><strong>{s.id}</strong></Link><small>{fmtDate(s.date)} · {s.items.map(i => i.inv).join(', ')}</small></div>
                      <div className="right"><strong>{money(s.total)}</strong>{s.due > 0.5 && <div><Badge tone="warn">{money(s.due)} due</Badge></div>}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Best sellers this month">
              <Ranked rows={d.products.slice(0, 5).map(p => ({ label: `${p.product} · ${kg(p.kg)}`, value: p.revenue }))} />
            </Card>
          </div>
        </>
      )}</Async>
    </>
  );
}
