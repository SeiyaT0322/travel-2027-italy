import {gasClient,gasURL} from './travel.mjs';
export const SESSION='italy-expense-session-v3';
export function readBookingSession(storage,now=Date.now()){
 try{const s=JSON.parse(storage.getItem(SESSION)||'null');if(!s||!Number.isSafeInteger(s.expires)||s.expires<=now||s.expires>now+604800000||!/^[a-f0-9]{64}$/.test(s.token)||new URL(gasURL(s.url)).hostname!=='script.google.com')return null;return s}catch{return null}
}
export async function readPrivateTrip(s,fetcher=fetch){
 const c=gasClient(s.url,{sessionToken:s.token},fetcher);await c('healthcheck');const r=await c('trip');if(!Array.isArray(r.trip?.bookings))throw Error('予約情報の形式を確認してください');const lock=r.trip.bookings.find(b=>b.title==='__booking_screen_lock_v1');let unlock;try{unlock=JSON.parse(lock?.detail||'null')}catch{}return {participants:Array.isArray(r.trip.participants)?r.trip.participants:[],bookings:r.trip.bookings.filter(b=>b.title!=='__booking_screen_lock_v1'&&typeof b.title==='string'&&typeof b.detail==='string').map(b=>({title:b.title,detail:b.detail,originals:Array.isArray(b.originals)?b.originals:[]})),...(unlock?{unlock}:{})};
}

export async function readBookingTrip(s,fetcher=fetch){return (await readPrivateTrip(s,fetcher)).bookings.map(({title,detail})=>({title,detail}));}

// Secondary device screen lock, never a replacement for server GAS authentication.
const UNLOCK='italy-booking-screen-v1',TTL=12*60*60*1000;
const hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('');
const unhex=s=>Uint8Array.from(s.match(/../g),b=>parseInt(b,16));
const fingerprint=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.token)));
export async function verifyBookingPin(pin,config){
 if(!/^\d{4}$/.test(pin)||!config||!/^[a-f0-9]{32}$/.test(config.salt)||!/^[a-f0-9]{64}$/.test(config.digest)||config.iterations!==150000)return false;
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 const digest=hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(config.salt),iterations:config.iterations,hash:'SHA-256'},key,256));
 return digest===config.digest;
}
export async function markBookingUnlock(s,storage=sessionStorage,now=Date.now()){storage.setItem(UNLOCK,JSON.stringify({expires:Math.min(s.expires,now+TTL),fingerprint:await fingerprint(s)}))}
export async function isBookingUnlocked(s,storage=sessionStorage,now=Date.now()){try{const v=JSON.parse(storage.getItem(UNLOCK)||'null');return !!s&&s.expires>now&&v?.expires>now&&v.expires<=Math.min(s.expires,now+TTL)&&v.fingerprint===await fingerprint(s)}catch{return false}}
export function clearBookingUnlock(storage=sessionStorage){try{storage.removeItem(UNLOCK)}catch{}}
