const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { MGR, ALL } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { num, r3 } = require('../utils/validate');

// Cashiers see stock levels but not what the meat cost
router.get('/', ...read(ALL, async ({ user }) => {
  const items = await db.list('inventory');
  return user.role === 'STAFF' ? items.map(({ cost, ...i }) => i) : items;
}));

router.post('/:id/adjust', ...write(MGR, async ({ body, params, log }) => {
  const it = await db.get('inventory', params.id);
  if (!it) throw httpError(404, 'Stock item not found');
  const d = num(body.d ?? 0, 'Change', { min: -1e6, max: 1e6 });
  const min = num(body.min ?? it.min, 'Minimum level', { max: 1e6 });
  if (it.kg + d < 0) throw httpError(400, 'Stock cannot go below zero');
  await db.update('inventory', { _id: it.id }, { $set: { kg: r3(it.kg + d), min } });
  log(`Adjusted ${it.id} by ${d} kg${body.reason ? ` (${String(body.reason).slice(0, 60)})` : ''}`);
}));

module.exports = router;
