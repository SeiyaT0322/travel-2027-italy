// Staged extension only. Invoke from existing authenticated dispatcher, never expose directly.
function receiptUpload_(request, authorized, env) {
 if(authorized!==true)throw Error('AUTH');
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(request.id)||!['image/jpeg','image/png'].includes(request.mime)||typeof request.base64!=='string'||request.base64.length>2800000||!(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(request.base64)))throw Error('INVALID');
 const bytes=env.decode(request.base64);
 if(bytes.length<8||bytes.length>2000000)throw Error('SIZE');
 const b=bytes.map(x=>x&255);
 if(request.mime==='image/jpeg'?!(b[0]===255&&b[1]===216&&b[2]===255):![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))throw Error('FORMAT');
 return env.lock(function(){const folder=env.folder();if(!env.privateAccess(folder))throw Error('PERMISSION');const name='receipt-'+request.id.toLowerCase();const old=folder.getFilesByName(name);if(old.hasNext()){const f=old.next();if(old.hasNext()||!env.privateAccess(f)||env.digest(f.getBlob().getBytes())!==env.digest(bytes))throw Error('CONFLICT');return {id:f.getId()};}const f=folder.createFile(env.blob(bytes,request.mime,name));if(!env.privateAccess(f)){f.setTrashed(true);throw Error('PERMISSION');}return {id:f.getId()};});
}
