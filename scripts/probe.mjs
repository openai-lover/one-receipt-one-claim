import {writeFileSync} from 'node:fs'
import {createPublicClient,http,parseAbi,keccak256} from 'viem'
import {bsc} from 'viem/chains'
const client=createPublicClient({chain:bsc,transport:http('https://bsc-rpc.publicnode.com',{timeout:12000,retryCount:0})})
const d={vault:'0x0eb42804bf897662af851370eaeadcdbec1b97ed',implementation:'0x5f89cd5c3610c2ad870b1b33126d209fecdb69c7',entry:'0xca1e072236d231130059eea6bfceb7f4e9a1f0c3',registry:'0x259c0bea1d783c202509bd3b2688d23b8aef58b0',depositVerifier:'0x49ab3f48ff9fa603ee81e5f28eb4214798e29862',transact1x1:'0x1c838ca4bb05838907e99a3e328e14d87a6859c1',token:'0x6c17be9c864254ca4b2d36223f31ade94b4d64c2'}
const r={utc:new Date(),source:'https://docs.privacypools.com/deployments/bnb',rpc:'bsc-rpc.publicnode.com',contracts:d,scope:'Read-only state. No private payment or ASP decision.',checks:{}}
async function check(name,f){
 const start=performance.now()
 try{let value=await f();r.checks[name]={value,ms:Math.round(performance.now()-start)};return value}
 catch(e){r.checks[name]={error:e.name,ms:Math.round(performance.now()-start)}}
}
if(await check('chain',()=>client.getChainId())===56){
 const block=await check('finalized',async()=>{const {hash,number}=await client.getBlock({blockTag:'finalized'});return {hash,number}})
 if(block){
 const blockNumber=block.number
 for(const [k,address] of Object.entries(d)) await check(k,async()=>{let code=await client.getCode({address,blockNumber});if(!code||code==='0x')throw Error();return keccak256(code)})
 await check('implementationSlot',async()=> (await client.getStorageAt({address:d.vault,slot:'0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc',blockNumber})).slice(-40)===d.implementation.slice(2))
 await check('logs',async()=> (await client.getLogs({address:d.vault,fromBlock:blockNumber-4n,toBlock:blockNumber})).length)
 await check('units',()=>client.readContract({address:d.token,abi:parseAbi(['function decimals() view returns (uint8)']),functionName:'decimals',blockNumber}))
 await check('asset',()=>client.readContract({address:d.entry,abi:parseAbi(['function assets(address) view returns (bool enabled,uint256 minAmount,uint256 vettingFeeBPS,uint256 maxRelayFee)']),functionName:'assets',args:[d.token],blockNumber}))
 }}
await check('relayer',async()=>{const x=await fetch('https://relayer-v2-prod-149184580131.us-east1.run.app/v1/details',{signal:AbortSignal.timeout(12000)});if(!x.ok)throw Error();const j=await x.json();const s=JSON.stringify(j).toLowerCase();return {http:x.status,bscListed:s.includes('"bsc"'),tokenListed:s.includes(d.token),keys:Object.keys(j).slice(0,10)}})
await check('asp',async()=>{const x=await fetch('https://api-v2.0xbow.io/public-key',{signal:AbortSignal.timeout(12000)});return {http:x.status,keyMatches:(await x.text()).toLowerCase().includes('3f651e2321b9b78c3690064b025b610942cbf755e28d44726378cf853cfd8f34')}})
const s=JSON.stringify(r,(_,v)=>typeof v==='bigint'?String(v):v,2)
if(process.argv.includes('--record'))writeFileSync('evidence/public/bnb-recheck.json',s)
console.log(s)
