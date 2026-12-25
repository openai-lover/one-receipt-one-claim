// Offline contract metadata audit and simulated RPC controls. No user receipts.
import {test} from 'node:test'
import {strict as a} from 'node:assert'
import {createHash} from 'node:crypto'
import {control,validate} from '../scripts/metadata.mjs'
import {checkAtFinality} from '../scripts/check-note.mjs'
import first from '../evidence/public/bnb.json' with {type:'json'}
import report from '../evidence/public/protocol-state.json' with {type:'json'}

test('pinned historical read, paired recent reads and unresolved archive observation',()=>{
 const [left,right,historic,missing]=report.observations
 a.equal(report.confirmedTransfers,0)
 a.equal(report.providers.length,2)
 a.ok(report.providers.every(p=>p.chain===56&&p.finalized>=left.height))
 a.notEqual(left.provider,right.provider)
 a.deepEqual(left.state,right.state)
 a.equal(left.state.hash,report.providers.find(x=>x.finalized===left.height).hash)
 a.equal(historic.state.hash,first.checks.finalized.value.hash)
 a.equal(historic.height,Number(first.checks.finalized.value.number))
 a.equal(missing.readComplete,false)
 a.equal(missing.error,'ContractCallError')
 a.equal(report.release,'hold for verifier mismatch')
})
test('recorded verifier mismatch remains a hold despite matching proxy and enabled asset',()=>{
 for(const row of report.observations.filter(r=>r.readComplete)){
  const result=validate(row.state)
  a.deepEqual(result,row.verdict)
  a.equal(result.release,'hold')
  a.deepEqual(result.differences.map(x=>x.name),['depositVerifier','transact1x1'])
  a.ok(result.differences.every(x=>x.codeDiffers&&x.addressDiffers&&!x.pinChanged))
  a.equal(row.state.preview.sharesBack,'49999999999999999999')
 }
})
test('SDK reproduces the synthetic nonpayment vector',async()=>{
 const digest=createHash('sha256').update(await control()).digest('hex')
 for(const row of report.observations.filter(r=>r.readComplete)){
  a.equal(row.state.syntheticOnly.commitmentDigest,digest)
  a.equal(row.state.syntheticOnly.createdAt,'0')
 }
})
test('invalid asset, unavailable roots, unexpected control membership and unstable block stop the check',()=>{
 for(const [group,key,value] of [['asset','units',6],['asset','enabled',false],['association','nonzero',false],
   ['state','known',false],['syntheticOnly','createdAt','123'],['contracts','paused',true],[null,'stable',false]]){
  const s=structuredClone(report.observations[0].state)
  ;(group?s[group]:s)[key]=value
  a.throws(()=>validate(s))
 }
})
test('synthetic finality failures never approve a claim',async()=>{
 const block={hash:'0x'+'1'.repeat(64),timestamp:1200n,number:123n}
 const note={commitment:'0x1'},sdk={inspect:()=>true}
 const fake={getChainId:async()=>56,getBlock:async()=>block,readContract:async()=>1000n}
 a.equal((await checkAtFinality(fake,sdk,note)).scope,'membership only')
 for(const override of [
  {getChainId:async()=>97},
  {getChainId:async()=>{throw Error('offline')}},
  {getBlock:async()=>({...block,hash:null})},
  {getBlock:async opt=>opt.blockTag?block:{...block,hash:'0x'+'2'.repeat(64)}},
  ...[0n,1201n,-3n,'1000'].map(t=>({readContract:async()=>t}))
 ])a.equal(await checkAtFinality({...fake,...override},sdk,note),'inconclusive')
 let contacted=false
 a.equal(await checkAtFinality({getChainId:async()=>{contacted=true}},{inspect:()=>{throw Error()}},note),'rejected')
 a.equal(contacted,false)
})
