import {metadata,withMeta,sharedRows,transfers,matchesSaved} from './expense-scope.mjs?v=20270101-28';
import {setupAlbum} from './album.mjs?v=20270101-28';
import {bookingCosts,importJournal} from './trip-tools.mjs?v=20270101-28';
import {CATS,PEOPLE,payload,minor,displayMinor,totals,yenTotals,gasClient} from './travel.mjs?v=20270101-28';
import {bookingGroups, calendarDays, budgetEstimate, PACKING_GROUPS, PACKING_KEY, loadPacking, savePacking} from './guide.mjs?v=20261231-9';
import {buildTimeline,minuteLabel,searchGuide,displayNames} from './timeline.mjs?v=20261231-9';
import {readChecks,writeChecks,readTheme,writeTheme,newToken,readSession,writeSession,clearSession,validSession,readNames,writeNames,clearNames,SESSION_KEY} from './preferences.mjs?v=20270101-28';
import {guideAnswer} from './assistant.mjs?v=20270101-28';
import {hotelForDate,hasServerNames,stepDay,CITY_SPOTS,cityMapURL} from './dashboard.mjs?v=20270101-4';
const $=id=>document.getElementById(id), node=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e;};
const emptyTrip={days:[],bookings:[]};
let trip=emptyTrip,items=[],api=null,edit=null,pending=null,busy=false,dirty=false,lastAttempt=0;
let timelineZone='Europe/Rome',names=readNames(),todayIndex=null,displayedDay=null;
let session=null, expiryTimer=null,returnRoute='';
document.addEventListener('click',e=>{const l=e.target.closest('a[href="#connect"]');if(l&&location.hash!=='#connect')returnRoute=location.hash||'#home';});
const ENDPOINT="https://italy-expenses-api.ts0322.workers.dev";
function nowDate(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
const weatherCities=[['ローマ',41.90,12.50],['ナポリ',40.85,14.27],['アマルフィ',40.63,14.60]];
let weatherAt=0,weatherBusy=false;
async function weather(){
 if(weatherBusy||Date.now()-weatherAt<900000)return;weatherBusy=true;weatherAt=Date.now();
 const root=$('todayWeather');root.textContent='現在の天気を取得中…';
 const results=await Promise.allSettled(weatherCities.map(async ([city,lat,lon])=>{const p=new URLSearchParams({latitude:lat,longitude:lon,current:'temperature_2m,weather_code',daily:'temperature_2m_max,temperature_2m_min',timezone:'Europe/Rome',forecast_days:'1'});const res=await fetch('https://api.open-meteo.com/v1/forecast?'+p,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});if(!res.ok)throw Error('weather');const x=await res.json(),v=[x.current.temperature_2m,x.daily.temperature_2m_min[0],x.daily.temperature_2m_max[0]];if(!v.every(Number.isFinite))throw Error('weather data');return [city,x.current.weather_code,...v];}));
 root.replaceChildren();for(const [i,r] of results.entries()){const box=node('div','');box.className='weatherTile';if(r.status==='fulfilled'){const [city,code,temp,min,max]=r.value;box.append(node('b',city),node('strong',(code===0?'☀️':code<=3?'🌤️':code>=51?'🌧️':'☁️')+' '+Math.round(temp)+'℃'),node('small','最低 '+Math.round(min)+'° / 最高 '+Math.round(max)+'°'));}else box.append(node('b',weatherCities[i][0]),node('small','取得できません'));root.append(box);}
 $('cityForecast').replaceChildren(...results.map((r,i)=>node('span',weatherCities[i][0]+' '+(r.status==='fulfilled'?Math.round(r.value[4])+'℃ / '+Math.round(r.value[3])+'℃':'取得できません'))));
 weatherBusy=false;
}
function clock(){
 const now=new Date(),fmt=z=>new Intl.DateTimeFormat('ja-JP',{timeZone:z,hour:'2-digit',minute:'2-digit'}).format(now);
 $('clock').textContent=fmt('Europe/Rome');$('japanClock').textContent=fmt('Asia/Tokyo');
 const days=api?calendarDays(trip.days):[],today=nowDate(),current=days.findIndex(d=>d.date===today),selected=todayIndex===null?(current<0&&days.length&&today<days[0].date?0:current):Math.max(-1,Math.min(days.length-1,todayIndex)),d=days[selected];
 const direction=displayedDay===null||!d?0:Math.sign(selected-displayedDay);
 displayedDay=d?selected:null;
 const track=$('todayCard').querySelector('.todayTrack');
 if(direction&&track.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  track.getAnimations().forEach(animation=>animation.cancel());
  track.animate([{transform:'translateX('+(direction*30)+'px)',opacity:.55},{transform:'translateX(0)',opacity:1}],{duration:240,easing:'cubic-bezier(.2,.75,.25,1)'});
 }
 $('todayDate').textContent=d?d.date:today;
 const countdown=days.length?Math.ceil((Date.parse(days[0].date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000):0;
 $('todayDayNumber').textContent=d?'DAY '+String(selected+1).padStart(2,'0')+' / '+days.length:!api?'旅行情報は接続後に表示':countdown>0?'出発まであと'+countdown+'日':'旅行期間外';
 $('todayPrev').disabled=!days.length||selected===0||(selected<0&&today<=days[0].date);$('todayNext').disabled=!days.length||selected>=days.length-1||(selected<0&&today>days.at(-1).date);
 const plan=$('todayPlan');plan.replaceChildren();
 if(!api){plan.append(node('p','旅行日程・予約は非公開です。接続すると表示されます。'));const l=node('a','接続・復元へ');l.href='#connect';l.className='guideLink';plan.append(l);}
 else if(!d){plan.append(node('p',countdown>0?'出発前です。日付を選ぶと旅行中の予定を確認できます。':'旅行期間外です。日付を選んで予定を確認できます。'));}
 else{plan.append(node('strong',d.title));const raw=trip.days.find(x=>x.date===d.date);for(const e of raw?.events||[]){const row=node('div','');row.className='todayPlan todayEvent';row.append(node('time',String(e.start||'').slice(11,16)+(e.end?' – '+String(e.end).slice(11,16):'')+'（発着地現地時刻）'),node('span',e.title));plan.append(row);}plan.append(node('p',d.detail));const l=node('a','日程詳細');l.href='#travel-day-'+selected;l.className='guideLink';plan.append(l);}
 const lodging=$('todayLodging');lodging.replaceChildren();if(api&&d){const hotels=hotelForDate(trip.bookings,d.date);lodging.append(node('h3','宿泊先'));if(!hotels.length)lodging.append(node('p','この日の宿泊予約は登録されていません。'));for(const b of hotels){lodging.append(node('strong',b.title.replace(/^宿泊｜/,'')));const l=node('a','ホテル詳細 ↗');l.href='#hotels';l.className='guideLink';lodging.append(l);}}
 const dots=$('todayDots');dots.replaceChildren();for(const [i,x] of days.entries()){const b=node('button','');b.type='button';b.setAttribute('aria-label',x.date.slice(5).replace('-','/'));b.setAttribute('aria-pressed',String(i===selected));if(i===selected)b.setAttribute('aria-current','true');b.onclick=()=>{todayIndex=i;clock();};dots.append(b);}
}
$('todayReset').onclick=()=>{todayIndex=null;clock();weather();};
$('todayPrev').onclick=()=>{todayIndex=stepDay(calendarDays(trip.days),nowDate(),displayedDay,-1);clock();};
$('todayNext').onclick=()=>{todayIndex=stepDay(calendarDays(trip.days),nowDate(),displayedDay,1);clock();};
const defaultAmenities=["浴槽","シャワー","バスタオル","フェイスタオル","ドライヤー","歯ブラシ・歯磨き粉","シャンプー","コンディショナー","ボディソープ・石鹸","カミソリ","スリッパ","パジャマ","電気ケトル","コーヒー・紅茶設備","冷蔵庫・ミニバー","無料飲料水","セーフティボックス","Wi-Fi","エアコン","暖房"];
function stayDates(b){
 const dates=[...String(b.detail||'').matchAll(/(?:(\d{4})[-/])?(\d{1,2})[\/月-](\d{1,2})日?/g)].slice(0,2);
 return {key:dates.length?Number(dates[0][2])*100+Number(dates[0][3]):9999,
  label:dates.map(m=>Number(m[2])+'/'+Number(m[3])).join(' 〜 ')};
}
function bookingCard(b,isStay=false){
 if(!isStay&&!b.hotel){
  const det=node('details','');det.className='guideCard';det.append(node('summary',b.title||''),node('p',b.detail||''));return det;
 }
 const det=$('hotelTemplate').content.firstElementChild.cloneNode(true);
 const h=b.hotel||{},sel=s=>det.querySelector(s),put=(s,t)=>sel(s).textContent=t||'未確認';
 const name=String(b.title||'').replace(/^宿泊｜/,'');
 const city=h.city||(/Napoli|Naples|ナポリ/i.test(h.address)?'ナポリ':/\bRome\b|\bRoma\b|ローマ/i.test(h.address)?'ローマ':'');
 put('.hotelAccordionTitle',name);
 put('.hotelAccordionDate',[stayDates(b).label||'日付未確認',city].filter(Boolean).join('｜'));
 put('.hotelContact',[h.address,h.phone&&'TEL: '+h.phone].filter(Boolean).join(' ／ ')||'所在地未確認');
 put('.hotelResearchSub',b.detail);
 const cols=det.querySelectorAll('.hotelResearchRows > div');
 for(const [i,label,items] of [[0,'朝食・設備',[h.meals,h.amenities]],[1,'立地・集合',[h.access,h.check,h.luggage]]]){
  cols[i].querySelector('b').textContent=label;
  cols[i].querySelector('p').textContent=items.filter(Boolean).join(' ／ ')||(i?'チェックイン・荷物預かりは予約詳細を確認':'朝食・客室の条件は予約詳細を確認');
 }
 const [local,facilities,reviews]=det.querySelectorAll('.hotelResearchLinks');
 function add(parent,label,url){
  try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)return;
   if([...parent.children].some(x=>x.href===u.href))return;
   const link=node('a',label+' ↗');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';parent.append(link);
  }catch{}
 }
 const map=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
 if(h.address){add(local,'ホテル位置',map(name+' '+h.address));add(local,'近隣スーパー',map('supermarket near '+h.address));add(local,'最寄り駅を検索',map('train stations near '+h.address));}
 add(local,'施設情報',h.bookingUrl||h.source);
 add(facilities,'宿の公式サイト',h.officialSource);add(facilities,'掲載情報',h.source);add(facilities,'設備・写真',h.bookingUrl);
 add(reviews,'宿泊者の口コミ',h.bookingUrl||h.source);
 const rows=Array.isArray(h.amenityRows)?h.amenityRows.filter(r=>r&&typeof r.label==='string'&&typeof r.value==='string'):[];
 put('.hotelAmenities summary','客室設備・アメニティ詳細（'+(rows.length||20)+'項目）');
 put('.hotelAmenities .hotelReviewNote','○＝掲載・報告あり、△＝客室差や情報の相違、未確認＝提供を確認できず。予約客室への保証ではありません。');
 for(const r of rows.length?rows:defaultAmenities.map(label=>({label,value:'未確認'}))){
  const row=node('div','');row.append(node('dt',r.label),node('dd',r.value||'未確認'));sel('dl').append(row);
 }
 put('.hotelAmenities .hotelReviewTip',h.checked||'必要な備品は予約した部屋の条件を確認してください。');
 put('.hotelReviewSummary h4','宿泊者の口コミ');
 put('.hotelReviewSummary .hotelReviewNote',h.reviews||'宿泊者の体験に基づく要約です。客室によって状況が異なります。');
 for(const [key,title,value] of [['positive','良い口コミ',h.reviewPositive],['negative','気になる口コミ・注意点',h.reviewNegative]]){
  put('.'+key+' h5',title);
  for(const t of String(value||'未確認').split(/(?<=。)|\n/).filter(Boolean))sel('.'+key+' ul').append(node('li',t));
 }
 put('.hotelReviewSummary .hotelReviewTip','宿泊時の対策：'+(h.luggage||h.check||'到着時に鍵の受け取りと荷物を預けられる時間を確認してください。'));
 return det;
}
function bookingSection(id,records){const target=$(id);target.replaceChildren();if(!api){target.append(node('p','旅行情報は未接続です。接続後に予約詳細を表示します。'));const link=node('a','旅行情報に接続する ↗');link.href='#connect';link.className='guideLink';target.append(link);return;}if(!records.length){target.append(node('p','該当する予約情報は未登録です。'));return;}const stays=id==='hotelList';const ordered=stays?[...records].sort((a,b)=>stayDates(a).key-stayDates(b).key):records;for(const b of ordered)target.append(bookingCard(b,stays));}
function renderTimeline(){
 const root=$('timeline');root.replaceChildren();$('eventDetail').textContent='予定をタップすると時刻・根拠を表示します。';const data=buildTimeline(api?trip.days:[],timelineZone);const zoneLabel=timelineZone==='Asia/Tokyo'?'日本時間':'イタリア時間';
 $('timelineNote').textContent=zoneLabel+' ／ '+(api?'認証済み旅程':'未接続（実旅程は接続後）')+(data.rejected?' ／ 不正な時刻 '+data.rejected+'件を除外':'');
 for(const b of document.querySelectorAll('[data-timeline-zone]'))b.setAttribute('aria-pressed',String(b.dataset.timelineZone===timelineZone));
 if(!data.dates.length){root.append(node('p',api?'時刻表は未登録です。':'旅行情報に接続するとカレンダーが表示されます。'));if(!api){const l=node('a','接続する');l.href='#connect';root.append(l);}return;}
 const frame=node('div','');frame.id='calendarGrid';frame.className='calendarGrid';frame.style.minWidth=(55+data.dates.length*132)+'px';
 const color={flight:'#2c6966',train:'#2c6966',car:'#2c6966',tour:'#586aa3',meal:'#9d7b47',stay:'#837271',free:'#b3a58d'};
 const slot=38,startHour=0,height=slot*24;
 const head=document.createElement('div');head.className='calendarHead';
 const label=document.createElement('div');label.className='calendarCorner';label.textContent='時刻';
 head.append(label);
 const displayDates=data.dates;
 for(const d of displayDates){const x=document.createElement('div');x.className='calendarDayHead';x.textContent=d.slice(5).replace('-','/')+' '+['日','月','火','水','木','金','土'][new Date(d+'T12:00:00Z').getUTCDay()];head.append(x)}
 frame.append(head);
 const grid=document.createElement('div');grid.className='calendarBody';head.style.gridTemplateColumns=grid.style.gridTemplateColumns='55px repeat('+displayDates.length+',minmax(132px,1fr))';
 const hours=document.createElement('div');hours.className='calendarHours';hours.style.height=height+'px';
 for(let h=startHour;h<=24;h+=2){const mark=document.createElement('span');mark.style.top=((h-startHour)*slot-8)+'px';mark.textContent=String(h).padStart(2,'0')+':00';hours.append(mark)}grid.append(hours);
 for(const d of displayDates){
  const day=document.createElement('div');day.className='calendarDay';day.style.height=height+'px';
 const col=day,date=d;const events=data.events.filter(e=>e.date===date);if(!events.length){const n=node('small','時刻未確定');n.className='timeEmpty';col.append(n);}for(const event of events){const box=node('button','');box.type='button';box.className='calendarEvent timeEvent '+event.status+' '+event.kind+(event.point?' timePoint':'');box.style.background=color[event.kind]||color[event.status==='available'?'free':'tour'];box.style.top=(event.from/1440*100)+'%';box.style.height=event.point?'auto':Math.max(2,(event.to-event.from)/1440*100)+'%';box.append(node('small',minuteLabel(event.from)+(event.point?'': ' – '+minuteLabel(event.to))),node('strong',event.title));box.onclick=()=>{$('eventDetail').textContent=event.title+' ／ '+event.startLabel+(event.endLabel?' → '+event.endLabel:'（終了時刻未確認）')+' ／ '+event.note;};col.append(box);}grid.append(col);}frame.append(grid);root.append(frame);

}
for(const b of document.querySelectorAll('[data-timeline-zone]'))b.addEventListener('click',()=>{timelineZone=b.dataset.timelineZone;renderTimeline();});
function costLabel(report){
 return ['JPY','EUR'].filter(c=>report.rows.some(r=>r.currency===c)).map(c=>displayMinor(report.totals[c],c)).join(' ＋ ')||'集計できる金額はありません';
}
function renderCosts(){
 const root=$('bookingCosts');root.replaceChildren();root.hidden=!api;if(!api)return;
 const report=bookingCosts(trip.bookings);
 root.append(node('h3','予約金額の小計'),node('strong',costLabel(report)),node('p','合計額を確認できた '+report.count+'件を集計。支払済みの総額ではありません。支出・精算には加算しません。'));
 for(const [i,r] of report.rows.entries()){
  const row=node('div','');row.className='entry';
  const open=node('button',r.title);open.type='button';open.className='smallbtn';
  open.onclick=()=>{const card=$('bookingList').children[i];if(card?.tagName==='DETAILS'){card.open=true;card.scrollIntoView({block:'center'});}};
  row.append(open,node('p',[r.currency?displayMinor(r.value,r.currency):'',r.note,r.status].filter(Boolean).join(' ／ ')));root.append(row);
 }
}
function renderTour(days){
 const root=$('tourByDay'),head=root.querySelector('thead tr'),body=root.querySelector('tbody'),totals=root.querySelector('.tourTotals');
 root.hidden=!api||!days.length;body.replaceChildren();totals.replaceChildren();head.replaceChildren(node('th','カテゴリ'));if(root.hidden)return;
 const schedule=days.map(d=>trip.days.find(x=>x.date===d.date)?.events||[]);
 for(const [i,d] of days.entries()){const cell=node('th',d.date.slice(5).replace('-','/'));cell.scope='col';cell.append(node('small','DAY '+String(i+1).padStart(2,'0')));head.append(cell);}
 for(const [label,kind,unit] of [['航空券','flight','便'],['宿泊','stay','泊'],['鉄道','train','区間'],['観光・ツアー','tour','件']]){
  const tr=node('tr',''),th=node('th',label);th.scope='row';tr.append(th);let count=0;
  for(const [i,d] of days.entries()){
   const entries=kind==='stay'?hotelForDate(trip.bookings,d.date):schedule[i].filter(x=>x.kind===kind);
   const uncertain=kind!=='stay'&&entries.some(x=>x.status!=='confirmed');
   count+=entries.length;
   const cell=node('td',entries.length?(uncertain?'△':'●'):'—');cell.className=!entries.length?'tourNone':uncertain?'tourUnknown':'tourIncluded';
   if(entries.length)cell.append(node('small',entries.map(x=>x.title).join(' ／ ')));tr.append(cell);
  }
  const tile=node('div','');tile.append(node('strong',count+unit),node('small',label));totals.append(tile);body.append(tr);
 }
}
function renderTrip(){
  renderCosts();
  $('dayList').replaceChildren();
  const days=api?calendarDays(trip.days):[];
  const confirmed=$('confirmedTimes');confirmed.replaceChildren();for(const d of days){for(const e of trip.days.find(x=>x.date===d.date)?.events||[]){if(e.status!=='confirmed')continue;confirmed.append(node('div',d.date),node('div',String(e.start||'').slice(11,16)+(e.end?' – '+String(e.end).slice(11,16):'')+' '+e.title));}}if(!confirmed.children.length)confirmed.append(node('p',api?'確定時刻の登録なし':'接続後に表示します。'));
  renderTour(days);const cal=$('calendarList');cal.replaceChildren();
  const summary=$('tripSummary');summary.replaceChildren();$('stayTimeline').replaceChildren();
  if(api&&days.length){
    const dates=days.map(d=>d.date).filter(Boolean);
    summary.append(node('strong',days.length+'日間・予約'+trip.bookings.length+'件'));
    if(dates.length)summary.append(node('p',dates[0]+' 〜 '+dates[dates.length-1]));
    const list=node('ol','');list.className='timeline';
    const nights=new Map();
    for(const [i,d] of days.entries()){
      const row=node('li',''),link=node('a',d.date.slice(5).replace('-','/')+'  '+d.title);
      row.className='timeday';link.replaceChildren(node('b',d.date.slice(5).replace('-','/')),node('span',d.title));link.href='#travel-day-'+i;row.append(link);
      const stays=hotelForDate(trip.bookings,d.date);
      for(const b of stays){const name=b.title.replace(/^宿泊｜/,'');nights.set(name,(nights.get(name)||0)+1);row.append(node('span',name));}
      list.append(row);
    }
    if(nights.size)summary.append(node('p',[...nights].map(([name,n])=>name+' '+n+'泊').join(' ／ ')));
    $('stayTimeline').replaceChildren(list);
  }else{summary.append(node('p','実際の旅行日・予約・移動順は認証後に表示します。以下は一般の地域ガイドです。'));}
  for(const [i,d] of days.entries()){
    const det=node('details','');det.className='dayAccordion';det.id='travel-day-'+i;const head=node('summary',''),badge=node('span','DAY '+String(i+1).padStart(2,'0')),dayLabel=node('span',''),chevron=node('span','⌄');badge.className='dayBadge';dayLabel.className='dayAccLabel';dayLabel.append(node('b',d.title),node('small',d.date));chevron.className='accordionChevron';chevron.setAttribute('aria-hidden','true');head.append(badge,dayLabel,chevron);det.append(head);const body=node('div','');body.className='dayAccBody';det.append(body);const rawDay=trip.days.find(x=>x.date===d.date);const events=Array.isArray(rawDay?.events)?rawDay.events:[];const list=node('div','');list.className='schedule';for(const e of events){const row=node('div','');row.className='entry';const time=node('div',String(e.start||'').slice(11,16)+(e.end?' – '+String(e.end).slice(11,16):''));time.className='time';const info=node('div',''),badgeLine=node('div',''),tag=node('span',e.status==='confirmed'?'確定・原本確認':'案内・未確定');badgeLine.className='badgeLine';tag.className='tag'+(e.status==='confirmed'?'':' proposal');badgeLine.append(tag);info.append(badgeLine,node('strong',e.title),node('p',e.note||'発着地現地時刻'));row.append(time,info);list.append(row);}if(!events.length)list.append(node('p','時刻未確定'));const note=node('p',d.detail||'時刻は各地の現地時刻です。');note.className='dayNote';body.append(note,list);for(const hotel of hotelForDate(trip.bookings,d.date)){const l=node('a','宿泊：'+hotel.title.replace(/^宿泊｜/,'')+' ↗');l.href='#hotels';l.className='guideLink';body.append(l);}$('dayList').append(det);
    const box=node('article','');box.className='calendarCard';const label=node('small',d.date||'サンプル');const title=node('strong',d.title);const detail=node('p',d.detail);const go=node('a','日程詳細');go.className='guideLink';go.href='#'+det.id;go.addEventListener('click',()=>{det.open=true;});const raw=trip.days.find(x=>x.date===d.date);const timed=Array.isArray(raw?.events)?raw.events.length:0;box.append(label,title,node('small',timed?'時刻付き予定 '+timed+'件':'時刻未確定・日別概要あり'),detail,go);cal.append(box);
  }
  if(!days.length){cal.append(node('p',api?'日程は未登録です。':'接続すると実際の9日間の旅行日程を表示します。'));if(!api){const l=node('a','接続する');l.href='#connect';cal.append(l);}}
  const groups=bookingGroups(trip.bookings);
  bookingSection('flightList',groups.air);bookingSection('railList',groups.rail);bookingSection('hotelList',groups.hotel);bookingSection('tourList',groups.tour);bookingSection('bookingList',trip.bookings);
  renderTimeline();$('guideSearchResults').replaceChildren();
  clock();renderJournal();

}
const categoryButtons=Array.from(document.querySelectorAll('[data-category]'));
function syncCategory(){for(const b of categoryButtons){const selected=b.dataset.category===$('category').value;b.setAttribute('aria-pressed',String(selected));}}
for(const b of categoryButtons)b.addEventListener('click',()=>{$('category').value=b.dataset.category;$('category').dispatchEvent(new Event('input',{bubbles:true}));syncCategory();});
$('category').addEventListener('change',syncCategory);syncCategory();

