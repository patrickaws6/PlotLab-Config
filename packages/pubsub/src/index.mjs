import {EventBridgeClient,PutEventsCommand} from '@aws-sdk/client-eventbridge'
const client=new EventBridgeClient({})
export async function publish(detail){
 const out=await client.send(new PutEventsCommand({Entries:[{Source:'plotlab',DetailType:process.env.STAGE,Detail:JSON.stringify(detail)}]}))
 if(out.FailedEntryCount)throw Error('Publish failed')
}
