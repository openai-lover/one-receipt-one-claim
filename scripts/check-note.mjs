// Operator-only reader. A verified opening is required before this function.
// Do not use a third-party provider for private receipts without permission.
import {parseAbi} from 'viem'
import {pool} from './sdk.mjs'
export async function checkAtFinality(client,sdk,note){
 if(!sdk.inspect(note))return 'rejected'
 if(await client.getChainId()!==56)return 'inconclusive'
 try{
 const b=await client.getBlock({blockTag:'finalized'})
 const created=await client.readContract({address:pool,abi:parseAbi(['function commitments(uint256) view returns (uint256)']),functionName:'commitments',args:[BigInt(note.commitment)],blockNumber:b.number})
 const end=await client.getBlock({blockNumber:b.number})
 if(end.hash!==b.hash||!created||created>b.timestamp)return 'inconclusive'
 return {status:'verified',scope:'membership only',height:b.number}
 }catch{return 'inconclusive'}
}
