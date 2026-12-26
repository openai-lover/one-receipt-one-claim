import {createPublicClient,http} from 'viem'
import {bscTestnet} from 'viem/chains'
import {strict as a} from 'node:assert'
import {review} from './audit.mjs'
import record from './live97.json' with {type:'json'}
const client=createPublicClient({chain:bscTestnet,transport:http('https://bsc-testnet-rpc.publicnode.com',{retryCount:1,timeout:15000})})
const actual=await review(client,record.deploy.hash,record.run.hash)
a.deepEqual(actual,record)
console.log('BSC 97 checked two synthetic transfer proofs, four events, two approvals and two replay blocks.')
