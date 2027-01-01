import test from 'node:test';
import assert from 'node:assert/strict';
import {splitExpense} from '../src/expense.mjs';
test('equal with remainder',()=>assert.deepEqual(splitExpense(100,0),{shares:[34,33,33],balances:[66,-33,-33]}));
test('custom',()=>assert.deepEqual(splitExpense(12000,1,[5000,4000,3000]),{shares:[5000,4000,3000],balances:[-5000,8000,-3000]}));
test('one minor unit',()=>assert.deepEqual(splitExpense(1,2),{shares:[1,0,0],balances:[-1,0,1]}));
for(const args of [[0,0],[100,3],[100,0,[20,20,20]],[100,0,[-1,51,50]],[1.2,0],[100,0,[50,50]]])test('reject '+JSON.stringify(args),()=>assert.throws(()=>splitExpense(...args)));
