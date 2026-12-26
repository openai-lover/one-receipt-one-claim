// Use selected public exports from the official SDK tarball. The optional
// cross-chain LiFi integration is not used in this transfer test.
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const selected=['EvmAddressFieldConverter','COMMITMENT_LEAF_TAG','DEPLOYMENTS','PoseidonHashService','MerkleService','CryptoService','NoteComputationService','WitnessPreparationService','LocalCircuitArtifacts','ProofService','Groth16Prover','ENTRYPOINT_DEPOSIT_ABI','EvmContextHashService','PaymentRequestService','PoolSessionTransfer','AddressSchema','EvmPoolVaultChainAdapter','EvmEntrypointChainAdapter','EvmNoteDiscoveryService','decodeNoteData','encodeNoteData']
await build({stdin:{contents:'export {'+selected.join(',')+'} from "./package/dist/index.js"',resolveDir:process.cwd()},bundle:true,treeShaking:true,platform:'node',format:'esm',outfile:'sdk.mjs',packages:'external',
 plugins:[{name:'omit-unused-cross-chain-adapters',setup(b){
  b.onResolve({filter:/^@lifi\//},a=>({path:a.path,external:true,sideEffects:false}))
 }}]})
if(readFileSync('sdk.mjs','utf8').includes('@lifi/sdk'))throw Error('Unexpected dependency')
