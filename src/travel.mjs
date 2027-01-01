import {splitExpense} from './expense.mjs?v=20270101-27';
export const CATS=["食事","飲み物","交通","宿泊","入園料","スパ","ツアー","両替","その他"];
export const PEOPLE=["参加者A","参加者B","参加者C"];
export function minor(value,currency){
  const s=String(value).trim();
  if(!["EUR","JPY"].includes(currency)||!(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(s))||(currency==="JPY"&&s.includes(".")))throw Error("金額と通貨を確認してください");
  const [a,b=""]=s.split("."),n=currency==="EUR"?Number(a)*100+Number(b.padEnd(2,"0")):Number(a);
  if(!Number.isSafeInteger(n)||n>10000000)throw Error("金額が大きすぎます");
  return n;
}
export function displayMinor(n,c){return new Intl.NumberFormat('ja-JP',{style:'currency',currency:c}).format(n/(c==="EUR"?100:1));}
export function payload(form,id,version){
  const amount=minor(form.amount,form.currency),payer=Number(form.payer);
  if(!/^\d{4}-\d\d-\d\d$/.test(form.date)||!Number.isFinite(Date.parse(form.date+"T12:00:00Z"))||new Date(form.date+"T12:00:00Z").toISOString().slice(0,10)!==form.date)throw Error("日付を確認してください");
  if(!CATS.includes(form.category))throw Error("費目を選択してください");
  if(!["equal","custom"].includes(form.mode))throw Error("負担方式を確認してください");
  const custom=form.mode==="custom"?form.shares.map(s=>minor(s,form.currency)):null;
  const {shares}=splitExpense(amount,payer,custom);
  return {id,version,date:form.date,payer,category:form.category,currency:form.currency,amount,shares,mode:form.mode,memo:form.memo};
}
export function totals(items){
  const result={EUR:[0,0,0],JPY:[0,0,0]};
  for(const x of items){const {balances}=splitExpense(x.amount,x.payer,x.shares); balances.forEach((n,i)=>result[x.currency][i]+=n);}
  return result;
}
export function gasURL(s){const u=new URL(s);const gas=u.hostname==="script.google.com"&&/^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname);const worker=/^(?:[a-z0-9-]+\.)+workers\.dev$/.test(u.hostname)&&(u.pathname==="/"||u.pathname==="/expenses");if(u.protocol!=="https:"||(!gas&&!worker)||u.port||u.username||u.password||u.search||u.hash)throw Error("イタリア専用API URLを指定してください");return u.href;}
export function gasClient(endpoint,secret,fetcher=fetch){
  const url=gasURL(endpoint);
  const isSession=typeof secret==="object"&&secret!==null&&typeof secret.sessionToken==="string"&&/^[a-f0-9]{64}$/.test(secret.sessionToken);
  if(!isSession&&(typeof secret!=="string"||secret.length<8))throw Error("接続キーを確認してください");
  const auth=isSession?{sessionToken:secret.sessionToken}:{secret};
  return async(action,payload={})=>{
    const response=await fetcher(url,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({action,payload,...auth}),credentials:"omit",redirect:"follow",cache:"no-store",referrerPolicy:"no-referrer"});
    let r;try{r=await response.json();}catch(_){throw Error("接続に失敗しました");}
    if(!response.ok)throw Error(r.error||"接続に失敗しました");
    if(!r.ok)throw Error(r.error||"処理に失敗しました");
    if(action==="healthcheck"&&(r.service!=="italy-expenses"||r.version!==3))throw Error("イタリア専用の接続先ではありません");
    return r;
  };
}

/** Allocate the stored JPY equivalent of each expense, conserving whole yen. */
export function yenTotals(items){
  const balances=[0,0,0];let total=0,excluded=0;
  for(const x of items){
    const yen=x.currency==='JPY'?x.amount:x.currency==='EUR'?x.yen:undefined;
    if(!Number.isSafeInteger(yen)||yen<0){excluded++;continue;}
    const {shares}=splitExpense(x.amount,x.payer,x.shares);
    const denom=BigInt(x.amount);
    const parts=shares.map((s,i)=>({i,q:Number(BigInt(s)*BigInt(yen)/denom),r:BigInt(s)*BigInt(yen)%denom}));
    const remainder=yen-parts.reduce((a,p)=>a+p.q,0);
    parts.sort((a,b)=>a.r===b.r?a.i-b.i:a.r>b.r?-1:1);
    for(let i=0;i<remainder;i++)parts[i].q++;
    for(const p of parts)balances[p.i]+=(p.i===x.payer?yen:0)-p.q;
    total+=yen;
  }
  return {balances,total,excluded};
}
