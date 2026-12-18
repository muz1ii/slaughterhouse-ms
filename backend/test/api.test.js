// Runs against the in-memory database by default.
// TEST_MONGO=1 npm test  -> runs the same tests against a real MongoDB (replica set) started by mongodb-memory-server.
process.env.SKIP_ENV_FILE = '1';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let app, server, base, mongod;
const tokens = {};

async function call(method, url, body, token) {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) };
}
const as = role => (m, u, b) => call(m, u, b, tokens[role]);

before(async () => {
  if (process.env.TEST_MONGO) {
    const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
    mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    process.env.MONGODB_URI = mongod.getUri();
    process.env.MONGODB_DB = 'test';
  }
  app = require('../src/app');
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
  for (const [role, u] of [['ADMIN', 'admin'], ['MANAGER', 'manager'], ['STAFF', 'cashier']]) {
    const r = await call('POST', '/api/auth/login', { username: u, password: u + '123' });
    assert.equal(r.status, 200, 'login ' + u);
    tokens[role] = r.data.token;
  }
});
after(async () => { server.close(); await app.close(); if (mongod) await mongod.stop(); });

test('health works without signing in', async () => {
  const r = await call('GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, true);
});

test('wrong password and missing token are refused', async () => {
  assert.equal((await call('POST', '/api/auth/login', { username: 'admin', password: 'nope' })).status, 401);
  assert.equal((await call('GET', '/api/customers')).status, 401);
  assert.equal((await call('GET', '/api/customers', undefined, 'garbage')).status, 401);
});

test('there is no lockout after repeated wrong passwords', async () => {
  for (let i = 0; i < 8; i++) await call('POST', '/api/auth/login', { username: 'admin', password: 'bad' + i });
  assert.equal((await call('POST', '/api/auth/login', { username: 'admin', password: 'admin123' })).status, 200);
});

test('roles are enforced on the server', async () => {
  assert.equal((await as('STAFF')('GET', '/api/expenses')).status, 403);
  assert.equal((await as('STAFF')('GET', '/api/livestock')).status, 403);
  assert.equal((await as('STAFF')('GET', '/api/users')).status, 403);
  assert.equal((await as('MANAGER')('GET', '/api/users')).status, 403);
  assert.equal((await as('MANAGER')('GET', '/api/audit')).status, 403);
  assert.equal((await as('STAFF')('GET', '/api/reports/summary')).status, 403);
  assert.equal((await as('MANAGER')('GET', '/api/reports/summary')).status, 200);
});

test('cashier never receives cost or profit', async () => {
  const inv = await as('STAFF')('GET', '/api/inventory');
  assert.ok(inv.data.length > 0 && inv.data.every(i => !('cost' in i)));
  const sales = await as('STAFF')('GET', '/api/sales');
  assert.ok(sales.data.every(s => !('profit' in s) && s.items.every(i => !('cost' in i))));
  const dash = await as('STAFF')('GET', '/api/dashboard');
  assert.ok(!('stockValue' in dash.data) && !('net' in dash.data.month));
  assert.ok('net' in (await as('MANAGER')('GET', '/api/dashboard')).data.month);
});

test('admin manages users: create, sign in, disable, reset password, delete', async () => {
  const admin = as('ADMIN');
  let r = await admin('POST', '/api/users', { username: 'Ali.Khan', name: 'Ali Khan', role: 'STAFF', password: 'short' });
  assert.equal(r.status, 400);
  r = await admin('POST', '/api/users', { username: 'ali.khan', name: 'Ali Khan', role: 'STAFF', password: 'longenough1' });
  assert.equal(r.status, 200);
  assert.equal((await admin('POST', '/api/users', { username: 'ali.khan', name: 'x', role: 'STAFF', password: 'longenough1' })).status, 409);
  const login = await call('POST', '/api/auth/login', { username: 'ali.khan', password: 'longenough1' });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, 'STAFF');

  assert.equal((await admin('PUT', '/api/users/ali.khan', { active: false })).status, 200);
  assert.equal((await call('GET', '/api/customers', undefined, login.data.token)).status, 401, 'old token stops working');
  assert.equal((await call('POST', '/api/auth/login', { username: 'ali.khan', password: 'longenough1' })).status, 403);

  assert.equal((await admin('PUT', '/api/users/ali.khan', { active: true })).status, 200);
  assert.equal((await admin('POST', '/api/users/ali.khan/password', { password: 'brandnew-pass' })).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { username: 'ali.khan', password: 'brandnew-pass' })).status, 200);
  assert.equal((await admin('DELETE', '/api/users/ali.khan')).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { username: 'ali.khan', password: 'brandnew-pass' })).status, 401);
});

