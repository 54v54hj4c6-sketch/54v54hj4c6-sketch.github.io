// Blocky 3D character builder for ViralCity AI (Minecraft-like cube style).
// Identity (face, skin, default hair, build) is separated from appearance (outfit, accessories, wealth)
// so the same character can evolve across scenes without losing recognition.
import * as THREE from 'three';
import { HAIR_STYLES, WEALTH_PRESETS } from '../shared/characters.js';

const geoCache = new Map();
// Sharp cuboids only: pixel / cube look (no rounded edges).
function boxGeo(w, h, d) {
  const key = [w, h, d].map(v => +v.toFixed(3)).join('|');
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(key);
}
const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0.02, emissive: opts.emissive ?? '#000000', emissiveIntensity: opts.emissiveIntensity ?? 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 }));
  return matCache.get(key);
}
function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function darken(hex, f = 0.72) {
  const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString();
}
function lighten(hex, f = 0.25) {
  const c = new THREE.Color(hex); c.lerp(new THREE.Color('#ffffff'), f); return '#' + c.getHexString();
}

// Resolve the appearance for a scene: explicit scene variant > wealth preset > character appearance.
export function resolveAppearance(character, variant = null) {
  const base = JSON.parse(JSON.stringify(character.appearance || {}));
  if (!variant) return base;
  const gender = character.gender === 'female' ? 'female' : 'male';
  let preset = {};
  if (variant.wealth === 'poor') preset = WEALTH_PRESETS.poor[gender];
  else if (variant.wealth === 'rich') preset = WEALTH_PRESETS.rich[gender];
  const out = { ...base, ...preset, ...(variant.overrides || {}) };
  if (variant.outfit) Object.assign(out, variant.outfit);
  if (variant.wealth) out.wealth = variant.wealth;
  return out;
}

