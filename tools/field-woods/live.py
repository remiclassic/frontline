import subprocess as sp,re
def read(f):return sp.check_output(['git','show','origin/gh-pages:'+f]).decode()
html=read('play.html')
def files(s):return set(re.findall(r'(?:assets/|\./)([\w.-]+\.js)',s))
play=re.search('assets/(play-[^"]+js)',html)[1]
d={play:read('assets/'+play)}
for k in ['Game-','WildView-','woodland-','three-']:
 for f in sorted(set.union(*(files(s) for s in d.values()))):
  if f.startswith(k) and f not in d:d[f]=read('assets/'+f)
from pathlib import Path
import hashlib,json
out=Path('output/field-release')
(out/'assets').mkdir(parents=True,exist_ok=True)
_,game,_,wild,wood,three=d
def sub(f,a,b):
 assert d[f].count(a)==1,(f,a,d[f].count(a))
 d[f]=d[f].replace(a,b)
runtime=Path('output/field-perf/runtime.js').read_text(encoding='utf8')
runtime='''import * as FT from "./'''+three+'''";
const e={Box3:FT.kt,BoxGeometry:FT.jt,BufferAttribute:FT.Mt,BufferGeometry:FT.Nt,Color:FT.Lt,ConeGeometry:FT.Rt,CylinderGeometry:FT.Bt,Euler:FT.Gt,Float32BufferAttribute:FT.qt,IcosahedronGeometry:FT.tn,InstancedBufferAttribute:FT.nn,InstancedMesh:FT.in,LatheGeometry:FT.on,Matrix3:FT.hn,Matrix4:FT.gn,Quaternion:FT.kn,Sphere:FT.Un,SphereGeometry:FT.Wn,Vector2:FT.er,Vector3:FT.tr}
const t=e.BufferAttribute,n=e.BufferGeometry,r=FT.Ft,i=e.Color,a=e.Vector3
'''+runtime.split('\n',2)[2]
sub(wood,'return {species,reviewMaple,fitMaples,touch}', 'return {species,brush,reviewMaple,fitMaples,touch}')
sub(wood,'const slot=band===0?a++:b++','const slot=g.slots?g.slots[i]:band===0?a++:b++')
sub(game,'s&&(await Ue.prepareOak(this.input.touchMode)', 'if(!s)await Ue.prepareFields(this.input.touchMode);s&&(await Ue.prepareOak(this.input.touchMode)')
sub(game,'s.update(e,n.position);let l=this.camp','s.update(e,n.position,false,n,this.settings.data.fov);let l=this.camp')
d[wild]='''import * as FieldTrees from "./field-runtime.js";
const fieldQuery=new URLSearchParams(location.search),fieldDefault=!fieldQuery.has('originalTrees') && fieldQuery.get('vegetation')!=='legacy',fieldExcluded=new Set(fieldQuery.getAll('legacyTree').flatMap(s=>s.split(',')));
function fieldTemplate(l,s,t){
 const compact=woods.compact,geos=FieldTrees.fieldLevels(l,s,t,compact);
 return {geos,materials:geos.map((g,i)=>!g.hasAttribute('uv')?$t:FieldTrees.isNeedle(l)?Fd(i,true):woods.brush(i,compact)),shadow:[true,!compact,false,false,false],grass:false,stagger:true,hysteresis:1.5,rangeScale:l==='elderFig'?1.65:l==='wisteria'?1.22:1};
}
'''+d[wild]
sub(wild,'static prepareOak(touch){','''static async prepareFields(touch){if(fieldDefault)await Promise.all([IronwoodV8.prepareOak(touch),loadWoods(touch).catch(e=>console.warn("Using previous field trees",e))])}
static prepareOak(touch){''')
sub(wild,'veg=new Pi;', 'fieldScenery=fieldDefault&&I!==_n;veg=this.fieldScenery?new FieldTrees.VegLod(true):new Pi;')
sub(wild,'let i=new Ni(l,r,h,f,Je,p,n);','let i=new (this.fieldScenery?FieldTrees.CoverField:Ni)(l,r,h,f,Je,p,n);')
sub(wild,'let y=[],autumnMaple=this.campWoodland&&l==="maple",botanic=this.campWoodland&&','''let y=[],field=this.fieldScenery&&woods&&l!=="cactus"&&!fieldExcluded.has(l)&&FieldTrees.botanicalIds.includes(l),autumnMaple=(this.campWoodland||field&&t)&&l==="maple",botanic=field||this.campWoodland&&''')
sub(wild,'oak8=l==="oak"&&I===_n&&','oak8=l==="oak"&&(I===_n||field&&!t)&&')
sub(wild,'e=c%(botanic?8:6)','e=c%(botanic&&!field?8:6)')
sub(wild,'botanic?(y[e]??=woods.species','field?(y[e]??=fieldTemplate(l,s,t)):botanic?(y[e]??=woods.species')
sub(wild,'if(autumnMaple){woods.fitMaples','if(autumnMaple){if(!field)woods.fitMaples')
sub(wild,'autumnMaple?e.userData.autumnMaple=1:botanic?', 'autumnMaple?e.userData.autumnMaple=1:botanic&&!oak8?')
allfiles=set(sp.check_output(['git','ls-tree','-r','--name-only','origin/gh-pages','assets/']).decode().splitlines())
pending=[play];seen=set()
cat=sp.Popen(['git','cat-file','--batch'],stdin=sp.PIPE,stdout=sp.PIPE)
while pending:
 f=pending.pop()
 if f in seen:continue
 seen.add(f)
 if f not in d:
  cat.stdin.write(('origin/gh-pages:assets/'+f+'\n').encode());cat.stdin.flush()
  d[f]=cat.stdout.read(int(cat.stdout.readline().split()[-1])).decode();cat.stdout.read(1)
 pending.extend(x for x in files(d[f]) if x not in seen and 'assets/'+x in allfiles)
cat.stdin.close();cat.wait()
d['field-runtime.js']=runtime
changes={wild,game,wood,'field-runtime.js'}
while True:
 more={k for k in seen if files(d[k])&changes}-changes
 if not more:break
 changes.update(more)
assert play in changes
tag='-field'+hashlib.sha256(''.join(d[k] for k in sorted(changes)).encode()).hexdigest()[:10]
def rename(s):
 for f in changes:s=s.replace(f,f[:-3]+tag+'.js')
 return s
paths=['play.html']
for f in changes:
 path='assets/'+rename(f)
 (out/path).write_bytes(rename(d[f]).encode())
 paths.append(path)
(out/'play.html').write_bytes(rename(html).encode())
(out/'files.json').write_text(json.dumps(paths))
print(tag,len(seen),len(paths),[k.split('-')[0] for k in changes][:26])
