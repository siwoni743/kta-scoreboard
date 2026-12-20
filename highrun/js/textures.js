// ────────────────────────────────────────────────────────────────
// 절차적 캔버스 텍스처 (외부 이미지 의존성 없음)
// ────────────────────────────────────────────────────────────────
import * as THREE from '../vendor/three.module.min.js?v=3';
import { BALL_COLORS } from './config.js?v=3';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTex(canvas, { repeat = [1, 1], srgb = true, aniso = 8, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (wrap) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// ── 나무결 ─────────────────────────────────────────────────────
export function woodCanvas({ base = '#7a4a20', dark = '#3d220c', light = '#a06a34', seed = 7, planks = 0 } = {}) {
  const W = 512, H = 512;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const rnd = mulberry32(seed);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // 넓은 색조 밴드 (세로결)
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, w = 3 + rnd() * 22;
    g.globalAlpha = 0.05 + rnd() * 0.09;
    g.fillStyle = rnd() < 0.5 ? dark : light;
    const wob = 4 + rnd() * 10, fr = 0.006 + rnd() * 0.012, ph = rnd() * 6.28;
    g.beginPath();
    for (let y = 0; y <= H; y += 12) {
      const xx = x + Math.sin(y * fr + ph) * wob;
      if (y === 0) g.moveTo(xx, y); else g.lineTo(xx, y);
    }
    for (let y = H; y >= 0; y -= 12) {
      const xx = x + w + Math.sin(y * fr + ph) * wob;
      g.lineTo(xx, y);
    }
    g.closePath(); g.fill();
  }
  // 가는 결선
  for (let i = 0; i < 650; i++) {
    const x = rnd() * W, y0 = rnd() * H, len = 30 + rnd() * 170;
    g.globalAlpha = 0.05 + rnd() * 0.12;
    g.strokeStyle = rnd() < 0.62 ? dark : light;
    g.lineWidth = 0.6 + rnd() * 1.3;
    g.beginPath();
    g.moveTo(x, y0);
    g.bezierCurveTo(x + (rnd() - 0.5) * 8, y0 + len * 0.33, x + (rnd() - 0.5) * 8, y0 + len * 0.66, x + (rnd() - 0.5) * 6, y0 + len);
    g.stroke();
  }
  // 옹이
  for (let i = 0; i < 2; i++) {
    const kx = rnd() * W, ky = rnd() * H;
    for (let r = 26; r > 2; r -= 4) {
      g.globalAlpha = 0.12;
      g.strokeStyle = dark; g.lineWidth = 1.4;
      g.beginPath(); g.ellipse(kx, ky, r * 0.5, r, 0.3, 0, 6.28); g.stroke();
    }
  }
  // 세로 판재 이음선
  if (planks > 0) {
    g.globalAlpha = 0.55; g.strokeStyle = dark; g.lineWidth = 3;
    for (let i = 1; i < planks; i++) {
      const x = (W / planks) * i;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    // 판재별 밝기 미세 차이
    for (let i = 0; i < planks; i++) {
      g.globalAlpha = 0.05 + rnd() * 0.07;
      g.fillStyle = rnd() < 0.5 ? '#000' : '#fff';
      g.fillRect((W / planks) * i, 0, W / planks, H);
    }
  }
  g.globalAlpha = 1;
  return c;
}

// ── 바닥 타일 (한 캔버스에 4×4 타일) ────────────────────────────
export function tileCanvas() {
  const S = 512, n = 4, ts = S / n;
  const c = makeCanvas(S, S), g = c.getContext('2d');
  const rnd = mulberry32(42);
  g.fillStyle = '#8f8371'; g.fillRect(0, 0, S, S); // 줄눈 색
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const v = 196 + Math.floor(rnd() * 22);
      const warm = 8 + Math.floor(rnd() * 8);
      g.fillStyle = `rgb(${v + warm},${v - 4},${v - 24})`;
      g.fillRect(i * ts + 2, j * ts + 2, ts - 4, ts - 4);
      // 타일 내부 미세 무늬
      for (let k = 0; k < 26; k++) {
        g.globalAlpha = 0.04 + rnd() * 0.05;
        g.fillStyle = rnd() < 0.5 ? '#ffffff' : '#6b6254';
        const rx = i * ts + 3 + rnd() * (ts - 10), ry = j * ts + 3 + rnd() * (ts - 10);
        g.fillRect(rx, ry, 2 + rnd() * 16, 1 + rnd() * 2);
      }
      g.globalAlpha = 1;
      // 하이라이트 베벨
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(i * ts + 3, j * ts + 3, ts - 6, 2);
      g.fillStyle = 'rgba(0,0,0,0.10)';
      g.fillRect(i * ts + 3, j * ts + ts - 5, ts - 6, 2);
    }
  }
  return c;
}

