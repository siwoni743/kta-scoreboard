// preview.js — MVP_Billiard_Club.rbxlx 기반 Three.js 미리보기 (4개 뷰 + 자유 360° 뷰어)
import * as THREE from '../vendor/three.module.min.js';
import { loadPlaceScene, makeCameraFromPart } from './place.js?v=v10';

const params = new URLSearchParams(location.search);
const VIEW = params.get('view') || 'free';
const IS_SHOT = params.has('view');

const PRESETS = {
  hall: { pos: [-30.0, 11.6, 16.0], target: [-4.0, 3.2, -2.0], fov: 68 },
  fp: { pos: [-13.4, 4.85, 14.55], target: [-13.4, 2.98, 7.2], fov: 70 },
  counter: { pos: [-28.8, 6.4, 12.2], target: [-46.8, 4.4, 7.6], fov: 64 },
};

function showError(err) {
  const box = document.getElementById('error-box');
  box.textContent = '미리보기를 불러오지 못했습니다.\n' + (err && err.message ? err.message : err);
  box.classList.remove('hidden');
  const loading = document.getElementById('loading');
  if (loading) loading.classList.add('hidden');
}

function hideAllOverlays() {
  for (const id of ['cuesco-ui', 'cuesco-home', 'fp-hud', 'toolbar']) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }
}

// ── 1인칭 큐대 (카메라 로컬 좌표에 생성) ──────────────────────
function buildFirstPersonCue(camera, cueBallWorld) {
  const group = new THREE.Group();
  group.name = 'FirstPersonCueModel';
  const handLocal = new THREE.Vector3(0.95, -1.0, 0.55);
  const handWorld = camera.localToWorld(handLocal.clone());
  const dirWorld = cueBallWorld.clone().sub(handWorld).normalize();
  // 팁이 큐공 바로 앞(약간 위)을 향하게
  const aimPoint = cueBallWorld.clone().add(new THREE.Vector3(0, 0.06, 0)).sub(dirWorld.clone().multiplyScalar(0.42));
  const tipWorld = aimPoint;
  const tipLocal = camera.worldToLocal(tipWorld.clone());
  const dirLocal = tipLocal.clone().sub(handLocal).normalize();
  const total = tipLocal.clone().sub(handLocal).length();

  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(up, dirLocal);

  function addSegment(t0, t1, r0, r1, color, rough = 0.55, metal = 0.0) {
    const a = handLocal.clone().add(dirLocal.clone().multiplyScalar(total * t0));
    const b = handLocal.clone().add(dirLocal.clone().multiplyScalar(total * t1));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const geo = new THREE.CylinderGeometry(r1, r0, total * (t1 - t0), 18);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(mid);
    mesh.quaternion.copy(quat);
    group.add(mesh);
  }
  addSegment(0.0, 0.34, 0.056, 0.044, 0x8a5a2b, 0.5);       // 버트 (메이플 다크)
  addSegment(0.34, 0.37, 0.046, 0.046, 0xffe096, 0.3, 0.6); // 링 (골드)
  addSegment(0.37, 0.965, 0.042, 0.021, 0xe3c58e, 0.45);    // 샤프트 (메이플)
  addSegment(0.965, 0.998, 0.021, 0.02, 0x2e7cc0, 0.6);     // 팁 (블루)
  group.userData.handLocal = handLocal;
  camera.add(group);
  return group;
}

