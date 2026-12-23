from pathlib import Path
import subprocess as s
out=Path('output/living-v31')
src=[]
for i,route in enumerate(['ridge','watch','woods','east','river']):
 for phase in ['before','after']:
  src+=['-i',str(out/(phase+'-'+route+'.jpg'))]
layout=';'.join('[%d:v]scale=800:450[v%d]'%(i,i) for i in range(10))+';'+''.join('[v%d]'%i for i in range(10))+'xstack=inputs=10:layout='+'|'.join('%d_%d'%((i%2)*806,(i//2)*458) for i in range(10))+':fill=0x172930'
s.check_call(['ffmpeg','-loglevel','error','-y']+src+['-filter_complex',layout,'-frames:v','1','-q:v','2',out/'comparison.jpg'])
