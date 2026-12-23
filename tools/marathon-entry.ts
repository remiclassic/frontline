import {register,saveIdentity,defaults} from '../src/core/Captain';
import {bindSlot,rememberSlot} from '../src/core/CaptainStorage';
import {linkKey} from '../src/core/CaptainRoster';
const i=Number(location.port)-44701;
if(location.hostname==='127.0.0.1'&&i>=0&&i<4){
 const id=String(i+1).repeat(32);
 bindSlot(id);
 saveIdentity(register({...defaults,species:'fox',name:['Lake','Fir','Pine','Elm'][i]}));
 rememberSlot();
 localStorage.setItem(linkKey(id),JSON.stringify({owner:'test'+i,source:id,local:id,revision:1,digest:'test'}));
 location.replace('/play.html');
}
