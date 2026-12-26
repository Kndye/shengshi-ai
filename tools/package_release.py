"""Sync reviewed website files, refresh the manifest, then make a relocatable ZIP."""
import hashlib
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'dist' / '知觉AI便携版'

def main():
    if not (DEST / 'runtime' / 'python.exe').is_file():
        raise SystemExit('Build the portable runtime first with prepare_portable.py')
    if (DEST / 'data').exists():
        raise SystemExit('Portable folder contains business data. Preserve it outside the release folder before packaging.')
    # Sync the full runtime dependency closure for newly added export libraries.
    from prepare_portable import runtime_dependencies
    dependencies = runtime_dependencies()
    site_packages = DEST / 'runtime' / 'Lib' / 'site-packages'
    for distribution in dependencies.values():
        for entry in distribution.files or []:
            if '..' in entry.parts or '__pycache__' in entry.parts or entry.suffix == '.pyc':
                continue
            # torch imports torch.testing during normal autograd initialization.
            excluded = {'tests', 'test', 'benchmarks'} if entry.parts[0] in {'torch','numpy'} else {'tests', 'test', 'testing', 'benchmarks'}
            if any(part.lower() in excluded for part in entry.parts[1:-1]) and entry.as_posix()!='numpy/_core/tests/_natype.py':
                continue
            source = Path(distribution.locate_file(entry))
            if not source.is_file():
                continue
            target = site_packages / Path(entry)
            if target.is_file() and target.stat().st_size == source.stat().st_size and target.stat().st_mtime_ns == source.stat().st_mtime_ns:
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
    for folder in ['app', 'static', 'assets']:
        for source in (ROOT / folder).rglob('*'):
            if not source.is_file() or '__pycache__' in source.parts or source.suffix == '.pyc':
                continue
            target = DEST / source.relative_to(ROOT)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
    # Remove only known artifacts of the retired classifier from the generated release.
    # Source checkpoints and user datasets are preserved.
    retired = ['app/labels.py', 'checkpoints/classify.onnx', 'checkpoints/classify_config.json',
               'checkpoints/classify_preprocessor.json', 'checkpoints/classify_README.md',
               'static/samples/cat.jpg', 'static/samples/dog.jpg']
    retired += ['app/pose_workshop.py', 'app/pose_workshop_api.py', 'static/pose-live.js', 'static/pose-workshop.js', 'static/pose-workshop.css', 'static/pose-share.html', 'static/pose-share.js']
    for name in retired:
        target = (DEST / name).resolve()
        if not target.is_relative_to(DEST.resolve()):
            raise RuntimeError('Retired artifact path escaped the release folder')
        if target.is_file():
            target.unlink()
    for name in ['digits_training.json', '模型说明.md', 'qwen2.5-1.5b-instruct-q4_k_m.gguf', 'workshop_mobilenet_features.onnx',
                 'workshop_dinov2_features.onnx', 'workshop_dinov2_source.json', 'workshop_dinov2_README.md',
                 'doodle.onnx', 'doodle_labels.json', 'doodle_source.json', 'doodle_LICENSE.txt', 'doodle_README.md']:
        shutil.copy2(ROOT / 'checkpoints' / name, DEST / 'checkpoints' / name)
    shutil.copytree(ROOT / 'checkpoints' / 'voice_commands', DEST / 'checkpoints' / 'voice_commands', dirs_exist_ok=True)
    shutil.copytree(ROOT / 'checkpoints' / 'voice_assistant', DEST / 'checkpoints' / 'voice_assistant', dirs_exist_ok=True)
    shutil.copytree(ROOT / 'checkpoints' / 'speaker', DEST / 'checkpoints' / 'speaker', dirs_exist_ok=True)
    shutil.copytree(ROOT / 'checkpoints' / 'workshop_yolo11n', DEST / 'checkpoints' / 'workshop_yolo11n', dirs_exist_ok=True)
    for name in ['launch.py', '启动网站.cmd', '使用说明.md', 'requirements.txt', 'THIRD_PARTY.md']:
        shutil.copy2(ROOT / name, DEST / name)
        if name.endswith('.cmd'):
            target = DEST / name
            target.write_bytes(target.read_bytes().replace(b'\r\n', b'\n').replace(b'\n', b'\r\n'))
    shutil.copytree(ROOT / 'checkpoints' / 'workshop_bge_small_zh', DEST / 'checkpoints' / 'workshop_bge_small_zh', dirs_exist_ok=True)
    shutil.copy2(ROOT / 'tools' / 'verify_portable.py', DEST / 'tools' / 'verify_portable.py')
    shutil.copy2(ROOT / '验收记录.md', DEST / '验收记录.md')
    manifest_path = DEST / 'manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    manifest['dependencies'] = {name: dist.version for name, dist in sorted(dependencies.items())}
    manifest['business_data_included'] = False
    manifest['files'] = {}
    for path in sorted(DEST.rglob('*')):
        if path.is_file() and path != manifest_path and '__pycache__' not in path.parts and path.suffix != '.pyc' and path.relative_to(DEST).parts[0] != 'data':
            manifest['files'][path.relative_to(DEST).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    archive = ROOT / 'dist' / '知觉AI便携版-Windows64.zip'
    print('Compressing portable ZIP...', flush=True)
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zipped:
        for name in [*manifest['files'], 'manifest.json']:
            zipped.write(DEST / name, (Path(DEST.name) / name).as_posix())
    folder_bytes = sum((DEST / name).stat().st_size for name in manifest['files'])
    print(json.dumps({'folder_mb': round(folder_bytes / 1024 ** 2, 1), 'zip_mb': round(archive.stat().st_size / 1024 ** 2, 1),
                      'zip': str(archive), 'files': len(manifest['files'])}, ensure_ascii=True), flush=True)

if __name__ == '__main__':
    main()
