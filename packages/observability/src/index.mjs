export const log=(event,data)=>console.log(JSON.stringify({event,...data,time:new Date().toISOString()}))
