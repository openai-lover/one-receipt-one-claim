import {build} from './build.mjs'
import {strict as a} from 'node:assert'
import {parseEventLogs,keccak256,encodeFunctionData} from 'viem'
export async function review(client,deployHash,runHash){
 const p=build()
 a.equal(await client.getChainId(),97)
 const get=async hash=>{
  const tx=await client.getTransaction({hash})
  const r=await client.getTransactionReceipt({hash})
  a.equal(tx.value,0n);a.equal(r.status,'success')
  const block=await client.getBlock({blockNumber:r.blockNumber})
  a.equal(r.blockHash,block.hash)
  return {tx,r,summary:{hash,height:Number(r.blockNumber),blockHash:block.hash,gasUsed:Number(r.gasUsed)}}
 }
 const x=await get(deployHash),y=await get(runHash)
 const address=x.r.contractAddress
 a.equal(x.tx.input,p.deploy);a.equal(y.tx.input,p.run)
 a.equal(x.tx.from,y.tx.from);a.equal(y.tx.to.toLowerCase(),address.toLowerCase())
 a.equal(await client.getCode({address}),p.runtime)
 const rows=parseEventLogs({abi:p.abi,logs:y.r.logs,strict:true}).map(e=>{
  a.equal(e.address.toLowerCase(),address.toLowerCase())
  return [Number(e.args.invoice),Number(e.args.outcome),Number(e.args.accepted)]
 })
 a.deepEqual(rows,[[2,0,0],[1,3,1],[1,1,1],[2,3,2]])
 const call=(functionName,args=[])=>client.readContract({abi:p.abi,address,functionName,args})
 a.equal(await call('count'),2n)
 for(const [i,v] of p.args.entries()){
  a.equal(await call('statements',[i+1]),p.pinned[i])
  a.equal(await call('usedOutput',[v.pubSignals[1]]),true)
  a.equal(await call('usedNullifier',[v.pubSignals[0]]),true)
  a.equal(await call('evaluate',[i+1,v]),1)
  const check=s=>call('verifyProof',[v.pA,v.pB,v.pC,s])
  a.equal(await check(v.pubSignals),true)
  const altered=[...v.pubSignals];altered[1]+=1n
  a.equal(await check(altered),false)
 }
 return {scope:'Independent BSC 97 claim trial. Verifies two synthetic v2 proofs and fixed assignments from a private devnet. No public pool settlement, live screening or funds.',chainId:97,address,compiler:p.compiler,runtimeHash:keccak256(p.runtime),deploy:x.summary,run:y.summary,decisions:rows,accepted:2,proofsRechecked:2,changedOutputsRejected:2,usedReceiptsBlocked:2}
}
