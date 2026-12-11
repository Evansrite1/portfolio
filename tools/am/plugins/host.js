/* Audio by Evans Large: plugin host.

   Every effect is a plugin: a small object put in AM.FX under a short type name. To add a new one, make a file in
   /tools/am/plugins/, call AM.registerPlugin('myfx', def) and add a <script> line for it in the studio page.

   def = {
     name: 'My effect',                         shown in the Add plugin menu and on the plugin card
     params: [ AM.pluginKit.P(key, label, min, max, step, default, unit, extra) ],
                                                every param becomes a slider; extra.options turns it into named steps
     create(ctx, params) -> {                   called for live playback and for offline export (ctx can be either)
       input, output,                           AudioNodes; the host connects them in the chain
       set(params),                             called whenever a value changes (keep it cheap)
       dispose(),                               disconnect and stop everything
       meter()                                  optional, a number shown by some plugins (gain reduction)
     },
     ui(body, api) -> { update(fx) }            optional extra controls under the sliders (a curve, a button)
                                                api = { fx, target, engine, set(paramsPatch), toast(text) }
   }

   Plugins that need sample by sample code run it in an AudioWorklet. Put the processor source in a string and call
   AM.registerWorklet('am-name', code). The host loads all of them into every audio context (live and export), and
   AM.pluginKit.worklet() passes the sound through untouched until the code is ready. */
window.AM = window.AM || {};
(function () {
  'use strict';
  var AM = window.AM;
  AM.FX = AM.FX || {};

  /* in-place radix-2 complex FFT, shared by the main thread and by worklet code (it is copied as text) */
  function amFFT(re, im, inverse) {
    var n = re.length, i, j, k, len, half, step, a, wr, wi, cr, ci, tr, ti, ur, ui2;
    for (i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { tr = re[i]; re[i] = re[j]; re[j] = tr; ti = im[i]; im[i] = im[j]; im[j] = ti; }
    }
    for (len = 2; len <= n; len <<= 1) {
      half = len >> 1; a = (inverse ? 2 : -2) * Math.PI / len; step = { r: Math.cos(a), i: Math.sin(a) };
      for (i = 0; i < n; i += len) {
        wr = 1; wi = 0;
        for (k = 0; k < half; k++) {
          ur = re[i + k]; ui2 = im[i + k];
          cr = re[i + k + half] * wr - im[i + k + half] * wi; ci = re[i + k + half] * wi + im[i + k + half] * wr;
          re[i + k] = ur + cr; im[i + k] = ui2 + ci; re[i + k + half] = ur - cr; im[i + k + half] = ui2 - ci;
          tr = wr * step.r - wi * step.i; wi = wr * step.i + wi * step.r; wr = tr;
        }
      }
    }
    if (inverse) for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  /* square root Hann window, used for analysis and synthesis so analysis times synthesis is a Hann window, which adds to a flat 2 at 4x overlap */
  function amSqrtHann(n) { var w = new Float32Array(n); for (var i = 0; i < n; i++) w[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); return w; }

  var worklets = [];
  var ready = typeof WeakMap === 'function' ? new WeakMap() : null;
  AM.registerWorklet = function (name, code) { worklets.push({ name: name, code: code }); };
  AM.registerPlugin = function (type, def) {
    if (!type || !def || typeof def.create !== 'function') throw new Error('A plugin needs a type and a create function');
    def.params = def.params || [];
    AM.FX[type] = def;
    return def;
  };
  /* loads every worklet plugin into a context once; resolves true when they can be used */
  AM.prepareContext = function (ctx) {
    if (!ctx || !ctx.audioWorklet || typeof AudioWorkletNode !== 'function' || !worklets.length || !ready) return Promise.resolve(false);
    var p = ready.get(ctx);
    if (p) return p;
    var src = [amFFT.toString(), amSqrtHann.toString()].concat(worklets.map(function (w) { return w.code; })).join('\n;\n');
    var url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    p = ctx.audioWorklet.addModule(url).then(function () { p.done = true; return true; }, function (e) { if (typeof console !== 'undefined') console.warn('Worklet plugins could not load', e); return false; });
    p.then(function () { URL.revokeObjectURL(url); });
    ready.set(ctx, p);
    return p;
  };
  function isReady(ctx) { var p = ready && ready.get(ctx); return !!(p && p.done); }

  function stereoIn(ctx) {
    var g = ctx.createGain();
    try { g.channelCount = 2; g.channelCountMode = 'explicit'; g.channelInterpretation = 'speakers'; } catch (e) { /* older engines */ }
    return g;
  }
  function smooth(ctx, param, v, live) {
    v = +v; if (!param || !isFinite(v)) return;
    if (live) { try { param.setTargetAtTime(v, ctx.currentTime, 0.012); return; } catch (e) { /* fall through */ } }
    try { param.value = v; } catch (e) { /* read only */ }
  }
  function off() { for (var i = 0; i < arguments.length; i++) { var n = arguments[i]; if (n) { try { n.disconnect(); } catch (e) { /* not connected */ } } } }

  /* input -> worklet node -> output; until the code is loaded, input -> output so nothing goes silent */
  function worklet(ctx, name, params, toMsg) {
    var input = stereoIn(ctx), output = ctx.createGain(), node = null, last = params, dead = false;
    input.connect(output);
    function make() {
      if (dead || node) return;
      try {
        node = new AudioWorkletNode(ctx, name, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' });
        node.port.postMessage(toMsg(last));
        off(input); input.connect(node); node.connect(output);
      } catch (e) { node = null; }
    }
    if (isReady(ctx)) make(); else AM.prepareContext(ctx).then(function (ok) { if (ok) make(); });
    return {
      input: input, output: output,
      set: function (p) { last = p; if (node) node.port.postMessage(toMsg(p)); },
      port: function () { return node && node.port; },
      dispose: function () { dead = true; off(input, output, node); }
    };
  }

  AM.pluginKit = {
    P: function (key, label, min, max, step, def, unit, extra) { var o = { key: key, label: label, min: min, max: max, step: step, def: def, unit: unit || '' }; if (extra) for (var k in extra) o[k] = extra[k]; return o; },
    stereoIn: stereoIn, smooth: smooth, off: off, worklet: worklet, fft: amFFT, sqrtHann: amSqrtHann,
    defaults: function (type, p) { var d = AM.FX[type], o = {}; if (d) d.params.forEach(function (x) { o[x.key] = x.def; }); if (p) for (var k in p) o[k] = p[k]; return o; }
  };
})();