test('admin cannot lock the system out', async () => {
  const admin = as('ADMIN');
  assert.equal((await admin('DELETE', '/api/users/admin')).status, 409);
  assert.equal((await admin('PUT', '/api/users/admin', { active: false })).status, 409);
  assert.equal((await admin('PUT', '/api/users/admin', { role: 'MANAGER' })).status, 409);
});

test('anyone can change their own password', async () => {
  const admin = as('ADMIN');
  await admin('POST', '/api/users', { username: 'pw.user', name: 'Pw', role: 'MANAGER', password: 'firstpass1' });
  const t = (await call('POST', '/api/auth/login', { username: 'pw.user', password: 'firstpass1' })).data.token;
  assert.equal((await call('POST', '/api/auth/password', { current: 'wrong', password: 'secondpass2' }, t)).status, 400);
  assert.equal((await call('POST', '/api/auth/password', { current: 'firstpass1', password: 'secondpass2' }, t)).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { username: 'pw.user', password: 'secondpass2' })).status, 200);
});

test('livestock to slaughter to stock', async () => {
  const m = as('MANAGER');
  const animal = { type: 'Cow', breed: 'Sahiwal', wt: 400, supplier: 'Rana & Sons', price: 220000, date: '2026-01-10' };
  assert.equal((await m('POST', '/api/livestock', { ...animal, type: 'Dragon' })).status, 400);
  assert.equal((await m('POST', '/api/livestock', { ...animal, wt: -5 })).status, 400);
  assert.equal((await m('POST', '/api/livestock', { ...animal, date: '2026-02-31' })).status, 400);
  const { data: { id } } = await m('POST', '/api/livestock', animal);

  const before = (await m('GET', '/api/inventory')).data.find(i => i.id === 'Beef');
  assert.equal((await m('POST', '/api/slaughter', { aid: id, meat: 300, bones: 80, fat: 30, waste: 10, date: '2026-01-11' })).status, 400, 'output above live weight');
  assert.equal((await m('POST', `/api/livestock/${id}/status`, { status: 'Approved' })).status, 200);
  assert.equal((await m('POST', `/api/livestock/${id}/status`, { status: 'Rejected' })).status, 409);
  const s = await m('POST', '/api/slaughter', { aid: id, meat: 200, bones: 50, fat: 20, waste: 10, date: '2026-01-11' });
  assert.equal(s.status, 200);
  const after = (await m('GET', '/api/inventory')).data.find(i => i.id === 'Beef');
  assert.equal(after.kg, before.kg + 200);
  assert.equal(Math.round(after.cost * 100), Math.round((before.kg * before.cost + 220000) / (before.kg + 200) * 100));
  assert.equal((await m('POST', '/api/slaughter', { aid: id, meat: 1, bones: 0, fat: 0, waste: 0, date: '2026-01-11' })).status, 409, 'cannot slaughter twice');
  assert.equal((await m('DELETE', `/api/livestock/${id}`)).status, 409);
  assert.equal((await m('PUT', `/api/livestock/${id}`, animal)).status, 409);
  const list = (await m('GET', '/api/livestock')).data;
  assert.equal(list.find(a => a.id === id).supplier, 'Rana & Sons', 'text is stored as typed, not HTML-escaped');
});

