import {DatabaseSync} from 'node:sqlite'
export function db(path=':memory:'){
 const d=new DatabaseSync(path)
 d.exec(`PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS slots(slot TEXT PRIMARY KEY, ref TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS requests(ref TEXT PRIMARY KEY,created INTEGER,sig TEXT,handed INTEGER);
 CREATE TABLE IF NOT EXISTS settled(ref TEXT PRIMARY KEY,policy INTEGER);
 CREATE TABLE IF NOT EXISTS credits(coin TEXT PRIMARY KEY,ref TEXT REFERENCES settled(ref));`)
 return d
}
export function atomic(d,fn){
 d.exec('BEGIN IMMEDIATE')
 try{const y=fn();d.exec('COMMIT');return y}catch(e){d.exec('ROLLBACK');throw e}
}
