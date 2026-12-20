// ────────────────────────────────────────────────────────────────
// HIGH RUN · 3D 당구장 — 게임 설정 데이터
// ────────────────────────────────────────────────────────────────

export const GAME_TITLE = 'HIGH RUN';
export const SAVE_KEY = 'highrun_billiard_save_v1';
export const TABLE_Y = 0.80; // 당구대 천 표면 높이(m)

export const ROOM = {
  halfX: 3.7,
  halfZ: 2.85,
  height: 2.95,
};

export const MODES = {
  four: {
    id: 'four',
    name: '4구',
    sub: '사구 캐롬',
    desc: '내 공으로 빨간 적구 2개를 모두 맞히면 +10점',
    hint: '적구 2개 → +10점 · 1개 → +5점 · 노힛은 파울',
    table: { W: 2.84, D: 1.42, r: 0.03075, pocket: false, pocketR: 0 },
  },
  three: {
    id: 'three',
    name: '3쿠션',
    sub: '쓰리쿠션',
    desc: '적구 2개를 맞히기 전까지 쿠션 3회 이상 → +10점',
    hint: '쿠션 3회 이상 + 적구 2개 → +10점',
    table: { W: 2.84, D: 1.42, r: 0.03075, pocket: false, pocketR: 0 },
  },
  eight: {
    id: 'eight',
    name: '8볼',
    sub: '포켓볼',
    desc: '내 그룹(솔리드/스트라이프)을 모두 넣고 8번 공을 넣으면 승리',
    hint: '내 그룹 클리어 후 8번 공 포켓 · 큐볼 포켓은 파울',
    table: { W: 2.54, D: 1.27, r: 0.028575, pocket: true, pocketR: 0.062 },
  },
};