test('multi-item sale, stock, payments and balances', async () => {
  const c = as('STAFF');
  const stock = async () => Object.fromEntries((await c('GET', '/api/inventory')).data.map(i => [i.id, i.kg]));
  const s0 = await stock();
  const bad = items => c('POST', '/api/sales', { cid: 'C-001', items, disc: 0, paid: 0 });
  assert.equal((await bad([])).status, 400);
  assert.equal((await bad([{ inv: 'Bones', kg: 1, price: 10 }])).status, 400, 'by-products are not sold here');
  assert.equal((await bad([{ inv: 'Beef', kg: 1e6, price: 10 }])).status, 400, 'more than stock');
  assert.equal((await bad([{ inv: 'Beef', kg: s0.Beef, price: 1 }, { inv: 'Beef', kg: 1, price: 1 }])).status, 400, 'same product twice counts together');
  assert.equal((await c('POST', '/api/sales', { cid: 'C-001', items: [{ inv: 'Beef', kg: 1, price: 100 }], disc: 500, paid: 0 })).status, 400, 'discount above bill');
  assert.equal((await c('POST', '/api/sales', { cid: 'C-001', items: [{ inv: 'Beef', kg: 1, price: 100 }], disc: 0, paid: 101 })).status, 400, 'paid above bill');
  assert.deepEqual(await stock(), s0, 'failed sales change nothing');

  const before = (await c('GET', '/api/customers/C-004')).data.balance;
  const r = await c('POST', '/api/sales', { cid: 'C-004', disc: 100, paid: 1000, items: [{ inv: 'Beef', kg: 10, price: 1500 }, { inv: 'Goat Meat', kg: 2.5, price: 2600 }] });
  assert.equal(r.status, 200);
  assert.equal(r.data.total, 10 * 1500 + 2.5 * 2600 - 100);
  const s1 = await stock();
  assert.equal(s1.Beef, s0.Beef - 10);
  assert.equal(s1['Goat Meat'], s0['Goat Meat'] - 2.5);
  const ledger = (await c('GET', '/api/customers/C-004')).data;
  assert.equal(ledger.balance, before + 21400 - 1000);
  assert.equal(ledger.sales[0].id, r.data.id);

  assert.equal((await c('POST', '/api/customers/C-004/payment', { amt: ledger.balance + 1 })).status, 400);
  assert.equal((await c('POST', '/api/customers/C-004/payment', { amt: ledger.balance })).status, 200);
  const after = (await c('GET', '/api/customers/C-004')).data;
  assert.equal(after.balance, 0);
  assert.equal(after.payments.length, 1);
  assert.equal((await as('MANAGER')('DELETE', '/api/customers/C-004')).status, 409, 'has sales history');
  const inv = (await c('GET', `/api/sales/${r.data.id}`)).data;
  assert.equal(inv.customer.name, 'Nawaz Catering');
  assert.ok(!('profit' in inv.sale));
});

test('a failed write is rolled back completely', async () => {
  const m = as('MANAGER');
  const before = (await m('GET', '/api/inventory')).data.find(i => i.id === 'Beef').kg;
  // stock adjustment that fails validation must not change anything
  assert.equal((await m('POST', '/api/inventory/Beef/adjust', { d: -1e5 })).status, 400);
  assert.equal((await m('GET', '/api/inventory')).data.find(i => i.id === 'Beef').kg, before);
  assert.equal((await m('POST', '/api/inventory/Beef/adjust', { d: -5, min: 40, reason: 'spoiled' })).status, 200);
  assert.equal((await m('GET', '/api/inventory')).data.find(i => i.id === 'Beef').kg, before - 5);
});

