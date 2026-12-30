import {normal} from '@plotlab/utils'
export const index=r=>normal([r.title,r.city,r.id,r.legacyId,r.asset].join(' '))
export const handler=async e=>e.rows.map(r=>({id:r.id,terms:index(r)}))
