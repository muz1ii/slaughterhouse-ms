const router = require('express').Router();
const db = require('../db');
const { read, write } = require('../middleware/route');
const { MGR } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { num, date, r3 } = require('../utils/validate');
const { nextId, TYPE_ITEM } = require('../services/ids');

router.get('/', ...read(MGR, () => db.list('slaughter', {}, { sort: { date: -1, _id: -1 } })));

// One slaughter: animal -> meat, bones, fat in stock. Stock cost is a weighted average.
router.post('/', ...write(MGR, async ({ body, user, log }) => {
  const a = await db.get('livestock', body.aid);
  if (!a) throw httpError(400, 'Choose an animal');
  if (!['Received', 'Approved'].includes(a.status)) throw httpError(409, `This animal is not available for slaughter (status: ${a.status})`);
  const meat = num(body.meat, 'Meat yield', { min: 0.001, max: a.wt });
  const bones = num(body.bones, 'Bones', { max: a.wt });
  const fat = num(body.fat, 'Fat', { max: a.wt });
  const waste = num(body.waste, 'Wastage', { max: a.wt });
  const d = date(body.date);
  if (meat + bones + fat + waste > a.wt + 1e-9) throw httpError(400, `Total output cannot exceed live weight (${a.wt} kg)`);

  const item = await db.get('inventory', TYPE_ITEM[a.type]);
  if (!item) throw httpError(500, 'Stock item is missing');
  const cost = (item.kg * item.cost + a.price) / (item.kg + meat);
  await db.update('inventory', { _id: item.id }, { $set: { kg: r3(item.kg + meat), cost } });
  await db.update('inventory', { _id: 'Bones' }, { $inc: { kg: bones } });
  await db.update('inventory', { _id: 'Fat' }, { $inc: { kg: fat } });
  await db.update('livestock', { _id: a.id }, { $set: { status: 'Slaughtered' } });
  const id = await nextId('S');
  await db.insert('slaughter', { _id: id, aid: a.id, date: d, live: a.wt, meat, bones, fat, waste, by: user.u });
  log(`Slaughtered ${a.id}: ${meat} kg ${item.id}`);
  return { id };
}));

module.exports = router;
