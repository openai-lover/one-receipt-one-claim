// Load the project's own SDK + SQLite flow in an isolated test scope.
// Only the fixture constants, SDK source, and read-only access to the local
// records used by the official discovery service are changed.
import {readFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {strict as a} from 'node:assert'
export async function ledger(vault,token){
 for(const addr of [vault,token])a.match(addr,/^0x[0-9a-f]{40}$/)
 const root=resolve(process.env.RECEIPT_PROJECT||['.','..','../..','../../..'].find(x=>existsSync(resolve(x,'scripts/sdk.mjs')))||'.')
 const from=readFileSync(resolve(root,'scripts/sdk.mjs'),'utf8')
 a.match(from,/return \{generate,reserve,sample,claim,authentic,inspect\}/)
 const source=from.replace('../vendor/requests.mjs',new URL('sdk.mjs',import.meta.url).href)
  .replaceAll('./db.mjs',pathToFileURL(resolve(root,'scripts/db.mjs')).href)
  .replace('0x0eb42804bf897662af851370eaeadcdbec1b97ed',vault)
  .replace('0x6c17be9c864254ca4b2d36223f31ade94b4d64c2',token)
  .replace(/\b56\b/g,'31337')
  .replace('return {generate,reserve','return {records:()=>service.list(),generate,reserve')
 const m=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
 const sdk=await m.setup(),db=m.db()
 const docs=[sdk.reserve(db,await sdk.generate()),sdk.reserve(db,await sdk.generate())]
 const records=await sdk.records()
 a.equal(records.length,2)
 const ordered=docs.map(d=>records.find(r=>r.paymentId===d.body.request.paymentId))
 return {docs,ordered,db,sdk}
}
