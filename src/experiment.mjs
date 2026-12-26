// Browser-only lab. No durable state, RPC, wallet, real funds or user notes.
import {CryptoService,PaymentRequestService,PoseidonHashService,PoolSessionTransfer,
        NoteComputationService,AddressSchema} from '../vendor/requests.mjs'

import {issuer,localTree,publicControl} from './proof.mjs'

const token='0x6c17be9c864254ca4b2d36223f31ade94b4d64c2'
const amount='0x'+(50n*10n**18n).toString(16)
const short=x=>x.slice(0,8)+'…'+x.slice(-5)

export async function exercise(){
  const start=performance.now()
  const hashService=await PoseidonHashService.create()
  const cryptoService=new CryptoService()
  const noteComputationService=new NoteComputationService({hashService,cryptoService})
  const ownerAddress='0x'+Array.from(crypto.getRandomValues(new Uint8Array(20)),n=>n.toString(16).padStart(2,'0')).join('')
  const pair=cryptoService.generateEphemeralKeyPair()
  const paymentRequestService=new PaymentRequestService({
    ownerAddress,cryptoService,hashService,noteComputationService,
    keystoreManager:{getViewingKeyPair:()=>pair},storageAdapter:{saveState:async()=>{}}
  })
  const transfer=new PoolSessionTransfer({ownerAddress,paymentRequestService,cryptoService,
    noteComputationService,addressSchema:AddressSchema})
  const requests=[],reserved=new Map(),signed=new Map()
  const authority=await issuer()
  const snapshot=publicControl(hashService)
  for(const ref of ['A','B']){
    const request=await transfer.generatePaymentRequest({amount,tokenId:token,slots:2})
    if(request.noteAddressHashes.length!==2) throw Error('Missing slots')
    for (const h of request.noteAddressHashes){
      if(reserved.has(BigInt(h))) throw Error('Overlapping destination')
      reserved.set(BigInt(h),ref)
    }
    const signature=await authority.seal(ref,token,amount,request)
    const authentic=(key,r)=>authority.authentic(signature,key,token,amount,r)
    const edit={...request,noteAddressHashes:[...request.noteAddressHashes].reverse()}
    if(!await authentic(ref,request)||await authentic(ref==='A'?'B':'A',request)||await authentic(ref,edit))
      throw Error('Invoice signature control failed')
    signed.set(ref,request)
    requests.push(request)
  }
  const records=await paymentRequestService.list()
  const notes=requests.map(request=>{
    const hash=request.noteAddressHashes[0]
    const secret=records.find(x=>x.paymentId===request.paymentId).noteSecretsMap.get(hash)
    const opening={noteAddressHash:hash,value:amount,tokenId:token,label:cryptoService.generateSecret()}
    return {...opening,secret,commitment:noteComputationService.computeFullCommitment(opening)}
  })
  const tree=localTree(hashService,notes.map(note=>note.commitment))
  const spent=new Set(),paid=new Set()
  for(const [i,note] of notes.entries()){
    const proof=tree.proofs[i]
    note.proof=proof
    const altered={...proof,siblings:['0x01']}
    if(!tree.verify(note.commitment,proof)||tree.verify(note.commitment,altered)||
       tree.verify(note.commitment,proof,snapshot.root))throw Error('Membership control failed')
  }
  function claim(note,ref,online=true){
    const hash=noteComputationService.computeNoteAddressHash(ownerAddress,note.secret)
    const recomputed=noteComputationService.computeFullCommitment({...note,noteAddressHash:hash})
    if(recomputed!==note.commitment||note.value!==amount||note.tokenId!==token) return 'Invalid note'
    if(!online||!tree.verify(recomputed,note.proof))return 'Hold'
    if(reserved.get(BigInt(hash))!==ref||
      !signed.get(ref)?.noteAddressHashes.some(slot=>BigInt(slot)===BigInt(hash)))return 'Wrong invoice'
    if(spent.has(recomputed)||paid.has(ref))return 'Replay blocked'
    spent.add(recomputed)
    paid.add(ref)
    return 'Approved'
  }
  const [a,b]=notes
  const controls=[claim({...a,value:'0x01'},'A'),claim(a,'A',false)]
  if(claim({...a,proof:{...a.proof,siblings:['0x01']}},'A')!=='Hold'||paid.size!==0)
    throw Error('Changed path affected the ledger')
  const rows=[[a,'B'],[a,'A'],[a,'A'],[b,'B']].map(([note,ref])=>{
    const outcome=claim(note,ref)
    return {note:short(note.commitment),ref,outcome,entries:paid.size}
  })
  const ok=controls.join('|')==='Invalid note|Hold' && rows.map(r=>r.entries).join('')==='0112' &&
    rows.map(r=>r.outcome).join('|')==='Wrong invoice|Approved|Replay blocked|Approved'
  if(!ok)throw Error('Unexpected audit result')
  return {rows,controls,slots:reserved.size,signatures:signed.size,paths:tree.proofs.length,publicBlock:snapshot.block,ms:Math.round(performance.now()-start)}
}
