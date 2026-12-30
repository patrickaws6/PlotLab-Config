import {wrap} from '../../../packages/media/src/jobs.mjs'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
async function processInput(e){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'plotlab-'))
 try{
  await fs.writeFile(dir+'/clip.mov',Buffer.from(e.base64,'base64'))
  const run=(...args)=>promisify(execFile)(ffmpeg.path,['-nostdin','-loglevel','error','-protocol_whitelist','file','-f','mov','-i','clip.mov',...args],{cwd:dir,timeout:90000})
  await run('-frames:v','1','poster.jpg')
  await run('-vf','scale=-2:720','-c:v','libx264','-threads','2','-c:a','aac','-movflags','+faststart','video.mp4')
  return {poster:await fs.readFile(dir+'/poster.jpg','base64'),video:await fs.readFile(dir+'/video.mp4','base64')}
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}

export const handler=wrap('video',processInput)
