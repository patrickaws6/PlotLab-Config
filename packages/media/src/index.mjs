import sharp from 'sharp'
import {encode} from 'blurhash'
export async function images(bytes){
 const out={}
 for(const [name,width] of Object.entries({thumb:160,card:640,detail:1500})){
  out[name]=await sharp(bytes,{limitInputPixels:16000000}).rotate().resize({width,withoutEnlargement:true}).webp().toBuffer()
 }
 const pixels=await sharp(out.thumb).resize(32,32).ensureAlpha().raw().toBuffer()
 out.blurhash=encode(new Uint8ClampedArray(pixels),32,32,4,3)
 return out
}
