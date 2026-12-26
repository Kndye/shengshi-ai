import base64
import io
import os
import time
from collections import OrderedDict

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageDraw, ImageFont

from .catalog import CHECKPOINTS, COCO_ZH, ROOT, TASKS
from .doodle import doodle_labels, prepare_doodle

POSE_EDGES = [(0, 1), (0, 2), (1, 3), (2, 4), (5, 6), (5, 7), (7, 9), (6, 8), (8, 10),
              (5, 11), (6, 12), (11, 12), (11, 13), (13, 15), (12, 14), (14, 16)]
HAND_EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8),
              (0, 9), (9, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15), (15, 16),
              (0, 17), (17, 18), (18, 19), (19, 20), (5, 9), (9, 13), (13, 17)]
COLORS = ['#9574d4', '#54b7aa', '#e6b464', '#d486ab', '#81a6db', '#a7bb6e']

def probabilities(logits):
    values = np.asarray(logits, dtype=np.float64)
    values = np.exp(values - values.max())
    return values / values.sum()

def png_data(image):
    buffer = io.BytesIO()
    image.save(buffer, format='JPEG', quality=90)
    return 'data:image/jpeg;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')

def drawing_font(size=17):
    # Windows includes these fonts; DejaVu is a fallback for development elsewhere.
    for path in [ROOT / 'static' / 'font.ttf', 'C:/Windows/Fonts/msyh.ttc', 'C:/Windows/Fonts/simhei.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        try:
            return ImageFont.truetype(str(path), size)
        except OSError:
            continue
    return ImageFont.load_default()

def label(draw, xy, text, color='#9574d4', size=16):
    font = drawing_font(size)
    x, y = [max(0, int(v)) for v in xy]
    bounds = draw.textbbox((x + 6, y + 4), text, font=font)
    draw.rounded_rectangle((x, y, bounds[2] + 6, bounds[3] + 5), radius=4, fill=color)
    draw.text((x + 6, y + 4), text, font=font, fill='white')

def prepare_digit(image):
    gray = np.asarray(image.convert('L'))
    border = np.concatenate([gray[0], gray[-1], gray[:, 0], gray[:, -1]])
    if np.median(border) > 127:
        gray = 255 - gray
    _, mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
    if count <= 1:
        raise ValueError('还没有看到数字，请写一个清晰的 0–9 数字，或上传白纸黑字图片。')
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, w, h, area = stats[biggest]
    if area < 8 or max(w, h) < 5:
        raise ValueError('数字太小，请写大一些再试。')
    # Only one digit is supported. Ignore isolated dust, preserve the main glyph.
    crop = gray[y:y + h, x:x + w].copy()
    crop[labels[y:y + h, x:x + w] != biggest] = 0
    scale = 20 / max(w, h)
    crop = cv2.resize(crop, (max(1, round(w * scale)), max(1, round(h * scale))), interpolation=cv2.INTER_AREA)
    canvas = np.zeros((28, 28), np.float32)
    top, left = (28 - crop.shape[0]) // 2, (28 - crop.shape[1]) // 2
    canvas[top:top + crop.shape[0], left:left + crop.shape[1]] = crop / 255.
    moments = cv2.moments(canvas)
    if moments['m00']:
        dx = 13.5 - moments['m10'] / moments['m00']
        dy = 13.5 - moments['m01'] / moments['m00']
        canvas = cv2.warpAffine(canvas, np.float32([[1, 0, dx], [0, 1, dy]]), (28, 28))
    return canvas[None, None].astype(np.float32)

class Engine:
    def __init__(self):
        self.threads = max(1, min(4, (os.cpu_count() or 2) // 2))
        self.sessions = OrderedDict()
        self.face_detector = None

    def session(self, name):
        if name in self.sessions:
            self.sessions.move_to_end(name)
            return self.sessions[name]
        path = CHECKPOINTS / name
        if not path.is_file():
            raise FileNotFoundError(str(path))
        # LRU avoids retaining all six tasks' working memory at once.
        if len(self.sessions) >= 3:
            self.sessions.popitem(last=False)
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = self.threads
        opts.inter_op_num_threads = 1
        opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        opts.log_severity_level = 3
        session = ort.InferenceSession(str(path), sess_options=opts, providers=['CPUExecutionProvider'])
        self.sessions[name] = session
        return session

    def run(self, name, tensor):
        session = self.session(name)
        return session.run(None, {session.get_inputs()[0].name: np.ascontiguousarray(tensor, dtype=np.float32)})

    def detect(self, image, threshold, input_size=640):
        array = np.asarray(image)
        height, width = array.shape[:2]
        ratio = min(input_size / width, input_size / height)
        resized = cv2.resize(array, (round(width * ratio), round(height * ratio)))
        padded = np.full((input_size, input_size, 3), 114, np.uint8)
        padded[:resized.shape[0], :resized.shape[1]] = resized
        # This supplied detector includes decoding and NMS, but expects /255 input.
        dets, classes = self.run('cocodetect.onnx', padded.transpose(2, 0, 1)[None].astype(np.float32) / 255.)
        result = []
        for box, category in zip(dets[0], classes[0]):
            score = float(box[4])
            category = int(category)
            if score < threshold or not 0 <= category < len(COCO_ZH):
                continue
            coords = np.array(box[:4]) / ratio
            coords[0::2] = np.clip(coords[0::2], 0, width - 1)
            coords[1::2] = np.clip(coords[1::2], 0, height - 1)
            if coords[2] - coords[0] < 3 or coords[3] - coords[1] < 3:
                continue
            result.append({'box': coords.tolist(), 'label': COCO_ZH[category], 'class_id': category, 'score': score})
        return result[:40]

    def keypoints(self, image, box, model, padding=1.25):
        session = self.session(model)
        _, _, ih, iw = session.get_inputs()[0].shape
        x1, y1, x2, y2 = box
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        bw, bh = max(8., x2 - x1), max(8., y2 - y1)
        if bw / bh > iw / ih:
            bh = bw * ih / iw
        else:
            bw = bh * iw / ih
        bw, bh = bw * padding, bh * padding
        transform = np.array([[iw / bw, 0, (bw / 2 - cx) * iw / bw], [0, ih / bh, (bh / 2 - cy) * ih / bh]], dtype=np.float32)
        crop = cv2.warpAffine(np.asarray(image), transform, (iw, ih), borderValue=(0, 0, 0))
        normalized = (crop.astype(np.float32) - np.array([123.675, 116.28, 103.53], dtype=np.float32)) / np.array([58.395, 57.12, 57.375], dtype=np.float32)
        sx, sy = session.run(None, {session.get_inputs()[0].name: np.ascontiguousarray(normalized.transpose(2, 0, 1)[None])})
        px, py = np.argmax(sx[0], axis=1) / 2., np.argmax(sy[0], axis=1) / 2.
        confidence = np.minimum(sx[0].max(axis=1), sy[0].max(axis=1))
        points = np.column_stack([px * bw / iw + cx - bw / 2, py * bh / ih + cy - bh / 2, confidence])
        return points

    @staticmethod
    def draw_points(draw, points, edges, min_score=.25, color='#9271d1'):
        for a, b in edges:
            if a < len(points) and b < len(points) and min(points[a, 2], points[b, 2]) >= min_score:
                draw.line([tuple(points[a, :2]), tuple(points[b, :2])], fill=color, width=3)
        for i, (x, y, score) in enumerate(points):
            if score < min_score:
                continue
            radius = 2 if len(points) > 40 else 4
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=COLORS[(i // 4) % len(COLORS)], outline='white', width=1)

    @staticmethod
    def gesture_name(points):
        p = points[:, :2]
        def distance(a, b):
            return np.linalg.norm(p[a] - p[b])
        def extended(tip, pip, base):
            a, b = p[tip] - p[pip], p[base] - p[pip]
            cosine = np.dot(a, b) / max(1e-6, np.linalg.norm(a) * np.linalg.norm(b))
            return bool(cosine < -.35 and distance(tip, 0) > distance(pip, 0) * 1.1)
        fingers = [extended(8, 6, 5), extended(12, 10, 9), extended(16, 14, 13), extended(20, 18, 17)]
        thumb = distance(4, 17) > distance(3, 17) * 1.18 and distance(4, 5) > distance(3, 5) * 1.1
        if all(fingers):
            return '张开手掌' if thumb else '四指展开'
        if fingers == [True, True, False, False]:
            return '比耶 / V 手势'
        if fingers == [True, False, False, False]:
            return '食指指向'
        if not any(fingers):
            return '点赞' if thumb and p[4, 1] < p[3, 1] else ('拇指伸出' if thumb else '握拳')
        if sum(fingers) == 3:
            return '三指展开'
        return '其他手势'

    def infer(self, task, image, threshold=.35):
        started = time.perf_counter()
        result_image = image.copy()
        draw = ImageDraw.Draw(result_image)
        predictions, objects, message, point_count = [], [], '', 0
        if task == 'digits':
            tensor = prepare_digit(image)
            scores = probabilities(self.run('digits.onnx', tensor)[0][0])
            predictions = [{'label': str(i), 'score': float(scores[i])} for i in np.argsort(scores)[-5:][::-1]]
            message = '识别到的数字'
            label(draw, (12, 12), f"{predictions[0]['label']}  {predictions[0]['score']:.1%}", size=24)
        elif task == 'doodle':
            scores = self.run('doodle.onnx', prepare_doodle(image))[0][0]
            classes = doodle_labels()
            predictions = [{'label': classes[i]['zh'], 'label_en': classes[i]['en'], 'score': float(scores[i])}
                           for i in np.argsort(scores)[-5:][::-1]]
            message = '我猜你画的是' if predictions[0]['score'] >= .35 else '我还不太确定，也许是'
            label(draw, (12, 12), f"{predictions[0]['label']}  {predictions[0]['score']:.1%}", size=24)
        elif task == 'detect':
            objects = self.detect(image, threshold)
            for index, obj in enumerate(objects):
                box, color = obj['box'], COLORS[index % len(COLORS)]
                draw.rectangle(box, outline=color, width=max(2, image.width // 300))
                label(draw, (box[0], max(0, box[1] - 30)), f"{obj['label']} {obj['score']:.0%}", color, max(12, min(23, image.width // 35)))
            predictions = [{'label': f"{o['label']} #{i + 1}", 'score': o['score']} for i, o in enumerate(objects[:10])]
            message = f'发现 {len(objects)} 个目标' if objects else '未发现足够清晰的目标，可调低阈值或换一张图片。'
        elif task == 'pose':
            people = [o for o in self.detect(image, threshold) if o['class_id'] == 0][:6]
            for index, obj in enumerate(people):
                points = self.keypoints(image, obj['box'], 'body17.onnx')[:17]
                valid = int((points[:, 2] >= .25).sum())
                if valid < 5:
                    continue
                self.draw_points(draw, points, POSE_EDGES, color=COLORS[index % len(COLORS)])
                point_count += valid
                objects.append({'box': obj['box'], 'points': points.tolist()})
                predictions.append({'label': f'人物 {index + 1} · {valid} 个可见关键点', 'score': float(np.clip(np.mean(points[:, 2]), 0, 1))})
            message = f'捕捉到 {len(objects)} 个人物的姿态' if objects else '未找到清晰的人体，请让人物全身出现在画面中。'
        elif task == 'face':
            faces = self.face_boxes(image)
            for index, (x, y, w, h) in enumerate(sorted(faces, key=lambda b: b[2] * b[3], reverse=True)[:5]):
                box = [float(x), float(y), float(x + w), float(y + h)]
                points = self.keypoints(image, box, 'face106.onnx', padding=1.2)
                valid = int((points[:, 2] >= .25).sum())
                if valid < 20:
                    continue
                self.draw_points(draw, points, [], color=COLORS[index % len(COLORS)])
                draw.rectangle(box, outline='#b39ad5', width=2)
                point_count += valid
                objects.append({'box': box, 'points': points.tolist()})
                predictions.append({'label': f'面孔 {index + 1} · {valid} 个可见关键点', 'score': float(np.clip(np.mean(points[:, 2]), 0, 1))})
            message = f'发现 {len(objects)} 张面孔' if objects else '未找到清晰的正面人脸，请调整光线或换一张照片。'
        elif task == 'gesture':
            # The supplied hand model estimates a single hand crop, not full-frame hand detection.
            # The centered-hand capture guide keeps this assumption explicit to users.
            points = self.keypoints(image, [0, 0, image.width, image.height], 'hand21.onnx', padding=1.05)
            valid = int((points[:, 2] >= .3).sum())
            spread = np.ptp(points[:, :2], axis=0)
            if valid >= 15 and spread.min() > min(image.size) * .06:
                gesture = self.gesture_name(points)
                self.draw_points(draw, points, HAND_EDGES, min_score=.3)
                point_count = valid
                objects = [{'points': points.tolist()}]
                # Landmark scores are not a calibrated gesture-classifier probability.
                predictions = [{'label': f'{gesture} · 关键点质量', 'score': float(np.clip(np.mean(points[:, 2]), 0, 1))}]
                label(draw, (12, 12), gesture, size=20)
                message = gesture
            else:
                message = '未找到清晰的手，请将一只手放在画面中央并靠近镜头。'
        else:
            raise ValueError('未知的视觉任务。')
        elapsed = round((time.perf_counter() - started) * 1000)
        return {'task': task, 'task_name': TASKS[task]['name'], 'model': TASKS[task]['model'], 'device': 'CPU',
                'message': message, 'predictions': predictions, 'objects': objects, 'point_count': point_count,
                'elapsed_ms': elapsed, 'width': image.width, 'height': image.height, 'image': png_data(result_image),
                'note': '手势名称根据 21 个关键点的几何规则推断，分数表示关键点质量。' if task == 'gesture' else
                        ('可猜345类简笔画；分数是模型相对概率，未经校准，不等于实际正确率。复杂场景、照片或范围外的物品可能猜错。' if task == 'doodle' else
                        ('分数为关键点模型输出的平均质量，并非校准后的概率。' if task in {'face', 'pose'} else ''))}

    def face_boxes(self, image):
        if self.face_detector is None:
            cascade_path = ROOT / 'assets' / 'haarcascade_frontalface_default.xml'
            # OpenCV's Windows filename API can fail for Chinese folder names.
            # Read XML via Python's Unicode-aware API, then load from memory.
            storage = cv2.FileStorage(cascade_path.read_text(encoding='utf-8'), cv2.FILE_STORAGE_READ | cv2.FILE_STORAGE_MEMORY)
            detector = cv2.CascadeClassifier()
            try:
                loaded = detector.read(storage.getFirstTopLevelNode())
            finally:
                storage.release()
            if not loaded or detector.empty():
                raise ValueError('面部检测模型无法读取，请检查 assets 文件夹是否完整。')
            self.face_detector = detector
        gray = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2GRAY)
        faces = self.face_detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(50, 50))
        return sorted(faces, key=lambda b: b[2] * b[3], reverse=True)

    def track_face(self, image):
        from .meme import face_anchors
        started = time.perf_counter()
        faces = self.face_boxes(image)
        result = {'visible': False, 'face_count': len(faces)}
        if len(faces):
            x, y, w, h = faces[0]
            box = [float(x), float(y), float(x + w), float(y + h)]
            points = self.keypoints(image, box, 'face106.onnx', padding=1.2)
            anchors = face_anchors(points, box, image.size)
            if anchors:
                result.update(anchors, visible=True)
        result['elapsed_ms'] = round((time.perf_counter() - started) * 1000)
        return result

    def track_player(self, image, previous_x=None):
        """Small frames at a capped request rate; no annotation or JPEG response."""
        started = time.perf_counter()
        people = [obj for obj in self.detect(image, .4, input_size=320) if obj['class_id'] == 0]
        if not people:
            return {'visible': False, 'people_count': 0, 'elapsed_ms': round((time.perf_counter() - started) * 1000)}
        def area(person):
            x1, y1, x2, y2 = person['box']
            return (x2 - x1) * (y2 - y1)
        largest = max(people, key=area)
        # Prefer the previous player over a bystander. Do not switch to a tiny distant person.
        candidates = [p for p in people if area(p) >= area(largest) * .4]
        if previous_x is None:
            player = largest
        else:
            player = min(candidates, key=lambda p: abs((p['box'][0] + p['box'][2]) / (2 * image.width) - previous_x))
        box = player['box']
        return {'visible': True, 'center_x': (box[0] + box[2]) / (2 * image.width),
                'box': [box[0] / image.width, box[1] / image.height, box[2] / image.width, box[3] / image.height],
                'confidence': player['score'], 'people_count': len(people),
                'elapsed_ms': round((time.perf_counter() - started) * 1000)}
