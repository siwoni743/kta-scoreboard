/* =========================================================
   2027 신년 사주 — 10간 물상 골드 라인아트 심볼
   (결과 화면 인라인 SVG · 스토리 카드 Canvas 공용 / viewBox 0 0 100 100)
   ========================================================= */
const SajuSymbols = (() => {
  'use strict';

  // part: { d: path } | { c: [cx, cy, r] }, w: 선 두께(0이면 선 없음), fill: 'solid' | 0~1 투명도
  const P = (d, w, fill) => ({ d, w: w == null ? 2.2 : w, fill: fill == null ? null : fill });
  const C = (cx, cy, r, w, fill) => ({ c: [cx, cy, r], w: w == null ? 2.2 : w, fill: fill == null ? null : fill });

  const r1 = (n) => Math.round(n * 10) / 10;

  function star(cx, cy, s) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? s : s * 0.28;
      pts.push(`${r1(cx + Math.cos(a) * rr)} ${r1(cy + Math.sin(a) * rr)}`);
    }
    return 'M ' + pts.join(' L ') + ' Z';
  }

  function rays(cx, cy, rIn, rOut, n, off) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 / n) * i + (off || 0);
      d += `M ${r1(cx + Math.cos(a) * rIn)} ${r1(cy + Math.sin(a) * rIn)} L ${r1(cx + Math.cos(a) * rOut)} ${r1(cy + Math.sin(a) * rOut)} `;
    }
    return d.trim();
  }

  function drop(x, yTop, h) {
    const rx = h * 0.5;
    const cy = yTop + h * 1.22;
    return `M ${x} ${yTop} C ${r1(x + h * 0.34)} ${r1(yTop + h * 0.38)}, ${r1(x + rx)} ${r1(yTop + h * 0.74)}, ${r1(x + rx)} ${r1(cy - rx)} ` +
      `A ${r1(rx)} ${r1(rx)} 0 1 1 ${r1(x - rx)} ${r1(cy - rx)} ` +
      `C ${r1(x - rx)} ${r1(yTop + h * 0.74)}, ${r1(x - h * 0.34)} ${r1(yTop + h * 0.38)}, ${x} ${yTop} Z`;
  }

  const LIST = [
    /* 0 甲 — 봄날의 큰 나무 */
    {
      stem: 0, hanja: '甲', name: '큰나무', el: '목',
      parts: [
        // 기둥과 뿌리
        P('M50 89 C50 78 49 66 50 50', 2.8),
        P('M50 89 C44 88 40 85 35 88', 2.0),
        P('M50 89 C56 88 60 85 65 88', 2.0),
        P('M50 68 C45 66 41 62 37 57', 1.8),
        P('M50 61 C55 59 59 55 63 50', 1.8),
        // 둥근 수관(잎)
        P('M50 10 C36 10 26 19 25 30 C15 34 13 46 21 52 C25 55 31 56 35 54', 2.4),
        P('M50 10 C64 10 74 19 75 30 C85 34 87 46 79 52 C75 55 69 56 65 54', 2.4),
        P('M35 54 C41 57 59 57 65 54', 2.4),
        // 잎결
        P('M50 18 C58 18 64 23 65 31', 1.6),
        P('M50 18 C42 18 36 23 35 31', 1.6),
        P('M50 26 V45', 1.4),
      ]
    },
    /* 1 乙 — 유연한 꽃과 덩굴 */
    {
      stem: 1, hanja: '乙', name: '꽃과 덩굴', el: '목',
      parts: [
        // 덩굴 줄기
        P('M24 88 C42 84 30 70 44 62 C58 54 42 42 54 34 C60 30 64 26 66 22', 2.4),
        // 잎
        P('M40 72 C48 71 53 66 52 59 C45 61 39 66 40 72 Z', 1.8, 0.16),
        P('M54 50 C62 51 68 47 69 41 C62 40 56 44 54 50 Z', 1.8, 0.16),
        P('M30 84 C22 83 17 78 16 71 C23 72 29 77 30 84 Z', 1.8, 0.16),
        P('M48 30 C42 30 37 34 36 40 C42 40 47 36 48 30 Z', 1.6, 0.16),
        // 덩굴 덜렁이
        P('M46 56 C54 58 58 64 54 68 C51 70 48 68 49 65', 1.5),
        // 꽃 (다섯 송이 꽃잎 + 꽃술)
        C(68, 22, 4.4, 1.8, 0.3),
        C(68, 12.5, 5.8, 1.8, 0.12),
        C(77, 19, 5.8, 1.8, 0.12),
        C(73.5, 29.5, 5.8, 1.8, 0.12),
        C(62.5, 29.5, 5.8, 1.8, 0.12),
        C(59, 19, 5.8, 1.8, 0.12),
        P(star(84, 14, 5.5), 0, 'solid'),
        P(star(18, 30, 3.6), 0, 'solid'),
      ]
    },
    /* 2 丙 — 한낮의 태양 */
    {
      stem: 2, hanja: '丙', name: '태양', el: '화',
      parts: [
        C(50, 50, 19, 2.6, 0.16),
        P(rays(50, 50, 28, 38, 12, -Math.PI / 2), 2.5),
        P(rays(50, 50, 29.5, 35, 12, -Math.PI / 2 + Math.PI / 12), 1.6),
        P('M41 45 C45 38 54 37 59 43', 2.0),
        P('M43 55 C47 59 53 59 57 55', 1.4),
        P(star(82, 16, 6.5), 0, 'solid'),
        P(star(18, 82, 5), 0, 'solid'),
      ]
    },
    /* 3 丁 — 어둠을 밝히는 촛불 */
    {
      stem: 3, hanja: '丁', name: '촛불', el: '화',
      parts: [
        P('M50 12 C57 23 63 30 61 40 C59 48 54 53 50 53 C46 53 41 48 39 40 C37 30 43 23 50 12 Z', 2.5, 0.15),
        P('M50 29 C54 35 56 39 55 44 C54 48 51 50 50 50 C49 50 46 48 45 44 C44 39 46 35 50 29 Z', 1.8, 0.25),
        P('M50 53 V59', 1.8),
        P('M38 59 V86 C38 88 40 90 42 90 H58 C60 90 62 88 62 86 V59', 2.4),
        P('M38 59 C43 63 57 63 62 59', 2.2),
        P('M38 59 C36 64 38 69 42 68 C43 66 43 64 42 61', 1.8),
        P('M62 59 C64 62 63 66 60 66', 1.5),
        P('M29 32 C23 39 23 48 29 55', 1.8),
        P('M71 32 C77 39 77 48 71 55', 1.8),
        P('M22 23 C13 33 13 47 20 57', 1.4),
        P('M78 23 C87 33 87 47 80 57', 1.4),
        P(star(76, 20, 5), 0, 'solid'),
      ]
    },
    /* 4 戊 — 흔들림 없는 큰 산 */
    {
      stem: 4, hanja: '戊', name: '큰 산', el: '토',
      parts: [
        P('M10 81 L38 30 L54 56 L63 42 L90 81 Z', 2.5, 0.13),
        P('M38 30 L45 43', 1.7),
        P('M54 56 L49 64', 1.7),
        P('M63 42 L69 51', 1.7),
        C(76, 22, 8, 2.2, 0.25),
        P('M12 89 C34 85 66 85 88 89', 1.8),
        P('M12 24 C11 20 15 17 19 19 C21 14 28 14 30 19 C35 18 37 22 34 25 Z', 1.5, 0.1),
      ]
    },
    /* 5 己 — 생명을 키우는 논밭 */
    {
      stem: 5, hanja: '己', name: '들판', el: '토',
      parts: [
        C(50, 26, 10, 2.4, 0.2),
        P(rays(50, 26, 15, 21, 8, -Math.PI / 2 + Math.PI / 8), 1.8),
        P('M10 48 C30 42 70 42 90 48', 2.4),
        P('M12 62 C32 56 68 56 88 62', 2.0),
        P('M12 76 C32 70 68 70 88 76', 2.0),
        P('M14 88 C34 83 66 83 86 88', 1.6),
        // 새싹들
        P('M30 62 V51', 2.0),
        P('M30 54 C25 53 22 49 23 45 C27 46 30 50 30 54 Z', 1.7, 0.16),
        P('M30 54 C35 53 38 49 37 45 C33 46 30 50 30 54 Z', 1.7, 0.16),
        P('M70 62 V49', 2.0),
        P('M70 52 C65 51 62 47 63 43 C67 44 70 48 70 52 Z', 1.7, 0.16),
        P('M70 52 C75 51 78 47 77 43 C73 44 70 48 70 52 Z', 1.7, 0.16),
        P('M50 76 V67', 1.8),
        P('M50 69 C46 68 44 65 45 62 C48 63 50 66 50 69 Z', 1.5, 0.16),
        P('M50 69 C54 68 56 65 55 62 C52 63 50 66 50 69 Z', 1.5, 0.16),
      ]
    },
    /* 6 庚 — 단단한 명검 */
    {
      stem: 6, hanja: '庚', name: '강철검', el: '금',
      parts: [
        P('M50 8 L58 19 V60 H42 V19 Z', 2.5, 0.14),
        P('M50 21 V55', 1.6),
        P('M30 63 C29 60 31 60 33 60 H67 C69 60 71 60 70 63 C70 66 69 66 67 66 H33 C31 66 30 66 30 63 Z', 2.2, 0.2),
        P('M46 66 V81 M54 66 V81', 2.2),
        P('M46 72 H54 M46 76.5 H54', 1.5),
        C(50, 84, 4.2, 2.0, 0.2),
        P(star(74, 22, 6.5), 0, 'solid'),
        P(star(26, 36, 4), 0, 'solid'),
        P('M64 14 L68 18 M74 10 V4 M64 30 L68 26', 1.4),
      ]
    },
    /* 7 辛 — 빛나는 보석 */
    {
      stem: 7, hanja: '辛', name: '보석', el: '금',
      parts: [
        P('M29 24 H71 L85 43 L50 87 L15 43 Z', 2.5, 0.13),
        P('M15 43 H85', 2.0),
        P('M29 24 L39 43 L50 87', 1.8),
        P('M71 24 L61 43 L50 87', 1.8),
        P('M39 43 H61', 1.4),
        P(star(80, 16, 7), 0, 'solid'),
        P(star(19, 66, 4.5), 0, 'solid'),
        P('M85 31 L91 25 M88 39 L95 37', 1.5),
      ]
    },
    /* 8 壬 — 막힘없는 큰 바다 */
    {
      stem: 8, hanja: '壬', name: '큰바다', el: '수',
      parts: [
        C(67, 25, 9, 2.3, 0.24),
        P('M10 52 C18 44 26 44 34 52 C42 60 50 60 58 52 C66 44 74 44 82 52 C86 56 89 54 90 51', 2.4),
        P('M10 66 C18 58 26 58 34 66 C42 74 50 74 58 66 C66 58 74 58 82 66 C86 70 89 68 90 65', 2.4),
        P('M10 80 C18 72 26 72 34 80 C42 88 50 88 58 80 C66 72 74 72 82 80 C86 84 89 82 90 79', 2.4),
        P('M22 34 C26 30 30 30 34 34 C38 30 42 30 45 32', 1.6),
        C(27, 42, 1.6, 1.4),
        C(36, 44, 1.2, 1.4),
      ]
    },
    /* 9 癸 — 봄을 깨우는 이슬비 */
    {
      stem: 9, hanja: '癸', name: '봄비 이슬', el: '수',
      parts: [
        P('M26 42 C15 42 11 33 18 27 C20 16 35 12 43 19 C49 10 64 10 70 19 C82 16 90 25 85 35 C83 40 78 42 73 42 Z', 2.5, 0.12),
        P(drop(29, 50, 12), 2.0, 0.18),
        P(drop(50, 54, 14), 2.0, 0.18),
        P(drop(71, 50, 12), 2.0, 0.18),
        P(drop(40, 70, 10), 1.8, 0.18),
        P(drop(61, 70, 10), 1.8, 0.18),
        P('M24 89 C32 85 40 85 48 89', 1.6),
        P('M57 89 C64 86 71 86 77 89', 1.6),
      ]
    }
  ];

  let uid = 0;

  function svg(stem, size) {
    const sym = LIST[stem] || LIST[0];
    uid += 1;
    const gid = `sym-${stem}-${uid}`;
    let inner = '';
    sym.parts.forEach((p) => {
      const isSolid = p.fill === 'solid';
      const hasFill = isSolid || typeof p.fill === 'number';
      const fill = isSolid ? `url(#${gid})` : (hasFill ? `url(#${gid})` : 'none');
      const fop = typeof p.fill === 'number' ? ` fill-opacity="${p.fill}"` : '';
      const sw = (isSolid || p.w === 0) ? '' : ` stroke-width="${p.w}"`;
      const attr = `fill="${fill}"${fop}${sw}`;
      if (p.c) {
        const [cx, cy, r] = p.c;
        inner += `<circle cx="${cx}" cy="${cy}" r="${r}" ${attr}/>`;
      } else {
        inner += `<path d="${p.d}" ${attr}/>`;
      }
    });
    const s = size || 64;
    return `<svg class="saju-sym" viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true" focusable="false">` +
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="#FBEFD2"/><stop offset="0.5" stop-color="#E8CB8E"/><stop offset="1" stop-color="#C39A5C"/>` +
      `</linearGradient></defs>` +
      `<g stroke="url(#${gid})" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
  }

  // Canvas용 (Path2D 사용, 골드 그라디언트)
  function draw(ctx, stem, cx, cy, size) {
    const sym = LIST[stem] || LIST[0];
    if (typeof Path2D === 'undefined') return;
    const k = size / 100;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(k, k);
    const g = ctx.createLinearGradient(0, 0, 100, 100);
    g.addColorStop(0, '#FBEFD2');
    g.addColorStop(0.5, '#E8CB8E');
    g.addColorStop(1, '#C39A5C');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    sym.parts.forEach((p) => {
      let path;
      if (p.c) {
        path = new Path2D();
        path.arc(p.c[0], p.c[1], p.c[2], 0, Math.PI * 2);
      } else {
        path = new Path2D(p.d);
      }
      if (p.fill === 'solid') {
        ctx.fillStyle = g;
        ctx.fill(path);
        return;
      }
      if (typeof p.fill === 'number') {
        ctx.save();
        ctx.globalAlpha = p.fill;
        ctx.fillStyle = g;
        ctx.fill(path);
        ctx.restore();
      }
      if (p.w !== 0) {
        ctx.strokeStyle = g;
        ctx.lineWidth = p.w;
        ctx.stroke(path);
      }
    });
    ctx.restore();
  }

  return {
    LIST,
    count: LIST.length,
    info: (stem) => LIST[stem] || LIST[0],
    svg,
    draw
  };
})();
if (typeof window !== 'undefined') window.SajuSymbols = SajuSymbols;
