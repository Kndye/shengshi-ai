'use strict';
// PCM is shared by sample collection, preview and the student's game model.
window.WorkshopAudio = (() => {
  function wav(samples, rate) {
    const count = Math.floor(samples.length * 16000 / rate);
    if (count < 3200 || count > 80000) throw new Error('请使用 0.2–5 秒的声音片段。');
    const buffer = new ArrayBuffer(44 + count * 2), view = new DataView(buffer);
    const word = (offset, text) => Array.from(text).forEach((letter, i) => view.setUint8(offset + i, letter.charCodeAt(0)));
    word(0, 'RIFF'); view.setUint32(4, 36 + count * 2, true); word(8, 'WAVE'); word(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true);
    view.setUint16(34, 16, true); word(36, 'data'); view.setUint32(40, count * 2, true);
    for (let i = 0; i < count; i++) {
      const position = i * rate / 16000, left = Math.floor(position), amount = position - left;
      const value = samples[left] * (1 - amount) + (samples[Math.min(left + 1, samples.length - 1)] || 0) * amount;
      view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, value)) * 32767, true);
    }
    return new Blob([buffer], {type: 'audio/wav'});
  }
  function audioContext() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw new Error('当前浏览器不支持声音采集，请使用新版 Edge 或 Chrome。');
    return new Context();
  }
  async function convert(file) {
    if (file.size > 8 * 1024 * 1024) throw new Error('每个声音文件不能超过 8 MB。');
    const context = audioContext();
    try {
      const decoded = await context.decodeAudioData(await file.arrayBuffer());
      if (decoded.duration > 5 || decoded.duration < .2) throw new Error('请选择 0.2–5 秒的声音片段。');
      const samples = new Float32Array(decoded.length);
      for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
        const values = decoded.getChannelData(channel);
        for (let i = 0; i < samples.length; i++) samples[i] += values[i] / decoded.numberOfChannels;
      }
      return wav(samples, decoded.sampleRate);
    } finally { await context.close(); }
  }
  async function open() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('无法开启麦克风，请在本机地址或 HTTPS 页面中使用。');
    const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false}, video: false});
    let context, processor, source, gain, pending = null, closed = false;
    try {
      context = audioContext(); await context.resume();
      source = context.createMediaStreamSource(stream);
      processor = context.createScriptProcessor(2048, 1, 1); gain = context.createGain(); gain.gain.value = 0;
      source.connect(processor); processor.connect(gain); gain.connect(context.destination);
      processor.onaudioprocess = event => {
        if (!pending) return;
        const samples = event.inputBuffer.getChannelData(0).slice();
        pending.chunks.push(samples); pending.count += samples.length;
        if (pending.count >= pending.target) {
          const request = pending; pending = null; clearTimeout(request.timer);
          const all = new Float32Array(request.target); let offset = 0;
          for (const part of request.chunks) { const chunk = part.subarray(0, all.length - offset); all.set(chunk, offset); offset += chunk.length; if (offset >= all.length) break; }
          request.resolve(wav(all, context.sampleRate));
        }
      };
      return {
        record(duration = 1500) {
          if (closed || pending) return Promise.reject(new Error('录音正在使用中或已关闭。'));
          return new Promise((resolve, reject) => {
            pending = {chunks: [], count: 0, target: Math.floor(context.sampleRate * duration / 1000), resolve, reject,
              timer: setTimeout(() => { if (pending) { pending = null; reject(new Error('没有收到麦克风声音，请检查设备后重试。')); } }, duration + 6000)};
          });
        },
        close() {
          if (closed) return; closed = true;
          if (pending) { clearTimeout(pending.timer); pending.reject(new Error('录音已停止。')); pending = null; }
          processor.disconnect(); source.disconnect(); gain.disconnect(); stream.getTracks().forEach(track => track.stop());
          context.close().catch(() => {});
        }
      };
    } catch (error) {
      stream.getTracks().forEach(track => track.stop()); if (context) context.close().catch(() => {}); throw error;
    }
  }
  return {open, convert};
})();
