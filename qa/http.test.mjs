import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import {handler as image} from '@plotlab/image-processor'
import {handler as video} from '@plotlab/video-processor'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
const external=process.env.COMPOSE_TEST==='yes'
test('core, admin, shared state, migrations, role separation and PDF service',{timeout:45000},async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'plotlab-'))
 const env={...process.env,PORT:'',DATA_DIR:dir,BUCKET:'',MONGODB_URI:'',USER_KEY:'',ADMIN_KEY:'',BIND:'127.0.0.1',PDF_URL:''}
 const children=[]
 t.after(async()=>{for(const c of children)c.kill();await fs.rm(dir,{recursive:true,force:true})})
 if(!external){
  for(let i=0;i<2;i++)execFileSync(process.execPath,['database/scripts/migrate.mjs'],{env})
  for(const name of ['core-services','admin-services','pdf-renderer']){
   const c=spawn(process.execPath,['services/'+name+'/src/index.mjs'],{env,stdio:['ignore','pipe','inherit']})
   children.push(c)
   await Promise.race([once(c.stdout,'data'),once(c,'exit').then(()=>{throw Error('Startup failed')})])
  }
 }
 async function call(admin,data,token=''){
  const url=admin?'http://127.0.0.1:3002/admin-api':'http://127.0.0.1:3000/api/v2'
  return fetch(url,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json','X-Session':token}})
 }
 async function login(who){
  const admin=who==='admin'
  const {id,demoOtp:otp}=await (await call(admin,{op:'challenge',who,code:admin?'654321':'123456'})).json()
  const {token}=await (await call(admin,{op:'login',id,otp})).json()
  assert.ok(token)
  assert.equal((await call(admin,{op:'login',id,otp})).status,403)
  return token
 }
 const token=await login('agent'),a=await login('admin')
 assert.equal((await call(true,{op:'list'},token)).status,401)
 const items=JSON.parse(await fs.readFile('database/seeds/sample.json'))
 assert.equal((await call(true,{op:'bulk',items},a)).status,200)
 const rows=(await (await call(false,{op:'list'},token)).json()).rows
 assert.ok(rows.find(r=>r.title===items[0].title))
 for(const operation of [{op:'pdf',id:1},{op:'pay',id:'demo-234'},{op:'invoice',id:'demo-234'}]){
  const response=await call(false,operation,token)
  assert.equal(response.status,200)
  if(operation.op!=='pay')assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii',0,4),'%PDF')
 }
})
test('image renditions and video output',async()=>{
 const jpg=await sharp({create:{width:80,height:60,channels:3,background:'red'}}).jpeg().toBuffer()
 const res=await image({base64:jpg.toString('base64')})
 assert.ok(res.thumb&&res.card&&res.detail&&res.blurhash)
 const clip=execFileSync(ffmpeg.path,['-loglevel','error','-f','lavfi','-i','color=red:size=96x64:duration=0.3','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'])
 const media=await video({base64:clip.toString('base64')})
 assert.ok(media.poster&&media.video)
})