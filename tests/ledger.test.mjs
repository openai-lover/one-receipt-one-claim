import {test} from 'node:test'
import {strict as a} from 'node:assert'
import {Worker} from 'node:worker_threads'
import {db} from '../scripts/db.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {audit} from '../src/audit.ts'
test('first claim, correction, replay, independent payment',()=>a.deepEqual([1,2,3,4].map(x=>audit(x).entries),[0,1,1,2]))
test('offline or split never silently settles',()=>{for(const x of ['offline','split'])a.equal(audit(4,x).entries,0)})
test('crash before second write and 20 independent clients racing on one claim',async()=>{
 const path=mkdtempSync(tmpdir()+'/ledger-')+'/claims.db'
 const d=db(path)
 function submit(crash=false){return new Promise((ok,no)=>{
 const w=new Worker(new URL('./contention.mjs',import.meta.url),{workerData:{path,crash}})
 w.on('error',no);w.on('message',ok);w.on('exit',n=>n===42?ok('crash'):n&&no(Error('worker exited '+n)))
 })}
 a.equal(await submit(true),'crash')
 a.equal(d.prepare('SELECT count(*) n FROM settled').get().n,0)
 const statuses=await Promise.all(Array.from({length:20},()=>submit()))
 a.equal(statuses.filter(s=>s==='accepted').length,1)
 a.equal(statuses.filter(s=>s==='duplicate').length,19)
 d.close()
 const again=db(path);a.equal(again.prepare('SELECT count(*) n FROM credits').get().n,1);again.close()
})
