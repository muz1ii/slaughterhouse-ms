import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { refresh, useData } from '../lib/data.js';
import { useForm } from '../lib/form.js';
import { useRun } from '../lib/ui.jsx';
import { Async, Card, Empty, Field, PageHead } from '../components/Common.jsx';
import { fmtDate, kg, plain, todayStr } from '../lib/format.js';

export default function Slaughter() {
  const history = useData('/slaughter');
  const animals = useData('/livestock');
  const [params, setParams] = useSearchParams();
  const [f, bind, set] = useForm({ aid: params.get('animal') || '', date: todayStr(), meat: '', bones: '', fat: '', waste: '' });
  const [run, busy] = useRun();

  const ready = useMemo(() => (animals.data || []).filter(a => ['Received', 'Approved'].includes(a.status)), [animals.data]);
  const animal = (animals.data || []).find(a => a.id === f.aid);
  useEffect(() => { if (!f.aid && ready[0]) set({ aid: ready[0].id }); }, [ready]); // pick the first one by default

  const total = ['meat', 'bones', 'fat', 'waste'].reduce((a, k) => a + (Number(f[k]) || 0), 0);
  const left = animal ? animal.wt - total : 0;

  async function save(e) {
    e.preventDefault();
    const body = { aid: f.aid, date: f.date, meat: Number(f.meat), bones: Number(f.bones || 0), fat: Number(f.fat || 0), waste: Number(f.waste || 0) };
    if (await run(() => api('/slaughter', { method: 'POST', body }), 'Slaughter recorded and stock updated')) {
      refresh('/slaughter', '/livestock', '/inventory', '/dashboard');
      setParams({}); set({ aid: '', meat: '', bones: '', fat: '', waste: '' });
    }
  }
  const byId = Object.fromEntries((animals.data || []).map(a => [a.id, a]));

  return (
    <>
      <PageHead title="Slaughter" sub="Record what each animal yielded. Meat, bones and fat go straight into stock." />
      <div className="grid cols-main">
        <Card title="Record a slaughter">
          {ready.length === 0 ? <Empty title="No animals waiting" text="Receive an animal on the livestock page first." /> : (
            <form className="form-grid" onSubmit={save}>
              <Field label="Animal" className="full">
                <select {...bind('aid')} required>
                  {ready.map(a => <option key={a.id} value={a.id}>{a.id} · {a.type} {a.breed} · {kg(a.wt)} · {a.status}</option>)}
                </select>
              </Field>
              <Field label="Date"><input type="date" {...bind('date')} required /></Field>
              <Field label="Meat (kg)"><input type="number" step="0.1" min="0" inputMode="decimal" {...bind('meat')} required /></Field>
              <Field label="Bones (kg)"><input type="number" step="0.1" min="0" inputMode="decimal" {...bind('bones')} /></Field>
              <Field label="Fat (kg)"><input type="number" step="0.1" min="0" inputMode="decimal" {...bind('fat')} /></Field>
              <Field label="Wastage (kg)"><input type="number" step="0.1" min="0" inputMode="decimal" {...bind('waste')} /></Field>
              <div className="full row" style={{ justifyContent: 'space-between' }}>
                <span className={left < 0 ? 'bad-text' : 'muted'}>
                  {animal ? (left < 0 ? `${plain(-left)} kg over the live weight` : `${plain(left)} kg of ${plain(animal.wt)} kg not yet accounted for`) : ''}
                </span>
                <button className="btn primary" disabled={busy || left < 0 || !animal}>Record slaughter</button>
              </div>
            </form>
          )}
        </Card>
        <Card title="How yield is counted">
          <p className="muted">Meat yield is meat weight divided by live weight. The cost of the animal is spread over the meat, so the cost per kg of stock is always up to date. Bones and fat are stocked at zero cost.</p>
          {animal && Number(f.meat) > 0 && <p className="mt"><strong>{(Number(f.meat) / animal.wt * 100).toFixed(1)}%</strong> meat yield on this animal.</p>}
        </Card>
      </div>

      <h2 className="mt" style={{ margin: '24px 0 12px' }}>History</h2>
      <Card flush>
        <Async q={history}>{rows => rows.length === 0 ? <Empty title="Nothing slaughtered yet" /> : (
          <table className="responsive">
            <thead><tr><th>Record</th><th>Animal</th><th>Date</th><th className="right">Live</th><th className="right">Meat</th><th className="right">Bones</th><th className="right">Fat</th><th className="right">Waste</th><th className="right">Yield</th></tr></thead>
            <tbody>{rows.map(s => (
              <tr key={s.id}>
                <td className="title" data-label="Record"><strong>{s.id}</strong></td>
                <td data-label="Animal"><span>{s.aid}{byId[s.aid] && <span className="sub">{byId[s.aid].type} · {byId[s.aid].breed}</span>}</span></td>
                <td data-label="Date">{fmtDate(s.date)}</td>
                <td className="right" data-label="Live">{kg(s.live)}</td>
                <td className="right" data-label="Meat">{kg(s.meat)}</td>
                <td className="right" data-label="Bones">{kg(s.bones)}</td>
                <td className="right" data-label="Fat">{kg(s.fat)}</td>
                <td className="right" data-label="Waste">{kg(s.waste)}</td>
                <td className="right" data-label="Yield"><strong>{(s.meat / s.live * 100).toFixed(1)}%</strong></td>
              </tr>
            ))}</tbody>
          </table>
        )}</Async>
      </Card>
    </>
  );
}
