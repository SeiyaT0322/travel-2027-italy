import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findGuide} from '../src/guide-search.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const days=[...html.split('id="allDays"')[1].matchAll(/class="dayAccLabel"><b>(.*?)<\/b>.*?data-field-note="(\d+)">([\s\S]*?)<div class="linkrow">/g)].map(([,title,d,body])=>({id:'days',title,day:Number(d),text:body.replace(/<[^>]*>/g,' ')}));
test('all nine itinerary notes have maps, phrases and correct dates',()=>{
 assert.deepEqual(days.map(d=>d.day),[1,2,3,4,5,6,7,8,9]);
 for(const d of days)assert.equal(findGuide(d.title.split('（')[0],days)[0].day,d.day);
 assert.equal((html.match(/data-field-phrase/g)||[]).length,14);
 for(const title of ["鉄道｜大型荷物の確認","買い物｜免税手続き","お土産｜食品の持ち帰り","食事｜3名の席とアレルギー","ローマ｜観光モデルコース（参考）","ティヴォリ｜鉄道・バス候補","ナポリ｜地下鉄と観光エリア"]) assert.ok(html.includes(title),title);
 for(const chunk of html.split('data-field-note=').slice(1)){
  const note=chunk.split('</details>')[0];assert.match(note,/www.google.com\/maps\/search/);assert.match(note,/lang="(en|it)"/);
  assert.doesNotMatch(note,/mail\.google|drive\.google|script\.google|https?:\/\/[^"]*authuser/);
 }
});
test('natural language questions reach the right day',()=>{
 for(const [q,n] of [['帰国日のスーツケースは何時まで？',8],['イタロの荷物制限',5],['ティボリの噴水',7],['ポンペイの駅',4],['コロッセオはいつ予約？',6],['ツアーの集合場所',3],['3月4日の乗り継ぎ',9],['2月24日',1]])assert.equal(findGuide(q,days)[0].day,n,q);
});
test('last-day luggage, rail limits and transfer times are separate',()=>{
 assert.match(days[4].text,/75×53×30cm/);assert.match(days[7].text,/15:00/);assert.match(days[7].text,/32分/);assert.match(days[8].text,/90分/);
 assert.doesNotMatch(html,/79×57×30/);
});