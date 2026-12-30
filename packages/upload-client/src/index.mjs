export async function send(url,token,blob){
 return fetch(url,{method:'POST',headers:{'X-Session':token,'Content-Type':blob.type},body:blob})
}
