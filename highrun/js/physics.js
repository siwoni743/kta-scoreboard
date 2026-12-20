// ────────────────────────────────────────────────────────────────
// 2D 당구 물리 엔진 (테이블 평면 x-z)
//  · 공-공 탄성 충돌 (등질량) + 상·하단 스핀(밀어치기/끌어치기)
//  · 쿠션 반사 + 좌우 사이드 스핀 영향
//  · 천 마찰 감속
//  · 6포켓 캡처 (8볼 모드)
// ────────────────────────────────────────────────────────────────
export class Physics {
  constructor(cfg) {
    this.balls = [];
    this.onEvent = null;
    this.rollDecel = 0.55;     // m/s² (천 롤링 마찰)
    this.cushionRest = 0.72;   // 쿠션 반발 계수
    this.ballRest = 0.955;     // 공-공 반발 계수
    this.stopSpeed = 0.012;    // 정지 임계 속도
    this.spinDecay = 0.55;     // 사이드 스핀 감쇠 /s
    this.topDecay = 0.25;      // 상·하단 스핀 감쇠 /s
    this.halfW = 1.42; this.halfD = 0.71; this.r = 0.03075;
    this.pocket = false; this.pocketR = 0; this.pockets = [];
    this.setConfig(cfg || {});
  }

  setConfig(cfg) {
    Object.assign(this, {
      halfW: cfg.W / 2,
      halfD: cfg.D / 2,
      r: cfg.r,
      pocket: !!cfg.pocket,
      pocketR: cfg.pocketR || 0,
    });
    this.pockets = [];
    if (this.pocket) {
      const { halfW: hw, halfD: hd } = this;
      this.pockets = [
        [-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd], [0, -hd], [0, hd],
      ];
    }
  }

  load(defs) {
    // defs: [{kind, number, x, z}] — 반환된 배열을 그대로 공유
    this.balls = defs.map((d) => ({
      ...d, vx: 0, vz: 0, spinTop: 0, spinSide: 0, pocketed: false,
    }));
    return this.balls;
  }

  emit(type, data) {
    if (this.onEvent) this.onEvent(type, data);
  }

  allStopped() {
    for (const b of this.balls) {
      if (b.pocketed) continue;
      if (b.vx !== 0 || b.vz !== 0) return false;
    }
    return true;
  }

  nearPocketMouth(b) {
    if (!this.pocket) return false;
    const mouth = this.pocketR * 1.55;
    for (const [px, pz] of this.pockets) {
      const dx = b.x - px, dz = b.z - pz;
      if (dx * dx + dz * dz < mouth * mouth) return true;
    }
    return false;
  }

  // ── 한 스텝 (고정 dt) ────────────────────────────────────────
  step(dt) {
    const balls = this.balls, r = this.r;
    // 1) 마찰 + 적분 + 스핀 감쇠
    for (const b of balls) {
      if (b.pocketed) continue;
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 0) {
        const ns = sp - this.rollDecel * dt;
        if (ns <= this.stopSpeed) {
          b.vx = 0; b.vz = 0;
        } else {
          const k = ns / sp;
          b.vx *= k; b.vz *= k;
          b.x += b.vx * dt; b.z += b.vz * dt;
        }
      }
      // 스핀 감쇠
      if (b.spinSide !== 0) {
        b.spinSide *= Math.exp(-this.spinDecay * dt);
        if (Math.abs(b.spinSide) < 0.004) b.spinSide = 0;
      }
      if (b.spinTop !== 0) {
        b.spinTop *= Math.exp(-this.topDecay * dt);
        if (Math.abs(b.spinTop) < 0.004) b.spinTop = 0;
      }
      if (b.vx === 0 && b.vz === 0 && b.spinTop === 0) b.spinSide = 0;
    }

    // 2) 포켓 캡처
    if (this.pocket) {
      const cap = this.pocketR * 0.88;
      for (const b of balls) {
        if (b.pocketed) continue;
        for (let pi = 0; pi < this.pockets.length; pi++) {
          const [px, pz] = this.pockets[pi];
          const dx = b.x - px, dz = b.z - pz;
          if (dx * dx + dz * dz < cap * cap) {
            this.pocketBall(b, pi);
            break;
          }
        }
      }
    }

