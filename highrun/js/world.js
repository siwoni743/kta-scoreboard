// ────────────────────────────────────────────────────────────────
// 3D 당구장 월드: 한국 당구장 실내 + 캐롬/포켓 당구대 + 공 + 큐대
// ────────────────────────────────────────────────────────────────
import * as THREE from '../vendor/three.module.min.js?v=4';
import { TABLE_Y, ROOM, CUE_LEN, BALL_COLORS } from './config.js?v=4';
import * as TX from './textures.js?v=4';

function cloneTex(tex, rx, ry) {
  const t = tex.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

function disposeGroup(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap']) {
          if (m[k] && m[k].__owned) m[k].dispose();
        }
        m.dispose();
      }
    }
  });
}

export class World {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.tableGroup = null;
    this.ballsGroup = new THREE.Group();
    scene.add(this.ballsGroup);
    this.ballMeshes = [];
    this.cueGroup = null;
    this.dims = null;

    // 공유 텍스처
    this.tex = {
      woodRail: TX.canvasTex(TX.woodCanvas({ base: '#7c4a22', dark: '#3a1e0b', light: '#a46a34', seed: 11 }), { repeat: [2, 1] }),
      woodDark: TX.canvasTex(TX.woodCanvas({ base: '#4c2c14', dark: '#241207', light: '#6b4020', seed: 23, planks: 4 }), { repeat: [2, 1] }),
      woodPlank: TX.canvasTex(TX.woodCanvas({ base: '#8c5a2c', dark: '#452610', light: '#b27a45', seed: 5, planks: 6 }), { repeat: [1, 1] }),
      woodCue: TX.canvasTex(TX.woodCanvas({ base: '#dcae6e', dark: '#9a6a35', light: '#f0cfa0', seed: 31 }), { repeat: [1, 1] }),
      carbon: TX.canvasTex(TX.carbonCanvas(), { repeat: [2, 2] }),
      tiles: TX.canvasTex(TX.tileCanvas(), { repeat: [(ROOM.halfX * 2) / 2.4, (ROOM.halfZ * 2) / 2.4], aniso: 16 }),
      wall: TX.canvasTex(TX.wallCanvas(), { repeat: [1, 1] }),
      cloth: TX.canvasTex(TX.clothCanvas(), { repeat: [6, 3] }),
      cueDots: TX.cueBallDotsTexture(),
    };

    // 월드에 소유됨 표시 (dispose 시 함께 정리)
    for (const k in this.tex) this.tex[k].__owned = false;

    this.scene.environment = TX.envCanvas();
    this.scene.background = new THREE.Color(0x15110d);

