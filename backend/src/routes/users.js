const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { read, write } = require('../middleware/route');
const { ADM, ALL, invalidateUser } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { str, oneOf } = require('../utils/validate');

const present = u => ({ id: String(u._id), name: u.name || u._id, role: u.role, active: u.active !== false,
  createdAt: u.createdAt || null, lastLogin: u.lastLogin || null });
const password = v => {
  v = String(v || '');
  if (v.length < 8 || v.length > 72) throw httpError(400, 'Password must be 8 to 72 characters');
  return bcrypt.hash(v, 10);
};
const activeAdmins = async () => (await db.find('users', { role: 'ADMIN' })).filter(u => u.active !== false);

router.get('/', ...read(ADM, async () => (await db.find('users')).map(present)));

router.post('/', ...write(ADM, async ({ body, log }) => {
  const id = String(body.username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.]{3,30}$/.test(id)) throw httpError(400, 'Username: 3 to 30 letters, numbers, dot or underscore');
  const role = oneOf(body.role, ALL, 'Role');
  const name = str(body.name || id, 'Name', 60);
  if (await db.findOne('users', { _id: id })) throw httpError(409, 'Username already exists');
  await db.insert('users', { _id: id, name, role, hash: await password(body.password), active: true, createdAt: new Date().toISOString() });
  log(`Created user ${id} (${role})`);
  return { id };
}));

router.put('/:id', ...write(ADM, async ({ body, params, user, log }) => {
  const u = await db.findOne('users', { _id: params.id });
  if (!u) throw httpError(404, 'User not found');
  const role = oneOf(body.role ?? u.role, ALL, 'Role');
  const active = body.active === undefined ? u.active !== false : !!body.active;
  const name = str(body.name ?? u.name ?? u._id, 'Name', 60);
  const losesAdmin = u.role === 'ADMIN' && u.active !== false && (role !== 'ADMIN' || !active);
  if (u._id === user.u && losesAdmin) throw httpError(409, 'You cannot remove your own admin access');
  if (losesAdmin && (await activeAdmins()).length <= 1) throw httpError(409, 'At least one active admin is required');
  await db.update('users', { _id: u._id }, { $set: { name, role, active } });
  invalidateUser(u._id);
  log(`Updated user ${u._id}`);
}));

router.post('/:id/password', ...write(ADM, async ({ body, params, log }) => {
  if (!(await db.findOne('users', { _id: params.id }))) throw httpError(404, 'User not found');
  await db.update('users', { _id: params.id }, { $set: { hash: await password(body.password) }, $inc: { v: 1 } });
  invalidateUser(params.id);
  log(`Reset password of ${params.id}`);
}));

router.delete('/:id', ...write(ADM, async ({ params, user, log }) => {
  const u = await db.findOne('users', { _id: params.id });
  if (!u) throw httpError(404, 'User not found');
  if (u._id === user.u) throw httpError(409, 'You cannot delete your own account');
  if (u.role === 'ADMIN' && u.active !== false && (await activeAdmins()).length <= 1) throw httpError(409, 'At least one active admin is required');
  await db.remove('users', { _id: u._id });
  invalidateUser(u._id);
  log(`Deleted user ${u._id}`);
}));

module.exports = router;
