/* =========================================================
   2027 신년 사주 — 이름 천생연분 (한글 획수 이름 궁합 엔진)
   - 한글 음절을 초성·중성·종성으로 분해해 전통 한글 획수표로 글자 획수를 계산
   - 두 이름을 교차 배치 → 이웃한 두 수를 더해 1의 자리만 남기는 숫자 피라미드
   - 피라미드 마지막 두 자리가 천생연분 점수(00~99%, 00은 100점)
   - 같은 이름 조합은 항상 같은 결과 (결정적)
   ========================================================= */
const SajuName = (() => {
  'use strict';

  const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  // 전통 한글 획수표 (쌍자음·복합모음·겹받침 포함)
  const STROKE = {
    'ㄱ': 2, 'ㄲ': 4, 'ㄴ': 2, 'ㄷ': 3, 'ㄸ': 6, 'ㄹ': 5, 'ㅁ': 4, 'ㅂ': 4, 'ㅃ': 8, 'ㅅ': 2, 'ㅆ': 4, 'ㅇ': 1, 'ㅈ': 3, 'ㅉ': 6, 'ㅊ': 4, 'ㅋ': 3, 'ㅌ': 4, 'ㅍ': 4, 'ㅎ': 3,
    'ㅏ': 2, 'ㅐ': 3, 'ㅑ': 3, 'ㅒ': 4, 'ㅓ': 2, 'ㅔ': 3, 'ㅕ': 3, 'ㅖ': 4, 'ㅗ': 2, 'ㅘ': 4, 'ㅙ': 5, 'ㅚ': 3, 'ㅛ': 3, 'ㅜ': 2, 'ㅝ': 4, 'ㅞ': 5, 'ㅟ': 3, 'ㅠ': 3, 'ㅡ': 1, 'ㅢ': 2, 'ㅣ': 1,
    'ㄳ': 4, 'ㄵ': 5, 'ㄶ': 5, 'ㄺ': 7, 'ㄻ': 9, 'ㄼ': 9, 'ㄽ': 7, 'ㄾ': 9, 'ㄿ': 9, 'ㅀ': 8, 'ㅄ': 6
  };

  const EL_FALLBACK = ['목', '화', '토', '금', '수'];
  const EL_HANJA = ['木', '火', '土', '金', '水'];
  const EL_EASY_FALLBACK = ['나무', '불', '흙', '쇠', '물'];
  const EL_EASY_MAP = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  const easyEl = (key, idx) => (EL_EASY_MAP[key] || EL_EASY_FALLBACK[idx] || key);

  /* ---------- 한글 분해 · 획수 ---------- */
  function charInfo(ch) {
    const code = ch.codePointAt(0) - 0xAC00;
    if (!(code >= 0 && code < 11172)) return null;
    const ci = Math.floor(code / 588);
    const ji = Math.floor((code % 588) / 28);
    const jji = code % 28;
    const cho = CHO[ci], jung = JUNG[ji], jong = JONG[jji];
    const sCho = STROKE[cho], sJung = STROKE[jung], sJong = jong ? STROKE[jong] : 0;
    return { ch, cho, jung, jong, sCho, sJung, sJong, total: sCho + sJung + sJong };
  }

  function cleanName(raw) {
    const name = String(raw == null ? '' : raw).replace(/\s+/g, '');
    if (!name) return { ok: false, error: '이름을 적어 주세요.' };
    const chars = Array.from(name);
    if (chars.length < 2 || chars.length > 4) return { ok: false, error: '한글 이름을 2~4글자로 적어 주세요.' };
    for (const ch of chars) {
      if (!charInfo(ch)) return { ok: false, error: '한글 이름만 입력할 수 있어요. (예: 김철수)' };
    }
    return { ok: true, name };
  }

  /* ---------- 숫자 피라미드 ---------- */
  function pyramidRows(a, b) {
    const n = Math.max(a.length, b.length);
    const row0 = [];
    for (let i = 0; i < n; i++) {
      row0.push(i < a.length ? a[i] : 0);
      row0.push(i < b.length ? b[i] : 0);
    }
    const rows = [row0];
    let cur = row0;
    while (cur.length > 2) {
      const next = [];
      for (let i = 0; i < cur.length - 1; i++) next.push((cur[i] + cur[i + 1]) % 10);
      rows.push(next);
      cur = next;
    }
    return rows;
  }

  /* ---------- 케미 콘텐츠 ---------- */
  const BANDS = [
    { min: 90, key: 'destiny', kw: '천생연분',
      titles: ['천생연분 — 태어날 때부터 이름이 이어져 있던 사이', '운명적 천생연분 — 부르기만 해도 마음이 통하는 사이'],
      lines: ['{a}와 {b}, 두 이름을 나란히 놓으면 2027년 가장 따뜻한 불꽃이 피어요.', '이름만 불러도 마음이 훈훈해지는 조합 — 올해 두 사람에게 좋은 소식이 따라와요.'] },
    { min: 80, key: 'fate', kw: '운명급 케미',
      titles: ['운명급 인연 — 눈이 마주치면 공기의 온도가 달라지는 사이', '하늘이 점지한 케미 — 이름을 부를 때마다 웃음이 번지는 사이'],
      lines: ['{a}와 {b}의 이름을 겹치면 반짝이는 불꽃이 보여요. 2027년은 두 사람의 해가 될 거예요.', '80을 훌쩍 넘는 이름 궁합 — 곁에 있을수록 기분이 좋아지는 조합이에요.'] },
    { min: 70, key: 'combo', kw: '환상의 콤비',
      titles: ['환상의 콤비 — 함께 있으면 웃음이 두 배로 커지는 사이', '찰떡 호흡 — 말하지 않아도 눈빛이 통하는 사이'],
      lines: ['{a}와 {b}, 이름의 온도가 딱 맞아요. 2027년엔 같이 시작한 일이 기분 좋게 풀려요.', '서로의 빈칸을 귀엽게 채워 주는 조합 — 자주 부르면 부를수록 좋아져요.'] },
    { min: 60, key: 'match', kw: '알고 보면 찰떡',
      titles: ['알고 보면 찰떡 — 이름처럼 성격도 은근히 닮은 사이', '은근한 케미 — 시간이 갈수록 더 가까워지는 사이'],
      lines: ['{a}와 {b}, 처음엔 몰랐는데 알고 보면 꽤 잘 맞는 조합이에요.', '천천히 가까워질수록 진해지는 사이 — 2027년엔 대화가 더 즐거워져요.'] },
    { min: 50, key: 'calm', kw: '잔잔한 인연',
      titles: ['잔잔한 인연 — 천천히 물들어 가는 사이', '따뜻한 동행 — 곁에 있으면 마음이 놓이는 사이'],
      lines: ['{a}와 {b}, 잔잔한 물결처럼 오래 가는 인연이에요. 서두르지 않아도 괜찮아요.', '올해는 서로를 알아 가는 데 집중해 보세요. 작은 대화가 큰 힘이 돼요.'] },
    { min: 40, key: 'spark', kw: '티격태격 케미',
      titles: ['티격태격 케미 — 다름이 매력으로 바뀌는 사이', '알콩달콩 — 투닥거릴수록 정이 드는 사이'],
      lines: ['{a}와 {b}, 표현 방식은 달라도 마음은 통하는 조합이에요. 한 번 더 웃어 넘겨 보세요.', '서로의 다른 점이 자극제가 되는 사이 — 싸우고 나면 더 가까워져요.'] },
    { min: 30, key: 'slow', kw: '느긋한 동반자',
      titles: ['느긋한 동반자 — 서로 다른 속도를 즐길 줄 아는 사이', '묘한 밸런스 — 한쪽이 이끌고 한쪽이 받쳐 주는 사이'],
      lines: ['{a}와 {b}, 속도는 다르지만 방향은 닮은 조합이에요. 맞춰 가는 재미가 있어요.', '조금만 기다려 주면 한 발 더 다가와 줄 사람 — 여유를 가져 보세요.'] },
    { min: 20, key: 'curious', kw: '묘하게 당기는 사이',
      titles: ['묘하게 당기는 인연 — 알면 알수록 새로운 면이 보이는 사이', '호기심 케미 — 이름을 자꾸 떠올리게 되는 사이'],
      lines: ['{a}와 {b}, 서로 다른 세계에서 온 두 사람 — 그래서 더 궁금한 조합이에요.', '한 끗 다른 온도지만, 그 온도차가 신선한 자극이 돼요.'] },
    { min: 10, key: 'challenge', kw: '노력형 인연',
      titles: ['도전적 인연 — 한 끗 차이로 가까워지는 사이', '천천히 열리는 사이 — 노력한 만큼 깊어지는 조합'],
      lines: ['{a}와 {b}, 겉보기 점수보다 중요한 건 마음의 온도예요. 2027년은 한 번 더 다가가 볼 해!', '어긋나는 만큼 서로를 배울 게 많은 사이 — 솔직한 대화가 열쇠예요.'] },
    { min: 0, key: 'mystery', kw: '묘한 발견',
      titles: ['묘한 인연 — 이름만으로는 다 못 담는 사이', '알수록 새로운 조합 — 오늘부터 서로를 탐구해 볼까요?'],
      lines: ['{a}와 {b}, 이름 궁합은 재미로 보고 진짜 궁합은 두 사람이 만들어 가는 거예요.', '점수보다 중요한 건 함께하는 시간! 작은 안부 한마디로 시작해 보세요.'] }
  ];

  const REL_SHORT = { same: '닮은 케미', gen: '시너지 케미', ctrl: '톡톡 케미' };
  const REL_SENTENCE = {
    same: '두 사람의 기운이 닮아서 편하게 통하는 조합이에요',
    gen: '한쪽이 키워 주고 한쪽이 피어나는, 좋은 기운이 흐르는 조합이에요',
    ctrl: '서로 부딪히며 자극을 주고받는 조합이에요'
  };
  const YEAR_LINES = {
    same: '같은 불씨가 만나 더 크게 타오르는 한 해예요',
    gen: '서로의 장점이 1.5배로 커지는 한 해예요',
    ctrl: '긴장 속에서도 서로가 한 뼘씩 자라는 한 해예요'
  };
  const YEAR_KEYWORDS = ['2027년의 불씨', '붉은 양의 해', '2027 함께 피는 꽃', '운명의 붉은 실', '2027년 좋은 기운'];

  const REWARD_ATTRACTION = {
    same: {
      title: '닮아서 편안한 사람',
      body: '둘 다 같은 계열의 기운이라 반응하는 방식이 비슷해요. 내가 웃는 타이밍에 같이 웃어 주고, 말하지 않아도 마음이 통해요.'
    },
    gen: {
      title: '서로 다른 기운이 딱 맞아떨어져요',
      body: '두 사람의 기운이 서로를 살려 주는 조합이에요. 옆에 있으면 마음이 놓이고, 말 안 해도 원하는 걸 알아채는 편이에요.'
    },
    ctrl: {
      title: '정반대라서 더 눈이 가요',
      body: '두 사람의 기운이 서로 자극을 주는 사이예요. 내가 못 하는 걸 가볍게 해내는 모습에 자꾸 눈이 가고, 같이 있으면 지루할 틈이 없어요.'
    }
  };
  const REWARD_TIPS = {
    same: [
      '가끔은 나와 다른 의견을 일부러 물어보기. 다르다는 걸 알수록 더 친해져요.',
      '둘만의 공통 관심사 하나를 정해서 같이 해 보기. 주말에 하나씩 같이 도전!',
      '하루에 한 번 짧은 카톡이라도 주고받기. 사소한 안부가 사이를 지켜 줘요.'
    ],
    gen: [
      '가벼운 약속 하나 만들기 — 밥 한 끼, 카페 한 번부터 시작!',
      '고마운 일이 있으면 말로 꼭 표현하기. "고마워" 한마디가 케미를 두 배로 키워요.',
      '2027년엔 서로의 취미 하나씩 배워 보기. 같이 하면 훨씬 더 친해져요.'
    ],
    ctrl: [
      '서로 다른 점을 고치려 하지 말고 "그럴 수도 있지" 하고 한 번 웃어 넘기기.',
      '싸우기 직전엔 한 박자 쉬고 "왜 그렇게 생각했어?"를 먼저 물어 보기.',
      '좋아하는 걸 하나씩 교환해 보기. 서로의 세계를 구경하면 훨씬 가까워져요.'
    ]
  };

  function withWa(name) {
    if (typeof Saju !== 'undefined' && Saju.particle) return Saju.particle(name, '와');
    return name + '와';
  }

  /* ---------- 유틸 ---------- */
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(str) {
    let h = 2166136261;
    for (const ch of str) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];

  /* ---------- 초대 링크 (?n=) ---------- */
  function b64uEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64uDecode(str) {
    let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function encodeName(name) {
    return b64uEncode(JSON.stringify(String(name)));
  }
  function decodeName(code) {
    try {
      const v = JSON.parse(b64uDecode(code));
      const s = typeof v === 'string' ? v : (Array.isArray(v) ? String(v[0] || '') : '');
      const c = cleanName(s);
      return c.ok ? c.name : null;
    } catch (e) { return null; }
  }

  /* ---------- 메인: 이름 천생연분 ---------- */
  function calc(aRaw, bRaw) {
    const ca = cleanName(aRaw);
    if (!ca.ok) throw new Error(ca.error);
    const cb = cleanName(bRaw);
    if (!cb.ok) throw new Error(cb.error);
    const aName = ca.name, bName = cb.name;

    const aInfos = Array.from(aName).map(charInfo);
    const bInfos = Array.from(bName).map(charInfo);
    const aStrokes = aInfos.map(i => i.total);
    const bStrokes = bInfos.map(i => i.total);
    const rows = pyramidRows(aStrokes, bStrokes);

    const last = rows[rows.length - 1];
    const rawPct = last[0] * 10 + last[1];
    const score = rawPct === 0 ? 100 : rawPct; // 00은 100점(천생연분) 처리
    const band = BANDS.find(b => score >= b.min) || BANDS[BANDS.length - 1];

    const seed = (hashStr(aName + '×' + bName) ^ 0x2027C0DE) >>> 0;
    const r = rng(seed);
    const title = pick(band.titles, r);
    const oneLine = pick(band.lines, r)
      .replace(/\{a\}와/g, withWa(aName))
      .replace(/\{a\}/g, aName)
      .replace(/\{b\}/g, bName);

    const aTotal = aStrokes.reduce((s, v) => s + v, 0);
    const bTotal = bStrokes.reduce((s, v) => s + v, 0);
    const elNames = (typeof Saju !== 'undefined' && Saju.EL_NAME) ? Saju.EL_NAME : EL_FALLBACK;
    const aEl = aTotal % 5, bEl = bTotal % 5;
    const rel = (typeof Saju !== 'undefined' && Saju.elRel) ? Saju.elRel(aEl, bEl) : 'same';
    const relGroup = rel === 'same' ? 'same' : (rel === 'generates' || rel === 'generated') ? 'gen' : 'ctrl';

    const yearKw = pick(YEAR_KEYWORDS, r);
    const aEasy = easyEl(elNames[aEl], aEl), bEasy = easyEl(elNames[bEl], bEl);
    const keywords = [band.kw, `${aEasy}×${bEasy} ${REL_SHORT[relGroup]}`, yearKw];
    const fortune = `${aName}의 이름 기운은 ${aEasy}, ${bName}의 이름 기운은 ${bEasy} — ${REL_SENTENCE[relGroup]}. 2027년에는 ${YEAR_LINES[relGroup]}.`;

    const attr = REWARD_ATTRACTION[relGroup];
    const attraction = attr.body.replace(/^둘 다 같은 계열의 기운이라/, `둘 다 ${aEasy} 기운이라`);
    const tip = pick(REWARD_TIPS[relGroup], r);
    const reward = {
      attractionTitle: attr.title,
      attraction,
      tipTitle: '오늘부터 하나만 해보기',
      tip
    };

    return {
      version: 1,
      aName, bName,
      aInfos, bInfos,
      aStrokes, bStrokes,
      aTotal, bTotal,
      rows,
      rawPct, score,
      bandKey: band.key, bandLabel: band.kw,
      title, oneLine, keywords, fortune, reward,
      a: { el: aEl, elName: elNames[aEl], easyEl: aEasy, elHanja: EL_HANJA[aEl], stem: aEl * 2 + (aTotal % 2), total: aTotal },
      b: { el: bEl, elName: elNames[bEl], easyEl: bEasy, elHanja: EL_HANJA[bEl], stem: bEl * 2 + (bTotal % 2), total: bTotal },
      seed
    };
  }

  return {
    CHO, JUNG, JONG, STROKE, BANDS,
    charInfo, cleanName, pyramidRows, calc,
    encodeName, decodeName
  };
})();
if (typeof window !== 'undefined') window.SajuName = SajuName;
