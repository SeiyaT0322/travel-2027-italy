// Timed itinerary uses explicit offsets, not ambiguous local time strings.
// Render only data supplied by the authenticated trip or clearly synthetic demo.
const ZONES=new Set(['Europe/Rome','Asia/Tokyo']);
const stamp=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;
const kinds=new Set(['flight','train','tour','stay','car','meal','free']);
const statuses=new Set(['confirmed','provisional','available']);
const dateRx=/^\d{4}-\d{2}-\d{2}$/;
const dateValid=d=>typeof d==='string'&&dateRx.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const formatters=new Map();
export function zonedParts(ms,zone){
  if(!ZONES.has(zone)||!Number.isFinite(ms))throw Error('Invalid timezone or time');
  if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
  const p=Object.fromEntries(formatters.get(zone).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
  return {date:p.year+'-'+p.month+'-'+p.day,minute:Number(p.hour)*60+Number(p.minute)};
}
export function minuteLabel(n){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function nextDate(d){return new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10);}
function parseStamp(s){if(typeof s!=='string'||!stamp.test(s)||!dateValid(s.slice(0,10))||Number(s.slice(11,13))>23)return NaN;const ms=Date.parse(s);return Number.isFinite(ms)?ms:NaN;}
export function buildTimeline(days,zone){
  if(!ZONES.has(zone))throw Error('Unsupported timezone');
  const dates=new Set(),events=[],seen=new Set();let rejected=0;
  for(const d of Array.isArray(days)?days:[]){
    if(dateValid(d?.date))dates.add(d.date);
    for(const raw of Array.isArray(d?.events)?d.events:[]){
      const start=parseStamp(raw?.start),point=raw?.end===undefined||raw?.end===null||raw?.end==='',end=point?start:parseStamp(raw.end);
      if(!Number.isFinite(start)||!Number.isFinite(end)||(!point&&end<=start)||end-start>7*86400000||typeof raw.title!=='string'||!raw.title.trim()){rejected++;continue;}
      const key=raw.title+'|'+start+'|'+end;if(seen.has(key))continue;seen.add(key);
      const a=zonedParts(start,zone),b=zonedParts(end,zone),item={title:raw.title.slice(0,160),note:String(raw.note??'').slice(0,500),kind:kinds.has(raw.kind)?raw.kind:'stay',status:statuses.has(raw.status)?raw.status:'provisional',point,startLabel:a.date+' '+minuteLabel(a.minute),endLabel:point?'':b.date+' '+minuteLabel(b.minute)};
      if(point){dates.add(a.date);events.push({...item,date:a.date,from:a.minute,to:a.minute});continue;}
      for(let date=a.date,n=0;date<=b.date&&n<9;date=nextDate(date),n++){const from=date===a.date?a.minute:0,to=date===b.date?b.minute:1440;if(to<=from)continue;dates.add(date);events.push({...item,date,from,to});}
    }
  }
  return {dates:[...dates].sort(),events:events.sort((a,b)=>a.date.localeCompare(b.date)||a.from-b.from||a.to-b.to),rejected};
}
export function searchGuide(query,records,limit=8){
  const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const q=normalize(query);if(!q)return [];
  const terms=q.split(' ').filter(Boolean);
  return records.map((r,i)=>{const title=normalize(r.title),body=normalize(r.text);const score=terms.reduce((n,t)=>n+(title.includes(t)?4:body.includes(t)?1:0),0);return {r,i,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,limit).map(x=>x.r);
}
export function displayNames(values){const fallback=['参加者A','参加者B','参加者C'];return fallback.map((s,i)=>String(values?.[i]??'').trim().slice(0,24)||s);}
