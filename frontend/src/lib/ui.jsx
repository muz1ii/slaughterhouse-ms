import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Modal from '../components/Modal.jsx';

const Ctx = createContext(null);
export const useUI = () => useContext(Ctx);

// Toasts and confirm dialogs, available anywhere through useUI()
export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [ask, setAsk] = useState(null);
  const id = useRef(0);

  const toast = useCallback((message, kind = 'ok') => {
    const t = { id: ++id.current, message, kind };
    setToasts(l => [...l.slice(-2), t]);
    setTimeout(() => setToasts(l => l.filter(x => x.id !== t.id)), kind === 'error' ? 6000 : 3200);
  }, []);
  const confirm = useCallback(opts => new Promise(resolve => setAsk({ ...opts, resolve })), []);
  const close = v => { ask.resolve(v); setAsk(null); };

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => <div key={t.id} className={'toast ' + t.kind}>{t.message}</div>)}
      </div>
      {ask && (
        <Modal title={ask.title} onClose={() => close(false)} small
          footer={<>
            <button className="btn" onClick={() => close(false)}>Cancel</button>
            <button className={'btn ' + (ask.danger ? 'danger' : 'primary')} autoFocus onClick={() => close(true)}>{ask.action || 'Confirm'}</button>
          </>}>
          <p className="muted">{ask.message}</p>
        </Modal>
      )}
    </Ctx.Provider>
  );
}

export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || '');
  useEffect(() => {
    if (theme) { document.documentElement.dataset.theme = theme; try { localStorage.setItem('theme', theme); } catch {} }
  }, [theme]);
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  return { dark, toggle: () => setTheme(dark ? 'light' : 'dark') };
}

// run(() => api(...), 'Saved') -> shows a toast on success or the server's message on failure
export function useRun() {
  const { toast } = useUI();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn, ok) => {
    setBusy(true);
    try { const r = await fn(); if (ok) toast(ok); return r ?? true; }
    catch (e) { toast(e.message, 'error'); return false; }
    finally { setBusy(false); }
  }, [toast]);
  return [run, busy];
}
