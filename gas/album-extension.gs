// Existing deployment only. Store one encrypted snapshot per photo.
function albumEnabled_(p){
 const id=p.getProperty("ITALY_ALBUM_FOLDER_ID");
 return p.getProperty("ITALY_ALBUM_ENABLED")==="1" && /^[A-Za-z0-9_-]{10,120}$/.test(id||"") &&
   !["ITALY_RECEIPT_FOLDER_ID","ITALY_ORIGINALS_FOLDER_ID"].some(k=>p.getProperty(k)===id);
}
function albumAction_(action,p,env){
 return env.lock(function(){
  const folder=env.folder();
  if(!env.privateAccess(folder)||folder.isTrashed())throw Error("PERMISSION");
  const pattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
  const files=folder.getFiles(), rows=[],seen=new Set();
  let selected=null;
  while(files.hasNext()){
   const f=files.next(),name=f.getName(),id=name.slice(6);
   if(!name.startsWith("album-")||!pattern.test(id)||seen.has(id)||!env.privateAccess(f)||f.isTrashed()||f.getSize()>2065564||rows.length>=30)throw Error("PERMISSION");
   seen.add(id);rows.push({id,size:f.getSize()});
   if(p.id===id)selected=f;
  }
  if(action==="albumList")return {rows};
  if(typeof p.id!=="string"||!pattern.test(p.id))throw Error("INVALID");
  if(action==="albumGet"){
   if(!selected)throw Error("INVALID");
   return {id:p.id,base64:Utilities.base64Encode(selected.getBlob().getBytes())};
  }
  if(!["albumPut","albumDelete"].includes(action)||typeof p.base64!=="string"||p.base64.length>2754088)throw Error("INVALID");
  const bytes=env.decode(p.base64);
  if(bytes.length<36||bytes.length>2065564||bytes.slice(0,8).join()!=="73,84,50,55,65,76,66,49")throw Error("INVALID");
  if(selected){
   if(env.digest(selected.getBlob().getBytes())!==env.digest(bytes))throw Error("CONFLICT");
   if(action==="albumDelete")selected.setTrashed(true);
   return {id:p.id};
  }
  if(action==="albumDelete"||rows.length>=30)throw Error("SIZE");
  const file=folder.createFile(env.blob(bytes,"application/octet-stream","album-"+p.id));
  if(!env.privateAccess(file)||env.digest(file.getBlob().getBytes())!==env.digest(bytes)){
   file.setTrashed(true);throw Error("PERMISSION");
  }
  return {id:p.id};
 });
}
