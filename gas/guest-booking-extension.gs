// STAGED ONLY: merge into the existing Italy GAS after comparing live source.
// No guest action may enter the ordinary expense/session dispatcher.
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
 const bookings=Array.isArray(trip?.bookings)?trip.bookings.filter(b=>typeof b?.title==="string"&&/^(航空券|鉄道|宿泊|ツアー)(?:[｜:：\s]|$)/.test(b.title)&&typeof b.detail==="string").map(b=>({title:b.title,detail:b.detail,originals:(Array.isArray(b.originals)?b.originals:[]).filter(o=>o?.sharedWithTrip===true&&typeof o.url==="string"&&/^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{10,120}\/view$/.test(o.url)).map(o=>({title:typeof o.title==="string"?o.title.slice(0,100):"予約原本",url:o.url,sharedWithTrip:true}))})):[];
 return {participants,bookings};
}
function guestBookingDispatch_(req,props,now=Date.now()){
 if(!BOOKING_GUEST_ACTIONS.includes(req.action)||req.secret!==undefined||req.sessionToken!==undefined)throw Error("認証できません");
 const key=guestBookingKey_(props);
 if(req.action==="guestBookingUnlock"){if(req.guestToken!==undefined)throw Error("認証できません");return guestBookingUnlock_(props,key,req.payload,now);}
 const expiresAt=guestBookingSession_(props,key,req.guestToken,now);
 if(req.action==="guestBookingRevoke"){props.deleteProperty(guestBookingSessionKey_(key,req.guestToken));return {ok:true,scope:"booking-read-v1",expiresAt};}
 if(req.action==="guestBookingOriginal"&&props.getProperty("ITALY_ORIGINALS_ENABLED")!=="1")throw Error("認証できません");
 const trip=guestBookingTrip_(trip_(spreadsheet_()));
 if(req.action==="guestBookingTrip")return {ok:true,scope:"booking-read-v1",expiresAt,trip};
 return {ok:true,scope:"booking-read-v1",expiresAt,original:originalRead_(trip,req.payload?.id,originalEnvironment_(props))};
}
// Run ONLY from the owner Apps Script editor; never exposed by doPost.
// Set a fresh 4-digit value in private script properties, run, then the input property is deleted.
function configureBookingGuest(){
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
