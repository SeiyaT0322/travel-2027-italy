/* Timeline based on final Hankyu itinerary 2026-12-09. All timestamps are Morocco local time (UTC+1 in December). */
(()=>{
const root=document.getElementById('calendarGrid');if(!root)return;
const buttons=[...document.querySelectorAll('[data-tz]')];
const dates=["2027-02-24","2027-02-25","2027-02-26","2027-02-27","2027-02-28","2027-03-01","2027-03-02","2027-03-03","2027-03-04"];
// Timed transport is confirmed; approximate sightseeing/check-in slots are marked tentative.
const e=[];
const color={flight:'#2c6966',train:'#2c6966',car:'#2c6966',tour:'#586aa3',meal:'#9d7b47',stay:'#837271',free:'#b3a58d'};
const names={flight:'航空機',train:'鉄道',car:'車で移動',tour:'観光',meal:'食事',stay:'ホテル',free:'自由時間'};
function iso(day,time){const [mm,dd]=day.replace('12/','12/').split('/').map(Number);return '2027-'+String(mm).padStart(2,'0')+'-'+String(dd).padStart(2,'0')+'T'+time+':00+01:00';}
function absolute(day,time){if(time.includes(' ')){const [d,t]=time.split(' ');return new Date(iso(d,t)).getTime()}return new Date(iso(day,time)).getTime();}
const rows=e.map(([day,from,to,kind,title,detail,firm])=>({start:absolute(day,from),end:absolute(day,to),kind,title,detail,firm}));
let timezone='Europe/Rome';
// Fixed, verified offsets for this December 2026 trip; no device tz database dependency.
function displayOffset(){return timezone==='Asia/Tokyo'?540:60;}
function localDate(ms){return new Date(ms+displayOffset()*60000);}
function clock(ms){return localDate(ms).toISOString().slice(11,16);}
const startHour=0,slot=38,height=(24-startHour)*slot;
function render(){
 root.replaceChildren();
 const head=document.createElement('div');head.className='calendarHead';
 const label=document.createElement('div');label.className='calendarCorner';label.textContent='時刻';
 head.append(label);
 const tz=timezone==='Asia/Tokyo';
 const displayDates=dates.filter(d=>d>='2027-02-24'&&d<='2027-03-04');
 for(const d of displayDates){const x=document.createElement('div');x.className='calendarDayHead';x.textContent=d.slice(5).replace('-','/')+' '+['日','月','火','水','木','金','土'][new Date(d+'T12:00:00Z').getUTCDay()];head.append(x)}
 root.append(head);
 const grid=document.createElement('div');grid.className='calendarBody';grid.style.gridTemplateColumns='55px repeat('+displayDates.length+',minmax(132px,1fr))';
 const hours=document.createElement('div');hours.className='calendarHours';hours.style.height=height+'px';
 for(let h=startHour;h<=24;h+=2){const mark=document.createElement('span');mark.style.top=((h-startHour)*slot-8)+'px';mark.textContent=String(h).padStart(2,'0')+':00';hours.append(mark)}grid.append(hours);
 for(const d of displayDates){
  const day=document.createElement('div');day.className='calendarDay';day.style.height=height+'px';const start=Date.parse(d+'T00:00:00Z')-displayOffset()*60000;const end=start+86400000;
  for(const item of rows){
   const a=Math.max(item.start,start),b=Math.min(item.end,end);
   if(b<=a)continue;
   const begin=Math.max((a-start)/60000,startHour*60),finish=Math.min((b-start)/60000,24*60);
   if(finish<=begin)continue;
   const top=(begin-startHour*60)*slot/60,high=Math.max(19,(finish-begin)*slot/60);
   const block=document.createElement('div');block.className='calendarEvent';
   block.style.top=top+'px';block.style.height=high+'px';block.style.background=color[item.kind];
   const kindName=names[item.kind];const clippedStart=(a-start)<startHour*3600000;const short=(item.start<start||clippedStart?'継続中':clock(a))+' '+kindName+'｜'+item.title;
   block.textContent=short;block.title=kindName+'｜'+item.title+'｜'+clock(item.start)+'〜'+clock(item.end)+'（'+(tz?'日本':'イタリア')+'時間）\n'+item.detail+(item.firm?'':'\n※終了時間などは目安');
   block.setAttribute('aria-label',block.title);day.append(block);
  }
  grid.append(day);
 }
 root.append(grid);
 buttons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.tz==='JP')===tz)));
 document.getElementById('calendarTimeNote').textContent=tz?'日本時間（JST）で表示中。現地時間に対して8時間進みます。':'イタリア時間（JSTより8時間遅い）で表示中。';
}
buttons.forEach(b=>b.addEventListener('click',()=>{timezone=b.dataset.tz==='JP'?'Asia/Tokyo':'Europe/Rome';render()}));
render();
// Keep the initial viewport near 06:00, with earlier hours available by scrolling.
const scroller=root.closest('.calendarScroll');if(scroller)scroller.scrollTop=6*slot;
})();