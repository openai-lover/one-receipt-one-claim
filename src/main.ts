import '@fontsource-variable/public-sans/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './materials.css'
import {audit} from './audit'
import local from '../evidence/public/requests.json'
import bnb from '../evidence/public/bnb.json'
const el=(s:string)=>document.querySelector<HTMLElement>(s)!
let step=-1, timer=0, playing=false, override='', end=0, remaining=0
const reasons=[
 'Privacy Pools lets us check one payment against a bill without seeing the buyer’s other purchases.',
 'Bill B needs 9BC5. This valid receipt says D72A, so it stays unused.',
 'A needs D72A. The same receipt now matches because only the bill changed.',
 'Trying that receipt on A again leaves just one entry in the books.',
 'Receipt 0381 matched A’s destination, so we rejected it for B. B used its own receipt, 0469.'
]
const titles=['Right amount, wrong bill?','Wrong bill.','Bill A paid.','Already counted.','Both bills paid.']
const nextNames=['','Try bill A','Try it again','Use B’s receipt']
const controls=[
 ['[data-fault]','offline','Disconnect verifier','Restore verifier'],
 ['[data-split]','split','Split payment','Single payment'],
 ['[data-exists-only]','amount','Check payment only','Check the bill too']
]
function draw(){
 const a=audit(step,override==='amount'?'':override)
 const initial=step<0, terminal=step===4||!!override
 const loose=override==='amount'&&a.exists==='Valid'&&a.entries===0
 el('#receipt').textContent=a.receipt.id
 el('#slot').textContent=a.receipt.slot
 el('#exists').textContent=a.exists
 el('#match').textContent=a.match
 el('#entries').textContent=String(a.entries)
 el('#status').textContent=loose?'A false match.':override?a.status:titles[Math.max(0,step)]
 el('#invoice-id').textContent=a.invoice.id
 el('#expected').textContent=a.invoice.slot
 el('#seal').textContent=initial?'':loose?'Wrong bill':override?'On hold':step===3?'Duplicate':a.status
 document.body.dataset.step=String(step)
 el('#reason').textContent=loose?'A payment-only check would accept B. Our bill check catches the wrong destination and records nothing.':
  override==='offline'?'Without a trusted payment record, we cannot approve either bill.':
  override==='split'?'Check each part once before adding up a split payment.':reasons[Math.max(step,0)]
 document.body.className=override&&!loose?'waiting':a.match==='Mismatch'||step===3?'wrong':''
 document.querySelectorAll<HTMLElement>('.invoice').forEach((x,i)=>{
  const id='AB'[i],active=step>=0&&a.invoice.id===id
  x.classList.toggle('selected',active)
  x.querySelector('b')!.textContent=a.paid.includes(id)?'✓ Paid':active?a.match:'Open'
 })
 el('#items').innerHTML=a.history.map(x=>'<span>'+x+'</span>').join('')
 el('[data-run]').textContent=initial?'Audit first claim':playing?'Pause':terminal?'Replay':'Resume'
 const next=el('[data-next]')
 next.textContent=nextNames[step]||'Next step'
 next.hidden=initial||terminal
 next.toggleAttribute('disabled',next.hidden)
 el('[data-restart]').hidden=initial
 const action=initial||terminal?el('[data-run]').textContent:next.textContent
 el('.papers').setAttribute('aria-label',action+'. Receipt '+a.receipt.id+' to '+a.receipt.slot+', invoice '+a.invoice.id+' requires '+a.invoice.slot+'.')
 for(const [sel,key,label,undo] of controls){
  el(sel).textContent=override===key?undo:label
  el(sel).setAttribute('aria-pressed',String(override===key))
 }
}
function advance(s:number,play:boolean,reset=true,test=''){
 clearTimeout(timer)
 step=s
 playing=play&&s>0&&s<4
 override=test
 if(reset)remaining=s===1?6500:5000
 if(playing){
  end=performance.now()+remaining
  timer=window.setTimeout(()=>advance(s+1,true),remaining)
 }
 draw()
}
function pause(){
 remaining=Math.max(1,end-performance.now())
 advance(step,false,false)
}
el('[data-run]').onclick=()=>playing?pause():step<0||step===4||override?advance(1,true):advance(step,true,false)
el('[data-next]').onclick=()=>advance(step+1,false)
el('.papers').onclick=()=>el(step<0||step===4||override?'[data-run]':'[data-next]').click()
el('[data-restart]').onclick=()=>advance(-1,false)
for(const [sel,key] of controls)el(sel).onclick=()=>advance(1,false,true,override===key?'':key)
el('[data-evidence]').onclick=()=>{
 if(playing)pause()
 const checks=bnb.checks
 el('#proof').innerHTML=`
 <p>Privacy Pools v2 provides the payment record. Our app checks the destination against a signed bill. Checking the payment alone would let the first wrong claim through.</p>
 <h3>Local test with simulated bills</h3>
 <div class="log">${local.log.map(([i,res,n])=>'<div>Invoice '+i+' · '+res+' <b>'+n+'</b></div>').join('')}</div>
 <p><b>No public pool transfer.</b> We transferred test assets on an isolated chain. The BSC testnet contract checked proofs only.</p>
 <details><summary>How the SDK checks a bill</summary>
 <p>Two v2 requests each reserve two destination hashes before signing. One shared slot stops issuance. The tag only helps find a note. The SDK recomputes the note commitment locally.</p>
 <p>30 local mismatch checks · Median ${local.medianMs} ms · p95 ${local.p95Ms} ms</p></details>
 <details><summary>BNB mainnet read-only snapshot</summary>
 <p>Block ${checks.finalized.value.number} · ${bnb.utc.slice(0,19)} UTC. The pool implementation and ASP key matched. The relayer listed ppUSDT. The chain reported ${checks.units.value} decimals. No public deposit, relay or discovered note.</p></details>`
 const proofDialog=document.querySelector('dialog')!
 proofDialog.showModal()
 proofDialog.scrollTop=0
}
el('[data-close]').onclick=()=>document.querySelector('dialog')!.close()
draw()

