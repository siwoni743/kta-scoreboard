// pets.js — pets.json (PetsData.luau 와 같은 원본) 으로 3D 펫 모델 조립 · 캐릭터 · 축하 이펙트
import * as THREE from '../vendor/three.module.min.js';
import { getMaterial, getGlowMaterial } from './place.js?v=v7';

const PET_GEO = {};
function petGeo(q) {
  if (PET_GEO[q]) return PET_GEO[q];
  let g;
  if (q === 'Ball') g = new THREE.SphereGeometry(0.5, 20, 14);
  else if (q === 'Cylinder') { g = new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1); g.rotateZ(-Math.PI / 2); }
  else g = new THREE.BoxGeometry(1, 1, 1);
  PET_GEO[q] = g;
  return g;
}

const MAT_NAME = {
  SmoothPlastic: 'SmoothPlastic', Plastic: 'SmoothPlastic', Neon: 'Neon', Glass: 'Glass', Metal: 'Metal',
  Foil: 'Foil', Marble: 'Marble', Wood: 'Wood', Grass: 'Grass', Granite: 'Marble', ForceField: 'ForceField',
};

function brighten(hex, k) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), k);
  return '#' + c.getHexString();
}

// ── 펫 모델 ────────────────────────────────────────────────────
export function createPet(species, opts = {}) {
  const neon = opts.neon === true;
  const scale = opts.scale || 1;
  const g = new THREE.Group();
  g.name = 'Pet_' + species.id;
  const spinners = [];
  const orbiters = [];
  const accentParts = [];
  for (const p of species.parts) {
    let matName = MAT_NAME[p.m] || 'SmoothPlastic';
    let hex = p.c;
    const isAccent = (p.a === 1 || p.a === true);
    const accentOn = isAccent && neon;
    if (accentOn) {
      matName = 'Neon';
      hex = brighten(hex, 0.15);
    }
    const transparent = p.t || 0;
    let mat = getMaterial(hex, matName, transparent);
    if (accentOn) { mat = mat.clone(); mat.emissiveIntensity = 2.0; }
    const mesh = new THREE.Mesh(petGeo(p.q), mat);
    mesh.position.set(p.p[0], p.p[1], p.p[2]);
    mesh.rotation.set(THREE.MathUtils.degToRad(p.r[0]), THREE.MathUtils.degToRad(p.r[1]), THREE.MathUtils.degToRad(p.r[2]), 'XYZ');
    mesh.scale.set(p.s[0], p.s[1], p.s[2]);
    g.add(mesh);

    if (p.spin) {
      const x = p.p[0], z = p.p[2];
      spinners.push({ mesh, r: Math.hypot(x, z), y: p.p[1], a0: Math.atan2(x, z), speed: p.spin, yaw0: THREE.MathUtils.degToRad(p.r[1]) });
    }
    if (p.orb) {
      orbiters.push({ mesh, r: p.orb.r, y: p.orb.y, spd: p.orb.spd, ph: p.orb.ph });
    }
    if (matName === 'Neon' && transparent < 0.5) accentParts.push({ mesh, hex, p });
  }
  // 네온 파츠 글로우 스프라이트 (펫 스케일 그룹에 포함)
  const glowAnchor = new THREE.Group();
  g.add(glowAnchor);
  let glowCount = 0;
  for (const a of accentParts) {
    const maxDim = Math.max(a.p.s[0], a.p.s[1], a.p.s[2]);
    if (glowCount >= 10) break;
    if (maxDim > 2.4) continue;
    const sp = new THREE.Sprite(getGlowMaterial(a.hex));
    const sc = Math.max(maxDim * 1.55, 0.7);
    sp.scale.set(sc, sc, 1);
    sp.position.set(a.p.p[0], a.p.p[1], a.p.p[2]);
    sp.material = getGlowMaterial(a.hex).clone();
    sp.material.opacity = 0.22;
    if (a.p.orb) sp.userData.orbit = a.p.orb;
    glowAnchor.add(sp);
    glowCount += 1;
  }
  if (opts.neon || species.fx.bright || species.rarity === 'Legendary' || species.rarity === 'Mythic') {
    // 발광 오라 (중심 큰 글로우)
    const aura = new THREE.Sprite(getGlowMaterial(species.fx.aura).clone());
    aura.material.opacity = opts.neon ? 0.26 : 0.14;
    const s = opts.neon ? 5.0 : 4.4;
    aura.scale.set(s, s, 1);
    aura.position.set(0, 1.5, 0);
    g.add(aura);
  }
  g.scale.setScalar(scale);
  g.userData = { species, spinners, orbiters, glowAnchor, neon, scale };
  return g;
}

