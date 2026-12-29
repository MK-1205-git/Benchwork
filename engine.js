// 3D engine: renderer, room, camera, dragging, materials and apparatus models.
// Scale: 1 scene unit = 10 cm. The bench top is y = 0 and the student stands at +z.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
export { T };
export const cm = x => x / 10;
const V = (x, y, z) => new T.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...o.repeat); }
  t.g = g; return t;
}
let sr = 7; const srand = () => (sr = (sr * 16807) % 2147483647) / 2147483647;
function woodTex(base, dark, planks, repeat) {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      g.fillStyle = `rgba(${srand() > .5 ? '255,220,170' : '30,10,0'},${srand() * .13})`; g.fillRect(0, p * ph, w, ph);
      for (let i = 0; i < 150; i++) {
        const y = p * ph + srand() * ph, a = srand() * 5, f = 1 + Math.floor(srand() * 3), q = srand() * 6;
        g.strokeStyle = dark; g.globalAlpha = .03 + srand() * .13; g.lineWidth = .5 + srand() * 2.2; g.beginPath();
        for (let x = 0; x <= w; x += 32) g.lineTo(x, clamp(y + Math.sin(x / w * 6.283 * f + q) * a, p * ph, (p + 1) * ph));
        g.stroke();
      }
      g.globalAlpha = 1;
      if (planks > 1) { g.fillStyle = 'rgba(20,8,0,.55)'; g.fillRect(0, p * ph, w, 2); }
    }
  }, { repeat });
}
const std = (color, roughness, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
export let M = {};
function makeMaterials(hi) {
  const bench = woodTex('#8a5f40', '#2d1608', 5, [2.4, 1]);
  M = {
    bench: std('#ffffff', .42, 0, { map: bench, bumpMap: bench, bumpScale: .4 }),
    wood: std('#ffffff', .6, 0, { map: woodTex('#c99a5f', '#6d3f16', 1, [1, 1]) }),
    paleWood: std('#e6c88f', .55), steel: std('#d3d7da', .24, 1), dark: std('#4a4f54', .38, 1), brass: std('#c79a45', .26, 1),
    iron: std('#27456b', .42, .35), black: std('#17191b', .45), grey: std('#7f868b', .6), white: std('#f1f1ec', .6),
    red: std('#c01f1b', .42), blue: std('#1f4d9c', .45), yellow: std('#e2b21a', .5), cork: std('#b98a55', .95), rubber: std('#26282a', .9),
    glass: std('#dff3f3', .03, .15, { transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false, envMapIntensity: 2.6 }),
    glassLite: std('#e4f6f5', .03, .1, { transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false, envMapIntensity: 2.2 }),
    water: std('#9fd0dd', .06, 0, { transparent: true, opacity: .42, depthWrite: false, envMapIntensity: 1.6 }),
    thread: std('#efe9da', .9), ink: new T.MeshBasicMaterial({ color: '#111' }), paper: std('#fbfaf5', .9)
  };
}
const mesh = (geo, mat, x = 0, y = 0, z = 0, sh = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh && !mat.transparent; m.receiveShadow = !mat.transparent; return m; };
export const box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
export const cyl = (r, h, mat, x, y, z, r2 = r, n = 28) => mesh(new T.CylinderGeometry(r2, r, h, n), mat, x, y, z);
export const ball = (r, mat, x, y, z) => mesh(new T.SphereGeometry(r, 36, 24), mat, x, y, z);
export const lathe = (pts, mat, n = 48) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), mat);
export const group = (...k) => { const g = new T.Group(); k.forEach(o => g.add(o)); return g; };
export const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
/** Box with softened edges, so highlights catch the corners. */
export function rbox(w, h, d, mat, x, y, z, r = .03) {
  w -= 1.2 * r; h -= 1.2 * r; const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(w / 2, b); s.absarc(a, b, r, 0, Math.PI / 2);
  s.lineTo(-a, h / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -b); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI);
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r * .6, bevelThickness: r, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -d / 2 + r); return mesh(g, mat, x, y, z);
}
export function rod(a, b, r, mat) {
  const m = mesh(new T.CylinderGeometry(r, r, 1, 10), mat); m.span = (p, q) => {
    const d = q.clone().sub(p), l = d.length() || 1e-4; m.position.copy(p).addScaledVector(d, .5); m.scale.set(1, l, 1);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); return m;
  }; return m.span(a, b);
}
export function plate(w, h, tex, x, y, z, o = {}) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), o.basic ? new T.MeshBasicMaterial({ map: tex, transparent: !!o.clear, toneMapped: false, depthWrite: !o.clear })
    : std('#fff', .6, 0, { map: tex, transparent: !!o.clear, depthWrite: !o.clear }));
  m.position.set(x, y, z); return m;
}

