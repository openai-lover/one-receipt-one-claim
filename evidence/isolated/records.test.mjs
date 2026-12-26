import {test} from 'node:test'
import {strict as a} from 'node:assert'
import {readFileSync} from 'node:fs'
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)))
const fork=read('fork-result.json'),local=read('devnet-result.json')
test('fork observations separate the current BNB verifier pair from the older guide',()=>{
 a.equal(fork.fork,31337)
 a.equal(fork.publicWrites,0)
 a.equal(new Set([...fork.active,...fork.guide]).size,4)
 a.equal(new Set(fork.codeHashes).size,4)
 a.deepEqual(fork.controls.map(x=>x.circuit),['deposit','transact_1x1'])
 for(const c of fork.controls)a.deepEqual([c.sdkVerified,c.activeValid,c.guideValid,c.altered],[true,true,false,false])
 a.ok(fork.deposit.success&&fork.deposit.commitmentRecorded&&fork.deposit.recipientDecoded&&fork.deposit.noteEvents===1)
 a.deepEqual(fork.defaultSdkNetworks,['11155111'])
})
test('local receipts, controlled reverts and the SQLite claim sequence agree',()=>{
 a.equal(local.publicWrites,0)
 a.equal(local.reference,fork.height)
 const calls=name=>local.calls.filter(r=>r.call===name).map(r=>r.status)
 a.deepEqual(calls('Entrypoint.deposit'),['success','success'])
 a.deepEqual(calls('PoolVault.transact'),['reverted','reverted','success','reverted','success','reverted'])
 a.deepEqual(calls('ASPRegistry.updateASPRoot'),['success'])
 a.deepEqual(local.claims.map(x=>x.entries),[0,1,1,2])
 a.deepEqual(local.claims.map(x=>x.outcome),['rejected: mismatch','verified: local claim','rejected: replay','verified: local claim'])
 a.equal(local.checked.discoveredBySdk,2)
 a.equal(local.checked.wrongRequestDiscoveries+local.checked.alteredHintDiscoveries,0)
 a.equal(local.checked.nullifiersSpent,2)
})
