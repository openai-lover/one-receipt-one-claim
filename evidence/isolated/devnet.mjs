// Completely separate synthetic development deployment. No fork, outside RPC,
// credential, pre-existing user or public ASP participation in this stage.
import {strict as a} from 'node:assert'
import {writeFileSync,readFileSync} from 'node:fs'
import {encodeDeployData,encodeFunctionData,parseEventLogs,keccak256,toHex,stringToHex,concatHex,zeroAddress} from 'viem'
import poseidon from './compiler/node_modules/poseidon-solidity/index.js'
import * as S from './sdk.mjs'
import {sandbox,send,local} from './fork.mjs'
import {deposit,transfer,secret,hash,notes,cryptoService,hashService,merkleService,verify} from './proof.mjs'
import {ledger} from './ledger.mjs'
const json=f=>JSON.parse(readFileSync(f,'utf8'))
const bundle=json('contracts.json'),snapshot=json('fork-result.json'),runtime=json('runtime-local.json')
a.deepEqual(runtime.map(r=>keccak256(r)),snapshot.codeHashes.slice(0,2))
const result={at:new Date().toISOString(),scope:'Isolated chain 31337, official source contracts and synthetic ERC20, issuer, keys, requests and locally appointed ASP. No real ppUSDT, public funds, actual screening, or live BNB transfer.',publicWrites:0,
 reference:snapshot.height,compiler:'solc 0.8.32, viaIR, Cancun, 200 optimizer runs',protocol:'61fac03acd1fc306164ddc234f7fac4147d04493',sdk:'1.0.2',circuits:'1.0.0',deployments:[],calls:[],claims:[]}
