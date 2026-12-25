// Only fixed public configuration and one deterministic, made-up negative control.
// No wallet parameter, real note input, private key, event logs or account discovery.
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {encodeAbiParameters,keccak256,parseAbi,toHex} from 'viem'
import {CryptoService,NoteComputationService,PoseidonHashService} from '../vendor/requests.mjs'
import {
  ASPRegistryInteractor, EvmEntrypointChainAdapter,
  EvmPoolVaultChainAdapter, PPYieldTokenInteractor
} from '../vendor/protocol.mjs'
import legacy from '../evidence/public/bnb.json' with {type:'json'}
import {pool,token} from './sdk.mjs'

const d=legacy.contracts
const extra=parseAbi([
 'function aspRegistry() view returns (address)',
 'function depositVerifier() view returns (address)',
 'function paused() view returns (bool)',
 'function currentRootIndex() view returns (uint32)',
 'function roots(uint256) view returns (uint256)',
 'function verifiers(bytes32) view returns (address,bytes4)',
 'function decimals() view returns (uint8)'
])
const implementationSlot='0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc'
const signature=keccak256(encodeAbiParameters([{type:'uint256'},{type:'uint256'}],[1n,1n]))
const shares=50n*10n**18n
const str=val=>BigInt(val).toString()
const digest=value=>createHash('sha256').update(value).digest('hex')
const sdkReads=new Set(['poolVault','assets','latestASPRoot','latestIPFSCID','isKnownRoot','commitments','previewRedeem','previewDeposit','exchangeRate'])

// All inputs here are public constants, never operational address material.
export async function control(){
 const hashService=await PoseidonHashService.create()
 const sdk=new NoteComputationService({hashService,cryptoService:new CryptoService()})
 const owner=toHex(1n,{size:20}), seed=toHex(2n,{size:32}), label=toHex(3n,{size:32}), value=toHex(shares)
 const noteAddressHash=sdk.computeNoteAddressHash(owner,seed)
 const pre=sdk.computePrecommitment(noteAddressHash,token,value)
 const c=sdk.computeFullCommitment({noteAddressHash,tokenId:token,value,label})
 assert.equal(pre,hashService.hash([noteAddressHash,token,value,'0x0']))
 assert.equal(c,hashService.hash([pre,label]))
 return c
}