function syncPickers(){
 for(const [group,id] of [['payerChoice','payer'],['currencyChoice','currency']]){
   for(const radio of document.querySelectorAll('input[name="'+group+'"]'))radio.checked=radio.value===$(id).value;
 }
 syncCategory();
}
for(const [group,id] of [['payerChoice','payer'],['currencyChoice','currency']]){
 for(const radio of document.querySelectorAll('input[name="'+group+'"]'))radio.onchange=()=>{if(radio.checked)$(id).value=radio.value;};
 $(id).addEventListener('change',syncPickers);
}
const receiptFiles=new Map();
let previewFile=null,previewUrl='',photoBusy=false,photoGeneration=0;
function previewReceipt(file){
 photoGeneration++;photoBusy=false;
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewFile=file;previewUrl=file?URL.createObjectURL(file):'';
 const img=$('receiptPreview'),link=$('receiptLocal');
 img.hidden=link.hidden=$('clearPhoto').hidden=!file;
 if(file){img.src=previewUrl;link.href=previewUrl;link.download=file.name;}
 else{img.removeAttribute('src');link.removeAttribute('href');$('receiptPhoto').value='';}
 $('receiptStatus').textContent=file?'写真はこのタブのみ。再読み込み・ログアウトで消えます。自動アップロードはしません。':'写真を他の端末でも見る場合は、Driveに保存済みのファイルリンクを登録してください。';
}
$('receiptPhoto').onchange=async()=>{
 const file=$('receiptPhoto').files[0];if(!file)return;
 const current=++photoGeneration;photoBusy=true;
 const url=URL.createObjectURL(file);
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error();
  const img=new Image();img.src=url;await img.decode();
  if(current===photoGeneration)previewReceipt(file);
 }catch{if(current===photoGeneration){$('receiptPhoto').value='';$('receiptStatus').textContent='20MB以下のJPEG・PNG・WebPを選んでください。';}}
 finally{URL.revokeObjectURL(url);if(current===photoGeneration)photoBusy=false;}
};
$('clearPhoto').onclick=()=>{previewReceipt(null);dirty=true;};
function receiptRow(e,x,meta){
 if(meta.receipt){const link=node('a','Driveでレシートを開く ↗');link.href=meta.receipt;link.className='guideLink';link.target='_blank';link.rel='noopener noreferrer';e.append(link);}
 if(receiptFiles.has(x.id)){
  const button=node('button','レシートを端末に保存');button.className='smallbtn';button.type='button';
  button.onclick=()=>{const file=receiptFiles.get(x.id);if(!file)return;const link=node('a','');link.href=URL.createObjectURL(file);link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);};e.append(button);
 }
}
function scopeChoice(){return document.querySelector('input[name="expenseScope"]:checked')?.value||'精算対象';}
function limitHint(){
 try{const head=withMeta({personal:scopeChoice()==='個人支出',receipt:$('receiptLink').value,memo:''}).memo;
 $('memoLimit').textContent='メモは最大'+(head?399-head.length:400)+'文字';}catch(e){$('memoLimit').textContent=e.message;}
}
$('receiptLink').oninput=limitHint;
for(const r of document.querySelectorAll('input[name=expenseScope],input[name=splitChoice]'))r.onchange=()=>{if(r.name==='splitChoice')$('mode').value=r.value;syncMode();};
function showCompletion(title,description,deletion){$('successTitle').textContent=title;$('successDescription').textContent=description;$('continueRegister').hidden=deletion;$('viewAfterSave').textContent=deletion?'閉じる':'支出を確認する';$('expenseSuccess').showModal();}
$('continueRegister').onclick=()=>{$('expenseSuccess').close();$('amount').focus();};
$('viewAfterSave').onclick=()=>{$('expenseSuccess').close();location.hash='overview';};
function splitPreview(){
 const out=$('splitPreview'),currency=$('currency').value;
 out.textContent='';if($('custom').hidden)return;
 try{
 const amount=minor($('amount').value,currency),sum=['a','b','c'].reduce((s,k)=>s+minor($(k).value,currency),0);
 const delta=amount-sum;out.dataset.error=String(delta!==0);
 out.textContent='3人の合計 '+displayMinor(sum,currency)+' ／ '+(delta===0?'支払金額と一致':displayMinor(Math.abs(delta),currency)+(delta>0?' 不足':' 超過'));
 }catch{out.textContent='支払金額と3人の負担額を入力してください。負担なしの場合は0を入力します。';out.dataset.error='false';}
}
$('expenseForm').addEventListener('input',splitPreview);
$('expenseForm').addEventListener('change',()=>queueMicrotask(splitPreview));
function syncMode(){
 syncPickers();limitHint();const personal=scopeChoice()==='個人支出';
 $('splitFields').hidden=personal;$('custom').hidden=personal||$('mode').value!=='custom';
 splitPreview();for(const r of document.querySelectorAll('input[name=splitChoice]'))r.checked=r.value===$('mode').value;
}

