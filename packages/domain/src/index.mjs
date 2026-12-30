import {counts} from '@plotlab/analytics'
import {inbox} from '@plotlab/notifications'
import {score} from '@plotlab/search-ranker'
import {matches} from '@plotlab/demand-matcher'
import {index} from '@plotlab/property-indexer'
import {notice} from '@plotlab/enquiry-notifier'
import {validListing} from '@plotlab/listing-forms'
export {initial} from '../../../database/seeds/initial.mjs'
export function act(db,who,input){
  const {op,id,q='',city='',budget=0}=input
  db.leads??=[]; db.brands??=[]; db.flags??={ranking:true}; const admin=who==='admin'
  const user=db.users[who]??={credits:0,stars:[],contacts:[]}
  if(user.expires<Date.now())user.credits=0
  function check(ok,msg='Action denied'){if(!ok) throw Error(msg)}
  const emit=(type,target=who,key=id)=>db.events.push({type,target,id:key,by:who,time:new Date().toISOString()})
  const visible=r=>admin||r.owner===who||(r.status==='live'&&['all',who].includes(r.audience))
  const row=db.rows.find(r=>r.id===id&&visible(r))
  function add(v){
    const {title,kind,city,price,audience='all'}=v
    check(['property','project','demand'].includes(kind)&&['all','brand','agent'].includes(audience)
      &&[title,city].every(s=>typeof s==='string'&&s.trim()&&s.length<=80)
      &&Number.isSafeInteger(price)&&price>0,'Check listing fields')
    check(validListing(v));const r={asset:String(v.asset||"office").slice(0,50),id:db.rows.length+1,title,kind,city,price,audience,owner:who,status:v.draft?'draft':'live'}
    db.rows.push(r); if(price>=10000||kind==='project')db.leads.push({id:r.id,owner:who,status:'new'})
    emit('created',who,r.id)
    if(!v.draft) match(r)
  }
  function match(r){
    for(const x of db.rows){
      if(x.status!=='live'||x.city!==r.city||x.owner===r.owner||!(x.audience==='all'||x.audience===r.owner)||!(r.audience==='all'||r.audience===x.owner))continue
      const [d,p]=r.kind==='demand'?[r,x]:[x,r]
      if(matches(d,p))emit('match',d.owner,p.id)
    }
  }
  switch(op){
    case 'list': break
    case 'flag':check(admin);db.flags.ranking=!db.flags.ranking;break
    case 'lead':check(admin);db.leads.find(l=>l.id===id).status='assigned';break
    case 'assistance':db.leads.push({id:'request-'+db.leads.length,owner:who,status:'new'});emit(op,'admin');break
    case 'brand':check(admin&&input.name&&input.poc);db.brands.push({name:String(input.name),poc:String(input.poc)});break
    case 'restore':check(admin&&row?.status==='hidden');row.status='live';break
    case 'edit':check(row&&(admin||row.owner===who)&&validListing({...row,price:input.price}));row.price=input.price;emit(op);break
    case 'create': add(input); break
    case 'bulk': check(admin&&Array.isArray(input.items)&&input.items.length<=50);input.items.forEach(add);break
    case 'publish': check(row?.owner===who&&row.status==='draft');row.status='live';match(row);emit(op);break
    case 'hide': check(admin&&row);row.status='hidden';emit(op);break
    case 'pay':
      check(typeof id==='string'&&/^[a-z0-9-]{6,50}$/i.test(id))
      if(!Object.hasOwn(db.payments,id)){db.payments[id]=who; user.plan=input.plan==='plus'?'plus':'basic';user.credits+=user.plan==='plus'?10:3;user.expires=Date.now()+2592000000; emit('settled')}
      break
    case 'unlock':
      check(row)
      if(!user.contacts.includes(id)){
        check(user.credits>0,'Buy demo credits first')
        user.credits--;user.contacts.push(id);emit(op,row.owner)
      }
      break
    case 'enquire':check(row);emit(notice(row.owner,id).type,row.owner);break
    case 'star': check(row);user.stars=user.stars.includes(id)?user.stars.filter(x=>x!==id):[...user.stars,id];break
    default:throw Error('Unknown operation')
  }
  const rows=db.rows.filter(visible).filter(r=>index(r).includes(q.toLowerCase()))
    .map(r=>({...r,score:db.flags.ranking?score(r,city,budget,user.stars):0,
      contact:admin||user.contacts.includes(r.id)?r.owner+'@example.invalid':undefined}))
    .sort((a,b)=>b.score-a.score)
  return {who,user,rows,summary:counts(rows),events:inbox(db.events,who),control:admin?{flags:db.flags,leads:db.leads,brands:db.brands,snapshot:db.snapshot}:undefined}
}

