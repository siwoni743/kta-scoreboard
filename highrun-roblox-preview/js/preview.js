// preview.js — MVP_Billiard_Club.rbxlx 기반 Three.js 미리보기 (4개 뷰 + 자유 360° 뷰어)
// v13 극사실주의(4D): ACES 톤매핑 · PCFSoftShadowMap · PMREM 실내 환경맵 · 대리석 바닥 평면 반사
//   · 1인칭 큐대 우드그레인/메탈 조인트/가죽 팁/쵸크 가루 뷰모델
import * as THREE from '../vendor/three.module.min.js';
import { loadPlaceScene, makeCameraFromPart, buildIndoorEnvironment } from './place.js?v=v14c';

const params = new URLSearchParams(location.search);
const VIEW = params.get('view') || 'free';
const IS_SHOT = params.has('view');

// 새 홀 배치(112×72) · v14 실제 비율 테이블(플레이 12×6 · 공 0.32 studs)에 맞춘 카메라 프리셋
// fp: 1번 테이블 큐볼(-33.4, 11.0) 뒤에 서서 옐로우볼(-34.8, 9.0)을 5° 컷으로 조준하는 시점
const PRESETS = {
  hall: { pos: [-40.5, 10.4, 20.5], target: [8.0, 2.6, -22.0], fov: 74 },
  fp: { pos: [-30.444, 4.75, 14.524], target: [-34.3, 2.8, 9.927], fov: 70 },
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
  for (const id of ['cuesco-ui', 'cuesco-home', 'fp-hud', 'shop-ui', 'toolbar', 'vignette']) {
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
  group.userData.tipLocal = tipLocal.clone();
  group.userData.dirLocal = dirLocal.clone();
  group.userData.total = total;
  camera.add(group);
  return group;
}

// ════════════════════════════════════════════════════════════════
//  Web Audio — 아라미스 페놀릭 당구공의 맑고 묵직한 고주파 공명 충돌음
// ════════════════════════════════════════════════════════════════
const BilliardAudio = (() => {
  let ctx = null;
  let noiseBuf = null;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.0), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function noiseBurst(t0, dur, gain, filterType, freq, q = 0.7) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType; flt.frequency.value = freq; flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(g).connect(master);
    src.start(t0); src.stop(t0 + dur + 0.03);
  }

  // 페놀릭(아라미스) 공 충돌: 2.2~12kHz 고주파 공명 partial + 1.1kHz 묵직한 바디 + 고역 노이즈 클릭
  function ballCollide(strength = 1, delay = 0) {
    const c = ensure(); if (!c) return;
    const t0 = c.currentTime + delay;
    const s = Math.max(0.15, Math.min(1, strength));
    const detune = 0.95 + Math.random() * 0.11;
    const partials = [
      { f: 2380, g: 0.50, d: 0.085 },
      { f: 3760, g: 0.40, d: 0.060 },
      { f: 5540, g: 0.34, d: 0.045 },
      { f: 7320, g: 0.24, d: 0.032 },
      { f: 9840, g: 0.16, d: 0.022 },
      { f: 1190, g: 0.42, d: 0.075 },
      { f: 640,  g: 0.24, d: 0.060 },
    ];
    for (const p of partials) {
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = p.f * detune;
      const g = c.createGain();
      const amp = p.g * s * (0.7 + Math.random() * 0.3);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(amp, t0 + 0.0012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.d * (0.75 + 0.55 * s));
      osc.connect(g).connect(master);
      osc.start(t0); osc.stop(t0 + p.d * 1.5 + 0.05);
    }
    noiseBurst(t0, 0.028, 0.55 * s, 'highpass', 2900, 0.9);
    noiseBurst(t0, 0.045, 0.22 * s, 'bandpass', 1250, 1.2);
  }

  // 큐 팁 타격: 짧은 "탁" + 가죽/페룰 클릭 + 고역 틱
  function cueHit(strength = 1) {
    const c = ensure(); if (!c) return;
    const t0 = c.currentTime;
    const s = Math.max(0.2, Math.min(1, strength));
    const osc = c.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t0);
    osc.frequency.exponentialRampToValueAtTime(180, t0 + 0.05);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.65 * s, t0 + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    osc.connect(g).connect(master);
    osc.start(t0); osc.stop(t0 + 0.1);
    noiseBurst(t0, 0.02, 0.45 * s, 'bandpass', 2400, 1.1);
    noiseBurst(t0, 0.035, 0.30 * s, 'lowpass', 1100, 0.8);
    const tick = c.createOscillator();
    tick.type = 'sine';
    tick.frequency.value = 3600;
    const tg = c.createGain();
    tg.gain.setValueAtTime(0.0001, t0);
    tg.gain.exponentialRampToValueAtTime(0.12 * s, t0 + 0.001);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02);
    tick.connect(tg).connect(master);
    tick.start(t0); tick.stop(t0 + 0.04);
  }

  function cushion(strength = 1, delay = 0) {
    const c = ensure(); if (!c) return;
    const t0 = c.currentTime + delay;
    const s = Math.max(0.1, Math.min(1, strength));
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t0);
    osc.frequency.exponentialRampToValueAtTime(70, t0 + 0.09);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.42 * s, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(g).connect(master);
    osc.start(t0); osc.stop(t0 + 0.15);
    noiseBurst(t0, 0.05, 0.22 * s, 'lowpass', 520, 0.7);
  }

  function tone(freq, start, dur, gain) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(master);
    osc.start(start); osc.stop(start + dur + 0.05);
  }
  function score() { const c = ensure(); if (!c) return; const t = c.currentTime; tone(1318, t, 0.12, 0.28); tone(1760, t + 0.07, 0.16, 0.25); }
  function foul() { const c = ensure(); if (!c) return; const t = c.currentTime; tone(247, t, 0.18, 0.4); tone(185, t + 0.12, 0.25, 0.36); }
  function levelUp() { const c = ensure(); if (!c) return; const t = c.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.2, 0.26)); }
  function click() { const c = ensure(); if (!c) return; const t = c.currentTime; tone(1450, t, 0.035, 0.16); }

  return { ensure, ballCollide, cueHit, cushion, score, foul, levelUp, click };
})();

