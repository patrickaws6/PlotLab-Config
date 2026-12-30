import {handler} from '@plotlab/search-ranker'
import {initial} from '@plotlab/domain'
const rows=await handler({rows:initial().rows,city:'Pune',budget:550})
console.table(rows.map(({title,score})=>({title,score})))
if(rows[0].id!==1)throw Error('Ranking regression')