export function updatePet(g, t) {
  const d = g.userData;
  if (!d || !d.spinners) return;
  for (const s of d.spinners) {
    const ang = s.a0 + THREE.MathUtils.degToRad(s.speed) * t;
    s.mesh.position.set(s.r * Math.sin(ang), s.y, s.r * Math.cos(ang));
    s.mesh.rotation.set(0, s.yaw0 + ang, 0, 'XYZ');
  }
  for (const o of d.orbiters) {
    const ang = o.ph + THREE.MathUtils.degToRad(o.spd) * t;
    o.mesh.position.set(o.r * Math.cos(ang), o.y + Math.sin(t * 2.1 + o.ph) * 0.22, o.r * Math.sin(ang));
    o.mesh.rotation.set(0, -ang + Math.PI / 2, 0, 'XYZ');
  }
  if (d.glowAnchor) {
    for (const sp of d.glowAnchor.children) {
      if (sp.userData.orbit) {
        const o = sp.userData.orbit;
        const ang = o.ph + THREE.MathUtils.degToRad(o.spd) * t;
        sp.position.set(o.r * Math.cos(ang), o.y + Math.sin(t * 2.1 + o.ph) * 0.22, o.r * Math.sin(ang));
      }
    }
  }
}

// ── 간단한 캐릭터 아바타 (R15 느낌, 키 약 5.6 studs) ────────────
export function createCharacter(colors = {}) {
  const skin = colors.skin || '#FFE0C4';
  const jacket = colors.jacket || '#FF5C9E';
  const pants = colors.pants || '#3B2A8F';
  const hair = colors.hair || '#3A2A5E';
  const g = new THREE.Group();
  const mk = (name, geo, hex, pos, scale, matName = 'SmoothPlastic') => {
    const m = new THREE.Mesh(geo, getMaterial(hex, matName, 0));
    m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    g.add(m);
    return m;
  };
  const box = petGeo('Block');
  const ball = petGeo('Ball');
  // 다리 + 신발
  for (const sg of [-1, 1]) {
    mk('Leg', box, pants, [sg * 0.48, 1.0, 0], [0.82, 1.9, 0.86]);
    mk('Shoe', box, '#FFFFFF', [sg * 0.48, 0.2, -0.08], [0.9, 0.4, 1.12]);
    // 팔
    mk('Arm', box, jacket, [sg * 1.33, 2.85, 0], [0.68, 1.85, 0.78]);
    mk('Hand', ball, skin, [sg * 1.33, 1.82, 0], [0.62, 0.62, 0.62]);
  }
  // 몸통
  mk('Torso', box, jacket, [0, 2.9, 0], [1.92, 1.95, 0.95]);
  mk('Stripe', box, '#FFFFFF', [0, 2.55, -0.49], [1.94, 0.3, 0.06]);
  mk('ChestStar', ball, '#FFE066', [0, 3.25, -0.5], [0.42, 0.42, 0.2]);
  // 머리
  mk('Head', ball, skin, [0, 4.55, 0], [1.4, 1.38, 1.38]);
  mk('HairTop', ball, hair, [0, 5.05, 0.08], [1.52, 1.1, 1.5]);
  mk('HairBack', ball, hair, [0, 4.6, 0.42], [1.46, 1.2, 0.9]);
  for (const sg of [-1, 1]) {
    mk('Eye', ball, '#22223B', [sg * 0.38, 4.62, -0.63], [0.26, 0.32, 0.16]);
    mk('EyeShine', ball, '#FFFFFF', [sg * 0.38 - 0.05, 4.7, -0.7], [0.09, 0.09, 0.06]);
    mk('Blush', ball, '#FF9ECF', [sg * 0.62, 4.36, -0.52], [0.30, 0.16, 0.1]);
  }
  mk('Smile', ball, '#B0486B', [0, 4.3, -0.66], [0.42, 0.14, 0.1]);
  return g;
}

