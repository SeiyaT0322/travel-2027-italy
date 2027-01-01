const ORIGIN = "https://seiyat0322.github.io";
const GAS_URL = "https://script.google.com/macros/s/AKfycbwv1NvSKHnxKpIQR-dzjmu_cmUBUNNTeaLd_ptOhDFdyYCIszOLdsjeGGbq3OdwCJBmKQ/exec";
const HEADERS = {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
function json(data,status=200,origin=""){
  const headers = new Headers(HEADERS);
  if(origin===ORIGIN){ headers.set("Access-Control-Allow-Origin",ORIGIN); headers.set("Vary","Origin"); }
  return new Response(JSON.stringify(data),{status,headers});
}
export default {
  async fetch(request){
    const origin=request.headers.get("Origin")||"";
    const url=new URL(request.url);
    if(request.method==="OPTIONS"){
      if(origin!==ORIGIN)return json({ok:false,error:"許可されていないサイトです"},403);
      return new Response(null,{status:204,headers:{
        "Access-Control-Allow-Origin":ORIGIN,
        "Access-Control-Allow-Methods":"POST, OPTIONS",
        "Access-Control-Allow-Headers":"Content-Type",
        "Access-Control-Max-Age":"600",
        "Vary":"Origin"
      }});
    }
    if(request.method==="GET" && (url.pathname==="/" || url.pathname==="/health")){
      return json({ok:true,service:"italy-expenses-proxy",version:1},200,origin);
    }
    if(request.method!=="POST" || !["","/","/expenses"].includes(url.pathname))
      return json({ok:false,error:"Not found"},404,origin);
    if(origin && origin!==ORIGIN)return json({ok:false,error:"許可されていないサイトです"},403);
    try{
      const body=await request.text();
      if(body.length>20000)return json({ok:false,error:"リクエストが不正です"},413,origin);
      const upstream=await fetch(GAS_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body,redirect:"follow"});
      const text=await upstream.text();
      let data;
      try{data=JSON.parse(text);}catch(_){return json({ok:false,error:"GASがJSON以外を返しました"},502,origin);}
      return json(data,data.ok?200:400,origin);
    }catch(_){return json({ok:false,error:"保存先との通信に失敗しました"},503,origin);}
  }
};
