// Browser comparison uses only public guide pages and synthetic authenticated data.
// No real access key, reservations, screenshots or private data in CI.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
const page=await context.newPage();
const errors=[];const layout=async()=>page.evaluate(()=>({viewport:innerWidth,body:document.documentElement.scrollWidth,headings:[...document.querySelectorAll('main.page > section:not([hidden]) h2')].map(x=>x.textContent.trim()),tiles:document.querySelectorAll('main.page > section:not([hidden]) .appTile').length,images:document.querySelectorAll('main.page > section:not([hidden]) img').length}));page.on('pageerror',e=>errors.push(e.message));
const fixture={days:Array.from({length:9},(_,i)=>({date:'2030-01-'+String(i+1).padStart(2,'0'),title:'TEST DAY '+(i+1),detail:'Synthetic itinerary',...(i===0?{participants:['Test A','Test B','Test C']}:{}),events:i===0?[{title:'TEST EVENT',start:'2030-01-01T09:00:00+01:00',end:'2030-01-01T11:00:00+01:00',kind:'tour',status:'confirmed'}]:[]})),bookings:[{title:'宿泊｜TEST HOTEL',detail:'1/1チェックイン〜1/3チェックアウト',hotel:{address:'Synthetic',amenities:'Test',amenityRows:Array.from({length:20},(_,i)=>({label:'TEST AMENITY '+i,value:'確認済'})),reviewPositive:'TEST POSITIVE',reviewNegative:'TEST NEGATIVE',bookingUrl:'https://example.invalid/hotel'}},{title:'鉄道｜TEST TRAIN',detail:'Synthetic train reservation 合計€17.50'}]};
await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'||u.hostname==='127.0.0.1')return route.continue();if(u.hostname==='italy-expenses-api.ts0322.workers.dev'){const body=route.request().postDataJSON();const data=['create','update'].includes(body.action)?{item:{...body.payload,version:(body.payload.version||0)+1}}:body.action==='healthcheck'?{service:'italy-expenses',version:3,sessions:false}:body.action==='trip'?{trip:fixture}:body.action==='list'?{items:[{id:'t1',date:'2030-01-01',payer:2,category:'食事',currency:'JPY',amount:900,shares:[300,300,300]},{id:'t2',date:'2029-12-30',payer:1,category:'交通',currency:'EUR',amount:300,yen:510,shares:[100,100,100]}]}:{};return route.fulfill({json:{ok:true,...data},headers:{'access-control-allow-origin':'*'}});}if(u.hostname==='api.open-meteo.com')return route.fulfill({json:{current:{temperature_2m:15,weather_code:0},daily:{temperature_2m_min:[8],temperature_2m_max:[17]}},headers:{'access-control-allow-origin':'*'}});return route.abort();});
const base='http://127.0.0.1:8765/';
const morocco='http://127.0.0.1:8766/';
try{
 await page.goto(morocco);await page.locator('.appBottom').waitFor();
 const baseline=await page.locator('.appBottom a').allTextContents();
 const shellSnapshot=()=>page.evaluate(()=>({
   tiles:[...document.querySelectorAll('#appHome .appTile')].map(a=>[a.textContent.trim(),a.querySelector('path')?.getAttribute('d')]),
   reservations:[...document.querySelectorAll('#appReservations .appTile')].map(a=>a.textContent.trim()),
   photos:[...document.querySelectorAll('#appHome .appPhoto a > span')].map(a=>a.textContent.trim()),
   parts:['#topHeader > .wrap > .topInner > .topActions .placeLanguageSelect','#appHome > #todayCard > .todayTop','#todayCard .todayCarouselWrap .todayViewport .todayTrack .todaySlide','#todayCard .todayArrow','#appHome > .appTiles','#appHome > .appPhotoGrid > .appPhoto','.appBottomInner > a'].map(s=>document.querySelectorAll(s).length)
 }));
 const supportCounts=()=>page.evaluate(()=>['#sliders input[type=range]','#checks input','#progressBar','#hotel-packing-advice li','#cultureContent'].map(s=>document.querySelectorAll(s).length));
 const structure=()=>page.evaluate(()=>{
 const parts=(root,selector)=>Array.from(root.querySelector(selector).children,e=>e.localName+'.'+e.className);
 const card=document.querySelector('#hotels .hotelAccordion');
 return {closed:!card.open,amenitiesOpen:card.querySelector('.hotelAmenities').open,head:parts(card,'summary'),body:parts(card,'.hotelAccordionBody'),amenities:parts(card,'.hotelAmenities'),reviews:parts(card,'.hotelReviewSummary'),review:parts(card,'.hotelReview.positive'),rows:card.querySelectorAll('.hotelResearchRows>div').length,panels:document.querySelectorAll('#hotels > .panel').length,
  guides:['facilities','restaurants'].map(id=>{const parent=document.getElementById(id);return [parts(parent,'.guideCard>summary'),parent.querySelector('.guideCard').open]}),
  day:parts(document,'#allDays .dayAccordion > summary'),dayStart:document.querySelector('#allDays .dayAccordion .dayAccBody').firstElementChild.className};
 });
 const compareSections=()=>page.evaluate(()=>Object.fromEntries(['summary','flights','hotels','schedule','days','basics','culture','facilities','restaurants','souvenirs','packing','tour-included'].map(id=>[id,[...new Set([...document.querySelectorAll('#'+id+' [class]')].flatMap(e=>Array.from(e.classList)))]])));
 const referenceSections=await compareSections();
 const originalStructure=await structure();
 const originalSupport=await supportCounts();
 const original=await shellSnapshot();assert.equal(original.tiles.length,12);assert.equal(original.photos.length,4);
 const routes=['home','itinerary','reservations','flights','rail','hotels','booking','summary','schedule','days','basics','culture','facilities','restaurants','souvenirs','packing','tour-included','register','overview','guideSearch','journal','connect'];
 const moroccoRoutes=['home','itinerary','reservations','flights','hotels','summary','schedule','days','basics','culture','facilities','restaurants','souvenirs','packing','tour-included','travelBot'];
 for(const id of moroccoRoutes){await page.evaluate(id=>location.hash=id,id);await page.waitForTimeout(100);const visible=await page.locator('main.page > section:visible').count();assert(visible>0,'Morocco route '+id);console.log('BASELINE route '+id+' '+JSON.stringify(await layout()));}
 for(const [file,selector] of [['expenses','#registerPanel'],['booking','#booking'],['journal','#journal'],['login','#connect']]){
   await page.goto(new URL(file+'.html',base).href);await page.locator(selector).waitFor({state:'visible',timeout:6000});
   if(file==='expenses'){await page.locator('#tabOverview').click();await page.locator('#overviewPanel').waitFor();await page.locator('#tabRegister').click();await page.locator('#registerPanel').waitFor();}
 }
 console.log('ENTRY PASS');
 await page.goto(base);await page.locator('.appBottom').waitFor();
 assert.deepEqual(await shellSnapshot(),original,'Original shell, icons, order, dashboard, photo and booking menus');
 console.log('SHELL MATCH 12 home tiles, 5 booking tiles, 4 photos, 5 tabs');
 assert.deepEqual(await supportCounts(),originalSupport);
 await page.evaluate(()=>location.hash='basics');await page.locator('#budgetRate').fill('160');
 await page.locator('#sliders input').first().press('ArrowRight');assert.match(await page.locator('#budgetJPY').textContent(),/1,600/);
 await page.locator('#checks input').first().check();assert.match(await page.locator('#progressText').textContent(),/1 \/ 7/);
 await page.locator('#dark').click();await page.reload();await page.locator('#budgetRate').waitFor();
 assert(await page.locator('body.dark').count());assert(await page.locator('#checks input').first().isChecked());
 await page.locator('#dark').click();await page.evaluate(()=>location.hash='home');
 console.log('SUPPORT MATCH',originalSupport);
 await page.locator('.placeLanguageSelect').selectOption('it');
 assert.match(await page.locator('.hero .pillrow').textContent(),/Roma/);
 await page.locator('.placeLanguageSelect').selectOption('en');
 assert.match(await page.locator('.hero .pillrow').textContent(),/Rome/);
 await page.locator('.placeLanguageSelect').selectOption('ja');
 assert.match(await page.locator('.hero .pillrow').textContent(),/ローマ/);
 assert.deepEqual((await page.locator('.appBottom a').allTextContents()).map(x=>x.trim()),baseline.map(x=>x.trim()),'bottom tab labels');
 await page.locator('#todayWeather .weatherTile').first().waitFor();assert.equal(await page.locator('#todayWeather .weatherTile').count(),3);
 for(const id of routes){await page.evaluate(id=>location.hash=id,id);await page.waitForTimeout(100);assert(await page.locator('main.page > section:visible').count()>0,'Italy route '+id);const size=await layout();assert(size.viewport<=393&&size.body<=393,'Overflow '+id+' '+JSON.stringify(size));console.log('ITALY route '+id+' '+JSON.stringify(await layout()));}
 assert.equal(await page.locator('#facilities .guideCity .guideCards details').count(),19);
 assert.equal(await page.locator('#restaurants .guideCity .guideCards details').count(),11);
 assert.equal(await page.locator('#packing .packingAll .packingGroup input').count(),71);
 assert.equal(await page.locator('#souvenirAccordions .souvenirRow').count(),77);
 assert.equal(await page.locator('.souvenirRow > .souvenirItemInfo + .souvenirItemPrice').count(),77);
 assert.equal(await page.locator('#culture article .cityMini').count(),3);
 assert.equal(await page.locator('#basics .details>div').count(),10);
 await page.evaluate(()=>location.hash='souvenirs');await page.locator('.cityFilter[data-city="ナポリ"]').click();
 const shown=await page.locator('.souvenirRow:not([hidden])').count();assert(shown>0&&shown<77);
 await page.locator('#souvenirCollapse').click();assert.equal(await page.locator('.souvenirAccordion[open]').count(),0);
 await page.locator('.cityFilter[data-city="すべて"]').click();await page.locator('#souvenirExpand').click();assert.equal(await page.locator('.souvenirRow:not([hidden])').count(),77);
 await page.evaluate(()=>location.hash='guideSearch');await page.locator('#assistantQuestion').fill('鉄道の予約');await page.locator('#travelBotSubmit').click();assert.match(await page.locator('#assistantOutput').textContent(),/接続/);await page.locator('#assistantClear').click();
 await page.evaluate(()=>location.hash='connect');
 await page.locator('#key').fill('synthetic-test-key');await page.locator('#connectButton').click();await page.locator('#logout').waitFor();
 await page.evaluate(()=>location.hash='home');await page.locator('#todayDots button').first().waitFor();assert.equal(await page.locator('#todayDots button').count(),9);assert((await page.locator('#todayPlan').textContent()).includes('TEST EVENT'));await page.locator('#todayNext').click();assert.match(await page.locator('#todayDayNumber').textContent(),/DAY 02/);await page.locator('#todayPrev').click();assert.match(await page.locator('#todayDayNumber').textContent(),/DAY 01/);assert(await page.locator('#todayPrev').isDisabled());await page.locator('#todayDots button').first().click();assert((await page.locator('#todayPlan').textContent()).includes('TEST EVENT'));assert((await page.locator('#todayLodging').textContent()).includes('TEST HOTEL'));
 await page.evaluate(()=>location.hash='itinerary');await page.locator('#calendarList .calendarCard').first().waitFor();assert.equal(await page.locator('#stayTimeline li').count(),9);assert.match(await page.locator('#tripSummary').textContent(),/TEST HOTEL 2泊/);assert.equal(await page.locator('#summary .mapbox svg').count(),1);assert.equal(await page.locator('#calendarList .calendarCard').count(),9);assert.equal(await page.locator('#dayList .dayBadge').count(),9);assert((await page.locator('#confirmedTimes').textContent()).includes('TEST EVENT'));assert(await page.locator('#timeline .timeEvent').count()>0);
 await page.locator('[data-timeline-zone="Asia/Tokyo"]').click();assert((await page.locator('#timelineNote').textContent()).includes('日本時間'));
 await page.evaluate(()=>location.hash='rail');await page.locator('#railList').getByText('鉄道｜TEST TRAIN',{exact:true}).waitFor();await page.evaluate(()=>location.hash='register');assert.equal(await page.locator('#payer option').first().textContent(),'Test A');assert(await page.locator('#date').evaluate(el=>el.getBoundingClientRect().width<=el.parentElement.getBoundingClientRect().width+1));await page.locator('#payerChoice2').click();
 assert.equal(await page.locator('#payer').inputValue(),'2');
 await page.locator('#categoryChoices [data-category="交通"]').click();
 await page.locator('input[name=currencyChoice][value=JPY]+span').click();
 assert.equal(await page.locator('#category').inputValue(),'交通');assert.equal(await page.locator('#currency').inputValue(),'JPY');
 await page.evaluate(()=>location.hash='overview');assert.equal(await page.locator('#entries .entryTable th').count(),9);
 assert.equal(await page.locator('#settlementStats').count(),1);
 assert.equal(await page.locator('#settlementStats .settlementTransfer').count(),2);
 assert((await page.locator('#settlementFilterNote').textContent()).includes('絞り込み'));
 await page.locator('#entries .entry').first().getByText('編集',{exact:true}).click();
 await page.locator('#categoryChoices [data-category="食事"][aria-pressed=true]').waitFor({timeout:4000});
 assert.equal(await page.locator('input[name=payerChoice]:checked').inputValue(),'2');await page.locator('#cancel').click();
 assert.equal(await page.locator('input[name=currencyChoice]:checked').inputValue(),'EUR');
 console.log('EXPENSE PICKERS PASS: third payer, category, currency, edit and cancel');
 await page.evaluate(()=>location.hash='journal');await page.locator('#journalForm').waitFor();await page.locator('#journalEvents').fill('Synthetic diary');await page.locator('#journalForm button[type=submit]').click();assert((await page.locator('#journalStatus').textContent()).includes('下書き'));await page.locator('#journalDate').selectOption({index:1});await page.locator('#journalDate').selectOption({index:0});assert.equal(await page.locator('#journalEvents').inputValue(),'Synthetic diary');await page.evaluate(()=>location.hash='hotels');await page.locator('#hotelList details').first().waitFor();assert((await page.locator('#hotelList').textContent()).includes('TEST HOTEL'));const actualSections=await compareSections();
 for(const [id,classes] of Object.entries(referenceSections))console.log('SECTION AUDIT '+id+' '+classes.filter(x=>!actualSections[id].includes(x)).join(','));
 assert.deepEqual(await structure(),originalStructure,'Morocco lodging body, nested amenities, review blocks, guide headings and daily details');
 assert.equal(await page.locator('#hotelList dl dt:visible').count(),0);
 await page.locator('#hotelList .hotelAccordion > summary').first().click();
 assert.equal(await page.locator('#hotelList dl dt:visible').count(),20);
 await page.locator('#hotelList .hotelAmenities > summary').first().click();assert.equal(await page.locator('#hotelList dl dt:visible').count(),0);
 await page.locator('#hotelList .hotelAmenities > summary').first().click();assert.equal(await page.locator('#hotelList dl dt:visible').count(),20);
 console.log('HOTEL STRUCTURE PASS');assert.equal(await page.locator('#hotelList .hotelAccordion').count(),1);assert.equal(await page.locator('#hotelList .hotelReviewGrid').count(),1);assert(await page.locator('#hotelList').getByText('TEST POSITIVE',{exact:true}).isVisible());assert(await page.locator('#hotelList').getByText('TEST NEGATIVE',{exact:true}).isVisible());
 await page.evaluate(()=>location.hash='booking');await page.locator('#bookingCosts').waitFor();
 assert.match(await page.locator('#bookingCosts').textContent(),/17\.50/);
 await page.locator('#bookingCosts button').last().click();assert(await page.locator('#bookingList > details').last().evaluate(x=>x.open));
 await page.evaluate(()=>location.hash='journal');await page.locator('#journalForm').waitFor();
 const file={name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{date:'2030-01-03',person:'Test B',events:'Imported',memo:'ok'}]))};
 await page.locator('#journalImport').setInputFiles(file);await page.getByText('1件をこの画面に読み込みました。').waitFor({timeout:4000});assert.equal(await page.locator('#journalEvents').inputValue(),'Imported');
 await page.locator('#journalImport').setInputFiles(file);await page.locator("#journalStatus").filter({hasText:/上書きせず/}).waitFor({timeout:4000});
 assert.equal(await page.locator('#dates button').count(),9);
 await page.locator('#dates button').first().click();assert.match(await page.locator('#plan').textContent(),/TEST DAY 1/);
 const pixel=await page.locator('#dayTitle').screenshot({type:'png'});
 await page.locator('#files').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:pixel});
 await page.locator('#uploadBtn').click();await page.locator('#dayPhotos img').waitFor({timeout:5000});
 await page.locator('#dayPhotos button').first().click();await page.locator('#comment').fill('Synthetic comment');await page.locator('#saveComment').click();
 await page.locator('[data-tab="album"]').click();assert.equal(await page.locator('#albumPhotos img').count(),1);
 await page.locator('#filterPerson').selectOption({index:3});assert.equal(await page.locator('#albumPhotos img').count(),0);await page.locator('#filterPerson').selectOption({index:0});
 const [archive]=await Promise.all([page.waitForEvent('download',{timeout:6000}),page.locator('#zip').click()]);
 assert.equal(archive.suggestedFilename(),'italy-photos.zip');
 const zipBytes=(await import('node:fs')).readFileSync(await archive.path());assert.equal(zipBytes.readUInt32LE(0),0x04034b50);assert(zipBytes.includes(pixel));assert.equal(zipBytes.readUInt32LE(zipBytes.length-22),0x06054b50);
 console.log('JOURNAL PASS: 9 dates, image viewer, comment, filter, ZIP bytes');
 await page.locator('[data-tab="diary"]').click();
 const [bundleDownload]=await Promise.all([page.waitForEvent('download',{timeout:6000}),page.locator('#journalBundle').click()]);
 const bundleBytes=(await import('node:fs')).readFileSync(await bundleDownload.path());
 const bundleData=JSON.parse(bundleBytes);assert.equal(bundleData.photos[0].comment,'Synthetic comment');
 assert.deepEqual(Buffer.from(bundleData.photos[0].data.split(',')[1],'base64'),pixel);
 const recipient=await context.newPage();await recipient.goto(base+'#connect');
 await recipient.locator('#key').fill('synthetic-test-key');await recipient.locator('#connectButton').click();await recipient.locator('#logout').waitFor();
 await recipient.evaluate(()=>location.hash='journal');await recipient.locator('#journalForm').waitFor();
 const bundleFile={name:'memories.json',mimeType:'application/json',buffer:bundleBytes};
 await recipient.locator('#journalImport').setInputFiles(bundleFile);
 await recipient.locator('#journalStatus').filter({hasText:'写真1枚を読み込みました'}).waitFor({timeout:5000});
 await recipient.locator('#journalDate').selectOption(bundleData.photos[0].date);
 await recipient.locator('#dayPhotos button').first().click();assert.equal(await recipient.locator('#comment').inputValue(),'Synthetic comment');
 await recipient.locator('#close').click();await recipient.locator('#journalImport').setInputFiles(bundleFile);
 await recipient.locator('#journalStatus').filter({hasText:'上書きせず'}).waitFor({timeout:4000});
 await recipient.close();console.log('BUNDLE PASS: second page, photo, comment, duplicate');

 assert.equal(await page.locator('#calendarGrid .calendarDay').count(),9);
 await page.evaluate(()=>location.hash='overview');
 await page.locator('#filterPeriod').waitFor();
 assert.equal(await page.locator('#tourByDay thead th').count(),10);assert.equal(await page.locator('#tourByDay tbody tr').count(),4);
 const balance=await page.locator('#balances').textContent();
 assert.equal(await page.locator('#dailyStats .dailyCol').count(),2);
 await page.selectOption('#filterPeriod','trip');await page.selectOption('#filterPayer','2');
 assert.equal(await page.locator('#entries .entry').count(),1);
 assert.match(await page.locator('#donutTotal').textContent(),/900/);
 await page.selectOption('#filterCategory','交通');assert.equal(await page.locator('#payerStats .barRow').count(),0);
 await page.click('#clearFilters');assert.equal(await page.locator('#payerStats .barRow').count(),2);
 assert.equal(await page.locator('#balances').textContent(),balance);
 const beforeTotal=await page.locator('#totalYen').textContent(),beforeGraph=await page.locator('#donutTotal').textContent();
 await page.evaluate(()=>location.hash='register');
 await page.locator('#payerChoice2').click();
 await page.locator('[name=splitChoice][value=custom]+span').click();
 for(const [id,v] of [['amount','10'],['a','3'],['b','3'],['c','3']])await page.locator('#'+id).fill(v);
 assert.match(await page.locator('#splitPreview').textContent(),/不足/);
 await page.locator('#c').fill('4');assert.match(await page.locator('#splitPreview').textContent(),/一致/);
 await page.locator('[name=expenseScope][value="個人支出"]+span').click();
 assert(await page.locator('#splitFields').isHidden());
 await page.locator('input[name=currencyChoice][value=JPY]+span').click();
 await page.locator('#amount').fill('2000');await page.locator('#memo').fill('Personal test');
 await page.locator('#receiptLink').fill('https://drive.google.com/file/d/exampleReceipt123/view');
 await page.locator('#receiptPhoto').setInputFiles({name:'receipt.png',mimeType:'image/png',buffer:pixel});
 await page.locator('#receiptPreview').waitFor({timeout:5000});
 await page.locator('#save').click();await page.locator('#status').filter({hasText:'保存しました'}).waitFor({timeout:5000});
 await page.locator('#viewAfterSave').click();await page.waitForURL(url=>url.hash==='#overview',{timeout:4000});
 const personal=page.locator('#entries [data-scope=personal]');
 await personal.waitFor({timeout:4000});assert.equal(await personal.locator('a').count(),1);
 assert((await personal.textContent()).includes('レシートを端末に保存'));
 assert.equal(await page.locator('#balances').textContent(),balance);assert.equal(await page.locator('#totalYen').textContent(),beforeTotal);assert.equal(await page.locator('#donutTotal').textContent(),beforeGraph);
 await personal.getByText('編集',{exact:true}).click();await page.locator('#receiptPreview').waitFor({timeout:4000});
 assert.equal(await page.locator('#memo').inputValue(),'Personal test');
 await page.locator('[name=expenseScope][value="精算対象"]+span').click();await page.locator('#receiptLink').fill('');await page.locator('#clearPhoto').click();
 await page.locator('#save').click();await page.locator('#save').filter({hasText:'登録'}).waitFor({timeout:4000});
 await page.locator('#continueRegister').click();assert(await page.locator('#expenseSuccess').isHidden());await page.evaluate(()=>location.hash='overview');assert.equal(await personal.count(),0);
 assert.notEqual(await page.locator('#totalYen').textContent(),beforeTotal);
 console.log('PERSONAL PASS: personal excluded, links and photo, update back to shared');
 await page.evaluate(()=>location.hash='home');await page.waitForTimeout(80);
 const parityRoutes=['itinerary','reservations','flights','hotels','rail','booking','tour-included','basics','culture','facilities','restaurants','souvenirs','packing','journal','guideSearch','register','overview','print-guide'];
 for(const route of parityRoutes){
  await page.evaluate(hash=>location.hash=hash,route);await page.waitForTimeout(80);
  if(route==='itinerary'){const size=await layout();assert(size.viewport<=393&&size.body<=393,'Connected itinerary overflow '+JSON.stringify(size));assert(await page.locator('#timeline').evaluate(el=>el.scrollWidth>el.clientWidth));}
  const sections={itinerary:'schedule',reservations:'appReservations',register:'expense',overview:'expense'};
  if(route==='print-guide'){
   await page.evaluate(()=>location.hash='home');await page.locator('#appHome').waitFor();
   await page.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('beforeprint'))});
   await page.locator('#appHome a[href="#print-guide"]').click();await page.locator('body.printGuide #basics').waitFor({timeout:3000});
   assert(await page.locator('#expense').isHidden());assert(await page.locator('#booking').isHidden());
   await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  }else await page.locator('#'+(sections[route]||route)).waitFor({state:'visible',timeout:3500});
  assert.equal(await page.locator('.connectionPrompt:visible').count(),0,route);
  assert((await page.locator('main section:visible').count())>0,'route rendered: '+route);
  assert.equal(await page.locator('body').getAttribute('data-connected'),'true','authenticated route: '+route);
 }
 console.log('ROUTE PARITY PASS: '+parityRoutes.length+' authenticated routes');
 await page.evaluate(()=>location.hash='connect');await page.locator('#logout').click();await page.evaluate(()=>location.hash='itinerary');await page.waitForTimeout(100);assert.equal(await page.locator('#calendarList .calendarCard').count(),0);assert(!((await page.locator('main').textContent()).includes('TEST HOTEL')));
 assert.equal(await page.locator('#tourByDay tbody tr').count(),0);assert.equal(await page.locator('#bookingCosts').textContent(),'');assert.equal(await page.locator('#stayTimeline li').count(),0);assert(!(await page.locator('#tripSummary').textContent()).includes('TEST HOTEL'));assert.equal(await page.locator('#journalEvents').inputValue(),'');assert.equal(await page.locator('#journal img[src]').count(),0);assert.equal(await page.locator('#comment').inputValue(),'');assert.equal(await page.locator('#dates button').count(),0);assert.deepEqual(errors,[],'uncaught JavaScript errors');console.log('BROWSER PASS: public routes, mock authentication, weather, nine days, lodging, calendar, logout');
}finally{await browser.close();}
