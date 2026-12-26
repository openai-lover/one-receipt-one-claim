import {strict as a} from 'node:assert'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import compiler from './compiler/node_modules/solc/index.js'
import {sandbox,local,send} from './fork.mjs'
import {encodeFunctionData,keccak256} from 'viem'
const report={at:new Date().toISOString(),scope:'Local chain 31337 only. The two generated snarkjs Solidity contracts verify the public inputs. The deposit and transfer pairs came from the separate local full-contract experiment.',compiler:compiler.version(),snarkjs:'0.7.5',results:[]}
const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
try{
 await sandbox(async({account})=>{
  for(const [name,pair] of [['Deposit','funding'],['Transact1x1','proofs']]){
   const file='standalone/'+name+'.sol',p='standalone/'+pair+'.json'
   const input={language:'Solidity',sources:{'Verifier.sol':{content:fs.readFileSync(file,'utf8')}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'cancun',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}
   const {abi,evm}=JSON.parse(compiler.compile(JSON.stringify(input))).contracts['Verifier.sol'].Groth16Verifier
   const receipt=await send(account,null,'0x'+evm.bytecode.object)
   a.equal(receipt.status,'success')
   const address=receipt.contractAddress
   const proofs=JSON.parse(fs.readFileSync(p))
   const r={name,sourceHash:digest(file),pairHash:digest(p),runtime:keccak256(await local.getCode({address})),deployGas:Number(receipt.gasUsed),checks:[]}
   for(const [invoice,proof] of Object.entries(proofs)){
    const {pA,pB,pC,pubSignals:s}=proof
    const args=[pA,pB,pC,s]
    const call=signals=>local.readContract({address,abi,functionName:'verifyProof',args:[pA,pB,pC,signals]})
    a.equal(await call(s),true)
    const accepted=await send(account,address,encodeFunctionData({abi,functionName:'verifyProof',args}))
    a.equal(accepted.status,'success')
    for(let j=0;j<s.length;j++)a.equal(await call(s.map((x,i)=>BigInt(x)+(i===j?1n:0n))),false)
    r.checks.push({invoice,valid:true,rejectedSingleSignalChanges:s.length,txGas:Number(accepted.gasUsed)})
   }
   report.results.push(r)
  }
 },true)
 console.log(report.results.map(x=>[x.name,x.deployGas,x.checks[0]]))
 if(process.argv.includes('--record'))fs.writeFileSync('standalone/verification.json',JSON.stringify(report,null,2)+'\n')
 process.exit(0)
}catch(e){console.error(e.name,e.shortMessage||e.message?.slice(0,110));process.exit(1)}