export function buildCharacter(character, variant = null, opts = {}) {
  const id = character.identity || {};
  const ap = resolveAppearance(character, variant);
  const gender = character.gender === 'female' ? 'female' : 'male';
  const s = opts.scale ?? 1;
  const height = id.height === 'tall' ? 1.07 : id.height === 'small' ? 0.93 : 1;
  const build = id.build || 'medium';
  const bw = { slim: 0.9, medium: 1, athletic: 1.08, broad: 1.18 }[build];
  const skin = mat(id.skin || '#EFC19D');
  const hairMat = mat(id.hairColor || '#4A2E1E');
  const topMat = mat(ap.topColor || '#3B82F6');
  const bottomMat = mat(ap.bottomColor || '#374151');
  const shoeMat = mat(ap.shoesColor || '#111827');
  const outerMat = mat(ap.outerColor || '#17171C');
  const isDress = ap.topStyle === 'blouse' && ap.bottomStyle === 'dress';
  const dressColor = ap.dressColor || ap.topColor;

  const root = new THREE.Group();
  root.name = 'character-' + (character.id || 'x');
  const body = new THREE.Group();
  body.scale.setScalar(s * height);
  root.add(body);
  const parts = { body, arms: {}, legs: {}, head: null, baseY: 0 };

  // ----- legs (thick rectangular blocks like a block-game skin) -----
  const hasSkirt = ap.bottomStyle === 'skirt';
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.17 * bw, 0.8, 0);
    const material = hasSkirt ? skin : (ap.bottomStyle === 'shorts' || ap.bottomStyle === 'skirt') ? skin : bottomMat;
    const lower = mesh(boxGeo(0.30, 0.74, 0.32), material, 0, -0.37, 0);
    leg.add(lower);
    if (ap.bottomStyle === 'shorts') leg.add(mesh(boxGeo(0.32, 0.28, 0.34), bottomMat, 0, -0.12, 0));
    if (ap.bottomStyle === 'leggings') lower.material = bottomMat;
    // shoes
    let shoe;
    if (ap.shoesStyle === 'heels') {
      shoe = mesh(boxGeo(0.28, 0.14, 0.44), shoeMat, 0, -0.74, 0.07);
      leg.add(mesh(boxGeo(0.09, 0.16, 0.09), shoeMat, 0, -0.66, -0.09));
    } else if (ap.shoesStyle === 'boots') {
      shoe = mesh(boxGeo(0.32, 0.30, 0.35), shoeMat, 0, -0.64, 0.01);
      leg.add(mesh(boxGeo(0.32, 0.16, 0.46), shoeMat, 0, -0.74, 0.07));
    } else if (ap.shoesStyle === 'sandals') {
      shoe = mesh(boxGeo(0.30, 0.08, 0.42), shoeMat, 0, -0.76, 0.06);
      leg.add(mesh(boxGeo(0.31, 0.06, 0.12), shoeMat, 0, -0.70, 0.10));
    } else {
      shoe = mesh(boxGeo(0.32, 0.17, 0.46), shoeMat, 0, -0.72, 0.07);
      leg.add(mesh(boxGeo(0.32, 0.05, 0.46), mat('#F8FAFC'), 0, -0.795, 0.07));
    }
    leg.add(shoe);
    body.add(leg);
    parts.legs[side < 0 ? 'left' : 'right'] = leg;
  }

  // skirt or dress bottom (square block, no round shape)
  if (hasSkirt || isDress) {
    const skirtMat = isDress ? mat(dressColor) : bottomMat;
    const skirt = mesh(boxGeo(isDress ? 0.76 * bw : 0.70 * bw, isDress ? 0.64 : 0.48, isDress ? 0.44 : 0.42), skirtMat, 0, isDress ? 0.70 : 0.74, 0);
    body.add(skirt);
  }

  // ----- torso -----
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.8, 0);
  body.add(torsoGroup);
  parts.torso = torsoGroup;
  const torsoW = 0.66 * bw, torsoH = 0.72, torsoD = 0.36 * (build === 'broad' ? 1.08 : 1);
  const torsoMesh = mesh(boxGeo(torsoW, torsoH, torsoD), topMat, 0, torsoH / 2, 0);
  torsoGroup.add(torsoMesh);
  // top details
  if (ap.topStyle === 'hoodie') {
    torsoGroup.add(mesh(boxGeo(torsoW * 0.78, 0.16, 0.16), mat(darken(ap.topColor, 0.85)), 0, torsoH - 0.02, -0.16));
    torsoGroup.add(mesh(boxGeo(torsoW * 0.5, 0.2, 0.08), mat(darken(ap.topColor, 0.88)), 0, 0.22, torsoD / 2 + 0.02));
    torsoGroup.add(mesh(boxGeo(0.045, 0.3, 0.045), mat('#F8FAFC'), -0.07, 0.5, torsoD / 2 + 0.035));
    torsoGroup.add(mesh(boxGeo(0.045, 0.3, 0.045), mat('#F8FAFC'), 0.07, 0.5, torsoD / 2 + 0.035));
  } else if (ap.topStyle === 'shirt' || ap.topStyle === 'blouse') {
    torsoGroup.add(mesh(boxGeo(0.22, 0.16, 0.05), mat('#F8FAFC'), 0, torsoH - 0.02, torsoD / 2 + 0.015));
    for (let i = 0; i < 3; i++) torsoGroup.add(mesh(boxGeo(0.055, 0.055, 0.04), mat('#CBD5E1'), 0, 0.3 + i * 0.15, torsoD / 2 + 0.035));
    if (ap.topStyle === 'blouse') torsoGroup.add(mesh(boxGeo(0.1, 0.25, 0.04), mat(lighten(ap.topColor, 0.35)), 0, 0.44, torsoD / 2 + 0.03));
  } else if (ap.topStyle === 'suit') {
    torsoGroup.add(mesh(boxGeo(0.28, 0.62, 0.04), mat('#F8FAFC'), 0, 0.42, torsoD / 2 + 0.02));
    torsoGroup.add(mesh(boxGeo(0.09, 0.46, 0.05), mat(ap.tieColor || '#3B9EFF'), 0, 0.42, torsoD / 2 + 0.045));
    for (const sd of [-1, 1]) {
      const lapel = mesh(boxGeo(0.11, 0.52, 0.05), mat(darken(ap.topColor, 1.18)), sd * 0.18, 0.46, torsoD / 2 + 0.035);
      lapel.rotation.z = sd * -0.26; torsoGroup.add(lapel);
    }
    torsoGroup.add(mesh(boxGeo(0.06, 0.06, 0.04), mat('#3B9EFF'), 0, 0.22, torsoD / 2 + 0.075));
  } else if (ap.topStyle === 'sport') {
    for (const sd of [-1, 1]) torsoGroup.add(mesh(boxGeo(0.07, torsoH * 0.9, 0.04), mat('#FFFFFF'), sd * 0.2 * bw, 0.36, torsoD / 2 + 0.02));
    torsoGroup.add(mesh(boxGeo(0.22, 0.1, 0.04), mat('#FFFFFF'), 0, 0.55, torsoD / 2 + 0.02));
  } else if (ap.topStyle === 'tshirt') {
    torsoGroup.add(mesh(boxGeo(torsoW * 0.46, 0.34, 0.04), mat(ap.printColor || lighten(ap.topColor, 0.35)), 0, 0.42, torsoD / 2 + 0.02));
  } else if (ap.topStyle === 'sweater') {
    torsoGroup.add(mesh(boxGeo(torsoW * 0.98, 0.09, torsoD + 0.02), mat(darken(ap.topColor, 0.82)), 0, 0.07, 0));
    torsoGroup.add(mesh(boxGeo(torsoW * 0.5, 0.12, torsoD + 0.02), mat(lighten(ap.topColor, 0.2)), 0, torsoH - 0.04, 0));
  }

  // ----- arms (chunky rectangular blocks) -----
  const longSleeve = ['hoodie', 'shirt', 'suit', 'sweater', 'blouse', 'sport'].includes(ap.topStyle);
  const hasOuter = ap.outerStyle && ap.outerStyle !== 'none';
  const shoulderX = torsoW / 2 + 0.16;
  for (const sd of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sd * shoulderX, 0.8 + torsoH - 0.08, 0);
    if (longSleeve || hasOuter) {
      const sleeveMat = hasOuter ? outerMat : mat(ap.topColor);
      arm.add(mesh(boxGeo(0.28, 0.56, 0.30), sleeveMat, 0, -0.28, 0));
      arm.add(mesh(boxGeo(0.30, 0.15, 0.32), mat(ap.cuffColor || (hasOuter ? lighten(ap.outerColor || '#222222', 0.15) : darken(ap.topColor, 0.82))), 0, -0.55, 0));
    } else {
      arm.add(mesh(boxGeo(0.30, 0.26, 0.32), topMat, 0, -0.13, 0));
      arm.add(mesh(boxGeo(0.27, 0.40, 0.29), skin, 0, -0.44, 0));
    }
    const hand = mesh(boxGeo(0.27, 0.20, 0.29), skin, 0, -0.69, 0);
    arm.add(hand);
    arm.userData.hand = hand;
    body.add(arm);
    parts.arms[sd < 0 ? 'left' : 'right'] = arm;
    if (sd < 0) arm.add(mesh(boxGeo(0.31, 0.17, 0.33), outerMat, 0, -0.05, 0)); // shoulder cap
  }

  // ----- outerwear panels -----
  if (hasOuter) {
    const isCoat = ap.outerStyle === 'coat';
    const extra = isCoat ? 0.36 : 0;
    for (const sd of [-1, 1]) {
      const panel = mesh(boxGeo(torsoW * 0.32, torsoH + extra, 0.07), outerMat, sd * torsoW * 0.3, torsoH / 2 - extra / 2, torsoD / 2 + 0.035);
      torsoGroup.add(panel);
    }
    torsoGroup.add(mesh(boxGeo(torsoW + 0.06, torsoH + extra, 0.08), outerMat, 0, torsoH / 2 - extra / 2, -torsoD / 2 - 0.035));
    if (ap.outerStyle === 'denim') torsoGroup.add(mesh(boxGeo(torsoW * 0.25, 0.18, 0.05), mat(lighten(ap.outerColor || '#3B6EA5', 0.3)), 0.23, 0.55, torsoD / 2 + 0.075));
    if (ap.outerStyle === 'blazer') torsoGroup.add(mesh(boxGeo(0.16, 0.06, 0.05), mat('#3B9EFF'), 0.2, 0.32, torsoD / 2 + 0.08));
  }

  // ----- neck + head (big cube, flat pixel face, no nose or ears) -----
  body.add(mesh(boxGeo(0.24, 0.14, 0.24), skin, 0, 1.53, 0));
  const head = new THREE.Group();
  head.position.set(0, 1.86, 0);
  body.add(head);
  parts.head = head;
  const shape = id.faceShape || 'square';
  const dims = {
    square: [0.66, 0.66, 0.66], round: [0.68, 0.62, 0.66], long: [0.60, 0.74, 0.62],
    heart: [0.66, 0.64, 0.62], oval: [0.62, 0.72, 0.64]
  }[shape] || [0.66, 0.66, 0.66];
  const [hw, hh, hd] = dims;
  head.add(mesh(boxGeo(hw, hh, hd), skin, 0, 0, 0));

  // eyes (square pixels)
  const eyeY = 0.09, eyeX = hw * 0.21, eyeZ = hd / 2 + 0.006;
  parts.eyes = [];
  for (const sd of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(sd * eyeX, eyeY, eyeZ);
    const shapeEye = id.eyeShape || 'round';
    const ew = shapeEye === 'sharp' ? 0.17 : 0.16, eh = shapeEye === 'sleepy' ? 0.08 : 0.13;
    eye.add(mesh(boxGeo(ew, eh, 0.03), mat('#FFFFFF', { roughness: 0.5 }), 0, 0, 0));
    eye.add(mesh(boxGeo(0.085, eh * 0.88, 0.03), mat(id.eyeColor || '#3A7BD5'), 0.015, 0, 0.016));
    eye.add(mesh(boxGeo(0.045, 0.06, 0.02), mat('#111111'), 0.015, 0, 0.03));
    eye.add(mesh(boxGeo(0.025, 0.025, 0.012), mat('#FFFFFF'), -0.005, 0.03, 0.04));
    if (shapeEye === 'sharp') eye.rotation.z = sd * -0.1;
    if (shapeEye === 'sleepy') { eye.position.y -= 0.005; eye.add(mesh(boxGeo(ew + 0.015, 0.045, 0.035), mat(darken(id.skin || '#EFC19D', 0.9)), 0, eh / 2 - 0.005, 0.008)); }
    head.add(eye);
    parts.eyes.push(eye);
  }
  // eyebrows (pixel bars)
  parts.brows = [];
  for (const sd of [-1, 1]) {
    const brow = mesh(boxGeo(0.16, 0.045, 0.03), mat(darken(id.hairColor || '#4A2E1E', 0.9)), sd * eyeX, eyeY + 0.12, eyeZ + 0.008);
    head.add(brow); parts.brows.push({ mesh: brow, side: sd });
  }
  // mouth
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.17, hd / 2 + 0.01);
  head.add(mouth);
  parts.mouth = mouth;

  // ----- hair (blocky cube slabs only) -----
  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  const hs = id.hairStyle || 'short';
  const hairLen = id.hairLength || HAIR_STYLES.find(h => h.id === hs)?.length || 'short';
  buildHair(hairGroup, hs, hairLen, hw, hh, hd, hairMat, gender);

  // ----- accessories -----
  if (ap.glasses && ap.glasses !== 'none') {
    const frame = ap.glasses === 'sunglasses' ? mat('#111111', { roughness: 0.5 }) : mat('#1F2937', { roughness: 0.6 });
    for (const sd of [-1, 1]) {
      const lensMat = ap.glasses === 'sunglasses' ? mat('#0B0B0F', { roughness: 0.3, metalness: 0.3 }) : mat('#BAE6FD', { transparent: true, opacity: 0.32, roughness: 0.2 });
      const w = 0.22, h = ap.glasses === 'round' ? 0.18 : 0.15;
      const lens = mesh(boxGeo(w, h, 0.04), lensMat, sd * eyeX, eyeY, eyeZ + 0.06);
      head.add(lens);
      head.add(mesh(boxGeo(w + 0.03, 0.035, 0.04), frame, sd * eyeX, eyeY + h / 2, eyeZ + 0.06));
      head.add(mesh(boxGeo(w + 0.03, 0.035, 0.04), frame, sd * eyeX, eyeY - h / 2, eyeZ + 0.06));
      head.add(mesh(boxGeo(0.035, h, 0.04), frame, sd * (eyeX + w / 2), eyeY, eyeZ + 0.06));
      head.add(mesh(boxGeo(0.035, h, 0.04), frame, sd * (eyeX - w / 2), eyeY, eyeZ + 0.06));
      head.add(mesh(boxGeo(0.22, 0.04, 0.04), frame, sd * (hw / 2 + 0.02), eyeY + 0.04, eyeZ - 0.03));
    }
    head.add(mesh(boxGeo(0.085, 0.04, 0.04), frame, 0, eyeY + 0.03, eyeZ + 0.06));
  }
  if (ap.headwear && ap.headwear !== 'none') {
    const hwMat = mat(ap.headwearColor || '#EF4444');
    const topY = hh / 2;
    if (ap.headwear === 'cap') {
      hairGroup.add(mesh(boxGeo(hw + 0.08, 0.18, hd + 0.08), hwMat, 0, topY + 0.04, 0));
      hairGroup.add(mesh(boxGeo(hw * 0.98, 0.06, 0.34), hwMat, 0, topY - 0.03, hd / 2 + 0.16));
    } else if (ap.headwear === 'beanie') {
      hairGroup.add(mesh(boxGeo(hw + 0.12, 0.26, hd + 0.12), hwMat, 0, topY + 0.06, -0.01));
      hairGroup.add(mesh(boxGeo(hw + 0.16, 0.10, hd + 0.16), mat(lighten(ap.headwearColor || '#EF4444', 0.25)), 0, topY - 0.05, -0.01));
    } else if (ap.headwear === 'tophat') {
      hairGroup.add(mesh(boxGeo(0.52, 0.44, 0.52), hwMat, 0, topY + 0.36, 0));
      hairGroup.add(mesh(boxGeo(0.82, 0.07, 0.82), hwMat, 0, topY + 0.13, 0));
      hairGroup.add(mesh(boxGeo(0.54, 0.10, 0.54), mat('#3B9EFF'), 0, topY + 0.26, 0));
    } else if (ap.headwear === 'bucket') {
      hairGroup.add(mesh(boxGeo(0.58, 0.22, 0.58), hwMat, 0, topY + 0.10, 0));
      hairGroup.add(mesh(boxGeo(0.88, 0.055, 0.88), hwMat, 0, topY - 0.02, 0));
    } else if (ap.headwear === 'crown') {
      const gold = mat('#F5C451', { metalness: 0.55, roughness: 0.35 });
      hairGroup.add(mesh(boxGeo(hw + 0.08, 0.18, hd + 0.08), gold, 0, topY + 0.14, 0));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        hairGroup.add(mesh(boxGeo(0.13, 0.16, 0.13), gold, Math.cos(a) * hw * 0.48, topY + 0.29, Math.sin(a) * hd * 0.48));
      }
    }
  }
  // chain, watch, earrings, bags
  if (ap.chain && ap.chain !== 'none') {
    const cm = mat(ap.chain === 'gold' ? '#F5C451' : '#D1D5DB', { metalness: 0.7, roughness: 0.3, emissive: ap.chain === 'gold' ? '#5C4300' : '#1F2937', emissiveIntensity: 0.16 });
    torsoGroup.add(mesh(boxGeo(0.40, 0.055, 0.05), cm, 0, torsoH - 0.02, torsoD / 2 + 0.03));
    torsoGroup.add(mesh(boxGeo(0.13, 0.12, 0.05), cm, 0, 0.54, torsoD / 2 + 0.05));
  }
  if (ap.watch) {
    const wm = mat(ap.watchColor || '#F5C451', { metalness: 0.6, roughness: 0.3 });
    parts.arms.right.add(mesh(boxGeo(0.31, 0.09, 0.33), wm, 0, -0.56, 0));
    parts.arms.right.add(mesh(boxGeo(0.11, 0.11, 0.05), mat('#111827'), 0, -0.56, 0.17));
  }
  if (ap.earrings) {
    const em = mat('#F5C451', { metalness: 0.6, roughness: 0.3 });
    for (const sd of [-1, 1]) head.add(mesh(boxGeo(0.07, 0.13, 0.07), em, sd * (hw / 2 + 0.035), -0.18, 0));
  }
  if (ap.bag === 'backpack') {
    torsoGroup.add(mesh(boxGeo(0.48, 0.52, 0.24), mat(ap.bagColor || '#7C3AED'), 0, 0.38, -torsoD / 2 - 0.12));
    torsoGroup.add(mesh(boxGeo(0.32, 0.16, 0.08), mat(lighten(ap.bagColor || '#7C3AED', 0.2)), 0, 0.2, -torsoD / 2 - 0.25));
  } else if (ap.bag === 'handbag' || ap.bag === 'shopper') {
    const bwid = ap.bag === 'shopper' ? 0.36 : 0.28, bh = ap.bag === 'shopper' ? 0.36 : 0.26;
    const bag = new THREE.Group();
    bag.add(mesh(boxGeo(bwid, bh, 0.16), mat(ap.bagColor || '#DC2626'), 0, -0.2, 0));
    bag.add(mesh(boxGeo(bwid * 0.7, 0.05, 0.05), mat(darken(ap.bagColor || '#DC2626', 0.7)), 0, -0.03, 0));
    bag.position.set(-0.05, -0.80, 0.02);
    parts.arms.left.add(bag);
  }

  setExpression(parts, id.defaultExpression || 'neutral', { brows: parts.brows, mouth, eyes: parts.eyes, hw, hh, hairGroup });

  // store resolved data for animation and debugging
  parts.appearance = ap;
  parts.heightScale = height;
  return { root, parts, appearance: ap, character };
}