function reset(){previewReceipt(null);$('expenseForm').reset();$('date').value=nowDate();edit=null;pending=null;dirty=false;syncMode();$('editTitle').textContent='支出登録';$('cancel').hidden=true;$('save').textContent=api?'登録':'試験登録';}
const yen=value=>displayMinor(value,'JPY');
const palette=['#a32d3c','#c65b69','#df8892','#2175b8','#76a9ce','#f0c4ca'];

function selectorOptions(el,values,allLabel){
 const current=el.value;el.replaceChildren();const all=document.createElement('option');all.value='all';all.textContent=allLabel;el.append(all);
 for(const v of values){const option=document.createElement('option');option.value=v;option.textContent=v;el.append(option);}
 el.value=values.includes(current)?current:'all';
}
function sums(rows,key){const result=Object.create(null);for(const x of rows)result[x[key]]=(result[x[key]]||0)+x.yen;return result;}
function renderCategory(values,total){
 const stats=$('categoryStats'),sorted=Object.entries(values).sort((a,b)=>b[1]-a[1]);stats.replaceChildren();
 const donut=$('categoryDonut');$('donutTotal').textContent=yen(total);
 if(!sorted.length||total<=0){stats.textContent='まだ支出はありません。';donut.style.background='#f0dedf';donut.setAttribute('aria-label','費目別のデータはありません');return;}
 let current=0;const stops=[];
 sorted.forEach(([name,value],i)=>{const from=current;current+=value/total*100;stops.push(palette[i%palette.length]+' '+from.toFixed(3)+'% '+current.toFixed(3)+'%');
 const line=document.createElement('div');line.className='summaryRow';const label=document.createElement('span');const dot=document.createElement('i');dot.className='legendDot';dot.style.background=palette[i%palette.length];label.append(dot,document.createTextNode(name));const v=document.createElement('strong');v.textContent=yen(value);line.append(label,v);stats.append(line);
 });donut.style.background='conic-gradient('+stops.join(',')+')';donut.setAttribute('aria-label',sorted.map(([k,v])=>k+': '+yen(v)).join('、'));
}
function renderPayers(values){
 const root=$('payerStats');root.replaceChildren();const rows=Object.entries(values).sort((a,b)=>b[1]-a[1]);
 if(!rows.length){root.textContent='まだ支出はありません。';return;}const max=Math.max(...rows.map(x=>x[1]),1);
 for(const [name,value] of rows){
 const row=document.createElement('div');row.className='barRow';const label=document.createElement('span');label.textContent=name;
 const track=document.createElement('div');track.className='barTrack';const fill=document.createElement('div');fill.className='barFill';fill.style.width=(value/max*100)+'%';track.append(fill);
 const amount=document.createElement('strong');amount.textContent=yen(value);row.append(label,track,amount);root.append(row);
 }
}

