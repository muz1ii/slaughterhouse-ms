const db = require('../db');
const { auth } = require('./auth');
const { httpError } = require('../utils/errors');

const allow = (roles, req) => { if (!roles.includes(req.user.role)) throw httpError(403, 'Your role cannot do this'); };

// Read-only route: no transaction.
const read = (roles, fn) => [auth, async (req, res, next) => {
  try {
    allow(roles, req);
    res.json(await fn({ body: req.body || {}, params: req.params, query: req.query, user: req.user }));
  } catch (e) { next(e); }
}];

// Write route: runs in one database transaction together with its audit-log entry.
// Handlers call log('what happened') so the audit trail says something useful.
const write = (roles, fn) => [auth, async (req, res, next) => {
  try {
    allow(roles, req);
    const data = await db.transaction(async () => {
      const logs = [];
      const result = await fn({ body: req.body || {}, params: req.params, query: req.query, user: req.user, log: m => logs.push(m) });
      await db.insert('audit', { at: new Date().toISOString(), user: req.user.u, action: logs.join('; ') || `${req.method} ${req.path}` });
      return result;
    });
    res.json(data === undefined ? { ok: true } : data);
  } catch (e) { next(e); }
}];

module.exports = { read, write };