function buildHair(group, style, length, hw, hh, hd, hairMat, gender) {
  const top = hh / 2;
  const cap = (th = 0.16) => group.add(mesh(boxGeo(hw + 0.08, th, hd + 0.08), hairMat, 0, top + 0.02, -0.01));
  const back = (h, y = 0, w = hw + 0.08) => group.add(mesh(boxGeo(w, h, 0.10), hairMat, 0, y, -hd / 2 - 0.04));
  const side = (sd, h, y = 0, w = 0.10) => group.add(mesh(boxGeo(w, h, hd * 0.72), hairMat, sd * (hw / 2 + 0.04), y, -0.04));
  const fringe = (w = hw * 0.8, x = 0, d = 0.12, rot = 0) => {
    const m = mesh(boxGeo(w, 0.16, d), hairMat, x, top - 0.02, hd / 2 - 0.01); m.rotation.z = rot; group.add(m); return m;
  };
  switch (style) {
    case 'bald': side(-1, 0.12, -0.12, 0.06); side(1, 0.12, -0.12, 0.06); break;
    case 'buzz': cap(0.10); back(0.22, 0.05); break;
    case 'short': cap(); back(0.28, 0.02); side(-1, 0.16, 0.10); side(1, 0.16, 0.10); fringe(); break;
    case 'quiff': {
      cap(); back(0.26, 0.03); side(-1, 0.14, 0.10); side(1, 0.14, 0.10);
      const q = mesh(boxGeo(hw * 0.86, 0.24, 0.26), hairMat, 0, top + 0.16, hd * 0.16); q.rotation.x = -0.25; group.add(q);
      break;
    }
    case 'sidepart': {
      cap(); back(0.26, 0.03); side(-1, 0.14, 0.10); side(1, 0.14, 0.10);
      const f = mesh(boxGeo(hw * 1.02, 0.16, 0.22), hairMat, 0.06, top - 0.01, hd / 2 - 0.02); f.rotation.z = -0.14; group.add(f);
      break;
    }
    case 'mohawk': {
      side(-1, 0.08, 0.02, 0.06); side(1, 0.08, 0.02, 0.06);
      for (let i = 0; i < 4; i++) {
        group.add(mesh(boxGeo(0.18, 0.20 + (i === 1 || i === 2 ? 0.10 : 0), 0.24), hairMat, 0, top + 0.12, hd * 0.33 - i * 0.2));
      }
      break;
    }
    case 'curly': {
      cap(0.12); back(0.24, 0.04); side(-1, 0.16, 0.06); side(1, 0.16, 0.06);
      for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
        group.add(mesh(boxGeo(0.15, 0.14, 0.15), hairMat, -hw * 0.42 + i * (hw * 0.21), top + 0.13, hd * 0.40 - row * 0.22));
      }
      break;
    }
    case 'afro': {
      group.add(mesh(boxGeo(hw + 0.30, hh + 0.18, hd + 0.26), hairMat, 0, top + 0.07, -0.03));
      back(0.30, 0.02, hw + 0.20); side(-1, 0.34, 0.04, 0.20); side(1, 0.34, 0.04, 0.18);
      break;
    }
    case 'long': {
      cap(); fringe(hw * 0.86, 0, 0.12);
      back(0.78, -0.26, hw + 0.14); side(-1, 0.76, -0.22, 0.12); side(1, 0.76, -0.22, 0.12);
      group.add(mesh(boxGeo(hw * 0.30, 0.30, 0.10), hairMat, -hw * 0.33, -0.12, hd / 2 + 0.01));
      break;
    }
    case 'wavy': {
      cap(); fringe(hw * 0.8, 0.03, 0.11, 0.06);
      back(0.84, -0.28, hw + 0.20);
      for (const sd of [-1, 1]) { side(sd, 0.80, -0.24, 0.15); group.add(mesh(boxGeo(0.18, 0.18, 0.18), hairMat, sd * (hw / 2 + 0.10), -0.60, -0.05)); }
      break;
    }
    case 'bob': cap(); fringe(hw * 0.92, 0, 0.12); back(0.40, -0.06); side(-1, 0.40, -0.06, 0.12); side(1, 0.40, -0.06, 0.12); break;
    case 'ponytail': {
      cap(); back(0.24, 0.04); fringe(hw * 0.74, 0, 0.09);
      const tail = mesh(boxGeo(0.20, 0.62, 0.20), hairMat, 0, 0.0, -hd / 2 - 0.20); tail.rotation.x = 0.32; group.add(tail);
      group.add(mesh(boxGeo(0.16, 0.16, 0.14), hairMat, 0, 0.26, -hd / 2 - 0.06));
      break;
    }
    case 'buns': {
      cap(); back(0.26, 0.04); fringe(hw * 0.72, 0, 0.09);
      for (const sd of [-1, 1]) group.add(mesh(boxGeo(0.26, 0.26, 0.26), hairMat, sd * hw * 0.34, top + 0.20, -0.06));
      break;
    }
    case 'pixie': {
      cap(); back(0.24, 0.04); side(-1, 0.20, 0.02, 0.10);
      const f = mesh(boxGeo(hw * 0.92, 0.16, 0.22), hairMat, -0.04, top + 0.02, hd / 2 - 0.02); f.rotation.z = 0.2; group.add(f);
      break;
    }
    case 'braids': {
      cap(); back(0.30, 0.02);
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
        group.add(mesh(boxGeo(0.13, 0.20, 0.13), hairMat, sd * (hw / 2 + 0.04), 0.12 - i * 0.20, -0.06 + i * 0.02));
      }
      break;
    }
    case 'curls': {
      cap(); back(0.44, -0.08, hw + 0.18);
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
        group.add(mesh(boxGeo(0.18, 0.18, 0.18), hairMat, sd * (hw / 2 + 0.02), 0.10 - i * 0.20, -0.05));
      }
      break;
    }
    default: cap();
  }
}

