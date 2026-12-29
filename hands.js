// First-person hands: rigged hand models that reach, point, pinch and hold apparatus.
import { T, clamp } from './engine.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const V = (x, y, z) => new T.Vector3(x, y, z), F4 = ['index', 'middle', 'ring', 'pinky'], Q = new T.Quaternion(), AX = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
/** f: curl of the four fingers (0 straight, 1 fist). t: thumb [across the palm, knuckle bend, tip bend]. s: how far the fingers close together. */
export const POSE = {
  relax: { f: [.3, .38, .45, .52], t: [.35, .2, .2], s: 1 }, point: { f: [.08, .72, .8, .86], t: [.75, .4, .45], s: 1 }, ready: { f: [.34, .56, .66, .74], t: [.5, .15, .2], s: 1 },
  pinch: { f: [.56, .64, .72, .8], t: [.78, .3, .35], s: 1 }, hold: { f: [.42, .46, .5, .56], t: [.95, .25, .35], s: .6 }, press: { f: [.46, .5, .54, .6], t: [1.1, .5, .8], s: .6 }
};
export const CAL = { fx: -1, k: [1.45, 1.6, .9], tm: [[-.3, .8, 0], [0, 0, 0]], tk: [-.9, -1], sp: [-.07, 0, .14, .3] };
export class Hand {
  static CAL = CAL;
  constructor(gltf, left, mat) {
    const g = this.g = new T.Group(), fix = new T.Group(), s = gltf.scene, B = n => s.getObjectByName(n), w = B('wrist'); this.left = left; s.updateMatrixWorld(true);
    const chain = n => { let p = w; return n.map(k => { const b = B(k); p.attach(b); p = b; b.userData.q = b.quaternion.clone(); return b; }); };
    this.th = chain(['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']);
    this.fi = F4.map(f => chain(['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(k => `${f}-finger-${k}`)));
    s.position.copy(w.position).negate(); fix.add(s); fix.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))); fix.scale.setScalar(10); g.add(fix);
    s.traverse(o => { if (o.isSkinnedMesh) { o.material = mat; o.frustumCulled = false; o.castShadow = true; this.mesh = o; } });
    this.cur = structuredClone(POSE.relax); this.want = POSE.relax; this.apply();
  }
  ease(k) { const c = this.cur, w = this.want; c.f.forEach((v, i) => c.f[i] = v + (w.f[i] - v) * k); c.t.forEach((v, i) => c.t[i] = v + (w.t[i] - v) * k); c.s = (c.s || 0) + ((w.s || 0) - (c.s || 0)) * k; this.apply(); }
  snap(p) { this.want = p; this.cur = structuredClone(p); this.apply(); }
  apply() {
    const c = this.cur, rot = (b, ax, a) => b.quaternion.copy(b.userData.q).multiply(Q.setFromAxisAngle(AX[ax], a)), m = this.left ? -1 : 1;
    this.fi.forEach((b, i) => { b[1].quaternion.copy(b[1].userData.q).multiply(Q.setFromAxisAngle(AX[1], CAL.sp[i] * (c.s || 0) * m)).multiply(Q.setFromAxisAngle(AX[0], CAL.fx * c.f[i] * CAL.k[0])); rot(b[2], 0, CAL.fx * c.f[i] * CAL.k[1]); rot(b[3], 0, CAL.fx * c.f[i] * CAL.k[2]); });
    const t = this.th, o = c.t[0]; t[0].quaternion.copy(t[0].userData.q); CAL.tm[0].forEach((a, i) => a && t[0].quaternion.multiply(Q.setFromAxisAngle(AX[i], a * o * (i ? m : 1))));
    rot(t[1], 0, CAL.tk[0] * c.t[1]); CAL.tm[1].forEach((a, i) => a && t[1].quaternion.multiply(Q.setFromAxisAngle(AX[i], a * o * (i ? m : 1)))); rot(t[2], 0, CAL.tk[1] * c.t[2]);
  }
  tip(i) { return (i < 0 ? this.th[3] : this.fi[i][4]).getWorldPosition(V(0, 0, 0)); }
}
const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
export const loadHands = async mat => { const l = new GLTFLoader(), d = await (await fetch('hands.json')).json(), [r, le] = await Promise.all([l.parseAsync(bin(d.r), ''), l.parseAsync(bin(d.l), '')]); return [new Hand(r, false, mat), new Hand(le, true, mat)]; };

