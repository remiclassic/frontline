"""Build local, reproducible, tested community releases. Never uploads files."""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse, hashlib, subprocess, tarfile, gzip, zipfile, io, json

root = Path(__file__).resolve().parents[1]
def run(*args, cwd=root):
    return subprocess.run(['node', *args], cwd=cwd, check=True, capture_output=True, text=True, encoding='utf8').stdout

def sha(data):
    return hashlib.sha256(data).hexdigest()

def build(output):
    output.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(prefix='frontline-release-') as work:
        base=Path(work)
        release=base/'release'
        run('server/community/package.mjs', str(release))
        config=base/'config'
        run('server/community/enroll.mjs',str(config),'test-host','wss://games.example.org/community','https://example.org/community-directory','https://frontlineascendant.com')
        files={p.relative_to(release).as_posix():p.read_bytes() for p in release.rglob('*') if p.is_file()}
        assert not any(s in name for s in ['enroll','Directory','operator.key','central.json','index.mjs','cloudflare','.test.','rtc','campaigns.json','.map'] for name in files)
        assert set(files)=={'SHA256SUMS'}|{line[66:] for line in files['SHA256SUMS'].decode().splitlines()}
        for line in files['SHA256SUMS'].decode().splitlines():
            assert sha(files[line[66:]])==line[:64]
        hashes=[]
        for target in ('windows','linux','docker'):
            archive=base/('frontline-community-'+target+('.zip' if target=='windows' else '.tar.gz'))
            dest=base/target
            if target=='windows':
                with zipfile.ZipFile(archive,'w') as package:
                    for key,data in sorted(files.items()):
                        package.writestr(zipfile.ZipInfo(key),data,compress_type=zipfile.ZIP_DEFLATED)
                with zipfile.ZipFile(archive) as package:
                    package.extractall(dest)
            else:
                with archive.open('wb') as out,gzip.GzipFile(filename='',fileobj=out,mode='wb',mtime=0) as gz,tarfile.open(fileobj=gz,mode='w') as package:
                    for key,data in sorted(files.items()):
                        info=tarfile.TarInfo(key)
                        info.size=len(data)
                        info.mode=0o755 if key=='start.sh' else 0o644
                        package.addfile(info,io.BytesIO(data))
                with tarfile.open(archive) as package:
                    package.extractall(dest,filter='data')
            assert all((dest/name).read_bytes()==data for name,data in files.items())
            status=json.loads(run('community/host.mjs','--check',str(config/'host.json'),cwd=dest))
            assert status['event']=='configuration-ok' and 'frost' in status['maps']
            hashes.append(sha(archive.read_bytes())+'  '+archive.name)
            print(target,'verified',len(files),'files and',len(status['maps']),'maps')
        for archive in base.glob('frontline-community-*'):
            (output/archive.name).write_bytes(archive.read_bytes())
        (output/'SHA256SUMS').write_bytes(('\n'.join(hashes)+'\n').encode())
        (output/'README.md').write_bytes(files['README.md'])

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=root/'tmp/community-downloads')
    try:
        build(parser.parse_args().output)
    except subprocess.CalledProcessError as e:
        print(e.stderr[:1200])
        raise