export function setExpression(parts, expression = 'neutral', refs = null) {
  const { brows, mouth, eyes, hw = 0.66, hh = 0.66, hairGroup } = refs || parts;
  if (!mouth) return;
  mouth.clear();
  const dark = mat('#3B1F1F', { roughness: 0.9 });
  const teeth = mat('#FFFFFF', { roughness: 0.5 });
  const ex = expression || 'neutral';
  let browY = 0.12, browRot = 0;
  if (ex === 'smile') {
    // pixel smile: three blocks stepping up at the corners
    mouth.add(mesh(boxGeo(0.12, 0.045, 0.035), dark, 0, -0.02, 0));
    mouth.add(mesh(boxGeo(0.07, 0.045, 0.035), dark, -0.085, 0.03, 0));
    mouth.add(mesh(boxGeo(0.07, 0.045, 0.035), dark, 0.085, 0.03, 0));
  } else if (ex === 'sad') {
    mouth.add(mesh(boxGeo(0.12, 0.045, 0.035), dark, 0, 0.02, 0));
    mouth.add(mesh(boxGeo(0.07, 0.045, 0.035), dark, -0.085, -0.03, 0));
    mouth.add(mesh(boxGeo(0.07, 0.045, 0.035), dark, 0.085, -0.03, 0));
    browY = 0.105; browRot = 0.25;
  } else if (ex === 'angry') {
    mouth.add(mesh(boxGeo(0.22, 0.05, 0.04), dark, 0, -0.02, 0));
    mouth.add(mesh(boxGeo(0.11, 0.035, 0.04), teeth, -0.05, 0.002, 0.01));
    browY = 0.09; browRot = -0.38;
  } else if (ex === 'surprised') {
    mouth.add(mesh(boxGeo(0.14, 0.16, 0.05), dark, 0, 0, 0));
    mouth.add(mesh(boxGeo(0.08, 0.045, 0.03), teeth, 0, 0.05, 0.025));
    browY = 0.16; browRot = 0;
  } else {
    mouth.add(mesh(boxGeo(0.21, 0.045, 0.04), dark, 0, 0, 0));
  }
  if (brows) {
    for (const b of brows) {
      b.mesh.position.y = 0.09 + browY;
      b.mesh.rotation.z = ex === 'angry' ? (b.side < 0 ? -browRot : browRot) : ex === 'sad' ? (b.side < 0 ? browRot : -browRot) : 0;
    }
  }
  if (eyes) {
    for (const e of eyes) e.scale.y = ex === 'surprised' ? 1.25 : 1;
  }
}

