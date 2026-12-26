import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as S from './sdk.mjs'
import {parseEventLogs,toHex,parseAbi,encodeFunctionData,keccak256} from 'viem'
import {strict as a} from 'node:assert'
import {sandbox,local,entry,vault,native,pp,guide,view,send} from './fork.mjs'
const cryptoService=new S.CryptoService(),hashService=await S.PoseidonHashService.create()
const merkleService=new S.MerkleService({hashService})
const notes=new S.NoteComputationService({hashService,cryptoService})
const witness=new S.WitnessPreparationService({noteComputationService:notes,hashService,merkleService})
const context=new S.EvmContextHashService()
const prover=new S.ProofService({circuitArtifacts:new S.LocalCircuitArtifacts({baseDir:process.cwd()}),groth16Prover:new S.Groth16Prover()})
const secret=()=>cryptoService.generateSecret()
const hash=(...xs)=>hashService.hash(xs)
async function verify(address,p){
 const abi=parseAbi(['function verifyProof(uint256[2],uint256[2][2],uint256[2],uint256['+p.pubSignals.length+']) view returns (bool)'])
 return local.readContract({address,abi,functionName:'verifyProof',args:[p.pA,p.pB,p.pC,p.pubSignals]})
}
async function deposit(tokenId,ownerAddress){
 const value=toHex(50n*10n**18n)
 const noteSecret=secret(),depositSecret=secret()
 const noteAddressHash=notes.computeNoteAddressHash(ownerAddress,noteSecret)
 const label=notes.computeLabel(notes.computePrecommitment(noteAddressHash,tokenId,value),depositSecret)
 const commitment=notes.computeFullCommitment({noteAddressHash,value,tokenId,label})
 const pair=cryptoService.generateEphemeralKeyPair()
 const data=notes.generateNoteData({noteSecret,value,tokenId,label},pair.publicKey)
 const w=await witness.buildDepositWitness({noteAddressHash,tokenId,value,depositSecret,context:context.computeDepositContext(data)})
 const proof=await prover.proveDeposit(w)
 a.equal(await prover.verifyDeposit(proof),true)
 const p=prover.formatForChain(proof)
 a.equal(p.pubSignals[0],BigInt(commitment))
 return {p,data,pair,note:{ownerAddress,commitment,noteSecret,noteAddressHash,tokenId,value,label,isOwned:true,status:'ACTIVE'}}
}
async function transfer(note,createdAtBlock,env){
 const {ownerAddress,tokenId,value,label,commitment}=note
 const [one,two]=env?.requests??await requestPair(tokenId,value)
 const recipient=one.recipientAddress
 const noteAddressHash=one.noteAddressHashes[0]
 const out={noteAddressHash,value,tokenId,label}
 const data=notes.generatePaymentRequestNoteData(out,one.paymentPubKey,one.tag)
 const privateNullifyingKey=env?.nullKey??secret(),privateRevocableKey=env?.revKey??secret()
 const stateLeaf=hash(S.COMMITMENT_LEAF_TAG,commitment,createdAtBlock)
 const keyLeaf=hash(ownerAddress,hash(privateNullifyingKey),notes.computeAuthDigest(privateRevocableKey))
 const aspLeaf=notes.computeLabelHash(label)
 const output=notes.computeFullCommitment(out)
 const params={processor:env?.processor??toHex(321n,{size:20}),data:'0x'}
 const w=await witness.buildTransactWitness({inputNotes:[{...note,createdAtBlock,spentAtBlock:null,txHash:toHex(1n,{size:32})}],
  changeNotes:[{...out,commitment:output,ownerAddress:recipient,noteSecret:one.noteSecretsMap.get(noteAddressHash),isOwned:false,status:'PENDING'}],
  ownerAddress,privateNullifyingKey,privateRevocableKey,tokenId,amountOut:'0x0',tokenIdOut:'0x0',
  context:context.computeTransactContext(params,[data]),stateLeaves:env?.state??[stateLeaf,hash('0x01')],keystoreLeaves:env?.keys??[keyLeaf,hash('0x02')],aspLeaves:env?.asp??[aspLeaf,hash('0x03')]})
 const result=await prover.proveTransact(w,1,1)
 a.equal(await prover.verifyTransact(result,1,1),true)
 const p=prover.formatForChain(result)
 a.equal(p.pubSignals[1],BigInt(output))
 const {encryptedPayload,ephemeralPubKey}=S.decodeNoteData(data.data)
 const decrypt=r=>notes.decodePaymentRequestNotePayload(cryptoService.decrypt(encryptedPayload,cryptoService.ecdh(r.paymentPrivKey,ephemeralPubKey)))
 a.throws(()=>decrypt(two))
 const recovered=decrypt(one)
 a.equal(BigInt(notes.computeFullCommitment(recovered)),BigInt(output))
 a.equal(BigInt(recovered.value),BigInt(value))
 return {p,data,params,output}
}
async function requestPair(tokenId,value){
 const recipient=toHex(202n,{size:20}), pair=cryptoService.generateEphemeralKeyPair()
 const requests=new S.PaymentRequestService({ownerAddress:recipient,cryptoService,hashService,noteComputationService:notes,
  keystoreManager:{getViewingKeyPair:()=>pair},storageAdapter:{saveState:async()=>{}}})
 const sdk=new S.PoolSessionTransfer({ownerAddress:recipient,paymentRequestService:requests,cryptoService,noteComputationService:notes,addressSchema:S.AddressSchema})
 for(let i=0;i<2;i++)await sdk.generatePaymentRequest({amount:value,tokenId,slots:2})
 return requests.list()
}
export {deposit,transfer,requestPair,secret,hash,notes,cryptoService,hashService,merkleService,verify}
async function main(){
 const first=await deposit(native,toHex(101n,{size:20}))
 console.log('Official deposit proof passed SDK')
 const second=await transfer(first.note,toHex(1750000000))
 console.log('Official 1x1 proof passed SDK and encrypted note opened')
 if(process.argv.includes('--sdk-only'))return
 await sandbox(async({account,active,summary})=>{
  const {p,data,note}=first
  const code=await Promise.all(active.map(address=>local.getCode({address})))
  a.deepEqual(code.map(c=>keccak256(c)),summary.codeHashes.slice(0,2))
  const controls=[]
  for(const [i,proof] of [p,second.p].entries()){
   const [activeValid,guideValid]=await Promise.all([active[i],guide[i]].map(addr=>verify(addr,proof)))
   const edited={...proof,pubSignals:proof.pubSignals.map((x,j)=>j===0?x+1n:x)}
   const altered=await verify(active[i],edited)
   a.deepEqual([activeValid,guideValid,altered],[true,false,false])
   controls.push({circuit:i?'transact_1x1':'deposit',sdkVerified:true,activeValid,guideValid,altered})
  }
  const value=BigInt(note.value)
  const fee=value*BigInt(summary.native[2])/10000n
  const call=encodeFunctionData({abi:S.ENTRYPOINT_DEPOSIT_ABI,functionName:'deposit',args:[p,data,'0x']})
  const receipt=await send(account,entry,call,value+fee)
  a.equal(receipt.status,'success')
  const created=await view(vault,'commitments',[BigInt(note.commitment)])
  const at=await local.getBlock({blockNumber:receipt.blockNumber})
  a.equal(created,at.timestamp)
  const events=parseEventLogs({abi:parseAbi(['event Note(bytes32 indexed hint,bytes data)']),logs:receipt.logs})
  a.equal(events.length,1)
  a.equal(events[0].address.toLowerCase(),vault)
  const {ephemeralPubKey,encryptedPayload}=S.decodeNoteData(events[0].args.data)
  const opened=notes.decodeNotePayload(cryptoService.decrypt(encryptedPayload,cryptoService.ecdh(first.pair.privateKey,ephemeralPubKey)))
  const nh=notes.computeNoteAddressHash(note.ownerAddress,opened.noteSecret)
  a.equal(BigInt(notes.computeFullCommitment({...opened,noteAddressHash:nh})),BigInt(note.commitment))
  const row={at:new Date().toISOString(),scope:'Read-only BNB 56 fork. Synthetic native BNB deposit on local chain 31337 only. Transfer verifier test uses local sample roots. No public payment, ASP decision or approval.',publicWrites:0,entry,vault,...summary,controls,deposit:{token:'synthetic BNB',units:'50',success:true,commitmentRecorded:true,noteEvents:events.length,recipientDecoded:true,gasUsed:Number(receipt.gasUsed)}}
  console.log('Fork',row.controls,row.deposit)
  if(process.argv.includes('--cache')){
   const saved=JSON.parse(readFileSync('fork-result.json'))
   a.deepEqual(summary.codeHashes.slice(0,2),saved.codeHashes.slice(0,2))
   writeFileSync('runtime-local.json',JSON.stringify(code))
  }
  if(process.argv.includes('--record')){
   writeFileSync('runtime-local.json',JSON.stringify(code))
   writeFileSync('fork-result.json',JSON.stringify(row,null,2)+'\n')
  }
 })
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)try{await main();process.exit(0)}catch(e){console.error(e.name,e.details?.replace(/0x[0-9a-f]{12,}/ig,'[hex]').slice(0,230),e.shortMessage||e.message?.slice(0,100),e.cause?.name,e.stack?.split('\n').filter(l=>l.includes('proof.mjs')||l.includes('fork.mjs')).map(l=>l.split('r19-pools/').at(-1)));process.exit(1)}
