"""Small local Chinese keyword spotter; audio is streamed and kept in memory."""
from functools import lru_cache
import os

import numpy as np

from .catalog import CHECKPOINTS

MODEL = CHECKPOINTS / 'voice_commands'
MODEL_FILES = ['encoder-epoch-12-avg-2-chunk-16-left-64.int8.onnx',
               'decoder-epoch-12-avg-2-chunk-16-left-64.onnx',
               'joiner-epoch-12-avg-2-chunk-16-left-64.int8.onnx', 'tokens.txt', 'commands.txt']


@lru_cache(maxsize=1)
def spotter():
    import sherpa_onnx
    for name in MODEL_FILES:
        if not (MODEL / name).is_file():
            raise FileNotFoundError(name)
    # sherpa's native file loader cannot open Windows UTF-8 absolute paths.
    # launch.py anchors cwd at the app root, so model paths remain ASCII even
    # when the portable folder or its parents have Chinese names.
    def native_path(name):
        absolute = MODEL / name
        try:
            relative = os.path.relpath(absolute)
            if relative.isascii():
                return relative
        except ValueError:
            pass
        return str(absolute)
    return sherpa_onnx.KeywordSpotter(
        tokens=native_path('tokens.txt'), encoder=native_path(MODEL_FILES[0]),
        decoder=native_path(MODEL_FILES[1]), joiner=native_path(MODEL_FILES[2]),
        keywords_file=native_path('commands.txt'), num_threads=2,
        provider='cpu', num_trailing_blanks=2)


class VoiceSession:
    def __init__(self):
        self.model = spotter()
        self.stream = self.model.create_stream()
        self.samples = 0
        self.buffered_samples = 0
        self.quiet_frames = 0
        self.last_command = -10.

    def accept(self, pcm):
        if not isinstance(pcm, bytes) or not 320 <= len(pcm) <= 6400 or len(pcm) % 2:
            raise ValueError('声音帧格式无效，请重新开启麦克风。')
        values = np.frombuffer(pcm, dtype='<i2').astype(np.float32) / 32768.
        self.stream.accept_waveform(16000, values)
        self.samples += len(values)
        self.buffered_samples += len(values)
        self.quiet_frames = self.quiet_frames + 1 if float(np.mean(values * values)) < .000064 else 0
        commands = []
        while self.model.is_ready(self.stream):
            self.model.decode_stream(self.stream)
            word = self.model.get_result(self.stream)
            if word:
                self.model.reset_stream(self.stream)
                now = self.samples / 16000.
                if word in {'跳', '蹲'} and now - self.last_command >= .4:
                    self.last_command = now
                    commands.append({'type': 'command', 'command': 'jump' if word == '跳' else 'duck', 'text': word})
        # Bound feature history during long classroom sessions.
        if (self.buffered_samples >= 16000 * 30 and self.quiet_frames >= 5) or self.buffered_samples >= 16000 * 60:
            self.stream = self.model.create_stream()
            self.buffered_samples = 0
        return commands
