export const validListing=r=>['property','project','demand'].includes(r.kind)&&Number.isSafeInteger(r.price)&&r.price>0
