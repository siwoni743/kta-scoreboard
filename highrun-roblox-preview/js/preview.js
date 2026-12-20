// preview.js — MVP_Billiard_Club.rbxlx 기반 Three.js 미리보기 (4개 뷰 + 자유 360° 뷰어)
// v13 극사실주의(4D): ACES 톤매핑 · PCFSoftShadowMap · PMREM 실내 환경맵 · 대리석 바닥 평면 반사
//   · 1인칭 큐대 우드그레인/메탈 조인트/가죽 팁/쵸크 가루 뷰모델
import * as THREE from '../vendor/three.module.min.js';
import { loadPlaceScene, makeCameraFromPart, buildIndoorEnvironment } from './place.js?v=v13-test6';

const params = new URLSearchParams(location.search);
const VIEW = params.get('view') || 'free';
const IS_SHOT = params.has('view');

// 새 홀 배치(112×72)에 맞춘 카메라 프리셋
const PRESETS = {
  hall: { pos: [-40.5, 10.4, 20.5], target: [8.0, 2.6, -22.0], fov: 74 },
  fp: { pos: [-33.4, 4.85, 16.05], target: [-33.4, 2.98, 8.7], fov: 70 },
  counter: { pos: [-38.0, 6.5, 17.5], target: [-53.5, 5.2, 6.0], fov: 64 },
};

function showError(err) {
  const box = document.getElementById('error-box');
  box.textContent = '미리보기를 불러오지 못했습니다.\n' + (err && err.message ? err.message : err);
  box.classList.remove('hidden');
  const loading = document.getElementById('loading');
  if (loading) loading.classList.add('hidden');
}

function hideAllOverlays() {
  for (const id of ['cuesco-ui', 'cuesco-home', 'fp-hud', 'toolbar', 'vignette']) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }
}

