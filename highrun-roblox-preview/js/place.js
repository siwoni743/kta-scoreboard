// place.js — MVP_Billiard_Club.rbxlx 를 파싱해 Three.js 장면으로 변환한다.
// .rbxlx 안의 Workspace Part(위치·크기·회전·색상·재질·Transparency)와
// SurfaceGui / TextLabel 텍스트를 그대로 읽어 3D로 재현한다.
import * as THREE from '../vendor/three.module.min.js';

const MATERIAL_LOOK = {
  256: { rough: 0.62, metal: 0.0 },   // Plastic
  272: { rough: 0.5, metal: 0.0 },    // SmoothPlastic
  288: { rough: 0.3, metal: 0.0, neon: true }, // Neon
  512: { rough: 0.8, metal: 0.0 },    // Wood
  528: { rough: 0.8, metal: 0.0 },
  784: { rough: 0.35, metal: 0.0 },   // Marble
  800: { rough: 0.9, metal: 0.0 },    // Slate
  816: { rough: 0.92, metal: 0.0 },   // Concrete
  832: { rough: 0.45, metal: 0.0 },   // Granite
  848: { rough: 0.9, metal: 0.0 },    // Brick
  1088: { rough: 0.32, metal: 0.85 }, // Metal
  1040: { rough: 0.6, metal: 0.7 },
  1056: { rough: 0.4, metal: 0.8 },
  1072: { rough: 0.25, metal: 0.9 },
  1312: { rough: 0.95, metal: 0.0 },  // Fabric
  1344: { rough: 0.7, metal: 0.0 },   // Leather
  1568: { rough: 0.08, metal: 0.1, glass: true }, // Glass
  1280: { rough: 0.95, metal: 0.0 },
  1296: { rough: 0.95, metal: 0.0 },
  1792: { rough: 0.9, metal: 0.0 },
};

const FACE_BASIS = {
  0: { n: [1, 0, 0], r: [0, 0, -1], u: [0, 1, 0] },   // Right
  1: { n: [0, 1, 0], r: [1, 0, 0], u: [0, 0, -1] },   // Top
  2: { n: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0] },    // Back
  3: { n: [-1, 0, 0], r: [0, 0, 1], u: [0, 1, 0] },   // Left
  4: { n: [0, -1, 0], r: [1, 0, 0], u: [0, 0, 1] },   // Bottom
  5: { n: [0, 0, -1], r: [-1, 0, 0], u: [0, 1, 0] },  // Front
};

const FONT_STACK = {
  0: '"Malgun Gothic","Segoe UI Emoji",sans-serif',
  1: 'Arial,"Malgun Gothic","Segoe UI Emoji",sans-serif',
  2: 'Arial,"Malgun Gothic","Segoe UI Emoji",sans-serif',
  3: '"Segoe UI","Malgun Gothic","Segoe UI Emoji",sans-serif',
  4: '"Malgun Gothic","Segoe UI Emoji",sans-serif',
  8: 'Georgia,"Malgun Gothic","Segoe UI Emoji",serif',
  9: '"Comic Sans MS","Malgun Gothic","Segoe UI Emoji",sans-serif',
  10: 'Consolas,"Malgun Gothic",monospace',
  17: '"Segoe UI","Malgun Gothic","Segoe UI Emoji",sans-serif',
  18: '"Segoe UI","Malgun Gothic","Segoe UI Emoji",sans-serif',
  19: '"Segoe UI","Malgun Gothic","Segoe UI Emoji",sans-serif',
  20: '"Segoe UI","Malgun Gothic","Segoe UI Emoji",sans-serif',
  32: 'Impact,"Malgun Gothic","Segoe UI Emoji",sans-serif',
  36: '"Arial Narrow","Malgun Gothic","Segoe UI Emoji",sans-serif',
  39: 'Roboto,"Malgun Gothic","Segoe UI Emoji",sans-serif',
};
const BOLD_FONTS = new Set([2, 4, 16, 18, 20, 32, 38, 9]);
const ITALIC_FONTS = new Set([8]);

function fontCss(token) {
  const stack = FONT_STACK[token] || FONT_STACK[4];
  const weight = BOLD_FONTS.has(token) ? '700' : '600';
  const style = ITALIC_FONTS.has(token) ? 'italic' : 'normal';
  return { stack, weight, style };
}

function colorFromUint(v) {
  const n = (v >>> 0) & 0xFFFFFF;
  const hex = n.toString(16).padStart(6, '0');
  // '#rrggbb' 문자열은 sRGB 로 해석되어 Three.js 작업 색공간(linear)으로 변환된다
  return new THREE.Color('#' + hex);
}

