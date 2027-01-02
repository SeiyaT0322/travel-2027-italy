import {photoNote,withNote,createBackup,readBackup,mergeBackup} from './src/album-backup.mjs';
import {sealPhoto,openPhoto} from './src/album-crypto.mjs';
const $=id=>document.getElementById(id),status=t=>$('albumStatus').textContent=t;
let database,viewUrl='',busy=false,revision=0;
function db(){if(!database)database=new Promise((ok,fail)=>{const r=indexedDB.open('italy-2027-private-album-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(Error('保存領域を開けません'));r.onblocked=()=>fail(Error('別タブを閉じてください'))}).catch(e=>{database=null;throw e});return database}
async function read(id){const d=await db();return new Promise((ok,fail)=>{const s=d.transaction('photos','readonly').objectStore('photos'),r=id?s.get(id):s.getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(Error('写真を取得できません'))})}
async function write(row,id){const d=await db();return new Promise((ok,fail)=>{const tx=d.transaction('photos','readwrite'),s=tx.objectStore('photos');let full=false;if(row){const n=s.count();n.onsuccess=()=>{if(n.result>=30){full=true;tx.abort()}else s.add(row)}}else s.delete(id);tx.oncomplete=ok;tx.onabort=()=>fail(Error(full?'最大30枚です':'保存・削除できません'));tx.onerror=()=>fail(Error('保存・削除できません'))})}
let viewing=null,timer;
function clear(){clearTimeout(timer);revision++;viewing=null;$('large').removeAttribute('src');$('comment').value='';$('viewerStatus').textContent='';if($('viewer').open)$('viewer').close();if(viewUrl)URL.revokeObjectURL(viewUrl);viewUrl='';$('albumPreview').removeAttribute('src');$('albumPreview').hidden=true;$('albumPass').value=''}
async function list(){const ticket=++revision,rows=await read();if(ticket!==revision)return;const d=$('albumFilterDate').value,p=$('albumFilterPerson').value;const shown=rows.filter(x=>(!d||x.date===d)&&(p===''||x.person===Number(p))).sort((a,b)=>a.date.localeCompare(b.date)||a.person-b.person);const sel=$('albumSelection');sel.replaceChildren();for(const [i,r] of shown.entries()){const o=document.createElement('option');o.value=r.id;o.textContent=r.date+' / 参加者'+['A','B','C'][r.person]+' / 写真 '+(i+1);sel.append(o)}status('表示 '+shown.length+'枚 / 保存 '+rows.length+'枚（最大30）・暗号化画像 '+(rows.reduce((n,r)=>n+r.cipher.byteLength,0)/1000000).toFixed(1)+' MB')}
for(const d of ['2027-02-24','2027-02-25','2027-02-26','2027-02-27','2027-02-28','2027-03-01','2027-03-02','2027-03-03','2027-03-04'])for(const id of ['albumDate','albumFilterDate']){const o=document.createElement('option');o.value=d;o.textContent=d;$(id).append(o)}
async function act(f){if(busy)return;busy=true;for(const id of ['albumSave','albumView','albumDelete','albumExportOne','albumExportAll','albumImport','cloudList','cloudGet','cloudPut','cloudDelete','prev','next','saveComment','deletePhoto'])$(id).disabled=true;try{await f()}catch(e){if($('viewer').open)$('viewerStatus').textContent=e.name==='OperationError'?'パスフレーズが違います':e.message;status(e.name==='OperationError'?'パスフレーズが違うかデータが破損しています。':e.message||'処理できません')}finally{busy=false;$('albumPass').value='';for(const id of ['albumSave','albumView','albumDelete','albumExportOne','albumExportAll','albumImport','cloudList','cloudGet','cloudPut','cloudDelete','prev','next','saveComment','deletePhoto'])$(id).disabled=false;if(viewing){$('prev').disabled=viewing.index===0;$('next').disabled=viewing.index===$('albumSelection').length-1}}}
$('albumSave').onclick=()=>act(async()=>{const f=$('albumFile').files[0],pass=$('albumPass').value;if(!f||f.size>2000000)throw Error('JPEG・PNGを2MB以内で選択してください');const meta={id:crypto.randomUUID(),date:$('albumDate').value,person:Number($('albumPerson').value),mime:f.type};await write(await sealPhoto(meta,new Uint8Array(await f.arrayBuffer()),pass));$('albumFile').value='';clear();await list();status('暗号化保存しました')});
$('albumDelete').onclick=()=>act(async()=>{const id=$('albumSelection').value,pass=$('albumPass').value;if(!id)throw Error('写真を選択してください');const r=await read(id);if(!r)throw Error('写真が見つかりません');await openPhoto(r,pass);if(!confirm('選択した写真をこの端末から削除しますか？'))return;await changePhoto(r,null);clear();await list()});
for(const id of ['albumFilterDate','albumFilterPerson'])$(id).onchange=()=>{clear();list().catch(e=>status(e.message))};$('albumSelection').onchange=clear;document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});window.addEventListener('pagehide',clear);list().catch(e=>status(e.message));

async function exportRows(all){const pass=$('albumPass').value,rows=all?await read():[$('albumSelection').value?await read($('albumSelection').value):null].filter(Boolean);const blob=await createBackup(rows,pass);const file=new File([blob],'italy-2027-album.it27album',{type:'application/octet-stream'});if(!confirm('暗号化ファイルを端末に保存、または選択した相手に共有しますか？'))return;const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status('暗号化ファイルの保存を開始しました。共有する場合はファイルアプリから相手を選んでください。')}
$('albumExportOne').onclick=()=>act(()=>exportRows(false));$('albumExportAll').onclick=()=>act(()=>exportRows(true));
async function importAtomic(rows){const d=await db();return new Promise((ok,fail)=>{const tx=d.transaction('photos','readwrite'),s=tx.objectStore('photos'),r=s.getAll();let n=0,error=null;r.onsuccess=()=>{try{const add=mergeBackup(r.result,rows);n=add.length;for(const row of add)s.add(row)}catch(e){error=e;tx.abort()}};tx.oncomplete=()=>ok(n);tx.onabort=()=>fail(error||Error('取り込みに失敗しました'));tx.onerror=()=>fail(error||Error('取り込みに失敗しました'))})}
$('albumImport').onclick=()=>act(async()=>{const file=$('albumBackupFile').files[0],pass=$('albumPass').value;if(!file)throw Error('暗号化ファイルを選択してください');const rows=await readBackup(file,pass);if(!confirm(rows.length+'枚の検証済み写真を追加しますか？ 同じ写真は追加しません。'))return;const count=await importAtomic(rows);$('albumBackupFile').value='';clear();await list();status(count+'枚追加・'+(rows.length-count)+'枚重複除外')});


// The original viewer stays unlocked only until closed, hidden or timed out.
function changePhoto(row,next){
 return db().then(d=>new Promise((resolve,reject)=>{
  const tx=d.transaction('photos','readwrite'),store=tx.objectStore('photos'),r=store.get(row.id);
  r.onsuccess=()=>{
   const current=r.result;
   if(!current||JSON.stringify(current.note)!==JSON.stringify(row.note)||String(current.iv)!==String(row.iv)||String(current.salt)!==String(row.salt)){tx.abort();return}
   if(next)store.put(next);else store.delete(row.id);
  };
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error('別の変更があります。開き直してください'));
 }));
}
async function showPhoto(index,pass){
 const sel=$('albumSelection'),id=sel.options[index]?.value,ticket=revision;
 if(!id)throw Error('写真を選択してください');
 const row=await read(id);
 if(!row)throw Error('写真が見つかりません');
 const bytes=await openPhoto(row,pass),note=await photoNote(row,pass);
 if(ticket!==revision||document.hidden||sel.options[index]?.value!==id)throw Error('表示条件が変わりました');
 if(viewUrl)URL.revokeObjectURL(viewUrl);
 viewUrl=URL.createObjectURL(new Blob([bytes],{type:row.mime}));
 viewing={row,index,pass,note};sel.selectedIndex=index;
 $('large').src=viewUrl;$('comment').value=note;
 $('viewIndex').textContent=(index+1)+' / '+sel.length;
 $('photoInfo').textContent=sel.options[index].textContent;
 $('prev').disabled=index===0;$('next').disabled=index===sel.length-1;
 $('viewerStatus').textContent='5分後または画面を離れると閉じます。';
 if(!$('viewer').open)$('viewer').showModal();
 clearTimeout(timer);timer=setTimeout(clear,300000);
}
$('albumView').onclick=()=>act(()=>showPhoto($('albumSelection').selectedIndex,$('albumPass').value));
$('close').onclick=clear;
$('viewer').addEventListener('close',()=>{if(viewing&&!$('viewer').open)clear()});
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>act(async()=>{
 if(!viewing)return;
 if(viewing.note!==$('comment').value&&!confirm('未保存のコメントを破棄して移動しますか？'))return;
 await showPhoto(viewing.index+n,viewing.pass);
});
$('saveComment').onclick=()=>act(async()=>{
 const v=viewing;if(!v)return;const note=$('comment').value,row=await withNote(v.row,note,v.pass);
 if(v!==viewing)return;
 await changePhoto(v.row,row);
 if(viewing===v){v.row=row;v.note=note;$('viewerStatus').textContent='この端末に暗号化して保存しました'}
});
$('download').onclick=()=>{
 if(!viewing||!confirm('暗号化を解除した写真を端末に保存しますか？'))return;
 const a=document.createElement('a');a.href=viewUrl;
 a.download='italy-'+viewing.row.date+(viewing.row.mime==='image/png'?'.png':'.jpg');
 document.body.append(a);a.click();a.remove();
};
$('deletePhoto').onclick=()=>act(async()=>{
 const v=viewing;if(!v||!confirm('この端末の写真とコメントを削除しますか？'))return;
 if(v!==viewing)return;await changePhoto(v.row,null);clear();await list();
});
window.addEventListener('storage',e=>{if(!e.key||e.key==='italy-expense-session-v3'){clear();$('cloudSelection').replaceChildren()}});

async function cloud(action){
 const pass=$('albumPass').value,ticket=revision,local=$('albumSelection').value,sel=$('cloudSelection'),remote=sel.value;
 const {extensionClient}=await import('./src/extension-client.mjs');
 const c=await extensionClient(localStorage,'albumShared');
 function check(){c.assertCurrent();if(document.hidden||ticket!==revision||sel.value!==remote||local!==$('albumSelection').value)throw Error('表示条件が変わりました')}
 async function call(name,payload){
  check();const result=await c.call(name,payload);check();return result.album;
 }
 if(action==='List'){
  const {rows}=await call('albumList',{});
  sel.replaceChildren();
  for(const [i,r] of rows.entries()){
   const opt=document.createElement('option');opt.value=r.id;opt.textContent='写真 '+(i+1)+' ・ '+r.id.slice(0,8)+' ・ '+Math.ceil(r.size/1000)+' KB';sel.append(opt);
  }
  status('共有 '+rows.length+' / 30枚 ・ '+(rows.reduce((n,r)=>n+r.size,0)/1e6).toFixed(1)+' MB');return;
 }
 if(action==='Put'){
  if(!local)throw Error('端末の写真を選択してください');
  const blob=await createBackup([await read(local)],pass);
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  check();if(!confirm('写真と保存済みコメントを暗号化して旅行参加者に共有しますか？'))return;
  const base64=btoa(binary),result=await call('albumPut',{id:local,base64});
  if(result.id!==local||(await call('albumGet',{id:local})).base64!==base64)throw Error('共有結果を確認できません');
  status('共有先の保存内容を確認しました。一覧を再取得してください。');return;
 }
 if(!remote)throw Error('共有一覧から写真を選択してください');
 const {base64}=await call('albumGet',{id:remote});
 if(typeof base64!=='string'||base64.length>2754088)throw Error('写真サイズが不正です');
 const rows=await readBackup(new Blob([Uint8Array.from(atob(base64),s=>s.charCodeAt(0))]),pass);
 check();if(rows.length!==1||rows[0].id!==remote)throw Error('写真が一致しません');
 const desc=rows[0].date+' 参加者'+'ABC'[rows[0].person]+' '+remote.slice(0,8);
 if(action==='Delete'){
  if(!confirm(desc+' を全員の共有先からゴミ箱に移しますか？端末の写真は残ります。'))return;
  if((await call('albumDelete',{id:remote,base64})).id!==remote)throw Error('削除結果を確認できません');
  sel.replaceChildren();status('共有先から削除しました');return;
 }
 if(!confirm(desc+' をこの端末に追加しますか？'))return;
 const count=await importAtomic(rows);clear();await list();status(count?'端末に追加しました':'同じ写真が保存済みです');
}
for(const action of ['List','Get','Put','Delete'])$('cloud'+action).onclick=()=>act(()=>cloud(action));
