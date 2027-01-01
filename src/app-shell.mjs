export const TABS=[['house','ホーム','home'],['calendar','日程','itinerary'],['ticket','予約','reservations'],['wallet','支出','register'],['chat','AI','guideSearch']];
export const routeState=(hash,sectionIds=[])=>{
 const id=String(hash||'').replace(/^#/,'')||'home';
 const nested=/^travel-day-\d+$/.test(id)?'days':null;
 if(id==='home'||id==='today')return {id:'home',sections:['today','appHome'],active:'home'};
 if(id==='itinerary')return {id,sections:['schedule','summary','days'],active:'itinerary'};
 if(id==='reservations')return {id,sections:['appReservations'],active:'reservations'};
 if(id==='register'||id==='overview'||id==='expense')return {id,sections:['expense'],active:'register'};
 if(id==='rail')return {id,sections:['rail'],active:'reservations'};
 if(id==='travelBot')return {id,sections:['guideSearch'],active:'guideSearch'};
 const s=nested||id;
 if(sectionIds.includes(s))return {id,sections:[s],active:['schedule','days','summary'].includes(s)?'itinerary':['flights','hotels','booking','tour-included'].includes(s)?'reservations':s==='guideSearch'?'guideSearch':'home'};
 return {id:'home',sections:['today','appHome'],active:'home'};
};
function setup(){'use strict';
const page=document.querySelector('main.page'),hero=document.querySelector('body>.hero');if(!page||!hero)return;
const sections=[...page.querySelectorAll(':scope > section')],byId=id=>document.getElementById(id);
const paths={journal:'M12 5v16 M12 5C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 1z',printer:'M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z M17 12h1',checklist:'M8 3h12v18H4V7h4 M8 3h6v4H8z M7 12l2 2 3-4 M13 13h4 M7 17h10',tour:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15 M11 10h2',house:'M3 10 12 3 21 10v10H15v-6H9v6H3Z',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16',ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14',wallet:'M3 5h17v15H3z M15 10h6v6h-6z',chat:'M3 4h18v13H9l-6 4z',plane:'M2 12l20-8-7 18-4-8z M11 14l11-10',bed:'M3 5v15 M21 11v9 M3 16h18 M6 11h12q3 0 3 5H3',train:'M6 3h12v14H6z M6 10h12 M8 17l-3 4 M16 17l3 4',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',list:'M4 5h2 M9 5h11 M4 12h2 M9 12h11 M4 19h2 M9 19h11',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 10v6 M12 7v.1',bag:'M5 7h14l2 14H3z M8 7V5a4 4 0 0 1 8 0v2',food:'M5 3v7q3 3 6 0V3 M8 3v18 M18 3v18 M18 3q-5 4-4 9h4',building:'M3 8l9-5 9 5z M5 10v8 M10 10v8 M15 10v8 M20 10v8 M3 21h18',pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13z M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6'};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
const tile=(n,label,href)=>'<a class="appTile" href="'+href+'">'+icon(n)+'<span>'+label+'</span></a>';
const tiles=(items)=>'<div class="appTiles">'+items.map(x=>tile(...x)).join('')+'</div>';
const create=(id,html)=>{const e=document.createElement('section');e.id=id;e.innerHTML=html;page.prepend(e);return e;};
const $=byId;
const bookingTiles=[['plane','航空券','./booking.html#flights'],['bed','ホテル','#hotels'],['train','鉄道','./booking.html#rail'],['lock','旅行契約・支払い','./booking.html#booking'],['tour','ツアー','#tour-included']];
const home=create('appHome','<h3>旅程・予約</h3>'+tiles([...bookingTiles.slice(0,3),['calendar','日程','#itinerary'],bookingTiles[3],bookingTiles[4]])+'<h3>旅行サポート</h3>'+tiles([['info','現地情報','#basics'],['checklist','持ち物','#packing'],['map','周遊マップ','#summary'],['journal','ダイアリー','./journal.html#journal'],['wallet','支出管理','./expenses.html#register'],['printer','印刷','#print-guide']])+'<h3>観光・グルメ</h3><div class="appPhotoGrid" id="homePhotoGrid"></div>');
home.prepend(byId('todayCard'));const credits=document.createElement('details');credits.className='appImageCredits';credits.innerHTML='<summary>画像情報</summary><ul></ul>';home.append(credits);
 const grid=$('homePhotoGrid');
 // Reuse existing sourced Italy images; preserve credits and avoid misrepresenting reference photos.
 for(const [label,sub,id,sourceId,n,index] of [['レストラン','都市別のおすすめ店','restaurants','restaurants','food',0],['観光施設','営業時間・料金・地図','facilities','facilities','building',0],['お土産','商品一覧・相場','souvenirs','souvenirs','bag',0],['歴史・文化','旅を深く楽しむ知識','culture','facilities','building',1]]){
  const card=document.createElement('div');card.className='appPhoto';const link=document.createElement('a');link.href='#'+id;
  if(sourceId){const orig=$(sourceId).querySelectorAll('img')[index];if(orig){const im=orig.cloneNode();im.removeAttribute('id');im.removeAttribute('class');im.removeAttribute('width');im.removeAttribute('height');im.loading='lazy';link.append(im);const original=orig.closest('details,article');const credit=original?.querySelector('a[href*="commons.wikimedia.org/wiki/File:"]');if(credit){const a=credit.cloneNode(true);a.className='appPhotoCredit';a.textContent='写真・出典：'+credit.textContent;const li=document.createElement('li');li.append(a);credits.querySelector('ul').append(li);}}}
  if(!link.querySelector('img')){const ph=document.createElement('div');ph.className='tileIllustration';ph.innerHTML=icon(n==='food'?'ticket':n);link.append(ph);}
  const span=document.createElement('span');span.textContent=label;const small=document.createElement('small');small.textContent=sub;span.append(small);link.append(span);if(!card.contains(link))card.prepend(link);grid.append(card);
 }
const reservations=create('appReservations','<h2>予約・チケット</h2><p class="muted">航空券・ホテル・鉄道・契約・ツアー情報</p>'+tiles(bookingTiles));
const schedule=create('appSchedule','<h2>日程</h2>'+tiles([['calendar','カレンダー','#schedule'],['list','日別詳細','#days'],['map','周遊マップ','#summary']]));
const subnav=document.createElement('nav');subnav.className='appSectionNav';subnav.hidden=true;subnav.setAttribute('aria-label','ページ内メニュー');document.querySelector('#topHeader .wrap').append(subnav);
const cityMenus={};for(const id of ['restaurants','facilities']){cityMenus[id]=Array.from(byId(id).querySelectorAll(':scope > .guidePanel > .guideCity > h3')).filter(h=>h.textContent!=='食べたい料理').map((h,i)=>{h.id=id+'-city-'+i;return [h.textContent,h.id];});}
function menuFor(id){if(['itinerary','schedule','days','summary'].includes(id))return [['カレンダー','schedule'],['旅のサマリ','summary'],['滞在日程','trip-timeline'],['各日の詳細','days']];if(['register','overview','expense'].includes(id))return [['支出登録','register'],['支出確認・精算','overview']];return cityMenus[id]||[];}
let activeRoute='home';const indicator=document.createElement('div');indicator.className='appPosition';indicator.hidden=true;subnav.after(indicator);
function updatePosition(){const buttons=[...subnav.querySelectorAll('[data-jump]')];if(!buttons.length||subnav.hidden){indicator.hidden=true;return;}const line=document.getElementById('topHeader').getBoundingClientRect().bottom+24;const visible=buttons.filter(b=>{const el=byId(b.dataset.jump);return el&&el.getClientRects().length;});if(!visible.length)return;let selected=visible[0];for(const b of visible){if(byId(b.dataset.jump).getBoundingClientRect().top<=line)selected=b;}if(window.scrollY>0&&window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)selected=visible[visible.length-1];for(const b of buttons){if(b===selected)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');}indicator.hidden=false;const label=selected.textContent;const next='● いま見ている場所： '+label;if(indicator.textContent!==next){indicator.textContent=next;subnav.scrollTo({left:Math.max(0,selected.offsetLeft-subnav.offsetLeft-subnav.clientWidth/2+selected.clientWidth/2),behavior:'smooth'});}}
let navPending=false;function queuePosition(){if(!navPending){navPending=true;requestAnimationFrame(()=>{navPending=false;updatePosition();});}}window.addEventListener('scroll',queuePosition,{passive:true});window.addEventListener('resize',queuePosition);
function jump(id){const el=byId(id);if(el)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
subnav.addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;const id=b.dataset.jump;if(['register','overview'].includes(id)){location.hash=id;return;}if(['schedule','summary','trip-timeline','days'].includes(id)&&activeRoute!=='itinerary'){history.pushState(null,'','#itinerary');route();}requestAnimationFrame(()=>jump(id));});
const bottom=document.createElement('nav');bottom.className='appBottom';bottom.setAttribute('aria-label','主要メニュー');bottom.innerHTML='<div class="appBottomInner">'+[['house','ホーム','#home'],['calendar','日程','#itinerary'],['ticket','予約','#reservations'],['wallet','支出','./expenses.html#register'],['chat','AI','#guideSearch']].map(([n,l,h])=>'<a href="'+h+'">'+icon(n)+'<span>'+l+'</span></a>').join('')+'</div>';document.body.append(bottom);
for(const s of sections){if(!s.id||s.id==="today")continue;const a=document.createElement('a');a.href='#home';a.className='appBack';a.textContent='‹ ホームに戻る';s.prepend(a);}
const entries={'expenses.html':'register','journal.html':'journal','login.html':'connect','booking.html':'booking'};
const entry=entries[location.pathname.split('/').pop()];
if(!location.hash&&entry)history.replaceState(null,'','#'+entry);
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');
 if(!a||e.defaultPrevented||a.target||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.origin!==location.origin||!a.hash||!entries[a.getAttribute('href').split('#')[0].replace(/^\.\//,'')])return;
 e.preventDefault();location.hash=a.hash;
});
byId('tabRegister').onclick=()=>location.hash='register';
byId('tabOverview').onclick=()=>location.hash='overview';
byId('reload').onclick=()=>byId('refresh').click();
const settings=byId('participantSettings');
function expenseView(id){
 const overview=id==='overview';
 byId('registerPanel').hidden=overview;
 byId('overviewPanel').hidden=!overview;
 settings.hidden=overview||settings.dataset.locked==='true';
 byId('tabRegister').setAttribute('aria-selected',String(!overview));
 byId('tabOverview').setAttribute('aria-selected',String(overview));
 byId('modeNotice').hidden=id!=='connect';
}
let requestedDay=0;function route(){const r=routeState(location.hash,sections.map(s=>s.id)),id=r.id;activeRoute=id;const menu=menuFor(id);subnav.hidden=!menu.length;subnav.innerHTML=menu.map(([label,target])=>'<button type="button" data-jump="'+target+'">'+label+'</button>').join('');const isHome=id==='home';home.hidden=!isHome;reservations.hidden=id!=='reservations';schedule.hidden=true;hero.hidden=!isHome;const footer=document.querySelector('body>footer');if(footer)footer.hidden=!isHome;for(const s of sections)s.hidden=s.id==='today'||!r.sections.includes(s.id);expenseView(id);if(id==='itinerary'){const group=['schedule','summary','days'].map(byId).filter(Boolean);for(const section of group)page.append(section);}bottom.querySelectorAll('a').forEach(a=>{if(a.hash==='#'+r.active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});indicator.hidden=!menu.length;window.scrollTo(0,0);queuePosition();if(/^travel-day-\d+$/.test(id)){const d=byId(id);if(d){d.open=true;requestAnimationFrame(()=>jump(id));}}}
for(const id of ['flights','hotels','rail','schedule','days','expense','booking']){const banner=document.createElement('div');banner.className='connectionPrompt';banner.innerHTML='<strong>旅行情報に未接続</strong><p>予約・日程・参加者名を表示するには、イタリア専用の接続キーで接続してください。</p><a class="guideLink" href="#connect">接続・復元する ↗</a>';$(id).prepend(banner);}
document.body.classList.add('appShell');window.addEventListener('hashchange',route);route();
let printState=null;function preparePrint(){if(printState)return;const details=[...page.querySelectorAll('details')];printState={details:details.map(d=>[d,d.open]),hidden:[...sections,hero,document.querySelector('body>footer')].filter(Boolean).map(e=>[e,e.hidden])};for(const [d] of printState.details)d.open=true;for(const [e] of printState.hidden)e.hidden=['expense','connect','journal','guideSearch','today','booking','flights','rail','hotels','schedule','days','summary'].includes(e.id);document.body.classList.add('printGuide');}function finishPrint(){if(!printState)return;for(const [d,v] of printState.details)d.open=v;for(const [e,v] of printState.hidden)e.hidden=v;printState=null;document.body.classList.remove('printGuide');}window.addEventListener('beforeprint',preparePrint);window.addEventListener('afterprint',finishPrint);home.addEventListener('click',e=>{if(e.target.closest('a[href="#print-guide"]')){e.preventDefault();preparePrint();requestAnimationFrame(()=>window.print());}});
}
if(typeof document!=='undefined')setup();
