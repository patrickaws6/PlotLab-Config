import {wrap} from '../../../packages/media/src/jobs.mjs'
import {images} from '@plotlab/media'
async function processInput(e){
 const {blurhash,...files}=await images(Buffer.from(e.base64,'base64'))
 return {blurhash,...Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v.toString('base64')]))}
}

export const handler=wrap('image',processInput)
