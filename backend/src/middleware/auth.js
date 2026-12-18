const jwt = require('jsonwebtoken');
const db = require('../db');
const { SECRET } = require('../config');
const { httpError } = require('../utils/errors');

const ROLES = { ADMIN: 'ADMIN', MANAGER: 'MANAGER', STAFF: 'STAFF' };
const MGR = ['ADMIN', 'MANAGER'];
const ALL = ['ADMIN', 'MANAGER', 'STAFF'];
const ADM = ['ADMIN'];

// Users are re-checked on every request (so a disabled account is locked out quickly),
// but cached for a few seconds to keep the API fast.
const cache = new Map();
const TTL = 10000;
const invalidateUser = id => cache.delete(id);

async function loadUser(id) {
  const hit = cache.get(id);
  if (hit && hit.exp > Date.now()) return hit.user;
  const u = await db.findOne('users', { _id: id });
  const user = u && u.active !== false ? { u: u._id, name: u.name || u._id, role: u.role, v: u.v || 0 } : null;
  cache.set(id, { user, exp: Date.now() + TTL });
  return user;
}

async function auth(req, res, next) {
  try {
    let token;
    try { token = jwt.verify((req.headers.authorization || '').slice(7), SECRET, { algorithms: ['HS256'] }); }
    catch { throw httpError(401, 'Please sign in'); }
    const user = await loadUser(token.u);
    if (!user || user.v !== (token.v || 0)) throw httpError(401, 'Please sign in');
    req.user = user;
    next();
  } catch (e) { next(e); }
}

const sign = u => jwt.sign({ u: u._id, role: u.role, v: u.v || 0 }, SECRET, { expiresIn: '12h', algorithm: 'HS256' });

module.exports = { auth, sign, invalidateUser, ROLES, MGR, ALL, ADM };
