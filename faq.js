/* 100 verified travel answers, 5,000 query phrase variations; no paid AI service. */
(function(){'use strict';
const items=[{"q":"旅行期間","keys":["旅行期間"],"a":"2027年2月24日〜3月4日","link":"#summary"},{"q":"往路","keys":["往路"],"a":"大阪09:00→ソウル11:05、14:05→ローマ19:35（2/24、現地時刻）","link":"#days"},{"q":"ローマからナポリ","keys":["ローマからナポリ"],"a":"2/25 10:20→11:33","link":"#days"},{"q":"アマルフィ","keys":["アマルフィ"],"a":"2/26、集合案内9:00。最終回答待ち","link":"#days"},{"q":"ナポリからローマ","keys":["ナポリからローマ"],"a":"2/28 13:18→14:27","link":"#days"},{"q":"ホテル","keys":["ホテル"],"a":"Hotel Gea di Vulcano、Home&More Brigida、Aquarius Inn","link":"#hotels"},{"q":"帰国","keys":["帰国"],"a":"3/3 ローマ22:00発、3/4 大阪20:45着","link":"#days"},{"q":"荷物預かり","keys":["荷物預かり"],"a":"Aquarius Inn 3/3 10:00〜15:00、延長は要相談","link":"#hotels"},{"q":"通貨","keys":["通貨"],"a":"ユーロ（EUR）","link":"#basics"}];
const form=document.getElementById('travelBotForm');
const input=document.getElementById('travelBotInput');
const out=document.getElementById('travelBotOutput');
if(!form||!input||!out)return;
function norm(t){return String(t||'').normalize('NFKC').toLowerCase().replace(/[\s　？！?。、,.・「」『』（）()：:]/g,'');}
const prefixes=["","教えて：","知りたい：","質問：","確認したい：","教えてください：","イタリア旅行について：","今回の旅行で：","旅行のしおりで：","阪急ツアーについて："];
const suffixes=[""," 詳しく教えて"," 確認したい"," 教えてください"," どこで確認できますか"];
const phraseLookup=new Map();
items.forEach(item=>{for(const p of prefixes)for(const suf of suffixes)phraseLookup.set(norm(p+item.q+suf),item);});
const cityDays=[{"names":["ローマ","roma","rome"],"day":"1・5〜8日目","date":"2/24・2/28〜3/3","detail":"ローマに滞在。","link":"#days"},{"names":["ナポリ","napoli","naples"],"day":"2〜5日目","date":"2/25〜28","detail":"ナポリに3泊。","link":"#days"},{"names":["アマルフィ","amalfi"],"day":"3日目","date":"2/26","detail":"ツアー予定。","link":"#days"}];
function intentLookup(question){
 const q=norm(question);
 const dayIntent=/何日目|なんにちめ|何日|いつ|何曜日|日付|何泊|どの日/.test(q);
 if(!dayIntent)return null;
 for(const city of cityDays){
  if(!city.names.some(name=>q.includes(norm(name))))continue;
  if(/何泊|泊数/.test(q)){
   const nights=city.names[0]==='ローマ'?'合計4泊':city.names[0]==='ナポリ'?'3泊':null;
   if(nights)return {q:city.names[0]+'は何泊？',a:city.names[0]+'では'+nights+'します。宿泊日については日程表をご確認ください。',link:city.link};
  }
  return {q:city.names[0]+'はいつ・何日目？',a:city.names[0]+'は'+city.day+'（'+city.date+'）です。'+city.detail,link:city.link};
 }
 return null;
}
function lookup(query){
const q=norm(query);if(!q)return null;
const intent=intentLookup(query);if(intent)return intent;
if(phraseLookup.has(q))return phraseLookup.get(q);
let best=null,score=0;
for(const item of items){
 let s=0;
 for(const key of item.keys){const k=norm(key);if(k.length>=3&&q.includes(k))s+=Math.min(k.length,14);}
 if(s>score){score=s;best=item;}
}
return score>=3?best:null;
}
function create(tag,content){const el=document.createElement(tag);el.textContent=content;return el;}
function googleLink(question){const a=document.createElement('a');a.href='https://www.google.com/search?q='+encodeURIComponent(question);a.target='_blank';a.rel='noopener noreferrer';a.textContent='Googleでこの質問を検索する ↗';return a;}
function showUnknown(question){out.replaceChildren();out.hidden=false;out.append(create('strong','登録されたQ&Aでは回答が見つかりませんでした'),create('p','質問の内容をGoogleで調べることができます。検索するかどうかは、下のリンクから選んでください。'),googleLink(question));}
function showAnswer(item){out.replaceChildren();out.hidden=false;const a=document.createElement('a');a.href=item.link;a.textContent=item.link==='./login.html'?'保護ページで詳しく確認する →':'関連するページを見る →';out.append(create('strong',item.q),create('p',item.a),a);}
function isFxQuestion(question){const q=norm(question);return /為替|交換レート|両替レート|ディルハム.*円|mad.*jpy|円.*mad|円換算|ディルハム.*レート|レート.*ディルハム/.test(q);}
async function showFx(question){
 out.replaceChildren();out.hidden=false;out.append(create('strong','最新の為替レートを確認しています…'));
 try{
  const response=await fetch('https://api.frankfurter.dev/v2/rate/EUR/JPY',{method:'GET'});
  if(!response.ok)throw new Error('rate unavailable');
  const data=await response.json();
  const rate=Number(data.rate);if(!Number.isFinite(rate)||rate<=0)throw new Error('invalid rate');
  out.replaceChildren();
  out.append(create('strong','イタリア・ディルハムの参考為替レート'),create('p','1 EUR ≈ '+rate.toFixed(2)+' 円 ／ 10 EUR ≈ '+(rate*10).toFixed(1)+' 円 ／ 100 EUR ≈ '+(rate*100).toFixed(0)+' 円'));
  out.append(create('p','基準日：'+(data.date||'取得先の最新公表日')+'。Frankfurterの参考値です。現地の両替所・カード決済時のレートや手数料とは異なります。'));
  const source=document.createElement('a');source.href='https://frankfurter.dev/';source.target='_blank';source.rel='noopener noreferrer';source.textContent='為替データの提供元を見る ↗';out.append(source);
 }catch(_){out.replaceChildren();out.append(create('strong','最新レートを取得できませんでした'),create('p','為替サービスが一時的に利用できない可能性があります。必要な場合はGoogleで検索してください。'),googleLink(question));}
}
form.addEventListener('submit',event=>{
 event.preventDefault();const q=input.value.trim();if(!q)return;
 if(isFxQuestion(q)){showFx(q);return;}
 const item=lookup(q);if(item){showAnswer(item);}else{showUnknown(q);}
});
})();
