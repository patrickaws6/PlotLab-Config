import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomInt,randomUUID} from 'node:crypto'
import {act} from '@plotlab/domain'
import {read,save} from '@plotlab/database'
import {render} from '@plotlab/pdf-client'
import {images} from '@plotlab/media'
import {roles} from '@plotlab/constants'
const codes={admin:'654321',agent:'123456',brand:'123456'}
import {routes} from '@plotlab/api-specs'
import {log} from '@plotlab/observability'
import {checkout} from '@plotlab/v2-mock'
import {verified} from '@plotlab/validators'
import {publish} from '@plotlab/pubsub'
import jwt from 'jsonwebtoken'
import {handler as dispatch} from '@plotlab/notification-dispatcher'
export function serve(role){
const admin=role==='admin'
const cloud=!!process.env.BUCKET
const key=admin?process.env.ADMIN_KEY:process.env.USER_KEY
if(cloud&&!key)throw Error('No access key')
const secret=key||randomUUID()
const challenges=new Map()
let attempts=0
setInterval(()=>{attempts=0;challenges.clear()},300000).unref()
let tail=Promise.resolve()
async function handle(req,res){
  const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
  res.setHeader('Cache-Control','no-store')
  if(['/health',routes[role]+'/health'].includes(req.url))return reply(200,{status:'up',release:process.env.RELEASE||'local'})
  if(req.method==='GET'){
    const path=req.url.split('?')[0]
    const asset=['/','/admin'].includes(path)?'index.html':path.slice(1)
    if(asset.endsWith('.map'))return reply(404,'Private build artifact')
    if(asset!=='index.html'&&!/^_app\/[a-zA-Z0-9_./-]+$/.test(asset)||asset.includes('..'))return reply(404,'Unknown asset')
    const mime={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'}
    try{
      const bytes=await readFile(new URL('../../../apps/'+(admin?'admin':'web')+'-ui/build/'+asset,import.meta.url))
      res.setHeader('Content-Type',mime[asset.split('.').pop()]||'application/octet-stream')
      return res.end(bytes)
    }catch{return reply(404,'Run npm run build to generate PlotLab UI assets')}
  }
  if(req.method!=='POST'||req.url!==routes[role])return reply(404,'Unknown route')

  let size=0,parts=[]
  for await(const part of req){size+=part.length;if(size>3000000)return reply(413,'Too large');parts.push(part)}
  const body=Buffer.concat(parts)
  const token=req.headers['x-session']
  let session;try{session=jwt.verify(token,secret,{audience:role,algorithms:['HS256']})}catch{}
  if(req.headers['content-type']==='image/jpeg'){
    if(!session||session.expires<Date.now()||admin!==(session.who==='admin'))return reply(401,'Sign in')
    const out=(await images(body)).card
    res.setHeader('Content-Type','image/webp');return res.end(out)
  }
  if(req.headers['content-type']!=='application/json')return reply(415,'Expected JSON')
  const input=JSON.parse(body)
  if(input.op==='challenge'){
    if(++attempts>60)return reply(429,'Try again later')
    if(!roles.includes(input.who)||admin!==(input.who==='admin')||input.code!==(key||codes[input.who]))return reply(403,'Wrong role or code')
    const id=randomUUID(),otp=String(randomInt(100000,1000000))
    challenges.set(id,{who:input.who,otp,until:Date.now()+120000})
    return reply(200,{id,demoOtp:otp})
  }
  if(input.op==='login'){
    const c=challenges.get(input.id);challenges.delete(input.id)
    if(!c||c.until<Date.now()||input.otp!==c.otp)return reply(403,'Request a new code')
    return reply(200,{token:jwt.sign({who:c.who},secret,{audience:role,expiresIn:'1h'})})
  }
  if(!session||session.expires<Date.now()||admin!==(session.who==='admin'))return reply(401,'Sign in again')
  const state=await read()
  const before=state.db.events.length
  if(admin&&input.op==='csv'){
    const rows=act(state.db,'admin',{op:'list'}).rows
    const fields=['id','title','city','kind','price','owner','status']
    const quote=v=>'"'+String(v).replace(/^[=+@\-\t\r]/,"'"+String(v)[0]).replaceAll('"','""')+'"'
    res.setHeader('Content-Type','text/csv')
    return res.end([fields.join(','),...rows.map(row=>fields.map(k=>quote(row[k])).join(','))].join('\r\n'))
  }
  if(input.op==='pay'){
   const {data,sig}=checkout(input.id,session.who,secret,input.plan)
   if(!verified(data,sig,secret))return reply(403,'Bad signature')
  }
  if(input.op==='invoice'){
    if(state.db.payments[input.id]!==session.who)return reply(404,'No invoice')
    res.setHeader('Content-Type','application/pdf')
    return res.end(await render({title:'Demo invoice',kind:input.id,contact:session.who}))
  }
  if(input.op==='pdf'){
    const row=act(state.db,session.who,{op:'list'}).rows.find(r=>r.id===input.id)
    if(!row)return reply(404,'Unavailable')
    res.setHeader('Content-Type','application/pdf')
    return res.end(await render(row))
  }
  const result=act(state.db,session.who,input)
  if(input.op!=='list'){
    const events=await dispatch({events:state.db.events.slice(before)})
    state.db.events.splice(before,events.length,...events)
    await save(state)
    if(cloud&&state.db.events.length>before){
      try{
        await publish({op:input.op,count:state.db.events.length-before})
      }catch{console.error('Event failed after commit')}
    }
  }
  log('request',{op:input.op,role:session.who})
  reply(200,result)
}
http.createServer((req,res)=>{
  const requestId=randomUUID(),start=Date.now()
  res.setHeader('X-Request-ID',requestId)
  res.on('finish',()=>log('response',{requestId,role,method:req.method,status:res.statusCode,durationMs:Date.now()-start}))
  tail=tail.then(()=>handle(req,res)).catch(e=>{
    console.error(e.name)
    if(!res.headersSent)res.writeHead(400,{'Content-Type':'application/json'})
    res.end(JSON.stringify(cloud?'Request failed':e.message))
  })
}).listen(Number(process.env.PORT||(admin?3002:3000)),process.env.BIND||'127.0.0.1',()=>console.log('PlotLab ready'))

}
