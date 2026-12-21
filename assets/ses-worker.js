// Ses → yazı: Whisper modelini tarayıcıda (WebGPU veya WASM) çalıştıran işçi.
// Model dosyaları ilk kullanımda Hugging Face'ten indirilir ve tarayıcı önbelleğinde saklanır.
import { pipeline, env, WhisperTextStreamer } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

env.allowLocalModels = false;
env.useBrowserCache = true;

let asr = null, asrKey = '';

async function getAsr(model, device) {
  const key = model + '|' + device;
  if (asr && asrKey === key) return asr;
  if (asr && asr.dispose) { try { await asr.dispose(); } catch (e) { /* yok say */ } }
  asr = null;
  let dtype = 'q8';
  if (device === 'webgpu') {
    let f16 = false;
    try { const a = await navigator.gpu.requestAdapter(); f16 = !!(a && a.features.has('shader-f16')); } catch (e) { /* yok say */ }
    dtype = { encoder_model: f16 ? 'fp16' : 'fp32', decoder_model_merged: 'q4' };
  }
  asr = await pipeline('automatic-speech-recognition', model, {
    device, dtype,
    progress_callback: p => self.postMessage({ type: 'progress', p }),
  });
  asrKey = key;
  return asr;
}

self.onmessage = async ({ data }) => {
  if (data.type !== 'run') return;
  const { audio, model, lang, timestamps } = data;
  let device = data.device;
  try {
    let t;
    try { t = await getAsr(model, device); }
    catch (e) {
      if (device !== 'webgpu') throw e;
      self.postMessage({ type: 'info', msg: 'WebGPU başlatılamadı, WASM ile devam ediliyor…' });
      device = 'wasm'; t = await getAsr(model, device);
    }
    self.postMessage({ type: 'ready', device });
    let streamer = null;
    try {
      const fe = t.processor.feature_extractor.config;
      streamer = new WhisperTextStreamer(t.tokenizer, {
        time_precision: fe.chunk_length / t.model.config.max_source_positions,
        skip_prompt: true,
        callback_function: txt => self.postMessage({ type: 'partial', text: txt }),
      });
    } catch (e) { streamer = null; }
    const opts = { task: 'transcribe', chunk_length_s: 30, stride_length_s: 5, return_timestamps: !!timestamps };
    if (lang) opts.language = lang;
    if (streamer) opts.streamer = streamer;
    const out = await t(audio, opts);
    self.postMessage({ type: 'done', text: out.text, chunks: out.chunks || null, device });
  } catch (e) {
    self.postMessage({ type: 'error', msg: (e && e.message) || String(e) });
  }
};
