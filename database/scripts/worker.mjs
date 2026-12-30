import {read,save,client} from '@plotlab/database'
import {run} from '../../services/core-services/src/jobs/run.mjs'
const name=process.argv[2]
try{
 const state=await read()
 const result=await run(name,state.db)
 state.db.jobReports??={}
 state.db.jobReports[name]={completed:new Date().toISOString(),result}
 await save(state)
 console.log(JSON.stringify({event:'job',name,exitCode:0}))
}catch(error){console.error(JSON.stringify({event:'job',name,exitCode:1,reason:error.name}));process.exitCode=1}
finally{if(client)await client.close()}
