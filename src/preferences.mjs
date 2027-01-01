import {displayNames} from './timeline.mjs?v=20261231-9';
export const SESSION_KEY='italy-2027.session.v1', NAMES_KEY='italy-2027.names.v1', MAX_AGE=7*86400000;
const tokenOK=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
const storage=()=>{try{return globalThis.localStorage;}catch{return null;}};
export function newToken(cryptoImpl=globalThis.crypto){return Array.from(cryptoImpl.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
export function validSession(s,now=Date.now()){return s&&tokenOK(s.token)&&Number.isSafeInteger(s.expiresAt)&&s.expiresAt>now&&s.expiresAt<=now+MAX_AGE;}
export function readSession(st=storage(),now=Date.now()){try{const s=JSON.parse(st?.getItem(SESSION_KEY)||'null');if(validSession(s,now))return {token:s.token,expiresAt:s.expiresAt};st?.removeItem(SESSION_KEY);}catch{}return null;}
export function writeSession(s,st=storage(),now=Date.now()){if(!validSession(s,now)||!st)return false;try{st.setItem(SESSION_KEY,JSON.stringify({token:s.token,expiresAt:s.expiresAt}));return true;}catch{return false;}}
export function clearSession(st=storage()){try{st?.removeItem(SESSION_KEY);}catch{}}
export function readNames(st=storage()){try{const v=JSON.parse(st?.getItem(NAMES_KEY)||'null');return displayNames(Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string')?v:[]);}catch{return displayNames([]);}}
export function writeNames(v,st=storage()){if(!st)return false;try{st.setItem(NAMES_KEY,JSON.stringify(displayNames(v)));return true;}catch{return false;}}
export function clearNames(st=storage()){try{st?.removeItem(NAMES_KEY);}catch{}}

export const readChecks=()=>JSON.parse(storage()?.getItem('italyChecksV1')||'[]');
export const writeChecks=indices=>storage().setItem('italyChecksV1',JSON.stringify(indices));
export const readTheme=()=>storage()?.getItem('italyThemeV1')==='dark';
export const writeTheme=dark=>storage()?.setItem('italyThemeV1',dark?'dark':'light');
