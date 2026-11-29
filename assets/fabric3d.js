// Mixx'd Intelligence — silicon resource fabric (Three.js)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement;
const host = document.getElementById('fabric');
const FIGMA = root.classList.contains('figma');
if (host) init();

function init() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: FIGMA }); } catch (e) { return; }
  host.classList.add('is-3d');
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-5, 11, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  key.shadow.radius = 4; key.shadow.bias = -0.0004;
  scene.add(key);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x404858, 0.5); scene.add(hemi);

  const N = 8, STEP = 1.0, SIZE = 0.86, BASE = 0.07, LIFT = 0.62;
  const COLORS = { c: new THREE.Color(0xdf1119), m: new THREE.Color(0x1282e9), n: new THREE.Color(0xe9edf3) };

  /* ---------- textures ---------- */
  const tex = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // die top: border ring, pads, fine circuit lines (drawn white, tinted by material colour)
  const dieMask = tex(g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(14, 14, 228, 228);
    g.lineWidth = 1.2; g.globalAlpha = .55;
    for (let i = 0; i < 14; i++) { const y = 40 + i * 13; g.beginPath(); g.moveTo(40, y); g.lineTo(40 + 60 + (i * 37 % 90), y); g.lineTo(40 + 60 + (i * 37 % 90) + 12, y + 12); g.lineTo(216, y + 12); g.stroke(); }
    g.globalAlpha = .9;
    for (let i = 0; i < 9; i++) { g.fillStyle = '#fff'; g.fillRect(28 + i * 24, 22, 8, 5); g.fillRect(28 + i * 24, 229, 8, 5); }
    g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(100, 100, 56, 56);
    g.fillStyle = '#000'; g.fillRect(106, 106, 44, 44);
  });
  const dieLight = tex(g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#8b94a2'; g.lineWidth = 3; g.strokeRect(14, 14, 228, 228);
    g.lineWidth = 1.2; g.globalAlpha = .7;
    for (let i = 0; i < 14; i++) { const y = 40 + i * 13; g.beginPath(); g.moveTo(40, y); g.lineTo(40 + 60 + (i * 37 % 90), y); g.lineTo(40 + 60 + (i * 37 % 90) + 12, y + 12); g.lineTo(216, y + 12); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#8b94a2';
    for (let i = 0; i < 9; i++) { g.fillRect(28 + i * 24, 22, 8, 5); g.fillRect(28 + i * 24, 229, 8, 5); }
    g.fillRect(100, 100, 56, 56); g.fillStyle = '#fff'; g.fillRect(106, 106, 44, 44);
  });
  // substrate: grid gaps + routing traces
  const boardMask = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    const cell = 1024 / (N + 2), o = cell;
    g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.globalAlpha = .55;
    for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(o + i * cell, o - 30); g.lineTo(o + i * cell, o + N * cell + 30); g.stroke(); g.beginPath(); g.moveTo(o - 30, o + i * cell); g.lineTo(o + N * cell + 30, o + i * cell); g.stroke(); }
    g.globalAlpha = .9; g.lineWidth = 2;
    g.strokeRect(o - 40, o - 40, N * cell + 80, N * cell + 80);
    g.globalAlpha = .35; g.lineWidth = 1;
    for (let k = 0; k < 40; k++) { const x = o - 40 - 10 - (k % 4) * 6, y = o + k * (N * cell / 40); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 20, y); g.stroke(); g.beginPath(); g.moveTo(1024 - x, y); g.lineTo(1024 - x + 20, y); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  })();

  /* ---------- substrate ---------- */
  const boardSize = (N + 2) * STEP;
  const boardMat = new THREE.MeshPhysicalMaterial({ roughness: 0.55, metalness: 0.35, emissive: 0xffffff, emissiveMap: boardMask, emissiveIntensity: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.35 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(boardSize, 0.12, boardSize), boardMat);
  board.position.y = -0.06; board.receiveShadow = true; scene.add(board);
  const boardTop = new THREE.Mesh(new THREE.PlaneGeometry(boardSize, boardSize), new THREE.MeshBasicMaterial({ map: boardMask, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  boardTop.rotation.x = -Math.PI / 2; boardTop.position.y = 0.002; scene.add(boardTop);
  const traceLight = new THREE.Mesh(new THREE.PlaneGeometry(boardSize, boardSize), new THREE.MeshBasicMaterial({ color: 0x6f7a8a, alphaMap: boardMask, transparent: true, opacity: 0, depthWrite: false }));
  traceLight.rotation.x = -Math.PI / 2; traceLight.position.y = 0.003; scene.add(traceLight);
  const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.25 }));
  shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = 0.004; shadowCatcher.receiveShadow = true; scene.add(shadowCatcher);

  /* ---------- glow decal (light spill on the board) ---------- */
  const glowTex = tex(g => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });

  /* ---------- chiplets ---------- */
  const geo = new RoundedBoxGeometry(SIZE, 1, SIZE, 4, 0.07); geo.translate(0, 0.5, 0);
  const dieGeo = new THREE.PlaneGeometry(SIZE * 0.8, SIZE * 0.8); dieGeo.rotateX(-Math.PI / 2);
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(SIZE, 1, SIZE).translate(0, 0.5, 0));
  const sideMat = new THREE.MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.85, clearcoat: 0.5 });
  const mkTop = () => new THREE.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0.6, emissive: 0xffffff, emissiveMap: dieMask, emissiveIntensity: 0.0, clearcoat: 1, clearcoatRoughness: 0.2 });
  const tiles = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const top = mkTop();
    const body = new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12 });
    const mesh = new THREE.Mesh(geo, body);
    const die = new THREE.Mesh(dieGeo, top); die.position.y = 1.002; mesh.add(die);
    mesh.position.set((i - (N - 1) / 2) * STEP, 0, (j - (N - 1) / 2) * STEP);
    mesh.scale.y = BASE; mesh.castShadow = true; mesh.receiveShadow = true;
    const edges = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    mesh.userData.body = body;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(mesh.position.x, 0.01, mesh.position.z); scene.add(glow);
    scene.add(mesh);
    tiles.push({ i, j, mesh, top, edges, glow, h: BASE, to: BASE, k: '', next: '', mix: 0, delay: 0 });
  }

  /* ---------- data pulses along the traces ---------- */
  const PULSES = 22;
  const pulseGeo = new THREE.SphereGeometry(0.05, 12, 12);
  const pulses = Array.from({ length: PULSES }, (_, n) => {
    const m = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: n % 3 ? 0x1282e9 : 0xdf1119, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: glowTex, color: m.material.color, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; m.add(halo); halo.position.y = -0.03;
    scene.add(m);
    const p = { m, t: Math.random(), v: .18 + Math.random() * .22 }; route(p); return p;
  });
  function route(p) {
    const along = Math.random() < .5, line = Math.floor(Math.random() * (N + 1)) - N / 2;
    const half = N / 2 + .4;
    p.a = along ? new THREE.Vector3(-half, .03, line) : new THREE.Vector3(line, .03, -half);
    p.b = along ? new THREE.Vector3(half, .03, line) : new THREE.Vector3(line, .03, half);
    if (Math.random() < .5) [p.a, p.b] = [p.b, p.a];
    p.t = 0;
  }

  /* ---------- theme ---------- */
  let needs = true;
  const applyTheme = () => {
    const dark = root.dataset.theme === 'dark';
    boardMat.color.set(dark ? 0x0d1014 : 0xd9dde3);
    boardMat.emissive.set(dark ? 0x3a5f9a : 0x8d97a6);
    boardMat.emissiveIntensity = dark ? 0.35 : 0.25;
    boardTop.material.opacity = dark ? 0.18 : 0.0;
    traceLight.material.opacity = dark ? 0 : 0.75;
    tiles.forEach(t => { t.top.map = dark ? null : dieLight; t.top.needsUpdate = true; });
    pulses.forEach(p => { const b = dark ? THREE.AdditiveBlending : THREE.NormalBlending; p.m.material.blending = b; p.m.material.needsUpdate = true; p.m.children[0].material.blending = b; p.m.children[0].material.opacity = dark ? .8 : .35; p.m.children[0].material.needsUpdate = true; });
    sideMat.color.set(dark ? 0x2a2f37 : 0x9aa1ab);
    tiles.forEach(t => { if (!t.k) t.top.color.set(dark ? 0x1a1e25 : 0xe7eaee); });
    hemi.intensity = dark ? 0.35 : 0.8; key.intensity = dark ? 1.4 : 1.8;
    shadowCatcher.material.opacity = dark ? 0.45 : 0.18;
    renderer.toneMappingExposure = dark ? 1.1 : 1.0;
    COLORS.n.set(dark ? 0xe9edf3 : 0x1b2028);
    needs = true;
  };

  /* ---------- allocation scenes ---------- */
  const scenes = [
    [['c', 0, 0, 3, 2], ['m', 4, 1, 3, 3], ['n', 1, 5, 2, 2]],
    [['c', 2, 2, 4, 2], ['m', 0, 5, 3, 2], ['n', 6, 0, 2, 3]],
    [['c', 5, 4, 3, 3], ['m', 1, 0, 2, 4], ['n', 4, 0, 2, 2]],
    [['c', 0, 3, 2, 4], ['m', 3, 3, 3, 2], ['n', 5, 6, 3, 2]]
  ];
  let sc = 0, t0 = 0;
  const allocate = n => {
    const map = {};
    scenes[n].forEach(([k, i0, j0, wi, wj]) => { for (let i = i0; i < Math.min(N, i0 + wi); i++) for (let j = j0; j < Math.min(N, j0 + wj); j++) map[i + ',' + j] = k; });
    t0 = performance.now();
    tiles.forEach(t => { t.next = map[t.i + ',' + t.j] || ''; t.delay = (t.i + t.j) * 30; t.to = t.next ? BASE + LIFT * (t.next === 'c' ? 1 : t.next === 'm' ? .8 : .6) : BASE; });
  };

  const paintTile = t => {
    const dark = root.dataset.theme === 'dark';
    if (t.k) {
      const col = COLORS[t.k];
      t.top.color.copy(col).multiplyScalar(dark ? 0.35 : 0.9);
      t.top.emissive.copy(col); t.top.emissiveIntensity = dark ? 1.6 : 1.1;
      t.edges.material.color.copy(col); t.mesh.userData.body.color.copy(col);
    } else {
      t.top.color.set(dark ? 0x1a1e25 : 0xe7eaee); t.mesh.userData.body.color.set(dark ? 0x1a1e25 : 0xe9ebef);
      t.top.emissive.set(dark ? 0x3a4a63 : 0x9aa3b0); t.top.emissiveIntensity = dark ? 0.35 : 0.0;
    }
  };

  /* ---------- sizing / loop ---------- */
  const resize = () => {
    const r = host.getBoundingClientRect(); if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    const aspect = r.width / r.height, view = 8.4;
    cam.left = -view * aspect / 2; cam.right = view * aspect / 2; cam.top = view / 2 + 0.35; cam.bottom = -view / 2 + 0.35;
    cam.zoom = Math.min(1, aspect / 1.78); cam.updateProjectionMatrix(); needs = true;
  };
  new ResizeObserver(resize).observe(host);
  let mx = 0, my = 0, cx = 0, cy = 0;
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  host.addEventListener('pointerleave', () => { mx = my = 0; });

  let on = false, timer = null, last = 0;
  const step = (now, dt) => {
    tiles.forEach(t => {
      if (now - t0 < t.delay) return;
      if (t.k !== t.next && (t.h <= BASE + 0.02 || t.next)) { t.k = t.next; paintTile(t); }
      const target = t.k === t.next ? t.to : BASE;
      t.h += (target - t.h) * 0.12; t.mesh.scale.y = t.h;
      const lit = t.k ? Math.min(1, (t.h - BASE) / (LIFT * .6)) : 0;
      t.edges.material.opacity = lit * .95;
      t.glow.material.color.copy(t.k ? COLORS[t.k] : COLORS.m); t.glow.material.opacity = lit * (root.dataset.theme === 'dark' ? .55 : .3);
    });
    pulses.forEach(p => { p.t += p.v * dt; if (p.t >= 1) route(p); p.m.position.lerpVectors(p.a, p.b, p.t); p.m.material.opacity = Math.sin(Math.PI * p.t) * .95; });
    cx += (mx - cx) * .06; cy += (my - cy) * .06;
    const a = Math.PI / 4 + cx * .22, el = 9.6 - cy * 1.8;
    cam.position.set(Math.sin(a) * 14.1, el, Math.cos(a) * 14.1); cam.lookAt(0, .25, 0);
  };
  const loop = now => {
    if (!on) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    step(now, dt); renderer.render(scene, cam);
    requestAnimationFrame(loop);
  };

  applyTheme();
  document.addEventListener('themechange', () => { applyTheme(); tiles.forEach(paintTile); if (FIGMA) { step(performance.now() + 1e6, 0); renderer.render(scene, cam); } });
  tiles.forEach(paintTile);
  resize(); allocate(0);

  if (FIGMA) {
    // settle a still frame for static export
    tiles.forEach(t => { t.k = t.next; paintTile(t); t.h = t.to; });
    pulses.forEach((p, n) => { p.t = (n * 0.37) % 1; });
    for (let k = 0; k < 4; k++) step(performance.now() + 1e6, 0);
    renderer.render(scene, cam);
    host.dataset.ready = '1';
    return;
  }
  renderer.render(scene, cam);
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !on) { on = true; last = performance.now(); requestAnimationFrame(loop); timer = setInterval(() => { sc = (sc + 1) % scenes.length; allocate(sc); }, 2800); }
    else if (!e.isIntersecting && on) { on = false; clearInterval(timer); }
  }), { threshold: .15 }).observe(host);
}
