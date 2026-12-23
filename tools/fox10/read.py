import numpy as np, pathlib, zipfile,struct,zlib,collections,io,hashlib
from PIL import Image
src=next(pathlib.Path.home().glob('Downloads/Meshy_AI_Fox*20261221*zip'))
out=pathlib.Path('tmp/f10')
z=zipfile.ZipFile(src);b=z.read(next(n for n in z.namelist() if n.endswith('.fbx')))
assert b.startswith(b'Kaydara FBX Binary') and struct.unpack_from('<I',b,23)[0]==7400
nodes=collections.defaultdict(list)
def parse(i):
 end,n,l,size=struct.unpack_from('<IIIB',b,i)
 if not end:return 0
 name=b[i+13:i+13+size].decode();i+=13+size;props=[]
 for _ in range(n):
  typ=chr(b[i]);i+=1
  if typ in 'RS':
   length=struct.unpack_from('<I',b,i)[0];i+=4
   value=b[i:i+length] if length<1000 else length;i+=length
  elif typ in 'bifdl':
   cnt,compressed,length=struct.unpack_from('<III',b,i);i+=12
   data=b[i:i+length];i+=length
   value=np.frombuffer(zlib.decompress(data) if compressed else data,dtype={'i':'i4','d':'f8','f':'f4','l':'i8','b':'u1'}[typ])
   assert len(value)==cnt
  else:
   code='<'+dict(Y='h',C='?',I='i',F='f',D='d',L='q')[typ]
   value=struct.unpack_from(code,b,i)[0];i+=struct.calcsize(code)
  props.append(value)
 nodes[name].append(props)
 while i<end:
  i=parse(i)
  if i==0:break
 return end
i=23
while i:i=parse(i)
def get(k):return nodes[k][0][0]
v=get('Vertices').reshape(-1,3);ids=get('PolygonVertexIndex')
faces=np.where(ids<0,~ids,ids)
if __name__=='__main__':
 print(hashlib.sha256(src.read_bytes()).hexdigest(),v.shape,v.min(0),v.max(0),len(ids),collections.Counter(np.diff(np.r_[-1,np.where(ids<0)[0]])))
 for k in ['Normals','UV','UVIndex','Materials','MappingInformationType','LayerElementMaterial','Model','Geometry','Deformer','Material','Shape','AnimationStack']:print(k,len(nodes[k]),str(nodes[k])[:105])
 print([p for p in nodes['P'] if p[0] in [b'UpAxis',b'UnitScaleFactor',b'Lcl Rotation',b'Lcl Scaling',b'Lcl Translation']][:12])
 for name in z.namelist()[1:]:print(name[-19:],Image.open(io.BytesIO(z.read(name))).size)

