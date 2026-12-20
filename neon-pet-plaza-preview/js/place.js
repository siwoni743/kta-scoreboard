// place.js — Neon_Pet_Plaza.rbxlx (Roblox XML Place) 를 파싱해 Three.js 장면으로 변환한다.
//   · Part 777개 (CFrame·Size·Color3uint8·Material·shape·Transparency) 그대로 렌더링
//   · SurfaceGui 12개 (TextLabel 들을 캔버스에 그려 파트 면에 부착)
//   · Neon 파츠에는 가산(Additive) 글로우 스프라이트
import * as THREE from '../vendor/three.module.min.js';

// ── 공용 글로우 텍스처 ─────────────────────────────────────────
export const GLOW_TEX = (() => {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const matCache = new Map();
const spriteMatCache = new Map();

// Roblox 머티리얼 이름 → Three 머티리얼
export function getMaterial(hex, matName, transparency = 0) {
  const key = `${hex}|${matName}|${transparency}`;
  if (matCache.has(key)) return matCache.get(key);
  const color = new THREE.Color(hex);
  let m;
  switch (matName) {
    case 'Neon':
      m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.25, roughness: 0.35, metalness: 0.0 });
      break;
    case 'Glass':
      m = new THREE.MeshPhysicalMaterial({
        color, transparent: true, opacity: Math.max(0.1, 1 - transparency * 0.95), roughness: 0.06, metalness: 0.05,
        clearcoat: 1, clearcoatRoughness: 0.06, emissive: color, emissiveIntensity: 0.22, depthWrite: false,
      });
      break;
    case 'Foil':
      m = new THREE.MeshStandardMaterial({ color, metalness: 0.95, roughness: 0.24, emissive: color, emissiveIntensity: 0.16 });
      break;
    case 'Metal':
      m = new THREE.MeshStandardMaterial({ color, metalness: 0.82, roughness: 0.32, emissive: color, emissiveIntensity: 0.08 });
      break;
    case 'Marble':
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.04 });
      break;
    case 'Grass':
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
      break;
    case 'Wood':
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
      break;
    case 'ForceField':
      m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
      break;
    default:
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.02 });
  }
  if (matName === 'Neon' && transparency > 0.01) {
    m.transparent = true;
    m.opacity = Math.max(0.16, 1 - transparency * 0.72);
    m.depthWrite = false;
  } else if (transparency > 0.01 && matName !== 'Glass' && matName !== 'ForceField') {
    m.transparent = true;
    m.opacity = Math.max(0.06, 1 - transparency);
  }
  matCache.set(key, m);
  return m;
}

