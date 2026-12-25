type Receipt = {id:string,slot:string,units:bigint}
export const receipts:Receipt[]=[{id:'RC-0381',slot:'D72A',units:50n*10n**18n},{id:'RC-0469',slot:'9BC5',units:50n*10n**18n}]
const requests=[{id:'A',slot:'D72A',units:receipts[0].units},{id:'B',slot:'9BC5',units:receipts[0].units}]
export function audit(step:number,fault=''){
 const ledger=new Map<string,string>(),history:string[]=[]
 let receipt=receipts[0], invoice=requests[1],status='Unclaimed',exists='Pending',match='Pending'
 for(const [r,i] of [[0,1],[0,0],[0,0],[1,1]].slice(0,Math.max(0,step))){
  receipt=receipts[r];invoice=requests[i]
  const valid=fault!=='offline'&&receipts.some(x=>x.id===receipt.id&&x.units===invoice.units)
  const fits=invoice.slot===receipt.slot
  exists=valid?'Valid':'Unknown'
  match=!valid?'Pending':fits?'Match':'Mismatch'
  if(!valid)status='Wait for verification'
  else if(fault==='split')status='Review split payment'
  else if(!fits)status='Wrong invoice'
  else if(ledger.has(receipt.id))status='Already recorded'
  else{ledger.set(receipt.id,invoice.id);status='Approved'}
  history.push(receipt.id+' → '+invoice.id+' · '+status)
 }
 return {receipt,invoice,exists,match,history,status,entries:ledger.size,paid:Array.from(ledger.values())}
}