/**
 * Both hands, drawn close to the camera at a fixed angle so they never swing or stretch.
 * The right index fingertip sits exactly on the pointer. It pinches while you drag and dips when you click.
 * The left hand waits in the corner, or holds the stopwatch.
 */
export const VM = { x: [[-.93, .32, .18], [.12, -.2, -.97], [-.35, -.92, .14]], p: [-.2, -1.02, -.32], f: [-.3, .82, -.5], n: [.2, .5, .85] };
export class Hands {
  constructor(L) { this.L = L; this.on = true; this.tl = V(9, -9, 0); this.dip = 0; }
  async init() {
    const L = this.L, glove = new T.MeshStandardMaterial({ color: '#2d7dd2', roughness: .38, envMapIntensity: .9 });
    const fade = new T.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 4, height: 64 })), g = fade.image.getContext('2d'), gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); fade.needsUpdate = true;
    const coat = new T.MeshStandardMaterial({ color: '#f4f2ec', roughness: .9, alphaMap: fade, transparent: true });
    [this.R, this.Lh] = await loadHands(glove);
    const tube = (r1, r2, open) => { const q = new T.CylinderGeometry(r2, r1, 1, 22, 1, open); q.rotateX(Math.PI / 2); q.translate(0, 0, .5); return q; };
    const vm = this.vm = new T.Group(); vm.visible = false; L.cam.add(vm);
    for (const h of [this.R, this.Lh]) {
      const a = h.arm = new T.Group(), cuff = new T.Mesh(tube(.285, .34), glove), rim = new T.Mesh(new T.TorusGeometry(.345, .035, 8, 22), glove), sl = new T.Mesh(tube(.38, .43, true), coat), hem = new T.Mesh(new T.TorusGeometry(.39, .05, 8, 22), new T.MeshStandardMaterial({ color: '#f4f2ec', roughness: .9 }));
      cuff.scale.set(1.08, .74, .95); cuff.position.z = -.12; rim.scale.set(1.08, .74, 1); rim.position.z = .82; sl.scale.set(1.08, .8, 2.6); sl.position.z = .66; hem.scale.set(1.08, .8, 1); hem.position.z = .68;
      a.add(cuff, rim, sl, hem); a.position.set(h.left ? -.04 : .04, -.16, 0); h.g.add(a); h.g.traverse(o => { o.castShadow = o.receiveShadow = false; }); vm.add(h.g);
    }
    const wg = this.wg = new T.Group(), w = this.watch = L.stopwatch(); w.rotation.x = 1.15; w.traverse(o => { o.castShadow = o.receiveShadow = false; }); wg.add(w); wg.visible = false; vm.add(wg);
    this.aim(); this.ready = true; this.hold(this.holding);
  }
  /** Fixed hand angles, in camera space. The left hand mirrors the right. */
  aim() { const q = m => { const z = V(-VM.f[0] * m, -VM.f[1], -VM.f[2]).normalize(), y = V(VM.n[0] * m, VM.n[1], VM.n[2]); y.addScaledVector(z, -y.dot(z)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); }; this.qR = q(1); this.qL = q(-1); this.R.g.quaternion.copy(this.qR); }
  set(on) { this.on = on; if (this.ready && !on) this.vm.visible = false; }
  /** Put the stopwatch in the left hand (true), or take it away. */
  hold(yes) {
    this.holding = !!yes; if (!this.ready) return; const h = this.Lh; this.wg.visible = this.holding;
    if (this.holding) { this.wg.add(h.g); h.g.visible = true; h.snap(POSE.hold); h.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...VM.x.map(v => V(...v).normalize()))); h.g.position.set(...VM.p); }
    else { this.vm.add(h.g); h.g.visible = false; }
  }
  thumb() { if (this.holding && this.ready) { this.Lh.snap(POSE.press); this.Lh.want = POSE.hold; this.tw = 1; } }
  at(e) { this.ptr = e ? { x: e.clientX, y: e.clientY } : null; if (!e) this.hot = this.pin = false; }
  hover(r, hit) { this.hot = !!hit; }
  grab() { this.pin = true; }
  release() { this.pin = false; }
  press() { this.dip = 1; }
  away() { } carry() { }
  update(dt) {
    if (!this.ready) return; const L = this.L, cam = L.cam, vm = this.vm, D = 1.3, a = cam.aspect, s = a < .9 ? .075 : .092, hv = Math.tan(cam.fov * Math.PI / 360) * D / s, hw = hv * a;
    vm.visible = this.on && !this.gone && L.o.d * L.fit >= 2.6; if (!vm.visible) return; cam.updateMatrixWorld(); vm.position.set(0, 0, -D); vm.scale.setScalar(s);
    const low = -.56 + Math.min(.6, (L.pad || 0) / (L.host.clientHeight || 600) * 1.9), k = 1 - Math.exp(-dt * 14), R = this.R, tip = h => { h.g.position.set(0, 0, 0); h.g.updateMatrixWorld(true); return vm.worldToLocal(h.tip(0)); };
    let t; if (this.ptr) { const b = L.r.domElement.getBoundingClientRect(), v = cam.worldToLocal(V((this.ptr.x - b.left) / b.width * 2 - 1, 1 - (this.ptr.y - b.top) / b.height * 2, .5).unproject(cam)); v.multiplyScalar(-D / v.z); t = V(v.x / s, v.y / s, 0); } else t = V(this.tl.x == 9 ? hw * .5 : this.tl.x, -hv * 1.7, 0);
    this.dip = Math.max(0, this.dip - dt * 4.5); R.want = !this.ptr ? POSE.relax : this.pin || this.dip > 0 ? POSE.pinch : this.hot ? POSE.ready : POSE.point; R.ease(k);
    if (this.tl.x == 9 || (this.ptr && this.tl.y < -hv * 1.3)) this.tl.set(t.x, Math.min(t.y, -hv * 1.05), 0); this.tl.lerp(t, 1 - Math.exp(-dt * (this.ptr ? 30 : 7))); vm.updateMatrixWorld(true); const o = tip(R); this.w = (this.w || 0) + ((this.pin ? 1 : 0) - (this.w || 0)) * k;
    if (this.w > .01) { let top = -1e9; for (const f of R.fi) for (const j of [1, 2, 3, 4]) top = Math.max(top, vm.worldToLocal(f[j].getWorldPosition(V(0, 0, 0))).y); const mid = vm.worldToLocal(R.tip(0)).lerp(vm.worldToLocal(R.tip(-1)), .5); o.lerp(V(mid.x, top + .08, o.z), this.w); }
    R.g.position.copy(this.tl).sub(o); R.g.position.z -= Math.sin(this.dip * Math.PI) * .22;
    if (this.holding) { this.wg.scale.setScalar(a < .9 ? 1.8 : 2); this.wg.position.set(-hw * (a < .9 ? .66 : .84), hv * (-.34 + Math.min(.3, (L.pad || 0) / (L.host.clientHeight || 600) * .8)), 0); this.Lh.ease(k * .6); if (this.tw > 0) { this.tw -= dt * 5; this.watch.position.z = -Math.sin(Math.max(0, this.tw) * 3.14) * .04; } }
  }
}
