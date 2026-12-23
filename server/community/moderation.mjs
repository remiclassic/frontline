// Local-only moderation data. Scope aliases by directory listing, never by
// public Captain name. Mutations and their audit record commit together.
import {DatabaseSync} from 'node:sqlite';
export function moderation(server,file=':memory:'){
 const db=new DatabaseSync(file,{allowExtension:false});
 try{
  db.exec(`
    PRAGMA trusted_schema=OFF;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS restrictions(
      server TEXT NOT NULL,subject TEXT NOT NULL,kind TEXT NOT NULL,
      expires INTEGER NOT NULL,PRIMARY KEY(server,subject,kind));
    CREATE TABLE IF NOT EXISTS decisions(
      server TEXT NOT NULL,at INTEGER NOT NULL,actor TEXT NOT NULL,
      action TEXT NOT NULL,subject TEXT NOT NULL,minutes INTEGER);`);
  const active=db.prepare('SELECT subject,kind,expires FROM restrictions WHERE server=?');
  const append=db.prepare('INSERT INTO decisions VALUES(?,?,?,?,?,?)');
  const remove=db.prepare('DELETE FROM restrictions WHERE server=? AND subject=? AND kind=?');
  const add=db.prepare('INSERT OR REPLACE INTO restrictions VALUES(?,?,?,?)');
  const muted=new Set(),bans=new Map();
  for(const {subject,kind,expires} of active.all(server)){
    if(kind==='mute')muted.add(subject);
    if(kind==='ban'&&(!expires||expires>Date.now()))bans.set(subject,expires||Infinity);
  }
  return {
    muted:id=>muted.has(id),
    banned:id=>bans.get(id)>Date.now(),
    change(actor,action,subject,minutes){
      if(!['ban','mute','unmute','unban'].includes(action))throw Error('Invalid restriction');
      const kind=action.endsWith('ban')?'ban':'mute';
      const until=action==='ban'&&minutes?Date.now()+minutes*60000:0;
      db.exec('BEGIN IMMEDIATE');
      try{
        if(action===kind)add.run(server,subject,kind,until);
        else remove.run(server,subject,kind);
        append.run(server,Date.now(),actor??'console',action,subject,action==='ban'?minutes:null);
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      if(action==='mute')muted.add(subject);
      if(action==='unmute')muted.delete(subject);
      if(action==='ban')bans.set(subject,until||Infinity);
      if(action==='unban')bans.delete(subject);
    },
    close(){db.close();}
  };
 }catch(e){db.close();throw e;}
}