// ── 축하 이펙트 ────────────────────────────────────────────────
export function makePillar(colorHex, radius = 5, height = 60) {
  const color = new THREE.Color(colorHex);
  const grp = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.15, height, 28, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, toneMapped: false })
  );
  outer.position.y = height / 2;
  grp.add(outer);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.36, radius * 0.42, height * 0.92, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, toneMapped: false })
  );
  core.position.y = height * 0.46;
  grp.add(core);
  grp.userData = { outer, core, baseRadius: radius };
  return grp;
}

export function updatePillar(pillar, t) {
  const d = pillar.userData;
  const k = 1 + Math.sin(t * 3.1) * 0.08;
  d.outer.scale.set(k, 1, k);
  d.outer.material.opacity = 0.11 + 0.04 * Math.sin(t * 5.2);
  d.core.scale.set(1 + Math.sin(t * 6.0 + 1) * 0.18, 1, 1 + Math.sin(t * 6.0 + 1) * 0.18);
}

export function makeRing(colorHex, radius = 6) {
  const color = new THREE.Color(colorHex);
  const holder = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.055, 10, 72),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.scale.setScalar(radius);
  holder.add(mesh);
  holder.userData = { mesh, baseRadius: radius, phase: Math.random() * 6 };
  return holder;
}

export function updateRing(holder, t) {
  const d = holder.userData;
  const cyc = ((t * 0.55 + d.phase) % 1);
  const s = d.baseRadius * (0.55 + cyc * 1.35);
  d.mesh.scale.setScalar(s);
  d.mesh.material.opacity = 0.6 * (1 - cyc);
}

// 폭죽 파티클 (연속 분사 — 스크린샷 순간에도 항상 반짝임)
export class Confetti {
  constructor(scene, origin, opts = {}) {
    this.origin = origin.clone();
    this.count = opts.count || 120;
    this.colors = (opts.colors || ['#FF5C8A', '#FFE066', '#4FE8FF', '#B07CFF', '#6BE36B', '#FFFFFF']).map(c => new THREE.Color(c));
    this.upMin = opts.upMin || 18;
    this.upMax = opts.upMax || 42;
    this.spread = opts.spread || 16;
    this.gravity = opts.gravity || 26;
    this.lifeMin = opts.lifeMin || 1.4;
    this.lifeMax = opts.lifeMax || 2.8;
    this.size = opts.size || 1;
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.55, 0.3),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.95 }),
      this.count
    );
    this.mesh.frustumCulled = false;
    this.parts = [];
    for (let i = 0; i < this.count; i++) {
      this.mesh.setColorAt(i, this.colors[i % this.colors.length]);
      this.parts.push(this.spawn(Math.random() * 3.0));
    }
    this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._s = new THREE.Vector3();
    this._v = new THREE.Vector3();
    this._age = 0;
  }
  spawn(age = 0) {
    const ang = Math.random() * Math.PI * 2;
    const sp = (Math.random() * 0.6 + 0.4) * this.spread;
    const up = this.upMin + Math.random() * (this.upMax - this.upMin);
    return {
      pos: new THREE.Vector3(this.origin.x + (Math.random() - 0.5) * 3, this.origin.y + Math.random() * 1.5, this.origin.z + (Math.random() - 0.5) * 3),
      vel: new THREE.Vector3(Math.cos(ang) * sp, up, Math.sin(ang) * sp),
      rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      spin: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
      age, life: this.lifeMin + Math.random() * (this.lifeMax - this.lifeMin),
      size: (0.7 + Math.random() * 0.7) * this.size,
    };
  }
  update(dt, t) {
    this._age += dt;
    for (let i = 0; i < this.parts.length; i++) {
      let p = this.parts[i];
      p.age += dt;
      if (p.age > p.life) { p = this.parts[i] = this.spawn(0); }
      p.vel.y -= this.gravity * dt;
      p.vel.x *= (1 - 0.7 * dt);
      p.vel.z *= (1 - 0.7 * dt);
      p.pos.addScaledVector(p.vel, dt);
      p.rot.addScaledVector(p.spin, dt);
      const fade = Math.min(1, (p.life - p.age) / 0.5);
      this._e.set(p.rot.x, p.rot.y, p.rot.z, 'XYZ');
      this._q.setFromEuler(this._e);
      const sc = p.size * (0.5 + 0.5 * fade);
      this._s.set(sc, sc, sc);
      this._m.compose(p.pos, this._q, this._s);
      this.mesh.setMatrixAt(i, this._m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
