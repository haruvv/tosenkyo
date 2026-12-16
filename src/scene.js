// ---------- renderer & scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a120d);
scene.fog = new THREE.Fog(0x1a120d, 2.6, 6.5);
const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 20);
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.9 ? 52 : 38;
  camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize); ro.observe(stage);

function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);

// tatami
const tatami = tex(512, 1024, (g, w, h) => {
  g.fillStyle = '#a99459'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${y % 6 ? '60,50,20' : '230,215,150'},${rnd(.08, .2)})`; g.fillRect(0, y, w, 1.5); }
  g.fillStyle = '#1d2a22'; g.fillRect(0, 0, 30, h); g.fillRect(w - 30, 0, 30, h);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
}, [6, 3]);
const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: tatami, roughness: .9 }));
floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.y = -0.002; floorMesh.receiveShadow = true;
scene.add(floorMesh);
// 緋毛氈
const mosen = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#a3241c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,120,90,.08)' : 'rgba(40,0,0,.12)'; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
}, [3, 5]);
const mosenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3), new THREE.MeshStandardMaterial({ map: mosen, roughness: 1 }));
mosenMesh.rotation.x = -Math.PI / 2; mosenMesh.position.set(0, -0.0005, 0.4); mosenMesh.receiveShadow = true;
scene.add(mosenMesh);

// 金屏風
const byobuTex = tex(1536, 512, (g, w, h) => {
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
    const l = rnd(58, 68); g.fillStyle = `hsl(42,${rnd(55, 70)}%,${l}%)`; g.fillRect(x, y, 64, 64);
    g.strokeStyle = 'rgba(120,80,20,.25)'; g.strokeRect(x + .5, y + .5, 63, 63);
  }
  // clouds
  g.fillStyle = 'rgba(255,240,190,.35)';
  [[200, 120, 260], [760, 90, 320], [1250, 160, 240], [500, 400, 300], [1100, 430, 260]].forEach(([x, y, r]) => {
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (k - 2) * r * .3, y + Math.sin(k) * 12, r * .28, 30, 0, 0, 7); g.fill(); }
  });
  // pine
  g.strokeStyle = '#4a3420'; g.lineCap = 'round';
  g.lineWidth = 34; g.beginPath(); g.moveTo(1040, 512); g.bezierCurveTo(1000, 380, 1120, 300, 1010, 170); g.stroke();
  g.lineWidth = 14; g.beginPath(); g.moveTo(1030, 260); g.bezierCurveTo(900, 230, 820, 260, 700, 220); g.stroke();
  g.beginPath(); g.moveTo(1040, 330); g.bezierCurveTo(1150, 310, 1240, 330, 1330, 290); g.stroke();
  g.fillStyle = '#2f5a3a';
  [[720, 210], [820, 235], [920, 215], [1000, 160], [1060, 120], [1180, 300], [1300, 275], [1250, 320]].forEach(([x, y]) => {
    g.beginPath(); g.ellipse(x, y, 70, 26, rnd(-.2, .2), 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,40,25,.6)'; g.lineWidth = 2;
    for (let k = -60; k < 60; k += 8) { g.beginPath(); g.moveTo(x + k, y + 18); g.lineTo(x + k * .8, y - 18); g.stroke(); }
  });
  // water
  g.strokeStyle = '#2b5a8a'; g.lineWidth = 10;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, 470 + k * 14); for (let x = 0; x < 800; x += 40) g.quadraticCurveTo(x + 20, 455 + k * 14, x + 40, 470 + k * 14); g.stroke(); }
});
const byobu = new THREE.Group();
const PW = 0.42, PH = 0.95, NP = 6;
for (let i = 0; i < NP; i++) {
  const geo = new THREE.PlaneGeometry(PW, PH);
  const uv = geo.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / NP);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: byobuTex, roughness: .45, metalness: .55 }));
  const ang = (i % 2 ? -1 : 1) * 0.35;
  m.rotation.y = ang;
  m.position.set((i - (NP - 1) / 2) * PW * Math.cos(.35), PH / 2 + .02, (i % 2 ? .07 : 0));
  m.receiveShadow = true;
  byobu.add(m);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(PW + .01, PH + .02, .012), new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: .4 }));
  frame.position.copy(m.position); frame.rotation.y = ang; frame.translateZ(-.008); byobu.add(frame);
}
byobu.position.set(0, 0, -1.25);
scene.add(byobu);

// lights
scene.add(new THREE.HemisphereLight(0xffe7c2, 0x3a1a10, 0.75));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
sun.position.set(0.9, 2.2, 1.2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -.9, right: .9, top: .9, bottom: -.9, near: .5, far: 5 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
scene.add(sun);
const andon = new THREE.PointLight(0xffb070, 1.2, 3, 1.5);
andon.position.set(-0.9, 0.5, 0.2); scene.add(andon);

// ---------- 枕 (桐箱 9×9×18cm) ----------
const M = sim.G.makura;
const kiriTex = (seed) => tex(256, 512, (g, w, h) => {
  g.fillStyle = '#e9d6b0'; g.fillRect(0, 0, w, h);
  // straight paulownia grain
  for (let x = 0; x < w; x += rnd(2, 6)) {
    g.strokeStyle = `rgba(${Math.random() < .5 ? '150,110,60' : '255,245,220'},${rnd(.05, .22)})`; g.lineWidth = rnd(.6, 2.2);
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-5, 5), h * .33, x + rnd(-5, 5), h * .66, x + rnd(-3, 3), h); g.stroke();
  }
  // lid seam
  g.fillStyle = 'rgba(90,60,25,.55)'; g.fillRect(0, h * .13, w, 2.5);
  g.fillStyle = 'rgba(255,250,235,.5)'; g.fillRect(0, h * .13 + 2.5, w, 1.5);
});
const kiriTop = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#ecdab6'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += rnd(2, 6)) { g.strokeStyle = `rgba(150,110,60,${rnd(.05, .2)})`; g.lineWidth = rnd(.6, 2); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(-4, 4), h); g.stroke(); }
});
const lacquer = new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: .25, metalness: .1 });
const kiriSide = () => new THREE.MeshStandardMaterial({ map: kiriTex(), roughness: .78 });
const kiriCap = new THREE.MeshStandardMaterial({ map: kiriTop, roughness: .78 });
const makuraMesh = new THREE.Group();
const mk = new THREE.Mesh(new THREE.BoxGeometry(M.hx * 2, M.hy * 2, M.hz * 2), [kiriSide(), kiriSide(), kiriCap, kiriCap, kiriSide(), kiriSide()]);
mk.castShadow = mk.receiveShadow = true; makuraMesh.add(mk);
{
  // 真田紐 tied round the box, knot on the front
  const cordM = new THREE.MeshStandardMaterial({ color: 0x6b2a7a, roughness: .85 });
  const e = .0012, hh = .007;
  for (const [sx, sz, wx, wz] of [[0, 1, M.hx * 2 + e * 2, e], [0, -1, M.hx * 2 + e * 2, e], [1, 0, e, M.hz * 2 + e * 2], [-1, 0, e, M.hz * 2 + e * 2]]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(wx, hh * 2, wz), cordM);
    c.position.set(sx * (M.hx + e / 2), -.012, sz * (M.hz + e / 2)); makuraMesh.add(c);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.0075, 12, 8), cordM); knot.scale.set(1.3, 1, .6); knot.position.set(0, -.012, M.hz + .004); makuraMesh.add(knot);
  for (const s of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.007, .038, .002), cordM);
    tail.position.set(s * .008, -.034, M.hz + .003); tail.rotation.z = s * .22; makuraMesh.add(tail);
  }
}
scene.add(makuraMesh);

// ---------- 蝶 (銀杏形 9×9cm、両脇に鈴) ----------
const chouMesh = new THREE.Group();
{
  const K = sim.G.chou, cy = sim.chou.comY, baseH = K.baseH;
  const sx = K.leafHx * 2 / 0.058, sy = K.leafH / 0.052;
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(-0.012, 0.012, -0.03, 0.026, -0.029, 0.044);
  leaf.quadraticCurveTo(-0.022, 0.052, -0.01, 0.05);
  leaf.quadraticCurveTo(-0.003, 0.049, 0, 0.043);
  leaf.quadraticCurveTo(0.003, 0.049, 0.01, 0.05);
  leaf.quadraticCurveTo(0.022, 0.052, 0.029, 0.044);
  leaf.bezierCurveTo(0.03, 0.026, 0.012, 0.012, 0, 0);
  const lt = tex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f4d98a'); gr.addColorStop(1, '#c4933a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,70,10,.45)'; g.lineWidth = 2;
    for (let a = -1.2; a <= 1.2; a += .15) { g.beginPath(); g.moveTo(w / 2, h * .95); g.lineTo(w / 2 + Math.sin(a) * w * .6, h * .95 - Math.cos(a) * h); g.stroke(); }
    g.fillStyle = '#b8261c'; g.beginPath(); g.arc(w / 2, h * .42, 34, 0, 7); g.fill();
    g.fillStyle = '#f7efe0'; g.beginPath(); g.arc(w / 2, h * .42, 14, 0, 7); g.fill();
  });
  lt.flipY = true; lt.wrapS = lt.wrapT = THREE.ClampToEdgeWrapping;
  lt.repeat.set(1 / 0.062, 1 / 0.056); lt.offset.set(0.5, 0);
  const lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.005, bevelEnabled: false, curveSegments: 12 });
  lg.translate(0, 0, -0.0025); lg.scale(sx, sy, 1);
  const lm = new THREE.Mesh(lg, [new THREE.MeshStandardMaterial({ map: lt, metalness: .12, roughness: .55 }), new THREE.MeshStandardMaterial({ color: 0x8a6420, metalness: .5, roughness: .5 })]);
  lm.position.y = baseH - cy - 0.001; lm.castShadow = true; chouMesh.add(lm);
  const base = new THREE.Mesh(new THREE.BoxGeometry(K.baseHx * 2, baseH, K.baseHz * 2), lacquer);
  base.position.y = baseH / 2 - cy; base.castShadow = true; chouMesh.add(base);
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b550, metalness: .9, roughness: .25 });
  const cord = new THREE.MeshStandardMaterial({ color: 0xc8372a, roughness: .8 });
  for (const s of [-1, 1]) {
    const x = s * K.leafHx * .8, top = baseH + K.leafH * .62 - cy, len = .03;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.0008, .0008, len, 6), cord);
    c.position.set(x, top - len / 2, .0045); chouMesh.add(c);
    const b = new THREE.Mesh(new THREE.SphereGeometry(.0058, 14, 10), gold); b.position.set(x, top - len - .004, .0045); b.castShadow = true; chouMesh.add(b);
  }
}
scene.add(chouMesh);

// ---------- 扇 ----------
const F = sim.G.fan;
const fanMesh = new THREE.Group();
{
  const zc = -sim.fan.comZ;
  const paper = tex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6dc8a'); gr.addColorStop(1, '#caa04a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // 青海波 on the inner part
    const R = 26;
    for (let row = 0; row < 7; row++) for (let i = -1; i < w / R / 2 + 2; i++) {
      const cx = i * R * 2 + (row % 2) * R, cyy = h * .52 + row * R * .55;
      for (let k = 4; k > 0; k--) { g.beginPath(); g.arc(cx, cyy, R * k / 4, Math.PI, 0); g.fillStyle = k % 2 ? '#1f4f8c' : '#f3ecdc'; g.fill(); }
    }
    g.fillStyle = '#c3281f'; g.beginPath(); g.arc(w / 2, h * .3, 42, 0, 7); g.fill();
    g.fillStyle = '#5a3a14'; g.fillRect(0, 0, w, 5);
  });
  const segN = 50, radN = 6, pos = [], uv = [], idx = [];
  for (let a = 0; a <= segN; a++) {
    const phi = -F.theta / 2 + F.theta * a / segN, pl = (a % 2 ? 1 : -1) * 0.0022;
    for (let b = 0; b <= radN; b++) {
      const r = F.r + (F.R - F.r) * b / radN;
      pos.push(r * Math.sin(phi), pl * (r / F.R), r * Math.cos(phi) + zc);
      uv.push(a / segN, 1 - b / radN);
    }
  }
  for (let a = 0; a < segN; a++) for (let b = 0; b < radN; b++) {
    const i = a * (radN + 1) + b, j = i + radN + 1;
    idx.push(i, j, i + 1, i + 1, j, j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const pm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paper, side: THREE.DoubleSide, roughness: .6, metalness: .15 }));
  pm.castShadow = true; fanMesh.add(pm);
  const bamboo = new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: .5 });
  const ribs = 26;
  for (let k = 0; k <= ribs; k++) {
    const phi = -F.theta / 2 + F.theta * k / ribs, outer = k === 0 || k === ribs;
    const len = outer ? F.R : F.r + .01;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(outer ? .006 : .0028, outer ? .003 : .0015, len), bamboo);
    rib.position.set(Math.sin(phi) * len / 2, outer ? .0012 : -.001, Math.cos(phi) * len / 2 + zc);
    rib.rotation.y = phi; rib.castShadow = outer; fanMesh.add(rib);
  }
  const kaname = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .008, 16), new THREE.MeshStandardMaterial({ color: 0xcfcfd4, metalness: .9, roughness: .3 }));
  kaname.position.set(0, 0, zc); fanMesh.add(kaname);
}
scene.add(fanMesh);

// aim guide
const aimGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .002, 0), new THREE.Vector3(0, .002, -1)]);
const aimLine = new THREE.Line(aimGeo, new THREE.LineDashedMaterial({ color: 0xffe9b0, dashSize: .03, gapSize: .025, transparent: true, opacity: .55 }));
aimLine.computeLineDistances(); aimLine.visible = false; scene.add(aimLine);

function sync() {
  for (const [m, b] of [[makuraMesh, sim.makura], [chouMesh, sim.chou], [fanMesh, sim.fan]]) {
    m.position.copy(b.position); m.quaternion.copy(b.quaternion);
  }
}

// ---------- sound ----------
let ac = null;
function audio() {
  try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); else if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; }
}
const lastSnd = {};
function bell(v) {
  if (!ac || muted) return; const t = ac.currentTime;
  if (lastSnd.bell && t - lastSnd.bell < .08) return; lastSnd.bell = t;
  const g = ac.createGain(); g.gain.setValueAtTime(Math.min(.08, .02 + v * .11), t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4); g.connect(ac.destination);
  for (const f of [3100, 4600, 6300]) { const o = ac.createOscillator(); o.frequency.value = f * rnd(.97, 1.03); o.connect(g); o.start(t); o.stop(t + 1.4); }
}
function tap(v) {
  if (!ac || muted) return; const t = ac.currentTime;
  if (lastSnd.tap && t - lastSnd.tap < .06) return; lastSnd.tap = t;
  const n = ac.createBufferSource(), buf = ac.createBuffer(1, 2400, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  n.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
  const g = ac.createGain(); g.gain.value = Math.min(.5, v * .35);
  n.connect(f).connect(g).connect(ac.destination); n.start(t);
}



// ---------- 図: 実物と同じ3Dの道具を並べて撮る ----------
const qAx = (x, y, z, deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z).normalize(), deg * Math.PI / 180);
const qMul = (...qs) => qs.reduce((a, b) => a.clone().multiply(b));
const TOP = M.hy * 2, CHH = sim.G.chou.baseH + sim.G.chou.leafH;
const pose = {
  makura: () => ({ p: [0, M.hy, 0], q: new THREE.Quaternion() }),
  makuraDown: () => ({ p: [.03, M.hz, -.1], q: qMul(qAx(0, 1, 0, 14), qAx(1, 0, 0, -90)) }),
  chouStand: (x, y, z, yaw = 0) => ({ p: [x, y + sim.chou.comY, z], q: qAx(0, 1, 0, yaw) }),
  chouLie: (x, y, z, yaw = 0) => ({ p: [x, y + .008, z], q: qMul(qAx(0, 1, 0, yaw), qAx(1, 0, 0, -86)) }),
  fan: (k, yaw = 0, pitch = 0, roll = 0, q0) => {
    const q = q0 || qMul(qAx(0, 1, 0, yaw), qAx(1, 0, 0, -pitch), qAx(0, 0, 1, roll));
    const o = new THREE.Vector3(0, 0, sim.fan.comZ).applyQuaternion(q);
    return { p: [k[0] + o.x, k[1] + o.y, k[2] + o.z], q };
  },
};
const FL = .004;
const fanStand = (k, yaw) => pose.fan(k, 0, 0, 0, qMul(qAx(0, 1, 0, yaw), qAx(1, 0, 0, -90), qAx(0, 1, 0, 10)));
pose.fanC = (c, yaw = 0, pitch = 0) => { const q = qMul(qAx(0, 1, 0, yaw), qAx(1, 0, 0, -pitch)); return { p: c, q }; };
const onTop = () => pose.chouStand(0, TOP, 0);
const LAYOUT = {
  夢浮橋: () => ({ m: pose.makura(), c: pose.chouStand(.178, 0, .068, -15), f: pose.fan([-.01, TOP + .035, 0], 70, -31), v: [-12, 16] }),
  桐壺: () => ({ m: pose.makura(), c: pose.chouStand(-.17, 0, .13, 22), f: pose.fanC([0, TOP + .003, 0], 105), v: [30, 17] }),
  紅梅: () => ({ m: pose.makura(), c: onTop(), f: pose.fan([0, .092, -.094], 0, 62, 180), v: [28, 20] }),
  澪標: () => ({ m: pose.makura(), c: pose.chouLie(-.16, 0, .14, 35), f: pose.fanC([0, TOP + .003, 0], 105), v: [30, 17] }),
  浮舟: () => ({ m: pose.makura(), c: pose.chouStand(.02, .006, .3, -12), f: pose.fan([0, FL, .13], 5) }),
  若紫: () => ({ m: pose.makura(), c: pose.chouStand(-.17, 0, .1, 25), f: pose.fan([.08, FL, .14], 25) }),
  総角: () => ({ m: pose.makura(), c: pose.chouLie(-.17, 0, .08, -30), f: fanStand([-.04, FL, .24], 18) }),
  夕顔: () => ({ m: pose.makura(), c: pose.chouLie(.09, .007, .27, 50), f: pose.fan([.05, FL, .12], 15) }),
  夕霧: () => ({ m: pose.makura(), c: pose.chouLie(.075, 0, .3, 190), f: pose.fan([.04, FL, .1], 10, 4) }),
  藤袴: () => ({ m: pose.makura(), c: onTop(), f: pose.fan([0, TOP - .008, M.hz + .006], 0, -48), v: [58, 20] }),
  松風: () => ({ m: pose.makura(), c: pose.chouLie(.02, TOP, .012, 60), f: pose.fan([.02, FL, .17], -10) }),
  行幸: () => ({ m: pose.makura(), c: pose.chouLie(-.17, 0, .12, 30), f: pose.fan([.01, FL, .222], 180, 40), v: [62, 20] }),
  関屋: () => ({ m: pose.makura(), c: onTop(), f: pose.fan([0, FL, .222], 180, 40), v: [62, 20] }),
  花散里: () => ({ m: pose.makura(), c: pose.chouLie(-.18, 0, .1, 40), f: pose.fan([.09, FL, .13], 30) }),
  手習: () => ({ m: pose.makura(), c: onTop(), f: pose.fan([-.03, FL, .17], 12) }),
  野分: () => ({ m: pose.makuraDown(), c: pose.chouLie(.17, 0, .12, -40), f: pose.fan([-.12, FL, .12], -20) }),
};
function place(L) {
  [[makuraMesh, L.m], [chouMesh, L.c], [fanMesh, L.f]].forEach(([mesh, s]) => {
    mesh.visible = !!s; if (s) { mesh.position.set(...s.p); mesh.quaternion.copy(s.q); }
  });
}
const snapCam = new THREE.PerspectiveCamera(30, 4 / 3, .05, 12);
// aim a camera at whatever is placed, from azimuth/elevation (deg), filling the frame
function frameOn(cam, az, el, fov, fit = 1) {
  const box = new THREE.Box3();
  for (const m of [makuraMesh, chouMesh, fanMesh]) if (m.visible) { m.updateMatrixWorld(true); box.expandByObject(m); }
  const s = box.getBoundingSphere(new THREE.Sphere()), d = s.radius * fit / Math.sin(fov * Math.PI / 360);
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  cam.fov = fov; cam.position.set(s.center.x + d * Math.sin(a) * Math.cos(e), s.center.y + d * Math.sin(e), s.center.z + d * Math.cos(a) * Math.cos(e));
  cam.lookAt(s.center);
}
// render the current mesh placement to a JPEG data URL; returns {src, at(worldPoint) -> [x%, y%]}
function snap(w, h, cam, opt = {}) {
  const pr = renderer.getPixelRatio(), bg = scene.background, fog = scene.fog;
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.clearViewOffset?.(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (opt.plain) { byobu.visible = false; floorMesh.visible = false; scene.background = new THREE.Color(0x8e1f18); scene.fog = null; mosenMesh.scale.set(14, 7, 1); }
  aimLine.visible = false;
  renderer.render(scene, cam);
  const src = cv.toDataURL('image/jpeg', .86);
  byobu.visible = floorMesh.visible = true; scene.background = bg; scene.fog = fog; mosenMesh.scale.set(1, 1, 1);
  renderer.setPixelRatio(pr);
  const at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) * 50, (1 - v.y) * 50]; };
  return { src, at };
}
