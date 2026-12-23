from pathlib import Path
import zipfile,os,json,numpy as np
from scipy.spatial.transform import Rotation
z=zipfile.ZipFile(os.path.expanduser('~/Downloads/KayKit_Character_Animations_1.1.zip'))
out={}
def read(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]
 return np.frombuffer(buf,'<f4',count=a['count']*{'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
for suffix in ['MovementBasic','MovementAdvanced','CombatRanged']:
 b=z.read(next(n for n in z.namelist() if 'Medium_'+suffix+'.glb' in n))
 l=int.from_bytes(b[12:16],'little')
 d=json.loads(b[20:20+l]);buf=b[28+l:];nodes=d['nodes']
 for a in d['animations']:
  name=a['name']
  if not name.startswith(('Walking','Running','Crouching','Sneaking','Dodge','Ranged_1H','Ranged_2H','Ranged_Bow')):continue
  tracks=[(c['target'],read(a['samplers'][c['sampler']]['input']).flatten(),read(a['samplers'][c['sampler']]['output'])) for c in a['channels']]
  length=max(float(t[-1]) for _,t,_ in tracks)
  frames=[]
  for time in np.linspace(0,length,round(length*30)+1):
   ns=[n.copy() for n in nodes]
   for target,ts,vs in tracks: ns[target['node']][target['path']]=vs[np.abs(ts-time).argmin()]
   w={}
   def rec(i,m):
    n=ns[i];x=np.eye(4);x[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1]*3));x[:3,3]=n.get('translation',[0]*3)
    w[n['name']]=(m@x)[:3,3]*[-1,1,-1]
    for j in n.get('children',[]):rec(j,m@x)
   for root in d['scenes'][0]['nodes']:rec(root,np.eye(4))
   vec=[]
   for side in ['.l','.r']:
    for start,end in [('upperarm','lowerarm'),('lowerarm','hand'),('upperleg','lowerleg'),('lowerleg','foot')]:
     v=w[end+side]-w[start+side];vec.extend(np.rint(10000*v/np.linalg.norm(v)).astype(int).tolist())
   frames.append(vec)
  out[name]=frames
Path('src/dev/ironwildV2Tracks.json').write_text(json.dumps(out,separators=(',',':')))
print(len(out),out['Running_HoldingRifle'][0])
