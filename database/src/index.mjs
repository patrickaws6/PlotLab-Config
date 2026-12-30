import fs from 'node:fs/promises'
import {initial} from '@plotlab/domain'
const Bucket=process.env.BUCKET,Key='state.json'
const dir=process.env.DATA_DIR||'data'
const sdk=Bucket&&await import('@aws-sdk/client-s3')
const s3=Bucket&&new sdk.S3Client({})
export const client=process.env.MONGODB_URI && new (await import('mongodb')).MongoClient(process.env.MONGODB_URI,{maxIdleTimeMS:1000})
const mongo=client&&client.db('plotlab').collection('states')
export async function read(){
  if(mongo){
    const r=await mongo.findOne({_id:'demo'})
    return {db:r?.db||initial(),tag:r?.revision}
  }
  try{
    if(!Bucket){const db=JSON.parse(await fs.readFile(dir+'/state.json','utf8'));return {db,tag:db.revision||0}}
    const r=await s3.send(new sdk.GetObjectCommand({Bucket,Key}))
    return {db:JSON.parse(await r.Body.transformToString()),tag:r.ETag}
  }catch(e){
    if(!['ENOENT','NoSuchKey'].includes(e.code||e.name))throw e
    return {db:initial()}
  }
}
export async function save({db,tag}){
  if(mongo){
    const result=await mongo.updateOne({_id:'demo',revision:tag??0},{$set:{db},$inc:{revision:1}},{upsert:!tag})
    if(!result.matchedCount&&!result.upsertedCount)throw Error('Concurrent update')
    return
  }
  const Body=JSON.stringify(db)
  if(Bucket)return s3.send(new sdk.PutObjectCommand({Bucket,Key,Body,...(tag?{IfMatch:tag}:{IfNoneMatch:'*'})}))
  await fs.mkdir(dir,{recursive:true})
  const lock=await fs.open(dir+'/write.lock','wx')
  try{
    const snapshot=await read()
    if(snapshot.tag!==tag)throw Error('Concurrent update. Refresh and retry.')
    db.revision=(tag||0)+1
    const tmp=dir+'/'+process.pid+'.tmp'
    await fs.writeFile(tmp,JSON.stringify(db))
    await fs.rename(tmp,dir+'/state.json')
  }finally{await lock.close();await fs.unlink(dir+'/write.lock')}
}



