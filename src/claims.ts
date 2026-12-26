import {createPublicClient,http,parseAbi,parseEventLogs,keccak256,type Address,type Hex} from 'viem'
import {bscTestnet} from 'viem/chains'
import live from '../evidence/claims97/live97.json'
import proofs from '../evidence/claims97/proofs.json'
import test from '../evidence/isolated/devnet-result.json'
import fork from '../evidence/isolated/fork-result.json'
import './claims.css'
const address=live.address as Address
const abi=parseAbi(['event Decision(uint256 indexed invoice, uint8 outcome, uint256 accepted)','function count() view returns (uint256)','function verifyProof(uint256[2],uint256[2][2],uint256[2],uint256[8]) view returns (bool)'])
const tuple=(x:string[])=>[BigInt(x[0]),BigInt(x[1])] as const
function expect(test:boolean){if(!test)throw Error('incomplete')}
async function verify(){
 const client=createPublicClient({chain:bscTestnet,transport:http('https://bsc-testnet-rpc.publicnode.com',{retryCount:0,timeout:10000}),cacheTime:0})
 const [id,receipt,head]=await Promise.all([client.getChainId(),client.getTransactionReceipt({hash:live.run.hash as Hex}),client.getBlock({blockTag:'latest'})])
 expect(id===97&&receipt.status==='success'&&receipt.blockHash===live.run.blockHash&&receipt.to?.toLowerCase()===address&&receipt.blockNumber===BigInt(live.run.height))
 const observed=parseEventLogs({abi,logs:receipt.logs,strict:true}).map(ev=>{
  expect(ev.address.toLowerCase()===address)
  return [Number(ev.args.invoice),ev.args.outcome,Number(ev.args.accepted)]
 })
 expect(JSON.stringify(observed)===JSON.stringify([[2,0,0],[1,3,1],[1,1,1],[2,3,2]]))
 const blockNumber=head.number
 const [code,count]=await Promise.all([client.getCode({address,blockNumber}),client.readContract({address,abi,blockNumber,functionName:'count'})])
 expect(!!code&&keccak256(code)===live.runtimeHash&&count===2n)
 for(const p of [proofs.A,proofs.B]){
  const v=p.pubSignals.map(BigInt)
  const check=(offset:bigint)=>client.readContract({address,abi,blockNumber,functionName:'verifyProof',args:[
   tuple(p.pA),[tuple(p.pB[0]),tuple(p.pB[1])],tuple(p.pC),[v[0],v[1]+offset,v[2],v[3],v[4],v[5],v[6],v[7]]
  ]})
  const [yes,no]=await Promise.all([check(0n),check(1n)])
  expect(yes===true&&no===false)
 }
 expect(head.hash===(await client.getBlock({blockNumber})).hash)
 return blockNumber
}
export function present(){
 const dlg=document.createElement('dialog');dlg.className='chain-trial'
 dlg.setAttribute('aria-labelledby','proof-title')
 dlg.innerHTML=`<button data-end>Close ×</button><small>Privacy Pools v2 · Synthetic invoices</small>
 <h2 id="proof-title">Two proofs. Four claims.</h2>
 <p>A self-deployed BSC testnet contract checked the proofs against two preset invoice assignments.</p>
 <table><thead><tr><th>Receipt</th><th>Invoice</th><th>Decision</th><th>Ledger</th></tr></thead><tbody>
 ${live.decisions.map(([i,r,n],index)=>'<tr><td>'+(index===3?'B':'A')+'</td><td>'+(i===1?'A':'B')+'</td><td>'+['Wrong invoice','Already used','Invalid','Approved'][r]+'</td><td>'+n+'</td></tr>').join('')}
 </tbody></table>
 <p><a href="https://testnet.bscscan.com/tx/${live.run.hash}" target="_blank" rel="noreferrer">BSC 97 · Block ${live.run.height} ↗</a></p>
 <div class="rpc"><button data-live>Verify with BSC ↗</button><span role="status" data-state="saved">Recorded events. Live check reads PublicNode.</span></div>
 <p><b>Transfer test</b> · Isolated chain 31337. The SDK found ${test.checked.discoveredBySdk} encrypted notes for the right requests and ${test.checked.wrongRequestDiscoveries} for the wrong ones. Local screening and test assets only.</p>
 <small>BNB fork at ${fork.height} · The active contracts accepted both proof types. The BSC testnet receipt validates proofs only. No public pool transfer.</small>`
 document.body.append(dlg)
 dlg.querySelector('[data-end]')!.addEventListener('click',()=>dlg.close())
 dlg.onclose=()=>dlg.remove()
 const check=dlg.querySelector<HTMLButtonElement>('[data-live]')!
 const output=dlg.querySelector<HTMLElement>('[role=status]')!
 check.onclick=async()=>{
  check.disabled=true;output.dataset.state='pending';output.textContent='Reading the receipt and checking both proofs…'
  try{
   const height=await verify()
   output.dataset.state='measured';output.textContent='2 proofs passed · 2 changed outputs rejected. Block '+height
  }catch{output.dataset.state='incomplete';output.textContent='Live check incomplete. Only the recorded results are shown.'}
  finally{check.disabled=false}
 }
 dlg.showModal()
}
