"""Build a Windows x64 portable folder using the official CPython embeddable runtime.

Run this in .venv. Copies the installed runtime dependency closure, never a venv.
"""
import hashlib
import importlib.metadata as metadata
import json
import shutil
import sys
import urllib.request
import zipfile
from pathlib import Path

from packaging.requirements import Requirement
from packaging.utils import canonicalize_name

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'dist' / '知觉AI便携版'
RUNTIME_URL = 'https://www.python.org/ftp/python/3.10.11/python-3.10.11-embed-amd64.zip'

def runtime_dependencies():
    requested = [line.strip() for line in (ROOT / 'requirements.txt').read_text().splitlines()
                 if line.strip() and not line.startswith(('#', '--'))]
    queue = [Requirement(line).name for line in requested]
    visited = {}
    while queue:
        name = canonicalize_name(queue.pop())
        if name in visited:
            continue
        distribution = metadata.distribution(name)
        visited[name] = distribution
        for raw in distribution.requires or []:
            req = Requirement(raw)
            if req.marker is None or req.marker.evaluate({'extra': ''}):
                queue.append(req.name)
    return visited

def main():
    if sys.version_info[:2] != (3, 10):
        raise SystemExit('Build with Python 3.10 to match the embedded runtime and native wheels.')
    if DEST.exists():
        raise SystemExit(f'Output already exists: {DEST}. Use a fresh output folder to avoid stale files.')
    cache = ROOT / '.build-cache'
    cache.mkdir(exist_ok=True)
    archive = cache / 'python-3.10.11-embed-amd64.zip'
    if not archive.is_file():
        print('Downloading official CPython embedded runtime...', flush=True)
        urllib.request.urlretrieve(RUNTIME_URL, archive)
    if not zipfile.is_zipfile(archive):
        raise SystemExit('Invalid embedded Python archive.')
    DEST.mkdir(parents=True)
    runtime = DEST / 'runtime'
    with zipfile.ZipFile(archive) as zipped:
        zipped.extractall(runtime)
    (runtime / 'python310._pth').write_text('python310.zip\n.\nLib/site-packages\n..\nimport site\n', encoding='utf-8')
    site_packages = runtime / 'Lib' / 'site-packages'
    site_packages.mkdir(parents=True)
    distributions = runtime_dependencies()
    count = 0
    for name, dist in sorted(distributions.items()):
        for entry in dist.files or []:
            if '..' in entry.parts or '__pycache__' in entry.parts or entry.suffix == '.pyc':
                continue
            excluded = {'tests', 'test', 'benchmarks'} if entry.parts[0] in {'torch','numpy'} else {'tests', 'test', 'testing', 'benchmarks'}
            if any(part.lower() in excluded for part in entry.parts[1:-1]) and entry.as_posix()!='numpy/_core/tests/_natype.py':
                continue
            source = Path(dist.locate_file(entry))
            if not source.is_file():
                continue
            target = site_packages / Path(entry)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
            count += 1
    # App-local VC runtime DLLs allow ONNX Runtime to load without a system install.
    dll_names = ['msvcp140.dll', 'msvcp140_1.dll', 'msvcp140_2.dll', 'msvcp140_atomic_wait.dll',
                 'msvcp140_codecvt_ids.dll', 'vcruntime140.dll', 'vcruntime140_1.dll', 'concrt140.dll']
    for name in dll_names:
        source = Path('C:/Windows/System32') / name
        if source.is_file():
            shutil.copy2(source, runtime / name)
    for folder in ['app', 'static', 'assets']:
        shutil.copytree(ROOT / folder, DEST / folder, ignore=shutil.ignore_patterns('__pycache__', '*.pyc', 'cat.jpg', 'dog.jpg'))
    checkpoints = DEST / 'checkpoints'
    checkpoints.mkdir()
    from app.catalog import TASKS
    model_names = sorted({file for value in TASKS.values() for file in value['files'] if '..' not in file})
    model_names += ['digits_training.json', '模型说明.md', 'qwen2.5-1.5b-instruct-q4_k_m.gguf', 'workshop_mobilenet_features.onnx',
                    'workshop_dinov2_features.onnx', 'workshop_dinov2_source.json', 'workshop_dinov2_README.md',
                    'doodle_source.json', 'doodle_LICENSE.txt', 'doodle_README.md']
    for name in model_names:
        source = ROOT / 'checkpoints' / name
        if source.is_file():
            (checkpoints / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, checkpoints / name)
        elif name.endswith(('.onnx', 'config.json')):
            raise SystemExit(f'Missing required model: {name}')
    shutil.copytree(ROOT / 'checkpoints' / 'workshop_bge_small_zh', checkpoints / 'workshop_bge_small_zh')
    shutil.copytree(ROOT / 'checkpoints' / 'voice_commands', DEST / 'checkpoints' / 'voice_commands', dirs_exist_ok=True)
    shutil.copytree(ROOT / 'checkpoints' / 'voice_assistant', DEST / 'checkpoints' / 'voice_assistant', dirs_exist_ok=True)
    shutil.copytree(ROOT / 'checkpoints' / 'speaker', checkpoints / 'speaker', dirs_exist_ok=True)
    shutil.copytree(ROOT / 'checkpoints' / 'workshop_yolo11n', DEST / 'checkpoints' / 'workshop_yolo11n', dirs_exist_ok=True)
    for name in ['launch.py', '启动网站.cmd', '使用说明.md', 'requirements.txt', 'THIRD_PARTY.md']:
        shutil.copy2(ROOT / name, DEST / name)
        if name.endswith('.cmd'):
            target = DEST / name
            target.write_bytes(target.read_bytes().replace(b'\r\n', b'\n').replace(b'\n', b'\r\n'))
    (DEST / 'tools').mkdir()
    shutil.copy2(ROOT / 'tools' / 'verify_portable.py', DEST / 'tools' / 'verify_portable.py')
    manifest = {'python': '3.10.11 embedded x64', 'runtime_source': RUNTIME_URL, 'business_data_included': False,
                'runtime_zip_sha256': hashlib.sha256(archive.read_bytes()).hexdigest(),
                'dependencies': {name: dist.version for name, dist in sorted(distributions.items())},
                'files': {}}
    for path in sorted(DEST.rglob('*')):
        if path.is_file():
            manifest['files'][path.relative_to(DEST).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    (DEST / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    total = sum(p.stat().st_size for p in DEST.rglob('*') if p.is_file())
    print(f'Built {DEST}\n{len(distributions)} runtime packages, {count} dependency files, {total / 1024**2:.1f} MB', flush=True)

if __name__ == '__main__':
    # Running tools/foo.py otherwise places tools/, rather than the project, on sys.path.
    sys.path.insert(0, str(ROOT))
    main()
