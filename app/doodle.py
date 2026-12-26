"""DoodleNet input preparation and local class names."""
import json
from functools import lru_cache

import cv2
import numpy as np
from PIL import Image

from .catalog import CHECKPOINTS


@lru_cache(maxsize=1)
def doodle_labels():
    labels = json.loads((CHECKPOINTS / 'doodle_labels.json').read_text(encoding='utf-8'))
    if len(labels) != 345:
        raise ValueError('涂鸦类别文件不完整，请重新复制 checkpoints 文件夹。')
    return labels


def prepare_doodle(image):
    # Transparent PNGs use white paper, matching the canvas and model's sketches.
    if image.mode in ('RGBA', 'LA') or 'transparency' in image.info:
        rgba = image.convert('RGBA')
        paper = Image.new('RGBA', rgba.size, 'white')
        image = Image.alpha_composite(paper, rgba).convert('RGB')
    gray = np.asarray(image.convert('L'))
    border = np.concatenate([gray[0], gray[-1], gray[:, 0], gray[:, -1]])
    ink = 255 - gray if np.median(border) > 127 else gray.copy()
    mask = ink > 45
    ys, xs = np.where(mask)
    if len(xs) < 12 or (xs.max() - xs.min() < 3 and ys.max() - ys.min() < 3):
        raise ValueError('画板还是空的，先画一个简单物品再试试。')
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = ink[y0:y1, x0:x1]
    height, width = crop.shape
    side = max(height, width)
    margin = max(1, round(side * .04))
    square = np.zeros((side + 2 * margin, side + 2 * margin), dtype=np.uint8)
    top, left = (len(square) - height) // 2, (len(square) - width) // 2
    square[top:top + height, left:left + width] = crop
    # Bilinear preserves QuickDraw stroke contrast; area averaging blurs it away.
    resized = cv2.resize(square, (28, 28), interpolation=cv2.INTER_LINEAR)
    return (resized.astype(np.float32) / 255)[None, None]
