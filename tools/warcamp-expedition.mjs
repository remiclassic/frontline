// Start the private, reward-free regional host beside tools/living-lab.mjs.
import {mkdirSync} from 'node:fs';
import {serve} from '../server/live/regionLab.mjs';
mkdirSync('tmp',{recursive:true});
const host=serve('tmp/warcamp-expedition',{mastery:true,vertical:false});
host.on('listening',()=>console.log('http://127.0.0.1:35183/play.html?camp&living&region&traverse&mastery&gateQA&hunt&huntQA&frontierQA&prepareHud&frameGuard&gpu&notouch'));
