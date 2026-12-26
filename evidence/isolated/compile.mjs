import compiler from './compiler/node_modules/solc/index.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=p=>fs.readFileSync(p,'utf8')
const sourcePrefix='packages/contracts/src/'
const deps='compiler/node_modules/'
const inputs={}
function source(name){
 name=name.replace('@lean-imt/', 'lean-imt/')
 const path=name.startsWith('lean-imt/')?deps+'@zk-kit/lean-imt.sol/'+name.slice(9):
  /^(?:@|solady\/|poseidon-solidity\/)/.test(name)?deps+name:sourcePrefix+name.replace(/^src\//,'')
 try{const contents=read(path);inputs[name]=sha(contents);return {contents}}catch{return {error:'Unknown import '+name}}
}
const names=['AccessRouter','ASPRegistry','Keystore','PoolVault','Entrypoint']
const files=names.map(n=>'contracts/'+n+'.sol').concat('@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol')
const sources=Object.fromEntries(files.map(f=>[f,{content:source(f).contents}]))
sources['TestAsset.sol']={content:`// SPDX-License-Identifier: MIT
pragma solidity 0.8.32;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
contract TestAsset is ERC20 {
 constructor() ERC20("Synthetic units","TEST") { _mint(msg.sender,1000 ether); }
}`}
const input={language:'Solidity',sources,settings:{remappings:['@lean-imt/=lean-imt/'],optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'cancun',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.bytecode.linkReferences']}}}}
const build=JSON.parse(compiler.compile(JSON.stringify(input),{import:source}))
if(build.errors?.some(e=>e.severity==='error'))throw Error(build.errors.filter(e=>e.severity==='error').map(e=>e.formattedMessage).join('\n'))
const all={}
for(const row of Object.values(build.contracts))for(const [name,item] of Object.entries(row)){
 if(![...names,'ERC1967Proxy','TestAsset','LeanIMT','PoseidonT3','PoseidonT4','PoseidonT5'].includes(name))continue
 all[name]={abi:item.abi,bytecode:item.evm.bytecode.object,links:item.evm.bytecode.linkReferences}
}
fs.writeFileSync('contracts.json',JSON.stringify(all))
console.log(compiler.version(),Object.keys(all))
