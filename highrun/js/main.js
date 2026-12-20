// ────────────────────────────────────────────────────────────────
// HIGH RUN · 3D 당구장 — 메인 앱 (렌더링 · 입력 · 규칙 · UI)
// ────────────────────────────────────────────────────────────────
import * as THREE from '../vendor/three.module.min.js?v=5';
import { MODES, CUES, TABLE_Y, ROOM, BALL_COLORS, CUE_LEN, START_COINS } from './config.js?v=5';
import { World } from './world.js?v=5';
import { Physics } from './physics.js?v=5';
import { Sound } from './audio.js?v=5';
import { Save } from './save.js?v=5';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CAROM_TARGET = 50;
const EYE_H = 1.58;
const MOVE_SPEED = 2.35;
const FIXED = 1 / 360;

// ── 렌더러 / 씬 / 카메라 ─────────────────────────────────────────
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.05, 60);
camera.rotation.order = 'YXZ';
camera.position.set(-2.15, EYE_H, 0);

const world = new World(scene, renderer);
const physics = new Physics(MODES.four.table);
const sound = new Sound();
const save = new Save();
sound.enabled = save.data.sound !== false;

// ── 플레이어 & 게임 상태 ────────────────────────────────────────
const player = { x: -2.15, z: 0, yaw: -Math.PI / 2, pitch: -0.28, fov: 66 };
let power = 0.55;
const spin = { x: 0, y: 0 };
const charge = { active: false, value: 0, startT: 0, source: null };
const powerDrag = { active: false, id: null, startY: 0 };
const look = { active: false, id: null, x: 0, y: 0 };
const keys = new Set();
const joy = { active: false, id: null, x: 0, y: 0 };

const game = {
  modeId: 'four', matchType: 'practice', practice: true,
  phase: 'menu',            // menu | aim | rolling | ended
  turn: 0, scores: [0, 0], shots: 0,
  groups: { p1: null, p2: null, open: true },
  breakDone: false,
  shot: null,
  balls: [],
  matchEnded: false,
};

let acc = 0;
let selectedMode = 'four';
let selectedMatch = 'practice';
let mmBig = false;
let spinDrag = null;
let flashTimer = null;
let toastTimer = null;

// ── HUD / UI 헬퍼 ───────────────────────────────────────────────
function isPaused() {
  return !$('menu').classList.contains('hidden') || !$('shop').classList.contains('hidden') || !$('result').classList.contains('hidden');
}

