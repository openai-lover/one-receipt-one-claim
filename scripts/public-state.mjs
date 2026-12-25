import {createPublicClient,http} from 'viem'
import {bsc} from 'viem/chains'
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {readState,validate} from './metadata.mjs'
import first from '../evidence/public/bnb.json' with {type:'json'}

const endpoints=['https://bsc-rpc.publicnode.com','https://bsc-dataseed.bnbchain.org']
const clients=endpoints.map(url=>createPublicClient({chain:bsc,cacheTime:0,
 transport:http(url,{timeout:12000,retryCount:0,fetchOptions:{credentials:'omit',redirect:'error'}})}))
const report={startedAt:new Date().toISOString(),scope:'Read-only BNB 56 protocol metadata and deterministic nonpayment control. No receipt, deposit, transfer, withdrawal, swap or yield execution.',
 sdk:'1.0.2',commit:'61fac03acd1fc306164ddc234f7fac4147d04493',deployedByProject:0,confirmedTransfers:0,
 providers:[],observations:[]}
const historical=first.checks.finalized.value
async function run(){
 const targets=await Promise.all(clients.map(async (client,i)=>{
  const chain=await client.getChainId()
  assert.equal(chain,56)
  const {number,hash}=await client.getBlock({blockTag:'finalized'})
  return {provider:endpoints[i],chain,finalized:Number(number),hash}
 }))
 report.providers=targets
 const recent=targets.reduce((a,b)=>a.finalized<=b.finalized?a:b)
 const planned=[
  [0,'recent',recent.finalized,recent.hash],
  [1,'recent',recent.finalized,recent.hash],
  [0,'historical',Number(historical.number),historical.hash],
  [1,'historical',Number(historical.number),historical.hash]
 ]
 for(const [i,kind,height,hash] of planned){
  const r={provider:endpoints[i],kind,height,readComplete:false}
  const t=performance.now()
  try{
   r.state=await readState(clients[i],height,hash)
   r.verdict=validate(r.state)
   r.readComplete=true
  }catch(e){
   r.error=e.name
   // Never log calldata, provider responses or account data.
   if(e.name==='AssertionError')r.error='State or ABI mismatch'
   if(process.argv.includes('--diagnose'))console.error(kind,e.name,e.stack?.split('\n').find(x=>x.includes('metadata.mjs'))?.split('metadata.mjs').at(-1))
  }
  r.ms=Math.round(performance.now()-t)
  report.observations.push(r)
 }
 const [left,right,prior,secondary]=report.observations
 if(left.readComplete&&right.readComplete){assert.deepEqual(left.state,right.state);report.twoProvidersAgree=true}
 if(prior.readComplete){
  const a=prior.state.asset
  assert.deepEqual([a.enabled,a.minimum,a.feeBps,a.relayCap],first.checks.asset.value)
  report.priorAssetMatches=true
  if(secondary.readComplete){
   assert.deepEqual(prior.state,secondary.state)
   report.historicalPairAgrees=true
  }
 }
 const hold=report.observations.some(r=>r.verdict?.release==='hold')
 report.liveCompatibility='unverified'
 report.release=hold?'hold for verifier mismatch':'inconclusive'
 if(!report.twoProvidersAgree||!report.priorAssetMatches)process.exitCode=1
 else if(hold)process.exitCode=2
}
try{await run()}catch(e){report.error=e.cause?.code||e.name;process.exitCode=1}
report.finishedAt=new Date().toISOString()
const result=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--record'))writeFileSync('evidence/public/protocol-recheck.json',result)
console.log(result)
