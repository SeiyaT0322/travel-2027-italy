/** Italy 2027 GAS: port of the Morocco v18 Google Sheets API.
 * Configure ITALY_SHEET_ID and ITALY_ACCESS_KEY in the existing Italy script's properties.
 * Never reuse the Morocco sheet, script, deployment, or credentials.
 */
const EXP = {sheet:"支出データ", trip:"ITALY-2027", cats:["食事","飲み物","交通","宿泊","入園料","スパ","ツアー","両替","その他"], currencies:["EUR","JPY"]};
const HEAD = ["旅行ID","支出ID","日付","支払者","費目","メモJSON","通貨","金額（最小単位）","負担A","負担B","負担C","負担方式","円換算レート","円換算額","作成時刻","更新時刻","状態","版"];
function doGet(){return json_({ok:false,error:"POSTのみ対応します"});}
function doPost(e){
  try {
    const raw=e?.postData?.contents;
    if(typeof raw!=="string"||raw.length>20000)throw Error("リクエストが不正です");
    const req=JSON.parse(raw), props=PropertiesService.getScriptProperties();
    // Only the exact guest actions bypass the existing key/session authorization, using separate scope.
    if(typeof guestBookingDispatch_==="function"&&typeof req.action==="string"&&BOOKING_GUEST_ACTIONS.includes(req.action)){
      if(raw.length>2000)throw Error("リクエストが不正です");
      return json_(guestBookingDispatch_(req,props));
    }
    const expected=props.getProperty("ITALY_ACCESS_KEY");
    const byKey=validKey_(expected,req.secret), byToken=!byKey&&validSession_(props,expected,req.sessionToken);
    if(!byKey&&!byToken)throw Error("認証できません");
    if(req.action==="healthcheck")return json_({ok:true,service:"italy-expenses",version:3,sessions:true});
    if(req.action==="sessionIssue"){
      if(!byKey)throw Error("認証できません");
      return json_({ok:true,expiresAt:issueSession_(props,expected,req.payload?.token)});
    }
    if(req.action==="sessionRevoke"){
      if(!byToken)throw Error("認証できません");
      props.deleteProperty(sessionKey_(expected,req.sessionToken));return json_({ok:true});
    }
    if(!["list","trip","create","update","delete"].includes(req.action))throw Error("不正な操作");
    const ss=spreadsheet_();
    if(req.action==="trip")return json_({ok:true,trip:trip_(ss)});
    const sh=sheet_(ss), p=req.payload||{};
    if(req.action==="list")return json_({ok:true,items:list_(sh)});
    const lock=LockService.getScriptLock();lock.waitLock(20000);
    try {
      const item=req.action==="create"?create_(sh,p):req.action==="update"?update_(sh,p):remove_(sh,p);
      SpreadsheetApp.flush();return json_({ok:true,item});
    }finally{lock.releaseLock();}
  }catch(err){return json_({ok:false,error:safeError_(err)});}
}
const SESSION_PREFIX="ITALY_SESSION_V1_", SESSION_TTL=7*24*60*60*1000, SESSION_LIMIT=32;
function tokenValid_(t){return typeof t==="string"&&/^[a-f0-9]{64}$/.test(t);}
function sessionKey_(expected,t){
  const mac=Utilities.computeHmacSha256Signature(t,expected);
  return SESSION_PREFIX+mac.map(b=>("0"+(b&255).toString(16)).slice(-2)).join("");
}
function validSession_(props,expected,t,now=Date.now()){
  if(typeof expected!=="string"||expected.length<8||!tokenValid_(t))return false;
  const value=props.getProperty(sessionKey_(expected,t));
  const exp=Number(value);
  return typeof value==="string"&&/^\d{10,16}$/.test(value)&&Number.isSafeInteger(exp)&&exp>now&&exp<=now+SESSION_TTL;
}
function issueSession_(props,expected,t,now=Date.now()){
  if(!tokenValid_(t))throw Error("リクエストが不正です");
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const entries=props.getProperties();let count=0;
    for(const k of Object.keys(entries))if(k.startsWith(SESSION_PREFIX)){
      const exp=Number(entries[k]);if(!Number.isSafeInteger(exp)||exp<=now||exp>now+SESSION_TTL)props.deleteProperty(k);else count++;
    }
    const k=sessionKey_(expected,t);
    if(props.getProperty(k))throw Error("リクエストが不正です");
    if(count>=SESSION_LIMIT)throw Error("保持できる端末数の上限です");
    const exp=now+SESSION_TTL;props.setProperty(k,String(exp));return exp;
  }finally{lock.releaseLock();}
}
function validKey_(expected,key){
  if(typeof expected!=="string"||expected.length<8||typeof key!=="string"||key.length!==expected.length)return false;
  let diff=0;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^key.charCodeAt(i);
  return diff===0;
}
function safeError_(e){const msg=e?.message;return ["リクエストが不正です","保持できる端末数の上限です","認証できません","不正な操作","専用シート設定が不正です","データ形式が不正です","日付が不正です","支払者が不正です","費目を選択してください","通貨を選択してください","金額が不正です","負担額が不正です","登録IDが不正です","登録IDは使用済みです","明細が見つかりません","他の更新があります。再読み込みしてください","為替レートを取得できません"].includes(msg)?msg:"処理に失敗しました。状態を確認してください";}
function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function spreadsheet_(){
  const id=PropertiesService.getScriptProperties().getProperty("ITALY_SHEET_ID");
  if(!id)throw Error("専用シート設定が不正です");
  const ss=SpreadsheetApp.openById(id), cfg=ss.getSheetByName("設定");
  if(!cfg||cfg.getRange("A1").getValue()!==EXP.trip)throw Error("専用シート設定が不正です");
  return ss;
}
function sheet_(ss){
  const sh=ss.getSheetByName(EXP.sheet);
  if(!sh||JSON.stringify(sh.getRange(1,1,1,HEAD.length).getValues()[0])!==JSON.stringify(HEAD))throw Error("専用シート設定が不正です");
  return sh;
}
function trip_(ss){
  const sh=ss.getSheetByName("旅行情報");
  if(!sh)return {days:[],bookings:[]};
  const raw=sh.getRange("A2").getValue();
  if(!raw)return {days:[],bookings:[]};
  const t=JSON.parse(raw);
  if(!Array.isArray(t.days)||!Array.isArray(t.bookings))throw Error("データ形式が不正です");
  const names=Array.isArray(t.participants)&&t.participants.length===3&&t.participants.every(n=>typeof n==="string"&&n.trim().length>0&&n.length<=24)?t.participants:[];
  return {days:t.days,bookings:t.bookings,participants:names};
}
function safeText_(v,max){return String(v??"").trim().slice(0,max);}
function validDate_(s){return typeof s==="string"&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+"T12:00:00Z"))&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;}
function validId_(s){return typeof s==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);}
function validate_(p){
  if(!validDate_(p.date))throw Error("日付が不正です");
  if(!Number.isInteger(p.payer)||p.payer<0||p.payer>2)throw Error("支払者が不正です");
  if(!EXP.cats.includes(p.category))throw Error("費目を選択してください");
  if(!EXP.currencies.includes(p.currency))throw Error("通貨を選択してください");
  if(!Number.isSafeInteger(p.amount)||p.amount<=0||p.amount>10000000)throw Error("金額が不正です");
  if(!["equal","custom"].includes(p.mode))throw Error("負担額が不正です");
  const shares=p.mode==="equal"?Array.from({length:3},(_,i)=>Math.floor(p.amount/3)+(i<p.amount%3?1:0)):p.shares;
  if(!Array.isArray(shares)||shares.length!==3||!shares.every(n=>Number.isSafeInteger(n)&&n>=0)||shares.reduce((a,b)=>a+b,0)!==p.amount)throw Error("負担額が不正です");
  return {date:p.date,payer:p.payer,category:p.category,memo:safeText_(p.memo,400),currency:p.currency,amount:p.amount,shares,mode:p.mode};
}
function rate_(currency,old){
  if(currency==="JPY")return 1;
  if(old?.currency===currency&&Number.isFinite(old.rate)&&old.rate>0)return old.rate;
  try {
    const res=UrlFetchApp.fetch("https://api.frankfurter.dev/v2/rate/EUR/JPY",{muteHttpExceptions:true});
    if(res.getResponseCode()!==200)throw Error();
    const rate=Number(JSON.parse(res.getContentText()).rate);
    if(!Number.isFinite(rate)||rate<=0||rate>10000)throw Error();
    return rate;
  }catch(e){throw Error("為替レートを取得できません");}
}
function toItem_(r){return {id:String(r[1]),date:String(r[2]),payer:Number(r[3]),category:String(r[4]),memo:JSON.parse(String(r[5]||'""')),currency:String(r[6]),amount:Number(r[7]),shares:r.slice(8,11).map(Number),mode:String(r[11]),rate:Number(r[12]),yen:Number(r[13]),createdAt:String(r[14]),updatedAt:String(r[15]),status:String(r[16]),version:Number(r[17])};}
function rows_(sh){const last=sh.getLastRow();return last<2?[]:sh.getRange(2,1,last-1,HEAD.length).getValues();}
function list_(sh){return rows_(sh).filter(r=>r[0]===EXP.trip&&r[16]==="有効").map(toItem_).reverse();}
function rowForId_(sh,id){if(!validId_(id))throw Error("登録IDが不正です");const rows=rows_(sh),i=rows.findIndex(r=>r[1]===id);return i<0?null:{row:i+2,raw:rows[i],item:toItem_(rows[i])};}
function write_(sh,row,item){
  sh.getRange(row,3).setNumberFormat("@");
  sh.getRange(row,1,1,HEAD.length).setValues([[EXP.trip,item.id,item.date,item.payer,item.category,JSON.stringify(item.memo),item.currency,item.amount,...item.shares,item.mode,item.rate,item.yen,item.createdAt,item.updatedAt,item.status,item.version]]);
  return item;
}
function same_(a,b){return ["date","payer","category","memo","currency","amount","mode"].every(k=>a[k]===b[k])&&JSON.stringify(a.shares)===JSON.stringify(b.shares);}
function create_(sh,p){
  if(!validId_(p.id))throw Error("登録IDが不正です");
  const val=validate_(p), found=rowForId_(sh,p.id);
  if(found){if(found.raw[0]===EXP.trip&&found.item.status==="有効"&&same_(found.item,val))return found.item;throw Error("登録IDは使用済みです");}
  const rate=rate_(val.currency),now=new Date().toISOString(),row=sh.getLastRow()+1;
  if(row>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),1);
  return write_(sh,row,{...val,id:p.id,rate,yen:Math.round(val.amount*rate/(val.currency==="EUR"?100:1)),createdAt:now,updatedAt:now,status:"有効",version:1});
}
function active_(sh,p){
  const found=rowForId_(sh,p.id);
  if(!found||found.raw[0]!==EXP.trip||found.item.status!=="有効")throw Error("明細が見つかりません");
  if(found.item.version!==p.version)throw Error("他の更新があります。再読み込みしてください");
  return found;
}
function update_(sh,p){
  const {row,item}=active_(sh,p),val=validate_(p),rate=rate_(val.currency,item);
  return write_(sh,row,{...item,...val,rate,yen:Math.round(val.amount*rate/(val.currency==="EUR"?100:1)),updatedAt:new Date().toISOString(),version:item.version+1});
}
function remove_(sh,p){
  const {row,item}=active_(sh,p);
  return write_(sh,row,{...item,status:"削除",updatedAt:new Date().toISOString(),version:item.version+1});
}

