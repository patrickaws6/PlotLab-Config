export async function retry(fn){
 for(let i=0;i<3;i++)try{return await fn()}catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,250*(i+1)))}
}
