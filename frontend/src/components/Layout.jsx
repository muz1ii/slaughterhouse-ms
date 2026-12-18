import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useAuth, roleLabel } from '../lib/auth.jsx';
import { useTheme } from '../lib/ui.jsx';
import { initials } from '../lib/format.js';

const MGR = ['ADMIN', 'MANAGER'];
const ALL = ['ADMIN', 'MANAGER', 'STAFF'];
export const NAV = [
  { group: null, items: [{ to: '/', label: 'Dashboard', icon: 'dashboard', roles: ALL, end: true }] },
  { group: 'Plant', items: [
    { to: '/livestock', label: 'Livestock', icon: 'livestock', roles: MGR },
    { to: '/slaughter', label: 'Slaughter', icon: 'slaughter', roles: MGR },
    { to: '/inventory', label: 'Stock', icon: 'stock', roles: ALL },
    { to: '/suppliers', label: 'Suppliers', icon: 'supplier', roles: MGR },
  ] },
  { group: 'Selling', items: [
    { to: '/sales/new', label: 'New sale', icon: 'cart', roles: ALL },
    { to: '/sales', label: 'Invoices', icon: 'receipt', roles: ALL, end: true },
    { to: '/customers', label: 'Customers', icon: 'customers', roles: ALL },
  ] },
  { group: 'Money', items: [
    { to: '/expenses', label: 'Expenses', icon: 'expenses', roles: MGR },
    { to: '/reports', label: 'Reports', icon: 'reports', roles: MGR },
  ] },
  { group: 'Admin', items: [
    { to: '/users', label: 'Users', icon: 'users', roles: ['ADMIN'] },
    { to: '/activity', label: 'Activity log', icon: 'activity', roles: ['ADMIN'] },
  ] },
];

const TAB_BAR = {
  mgr: [['/', 'Home', 'dashboard', true], ['/livestock', 'Livestock', 'livestock'], ['/sales/new', 'Sell', 'cart'], ['/inventory', 'Stock', 'stock']],
  staff: [['/', 'Home', 'dashboard', true], ['/sales', 'Invoices', 'receipt', true], ['/sales/new', 'Sell', 'cart'], ['/customers', 'Customers', 'customers']],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);

  const groups = NAV.map(g => ({ ...g, items: g.items.filter(i => i.roles.includes(user.role)) })).filter(g => g.items.length);
  const tabs = TAB_BAR[user.role === 'STAFF' ? 'staff' : 'mgr'];

  return (
    <div className="shell">
      <aside className={'sidebar' + (open ? ' open' : '')} aria-label="Main menu">
        <div className="brand">
          <span className="mark" aria-hidden="true"><svg viewBox="0 0 64 64" width="30" height="30"><path d="M18 22h28v6H18zM22 30h20l-3 18H25z" fill="currentColor" /><circle cx="32" cy="15" r="4" fill="var(--accent)" /></svg></span>
          <div><strong>Slaughterhouse</strong><span>Management system</span></div>
          <button className="icon-btn only-mobile" onClick={() => setOpen(false)} aria-label="Close menu"><Icon name="x" /></button>
        </div>
        <nav>
          {groups.map(g => (
            <div key={g.group || 'top'} className="nav-group">
              {g.group && <span className="nav-title">{g.group}</span>}
              {g.items.map(i => (
                <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => 'nav-link' + (isActive ? ' on' : '')}>
                  <Icon name={i.icon} /><span>{i.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <button className="user-chip" onClick={() => nav('/profile')} title="Your account">
            <span className="avatar">{initials(user.name)}</span>
            <span className="who"><strong>{user.name}</strong><small>{roleLabel(user.role)}</small></span>
          </button>
          <div className="side-actions">
            <button className="icon-btn" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={dark ? 'sun' : 'moon'} /></button>
            <button className="icon-btn" onClick={logout} aria-label="Sign out"><Icon name="logout" /></button>
          </div>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <strong>Slaughterhouse</strong>
          <button className="icon-btn" onClick={toggle} aria-label="Toggle theme"><Icon name={dark ? 'sun' : 'moon'} /></button>
        </header>
        <main className="content"><Outlet /></main>
      </div>

      <nav className="tabbar" aria-label="Quick links">
        {tabs.map(([to, label, icon, end]) => (
          <NavLink key={to} to={to} end={end || to === '/'} className={({ isActive }) => 'tab' + (isActive ? ' on' : '')}>
            <Icon name={icon} /><span>{label}</span>
          </NavLink>
        ))}
        <button className="tab" onClick={() => setOpen(true)}><Icon name="menu" /><span>More</span></button>
      </nav>
    </div>
  );
}
