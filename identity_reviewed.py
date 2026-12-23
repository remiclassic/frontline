import json,struct,hashlib
from pathlib import Path
def read(fn):
 b=Path(fn).read_bytes()
 n=struct.unpack_from('<I',b,12)[0]
 j=json.loads(b[20:20+n])
 data=b[28+n:]
 im={x['bufferView'] for x in j['images']}
 payload=[]
 for i,v in enumerate(j['bufferViews']):
  off=v.pop('byteOffset',0)
  if i in im:
   del v['byteLength']
  else:payload.append(data[off:off+v['byteLength']])
 del j['buffers'][0]['byteLength']
 print(fn,len(b),hashlib.sha256(b).hexdigest(),len(payload),'buffers')
 return j,payload
base=read('../RivetSpeech07/Rivet07.glb')
for path in ['../FrontlineR07/public/Rivet07.glb','../RivetCandidate-0bce3dd/public/Rivet07.glb','public/Rivet07.glb','dist-reviewed-qa/Rivet07.glb']:
 assert read(path)==base
print('PASS all non-image buffers identical, GLB metadata identical except image sizes and offsets')


