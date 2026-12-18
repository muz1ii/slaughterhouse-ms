const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { ALL } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { num, date, r2, r3 } = require('../utils/validate');
const { nextInvoice, BY_PRODUCTS } = require('../services/ids');
const { presentSale } = require('../services/calc');
const { today } = require('../utils/dates');

router.get('/', ...read(ALL, async ({ query, user }) => {
  const filter = {};
  if (query.cid) filter.cid = String(query.cid);
  if (query.from || query.to) filter.date = { ...(query.from && { $gte: date(query.from) }), ...(query.to && { $lte: date(query.to) }) };
  const sales = await db.find('sales', filter, { sort: { date: -1, _id: -1 } });
  return sales.map(s => presentSale(s, user.role !== 'STAFF'));
}));

router.get('/:id', ...read(ALL, async ({ params, user }) => {
  const s = await db.findOne('sales', { _id: params.id });
  if (!s) throw httpError(404, 'Invoice not found');
  const customer = await db.get('customers', s.cid);
  return { sale: presentSale(s, user.role !== 'STAFF'), customer };
}));

// A sale can have several products. The server checks stock, takes cost from stock and keeps the books straight.
router.post('/', ...write(ALL, async ({ body, user, log }) => {
  const c = await db.get('customers', body.cid);
  if (!c) throw httpError(400, 'Choose a customer');
  const lines = Array.isArray(body.items) ? body.items : [];
  if (!lines.length || lines.length > 30) throw httpError(400, 'Add at least one product');

  const wanted = new Map();
  const items = [];
  for (const l of lines) {
    const it = await db.get('inventory', l.inv);
    if (!it || BY_PRODUCTS.includes(it.id)) throw httpError(400, 'Choose a meat product');
    const kg = num(l.kg, 'Quantity', { min: 0.001, max: 1e5 });
    const price = num(l.price, 'Price', { min: 0.01, max: 1e7 });
    const total = r3((wanted.get(it.id) || 0) + kg);
    if (total > it.kg + 1e-9) throw httpError(400, `Only ${it.kg.toFixed(1)} kg of ${it.id} in stock`);
    wanted.set(it.id, total);
    items.push({ inv: it.id, kg, price, cost: it.cost });
  }
  const disc = num(body.disc ?? 0, 'Discount', { max: 1e9 });
  const paid = num(body.paid ?? 0, 'Paid amount', { max: 1e9 });
  const gross = items.reduce((a, i) => a + i.kg * i.price, 0);
  const total = r2(gross - disc);
  if (total < 0 || disc > gross) throw httpError(400, 'Discount is more than the bill');
  if (paid > total + 0.005) throw httpError(400, 'Paid amount is more than the bill');

  const id = await nextInvoice();
  const sale = { _id: id, date: today(), cid: c.id, disc, paid, by: user.u, createdAt: new Date().toISOString(), items };
  await db.insert('sales', sale);
  for (const [inv, kg] of wanted) {
    const it = await db.get('inventory', inv);
    await db.update('inventory', { _id: inv }, { $set: { kg: r3(it.kg - kg) } });
  }
  log(`Sale ${id} Rs ${total} to ${c.id}`);
  return { id, total };
}));

module.exports = router;