export async function readState(client,height,expectedHash){
 if(!Number.isSafeInteger(height)||height<=0)throw Error('Height required')
 const blockNumber=BigInt(height)
 const before=await client.getBlock({blockNumber})
 assert.equal(before.number,blockNumber)
 assert.equal(before.hash,expectedHash)
 const calls=[]
 const invoke=async (params)=>{
  calls.push(params.functionName)
  return client.readContract({...params,blockNumber})
 }
 const rpcInteractor={readContract:params=>{
  assert.ok(sdkReads.has(params.functionName))
  assert.ok(params.abi.some(f=>f.name===params.functionName&&f.stateMutability==='view'))
  return invoke(params)
 }}
 const config=contractAddress=>({contractAddress,rpcInteractor})
 const entry=new EvmEntrypointChainAdapter(config(d.entry))
 const vault=new EvmPoolVaultChainAdapter(config(pool))
 const asp=new ASPRegistryInteractor(config(d.registry))
 const yieldToken=new PPYieldTokenInteractor(config(token))
 const read=(functionName,args=[],address=pool)=>invoke({address,abi:extra,functionName,args})
 const fixed=await control()
 const [target,registry,deposit,paused,slot,asset,units]=await Promise.all([
  entry.getPoolVaultAddressRaw(),read('aspRegistry'),read('depositVerifier'),read('paused'),
  client.getStorageAt({address:pool,slot:implementationSlot,blockNumber}),
  entry.getAssetConfigRaw(token),read('decimals',[],token)
 ])
 assert.equal(target.toLowerCase(),pool)
 assert.equal(registry.toLowerCase(),d.registry)

 assert.equal('0x'+slot.slice(-40).toLowerCase(),d.implementation)
 assert.equal(units,18)
 const [index,route,association,rate,redeem,registered]=await Promise.all([
  read('currentRootIndex'),read('verifiers',[signature]),asp.getLatestAssociationSetData(),
  yieldToken.exchangeRate(),yieldToken.previewRedeem(shares),vault.getCommitmentValue(fixed)
 ])

 const [root,back]=await Promise.all([read('roots',[BigInt(index)]),yieldToken.previewDeposit(redeem)])
 const known=await vault.isKnownRootRaw(toHex(root))
 const codeHashes={},pinnedCodeHashes={}
 for(const [name,address] of [['depositVerifier',deposit],['transact1x1',route[0]]]){
  const code=await client.getCode({address,blockNumber})
  codeHashes[name]=code&&code!=='0x'?keccak256(code):null
  const pinned=await client.getCode({address:d[name],blockNumber})
  pinnedCodeHashes[name]=pinned&&pinned!=='0x'?keccak256(pinned):null
 }
 const end=await client.getBlock({blockNumber})
 assert.equal(end.hash,before.hash)
 return {
  height,hash:before.hash,blockUtc:new Date(Number(before.timestamp)*1000).toISOString(),
  checkedCalls:calls.sort(),stable:true,codeHashes,pinnedCodeHashes,
  contracts:{vault:target.toLowerCase(),registry:registry.toLowerCase(),depositVerifier:deposit.toLowerCase(),
   implementation:'0x'+slot.slice(-40).toLowerCase(),transact1x1:route[0].toLowerCase(),selector:route[1],paused},
  asset:{token,units,enabled:asset.enabled,minimum:str(asset.minAmount),feeBps:str(asset.vettingFeeBPS),relayCap:str(asset.maxRelayFee)},
  preview:{shares:str(shares),rate:str(rate),underlying:str(redeem),sharesBack:str(back)},
  association:{nonzero:BigInt(association.root)>0n,cidPresent:association.ipfsCID.length>0,
   rootDigest:digest(str(association.root)),cidDigest:digest(association.ipfsCID)},
  state:{index,nonzero:root>0n,known,rootDigest:digest(str(root))},
  syntheticOnly:{commitmentDigest:digest(fixed),createdAt:str(registered)}
 }
}

export function validate(s){
 assert.equal(s.stable,true)
 assert.match(s.hash,/^0x[a-f0-9]{64}$/)
 for(const field of ['vault','registry','implementation'])assert.equal(s.contracts[field],d[field])
 assert.notEqual(s.contracts.selector,'0x00000000')
 assert.equal(s.contracts.paused,false)
 assert.equal(s.asset.token,token)
 assert.equal(s.asset.units,18)
 assert.equal(s.asset.enabled,true)
 assert.ok(BigInt(s.asset.minimum)>0n&&BigInt(s.asset.minimum)<=shares)
 assert.ok(s.state.known&&s.state.nonzero&&s.association.nonzero&&s.association.cidPresent)
 assert.equal(s.preview.shares,str(shares))
 assert.ok(BigInt(s.preview.rate)>0n&&BigInt(s.preview.underlying)>0n)
 const returned=BigInt(s.preview.sharesBack)
 assert.ok(returned>0n&&returned<=shares)
 assert.equal(s.syntheticOnly.createdAt,'0')
 for(const fn of sdkReads)assert.ok(s.checkedCalls.includes(fn))
 const differences=[]
 for(const name of ['depositVerifier','transact1x1']){
  assert.match(s.contracts[name],/^0x[a-f0-9]{40}$/)
  assert.match(s.codeHashes[name],/^0x[a-f0-9]{64}$/)
  assert.match(s.pinnedCodeHashes[name],/^0x[a-f0-9]{64}$/)
  const addressDiffers=s.contracts[name]!==d[name]
  const codeDiffers=s.codeHashes[name]!==s.pinnedCodeHashes[name]
  const pinChanged=s.pinnedCodeHashes[name]!==legacy.checks[name].value
  if(addressDiffers||codeDiffers||pinChanged)differences.push({name,guide:d[name],observed:s.contracts[name],addressDiffers,codeDiffers,pinChanged})
 }
 return {release:differences.length?'hold':'further verification required',differences,
  syntheticControl:'absent',provingCompatibility:'untested',payment:'unverified'}
}
