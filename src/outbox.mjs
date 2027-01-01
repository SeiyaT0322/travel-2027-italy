import {matchesSaved} from './expense-scope.mjs';
export async function replayCreate(client,p){
 const rows=(await client('list')).items;
 if(!Array.isArray(rows))throw Error('一覧取得失敗');
 const old=rows.find(x=>x.id===p.id);
 if(old){if(!matchesSaved(old,p))throw Error('登録ID競合');return old;}
 const r=await client('create',p);
 if(!matchesSaved(r.item,p))throw Error('保存結果不一致');
 return r.item;
}
export async function sealDraft(p,passphrase,cryptoApi=globalThis.crypto){
 if(typeof passphrase!=='string'||passphrase.length<12)throw Error('12文字以上の専用パスフレーズが必要');
 const salt=cryptoApi.getRandomValues(new Uint8Array(16)),iv=cryptoApi.getRandomValues(new Uint8Array(12));
 const key=await derive(passphrase,salt,cryptoApi);
 const bytes=await cryptoApi.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('ITALY-2027:outbox:v1')},key,new TextEncoder().encode(JSON.stringify(p)));
 return {v:1,salt:[...salt],iv:[...iv],cipher:[...new Uint8Array(bytes)]};
}
async function derive(pass,salt,c){const k=await c.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return c.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
export async function openDraft(record,pass,c=globalThis.crypto){
 if(record.v!==1||record.salt.length!==16||record.iv.length!==12||record.cipher.length>20000)throw Error('不正な下書き');
 const key=await derive(pass,new Uint8Array(record.salt),c);
 return JSON.parse(new TextDecoder().decode(await c.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv),additionalData:new TextEncoder().encode('ITALY-2027:outbox:v1')},key,new Uint8Array(record.cipher))));
}
