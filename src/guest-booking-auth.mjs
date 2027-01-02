import {gasURL} from './travel.mjs';
import {GUEST_BOOKING_ENDPOINT} from './guest-booking-config.mjs';
const STORAGE='italy-guest-booking-v1',TTL=12*60*60*1000,SCOPE='booking-read-v1';
const tokenOK=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
export function guestEndpoint(value=GUEST_BOOKING_ENDPOINT){try{const url=gasURL(value);return new URL(url).hostname==='script.google.com'?url:null;}catch{return null;}}
export function readGuestBooking(storage=sessionStorage,endpoint=guestEndpoint(),now=Date.now()){try{const s=JSON.parse(storage.getItem(STORAGE)||'null');return endpoint&&s?.endpoint===endpoint&&tokenOK(s.token)&&Number.isSafeInteger(s.expires)&&s.expires>now&&s.expires<=now+TTL?s:null;}catch{return null;}}
export function clearGuestBooking(storage=sessionStorage){try{storage.removeItem(STORAGE)}catch{}}
async function call(endpoint,action,payload={},token,fetcher=fetch){
 if(!guestEndpoint(endpoint))throw Error('予約専用接続が未設定です');
 const body={action,payload,...(token?{guestToken:token}:{})};
 const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),credentials:'omit',cache:'no-store',keepalive:action==='guestBookingRevoke',redirect:'follow',referrerPolicy:'no-referrer'});
 let r;try{r=await response.json()}catch{throw Error('予約情報に接続できません')}
 if(!response.ok||r?.ok!==true||r.scope!==SCOPE)throw Error('予約情報を認証できません。入力内容を確認してください。');
 return r;
}
export async function unlockGuestBooking(pin,{storage=sessionStorage,endpoint=guestEndpoint(),fetcher=fetch,random=crypto,now=Date.now()}={}){
 if(!/^\d{4}$/.test(pin)||!endpoint)throw Error('4桁の予約パスワードを確認してください');
 clearGuestBooking(storage);
 const token=Array.from(random.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const r=await call(endpoint,'guestBookingUnlock',{pin,token},null,fetcher);
 if(!Number.isSafeInteger(r.expiresAt)||r.expiresAt<=now||r.expiresAt>now+TTL+60000)throw Error('予約認証の期限が不正です');
 const s={endpoint,token,expires:Math.min(r.expiresAt,now+TTL)};storage.setItem(STORAGE,JSON.stringify(s));return s;
}
function assertGuest(storage,s){if(!s||readGuestBooking(storage,s.endpoint)?.token!==s.token)throw Error('予約認証が終了しました');}
export async function readGuestTrip(s,storage=sessionStorage,fetcher=fetch){assertGuest(storage,s);const r=await call(s.endpoint,'guestBookingTrip',{},s.token,fetcher);assertGuest(storage,s);if(!Array.isArray(r.trip?.bookings)||!Array.isArray(r.trip?.participants))throw Error('予約情報の形式が不正です');return r.trip;}
export async function fetchGuestOriginal(s,id,storage=sessionStorage,fetcher=fetch){assertGuest(storage,s);if(!/^[A-Za-z0-9_-]{10,120}$/.test(id))throw Error('原本IDが不正です');const r=await call(s.endpoint,'guestBookingOriginal',{id},s.token,fetcher);assertGuest(storage,s);const o=r.original;if(!o||o.id!==id||!['application/pdf','image/jpeg','image/png'].includes(o.mime)||typeof o.base64!=='string'||o.base64.length>6666668)throw Error('原本の形式が不正です');const bytes=Uint8Array.from(atob(o.base64),x=>x.charCodeAt(0));const sig=o.mime==='application/pdf'?[37,80,68,70,45]:o.mime==='image/png'?[137,80,78,71,13,10,26,10]:[255,216,255];if(bytes.length<8||bytes.length>5000000||!sig.every((v,i)=>bytes[i]===v))throw Error('原本の形式が不正です');return {blob:new Blob([bytes],{type:o.mime}),extension:o.mime==='application/pdf'?'pdf':o.mime==='image/png'?'png':'jpg'};}
export async function revokeGuestBooking(s,storage=sessionStorage,fetcher=fetch){clearGuestBooking(storage);if(!s)return;try{await call(s.endpoint,'guestBookingRevoke',{},s.token,fetcher)}catch{/* client state is already removed; server token expires independently */}}
