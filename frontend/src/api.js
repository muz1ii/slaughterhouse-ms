const local=['localhost','127.0.0.1'].includes(location.hostname);
const BASE=import.meta.env.VITE_API_URL??(local?(location.port==='5173'?'http://localhost:3000':''):'https://slaughterhouse-msbackend.vercel.app');
// older records were saved HTML-escaped; turn them back into normal text
const plain=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(_,c)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[c]));
export async function request(method,url,body){
  let r;
  try{r=await fetch(BASE+'/api'+url,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+(sessionStorage.getItem('t')||'')},body:body&&JSON.stringify(body)})}
  catch{throw Error('Cannot reach the server')}
  const j=JSON.parse(await r.text()||'{}',(k,v)=>typeof v==='string'?plain(v):v);
  if(!r.ok)throw Object.assign(Error(j.error||'Request failed'),{status:r.status});
  return j;
}
