import {read,save,client} from '@plotlab/database'
import {handler} from '@plotlab/scheduled-tasks'
const state=await read()
await handler(state.db);await save(state)
if(client)await client.close()
console.log(state.db.snapshot)