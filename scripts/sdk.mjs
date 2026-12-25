import {CryptoService,PaymentRequestService,PoseidonHashService,PoolSessionTransfer,NoteComputationService,AddressSchema} from '../vendor/requests.mjs'
import {generateKeyPairSync,randomBytes,randomUUID,sign,verify} from 'node:crypto'
import {atomic} from './db.mjs'
export {db} from './db.mjs'
export const pool='0x0eb42804bf897662af851370eaeadcdbec1b97ed'
export const token='0x6c17be9c864254ca4b2d36223f31ade94b4d64c2'
const amount='0x'+(50n*10n**18n).toString(16)
const normalize=x=>{if(typeof x!=='string'||!/^0x[0-9a-f]{1,64}$/i.test(x))throw Error('Bad integer');return BigInt(x).toString()}
const canonical=o=>Buffer.from(JSON.stringify(o,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v))
const key=x=>[56,pool,token,normalize(x)].join('/')
export async function setup(){
 const hashService=await PoseidonHashService.create(),cryptoService=new CryptoService()
 const noteComputationService=new NoteComputationService({hashService,cryptoService})
 const ownerAddress='0x'+randomBytes(20).toString('hex'),pair=cryptoService.generateEphemeralKeyPair()
 let records=[]; const service=new PaymentRequestService({ownerAddress,cryptoService,hashService,noteComputationService,keystoreManager:{getViewingKeyPair:()=>pair},storageAdapter:{saveState:async()=>{}}})
 const transfer=new PoolSessionTransfer({ownerAddress,paymentRequestService:service,cryptoService,noteComputationService,addressSchema:AddressSchema})
 const signing=generateKeyPairSync('ed25519')
 async function generate(){
 const request=await transfer.generatePaymentRequest({amount,tokenId:token,slots:2})
 records=await service.list(); return {version:1,domain:'one-receipt.local',issuer:'demo-1',ref:randomUUID(),chain:56,pool,token,amount:normalize(amount),created:Date.now(),request}
 }
 function reserve(d,body){
 return atomic(d,()=>{
 if(!body.request.noteAddressHashes.length)throw Error('No destination')
 for(const h of body.request.noteAddressHashes)d.prepare('INSERT INTO slots VALUES(?,?)').run(key(h),body.ref)
 const sig=sign(null,canonical(body),signing.privateKey).toString('base64')
 d.prepare('INSERT INTO requests VALUES(?,?,?,?)').run(body.ref,body.created,sig,Date.now())
 return {body,sig}
 })
 }
 function authentic(d,{body:b,sig},t){
 if(b.chain!==56||b.pool!==pool||b.token!==token||b.request.tokenId!==token||normalize(b.request.amount)!==b.amount)return false
 const row=d.prepare('SELECT * FROM requests WHERE ref=?').get(b.ref)
 return !!row&&row.handed<=t&&row.created<=row.handed&&row.sig===sig&&BigInt(t)<=BigInt(b.request.expiresAt)&&verify(null,canonical(b),signing.publicKey,Buffer.from(sig,'base64'))&&b.request.noteAddressHashes.every(h=>d.prepare('SELECT ref FROM slots WHERE slot=?').get(key(h))?.ref===b.ref)
 }
 function sample(b,value=amount,slot=0){
 const record=records.find(x=>x.paymentId===b.request.paymentId)
 const hash=b.request.noteAddressHashes[slot],secret=record.noteSecretsMap.get(hash),label=cryptoService.generateSecret()
 return {hash,secret,ownerAddress,tokenId:token,value,label,chain:56,pool,commitment:noteComputationService.computeFullCommitment({noteAddressHash:hash,value,tokenId:token,label})}
 }
 function inspect(n){
 if(n.chain!==56||n.pool!==pool||n.tokenId!==token||normalize(n.value)==='0')return false
 const h=noteComputationService.computeNoteAddressHash(n.ownerAddress,n.secret)
 return h===n.hash&&noteComputationService.computeFullCommitment({...n,noteAddressHash:h})===n.commitment
 }
 function claim(d,invoice,notes,lookup,{approveSplit=false,at=Date.now(),fault=false}={}){
 if(!authentic(d,invoice,at))return 'rejected: request'
 if(!notes?.length||!lookup)return 'inconclusive: unavailable'
 const {body:b}=invoice,coins=new Set()
 for(const n of notes){
 if(!inspect(n))return 'rejected: invalid opening'
 if(!lookup(n.commitment))return 'inconclusive: unseen'
 if(!b.request.noteAddressHashes.map(normalize).includes(normalize(n.hash)))return notes.length>1?'inconclusive: split':'rejected: mismatch'
 coins.add([56,pool,normalize(n.commitment)].join('/'))
 }
 if(coins.size!==notes.length||(coins.size>1&&!approveSplit)||notes.reduce((sum,n)=>sum+BigInt(n.value),0n)!==BigInt(b.amount))return 'inconclusive: amount or split'
 return atomic(d,()=>{
 if([...coins].some(c=>d.prepare('SELECT 1 FROM credits WHERE coin=?').get(c)))return 'rejected: replay'
 if(d.prepare('SELECT 1 FROM settled WHERE ref=?').get(b.ref))return 'inconclusive: overpayment'
 d.prepare('INSERT INTO settled VALUES(?,1)').run(b.ref)
 if(fault)throw Error('Injected interruption')
 for(const c of coins)d.prepare('INSERT INTO credits VALUES(?,?)').run(c,b.ref)
 return 'verified: local claim'
 })
 }
 return {generate,reserve,sample,claim,authentic,inspect}
}
