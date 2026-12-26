"""Offline BGE tokenizer and CPU sentence features; also usable in exports."""
from functools import lru_cache
from pathlib import Path

import numpy as np

MAX_LENGTH = 512
SCALE = 5.0


def model_directory():
    return Path(__file__).resolve().parents[1] / 'checkpoints' / 'workshop_bge_small_zh'


@lru_cache(maxsize=2)
def bge_tokenizer(folder):
    from tokenizers import Tokenizer
    path = Path(folder) / 'tokenizer.json'
    if not path.is_file():
        raise ValueError('缺少 BGE 中文分词文件，请完整复制新版 checkpoints 文件夹。')
    tokenizer = Tokenizer.from_file(str(path))
    tokenizer.enable_truncation(max_length=MAX_LENGTH)
    tokenizer.enable_padding(pad_id=0, pad_token='[PAD]')
    return tokenizer


def bge_inputs(texts, folder=None):
    folder = Path(folder) if folder is not None else model_directory()
    encoded = bge_tokenizer(str(folder.resolve())).encode_batch(texts)
    return {'input_ids': np.array([item.ids for item in encoded], dtype=np.int64),
            'attention_mask': np.array([item.attention_mask for item in encoded], dtype=np.int64),
            'token_type_ids': np.array([item.type_ids for item in encoded], dtype=np.int64)}


@lru_cache(maxsize=1)
def bge_session():
    import onnxruntime as ort
    path = model_directory() / 'model.onnx'
    if not path.is_file():
        raise ValueError('缺少 BGE 中文文本模型，请完整复制新版 checkpoints 文件夹。')
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    options.inter_op_num_threads = 1
    return ort.InferenceSession(str(path), options, providers=['CPUExecutionProvider'])


def bge_feature(text):
    hidden = bge_session().run(['last_hidden_state'], bge_inputs([text]))[0]
    vector = hidden[0, 0]  # BGE v1.5 uses CLS pooling without a retrieval instruction.
    return (vector / max(float(np.linalg.norm(vector)), 1e-8) * SCALE).astype(np.float32)
