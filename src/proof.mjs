import {LeanIMT} from '@zk-kit/lean-imt'
import sample from '../evidence/public/root-window.json' with {type:'json'}
const pool='0x0eb42804bf897662af851370eaeadcdbec1b97ed'
const urls=['https://bsc-rpc.publicnode.com','https://bsc-dataseed.bnbchain.org']
const bytes=(ref,token,amount,request)=>new TextEncoder().encode(JSON.stringify([
 'one-receipt.local/v2/browser',56,pool,ref,token,BigInt(amount).toString(),
 request.paymentId,String(request.expiresAt),request.noteAddressHashes.map(x=>BigInt(x).toString())
]))

// The locally trusted issuer is generated for this exercise alone. No account key is used.
export async function issuer(){
 const pair=await crypto.subtle.generateKey('Ed25519',false,['sign','verify'])
 async function seal(ref,token,amount,request){
  if(request.tokenId!==token||BigInt(request.amount)!==BigInt(amount))throw Error('Unexpected SDK terms')
  return crypto.subtle.sign('Ed25519',pair.privateKey,bytes(ref,token,amount,request))
 }
 async function authentic(signature,ref,token,amount,request){
  if(request.tokenId!==token||BigInt(request.amount)!==BigInt(amount)||BigInt(request.expiresAt)<=BigInt(Date.now()))return false
  return crypto.subtle.verify('Ed25519',pair.publicKey,signature,bytes(ref,token,amount,request))
 }
 return {seal,authentic}
}

const treeHash=service=>(left,right)=>service.hash([left,right])
export function publicControl(service,s=sample){
 const synthetic=new LeanIMT(treeHash(service),['0x01','0x02']).root
 const [first]=s.reads
 if(s.reads.length!==2||!Number.isSafeInteger(first.number)||first.number<1||
    !Number.isSafeInteger(first.index)||first.index<0||!/^0x[a-f0-9]{64}$/.test(first.hash)||
    !/^0x[a-f0-9]{1,64}$/.test(first.root)||BigInt(first.root)===0n||BigInt(first.root)===BigInt(synthetic))
    throw Error('Incomplete root record')
 for(const [i,r] of s.reads.entries()){
  if(r.url!==urls[i]||r.chain!==56||r.pool!==pool||r.hash!==first.hash||r.number!==first.number||
     r.index!==first.index||r.root!==first.root||r.known!==true||r.controlKnown!==false||r.synthetic!==synthetic)
    throw Error('Unexpected root verdict')
 }
 return {block:first.number,root:first.root,controlKnown:first.controlKnown}
}

// A local inclusion proof is useful only against the caller's chosen root.
// LeanIMT.verifyProof by itself accepts a proof for a different valid tree.
export function localTree(service,leaves){
 if(leaves.length!==2||new Set(leaves.map(n=>BigInt(n))).size!==2)throw Error('Two distinct samples required')
 const hash=treeHash(service)
 const tree=new LeanIMT(hash,leaves)
 const proofs=leaves.map((_,i)=>tree.generateProof(i))
 const verify=(commitment,proof,root=tree.root)=>Boolean(proof&&proof.root===root&&
  proof.leaf===commitment&&[0,1].includes(proof.index)&&proof.siblings.length===1&&LeanIMT.verifyProof(proof,hash))
 return {proofs,verify,root:tree.root}
}
