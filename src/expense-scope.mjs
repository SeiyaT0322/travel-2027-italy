// Existing GAS v3 accepts 400 UTF-16 units. Shared rows without attachments keep plain memos.
export function driveFileId(input){
 const s=String(input||'').trim();if(!s)return '';
 const match=s.match(/^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,120})(?:\/(?:view|preview|edit)?)?(?:\?[^#\s]*)?$/);
 if(match)return match[1];
 if(/^https:\/\/drive\.google\.com\/open\?/.test(s)){
   const id=new URL(s).searchParams.get('id')||'';if(/^[A-Za-z0-9_-]{10,120}$/.test(id))return id;
 }
 throw Error('Google Driveのファイルリンクを確認してください。');
}
export function metadata(x){
 const memo=String(x.memo??''),m=memo.match(/^\[IT19:(P|S):([A-Za-z0-9_-]{10,120}|-)\](?:\n|$)/);
 const plain={personal:false,memo,receipt:''};
 if(!m)return plain;
 if(m[1]==='P'&&(x.mode!=='custom'||x.shares?.length!==3||!x.shares.every((v,i)=>v===(x.payer===i?x.amount:0))))return plain;
 return {personal:m[1]==='P',memo:memo.slice(m[0].length),receipt:m[2]==='-'?'':'https://drive.google.com/file/d/'+m[2]+'/view'};
}
export function withMeta(form){
 const receipt=driveFileId(form.receipt),memo=String(form.memo??'').trim();
 const head=form.personal||receipt||memo.startsWith('[IT19:')?'[IT19:'+(form.personal?'P':'S')+':'+(receipt||'-')+']':'';
 const full=head+(head&&memo?'\n':'')+memo;
 if(full.length>400)throw Error('区分・リンクを含めて400文字までです。メモを'+(full.length-400)+'文字以上短くしてください。');
 if(!form.personal)return {...form,memo:full};
 return {...form,mode:'custom',shares:[0,1,2].map(i=>i===Number(form.payer)?form.amount:'0'),memo:full};
}
export const sharedRows=items=>items.filter(x=>!metadata(x).personal);
export function matchesSaved(x,p){
 return !!x&&['id','date','amount','currency','payer','mode','category','memo'].every(k=>x[k]===p[k])&&JSON.stringify(x.shares)===JSON.stringify(p.shares);
}

export function transfers(balances){
 if(balances.length!==3||!balances.every(Number.isSafeInteger)||balances.reduce((s,n)=>s+BigInt(n),0n)!==0n)throw Error('精算差額を確認してください');
 const remaining=balances.slice(),result=[];
 for(let from=0;from<3;from++)for(let to=0;to<3;to++){
  if(remaining[from]>=0||remaining[to]<=0)continue;
  const amount=Math.min(-remaining[from],remaining[to]);
  remaining[from]+=amount;remaining[to]-=amount;
  result.push({from,to,amount});
 }
 return result;
}