function renderDaily(rows){
 const root=$('dailyStats');root.replaceChildren();const byDate={};for(const x of rows){const date=x.date;if(date)byDate[date]=(byDate[date]||0)+x.yen;}
 const dates=Object.keys(byDate).sort();if(!dates.length){root.textContent='まだ支出はありません。';return;}
 const max=Math.max(...Object.values(byDate),1),bars=document.createElement('div');bars.className='dailyBars';bars.setAttribute('role','img');bars.setAttribute('aria-label','日別の円換算支出推移');
 for(const day of dates){const value=byDate[day];const col=document.createElement('div');col.className='dailyCol';
 const txt=document.createElement('span');txt.className='sum';txt.textContent=yen(value);const bar=document.createElement('div');bar.className='bar';bar.style.height=Math.max(2,Math.round(value/max*125))+'px';
 const date=document.createElement('span');date.className='date';date.textContent=day.slice(5).replace('-','/');col.title=day+' '+yen(value);col.append(txt,bar,date);bars.append(col);
 }root.append(bars);
}

const filterIds=['filterPeriod','filterPayer','filterCategory'];
for(const id of filterIds)$(id).addEventListener('change',render);
$('clearFilters').onclick=()=>{for(const id of filterIds)$(id).value='all';render();};
function filteredItems(){
 selectorOptions($('filterPayer'),['0','1','2'],'全員');
 names.forEach((n,i)=>$('filterPayer').options[i+1].textContent=n);
 selectorOptions($('filterCategory'),[...new Set([...CATS,...items.map(x=>x.category)])],'すべて');
 const [period,payer,category]=filterIds.map(id=>$(id).value),today=nowDate();
 const dates=api?calendarDays(trip.days).map(d=>d.date).filter(Boolean).sort():[];
 const rows=items.filter(x=>(payer==='all'||String(x.payer)===payer)&&(category==='all'||x.category===category)&&
 (period==='all'||period==='today'&&x.date===today||period==='trip'&&dates.length&&x.date>=dates[0]&&x.date<=dates.at(-1)));
 const shared=sharedRows(rows);const converted=shared.map(x=>({...x,yen:x.currency==='JPY'?x.amount:x.yen})).filter(x=>Number.isSafeInteger(x.yen)&&x.yen>=0);
 $('filterInfo').textContent=period==='trip'&&!dates.length?'旅行期間は旅程接続後に利用できます。':rows.length+'件 ／ 円換算グラフ対象 '+converted.length+'件（未換算 '+(shared.length-converted.length)+'件）';
 renderCategory(sums(converted,'category'),converted.reduce((v,x)=>v+x.yen,0));
 renderPayers(Object.fromEntries(Object.entries(sums(converted,'payer')).map(([i,v])=>[String.fromCharCode(65+Number(i))+' '+names[i],v])));
 renderDaily(converted);
 $('settlementFilterNote').textContent='今日・全期間の集計と3人の精算額には絞り込みを適用しません。';
 $('individualCount').textContent='表示中の個人支出 '+(rows.length-shared.length)+'件（集計・精算の対象外）';
 return rows;
}
function renderEntries(rows){
 const root=$('entries');root.replaceChildren();if(!rows.length){root.textContent='該当する支出はありません。';return;}
 const scroll=document.createElement('div');scroll.className='tableScroll';const table=document.createElement('table');table.className='entryTable';const head=document.createElement('thead');const hr=document.createElement('tr');
 for(const name of ['日付','支払者','計上区分','費目','支払額','円換算','メモ','写真','操作']){const th=document.createElement('th');th.textContent=name;hr.append(th);}head.append(hr);table.append(head);
 const body=document.createElement('tbody');

 for(const x of rows.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))){
  const tr=document.createElement('tr'),meta=metadata(x);
  tr.className='entry';tr.dataset.scope=meta.personal?'personal':'shared';
  const yen=x.currency==='JPY'?x.amount:x.yen;
  const mode=meta.personal?'個人支出（集計・精算対象外）':x.mode==='custom'?'個別負担':'3人均等';
  const scope=node('td',mode);
  if(!meta.personal)scope.append(node('small',x.shares.map((v,i)=>names[i]+' '+displayMinor(v,x.currency)).join(' / ')));
  const amount=node('td',Number.isSafeInteger(yen)&&yen>=0?displayMinor(yen,'JPY'):'未換算');amount.className='amountCell';
  const photo=node('td','');receiptRow(photo,x,meta);if(!photo.firstChild)photo.textContent='—';
  const action=document.createElement('td');
  for(const [label,fn,style] of [['編集',fill,'secondary'],['削除',remove,'danger']]){
   const b=node('button',label);b.type='button';b.className='smallbtn '+style;b.onclick=()=>fn(x);action.append(b);
  }
  tr.append(node('td',x.date||'日付未設定'),node('td',names[x.payer]),scope,node('td',x.category),node('td',displayMinor(x.amount,x.currency)),amount,node('td',meta.memo||'—'),photo,action);
  body.append(tr);
 }
 table.append(body);scroll.append(table);root.append(scroll);
}
function renderTransfers(y){
 const root=$('settlementStats');root.replaceChildren(node('h3','円で精算する場合（全期間）'));
 if(!api){root.append(node('p','接続後に精算額を確認できます。'));return;}
 if(y.excluded){root.append(node('p','未換算の支出があるため、支払先と金額は未確定です。'));return;}
 const plan=transfers(y.balances);
 if(!plan.length)root.append(node('p','精算は不要です。'));
 for(const {from,to,amount} of plan){
  const row=node('div','');row.className='settlementTransfer';
  row.append(node('span',names[from]+' → '+names[to]),node('strong',displayMinor(amount,'JPY')));root.append(row);
 }
}
function render(){
 const shared=sharedRows(items);
  for(const [prefix,subset] of [['today',shared.filter(x=>x.date===nowDate())],['total',shared]]){const eur=subset.filter(x=>x.currency==='EUR');$(prefix+'Eur').textContent=displayMinor(eur.reduce((s,x)=>s+x.amount,0),'EUR');$(prefix+'EurCount').textContent=eur.length+'件｜EURで支払った分';const y=yenTotals(subset);$(prefix+'Yen').textContent=displayMinor(y.total,'JPY');$(prefix+'YenCount').textContent=(subset.length-y.excluded)+'件｜円換算'+(y.excluded?'（未換算 '+y.excluded+'件）':'');}
  const rows=filteredItems();renderEntries(rows);
  $('balances').replaceChildren();const t=totals(shared);for(const c of ['EUR','JPY']){const title=node('h4',c);const g=node('div','');g.className='grid3';t[c].forEach((v,i)=>{const a=node('div',names[i]);a.className='balance';a.append(node('b',displayMinor(v,c)));g.append(a);});$('balances').append(title,g);}
  const y=yenTotals(shared),g=node('div','');g.className='grid3';for(const [i,n] of y.balances.entries()){const b=node('div',names[i]);b.className='balance';b.append(node('b',displayMinor(n,'JPY')));g.append(b);}$('yenBalances').replaceChildren(g);renderTransfers(y);$('yenNote').textContent='対象支出：'+displayMinor(y.total,'JPY')+(y.excluded?' ／ 円換算額のない明細 '+y.excluded+'件は集計対象外':'');
}
function fill(x){if(busy)return;location.hash='register';edit=x;pending=null;const meta=metadata(x);previewReceipt(receiptFiles.get(x.id)||null);$('receiptLink').value=meta.receipt;$('memo').value=meta.memo;
 for(const r of document.querySelectorAll('input[name=expenseScope]'))r.checked=r.value===(meta.personal?'個人支出':'精算対象');
 for(const k of ['date','payer','category','currency','mode'])$(k).value=x[k];
 if(meta.personal)$('mode').value='equal';$('amount').value=String(x.amount/(x.currency==='EUR'?100:1));['a','b','c'].forEach((k,i)=>$(k).value=String(x.shares[i]/(x.currency==='EUR'?100:1)));syncMode();$('editTitle').textContent='支出編集';$('save').textContent='更新';$('cancel').hidden=false;$('expenseForm').scrollIntoView({block:'start'});}
