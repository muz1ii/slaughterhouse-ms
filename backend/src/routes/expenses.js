const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { MGR } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { str, optStr, num, date, oneOf } = require('../utils/validate');
const { nextId, CATEGORIES } = require('../services/ids');

const fields = b => ({
  cat: oneOf(str(b.cat, 'Category'), CATEGORIES, 'Category'),
  desc: optStr(b.desc, 100),
  amt: num(b.amt, 'Amount', { min: 0.01, max: 1e9 }),
  date: date(b.date),
});

router.get('/', ...read(MGR, () => db.list('expenses', {}, { sort: { date: -1, _id: -1 } })));

router.post('/', ...write(MGR, async ({ body, user, log }) => {
  const id = await nextId('E');
  await db.insert('expenses', { _id: id, ...fields(body), by: user.u });
  log(`Added expense ${id}`);
  return { id };
}));

router.put('/:id', ...write(MGR, async ({ body, params, log }) => {
  const r = await db.update('expenses', { _id: params.id }, { $set: fields(body) });
  if (!r.matched) throw httpError(404, 'Expense not found');
  log(`Edited expense ${params.id}`);
}));

router.delete('/:id', ...write(MGR, async ({ params, log }) => {
  await db.remove('expenses', { _id: params.id });
  log(`Deleted expense ${params.id}`);
}));

module.exports = router;
