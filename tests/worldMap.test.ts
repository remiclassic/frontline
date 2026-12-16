import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Vector2, Vector3, type Scene, type WebGPURenderer } from 'three/webgpu';
import { regions } from '../src/core/Realm';
import { ground, lands, margin, point, signedDistance } from '../src/render/ascendant/Coasts';
import { plate } from '../src/render/ascendant/Relief';
import { GeoAcc } from '../src/world/Geo';
import { Globe } from '../src/render/ascendant/Globe';
import { sites,localAnchors } from '../src/render/ascendant/Realms';
import { destinations,regionalSites } from '../src/render/ascendant/Regions';
import { MAPS } from '../src/world/maps';
import { westernSites } from '../src/render/ascendant/Western';
import { campFloor,campMetre } from '../src/render/ascendant/Warcamp';
import { CROWN_GATE } from '../src/warcamp/Places';
import { places, type AtlasPlace } from '../src/ui/ascendant/places';
import { bounds, home, limit, scale, type Point } from '../src/ui/ascendant/view';
import { marchBrief } from '../src/warcamp/MarchBrief';
import { campMap } from '../src/warcamp/Guide';

const labels: readonly AtlasPlace[] = places;
const chart={width:1672,height:941};

// Use the real camera, scene and raycaster. Only the draw to a GPU is omitted.
function setup(reduced:boolean){
  let world:Scene;
  const size=new Vector2();
  const renderer={
    getSize:(out:Vector2)=>out.copy(size),
    setSize:(w:number,h:number)=>size.set(w,h),
    info:{reset(){}},
    render:(scene:Scene)=>{world=scene;scene.updateMatrixWorld()},
  };
  const globe=new Globe(renderer as unknown as WebGPURenderer,true,reduced);
  return {globe,get scene(){return world}};
}
let globe:Globe,atlas:ReturnType<typeof setup>;
beforeAll(()=>{atlas=setup(true);globe=atlas.globe});
afterAll(()=>globe?.dispose());

const draw=(width=1234,height=680)=>globe.tick(1/60,width,height);
function expectPoint(actual:Point,expected:Point){
  expect(actual.x).toBeCloseTo(expected.x,6);
  expect(actual.y).toBeCloseTo(expected.y,6);
}

