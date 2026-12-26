"""Lazy CPU runtime for the local Qwen GGUF model."""
import os
import re
from .catalog import CHECKPOINTS

MODEL_NAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf'
MODEL_PATH = CHECKPOINTS / MODEL_NAME
MODEL_LABEL = 'Qwen2.5-1.5B · Q4_K_M · CPU'
_model = None
_load_error = None

def model_available():
    return MODEL_PATH.is_file()

def _get_model():
    global _model, _load_error
    if _model is not None: return _model
    if _load_error is not None: return None
    try:
        from llama_cpp import Llama
        _model = Llama(model_path=str(MODEL_PATH), n_ctx=2048,
                       n_threads=min(4, os.cpu_count() or 4), n_batch=128,
                       n_gpu_layers=0, verbose=False)
    except Exception as exc:
        _load_error = str(exc); return None
    return _model

def chat_messages(model, prompt, system, history, max_tokens):
    """Keep complete recent turns within this CPU model's context window."""
    messages = [{'role': 'system', 'content': system}, *history, {'role': 'user', 'content': prompt}]
    budget = model.n_ctx() - max_tokens - 48
    def cost():
        return sum(len(model.tokenize(item['content'].encode('utf-8'), add_bos=False)) + 12 for item in messages)
    while len(messages) > 2 and cost() > budget:
        del messages[1:3]
    if cost() > budget:
        raise ValueError('这条消息太长，请缩短后再发送。')
    return messages


def generate(prompt, system='你是一个友善、准确、简洁的中文助手。', max_tokens=180, temperature=.65, history=None, grammar=None, require_complete=False):
    model = _get_model()
    if model is None: return None
    messages = (chat_messages(model, prompt, system, history, max_tokens) if history is not None else
                [{'role':'system','content':system},{'role':'user','content':prompt}])
    try:
        options = {}
        if grammar is not None:
            from llama_cpp import LlamaGrammar
            options['grammar'] = LlamaGrammar.from_string(grammar, verbose=False)
        result = model.create_chat_completion(
            messages=messages,
            max_tokens=max_tokens, temperature=temperature, top_p=.9, repeat_penalty=1.08, **options)
        choice = result['choices'][0]
        if require_complete and choice.get('finish_reason') == 'length':
            return None
        return choice['message']['content'].strip()
    except Exception as exc:
        global _load_error
        _load_error = str(exc); return None

def status():
    return {'available': model_available(), 'loaded': _model is not None,
            'name': MODEL_NAME, 'label': MODEL_LABEL, 'error': _load_error}

def clean_lines(text):
    if not text: return []
    lines = []
    for raw in text.replace('\r','').split('\n'):
        line = raw.strip().strip('"“”*`')
        line = re.sub(r'^(?:第?[一二三四1-4]句?\s*[:：、.．-]?|[1-4]\s*[:：、.．-])', '', line).strip()
        if line and len(line) >= 4 and not line.startswith(('《','标题','诗名','作者','说明','注：','备注')):
            lines.append(line)
    if len(lines) < 4:
        for part in re.split(r'[。！？!?；;]', text):
            part = part.strip(' "“”*`')
            if len(part) >= 4 and part not in lines: lines.append(part)
    # A small model may repeat a line or include a wrapped duplicate. Keep
    # unique lines only; callers can safely fall back to their local corpus.
    unique = []
    for line in lines:
        if line not in unique and line.replace('，', '').replace('。', '') not in {x.replace('，', '').replace('。', '') for x in unique}:
            unique.append(line)
    return unique[:4]