// Booking details only. No Drive permission or expense credentials for guests.
const BOOKING_GUEST_PREFIX="ITALY_BOOKING_GUEST_TOKEN_", BOOKING_GUEST_TTL=12*60*60*1000, BOOKING_GUEST_MAX_FAIL=5;
const BOOKING_GUEST_ACTIONS=["guestBookingUnlock","guestBookingTrip","guestBookingOriginal","guestBookingRevoke"];
function guestBookingMac_(key,value){return Utilities.computeHmacSha256Signature(value,key).map(b=>("0"+(b&255).toString(16)).slice(-2)).join("");}
function guestBookingEqual_(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function guestBookingToken_(token){return typeof token==="string"&&/^[a-f0-9]{64}$/.test(token);}
function guestBookingKey_(props){const key=props.getProperty("ITALY_BOOKING_GUEST_KEY");if(props.getProperty("ITALY_BOOKING_GUEST_ENABLED")!=="1"||typeof key!=="string"||key.length<64||!/^[a-f0-9]{64}$/.test(props.getProperty("ITALY_BOOKING_GUEST_PIN_MAC")||""))throw Error("認証できません");return key;}
function guestBookingSessionKey_(key,token){return BOOKING_GUEST_PREFIX+guestBookingMac_(key,"token:"+token);}
function guestBookingSession_(props,key,token,now){if(!guestBookingToken_(token))throw Error("認証できません");const exp=Number(props.getProperty(guestBookingSessionKey_(key,token)));if(!Number.isSafeInteger(exp)||exp<=now||exp>now+BOOKING_GUEST_TTL)throw Error("認証できません");return exp;}
function guestBookingUnlock_(props,key,p,now){
 if(!p||typeof p.pin!=="string"||!/^\d{4}$/.test(p.pin)||!guestBookingToken_(p.token)||Object.keys(p).sort().join(",")!=="pin,token")throw Error("認証できません");
 const guard=LockService.getScriptLock();guard.waitLock(20000);
 try{
  if(guestBookingKey_(props)!==key)throw Error("認証できません");
  const misses=Number(props.getProperty("ITALY_BOOKING_GUEST_FAILURES")||"0");
  if(!Number.isSafeInteger(misses)||misses<0||misses>=BOOKING_GUEST_MAX_FAIL)throw Error("認証できません");
  if(!guestBookingEqual_(guestBookingMac_(key,"pin:"+p.pin),props.getProperty("ITALY_BOOKING_GUEST_PIN_MAC"))){props.setProperty("ITALY_BOOKING_GUEST_FAILURES",String(misses+1));throw Error("認証できません");}
  let count=0;const entries=props.getProperties();
  for(const k of Object.keys(entries))if(k.startsWith(BOOKING_GUEST_PREFIX)){const exp=Number(entries[k]);if(!Number.isSafeInteger(exp)||exp<=now||exp>now+BOOKING_GUEST_TTL)props.deleteProperty(k);else count++;}
  const slot=guestBookingSessionKey_(key,p.token);if(props.getProperty(slot)||count>=8)throw Error("認証できません");
  const expiresAt=now+BOOKING_GUEST_TTL;props.setProperty(slot,String(expiresAt));return {ok:true,scope:"booking-read-v1",expiresAt};
 }finally{guard.releaseLock();}
}
function guestBookingTrip_(trip){
 const participants=Array.isArray(trip?.participants)&&trip.participants.length===3&&trip.participants.every(x=>typeof x==="string"&&x.length>0&&x.length<=24)?trip.participants:[];
 const bookings=Array.isArray(trip?.bookings)?trip.bookings.filter(b=>typeof b?.title==="string"&&/^(航空券|鉄道|宿泊|ツアー)(?:[｜:：\s]|$)/.test(b.title)&&typeof b.detail==="string").map(b=>({title:b.title,detail:b.detail,originals:[]})):[];
 return {participants,bookings};
}
function guestBookingDispatch_(req,props,now=Date.now()){
 if(!BOOKING_GUEST_ACTIONS.includes(req.action)||req.secret!==undefined||req.sessionToken!==undefined)throw Error("認証できません");
 const key=guestBookingKey_(props);
 if(req.action==="guestBookingUnlock"){if(req.guestToken!==undefined)throw Error("認証できません");return guestBookingUnlock_(props,key,req.payload,now);}
 const expiresAt=guestBookingSession_(props,key,req.guestToken,now);
 if(req.action==="guestBookingRevoke"){props.deleteProperty(guestBookingSessionKey_(key,req.guestToken));return {ok:true,scope:"booking-read-v1",expiresAt};}
 if(req.action==="guestBookingOriginal")throw Error("認証できません");
 const trip=guestBookingTrip_(trip_(spreadsheet_()));
 if(req.action==="guestBookingTrip")return {ok:true,scope:"booking-read-v1",expiresAt,trip};
 throw Error("認証できません");
}
// Run ONLY from the owner Apps Script editor; never exposed by doPost.
// Set a fresh 4-digit value in private script properties, run, then the input property is deleted.
function enableBookingGuest(){
 const ss=spreadsheet_();
 sheet_(ss);
 const data=guestBookingTrip_(trip_(ss));
 if(!data.bookings.length)throw Error("予約明細を確認してください");
 const props=PropertiesService.getScriptProperties();
 if((props.getProperty("ITALY_ACCESS_KEY")||"").length<8)throw Error("既存の支出設定を確認してください");
 configureBookingGuest_();
 props.setProperty("ITALY_BOOKING_GUEST_ENABLED","1");
 console.log("予約閲覧を有効化しました。対象明細 "+data.bookings.length+" 件。");
}
function disableBookingGuest(){
 PropertiesService.getScriptProperties().setProperty("ITALY_BOOKING_GUEST_ENABLED","0");
}
function configureBookingGuest_(){
 const props=PropertiesService.getScriptProperties(),guard=LockService.getScriptLock();guard.waitLock(20000);
 try{
  const pin=props.getProperty("ITALY_BOOKING_GUEST_SETUP_PIN");if(typeof pin!=="string"||!/^\d{4}$/.test(pin))throw Error("新しい4桁を設定してください");
  const key=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,"");
  props.setProperties({"ITALY_BOOKING_GUEST_ENABLED":"0","ITALY_BOOKING_GUEST_KEY":key,"ITALY_BOOKING_GUEST_PIN_MAC":guestBookingMac_(key,"pin:"+pin),"ITALY_BOOKING_GUEST_FAILURES":"0"});
  props.deleteProperty("ITALY_BOOKING_GUEST_SETUP_PIN");
  for(const k of Object.keys(props.getProperties()))if(k.startsWith(BOOKING_GUEST_PREFIX))props.deleteProperty(k);
 }finally{guard.releaseLock();}
}
// Owner-only emergency reset. Does not modify expense access or data.
function resetBookingGuestAttempts(){const guard=LockService.getScriptLock();guard.waitLock(20000);try{PropertiesService.getScriptProperties().setProperty("ITALY_BOOKING_GUEST_FAILURES","0");}finally{guard.releaseLock();}}
