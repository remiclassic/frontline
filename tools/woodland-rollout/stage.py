from graph import *
wild,three,field=[next(f for f in seen if f.startswith(p)) for p in ['WildView-','three-','field-runtime-']]
runtime=Path('tmp/forest-live/biomes.js').read_text(encoding='utf8')
assert runtime.splitlines()[3]=='import { CoverField as f } from "field-cover";'
runtime='''import * as FT from "./'''+three+'''";
import {CoverField as f} from "./'''+field+'''";
const e={Box3:FT.kt,BoxGeometry:FT.jt,BufferAttribute:FT.Mt,BufferGeometry:FT.Nt,Color:FT.Lt,ConeGeometry:FT.Rt,CylinderGeometry:FT.Bt,Euler:FT.Gt,Float32BufferAttribute:FT.qt,IcosahedronGeometry:FT.tn,InstancedBufferAttribute:FT.nn,InstancedMesh:FT.in,LatheGeometry:FT.on,Matrix3:FT.hn,Matrix4:FT.gn,Quaternion:FT.kn,Sphere:FT.Un,SphereGeometry:FT.Wn,Vector2:FT.er,Vector3:FT.tr}
const t=FT.Nt,n=FT.Ft,r=FT.Lt,i=FT.Vt,a=FT.qt,o=1006,s=1008,c=FT.tr,l=FT.it,u=FT.ht,d=FT.xt
'''+runtime.split('\n',4)[4]
wood=next(f for f in seen if f.startswith('west-wood-'))
d[wood]=runtime
key='I===_n&&installWestWood(this,Qt,Ft,Je)'
assert d[wild].count(key)==1 and 'zt(c,l)<6' in d[wild]
d[wild]=d[wild].replace(key,'installWestWood(this,Qt,Ft,Je,I,zt,en,I===_n)')
changes={wild,wood}
while True:
 more={k for k in seen if files(d[k])&changes}-changes
 if not more:break
 changes.update(more)
assert play in changes
tag='-bf'+hashlib.sha256(''.join(d[k] for k in sorted(changes)).encode()).hexdigest()[:10]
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
(out/'base').write_text(sp.check_output(['git','rev-parse','origin/gh-pages']).decode().strip())
