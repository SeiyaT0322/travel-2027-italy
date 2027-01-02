import {findGuide} from './src/guide-search.mjs';
const $=id=>document.getElementById(id),form=$('travelBotForm'),input=$('travelBotInput'),output=$('travelBotOutput'),status=$('travelBotStatus');
function message(who,text){const row=document.createElement('div');row.className='travelBotMessage '+(who==='あなた'?'travelBotMine':'travelBotAi');const name=document.createElement('span');name.className='travelBotSpeaker';name.textContent=who;const body=document.createElement('div');body.className='travelBotMessageBody';body.textContent=text;row.append(name,body);output.hidden=false;output.append(row);return body}
status.textContent='無料・端末内ガイド検索。生成AIではありません。個人の予約明細は検索対象外です。';
function guideRecords(){
 const records=[];
 for(const id of ['days','hotels','facilities','restaurants','souvenirs','packing','basics','culture']){
  const section=$(id);if(!section)continue;
  const nodes=[...section.querySelectorAll('details.guideCard,details.phraseCard,.dayAccordion,.hotelAccordion,.souvenirRow,.packingGroup')];
  if(id==='basics')nodes.push(...section.querySelectorAll('.panel:not(.guidePanel)'));
  for(const n of nodes.length?nodes:[section]){
   const title=n.querySelector('.hotelAccordionTitle,.dayAccLabel b,.souvenirItemInfo b,summary strong,summary b,summary,h2,h3')?.textContent||id;
   const note=n.querySelector('[data-field-note]');
   const day=Number(note?.dataset?.fieldNote)||0;
   const phrase=n.hasAttribute?.('data-field-phrase');
   const copy=(note||n).cloneNode?.(true);
   copy?.querySelectorAll('figure,script,style,.photoCredit,.guideOpen,.guideLinks,.linkrow,summary').forEach(e=>e.remove());
   const summary=note?n.querySelector('.dayNote')?.textContent||'':'';
   const text=(copy?[...copy.querySelectorAll('p')].map(p=>p.textContent).join(' ')||copy.textContent:n.textContent).replace(/\s+/g,' ').trim().slice(0,5000);
   records.push({id,title,text:text+" "+summary,day,phrase,node:n});
  }
 }
 return records;
}
function jump(row){
 const reveal=()=>{
  if(location.hash!=='#'+row.id)return;
  let n=row.node;
  while(n){if(n.tagName==='DETAILS')n.open=true;n=n.parentElement}
  requestAnimationFrame(()=>row.node.scrollIntoView({block:'center'}));
 };
 if(location.hash==='#'+row.id)reveal();
 else {window.addEventListener('hashchange',reveal,{once:true});location.hash=row.id}
}
form.addEventListener('submit',e=>{
 e.preventDefault();const q=input.value.trim();if(!q)return;
 input.value='';message('あなた',q);
 const rows=findGuide(q,guideRecords());
 const body=message('ガイド検索',rows.length?'':'施設名や日付で検索してください。例「3/2」「帰国日の荷物」');
 for(const r of rows){
  const p=document.createElement('p'),a=document.createElement('a');
  a.href='#'+r.id;a.textContent=r.title+' ›';
  a.onclick=event=>{event.preventDefault();jump(r)};
  const excerpt=document.createElement('div');excerpt.textContent=r.text.slice(0,260)+(r.text.length>260?'…':'');
  p.append(a);body.append(p,excerpt);
 }
 output.scrollTop=output.scrollHeight;
});
$('travelBotReset').onclick=()=>{output.replaceChildren();output.hidden=true;input.value='';input.focus()};
