const { httpError } = require('./errors');

// Text is stored as typed (control characters removed). The React UI escapes it on display.
const clean = v => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();

const str = (v, name, max = 100) => {
  const s = clean(v).slice(0, max);
  if (!s) throw httpError(400, `${name} is required`);
  return s;
};
const optStr = (v, max = 100) => clean(v).slice(0, max);

const num = (v, name, { min = 0, max = 1e9, gt } = {}) => {
  if (v === '' || v === null || v === undefined) throw httpError(400, `${name} is required`);
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (gt !== undefined && n <= gt)) {
    throw httpError(400, `${name} is invalid`);
  }
  return n;
};

const date = v => {
  const s = String(v ?? '');
  const d = new Date(s + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || isNaN(d) || d.toISOString().slice(0, 10) !== s) {
    throw httpError(400, 'Date is invalid');
  }
  return s;
};

const oneOf = (v, list, name) => {
  if (!list.includes(v)) throw httpError(400, `${name} is invalid`);
  return v;
};

const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const r3 = n => Math.round((n + Number.EPSILON) * 1000) / 1000;

module.exports = { str, optStr, num, date, oneOf, r2, r3 };