/* ---------- The lab: renderer, camera, input ---------- */
export class Lab {
  constructor(host, hi) {
    this.host = host; this.hi = hi;
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    host.prepend(r.domElement); r.domElement.setAttribute('aria-label', '3D laboratory bench. Drag to look around.');
    this.scene = new T.Scene(); this.scene.background = new T.Color('#b9c2c4'); this.scene.fog = new T.Fog('#c3cbcc', 32, 90);
    this.cam = new T.PerspectiveCamera(38, 1, .05, 140); this.scene.add(this.cam); this.q = { s: Math.min(devicePixelRatio || 1, 1.6) };
    this.o = { t: V(0, 3, 0), yaw: .5, pitch: .25, d: 16 }; this.g = { t: V(0, 3, 0), yaw: .5, pitch: .25, d: 16 };
    makeMaterials(hi); this.env(); this.room();
    this.dress(); this.roomG.traverse(o => { o.castShadow = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); this.clockH.forEach(h => h.matrixAutoUpdate = true);
    this.stage = new T.Group(); this.scene.add(this.stage);
    this.now = 0; this.speed = 1; this.last = performance.now(); this.tweens = []; this.drags = []; this.taps = []; this.ptaps = []; this.labels = [];
    this.input(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
    this.quality('auto'); const loop = () => { requestAnimationFrame(loop); this.frame(); }; loop();
  }
  size() {
    const w = this.host.clientWidth || 2, h = this.host.clientHeight || 2;
    this.r.setPixelRatio(this.q.s); this.r.setSize(w, h, false);
    const pb = this.pad || 0; pb && h > 300 ? this.cam.setViewOffset(w, h, 0, pb / 2, w, h) : this.cam.clearViewOffset(); this.cam.aspect = w / h; this.fit = Math.max(1, 1.05 / this.cam.aspect) * (pb && h > 300 ? h / (h - pb * .8) : 1); this.cam.updateProjectionMatrix();
  }
  env() {
    const s = new T.Scene(), B = c => new T.MeshBasicMaterial({ color: c, side: T.BackSide });
    s.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), B('#a39a8c')));
    const pan = (w, h, i, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * 1.04), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    for (const z of [-6, 0, 6]) pan(4, 5, 7, -9.8, 1.5, z); { const c = (col, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; c('#6fb4ff', 4, 2, -9.7, 4.6, 0); c('#e6bd5c', 6, 6, 9.7, 0, -3); c('#2f8f8a', 8, 2.5, 0, -3.5, 9.6); c('#8a5a34', 18, 18, 0, -5.9, 0); }
    pan(3, 1.2, 9, 3, 5.8, -3); pan(3, 1.2, 9, 3, 5.8, 4); pan(8, 3, .9, 9.6, 0, 0);
    const p = new T.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, .03).texture; p.dispose();
  }
  room() {
    const S = this.scene, R = new T.Group(); S.add(R); this.roomG = R;
    this.sun = new T.DirectionalLight('#fff2dc', 2.3); this.sun.position.set(-13, 17, 11); this.sun.target.position.set(0, 1, 0);
    this.sun.castShadow = true; const c = this.sun.shadow.camera; Object.assign(c, { left: -12, right: 12, top: 13, bottom: -5, near: 4, far: 48 });
    this.sun.shadow.mapSize.setScalar(2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 5;
    this.hemi = new T.HemisphereLight('#eaf1f5', '#6d5136', .75); S.add(this.sun, this.sun.target, this.hemi);
    // student's bench
    R.add(rbox(23, .4, 9, M.bench, 0, -.2, 0, .06));
    const cab = std('#ece7da', .65), wall = std('#e7e4da', .95), trim = std('#e2674a', .55), door = std('#2f8f8a', .45);
    R.add(box(22, 7.6, 7.6, cab, 0, -4.2, -.2));
    for (let i = -2; i <= 2; i++) { R.add(rbox(4, 6.4, .12, door, i * 4.3, -4.3, 3.65)); R.add(box(.9, .1, .12, M.steel, i * 4.3 + .9, -1.7, 3.8)); }
    const fl = canvasTex(512, 512, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#c2b49c' : '#d2c5ad'; g.fillRect(i * 128, j * 128, 128, 128); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${srand() > .5 ? 255 : 40},${srand() > .5 ? 255 : 40},40,.05)`; g.fillRect(srand() * w, srand() * w, 2, 2); } }, { repeat: [7, 7] });
    const f = new T.Mesh(new T.PlaneGeometry(90, 90), std('#fff', .35, 0, { map: fl })); f.rotation.x = -Math.PI / 2; f.position.y = -8.2; f.receiveShadow = true; R.add(f);
    const zb = -27, wg = canvasTex(1024, 512, (g, w, h) => { const q = g.createRadialGradient(w * .12, h * .45, 40, w * .3, h * .5, w * .85); q.addColorStop(0, '#fffdf6'); q.addColorStop(.5, '#e3e1d8'); q.addColorStop(1, '#b9b7ae'); g.fillStyle = q; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(60,60,60,.22)'); v.addColorStop(.25, 'rgba(60,60,60,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,248,225,.35)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(130 + i * 95, 170); g.lineTo(200 + i * 95, 150); g.lineTo(230 + i * 95, 300); g.lineTo(160 + i * 95, 330); g.fill(); } for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${srand() > .5 ? '255,255,255' : '0,0,0'},.03)`; g.fillRect(srand() * w, srand() * h, 2, 2); } });
    R.add(box(90, 34, .4, std('#fff', .95, 0, { map: wg }), 0, 8, zb));
    const tl = canvasTex(256, 256, (g, w) => { g.fillStyle = '#c4c9c8'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const c = 232 + srand() * 14 | 0, z = srand(); g.fillStyle = z < .16 ? ['#3aa39b', '#f2b632', '#5aa0e6', '#e2674a'][(i + j * 3) % 4] : `rgb(${c},${c + 3},${c})`; g.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); } }, { repeat: [23, 1] }); const sp = plate(90, 3.6, tl, 0, 1.4, zb + .24); sp.material.roughness = .18; sp.receiveShadow = true; R.add(sp); R.add(box(.4, 34, 80, wall, -30, 8, 0)); R.add(box(.4, 34, 80, std('#e6bd5c', .9), 34, 8, 0));
    R.add(box(90, .4, 90, std('#f2f1ec', 1), 0, 24, 0)); R.add(box(90, .22, .5, trim, 0, 3.3, zb + .3));
    // windows on the left wall, real light source of the room
    const sky = canvasTex(256, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5fa9ea'); q.addColorStop(.62, '#d9eefb'); q.addColorStop(.7, '#8fa88a'); q.addColorStop(1, '#5d7a58'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(srand() * w, 30 + srand() * 80, 34, 8, 0, 0, 7); g.fill(); } });
    this.skies = [];
    for (let i = 0; i < 4; i++) {
      const z = -20 + i * 12, m = new T.Mesh(new T.PlaneGeometry(9, 13), new T.MeshBasicMaterial({ map: sky, toneMapped: false })); m.rotation.y = Math.PI / 2; m.position.set(-29.7, 9, z); R.add(m); this.skies.push(m);
      for (const y of [2.4, 9, 15.6]) R.add(box(.3, .35, 9.4, M.white, -29.5, y, z)); for (const d of [-4.6, 0, 4.6]) R.add(box(.3, 13.4, .35, M.white, -29.5, 9, z + d));
    }
    // ceiling lights
    this.tubes = []; for (const x of [-12, 4, 20]) for (const z of [-16, 0, 14]) { const t = box(7, .25, 1.4, new T.MeshBasicMaterial({ color: '#fffdf4', toneMapped: false }), x, 23.6, z); t.castShadow = false; R.add(t); this.tubes.push(t); }
    // whiteboard
    const wb = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = '#fbfcfb'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c3f94'; g.font = '600 46px "Comic Sans MS",Kalam,cursive'; g.fillText('Practical checklist', 50, 74);
      g.font = '32px "Comic Sans MS",Kalam,cursive'; ['1. Draw the table first', '2. Eye level with the scale', '3. Repeat, then average', '4. Quantity / unit in headings', '5. Plot as you go'].forEach((s, i) => g.fillText(s, 60, 140 + i * 58));
      g.strokeStyle = '#b1201d'; g.lineWidth = 5; g.beginPath(); g.moveTo(640, 90); g.lineTo(640, 420); g.lineTo(970, 420); g.stroke(); g.strokeStyle = '#1c3f94'; g.beginPath(); g.moveTo(660, 390); g.lineTo(940, 150); g.stroke();
      for (let i = 0; i < 6; i++) { const x = 690 + i * 45, y = 364 - i * 38.6 + (i % 2 ? 9 : -9); g.beginPath(); g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y + 9); g.moveTo(x + 9, y - 9); g.lineTo(x - 9, y + 9); g.stroke(); }
      g.fillStyle = '#b1201d'; g.fillText('y = mx + c', 700, 480);
    });
    R.add(rbox(17.4, 9, .25, M.steel, 1, 9.6, zb + .45)); R.add(plate(16.8, 8.4, wb, 1, 9.6, zb + .62)); R.add(box(12, .15, .5, M.steel, 1, 5, zb + .8));
    // wall clock
    const ck = canvasTex(256, 256, g => { g.fillStyle = '#fff'; g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; for (let i = 1; i < 13; i++) g.fillText(i, 128 + 98 * Math.sin(i * .5236), 137 - 98 * Math.cos(i * .5236)); });
    R.add(at((() => { const m = cyl(1.7, .3, M.black); m.rotation.x = Math.PI / 2; return m; })(), 13.6, 15, zb + .4)); const cf = new T.Mesh(new T.CircleGeometry(1.55, 40), std('#fff', .4, 0, { map: ck })); cf.position.set(13.6, 15, zb + .57); R.add(cf);
    this.clockH = [1.15, 1.35, .8].map((l, i) => { const m = box([.07, .03, .1][i], l, .02, i == 1 ? M.red : M.black, 0, l / 2, 0), g = group(m); g.position.set(13.6, 15, zb + .62 + i * .02); R.add(g); return g; });
    // side cupboards, shelves and glassware
    R.add(box(36, 7.6, 5, cab, 0, -4.4, zb + 2.8)); for (let i = -3.5; i < 4; i++) R.add(rbox(4.1, 6.4, .1, std(i % 2 ? '#2f8f8a' : '#e6bd5c', .45), i * 4.45, -4.5, zb + 5.34, .04)); R.add(box(36.6, .35, 5.4, std('#3b4245', .3), 0, -.5, zb + 2.8));
    const liq = ['#2f74b5', '#c8641e', '#8c2f64', '#e0bb33', '#3f8b70', '#9fc9d6', '#b43030'];
    for (let s = 0; s < 2; s++) R.add(rbox(11, .22, 2, M.wood, 20.5, 5.2 + s * 4.3, zb + 1.3));
    const bottle = (x, y, z, k) => {
      const h = 1.1 + (k % 3) * .5, r = .3 + (k % 2) * .13, col = std(liq[k % 7], .15, 0, { transparent: true, opacity: .75 });
      const b = k % 4 == 3 ? group(lathe([[0, 0], [r * 1.5, 0], [r * 1.5, .1], [.17, h], [.17, h + .5]], M.glassLite, 20), at(cyl(r * 1.45, h * .4, col, 0, 0, 0, r * .95, 20), 0, h * .21, 0))
        : group(cyl(r, h, col, 0, h / 2, 0, r, 20), cyl(r * .45, .34, col, 0, h + .16, 0, r * .45, 14), cyl(r * .55, .26, M.black, 0, h + .42, 0, r * .55, 14), box(r * 1.2, h * .4, .02, M.paper, 0, h * .5, r + .01));
      b.position.set(x, y, z); b.traverse(m => m.castShadow = false); R.add(b);
    };
    for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) bottle(15.9 + i * 1.12, 5.32 + s * 4.3, zb + 1.4, i * 3 + s * 5);
    for (let i = 0; i < 8; i++) bottle(-15 + i * 2.1 + (i % 2) * .5, -.3, zb + 2.6, i * 5 + 2);
    // more student benches and stools behind
    for (const x of [-13, 11]) {
      R.add(rbox(17, .4, 5, M.bench, x, -.5, -15, .06)); R.add(box(16, 7, 4, cab, x, -4.4, -15)); for (let i = -1.5; i < 2; i++) R.add(rbox(3.6, 6, .1, door, x + i * 3.9, -4.5, -12.96, .04));
      const tap = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0, 0), V(0, 2, 0), V(0, 2.6, .5), V(0, 2.1, .9)]), 24, .1, 10), M.steel); tap.position.set(x + 5, -.3, -15.4); R.add(tap); R.add(box(2.4, .06, 1.6, M.dark, x + 5, -.27, -14.6));
      const st = this.stand(5); st.position.set(x - 4, -.3, -15); R.add(st);
      for (const d of [-5, 0, 5]) { const s = group(cyl(.95, .25, std(d < 0 ? '#d9483b' : d ? '#2f7fd6' : '#f2b632', .5), 0, 0, 0)); for (let k = 0; k < 4; k++) s.add(rod(V(Math.cos(k * 1.57) * .7, 0, Math.sin(k * 1.57) * .7), V(Math.cos(k * 1.57), -4.6, Math.sin(k * 1.57)), .07, M.iron)); s.position.set(x + d, -3.4, -11); R.add(s); }
    }
    // furniture on our own bench: gas tap, socket and exercise book
    const book = group(rbox(1.7, .08, 2.2, std('#274a78', .7), 0, .04, 0, .015), box(1.62, .05, 2.12, M.paper, .02, .1, 0)); book.position.set(9.4, 0, 2.2); book.rotation.y = -.3; R.add(book);
    const pen = rod(V(8.6, .16, 3), V(9.9, .16, 1.5), .04, M.yellow); R.add(pen);
    const gas = group(cyl(.3, .12, M.brass, 0, .06, 0), cyl(.09, .7, M.brass, 0, .4, 0)); for (const s of [-1, 1]) gas.add(rod(V(0, .6, 0), V(s * .5, .66, .1), .06, M.brass), box(.06, .06, .36, M.yellow, s * .28, .76, .05)); gas.position.set(9.6, 0, -3.1); R.add(gas);
  }
  /** Colour and clutter: posters, plants, a student's desk things, test tubes. */
  dress() {
    const R = this.roomG, zb = -27, put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; R.add(o); return o; };
    const spec = canvasTex(1024, 640, (g, w, h) => {
      g.fillStyle = '#14202b'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 54px Arial'; g.fillText('The electromagnetic spectrum', 40, 80);
      const q = g.createLinearGradient(40, 0, w - 40, 0);[['#5a1d7a', 0], ['#7a2fc0', .3], ['#3b5bdb', .42], ['#2fb5d6', .48], ['#37b24d', .53], ['#f2d21f', .58], ['#f08c00', .62], ['#e03131', .68], ['#8a1c1c', .8], ['#40201c', 1]].forEach(c => q.addColorStop(c[1], c[0])); g.fillStyle = q; g.fillRect(40, 300, w - 80, 120);
      g.strokeStyle = '#ffd43b'; g.lineWidth = 5; g.beginPath(); for (let x = 40; x < w - 40; x += 2) { const u = (x - 40) / (w - 80), f = 60 * Math.pow(.06, u); g.lineTo(x, 200 + 55 * Math.sin((1 - Math.pow(.06, u)) * 190 / 2.8)); } g.stroke();
      g.fillStyle = '#fff'; g.font = '30px Arial';['gamma', 'X-ray', 'ultraviolet', 'visible', 'infrared', 'microwave', 'radio'].forEach((t, i) => { g.save(); g.translate(70 + i * 138, 470); g.rotate(.5); g.fillText(t, 0, 0); g.restore(); }); g.font = '26px Arial'; g.fillStyle = '#9fb3c8'; g.fillText('short wavelength, high frequency', 40, 615); g.textAlign = 'right'; g.fillText('long wavelength, low frequency', w - 40, 615);
    });
    put(rbox(7.6, 4.9, .12, std('#22303d', .5), 0, 0, 0, .03), -14.6, 10.6, zb + .32); put(plate(7.3, 4.56, spec, 0, 0, 0), -14.6, 10.6, zb + .4);
    const si = canvasTex(1024, 460, (g, w, h) => { g.fillStyle = '#fffdf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#14202b'; g.font = 'bold 50px Arial'; g.fillText('Prefixes', 30, 66);[['G', 'giga', '10⁹', '#5746d6'], ['M', 'mega', '10⁶', '#2f7fd6'], ['k', 'kilo', '10³', '#0e8f86'], ['c', 'centi', '10⁻²', '#3aa655'], ['m', 'milli', '10⁻³', '#e59a00'], ['μ', 'micro', '10⁻⁶', '#e2674a'], ['n', 'nano', '10⁻⁹', '#d6336c']].forEach((p, i) => { const x = 30 + i * 139; g.fillStyle = p[3]; g.beginPath(); g.roundRect(x, 100, 125, 320, 14); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 110px Arial'; g.fillText(p[0], x + 62, 225); g.font = '34px Arial'; g.fillText(p[1], x + 62, 300); g.font = 'bold 44px Arial'; g.fillText(p[2], x + 62, 380); g.textAlign = 'left'; }); });
    put(plate(9.2, 4.1, si, 0, 0, 0), 20.6, 15.6, zb + .3);
    // plants
    for (const [x, sc] of [[-23.5, 1.2], [26.5, 1]]) { const pl = group(cyl(.9, 1.5, std('#c4673f', .8), 0, .75, 0, 1.15, 18)); for (let i = 0; i < 12; i++) { const a = i * 2.4, l = new T.Mesh(new T.SphereGeometry(1, 10, 6), std(i % 3 ? '#3f9a4e' : '#62b85a', .7)); l.scale.set(.42, 1.5 + (i % 4) * .28, .14); l.position.set(Math.cos(a) * .5, 2.5 + (i % 3) * .35, Math.sin(a) * .5); l.rotation.set(Math.sin(a) * .55, a, -Math.cos(a) * .55); pl.add(l); } pl.scale.setScalar(sc); put(pl, x, -.32, zb + 3); }
    // fire extinguisher and storage boxes
    const fx = group(cyl(.75, 3.6, std('#d42a20', .35, .3), 0, 1.8, 0, .75, 20), cyl(.3, .7, M.black, 0, 3.9, 0), box(.9, .14, .3, M.black, .4, 4.3, 0), box(1.2, 1.2, .02, M.white, 0, 2, .76)); put(fx, 32.6, -8.2, -4);
    [['#2f7fd6', -8], ['#e2674a', -4.2], ['#f2b632', 5.5], ['#3aa655', 9.4]].forEach(([c, x], i) => put(group(rbox(3.2, 1.7, 2.2, std(c, .5), 0, .85, 0, .08), rbox(3.4, .22, 2.4, std(c, .4), 0, 1.75, 0, .06)), x, -.32, zb + 1.7 + (i % 2) * .3, (i - 1.5) * .04));
    // the student's own things, at the right-hand end of our bench
    const paper = canvasTex(512, 724, (g, w, h) => { g.fillStyle = '#fdfcf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#14202b'; g.font = 'bold 30px Arial'; g.fillText('Practical test', 40, 62); g.font = '17px Arial'; g.fillText('Answer all questions. Show your working.', 40, 96); g.fillStyle = '#9aa5ad'; for (let i = 0; i < 17; i++) g.fillRect(40, 140 + i * 31, i % 5 == 4 ? 250 : 432, 2.5); g.strokeStyle = '#14202b'; g.lineWidth = 2; g.strokeRect(300, 560, 172, 120); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(300, 560 + i * 30); g.lineTo(472, 560 + i * 30); g.stroke(); } g.beginPath(); g.moveTo(386, 560); g.lineTo(386, 680); g.stroke(); });
    const pp = put(group(rbox(2.1, .025, 2.97, M.paper, 0, .012, 0, .008), (() => { const p = plate(2.06, 2.92, paper, 0, .027, 0); p.rotation.x = -Math.PI / 2; return p; })()), 9.5, 0, -1.1, .1);
    const calc = canvasTex(256, 480, (g, w, h) => { g.fillStyle = '#1d2a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9c7ae'; g.beginPath(); g.roundRect(22, 24, 212, 86, 8); g.fill(); g.fillStyle = '#1b241a'; g.font = 'bold 44px "Courier New"'; g.textAlign = 'right'; g.fillText('9.81', 222, 86); for (let i = 0; i < 24; i++) { const x = 22 + (i % 4) * 55, y = 136 + (i / 4 | 0) * 56; g.fillStyle = i < 4 ? '#e2674a' : i % 4 == 3 ? '#f2b632' : '#e8ecef'; g.beginPath(); g.roundRect(x, y, 46, 42, 8); g.fill(); g.fillStyle = '#1d2a3a'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.fillText(['sin', 'cos', 'tan', 'x²', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', 'EXP', '+', '(', ')', 'Ans', '='][i], x + 23, y + 30); } });
    put(group(rbox(.86, .1, 1.6, std('#1d2a3a', .4), 0, .05, 0, .03), (() => { const p = plate(.8, 1.5, calc, 0, .102, 0); p.rotation.x = -Math.PI / 2; p.material.roughness = .35; return p; })()), 11, 0, .9, -.18);
    const pen = group((() => { const c = cyl(.035, 1.5, std('#f2b632', .4), 0, 0, 0, .035, 6); c.rotation.z = Math.PI / 2; return c; })(), (() => { const c = cyl(.035, .14, std('#e8a0a8', .7), .82, 0, 0, .035, 8); c.rotation.z = Math.PI / 2; return c; })(), (() => { const c = cyl(.035, .16, M.paleWood, -.83, 0, 0, .002, 8); c.rotation.z = Math.PI / 2; return c; })()); put(pen, 9.9, .06, .95, 1.1);
    put(rbox(.5, .14, .26, std('#f4f1ea', .9), 0, .07, 0, .03), 10.6, 0, -.55, .5);
    const tri = new T.Shape(); tri.moveTo(0, 0); tri.lineTo(1.6, 0); tri.lineTo(0, 1); tri.lineTo(0, 0); const hole = new T.Path(); hole.moveTo(.3, .25); hole.lineTo(.3, .6); hole.lineTo(.85, .25); hole.lineTo(.3, .25); tri.holes.push(hole); const sq = new T.Mesh(new T.ExtrudeGeometry(tri, { depth: .02, bevelEnabled: false }), std('#27c29a', .1, 0, { transparent: true, opacity: .55 })); sq.rotation.x = -Math.PI / 2; put(group(sq), 8.7, .03, 3.9, .25);
    // test tubes with coloured solutions
    const rack = group(rbox(2.6, .12, .7, M.wood, 0, .06, 0, .02), rbox(2.6, .1, .7, M.wood, 0, .95, 0, .02), box(.1, .9, .6, M.wood, -1.2, .5, 0), box(.1, .9, .6, M.wood, 1.2, .5, 0));['#e03131', '#f08c00', '#f2d21f', '#37b24d', '#2f7fd6', '#7a2fc0'].forEach((c, i) => { const x = -.95 + i * .38; rack.add(at(lathe([[0, 0], [.09, .03], [.11, .12], [.11, 1.45], [.125, 1.47]], M.glassLite, 14), x, .14, 0), at(cyl(.095, .55 + (i % 3) * .2, std(c, .15, 0, { transparent: true, opacity: .82 }), 0, 0, 0, .095, 12), x, .5 + (i % 3) * .1, 0)); }); put(rack, -9.9, 0, -3.3, .12);
  }
  lights(on) { this.dim = !on; this.sun.intensity = on ? 2.3 : .05; this.hemi.intensity = on ? .75 : .2; this.r.toneMappingExposure = on ? 1 : .75; this.tubes.forEach(t => t.material.color.set(on ? '#fffdf4' : '#3a3a38')); this.skies.forEach(s => s.material.color.set(on ? '#fff' : '#15191e')); this.scene.environment && this.scene.traverse(o => { if (o.material?.envMapIntensity !== undefined) { o.material._e ??= o.material.envMapIntensity; o.material.envMapIntensity = o.material._e * (on ? 1 : .13); } }); this.scene.background.set(on ? '#b9c2c4' : '#0b0d0f'); this.scene.fog.color.set(on ? '#c3cbcc' : '#0b0d0f'); }
  clear() { if (this.dim) this.lights(true); const keep = new Set(Object.values(M)); this.stage.traverse(o => { o.geometry?.dispose(); if (o.material && !keep.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); this.scene.remove(this.stage); this.stage = new T.Group(); this.scene.add(this.stage); this.drags = []; this.taps = []; this.labels = []; this.tweens = []; this.update = null; this.speed = 1; }
  add(...o) { o.forEach(x => this.stage.add(x)); return o[0]; }
  /* camera */
  view(v, snap) { const g = this.g; g.t.set(...v.t); g.d = v.d; g.yaw = v.yaw ?? 0; g.pitch = v.pitch ?? .2; if (snap) { this.o.t.copy(g.t); Object.assign(this.o, { yaw: g.yaw, pitch: g.pitch, d: g.d }); } }
  tween(sec, fn, done) { this.tweens.push({ s: performance.now(), d: sec * 1000, fn, done }); }
  clock() { return this.now + (performance.now() - this.last) / 1000 * this.speed; }
  frame() {
    const p = performance.now(), real = (p - this.last) / 1000; this.last = p; if (document.hidden) return; const dt = Math.min(real, 1) * this.speed; this.now += dt;
    if (this.host.offsetParent === null && !this.host.clientHeight) return;
    for (const t of [...this.tweens]) { const k = Math.min(1, (p - t.s) / t.d); t.fn(k * k * (3 - 2 * k)); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.done?.(); } }
    this.update?.(dt, this.now);
    const o = this.o, g = this.g, k = 1 - Math.exp(-Math.min(real, .1) * 9); o.t.lerp(g.t, k); o.yaw += (g.yaw - o.yaw) * k; o.pitch += (g.pitch - o.pitch) * k; o.d += (g.d - o.d) * k;
    const d = o.d * this.fit, c = Math.cos(o.pitch); this.cam.position.set(o.t.x + d * Math.sin(o.yaw) * c, Math.max(o.t.y + d * Math.sin(o.pitch), .02), o.t.z + d * Math.cos(o.yaw) * c); this.cam.lookAt(o.t);
    this.labels.forEach(l => { const ds = l.s.getWorldPosition(V(0, 0, 0)).distanceTo(this.cam.position); l.s.visible = !!this.showLabels || (l.always && ds > 7); const q = ds * .03; l.s.scale.set(l.w * q, q, 1); });
    const s = Date.now() / 1000 % 43200 - new Date().getTimezoneOffset() * 60; this.clockH[0].rotation.z = -s / 3600 * 6.283; this.clockH[1].rotation.z = -Math.floor(s) / 60 * 6.283; this.clockH[2].rotation.z = -s / 43200 * 6.283;
    if (this.hov) { const r = this.ray(this.hov), a = this.hitP(r, this.drags), b = a || this.hitP(r, [...this.taps, ...this.ptaps]); this.hov = null; this.r.domElement.style.cursor = a ? 'grab' : b ? 'pointer' : ''; this.fp?.hover(r, b); }
    this.fp?.update(Math.min(real, .1));
    this.r.render(this.scene, this.cam);
    const q = this.q; if (q.mode != 'high' && real < .5) { q.t += real; if (++q.n >= 40) { const avg = q.t / q.n; q.t = q.n = 0; this.fps = Math.round(1 / avg); if (avg > .0235 && q.s > q.min) { q.s = Math.max(q.min, q.s * .84); q.hold = p + 5000; q.bad++; this.size(); } else if (avg < .0125 && q.s < q.max && p > q.hold && q.bad < 5) { q.s = Math.min(q.max, q.s * 1.1); q.hold = p + 2500; this.size(); } } }
  }
  /** Graphics quality: 'auto' adapts the resolution to keep the frame rate up. */
  quality(m) { const q = this.q, d = devicePixelRatio || 1; Object.assign(q, { mode: m, max: m == 'low' ? Math.min(d, 1) : m == 'high' ? Math.min(d, 2) : Math.min(d, 1.6), t: 0, n: 0, hold: 0, bad: 0 }); q.min = m == 'high' ? q.max : Math.min(.6, q.max); q.s = m == 'auto' ? Math.min(q.s, q.max) : q.max; const z = m == 'low' ? 1024 : 2048, sh = this.sun.shadow; if (sh.mapSize.x != z) { sh.mapSize.setScalar(z); sh.map?.dispose(); sh.map = null; } this.size(); }
  /* input */
  drag(objs, o) { this.drags.push({ objs: [objs].flat(), ...o }); }
  tap(obj, fn) { this.taps.push({ obj, fn }); }
  ray(e) { const b = this.r.domElement.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); return r; }
  hitP(r, list) { let best = null; for (const it of list) for (const o of it.objs || [it.obj]) { if (!o.parent || !o.visible || !o.parent.visible) continue; const h = r.intersectObject(o, true).find(h => !h.object.isSprite); if (h && (!best || h.distance < best.d)) best = { d: h.distance, it, p: h.point }; } return best; }
  hit(r, list) { let best = null; for (const it of list) for (const o of it.objs || [it.obj]) { if (!o.parent) continue; const h = r.intersectObject(o, true).find(h => !h.object.isSprite); if (h && (!best || h.distance < best.d)) best = { d: h.distance, it }; } return best?.it; }
  input() {
    const el = this.r.domElement, P = new Map(); let act = null, moved = 0, pinch = 0, mid = null; el.style.touchAction = 'none';
    const axisT = (r, d) => { const a = d.axis.clone().normalize(), w = r.ray.origin.clone().sub(d.o), b = r.ray.direction, ab = a.dot(b), q = 1 - ab * ab; return q < 1e-3 ? 0 : (a.dot(w) - ab * b.dot(w)) / q; };
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId); P.set(e.pointerId, e); moved = 0; this.fp?.at(e); if (P.size > 1) { act?.d?.end?.(); act = null; pinch = 0; return; }
      const r = this.ray(e), h = this.hitP(r, this.drags), d = h?.it;
      if (d && !(d.on && !d.on())) { d.o = d.objs[0].getWorldPosition(V(0, 0, 0)); act = { d, s: axisT(r, d), v: d.get() }; d.start?.(); el.style.cursor = 'grabbing'; this.fp?.grab(h.p, d.objs[0]); } else { act = { orbit: 1 }; this.fp?.away(); }
    });
    el.addEventListener('pointermove', e => {
      this.fp?.at(e); const q = P.get(e.pointerId); if (!q) { if (e.pointerType == 'mouse') this.hov = { clientX: e.clientX, clientY: e.clientY }; return; }
      const dx = e.clientX - q.clientX, dy = e.clientY - q.clientY; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, e); const g = this.g;
      const pan = (x, y) => { const s = g.d * .0011 * this.fit; g.t.x -= x * s * Math.cos(g.yaw); g.t.z += x * s * Math.sin(g.yaw); g.t.y = clamp(g.t.y + y * s * Math.cos(g.pitch), -.5, 12); if (g.pitch > .9) { g.t.z -= y * s * Math.cos(g.yaw); } g.t.x = clamp(g.t.x, -11, 11); g.t.z = clamp(g.t.z, -5, 5); };
      if (P.size == 2) { const [a, b] = [...P.values()], l = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), m = [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2]; if (pinch) { g.d = clamp(g.d * pinch / l, .35, 24); pan(m[0] - mid[0], m[1] - mid[1]); } pinch = l; mid = m; return; }
      if (act?.d) { const d = act.d, v = act.v + (axisT(this.ray(e), d) - act.s) * (d.k || 1); d.set(clamp(v, d.min, d.max)); }
      else if (act?.orbit) { if (e.buttons == 2 || e.shiftKey) pan(dx, dy); else { g.yaw = clamp(g.yaw - dx * .006, -2.4, 2.4); g.pitch = clamp(g.pitch + dy * .005, -.35, 1.565); } }
    });
    const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); pinch = 0; if (act?.d) act.d.end?.(moved); this.fp?.release(); if (e.pointerType != 'mouse') this.fp?.at(null); if (moved < 8 && e.type == 'pointerup') { const t = this.hitP(this.ray(e), [...this.taps, ...this.ptaps]); if (t) { this.fp?.press(t.p); t.it.fn(); } } act = null; el.style.cursor = ''; };
    el.addEventListener('pointerleave', () => { this.hov = null; this.fp?.at(null); });
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); this.g.d = clamp(this.g.d * Math.exp(e.deltaY * .0012), .35, 24); }, { passive: false });
  }
  label(obj, text, y = .3, always = false) {
    const w = 30 + text.length * 17, t = canvasTex(w, 48, g => { g.fillStyle = always ? '#17212b' : 'rgba(255,255,255,.94)'; g.beginPath(); g.roundRect(0, 0, w, 48, 10); g.fill(); g.fillStyle = always ? '#fff' : '#17212b'; g.font = '600 27px Archivo,Arial'; g.textAlign = 'center'; g.fillText(text, w / 2, 34); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, fog: false })); s.position.y = y; s.renderOrder = 9; obj.add(s); this.labels.push({ s, w: w / 48, always }); return s;
  }

  /* ---------- Apparatus ---------- */
  stand(h, arm = 0, armY = h - .3) {
    const g = group(rbox(1.5, .16, 1.05, M.iron, 0, .08, 0, .03), cyl(.06, h, M.steel, 0, h / 2 + .1, 0)); g.children[0].position.x = arm > 0 ? .35 : arm < 0 ? -.35 : 0;
    if (arm) g.add(this.boss(arm, armY)); return g;
  }
  boss(arm, y) { const s = Math.sign(arm); return at(group(rbox(.26, .28, .3, M.dark, 0, 0, 0, .04), (() => { const r = cyl(.05, Math.abs(arm), M.steel); r.rotation.z = Math.PI / 2; r.position.set(arm / 2, 0, .0); return r; })(), rod(V(0, 0, .1), V(0, 0, .42), .035, M.brass), box(.2, .05, .05, M.brass, 0, 0, .42), box(.05, .05, .05, M.brass, -s * .15, 0, 0)), 0, y, 0); }
  /** Rule built along +x from its zero mark, face towards +z, graduated edge at -y. */
  rule(len = 100, o = {}) {
    const w = o.w || .28, g = new T.Group(), step = o.piece || 20, px = 20; g.pieces = [];
    for (let a = 0; a < len; a += step) {
      const n = Math.min(step, len - a);
      const t = canvasTex(n * 10 * px, 240, (c, W, H) => {
        c.fillStyle = o.steel ? '#cfd3d6' : '#efd9a4'; c.fillRect(0, 0, W, H);
        if (!o.steel) for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(130,80,20,${srand() * .07})`; c.fillRect(0, srand() * H, W, 1 + srand() * 4); }
        c.fillStyle = '#17120b';
        for (let m = 0; m <= n * 10; m++) { const T10 = (a * 10 + m) % 10 == 0, T5 = (a * 10 + m) % 5 == 0, x = m * px, l = T10 ? 92 : T5 ? 70 : 46; c.fillRect(x - (T10 ? 1.7 : 1.2), H - l, T10 ? 3.4 : 2.4, l); }
        c.font = 'bold 50px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const kx = px * 100 / (240 / w);
        for (let k = 0; k <= n; k++) { const v = a + k, x = k * 10 * px, end = v == 0 || v == len, sh = end ? (v ? -1 : 1) * (o.up ? 24 : 16 * String(v).length) * kx : 0; c.save(); c.translate(x + sh, 88); c.scale(kx, 1); if (o.up) c.rotate(o.up * Math.PI / 2); c.fillText(v, 0, 0); c.restore(); }
      });
      const L = cm(n), body = box(L, w, .06, o.steel ? M.steel : M.paleWood, L / 2, 0, -.032), face = plate(L, w, t, L / 2, 0, .0012), q = group(body, face); face.receiveShadow = true; q.position.x = cm(a); g.add(q); g.pieces.push(q);
    } g.w = w; return g;
  }
  flatRule(len, x, z) { const r = this.rule(len); r.rotation.x = -Math.PI / 2; r.position.set(x, .062, z); return r; }
  screen(w, h, W = 320, H = 130) { const t = canvasTex(W, H, () => { }), p = plate(w, h, t, 0, 0, 0, { basic: true }); let old; p.show = (s, u = '') => { const k = s + u; if (k === old) return; old = k; const g = t.g; g.fillStyle = '#aebba4'; g.fillRect(0, 0, W, H); g.fillStyle = '#141a12'; g.font = `bold ${Math.min(H * .72, (W * (u ? .78 : .94)) / (s.length * .6))}px "DM Mono","Courier New",monospace`; g.textAlign = 'right'; g.fillText(s, W - (u ? W * .2 : 14), H * .76); g.font = `bold ${H * .3}px Arial`; g.fillText(u, W - 10, H * .76); t.needsUpdate = true; }; p.show('0.00'); return p; }
  meter(letter, unit) {
    const g = group(rbox(1.15, 1.35, .34, std('#e4b417', .5), 0, .68, 0, .07), rbox(1, 1.2, .1, std('#25292c', .5), 0, .69, .15, .04)), s = this.screen(.84, .34); s.position.set(0, 1.02, .206); g.add(s);
    const k = cyl(.17, .1, M.black, 0, 0, 0); k.rotation.x = Math.PI / 2; k.position.set(0, .62, .24); g.add(k, box(.03, .15, .02, M.white, .04, .66, .3)); g.rotation.x = -.28; g.position.y = .06; const o = group(g);
    const lt = plate(.2, .2, canvasTex(64, 64, c => { c.fillStyle = '#25292c'; c.fillRect(0, 0, 64, 64); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(32, 32, 27, 0, 7); c.stroke(); c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText(letter, 32, 44); }), -.34, .68, .212); g.add(lt);
    o.sockets = [[.27, .28, .22], [-.27, .28, .22]].map((p, i) => { const m = cyl(.06, .08, i ? M.black : M.red, 0, 0, 0); m.rotation.x = Math.PI / 2; m.position.set(...p); g.add(m); return m; }); o.show = v => s.show(v, unit); return o;
  }
  stopwatch() { const g = group(cyl(.34, .16, M.black, 0, .08, 0), cyl(.29, .02, std('#c8a21a', .4), 0, .165, 0)); const s = this.screen(.44, .2, 320, 140); s.rotation.x = -Math.PI / 2; s.position.set(0, .18, 0); for (const a of [-.6, 0, .6]) { const b = cyl(.05, .1, M.steel); b.rotation.x = Math.PI / 2; b.position.set(Math.sin(a) * .38, .08, -Math.cos(a) * .38); g.add(b); } g.add(s); g.show = v => s.show(v); return g; }
  slotted(r, h, mat = M.brass) { const s = new T.Shape(); s.absarc(0, 0, r, .1, 6.183); s.lineTo(.045, -.03); s.lineTo(0, -.045); s.lineTo(-.02, 0); s.lineTo(0, .045); s.lineTo(.045, .03); const m = mesh(new T.ExtrudeGeometry(s, { depth: h * .9, bevelSize: .008, bevelThickness: h * .05, bevelSegments: 2, curveSegments: 40 }), mat); m.rotation.x = -Math.PI / 2; return group(m); }
  spring(turns = 26, r = .09) { const p = []; for (let i = 0; i <= turns * 16; i++) { const a = i / 16 * 6.2832; p.push(V(Math.cos(a) * r, -i / (turns * 16), Math.sin(a) * r)); } const m = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), turns * 16, .013, 6), M.steel), g = group(m); g.len = l => { m.scale.y = l; }; g.len(.5); return g; }
  beaker(r, h, vols) {
    const b = lathe([[0, 0], [r - .03, 0], [r, .04], [r, h - .06], [r + .05, h], [r + .02, h], [r - .025, h - .06], [r - .025, .05], [0, .04]], M.glassLite), g = group(b); b.castShadow = true;
    const t = canvasTex(256, 512, (c, W, H) => { c.fillStyle = 'rgba(255,255,255,.95)'; c.font = 'bold 34px Arial'; vols.forEach(([v, y]) => { const q = H - y / h * H; c.fillRect(60, q - 2, 60, 4); c.fillText(v, 130, q + 12); }); });
    g.add(new T.Mesh(new T.CylinderGeometry(r + .003, r + .003, h, 20, 1, true, -.6, 1.2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
    g.children[1].position.y = h / 2; const w = cyl(r - .04, 1, M.water, 0, 0, 0, r - .04, 40); g.add(w); g.level = y => { w.scale.y = Math.max(.001, y); w.position.y = .04 + y / 2; }; g.level(h * .5); return g;
  }
  /** Measuring cylinder: vol cm3 over height H cm, smallest division div. */
  measCyl(vol, H, div, big) {
    const r = Math.sqrt(vol / H / Math.PI) / 10, h = cm(H), g = group(lathe([[0, .1], [r, .1], [r + .02, .14], [r + .02, h + .55], [r + .06, h + .62], [r + .03, h + .62], [r, h + .55], [r, .14], [0, .12]], M.glassLite), cyl(r * 2.1, .1, std('#3c6ea5', .4), 0, .05, 0, r * 1.9, 6));
    const y0 = .14, pxH = 2048, t = canvasTex(320, pxH, (c, W) => { c.fillStyle = '#10222e'; const n = Math.round(vol / div); for (let i = 1; i <= n; i++) { const v = i * div, B = Math.abs(v / big - Math.round(v / big)) < 1e-6, m = Math.abs(v / (big / 2) - Math.round(v / (big / 2))) < 1e-6, y = pxH - i / n * pxH; c.fillRect(20, y - 2, B ? 130 : m ? 100 : 70, 4); if (B) { c.font = 'bold 52px Arial'; c.fillText(v, 165, Math.max(42, y + 18)); } } });
    const s = new T.Mesh(new T.CylinderGeometry(r + .023, r + .023, h, 28, 1, true, -.75, 1.5), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); s.position.y = y0 + h / 2; s.renderOrder = 3; g.add(s);
    const w = cyl(r - .004, 1, std('#4fa3c4', .1, 0, { transparent: true, opacity: .72 }), 0, 0, 0, r - .004, 40), men = lathe([[0, 0], [r * .6, .001], [r * .86, .007], [r - .003, .024]], std('#2f86a6', .1, 0, { transparent: true, opacity: .85, side: T.DoubleSide })); w.renderOrder = 1; men.renderOrder = 2; g.add(w, men);
    g.set = v => { const y = v / vol * h; w.scale.y = y; w.position.y = y0 + y / 2; men.position.y = y0 + y; }; g.yOf = v => y0 + v / vol * h; g.r = r; g.set(0); return g;
  }
  thermometer(lo = -10, hi = 110, perDeg = .02) {
    const n = hi - lo, h = n * perDeg, y0 = .32, g = group(cyl(.05, h + .7, M.glassLite, 0, .15 + (h + .7) / 2, 0, .05, 20), cyl(.045, .24, M.red, 0, .16, 0, .045, 20)); g.children[1].castShadow = false;
    const t = canvasTex(256, 4096, (c, W, H) => { c.fillStyle = 'rgba(255,255,250,.9)'; c.fillRect(0, 0, W, H); c.fillStyle = '#111'; for (let i = 0; i <= n; i++) { const v = lo + i, y = H - i / n * H, B = v % 10 == 0, F = v % 5 == 0; c.fillRect(0, y - 3, B ? 120 : F ? 90 : 60, B ? 7 : 5); if (B) { c.font = 'bold 74px Arial'; c.fillText(v, 128, clamp(y + 26, 60, H - 6)); } } });
    const sc = plate(.17, h, t, .062, y0 + h / 2, -.03); g.add(sc); const c = cyl(.015, 1, M.red, 0, 0, 0, .015, 12); c.castShadow = false; g.add(c); g.set = v => { const y = y0 - .06 + (clamp(v, lo, hi) - lo) * perDeg + .06; c.scale.y = y - .2; c.position.y = .2 + (y - .2) / 2; }; g.yOf = v => y0 + (v - lo) * perDeg; g.set(20); return g;
  }
  /** Vernier calipers, reading in mm to 0.1. zero = zero error in mm. */
  calipers(zero = 0) {
    const X0 = .3, st = M.steel, g = group(box(2.05, .17, .03, st, .82, 0, 0));
    const jaw = s => { const h = new T.Shape(); h.moveTo(0, -.08); h.lineTo(0, -.52); h.lineTo(-.05 * s, -.52); h.lineTo(-.18 * s, -.2); h.lineTo(-.18 * s, -.08); return mesh(new T.ExtrudeGeometry(h, { depth: .035, bevelEnabled: false }), st, 0, 0, -.018); };
    g.add(jaw(1), box(.18, .17, .034, st, -.09, 0, 0));
    const t = canvasTex(3300, 200, (c, W, H) => { c.fillStyle = '#d7dbde'; c.fillRect(0, 0, W, H); c.fillStyle = '#0d1013'; for (let i = 0; i <= 160; i++) { const x = 50 + i * 20, l = i % 10 == 0 ? 96 : i % 5 == 0 ? 74 : 52; c.fillRect(x - 1.4, H - l, 2.8, l); if (i % 10 == 0) { c.font = 'bold 54px Arial'; c.textAlign = 'center'; c.fillText(i, x, 64); } } });
    g.add(plate(1.65, .1, t, X0 - .025 + .825, -.035, .0165));
    const sl = group(jaw(-1), box(.62, .1, .036, M.dark, .33, .12, .002), box(.1, .3, .034, st, .06, -.02, -.004), cyl(.035, .08, M.dark, .4, .2, 0)), v = canvasTex(1100, 200, (c, W, H) => { c.fillStyle = '#e6e9eb'; c.fillRect(0, 0, W, H); c.fillStyle = '#0d1013'; for (let i = 0; i <= 10; i++) { const x = 100 + i * 90, l = i % 5 == 0 ? 92 : 62; c.fillRect(x - 2.8, 0, 5.6, l); if (i % 5 == 0) { c.font = 'bold 60px Arial'; c.textAlign = 'center'; c.save(); c.translate(x, 150); c.scale(2.1, 1); c.fillText(i, 0, 0); c.restore(); } } });
    sl.add(plate(.11, .046, v, X0 + zero * .01 + .045, -.108, .0175)); sl.add(box(.36, .075, .03, st, X0 + .06, -.12, 0)); g.add(sl); g.sl = sl; g.set = mm => { sl.position.x = mm * .01; g.mm = mm; }; g.set(0); g.X0 = X0; return g;
  }
  /** Micrometer screw gauge, 0.5 mm pitch, 50 divisions; ticks are real geometry so they stay sharp at any zoom. */
  micrometer(zero = 0) {
    const g = new T.Group(), arc = new T.Shape(); arc.absarc(0, 0, .42, Math.PI, 2 * Math.PI); arc.absarc(0, 0, .3, 2 * Math.PI, Math.PI, true); const f = mesh(new T.ExtrudeGeometry(arc, { depth: .07, bevelSize: .015, bevelThickness: .015, curveSegments: 40 }), std('#2f5f57', .5), .12, -.02, -.035); g.add(f);
    const hc = (r, l, m, x, r2) => { const c = cyl(r, l, m, 0, 0, 0, r2); c.rotation.z = -Math.PI / 2; c.position.x = x; return c; };
    g.add(hc(.034, .16, M.steel, -.2 + .12), hc(.06, .14, M.steel, -.3 + .06)); g.add(hc(.08, .16, M.steel, .5)); const X0 = .62, R = .082; g.add(hc(R, .6, M.steel, X0 + .24));
    const sp = hc(.034, .5, M.steel, .25); g.add(sp); const ink = M.ink, tk = (w, h, x, y, r) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .0008), ink); const a = y / r; m.position.set(x, Math.sin(a) * r, Math.cos(a) * r); m.rotation.x = -a; return m; };
    g.add(tk(.3, .0014, X0 + .15, 0, R + .0004)); for (let i = 0; i <= 50; i++) { const top = i % 2 == 0, l = top ? (i % 10 == 0 ? .034 : .022) : .02; g.add(tk(.0013, l, X0 + i * .005, (top ? 1 : -1) * l / 2, R + .0004)); }
    const num = (s, w, dark = '#0d1013') => { const m = new T.Mesh(new T.PlaneGeometry(w * 1.3, w), new T.MeshBasicMaterial({ map: canvasTex(84, 64, c => { c.fillStyle = dark; c.font = 'bold 56px Arial'; c.textAlign = 'center'; c.fillText(s, 42, 52); }), transparent: true, depthWrite: false })); return m; };
    for (let i = 0; i <= 25; i += 5) { const n = num(i, .025), a = .055 / R; n.position.set(X0 + i * .01, Math.sin(a) * (R + .002), Math.cos(a) * (R + .002)); n.rotation.x = -a; g.add(n); }
    const th = new T.Group(), Rt = .1; th.add(hc(R + .003, .045, M.steel, .0225, Rt)); th.add(hc(Rt, .34, M.steel, .215)); const kn = hc(Rt + .003, .16, M.dark, .3); th.add(kn, hc(.05, .1, M.dark, .43));
    for (let i = 0; i < 50; i++) { const a = i / 50 * 6.28319, l = i % 5 == 0 ? .05 : .032, m = new T.Mesh(new T.BoxGeometry(l, .0013, .0008), ink); const slope = (Rt - R - .003) / .045, xm = l / 2 > .045 ? .0225 : l / 2, rr = R + .004 + slope * Math.min(xm, .045); m.position.set(l / 2 + .001, Math.sin(a) * rr, Math.cos(a) * rr); m.rotation.set(-a, 0, 0); m.rotation.order = 'XYZ'; const inn = new T.Group(); m.position.set(l / 2 + .001, 0, rr + .0004); m.rotation.set(0, -Math.atan(slope) * .98, 0); inn.add(m); inn.rotation.x = -a; th.add(inn); if (i % 5 == 0) { const n = num(i, .027), q = new T.Group(); n.position.set(.08, 0, Rt + .002); q.add(n); q.rotation.x = -a; th.add(q); } }
    g.add(th); g.set = mm => { const r = mm + zero; sp.position.x = mm * .01 + .25; th.position.x = X0 + r * .01; th.rotation.x = r / .5 * 6.283185; g.mm = mm; }; g.set(0); g.X0 = X0; return g;
  }
  balance() { const g = group(rbox(1.9, .34, 2, std('#e8e9e6', .45), 0, .17, 0, .07), cyl(.7, .06, M.steel, 0, .4, -.18), cyl(.1, .06, M.dark, 0, .36, -.18)), s = this.screen(.9, .27); s.position.set(0, .45, .82); s.rotation.x = -.9; const p = rbox(1.1, .4, .14, M.black, 0, .39, .775, .03); p.rotation.x = -.9; g.add(p, s); g.show = v => s.show(v, 'g'); return g; }
  protractor(r = 2.2, o = {}) { const t = canvasTex(2048, 2048, (c, W) => { const R = W / 2; c.translate(R, R); c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.arc(0, 0, R - 4, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = '#1b2733'; for (let i = 0; i < 360; i++) { const a = i * Math.PI / 180, l = i % 10 == 0 ? 72 : i % 5 == 0 ? 54 : 34; c.lineWidth = i % 10 == 0 ? 4 : 2.6; c.beginPath(); c.moveTo(Math.sin(a) * (R - 14), -Math.cos(a) * (R - 14)); c.lineTo(Math.sin(a) * (R - 14 - l), -Math.cos(a) * (R - 14 - l)); c.stroke(); if (i % 10 == 0) { const q = i % 180, v = q > 90 ? 180 - q : q; c.save(); c.rotate(a); c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText(v, 0, -(R - 128)); c.restore(); } } c.lineWidth = 3; c.setLineDash([18, 12]); c.beginPath(); c.moveTo(0, -R + 150); c.lineTo(0, R - 150); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(-R + 150, 0); c.lineTo(R - 150, 0); c.stroke(); }); const m = new T.Mesh(new T.CircleGeometry(r, 72), std('#fff', .8, 0, { map: t })); m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); m.receiveShadow = true; return m; }
}

