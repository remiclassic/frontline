from pathlib import Path
for name in ['RivetLook','Rivet']:
 p=Path('src/render/creatures/'+name+'.ts')
 old=Path('head-release/'+p.name+'.original')
 assert not old.exists()
 old.write_bytes(p.read_bytes())
 s=p.read_bytes().decode()
 if name=='Rivet':
  s=s.replace("this.customGear=fittedGear(hat)","this.customGear=fittedGear(hat,style?.eyewear)")
 else:
  s=s.replace('function fittedGear(hat:string)',"function fittedGear(hat:string,eyewear:Appearance['eyewear']='none')")
  s=s.replace("     p.setXYZ(i,p.getX(i)*(.94-.09*back),p.getY(i)-back*.048,z*(.88-.2*back))","""     // Raise the lens housings clear of the separate glasses, tapering
     // the displacement out along the strap so its rear fit is unchanged.
     const lift=eyewear==='none'?0:.038*(1-back)
     p.setXYZ(i,p.getX(i)*(.94-.09*back),p.getY(i)-back*.048+lift,z*(.88-.2*back))""")
 assert s!=old.read_bytes().decode()
 p.write_bytes(s.encode())
