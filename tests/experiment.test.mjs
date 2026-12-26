import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exercise} from '../src/experiment.mjs'
test('fresh browser fixtures use SDK requests and full note commitments locally', async()=>{
 const a=await exercise(), b=await exercise()
 assert.equal(a.slots,4)
 assert.deepEqual(a.controls,['Invalid note','Hold'])
 assert.deepEqual(a.rows.map(r=>r.entries),[0,1,1,2])
 assert.equal(a.rows[0].note,a.rows[2].note)
 assert.notEqual(a.rows[0].note,a.rows[3].note)
 assert.notEqual(a.rows[0].note,b.rows[0].note)
 assert.ok(a.rows.every(r=>/^0x[a-f0-9]{6}…[a-f0-9]{5}$/i.test(r.note)))
})