const abi=n=>bundle[n].abi
const encoded=(n,functionName,args)=>encodeFunctionData({abi:abi(n),functionName,args})
const t=performance.now()
let stage='start'
async function exercise({account}){
 const accounts=await local.request({method:'eth_accounts'})
 const libs={}
 async function deploy(name,args=[],raw){
  stage='deploy '+name
  let data=raw
  if(!data){
   let {bytecode,links}=bundle[name]
   for(const file of Object.values(links))for(const [key,refs] of Object.entries(file)){
    a.ok(libs[key])
    for(const {start,length} of refs)bytecode=bytecode.slice(0,2*start)+libs[key].slice(2)+bytecode.slice(2*(start+length))
   }
   data=encodeDeployData({abi:abi(name),bytecode:'0x'+bytecode,args})
  }
  const r=await send(account,null,data)
  a.equal(r.status,'success')
  const address=r.contractAddress.toLowerCase()
  result.deployments.push({name,gas:Number(r.gasUsed)})
  return address
 }
 async function run(n,addr,fn,args=[],from=account,expected='success'){
  stage=n+'.'+fn+' '+expected
  const receipt=await send(from,addr,encoded(n,fn,args))
  result.calls.push({call:n+'.'+fn,status:receipt.status,gas:Number(receipt.gasUsed)})
  a.equal(receipt.status,expected)
  return receipt
 }
 const read=(n,address,functionName,args=[])=>local.readContract({address,abi:abi(n),functionName,args})
 for(const name of ['PoseidonT3','PoseidonT4'])libs[name]=await deploy(name,[],poseidon[name].bytecode)
 libs.LeanIMT=await deploy('LeanIMT')
 // Deploy the exact two public BNB verifier runtimes in a clean local chain.
 // Standard initcode copies a fixed byte string into the new account's code.
 const verifiers=[]
 for(const [i,code] of runtime.entries()){
  const len=toHex((code.length-2)/2,{size:2})
  const addr=await deploy(i?'Verifier1x1':'DepositVerifier',[],concatHex(['0x61',len,'0x80600a3d393df3',code]))
  a.equal(keccak256(await local.getCode({address:addr})),snapshot.codeHashes[i])
  verifiers.push(addr)
 }
 const router=await deploy('AccessRouter',[account,account,[],account,[],[],account,account])
 async function proxy(n,args){
  const logic=await deploy(n,[router])
  return deploy('ERC1967Proxy',[logic,encoded(n,'initialize',args)])
 }
 const token=await deploy('TestAsset')
 const asp=await proxy('ASPRegistry',[])
 const store=await proxy('Keystore',[86400n,2n**18n])
 const vault=await proxy('PoolVault',[100,[{n:1,m:1,verifier:{addr:verifiers[1],selector:snapshot.selector}}],asp,store,zeroAddress,verifiers[0],2n**22n])
 const entry=await proxy('Entrypoint',[vault])
 await run('AccessRouter',router,'grantRole',[keccak256(stringToHex('DEPOSITOR_ROLE')),entry])
 await run('Entrypoint',entry,'setAssetConfiguration',[token,[true,1n,0n,0n]])
 await run('TestAsset',token,'approve',[entry,100n*10n**18n])
 console.log('Initialized fresh official vault, entrypoint, access roles, keystore and local ASP')
 const {ordered,docs,db,sdk}=await ledger(vault,token)
 const nullKey=secret(),revKey=secret(),keys=[],state=[],aspLeaves=[],inputs=[],funding={}
 for(const [idx,who] of accounts.slice(0,2).entries()){
  const auth=notes.computeAuthDigest(idx===0?revKey:secret())
  const nk=hash(idx===0?nullKey:secret())
  keys.push(hash(who,nk,auth))
  await run('Keystore',store,'setAuthPolicy',[BigInt(auth),BigInt(nk)],who)
 }
 const root=async leaves=>BigInt((await merkleService.generateMerkleProof(leaves,leaves[0])).root)
 a.equal(await read('Keystore',store,'currentRoot'),await root(keys))
 for(let i=0;i<2;i++){
  stage='deposit proof '+i
  const {p,note,data}=await deposit(token,account)
  a.equal(await verify(verifiers[0],p),true)
  const rec=await run('Entrypoint',entry,'deposit',[p,data,'0x'])
  const when=await read('PoolVault',vault,'commitments',[BigInt(note.commitment)])
  a.ok(when>0n)
  funding[i?'B':'A']=p
  inputs.push({note,when:toHex(when)})
  state.push(hash(S.COMMITMENT_LEAF_TAG,note.commitment,toHex(when)))
  aspLeaves.push(notes.computeLabelHash(note.label))
  a.equal(parseEventLogs({abi:abi('PoolVault'),logs:rec.logs,eventName:'Note'}).length,1)
 }
 a.equal(await read('TestAsset',token,'balanceOf',[vault]),100n*10n**18n)
 a.ok(await read('PoolVault',vault,'isKnownRoot',[await root(state)]))
 console.log('Deposits and observed state tree matched')
 const discovered=[],confirmed=new Set(),payload={}
 for(const [i,{note,when}] of inputs.entries()){
  stage='transfer proof '+i
  const requests=[ordered[i],ordered[1-i]]
  const {p,data,params,output}=await transfer(note,when,{requests,nullKey,revKey,state,keys,asp:aspLeaves,processor:account})
  a.equal(await verify(verifiers[1],p),true)
  payload[i?'B':'A']=p
  const proof={...p,pubSignals:p.pubSignals.map(x=>[x])}
  const args=[proof,params,[data]]
  if(!i){
   // An unapproved fixture cannot settle. Only the local postman can set the synthetic root.
   await run('PoolVault',vault,'transact',args,account,'reverted')
   a.equal(await read('PoolVault',vault,'commitments',[BigInt(output)]),0n)
   await run('ASPRegistry',asp,'updateASPRoot',[await root(aspLeaves),stringToHex('local-test-only')])
   await run('PoolVault',vault,'transact',[proof,params,[{...data,hint:toHex(0n,{size:32})}]],account,'reverted')
  }
  const rec=await run('PoolVault',vault,'transact',args)
  a.ok(await read('PoolVault',vault,'commitments',[BigInt(output)])>0n)
  a.ok(await read('PoolVault',vault,'spentNullifiers',[p.pubSignals[0]])>0n)
  await run('PoolVault',vault,'transact',args,account,'reverted')
  const [evt]=parseEventLogs({abi:abi('PoolVault'),logs:rec.logs,eventName:'Note'})
  const event={hint:evt.args.hint,...S.decodeNoteData(evt.args.data),blockNumber:toHex(rec.blockNumber),txHash:rec.transactionHash}
  const scanner=new S.EvmNoteDiscoveryService({cryptoService,hashService,noteComputationService:notes,addressFieldConverter:new S.EvmAddressFieldConverter()})
  const [found]=scanner.scanPaymentRequests([event],ordered)
  a.equal(found.paymentId,requests[0].paymentId)
  a.equal(BigInt(found.commitment),BigInt(output))
  a.equal(scanner.scanPaymentRequests([event],[requests[1]]).length,0)
  a.equal(scanner.scanPaymentRequests([{...event,hint:requests[1].tag}],[requests[1]]).length,0)
  const ownerAddress=requests[0].recipientAddress
  discovered.push({hash:notes.computeNoteAddressHash(ownerAddress,found.noteSecret),ownerAddress,secret:found.noteSecret,tokenId:token,value:found.value,label:found.label,chain:31337,pool:vault,commitment:found.commitment})
  confirmed.add(found.commitment)
 }
 stage='request claim sequence'
 for(const [n,j] of [[0,1],[0,0],[0,0],[1,1]]){
  const outcome=sdk.claim(db,docs[j],[discovered[n]],id=>confirmed.has(id))
  result.claims.push({receipt:n?'B':'A',invoice:j?'B':'A',outcome,entries:db.prepare('SELECT count(*) AS n FROM settled').get().n})
 }
 a.deepEqual(result.claims.map(x=>x.entries),[0,1,1,2])
 a.deepEqual(result.claims.map(x=>x.outcome),['rejected: mismatch','verified: local claim','rejected: replay','verified: local claim'])
 db.close()
 result.checked={signedRequests:2,slots:4,syntheticUnitsEach:50,depositProofs:2,transactProofs:2,missingAspBlocked:true,changedHintBlocked:true,onChainReplaysRejected:2,committed:2,nullifiersSpent:2,discoveredBySdk:2,wrongRequestDiscoveries:0,alteredHintDiscoveries:0}
 result.elapsedMs=Math.round(performance.now()-t)
 console.log('Devnet',result.checked,result.claims)
 if(process.argv.includes('--fixture')){
  a.deepEqual(payload.A.pubSignals.slice(2,5),payload.B.pubSignals.slice(2,5))
  for(const i of [0,1,7])a.notEqual(payload.A.pubSignals[i],payload.B.pubSignals[i])
  for(const [name,body] of [['proofs',payload],['funding',funding]])
   writeFileSync('standalone/'+name+'.json',JSON.stringify(body,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n',{flag:'wx'})
 }
 if(process.argv.includes('--record'))writeFileSync('devnet-result.json',JSON.stringify(result,null,2)+'\n')
}
try{await sandbox(exercise,true);process.exit(0)}catch(e){
 console.error(stage,e.name,e.shortMessage||e.message?.replace(/0x[0-9a-f]{10,}/gi,'[hex]').slice(0,150),e.stack?.split('\n').filter(x=>x.includes('/devnet.mjs:')).map(x=>x.split('devnet.mjs:').at(-1).slice(0,16)))
 process.exit(1)
}
