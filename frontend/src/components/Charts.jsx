import { moneyShort, shortDate, money } from '../lib/format.js';

const COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];

// Two bars per day (e.g. sales and expenses), drawn as plain SVG so it stays light and fast
export function BarChart({ data, a = 'sales', b = 'expenses', aLabel = 'Sales', bLabel = 'Expenses' }) {
  const W = 520, H = 240, L = 44, B = 26, T = 10;
  const max = Math.max(1, ...data.flatMap(d => [d[a] || 0, d[b] || 0]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const bw = (W - L) / data.length;
  const y = v => T + (H - T - B) * (1 - v / top);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * top);
  const every = data.length > 16 ? Math.ceil(data.length / 8) : data.length > 8 ? 2 : 1;
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${aLabel} and ${bLabel} by day`}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} className="grid" />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" className="axis">{moneyShort(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = L + i * bw, w = Math.max(2, bw * (b ? 0.36 : 0.62));
          return (
            <g key={d.date}>
              <rect x={x + bw * 0.12} y={y(d[a] || 0)} width={w} height={y(0) - y(d[a] || 0)} rx="2" fill="var(--c1)">
                <title>{`${shortDate(d.date)}: ${aLabel} ${money(d[a])}`}</title>
              </rect>
              {b && <rect x={x + bw * 0.12 + w + 1} y={y(d[b] || 0)} width={w} height={y(0) - y(d[b] || 0)} rx="2" fill="var(--c2)">
                <title>{`${shortDate(d.date)}: ${bLabel} ${money(d[b])}`}</title>
              </rect>}
              {i % every === 0 && <text x={x + bw / 2} y={H - 8} textAnchor="middle" className="axis">{shortDate(d.date)}</text>}
            </g>
          );
        })}
      </svg>
      <figcaption className="legend">
        <span><i style={{ background: 'var(--c1)' }} />{aLabel}</span>
        {b && <span><i style={{ background: 'var(--c2)' }} />{bLabel}</span>}
      </figcaption>
    </figure>
  );
}

// Ring chart with a legend that carries the numbers
export function Donut({ data, format = money }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return <p className="muted">No data for this period.</p>;
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" role="img" aria-label="Share by category">
        <g transform="rotate(-90 70 70)">
          {data.map((d, i) => {
            const len = (d.value / total) * C;
            const el = <circle key={d.label} cx="70" cy="70" r={R} fill="none" stroke={COLORS[i % 6]} strokeWidth="18"
              strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${C}`} strokeDashoffset={-acc}><title>{`${d.label}: ${format(d.value)}`}</title></circle>;
            acc += len;
            return el;
          })}
        </g>
        <text x="70" y="68" textAnchor="middle" className="donut-n">{moneyShort(total)}</text>
        <text x="70" y="84" textAnchor="middle" className="axis">total</text>
      </svg>
      <ul className="legend-list">
        {data.map((d, i) => (
          <li key={d.label}><i style={{ background: COLORS[i % 6] }} /><span>{d.label}</span><strong>{format(d.value)}</strong></li>
        ))}
      </ul>
    </div>
  );
}

// Ranked horizontal bars
export function Ranked({ rows, format = money }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  if (!rows.length) return <p className="muted">No data for this period.</p>;
  return (
    <ul className="ranked">
      {rows.map(r => (
        <li key={r.label}>
          <div><span>{r.label}</span><strong>{format(r.value)}</strong></div>
          <div className="bar"><i style={{ width: (r.value / max) * 100 + '%' }} /></div>
        </li>
      ))}
    </ul>
  );
}
