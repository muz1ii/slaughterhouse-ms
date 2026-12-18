import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { useAuth } from '../lib/auth.jsx';

const Mark = ({ size = 30 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size}><path d="M18 22h28v6H18zM22 30h20l-3 18H25z" fill="currentColor" /><circle cx="32" cy="15" r="4" fill="#d6453d" /></svg>
);

export default function Login() {
  const { login } = useAuth();
  const [f, setF] = useState({ username: '', password: '', remember: true });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!f.username.trim() || !f.password) return setError('Enter your username and password.');
    setBusy(true); setError('');
    try { await login(f.username.trim(), f.password, f.remember); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="auth">
      <section className="auth-art" aria-hidden="true">
        <div className="brand">
          <span className="mark"><Mark /></span>
          <div><strong>Slaughterhouse</strong><span>Management system</span></div>
        </div>
        <div>
          <h2>Every kilo, accounted for.</h2>
          <p>From the animal at the gate to the invoice at the counter, one record keeps stock, money and profit in step.</p>
        </div>
        <div className="slip">
          <h3><span>Daily record</span><span>Weighbridge slip</span></h3>
          <ol>
            <li><b>1</b><span>Intake</span><em>weigh, approve, reject</em></li>
            <li><b>2</b><span>Slaughter</span><em>meat, bones, fat, waste</em></li>
            <li><b>3</b><span>Stock</span><em>cost per kg, low-stock alerts</em></li>
            <li><b>4</b><span>Sale</span><em>invoices and dues</em></li>
            <li><b>5</b><span>Profit</span><em>after every expense</em></li>
          </ol>
          <span className="stamp">VERIFIED</span>
        </div>
      </section>

      <section className="auth-form">
        <form className="auth-card" onSubmit={submit} noValidate>
          <div className="auth-mobile-brand">
            <span className="mark"><Mark size={28} /></span>
            <div><strong>Slaughterhouse</strong><div className="muted">Management system</div></div>
          </div>
          <div>
            <h1>Sign in</h1>
            <p className="muted" style={{ marginTop: 6 }}>Use the account your administrator gave you.</p>
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <label className="field"><span>Username</span>
            <input autoFocus autoComplete="username" autoCapitalize="none" spellCheck="false" value={f.username}
              onChange={e => setF({ ...f, username: e.target.value })} placeholder="e.g. manager" />
          </label>
          <label className="field"><span>Password</span>
            <div className="pw">
              <input type={show ? 'text' : 'password'} autoComplete="current-password" value={f.password}
                onChange={e => setF({ ...f, password: e.target.value })} />
              <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                <Icon name={show ? 'eyeoff' : 'eye'} />
              </button>
            </div>
          </label>
          <label className="check"><input type="checkbox" checked={f.remember} onChange={e => setF({ ...f, remember: e.target.checked })} />Keep me signed in on this device</label>
          <button className="btn primary block" style={{ minHeight: 46 }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="muted" style={{ fontSize: '.85rem' }}>Forgot your password? Ask the administrator to reset it. New accounts are created by the administrator only.</p>
        </form>
      </section>
    </div>
  );
}
