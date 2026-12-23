from pathlib import Path
p=Path('fixture.py')
s=p.read_text().replace(' const audio=new Audio',""" const jaw=r=>weights(r).morphTargetInfluences[weights(r).morphTargetDictionary.Jaw]
 b.rivet.activity(.7,false,true);check(jaw(b)>0&&jaw(a)===0)
 b.rivet.activity(.8,true,true);check(jaw(b)===.15)
 b.rivet.activity(.9,false,false);check(jaw(b)===0)
 const {stockFace}=await import('/src/render/creatures/Rivet.ts')
 const otter={species:'otter',coat:'natural',silk:'pine'}
 check(stockFace(otter))
 for(const key of ['earring','scar','eyewear','notch','whiskers','tuft','hood','marking','cheeks','coat','pattern','ears','ornament'])check(!stockFace({...otter,[key]:'changed'}))
 const audio=new Audio""").replace('pause, seek, death','pause, seek, death, simulated voice on/reduced/off and 13 custom exclusions')
Path('fixture2.py').write_text(s)
