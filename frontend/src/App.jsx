import {useCallback,useEffect,useState} from 'react';
import {request} from './api.js';
import {money,Badge,Stat,Table,Modal,Form} from './ui.jsx';

const PAGES=[['dashboard','📊','Dashboard'],['livestock','🐄','Livestock'],['slaughter','🔪','Slaughter'],['inventory','📦','Inventory'],['sales','🧾','Sales'],['customers','🤝','Customers'],['suppliers','🚚','Suppliers'],['expenses','💸','Expenses'],['reports','📈','Reports'],['users','👥','Users'],['account','🔐','My account']];
const ACCESS={ADMIN:PAGES.map(p=>p[0]),MANAGER:PAGES.map(p=>p[0]).filter(p=>p!=='users'),STAFF:['dashboard','livestock','slaughter','inventory','sales','customers','account']};
const PORTAL={ADMIN:'Admin portal',MANAGER:'Manager portal',STAFF:'Staff portal'};
const CATS=['Employee salaries','Labor charges','Electricity','Water','Transportation','Equipment maintenance','Packaging','Rent','Other expenses'];
const day=(n=0)=>new Date(Date.now()+18e6-n*864e5).toISOString().slice(0,10);
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const total=s=>sum(s.items,i=>i.kg*i.price)-s.disc;
const cogs=s=>sum(s.items,i=>i.kg*i.cost);

function Login({onDone}){
  const[busy,setBusy]=useState(false),[err,setErr]=useState(''),[show,setShow]=useState(false);
  const send=async e=>{e.preventDefault();setBusy(true);setErr('');
    try{const j=await request('POST','/login',Object.fromEntries(new FormData(e.target)));sessionStorage.setItem('t',j.token);await onDone()}
    catch(x){setErr(x.message);setBusy(false)}};
  return <div className="login"><div className="panel">
    <aside><div className="logo">🥩</div><h1>Slaughterhouse Management</h1><p>Livestock, stock, sales and profit in one place.</p></aside>
    <form onSubmit={send}><h2>Welcome back</h2><p className="muted">Your account is created by the admin.</p>
      <label>Username<input name="username" autoCapitalize="none" autoComplete="username" required/></label>
      <label>Password<input name="password" type={show?'text':'password'} autoComplete="current-password" required/></label>
      <label className="check"><input type="checkbox" checked={show} onChange={()=>setShow(!show)}/> Show password</label>
      {err&&<p className="error">{err}</p>}
      <button className="primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button></form>
  </div></div>;
}

