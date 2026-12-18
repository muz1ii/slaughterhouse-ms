const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { auth, sign, invalidateUser } = require('../middleware/auth');
const { write, read } = require('../middleware/route');
const { ALL } = require('../middleware/auth');
const { httpError } = require('../utils/errors');

const DUMMY = bcrypt.hashSync('no-such-user', 10);
const publicUser = u => ({ username: u._id, name: u.name || u._id, role: u.role });

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const u = await db.findOne('users', { _id: String(username || '').trim().toLowerCase().slice(0, 40) });
    const ok = await bcrypt.compare(String(password || '').slice(0, 72), u ? u.hash : DUMMY);
    if (!u || !ok) throw httpError(401, 'Wrong username or password');
    if (u.active === false) throw httpError(403, 'This account is disabled. Ask the administrator.');
    const now = new Date().toISOString();
    await db.update('users', { _id: u._id }, { $set: { lastLogin: now } });
    await db.insert('audit', { at: now, user: u._id, action: 'Signed in' });
    res.json({ token: sign(u), user: publicUser(u) });
  } catch (e) { next(e); }
});

router.get('/me', ...read(ALL, async ({ user }) => ({ user: { username: user.u, name: user.name, role: user.role } })));

router.post('/password', ...write(ALL, async ({ body, user, log }) => {
  const u = await db.findOne('users', { _id: user.u });
  if (!u || !(await bcrypt.compare(String(body.current || ''), u.hash))) throw httpError(400, 'Current password is wrong');
  const pw = String(body.password || '');
  if (pw.length < 8 || pw.length > 72) throw httpError(400, 'New password must be 8 to 72 characters');
  await db.update('users', { _id: u._id }, { $set: { hash: await bcrypt.hash(pw, 10) }, $inc: { v: 1 } });
  invalidateUser(u._id);
  log('Changed own password');
  return { token: sign({ ...u, v: (u.v || 0) + 1 }) };
}));

module.exports = router;
