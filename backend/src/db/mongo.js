const { MongoClient } = require('mongodb');
const { AsyncLocalStorage } = require('node:async_hooks');
const { MONGODB_URI, DB_NAME } = require('../config');

let client;
let db;
const als = new AsyncLocalStorage();
// Inside a transaction every call automatically joins the same session.
const S = () => ({ session: als.getStore() });
const col = c => db.collection(c);

module.exports = {
  name: 'mongodb',
  async connect() {
    if (db) return;
    const c = new MongoClient(MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    await c.connect();
    client = c;
    db = c.db(DB_NAME);
  },
  async close() { if (client) await client.close(); client = db = undefined; },
  find(c, filter = {}, { sort = { _id: 1 }, limit } = {}) {
    let cur = col(c).find(filter, S()).sort(sort);
    if (limit) cur = cur.limit(limit);
    return cur.toArray();
  },
  findOne: (c, filter) => col(c).findOne(filter, S()),
  async insert(c, docs) {
    if (Array.isArray(docs)) { if (docs.length) await col(c).insertMany(docs, S()); }
    else await col(c).insertOne(docs, S());
  },
  async update(c, filter, ops) { return { matched: (await col(c).updateOne(filter, ops, S())).matchedCount }; },
  async remove(c, filter = {}) { return (await col(c).deleteMany(filter, S())).deletedCount; },
  count: (c, filter = {}) => col(c).countDocuments(filter, S()),
  async seq(name) {
    const r = await col('counters').findOneAndUpdate({ _id: name }, { $inc: { n: 1 } },
      { ...S(), upsert: true, returnDocument: 'after' });
    return r.n;
  },
  index: (c, spec, opts) => col(c).createIndex(spec, opts),
  async transaction(fn) {
    if (als.getStore()) return fn();
    let result;
    await client.withSession(s => s.withTransaction(async () => { result = await als.run(s, fn); }));
    return result;
  },
};