function toast(text, ms = 1900) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function flashResult(text, tone = 'neutral') {
  const el = $('shot-result');
  el.className = tone;
  el.textContent = text;
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function drawScoreboard() {
  if (!world.scoreboard) return;
  world.updateScoreboard({
    modeName: MODES[game.modeId].name,
    practice: game.practice,
    p1: game.scores[0],
    p2: game.scores[1],
    turn: game.turn,
    level: save.data.level,
    coins: save.data.coins,
  });
}

function updateTurnBanner() {
  const el = $('turn-banner');
  if (game.matchType === 'practice') {
    el.textContent = game.modeId === 'eight' ? '연습 모드 · 8번 공을 넣으면 클리어!' : `연습 모드 · 목표 ${CAROM_TARGET}점`;
    el.className = 'p1';
  } else {
    let grp = '';
    if (game.modeId === 'eight' && !game.groups.open) {
      const g = game.groups[game.turn === 0 ? 'p1' : 'p2'];
      grp = g === 'solid' ? ' · 솔리드(1-7)' : (g === 'stripe' ? ' · 스트라이프(9-15)' : '');
    }
    el.textContent = `PLAYER ${game.turn + 1} 차례${grp}`;
    el.className = game.turn === 0 ? 'p1' : 'p2';
  }
}

function updateShootButtonState() {
  const canShoot = game.phase === 'aim' && !isPaused();
  $('btn-shoot').classList.toggle('disabled', !canShoot);
}

function updateHud() {
  const mode = MODES[game.modeId];
  $('hud-mode').textContent = mode.name;
  $('hud-match').textContent = game.practice ? '연습 모드' : '2인 대전';
  $('hud-target').textContent = game.modeId === 'eight' ? '8번 공 승리' : `목표 ${CAROM_TARGET}점`;
  $('score-0').textContent = game.scores[0];
  $('score-1').textContent = game.scores[1];
  $('pcard-0').classList.toggle('active', game.practice || game.turn === 0);
  $('pcard-1').classList.toggle('active', !game.practice && game.turn === 1);
  $('pcard-1').style.display = game.practice ? 'none' : '';
  $('pcard-0').querySelector('.pname').textContent = game.practice ? 'MY SCORE' : 'PLAYER 1';
  $('hud-lv').textContent = save.data.level;
  const pr = save.xpProgress();
  $('hud-xp').style.width = `${Math.round(pr.ratio * 100)}%`;
  $('hud-coins').textContent = save.data.coins;
  $('btn-sound').textContent = save.data.sound ? '🔊' : '🔇';
  $('shop-lv').textContent = save.data.level;
  $('shop-coins').textContent = save.data.coins;
  updateShootButtonState();
  updateTurnBanner();
  drawScoreboard();
}

function updatePowerUI(display) {
  const v = display !== undefined ? display : (charge.active ? charge.value : power);
  const pct = Math.round(clamp(v, 0, 1) * 100);
  $('power-fill').style.height = `${pct}%`;
  $('power-knob').style.bottom = `${pct}%`;
  $('power-val').textContent = pct;
}

function updateSpinUI() {
  $('spin-dot').style.left = `${50 + spin.x * 35}%`;
  $('spin-dot').style.top = `${50 - spin.y * 35}%`;
}

// ── 공 배치 & 월드 로드 ──────────────────────────────────────────
function createBallDefs(modeId) {
  const t = MODES[modeId].table;
  const r = t.r, W = t.W;
  if (modeId === 'four') {
    return [
      { kind: 'cue', dots: true, number: 0, x: -0.78, z: 0.0 },
      { kind: 'r', number: 0, x: 0.40, z: 0.025 },
      { kind: 'r', number: 0, x: 0.50, z: -0.30 },
    ];
  }
  if (modeId === 'three') {
    return [
      { kind: 'cue', dots: false, number: 0, x: -0.78, z: 0.0 },
      { kind: 'y', number: 0, x: 0.48, z: 0.115 },
      { kind: 'r', number: 0, x: 0.48, z: -0.115 },
    ];
  }
  // eight-ball rack
  const defs = [{ kind: 'cue', dots: false, number: 0, x: -W / 4, z: 0 }];
  const rows = [[1], [9, 2], [10, 8, 3], [11, 4, 12, 5], [13, 6, 14, 7, 15]];
  const footX = W / 4;
  const gap = 2 * r * 1.02;
  rows.forEach((row, i) => {
    row.forEach((num, j) => {
      defs.push({
        kind: 'num', number: num,
        x: footX + i * gap * Math.cos(Math.PI / 6),
        z: (j - (row.length - 1) / 2) * gap,
      });
    });
  });
  return defs;
}

function loadModeWorld(modeId) {
  const mode = MODES[modeId];
  world.setMode(mode);
  physics.setConfig(mode.table);
  const defs = createBallDefs(modeId);
  game.balls = physics.load(defs);
  world.setBalls(defs, mode.table.r);
  world.syncBalls(game.balls);
}

// ── 물리 이벤트 → 샷 추적 & 사운드 ───────────────────────────────
function newShotTracker() {
  return {
    cueHits: [],
    firstObj: -1, secondObj: -1,
    cushions: 0, cushionsAtSecond: -1,
    cuePocketed: false,
    potted: [],
    firstContactNumber: 0,
  };
}

physics.onEvent = (type, d) => {
  const balls = physics.balls;
  if (type === 'hit') {
    sound.ballHit(d.speed);
    if (!game.shot) return;
    const a = balls[d.a], b = balls[d.b];
    if (!a || !b) return;
    const cueIdx = a.kind === 'cue' ? d.a : (b.kind === 'cue' ? d.b : -1);
    if (cueIdx < 0) return;
    const objIdx = cueIdx === d.a ? d.b : d.a;
    const obj = balls[objIdx];
    if (!obj || obj.kind === 'cue') return;
    const s = game.shot;
    // 같은 적구가 여러 번 맞아도 "맞힌 적구 수"는 종류 기준
    if (!s.cueHits.includes(objIdx)) s.cueHits.push(objIdx);
    if (s.firstObj < 0) {
      s.firstObj = objIdx;
      s.firstContactNumber = obj.number || 0;
    } else if (s.secondObj < 0 && objIdx !== s.firstObj) {
      s.secondObj = objIdx;
      s.cushionsAtSecond = s.cushions;
    }
  } else if (type === 'cushion') {
    sound.cushion(d.speed);
    if (game.shot && game.phase === 'rolling' && balls[d.ball] && balls[d.ball].kind === 'cue' && !game.shot.cuePocketed) {
      game.shot.cushions += 1;
    }
  } else if (type === 'pocket') {
    sound.pocket();
    if (game.shot) {
      const b = balls[d.ball];
      if (!b) return;
      if (b.kind === 'cue') game.shot.cuePocketed = true;
      else game.shot.potted.push({ idx: d.ball, number: b.number || 0 });
    }
  }
};

// ── 점수 & 보상 ─────────────────────────────────────────────────
function afterAward(levelUps) {
  if (levelUps > 0) {
    sound.levelUp();
    toast(`🎉 LEVEL UP! Lv.${save.data.level}`, 2400);
  }
}

function addPoints(points) {
  game.scores[game.turn] += points;
  const ups = save.addXp(points);
  save.addCoins(Math.ceil(points / 2));
  save.data.stats.scored += 1;
  save.data.stats.best = Math.max(save.data.stats.best, game.scores[game.turn]);
  save.write();
  afterAward(ups);
}

function awardPot(count) {
  const ups = save.addXp(4 * count);
  save.addCoins(2 * count);
  save.write();
  afterAward(ups);
}

// ── 8볼 규칙 ────────────────────────────────────────────────────
function groupOf(num) {
  if (num >= 1 && num <= 7) return 'solid';
  if (num >= 9 && num <= 15) return 'stripe';
  return 'eight';
}
function remainingGroup(group) {
  return game.balls.filter((b) => b.kind === 'num' && !b.pocketed && groupOf(b.number) === group).length;
}
function findFreeSpot(x0, z0, r) {
  const dims = world.dims;
  const limX = dims.W / 2 - r - 0.002, limZ = dims.D / 2 - r - 0.002;
  const offs = [[0, 0], [0, 0.08], [0, -0.08], [0.08, 0], [-0.08, 0], [0.08, 0.08], [-0.08, 0.08], [0.08, -0.08], [-0.08, -0.08],
    [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16], [0.16, 0.1], [-0.16, 0.1], [0.16, -0.1], [-0.16, -0.1], [0.24, 0], [-0.24, 0]];
  for (const [ox, oz] of offs) {
    const x = x0 + ox, z = z0 + oz;
    if (Math.abs(x) > limX || Math.abs(z) > limZ) continue;
    let ok = true;
    for (const b of game.balls) {
      if (b.pocketed) continue;
      if (Math.hypot(b.x - x, b.z - z) < 2 * r + 0.004) { ok = false; break; }
    }
    if (ok) return { x, z };
  }
  return { x: x0, z: z0 };
}
function respotCue() {
  const cue = game.balls.find((b) => b.kind === 'cue');
  if (!cue) return;
  const dims = world.dims;
  const p = findFreeSpot(-dims.W / 4, 0, dims.r);
  cue.x = p.x; cue.z = p.z; cue.vx = 0; cue.vz = 0; cue.spinTop = 0; cue.spinSide = 0; cue.pocketed = false;
  world.syncBalls(game.balls);
}
function respotEight() {
  const b8 = game.balls.find((b) => b.kind === 'num' && b.number === 8);
  if (!b8) return;
  const dims = world.dims;
  const p = findFreeSpot(dims.W / 4, 0, dims.r);
  b8.x = p.x; b8.z = p.z; b8.vx = 0; b8.vz = 0; b8.pocketed = false;
  world.syncBalls(game.balls);
}

function evalEight(s) {
  const active = game.turn;
  const key = active === 0 ? 'p1' : 'p2';
  const oppKey = active === 0 ? 'p2' : 'p1';
  const myGroup = game.groups[key];
  const isBreak = !game.breakDone;
  const potted = s.potted.slice();
  const pottedEight = potted.some((p) => p.number === 8);
  const pottedObjs = potted.filter((p) => p.number !== 8);
  const contact = s.firstContactNumber;
  let foul = false;
  const reasons = [];
  let msg = '', tone = 'neutral', continues = false, winner = -1;

  if (contact === 0) { foul = true; reasons.push('노컨택트'); }
  else if (contact === 8 && (!myGroup || remainingGroup(myGroup) > 0)) { foul = true; reasons.push('8번 공 먼저 터치'); }
  else if (myGroup && contact !== 8 && groupOf(contact) !== myGroup) { foul = true; reasons.push('상대 그룹 먼저 터치'); }
  if (s.cuePocketed) { foul = true; reasons.push('큐볼 포켓'); }

  if (pottedEight) {
    if (isBreak) {
      respotEight();
      msg = '브레이크 8번 포켓 · 8번 리스폿';
    } else {
      // 이 샷 이전에 이미 내 그룹이 클리어된 상태여야 합법 승리
      const myGroupPotsThisShot = myGroup ? pottedObjs.filter((p) => groupOf(p.number) === myGroup).length : 0;
      const clearedBeforeShot = myGroup && remainingGroup(myGroup) === 0 && myGroupPotsThisShot === 0;
      if (clearedBeforeShot && !foul) {
        return { msg: '8번 공 포켓! 🎉', tone: 'score', foul: false, winner: active, continues: false };
      }
      if (game.practice) {
        respotEight();
        foul = true; reasons.push('8번 조기 포켓');
      } else {
        return { msg: '8번 공 조기 포켓…', tone: 'foul', foul: true, winner: 1 - active, continues: false };
      }
    }
  }

  let myPots = 0;
  if (!foul) {
    if (!myGroup) {
      if (pottedObjs.length > 0) {
        continues = true;
        myPots = pottedObjs.length;
        if (!isBreak) {
          const grp = groupOf(pottedObjs[0].number);
          game.groups[key] = grp;
          game.groups[oppKey] = grp === 'solid' ? 'stripe' : 'solid';
          game.groups.open = false;
          msg = `${grp === 'solid' ? '솔리드(1-7)' : '스트라이프(9-15)'} 그룹 배정! `;
        } else {
          msg = '브레이크 성공! ';
        }
      }
    } else {
      myPots = pottedObjs.filter((p) => groupOf(p.number) === myGroup).length;
      const oppPots = pottedObjs.length - myPots;
      if (myPots > 0) { continues = true; msg = `${myPots}구 포켓! `; }
      else if (oppPots > 0) { msg = '상대 공 포켓 · 턴 넘어감'; }
    }
  }

  if (myPots > 0) {
    game.scores[active] += myPots;
    awardPot(myPots);
  }

  if (pottedObjs.length > 0 && !foul) {
    save.data.stats.scored += 1;
    save.data.stats.best = Math.max(save.data.stats.best, game.scores[active]);
    save.write();
  }

  if (foul) {
    msg = '파울 · ' + reasons.join(' + ');
    tone = 'foul';
    // 큐볼 포켓, 또는 대전 모드의 파울(상대 볼인핸드)이면 큐볼을 헤드 스팟으로
    if (s.cuePocketed || !game.practice) respotCue();
    if (game.practice) continues = true;
  }

  if (isBreak && !foul) game.breakDone = true;

  if (!foul && myGroup && continues && remainingGroup(myGroup) === 0 && !pottedEight) {
    msg += ' 그룹 클리어! 8번 공을 노리세요';
  }

  if (!msg) msg = '턴 종료';
  return { msg: msg.trim(), tone, foul, winner, continues };
}

// ── 샷 발사 & 종료 판정 ──────────────────────────────────────────
function shoot(powerFrac, spinX, spinY) {
  if (game.phase !== 'aim' || isPaused()) return false;
  const cue = game.balls.find((b) => b.kind === 'cue' && !b.pocketed);
  if (!cue) return false;
  const p = clamp(powerFrac, 0.05, 1);
  const dirX = -Math.sin(player.yaw), dirZ = -Math.cos(player.yaw);
  const v0 = 0.55 + p * 7.85;
  cue.vx = dirX * v0; cue.vz = dirZ * v0;
  cue.spinSide = clamp(spinX, -1, 1) * v0 * 0.42;
  cue.spinTop = clamp(spinY, -1, 1) * v0 * 0.62;
  game.phase = 'rolling';
  game.shot = newShotTracker();
  game.shots += 1;
  save.data.stats.shots += 1;
  save.write();
  sound.cueHit(p);
  acc = 0;
  world.hideAim();
  world.updateCue(cue.x, cue.z, dirX, dirZ, 0, false);
  updateShootButtonState();
  return true;
}

function endShot() {
  const s = game.shot || newShotTracker();
  const modeId = game.modeId;
  let msg = '', tone = 'neutral', foul = false, winner = -1, continues = false;

  if (modeId === 'four') {
    const distinct = new Set(s.cueHits).size;
    if (distinct >= 2) { msg = '더블 히트! +10점'; tone = 'score'; continues = true; addPoints(10); }
    else if (distinct === 1) { msg = '1적구 히트 +5점'; tone = 'score'; continues = true; addPoints(5); }
    else { msg = '파울 · 노힛'; tone = 'foul'; foul = true; }
  } else if (modeId === 'three') {
    const distinct = new Set(s.cueHits).size;
    if (distinct >= 2) {
      const c = Math.max(0, s.cushionsAtSecond);
      if (c >= 3) { msg = `3쿠션 성공! +10점`; tone = 'score'; continues = true; addPoints(10); }
      else { msg = `쿠션 부족 (${c}/3) · 실패`; tone = 'foul'; foul = true; }
    } else { msg = '파울 · 적구 미스'; tone = 'foul'; foul = true; }
  } else {
    const r = evalEight(s);
    msg = r.msg; tone = r.tone; foul = r.foul; winner = r.winner; continues = r.continues;
  }

  flashResult(msg, tone);
  if (tone === 'score') sound.score();
  if (tone === 'foul') sound.foul();

  if (winner >= 0) { finishMatch(winner); return; }

  if (modeId !== 'eight' && game.scores[game.turn] >= CAROM_TARGET) {
    finishMatch(game.turn);
    return;
  }

  if (!game.practice && !continues) game.turn = 1 - game.turn;

  game.phase = 'aim';
  game.shot = null;
  acc = 0;
  world.syncBalls(game.balls);
  updateHud();
}

function finishMatch(winner) {
  game.phase = 'ended';
  game.matchEnded = true;
  game.shot = null;
  world.hideAim();
  world.updateCue(0, 0, 1, 0, 0, false);
  const practice = game.practice;
  const bonusXp = practice ? 60 : 100;
  const bonusCoins = practice ? 40 : 60;
  const ups = save.addXp(bonusXp);
  save.addCoins(bonusCoins);
  save.data.stats.games += 1;
  if (!practice && winner === 0) save.data.stats.wins += 1;
  save.write();
  afterAward(ups);
  updateHud();

  let title, desc;
  if (practice) {
    title = '🎯 목표 달성!';
    desc = `${MODES[game.modeId].name} 연습 완료 — 점수 ${game.scores[0]}점\n보상: XP +${bonusXp} · 🪙 +${bonusCoins}`;
  } else {
    title = `🏆 PLAYER ${winner + 1} 승리!`;
    desc = `PLAYER 1 ${game.scores[0]}  ·  PLAYER 2 ${game.scores[1]}\n보상: XP +${bonusXp} · 🪙 +${bonusCoins}`;
  }
  $('result-title').textContent = title;
  $('result-desc').textContent = desc;
  setTimeout(() => {
    if (game.phase === 'ended' && $('shop').classList.contains('hidden')) $('result').classList.remove('hidden');
    updateShootButtonState();
  }, 750);
}

// ── 게임 시작 / 메뉴 / 상점 ─────────────────────────────────────
function startMatch(modeId, matchType) {
  game.modeId = modeId;
  game.matchType = matchType;
  game.practice = matchType === 'practice';
  loadModeWorld(modeId);
  world.setCue(save.cue(save.data.equipped));

  game.turn = 0;
  game.scores = [0, 0];
  game.shots = 0;
  game.groups = { p1: null, p2: null, open: true };
  game.breakDone = false;
  game.matchEnded = false;
  game.phase = 'aim';
  game.shot = null;

  player.x = -2.15; player.z = 0; player.yaw = -Math.PI / 2; player.pitch = -0.28; player.fov = 66;
  power = 0.55; spin.x = 0; spin.y = 0;
  charge.active = false; charge.value = 0;
  keys.clear();
  acc = 0;

  $('menu').classList.add('hidden');
  $('shop').classList.add('hidden');
  $('result').classList.add('hidden');
  $('hud').classList.remove('hidden');
  updatePowerUI(); updateSpinUI();
  updateHud();
  world.syncBalls(game.balls);
  toast(`${MODES[modeId].name} · ${game.practice ? '연습 모드' : '2인 대전'} 시작!`, 1800);
}

function buildModeCards() {
  const wrap = $('mode-cards');
  wrap.innerHTML = '';
  for (const id of ['four', 'three', 'eight']) {
    const m = MODES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-card' + (id === selectedMode ? ' active' : '');
    btn.dataset.mode = id;
    btn.innerHTML = `<div class="mt">${m.name}</div><div class="ms">${m.sub}</div><div class="md">${m.desc}</div>`;
    btn.addEventListener('click', () => { selectedMode = id; buildModeCards(); sound.click(); });
    wrap.appendChild(btn);
  }
}

function syncMatchSeg() {
  $('match-seg').querySelectorAll('button').forEach((x) => {
    x.classList.toggle('active', x.dataset.match === selectedMatch);
  });
}

function openMenu() {
  if (game.phase === 'rolling') { toast('공이 멈춘 뒤에 메뉴를 열 수 있어요'); return; }
  selectedMode = game.modeId;
  selectedMatch = game.matchType;
  buildModeCards();
  syncMatchSeg();
  $('menu').classList.remove('hidden');
  $('btn-resume').classList.toggle('hidden', !(game.phase === 'aim' || game.phase === 'ended'));
  if (game.phase === 'ended') $('btn-resume').classList.add('hidden');
  $('result').classList.add('hidden');
  updateShootButtonState();
  sound.click();
}

function resumeGame() {
  if (game.phase !== 'aim') return;
  $('menu').classList.add('hidden');
  updateShootButtonState();
  sound.click();
}

function renderShop() {
  const list = $('cue-list');
  list.innerHTML = '';
  $('shop-lv').textContent = save.data.level;
  $('shop-coins').textContent = save.data.coins;
  for (const cue of CUES) {
    const owned = save.has(cue.id);
    const equipped = save.data.equipped === cue.id;
    const lvOk = save.data.level >= cue.lv;
    const coinOk = save.data.coins >= cue.price;
    let btnLabel, btnCls, btnAction;
    if (equipped) { btnLabel = '✓ 장착중'; btnCls = 'cue-btn equipped'; btnAction = 'none'; }
    else if (owned) { btnLabel = '장착하기'; btnCls = 'cue-btn'; btnAction = 'equip'; }
    else if (lvOk && coinOk) { btnLabel = `해금하기 · 🪙 ${cue.price}`; btnCls = 'cue-btn unlock'; btnAction = 'unlock'; }
    else {
      btnLabel = !lvOk && !coinOk ? `LV.${cue.lv} · 코인 부족` : (!lvOk ? `LV.${cue.lv} 달성 필요` : `코인 ${cue.price - save.data.coins}개 부족`);
      btnCls = 'cue-btn'; btnAction = 'locked';
    }
    const card = document.createElement('div');
    card.className = 'cue-card' + (equipped ? ' equipped' : '') + (!owned && !(lvOk && coinOk) ? ' locked' : '');
    card.dataset.cue = cue.id;
    card.innerHTML = `
      <div class="cue-preview"><div class="cue-bar" style="background:${cue.css}"></div></div>
      <div class="cue-name">${cue.name}</div>
      <div class="cue-desc">${cue.desc}</div>
      <div class="cue-meta"><span class="req lv">LV.${cue.lv}</span><span class="req coin">🪙 ${cue.price === 0 ? '무료' : cue.price}</span></div>
      <button type="button" class="${btnCls}" data-action="${btnAction}" ${btnAction === 'none' ? 'disabled' : ''}>${btnLabel}</button>
    `;
    list.appendChild(card);
  }
}

function openShop() {
  if (game.phase === 'rolling') { toast('공이 멈춘 뒤에 상점을 열 수 있어요'); return; }
  renderShop();
  $('shop').classList.remove('hidden');
  updateShootButtonState();
  sound.click();
}

function closeShop() {
  $('shop').classList.add('hidden');
  updateShootButtonState();
  sound.click();
}

$('cue-list').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  const card = e.target.closest('.cue-card');
  if (!btn || !card) return;
  const cue = CUES.find((c) => c.id === card.dataset.cue);
  if (!cue) return;
  if (btn.dataset.action === 'equip') {
    if (save.equip(cue.id)) {
      world.setCue(cue);
      sound.click();
      toast(`🎱 ${cue.name} 장착 완료!`);
      renderShop(); updateHud();
    }
  } else if (btn.dataset.action === 'unlock') {
    const res = save.unlock(cue);
    if (res.ok) {
      world.setCue(cue);
      sound.unlockSfx();
      toast(`🎉 ${cue.name} 해금 & 장착!`);
      renderShop(); updateHud();
    } else {
      toast(res.reason === 'level' ? `LV.${cue.lv} 이상 필요` : '코인이 부족해요');
    }
  } else if (btn.dataset.action === 'locked') {
    const needLv = save.data.level < cue.lv;
    const needCoin = save.data.coins < cue.price;
    toast(needLv && needCoin ? `LV.${cue.lv} 달성 + 코인 ${cue.price}개 필요` : (needLv ? `LV.${cue.lv} 달성 필요` : `코인 ${cue.price - save.data.coins}개 부족`));
  }
});

