"""Build lightweight runtime textures and geometry from the locally owned GunFX archive."""
import io, sys, tarfile, subprocess, tempfile, re
from pathlib import Path
from PIL import Image
out=Path('public/gunfx')
out.mkdir(parents=True,exist_ok=True)
with tarfile.open(sys.argv[1]) as archive, tempfile.TemporaryDirectory() as folder:
    paths={m.name.split('/')[-2]:Path(archive.extractfile(m).read().decode().strip()).stem for m in archive if m.name.endswith('/pathname')}
    images={}
    for m in archive:
        if not m.name.endswith('/asset'): continue
        name=paths.get(m.name.split('/')[-2],'')
        if name.startswith(('SM_GunShells_','SM_CementShard','SM_Glass_shard','SM_PlankShard','SM_RockShard','SM_WoodShard')) and m.size<500000:
            data=archive.extractfile(m).read()
            if data.startswith(b'Kaydara'): (Path(folder)/(name+'.fbx')).write_bytes(data)
        elif re.match('T_(Muzzle_|SmokePuff_06|Basic_Shells_basecolor|SG_Shell_basecolor|Flare_01|WaterSplash_1$|.*_Decal_(basecolor|[Oo]pacity)_[123]$)',name):
            data=archive.extractfile(m).read()
            if not data.startswith(b'\x89PNG'): continue
            im=Image.open(io.BytesIO(data)).convert('RGBA')
            size=768 if 'Muzzle' in name else 1024 if 'Smoke' in name else 256
            im.thumbnail((size,size),Image.Resampling.LANCZOS)
            images[name[2:].lower()]=im
    for name,im in images.items():
        if '_decal_' in name:
            if 'opacity' in name: continue
            mask=images.get(name.replace('basecolor','opacity'))
            if mask: im.putalpha(mask.getchannel('R').resize(im.size))
            elif im.getchannel('A').getextrema()[0]==255: continue
        im.save(out/(name+'.webp'),quality=88)
    subprocess.run(['node','tools/gunfx-meshes.mjs',folder],check=True)
