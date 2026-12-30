export const inbox=(events,role)=>events.filter(e=>role==='admin'||e.target===role).slice(-50).reverse()
