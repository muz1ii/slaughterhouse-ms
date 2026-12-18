// In-memory database used for local demos and fast tests when MONGODB_URI is not set.
// It supports exactly the operations the app needs, including rolling back a failed transaction.
const { AsyncLocalStorage } = require('node:async_hooks');

let store = new Map();
let counter = 0;
let chain = Promise.resolve();
const als = new AsyncLocalStorage();

const rows = c => { if (!store.has(c)) store.set(c, []); return store.get(c); };

const matchOps = (x, ops) => Object.entries(ops).every(([op, y]) => {
  switch (op) {
    case '$gte': return x >= y;
    case '$lte': return x <= y;
    case '$gt': return x > y;
    case '$lt': return x < y;
    case '$ne': return x !== y;
    case '$in': return y.includes(x);
    default: throw new Error('Unsupported operator ' + op);
  }
});
const match = (doc, f) => Object.entries(f).every(([k, v]) =>
  v && typeof v === 'object' && !(v instanceof Date) ? matchOps(doc[k], v) : doc[k] === v);

const sorter = sort => (a, b) => {
  for (const [k, dir] of Object.entries(sort)) {
    if (a[k] < b[k]) return -dir;
    if (a[k] > b[k]) return dir;
  }
  return 0;
};

module.exports = {
  name: 'memory',
  async connect() {},
  async close() {},
  async find(c, filter = {}, { sort = { _id: 1 }, limit } = {}) {
    const list = rows(c).filter(d => match(d, filter)).sort(sorter(sort)).map(d => structuredClone(d));
    return limit ? list.slice(0, limit) : list;
  },
  async findOne(c, filter) {
    const d = rows(c).find(x => match(x, filter));
    return d ? structuredClone(d) : null;
  },
  async insert(c, docs) {
    const list = Array.isArray(docs) ? docs : [docs];
    for (const d of list) {
      const doc = structuredClone(d);
      if (doc._id === undefined) doc._id = 'm' + (++counter).toString(36).padStart(6, '0');
      if (rows(c).some(x => x._id === doc._id)) throw Object.assign(new Error('Duplicate key'), { code: 11000 });
      rows(c).push(doc);
    }
  },
  async update(c, filter, ops) {
    const d = rows(c).find(x => match(x, filter));
    if (!d) return { matched: 0 };
    Object.assign(d, structuredClone(ops.$set || {}));
    for (const [k, v] of Object.entries(ops.$inc || {})) d[k] = (d[k] || 0) + v;
    return { matched: 1 };
  },
  async remove(c, filter = {}) {
    const before = rows(c).length;
    store.set(c, rows(c).filter(d => !match(d, filter)));
    return before - rows(c).length;
  },
  async count(c, filter = {}) { return rows(c).filter(d => match(d, filter)).length; },
  async seq(name) {
    let d = rows('counters').find(x => x._id === name);
    if (!d) { d = { _id: name, n: 0 }; rows('counters').push(d); }
    d.n += 1;
    return d.n;
  },
  async index() {},
  transaction(fn) {
    if (als.getStore()) return fn();
    const run = async () => {
      const snapshot = structuredClone(store);
      try { return await als.run(true, fn); }
      catch (e) { store = snapshot; throw e; }
    };
    const p = chain.then(run, run);
    chain = p.catch(() => {});
    return p;
  },
};
