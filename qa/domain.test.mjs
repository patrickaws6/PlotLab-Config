import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import {act,initial} from '@plotlab/domain'
test('replay-safe settlement and unlock',()=>{
 const db=initial()
 const run=(op,id)=>act(db,'brand',{op,id})
 assert.throws(()=>run('unlock',1))
 for(let n=0;n<2;n++){run('pay','order-123');run('unlock',1)}
 assert.equal(run('list').user.credits,2)
 assert.equal(run('list').rows[0].contact,'agent@example.invalid')
})
test('draft, matching, audience, ranking, moderation',()=>{
 const db=initial()
 act(db,'agent',{op:'create',kind:'property',title:'Test',city:'Pune',price:300,draft:true,audience:'brand'})
 assert.equal(act(db,'brand',{op:'list'}).rows.length,2)
 act(db,'agent',{op:'publish',id:3})
 assert.equal(act(db,'brand',{op:'list',budget:350}).rows[0].id,3)
 assert.equal(db.events.at(-2).type,'match')
 act(db,'admin',{op:'hide',id:3})
 assert.throws(()=>act(db,'brand',{op:'enquire',id:3}))
 assert.throws(()=>act(db,'brand',{op:'bulk',items:[]}))
})

test('enterprise, leads, assistance, moderation and plan',()=>{
 const db=initial()
 act(db,'agent',{op:'assistance'})
 act(db,'admin',{op:'lead',id:'request-0'})
 act(db,'admin',{op:'brand',name:'Taco',poc:'Agent'})
 assert.equal(db.leads[0].status,'assigned')
 assert.equal(db.brands.length,1)
 assert.equal(act(db,'brand',{op:'pay',id:'sample-123',plan:'plus'}).user.credits,10)
})