// ── 입력: 키보드 / 포인터 / 조이스틱 / 당점 / 파워 ───────────────
function beginCharge() {
  if (game.phase !== 'aim' || isPaused()) return;
  sound.unlock();
  charge.active = true;
  charge.value = 0;
  charge.startT = performance.now();
}

function endCharge() {
  if (!charge.active) return;
  charge.active = false;
  const held = performance.now() - charge.startT;
  const p = held > 140 ? charge.value : power;
  charge.value = 0;
  updatePowerUI();
  if (game.phase === 'aim' && !isPaused()) shoot(p, spin.x, spin.y);
}

window.addEventListener('pointerdown', () => sound.unlock(), { capture: true });
window.addEventListener('keydown', () => sound.unlock(), { capture: true });
window.addEventListener('touchstart', () => sound.unlock(), { capture: true, passive: true });

window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) beginCharge();
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'KeyM' || e.code === 'Tab') {
    if (e.code === 'Tab') e.preventDefault();
    mmBig = !mmBig;
    $('minimap-wrap').classList.toggle('big', mmBig);
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') { e.preventDefault(); endCharge(); }
});
window.addEventListener('blur', () => {
  keys.clear();
  if (charge.active) { charge.active = false; charge.value = 0; updatePowerUI(); }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (isPaused()) return;
  if (e.pointerType === 'mouse' && e.button === 2) {
    if (game.phase !== 'aim') return;
    e.preventDefault();
    powerDrag.active = true; powerDrag.id = e.pointerId; powerDrag.startY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    return;
  }
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  look.active = true; look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (look.active && e.pointerId === look.id) {
    const dx = e.clientX - look.x, dy = e.clientY - look.y;
    look.x = e.clientX; look.y = e.clientY;
    const touch = e.pointerType === 'touch';
    const sens = touch ? 0.0046 : 0.0030;
    player.yaw -= dx * sens;
    player.pitch = clamp(player.pitch - dy * (touch ? 0.0040 : 0.0028), -1.15, 0.75);
  } else if (powerDrag.active && e.pointerId === powerDrag.id) {
    const dy = e.clientY - powerDrag.startY;
    power = clamp(dy / 165, 0.05, 1);
    updatePowerUI();
  }
});
function endCanvasPointer(e) {
  if (look.active && e.pointerId === look.id) { look.active = false; look.id = null; }
  if (powerDrag.active && e.pointerId === powerDrag.id) {
    powerDrag.active = false; powerDrag.id = null;
    if (game.phase === 'aim' && !isPaused()) shoot(power, spin.x, spin.y);
  }
}
canvas.addEventListener('pointerup', endCanvasPointer);
canvas.addEventListener('pointercancel', endCanvasPointer);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  player.fov = clamp(player.fov + e.deltaY * 0.022, 30, 84);
}, { passive: false });

