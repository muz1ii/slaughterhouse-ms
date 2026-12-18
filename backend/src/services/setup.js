const bcrypt = require('bcryptjs');
const db = require('../db');
const cfg = require('../config');
const { seedDemoData } = require('./seed');

// First run only: create the starter accounts and (optionally) demo data in one transaction.
async function firstRun() {
  await db.transaction(async () => {
    if (await db.findOne('meta', { _id: 'setup' })) return;
    const now = new Date().toISOString();
    const accounts = [
      ['admin', 'Administrator', 'ADMIN_PASSWORD', 'admin123', 'ADMIN'],
      ['manager', 'Manager', 'MANAGER_PASSWORD', 'manager123', 'MANAGER'],
      ['cashier', 'Cashier', 'STAFF_PASSWORD', 'cashier123', 'STAFF'],
    ];
    for (const [u, name, key, fallback, role] of accounts) {
      await db.insert('users', { _id: u, name, hash: bcrypt.hashSync(cfg.password(key, fallback), 10), role, active: true, createdAt: now });
    }
    if (cfg.SEED_DEMO || db.name === 'memory') await seedDemoData();
    else await db.insert('counters', [{ _id: 'seq', n: 100 }, { _id: 'inv', n: 1000 }]);
    await db.insert('meta', { _id: 'setup' });
  });
}

// Safe to run on every start: makes sure the invoice counter and indexes exist.
async function prepare() {
  if (!(await db.findOne('counters', { _id: 'inv' }))) {
    const sales = await db.find('sales');
    const max = Math.max(1000, ...sales.map(s => parseInt(String(s._id).replace(/\D/g, ''), 10) || 0));
    try { await db.insert('counters', { _id: 'inv', n: max }); } catch (e) { if (e.code !== 11000) throw e; }
  }
  await Promise.all([
    db.index('sales', { cid: 1 }), db.index('sales', { date: 1 }), db.index('expenses', { date: 1 }),
    db.index('audit', { at: -1 }),
  ]);
}

let ready;
const init = () => ready || (ready = (async () => {
  await db.connect();
  await firstRun();
  await prepare();
})().catch(e => { ready = null; throw e; }));

module.exports = { init, seedDemoData: () => db.transaction(seedDemoData) };