function num(el) {
  return parseFloat((el && el.textContent) || '0');
}

function parseVec(el) {
  if (!el) return [0, 0, 0];
  const vals = [];
  for (const c of el.children) vals.push(num(c));
  return vals;
}

function parseUdim2(el) {
  const out = { xs: 0, xo: 0, ys: 0, yo: 0 };
  if (!el) return out;
  for (const c of el.children) {
    const k = c.tagName;
    if (k === 'XS') out.xs = num(c);
    else if (k === 'XO') out.xo = num(c);
    else if (k === 'YS') out.ys = num(c);
    else if (k === 'YO') out.yo = num(c);
  }
  return out;
}

// ── SurfaceGui TextLabel → 캔버스 텍스트 렌더 ──────────────────
function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const rawLine of text.split('\n')) {
    const words = rawLine.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

function drawTextLabelsToCanvas(canvas, labels, canvasSize) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const sx = W / canvasSize[0];
  const sy = H / canvasSize[1];
  ctx.clearRect(0, 0, W, H);
  const ordered = labels.slice().sort((a, b) => (a.z - b.z));
  for (const lab of ordered) {
    if (!lab.visible) continue;
    const x = lab.pos.xs * canvasSize[0] * sx + lab.pos.xo * sx;
    const y = lab.pos.ys * canvasSize[1] * sy + lab.pos.yo * sy;
    const w = lab.size.xs * canvasSize[0] * sx;
    const h = lab.size.ys * canvasSize[1] * sy;
    if (w <= 0 || h <= 0) continue;
    if (lab.bgTransparency < 0.999) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, 1 - lab.bgTransparency));
      ctx.fillStyle = '#' + lab.bg.getHexString();
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }
    const text = lab.text;
    if (!text || !text.trim()) continue;
    const f = fontCss(lab.font);
    const padX = Math.max(2, w * 0.03);
    const padY = Math.max(2, h * 0.04);
    const availW = w - padX * 2;
    const availH = h - padY * 2;

    let fs;
    let lines;
    if (lab.textScaled) {
      fs = Math.max(6, Math.floor(availH * 0.92));
      for (let iter = 0; iter < 40; iter++) {
        ctx.font = `${f.style} ${f.weight} ${fs}px ${f.stack}`;
        lines = lab.wrapped ? wrapLines(ctx, text, availW) : text.split('\n');
        let maxW = 0;
        for (const ln of lines) maxW = Math.max(maxW, ctx.measureText(ln).width);
        const blockH = lines.length * fs * 1.16;
        if (maxW <= availW && blockH <= availH) break;
        fs = Math.max(5, Math.floor(fs * 0.93));
        if (fs <= 5) break;
      }
    } else {
      fs = Math.max(4, lab.textSize * sx);
      ctx.font = `${f.style} ${f.weight} ${fs}px ${f.stack}`;
      lines = lab.wrapped ? wrapLines(ctx, text, availW) : text.split('\n');
    }
    ctx.font = `${f.style} ${f.weight} ${fs}px ${f.stack}`;
    ctx.fillStyle = '#' + lab.textColor.getHexString();
    ctx.textBaseline = 'middle';
    ctx.textAlign = lab.align === 0 ? 'left' : (lab.align === 1 ? 'right' : 'center');
    const lineH = fs * 1.16;
    const blockH = lines.length * lineH;
    let startY;
    if (lab.valign === 0) startY = y + padY + lineH * 0.5;
    else if (lab.valign === 2) startY = y + h - padY - blockH + lineH * 0.5;
    else startY = y + (h - blockH) / 2 + lineH * 0.5;
    const tx = lab.align === 0 ? x + padX : (lab.align === 1 ? x + w - padX : x + w / 2);
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], tx, startY + i * lineH);
    }
  }
}

function parseProperties(item) {
  const props = {};
  for (const child of item.children) {
    if (child.tagName === 'Properties') {
      for (const p of child.children) {
        props[p.getAttribute('name')] = p;
      }
    }
  }
  return props;
}

