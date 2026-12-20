// main.js — Neon Pet Plaza 3D 미리보기 오케스트레이터 (시나리오 · 카메라 · HTML HUD)
import * as THREE from '../vendor/three.module.min.js';
import { buildPlace, addGlow, getMaterial, GLOW_TEX, renderSurfaceCanvas } from './place.js?v=v9';
import {
  createPet, updatePet, createCharacter, makePillar, updatePillar, makeRing, updateRing, Confetti,
} from './pets.js?v=v9';

const params = new URLSearchParams(location.search);
const freeMode = params.get('free') === '1' || !params.has('shot');
let scenario = params.get('shot') || 'overview';
if (scenario === 'free') scenario = 'overview';

const $ = (id) => document.getElementById(id);
const ALL_OVERLAYS = ['hudTop', 'hudQuests', 'hudBottom', 'banner', 'toast', 'hatchCard', 'hatchBar', 'showcaseHead', 'showcaseTags', 'tradeModal', 'shopModal', 'caption'];
function hideOverlays() { for (const id of ALL_OVERLAYS) $(id)?.classList.add('hidden'); }
function showOverlay(id) { $(id)?.classList.remove('hidden'); }

// ── 렌더러 · 씬 · 카메라 ───────────────────────────────────────
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffd0f0, 320, 1150);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.3, 1600);
const camState = { target: new THREE.Vector3(0, 5, 0), radius: 90, theta: 0, phi: 1.0, fov: 52 };

// 하늘 그라데이션 돔
{
  const skyGeo = new THREE.SphereGeometry(900, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color('#0a55f0') },
      midColor: { value: new THREE.Color('#8fb4ff') },
      botColor: { value: new THREE.Color('#ffd2f2') },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 botColor;
      void main() {
        float h = normalize(vWorld).y;
        vec3 c = mix(midColor, topColor, smoothstep(-0.02, 0.62, h));
        c = mix(c, botColor, smoothstep(0.02, -0.4, h));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  scene.add(sky);
}

// 조명
scene.add(new THREE.HemisphereLight(0xffffff, 0xff9ed8, 0.8));
const sun = new THREE.DirectionalLight(0xfff2df, 1.3);
sun.position.set(70, 110, 60);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xb07cff, 0.4);
fill.position.set(-80, 50, -70);
scene.add(fill);
const fill2 = new THREE.DirectionalLight(0x4fe8ff, 0.25);
fill2.position.set(40, 30, -90);
scene.add(fill2);

// 시나리오 전용 그룹
const dyn = new THREE.Group();
scene.add(dyn);

// 애니메이션 목록
let petAnims = [];
let pillars = [];
let rings = [];
let confettis = [];
let floaters = [];
let orbitersTop = [];
let sparkles = null;
let placeGroup = null;
let speciesById = {};
let named = {};

// ── 유틸 ───────────────────────────────────────────────────────
function clearDyn() {
  while (dyn.children.length) {
    const c = dyn.children.pop();
    dyn.remove(c);
  }
  petAnims = []; pillars = []; rings = []; confettis = []; floaters = []; orbitersTop = [];
  $('showcaseTags').innerHTML = '';
}

function addPet(speciesId, x, y, z, opts = {}) {
  const sp = speciesById[speciesId];
  if (!sp) { console.warn('no species', speciesId); return null; }
  const g = createPet(sp, { neon: opts.neon === true, scale: opts.scale || 1 });
  g.position.set(x, y, z);
  g.rotation.y = opts.rotY || 0;
  dyn.add(g);
  petAnims.push(g);
  if (opts.shadow !== false) addShadowDisk(x, z, (opts.shadowR || 2.1) * (opts.scale || 1), y);
  return g;
}

