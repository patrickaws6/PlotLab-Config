import fs from 'node:fs/promises'
const [, ,kind,file]=process.argv
if(!['image','video','pdf'].includes(kind)||!file)throw Error('Use node scripts/media.mjs image|video|pdf INPUT')
const {handler}=await import('@plotlab/'+kind+'-processor')
const raw=await fs.readFile(file)
const output=await handler(kind==='pdf'?JSON.parse(raw):{base64:raw.toString('base64')})
await fs.mkdir('data/media',{recursive:true})
const types={base64:'document.pdf',thumb:'thumb.webp',card:'card.webp',detail:'detail.webp',poster:'poster.jpg',video:'video.mp4'}
for(const [k,v] of Object.entries(output))await fs.writeFile('data/media/'+(types[k]||k+'.txt'),v,types[k]?'base64':'utf8')