    this.buildLights();
    this.buildRoom();
    this.buildProps();
    this.buildGuides();
  }

  // ── 조명 ────────────────────────────────────────────────────
  buildLights() {
    const scene = this.scene;
    this.hemi = new THREE.HemisphereLight(0xfff0dc, 0x3a2d20, 0.34);
    scene.add(this.hemi);

    const metalDark = new THREE.MeshStandardMaterial({ color: 0x23211f, metalness: 0.8, roughness: 0.35 });
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x1c3a2c, metalness: 0.55, roughness: 0.4, side: THREE.DoubleSide });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff2d2 });

    [-0.95, 0, 0.95].forEach((x, idx) => {
      // 천장 고정대 + 막대
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 10), metalDark);
      rod.position.set(x, ROOM.height - 0.21, 0);
      scene.add(rod);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), metalDark);
      cap.position.set(x, ROOM.height - 0.01, 0);
      scene.add(cap);
      // 갓
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.215, 0.2, 28, 1, true), shadeMat);
      shade.position.set(x, 2.50, 0);
      scene.add(shade);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24), bulbMat);
      bulb.rotation.x = Math.PI / 2;
      bulb.position.set(x, 2.402, 0);
      scene.add(bulb);

      const spot = new THREE.SpotLight(0xfff0d2, idx === 1 ? 34 : 22, 0, 0.86, 0.6, 2.0);
      spot.position.set(x, 2.37, 0);
      spot.target.position.set(x, TABLE_Y, 0);
      scene.add(spot.target);
      if (idx === 1) {
        spot.castShadow = true;
        spot.shadow.mapSize.set(2048, 2048);
        spot.shadow.camera.near = 0.4;
        spot.shadow.camera.far = 5.5;
        spot.shadow.bias = -0.00035;
        spot.shadow.normalBias = 0.015;
        spot.shadow.radius = 2;
      }
      scene.add(spot);
      this['spot' + idx] = spot;
    });

    // 실내 전체 보조광
    const fill1 = new THREE.PointLight(0xffe6c2, 8, 14, 2);
    fill1.position.set(0, 2.62, 1.7); scene.add(fill1);
    const fill2 = new THREE.PointLight(0xffe6c2, 6, 14, 2);
    fill2.position.set(0, 2.55, -1.8); scene.add(fill2);
    // 창문/유리문 쪽 자연광
    const win = new THREE.PointLight(0xd2e8ff, 10, 10, 2);
    win.position.set(ROOM.halfX - 1.0, 1.7, 0.35); scene.add(win);
  }

  // ── 방 구조 (바닥·벽·천장) ──────────────────────────────────
  buildRoom() {
    const scene = this.scene;
    const HX = ROOM.halfX, HZ = ROOM.halfZ, H = ROOM.height;

    // 바닥
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.tex.tiles, color: 0xffffff, roughness: 0.34, metalness: 0.06, envMapIntensity: 0.5,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // 천장
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xe9dec9, roughness: 0.92, envMapIntensity: 0.2 });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = H;
    scene.add(ceil);

    // 벽 만들기
    const makeWall = (len, pos, rotY) => {
      const g = new THREE.Group();
      const upperH = H - 1.12;
      const wallTex = cloneTex(this.tex.wall, len / 2.4, upperH / 2.4);
      const upper = new THREE.Mesh(
        new THREE.PlaneGeometry(len, upperH),
        new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.25 })
      );
      upper.position.y = 1.12 + upperH / 2;
      upper.receiveShadow = true;
      g.add(upper);

      // 나무 몰딩(하단 벽판)
      const wainTex = cloneTex(this.tex.woodPlank, len / 1.5, 1);
      const wain = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 0.96),
        new THREE.MeshStandardMaterial({ map: wainTex, roughness: 0.5, metalness: 0.02, envMapIntensity: 0.4 })
      );
      wain.position.y = 0.16 + 0.48;
      wain.receiveShadow = true;
      g.add(wain);

      const trimMat = new THREE.MeshStandardMaterial({ map: cloneTex(this.tex.woodDark, len / 1.2, 1), roughness: 0.42, envMapIntensity: 0.45 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.04), trimMat);
      base.position.set(0, 0.08, 0.02); g.add(base);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(len, 0.075, 0.055), trimMat);
      chair.position.set(0, 1.12, 0.0275); g.add(chair);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.06), trimMat);
      crown.position.set(0, H - 0.05, 0.03); g.add(crown);

      // 벽판 세로 기둥 몰딩 (장식)
      const pilMat = new THREE.MeshStandardMaterial({ map: cloneTex(this.tex.woodDark, 1, 1), roughness: 0.45, envMapIntensity: 0.45 });
      const nPil = Math.max(2, Math.round(len / 1.7));
      for (let i = 1; i < nPil; i++) {
        const px = -len / 2 + (len / nPil) * i;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 0.025), pilMat);
        pil.position.set(px, 0.64, 0.0125);
        g.add(pil);
      }
      g.position.copy(pos);
      g.rotation.y = rotY;
      scene.add(g);
    };
    const { halfX: hx, halfZ: hz } = ROOM;
    makeWall(hx * 2, new THREE.Vector3(0, 0, -hz), 0);          // 뒷벽 (+Z 바라봄)
    makeWall(hx * 2, new THREE.Vector3(0, 0, hz), Math.PI);      // 앞벽
    makeWall(hz * 2, new THREE.Vector3(-hx, 0, 0), Math.PI / 2); // 왼벽
    makeWall(hz * 2, new THREE.Vector3(hx, 0, 0), -Math.PI / 2); // 오른벽

    // 바닥 문 매트
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.014, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x2c241d, roughness: 0.96 })
    );
    mat.position.set(hx - 0.95, 0.007, 0.35);
    scene.add(mat);
  }

  // ── 소품: 유리 출입문, 점수판, 금연 표지, 시계, 포스터, 화분, 큐 거치대 ──
  buildProps() {
    const scene = this.scene;
    const HX = ROOM.halfX, HZ = ROOM.halfZ;

    // ── 유리 출입문 (오른쪽 벽) ──
    {
      const door = new THREE.Group();
      // 창밖 밝은 배경
      const bc = TX.makeCanvas(256, 384), bg = bc.getContext('2d');
      const gr = bg.createLinearGradient(0, 0, 0, 384);
      gr.addColorStop(0, '#fff9ea'); gr.addColorStop(0.55, '#e8f2ff'); gr.addColorStop(1, '#c5d5e8');
      bg.fillStyle = gr; bg.fillRect(0, 0, 256, 384);
      // 창밖 건물/거리 실루엣
      bg.fillStyle = 'rgba(140,160,185,0.35)';
      bg.fillRect(0, 250, 256, 134);
      bg.fillStyle = 'rgba(120,140,165,0.3)';
      bg.fillRect(30, 190, 60, 80); bg.fillRect(150, 160, 80, 110);
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 2.25),
        new THREE.MeshBasicMaterial({ map: TX.canvasTex(bc, { wrap: false }), toneMapped: false })
      );
      back.position.set(0, 1.14, -0.012);
      door.add(back);

      // 유리
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 2.25),
        new THREE.MeshPhysicalMaterial({
          color: 0xbfe0ff, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0.0,
          side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5,
        })
      );
      glass.position.set(0, 1.14, 0.004);
      door.add(glass);

      // 문틀 (짙은 금속)
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x2d2925, metalness: 0.85, roughness: 0.32 });
      const fb = (w, h, d, x, y, z = 0.02) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
        m.position.set(x, y, z); door.add(m);
      };
      fb(0.08, 2.34, 0.07, -0.79, 1.16); fb(0.08, 2.34, 0.07, 0.79, 1.16);
      fb(1.66, 0.08, 0.07, 0, 2.30); fb(1.66, 0.14, 0.07, 0, 0.08);
      fb(0.055, 2.26, 0.07, 0, 1.16); // 가운데 멀리언
      // 손잡이
      const handleMat = new THREE.MeshStandardMaterial({ color: 0xd9d9de, metalness: 1, roughness: 0.2 });
      const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 12), handleMat);
      h1.position.set(0.11, 1.1, 0.07); door.add(h1);
      const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 12), handleMat);
      h2.position.set(-0.11, 1.1, 0.07); door.add(h2);

      // OPEN 사인
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.23),
        new THREE.MeshBasicMaterial({ map: TX.canvasTex(TX.openSignCanvas(), { wrap: false }), toneMapped: false })
      );
      sign.position.set(0, 1.72, 0.03);
      door.add(sign);

      // 비상구 표시등
      const exitSign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.15),
        new THREE.MeshBasicMaterial({ map: TX.canvasTex(TX.exitCanvas(), { wrap: false }), toneMapped: false })
      );
      exitSign.position.set(0, 2.52, 0.02);
      door.add(exitSign);

      door.position.set(HX - 0.03, 0, 0.35);
      door.rotation.y = -Math.PI / 2;
      scene.add(door);
    }

    // ── 디지털 점수판 (뒷벽) ──
    {
      this.scoreboard = TX.makeScoreboard();
      const g = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.76, 1.03, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0f151d, metalness: 0.6, roughness: 0.35 })
      );
      g.add(frame);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.62, 0.911),
        new THREE.MeshBasicMaterial({ map: this.scoreboard.texture, toneMapped: false })
      );
      screen.position.z = 0.032;
      g.add(screen);
      g.position.set(0.85, 2.08, -HZ + 0.04);
      scene.add(g);
      this.scoreboard.draw({ modeName: '4구', practice: true, p1: 0, p2: 0, turn: 0, level: 1, coins: 100 });
    }

    // ── 금연 표지판 ──
    {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.453),
        new THREE.MeshStandardMaterial({ map: TX.canvasTex(TX.noSmokingCanvas(), { wrap: false }), roughness: 0.5 })
      );
      sign.position.set(2.02, 2.06, -HZ + 0.016);
      scene.add(sign);
    }

    // ── 벽 포스터 ──
    {
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.88),
        new THREE.MeshStandardMaterial({ map: TX.canvasTex(TX.posterCanvas(), { wrap: false }), roughness: 0.45 })
      );
      poster.position.set(2.62, 2.04, -HZ + 0.018);
      scene.add(poster);
      const pframe = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.92, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.5 })
      );
      pframe.position.set(2.62, 2.04, -HZ + 0.008);
      scene.add(pframe);
    }

    // ── 벽시계 ──
    {
      const clockTex = TX.canvasTex(TX.clockCanvas(), { wrap: false });
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x2a211a, roughness: 0.4, metalness: 0.3 });
      const faceMat = new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.35 });
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.045, 36), [sideMat, faceMat, sideMat]);
      clock.rotation.x = Math.PI / 2;
      clock.position.set(3.24, 2.26, -HZ + 0.03);
      scene.add(clock);
    }

    // ── 화분 (뒤 왼쪽 코너) ──
    {
      const plant = new THREE.Group();
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.19, 0.44, 24),
        new THREE.MeshStandardMaterial({ color: 0xb0623c, roughness: 0.85 })
      );
      pot.position.y = 0.22; pot.castShadow = true; plant.add(pot);
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.26, 0.06, 24),
        new THREE.MeshStandardMaterial({ color: 0x9c5232, roughness: 0.85 })
      );
      rim.position.y = 0.44; plant.add(rim);
      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.02, 20),
        new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 })
      );
      soil.position.y = 0.45; plant.add(soil);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.04, 0.55, 10),
        new THREE.MeshStandardMaterial({ color: 0x5a3d22, roughness: 0.9 })
      );
      trunk.position.y = 0.72; plant.add(trunk);

      const leafMats = [
        new THREE.MeshStandardMaterial({ color: 0x2f7d3a, roughness: 0.65, side: THREE.DoubleSide }),
        new THREE.MeshStandardMaterial({ color: 0x3c9447, roughness: 0.65, side: THREE.DoubleSide }),
        new THREE.MeshStandardMaterial({ color: 0x256a32, roughness: 0.65, side: THREE.DoubleSide }),
      ];
      const leafGeo = new THREE.SphereGeometry(0.3, 8, 6);
      const rnd = TX.mulberry32(17);
      for (let i = 0; i < 14; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(0, 0.94 + rnd() * 0.18, 0);
        pivot.rotation.y = (i / 14) * Math.PI * 2 + rnd() * 0.4;
        pivot.rotation.x = -(0.35 + rnd() * 0.75);
        const leaf = new THREE.Mesh(leafGeo, leafMats[i % 3]);
        leaf.scale.set(0.30, 0.09, 1.05 + rnd() * 0.25);
        leaf.position.z = 0.24;
        leaf.castShadow = true;
        pivot.add(leaf);
        plant.add(pivot);
      }
      plant.position.set(HX - 0.62, 0, -HZ + 0.66);
      scene.add(plant);
    }

    // ── 큐 거치대 (왼쪽 벽) ──
    {
      const rack = new THREE.Group();
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.62, 0.035),
        new THREE.MeshStandardMaterial({ map: cloneTex(this.tex.woodDark, 2, 1), roughness: 0.5 })
      );
      board.position.y = 1.62; rack.add(board);
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.045, 0.16),
        new THREE.MeshStandardMaterial({ map: cloneTex(this.tex.woodDark, 2, 1), roughness: 0.5 })
      );
      shelf.position.set(0, 1.29, 0.08); rack.add(shelf);

      const cueCols = [0xdcae6e, 0x2a2c31, 0xb76e79, 0x1b6a50];
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.015, 1.42, 12),
          new THREE.MeshStandardMaterial({ color: cueCols[i], roughness: 0.35, metalness: i === 1 ? 0.4 : 0.05 })
        );
        c.position.set(-0.56 + i * 0.37, 1.62, 0.075);
        c.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.045;
        c.castShadow = true;
        rack.add(c);
      }
      rack.position.set(1.35, 0, HZ - 0.04);
      rack.rotation.y = Math.PI;
      scene.add(rack);
    }

    // ── 사이드 스툴 두 개 (앞벽 쪽) ──
    for (const sx of [-1.3, 1.3]) {
      const stool = new THREE.Group();
      const seat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.07, 20),
        new THREE.MeshStandardMaterial({ color: 0x6b3f24, roughness: 0.5 })
      );
      seat.position.y = 0.62; seat.castShadow = true; stool.add(seat);
      const legMatS = new THREE.MeshStandardMaterial({ color: 0x24211e, metalness: 0.8, roughness: 0.35 });
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 8), legMatS);
        leg.position.set(Math.cos(a) * 0.14, 0.3, Math.sin(a) * 0.14);
        leg.rotation.z = Math.cos(a) * 0.12; leg.rotation.x = -Math.sin(a) * 0.12;
        stool.add(leg);
      }
      stool.position.set(sx, 0, HZ - 0.42);
      scene.add(stool);
    }
  }

  // ── 조준 가이드 오브젝트 ────────────────────────────────────
  buildGuides() {
    const mkLine = (color, opacity) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      line.frustumCulled = false; line.visible = false; line.renderOrder = 5;
      this.scene.add(line);
      return line;
    };
    this.aimLine = mkLine(0xffffff, 0.85);
    this.aimLine2 = mkLine(0x9ad8ff, 0.42);
    this.targetLine = mkLine(0x8dffab, 0.95);
    this.ghost = new THREE.Mesh(
      new THREE.SphereGeometry(1, 28, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false })
    );
    this.ghost.visible = false; this.ghost.renderOrder = 4;
    this.scene.add(this.ghost);
  }

  setAim({ segments = [], ghost = null, target = null, r = 0.03 } = {}) {
    const y = TABLE_Y + r;
    const setLine = (line, seg) => {
      if (!seg) { line.visible = false; return; }
      line.visible = true;
      const p = line.geometry.attributes.position;
      p.setXYZ(0, seg.x1, y, seg.z1);
      p.setXYZ(1, seg.x2, y, seg.z2);
      p.needsUpdate = true;
      line.geometry.computeBoundingSphere();
    };
    setLine(this.aimLine, segments[0] || null);
    setLine(this.aimLine2, segments[1] || null);
    setLine(this.targetLine, target || null);
    if (ghost) {
      this.ghost.visible = true;
      this.ghost.position.set(ghost.x, y, ghost.z);
      this.ghost.scale.setScalar(r * 1.01);
    } else {
      this.ghost.visible = false;
    }
  }

  hideAim() {
    this.aimLine.visible = false;
    this.aimLine2.visible = false;
    this.targetLine.visible = false;
    this.ghost.visible = false;
  }

  // ── 당구대 (모드별 캐롬/포켓) ────────────────────────────────
  setMode(modeDef) {
    const { W, D, r, pocket, pocketR } = modeDef.table;
    this.dims = { W, D, r, pocket, pocketR, ox: W / 2 + 0.15, oz: D / 2 + 0.15 };
    this.clearBalls();
    if (this.tableGroup) {
      this.scene.remove(this.tableGroup);
      disposeGroup(this.tableGroup);
      this.tableGroup = null;
    }
    const g = new THREE.Group();
    const y0 = TABLE_Y;

    const clothMat = new THREE.MeshStandardMaterial({
      color: pocket ? 0x0d66bd : 0x0d6fcb, map: this.tex.cloth, bumpMap: this.tex.cloth, bumpScale: 0.35,
      roughness: 0.93, metalness: 0.0, envMapIntensity: 0.12,
    });
    const cushionMat = new THREE.MeshStandardMaterial({ color: pocket ? 0x0b5dab : 0x0a60b2, roughness: 0.9, envMapIntensity: 0.14 });
    const railMat = new THREE.MeshStandardMaterial({
      map: cloneTex(this.tex.woodRail, 3, 1), color: 0xe2c8ae, roughness: 0.3, clearcoat: 0.65, clearcoatRoughness: 0.25, envMapIntensity: 0.55,
    });
    const apronMat = new THREE.MeshStandardMaterial({
      map: cloneTex(this.tex.woodDark, 4, 1), color: 0xa57a55, roughness: 0.4, clearcoat: 0.35, envMapIntensity: 0.45,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a15a, metalness: 1.0, roughness: 0.26 });
    const sightMat = new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.35 });

    const add = (geo, mat, x, y, z, cast = false, receive = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = cast; m.receiveShadow = receive;
      g.add(m); return m;
    };

    // 천(베드)
    add(new THREE.BoxGeometry(W, 0.05, D), clothMat, 0, y0 - 0.025, 0);

    // 쿠션 (천 덮인 레일)
    add(new THREE.BoxGeometry(W + 0.10, 0.042, 0.05), cushionMat, 0, y0 + 0.021, D / 2 + 0.025);
    add(new THREE.BoxGeometry(W + 0.10, 0.042, 0.05), cushionMat, 0, y0 + 0.021, -(D / 2 + 0.025));
    add(new THREE.BoxGeometry(0.05, 0.042, D), cushionMat, W / 2 + 0.025, y0 + 0.021, 0);
    add(new THREE.BoxGeometry(0.05, 0.042, D), cushionMat, -(W / 2 + 0.025), y0 + 0.021, 0);

    // 원목 레일
    const railY = y0 + 0.0295;
    add(new THREE.BoxGeometry(W + 0.30, 0.065, 0.10), railMat, 0, railY, D / 2 + 0.10, true);
    add(new THREE.BoxGeometry(W + 0.30, 0.065, 0.10), railMat, 0, railY, -(D / 2 + 0.10), true);
    add(new THREE.BoxGeometry(0.10, 0.065, D + 0.10), railMat, W / 2 + 0.10, railY, 0, true);
    add(new THREE.BoxGeometry(0.10, 0.065, D + 0.10), railMat, -(W / 2 + 0.10), railY, 0, true);

    // 사이드 바디(에이프런)
    add(new THREE.BoxGeometry(W + 0.28, 0.26, D + 0.28), apronMat, 0, y0 - 0.18, 0, true);

    // 다리 6개 + 금속 발
    const ox = W / 2 + 0.15, oz = D / 2 + 0.15;
    const legPos = [
      [ox - 0.13, oz - 0.13], [-(ox - 0.13), oz - 0.13], [ox - 0.13, -(oz - 0.13)], [-(ox - 0.13), -(oz - 0.13)],
      [0, oz - 0.13], [0, -(oz - 0.13)],
    ];
    for (const [lx, lz] of legPos) {
      add(new THREE.BoxGeometry(0.15, 0.49, 0.15), apronMat, lx, 0.245, lz, true);
      add(new THREE.BoxGeometry(0.17, 0.035, 0.17), brassMat, lx, 0.018, lz);
    }

    // 모서리 금속 장식
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(new THREE.BoxGeometry(0.135, 0.085, 0.135), brassMat, sx * (ox - 0.0675), y0 + 0.034, sz * (oz - 0.0675), true);
      add(new THREE.BoxGeometry(0.19, 0.24, 0.19), brassMat, sx * (ox - 0.10), y0 - 0.18, sz * (oz - 0.10), true);
    }

    // 다이아몬드 사이트
    const sightGeo = new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 14);
    for (let k = 1; k <= 7; k++) {
      const x = (k / 8 - 0.5) * W;
      add(sightGeo, sightMat, x, y0 + 0.063, oz - 0.05);
      add(sightGeo, sightMat, x, y0 + 0.063, -(oz - 0.05));
    }
    for (let k = 1; k <= 3; k++) {
      const z = (k / 4 - 0.5) * D;
      add(sightGeo, sightMat, ox - 0.05, y0 + 0.063, z);
      add(sightGeo, sightMat, -(ox - 0.05), y0 + 0.063, z);
    }

    // 포켓 (8볼)
    if (pocket) {
      const pocketMat = new THREE.MeshStandardMaterial({ color: 0x030508, roughness: 1.0 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x26150b, roughness: 0.6, metalness: 0.15 });
      const pocketPos = [
        [-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [0, -D / 2], [0, D / 2],
      ];
      const discGeo = new THREE.CircleGeometry(pocketR * 1.05, 28);
      const rimGeo = new THREE.TorusGeometry(pocketR * 0.98, 0.015, 8, 28);
      for (const [px, pz] of pocketPos) {
        const disc = new THREE.Mesh(discGeo, pocketMat);
        disc.rotation.x = -Math.PI / 2;
        disc.position.set(px, y0 + 0.001, pz);
        g.add(disc);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(px, y0 + 0.048, pz);
        rim.castShadow = true;
        g.add(rim);
      }
    }

    this.tableGroup = g;
    this.scene.add(g);
    this.ballMeshes = [];
  }

  clearBalls() {
    if (this.ballsGroup) {
      this.scene.remove(this.ballsGroup);
      disposeGroup(this.ballsGroup);
    }
    this.ballsGroup = new THREE.Group();
    this.scene.add(this.ballsGroup);
    this.ballMeshes = [];
  }

  // ── 공 생성 ────────────────────────────────────────────────
  setBalls(defs, r) {
    this.clearBalls();
    this.ballR = r;
    const geo = new THREE.SphereGeometry(r, 40, 28);
    const mk = (spec) => new THREE.MeshPhysicalMaterial({
      color: spec.color ?? 0xffffff, map: spec.map ?? null,
      roughness: 0.1, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.25,
    });
    for (const d of defs) {
      let mat;
      if (d.kind === 'cue') {
        mat = mk({ color: 0xf7f3e8, map: d.dots ? this.tex.cueDots : null });
      } else if (d.kind === 'y') {
        mat = mk({ color: 0xf2c21a });
      } else if (d.kind === 'r') {
        mat = mk({ color: 0xc8201e });
      } else {
        const t = TX.ballNumberTexture(d.number);
        mat = mk({ color: 0xffffff, map: t });
      }
      mat.roughness = 0.08;
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true;
      this.ballsGroup.add(m);
      this.ballMeshes.push(m);
    }
  }

  syncBalls(balls) {
    const y = TABLE_Y + (this.ballR || 0.03);
    for (let i = 0; i < this.ballMeshes.length && i < balls.length; i++) {
      const b = balls[i], m = this.ballMeshes[i];
      if (!m) continue;
      if (b.pocketed) { m.visible = false; continue; }
      m.visible = true;
      m.position.set(b.x, y, b.z);
    }
  }

  // ── 3D 큐대 (스킨별 재질) ─────────────────────────────────────
  setCue(def) {
    if (this.cueGroup) {
      this.scene.remove(this.cueGroup);
      disposeGroup(this.cueGroup);
      this.cueGroup = null;
    }
    const g = new THREE.Group();
    const L = CUE_LEN;
    const mk = (spec) => new THREE.MeshPhysicalMaterial({
      color: spec.color ?? 0xffffff,
      map: spec.map === 'wood' ? this.tex.woodCue : spec.map === 'carbon' ? this.tex.carbon : null,
      roughness: spec.roughness ?? 0.4,
      metalness: spec.metalness ?? 0,
      clearcoat: spec.clearcoat ?? 0.5,
      clearcoatRoughness: 0.12,
      iridescence: spec.iridescence ?? 0,
      emissive: spec.emissive ?? 0x000000,
      emissiveIntensity: spec.emissiveIntensity ?? 0,
      envMapIntensity: 1.1,
    });
    const ringMat = mk(def.look.ring);
    const tipMat = new THREE.MeshStandardMaterial({ color: def.look.tip, roughness: 0.85 });
    const ferruleMat = new THREE.MeshStandardMaterial({ color: 0xf3eee2, roughness: 0.35 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.8 });

    const add = (s0, s1, r0, r1, mat, radial = 20) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, s1 - s0, radial), mat);
      m.position.y = L / 2 - (s0 + s1) / 2;
      m.castShadow = true;
      g.add(m);
      return m;
    };

    add(0.0, 0.013, 0.0066, 0.0070, tipMat, 14);
    add(0.013, 0.040, 0.0070, 0.0074, ferruleMat, 16);
    add(0.040, 0.95, 0.0074, 0.0130, mk(def.look.shaft), 24);
    add(0.95, 0.962, 0.0138, 0.0138, ringMat, 18);
    add(0.962, 1.03, 0.0140, 0.0150, mk(def.look.butt), 24);
    add(1.03, 1.312, 0.0151, 0.0164, mk(def.look.wrap), 24);
    add(1.312, 1.425, 0.0165, 0.0170, mk(def.look.butt), 24);
    add(1.425, 1.468, 0.0170, 0.0168, ringMat, 18);
    add(1.468, 1.48, 0.013, 0.011, rubberMat, 14);
    // 포인트 링
    add(1.020, 1.032, 0.0154, 0.0154, ringMat, 18);
    add(1.310, 1.322, 0.0168, 0.0168, ringMat, 18);

    if (def.look.glow) {
      const glowMat = new THREE.MeshBasicMaterial({ color: def.look.glow.color });
      const accMat = new THREE.MeshBasicMaterial({ color: def.look.glow.accent });
      for (const s of [0.978, 1.142, 1.236, 1.36]) add(s, s + 0.012, 0.0175, 0.0175, glowMat, 18);
      for (const s of [1.08, 1.19]) add(s, s + 0.018, 0.0172, 0.0172, accMat, 18);
    }

    g.visible = false;
    this.cueGroup = g;
    this.scene.add(g);
  }

  updateCue(cx, cz, dirX, dirZ, pull, visible) {
    if (!this.cueGroup) return;
    this.cueGroup.visible = visible;
    if (!visible) return;
    const L = CUE_LEN;
    const r = this.dims ? this.dims.r : 0.03;
    const gap = 0.018 + pull;
    const tipX = cx - dirX * (r + gap);
    const tipZ = cz - dirZ * (r + gap);
    const tipY = TABLE_Y + r;
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3(dirX, 0, dirZ);
    this.cueGroup.quaternion.setFromUnitVectors(up, dir);
    this.cueGroup.position.set(tipX - dirX * (L / 2), tipY, tipZ - dirZ * (L / 2));
  }

  updateScoreboard(data) {
    if (this.scoreboard) this.scoreboard.draw(data);
  }

  resize() { /* renderer 는 main에서 처리 */ }
}