function addShadowDisk(x, z, r, y = 0.06) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 28),
    new THREE.MeshBasicMaterial({ color: 0x1b0b45, transparent: true, opacity: 0.28, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  dyn.add(m);
}

function addChar(x, y, z, rotY) {
  const ch = createCharacter({});
  ch.position.set(x, y, z);
  ch.rotation.y = rotY;
  dyn.add(ch);
  addShadowDisk(x, z, 1.5, y - 0.6);
  return ch;
}

function addPillarFx(x, y, z, color, radius, height) {
  const p = makePillar(color, radius, height);
  p.position.set(x, y, z);
  dyn.add(p);
  pillars.push(p);
  return p;
}
function addRingFx(x, y, z, color, radius) {
  const r = makeRing(color, radius);
  r.position.set(x, y, z);
  dyn.add(r);
  rings.push(r);
  return r;
}
function addConfetti(x, y, z, opts) {
  const c = new Confetti(scene, new THREE.Vector3(x, y, z), opts);
  // scene 에 붙였지만 dyn 정리 시 함께 제거되도록 dyn 으로 이동
  scene.remove(c.mesh);
  dyn.add(c.mesh);
  confettis.push(c);
  return c;
}

function setCamera(pos, target, fov = 52) {
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(target[0], target[1], target[2]);
  camState.target.set(target[0], target[1], target[2]);
  const off = new THREE.Vector3(pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]);
  camState.radius = off.length();
  camState.phi = Math.acos(THREE.MathUtils.clamp(off.y / camState.radius, -1, 1));
  camState.theta = Math.atan2(off.x, off.z);
  camState.fov = fov;
}

function applyOrbitCamera() {
  const { target, radius, theta, phi, fov } = camState;
  const sp = Math.sin(phi);
  camera.position.set(
    target.x + radius * sp * Math.sin(theta),
    target.y + radius * Math.cos(phi),
    target.z + radius * sp * Math.cos(theta)
  );
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(target);
}

function setText(id, text) { const e = $(id); if (e) e.textContent = text; }

// ── 상점 카드 데이터 (Config.Shop / Config.Eggs 와 동일) ────────
const SHOP_DATA = {
  eggs: [
    { ic: '🥚', nm: '기본 알', pr: '🪙 150 코인', ds: '일반 70% · 레어 24% · 에픽 5% · 전설 0.9% · 신화 0.1%', ac: '#FFB84D', btn: '🥚 사기' },
    { ic: '🥚', nm: '레어 알', pr: '🪙 750 코인', ds: '일반 30% · 레어 42% · 에픽 21% · 전설 6% · 신화 1%', ac: '#4FC3FF', btn: '🥚 사기' },
    { ic: '🥚', nm: '로얄 알', pr: '🪙 3,500 코인', ds: '일반 5% · 레어 25% · 에픽 40% · 전설 24% · 신화 6%', ac: '#B07CFF', btn: '🥚 사기' },
    { ic: '💎', nm: '다이아몬드 알', pr: '💎 무료 체험 (Studio)', ds: '레어 10% · 에픽 35% · 전설 40% · 신화 15%!', ac: '#7FE9FF', btn: '💎 사기' },
  ],
  potions: [
    { ic: '🐴', nm: 'Ride 물약', pr: 'R$ 39 · Studio 무료 체험', ds: '펫 1마리에 적용 → 타고 다니며 이동속도 26 · 점프력 62!', ac: '#B07CFF', btn: '🧪 구매' },
    { ic: '🍀', nm: '행운 2배', pr: 'R$ 99 · Studio 무료 체험', ds: '부화 시 희귀·전설·신화 확률 대폭 상승 (영구 패스)', ac: '#6BE36B', btn: '👑 구매' },
    { ic: '⚡', nm: '빠른 부화', pr: 'R$ 79 · Studio 무료 체험', ds: '부화 시간이 절반으로! (5초 → 2.5초)', ac: '#FFE94D', btn: '👑 구매' },
    { ic: '🥚', nm: '알 부화 안내', pr: '무료', ds: '알 상점에서 [E] 알 사기 → 5초 뒤 자동 부화 (즉시 부화 버튼 가능)', ac: '#FF5C9E', btn: '알 상점 열기' },
  ],
  robux: [
    { ic: '👑', nm: 'VIP 패스', pr: 'R$ 199 · Studio 무료 체험', ds: '코인 2배 · 펫 2마리 동시 장착 · VIP 태그', ac: '#FFD84D', btn: '👑 구매' },
    { ic: '🍀', nm: '행운 2배', pr: 'R$ 99 · Studio 무료 체험', ds: '모든 알에서 희귀·전설 확률 대폭 상승!', ac: '#6BE36B', btn: '보유 중 ✓', owned: true },
    { ic: '⚡', nm: '빠른 부화', pr: 'R$ 79 · Studio 무료 체험', ds: '부화 시간이 절반으로! (5초 → 2.5초)', ac: '#FFE94D', btn: '👑 구매' },
    { ic: '💎', nm: '다이아몬드 알', pr: 'R$ 99 · Studio 무료 체험', ds: '레어 10% · 에픽 35% · 전설 40% · 신화 15%!', ac: '#7FE9FF', btn: '💎 구매' },
    { ic: '🐴', nm: 'Ride 물약', pr: 'R$ 39 · Studio 무료 체험', ds: '펫 1마리에 적용 → 타고 다니며 이동속도·점프 UP!', ac: '#B07CFF', btn: '💎 구매' },
    { ic: '💰', nm: '코인 팩 (5,000)', pr: 'R$ 49 · Studio 무료 체험', ds: '황금 코인 5,000개 즉시 지급! (VIP 2배 → 10,000)', ac: '#FFD84D', btn: '💎 구매' },
  ],
};

