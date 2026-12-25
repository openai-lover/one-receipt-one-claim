// Operator-only reader. A verified opening is required before this function.
// Do not use a third-party provider for private receipts without permission.
import {parseAbi} from 'viem'
import {pool} from './sdk.mjs'

export async function checkAtFinality(client,sdk,note){
 try {
  if(!sdk.inspect(note))return 'rejected'
 }catch{return 'rejected'}
 try {
  if(await client.getChainId()!==56)return 'inconclusive'
  const b=await client.getBlock({blockTag:'finalized'})
  if(typeof b.number!=='bigint'||b.number<=0n||typeof b.timestamp!=='bigint'||b.timestamp<=0n||
    !/^0x[0-9a-f]{64}$/i.test(b.hash))return 'inconclusive'
  const created=await client.readContract({
   address:pool,abi:parseAbi(['function commitments(uint256) view returns (uint256)']),
   functionName:'commitments',args:[BigInt(note.commitment)],blockNumber:b.number
  })
  const end=await client.getBlock({blockNumber:b.number})
  if(end.number!==b.number||end.hash!==b.hash||end.timestamp!==b.timestamp||
     typeof created!=='bigint'||created<=0n||created>b.timestamp)return 'inconclusive'
  return {status:'verified',scope:'membership only',height:b.number}
 }catch{return 'inconclusive'}
}
