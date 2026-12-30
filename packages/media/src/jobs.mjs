import {GetObjectCommand,PutObjectCommand,S3Client} from '@aws-sdk/client-s3'
export function wrap(kind,processor){
 return async event=>{
  if(!event.Records)return processor(event)
  const s3=new S3Client({})
  for(const r of event.Records){
    const Bucket=r.s3.bucket.name,Key=decodeURIComponent(r.s3.object.key.replace(/\+/g,' '))
    if(!Key.startsWith('incoming/'+kind+'/'))continue
    if(r.s3.object.size>20000000)throw Error('Lab file too large')
    const data=await s3.send(new GetObjectCommand({Bucket,Key}))
    const bytes=Buffer.from(await data.Body.transformToByteArray())
    const output=await processor(kind==='pdf'?JSON.parse(bytes):{base64:bytes.toString('base64')})
    const types={base64:'document.pdf',thumb:'thumb.webp',card:'card.webp',detail:'detail.webp',poster:'poster.jpg',video:'video.mp4'}
    for(const [key,body] of Object.entries(output)){
      const path='processed/'+Key.slice(9)+'/'+(types[key]||key+'.txt')
      await s3.send(new PutObjectCommand({Bucket,Key:path,Body:types[key]?Buffer.from(body,'base64'):body}))
    }
  }
 }
}