// 포인터 락
$('btn-lock').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  else if (canvas.requestPointerLock) canvas.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  $('btn-lock').textContent = document.pointerLockElement === canvas ? '🖱 락 해제' : '🖱 마우스 락';
});
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas) {
    player.yaw -= e.movementX * 0.0022;
    player.pitch = clamp(player.pitch - e.movementY * 0.0022, -1.15, 0.75);
  }
});

// 파워 슬라이더 (커스텀 세로 트랙)
const powerTrack = $('power-track');
function setPowerFromEvent(e) {
  const rect = powerTrack.getBoundingClientRect();
  const t = 1 - (e.clientY - rect.top) / rect.height;
  power = clamp(t, 0.05, 1);
  updatePowerUI();
}
powerTrack.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sound.unlock();
  try { powerTrack.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  powerTrack.dataset.drag = String(e.pointerId);
  setPowerFromEvent(e);
});
powerTrack.addEventListener('pointermove', (e) => {
  if (powerTrack.dataset.drag === String(e.pointerId)) setPowerFromEvent(e);
});
const powerTrackEnd = (e) => { if (powerTrack.dataset.drag === String(e.pointerId)) delete powerTrack.dataset.drag; };
powerTrack.addEventListener('pointerup', powerTrackEnd);
powerTrack.addEventListener('pointercancel', powerTrackEnd);

