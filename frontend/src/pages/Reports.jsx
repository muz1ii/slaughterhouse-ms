import { useState } from 'react';
import { useData } from '../lib/data.js';
import { Async, Card, PageHead, Stat, Tabs } from '../components/Common.jsx';
import { BarChart, Donut, Ranked } from '../components/Charts.jsx';
import Icon from '../components/Icon.jsx';
import { downloadCsv, fmtDate, kg, monthStartStr, money, todayStr } from '../lib/format.js';

const shift = n => { const d = new Date(); d.setDate(d.getDate() - n); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const PRESETS = { month: () => [monthStartStr(), todayStr()], week: () => [shift(6), todayStr()], thirty: () => [shift(29), todayStr()], year: () => [todayStr().slice(0, 4) + '-01-01', todayStr()] };

export default function Reports() {
  const [preset, setPreset] = useState('month');
  const [[from, to], setRange] = useState(PRESETS.month());
  const q = useData(`/reports/summary?from=${from}&to=${to}`);
  const pick = p => { setPreset(p); if (p !== 'custom') setRange(PRESETS[p]()); };

  const exportCsv = r => downloadCsv(`profit-and-loss-${r.from}-to-${r.to}.csv`, [
    ['Profit and loss', r.from, r.to], [], ['Sales before discount', r.gross], ['Discounts', -r.discounts], ['Revenue', r.revenue],
    ['Cost of meat sold', -r.cogs], ['Gross profit', r.grossProfit], ['Expenses', -r.expenses], ['Net profit', r.netProfit], [],
    ['Product', 'Kg sold', 'Revenue', 'Cost', 'Profit'], ...r.products.map(p => [p.product, p.kg, p.revenue, p.cost, p.profit]), [],
    ['Expense category', 'Amount'], ...r.categories.map(c => [c.category, c.amount])]);

  return (
    <>
      <PageHead title="Reports" sub="Profit and loss for any period.">
        <button className="btn" disabled={!q.data} onClick={() => exportCsv(q.data)}><Icon name="download" size={18} />Export CSV</button>
        <button className="btn" onClick={() => window.print()}><Icon name="print" size={18} />Print</button>
      </PageHead>
      <div className="toolbar">
        <Tabs value={preset} onChange={pick} options={[['week', 'Last 7 days'], ['thirty', 'Last 30 days'], ['month', 'This month'], ['year', 'This year'], ['custom', 'Custom']]} />
        <div className="row">
          <input type="date" aria-label="From date" value={from} max={to} onChange={e => { setPreset('custom'); setRange([e.target.value, to]); }} style={{ width: 150 }} />
          <span className="muted">to</span>
          <input type="date" aria-label="To date" value={to} min={from} onChange={e => { setPreset('custom'); setRange([from, e.target.value]); }} style={{ width: 150 }} />
        </div>
      </div>
      <Async q={q} rows={8}>{r => (
        <>
          <p className="muted" style={{ marginBottom: 12 }}>{fmtDate(r.from)} to {fmtDate(r.to)} · {r.invoices} invoices</p>
          <div className="grid cols-4">
            <Stat label="Revenue" value={money(r.revenue)} tone="ok" hint="sales after discounts" />
            <Stat label="Gross profit" value={money(r.grossProfit)} hint="revenue minus cost of meat" />
            <Stat label="Expenses" value={money(r.expenses)} tone="bad" />
            <Stat label="Net profit" value={money(r.netProfit)} tone={r.netProfit < 0 ? 'bad' : 'ok'} hint={`${r.margin}% of revenue`} />
          </div>
          <div className="grid cols-main mt">
            <Card title="Profit and loss" flush>
              <table>
                <tbody>
                  <tr><td>Sales before discount</td><td className="right">{money(r.gross)}</td></tr>
                  <tr><td>Discounts given</td><td className="right">- {money(r.discounts)}</td></tr>
                  <tr><td><strong>Revenue</strong></td><td className="right"><strong>{money(r.revenue)}</strong></td></tr>
                  <tr><td>Cost of meat sold</td><td className="right">- {money(r.cogs)}</td></tr>
                  <tr><td><strong>Gross profit</strong></td><td className="right"><strong>{money(r.grossProfit)}</strong></td></tr>
                  <tr><td>Operating expenses</td><td className="right">- {money(r.expenses)}</td></tr>
                </tbody>
                <tfoot><tr><td>Net profit</td><td className={'right ' + (r.netProfit < 0 ? 'bad-text' : 'ok-text')}>{money(r.netProfit)}</td></tr></tfoot>
              </table>
            </Card>
            <Card title="Where the money went"><Donut data={r.categories.map(c => ({ label: c.category, value: c.amount }))} /></Card>
          </div>
          <Card title="Sales and expenses by day" className="mt"><BarChart data={r.days} /></Card>
          <div className="grid cols-main mt">
            <Card title="Products" flush>
              <table className="responsive">
                <thead><tr><th>Product</th><th className="right">Sold</th><th className="right">Revenue</th><th className="right">Cost</th><th className="right">Profit</th></tr></thead>
                <tbody>{r.products.length === 0 ? <tr><td colSpan="5" className="muted">No sales in this period.</td></tr> : r.products.map(p => (
                  <tr key={p.product}><td className="title" data-label="Product"><strong>{p.product}</strong></td><td className="right" data-label="Sold">{kg(p.kg)}</td>
                    <td className="right" data-label="Revenue">{money(p.revenue)}</td><td className="right" data-label="Cost">{money(p.cost)}</td>
                    <td className={'right ' + (p.profit < 0 ? 'bad-text' : '')} data-label="Profit">{money(p.profit)}</td></tr>
                ))}</tbody>
              </table>
            </Card>
            <Card title="Top customers"><Ranked rows={r.customers.map(c => ({ label: `${c.name} · ${c.invoices}`, value: c.total }))} /></Card>
          </div>
        </>
      )}</Async>
    </>
  );
}
