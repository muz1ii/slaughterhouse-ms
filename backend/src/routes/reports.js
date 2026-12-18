const router = require('express').Router();
const db = require('../db');
const { read } = require('../middleware/route');
const { MGR, ALL } = require('../middleware/auth');
const { date, r2 } = require('../utils/validate');
const { saleTotals, presentSale, balances } = require('../services/calc');
const { today, daysAgo, monthStart } = require('../utils/dates');

const sum = (list, f) => r2(list.reduce((a, x) => a + f(x), 0));
const range = (from, to) => d => d >= from && d <= to;

function byProduct(sales) {
  const map = {};
  for (const s of sales) for (const i of s.items) {
    const p = map[i.inv] ||= { product: i.inv, kg: 0, revenue: 0, cost: 0 };
    p.kg += i.kg; p.revenue += i.kg * i.price; p.cost += i.kg * (i.cost || 0);
  }
  return Object.values(map).map(p => ({ ...p, kg: r2(p.kg), revenue: r2(p.revenue), cost: r2(p.cost), profit: r2(p.revenue - p.cost) }))
    .sort((a, b) => b.revenue - a.revenue);
}

// Home screen numbers. Cashiers get a reduced version without cost, profit or expenses.
router.get('/dashboard', ...read(ALL, async ({ user }) => {
  const mgr = user.role !== 'STAFF';
  const t = today(), m = monthStart(), start = daysAgo(13);
  const [sales, inventory, expenses, livestock, customers] = await Promise.all([
    db.find('sales', {}, { sort: { date: -1, _id: -1 } }), db.list('inventory'),
    mgr ? db.find('expenses') : [], mgr ? db.list('livestock') : [], db.find('customers'),
  ]);
  const todays = sales.filter(s => s.date === t), month = sales.filter(s => s.date >= m);
  const monthExp = expenses.filter(e => e.date >= m);
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = daysAgo(i);
    days.push({ date: d, sales: sum(sales.filter(s => s.date === d), s => saleTotals(s).total),
      ...(mgr && { expenses: sum(expenses.filter(e => e.date === d), e => e.amt) }) });
  }
  const meat = inventory.filter(i => !['Bones', 'Fat'].includes(i.id));
  const out = {
    today: { sales: sum(todays, s => saleTotals(s).total), invoices: todays.length },
    month: { sales: sum(month, s => saleTotals(s).total), invoices: month.length },
    receivables: r2(Object.values(balances(sales)).reduce((a, b) => a + Math.max(b, 0), 0)),
    customers: customers.length,
    lowStock: inventory.filter(i => i.kg <= i.min).map(i => ({ id: i.id, kg: i.kg, min: i.min })),
    stock: meat.map(i => ({ id: i.id, kg: i.kg, min: i.min })),
    days, since: start,
    recent: sales.slice(0, 6).map(s => presentSale(s, mgr)),
    products: byProduct(month).map(p => ({ product: p.product, kg: p.kg, revenue: p.revenue })),
  };
  if (mgr) {
    out.month.gross = sum(month, s => saleTotals(s).profit);
    out.month.expenses = sum(monthExp, e => e.amt);
    out.month.net = r2(out.month.gross - out.month.expenses);
    out.today.profit = sum(todays, s => saleTotals(s).profit);
    out.stockValue = r2(meat.reduce((a, i) => a + i.kg * i.cost, 0));
    out.livestock = livestock.reduce((o, a) => ({ ...o, [a.status]: (o[a.status] || 0) + 1 }), {});
  }
  return out;
}));

// Profit and loss for any period
router.get('/reports/summary', ...read(MGR, async ({ query }) => {
  const from = query.from ? date(query.from) : monthStart();
  const to = query.to ? date(query.to) : today();
  const inR = range(from, to);
  const [allSales, allExp, customers] = await Promise.all([db.find('sales'), db.find('expenses'), db.list('customers')]);
  const sales = allSales.filter(s => inR(s.date)), expenses = allExp.filter(e => inR(e.date));
  const gross = sum(sales, s => saleTotals(s).gross), discounts = sum(sales, s => s.disc);
  const revenue = r2(gross - discounts), cogs = sum(sales, s => saleTotals(s).cost);
  const totalExp = sum(expenses, e => e.amt);
  const cats = {};
  for (const e of expenses) cats[e.cat] = r2((cats[e.cat] || 0) + e.amt);
  const names = Object.fromEntries(customers.map(c => [c.id, c.name]));
  const cust = {};
  for (const s of sales) { const c = cust[s.cid] ||= { id: s.cid, name: names[s.cid] || s.cid, invoices: 0, total: 0 }; c.invoices++; c.total = r2(c.total + saleTotals(s).total); }
  const days = [];
  for (let d = new Date(from + 'T00:00:00Z'), n = 0; d <= new Date(to + 'T00:00:00Z') && n < 366; d = new Date(d.getTime() + 864e5), n++) {
    const k = d.toISOString().slice(0, 10);
    const ds = sales.filter(s => s.date === k), de = expenses.filter(e => e.date === k);
    days.push({ date: k, sales: sum(ds, s => saleTotals(s).total), expenses: sum(de, e => e.amt) });
  }
  return {
    from, to, invoices: sales.length, gross, discounts, revenue, cogs, grossProfit: r2(revenue - cogs),
    expenses: totalExp, netProfit: r2(revenue - cogs - totalExp), margin: revenue ? r2((revenue - cogs - totalExp) / revenue * 100) : 0,
    products: byProduct(sales),
    categories: Object.entries(cats).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    customers: Object.values(cust).sort((a, b) => b.total - a.total).slice(0, 8),
    days,
  };
}));

module.exports = router;
