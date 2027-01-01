import {splitExpense} from './expense.mjs';
const $=id=>document.getElementById(id);
$('dark').onclick=()=>document.body.classList.toggle('dark');
function clock(){$('clock').textContent=new Intl.DateTimeFormat('ja-JP',{timeZone:'Europe/Rome',dateStyle:'full',timeStyle:'short'}).format(new Date())+' イタリア現地時間'}
clock();setInterval(clock,30000);
$('mode').onchange=()=>{$('custom').hidden=$('mode').value!=='custom';$('result').textContent=''};
$('calc').onsubmit=e=>{e.preventDefault();try{const custom=$('mode').value==='custom'?['a','b','c'].map(id=>$(id).value.trim()===''?NaN:Number($(id).value)):null;const r=splitExpense(Number($('total').value),Number($('payer').value),custom);$('result').textContent=r.shares.map((s,i)=>'参加者'+['A','B','C'][i]+'：負担 ¥'+s.toLocaleString('ja-JP')+' / 差額 ¥'+r.balances[i].toLocaleString('ja-JP')).join('\n')}catch{$('result').textContent='金額を確認してください。3人の負担額の合計は支払額と一致する必要があります。'}};
