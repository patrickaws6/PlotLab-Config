import {handler as pdf} from '@plotlab/pdf-processor'
import {handler as snapshot} from '@plotlab/scheduled-tasks'
export async function run(name,db,now=Date.now()){
 const overdue=(x,field)=>x[field]!=null&&Date.parse(x[field])<=now
 const events=db.events||[]
 const send=(target,type)=>({target,type,status:'held',channel:'practice-inbox'})
 const accounts=db.accounts||[]
 switch(name){
 case 'account-deactivate':
  return accounts.filter(a=>overdue(a,'deactivateAt')).map(a=>{a.active=false;return a.id})
 case 'admin-newsletter':return accounts.filter(a=>a.newsletter&&a.active).map(a=>send(a.id,'newsletter'))
 case 'demand-expiry':
  return db.rows.filter(r=>r.kind==='demand'&&overdue(r,'expiresAt')).map(r=>{r.status='expired';return r.id})
 case 'digest-sweep':return [...new Set(events.filter(e=>!e.delivered).map(e=>e.target))]
 case 'digest-send':return (await run('digest-sweep',db,now)).map(id=>send(id,'digest'))
 case 'enquiry-auto-reject':return events.filter(e=>e.type==='enquiry'&&overdue(e,'deadline')&&!e.decision).map(e=>{e.decision='rejected';return e.id})
 case 'error-digest':return {count:events.filter(e=>e.type==='error').length}
 case 'incomplete-registrations':return accounts.filter(a=>!a.complete).map(a=>send(a.id,'reminder'))
 case 'insights-snapshot':return (await snapshot(db)).snapshot
 case 'job-failures':return (db.jobs||[]).filter(j=>j.exitCode>0)
 case 'media-reconcile':return (db.uploads||[]).filter(item=>!item.processed).map(item=>({retry:item.key}))
 case 'pregenerate-pdfs':return Promise.all(db.rows.filter(r=>r.status==='live').map(async r=>({id:r.id,hash:(await pdf(r)).hash})))
 case 'reconcile-razorpay':return (db.orders||[]).filter(o=>o.paid&&!Object.hasOwn(db.payments,o.id)).map(o=>({review:o.id}))
 case 'subscription-expire':{
  const expired=Object.entries(db.users).filter(([,u])=>u.expires&&u.expires<=now&&u.plan!=='expired')
  for(const [,u] of expired){u.credits=0;u.plan='expired'}
  return expired.map(([id])=>id)
 }
 default:throw Error('Unknown job '+name)
 }
}
