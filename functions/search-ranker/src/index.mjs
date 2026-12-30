import weights from '../../../ml/models/weights.json' with {type:'json'}
export const score=(r,city,budget,stars)=>weights.city*Number(city===r.city)+weights.budget*Number(budget>=r.price)+weights.star*Number(stars.includes(r.id))
export const handler=async e=>e.rows.map(r=>({...r,score:score(r,e.city,e.budget,e.stars||[])})).sort((a,b)=>b.score-a.score)
