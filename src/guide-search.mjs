const norm=x=>String(x??'').normalize('NFKC').toLowerCase()
 .replace(/ティボリ/g,'ティヴォリ').replace(/イタロ/g,'italo').replace(/ポンペイ遺跡/g,'ポンペイ')
 .replace(/コロッセウム/g,'コロッセオ').replace(/スーツケース|キャリー/g,'荷物')
 .replace(/乗り換え|乗継ぎ?|乗換/g,'乗り継ぎ').replace(/預かり/g,'預け')
 .replace(/0?([23])月0?(\d{1,2})日/g,'$1/$2').replace(/0?([23])\/0?(\d{1,2})/g,'$1/$2');
const topics=[
 [/帰国日|最終日|空港まで|空港へ|レオナルド|leonardo|キーポイント|kipoint|15時以降/,8],
 [/italo|smart|荷物.{0,4}(制限|サイズ|上限|大きさ)|大型荷物/,5],
 [/ポンペイ|周遊鉄道/,4],[/集合|アマルフィ.*ツアー|starhotels/,3],
 [/コロッセオ|フォロ・ロマーノ/,6],[/ティヴォリ|ヴィラ・デステ|水オルガン/,7],
 [/到着夜|タクシー|往路.*(仁川|乗り継ぎ)/,1],[/帰りの.*乗り継ぎ|復路.*仁川|乗り継ぎ.*90分/,9],
 [/ナポリ到着|8335/,2]
];
const terms='荷物 預け 乗り継ぎ ローマ ナポリ 鉄道 仁川 空港 地下鉄 タッチ決済 水オルガン 噴水 パンテオン トレビ 料金 入口 イタリア語 タクシー 遅延 コロッセオ ポンペイ ティヴォリ パスタ カルボナーラ ピッツァ ピザ カフェ 食事 菓子 アマルフィ リッチャ 会計 買い物 営業時間 グルメ お土産 持ち物 ホテル 駅 チケット 列車 予約 集合 雨 番線 別々 乗車券'.split(' ');
export function findGuide(question,records){
 const q=norm(question).trim();
 if(!q||q.length>400)return [];
 const category=[[/荷物|預け|ホテル|宿泊/,'hotels'],[/鉄道|列車|乗り継ぎ|電車|駅|日程|予定/,'days'],[/食事|料理|ピザ|ピッツァ|レストラン|グルメ/,'restaurants'],[/お土産|買い物/,'souvenirs'],[/観光|入場/,'facilities'],[/持ち物|服装/,'packing'],[/会計|地下鉄|タッチ決済|番線/,'basics']].find(([r])=>r.test(q))?.[1];
 const tokens=[...new Set([...q.split(/[\s?、。！!]+/).filter(x=>x.length>1),...terms.filter(x=>q.includes(x))])];
 const day=topics.find(([re])=>re.test(q))?.[1];
 const date=q.match(/(?:^|[^\d])([23]\/\d{1,2})(?!\d)/)?.[1];
 return records.map(r=>{
  const title=norm(r.title),body=norm(r.text);
  let score=category===r.id?1:0;
  if(title&&q.includes(title))score+=24;
  if(date&&title.startsWith(date+'('))score+=80;
  if(day&&day===r.day)score+=36;
  for(const t of tokens)score+=(title.includes(t)?9:0)+(body.includes(t)?3:0);
  if(r.phrase&&/イタリア語|何て|なんて|言い方/.test(q)&&score>1)score+=12;
  return {...r,score};
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
}