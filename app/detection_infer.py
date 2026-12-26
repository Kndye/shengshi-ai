"""Standalone YOLO11 ONNX preprocessing and class-aware NMS, CPU only."""
import numpy as np
from PIL import Image, ImageOps


def image_input(image, size):
    image = ImageOps.exif_transpose(image).convert('RGB')
    width, height = image.size
    scale = min(size / width, size / height)
    resized = image.resize((max(1,round(width*scale)),max(1,round(height*scale))),Image.Resampling.BILINEAR)
    left, top = (size-resized.width)//2, (size-resized.height)//2
    padded = Image.new('RGB',(size,size),(114,114,114)); padded.paste(resized,(left,top))
    return np.asarray(padded,dtype=np.float32).transpose(2,0,1)[None]/255, image, (scale,left,top)


def decode(output, labels, image_size, transform, threshold=.25, iou=.45):
    scale, left, top = transform
    width,height = image_size
    rows = np.asarray(output)[0].T
    scores = rows[:,4:4+len(labels)]
    classes = scores.argmax(1); confidence=scores.max(1)
    indices = np.flatnonzero(confidence>=threshold)
    indices = indices[np.argsort(-confidence[indices])[:1000]]
    xywh = rows[indices,:4]
    boxes=np.column_stack(((xywh[:,0]-xywh[:,2]/2-left)/scale,(xywh[:,1]-xywh[:,3]/2-top)/scale,
                           (xywh[:,0]+xywh[:,2]/2-left)/scale,(xywh[:,1]+xywh[:,3]/2-top)/scale))
    boxes[:,[0,2]]=np.clip(boxes[:,[0,2]],0,width); boxes[:,[1,3]]=np.clip(boxes[:,[1,3]],0,height)
    result=[]
    while len(indices) and len(result)<100:
        index=int(indices[0]); box=boxes[0]; cls=int(classes[index])
        if box[2]>box[0] and box[3]>box[1]:
            result.append({'label':labels[cls],'class_index':cls,'score':float(confidence[index]),
                           'box':[round(float(v),2) for v in box]})
        if len(indices)==1: break
        other=boxes[1:]; intersection=np.maximum(0,np.minimum(box[2:],other[:,2:])-np.maximum(box[:2],other[:,:2])).prod(1)
        area=np.maximum(0,box[2:]-box[:2]).prod(); other_area=np.maximum(0,other[:,2:]-other[:,:2]).prod(1)
        overlap=intersection/np.maximum(area+other_area-intersection,1e-9)
        keep=(classes[indices[1:]]!=cls)|(overlap<=iou)
        indices=indices[1:][keep]; boxes=other[keep]
    return result