    // 3) 쿠션 반사
    for (const b of balls) {
      if (b.pocketed) continue;
      this.cushionAxis(b, 'x');
      this.cushionAxis(b, 'z');
    }

    // 4) 공-공 충돌
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (a.pocketed) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (b.pocketed) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const d2 = dx * dx + dz * dz;
        const minD = r * 2;
        if (d2 >= minD * minD || d2 < 1e-12) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d, nz = dz / d;
        const overlap = minD - d;
        a.x -= nx * overlap * 0.5; a.z -= nz * overlap * 0.5;
        b.x += nx * overlap * 0.5; b.z += nz * overlap * 0.5;

        const rvx = b.vx - a.vx, rvz = b.vz - a.vz;
        const vrel = rvx * nx + rvz * nz; // < 0 이면 접근 중
        if (vrel < -0.02) {
          // 충돌 전 속도 저장 (스핀 처리용)
          const aVx = a.vx, aVz = a.vz, bVx = b.vx, bVz = b.vz;
          const jimp = -(1 + this.ballRest) * vrel / 2;
          a.vx -= jimp * nx; a.vz -= jimp * nz;
          b.vx += jimp * nx; b.vz += jimp * nz;

          // 큐볼 스핀: 밀어치기(+/+)·끌어치기(-) → 충돌 후 진행/후진 가속
          for (const [cue, cueVx, cueVz] of [[a, aVx, aVz], [b, bVx, bVz]]) {
            if (cue.kind === 'cue' && cue.spinTop !== 0) {
              const sp = Math.hypot(cueVx, cueVz);
              if (sp > 0.01) {
                cue.vx += (cueVx / sp) * cue.spinTop * 0.92;
                cue.vz += (cueVz / sp) * cue.spinTop * 0.92;
              }
              cue.spinTop *= 0.06;
            }
          }
          // 사이드 스핀 약간 소모
          if (a.kind === 'cue') a.spinSide *= 0.8;
          if (b.kind === 'cue') b.spinSide *= 0.8;

          const relSpeed = -vrel;
          if (relSpeed > 0.05) this.emit('hit', { a: i, b: j, speed: relSpeed });
        }
      }
    }

    // 5) 안전장치: 테이블 밖으로 크게 벗어난 공
    for (const b of balls) {
      if (b.pocketed) continue;
      if (Math.abs(b.x) > this.halfW + 0.14 || Math.abs(b.z) > this.halfD + 0.14) {
        if (this.pocket) {
          let best = 0, bd = Infinity;
          for (let pi = 0; pi < this.pockets.length; pi++) {
            const [px, pz] = this.pockets[pi];
            const dd = (b.x - px) ** 2 + (b.z - pz) ** 2;
            if (dd < bd) { bd = dd; best = pi; }
          }
          this.pocketBall(b, best);
        } else {
          b.x = Math.max(-this.halfW + r, Math.min(this.halfW - r, b.x));
          b.z = Math.max(-this.halfD + r, Math.min(this.halfD - r, b.z));
          b.vx = 0; b.vz = 0;
        }
      }
    }
  }

  pocketBall(b, pi) {
    b.pocketed = true; b.vx = 0; b.vz = 0; b.spinTop = 0; b.spinSide = 0;
    this.emit('pocket', { ball: this.balls.indexOf(b), pocketIndex: pi });
  }

  cushionAxis(b, axis) {
    const hb = (axis === 'x' ? this.halfW : this.halfD) - this.r;
    const p = axis === 'x' ? b.x : b.z;
    const v = axis === 'x' ? b.vx : b.vz;
    let sign = 0;
    if (p < -hb && v < 0) sign = -1;
    else if (p > hb && v > 0) sign = 1;
    if (sign === 0) return;

    if (this.pocket && this.nearPocketMouth(b)) return; // 포켓 입구는 통과

    const bound = sign * hb;
    if (axis === 'x') {
      b.x = bound;
      const sp = Math.hypot(b.vx, b.vz);
      // 상·하단 스핀에 의한 반발 속도 보정
      const topK = sp > 0.01 ? Math.max(-0.4, Math.min(0.4, b.spinTop / sp)) * 0.3 : 0;
      b.vx = -b.vx * this.cushionRest * (1 + topK);
      b.vz = b.vz * this.cushionRest + (-sign) * b.spinSide * 0.20;
    } else {
      b.z = bound;
      const sp = Math.hypot(b.vx, b.vz);
      const topK = sp > 0.01 ? Math.max(-0.4, Math.min(0.4, b.spinTop / sp)) * 0.3 : 0;
      b.vz = -b.vz * this.cushionRest * (1 + topK);
      b.vx = b.vx * this.cushionRest + sign * b.spinSide * 0.20;
    }
    b.spinSide *= 0.5;
    b.spinTop *= 0.45;
    this.emit('cushion', {
      ball: this.balls.indexOf(b),
      wall: axis + (sign > 0 ? '+' : '-'),
      speed: Math.hypot(b.vx, b.vz),
    });
  }

  // ── 조준 가이드용 광선 (cue 공 중심에서 dir 방향) ─────────────
  raycast(ox, oz, dx, dz, ignoreIndex = -1) {
    const r = this.r;
    let tBall = Infinity, hitBall = -1;
    for (let i = 0; i < this.balls.length; i++) {
      if (i === ignoreIndex) continue;
      const b = this.balls[i];
      if (b.pocketed) continue;
      const ex = ox - b.x, ez = oz - b.z;
      const bb = ex * dx + ez * dz;
      const cc = ex * ex + ez * ez - (2 * r) * (2 * r);
      const disc = bb * bb - cc;
      if (disc < 0) continue;
      const t = -bb - Math.sqrt(disc);
      if (t > 1e-4 && t < tBall) { tBall = t; hitBall = i; }
    }
    // 쿠션까지 거리
    const hw = this.halfW - r, hd = this.halfD - r;
    let tCush = Infinity, wallAxis = '', wallSign = 0;
    if (dx > 1e-8) { const t = (hw - ox) / dx; if (t > 1e-4 && t < tCush) { tCush = t; wallAxis = 'x'; wallSign = 1; } }
    if (dx < -1e-8) { const t = (-hw - ox) / dx; if (t > 1e-4 && t < tCush) { tCush = t; wallAxis = 'x'; wallSign = -1; } }
    if (dz > 1e-8) { const t = (hd - oz) / dz; if (t > 1e-4 && t < tCush) { tCush = t; wallAxis = 'z'; wallSign = 1; } }
    if (dz < -1e-8) { const t = (-hd - oz) / dz; if (t > 1e-4 && t < tCush) { tCush = t; wallAxis = 'z'; wallSign = -1; } }

    if (hitBall >= 0 && tBall < tCush) {
      const b = this.balls[hitBall];
      const hx = ox + dx * tBall, hz = oz + dz * tBall;
      let nx = b.x - hx, nz = b.z - hz;
      const nl = Math.hypot(nx, nz) || 1;
      nx /= nl; nz /= nl;
      return { type: 'ball', t: tBall, x: hx, z: hz, ballIndex: hitBall, nx, nz, rx: dx, rz: dz };
    }
    if (tCush < Infinity) {
      const hx = ox + dx * tCush, hz = oz + dz * tCush;
      let rx = dx, rz = dz;
      if (wallAxis === 'x') rx = -dx; else rz = -dz;
      return { type: 'cushion', t: tCush, x: hx, z: hz, ballIndex: -1, nx: wallAxis === 'x' ? wallSign : 0, nz: wallAxis === 'z' ? wallSign : 0, rx, rz };
    }
    return { type: 'none', t: 0, x: ox, z: oz, ballIndex: -1, rx: dx, rz: dz };
  }
}
