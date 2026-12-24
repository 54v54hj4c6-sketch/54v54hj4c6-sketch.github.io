// Procedural 3D worlds for Viral City.
// Each of the 5 cities has its own skyline, landmark, vehicles and colours.
// Each scene location is built from the selected city: no empty sets.
import * as THREE from 'three';
import { CITIES_BY_ID } from '../shared/cities.js';

const textureCache = new Map();
const matCache = new Map();
function darken(hex, f = 0.75) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }
function lighten(hex, f = 0.25) { const c = new THREE.Color(hex); c.lerp(new THREE.Color('#ffffff'), f); return '#' + c.getHexString(); }

function std(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial({ color, emissive: opts.emissive ?? '#000000', emissiveIntensity: opts.emissiveIntensity ?? 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, map: opts.map || null, side: opts.side ?? THREE.FrontSide }));
  return matCache.get(key);
}
function addBox(parent, w, h, d, color, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), opts.mat || std(color, opts));
  m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = !!opts.cast; m.receiveShadow = !!opts.receive;
  parent.add(m);
  return m;
}
function addCyl(parent, rt, rb, h, color, x, y, z, opts = {}) {
  const geo = opts.geo || new THREE.CylinderGeometry(rt, rb, h, opts.seg || 10, 1, !!opts.open);
  const m = new THREE.Mesh(geo, opts.mat || std(color, opts));
  m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = !!opts.cast; m.receiveShadow = false;
  parent.add(m);
  return m;
}
function addSphere(parent, r, color, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, opts.ws || 10, opts.hs || 8), opts.mat || std(color, opts));
  m.position.set(x, y, z);
  if (opts.sx || opts.sy || opts.sz) m.scale.set(opts.sx || 1, opts.sy || 1, opts.sz || 1);
  m.castShadow = !!opts.cast; parent.add(m);
  return m;
}