// ── 벽지 (따뜻한 베이지 플라스터) ───────────────────────────────
export function wallCanvas() {
  const S = 512;
  const c = makeCanvas(S, S), g = c.getContext('2d');
  const rnd = mulberry32(99);
  g.fillStyle = '#d9c7a9'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) {
    g.globalAlpha = 0.025 + rnd() * 0.035;
    g.fillStyle = rnd() < 0.5 ? '#fff3dd' : '#8f7a5a';
    g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  // 아주 옅은 세로 벽지 줄무늬
  for (let x = 0; x < S; x += 32) {
    g.globalAlpha = 0.035; g.fillStyle = '#fff2dc';
    g.fillRect(x, 0, 14, S);
  }
  g.globalAlpha = 1;
  return c;
}

// ── 당구대 천 (패브릭 노이즈) ────────────────────────────────────
export function clothCanvas() {
  const S = 256;
  const c = makeCanvas(S, S), g = c.getContext('2d');
  const rnd = mulberry32(5);
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      let n = 208 + Math.floor(rnd() * 34);
      if (x % 2 === 0) n -= 6;
      if (y % 2 === 0) n -= 4;
      d[i] = d[i + 1] = d[i + 2] = n; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ── 카본 트윌 위브 ───────────────────────────────────────────────
export function carbonCanvas() {
  const S = 128;
  const c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#191b20'; g.fillRect(0, 0, S, S);
  const cell = 8;
  for (let y = 0; y < S; y += cell) {
    for (let x = 0; x < S; x += cell) {
      const on = ((x / cell) + (y / cell)) % 4 < 2;
      const gr = g.createLinearGradient(x, y, x + cell, y + cell);
      if (on) { gr.addColorStop(0, '#3a3f4a'); gr.addColorStop(0.5, '#22252c'); gr.addColorStop(1, '#31353e'); }
      else { gr.addColorStop(0, '#16181d'); gr.addColorStop(0.5, '#2c3038'); gr.addColorStop(1, '#111317'); }
      g.fillStyle = gr; g.fillRect(x, y, cell, cell);
    }
  }
  return c;
}

// ── 금연 표지판 ─────────────────────────────────────────────────
export function noSmokingCanvas() {
  const W = 300, H = 400;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c62828'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  // 금연 원 + 사선
  const cx = W / 2, cy = 150, R = 88;
  g.strokeStyle = '#d32f2f'; g.lineWidth = 16;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  // 담배
  g.save(); g.translate(cx, cy);
  g.fillStyle = '#f2f2f2'; g.strokeStyle = '#555'; g.lineWidth = 2;
  g.fillRect(-48, -8, 78, 16); g.strokeRect(-48, -8, 78, 16);
  g.fillStyle = '#e08a2e'; g.fillRect(22, -8, 16, 16);
  g.fillStyle = '#9e9e9e'; g.fillRect(-58, -8, 10, 16);
  g.strokeStyle = '#d32f2f'; g.lineWidth = 14;
  g.beginPath(); g.moveTo(-62, 62); g.lineTo(62, -62); g.stroke();
  g.restore();
  g.fillStyle = '#1b1b1b'; g.textAlign = 'center';
  g.font = 'bold 74px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillText('금 연', W / 2, 300);
  g.font = 'bold 27px Arial,sans-serif';
  g.fillStyle = '#c62828';
  g.fillText('NO SMOKING', W / 2, 340);
  g.font = '16px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillStyle = '#555';
  g.fillText('흡연 시 과태료 10만원', W / 2, 372);
  return c;
}

// ── 시계 ────────────────────────────────────────────────────────
export function clockCanvas() {
  const S = 256;
  const c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#f8f4ea'; g.beginPath(); g.arc(S / 2, S / 2, 122, 0, 6.28); g.fill();
  g.strokeStyle = '#2a211a'; g.lineWidth = 10; g.stroke();
  g.strokeStyle = '#2a211a';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0;
    g.lineWidth = big ? 5 : 2;
    g.beginPath();
    g.moveTo(S / 2 + Math.cos(a) * (big ? 96 : 103), S / 2 + Math.sin(a) * (big ? 96 : 103));
    g.lineTo(S / 2 + Math.cos(a) * 112, S / 2 + Math.sin(a) * 112);
    g.stroke();
  }
  g.fillStyle = '#2a211a'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('12', S / 2, 44); g.fillText('3', S - 42, S / 2); g.fillText('6', S / 2, S - 42); g.fillText('9', 42, S / 2);
  const now = new Date();
  const h = now.getHours() % 12 + now.getMinutes() / 60;
  const m = now.getMinutes() + now.getSeconds() / 60;
  const s = now.getSeconds();
  const hand = (ang, len, w, col) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + Math.sin(ang) * len, S / 2 - Math.cos(ang) * len); g.stroke();
  };
  hand((h / 12) * 6.283, 62, 9, '#222');
  hand((m / 60) * 6.283, 90, 6, '#222');
  hand((s / 60) * 6.283, 98, 2.5, '#c62828');
  g.fillStyle = '#2a211a'; g.beginPath(); g.arc(S / 2, S / 2, 8, 0, 6.28); g.fill();
  return c;
}

