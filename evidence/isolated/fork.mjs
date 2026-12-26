// Guarded local devnet only. No private keys, seed phrases or public submissions.
import {spawn} from 'node:child_process'
import {strict as a} from 'node:assert'
import {setTimeout as wait} from 'node:timers/promises'
import {createPublicClient,http,parseAbi,encodeAbiParameters,keccak256,toHex} from 'viem'
import {DEPLOYMENTS} from './sdk.mjs'
export const vault='0x0eb42804bf897662af851370eaeadcdbec1b97ed',entry='0xca1e072236d231130059eea6bfceb7f4e9a1f0c3'
export const guide=['0x49ab3f48ff9fa603ee81e5f28eb4214798e29862','0x1c838ca4bb05838907e99a3e328e14d87a6859c1']
export const pp='0x6c17be9c864254ca4b2d36223f31ade94b4d64c2'
export const native='0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'
const source='https://bsc-dataseed.bnbchain.org'
const target='http://127.0.0.1:18534'
const chain=url=>createPublicClient({cacheTime:0,transport:http(url,{timeout:30000,retryCount:0,fetchOptions:{credentials:'omit',redirect:'error'}})})
export const local=chain(target)
const abi=parseAbi(['function assets(address) view returns (bool,uint256,uint256,uint256)','function depositVerifier() view returns (address)','function verifiers(bytes32) view returns (address,bytes4)','function commitments(uint256) view returns (uint256)','function poolVault() view returns (address)','function balanceOf(address) view returns (uint256)'])
export const view=(address,functionName,args=[])=>local.readContract({address,abi,functionName,args})
export async function send(account,to,data,value=0n){
 a.equal(await local.getChainId(),31337)
 const tx={from:account,...(to?{to}:{}),data,value:toHex(value),gas:'0x989680'}
 const hash=await local.request({method:'eth_sendTransaction',params:[tx]})
 return local.waitForTransactionReceipt({hash,timeout:28000,pollingInterval:200,confirmations:1})
}
export async function sandbox(run,offline=false){
 const publicChain=chain(source)
 if(!offline)a.equal(await publicChain.getChainId(),56)
 const block=offline?{number:0n}:await publicChain.getBlock({blockTag:'finalized'})
 const height=Number(block.number)
 const binary=process.env.ANVIL||'anvil'
 // Avoid using any previously running local JSON-RPC service.
 let occupied=false
 try{await fetch(target,{signal:AbortSignal.timeout(900)});occupied=true}catch{}
 a.equal(occupied,false,'Local test port is already in use')
 const proc=spawn(binary,['--host','127.0.0.1','--port','18534','--chain-id','31337','--silent','--hardfork','cancun',...(offline?[]:['--no-storage-caching','--fork-url',source,'--fork-block-number',String(height)])],{env:{PATH:process.env.PATH,HOME:process.cwd()},stdio:'ignore'})
 try{
  for(let i=0;i<90;i++){
   a.equal(proc.exitCode,null,'Anvil stopped')
   try{if(await local.getChainId()===31337)break}catch{}
   await wait(200)
  }
  a.equal(await local.getChainId(),31337)
  if(!offline)a.equal((await local.getBlock({blockNumber:block.number})).hash,block.hash)
  const [account]=await local.request({method:'eth_accounts'})
  a.ok(account)
  if(offline)return await run({account})
  const id=keccak256(encodeAbiParameters([{type:'uint256'},{type:'uint256'}],[1n,1n]))
  const [addr,[verifier,selector],targetVault,bnb,usdt]=await Promise.all([view(vault,'depositVerifier'),view(vault,'verifiers',[id]),view(entry,'poolVault'),view(entry,'assets',[native]),view(entry,'assets',[pp])])
  a.equal(targetVault.toLowerCase(),vault)
  const active=[addr.toLowerCase(),verifier.toLowerCase()]
  const codeHashes=await Promise.all([...active,...guide].map(async address=>keccak256(await local.getCode({address}))))
  const summary={source,height,hash:block.hash,fork:31337,active,selector,guide,codeHashes,defaultSdkNetworks:Object.keys(DEPLOYMENTS),native:bnb.map(String),ppUSDT:usdt.map(String)}
  console.log('Pinned',height,active,summary.native)
  await run({account,active,summary})
 }finally{proc.kill('SIGTERM')}
}
