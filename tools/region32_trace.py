"""Independent diagnostic, never included in the controlled benchmark matrix."""
import json,time,base64
from pathlib import Path
class Capture:
 def __init__(self,b,p,name):
  self.session=b.new_browser_cdp_session()
  self.name=name
  self.s=None
  self.session.on('Tracing.tracingComplete',lambda e:setattr(self,'s',e['stream']))
  self.session.send('Tracing.start',{'categories':'devtools.timeline,v8,gpu,cc,blink.user_timing,renderer.scheduler,disabled-by-default-v8.gc,disabled-by-default-devtools.timeline.frame','options':'record-continuously','transferMode':'ReturnAsStream'})
  p.evaluate("""()=>{window.mark32=performance.now();performance.mark('walk32');window.f32=[];let t=mark32
   function step(){let n=performance.now();f32.push([n,n-t,__game.frameMs,__game.camp.fieldLab.cpu]);t=n;window.r32=requestAnimationFrame(step)}step()}""")
 def finish(self,p):
  d=p.evaluate('()=>{cancelAnimationFrame(r32);return {mark32,f32,events:window.events??[]}}')
  self.session.send('Tracing.end')
  deadline=time.monotonic()+40
  while not self.s and time.monotonic()<deadline:p.wait_for_timeout(100)
  if not self.s:raise RuntimeError('No trace')
  with open('tmp/'+self.name+'.trace','wb') as f:
   while True:
    r=self.session.send('IO.read',{'handle':self.s,'size':1048576})
    f.write(base64.b64decode(r['data']) if r.get('base64Encoded') else r['data'].encode())
    if r['eof']:break
  self.session.send('IO.close',{'handle':self.s})
  Path('tmp/'+self.name+'.frames').write_text(json.dumps(d))
def report(name):
 import collections
 d=json.loads(Path('tmp/'+name+'.frames').read_text())
 rows=json.loads(Path('tmp/'+name+'.trace').read_bytes())['traceEvents']
 labels={(e['pid'],e['tid']):e['args']['name'] for e in rows if e['name']=='thread_name'}
 mark=next(e for e in rows if e['name']=='walk32')
 offset=mark['ts']/1000-d['mark32']
 events=[(e['ts']/1000-offset,e['dur']/1000,labels.get((e['pid'],e['tid']),str(e['tid'])),e['name']) for e in rows if e.get('dur',0)>1000]
 paints=[(e['ts']/1000-offset,e['args'].get('data',{}).get('nodeName')) for e in rows if e['name']=='Paint']
 report=[]
 for t,dt,cpu,living in d['f32']:
  if dt<=100:continue
  relevant=[(round(min(t,a+b)-max(t-dt,a),1),thread,k) for a,b,thread,k in events if a<t and a+b>t-dt]
  top={}
  for ms,thread,k in sorted(relevant,reverse=True):
   if len(top.setdefault(thread,[]))<4:top[thread].append([k,ms])
  report.append(dict(at=t,interval=dt,game=cpu,living=living,paints=[(round(a-t,2),n) for a,n in paints if t-dt-40<=a<=t],threads=top,api=[e[:4] for e in d['events'] if t-dt<=e[0]<t and e[1]!='longFrame']))
 Path(('output/living-v33/' if name.startswith('v33') else 'output/living-v32/')+name+'.json').write_text(json.dumps(report,indent=1))
 print(name,len(events),len(report),str(sorted(report,key=lambda e:-e['interval'])[:1])[:850])
if __name__=='__main__':
 import sys
 for name in sys.argv[1:]:report(name)

