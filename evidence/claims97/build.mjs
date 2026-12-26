import {readFileSync} from 'node:fs'
import {strict as a} from 'node:assert'
import {encodeAbiParameters,keccak256,encodeDeployData,encodeFunctionData} from 'viem'
import solc from 'solc'
const read=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8')
export function build(proofs=JSON.parse(read('proofs.json'))){
 a.ok(solc.version().startsWith('0.8.32+'))
 const sources=Object.fromEntries(['ClaimTrial.sol','Transact1x1.sol'].map(name=>[name,{content:read(name)}]))
 const settings={optimizer:{enabled:true,runs:200},evmVersion:'cancun',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}
 const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',settings,sources})))
 for(const e of output.errors??[])if(e.severity==='error')throw Error(e.formattedMessage)
 const {abi,evm}=output.contracts['ClaimTrial.sol'].ClaimTrial
 const norm=k=>{let p=proofs[k]; a.equal(p.pubSignals.length,8)
  a.equal(p.pubSignals[5].toString(),'0');a.equal(p.pubSignals[6].toString(),'0')
  return {pA:p.pA.map(BigInt),pB:p.pB.map(b=>b.map(BigInt)),pC:p.pC.map(BigInt),pubSignals:p.pubSignals.map(BigInt)}}
 const args=[norm('A'),norm('B')]
 for(const i of [0,1])a.notEqual(args[0].pubSignals[i],args[1].pubSignals[i])
 const pinned=args.map(p=>keccak256(encodeAbiParameters([{type:'uint256[8]'}],[p.pubSignals])))
 const deploy=encodeDeployData({abi,bytecode:'0x'+evm.bytecode.object,args:pinned})
 const run=encodeFunctionData({abi,functionName:'run',args})
 return {abi,deploy,run,args,pinned,runtime:'0x'+evm.deployedBytecode.object,compiler:solc.version()}
}
