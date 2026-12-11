/* Motion and the Instagram enquiry for the concept sites. Behaviour is picked by classes on <body>. */
(() => {
  const B = document.body, C = window.CFG || {}, has = c => B.classList.contains(c);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover)').matches;
  document.documentElement.classList.add('js');

  /* extra motion layer (wow.js): the intro cover goes up now so the page never flashes before it */
  (() => {
    const base = (document.currentScript && document.currentScript.src || '../_lib/site.js').replace(/site\.js.*$/, '');
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'wow.css?v=1'; document.head.appendChild(l);
    let seen = true; try { const k = 'wow-intro-' + (C.handle || location.pathname); seen = !!sessionStorage.getItem(k); sessionStorage.setItem(k, '1') } catch (_) { }
    if (!reduce && !seen && window.gsap) {
      const cv = document.createElement('div'); cv.className = 'wow-intro'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;inset:0;z-index:9999;background:var(--acc)'; B.appendChild(cv);
      gsap.globalTimeline.pause();
      setTimeout(() => { if (document.body.contains(cv) && cv.style.cssText) { cv.remove(); gsap.globalTimeline.resume() } }, 4000);
    }
    const s = document.createElement('script'); s.src = base + 'wow.js?v=1'; s.defer = true;
    addEventListener('DOMContentLoaded', () => document.body.appendChild(s)); if (document.readyState !== 'loading') document.body.appendChild(s);
  })();

  /* ---------- enquiry: builds a message and opens the business's Instagram DMs ---------- */
  const root = document.getElementById('enqRoot');
  const st = { svc: (C.svcs || [])[0] || 'An appointment', q2: '', day: '', note: '' };
  const days = (() => { const o = [], d = new Date(); for (let i = 1; o.length < 8; i++) { const x = new Date(d); x.setDate(d.getDate() + i); o.push(x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })) } return o.concat(['Flexible']) })();
  const msg = () => `Hi ${C.name}, I'd like to ask about ${st.svc.toLowerCase()}.` + (st.q2 ? `\n${C.q2[0]} ${st.q2}.` : '') + (st.day ? `\nBest day for me: ${st.day}.` : '') + (st.note ? `\n${st.note}` : '') + `\nIs that available?`;
  const chips = (key, list) => list.map(v => `<button type="button" class="chip${st[key] === v ? ' on' : ''}" data-k="${key}" data-v="${v.replace(/"/g, '&quot;')}">${v}</button>`).join('');
  function draw() {
    if (!root) return;
    root.innerHTML = `<div class="q"><h4>What are you after?</h4><div class="chips">${chips('svc', C.svcs || [])}</div></div>
<div class="q"><h4>${C.q2[0]}</h4><div class="chips">${chips('q2', C.q2[1])}</div></div>
<div class="q"><h4>Which day suits you?</h4><div class="chips">${chips('day', days)}</div></div>
<div class="q"><h4>Anything else?</h4><textarea placeholder="Ideas, inspiration, questions">${st.note}</textarea></div>
<h4>Your message</h4><div class="msg">${msg().replace(/</g, '&lt;')}</div>
<a class="mag" href="https://ig.me/m/${C.handle}" target="_blank" rel="noopener" data-send>Copy and open Instagram</a>
<small>Your message is copied, so you can paste it straight into the chat with @${C.handle}.</small>`;
    root.querySelector('textarea').addEventListener('input', ev => { st.note = ev.target.value; root.querySelector('.msg').textContent = msg() });
  }
  if (root) {
    root.addEventListener('click', ev => {
      const c = ev.target.closest('.chip'); if (c) { st[c.dataset.k] = c.dataset.v; draw(); return }
      const s = ev.target.closest('[data-send]'); if (s) { try { navigator.clipboard.writeText(msg()) } catch (_) { } s.textContent = 'Copied. Opening Instagram' }
    });
    draw();
  }
  document.querySelectorAll('[data-svc]').forEach(a => a.addEventListener('click', () => { st.svc = a.dataset.svc; draw() }));

  /* ---------- small interactions that work without motion ---------- */
  const burger = document.querySelector('.burger'), ov = document.querySelector('.overlay');
  if (burger) { const t = o => { ov.classList.toggle('open', o); burger.setAttribute('aria-expanded', o) }; burger.onclick = () => t(!ov.classList.contains('open')); ov.querySelectorAll('a').forEach(a => a.addEventListener('click', () => t(false))) }
  document.querySelectorAll('.svc-tabs').forEach(w => w.addEventListener('click', ev => {
    const b = ev.target.closest('.t'); if (!b) return; const i = +b.dataset.i;
    w.querySelectorAll('.t').forEach((x, j) => x.classList.toggle('on', j === i)); w.querySelectorAll('.pane').forEach((x, j) => x.classList.toggle('on', j === i));
  }));
  document.querySelectorAll('.g-film').forEach(g => {
    const f = g.querySelector('.film'), step = () => f.querySelector('.ph').offsetWidth + 18;
    g.querySelector('.fn').onclick = () => f.scrollBy({ left: step(), behavior: 'smooth' }); g.querySelector('.fp').onclick = () => f.scrollBy({ left: -step(), behavior: 'smooth' });
    let down = false, sx = 0, sl = 0; f.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = f.scrollLeft; f.style.scrollSnapType = 'none' });
    addEventListener('pointerup', () => { if (down) { down = false; f.style.scrollSnapType = '' } }); f.addEventListener('pointermove', e => { if (down) f.scrollLeft = sl - (e.clientX - sx) });
  });

  /* ---------- split text ---------- */
  const mode = ['rise', 'chars', 'blur', 'clip'].find(m => has('txt-' + m)) || 'rise';
  document.querySelectorAll('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = mode === 'chars'
      ? words.map(w => '<span class="w" style="overflow:visible">' + [...w].map(ch => '<span class="c">' + ch + '</span>').join('') + '</span>').join(' ')
      : words.map(w => '<span class="w"><span>' + w + '</span></span>').join(' ');
  });
  /* shrink any headline whose longest word is wider than the screen */
  const fit = () => document.querySelectorAll('.big,.sec h2,.maskword').forEach(el => {
    el.style.fontSize = ''; const w = el.parentElement.clientWidth; let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
    const widest = () => Math.max(...[...el.querySelectorAll('.w')].map(x => x.scrollWidth), el.classList.contains('maskword') ? el.scrollWidth : 0);
    while (widest() > w && n++ < 14) { fs *= .92; el.style.fontSize = fs + 'px' }
  });
  fit(); document.fonts && document.fonts.ready.then(fit);
  const stmt = document.querySelector('.statement');
  if (stmt) stmt.innerHTML = stmt.textContent.trim().split(/\s+/).map(w => '<span>' + w + ' </span>').join('');

  if (reduce || !window.gsap) { document.querySelectorAll('.statement span').forEach(s => s.style.opacity = 1); return }
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ lerp: .07 + (C.hue % 5) * .01 }); window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', ev => { const t = document.querySelector(a.getAttribute('href')); if (t) { ev.preventDefault(); lenis.scrollTo(t, { offset: -60 }) } }));

  const textIn = (el, trig) => {
    const parts = el.querySelectorAll(mode === 'chars' ? '.c' : '.w>span'); if (!parts.length) return;
    const st = trig ? { scrollTrigger: { trigger: el, start: 'top 86%' } } : { delay: .2 };
    if (mode === 'rise') gsap.from(parts, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: .055, ...st });
    if (mode === 'chars') gsap.from(parts, { yPercent: 80, rotate: 12, opacity: 0, duration: .9, ease: 'back.out(1.6)', stagger: .018, ...st });
    if (mode === 'blur') gsap.from(parts, { opacity: 0, filter: 'blur(14px)', y: 20, duration: 1.2, ease: 'power3.out', stagger: .07, ...st });
    if (mode === 'clip') gsap.from(parts, { clipPath: 'inset(0 100% 0 0)', x: -30, duration: 1.1, ease: 'expo.out', stagger: .08, ...st });
  };
  document.querySelectorAll('.hero [data-split]').forEach(el => textIn(el, false));
  document.querySelectorAll('.sec [data-split],.end [data-split]').forEach(el => textIn(el, true));
  gsap.from('.hero .kick,.hero .copy p,.hero .ctas', { y: 26, opacity: 0, duration: 1, ease: 'power3.out', stagger: .1, delay: .6 });
  gsap.from('.nav', { y: -30, opacity: 0, duration: 1, ease: 'power3.out', delay: .3 });

  /* ---------- image reveals ---------- */
  const rmode = ['up', 'center', 'left', 'circle'].find(m => has('rev-' + m)) || 'up';
  const from = { up: 'inset(100% 0% 0% 0%)', center: 'inset(30% 30% 30% 30%)', left: 'inset(0% 100% 0% 0%)', circle: 'circle(0% at 50% 50%)' }[rmode];
  const to = rmode === 'circle' ? 'circle(75% at 50% 50%)' : 'inset(0% 0% 0% 0%)';
  document.querySelectorAll('.rv,.ph,.svc-tabs .pane img,.e-split .rv').forEach(b => {
    if (b.closest('.g-hz') || b.closest('.film')) return;
    gsap.fromTo(b, { clipPath: from }, { clipPath: to, duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: b, start: 'top 88%' }, onComplete: () => { if (rmode === 'circle') b.style.clipPath = 'none' } });
    const i = b.querySelector('img,.art'); if (i) gsap.fromTo(i, { scale: 1.3 }, { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: b, start: 'top 88%' } });
  });

  /* ---------- heroes ---------- */
  const q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);
  if (q('.h-full')) { const m = q('.h-full .media img,.h-full .media .art'); gsap.fromTo(m, { scale: 1.25 }, { scale: 1, duration: 2, ease: 'expo.out' }); gsap.to(m, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.h-full', start: 'top top', end: 'bottom top', scrub: true } }) }
  if (q('.h-split')) gsap.fromTo('.h-split .media', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.6, ease: 'expo.inOut', delay: .2 });
  if (q('.h-mask')) { gsap.from('.maskword', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out' }); gsap.to('.maskword', { backgroundPosition: '50% 90%', ease: 'none', scrollTrigger: { trigger: '.h-mask', start: 'top top', end: 'bottom top', scrub: true } }) }
  if (q('.h-collage')) {
    gsap.from('.cl', { scale: 0, rotate: () => gsap.utils.random(-20, 20), duration: 1.4, ease: 'expo.out', stagger: .08, delay: .1 });
    if (fine) addEventListener('mousemove', e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; qa('.cl').forEach(c => gsap.to(c, { x: x * 60 * c.dataset.depth, y: y * 60 * c.dataset.depth, rotate: x * 6 * c.dataset.depth, duration: 1.2, ease: 'power3.out' })) });
    qa('.cl').forEach(c => gsap.to(c, { yPercent: -40 * c.dataset.depth, ease: 'none', scrollTrigger: { trigger: '.h-collage', start: 'top top', end: 'bottom top', scrub: true } }));
  }
  if (q('.h-zoom')) {
    gsap.timeline({ scrollTrigger: { trigger: '.h-zoom', start: 'top top', end: '+=120%', pin: '.h-zoom .pin', scrub: 1 } })
      .to('.h-zoom .zbox', { width: '100vw', height: '100svh', bottom: 0, borderRadius: 0, ease: 'none' }, 0).to('.h-zoom .copy', { yPercent: -60, opacity: 0, ease: 'none' }, 0);
  }
  if (q('.h-columns')) qa('.col').forEach((c, i) => gsap.to(c, { yPercent: [-18, 14, -26][i], ease: 'none', scrollTrigger: { trigger: '.h-columns', start: 'top top', end: 'bottom top', scrub: true } }));
  if (q('.h-stack')) {
    const cards = [...qa('.sc')], lay = () => cards.forEach((c, i) => gsap.to(c, { rotate: (i - (cards.length - 1) / 2) * 6, x: (i - (cards.length - 1) / 2) * 26, y: Math.abs(i - (cards.length - 1) / 2) * 10, zIndex: i, duration: .9, ease: 'expo.out' }));
    gsap.set(cards, { y: 400, opacity: 0 }); gsap.to(cards, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: .1, delay: .2, onComplete: lay });
    q('.stackwrap').addEventListener('click', () => { cards.unshift(cards.pop()); lay() });
  }
  if (q('.h-circle')) gsap.timeline({ scrollTrigger: { trigger: '.h-circle', start: 'top top', end: '+=110%', pin: '.h-circle .pin', scrub: 1 } })
    .to('.cbox', { clipPath: 'circle(80% at 50% 50%)', ease: 'none' }, 0).to('.cbox', { '--dim': 1, ease: 'none' }, 0).to('.h-circle .copy', { color: '#fff', ease: 'none' }, 0);

  /* ---------- sections ---------- */
  const tr = q('.g-hz .track');
  if (tr && innerWidth > 700) gsap.to(tr, { x: () => -(tr.scrollWidth - innerWidth + 60), ease: 'none', scrollTrigger: { trigger: '.g-hz', start: 'top top', end: () => '+=' + (tr.scrollWidth - innerWidth), pin: true, scrub: 1, invalidateOnRefresh: true } });
  qa('.mc').forEach(c => gsap.to(c, { yPercent: c.dataset.speed * 100, ease: 'none', scrollTrigger: { trigger: '.mcols', start: 'top bottom', end: 'bottom top', scrub: true } }));
  qa('.sk').forEach((s, i, all) => { if (i < all.length - 1) gsap.to(s, { scale: .9, filter: 'brightness(.6)', ease: 'none', scrollTrigger: { trigger: all[i + 1], start: 'top bottom', end: 'top 20%', scrub: true } }) });
  if (stmt) gsap.to(stmt.querySelectorAll('span'), { opacity: 1, stagger: .05, ease: 'none', scrollTrigger: { trigger: stmt, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  qa('.svc-cards .c,.steps li,.facts div').forEach((c, i) => gsap.from(c, { y: 70, opacity: 0, duration: 1, ease: 'power3.out', delay: (i % 4) * .08, scrollTrigger: { trigger: c, start: 'top 92%' } }));
  qa('.svc-rows .r,.svc-acc details,.svc-big a').forEach(c => gsap.from(c, { x: -60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 92%' } }));
  qa('[data-count]').forEach(b => { const n = parseInt(b.dataset.count.replace(/,/g, ''), 10); if (!isNaN(n) && n > 1) { const o = { v: 0 }; gsap.to(o, { v: n, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: b, start: 'top 90%' }, onUpdate: () => b.textContent = Math.round(o.v).toLocaleString() }) } });
  const fol = q('.follow');
  if (fol && fine) {
    const xs = gsap.quickTo(fol, 'left', { duration: .5, ease: 'power3' }), ys = gsap.quickTo(fol, 'top', { duration: .5, ease: 'power3' }), ims = fol.children;
    addEventListener('mousemove', e => { xs(e.clientX); ys(e.clientY) });
    qa('.svc-rows .r').forEach((r, i) => { r.addEventListener('mouseenter', () => { fol.classList.add('on'); [...ims].forEach((m, j) => m.classList.toggle('on', j === i)) }); r.addEventListener('mouseleave', () => fol.classList.remove('on')) });
  }
  if (q('.e-circle .spin')) gsap.to('.e-circle svg', { rotate: 360, ease: 'none', scrollTrigger: { trigger: '.e-circle', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* skew images with scroll speed on some sites */
  if (C.hue % 3 === 0) { const sk = gsap.quickTo('.ph img,.mc .ph', 'skewY', { duration: .5, ease: 'power3' }); lenis.on('scroll', ({ velocity }) => sk(gsap.utils.clamp(-5, 5, velocity * .25))) }

  /* ---------- magnetic buttons and cursor ---------- */
  if (fine) {
    qa('.mag,.navcta,.burger').forEach(m => { m.addEventListener('mousemove', e => { const r = m.getBoundingClientRect(); gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .4, ease: 'power3.out' }) }); m.addEventListener('mouseleave', () => gsap.to(m, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' })) });
    const c = q('.cursor');
    if (c && !has('cur-none')) {
      c.style.opacity = 1; const lag = has('cur-ring') ? .55 : .25;
      const xs = gsap.quickTo(c, 'x', { duration: lag, ease: 'power3' }), ys = gsap.quickTo(c, 'y', { duration: lag, ease: 'power3' });
      addEventListener('mousemove', e => { xs(e.clientX); ys(e.clientY) });
      qa('.ph,.rv,.stage,.sc,.cl,.sk,.col img,.pane img').forEach(el => { el.addEventListener('mouseenter', () => c.classList.add('on')); el.addEventListener('mouseleave', () => c.classList.remove('on')) });
    }
  }
  addEventListener('load', () => ScrollTrigger.refresh());
})();
