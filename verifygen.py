from pathlib import Path
s=Path('fixture2.py').read_text().replace(" const audio=new Audio", """ const {CampRig}=await import('/src/warcamp/CampActor.ts')
 for(const name of ['Rivet','Nell','Smith','Saltwright','Rank','Captain']){
   const body=new Soldier(314,name,0,'engineer');body.state='alive'
   const rig=new CampRig(body,null,name==='Captain',true)
   await wait(30)
   check(!!rig.rivet?.model===(name==='Rivet'||name==='Captain'))
   rig.dispose()
 }
 const audio=new Audio""").replace("PASS 5","PASS 6 Camp identities, 5")
Path('verify.py').write_text(s)
