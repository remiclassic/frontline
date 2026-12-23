// Run only on the social host with permission to read the private chat DB.
// Never expose this module as a game command or an HTTP route.
import {DatabaseSync} from 'node:sqlite';
import {statSync} from 'node:fs';
import {userInfo} from 'node:os';
const [, ,file,action,id,reason,minutes]=process.argv;
if(!file||!statSync(file).isFile()||!['reports','audit','remove','silence','restore'].includes(action))
 throw Error('Expected database path and reports, audit, remove, silence or restore.');
const db=new DatabaseSync(file);
try{
 db.exec('PRAGMA busy_timeout=300;CREATE TABLE IF NOT EXISTS sanctions(id TEXT PRIMARY KEY,owner TEXT);CREATE TABLE IF NOT EXISTS review(stamp INTEGER,operator TEXT,action TEXT,id TEXT,reason TEXT,until INTEGER)');
 if(action==='reports')console.log(JSON.stringify(db.prepare('SELECT id,body,stamp,reason FROM reports ORDER BY stamp DESC LIMIT 100').all()));
 else if(action==='audit')console.log(JSON.stringify(db.prepare('SELECT * FROM review ORDER BY stamp DESC LIMIT 100').all()));
 else{
   if(!id||!reason||reason.length>120)throw Error('Supply a reported message ID and a reason.');
   const now=Date.now(),span=Number(minutes);
   if(action==='silence'&&minutes!=='permanent'&&(!Number.isInteger(span)||span<1||span>525600))throw Error('Specify minutes or permanent.');
   db.exec('BEGIN IMMEDIATE');
   const prev=db.prepare('SELECT author FROM reports WHERE id=?').get(id);
   const user=prev?.author??db.prepare('SELECT owner AS author FROM sanctions WHERE id=?').get(id)?.author;
   if(!user)throw Error('Unknown report.');
   const until=action==='silence'?(minutes==='permanent'?Number.MAX_SAFE_INTEGER:now+span*60000):0;
   if(action==='remove')db.prepare('DELETE FROM letters WHERE id=?').run(id);
   else{
     db.prepare('UPDATE profile SET bannedUntil=? WHERE owner=?').run(until,user);
     if(until)db.prepare('INSERT OR REPLACE INTO sanctions VALUES(?,?)').run(id,user);
     else db.prepare('DELETE FROM sanctions WHERE owner=?').run(user);
   }
   db.prepare('INSERT INTO review VALUES(?,?,?,?,?,?)').run(now,userInfo().username,action,id,reason,until);
   db.exec('COMMIT');console.log('Review saved.');
 }
}finally{db.close()}

