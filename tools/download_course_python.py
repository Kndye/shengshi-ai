"""Vendor a pinned browser Python runtime and its verified teaching packages."""
import concurrent.futures
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'static/vendor/pyodide-0.27.7'
BASE = 'https://fastly.jsdelivr.net/pyodide/v0.27.7/full/'


def download(url, target, digest=None):
    if target.is_file() and (not digest or hashlib.sha256(target.read_bytes()).hexdigest() == digest):
        return
    if target.name=='pyodide.asm.wasm':url=url.replace('fastly.jsdelivr.net','gcore.jsdelivr.net')
    if target.name.startswith('scipy-'):url=url.replace('fastly.jsdelivr.net','testingcf.jsdelivr.net')
    chunks=[];total=0
    with urllib.request.urlopen(url, timeout=30) as response:
        while True:
            chunk=response.read(1024*1024)
            if not chunk:break
            chunks.append(chunk);total+=len(chunk)
            if total%(5*1024*1024)==0:print(target.name+' received '+str(total),flush=True)
    data=b''.join(chunks)
    if digest and hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Checksum mismatch: ' + target.name)
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(target.suffix + '.download')
    temporary.write_bytes(data); temporary.replace(target)
    print(target.name + ' ' + str(len(data)), flush=True)


def main():
    import tarfile
    DEST.mkdir(parents=True, exist_ok=True)
    download(BASE+'pyodide-lock.json',DEST/'pyodide-lock.json')
    lock=json.loads((DEST/'pyodide-lock.json').read_text(encoding='utf-8'))
    selected=set()
    def include(name):
        if name in selected:return
        selected.add(name)
        for dependency in lock['packages'][name]['depends']:include(dependency)
    for name in ['numpy','matplotlib','scikit-learn','pandas']:include(name)
    jobs=[(BASE+name,DEST/name,None) for name in ['pyodide.js','pyodide.mjs','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip']]
    for name in selected:
        p=lock['packages'][name];jobs.append((BASE+p['file_name'],DEST/p['file_name'],p['sha256']))
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda args:download(*args),jobs))
    katex = ROOT / 'static/vendor/katex-0.16.22'
    package_file = ROOT / '.build-cache/katex-0.16.22.tgz'
    download('https://registry.npmjs.org/katex/-/katex-0.16.22.tgz', package_file)
    with tarfile.open(package_file,'r:gz') as source:
        for member in source.getmembers():
            name=member.name.removeprefix('package/')
            if member.isfile() and (name in ['dist/katex.min.js','dist/katex.min.css'] or name.startswith('dist/fonts/')):
                target=katex/name.removeprefix('dist/')
                target.parent.mkdir(parents=True,exist_ok=True)
                target.write_bytes(source.extractfile(member).read())
            if name=='LICENSE':(ROOT/'static/vendor/katex-LICENSE').write_bytes(source.extractfile(member).read())
    download('https://raw.githubusercontent.com/pyodide/pyodide/0.27.7/LICENSE',ROOT/'static/vendor/pyodide-LICENSE')
    files={p.relative_to(ROOT/'static/vendor').as_posix():hashlib.sha256(p.read_bytes()).hexdigest()
           for directory in [DEST,katex] for p in directory.rglob('*') if p.is_file()}
    manifest={'pyodide':'0.27.7','katex':'0.16.22','packages':sorted(selected),'files':files,
              'bytes':sum((ROOT/'static/vendor'/name).stat().st_size for name in files)}
    (ROOT/'static/vendor/course-runtime-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
    print(json.dumps({'files':len(files),'bytes':manifest['bytes'],'packages':sorted(selected)}),flush=True)


if __name__ == '__main__':
    main()