// ── 장면 뷰 (hall / fp / counter / 자유 360° 뷰어) ────────────
function setupSceneView(ctx) {
  const { scene, info } = ctx;
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  let mode = PRESETS[VIEW] ? VIEW : 'hall';
  const camera = new THREE.PerspectiveCamera(PRESETS[mode].fov, 16 / 9, 0.05, 400);
  scene.add(camera);

  // 궤도(orbit) 상태
  const target = new THREE.Vector3(...PRESETS[mode].target);
  const offset = new THREE.Vector3(...PRESETS[mode].pos).sub(target);
  const spherical = new THREE.Spherical().setFromVector3(offset);

  // 1인칭 큐대 (fp 모드에서만 보이도록)
  const cueRec = info.partsByPath && info.partsByPath['/Workspace/Tables/Table_1/Ball_Cue'];
  const cueBallWorld = cueRec ? cueRec.pos.clone() : new THREE.Vector3(-13.4, 3.27, 9.5);
  let cueGroup = null;

  function applySize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', applySize);
  applySize();

  function setMode(next) {
    if (next === 'cuesco' || next === 'home') {
      location.search = '?view=' + next;
      return;
    }
    mode = next;
    const p = PRESETS[mode];
    target.set(...p.target);
    const off = new THREE.Vector3(...p.pos).sub(target);
    spherical.setFromVector3(off);
    camera.fov = p.fov;
    camera.updateProjectionMatrix();
    const fp = document.getElementById('fp-hud');
    if (mode === 'fp') {
      fp.classList.remove('hidden');
      if (!cueGroup) {
        updateCamera();
        cueGroup = buildFirstPersonCue(camera, cueBallWorld);
      }
      cueGroup.visible = true;
    } else {
      fp.classList.add('hidden');
      if (cueGroup) cueGroup.visible = false;
    }
    for (const b of document.querySelectorAll('#toolbar button')) {
      b.classList.toggle('active', b.dataset.view === mode);
    }
    renderNow();
  }

  if (mode === 'fp') {
    document.getElementById('fp-hud').classList.remove('hidden');
    updateCamera();
    cueGroup = buildFirstPersonCue(camera, cueBallWorld);
  }

  function updateCamera() {
    if (mode === 'fp') {
      const p = PRESETS.fp;
      camera.position.set(...p.pos);
      camera.lookAt(new THREE.Vector3(...p.target));
    } else {
      spherical.phi = Math.max(0.12, Math.min(Math.PI - 0.12, spherical.phi));
      spherical.radius = Math.max(3, Math.min(90, spherical.radius));
      const off = new THREE.Vector3().setFromSpherical(spherical);
      camera.position.copy(target).add(off);
      camera.lookAt(target);
    }
    camera.updateMatrixWorld(true);
  }

  function renderNow() {
    updateCamera();
    renderer.render(scene, camera);
  }
  renderNow();

  if (!IS_SHOT) {
    document.getElementById('toolbar').classList.remove('hidden');
    for (const b of document.querySelectorAll('#toolbar button')) {
      b.addEventListener('click', () => setMode(b.dataset.view));
    }
    // 드래그 회전 / 휠 줌
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (mode === 'fp') return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      spherical.theta -= dx * 0.005;
      spherical.phi -= dy * 0.005;
      renderNow();
    });
    canvas.addEventListener('pointerup', (e) => {
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
    });
    canvas.addEventListener('wheel', (e) => {
      if (mode === 'fp') return;
      e.preventDefault();
      spherical.radius *= (e.deltaY > 0 ? 1.08 : 0.92);
      renderNow();
    }, { passive: false });
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      renderNow();
    };
    loop();
    void raf;
  } else {
    // 스크린샷용: 몇 프레임 더 그려 텍스처 업로드 완료 보장
    let frames = 0;
    const warm = () => {
      renderNow();
      frames++;
      if (frames < 6) requestAnimationFrame(warm);
    };
    warm();
  }
  window.__preview = { ready: true, mode, info };
  window.__scene = scene;
  window.__camera = camera;
  window.__THREE = THREE;
}

// ── CUESCO 스코어보드 + 대각선 리플레이 뷰포트 ────────────────
function setupCuesco(ctx) {
  const { scene, info } = ctx;
  hideAllOverlays();
  document.getElementById('scene').classList.add('hidden');
  document.getElementById('cuesco-ui').classList.remove('hidden');

  const canvas = document.getElementById('replay-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1.5);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const camRec = info.partsByPath && info.partsByPath['/Workspace/Tables/Table_1/ReplayCamera'];
  if (!camRec) {
    showError(new Error('ReplayCamera 파트를 찾지 못했습니다.'));
    return;
  }
  const camera = makeCameraFromPart(camRec, 58, 16 / 9);
  const viewportEl = document.getElementById('replay-box');

  function resizeAndRender() {
    const w = Math.max(64, viewportEl.clientWidth);
    const h = Math.max(64, viewportEl.clientHeight);
    if (canvas.width !== Math.round(w * 1.5) || canvas.height !== Math.round(h * 1.5)) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }
  window.addEventListener('resize', resizeAndRender);
  let frames = 0;
  const loop = () => {
    resizeAndRender();
    frames++;
    if (frames < 30) requestAnimationFrame(loop);
  };
  loop();
  window.__preview = { ready: true, mode: 'cuesco', info };
}

// ── 태블릿 홈 화면 ────────────────────────────────────────────
function setupHome() {
  hideAllOverlays();
  document.getElementById('scene').classList.add('hidden');
  document.getElementById('cuesco-home').classList.remove('hidden');
  window.__preview = { ready: true, mode: 'home' };
}

async function main() {
  const ldFill = document.getElementById('ld-fill');
  let ctx;
  try {
    ctx = await loadPlaceScene('./MVP_Billiard_Club.rbxlx?v=' + Date.now(), {
      onProgress(n) {
        if (ldFill) ldFill.style.width = Math.min(95, Math.round(n / 8)) + '%';
      },
    });
  } catch (err) {
    showError(err);
    return;
  }
  if (ldFill) ldFill.style.width = '100%';
  document.getElementById('loading').classList.add('hidden');
  if (IS_SHOT) {
    document.body.style.cursor = 'none';
  }
  window.__placeInfo = {
    parts: ctx.info.parts,
    surfaceGuis: ctx.info.surfaceGuis,
    labels: ctx.info.labels,
    skippedInvisible: ctx.info.skippedInvisible,
  };
  if (VIEW === 'cuesco') setupCuesco(ctx);
  else if (VIEW === 'home') setupHome();
  else setupSceneView(ctx);
}

main();
