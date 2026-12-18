import {useState} from 'react';
export const money=n=>'PKR '+Math.round(n).toLocaleString('en-US');
export const Badge=({tone='ok',children})=><span className={'badge '+tone}>{children}</span>;
export const Stat=({label,value,icon})=><div className="card stat"><i>{icon}</i><div><small>{label}</small><b>{value}</b></div></div>;
export function Table({head,rows,action}){
  const[q,setQ]=useState(''),[n,setN]=useState(20);
  const list=rows.filter(r=>r.cells.filter(c=>typeof c!=='object').join(' ').toLowerCase().includes(q.toLowerCase()));
  return <div className="card">
    <div className="bar"><input placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/>{action}</div>
    <div className="scroll"><table><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{list.slice(0,n).map(r=><tr key={r.id}>{r.cells.map((c,i)=><td key={i} data-l={head[i]}>{c}</td>)}</tr>)}</tbody></table></div>
    {!list.length&&<p className="muted">No records yet.</p>}
    {list.length>n&&<button onClick={()=>setN(n+20)}>Show more</button>}
  </div>;
}
export function Modal({title,children,close}){
  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal" role="dialog" aria-label={title}><h3>{title}</h3>{children}</div></div>;
}
// fields: [name, label, type, options]
export function Form({title,fields,values={},submit,close}){
  const[busy,setBusy]=useState(false),[err,setErr]=useState('');
  const send=async e=>{e.preventDefault();setBusy(true);setErr('');
    try{await submit(Object.fromEntries(new FormData(e.target)));close()}catch(x){setErr(x.message);setBusy(false)}};
  return <Modal title={title} close={close}><form onSubmit={send}>
    {fields.map(([k,label,type,opts])=><label key={k}>{label}
      {type==='select'?<select name={k} defaultValue={values[k]}>{opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return <option key={v} value={v}>{t}</option>})}</select>
      :<input name={k} type={type} step="any" defaultValue={values[k]} required={!['phone','address','desc'].includes(k)}/>}</label>)}
    {err&&<p className="error">{err}</p>}
    <div className="bar end"><button type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':'Save'}</button></div>
  </form></Modal>;
}