// ── 비상구 표시등 ────────────────────────────────────────────────
export function exitCanvas() {
  const W = 256, H = 96;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#0d7a3a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#eafff0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 40px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillText('비상구 EXIT', W / 2, H / 2 + 2);
  return c;
}

// ── 오픈 영업중 도어 사인 ────────────────────────────────────────
export function openSignCanvas() {
  const W = 256, H = 128;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#101418'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e6c15a'; g.lineWidth = 5; g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = '#ffe9a8'; g.textAlign = 'center';
  g.font = 'bold 46px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillText('OPEN', W / 2, 56);
  g.font = 'bold 30px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillStyle = '#ffffff';
  g.fillText('영업중', W / 2, 100);
  return c;
}

// ── 벽면 포스터 ─────────────────────────────────────────────────
export function posterCanvas() {
  const W = 360, H = 512;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#102b4e'); gr.addColorStop(1, '#071324');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8c268'; g.lineWidth = 5; g.strokeRect(10, 10, W - 20, H - 20);
  // 공 그림
  const balls = [['#f4f4f0', 110, 300, 46], ['#f2c21a', 230, 250, 46], ['#c82020', 250, 350, 40]];
  for (const [col, x, y, r] of balls) {
    const rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.25, col); rg.addColorStop(1, '#00000055');
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill();
    g.fillStyle = rg; g.globalAlpha = 0.55; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill(); g.globalAlpha = 1;
  }
  // 큐대 사선
  g.strokeStyle = '#d9ae69'; g.lineWidth = 7; g.beginPath(); g.moveTo(58, 440); g.lineTo(190, 210); g.stroke();
  g.fillStyle = '#e8c268'; g.textAlign = 'center';
  g.font = '900 64px Arial Black,Arial,sans-serif';
  g.fillText('HIGH RUN', W / 2, 100);
  g.font = 'bold 26px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillStyle = '#cfe4ff';
  g.fillText('3 CUSHION · 4 BALL · 8 BALL', W / 2, 142);
  g.font = 'bold 22px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  g.fillStyle = '#ffffff';
  g.fillText('하이런 당구클럽', W / 2, 470);
  return c;
}

