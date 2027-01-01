// Only explicit lodging ranges; never infer a reservation from a city name.
export function hotelForDate(bookings,date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return [];
 const year=date.slice(0,4);
 return (Array.isArray(bookings)?bookings:[]).filter(b=>{
 if(!b?.hotel)return false;
 const m=String(b.detail||'').match(/(\d{1,2})\/(\d{1,2})チェックイン[〜～](\d{1,2})\/(\d{1,2})チェックアウト/);
 if(!m)return false;
 const fmt=(y,mo,d)=>y+'-'+mo.padStart(2,'0')+'-'+d.padStart(2,'0');
 const start=fmt(year,m[1],m[2]),end=fmt(year,m[3],m[4]);
 return start<end&&date>=start&&date<end;
 });
}
export function hasServerNames(t){return Array.isArray(t?.participants)&&t.participants.length===3&&t.participants.every(n=>typeof n==='string'&&n.trim().length>0);}
export function stepDay(days,today,index,delta){
 const current=days.findIndex(d=>d.date===today);
 const base=index??(current>=0?current:today>days.at(-1)?.date?days.length:-1);
 return Math.max(-1,Math.min(days.length-1,base+delta));
}
export const CITY_SPOTS={
 'ローマ':['コロッセオ','フォロ・ロマーノ','パンテオン','トレビの泉','ナヴォーナ広場','バチカン美術館'],
 'ナポリ':['ナポリ旧市街','サンタ・キアーラ教会','サン・グレゴリオ・アルメーノ','プレビシート広場'],
 'アマルフィ':['アマルフィ大聖堂','ポジターノ','ソレント'],
 'ティボリ':['ヴィラ・デステ','ヴィラ・アドリアーナ']
};
export function cityMapURL(city,spot){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(spot+' '+city+' Italy');}
