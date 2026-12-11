/* Worker for the video editor: measures clips and finds beats away from the page, so editing stays smooth.
   It sits in this folder so the offline cache of the editor also covers it. */
import { analyzeVideo, analyzeBeats } from '/tools/ve/analyze.js';

self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'video') {
      const r = await analyzeVideo(m.file, (p) => self.postMessage(Object.assign({ id: m.id }, p)));
      self.postMessage({ id: m.id, type: 'done', result: r });
    } else if (m.type === 'beats') {
      self.postMessage({ id: m.id, type: 'done', result: analyzeBeats(m.samples, m.sr) });
    }
  } catch (err) {
    self.postMessage({ id: m.id, type: 'error', error: String((err && err.message) || err) });
  }
};
