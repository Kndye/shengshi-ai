"""Fetch the official CPU int8 export; retain provenance, never bundle test audio."""
import hashlib
import json
import tarfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'checkpoints/voice_assistant'
URL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2'

def main():
    DEST.mkdir(parents=True, exist_ok=True)
    archive = ROOT / '.build-cache/sensevoice-int8.tar.bz2'
    metadata = requests.get('https://api.github.com/repos/k2-fsa/sherpa-onnx/releases/assets/288366523', timeout=30).json()
    if not archive.exists():
        # Short range requests can be resumed on unreliable school connections.
        response = requests.get(metadata['url']+'?download=1&nonce='+str(time.time()),
                                headers={'Accept':'application/octet-stream'},
                                allow_redirects=False, timeout=30)
        response.raise_for_status()
        download = response.headers['location']
        folder = ROOT / '.build-cache/sensevoice-parts'
        folder.mkdir(exist_ok=True)
        size, step = metadata['size'], 2*1024*1024
        def part(start):
            end = min(size, start+step)-1
            target = folder / str(start)
            if target.exists() and target.stat().st_size == end-start+1:
                return
            for attempt in range(8):
                try:
                    value = requests.get(download, headers={'Range':f'bytes={start}-{end}'}, timeout=(15, 25))
                    value.raise_for_status()
                    assert value.status_code == 206 and len(value.content) == end-start+1
                    target.write_bytes(value.content)
                    print('Downloaded segment', start, flush=True)
                    return
                except (requests.RequestException, AssertionError):
                    if attempt == 7:
                        raise
                    time.sleep(1)
        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(part, range(0,size,step)))
        with archive.with_suffix('.part').open('wb') as out:
            for start in range(0,size,step):
                out.write((folder/str(start)).read_bytes())
        archive.with_suffix('.part').replace(archive)
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    assert archive.stat().st_size == metadata['size']
    if metadata.get('digest'):
        assert metadata['digest'] == 'sha256:' + digest
    files = {}
    with tarfile.open(archive) as source:
        for member in source.getmembers():
            name = Path(member.name).name
            if not member.isfile() or name not in {'model.int8.onnx', 'tokens.txt', 'README.md', 'LICENSE'}:
                continue
            data = source.extractfile(member).read()
            (DEST / name).write_bytes(data)
            files[name] = {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
    for name, url in {
        'upstream-README.md': 'https://modelscope.cn/models/iic/SenseVoiceSmall/resolve/master/README.md',
        'LICENSE.txt': 'https://raw.githubusercontent.com/FunAudioLLM/SenseVoice/main/LICENSE',
        'Apache-2.0.txt': 'https://www.apache.org/licenses/LICENSE-2.0.txt',
    }.items():
        response = requests.get(url, timeout=45)
        response.raise_for_status()
        (DEST / name).write_bytes(response.content)
        files[name] = {'url': url, 'sha256': hashlib.sha256(response.content).hexdigest()}
    assert (DEST/'model.int8.onnx').is_file() and (DEST/'tokens.txt').is_file()
    (DEST/'source.json').write_text(json.dumps({'model':'SenseVoiceSmall int8', 'upstream':'https://modelscope.cn/models/iic/SenseVoiceSmall', 'export_url':URL, 'archive_sha256':digest, 'files':files, 'license':'Apache-2.0', 'cpu_only':True},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(files,ensure_ascii=False),flush=True)

if __name__ == '__main__': main()
