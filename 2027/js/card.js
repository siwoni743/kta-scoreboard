/* =========================================================
   2027 신년 사주·궁합 — 인스타 스토리 카드 (1080 × 1920 PNG)
   ========================================================= */
const SajuCard = (() => {
  'use strict';

  const W = 1080, H = 1920;
  const CARD_URL = 'unse27.vercel.app';
  const F_SERIF_B = "'MaruBuriBold', 'MaruBuri', 'Gowun Batang', 'Noto Serif KR', serif";
  const F_SERIF = "'MaruBuri', 'Gowun Batang', 'Noto Serif KR', serif";
  const F_SANS = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const F_NUM = "'Outfit', 'Pretendard Variable', sans-serif";

  const C = {
    cream: '#F7F1E3',
    creamDim: 'rgba(247,241,227,0.66)',
    creamFaint: 'rgba(247,241,227,0.42)',
    gold: '#E8CB8E',
    goldBright: '#F6E2B6',
    goldDim: 'rgba(232,203,142,0.45)',
    vermilion: '#E2603F',
    line: 'rgba(232,203,142,0.26)',
    navy: '#080D1C'
  };

  const SAMPLE = '2027 신년 사주 궁합 돈운 연애운 공부 일운 건강운 나무 불 흙 쇠 물 1월 12월 가나다라마바사 #·×';
  const SAMPLE_HANJA = '大吉財運緣勝福丁未';

  async function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const jobs = [
      document.fonts.load('40px MaruBuriBold', SAMPLE + SAMPLE_HANJA),
      document.fonts.load('40px MaruBuri', SAMPLE + SAMPLE_HANJA),
      document.fonts.load('700 40px "Noto Serif KR"', SAMPLE_HANJA),
      document.fonts.load('400 40px "Noto Serif KR"', SAMPLE_HANJA),
      document.fonts.load('300 40px Outfit', '2027 0123456789'),
      document.fonts.load('400 40px Outfit', '2027 0123456789'),
      document.fonts.load('500 40px Outfit', '2027 0123456789'),
      document.fonts.load('600 40px Outfit', '2027 0123456789'),
      document.fonts.load('700 40px Outfit', '2027 0123456789 unse27.vercel.app'),
      document.fonts.load('400 30px "Pretendard Variable"', SAMPLE),
      document.fonts.load('500 30px "Pretendard Variable"', SAMPLE),
      document.fonts.load('40px Jua', SAMPLE),
      document.fonts.load('40px Jua', '행운연애돈벼락합격건강부적'),
      document.fonts.load('600 30px "Pretendard Variable"', SAMPLE),
      document.fonts.load('700 30px "Pretendard Variable"', SAMPLE)
    ];
    try {
      await Promise.all(jobs.map(p => p.catch(() => null)));
      await document.fonts.ready;
    } catch (e) { /* fallback fonts */ }
  }

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function setFont(ctx, size, family, weight) {
    ctx.font = `${weight ? weight + ' ' : ''}${size}px ${family}`;
  }

  function fitSize(ctx, text, family, weight, maxW, start, min) {
    let s = start;
    while (s > (min || 20)) {
      setFont(ctx, s, family, weight);
      if (ctx.measureText(text).width <= maxW) break;
      s -= 2;
    }
    return s;
  }

  function drawTracked(ctx, text, cx, y, { size, family, weight, color, spacing = 0, align = 'center' }) {
    setFont(ctx, size, family, weight);
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    let total = 0;
    const chars = Array.from(text);
    const widths = chars.map(ch => ctx.measureText(ch).width);
    total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
    let x = align === 'center' ? cx - total / 2 : cx;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => {
      ctx.fillText(ch, x, y);
      x += widths[i] + spacing;
    });
    return total;
  }

  function wrapText(ctx, text, maxW) {
    const lines = [];
    const words = String(text).split(' ');
    let line = '';
    const pushWordByChar = (word) => {
      let cur = '';
      for (const ch of Array.from(word)) {
        if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
        else cur += ch;
      }
      return cur;
    };
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW) { line = test; }
      else if (line) {
        lines.push(line);
        line = ctx.measureText(w).width > maxW ? pushWordByChar(w) : w;
      } else {
        line = pushWordByChar(w);
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawBG(ctx, seed) {
    // deep midnight gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070B18');
    g.addColorStop(0.45, '#0E1630');
    g.addColorStop(1, '#0A1024');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // warm gold glow top-right
    let rg = ctx.createRadialGradient(900, 180, 0, 900, 180, 720);
    rg.addColorStop(0, 'rgba(232,203,142,0.20)');
    rg.addColorStop(0.5, 'rgba(232,203,142,0.06)');
    rg.addColorStop(1, 'rgba(232,203,142,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    // vermilion glow bottom-left
    rg = ctx.createRadialGradient(120, 1700, 0, 120, 1700, 760);
    rg.addColorStop(0, 'rgba(226,96,63,0.16)');
    rg.addColorStop(0.6, 'rgba(226,96,63,0.04)');
    rg.addColorStop(1, 'rgba(226,96,63,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    // cool blue glow mid-left
    rg = ctx.createRadialGradient(180, 760, 0, 180, 760, 520);
    rg.addColorStop(0, 'rgba(96,132,214,0.10)');
    rg.addColorStop(1, 'rgba(96,132,214,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // stars
    const r = rng(seed || 2027);
    for (let i = 0; i < 170; i++) {
      const x = r() * W, y = r() * H;
      const rad = r() * 1.9 + 0.4;
      const a = r() * 0.55 + 0.12;
      ctx.beginPath();
      ctx.fillStyle = r() > 0.72 ? `rgba(232,203,142,${a})` : `rgba(247,241,227,${a * 0.8})`;
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // a few big sparkles (four-point)
    for (let i = 0; i < 7; i++) {
      const x = 120 + r() * 840, y = 90 + r() * 1700;
      if (x > 380 && x < 820 && y > 520 && y < 1300) continue;
      sparkle(ctx, x, y, 7 + r() * 9, `rgba(246,226,182,${0.35 + r() * 0.3})`);
    }

    // crescent moon top right (offscreen so the cut-out stays transparent)
    drawMoon(ctx, 952, 116, 34);

    // vignette
    rg = ctx.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1150);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // thin double frame
    ctx.save();
    ctx.strokeStyle = 'rgba(232,203,142,0.40)';
    ctx.lineWidth = 2;
    rr(ctx, 48, 48, W - 96, H - 96, 34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,203,142,0.14)';
    ctx.lineWidth = 1;
    rr(ctx, 60, 60, W - 120, H - 120, 26);
    ctx.stroke();
    ctx.restore();
    // corner diamonds
    [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]].forEach(([x, y]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#0A1024';
      ctx.strokeStyle = 'rgba(232,203,142,0.7)';
      ctx.lineWidth = 2;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    });
  }

  function drawMoon(ctx, cx, cy, r) {
    const pad = 4, size = Math.ceil((r + pad) * 2);
    const off = document.createElement('canvas');
    off.width = size; off.height = size;
    const o = off.getContext('2d');
    o.fillStyle = 'rgba(246,226,182,0.94)';
    o.beginPath(); o.arc(size / 2, size / 2, r, 0, Math.PI * 2); o.fill();
    o.globalCompositeOperation = 'destination-out';
    o.beginPath(); o.arc(size / 2 - r * 0.42, size / 2 - r * 0.24, r * 0.92, 0, Math.PI * 2); o.fill();
    ctx.drawImage(off, cx - size / 2, cy - size / 2);
  }

  function sparkle(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      const b = a + Math.PI / 4;
      ctx.lineTo(Math.cos(b) * s * 0.22, Math.sin(b) * s * 0.22);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function divider(ctx, y) {
    ctx.save();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(120, y); ctx.lineTo(502, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(578, y); ctx.lineTo(960, y); ctx.stroke();
    ctx.translate(540, y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(232,203,142,0.75)';
    ctx.strokeRect(-6, -6, 12, 12);
    ctx.fillStyle = C.gold;
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();
  }

  function seal(ctx, x, y, size, top, bottom) {
    ctx.save();
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, '#E5694A');
    g.addColorStop(1, '#C4442A');
    rr(ctx, x, y, size, size, size * 0.16);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,241,227,0.35)';
    ctx.lineWidth = 1.5;
    rr(ctx, x + 5, y + 5, size - 10, size - 10, size * 0.12);
    ctx.stroke();
    ctx.fillStyle = '#FBF4E6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    setFont(ctx, size * 0.36, F_SERIF_B, 400);
    ctx.fillText(top, x + size / 2, y + size * 0.31);
    ctx.fillText(bottom, x + size / 2, y + size * 0.69);
    ctx.restore();
  }

  function pillRow(ctx, items, x, y, maxW) {
    // y = top of pills; returns bottom y
    let size = 30, padX = 26, padY = 13, gap = 14, h = 0;
    const measure = () => {
      setFont(ctx, size, F_SANS, 600);
      h = size + padY * 2;
      return items.reduce((sum, t) => sum + ctx.measureText('#' + t).width + padX * 2, 0) + gap * (items.length - 1);
    };
    while (measure() > maxW && size > 22) { size -= 2; padX -= 1.5; }
    let cx = x;
    items.forEach((t) => {
      const text = '#' + t;
      setFont(ctx, size, F_SANS, 600);
      const w = ctx.measureText(text).width + padX * 2;
      rr(ctx, cx, y, w, h, h / 2);
      ctx.fillStyle = 'rgba(232,203,142,0.09)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,203,142,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = C.goldBright;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx + padX, y + h / 2 + 1);
      cx += w + gap;
    });
    return y + h;
  }

  function elementBars(ctx, report, x, y, w) {
    // 5 rows; returns bottom y
    const rowH = 44, barH = 12;
    report.elements.items.forEach((el, i) => {
      const cy = y + i * rowH + rowH / 2;
      // 쉬운 이름 (나무 · 불 · 흙 · 쇠 · 물)
      setFont(ctx, 26, F_SANS, 700);
      ctx.fillStyle = el.color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.easy || el.key, x, cy + 1);
      // track
      const bx = x + 86, bw = w - 86 - 96;
      rr(ctx, bx, cy - barH / 2, bw, barH, barH / 2);
      ctx.fillStyle = 'rgba(247,241,227,0.10)';
      ctx.fill();
      const fw = Math.max(barH, bw * Math.max(el.pct, 2) / 100);
      rr(ctx, bx, cy - barH / 2, fw, barH, barH / 2);
      ctx.fillStyle = el.color;
      ctx.fill();
      // percent
      setFont(ctx, 26, F_NUM, 500);
      ctx.fillStyle = C.cream;
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(el.pct) + '%', x + w, cy + 1);
    });
    return y + 5 * rowH;
  }

  /* #RRGGBB → rgba(r,g,b,a) */
  function hexAlpha(hex, a) {
    let h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  /* 캡슐 배지: [나도 해보기 → unse27.vercel.app] */
  function urlBadge(ctx, url, opts) {
    opts = opts || {};
    const link = String(url || CARD_URL);
    const cta = opts.cta || '나도 해보기';
    const y = opts.y, h = opts.h || 78;
    const fg = opts.fg || '#FFFBF0';
    const ctaColor = opts.ctaColor || fg;
    const arrowColor = opts.arrowColor || fg;
    const fill = opts.fill || 'rgba(232,203,142,0.14)';
    const stroke = opts.stroke || 'rgba(232,203,142,0.9)';
    const strokeW = opts.strokeW || 2.5;
    const maxW = opts.maxW || 900;
    const ctaFamily = opts.ctaFamily || F_SANS;
    const urlFamily = opts.urlFamily || F_NUM;
    const ctaWeight = opts.ctaWeight || 700;
    const urlWeight = opts.urlWeight || 700;
    let ctaSize = opts.ctaSize || 30;
    let urlSize = opts.urlSize || 48;
    const padX = opts.padX || 46;
    const arrowW = 34, gap1 = 20, gap2 = 22;
    const measure = () => {
      setFont(ctx, ctaSize, ctaFamily, ctaWeight);
      const a = ctx.measureText(cta).width;
      setFont(ctx, urlSize, urlFamily, urlWeight);
      const b = ctx.measureText(link).width;
      return { a, b, total: a + gap1 + arrowW + gap2 + b + padX * 2 };
    };
    let m = measure();
    while (m.total > maxW && urlSize > 34) {
      urlSize -= 2; ctaSize -= 1;
      m = measure();
    }
    const w = Math.min(m.total, maxW);
    const x0 = W / 2 - w / 2;
    ctx.save();
    rr(ctx, x0, y, w, h, h / 2);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.stroke();
    const cy = y + h / 2 + 1;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    let x = x0 + padX;
    setFont(ctx, ctaSize, ctaFamily, ctaWeight);
    ctx.fillStyle = ctaColor;
    ctx.fillText(cta, x, cy);
    x += m.a + gap1;
    // 오른쪽 화살표
    ctx.strokeStyle = arrowColor;
    ctx.lineWidth = Math.max(3, urlSize * 0.075);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, cy); ctx.lineTo(x + arrowW, cy);
    ctx.moveTo(x + arrowW - 11, cy - 10); ctx.lineTo(x + arrowW, cy); ctx.lineTo(x + arrowW - 11, cy + 10);
    ctx.stroke();
    x += arrowW + gap2;
    setFont(ctx, urlSize, urlFamily, urlWeight);
    ctx.fillStyle = fg;
    ctx.fillText(link, x, cy + 1);
    ctx.restore();
    return y + h;
  }

  function footer(ctx, url, brand) {
    drawTracked(ctx, brand || '2027 신년 운세', W / 2, 1720, { size: 23, family: F_SANS, weight: 500, color: 'rgba(232,203,142,0.62)', spacing: 3 });
    urlBadge(ctx, url || CARD_URL, {
      y: 1734, h: 78,
      fg: '#FFFBF0', ctaColor: '#F6E2B6', arrowColor: '#E8CB8E',
      fill: 'rgba(232,203,142,0.14)', stroke: 'rgba(232,203,142,0.9)', strokeW: 2.5,
      maxW: 900, ctaSize: 30, urlSize: 48, padX: 46
    });
    drawTracked(ctx, '재미로 보는 2027 신년 운세', W / 2, 1848, { size: 20, family: F_SANS, weight: 400, color: 'rgba(247,241,227,0.46)', spacing: 1.5 });
  }

  function drawTop(ctx, typeLabel, sealTop, sealBottom, subtitle) {
    drawTracked(ctx, typeLabel, W / 2, 104, { size: 25, family: F_SANS, weight: 500, color: C.gold, spacing: 5 });
    // big 2027
    setFont(ctx, 112, F_NUM, 300);
    ctx.fillStyle = C.goldBright;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('2027', 96, 262);
    // small year subtitle
    drawTracked(ctx, subtitle || '2027년 신년 운세', 100, 306, { size: 25, family: F_SANS, weight: 500, color: C.creamDim, spacing: 2.5, align: 'left' });
    seal(ctx, 812, 162, 118, sealTop, sealBottom);
    sparkle(ctx, 780, 150, 10, 'rgba(246,226,182,0.8)');
    sparkle(ctx, 956, 310, 7, 'rgba(246,226,182,0.55)');
  }

  /* 10간 물상 골드 라인아트 엠블럼(메달리온) */
  function drawEmblem(ctx, stem, cx, cy, r) {
    if (typeof SajuSymbols === 'undefined') return;
    ctx.save();
    // 은은한 발광
    let rg = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.85);
    rg.addColorStop(0, 'rgba(232,203,142,0.22)');
    rg.addColorStop(1, 'rgba(232,203,142,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.85, 0, Math.PI * 2); ctx.fill();
    // 원판
    const g = ctx.createRadialGradient(cx, cy - r * 0.35, r * 0.1, cx, cy, r);
    g.addColorStop(0, 'rgba(232,203,142,0.22)');
    g.addColorStop(0.62, 'rgba(232,203,142,0.06)');
    g.addColorStop(1, 'rgba(8,13,28,0.55)');
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(232,203,142,0.82)'; ctx.stroke();
    // 바깥 고리
    ctx.beginPath(); ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(232,203,142,0.34)'; ctx.stroke();
    // 네 방향 다이아
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const x = cx + Math.cos(a) * (r + 9), y = cy + Math.sin(a) * (r + 9);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#0A1024'; ctx.strokeStyle = 'rgba(232,203,142,0.75)'; ctx.lineWidth = 1.3;
      ctx.fillRect(-4.5, -4.5, 9, 9); ctx.strokeRect(-4.5, -4.5, 9, 9);
      ctx.restore();
    }
    // 물상 심볼
    SajuSymbols.draw(ctx, stem, cx, cy, r * 1.42);
    ctx.restore();
  }

  function drawSymbolCaption(ctx, stem, cx, y, size) {
    if (typeof SajuSymbols === 'undefined') return;
    const inf = SajuSymbols.info(stem);
    drawTracked(ctx, `${inf.name} 타입`, cx, y, { size: size || 21, family: F_SANS, weight: 600, color: C.gold, spacing: 2.2 });
  }

  /* ===================== 싱글 카드 ===================== */
  async function drawSingle(canvas, report, opts) {
    opts = opts || {};
    await ensureFonts();
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    drawBG(ctx, report.seed || 2027);
    drawTop(ctx, '2 0 2 7   신 년   사 주', '大', '吉');
    drawEmblem(ctx, report.dayMaster.stem, 600, 222, 86);
    drawSymbolCaption(ctx, report.dayMaster.stem, 600, 342, 22);

    const nameText = report.name + '님의 2027 운세';
    const nameSize = fitSize(ctx, nameText, F_SERIF_B, 400, 880, 68, 40);
    setFont(ctx, nameSize, F_SERIF_B, 400);
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(nameText, 96, 412);

    const meta = `${report.calendar === 'lunar' ? '음력 ' + report.lunarText + ' · 양력 ' : ''}${report.solarText} · ${report.timeText} · ${report.dayMaster.easyTitle}`;
    const metaSize = fitSize(ctx, meta, F_SANS, 400, 880, 27, 19);
    setFont(ctx, metaSize, F_SANS, 400);
    ctx.fillStyle = C.creamDim;
    ctx.fillText(meta, 96, 462);

    divider(ctx, 510);

    // spoiler label
    drawTracked(ctx, '2027 한 줄 스포일러', 96, 556, { size: 24, family: F_SANS, weight: 600, color: C.gold, spacing: 3, align: 'left' });
    // spoiler text: fit to <= 3 lines
    let spSize = 62, spLH = 90, spLines;
    for (const sz of [62, 58, 54, 50, 46]) {
      setFont(ctx, sz, F_SERIF_B, 400);
      const ls = wrapText(ctx, report.spoiler, 880);
      if (ls.length <= 3) { spSize = sz; spLines = ls; spLH = Math.round(sz * 1.44); break; }
      spLines = ls; spSize = sz; spLH = Math.round(sz * 1.44);
    }
    setFont(ctx, spSize, F_SERIF_B, 400);
    ctx.fillStyle = '#FBF5E8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let y = 648;
    spLines.forEach((ln, i) => {
      ctx.fillText(ln, 96, y + i * spLH);
    });
    y = 648 + (spLines.length - 1) * spLH + 36 + 24;

    // keywords
    const kwBottom = pillRow(ctx, report.keywords, 96, y, 888);
    y = kwBottom + 58;

    // score panel
    const panelH = 216;
    rr(ctx, 84, y, 912, panelH, 30);
    ctx.fillStyle = 'rgba(247,241,227,0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,203,142,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const cats = [report.scores.wealth, report.scores.love, report.scores.achieve, report.scores.health];
    const cardLabels = ['돈운', '연애운', '공부·일운', '건강운'];
    cats.forEach((c, i) => {
      const colX = 84 + 912 * (i + 0.5) / 4;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(232,203,142,0.14)';
        ctx.beginPath(); ctx.moveTo(84 + 912 * i / 4, y + 42); ctx.lineTo(84 + 912 * i / 4, y + panelH - 42); ctx.stroke();
      }
      setFont(ctx, 84, F_NUM, 600);
      ctx.fillStyle = i === 0 ? C.goldBright : C.cream;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(c.score), colX, y + 122);
      setFont(ctx, 26, F_SANS, 500);
      ctx.fillStyle = C.creamDim;
      ctx.fillText(cardLabels[i], colX, y + 170);
    });
    y += panelH + 50;

    // elements
    drawTracked(ctx, '내 에너지 비율 (나무·불·흙·쇠·물)', 96, y, { size: 24, family: F_SANS, weight: 600, color: C.gold, spacing: 2, align: 'left' });
    const elBottom = elementBars(ctx, report, 96, y + 22, 888);
    y = elBottom + 46;

    // highlight panel
    const hlH = 148;
    rr(ctx, 84, y, 912, hlH, 30);
    ctx.fillStyle = 'rgba(232,203,142,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,203,142,0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const hlY = y + 56;
    // best month
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 22, F_SANS, 600); ctx.fillStyle = C.goldDim;
    ctx.fillText('대박 나는 달', 120, y + 46);
    setFont(ctx, 58, F_NUM, 600); ctx.fillStyle = C.goldBright;
    ctx.fillText(report.bestMonth + '월', 120, y + 112);
    // caution month
    setFont(ctx, 22, F_SANS, 600); ctx.fillStyle = C.goldDim;
    ctx.fillText('조심할 달', 420, y + 46);
    setFont(ctx, 58, F_NUM, 600); ctx.fillStyle = '#F0B09B';
    ctx.fillText(report.worstMonth + '월', 420, y + 112);
    // lucky color + number
    setFont(ctx, 22, F_SANS, 600); ctx.fillStyle = C.goldDim;
    ctx.fillText('행운의 컬러 · 숫자', 690, y + 46);
    ctx.beginPath();
    ctx.arc(708, y + 92, 16, 0, Math.PI * 2);
    ctx.fillStyle = report.lucky.hex;
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,241,227,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    setFont(ctx, 32, F_SANS, 600); ctx.fillStyle = C.cream;
    ctx.fillText(`${report.lucky.color} · ${report.lucky.number}`, 738, y + 103);

    footer(ctx, opts.url || CARD_URL, '2027 신년 사주 · 궁합');
    return canvas;
  }

  /* ===================== 커플 카드 ===================== */
  async function drawCouple(canvas, comp, opts) {
    opts = opts || {};
    await ensureFonts();
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    drawBG(ctx, (comp.seed % 100000) + 7);
    drawTop(ctx, '2 0 2 7   신 년   궁 합', '緣', '分');
    // 두 사람의 물상 엠블럼
    drawEmblem(ctx, comp.A.dayMaster.stem, 506, 220, 66);
    drawEmblem(ctx, comp.B.dayMaster.stem, 680, 220, 66);
    setFont(ctx, 30, F_NUM, 400);
    ctx.fillStyle = C.gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×', 593, 222);
    drawSymbolCaption(ctx, comp.A.dayMaster.stem, 506, 340, 19);
    drawSymbolCaption(ctx, comp.B.dayMaster.stem, 680, 340, 19);

    // names
    const names = `${comp.aName}  ×  ${comp.bName}`;
    const nSize = fitSize(ctx, names, F_SERIF_B, 400, 880, 60, 32);
    setFont(ctx, nSize, F_SERIF_B, 400);
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(names, 96, 402);
    const meta = `${comp.A.dayMaster.easyTitle}   ×   ${comp.B.dayMaster.easyTitle}`;
    const mSize = fitSize(ctx, meta, F_SANS, 400, 880, 25, 17);
    setFont(ctx, mSize, F_SANS, 400);
    ctx.fillStyle = C.creamDim;
    ctx.fillText(meta, 96, 448);

    divider(ctx, 492);

    // score ring
    const cx = W / 2, cy = 612, R = 104;
    ctx.save();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(247,241,227,0.12)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    const grd = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grd.addColorStop(0, '#F6E2B6');
    grd.addColorStop(1, '#E2603F');
    ctx.strokeStyle = grd;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, comp.score / 100)));
    ctx.stroke();
    ctx.restore();
    drawTracked(ctx, '케미 점수', cx, cy - 40, { size: 20, family: F_SANS, weight: 600, color: C.gold, spacing: 3 });
    setFont(ctx, 88, F_NUM, 600);
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(comp.score), cx, cy + 36);
    setFont(ctx, 20, F_NUM, 500);
    ctx.fillStyle = C.creamFaint;
    ctx.fillText('/ 100', cx, cy + 64);

    // title (up to 2 lines)
    let tSize = 50;
    for (const sz of [50, 46, 42, 38, 34]) {
      setFont(ctx, sz, F_SERIF_B, 400);
      const ls = wrapText(ctx, comp.title, 880);
      if (ls.length <= 2) { tSize = sz; break; }
    }
    setFont(ctx, tSize, F_SERIF_B, 400);
    const tLines = wrapText(ctx, comp.title, 880);
    const tLH = Math.round(tSize * 1.34);
    ctx.fillStyle = C.goldBright;
    ctx.textAlign = 'center';
    let y = 756;
    tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + i * tLH));
    y = 756 + (tLines.length - 1) * tLH + 46;

    // tagline
    const tgSize = fitSize(ctx, comp.tagline, F_SANS, 500, 880, 24, 18);
    setFont(ctx, tgSize, F_SANS, 500);
    ctx.fillStyle = C.creamDim;
    ctx.fillText(comp.tagline, W / 2, y);
    y += 38;

    // one-line panel
    setFont(ctx, 35, F_SERIF, 400);
    let oLines = wrapText(ctx, comp.oneLine, 792);
    if (oLines.length > 3) { setFont(ctx, 32, F_SERIF, 400); oLines = wrapText(ctx, comp.oneLine, 800); }
    oLines = oLines.slice(0, 3);
    const oLH = 50;
    const panelH = 84 + oLines.length * oLH + 14;
    rr(ctx, 84, y, 912, panelH, 28);
    ctx.fillStyle = 'rgba(232,203,142,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,203,142,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawTracked(ctx, '서로에게 딱 맞는 한 줄', 118, y + 46, { size: 22, family: F_SANS, weight: 600, color: C.gold, spacing: 2.5, align: 'left' });
    ctx.fillStyle = '#FBF5E8';
    ctx.textAlign = 'left';
    oLines.forEach((ln, i) => ctx.fillText(ln, 118, y + 94 + i * oLH));
    y += panelH + 44;

    // together month
    const tm = comp.togetherMonths[0];
    drawTracked(ctx, '2027 같이 터지는 달', 96, y, { size: 22, family: F_SANS, weight: 600, color: C.gold, spacing: 3, align: 'left' });
    setFont(ctx, 46, F_NUM, 600);
    ctx.fillStyle = C.goldBright;
    ctx.textAlign = 'left';
    ctx.fillText(`${tm.m}월`, 96, y + 56);
    setFont(ctx, 23, F_SANS, 500);
    ctx.fillStyle = C.creamDim;
    const tmLine = wrapText(ctx, tm.line.replace(/^\d+월(\([^)]*\))?\s*—\s*/, ''), 700);
    tmLine.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 236, y + 34 + i * 32));
    y += 98;

    // fight points (max 2 lines each)
    drawTracked(ctx, '싸움 주의 포인트', 96, y, { size: 22, family: F_SANS, weight: 600, color: C.gold, spacing: 3, align: 'left' });
    y += 42;
    comp.fights.slice(0, 3).forEach((f, idx) => {
      setFont(ctx, 24, F_SANS, 400);
      let ls = wrapText(ctx, f, 790);
      let clipped = false;
      if (ls.length > 2) { ls = ls.slice(0, 2); clipped = true; }
      setFont(ctx, 21, F_NUM, 500);
      ctx.fillStyle = C.vermilion;
      ctx.textAlign = 'left';
      ctx.fillText('0' + (idx + 1), 96, y + 3);
      setFont(ctx, 24, F_SANS, 400);
      ctx.fillStyle = C.cream;
      ls.forEach((ln, i) => ctx.fillText(ln + (clipped && i === ls.length - 1 ? '…' : ''), 148, y + i * 35));
      y += ls.length * 35 + 13;
    });

    if (y < 1620) divider(ctx, 1692);
    footer(ctx, opts.url || CARD_URL, '2027 신년 궁합');
    return canvas;
  }

  /* ===================== 이름 천생연분 카드 ===================== */
  function drawPyramidCanvas(ctx, rows, cx, yTop) {
    const maxLen = rows[0].length;
    const step = maxLen > 1 ? Math.min(96, 720 / (maxLen - 1)) : 0;
    const rowH = 52;
    rows.forEach((row, ri) => {
      const cy = yTop + ri * rowH + 22;
      const isLast = ri === rows.length - 1;
      const r = isLast ? 27 : 21;
      const offset = (row.length - 1) / 2;
      row.forEach((v, ci) => {
        const x = cx + (ci - offset) * step;
        ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2);
        if (isLast) {
          const g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r);
          g.addColorStop(0, '#FAEAC6'); g.addColorStop(1, '#DCB06C');
          ctx.fillStyle = g; ctx.fill();
          ctx.fillStyle = '#1C1508';
        } else {
          ctx.fillStyle = ri === 0 ? 'rgba(232,203,142,0.09)' : 'rgba(8,13,28,0.52)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = ri === 0 ? 'rgba(232,203,142,0.42)' : 'rgba(232,203,142,0.3)';
          ctx.stroke();
          ctx.fillStyle = ri === 0 ? C.goldBright : C.cream;
        }
        setFont(ctx, (ri === 0 && v >= 10) ? r * 0.84 : r * 1.06, F_NUM, 600);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(v), x, cy + 1);
      });
    });
    return yTop + rows.length * rowH;
  }

  async function drawName(canvas, res, opts) {
    opts = opts || {};
    await ensureFonts();
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    drawBG(ctx, (res.seed % 100000) + 11);
    drawTop(ctx, '2 0 2 7   이 름   천 생 연 분', '天', '分', '이름만으로 보는 천생연분');

    // 두 이름의 물상 엠블럼
    drawEmblem(ctx, res.a.stem, 506, 220, 66);
    drawEmblem(ctx, res.b.stem, 680, 220, 66);
    setFont(ctx, 30, F_NUM, 400);
    ctx.fillStyle = C.gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×', 593, 222);
    drawTracked(ctx, `${res.aName} · ${res.a.total}획`, 506, 340, { size: 19, family: F_SANS, weight: 600, color: C.gold, spacing: 1.4 });
    drawTracked(ctx, `${res.bName} · ${res.b.total}획`, 680, 340, { size: 19, family: F_SANS, weight: 600, color: C.gold, spacing: 1.4 });

    // 두 이름
    const names = `${res.aName}  ×  ${res.bName}`;
    const nSize = fitSize(ctx, names, F_SERIF_B, 400, 900, 62, 32);
    setFont(ctx, nSize, F_SERIF_B, 400);
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(names, W / 2, 420);
    drawTracked(ctx, `한글 획수 이름 궁합 · ${res.aTotal + res.bTotal}획`, W / 2, 466, { size: 24, family: F_SANS, weight: 400, color: C.creamDim, spacing: 1.2 });

    divider(ctx, 508);

    // 천생연분 점수
    drawTracked(ctx, '천생연분 점수', W / 2, 556, { size: 24, family: F_SANS, weight: 600, color: C.gold, spacing: 3.2 });
    const numTxt = String(res.score);
    setFont(ctx, 204, F_NUM, 600);
    const nw = ctx.measureText(numTxt).width;
    setFont(ctx, 58, F_NUM, 500);
    const pw = ctx.measureText('%').width;
    const totalW = nw + 10 + pw;
    const x0 = W / 2 - totalW / 2;
    const numGrad = ctx.createLinearGradient(x0, 0, x0 + totalW, 0);
    numGrad.addColorStop(0, '#FBF0D6');
    numGrad.addColorStop(0.55, '#E8CB8E');
    numGrad.addColorStop(1, '#C89B5A');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 204, F_NUM, 600);
    ctx.fillStyle = numGrad;
    ctx.fillText(numTxt, x0, 760);
    setFont(ctx, 58, F_NUM, 500);
    ctx.fillStyle = C.goldBright;
    ctx.fillText('%', x0 + nw + 10, 760);
    if (res.rawPct === 0) {
      drawTracked(ctx, '00 → 100점 천생연분!', W / 2, 796, { size: 21, family: F_SANS, weight: 500, color: C.gold, spacing: 1.5 });
    }

    // 케미 칭호 (최대 2줄)
    let tSize = 46;
    for (const sz of [46, 42, 38, 34, 30]) {
      setFont(ctx, sz, F_SERIF_B, 400);
      if (wrapText(ctx, res.title, 880).length <= 2) { tSize = sz; break; }
      tSize = sz;
    }
    setFont(ctx, tSize, F_SERIF_B, 400);
    const tLines = wrapText(ctx, res.title, 880).slice(0, 2);
    const tLH = Math.round(tSize * 1.3);
    ctx.fillStyle = C.goldBright;
    ctx.textAlign = 'center';
    let y = 850;
    tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + i * tLH));
    y = 850 + (tLines.length - 1) * tLH + 36;

    // 한 줄 평 패널
    setFont(ctx, 30, F_SERIF, 400);
    let oLines = wrapText(ctx, res.oneLine, 800);
    if (oLines.length > 3) { setFont(ctx, 27, F_SERIF, 400); oLines = wrapText(ctx, res.oneLine, 810); }
    oLines = oLines.slice(0, 3);
    const oLH = 42;
    const panelH = 72 + oLines.length * oLH + 16;
    rr(ctx, 84, y, 912, panelH, 28);
    ctx.fillStyle = 'rgba(232,203,142,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,203,142,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawTracked(ctx, '두 이름에게 한마디', 118, y + 42, { size: 21, family: F_SANS, weight: 600, color: C.gold, spacing: 2.4, align: 'left' });
    ctx.fillStyle = '#FBF5E8';
    ctx.textAlign = 'left';
    setFont(ctx, oLines.length > 3 ? 27 : 30, F_SERIF, 400);
    oLines.forEach((ln, i) => ctx.fillText(ln, 118, y + 86 + i * oLH));
    y += panelH + 42;

    // 이름 숫자 피라미드
    drawTracked(ctx, '이름 숫자 피라미드', 96, y, { size: 22, family: F_SANS, weight: 600, color: C.gold, spacing: 2.6, align: 'left' });
    y = drawPyramidCanvas(ctx, res.rows, W / 2, y + 16);
    y += 22;

    // 2027 우리 이름 키워드
    if (y < 1640) {
      drawTracked(ctx, '2027년 우리 이름 키워드', 96, y, { size: 22, family: F_SANS, weight: 600, color: C.gold, spacing: 2.6, align: 'left' });
      pillRow(ctx, res.keywords, 96, y + 16, 888);
    }

    footer(ctx, opts.url || CARD_URL, '2027 이름 천생연분');
    return canvas;
  }

  /* ===================== 나만의 2027 부적포카 (파스텔 일러스트 포토카드) ===================== */
  const F_CUTE = "'Jua', 'Pretendard Variable', Pretendard, sans-serif";

  const TALISMAN_KINDS = [
    { id: 'luck', label: '행운 부적', top: '행 운', bottom: '부 적', rec: 'mint' },
    { id: 'love', label: '연애 부적', top: '연 애', bottom: '부 적', rec: 'pink' },
    { id: 'money', label: '돈벼락 부적', top: '재 물', bottom: '부 적', rec: 'lemon' },
    { id: 'pass', label: '합격 부적', top: '합 격', bottom: '부 적', rec: 'lavender' },
    { id: 'health', label: '건강 부적', top: '건 강', bottom: '부 적', rec: 'mint' }
  ];

  const TALISMAN_CHARS = [
    {
      id: 'mint', label: '클로버 강아지', sub: '민트', motif: 'clover',
      swatch: ['#D7EDBE', '#93D672'],
      page: ['#F1F8E7', '#DDEFCB'],
      card: ['#D8EEBF', '#C7E4A7'],
      line: '#3E6B41', lineSoft: 'rgba(62,107,65,0.6)',
      textFill: '#E9F7D0', accent: '#93D672', accentDeep: '#6DBB55',
      fur: '#FFF4DA', fur2: '#FBE6C2', faceLine: '#6E5847',
      cheek: '#F7C4AE', sparkle: '#FFE27A', sparkleLine: '#7A6226',
      chip: 'rgba(255,255,255,0.62)'
    },
    {
      id: 'pink', label: '하트 양', sub: '핑크', motif: 'heart',
      swatch: ['#FDDDE2', '#FF8FA6'],
      page: ['#FFF4F4', '#FBDDE1'],
      card: ['#FEDFE4', '#F9C7D0'],
      line: '#A94F64', lineSoft: 'rgba(169,79,100,0.6)',
      textFill: '#FFEDF0', accent: '#FF8FA6', accentDeep: '#F06C88',
      fur: '#FFF5EA', fur2: '#FBE3D5', faceLine: '#8A5A5C',
      cheek: '#F7A8B6', sparkle: '#FFE27A', sparkleLine: '#8A5A5C',
      chip: 'rgba(255,255,255,0.66)'
    },
    {
      id: 'lemon', label: '별빛 냥이', sub: '레몬', motif: 'star',
      swatch: ['#FFF1B4', '#FFD24D'],
      page: ['#FFFCEB', '#FFF3C4'],
      card: ['#FFF2B8', '#FFE482'],
      line: '#9B6B22', lineSoft: 'rgba(155,107,34,0.6)',
      textFill: '#FFF9D6', accent: '#FFD24D', accentDeep: '#F2B627',
      fur: '#FFE18C', fur2: '#F6C86B', faceLine: '#73552F',
      cheek: '#F7A98F', sparkle: '#FFF1A8', sparkleLine: '#73552F',
      chip: 'rgba(255,255,255,0.68)'
    },
    {
      id: 'lavender', label: '행운 토끼', sub: '라벤더', motif: 'sparkle',
      swatch: ['#E7DCFB', '#FFD86B'],
      page: ['#F8F4FF', '#E7DCFC'],
      card: ['#E9DFFC', '#D7C6F6'],
      line: '#63509F', lineSoft: 'rgba(99,80,159,0.6)',
      textFill: '#F5EEFF', accent: '#FFD86B', accentDeep: '#F0B93F',
      fur: '#FFF9FF', fur2: '#EFE1FF', faceLine: '#6E5D96',
      cheek: '#F5B7D6', sparkle: '#FFE27A', sparkleLine: '#6E5D96',
      chip: 'rgba(255,255,255,0.7)'
    }
  ];

  function talismanKind(id) {
    for (let i = 0; i < TALISMAN_KINDS.length; i++) if (TALISMAN_KINDS[i].id === id) return TALISMAN_KINDS[i];
    return TALISMAN_KINDS[0];
  }
  function talismanChar(id) {
    for (let i = 0; i < TALISMAN_CHARS.length; i++) if (TALISMAN_CHARS[i].id === id) return TALISMAN_CHARS[i];
    return TALISMAN_CHARS[0];
  }
  function talismanSeed(str) {
    let h = 2027;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return h >>> 0;
  }

  /* 포카 안쪽으로 파인(concave) 네 모서리 프레임 */
  function concaveFramePath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x, y + h, r, 0, -Math.PI / 2, true);
    ctx.lineTo(x, y + r);
    ctx.arc(x, y, r, Math.PI / 2, 0, true);
    ctx.closePath();
  }

  /* 몽글몽글 합체 도형: 원들의 합집합 외곽선(lw) + 내부 채움 */
  function fluff(ctx, bumps, fill, line, lw) {
    ctx.save();
    ctx.fillStyle = line;
    bumps.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r + lw, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = fill;
    bumps.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }

  function cuteSparklePath(ctx, x, y, r, k) {
    const q = (k || 0.3) * r * 0.55;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + q, y - q, x + r, y);
    ctx.quadraticCurveTo(x + q, y + q, x, y + r);
    ctx.quadraticCurveTo(x - q, y + q, x - r, y);
    ctx.quadraticCurveTo(x - q, y - q, x, y - r);
    ctx.closePath();
  }

  function drawCuteSparkle(ctx, x, y, r, pal) {
    ctx.save();
    cuteSparklePath(ctx, x, y, r, 0.34);
    ctx.fillStyle = pal.sparkle || '#FFE27A';
    ctx.fill();
    if (!pal._noLine) {
      ctx.strokeStyle = pal.sparkleLine || pal.line;
      ctx.lineWidth = Math.max(3.5, r * 0.16);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawClover(ctx, cx, cy, r, fill, line, lw, vein) {
    const off = r * 0.46, lr = r * 0.5;
    const spots = [[0, -off], [off, 0], [0, off], [-off, 0]];
    ctx.save();
    ctx.fillStyle = line;
    spots.forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, lr + lw, 0, Math.PI * 2); ctx.fill(); });
    ctx.beginPath(); ctx.arc(cx, cy, lr * 0.74 + lw, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fill;
    spots.forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, lr, 0, Math.PI * 2); ctx.fill(); });
    ctx.beginPath(); ctx.arc(cx, cy, lr * 0.74, 0, Math.PI * 2); ctx.fill();
    // 잎맥
    ctx.strokeStyle = vein || line;
    ctx.lineWidth = Math.max(2.5, lw * 0.42);
    ctx.lineCap = 'round';
    spots.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.16, cy + dy * 0.16);
      ctx.lineTo(cx + dx * 1.24, cy + dy * 1.24);
      ctx.stroke();
    });
    ctx.restore();
  }

  function heartPath(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.92);
    ctx.bezierCurveTo(cx - s * 1.28, cy + s * 0.08, cx - s * 0.98, cy - s * 0.98, cx, cy - s * 0.3);
    ctx.bezierCurveTo(cx + s * 0.98, cy - s * 0.98, cx + s * 1.28, cy + s * 0.08, cx, cy + s * 0.92);
    ctx.closePath();
  }

  function drawHeartShape(ctx, cx, cy, s, fill, line, lw) {
    ctx.save();
    ctx.lineJoin = 'round';
    heartPath(ctx, cx, cy, s);
    ctx.fillStyle = fill; ctx.fill();
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw || 6; ctx.stroke(); }
    ctx.restore();
  }

  function starPath(ctx, cx, cy, r, inner) {
    const n = 5, k = inner || 0.48;
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / n;
      const rad = i % 2 === 0 ? r : r * k;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawCornerMotif(ctx, cx, cy, r, motif, pal) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
    ctx.fillStyle = pal.chip; ctx.fill();
    ctx.strokeStyle = pal.line; ctx.lineWidth = Math.max(4, r * 0.11); ctx.stroke();
    if (motif === 'clover') {
      drawClover(ctx, cx, cy, r * 0.84, pal.accent, pal.line, Math.max(3.5, r * 0.095), pal.accentDeep);
    } else if (motif === 'heart') {
      drawHeartShape(ctx, cx, cy + r * 0.04, r * 0.6, pal.accent, pal.line, Math.max(4, r * 0.11));
    } else if (motif === 'star') {
      ctx.lineJoin = 'round';
      starPath(ctx, cx, cy + r * 0.04, r * 0.78, 0.5);
      ctx.fillStyle = pal.accent; ctx.fill();
      ctx.strokeStyle = pal.line; ctx.lineWidth = Math.max(4, r * 0.11); ctx.stroke();
    } else {
      ctx.lineJoin = 'round';
      cuteSparklePath(ctx, cx, cy, r * 0.78, 0.36);
      ctx.fillStyle = pal.accent; ctx.fill();
      ctx.strokeStyle = pal.line; ctx.lineWidth = Math.max(4, r * 0.11); ctx.stroke();
    }
    ctx.restore();
  }

  /* 귀여운 둥근 굵은 외곽선 한글 타이포 (Jua) */
  function drawBubbleText(ctx, text, cx, y, size, pal, spacing) {
    ctx.save();
    setFont(ctx, size, F_CUTE, 400);
    ctx.textBaseline = 'alphabetic';
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + (spacing || 0) * Math.max(0, chars.length - 1);
    let x = cx - total / 2;
    const items = chars.map((ch, i) => { const c = x + widths[i] / 2; x += widths[i] + (spacing || 0); return [ch, c]; });
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = Math.max(9, size * 0.17);
    items.forEach(([ch, c]) => ctx.strokeText(ch, c, y));
    ctx.fillStyle = pal.textFill;
    items.forEach(([ch, c]) => ctx.fillText(ch, c, y));
    // 말풍선 느낌의 얇은 흰 테두리
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = Math.max(2.5, size * 0.032);
    items.forEach(([ch, c]) => ctx.strokeText(ch, c, y));
    ctx.fillStyle = pal.textFill;
    items.forEach(([ch, c]) => ctx.fillText(ch, c, y));
    ctx.restore();
  }

  function drawDotEyes(ctx, lx, rx, y, r, color) {
    ctx.save();
    ctx.fillStyle = color || '#4A3B33';
    [lx, rx].forEach((x) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    [lx, rx].forEach((x) => { ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.36, r * 0.34, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }

  function drawBlush(ctx, lx, rx, y, rw, rh, color) {
    ctx.save();
    ctx.fillStyle = color; ctx.globalAlpha = 0.72;
    [lx, rx].forEach((x) => { ctx.beginPath(); ctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }

  function drawTinyMouth(ctx, y, color, w) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = w || 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, y); ctx.lineTo(0, y + 8);
    ctx.moveTo(0, y + 8); ctx.quadraticCurveTo(-10, y + 21, -22, y + 8);
    ctx.moveTo(0, y + 8); ctx.quadraticCurveTo(10, y + 21, 22, y + 8);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- 캐릭터 1: 클로버 강아지 (민트) ---------- */
  function drawDogTalisman(ctx, pal) {
    const line = pal.faceLine, fur = pal.fur;
    ctx.save();
    ctx.fillStyle = 'rgba(62,107,65,0.13)';
    ctx.beginPath(); ctx.ellipse(0, 336, 200, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 네잎클로버 (앞발 뒤에 살짝 가려짐)
    drawClover(ctx, 0, 228, 112, '#9EDB7E', line, 8, '#5EA84F');
    // 몽글몽글 머리
    const bumps = [
      [0, 0, 150], [-96, -42, 106], [96, -42, 106], [-148, 34, 84], [148, 34, 84],
      [-74, 74, 94], [74, 74, 94], [0, -90, 104]
    ];
    fluff(ctx, bumps, fur, line, 9);
    // 볼터치 · 눈 · 입
    drawBlush(ctx, -98, 98, 58, 28, 17, pal.cheek);
    drawDotEyes(ctx, -42, 42, 22, 13, line);
    ctx.save(); ctx.fillStyle = line;
    ctx.beginPath(); ctx.ellipse(0, 40, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawTinyMouth(ctx, 49, line, 6);
    // 앞발 (클로버를 꼭 안음)
    [[-118, 244], [118, 244]].forEach(([px, py]) => {
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, 64, 0, Math.PI * 2);
      ctx.fillStyle = fur; ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
      ctx.strokeStyle = 'rgba(110,88,71,0.4)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 15, py + 28); ctx.lineTo(px - 15, py + 42);
      ctx.moveTo(px, py + 32); ctx.lineTo(px, py + 46);
      ctx.moveTo(px + 15, py + 28); ctx.lineTo(px + 15, py + 42);
      ctx.stroke();
      ctx.restore();
    });
  }

  /* ---------- 캐릭터 2: 하트 양 (핑크) ---------- */
  function drawSheepTalisman(ctx, pal) {
    const line = pal.faceLine, fur = pal.fur;
    ctx.save();
    ctx.fillStyle = 'rgba(169,79,100,0.12)';
    ctx.beginPath(); ctx.ellipse(0, 336, 190, 33, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 복슬복슬 양털
    const wool = [
      [0, 0, 148], [-104, -44, 90], [104, -44, 90], [-134, 40, 80], [134, 40, 80],
      [-72, -104, 84], [72, -104, 84], [0, -116, 80], [-66, 100, 76], [66, 100, 76]
    ];
    fluff(ctx, wool, fur, line, 8);
    // 귀
    [[-168, 44, -0.5], [168, 44, 0.5]].forEach(([ex, ey, rot]) => {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot);
      ctx.beginPath(); ctx.ellipse(0, 0, 46, 27, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.fur2; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
      ctx.restore();
    });
    // 얼굴
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 36, 108, 88, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.fur2; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
    // 앞머리 양털 한 줌
    fluff(ctx, [[-38, -30, 34], [0, -40, 40], [38, -30, 34]], fur, line, 6);
    drawBlush(ctx, -74, 74, 64, 24, 14, pal.cheek);
    drawDotEyes(ctx, -40, 40, 40, 12.5, line);
    ctx.save(); ctx.fillStyle = '#F58CA5';
    ctx.beginPath(); ctx.ellipse(0, 54, 10, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawTinyMouth(ctx, 62, line, 5.5);
    // 하트
    drawHeartShape(ctx, 0, 246, 90, pal.accent, line, 9);
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-28, 220, 24, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke(); ctx.restore();
    // 앞굽
    [[-110, 240], [110, 240]].forEach(([px, py]) => {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(px, py, 50, 42, px < 0 ? 0.24 : -0.24, 0, Math.PI * 2);
      ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
      ctx.restore();
    });
  }

  /* ---------- 캐릭터 3: 별빛 냥이 (레몬) ---------- */
  function drawCatTalisman(ctx, pal) {
    const line = pal.faceLine, fur = pal.fur;
    ctx.save();
    ctx.fillStyle = 'rgba(155,107,34,0.12)';
    ctx.beginPath(); ctx.ellipse(0, 340, 200, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 꼬리
    ctx.save();
    ctx.lineCap = 'round';
    const tail = () => { ctx.beginPath(); ctx.moveTo(118, 250); ctx.bezierCurveTo(236, 256, 282, 186, 236, 122); };
    ctx.strokeStyle = line; ctx.lineWidth = 66; tail(); ctx.stroke();
    ctx.strokeStyle = fur; ctx.lineWidth = 48; tail(); ctx.stroke();
    ctx.restore();
    // 몸통
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 232, 148, 124, 0, 0, Math.PI * 2);
    ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
    // 귀
    [-1, 1].forEach((sx) => {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx * 150, -56);
      ctx.quadraticCurveTo(sx * 164, -228, sx * 84, -210);
      ctx.quadraticCurveTo(sx * 60, -182, sx * 32, -132);
      ctx.closePath();
      ctx.fillStyle = fur; ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx * 106, -150, 24, 44, sx * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD0B8'; ctx.fill();
      ctx.restore();
    });
    // 얼굴
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, 160, 0, Math.PI * 2);
    ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
    // 주둥이 크림 패치
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 56, 82, 56, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF7E2'; ctx.fill();
    ctx.restore();
    drawBlush(ctx, -108, 108, 44, 26, 16, pal.cheek);
    drawDotEyes(ctx, -62, 62, -8, 13, line);
    // 코
    ctx.save(); ctx.fillStyle = '#F5A3A3';
    ctx.beginPath(); ctx.moveTo(0, 32); ctx.quadraticCurveTo(-13, 26, -9, 40); ctx.quadraticCurveTo(0, 50, 9, 40); ctx.quadraticCurveTo(13, 26, 0, 32); ctx.fill();
    ctx.restore();
    drawTinyMouth(ctx, 46, line, 5.5);
    // 수염
    ctx.save(); ctx.strokeStyle = line; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.globalAlpha = 0.6;
    [-1, 1].forEach((sx) => {
      ctx.beginPath(); ctx.moveTo(sx * 112, 40); ctx.lineTo(sx * 196, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx * 112, 58); ctx.lineTo(sx * 196, 66); ctx.stroke();
    });
    ctx.restore();
    // 별 동전
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 250, 86, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 250, 66, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(155,107,34,0.45)'; ctx.lineWidth = 5; ctx.setLineDash([4, 12]); ctx.lineCap = 'round'; ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    starPath(ctx, 0, 252, 46, 0.48);
    ctx.fillStyle = '#FFF6C4'; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.restore();
    // 앞발
    [[-120, 250], [120, 250]].forEach(([px, py]) => {
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, 48, 0, Math.PI * 2);
      ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = 'rgba(115,85,47,0.4)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 12, py + 20); ctx.lineTo(px - 12, py + 32);
      ctx.moveTo(px, py + 24); ctx.lineTo(px, py + 36);
      ctx.moveTo(px + 12, py + 20); ctx.lineTo(px + 12, py + 32);
      ctx.stroke(); ctx.restore();
    });
  }

  /* ---------- 캐릭터 4: 행운 토끼 (라벤더) ---------- */
  function drawBunnyTalisman(ctx, pal) {
    const line = pal.faceLine, fur = pal.fur;
    ctx.save();
    ctx.fillStyle = 'rgba(99,80,159,0.12)';
    ctx.beginPath(); ctx.ellipse(0, 352, 180, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 긴 귀
    [[-64, -190, -0.16], [64, -190, 0.16]].forEach(([ex, ey, rot]) => {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot);
      ctx.beginPath(); ctx.ellipse(0, 0, 50, 128, 0, 0, Math.PI * 2);
      ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 14, 24, 84, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD9EC'; ctx.fill();
      ctx.restore();
    });
    // 몸통
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 236, 134, 116, 0, 0, Math.PI * 2);
    ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
    // 발
    [[-68, 328], [68, 328]].forEach(([fx, fy]) => {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(fx, fy, 54, 34, fx < 0 ? -0.12 : 0.12, 0, Math.PI * 2);
      ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
      ctx.restore();
    });
    // 얼굴
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 22, 156, 138, 0, 0, Math.PI * 2);
    ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
    drawBlush(ctx, -102, 102, 58, 26, 16, pal.cheek);
    drawDotEyes(ctx, -54, 54, 20, 13, line);
    ctx.save(); ctx.fillStyle = '#F7A9C9';
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.quadraticCurveTo(-12, 33, -8, 45); ctx.quadraticCurveTo(0, 54, 8, 45); ctx.quadraticCurveTo(12, 33, 0, 40); ctx.fill();
    ctx.restore();
    drawTinyMouth(ctx, 49, line, 5.5);
    // 별봉
    ctx.save();
    ctx.lineCap = 'round';
    const stick = () => { ctx.beginPath(); ctx.moveTo(46, 314); ctx.lineTo(206, 110); };
    ctx.strokeStyle = line; ctx.lineWidth = 27; stick(); ctx.stroke();
    ctx.strokeStyle = '#FFE9AE'; ctx.lineWidth = 15; stick(); ctx.stroke();
    ctx.restore();
    // 별봉 끝 별
    ctx.save();
    ctx.lineJoin = 'round';
    starPath(ctx, 222, 90, 62, 0.46);
    ctx.fillStyle = pal.accent; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
    // 팔
    [[122, 196, -0.5], [-116, 232, 0.3]].forEach(([ax, ay, rot]) => {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(ax, ay, 45, 39, rot, 0, Math.PI * 2);
      ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 8; ctx.stroke();
      ctx.restore();
    });
  }

  async function drawTalisman(canvas, opts) {
    opts = opts || {};
    await ensureFonts();
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const kind = talismanKind(opts.kind);
    const char = talismanChar(opts.char);
    const pal = char;
    const nm = String(opts.name == null ? '' : opts.name).trim().replace(/님$/, '') || '나';
    const wish = String(opts.wish == null ? '' : opts.wish).trim() || '2027년 행운이 가득하길';
    const seed = talismanSeed(nm + '|' + kind.id + '|' + char.id);

    /* 페이지 파스텔 배경 */
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, pal.page[0]); bg.addColorStop(1, pal.page[1]);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    let rg = ctx.createRadialGradient(170, 190, 0, 170, 190, 540);
    rg.addColorStop(0, 'rgba(255,255,255,0.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    rg = ctx.createRadialGradient(910, 1730, 0, 910, 1730, 540);
    rg.addColorStop(0, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    const r = rng(seed);
    for (let i = 0; i < 48; i++) {
      const x = r() * W, y = r() * H;
      ctx.beginPath(); ctx.arc(x, y, 2 + r() * 3.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.35})`; ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      drawCuteSparkle(ctx, 46 + r() * 988, 34 + r() * 1852, 9 + r() * 15, { sparkle: '#FFFFFF', _noLine: true });
    }

    /* 부적포카 */
    const CX = 80, CY = 110, CW = 920, CH = 1640, CR = 78;
    ctx.save();
    ctx.shadowColor = 'rgba(80,70,90,0.24)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 18;
    rr(ctx, CX, CY, CW, CH, CR); ctx.fillStyle = pal.card[0]; ctx.fill();
    ctx.restore();

    ctx.save();
    rr(ctx, CX, CY, CW, CH, CR); ctx.clip();
    const cg = ctx.createLinearGradient(0, CY, 0, CY + CH);
    cg.addColorStop(0, pal.card[0]); cg.addColorStop(1, pal.card[1]);
    ctx.fillStyle = cg; ctx.fillRect(CX, CY, CW, CH);
    rg = ctx.createRadialGradient(CX + 130, CY + 130, 0, CX + 130, CY + 130, 720);
    rg.addColorStop(0, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(CX, CY, CW, CH);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (let yy = CY + 30; yy < CY + CH; yy += 46) {
      for (let xx = CX + 28; xx < CX + CW; xx += 46) {
        ctx.beginPath(); ctx.arc(xx, yy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // 안쪽 concave 프레임
    ctx.save();
    concaveFramePath(ctx, CX + 85, CY + 85, CW - 170, CH - 170, 70);
    ctx.strokeStyle = pal.line; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    // 네 모서리 장식
    const cor = 52;
    drawCornerMotif(ctx, CX + 96, CY + 92, cor, pal.motif, pal);
    drawCornerMotif(ctx, CX + CW - 96, CY + 92, cor, pal.motif, pal);
    drawCornerMotif(ctx, CX + 96, CY + CH - 92, cor, pal.motif, pal);
    drawCornerMotif(ctx, CX + CW - 96, CY + CH - 92, cor, pal.motif, pal);

    // 상단 둥근 한글 타이포
    drawBubbleText(ctx, kind.top, W / 2, CY + 318, 152, pal, 34);

    // 가운데 파스텔 캐릭터
    const chX = W / 2, chY = CY + 770;
    rg = ctx.createRadialGradient(chX, chY + 20, 40, chX, chY + 20, 330);
    rg.addColorStop(0, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(chX, chY + 20, 330, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(chX, chY);
    if (char.id === 'mint') drawDogTalisman(ctx, pal);
    else if (char.id === 'pink') drawSheepTalisman(ctx, pal);
    else if (char.id === 'lemon') drawCatTalisman(ctx, pal);
    else drawBunnyTalisman(ctx, pal);
    ctx.restore();
    // 반짝반짝 4각 별
    drawCuteSparkle(ctx, chX - 256, chY - 168, 40, pal);
    drawCuteSparkle(ctx, chX + 246, chY + 138, 34, pal);
    drawCuteSparkle(ctx, chX + 250, chY - 206, 22, pal);
    drawCuteSparkle(ctx, chX - 238, chY + 186, 22, pal);

    // 하단 둥근 한글 타이포
    drawBubbleText(ctx, kind.bottom, W / 2, CY + 1270, 152, pal, 34);

    // 이름 · 한 줄 소원 라벨
    const chipX = W / 2 - 300, chipW = 600, chipH = 130, chipY = CY + CH - 236;
    ctx.save();
    rr(ctx, chipX, chipY, chipW, chipH, 46);
    ctx.fillStyle = pal.chip; ctx.fill();
    ctx.strokeStyle = pal.line; ctx.lineWidth = 4.5; ctx.setLineDash([2, 13]); ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
    const nSize = fitSize(ctx, nm, F_CUTE, 400, 480, 50, 28);
    setFont(ctx, nSize, F_CUTE, 400);
    ctx.fillStyle = pal.line; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(nm, W / 2, chipY + 58);
    const wSize = fitSize(ctx, wish, F_SANS, 600, 500, 30, 19);
    setFont(ctx, wSize, F_SANS, 600);
    ctx.fillStyle = pal.line; ctx.globalAlpha = 0.84;
    ctx.fillText(wish, W / 2, chipY + 100);
    ctx.globalAlpha = 1;

    // 홀로그램 대각선 빛 반사
    ctx.save();
    ctx.translate(CX + CW / 2, CY + CH / 2); ctx.rotate(-0.46);
    [[-520, 120, 0.2], [-300, 54, 0.16], [40, 190, 0.12], [300, 60, 0.15], [470, 110, 0.11]].forEach(([off, bw, a], i) => {
      const lg = ctx.createLinearGradient(0, off, 0, off + bw);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, i % 2 ? `rgba(214,235,255,${a})` : `rgba(255,255,255,${a})`);
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(-1100, off, 2200, bw);
    });
    ctx.restore();
    // 카드 가장자리 하이라이트
    ctx.save(); rr(ctx, CX + 2.5, CY + 2.5, CW - 5, CH - 5, CR - 2.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
    ctx.restore();

    /* 카드 아래 주소 캡슐 배지 */
    urlBadge(ctx, opts.url || CARD_URL, {
      y: 1774, h: 82,
      fg: pal.line, ctaColor: hexAlpha(pal.line, 0.82), arrowColor: hexAlpha(pal.line, 0.82),
      fill: 'rgba(255,255,255,0.78)', stroke: pal.line, strokeW: 4.5,
      maxW: 860, ctaSize: 30, urlSize: 48, padX: 44
    });
    drawTracked(ctx, '2027 정미년 신년 운세 · 재미로 보는 운세', W / 2, 1892, { size: 21, family: F_SANS, weight: 600, color: pal.lineSoft, spacing: 1.4 });

    return canvas;
  }

  function safeName(s) {
    return String(s || '나').replace(/[\\/:*?"<>|\s]/g, '').slice(0, 12) || '나';
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error('이미지를 만들지 못했어요.')); return; }
          resolve(blob);
        }, 'image/png');
        return;
      }
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const bin = atob((dataUrl.split(',')[1]) || '');
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], { type: 'image/png' }));
      } catch (e) { reject(new Error('이미지를 만들지 못했어요.')); }
    });
  }

  /* 캔버스 → 미리보기(blobUrl) · 공유 시트(File) · 꾹 눌러 저장(dataUrl)에 함께 쓰는 자산 */
  async function toAsset(canvas, fileName) {
    const blob = await canvasToBlob(canvas);
    let file = null;
    try {
      if (typeof File !== 'undefined') file = new File([blob], fileName, { type: 'image/png' });
    } catch (e) { file = null; }
    return { canvas, blob, blobUrl: URL.createObjectURL(blob), dataUrl: '', file, fileName };
  }

  async function makeSingle(report, opts) {
    const canvas = document.createElement('canvas');
    await drawSingle(canvas, report, opts);
    return toAsset(canvas, `2027-saju-${safeName(report.name)}.png`);
  }

  async function makeCouple(comp, opts) {
    const canvas = document.createElement('canvas');
    await drawCouple(canvas, comp, opts);
    return toAsset(canvas, `2027-compat-${safeName(comp.aName)}-${safeName(comp.bName)}.png`);
  }

  async function makeName(res, opts) {
    const canvas = document.createElement('canvas');
    await drawName(canvas, res, opts);
    return toAsset(canvas, `2027-name-${safeName(res.aName)}-${safeName(res.bName)}.png`);
  }

  async function makeTalisman(opts) {
    const canvas = document.createElement('canvas');
    await drawTalisman(canvas, opts);
    return toAsset(canvas, `2027-talisman-${safeName(opts && opts.name)}.png`);
  }

  /* 보조 경로: 파일 앱으로 내려받기 (<a download>) */
  function downloadAsset(asset) {
    return new Promise((resolve) => {
      const a = document.createElement('a');
      a.href = asset.blobUrl || asset.dataUrl;
      a.download = asset.fileName || '2027-story-card.png';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
      resolve(asset.fileName);
    });
  }

  /* 기존 인터페이스 유지: 캔버스 → 바로 파일 다운로드 */
  async function downloadCanvas(canvas, fileName) {
    const asset = await toAsset(canvas, fileName);
    const out = await downloadAsset(asset);
    setTimeout(() => { try { URL.revokeObjectURL(asset.blobUrl); } catch (e) { /* ignore */ } }, 4000);
    return out;
  }

  async function saveSingle(report, opts) {
    const canvas = document.createElement('canvas');
    await drawSingle(canvas, report, opts);
    return downloadCanvas(canvas, `2027-saju-${safeName(report.name)}.png`);
  }

  async function saveCouple(comp, opts) {
    const canvas = document.createElement('canvas');
    await drawCouple(canvas, comp, opts);
    return downloadCanvas(canvas, `2027-compat-${safeName(comp.aName)}-${safeName(comp.bName)}.png`);
  }

  async function saveName(res, opts) {
    const canvas = document.createElement('canvas');
    await drawName(canvas, res, opts);
    return downloadCanvas(canvas, `2027-name-${safeName(res.aName)}-${safeName(res.bName)}.png`);
  }

  async function saveTalisman(opts) {
    const canvas = document.createElement('canvas');
    await drawTalisman(canvas, opts);
    return downloadCanvas(canvas, `2027-talisman-${safeName(opts && opts.name)}.png`);
  }

  return { drawSingle, drawCouple, drawName, drawTalisman, makeSingle, makeCouple, makeName, makeTalisman, downloadAsset, saveSingle, saveCouple, saveName, saveTalisman, ensureFonts, W, H, CARD_URL, TALISMAN_KINDS, TALISMAN_CHARS, renderPreview: { drawSingle, drawCouple, drawName, drawTalisman } };
})();
if (typeof window !== 'undefined') window.SajuCard = SajuCard;