// ════════════════════════════════════════════════════════════════
//  실시간 3D 공 궤도 가이드 (BilliardPhysics.predictAim 의 JS 포팅)
// ════════════════════════════════════════════════════════════════
function computeAim(balls, opts, cueId, dirX, dirZ, maxCushions) {
  const result = { segments: [], objectSegments: [], ghost: null, targetId: null, objectDir: null, cushions: 0 };
  const mag = Math.hypot(dirX, dirZ);
  if (mag < 1e-6 || !balls) return result;
  const radius = opts.BallRadius ?? 0.16;
  const hl = (opts.PlayingHalfLength ?? 6.0) - radius;
  const hw = (opts.PlayingHalfWidth ?? 3.0) - radius;
  const minDist = radius * 2;
  const minDistSq = minDist * minDist;
  const dx = dirX / mag, dz = dirZ / mag;
  const cue = balls.find((b) => b.id === cueId);
  if (!cue) return result;

  function castBall(px, pz, ddx, ddz, ignoreId) {
    let bestT = null, bestBall = null;
    for (const b of balls) {
      if (b.id === ignoreId) continue;
      const fx = b.x - px, fz = b.z - pz;
      const along = fx * ddx + fz * ddz;
      if (along > 1e-5) {
        const perpSq = fx * fx + fz * fz - along * along;
        if (perpSq <= minDistSq) {
          const t = along - Math.sqrt(Math.max(0, minDistSq - perpSq));
          if (t > 1e-4 && (bestT === null || t < bestT)) { bestT = t; bestBall = b; }
        }
      }
    }
    return [bestT, bestBall];
  }
  function castCushion(px, pz, ddx, ddz) {
    let bestT = null, axis = null;
    if (ddx > 1e-6) { const t = (hl - px) / ddx; if (t > 1e-4) { bestT = t; axis = 'x+'; } }
    else if (ddx < -1e-6) { const t = (-hl - px) / ddx; if (t > 1e-4) { bestT = t; axis = 'x-'; } }
    if (ddz > 1e-6) { const t = (hw - pz) / ddz; if (t > 1e-4 && (bestT === null || t < bestT)) { bestT = t; axis = 'z+'; } }
    else if (ddz < -1e-6) { const t = (-hw - pz) / ddz; if (t > 1e-4 && (bestT === null || t < bestT)) { bestT = t; axis = 'z-'; } }
    return [bestT, axis];
  }
  function addObjectPath(hitX, hitZ, ball) {
    let ndx = ball.x - hitX, ndz = ball.z - hitZ;
    const nlen = Math.hypot(ndx, ndz);
    if (nlen < 1e-6) return;
    ndx /= nlen; ndz /= nlen;
    result.objectDir = { x: ndx, z: ndz, fromX: ball.x, fromZ: ball.z };
    const [ot, oaxis] = castCushion(ball.x, ball.z, ndx, ndz);
    const olen = ot ?? 2.6;
    const oex = ball.x + ndx * olen, oez = ball.z + ndz * olen;
    result.objectSegments.push({ x1: ball.x, z1: ball.z, x2: oex, z2: oez, bounce: 0 });
    if (oaxis !== null) {
      if (oaxis[0] === 'x') ndx = -ndx; else ndz = -ndz;
      const [ot2] = castCushion(oex, oez, ndx, ndz);
      const o2len = Math.min(ot2 ?? 1.6, 1.9);
      result.objectSegments.push({ x1: oex, z1: oez, x2: oex + ndx * o2len, z2: oez + ndz * o2len, bounce: 1 });
    }
  }

  const limit = Math.max(0, maxCushions ?? 1);
  const [bt, bb] = castBall(cue.x, cue.z, dx, dz, cueId);
  const [ct, caxis] = castCushion(cue.x, cue.z, dx, dz);
  if (bb !== null && (ct === null || bt <= ct)) {
    const gx = cue.x + dx * bt, gz = cue.z + dz * bt;
    result.ghost = { x: gx, z: gz };
    result.targetId = bb.id;
    result.segments.push({ x1: cue.x, z1: cue.z, x2: gx, z2: gz, kind: 'aim', bounce: 0 });
    addObjectPath(gx, gz, bb);
    let nx = bb.x - gx, nz = bb.z - gz;
    const nl = Math.hypot(nx, nz);
    if (nl > 1e-6) {
      nx /= nl; nz /= nl;
      const dot = dx * nx + dz * nz;
      let tx = dx - nx * dot, tz = dz - nz * dot;
      const tlen = Math.hypot(tx, tz);
      if (tlen > 0.06) {
        tx /= tlen; tz /= tlen;
        let px = gx, pz = gz, cdx = tx, cdz = tz;
        for (let seg = 0; seg <= limit; seg++) {
          const [cT, cAx] = castCushion(px, pz, cdx, cdz);
          if (cT === null) break;
          const ex = px + cdx * cT, ez = pz + cdz * cT;
          result.segments.push({ x1: px, z1: pz, x2: ex, z2: ez, kind: 'cue', bounce: seg });
          if (seg >= limit) break;
          if (cAx[0] === 'x') cdx = -cdx; else cdz = -cdz;
          px = ex; pz = ez;
          result.cushions = seg + 1;
        }
      }
    }
  } else if (ct !== null) {
    let px = cue.x, pz = cue.z, cdx = dx, cdz = dz;
    const segLimit = limit + 1;
    let bounces = 0;
    for (let seg = 1; seg <= segLimit; seg++) {
      const [cT2, cAx] = castCushion(px, pz, cdx, cdz);
      const [bT2, bB] = castBall(px, pz, cdx, cdz, cueId);
      if (bB !== null && (cT2 === null || bT2 < cT2)) {
        const gx = px + cdx * bT2, gz = pz + cdz * bT2;
        result.segments.push({ x1: px, z1: pz, x2: gx, z2: gz, kind: seg === 1 ? 'aim' : 'cue', bounce: bounces });
        if (!result.ghost) result.ghost = { x: gx, z: gz };
        if (!result.targetId) result.targetId = bB.id;
        if (!result.objectDir) addObjectPath(gx, gz, bB);
        break;
      }
      if (cT2 === null) break;
      const ex = px + cdx * cT2, ez = pz + cdz * cT2;
      result.segments.push({ x1: px, z1: pz, x2: ex, z2: ez, kind: seg === 1 ? 'aim' : 'cue', bounce: bounces });
      bounces++; result.cushions = bounces;
      if (seg >= segLimit) break;
      if (cAx[0] === 'x') cdx = -cdx; else cdz = -cdz;
      px = ex; pz = ez;
    }
  }
  return result;
}