export default function App(){
  const[data,setData]=useState(null),[signedOut,setOut]=useState(!sessionStorage.getItem('t'));
  const[page,setPage]=useState(location.hash.slice(1)||'dashboard'),[menu,setMenu]=useState(false);
  const[form,setForm]=useState(null),[invoice,setInvoice]=useState(null),[toast,setToast]=useState(''),[users,setUsers]=useState([]),[period,setPeriod]=useState(30);
  const logout=()=>{sessionStorage.clear();setData(null);setOut(true)};
  const note=m=>{setToast(m);setTimeout(()=>setToast(''),2500)};
  const load=useCallback(async()=>{
    try{const j=await request('GET','/state');setData(j);setOut(false);if(j.role==='ADMIN')setUsers(await request('GET','/users'))}
    catch(e){if(e.status===401)logout();else note(e.message)}},[]);
  useEffect(()=>{if(!signedOut)load();const h=()=>setPage(location.hash.slice(1));addEventListener('hashchange',h);return()=>removeEventListener('hashchange',h)},[]);

  if(signedOut)return <Login onDone={load}/>;
  if(!data)return <div className="center"><div className="spin"/>Loading…{toast&&<><p className="error">{toast}</p><button onClick={load}>Retry</button></>}</div>;

  const{role,user,state:d}=data,boss=role!=='STAFF';
  const current=ACCESS[role].includes(page)?page:'dashboard';
  const save=async(m,u,b)=>{const r=await request(m,u,b);await load();note('Saved');return r};
  const run=(m,u,b)=>save(m,u,b).catch(e=>note(e.message));
  const open=(title,fields,values,submit)=>setForm({title,fields,values,submit});
  const del=(u,what)=>confirm('Delete '+what+'?')&&run('DELETE',u);
  const Btn=(label,fn,cls='')=><button className={'small '+cls} onClick={fn}>{label}</button>;
  const Add=(label,fn)=><button className="primary" onClick={fn}>+ {label}</button>;
  const cname=id=>d.cust.find(c=>c.id===id)?.name||'-';
  const due=id=>sum(d.sales.filter(s=>s.cid===id),s=>total(s)-s.paid);
  const meat=d.inv.filter(i=>!['Bones','Fat'].includes(i.id));
  const low=d.inv.filter(i=>i.kg<i.min);

  const animal=a=>open(a?'Edit animal':'Add animal',[['type','Type','select',['Cow','Buffalo','Goat','Sheep']],['breed','Breed','text'],['wt','Weight (kg)','number'],['supplier','Supplier','text'],['price','Price (PKR)','number'],['date','Date','date']],a||{date:day()},v=>save(a?'PUT':'POST','/livestock'+(a?'/'+a.id:''),v));
  const slaughter=()=>{const list=d.livestock.filter(a=>['Received','Approved'].includes(a.status));if(!list.length)return note('Add an animal first');
    open('New slaughter',[['aid','Animal','select',list.map(a=>[a.id,`${a.id} · ${a.type} · ${a.wt} kg`])],['date','Date','date'],['meat','Meat (kg)','number'],['bones','Bones (kg)','number'],['fat','Fat (kg)','number'],['waste','Waste (kg)','number']],{date:day(),bones:0,fat:0,waste:0},v=>save('POST','/slaughter',v))};
  const sale=()=>{const list=meat.filter(i=>i.kg>0);if(!list.length)return note('No meat in stock');
    open('New sale',[['cid','Customer','select',d.cust.map(c=>[c.id,c.name])],['inv','Product','select',list.map(i=>[i.id,`${i.id} (${i.kg.toFixed(1)} kg)`])],['kg','Quantity (kg)','number'],['price','Price per kg','number'],['disc','Discount','number'],['paid','Paid now','number']],{disc:0,paid:0},
      async v=>{const r=await save('POST','/sales',v);setInvoice(r.inv)})};
  const expense=e=>open(e?'Edit expense':'Add expense',[['cat','Category','select',CATS],['desc','Description','text'],['amt','Amount','number'],['date','Date','date']],e||{date:day()},v=>save(e?'PUT':'POST','/expenses'+(e?'/'+e.id:''),v));

  const report=days=>{const from=day(days-1),inside=x=>x.date>=from&&x.date<=day();
    const s=d.sales.filter(inside),e=d.exp.filter(inside),rev=sum(s,total),cost=sum(s,cogs),ex=sum(e,x=>x.amt);return{s,e,rev,cost,ex,net:rev-cost-ex}};
  const csv=()=>{const r=report(period),q=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
    const rows=[['Type','ID','Date','Detail','Amount'],...r.s.map(s=>['Sale',s.id,s.date,cname(s.cid),total(s)]),...r.e.map(e=>['Expense',e.id,e.date,e.cat,e.amt])];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(x=>x.map(q).join(',')).join('\r\n')]));a.download='report.csv';a.click()};

  const views={
    dashboard:()=>{const week=[6,5,4,3,2,1,0].map(n=>[day(n).slice(5),sum(d.sales.filter(s=>s.date===day(n)),total)]),max=Math.max(1,...week.map(w=>w[1])),r=report(30);
      return <>
        <div className="grid">
          <Stat icon="💰" label="Today's sales" value={money(report(1).rev)}/>
          <Stat icon="🥩" label="Meat in stock" value={sum(meat,i=>i.kg).toFixed(0)+' kg'}/>
          <Stat icon="⏳" label="Pending payments" value={money(sum(d.cust,c=>due(c.id)))}/>
          {boss?<Stat icon="📈" label="Profit (30 days)" value={money(r.net)}/>:<Stat icon="🧾" label="Total invoices" value={d.sales.length}/>}
        </div>
        {!!low.length&&<div className="alert">⚠️ Low stock: {low.map(i=>`${i.id} (${i.kg} kg)`).join(', ')}</div>}
        <div className="two">
          <div className="card"><h3>Sales, last 7 days</h3><div className="chart">{week.map(([l,v])=><div key={l} title={money(v)}><span style={{height:v/max*130}}/>{l}</div>)}</div></div>
          <div className="card"><h3>Recent sales</h3>{d.sales.slice(-5).reverse().map(s=><p className="row" key={s.id}><span>{cname(s.cid)}</span><b>{money(total(s))}</b></p>)}</div>
        </div></>},
    livestock:()=><Table head={['ID','Type','Breed','Weight','Supplier','Price','Date','Status','']} action={boss&&Add('Animal',()=>animal())} rows={d.livestock.map(a=>({id:a.id,cells:[a.id,a.type,a.breed,a.wt+' kg',a.supplier,money(a.price),a.date,<Badge tone={a.status==='Rejected'?'bad':'ok'}>{a.status}</Badge>,
      boss&&a.status!=='Slaughtered'&&<>{a.status==='Received'&&<>{Btn('Approve',()=>run('POST',`/livestock/${a.id}/status`,{status:'Approved'}))}{Btn('Reject',()=>run('POST',`/livestock/${a.id}/status`,{status:'Rejected'}))}</>}{Btn('Edit',()=>animal(a))}{Btn('Delete',()=>del('/livestock/'+a.id,a.id),'danger')}</>]}))}/>,
    slaughter:()=><Table head={['ID','Animal','Date','Live kg','Meat kg','Bones','Fat','Waste','Yield']} action={boss&&Add('Slaughter',slaughter)} rows={d.slaughter.map(s=>({id:s.id,cells:[s.id,s.aid,s.date,s.live,s.meat,s.bones,s.fat,s.waste,(s.meat/s.live*100).toFixed(1)+'%']}))}/>,
    inventory:()=><Table head={['Item','Stock','Minimum','Cost/kg','Status','']} rows={d.inv.map(i=>({id:i.id,cells:[i.id,i.kg.toFixed(1)+' kg',i.min,money(i.cost),<Badge tone={i.kg<i.min?'bad':'ok'}>{i.kg<i.min?'Low':'OK'}</Badge>,
      boss&&Btn('Adjust',()=>open('Adjust '+i.id,[['d','Add (+) or remove (−) kg','number'],['min','Minimum kg','number']],{d:0,min:i.min},v=>save('POST',`/inventory/${encodeURIComponent(i.id)}/adjust`,v)))]}))}/>,
    sales:()=><Table head={['Invoice','Date','Customer','Total','Paid','Balance','']} action={Add('Sale',sale)} rows={[...d.sales].reverse().map(s=>({id:s.id,cells:[s.id,s.date,cname(s.cid),money(total(s)),money(s.paid),money(total(s)-s.paid),Btn('Invoice',()=>setInvoice(s.id))]}))}/>,
    customers:()=><Table head={['Name','Phone','Type','Outstanding','']} action={Add('Customer',()=>open('Add customer',[['name','Name','text'],['phone','Phone','text'],['type','Type','select',['Retail','Wholesale','Business']]],{},v=>save('POST','/customers',v)))} rows={d.cust.map(c=>({id:c.id,cells:[c.name,c.phone,c.type,money(due(c.id)),
      <>{due(c.id)>0&&Btn('Receive payment',()=>open('Payment from '+c.name,[['amt','Amount','number']],{},v=>save('POST',`/customers/${c.id}/payment`,v)))}{boss&&Btn('Delete',()=>del('/customers/'+c.id,c.name),'danger')}</>]}))}/>,
    suppliers:()=><Table head={['Name','Phone','Address','']} action={Add('Supplier',()=>open('Add supplier',[['name','Name','text'],['phone','Phone','text'],['address','Address','text']],{},v=>save('POST','/suppliers',v)))} rows={d.sup.map(s=>({id:s.id,cells:[s.name,s.phone,s.address,Btn('Delete',()=>del('/suppliers/'+s.id,s.name),'danger')]}))}/>,
    expenses:()=><Table head={['Date','Category','Description','Amount','']} action={Add('Expense',()=>expense())} rows={[...d.exp].reverse().map(e=>({id:e.id,cells:[e.date,e.cat,e.desc,money(e.amt),<>{Btn('Edit',()=>expense(e))}{Btn('Delete',()=>del('/expenses/'+e.id,'this expense'),'danger')}</>]}))}/>,
    reports:()=>{const r=report(period);return <>
      <div className="bar"><select value={period} onChange={e=>setPeriod(+e.target.value)}><option value="1">Today</option><option value="7">7 days</option><option value="30">30 days</option><option value="36500">All time</option></select><button onClick={csv}>Export CSV</button><button onClick={()=>print()}>Print / PDF</button></div>
      <div className="grid"><Stat icon="💰" label="Revenue" value={money(r.rev)}/><Stat icon="🥩" label="Cost of goods" value={money(r.cost)}/><Stat icon="💸" label="Expenses" value={money(r.ex)}/><Stat icon="📈" label="Net profit" value={money(r.net)}/></div></>},
    users:()=><Table head={['Username','Portal','']} action={Add('User',()=>open('Create user',[['username','Username','text'],['password','Password (8+ characters)','password'],['role','Portal','select',[['STAFF','Staff'],['MANAGER','Manager']]]],{},v=>save('POST','/users',v)))} rows={users.map(u=>({id:u.id,cells:[u.id,PORTAL[u.role],
      u.role!=='ADMIN'&&<>{Btn('Reset password',()=>open('New password for '+u.id,[['password','New password','password']],{},v=>save('POST',`/users/${u.id}/password`,v)))}{Btn('Delete',()=>del('/users/'+u.id,u.id),'danger')}</>]}))}/>,
    account:()=><div className="card"><h3>{user}</h3><p className="muted">{PORTAL[role]}</p><button className="primary" onClick={()=>open('Change password',[['old','Current password','password'],['password','New password (8+ characters)','password']],{},v=>save('POST','/password',v))}>Change password</button></div>
  };
  const inv=d.sales.find(s=>s.id===invoice);

  return <div className="app">
    <nav className={menu?'open':''}>
      <header><b>🥩 Slaughterhouse</b><button className="menu" onClick={()=>setMenu(!menu)}>☰</button></header>
      <div className="links">{PAGES.filter(p=>ACCESS[role].includes(p[0])).map(([k,icon,label])=><a key={k} href={'#'+k} className={k===current?'on':''} onClick={()=>setMenu(false)}>{icon} {label}</a>)}<button onClick={logout}>Sign out</button></div>
    </nav>
    <main><div className="title"><h2>{PAGES.find(p=>p[0]===current)[2]}</h2><Badge>{PORTAL[role]} · {user}</Badge></div>{views[current]()}</main>
    {form&&<Form {...form} close={()=>setForm(null)}/>}
    {inv&&<Modal title={'Invoice '+inv.id} close={()=>setInvoice(null)}><p className="muted">{inv.date} · {cname(inv.cid)}</p>
      {inv.items.map(i=><p className="row" key={i.inv}><span>{i.inv}: {i.kg} kg × {i.price}</span><b>{money(i.kg*i.price)}</b></p>)}
      <p className="row"><span>Discount</span><span>{money(inv.disc)}</span></p><p className="row"><span>Total</span><b>{money(total(inv))}</b></p><p className="row"><span>Paid</span><span>{money(inv.paid)}</span></p>
      <div className="bar end"><button onClick={()=>print()}>Print</button><button onClick={()=>setInvoice(null)}>Close</button></div></Modal>}
    {toast&&<div className="toast">{toast}</div>}
  </div>;
}