// 샷 버튼
const shootBtn = $('btn-shoot');
shootBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  beginCharge();
  try { shootBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
shootBtn.addEventListener('pointerup', (e) => { e.preventDefault(); endCharge(); });
shootBtn.addEventListener('pointercancel', () => {
  if (charge.active) { charge.active = false; charge.value = 0; updatePowerUI(); }
});
shootBtn.addEventListener('contextmenu', (e) => e.preventDefault());

// 당점 패드
const spinPad = $('spin-pad');
function setSpinFromEvent(e) {
  const rect = spinPad.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const rad = rect.width / 2 - 9;
  let dx = (e.clientX - cx) / rad, dy = (e.clientY - cy) / rad;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  spin.x = clamp(dx, -1, 1);
  spin.y = clamp(-dy, -1, 1);
  updateSpinUI();
}
spinPad.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sound.unlock();
  try { spinPad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  spinDrag = e.pointerId;
  setSpinFromEvent(e);
});
spinPad.addEventListener('pointermove', (e) => { if (spinDrag === e.pointerId) setSpinFromEvent(e); });
const spinEnd = (e) => { if (spinDrag === e.pointerId) spinDrag = null; };
spinPad.addEventListener('pointerup', spinEnd);
spinPad.addEventListener('pointercancel', spinEnd);
spinPad.addEventListener('dblclick', () => { spin.x = 0; spin.y = 0; updateSpinUI(); });

