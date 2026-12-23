import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('operator action requires report and records reversible silence',()=>{
 const dir=mkdtempSync(join(tmpdir(),'review-')),file=join(dir,'r.sqlite');
 const db=new DatabaseSync(file);
 try{
 db.exec("CREATE TABLE profile(owner TEXT,bannedUntil INTEGER);CREATE TABLE reports(id TEXT,author TEXT);CREATE TABLE letters(id TEXT);INSERT INTO profile VALUES('u',0);INSERT INTO reports VALUES('m','u');INSERT INTO letters VALUES('m')");
 const run=(...args)=>execFileSync(process.execPath,['tools/chat-review.mjs',file,...args],{stdio:'pipe'});
 assert.throws(()=>run('silence','unknown','spam','60'));
 run('silence','m','spam','60');assert.ok(db.prepare('SELECT bannedUntil FROM profile').get().bannedUntil>Date.now());
 run('remove','m','harassment');assert.equal(db.prepare('SELECT * FROM letters').get(),undefined);
 run('restore','m','appeal');assert.equal(db.prepare('SELECT bannedUntil FROM profile').get().bannedUntil,0);
 assert.equal(JSON.parse(run('audit')).length,3);
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
});