function renderShopGrid(tab) {
  const grid = $('shopGrid');
  grid.innerHTML = '';
  for (const c of SHOP_DATA[tab] || []) {
    const card = document.createElement('div');
    card.className = 'shop-card' + (c.owned ? ' owned' : '');
    card.style.setProperty('--ac', c.ac);
    card.innerHTML = `<div class="ic">${c.ic}</div><div class="nm">${c.nm}</div><div class="pr">${c.pr}</div>
      <div class="ds">${c.ds}</div><button class="buy">${c.btn}</button>`;
    grid.appendChild(card);
  }
  for (const b of document.querySelectorAll('.stab')) b.classList.toggle('active', b.dataset.tab === tab);
}

// ── 거래 UI 데이터 ─────────────────────────────────────────────
const RARITY_COLOR = { Common: '#8CE99A', Rare: '#4FC3FF', Epic: '#B07CFF', Legendary: '#FFB84D', Mythic: '#FF4FD8' };
const RARITY_NAME = { Common: '일반', Rare: '레어', Epic: '에픽', Legendary: '전설', Mythic: '신화' };

function renderTradeMock() {
  const mySide = [
    { emoji: '🦄', name: '무지개 유니콘', rarity: 'Legendary' },
    { emoji: '🔥', name: '은하수 피닉스', rarity: 'Legendary' },
    { emoji: '🐴', name: 'Ride 물약', rarity: 'Rare' },
    null, null, null,
  ];
  const theirSide = [
    { emoji: '🌠', name: '코스믹 키츠네', rarity: 'Mythic', ride: true },
    { emoji: '🐼', name: '대나무 판다', rarity: 'Rare' },
    null, null, null, null,
  ];
  const fill = (container, items) => {
    container.innerHTML = '';
    for (const it of items) {
      const d = document.createElement('div');
      if (!it) { d.className = 't-slot empty'; d.textContent = '+'; }
      else {
        d.className = 't-slot sel';
        d.style.borderColor = RARITY_COLOR[it.rarity];
        d.innerHTML = `<div class="emoji">${it.emoji}</div><div style="color:${RARITY_COLOR[it.rarity]}">${it.name}${it.ride ? ' 🐴' : ''}</div>`;
      }
      container.appendChild(d);
    }
  };
  fill($('mySlots'), mySide);
  fill($('theirSlots'), theirSide);

  const list = $('tradeMyList');
  list.innerHTML = '';
  const pets = [
    { emoji: '🐕', name: '네온 시바견', rarity: 'Common' },
    { emoji: '🦄', name: '무지개 유니콘', rarity: 'Legendary', done: true },
    { emoji: '🔥', name: '은하수 피닉스', rarity: 'Legendary', done: true },
    { emoji: '🐉', name: '황금 드래곤', rarity: 'Legendary' },
    { emoji: '🐺', name: '오로라 늑대', rarity: 'Legendary' },
    { emoji: '😇', name: '세라핌 천사냥', rarity: 'Legendary' },
    { emoji: '🐲', name: '아기 빙룡', rarity: 'Epic' },
    { emoji: '🦊', name: '루비 여우', rarity: 'Epic' },
  ];
  for (const p of pets) {
    const d = document.createElement('div');
    d.className = 't-item' + (p.done ? ' done' : '');
    d.innerHTML = `<span class="emoji">${p.emoji}</span><span style="color:${RARITY_COLOR[p.rarity]}">${p.name}</span><span class="rc">${RARITY_NAME[p.rarity]}${p.done ? ' · ✓등록됨' : ''}</span>`;
    list.appendChild(d);
  }
  const pot = document.createElement('div');
  pot.className = 't-item done';
  pot.innerHTML = `<span class="emoji">🐴</span><span style="color:#B07CFF">Ride 물약 (보유 2개)</span><span class="rc">✓등록됨</span>`;
  list.appendChild(pot);
  $('tradeInfo').textContent = '상대가 내놓은 아이템:\n\n• 🌠 코스믹 키츠네  🐴 타기 가능\n• 🐼 대나무 판다';
}