const auditLab=document.createElement('dialog')
auditLab.className='experiment'
auditLab.setAttribute('aria-label','Privacy Pools SDK audit')
auditLab.innerHTML='<button data-verify-close>Close ×</button><small>Privacy Pools v2 · Browser experiment</small><div id="lab-result" aria-live="polite"></div><button data-repeat>Issue new requests ↻</button>'
document.body.append(auditLab)
const repeat=auditLab.querySelector<HTMLButtonElement>('[data-repeat]')!
auditLab.querySelector('button')!.onclick=()=>auditLab.close()
async function experiment(){
 if(repeat.disabled)return
 if(playing)pause()
 const report=el('#lab-result')
 repeat.disabled=true
 report.textContent='Preparing two fresh requests and recomputing commitments…'
 if(!auditLab.open)auditLab.showModal()
 try{
  const {exercise}=await import('./experiment.mjs')
  const {rows,slots,ms,signatures,paths,publicBlock}=await exercise()
  report.innerHTML=`<div data-verify-result data-state="measured"><h2>Two receipts. Four claims.</h2>
    <p>Two signed requests reserve ${slots} destinations. Each sample is worth 50 ppUSDT.</p>
    <table><thead><tr><th>Commitment</th><th>Invoice</th><th>Decision</th><th>Entries</th></tr></thead><tbody>
    ${rows.map(r=>'<tr><td><code>'+r.note+'</code></td><td>'+r.ref+'</td><td>'+r.outcome+'</td><td>'+r.entries+'</td></tr>').join('')}
    </tbody></table>
    <div class="proof-readout"><div><b>${signatures} signatures</b>Swapped slots rejected</div><div><b>${paths} local paths</b>Changed sibling rejected</div></div>
    <p class="public-read">BNB snapshot · Block ${publicBlock.toLocaleString('en-US')} · Two nodes recognized the pool root and rejected the fixed test root.</p>
    <p class="scope">SDK · ${ms} ms · Synthetic notes. No live transfer or pool membership proof.</p></div>`
 }catch{
   report.innerHTML='<p data-verify-result data-state="inconclusive">The SDK audit could not finish. No claim was verified.</p>'
 }finally{repeat.disabled=false}
}
el('[data-verify-now]').onclick=experiment
repeat.onclick=experiment

import {present} from './claims'
el('[data-claims]').onclick=()=>{if(playing)pause();present()}


const tools=document.querySelector('details')!
tools.ontoggle=()=>{if(tools.open&&playing)pause()}
function closeTools(){
 tools.open=false
 tools.querySelector('summary')!.focus({preventScroll:true})
}
tools.addEventListener('click',event=>{
 if(event.target instanceof Element&&event.target.closest('button'))closeTools()
})
document.addEventListener('click',event=>{
 if(tools.open&&event.target instanceof Node&&!tools.contains(event.target))tools.open=false
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&tools.open)closeTools()
})