// 3D 궤도 가이드 (Roblox: Beam/파트 + 고스트볼) — Three.js 실린더 라인 + 고스트볼 + 화살표 + 반사 마커
function buildAimGuide(scene, info, camera) {
  const COLORS = {
    aim: 0x3ac1ff, cue: 0x53e0ff, bounce1: 0xff4fd8, bounce2: 0xffd34d,
    object: 0xffb020, ghost: 0xcfeeff,
  };
  const table1Path = '/Workspace/Tables/Table_1';
  const centerRec = info.partsByPath[table1Path + '/TableCenter'];
  const ballNames = ['Ball_Cue', 'Ball_Yellow', 'Ball_Red1', 'Ball_Red2'];
  const group = new THREE.Group();
  group.name = 'AimGuide';
  scene.add(group);
  if (!centerRec) return { update() {}, group };

  const meshes = [];
  function makeLine(color, radius, opacity) {
    const geo = new THREE.CylinderGeometry(radius, radius, 1, 10, 1, false);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    group.add(mesh);
    meshes.push(mesh);
    return mesh;
  }
  const pool = {
    aim: makeLine(COLORS.aim, 0.028, 0.95),
    cueD0: makeLine(COLORS.cue, 0.022, 0.8),
    cue1: makeLine(COLORS.bounce1, 0.026, 0.9),
    cue2: makeLine(COLORS.bounce2, 0.027, 0.95),
    obj1: makeLine(COLORS.object, 0.031, 0.98),
    obj2: makeLine(COLORS.object, 0.02, 0.7),
    headA: makeLine(COLORS.object, 0.025, 0.98),
    headB: makeLine(COLORS.object, 0.025, 0.98),
  };
  const dot1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.bounce1, toneMapped: false }));
  const dot2 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.bounce2, toneMapped: false }));
  group.add(dot1, dot2);
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 18), new THREE.MeshBasicMaterial({ color: COLORS.ghost, transparent: true, opacity: 0.36, depthWrite: false, toneMapped: false }));
  const ghostWire = new THREE.Mesh(new THREE.SphereGeometry(0.164, 14, 10), new THREE.MeshBasicMaterial({ color: 0x8fe0ff, wireframe: true, transparent: true, opacity: 0.85, toneMapped: false }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14), new THREE.MeshBasicMaterial({ color: 0x5fd0ff, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  group.add(ghost, ghostWire, glow);

  const UP = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  function setSeg(mesh, x1, z1, x2, z2, y) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) { mesh.visible = false; return; }
    mesh.visible = true;
    mesh.position.set(x1, y, z1);
    tmpDir.set(dx, 0, dz).normalize();
    mesh.quaternion.setFromUnitVectors(UP, tmpDir);
    mesh.scale.set(1, len, 1);
  }

  function update() {
    const balls = [];
    for (const name of ballNames) {
      const rec = info.partsByPath[table1Path + '/' + name];
      if (rec) balls.push({ id: name, x: rec.pos.x - centerRec.pos.x, z: rec.pos.z - centerRec.pos.z });
    }
    if (balls.length < 4) { group.visible = false; return; }
    const look = new THREE.Vector3();
    camera.getWorldDirection(look);
    const pred = computeAim(balls, { PlayingHalfLength: 6.0, PlayingHalfWidth: 3.0, BallRadius: 0.16 },
      'Ball_Cue', look.x, look.z, 2);
    group.visible = true;
    for (const m of meshes) m.visible = false;
    dot1.visible = false; dot2.visible = false;
    ghost.visible = false; ghostWire.visible = false; glow.visible = false;

    const cx = centerRec.pos.x, cz = centerRec.pos.z;
    const y = centerRec.pos.y + 0.16;
    const segs = pred.segments;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const x1 = cx + seg.x1, z1 = cz + seg.z1, x2 = cx + seg.x2, z2 = cz + seg.z2;
      let mesh;
      if (seg.kind === 'aim') mesh = pool.aim;
      else if (seg.bounce === 0) mesh = pool.cueD0;
      else if (seg.bounce === 1) mesh = pool.cue1;
      else mesh = pool.cue2;
      setSeg(mesh, x1, z1, x2, z2, y);
      const next = segs[i + 1];
      if (next && next.bounce === seg.bounce + 1) {
        const dot = next.bounce === 1 ? dot1 : dot2;
        dot.visible = true;
        dot.position.set(x2, y, z2);
      }
    }
    if (pred.ghost) {
      ghost.visible = true; ghostWire.visible = true; glow.visible = true;
      const gx = cx + pred.ghost.x, gz = cz + pred.ghost.z;
      ghost.position.set(gx, y, gz);
      ghostWire.position.set(gx, y, gz);
      glow.position.set(gx, y, gz);
    }
    const objSegs = pred.objectSegments;
    if (objSegs.length >= 1) {
      const s = objSegs[0];
      const x1 = cx + s.x1, z1 = cz + s.z1, x2 = cx + s.x2, z2 = cz + s.z2;
      setSeg(pool.obj1, x1, z1, x2, z2, y);
      const dx = x2 - x1, dz = z2 - z1;
      const l = Math.hypot(dx, dz);
      if (l > 1e-4) {
        const ux = dx / l, uz = dz / l;
        const len = 0.3, spread = Math.PI / 6;
        for (let k = 0; k < 2; k++) {
          const ang = k === 0 ? spread : -spread;
          const c = Math.cos(ang), sn = Math.sin(ang);
          const bx = -(ux * c - uz * sn), bz = -(ux * sn + uz * c);
          setSeg(k === 0 ? pool.headA : pool.headB, x2, z2, x2 + bx * len, z2 + bz * len, y);
        }
      }
    }
    if (objSegs.length >= 2) {
      const s = objSegs[1];
      setSeg(pool.obj2, cx + s.x1, cz + s.z1, cx + s.x2, cz + s.z2, y);
    }
  }
  update();
  return { update, group };
}