// ── 시나리오 ───────────────────────────────────────────────────
function pickHud(opts) {
  hideOverlays();
  if (opts.top) {
    showOverlay('hudTop');
    setText('coinsLabel', opts.coins || '🪙 12,450');
    setText('boostLabel', opts.boost !== undefined ? opts.boost : '🍀 행운 2배 · ⚡ 빠른 부화');
    $('vipTag').classList.toggle('hidden', !(opts.vip !== false));
  }
  if (opts.quests) showOverlay('hudQuests');
  if (opts.bottom) showOverlay('hudBottom');
  if (opts.banner) {
    showOverlay('banner');
    setText('bannerText', opts.banner.text);
    $('banner').classList.toggle('fusion', opts.banner.fusion === true);
  }
  if (opts.caption) {
    showOverlay('caption');
    $('caption').style.maxWidth = '';
    $('caption').innerHTML = opts.caption;
  }
}

function addAmbientSparkles() {
  const N = 480;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const palette = [new THREE.Color('#ffffff'), new THREE.Color('#ffe066'), new THREE.Color('#7fe9ff'), new THREE.Color('#ff8fd0')];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 12 + Math.random() * 68;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 3 + Math.random() * 30;
    pos[i * 3 + 2] = Math.sin(a) * r * 0.9 - 6;
    const c = palette[i % palette.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.75, map: GLOW_TEX, transparent: true, opacity: 0.9, vertexColors: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
  sparkles = new THREE.Points(geo, mat);
  dyn.add(sparkles);
}

const scenarios = {
  overview() {
    clearDyn();
    placeGroup.visible = true;
    setCamera([-48, 34, 86], [0, 6, -4], 54);
    addAmbientSparkles();
    // 캐릭터 + 따라오는 신화/전설 펫 2마리
    addChar(-7.5, 0.62, 21.5, 0.55);
    const p1 = addPet('infinity_phoenix', -11.8, 0.2, 26.4, { rotY: 0.75, scale: 1.15 });
    const p2 = addPet('neon_galaxy_dragon', -3.4, 0.2, 25.8, { rotY: 0.3, scale: 1.15 });
    floaters.push({ obj: p1, base: 0.2, amp: 0.25, speed: 5 });
    floaters.push({ obj: p2, base: 0.2, amp: 0.25, speed: 5.6 });
    pickHud({
      top: true, quests: true, bottom: true,
      boost: '🍀 행운 2배 · 🧪 Studio 테스트',
      caption: '<b>🌈 광장 전경</b> — 중앙 네온 크리스탈 분수(회전 무지개 링 3겹) · 무지개 아치 · 24개 네온 스포크 · 알 상점(북) · 네온 제단(동) · 포션 부스(남) · 코인 필드(서)',
    });
  },

  showcase() {
    clearDyn();
    placeGroup.visible = false;
    setCamera([0, 30, 62], [0, 1.8, -10], 42);
    // 도감 배경 바닥 + 뒤 배경판
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 240), new THREE.MeshStandardMaterial({ color: '#231457', roughness: 0.45, metalness: 0.12 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.02, -16);
    dyn.add(floor);
    const bgC = document.createElement('canvas'); bgC.width = 1024; bgC.height = 512;
    const bgx = bgC.getContext('2d');
    const grd = bgx.createRadialGradient(512, 380, 60, 512, 300, 760);
    grd.addColorStop(0, '#6b3bd6'); grd.addColorStop(0.45, '#331d78'); grd.addColorStop(1, '#120a32');
    bgx.fillStyle = grd; bgx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 280; i++) {
      bgx.globalAlpha = 0.25 + Math.random() * 0.6;
      bgx.fillStyle = ['#ffffff', '#ffe066', '#7fe9ff', '#ff8fd0'][i % 4];
      const x = Math.random() * 1024, y = Math.random() * 512, r = Math.random() * 2.4 + 0.6;
      bgx.beginPath(); bgx.arc(x, y, r, 0, Math.PI * 2); bgx.fill();
    }
    const bgTex = new THREE.CanvasTexture(bgC); bgTex.colorSpace = THREE.SRGBColorSpace;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(420, 220), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false }));
    back.position.set(0, 58, -124);
    dyn.add(back);

    const order = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
    const tags = $('showcaseTags');
    const colSpacing = 9.2;
    const rowSpacing = 11.5;
    const rowRise = 3.8;
    const zStart = 16;
    // 계단식 무대 (뒤쪽 등급일수록 높게)
    for (let r = 4; r >= 1; r--) {
      const zr = zStart - r * rowSpacing;
      const by = r * rowRise;
      const step = new THREE.Mesh(new THREE.BoxGeometry(59, by, rowSpacing + 2.2), getMaterial(r % 2 === 0 ? '#33206e' : '#2b1b5e', 'Marble', 0));
      step.position.set(0, by / 2, zr - 1.9);
      dyn.add(step);
    }
    let row = 0;
    for (const rarity of order) {
      const list = PETS_JSON.species.filter((s) => s.rarity === rarity);
      const rc = RARITY_COLOR[rarity];
      const n = list.length;
      const z = zStart - row * rowSpacing;
      const by = row * rowRise;
      // 등급 행 바닥 네온 라인
      const line = new THREE.Mesh(new THREE.BoxGeometry(52, 0.14, 0.4), getMaterial(rc, 'Neon', 0));
      line.position.set(0, by + 0.09, z + 4.1);
      dyn.add(line);
      addGlow(dyn, new THREE.Vector3(0, by + 0.3, z + 4.1), new THREE.Vector3(52, 2.4, 3), rc, 0.4);
      for (let i = 0; i < n; i++) {
        const sp = list[i];
        const x = (i - (n - 1) / 2) * colSpacing;
        // 받침대
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.2, 0.55, 28), getMaterial('#3b2a8f', 'Marble', 0));
        ped.position.set(x, by + 0.275, z);
        dyn.add(ped);
        const ringM = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.13, 10, 48), getMaterial(rc, 'Neon', 0));
        ringM.rotation.x = Math.PI / 2;
        ringM.position.set(x, by + 0.58, z);
        dyn.add(ringM);
        addGlow(dyn, new THREE.Vector3(x, by + 0.65, z), new THREE.Vector3(7.0, 2.0, 7.0), rc, 0.55);
        const scale = rarity === 'Mythic' ? 1.72 : 1.86;
        const pet = addPet(sp.id, x, by + 0.56, z, { rotY: Math.PI, scale, shadow: false });
        if (pet) {
          pet.userData.baseY = by + 0.56;
          floaters.push({ obj: pet, base: by + 0.56, amp: 0.12, speed: 1.8 + (row * 0.17) + i * 0.05, isPet: true });
        }
        // HTML 이름 태그 (받침대 앞쪽 아래)
        const tag = document.createElement('div');
        tag.className = 'stag';
        tag.style.setProperty('--rc', rc);
        const rate = (PETS_JSON.rarities[rarity].CoinsPerSec || 1);
        tag.innerHTML = `<b>${sp.emoji} ${sp.name}</b><i>${RARITY_NAME[rarity]} · 🪙 ${rate}/초</i>`;
        tags.appendChild(tag);
        orbitersTop.push({ tag, world: new THREE.Vector3(x, by + 0.05, z + 3.85) });
      }
      row += 1;
    }
    hideOverlays();
    showOverlay('showcaseHead');
    showOverlay('showcaseTags');
    document.querySelector('#showcaseHead .sh-sub').innerHTML = '일반 6 · 레어 6 · 에픽 6 · 전설 6 · 신화 4 (총 28종) &nbsp;|&nbsp; 전설·신화는 날개·뿔·왕관·헤일로·회전 링·궤도 행성까지 실제 파츠 1,498개로 제작 &nbsp;|&nbsp; <b>PetsData.luau</b> 그대로 3D 렌더링';
  },

  hatch() {
    clearDyn();
    placeGroup.visible = true;
    setCamera([0, 6.9, 33.5], [0, 4.3, 11.5], 52);
    addAmbientSparkles();
    addChar(8.9, 0.62, 14.2, Math.PI - 0.15);
    // 부화 등장 펫 (무지개 유니콘) — 화면 왼쪽에 크게 등장
    const hero = addPet('rainbow_unicorn', -7.9, 1.45, 12.8, { rotY: Math.PI + 0.3, scale: 1.45, shadowR: 2.0 });
    floaters.push({ obj: hero, base: 1.45, amp: 0.32, speed: 3.0, isPet: true });
    // 따라다니는 펫 2마리 (캐릭터 옆)
    const f1 = addPet('starlight_kitsune', 12.1, 0.25, 17.0, { rotY: Math.PI - 0.35, scale: 0.95 });
    const f2 = addPet('seraph_angel_cat', 6.2, 0.25, 17.5, { rotY: Math.PI - 0.1, scale: 0.95 });
    floaters.push({ obj: f1, base: 0.25, amp: 0.2, speed: 4.4 });
    floaters.push({ obj: f2, base: 0.25, amp: 0.2, speed: 4.0 });
    // 전설 부화 이펙트 (유니콘 위치)
    addPillarFx(-7.9, 0.1, 12.8, '#FFB84D', 2.6, 30);
    addPillarFx(-7.9, 0.1, 12.8, '#FFF3B0', 1.0, 36);
    addRingFx(-7.9, 0.3, 12.8, '#FFB84D', 3.4);
    addRingFx(-7.9, 0.3, 12.8, '#FF5CB8', 2.4);
    addRingFx(-7.9, 0.3, 12.8, '#7FE9FF', 4.4);
    addConfetti(-7.9, 3.0, 12.8, { count: 150, upMin: 10, upMax: 26, spread: 9, lifeMin: 1.5, lifeMax: 2.8, size: 0.8 });
    addGlow(dyn, new THREE.Vector3(-7.9, 1.6, 12.8), new THREE.Vector3(8, 5, 8), '#FFB84D', 0.35);

    pickHud({
      top: true, quests: true, bottom: true, coins: '🪙 12,450', boost: '🍀 행운 2배',
      banner: { text: '🌟 시원 님이 [전설] 무지개 유니콘 을(를) 부화했습니다!' },
      caption: '<b>✨ 전설 부화 연출</b> — 알 흔들림 → 빛기둥 + 폭죽 + 확장 링 + 사운드 → 화면 중앙 대형 카드 + 서버 전체 골드 배너',
    });
    showOverlay('hatchCard');
    setText('hcRarity', '✨ 전설 ✨');
    setText('hcEmoji', '🦄');
    setText('hcName', '무지개 유니콘');
    setText('hcDesc', 'NEW! 펫 가방에 추가되었습니다 ✨');
    setText('hcStats', '🪙 +25 /초 · 전설 등급 · 무지개 갈기·날개·꼬리');
    $('hcRarity').style.color = '#FFB84D';
    $('hcDesc').style.color = '#FFB84D';
    $('hatchCard').style.borderColor = '#FFB84D';
    $('hatchCard').style.boxShadow = '0 0 7vmin rgba(255,184,77,0.85), 0 0 3vmin rgba(255,92,184,0.6), inset 0 0 4vmin rgba(255,224,102,0.18)';
  },

  altar() {
    clearDyn();
    placeGroup.visible = true;
    setCamera([20, 15.5, 25], [62, 12.5, 0], 54);
    addAmbientSparkles();
    // 합체 이펙트 + 네온 펫 탄생
    addPillarFx(62, 0.9, 0, '#FF4FD8', 2.6, 36);
    addPillarFx(62, 0.9, 0, '#4FE8FF', 1.2, 44);
    addPillarFx(62, 0.9, 0, '#FFE066', 0.45, 52);
    addRingFx(62, 1.3, 0, '#FF4FD8', 8.5);
    addRingFx(62, 1.3, 0, '#4FE8FF', 5.8);
    addRingFx(62, 1.3, 0, '#FFE066', 11.5);
    addConfetti(62, 2.6, 0, { count: 170, upMin: 14, upMax: 38, spread: 12, lifeMin: 1.6, lifeMax: 3.1, size: 0.95 });
    addGlow(dyn, new THREE.Vector3(62, 6, 0), new THREE.Vector3(11, 8, 11), '#FF4FD8', 0.32);
    const neonShiba = addPet('shiba', 55.8, 3.2, 4.4, { neon: true, rotY: Math.PI / 2 + 0.25, scale: 1.85, shadowR: 2.2 });
    floaters.push({ obj: neonShiba, base: 3.2, amp: 0.4, speed: 2.8, isPet: true });
    const neonKit = addPet('starlight_kitsune', 52.6, 1.25, -7.2, { neon: true, rotY: Math.PI / 2, scale: 1.35, shadowR: 2.0 });
    floaters.push({ obj: neonKit, base: 1.25, amp: 0.28, speed: 3.4, isPet: true });
    pickHud({
      top: true, quests: true, bottom: true, coins: '🪙 18,900',
      banner: { text: '✨ 시원 님이 [네온] 시바견 을(를) 탄생시켰습니다!', fusion: true },
      caption: '<b>🔮 네온 합체 제단</b> — 대형 네온 아치 + 포탈 + 4개 슬롯 패드 · 같은 종류 펫 4마리 → 포인트 파츠가 Neon 재질 + PointLight + Sparkles 로 진화 (코인 3배 · 전 서버 축하 방송)',
    });
  },

  trade() {
    clearDyn();
    placeGroup.visible = true;
    setCamera([-24, 24, 48], [0, 5, 4], 54);
    addAmbientSparkles();
    addChar(-10.5, 0.62, 22.5, 0.4);
    const g1 = addPet('starlight_kitsune', -15.0, 0.3, 27.0, { rotY: 0.6, scale: 1.1 });
    const g2 = addPet('golden_dragon', -6.5, 0.3, 27.4, { rotY: 0.3, scale: 1.1 });
    floaters.push({ obj: g1, base: 0.3, amp: 0.22, speed: 4.6 });
    floaters.push({ obj: g2, base: 0.3, amp: 0.22, speed: 4.1 });
    pickHud({
      top: true, quests: false, bottom: false, coins: '🪙 12,450', boost: '🍀 행운 2배',
      caption: '<b>🤝 실시간 2인 거래</b> — 6슬롯 거래창 · 펫/물약 등록 · 양쪽 수락 → 3초 카운트다운(아이템 빼면 자동 해제) → 서버 원자적 소유권 교환 · NPC 트레이더로 혼자서도 테스트',
    });
    renderTradeMock();
    showOverlay('tradeModal');
    $('tradeModal').classList.remove('side');
    $('caption').style.maxWidth = '';
  },

  shop() {
    clearDyn();
    placeGroup.visible = true;
    setCamera([15, 11, -34], [8.5, 8.5, -62], 56);
    addAmbientSparkles();
    // 알 상점 앞 캐릭터 + 따라오는 펫
    addChar(-9.2, 0.62, -49.0, 0.2);
    addPet('cheese_cat', -13.2, 0.25, -53.0, { rotY: 0.3, scale: 1.15 });
    addPet('pink_bunny', -5.2, 0.25, -53.4, { rotY: -0.2, scale: 1.15 });
    pickHud({
      top: true, quests: false, bottom: false, coins: '🪙 12,450', boost: '🍀 행운 2배 · ⚡ 빠른 부화',
      caption: '<b>🏪 상점 · 알 진열대</b> — 왼쪽: 회전하는 알 4종 쇼케이스([E] 알 사기) · 오른쪽: 상점 모달(알/포션·부스트/VIP·로벅스 · Studio 테스트 모드)',
    });
    renderShopGrid('robux');
    showOverlay('shopModal');
    $('shopModal').classList.add('side');
    $('caption').style.maxWidth = '39vw';
  },
};

