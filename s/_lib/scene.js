/* 3D scenes for the concept sites: photo ring, photo cube, liquid photo, card fan, photo tunnel and niche products.
   Every texture is one of the business's own Instagram photos. Falls back to the plain photo if WebGL is missing. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = window.CFG || {}, IM = C.imgs || [];
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
const COL = { acc: new THREE.Color(css('--acc')), ink: new THREE.Color(css('--ink')), bg: new THREE.Color(css('--bg')), soft: new THREE.Color(css('--soft')) };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = new THREE.TextureLoader();

function cover(tex, aspect) {
  if (!aspect) return;
  const img = tex.image; if (!img || !img.width) return; const ia = img.width / img.height;
  if (ia > aspect) { tex.repeat.set(aspect / ia, 1); tex.offset.set((1 - aspect / ia) / 2, 0) } else { tex.repeat.set(1, ia / aspect); tex.offset.set(0, (1 - ia / aspect) / 2) }
  tex.needsUpdate = true;
}
function artTex(i) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 640); gr.addColorStop(0, '#' + COL.acc.getHexString()); gr.addColorStop(1, '#' + COL.ink.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 512, 640); g.globalAlpha = .25; g.fillStyle = '#' + COL.soft.getHexString();
  g.beginPath(); g.arc(120 + (i * 97) % 300, 200 + (i * 61) % 300, 180, 0, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#' + COL.bg.getHexString(); g.font = '600 46px sans-serif'; g.fillText((C.name || '').split(' ')[0], 36, 590);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tex(i, aspect = .75) {
  if (!IM.length) { const t = artTex(i); cover(t, aspect); return t }
  const t = loader.load(IM[i % IM.length], x => cover(x, aspect)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .35, metalness: 0, ...o });
const phys = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: .05, transmission: 1, thickness: .6, ior: 1.45, ...o });
const glass = c => phys({ color: c || 0xffffff, attenuationColor: c || 0xffffff, attenuationDistance: 2 });
const metal = (c, r = .25) => std({ color: c, metalness: 1, roughness: r });
function wrapLabel(r, h, i, len = Math.PI * .9, y = 0) {
  const g = new THREE.CylinderGeometry(r, r, h, 48, 1, true, -len / 2, len);
  const m = new THREE.Mesh(g, std({ map: tex(i, (r * len) / h), roughness: .5 })); m.position.y = y; return m;
}
function shadow(y = -1.3, s = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}
function backdrop(i) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.6), new THREE.MeshBasicMaterial({ map: tex(i, .75), toneMapped: false }));
  m.position.set(1.1, .25, -2.2); m.rotation.y = -.25; return m;
}

/* ---------------- products ---------------- */
const P = {
  cake() {
    const g = new THREE.Group(), cream = std({ color: 0xfff6ee, roughness: .6 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.4, .07, 64), std({ color: 0xffffff, roughness: .15, metalness: .1 })); plate.position.y = -1.05; g.add(plate);
    let y = -1.0;[[1.1, .62], [.82, .56], [.56, .5]].forEach(([r, h], i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), [std({ map: tex(i, (2 * Math.PI * r) / h / 2), roughness: .55 }), cream, cream]);
      m.material[0].map.wrapS = THREE.RepeatWrapping; m.position.y = y + h / 2; g.add(m);
      const t = new THREE.Mesh(new THREE.TorusGeometry(r, .055, 12, 64), cream); t.rotation.x = Math.PI / 2; t.position.y = y + h; g.add(t); y += h;
    });
    const top = new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 24), std({ color: COL.acc, roughness: .2 })); top.position.y = y + .12; g.add(top);
    return g;
  },
  polish() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.25, 1.2, 6, .22), glass(0xffffff)));
    const liq = new THREE.Mesh(new RoundedBoxGeometry(1.02, 1.0, 1.02, 6, .18), std({ color: COL.acc, roughness: .15 })); liq.position.y = -.08; g.add(liq);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.24, .3, 1.5, 48), std({ color: 0x111111, roughness: .15, metalness: .3 })); cap.position.y = 1.35; g.add(cap);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.78, .78), std({ map: tex(0, 1) })); lab.position.z = .605; lab.position.y = -.05; g.add(lab);
    g.position.y = -.35; return g;
  },
  serum() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1.6, 64), glass(COL.acc)));
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(.52, .52, 1.1, 64), std({ color: COL.acc, roughness: .1, transparent: true, opacity: .85 })); liq.position.y = -.2; g.add(liq);
    g.add(wrapLabel(.612, .8, 0, Math.PI * .85, -.1));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.3, .32, .35, 48), metal(0xd8c08a, .2)); neck.position.y = .97; g.add(neck);
    const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .45, 12, 32), std({ color: 0x151515, roughness: .4 })); bulb.position.y = 1.5; g.add(bulb);
    g.position.y = -.4; return g;
  },
  lipstick() {
    const g = new THREE.Group(), gold = metal(0xd9b46a, .18);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, 1.1, 64), gold); g.add(base);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .3, 64), metal(0xb8924f, .3)); ring.position.y = .7; g.add(ring);
    const bullet = new THREE.Mesh(new THREE.CapsuleGeometry(.25, .55, 16, 48), std({ color: COL.acc, roughness: .25 })); bullet.position.y = 1.2; bullet.rotation.z = .08; g.add(bullet);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, 1.0, 64), gold); cap.rotation.z = Math.PI / 2; cap.position.set(1.0, -.17, .4); g.add(cap);
    g.position.y = -.5; return g;
  },
  ink() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 1.5, 64), glass(0xffffff)));
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.25, 64), std({ color: 0x0a0a0a, roughness: .05 })); liq.position.y = -.1; g.add(liq);
    g.add(wrapLabel(.632, .9, 0));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .5, 64), std({ color: COL.acc, roughness: .3 })); cap.position.y = 1.0; g.add(cap);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.18, .5, 48), std({ color: COL.acc })); tip.position.y = 1.5; g.add(tip);
    g.position.y = -.3; return g;
  },
  pole() {
    const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
    const cols = ['#' + COL.acc.getHexString(), '#ffffff', '#' + COL.ink.getHexString(), '#ffffff'];
    for (let i = -4; i < 8; i++) { x.fillStyle = cols[(i + 8) % 4]; x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 64, 0); x.lineTo(i * 64 + 64 + 256, 256); x.lineTo(i * 64 + 256, 256); x.fill() }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); t.colorSpace = THREE.SRGBColorSpace;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, 2.2, 64), std({ map: t, roughness: .3 })); g.add(stripe);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 2.2, 64, 1, true), glass(0xffffff)));
    [1.2, -1.2].forEach(y => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .22, 64), metal(0xdddddd, .15)); m.position.y = y; g.add(m) });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.3, 48, 48), metal(0xdddddd, .1)); ball.position.y = 1.5; g.add(ball);
    g.userData.tick = (t2) => { t.offset.y = -t2 * .35 }; return g;
  },
  lens() {
    const g = new THREE.Group(), blk = std({ color: 0x141414, roughness: .55 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.0, 1.6, 64), blk); g.add(barrel);
    for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, .035, 8, 64), blk); r.rotation.x = Math.PI / 2; r.position.y = -.2 + i * .07; g.add(r) }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.92, .07, 16, 64), metal(COL.acc, .25)); ring.rotation.x = Math.PI / 2; ring.position.y = .8; g.add(ring);
    const glassF = new THREE.Mesh(new THREE.CircleGeometry(.86, 64), new THREE.MeshPhysicalMaterial({ map: tex(0, 1), roughness: .05, clearcoat: 1, clearcoatRoughness: 0 }));
    glassF.rotation.x = -Math.PI / 2; glassF.position.y = .81; g.add(glassF);
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .2, 64), metal(0xcfcfcf, .2)); mount.position.y = -.9; g.add(mount);
    g.rotation.x = 1.1; const w = new THREE.Group(); w.add(g); return w;
  },
  kettlebell() {
    const g = new THREE.Group(), m = std({ color: COL.acc, roughness: .35, metalness: .55 });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.85, 64, 64), m); ball.scale.y = .93; g.add(ball);
    const h = new THREE.Mesh(new THREE.TorusGeometry(.52, .13, 24, 64, Math.PI), m); h.position.y = .62; g.add(h);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .1, 48), m); base.position.y = -.8; g.add(base);
    g.position.y = -.25; return g;
  },
  panel() {
    const g = new THREE.Group(), r = 4;
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.6, 96, 1, true, -.45, .9), new THREE.MeshPhysicalMaterial({ color: COL.acc, metalness: .6, roughness: .25, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide }));
    g.add(hood); const bead = glass(0xffffff);
    for (let i = 0; i < 46; i++) { const th = (Math.random() - .5) * .8, y = (Math.random() - .5) * 2.3, s = .04 + Math.random() * .08; const b = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 16), bead); b.position.set((r + s * .4) * Math.sin(th), y, (r + s * .4) * Math.cos(th)); b.scale.z = .6; g.add(b) }
    g.position.z = -r + .2; g.rotation.x = -.25; const w = new THREE.Group(); w.add(g); return w;
  },
  gift() {
    const g = new THREE.Group(), t = tex(0, 1);
    const box = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.4, 1.6, 4, .05), [std({ map: t }), std({ map: tex(1, 1) }), std({ color: COL.acc }), std({ color: COL.acc }), std({ map: tex(2, 1) }), std({ map: tex(3, 1) })]);
    g.add(box); const rib = std({ color: 0xffffff, roughness: .3, metalness: .2 });
    const a = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.44, .22), rib), b = new THREE.Mesh(new THREE.BoxGeometry(.22, 1.44, 1.64), rib); g.add(a, b);
    [-1, 1].forEach(s => { const bow = new THREE.Mesh(new THREE.TorusGeometry(.28, .07, 16, 48), rib); bow.position.set(s * .25, .88, 0); bow.rotation.set(0, Math.PI / 2, s * .6); g.add(bow) });
    g.position.y = -.25; return g;
  },
  jar() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 1.15, 64), std({ color: COL.soft, roughness: .3 })));
    g.add(wrapLabel(.862, .8, 0));
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .36, 64), metal(COL.acc, .3)); lid.position.y = .76; g.add(lid);
    g.position.y = -.3; return g;
  },
  vinyl() {
    const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, 512, 512); for (let r = 90; r < 256; r += 3) { x.strokeStyle = `rgba(255,255,255,${.03 + Math.random() * .05})`; x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke() }
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .04, 96), [std({ color: 0x0c0c0c }), std({ map: new THREE.CanvasTexture(c), roughness: .25 }), std({ color: 0x0c0c0c })]); g.add(disc);
    const lab = new THREE.Mesh(new THREE.CircleGeometry(.5, 64), std({ map: tex(0, 1) })); lab.rotation.x = -Math.PI / 2; lab.position.y = .022; g.add(lab);
    g.rotation.x = 1.05; g.userData.spin = true; const w = new THREE.Group(); w.add(g); w.userData.inner = g; return w;
  },
  balloons() {
    const g = new THREE.Group(), cols = [COL.acc, COL.soft, new THREE.Color(0xffffff), COL.acc.clone().offsetHSL(.05, 0, .1), COL.ink];
    const pts = [[0, .7, 0], [-.75, .45, .2], [.75, .5, -.1], [-.35, 1.35, -.3], [.4, 1.3, .25], [0, .1, .5], [-.9, 1.1, -.5]];
    pts.forEach((p, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(.46, 48, 48), std({ color: cols[i % cols.length], metalness: i % 2 ? .7 : .1, roughness: .18 })); b.scale.y = 1.15; b.position.set(...p); g.add(b);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p[0], p[1] - .55, p[2]), new THREE.Vector3(0, -1.5, 0)]), new THREE.LineBasicMaterial({ color: COL.ink })); g.add(line) });
    g.position.y = -.2; return g;
  },
  vase() {
    const g = new THREE.Group(), pts = [];
    for (let i = 0; i <= 20; i++) { const y = i / 20; pts.push(new THREE.Vector2(.35 + .4 * Math.sin(y * Math.PI * .95) + (y > .85 ? (y - .85) * 1.2 : 0), y * 1.6)) }
    const v = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), glass(COL.soft)); v.position.y = -1.1; g.add(v);
    const stem = std({ color: 0x3e5a3a, roughness: .6 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, l = 1.4 + (i % 3) * .3; const s = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, l, 8), stem); s.position.set(Math.cos(a) * .15, .1 + l / 2 - .5, Math.sin(a) * .15); s.rotation.set(Math.sin(a) * .25, 0, Math.cos(a) * .25); g.add(s);
      const top = s.position.clone().add(new THREE.Vector3(-Math.cos(a) * .25 * l / 2 * -1, l / 2, Math.sin(a) * .25 * l / 2)); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 2), std({ color: i % 2 ? COL.acc : 0xffffff, roughness: .6 })); f.position.copy(top); g.add(f) }
    return g;
  },
  cone() {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(.42, 2, 48, 1, true), phys({ color: 0xffffff, transmission: .9, roughness: .15 })); g.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(.36, 1.7, 48), std({ color: 0x4a2a14, roughness: .4 })); inner.position.y = -.1; g.add(inner);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(.43, .04, 12, 48), std({ color: COL.acc })); tie.rotation.x = Math.PI / 2; tie.position.y = .95; g.add(tie);
    g.rotation.z = Math.PI * .8; const w = new THREE.Group(); w.add(g); return w;
  },
  spray() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, 1.6, 64), std({ color: COL.acc, roughness: .3 })));
    g.add(wrapLabel(.585, .9, 0, Math.PI * .8, -.1));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, .3, 32), std({ color: 0xffffff })); neck.position.y = .95; g.add(neck);
    const head = new THREE.Mesh(new RoundedBoxGeometry(.4, .4, .9, 4, .08), std({ color: 0xffffff, roughness: .4 })); head.position.set(0, 1.25, .2); g.add(head);
    const trig = new THREE.Mesh(new RoundedBoxGeometry(.14, .45, .12, 3, .04), std({ color: COL.ink })); trig.position.set(0, .95, .5); g.add(trig);
    g.position.y = -.4; return g;
  },
};