describe('Ascendant world map',()=>{
  it('accounts for every field once and keeps each outpost on its own land',()=>{
    const refs=destinations.map(p=>p.id.slice(5)).filter(id=>id in MAPS);
    expect([...regions,...refs].sort()).toEqual(Object.keys(MAPS).sort());
    expect(Object.keys(localAnchors)).toHaveLength(destinations.length);
    for(const id of Object.keys(sites)){
      if(id==='valen')continue;
      expect(regionalSites(id).length,id).toBeGreaterThanOrEqual(3);
      for(const p of regionalSites(id)){
        if(!p.position||p.position[2]||p.kind==='ship')continue;
        const [x,z]=p.position;
        expect(margin(lands.find(l=>l.id===id)!,x,z),p.id).toBeGreaterThan(1);
      }
    }
  });
  it('can focus and select each regional model',()=>{
    for(const p of destinations){
      globe.focus(p.id);draw();
      expect(globe.region,p.id).toBe(p.region);
      expect(globe.pick(globe.site(p.id)),p.id).toBe(p.id);
    }
    globe.reset();draw();
  });
  it('registers the world regions and nine western territories in campaign order',()=>{
    const world=labels.filter(p=>!p.territory);
    expect(world).toHaveLength(16);
    expect(Object.keys(sites).sort()).toEqual(world.map(p=>p.id).sort());
    expect(Object.keys(westernSites)).toEqual(regions);
    expect(labels.filter(p=>p.territory).map(p=>p.id)).toEqual(regions);
    expect(new Set(labels.map(p=>p.id)).size).toBe(25);
    for(const p of world){
      expect(p.x).toBeGreaterThan(0);
      expect(p.y).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(chart.width);
      expect(p.y).toBeLessThan(chart.height);
    }
  });
  it('anchors each land site inside its own coastline and keeps the whirlpool at sea level',()=>{
    expect(lands.map(l=>l.id).sort()).toEqual(Object.keys(sites).filter(id=>id!=='abyssal-sea').sort());
    for(const land of lands){
      const [x,y,z]=sites[land.id];
      expect(signedDistance(land.shore,x,z),land.id).toBeGreaterThan(0);
      expect(margin(land,x,z),land.id).toBeGreaterThan(0);
      expect(ground(land,x,z),land.id).toBeCloseTo(y);
    }
    const [x,y,z]=sites['abyssal-sea'];
    expect(y).toBe(0);
    expect(lands.every(l=>signedDistance(l.shore,x,z)<0)).toBe(true);
  });
  it('locates every western territory on dry land inside the Valen coastline',()=>{
    const land=lands.find(l=>l.id==='valen')!;
    for(const [id,[x,,z]] of Object.entries(westernSites)){
      expect(signedDistance(land.shore,x,z),id).toBeGreaterThan(0);
      expect(margin(land,x,z),id).toBeGreaterThan(0);
    }
  });
  it.each([false,true])('joins the Wreckers Coast cliffs to the surf with no exposed seams (compact %s)',compact=>{
    const foam=new GeoAcc();
    const land=plate(lands.find(l=>l.id==='wreckers-coast')!,compact,foam);
    // Count edges as they appear on the GPU. Only the perimeter where the
    // outermost shoal meets the open ocean may have an unpaired edge.
    const sea=Math.fround(Math.min(...foam.pos.filter((_,i)=>i%3===1)));
    const edges=new Set<string>();
    for(const mesh of [land,foam]){
      const coords=new Float32Array(mesh.pos);
      for(let i=0;i<coords.length;i+=9){
        for(let j=0;j<9;j+=3){
          const a=i+j,b=i+(j+3)%9;
          if(coords[a+1]===sea&&coords[b+1]===sea)continue;
          const p=coords.subarray(a,a+3).join(','),q=coords.subarray(b,b+3).join(',');
          if(!edges.delete(q+'>'+p))edges.add(p+'>'+q);
        }
      }
    }
    expect(Number.isFinite(sea)).toBe(true);
    expect(edges.size).toBe(0);
  });
  it('opens from both the first screen and local map without replacing travel',()=>{
    expect(marchBrief('leader')).toContain('data-camp="world-map"');
    const local=campMap(0,0,0,'command');
    expect(local).toContain('data-camp="world-map"');
    expect(local).toContain('data-camp="go:command"');
  });
  it.each([[1280,660],[320,470],[900,350]])('fits the full chart and the Valen close-up at %i x %i',(width,height)=>{
    function inside({x,y}:Point){
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(height);
    }
    globe.reset();
    draw(width,height);
    expect(globe.showFrame).toBe(true);
    const [east,south]=point(chart.width,chart.height);
    const a=globe.project(0,0,0),b=globe.project(east,0,south);
    inside(a);inside(b);
    const factor=scale({width,height});
    expect(b.x-a.x).toBeCloseTo(chart.width*factor/10);
    expect(b.y-a.y).toBeCloseTo(chart.height*factor/10);
    for(const p of labels)inside(globe.site(p.id));
    globe.valen();
    draw(width,height);
    expect(globe.showFrame).toBe(false);
    for(const id of regions)inside(globe.site(id));
  });
  it('resolves each town as Valen from afar and as its own territory up close',()=>{
    globe.reset();
    draw();
    for(const id of Object.keys(sites))expect(globe.hit(globe.site(id)),id).toBe(id);
    for(const id of regions){
      const anchor=globe.site(id);
      expect(globe.hit(anchor),id).toBe('valen');
      expect(globe.pick(anchor),id).toBe('valen');
    }
    globe.focus('valen');
    draw();
    expect(globe.inValen).toBe(true);
    for(const id of regions){
      const anchor=globe.site(id);
      expect(globe.hit(anchor),id).toBe(id);
      expect(globe.pick(anchor),id).toBe(id);
    }
  });
  it('focuses and picks the Warcamp courtyard independently at the Valen landmark',()=>{
    globe.focus('warcamp');
    draw();
    const court=globe.site('warcamp');
    expectPoint(court,globe.project(...sites.valen));
    expect(court.x).toBeCloseTo(globe.size.width/2);
    expect(globe.selected).toBe('warcamp');
    expect(globe.hit(court)).toBe('warcamp');
    expect(globe.pick(court)).toBe('warcamp');
    expect(atlas.scene.getObjectByName('warcamp')?.type).toBe('Mesh');
  });
  it('flies through Valen to the same Warcamp model and back without replacing the scene',()=>{
    const view=setup(false),g=view.globe;
    const tick=()=>g.tick(1/60,1280,720);
    try{
      tick();
      const camp=view.scene.getObjectByName('warcamp')!;
      const [x,y,z]=sites.valen;
      const gate=camp.localToWorld(new Vector3(CROWN_GATE.x,campFloor,CROWN_GATE.z));
      expect(gate.x).toBeCloseTo(x);
      expect(gate.y).toBeCloseTo(y);
      expect(gate.z).toBeCloseTo(z+CROWN_GATE.z*campMetre);
      for(const label of ['High valley','Flax sails','Warcamp lanterns','Warcamp residents','Gold thread · processional banners']){
        expect(camp.getObjectByName(label),label).toBeDefined();
      }
      g.focus('warcamp');
      let previous=1;
      for(let i=0;i<150;i++){
        tick();
        expect(g.pose.zoom).toBeGreaterThanOrEqual(previous);
        expect(g.pose.zoom/previous).toBeLessThan(1.12);
        previous=g.pose.zoom;
      }
      expect(g.pose.zoom).toBeGreaterThan(60);
      expect(view.scene.getObjectByName('warcamp')===camp).toBe(true);
      expect(g.pick(g.project(gate.x,gate.y,gate.z))).toBe('warcamp');
      g.reset();
      for(let i=0;i<150;i++)tick();
      expect(g.showFrame).toBe(true);
      expect(view.scene.getObjectByName('warcamp')===camp).toBe(true);
    }finally{g.dispose()}
  });
  it('frames each street view and keeps the central camp pickable at a low angle',()=>{
    for(const view of ['gate','citadel','plaza'] as const){
      globe.visitCamp(view);
      draw();
      expect(globe.pose.zoom).toBeGreaterThan(100);
      expect(globe.campBookmark).toBe(view);
      const centre={x:globe.size.width/2,y:globe.size.height/2};
      expect(globe.pick(centre)).toBe('warcamp');
      globe.orbit(.39,-1);
      draw();
      expect(globe.pick(centre)).toBe('warcamp');
    }
  });
  it('focuses the terrain at every individual landmark, town and sea location',()=>{
    for(const {id} of labels){
      if(id==='valen')continue; // Valen frames all nine towns.
      globe.focus(id);
      draw();
      expect(globe.selected).toBe(id);
      expect(globe.showFrame).toBe(false);
      const anchor=globe.site(id);
      expect(anchor.x,id).toBeCloseTo(globe.size.width/2);
      const target=regionalSites(id)[0]?.id??id;
      expect(globe.hit(anchor),id).toBe(target);
      expect(globe.pick(anchor),id).toBe(target);
    }
  });
  it('keeps the same visible town meshes and projections throughout a normal animated zoom',()=>{
    const view=setup(false),g=view.globe;
    const tick=()=>g.tick(1/30,1280,720);
    try{
      tick();
      const land=view.scene.getObjectByName('valen')!;
      const towns=regions.map(id=>land.getObjectByName(id)!);
      const checkScene=()=>{
        expect(view.scene.getObjectByName('valen')===land).toBe(true);
        for(const town of towns){
          for(let node:typeof town|null=town;node;node=node.parent)expect(node.visible).toBe(true);
          const {x,y,z}=town.getWorldPosition(new Vector3());
          expectPoint(g.site(town.name),g.project(x,y,z));
        }
      };
      checkScene();
      g.valen();
      let zoom=g.pose.zoom;
      for(let frame=0;frame<30;frame++){
        tick();
        checkScene();
        expect(g.pose.zoom).toBeGreaterThanOrEqual(zoom);
        if(frame===0){
          expect(g.pose.zoom).toBeGreaterThan(zoom);
          expect(g.pose.zoom).toBeLessThan(g.target.zoom);
        }
        zoom=g.pose.zoom;
      }
      expect(g.inValen).toBe(true);
      expect(zoom).toBeCloseTo(g.target.zoom,3);
    }finally{g.dispose()}
  });
  it('returns to the full north-facing map by scrolling out from a rotated town view',()=>{
    globe.focus('sunstone');
    draw();
    globe.orbit(1.23,-.08);
    draw();
    for(let i=0;i<14;i++){
      globe.magnify(.8,{x:330,y:410});
      draw();
    }
    expect(globe.showFrame).toBe(true);
    expect(globe.territories).toBe(false);
    expect(globe.selected).toBe('');
    expect(globe.pose).toEqual(home());
    expect(globe.pick(globe.site('sunstone'))).toBe('valen');
  });
  describe.each(['world','valen'])('%s camera',area=>{
    it.each([[Math.PI/2,.35],[-.73,1.24]])('pans, scrolls and pinches on the ground at yaw %f and elevation %f',(yaw,elevation)=>{
      if(area==='world')globe.reset();else globe.valen();
      draw();
      globe.orbit(yaw,elevation-globe.pose.elevation);
      globe.magnify(2.25);
      draw();
      const {x,y,z}=globe.pose;
      const anchor=()=>globe.project(x+4,y,z-3);
      const start=anchor();
      globe.move(54,-29);
      draw();
      const moved={x:start.x-54,y:start.y+29};
      expectPoint(anchor(),moved);
      const before=globe.pose.zoom;
      globe.magnify(1.3,moved);
      draw();
      expect(globe.pose.zoom).toBeCloseTo(before*1.3);
      expectPoint(anchor(),moved);
      const pinch={x:moved.x+43,y:moved.y-19};
      globe.magnify(.8,moved,pinch);
      draw();
      expect(globe.pose.zoom).toBeCloseTo(before*1.3*.8);
      expectPoint(anchor(),pinch);
      globe.magnify(bounds.maxZoom,pinch);
      draw();
      expect(globe.pose.zoom).toBe(bounds.maxZoom);
      expectPoint(anchor(),pinch);
    });
  });
  it('limits zoom, orbit elevation and panning to Ascendant',()=>{
    const pose=home();
    for(const sign of [-1,1]){
      Object.assign(pose,{x:sign*1000,z:sign*1000,zoom:sign*bounds.maxZoom*2,elevation:sign*10});
      limit(pose);
      expect(pose.zoom).toBe(sign<0?1:bounds.maxZoom);
      expect(pose.elevation).toBe(sign<0?.28:1.48);
      expect(pose.x).toBeCloseTo(bounds.x+sign*bounds.width/2);
      expect(pose.z).toBeCloseTo(bounds.z+sign*bounds.height/(2*Math.sin(home().elevation)));
    }
  });
});