// ── 초기화 & 메인 루프 ─────────────────────────────────────────
let PETS_JSON = null;
const clock = new THREE.Clock();
let elapsed = 0;

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

function setupToolbar() {
  if (!freeMode) return;
  const tb = $('toolbar');
  tb.classList.remove('hidden');
  for (const b of tb.querySelectorAll('button[data-shot]')) {
    b.classList.toggle('active', b.dataset.shot === scenario);
    b.addEventListener('click', () => {
      params.set('shot', b.dataset.shot);
      params.set('free', '1');
      location.search = params.toString();
    });
  }
  // 자유 회전(오빗) + 휠 줌
  let dragging = false, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || scenario === 'showcase') return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    camState.theta -= dx * 0.005;
    camState.phi = THREE.MathUtils.clamp(camState.phi - dy * 0.004, 0.15, 1.52);
    applyOrbitCamera();
  });
  canvas.addEventListener('wheel', (e) => {
    if (scenario === 'showcase') return;
    camState.radius = THREE.MathUtils.clamp(camState.radius * (1 + e.deltaY * 0.001), 14, 220);
    applyOrbitCamera();
  }, { passive: true });
}

async function main() {
  const fillBar = $('ld-fill');
  fillBar.style.width = '18%';
  const [xmlText, petsData] = await Promise.all([
    fetch('Neon_Pet_Plaza.rbxlx?v=v9').then((r) => { if (!r.ok) throw new Error('rbxlx fetch ' + r.status); return r.text(); }),
    fetch('pets.json?v=v9').then((r) => { if (!r.ok) throw new Error('pets.json fetch ' + r.status); return r.json(); }),
  ]);
  PETS_JSON = petsData;
  for (const sp of petsData.species) speciesById[sp.id] = sp;
  fillBar.style.width = '45%';

  const place = buildPlace(scene, xmlText);
  placeGroup = place.group;
  named = place.named;
  window.__NPP = {
    canvases: (place.surfaceJobs || []).map((j) => j.canvasEl),
    labels0: (place.surfaceJobs[0] || {}).labels,
    rsc: renderSurfaceCanvas,
    errors: (place.surfaceJobs || []).map((j) => j.error || null),
    stats: place.stats,
    jobs: (place.surfaceJobs || []).map((j) => ({ path: j.path, face: j.face, labels: j.labels.length, firstText: j.labels[0] ? j.labels[0].text : '', cw: j.canvasEl ? j.canvasEl.width : 0, dataLen: j.canvasEl ? j.canvasEl.toDataURL().length : 0 })),
  };
  fillBar.style.width = '82%';
  await new Promise((r) => setTimeout(r, 30));

  renderShopGrid('eggs');
  $('tradePartner').textContent = '상대: 트레이더 밀로 (NPC)';
  // 퀘스트 문구 (인게임 Config.Quests 와 동일)
  const qSpans = document.querySelectorAll('#hudQuests .quest span');
  if (qSpans[0]) qSpans[0].textContent = '코인 10개 모으기';
  if (qSpans[1]) qSpans[1].textContent = '알 1개 까기';
  if (qSpans[2]) qSpans[2].textContent = '펫 쓰다듬기 또는 타기 1회';

  if (!scenarios[scenario]) scenario = 'overview';
  scenarios[scenario]();
  setupToolbar();

  fillBar.style.width = '100%';
  setTimeout(() => $('loading').classList.add('done'), 120);

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    const t = elapsed;
    for (const p of petAnims) updatePet(p, t);
    for (const f of floaters) f.obj.position.y = f.base + Math.sin(t * f.speed) * f.amp;
    for (const p of pillars) updatePillar(p, t);
    for (const r of rings) updateRing(r, t);
    for (const c of confettis) c.update(dt, t);
    if (sparkles) sparkles.rotation.y = t * 0.03;
    // 도감 태그 위치 갱신
    if (scenario === 'showcase' && orbitersTop.length) {
      const w = window.innerWidth, h = window.innerHeight;
      for (const o of orbitersTop) {
        const v = o.world.clone().project(camera);
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        o.tag.style.left = x.toFixed(1) + 'px';
        o.tag.style.top = y.toFixed(1) + 'px';
      }
    }
    renderer.render(scene, camera);
    window.__PREVIEW_READY__ = true;
  });
}

main().catch((err) => {
  console.error(err);
  const sub = document.querySelector('.ld-sub');
  if (sub) sub.textContent = '오류: ' + (err && err.message ? err.message : String(err));
});