/* ---------------- scene kinds ---------------- */
function build(kind, el, three) {
  const { scene, camera } = three, n = Math.max(IM.length, 6);
  if (kind === 'ring') {
    const g = new THREE.Group(), R = 2.6, cnt = 8, len = Math.PI * 2 / cnt * .86, h = R * len / .75;
    for (let i = 0; i < cnt; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 24, 1, true, i * Math.PI * 2 / cnt, len), new THREE.MeshBasicMaterial({ map: tex(i, R * len / h), side: THREE.DoubleSide, toneMapped: false })); g.add(m) }
    g.rotation.x = .12; g.rotation.z = -.06; scene.add(g); camera.position.set(0, .4, 8.4);
    return (t, p, mx, my, drag) => { g.rotation.y = t * .12 + p * 2.4 + mx * .35 + drag; g.rotation.x = .12 + my * .15 };
  }
  if (kind === 'cube') {
    const mats = Array.from({ length: 6 }, (_, i) => std({ map: tex(i, 1), roughness: .4 }));
    const m = new THREE.Mesh(new RoundedBoxGeometry(2.3, 2.3, 2.3, 6, .12), mats); scene.add(m); camera.position.set(0, 0, 7.2);
    scene.add(shadow(-2, 4));
    return (t, p, mx, my, drag) => { m.rotation.y = t * .25 + p * 3 + mx * .6 + drag; m.rotation.x = .35 + Math.sin(t * .4) * .15 + my * .4 + p; m.position.y = Math.sin(t) * .1 };
  }
  if (kind === 'cards') {
    const g = new THREE.Group(), cards = [], edge = std({ color: 0xffffff, roughness: .4 });
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.13, .04, 2, .02), [edge, edge, edge, edge, std({ map: tex(i, .75), roughness: .45 }), std({ color: COL.soft })]); g.add(c); cards.push(c) }
    scene.add(g); camera.position.set(0, 0, 7.5);
    return (t, p, mx, my, drag) => cards.forEach((c, i) => { const k = i - 2, s = .9 + p * 1.4 + Math.sin(t * .5) * .05; c.position.set(k * s, -Math.abs(k) * .18 + Math.sin(t + i) * .05, -Math.abs(k) * .3 + i * .01); c.rotation.set(my * .3, mx * .5 + k * -.12 + drag, -k * .12) });
  }
  if (kind === 'tunnel') {
    const g = new THREE.Group(), cnt = 16;
    for (let i = 0; i < cnt; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.13), new THREE.MeshBasicMaterial({ map: tex(i, .75), toneMapped: false, side: THREE.DoubleSide })); const s = i % 2 ? 1 : -1; m.position.set(s * (1.5 + (i % 3) * .3), ((i * 37) % 7 - 3) * .22, -i * 2.6); m.rotation.y = -s * .35; g.add(m) }
    scene.add(g); scene.fog = new THREE.Fog(COL.bg, 6, 22); camera.position.set(0, 0, 4);
    return (t, p, mx, my) => { camera.position.z = 4 - p * (cnt * 2.6 - 2); camera.position.x = mx * .6; camera.position.y = -my * .4; camera.rotation.z = Math.sin(t * .3) * .03 };
  }
  if (kind === 'wave') {
    const u = { uT: { value: 0 }, uA: { value: tex(0, 0) }, uB: { value: tex(1, 0) }, uMix: { value: 0 }, uM: { value: new THREE.Vector2(.5, .5) }, uH: { value: 0 }, uAsp: { value: 1 }, uImg: { value: .75 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u, vertexShader: `uniform float uT,uH;uniform vec2 uM;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;float d=distance(uv,uM);p.z+=sin(p.x*1.6+uT)*.12+sin(p.y*2.1+uT*.8)*.08+exp(-d*5.)*sin(d*24.-uT*5.)*.18*uH;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D uA,uB;uniform float uMix,uAsp,uImg,uT,uH;uniform vec2 uM;varying vec2 vUv;
vec2 cv(vec2 uv){float r=uAsp/uImg;return r>1.?vec2(uv.x,(uv.y-.5)/r+.5):vec2((uv.x-.5)*r+.5,uv.y);}
void main(){vec2 uv=cv(vUv);float n=sin(uv.y*18.+uT)*.5+.5;float m=smoothstep(0.,1.,clamp(uMix*1.6-n*.6,0.,1.));
vec2 off=(uv-.5)*(1.-m)*.0+vec2(.006*uH,0.);vec4 a=vec4(texture2D(uA,uv+off).r,texture2D(uA,uv).g,texture2D(uA,uv-off).b,1.);
vec4 b=texture2D(uB,uv+(1.-m)*vec2(0.,.06));gl_FragColor=mix(a,b,m);
#include <colorspace_fragment>
}` });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 96), mat); scene.add(plane); camera.position.z = 5;
    let idx = 1, last = 0;
    three.fit = (w, h) => { const vh = 2 * 5 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.08; plane.scale.set(vh * w / h, vh, 1); u.uAsp.value = w / h };
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); u.uM.value.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); u.uH.value = 1 });
    el.addEventListener('pointerleave', () => u.uH.value = 0);
    return (t) => { u.uT.value = t; if (IM.length > 1 && t - last > 4.5) { last = t; gsapMix() } };
    function gsapMix() { const st = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - st) / 1400); u.uMix.value = k * k * (3 - 2 * k); if (k < 1) requestAnimationFrame(step); else { u.uA.value = u.uB.value; idx = (idx + 1) % IM.length; u.uB.value = tex(idx, 0); u.uMix.value = 0 } }; step() }
  }
  // product
  const make = P[el.dataset.product] || P.jar, obj = make(), wrap = new THREE.Group(); wrap.add(obj); scene.add(wrap);
  if (!['panel'].includes(el.dataset.product)) { scene.add(shadow(-1.45, 3.2)); scene.add(backdrop(1)) }
  camera.position.set(0, .3, 6.6);
  const light = new THREE.DirectionalLight(0xffffff, 1.4); light.position.set(3, 5, 4); scene.add(light);
  return (t, p, mx, my, drag) => {
    wrap.rotation.y = t * .35 + mx * .7 + drag + p * 1.5; wrap.rotation.x = my * .25; wrap.position.y = Math.sin(t * 1.1) * .08;
    if (obj.userData.tick) obj.userData.tick(t); if (obj.userData.inner) obj.userData.inner.rotation.y = t * 1.6;
  };
}