// 조이스틱
const joyEl = $('joystick'), joyKnob = $('joy-knob');
const JOY_R = 42;
function moveJoy(e) {
  const rect = joyEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > JOY_R) { dx = dx / len * JOY_R; dy = dy / len * JOY_R; }
  joy.x = dx / JOY_R; joy.y = dy / JOY_R;
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joyEl.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sound.unlock();
  joy.active = true; joy.id = e.pointerId;
  try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  moveJoy(e);
});
joyEl.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) moveJoy(e); });
function joyEnd(e) {
  if (joy.active && e.pointerId === joy.id) {
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
    joyKnob.style.transform = 'translate(-50%, -50%)';
  }
}
joyEl.addEventListener('pointerup', joyEnd);
joyEl.addEventListener('pointercancel', joyEnd);

// 상점 / 메뉴 / 결과 버튼
$('btn-menu').addEventListener('click', (e) => { e.currentTarget.blur(); openMenu(); });
$('btn-shop').addEventListener('click', (e) => { e.currentTarget.blur(); openShop(); });
$('btn-menu-shop').addEventListener('click', (e) => { e.currentTarget.blur(); openShop(); });
$('btn-shop-close').addEventListener('click', (e) => { e.currentTarget.blur(); closeShop(); });
$('btn-start').addEventListener('click', (e) => { e.currentTarget.blur(); sound.click(); startMatch(selectedMode, selectedMatch); });
$('btn-resume').addEventListener('click', (e) => { e.currentTarget.blur(); resumeGame(); });
$('btn-sound').addEventListener('click', (e) => {
  e.currentTarget.blur();
  sound.unlock();
  save.data.sound = !save.data.sound;
  sound.enabled = save.data.sound;
  save.write();
  updateHud();
  sound.click();
});
$('btn-menu-reset').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (window.confirm('레벨·코인·큐 스킨 세이브를 초기화할까요?')) {
    save.reset();
    world.setCue(save.cue(save.data.equipped));
    updateHud();
    renderShop();
    toast('세이브를 초기화했습니다');
  }
});
$('match-seg').querySelectorAll('button').forEach((b) => {
  b.addEventListener('click', () => {
    selectedMatch = b.dataset.match;
    syncMatchSeg();
    sound.click();
  });
});
$('minimap-wrap').addEventListener('click', () => {
  mmBig = !mmBig;
  $('minimap-wrap').classList.toggle('big', mmBig);
});
$('btn-result-again').addEventListener('click', (e) => {
  e.currentTarget.blur();
  sound.click();
  startMatch(game.modeId, game.matchType);
});
$('btn-result-menu').addEventListener('click', (e) => {
  e.currentTarget.blur();
  $('result').classList.add('hidden');
  openMenu();
});

// ── 미니맵 (탑뷰) ────────────────────────────────────────────────
const mmCanvas = $('minimap');
const mctx = mmCanvas.getContext('2d');
function mmRoundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawMinimap() {
  if (!world.dims || !game.balls.length) return;
  const dims = world.dims;
  const cw = mmCanvas.width, ch = mmCanvas.height;
  mctx.clearRect(0, 0, cw, ch);
  const padX = 20, padY = 16;
  let th = ch - padY * 2, tw = th * (dims.W / dims.D);
  if (tw > cw - padX * 2) { tw = cw - padX * 2; th = tw / (dims.W / dims.D); }
  const ox = (cw - tw) / 2, oy = (ch - th) / 2;
  const SX = (x) => ox + (x + dims.W / 2) / dims.W * tw;
  const SZ = (z) => oy + (z + dims.D / 2) / dims.D * th;

  mctx.fillStyle = '#1b86d8';
  mmRoundRect(mctx, ox, oy, tw, th, 10); mctx.fill();
  mctx.strokeStyle = 'rgba(255,255,255,.4)'; mctx.lineWidth = 2; mctx.stroke();

  if (dims.pocket) {
    mctx.fillStyle = '#04070c';
    const rr = Math.max(6, dims.pocketR / dims.W * tw);
    for (const [px, pz] of [[-dims.W / 2, -dims.D / 2], [dims.W / 2, -dims.D / 2], [-dims.W / 2, dims.D / 2], [dims.W / 2, dims.D / 2], [0, -dims.D / 2], [0, dims.D / 2]]) {
      mctx.beginPath(); mctx.arc(SX(px), SZ(pz), rr, 0, 6.283); mctx.fill();
    }
  }

  // 조준선
  if (game.phase === 'aim' && !isPaused()) {
    const cue = game.balls.find((b) => b.kind === 'cue' && !b.pocketed);
    if (cue) {
      const dx = -Math.sin(player.yaw), dz = -Math.cos(player.yaw);
      const hit = physics.raycast(cue.x, cue.z, dx, dz, game.balls.indexOf(cue));
      if (hit.t > 0) {
        mctx.strokeStyle = 'rgba(255,255,255,.9)'; mctx.lineWidth = 2; mctx.setLineDash([6, 5]);
        mctx.beginPath(); mctx.moveTo(SX(cue.x), SZ(cue.z)); mctx.lineTo(SX(hit.x), SZ(hit.z)); mctx.stroke();
        mctx.setLineDash([]);
        if (hit.type === 'ball') {
          const b = game.balls[hit.ballIndex];
          mctx.strokeStyle = '#7dff9b'; mctx.lineWidth = 2.5;
          mctx.beginPath(); mctx.moveTo(SX(b.x), SZ(b.z)); mctx.lineTo(SX(b.x + hit.nx * 0.32), SZ(b.z + hit.nz * 0.32)); mctx.stroke();
        }
      }
    }
  }

  // 공
  const br = Math.max(5.5, (dims.r / dims.W) * tw * 1.75);
  for (const b of game.balls) {
    if (b.pocketed) continue;
    let col = '#f6f3ea';
    if (b.kind === 'y') col = '#f2c21a';
    else if (b.kind === 'r') col = '#d32222';
    else if (b.kind === 'num') col = BALL_COLORS[b.number] || '#888';
    const bx = SX(b.x), bz = SZ(b.z);
    mctx.beginPath(); mctx.arc(bx, bz, br, 0, 6.283); mctx.fillStyle = col; mctx.fill();
    mctx.lineWidth = 1.5; mctx.strokeStyle = 'rgba(0,0,0,.5)'; mctx.stroke();
    if (b.kind === 'cue') {
      mctx.beginPath(); mctx.arc(bx, bz, br + 2.5, 0, 6.283);
      mctx.strokeStyle = '#7dff9b'; mctx.lineWidth = 2; mctx.stroke();
    }
    if (b.kind === 'num' && b.number === 8) {
      mctx.fillStyle = '#fff'; mctx.font = `bold ${Math.round(br * 1.2)}px Arial`;
      mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
      mctx.fillText('8', bx, bz + 0.5);
    }
  }

  // 플레이어 위치 & 시야 방향
  const px = SX(clamp(player.x, -dims.W / 2, dims.W / 2)), pz = SZ(clamp(player.z, -dims.D / 2, dims.D / 2));
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  mctx.beginPath(); mctx.arc(px, pz, 5, 0, 6.283); mctx.fillStyle = '#f3c969'; mctx.fill();
  mctx.strokeStyle = '#f3c969'; mctx.lineWidth = 2.5;
  mctx.beginPath(); mctx.moveTo(px, pz); mctx.lineTo(px + fx * 16, pz + fz * 16); mctx.stroke();
}

