import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'
// Load the exact same buildPoseidon export used by the SDK, avoiding unrelated Node-only circuits.
export default defineConfig({
  resolve: {alias: [{find:/^circomlibjs$/, replacement:fileURLToPath(new URL('./node_modules/circomlibjs/src/poseidon_wasm.js',import.meta.url))}]}
})
