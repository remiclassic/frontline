"""Summarize recorded RAF samples. Recording cost is included, not a baseline."""
import json, math, subprocess
from collections import Counter
from pathlib import Path

root=Path("output/living-v41")

def summary(name):
    data=json.loads((root/(name+".json")).read_text())
    flight=isinstance(data,list)
    rows=data if flight else data["samples"]
    dt=[b[0]-a[0] for a,b in zip(rows,rows[1:])] if flight else [r[0] for r in rows[1:]]
    ordered=sorted(v for v in dt if v>0)
    def quantile(q):
        return round(ordered[math.ceil(q*len(ordered))-1],2)
    modes=Counter(r[6 if flight else 5] for r in rows)
    stem="flight" if flight else name
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",root/(stem+".mp4")]))
    result=dict(seconds=round(duration,2),frames=len(rows),samplesByMode=dict(modes),
      captureMedianMs=quantile(.5),captureP95Ms=quantile(.95),captureMaxMs=quantile(1),
      over100ms=sum(v>100 for v in ordered),meanRecordedFps=round(1000*len(ordered)/sum(ordered),1))
    if flight:
        rising=[r for r in rows if r[6]=="glide" and r[10]>0]
        result.update(gain=round(max(r[2] for r in rising)-min(r[2] for r in rising),2),
          maxClimbRate=max(r[10] for r in rising),end=rows[-1][6])
    else:
        result.update(backend=data["backend"],pageErrors=data["errors"],checkpoints=data["events"],success=data["success"])
    return result

if __name__=="__main__":
    out={k:summary(k) for k in ["flight-path","ridge-gpu-final","dive-gpu-final"]}
    (root/"capture-metrics.json").write_text(json.dumps(out,indent=2))
    for key,entry in out.items():
        print(key,{k:v for k,v in entry.items() if k!="checkpoints"})
