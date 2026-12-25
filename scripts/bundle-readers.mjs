// Bundle unchanged MIT EVM adapters against the core exports and their two ABI modules.
// Supply the pinned Privacy Pools v2 checkout root. No SDK build server or wallet is used.
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {readFileSync, writeFileSync} from 'node:fs'
if (!process.argv[2]) throw Error('Supply the SDK checkout path')
const root=resolve(process.argv[2], 'packages')
for (const name of ['core-sdk', 'evm-sdk']) {
  const meta=JSON.parse(readFileSync(resolve(root,name,'package.json'),'utf8'))
  if(meta.version!=='1.0.2'||meta.license!=='MIT') throw Error('Unsupported SDK')
  if(readFileSync('vendor/LICENSE-'+name,'utf8')!==readFileSync(resolve(root,name,'LICENSE'),'utf8'))throw Error('Check the SDK license')
}
const names=['EvmPoolVaultChainAdapter','EvmEntrypointChainAdapter','PPYieldTokenInteractor','ASPRegistryInteractor']
const contents=names.map(name=>'export {'+name+"} from './evm-sdk/src/services/contractInteractors/"+name+".ts'").join('\n')
const barrel=["export * from './core-sdk/src/internal.ts'", "export * from './evm-sdk/src/constant/ContractInteractor.ts'", "export * from './evm-sdk/src/constant/Yield.ts'"].join('\n')
const result=await build({
  stdin:{contents,resolveDir:root,loader:'ts'},packages:'external',bundle:true,treeShaking:true,platform:'node',format:'esm',write:false,
  banner:{js:'// Privacy Pools v2 SDK 1.0.2, MIT. See LICENSE-core-sdk and LICENSE-evm-sdk.'},
  plugins:[{name:'read-adapter-exports',setup(b){
    b.onResolve({filter:/^\.\.\/\.\.\/internal\.js$/},a=>a.importer.includes('/evm-sdk/src/services/contractInteractors/')?{path:'read-dependencies',namespace:'scoped'}:null)
    b.onLoad({filter:/.*/,namespace:'scoped'},()=>({contents:barrel,resolveDir:root,loader:'ts'}))
  }}]
})
const code=result.outputFiles[0].text.replace(/^\/\/ .*?\/packages\//gm,'// packages/')
if(code.includes(root))throw Error('Unexpected build path')
writeFileSync('vendor/protocol.mjs',code)
