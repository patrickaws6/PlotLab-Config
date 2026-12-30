import {read,save,client} from '@plotlab/database'
const state=await read()
if(state.db.version===1){
  const {up}=await import('../migrations/002-audience.mjs')
  up(state.db)
  await save(state)
}
if(state.db.version!==2)throw Error('Unsupported schema')
console.log('Schema v2 ready')
if(client)await client.close()


