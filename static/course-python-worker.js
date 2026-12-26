/* Dedicated browser Python: terminate this worker to interrupt any program. */
'use strict';
let python=null,namespace=null,requestId=null,initializing=false;
const BASE='/static/vendor/pyodide-0.27.7/';
const send=(type,data={})=>self.postMessage({type,id:requestId,...data});
let outputSize=0;
function emit(type,text){if(initializing)return;text=String(text);if(outputSize>160000)return;outputSize+=text.length;if(outputSize>160000){send('stream',{name:'stderr',text:'输出过长，后续内容已截断。\n'});return;}send('stream',{name:type,text:text+'\n'});}
async function initialize(packages=[]){
  if(python)return;
  initializing=true;
  try{
    send('loading',{message:'正在从本站加载Python运行环境…首次约需数十秒。'});
    if(typeof loadPyodide==='undefined')importScripts(BASE+'pyodide.js');
    // Browser package loading stays on this website. Unsupported imports do not
    // trigger package downloads from public CDNs or execute code on the server.
    if(typeof location!=='undefined'&&typeof fetch==='function'){
      const original=fetch.bind(self);
      self.fetch=(input,options)=>{const url=new URL(typeof input==='object'&&'url' in input?input.url:String(input),location.href);
        if(url.origin!==location.origin||!url.pathname.startsWith(BASE))throw Error('本课只从本站加载课程运行资源。');
        return original(input,options);};
    }
    python=await loadPyodide({indexURL:typeof COURSE_TEST_INDEX==='undefined'?BASE:COURSE_TEST_INDEX,
      stdout:text=>emit('stdout',text),stderr:text=>emit('stderr',text)});
    send('loading',{message:'正在加载NumPy、绘图与机器学习工具，文件全部来自本站…'});
    await python.loadPackage(['numpy','matplotlib','scikit-learn']);
    if(packages.includes('pandas')){send('loading',{message:'正在从本站加载pandas表格工具…'});await python.loadPackage(['pandas']);}
    python.setStdout({batched:text=>emit('stdout',text)});
    python.setStderr({batched:text=>emit('stderr',text)});
    python.globals.set('__course_plot',data=>send('image',{data:String(data)}));
    await python.runPythonAsync(`import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as _course_plt
import io as _course_io, base64 as _course_base64
def _course_show(*args, **kwargs):
    for number in _course_plt.get_fignums()[:6]:
        figure = _course_plt.figure(number)
        buffer = _course_io.BytesIO()
        figure.savefig(buffer, format='png', dpi=110, bbox_inches='tight')
        __course_plot(_course_base64.b64encode(buffer.getvalue()).decode('ascii'))
    _course_plt.close('all')
_course_plt.show = _course_show
`);
    namespace=python.runPython("{'__name__': '__main__'}");
    send('ready',{version:python.version});
  }catch(error){python=null;namespace=null;throw error;}
  finally{initializing=false;}
}
self.onmessage=async event=>{
  const message=event.data;if(initializing)return;
  requestId=message.id;outputSize=0;
  try{
    await initialize(Array.isArray(message.packages)?message.packages.filter(name=>name==='pandas'):[]);
    if(message.type==='init')return;
    if(message.type!=='run')return;
    if(typeof message.code!=='string'||message.code.length>100000)throw Error('代码格最多100000个字符。');
    const result=await python.runPythonAsync(message.code,{globals:namespace});
    if(result!==undefined&&result!==null){
      const repr=python.globals.get('repr');
      try{emit('stdout',repr(result));}finally{repr.destroy?.();result.destroy?.();}
    }
    await python.runPythonAsync('_course_show()');
    send('complete');
  }catch(error){
    const text=String(error.message||error);send('error',{message:text});
    if(python){try{python.runPython("_course_plt.close('all')");}catch{}}
  }
};
