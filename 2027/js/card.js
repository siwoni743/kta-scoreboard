/* =========================================================
   2027 신년 사주·궁합 — 인스타 스토리 카드 (1080 × 1920 PNG)
   ========================================================= */
const SajuCard = (() => {
  'use strict';

  const W = 1080, H = 1920;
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

  async function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const jobs = [
      document.fonts.load('40px MaruBuriBold', SAMPLE),
      document.fonts.load('40px MaruBuri', SAMPLE),
      document.fonts.load('300 40px Outfit', '2027 0123456789'),
      document.fonts.load('400 40px Outfit', '2027 0123456789'),
      document.fonts.load('500 40px Outfit', '2027 0123456789'),
      document.fonts.load('600 40px Outfit', '2027 0123456789'),
      document.fonts.load('400 30px "Pretendard Variable"', SAMPLE),
      document.fonts.load('500 30px "Pretendard Variable"', SAMPLE),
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

  function footer(ctx, url, brand) {
    drawTracked(ctx, brand || '2027 신년 운세', W / 2, 1738, { size: 25, family: F_SANS, weight: 500, color: C.goldDim, spacing: 3 });
    drawTracked(ctx, url, W / 2, 1790, { size: 27, family: F_NUM, weight: 500, color: C.creamDim, spacing: 0.6 });
    drawTracked(ctx, '재미로 보는 2027 신년 운세', W / 2, 1832, { size: 21, family: F_SANS, weight: 400, color: 'rgba(247,241,227,0.32)', spacing: 1.5 });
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

    footer(ctx, opts.url || 'siwoni743.github.io/kta-scoreboard/2027/', '2027 신년 사주 · 궁합');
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
    footer(ctx, opts.url || 'siwoni743.github.io/kta-scoreboard/2027/', '2027 신년 궁합');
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

    footer(ctx, opts.url || 'siwoni743.github.io/kta-scoreboard/2027/', '2027 이름 천생연분');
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

  return { drawSingle, drawCouple, drawName, makeSingle, makeCouple, makeName, downloadAsset, saveSingle, saveCouple, saveName, ensureFonts, W, H, renderPreview: { drawSingle, drawCouple, drawName } };
})();
if (typeof window !== 'undefined') window.SajuCard = SajuCard;
