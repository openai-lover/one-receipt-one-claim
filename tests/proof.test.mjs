import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PoseidonHashService} from '../vendor/requests.mjs'
import {issuer,localTree,publicControl} from '../src/proof.mjs'
import {exercise} from '../src/experiment.mjs'
import sample from '../evidence/public/root-window.json' with {type:'json'}
const service=await PoseidonHashService.create()
test('a signed destination is scoped to its two slots, invoice, issuer and expiry',async()=>{
 const a=await issuer(),b=await issuer()
 const r={tokenId:'token',amount:'0x32',expiresAt:Date.now()+60000,paymentId:'test',noteAddressHashes:['0x01','0x02']}
 const sig=await a.seal('A','token',50,r)
 assert.ok(await a.authentic(sig,'A','token',50,r))
 assert.ok(!await b.authentic(sig,'A','token',50,r))
 assert.ok(!await a.authentic(sig,'B','token',50,r))
 for(const edit of [{paymentId:'other'},{expiresAt:0},{amount:'0x31'},{tokenId:'else'},{noteAddressHashes:['0x01','0x03']}]){
  assert.ok(!await a.authentic(sig,'A','token',50,{...r,...edit}))
 }
})
test('a valid membership path for a different tree cannot open a claim',()=>{
 const own=localTree(service,['0x03','0x04']),other=localTree(service,['0x03','0x05'])
 assert.ok(own.verify('0x03',own.proofs[0]))
 assert.ok(other.verify('0x03',other.proofs[0]))
 assert.ok(!own.verify('0x03',other.proofs[0]))
 assert.ok(!own.verify('0x03',{...own.proofs[0],siblings:['0x01']}))
 assert.ok(!own.verify('0x03',own.proofs[1]))
 assert.ok(!own.verify('0x03',own.proofs[0],publicControl(service).root))
 assert.throws(()=>localTree(service,['0x01','0x1']))
})
test('two recorded nodes recognize the BNB pool root and exclude Poseidon(1,2)',async()=>{
 assert.equal(publicControl(service).block,141571291)
 for(const edit of [{controlKnown:true},{root:'0x1'},{chain:97},{hash:'0x1'},{synthetic:'0x01'},{known:false},{index:-1}]){
  const copy=structuredClone(sample)
  Object.assign(copy.reads[1],edit)
  assert.throws(()=>publicControl(service,copy))
 }
 const r=await exercise()
 assert.deepEqual([r.signatures,r.paths,r.publicBlock],[2,2,141571291])
})
