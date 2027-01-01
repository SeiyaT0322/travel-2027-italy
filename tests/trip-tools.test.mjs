import test from 'node:test';
import assert from 'node:assert/strict';
import {bookingCosts,importJournal} from '../src/trip-tools.mjs';
import {guideAnswer} from '../src/assistant.mjs';
test('round trip, local equivalent and included fee counted once',()=>{
 const report=bookingCosts([{title:'航空券｜往路',detail:'各1,000円、合計3,000円（往復合計）'},{title:'航空券｜復路',detail:''},{title:'宿泊',detail:'合計900円（現地通貨€5.00）'},{title:'鉄道',detail:'合計€6.90（€1.20込み）'}]);
 assert.deepEqual(report.totals,{JPY:3000,EUR:1190});assert.equal(report.count,3);assert.equal(report.rows[1].note,'往復分に含む');
});
test('ambiguous, duplicate and unbooked excluded',()=>{
 const b={title:'A',detail:'合計€4.30'};
 assert.equal(bookingCosts([b,b,{title:'B',detail:'未予約、合計€5'},{title:'C',detail:'合計€1 合計€8'}]).totals.EUR,430);
});
test('journal import checks every record before merge',()=>{
 const row={date:'2030-01-02',person:'B',events:'TEST',memo:''};
 const parse=(arr,existing=new Map())=>importJournal(arr,[row.date],['A','B','C'],existing);
 const first=parse([row]);assert.equal(first.get(row.date+'|1').events,'TEST');
 assert.throws(()=>parse([row],first));assert.throws(()=>parse([row,row]));assert.throws(()=>parse([{...row,person:'D'}]));
});
test('day and train responses require authentication',()=>{
 const data={days:[{date:'2030-02-03',title:'EXAMPLE',events:[{start:'2030-02-03T15:00:00+01:00',title:'EVENT'}]}],bookings:[{title:'鉄道｜TRAIN',detail:'EXAMPLE'}]};
 for(const q of ['2月3日の予定','鉄道の予約']){assert.doesNotMatch(guideAnswer(q,data).answer,/EXAMPLE/);assert.match(guideAnswer(q,{...data,authenticated:true}).answer,/EXAMPLE/);}
});