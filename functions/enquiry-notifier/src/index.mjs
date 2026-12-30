export const notice=(target,id)=>({target,id,type:'enquiry'})
export const handler=async e=>notice(e.owner,e.id)
