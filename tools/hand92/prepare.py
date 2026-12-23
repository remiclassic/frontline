"""Local Character Lab import. Run from the repository root with Python, NumPy, scipy, xatlas and Pillow."""
from pathlib import Path
import sys,io,zipfile,json,hashlib,collections
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
out=Path('tmp/h92')
out.mkdir(exist_ok=True,parents=True)
(out/'.gitignore').write_text('*\n')
sys.path.insert(0,str(out/'deps'))
import xatlas

source=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads/human-hand-base-mesh.zip'
archive=source.read_bytes()
assert hashlib.sha256(archive).hexdigest()=='2238576f643e1ac593d1ea3c69169de4934da603faf0cc785f5963b5acdf5704'
copy=out/'master.zip'
if not copy.exists(): copy.write_bytes(archive)
assert archive==copy.read_bytes()
outer=zipfile.ZipFile(io.BytesIO(archive))
inner=zipfile.ZipFile(io.BytesIO(outer.read('source/Human Hand Base Mesh.zip')))
lines=inner.read('Human Hand Base Mesh.obj').decode().splitlines()
p=np.array([a.split()[1:] for a in lines if a.startswith('v ')],float)
faces=[[int(b.split('/')[0])-1 for b in a.split()[1:]] for a in lines if a.startswith('f ')]
tri=np.array([[q[0],q[i],q[i+1]] for q in faces for i in range(1,len(q)-1)],np.uint32)
assert p.shape==(984,3) and tri.shape==(1950,3)
adj=[set() for _ in p]
for q in faces:
    for a,b in zip(q,q[1:]+q[:1]):
        adj[a].add(b);adj[b].add(a)
# Joint landmarks on the source, in OBJ coordinates. Curl already present in the model.
joints=np.array([[[.2,.872,-.024],[.2,1.147,-.025],[.205,1.302,.025]],
 [[.04,.87,-.027],[.04,1.155,.005],[.038,1.32,.071]],
 [[-.11,.846,-.016],[-.108,1.109,.04],[-.102,1.25,.113]],
 [[-.225,.81,.004],[-.24,1.029,.061],[-.245,1.15,.134]],
 [[.198,.36,.005],[.353,.627,.014],[.433,.805,.012]]])
def smooth(a,b,x):
    u=np.clip((x-a)/(b-a),0,1)
    return u*u*(3-2*u)
weights=np.zeros((len(p),16))
for i,(x,y,z) in enumerate(p):
    finger=np.argmin(abs(joints[:4,0,0]-x))
    radial=smooth(.15,.36,x)*smooth(.25,.57,y)
    if x>.29 and y>.64: radial=1
    if y>.79 and x<.29: radial=0
    if radial>.05 and y<1.04:
        u=smooth(.52,.70,y);w=smooth(.74,.867,y)
        weights[i,13:]=np.array([1-u,u-w,w])*radial
    else:
        a,b,c=joints[finger,:,1]
        u=smooth(a-.115,a+.09,y);v=smooth(b-.084,b+.08,y);w=smooth(c-.061,c+.062,y)
        weights[i,1+3*finger:4+3*finger]=[u-v,v-w,w]
    weights[i,0]=1-weights[i].sum()
# Diffuse only the weights along the actual edges of the web. No vertex relaxation.
for _ in range(2):
    blends=weights.copy()
    for i,(x,y,z) in enumerate(p):
        if .32<y<.966:
            blends[i]=.58*weights[i]+.42*weights[list(adj[i])].mean(0)
    weights=blends
idx=np.argsort(-weights,axis=1)[:,:4]
w=np.maximum(0,np.take_along_axis(weights,idx,axis=1))
w/=w.sum(1,keepdims=True)
atlas=xatlas.Atlas()
atlas.add_mesh(p.astype('f'),tri)
pack=xatlas.PackOptions();pack.resolution=1024;pack.padding=6
atlas.generate(pack_options=pack)
ids,indices,uv=atlas[0]
assert sorted(map(sorted,ids[indices].tolist()))==sorted(map(sorted,tri.tolist()))
print('charts',atlas.chart_count,'packed vertices',len(ids),'utilization',atlas.utilization)
def data(a):return a.round(7).tolist()
(out/'hand.json').write_text(json.dumps(dict(p=data(p),joints=data(joints),faces=tri.tolist(),
    ids=ids.tolist(),indices=indices.flatten().tolist(),uv=data(uv.astype(float)),idx=idx.tolist(),weights=data(w)),separators=(',',':')))
# Rasterize reinforcement, folded edges, stitching and joint creases in source space.
size=1024
tex=np.zeros((size,size,3),np.float32)
xyz=p[ids]
for face in indices:
    pts=uv[face]*size-.5
    x0,y0=np.floor(pts.min(0)).astype(int).clip(0,size-1)
    x1,y1=np.ceil(pts.max(0)).astype(int).clip(0,size-1)
    yy,xx=np.mgrid[y0:y1+1,x0:x1+1]
    mat=np.c_[pts,np.ones(3)]
    if abs(np.linalg.det(mat))<1e-9:continue
    b=np.stack([xx,yy,np.ones_like(xx)],2)@np.linalg.inv(mat)
    ok=b.min(2)>=-1e-6
    tex[yy[ok],xx[ok]]=b[ok]@xyz[face]
empty=(tex==0).all(2)
tex=tex[tuple(distance_transform_edt(empty,return_distances=False,return_indices=True))]
x,y,z=tex.transpose(2,0,1)
def stripe(d,r):return np.exp(-(d/r)**2)
dorsal=smooth(.025,-.055,z)
fingers=smooth(.89,1.,y)
panel=np.maximum(abs(x+.005)-.202+.05*np.cos((y-.3)*6),abs(y-.63)-.244+.65*x*x)
palm=np.sqrt(((x+.045)/.23)**2+((y-.59)/.31)**2)-1
light=1+.10*dorsal+.1*smooth(.008,-.005,panel)*dorsal
light+=dorsal*(.25*stripe(panel+.009,.007)-.28*stripe(panel,.004)+.42*stripe(panel+.024,.0035)*(np.sin(225*(y+x*.8))>.02))
light+=(1-dorsal)*(.09*smooth(.04,-.04,palm)-.24*stripe(palm,.025)+.23*stripe(palm+.055,.014)*(np.cos(210*(x-y))>0))
light+=.21*stripe(y-.31,.007)-.21*stripe(y-.32,.005)
for j,land in enumerate(joints):
    mask=stripe(x-land[1,0],.063 if j<4 else .102)
    for xx,yy,zz in land[1:]:
        d=y-yy+.7*(x-xx)**2
        light+=mask*(.14*stripe(d+.021,.02)-.12*stripe(d,.008)-.058*stripe(d-.017,.005))
    if j<4:
        light+=fingers*stripe(abs(x-land[1,0])-.049,.0028)*(.115*(np.cos(y*190)>.08)-.038)
light+=.007*np.sin(187*x+45*z)*np.sin(170*y-48*x)+.05*smooth(1.16,1.4,y)
rgb=np.clip(light[:,:,None]*[82,43,34]+np.maximum(0,light[:,:,None]-1)*[30,35,22],0,255)
Image.fromarray(rgb.astype('uint8')).save(out/'leather.png')