// ---------- canvas textures ----------
function windowsTexture(base, lit = '#FFE9A8', dark = '#1E293B', night = false) {
  const key = `win|${base}|${lit}|${night}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 128);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 4; col++) {
    const on = ((row * 7 + col * 13 + base.length) % 5) < (night ? 4 : 2);
    g.fillStyle = on ? lit : (night ? '#0B1220' : dark);
    g.fillRect(7 + col * 14, 7 + row * 15, 9, 10);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(7 + col * 14, 7 + row * 15, 9, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex); return tex;
}
function labelTexture(text, color = '#FFFFFF', bg = 'rgba(0,0,0,0)') {
  const key = `lab|${text}|${color}|${bg}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
  g.font = '900 96px "Open Runde", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(text, 256, 84);
  g.fillStyle = color; g.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex); return tex;
}
function addLabel(parent, text, x, y, z, w, h, opts = {}) {
  const tex = labelTexture(text, opts.color || '#FFFFFF', opts.bg || 'rgba(0,0,0,0)');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.position.set(x, y, z); if (opts.ry) m.rotation.y = opts.ry; if (opts.rx) m.rotation.x = opts.rx;
  parent.add(m); return m;
}
function worldTexture(kind, city) {
  const key = `world|${kind}|${city.id}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  if (kind === 'grass') {
    g.fillStyle = '#4FA84B'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 180; i++) { g.fillStyle = i % 3 ? '#63C15B' : '#3B8C3A'; g.fillRect(Math.random() * 128, Math.random() * 128, 4, 4); }
  } else if (kind === 'floor_wood') {
    g.fillStyle = '#B5814F'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#A06E3F' : '#C08D5B'; g.fillRect(0, i * 16, 128, 15); g.fillStyle = '#7A512B'; g.fillRect((i * 47) % 128, i * 16, 3, 15); }
  } else if (kind === 'marble') {
    g.fillStyle = '#F1F0EC'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(160,170,190,.45)'; g.lineWidth = 2;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 16 + 8); g.bezierCurveTo(40, i * 16, 80, i * 16 + 20, 128, i * 16 + 6); g.stroke(); }
    g.strokeStyle = 'rgba(180,140,70,.25)'; g.beginPath(); g.moveTo(0, 96); g.lineTo(128, 32); g.stroke();
  } else if (kind === 'tile') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#F5F1E8' : '#B9B2A4'; g.fillRect(x * 16, y * 16, 16, 16); }
  } else if (kind === 'carpet') {
    g.fillStyle = '#2F3B52'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#3A4864' : '#263047'; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  } else if (kind === 'asphalt') {
    g.fillStyle = '#2F333B'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 220; i++) { g.fillStyle = i % 2 ? '#3A3F48' : '#262A31'; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  } else {
    g.fillStyle = city.colors.ground; g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 6);
  textureCache.set(key, tex); return tex;
}
function addFloor(parent, w, d, kind, city, y = 0, z = 0, repeat = [5, 4]) {
  const tex = worldTexture(kind, city); const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), std('#FFFFFF', { map: t, roughness: kind === 'marble' ? 0.35 : 0.85 }));
  m.position.set(0, y - 0.08, z); m.receiveShadow = true; parent.add(m); return m;
}

// ---------- generic props ----------
function makeTree(parent, x, z, scale = 1, kind = 'round', color = '#3E9B4F') {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  addCyl(g, 0.16 * scale, 0.22 * scale, 2.2 * scale, '#6B4226', 0, 1.1 * scale, 0, { seg: 7 });
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) addCyl(g, 0.1, (1.1 - i * 0.25) * scale, 1.3 * scale, i % 2 ? '#1F6E43' : '#2A8A52', 0, (2.4 + i * 0.7) * scale, 0, { seg: 7 });
  } else if (kind === 'palm') {
    const trunk = addCyl(g, 0.13 * scale, 0.22 * scale, 3.6 * scale, '#A97845', 0, 1.8 * scale, 0, { seg: 7 }); trunk.rotation.z = 0.08;
    for (let i = 0; i < 7; i++) {
      const leaf = addBox(g, 1.9 * scale, 0.1 * scale, 0.5 * scale, '#2F9E5B', 0, 3.7 * scale, 0, { ry: (i / 7) * Math.PI * 2 });
      leaf.position.x = Math.cos((i / 7) * Math.PI * 2) * 0.85 * scale; leaf.position.z = Math.sin((i / 7) * Math.PI * 2) * 0.85 * scale;
      leaf.rotation.z = -0.35; leaf.rotation.y = -(i / 7) * Math.PI * 2;
      g.userData['leaf' + i] = leaf;
    }
  } else if (kind === 'sakura') {
    for (let i = 0; i < 4; i++) addSphere(g, (0.85 - i * 0.1) * scale, i % 2 ? '#FFB7D5' : '#FF9BC5', Math.cos(i * 2.1) * 0.55 * scale, (2.5 + (i % 2) * 0.5) * scale, Math.sin(i * 2.1) * 0.5 * scale, { roughness: 0.9 });
    addSphere(g, 1.15 * scale, '#FFC4DC', 0, 3.2 * scale, 0, { roughness: 0.9 });
  } else {
    addSphere(g, 1.05 * scale, color, 0, 2.9 * scale, 0, { roughness: 0.9 });
    addSphere(g, 0.8 * scale, '#54B565', 0.65 * scale, 2.5 * scale, 0.2 * scale, { roughness: 0.9 });
    addSphere(g, 0.76 * scale, '#2F8442', -0.6 * scale, 2.6 * scale, -0.15 * scale, { roughness: 0.9 });
  }
  g.userData.kind = kind; parent.add(g); return g;
}
function makeStreetLamp(parent, x, z, color = '#FFE3A0') {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  addCyl(g, 0.07, 0.11, 3.8, '#1F2937', 0, 1.9, 0, { seg: 7 });
  addBox(g, 0.1, 0.1, 0.9, '#1F2937', 0, 3.75, 0.4);
  addBox(g, 0.32, 0.14, 0.5, '#FFF2BF', 0, 3.65, 0.75, { mat: std('#FFF2BF', { emissive: color, emissiveIntensity: 1.6 }), cast: false });
  parent.add(g); return g;
}
function makeCar(color = '#FACC15', type = 'car') {
  const g = new THREE.Group();
  const len = type === 'bus' ? 5.6 : type === 'sport' ? 3.6 : 3.1, wid = type === 'bus' ? 1.9 : 1.55, bodyH = type === 'bus' ? 2.6 : type === 'sport' ? 0.55 : 0.65;
  const body = addBox(g, len, bodyH, wid, color, 0, type === 'bus' ? 1.35 : 0.62, 0, { roughness: 0.4, metalness: 0.25 });
  if (type === 'bus') {
    addBox(g, len * 0.94, 0.5, wid + 0.02, '#111827', 0, 1.9, 0, { roughness: 0.2 });
    addBox(g, len * 0.94, 0.45, wid + 0.02, '#111827', 0, 1.15, 0, { roughness: 0.2 });
    addBox(g, len * 0.9, 0.12, wid * 0.8, '#E5E7EB', 0, 2.7, 0);
    for (const sx of [-1.7, 1.7]) for (const sz of [-0.95, 0.95]) addCyl(g, 0.42, 0.42, 0.25, '#111111', sx, 0.42, sz, { rx: Math.PI / 2, seg: 10 });
    addBox(g, 0.08, 0.22, wid * 0.8, '#FFF7CC', len / 2 + 0.02, 0.75, 0, { mat: std('#FFF7CC', { emissive: '#FFE9A8', emissiveIntensity: 2 }) });
    return g;
  }
  const cabLen = type === 'sport' ? 1.5 : 1.7;
  const cab = addBox(g, cabLen, type === 'sport' ? 0.5 : 0.6, wid * 0.86, type === 'sport' ? color : '#E5E7EB', type === 'sport' ? -0.1 : -0.15, type === 'sport' ? 1.05 : 1.2, 0, { roughness: 0.35 });
  addBox(g, cabLen * 0.62, cabLen * 0.42, wid * 0.88, '#1F2937', type === 'sport' ? -0.1 : -0.15, type === 'sport' ? 1.07 : 1.2, 0, { roughness: 0.2 });
  for (const sx of [-1.05, 1.05]) for (const sz of [-wid / 2 - 0.02, wid / 2 + 0.02]) addCyl(g, 0.36, 0.36, 0.22, '#111111', sx, 0.36, sz, { rx: Math.PI / 2, seg: 10 });
  for (const sz of [-wid * 0.32, wid * 0.32]) {
    addBox(g, 0.06, 0.18, 0.3, '#FFF7CC', len / 2 + 0.03, 0.66, sz, { mat: std('#FFF7CC', { emissive: '#FFE9A8', emissiveIntensity: 2.4 }), cast: false });
    addBox(g, 0.06, 0.16, 0.3, '#FF4D4D', -len / 2 - 0.03, 0.66, sz, { mat: std('#FF4D4D', { emissive: '#FF2020', emissiveIntensity: 1.8 }), cast: false });
  }
  if (type === 'taxi') addBox(g, 0.7, 0.22, 0.35, '#111827', -0.1, 1.65, 0, { mat: std('#FFF7CC', { emissive: '#FFE9A8', emissiveIntensity: 2.2 }) });
  return g;
}
function makePerson(parent, colors, x, z, phase = 0, range = 2, facing = 0) {
  const g = new THREE.Group();
  const skin = ['#F1C9A5', '#D59A6E', '#A86B45', '#7A4A2F', '#F8D9C2'][phase % 5];
  addBox(g, 0.5, 0.7, 0.3, colors.top, 0, 1.15, 0);
  addBox(g, 0.5, 0.16, 0.3, colors.bottom, 0, 0.72, 0);
  addBox(g, 0.19, 0.62, 0.22, colors.bottom, -0.14, 0.36, 0); addBox(g, 0.19, 0.62, 0.22, colors.bottom, 0.14, 0.36, 0);
  addBox(g, 0.17, 0.62, 0.2, colors.top, -0.34, 1.12, 0); addBox(g, 0.17, 0.62, 0.2, colors.top, 0.34, 1.12, 0);
  addBox(g, 0.48, 0.46, 0.44, skin, 0, 1.8, 0, { mat: std(skin, { roughness: 0.7 }) });
  addBox(g, 0.52, 0.16, 0.48, colors.hair || '#3B2314', 0, 2.07, -0.02);
  g.position.set(x, 0, z); g.rotation.y = facing;
  g.userData = { type: 'ped', baseX: x, baseZ: z, phase, range, speed: 0.55 + (phase % 3) * 0.12 };
  parent.add(g);
  return g;
}
function addBench(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  addBox(g, 2.0, 0.14, 0.55, '#8B5E34', 0, 0.55, 0); addBox(g, 2.0, 0.5, 0.12, '#8B5E34', 0, 0.9, -0.25);
  addBox(g, 0.12, 0.55, 0.5, '#1F2937', -0.8, 0.28, 0); addBox(g, 0.12, 0.55, 0.5, '#1F2937', 0.8, 0.28, 0);
  parent.add(g); return g;
}
function addPlant(parent, x, z, scale = 1, pot = '#E5E7EB') {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  addCyl(g, 0.28 * scale, 0.2 * scale, 0.42 * scale, pot, 0, 0.21 * scale, 0, { seg: 8 });
  addCyl(g, 0.05 * scale, 0.05 * scale, 0.8 * scale, '#5B3A1E', 0, 0.8 * scale, 0, { seg: 6 });
  for (let i = 0; i < 5; i++) {
    const leaf = addBox(g, 0.55 * scale, 0.06 * scale, 0.24 * scale, i % 2 ? '#2F9E5B' : '#3DBB6B', Math.cos(i * 1.26) * 0.25 * scale, (1.05 + (i % 2) * 0.22) * scale, Math.sin(i * 1.26) * 0.25 * scale, { ry: i * 1.26 });
    leaf.rotation.z = 0.35; leaf.rotation.y = -i * 1.26;
  }
  parent.add(g); return g;
}
function addCloud(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  for (let i = 0; i < 4; i++) addSphere(g, (0.7 + (i % 2) * 0.25) * s, '#FFFFFF', (i - 1.5) * 0.8 * s, (i % 2) * 0.25 * s, 0, { roughness: 1, cast: false, sy: 0.6 });
  g.userData = { type: 'cloud', speed: 0.16 + s * 0.05, baseX: x };
  parent.add(g); return g;
}
function addNeonSign(parent, text, x, y, z, w, h, color = '#FF4FA3', ry = 0, bg = 'rgba(10,8,20,.78)') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  addBox(g, w + 0.25, h + 0.22, 0.16, '#0B0B12', 0, 0, -0.1);
  addLabel(g, text, 0, 0, 0.0, w, h, { color, bg });
  parent.add(g); return g;
}

// ---------- city landmarks & skylines ----------
function addLandmark(parent, cityId, x, z, s = 1, time = 'day') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  if (cityId === 'paris') {
    const c = std('#8B6B4A', { roughness: 0.75 }), c2 = std('#A4855F');
    for (const sx of [-1.5, 1.5]) for (const sz of [-1.2, 1.2]) { const leg = addBox(g, 0.55, 6.5, 0.55, '#8B6B4A', sx, 3.25, sz, { mat: c }); leg.rotation.z = sx * -0.1; leg.rotation.x = sz * -0.07; }
    addBox(g, 4.4, 0.4, 3.4, '#9C7B55', 0, 6.3, 0, { mat: c2 });
    addBox(g, 2.8, 0.32, 2.2, '#9C7B55', 0, 7.9, 0, { mat: c2 });
    for (const sx of [-0.62, 0.62]) for (const sz of [-0.5, 0.5]) addBox(g, 0.34, 3.0, 0.34, '#8B6B4A', sx * (1 - (2.4 / 3)), 9.3, sz * 0.75, { mat: c, rx: sz * -0.08, rz: sx * -0.09 });
    addBox(g, 1.25, 0.28, 1.0, '#9C7B55', 0, 10.8, 0, { mat: c2 });
    addBox(g, 0.5, 2.0, 0.5, '#8B6B4A', 0, 11.8, 0, { mat: c }); addCyl(g, 0.02, 0.25, 2.2, '#8B6B4A', 0, 13.8, 0, { seg: 6 });
    addBox(g, 4.9, 0.14, 0.14, '#8B6B4A', 0, 5.0, 1.75, { mat: c }); addBox(g, 3.1, 0.12, 0.12, '#8B6B4A', 0, 7.2, 1.3, { mat: c });
    if (time === 'night' || time === 'sunset') for (let i = 0; i < 6; i++) addSphere(g, 0.1, '#FFE28A', (i - 2.5) * 0.55, 5.1, 1.85, { mat: std('#FFE28A', { emissive: '#FFD15C', emissiveIntensity: 2.2 }), cast: false });
  } else if (cityId === 'london') {
    addBox(g, 2.4, 6.2, 2.2, '#9A7A58', 0, 3.1, 0, { roughness: 0.8 });
    addBox(g, 2.7, 0.3, 2.5, '#7A5C40', 0, 6.3, 0);
    addBox(g, 2.0, 1.9, 1.9, '#A88A62', 0, 7.4, 0);
    for (const [fx, fz, ry] of [[0, 0.96, 0], [1.0, 0, Math.PI / 2], [-1.0, 0, Math.PI / 2]]) {
      const face = addCyl(g, 0.72, 0.72, 0.1, '#F8F3E3', fx, 8.7, fz, { ry, rx: ry === 0 ? Math.PI / 2 : 0, rz: ry === 0 ? 0 : Math.PI / 2, mat: std('#F8F3E3', { emissive: '#FFF3C4', emissiveIntensity: time === 'night' ? 0.55 : 0.1 }) });
      addBox(g, 0.08, 0.5, 0.12, '#1F2937', fx, 8.85, fz + (fz > 0 ? 0.07 : 0), { rz: 0.6 });
    }
    addCyl(g, 0.02, 1.35, 3.6, '#4B5D52', 0, 10.3, 0, { seg: 4 }); addBox(g, 0.16, 1.2, 0.16, '#F5C451', 0, 12.5, 0);
    addBox(g, 2.46, 2.2, 2.26, '#9A7A58', 0, 3.6, 0, { mat: std('#8A6A4B') });
  } else if (cityId === 'newyork') {
    const base = '#7C8BA1';
    addBox(g, 5.2, 5.0, 4.6, base, 0, 2.5, 0, { mat: std(base, { map: windowsTexture(base, '#FFE9A8', '#243449', time === 'night') }) });
    addBox(g, 4.2, 4.2, 3.8, '#94A3B8', 0, 7.1, 0, { map: windowsTexture('#94A3B8', '#FFE9A8', '#243449', time === 'night') });
    addBox(g, 3.0, 3.8, 2.8, '#A7B4C6', 0, 11.1, 0, { map: windowsTexture('#A7B4C6', '#FFE9A8', '#243449', time === 'night') });
    addBox(g, 1.6, 2.8, 1.6, '#B6C2D2', 0, 14.4, 0);
    addCyl(g, 0.04, 0.55, 3.6, '#CBD5E1', 0, 17.4, 0, { seg: 8 });
    addBox(g, 0.14, 2.5, 0.14, '#E2E8F0', 0, 20.0, 0);
    addSphere(g, 0.2, '#EF4444', 0, 21.3, 0, { mat: std('#EF4444', { emissive: '#FF2222', emissiveIntensity: 1.4 }) });
    addNeonSign(g, 'NEW YORK', 0, 5.8, 2.5, 4.2, 1.1, '#FACC15', 0, 'rgba(20,20,30,.9)');
  } else if (cityId === 'dubai') {
    const gold = '#D9B26A';
    for (let i = 0; i < 6; i++) addBox(g, 4.6 - i * 0.62, 3.2, 4.0 - i * 0.52, i % 2 ? '#C9A96B' : '#E3C78F', 0, 1.6 + i * 3.2, 0, { map: windowsTexture(i % 2 ? '#C9A96B' : '#E3C78F', '#FFF2BF', '#3B2F1E', time === 'night'), metalness: 0.25, roughness: 0.35 });
    addCyl(g, 0.2, 1.2, 5.0, '#E3C78F', 0, 22.2, 0, { seg: 8 });
    addCyl(g, 0.02, 0.2, 4.2, '#F5C451', 0, 26.8, 0, { seg: 6, mat: std('#F5C451', { metalness: 0.6, roughness: 0.25 }) });
    addSphere(g, 0.22, '#FFF3C4', 0, 29.0, 0, { mat: std('#FFF3C4', { emissive: '#FFE9A8', emissiveIntensity: 2.8 }) });
  } else if (cityId === 'tokyo') {
    const red = '#D93A3A', white = '#F4F1E8';
    for (const sx of [-1.7, 1.7]) for (const sz of [-1.4, 1.4]) addBox(g, 0.38, 6.2, 0.38, red, sx, 3.1, sz, { rz: sx * -0.07, rx: sz * -0.05 });
    addBox(g, 4.4, 0.38, 3.6, red, 0, 5.6, 0); addBox(g, 3.2, 0.32, 2.6, white, 0, 7.0, 0);
    addBox(g, 2.2, 3.4, 1.8, red, 0, 8.8, 0); addBox(g, 1.6, 0.26, 1.4, white, 0, 10.4, 0);
    addBox(g, 0.32, 3.2, 0.32, red, 0, 12.0, 0); addBox(g, 0.14, 1.6, 0.14, white, 0, 14.2, 0);
    addCyl(g, 0.34, 0.34, 0.24, '#FFE28A', 0, 9.6, 0.94, { rx: Math.PI / 2, mat: std('#FFE28A', { emissive: '#FFD15C', emissiveIntensity: 2 }) });
    addNeonSign(g, 'TOKYO', 0, 4.7, 2.4, 3.4, 0.95, '#37E6FF', 0, 'rgba(20,8,30,.88)');
  }
  parent.add(g); return g;
}

function buildSkyline(parent, cityId, z, time, opts = {}) {
  const city = CITIES_BY_ID[cityId] || CITIES_BY_ID.newyork;
  const g = new THREE.Group(); g.userData.type = 'skyline';
  const night = time === 'night' || time === 'sunset';
  const count = opts.count || 13;
  const spread = opts.spread || 30;
  const baseColors = cityId === 'newyork' ? ['#64748B', '#7C8BA1', '#94A3B8', '#475569', '#8593A8']
    : cityId === 'paris' ? ['#E8D8B8', '#DCC9A6', '#C9B592', '#B9C6D6', '#EADFC8']
    : cityId === 'tokyo' ? ['#3B3F5C', '#4B4F77', '#6C5CE7', '#2D3250', '#5A4E9B']
    : cityId === 'dubai' ? ['#D8C3A5', '#E3C78F', '#C9A96B', '#B8D0E0', '#EAD8B0']
    : ['#9A6B52', '#B08968', '#C8B6A6', '#7F6A5A', '#AD8B73'];
  const winLit = cityId === 'tokyo' ? '#FF77C8' : '#FFE9A8';
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0.5 : i / (count - 1);
    const x = (frac - 0.5) * spread + (Math.sin(i * 12.7) * 1.2);
    const w = 2.2 + ((i * 7) % 5) * 0.42;
    const h = cityId === 'dubai' ? 8 + ((i * 5) % 7) * 1.7 : cityId === 'newyork' ? 7 + ((i * 3) % 6) * 1.6 : 5 + ((i * 5) % 5) * 1.4;
    const color = baseColors[i % baseColors.length];
    const tex = windowsTexture(color, winLit, '#1E293B', night);
    tex.repeat.set(Math.max(1, Math.round(w / 2.2)), Math.max(1, Math.round(h / 4)));
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.6), std(color, { map: tex, roughness: 0.8 }));
    b.position.set(x, h / 2 - 0.2, z - (i % 3) * 1.8); b.castShadow = false; b.receiveShadow = false; g.add(b);
    if (i % 3 === 0) {
      addBox(g, w * 0.55, 0.9, 1.6, '#334155', x, h + 0.25, z - (i % 3) * 1.8, { cast: false });
      if (i % 2 === 0) addBox(g, 0.1, 1.6, 0.1, '#CBD5E1', x, h + 1.4, z - (i % 3) * 1.8, { cast: false });
    }
    if (cityId === 'paris' && i % 2 === 0) {
      addBox(g, w * 0.7, 0.9, 2.0, '#7B8794', x, h + 0.15, z - (i % 3) * 1.8, { cast: false });
    }
  }
  // landmark placed in the middle, in front of skyline but behind the scene
  addLandmark(g, cityId, opts.landmarkX ?? 0, z + (opts.landmarkDz ?? 3.2), opts.landmarkScale ?? 0.62, time);
  parent.add(g); return g;
}

// ---------- city-specific street dressing ----------
function cityStreetProps(parent, cityId, time, state) {
  const night = time === 'night' || time === 'sunset';
  if (cityId === 'newyork') {
    addNeonSign(parent, 'TIMES', -8.5, 7.4, -6, 4.0, 1.2, '#FACC15', 0.25, 'rgba(20,10,30,.85)');
    addNeonSign(parent, 'PIZZA', 8.8, 5.2, -4, 3.4, 1.0, '#FF5A5A', -0.2, 'rgba(30,10,10,.85)');
    addBox(parent, 0.8, 1.8, 0.8, '#475569', -5.2, 8.2, -6, { cast: false });
    const cart = new THREE.Group(); cart.position.set(6.2, 0, 2.6);
    addBox(cart, 2.2, 1.0, 1.1, '#E5E7EB', 0, 0.8, 0); addBox(cart, 2.4, 0.12, 1.3, '#FACC15', 0, 1.95, 0);
    addBox(cart, 0.08, 1.0, 0.08, '#475569', -0.9, 1.45, 0.4); addBox(cart, 0.08, 1.0, 0.08, '#475569', 0.9, 1.45, 0.4);
    addCyl(cart, 0.3, 0.3, 0.16, '#111827', -0.7, 0.3, 0.55, { rx: Math.PI / 2 }); addCyl(cart, 0.3, 0.3, 0.16, '#111827', 0.7, 0.3, 0.55, { rx: Math.PI / 2 });
    addLabel(cart, 'HOT-DOG', 0, 1.98, 0.66, 1.5, 0.4, { color: '#111111', bg: 'rgba(250,204,21,.95)' });
    addBox(cart, 0.28, 0.2, 0.28, '#DC2626', -0.55, 1.25, 0.2); addBox(cart, 0.28, 0.2, 0.28, '#DC2626', -0.15, 1.25, 0.2);
    parent.add(cart); state.steam = addSphere(parent, 0.5, '#FFFFFF', -2.5, 0.4, 2.2, { WS: 8, opacity: 0.16, transparent: true, cast: false, sy: 0.5 });
  } else if (cityId === 'paris') {
    const cafe = new THREE.Group(); cafe.position.set(-7.4, 0, 1.4);
    addBox(cafe, 5.2, 0.16, 2.4, '#7C2D12', 0, 3.0, 0); addBox(cafe, 5.2, 0.5, 0.12, '#991B1B', 0, 2.7, 1.2);
    addLabel(cafe, 'CAFÉ', 0, 2.48, 1.27, 2.0, 0.55, { color: '#FFF3D6', bg: 'rgba(127,29,29,.92)' });
    for (const x of [-2.2, 2.2]) addCyl(cafe, 0.08, 0.08, 3.0, '#1F2937', x, 1.5, 0.9, { seg: 7 });
    for (const x of [-1.3, 1.3]) {
      addCyl(cafe, 0.55, 0.55, 0.08, '#F8F3E3', x, 0.85, 0.8, { seg: 12 }); addCyl(cafe, 0.07, 0.07, 0.85, '#1F2937', x, 0.43, 0.8, { seg: 7 });
      addBox(cafe, 0.55, 0.12, 0.55, '#7C2D12', x - 0.8, 0.55, 0.8); addBox(cafe, 0.55, 0.7, 0.1, '#7C2D12', x - 0.8, 0.95, 0.55);
      addCyl(cafe, 0.07, 0.07, 0.08, '#FFFFFF', x - 0.15, 0.97, 0.78, { seg: 8 }); addCyl(cafe, 0.07, 0.07, 0.08, '#FFFFFF', x + 0.2, 0.97, 0.9, { seg: 8 });
    }
    parent.add(cafe);
    addNeonSign(parent, 'BOULANGERIE', 8.2, 4.2, -4.4, 4.4, 0.95, '#FFE7A8', -0.25, 'rgba(60,30,10,.9)');
    addCyl(parent, 0.55, 0.6, 3.2, '#1F513F', -10.5, 1.6, 3.2, { seg: 8 }); addSphere(parent, 0.65, '#1F513F', -10.5, 3.3, 3.2, { sy: 0.8 });
  } else if (cityId === 'tokyo') {
    addNeonSign(parent, 'RAMEN', -7.2, 4.1, -3.2, 3.2, 1.0, '#FF4FA3', 0.3, 'rgba(20,6,28,.9)');
    addNeonSign(parent, 'カラオケ', 7.6, 5.6, -4.0, 3.0, 1.1, '#37E6FF', -0.25, 'rgba(8,16,30,.9)');
    addNeonSign(parent, 'SUSHI', 9.4, 3.0, -2.2, 2.6, 0.8, '#3B9EFF', -0.35, 'rgba(12,20,12,.9)');
    for (const [vx, color] of [[-4.4, '#EF4444'], [-3.6, '#3B82F6'], [5.2, '#F97316']]) {
      const vend = new THREE.Group(); vend.position.set(vx, 0, -3.6);
      addBox(vend, 1.3, 2.2, 0.8, '#F8FAFC', 0, 1.1, 0); addBox(vend, 1.08, 1.15, 0.05, color, 0, 1.5, 0.42);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) addBox(vend, 0.16, 0.22, 0.06, r % 2 ? '#FDE68A' : '#BFDBFE', -0.36 + c * 0.24, 1.15 + r * 0.3, 0.46, { cast: false, mat: std(r % 2 ? '#FDE68A' : '#BFDBFE', { emissive: r % 2 ? '#FDE68A' : '#BFDBFE', emissiveIntensity: 0.45 }) });
      addBox(vend, 1.1, 0.42, 0.05, '#0F172A', 0, 0.45, 0.42);
      parent.add(vend);
    }
  } else if (cityId === 'dubai') {
    const mall = new THREE.Group(); mall.position.set(-7.8, 0, -3.4);
    addBox(mall, 5.6, 5.4, 2.0, '#E3C78F', 0, 2.7, 0, { metalness: 0.2 }); addBox(mall, 5.9, 0.35, 2.3, '#F5C451', 0, 5.4, 0, { metalness: 0.4 });
    addLabel(mall, 'LUXE', 0, 4.2, 1.03, 3.0, 1.0, { color: '#3B2A0A', bg: 'rgba(245,196,81,.96)' });
    for (let i = 0; i < 4; i++) addBox(mall, 0.8, 1.4, 0.1, '#1E293B', -1.9 + i * 1.25, 2.1, 1.05, { mat: std('#1E293B', { emissive: '#FFE9A8', emissiveIntensity: 0.25 }) });
    parent.add(mall);
    addNeonSign(parent, 'GOLD', 8.2, 5.0, -4.2, 3.2, 1.0, '#F5C451', -0.25, 'rgba(35,25,8,.9)');
    const fountain = new THREE.Group(); fountain.position.set(5.8, 0, 2.4);
    addCyl(fountain, 1.5, 1.6, 0.55, '#E5E7EB', 0, 0.27, 0, { seg: 16 }); addCyl(fountain, 1.3, 1.3, 0.1, '#38BDF8', 0, 0.55, 0, { seg: 16, mat: std('#38BDF8', { roughness: 0.15, transparent: true, opacity: 0.8 }) });
    addCyl(fountain, 0.13, 0.2, 1.5, '#D4AF37', 0, 1.15, 0, { seg: 8 }); addSphere(fountain, 0.35, '#D4AF37', 0, 1.95, 0, { metalness: 0.5, roughness: 0.3 });
    parent.add(fountain);
  } else if (cityId === 'london') {
    addNeonSign(parent, 'TEA ROOM', -7.6, 4.1, -3.6, 3.8, 0.9, '#FDE68A', 0.28, 'rgba(30,18,12,.9)');
    addNeonSign(parent, 'FISH & CHIPS', 7.8, 4.4, -4.2, 4.0, 0.9, '#BFDBFE', -0.25, 'rgba(10,18,30,.9)');
    for (const [px, pz] of [[6.4, 2.8], [-6.2, 3.2]]) {
      const box = new THREE.Group(); box.position.set(px, 0, pz);
      addBox(box, 1.05, 2.3, 1.05, '#DC2626', 0, 1.15, 0); addBox(box, 1.15, 0.18, 1.15, '#B91C1C', 0, 2.36, 0);
      addBox(box, 0.7, 1.15, 0.05, '#BAE6FD', 0, 1.5, 0.53, { mat: std('#BAE6FD', { roughness: 0.2, emissive: '#7DD3FC', emissiveIntensity: 0.25 }) });
      addLabel(box, 'PHONE', 0, 2.06, 0.54, 0.8, 0.24, { color: '#FFFFFF' });
      parent.add(box);
    }
    // red post box
    addCyl(parent, 0.34, 0.34, 1.35, '#DC2626', -3.6, 0.68, 3.0, { seg: 10 }); addSphere(parent, 0.37, '#DC2626', -3.6, 1.4, 3.0, { sy: 0.45 });
  }
}

// ---------- street ----------
function buildStreet(parent, city, scene, time, state) {
  const night = time === 'night' || time === 'sunset';
  addFloor(parent, 80, 60, 'asphalt', city, -0.02, 0, [14, 10]);
  // road markings
  for (let i = -8; i <= 8; i++) addBox(parent, 1.8, 0.03, 0.24, '#FDE68A', i * 4.2, 0.0, 3.4, { cast: false });
  for (let i = -8; i <= 8; i += 2) addBox(parent, 0.5, 0.03, 4.8, '#F8FAFC', i * 4.2, 0.0, -2.6, { cast: false });
  // sidewalks
  addBox(parent, 80, 0.22, 7.5, city.colors.building2, 0, 0.1, -7.6); addBox(parent, 80, 0.22, 7.5, '#9CA3AF', 0, 0.1, 8.8);
  addBox(parent, 80, 0.26, 0.35, '#E5E7EB', 0, 0.12, -3.9);
  // main buildings left/right aligned on sidewalk, art-directed with doors/shops
  const shopNames = { newyork: ['DELI', 'TAXI', 'NEWS'], paris: ['CAFÉ', 'FLEURS', 'BOULANGERIE'], tokyo: ['RAMEN', 'SUSHI', 'KARAOKÉ'], dubai: ['LUXE', 'GOLD', 'CAFÉ'], london: ['TEA', 'BOOKS', 'FISH & CHIPS'] }[city.id] || ['SHOP'];
  const positions = [-11.5, -5.2, 5.6, 11.8];
  const palette = city.id === 'paris' ? ['#E8D8B8', '#D9C4A0', '#C8B08B', '#E4D2B4'] : city.id === 'tokyo' ? ['#3B3F5C', '#343152', '#44406B', '#2D2A46'] : city.id === 'dubai' ? ['#D8C3A5', '#E3C78F', '#C9B49A', '#EAD8B0'] : city.id === 'london' ? ['#9A6B52', '#A97C62', '#84604D', '#B08D76'] : ['#64748B', '#75859B', '#586579', '#8492A6'];
  positions.forEach((x, i) => {
    const w = 5.2, h = 7.5 + (i % 3) * 1.8 + (city.id === 'newyork' ? 3 : 0), d = 3.6;
    const col = palette[i % palette.length];
    const tex = windowsTexture(col, city.id === 'tokyo' ? '#FF8BD0' : '#FFE9A8', city.id === 'tokyo' ? '#141428' : '#263247', night);
    tex.repeat.set(2, Math.round(h / 3.6));
    const b = addBox(parent, w, h, d, col, x, h / 2 + 0.2, -9.4, { map: tex, roughness: 0.82 });
    // roof
    if (city.id === 'paris') addBox(parent, w + 0.2, 0.9, d + 0.2, '#7B8794', x, h + 0.6, -9.4);
    else addBox(parent, w + 0.25, 0.28, d + 0.25, darken(col), x, h + 0.36, -9.4);
    // shop front at street level
    addBox(parent, w * 0.62, 1.8, 0.14, '#0F172A', x, 1.32, -7.55, { mat: std('#0F172A', { emissive: city.id === 'tokyo' ? '#FF4FA3' : '#FFE0A0', emissiveIntensity: night ? 0.55 : 0.18, roughness: 0.25 }) });
    addBox(parent, w * 0.62, 0.18, 1.2, i % 2 ? city.colors.accent2 : city.colors.accent, x, 2.35, -7.0);
    addBox(parent, w * 0.3, 1.5, 0.1, darken(col, 0.7), x - w * 0.34, 1.2, -7.57);
    addLabel(parent, shopNames[i % shopNames.length], x, 2.85, -7.5, w * 0.66, 0.8, { color: '#FFF7D6', bg: 'rgba(15,15,20,.85)' });
    // upper awnings / balconies
    if (city.id === 'paris') for (let f = 0; f < 2; f++) addBox(parent, w * 0.8, 0.1, 0.5, '#1F2937', x, 4.7 + f * 2.2, -7.5);
    if (city.id === 'newyork' && i % 2 === 0) { addCyl(parent, 0.7, 0.7, 1.2, '#7C5A3A', x + 1.2, h + 1.0, -9.6, { seg: 8 }); addCyl(parent, 0.05, 0.75, 0.4, '#5B4130', x + 1.2, h + 1.8, -9.6, { seg: 8 }); }
  });
  // central background skyline visible above street + landmark
  buildSkyline(parent, city.id, -22, time, { count: 13, spread: 44, landmarkScale: 0.74, landmarkDz: 15.3, landmarkX: 0 });
  cityStreetProps(parent, city.id, time, state);
  // street lamps and trees
  for (const x of [-12, -4, 4, 12]) makeStreetLamp(parent, x, -4.6, night ? '#FFE3A0' : '#FFF3C4').scale.setScalar(0.95);
  const treeKind = city.id === 'tokyo' ? 'sakura' : city.id === 'dubai' ? 'palm' : city.id === 'paris' || city.id === 'london' ? 'round' : 'round';
  for (const [x, z, s] of [[-14.5, 1.5, 1.1], [14.6, -1.2, 1.15], [9.6, 6.8, 0.9]]) makeTree(parent, x, z, s, treeKind);
  // cars
  const carColors = city.id === 'newyork' ? ['#FACC15', '#FACC15', '#E5E7EB', '#DC2626'] : city.id === 'london' ? ['#DC2626', '#111827', '#1D4ED8', '#DC2626'] : city.id === 'dubai' ? ['#F5C451', '#DC2626', '#F8FAFC', '#0EA5E9'] : city.id === 'tokyo' ? ['#F8FAFC', '#FF4FA3', '#37E6FF', '#111827'] : ['#E4572E', '#1D4ED8', '#F8FAFC', '#111827'];
  for (let i = 0; i < 4; i++) {
    let car;
    if (city.id === 'london' && i === 0) { car = makeCar('#DC2626', 'bus'); car.position.set(-6, 0, 0.2); car.userData = { type: 'car', speed: 2.2, minX: -30, maxX: 30, dir: 1, lane: 0.2 }; parent.add(car); continue; }
    const type = city.id === 'newyork' && i === 1 ? 'taxi' : city.id === 'dubai' && i === 1 ? 'sport' : 'car';
    car = makeCar(carColors[i % carColors.length], type);
    const dir = i < 2 ? 1 : -1; const lane = i < 2 ? 4.7 : 1.8;
    car.position.set(-18 + i * 11, 0, lane); if (dir < 0) car.rotation.y = Math.PI;
    car.userData = { type: 'car', speed: 3.4 + i * 0.8, minX: -36, maxX: 36, dir, lane };
    parent.add(car);
  }
  // pedestrians on the near sidewalk and far sidewalk
  const tops = ['#EF4444', '#3B82F6', '#FACC15', '#8B5CF6', '#22C55E', '#F97316', '#EC4899', '#14B8A6'];
  for (let i = 0; i < 7; i++) makePerson(parent, { top: tops[i % tops.length], bottom: i % 2 ? '#1F2937' : '#334155', hair: i % 3 ? '#3B2314' : '#E2C16B' }, -11 + i * 3.7, i % 2 ? 7.1 : -5.0, i + 1, 1.8, i % 2 ? 0 : Math.PI);
  // extra green areas on Paris/London
  if (city.id === 'paris') for (let i = -2; i <= 2; i++) addBox(parent, 1.5, 0.45, 0.5, '#8B5E34', 12.5, 0.25, 6.5 + i * 0.0, {});
}

// ---------- interiors ----------
function roomShell(parent, city, time, opts = {}) {
  const w = opts.w || 13, d = opts.d || 9, h = opts.h || 5.4, wallColor = opts.wall || '#E7E2D8', floorKind = opts.floor || 'floor_wood', zBack = opts.zBack ?? -3.2;
  // floor
  addFloor(parent, w, d + 2, floorKind, city, 0, 0, opts.floorRepeat || [5, 4]);
  // back wall with a central window opening
  const winW = opts.winW ?? 4.2, winH = opts.winH ?? 2.6, winY = opts.winY ?? 2.3, wy = h;
  const sideW = (w - winW) / 2;
  addBox(parent, sideW, wy, 0.3, wallColor, -w / 2 + sideW / 2, wy / 2, zBack);
  addBox(parent, sideW, wy, 0.3, wallColor, w / 2 - sideW / 2, wy / 2, zBack);
  addBox(parent, winW, wy - (winY + winH / 2), 0.3, wallColor, 0, (wy + winY + winH / 2) / 2, zBack);
  addBox(parent, winW, winY - winH / 2, 0.3, wallColor, 0, (winY - winH / 2) / 2, zBack);
  // window frame
  const frameCol = opts.frame || '#F8FAFC';
  addBox(parent, winW + 0.25, 0.18, 0.42, frameCol, 0, winY + winH / 2, zBack); addBox(parent, winW + 0.25, 0.2, 0.55, frameCol, 0, winY - winH / 2, zBack);
  addBox(parent, 0.14, winH, 0.4, frameCol, 0, winY, zBack); addBox(parent, 0.16, winH, 0.38, frameCol, -winW / 2, winY, zBack); addBox(parent, 0.16, winH, 0.38, frameCol, winW / 2, winY, zBack);
  // baseboards and side walls (partial for a diorama feel)
  addBox(parent, w, 0.28, 0.34, opts.baseboard || '#D6D3D1', 0, 0.14, zBack + 0.04);
  addBox(parent, 0.3, h, d, darken(wallColor, 0.9), -w / 2, h / 2, zBack + d / 2 - 0.2);
  addBox(parent, 0.3, h, d, wallColor, w / 2, h / 2, zBack + d / 2 - 0.2);
  // ceiling beam at the front top (gives a stage feeling while keeping camera view open)
  addBox(parent, w + 0.2, 0.32, 0.5, darken(wallColor, 0.75), 0, h + 0.05, zBack + 0.15);
  // skyline outside the window
  buildSkyline(parent, city.id, zBack - 9, time, { count: 11, spread: 32, landmarkScale: 0.5, landmarkDz: 4.0, landmarkX: city.id === 'paris' ? 2.5 : 0 });
  return { w, d, h, zBack, winW, winH, winY };
}

function outsideGround(parent, color, zBack, city) {
  addBox(parent, 60, 0.3, 30, color, 0, -0.4, zBack - 12, { cast: false });
}

function buildModestHome(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 11, d: 8, h: 4.8, wall: '#B9A58C', wall2: '#A8957C', floor: 'floor_wood', winW: 2.8, winH: 1.9, winY: 2.5, frame: '#8B6B4A', baseboard: '#7A5C40', floorRepeat: [3, 3] });
  outsideGround(parent, '#6B7280', zBack, city);
  // curtains (worn)
  for (const sd of [-1, 1]) addBox(parent, 0.55, 2.15, 0.12, '#9A7B6B', sd * 1.55, 2.5, zBack + 0.24);
  // small bed left
  const bed = new THREE.Group(); bed.position.set(-3.5, 0, zBack + 1.5);
  addBox(bed, 2.3, 0.5, 3.1, '#6B4E3D', 0, 0.35, 0); addBox(bed, 2.1, 0.28, 2.9, '#DDD6CC', 0, 0.72, 0); addBox(bed, 2.1, 0.16, 1.7, '#7C8B9E', 0, 0.9, 0.55); addBox(bed, 1.5, 0.2, 0.7, '#F4F1EA', 0, 0.95, -0.95);
  addBox(bed, 2.3, 1.0, 0.18, '#6B4E3D', 0, 0.8, -1.55); addBox(bed, 0.16, 1.0, 0.18, '#6B4E3D', -1.1, 0.8, 1.5); addBox(bed, 0.16, 1.0, 0.18, '#6B4E3D', 1.1, 0.8, 1.5);
  parent.add(bed);
  // small table + two chairs center-right
  const tbl = new THREE.Group(); tbl.position.set(1.6, 0, zBack + 2.6);
  addBox(tbl, 2.0, 0.12, 1.1, '#8B5E34', 0, 0.95, 0); for (const sx of [-0.8, 0.8]) for (const sz of [-0.4, 0.4]) addBox(tbl, 0.12, 0.95, 0.12, '#6B4226', sx, 0.48, sz);
  addCyl(tbl, 0.26, 0.26, 0.08, '#F8F3E3', 0, 1.06, 0.1, { seg: 10 }); addCyl(tbl, 0.2, 0.2, 0.3, '#EF4444', 0, 1.2, 0.1, { seg: 8 });
  addBox(tbl, 0.45, 0.3, 0.12, '#FDE68A', -0.55, 1.18, -0.1, { rx: -0.25 });
  parent.add(tbl);
  for (const [cx, cz, ry] of [[0.3, zBack + 2.6, 0], [2.9, zBack + 2.6, Math.PI]]) {
    const ch = new THREE.Group(); ch.position.set(cx, 0, cz); ch.rotation.y = ry;
    addBox(ch, 0.7, 0.1, 0.7, '#7A5C40', 0, 0.55, 0); addBox(ch, 0.7, 0.8, 0.1, '#7A5C40', 0, 0.95, -0.32);
    for (const sx of [-0.28, 0.28]) for (const sz of [-0.28, 0.28]) addBox(ch, 0.08, 0.55, 0.08, '#5B4130', sx, 0.28, sz);
    parent.add(ch);
  }
  // old TV on crate right
  const tv = new THREE.Group(); tv.position.set(4.2, 0, zBack + 1.2);
  addBox(tv, 1.3, 0.8, 0.9, '#8B6B4A', 0, 0.4, 0); addBox(tv, 1.7, 1.15, 0.35, '#3F3F46', 0, 1.45, 0); addBox(tv, 1.35, 0.85, 0.08, '#1D4ED8', 0, 1.48, 0.2, { mat: std('#1D4ED8', { emissive: '#60A5FA', emissiveIntensity: 0.45, roughness: 0.2 }) });
  addBox(tv, 0.06, 0.5, 0.06, '#A1A1AA', -0.55, 2.1, 0); addBox(tv, 0.06, 0.5, 0.06, '#A1A1AA', 0.55, 2.1, 0);
  parent.add(tv);
  // kitchenette corner left back
  addBox(parent, 2.4, 0.95, 0.9, '#D6C6B0', -3.6, 0.48, zBack + 0.75); addBox(parent, 2.5, 0.12, 1.0, '#8B6B4A', -3.6, 0.98, zBack + 0.75);
  addCyl(parent, 0.2, 0.16, 0.34, '#9CA3AF', -4.2, 1.2, zBack + 0.75, { seg: 10 }); addBox(parent, 0.5, 0.06, 0.5, '#374151', -3.2, 1.06, zBack + 0.8);
  // shelf with jars
  addBox(parent, 1.8, 0.1, 0.4, '#6B4226', 3.9, 3.35, zBack + 0.28);
  for (let i = 0; i < 4; i++) addCyl(parent, 0.11, 0.11, 0.28, ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6'][i], 3.3 + i * 0.4, 3.55, zBack + 0.28, { seg: 8 });
  // worn rug + plant + lamp
  addBox(parent, 3.6, 0.04, 2.4, '#8B5E5E', 0.4, 0.03, zBack + 3.6); addBox(parent, 3.0, 0.045, 1.8, '#A67575', 0.4, 0.035, zBack + 3.6);
  addPlant(parent, 4.0, zBack + 4.0, 0.8, '#8B5E34');
  const lamp = addCyl(parent, 0.04, 0.2, 1.7, '#6B4226', -4.4, 0.85, zBack + 3.3, { seg: 7 });
  addCyl(parent, 0.38, 0.26, 0.5, '#F4D58D', -4.4, 1.85, zBack + 3.3, { seg: 10, mat: std('#F4D58D', { emissive: '#FFD98A', emissiveIntensity: 0.6 }) });
  const warm = new THREE.PointLight('#FFD9A0', 22, 12, 2); warm.position.set(-2.5, 3.2, zBack + 3); parent.add(warm);
  addNeonSign(parent, 'HOME', 0.2, 4.05, zBack + 0.22, 1.9, 0.62, '#FFE7A8', 0, 'rgba(60,40,25,.55)');
  state.extra = [{ type: 'dust' }];
}

function buildVilla(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 15, d: 10, h: 6.2, wall: '#F1EEE8', wall2: '#E7E1D8', floor: 'marble', winW: 7.4, winH: 3.9, winY: 2.8, frame: '#D4AF37', baseboard: '#D4AF37', floorRepeat: [6, 5], zBack: -3.6 });
  outsideGround(parent, '#5F8F5A', zBack, city);
  // curtains gold + columns
  for (const sd of [-1, 1]) addBox(parent, 0.8, 4.2, 0.2, '#C9A24B', sd * 3.95, 2.8, zBack + 0.26);
  for (const x of [-5.2, -2.7, 2.7, 5.2]) { addCyl(parent, 0.3, 0.34, 6.0, '#F8F6F0', x, 3.0, zBack + 0.45, { seg: 12 }); addBox(parent, 0.85, 0.24, 0.85, '#D4AF37', x, 0.12, zBack + 0.45); addBox(parent, 0.85, 0.24, 0.85, '#D4AF37', x, 5.95, zBack + 0.45); }
  // chandelier
  addCyl(parent, 0.04, 0.04, 1.4, '#D4AF37', 0, 5.5, zBack + 3.2, { seg: 6 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; addSphere(parent, 0.13, '#FFF3C4', Math.cos(a) * 1.1, 4.65 + (i % 2) * 0.15, zBack + 3.2 + Math.sin(a) * 1.1, { mat: std('#FFF3C4', { emissive: '#FFE08A', emissiveIntensity: 2.2 }), cast: false }); }
  const goldLight = new THREE.PointLight('#FFE6B0', 45, 20, 2); goldLight.position.set(0, 4.4, zBack + 3.5); parent.add(goldLight);
  // grand sofa set
  const sofa = new THREE.Group(); sofa.position.set(0.2, 0, zBack + 2.6);
  addBox(sofa, 5.6, 0.65, 1.7, '#E9E3D6', 0, 0.5, 0); addBox(sofa, 5.6, 1.25, 0.45, '#E9E3D6', 0, 1.15, 0.75); addBox(sofa, 0.5, 0.9, 1.7, '#DED6C6', -2.8, 0.8, 0); addBox(sofa, 0.5, 0.9, 1.7, '#DED6C6', 2.8, 0.8, 0);
  for (const x of [-1.7, 1.7]) addBox(sofa, 1.6, 0.22, 1.2, '#C9A24B', x, 0.92, -0.15); addBox(sofa, 0.8, 0.8, 0.28, '#D4AF37', 0.2, 1.0, 0.45);
  parent.add(sofa);
  // glass coffee table
  addBox(parent, 3.0, 0.12, 1.5, '#BAE6FD', 0.2, 0.62, zBack + 4.4, { transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.3 }); for (const sx of [-1.3, 1.5]) addBox(parent, 0.12, 0.6, 1.2, '#D4AF37', sx - 0.2, 0.3, zBack + 4.4);
  addCyl(parent, 0.25, 0.25, 0.06, '#F5C451', 0.2, 0.73, zBack + 4.4, { seg: 12, metalness: 0.5 });
  // big rug
  addBox(parent, 7.5, 0.05, 4.6, '#E7DCC8', 0.2, 0.05, zBack + 3.6); addBox(parent, 6.8, 0.055, 3.9, '#DCCDB0', 0.2, 0.058, zBack + 3.6);
  // TV wall on left side
  addBox(parent, 0.25, 2.2, 4.2, '#0F172A', -7.1, 3.0, zBack + 3.4); addBox(parent, 0.1, 1.7, 3.4, '#1D4ED8', -6.95, 3.0, zBack + 3.4, { mat: std('#1D4ED8', { emissive: '#60A5FA', emissiveIntensity: 0.5, roughness: 0.15 }) });
  addBox(parent, 0.7, 0.55, 4.8, '#D4AF37', -6.9, 0.28, zBack + 3.4);
  // stairs on right
  for (let i = 0; i < 7; i++) addBox(parent, 1.7, 0.28, 0.7, i % 2 ? '#F8F6F0' : '#EDE8DF', 5.8, 0.3 + i * 0.3, zBack + 4.2 - i * 0.62);
  addBox(parent, 0.14, 0.9, 4.6, '#D4AF37', 6.6, 2.1, zBack + 2.3, { rx: -0.44 });
  // plants + art
  addPlant(parent, -5.1, zBack + 5.3, 1.5, '#F8F6F0'); addPlant(parent, 4.9, zBack + 5.5, 1.4, '#F8F6F0');
  addBox(parent, 1.5, 1.1, 0.08, '#D4AF37', -2.2, 4.55, zBack + 0.25); addBox(parent, 1.25, 0.85, 0.1, '#7C3AED', -2.2, 4.55, zBack + 0.27);
  addNeonSign(parent, 'VILLA', 0, 4.75, zBack + 0.3, 2.2, 0.6, '#F5C451', 0, 'rgba(30,25,10,.5)');
  state.extra = [{ type: 'sparkle', color: '#FFE08A' }];
}

function buildLuxuryApartment(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 14, d: 9, h: 5.8, wall: '#22242E', wall2: '#2B2D3A', floor: 'floor_wood', winW: 8.4, winH: 4.2, winY: 2.7, frame: '#111318', baseboard: '#3B3F52', floorRepeat: [6, 4], zBack: -3.4 });
  outsideGround(parent, '#1F2937', zBack, city);
  // window mullions and purple neon strip
  for (const x of [-2.1, 0, 2.1]) addBox(parent, 0.16, 4.2, 0.34, '#111318', x, 2.7, zBack);
  addBox(parent, 8.4, 0.16, 0.34, '#111318', 0, 3.3, zBack);
  for (const sd of [-1, 1]) addBox(parent, 0.16, 4.2, 0.3, '#8B5CF6', sd * 4.2, 2.7, zBack + 0.1, { mat: std('#8B5CF6', { emissive: '#8B5CF6', emissiveIntensity: 2.4 }) });
  const neon = new THREE.PointLight('#8B5CF6', 35, 16, 2); neon.position.set(0, 3.8, zBack + 2); parent.add(neon);
  // modern sofa (charcoal + purple cushions)
  const sofa = new THREE.Group(); sofa.position.set(-1.2, 0, zBack + 2.8);
  addBox(sofa, 5.0, 0.6, 1.6, '#3A3D4D', 0, 0.5, 0); addBox(sofa, 5.0, 1.1, 0.4, '#30323F', 0, 1.05, 0.72); addBox(sofa, 0.45, 0.85, 1.6, '#2B2D3A', -2.5, 0.75, 0); addBox(sofa, 0.45, 0.85, 1.6, '#2B2D3A', 2.5, 0.75, 0);
  addBox(sofa, 1.1, 0.8, 0.25, '#8B5CF6', -1.2, 0.95, 0.42); addBox(sofa, 1.1, 0.8, 0.25, '#EC4899', 0.9, 0.95, 0.42); addBox(sofa, 1.3, 0.2, 1.1, '#3B9EFF', -1.2, 0.9, -0.15, { roughness: 0.6 });
  parent.add(sofa);
  // low table with books + champagne
  addBox(parent, 2.8, 0.14, 1.4, '#111318', -1.2, 0.55, zBack + 4.6); for (const sx of [-1.2, 1.2]) addBox(parent, 0.12, 0.5, 1.2, '#F5C451', -1.2 + sx, 0.26, zBack + 4.6);
  addBox(parent, 0.6, 0.08, 0.42, '#3B9EFF', -1.6, 0.66, zBack + 4.6); addBox(parent, 0.5, 0.08, 0.36, '#EC4899', -1.55, 0.74, zBack + 4.62); addCyl(parent, 0.07, 0.1, 0.45, '#F5C451', -0.4, 0.85, zBack + 4.6, { seg: 8, metalness: 0.5 });
  // bar on right with stools and shelves
  addBox(parent, 3.4, 1.35, 1.1, '#171922', 4.8, 0.68, zBack + 1.9); addBox(parent, 3.7, 0.14, 1.35, '#F5C451', 4.8, 1.42, zBack + 1.9, { metalness: 0.4, roughness: 0.3 });
  for (const x of [3.8, 4.8, 5.8]) { addCyl(parent, 0.24, 0.24, 0.1, '#8B5CF6', x, 0.95, zBack + 3.0, { seg: 10 }); addCyl(parent, 0.06, 0.06, 0.9, '#D4D4D8', x, 0.45, zBack + 3.0, { seg: 6 }); }
  for (let sh = 0; sh < 2; sh++) { addBox(parent, 3.2, 0.1, 0.4, '#F5C451', 4.8, 2.7 + sh * 1.0, zBack + 0.3); for (let i = 0; i < 7; i++) addCyl(parent, 0.08, 0.08, 0.34, ['#3B9EFF', '#EC4899', '#8B5CF6', '#38BDF8'][i % 4], 3.5 + i * 0.42, 2.94 + sh * 1.0, zBack + 0.3, { seg: 8, mat: std(['#3B9EFF', '#EC4899', '#8B5CF6', '#38BDF8'][i % 4], { emissive: ['#3B9EFF', '#EC4899', '#8B5CF6', '#38BDF8'][i % 4], emissiveIntensity: 0.35 }) }); }
  // floor lamp + rug + plants + artwork
  addBox(parent, 7.0, 0.05, 3.6, '#2F2A4A', -0.8, 0.05, zBack + 3.7); addBox(parent, 6.2, 0.055, 2.9, '#3B3560', -0.8, 0.058, zBack + 3.7);
  addCyl(parent, 0.05, 0.25, 2.5, '#D4AF37', 6.0, 1.25, zBack + 4.6, { seg: 7 }); addCyl(parent, 0.36, 0.36, 0.5, '#FFE08A', 6.0, 2.65, zBack + 4.6, { seg: 10, mat: std('#FFE08A', { emissive: '#FFD15C', emissiveIntensity: 1.1 }) });
  addPlant(parent, -5.7, zBack + 4.9, 1.5, '#111318'); addPlant(parent, 2.2, zBack + 0.9, 1.2, '#F5C451');
  addBox(parent, 1.9, 1.3, 0.08, '#F5C451', -3.8, 4.15, zBack + 0.25); addBox(parent, 1.65, 1.05, 0.1, '#EC4899', -3.8, 4.15, zBack + 0.27, { mat: std('#EC4899', { emissive: '#EC4899', emissiveIntensity: 0.3 }) });
  addNeonSign(parent, 'PENTHOUSE', 0, 5.05, zBack + 0.32, 3.0, 0.7, '#3B9EFF', 0, 'rgba(15,10,30,.65)');
  state.extra = [{ type: 'sparkle', color: '#C4B5FD' }];
}

function buildSchool(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 14, d: 9.5, h: 5.3, wall: '#E9E4D2', wall2: '#DDD7C4', floor: 'floor_wood', winW: 3.4, winH: 2.4, winY: 2.7, frame: '#FFFFFF', baseboard: '#6B7F5E', floorRepeat: [5, 4] });
  outsideGround(parent, '#5F8F5A', zBack, city);
  // chalkboard left
  addBox(parent, 5.4, 2.5, 0.16, '#8B5E34', -3.5, 3.0, zBack + 0.22); addBox(parent, 5.05, 2.15, 0.08, '#245245', -3.5, 3.0, zBack + 0.31);
  addLabel(parent, "Aujourd'hui : exposé", -3.5, 3.25, zBack + 0.36, 4.4, 0.7, { color: '#F8FAFC' });
  addLabel(parent, 'Bravo à tous !', -3.5, 2.62, zBack + 0.36, 3.3, 0.5, { color: '#FDE68A' });
  addBox(parent, 5.2, 0.1, 0.3, '#A16207', -3.5, 1.74, zBack + 0.38);
  for (const [x, c] of [[-5.0, '#FFFFFF'], [-4.8, '#FDE68A'], [-4.55, '#FCA5A5']]) addCyl(parent, 0.045, 0.045, 0.22, c, x, 1.83, zBack + 0.4, { rz: Math.PI / 2, seg: 6 });
  // bookshelf + globe near board
  addBox(parent, 1.7, 3.2, 0.55, '#8B5E34', 0.7, 1.6, zBack + 0.5);
  for (let r = 0; r < 4; r++) { addBox(parent, 1.5, 0.08, 0.5, '#6B4226', 0.7, 0.65 + r * 0.72, zBack + 0.52); for (let i = 0; i < 6; i++) addBox(parent, 0.14, 0.42, 0.34, ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#8B5CF6', '#F97316'][(i + r) % 6], 0.1 + i * 0.21, 0.92 + r * 0.72, zBack + 0.52); }
  addSphere(parent, 0.36, '#3B82F6', 2.6, 2.1, zBack + 2.4); addBox(parent, 0.35, 0.12, 0.35, '#22C55E', 2.6, 2.1, zBack + 2.4, { cast: false }); addCyl(parent, 0.06, 0.16, 0.5, '#8B5E34', 2.6, 1.55, zBack + 2.4, { seg: 7 });
  // teacher desk + chair
  addBox(parent, 3.2, 0.95, 1.2, '#A97C50', -0.2, 0.5, zBack + 2.0); addBox(parent, 3.35, 0.14, 1.35, '#C2925F', -0.2, 1.02, zBack + 2.0); addBox(parent, 2.9, 0.72, 0.1, '#8B6B4A', -0.2, 0.5, zBack + 2.63);
  const tchair = new THREE.Group(); tchair.position.set(-0.2, 0, zBack + 3.2);
  addBox(tchair, 1.0, 0.14, 0.9, '#3B82F6', 0, 0.6, 0); addBox(tchair, 1.0, 1.0, 0.14, '#3B82F6', 0, 1.1, 0.42); addCyl(tchair, 0.08, 0.08, 0.55, '#1F2937', 0, 0.3, 0, { seg: 6 }); addBox(tchair, 0.9, 0.1, 0.8, '#1F2937', 0, 0.05, 0);
  parent.add(tchair);
  // pupils' desks in two rows
  const deskPositions = [[-4.4, zBack + 4.3], [-1.6, zBack + 4.3], [1.6, zBack + 4.3], [4.4, zBack + 4.3], [-4.4, zBack + 6.3], [-1.6, zBack + 6.3], [1.6, zBack + 6.3], [4.4, zBack + 6.3]];
  deskPositions.forEach(([x, z], i) => {
    addBox(parent, 1.7, 0.1, 0.9, '#C2925F', x, 0.86, z); for (const sx of [-0.7, 0.7]) addBox(parent, 0.1, 0.84, 0.8, '#374151', x + sx, 0.43, z);
    const ch = new THREE.Group(); ch.position.set(x, 0, z + 0.85);
    addBox(ch, 0.72, 0.1, 0.7, '#F97316', 0, 0.55, 0); addBox(ch, 0.72, 0.8, 0.1, '#F97316', 0, 0.95, 0.32); for (const sx of [-0.28, 0.28]) for (const sz of [-0.28, 0.28]) addBox(ch, 0.07, 0.55, 0.07, '#1F2937', sx, 0.28, sz);
    parent.add(ch);
    if (i % 2 === 0) { addBox(parent, 0.62, 0.04, 0.44, '#F8FAFC', x - 0.3, 0.94, z, { ry: 0.12 }); addBox(parent, 0.04, 0.04, 0.36, '#FACC15', x - 0.05, 0.98, z + 0.05, { ry: 0.4, rz: Math.PI / 2 }); }
  });
  // wall clock
  addCyl(parent, 0.52, 0.52, 0.1, '#F8FAFC', 3.3, 4.25, zBack + 0.24, { rx: Math.PI / 2, seg: 16 }); addBox(parent, 0.07, 0.34, 0.06, '#111827', 3.3, 4.38, zBack + 0.31); addBox(parent, 0.24, 0.07, 0.06, '#111827', 3.42, 4.25, zBack + 0.31);
  // poster / alphabet
  addBox(parent, 1.6, 1.9, 0.08, '#FDE68A', 5.25, 3.1, zBack + 0.24); addLabel(parent, 'ABC', 5.25, 3.35, zBack + 0.29, 1.3, 0.6, { color: '#B91C1C' }); addLabel(parent, '1 2 3', 5.25, 2.72, zBack + 0.29, 1.2, 0.5, { color: '#1D4ED8' });
  addPlant(parent, -6.0, zBack + 5.0, 1.2, '#C2925F');
  addNeonSign(parent, 'ÉCOLE', 0, 4.6, zBack + 0.28, 2.0, 0.6, '#FDE68A', 0, 'rgba(20,40,30,.5)');
  state.extra = [{ type: 'dust' }];
}

function buildShop(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 14, d: 9.5, h: 5.0, wall: '#F3EBDD', wall2: '#EAE0D0', floor: 'tile', winW: 5.2, winH: 2.5, winY: 2.6, frame: '#8B5E34', baseboard: '#8B5E34', floorRepeat: [6, 4] });
  outsideGround(parent, '#6B7280', zBack, city);
  // awning stripes
  for (let i = 0; i < 8; i++) addBox(parent, 0.66, 0.14, 1.5, i % 2 ? '#DC2626' : '#F8FAFC', -2.3 + i * 0.66, 4.12, zBack + 0.9, { rx: 0.18 });
  // back shelves full of products
  for (let sh = 0; sh < 3; sh++) {
    const y = 1.5 + sh * 0.95;
    addBox(parent, 6.2, 0.12, 0.5, '#D6C6B0', -1.7, y, zBack + 0.5);
    for (let i = 0; i < 16; i++) {
      const colors = ['#EF4444', '#FACC15', '#22C55E', '#3B82F6', '#F97316', '#EC4899', '#8B5CF6', '#14B8A6'];
      const c = colors[(i + sh * 3) % colors.length];
      if ((i + sh) % 3 === 0) addBox(parent, 0.3, 0.48, 0.3, c, -4.6 + i * 0.37, y + 0.31, zBack + 0.52);
      else if ((i + sh) % 3 === 1) addCyl(parent, 0.14, 0.14, 0.45, c, -4.6 + i * 0.37, y + 0.29, zBack + 0.52, { seg: 8 });
      else addBox(parent, 0.26, 0.62, 0.26, c, -4.6 + i * 0.37, y + 0.38, zBack + 0.52);
    }
  }
  addBox(parent, 1.5, 4.4, 0.6, '#E5E7EB', 4.6, 2.25, zBack + 0.5, { roughness: 0.3 }); addBox(parent, 1.3, 2.0, 0.1, '#BAE6FD', 4.6, 2.0, zBack + 0.82, { mat: std('#BAE6FD', { emissive: '#7DD3FC', emissiveIntensity: 0.3, roughness: 0.15 }) });
  for (let i = 0; i < 3; i++) { addBox(parent, 1.35, 0.08, 0.08, '#9CA3AF', 4.6, 1.4 + i * 0.65, zBack + 0.86); for (let j = 0; j < 5; j++) addCyl(parent, 0.07, 0.07, 0.22, ['#EF4444', '#FACC15', '#22C55E', '#3B82F6', '#EC4899'][j], 4.1 + j * 0.25, 1.56 + i * 0.65, zBack + 0.86, { seg: 8 }); }
  // counter
  addBox(parent, 4.6, 1.05, 1.4, '#8B5E34', 2.4, 0.55, zBack + 3.0); addBox(parent, 4.8, 0.14, 1.6, '#C2925F', 2.4, 1.12, zBack + 3.0); addBox(parent, 4.2, 0.7, 0.08, '#7A5230', 2.4, 0.55, zBack + 3.72);
  addBox(parent, 0.7, 0.5, 0.55, '#374151', 3.8, 1.42, zBack + 3.0); addBox(parent, 0.62, 0.35, 0.08, '#A7F3D0', 3.8, 1.55, zBack + 2.74, { mat: std('#A7F3D0', { emissive: '#34D399', emissiveIntensity: 0.5 }) });
  addBox(parent, 0.55, 0.72, 0.5, '#F97316', 1.5, 1.52, zBack + 3.0); addBox(parent, 0.55, 0.72, 0.5, '#3B82F6', 0.8, 1.52, zBack + 3.0);
  // crates of fruits and vegetables in front of counter
  for (const [cx, cz, cols] of [[-4.4, zBack + 4.1, ['#EF4444', '#F97316', '#FACC15']], [-2.4, zBack + 4.1, ['#22C55E', '#84CC16', '#16A34A']]]) {
    const crate = new THREE.Group(); crate.position.set(cx, 0, cz);
    addBox(crate, 1.7, 0.55, 1.05, '#B5814F', 0, 0.35, 0); addBox(crate, 1.55, 0.36, 0.92, '#8B6B4A', 0, 0.72, 0, { mat: std('#A97845') });
    for (let i = 0; i < 8; i++) addSphere(crate, 0.17, cols[i % 3], -0.58 + (i % 4) * 0.39, 0.85, -0.22 + Math.floor(i / 4) * 0.42, { roughness: 0.55 });
    parent.add(crate);
  }
  // small shopping cart near center
  const cart = new THREE.Group(); cart.position.set(-5.2, 0, zBack + 5.3); cart.rotation.y = 0.5;
  addBox(cart, 1.0, 0.72, 0.65, '#D1D5DB', 0, 0.85, 0, { transparent: true, opacity: 0.55, roughness: 0.3, metalness: 0.5 }); addBox(cart, 0.06, 0.6, 0.06, '#9CA3AF', -0.35, 0.45, 0.2); addBox(cart, 0.06, 0.6, 0.06, '#9CA3AF', 0.35, 0.45, 0.2);
  for (const sx of [-0.4, 0.4]) addCyl(cart, 0.11, 0.11, 0.08, '#111827', sx, 0.11, 0.3, { rx: Math.PI / 2, seg: 8 });
  addBox(cart, 0.9, 0.06, 0.06, '#9CA3AF', 0, 1.25, -0.38); addBox(cart, 0.06, 0.45, 0.06, '#9CA3AF', -0.45, 1.05, -0.38); addBox(cart, 0.06, 0.45, 0.06, '#9CA3AF', 0.45, 1.05, -0.38);
  addBox(cart, 0.35, 0.4, 0.3, '#22C55E', 0.1, 1.05, 0); addBox(cart, 0.3, 0.32, 0.28, '#F97316', -0.25, 1.0, 0.05);
  parent.add(cart);
  addNeonSign(parent, 'BOUTIQUE', 0, 4.32, zBack + 0.32, 3.4, 0.72, '#FDE68A', 0, 'rgba(60,30,10,.55)');
  addNeonSign(parent, 'OPEN', 4.6, 3.3, zBack + 0.9, 1.6, 0.5, '#FF5A5A', 0, 'rgba(20,8,8,.7)');
  addPlant(parent, 5.9, zBack + 4.7, 1.0, '#8B5E34');
  state.extra = [{ type: 'dust' }];
}

function buildRestaurant(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 14, d: 10, h: 5.4, wall: '#3A2A28', wall2: '#45302C', floor: 'tile', winW: 6.0, winH: 3.0, winY: 2.7, frame: '#D4AF37', baseboard: '#1F1614', floorRepeat: [7, 5] });
  outsideGround(parent, '#6B7280', zBack, city);
  // warm lamps
  const warm = new THREE.PointLight('#FFD7A0', 38, 18, 2); warm.position.set(0, 4.0, zBack + 4); parent.add(warm);
  // bar on left back with bottles
  addBox(parent, 4.4, 1.4, 1.2, '#5B3A2A', -4.2, 0.7, zBack + 1.3); addBox(parent, 4.6, 0.16, 1.4, '#C2925F', -4.2, 1.46, zBack + 1.3);
  for (let sh = 0; sh < 2; sh++) { addBox(parent, 4.2, 0.1, 0.4, '#8B5E34', -4.2, 2.6 + sh * 0.95, zBack + 0.32); for (let i = 0; i < 9; i++) addCyl(parent, 0.075, 0.1, 0.42, ['#16A34A', '#F59E0B', '#B91C1C', '#38BDF8'][(i + sh) % 4], -5.9 + i * 0.42, 2.87 + sh * 0.95, zBack + 0.32, { seg: 8, mat: std(['#16A34A', '#F59E0B', '#B91C1C', '#38BDF8'][(i + sh) % 4], { roughness: 0.25, emissive: ['#16A34A', '#F59E0B', '#B91C1C', '#38BDF8'][(i + sh) % 4], emissiveIntensity: 0.25 }) }); }
  for (const x of [-5.0, -3.4]) { addCyl(parent, 0.22, 0.22, 0.1, '#B91C1C', x, 1.0, zBack + 2.6, { seg: 10 }); addCyl(parent, 0.06, 0.06, 0.95, '#D4AF37', x, 0.5, zBack + 2.6, { seg: 6 }); }
  // menu board
  addBox(parent, 2.4, 2.4, 0.12, '#1F1614', 1.6, 3.3, zBack + 0.23); addLabel(parent, 'MENU', 1.6, 4.15, zBack + 0.31, 1.7, 0.5, { color: '#FDE68A' }); addLabel(parent, 'Plat du jour', 1.6, 3.45, zBack + 0.31, 2.0, 0.42, { color: '#F8FAFC' }); addLabel(parent, 'Dessert maison', 1.6, 2.95, zBack + 0.31, 2.0, 0.42, { color: '#F8FAFC' }); addLabel(parent, 'Café offert', 1.6, 2.48, zBack + 0.31, 1.8, 0.38, { color: '#3B9EFF' });
  // kitchen pass on right with warm glow + chef silhouette
  addBox(parent, 3.0, 2.6, 0.5, '#1F1614', 4.7, 2.6, zBack + 0.4); addBox(parent, 2.6, 1.4, 0.1, '#FFB86B', 4.7, 2.9, zBack + 0.68, { mat: std('#FFB86B', { emissive: '#FF9E3D', emissiveIntensity: 0.8, roughness: 0.3 }) });
  addBox(parent, 3.2, 0.2, 1.1, '#C2925F', 4.7, 1.85, zBack + 1.2); addBox(parent, 3.1, 1.8, 0.16, '#5B3A2A', 4.7, 0.9, zBack + 1.25);
  const chef = makePerson(parent, { top: '#F8FAFC', bottom: '#1F2937', hair: '#111827' }, 4.7, zBack + 1.25, 3, 0.3, 0); chef.scale.setScalar(0.9); addBox(chef, 0.55, 0.3, 0.5, '#FFFFFF', 0, 2.2, 0);
  // tables with red-white cloths + candles + chairs
  const tables = [[-4.0, zBack + 4.6], [-0.6, zBack + 4.6], [2.8, zBack + 4.6], [-2.3, zBack + 6.8], [1.3, zBack + 6.8], [4.9, zBack + 6.8]];
  tables.forEach(([x, z], i) => {
    addCyl(parent, 0.82, 0.9, 0.12, i % 2 ? '#B91C1C' : '#F8F3E3', x, 0.88, z, { seg: 14 }); addCyl(parent, 0.62, 0.62, 0.08, i % 2 ? '#F8F3E3' : '#B91C1C', x, 0.96, z, { seg: 14 });
    addCyl(parent, 0.09, 0.16, 0.86, '#1F1614', x, 0.44, z, { seg: 8 }); addCyl(parent, 0.42, 0.42, 0.08, '#1F1614', x, 0.04, z, { seg: 10 });
    addCyl(parent, 0.05, 0.05, 0.28, '#F8F3E3', x, 1.12, z, { seg: 8 }); addSphere(parent, 0.07, '#FFD15C', x, 1.3, z, { mat: std('#FFD15C', { emissive: '#FFB800', emissiveIntensity: 2.5 }), cast: false });
    addCyl(parent, 0.18, 0.18, 0.04, '#F8F3E3', x - 0.42, 0.99, z + 0.12, { seg: 10 }); addCyl(parent, 0.18, 0.18, 0.04, '#F8F3E3', x + 0.42, 0.99, z - 0.12, { seg: 10 });
    for (const [dx, dz] of [[-1.25, 0], [1.25, 0]]) {
      const ch = new THREE.Group(); ch.position.set(x + dx, 0, z + dz); ch.rotation.y = dx < 0 ? Math.PI / 2 : -Math.PI / 2;
      addBox(ch, 0.66, 0.1, 0.66, '#7A3B2A', 0, 0.58, 0); addBox(ch, 0.66, 0.85, 0.1, '#7A3B2A', 0, 1.0, -0.3); for (const sx of [-0.26, 0.26]) for (const sz of [-0.26, 0.26]) addBox(ch, 0.07, 0.58, 0.07, '#3B2314', sx, 0.29, sz);
      parent.add(ch);
    }
  });
  // hanging pendant lamps
  for (const x of [-4.5, 0, 4.5]) { addCyl(parent, 0.025, 0.025, 1.5, '#111111', x, 4.65, zBack + 4.4, { seg: 5 }); addCyl(parent, 0.12, 0.45, 0.45, '#F5C451', x, 3.85, zBack + 4.4, { seg: 10, mat: std('#F5C451', { emissive: '#FFD15C', emissiveIntensity: 0.7, roughness: 0.4 }) }); }
  addPlant(parent, -6.3, zBack + 2.2, 1.3, '#D4AF37');
  addNeonSign(parent, 'BISTROT', 0, 4.95, zBack + 0.34, 2.8, 0.62, '#FFD7A0', 0, 'rgba(20,10,8,.55)');
  state.extra = [{ type: 'steamFood' }];
}

function buildOffice(parent, city, scene, time, state) {
  const { zBack } = roomShell(parent, city, time, { w: 14, d: 9.5, h: 5.4, wall: '#DDE6F0', wall2: '#CFDBE8', floor: 'carpet', winW: 7.6, winH: 3.4, winY: 2.8, frame: '#334155', baseboard: '#334155', floorRepeat: [6, 4] });
  outsideGround(parent, '#475569', zBack, city);
  for (const x of [-2.5, 0, 2.5]) addBox(parent, 0.14, 3.4, 0.32, '#334155', x, 2.8, zBack);
  // desks with monitors, chairs
  const desks = [[-4.3, zBack + 3.0], [0, zBack + 3.0], [4.3, zBack + 3.0]];
  desks.forEach(([x, z], i) => {
    addBox(parent, 3.2, 0.12, 1.5, '#F8FAFC', x, 0.92, z); for (const sx of [-1.4, 1.4]) addBox(parent, 0.12, 0.9, 1.3, '#94A3B8', x + sx, 0.45, z);
    addBox(parent, 1.7, 1.0, 0.1, '#111827', x, 1.55, z - 0.25); addBox(parent, 1.55, 0.85, 0.05, i === 1 ? '#1D4ED8' : '#0F766E', x, 1.55, z - 0.19, { mat: std(i === 1 ? '#1D4ED8' : '#0F766E', { emissive: i === 1 ? '#60A5FA' : '#2DD4BF', emissiveIntensity: 0.65, roughness: 0.2 }) });
    addBox(parent, 0.35, 0.12, 0.25, '#111827', x, 1.02, z + 0.05); addBox(parent, 0.45, 0.05, 0.8, '#475569', x, 1.0, z + 0.5);
    const ch = new THREE.Group(); ch.position.set(x, 0, z + 1.45);
    addBox(ch, 0.95, 0.16, 0.9, '#1F2937', 0, 0.62, 0); addBox(ch, 0.95, 1.05, 0.16, '#1F2937', 0, 1.15, 0.4); addCyl(ch, 0.08, 0.08, 0.5, '#111827', 0, 0.3, 0, { seg: 6 }); addBox(ch, 0.85, 0.1, 0.85, '#111827', 0, 0.05, 0);
    parent.add(ch);
    addBox(parent, 0.5, 0.5, 0.5, '#22C55E', x - 1.2, 1.24, z - 0.2); addPlant(parent, x + 1.2, 1.22, 0, '#F8FAFC');
    const mug = addCyl(parent, 0.11, 0.1, 0.24, ['#EF4444', '#FACC15', '#3B82F6'][i], x + 0.8, 1.1, z + 0.3, { seg: 8 });
  });
  // glass partitions / shelves right wall
  addBox(parent, 0.2, 3.4, 4.0, '#93C5FD', 6.85, 2.0, zBack + 3.0, { transparent: true, opacity: 0.28, roughness: 0.1 }); addBox(parent, 0.24, 3.4, 0.16, '#334155', 6.85, 2.0, zBack + 1.0); addBox(parent, 0.24, 3.4, 0.16, '#334155', 6.85, 2.0, zBack + 5.0);
  addBox(parent, 3.2, 3.2, 0.5, '#B8C4D4', -5.0, 1.8, zBack + 0.5);
  for (let r = 0; r < 3; r++) { addBox(parent, 3.0, 0.1, 0.55, '#94A3B8', -5.0, 0.85 + r * 0.8, zBack + 0.52); for (let i = 0; i < 5; i++) addBox(parent, 0.42, 0.55, 0.4, ['#3B82F6', '#F97316', '#22C55E', '#8B5CF6', '#EF4444'][(i + r) % 5], -6.2 + i * 0.6, 1.2 + r * 0.8, zBack + 0.52); }
  // water cooler
  addBox(parent, 0.6, 1.2, 0.6, '#F1F5F9', 6.0, 0.6, zBack + 6.6); addCyl(parent, 0.24, 0.24, 0.7, '#60A5FA', 6.0, 1.55, zBack + 6.6, { seg: 10, transparent: true, opacity: 0.75, roughness: 0.15 });
  addPlant(parent, -6.25, zBack + 6.4, 1.4, '#F8FAFC');
  addNeonSign(parent, 'BUREAU', 0, 4.72, zBack + 0.3, 2.4, 0.62, '#3B9EFF', 0, 'rgba(15,23,42,.78)');
  state.extra = [{ type: 'dust' }];
}

function buildPark(parent, city, scene, time, state) {
  addFloor(parent, 90, 80, 'grass', city, -0.02, 0, [16, 14]);
  // path
  addBox(parent, 60, 0.08, 5.2, '#D8C9A8', 0, 0.03, 1.8); addBox(parent, 60, 0.06, 0.4, '#C4B08A', 0, 0.08, 4.4);
  // pond + fountain
  addCyl(parent, 4.2, 4.4, 0.3, '#9CA3AF', -8.5, 0.15, -2.6, { seg: 18 }); addCyl(parent, 3.8, 3.8, 0.12, '#38BDF8', -8.5, 0.33, -2.6, { seg: 18, mat: std('#38BDF8', { roughness: 0.1, metalness: 0.25, emissive: '#0EA5E9', emissiveIntensity: 0.2 }) });
  addCyl(parent, 0.3, 0.45, 1.9, '#CBD5E1', -8.5, 1.25, -2.6, { seg: 10 }); addCyl(parent, 1.2, 0.6, 0.25, '#E5E7EB', -8.5, 2.2, -2.6, { seg: 12 }); addSphere(parent, 0.35, '#7DD3FC', -8.5, 2.6, -2.6, { opacity: 0.75, transparent: true, roughness: 0.1 });
  state.fountain = [-8.5, 2.6, -2.6];
  // trees
  const tk = city.id === 'tokyo' ? 'sakura' : city.id === 'dubai' ? 'palm' : 'round';
  for (const [x, z, s, k] of [[-15, -6, 1.4, tk], [-5, -9, 1.25, tk], [5, -8, 1.45, tk], [14, -5, 1.3, tk], [-17, 6, 1.1, tk], [17, 7, 1.15, tk], [9, 8, 1.0, tk], [-10, 8, 1.0, tk]]) makeTree(parent, x, z, s, k);
  // benches + lamps
  for (const [x, z, ry] of [[-2.5, 6.4, 0], [4.5, 6.4, 0], [-12, 0.2, Math.PI / 2], [11.5, 0.2, -Math.PI / 2]]) addBench(parent, x, z, ry);
  for (const x of [-11, -3, 5, 13]) makeStreetLamp(parent, x, -0.5, '#FFE3A0');
  // flower beds
  for (const [fx, fz] of [[-6.2, 5.2], [2.0, -1.2], [10.5, 3.8]]) {
    addBox(parent, 3.2, 0.24, 1.6, '#8B5E34', fx, 0.14, fz);
    for (let i = 0; i < 12; i++) { addCyl(parent, 0.03, 0.03, 0.35, '#2F9E5B', fx - 1.35 + (i % 6) * 0.52, 0.42, fz - 0.35 + Math.floor(i / 6) * 0.65, { seg: 5 }); addSphere(parent, 0.14, ['#EC4899', '#FACC15', '#F97316', '#8B5CF6'][i % 4], fx - 1.35 + (i % 6) * 0.52, 0.64, fz - 0.35 + Math.floor(i / 6) * 0.65, { cast: false }); }
  }
  // playground / city-specific feature
  if (city.id === 'newyork') { addBox(parent, 2.4, 0.16, 0.8, '#FACC15', 11.5, 0.6, -1.2, { rz: 0.3 }); addCyl(parent, 0.08, 0.08, 1.2, '#DC2626', 10.7, 0.6, -1.2, { seg: 6 }); }
  else if (city.id === 'paris') { for (const x of [-3, 6]) { addCyl(parent, 0.05, 0.05, 2.8, '#374151', x, 1.4, 3.0, { seg: 6 }); addSphere(parent, 0.3, '#E4572E', x, 2.9, 3.0, { sy: 0.6 }); } }
  else if (city.id === 'tokyo') { const torii = new THREE.Group(); torii.position.set(0, 0, -5.0); addBox(torii, 5.2, 0.38, 0.5, '#DC2626', 0, 3.5, 0); addBox(torii, 5.8, 0.26, 0.65, '#17151A', 0, 3.82, 0); for (const sx of [-1.8, 1.8]) addBox(torii, 0.4, 3.4, 0.4, '#DC2626', sx, 1.7, 0); addBox(torii, 4.4, 0.26, 0.32, '#DC2626', 0, 2.8, 0); parent.add(torii); }
  else if (city.id === 'london') { for (let i = 0; i < 3; i++) addBox(parent, 1.4, 0.25, 0.8, '#DC2626', 11 + i * 0.2, 0.45 + i * 0.22, -1.6, { ry: 0.2 }); }
  else if (city.id === 'dubai') { addCyl(parent, 0.22, 0.26, 6.0, '#E3C78F', 11.5, 3.0, -3.2, { seg: 8 }); addCyl(parent, 0.1, 0.55, 1.6, '#F5C451', 11.5, 6.8, -3.2, { seg: 8, metalness: 0.4 }); }
  // skyline behind
  buildSkyline(parent, city.id, -30, time, { count: 14, spread: 50, landmarkScale: 0.95, landmarkDz: 9.0, landmarkX: city.id === 'paris' ? -4.5 : 0 });
  // people and a dog
  const tops = ['#EF4444', '#3B82F6', '#FACC15', '#8B5CF6', '#22C55E', '#F97316', '#EC4899', '#14B8A6'];
  for (let i = 0; i < 7; i++) makePerson(parent, { top: tops[i % tops.length], bottom: i % 2 ? '#1F2937' : '#334155' }, -10 + i * 3.8, i % 2 ? 2.0 : 4.2, i + 2, 2.4, i % 2 ? 0 : Math.PI);
  const dog = new THREE.Group(); dog.position.set(2.5, 0, 3.8);
  addBox(dog, 0.75, 0.42, 0.34, '#A16207', 0, 0.48, 0); addBox(dog, 0.4, 0.4, 0.36, '#A16207', 0.5, 0.72, 0); addBox(dog, 0.18, 0.2, 0.1, '#78350F', 0.45, 0.98, -0.12); addBox(dog, 0.18, 0.2, 0.1, '#78350F', 0.45, 0.98, 0.12);
  for (const sx of [-0.26, 0.26]) for (const sz of [-0.11, 0.11]) addBox(dog, 0.12, 0.32, 0.12, '#78350F', sx, 0.16, sz);
  addBox(dog, 0.3, 0.1, 0.1, '#A16207', -0.45, 0.62, 0, { rz: 0.6 });
  dog.userData = { type: 'dog', baseX: 2.5, baseZ: 3.8, phase: 1, range: 1.2, speed: 1.1 }; parent.add(dog);
  state.rain = scene.weather === 'rain';
}

const LOCATION_BUILDERS = {
  street: buildStreet, park: buildPark, modest_home: buildModestHome, villa: buildVilla,
  luxury_apartment: buildLuxuryApartment, school: buildSchool, shop: buildShop, restaurant: buildRestaurant, office: buildOffice
};

function skyColors(time) {
  switch (time) {
    case 'night': return { top: '#070B1E', bottom: '#1B2350', fog: '#0E1430', sun: '#CFE0FF', sunI: 1.7, hemi: 0.95, ambient: '#93A3FF' };
    case 'sunset': return { top: '#FF8A5B', bottom: '#FFD08A', fog: '#F6A56F', sun: '#FFD9A0', sunI: 2.2, hemi: 0.9, ambient: '#FFB07A' };
    case 'morning': return { top: '#7EC8FF', bottom: '#FFE6C4', fog: '#CFE7FA', sun: '#FFF1D0', sunI: 2.5, hemi: 1.05, ambient: '#FFE9C8' };
    case 'rain': return { top: '#56657A', bottom: '#93A4B8', fog: '#7C8DA3', sun: '#C9D8E8', sunI: 1.5, hemi: 0.95, ambient: '#AFC1D6' };
    default: return { top: '#3F8CFF', bottom: '#BFE3FF', fog: '#A8D4FF', sun: '#FFF6E0', sunI: 2.8, hemi: 1.1, ambient: '#DCEBFF' };
  }
}

export function createWorld(scene, cityId, duration = 4, opts = {}) {
  const city = CITIES_BY_ID[cityId] || CITIES_BY_ID.newyork;
  const time = scene.timeOfDay || 'day';
  const group = new THREE.Group();
  group.name = 'world-' + cityId;
  const state = { movers: [], extras: [], extra: [] };
  const location = scene.locationType || 'street';
  let builder = LOCATION_BUILDERS[location] || buildStreet;
  if (opts.locationOverride) builder = LOCATION_BUILDERS[opts.locationOverride] || builder;
  builder(group, city, scene, time, state);

  // sky elements & clouds
  const sc = skyColors(time);
  for (let i = 0; i < (time === 'night' ? 0 : 5); i++) addCloud(group, -16 + i * 8.5, 11 + (i % 3) * 1.7, -18 - (i % 2) * 6, 1.1 + (i % 3) * 0.3);
  const sun = addSphere(group, 2.2, sc.sun, -13, 14, -30, { mat: new THREE.MeshBasicMaterial({ color: sc.sun }), cast: false });
  if (time === 'night') {
    // stars
    const starGeo = new THREE.BufferGeometry(); const arr = [];
    for (let i = 0; i < 160; i++) { arr.push((Math.random() - 0.5) * 90, 9 + Math.random() * 22, -31 - Math.random() * 8); }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    group.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.22, sizeAttenuation: true })));
    addSphere(group, 1.5, '#F8FAFC', 13, 15, -30, { mat: new THREE.MeshBasicMaterial({ color: '#F1F5FF' }), cast: false });
  }
  // rain or petals
  if ((scene.weather === 'rain' || time === 'rain') && ['street', 'park'].includes(location)) {
    const arr = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) { arr[i * 3] = (Math.random() - 0.5) * 26; arr[i * 3 + 1] = Math.random() * 12; arr[i * 3 + 2] = -3 + Math.random() * 12; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: '#BAE6FD', size: 0.11, transparent: true, opacity: 0.75, depthWrite: false }));
    rain.userData.rain = true; group.add(rain); state.rainPoints = rain;
  }
  if (city.id === 'tokyo' && !['modest_home', 'school', 'shop', 'restaurant', 'office', 'villa', 'luxury_apartment'].includes(location)) {
    const arr = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) { arr[i * 3] = (Math.random() - 0.5) * 28; arr[i * 3 + 1] = 2 + Math.random() * 9; arr[i * 3 + 2] = -4 + Math.random() * 12; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#FFB7D5', size: 0.2, transparent: true, opacity: 0.9, depthWrite: false }));
    petals.userData.petals = true; group.add(petals); state.petals = petals;
  }
  // collect animated objects
  group.traverse(o => { if (o.userData && (o.userData.type === 'car' || o.userData.type === 'ped' || o.userData.type === 'cloud' || o.userData.type === 'dog')) state.movers.push(o); });
  // sparkles / extra particles for rich interiors
  if (state.extra.some(e => e.type === 'sparkle')) {
    const arr = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) { arr[i * 3] = (Math.random() - 0.5) * 12; arr[i * 3 + 1] = 0.6 + Math.random() * 4.5; arr[i * 3 + 2] = -2 + Math.random() * 8; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const sp = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#FFE08A', size: 0.13, transparent: true, opacity: 0.8, depthWrite: false }));
    sp.userData.sparkle = true; group.add(sp); state.sparkles = sp;
  }
  const update = (t) => {
    for (const m of state.movers) {
      const u = m.userData;
      if (u.type === 'car') {
        m.position.x += u.dir * u.speed * 0.016;
        if (u.dir > 0 && m.position.x > u.maxX) m.position.x = u.minX;
        if (u.dir < 0 && m.position.x < u.minX) m.position.x = u.maxX;
        m.position.y = 0;
      } else if (u.type === 'ped' || u.type === 'dog') {
        const off = Math.sin(t * u.speed + u.phase) * u.range;
        m.position.x = u.baseX + off; m.position.y = Math.abs(Math.sin(t * u.speed * 3 + u.phase)) * 0.045;
        m.rotation.z = Math.sin(t * u.speed * 3 + u.phase) * 0.025;
      } else if (u.type === 'cloud') {
        m.position.x = u.baseX + ((t * u.speed + u.baseX * 0.2) % 12) - 4;
      }
    }
    if (state.steam) { state.steam.position.y = 0.4 + ((t * 0.45) % 1) * 1.8; state.steam.material.opacity = 0.2 * (1 - ((t * 0.45) % 1)); state.steam.position.x = -2.5 + Math.sin(t * 1.2) * 0.2; }
    if (state.rainPoints) {
      const p = state.rainPoints.geometry.attributes.position; const dt = 0.016;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 0.28; if (y < 0) y = 12; p.setY(i, y); p.setX(i, p.getX(i) - 0.03); }
      p.needsUpdate = true;
    }
    if (state.petals) {
      const p = state.petals.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 0.012; if (y < 0.3) y = 11; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * 0.006); }
      p.needsUpdate = true;
    }
    if (state.sparkles) { state.sparkles.rotation.y = t * 0.25; state.sparkles.material.opacity = 0.5 + Math.sin(t * 3) * 0.3; }
  };
  return { group, sky: sc, update, time, location };
}

export { skyColors };
