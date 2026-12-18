const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { MGR, ALL } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { str, optStr, num, oneOf, r2 } = require('../utils/validate');
const { nextId } = require('../services/ids');
const { saleTotals, presentSale, balances } = require('../services/calc');
const { today } = require('../utils/dates');

const TYPES = ['Retail', 'Wholesale', 'Business'];
const fields = b => ({ name: str(b.name, 'Name'), phone: optStr(b.phone, 30), type: oneOf(str(b.type, 'Type'), TYPES, 'Customer type') });

router.get('/', ...read(ALL, async () => {
  const [customers, sales] = await Promise.all([db.list('customers'), db.find('sales')]);
  const bal = balances(sales);
  const last = {};
  for (const s of sales) if (!last[s.cid] || s.date > last[s.cid]) last[s.cid] = s.date;
  return customers.map(c => ({ ...c, balance: bal[c.id] || 0, lastSale: last[c.id] || null }));
}));

router.get('/:id', ...read(ALL, async ({ params, user }) => {
  const c = await db.get('customers', params.id);
  if (!c) throw httpError(404, 'Customer not found');
  const [sales, payments] = await Promise.all([db.find('sales', { cid: c.id }, { sort: { date: -1, _id: -1 } }),
    db.find('payments', { cid: c.id }, { sort: { date: -1, _id: -1 } })]);
  return {
    customer: c,
    balance: balances(sales)[c.id] || 0,
    sales: sales.map(s => presentSale(s, user.role !== 'STAFF')),
    payments: payments.map(p => ({ id: String(p._id), amt: p.amt, date: p.date, by: p.by || '' })),
  };
}));

router.post('/', ...write(ALL, async ({ body, log }) => {
  const id = await nextId('C');
  await db.insert('customers', { _id: id, ...fields(body) });
  log(`Added customer ${id}`);
  return { id };
}));

router.put('/:id', ...write(MGR, async ({ body, params, log }) => {
  const r = await db.update('customers', { _id: params.id }, { $set: fields(body) });
  if (!r.matched) throw httpError(404, 'Customer not found');
  log(`Edited customer ${params.id}`);
}));

router.delete('/:id', ...write(MGR, async ({ params, log }) => {
  if (await db.findOne('sales', { cid: params.id })) throw httpError(409, 'This customer has sales history and cannot be deleted');
  await db.remove('customers', { _id: params.id });
  log(`Deleted customer ${params.id}`);
}));

// A payment is applied to the oldest unpaid invoices first
router.post('/:id/payment', ...write(ALL, async ({ body, params, user, log }) => {
  if (!(await db.get('customers', params.id))) throw httpError(404, 'Customer not found');
  const sales = await db.find('sales', { cid: params.id }, { sort: { date: 1, _id: 1 } });
  const open = sales.filter(s => saleTotals(s).due > 0.005);
  const owed = r2(open.reduce((a, s) => a + saleTotals(s).due, 0));
  let rest = num(body.amt, 'Amount', { min: 0.01, max: 1e9 });
  if (rest > owed + 0.005) throw httpError(400, 'Amount is more than the outstanding balance');
  await db.insert('payments', { cid: params.id, amt: rest, date: today(), by: user.u });
  for (const s of open) {
    const x = Math.min(rest, saleTotals(s).due);
    await db.update('sales', { _id: s._id }, { $inc: { paid: r2(x) } });
    rest = r2(rest - x);
    if (rest <= 0) break;
  }
  log(`Payment Rs ${body.amt} from ${params.id}`);
}));

module.exports = router;
