import {retry} from '@plotlab/net-retry'
export const render=row=>retry(async()=>{
 const r=await fetch((process.env.PDF_URL||'http://127.0.0.1:3004')+'/render',{method:'POST',body:JSON.stringify(row),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('Renderer failed')
 return Buffer.from(await r.arrayBuffer())
})
