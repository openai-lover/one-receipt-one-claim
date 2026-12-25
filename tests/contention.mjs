import {db,atomic} from '../scripts/db.mjs'
import {workerData,parentPort} from 'node:worker_threads'
const d=db(workerData.path)
if(workerData.crash){d.exec("BEGIN IMMEDIATE; INSERT INTO settled VALUES('X',1)");process.exit(42)}
try{
 atomic(d,()=>{d.exec("INSERT INTO settled VALUES('A',1);INSERT INTO credits VALUES('output-1','A')")})
 parentPort.postMessage('accepted')
}catch(e){if(!String(e).includes('UNIQUE'))throw e;parentPort.postMessage('duplicate')}
d.close()
