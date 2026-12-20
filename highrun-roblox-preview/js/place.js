// place.js — MVP_Billiard_Club.rbxlx 를 파싱해 Three.js 장면으로 변환한다.
// (v13 극사실주의 리메이크: 절차적 PBR 텍스처 — 파벽돌·대리석 타일·시모니스 천·우드·천장 텍스,
//  노멀/범프맵, PMREM 실내 환경맵, 그림자, 유리알 광택 당구공 + 접촉 AO, 창밖 어두운 밤, LED 발광 )
import * as THREE from '../vendor/three.module.min.js';

// ── 작은 유틸: 시드 고정 난수 ──────────────────────────────────
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h || w;
  return c;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function texFromCanvas(canvas, srgb) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ── 절차적 텍스처 라이브러리 ──────────────────────────────────
const TEX = {};
function buildTextures() {
  if (TEX.ready) return TEX;
  TEX.ready = true;

  // 1) 파벽돌 (흰/황토 공용 · 색은 파트 Color3 로 곱해진다) — 4 studs 타일
  {
    const S = 1024;
    const c = mkCanvas(S), b = mkCanvas(S);
    const cx = c.getContext('2d'), bx = b.getContext('2d');
    cx.fillStyle = '#c9c4b6'; cx.fillRect(0, 0, S, S);
    bx.fillStyle = '#262626'; bx.fillRect(0, 0, S, S);
    const rows = 10, cols = 4;
    const bh = S / rows, bw = S / cols;
    const rnd = mulberry32(20261220);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) ? bw / 2 : 0;
      for (let k = -1; k < cols + 1; k++) {
        const x = k * bw + off + 4, y = r * bh + 4, w = bw - 8, h = bh - 8;
        const v = 0.84 + rnd() * 0.16;
        const R = Math.round(v * 255), G = Math.round(v * 250), Bc = Math.round(v * 240);
        cx.fillStyle = `rgb(${R},${G},${Bc})`;
        roundRect(cx, x, y, w, h, 6); cx.fill();
        // 입체 하이라이트 / 그림자
        cx.fillStyle = 'rgba(255,255,255,0.22)'; cx.fillRect(x + 3, y + 2, w - 6, 5);
        cx.fillStyle = 'rgba(0,0,0,0.12)'; cx.fillRect(x + 3, y + h - 7, w - 6, 5);
        // 얼룩(페인트 질감)
        for (let s = 0; s < 3; s++) {
          cx.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},0.045)`;
          cx.fillRect(x + rnd() * w * 0.7, y + rnd() * h * 0.6, w * 0.25, h * 0.3);
        }
        const bv = 170 + Math.round(rnd() * 60);
        bx.fillStyle = `rgb(${bv},${bv},${bv})`;
        roundRect(bx, x, y, w, h, 6); bx.fill();
        bx.fillStyle = 'rgba(0,0,0,0.4)'; bx.fillRect(x, y + h - 5, w, 5);
        bx.fillStyle = 'rgba(255,255,255,0.25)'; bx.fillRect(x + 4, y + 2, w - 8, 3);
      }
    }
    // 미세 입자 노이즈
    const rnd2 = mulberry32(77);
    cx.globalAlpha = 0.05;
    for (let i = 0; i < 2600; i++) {
      const g = rnd2() > 0.5 ? 255 : 0;
      cx.fillStyle = `rgb(${g},${g},${g})`;
      cx.fillRect(rnd2() * S, rnd2() * S, 2, 2);
    }
    cx.globalAlpha = 1;
    TEX.brick = { map: texFromCanvas(c, true), bumpMap: texFromCanvas(b, false), tile: 4.0 };
  }

  // 2) 베이지 폴리싱 대리석 타일 — 6 studs(2×2 타일, 타일당 3 studs)
  {
    const S = 1024, N = 2, T = S / N;
    const c = mkCanvas(S), r = mkCanvas(S), b = mkCanvas(S);
    const cx = c.getContext('2d'), rx = r.getContext('2d'), bx = b.getContext('2d');
    const rnd = mulberry32(9123);
    rx.fillStyle = '#5c5c5c'; rx.fillRect(0, 0, S, S);   // roughnessMap (어두울수록 매끈)
    bx.fillStyle = '#b4b4b4'; bx.fillRect(0, 0, S, S);
    for (let ty = 0; ty < N; ty++) {
      for (let tx = 0; tx < N; tx++) {
        const x0 = tx * T, y0 = ty * T;
        const warm = 0.93 + rnd() * 0.08;
        cx.fillStyle = `rgb(${Math.round(201 * warm)},${Math.round(188 * warm)},${Math.round(166 * warm)})`;
        cx.fillRect(x0, y0, T, T);
        // 대리석 결 (사선 방향 사행 베인)
        const vein = (alpha, lw, col) => {
          cx.strokeStyle = col; cx.globalAlpha = alpha; cx.lineWidth = lw;
          const n = 5 + Math.floor(rnd() * 4);
          for (let k = 0; k < n; k++) {
            cx.beginPath();
            let px = x0 + rnd() * T, py = y0 + rnd() * T;
            cx.moveTo(px, py);
            const steps = 4 + Math.floor(rnd() * 4);
            for (let s = 0; s < steps; s++) {
              px += (rnd() - 0.35) * T * 0.28;
              py += (rnd() - 0.3) * T * 0.22;
              cx.quadraticCurveTo(px + (rnd() - 0.5) * 30, py + (rnd() - 0.5) * 30, px, py);
            }
            cx.stroke();
          }
          cx.globalAlpha = 1;
        };
        cx.save(); cx.beginPath(); cx.rect(x0, y0, T, T); cx.clip();
        vein(0.20, 2.4, '#8f8069');
        vein(0.16, 1.5, '#7d6f58');
        vein(0.24, 3.2, '#f1eadc');
        vein(0.14, 1.3, '#a89a7f');
        cx.restore();
        // roughness: 타일마다 조금씩 다른 광택 + 결 따라 약간 거침
        rx.fillStyle = `rgba(${86 + Math.floor(rnd() * 26)},${86 + Math.floor(rnd() * 26)},${86},1)`;
        rx.fillRect(x0 + 4, y0 + 4, T - 8, T - 8);
        rx.strokeStyle = 'rgba(150,150,150,0.35)'; rx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          rx.beginPath(); rx.moveTo(x0 + rnd() * T, y0); rx.lineTo(x0 + rnd() * T, y0 + T); rx.stroke();
        }
        // 줄눈 (grout)
        cx.strokeStyle = '#a99c86'; cx.lineWidth = 5;
        cx.strokeRect(x0 + 2.5, y0 + 2.5, T - 5, T - 5);
        cx.strokeStyle = 'rgba(255,255,255,0.28)'; cx.lineWidth = 1.5;
        cx.strokeRect(x0 + 6, y0 + 6, T - 12, T - 12);
        rx.strokeStyle = '#c8c8c8'; rx.lineWidth = 6;
        rx.strokeRect(x0 + 2.5, y0 + 2.5, T - 5, T - 5);
        bx.strokeStyle = '#303030'; bx.lineWidth = 6;
        bx.strokeRect(x0 + 2.5, y0 + 2.5, T - 5, T - 5);
      }
    }
    // 미세 결
    const rnd3 = mulberry32(55);
    cx.globalAlpha = 0.045;
    for (let i = 0; i < 500; i++) {
      cx.fillStyle = rnd3() > 0.5 ? '#ffffff' : '#6e6250';
      cx.fillRect(rnd3() * S, rnd3() * S, 1 + rnd3() * 5, 1 + rnd3() * 2);
    }
    cx.globalAlpha = 1;
    TEX.marble = {
      map: texFromCanvas(c, true), roughnessMap: texFromCanvas(r, false),
      bumpMap: texFromCanvas(b, false), tile: 6.0,
    };
  }

  // 3) 파란 시모니스 천 직조 — 1 stud 타일 (색은 파트 Color3 로 곱)
  {
    const S = 256;
    const c = mkCanvas(S), b = mkCanvas(S);
    const cx = c.getContext('2d'), bx = b.getContext('2d');
    cx.fillStyle = '#e9e9e9'; cx.fillRect(0, 0, S, S);
    bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);
    const rnd = mulberry32(31);
    for (let y = 0; y < S; y += 2) {
      const v = 214 + Math.floor(rnd() * 30);
      cx.fillStyle = `rgb(${v},${v},${v})`;
      cx.fillRect(0, y, S, 1);
      bx.fillStyle = 'rgba(255,255,255,0.18)';
      bx.fillRect(0, y, S, 1);
    }
    for (let x = 0; x < S; x += 2) {
      const v = 206 + Math.floor(rnd() * 30);
      cx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      cx.fillRect(x, 0, 1, S);
      bx.fillStyle = 'rgba(0,0,0,0.12)';
      bx.fillRect(x, 0, 1, S);
    }
    // 미세 보풀
    for (let i = 0; i < 900; i++) {
      const g = 190 + Math.floor(rnd() * 60);
      cx.fillStyle = `rgba(${g},${g},${g},0.35)`;
      cx.fillRect(rnd() * S, rnd() * S, 1, 1);
    }
    TEX.cloth = { map: texFromCanvas(c, true), bumpMap: texFromCanvas(b, false), tile: 1.0 };
  }

  // 4) 우드 그레인 — 4 studs 타일 (색은 파트 Color3 로 곱)
  {
    const S = 512;
    const c = mkCanvas(S), b = mkCanvas(S);
    const cx = c.getContext('2d'), bx = b.getContext('2d');
    cx.fillStyle = '#e6e0d6'; cx.fillRect(0, 0, S, S);
    bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);
    const rnd = mulberry32(404);
    for (let i = 0; i < 110; i++) {
      const x = rnd() * S;
      const w = 1 + rnd() * 6;
      const dark = rnd() > 0.45;
      cx.strokeStyle = dark ? `rgba(70,50,30,${0.05 + rnd() * 0.12})` : `rgba(255,248,235,${0.06 + rnd() * 0.1})`;
      cx.lineWidth = w;
      cx.beginPath();
      let px = x, py = 0;
      cx.moveTo(px, py);
      while (py < S) {
        py += 24 + rnd() * 30;
        px += (rnd() - 0.5) * 10;
        cx.lineTo(px, py);
      }
      cx.stroke();
      bx.strokeStyle = dark ? 'rgba(40,40,40,0.25)' : 'rgba(230,230,230,0.2)';
      bx.lineWidth = w * 0.7;
      bx.beginPath(); bx.moveTo(x, 0); bx.lineTo(x + (rnd() - 0.5) * 16, S); bx.stroke();
    }
    TEX.wood = { map: texFromCanvas(c, true), bumpMap: texFromCanvas(b, false), tile: 4.0 };
  }

  // 5) 천장 흰 텍스 패널 (흡음공 + 이음매) — 4 studs (2×2 패널)
  {
    const S = 512, T = S / 2;
    const c = mkCanvas(S);
    const cx = c.getContext('2d');
    cx.fillStyle = '#f1f0ec'; cx.fillRect(0, 0, S, S);
    const rnd = mulberry32(818);
    // 미세한 흡음공 무늬
    for (let y = 6; y < S; y += 13) {
      for (let x = 6; x < S; x += 13) {
        if (rnd() > 0.35) continue;
        cx.fillStyle = 'rgba(105,103,96,0.30)';
        cx.fillRect(x + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 3, 2 + rnd() * 2, 1.5);
      }
    }
    // 패널 이음매
    cx.strokeStyle = 'rgba(120,118,110,0.75)'; cx.lineWidth = 5;
    for (let i = 0; i <= 2; i++) {
      cx.beginPath(); cx.moveTo(i * T, 0); cx.lineTo(i * T, S); cx.stroke();
      cx.beginPath(); cx.moveTo(0, i * T); cx.lineTo(S, i * T); cx.stroke();
    }
    cx.strokeStyle = 'rgba(255,255,255,0.55)'; cx.lineWidth = 1.5;
    for (let i = 0; i <= 2; i++) {
      cx.beginPath(); cx.moveTo(i * T + 3, 0); cx.lineTo(i * T + 3, S); cx.stroke();
      cx.beginPath(); cx.moveTo(0, i * T + 3); cx.lineTo(S, i * T + 3); cx.stroke();
    }
    TEX.ceiling = { map: texFromCanvas(c, true), tile: 4.0 };
  }

  // 6) 창밖 어두운 밤 (도시 불빛 보케) — emissive 성
  {
    const S = 512;
    const c = mkCanvas(S);
    const cx = c.getContext('2d');
    const g = cx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#070b14');
    g.addColorStop(0.45, '#101a2b');
    g.addColorStop(0.78, '#1b2a42');
    g.addColorStop(1.0, '#0d121c');
    cx.fillStyle = g; cx.fillRect(0, 0, S, S);
    const rnd = mulberry32(2030);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S, y = S * 0.55 + rnd() * S * 0.42;
      const r = 2 + rnd() * 7;
      const warm = rnd() > 0.35;
      const rg = cx.createRadialGradient(x, y, 0, x, y, r * 2.4);
      rg.addColorStop(0, warm ? 'rgba(255,205,130,0.75)' : 'rgba(180,220,255,0.6)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = rg;
      cx.beginPath(); cx.arc(x, y, r * 2.4, 0, Math.PI * 2); cx.fill();
    }
    TEX.night = texFromCanvas(c, true);
  }

  // 7) 부드러운 원형 글로우 / 접촉 그림자 디스크
  {
    const S = 128;
    const c = mkCanvas(S);
    const cx = c.getContext('2d');
    const g = cx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, S, S);
    TEX.glow = texFromCanvas(c, true);

    const d = mkCanvas(S);
    const dx = d.getContext('2d');
    const dg = dx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    dg.addColorStop(0, 'rgba(0,0,0,0.92)');
    dg.addColorStop(0.42, 'rgba(0,0,0,0.62)');
    dg.addColorStop(0.78, 'rgba(0,0,0,0.16)');
    dg.addColorStop(1, 'rgba(0,0,0,0)');
    dx.fillStyle = dg; dx.fillRect(0, 0, S, S);
    TEX.ao = texFromCanvas(d, true);
  }
  return TEX;
}

// ── 월드 좌표 기준 UV 스케일 (박스 6면 각각 크기에 맞춰 텍스처 반복) ──
function boxGeoWorldUV(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // BoxGeometry 면 순서: +x, -x, +y, -y, +z, -z (면당 정점 4개)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const du = dims[f][0] / tile, dv = dims[f][1] / tile;
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      if (idx >= uv.count) break;
      uv.setXY(idx, uv.getX(idx) * du, uv.getY(idx) * dv);
    }
  }
  uv.needsUpdate = true;
  return g;
}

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
  return new THREE.Color('#' + hex);
}

function num(el) { return parseFloat((el && el.textContent) || '0'); }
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
      for (const p of child.children) props[p.getAttribute('name')] = p;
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

// ── 재질 분류 매핑 ────────────────────────────────────────────
const MAT_IDS = {
  PLASTIC: 256, SMOOTH: 272, NEON: 288, WOOD: 512, WOODPLANKS: 528, MARBLE: 784, SLATE: 800,
  CONCRETE: 816, GRANITE: 832, BRICK: 848, PEBBLE: 864, COBBLE: 880,
  CORRODED: 1040, DIAMOND: 1056, FOIL: 1072, METAL: 1088,
  GRASS: 1280, SAND: 1296, FABRIC: 1312, LEATHER: 1344, GLASS: 1568, FORCEFIELD: 1584, AIR: 1792,
};
const NIGHT_SKY_RGB = 0x152030;

function isNearRGB(uint, rgb, tol = 18) {
  const r = (uint >> 16) & 0xFF, g = (uint >> 8) & 0xFF, b = uint & 0xFF;
  const tr = (rgb >> 16) & 0xFF, tg = (rgb >> 8) & 0xFF, tb = rgb & 0xFF;
  return Math.abs(r - tr) <= tol && Math.abs(g - tg) <= tol && Math.abs(b - tb) <= tol;
}

// ── 메인 로더 ─────────────────────────────────────────────────
export async function loadPlaceScene(url, hooks = {}) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('rbxlx fetch 실패: ' + resp.status);
  const xmlText = await resp.text();
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('rbxlx XML 파싱 에러');

  const T = buildTextures();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0f17);

  const root = doc.documentElement;
  const info = { parts: 0, surfaceGuis: 0, labels: 0, skippedInvisible: 0, names: {}, partsByName: {}, partsByPath: {}, balls: [], aoDiscs: [], leds: [], floorParts: [] };
  const matCache = new Map();
  let total = 0;
  function progress() {
    total++;
    if (total % 150 === 0 && hooks.onProgress) hooks.onProgress(total);
  }

  function getMaterial(colorHex, colorUint, materialId, transparency) {
    const key = [colorUint, materialId, transparency.toFixed(3)].join('|');
    if (matCache.has(key)) return matCache.get(key);
    const col = colorFromUint(colorUint);
    let mat;
    const transparent = transparency > 0.001;
    const opacity = 1 - transparency;

    if (materialId === MAT_IDS.BRICK) {
      mat = new THREE.MeshStandardMaterial({
        color: col, map: T.brick.map, bumpMap: T.brick.bumpMap, bumpScale: 1.6,
        roughness: 0.9, metalness: 0.0, transparent, opacity,
      });
      mat.userData.uvTile = T.brick.tile;
    } else if (materialId === MAT_IDS.MARBLE) {
      mat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, map: T.marble.map, roughnessMap: T.marble.roughnessMap, bumpMap: T.marble.bumpMap, bumpScale: 0.35,
        roughness: 0.26, metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.10,
        envMapIntensity: 0.8, transparent, opacity,
      });
      mat.userData.uvTile = T.marble.tile;
    } else if (materialId === MAT_IDS.FABRIC) {
      const r = col.r, g = col.g, b = col.b;
      const bluish = b > r * 1.35 && b > g * 1.1;
      if (bluish) {
        mat = new THREE.MeshPhysicalMaterial({
          color: col, map: T.cloth.map, bumpMap: T.cloth.bumpMap, bumpScale: 0.9,
          roughness: 0.82, metalness: 0.0,
          sheen: 0.85, sheenRoughness: 0.55, sheenColor: new THREE.Color().setRGB(r * 0.45 + 0.25, g * 0.45 + 0.32, b * 0.45 + 0.4),
          envMapIntensity: 0.7, transparent, opacity,
        });
        mat.userData.uvTile = T.cloth.tile;
      } else {
        mat = new THREE.MeshPhysicalMaterial({
          color: col, map: T.wood.map, bumpMap: T.wood.bumpMap, bumpScale: 0.5,
          roughness: 0.92, metalness: 0.0, sheen: 0.5, sheenRoughness: 0.7,
          sheenColor: new THREE.Color(0.92, 0.88, 0.78), envMapIntensity: 0.5, transparent, opacity,
        });
        mat.userData.uvTile = T.wood.tile;
      }
    } else if (materialId === MAT_IDS.WOOD || materialId === MAT_IDS.WOODPLANKS) {
      mat = new THREE.MeshPhysicalMaterial({
        color: col, map: T.wood.map, bumpMap: T.wood.bumpMap, bumpScale: 0.8,
        roughness: 0.56, metalness: 0.0, clearcoat: 0.18, clearcoatRoughness: 0.4,
        envMapIntensity: 0.7, transparent, opacity,
      });
      mat.userData.uvTile = T.wood.tile;
    } else if (materialId === MAT_IDS.CONCRETE) {
      const isCeiling = col.getHSL({}).l > 0.82;
      if (isCeiling) {
        mat = new THREE.MeshStandardMaterial({
          color: col, map: T.ceiling.map, roughness: 0.94, metalness: 0.0, transparent, opacity,
        });
        mat.userData.uvTile = T.ceiling.tile;
      } else {
        mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.92, metalness: 0.0, transparent, opacity });
      }
    } else if (materialId === MAT_IDS.METAL || materialId === MAT_IDS.CORRODED || materialId === MAT_IDS.DIAMOND || materialId === MAT_IDS.FOIL) {
      mat = new THREE.MeshStandardMaterial({
        color: col, roughness: 0.24, metalness: 0.92, envMapIntensity: 1.35, transparent, opacity,
      });
    } else if (materialId === MAT_IDS.GLASS) {
      mat = new THREE.MeshPhysicalMaterial({
        color: col, roughness: 0.04, metalness: 0.0, transparent: true, opacity: Math.max(0.12, opacity * 0.42),
        depthWrite: false, envMapIntensity: 1.25, clearcoat: 1.0, clearcoatRoughness: 0.04,
        specularIntensity: 1.0, side: THREE.DoubleSide,
      });
    } else if (materialId === MAT_IDS.NEON) {
      mat = new THREE.MeshStandardMaterial({
        color: col, emissive: col.clone(), emissiveIntensity: 2.3,
        roughness: 0.35, metalness: 0.0, transparent, opacity,
      });
    } else if (materialId === MAT_IDS.LEATHER) {
      mat = new THREE.MeshPhysicalMaterial({
        color: col, roughness: 0.55, metalness: 0.02, clearcoat: 0.25, clearcoatRoughness: 0.45,
        envMapIntensity: 0.8, transparent, opacity,
      });
    } else {
      // SmoothPlastic / Plastic / 기타 — 새틴 플라스틱
      mat = new THREE.MeshPhysicalMaterial({
        color: col, roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.25,
        envMapIntensity: 0.5, transparent, opacity,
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
    mesh.name = partName + ':SG';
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
        info.partsByPath[curPath] = rec;
        if (transparency < 0.995) {
          const colorUint = props.Color3uint8 ? parseInt(props.Color3uint8.textContent, 10) : 0xffcccccc;
          const materialId = props.Material ? parseInt(props.Material.textContent, 10) : 256;
          const rgb = colorUint & 0xFFFFFF;
          const isNightBacking = isNearRGB(rgb, NIGHT_SKY_RGB, 14);
          const isBall = /^(Ball_|DecoBall_)/.test(name) && shape === 0;
          const isFloor = name === 'Floor' || name.startsWith('FloorGrout');
          const isCeilOrWall = /^(Ceiling|Wall_|Pillar_|Boundary_)/.test(name) || isFloor;
          let mesh;
          if (isNightBacking) {
            // 창밖 어두운 밤 (도시 불빛 보케)
            const mat = new THREE.MeshBasicMaterial({ map: T.night, toneMapped: true });
            mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat);
            mesh.castShadow = false;
            mesh.receiveShadow = false;
          } else if (isBall) {
            const mat = new THREE.MeshPhysicalMaterial({
              color: fromUintRGB(rgb), roughness: 0.05, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03,
              envMapIntensity: 1.6, reflectivity: 1.0,
            });
            mesh = new THREE.Mesh(new THREE.SphereGeometry(size[0] * 0.5, 36, 24), mat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            // 천 위 접촉 AO 디스크 (v14: 공 직경 0.32 studs 에 맞춰 축소)
            const aoMat = new THREE.MeshBasicMaterial({ map: T.ao, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: true });
            const aoSize = Math.max(0.5, size[0] * 1.85);
            const ao = new THREE.Mesh(new THREE.PlaneGeometry(aoSize, aoSize), aoMat);
            ao.rotation.x = -Math.PI / 2;
            ao.position.set(posEl.X, posEl.Y - size[0] * 0.5 + 0.003, posEl.Z);
            ao.renderOrder = 1;
            ao.name = curPath + ':AO';
            scene.add(ao);
            info.balls.push({ x: posEl.X, y: posEl.Y, z: posEl.Z, color: rgb, path: curPath });
            if (!info.aoDiscs) info.aoDiscs = [];
            info.aoDiscs.push({ mesh: ao, path: curPath });
          } else {
            let geo;
            if (shape === 0) {
              geo = new THREE.SphereGeometry(size[0] * 0.5, 28, 20);
            } else if (shape === 2) {
              geo = new THREE.CylinderGeometry(size[2] * 0.5, size[2] * 0.5, size[0], 26);
              geo.rotateZ(-Math.PI / 2);
            } else {
              const matTmp = getMaterial(colorUint, colorUint, materialId, transparency);
              const tile = matTmp.userData && matTmp.userData.uvTile;
              geo = tile ? boxGeoWorldUV(size[0], size[1], size[2], tile) : new THREE.BoxGeometry(size[0], size[1], size[2]);
            }
            const mat = getMaterial(colorUint, colorUint, materialId, transparency);
            mesh = new THREE.Mesh(geo, mat);
            mesh.castShadow = !isCeilOrWall && transparency < 0.5 && materialId !== MAT_IDS.NEON && materialId !== MAT_IDS.GLASS;
            mesh.receiveShadow = transparency < 0.5;
            // 바닥 파트 추적 (반사 오버레이용)
            if (isFloor) info.floorParts.push(mesh);
            // LED 발광 줄: 은은한 글로우 헤일로 + 추적
            if (materialId === MAT_IDS.NEON && size[0] >= 3.0 && name.startsWith('CeilingLED')) {
              const glowMat = new THREE.MeshBasicMaterial({
                map: T.glow, transparent: true, opacity: 0.42, depthWrite: false,
                blending: THREE.AdditiveBlending, toneMapped: true, color: 0xdfeeff,
              });
              const glow = new THREE.Mesh(new THREE.PlaneGeometry(size[0] * 1.55, 2.3), glowMat);
              glow.rotation.x = -Math.PI / 2;
              glow.position.set(posEl.X, posEl.Y - 0.16, posEl.Z);
              glow.renderOrder = 1;
              scene.add(glow);
              info.leds.push(glow);
            }
          }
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
        for (const sg of sgs) addSurfaceGui(m, size, sg, curPath);
      }
    }
    finishChildren(item, curPath);
  }

  function finishChildren(item, curPath) {
    for (const child of item.children) {
      if (child.tagName === 'Item') walk(child, curPath);
    }
  }

  function fromUintRGB(rgb) {
    return new THREE.Color('#' + rgb.toString(16).padStart(6, '0'));
  }

  for (const top of root.children) {
    if (top.tagName === 'Item' && top.getAttribute('class') === 'Workspace') {
      walk(top, '');
    }
  }

  // ── 조명 ──────────────────────────────────────────────────
  // 실내 형광등 느낌: 위에서 내려오는 키 라이트(그림자) + 부드러운 스카이 필 + 따뜻한 필.
  const hemi = new THREE.HemisphereLight(0xfff8ef, 0xa99a80, 0.08);
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0xffffff, 0.015));

  const key = new THREE.DirectionalLight(0xfff3e4, 0.86);
  key.position.set(16, 44, 10);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -64; key.shadow.camera.right = 64;
  key.shadow.camera.top = 46; key.shadow.camera.bottom = -46;
  key.shadow.camera.near = 2; key.shadow.camera.far = 110;
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.06;
  scene.add(key, key.target);

  // 벽 4면을 고르게 밝히는 형광등 확산광 (그림자 없음)
  const fillN = new THREE.DirectionalLight(0xfff4e6, 0.46); // 남쪽에서 북쪽 벽으로
  fillN.position.set(0, 24, 70);
  scene.add(fillN);
  const fillE = new THREE.DirectionalLight(0xfff1de, 0.50); // 서쪽에서 동쪽(황토 창가 벽)으로
  fillE.position.set(-70, 22, 0);
  scene.add(fillE);
  const fillW = new THREE.DirectionalLight(0xfff2e2, 0.46); // 동쪽에서 서쪽(카운터 벽)으로
  fillW.position.set(70, 22, 0);
  scene.add(fillW);
  const fillS = new THREE.DirectionalLight(0xdde8ff, 0.40); // 북쪽에서 남쪽 벽으로
  fillS.position.set(0, 22, -70);
  scene.add(fillS);
  // 천장 반사광(아래→위): 흰 천장 텍스와 테이블 하부를 밝혀 실내 반사광 느낌
  const bounce = new THREE.DirectionalLight(0xfff8ee, 1.10);
  bounce.position.set(0, -30, 0);
  bounce.target.position.set(0, 10, 0);
  scene.add(bounce, bounce.target);

  // 앰버 펜던트 포인트라이트 (따뜻한 포인트)
  for (const rec of Object.values(info.partsByPath)) {
    if (/\/Hall\/Pendant_Bulb_/.test(rec.path)) {
      const pl = new THREE.PointLight(0xffb45a, 34, 24, 2);
      pl.position.copy(rec.pos);
      scene.add(pl);
    }
  }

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

// ── PMREM 실내 환경맵 (대리석·공·금속 반사용) ─────────────────
export function buildIndoorEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  // 밝은 실내 박스
  const roomGeo = new THREE.BoxGeometry(60, 30, 60);
  const roomMat = new THREE.MeshBasicMaterial({ color: 0x5f5b54, side: THREE.BackSide });
  env.add(new THREE.Mesh(roomGeo, roomMat));
  // 천장 (밝은 흰색) + LED 줄들
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), new THREE.MeshBasicMaterial({ color: 0xcfc9bd }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 14.5;
  env.add(ceil);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.1), ledMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(i * 11, 14.3, j * 11);
      env.add(strip);
    }
  }
  // 따뜻한 포인트 (앰버 펜던트)
  for (const [x, z] of [[-18, -16], [16, 12]]) {
    const warm = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb45a }));
    warm.position.set(x, 10, z);
    env.add(warm);
  }
  // 바닥 (베이지 반사)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), new THREE.MeshBasicMaterial({ color: 0x665f52 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -14.5;
  env.add(floor);
  // 파란 포인트 (당구대 천)
  for (const [x, z] of [[-6, 2], [6, -6], [2, 8]]) {
    const blue = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.5), new THREE.MeshBasicMaterial({ color: 0x2a5fc0 }));
    blue.rotation.x = -Math.PI / 2; blue.position.set(x, -12, z);
    env.add(blue);
  }
  const rt = pmrem.fromScene(env, 0.04);
  pmrem.dispose();
  roomGeo.dispose(); roomMat.dispose();
  return rt.texture;
}
