import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {dirname,resolve} from 'node:path'
import {readFileSync,unlinkSync} from 'node:fs'
import {strict as a} from 'node:assert'
const require=createRequire(import.meta.url)
const binary=resolve(dirname(require.resolve('snarkjs')),'cli.cjs')
for(const [circuit,out] of [['deposit','Deposit'],['transact_1x1','Transact1x1']]){
 const name=out+'.fresh.sol'
 execFileSync(process.execPath,[binary,'zkey','export','solidityverifier',circuit+'/groth16_pkey.zkey',name])
 a.ok(readFileSync(name).equals(readFileSync('standalone/'+out+'.sol')))
 a.ok(readFileSync(circuit+'/groth16_vkey.json').equals(readFileSync('standalone/'+circuit+'.vkey.json')))
 unlinkSync(name)
 console.log(circuit,'Solidity and verification key matched')
}
