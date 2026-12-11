/* Extra motion for the concept sites, loaded by site.js. Each site gets its own mix, picked from its hue. */
(() => {
  const C = window.CFG || {}, B = document.body, hue = +C.hue || [...(C.handle || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover)').matches;
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const G = window.gsap, lenis = window.__lenis;
  const resume = () => { try { G && G.globalTimeline.resume(); window.ScrollTrigger && ScrollTrigger.refresh() } catch (_) { } };

  /* ---------- intro: the business name builds, then the panels open on the page ---------- */
  const cover = q('.wow-intro');
  if (cover) {
    const v = hue % 3, name = (C.name || document.title.split(/[|:]/)[0]).trim();
    cover.removeAttribute('style'); cover.className = 'wow-intro v' + v;
    const pans = v === 0 ? '<i class="pan"></i>' : v === 1 ? '<i class="pan t"></i><i class="pan u"></i>' : [0, 1, 2, 3, 4].map(i => `<i class="pan${i % 2 ? ' b' : ''}" style="left:${i * 20}%"></i>`).join('');
    cover.innerHTML = pans + '<div class="nm">' + [...name].map(c => c === ' ' ? ' ' : '<span>' + c.replace(/</g, '&lt;') + '</span>').join('') + '</div><div class="ct">0</div>';
    const letters = [...cover.querySelectorAll('.nm span')], ct = cover.querySelector('.ct');
    letters.forEach((l, i) => l.animate([{ transform: 'translateY(110%) rotate(8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 60 + i * 34, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }));
    const t0 = performance.now(), hold = Math.min(1500, 700 + letters.length * 34);
    (function tick(t) { const p = Math.min(1, (t - t0) / hold); ct.textContent = Math.round(p * 100); if (p < 1) requestAnimationFrame(tick) })(t0);
    setTimeout(() => {
      const ease = 'cubic-bezier(.76,0,.24,1)', nm = cover.querySelector('.nm');
      nm.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-30px) scale(.96)' }], { duration: 420, easing: ease, fill: 'forwards' });
      ct.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      const ps = [...cover.querySelectorAll('.pan')];
      ps.forEach((p, i) => {
        const k = v === 0 ? [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }]
          : v === 1 ? [{ transform: 'none' }, { transform: p.classList.contains('t') ? 'translateY(-100%)' : 'translateY(100%)' }]
            : [{ transform: 'none' }, { transform: 'translateY(' + (i % 2 ? '' : '-') + '100%)' }];
        p.animate(k, { duration: 900, delay: 200 + (v === 2 ? i * 60 : 0), easing: ease, fill: 'forwards' });
      });
      setTimeout(resume, 380);
      setTimeout(() => cover.remove(), 1500);
    }, hold + 120);
  } else resume();
  if (reduce || !G) return;
  const ST = window.ScrollTrigger;

  /* ---------- living backdrop: soft colour shapes drift behind the hero and the closing section ---------- */
  qa('.hero,.end').forEach((host, k) => {
    host.classList.add('wow-host'); if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.style.overflow = host.style.overflow || 'hidden';
    const bg = document.createElement('div'); bg.className = 'wow-bg'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<i></i><i></i><i></i>'; host.prepend(bg);
    const sp = document.createElement('div'); sp.className = 'wow-spot'; host.prepend(sp);
    [...bg.children].forEach((b, i) => {
      const s = 26 + ((hue + i * 7) % 4) * 8;
      G.set(b, { width: s + 'vmax', height: s + 'vmax', left: [8, 58, 30][i] + '%', top: [10, 40, 70][(i + k + hue) % 3] + '%', xPercent: -50, yPercent: -50 });
      G.to(b, { x: () => G.utils.random(-18, 18) + 'vw', y: () => G.utils.random(-14, 14) + 'vh', scale: () => G.utils.random(.8, 1.3), duration: () => G.utils.random(7, 12), ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true, delay: i * .6 });
    });
    if (fine) host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); host.style.setProperty('--mx', (e.clientX - r.left) + 'px'); host.style.setProperty('--my', (e.clientY - r.top) + 'px') });
  });

  /* ---------- 3D tilt with light glare on photos ---------- */
  if (fine) qa('.rv,.ph,.stage').forEach(el => {
    if (el.closest('.mc,.film,.g-hz,.sk,.cl,.sc') || el.offsetWidth < 120) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.classList.add('wow-tilt'); const gl = document.createElement('i'); gl.className = 'wow-glare'; el.appendChild(gl);
    const rx = G.quickTo(el, 'rotationX', { duration: .6, ease: 'power3' }), ry = G.quickTo(el, 'rotationY', { duration: .6, ease: 'power3' });
    G.set(el, { transformPerspective: 900 });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; ry((x - .5) * 10); rx((.5 - y) * 8); el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%') });
    el.addEventListener('pointerleave', () => { rx(0); ry(0) });
  });

  /* ---------- section headings: a colour bar sweeps across as they arrive ---------- */
  if (hue % 2 === 0) qa('.sec h2').forEach(h => {
    if (h.closest('.g-hz')) return;
    const w = document.createElement('span'); w.className = 'wow-wrap'; w.style.display = 'block';
    h.parentNode.insertBefore(w, h); w.appendChild(h);
    const bar = document.createElement('i'); bar.className = 'wow-wipe'; w.appendChild(bar);
    G.timeline({ scrollTrigger: { trigger: w, start: 'top 85%' } })
      .fromTo(bar, { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: .55, ease: 'expo.in' })
      .set(bar, { transformOrigin: 'right center' }).to(bar, { scaleX: 0, duration: .7, ease: 'expo.out' });
  });

  /* ---------- small labels decode letter by letter ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  qa('.kick').forEach(k => {
    const txt = k.textContent; if (!txt.trim() || txt.length > 60) return;
    k.style.minWidth = k.offsetWidth + 'px';
    ST.create({ trigger: k, start: 'top 92%', once: true, onEnter: () => {
      let f = 0; const n = 18;
      (function run() { f++; k.textContent = [...txt].map((c, i) => c === ' ' || i < (f / n) * txt.length ? c : glyphs[(Math.random() * glyphs.length) | 0]).join(''); if (f < n) requestAnimationFrame(run); else { k.textContent = txt; k.style.minWidth = '' } })();
    } });
  });

  /* ---------- headings lean with scroll speed (images already lean on some sites) ---------- */
  if (lenis && hue % 3 !== 0) {
    const hs = qa('.sec h2').filter(h => !h.closest('.g-hz'));
    if (hs.length) { const sk = G.quickTo(hs, 'skewY', { duration: .5, ease: 'power3' }); lenis.on('scroll', ({ velocity }) => sk(G.utils.clamp(-3, 3, velocity * .12))) }
  }

  /* ---------- buttons ripple where they are pressed ---------- */
  addEventListener('pointerdown', e => {
    const b = e.target.closest('.mag,.navcta,.chip'); if (!b) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('i');
    s.className = 'wow-ripple'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.style.overflow = 'hidden'; b.appendChild(s); setTimeout(() => s.remove(), 800);
  }, { passive: true });

  /* ---------- film grain and a progress ring that takes you back to the top ---------- */
  const gr = document.createElement('div'); gr.className = 'wow-grain'; gr.setAttribute('aria-hidden', 'true'); B.appendChild(gr);
  const ring = document.createElement('button'); ring.className = 'wow-ring'; ring.type = 'button'; ring.setAttribute('aria-label', 'Back to top');
  ring.innerHTML = '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><b>&uarr;</b>';
  B.appendChild(ring); const circ = ring.querySelector('circle');
  const upd = () => { const h = document.documentElement.scrollHeight - innerHeight, p = h > 0 ? scrollY / h : 0; circ.style.strokeDashoffset = 100 - p * 100; const ft = q('.foot'); ring.classList.toggle('on', scrollY > innerHeight * .8 && (!ft || ft.getBoundingClientRect().top > innerHeight - 90)) };
  addEventListener('scroll', upd, { passive: true }); upd();
  ring.addEventListener('click', () => lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo({ top: 0, behavior: 'smooth' }));

  ST && ST.refresh();
})();
