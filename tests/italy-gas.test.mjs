import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import {payload,minor,totals,gasClient} from '../src/travel.mjs';
const code=fs.readFileSync(new URL('../gas/コード.js',import.meta.url),'utf8'),key='x'.repeat(40),id='00000000-0000-4000-8000-000000000001';
function mock(marker='ITALY-2027'){
 const cells=[],env={reads:0,locked:0};
 const range=(r,c,n=1,m=1)=>({getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>cells[r-1+i]?.[c-1+j]??'')),setValues:v=>{v.forEach((row,i)=>{cells[r-1+i]??=[];row.forEach((a,j)=>cells[r-1+i][c-1+j]=a);});},setNumberFormat(){}});
 const sheet={getRange:range,getLastRow:()=>cells.length,getMaxRows:()=>1000};
 const context=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='ITALY_ACCESS_KEY'?key:'fake-id'})},SpreadsheetApp:{openById:()=>{env.reads++;return {getSheetByName:s=>s==='設定'?{getRange:()=>({getValue:()=>marker})}:s==='支出データ'?sheet:s==='旅行情報'?{getRange:()=>({getValue:()=>JSON.stringify({days:[{title:'SAMPLE'}],bookings:[],participants:['Alpha','Beta','Gamma']})})}:null}},flush(){}},LockService:{getScriptLock:()=>({waitLock(){env.locked++},releaseLock(){env.locked--}})},ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({setMimeType:()=>t})},UrlFetchApp:{fetch:()=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify({rate:160})})}});
 vm.runInContext(code,context);cells.push(JSON.parse(vm.runInContext('JSON.stringify(HEAD)',context)));
 const call=(action,payload={},secret=key)=>JSON.parse(context.doPost({postData:{contents:JSON.stringify({action,payload,secret})}}));
 return {call,cells,env};
}
const p={id,date:'2027-01-01',payer:1,category:'食事',currency:'EUR',amount:1001,mode:'custom',shares:[300,401,300],memo:'sample'};
test('server rejects wrong key before opening spreadsheet',()=>{const m=mock();assert.equal(m.call('list',{},'bad').ok,false);assert.equal(m.env.reads,0)});
test('healthcheck identifies Italy without opening sheet',()=>{const m=mock();assert.equal(m.call('healthcheck').service,'italy-expenses');assert.equal(m.env.reads,0)});
test('refuses a non-Italy sheet',()=>assert.equal(mock('MOROCCO').call('list').ok,false));
test('authenticated trip read',()=>assert.equal(mock().call('trip').trip.days[0].title,'SAMPLE'));
test('three-way exact EUR save; conversion fixed; same ID idempotent',()=>{const m=mock();const a=m.call('create',p);assert.equal(a.ok,true);assert.equal(a.item.yen,1602);assert.equal(m.call('create',p).item.id,id);assert.equal(m.cells.length,2);assert.equal(m.env.locked,0);assert.deepEqual(m.call('list').items[0].shares,p.shares)});
test('changed data with same ID rejected',()=>{const m=mock();m.call('create',p);assert.equal(m.call('create',{...p,memo:'different'}).ok,false)});
test('invalid missing/incorrect shares and impossible date rejected',()=>{const m=mock();for(const q of [{...p,shares:[300,400,300]},{...p,shares:[300,null,701]},{...p,date:'2027-02-30'},{...p,payer:3}])assert.equal(m.call('create',q).ok,false);assert.equal(m.cells.length,1)});
test('editing and soft delete require matching version',()=>{const m=mock();m.call('create',p);assert.equal(m.call('update',{...p,version:1,memo:'edited'}).item.version,2);assert.equal(m.call('delete',{id,version:1}).ok,false);assert.equal(m.call('delete',{id,version:2}).ok,true);assert.deepEqual(m.call('list').items,[]);assert.equal(m.call('create',p).ok,false)});
test('formula injection escaped',()=>{const m=mock();assert.equal(m.call('create',{...p,memo:'=1+1'}).item.memo,"=1+1");assert.equal(m.cells[1][5],JSON.stringify("=1+1"));assert.equal(m.call("create",{...p,memo:"=1+1"}).ok,true)});
test('minor unit validation, exact 3 input allocation',()=>{assert.equal(minor('10.01','EUR'),1001);assert.throws(()=>minor('1.001','EUR'));assert.throws(()=>minor('1.00','JPY'));assert.throws(()=>minor('','EUR'));const q=payload({...p,amount:'10.01',shares:['3','4.01','3']},id);assert.deepEqual(q.shares,p.shares);assert.deepEqual(totals([q]).EUR,[-300,600,-300]);});
test('client enforces GAS URL and service ID',async()=>{assert.throws(()=>gasClient('https://evil.example',key));const c=gasClient('https://script.google.com/macros/s/test/exec',key,async(url,opts)=>{assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit');assert.equal(JSON.parse(opts.body).secret,key);return {ok:true,json:async()=>({ok:true,service:'morocco-expenses',version:3})}});await assert.rejects(()=>c('healthcheck'));});

test('configured names only returned by authenticated trip read',()=>{const m=mock();assert.deepEqual(m.call('trip').trip.participants,['Alpha','Beta','Gamma']);assert(!m.call('trip',{},'bad').ok);assert(!('participants' in m.call('healthcheck')));});

import {metadata,withMeta,sharedRows,matchesSaved,driveFileId} from '../src/expense-scope.mjs';
import {yenTotals} from '../src/travel.mjs';
const testUrl='https://drive.google.com/file/d/exampleReceipt123/view';
test('personal expenses persist for each payer without moving any balance',()=>{
 for(const payer of [0,1,2])for(const currency of ['EUR','JPY']){
  const m=mock(),q=payload(withMeta({...p,currency,payer,personal:true,amount:currency==='EUR'?'9.01':'901',receipt:testUrl}),id);
  const saved=m.call('create',q).item;assert(matchesSaved(saved,q));assert(matchesSaved(m.call('create',q).item,q));
  const rows=m.call('list').items;assert.equal(rows.length,1);assert.deepEqual(metadata(rows[0]),{personal:true,receipt:testUrl,memo:'sample'});
  assert.equal(sharedRows(rows).length,0);assert.deepEqual(totals(rows)[currency],[0,0,0]);assert.deepEqual(yenTotals(rows).balances,[0,0,0]);
  const edit=m.call('update',{...p,version:1});assert(edit.ok);assert(!metadata(edit.item).personal);assert.equal(metadata(edit.item).receipt,'');assert.equal(sharedRows(m.call('list').items).length,1);
 }
});
test('legacy custom allocations including a sole payer remain shared',()=>{
 assert.equal(sharedRows([{...p,shares:[0,1001,0]}]).length,1);
 assert.equal(metadata({...p,memo:'[IT19:P:-]'}).personal,false);
 const escaped=withMeta({...p,memo:'[IT19:P:-]'});assert.equal(metadata(escaped).memo,'[IT19:P:-]');assert(!metadata(escaped).personal);
});
test('file links and memo capacity are validated before write',()=>{
 for(const x of ['https://drive.google.com.evil.example/file/d/exampleReceipt123/view','javascript:alert(1)','https://drive.google.com/drive/folders/exampleReceipt123'])assert.throws(()=>driveFileId(x));
 assert.equal(driveFileId(testUrl+'?usp=sharing'),'exampleReceipt123');
 assert.equal(withMeta({memo:'x'.repeat(400)}).memo.length,400);assert.throws(()=>withMeta({memo:'x'.repeat(400),personal:true}));
 assert(!matchesSaved({...p,memo:'changed'},p));
});
