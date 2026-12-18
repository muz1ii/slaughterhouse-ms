const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { MGR } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { str, optStr } = require('../utils/validate');
const { nextId } = require('../services/ids');

const fields = b => ({ name: str(b.name, 'Name'), phone: optStr(b.phone, 30), address: optStr(b.address, 100) });

router.get('/', ...read(MGR, () => db.list('suppliers')));

router.post('/', ...write(MGR, async ({ body, log }) => {
  const id = await nextId('SP');
  await db.insert('suppliers', { _id: id, ...fields(body) });
  log(`Added supplier ${id}`);
  return { id };
}));

router.put('/:id', ...write(MGR, async ({ body, params, log }) => {
  const r = await db.update('suppliers', { _id: params.id }, { $set: fields(body) });
  if (!r.matched) throw httpError(404, 'Supplier not found');
  log(`Edited supplier ${params.id}`);
}));

router.delete('/:id', ...write(MGR, async ({ params, log }) => {
  await db.remove('suppliers', { _id: params.id });
  log(`Deleted supplier ${params.id}`);
}));

module.exports = router;
