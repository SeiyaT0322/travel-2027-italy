import test from 'node:test';
import assert from 'node:assert/strict';
import {transfers} from '../src/expense-scope.mjs';
test('settle whole yen from debtor to creditors',()=>{
 assert.deepEqual(transfers([-470,40,430]),[{from:0,to:1,amount:40},{from:0,to:2,amount:430}]);
 assert.deepEqual(transfers([0,0,0]),[]);
 assert.throws(()=>transfers([0,-1,0]));
});
test('all directions conserve yen without mutating balances',()=>{
 for(let a=-20;a<=20;a++)for(let b=-20;b<=20;b++){
  const original=[a,b,-a-b],left=original.slice(),plan=transfers(original);
  assert.ok(plan.length<=2);
  for(const {from,to,amount} of plan){assert.ok(amount>0);left[from]+=amount;left[to]-=amount;}
  assert.ok(left.every(n=>n===0));assert.deepEqual(original,[a,b,-a-b]);
 }
});