const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { MGR } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { str, num, date, oneOf } = require('../utils/validate');
const { nextId, TYPE_ITEM } = require('../services/ids');

const fields = b => ({
  type: oneOf(str(b.type, 'Type'), Object.keys(TYPE_ITEM), 'Animal type'),
  breed: str(b.breed, 'Breed'),
  wt: num(b.wt, 'Weight', { min: 0.001, max: 5000 }),
  supplier: str(b.supplier, 'Supplier'),
  price: num(b.price, 'Price', { max: 1e8 }),
  date: date(b.date),
});

async function editable(id, word) {
  const a = await db.get('livestock', id);
  if (!a) throw httpError(404, 'Animal not found');
  if (a.status === 'Slaughtered') throw httpError(409, `Slaughtered animals cannot be ${word}`);
  return a;
}

router.get('/', ...read(MGR, () => db.list('livestock', {}, { sort: { date: -1, _id: -1 } })));

router.post('/', ...write(MGR, async ({ body, log }) => {
  const id = await nextId('A');
  await db.insert('livestock', { _id: id, ...fields(body), status: 'Received' });
  log(`Received animal ${id}`);
  return { id };
}));

router.put('/:id', ...write(MGR, async ({ body, params, log }) => {
  await editable(params.id, 'edited');
  await db.update('livestock', { _id: params.id }, { $set: fields(body) });
  log(`Edited animal ${params.id}`);
}));

router.delete('/:id', ...write(MGR, async ({ params, log }) => {
  await editable(params.id, 'deleted');
  await db.remove('livestock', { _id: params.id });
  log(`Deleted animal ${params.id}`);
}));

router.post('/:id/status', ...write(MGR, async ({ body, params, log }) => {
  const status = oneOf(body.status, ['Approved', 'Rejected'], 'Status');
  const r = await db.update('livestock', { _id: params.id, status: 'Received' }, { $set: { status } });
  if (!r.matched) throw httpError(409, 'Only newly received animals can be approved or rejected');
  log(`${status} animal ${params.id}`);
}));

module.exports = router;