async function reload(){const candidate=api;if(candidate){const r=await candidate('list');if(api!==candidate)return false;items=r.items;}render();return true;}
function lock(v){busy=v;for(const control of $('expenseForm').elements)control.disabled=v;$('save').disabled=v;$('connectButton').disabled=v;$('logout').disabled=v;$('refresh').disabled=v;}
function error(e){if(e?.message==='認証できません'){disconnect('認証が無効です。再接続してください。');return;}$('status').textContent=e?.message==='Invalid shares'?'3人の負担額合計と支払額を一致させてください。':e?.message==='Invalid expense'?'金額を確認してください。':String(e?.message||'処理に失敗しました');}
async function remove(x){if(busy||!confirm('この明細を削除しますか？'))return;lock(true);try{if(api){const candidate=api;await candidate('delete',{id:x.id,version:x.version});if(api!==candidate)return;receiptFiles.delete(x.id);if(!await reload())return;}else{receiptFiles.delete(x.id);items=items.filter(y=>y.id!==x.id);render();}reset();$('status').textContent='削除しました';}catch(e){error(e);}finally{lock(false);}}
$('expenseForm').onsubmit=async e=>{e.preventDefault();if(busy)return;
  try{const f=Object.fromEntries(['date','payer','category','currency','mode','memo','amount'].map(k=>[k,$(k).value]));f.shares=['a','b','c'].map(k=>$(k).value);
    if(photoBusy)throw Error('写真の読み込みが終わってから登録してください。');
    f.personal=scopeChoice()==='個人支出';f.receipt=$('receiptLink').value;
    const p=payload(withMeta(f),edit?.id||pending||crypto.randomUUID(),edit?.version);pending=p.id;lock(true);
    if(api){const candidate=api;const r=await candidate(edit?'update':'create',p);if(api!==candidate)return;if(!matchesSaved(r.item,p))throw Error('保存結果が入力内容と一致しません。再登録せず一覧を確認してください。');items=[r.item,...items.filter(x=>x.id!==r.item.id)];}
    else{const x={...p,version:(edit?.version||0)+1};items=[x,...items.filter(y=>y.id!==x.id)];}
    if(previewFile)receiptFiles.set(p.id,previewFile);else receiptFiles.delete(p.id);
    const updating=!!edit;render();reset();$('status').textContent=api?'保存しました':'試験登録しました（このページ内のみ）';if(api)showCompletion(updating?'更新が完了しました':'登録が完了しました','支出をスプレッドシートに保存しました。',false);
  }catch(e){error(e);}finally{lock(false);}
};

