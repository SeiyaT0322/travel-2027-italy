import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('all nine date headers align after timezone changes, including midnight rollover',()=>{
 const element=()=>({children:[],style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]},closest(){return null},setAttribute(k,v){this[k]=v}});
 const root=element(),note=element(),buttons=['MA','JP'].map(tz=>({...element(),dataset:{tz},addEventListener(k,v){this[k]=v}}));
 const document={createElement:element,getElementById:id=>id==='calendarGrid'?root:note,querySelectorAll:()=>buttons};
 vm.runInNewContext(source('schedule.js'),{document});
 for(const button of [buttons[0],buttons[1],buttons[0]]){
  button.click();const [head,body]=root.children;
  assert.equal(head.children.length,10);assert.equal(body.children.length,10);
  assert.match(head.children[9].textContent,/03\/04/);
  assert.equal(head.style.gridTemplateColumns,body.style.gridTemplateColumns);
  assert.match(head.style.gridTemplateColumns,/repeat\(9,/);
  const first=body.children[1].children[0];first.onclick();
  assert.match(note.textContent,button===buttons[1]?/09:00.*日本/:/01:00.*イタリア/);
  assert.equal(body.children[9].children[0].textContent.startsWith('継続中'),button===buttons[0]);
 }
});
test('explicit offline refresh replaces stale canonical modules and ignores external URLs',async()=>{
 const scope='https://example.org/italy/',events={},cache=new Map(),self={registration:{scope},location:new URL(scope),addEventListener:(type,cb)=>events[type]=cb};
 const key=r=>new URL(r.url||r,scope).href;
 const storage={delete:async k=>cache.delete(key(k)),put:async(k,v)=>cache.set(key(k),v),match:async k=>cache.get(key(k))?.clone()};
 let online=true,job;
 const fetch=async r=>{if(!online)throw Error();return new Response(key(r))};
 vm.runInNewContext(source('sw.js'),{self,caches:{open:async()=>storage},URL,Response,fetch});
 cache.set(scope+'schedule.js',new Response('stale'));
 events.message({data:{type:'SAVE_GUIDE'},ports:[{postMessage:v=>assert.ok(v.ok)}],waitUntil:p=>job=p});await job;
 online=false;
 async function load(path){let result;events.fetch({request:new Request(new URL(path,scope)),respondWith:p=>result=p});return result}
 assert.match(await (await load('schedule.js?v=any')).text(),/schedule\.js\?v=/);
 assert.equal((await load('journal.html?_pwa_probe=1')).status,503);
 assert.equal(await load('https://example.net/private'),undefined);
 assert.equal(await load('private.json'),undefined);
});

test('failed refresh invalidates prior complete-save metadata',async()=>{const scope='https://example.org/italy/',events={},cache=new Map(),self={registration:{scope},location:new URL(scope),addEventListener:(t,cb)=>events[t]=cb};const key=r=>new URL(r.url||r,scope).href;const storage={delete:async k=>cache.delete(key(k)),put:async(k,v)=>cache.set(key(k),v)};cache.set(scope+'offline-metadata.json',new Response('{}'));let job,result;vm.runInNewContext(source('sw.js'),{self,caches:{open:async()=>storage},URL,Response,fetch:async r=>key(r).includes('journal.html')?new Response('',{status:503}):new Response('ok')});events.message({data:{type:'SAVE_GUIDE'},ports:[{postMessage:v=>result=v}],waitUntil:p=>job=p});await job;assert.equal(result.ok,false);assert.equal(cache.has(scope+'offline-metadata.json'),false);});
