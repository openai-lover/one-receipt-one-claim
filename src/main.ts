import '@fontsource-variable/public-sans/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import {audit} from './audit'
import local from '../evidence/public/requests.json'
import bnb from '../evidence/public/bnb.json'
const el=(s:string)=>document.querySelector<HTMLElement>(s)!
let step=-1,timer=0,playing=false,override='',end=0,remaining=0
const times=[0,8,27,34,39]
const reasons=['Submit the unused receipt to B. Does a matching amount settle it?','B asked for 9BC5. A duplicate check alone would accept this first claim.','Only the invoice changed. A requested D72A. The receipt was still available.','A repeat claim leaves the count at one.','B settles with its own receipt. The original mismatch cost neither invoice a claim.']
function draw(){
 const a=audit(step,override)
 el('#receipt').textContent=a.receipt.id
 el('#slot').textContent=a.receipt.slot
 el('#exists').textContent=a.exists
 el('#match').textContent=a.match
 el('#entries').textContent=String(a.entries)
 el('#status').textContent=step<0?'First submission':step===0?'Checking B':a.status
 el('#reason').textContent=override==='offline'?'No trusted payment record. The ledger stays empty.':override?'Combine unique outputs and review the total before approval.':reasons[Math.max(step,0)]
 document.body.className=override?'waiting':a.match==='Mismatch'?'wrong':''
 document.querySelectorAll<HTMLElement>('.invoice').forEach((x,i)=>{
 const id='AB'[i],active=step>=0&&a.invoice.id===id
 x.classList.toggle('selected',active)
 x.querySelector('b')!.textContent=a.paid.includes(id)?'✓ Paid':active?a.match:'Open'
 })
 el('#items').innerHTML=a.history.map(x=>'<span>'+x+'</span>').join('')
 el('[data-run]').textContent=step<0?'Audit first claim':playing?'Pause':override||step===4?'Replay':'Resume'
 el('[data-next]').toggleAttribute('disabled',step===4||!!override)
 el('[data-fault]').textContent=override==='offline'?'Restore verifier':'Disconnect verifier'
 el('[data-split]').textContent=override==='split'?'Single note':'Split payment'
}
function advance(s:number,play:boolean,reset=true){
 clearTimeout(timer);step=s;playing=play&&s<4;override=''
 if(reset)remaining=((times[s+1]??0)-(times[s]??0))*1000
 if(playing){end=performance.now()+remaining;timer=window.setTimeout(()=>advance(s+1,true),remaining)}
 draw()
}
function pause(){remaining=Math.max(1,end-performance.now());advance(step,false,false)}
el('[data-run]').onclick=()=>playing?pause():step<0||step===4||override?advance(0,true):advance(step,true,false)
el('[data-next]').onclick=()=>advance(Math.min(4,step+1),false)
el('[data-restart]').onclick=()=>advance(-1,false)
for(const [sel,key]of [['[data-fault]','offline'],['[data-split]','split']])el(sel).onclick=()=>{
 const old=override;advance(1,false);override=old===key?'':key;draw()
}
el('[data-evidence]').onclick=()=>{
 if(playing)pause()
 const checks=bnb.checks
 el('#proof').innerHTML='<h3>Local SDK · Synthetic payments</h3><p>Two v2 requests each reserve two destination hashes before signing. One shared slot stops issuance. The tag only helps find a note.</p><div class="log">'+local.log.map(([i,res,n])=>'<div>Invoice '+i+' · '+res+' <b>'+n+'</b></div>').join('')+'</div><p>30 local mismatch checks · median '+local.medianMs+' ms · p95 '+local.p95Ms+' ms</p><h3>Recorded · BNB mainnet · Read only</h3><p>Block '+checks.finalized.value.number+' · '+bnb.utc.slice(0,19)+' UTC<br>Pool implementation matched. ppUSDT enabled with '+checks.units.value+' decimals. ASP key matched. The relayer listed the asset.</p><p><b>Transfer evidence pending.</b> No public pool deposit, relay or discovered note. See Check BSC proofs for a separate isolated transfer and testnet proof verification. The SDK recomputes the note commitment locally. The ledger checks its destination against the signed request.</p>'
 document.querySelector('dialog')!.showModal()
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
  report.innerHTML=`<div data-verify-result data-state="measured"><h2>One receipt, three attempts.</h2>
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