function applyTripNames(){if(api&&!hasServerNames(trip)&&Array.isArray(trip.days?.[0]?.participants)){const candidate={...trip,participants:trip.days[0].participants};if(hasServerNames(candidate))trip=candidate;}names=api&&hasServerNames(trip)?displayNames(trip.participants):readNames();applyNames();for(const [i,id] of ['nameA','nameB','nameC'].entries())$(id).value=names[i]===PEOPLE[i]?'':names[i];$('participantSettings').dataset.locked=String(!!(api&&hasServerNames(trip)&&trip.participants.length===3));$('participantSettings').hidden=$('participantSettings').dataset.locked==='true'||location.hash==='#overview';}
function activate(candidate,r,t,message,s=null){
  if(!t.trip||!Array.isArray(t.trip.days)||!Array.isArray(t.trip.bookings))throw Error('旅行情報の応答形式が不正です');receiptFiles.clear();api=candidate;items=r.items;trip=t.trip;todayIndex=null;applyTripNames();session=s;$('key').value='';$('connectForm').hidden=true;$('logout').hidden=false;$('refresh').hidden=false;$('restoreSession').hidden=true;lastAttempt=Date.now();
  $('modeNotice').textContent='専用GASに接続中。認証された旅行情報と支出を表示しています。';reset();renderTrip();render();$('connectionStatus').textContent=message;document.body.dataset.connected='true';if(location.hash==='#connect'&&returnRoute){location.hash=returnRoute;returnRoute='';}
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
function disconnect(message='ログアウトしました'){if($('expenseSuccess').open)$('expenseSuccess').close();clearTimeout(expiryTimer);session=null;clearSession();api=null;receiptFiles.clear();document.body.dataset.connected='false';items=[];trip=emptyTrip;todayIndex=null;applyTripNames();$('guideQuery').value='';$('assistantQuestion').value='';$('assistantOutput').replaceChildren();$('assistantOutput').hidden=true;$('endpoint').value=ENDPOINT;$('refresh').hidden=true;$('refreshStatus').textContent='';$('key').value='';$('connectForm').hidden=false;$('logout').hidden=true;$('restoreSession').hidden=true;$('modeNotice').textContent='一般の旅行ガイドを表示中。実際の旅行日程・予約・支出は接続後に表示します。未接続の支出入力は試験用です。';reset();render();renderTrip();$('status').textContent='';$('connectionStatus').textContent=message;}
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
$('mode').onchange=syncMode;$('cancel').onclick=()=>{if(!busy&&!pending)reset();else if(pending)$('status').textContent='保存結果が不明です。同じ明細で再試行してください。';};
for(const c of CATS)$('category').append(node('option',c));
function applyNames(){for(const [i,k] of ['A','B','C'].entries()){$('payer').options[i].textContent=names[i];$('payerChoice'+i).textContent=names[i];$('shareLabel'+k).textContent=names[i]+'の負担';}}
$('saveNames').onclick=()=>{if(busy||api&&hasServerNames(trip))return;names=displayNames(['nameA','nameB','nameC'].map(id=>$(id).value));const ok=writeNames(names);applyNames();render();$('nameStatus').textContent=ok?'この端末に表示名を保存しました':'端末に保存できません。今回はこの画面のみです';};
$('clearNames').onclick=()=>{if(api&&hasServerNames(trip))return;clearNames();names=[...PEOPLE];for(const id of ['nameA','nameB','nameC'])$(id).value='';applyNames();render();$('nameStatus').textContent='保存した表示名を消去しました';};
for(const [i,id] of ['nameA','nameB','nameC'].entries())$(id).value=names[i]===PEOPLE[i]?'':names[i];applyNames();
const cityBounds={'ローマ':[12.44,41.87,12.53,41.92],'ナポリ':[14.22,40.82,14.29,40.88],'アマルフィ':[14.45,40.60,14.65,40.66],'ティボリ':[12.75,41.94,12.82,41.98]};
function renderCityMaps(){for(const [city,spots] of Object.entries(CITY_SPOTS)){const d=node('details','');d.className='guideCard';d.append(node('summary',city+'の地図・スポット（'+spots.length+'件）'));const canvas=node('div','');canvas.className='cityMapCanvas';d.append(canvas);d.addEventListener('toggle',()=>{if(!d.open||canvas.firstChild)return;const frame=document.createElement('iframe');frame.title=city+'の道路地図';frame.loading='lazy';frame.referrerPolicy='no-referrer';frame.src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(cityBounds[city].join(','))+'&layer=mapnik';canvas.append(frame);});for(const [i,spot] of spots.entries()){const l=node('a',(i+1)+'. '+spot+' ↗');l.className='guideLink citySpot';l.href=cityMapURL(city,spot);l.target='_blank';l.rel='noopener noreferrer';d.append(l);}$('todayCityMaps').append(d);}}
renderCityMaps();
function guideRecords(){const rows=[];for(const id of ['summary','flights','rail','hotels','booking','days','basics','culture','facilities','restaurants','souvenirs','packing','tour-included']){const section=$(id);const heading=section.querySelector('h2')?.textContent||id;const entries=[...section.querySelectorAll(id==='souvenirs'?'.souvenirItem':id==='packing'?'.packingGroup':'details')].filter(el=>id==='souvenirs'||id==='packing'||!el.parentElement.closest('details'));if(!entries.length)rows.push({title:heading,text:section.textContent,id});else{for(const el of entries)rows.push({title:el.querySelector('b,summary,strong')?.textContent||heading,text:el.textContent,id});if(['hotels','summary','basics'].includes(id))rows.push({title:heading,text:section.textContent,id});}}return rows;}
function runGuideSearch(){const q=$('guideQuery').value;const result=$('guideSearchResults');result.replaceChildren();if(!q.trim()){result.append(node('p','検索語を入力してください。'));return;}const found=searchGuide(q,guideRecords());if(!found.length){result.append(node('p','該当する掲載情報がありません。別のキーワードをお試しください。'));return;}for(const r of found){const row=node('div','');row.className='entry';const link=node('a',r.title);link.href='#'+r.id;link.className='guideLink';const excerpt=r.text.replace(/\s+/g,' ').trim().slice(0,180);row.append(link,node('p',excerpt));result.append(row);}}
$('guideSearchForm').onsubmit=e=>{e.preventDefault();runGuideSearch();};for(const b of document.querySelectorAll('.guideQuick'))b.onclick=()=>{$('guideQuery').value=b.dataset.query;runGuideSearch();};
$('assistantForm').onsubmit=e=>{e.preventDefault();const q=$('assistantQuestion').value.trim();if(!q)return;const out=$('assistantOutput');out.hidden=false;out.replaceChildren();const ans=api&&/予約(?:金額|費用|総額)|旅行代金/.test(q)?{answer:'確認できた予約金額の小計は '+costLabel(bookingCosts(trip.bookings))+' です。支払い状況と未確認分は一覧を確認してください。',sources:[{title:'旅行契約・支払い',id:'booking'}]}:guideAnswer(q,{authenticated:!!api,days:api?trip.days:[],bookings:api?trip.bookings:[],records:guideRecords(),today:nowDate()});out.append(node('p',ans.answer));for(const r of ans.sources){const link=node('a',r.title);link.href='#'+r.id;link.className='guideLink';out.append(link);} };
$('assistantClear').onclick=()=>{$('assistantQuestion').value='';$('assistantOutput').replaceChildren();$('assistantOutput').hidden=true;};
const checked=loadPacking();
const packingInputs=[];
for(const [group,names] of Object.entries(PACKING_GROUPS)){
  const det=node('details','');det.className='packingGroup';const title=node('summary',group+' '),count=node('span',''),itemsBox=node('div','');count.className='packingGroupCount';itemsBox.className='packingItems';title.append(count);det.append(title,itemsBox);
  for(const name of names){const k=group+':'+name;const el=node('label','');el.className='check';const ch=node('input','');ch.type='checkbox';ch.dataset.packingKey=k;ch.checked=checked.has(k);ch.addEventListener('change',()=>{if(ch.checked)checked.add(k);else checked.delete(k);$('packingSaveNote').textContent=savePacking(checked)?'この端末・ブラウザに保存済み。':'保存できません。チェックはこの画面のみ有効です。';packingCount();});el.append(ch,document.createTextNode(name));itemsBox.append(el);packingInputs.push(ch);}
  $('packingList').append(det);
}
function packingCount(){for(const g of document.querySelectorAll('.packingGroup'))g.querySelector('.packingGroupCount').textContent=g.querySelectorAll('input:checked').length+' / '+g.querySelectorAll('input').length;$('packingCount').textContent=packingInputs.filter(ch=>ch.checked).length+' / '+packingInputs.length+' 件 準備済み';}
packingCount();
window.addEventListener('storage',e=>{if(e.key!==PACKING_KEY&&e.key!==null)return;checked.clear();for(const key of loadPacking())checked.add(key);for(const b of packingInputs)b.checked=checked.has(b.dataset.packingKey);packingCount();});

{
function el(id){return document.getElementById(id)}
function all(sel,root){return Array.from((root||document).querySelectorAll(sel))}
function safely(fn){try{fn()}catch(error){console.error('Travel guide feature error:',error)}}

safely(function(){
 const budgetDefs=[['食事・飲み物',0,0,3000,10],['有料観光・ツアー',0,0,2000,10],['お土産',0,0,2000,10],['交通・チップ・税・予備費',0,0,2000,10]];
 const sliders=el('sliders');if(!sliders)return;
 const rate=el('budgetRate');
 const formatAmount=v=>Number(v).toLocaleString('ja-JP')+' EUR';
 function update(){const total=all('input',sliders).reduce((sum,x)=>sum+Number(x.value),0);
 el('budgetEUR').textContent=formatAmount(total);
 el('budgetJPY').textContent=rate.value&&rate.checkValidity()?'約'+Math.round(total*Number(rate.value)).toLocaleString('ja-JP')+'円':'円換算レートを入力';
 }
 rate.addEventListener('input',update);
 budgetDefs.forEach(function(d){
  const w=document.createElement('div');w.className='budgetctrl';
  w.innerHTML='<div class="sliderline"><span>'+d[0]+'</span><b>'+formatAmount(d[1])+'</b></div><input class="range" type="range" min="'+d[2]+'" max="'+d[3]+'" value="'+d[1]+'" step="'+d[4]+'" aria-label="'+d[0]+'">';
  sliders.appendChild(w);w.querySelector('input').addEventListener('input',function(e){w.querySelector('b').textContent=formatAmount(e.target.value);update();});
 });update();
});

safely(function(){
 const tasks=['航空券の時刻・座席・手荷物を確認','宿の入室方法・荷物預かりを確認','鉄道のチケット・座席を確認','ツアー集合場所・観光施設の予約を確認','eSIM・オフライン地図・海外カード設定を準備','旅行保険・パスポート・搭乗書類を確認','防寒・雨具・歩きやすい靴を準備'];
 let done=[];try{const saved=readChecks();if(Array.isArray(saved))done=saved.filter(Number.isInteger)}catch{}
 const box=el('checks');if(!box)return;
 const savedNote=document.createElement('p');savedNote.className='muted';savedNote.id='checkSaveStatus';savedNote.setAttribute('role','status');savedNote.style.fontSize='12px';box.after(savedNote);
 function update(){const n=all('input:checked',box).length;el('progressText').textContent=n+' / '+tasks.length+' 完了';el('progressBar').style.width=100*n/tasks.length+'%';try{writeChecks(all('input',box).flatMap(function(x,i){return x.checked?[i]:[]}));savedNote.textContent='この端末・ブラウザに保存済み。再読み込みしても保持されます。'}catch(e){savedNote.textContent='このブラウザでは保存できません。通常モードで開き直してください。'}}
 tasks.forEach(function(t,i){const label=document.createElement('label');label.className='check';const input=document.createElement('input');input.type='checkbox';input.checked=done.includes(i);input.addEventListener('change',update);const span=document.createElement('span');span.textContent=t;label.append(input,span);box.append(label);});update();
});

safely(function(){
 const btn=el('dark');if(!btn)return;
 function update(d){document.body.classList.toggle('dark',d);btn.textContent=d?'☀ 配色':'☾ 配色';try{writeTheme(d)}catch(e){}}
 let dark=false;try{dark=readTheme()}catch(e){}update(dark);
 btn.addEventListener('click',function(){update(!document.body.classList.contains('dark'))});
});

safely(function(){
 const button=el('cultureToggle'),content=el('cultureContent');
 if(!button||!content)return;
 function setOpen(open){content.hidden=!open;button.setAttribute('aria-expanded',String(open));button.textContent=open?'閉じる':'開く';}
 button.hidden=true;setOpen(true);
 button.addEventListener('click',function(){setOpen(content.hidden)});
});


safely(function(){
 const accordions=all('#souvenirAccordions details.souvenirAccordion');
 const filters=all('.cityFilter');
 const expand=el('souvenirExpand'), collapse=el('souvenirCollapse');
 let selected='すべて';
 function toggleAll(open){accordions.forEach(function(d){d.open=open});}
 function applyFilter(city){
   selected=city;
   let total=0;
   accordions.forEach(function(d){
     let count=0;
     all('.souvenirRow',d).forEach(function(row){
       const origin=row.getAttribute('data-city')||'全都市';
       const isMatch=city==='すべて'||origin==='全都市'||origin.split(/[、,\/]/).some(x=>x.trim()===city);
       row.hidden=!isMatch;
       if(isMatch){count++;total++;}
     });
     d.hidden=count===0;
     const badge=d.querySelector('.souvenirAccCount');if(badge)badge.textContent=count+'種類';
   });
   filters.forEach(function(b){const active=b.dataset.city===city;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
   const count=el('souvenirCount');if(count)count.textContent=(city==='すべて'?'全都市':city)+'：'+total+'種類を表示中';
 }
 // Direct listeners plus named functions; no reliance on event delegation in file previews.
 if(expand)expand.addEventListener('click',function(e){e.preventDefault();toggleAll(true)});
 if(collapse)collapse.addEventListener('click',function(e){e.preventDefault();toggleAll(false)});
 filters.forEach(function(btn){btn.addEventListener('click',function(e){e.preventDefault();applyFilter(btn.dataset.city)})});
 applyFilter('すべて');
});


}
// Private draft in memory only; no server writes or persistent browser storage.
let journalDrafts=new Map(),journalKey=null;
const album=setupAlbum($,d=>{$('journalDate').value=d;loadJournal();});
function keepDraft(){
 if(!api||!journalKey)return;
 const events=$('journalEvents').value,memo=$('journalMemo').value;
 if(events||memo||journalDrafts.has(journalKey))journalDrafts.set(journalKey,{events,memo});
}
$('journalEvents').oninput=keepDraft;$('journalMemo').oninput=keepDraft;
$('journalBundle').onclick=async()=>{
 const candidate=api;if(!candidate)return;
 const entries=[...journalDrafts].map(([k,v])=>{const [date,id]=k.split('|');return {date,person:names[Number(id)],...v};});
 try{
 const photos=await album.pack();if(candidate!==api)return;
 if(!photos.length&&!entries.length)throw Error('日記または写真を追加してください。');
 const blob=new Blob([JSON.stringify({format:'italy-journal-v1',entries,photos})],{type:'application/json'});
 if(blob.size>32000000)throw Error('ファイルが大きすぎます。');
 const link=node('a','');link.href=URL.createObjectURL(blob);link.download='italy-memories.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 $('journalStatus').textContent='日記'+entries.length+'件・写真'+photos.length+'枚の保存を開始しました。';
 }catch(e){if(candidate===api)$('journalStatus').textContent=e.message;}
};
$('journalImport').onchange=async e=>{
 const input=e.target,file=input.files[0],candidate=api;input.value='';
 if(!candidate||!file)return;
 try{
  if(file.size>32000000)throw Error('32MB以内のファイルを選んでください。');
  const content=await file.text();if(api!==candidate)return;
  const data=JSON.parse(content),bundle=data?.format==='italy-journal-v1',entries=bundle?data.entries:data;
  const add=bundle&&Array.isArray(entries)&&!entries.length?new Map():importJournal(entries,calendarDays(trip.days).map(d=>d.date),names,journalDrafts);
  if(bundle){
   if(!add.size&&!data.photos?.length)throw Error('読み込む記録がありません。');
   $('journalForm').inert=true;
   try{await album.unpack(data.photos,names);}finally{$('journalForm').inert=false;}
   if(candidate!==api)return;
  }
  for(const [key,value] of add)journalDrafts.set(key,value);
  journalKey=add.keys().next().value||journalKey;renderJournal();$('journalStatus').textContent=!bundle?add.size+'件をこの画面に読み込みました。':'日記'+add.size+'件・写真'+(bundle?data.photos.length:0)+'枚を読み込みました。';
 }catch(err){if(api===candidate)$('journalStatus').textContent=err instanceof SyntaxError?'日記のJSON形式を確認してください。':err.message;}
};
function renderJournal(){
 const select=$('journalDate'),person=$('journalPerson');select.replaceChildren();person.replaceChildren();
 $('journalContent').hidden=!api;$('journalAuth').hidden=!!api;$('journalForm').hidden=!api;
 if(!api){album.reset();$('journalImport').value='';journalDrafts.clear();journalKey=null;$('journalEvents').value='';$('journalMemo').value='';$('journalStatus').textContent='';return;}
 const days=calendarDays(trip.days);for(const d of days){const o=node('option',d.date+' '+d.title);o.value=d.date;select.append(o);}
 for(const [i,n] of names.entries()){const o=node('option',n);o.value=String(i);person.append(o);}
 album.setDays(days,names);if(journalKey){const [date,id]=journalKey.split('|');if(days.some(d=>d.date===date))select.value=date;person.value=id;}
 loadJournal();
}
function loadJournal(){const date=$('journalDate').value;album.selectDay(date,trip.days.find(d=>d.date===date)?.title);journalKey=$('journalDate').value+'|'+$('journalPerson').value;const d=journalDrafts.get(journalKey)||{};$('journalEvents').value=d.events||'';$('journalMemo').value=d.memo||'';$('journalStatus').textContent='';}
$('journalDate').onchange=loadJournal;$('journalPerson').onchange=loadJournal;
$('journalForm').onsubmit=e=>{e.preventDefault();if(!api||!$('journalDate').value)return;journalDrafts.set(journalKey,{events:$('journalEvents').value,memo:$('journalMemo').value});$('journalStatus').textContent='この画面の下書きに保存しました。閉じる前にファイル保存してください。';};
$('journalExport').onclick=()=>{if(!api||!journalDrafts.size){$('journalStatus').textContent='先に下書きを保存してください。';return;}const data=[...journalDrafts].map(([k,v])=>{const [date,id]=k.split('|');return {date,person:names[Number(id)],...v};});const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=node('a','');link.href=url;link.download='italy-journal.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

reset();renderTrip();render();weather();setInterval(clock,30000);setInterval(weather,900000);restore();
if('serviceWorker' in navigator){let hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadController){hadController=true;return;}$('versionNotice').textContent='更新版が利用できます。次回起動時に反映します。接続中は自動再読み込みしません。';});navigator.serviceWorker.register('./sw.js').then(r=>{const update=()=>r.update().catch(()=>{});window.addEventListener('focus',update);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});}).catch(()=>{});}
