const router = require('express').Router();
const db = require('../db');
const { read } = require('../middleware/route');
const { ADM } = require('../middleware/auth');

router.get('/', ...read(ADM, async ({ query }) => {
  const limit = Math.min(Number(query.limit) || 200, 500);
  const rows = await db.find('audit', {}, { sort: { at: -1 }, limit });
  return rows.map(r => ({ id: String(r._id), at: r.at, user: r.user, action: r.action }));
}));

module.exports = router;
