import {searchGuide} from './timeline.mjs?v=20261231-9';
const normalize=s=>String(s||'').normalize('NFKC').trim().toLowerCase();
const groups=[[/荷物|手荷物|スーツケース|預け|チェックアウト|luggage/,['hotel','hotels','flights','packing'],['荷物','チェックアウト']],[/空港|飛行機|フライト|航空|帰国|flight/,['flights','days'],['航空','空港']],[/鉄道|電車|列車|駅|train/,['rail','days','basics'],['鉄道','駅']],[/ピザ|食事|昼食|夕食|レストラン|ご飯|グルメ|pizza/,['restaurants'],['ピザ','食事']],[/持ち物|服装|服|準備|packing/,['packing','basics'],['持ち物','服装']],[/お土産|土産|souvenir/,['souvenirs'],['お土産']],[/観光|施設|見どころ|入場|tour/,['facilities','tour-included'],['見どころ','観光']]];
const compact=x=>String(x??'').replace(/\s+/g,' ').trim().slice(0,230);
export function guideAnswer(question,{authenticated=false,days=[],bookings=[],records=[],today=''}={}){
 const q=normalize(question);if(!q||q.length>400)return {answer:'質問を400文字以内で入力してください。',sources:[]};
 const dateQuery=q.match(/(?:^|[^\d])(\d{1,2})[月/](\d{1,2})(?:日|[^\d]|$)/);
 if(dateQuery||/鉄道|列車|新幹線/.test(q)&&/座席|指定席|予約|発車|何時|時刻|乗車/.test(q)){
  if(!authenticated)return {answer:'旅程と列車の予約は接続後に確認できます。',sources:[{id:'connect',title:'接続'}]};
  if(dateQuery){
   const md='-'+dateQuery[1].padStart(2,'0')+'-'+dateQuery[2].padStart(2,'0'),d=days.find(x=>x.date.endsWith(md));
   const events=(d?.events||[]).map(x=>String(x.start||'').slice(11,16)+' '+x.title);
   return {answer:d?[d.title,...events,compact(d.detail)].join('\n'):'旅行日程に該当日がありません。',sources:[{id:'days',title:'日別日程'}]};
  }
  const trains=bookings.filter(b=>/^鉄道/.test(b.title));
  return {answer:trains.map(b=>b.title+' '+compact(b.detail)).join('\n')||'鉄道の予約は未登録です。',sources:[{id:'rail',title:'鉄道'}]};
 }
 if(/今日|本日|明日/.test(q)){if(!authenticated)return {answer:'実際の旅行日程は専用シートに接続すると確認できます。',sources:[{title:'接続',id:'connect'}]};let date=today;if(q.includes('明日')&&/^\d{4}-\d{2}-\d{2}$/.test(today))date=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);const d=days.find(x=>x.date===date);return {answer:d?date+'：'+d.title+' ／ '+compact(d.detail):'該当日の予定は登録されていません。',sources:[{title:'旅行日程',id:'days'}]};}
 if(/予約番号|予約内容|ホテル名|宿泊先|実際の予定|予約一覧/.test(q)){if(!authenticated)return {answer:'個人の予約情報を確認するには接続してください。',sources:[{title:'接続',id:'connect'}]};const relevant=bookings.filter(x=>/ホテル|宿泊先/.test(q)?/宿泊|ホテル/.test(x.title):true).slice(0,4);return {answer:relevant.length?relevant.map(x=>x.title+'：'+compact(x.detail)).join('\n'):'該当する予約は未登録です。',sources:[{title:'予約情報',id:'booking'}]};}
 const g=groups.find(([re])=>re.test(q));let rows=searchGuide(q,records,3);if(!rows.length&&g){const relevant=records.filter(r=>g[1].includes(r.id));rows=searchGuide(g[2].join(' '),relevant,3);if(!rows.length)rows=relevant.slice(0,3);}
 if(!rows.length)return {answer:'掲載情報から回答を特定できませんでした。施設名や料理名など短いキーワードでお試しください。最新情報は公式サイトで確認してください。',sources:[]};
 return {answer:rows.map(r=>r.title+'：'+compact(r.text)).join('\n\n'),sources:rows.map(r=>({title:r.title,id:r.id}))};
}
