import {gasClient,gasURL} from './travel.mjs';
export const SESSION='italy-expense-session-v3';
export function readBookingSession(storage,now=Date.now()){
 try{const s=JSON.parse(storage.getItem(SESSION)||'null');if(!s||!Number.isSafeInteger(s.expires)||s.expires<=now||s.expires>now+604800000||!/^[a-f0-9]{64}$/.test(s.token)||new URL(gasURL(s.url)).hostname!=='script.google.com')return null;return s}catch{return null}
}
export async function readPrivateTrip(s,fetcher=fetch){
 const c=gasClient(s.url,{sessionToken:s.token},fetcher);await c('healthcheck');const r=await c('trip');if(!Array.isArray(r.trip?.bookings))throw Error('予約情報の形式を確認してください');return {participants:Array.isArray(r.trip.participants)?r.trip.participants:[],bookings:r.trip.bookings.filter(b=>typeof b.title==='string'&&typeof b.detail==='string').map(b=>({title:b.title,detail:b.detail,originals:Array.isArray(b.originals)?b.originals:[]}))};
}

export async function readBookingTrip(s,fetcher=fetch){return (await readPrivateTrip(s,fetcher)).bookings.map(({title,detail})=>({title,detail}));}
