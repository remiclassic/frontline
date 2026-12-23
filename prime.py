from pathlib import Path
import gzip,json
pairs=json.load(gzip.open('head-qa/programs.json.gz'))
p=Path('src/render/fieldPost.gz')
assert not p.exists() and len(pairs)==31 and pairs[25][0].count('for (')==2
p.write_bytes(gzip.compress(json.dumps(pairs[25:27],separators=(',',':')).encode(),mtime=0))
p=Path('src/render/CampPrograms.ts')
s=p.read_bytes().decode()
Path('head-qa/CampPrograms.before.txt').write_bytes(p.read_bytes())
s=s.replace('loadCampPrograms(regional=false)','loadCampPrograms(regional=false, fieldPost=false)').replace('const url = regional &&',"""// The field pack contains just the two fullscreen passes, not the camp scene.
    const url = fieldPost ? new URL('./fieldPost.gz',import.meta.url).href : regional &&""")
p.write_bytes(s.encode())
p=Path('src/Game.ts')
s=p.read_bytes().decode()
s=s.replace('WebGPU, map links and the shader capture tool skip the pack.',"WebGPU and the shader capture tool skip the pack.")
s=s.replace('const programs = wantsCamp &&',"""// Link the two Low Valley post-process programs while the map is built.
    // The existing cache hands over only byte-identical shader pairs.
    const fieldPost=!wantsCamp && qs.get('map')==='valley' && this.settings.data.quality==='low'
    const programs = (wantsCamp||fieldPost) &&""").replace('loadCampPrograms(regionalHigh)','loadCampPrograms(regionalHigh,fieldPost)').replace('if (programs && this.createCamp &&','if (programs && (this.createCamp||fieldPost) &&')
p.write_bytes(s.encode())

