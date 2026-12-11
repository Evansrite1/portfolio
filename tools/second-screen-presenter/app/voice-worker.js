/* Speech to text for the Presenter (saying a passage and listening to the message).
   Whisper tiny runs on this computer with ONNX Runtime Web; nothing is sent anywhere. It skips word timings, which the Presenter
   does not need, so each answer comes back sooner, and it can load the model ahead of time ("warm"). */
import { pipeline, env } from '/tools/vendor/transformers/transformers.min.js';

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = '/tools/vendor/whisper/';
env.useBrowserCache = true;
env.backends.onnx.wasm.wasmPaths = '/tools/vendor/transformers/';
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, self.navigator.hardwareConcurrency || 2) : 1;

let asr = null, loading = null;
const send = (type, data) => self.postMessage({ type, data });
function load() {
  if (asr) return Promise.resolve(asr);
  if (!loading) loading = pipeline('automatic-speech-recognition', 'tiny', { dtype: 'q8', device: 'wasm', progress_callback: (p) => send('load', p) })
    .then((p) => { asr = p; return p; })
    .catch((e) => { loading = null; throw e; });
  return loading;
}

self.onmessage = async (e) => {
  const m = e.data || {};
  try {
    if (m.type === 'warm') { await load(); send('ready', null); return; }
    if (m.type !== 'run') return;
    await load();
    send('listening', null);
    const long = m.audio && m.audio.length > 16000 * 28;
    const out = await asr(m.audio, Object.assign({ task: 'transcribe', language: m.language || null, return_timestamps: false }, long ? { chunk_length_s: 30, stride_length_s: 5 } : {}));
    send('done', Array.isArray(out) ? { text: out.map((x) => x.text).join(' ') } : out);
  } catch (err) {
    send('error', String((err && err.message) || err));
  }
};