function parseSurfaceGuis(item) {
  const out = [];
  for (const child of item.children) {
    if (child.tagName === 'Item' && child.getAttribute('class') === 'SurfaceGui') {
      const props = parseProperties(child);
      const face = props.Face ? parseInt(props.Face.textContent, 10) : 5;
      const canvasSize = props.CanvasSize ? parseVec(props.CanvasSize).slice(0, 2) : [800, 400];
      const labels = [];
      for (const labItem of child.children) {
        if (labItem.tagName !== 'Item' || labItem.getAttribute('class') !== 'TextLabel') continue;
        const lp = parseProperties(labItem);
        labels.push({
          visible: !lp.Visible || lp.Visible.textContent.trim() !== 'false',
          text: lp.Text ? lp.Text.textContent : '',
          bg: lp.BackgroundColor3 ? colorFromUint(parseInt(lp.BackgroundColor3.textContent, 10)) : new THREE.Color(0, 0, 0),
          bgTransparency: lp.BackgroundTransparency ? num(lp.BackgroundTransparency) : 0,
          textColor: lp.TextColor3 ? colorFromUint(parseInt(lp.TextColor3.textContent, 10)) : new THREE.Color(1, 1, 1),
          textScaled: lp.TextScaled ? lp.TextScaled.textContent.trim() === 'true' : false,
          wrapped: lp.TextWrapped ? lp.TextWrapped.textContent.trim() === 'true' : false,
          textSize: lp.TextSize ? num(lp.TextSize) : 14,
          font: lp.Font ? parseInt(lp.Font.textContent, 10) : 4,
          align: lp.TextXAlignment ? parseInt(lp.TextXAlignment.textContent, 10) : 2,
          valign: lp.TextYAlignment ? parseInt(lp.TextYAlignment.textContent, 10) : 1,
          z: lp.ZIndex ? parseInt(lp.ZIndex.textContent, 10) : 1,
          pos: parseUdim2(lp.Position),
          size: parseUdim2(lp.Size),
        });
      }
      out.push({ face, canvasSize, labels });
    }
  }
  return out;
}

