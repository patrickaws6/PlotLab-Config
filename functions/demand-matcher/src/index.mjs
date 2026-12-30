export const matches=(d,p)=>d.kind==='demand'&&p.kind!=='demand'&&d.city===p.city&&p.price<=d.price
export const handler=async e=>e.properties.filter(p=>matches(e.demand,p))
