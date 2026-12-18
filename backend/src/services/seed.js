const db = require('../db');
const { daysAgo } = require('../utils/dates');

// small deterministic random generator so demo data looks the same every time
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const withIds = rows => rows.map(({ id, ...r }) => ({ _id: id, ...r }));

async function seedDemoData() {
  for (const c of ['sales', 'payments', 'slaughter', 'livestock', 'customers', 'expenses', 'inventory', 'suppliers', 'counters'])
    await db.remove(c);
  const d = daysAgo;

  await db.insert('suppliers', withIds([
    { id: 'SP-001', name: 'Rana Cattle Farm', phone: '0301-1112233', address: 'Kasur' },
    { id: 'SP-002', name: 'Malik Traders', phone: '0322-4445566', address: 'Lahore' },
    { id: 'SP-003', name: 'Chaudhry Livestock', phone: '0333-7778899', address: 'Gujranwala' },
  ]));
  await db.insert('livestock', withIds([
    { id: 'A-001', type: 'Cow', breed: 'Sahiwal', wt: 380, supplier: 'Rana Cattle Farm', price: 210000, date: d(6), status: 'Slaughtered' },
    { id: 'A-002', type: 'Goat', breed: 'Beetal', wt: 42, supplier: 'Malik Traders', price: 38000, date: d(4), status: 'Slaughtered' },
    { id: 'A-003', type: 'Sheep', breed: 'Kajli', wt: 50, supplier: 'Malik Traders', price: 42000, date: d(2), status: 'Approved' },
    { id: 'A-004', type: 'Buffalo', breed: 'Nili-Ravi', wt: 450, supplier: 'Rana Cattle Farm', price: 260000, date: d(1), status: 'Received' },
    { id: 'A-005', type: 'Cow', breed: 'Cholistani', wt: 360, supplier: 'Chaudhry Livestock', price: 195000, date: d(0), status: 'Received' },
  ]));
  await db.insert('slaughter', withIds([
    { id: 'S-001', aid: 'A-001', date: d(5), live: 380, meat: 190, bones: 48, fat: 20, waste: 12 },
    { id: 'S-002', aid: 'A-002', date: d(3), live: 42, meat: 19, bones: 5, fat: 2, waste: 1 },
  ]));
  const inventory = [
    { id: 'Beef', kg: 150, min: 50, cost: 1105 }, { id: 'Mutton', kg: 40, min: 30, cost: 1750 },
    { id: 'Goat Meat', kg: 35, min: 20, cost: 2000 }, { id: 'Buffalo Meat', kg: 12, min: 40, cost: 1250 },
    { id: 'Bones', kg: 53, min: 10, cost: 0 }, { id: 'Fat', kg: 22, min: 5, cost: 0 },
  ];
  await db.insert('inventory', withIds(inventory));
  await db.insert('customers', withIds([
    { id: 'C-001', name: 'Al-Madina Butchers', phone: '0300-1234567', type: 'Wholesale' },
    { id: 'C-002', name: 'Hamid Restaurant', phone: '0321-7654321', type: 'Business' },
    { id: 'C-003', name: 'Walk-in customer', phone: '', type: 'Retail' },
    { id: 'C-004', name: 'Nawaz Catering', phone: '0345-9988776', type: 'Business' },
  ]));

  // 14 days of sales so the dashboard has something to show
  const rand = rng(7);
  const meats = inventory.slice(0, 4);
  const price = { Beef: 1550, Mutton: 2700, 'Goat Meat': 2650, 'Buffalo Meat': 1700 };
  const custs = ['C-001', 'C-002', 'C-003', 'C-004'];
  const sales = [];
  let n = 1000;
  for (let day = 13; day >= 0; day--) {
    const count = 1 + Math.floor(rand() * 2) + (day % 5 === 0 ? 1 : 0);
    for (let k = 0; k < count; k++) {
      const m = meats[Math.floor(rand() * meats.length)];
      const kg = Math.round((4 + rand() * 26) * 2) / 2;
      const p = price[m.id] - Math.round(rand() * 5) * 10;
      const total = kg * p;
      const full = rand() > 0.35;
      sales.push({ id: 'INV-' + (++n), date: d(day), cid: custs[Math.floor(rand() * custs.length)], disc: 0,
        paid: full ? total : Math.round(total * 0.4 / 100) * 100, by: 'cashier',
        items: [{ inv: m.id, kg, price: p, cost: m.cost }] });
    }
  }
  await db.insert('sales', withIds(sales));
  const exp = [['Employee salaries', 'Staff salaries', 60000, 12], ['Electricity', 'Cold room power', 18000, 9],
    ['Transportation', 'Delivery van fuel', 6500, 7], ['Packaging', 'Bags and wraps', 4200, 5],
    ['Water', 'Water bill', 3500, 4], ['Equipment maintenance', 'Cutting machine service', 9000, 2],
    ['Transportation', 'Delivery van fuel', 5200, 0]];
  await db.insert('expenses', withIds(exp.map(([cat, desc, amt, ago], i) =>
    ({ id: 'E-' + String(i + 1).padStart(3, '0'), cat, desc, amt, date: d(ago) }))));
  await db.insert('counters', [{ _id: 'seq', n: 100 }, { _id: 'inv', n }]);
}

module.exports = { seedDemoData };
