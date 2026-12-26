"""Run with the copied portable runtime from any working directory."""
import base64
import json
import os
import sys
from pathlib import Path

from PIL import Image

def main():
    from app.catalog import ROOT, catalog
    os.chdir(ROOT)
    from app.inference import Engine
    assert all(task['ready'] for task in catalog() if task.get('implemented',True))
    assert all(str(ROOT) in path for path in sys.path), 'Runtime leaks a system Python path'
    engine = Engine()
    summary = []
    for task, filename in [('detect', 'street.jpg'), ('pose', 'street.jpg'),
                           ('gesture', 'hand.jpg'), ('face', 'face.jpg'), ('digits', 'digit.jpg')]:
        image = Image.open(ROOT / 'static' / 'samples' / filename).convert('RGB')
        result = engine.infer(task, image)
        assert result['predictions'], task
        if task in {'pose', 'face', 'gesture'}:
            assert result['objects'], task
        if task == 'digits':
            assert result['predictions'][0]['label'] == '7'
        summary.append({'task': task, 'elapsed_ms': result['elapsed_ms'], 'point_count': result['point_count']})
    tracked=engine.track_player(Image.open(ROOT/'static/samples/street.jpg').convert('RGB'))
    assert tracked['visible']
    assert 0 <= tracked['center_x'] <= 1
    summary.append({'task':'surf','elapsed_ms':tracked['elapsed_ms']})
    tracked_face=engine.track_face(Image.open(ROOT/'static/samples/face.jpg').convert('RGB'))
    assert tracked_face['visible'] and tracked_face['left_eye'][0] < tracked_face['right_eye'][0]
    summary.append({'task':'meme','elapsed_ms':tracked_face['elapsed_ms']})
    from app.voice_commands import VoiceSession
    voice=VoiceSession()
    assert voice.accept(bytes(3200)) == []
    summary.append({'task':'voice_dino','device':'CPU','offline':True})
    from app.speaker import extractor, speech_audio
    import numpy as np
    assert extractor().dim == 192
    try:
        speech_audio(np.zeros(32000, dtype=np.float32))
        raise AssertionError('Silence must not produce a voiceprint')
    except ValueError:
        pass
    summary.append({'task':'speaker','device':'CPU','embedding_dim':192,'offline':True})
    from app.labs import ocr, poetry
    ocr_result = ocr(Image.open(ROOT / 'static' / 'samples' / 'street.jpg').convert('RGB'))
    assert 'lines' in ocr_result and all(isinstance(line['box'], list) for line in ocr_result['lines'])
    assert poetry('春天')['lines']
    summary.extend([{'task': 'ocr', 'line_count': ocr_result['count']}, {'task': 'poetry'}])
    from app.llm import generate, model_available
    assert model_available()
    answer = generate('请用一句话介绍春天。', max_tokens=40)
    assert answer
    summary.append({'task': 'qwen', 'chars': len(answer)})
    print(json.dumps({'status': 'ok', 'root': str(ROOT), 'python': sys.version.split()[0], 'tasks': summary}, ensure_ascii=True), flush=True)

if __name__ == '__main__':
    main()
