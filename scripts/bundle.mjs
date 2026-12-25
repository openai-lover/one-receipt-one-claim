// Compile the pinned MIT SDK modules without a prover, relayer or wallet.
// Supply the extracted repository root as argument one.
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {copyFileSync} from 'node:fs'
const root=resolve(process.argv[2],'packages'), core=root+'/core-sdk/src/internal.ts'
for(const mod of ['core-sdk','evm-sdk'])copyFileSync(root+'/'+mod+'/LICENSE','vendor/LICENSE-'+mod)
await build({stdin:{contents:`export {PaymentRequestService,PoseidonHashService,PoolSessionTransfer,NoteComputationService,AddressSchema} from './core-sdk/src/internal.ts';export {CryptoService} from './evm-sdk/src/services/CryptoService.ts'`,resolveDir:root,loader:'ts'},packages:'external',bundle:true,treeShaking:true,platform:'node',format:'esm',outfile:'vendor/requests.mjs',
plugins:[{name:'sdk-exports',setup(b){
 b.onResolve({filter:/^@privacy-pools-v2\/core-sdk$/},()=>({path:core}))
 b.onResolve({filter:/^\.\.\/internal.js$/},a=>a.importer.endsWith('/evm-sdk/src/services/CryptoService.ts')?{path:core}:null)
}}]})
const fs=await import('node:fs')
fs.writeFileSync('vendor/requests.mjs',fs.readFileSync('vendor/requests.mjs','utf8').replace(/^\/\/ .*?\/packages\//gm,'// packages/'))