/* ---------- Circuits: real wiring, solved by nodal analysis ---------- */
export class Circuit {
  constructor(lab) { this.lab = lab; this.t = {}; this.e = []; this.leads = []; this.sel = null; this.grp = lab.add(new T.Group()); }
  term(id, parent, x, y, z, col = M.brass) { const m = group(cyl(.05, .16, col, 0, .08, 0), ball(.075, col, 0, .18, 0)); m.position.set(x, y, z); const h = ball(.24, new T.MeshBasicMaterial({ visible: false }), 0, .12, 0); m.add(h); parent.add(m); return this.reg(id, m, .18); }
  reg(id, m, dy = 0) { if (!dy) { const h = ball(.17, new T.MeshBasicMaterial({ visible: false })); m.add(h); } this.t[id] = { m, dy, id }; this.lab.tap(m, () => this.pick(id)); return m; }
  pos(id) { const t = this.t[id], p = t.m.getWorldPosition(V(0, 0, 0)); p.y += t.dy; return p; }
  pick(id) { if (this.locked) return; if (this.ring) { this.grp.remove(this.ring); this.ring = null; } if (this.sel == null) { this.sel = id; this.ring = new T.Mesh(new T.TorusGeometry(.17, .025, 10, 30), new T.MeshBasicMaterial({ color: '#ffd400', depthTest: false })); this.ring.position.copy(this.pos(id)); this.ring.rotation.x = -1; this.ring.renderOrder = 8; this.grp.add(this.ring); this.onsel?.(id); } else { if (this.sel != id) this.join(this.sel, id); this.sel = null; } }
  join(a, b) { const i = this.leads.findIndex(l => (l.a == a && l.b == b) || (l.a == b && l.b == a)); if (i >= 0) return this.cut(i); const l = { a, b, c: ['red', 'black', 'blue', 'yellow'][this.leads.length % 4] }; this.leads.push(l); this.draw(l); this.onchange?.(); }
  cut(i) { const l = this.leads[i]; this.grp.remove(l.m); l.m.geometry.dispose(); this.leads.splice(i, 1); this.onchange?.(); }
  clearLeads() { while (this.leads.length) this.cut(0); }
  draw(l) { if (l.m) { this.grp.remove(l.m); l.m.children?.forEach(c => c.geometry?.dispose()); } const p = this.pos(l.a), q = this.pos(l.b), d = p.distanceTo(q), k = this.leads.indexOf(l), lift = .14 + d * .05, m = p.clone().lerp(q, .5); m.y = Math.max(p.y, q.y) + lift * .3; m.z += .5 + (k % 3) * .22 + d * .05; const a1 = p.clone().lerp(m, .35), b1 = q.clone().lerp(m, .35); a1.y += lift * .75; b1.y += lift * .75; l.m = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([p, a1, m, b1, q]), 40, .032, 8), M[l.c]); this.grp.add(l.m); l.tapped || (l.tapped = 1); }
  redraw(id) { this.leads.forEach(l => { if (l.a == id || l.b == id) this.draw(l); }); }
  el(o) { this.e.push(o); return o; }
  solve() {
    const par = {}, find = x => par[x] === x ? x : (par[x] = find(par[x])); Object.keys(this.t).forEach(k => par[k] = k); this.leads.forEach(l => par[find(l.a)] = find(l.b));
    const ids = [...new Set(Object.keys(this.t).map(find))], ix = Object.fromEntries(ids.map((k, i) => [k, i])), n = ids.length, A = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n + 1); r[i] = 1e-10; return r; });
    for (const e of this.e) { const r = typeof e.r == 'function' ? e.r() : e.r; e._r = r; if (!isFinite(r)) continue; const a = ix[find(e.a)], b = ix[find(e.b)], g = 1 / r; A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g; if (e.emf) { A[a][n] += e.emf * g; A[b][n] -= e.emf * g; } }
    for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;[A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < n; j++) if (j != i) { const f = A[j][i] / A[i][i]; if (f) for (let k = i; k <= n; k++) A[j][k] -= f * A[i][k]; } }
    const v = A.map((r, i) => r[n] / r[i]); for (const e of this.e) { const dv = v[ix[find(e.a)]] - v[ix[find(e.b)]]; e.v = dv; e.i = isFinite(e._r) ? (dv - (e.emf || 0)) / e._r : 0; }
  }
}
