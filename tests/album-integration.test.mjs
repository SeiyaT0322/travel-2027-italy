import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomBytes,randomUUID,createHmac,webcrypto} from 'node:crypto';
import {sealPhoto} from '../src/album-crypto.mjs';
import {withNote,photoNote,createBackup,readBackup,mergeBackup} from '../src/album-backup.mjs';
import {yenTotals} from '../src/travel.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bundle=['staged-receipt-v3','journal-extension','receipt-extension','album-extension','original-extension'].map(p=>read('gas/'+p+'.gs')).join('\n');
function setup(){
 const secret=randomUUID(),sessionToken=randomBytes(32).toString('hex'),data={ITALY_ACCESS_KEY:secret};
 const props={getProperty:k=>data[k]??null,setProperty:(k,v)=>data[k]=v,deleteProperty:k=>delete data[k],getProperties:()=>({...data})};
 const gas=vm.createContext({PropertiesService:{getScriptProperties:()=>props},ContentService:{MimeType:{JSON:1},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},
 Utilities:{computeHmacSha256Signature:(t,k)=>Array.from(createHmac('sha256',k).update(t).digest()),base64Encode:b=>Buffer.from(b).toString('base64')},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}});
 vm.runInContext(bundle,gas);
 const call=(action,payload={},auth={sessionToken})=>gas.doPost({postData:{contents:JSON.stringify({action,payload,...auth})}});
 return {data,gas,secret,sessionToken,props,call};
}
test('session issued for seven days, expiry and revocation',()=>{
 const {call,gas,props,secret,sessionToken}=setup();
 const before=Date.now(),s=call('sessionIssue',{token:sessionToken},{secret});
 assert.ok(s.ok&&s.expiresAt>=before+604800000&&s.expiresAt<=Date.now()+604800000);
 assert.ok(call('healthcheck').ok);
 assert.equal(gas.validSession_(props,secret,sessionToken,s.expiresAt),false);
 assert.ok(call('sessionRevoke').ok);assert.equal(call('healthcheck').ok,false);
});
test('album off by default, no key-only access, reject folder reuse',()=>{
 const {call,data,secret,sessionToken}=setup();
 call('sessionIssue',{token:sessionToken},{secret});
 assert.equal(call('healthcheck').albumShared,false);
 data.ITALY_ALBUM_ENABLED='1';data.ITALY_ALBUM_FOLDER_ID=randomUUID();
 assert.equal(call('healthcheck').albumShared,true);
 assert.equal(call('albumList',{},{secret}).error,'認証できません');
 data.ITALY_RECEIPT_FOLDER_ID=data.ITALY_ALBUM_FOLDER_ID;
 assert.equal(call('healthcheck').albumShared,false);
});
const meta=()=>({date:'2027-02-24',person:1,id:randomUUID(),mime:'image/png'});
const photo=pass=>sealPhoto(meta(),Uint8Array.of(137,80,78,71,13,10,26,10),pass,webcrypto);
test('legacy backup, encrypted comment, wrong key and mismatched photo',async()=>{
 const pass=randomUUID(),row=await photo(pass),text='synthetic-note';
 const old=await createBackup([row],pass,webcrypto);
 assert.equal((await readBackup(old,pass,webcrypto))[0].id,row.id);
 const added=await withNote(row,text,pass,webcrypto),blob=await createBackup([added],pass,webcrypto);
 assert.equal((await blob.text()).includes(text),false);
 const [copy]=await readBackup(blob,pass,webcrypto);
 assert.equal(await photoNote(copy,pass,webcrypto),text);
 await assert.rejects(photoNote({...copy,id:randomUUID()},pass,webcrypto));
 await assert.rejects(readBackup(blob,randomUUID(),webcrypto));
 assert.throws(()=>mergeBackup([row],[copy]));assert.equal(mergeBackup([added],[copy]).length,0);
});
test('private album round trip, retry, conflict, guarded trash and capacity',async()=>{
 const {gas}=setup(),files=[],pass=randomUUID(),row=await photo(pass);
 const base64=Buffer.from(await (await createBackup([row],pass,webcrypto)).arrayBuffer()).toString('base64');
 const folder={isTrashed:()=>false,getFiles(){let i=0;return {hasNext:()=>i<files.length,next:()=>files[i++]}},
 createFile({bytes,name}){const f={getBlob:()=>({getBytes:()=>bytes}),getName:()=>name,getSize:()=>bytes.length,isTrashed:()=>false,setTrashed:()=>files.splice(files.indexOf(f),1)};files.push(f);return f}};
 const env={lock:f=>f(),folder:()=>folder,privateAccess:f=>!f.shared,blob:(bytes,m,name)=>({bytes,name}),decode:b=>Array.from(Buffer.from(b,'base64')),digest:b=>b.join()};
 const p={id:row.id,base64},run=(a,v=p)=>gas.albumAction_('album'+a,v,env);
 run('Put');run('Put');assert.equal(run('List').rows.length,1);assert.equal(run('Get').base64,base64);
 files[0].shared=true;assert.throws(()=>run('Get'));files[0].shared=false;
 assert.throws(()=>run('Delete',{...p,base64:base64.slice(0,20)+'AAAA'+base64.slice(24)}));
 run('Delete');assert.equal(files.length,0);
 for(let n=0;n<30;n++)run('Put',{id:randomUUID(),base64});
 assert.throws(()=>run('Put'));assert.equal(files.length,30);
});
test('journal write retries and stale versions',()=>{
 const {gas}=setup(),p={key:'2027-02-24|1',version:0,id:randomUUID(),record:JSON.stringify({v:1,iv:Array(12).fill(0),salt:Array(16).fill(0),cipher:Array(30).fill(0)})};
 const first=gas.journalNext_(p,null,'now');
 assert.equal(gas.journalNext_(p,first,'then'),first);
 assert.throws(()=>gas.journalNext_({...p,id:randomUUID()},first,'later'));
});
test('JPY and EUR minor units settle without a rounding imbalance',()=>{
 const result=yenTotals([{currency:'JPY',amount:100,payer:1,shares:[34,33,33]},{currency:'EUR',amount:101,payer:0,shares:[60,41,0],yen:162}]);
 assert.equal(result.total,262);assert.deepEqual(result.balances,[32,1,-33]);
});
test('viewer controls exist once and journal permits authenticated GAS calls',()=>{
 const html=read('journal.html'),js=read('journal-album.mjs');
 for(const [,id] of js.matchAll(/\$\('([A-Za-z]+)'\)/g))assert.equal(html.split('id="'+id+'"').length,2,id);
 assert.match(html,/connect-src 'self' https:\/\/script.google.com https:\/\/script.googleusercontent.com;/);
 assert.match(read('sw.js'),/expenses\|journal\|booking/);
});
import {replayCreate} from '../src/outbox.mjs';
import {sharedRows,transfers} from '../src/expense-scope.mjs';
test('offline create retry, equal/custom update, stale write, personal exclusion and removal',async()=>{
 const {gas}=setup(),rows=[],sh={getLastRow:()=>rows.length+1,getMaxRows:()=>100,getRange:(i)=>({setNumberFormat(){},setValues:([r])=>rows[i-2]=r,getValues:()=>rows})};
 const p={id:randomUUID(),amount:100,date:meta().date,currency:'JPY',payer:1,mode:'equal',shares:[34,33,33],memo:'',category:'食事'};
 const client=async(a,b)=>a==='list'?{items:gas.list_(sh)}:{item:gas.create_(sh,b)};
 await replayCreate(client,p);await replayCreate(client,p);assert.equal(rows.length,1);
 const custom={...p,version:1,mode:'custom',shares:[10,70,20]};
 assert.throws(()=>gas.update_(sh,{...custom,shares:[10,70,21]}));
 gas.update_(sh,custom);assert.throws(()=>gas.update_(sh,custom));
 gas.create_(sh,{...custom,id:randomUUID(),shares:[0,100,0],memo:'[IT19:P:-]'});
 const totals=yenTotals(sharedRows(gas.list_(sh)));
 assert.equal(totals.total,100);assert.equal(transfers(totals.balances).length,2);
 gas.remove_(sh,{id:p.id,version:2});assert.equal(sharedRows(gas.list_(sh)).length,0);
 await assert.rejects(replayCreate(client,p));
});
test('original document requires per-file permission, verified folder and private file',()=>{
 const {gas}=setup(),id=randomUUID(),item={url:'https://drive.google.com/file/d/'+id+'/view',sharedWithTrip:false};
 const trip={bookings:[{originals:[item]}]};
 assert.throws(()=>gas.originalRead_(trip,id,{}));item.sharedWithTrip=true;
 const file={isTrashed:()=>false,getMimeType:()=>'application/pdf',getSize:()=>8,getBlob:()=>({getBytes:()=>[37,80,68,70,45,49,46,52]})};
 const env={folder:()=>({}),file:()=>file,inFolder:()=>true,privateAccess:f=>!f.shared,encode:b=>Buffer.from(b).toString('base64')};
 assert.equal(gas.originalRead_(trip,id,env).id,id);file.shared=true;
 assert.throws(()=>gas.originalRead_(trip,id,env));
});
