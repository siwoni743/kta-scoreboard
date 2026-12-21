/* =========================================================
   2027 정미년 신년 사주 · 궁합 — UI / 라우팅 / 공유
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const view = $('#view');
  const toastEl = $('#toast');
  const srLive = $('#srLive');

  const UNLOCK_KEY = 'saju2027-unlocked';
  const SHARE_URL_TEXT = 'siwoni743.github.io/kta-scoreboard/2027/';

  const state = {
    view: 'landing',
    report: null,
    inviter: null,
    inviterReport: null,
    compat: null,
    unlocked: false
  };
  try { state.unlocked = localStorage.getItem(UNLOCK_KEY) === '1'; } catch (e) { /* ignore */ }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad2 = (n) => String(n).padStart(2, '0');

  function baseUrl() {
    return location.origin + location.pathname.replace(/index\.html$/, '');
  }

  const ICO = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7 15.7 6.4M8.3 13.3l7.4 4.3"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0 4-4m-4 4-4-4"/><path d="M5 19h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 5 6.5v5.2c0 4.2 2.9 7.3 7 8.8 4.1-1.5 7-4.6 7-8.8V6.5l-7-3Z"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c.7 4.6 3.2 7.1 8.5 8.5-5.3 1.4-7.8 3.9-8.5 8.5-.7-4.6-3.2-7.1-8.5-8.5 5.3-1.4 7.8-3.9 8.5-8.5Z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
  };

  /* ---------- toast ---------- */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    srLive.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* ---------- reveal ---------- */
  let io = null;
  function initReveal() {
    if (io) { io.disconnect(); io = null; }
    const els = $$('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
    io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
    els.forEach(el => io.observe(el));
  }

  /* ---------- clipboard / share ---------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function unlockSecret() {
    if (state.unlocked) return;
    state.unlocked = true;
    try { localStorage.setItem(UNLOCK_KEY, '1'); } catch (e) { /* ignore */ }
    const el = $('#secretCard');
    if (el && state.report && state.view === 'result') {
      const tmp = document.createElement('div');
      tmp.innerHTML = secretCardHTML(state.report, true);
      const fresh = tmp.firstElementChild;
      fresh.classList.add('in');
      el.replaceWith(fresh);
    }
  }

  /* =========================================================
     LANDING
     ========================================================= */
  function renderLanding() {
    state.view = 'landing';
    document.title = '2027 신년 사주 · 둘이 보는 궁합';
    view.innerHTML = `
      <section class="landing">
        <div class="hero">
          <div class="hero-orn" style="margin-top:0;margin-bottom:16px"><i></i></div>
          <div class="eyebrow">2027 丁未年 · 붉은 양의 해</div>
          <div class="hero-year">2027</div>
          <span class="hero-stamp">丁未</span>
          <h1 class="hero-title">신년 사주</h1>
          <p class="hero-sub">정미년, 올해의 운을 미리 읽고<br>둘 사이의 케미까지 확인해 봐요.</p>
          <div class="hero-cta">
            <button class="btn btn-gold btn-lg" id="btnStart" type="button">내 2027 사주 보기 <span class="arr">→</span></button>
          </div>
          <p class="hero-note">1분이면 충분해요 · 가입 없이 바로 · 무료</p>
        </div>
        <div class="teaser-grid">
          <div class="teaser reveal"><span class="teaser-ico">丁</span><div><div class="teaser-t">2027 한 줄 스포일러</div><div class="teaser-s">정미년의 기운과 키워드 3</div></div></div>
          <div class="teaser reveal" style="--d:80ms"><span class="teaser-ico">未</span><div><div class="teaser-t">월별 운세 흐름</div><div class="teaser-s">대박 나는 달 · 조심할 달 한눈에</div></div></div>
          <div class="teaser reveal" style="--d:160ms"><span class="teaser-ico">緣</span><div><div class="teaser-t">둘이 보는 2027 궁합</div><div class="teaser-s">초대 링크 하나로 우리 둘의 케미 점수</div></div></div>
        </div>
        <div style="text-align:center;margin-top:26px"><span class="step-chip">四柱 · 2027 丁未年</span></div>
      </section>`;
    const start = $('#btnStart');
    if (start) start.addEventListener('click', () => { renderForm(); window.scrollTo({ top: 0, behavior: 'auto' }); });
    initReveal();
  }

  /* =========================================================
     FORM
     ========================================================= */
  const formState = { gender: null, calendar: 'solar', unknownTime: false };

  function renderForm(opts) {
    opts = opts || {};
    const invite = opts.invite === true || state.view === 'form-invite';
    state.view = invite ? 'form-invite' : 'form';
    document.title = invite ? `${state.inviter.name}님과의 2027 궁합 · 2027 신년 사주` : '내 2027 사주 보기 · 2027 신년 사주';
    formState.gender = null;
    formState.calendar = 'solar';
    formState.unknownTime = false;

    const inv = state.inviterReport;
    const inviteBanner = invite && inv ? `
      <div class="invite-banner reveal in">
        <span class="invite-avatar">${esc(inv.name.slice(0, 1))}</span>
        <div>
          <div class="invite-t"><b>${esc(inv.name)}</b>님이 보낸 2027 궁합 초대</div>
          <div class="invite-s">${esc(inv.dayMaster.stemHanja)}${esc(inv.dayMaster.elName)} · ${esc(inv.dayMaster.title)} · ${esc(inv.solarText)}</div>
        </div>
      </div>` : '';

    let yearOpts = '<option value="">년도</option>';
    for (let y = 2026; y >= 1930; y--) yearOpts += `<option value="${y}">${y}년</option>`;
    let monthOpts = '<option value="">월</option>';
    for (let m = 1; m <= 12; m++) monthOpts += `<option value="${m}">${m}월</option>`;
    let dayOpts = '<option value="">일</option>';
    for (let d = 1; d <= 31; d++) dayOpts += `<option value="${d}">${d}일</option>`;
    let hourOpts = '<option value="">시</option>';
    for (let h = 0; h < 24; h++) {
      const br = Saju.BRANCHES[Math.floor(((h + 1) % 24) / 2)].ko;
      hourOpts += `<option value="${h}">${pad2(h)}시 · ${br}시</option>`;
    }
    let minOpts = '';
    for (let mi = 0; mi < 60; mi += 5) minOpts += `<option value="${mi}">${pad2(mi)}분</option>`;
    minOpts = minOpts.replace('<option value="0">00분</option>', '<option value="0" selected>00분</option>');

    view.innerHTML = `
      <section class="form-view">
        <div class="view-head">
          <span class="step-chip">${invite ? 'STEP 02 · 궁합' : 'STEP 01 · 사주'}</span>
          <h1 class="view-title">${invite ? `${esc(inv.name)}님과의<br>2027 궁합을 볼게요` : '내 사주 정보를<br>알려 주세요'}</h1>
          <p class="view-desc">${invite ? '내 정보만 입력하면 두 사람의 2027 케미를 바로 확인할 수 있어요.' : '생년월일시로 정미년 한 해의 운세와 숨은 기운을 풀어 드려요.'}</p>
        </div>
        ${inviteBanner}
        <form class="form-card" id="sajuForm" novalidate autocomplete="off">
          <div class="field">
            <label class="field-label" for="fName">이름 또는 닉네임</label>
            <input class="input" id="fName" name="name" type="text" maxlength="12" placeholder="예: 시원" enterkeyhint="done" autocomplete="off">
          </div>
          <div class="field">
            <div class="field-label">성별</div>
            <div class="seg" id="segGender" role="group" aria-label="성별">
              <button type="button" data-value="m" aria-pressed="false">남성</button>
              <button type="button" data-value="f" aria-pressed="false">여성</button>
            </div>
          </div>
          <div class="field">
            <div class="field-label">생년월일</div>
            <div class="seg" id="segCal" role="group" aria-label="양력 음력" style="margin-bottom:9px">
              <button type="button" data-value="solar" aria-pressed="true">양력</button>
              <button type="button" data-value="lunar" aria-pressed="false">음력</button>
            </div>
            <div class="date-row">
              <select class="select placeholder" id="fYear" aria-label="출생 연도">${yearOpts}</select>
              <select class="select placeholder" id="fMonth" aria-label="출생 월">${monthOpts}</select>
              <select class="select placeholder" id="fDay" aria-label="출생 일">${dayOpts}</select>
            </div>
            <div class="toggle-row" id="leapRow" style="display:none">
              <button type="button" class="chip-toggle" id="leapChip" aria-pressed="false">윤달이에요</button>
              <span class="leap-note" id="leapNote"></span>
            </div>
          </div>
          <div class="field">
            <div class="field-label">태어난 시간 <span class="opt">모르면 "시간 모름"을 눌러 주세요</span></div>
            <div class="time-row" id="timeRow">
              <select class="select placeholder" id="fHour" aria-label="출생 시">${hourOpts}</select>
              <select class="select" id="fMin" aria-label="출생 분">${minOpts}</select>
            </div>
            <div class="toggle-row">
              <button type="button" class="chip-toggle" id="unknownChip" aria-pressed="false">${ICO.clock} 시간 모름</button>
            </div>
          </div>
          <div class="form-error" id="formError" role="alert"></div>
          <button class="btn btn-gold btn-submit" type="submit" id="btnSubmit">${invite ? '우리의 2027 궁합 보기' : '내 2027 사주 풀어보기'} <span class="arr">→</span></button>
          <p class="form-foot">${ICO.shield}<span>입력한 정보는 서버로 전송·저장되지 않고 이 브라우저에서만 계산돼요.</span></p>
        </form>
        <div class="bottom-nav">
          <button class="link-btn" id="btnBackHome" type="button">처음으로</button>
        </div>
      </section>`;

    bindForm();
    const f = $('#fName');
    if (f) f.focus({ preventScroll: true });
  }

  function bindForm() {
    const form = $('#sajuForm');
    const nameInput = $('#fName');
    const segGender = $('#segGender');
    const segCal = $('#segCal');
    const yearSel = $('#fYear'), monthSel = $('#fMonth'), daySel = $('#fDay');
    const hourSel = $('#fHour'), minSel = $('#fMin');
    const leapRow = $('#leapRow'), leapChip = $('#leapChip'), leapNote = $('#leapNote');
    const timeRow = $('#timeRow'), unknownChip = $('#unknownChip');
    const errEl = $('#formError');

    const setErr = (msg) => { errEl.textContent = msg || ''; if (msg) errEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

    const markSelect = (sel) => {
      const wrap = sel;
      if (sel.value === '') wrap.classList.add('placeholder'); else wrap.classList.remove('placeholder');
    };

    function updateLeapUI() {
      const lunar = formState.calendar === 'lunar';
      leapRow.style.display = lunar ? '' : 'none';
      if (!lunar) {
        leapChip.setAttribute('aria-pressed', 'false');
        leapChip.disabled = false; leapChip.style.opacity = '';
        leapNote.textContent = '';
        return;
      }
      const y = +yearSel.value, mo = +monthSel.value;
      if (!y) {
        leapChip.disabled = true; leapChip.style.opacity = '0.4';
        leapChip.setAttribute('aria-pressed', 'false');
        leapChip.textContent = '윤달이에요';
        leapNote.textContent = '연도를 고르면 윤달 여부를 확인해 드려요';
        return;
      }
      let inter = 0;
      try { inter = Saju.leapMonthOfLunarYear(y); } catch (e) { inter = 0; }
      if (!inter) {
        leapChip.disabled = true; leapChip.style.opacity = '0.4';
        leapChip.setAttribute('aria-pressed', 'false');
        leapChip.textContent = '윤달이에요';
        leapNote.textContent = `${y}년은 윤달이 없어요`;
        return;
      }
      leapChip.textContent = `윤${inter}월이에요`;
      if (mo && mo !== inter) {
        leapChip.disabled = true; leapChip.style.opacity = '0.4';
        leapChip.setAttribute('aria-pressed', 'false');
        leapNote.textContent = `${y}년 윤달은 ${inter}월이에요`;
      } else {
        leapChip.disabled = false; leapChip.style.opacity = '';
        leapNote.textContent = `${y}년 윤달은 ${inter}월`;
      }
    }

    function updateDayOptions() {
      const y = +yearSel.value, mo = +monthSel.value;
      const cur = +daySel.value || 0;
      let max = 31;
      if (mo) {
        if (formState.calendar === 'solar') {
          max = y ? new Date(y, mo, 0).getDate() : new Date(2024, mo, 0).getDate();
        } else if (y) {
          const leap = leapChip.getAttribute('aria-pressed') === 'true';
          let inter = 0; try { inter = Saju.leapMonthOfLunarYear(y); } catch (e) { inter = 0; }
          if (leap && inter === mo) max = Saju.lunarMonthLength(y, mo, true);
          else max = Saju.lunarMonthLength(y, mo, false);
        } else {
          max = 30;
        }
      }
      if (daySel.dataset.max !== String(max)) {
        daySel.dataset.max = String(max);
        let html = '<option value="">일</option>';
        for (let d = 1; d <= max; d++) html += `<option value="${d}">${d}일</option>`;
        daySel.innerHTML = html;
        if (cur && cur <= max) { daySel.value = String(cur); daySel.classList.remove('placeholder'); }
        else { daySel.value = ''; daySel.classList.add('placeholder'); }
      }
    }

    segGender.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (!b) return;
      formState.gender = b.dataset.value;
      $$('button', segGender).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      setErr('');
    });
    segCal.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (!b) return;
      formState.calendar = b.dataset.value;
      $$('button', segCal).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      updateLeapUI(); updateDayOptions(); setErr('');
    });
    [yearSel, monthSel, daySel, hourSel].forEach(sel => {
      sel.addEventListener('change', () => {
        markSelect(sel);
        if (sel === yearSel || sel === monthSel) { updateLeapUI(); updateDayOptions(); }
        setErr('');
      });
    });
    leapChip.addEventListener('click', () => {
      if (leapChip.disabled) return;
      const on = leapChip.getAttribute('aria-pressed') !== 'true';
      leapChip.setAttribute('aria-pressed', on ? 'true' : 'false');
      updateDayOptions(); setErr('');
    });
    unknownChip.addEventListener('click', () => {
      const on = unknownChip.getAttribute('aria-pressed') !== 'true';
      unknownChip.setAttribute('aria-pressed', on ? 'true' : 'false');
      formState.unknownTime = on;
      if (on) timeRow.classList.add('disabled'); else timeRow.classList.remove('disabled');
      setErr('');
    });
    nameInput.addEventListener('input', () => setErr(''));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput.value.trim().replace(/\s+/g, ' ');
      if (!name) { setErr('이름 또는 닉네임을 적어 주세요.'); nameInput.focus(); return; }
      if (!formState.gender) { setErr('성별을 선택해 주세요.'); return; }
      const y = +yearSel.value, m = +monthSel.value, d = +daySel.value;
      if (!y || !m || !d) { setErr('생년월일을 모두 선택해 주세요.'); return; }

      const calendar = formState.calendar;
      const leap = calendar === 'lunar' && leapChip.getAttribute('aria-pressed') === 'true';
      if (calendar === 'lunar') {
        let inter = 0; try { inter = Saju.leapMonthOfLunarYear(y); } catch (err) { inter = 0; }
        if (leap && inter !== m) { setErr(`${y}년 음력 ${m}월은 윤달이 없어요.`); return; }
        const len = Saju.lunarMonthLength(y, m, leap);
        if (d > len) { setErr(`음력 ${y}년 ${m}월${leap ? ' (윤달)' : ''}은 ${len}일까지예요.`); return; }
      }
      let h = null, mi = null;
      if (!formState.unknownTime) {
        if (hourSel.value === '') { setErr('태어난 시간을 선택하거나 "시간 모름"을 눌러 주세요.'); return; }
        h = +hourSel.value;
        mi = +minSel.value || 0;
      }

      const input = { name, gender: formState.gender, calendar, leap, y, m, d, h, mi };
      try {
        if (state.inviterReport && state.view === 'form-invite') {
          const me = Saju.calcReport(input);
          const comp = Saju.compat(state.inviterReport, me);
          state.report = me;
          state.compat = comp;
          renderCompat(comp);
        } else {
          const rep = Saju.calcReport(input);
          state.report = rep;
          renderResult(rep);
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      } catch (ex) {
        setErr(ex && ex.message ? ex.message : '입력값을 다시 확인해 주세요.');
      }
    });

    const back = $('#btnBackHome');
    if (back) back.addEventListener('click', () => renderLanding());

    updateLeapUI();
    updateDayOptions();
  }

  /* =========================================================
     RESULT (사주 리포트)
     ========================================================= */
  function scoreBandInfo(s) {
    if (s >= 85) return { cls: 'b3', txt: '폭발적' };
    if (s >= 72) return { cls: 'b2', txt: '순항' };
    if (s >= 60) return { cls: 'b1', txt: '무난' };
    return { cls: 'b0', txt: '신중' };
  }

  function secretCardHTML(rep, unlocked) {
    if (unlocked) {
      return `<div class="card secret-card" id="secretCard">
        <div class="card-label">2027 비밀 시크릿 <span class="en">SECRET</span></div>
        <div class="secret-item"><h4>${ICO.eye} 가장 주의할 인간관계</h4><p>${esc(rep.secret.people)}</p></div>
        <div class="secret-item"><h4>${ICO.spark} 숨은 기회</h4><p>${esc(rep.secret.chance)}</p></div>
      </div>`;
    }
    return `<div class="card secret-card" id="secretCard">
      <div class="card-label">2027 비밀 시크릿 <span class="en">SECRET</span></div>
      <div class="secret-locked">
        <div class="secret-blur" aria-hidden="true"><p>${esc(rep.secret.people)}</p><p>${esc(rep.secret.chance)}</p></div>
        <div class="secret-overlay">
          <span class="lock-ico">${ICO.lock}</span>
          <p>친구에게 내 2027 사주를 공유하면<br>숨겨진 시크릿이 열려요.</p>
          <button class="btn btn-gold" id="btnUnlockShare" type="button">${ICO.share} 공유하고 시크릿 열기</button>
        </div>
      </div>
    </div>`;
  }

  function buildChart(months) {
    const W = 340, H = 178;
    const xL = 20, xR = 324, yT = 30, yB = 136;
    const min = 30, max = 100;
    const px = i => xL + (xR - xL) * i / 11;
    const py = s => yB - (Math.max(min, Math.min(max, s)) - min) / (max - min) * (yB - yT);
    const pts = months.map((mo, i) => ({ x: px(i), y: py(mo.score), mo }));
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    const area = `${d} L ${xR} ${yB} L ${xL} ${yB} Z`;
    let grid = '';
    [40, 60, 80, 100].forEach(g => {
      const gy = py(g).toFixed(1);
      grid += `<line x1="${xL}" y1="${gy}" x2="${xR}" y2="${gy}" stroke="rgba(232,203,142,0.10)" stroke-width="1" stroke-dasharray="2 5"/>`;
    });
    let dots = '';
    months.forEach((mo, i) => {
      const p = pts[i];
      const big = mo.isBest || mo.isWorst;
      const fill = mo.isBest ? '#F6E2B6' : mo.isWorst ? '#E2603F' : '#0C142C';
      const stroke = mo.isBest ? '#F6E2B6' : mo.isWorst ? '#E2603F' : 'rgba(232,203,142,0.7)';
      dots += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${big ? 5 : 2.6}" fill="${fill}" stroke="${stroke}" stroke-width="1.4" pointer-events="none"/>`;
    });
    const labelFor = (i, txt, bg, fg) => {
      const p = pts[i];
      const lw = 56, lh = 17;
      const lx = Math.min(Math.max(p.x, xL + lw / 2), xR - lw / 2);
      let ly = p.y - lh - 9;
      if (ly < 2) ly = p.y + 11;
      return `<rect x="${(lx - lw / 2).toFixed(1)}" y="${ly.toFixed(1)}" width="${lw}" height="${lh}" rx="8.5" fill="${bg}" pointer-events="none"/><text x="${lx.toFixed(1)}" y="${(ly + 12.2).toFixed(1)}" text-anchor="middle" font-family="'Pretendard Variable',sans-serif" font-size="9.5" font-weight="700" fill="${fg}" pointer-events="none">${txt}</text>`;
    };
    let xlabels = '';
    months.forEach((mo, i) => {
      xlabels += `<text x="${px(i).toFixed(1)}" y="${H - 14}" text-anchor="middle" font-family="'Outfit','Pretendard Variable',sans-serif" font-size="9.5" font-weight="500" fill="${mo.isBest ? '#F6E2B6' : mo.isWorst ? '#F0B09B' : 'rgba(247,241,227,0.45)'}" pointer-events="none">${mo.m}</text>`;
    });
    const hits = months.map((mo, i) => `<circle class="m-dot" data-m="${mo.m}" cx="${pts[i].x.toFixed(1)}" cy="${pts[i].y.toFixed(1)}" r="13" fill="transparent" style="cursor:pointer"/>`).join('');
    const bIdx = months.findIndex(m => m.isBest), wIdx = months.findIndex(m => m.isWorst);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="2027 월별 운세 흐름 그래프">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8CB8E" stop-opacity="0.34"/><stop offset="1" stop-color="#E8CB8E" stop-opacity="0"/></linearGradient>
        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E2603F"/><stop offset="0.5" stop-color="#E8CB8E"/><stop offset="1" stop-color="#F6E2B6"/></linearGradient>
      </defs>
      ${grid}
      <path d="${area}" fill="url(#areaGrad)" pointer-events="none"/>
      <path d="${d}" fill="none" stroke="url(#lineGrad)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>
      ${dots}
      ${labelFor(bIdx, 'BEST ' + months[bIdx].m + '월', '#F3DDAE', '#1C1508')}
      ${labelFor(wIdx, '조심 ' + months[wIdx].m + '월', '#E2603F', '#FFF6EC')}
      ${xlabels}
      ${hits}
    </svg>`;
  }

  function monthDetailHTML(mo) {
    let txt = mo.line.replace(/^\d+월\([^)]*\)\s*—\s*/, '');
    const tag = mo.isBest ? '최고의 달' : mo.isWorst ? '조심할 달' : '';
    if (mo.isBest) txt = txt.replace(/^2027년 최고의 달!\s*/, '');
    if (mo.isWorst) txt = txt.replace(/^조심할 달\.\s*/, '');
    return `<b>${mo.m}월 · ${mo.pillar}월 · ${mo.score}점${tag ? ' · ' + tag : ''}</b><br>${esc(txt)}`;
  }

  function renderResult(rep) {
    state.view = 'result';
    document.title = `${rep.name}님의 2027 신년 사주 · 2027 신년 사주`;
    const d = rep.dayMaster;
    const pillarDefs = [['년주', rep.pillars.year, ''], ['월주', rep.pillars.month, ''], ['일주', rep.pillars.day, 'day'], ['시주', rep.pillars.hour, '']];
    const pillarsHTML = pillarDefs.map(([pos, p, cls]) => p
      ? `<div class="pillar ${cls}"><div class="pos">${pos}</div><div class="hj">${p.hanja}</div><div class="ko">${p.ko}</div></div>`
      : `<div class="pillar unknown"><div class="pos">${pos}</div><div class="hj">시간 모름</div><div class="ko">—</div></div>`).join('');

    const relChips = [];
    relChips.push(`<span class="mini-chip">2027 십신 · <b>${esc(rep.ten2027)}</b></span>`);
    if (rep.relations2027.branchDay.type !== 'none') relChips.push(`<span class="mini-chip">일지 <b>${rep.relations2027.branchDay.label}</b></span>`);
    if (rep.relations2027.branchYear.type !== 'none') relChips.push(`<span class="mini-chip">연지 <b>${rep.relations2027.branchYear.label}</b></span>`);
    if (rep.relations2027.stemDay.type !== 'none') relChips.push(`<span class="mini-chip">천간 <b>${rep.relations2027.stemDay.label}</b></span>`);
    if (rep.relations2027.stemYear.type !== 'none') relChips.push(`<span class="mini-chip">연간 <b>${rep.relations2027.stemYear.label}</b></span>`);

    const elRows = rep.elements.items.map(el => `
      <div class="el-row" style="--el-color:${el.color}">
        <span class="el-hj">${el.hanja}</span>
        <span class="el-name">${el.key}</span>
        <span class="el-track"><span class="el-fill" data-w="${Math.round(el.pct)}"></span></span>
        <span class="el-pct">${Math.round(el.pct)}%</span>
      </div>`).join('');

    const scoreKeys = ['wealth', 'love', 'achieve', 'health'];
    const scoreHTML = scoreKeys.map(k => {
      const s = rep.scores[k];
      const bi = scoreBandInfo(s.score);
      return `<div class="score-card">
        <div class="score-head"><span class="score-name">${s.label}</span><span class="score-band ${bi.cls}">${bi.txt}</span></div>
        <div class="score-num">${s.score}<small>/100</small></div>
        <div class="score-bar"><i data-w="${s.score}"></i></div>
        <p class="score-text">${esc(s.text)}</p>
      </div>`;
    }).join('');

    const monthChips = rep.months.map(mo => `<button type="button" class="m-chip ${mo.isBest ? 'best' : ''} ${mo.isWorst ? 'worst' : ''}" data-m="${mo.m}" aria-pressed="${mo.m === rep.bestMonth ? 'true' : 'false'}">${mo.m}월</button>`).join('');
    const bestMo = rep.months[rep.bestMonth - 1], worstMo = rep.months[rep.worstMonth - 1];

    view.innerHTML = `
      <section class="result">
        <div class="res-head">
          <div class="eyebrow">2027 신년 사주 리포트</div>
          <h1 class="res-name"><span class="accent">${esc(rep.name)}</span>님의 정미년</h1>
          <p class="res-meta">${rep.calendar === 'lunar' ? `음력 ${esc(rep.lunarText)} · 양력 ${rep.solarText}` : `양력 ${rep.solarText}`} · ${esc(rep.timeText)} · ${esc(rep.zodiac.animal)}띠</p>
          <div class="overall-chip"><span>2027 종합 운세</span><span class="tick"></span><b>${rep.overall}</b><span>점</span></div>
        </div>

        <div class="card spoiler-card reveal">
          <div class="card-label">2027 한 줄 스포일러 <span class="en">SPOILER</span></div>
          <p class="spoiler-text">${esc(rep.spoiler)}</p>
          <div class="kw-row">${rep.keywords.map(k => `<span class="kw">#${esc(k)}</span>`).join('')}</div>
        </div>

        <div class="card reveal" style="--d:60ms">
          <div class="card-label">타고난 나 <span class="en">DAY MASTER</span></div>
          <div class="master-top">
            <div class="master-seal"><span class="han">${d.stemHanja}</span><span class="el">${d.elName} · ${d.pol}</span></div>
            <div>
              <h2 class="master-title">${esc(d.title)}<span class="emo">${d.emoji}</span></h2>
              <div class="master-tag">${esc(d.tag)}</div>
            </div>
          </div>
          <p class="master-desc">${esc(d.desc)}</p>
          <div class="pillars">${pillarsHTML}</div>
          <div class="ten-line">${relChips.join('')}</div>
          <p class="ten-desc">2027 정미년의 하늘 기운은 <b>丁火</b>, 당신에게는 <b>${esc(rep.ten2027)}</b>이에요. ${esc(rep.tenDesc)}</p>
        </div>

        <div class="card reveal" style="--d:80ms">
          <div class="card-label">오행 밸런스 <span class="en">FIVE ELEMENTS</span></div>
          ${elRows}
          <div class="el-summary">
            가장 넘치는 기운은 <b>${esc(rep.elements.dominant)}</b>, 가장 적은 기운은 <b>${esc(rep.elements.lacking)}</b>이에요. 2027년에 당신에게 필요한 기운은 <b>${esc(rep.favorable.list.join(' · '))}</b> 기운이에요.
            <span class="muted">${rep.hasTime ? '천간 4 + 지지 4(지장간 가중치 포함) 기준' : '시간을 몰라 시주를 뺀 3기둥(천간 3 + 지지 3) 기준'}</span>
          </div>
        </div>

        <div class="card reveal" style="--d:100ms">
          <div class="card-label">2027 운세 점수 <span class="en">FORTUNE</span></div>
          <div class="score-grid">${scoreHTML}</div>
        </div>

        <div class="card reveal" style="--d:120ms">
          <div class="card-label">2027 월별 운세 흐름 <span class="en">MONTHLY FLOW</span></div>
          <div class="chart-wrap">${buildChart(rep.months)}</div>
          <div class="chart-legend">
            <span><i class="legend-dot" style="background:#F6E2B6"></i>대박 나는 달</span>
            <span><i class="legend-dot" style="background:#E2603F"></i>조심할 달</span>
            <span><i class="legend-dot" style="background:rgba(247,241,227,.5)"></i>월별 점수</span>
          </div>
          <div class="month-detail" id="monthDetail">${monthDetailHTML(bestMo)}</div>
          <div class="month-chips" role="tablist" aria-label="월별 운세 선택">${monthChips}</div>
          <div class="hl-row">
            <div class="hl-chip"><div><span class="hl-k">대박 나는 달</span><span class="hl-v">${rep.bestMonth}월</span></div><span class="hl-t">${bestMo.pillar}월<br>${bestMo.score}점</span></div>
            <div class="hl-chip worst"><div><span class="hl-k">조심할 달</span><span class="hl-v">${rep.worstMonth}월</span></div><span class="hl-t">${worstMo.pillar}월<br>${worstMo.score}점</span></div>
          </div>
        </div>

        <div class="card reveal" style="--d:140ms">
          <div class="card-label">2027 행운 레시피 <span class="en">LUCKY KIT</span></div>
          <div class="lucky-grid">
            <div class="lucky-cell">
              <div class="lucky-k">LUCKY COLOR</div>
              <div class="lucky-v"><span class="swatch" style="background:${rep.lucky.hex}"></span>${esc(rep.lucky.color)}</div>
              <div class="lucky-item">${esc(rep.lucky.el)} 기운 · ${esc(rep.lucky.hex)}</div>
            </div>
            <div class="lucky-cell">
              <div class="lucky-k">LUCKY NUMBER</div>
              <div class="lucky-v"><span class="num">${rep.lucky.number}</span></div>
              <div class="lucky-item">${esc(rep.lucky.el)}의 수</div>
            </div>
            <div class="lucky-cell">
              <div class="lucky-k">LUCKY DIRECTION</div>
              <div class="lucky-v">${esc(rep.lucky.direction)}</div>
              <div class="lucky-item">산책·자리 잡을 때</div>
            </div>
            <div class="lucky-cell">
              <div class="lucky-k">LUCKY ITEM</div>
              <div class="lucky-v">${esc(rep.lucky.item)}</div>
              <div class="lucky-item">작게 하나면 충분</div>
            </div>
            <div class="lucky-cell wide">
              <div class="lucky-k">개운 액션 · ONE ACTION</div>
              <div class="lucky-v">${ICO.spark}<span>${esc(rep.lucky.action)}</span></div>
            </div>
          </div>
        </div>

        ${secretCardHTML(rep, state.unlocked).replace('class="card secret-card"', 'class="card secret-card reveal" style="--d:160ms"')}

        <div class="card reveal" id="shareCard" style="--d:180ms">
          <div class="card-label">둘이 보는 2027 신년 궁합 <span class="en">CHEMI</span></div>
          <p class="share-desc">내 초대 링크를 보내면, 상대는 자기 정보만 입력하고 바로 <b>우리 둘의 2027 케미</b>를 확인할 수 있어요.</p>
          <div class="link-box">
            <input class="link-input" id="inviteLinkInput" readonly placeholder="초대 링크를 만들면 여기에 표시돼요" aria-label="내 궁합 초대 링크">
            <button class="btn btn-soft" id="btnCopyLink" type="button" aria-label="링크 복사">${ICO.copy}</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-gold" id="btnMakeInvite" type="button">${ICO.link} 내 궁합 초대 링크 만들기</button>
            <button class="btn btn-ghost" id="btnShareInvite" type="button">${ICO.share} 공유하기</button>
          </div>
          <button class="btn btn-ghost story-btn" id="btnStory" type="button">${ICO.download} 스토리 카드 저장하기 <span style="font-family:var(--f-num);opacity:.55;font-size:10.5px;letter-spacing:.06em;margin-left:2px">1080×1920 PNG</span></button>
          <p class="share-note">링크에는 <b>이름·생년월일시</b>가 담겨요. 궁합을 볼 상대에게만 보내 주세요. 스토리 카드는 <b>9:16 인스타 스토리</b> 비율 PNG로 저장돼요.</p>
        </div>

        <div class="bottom-nav">
          <button class="link-btn" id="btnRestart" type="button">다시 하기</button><span class="sep"></span>
          <button class="link-btn" id="btnHome" type="button">처음으로</button>
        </div>
      </section>`;

    bindResultEvents(rep);
    initReveal();
    requestAnimationFrame(() => {
      setTimeout(() => {
        $$('.el-fill').forEach(el => { el.style.width = el.dataset.w + '%'; });
        $$('.score-bar i').forEach(el => { el.style.width = el.dataset.w + '%'; });
      }, 140);
    });
  }

  function bindResultEvents(rep) {
    const linkInput = $('#inviteLinkInput');
    const makeLink = () => baseUrl() + '?c=' + Saju.encodeInvite(rep);

    async function doCopyInvite(btn) {
      const link = makeLink();
      if (linkInput) linkInput.value = link;
      const ok = await copyText(link);
      unlockSecret();
      if (ok) {
        showToast('초대 링크 복사 완료! 시크릿이 열렸어요 ✨');
        if (btn) {
          if (btn.id === 'btnMakeInvite') {
            btn.innerHTML = `${ICO.check} 복사 완료`;
          } else {
            const prev = btn.innerHTML;
            btn.innerHTML = ICO.check;
            setTimeout(() => { if (btn.isConnected) btn.innerHTML = prev; }, 2200);
          }
        }
      } else {
        if (linkInput) { linkInput.focus(); linkInput.select(); }
        showToast('링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
      }
    }

    async function doShareInvite() {
      const link = makeLink();
      if (linkInput) linkInput.value = link;
      if (navigator.share) {
        try {
          await navigator.share({
            title: '2027 신년 사주 · 둘이 보는 궁합',
            text: `${rep.name}님의 2027 신년 사주를 보고, 우리 둘의 궁합도 확인해 봐요!`,
            url: link
          });
          unlockSecret();
          showToast('공유 완료! 시크릿이 열렸어요 ✨');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      const ok = await copyText(link);
      unlockSecret();
      showToast(ok ? '초대 링크를 복사했어요. 친구에게 보내 보세요!' : '링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
    }

    const btnMake = $('#btnMakeInvite');
    if (btnMake) btnMake.addEventListener('click', () => doCopyInvite(btnMake));
    const btnCopy = $('#btnCopyLink');
    if (btnCopy) btnCopy.addEventListener('click', () => doCopyInvite(btnCopy));
    const btnShare = $('#btnShareInvite');
    if (btnShare) btnShare.addEventListener('click', doShareInvite);

    const btnUnlock = $('#btnUnlockShare');
    if (btnUnlock) btnUnlock.addEventListener('click', () => doCopyInvite(null));

    const btnStory = $('#btnStory');
    if (btnStory) btnStory.addEventListener('click', async () => {
      if (btnStory.disabled) return;
      const original = btnStory.innerHTML;
      btnStory.disabled = true;
      btnStory.innerHTML = `${ICO.download} 카드를 만드는 중…`;
      try {
        await SajuCard.saveSingle(rep, { url: SHARE_URL_TEXT });
        showToast('스토리 카드 PNG가 저장됐어요! 스토리에 올려 보세요 📸');
      } catch (e) {
        showToast('카드 저장에 실패했어요. 다시 시도해 주세요.');
      }
      btnStory.disabled = false;
      btnStory.innerHTML = original;
    });

    // 월 선택
    function selectMonth(m) {
      const mo = rep.months[m - 1];
      if (!mo) return;
      const detail = $('#monthDetail');
      if (detail) detail.innerHTML = monthDetailHTML(mo);
      $$('.m-chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.m === String(m) ? 'true' : 'false'));
    }
    const chips = $$('.m-chip');
    chips.forEach(c => c.addEventListener('click', () => selectMonth(+c.dataset.m)));
    $$('.m-dot').forEach(d => d.addEventListener('click', () => selectMonth(+d.dataset.m)));

    const restart = $('#btnRestart');
    if (restart) restart.addEventListener('click', () => { renderForm(); window.scrollTo({ top: 0, behavior: 'auto' }); });
    const home = $('#btnHome');
    if (home) home.addEventListener('click', () => { renderLanding(); window.scrollTo({ top: 0, behavior: 'auto' }); });
  }

  /* =========================================================
     COMPAT
     ========================================================= */
  function renderCompat(comp) {
    state.view = 'compat';
    document.title = `${comp.aName} × ${comp.bName} 2027 궁합 · 2027 신년 사주`;
    const A = comp.A, B = comp.B;
    const R = 74, CIRC = 2 * Math.PI * R;
    const duo = `
      <div class="duo-card">
        <div class="duo-name">${esc(comp.aName)}</div>
        <div class="duo-hj">${A.dayMaster.stemHanja}</div>
        <div class="duo-desc">${A.dayMaster.elName} · ${esc(A.dayMaster.title)}<br>${esc(A.elements.dominant)} ${Math.round(A.elements.pct[A.elements.items.findIndex(x => x.key === A.elements.dominant)])}% · 부족 ${esc(A.elements.lacking)}</div>
      </div>
      <div class="duo-card">
        <div class="duo-name">${esc(comp.bName)}</div>
        <div class="duo-hj">${B.dayMaster.stemHanja}</div>
        <div class="duo-desc">${B.dayMaster.elName} · ${esc(B.dayMaster.title)}<br>${esc(B.elements.dominant)} ${Math.round(B.elements.pct[B.elements.items.findIndex(x => x.key === B.elements.dominant)])}% · 부족 ${esc(B.elements.lacking)}</div>
      </div>`;

    view.innerHTML = `
      <section class="compat">
        <div class="compat-hero">
          <div class="eyebrow">2027 신년 궁합 · 정미년</div>
          <h1 class="compat-names"><span>${esc(comp.aName)}</span><span class="x">×</span><span>${esc(comp.bName)}</span></h1>
          <p class="compat-meta">${esc(comp.aName)}님이 보낸 초대 링크로 열었어요</p>
        </div>

        <div class="card reveal in">
          <div class="score-hero">
            <div class="ring-wrap">
              <svg viewBox="0 0 168 168" aria-hidden="true">
                <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E2B6"/><stop offset="1" stop-color="#E2603F"/></linearGradient></defs>
                <circle class="ring-bg" cx="84" cy="84" r="${R}"/>
                <circle class="ring-fg" id="ringFg" cx="84" cy="84" r="${R}" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${CIRC.toFixed(1)}"/>
              </svg>
              <div class="ring-center"><span class="k">케미 점수</span><span class="v">${comp.score}</span><span class="u">/ 100</span></div>
            </div>
            <h2 class="compat-title">${esc(comp.title)}</h2>
            <p class="compat-tag">${esc(comp.tagline)}</p>
          </div>
          <div class="quote-card">“${esc(comp.oneLine)}”</div>
        </div>

        <div class="duo reveal">${duo}</div>

        <div class="card reveal" style="--d:60ms">
          <div class="card-label">2027 같이 터지는 달 <span class="en">TOGETHER</span></div>
          ${comp.togetherMonths.map(tm => `<div class="month-item">
            <div class="month-big">${tm.m}월<small>${tm.pillar}월</small></div>
            <div class="month-line">${esc(tm.line.replace(/^\d+월\([^)]*\)\s*—\s*/, ''))}</div>
          </div>`).join('')}
        </div>

        <div class="card reveal" style="--d:80ms">
          <div class="card-label">싸움 주의 포인트 <span class="en">WATCH OUT</span></div>
          ${comp.fights.slice(0, 3).map((f, i) => `<div class="fight-item"><span class="fight-no">0${i + 1}</span><p class="fight-txt">${esc(f)}</p></div>`).join('')}
        </div>

        <div class="card reveal" style="--d:100ms">
          <div class="card-label">서로에게 한마디 <span class="en">NOTE</span></div>
          <div class="note-bubble"><div class="note-to">${esc(comp.bName)}에게</div><p class="note-txt">${esc(comp.notes.toB)}</p></div>
          <div class="note-bubble"><div class="note-to">${esc(comp.aName)}에게</div><p class="note-txt">${esc(comp.notes.toA)}</p></div>
        </div>

        <div class="compat-actions reveal" style="--d:120ms">
          <button class="btn btn-gold" id="btnStoryCouple" type="button">${ICO.download} 우리 궁합 스토리 카드 저장하기</button>
          <button class="btn btn-ghost" id="btnMySaju" type="button">내 2027 사주도 보기</button>
        </div>

        <div class="bottom-nav">
          <button class="link-btn" id="btnHome" type="button">처음으로</button>
        </div>
      </section>`;

    initReveal();
    requestAnimationFrame(() => {
      setTimeout(() => {
        const fg = $('#ringFg');
        if (fg) fg.style.strokeDashoffset = String(CIRC * (1 - Math.min(1, comp.score / 100)));
      }, 180);
    });

    const btnStory = $('#btnStoryCouple');
    if (btnStory) btnStory.addEventListener('click', async () => {
      if (btnStory.disabled) return;
      const original = btnStory.innerHTML;
      btnStory.disabled = true;
      btnStory.innerHTML = `${ICO.download} 카드를 만드는 중…`;
      try {
        await SajuCard.saveCouple(comp, { url: SHARE_URL_TEXT });
        showToast('궁합 스토리 카드 PNG가 저장됐어요! 📸');
      } catch (e) {
        showToast('카드 저장에 실패했어요. 다시 시도해 주세요.');
      }
      btnStory.disabled = false;
      btnStory.innerHTML = original;
    });

    const btnMy = $('#btnMySaju');
    if (btnMy) btnMy.addEventListener('click', () => {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      state.inviter = null; state.inviterReport = null; state.compat = null;
      renderForm({ invite: false });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    const home = $('#btnHome');
    if (home) home.addEventListener('click', () => {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      state.inviter = null; state.inviterReport = null; state.compat = null;
      renderLanding();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function boot() {
    const brand = $('#brandHome');
    if (brand) brand.addEventListener('click', () => {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      state.inviter = null; state.inviterReport = null; state.compat = null;
      renderLanding();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    const params = new URLSearchParams(location.search);
    const code = params.get('c');
    if (code) {
      const inv = Saju.decodeInvite(code);
      if (inv) {
        try {
          state.inviter = inv;
          state.inviterReport = Saju.calcReport(inv);
          state.view = 'form-invite';
          renderForm({ invite: true });
          return;
        } catch (e) {
          state.inviter = null; state.inviterReport = null;
        }
      }
      showToast('초대 링크가 올바르지 않아요. 내 사주부터 볼까요?');
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    }
    renderLanding();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
