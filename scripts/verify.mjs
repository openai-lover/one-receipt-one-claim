import {setup,db} from './sdk.mjs'
import {strict as a} from 'node:assert'
import {writeFileSync} from 'node:fs'
const start=performance.now(),sdk=await setup(),d=db(),created=performance.now()
const A=await sdk.generate(),B=await sdk.generate(),iA=sdk.reserve(d,A),iB=sdk.reserve(d,B)
const rA=sdk.sample(A),rB=sdk.sample(B),other=sdk.sample(A),issued=performance.now()
const mock=new Set([rA,rB,other].map(n=>n.commitment)),seen=x=>mock.has(x)
let log=[]
for(const [i,n] of [[iB,rA],[iA,rA],[iA,rA],[iB,rB]]){
 const result=sdk.claim(d,i,[n],seen)
 log.push([i===iA?'A':'B',result,d.prepare('SELECT count(*) AS n FROM settled').get().n])
}
a.deepEqual(log.map(x=>x[2]),[0,1,1,2])
a.equal(log[0][1],'rejected: mismatch')
a.equal(sdk.claim(d,iA,[other],seen),'inconclusive: overpayment')
a.equal(sdk.claim(d,iA,[rA]),'inconclusive: unavailable')
a.equal(sdk.claim(d,iA,[{...rA,chain:97}],seen),'rejected: invalid opening')
a.equal(sdk.claim(d,iA,[{...rA,value:'0x10'}],seen),'rejected: invalid opening')
a.equal(sdk.claim(d,{...iA,sig:'invalid'},[rA],seen),'rejected: request')
a.equal(sdk.claim(d,iA,[rA],seen,{at:1e15}),'rejected: request')
const mixed=await sdk.generate()
mixed.request.noteAddressHashes[1]='0x0'+A.request.noteAddressHashes[0].slice(2)
a.throws(()=>sdk.reserve(d,mixed))
a.equal(d.prepare('SELECT count(*) as n FROM slots').get().n,4)
const C=await sdk.generate(),ic=sdk.reserve(d,C)
const halves=[0,1].map(k=>sdk.sample(C,'0x'+(25n*10n**18n).toString(16),k))
halves.forEach(n=>mock.add(n.commitment))
a.equal(sdk.claim(d,ic,halves,seen),'inconclusive: amount or split')
a.throws(()=>sdk.claim(d,ic,halves,seen,{approveSplit:true,fault:true}))
a.equal(d.prepare('SELECT count(*) AS n FROM settled').get().n,2)
a.equal(sdk.claim(d,ic,halves,seen,{approveSplit:true}),'verified: local claim')
const timings=[]
for(let i=0;i<30;i++){const t=performance.now();a.equal(sdk.claim(d,iB,[rA],seen),'rejected: mismatch');timings.push(+(performance.now()-t).toFixed(3))}
const sorted=[...timings].sort((a,b)=>a-b)
const evidence={environment:'Local SDK 1.0.2 / synthetic notes and commitment membership / no BNB transfer',at:new Date(),sdkInitMs:Math.round(created-start),issueAndPrepareMs:Math.round(issued-created),log,localMismatchMs:timings,medianMs:(sorted[14]+sorted[15])/2,p95Ms:sorted[28],outcome:'inconclusive: BNB payment evidence pending'}
if(process.argv.includes('--record'))writeFileSync('evidence/public/requests.json',JSON.stringify(evidence,null,2))
console.log(evidence)

const {exercise}=await import('../src/experiment.mjs')
const {signatures,paths,publicBlock,rows}=await exercise()
a.deepEqual([signatures,paths],[2,2])
a.deepEqual(rows.map(r=>r.entries),[0,1,1,2])
console.log({localSignatures:signatures,localPaths:paths,recordedControlBlock:publicBlock,liveTransfer:'unverified'})
