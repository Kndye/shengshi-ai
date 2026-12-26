"""Small, repeatable localhost smoke run. No student data or downloads."""
import argparse, concurrent.futures, json, time
from pathlib import Path
import requests


def request(method, url, **kwargs):
    # Use a separate client per request, including the two overlapping tasks.
    with requests.Session() as session:
        session.trust_env = False
        return session.request(method, url, **kwargs)


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--port',type=int,default=8001)
    ap.add_argument('--output',type=Path)
    ap.add_argument('--attention-runs',type=int,default=4,choices=range(1,6))
    args=ap.parse_args()
    url=f'http://127.0.0.1:{args.port}'
    out=[]
    def call(name,task,prompt='',file='',action=''):
        data={'lab_id':task,'text':prompt,'action':action}
        if task in ('detect','digits'):
            data={'task':task}
        files=None
        if file:
            image=request('GET', url+'/static/'+file,timeout=15)
            image.raise_for_status()
            files={'image':(file.split('/')[-1],image.content,image.headers['Content-Type'])}
        start=time.perf_counter()
        r=request('POST', url+('/api/infer' if 'task' in data else '/api/lab'),data=data,files=files,timeout=120)
        sec=round(time.perf_counter()-start,3)
        try:
            result=r.json()
        except ValueError:
            result={'message':r.text[:300]}
        trimmed={k:v for k,v in result.items() if len(str(v))<1100 and k!='lines'}
        row={'case':name,'task':task,'input':file or prompt,'sec':sec,'http':r.status_code,'response':trimmed}
        print(json.dumps(row,ensure_ascii=False),flush=True)
        out.append(row)
        return row
    h=request('GET', url+'/api/health',timeout=10).json()
    print(h['version'],h.get('ready_count'),h['language_model'],flush=True)
    prompt='通知：高一科技社的分享会由周三14:00改到周四15:30，地点从A302改为A203。报名截止时间仍是周二18:00。请只回答最终的活动日期、时间和教室，不要写旧安排。'
    call('notice','chat',prompt)
    call('math','chat','只回答一个数字：学校买了3盒笔，每盒12支，分给同学8支，剩下多少支？')
    for n in range(args.attention_runs):
        name='attention' if not n else f'attention-repeat-{n}'
        call(name,'chat','在 Transformer 自注意力中，某个词对三个词的注意力权重为0.2、0.3、0.5，它们的V分别为2、4、10。输出是多少？请给出算式并解释。不超过80字。')
    call('translation','translation','活动已从周三下午两点改到周四下午三点半，地点是A203，不是A302。',action='zh_en')
    call('summary','summary','高一科技社原定周三14:00在A302举行机器人分享会。因场地维修，活动改到周四15:30，在A203举行，原地点不再使用。报名截止时间不变，仍是周二18:00。请参加的同学自带笔记本电脑，学校不提供设备。')
    call('detect','detect',file='samples/street.jpg')
    call('digits','digits',file='samples/digit.jpg')
    for k in ['clean','medium','strong']:
        call('ocr-'+k,'ocr',file='courses/lesson-01/notice-'+k+'.png')
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        a=ex.submit(call,'busy-A','chat','请用两句话向高中生解释过拟合，并举一个生活中的例子。')
        time.sleep(.18)
        call('busy-B','digits',file='samples/digit.jpg')
        a.result()
    if args.output: args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__':main()
