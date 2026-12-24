// Viral City stage: real-time Three.js renderer used for previews, thumbnails and frame-by-frame video capture.
import * as THREE from 'three';
import { buildCharacter, animateCharacter, setExpression, resolveAppearance } from './character3d.js';
import { createWorld, skyColors } from './world3d.js';
import { CITIES_BY_ID } from '../shared/cities.js';
import { PREDEFINED_CHARACTERS } from '../shared/characters.js';

const FORMATS = {
  '9:16': { 480: [480, 854], 720: [720, 1280], 1080: [1080, 1920] },
  '16:9': { 480: [854, 480], 720: [1280, 720], 1080: [1920, 1080] },
  '1:1': { 480: [480, 480], 720: [720, 720], 1080: [1080, 1080] }
};
const FPS = 24;
const FONT = '"Open Runde", "Arial Rounded MT Bold", Arial, sans-serif';

const params = new URLSearchParams(location.search);
const MODE = params.get('mode') || 'preview';

let glCanvas, gl, outCanvas, ctx, W = 720, H = 1280;
let current = null; // { config, sceneIndex, world, chars, sceneObj, startTimes, total }
let preview = null; // character preview state
let rafId = 0;

function ensureCanvases(w, h) {
  W = w; H = h;
  if (!glCanvas) {
    glCanvas = document.createElement('canvas');
    gl = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.BasicShadowMap;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    outCanvas = document.getElementById('stage-canvas');
    ctx = outCanvas.getContext('2d');
  }
  gl.setSize(w, h, false); gl.setPixelRatio(1);
  outCanvas.width = w; outCanvas.height = h;
  fitCanvasCss();
}
function fitCanvasCss() {
  if (!outCanvas) return;
  const wrap = document.getElementById('stage-wrap');
  if (!wrap) return;
  const vw = wrap.clientWidth || window.innerWidth, vh = wrap.clientHeight || window.innerHeight;
  const s = Math.min(vw / W, vh / H);
  outCanvas.style.width = Math.round(W * s) + 'px'; outCanvas.style.height = Math.round(H * s) + 'px';
}

function makeLights(scene, sky) {
  const hemi = new THREE.HemisphereLight(sky.top, '#3B2F2A', sky.hemi * 1.15); scene.add(hemi);
  const amb = new THREE.AmbientLight(sky.ambient, 0.45); scene.add(amb);
  const sun = new THREE.DirectionalLight(sky.sun, sky.sunI);
  sun.position.set(-7, 13, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512); sun.shadow.camera.left = -10; sun.shadow.camera.right = 14; sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -10; sun.shadow.camera.near = 1; sun.shadow.camera.far = 45; sun.shadow.bias = -0.0006;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#8FB8FF', 0.55); rim.position.set(8, 6, -8); scene.add(rim);
}

function setSceneBackground(scene, sky) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, sky.top); gr.addColorStop(1, sky.bottom); g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
  scene.fog = new THREE.Fog(sky.fog, 26, 72);
}

function normalizeSceneCharacters(scene, config) {
  const list = Array.isArray(scene.characters) && scene.characters.length ? scene.characters : null;
  if (list) return list.map((c, i) => ({ ...c, id: c.id || config.characters[i % config.characters.length]?.id, action: c.action || scene.actionType || 'idle' }));
  const chars = config.characters || [];
  const n = Math.min(chars.length, 2);
  return Array.from({ length: n }, (_, i) => ({ id: chars[i].id, x: n === 1 ? 0 : (i === 0 ? -1.25 : 1.25), z: 0.9, action: scene.actionType || 'idle', facing: n === 1 ? 0 : (i === 0 ? 0.25 : -0.25) }));
}

