import { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useRun } from '../lib/ui.jsx';
import { Async, Card, Field, PageHead } from '../components/Common.jsx';
import Icon from '../components/Icon.jsx';
import { CustomerForm } from './Customers.jsx';
import { kg, money, plain } from '../lib/format.js';

export default function NewSale() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const inventory = useData('/inventory');
  const customers = useData('/customers');
  const sales = useData('/sales');
  const [run, busy] = useRun();
  const [cid, setCid] = useState(params.get('cid') || '');
  const [lines, setLines] = useState([]);
  const [disc, setDisc] = useState('');
  const [paid, setPaid] = useState(null); // null = pay in full
  const [addCustomer, setAddCustomer] = useState(false);
  const bill = useRef(null);

  const meat = useMemo(() => (inventory.data || []).filter(i => !['Bones', 'Fat'].includes(i.id)), [inventory.data]);
  // suggest the price from the most recent sale of the same product
  const lastPrice = useMemo(() => {
    const m = {};
    for (const s of sales.data || []) for (const i of s.items) if (!(i.inv in m)) m[i.inv] = i.price;
    return m;
  }, [sales.data]);
  const stock = Object.fromEntries(meat.map(i => [i.id, i.kg]));

  const add = item => {
    setLines(l => l.some(x => x.inv === item.id) ? l : [...l, { inv: item.id, kg: '', price: String(lastPrice[item.id] || '') }]);
    if (matchMedia('(max-width: 900px)').matches) setTimeout(() => bill.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const patch = (inv, p) => setLines(l => l.map(x => x.inv === inv ? { ...x, ...p } : x));
  const gross = lines.reduce((a, l) => a + (Number(l.kg) || 0) * (Number(l.price) || 0), 0);
  const total = Math.max(gross - (Number(disc) || 0), 0);
  const paidNow = paid === null ? total : Number(paid) || 0;
  const problems = [
    !cid && 'Choose a customer',
    !lines.length && 'Add at least one product',
    lines.some(l => !(Number(l.kg) > 0) || !(Number(l.price) > 0)) && 'Enter quantity and price for every product',
    lines.some(l => Number(l.kg) > (stock[l.inv] ?? 0)) && 'A quantity is more than what is in stock',
    (Number(disc) || 0) > gross && 'Discount is more than the bill',
    paidNow > total + 0.005 && 'Paid amount is more than the bill',
  ].filter(Boolean);

  async function submit() {
    const body = { cid, disc: Number(disc) || 0, paid: paidNow, items: lines.map(l => ({ inv: l.inv, kg: Number(l.kg), price: Number(l.price) })) };
    const r = await run(() => api('/sales', { method: 'POST', body }), 'Sale saved');
    if (r) { refresh('/sales', '/inventory', '/customers', '/dashboard'); nav(`/sales/${r.id}`); }
  }

  return (
    <>
      <PageHead title="New sale" sub="Pick the customer, tap the products, enter weight and price." />
      <Async q={inventory}>{() => (
        <div className="pos">
          <div className="grid" style={{ gap: 16 }}>
            <Card title="Customer">
              <div className="row">
                <select value={cid} onChange={e => setCid(e.target.value)} aria-label="Customer" style={{ flex: 1, minWidth: 180 }}>
                  <option value="">Choose a customer…</option>
                  {(customers.data || []).map(c => <option key={c.id} value={c.id}>{c.name}{c.balance > 0.5 ? ` (owes ${money(c.balance)})` : ''}</option>)}
                </select>
                <button className="btn" onClick={() => setAddCustomer(true)}><Icon name="plus" size={18} />New</button>
              </div>
            </Card>
            <Card title="Products">
              <div className="products">
                {meat.map(i => (
                  <button key={i.id} className="product" disabled={i.kg <= 0} onClick={() => add(i)}>
                    <strong>{i.id}</strong><small>{i.kg > 0 ? `${plain(i.kg)} kg in stock` : 'Out of stock'}</small>
                    {lastPrice[i.id] && <small>Last price {money(lastPrice[i.id])}/kg</small>}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <div ref={bill} style={{ scrollMarginTop: 70 }}><Card title="Bill" className="sticky">
            {lines.length === 0 ? <p className="muted">No products yet. Tap a product to add it.</p> : lines.map(l => (
              <div className="cart-line" key={l.inv}>
                <div className="name"><span>{l.inv} <small className="muted">· {kg(stock[l.inv])} left</small></span></div>
                <label>Kg<input type="number" step="0.1" min="0" inputMode="decimal" value={l.kg} onChange={e => patch(l.inv, { kg: e.target.value })} autoFocus={!l.kg} /></label>
                <label>Rs per kg<input type="number" step="1" min="0" inputMode="numeric" value={l.price} onChange={e => patch(l.inv, { price: e.target.value })} /></label>
                <button className="icon-btn small" aria-label={`Remove ${l.inv}`} onClick={() => setLines(x => x.filter(y => y.inv !== l.inv))}><Icon name="x" size={17} /></button>
              </div>
            ))}
            <div className="sum">
              <div><span className="muted">Subtotal</span><span>{money(gross)}</span></div>
              <Field label="Discount (Rs)"><input type="number" min="0" step="1" inputMode="numeric" value={disc} onChange={e => setDisc(e.target.value)} placeholder="0" /></Field>
              <div className="total"><span>Total</span><span>{money(total)}</span></div>
              <Field label="Paid now (Rs)">
                <input type="number" min="0" step="1" inputMode="numeric" value={paid ?? total} onChange={e => setPaid(e.target.value)} />
              </Field>
              <div className="row">
                <button className="btn small" onClick={() => setPaid(null)}>Paid in full</button>
                <button className="btn small" onClick={() => setPaid('0')}>Pay later</button>
                <span className="spacer" /><span className={total - paidNow > 0.5 ? 'warn-text' : 'muted'}>{total - paidNow > 0.5 ? `${money(total - paidNow)} on credit` : ''}</span>
              </div>
              {problems.length > 0 && lines.length > 0 && <p className="err" style={{ fontSize: '.88rem' }}>{problems[0]}</p>}
              <button className="btn primary block" style={{ minHeight: 46 }} disabled={busy || problems.length > 0} onClick={submit}>Save sale and open invoice</button>
            </div>
          </Card></div>
        </div>
      )}</Async>
      {addCustomer && <CustomerForm onClose={() => setAddCustomer(false)} onSaved={id => id && setCid(id)} />}
    </>
  );
}
