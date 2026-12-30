import {wrap} from '../../../packages/media/src/jobs.mjs'
import PDF from 'pdfkit'
import {createHash} from 'node:crypto'
const cache=new Map()
async function processInput(r){
 const hash=createHash('sha256').update(JSON.stringify(r)).digest('hex')
 if(!cache.has(hash)){
  const doc=new PDF()
  const pieces=[]
  doc.fontSize(24).text('PlotLab / '+r.title).moveDown().fontSize(14).text([r.kind,r.city,r.price,r.contact].filter(Boolean).join(' | '))
  doc.end()
  for await(const chunk of doc)pieces.push(chunk)
  if(cache.size>=50)cache.clear()
  cache.set(hash,Buffer.concat(pieces).toString('base64'))
 }
 return {hash,base64:cache.get(hash)}
}

export const handler=wrap('pdf',processInput)