function buildScene(index) {
  const { config } = current;
  const scene = config.scenes[index];
  const cityId = config.city || 'newyork';
  const city = CITIES_BY_ID[cityId] || CITIES_BY_ID.newyork;
  const duration = Math.max(1.2, scene.duration || 3.2);
  const three = new THREE.Scene();
  const world = createWorld(scene, cityId, duration);
  setSceneBackground(three, world.sky);
  makeLights(three, world.sky);
  three.add(world.group);

  const chars = [];
  const blocking = normalizeSceneCharacters(scene, config);
  const byId = Object.fromEntries((config.characters || []).map(c => [c.id, c]));
  blocking.forEach((b, i) => {
    const base = byId[b.id] || config.characters[i % Math.max(1, config.characters.length)];
    if (!base) return;
    const variant = b.variant || (scene.variants && scene.variants[b.id]) || null;
    const built = buildCharacter(base, variant, { scale: 1 });
    const x = typeof b.x === 'number' ? b.x : (blocking.length === 1 ? 0 : (i === 0 ? -1.25 : 1.25));
    const z = typeof b.z === 'number' ? b.z : 0.9;
    built.root.position.set(x, 0, z);
    built.root.rotation.y = typeof b.facing === 'number' ? b.facing : 0;
    if (b.expression) setExpression(built.parts, b.expression);
    three.add(built.root);
    chars.push({ built, blocking: b, baseX: x, baseZ: z, phase: i * 1.7, action: b.action || 'idle', facing: typeof b.facing === 'number' ? b.facing : 0 });
  });

  // background crowd: real block characters walking behind the main cast to bring the city to life
  const crowd = [];
  const crowdCount = Math.max(0, Math.min(12, Number(scene.crowd?.count ?? (['street', 'park'].includes(world.location) ? 7 : 0))));
  const pool = config.characters?.length ? config.characters : PREDEFINED_CHARACTERS;
  for (let ci = 0; ci < crowdCount; ci++) {
    const id = ((index * 5 + ci * 3 + 1) % PREDEFINED_CHARACTERS.length);
    const extraBase = PREDEFINED_CHARACTERS[id];
    if (!extraBase) continue;
    let extra;
    try { extra = buildCharacter(extraBase, ci % 3 === 0 ? { wealth: 'rich' } : null, { scale: 0.92 + (ci % 3) * 0.05 }); } catch (e) { continue; }
    const dir = ci % 2 === 0 ? 1 : -1;
    const x0 = -9 + ((ci * 2.7 + index * 1.9) % 18);
    const z = -2.0 - (ci % 4) * 1.1;
    extra.root.position.set(x0, 0, z);
    extra.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    three.add(extra.root);
    crowd.push({ built: extra, x0, z, dir, speed: 0.55 + (ci % 4) * 0.18, phase: ci * 1.37 });
  }

  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 140);
  current.three = three; current.world = world; current.chars = chars; current.crowd = crowd; current.camera = camera; current.sceneIndex = index; current.scene = scene; current.duration = duration;
}

function activeShot(t, duration) {
  const scene = current.scene;
  const shots = Array.isArray(scene.shots) && scene.shots.length ? scene.shots : null;
  if (!shots) return { camera: scene.camera || 'wide', start: 0, end: duration, targetId: null };
  let cur = shots[0];
  for (const s of shots) { if (t >= (Number(s.start) || 0)) cur = s; }
  const prev = shots[shots.indexOf(cur) - 1];
  const start = cur === shots[0] ? 0 : (Number(cur.start) || 0);
  const end = cur === shots[shots.length - 1] ? duration : (Number(cur.end) || duration);
  return { camera: cur.camera || scene.camera || 'wide', start, end: Math.max(start + 0.4, end), targetId: cur.targetId || null };
}

