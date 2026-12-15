"""Make a portable source snapshot with working Git metadata and an independent bundle."""
from pathlib import Path
import subprocess, tempfile, zipfile

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'

def command(*args, cwd=root):
    return subprocess.check_output(args, cwd=cwd, text=True).strip()

def pack():
    # Build in a disposable clone so the archive contains only committed project files.
    head = command('git','rev-parse','HEAD')
    with tempfile.TemporaryDirectory(dir=dist) as temporary:
        tmp = Path(temporary)
        repo = tmp / 'WindValley'
        command('git','clone','--quiet','--no-local','--no-hardlinks','--single-branch',str(root),str(repo))
        command('git','remote','remove','origin',cwd=repo)
        command('git','bundle','create',str(tmp/'history.bundle'),'--all',cwd=repo)
        command('git','bundle','verify',str(tmp/'history.bundle'),cwd=repo)
        assert command('git','rev-parse','HEAD',cwd=repo)==head
        with zipfile.ZipFile(tmp/'WindValley.zip','w',zipfile.ZIP_DEFLATED,compresslevel=7) as arc:
            for f in sorted(repo.rglob('*')):
                if not f.is_file():continue
                name = f.relative_to(tmp).as_posix()
                if '/.git/hooks/' in name or '/.git/logs/' in name or '/.git/refs/remotes/' in name:continue
                arc.write(f,name)
            arc.write(tmp/'history.bundle','history.bundle')
            arc.write(dist/'index.html','WindValley/dist/index.html')
            arc.write(dist/'guide.html','WindValley/dist/guide.html')
            arc.write(dist/'valley.jpg','WindValley/dist/valley.jpg')
        with zipfile.ZipFile(tmp/'WindValley.zip') as arc:
            assert arc.testzip() is None
            arc.extractall(tmp/'check')
        check = tmp/'check'/'WindValley'
        command('git','fsck','--full',cwd=check)
        assert command('git','rev-parse','HEAD',cwd=check)==head
        assert not command('git','status','--porcelain',cwd=check)
        command('git','clone','--quiet',str(tmp/'check'/'history.bundle'),str(tmp/'recovered'))
        assert command('git','rev-parse','HEAD',cwd=tmp/'recovered')==head
        (tmp/'WindValley.zip').replace(dist/'WindValley.zip')
        print('Verified working copy and history bundle',head)

if __name__=='__main__':
    dirty=command('git','status','--short')
    if dirty:
        raise SystemExit('Source changes are still present. Commit the milestone before making a tagged release.\n'+dirty)
    subprocess.run(['npm','run','build'],check=True,cwd=root)
    pack()
