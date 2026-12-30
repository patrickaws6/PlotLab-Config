import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {run} from '../services/core-services/src/jobs/run.mjs'
test('job processing identifies missed payments and expires a subscription once',async()=>{
 const db=JSON.parse(await readFile(new URL('./fixtures/jobs.json',import.meta.url)))
 assert.deepEqual(await run('reconcile-razorpay',db),[{review:'missing'}])
 assert.deepEqual(await run('subscription-expire',db),['brand'])
 assert.equal(db.users.brand.credits,0)
 assert.deepEqual(await run('subscription-expire',db),[])
})
