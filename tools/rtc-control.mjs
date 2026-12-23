// Local operator command. Never make this a public HTTP route.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
const file=process.env.CF_CONTROL_FILE;
const [command,value]=process.argv.slice(2);
if(!file||file===process.env.CF_USAGE_FILE)throw Error('Set CF_CONTROL_FILE to a distinct private operator path');
const data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{off:true};
switch(command){
 case 'stop': data.off=true;break;
 case 'resume': data.off=false;break;
 case 'sfu':case 'turn':
   if(!['on','off'].includes(value))throw Error('Use on or off');
   data[command==='sfu'?'stopSFU':'stopTURN']=value==='off';break;
 case 'report':
   if(!value||!Number.isFinite(+value)||+value<0)throw Error('Expected total month-to-date GB');
   data.month=new Date().toISOString().slice(0,7);data.reportedGB=+value;data.observedAt=new Date().toISOString();break;
 default: throw Error('Use stop, resume, sfu on|off, turn on|off or report GB');
}
writeFileSync(file+'.new',JSON.stringify(data),{mode:0o600});
renameSync(file+'.new',file);
console.log('Realtime controls updated',command);

