"""Create & verify an offline source archive with branch history. No UE install required."""
import hashlib
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
TAGS = ('web-before-ue5', 'valley-phase1')


def git(*args, at=ROOT):
    return subprocess.check_output(['git', *args], cwd=at, text=True, encoding='utf-8').strip()


def check_sources(repo):
    folder = repo/'UE5'
    lines = (folder/'SourceArt/SHA256SUMS').read_text(encoding='utf-8').splitlines()
    for line in lines:
        expected, path = line.split('  ', 1)
        if hashlib.sha256((folder/path).read_bytes()).hexdigest() != expected:
            raise RuntimeError(f'Corrupt source asset: {path}')
    print('Verified', len(lines), 'sources in', repo.name)


def package():
    if git('status','--porcelain') or git('branch','--show-current') != 'main':
        raise SystemExit('Save work in Git first. Package from a clean main checkout.')
    head = git('rev-parse','HEAD')
    target = ROOT/'dist'
    target.mkdir(exist_ok=True)
    archive = target/f'ValleyOfBlossoms-{head[:10]}.zip'
    if archive.exists():
        raise SystemExit('Archive already exists. Retaining '+str(archive))
    with tempfile.TemporaryDirectory(dir=target) as tmp:
        area = Path(tmp)
        bundle = area/'history.bundle'
        package_file = area/'work.zip'
        git('bundle','create',str(bundle),'HEAD','refs/heads/main','--tags')
        git('bundle','verify',str(bundle))
        git('archive','--format=zip','--prefix=WindValley/','-o',str(package_file),head)
        guide = f"""风与远方 · 樱花山谷 · UE 5.5 源工程
版本 {head}

阅读 WindValley/UE5/README.md。这个包需要在本机编译并由编辑器创建地图。
如需继续开发，请在这里打开终端，恢复到新的目录并保留历史。

git clone --branch main history.bundle WindValley-restored
cd WindValley-restored
git status --short --branch
git log -5 --oneline

克隆后 origin 指向本地包。检查远端地址及身份，确认后再连接自己的 GitHub 仓库。
git remote set-url origin https://github.com/lichenyyy/The-Wind-and-Distant-Places.git

已在开发中的项目请直接从原工作区继续，请勿覆盖。
"""
        with zipfile.ZipFile(package_file,'a') as z:
            z.write(bundle,'history.bundle',compress_type=zipfile.ZIP_STORED)
            z.writestr('RESTORE.txt',guide.encode('utf-8-sig'))
        extracted = area/'unpacked'
        with zipfile.ZipFile(package_file) as z:
            if z.testzip() is not None:
                raise RuntimeError('ZIP integrity failure')
            z.extractall(extracted)
        check_sources(extracted/'WindValley')
        restored = area/'restored'
        git('clone','--quiet','--branch','main',str(extracted/'history.bundle'),str(restored))
        git('fsck','--full',at=restored)
        if git('rev-parse','HEAD',at=restored) != head or git('status','--porcelain',at=restored):
            raise RuntimeError('Git recovery mismatch')
        for tag in TAGS:
            ref = f'refs/tags/{tag}'
            if git('rev-parse',ref,at=restored) != git('rev-parse',ref):
                raise RuntimeError('Tag mismatch '+tag)
            git('merge-base','--is-ancestor',tag,head,at=restored)
        check_sources(restored)
        print('Recovered',head,'with',git('rev-list','--count','HEAD',at=restored),'commits')
        package_file.rename(archive)
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        archive.with_suffix('.sha256').write_text(digest+'  '+archive.name+'\n',encoding='ascii')
        print(archive.name,archive.stat().st_size,digest)


if __name__ == '__main__':
    package()