test('expenses, suppliers, customers CRUD', async () => {
  const m = as('MANAGER');
  assert.equal((await m('POST', '/api/expenses', { cat: 'Nope', amt: 5, date: '2026-01-01' })).status, 400);
  const e = await m('POST', '/api/expenses', { cat: 'Rent', desc: 'Shop', amt: 25000, date: '2026-01-01' });
  assert.equal(e.status, 200);
  assert.equal((await m('PUT', `/api/expenses/${e.data.id}`, { cat: 'Rent', desc: 'Shop rent', amt: 26000, date: '2026-01-01' })).status, 200);
  assert.equal((await m('GET', '/api/expenses')).data.find(x => x.id === e.data.id).amt, 26000);
  assert.equal((await m('DELETE', `/api/expenses/${e.data.id}`)).status, 200);

  const s = await m('POST', '/api/suppliers', { name: 'New Farm', phone: '0300', address: 'Okara' });
  assert.equal((await m('PUT', `/api/suppliers/${s.data.id}`, { name: 'New Farm 2' })).status, 200);
  assert.equal((await m('DELETE', `/api/suppliers/${s.data.id}`)).status, 200);

  const c = await as('STAFF')('POST', '/api/customers', { name: 'Test Shop', type: 'Retail' });
  assert.equal(c.status, 200);
  assert.equal((await as('STAFF')('DELETE', `/api/customers/${c.data.id}`)).status, 403);
  assert.equal((await m('DELETE', `/api/customers/${c.data.id}`)).status, 200);
});

test('reports add up', async () => {
  const r = (await as('MANAGER')('GET', '/api/reports/summary?from=2000-01-01&to=2100-01-01')).data;
  assert.equal(Math.round(r.netProfit * 100), Math.round((r.revenue - r.cogs - r.expenses) * 100));
  assert.equal(Math.round(r.revenue * 100), Math.round((r.gross - r.discounts) * 100));
  assert.ok(r.products.length > 0 && r.categories.length > 0);
  assert.equal((await as('MANAGER')('GET', '/api/reports/summary?from=bad')).status, 400);
});

test('audit log records who did what (admin only)', async () => {
  const a = (await as('ADMIN')('GET', '/api/audit')).data;
  assert.ok(a.some(x => x.user === 'manager' && /Slaughtered/.test(x.action)));
  assert.ok(a.some(x => x.user === 'cashier' && /^Sale INV-/.test(x.action)));
});

test('bad input does not crash the server', async () => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
  assert.equal(r.status, 400);
  const inj = await call('POST', '/api/auth/login', { username: { $ne: '' }, password: { $ne: '' } });
  assert.equal(inj.status, 401);
  assert.equal((await call('GET', '/api/nothing', undefined, tokens.ADMIN)).status, 404);
});

test('admin can reset demo data when allowed', async () => {
  assert.equal((await as('MANAGER')('POST', '/api/reset')).status, 403);
  assert.equal((await as('ADMIN')('POST', '/api/reset')).status, 200);
  assert.equal((await as('MANAGER')('GET', '/api/livestock')).data.length, 5);
});

test('changing or resetting a password signs out old tokens', async () => {
  const admin = as('ADMIN');
  await admin('POST', '/api/users', { username: 'tok.user', name: 'Tok', role: 'STAFF', password: 'tokenpass1' });
  const old = (await call('POST', '/api/auth/login', { username: 'tok.user', password: 'tokenpass1' })).data.token;
  assert.equal((await call('GET', '/api/customers', undefined, old)).status, 200);
  await admin('POST', '/api/users/tok.user/password', { password: 'tokenpass2' });
  assert.equal((await call('GET', '/api/customers', undefined, old)).status, 401);
  const t = (await call('POST', '/api/auth/login', { username: 'tok.user', password: 'tokenpass2' })).data.token;
  const r = await call('POST', '/api/auth/password', { current: 'tokenpass2', password: 'tokenpass3' }, t);
  assert.equal(r.status, 200);
  assert.equal((await call('GET', '/api/customers', undefined, t)).status, 401, 'old token after own change');
  assert.equal((await call('GET', '/api/customers', undefined, r.data.token)).status, 200, 'new token works');
});
