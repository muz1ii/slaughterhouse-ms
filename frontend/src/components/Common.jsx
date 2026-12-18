import Icon from './Icon.jsx';

export const PageHead = ({ title, sub, children }) => (
  <div className="page-head">
    <div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
    {children && <div className="page-actions">{children}</div>}
  </div>
);

export const Card = ({ title, action, children, className = '', flush }) => (
  <section className={'card ' + className}>
    {(title || action) && <div className="card-head"><h3>{title}</h3>{action}</div>}
    <div className={flush ? 'card-flush' : 'card-body'}>{children}</div>
  </section>
);

export const Stat = ({ label, value, hint, tone }) => (
  <div className={'stat' + (tone ? ' ' + tone : '')}>
    <span className="stat-label">{label}</span>
    <strong className="stat-value">{value}</strong>
    {hint && <span className="stat-hint">{hint}</span>}
  </div>
);

export const Badge = ({ tone = 'muted', children }) => <span className={'badge ' + tone}>{children}</span>;

export const STATUS_TONE = { Received: 'info', Approved: 'ok', Rejected: 'bad', Slaughtered: 'muted' };
export const ROLE_TONE = { ADMIN: 'bad', MANAGER: 'info', STAFF: 'muted' };

export const Empty = ({ title, text, children }) => (
  <div className="empty"><strong>{title}</strong>{text && <p className="muted">{text}</p>}{children}</div>
);

export const Skeleton = ({ rows = 4 }) => (
  <div className="skeleton" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="sk-row" style={{ width: 100 - (i % 3) * 12 + '%' }} />)}
  </div>
);

export const ErrorBox = ({ error, retry }) => (
  <div className="error-box" role="alert">
    <Icon name="alert" /><div><strong>Could not load this page</strong><p>{error?.message}</p></div>
    {retry && <button className="btn" onClick={retry}>Try again</button>}
  </div>
);

// Wrap a useData() result: shows skeleton / error, otherwise renders children(data)
export function Async({ q, children, rows }) {
  if (q.error && q.data === undefined) return <ErrorBox error={q.error} retry={q.reload} />;
  if (q.data === undefined) return <Skeleton rows={rows} />;
  return children(q.data);
}

export const Field = ({ label, hint, error, children, className = '' }) => (
  <label className={'field ' + className}>
    <span>{label}</span>
    {children}
    {hint && <small className="muted">{hint}</small>}
    {error && <small className="err">{error}</small>}
  </label>
);

export const SearchBox = ({ value, onChange, placeholder = 'Search' }) => (
  <div className="search"><Icon name="search" size={18} />
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
  </div>
);

export const Tabs = ({ value, onChange, options }) => (
  <div className="tabs" role="tablist">
    {options.map(([v, label, count]) => (
      <button key={v} role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
        {label}{count !== undefined && <em>{count}</em>}
      </button>
    ))}
  </div>
);

export function Progress({ value, max, tone }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div className={'progress ' + (tone || '')}><i style={{ width: pct + '%' }} /></div>;
}