// ── 조준 가이드 / 큐대 ───────────────────────────────────────────
function computeAim(dirX, dirZ) {
  const cueIdx = game.balls.findIndex((b) => b.kind === 'cue' && !b.pocketed);
  if (cueIdx < 0) return null;
  const cue = game.balls[cueIdx];
  const segments = [];
  let ghost = null, target = null;
  let ox = cue.x, oz = cue.z, dx = dirX, dz = dirZ;
  for (let b = 0; b < 2; b++) {
    const hit = physics.raycast(ox, oz, dx, dz, cueIdx);
    if (!hit || hit.type === 'none' || !(hit.t > 0)) break;
    segments.push({ x1: ox, z1: oz, x2: hit.x, z2: hit.z });
    if (hit.type === 'ball') {
      const ball = game.balls[hit.ballIndex];
      if (b === 0) ghost = { x: hit.x, z: hit.z };
      if (b === 0 && ball) target = { x1: ball.x, z1: ball.z, x2: ball.x + hit.nx * 0.42, z2: ball.z + hit.nz * 0.42 };
      break;
    }
    ox = hit.x; oz = hit.z; dx = hit.rx; dz = hit.rz;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  }
  return { segments, ghost, target, r: world.dims.r };
}

function updateAimVisuals() {
  if (game.phase !== 'aim' || isPaused()) {
    world.hideAim();
    world.updateCue(0, 0, 1, 0, 0, false);
    return;
  }
  const cue = game.balls.find((b) => b.kind === 'cue' && !b.pocketed);
  if (!cue) return;
  const dirX = -Math.sin(player.yaw), dirZ = -Math.cos(player.yaw);
  const pull = charge.active ? 0.02 + charge.value * 0.26 : (powerDrag.active ? 0.02 + power * 0.26 : 0.012);
  world.updateCue(cue.x, cue.z, dirX, dirZ, pull, true);
  const guide = computeAim(dirX, dirZ);
  if (guide) world.setAim(guide);
}

// ── 플레이어 이동/충돌 ───────────────────────────────────────────
function resolvePlayer(x, z) {
  const R = 0.3;
  x = clamp(x, -ROOM.halfX + R, ROOM.halfX - R);
  z = clamp(z, -ROOM.halfZ + R, ROOM.halfZ - R);
  if (world.dims) {
    const ox = world.dims.ox + 0.16 + R;
    const oz = world.dims.oz + 0.16 + R;
    if (Math.abs(x) < ox && Math.abs(z) < oz) {
      const px = ox - Math.abs(x), pz = oz - Math.abs(z);
      if (px < pz) x = (x >= 0 ? 1 : -1) * ox;
      else z = (z >= 0 ? 1 : -1) * oz;
    }
  }
  return [x, z];
}

function updateMovement(dt) {
  let mf = 0, ms = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mf += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mf -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ms += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ms -= 1;
  if (joy.active) { mf += -joy.y; ms += joy.x; }
  if (mf !== 0 || ms !== 0) {
    const len = Math.hypot(mf, ms);
    if (len > 1) { mf /= len; ms /= len; }
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
    let nx = player.x + (fx * mf + rx * ms) * MOVE_SPEED * dt;
    let nz = player.z + (fz * mf + rz * ms) * MOVE_SPEED * dt;
    [nx, nz] = resolvePlayer(nx, nz);
    player.x = nx; player.z = nz;
  }
}

// ── 메인 루프 ────────────────────────────────────────────────────
function update(dt, now) {
  if (!isPaused() && game.phase !== 'ended') updateMovement(dt);

  if (charge.active) {
    charge.value = Math.min(1, (now - charge.startT) / 1100);
    updatePowerUI(charge.value);
    shootBtn.classList.add('charging');
  } else {
    shootBtn.classList.remove('charging');
  }

  if (!isPaused() && game.phase === 'rolling') {
    acc += dt;
    let n = 0;
    while (acc >= FIXED && n < 36) {
      physics.step(FIXED);
      acc -= FIXED; n++;
    }
    world.syncBalls(game.balls);
    if (physics.allStopped()) endShot();
  }

  camera.position.set(player.x, EYE_H, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  if (Math.abs(camera.fov - player.fov) > 0.01) {
    camera.fov = player.fov;
    camera.updateProjectionMatrix();
  }

  updateAimVisuals();
  updateShootButtonState();
  drawMinimap();
}

let lastT = performance.now();
let frameCount = 0;
let loadingOut = false;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  try {
    update(dt, now);
  } catch (err) {
    const m = 'loop: ' + (err && err.message ? err.message : err);
    if (window.__errs && !window.__errs.includes(m)) window.__errs.push(m);
  }
  renderer.render(scene, camera);

  frameCount++;
  if (!loadingOut && frameCount >= 3) {
    loadingOut = true;
    $('loading').classList.add('out');
    setTimeout(() => $('loading').classList.add('hidden'), 750);
  }
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 150));

// ── 초기화 ───────────────────────────────────────────────────────
const urlParams = new URLSearchParams(window.location.search);
const isTouchDevice = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouchDevice || urlParams.get('ui') === 'touch') document.body.classList.add('touch');

buildModeCards();
syncMatchSeg();
loadModeWorld('four');
world.setCue(save.cue(save.data.equipped));
drawScoreboard();
updatePowerUI();
updateSpinUI();
$('hud').classList.add('hidden');
requestAnimationFrame(loop);

