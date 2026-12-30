import {createHmac,timingSafeEqual} from 'node:crypto'
export const signature=(value,key)=>createHmac('sha256',key).update(value).digest('hex')
export const verified=(value,sig,key)=>typeof sig==='string'&&/^[a-f0-9]{64}$/.test(sig)&&timingSafeEqual(Buffer.from(sig),Buffer.from(signature(value,key)))