// 집중 모드 미리보기: 1번 테이블 + 그 테이블 스탠드/의자 + 홀 껍데기만 남기고 로컬 숨김 (Roblox 클라이언트와 동일 규칙)
const FOCUS_KEEP_PREFIX = ['Floor', 'FloorGrout', 'Ceiling', 'CeilingLED', 'Wall_', 'Pillar_', 'Boundary_', 'Window_', 'NorthDoor_', 'Pendant_', 'HallLight_'];
function applyPreviewFocus(scene, info, tableIndex) {
  const hidden = [];
  const standName = 'KioskStand_' + tableIndex;
  const chairPrefix = 'Chair_T' + tableIndex + '_';
  const sidePrefix = 'SideTable_T' + tableIndex + '_';
  for (const obj of scene.children) {
    const nm = obj.name || '';
    if (!nm.startsWith('/Workspace/')) continue;
    let vis = true;
    if (nm.startsWith('/Workspace/Tables/Table_')) {
      if (!nm.startsWith('/Workspace/Tables/Table_' + tableIndex + '/')) vis = false;
    } else if (nm.startsWith('/Workspace/Counter')) {
      vis = false;
    } else if (nm.startsWith('/Workspace/Hall/')) {
      const rest = nm.slice('/Workspace/Hall/'.length);
      const base = rest.split('/')[0];
      let keep = FOCUS_KEEP_PREFIX.some((p) => base.startsWith(p));
      if (!keep && (base === standName || base.startsWith(chairPrefix) || base.startsWith(sidePrefix))) keep = true;
      vis = keep;
    }
    if (!vis) { obj.visible = false; hidden.push(obj); }
  }
  return hidden;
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
  const cueBallWorld = cueRec ? cueRec.pos.clone() : new THREE.Vector3(-33.4, 2.76, 11.0);
  let cueGroup = null;
  let aimGuide = null;
  let hiddenByFocus = [];
  let testShotActive = false;

  // fp(집중 모드)에서는 1번 테이블 + 그 테이블 스탠드/의자 + 홀 껍데기만 남기고 다른 테이블·소품을 로컬 숨김
  function applyModeExtras() {
    for (const o of hiddenByFocus) o.visible = true;
    hiddenByFocus = [];
    if (mode === 'fp') {
      hiddenByFocus = applyPreviewFocus(scene, info, 1);
      if (!aimGuide) aimGuide = buildAimGuide(scene, info, camera);
      if (aimGuide && aimGuide.group) aimGuide.group.visible = true;
    } else if (aimGuide && aimGuide.group) {
      aimGuide.group.visible = false;
    }
  }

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
    if (next === 'cuesco' || next === 'home' || next === 'shop') {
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
    applyModeExtras();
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
  applyModeExtras();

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
    if (mode === 'fp' && aimGuide) aimGuide.update();
    reflection.render(camera);
  }
  renderNow();

  // ── Web Audio 테스트 샷: 큐 스트로크(뒤로 빼기 → 찌르기) + 쵸크 가루 + 충돌/쿠션 사운드 ──
  function playTestShot() {
    BilliardAudio.ensure();
    if (testShotActive || !cueGroup || mode !== 'fp') return;
    testShotActive = true;
    const ud = cueGroup.userData;
    const tipWorld = new THREE.Vector3().copy(ud.tipLocal).applyMatrix4(cueGroup.matrixWorld);
    const puffCount = 20;
    const puffGeo = new THREE.BufferGeometry();
    const puffPos = new Float32Array(puffCount * 3);
    const puffVel = [];
    for (let i = 0; i < puffCount; i++) {
      puffPos[i * 3] = tipWorld.x; puffPos[i * 3 + 1] = tipWorld.y; puffPos[i * 3 + 2] = tipWorld.z;
      puffVel.push(new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.2) * 1.2, (Math.random() - 0.5) * 1.6 - 1.0));
    }
    puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
    const puffMat = new THREE.PointsMaterial({ color: 0x7fb7ff, size: 0.03, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    const puff = new THREE.Points(puffGeo, puffMat);
    puff.frustumCulled = false;
    scene.add(puff);
    const t0 = performance.now();
    const dur = 760;
    let last = t0;
    let puffDone = false;
    const flash = document.querySelector('#fp-hud .fph-hint');
    if (flash) flash.textContent = '🔊 아라미스 페놀릭 클릭 — 큐 타격 → 공 충돌 → 쿠션';
    function frame(now) {
      const t = now - t0;
      const startPull = 0.42;
      const thrust = -0.78;
      let pull;
      if (t < 250) {
        const u = Math.min(1, t / 250);
        pull = startPull * (1 - (1 - u) * (1 - u));
      } else if (t < 320) {
        const u = (t - 250) / 70;
        pull = startPull + (thrust - startPull) * (1 - (1 - u) * (1 - u));
      } else {
        const u = Math.min(1, (t - 320) / 300);
        const e = u * u * (3 - 2 * u);
        pull = thrust * (1 - e);
      }
      cueGroup.position.copy(ud.dirLocal).multiplyScalar(-pull);
      if (!puffDone) {
        const dtS = Math.min(0.05, (now - last) / 1000);
        const attr = puffGeo.getAttribute('position');
        for (let i = 0; i < puffCount; i++) {
          puffVel[i].y -= 1.8 * dtS;
          attr.array[i * 3] += puffVel[i].x * dtS;
          attr.array[i * 3 + 1] += puffVel[i].y * dtS;
          attr.array[i * 3 + 2] += puffVel[i].z * dtS;
        }
        attr.needsUpdate = true;
        puffMat.opacity = Math.max(0, 0.95 * (1 - t / 560));
        if (t > 580) { puffDone = true; scene.remove(puff); puffGeo.dispose(); puffMat.dispose(); }
      }
      last = now;
      renderNow();
      if (t < dur) {
        requestAnimationFrame(frame);
      } else {
        cueGroup.position.set(0, 0, 0);
        testShotActive = false;
        if (flash) flash.textContent = 'Space 길게 눌러 파워 충전 → 놓으면 샷 · E CUESCO 태블릿';
        renderNow();
      }
    }
    BilliardAudio.cueHit(0.85);
    BilliardAudio.ballCollide(0.95, 0.42);
    BilliardAudio.cushion(0.55, 0.82);
    BilliardAudio.ballCollide(0.5, 0.98);
    requestAnimationFrame(frame);
  }

  // fp HUD 오버레이 버튼 훅 (미리보기용 — 테스트 샷 · 소리 토글 · 안내)
  {
    const audioBtn = document.getElementById('audio-test-shot');
    if (audioBtn) audioBtn.addEventListener('click', () => playTestShot());
    const fpShot = document.querySelector('#fp-hud .fph-power .shot');
    if (fpShot) fpShot.addEventListener('click', () => playTestShot());
    let soundOn = true;
    document.querySelectorAll('#fp-hud .fph-topbar button').forEach((b) => {
      b.addEventListener('click', () => {
        BilliardAudio.ensure();
        const act = b.dataset.act || '';
        if (act === 'sound') {
          soundOn = !soundOn;
          b.textContent = soundOn ? '🔊 소리 ON' : '🔇 소리 OFF';
          b.classList.toggle('off', !soundOn);
        } else if (act === 'test') {
          playTestShot();
        } else {
          BilliardAudio.click();
          const hint = document.querySelector('#fp-hud .fph-hint');
          if (hint) hint.textContent = '미리보기 — 이 버튼은 Roblox Studio 에서 동작합니다 (' + (b.textContent || '').trim() + ')';
        }
      });
    });
  }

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

// ── v14 큐대 상점 모달 미리보기 (뽑기 상자 / VIP 패스 탭) ──────
function setupShop() {
  hideAllOverlays();
  document.getElementById('scene').classList.add('hidden');
  const shop = document.getElementById('shop-ui');
  shop.classList.remove('hidden');
  const tabParam = params.get('tab') === 'vip' ? 'Vip' : 'Gacha';
  function setTab(tab) {
    for (const key of ['Gacha', 'Vip', 'Skins']) {
      const panel = document.getElementById('shop-panel-' + key.toLowerCase());
      if (panel) panel.classList.toggle('hidden', key !== tab);
      const btn = document.querySelector('#shop-ui .sp-tab[data-tab="' + key + '"]');
      if (btn) btn.classList.toggle('active', key === tab);
    }
  }
  document.querySelectorAll('#shop-ui .sp-tab').forEach((b) => {
    b.addEventListener('click', () => { setTab(b.dataset.tab); BilliardAudio.click(); });
  });
  document.querySelectorAll('#shop-ui .sp-btn').forEach((b) => {
    b.addEventListener('click', () => {
      BilliardAudio.ensure();
      BilliardAudio.ballCollide(0.8);
      const out = document.getElementById('shop-result');
      if (out && b.dataset.roll) {
        const n = parseInt(b.dataset.roll, 10);
        const pool = [
          ['크림슨 로얄', '전설'], ['에메랄드', '영웅'], ['자개 블루', '영웅'], ['네온 사이버', '레어'],
          ['로즈골드', '레어'], ['카본 블랙', '일반'], ['클래식 메이플', '일반'],
        ];
        const lines = [];
        for (let i = 0; i < n; i++) {
          const pick = pool[Math.floor(Math.pow(Math.random(), 1.7) * pool.length)];
          lines.push(`${i + 1}. ♦ ${pick[0]} (${pick[1]})`);
        }
        out.textContent = lines.join('\n');
      }
    });
  });
  setTab(tabParam);
  window.__preview = { ready: true, mode: 'shop', tab: tabParam };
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
  else if (VIEW === 'shop') setupShop();
  else setupSceneView(ctx);
}

main();
