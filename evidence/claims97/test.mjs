import {spawn} from 'node:child_process'
import {createPublicClient,http} from 'viem'
import {setTimeout as wait} from 'node:timers/promises'
import {strict as a} from 'node:assert'
import {build} from './build.mjs'
import {review} from './audit.mjs'
const p=build()
const proc=spawn(process.env.ANVIL||'anvil',['--host','127.0.0.1','--chain-id','97','--port','18697','--silent','--hardfork','cancun'],{stdio:'ignore'})
try{
 const c=createPublicClient({transport:http('http://127.0.0.1:18697',{retryCount:0,timeout:1500}),cacheTime:0})
 for(let i=0;i<25;i++){await wait(170);if(proc.exitCode!==null)throw Error('Local start failed');try{if(await c.getChainId()===97)break}catch{}}
 const [from]=await c.request({method:'eth_accounts'})
 const send=async(data,to)=>{const hash=await c.request({method:'eth_sendTransaction',params:[{from,data,to,gas:'0x1e8480'}]})
 return c.waitForTransactionReceipt({hash,timeout:10000,pollingInterval:100})}
 const x=await send(p.deploy)
 a.equal(x.status,'success')
 const address=x.contractAddress
 const evalProof=(i,o)=>c.readContract({address,abi:p.abi,functionName:'evaluate',args:[i,o]})
 a.equal(await evalProof(1,p.args[0]),3)
 a.equal(await evalProof(2,p.args[0]),0)
 a.equal(await evalProof(1,{...p.args[0],pA:p.args[1].pA}),2)
 const y=await send(p.run,address);a.equal(y.status,'success')
 const r=await review(c,x.transactionHash,y.transactionHash)
 console.log('Local claims, gas',r.deploy.gasUsed,r.run.gasUsed,r.decisions)
}finally{proc.kill()}