function cameraFor(t, duration) {
  const { camera, chars, world } = current;
  // multiple shots per scene: each shot is a real cut with its own camera angle and target
  const shot = activeShot(t, duration);
  const cam = shot.camera;
  const span = Math.max(0.4, shot.end - shot.start);
  const local = Math.min(span, Math.max(0, t - shot.start));
  const fmt = current.config.format || '9:16';
  const f = fmt === '9:16' ? 1.32 : fmt === '1:1' ? 1.12 : 0.98;
  const isStreet = ['street', 'park'].includes(world.location);
  const baseZ = (isStreet ? 11.5 : 8.6) * f;
  const baseY = isStreet ? 4.2 : 3.3;
  const target = (shot.targetId && chars.find(c => c.blocking.id === shot.targetId)) || chars[0];
  const main = chars[0];
  const mx = target ? target.built.root.position.x : 0, mz = target ? target.baseZ : 0.9;
  const p = Math.min(1, Math.max(0, local / span));
  let x = 0, y = baseY, z = baseZ, lx = 0, ly = isStreet ? 2.3 : 1.55, lz = isStreet ? -3.5 : -1.2;
  const ease = p * p * (3 - 2 * p);
  switch (cam) {
    case 'push': z = baseZ + 1.8 - ease * 3.2; y = baseY + 0.3 - ease * 0.3; lx = mx * 0.6; ly = 1.65; break;
    case 'pull': z = baseZ - 1.4 + ease * 3.0; y = baseY - 0.2 + ease * 0.5; break;
    case 'pan': x = -3.4 + ease * 6.8; lx = x * 0.35; break;
    case 'orbit': { const a = -0.45 + ease * 0.9; x = Math.sin(a) * baseZ * 0.8; z = Math.cos(a) * baseZ * 0.92; lx = mx * 0.5; break; }
    case 'close': z = baseZ * 0.58; y = 2.5; x = mx * 0.55; lx = mx; ly = 1.65; lz = mz; break;
    case 'low': y = 1.25; z = baseZ * 0.92; ly = 2.4; lx = mx * 0.5; break;
    case 'high': y = baseY + 3.6; z = baseZ * 0.95; ly = 1.2; break;
    case 'tracking': x = mx * 0.75 + Math.sin(local * 0.5) * 0.4; lx = mx * 0.9; z = baseZ * 0.9; break;
    case 'side': x = baseZ * 0.72; z = baseZ * 0.55; lx = mx * 0.4; ly = 1.7; break;
    default: x = Math.sin(local * 0.45) * 1.1; y = baseY + Math.sin(local * 0.6) * 0.18; z = baseZ; lx = Math.sin(local * 0.3) * 0.5;
  }
  camera.position.set(x, y, z); camera.lookAt(lx, ly, lz);
}

