export function connectPortal(){

const $=id=>document.getElementById(id),admin=true
if(admin)$('who').innerHTML='<option>admin</option>'
let token='',last=[]
function download(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
async function run(op,fields={}){
 $('msg').textContent=''
 try{
 const image=op==='image'
 const response=await fetch(admin?(import.meta.env.VITE_ADMIN_API_BASE_URL||'/admin-api'):(import.meta.env.VITE_API_BASE_URL||'/api/v2'),{method:'POST',headers:{'Content-Type':image?'image/jpeg':'application/json','X-Session':token},
 body:image?$('image').files[0]:JSON.stringify({op,...fields})})
 if(!response.ok)throw Error(await response.text())
 if(op==='csv')return download(await response.blob(),'listings.csv')
 if(image||['invoice','pdf'].includes(op))return download(await response.blob(),image?'preview.webp':'listing.pdf')
 const data=await response.json()
 if(data.demoOtp){const otp=prompt('Practice inbox · enter '+data.demoOtp);return run('login',{id:data.id,otp})}
 if(data.token){token=data.token;return run('list')}
 document.querySelector('main').hidden=false
 $('bulk').hidden=!admin
 $('summary').textContent=data.who+' · '+data.user.credits+' credits · '+data.rows.length+' results'
 last=data.rows
 $('report').textContent=JSON.stringify({summary:data.summary,plan:data.user.plan,...data.control},null,2)
 $('controls').replaceChildren()
 if(admin)for(const [name,op,f] of [['Toggle ranking','flag',()=>({})],['Add enterprise','brand',()=>({name:prompt('Enterprise'),poc:prompt('Fictional contact')})],...data.control.leads.map(l=>['Assign '+l.id,'lead',()=>({id:l.id})])]){
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>run(op,f());$('controls').append(b)
 }
 $('rows').replaceChildren()
 for(const r of last){
  const card=document.createElement('article')
  $('rows').append(card)
  function add(tag,value){const el=document.createElement(tag);el.textContent=value;card.append(el);return el}
  add('small',r.kind+' / '+r.status+' · score '+r.score)
  add('h2',r.title);add('p',r.city+' · '+r.price+' units · '+r.owner)
  if(r.contact)add('p',r.contact)
  for(const action of ['star','enquire','unlock','pdf','edit',...(admin?[r.status==='hidden'?'restore':'hide']:[]),...(r.status==='draft'&&r.owner===data.who?['publish']:[])]){
    add('button',action==='star'&&data.user.stars.includes(r.id)?'★ saved':action).onclick=()=>run(action,{id:r.id,...(action==='edit'?{price:+prompt('New price')}: {})})
  }
 }
 $('events').replaceChildren(...data.events.map(e=>{const p=document.createElement('p');p.textContent=[e.time,e.by,e.type,e.id].join(' · ');return p}))
 }catch(e){$('msg').textContent=e.message}
}
$('login').onclick=()=>run('challenge',{who:$('who').value,code:$('code').value})
$('search').onclick=()=>run('list',{q:$('q').value,city:$('city').value,budget:+$('budget').value})
let receipt
for(const plan of ['pay','plus'])$(plan).onclick=()=>run('pay',{plan,id:receipt=crypto.randomUUID()})
$('invoice').onclick=()=>run('invoice',{id:receipt})
$('help').onclick=()=>run('assistance')
for(const id of ['create','draft'])$(id).onclick=()=>run('create',{draft:id==='draft',kind:$('kind').value,title:$('title').value,city:$('place').value,price:+$('price').value,audience:$('audience').value})
$('importRows').onclick=async()=>{try{await run('bulk',{items:JSON.parse(await $('items').files[0].text())})}catch{$('msg').textContent='Select a valid JSON file'}}
$('csv').onclick=()=>run('csv')
$('exportRows').onclick=()=>download(new Blob([JSON.stringify(last,null,2)]),'results.json')
$('convert').onclick=()=>run('image')

}
