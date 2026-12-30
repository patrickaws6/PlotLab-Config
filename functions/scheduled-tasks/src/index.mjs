export const handler=async db=>{
 for(const u of Object.values(db.users))if(u.expires&&u.expires<Date.now()){u.credits=0;u.plan='expired'}
 db.snapshot={at:new Date().toISOString(),listings:db.rows.length,payments:Object.keys(db.payments).length}
 return db
}