function updateSceneAt(local) {
  const { world, chars, duration } = current;
  world.update(local);
  for (const c of chars) {
    const b = c.blocking;
    const action = b.action || c.action || 'idle';
    // gentle horizontal drift for walk/run actions
    let dx = 0;
    if (action === 'walk' || action === 'run' || action === 'walk_sad') {
      const dir = b.walkDir ?? (c.baseX <= 0 ? 1 : -1);
      dx = dir * (action === 'run' ? 1.5 : 0.75) * (local - duration / 2) * 0.55;
    }
    c.built.root.position.x = c.baseX + dx;
    c.built.root.position.z = c.baseZ;
    animateCharacter(c.built, local + c.phase, { action });
  }
  // background crowd walks across the street, wraps around to stay alive
  for (const p of current.crowd || []) {
    const span = 20;
    let x = p.x0 + p.dir * p.speed * local;
    x = ((x + 10) % span + span) % span - 10;
    p.built.root.position.x = x;
    p.built.root.position.z = p.z;
    animateCharacter(p.built, local * 1.15 + p.phase, { action: 'walk' });
  }
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Signature Viral City : petite couronne dorée en bas à droite, présente dans chaque vidéo.
function drawCrownBadge(g, right, bottom, s) {
  const r = s * 0.28;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = s * 0.12; g.shadowOffsetY = s * 0.05;
  g.fillStyle = 'rgba(12,12,16,.62)';
  roundRect(g, right - s, bottom - s, s, s, r); g.fill();
  g.restore();
  g.save();
  g.translate(right - s + s * 0.23, bottom - s + s * 0.18);
  g.scale(s * 0.0068, s * 0.0068);
  const gold = g.createLinearGradient(0, 10, 0, 88);
  gold.addColorStop(0, '#FFF6B8'); gold.addColorStop(0.45, '#FFD52E'); gold.addColorStop(1, '#E8A100');
  g.fillStyle = gold; g.strokeStyle = '#7A5200'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(10, 76); g.lineTo(4, 26); g.lineTo(27, 48); g.lineTo(40, 16); g.lineTo(53, 48); g.lineTo(76, 26); g.lineTo(70, 76); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); roundRect(g, 12, 74, 56, 12, 5); g.fill(); g.stroke();
  for (const [cx, cy, cr] of [[4, 24, 6], [40, 13, 7], [76, 24, 6]]) { g.beginPath(); g.arc(cx, cy, cr, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.restore();
}

function drawOverlay(local, duration, scene, sceneIdx, totalScenes) {
  const g = ctx; const fmt = current.config.format || '9:16';
  const portrait = fmt === '9:16', square = fmt === '1:1';
  const u = W / 1080; // scale unit relative to 1080 width
  // scene fade in/out
  const fade = Math.min(1, local / 0.22) * Math.min(1, Math.max(0, (duration - local) / 0.2));
  if (fade < 1) { g.fillStyle = `rgba(8,8,12,${1 - fade})`; g.fillRect(0, 0, W, H); }

  // top brand pill
  const pad = Math.round((portrait ? 34 : 28) * u);
  const pillH = Math.round((portrait ? 58 : 46) * u), pillW = Math.round((portrait ? 250 : 220) * u);
  g.save(); g.globalAlpha = 0.92;
  g.fillStyle = 'rgba(12,12,16,.62)'; roundRect(g, pad, pad, pillW, pillH, pillH / 2); g.fill();
  // play-triangle brand mark (same minimalist logo as the site)
  g.fillStyle = '#3B9EFF'; g.beginPath(); const ts = pillH * 0.24, tcx = pad + pillH * 0.5, tcy = pad + pillH / 2; g.moveTo(tcx - ts * 0.75, tcy - ts); g.lineTo(tcx - ts * 0.75, tcy + ts); g.lineTo(tcx + ts, tcy); g.closePath(); g.fill();
  g.fillStyle = '#FFFFFF'; g.font = `700 ${Math.round(pillH * 0.46)}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText('Viral City', pad + pillH * 0.82, pad + pillH * 0.52);
  // scene counter top right
  const counter = `${String(sceneIdx + 1).padStart(2, '0')} / ${String(totalScenes).padStart(2, '0')}`;
  g.font = `600 ${Math.round(pillH * 0.4)}px ${FONT}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.85)';
  const cw = g.measureText(counter).width + pillH * 0.7;
  g.fillStyle = 'rgba(12,12,16,.55)'; roundRect(g, W - pad - cw, pad, cw, pillH, pillH / 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(counter, W - pad - pillH * 0.35, pad + pillH * 0.52);
  g.restore();

  // scene title card (first 1.6s)
  if (local < 1.7 && scene.title) {
    const a = Math.min(1, local / 0.25) * Math.min(1, Math.max(0, (1.7 - local) / 0.35));
    g.save(); g.globalAlpha = a;
    const fs = Math.round((portrait ? 44 : square ? 40 : 36) * u);
    g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = Math.min(W - pad * 2 - 40, g.measureText(scene.title).width + 70 * u);
    const ty = pad + pillH + Math.round(26 * u);
    g.fillStyle = 'rgba(12,12,16,.72)'; roundRect(g, (W - tw) / 2, ty, tw, fs * 1.9, fs * 0.95); g.fill();
    g.fillStyle = '#3B9EFF'; g.fillText(scene.title, W / 2, ty + fs * 0.98);
    g.restore();
  }

  // word-by-word captions, grouped by speaker line (dialogue or narrator)
  const words = (scene.subtitleWords || []).filter(w => w && w.word);
  if (words.length) {
    let active = words.findIndex(w => local >= w.start && local < w.end);
    if (active < 0) active = local < words[0].start ? 0 : words.length - 1;
    // build caption chunks: one speaker line is shown in chunks of at most 4-5 words, never mixing speakers
    const chunkSize = portrait ? 3 : square ? 4 : 5;
    const chunks = [];
    let cur = [];
    words.forEach((w, wi) => {
      const sp = w.speaker || '';
      if (cur.length && (cur[0].speaker !== sp || cur.length >= chunkSize)) { chunks.push(cur); cur = []; }
      cur.push({ ...w, idx: wi });
    });
    if (cur.length) chunks.push(cur);
    let chunk = chunks.find(c => c.some(w => w.idx === active)) || chunks[chunks.length - 1];
    const speaker = chunk[0]?.speaker || 'Narrateur';
    const fs = Math.round((portrait ? 62 : square ? 50 : 46) * u);
    g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const space = fs * 0.28;
    const widths = chunk.map(w => g.measureText(w.word).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + space * (chunk.length - 1);
    const lines = []; let line = [], lw = 0; const maxW = W - pad * 2 - fs * 1.2;
    chunk.forEach((w, i) => { if (line.length && lw + space + widths[i] > maxW) { lines.push({ items: line, w: lw }); line = []; lw = 0; } line.push({ w, width: widths[i], idx: w.idx }); lw += (line.length > 1 ? space : 0) + widths[i]; });
    if (line.length) lines.push({ items: line, w: lw });
    const lineH = fs * 1.28; const boxH = lines.length * lineH + fs * 0.72;
    const bottom = portrait ? H - Math.round(210 * u) : H - Math.round(54 * u);
    const boxW = Math.max(...lines.map(l => l.w)) + fs * 1.1;
    const boxX = (W - boxW) / 2, boxY = bottom - boxH;
    g.fillStyle = 'rgba(10,10,14,.72)'; roundRect(g, boxX, boxY, boxW, boxH, fs * 0.42); g.fill();
    // speaker name tag above the caption box (characters speak with their own name and voice)
    const isNarrator = !speaker || speaker === 'Narrateur';
    const tagFs = Math.round(fs * 0.42);
    g.font = `700 ${tagFs}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const tagText = isNarrator ? 'Narrateur' : speaker;
    const tagW = g.measureText(tagText).width + tagFs * 1.4, tagH = tagFs * 1.7;
    const tagX = (W - boxW) / 2, tagY = boxY - tagH - fs * 0.16;
    g.fillStyle = isNarrator ? 'rgba(10,10,14,.72)' : 'rgba(59,158,255,.94)'; roundRect(g, tagX, tagY, tagW, tagH, tagH / 2); g.fill();
    g.fillStyle = isNarrator ? 'rgba(255,255,255,.92)' : '#0F0F11';
    g.fillText(tagText, tagX + tagFs * 0.7, tagY + tagH * 0.52);
    lines.forEach((ln, li) => {
      let x = (W - ln.w) / 2; const y = boxY + fs * 0.36 + lineH * (li + 0.5);
      ln.items.forEach(it => {
        const isActive = it.idx === active;
        g.lineWidth = fs * 0.16; g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineJoin = 'round';
        g.strokeText(it.w.word, x, y);
        g.fillStyle = isActive ? '#3B9EFF' : '#FFFFFF';
        g.fillText(it.w.word, x, y);
        x += it.width + space;
      });
    });
  }
  // bottom brand strip for portrait/square
  if (portrait || square) {
    g.save(); g.globalAlpha = 0.72; g.font = `600 ${Math.round(26 * u)}px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#FFFFFF';
    g.fillText('Créé avec Viral City', W / 2, H - Math.round(58 * u)); g.restore();
  }
  // signature couronne, en bas à droite (config.watermark === false la retire)
  if (current.config.watermark !== false) {
    const s = Math.round((portrait ? 104 : square ? 94 : 78) * u);
    drawCrownBadge(g, W - pad, H - Math.round((portrait ? 30 : 24) * u), s);
  }
}

function renderComposite(local, duration, scene, sceneIdx, totalScenes) {
  gl.render(current.three, current.camera);
  ctx.drawImage(glCanvas, 0, 0, W, H);
  drawOverlay(local, duration, scene, sceneIdx, totalScenes);
}

// ---------- recording API ----------
function load(config) {
  const [w, h] = FORMATS[config.format || '9:16'][Number(config.quality) || 720] || FORMATS['9:16'][720];
  ensureCanvases(w, h);
  const scenes = (config.scenes || []).map(s => ({ ...s, duration: Math.max(1.2, Number(s.duration) || 3.2) }));
  const startTimes = []; let acc = 0;
  for (const s of scenes) { startTimes.push(acc); acc += s.duration; }
  current = { config: { ...config, scenes }, sceneIndex: -1, startTimes, total: acc, fps: config.fps || FPS };
  buildScene(0);
  return { width: W, height: H, fps: current.fps, total: acc, frames: Math.round(acc * current.fps), scenes: scenes.length };
}

function captureAtTime(t) {
  const { config, startTimes, total } = current;
  const fps = current.fps;
  t = Math.max(0, Math.min(total - 1 / fps, t));
  let idx = startTimes.length - 1;
  for (let i = 0; i < startTimes.length; i++) if (t >= startTimes[i] && t < startTimes[i] + config.scenes[i].duration) { idx = i; break; }
  if (idx !== current.sceneIndex) buildScene(idx);
  const local = t - startTimes[idx];
  updateSceneAt(local);
  cameraFor(local, config.scenes[idx].duration);
  renderComposite(local, config.scenes[idx].duration, config.scenes[idx], idx, config.scenes.length);
  return outCanvas.toDataURL('image/jpeg', 0.9);
}
function captureFrame(frame) { return captureAtTime(frame / current.fps); }

// ---------- character preview / snapshot ----------
function initPreview() {
  ensureCanvases(540, 720);
  const three = new THREE.Scene();
  three.background = new THREE.Color('#15151A');
  three.fog = new THREE.Fog('#15151A', 9, 22);
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#3B2F2A', 1.5); three.add(hemi);
  const key = new THREE.DirectionalLight('#FFF4E0', 2.6); key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 5; key.shadow.camera.bottom = -2; three.add(key);
  const rim = new THREE.DirectionalLight('#3B9EFF', 1.4); rim.position.set(4, 3, -4); three.add(rim);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.16, 40), new THREE.MeshStandardMaterial({ color: '#26262E', roughness: 0.55, metalness: 0.15 }));
  floor.position.y = -0.08; floor.receiveShadow = true; three.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: '#3B9EFF' })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; three.add(ring);
  // decorative blocks
  const deco = [[-2.2, 0.4, -1.8, '#3B82F6', 0.5], [2.1, 0.7, -2.0, '#EC4899', 0.7], [2.4, 0.25, -1.2, '#FACC15', 0.35], [-2.4, 0.25, -1.0, '#22C55E', 0.3]];
  for (const [x, y, z, c, s] of deco) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })); m.position.set(x, y, z); m.rotation.y = x; three.add(m); }
  const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 60); camera.position.set(0, 1.42, 4.5); camera.lookAt(0, 1.12, 0);
  preview = { three, camera, char: null, t0: performance.now(), character: null };
  const loop = () => {
    rafId = requestAnimationFrame(loop);
    if (!preview) return;
    const t = (performance.now() - preview.t0) / 1000;
    if (preview.char) {
      animateCharacter(preview.char, t, { action: preview.action || 'idle' });
      preview.char.root.rotation.y = Math.sin(t * 0.55) * 0.32;
    }
    gl.render(three, camera);
    ctx.drawImage(glCanvas, 0, 0, W, H);
  };
  loop();
}
function setPreviewCharacter(character, action = 'idle') {
  if (!preview) initPreview();
  if (preview.char) preview.three.remove(preview.char.root);
  preview.character = character;
  preview.action = action;
  preview.char = buildCharacter(character, null, { scale: 1 });
  preview.char.root.position.set(0, 0, 0);
  preview.three.add(preview.char.root);
}
function snapshotCharacter(character, opts = {}) {
  ensureCanvases(opts.w || 480, opts.h || 480);
  const three = new THREE.Scene();
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, opts.bgTop || '#2A2A36'); gr.addColorStop(1, opts.bgBottom || '#121216'); g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; three.background = tex;
  three.add(new THREE.HemisphereLight('#FFFFFF', '#3B2F2A', 1.5));
  const key = new THREE.DirectionalLight('#FFF4E0', 2.7); key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 5; key.shadow.camera.bottom = -2; three.add(key);
  const rim = new THREE.DirectionalLight(opts.rim || '#3B9EFF', 1.5); rim.position.set(4, 3, -4); three.add(rim);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.14, 36), new THREE.MeshStandardMaterial({ color: '#26262E', roughness: 0.55, metalness: 0.15 })); floor.position.y = -0.07; floor.receiveShadow = true; three.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.028, 8, 48), new THREE.MeshBasicMaterial({ color: opts.rim || '#3B9EFF' })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; three.add(ring);
  const built = buildCharacter(character, null, { scale: 1 });
  built.root.rotation.y = opts.rotY ?? 0.22; three.add(built.root);
  animateCharacter(built, 0.7, { action: opts.action || 'wave' });
  const dist = opts.dist ?? 4.35;
  const camera = new THREE.PerspectiveCamera(33, W / H, 0.1, 60); camera.position.set(0, opts.camY ?? 1.38, dist); camera.lookAt(0, opts.lookY ?? 1.12, 0);
  gl.render(three, camera);
  ctx.drawImage(glCanvas, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', 0.92);
}
function snapshotCity(cityId, opts = {}) {
  ensureCanvases(opts.w || 720, opts.h || 480);
  const city = CITIES_BY_ID[cityId] || CITIES_BY_ID.newyork;
  const times = { newyork: 'day', paris: 'morning', tokyo: 'night', dubai: 'sunset', london: 'day' };
  const scene = { locationType: 'street', timeOfDay: opts.time || times[cityId] || 'day', weather: 'clear' };
  const three = new THREE.Scene();
  const world = createWorld(scene, cityId, 3);
  setSceneBackground(three, world.sky); makeLights(three, world.sky); three.add(world.group);
  world.update(1.2);
  const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 160);
  camera.position.set(0, 4.4, 15.5); camera.lookAt(0, 4.2, -8);
  gl.render(three, camera);
  ctx.drawImage(glCanvas, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', 0.92);
}

// ---------- boot ----------
window.addEventListener('resize', fitCanvasCss);
window.addEventListener('message', (ev) => {
  const d = ev.data || {};
  if (d.type === 'vc-character') setPreviewCharacter(d.character, d.action || 'idle');
  if (d.type === 'vc-action') { if (preview) preview.action = d.action || 'idle'; }
});

window.VCStage = {
  load, captureFrame, captureAtTime, snapshotCharacter, snapshotCity,
  setPreviewCharacter, drawCrownBadge,
  getInfo: () => ({ width: W, height: H, fps: current?.fps || FPS, total: current?.total || 0, scenes: current?.config?.scenes?.length || 0, mode: MODE })
};

(async function boot() {
  try {
    await document.fonts.ready;
  } catch (e) {}
  if (MODE === 'character') {
    initPreview();
    window.parent.postMessage({ type: 'vc-stage-ready' }, '*');
  } else if (MODE === 'record') {
    ensureCanvases(720, 1280);
    window.VCStage.ready = true;
  } else {
    ensureCanvases(720, 1280);
    window.VCStage.ready = true;
  }
})();
