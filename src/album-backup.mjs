import {albumMeta,openPhoto} from './album-crypto.mjs';
const MAGIC='IT27ALB1',MAX=30,MAX_CIPHER=2000016,MAX_HEADER=300000;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const bytes=x=>x instanceof Uint8Array?x:new Uint8Array(x);
const same=(a,b)=>{a=bytes(a);b=bytes(b);return a.length===b.length&&a.every((v,i)=>v===b[i])};
function descriptor(r){const m=albumMeta(r);if(r.v!==1||!(r.salt instanceof Uint8Array)||r.salt.length!==16||!(r.iv instanceof Uint8Array)||r.iv.length!==12||!(r.cipher instanceof ArrayBuffer)||r.cipher.byteLength<24||r.cipher.byteLength>MAX_CIPHER)throw Error('写真データ形式が不正です');return {...m,v:1,salt:[...r.salt],iv:[...r.iv],size:r.cipher.byteLength,...(r.note?{note:r.note}:{})}}
function unique(rows){if(!Array.isArray(rows)||rows.length>MAX||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('写真数またはIDが不正です')}
export async function createBackup(rows,pass,c=globalThis.crypto){unique(rows);if(!rows.length)throw Error('保存済み写真がありません');const meta=rows.map(descriptor);for(const r of rows){await openPhoto(r,pass,c);await photoNote(r,pass,c)}const header=enc.encode(JSON.stringify({format:MAGIC,rows:meta}));if(header.length>MAX_HEADER)throw Error('ヘッダーが大きすぎます');const length=new Uint8Array(4);new DataView(length.buffer).setUint32(0,header.length);return new Blob([enc.encode(MAGIC),length,header,...rows.map(r=>r.cipher)],{type:'application/octet-stream'})}
export async function readBackup(file,pass,c=globalThis.crypto){if(!file||!Number.isSafeInteger(file.size)||file.size<12||file.size>12+MAX_HEADER+MAX*MAX_CIPHER)throw Error('バックアップのサイズが不正です');const first=new Uint8Array(await file.slice(0,12).arrayBuffer());if(dec.decode(first.slice(0,8))!==MAGIC)throw Error('イタリア写真バックアップではありません');const n=new DataView(first.buffer).getUint32(8);if(n<2||n>MAX_HEADER||12+n>file.size)throw Error('ヘッダーが不正です');const h=JSON.parse(dec.decode(await file.slice(12,12+n).arrayBuffer()));if(h.format!==MAGIC||!Array.isArray(h.rows)||!h.rows.length)throw Error('バックアップ形式が不正です');unique(h.rows);let pos=12+n;const rows=[];for(const x of h.rows){const m=albumMeta(x),arr=(a,len)=>Array.isArray(a)&&a.length===len&&a.every(z=>Number.isInteger(z)&&z>=0&&z<=255);if(x.v!==1||!arr(x.salt,16)||!arr(x.iv,12)||!Number.isInteger(x.size)||x.size<24||x.size>MAX_CIPHER||pos+x.size>file.size)throw Error('暗号化写真の形式が不正です');const r={...m,v:1,salt:Uint8Array.from(x.salt),iv:Uint8Array.from(x.iv),cipher:await file.slice(pos,pos+x.size).arrayBuffer()};if(x.note!==undefined){
 const n=x.note;if(!n||n.v!==1||!arr(n.salt,16)||!arr(n.iv,12)||!Array.isArray(n.cipher)||n.cipher.length>2500||!arr(n.cipher,n.cipher.length)||Object.keys(n).sort().join()!=='cipher,iv,salt,v')throw Error('コメントの形式が不正です');
 r.note=n;await photoNote(r,pass,c);
}await openPhoto(r,pass,c);rows.push(r);pos+=x.size}if(pos!==file.size)throw Error('余分なデータがあります');return rows}
export function mergeBackup(existing,incoming){unique(existing);unique(incoming);const byId=new Map(existing.map(r=>[r.id,r])),add=[];for(const r of incoming){descriptor(r);const old=byId.get(r.id);if(old){if(JSON.stringify(descriptor(old))!==JSON.stringify(descriptor(r))||!same(old.cipher,r.cipher))throw Error('同じIDの異なる写真があります。上書きしません');continue}add.push(r)}if(existing.length+add.length>MAX)throw Error('最大30枚を超えます。追加しません');return add}


import {sealDraft,openDraft} from './outbox.mjs';
export async function photoNote(row,pass,c=globalThis.crypto){
 if(row.note===undefined)return '';
 const value=await openDraft(row.note,pass,c);
 if(value.kind!=='album-note'||value.id!==row.id||typeof value.text!=='string'||value.text.length>300)throw Error('写真コメントが不正です');
 return value.text;
}
export async function withNote(row,text,pass,c=globalThis.crypto){
 if(typeof text!=='string'||text.length>300)throw Error('コメントは300文字以内です');
 await openPhoto(row,pass,c);
 return {...row,note:await sealDraft({kind:'album-note',id:row.id,text},pass,c)};
}
