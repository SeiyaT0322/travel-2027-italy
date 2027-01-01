import {splitExpense} from './expense.mjs';
// Cloudflare Access must protect the entire deployment. Identity verification is injected.
export function makeApi({verify,store}) {
 return async function handle(request) {
 const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 try {
 const user=await verify(request);
 if(!user)return reply({error:'Unauthorized'},401);
 const url=new URL(request.url);
 if(url.pathname==='/api/trip'&&request.method==='GET')return reply(await store.getTrip());
 if(url.pathname!=='/api/expenses')return reply({error:'Not found'},404);
 if(request.method==='GET')return reply(await store.listExpenses());
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==url.origin)return reply({error:'Forbidden'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Invalid content type'},415);
 const raw=await request.text();if(raw.length>8192)return reply({error:'Too large'},413);
 let row;try{const x=JSON.parse(raw);if(typeof x.id!=='string'||!/^[a-zA-Z0-9-]{16,64}$/.test(x.id))throw Error();if(!['JPY','EUR'].includes(x.currency))throw Error();if(typeof x.note!=='string'||x.note.length>200)throw Error();const result=splitExpense(x.total,x.payer,x.shares??null);row={id:x.id,currency:x.currency,total:x.total,payer:x.payer,note:x.note,shares:result.shares};}catch{return reply({error:'Invalid expense'},400)}
 const saved=await store.insertOnce(row);return reply(saved,200);
 }catch{return reply({error:'Unavailable'},503)}
 };
}
