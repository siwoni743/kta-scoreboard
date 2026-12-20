// ────────────────────────────────────────────────────────────────
// localStorage 세이브 (레벨·XP·코인·큐 스킨)
// ────────────────────────────────────────────────────────────────
import { SAVE_KEY, START_COINS, CUES, xpNeed } from './config.js?v=3';

const DEFAULTS = () => ({
  v: 1,
  level: 1,
  xp: 0,
  coins: START_COINS,
  owned: ['maple'],
  equipped: 'maple',
  stats: { shots: 0, scored: 0, best: 0, wins: 0, games: 0 },
  seen: false,
  sound: true,
});

export class Save {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return DEFAULTS();
      const d = JSON.parse(raw);
      const base = DEFAULTS();
      return {
        ...base, ...d,
        stats: { ...base.stats, ...(d.stats || {}) },
        owned: Array.isArray(d.owned) && d.owned.length ? Array.from(new Set(['maple', ...d.owned])) : ['maple'],
      };
    } catch (e) {
      return DEFAULTS();
    }
  }

  write() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch (e) {
      return false;
    }
  }

  reset() {
    this.data = DEFAULTS();
    this.write();
  }

  cue(id) {
    return CUES.find((c) => c.id === id) || CUES[0];
  }

  has(id) { return this.data.owned.includes(id); }

  canUnlock(cueDef) {
    return !this.has(cueDef.id) && this.data.level >= cueDef.lv && this.data.coins >= cueDef.price;
  }

  unlock(cueDef) {
    if (!this.canUnlock(cueDef)) return { ok: false, reason: this.data.level < cueDef.lv ? 'level' : !this.has(cueDef.id) ? 'coins' : 'owned' };
    this.data.coins -= cueDef.price;
    this.data.owned.push(cueDef.id);
    this.data.equipped = cueDef.id;
    this.write();
    return { ok: true };
  }

  equip(id) {
    if (!this.has(id)) return false;
    this.data.equipped = id;
    this.write();
    return true;
  }

  // XP 추가 → 레벨업 횟수 반환
  addXp(amount) {
    this.data.xp += amount;
    let ups = 0;
    while (this.data.xp >= xpNeed(this.data.level)) {
      this.data.xp -= xpNeed(this.data.level);
      this.data.level += 1;
      ups += 1;
    }
    this.write();
    return ups;
  }

  addCoins(n) {
    this.data.coins = Math.max(0, this.data.coins + n);
    this.write();
  }

  xpProgress() {
    const need = xpNeed(this.data.level);
    return { xp: this.data.xp, need, ratio: Math.min(1, this.data.xp / need) };
  }
}
