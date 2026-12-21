/* =========================================================
   2027 정미년 신년 사주·궁합 엔진
   - 한국천문연구원(KASI) 음양력 데이터로 음력→양력 변환
   - 태양 황경(태양시) 기반 절기로 년주·월주 계산 (입춘·24절기 기준)
   - 일주는 율리우스일(JDN) 기반, 23시 이후는 자시(子時)로 다음 날 일주
   - 시주는 오서둔(五鼠遁), 오행은 천간+지지(지장간 가중치)로 산출
   ========================================================= */
const Saju = (() => {
  'use strict';

  const STEMS = [
    { ko: '갑', han: '甲', hanja: '甲', el: 0, yin: false, elName: '목' },
    { ko: '을', han: '乙', hanja: '乙', el: 0, yin: true,  elName: '목' },
    { ko: '병', han: '丙', hanja: '丙', el: 1, yin: false, elName: '화' },
    { ko: '정', han: '丁', hanja: '丁', el: 1, yin: true,  elName: '화' },
    { ko: '무', han: '戊', hanja: '戊', el: 2, yin: false, elName: '토' },
    { ko: '기', han: '己', hanja: '己', el: 2, yin: true,  elName: '토' },
    { ko: '경', han: '庚', hanja: '庚', el: 3, yin: false, elName: '금' },
    { ko: '신', han: '辛', hanja: '辛', el: 3, yin: true,  elName: '금' },
    { ko: '임', han: '壬', hanja: '壬', el: 4, yin: false, elName: '수' },
    { ko: '계', han: '癸', hanja: '癸', el: 4, yin: true,  elName: '수' }
  ];

  // 지지: el(본기 오행), hid(지장간 [천간인덱스, 가중치])
  const BRANCHES = [
    { ko: '자', hanja: '子', el: 4, animal: '쥐',  hid: [[9, 1]] },
    { ko: '축', hanja: '丑', el: 2, animal: '소',  hid: [[5, 0.6], [9, 0.3], [7, 0.1]] },
    { ko: '인', hanja: '寅', el: 0, animal: '호랑이', hid: [[0, 0.6], [2, 0.3], [4, 0.1]] },
    { ko: '묘', hanja: '卯', el: 0, animal: '토끼', hid: [[1, 1]] },
    { ko: '진', hanja: '辰', el: 2, animal: '용',  hid: [[4, 0.6], [1, 0.3], [9, 0.1]] },
    { ko: '사', hanja: '巳', el: 1, animal: '뱀',  hid: [[2, 0.6], [4, 0.3], [6, 0.1]] },
    { ko: '오', hanja: '午', el: 1, animal: '말',  hid: [[3, 0.7], [5, 0.3]] },
    { ko: '미', hanja: '未', el: 2, animal: '양',  hid: [[5, 0.6], [3, 0.3], [1, 0.1]] },
    { ko: '신', hanja: '申', el: 3, animal: '원숭이', hid: [[6, 0.6], [8, 0.3], [4, 0.1]] },
    { ko: '유', hanja: '酉', el: 3, animal: '닭',  hid: [[7, 1]] },
    { ko: '술', hanja: '戌', el: 2, animal: '개',  hid: [[4, 0.6], [7, 0.3], [3, 0.1]] },
    { ko: '해', hanja: '亥', el: 4, animal: '돼지', hid: [[8, 0.7], [0, 0.3]] }
  ];

  const ELS = [
    { key: '목', easy: '나무', hanja: '木', color: '#72B08F', label: '성장 · 시작', tip: '새로운 걸 시작하는 힘' },
    { key: '화', easy: '불', hanja: '火', color: '#E86A4C', label: '열정 · 표현', tip: '열정과 표현을 키우는 힘' },
    { key: '토', easy: '흙', hanja: '土', color: '#D6AC6C', label: '안정 · 중심', tip: '중심을 잡아 주는 안정의 힘' },
    { key: '금', easy: '쇠', hanja: '金', color: '#DCD5C3', label: '결단 · 정리', tip: '결단하고 정리하는 힘' },
    { key: '수', easy: '물', hanja: '水', color: '#7595DA', label: '지혜 · 유연', tip: '지혜롭게 유연하게 흐르는 힘' }
  ];

  const EL_NAME = ['목', '화', '토', '금', '수'];
  const EL_IDX = { 목: 0, 화: 1, 토: 2, 금: 3, 수: 4 };
  // 한자·오행 용어 대신 쓰는 쉬운 말
  const EL_EASY = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  const EL_MANY_TIP = {
    목: '나무 기운이 많아서 새로운 걸 시작하는 힘이 넘쳐요',
    화: '불 기운이 많아서 열정과 표현력이 넘쳐요',
    토: '흙 기운이 많아서 마음이 든든하고 믿음직해요',
    금: '쇠 기운이 많아서 결단이 빠르고 정리를 잘해요',
    수: '물 기운이 많아서 생각이 깊고 유연해요'
  };
  const EL_LACK_TIP = {
    목: '나무 기운을 채우면 새로운 걸 시작할 용기가 생겨요',
    화: '불 기운을 채우면 열정과 표현력이 올라가요',
    토: '흙 기운을 채우면 마음이 한결 편안해져요',
    금: '쇠 기운을 채우면 결단력이 생겨요',
    수: '물 기운을 채우면 머리가 맑아지고 유연해져요'
  };

  // 10천간 별 상(象) — 쉽게 말한 성격 이름이 앞, 원래 이름(title)은 보조
  const DAY_MASTERS = [
    {
      title: '봄날의 큰 나무', easyTitle: '큰 나무 같은 성격', nick: '큰 나무', like: '큰 나무처럼 든든한',
      emoji: '🌳', tag: '리더십 · 성장 · 추진력',
      desc: '하늘을 향해 쭉 뻗는 나무처럼, 마음먹으면 끝까지 밀고 나가는 타입이에요. 친구한테 그늘을 나눠 주는 넉넉함도 있어요.'
    },
    {
      title: '유연한 꽃과 덩굴', easyTitle: '꽃과 덩굴 같은 성격', nick: '꽃과 덩굴', like: '꽃처럼 부드러운',
      emoji: '🌿', tag: '섬세함 · 적응력 · 매력',
      desc: '바람이 불면 살짝 몸을 낮췄다가 결국엔 꽃을 피우는 덩굴처럼, 부드러운데 속은 단단한 타입이에요.'
    },
    {
      title: '한낮의 태양', easyTitle: '태양 같은 성격', nick: '태양', like: '태양처럼 밝은',
      emoji: '☀️', tag: '열정 · 표현 · 밝음',
      desc: '어디에 있든 눈에 띄는 타입이에요. 기분이 얼굴에 그대로 나오고, 주위 사람 기분까지 환하게 만들어 줘요.'
    },
    {
      title: '어둠을 밝히는 촛불', easyTitle: '촛불 같은 성격', nick: '촛불', like: '촛불처럼 따뜻한',
      emoji: '🕯️', tag: '감성 · 집중 · 따뜻함',
      desc: '작지만 오래 빛나는 촛불처럼, 좋아하는 것에 푹 빠지고 소중한 사람 곁을 조용히 밝혀 주는 타입이에요.'
    },
    {
      title: '흔들림 없는 큰 산', easyTitle: '큰 산 같은 성격', nick: '큰 산', like: '큰 산처럼 믿음직한',
      emoji: '⛰️', tag: '안정 · 신뢰 · 포용',
      desc: '쉽게 흔들리지 않는 든든한 타입이에요. 힘든 일이 있어도 곁에 있으면 왠지 다 잘될 것 같은 기분이 들어요.'
    },
    {
      title: '생명을 키우는 논밭', easyTitle: '논밭 같은 성격', nick: '논밭', like: '논밭처럼 넉넉한',
      emoji: '🌾', tag: '배려 · 현실감 · 섬세함',
      desc: '무엇이든 심으면 잘 자라게 해 주는 기름진 흙처럼, 주변을 조용히 살피고 챙겨 주는 다정한 타입이에요.'
    },
    {
      title: '단단한 명검', easyTitle: '강철 검 같은 성격', nick: '강철 검', like: '강철 검처럼 의리 있는',
      emoji: '⚔️', tag: '결단 · 의리 · 추진력',
      desc: '한 번 마음먹으면 칼처럼 곧게 나가는 타입이에요. 옳고 그름이 분명하고, 한번 정든 사람은 끝까지 챙겨요.'
    },
    {
      title: '빛나는 보석', easyTitle: '보석 같은 성격', nick: '보석', like: '보석처럼 빛나는',
      emoji: '💎', tag: '세련됨 · 직관 · 완벽',
      desc: '빛을 머금은 원석처럼 감각이 예민하고 보는 눈이 좋은 타입이에요. 완벽을 향한 고집이 오히려 매력이에요.'
    },
    {
      title: '막힘없는 큰 바다', easyTitle: '큰 바다 같은 성격', nick: '큰 바다', like: '큰 바다처럼 시원한',
      emoji: '🌊', tag: '큰 그림 · 지혜 · 자유',
      desc: '작은 일에 얽매이지 않고 크게 흐르는 타입이에요. 생각이 깊고, 어디서든 길을 찾아내요.'
    },
    {
      title: '봄을 깨우는 이슬비', easyTitle: '봄비 같은 성격', nick: '봄비', like: '봄비처럼 다정한',
      emoji: '🌧️', tag: '공감 · 상상력 · 잔잔함',
      desc: '조용히 내려와 세상을 촉촉하게 적시는 봄비처럼, 사람 마음을 잘 알아주고 상상력이 풍부한 타입이에요.'
    }
  ];

  // 2027년 기운을 십신(비견·편재…) 대신 쉬운 말로
  const TEN_GOD_2027 = {
    '비견': { label: '내 편이 늘어나는 해', desc: '친구와 같이 하면 일이 두 배로 잘 풀리고, 내가 앞장설 기회도 많아져요.' },
    '겁재': { label: '승부욕이 타오르는 해', desc: '빨리 움직이는 만큼 기회도 빨리 와요. 다만 쓸 돈도 같이 늘어나니 충동 결제만 조심!' },
    '식신': { label: '재능이 돈이 되는 해', desc: '표현하고 만들수록 좋은 일이 생겨요. 좋아하는 걸 SNS에 올리거나 직접 만들어 보면 복이 따라와요.' },
    '상관': { label: '재치가 빛나는 해', desc: '톡톡 튀는 아이디어와 말솜씨가 빛나요. 다만 농담이 너무 세면 상처가 될 수 있으니 말조심만!' },
    '편재': { label: '뜻밖의 행운이 오는 해', desc: '계획에 없던 행운이나 기회가 툭 들어와요. 크게 쓰는 돈도 같이 늘 수 있으니 지갑은 단단히!' },
    '정재': { label: '차곡차곡 모으는 해', desc: '꾸준히 번 돈이 소소하게 쌓이는 해예요. 작은 아르바이트나 용돈 관리가 최고의 재테크!' },
    '편관': { label: '도전이 나를 키우는 해', desc: '압박과 책임감이 커지지만, 부딪혀 보면 한 단계 더 단단해져요. 힘든 만큼 실력도 늘어요.' },
    '정관': { label: '인정받는 해', desc: '규칙을 지키고 성실하게 하면 주변에서 인정받아요. 학교생활이나 시험에 좋은 해예요.' },
    '편인': { label: '직관이 트이는 해', desc: '남들이 생각 못 한 아이디어가 톡톡 튀어나와요. 다만 생각이 너무 많아지면 밤잠이 달아날 수 있어요.' },
    '정인': { label: '배움이 따르는 해', desc: '배움과 좋은 스승, 내 편이 따라와요. 시험·자격증·공부에 특히 좋은 해예요.' }
  };

  const TEN_GOD_SHORT = {
    '비견': '내 편', '겁재': '승부욕', '식신': '재능', '상관': '재치',
    '편재': '뜻밖의 행운', '정재': '차곡차곡', '편관': '도전', '정관': '인정',
    '편인': '직관', '정인': '배움'
  };

  const LUCKY = [
    { color: '초록색', hex: '#6FA98B', number: 3, direction: '동쪽',
      action: '아침에 창문 열고 햇살 5분 쬐기 · 책상 위에 화분 하나 들이기', item: '초록색 소품' },
    { color: '빨간색', hex: '#E2603F', number: 2, direction: '남쪽',
      action: '좋아하는 사람에게 먼저 안부 보내기 · 붉은색 소품 하나 챙기기', item: '붉은색 립밤·양말' },
    { color: '베이지색', hex: '#D9B77A', number: 5, direction: '남서쪽',
      action: '방 한쪽 비우기 · 미뤄 둔 일 하나를 오늘 안에 끝내기', item: '베이지색 노트' },
    { color: '아이보리색', hex: '#EDE6D6', number: 4, direction: '서쪽',
      action: '안 쓰는 물건 세 가지 정리하기 · 흰색·실버 소품 매치하기', item: '실버 액세서리' },
    { color: '파란색', hex: '#5B7BD5', number: 1, direction: '북쪽',
      action: '잠들기 전 물 한 잔 마시기 · 내일 할 일 세 줄 적어 두기', item: '파란색 필통·파우치' }
  ];

  const SECRET_OPPORTUNITY = [
    '새로 시작하는 공부·자격증·프로젝트',
    '무대·발표·SNS처럼 사람들 앞에 나서는 일',
    '아르바이트·용돈 관리처럼 기반을 단단히 다지는 일',
    '방 정리·가계부·할 일 정리처럼 어질러진 걸 끝내는 일',
    '새 친구·모임·여행처럼 낯선 곳에서 이어지는 인연'
  ];

  const TALISMAN = {
    목: '망설이면 3일 안에 Go! 일단 시작하면 이겨요',
    화: '먼저 웃고 먼저 연락하면 내 편이 늘어요',
    토: '천천히 가도 괜찮아요. 꾸준함이 이겨요',
    금: '정리 한 번이 운을 불러요. 미뤄 둔 1개 끝내기!',
    수: '생각보다 한 박자 빠른 연락이 복을 불러요'
  };

  /* ---------- 유틸 ---------- */
  const mod = (n, m) => ((n % m) + m) % m;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = n => String(n).padStart(2, '0');

  function hashInt(n) {
    n = n >>> 0;
    n = (n ^ 61) ^ (n >>> 16);
    n = (n + (n << 3)) | 0;
    n = n ^ (n >>> 4);
    n = Math.imul(n, 0x27d4eb2d);
    n = n ^ (n >>> 15);
    return n >>> 0;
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
  const pick = (arr, rf) => {
    const v = (typeof rf === 'function') ? rf() : rf;
    return arr[Math.floor(v * arr.length) % arr.length];
  };
  // 받침에 맞춰 조사 선택: particle('시원','이') → '시원이', particle('지민','이') → '지민이'…
  // mode: '이'(이/가) '은'(은/는) '을'(을/를) '와'(와/과) '아'(아/야) '으로'(으로/로)
  function particle(name, mode) {
    const s = String(name || '');
    const code = s.charCodeAt(s.length - 1);
    const isHangul = code >= 0xAC00 && code <= 0xD7A3;
    const batchim = isHangul && ((code - 0xAC00) % 28 !== 0);
    const map = {
      '이': batchim ? '이' : '가',
      '은': batchim ? '은' : '는',
      '을': batchim ? '을' : '를',
      '와': batchim ? '과' : '와',
      '아': batchim ? '아' : '야',
      '으로': batchim ? '으로' : '로'
    };
    return s + (map[mode] || '');
  }

  /* ---------- 음력 → 양력 (KASI 데이터) ---------- */
  const LUN_MIN_YEAR = 1930;
  const LUN_MAX_YEAR = 2049;
  const _lunCum = {};
  const _solCum = {};

  function lunarData(year) {
    const v = KOREAN_LUNAR_DATA[year - LUNAR_BASE_YEAR];
    if (v === undefined) throw new Error('음력 데이터 범위를 벗어난 연도입니다.');
    return v >>> 0;
  }
  function lunarInterMonth(d) { return (d >>> 12) & 0x0F; }
  function lunarDaysInYear(year) { return (lunarData(year) >>> 17) & 0x1FF; }
  function isSolarLeapYearData(d) { return ((d >>> 30) & 0x01) > 0; }
  function solarDaysInYear(year) { return isSolarLeapYearData(lunarData(year)) ? 366 : 365; }

  function lunarMonthDays(year, month, isInter) {
    const d = lunarData(year);
    if (isInter === true && lunarInterMonth(d) === month) {
      return ((d >>> 16) & 0x01) > 0 ? 30 : 29;
    }
    if (isInter === false || isInter === undefined) {
      return ((d >>> (12 - month)) & 0x01) > 0 ? 30 : 29;
    }
    // isInter true but month isn't the leap month → normal month length
    return ((d >>> (12 - month)) & 0x01) > 0 ? 30 : 29;
  }
  function daysBeforeLunarYear(year) {
    if (year < LUNAR_BASE_YEAR) return 0;
    if (_lunCum[year] != null) return _lunCum[year];
    let s = 0;
    for (let y = LUNAR_BASE_YEAR; y <= year; y++) s += lunarDaysInYear(y);
    _lunCum[year] = s;
    return s;
  }
  function daysBeforeSolarYear(year) {
    if (year < LUNAR_BASE_YEAR) return 0;
    if (_solCum[year] != null) return _solCum[year];
    let s = 0;
    for (let y = LUNAR_BASE_YEAR; y <= year; y++) s += solarDaysInYear(y);
    _solCum[year] = s;
    return s;
  }
  function lunarAbsDays(year, month, day, isInter) {
    const d = lunarData(year);
    let days = daysBeforeLunarYear(year - 1) + day;
    for (let bm = 1; bm <= month - 1; bm++) days += lunarMonthDays(year, bm, false);
    const im = lunarInterMonth(d);
    if (im > 0 && im < month) days += lunarMonthDays(year, im, true);
    if (isInter === true && im === month) days += lunarMonthDays(year, month, false);
    return days;
  }
  const SOLAR_LUNAR_DIFF = 43;
  const SOLAR_MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function solarDaysInMonth(year, month) {
    const d = lunarData(year);
    if (month === 2 && isSolarLeapYearData(d)) return 29;
    return SOLAR_MONTH_DAYS[month - 1];
  }
  function solarAbsDays(year, month, day) {
    let days = daysBeforeSolarYear(year - 1) + day;
    for (let bm = 1; bm <= month - 1; bm++) days += solarDaysInMonth(year, bm);
    return days - SOLAR_LUNAR_DIFF;
  }
  function lunarToSolar(ly, lm, ld, isInter) {
    if (!(ly >= LUN_MIN_YEAR && ly <= LUN_MAX_YEAR)) return null;
    if (!(lm >= 1 && lm <= 12) || !(ld >= 1)) return null;
    const d = lunarData(ly);
    const im = lunarInterMonth(d);
    const leap = !!isInter;
    if (leap && im !== lm) return null;
    if (ld > lunarMonthDays(ly, lm, leap)) return null;
    const abs = lunarAbsDays(ly, lm, ld, leap);
    let sy = abs < solarAbsDays(ly + 1, 1, 1) ? ly : ly + 1;
    if (sy > 2050) return null;
    for (let m = 12; m >= 1; m--) {
      const a = solarAbsDays(sy, m, 1);
      if (abs >= a) return { y: sy, m, d: abs - a + 1 };
    }
    return null;
  }
  function solarToLunar(sy, sm, sd) {
    if (!(sy >= 1000 && sy <= 2050)) return null;
    const abs = solarAbsDays(sy, sm, sd);
    let ly = abs >= lunarAbsDays(sy, 1, 1, false) ? sy : sy - 1;
    const im = lunarInterMonth(lunarData(ly));
    for (let m = 12; m >= 1; m--) {
      const start = lunarAbsDays(ly, m, 1, false);
      if (abs >= start) {
        let isInter = false;
        let startDay = start;
        if (im === m) {
          const leapStart = lunarAbsDays(ly, m, 1, true);
          if (abs >= leapStart) { isInter = true; startDay = leapStart; }
        }
        return { y: ly, m, d: abs - startDay + 1, isInter };
      }
    }
    return null;
  }
  function leapMonthOfLunarYear(year) {
    try { return lunarInterMonth(lunarData(year)); } catch (e) { return 0; }
  }
  function lunarMonthLength(year, month, isInter) {
    try { return lunarMonthDays(year, month, !!isInter); } catch (e) { return 29; }
  }

  /* ---------- 태양 황경 & 사주 원국 ---------- */
  function jdFromLocal(y, mo, d, h, mi) {
    return Date.UTC(y, mo - 1, d, h, mi) / 86400000 + 2440587.5 - 9 / 24;
  }
  // 겉보기 태양 황경(도, 0~360). Meeus 저정도 공식(오차 ≈ 0.01° ≒ 수 분).
  function solarLongitude(jd) {
    const T = (jd - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const Mr = M * Math.PI / 180;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
      + 0.000289 * Math.sin(3 * Mr);
    const lam = L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * Math.PI / 180);
    return ((lam % 360) + 360) % 360;
  }
  // 해당 양력 연도의 입춘(황경 315°) 시각 (UT 기준 JD)
  function ipchunJD(year) {
    let lo = jdFromLocal(year, 2, 1, 0, 0);
    let hi = jdFromLocal(year, 2, 10, 0, 0);
    for (let i = 0; i < 42; i++) {
      const mid = (lo + hi) / 2;
      if (solarLongitude(mid) < 315) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  // 절기 경계(황경 315°+30k) 표시용
  const MONTH_BRANCH_ORDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1]; // 인묘진사오미신유술해자축
  const MONTH_START_TERM = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'];

  function calcPillars(sy, sm, sd, h, mi) {
    const hasTime = (h !== null && h !== undefined);
    const hh = hasTime ? h : 12;
    const mm = hasTime ? mi : 0;
    const jd = jdFromLocal(sy, sm, sd, hh, mm);
    const lon = solarLongitude(jd);
    const order = Math.floor(mod(lon - 315, 360) / 30); // 0=인월 ... 11=축월
    // 입춘 전이면 사주상 전년도
    const sajuYear = (jd < ipchunJD(sy)) ? sy - 1 : sy;
    const yStem = mod(sajuYear - 4, 10);
    const yBranch = mod(sajuYear - 4, 12);
    const mBranch = MONTH_BRANCH_ORDER[order];
    const mStem = mod(yStem * 2 + order + 2, 10);

    // 일주: 23시 이후는 다음 날로
    let dy = sy, dm = sm, dd = sd;
    if (hasTime && h >= 23) {
      const nx = new Date(Date.UTC(sy, sm - 1, sd + 1));
      dy = nx.getUTCFullYear(); dm = nx.getUTCMonth() + 1; dd = nx.getUTCDate();
    }
    const jdn = Math.floor(Date.UTC(dy, dm - 1, dd, 12) / 86400000 + 2440587.5);
    const dayIdx = mod(jdn + 49, 60);
    const dStem = dayIdx % 10;
    const dBranch = dayIdx % 12;

    let hBranch = null, hStem = null;
    if (hasTime) {
      hBranch = Math.floor(((h + 1) % 24) / 2);
      hStem = mod(dStem * 2 + hBranch, 10);
    }
    return {
      hasTime, sajuYear, order, jd, lon,
      yearStem: yStem, yearBranch: yBranch,
      monthStem: mStem, monthBranch: mBranch,
      dayStem: dStem, dayBranch: dBranch,
      hourStem: hStem, hourBranch: hBranch,
      monthTerm: MONTH_START_TERM[order]
    };
  }

  function pillarKo(stem, branch) {
    if (stem === null || branch === null) return null;
    return STEMS[stem].ko + BRANCHES[branch].ko;
  }
  function pillarHanja(stem, branch) {
    if (stem === null || branch === null) return null;
    return STEMS[stem].hanja + BRANCHES[branch].hanja;
  }

  /* ---------- 오행 / 십신 ---------- */
  function elementWeights(p) {
    const w = [0, 0, 0, 0, 0];
    const list = [
      [p.yearStem, p.yearBranch],
      [p.monthStem, p.monthBranch],
      [p.dayStem, p.dayBranch]
    ];
    if (p.hasTime) list.push([p.hourStem, p.hourBranch]);
    for (const [st, br] of list) {
      w[STEMS[st].el] += 1;
      for (const [si, wt] of BRANCHES[br].hid) w[STEMS[si].el] += wt;
    }
    const total = w.reduce((a, b) => a + b, 0);
    return { weights: w, pct: w.map(x => +(x / total * 100).toFixed(1)), total };
  }

  function tenGod(dmStem, targetStem) {
    const a = STEMS[dmStem].el, b = STEMS[targetStem].el;
    const samePol = STEMS[dmStem].yin === STEMS[targetStem].yin;
    if (a === b) return samePol ? '비견' : '겁재';
    if ((a + 1) % 5 === b) return samePol ? '식신' : '상관';   // 내가 생함
    if ((a + 2) % 5 === b) return samePol ? '편재' : '정재';   // 내가 극함
    if ((a + 3) % 5 === b) return samePol ? '편관' : '정관';   // 나를 극함
    return samePol ? '편인' : '정인';                          // 나를 생함
  }

  function elRel(a, b) {
    if (a === b) return 'same';
    if ((a + 1) % 5 === b) return 'generates';   // a → b
    if ((b + 1) % 5 === a) return 'generated';   // b → a
    if ((a + 2) % 5 === b) return 'controls';    // a 극 b
    return 'controlled';                          // b 극 a
  }

  // 지지 관계: target(올해 未 등) vs natal
  const LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  const SANHE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  const CHONG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  const XING = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
  const HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  function pairIn(list, a, b) {
    return list.some(pr => (pr[0] === a && (pr[1] === b || (pr.length > 2 && pr[2] === b))) || (pr[0] === b && (pr[1] === a || (pr.length > 2 && pr[2] === a))));
  }
  function branchRel(target, natal) {
    if (target === natal) return { type: 'same', label: '같은 글자', score: 2 };
    if (pairIn(LIUHE, target, natal)) return { type: '六合', label: '육합', score: 12 };
    if (SANHE.some(g => g.includes(target) && g.includes(natal))) return { type: '三合', label: '삼합', score: 9 };
    if (pairIn(CHONG, target, natal)) return { type: '冲', label: '충', score: -12 };
    if (pairIn(XING, target, natal)) return { type: '刑', label: '형', score: -6 };
    if (pairIn(HAI, target, natal)) return { type: '害', label: '해', score: -5 };
    return { type: 'none', label: '무관', score: 0 };
  }

  const HEAVEN_COMBINE = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]]; // 갑기 을경 병신 정임 무계
  const HEAVEN_CLASH = [[0, 6], [1, 7], [2, 8], [3, 9]];           // 갑경 을신 병임 정계
  function stemRel(a, b) {
    if (pairIn(HEAVEN_COMBINE, a, b)) return { type: '合', label: '천간 합', score: 6 };
    if (pairIn(HEAVEN_CLASH, a, b)) return { type: '冲', label: '천간 충', score: -5 };
    return { type: 'none', label: '무관', score: 0 };
  }

  function favorable(p, pct) {
    const dmEl = STEMS[p.dayStem].el;
    const resource = mod(dmEl + 4, 5);
    const support = pct[dmEl] + pct[resource];
    const strong = support >= 42;
    let list;
    if (strong) {
      const output = mod(dmEl + 1, 5), wealth = mod(dmEl + 2, 5), officer = mod(dmEl + 3, 5);
      list = [officer, output, wealth];
    } else {
      list = [resource, dmEl];
    }
    // 부족한 순으로 정렬 (가장 필요한 기운이 앞)
    list = list.slice().sort((a, b) => pct[a] - pct[b]);
    const avoid = [0, 1, 2, 3, 4].filter(e => !list.includes(e)).sort((a, b) => pct[b] - pct[a]);
    return { dmEl, resource, strong, support, list, avoid, primary: list[0] };
  }

  /* ---------- 월별 운세 ---------- */
  // 2027 정미년 12개월의 월건 (1월=신축 ... 12월=임자)
  const MONTH_PILLARS_2027 = [
    [7, 1],  // 1월 신축
    [8, 2],  // 2월 임인
    [9, 3],  // 3월 계묘
    [0, 4],  // 4월 갑진
    [1, 5],  // 5월 을사
    [2, 6],  // 6월 병오
    [3, 7],  // 7월 정미
    [4, 8],  // 8월 무신
    [5, 9],  // 9월 기유
    [6, 10], // 10월 경술
    [7, 11], // 11월 신해
    [8, 0]   // 12월 임자
  ];
  const MONTH_PILLAR_NAMES = ['신축', '임인', '계묘', '갑진', '을사', '병오', '정미', '무신', '기유', '경술', '신해', '임자'];

  function monthScore(mIdx, p, fav, pct, r) {
    const [ms, mb] = MONTH_PILLARS_2027[mIdx];
    const sEl = STEMS[ms].el, bEl = BRANCHES[mb].el;
    let s = 54;
    s += favScoreOf(sEl, fav) * 0.8 + favScoreOf(bEl, fav) * 0.8;
    const rel = branchRel(mb, p.dayBranch);
    s += rel.score * 0.7;
    if (mIdx === 6) s += 3; // 7월 정미월 = 세운과 같은 기운(태세)
    s += (r() * 2 - 1) * 4.5;
    return Math.round(clamp(s, 34, 97));
  }
  function favScoreOf(el, fav) {
    if (el === fav.list[0]) return 12;
    if (el === fav.list[1]) return 8;
    if (el === fav.list[2]) return 5;
    if (fav.avoid[0] === el) return -8;
    if (fav.avoid[1] === el) return -4;
    return -6;
  }

  /* ---------- 운세 텍스트 ---------- */
  function scoreBand(s) { return s >= 85 ? 3 : s >= 72 ? 2 : s >= 60 ? 1 : 0; }

  function buildFortuneTexts(ctx) {
    const { scores, bestM, worstM, lucky, fav, ten, hasTime } = ctx;
    const best = bestM + '월', worst = worstM + '월';
    const luckEl = EL_EASY[EL_NAME[fav.primary]];
    const texts = {};

    // 돈운
    const wb = scoreBand(scores.wealth);
    texts.wealth = [
      `올해는 지출이 자꾸 새어 나가요. 갖고 싶은 게 생기면 하루만 재고 다시 결정하기! ${worst}만 지나면 숨통이 트여요.`,
      `큰 횡재보다는 아낀 사람이 이기는 해예요. 용돈·아르바이트비를 나눠서 쓰면 차곡차곡 쌓여요. ${lucky.color} 소품 하나가 팁을 불러 줄지도 몰라요.`,
      `들어오는 돈은 늘고 나가는 돈은 줄어드는 해예요. ${best}월쯤 뜻밖의 수입이나 좋은 거래가 들어와요. 충동 결제만 참으면 연말에 통장을 보며 뿌듯해져요.`,
      `${best}월엔 지갑이 활짝 열려요! 미뤄 뒀던 용돈·정산·거래에서 기분 좋은 소식이 와요. 욕심만 조금 참으면 연말에 웃으면서 통장을 확인하게 돼요.`
    ][wb];

    // 연애운
    const lb = scoreBand(scores.love);
    texts.love = [
      `타이밍이 살짝 어긋나는 해예요. 서운한 걸 참으면 오해가 커지니 짧게라도 말로 꺼내 주세요. ${worst}월엔 연락 간격을 조금만 줄여 보세요.`,
      `천천히, 그리고 꽤 깊어지는 해예요. 새 인연은 가벼운 약속에서 시작되고, 오래된 인연은 대화 한 번으로 금세 가까워져요. ${lucky.color} 아이템이 큐피드를 불러요.`,
      `눈이 마주치면 분위기가 달라지는 해예요. ${best}월 전후로 설레는 인연이 바로 가까이에 있어요. 먼저 연락하는 쪽이 오늘의 승자!`,
      `${best}월 무렵, 마음을 두드리던 사람이 진짜로 안으로 들어와요. 썸이든 연애든 열쇠는 '표현'! 좋으면 좋다고 말해 주세요.`
    ][lb];

    // 공부·일운
    const ab = scoreBand(scores.achieve);
    texts.achieve = [
      `집중력이 자꾸 딴짓을 하러 가요. 오늘 할 일은 세 개 이하로 줄이고, ${worst}월엔 마감을 미리미리 잡아 두세요. 작은 성공을 메모하면 기세가 붙어요.`,
      `꾸준한 사람이 이기는 해예요. 하루 30분 습관이 여름을 지나며 큰 차이를 만들어요. 완벽보다 '일단 제출'이 행운의 열쇠!`,
      `머리가 맑고 손이 빨라지는 해예요. 시험·자격증·프로젝트에서 실력이 증명돼요. ${best}월에 밀어붙이면 결과가 따라와요.`,
      `${best}월, 미뤄 뒀던 그 일이 드디어 내 이름으로 완성돼요. 주변 도움을 받아들이면 혼자 할 때보다 두 배 빠르게 끝나요.`
    ][ab];

    // 건강운
    const hb = scoreBand(scores.health);
    texts.health = [
      `몸이 보내는 신호가 자주 울리는 해예요. 무리한 밤샘과 자극적인 야식은 잠깐 쉬어 가기. ${best}월부터 가벼운 걷기로 리듬을 찾아 보세요.`,
      `특별히 아픈 데 없는 무난한 해예요. ${worst}월엔 물 자주 마시고 스트레칭만 챙겨도 컨디션이 한 단계 올라가요.`,
      `체력이 통장처럼 차곡차곡 쌓이는 해예요. 운동 시작하기 딱 좋아요. ${best}월에 잡은 수면 습관 하나가 연말까지 버텨 줘요.`,
      `몸이 먼저 행복해지는 해예요. 밥맛·잠·기분이 나란히 올라가요. ${best}월에 시작한 운동 한 가지가 올해 최고의 투자가 돼요.`
    ][hb];

    // 내 편 기운
    texts.luckEl = `2027년 당신에게 필요한 기운은 '${luckEl}'${hasTime ? '' : ' (태어난 시간을 몰라 그 부분은 뺀 기준)'}`;
    texts.tenGod = ten;
    return texts;
  }

  const SPOILERS = {
    wealth: [
      '{best}월, 지갑의 문이 스스로 열리는 해. 작은 씀씀이가 큰 복으로 돌아와요.',
      '2027년은 "차곡차곡"이 웃음으로 바뀌는 해. {best}월에 놓치면 아까운 기회가 찾아와요.',
      '{best}월에 웃는 얼굴로 통장을 확인하게 되는 해. 욕심만 조금 참으면요!'
    ],
    love: [
      '{best}월, 마음의 문을 두드리는 사람이 진짜로 안으로 들어오는 해.',
      '2027년은 눈이 마주칠 때마다 공기가 달라지는 해. {best}월엔 먼저 연락해 보세요.',
      '{best}월에 설레는 인연이 가까이에 와요. 올해의 열쇠는 솔직한 한마디!'
    ],
    achieve: [
      '{best}월, 미뤄 둔 그 일이 드디어 당신 이름으로 완성되는 해.',
      '2027년은 노력이 눈에 보이게 쌓이는 해. {best}월에 밀어붙이면 결과가 따라와요.',
      '{best}월에 실력이 증명되는 해. "일단 시작"이 올해의 마법 주문!'
    ],
    health: [
      '2027년은 몸이 먼저 행복해지는 해. {best}월에 시작한 습관 하나가 연말의 당신을 바꿔요.',
      '잠들면 회복되고 일어나면 가벼워지는 해. {best}월이 새로운 루틴의 시작점!',
      '{best}월, 컨디션의 봄이 찾아오는 해. 몸을 아껴 준 만큼 운도 따라와요.'
    ]
  };

  const SPOILERS_CALM = {
    wealth: [
      '{best}월, 작은 절약이 반짝이는 기회로 바뀌는 해. 욕심내지 않을수록 지갑이 편안해요.',
      '2027년은 \"쓰는 만큼 아껴야\" 웃는 해. {best}월에 들어온 기회를 차분히 챙겨 보세요.'
    ],
    love: [
      '{best}월, 무심코 지나쳤던 인연이 다시 눈에 들어오는 해. 서두르지 않을수록 깊어져요.',
      '2027년은 천천히 데워지는 관계가 오래가는 해. {best}월엔 연락 한 번을 용기내 보세요.'
    ],
    achieve: [
      '{best}월, 해오던 공부·일이 슬슬 결실을 맺는 해. 꾸준함이 이기는 사람이 웃어요.',
      '2027년은 한 계단씩 쌓이는 해. {best}월에 시작한 루틴 하나가 연말의 당신을 만들어요.'
    ],
    health: [
      '{best}월부터 몸의 리듬을 되찾는 해. 잘 먹고 잘 자는 게 올해 최고의 행운 버프!',
      '2027년은 체력을 저축하는 해. {best}월에 시작한 가벼운 걷기가 연말까지 버텨 줘요.'
    ]
  };

  const KW_POOL = ['도약', '선택과 집중', '뜻밖의 내 편', '완전 새로운 나', '정리의 힘', '한 번에 확', '느긋한 승리', '새로운 시작', '자신감 상승', '운의 흐름'];
  const KW_CAT = { wealth: '지갑 열림', love: '설레는 인연', achieve: '실력 증명', health: '컨디션 상승' };

  const MONTH_LINES = {
    high: [
      '{m}월 — 기세가 좋은 달! 작은 기회도 놓치지 말고 잡아요.',
      '{m}월 — 운이 내 편이에요. 먼저 다가가면 좋은 일이 생겨요.',
      '{m}월 — 에너지가 넘치는 달. 하고 싶던 일을 시작하기 좋아요.'
    ],
    mid: [
      '{m}월 — 무난하게 흘러가는 달. 평소 루틴을 지키면 이득이에요.',
      '{m}월 — 잔잔한 달. 주변을 챙기면 인연이 돌아와요.',
      '{m}월 — 평소대로만 해도 충분한 달. 무리하지 않아도 좋아요.'
    ],
    low: [
      '{m}월 — 잠깐 쉬어가는 달. 큰 결정은 다음 달로 미뤄요.',
      '{m}월 — 속도보다 방향을 점검할 달. 말조심이 행운의 열쇠!',
      '{m}월 — 회복이 필요한 달. 잘 먹고 잘 자는 게 최고의 전략!'
    ]
  };

  /* ---------- 2027 귀인 띠 · 짝꿍 유형 ---------- */
  const NOBLE_TIPS = [
    '새로운 시작과 배움에 기회가 트여요',
    '표현과 열정에 불이 붙어요',
    '안정과 신뢰가 쌓이며 실속이 생겨요',
    '결단과 정리하는 일에 운이 따라요',
    '지혜와 소통에서 길이 열려요'
  ];
  function calcNoble(p, fav) {
    const dmEl = STEMS[p.dayStem].el;
    const dmHanja = STEMS[p.dayStem].hanja;
    const favEl = fav.primary;
    // 음양을 짝지어 물상 대표 천간을 고른다 (일간이 음이면 양간, 양이면 음간)
    const stem = favEl * 2 + (STEMS[p.dayStem].yin ? 0 : 1);
    const master = DAY_MASTERS[stem];
    const elName = EL_NAME[favEl];

    // 귀인 띠: 일지·연지와 육합/삼합, 내게 필요한 기운을 채워 주는 지지를 우선
    let best = 0, bestScore = -Infinity, bestRel = branchRel(0, p.dayBranch);
    for (let b = 0; b < 12; b++) {
      const rDay = branchRel(b, p.dayBranch);
      const rYear = branchRel(b, p.yearBranch);
      const bel = BRANCHES[b].el;
      let sc = rDay.score * 1.0 + rYear.score * 0.5;
      if (fav.list.includes(bel)) sc += 6;
      if (elRel(bel, dmEl) === 'generates') sc += 5; // 지지 오행이 나를 생함
      if (b === 7) sc += 1.2; // 2027 未 기운 보너스
      if (b === p.yearBranch) sc -= 3;
      if (sc > bestScore) { bestScore = sc; best = b; bestRel = rDay; }
    }
    const nb = BRANCHES[best];
    let relationLabel, relationTip;
    if (bestRel.type === '六合') {
      relationLabel = '2027년 내 편 · 찰떡 짝꿍';
      relationTip = '나랑 찰떡같이 잘 맞는 띠';
    } else if (bestRel.type === '三合') {
      relationLabel = '2027년 내 편 · 환상의 짝팀';
      relationTip = '나와 팀을 이루면 시너지가 나는 띠';
    } else if (elRel(nb.el, dmEl) === 'generates') {
      relationLabel = '2027년 내 편 · 힘이 되어 주는 친구';
      relationTip = '내게 힘을 불어넣어 주는 띠';
    } else {
      relationLabel = '2027년 내 편 · 빈칸을 채워 주는 친구';
      relationTip = '내게 부족한 기운을 채워 주는 띠';
    }
    const easyEl = EL_EASY[EL_NAME[favEl]];
    const easyType = `${master.like} ${nb.animal}띠 친구`;
    const reason = `${nb.animal}띠는 ${relationTip}예요. 2027년엔 ${easyType}, 또는 ${easyEl} 기운이 강한 친구와 함께하면 ${NOBLE_TIPS[favEl]}.`;

    return {
      stem, stemHanja: STEMS[stem].hanja, stemKo: STEMS[stem].ko, elName, easyEl,
      title: master.title, easyTitle: master.easyTitle, nick: master.nick, like: master.like,
      emoji: master.emoji, tag: master.tag,
      branch: best, branchHanja: nb.hanja, branchKo: nb.ko, animal: nb.animal,
      relType: bestRel.type, relationLabel, relationTip, reason, easyType,
      display: `${easyType} (${nb.animal}띠 · ${easyEl} 기운)`
    };
  }

  /* ---------- 메인: 사주 리포트 ---------- */
  function calcReport(input) {
    const name = (input.name || '주인공').trim().slice(0, 12) || '주인공';
    const gender = input.gender === 'f' ? 'f' : 'm';
    const calendar = input.calendar === 'lunar' ? 'lunar' : 'solar';
    const leap = !!input.leap;
    let solar;
    if (calendar === 'lunar') {
      solar = lunarToSolar(input.y, input.m, input.d, leap);
      if (!solar) throw new Error('해당 날짜는 음력 달력에 없어요. 날짜를 다시 확인해 주세요.');
    } else {
      solar = { y: input.y, m: input.m, d: input.d };
      const chk = new Date(Date.UTC(solar.y, solar.m - 1, solar.d));
      if (chk.getUTCFullYear() !== solar.y || chk.getUTCMonth() + 1 !== solar.m || chk.getUTCDate() !== solar.d) {
        throw new Error('존재하지 않는 날짜예요. 날짜를 다시 확인해 주세요.');
      }
    }
    const hasTime = input.h !== null && input.h !== undefined;
    const h = hasTime ? clamp(Math.floor(input.h), 0, 23) : null;
    const mi = hasTime ? clamp(Math.floor(input.mi || 0), 0, 59) : null;

    const p = calcPillars(solar.y, solar.m, solar.d, h, mi);
    const { weights, pct } = elementWeights(p);
    const dmEl = STEMS[p.dayStem].el;
    const fav = favorable(p, pct);
    const master = DAY_MASTERS[p.dayStem];
    const zodiac = { animal: BRANCHES[p.yearBranch].animal, hanja: BRANCHES[p.yearBranch].hanja, ko: BRANCHES[p.yearBranch].ko };

    // 2027 정미년(丁未)
    const y2027Stem = 3, y2027Branch = 7; // 丁未
    const ten2027 = tenGod(p.dayStem, y2027Stem);
    const tenBranch2027 = tenGod(p.dayStem, 5); // 未의 본기 己
    const stemRelDay = stemRel(y2027Stem, p.dayStem);
    const stemRelYear = stemRel(y2027Stem, p.yearStem);
    const relDay = branchRel(y2027Branch, p.dayBranch);
    const relYear = branchRel(y2027Branch, p.yearBranch);

    // 결정적 난수 (생년월일시로만)
    const seedBase = hashInt(solar.y * 1000000 + solar.m * 10000 + solar.d * 100 + (hasTime ? h * 2 + (mi >= 30 ? 1 : 0) : 99));
    const seed = hashInt(seedBase ^ 0x2027C0DE);
    const r = rng(seed);
    const r2 = rng(hashInt(seed ^ 0x9E3779B9));

    const elMin = pct.indexOf(Math.min(...pct));
    const elMax = pct.indexOf(Math.max(...pct));
    const spread = pct[elMax] - pct[elMin];

    const relSum = relDay.score * 0.6 + relYear.score * 0.3 + stemRelDay.score * 0.5 + stemRelYear.score * 0.3;
    const ten = ten2027;
    const tCat = (arr) => arr.includes(ten);

    // ---- 4대 운세 점수 ----
    const wealthEl = mod(dmEl + 2, 5);
    let wealth = 60
      + (tCat(['편재', '정재']) ? 14 : tCat(['식신', '상관']) ? 9 : tCat(['비견', '겁재']) ? 2 : tCat(['정인', '편인']) ? 4 : -4)
      + (pct[wealthEl] - 14) * 0.35
      + favScoreOf(2, fav) * 0.5 + favScoreOf(1, fav) * 0.35
      + relSum * 0.35 + (r() * 2 - 1) * 4;
    wealth = Math.round(clamp(wealth, 46, 98));

    const loveEl = mod(dmEl + 3, 5);
    let love = 62
      + (tCat(['정관', '편관']) ? 10 : tCat(['정재', '편재']) ? 8 : tCat(['식신', '상관']) ? 9 : tCat(['정인', '편인']) ? 4 : 2)
      + (pct[loveEl] - 14) * 0.3
      + relDay.score * 0.9 + stemRelDay.score * 0.6
      + (fav.list.includes(1) ? 4 : 0) + (r() * 2 - 1) * 4.5;
    love = Math.round(clamp(love, 45, 98));

    let achieve = 62
      + (tCat(['정관', '편관']) ? 12 : tCat(['정인', '편인']) ? 10 : tCat(['식신', '상관']) ? 8 : 3)
      + (fav.list.includes(mod(dmEl + 3, 5)) ? 5 : 0)
      + (fav.list.includes(mod(dmEl + 4, 5)) ? 3 : 0)
      + (relDay.score > 0 ? 5 : -2) + stemRelDay.score * 0.4
      + (r() * 2 - 1) * 4;
    achieve = Math.round(clamp(achieve, 46, 98));

    let health = 76
      - spread * 0.28
      + (pct[elMin] >= 8 ? 6 : 0)
      + (fav.avoid[0] === 1 && pct[1] > 25 ? -7 : 2)
      + (favScoreOf(2, fav) >= 5 ? 4 : -3)
      + (hasTime ? 2 : 0) + (r() * 2 - 1) * 3.5;
    health = Math.round(clamp(health, 46, 97));

    const scores = { wealth, love, achieve, health };
    const scoreList = [['wealth', wealth], ['love', love], ['achieve', achieve], ['health', health]];
    scoreList.sort((a, b) => b[1] - a[1]);
    const topCat = scoreList[0][0];
    const lowCat = scoreList[scoreList.length - 1][0];

    // ---- 월별 운세 ----
    const mrng = rng(hashInt(seed ^ 0x51D3));
    const months = [];
    for (let i = 0; i < 12; i++) {
      const sc = monthScore(i, p, fav, pct, mrng);
      const [ms, mb] = MONTH_PILLARS_2027[i];
      months.push({
        m: i + 1,
        pillar: MONTH_PILLAR_NAMES[i],
        pillarHanja: STEMS[ms].hanja + BRANCHES[mb].hanja,
        stem: ms, branch: mb,
        score: sc,
        rel: branchRel(mb, p.dayBranch),
        ten: tenGod(p.dayStem, ms)
      });
    }
    let bestIdx = 0, worstIdx = 0;
    months.forEach((mo, i) => {
      if (mo.score > months[bestIdx].score) bestIdx = i;
      if (mo.score < months[worstIdx].score) worstIdx = i;
    });
    months[bestIdx].isBest = true;
    months[worstIdx].isWorst = true;
    const bestM = bestIdx + 1, worstM = worstIdx + 1;
    for (const mo of months) {
      const bandKey = mo.score >= 78 ? 'high' : mo.score >= 58 ? 'mid' : 'low';
      mo.band = bandKey;
      let line = pick(MONTH_LINES[bandKey], mrng).replace('{m}', mo.m).replace('{p}', mo.pillar);
      if (mo.isBest) line = `${mo.m}월 — 2027년 최고의 달! 밀어붙일수록 좋아요.`;
      if (mo.isWorst) line = `${mo.m}월 — 조심할 달. 큰 결정은 다음 달로 미뤄 두세요.`;
      mo.line = line;
    }
    const bestMObj = months[bestIdx], worstMObj = months[worstIdx];

    // ---- 행운 ----
    const luckyBase = LUCKY[fav.primary];
    const lucky = {
      el: EL_NAME[fav.primary],
      color: luckyBase.color, hex: luckyBase.hex, number: luckyBase.number,
      direction: luckyBase.direction, action: luckyBase.action, item: luckyBase.item
    };

    // ---- 텍스트 ----
    const texts = buildFortuneTexts({ scores, bestM, worstM, lucky, fav, ten, hasTime });

    const spoilerPool = scoreBand(scores[topCat]) >= 2 ? SPOILERS[topCat] : SPOILERS_CALM[topCat];
    const spoiler = pick(spoilerPool, r2).replace('{best}', bestM).replace('{worst}', worstM);

    // 키워드 3개
    const kwCandidates = [TEN_GOD_SHORT[ten2027], KW_CAT[topCat], pick(KW_POOL, r2), EL_EASY[EL_NAME[fav.primary]] + ' 기운'];
    const keywords = [];
    for (const k of kwCandidates) {
      if (k && !keywords.includes(k)) keywords.push(k);
      if (keywords.length === 3) break;
    }
    while (keywords.length < 3) {
      const k = pick(KW_POOL, r2);
      if (!keywords.includes(k)) keywords.push(k);
    }

    // ---- 잠금 해제 보상 (비밀 시크릿) ----
    const relType = relDay.type;
    let avoidType, avoidDesc;
    if (relType === '冲' || relType === '刑' || relType === '害') {
      avoidType = '기분대로 말을 툭 던지는 사람';
      avoidDesc = `말 한마디에 기분이 확 상하는 순간이 생기는 해예요. 특히 ${worstM}월엔 서운한 걸 한 박자 늦게 말로 꺼내는 게 관계를 지키는 비법!`;
    } else if (relType === '六合' || relType === '三合') {
      avoidType = '부탁을 당연하게 여기는 사람';
      avoidDesc = `주변이 나한테 기대는 일이 많아지는 해예요. 다 잘해 주다 지치지 않게, ${worstM}월엔 부탁을 하루 뒤에 답해도 괜찮아요.`;
    } else if (relType === 'same') {
      avoidType = '나랑 똑같기만 한 사람';
      avoidDesc = `편한 건 좋은데, 나와 똑같은 사람만 곁에 두면 새로운 걸 못 배워요. ${worstM}월엔 나와 다른 사람의 말도 한 번 들어 보세요.`;
    } else {
      avoidType = '내가 거절 못 하는 사람';
      avoidDesc = `에너지를 빼가는 사람은 늘 바빠 보이는 사람이 아니라, 내가 거절 못 하는 사람이에요. ${worstM}월엔 부탁을 하루 뒤에 답해도 괜찮아요. 반대로 ${bestM}월에 먼저 연락 온 사람은 놓치지 마세요.`;
    }
    const weekPick = pick(['첫째 주', '둘째 주', '셋째 주', '넷째 주'], r2);
    const chanceTitle = `2027년 ${bestM}월 ${weekPick} · ${SECRET_OPPORTUNITY[elMin]}`;
    const chanceDesc = `이때 뜻밖의 돈 아니면 좋은 기회가 툭 들어와요. "아직 준비 안 됐어"라며 미뤄 둔 일일수록 올해는 한 번 시도해 볼 만해요.`;
    const favKey = EL_NAME[fav.primary];
    const talisman = TALISMAN[favKey];
    const talismanSub = `${EL_EASY[favKey]} 기운 · 행운 아이템 '${lucky.item}'을 곁에 두면 기운이 더 세져요.`;
    const reward = { avoidType, avoidDesc, chanceTitle, chanceDesc, talisman, talismanSub };
    const secret = { people: `${avoidType} — ${avoidDesc}`, chance: `${chanceTitle} — ${chanceDesc}` };
    const domKey = EL_NAME[elMax], lackKey = EL_NAME[elMin];
    const domEasy = EL_EASY[domKey], lackEasy = EL_EASY[lackKey];
    const favEasy = fav.list.map(i => EL_EASY[EL_NAME[i]]);
    const easySummary = `가장 많은 건 ${domEasy} 기운이에요. ${EL_MANY_TIP[domKey]}! 가장 적은 건 ${lackEasy} 기운이에요. ${EL_LACK_TIP[lackKey]}! 2027년엔 ${favEasy.join(' · ')} 기운을 곁에 두면 좋아요.`;

    const overall = Math.round(clamp((wealth * 0.28 + love * 0.24 + achieve * 0.28 + health * 0.2) + 4 + relSum * 0.22 + (r2() * 2 - 1) * 1.5, 46, 98));

    const solarText = `${solar.y}.${pad2(solar.m)}.${pad2(solar.d)}`;
    const lunarInfo = calendar === 'lunar'
      ? solarToLunar(solar.y, solar.m, solar.d)
      : null;

    return {
      version: 1,
      input: { name, gender, calendar, leap, y: input.y, m: input.m, d: input.d, h, mi },
      name, gender, calendar,
      solar,
      solarText,
      lunarText: lunarInfo ? `${lunarInfo.y}.${pad2(lunarInfo.m)}.${pad2(lunarInfo.d)}${lunarInfo.isInter ? ' (윤달)' : ''}` : null,
      hasTime, timeText: hasTime ? `${pad2(h)}:${pad2(mi)}` : '시간 모름',
      pillars: {
        year: { stem: p.yearStem, branch: p.yearBranch, ko: pillarKo(p.yearStem, p.yearBranch), hanja: pillarHanja(p.yearStem, p.yearBranch) },
        month: { stem: p.monthStem, branch: p.monthBranch, ko: pillarKo(p.monthStem, p.monthBranch), hanja: pillarHanja(p.monthStem, p.monthBranch) },
        day: { stem: p.dayStem, branch: p.dayBranch, ko: pillarKo(p.dayStem, p.dayBranch), hanja: pillarHanja(p.dayStem, p.dayBranch) },
        hour: p.hasTime ? { stem: p.hourStem, branch: p.hourBranch, ko: pillarKo(p.hourStem, p.hourBranch), hanja: pillarHanja(p.hourStem, p.hourBranch) } : null
      },
      sajuYear: p.sajuYear,
      zodiac,
      dayMaster: {
        stem: p.dayStem, stemHanja: STEMS[p.dayStem].hanja, stemKo: STEMS[p.dayStem].ko,
        el: dmEl, elName: EL_NAME[dmEl], easyEl: EL_EASY[EL_NAME[dmEl]], yin: STEMS[p.dayStem].yin,
        pol: STEMS[p.dayStem].yin ? '음' : '양',
        title: master.title, easyTitle: master.easyTitle, nick: master.nick, like: master.like,
        emoji: master.emoji, tag: master.tag, desc: master.desc
      },
      elements: {
        pct, weights,
        dominant: EL_NAME[elMax], lacking: EL_NAME[elMin], spread: +spread.toFixed(1),
        domEasy, lackEasy, easySummary,
        items: ELS.map((e, i) => ({
          key: e.key, easy: e.easy, hanja: e.hanja, color: e.color, label: e.label, pct: pct[i], weight: +weights[i].toFixed(2),
          tip: e.tip, manyTip: EL_MANY_TIP[e.key], lackTip: EL_LACK_TIP[e.key]
        }))
      },
      favorable: {
        strong: fav.strong, support: +fav.support.toFixed(1),
        list: fav.list.map(i => EL_NAME[i]), listEasy: fav.list.map(i => EL_EASY[EL_NAME[i]]),
        primary: EL_NAME[fav.primary], primaryEasy: EL_EASY[EL_NAME[fav.primary]], avoid: fav.avoid.map(i => EL_NAME[i])
      },
      ten2027, tenBranch2027, tenLabel: TEN_GOD_2027[ten2027].label, tenDesc: TEN_GOD_2027[ten2027].desc,
      relations2027: {
        stemDay: stemRelDay, stemYear: stemRelYear, branchDay: relDay, branchYear: relYear
      },
      scores: {
        wealth: { key: 'wealth', label: '돈운', score: wealth, text: texts.wealth },
        love: { key: 'love', label: '연애운', score: love, text: texts.love },
        achieve: { key: 'achieve', label: '공부·일운', score: achieve, text: texts.achieve },
        health: { key: 'health', label: '건강운', score: health, text: texts.health }
      },
      topCat, lowCat, overall,
      spoiler, keywords,
      months, bestMonth: bestM, worstMonth: worstM,
      bestMObj, worstMObj,
      noble: calcNoble(p, fav),
      lucky, texts, secret, reward,
      seed
    };
  }

  /* ---------- 궁합 ---------- */
  function compat(A, B) {
    const aName = A.name || '나', bName = B.name || '상대';
    const elA = A.dayMaster.el, elB = B.dayMaster.el;
    const rel = elRel(elA, elB); // A → B 방향
    const dayRel = branchRel(A.pillars.day.branch, B.pillars.day.branch);
    const yearRel = branchRel(A.pillars.year.branch, B.pillars.year.branch);

    const seed = hashInt(A.seed ^ (B.seed * 2654435761) ^ 0x2027C0FFEE);
    const r = rng(seed);

    // 점수 구성
    let score = 46;
    let elPart = 0;
    if (rel === 'generates' || rel === 'generated') elPart = 16;
    else if (rel === 'same') elPart = 9;
    else elPart = 4;
    let brPart = 0;
    if (dayRel.type === '六合') brPart = 14;
    else if (dayRel.type === '三合') brPart = 10;
    else if (dayRel.type === 'same') brPart = 4;
    else if (dayRel.type === '刑') brPart = -5;
    else if (dayRel.type === '害') brPart = -4;
    else if (dayRel.type === '冲') brPart = -8;

    const yBrPart = yearRel.type === '六合' ? 4 : yearRel.type === '三合' ? 3 : (yearRel.type === '冲' || yearRel.type === '刑' || yearRel.type === '害') ? -3 : 0;

    // 오행 보완: 내게 부족한 기운을 상대가 채워주는가
    let compPart = 0;
    const aLackIdx = EL_IDX[A.elements.lacking], bLackIdx = EL_IDX[B.elements.lacking];
    const aLackPct = A.elements.pct[aLackIdx], bLackPct = B.elements.pct[bLackIdx];
    const partnerHasForA = B.elements.pct[aLackIdx] >= 18; // B가 A의 부족분을 채움
    const partnerHasForB = A.elements.pct[bLackIdx] >= 18;
    if (partnerHasForA) compPart += 5;
    if (partnerHasForB) compPart += 5;
    // 같은 강한 기운끼리 부딪힘
    const aTopIdx = EL_IDX[A.elements.dominant], bTopIdx = EL_IDX[B.elements.dominant];
    let clashPart = 0;
    if (aTopIdx === bTopIdx && A.elements.pct[aTopIdx] >= 40 && B.elements.pct[bTopIdx] >= 40) clashPart = -4;

    // 2027 월별 합산
    const combined = [];
    for (let i = 0; i < 12; i++) {
      const avg = (A.months[i].score + B.months[i].score) / 2;
      combined.push({ m: i + 1, pillar: A.months[i].pillar, pillarHanja: A.months[i].pillarHanja, score: avg });
    }
    const sortedMonths = combined.slice().sort((x, y) => y.score - x.score);
    const peak = sortedMonths[0], second = sortedMonths[1];
    const lowM = combined.slice().sort((x, y) => x.score - y.score)[0];
    let flowPart = 0;
    if (peak.score >= 82) flowPart = 6; else if (peak.score >= 74) flowPart = 4; else if (peak.score >= 66) flowPart = 2;

    // 십신 궁합 (A가 볼 때 B의 일간)
    const tg = tenGod(A.pillars.day.stem, B.pillars.day.stem);
    const tgPart = ['정관', '정재', '정인', '식신'].includes(tg) ? 4 : ['편관', '편재', '편인', '상관'].includes(tg) ? 2 : 0;

    score = Math.round(clamp(53 + elPart + brPart + yBrPart + compPart + clashPart + flowPart + tgPart + (r() * 2 - 1) * 5, 42, 99));

    // 관계 유형 / 칭호
    const titles = score >= 88 ? ['운명급 케미 — 서로가 서로의 행운', '천생연분급 케미 — 둘이 있으면 공기가 달라져요']
      : score >= 78 ? ['서로의 불씨를 키우는 시너지 콤비', '만나면 좋은 일이 생기는 행운 콤비']
      : score >= 68 ? ['티격태격할수록 정들어 버리는 케미', '알수록 매력 넘치는 반전 콤비']
      : score >= 58 ? ['천천히 맞춰 가면 더 깊어지는 사이', '서로를 알아 가는 중인 잔잔한 케미']
      : ['다름이 매력이지만 속도 조절이 필요한 사이', '가끔은 환승이 필요한, 그러나 끌리는 사이'];
    const title = pick(titles, r);

    const band = score >= 85 ? '폭발적' : score >= 72 ? '순항' : score >= 60 ? '무난' : '신중';
    const pa = (m) => particle(aName, m);
    const pb = (m) => particle(bName, m);
    const taglines = {
      '폭발적': `${pa('와')} ${bName}, 2027년은 둘이 뭉치면 두 배로 터지는 해예요.`,
      '순항': `${pa('와')} ${bName}의 2027년은 서로의 속도를 맞출 때 가장 반짝여요.`,
      '무난': `${pa('와')} ${bName}, 알면 알수록 서로의 빈칸이 채워지는 사이예요.`,
      '신중': `${pa('와')} ${bName}, 다름을 이해하는 만큼 깊어지는 2027년이 될 거예요.`
    };
    const tagline = taglines[band];

    // 같이 터지는 달
    const mLine = (o, rank) => {
      if (rank === 0) return `${o.m}월 — 두 사람의 운이 나란히 솟는 달! 같이 여행을 가거나 새로운 걸 시작하면 시너지가 두 배예요.`;
      return `${o.m}월 — 한쪽이 이끌고 한쪽이 받쳐 주면 기분 좋게 풀리는 달. 기념일·약속 잡기 좋아요.`;
    };
    const togetherMonths = [
      { m: peak.m, pillar: peak.pillar, score: Math.round(peak.score), line: mLine(peak, 0) },
      { m: second.m, pillar: second.pillar, score: Math.round(second.score), line: mLine(second, 1) }
    ];

    // 싸움 주의 포인트
    const fights = [];
    if (rel === 'generates') fights.push(`${pa('이')} ${pb('을')} 챙겨 주는 게 자연스러워요. 다만 ${pa('이')} 지칠 수 있으니, ${bName} 쪽에서 고마움을 말로 표현해 주세요.`);
    else if (rel === 'generated') fights.push(`${pb('이')} ${pa('을')} 챙겨 주는 게 자연스러워요. 다만 ${pb('이')} 지칠 수 있으니, ${aName} 쪽에서 고마움을 말로 표현해 주세요.`);
    else if (rel === 'same') fights.push(`둘 다 자기 방식이 맞다고 믿는 타입이에요. 양보를 기다리다 둘 다 삐질 수 있어요.`);
    else fights.push(`서로 방식이 정반대라 "왜 저렇게 해?"가 튀어나오기 쉬워요. 이유를 먼저 물어보면 싸움의 8할이 사라져요.`);

    if (dayRel.type === '冲') fights.push(`${lowM.m}월엔 약속 시간·연락 텀 같은 사소한 것에서 불씨가 붙어요. 중요한 대화는 그 달을 피해 보세요.`);
    else if (dayRel.type === '刑') fights.push(`서운한 걸 쌓아 두면 한꺼번에 터져요. 일주일에 한 번 "솔직 리뷰 타임"을 가져 보세요.`);
    else if (dayRel.type === '害') fights.push(`말 한마디가 엉뚱하게 꽂히는 순간이 있어요. 감정 대신 사실로 말하면 오해가 금방 풀려요.`);
    else if (dayRel.type === '六合' || dayRel.type === '三合') fights.push(`너무 가까워져 서로의 사생활을 잊지 않도록 주의! 각자만의 시간도 케미의 일부예요.`);
    else if (dayRel.type === 'same') fights.push(`비슷한 고집이 만나면 양보가 사라져요. 작은 결정은 번갈아 양보하는 규칙 하나면 충분해요.`);
    else fights.push(`표현 방식이 달라 서운한 일이 생길 수 있어요. 하루 한 번 안부 체크가 관계를 지켜요.`);

    fights.push(`2027년엔 둘 다 돈·현실 이야기에 민감해져요. 지출 규칙은 미리 정해 두면 안전!`);

    // 서로에게 딱 맞는 한 줄
    const aImg = DAY_MASTERS[A.dayMaster.stem].nick;
    const bImg = DAY_MASTERS[B.dayMaster.stem].nick;
    let oneLinePool;
    if (rel === 'generates') {
      oneLinePool = [
        `${aName}의 '${aImg}' 같은 기운이 ${bName}의 '${bImg}' 같은 기운을 살려 주는 관계 — 함께 있으면 서로의 장점이 1.5배로 커져요.`,
        `${pa('이')} 씨앗을 뿌리면 ${pb('이')} 꽃을 피우는 한 쌍. 2027년, 두 사람의 정원에 꽃이 필 준비가 됐어요.`
      ];
    } else if (rel === 'generated') {
      oneLinePool = [
        `${bName}의 '${bImg}' 같은 기운이 ${aName}의 '${aImg}' 같은 기운을 살려 주는 관계 — 함께 있으면 서로의 장점이 1.5배로 커져요.`,
        `${pb('이')} 씨앗을 뿌리면 ${pa('이')} 꽃을 피우는 한 쌍. 2027년, 두 사람의 정원에 꽃이 필 준비가 됐어요.`
      ];
    } else if (rel === 'same') {
      oneLinePool = [
        `${pa('와')} ${bName}, 같은 재료로 만든 다른 요리처럼 닮았지만 서로를 채워 주는 한 쌍.`,
        `거울을 보는 듯 닮은 두 사람 — ${aName}의 '${aImg}' 기운과 ${bName}의 '${bImg}' 기운이 만나 2027년에 더 단단해져요.`
      ];
    } else {
      oneLinePool = [
        `${aName}의 '${aImg}' 기운과 ${bName}의 '${bImg}' 기운이 부딪히며 불꽃을 만드는 관계 — 티격태격해도 결국 서로에게 끌려요.`,
        `정반대라서 더 끌리는 한 쌍. ${aName}에게는 ${pb('이')} 자극제, ${bName}에게는 ${pa('이')} 안식처가 돼요.`
      ];
    }
    const oneLine = pick(oneLinePool, r);

    // 너에게 한마디
    const lackA = EL_EASY[A.elements.lacking] || A.elements.lacking;
    const lackB = EL_EASY[B.elements.lacking] || B.elements.lacking;
    const notes = {
      toA: partnerHasForA
        ? `${bName}에게서 부족한 ${lackA} 기운을 채워 받아요. ${bName}의 ${bImg} 같은 여유를 닮아가면 2027년이 더 편안해져요.`
        : `${bName}은 ${aName}에게 다른 시선을 보여 주는 사람이에요. 내 방식만 고집하지 않으면 ${bName}에게서 새로운 걸 배우게 돼요.`,
      toB: partnerHasForB
        ? `${aName}에게서 부족한 ${lackB} 기운을 채워 받아요. ${aName}의 ${aImg} 같은 추진력을 닮아가면 2027년이 더 즐거워져요.`
        : `${aName}은 ${bName}에게 다른 시선을 보여 주는 사람이에요. ${aName}의 페이스를 의심하지 말고 한 번쯤 따라가 보세요.`
    };

    return {
      version: 1,
      aName, bName,
      A, B,
      score, title, band, tagline, oneLine, notes,
      togetherMonths, fights,
      peakMonth: peak.m, lowMonth: lowM.m,
      elementRel: rel, dayRel, yearRel, tenGod: tg,
      breakdown: { elPart, brPart, yBrPart, compPart, clashPart, flowPart, tgPart },
      seed
    };
  }

  /* ---------- 공유 코드 ---------- */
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
  // [이름, 양력Y, M, D, 시(-1=모름), 분(-1), 성별(0=남,1=여)]
  function encodeInvite(report) {
    const arr = [
      report.name,
      report.solar.y, report.solar.m, report.solar.d,
      report.hasTime ? report.input.h : -1,
      report.hasTime ? (report.input.mi || 0) : -1,
      report.gender === 'f' ? 1 : 0
    ];
    return b64uEncode(JSON.stringify(arr));
  }
  function decodeInvite(code) {
    try {
      const arr = JSON.parse(b64uDecode(code));
      if (!Array.isArray(arr) || arr.length < 6) return null;
      const [name, y, m, d, h, mi, g] = arr;
      if (!(y >= 1930 && y <= 2030) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return null;
      return {
        name: String(name || '상대').slice(0, 12),
        calendar: 'solar', leap: false,
        y: +y, m: +m, d: +d,
        h: (h >= 0 && h <= 23) ? +h : null,
        mi: (mi >= 0 && mi <= 59) ? +mi : null,
        gender: g === 1 ? 'f' : 'm'
      };
    } catch (e) { return null; }
  }

  return {
    STEMS, BRANCHES, ELS, EL_NAME, EL_EASY, EL_MANY_TIP, EL_LACK_TIP, MONTH_PILLARS_2027, MONTH_PILLAR_NAMES,
    lunarToSolar, solarToLunar, leapMonthOfLunarYear, lunarMonthLength,
    solarLongitude, ipchunJD, calcPillars, calcReport, compat,
    encodeInvite, decodeInvite, tenGod, branchRel, elRel, particle, calcNoble,
    _internal: { hashInt, rng, elementWeights, favorable }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Saju;
