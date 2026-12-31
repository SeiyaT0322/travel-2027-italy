export const PACKING_GROUPS={
  "衣類": [
    "服（上下）",
    "ベルト",
    "下着",
    "靴下",
    "サンダル、スリッパ",
    "寝間着",
    "タオル（余分）",
    "靴（余分）",
    "機内用枕",
    "アイマスク",
    "着圧ソックス",
    "防寒用品（手袋・マフラー）",
    "歩きやすい靴",
    "防風・防水の上着"
  ],
  "機械類": [
    "スマホ・充電器",
    "スマホスタンド",
    "充電ケーブル（USB-C・Lightning等）",
    "PC・タブレット",
    "モバイルバッテリー",
    "モバイルWi-Fi",
    "変圧器",
    "変換プラグ（C/F/L対応を確認）",
    "イヤホン",
    "eSIM・海外ローミング設定"
  ],
  "貴重品": [
    "パスポート",
    "財布・身分証明書",
    "クレジットカード",
    "現地用の財布",
    "日本円・現地通貨用の現金",
    "メガネ",
    "鍵",
    "スリ防止グッズ",
    "航空券・宿・鉄道・ツアーの予約原本（オフライン）",
    "海外旅行保険の連絡先"
  ],
  "医薬品": [
    "風邪薬、頭痛薬",
    "絆創膏",
    "腹痛薬",
    "のどあめ",
    "体温計",
    "酔い止め",
    "花粉症の薬",
    "常用薬・処方薬"
  ],
  "食料品": [
    "インスタント食、飲み物",
    "出汁",
    "おかし",
    "個包装の調味料"
  ],
  "日用品": [
    "歯ブラシ",
    "リップクリーム",
    "保湿クリーム・ハンドクリーム",
    "爪切り",
    "折りたたみ傘",
    "マスク",
    "ティッシュ",
    "ウエットティッシュ",
    "ひげ剃り・カミソリ",
    "ハンガー",
    "耳栓",
    "プチプチシート",
    "ジップロック",
    "新聞（壊れやすいもの用）",
    "トイレ用の除菌シート、便座シート",
    "紙皿、割り箸",
    "プラスチックのフォーク・スプーン",
    "食器用スポンジ・洗剤",
    "ビニール袋小（ラップ代わり、ゴミ入れなど）",
    "ビニール袋大（45L。スーツケースカバーやカッパ代わり）",
    "日焼け止め",
    "エコバッグ",
    "シャンプー、トリートメント、ボディソープ",
    "機内での暇つぶし",
    "機内用のバッグ"
  ]
};
const valid=new Set(Object.entries(PACKING_GROUPS).flatMap(([g,names])=>names.map(n=>g+':'+n)));
export const PACKING_KEY='italy-2027-packing-v1';
export function loadPacking(storage){try{const s=storage??globalThis.localStorage;const data=JSON.parse(s.getItem(PACKING_KEY)||'[]');return new Set(Array.isArray(data)?data.filter(x=>valid.has(x)):[]);}catch{return new Set();}}
export function savePacking(checked,storage){try{const s=storage??globalThis.localStorage;s.setItem(PACKING_KEY,JSON.stringify([...checked].filter(x=>valid.has(x))));return true;}catch{return false;}}
export function calendarDays(days){if(!Array.isArray(days))return [];return days.map((d,i)=>({date:typeof d?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d.date)?d.date:'',title:String(d?.title??''),detail:String(d?.detail??''),i})).sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date):a.i-b.i);}
export function bookingGroups(bookings){const out={air:[],rail:[],hotel:[],tour:[],other:[]};for(const b of Array.isArray(bookings)?bookings:[]){const key=String(b?.title??'').split('｜')[0];const cats=new Map([['航空券','air'],['鉄道','rail'],['宿泊','hotel'],['ツアー','tour']]);const cat=cats.get(key)||'other';out[cat].push(b);}return out;}
export function budgetEstimate(daily,days,rate){if(String(daily).trim()===''||String(days).trim()==='')return null;const n=Number(daily),d=Number(days),r=Number(rate);if(!Number.isFinite(n)||n<0||n>10000||!Number.isInteger(d)||d<0||d>90)return null;const eur=Math.round(n*100)*d*3/100;return {eur,yen:String(rate).trim()!==''&&Number.isFinite(r)&&r>0&&r<=10000?Math.round(eur*r):null};}