// ── 큐대 스킨 (기본 + 6종) ───────────────────────────────────────
// look 은 world.js 에서 3D 큐대 재질로 사용, css 는 상점 미리보기용
export const CUES = [
  {
    id: 'maple',
    name: '클래식 메이플',
    desc: '기본 원목 큐대 · 따뜻한 메이플 무늬',
    lv: 1,
    price: 0,
    css: 'linear-gradient(90deg,#f3ddb4 0 55%,#d3a94f 55% 58%,#6a3a17 58% 90%,#d3a94f 90% 93%,#3a2214 93% 100%)',
    look: {
      shaft: { color: 0xdcae6e, map: 'wood', roughness: 0.36, clearcoat: 0.6 },
      butt: { color: 0x5e3315, map: 'wood', roughness: 0.3, clearcoat: 0.7 },
      ring: { color: 0xd9b25a, roughness: 0.25, metalness: 1.0 },
      wrap: { color: 0x2c1a0e, roughness: 0.85 },
      tip: 0x2f6fd0,
      glow: null,
    },
  },
  {
    id: 'carbon',
    name: '카본 블랙',
    desc: '트윌 카본 위브 · 실버 링 · 매트 블랙',
    lv: 1,
    price: 80,
    css: 'repeating-linear-gradient(45deg,#23262c 0 4px,#101216 4px 8px) 0 0/8px 8px, linear-gradient(90deg,#2a2d34 0 55%,#cfd5dd 55% 58%,#0d0e11 58% 92%,#cfd5dd 92% 95%,#111 100%)',
    look: {
      shaft: { color: 0x1b1d22, map: 'carbon', roughness: 0.28, clearcoat: 1.0 },
      butt: { color: 0x0a0b0d, roughness: 0.35, clearcoat: 0.8 },
      ring: { color: 0xc9ced8, roughness: 0.2, metalness: 1.0 },
      wrap: { color: 0x121316, roughness: 0.75 },
      tip: 0x1d4ed8,
      glow: null,
    },
  },
  {
    id: 'rosegold',
    name: '로즈골드',
    desc: '로즈골드 메탈 바디 · 펄 아이보리 샤프트',
    lv: 2,
    price: 200,
    css: 'linear-gradient(90deg,#f7e9dd 0 50%,#f5c88a 50% 53%,#b76e79 53% 90%,#f5c88a 90% 93%,#7a3b45 93% 100%)',
    look: {
      shaft: { color: 0xf4e6d8, roughness: 0.22, clearcoat: 0.9 },
      butt: { color: 0xb76e79, roughness: 0.18, metalness: 0.95, clearcoat: 0.6 },
      ring: { color: 0xf2c684, roughness: 0.18, metalness: 1.0 },
      wrap: { color: 0x74323d, roughness: 0.7 },
      tip: 0xb91c1c,
      glow: null,
    },
  },
  {
    id: 'neon',
    name: '네온 사이버',
    desc: '시안 발광 링 · 마젠타 그립의 사이버펑크 큐',
    lv: 3,
    price: 400,
    css: 'linear-gradient(90deg,#123a48 0 52%,#2de2ff 52% 56%,#0b0e1a 56% 74%,#ff2bd6 74% 82%,#0b0e1a 82% 100%)',
    look: {
      shaft: { color: 0x0d1424, roughness: 0.25, clearcoat: 0.9, emissive: 0x0a2a3a, emissiveIntensity: 0.6 },
      butt: { color: 0x070912, roughness: 0.3, metalness: 0.4, clearcoat: 0.8, emissive: 0x1b0a26, emissiveIntensity: 0.8 },
      ring: { color: 0x2de2ff, roughness: 0.2, metalness: 0.4, emissive: 0x2de2ff, emissiveIntensity: 2.2 },
      wrap: { color: 0x1a0d24, roughness: 0.6, emissive: 0xff2bd6, emissiveIntensity: 0.9 },
      tip: 0x22d3ee,
      glow: { color: 0x2de2ff, accent: 0xff2bd6 },
    },
  },
  {
    id: 'pearl',
    name: '자개 블루',
    desc: '무지갯빛 자개 광택의 딥 블루 큐',
    lv: 4,
    price: 700,
    css: 'linear-gradient(90deg,#e3edff 0 48%,#c9d4ee 48% 52%,#3b78e8 52% 74%,#8ec5ff 74% 78%,#1b3a8a 78% 100%)',
    look: {
      shaft: { color: 0xdfe9ff, roughness: 0.16, clearcoat: 1.0, iridescence: 0.8 },
      butt: { color: 0x2f6fe0, roughness: 0.15, metalness: 0.35, clearcoat: 1.0, iridescence: 1.0 },
      ring: { color: 0xe6ecf8, roughness: 0.15, metalness: 1.0 },
      wrap: { color: 0x1b3a8a, roughness: 0.55, iridescence: 0.6 },
      tip: 0x1d4ed8,
      glow: null,
    },
  },
  {
    id: 'emerald',
    name: '에메랄드',
    desc: '딥 에메랄드 그린 · 골드 링 클래식',
    lv: 5,
    price: 1000,
    css: 'linear-gradient(90deg,#12805f 0 55%,#e0b54e 55% 58%,#0a3d2e 58% 92%,#e0b54e 92% 95%,#062a1f 95% 100%)',
    look: {
      shaft: { color: 0x0f6a50, roughness: 0.22, clearcoat: 0.9 },
      butt: { color: 0x0a3f30, roughness: 0.2, clearcoat: 0.85 },
      ring: { color: 0xe2b752, roughness: 0.22, metalness: 1.0 },
      wrap: { color: 0x062a1f, roughness: 0.8 },
      tip: 0x38bdf8,
      glow: null,
    },
  },
  {
    id: 'royal',
    name: '크림슨 로얄',
    desc: '로열 크림슨 · 24K 골드 링 에디션',
    lv: 6,
    price: 1400,
    css: 'linear-gradient(90deg,#a3152f 0 55%,#f0c65d 55% 58%,#3d0711 58% 92%,#f0c65d 92% 95%,#1a0207 95% 100%)',
    look: {
      shaft: { color: 0x9b1530, roughness: 0.2, clearcoat: 0.95 },
      butt: { color: 0x2c050d, roughness: 0.22, clearcoat: 0.9 },
      ring: { color: 0xf0c65d, roughness: 0.18, metalness: 1.0 },
      wrap: { color: 0x14040a, roughness: 0.7 },
      tip: 0xf1c27d,
      glow: null,
    },
  },
];

export const CUE_LEN = 1.48;

// 레벨별 필요 XP (해당 레벨에서 다음 레벨로 가는 데 필요한 양)
export function xpNeed(level) {
  return 60 + (level - 1) * 60;
}

export const START_COINS = 100; // 첫 방문 웰컴 코인

export const BALL_COLORS = {
  1: '#f4c20d', 2: '#1c4fd8', 3: '#d62828', 4: '#6b2fa0', 5: '#f07c12',
  6: '#1b8a3a', 7: '#7a1f1f', 8: '#141414',
  9: '#f4c20d', 10: '#1c4fd8', 11: '#d62828', 12: '#6b2fa0', 13: '#f07c12',
  14: '#1b8a3a', 15: '#7a1f1f',
};