// Procedural pose animation. phase = local time in seconds.
export function animateCharacter(char, phase, opts = {}) {
  const { parts } = char;
  if (!parts || !parts.arms || !parts.arms.left) return;
  const t = phase;
  const action = opts.action || 'idle';
  const { left: armL, right: armR } = parts.arms;
  const { left: legL, right: legR } = parts.legs;
  const base = parts.body;
  // reset
  armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0);
  legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
  base.position.y = Math.sin(t * 2.2) * 0.012;
  parts.head.rotation.set(0, Math.sin(t * 0.8) * 0.06, 0);
  const speed = opts.speed || 1;
  if (action === 'walk' || action === 'run' || action === 'walk_sad') {
    const rate = (action === 'run' ? 11 : 7.5) * speed;
    const amp = action === 'run' ? 0.95 : 0.6;
    legL.rotation.x = Math.sin(t * rate) * amp; legR.rotation.x = -Math.sin(t * rate) * amp;
    armL.rotation.x = -Math.sin(t * rate) * amp * 0.8; armR.rotation.x = Math.sin(t * rate) * amp * 0.8;
    base.position.y = Math.abs(Math.sin(t * rate)) * (action === 'run' ? 0.09 : 0.045);
    if (action === 'walk_sad') { parts.head.rotation.x = 0.28; armL.rotation.x *= 0.3; armR.rotation.x *= 0.3; }
  } else if (action === 'jump' || action === 'dance') {
    const j = Math.max(0, Math.sin(t * 5.2));
    base.position.y = j * 0.42;
    armL.rotation.z = -0.9 - Math.sin(t * 5.2) * 0.25; armR.rotation.z = 0.9 + Math.sin(t * 5.2) * 0.25;
    legL.rotation.x = -j * 0.5; legR.rotation.x = j * 0.35;
    if (action === 'dance') { base.rotation.z = Math.sin(t * 5.2) * 0.07; armL.rotation.x = Math.sin(t * 5.2) * 0.5; armR.rotation.x = -Math.sin(t * 5.2) * 0.5; }
  } else if (action === 'cheer' || action === 'celebrate') {
    armL.rotation.z = -2.5 - Math.sin(t * 6) * 0.22; armR.rotation.z = 2.5 + Math.sin(t * 6) * 0.22;
    base.position.y = Math.abs(Math.sin(t * 4.5)) * 0.18;
    parts.head.rotation.x = -0.08;
    if (action === 'celebrate') { base.rotation.y = Math.sin(t * 2.4) * 0.35; }
  } else if (action === 'wave') {
    armR.rotation.z = 2.45; armR.rotation.x = 0.1 + Math.sin(t * 8) * 0.28; armL.rotation.z = -0.08;
    parts.head.rotation.z = Math.sin(t * 1.6) * 0.04;
  } else if (action === 'point') {
    armR.rotation.x = -1.45; armR.rotation.z = 0.1; armL.rotation.z = -0.1;
  } else if (action === 'work') {
    armL.rotation.x = -1.0 + Math.sin(t * 7) * 0.35; armR.rotation.x = -1.0 - Math.sin(t * 7) * 0.35;
    parts.head.rotation.x = 0.2;
  } else if (action === 'surprise') {
    armL.rotation.z = -0.95; armR.rotation.z = 0.95; armL.rotation.x = -0.5; armR.rotation.x = -0.5;
    base.position.y = Math.abs(Math.sin(t * 8)) * 0.06;
  } else if (action === 'sad') {
    parts.head.rotation.x = 0.32; armL.rotation.x = 0.12; armR.rotation.x = 0.12; parts.head.rotation.z = 0.04;
  } else if (action === 'sit') {
    legL.rotation.x = -1.4; legR.rotation.x = -1.4; armL.rotation.x = -0.55; armR.rotation.x = -0.55; base.position.y = -0.26;
  } else if (action === 'think') {
    armR.rotation.x = -1.9; armR.rotation.z = 0.45; parts.head.rotation.x = 0.08; parts.head.rotation.z = 0.08;
  } else if (action === 'give') {
    armL.rotation.x = -1.2; armR.rotation.x = -1.2; base.position.y = Math.sin(t * 2.2) * 0.02;
  } else {
    armL.rotation.z = -0.06 - Math.sin(t * 2.2) * 0.035; armR.rotation.z = 0.06 + Math.sin(t * 2.2) * 0.035;
    armL.rotation.x = Math.sin(t * 1.3) * 0.05; armR.rotation.x = -Math.sin(t * 1.3) * 0.05;
  }
}
