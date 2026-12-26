'use strict';
(async () => {
  const $ = id => document.getElementById(id), token = window.location.pathname.split('/').pop();
  let info, audioFile, recorder, url, cancelled = false;
  const show = text => { $('result').hidden = false; $('result').textContent = text; };
  const request = async (path, options) => { const response = await fetch(path, options); const result = await response.json(); if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : '请检查测试样本。'); return result; };
  window.addEventListener('pagehide', () => { cancelled = true; recorder?.close(); if (url) URL.revokeObjectURL(url); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelled = true; recorder?.close(); } });
  try {
    info = await request(`/api/workshop/share/${token}`);
    $('labels').textContent = `学会的类别：${info.labels.join('、')}`;
    const input = document.createElement(info.kind === 'sentiment' ? 'textarea' : 'input');
    input.id = 'sample'; input.setAttribute('aria-label', '新的测试样本');
    if (info.kind === 'sentiment') { input.rows = 4; input.placeholder = '输入一条新的句子…'; }
    else { input.type = 'file'; input.accept = ['image','detection'].includes(info.kind) ? 'image/*' : 'audio/*'; }
    $('input').append(input);
    if (info.kind === 'voice') {
      const record = document.createElement('button'); record.type = 'button'; record.className = 'secondary'; record.textContent = '录制 1.5 秒测试声音';
      record.addEventListener('click', async () => {
        cancelled = false; record.disabled = true; $('submit').disabled = true; record.textContent = '正在录音，请发声…';
        try { const pending = await window.WorkshopAudio.open(); if (cancelled) { pending.close(); return; } recorder = pending; audioFile = await recorder.record(); show('录音完成，可以开始测试。'); }
        catch (error) { show(error.message); } finally { recorder?.close(); recorder = null; record.disabled = false; $('submit').disabled = false; record.textContent = '录制 1.5 秒测试声音'; }
      }); $('input').append(record);
    }
    $('submit').disabled = false;
    $('form').addEventListener('submit', async event => {
      event.preventDefault(); $('submit').disabled = true;
      try {
        const form = new FormData();
        if (info.kind === 'sentiment') { if (!input.value.trim()) throw new Error('请先输入测试文本。'); form.append('text', input.value); }
        else {
          let file = input.files[0];
          if (file?.size > 8 * 1024 * 1024) throw new Error('测试样本不能超过 8 MB。');
          if (info.kind === 'voice') file = file ? await window.WorkshopAudio.convert(file) : audioFile;
          if (!file) throw new Error('请先上传或录制一个新样本。');
          form.append('sample', file, info.kind === 'voice' ? 'test.wav' : 'test.jpg');
        }
        show('模型正在判断…'); const result = await request(`/api/workshop/share/${token}/evaluate`, {method: 'POST', body: form});
        if(info.kind==='detection'){
          $('result').hidden=false;$('result').replaceChildren();const image=document.createElement('img');image.src=result.image;image.alt='目标检测结果';const text=document.createElement('p');text.textContent=result.objects.length?result.objects.map(o=>`${o.label} ${Math.round(o.score*100)}%`).join(' · '):'没有检测到超过阈值的目标。';$('result').append(image,text);
        }else show(`预测：${result.label}\n${result.score_type === 'softmax' ? '模型概率（未经校准）' : '旧版参考得分'}：${Math.round(result.confidence * 100)}%\n${result.score_note || ''}`);
      } catch (error) { show(error.message); } finally { $('submit').disabled = false; }
    });
  } catch (error) { $('labels').textContent = '模型暂时无法打开'; show(error.message); }
})();
