"""Build the two QA archives from pinned runtime inputs. Run from the repository root."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256
import tarfile, json, re
root=Path('server/gamelift')
live=Path('server/live')
out=Path('tmp/gamelift-release')
out.mkdir(exist_ok=True)
def put(z,name,content,run=False):
    info=ZipInfo(name)
    info.create_system=3
    info.external_attr=(0o100755 if run else 0o100644)<<16
    z.writestr(info,content,compress_type=ZIP_DEFLATED,compresslevel=3)
def release(z,base,files):
    for path in sorted(files):
        if path.is_symlink(): raise ValueError('Symlink in distribution')
        if path.is_file():
            name=path.relative_to(base).as_posix()
            if any(part.startswith('.') for part in name.split('/')): continue
            if name.endswith(('.pem','.key','.env','.sqlite','.db')): raise ValueError('Unexpected credential or database')
            put(z,name,path.read_bytes())
node=Path('tmp/node24linux.tar.xz')
if sha256(node.read_bytes()).hexdigest()!='e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17': raise ValueError('Unexpected Node release')
adapter=Path('tmp/frontline-lifecycle').read_bytes()
if not adapter.startswith(b'\x7fELF') or adapter[18:20]!=b'\x3e\x00':raise ValueError('Expected Linux amd64')
if json.loads((live/'node_modules/ws/package.json').read_text())['version']!='8.23.3': raise ValueError('Unexpected ws version')
with ZipFile(out/'frontline-linux.zip','w') as z:
    with tarfile.open(node) as tf:
        for src,dest in [('bin/node','node'),('LICENSE','Node-LICENSE')]:
            put(z,dest,tf.extractfile('node-v24.24.0-linux-x64/'+src).read(),dest=='node')
    put(z,'frontline-lifecycle',adapter,True)
    for name in ['install.sh','start.sh']:put(z,name,(root/name).read_text().encode(),True)
    files=[]
    for line in (live/'Dockerfile').read_text().splitlines():
        if line.startswith('COPY '):
            for name in line.split()[1:-1]:
                if not re.fullmatch(r'(generated/)?[a-zA-Z0-9.*-]+',name): raise ValueError(name)
                paths=list(live.glob(name))
                if not paths: raise ValueError(name)
                files+=paths
    release(z,live,files+list((live/'node_modules/ws').rglob('*')))
with ZipFile(out/'allocator.zip','w') as z:
    if not (root/'node_modules/@aws-sdk/client-gamelift/package.json').exists():raise ValueError('npm ci required')
    release(z,root,[root/'allocator.mjs',root/'config.mjs',root/'rtcUsage.mjs',root/'package.json',*(root/'node_modules').rglob('*')])
for item in sorted(out.glob('*.zip')):
    print(item.name,item.stat().st_size,sha256(item.read_bytes()).hexdigest())

