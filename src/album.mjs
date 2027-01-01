// Original journal presentation and ZIP export adapted for in-tab storage only.
export function setupAlbum($,onDate){
 let photos=[],dates=[],viewList=[],viewIndex=0,date='',epoch=0,busy=false;
 const status=t=>$('uploadStatus').textContent=t;
 function make(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
function labelDate(d){return d.slice(5).replace('-','/');}
function filtered(){return photos.filter(p=>(!$('filterDate').value||p.date===$('filterDate').value)&&(!$('filterPerson').value||p.person===$('filterPerson').value));}
function tab(t){for(const id of ['diary','album'])$(id).hidden=id!==t;document.querySelectorAll('[data-tab]').forEach(b=>b.toggleAttribute('aria-current',b.dataset.tab===t));}
function saveBlob(blob,name){const u=URL.createObjectURL(blob),a=make('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
function selectedPhoto(){return viewList[viewIndex];}
function openViewer(list,id){viewList=list.slice();viewIndex=viewList.findIndex(p=>p.id===id);if(!$('viewer').open)$('viewer').showModal();showPhoto();}
 document.querySelectorAll('#journal [data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
 function renderPhotos(){
 $('capacity').textContent=filtered().length+'枚 ／ 全'+photos.length+'枚';
 $('zip').disabled=busy||!filtered().length;
 function grid(root,list){root.replaceChildren();if(!list.length){root.append(make('p','まだ写真がありません'));return;}for(const p of list){const b=make('button');b.type='button';const img=make('img');img.alt=p.comment||p.name||'旅行写真';img._photo=p;b.append(img,make('small',p.person));b.onclick=()=>openViewer(list,p.id);root.append(b);img.loading='lazy';img.src=p.url;}}
grid($('dayPhotos'),photos.filter(p=>p.date===date));const root=$('albumPhotos');root.replaceChildren();const all=filtered();if(!all.length)root.append(make('p','該当する写真はありません'));for(const d of dates){const arr=all.filter(p=>p.date===d);if(!arr.length)continue;const panel=make('section');panel.className='jPanel';panel.append(make('h3',labelDate(d)+' ｜ '+arr.length+'枚'));const g=make('div');g.className='jGrid';panel.append(g);root.append(panel);grid(g,arr);}}

 function showPhoto(){
 const p=selectedPhoto();if(!p)return;
 $('large').src=p.url;$('comment').value=p.comment;$('photoInfo').textContent=p.date+' ・ '+p.person;
 $('viewIndex').textContent=(viewIndex+1)+' / '+viewList.length;
 }
 function move(step){if(!viewList.length)return;viewIndex=(viewIndex+viewList.length+step)%viewList.length;showPhoto();}
 $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('close').onclick=()=>$('viewer').close();
 $('saveComment').onclick=()=>{selectedPhoto().comment=$('comment').value;renderPhotos();$('viewer').close();};
 $('download').onclick=()=>{const p=selectedPhoto();saveBlob(p.file,p.name);};
 $('deletePhoto').onclick=()=>{const p=selectedPhoto();photos=photos.filter(x=>x!==p);URL.revokeObjectURL(p.url);$('viewer').close();viewList=[];renderPhotos();};
 $('addDay').onclick=()=>{$('photoDate').value=date;$('photoPerson').selectedIndex=$('journalPerson').selectedIndex;$('upload').scrollIntoView({block:'center'});};
 $('filterDate').onchange=renderPhotos;$('filterPerson').onchange=renderPhotos;
 $('uploadBtn').onclick=async()=>{
 const files=[...$('files').files],d=$('photoDate').value,by=$('photoPerson').selectedIndex,person=$('photoPerson').value,run=epoch;
 if(!dates.includes(d)||by<0||!files.length)return status('日付・撮影者・写真を選択してください。');
 $('files').value='';$('uploadBtn').disabled=true;let n=0;
 try{for(const file of files){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024||photos.some(p=>p.date===d&&p.by===by&&p.name===file.name&&p.bytes===file.size&&p.file.lastModified===file.lastModified))continue;
 const url=URL.createObjectURL(file),img=new Image();img.src=url;
 try{await img.decode();}catch{URL.revokeObjectURL(url);continue;}
 if(run!==epoch){URL.revokeObjectURL(url);return;}
 photos.push({file,url,by,person,date:d,id:crypto.randomUUID(),name:file.name,bytes:file.size,comment:''});n++;
 }
 if(run===epoch){renderPhotos();status(n+'枚を追加しました。'+(n<files.length?'重複・20MB超・未対応画像は除外しました。':''));}
 }finally{$('uploadBtn').disabled=false;}
 };
 function setDays(days,names){
 dates=days.map(d=>d.date);$('dates').replaceChildren();
 for(const id of ['photoDate','filterDate','photoPerson','filterPerson']){
 const s=$(id),old=s.value;s.replaceChildren();if(id.startsWith('filter'))s.append(new Option(id==='filterDate'?'すべて':'全員',''));
 const opts=id.endsWith('Date')?dates:names;for(const v of opts)s.append(new Option(id.endsWith('Date')?labelDate(v):v,v));if(opts.includes(old))s.value=old;
 }
 for(const d of dates){const b=make('button',labelDate(d));b.type='button';b.dataset.date=d;b.onclick=()=>onDate(d);$('dates').append(b);}
 }
 function selectDay(d,title){date=d;$('dayTitle').textContent=d?labelDate(d)+' ｜ DAY '+(dates.indexOf(d)+1):'';$('plan').textContent=title?'予定：'+title:'';
 $('dates').querySelectorAll('button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.date===date));$('photoDate').value=date;renderPhotos();}
 function reset(){
 epoch++;for(const p of photos)URL.revokeObjectURL(p.url);photos=[];viewList=[];date='';
 if($('viewer').open)$('viewer').close();$('large').removeAttribute('src');$('files').value='';$('comment').value='';
 for(const k of ['dayTitle','plan','dayPhotos','albumPhotos','capacity','photoInfo','viewIndex','uploadStatus'])$(k).replaceChildren();
 setDays([],[]);tab('diary');
 }
 const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(bytes){let c=0xffffffff;for(const x of bytes)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function zipHeader(size){const b=new Uint8Array(size),v=new DataView(b.buffer);return {b,u16:(i,x)=>v.setUint16(i,x,true),u32:(i,x)=>v.setUint32(i,x,true)};}
$('zip').onclick=async()=>{const generation=epoch,list=filtered();if(!list.length)return;if(list.reduce((n,p)=>n+Number(p.bytes),0)>150*1024*1024){status('一度に150MBまでです。日付・撮影者で絞り込んでください。');return;}if(busy)return;busy=true;$('zip').disabled=true;try{const parts=[],central=[];let offset=0,csize=0;for(let i=0;i<list.length;i++){const p=list[i];status('ZIP作成中 '+(i+1)+'/'+list.length);const bytes=new Uint8Array(await p.file.arrayBuffer()),name=new TextEncoder().encode(p.date+'/'+'P'+p.by+'/'+p.id.slice(0,8)+'-'+String(p.name||'photo.jpg').replace(/[\/\\\x00-\x1f]/g,'_')),crc=crc32(bytes);const h=zipHeader(30);h.u32(0,0x04034b50);h.u16(4,20);h.u16(6,0x800);h.u16(12,0x5d93);h.u32(14,crc);h.u32(18,bytes.length);h.u32(22,bytes.length);h.u16(26,name.length);parts.push(h.b,name,bytes);const c=zipHeader(46);c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u16(14,0x5d93);c.u32(16,crc);c.u32(20,bytes.length);c.u32(24,bytes.length);c.u16(28,name.length);c.u32(42,offset);central.push(c.b,name);csize+=46+name.length;offset+=30+name.length+bytes.length;}const end=zipHeader(22);end.u32(0,0x06054b50);end.u16(8,list.length);end.u16(10,list.length);end.u32(12,csize);end.u32(16,offset);if(epoch!==generation)return;saveBlob(new Blob([...parts,...central,end.b],{type:'application/zip'}),'italy-photos.zip');status('');}catch(e){if(epoch===generation)status(e.message);}finally{busy=false;$('zip').disabled=false;}};

 async function pack(){
 const run=epoch,list=photos.slice();
 if(list.length>100||list.reduce((s,p)=>s+p.bytes,0)>20971520)throw Error('写真は100枚、合計20MBまでです。');
 const result=[];
 for(const p of list){
 const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('写真を読み込めません。'));reader.readAsDataURL(p.file);});
 if(run!==epoch)throw Error('接続が変わりました。');
 result.push({id:p.id,date:p.date,person:p.person,comment:p.comment,data});
 }
 return result;
 }
 async function unpack(list,names){
 const run=epoch,staged=[],fail=()=>{throw Error('写真の形式・撮影者・日付・重複を確認してください。');};
 if(!Array.isArray(list)||list.length>100)fail();
 let bytes=0;
 try{
 for(const row of list){
 const {id,date,person,comment,data}=row||{},by=names.indexOf(person);
 if(typeof id!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(id)||by<0||by!==names.lastIndexOf(person)||!dates.includes(date)||typeof comment!=='string'||comment.length>4000||typeof data!=='string'||[...photos,...staged].some(p=>p.id===id))fail();
 const match=/^data:image\/(jpeg|png|webp);base64,/.exec(data);if(!match)fail();
 const raw=atob(data.slice(match[0].length));bytes+=raw.length;if(bytes>20971520)fail();
 const name=id+'.'+match[1],file=new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],name,{type:'image/'+match[1]});
 const url=URL.createObjectURL(file),img=new Image();staged.push({file,url,id,person,by,date,comment,name,bytes:file.size});
 img.src=url;await img.decode();if(epoch!==run)fail();
 }
 if(staged.some(p=>photos.some(q=>q.id===p.id)))fail();
 photos.push(...staged);
 }catch(e){for(const p of staged)URL.revokeObjectURL(p.url);fail();}
 }
 return {setDays,selectDay,reset,pack,unpack};
}