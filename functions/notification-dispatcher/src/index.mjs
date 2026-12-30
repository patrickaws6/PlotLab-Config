export const handler=async e=>e.events.map(event=>({...event,channel:'inbox',status:process.env.MESSAGING_HOLD==='true'?'held':'queued'}))