// ── 상단 디지털 점수판 (canvas는 world에서 계속 갱신) ─────────────
export function makeScoreboard() {
  const W = 640, H = 360;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  function draw(data) {
    // data: { modeName, sub, practice, p1, p2, turn, maxScore, level, coins, status }
    g.fillStyle = '#070b12'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#1d334f'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#39c6ff'; g.font = 'bold 34px Arial,sans-serif';
    g.fillText('HIGH RUN', W / 2, 46);
    g.fillStyle = '#8ea7c4'; g.font = 'bold 22px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    g.fillText(`${data.modeName} · ${data.practice ? '연습 모드' : '2인 대전'}`, W / 2, 86);

    const drawPlayer = (x, name, score, active, color) => {
      g.fillStyle = active ? '#10263f' : '#0c1624';
      g.strokeStyle = active ? color : '#22364d'; g.lineWidth = active ? 5 : 2;
      roundRect(g, x - 140, 122, 280, 176, 16); g.fill(); g.stroke();
      g.fillStyle = active ? color : '#8194aa'; g.font = 'bold 26px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
      g.fillText(name, x, 154);
      g.fillStyle = active ? '#ffffff' : '#9fb2c8'; g.font = '900 96px Arial Black,Arial,sans-serif';
      g.fillText(String(score), x, 232);
      if (active) { g.fillStyle = color; g.beginPath(); g.arc(x, 286, 9, 0, 6.28); g.fill(); }
    };
    drawPlayer(168, data.practice ? 'MY SCORE' : 'PLAYER 1', data.p1, data.turn === 0, '#38bdf8');
    drawPlayer(472, 'PLAYER 2', data.p2, data.turn === 1 && !data.practice, '#fbbf24');

    g.fillStyle = '#7f93a8'; g.font = 'bold 20px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    g.fillText(`LV.${data.level}   ·   COIN ${data.coins}`, W / 2, 332);
    tex.needsUpdate = true;
  }
  return { canvas: c, ctx: g, texture: tex, draw };
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// ── 공 번호 텍스처 (8볼) ─────────────────────────────────────────
export function ballNumberTexture(num) {
  const W = 256, H = 128;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const stripe = num > 8;
  const col = BALL_COLORS[num] || '#888';
  g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, W, H);
  if (stripe) {
    g.fillStyle = col; g.fillRect(0, 28, W, 72);
  } else {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
  }
  for (const cx of [64, 192]) {
    g.fillStyle = '#fbf8f0'; g.beginPath(); g.arc(cx, 64, 27, 0, 6.28); g.fill();
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 34px Arial,sans-serif';
    g.fillText(String(num), cx, 66);
  }
  return canvasTex(c, { repeat: [1, 1], wrap: false });
}

// ── 캐롬 큐볼(점 있음) 텍스처 ────────────────────────────────────
export function cueBallDotsTexture() {
  const W = 256, H = 128;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#c62828';
  for (const [x, y] of [[44, 40], [110, 86], [170, 34], [224, 92], [140, 20], [60, 108]]) {
    g.beginPath(); g.arc(x, y, 6.5, 0, 6.28); g.fill();
  }
  return canvasTex(c, { repeat: [1, 1] });
}

// ── 환경맵 (반사용 equirect) ─────────────────────────────────────
export function envCanvas() {
  const W = 512, H = 256;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#c9b28c');    // 천장
  gr.addColorStop(0.35, '#b09468');  // 벽 상단
  gr.addColorStop(0.55, '#5d4630');  // 벽 하단
  gr.addColorStop(0.62, '#3a2b1d');  // 바닥
  gr.addColorStop(1, '#1a130d');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // 천장 조명 3개 (밝은 반점)
  for (const x of [140, 256, 372]) {
    const rg = g.createRadialGradient(x, 30, 2, x, 30, 46);
    rg.addColorStop(0, 'rgba(255,250,235,1)');
    rg.addColorStop(0.35, 'rgba(255,240,205,0.75)');
    rg.addColorStop(1, 'rgba(255,240,205,0)');
    g.fillStyle = rg; g.fillRect(x - 60, 0, 120, 100);
  }
  // 오른쪽 창문 빛
  const wg = g.createRadialGradient(470, 120, 4, 470, 120, 70);
  wg.addColorStop(0, 'rgba(225,242,255,1)');
  wg.addColorStop(0.5, 'rgba(160,205,245,0.6)');
  wg.addColorStop(1, 'rgba(160,205,245,0)');
  g.fillStyle = wg; g.fillRect(360, 40, 152, 170);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
