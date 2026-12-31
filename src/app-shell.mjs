// Italy adaptation of the owner's Morocco application shell. No Morocco data or endpoints.
export const TABS=[['house','ホーム','home'],['calendar','日程','itinerary'],['ticket','予約','reservations'],['wallet','支出','register'],['chat','AI','guideSearch']];
const paths={house:'M3 10 12 3 21 10v10H15v-6H9v6H3Z',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16',ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14',wallet:'M3 5h17v15H3z M15 10h6v6h-6z',chat:'M3 4h18v13H9l-6 4z',plane:'M2 12l20-8-7 18-4-8z M11 14l11-10',bed:'M3 5v15 M21 11v9 M3 16h18 M6 11h12q3 0 3 5H3',train:'M6 3h12v14H6z M6 10h12 M8 17l-3 4 M16 17l3 4',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',tour:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15 M11 10h2',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 10v6 M12 7v.1',checklist:'M8 3h12v18H4V7h4 M8 3h6v4H8z M7 12l2 2 3-4 M13 13h4 M7 17h10',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',printer:'M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z M17 12h1',bag:'M5 7h14l2 14H3z M8 7V5a4 4 0 0 1 8 0v2',building:'M3 8l9-5 9 5z M5 10v8 M10 10v8 M15 10v8 M20 10v8 M3 21h18'};
const bookTiles=[['plane','航空券','flights'],['bed','ホテル','hotels'],['train','鉄道','rail'],['lock','予約・支払い','booking'],['tour','ツアー','tour-included']];
export const routeState=(hash,sectionIds=[])=>{
 const id=String(hash||'').replace(/^#/,'')||'home';
 const nested=/^travel-day-\d+$/.test(id)?'days':null;
 if(id==='home')return {id,sections:['today','appHome'],active:'home'};
 if(id==='itinerary')return {id,sections:['schedule','summary','days'],active:'itinerary'};
 if(id==='reservations')return {id,sections:['appReservations'],active:'reservations'};
 if(id==='register'||id==='overview'||id==='expense')return {id,sections:['expense'],active:'register'};
 if(id==='rail')return {id,sections:['rail'],active:'reservations'};
 if(id==='travelBot')return {id,sections:['guideSearch'],active:'guideSearch'};
 const s=nested||id;
 if(sectionIds.includes(s))return {id,sections:[s],active:['schedule','days','summary'].includes(s)?'itinerary':['flights','hotels','booking','tour-included'].includes(s)?'reservations':s==='guideSearch'?'guideSearch':'home'};
 return {id:'home',sections:['today','appHome'],active:'home'};
};
function setup(){
 const $=id=>document.getElementById(id),page=document.querySelector('main.page'),hero=document.querySelector('body>.hero');
 if(!page||!hero)return;
 const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
 const tile=([n,l,h])=>'<a class="appTile" href="#'+h+'">'+icon(n)+'<span>'+l+'</span></a>';
 const tiles=items=>'<div class="appTiles">'+items.map(tile).join('')+'</div>';
 const create=(id,html)=>{const e=document.createElement('section');e.id=id;e.innerHTML=html;page.append(e);return e;};
 const home=create('appHome','<h3>旅程・予約</h3>'+tiles([...bookTiles.slice(0,3),['calendar','日程','itinerary'],...bookTiles.slice(3)])+'<h3>旅行サポート</h3>'+tiles([['info','現地情報','basics'],['checklist','持ち物','packing'],['map','周遊マップ','summary'],['chat','ガイド検索','guideSearch'],['wallet','支出管理','register'],['printer','印刷','print-guide']])+'<h3>観光・グルメ</h3><div class="appPhotoGrid" id="homePhotoGrid"></div><details class="homeUtilities"><summary>アプリ設定</summary>'+tiles([['lock','接続・ログアウト','connect']])+'</details>');
 const grid=$('homePhotoGrid');
 // Reuse existing sourced Italy images; preserve credits and avoid misrepresenting reference photos.
 for(const [label,sub,id,sourceId,n,index] of [['レストラン','都市別のおすすめ店','restaurants','restaurants','food',0],['観光施設','営業時間・料金・地図','facilities','facilities','building',0],['お土産','商品一覧・相場','souvenirs',null,'bag',0],['歴史・文化','旅を深く楽しむ知識','culture','facilities','building',1]]){
  const card=document.createElement('div');card.className='appPhoto';const link=document.createElement('a');link.href='#'+id;
  if(sourceId){const orig=$(sourceId).querySelectorAll('img')[index];if(orig){const im=orig.cloneNode();im.removeAttribute('id');im.loading='lazy';link.append(im);const original=orig.closest('details');const credit=original?.querySelector('a[href*="commons.wikimedia.org/wiki/File:"]');if(credit){const a=credit.cloneNode(true);a.className='appPhotoCredit';a.textContent='写真・出典：'+credit.textContent;card.append(link,a);}}}
  if(!link.querySelector('img')){const ph=document.createElement('div');ph.className='tileIllustration';ph.innerHTML=icon(n==='food'?'ticket':n);link.append(ph);}
  const span=document.createElement('span');span.textContent=label;const small=document.createElement('small');small.textContent=sub;span.append(small);link.append(span);if(!card.contains(link))card.prepend(link);grid.append(card);
 }
 create('appReservations','<h2>予約・チケット</h2><p class="muted">航空券・ホテル・鉄道・予約・ツアー情報</p>'+tiles(bookTiles));
 const sections=Array.from(page.querySelectorAll(':scope > section')),ids=sections.map(s=>s.id);
 const top=$('topHeader').querySelector('.wrap');const subnav=document.createElement('nav');subnav.className='appSectionNav';subnav.setAttribute('aria-label','ページ内メニュー');top.after(subnav);
 const bottom=document.createElement('nav');bottom.className='appBottom';bottom.setAttribute('aria-label','主要メニュー');bottom.innerHTML='<div class="appBottomInner">'+TABS.map(([n,l,h])=>'<a href="#'+h+'">'+icon(n)+'<span>'+l+'</span></a>').join('')+'</div>';document.body.append(bottom);
 // Add city section anchors and original-style section navigation.
 const cityMenus={};for(const id of ['restaurants','facilities']){cityMenus[id]=Array.from($(id).querySelectorAll(':scope > .panel > h3')).filter(h=>h.textContent!=='食べたい料理').map((h,i)=>{h.id=id+'-city-'+i;return [h.textContent,h.id];});}
 const expense=$('expense'),register=$('expenseForm').closest('.panel'),settings=$('participantSettings'),overviewPanels=[...expense.querySelectorAll(':scope > .panel')].filter(e=>e!==register&&e!==settings);
 for(const s of sections){if(['today','appHome','appReservations'].includes(s.id))continue;const a=document.createElement('a');a.href='#home';a.className='appBack';a.textContent='‹ ホームに戻る';s.prepend(a);const h=s.querySelector(':scope > h2');if(h){const head=document.createElement('div');head.className='sectHead';h.before(head);head.append(h);}}
 const menuFor=r=>r.id==='itinerary'?[['カレンダー','schedule'],['旅のサマリ','summary'],['各日の詳細','days']]:r.active==='register'?[['支出登録','register'],['支出確認・精算','overview']]:cityMenus[r.id]||[];
 function route(){
  const r=routeState(location.hash,ids);const homePage=r.id==='home';
  for(const s of sections)s.hidden=!r.sections.includes(s.id);
  // Home Today then tile groups; itinerary in Morocco order.
  if(homePage){page.append($('today'),home);}
  if(r.id==='itinerary')page.append($('schedule'),$('summary'),$('days'));
  hero.hidden=!homePage;$('modeNotice').hidden=!homePage&&r.id!=='connect';
  const overview=r.id==='overview';register.hidden=overview;settings.hidden=overview||settings.dataset.locked==='true';overviewPanels.forEach(p=>p.hidden=!overview);
  // Show original navigation grouping; rail shares existing real booking list, never fabricate a ticket.
  const menu=menuFor(r);subnav.hidden=!menu.length;subnav.replaceChildren();
  for(const [label,target] of menu){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.jump=target;if(r.id===target||(r.id==='expense'&&target==='register'))b.setAttribute('aria-current','location');b.onclick=()=>{if(r.active==='register'){location.hash=target;return;}const el=$(target);if(el){el.scrollIntoView({block:'start'});for(const n of subnav.children)n.removeAttribute('aria-current');b.setAttribute('aria-current','location');}};subnav.append(b);}
  for(const a of bottom.querySelectorAll('a')){if(a.hash==='#'+r.active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  if(/^travel-day-\d+$/.test(r.id)){const d=$(r.id);if(d){d.open=true;requestAnimationFrame(()=>d.scrollIntoView({block:'start'}));}}
  else window.scrollTo(0,0);
 }
 document.body.classList.add('appShell');window.addEventListener('hashchange',route);
 // Print guide only, not spend records, credentials, or assistant queries.
 let printState=null;
 function beforePrint(){if(printState)return;printState=sections.map(s=>[s,s.hidden]);for(const s of sections)s.hidden=['expense','connect','guideSearch','appHome','appReservations'].includes(s.id);document.body.classList.add('printGuide');}
 function afterPrint(){if(!printState)return;for(const [s,hidden] of printState)s.hidden=hidden;printState=null;document.body.classList.remove('printGuide');}
 window.addEventListener('beforeprint',beforePrint);window.addEventListener('afterprint',afterPrint);
 home.addEventListener('click',e=>{if(e.target.closest('[href="#print-guide"]')){e.preventDefault();window.print();}});
 route();
}
if(typeof document!=='undefined')setup();
