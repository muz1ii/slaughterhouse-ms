const num = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });
const dec = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 });

export const money = n => 'Rs ' + num.format(Math.round(Number(n) || 0));
export const moneyShort = n => {
  n = Number(n) || 0;
  const a = Math.abs(n);
  if (a >= 1e7) return (n / 1e7).toFixed(1).replace(/\.0$/, '') + ' crore';
  if (a >= 1e5) return (n / 1e5).toFixed(1).replace(/\.0$/, '') + ' lac';
  if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(Math.round(n));
};
export const kg = n => dec.format(Number(n) || 0) + ' kg';
export const plain = n => dec.format(Number(n) || 0);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = d => {
  if (!d) return '';
  const [y, m, day] = String(d).slice(0, 10).split('-');
  return `${Number(day)} ${MONTHS[Number(m) - 1]} ${y}`;
};
export const shortDate = d => { const [, m, day] = String(d).split('-'); return `${Number(day)} ${MONTHS[Number(m) - 1]}`; };
export const fmtTime = iso => {
  const d = new Date(iso);
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

// today's date as YYYY-MM-DD in the browser's local time
export const todayStr = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const monthStartStr = () => todayStr().slice(0, 8) + '01';

export const initials = name => String(name || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

export function downloadCsv(filename, rows) {
  const esc = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
