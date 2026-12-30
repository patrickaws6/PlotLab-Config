import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import path from 'node:path'
const root=process.cwd()
const env={...process.env,PORT:'',BIND:'127.0.0.1',MONGODB_URI:'',BUCKET:'',PDF_URL:'',ADMIN_KEY:'',USER_KEY:'',DATA_DIR:path.join(root,'data','proxy-smoke')}
const children=[]
async function start(args,cwd=root){
 const child=spawn(process.execPath,args,{cwd,env,stdio:['ignore','pipe','inherit']})
 children.push(child)
 let signal=''
 const started=new Promise(resolve=>child.stdout.on('data',b=>{
  signal+=b.toString()
  if(/ready|Local:/.test(signal))resolve()
 }))
 await Promise.race([started,once(child,'exit').then(()=>{throw Error('Server failed to start')})])
}
try{
 for(const n of ['pdf-renderer','core-services','admin-services'])await start(['services/'+n+'/dist/server.js'])
 for(const [app,port,route,who,code] of [['web-ui',8080,'/api/v2','agent','123456'],['admin-ui',8090,'/admin-api','admin','654321']]){
  await start([path.join(root,'node_modules/vite/bin/vite.js'),'dev'],path.join(root,'apps',app))
  const url='http://127.0.0.1:'+port
  assert.equal((await fetch(url)).status,200)
  assert.equal((await fetch(url+'/src/routes/+page.svelte')).status,200)
  assert.equal((await (await fetch(url+route+'/health')).json()).status,'up')
  const r=await fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'challenge',who,code})})
  assert.ok((await r.json()).demoOtp)
  console.log(app,port,route,'page, health and challenge passed')
 }
}finally{
 for(const child of children)child.kill()
}
