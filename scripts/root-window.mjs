// No user-generated data or account arguments. Public ring indices only.
import {createPublicClient,http,parseAbi,toHex} from 'viem'
import {bsc} from 'viem/chains'
import {LeanIMT} from '@zk-kit/lean-imt'
import {strict as a} from 'node:assert'
import {writeFileSync} from 'node:fs'
import {EvmPoolVaultChainAdapter} from '../vendor/protocol.mjs'
import {PoseidonHashService} from '../vendor/requests.mjs'
import {pool} from './sdk.mjs'
const urls=['https://bsc-rpc.publicnode.com','https://bsc-dataseed.bnbchain.org']
const nodes=urls.map(url=>createPublicClient({chain:bsc,cacheTime:0,transport:http(url,{timeout:10000,retryCount:0,fetchOptions:{credentials:'omit',redirect:'error'}})}))
const abi=parseAbi(['function currentRootIndex() view returns (uint32)','function roots(uint256) view returns (uint256)'])
const hash=await PoseidonHashService.create()
const synthetic=new LeanIMT((l,r)=>hash.hash([l,r]),['0x01','0x02']).root
const finalized=await Promise.all(nodes.map(n=>n.getBlock({blockTag:'finalized'})))
const blockNumber=finalized.reduce((v,b)=>b.number<v?b.number:v,finalized[0].number)
const reads=await Promise.all(nodes.map(async(n,i)=>{
 a.equal(await n.getChainId(),56)
 const block=await n.getBlock({blockNumber})
 const read=(functionName,args=[])=>n.readContract({address:pool,abi,blockNumber,functionName,args})
 const index=await read('currentRootIndex')
 const vault=new EvmPoolVaultChainAdapter({contractAddress:pool,rpcInteractor:{readContract:p=>{
  a.equal(p.functionName,'isKnownRoot')
  a.equal(p.address.toLowerCase(),pool)
  return n.readContract({...p,blockNumber})
 }}})
 const root=await read('roots',[BigInt(index)])
 const known=await vault.isKnownRootRaw(toHex(root))
 const controlKnown=await vault.isKnownRootRaw(synthetic)
 a.ok(root>0n&&known===true&&controlKnown===false)
 a.equal(block.hash,(await n.getBlock({blockNumber})).hash)
 return {url:urls[i],chain:56,pool,number:Number(blockNumber),hash:block.hash,index,root:toHex(root),known,synthetic,controlKnown}
}))
a.deepEqual({...reads[0],url:''},{...reads[1],url:''})
console.log(reads[0])
if(process.argv.includes('--record'))writeFileSync('evidence/public/root-window.json',JSON.stringify({at:new Date().toISOString(),scope:'Public vault snapshot and fixed Poseidon(1,2) tree control. No user data or payments.',reads},null,2)+'\n')
