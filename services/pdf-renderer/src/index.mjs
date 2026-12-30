import http from 'node:http'
import {handler} from '@plotlab/pdf-processor'
http.createServer(async(req,res)=>{
 if(req.url==='/health')return res.end('ok')
 if(req.method!=='POST'||req.url!=='/render'){res.writeHead(404);return res.end()}
 try{
  let body=''
  for await(const part of req){body+=part;if(body.length>65536)throw Error()}
  const result=await handler(JSON.parse(body))
  res.writeHead(200,{'Content-Type':'application/pdf','ETag':result.hash})
  res.end(Buffer.from(result.base64,'base64'))
 }catch{res.writeHead(400);res.end()}
}).listen(Number(process.env.PORT||3004),process.env.BIND||'127.0.0.1',()=>console.log('PDF ready'))

