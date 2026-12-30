import {signature} from '@plotlab/validators'
export function checkout(id,who,key,plan){
 const data=JSON.stringify({id,who,plan,status:'paid'})
 return {data,sig:signature(data,key)}
}
