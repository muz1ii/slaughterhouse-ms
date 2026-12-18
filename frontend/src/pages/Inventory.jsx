import { useState } from 'react';
import { useAuth, isManager } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun } from '../lib/ui.jsx';
import { Async, Badge, Card, Field, PageHead, Progress, Stat } from '../components/Common.jsx';
import Modal from '../components/Modal.jsx';
import { kg, money, plain } from '../lib/format.js';

function Adjust({ item, onClose }) {
  const [f, bind] = useForm({ d: '', min: item.min, reason: '' });
  const [run, busy] = useRun();
  const after = item.kg + (Number(f.d) || 0);
  async function save(e) {
    e.preventDefault();
    if (await run(() => api(`/inventory/${item.id}/adjust`, { method: 'POST', body: { d: Number(f.d || 0), min: Number(f.min), reason: f.reason } }), 'Stock updated')) { refresh('/inventory', '/dashboard'); onClose(); }
  }
  return (
    <Modal title={`Adjust ${item.id}`} onClose={onClose} small
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" form="adj" disabled={busy || after < 0}>Save</button></>}>
      <form id="adj" className="grid" style={{ gap: 14 }} onSubmit={save}>
        <p className="muted">In stock now: <strong>{kg(item.kg)}</strong></p>
        <Field label="Change (kg)" hint="Use a minus sign to remove, for example -2.5 for spoilage."><input type="number" step="0.1" inputMode="decimal" {...bind('d')} autoFocus /></Field>
        <Field label="Reason (optional)"><input {...bind('reason')} placeholder="e.g. stock count, spoilage" /></Field>
        <Field label="Alert when stock falls to (kg)"><input type="number" step="1" min="0" {...bind('min')} /></Field>
        <p className={after < 0 ? 'bad-text' : 'muted'}>After this change: <strong>{kg(after)}</strong></p>
      </form>
    </Modal>
  );
}

export default function Inventory() {
  const { user } = useAuth();
  const mgr = isManager(user);
  const q = useData('/inventory');
  const [adj, setAdj] = useState(null);
  return (
    <>
      <PageHead title="Stock" sub="What is in the cold room right now." />
      <Async q={q}>{items => {
        const meat = items.filter(i => !['Bones', 'Fat'].includes(i.id)), by = items.filter(i => ['Bones', 'Fat'].includes(i.id));
        const value = meat.reduce((a, i) => a + i.kg * (i.cost || 0), 0);
        const card = i => {
          const low = i.kg <= i.min;
          return (
            <Card key={i.id}>
              <div className="stock-item" style={{ padding: 0 }}>
                <div className="top"><strong>{i.id}</strong>{low ? <Badge tone="bad">Low</Badge> : <Badge tone="ok">OK</Badge>}</div>
                <span className="big">{kg(i.kg)}</span>
                <Progress value={i.kg} max={Math.max(i.min * 3, i.kg)} tone={low ? 'bad' : ''} />
                <div className="row muted" style={{ justifyContent: 'space-between', fontSize: '.85rem' }}>
                  <span>Alert at {plain(i.min)} kg</span>{mgr && 'cost' in i && i.cost > 0 && <span>Cost {money(i.cost)}/kg</span>}
                </div>
                {mgr && <button className="btn small" onClick={() => setAdj(i)}>Adjust stock</button>}
              </div>
            </Card>
          );
        };
        return (
          <>
            <div className="grid cols-3" style={{ marginBottom: 16 }}>
              <Stat label="Meat in stock" value={kg(meat.reduce((a, i) => a + i.kg, 0))} />
              {mgr && <Stat label="Value at cost" value={money(value)} tone="info" />}
              <Stat label="Items below alert level" value={items.filter(i => i.kg <= i.min).length} tone={items.some(i => i.kg <= i.min) ? 'bad' : undefined} />
            </div>
            <h2 style={{ margin: '20px 0 12px' }}>Meat</h2>
            <div className="stock-grid">{meat.map(card)}</div>
            <h2 style={{ margin: '24px 0 12px' }}>By-products</h2>
            <div className="stock-grid">{by.map(card)}</div>
          </>
        );
      }}</Async>
      {adj && <Adjust item={adj} onClose={() => setAdj(null)} />}
    </>
  );
}