// ── 디버그/실측 검증 API ─────────────────────────────────────────
window.__highrun = {
  version: '1.0.0',
  get state() {
    return {
      modeId: game.modeId, matchType: game.matchType, practice: game.practice,
      phase: game.phase, turn: game.turn, scores: [...game.scores], shots: game.shots,
      groups: { ...game.groups }, breakDone: game.breakDone, paused: isPaused(),
      player: { x: +player.x.toFixed(3), z: +player.z.toFixed(3), yaw: +player.yaw.toFixed(4), pitch: +player.pitch.toFixed(3), fov: +player.fov.toFixed(1) },
      balls: game.balls.map((b) => ({ kind: b.kind, number: b.number || 0, x: +b.x.toFixed(4), z: +b.z.toFixed(4), pocketed: !!b.pocketed })),
      save: JSON.parse(JSON.stringify(save.data)),
      equippedCue: save.data.equipped,
      cueSkin: save.cue(save.data.equipped).name,
      power: +power.toFixed(2), spin: { ...spin }, charge: +charge.value.toFixed(2),
      render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures },
      errors: window.__errs ? window.__errs.slice() : [],
    };
  },
  shoot, startMatch, openShop, closeShop, openMenu, resumeGame,
  setYaw(y) { player.yaw = y; },
  aimAtDir(dx, dz) { player.yaw = Math.atan2(-dx, -dz); },
  setPower(p) { power = clamp(p, 0.05, 1); updatePowerUI(); },
  setPlayer(x, z) { const [nx, nz] = resolvePlayer(x, z); player.x = nx; player.z = nz; },
  placeCueBall(x, z) {
    const cue = game.balls.find((b) => b.kind === 'cue');
    if (cue) { cue.x = x; cue.z = z; cue.vx = 0; cue.vz = 0; cue.pocketed = false; world.syncBalls(game.balls); }
  },
  addCoinsForTest(n) { save.addCoins(n); updateHud(); },
  setKey(code, down) { if (down) keys.add(code); else keys.delete(code); },
  placeBall(kindOrNumber, x, z) {
    const b = game.balls.find((bb) => bb.kind === kindOrNumber || (bb.kind === 'num' && bb.number === kindOrNumber) || (kindOrNumber === 'object' && bb.kind !== 'cue' && bb.kind !== 'num'));
    if (b) { b.x = x; b.z = z; b.vx = 0; b.vz = 0; b.pocketed = false; world.syncBalls(game.balls); return true; }
    return false;
  },
  // 현재 배치에서 가상의 샷 결과를 미리 계산 (게임 상태는 바뀌지 않음) — 검증/테스트용
  simulateFrom(yaw, powerFrac, spinX = 0, spinY = 0) {
    const p = clamp(powerFrac, 0.05, 1);
    const dirX = -Math.sin(yaw), dirZ = -Math.cos(yaw);
    const v0 = 0.55 + p * 7.85;
    const sim = new Physics(MODES[game.modeId].table);
    const defs = game.balls.map((b) => ({ kind: b.kind, number: b.number || 0, x: b.x, z: b.z, pocketed: !!b.pocketed, _src: b }));
    const balls = sim.load(defs);
    const cueIdx = balls.findIndex((b) => b.kind === 'cue');
    const tr = { hitIdx: [], firstObj: -1, secondObj: -1, cushions: 0, cushionsAtSecond: -1, cuePocketed: false, potted: [] };
    sim.onEvent = (type, d) => {
      const a = balls[d.a], b = balls[d.b];
      if (type === 'hit') {
        const ci = a && a.kind === 'cue' ? d.a : (b && b.kind === 'cue' ? d.b : -1);
        if (ci < 0) return;
        const oi = ci === d.a ? d.b : d.a;
        const ob = balls[oi];
        if (!ob || ob.kind === 'cue') return;
        if (!tr.hitIdx.includes(oi)) tr.hitIdx.push(oi);
        if (tr.firstObj < 0) tr.firstObj = oi;
        else if (tr.secondObj < 0 && oi !== tr.firstObj) { tr.secondObj = oi; tr.cushionsAtSecond = tr.cushions; }
      } else if (type === 'cushion') {
        if (balls[d.ball] && balls[d.ball].kind === 'cue' && !tr.cuePocketed) tr.cushions += 1;
      } else if (type === 'pocket') {
        const bb = balls[d.ball];
        if (bb.kind === 'cue') tr.cuePocketed = true; else tr.potted.push(bb.number || 0);
      }
    };
    const cue = balls[cueIdx];
    cue.vx = dirX * v0; cue.vz = dirZ * v0;
    cue.spinSide = clamp(spinX, -1, 1) * v0 * 0.42;
    cue.spinTop = clamp(spinY, -1, 1) * v0 * 0.62;
    let t = 0; const dt = 1 / 300;
    while (t < 25) { sim.step(dt); t += dt; if (sim.allStopped()) break; }
    return {
      seconds: +t.toFixed(2), distinctHits: tr.hitIdx.length, cushions: tr.cushions, cushionsAtSecond: tr.cushionsAtSecond,
      cuePocketed: tr.cuePocketed, potted: tr.potted,
      balls: balls.map((b) => ({ kind: b.kind, number: b.number || 0, x: +b.x.toFixed(3), z: +b.z.toFixed(3), pocketed: !!b.pocketed })),
    };
  },
  // 실측 검증용: 진행 중인 샷을 동기적으로 끝까지 시뮬레이션 (렌더 프레임 스로틀 환경 대응)
  stepSim(maxSeconds = 25) {
    if (game.phase !== 'rolling') return { done: true, phase: game.phase, scores: [...game.scores] };
    const dt = FIXED;
    let t = 0;
    while (t < maxSeconds) {
      physics.step(dt); t += dt;
      if (physics.allStopped()) break;
    }
    world.syncBalls(game.balls);
    if (physics.allStopped() && game.phase === 'rolling') endShot();
    acc = 0;
    return {
      done: game.phase !== 'rolling', phase: game.phase, seconds: +t.toFixed(2), scores: [...game.scores],
      balls: game.balls.map((b) => ({ kind: b.kind, number: b.number || 0, x: +b.x.toFixed(3), z: +b.z.toFixed(3), pocketed: !!b.pocketed })),
      groups: { ...game.groups }, turn: game.turn,
    };
  },
};
