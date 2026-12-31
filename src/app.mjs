import {CATS,PEOPLE,payload,displayMinor,totals,yenTotals,gasClient} from './travel.mjs?v=20261231-9';
import {bookingGroups, calendarDays, budgetEstimate, PACKING_GROUPS, loadPacking, savePacking} from './guide.mjs?v=20261231-9';
import {buildTimeline,minuteLabel,searchGuide,displayNames} from './timeline.mjs?v=20261231-9';
import {newToken,readSession,writeSession,clearSession,validSession,readNames,writeNames,clearNames,SESSION_KEY} from './preferences.mjs?v=20261231-9';
import {guideAnswer} from './assistant.mjs?v=20261231-9';
const $=id=>document.getElementById(id), node=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e;};
const demoTrip={days:[{date:"2027-01-10",title:"サンプル Day 1｜ローマ",detail:"市内観光（仮）",events:[{title:"サンプル 観光",start:"2027-01-10T09:00:00+01:00",end:"2027-01-10T12:00:00+01:00",kind:"tour",status:"provisional"}]},{date:"2027-01-11",title:"サンプル Day 2｜ナポリ",detail:"移動・市内観光（仮）",events:[{title:"サンプル 鉄道",start:"2027-01-11T10:00:00+01:00",end:"2027-01-11T12:00:00+01:00",kind:"train",status:"provisional"}]},{date:"2027-01-12",title:"サンプル Day 3｜ポンペイ",detail:"遺跡見学（仮）"}],bookings:[]};
let trip=demoTrip,items=[],api=null,edit=null,pending=null,busy=false,dirty=false,lastAttempt=0;
let timelineZone='Europe/Rome',names=readNames(),todayIndex=null;
let session=null, expiryTimer=null;
const ENDPOINT="https://italy-expenses-api.ts0322.workers.dev";
function nowDate(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function clock(){
 const now=new Date(),fmt=z=>new Intl.DateTimeFormat('ja-JP',{timeZone:z,hour:'2-digit',minute:'2-digit'}).format(now);
 $('clock').textContent=fmt('Europe/Rome');$('japanClock').textContent=fmt('Asia/Tokyo');
 const real=api?calendarDays(trip.days):[],today=nowDate(),current=real.findIndex(d=>d.date===today),days=real.length?real:[],selected=todayIndex===null?(current<0?0:current):Math.max(0,Math.min(days.length-1,todayIndex)),d=days[selected];
 $('todayDate').textContent=d?d.date:today;$('todayDayNumber').textContent=d?'Day '+(selected+1)+' / '+days.length:api?'旅行日程未登録':'接続すると旅行日程を表示';
 $('todayPrev').disabled=!d||selected===0;$('todayNext').disabled=!d||selected===days.length-1;
 $('todayPlan').textContent=d?d.title+' ／ '+d.detail:'本日の予定は未登録です';
}
$('todayPrev').onclick=()=>{const i=trip.days.findIndex(d=>d.date===nowDate());todayIndex=Math.max(0,(todayIndex??Math.max(0,i))-1);clock();};
$('todayNext').onclick=()=>{const i=trip.days.findIndex(d=>d.date===nowDate());todayIndex=Math.min(trip.days.length-1,(todayIndex??Math.max(0,i))+1);clock();};
function bookingCard(b){const det=node('details','');det.className='guideCard';det.append(node('summary',String(b.title||'')),node('p',String(b.detail||'')));if(b.hotel&&typeof b.hotel==='object'){const body=node('div','');body.className='guideBody';for(const [key,label] of Object.entries({address:'所在地',amenities:'設備・備品',meals:'朝食・食事',luggage:'荷物預かり',check:'チェックイン・アウト',reviews:'公開口コミの傾向',checked:'確認根拠'})){if(b.hotel[key]){const f=node('div','');f.className='guideField';f.append(node('b',label),node('p',String(b.hotel[key])));body.append(f);}}try{const u=new URL(b.hotel.source);if(u.protocol==='https:'&&!u.username&&!u.password){const link=node('a','公式情報 ↗');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';link.className='guideLink';body.append(link);}}catch{}det.append(body);}return det;}
function bookingSection(id,records){const target=$(id);target.replaceChildren();if(!api){target.append(node('p','接続すると専用の予約情報を表示します。'));return;}if(!records.length){target.append(node('p','該当する予約情報は未登録です。'));return;}for(const b of records)target.append(bookingCard(b));}
function renderTimeline(){
 const root=$('timeline');root.replaceChildren();$('eventDetail').textContent='予定をタップすると時刻・根拠を表示します。';const data=buildTimeline(trip.days,timelineZone);const zoneLabel=timelineZone==='Asia/Tokyo'?'日本時間':'イタリア時間';
 $('timelineNote').textContent=zoneLabel+' ／ '+(api?'認証済み旅程':'サンプル表示（実旅程は接続後）')+(data.rejected?' ／ 不正な時刻 '+data.rejected+'件を除外':'');
 for(const b of document.querySelectorAll('[data-timeline-zone]'))b.setAttribute('aria-pressed',String(b.dataset.timelineZone===timelineZone));
 if(!data.dates.length){root.append(node('p','時刻表は未登録です。'));return;}
 const grid=node('div','');grid.className='timeGrid';grid.style.gridTemplateColumns='52px repeat('+data.dates.length+',minmax(162px,1fr))';
 const corner=node('div','時刻');corner.className='timeHead timeCorner';grid.append(corner);
 for(const date of data.dates){const d=node('div',date.slice(5).replace('-','/')+' '+['日','月','火','水','木','金','土'][new Date(date+'T12:00:00Z').getUTCDay()]);d.className='timeHead';grid.append(d);}
 const ruler=node('div','');ruler.className='timeRuler';for(let m=0;m<1440;m+=120){const tick=node('span',minuteLabel(m));tick.style.top=(m/1440*100)+'%';ruler.append(tick);}grid.append(ruler);
 for(const date of data.dates){const col=node('div','');col.className='timeCol';for(const event of data.events.filter(e=>e.date===date)){const box=node('button','');box.type='button';box.className='timeEvent '+event.status+' '+event.kind+(event.point?' timePoint':'');box.style.top=(event.from/1440*100)+'%';box.style.height=event.point?'auto':Math.max(2,(event.to-event.from)/1440*100)+'%';box.append(node('small',minuteLabel(event.from)+(event.point?'': ' – '+minuteLabel(event.to))),node('strong',event.title));box.onclick=()=>{$('eventDetail').textContent=event.title+' ／ '+event.startLabel+(event.endLabel?' → '+event.endLabel:'（終了時刻未確認）')+' ／ '+event.note;};col.append(box);}grid.append(col);}root.append(grid);

}
for(const b of document.querySelectorAll('[data-timeline-zone]'))b.addEventListener('click',()=>{timelineZone=b.dataset.timelineZone;renderTimeline();});
function renderTrip(){
  $('dayList').replaceChildren();
  const days=calendarDays(trip.days);
  const cal=$('calendarList');cal.replaceChildren();
  const summary=$('tripSummary');summary.replaceChildren();
  if(api&&days.length){
    const dates=days.map(d=>d.date).filter(Boolean);
    summary.append(node('strong',days.length+'日間・予約'+trip.bookings.length+'件'));
    if(dates.length)summary.append(node('p',dates[0]+' 〜 '+dates[dates.length-1]));
    const list=node('ul','');list.className='guideList';for(const d of days)list.append(node('li',d.title));summary.append(list);
  }else{summary.append(node('p','実際の旅行日・予約・移動順は認証後に表示します。以下は一般の地域ガイドです。'));}
  for(const [i,d] of days.entries()){
    const det=node('details','');det.className='dayAccordion';det.id='travel-day-'+i;det.append(node('summary',d.title),node('p',d.detail));$('dayList').append(det);
    const box=node('article','');box.className='calendarCard';const label=node('small',d.date||'サンプル');const title=node('strong',d.title);const detail=node('p',d.detail);const go=node('a','日程詳細');go.className='guideLink';go.href='#'+det.id;go.addEventListener('click',()=>{det.open=true;});box.append(label,title,detail,go);cal.append(box);
  }
  if(!days.length)cal.append(node('p','日程は未登録です。'));
  const groups=bookingGroups(trip.bookings);
  bookingSection('flightList',groups.air);bookingSection('railList',groups.rail);bookingSection('hotelList',groups.hotel);bookingSection('tourList',groups.tour);bookingSection('bookingList',trip.bookings);
  renderTimeline();$('guideSearchResults').replaceChildren();
  clock();

}
function syncMode(){$('custom').hidden=$('mode').value!=='custom';}
function reset(){$('expenseForm').reset();$('date').value=nowDate();edit=null;pending=null;dirty=false;syncMode();$('editTitle').textContent='支出登録';$('cancel').hidden=true;$('save').textContent=api?'登録':'試験登録';}
function render(){
  $('entries').replaceChildren();if(!items.length)$('entries').textContent='まだ支出がありません。';
  for(const x of items){const e=node('div','');e.className='entry';e.append(node('strong',displayMinor(x.amount,x.currency)),node('div',x.date+' ・ '+names[x.payer]+' ・ '+x.category),node('div',x.memo||''));const details=node('div',x.shares.map((v,i)=>names[i]+': '+displayMinor(v,x.currency)).join(' / '));details.className='subtle';e.append(details);
  const btn=node('button','編集');btn.className='smallbtn';btn.onclick=()=>fill(x);const del=node('button','削除');del.className='smallbtn danger';del.onclick=()=>remove(x);const a=node('div','');a.className='actions';a.append(btn,del);e.append(a);$('entries').append(e);}
  $('balances').replaceChildren();const t=totals(items);for(const c of ['EUR','JPY']){const title=node('h4',c);const g=node('div','');g.className='grid3';t[c].forEach((v,i)=>{const a=node('div',names[i]);a.className='balance';a.append(node('b',displayMinor(v,c)));g.append(a);});$('balances').append(title,g);}
  const y=yenTotals(items),g=node('div','');g.className='grid3';for(const [i,n] of y.balances.entries()){const b=node('div',names[i]);b.className='balance';b.append(node('b',displayMinor(n,'JPY')));g.append(b);}$('yenBalances').replaceChildren(g);$('yenNote').textContent='対象支出：'+displayMinor(y.total,'JPY')+(y.excluded?' ／ 円換算額のない明細 '+y.excluded+'件は集計対象外':'');
}
function fill(x){if(busy)return;location.hash='register';edit=x;pending=null;for(const k of ['date','payer','category','currency','mode','memo'])$(k).value=x[k];$('amount').value=String(x.amount/(x.currency==='EUR'?100:1));['a','b','c'].forEach((k,i)=>$(k).value=String(x.shares[i]/(x.currency==='EUR'?100:1)));syncMode();$('editTitle').textContent='支出編集';$('save').textContent='更新';$('cancel').hidden=false;$('expenseForm').scrollIntoView({block:'start'});}
async function reload(){const candidate=api;if(candidate){const r=await candidate('list');if(api!==candidate)return false;items=r.items;}render();return true;}
function lock(v){busy=v;$('save').disabled=v;$('connectButton').disabled=v;$('logout').disabled=v;$('refresh').disabled=v;}
function error(e){if(e?.message==='認証できません'){disconnect('認証が無効です。再接続してください。');return;}$('status').textContent=e?.message==='Invalid shares'?'3人の負担額合計と支払額を一致させてください。':e?.message==='Invalid expense'?'金額を確認してください。':String(e?.message||'処理に失敗しました');}
async function remove(x){if(busy||!confirm('この明細を削除しますか？'))return;lock(true);try{if(api){const candidate=api;await candidate('delete',{id:x.id,version:x.version});if(api!==candidate||!await reload())return;}else{items=items.filter(y=>y.id!==x.id);render();}reset();$('status').textContent='削除しました';}catch(e){error(e);}finally{lock(false);}}
$('expenseForm').onsubmit=async e=>{e.preventDefault();if(busy)return;
  try{const f=Object.fromEntries(['date','payer','category','currency','mode','memo','amount'].map(k=>[k,$(k).value]));f.shares=['a','b','c'].map(k=>$(k).value);
    const p=payload(f,edit?.id||pending||crypto.randomUUID(),edit?.version);pending=p.id;lock(true);
    if(api){const candidate=api;const r=await candidate(edit?'update':'create',p);if(api!==candidate)return;items=[r.item,...items.filter(x=>x.id!==r.item.id)];}
    else{const x={...p,version:(edit?.version||0)+1};items=[x,...items.filter(y=>y.id!==x.id)];}
    render();reset();$('status').textContent=api?'保存しました':'試験登録しました（このページ内のみ）';
  }catch(e){error(e);}finally{lock(false);}
};

function applyTripNames(){names=api&&Array.isArray(trip.participants)&&trip.participants.length===3?displayNames(trip.participants):readNames();applyNames();for(const [i,id] of ['nameA','nameB','nameC'].entries())$(id).value=names[i]===PEOPLE[i]?'':names[i];$('participantSettings').dataset.locked=String(!!(api&&Array.isArray(trip.participants)&&trip.participants.length===3));$('participantSettings').hidden=$('participantSettings').dataset.locked==='true'||location.hash==='#overview';}
function activate(candidate,r,t,message,s=null){
  api=candidate;items=r.items;trip=t.trip;todayIndex=null;applyTripNames();session=s;$('key').value='';$('connectForm').hidden=true;$('logout').hidden=false;$('refresh').hidden=false;$('restoreSession').hidden=true;lastAttempt=Date.now();
  $('modeNotice').textContent='専用GASに接続中。認証された旅行情報と支出を表示しています。';reset();renderTrip();render();$('connectionStatus').textContent=message;
  clearTimeout(expiryTimer);if(s)expiryTimer=setTimeout(()=>{if(session&&!validSession(session))disconnect('認証期限が切れました。再接続してください。');},Math.max(0,s.expiresAt-Date.now()+10));
}
$('connectForm').onsubmit=async e=>{e.preventDefault();if(busy)return;lock(true);$('connectionStatus').textContent='接続確認中…';let issued=null;
try{
  const candidate=gasClient(ENDPOINT,$('key').value),health=await candidate('healthcheck');const [r,t]=await Promise.all([candidate('list'),candidate('trip')]);
  if($('rememberDevice').checked&&health.sessions===true){
    try{const token=newToken(),reply=await candidate('sessionIssue',{token});issued={token,expiresAt:reply.expiresAt};if(!validSession(issued))throw Error('無効な保持期限');
      const remembered=gasClient(ENDPOINT,{sessionToken:token});await remembered('healthcheck');
      if(!writeSession(issued)){try{await remembered('sessionRevoke');}catch{}throw Error('端末に保存できません');}
      activate(remembered,r,t,'接続しました。保持期限：'+new Date(issued.expiresAt).toLocaleString('ja-JP'),issued);return;
    }catch(e){if(issued){try{await gasClient(ENDPOINT,{sessionToken:issued.token})('sessionRevoke');}catch{}}clearSession();activate(candidate,r,t,'接続しました（7日保持は設定できませんでした。今回はメモリ内のみ）。');return;}
  }
  clearSession();activate(candidate,r,t,$('rememberDevice').checked?'接続しました（サーバーが7日保持未対応です。今回はメモリ内のみ）。':'接続しました（このページのみ）。');
}catch(e){$('key').value='';$('connectionStatus').textContent='接続できません：'+String(e.message||'通信エラー');}finally{lock(false);}};
function disconnect(message='ログアウトしました'){clearTimeout(expiryTimer);session=null;clearSession();api=null;items=[];trip=demoTrip;todayIndex=null;applyTripNames();$('guideQuery').value='';$('assistantQuestion').value='';$('assistantOutput').replaceChildren();$('endpoint').value=ENDPOINT;$('refresh').hidden=true;$('refreshStatus').textContent='';$('key').value='';$('connectForm').hidden=false;$('logout').hidden=true;$('restoreSession').hidden=true;$('modeNotice').textContent='一般の旅行ガイドを表示中。実際の旅行日程・予約・支出は接続後に表示します。未接続の支出入力は試験用です。';reset();render();renderTrip();$('status').textContent='';$('connectionStatus').textContent=message;}
async function logout(){if(busy)return;const old=api,hadSession=!!session;lock(true);disconnect();try{if(old&&hadSession)await old('sessionRevoke');}catch(e){$('connectionStatus').textContent='端末からログアウトしました。通信エラーによりサーバー側の無効化は未確認です（期限で失効）。';}finally{lock(false);}}
$('logout').onclick=logout;
async function restore(){if(busy||api)return;const s=readSession();if(!s){$('restoreSession').hidden=true;return;}lock(true);$('connectionStatus').textContent='保存済みセッションを確認しています…';
try{const candidate=gasClient(ENDPOINT,{sessionToken:s.token});const health=await candidate('healthcheck');if(health.sessions!==true)throw Error('認証できません');const [r,t]=await Promise.all([candidate('list'),candidate('trip')]);if(!validSession(s)||readSession()?.token!==s.token)throw Error('認証できません');activate(candidate,r,t,'接続を復元しました。保持期限：'+new Date(s.expiresAt).toLocaleString('ja-JP'),s);}
catch(e){if(e.message==='認証できません'){disconnect('認証期限切れ・無効化のため再接続してください。');}else{$('restoreSession').hidden=false;$('connectionStatus').textContent='接続を復元できません。通信を確認して再試行してください。';}}finally{lock(false);}}
$('restoreSession').onclick=restore;
window.addEventListener('storage',e=>{if(e.key===SESSION_KEY&&session&&!readSession())disconnect('別のタブでログアウトしました。');});
async function refresh(manual=false){
  if(session&&!validSession(session)){disconnect('認証期限が切れました。再接続してください。');return;}
  if(!api||busy)return;
  if(edit||pending||dirty){if(manual)$('refreshStatus').textContent='入力中の明細を保存または取消してから更新してください。';return;}
  if(!manual&&Date.now()-lastAttempt<60000)return;
  lastAttempt=Date.now();lock(true);$('refreshStatus').textContent='更新中…';
  try{const candidate=api;const [r,t]=await Promise.all([candidate('list'),candidate('trip')]);if(api!==candidate)return;items=r.items;trip=t.trip;applyTripNames();renderTrip();render();$('refreshStatus').textContent='最新情報を取得しました';}
  catch(e){if(e.message==='認証できません'){disconnect('認証が無効です。再接続してください。');}else $('refreshStatus').textContent='更新できませんでした。前回の情報を表示しています。';}finally{lock(false);}
}
$('refresh').onclick=()=>refresh(true);
$('expenseForm').addEventListener('input',()=>{dirty=true;$('cancel').hidden=false;});
window.addEventListener('focus',()=>refresh());document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
$('mode').onchange=syncMode;$('cancel').onclick=()=>{if(!busy&&!pending)reset();else if(pending)$('status').textContent='保存結果が不明です。同じ明細で再試行してください。';};$('dark').onclick=()=>document.body.classList.toggle('dark');
for(const c of CATS)$('category').append(node('option',c));
function applyNames(){for(const [i,k] of ['A','B','C'].entries()){$('payer').options[i].textContent=names[i];$('shareLabel'+k).textContent=names[i]+'の負担';}}
$('saveNames').onclick=()=>{if(busy||api&&Array.isArray(trip.participants))return;names=displayNames(['nameA','nameB','nameC'].map(id=>$(id).value));const ok=writeNames(names);applyNames();render();$('nameStatus').textContent=ok?'この端末に表示名を保存しました':'端末に保存できません。今回はこの画面のみです';};
$('clearNames').onclick=()=>{if(api&&Array.isArray(trip.participants))return;clearNames();names=[...PEOPLE];for(const id of ['nameA','nameB','nameC'])$(id).value='';applyNames();render();$('nameStatus').textContent='保存した表示名を消去しました';};
for(const [i,id] of ['nameA','nameB','nameC'].entries())$(id).value=names[i]===PEOPLE[i]?'':names[i];applyNames();
function guideRecords(){const rows=[];for(const id of ['summary','flights','hotels','days','basics','culture','facilities','restaurants','souvenirs','packing','tour-included']){const section=$(id);const heading=section.querySelector('h2')?.textContent||id;const entries=[...section.querySelectorAll('details,.souvenirItem')].filter(el=>!el.parentElement.closest('details'));if(!entries.length)rows.push({title:heading,text:section.textContent,id});else{for(const el of entries)rows.push({title:el.querySelector('summary,strong')?.textContent||heading,text:el.textContent,id});if(['hotels','summary','basics'].includes(id))rows.push({title:heading,text:section.textContent,id});}}return rows;}
function runGuideSearch(){const q=$('guideQuery').value;const result=$('guideSearchResults');result.replaceChildren();if(!q.trim()){result.append(node('p','検索語を入力してください。'));return;}const found=searchGuide(q,guideRecords());if(!found.length){result.append(node('p','該当する掲載情報がありません。別のキーワードをお試しください。'));return;}for(const r of found){const row=node('div','');row.className='entry';const link=node('a',r.title);link.href='#'+r.id;link.className='guideLink';const excerpt=r.text.replace(/\s+/g,' ').trim().slice(0,180);row.append(link,node('p',excerpt));result.append(row);}}
$('guideSearchForm').onsubmit=e=>{e.preventDefault();runGuideSearch();};for(const b of document.querySelectorAll('.guideQuick'))b.onclick=()=>{$('guideQuery').value=b.dataset.query;runGuideSearch();};
$('assistantForm').onsubmit=e=>{e.preventDefault();const q=$('assistantQuestion').value.trim();if(!q)return;const out=$('assistantOutput');out.replaceChildren();const ans=guideAnswer(q,{authenticated:!!api,days:api?trip.days:[],bookings:api?trip.bookings:[],records:guideRecords(),today:nowDate()});out.append(node('p',ans.answer));for(const r of ans.sources){const link=node('a',r.title);link.href='#'+r.id;link.className='guideLink';out.append(link);} };
$('assistantClear').onclick=()=>{$('assistantQuestion').value='';$('assistantOutput').replaceChildren();};
const checked=loadPacking();
const packingInputs=[];
for(const [group,names] of Object.entries(PACKING_GROUPS)){
  const det=node('details','');det.className='guideCard';const title=node('summary',group);det.append(title);
  for(const name of names){const k=group+':'+name;const el=node('label','');el.className='check';const ch=node('input','');ch.type='checkbox';ch.checked=checked.has(k);ch.addEventListener('change',()=>{if(ch.checked)checked.add(k);else checked.delete(k);savePacking(checked);packingCount();});el.append(ch,document.createTextNode(name));det.append(el);packingInputs.push(ch);}
  $('packingList').append(det);
}
function packingCount(){$('packingCount').textContent=packingInputs.filter(ch=>ch.checked).length+' / '+packingInputs.length+' 件 準備済み';}
packingCount();
function showBudget(){const x=budgetEstimate($('budgetDaily').value,$('budgetDays').value,$('budgetRate').value);$('budgetResult').textContent=x===null?'予算と日数を確認してください。':'3人合計：'+x.eur.toLocaleString('ja-JP',{style:'currency',currency:'EUR'})+(x.yen===null?'（円換算はレート入力後）':' ／ '+x.yen.toLocaleString('ja-JP',{style:'currency',currency:'JPY'}));}
for(const id of ['budgetDaily','budgetDays','budgetRate'])$(id).addEventListener('input',showBudget);showBudget();
for(const b of document.querySelectorAll('.souvenirFilter'))b.addEventListener('click',()=>{const c=b.dataset.city;for(const o of document.querySelectorAll('.souvenirFilter'))o.setAttribute('aria-pressed',String(o===b));for(const el of document.querySelectorAll('.souvenirItem'))el.hidden=c!=='すべて'&&el.dataset.city!==c&&el.dataset.city!=='全都市';});
reset();renderTrip();render();setInterval(clock,30000);restore();
if('serviceWorker' in navigator){let hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadController){hadController=true;return;}$('versionNotice').textContent='更新版が利用できます。次回起動時に反映します。接続中は自動再読み込みしません。';});navigator.serviceWorker.register('./sw.js').then(r=>{const update=()=>r.update().catch(()=>{});window.addEventListener('focus',update);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});}).catch(()=>{});}
