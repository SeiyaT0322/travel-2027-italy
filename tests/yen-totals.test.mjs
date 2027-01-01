import {test} from 'node:test';import assert from 'node:assert/strict';import {yenTotals} from '../src/travel.mjs';
test('stored EUR yen uses proportional remainder and balances zero',()=>{const r=yenTotals([{currency:'EUR',amount:301,payer:0,shares:[101,100,100],yen:482}]);assert.deepEqual(r,{balances:[320,-160,-160],total:482,excluded:0});});
test('JPY and EUR combined',()=>{assert.deepEqual(yenTotals([{currency:'EUR',amount:301,payer:0,shares:[101,100,100],yen:482},{currency:'JPY',amount:300,payer:1,shares:[50,100,150]}]),{balances:[270,40,-310],total:782,excluded:0});});
test('missing EUR yen excluded and zero conversion allowed',()=>{assert.deepEqual(yenTotals([{currency:'EUR',amount:1,payer:0,shares:[1,0,0]},{currency:'EUR',amount:1,payer:0,shares:[1,0,0],yen:0}]),{balances:[0,0,0],total:0,excluded:1});});
test('tie remainder assigned deterministically',()=>{assert.deepEqual(yenTotals([{currency:'EUR',amount:3,payer:2,shares:[1,1,1],yen:2}]).balances,[-1,-1,2]);});
