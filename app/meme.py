"""Landmark anchors for local, single-person camera stickers (LaPa 106 layout)."""
import math

import numpy as np


def face_anchors(points, box, size):
    points = np.asarray(points, dtype=float)
    if points.shape != (106, 3) or not np.isfinite(points).all():
        return None
    # LaPa: eye contours 66..73 and 75..82; pupil points are excluded.
    groups = [list(range(66, 74)), list(range(75, 83)), list(range(84, 104))]
    centers = []
    for indices in groups:
        selected = points[indices]
        selected = selected[selected[:, 2] >= .25]
        if len(selected) < len(indices) // 2:
            return None
        centers.append(selected[:, :2].mean(axis=0))
    left, right = sorted(centers[:2], key=lambda p: p[0])
    mouth = centers[2]
    width, height = size
    eye_distance = float(np.linalg.norm(right - left))
    x1, y1, x2, y2 = box
    if not (eye_distance >= (x2 - x1) * .15 and eye_distance <= (x2 - x1) * .9):
        return None
    if any(not (0 <= p[0] < width and 0 <= p[1] < height) for p in [left, right, mouth]):
        return None
    angle = math.atan2(right[1] - left[1], right[0] - left[0])
    if abs(angle) > math.pi / 3:
        return None
    normalize = lambda p: [float(p[0] / width), float(p[1] / height)]
    return {'left_eye': normalize(left), 'right_eye': normalize(right), 'mouth': normalize(mouth),
            'box': [float(x1 / width), float(y1 / height), float(x2 / width), float(y2 / height)]}
