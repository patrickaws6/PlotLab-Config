import assert from 'node:assert/strict'
export async function smoke(base,release,expectFailure=false){
 for(const [offset,user,code] of [[0,'agent','123456'],[1,'admin','654321']]){
  const site='http://127.0.0.1:'+(base+2*offset)
  const health=await (await fetch(site+'/health')).json()
  assert.equal(health.release,release)
  assert.match(await (await fetch(site)).text(),/PlotLab/)
  const api=site+(offset?'/admin-api':'/api/v2')
  const post=(v,t='')=>fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Session':t},body:JSON.stringify(v),signal:AbortSignal.timeout(15000)})
  const {id,demoOtp}=await (await post({op:'challenge',who:user,code})).json()
  const {token}=await (await post({op:'login',id,otp:demoOtp})).json()
  assert.ok(token)
  const data=await (await post({op:'list'},token)).json()
  assert.ok(data.rows.length>0)
  const pdf=await post({op:'pdf',id:data.rows[0].id},token)
  if(expectFailure){assert.equal(pdf.status,400);console.log('Detected broken renderer despite healthy API');continue}
  assert.equal(pdf.status,200,'PDF transaction failed')
  assert.equal(Buffer.from(await pdf.arrayBuffer()).toString('ascii',0,4),'%PDF')
  console.log(user+' health, login, list and PDF passed')
 }
}
