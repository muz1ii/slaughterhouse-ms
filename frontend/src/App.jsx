import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Skeleton } from './components/Common.jsx';
import { useAuth } from './lib/auth.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';

// every other screen loads on demand, so the first page opens quickly
const page = f => lazy(f);
const Livestock = page(() => import('./pages/Livestock.jsx'));
const Slaughter = page(() => import('./pages/Slaughter.jsx'));
const Inventory = page(() => import('./pages/Inventory.jsx'));
const Suppliers = page(() => import('./pages/Suppliers.jsx'));
const Customers = page(() => import('./pages/Customers.jsx'));
const CustomerDetail = page(() => import('./pages/CustomerDetail.jsx'));
const Sales = page(() => import('./pages/Sales.jsx'));
const NewSale = page(() => import('./pages/NewSale.jsx'));
const Invoice = page(() => import('./pages/Invoice.jsx'));
const Expenses = page(() => import('./pages/Expenses.jsx'));
const Reports = page(() => import('./pages/Reports.jsx'));
const Users = page(() => import('./pages/Users.jsx'));
const Activity = page(() => import('./pages/Activity.jsx'));
const Profile = page(() => import('./pages/Profile.jsx'));

const MGR = ['ADMIN', 'MANAGER'];

function Guard({ roles, children }) {
  const { user } = useAuth();
  return !roles || roles.includes(user.role) ? children : <Navigate to="/" replace />;
}

export default function App() {
  const { user, checking } = useAuth();
  const loc = useLocation();
  if (checking) return <div className="auth-form"><Skeleton rows={3} /></div>;
  if (!user) return loc.pathname === '/login' ? <Login /> : <Navigate to="/login" replace />;

  const g = (roles, el) => <Guard roles={roles}>{el}</Guard>;
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <Routes>
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="livestock" element={g(MGR, <Livestock />)} />
          <Route path="slaughter" element={g(MGR, <Slaughter />)} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="suppliers" element={g(MGR, <Suppliers />)} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="sales" element={<Sales />} />
          <Route path="sales/new" element={<NewSale />} />
          <Route path="sales/:id" element={<Invoice />} />
          <Route path="expenses" element={g(MGR, <Expenses />)} />
          <Route path="reports" element={g(MGR, <Reports />)} />
          <Route path="users" element={g(['ADMIN'], <Users />)} />
          <Route path="activity" element={g(['ADMIN'], <Activity />)} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<div className="empty"><strong>Page not found</strong><a href="/">Go to dashboard</a></div>} />
        </Route>
      </Routes>
    </Suspense>
  );
}
