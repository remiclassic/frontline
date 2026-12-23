from pathlib import Path
import sys,math,json
from PIL import Image,ImageDraw
d=Path('head-motion')/sys.argv[1]
labels=['in2','in3','in8','hold8','exit1','exit3','exit32']
def angle(a,b):return math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(a,b))))))
def folder(k):return Path('head-motion')/sys.argv[3] if k=='native' and sys.argv[2:3]==['--native-tag'] else d
def load(k):return json.loads((folder(k)/(k+'.json')).read_text())
def sheet(rows,cols,name):
 out=Image.new('RGB',(224*len(cols),242*len(rows)))
 pen=ImageDraw.Draw(out)
 for y,(k,l) in enumerate(rows):
  for x,c in enumerate(cols):
   src=Image.open(folder(k)/f'{k}-{l}-{c}.jpg')
   out.paste(src.resize((224,224)),(224*x,242*y+18))
   pen.text((224*x+3,242*y+2),k+' '+l+' '+c)
 out.save(d/(name+'.jpg'),quality=91)
single=sys.argv[2:3] in (['r07'],['native'])
for k in (sys.argv[2:] if single else ['native','r07']):
 q=load(k)
 rows=q['rows'][0]['ads']
 print(k,len(rows),q['backend'],q['map'],rows[0]['camera'])
 for r in rows:
  if r['name']in labels:print(r['name'],round(r['aim'],4),round(r['camera']['ads'],4),round(r['camera']['fov'],3),round(angle(r['axis'],r['camera']['dir']),4),r['release'],r['hit']['pawGun'])
 print('head crossings',[s['name']for s in rows if s['hit']['headGun']])
 print('peak wrist',max(max(s['wrists'])for s in rows))
 print('views',[(v['label'],v['mode'],list(v['counts'].values()),sum(v['mid'].values()))for v in q['shots']])
 sheet([(k,l)for l in labels],['player','high','high-head','high-smr'],k+'-review')
 assert len(rows)==72 and q['backend']=='WebGL 2' and q['map']=='valley'
 for i,s in enumerate(rows):
  o=s['options'];c=s['camera']
  assert c['active'] and c['button']==(i<40) and c['shoulder'] and c['third'] and not c['scoped']
  assert abs(c['ads']-s['aim'])<.001 and s['prone'] and o['stance']>.99 and s['body'] and s['model']==(k=='r07')
  assert s['gun'] and s['held']==s['slot']=='smr' and s['swap']==1 and o['kit']=='technician' and o['weaponVertices']==11154
  assert s['release']==[0,0] and max(s['wrists'])<.003 and all(s['hit']['pawGun'])
  assert abs(s['yaw']+math.pi/2)<.001 and abs(s['pitch']-s['pcPitch'])<.001
  if 'Hills' in sys.argv[1]:assert abs(s['pitch']+.1197)<.001 and math.dist(o['pos'],[-110,15.56226,-55])<.005
  if i:assert (s['aim']>rows[i-1]['aim'])==(i<40)
 assert rows[39]['aim']>.999 and rows[-1]['aim']<.001 and angle(rows[39]['axis'],rows[39]['camera']['dir'])<.01
 assert len(q['shots'])==14
 for v in q['shots']:
  assert not v['counts']['noop'] and min(v['counts'][x]for x in ['head','smr'])>0
  if v['mode']=='player':
   c=next(s['camera']for s in rows if s['name']==v['label'])
   assert math.dist(c['pos'],v['pos'])<.001 and math.dist(c['dir'],v['dir'])<.001 and abs(c['fov']-v['fov'])<.001
   assert not sum(v['mid'].values())
 print('peak angle',max(angle(s['axis'],s['camera']['dir'])for s in rows))
if single:sys.exit(0)
a,b=[load(k)['rows'][0]['ads'] for k in ['native','r07']]
for key in ['dir','pos']:
 print('camera delta',key,max(math.dist(x['camera'][key],y['camera'][key])for x,y in zip(a,b)))
print('paired axis delta',max(angle(x['axis'],y['axis'])for x,y in zip(a,b)))
print('PASS state and controls only')