function mount(el) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch (_) { return }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const three = { scene, camera, fit: null };
  const update = build(el.dataset['3d'], el, three);
  // move the object away from the headline on wide screens
  const side = document.body.classList.contains('al-left') ? 1 : document.body.classList.contains('al-right') ? -1 : 0;
  const shift = el.closest('.hero') && ['ring', 'cube', 'cards'].includes(el.dataset['3d']);
  const pivot = scene.children.filter(o => o.isMesh || o.isGroup);
  const kind = el.dataset['3d'], z0 = camera.position.z;
  el.appendChild(renderer.domElement);
  const size = () => { const w = el.clientWidth, h = el.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (shift) pivot.forEach(o => { o.position.x = camera.aspect > 1.1 ? side * 1.4 : 0; if (!side) o.position.y = camera.aspect > 1.1 ? .9 : 1.1 }); if (shift && camera.aspect <= 1.1) pivot.forEach(o => o.position.y = 1.2); if (three.fit) three.fit(w, h); else if (kind !== 'tunnel') { const k = { ring: 1.25, cards: 1.3, cube: .9 }[kind] || .85; camera.position.z = z0 * Math.max(1, k / camera.aspect) } };
  new ResizeObserver(size).observe(el); size();
  let mx = 0, my = 0, tx = 0, ty = 0, drag = 0, dv = 0, down = false, lx = 0, vis = true;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; if (down) { dv = (e.clientX - lx) * .01; drag += dv; lx = e.clientX } });
  el.addEventListener('pointerdown', e => { down = true; lx = e.clientX }); addEventListener('pointerup', () => down = false);
  new IntersectionObserver(([en]) => vis = en.isIntersecting).observe(el);
  const host = el.closest('.tun') || el.closest('section') || el, clock = new THREE.Clock();
  let first = true;
  renderer.setAnimationLoop(() => {
    if (!vis) return;
    const t = reduce ? 0 : clock.getElapsedTime(), r = host.getBoundingClientRect();
    const p = host.classList.contains('tun') ? Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) : Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    mx += (tx - mx) * .06; my += (ty - my) * .06; if (!down) { dv *= .95; drag += dv }
    update(t, p, mx, my, drag); renderer.render(scene, camera);
    if (first) { first = false; el.classList.add('ready') }
  });
}
document.querySelectorAll('[data-3d]').forEach(mount);
