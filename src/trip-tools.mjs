// Read-only estimates from explicit totals. Never convert, split or post to expenses.
export function bookingCosts(bookings){
 const totals={JPY:0,EUR:0},seen=new Set(),rows=[];
 for(const b of bookings){
  const title=String(b.title||''),d=String(b.detail||'').normalize('NFKC');
  const key=title+'\n'+d;
  const status=/未予約/.test(d)?'未予約':/未払い|未決済|現地払い/.test(d)?'未払い・現地払い':/支払(?:い)?済|決済済/.test(d)?'支払済み':'支払い未確認';
  const row={title,status,note:'金額未確認'};rows.push(row);
  if(seen.has(key)){row.note='同一明細を除外';continue;}seen.add(key);
  if(status==='未予約'||/取消済|キャンセル済|返金済/.test(d)){row.note='集計対象外';continue;}
  const amounts=[...d.matchAll(/合計\s*[:：]?\s*(?:€\s*(\d+(?:\.\d{1,2})?)(?![\d.,])|((?:\d{1,3}(?:,\d{3})+|\d+))\s*円)/g)];
  if(amounts.length!==1){if(amounts.length)row.note='合計が複数のため要確認';continue;}
  const local=d.match(/現地通貨\s*€\s*(\d+(?:\.\d{1,2})?)(?![\d.,])/);
  const eur=amounts[0][1]||local?.[1],c=eur?'EUR':'JPY';
  const [whole,fraction='']=String(eur||amounts[0][2]).replaceAll(',','').split('.');
  const value=c==='EUR'?Number(whole+fraction.padEnd(2,'0')):Number(whole);
  if(!Number.isSafeInteger(totals[c]+value))continue;
  totals[c]+=value;Object.assign(row,{currency:c,value,note:[local?'円併記分は除外':'',/往復合計/.test(d)?'往復分':'',/別途/.test(d)?'別途費用は除外':''].filter(Boolean).join('・')});
 }
 if(rows.some(r=>r.note.includes('往復分')&&r.title.startsWith('航空券')))for(const r of rows)if(r.title.startsWith('航空券')&&r.title.includes('復路')&&!r.currency&&r.note==='金額未確認')r.note='往復分に含む';
 return {totals,rows,count:rows.filter(r=>r.currency).length};
}
export function importJournal(data,dates,names,existing){
 if(!Array.isArray(data)||!data.length||data.length>dates.length*names.length)throw Error('日記の件数を確認してください。');
 const add=new Map();
 for(const x of data){
  const i=names.indexOf(x?.person);
  if(i<0||i!==names.lastIndexOf(x.person)||!dates.includes(x.date)||typeof x.events!=='string'||typeof x.memo!=='string'||x.events.length>4000||x.memo.length>8000)throw Error('日付・記録者・文字数を確認してください。');
  const key=x.date+'|'+i;
  if(existing.has(key)||add.has(key))throw Error('同じ日付・記録者の下書きがあります。上書きせず中止しました。');
  add.set(key,{events:x.events,memo:x.memo});
 }
 return add;
}
