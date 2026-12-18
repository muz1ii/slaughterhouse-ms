const { r2 } = require('../utils/validate');

// Money maths in one place. A sale stores items as { inv, kg, price, cost } (cost = stock cost per kg at sale time).
function saleTotals(s) {
  const gross = s.items.reduce((a, i) => a + i.kg * i.price, 0);
  const cost = s.items.reduce((a, i) => a + i.kg * (i.cost || 0), 0);
  const total = gross - s.disc;
  return { gross: r2(gross), total: r2(total), cost: r2(cost), profit: r2(total - cost), due: r2(total - s.paid) };
}

// Shape sent to the browser. Cashiers never see cost or profit.
function presentSale(s, seeCost) {
  const t = saleTotals(s);
  const items = s.items.map(i => (seeCost ? i : { inv: i.inv, kg: i.kg, price: i.price }));
  const out = { id: String(s._id ?? s.id), date: s.date, cid: s.cid, disc: s.disc, paid: s.paid, by: s.by || '',
    items, gross: t.gross, total: t.total, due: t.due };
  if (seeCost) { out.cost = t.cost; out.profit = t.profit; }
  return out;
}

// Outstanding balance per customer from their sales
function balances(sales) {
  const map = {};
  for (const s of sales) map[s.cid] = r2((map[s.cid] || 0) + saleTotals(s).due);
  return map;
}

module.exports = { saleTotals, presentSale, balances };