// ── 대리석 바닥 평면 반사 (평면 거울 → 흐릿한 폴리싱 타일 반사) ──
function createFloorReflection(renderer, scene, info) {
  const hideDuringRefl = (info.floorParts || []).slice();
  if (!hideDuringRefl.length) return { render: (cam) => renderer.render(scene, cam), resize() {} };

  const rt = new THREE.WebGLRenderTarget(960, 480, {
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
  });

  const overlayMat = new THREE.ShaderMaterial({
    uniforms: {
      tRefl: { value: rt.texture },
      textureMatrix: { value: new THREE.Matrix4() },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: /* glsl */`
      uniform mat4 textureMatrix;
      varying vec4 vRefl;
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vRefl = textureMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D tRefl;
      varying vec4 vRefl;
      varying vec3 vWorld;
      #include <common>
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      void main() {
        vec2 uv = vRefl.xy / max(vRefl.w, 1e-4);
        vec3 refl = texture2D(tRefl, uv, 2.6).rgb;
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.0);
        float d = length(cameraPosition - vWorld);
        float fade = clamp(1.28 - d / 165.0, 0.22, 1.0);
        float a = (0.10 + 0.36 * fres) * fade;
        gl_FragColor = vec4(refl, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const overlay = new THREE.Mesh(new THREE.PlaneGeometry(113.0, 73.0), overlayMat);
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.set(0, 0.02, 0);
  overlay.renderOrder = 1;
  overlay.frustumCulled = false;
  scene.add(overlay);

  const virtualCamera = new THREE.PerspectiveCamera();
  const textureMatrix = overlayMat.uniforms.textureMatrix.value;
  const normal = new THREE.Vector3(0, 1, 0);
  const planePos = new THREE.Vector3(0, 0.02, 0);
  const camPos = new THREE.Vector3();
  const rotationMatrix = new THREE.Matrix4();
  const lookAtPosition = new THREE.Vector3();
  const target = new THREE.Vector3();
  const view = new THREE.Vector3();

  function updateVirtualCamera(camera) {
    camera.updateMatrixWorld();
    camPos.setFromMatrixPosition(camera.matrixWorld);
    // 카메라 위치를 평면에 반사
    view.subVectors(planePos, camPos);
    view.reflect(normal).negate().add(planePos);
    virtualCamera.position.copy(view);
    // 회전 반사
    rotationMatrix.extractRotation(camera.matrixWorld);
    lookAtPosition.set(0, 0, -1).applyMatrix4(rotationMatrix).add(camPos);
    target.subVectors(planePos, lookAtPosition);
    target.reflect(normal).negate().add(planePos);
    virtualCamera.up.set(0, 1, 0).applyMatrix4(rotationMatrix);
    virtualCamera.up.reflect(normal);
    virtualCamera.lookAt(target);
    virtualCamera.near = camera.near;
    virtualCamera.far = camera.far;
    virtualCamera.updateMatrixWorld();
    virtualCamera.projectionMatrix.copy(camera.projectionMatrix);
    textureMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0,
    );
    textureMatrix.multiply(virtualCamera.projectionMatrix);
    textureMatrix.multiply(virtualCamera.matrixWorldInverse);
  }

  function render(camera) {
    const vis = hideDuringRefl.map((m) => m.visible);
    for (const m of hideDuringRefl) m.visible = false;
    overlay.visible = false;
    updateVirtualCamera(camera);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, virtualCamera);
    renderer.setRenderTarget(null);
    for (let i = 0; i < hideDuringRefl.length; i++) hideDuringRefl[i].visible = vis[i];
    overlay.visible = true;
    renderer.render(scene, camera);
  }

  function resize(w, h) {
    rt.setSize(Math.max(64, Math.round(w * 0.5)), Math.max(64, Math.round(h * 0.5)));
  }
  return { render, resize };
}

function applyRendererLook(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

// ── 1인칭 큐대 뷰모델 (우드 그레인 · 메탈 조인트 · 가죽 팁 · 쵸크 가루) ──
function makeCueWoodTexture(c1, c2, seed = 1) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c1);
  x.fillStyle = g; x.fillRect(0, 0, 128, 512);
  let s = seed * 9301;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 70; i++) {
    const px = rnd() * 128;
    x.strokeStyle = rnd() > 0.5 ? 'rgba(60,35,10,0.18)' : 'rgba(255,235,200,0.14)';
    x.lineWidth = 0.6 + rnd() * 2.2;
    x.beginPath();
    x.moveTo(px, 0);
    x.bezierCurveTo(px + (rnd() - 0.5) * 14, 170, px + (rnd() - 0.5) * 14, 340, px + (rnd() - 0.5) * 10, 512);
    x.stroke();
  }
  for (let i = 0; i < 260; i++) {
    x.fillStyle = rnd() > 0.5 ? 'rgba(50,30,10,0.08)' : 'rgba(255,240,210,0.07)';
    x.fillRect(rnd() * 128, rnd() * 512, 1 + rnd() * 2, 4 + rnd() * 26);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function buildFirstPersonCue(camera, cueBallWorld) {
  const group = new THREE.Group();
  group.name = 'FirstPersonCueModel';
  const handLocal = new THREE.Vector3(0.95, -1.0, 0.55);
  const handWorld = camera.localToWorld(handLocal.clone());
  const dirWorld = cueBallWorld.clone().sub(handWorld).normalize();
  const aimPoint = cueBallWorld.clone().add(new THREE.Vector3(0, 0.05, 0)).sub(dirWorld.clone().multiplyScalar(0.44));
  const tipLocal = camera.worldToLocal(aimPoint.clone());
  const dirLocal = tipLocal.clone().sub(handLocal).normalize();
  const total = tipLocal.clone().sub(handLocal).length();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirLocal);

  const buttTex = makeCueWoodTexture('#4a2c14', '#7a4a22', 3);
  const shaftTex = makeCueWoodTexture('#d9b77e', '#f0d6a4', 7);
  shaftTex.repeat.set(1, 2);

  function addSeg(t0, t1, r0, r1, mat) {
    const a = handLocal.clone().add(dirLocal.clone().multiplyScalar(total * t0));
    const b = handLocal.clone().add(dirLocal.clone().multiplyScalar(total * t1));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const geo = new THREE.CylinderGeometry(r1, r0, total * (t1 - t0) + 0.004, 24, 1, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(mid);
    mesh.quaternion.copy(quat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 5;
    group.add(mesh);
    return mesh;
  }

  const matButt = new THREE.MeshPhysicalMaterial({ map: buttTex, roughness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.18, envMapIntensity: 1.0 });
  const matShaft = new THREE.MeshPhysicalMaterial({ map: shaftTex, roughness: 0.30, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.2, metalness: 0.95, envMapIntensity: 1.4 });
  const matSilver = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.4 });
  const matFerrule = new THREE.MeshStandardMaterial({ color: 0xf2efe4, roughness: 0.35, metalness: 0.05 });
  const matTip = new THREE.MeshStandardMaterial({ color: 0x9fc3e8, roughness: 0.72, metalness: 0.0 }); // 초크 묻은 가죽 팁
  const matLeather = new THREE.MeshStandardMaterial({ color: 0x6f8fb5, roughness: 0.8, metalness: 0.0 });
  const matChalk = new THREE.MeshStandardMaterial({ color: 0x76a8ea, roughness: 0.9, emissive: 0x1d3f78, emissiveIntensity: 0.35 });

  addSeg(0.00, 0.335, 0.060, 0.046, matButt);          // 버트 (다크 메이플 · 락카)
  addSeg(0.335, 0.352, 0.0475, 0.0475, matGold);       // 골드 링
  addSeg(0.352, 0.368, 0.0462, 0.0462, matSilver);     // 실버 조인트
  addSeg(0.368, 0.955, 0.0445, 0.0225, matShaft);      // 샤프트 (라이트 메이플)
  addSeg(0.955, 0.973, 0.0222, 0.0218, matFerrule);    // 아이보리 페룰
  addSeg(0.973, 0.986, 0.0216, 0.0205, matLeather);    // 가죽 팁 밑동
  // 둥근 가죽 팁 끝 (반구)
  const tipCenterLocal = handLocal.clone().add(dirLocal.clone().multiplyScalar(total * 0.986));
  const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.0205, 18, 12), matTip);
  tipCap.position.copy(tipCenterLocal);
  tipCap.renderOrder = 5;
  group.add(tipCap);
  // 쵸크 가루 디테일 (팁 주변 미세한 파란 가루)
  const chalkSpecks = [[0.006, 0.011, 0.004], [-0.008, 0.007, 0.006], [0.003, -0.014, 0.006], [-0.005, -0.006, 0.009], [0.011, 0.003, -0.002]];
  for (const [dx, dy, dz] of chalkSpecks) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), matChalk);
    const off = new THREE.Vector3(dx, dy, dz).applyQuaternion(quat);
    s.position.copy(tipCenterLocal).add(off).add(dirLocal.clone().multiplyScalar(0.006));
    s.renderOrder = 5;
    group.add(s);
  }
  // 쵸크 묻은 끝면 (팁 정면의 파란 디스크)
  const faceDisc = new THREE.Mesh(new THREE.CircleGeometry(0.0192, 18), matChalk);
  faceDisc.position.copy(tipCenterLocal).add(dirLocal.clone().multiplyScalar(0.0206));
  faceDisc.quaternion.copy(quat).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
  faceDisc.renderOrder = 6;
  group.add(faceDisc);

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
  applyRendererLook(renderer);
  scene.environment = buildIndoorEnvironment(renderer);

  let mode = PRESETS[VIEW] ? VIEW : 'hall';
  const camera = new THREE.PerspectiveCamera(PRESETS[mode].fov, 16 / 9, 0.05, 400);
  scene.add(camera);

  const reflection = createFloorReflection(renderer, scene, info);
  const vig = document.getElementById('vignette');
  if (vig) vig.classList.remove('hidden');

  const target = new THREE.Vector3(...PRESETS[mode].target);
  const offset = new THREE.Vector3(...PRESETS[mode].pos).sub(target);
  const spherical = new THREE.Spherical().setFromVector3(offset);

  // 1인칭 큐대 (fp 모드에서만 보이도록)
  const cueRec = info.partsByPath && info.partsByPath['/Workspace/Tables/Table_1/Ball_Cue'];
  const cueBallWorld = cueRec ? cueRec.pos.clone() : new THREE.Vector3(-33.4, 3.27, 11.0);
  let cueGroup = null;

  function applySize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    reflection.resize(w, h);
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
      spherical.radius = Math.max(3, Math.min(110, spherical.radius));
      const off = new THREE.Vector3().setFromSpherical(spherical);
      camera.position.copy(target).add(off);
      camera.lookAt(target);
    }
    camera.updateMatrixWorld(true);
  }

  function renderNow() {
    updateCamera();
    reflection.render(camera);
  }
  renderNow();

  if (!IS_SHOT) {
    document.getElementById('toolbar').classList.remove('hidden');
    for (const b of document.querySelectorAll('#toolbar button')) {
      b.addEventListener('click', () => setMode(b.dataset.view));
    }
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let dirty = true;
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
      dirty = true;
    });
    canvas.addEventListener('pointerup', (e) => {
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
    });
    canvas.addEventListener('wheel', (e) => {
      if (mode === 'fp') return;
      e.preventDefault();
      spherical.radius *= (e.deltaY > 0 ? 1.08 : 0.92);
      dirty = true;
    }, { passive: false });
    const loop = () => {
      requestAnimationFrame(loop);
      if (!dirty && !dragging) return;
      dirty = dragging;
      renderNow();
    };
    loop();
  } else {
    // 스크린샷용: 몇 프레임 더 그려 텍스처·그림자·반사 업로드 완료 보장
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
  applyRendererLook(renderer);
  renderer.toneMappingExposure = 1.0;
  scene.environment = buildIndoorEnvironment(renderer);

  const camRec = info.partsByPath && info.partsByPath['/Workspace/Tables/Table_1/ReplayCamera'];
  if (!camRec) {
    showError(new Error('ReplayCamera 파트를 찾지 못했습니다.'));
    return;
  }
  const camera = makeCameraFromPart(camRec, 58, 16 / 9);
  const viewportEl = document.getElementById('replay-box');
  const reflection = createFloorReflection(renderer, scene, info);

  function resizeAndRender() {
    const w = Math.max(64, viewportEl.clientWidth);
    const h = Math.max(64, viewportEl.clientHeight);
    if (canvas.width !== Math.round(w * 1.5) || canvas.height !== Math.round(h * 1.5)) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      reflection.resize(w, h);
    }
    reflection.render(camera);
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
