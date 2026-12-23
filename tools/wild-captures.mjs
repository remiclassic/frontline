/** Headless integration captures from the running game. Camera only, no
 * alternate lighting, staged geometry or replacement creature poses.
 * Run node tools/wild-captures.mjs [--gpu] [--evidence] [--seed=44] [--profile].
 * The isolated profile skips ahead to each director phase. */
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const arg=key=>process.argv.includes('--'+key);
const seed=Number(process.argv.find(a=>a.startsWith('--seed='))?.split('=')[1]??44);
const examples=new Set(['ironclaw','thornback','broodmother','nightstalker','stormwing','stonemaw','worldbreaker','tidebreaker']);
const dir='node_modules/.wild-checks';
mkdirSync(dir,{recursive:true});
if(arg('evidence'))mkdirSync('docs/frontiers/beasts',{recursive:true});
const server=await createServer({cacheDir:'node_modules/.vite-wild-checks',
  server:{port:5551,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
await server.listen();
const errors=[];
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:810}});
  page.setDefaultTimeout(75000);
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,300))}});
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',autoQuality:false,dynRes:false}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm&notouch'+(arg('gpu')?'':'&webgl'));
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  await page.addStyleTag({content:'#ui { visibility:hidden!important }'});
  console.log(await page.evaluate(()=>[__game.gr.backend,__game.gr.gpuName]));

  async function start(map,population){
    await page.evaluate(async({map,seed,population})=>{
      const g=window.__game;
      const {frontierBattle}=await import('/src/sim/FrontierRules.ts');
      const order={team:0,teamSize:population?50:12,difficulty:5,mode:'resource',map,minutes:15,population};
      g.autoDeploy=true;
      g.startMatch(false,false,{...frontierBattle(order),seed},null,null,null,undefined,order);
    },{map,seed,population});
    await page.waitForFunction(()=>__game.state==='playing'&&__game.match.time>.1);
    if(population)return;
    await page.evaluate(()=>{
      __game.pause();
      __game.vm.root.visible=false;
    });
  }
  async function advance(fraction,seconds){
    console.log(await page.evaluate(({fraction,seconds})=>{
      const g=window.__game, m=g.match;
      m.time=Math.max(m.time,m.duration*fraction);
      for(let i=0;i<seconds*30;i++)m.update(1/30);
      g.views.update(.016,g.gr.camera);
      g.frontierSession.view.update(.016);
      return [...new Set(m.frontier.wild.beasts.map(b=>b.id))];
    },{fraction,seconds}));
  }
  // Orbit from three-quarter views on either side until the line of sight is
  // clear. The chosen frame always uses the director's live position and yaw.
  async function snap(id,distance,focus,elevation,fov=43,offset=.57){
    const frame=await page.evaluate(async({id,distance,focus,elevation,fov,offset})=>{
      const g=window.__game,m=g.match,camera=g.gr.camera;
      let best=-Infinity,shot;
      for(const b of m.frontier.wild.beasts){
        if(b.id!==id||!b.hp||b.buried)continue;
        const {x:cx,y:cy,z:cz}=b.pos;
        for(const delta of [offset,-offset,.23,-.23,1.03,-1.03,.84,-.84,.51,-.51,0]){
          const angle=b.yaw+delta;
          const x=cx-distance*Math.sin(angle),z=cz-distance*Math.cos(angle);
          const y=Math.max(m.terrain.heightAt(x,z)+.54,cy+elevation);
          const h=cy+focus-y,d=Math.hypot(distance,h);
          const blocked=m.col.raycast(x,y,z,(cx-x)/d,h/d,(cz-z)/d,d-.3,{});
          const light=g.gr.sunDir;
          let score=(blocked?-30:0)+((x-cx)*light.x+(z-cz)*light.z)/distance-
            Math.abs(Math.abs(delta)-Math.abs(offset))*1.81-Math.abs(y-(cy+elevation))*.14;
          for(const other of m.frontier.wild.beasts){
            if(other===b)continue;
            const pos=other.pos;
            const u=Math.max(0,Math.min(1,((pos.x-x)*(cx-x)+(pos.z-z)*(cz-z))/distance**2));
            if(Math.abs(y+h*u-pos.y-other.spec.height)>other.spec.radius*2.75)continue;
            const gap=Math.hypot(pos.x-x-(cx-x)*u,pos.z-z-(cz-z)*u);
            if(gap<other.spec.radius*2.34+u*b.spec.radius*1.3)score-=4*(1.1-u);
          }
          for(let i=0;i<8;i++){
            const u=i/9,px=x+(cx-x)*u,pz=z+(cz-z)*u;
            if(m.col.resolveCircle({x:px,z:pz},Math.max(.64,b.spec.radius*.91),
                 m.terrain.heightAt(px,pz),6,.28))score-=1.3;
          }
          if(score>best){
            best=score;
            shot={x,y,z,yaw:angle+Math.PI,pitch:Math.atan2(h,distance),fov};
          }
        }
      }
      if(!shot)return false;
      g.fixedCam=shot;
      await new Promise(requestAnimationFrame);
      camera.updateMatrixWorld();
      g.frontierSession.view.update(.016);
      for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
      return {x:Math.round(shot.x),z:Math.round(shot.z),score:best.toFixed(2)};
    },{id,distance,focus,elevation,fov,offset});
    assert.ok(frame,'Missing visible '+id);
    const destination=arg('evidence')&&examples.has(id)?'docs/frontiers/beasts':dir;
    await page.screenshot({path:destination+'/'+id+'.jpg',quality:93});
    console.log(id,frame);
  }

  if(arg('profile')){
    // CPU submission time is distinct from GPU execution time. The camera
    // looks into one local pack, not every creature in the director at once.
    for(const population of [50,100,200,300,500]){
      await start('valley',population);
      console.log(await page.evaluate(async target=>{
        const g=window.__game,m=g.match,f=m.frontier,view=g.frontierSession.view;
        m.time=m.duration*.69;
        for(let i=0;i<107;i++)m.update(1/30);
        const den=f.sites.find(q=>q.kind==='nest').pos;
        g.fixedCam={x:den.x,y:den.y+13,z:den.z+20,yaw:0,pitch:-.53,fov:72};
        const update=view.update.bind(view);
        let viewMs=0;
        view.update=dt=>{
          const t=performance.now();
          update(dt);
          viewMs=performance.now()-t;
        };
        const canvas=document.querySelector('#game');
        const stats={target,soldiers:m.soldiers.length,resolution:canvas.width+'x'+canvas.height},samples=[];
        let last=performance.now();
        const bugs=g.gr.scene.getObjectByName('Razorbug');
        const iron=g.gr.scene.getObjectByName('Ironclaw');
        for(let j=0;j<240;j++){
          await new Promise(requestAnimationFrame);
          const t=performance.now();
          if(j>=60)samples.push({
            beasts:f.wild.beasts.length,nearBugs:bugs.count+iron.count,
            simMs:g.simMs,wildViewMs:viewMs,renderSubmitMs:g.renderMs,cpuFrameMs:g.frameMs,intervalMs:t-last,
          });
          last=t;
        }
        for(const key of Object.keys(samples[0])){
          const values=samples.map(q=>q[key]).sort((a,b)=>a-b);
          stats[key]=+(values.reduce((a,v)=>a+v,0)/values.length).toFixed(2);
          if(key==='intervalMs'){
            stats.p95Ms=+values[Math.floor(values.length*.95)].toFixed(2);
            stats.elapsedFPS=+(1000*values.length/values.reduce((a,v)=>a+v,0)).toFixed(1);
          }
        }
        g.fixedCam=null;
        g.quit();
        return stats;
      },population));
      await page.waitForFunction(()=>__game.state==='menu');
    }
  }else{
    await start('valley');
    await advance(0,.4);
    await snap('razorbug',2.98,.431,1.16,38,.7);
    await snap('ironclaw',9.4,1.38,3.17,38,.51);
    await snap('burrower',4,.689,1.23,37,.71);
    await snap('spitter',5.9,1.07,1.5,34,.63);
    await snap('thornback',14.7,3.12,4.21,42,.64);
    await advance(.46,3.56);
    await snap('stormwing',13.1,1.54,5.14,39,.49);
    await snap('broodmother',15,2.67,5.09,43,.51);
    await snap('frostfang',15,3.1,2.34,41,.62);
    await snap('nightstalker',10.6,2.04,3.86,40,.51);
    await advance(.7,.32);
    await snap('stonemaw',17.7,4.86,3.57,44,.23);
    await page.evaluate(()=>{
      const m=__game.match,d=m.frontier.wild,b=d.beasts.find(q=>q.id==='stonemaw');
      b.hurt(d,m.player,b.maxHp*2,3);
    });
    await advance(.7,2.6);
    await snap('worldbreaker',30,8.44,13.62,45,.23);
    if(!arg('land')){
      await page.evaluate(()=>{__game.fixedCam=null;__game.quit()});
      await page.waitForFunction(()=>__game.state==='menu');
      await start('coast');
      await advance(.46,.3);
      await snap('tidebreaker',17,2.56,4.71,37,.89);
    }
  }
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await server.close()}