// ── 메인 로더 ─────────────────────────────────────────────────
export async function loadPlaceScene(url, hooks = {}) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('rbxlx fetch 실패: ' + resp.status);
  const xmlText = await resp.text();
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('rbxlx XML 파싱 에러');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0f17);

  const root = doc.documentElement;
  const info = { parts: 0, surfaceGuis: 0, labels: 0, skippedInvisible: 0, names: {}, partsByName: {} };
  const matCache = new Map();
  let total = 0;
  function progress() {
    total++;
    if (total % 150 === 0 && hooks.onProgress) hooks.onProgress(total);
  }

  function getMaterial(colorHex, materialId, transparency, inUint) {
    const look = MATERIAL_LOOK[materialId] || { rough: 0.6, metal: 0.0 };
    const key = [inUint, materialId, transparency.toFixed(3)].join('|');
    if (matCache.has(key)) return matCache.get(key);
    const col = colorFromUint(inUint);
    let mat;
    if (look.neon) {
      mat = new THREE.MeshStandardMaterial({
        color: col, emissive: col.clone(), emissiveIntensity: 1.15,
        roughness: 0.35, metalness: 0.0, transparent: transparency > 0, opacity: 1 - transparency,
      });
    } else if (look.glass) {
      mat = new THREE.MeshStandardMaterial({
        color: col, roughness: 0.08, metalness: 0.2,
        transparent: true, opacity: Math.max(0.18, 1 - transparency), depthWrite: false,
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        color: col, roughness: look.rough, metalness: look.metal,
        transparent: transparency > 0.001, opacity: 1 - transparency,
        depthWrite: transparency < 0.5,
      });
    }
    matCache.set(key, mat);
    return mat;
  }

  function addSurfaceGui(partMatrix, size, sg, partName) {
    const basis = FACE_BASIS[sg.face] || FACE_BASIS[2];
    const [sx, sy, sz] = size;
    const halfAlong = (v) => (Math.abs(v[0]) * sx + Math.abs(v[1]) * sy + Math.abs(v[2]) * sz) * 0.5;
    const w = halfAlong(basis.r) * 2;
    const h = halfAlong(basis.u) * 2;
    const off = halfAlong(basis.n) + 0.03;
    const offset = new THREE.Vector3(basis.n[0] * off, basis.n[1] * off, basis.n[2] * off);

    const cw = Math.max(8, Math.round(sg.canvasSize[0]));
    const ch = Math.max(8, Math.round(sg.canvasSize[1]));
    const scale = Math.min(1, 1024 / Math.max(cw, ch));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(8, Math.round(cw * scale));
    canvas.height = Math.max(8, Math.round(ch * scale));
    drawTextLabelsToCanvas(canvas, sg.labels, sg.canvasSize);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      toneMapped: false,
    });
    const geo = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(geo, mat);
    const faceMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(...basis.r), new THREE.Vector3(...basis.u), new THREE.Vector3(...basis.n));
    faceMat.setPosition(offset);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(partMatrix).multiply(faceMat);
    mesh.renderOrder = 2;
    scene.add(mesh);
    info.surfaceGuis++;
    info.labels += sg.labels.length;
  }

  function walk(item, path) {
    const cls = item.getAttribute('class');
    const props = parseProperties(item);
    const name = props.Name ? props.Name.textContent : '?';
    const curPath = path + '/' + name;
    if (cls === 'Part' || cls === 'SpawnLocation') {
      info.parts++;
      progress();
      const transparency = props.Transparency ? num(props.Transparency) : 0;
      {
        const cf = props.CFrame;
        const sizeEl = props.size || props.Size;
        const size = sizeEl ? parseVec(sizeEl) : [1, 1, 1];
        const posEl = {};
        for (const c of cf.children) posEl[c.tagName] = num(c);
        const m = new THREE.Matrix4().set(
          posEl.R00, posEl.R01, posEl.R02, posEl.X,
          posEl.R10, posEl.R11, posEl.R12, posEl.Y,
          posEl.R20, posEl.R21, posEl.R22, posEl.Z,
          0, 0, 0, 1,
        );
        const shape = props.shape ? parseInt(props.shape.textContent, 10) : 1;
        const rec = { name, cls, path: curPath, matrix: m, pos: new THREE.Vector3(posEl.X, posEl.Y, posEl.Z), size, shape, transparency };
        info.partsByName[name] = rec;
        info.partsByPath = info.partsByPath || {};
        info.partsByPath[curPath] = rec;
        if (transparency < 0.995) {
          let geo;
          if (shape === 0) {
            geo = new THREE.SphereGeometry(size[0] * 0.5, 24, 16);
          } else if (shape === 2) {
            geo = new THREE.CylinderGeometry(size[2] * 0.5, size[2] * 0.5, size[0], 22);
            geo.rotateZ(-Math.PI / 2);
          } else {
            geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
          }
          const colorUint = props.Color3uint8 ? parseInt(props.Color3uint8.textContent, 10) : 0xffcccccc;
          const materialId = props.Material ? parseInt(props.Material.textContent, 10) : 256;
          const mat = getMaterial(colorUint, materialId, transparency, colorUint);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.matrixAutoUpdate = false;
          mesh.matrix.copy(m);
          mesh.name = curPath;
          scene.add(mesh);
        } else {
          info.skippedInvisible++;
        }
      }
      const sgs = parseSurfaceGuis(item);
      if (sgs.length && transparency < 0.995) {
        const cf = props.CFrame;
        const posEl = {};
        for (const c of cf.children) posEl[c.tagName] = num(c);
        const m = new THREE.Matrix4().set(
          posEl.R00, posEl.R01, posEl.R02, posEl.X,
          posEl.R10, posEl.R11, posEl.R12, posEl.Y,
          posEl.R20, posEl.R21, posEl.R22, posEl.Z,
          0, 0, 0, 1,
        );
        const sizeEl = props.size || props.Size;
        const size = sizeEl ? parseVec(sizeEl) : [1, 1, 1];
        for (const sg of sgs) addSurfaceGui(m, size, sg, name);
      }
    }
    for (const child of item.children) {
      if (child.tagName === 'Item') walk(child, curPath);
    }
  }

  for (const top of root.children) {
    if (top.tagName === 'Item' && top.getAttribute('class') === 'Workspace') {
      walk(top, '');
    }
  }

  // ── 조명 (홀 내부 균일 + 천장 방향) ─────────────────────────
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9c8f7a, 1.15));
  scene.add(new THREE.AmbientLight(0xffffff, 0.38));
  const dir1 = new THREE.DirectionalLight(0xfff6e6, 1.15);
  dir1.position.set(24, 40, 22);
  scene.add(dir1);
  const dir2 = new THREE.DirectionalLight(0xdfe9ff, 0.55);
  dir2.position.set(-34, 30, -18);
  scene.add(dir2);
  const dir3 = new THREE.DirectionalLight(0xffffff, 0.35);
  dir3.position.set(0, -20, 0);
  scene.add(dir3);

  return { scene, info, xmlText };
}

export function makeCameraFromPart(rec, fov = 60, aspect = 16 / 9) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 400);
  cam.matrixAutoUpdate = false;
  cam.matrix.copy(rec.matrix);
  cam.matrix.decompose(cam.position, cam.quaternion, cam.scale);
  cam.updateMatrixWorld(true);
  return cam;
}
