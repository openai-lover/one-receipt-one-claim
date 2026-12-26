import {test,after} from 'node:test'
import {strict as a} from 'node:assert'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {groth16} from 'snarkjs'

const file=name=>readFileSync(new URL(name,import.meta.url))
const read=name=>JSON.parse(file(name))
const sha=name=>createHash('sha256').update(file(name)).digest('hex')
const log=read('verification.json')
// SDK formatForChain already transposed the inner G2 coordinates for Solidity.
// Reverse the two pairs only when calling snarkjs on these same fixtures.
function raw({pA,pB,pC}){
 return {protocol:'groth16',curve:'bn128',pi_a:[...pA,'1'],pi_b:[...pB.map(([x,y])=>[y,x]),['1','0']],pi_c:[...pC,'1']}
}
const circuits=[
 ['deposit','Deposit','funding',4,'923f71ca381d6f8ee07c18807f738c4b2617494388efc4b1f914c3253f01da86'],
 ['transact_1x1','Transact1x1','proofs',8,'6541ab63bd3859452637989aabfc62949b94952bcdc9dd70ef1d38a4e838c155']
]
for(const [circuit,name,pair,count,expected] of circuits){
 test(circuit+' checks both proofs and rejects each independently changed public input',async()=>{
  const record=log.results.find(x=>x.name===name)
  a.equal(sha(circuit+'.vkey.json'),expected)
  a.equal(sha(name+'.sol'),record.sourceHash)
  a.equal(sha(pair+'.json'),record.pairHash)
  const vk=read(circuit+'.vkey.json'),proofs=read(pair+'.json')
  a.deepEqual(Object.keys(proofs),['A','B'])
  for(const [invoice,p] of Object.entries(proofs)){
   a.deepEqual(Object.keys(p),['pA','pB','pC','pubSignals'])
   a.equal(p.pubSignals.length,count)
   a.ok(Object.values(p).flat(2).every(x=>typeof x==='string'&&/^\d+$/.test(x)))
   a.ok(await groth16.verify(vk,p.pubSignals,raw(p)))
   for(let j=0;j<count;j++){
    const signals=p.pubSignals.map((x,i)=>i===j?String(BigInt(x)+1n):x)
    a.equal(await groth16.verify(vk,signals,raw(p)),false)
   }
   const row=record.checks.find(c=>c.invoice===invoice)
   a.ok(row.valid&&row.rejectedSingleSignalChanges===count)
  }
 })
}
test('A and B use common test roots, distinct notes and no external withdrawal',()=>{
 const {A:{pubSignals:a1},B:{pubSignals:b1}}=read('proofs.json')
 const f=read('funding.json')
 a.deepEqual(a1.slice(2,5),b1.slice(2,5))
 for(const i of [0,1,7])a.notEqual(a1[i],b1[i])
 for(const x of [a1,b1]){
  a.deepEqual(x.slice(5,7),['0','0'])
  for(const field of x.slice(0,5))a.ok(BigInt(field)>0n)
 }
 a.notEqual(f.A.pubSignals[0],f.B.pubSignals[0])
 a.equal(f.A.pubSignals[1],f.B.pubSignals[1])
 for(const f1 of Object.values(f))a.equal(BigInt(f1.pubSignals[2]),50n*10n**18n)
})
after(async()=>{await globalThis.curve_bn128?.terminate()})