export function getGlowMaterial(hex) {
  if (spriteMatCache.has(hex)) return spriteMatCache.get(hex);
  const mat = new THREE.SpriteMaterial({
    map: GLOW_TEX, color: new THREE.Color(hex), transparent: true, opacity: 0.24,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  spriteMatCache.set(hex, mat);
  return mat;
}

export function addGlow(parent, pos, size, hex, strength = 1) {
  const s = new THREE.Sprite(getGlowMaterial(hex));
  const maxDim = Math.max(size.x, size.y, size.z);
  const sc = maxDim * 1.6 * strength;
  s.scale.set(sc, sc, 1);
  s.position.copy(pos);
  parent.add(s);
  return s;
}

// ── 형상별 단위 지오메트리 ─────────────────────────────────────
const GEO = {};
function getGeo(shape) {
  if (GEO[shape]) return GEO[shape];
  let g;
  if (shape === 0) {
    g = new THREE.SphereGeometry(0.5, 22, 14);
  } else if (shape === 2) {
    g = new THREE.CylinderGeometry(0.5, 0.5, 1, 22, 1);
    g.rotateZ(-Math.PI / 2); // Roblox Cylinder: X축이 길이
  } else {
    g = new THREE.BoxGeometry(1, 1, 1);
  }
  GEO[shape] = g;
  return g;
}

const MAT_BY_ID = {
  256: 'Plastic', 272: 'SmoothPlastic', 288: 'Neon', 512: 'Wood', 528: 'Wood', 784: 'Marble',
  800: 'Marble', 816: 'SmoothPlastic', 832: 'Marble', 848: 'SmoothPlastic', 864: 'SmoothPlastic',
  880: 'SmoothPlastic', 1040: 'Metal', 1056: 'Metal', 1072: 'Foil', 1088: 'Metal', 1280: 'Grass',
  1296: 'SmoothPlastic', 1312: 'SmoothPlastic', 1344: 'SmoothPlastic', 1568: 'Glass', 1584: 'ForceField', 1792: 'SmoothPlastic',
};

function num(el) { return el ? parseFloat(el.textContent || '0') : 0; }
function vec3(el) {
  if (!el) return new THREE.Vector3(1, 1, 1);
  const out = [0, 0, 0];
  for (const c of el.children) {
    if (c.tagName === 'X') out[0] = num(c);
    else if (c.tagName === 'Y') out[1] = num(c);
    else if (c.tagName === 'Z') out[2] = num(c);
  }
  return new THREE.Vector3(out[0], out[1], out[2]);
}
function uintToHex(v) {
  const n = (typeof v === 'string') ? Number(v) : v;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}
function parseCFrame(el) {
  const g = (tag) => {
    for (const c of el.children) if (c.tagName === tag) return parseFloat(c.textContent || '0');
    return 0;
  };
  const m = new THREE.Matrix4();
  m.set(
    g('R00'), g('R01'), g('R02'), g('X'),
    g('R10'), g('R11'), g('R12'), g('Y'),
    g('R20'), g('R21'), g('R22'), g('Z'),
    0, 0, 0, 1
  );
  return m;
}
function parseUDim2(el) {
  const o = { xs: 0, xo: 0, ys: 0, yo: 0 };
  if (!el) return o;
  for (const c of el.children) {
    if (c.tagName === 'XS') o.xs = num(c);
    else if (c.tagName === 'XO') o.xo = num(c);
    else if (c.tagName === 'YS') o.ys = num(c);
    else if (c.tagName === 'YO') o.yo = num(c);
  }
  return o;
}

// ── SurfaceGui → 캔버스 텍스처 ─────────────────────────────────
function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const para of String(text).split('\n')) {
    if (!para) { out.push(''); continue; }
    let cur = '';
    for (const ch of Array.from(para)) {
      const test = cur + ch;
      if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
        out.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

export function renderSurfaceCanvas(canvasW, canvasH, labels) {
  const scale = Math.min(2, 1600 / Math.max(canvasW, 1));
  const c = document.createElement('canvas');
  c.width = Math.round(canvasW * scale);
  c.height = Math.round(canvasH * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  const sorted = [...labels].sort((a, b) => (a.z || 1) - (b.z || 1));
  for (const lab of sorted) {
    if (lab.visible === false) continue;
    const x = lab.pos.xs * canvasW + lab.pos.xo;
    const y = lab.pos.ys * canvasH + lab.pos.yo;
    const w = lab.size.xs * canvasW + lab.size.xo;
    const h = lab.size.ys * canvasH + lab.size.yo;
    if (w <= 0 || h <= 0) continue;
    if (lab.bgTransparency < 0.99) {
      ctx.globalAlpha = Math.max(0, 1 - lab.bgTransparency);
      ctx.fillStyle = lab.bgColor;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }
    const text = lab.text || '';
    if (!text) continue;
    ctx.fillStyle = lab.color;
    ctx.textBaseline = 'alphabetic';
    const fontFamily = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Gowun Dodum",sans-serif';
    const padX = 3, padY = 2;
    const availW = w - padX * 2, availH = h - padY * 2;
    let fontSize = lab.textSize || 24;
    let lines = null;
    if (lab.textScaled) {
      const start = Math.max(8, Math.floor(Math.min(availH * 1.02, 220)));
      for (let s = start; s >= 7; s -= 1) {
        ctx.font = `900 ${s}px ${fontFamily}`;
        const ls = lab.wrapped ? wrapLines(ctx, text, availW) : String(text).split('\n');
        let maxW = 0;
        for (const l of ls) maxW = Math.max(maxW, ctx.measureText(l).width);
        const totalH = ls.length * s * 1.16;
        if ((maxW <= availW + 1.5 || !lab.wrapped) && totalH <= availH + 1.5) {
          fontSize = s; lines = ls; break;
        }
        fontSize = s; lines = ls;
      }
    } else {
      fontSize = Math.min(fontSize, availH);
      ctx.font = `900 ${fontSize}px ${fontFamily}`;
      lines = lab.wrapped ? wrapLines(ctx, text, availW) : String(text).split('\n');
    }
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    if (!lines) lines = String(text).split('\n');
    const lineH = fontSize * 1.16;
    const totalH = lines.length * lineH;
    let baseY;
    if (lab.valign === 0) baseY = y + padY + fontSize * 0.92;
    else if (lab.valign === 2) baseY = y + h - padY - totalH + fontSize * 0.92;
    else baseY = y + (h - totalH) / 2 + fontSize * 0.86;
    let textX;
    if (lab.align === 0) { ctx.textAlign = 'left'; textX = x + padX; }
    else if (lab.align === 1) { ctx.textAlign = 'right'; textX = x + w - padX; }
    else { ctx.textAlign = 'center'; textX = x + w / 2; }
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], textX, baseY + i * lineH);
    }
    ctx.textAlign = 'left';
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return { tex, canvas: c };
}

const FACE_INFO = {
  // token: [sizeAxisFn, localPos, rotY, rotX]
  2: (s) => ({ pos: [0, 0, s.z / 2 + 0.03], rot: [0, 0, 0], w: s.x, h: s.y }),          // Back (+Z)
  5: (s) => ({ pos: [0, 0, -s.z / 2 - 0.03], rot: [0, Math.PI, 0], w: s.x, h: s.y }),    // Front (-Z)
  0: (s) => ({ pos: [s.x / 2 + 0.03, 0, 0], rot: [0, Math.PI / 2, 0], w: s.z, h: s.y }), // Right (+X)
  3: (s) => ({ pos: [-s.x / 2 - 0.03, 0, 0], rot: [0, -Math.PI / 2, 0], w: s.z, h: s.y }), // Left (-X)
  1: (s) => ({ pos: [0, s.y / 2 + 0.03, 0], rot: [-Math.PI / 2, 0, 0], w: s.x, h: s.z }), // Top (+Y)
  4: (s) => ({ pos: [0, -s.y / 2 - 0.03, 0], rot: [Math.PI / 2, 0, 0], w: s.x, h: s.z }), // Bottom (-Y)
};

function buildSurfaceJob(job, group) {
  const res = renderSurfaceCanvas(job.canvas[0], job.canvas[1], job.labels);
  const tex = res.tex;
  job.canvasEl = res.canvas;
  job.planeInfo = null;
  const fi = FACE_INFO[job.face] ? FACE_INFO[job.face](job.size) : FACE_INFO[5](job.size);
  const geo = new THREE.PlaneGeometry(fi.w, fi.h);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, mat);
  const local = new THREE.Matrix4().compose(
    new THREE.Vector3(fi.pos[0], fi.pos[1], fi.pos[2]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(fi.rot[0], fi.rot[1], fi.rot[2], 'XYZ')),
    new THREE.Vector3(1, 1, 1)
  );
  const world = job.partCF.clone().multiply(local);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(world);
  mesh.matrixWorldNeedsUpdate = true;
  mesh.renderOrder = 3;
  group.add(mesh);
  job.planeInfo = { world: world.elements.slice(), meshName: mesh.name };
}

// ── 메인 파서 ─────────────────────────────────────────────────
export function buildPlace(scene, xmlText, opts = {}) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const root = doc.documentElement;
  const group = new THREE.Group();
  group.name = 'Place';
  scene.add(group);

  const named = {};       // path -> { pos, cf, size }
  const surfaceJobs = [];
  const stats = { parts: 0, neon: 0, glows: 0, surfaces: 0, labels: 0 };

  function getProps(itemEl) {
    let pel = null;
    for (const ch of itemEl.children) if (ch.tagName === 'Properties') pel = ch;
    const props = {};
    if (pel) for (const p of pel.children) props[p.getAttribute('name')] = p;
    return props;
  }
  function nameOf(props) { return props.Name ? props.Name.textContent : '?'; }

  function parseLabels(sgProps) {
    const labels = [];
    for (const ch of sgProps._item.children) {
      if (ch.tagName !== 'Item' || ch.getAttribute('class') !== 'TextLabel') continue;
      const lp = getProps(ch);
      const pos = parseUDim2(lp.Position);
      const size = parseUDim2(lp.Size);
      labels.push({
        pos, size,
        text: lp.Text ? lp.Text.textContent : '',
        color: lp.TextColor3 ? uintToHex(lp.TextColor3.textContent) : '#ffffff',
        bgColor: lp.BackgroundColor3 ? uintToHex(lp.BackgroundColor3.textContent) : '#000000',
        bgTransparency: lp.BackgroundTransparency ? num(lp.BackgroundTransparency) : 1,
        textScaled: lp.TextScaled ? lp.TextScaled.textContent === 'true' : true,
        wrapped: lp.TextWrapped ? lp.TextWrapped.textContent === 'true' : false,
        textSize: lp.TextSize ? num(lp.TextSize) : 24,
        align: lp.TextXAlignment ? parseInt(lp.TextXAlignment.textContent, 10) : 2,
        valign: lp.TextYAlignment ? parseInt(lp.TextYAlignment.textContent, 10) : 1,
        z: lp.ZIndex ? parseInt(lp.ZIndex.textContent, 10) : 1,
        visible: lp.Visible ? lp.Visible.textContent === 'true' : true,
      });
    }
    return labels;
  }

  function walk(itemEl, path, parentPart) {
    const cls = itemEl.getAttribute('class');
    const props = getProps(itemEl);
    if (!props._item) Object.defineProperty(props, '_item', { value: itemEl, enumerable: false });
    const name = nameOf(props);
    const cur = path + '/' + name;
    let thisPart = parentPart;

    if (cls === 'Part' || cls === 'SpawnLocation') {
      const size = vec3(props.size);
      const cf = props.CFrame ? parseCFrame(props.CFrame) : new THREE.Matrix4();
      const hex = props.Color3uint8 ? uintToHex(props.Color3uint8.textContent) : '#cccccc';
      const matId = props.Material ? parseInt(props.Material.textContent, 10) : 272;
      const matName = MAT_BY_ID[matId] || 'SmoothPlastic';
      const transparency = props.Transparency ? num(props.Transparency) : 0;
      const shape = props.shape ? parseInt(props.shape.textContent, 10) : 1;
      const mesh = new THREE.Mesh(getGeo(shape), getMaterial(hex, matName, transparency));
      const scale = new THREE.Matrix4().makeScale(size.x, size.y, size.z);
      const world = cf.clone().multiply(scale);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(world);
      mesh.matrixWorldNeedsUpdate = true;
      mesh.frustumCulled = true;
      group.add(mesh);
      stats.parts += 1;
      const pos = new THREE.Vector3().setFromMatrixPosition(world);
      const maxDim = Math.max(size.x, size.y, size.z);
      if (matName === 'Neon') {
        stats.neon += 1;
        if (maxDim <= 18 && transparency < 0.6) {
          addGlow(group, pos, size, hex, maxDim > 14 ? 0.75 : 1.0);
          stats.glows += 1;
        }
      }
      named[cur] = { cls, pos, size, cf, hex, matName, shape, mesh };
      thisPart = { cur, pos, size, cf, hex, matName, mesh };
    } else if (cls === 'SurfaceGui' && parentPart) {
      const face = props.Face ? parseInt(props.Face.textContent, 10) : 5;
      const cs = vec3(props.CanvasSize);
      const labels = parseLabels(props);
      surfaceJobs.push({ partCF: parentPart.cf, size: parentPart.size, face, canvas: [cs.x || 800, cs.y || 400], labels, path: cur });
      stats.surfaces += 1;
      stats.labels += labels.length;
      named[cur] = { cls, pos: parentPart.pos, parentPart };
    } else if (cls !== 'Workspace' && cls !== 'ReplicatedStorage' && cls !== 'ServerScriptService' && cls !== 'StarterGui' && cls !== 'StarterPlayer' && cls !== 'Lighting' && cls !== 'Players' && cls !== 'SoundService' && cls !== 'MaterialService' && cls !== 'StarterPlayerScripts' && cls !== 'StarterCharacterScripts' && cls !== 'Remotes' && cls !== 'StarterGui') {
      named[cur] = { cls, parentPart };
    }

    for (const ch of itemEl.children) {
      if (ch.tagName === 'Item') walk(ch, cur, thisPart);
    }
  }

  for (const top of root.children) {
    if (top.tagName === 'Item') walk(top, '', null);
  }
  for (const job of surfaceJobs) {
    try {
      buildSurfaceJob(job, group);
    } catch (e) {
      job.error = String((e && e.stack) || e);
    }
  }

  return { group, named, stats, surfaceJobs };
}
