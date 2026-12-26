"""One CPU training subprocess. Only local trusted model weights are loaded."""
import json
import os
import sys
from pathlib import Path


def report(event):
    print('ZHIJUE_EVENT ' + json.dumps(event,ensure_ascii=True,allow_nan=False),flush=True)


def main():
    job=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    (Path(job['output'])/'settings').mkdir(parents=True,exist_ok=True)
    os.environ.update(YOLO_CONFIG_DIR=str(Path(job['output'])/'settings'),YOLO_AUTOINSTALL='false',YOLO_OFFLINE='true',OMP_NUM_THREADS='4',MKL_NUM_THREADS='4')
    import torch
    torch.set_num_threads(4)
    from ultralytics import YOLO, settings
    import ultralytics.utils as utils
    import ultralytics.utils.torch_utils as torch_utils
    utils.NUM_THREADS=4;torch_utils.NUM_THREADS=4
    from ultralytics.models.yolo.detect import DetectionTrainer
    class ClassroomTrainer(DetectionTrainer):
        def read_results_csv(self):
            # Small epoch tables need no native dataframe runtime or CPU probing.
            import csv
            try:
                with self.csv.open(encoding='utf-8') as file:
                    rows=list(csv.DictReader(file))
                return {key:[float(row[key]) for row in rows] for key in rows[0]} if rows else {}
            except (OSError,ValueError):return {}
    # The annotation UI provides its own labels/fonts; training needs no network fonts.
    import ultralytics.data.utils as dataset_utils
    dataset_utils.check_font=lambda *args,**kwargs: None
    settings.update({'sync':False,'hub':False,'wandb':False,'mlflow':False,'clearml':False,'comet':False,'dvc':False,'neptune':False,'raytune':False,'tensorboard':False})
    model=YOLO(job['weights'],task='detect')
    params=job['settings']
    # Small classroom datasets need stable transfer learning. With batch 1/2,
    # updating the whole backbone immediately can destroy useful features.
    # Accumulate gradients, warm up AdamW without its high SGD bias warmup,
    # and keep the backbone (including its BN statistics) fixed for <=100 images.
    small_dataset=job.get('training_count',101)<=100
    strategy={'freeze':10 if small_dataset else None,'nbs':16,
              'warmup_epochs':3,'warmup_bias_lr':0.0}
    curve=[]
    def on_epoch(trainer):
        if any(point['epoch']==trainer.epoch+1 for point in curve):
            return  # final best-weight validation emits this callback again
        import math
        metrics=trainer.metrics
        def number(key):
            value=float(metrics.get(key,0))
            return value if math.isfinite(value) else 0.
        loss=float(trainer.tloss.detach().sum().cpu())
        point={'epoch':trainer.epoch+1,'loss':loss if math.isfinite(loss) else 0.,
               'validation_loss':sum(number('val/'+key) for key in ['box_loss','cls_loss','dfl_loss']),
               'map50':number('metrics/mAP50(B)'),'map50_95':number('metrics/mAP50-95(B)'),
               'precision':number('metrics/precision(B)'),'recall':number('metrics/recall(B)')}
        curve.append(point); report({'type':'detection_epoch','point':point,'epochs':params['epochs']})
    model.add_callback('on_fit_epoch_end',on_epoch)
    result=model.train(trainer=ClassroomTrainer,data=job['data'],device='cpu',epochs=params['epochs'],batch=params['batch_size'],imgsz=params['image_size'],
                      optimizer='AdamW',lr0=params['learning_rate'],lrf=.1,**strategy,workers=0,cache=False,amp=False,
                      project=job['output'],name='run',exist_ok=True,plots=False,verbose=False,save=True,save_period=-1,
                      val=True,patience=0,seed=42,deterministic=True,mosaic=0,mixup=0,copy_paste=0,close_mosaic=0,
                      degrees=0,translate=.1,scale=.25,fliplr=.5,pretrained=True)
    best=Path(job['output'])/'run/weights/best.pt'
    # Static ONNX inference keeps classroom testing independent of PyTorch.
    report({'type':'detection_export','message':'正在生成 ONNX 检测模型…'})
    trained=YOLO(str(best))
    trained.model.names=dict(enumerate(job['labels']))
    trained.save(str(best))
    exported=trained.export(format='onnx',imgsz=params['image_size'],opset=17,simplify=False,dynamic=False,device='cpu',half=False)
    metrics={key:float(value) for key,value in result.results_dict.items() if key.startswith('metrics/')}
    payload={'curve':curve,'metrics':metrics,'weights':str(best),'onnx':str(exported),
             'training_strategy':{'version':2,'frozen_backbone_layers':strategy['freeze'] or 0,
                                  'effective_batch_size':strategy['nbs'],'warmup_epochs':strategy['warmup_epochs']}}
    Path(job['output'],'result.json').write_text(json.dumps(payload,allow_nan=False),encoding='utf-8')
    report({'type':'detection_done'})


if __name__=='__main__':
    try: main()
    except Exception as error:
        report({'type':'error','message':str(error)[:400]})
        raise
