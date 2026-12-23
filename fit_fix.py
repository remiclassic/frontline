from pathlib import Path
p=Path('src/render/creatures/RivetLook.ts')
s=p.read_bytes().decode()
assert '[59,177,-87,25,21]' in s
Path('head-qa/Look.before.txt').write_bytes(p.read_bytes())
s=s.replace("     adorn(a,{...style,tuft:hat==='standard'?style.tuft:'none'},[59,177,-87,25,21],272,fur)", """     // R07's raised muzzle covers the inner rim at the native otter depth.
     // Seat the bridge forward and above the muzzle without moving the eyes.
     adorn(a,{...style,tuft:hat==='standard'?style.tuft:'none'},[59,181,-106,25,21],272,fur)""")
p.write_bytes(s.encode())
p=Path('tests/rivetAcceptance.test.ts')
assert not p.exists()
p.write_text(Path('head-qa/test.txt').read_text())
