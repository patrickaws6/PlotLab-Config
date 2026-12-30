export const counts=rows=>Object.fromEntries(['demand','property','project'].map(k=>[k,rows.filter(r=>r.kind===k).length]))
