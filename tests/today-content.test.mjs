import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
test('TODAY retains original carousel and city maps in day cards',()=>{const s=fs.readFileSync(new URL('../app-shell.js',import.meta.url),'utf8');const d=s.slice(s.indexOf('function dayHTML'),s.indexOf('card.innerHTML'));assert.ok(d.includes('dayMaps(selected)'));assert.ok(d.includes('data-day-link'));assert.ok(s.includes('10:20–11:33'));assert.ok(s.includes('13:18–14:27'));assert.ok(s.includes('todayCarouselWrap'))});
import vm from 'node:vm';
test('Each Italian trip card renders the applicable open maps, markers and navigation links',()=>{
 const s=fs.readFileSync(new URL('../app-shell.js',import.meta.url),'utf8');
 const ctx=vm.createContext({byId:()=>null});
 vm.runInContext(s.slice(s.indexOf('const trips='),s.indexOf('card.innerHTML=')),ctx);
 const groups=[[],['arrival'],['departure','naples'],['tour','coast'],['oldtown','pompeii','rainCoast'],['naples','rome'],['tiburtina','tivoli'],['rome','vatican'],['ancient','airport'],[]];
 for(const [day,keys] of groups.entries()){
  const html=ctx.dayHTML(day);
  assert.deepEqual([...html.matchAll(/<details open class="todayCityMap" data-city-map="(\w+)"/g)].map(m=>m[1]),keys);
  if(keys.length){assert.ok(html.indexOf('todayCityMap')<html.indexOf('appSubnav'));assert.equal((html.match(/cityMapCanvas/g)||[]).length,keys.length);}
  const total=keys.reduce((n,k)=>n+vm.runInContext('cityMaps.'+k+'.spots.length',ctx),0);
  assert.equal((html.match(/google\.com\/maps\/search/g)||[]).length,total);
 }
});