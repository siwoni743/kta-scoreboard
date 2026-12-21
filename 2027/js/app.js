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
  const GA = (typeof window !== 'undefined' && window.SajuGA) ? window.SajuGA : { track() {} };
  const SYM = (typeof window !== 'undefined' && window.SajuSymbols) ? window.SajuSymbols : { svg: () => '' };
  const MON = (typeof window !== 'undefined' && window.SajuMonetize) ? window.SajuMonetize : {
    affiliateItems: () => [], adfitUnit: () => '', adsenseClient: () => '', hasAds: () => false, mountAdSlot() {}
  };

  const UNLOCK_SAJU_KEY = 'saju2027-reward-saju-v1';
  const UNLOCK_NAME_KEY = 'saju2027-reward-name-v1';
  const PENDING_SAJU_KEY = 'saju2027-pending-saju-v1';
  const PENDING_NAME_KEY = 'saju2027-pending-name-v1';
  const VIA_KEY = 'saju2027-via-v1';
  const SHARE_URL_TEXT = 'unse27.vercel.app';
  const BACKEND = (typeof window !== 'undefined' && window.SajuBackend) ? window.SajuBackend : null;
  const LIVE_LOCK = !!(BACKEND && BACKEND.enabled);

  // 사주 오행 이름을 쉬운 말로 (목→나무 …)
  const EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  const elKo = (k) => EL_KO[k] || k || '';

  const state = {
    view: 'home',
    homeMode: 'saju',
    talismanDraft: null,
    report: null,
    inviter: null,
    inviterReport: null,
    nameInviter: null,
    nameResult: null,
    compat: null,
    unlockedSaju: false,
    unlockedName: false,
    via: ''
  };
  try { state.via = sessionStorage.getItem(VIA_KEY) || ''; } catch (e) { /* ignore */ }
  try { state.unlockedSaju = localStorage.getItem(UNLOCK_SAJU_KEY) === '1'; } catch (e) { /* ignore */ }
  try { state.unlockedName = localStorage.getItem(UNLOCK_NAME_KEY) === '1'; } catch (e) { /* ignore */ }
  // 결과 화면의 '링크 복사' 동작을 보상 카드 버튼에서도 부를 수 있게 연결
  const rewardCtl = { saju: null, name: null };
  // 친구 클릭 대기(진짜 잠금해제) 상태
  const pendingInvite = { saju: null, name: null };
  const inviteRef = { saju: null, name: null };
  const pollTimer = { saju: null, name: null };
  try { pendingInvite.saju = localStorage.getItem(PENDING_SAJU_KEY) || null; } catch (e) { /* ignore */ }
  try { pendingInvite.name = localStorage.getItem(PENDING_NAME_KEY) || null; } catch (e) { /* ignore */ }
  // 활동 기록용 이름: 공백을 빼고 전체 이름(최대 20자)을 그대로 남긴다
  const cleanName = (s) => Array.from(String(s == null ? '' : s).replace(/\s+/g, '')).slice(0, 20).join('');
  const pairName = (a, b) => {
    const x = cleanName(a), y = cleanName(b);
    return x && y ? `${x} ♥ ${y}` : (x || y);
  };
  const talismanLabel = (id) => {
    const list = (typeof SajuCard !== 'undefined' && SajuCard.TALISMAN_KINDS) ? SajuCard.TALISMAN_KINDS : [];
    const hit = list.find((k) => k.id === id);
    return (hit && hit.label) || '행운 부적';
  };
  function bt(event, params) {
    if (!BACKEND) return;
    BACKEND.track(event, Object.assign({ via: getVia() }, params || {}));
  }

  /* ---------- 유입 경로(via): 누구를 통해서 왔는지 세션에 기억 ---------- */
  function saveVia(v) {
    const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!s) return;
    state.via = s;
    try { sessionStorage.setItem(VIA_KEY, s); } catch (e) { /* ignore */ }
  }
  function getVia() { return state.via || ''; }

  function detectExternalVia() {
    const ua = String((typeof navigator !== 'undefined' && navigator.userAgent) || '');
    const ref = String((typeof document !== 'undefined' && document.referrer) || '');
    if (/Instagram/i.test(ua) || /instagram\.com/i.test(ref)) return '인스타그램';
    if (/KAKAOTALK|kakao/i.test(ua) || /kakao\.com/i.test(ref)) return '카카오톡';
    if (/TikTok|musical_ly|BytedanceWebview/i.test(ua)) return '틱톡';
    if (/Threads/i.test(ua) || /threads\.net/i.test(ref)) return '스레드';
    if (/FBAN|FBAV|FB_IAB/i.test(ua) || /facebook\.com/i.test(ref)) return '페이스북';
    if (/NAVER\(inapp/i.test(ua) || /naver\.com/i.test(ref)) return '네이버';
    if (/DaumApps|Daum/i.test(ua)) return '다음';
    if (/Line\//i.test(ua)) return '라인';
    if (/Twitter/i.test(ua) || /t\.co\//i.test(ref)) return 'X';
    if (ref) {
      try {
        const h = new URL(ref).hostname.replace(/^www\./i, '');
        if (h && h !== location.hostname) return h;
      } catch (e) { /* ignore */ }
    }
    return '직접';
  }

  async function initVia(params) {
    const r = params.get('r');
    const nCode = params.get('n');
    const cCode = params.get('c');
    // 1) ?r= 초대 코드 → 초대한 사람 이름
    if (r && /^[A-Za-z0-9]{6,12}$/.test(r) && LIVE_LOCK && BACKEND) {
      try {
        const d = await BACKEND.getInvite(r);
        const who = d && d.nick ? String(d.nick).replace(/\s+/g, ' ').trim() : '';
        if (who) { saveVia(`${who} 초대`); return; }
      } catch (e) { /* 초대 조회 실패 → 링크 속 이름으로 폴백 */ }
    }
    // 2) ?n= / ?c= 링크 속 보낸 사람 이름
    if (nCode && typeof SajuName !== 'undefined') {
      const nm = SajuName.decodeName(nCode);
      if (nm) { saveVia(`${nm} 궁합`); return; }
    }
    if (cCode) {
      const inv = Saju.decodeInvite(cCode);
      if (inv && inv.name) { saveVia(`${inv.name} 궁합`); return; }
    }
    // 3) 같은 세션에서 이미 들어온 경로가 있으면 유지
    if (state.via) return;
    // 4) 외부 유입(인앱 브라우저 UA·referrer)
    saveVia(detectExternalVia());
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad2 = (n) => String(n).padStart(2, '0');

  function baseUrl() {
    return location.origin + location.pathname.replace(/index\.html$/, '');
  }

  function clearInviteUrl() {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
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
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20Z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>'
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

  /* =========================================================
     스토리 카드 공유 (Web Share API) · 사진 앱 저장 모달
     - iOS Safari·Android Chrome: navigator.share({ files })로 OS 공유 시트
     - 카톡 인앱 브라우저·Web Share 미지원/실패: PNG를 꾹 눌러 '사진 앱에 저장' 모달
     ========================================================= */
  const STORY_UA = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const STORY_INAPP = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|NAVER\(inapp|DaumApps|Line\//i.test(STORY_UA);
  let storyModalEl = null;
  let storyModalReturnFocus = null;
  let activeStoryStudio = null;

  function canWebShareFiles(file) {
    if (!file) return false;
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
    try { return !!navigator.canShare({ files: [file] }); } catch (e) { return false; }
  }

  function assetDataUrl(asset) {
    if (asset.dataUrl) return asset.dataUrl;
    try { asset.dataUrl = asset.canvas ? asset.canvas.toDataURL('image/png') : ''; } catch (e) { asset.dataUrl = ''; }
    return asset.dataUrl;
  }

  function getStoryModal() {
    if (storyModalEl) return storyModalEl;
    const el = document.createElement('div');
    el.className = 'story-modal';
    el.id = 'storyModal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '스토리 카드 저장·공유');
    el.innerHTML = `
      <div class="story-modal-panel">
        <p class="story-modal-guide"><b>이미지를 꾹 눌러 '사진 앱에 저장'하세요</b><span>카톡·인스타 바로 공유 가능</span></p>
        <div class="story-modal-imgwrap">
          <img class="story-modal-img" id="storyModalImg" alt="2027 스토리 카드 이미지" draggable="false">
        </div>
        <p class="story-modal-hint">PC에서는 이미지를 우클릭해 저장하거나 '파일로 저장'을 눌러 주세요.</p>
        <div class="story-modal-foot">
          <a class="story-modal-file" id="storyModalFile" href="#" download>${ICO.download}<span>파일로 저장</span></a>
          <button class="btn btn-gold story-modal-close" id="storyModalClose" type="button">닫기</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) closeStoryModal(); });
    $('#storyModalClose', el).addEventListener('click', closeStoryModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('is-open')) closeStoryModal();
    });
    storyModalEl = el;
    return el;
  }

  function openStoryModal(asset) {
    const el = getStoryModal();
    const img = $('#storyModalImg', el);
    const dataUrl = assetDataUrl(asset);
    img.src = dataUrl || asset.blobUrl || '';
    const file = $('#storyModalFile', el);
    file.href = asset.blobUrl || dataUrl || '#';
    file.download = asset.fileName || '2027-story-card.png';
    storyModalReturnFocus = (document.activeElement && document.activeElement !== document.body) ? document.activeElement : null;
    el.classList.add('is-open');
    document.documentElement.classList.add('story-modal-open');
    document.body.classList.add('story-modal-open');
    try { $('#storyModalClose', el).focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  function closeStoryModal() {
    if (!storyModalEl || !storyModalEl.classList.contains('is-open')) return;
    storyModalEl.classList.remove('is-open');
    document.documentElement.classList.remove('story-modal-open');
    document.body.classList.remove('story-modal-open');
    const img = $('#storyModalImg', storyModalEl);
    if (img) img.removeAttribute('src');
    if (storyModalReturnFocus && storyModalReturnFocus.isConnected) {
      try { storyModalReturnFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    storyModalReturnFocus = null;
  }

  function disposeStoryStudio() {
    if (!activeStoryStudio) return;
    try { activeStoryStudio.dispose(); } catch (e) { /* ignore */ }
    activeStoryStudio = null;
  }

  /* 결과 화면 상단에 스크롤해도 항상 보이는 다시하기 바 */
  function resultNavHTML(kind) {
    const cfg = kind === 'name'
      ? { label: '이름 천생연분 결과', action: '다시하기' }
      : kind === 'compat'
        ? { label: '2027 궁합 결과', action: '처음으로' }
        : { label: '2027 신년 사주 결과', action: '다시하기' };
    return `
      <div class="result-nav" id="resultNav">
        <button class="result-nav-btn" id="btnResultRestart" type="button" aria-label="${cfg.action}">${ICO.back}<span>${cfg.action}</span></button>
        <span class="result-nav-label">${cfg.label}</span>
      </div>`;
  }

  function storyStudioHTML(kind) {
    const alt = kind === 'couple' ? '우리 궁합 스토리 카드 미리보기'
      : kind === 'name' ? '이름 천생연분 스토리 카드 미리보기'
      : '2027 신년 사주 스토리 카드 미리보기';
    return `
      <div class="card story-studio reveal" id="storyStudio">
        <div class="card-label">스토리 카드 <span class="en">STORY CARD</span></div>
        <div class="story-studio-body">
          <div class="story-preview" id="storyPreview">
            <span class="story-preview-ph">카드 만드는 중…</span>
            <img id="storyPreviewImg" alt="${alt}" draggable="false">
          </div>
          <div class="story-studio-side">
            <p class="story-studio-desc">인스타 스토리·카톡으로 <b>바로 공유</b>하거나 <b>사진 앱</b>에 저장하세요.</p>
            <button class="btn btn-gold story-studio-btn" id="btnStoryShare" type="button">${ICO.share}<span>인스타·카톡 공유하기</span></button>
            <button class="btn btn-soft story-studio-btn" id="btnStoryView" type="button">${ICO.eye}<span>사진첩용 이미지 크게 보기</span></button>
          </div>
        </div>
        <p class="story-studio-note">${ICO.shield}<span><b>9:16 인스타 스토리</b> 비율 PNG예요. 버튼을 누르면 공유 창이 열려 <b>사진 앱에 저장</b>·<b>인스타·카톡</b>으로 바로 보낼 수 있어요.</span></p>
      </div>`;
  }

  function mountStoryStudio(opts) {
    disposeStoryStudio();

    const root = $('#storyStudio');
    const preview = $('#storyPreview');
    const previewImg = $('#storyPreviewImg');
    const btnShare = $('#btnStoryShare');
    const btnView = $('#btnStoryView');

    let asset = null;
    let pending = null;
    let disposed = false;
    let previewWanted = false;
    let sharingNow = false;

    function ensure() {
      if (asset) return Promise.resolve(asset);
      if (!pending) {
        pending = Promise.resolve().then(() => opts.build()).then((a) => {
          if (disposed) { try { URL.revokeObjectURL(a.blobUrl); } catch (e) { /* ignore */ } }
          asset = a;
          return a;
        }).catch((err) => { pending = null; throw err; });
      }
      return pending;
    }

    function renderPreview(a) {
      if (disposed || !preview || !previewImg || !preview.isConnected) return;
      previewImg.src = a.blobUrl || assetDataUrl(a);
      preview.classList.add('is-ready');
    }

    function wantPreview() {
      if (previewWanted || disposed) return;
      previewWanted = true;
      ensure().then(renderPreview).catch(() => {
        if (!preview || !preview.isConnected) return;
        preview.classList.add('is-failed');
        const ph = preview.querySelector('.story-preview-ph');
        if (ph) ph.textContent = '미리보기를 만들지 못했어요';
      });
    }

    function markSaved() {
      try { if (opts.onSaved) opts.onSaved(); } catch (e) { /* ignore */ }
    }

    function showModal(a) {
      openStoryModal(a);
      markSaved();
    }

    /* 자산이 준비돼 있으면 클릭 핸들러 안에서 곧바로 navigator.share를 호출한다 (iOS Safari 사용자 제스처 유지) */
    async function shareReady(a) {
      if (!STORY_INAPP && canWebShareFiles(a.file)) {
        sharingNow = true;
        try {
          await navigator.share({
            files: [a.file],
            title: opts.shareTitle || '2027 스토리 카드',
            text: opts.shareText || '2027 신년 사주 · 이름 천생연분 스토리 카드'
          });
          markSaved();
          showToast(opts.shareToast || '공유 완료! 사진 앱·인스타·카톡에 바로 올려 보세요 📸');
          return 'shared';
        } catch (err) {
          if (err && err.name === 'AbortError') return 'cancelled';
          /* 취소가 아닌 오류(특히 인앱 브라우저·제스처 만료) → 꾹 눌러 저장 모달로 폴백 */
        } finally {
          sharingNow = false;
        }
      }
      showModal(a);
      return 'modal';
    }

    function share(btn) {
      if ((btn && btn.disabled) || sharingNow) return Promise.resolve('busy');
      const orig = btn ? btn.innerHTML : '';
      const setBusy = (on) => {
        if (!btn) return;
        btn.disabled = on;
        btn.innerHTML = on ? `${ICO.download} 카드를 만드는 중…` : orig;
      };
      if (asset) return shareReady(asset);
      setBusy(true);
      return ensure().then((a) => {
        setBusy(false);
        return shareReady(a);
      }).catch(() => {
        setBusy(false);
        showToast('카드를 만들지 못했어요. 다시 시도해 주세요.');
        return 'error';
      });
    }

    function showLarge(btn) {
      if (btn && btn.disabled) return Promise.resolve('busy');
      if (asset) { showModal(asset); return Promise.resolve('modal'); }
      const orig = btn ? btn.innerHTML : '';
      const setBusy = (on) => {
        if (!btn) return;
        btn.disabled = on;
        btn.innerHTML = on ? `${ICO.eye} 카드를 만드는 중…` : orig;
      };
      setBusy(true);
      return ensure().then((a) => {
        setBusy(false);
        showModal(a);
        return 'modal';
      }).catch(() => {
        setBusy(false);
        showToast('카드를 만들지 못했어요. 다시 시도해 주세요.');
        return 'error';
      });
    }

    function dispose() {
      disposed = true;
      if (asset) { try { URL.revokeObjectURL(asset.blobUrl); } catch (e) { /* ignore */ } }
      asset = null;
      pending = null;
      closeStoryModal();
    }

    if (btnShare) btnShare.addEventListener('click', () => { share(btnShare); });
    if (btnView) btnView.addEventListener('click', () => { showLarge(btnView); });

    /* 결과 화면이 그려진 직후 미리보기(카드 자산)를 한 번만 만들어 둔다.
       - 스크롤 전에 미리 만들어 둬야 iOS Safari에서 공유 버튼 탭(사용자 제스처) 안에서
         곧바로 navigator.share({ files })를 호출할 수 있다. */
    if (root && preview) setTimeout(wantPreview, 300);

    const flow = { share, showLarge, ensure, dispose };
    activeStoryStudio = flow;
    return flow;
  }

  /* =========================================================
     ✨ 나만의 2027 행운 부적 꾸미기 (실시간 Canvas · 공유/모달)
     ========================================================= */
  let activeTalisman = null;

  function disposeTalismanStudio() {
    if (!activeTalisman) return;
    try { activeTalisman.dispose(); } catch (e) { /* ignore */ }
    activeTalisman = null;
  }

  function talismanStudioHTML(d) {
    d = d || {};
    const isHome = d.variant === 'home';
    const selKind = d.kind || 'luck';
    const selChar = d.char || 'mint';
    const kinds = (typeof SajuCard !== 'undefined' && SajuCard.TALISMAN_KINDS) ? SajuCard.TALISMAN_KINDS : [];
    const chars = (typeof SajuCard !== 'undefined' && SajuCard.TALISMAN_CHARS) ? SajuCard.TALISMAN_CHARS : [];
    const KIND_EMOJI = { luck: '🍀', love: '💗', money: '💰', pass: '🎓', health: '🌿' };
    const CHAR_EMOJI = { mint: '🐶', pink: '🐑', lemon: '🐱', lavender: '🐰' };
    const kindHTML = kinds.map((k) => {
      const on = k.id === selKind;
      return `
      <button type="button" class="tal-kind ${on ? 'is-on' : ''}" data-kind="${esc(k.id)}" aria-pressed="${on}">
        <span class="tk-emo" aria-hidden="true">${KIND_EMOJI[k.id] || '✨'}</span><span>${esc(k.label)}</span>
      </button>`;
    }).join('');
    const charHTML = chars.map((c) => {
      const on = c.id === selChar;
      return `
      <button type="button" class="tal-theme ${on ? 'is-on' : ''}" data-char="${esc(c.id)}" aria-pressed="${on}">
        <span class="tal-swatch" style="background:linear-gradient(150deg, ${c.card[0]}, ${c.card[1]})"><span class="tal-emo" aria-hidden="true">${CHAR_EMOJI[c.id] || '✨'}</span></span>
        <span class="tal-theme-tx"><b>${esc(c.label)}</b><small>${esc(c.sub)}</small></span>
      </button>`;
    }).join('');
    const shareLabel = isHome ? '인스타·카톡 공유하기' : '부적 공유하기';
    const viewLabel = isHome ? '사진첩용 이미지 크게 보기' : '사진첩용 크게 보기';
    const namePh = isHome ? '이름 (비워도 OK)' : '이름';
    return `
      <div class="card talisman-studio reveal${isHome ? ' is-home' : ''}" id="talismanStudio">
        <div class="card-label"><span class="tal-title-spark" aria-hidden="true">✨</span> 나만의 2027 행운 부적 꾸미기 <span class="en">LUCKY AMULET</span></div>
        <div class="talisman-body">
          <div class="talisman-preview-wrap">
            <div class="talisman-preview" id="talismanPreview">
              <canvas id="talismanCanvas" width="1080" height="1920" role="img" aria-label="2027 나만의 행운 부적 미리보기"></canvas>
              <span class="tal-preview-ph" id="talPreviewPh">부적 그리는 중…</span>
            </div>
          </div>
          <div class="tal-group">
            <div class="tal-group-k">부적 종류</div>
            <div class="tal-kinds" role="group" aria-label="부적 종류 선택">${kindHTML}</div>
          </div>
          <div class="tal-group">
            <div class="tal-group-k">캐릭터 &amp; 파스텔 컬러</div>
            <div class="tal-themes" role="group" aria-label="캐릭터와 파스텔 컬러 선택">${charHTML}</div>
          </div>
          <div class="tal-fields">
            <label class="tal-field">
              <span class="tal-field-k">내 이름</span>
              <input class="tal-input" id="talName" type="text" maxlength="12" value="${esc(d.name || '')}" placeholder="${namePh}" autocomplete="off" enterkeyhint="done">
            </label>
            <label class="tal-field">
              <span class="tal-field-k">한 줄 소원</span>
              <input class="tal-input" id="talWish" type="text" maxlength="36" value="${esc(d.wish || '')}" placeholder="2027년 행운이 가득하길" autocomplete="off" enterkeyhint="done">
            </label>
          </div>
          <div class="tal-actions">
            <button class="btn btn-gold tal-btn" id="talShare" type="button">${ICO.share}<span>${shareLabel}</span></button>
            <button class="btn btn-soft tal-btn" id="talView" type="button">${ICO.eye}<span>${viewLabel}</span></button>
          </div>
        </div>
        <p class="story-studio-note">${ICO.shield}<span>종류·캐릭터·이름·소원을 바꾸면 <b>9:16 부적포카</b>가 바로 바뀌어요. 폰 뒤에 끼우거나 <b>인스타 스토리</b>로 바로 써 보세요.</span></p>
      </div>`;
  }

  function mountTalismanStudio(opts) {
    disposeTalismanStudio();
    opts = opts || {};
    const root = $('#talismanStudio');
    if (!root || typeof SajuCard === 'undefined' || typeof SajuCard.drawTalisman !== 'function') return null;

    const canvas = $('#talismanCanvas', root);
    const preview = $('#talismanPreview', root);
    const ph = $('#talPreviewPh', root);
    const btnShare = $('#talShare', root);
    const btnView = $('#talView', root);
    const inputName = $('#talName', root);
    const inputWish = $('#talWish', root);

    const cur = { kind: opts.kind || 'luck', char: opts.char || 'mint', name: (opts.name || '').trim(), wish: (opts.wish || '').trim() };
    let charTouched = false;
    let disposed = false;
    let seq = 0;
    let timer = null;
    let asset = null;
    let assetSeq = -1;
    let building = null;
    let buildingSeq = -1;
    let sharingNow = false;
    let pendingPaint = false;

    function currentOpts() {
      return {
        kind: cur.kind,
        char: cur.char,
        name: inputName ? inputName.value.trim() : cur.name,
        wish: inputWish ? inputWish.value.trim() : cur.wish
      };
    }

    function selectChar(id) {
      cur.char = id || 'mint';
      $$('.tal-theme', root).forEach((x) => {
        const on = x.dataset.char === cur.char;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function revokeAsset() {
      if (asset) { try { URL.revokeObjectURL(asset.blobUrl); } catch (e) { /* ignore */ } }
      asset = null; assetSeq = -1;
    }

    function buildAsset(mySeq) {
      if (asset && assetSeq === mySeq) return Promise.resolve(asset);
      if (building && buildingSeq === mySeq) return building;
      buildingSeq = mySeq;
      building = SajuCard.makeTalisman(currentOpts()).then((a) => {
        if (disposed || mySeq !== seq) {
          try { URL.revokeObjectURL(a.blobUrl); } catch (e) { /* ignore */ }
          return null;
        }
        revokeAsset();
        asset = a; assetSeq = mySeq;
        return a;
      }).catch(() => null).then((a) => {
        if (buildingSeq === mySeq) { building = null; buildingSeq = -1; }
        return a;
      });
      return building;
    }

    function paint() {
      if (disposed) return Promise.resolve();
      if (pendingPaint) return Promise.resolve();
      const mySeq = seq;
      pendingPaint = true;
      return SajuCard.drawTalisman(canvas, currentOpts()).then(() => {
        pendingPaint = false;
        if (disposed) return null;
        if (mySeq !== seq) return paint();
        if (preview) preview.classList.add('is-ready');
        if (ph) ph.textContent = '부적 그리는 중…';
        return buildAsset(mySeq);
      }).catch(() => { pendingPaint = false; });
    }

    function emitChange() {
      if (!opts.onChange) return;
      try {
        opts.onChange({
          kind: cur.kind,
          char: cur.char,
          name: inputName ? inputName.value : cur.name,
          wish: inputWish ? inputWish.value : cur.wish
        });
      } catch (e) { /* ignore */ }
    }

    function refresh(delay) {
      if (disposed) return;
      emitChange();
      clearTimeout(timer);
      const mySeq = ++seq;
      if (delay > 0) {
        timer = setTimeout(() => { if (!disposed && mySeq === seq) paint(); }, delay);
      } else {
        paint();
      }
    }

    async function ensureAsset() {
      if (asset && assetSeq === seq) return asset;
      for (let i = 0; i < 4; i++) {
        const mySeq = seq;
        if (asset && assetSeq === mySeq) return asset;
        let a = null;
        if (building && buildingSeq === mySeq) a = await building;
        else a = await buildAsset(mySeq);
        if (asset && assetSeq === seq) return asset;
        if (a && mySeq === seq) return a;
      }
      return asset;
    }

    function markSaved() {
      try { if (opts.onSaved) opts.onSaved(currentOpts()); } catch (e) { /* ignore */ }
    }

    async function shareReady(a) {
      if (!STORY_INAPP && canWebShareFiles(a.file)) {
        sharingNow = true;
        try {
          await navigator.share({
            files: [a.file],
            title: opts.shareTitle || '2027 나만의 행운 부적',
            text: opts.shareText || '2027 정미년 나만의 행운 부적 — 재미로 보는 신년 운세'
          });
          markSaved();
          showToast(opts.shareToast || '부적 공유 완료! 사진 앱·인스타·카톡에 바로 올려 보세요 🔮');
          return 'shared';
        } catch (err) {
          if (err && err.name === 'AbortError') return 'cancelled';
        } finally {
          sharingNow = false;
        }
      }
      openStoryModal(a);
      markSaved();
      return 'modal';
    }

    function busyLabel(btn, on, label) {
      if (!btn) return;
      if (on) {
        if (!btn.dataset.orig) btn.dataset.orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = label;
      } else {
        btn.disabled = false;
        if (btn.dataset.orig) { btn.innerHTML = btn.dataset.orig; delete btn.dataset.orig; }
      }
    }

    function share(btn) {
      if ((btn && btn.disabled) || sharingNow) return Promise.resolve('busy');
      busyLabel(btn, true, `${ICO.spark} 부적 준비 중…`);
      return ensureAsset().then((a) => {
        busyLabel(btn, false);
        if (!a) { showToast('부적을 만들지 못했어요. 다시 시도해 주세요.'); return 'error'; }
        return shareReady(a);
      }).catch(() => {
        busyLabel(btn, false);
        showToast('부적을 만들지 못했어요. 다시 시도해 주세요.');
        return 'error';
      });
    }

    function showLarge(btn) {
      if (btn && btn.disabled) return Promise.resolve('busy');
      if (asset && assetSeq === seq) { openStoryModal(asset); markSaved(); return Promise.resolve('modal'); }
      busyLabel(btn, true, `${ICO.eye} 부적 준비 중…`);
      return ensureAsset().then((a) => {
        busyLabel(btn, false);
        if (!a) { showToast('부적을 만들지 못했어요. 다시 시도해 주세요.'); return 'error'; }
        openStoryModal(a);
        markSaved();
        return 'modal';
      }).catch(() => {
        busyLabel(btn, false);
        showToast('부적을 만들지 못했어요. 다시 시도해 주세요.');
        return 'error';
      });
    }

    $$('.tal-kind', root).forEach((b) => b.addEventListener('click', () => {
      cur.kind = b.dataset.kind || 'luck';
      $$('.tal-kind', root).forEach((x) => {
        const on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      // 캐릭터를 직접 고르지 않았다면 부적 종류에 어울리는 캐릭터로 자동 추천
      if (!charTouched) {
        const kinds = SajuCard.TALISMAN_KINDS || [];
        let rec = 'mint';
        for (let i = 0; i < kinds.length; i++) if (kinds[i].id === cur.kind) rec = kinds[i].rec || 'mint';
        selectChar(rec);
      }
      refresh(0);
    }));
    $$('.tal-theme', root).forEach((b) => b.addEventListener('click', () => {
      charTouched = true;
      selectChar(b.dataset.char || 'mint');
      refresh(0);
    }));
    if (inputName) inputName.addEventListener('input', () => refresh(140));
    if (inputWish) inputWish.addEventListener('input', () => refresh(140));
    if (btnShare) btnShare.addEventListener('click', () => { share(btnShare); });
    if (btnView) btnView.addEventListener('click', () => { showLarge(btnView); });

    function dispose() {
      disposed = true;
      clearTimeout(timer);
      revokeAsset();
      building = null; buildingSeq = -1;
    }

    refresh(0);
    const flow = { share, showLarge, ensureAsset, dispose };
    activeTalisman = flow;
    return flow;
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

  /* ---------- clipboard ---------- */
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

  function unlockSecret() { /* legacy no-op */ }

  /* ---------- 공유 보상 잠금 해제 ---------- */
  function celebrateReward(el) {
    if (!el) return;
    const colors = ['#F6E2B6', '#E8CB8E', '#E2603F', '#FAEAC6', '#72B08F', '#7595DA'];
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('i');
      s.className = 'confetti';
      s.style.setProperty('--x', (6 + Math.random() * 88).toFixed(1) + '%');
      s.style.setProperty('--dx', ((Math.random() * 2 - 1) * 70).toFixed(0) + 'px');
      s.style.setProperty('--dy', (70 + Math.random() * 190).toFixed(0) + 'px');
      s.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      s.style.setProperty('--c', colors[i % colors.length]);
      s.style.setProperty('--d', (Math.random() * 0.16).toFixed(2) + 's');
      el.appendChild(s);
    }
    setTimeout(() => { el.querySelectorAll('.confetti').forEach(n => n.remove()); }, 1500);
  }

  function clearPending(kind) {
    pendingInvite[kind] = null;
    stopPolling(kind);
    try { localStorage.removeItem(kind === 'name' ? PENDING_NAME_KEY : PENDING_SAJU_KEY); } catch (e) { /* ignore */ }
  }

  function setPending(kind, r) {
    pendingInvite[kind] = r;
    inviteRef[kind] = r;
    try { localStorage.setItem(kind === 'name' ? PENDING_NAME_KEY : PENDING_SAJU_KEY, r); } catch (e) { /* ignore */ }
  }

  function rewardStateFor(kind) {
    if (kind === 'name' ? state.unlockedName : state.unlockedSaju) return 'unlocked';
    if (LIVE_LOCK && pendingInvite[kind]) return 'pending';
    return 'locked';
  }

  function rewardDataFor(kind) {
    return kind === 'name' ? state.nameResult : state.report;
  }

  function updateRewardWait(kind, clicks) {
    const card = $('#rewardCard');
    if (!card || card.dataset.kind !== kind) return;
    const n = Math.max(0, Math.min(1, Number(clicks) || 0));
    const tag = $('#rewardWaitTag');
    if (tag) tag.textContent = '현재 대기 중 · ' + n + '/1명';
    const fill = $('#rewardWaitFill');
    if (fill) fill.style.width = (n * 100) + '%';
  }

  function rerenderRewardCard(kind, opts) {
    const el = $('#rewardCard');
    const data = rewardDataFor(kind);
    if (!el || el.dataset.kind !== kind || !data) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = rewardCardHTML(kind, data, rewardStateFor(kind));
    const fresh = tmp.firstElementChild;
    if (opts && opts.celebrate) fresh.classList.add('unlocking');
    el.replaceWith(fresh);
    if (opts && opts.celebrate) celebrateReward(fresh);
    bindRewardButton(kind);
    initReveal();
  }

  async function ensureInviteRef(kind, ownerName) {
    if (!LIVE_LOCK) return null;
    if (inviteRef[kind]) return inviteRef[kind];
    try {
      const d = await BACKEND.createInvite({ mode: kind, ownerName, via: getVia() });
      if (d && d.ok && d.r) { inviteRef[kind] = d.r; return d.r; }
    } catch (e) { /* 백엔드 장애 → 기존 즉시 해제 동작으로 폴백 */ }
    return null;
  }

  async function checkPending(kind, manual) {
    const r = pendingInvite[kind];
    if (!r || !LIVE_LOCK) return false;
    try {
      const d = await BACKEND.getInvite(r);
      if (d && d.unlocked) {
        unlockReward(kind, { fromFriend: true });
        showToast('친구가 링크를 열었어요! 비밀 보상이 열렸어요 🎉');
        return true;
      }
      updateRewardWait(kind, d && d.clicks);
      if (manual) showToast('아직 친구가 링크를 열지 않았어요 · 현재 대기 중 (' + ((d && d.clicks) || 0) + '/1명)');
      return false;
    } catch (e) {
      if (e && e.status === 404) {
        // 만료되었거나 없는 초대 코드 → 대기 상태 해제
        clearPending(kind);
        inviteRef[kind] = null;
        rerenderRewardCard(kind);
        if (manual) showToast('초대 링크가 만료됐어요. 링크를 다시 만들어 보내 주세요.');
        return false;
      }
      if (manual) showToast('지금 확인이 안 돼요. 잠시 뒤 다시 시도해 주세요.');
      return false;
    }
  }

  function startPolling(kind) {
    if (!LIVE_LOCK || pollTimer[kind]) return;
    pollTimer[kind] = setInterval(() => {
      if (rewardStateFor(kind) !== 'pending') { stopPolling(kind); return; }
      checkPending(kind, false);
    }, 5000);
    checkPending(kind, false);
  }

  function stopPolling(kind) {
    if (pollTimer[kind]) { clearInterval(pollTimer[kind]); pollTimer[kind] = null; }
  }

  function unlockReward(kind) {
    const already = kind === 'name' ? state.unlockedName : state.unlockedSaju;
    clearPending(kind);
    if (already) return;
    if (kind === 'name') state.unlockedName = true; else state.unlockedSaju = true;
    try { localStorage.setItem(kind === 'name' ? UNLOCK_NAME_KEY : UNLOCK_SAJU_KEY, '1'); } catch (e) { /* ignore */ }
    const el = $('#rewardCard');
    const data = rewardDataFor(kind);
    if (el && el.dataset.kind === kind && data) {
      const tmp = document.createElement('div');
      tmp.innerHTML = rewardCardHTML(kind, data, 'unlocked');
      const fresh = tmp.firstElementChild;
      fresh.classList.add('unlocking');
      el.replaceWith(fresh);
      celebrateReward(fresh);
      bindRewardButton(kind);
    }
    const msg = '잠금 해제 완료! 비밀 보상이 열렸어요 ✨';
    srLive.textContent = msg;
  }

  function bindRewardButton(kind) {
    const ctl = rewardCtl[kind];
    const btnUnlock = $('#btnRewardUnlock');
    if (btnUnlock && ctl) btnUnlock.addEventListener('click', () => ctl.copy(btnUnlock, 'reward'));
    const btnAgain = $('#btnRewardShare');
    if (btnAgain && ctl) btnAgain.addEventListener('click', () => ctl.copy(btnAgain, 'share_again'));
    const btnCheck = $('#btnRewardCheck');
    if (btnCheck && ctl) btnCheck.addEventListener('click', () => ctl.check(btnCheck));
    if (LIVE_LOCK && rewardStateFor(kind) === 'pending') startPolling(kind);
  }

  function rewardItemsFor(kind, data) {
    if (kind === 'name') {
      const r = (data && data.reward) || {};
      return [
        { ico: '💘', title: '이 사람이 나한테 끌리는 포인트', lead: r.attractionTitle || '', body: r.attraction || '' },
        { ico: '🤝', title: '2027년 둘이 더 친해지는 공략 팁', lead: r.tipTitle || '', body: r.tip || '' }
      ];
    }
    const r = (data && data.reward) || {};
    return [
      { ico: '🙅', title: '2027년 내가 피해야 할 사람 유형', lead: r.avoidType || '', body: r.avoidDesc || '' },
      { ico: '💰', title: '뜻밖의 돈·기회가 들어오는 진짜 타이밍', lead: r.chanceTitle || '', body: r.chanceDesc || '' },
      { ico: '🍀', title: '내년 행운 부적 한 줄', lead: '“' + (r.talisman || '') + '”', body: r.talismanSub || '' }
    ];
  }

  function rewardCardHTML(kind, data, rewardState) {
    const unlocked = rewardState === 'unlocked';
    const pending = rewardState === 'pending';
    const items = rewardItemsFor(kind, data);
    const count = kind === 'name' ? '2가지' : '3가지';
    const sub = kind === 'name'
      ? (unlocked
        ? `${esc(data.aName)} × ${esc(data.bName)}, 둘만 아는 비밀 보상이에요.`
        : pending
          ? '친구가 이 링크를 1번만 누르면 비밀 보상이 열려요!'
          : '내 이름이 담긴 링크를 복사해서 보내면, 숨겨 둔 비밀 2가지가 바로 열려요.')
      : (unlocked
        ? `${esc(data.name)}님만을 위한 2027 비밀 보상이에요.`
        : pending
          ? '친구가 이 링크를 1번만 누르면 비밀 보상이 열려요!'
          : '내 궁합 초대 링크를 복사해서 보내면, 숨겨 둔 비밀 3가지가 바로 열려요.');
    const itemsHTML = items.map((it, i) => {
      const lead = it.lead ? `<b>${esc(it.lead)}</b> ` : '';
      if (unlocked) {
        return `<li class="reward-item unlocked" style="--i:${i}">
          <span class="ri-ico">${it.ico}</span>
          <div class="ri-main">
            <div class="ri-title">${it.title}</div>
            <div class="ri-body">${lead}${esc(it.body)}</div>
          </div>
          <span class="ri-check" aria-hidden="true">${ICO.check}</span>
        </li>`;
      }
      return `<li class="reward-item locked">
        <span class="ri-ico">${it.ico}</span>
        <div class="ri-main">
          <div class="ri-title">${it.title}</div>
          <div class="ri-body blur" aria-hidden="true">${lead}${esc(it.body)}</div>
        </div>
        <span class="ri-lock" aria-hidden="true">${ICO.lock}</span>
      </li>`;
    }).join('');
    const safeNote = kind === 'name'
      ? '버튼 한 번이면 링크 복사 + 잠금 해제! 상대에게는 내 이름만 보여요.'
      : '버튼 한 번이면 링크 복사 + 잠금 해제! 상대에게는 내 생일 숫자가 보이지 않아요.';
    const badgeLock = pending
      ? '<span class="reward-badge-wait">⏳ 친구 클릭을 기다리는 중…</span>'
      : '<span class="reward-badge-lock">🔒 친구한테 링크 보내면 바로 열려요!</span>';
    const waitHTML = pending ? `
        <div class="reward-wait" id="rewardWait" role="status">
          <div class="reward-wait-top">
            <span class="reward-wait-dot" aria-hidden="true"></span>
            <b id="rewardWaitTag">현재 대기 중 · 0/1명</b>
          </div>
          <div class="reward-wait-bar" aria-hidden="true"><i id="rewardWaitFill"></i></div>
          <p class="reward-wait-note">링크를 받은 친구가 열면 자동으로 열려요 · 5초마다 확인 중</p>
        </div>` : '';
    const btn = unlocked
      ? `<button class="btn btn-soft reward-btn-again" id="btnRewardShare" type="button">${ICO.link}<span>친구한테 링크 다시 복사하기</span></button>`
      : pending
        ? `<button class="btn btn-gold reward-btn" id="btnRewardCheck" type="button">${ICO.check}<span>확인하기</span></button>
           <button class="btn btn-soft reward-btn-again" id="btnRewardShare" type="button">${ICO.link}<span>링크 다시 복사하기</span></button>
           <p class="reward-note">${ICO.shield}<span>친구가 이 링크를 열면 이 화면이 저절로 열려요. 새로고침해도 대기 상태가 유지돼요.</span></p>`
        : `<button class="btn btn-gold reward-btn" id="btnRewardUnlock" type="button">${ICO.link}<span>링크 복사하고 비밀 운세 바로 열기</span></button>
           <p class="reward-note">${ICO.shield}<span>${safeNote}</span></p>`;
    const title = unlocked
      ? '🎉 비밀 보상 ' + count + '가 열렸어요!'
      : pending
        ? '🔒 비밀 보상 ' + count + ' — 아직 잠겨 있어요'
        : '🎁 2027 비밀 보상 ' + count;
    return `<div class="card reward-card ${rewardState}" id="rewardCard" data-kind="${kind}" role="region" aria-label="공유 보상">
      <div class="reward-glow" aria-hidden="true"></div>
      <div class="reward-head">
        ${badgeLock}
        <span class="reward-badge-done">${ICO.check}<span>잠금 해제 완료!</span></span>
      </div>
      <h3 class="reward-title">${title}</h3>
      <p class="reward-sub">${sub}</p>
      ${waitHTML}
      <ul class="reward-list">${itemsHTML}</ul>
      ${btn}
    </div>`;
  }

  /* ---------- 광고 슬롯 ---------- */
  function mountAdSlot() {
    const el = $('#adSlot');
    if (!el) return;
    if (!MON.hasAds()) { el.hidden = true; el.innerHTML = ''; return; }
    MON.mountAdSlot(el);
    bt('ad_impression', {});
  }

  /* ---------- 제휴(개운 아이템) 버튼 ---------- */
  function luckyShopHTML() {
    const items = MON.affiliateItems();
    if (!items.length) return '';
    const first = items[0];
    const more = items.length > 1
      ? `<div class="lucky-shop-more">${items.slice(1, 4).map(it => `<a href="${esc(it.url)}" target="_blank" rel="noopener sponsored" data-aff-item="${esc(it.label)}">${esc(it.label)} <span aria-hidden="true">→</span></a>`).join('')}</div>`
      : '';
    return `<div class="lucky-shop">
      <a class="btn btn-gold lucky-shop-btn" id="btnAffiliate" href="${esc(first.url)}" target="_blank" rel="noopener sponsored" data-aff-item="${esc(first.label)}">✨ 2027 개운 아이템 보러가기 <span class="arr">→</span></a>
      ${first.note ? `<p class="lucky-shop-note">${esc(first.note)}</p>` : ''}
      ${more}
      <p class="lucky-shop-disc">제휴 링크예요. 이 링크로 구매하면 작은 수수료가 붙어요.</p>
    </div>`;
  }

  function bindAffiliateEvents() {
    $$('[data-aff-item]').forEach(a => a.addEventListener('click', () => {
      GA.track('affiliate_click', { item: a.dataset.affItem || '' });
      bt('affiliate_click', { mode: 'saju' });
    }));
  }

  /* =========================================================
     HOME (랜딩 + 3초 입력 폼 통합 / 2027 신년 사주 · 이름 천생연분 / 초대 모드)
     ========================================================= */
  const formState = { gender: 'm', calendar: 'solar', unknownTime: true };
  const draft = { saju: null, name: null };

  function nameInfo(name) {
    const chars = Array.from(String(name || ''));
    let total = 0;
    for (const ch of chars) {
      const ci = (typeof SajuName !== 'undefined') ? SajuName.charInfo(ch) : null;
      if (ci) total += ci.total;
    }
    const el = total % 5;
    const elNames = (typeof Saju !== 'undefined' && Saju.EL_NAME) ? Saju.EL_NAME : ['목', '화', '토', '금', '수'];
    return { total, el, elName: elNames[el], stem: el * 2 + (total % 2) };
  }

  function modeTabsHTML(mode) {
    return `
      <div class="mode-tabs mode-tabs-3" role="tablist" aria-label="운세 모드 선택">
        <button type="button" class="mode-tab" role="tab" id="modeTabSaju" data-mode="saju" aria-selected="${mode === 'saju' ? 'true' : 'false'}">
          <span class="mt-ico">${ICO.spark}</span>
          <span class="mt-txt"><b>2027 신년 사주</b><small>이름+생일 · 신년 운세</small></span>
        </button>
        <button type="button" class="mode-tab" role="tab" id="modeTabName" data-mode="name" aria-selected="${mode === 'name' ? 'true' : 'false'}">
          <span class="mt-ico">${ICO.heart}</span>
          <span class="mt-txt"><b>이름 천생연분</b><small>이름만 · 천생연분 점수</small></span>
        </button>
        <button type="button" class="mode-tab mode-tab-talisman" role="tab" id="modeTabTalisman" data-mode="talisman" aria-selected="${mode === 'talisman' ? 'true' : 'false'}">
          <span class="mt-ico mt-ico-emo" aria-hidden="true">🍀</span>
          <span class="mt-txt"><b>행운 부적포카</b><small>이름·소원 넣고 바로 저장</small></span>
        </button>
      </div>`;
  }

  function renderHome(opts) {
    disposeStoryStudio();
    disposeTalismanStudio();
    opts = opts || {};
    const mode = opts.mode === 'name' ? 'name' : (opts.mode === 'talisman' ? 'talisman' : 'saju');
    state.homeMode = mode;
    const inv = mode === 'saju' ? (state.inviterReport || null) : null;
    const nameInv = mode === 'name' ? (state.nameInviter || null) : null;
    const invite = !!(inv || nameInv);
    state.view = mode === 'name' ? (nameInv ? 'name-invite' : 'name') : (mode === 'talisman' ? 'talisman' : (inv ? 'form-invite' : 'form'));
    document.title = mode === 'name'
      ? (nameInv ? `${nameInv}님과의 이름 천생연분` : '이름 천생연분 · 이름만으로 보는 궁합')
      : (mode === 'talisman'
        ? '행운 부적포카 · 2027 나만의 행운 부적'
        : (inv ? `${inv.name}님과의 2027 궁합 · 2027 신년 사주` : '2027 신년 사주 · 둘이 보는 궁합'));
    formState.gender = 'm';
    formState.calendar = 'solar';
    formState.unknownTime = true;

    /* ---------- 히어로 ---------- */
    let heroHTML = '';
    if (mode === 'name') {
      if (nameInv) {
        const ni = nameInfo(nameInv);
        heroHTML = `
          <div class="hero hero-home invite-hero">
            <div class="hero-orn" style="margin-top:0;margin-bottom:12px"><i></i></div>
            <div class="eyebrow">이름 천생연분 · 초대가 도착했어요</div>
            <h1 class="hero-title-home"><span class="accent">${esc(nameInv)}</span>님과의<br>이름 천생연분</h1>
            <div class="invite-banner in">
              <span class="invite-avatar">${SYM.svg(ni.stem, 28)}</span>
              <div>
                <div class="invite-t"><b>${esc(nameInv)}</b>님이 보낸 이름 천생연분 초대</div>
                <div class="invite-s">한글 ${ni.total}획 · ${esc(elKo(ni.elName))} 기운 · 생일 정보는 담기지 않았어요</div>
              </div>
            </div>
            <p class="hero-sub-home">내 이름만 넣으면 <b>두 이름의 천생연분</b>을 바로 볼 수 있어요.</p>
          </div>`;
      } else {
        heroHTML = `
          <div class="hero hero-home">
            <div class="hero-orn" style="margin-top:0;margin-bottom:12px"><i></i></div>
            <div class="eyebrow">2027 · 이름만으로 보는 궁합</div>
            <div class="hero-lockup">
              <span class="hero-year-sm">2027</span>
              <span class="hero-stamp-sm">緣</span>
              <h1 class="hero-title-home hero-title-name">이름 천생연분</h1>
            </div>
            <p class="hero-sub-home">두 이름만 넣으면 <b>3초 만에</b> 천생연분 점수 확인</p>
          </div>`;
      }
    } else if (mode === 'talisman') {
      heroHTML = `
        <div class="hero hero-home">
          <div class="hero-orn" style="margin-top:0;margin-bottom:12px"><i></i></div>
          <div class="eyebrow">2027 · 나만의 부적포카</div>
          <div class="hero-lockup">
            <span class="hero-stamp-sm">福</span>
            <h1 class="hero-title-home">행운 부적포카</h1>
            <span class="tal-hero-clover" aria-hidden="true">🍀</span>
          </div>
          <p class="hero-sub-home">이름과 소원만 넣으면 <b>3초 만에</b> 나만의 부적포카 완성</p>
        </div>`;
    } else if (inv) {
      heroHTML = `
        <div class="hero hero-home invite-hero">
          <div class="hero-orn" style="margin-top:0;margin-bottom:12px"><i></i></div>
          <div class="eyebrow">2027 · 궁합 초대가 도착했어요</div>
          <h1 class="hero-title-home"><span class="accent">${esc(inv.name)}</span>님과의 2027 궁합</h1>
          <div class="invite-banner in">
            <span class="invite-avatar">${SYM.svg(inv.dayMaster.stem, 28)}</span>
            <div>
              <div class="invite-t"><b>${esc(inv.name)}</b>님 (${esc(inv.dayMaster.easyTitle)} · ${esc(inv.zodiac.animal)}띠)과의<br>2027 궁합</div>
              <div class="invite-s">${esc(inv.dayMaster.tag)} · ${esc(elKo(inv.dayMaster.elName))} 기운</div>
            </div>
          </div>
          <p class="hero-sub-home">내 이름과 생일만 넣으면 <b>우리 둘의 2027 케미</b>를 바로 볼 수 있어요.</p>
        </div>`;
    } else {
      heroHTML = `
        <div class="hero hero-home">
          <div class="hero-orn" style="margin-top:0;margin-bottom:12px"><i></i></div>
          <div class="eyebrow">2027 · 신년 운세</div>
          <div class="hero-lockup">
            <span class="hero-year-sm">2027</span>
            <span class="hero-stamp-sm">福</span>
            <h1 class="hero-title-home">신년 사주</h1>
          </div>
          <p class="hero-sub-home">이름과 생일만 넣고 <b>3초 만에</b> 내 2027 운세 확인</p>
        </div>`;
    }

    /* ---------- 폼 (신년 사주) ---------- */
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

    const sajuFormHTML = `
        <form class="form-card home-form" id="sajuForm" novalidate autocomplete="off">
          <div class="field">
            <label class="field-label" for="fName">이름 또는 닉네임</label>
            <input class="input" id="fName" name="name" type="text" maxlength="12" placeholder="예: 시원" enterkeyhint="done" autocomplete="off">
          </div>
          <div class="field" style="margin-bottom:14px">
            <div class="field-label"><span>생년월일</span><span class="opt" id="calLabel">양력</span></div>
            <div class="date-row">
              <select class="select placeholder" id="fYear" aria-label="출생 연도">${yearOpts}</select>
              <select class="select placeholder" id="fMonth" aria-label="출생 월">${monthOpts}</select>
              <select class="select placeholder" id="fDay" aria-label="출생 일">${dayOpts}</select>
            </div>
          </div>
          <details class="fold" id="detailFold">
            <summary class="fold-sum">
              <span class="fold-ico">${ICO.clock}</span>
              <span class="fold-main">
                <span class="fold-txt">태어난 시간 · 음력 상세 설정</span>
                <span class="fold-cur" id="foldCur">양력 · 시간 모름 · 남성</span>
              </span>
              <span class="fold-arrow" aria-hidden="true">${ICO.chev}</span>
            </summary>
            <div class="fold-body">
              <div class="field">
                <div class="field-label">성별</div>
                <div class="seg" id="segGender" role="group" aria-label="성별">
                  <button type="button" data-value="m" aria-pressed="true">남성</button>
                  <button type="button" data-value="f" aria-pressed="false">여성</button>
                </div>
              </div>
              <div class="field">
                <div class="field-label">달력 기준</div>
                <div class="seg" id="segCal" role="group" aria-label="양력 음력">
                  <button type="button" data-value="solar" aria-pressed="true">양력</button>
                  <button type="button" data-value="lunar" aria-pressed="false">음력</button>
                </div>
                <div class="toggle-row" id="leapRow" style="display:none">
                  <button type="button" class="chip-toggle" id="leapChip" aria-pressed="false">윤달이에요</button>
                  <span class="leap-note" id="leapNote"></span>
                </div>
              </div>
              <div class="field" style="margin-bottom:4px">
                <div class="field-label">태어난 시간 <span class="opt">모르면 그대로 두세요</span></div>
                <div class="time-row disabled" id="timeRow">
                  <select class="select placeholder" id="fHour" aria-label="출생 시">${hourOpts}</select>
                  <select class="select" id="fMin" aria-label="출생 분">${minOpts}</select>
                </div>
                <div class="toggle-row">
                  <button type="button" class="chip-toggle" id="unknownChip" aria-pressed="true">${ICO.clock} 시간 모름</button>
                </div>
              </div>
            </div>
          </details>
          <div class="form-error" id="formError" role="alert"></div>
          <button class="btn btn-gold btn-submit" type="submit" id="btnSubmit">${inv ? '우리의 2027 궁합 보기' : '내 2027 사주 보기'} <span class="arr">→</span></button>
          <p class="form-foot">${ICO.shield}<span>${inv ? '내 정보는 서버로 전송·저장되지 않고 이 브라우저에서만 계산돼요.' : '입력한 정보는 서버로 전송·저장되지 않고 이 브라우저에서만 계산돼요.'}</span></p>
        </form>`;

    /* ---------- 폼 (이름 천생연분) ---------- */
    const nameFormHTML = nameInv ? `
        <form class="form-card home-form" id="nameForm" novalidate autocomplete="off">
          <div class="field" style="margin-bottom:14px">
            <label class="field-label" for="nB">내 이름</label>
            <input class="input" id="nB" type="text" maxlength="4" placeholder="예: 김철수" enterkeyhint="done" autocomplete="off">
          </div>
          <div class="form-error" id="nameError" role="alert"></div>
          <button class="btn btn-gold btn-submit" type="submit">${esc(nameInv)}님과의 천생연분 보기 <span class="arr">→</span></button>
          <p class="form-foot">${ICO.shield}<span>내 이름은 서버로 전송·저장되지 않고 이 브라우저에서만 계산돼요.</span></p>
        </form>` : `
        <form class="form-card home-form" id="nameForm" novalidate autocomplete="off">
          <div class="field">
            <label class="field-label" for="nA">내 이름</label>
            <input class="input" id="nA" type="text" maxlength="4" placeholder="예: 김철수" autocomplete="off">
          </div>
          <div class="field" style="margin-bottom:14px">
            <label class="field-label" for="nB">상대 이름</label>
            <input class="input" id="nB" type="text" maxlength="4" placeholder="예: 이영희" enterkeyhint="done" autocomplete="off">
          </div>
          <div class="form-error" id="nameError" role="alert"></div>
          <button class="btn btn-gold btn-submit" type="submit">이름 천생연분 보기 <span class="arr">→</span></button>
          <p class="form-foot">${ICO.shield}<span>한글 전통 획수표로 계산하는 재미용 이름 궁합 · 생일 정보는 필요 없어요.</span></p>
        </form>`;

    let extraHTML = '';
    if (mode === 'name') {
      if (!nameInv) {
        extraHTML = `
          <div class="teaser-grid">
            <div class="teaser reveal in"><span class="teaser-ico">緣</span><div><div class="teaser-t">이름 획수 풀이</div><div class="teaser-s">초성·중성·종성을 전통 획수표로 세어요</div></div></div>
            <div class="teaser reveal in" style="--d:60ms"><span class="teaser-ico">數</span><div><div class="teaser-t">이름 숫자 피라미드</div><div class="teaser-s">옆 숫자를 더해 내려가는 퍼센트 퍼즐</div></div></div>
            <div class="teaser reveal in" style="--d:120ms"><span class="teaser-ico">心</span><div><div class="teaser-t">스토리 카드 · 초대 링크</div><div class="teaser-s">9:16 PNG 저장 · 내 이름만 담긴 링크로 공유</div></div></div>
          </div>`;
      }
    } else if (mode === 'talisman') {
      extraHTML = `
        <div class="teaser-grid">
          <div class="teaser reveal in"><span class="teaser-ico">🍀</span><div><div class="teaser-t">부적 종류 5종</div><div class="teaser-s">행운 · 연애 · 돈벼락 · 합격 · 건강</div></div></div>
          <div class="teaser reveal in" style="--d:60ms"><span class="teaser-ico">✨</span><div><div class="teaser-t">파스텔 캐릭터 4종</div><div class="teaser-s">클로버 강아지 · 하트 양 · 별빛 냥이 · 행운 토끼</div></div></div>
          <div class="teaser reveal in" style="--d:120ms"><span class="teaser-ico">${ICO.share}</span><div><div class="teaser-t">인스타 · 카톡 공유</div><div class="teaser-s">9:16 부적포카 PNG로 바로 저장</div></div></div>
        </div>`;
    } else if (inv) {
      extraHTML = `<p class="home-note">${ICO.shield}<span>초대한 분의 생년월일 숫자는 보이지 않고, <b>사주 캐릭터와 띠</b>만 보여요.</span></p>`;
    } else {
      extraHTML = `
        <div class="teaser-grid">
          <div class="teaser reveal in"><span class="teaser-ico">${ICO.spark}</span><div><div class="teaser-t">2027 한 줄 스포일러</div><div class="teaser-s">2027년 기운과 키워드 3 · 종합 점수</div></div></div>
          <div class="teaser reveal in" style="--d:60ms"><span class="teaser-ico">運</span><div><div class="teaser-t">월별 운세 흐름 · 내 편 띠</div><div class="teaser-s">대박 나는 달 · 조심할 달 · 나를 도와줄 친구</div></div></div>
          <div class="teaser reveal in" style="--d:120ms"><span class="teaser-ico">緣</span><div><div class="teaser-t">둘만 보는 2027 궁합</div><div class="teaser-s">링크 하나로 우리 둘의 케미 점수 · 생일 비공개</div></div></div>
        </div>`;
    }

    const tDraft = state.talismanDraft || {};
    const talismanHomeHTML = talismanStudioHTML({
      variant: 'home',
      kind: tDraft.kind || 'luck',
      char: tDraft.char || 'mint',
      name: tDraft.name != null ? tDraft.name : '시원',
      wish: tDraft.wish != null ? tDraft.wish : '2027년 하고 싶은 일 다 이루어져라!'
    });

    view.innerHTML = `
      <section class="home mode-${mode} ${invite ? 'is-invite' : ''}">
        ${heroHTML}
        ${invite ? '' : modeTabsHTML(mode)}
        ${mode === 'name' ? nameFormHTML : (mode === 'talisman' ? talismanHomeHTML : sajuFormHTML)}
        ${extraHTML}
        <div class="home-foot">
          <span class="step-chip">2027 신년 사주 · 이름 천생연분 · 행운 부적포카</span>
        </div>
      </section>`;

    if (mode === 'name') bindNameForm(nameInv);
    else if (mode === 'talisman') bindTalismanHome();
    else bindSajuForm();
    if (!invite) bindModeTabs();
    initReveal();
  }

  function bindTalismanHome() {
    const cur = state.talismanDraft || {};
    mountTalismanStudio({
      mode: 'talisman',
      variant: 'home',
      kind: cur.kind || 'luck',
      char: cur.char || 'mint',
      name: cur.name != null ? cur.name : '시원',
      wish: cur.wish != null ? cur.wish : '2027년 하고 싶은 일 다 이루어져라!',
      shareTitle: '2027 나만의 행운 부적포카',
      shareText: '2027 정미년 나만의 행운 부적포카 — 재미로 보는 신년 운세',
      onChange: (st) => { state.talismanDraft = st; },
      onSaved: (st) => {
        GA.track('save_story_card', { type: 'talisman', kind: st.kind, char: st.char });
        bt('story_saved', { nick: cleanName(st.name) || '시원', detail: talismanLabel(st.kind), mode: 'talisman' });
      }
    });
  }

  function saveDraft() {
    const g = (id) => { const el = $('#' + id); return el ? el.value : ''; };
    if ($('#sajuForm')) draft.saju = { name: g('fName'), y: g('fYear'), m: g('fMonth'), d: g('fDay') };
    if ($('#nameForm')) draft.name = { nA: g('nA'), nB: g('nB') };
  }

  function bindModeTabs() {
    $$('.mode-tab').forEach(btn => btn.addEventListener('click', () => {
      const next = btn.dataset.mode;
      if (!next || next === state.homeMode) return;
      saveDraft();
      if (location.search) clearInviteUrl();
      renderHome({ mode: next });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }));
  }

  function bindNameForm(inviter) {
    const form = $('#nameForm');
    if (!form) return;
    const errEl = $('#nameError');
    const nA = $('#nA'), nB = $('#nB');
    const setErr = (msg) => { errEl.textContent = msg || ''; };
    if (draft.name) {
      if (nA && draft.name.nA) nA.value = draft.name.nA;
      if (nB && draft.name.nB) nB.value = draft.name.nB;
    }
    [nA, nB].forEach(el => { if (el) el.addEventListener('input', () => setErr('')); });

    const errFor = (raw, label) => {
      const s = String(raw == null ? '' : raw).trim();
      if (!s) return `${label}을 적어 주세요.`;
      const v = SajuName.cleanName(s);
      if (!v.ok) return v.error.replace(/^이름을/, label + '을');
      return null;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const aRaw = inviter ? inviter : (nA ? nA.value : '');
      if (!inviter) {
        const eA = errFor(aRaw, '내 이름');
        if (eA) { setErr(eA); nA.focus(); return; }
      }
      const bRaw = nB ? nB.value : '';
      const eB = errFor(bRaw, inviter ? '내 이름' : '상대 이름');
      if (eB) { setErr(eB); nB.focus(); return; }
      try {
        const vA = SajuName.cleanName(aRaw);
        const vB = SajuName.cleanName(bRaw);
        const res = SajuName.calc(vA.name, vB.name);
        renderNameResult(res, { linkName: inviter ? vB.name : vA.name, inviter: inviter || null });
        window.scrollTo({ top: 0, behavior: 'auto' });
      } catch (ex) {
        setErr(ex && ex.message ? ex.message : '이름을 다시 확인해 주세요.');
      }
    });
  }

  function bindSajuForm() {
    const form = $('#sajuForm');
    const nameInput = $('#fName');
    const segGender = $('#segGender');
    const segCal = $('#segCal');
    const yearSel = $('#fYear'), monthSel = $('#fMonth'), daySel = $('#fDay');
    const hourSel = $('#fHour'), minSel = $('#fMin');
    const leapRow = $('#leapRow'), leapChip = $('#leapChip'), leapNote = $('#leapNote');
    const timeRow = $('#timeRow'), unknownChip = $('#unknownChip');
    const errEl = $('#formError');
    const foldCur = $('#foldCur'), calLabel = $('#calLabel');

    const setErr = (msg) => { errEl.textContent = msg || ''; if (msg) errEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

    const markSelect = (sel) => {
      if (sel.value === '') sel.classList.add('placeholder'); else sel.classList.remove('placeholder');
    };

    function updateFoldUI() {
      const lunar = formState.calendar === 'lunar';
      const isLeap = lunar && leapChip.getAttribute('aria-pressed') === 'true';
      const calTxt = lunar ? (isLeap ? '음력 윤달' : '음력') : '양력';
      const timeTxt = (formState.unknownTime || hourSel.value === '') ? '시간 모름' : `${pad2(hourSel.value)}시`;
      const genderTxt = formState.gender === 'f' ? '여성' : '남성';
      if (foldCur) foldCur.textContent = `${calTxt} · ${timeTxt} · ${genderTxt}`;
      if (calLabel) calLabel.textContent = calTxt;
    }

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
      updateFoldUI();
      setErr('');
    });
    segCal.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (!b) return;
      formState.calendar = b.dataset.value;
      $$('button', segCal).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      updateLeapUI(); updateDayOptions(); updateFoldUI(); setErr('');
    });
    [yearSel, monthSel, daySel, hourSel].forEach(sel => {
      sel.addEventListener('change', () => {
        markSelect(sel);
        if (sel === yearSel || sel === monthSel) { updateLeapUI(); updateDayOptions(); }
        updateFoldUI();
        setErr('');
      });
    });
    leapChip.addEventListener('click', () => {
      if (leapChip.disabled) return;
      const on = leapChip.getAttribute('aria-pressed') !== 'true';
      leapChip.setAttribute('aria-pressed', on ? 'true' : 'false');
      updateDayOptions(); updateFoldUI(); setErr('');
    });
    unknownChip.addEventListener('click', () => {
      const on = unknownChip.getAttribute('aria-pressed') !== 'true';
      unknownChip.setAttribute('aria-pressed', on ? 'true' : 'false');
      formState.unknownTime = on;
      if (on) {
        timeRow.classList.add('disabled');
        hourSel.value = ''; hourSel.classList.add('placeholder');
      } else {
        timeRow.classList.remove('disabled');
      }
      updateFoldUI();
      setErr('');
    });
    nameInput.addEventListener('input', () => setErr(''));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput.value.trim().replace(/\s+/g, ' ');
      if (!name) { setErr('이름 또는 닉네임을 적어 주세요.'); nameInput.focus(); return; }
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
      if (!formState.unknownTime && hourSel.value !== '') {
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

    // 초안 복원 (모드 탭 전환 시 입력값 유지)
    if (draft.saju) {
      if (draft.saju.name) nameInput.value = draft.saju.name;
      if (draft.saju.y) { yearSel.value = draft.saju.y; markSelect(yearSel); }
      if (draft.saju.m) { monthSel.value = draft.saju.m; markSelect(monthSel); }
      updateLeapUI(); updateDayOptions();
      if (draft.saju.d) { daySel.value = draft.saju.d; markSelect(daySel); }
    }
    updateLeapUI();
    updateDayOptions();
    updateFoldUI();
  }

  /* =========================================================
     RESULT (사주 리포트)
     ========================================================= */
  function scoreBandInfo(s) {
    if (s >= 85) return { cls: 'b3', txt: '최고예요' };
    if (s >= 72) return { cls: 'b2', txt: '좋아요' };
    if (s >= 60) return { cls: 'b1', txt: '무난해요' };
    return { cls: 'b0', txt: '조심조심' };
  }

  function accHTML(id, title, sub, body) {
    return `<details class="acc" id="${id}">
      <summary class="acc-head">
        <span class="acc-main"><span class="acc-t">${title}</span>${sub ? `<span class="acc-sub">${sub}</span>` : ''}</span>
        <span class="acc-arrow" aria-hidden="true">${ICO.chev}</span>
      </summary>
      <div class="acc-body">${body}</div>
    </details>`;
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
      ${labelFor(bIdx, '최고 ' + months[bIdx].m + '월', '#F3DDAE', '#1C1508')}
      ${labelFor(wIdx, '조심 ' + months[wIdx].m + '월', '#E2603F', '#FFF6EC')}
      ${xlabels}
      ${hits}
    </svg>`;
  }

  function monthCleanText(mo) {
    let txt = mo.line.replace(/^\d+월(\([^)]*\))?\s*—\s*/, '');
    if (mo.isBest) txt = txt.replace(/^2027년 최고의 달!\s*/, '');
    if (mo.isWorst) txt = txt.replace(/^조심할 달\.\s*/, '');
    return txt;
  }

  function monthDetailHTML(mo) {
    const txt = monthCleanText(mo);
    const tag = mo.isBest ? '최고의 달' : mo.isWorst ? '조심할 달' : '';
    return `<b>${mo.m}월 · ${mo.score}점${tag ? ' · ' + tag : ''}</b><br>${esc(txt)}`;
  }

  function pillarEasyText(p) {
    const elName = (typeof Saju !== 'undefined' && Saju.STEMS) ? Saju.STEMS[p.stem].elName : '';
    const br = (typeof Saju !== 'undefined' && Saju.BRANCHES) ? Saju.BRANCHES[p.branch] : null;
    return `${br ? br.animal + ' · ' : ''}${elKo(elName)} 기운`;
  }

  function relEasyText(r) {
    if (!r || r.type === 'none') return '';
    if (r.type === '六合') return '2027년 양띠와 찰떡궁합';
    if (r.type === '三合') return '2027년 양띠와 환상의 짝팀';
    if (r.type === '冲') return '2027년엔 살짝 부딪칠 수 있어요';
    if (r.type === '刑' || r.type === '害') return '2027년엔 말조심이 필요해요';
    if (r.type === 'same') return '2027년도 내 페이스 그대로';
    return '';
  }

  function renderResult(rep) {
    disposeStoryStudio();
    disposeTalismanStudio();
    state.view = 'result';
    document.title = `${rep.name}님의 2027 신년 운세 · 2027 신년 사주`;
    const d = rep.dayMaster;
    const nob = rep.noble;
    const pillarDefs = [['태어난 해', rep.pillars.year, ''], ['태어난 달', rep.pillars.month, ''], ['태어난 날', rep.pillars.day, 'day'], ['태어난 시간', rep.pillars.hour, '']];
    const pillarsHTML = pillarDefs.map(([pos, p, cls]) => p
      ? `<div class="pillar ${cls}"><div class="pos">${pos}</div><div class="hj">${p.hanja}</div><div class="ko">${esc(pillarEasyText(p))}</div></div>`
      : `<div class="pillar unknown"><div class="pos">${pos}</div><div class="hj">시간 모름</div><div class="ko">—</div></div>`).join('');

    const relChips = [`<span class="mini-chip">2027년 기운 · <b>${esc(rep.tenLabel)}</b></span>`];
    const relDayEasy = relEasyText(rep.relations2027.branchDay);
    if (relDayEasy) relChips.push(`<span class="mini-chip">${esc(relDayEasy)}</span>`);

    const elRows = rep.elements.items.map(el => {
      const isMax = el.key === rep.elements.dominant;
      const isMin = el.key === rep.elements.lacking;
      const role = isMax ? '<span class="el-role max">가장 많아요</span>' : isMin ? '<span class="el-role min">가장 적어요</span>' : '';
      const tip = isMin ? el.lackTip : isMax ? el.manyTip : el.tip;
      return `<div class="el-item ${isMax ? 'is-max' : ''} ${isMin ? 'is-min' : ''}">
        <div class="el-row" style="--el-color:${el.color}">
          <span class="el-hj" aria-hidden="true">${el.hanja}</span>
          <span class="el-name">${esc(el.easy)}${role}</span>
          <span class="el-track"><span class="el-fill" data-w="${Math.round(el.pct)}"></span></span>
          <span class="el-pct">${Math.round(el.pct)}%</span>
        </div>
        <div class="el-tip">${isMax ? '👑 ' : isMin ? '💡 ' : '· '}${esc(tip)}</div>
      </div>`;
    }).join('');

    const scoreKeys = ['wealth', 'love', 'achieve', 'health'];
    const scoreHTML = scoreKeys.map(k => {
      const s = rep.scores[k];
      const bi = scoreBandInfo(s.score);
      return `<div class="score-card">
        <div class="score-head"><span class="score-name">${s.label}</span><span class="score-band ${bi.cls}">${bi.txt}</span></div>
        <div class="score-num">${s.score}<small>/100</small></div>
        <div class="score-bar"><i data-w="${s.score}"></i></div>
      </div>`;
    }).join('');
    const fortuneDetailHTML = scoreKeys.map(k => {
      const s = rep.scores[k];
      const bi = scoreBandInfo(s.score);
      return `<div class="fd-item">
        <div class="fd-head"><h4>${s.label}</h4><span class="fd-score">${s.score}점 · ${bi.txt}</span></div>
        <p>${esc(s.text)}</p>
      </div>`;
    }).join('');

    const monthChips = rep.months.map(mo => `<button type="button" class="m-chip ${mo.isBest ? 'best' : ''} ${mo.isWorst ? 'worst' : ''}" data-m="${mo.m}" aria-pressed="${mo.m === rep.bestMonth ? 'true' : 'false'}">${mo.m}월</button>`).join('');
    const bestMo = rep.months[rep.bestMonth - 1], worstMo = rep.months[rep.worstMonth - 1];
    const monthAllHTML = rep.months.map(mo => `
      <div class="ma-row ${mo.isBest ? 'best' : ''} ${mo.isWorst ? 'worst' : ''}">
        <span class="ma-m">${mo.m}월</span>
        <span class="ma-p">${mo.score}점</span>
        <p class="ma-l">${esc(monthCleanText(mo))}</p>
      </div>`).join('');

    view.innerHTML = `
      <section class="result">
        ${resultNavHTML('saju')}
        <div class="card res-hero reveal in" id="resHero">
          <div class="res-hero-top">
            <span class="eyebrow">2027 신년 사주</span>
            <span class="res-zodiac">${esc(rep.zodiac.animal)}띠 · ${rep.calendar === 'lunar' ? `음력 ${esc(rep.lunarText)}` : `양력 ${esc(rep.solarText)}`}</span>
          </div>
          <div class="res-hero-main">
            <div class="emblem emblem-lg">${SYM.svg(d.stem, 112)}</div>
            <div class="res-hero-info">
              <h1 class="res-name"><span class="accent">${esc(rep.name)}</span>님의 2027 운세</h1>
              <div class="res-master">${esc(d.easyTitle)} <span>${esc(d.tag)}</span></div>
              <div class="res-meta">${esc(rep.timeText)} 출생</div>
            </div>
            <div class="res-overall"><span class="k">종합</span><b>${rep.overall}</b><span class="u">점</span></div>
          </div>
          <p class="spoiler-text">${esc(rep.spoiler)}</p>
          <div class="kw-row">${rep.keywords.map(k => `<span class="kw">#${esc(k)}</span>`).join('')}</div>
          <div class="res-cta">
            <button class="btn btn-gold" id="btnStory" type="button">${ICO.share}<span>인스타·카톡 공유하기</span></button>
            <button class="btn btn-ghost" id="btnShareTop" type="button">${ICO.share}<span>내 궁합 링크 보내기</span></button>
          </div>
        </div>

        ${rewardCardHTML('saju', rep, rewardStateFor('saju'))}

        ${storyStudioHTML('saju')}

        ${talismanStudioHTML({ name: rep.name, wish: (rep.reward && rep.reward.talisman) || '' })}

        <div class="card noble-card reveal in" style="--d:40ms">
          <div class="card-label">2027년 내 편 띠 <span class="en">MY TEAM</span></div>
          <div class="noble-main">
            <div class="emblem emblem-md">${SYM.svg(nob.stem, 84)}</div>
            <div class="noble-info">
              <div class="noble-badge">${esc(nob.relationLabel)}</div>
              <div class="noble-type">${esc(nob.easyType)}</div>
              <div class="noble-sub">${esc(nob.animal)}띠 · ${esc(nob.easyEl)} 기운</div>
            </div>
          </div>
          <p class="noble-desc">${esc(nob.reason)}</p>
          <button class="btn btn-soft noble-share" id="btnNobleShare" type="button">${ICO.share} 이 유형 친구에게 궁합 링크 보내기</button>
        </div>

        <div class="card reveal" style="--d:60ms">
          <div class="card-label">2027 운세 점수 <span class="en">FORTUNE</span></div>
          <div class="score-grid">${scoreHTML}</div>
          ${accHTML('accFortune', '4가지 운세 자세히 보기', '돈 · 연애 · 공부·일 · 건강 이야기', `<div class="fortune-detail">${fortuneDetailHTML}</div>`)}
        </div>

        <div class="card reveal" style="--d:80ms">
          <div class="card-label">2027 월별 운세 흐름 <span class="en">MONTHLY FLOW</span></div>
          <div class="chart-wrap">${buildChart(rep.months)}</div>
          <div class="chart-legend">
            <span><i class="legend-dot" style="background:#F6E2B6"></i>대박 나는 달</span>
            <span><i class="legend-dot" style="background:#E2603F"></i>조심할 달</span>
            <span><i class="legend-dot" style="background:rgba(247,241,227,.5)"></i>월별 점수</span>
          </div>
          <div class="hl-row">
            <div class="hl-chip"><div><span class="hl-k">대박 나는 달</span><span class="hl-v">${rep.bestMonth}월</span></div><span class="hl-t">${bestMo.score}점</span></div>
            <div class="hl-chip worst"><div><span class="hl-k">조심할 달</span><span class="hl-v">${rep.worstMonth}월</span></div><span class="hl-t">${worstMo.score}점</span></div>
          </div>
          <div class="month-chips" role="tablist" aria-label="월별 운세 선택">${monthChips}</div>
          <div class="month-detail" id="monthDetail">${monthDetailHTML(bestMo)}</div>
          ${accHTML('accMonths', '12개월 한 줄씩 더 보기', '1월~12월', `<div class="month-all">${monthAllHTML}</div>`)}
        </div>

        <div class="card reveal" style="--d:100ms">
          <div class="card-label">타고난 성격 <span class="en">MY TYPE</span></div>
          <div class="master-top">
            <div class="emblem emblem-md">${SYM.svg(d.stem, 84)}</div>
            <div>
              <h2 class="master-title">${esc(d.easyTitle)}<span class="emo">${d.emoji}</span></h2>
              <div class="master-tag">${esc(d.tag)} · ${esc(d.easyEl)} 기운</div>
            </div>
          </div>
          <p class="master-desc">${esc(d.desc)}</p>
          <div class="pillars">${pillarsHTML}</div>
          <div class="ten-line">${relChips.join('')}</div>
          <p class="ten-desc">2027년은 <b>${esc(rep.tenLabel)}</b>! ${esc(rep.tenDesc)}</p>
        </div>

        <div class="card reveal" style="--d:110ms">
          <div class="card-label">내 에너지 비율 <span class="en">나무 · 불 · 흙 · 쇠 · 물</span></div>
          ${elRows}
          <div class="el-summary">
            ${esc(rep.elements.easySummary)}
            <span class="muted">${rep.hasTime ? '태어난 시간까지 넣어 계산했어요.' : '태어난 시간을 몰라 그 부분은 뺀 기준이에요.'}</span>
          </div>
        </div>

        <div class="card reveal" style="--d:120ms">
          <div class="card-label">2027년 행운 아이템 <span class="en">LUCKY KIT</span></div>
          <div class="lucky-grid">
            <div class="lucky-cell">
              <div class="lucky-k">행운의 색</div>
              <div class="lucky-v"><span class="swatch" style="background:${rep.lucky.hex}"></span>${esc(rep.lucky.color)}</div>
              <div class="lucky-item">${esc(elKo(rep.lucky.el))} 기운</div>
            </div>
            <div class="lucky-cell">
              <div class="lucky-k">행운의 숫자</div>
              <div class="lucky-v"><span class="num">${rep.lucky.number}</span></div>
              <div class="lucky-item">${esc(elKo(rep.lucky.el))} 기운의 숫자</div>
            </div>
            <div class="lucky-cell">
              <div class="lucky-k">행운의 방향</div>
              <div class="lucky-v">${esc(rep.lucky.direction)}</div>
              <div class="lucky-item">산책하거나 자리 잡을 때</div>
            </div>
            <div class="lucky-cell">
              <div class="lucky-k">행운의 물건</div>
              <div class="lucky-v">${esc(rep.lucky.item)}</div>
              <div class="lucky-item">작게 하나면 충분해요</div>
            </div>
            <div class="lucky-cell wide">
              <div class="lucky-k">지금 해보면 좋은 행동</div>
              <div class="lucky-v">${ICO.spark}<span>${esc(rep.lucky.action)}</span></div>
            </div>
          </div>
          ${luckyShopHTML()}
        </div>

        <div class="card reveal" id="shareCard" style="--d:160ms">
          <div class="card-label">친구랑 보는 2027 궁합 <span class="en">CHEMI</span></div>
          <p class="share-desc">내 초대 링크를 보내면, 친구는 자기 정보만 넣고 바로 <b>우리 둘의 2027 케미</b>를 볼 수 있어요.</p>
          <div class="link-box">
            <input class="link-input" id="inviteLinkInput" readonly placeholder="링크를 만들면 여기에 표시돼요" aria-label="내 궁합 초대 링크">
            <button class="btn btn-soft" id="btnCopyLink" type="button" aria-label="링크 복사">${ICO.copy}</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-gold" id="btnMakeInvite" type="button">${ICO.link} 내 궁합 초대 링크 만들기</button>
            <button class="btn btn-ghost" id="btnShareInvite" type="button">${ICO.share} 공유하기</button>
          </div>
          <p class="share-note">${ICO.shield}<span><b>생년월일 숫자는 숨겨지고</b> 초대 링크를 연 친구에게는 <b>내 사주 캐릭터와 띠</b>만 보여요. 스토리 카드는 <b>9:16 인스타 스토리</b> 비율 PNG로 바로 공유돼요.</span></p>
        </div>

        <div class="ad-slot" id="adSlot" hidden></div>

        <div class="bottom-nav">
          <button class="link-btn" id="btnRestart" type="button">다시 하기</button><span class="sep"></span>
          <button class="link-btn" id="btnHome" type="button">처음으로</button>
        </div>
      </section>`;

    bindResultEvents(rep);
    bindRewardButton('saju');
    bindAffiliateEvents();
    mountAdSlot();
    initReveal();
    requestAnimationFrame(() => {
      setTimeout(() => {
        $$('.el-fill').forEach(el => { el.style.width = el.dataset.w + '%'; });
        $$('.score-bar i').forEach(el => { el.style.width = el.dataset.w + '%'; });
      }, 140);
    });
    GA.track('view_result', { overall: rep.overall, ten2027: rep.ten2027 });
    bt('saju_run', { nick: cleanName(rep.name), mode: 'saju' });
  }

  function bindResultEvents(rep) {
    const linkInput = $('#inviteLinkInput');
    const makeLink = (r) => baseUrl() + '?c=' + Saju.encodeInvite(rep) + (r ? '&r=' + encodeURIComponent(r) : '');

    async function flashBtn(btn, iconOnly) {
      if (!btn) return;
      const prev = btn.innerHTML;
      btn.innerHTML = iconOnly ? ICO.check : `${ICO.check} 복사 완료`;
      setTimeout(() => { if (btn.isConnected) btn.innerHTML = prev; }, 2200);
    }

    async function doCopyInvite(btn, method) {
      const r = await ensureInviteRef('saju', rep.name);
      const link = makeLink(r);
      if (linkInput) linkInput.value = link;
      const ok = await copyText(link);
      if (r) {
        // 진짜 친구 클릭 잠금해제: 링크를 보낸 직후에는 아직 잠겨 있고, 친구가 열면 열려요.
        setPending('saju', r);
        rerenderRewardCard('saju');
        if (ok) {
          showToast('초대 링크 복사 완료! 친구가 링크를 1번 누르면 비밀 보상이 열려요');
          GA.track('copy_compat_link', { method: method || 'copy' });
          flashBtn(btn, btn && btn.id === 'btnCopyLink');
        } else {
          if (linkInput) { linkInput.focus(); linkInput.select(); }
          showToast('링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
        }
        return ok;
      }
      unlockReward('saju');
      if (ok) {
        showToast('초대 링크 복사 완료! 비밀 보상이 열렸어요 ✨');
        GA.track('copy_compat_link', { method: method || 'copy' });
        flashBtn(btn, btn && btn.id === 'btnCopyLink');
      } else {
        if (linkInput) { linkInput.focus(); linkInput.select(); }
        showToast('링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
      }
      return ok;
    }

    async function doShareInvite(opts) {
      opts = opts || {};
      const r = await ensureInviteRef('saju', rep.name);
      const link = makeLink(r);
      if (linkInput) linkInput.value = link;
      const method = opts.method || 'share';
      const text = opts.text || `${rep.name}님의 2027 신년 사주를 보고, 우리 둘의 궁합도 확인해 봐요!`;
      const afterShare = () => {
        if (r) { setPending('saju', r); rerenderRewardCard('saju'); }
        else unlockReward('saju');
      };
      if (navigator.share) {
        try {
          await navigator.share({ title: '2027 신년 사주 · 둘이 보는 궁합', text, url: link });
          afterShare();
          GA.track('copy_compat_link', { method });
          showToast(r ? '공유 완료! 친구가 링크를 열면 비밀 보상이 열려요' : '공유 완료! 비밀 보상이 열렸어요 ✨');
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
        }
      }
      const ok = await copyText(link);
      afterShare();
      if (ok) {
        GA.track('copy_compat_link', { method: method + '_copy' });
        showToast(opts.toast || (r ? '초대 링크를 복사했어요. 친구가 열면 비밀 보상이 열려요!' : '초대 링크를 복사했어요. 친구에게 보내 보세요!'));
      } else {
        if (linkInput) { linkInput.focus(); linkInput.select(); }
        showToast('링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
      }
      return ok;
    }

    rewardCtl.saju = {
      copy: (btn, method) => doCopyInvite(btn, method),
      check: () => checkPending('saju', true)
    };

    const btnMake = $('#btnMakeInvite');
    if (btnMake) btnMake.addEventListener('click', () => doCopyInvite(btnMake, 'make'));
    const btnCopy = $('#btnCopyLink');
    if (btnCopy) btnCopy.addEventListener('click', () => doCopyInvite(btnCopy, 'copy'));
    const btnShare = $('#btnShareInvite');
    if (btnShare) btnShare.addEventListener('click', () => doShareInvite({ method: 'share' }));

    const btnShareTop = $('#btnShareTop');
    if (btnShareTop) btnShareTop.addEventListener('click', () => doShareInvite({ method: 'top' }));

    const nob = rep.noble;
    const btnNoble = $('#btnNobleShare');
    if (btnNoble) btnNoble.addEventListener('click', () => doShareInvite({
      method: 'noble',
      text: `${rep.name}님이 "${nob.easyType}"에게 보내는 2027 궁합 초대 — 우리 케미 확인해 봐!`,
      toast: `${nob.animal}띠 친구에게 보낼 궁합 링크를 복사했어요!`
    }));

    const storyFlow = mountStoryStudio({
      build: () => SajuCard.makeSingle(rep, { url: SHARE_URL_TEXT }),
      onSaved: () => {
        GA.track('save_story_card', { type: 'single', stem: rep.dayMaster.stemHanja });
        bt('story_saved', { nick: cleanName(rep.name), detail: '사주 카드', mode: 'single' });
      },
      shareTitle: `${rep.name}님의 2027 신년 사주`,
      shareText: '2027년 내 한 줄 스포일러와 내 편 띠까지 — 재미로 보는 신년 운세'
    });
    const btnStory = $('#btnStory');
    if (btnStory) btnStory.addEventListener('click', () => { storyFlow.share(btnStory); });

    mountTalismanStudio({
      mode: 'single',
      kind: 'luck',
      char: 'mint',
      name: rep.name,
      wish: (rep.reward && rep.reward.talisman) || '',
      shareTitle: `${rep.name}님의 2027 행운 부적`,
      shareText: '2027 정미년 나만의 행운 부적 — 재미로 보는 신년 운세',
      onSaved: (st) => {
        GA.track('save_story_card', { type: 'talisman', kind: st.kind, char: st.char });
        bt('story_saved', { nick: cleanName(st.name) || cleanName(rep.name), detail: talismanLabel(st.kind), mode: 'single' });
      }
    });

    // 월 선택
    function selectMonth(m) {
      const mo = rep.months[m - 1];
      if (!mo) return;
      const detail = $('#monthDetail');
      if (detail) detail.innerHTML = monthDetailHTML(mo);
      $$('.m-chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.m === String(m) ? 'true' : 'false'));
    }
    $$('.m-chip').forEach(c => c.addEventListener('click', () => selectMonth(+c.dataset.m)));
    $$('.m-dot').forEach(d => d.addEventListener('click', () => selectMonth(+d.dataset.m)));

    const restart = $('#btnRestart');
    if (restart) restart.addEventListener('click', () => { renderHome(); window.scrollTo({ top: 0, behavior: 'auto' }); });
    const navRestart = $('#btnResultRestart');
    if (navRestart) navRestart.addEventListener('click', () => { renderHome(); window.scrollTo({ top: 0, behavior: 'auto' }); });
    const home = $('#btnHome');
    if (home) home.addEventListener('click', () => { renderHome(); window.scrollTo({ top: 0, behavior: 'auto' }); });
  }

  /* =========================================================
     NAME RESULT (이름 천생연분)
     ========================================================= */
  function pyramidHTML(rows) {
    return `<div class="pyramid" role="img" aria-label="이름 숫자 피라미드">` + rows.map((row, ri) => {
      const cls = ri === 0 ? 'top' : (ri === rows.length - 1 ? 'last' : '');
      return `<div class="pyr-row ${cls}">${row.map(v => `<span class="pyr-cell">${v}</span>`).join('')}</div>`;
    }).join('') + `</div>`;
  }

  function strokeRowHTML(name, infos, strokes, total) {
    return `<div class="stroke-row">
      <span class="sr-name">${esc(name)}</span>
      ${infos.map((inf, i) => `<span class="sr-ch" title="${esc(inf.cho)}+${esc(inf.jung)}${inf.jong ? '+' + esc(inf.jong) : ''}">${esc(inf.ch)} <b>${strokes[i]}획</b></span>`).join('')}
      <span class="sr-total">합 ${total}획</span>
    </div>`;
  }

  function renderNameResult(res, ctx) {
    disposeStoryStudio();
    disposeTalismanStudio();
    ctx = ctx || {};
    state.view = 'name-result';
    state.nameResult = res;
    const inviter = ctx.inviter || null;
    const linkName = ctx.linkName || res.aName;
    const link = baseUrl() + '?n=' + SajuName.encodeName(linkName);
    document.title = `${res.aName} × ${res.bName} 이름 천생연분 · 2027`;

    view.innerHTML = `
      <section class="result name-result">
        ${resultNavHTML('name')}
        <div class="card res-hero name-hero reveal in">
          <div class="res-hero-top">
            <span class="eyebrow">${inviter ? `${esc(inviter)}님이 보낸 이름 천생연분` : '이름 천생연분 · 이름만으로 보는 궁합'}</span>
            <span class="res-zodiac">2027 이름 궁합</span>
          </div>
          <div class="name-pair">
            <div class="name-side">
              <div class="emblem emblem-md">${SYM.svg(res.a.stem, 84)}</div>
              <div class="np-name">${esc(res.aName)}</div>
              <div class="np-meta">${res.a.total}획 · ${esc(res.a.easyEl || elKo(res.a.elName))} 기운</div>
            </div>
            <div class="name-x">${ICO.heart}</div>
            <div class="name-side">
              <div class="emblem emblem-md">${SYM.svg(res.b.stem, 84)}</div>
              <div class="np-name">${esc(res.bName)}</div>
              <div class="np-meta">${res.b.total}획 · ${esc(res.b.easyEl || elKo(res.b.elName))} 기운</div>
            </div>
          </div>
          <div class="name-score"><span class="ns-k">천생연분</span><span class="ns-v">${res.score}</span><span class="ns-u">%</span></div>
          ${res.rawPct === 0 ? '<div class="name-zero">두 자리가 00 → 100점 천생연분!</div>' : ''}
          <div class="name-title">${esc(res.title)}</div>
          <p class="name-line">${esc(res.oneLine)}</p>
          <div class="kw-row">${res.keywords.map(k => `<span class="kw">#${esc(k)}</span>`).join('')}</div>
          <div class="res-cta stacked">
            <button class="btn btn-gold" id="btnNameStory" type="button">${ICO.share}<span>인스타·카톡 공유하기</span></button>
            <button class="btn btn-ghost" id="btnNameInviteTop" type="button">${ICO.link}<span>나랑 이름 천생연분 해보기</span></button>
          </div>
        </div>

        ${rewardCardHTML('name', res, rewardStateFor('name'))}

        ${storyStudioHTML('name')}

        ${talismanStudioHTML({ name: res.aName, wish: `${res.aName} × ${res.bName} 천생연분` })}

        <div class="card reveal" style="--d:40ms">
          <div class="card-label">이름 글자 획수 풀이 <span class="en">STROKE</span></div>
          <div class="stroke-rows">
            ${strokeRowHTML(res.aName, res.aInfos, res.aStrokes, res.aTotal)}
            ${strokeRowHTML(res.bName, res.bInfos, res.bStrokes, res.bTotal)}
          </div>
          <p class="pyr-note" style="text-align:left;margin-top:10px">한글을 초성·중성·종성으로 나눠 전통 획수표로 글자마다 획수를 셌어요. (ㄱ 2획 · ㄴ 2획 · ㄷ 3획 · ㅁ 4획 · ㅇ 1획 …)</p>
        </div>

        <div class="card reveal" style="--d:60ms">
          <div class="card-label">이름 숫자 피라미드 <span class="en">PYRAMID</span></div>
          ${pyramidHTML(res.rows)}
          <p class="pyr-note">두 이름을 번갈아 놓고, 옆에 있는 숫자 두 개를 더해 1의 자리만 남기며 내려가요. 맨 아래 두 숫자가 우리 둘의 점수!</p>
        </div>

        <div class="card reveal" style="--d:80ms">
          <div class="card-label">2027년 우리 이름 키워드 <span class="en">DESTINY 2027</span></div>
          <div class="kw-row" style="margin-top:0">${res.keywords.map(k => `<span class="kw">#${esc(k)}</span>`).join('')}</div>
          <p class="name-line" style="text-align:left">${esc(res.fortune)}</p>
        </div>

        <div class="card reveal" id="nameShareCard" style="--d:100ms">
          <div class="card-label">친구에게 내 이름 보내기 <span class="en">INVITE</span></div>
          <p class="share-desc"><b>${esc(linkName)}</b>님의 이름만 담긴 링크예요. 링크를 받은 친구가 자기 이름을 넣으면 바로 두 이름의 천생연분을 볼 수 있어요.</p>
          <div class="link-box">
            <input class="link-input" id="nameLinkInput" readonly value="${LIVE_LOCK ? '' : esc(link)}" placeholder="링크를 만들면 여기에 표시돼요" aria-label="이름 천생연분 초대 링크">
            <button class="btn btn-soft" id="btnNameCopy" type="button" aria-label="링크 복사">${ICO.copy}</button>
          </div>
          <p class="share-note">${ICO.shield}<span><b>이름 외의 정보(생일 등)는 전혀 담기지 않아요.</b> 스토리 카드는 9:16 인스타 스토리 비율 PNG로 바로 공유돼요.</span></p>
        </div>

        <div class="ad-slot" id="adSlot" hidden></div>

        <div class="bottom-nav">
          <button class="link-btn" id="btnNameRestart" type="button">다시 하기</button><span class="sep"></span>
          <button class="link-btn" id="btnNameToSaju" type="button">2027 신년 사주 보기</button><span class="sep"></span>
          <button class="link-btn" id="btnNameHome" type="button">처음으로</button>
        </div>
      </section>`;

    const linkInput = $('#nameLinkInput');
    async function copyNameLink(btn, method) {
      const r = await ensureInviteRef('name', linkName);
      const full = link + (r ? '&r=' + encodeURIComponent(r) : '');
      if (linkInput) linkInput.value = full;
      const ok = await copyText(full);
      if (r) {
        setPending('name', r);
        rerenderRewardCard('name');
        if (ok) {
          showToast('초대 링크 복사 완료! 친구가 링크를 1번 누르면 비밀 보상이 열려요');
          GA.track('copy_name_link', { method: method || 'copy' });
          if (btn) {
            const prev = btn.innerHTML;
            const iconOnly = btn.classList.contains('btn-soft');
            btn.innerHTML = iconOnly ? ICO.check : `${ICO.check} 복사 완료`;
            setTimeout(() => { if (btn.isConnected) btn.innerHTML = prev; }, 2200);
          }
        } else {
          if (linkInput) { linkInput.focus(); linkInput.select(); }
          showToast('링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
        }
        return ok;
      }
      unlockReward('name');
      if (ok) {
        showToast('링크 복사 완료! 비밀 보상이 열렸어요 ✨');
        GA.track('copy_name_link', { method: method || 'copy' });
        if (btn) {
          const prev = btn.innerHTML;
          const iconOnly = btn.classList.contains('btn-soft');
          btn.innerHTML = iconOnly ? ICO.check : `${ICO.check} 복사 완료`;
          setTimeout(() => { if (btn.isConnected) btn.innerHTML = prev; }, 2200);
        }
      } else {
        if (linkInput) { linkInput.focus(); linkInput.select(); }
        showToast('링크가 만들어졌어요. 길게 눌러 복사해 주세요.');
      }
      return ok;
    }
    rewardCtl.name = {
      copy: (btn, method) => copyNameLink(btn, method),
      check: () => checkPending('name', true)
    };
    bindRewardButton('name');
    mountAdSlot();

    const btnTop = $('#btnNameInviteTop');
    if (btnTop) btnTop.addEventListener('click', () => copyNameLink(btnTop, 'top'));
    const btnCopyN = $('#btnNameCopy');
    if (btnCopyN) btnCopyN.addEventListener('click', () => copyNameLink(btnCopyN, 'copy'));

    const storyFlow = mountStoryStudio({
      build: () => SajuCard.makeName(res, { url: SHARE_URL_TEXT }),
      onSaved: () => {
        GA.track('save_story_card', { type: 'name', score: res.score });
        bt('story_saved', { nick: pairName(res.aName, res.bName), detail: '천생연분 카드', mode: 'name' });
      },
      shareTitle: `${res.aName} × ${res.bName} 이름 천생연분`,
      shareText: `이름만으로 보는 2027 천생연분 ${res.score}% — 우리 이름 궁합 확인해 봐!`
    });
    const btnStory = $('#btnNameStory');
    if (btnStory) btnStory.addEventListener('click', () => { storyFlow.share(btnStory); });

    mountTalismanStudio({
      mode: 'name',
      kind: 'luck',
      char: 'mint',
      name: res.aName,
      wish: `${res.aName} × ${res.bName} 천생연분`,
      shareTitle: `${res.aName} × ${res.bName} 2027 행운 부적`,
      shareText: '2027 정미년 나만의 행운 부적 — 재미로 보는 신년 운세',
      onSaved: (st) => {
        GA.track('save_story_card', { type: 'talisman', kind: st.kind, char: st.char });
        bt('story_saved', { nick: pairName(res.aName, res.bName), detail: talismanLabel(st.kind), mode: 'name' });
      }
    });

    const restart = $('#btnNameRestart');
    if (restart) restart.addEventListener('click', () => { renderHome({ mode: 'name' }); window.scrollTo({ top: 0, behavior: 'auto' }); });
    const navRestart = $('#btnResultRestart');
    if (navRestart) navRestart.addEventListener('click', () => { renderHome({ mode: 'name' }); window.scrollTo({ top: 0, behavior: 'auto' }); });
    const toSaju = $('#btnNameToSaju');
    if (toSaju) toSaju.addEventListener('click', () => { clearInviteUrl(); renderHome({ mode: 'saju' }); window.scrollTo({ top: 0, behavior: 'auto' }); });
    const home = $('#btnNameHome');
    if (home) home.addEventListener('click', () => {
      clearInviteUrl();
      state.inviter = null; state.inviterReport = null; state.nameInviter = null;
      renderHome({ mode: 'saju' });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    GA.track('view_name_result', { score: res.score, band: res.bandKey });
    bt('name_run', { nick: pairName(res.aName, res.bName), mode: 'name' });
    initReveal();
  }

  /* =========================================================
     COMPAT (초대 링크로 들어온 사람의 화면 — 초대자 생년월일 비노출)
     ========================================================= */
  function renderCompat(comp) {
    disposeStoryStudio();
    disposeTalismanStudio();
    state.view = 'compat';
    document.title = `${comp.aName} × ${comp.bName} 2027 궁합 · 2027 신년 사주`;
    const A = comp.A, B = comp.B;
    const R = 74, CIRC = 2 * Math.PI * R;
    const domPct = (X) => {
      const idx = X.elements.items.findIndex(x => x.key === X.elements.dominant);
      return Math.round(X.elements.pct[idx]);
    };
    const duo = `
      <div class="duo-card">
        <div class="emblem emblem-sm">${SYM.svg(A.dayMaster.stem, 56)}</div>
        <div class="duo-name">${esc(comp.aName)}</div>
        <div class="duo-desc">${esc(A.dayMaster.easyTitle)}<br>${esc(A.zodiac.animal)}띠<br>${esc(elKo(A.elements.dominant))} ${domPct(A)}% · 부족한 건 ${esc(elKo(A.elements.lacking))}</div>
      </div>
      <div class="duo-card">
        <div class="emblem emblem-sm">${SYM.svg(B.dayMaster.stem, 56)}</div>
        <div class="duo-name">${esc(comp.bName)}</div>
        <div class="duo-desc">${esc(B.dayMaster.easyTitle)}<br>${esc(B.zodiac.animal)}띠<br>${esc(elKo(B.elements.dominant))} ${domPct(B)}% · 부족한 건 ${esc(elKo(B.elements.lacking))}</div>
      </div>`;

    view.innerHTML = `
      <section class="compat">
        ${resultNavHTML('compat')}
        <div class="compat-hero">
          <div class="eyebrow">2027 궁합 · 초대 링크로 열림</div>
          <h1 class="compat-names"><span>${esc(comp.aName)}</span><span class="x">×</span><span>${esc(comp.bName)}</span></h1>
          <p class="compat-meta">${esc(comp.aName)}님 (${esc(A.dayMaster.easyTitle)} · ${esc(A.zodiac.animal)}띠)이 보낸 초대 링크로 열었어요</p>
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

        <div class="duo reveal in">${duo}</div>

        ${storyStudioHTML('couple')}

        ${talismanStudioHTML({ name: comp.bName, wish: `${comp.aName} × ${comp.bName} 2027 케미` })}

        <div class="card reveal" style="--d:60ms">
          <div class="card-label">2027 같이 터지는 달 <span class="en">TOGETHER</span></div>
          ${comp.togetherMonths.map(tm => `<div class="month-item">
            <div class="month-big">${tm.m}월<small>${tm.score}점</small></div>
            <div class="month-line">${esc(tm.line.replace(/^\d+월(\([^)]*\))?\s*—\s*/, ''))}</div>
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

        <div class="compat-actions reveal in" style="--d:120ms">
          <button class="btn btn-gold" id="btnStoryCouple" type="button">${ICO.share} 인스타·카톡 공유하기</button>
          <button class="btn btn-ghost" id="btnMySaju" type="button">내 2027 사주도 보기</button>
        </div>

        <p class="compat-note">${ICO.shield}<span>${esc(comp.aName)}님의 생일 숫자는 화면에 안 보여요.</span></p>

        <div class="ad-slot" id="adSlot" hidden></div>

        <div class="bottom-nav">
          <button class="link-btn" id="btnHome" type="button">처음으로</button>
        </div>
      </section>`;

    mountAdSlot();
    initReveal();
    requestAnimationFrame(() => {
      setTimeout(() => {
        const fg = $('#ringFg');
        if (fg) fg.style.strokeDashoffset = String(CIRC * (1 - Math.min(1, comp.score / 100)));
      }, 180);
    });
    GA.track('view_compat_result', { score: comp.score, band: comp.band });
    bt('compat_run', { nick: pairName(comp.aName, comp.bName), mode: 'compat' });

    const storyFlow = mountStoryStudio({
      build: () => SajuCard.makeCouple(comp, { url: SHARE_URL_TEXT }),
      onSaved: () => {
        GA.track('save_story_card', { type: 'couple', score: comp.score });
        bt('story_saved', { nick: pairName(comp.aName, comp.bName), detail: '궁합 카드', mode: 'couple' });
      },
      shareTitle: `${comp.aName} × ${comp.bName} 2027 궁합`,
      shareText: '우리 둘의 2027 케미 점수 확인해 봐! 재미로 보는 신년 궁합'
    });
    const btnStory = $('#btnStoryCouple');
    if (btnStory) btnStory.addEventListener('click', () => { storyFlow.share(btnStory); });

    mountTalismanStudio({
      mode: 'couple',
      kind: 'luck',
      char: 'mint',
      name: comp.bName,
      wish: `${comp.aName} × ${comp.bName} 2027 케미`,
      shareTitle: `${comp.aName} × ${comp.bName} 2027 행운 부적`,
      shareText: '2027 정미년 나만의 행운 부적 — 재미로 보는 신년 운세',
      onSaved: (st) => {
        GA.track('save_story_card', { type: 'talisman', kind: st.kind, char: st.char });
        bt('story_saved', { nick: pairName(comp.aName, comp.bName), detail: talismanLabel(st.kind), mode: 'couple' });
      }
    });

    const btnMy = $('#btnMySaju');
    if (btnMy) btnMy.addEventListener('click', () => {
      clearInviteUrl();
      state.inviter = null; state.inviterReport = null; state.compat = null;
      renderHome();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    const goHome = () => {
      clearInviteUrl();
      state.inviter = null; state.inviterReport = null; state.compat = null;
      renderHome();
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const home = $('#btnHome');
    if (home) home.addEventListener('click', goHome);
    const navBack = $('#btnResultRestart');
    if (navBack) navBack.addEventListener('click', goHome);
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function boot() {
    const brand = $('#brandHome');
    if (brand) brand.addEventListener('click', () => {
      clearInviteUrl();
      state.inviter = null; state.inviterReport = null; state.nameInviter = null; state.compat = null;
      renderHome({ mode: 'saju' });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    const params = new URLSearchParams(location.search);
    const refParam = params.get('r');

    initVia(params).catch(() => {}).then(() => {
      bt('page_view', {});
      if (refParam && LIVE_LOCK && /^[A-Za-z0-9]{6,12}$/.test(refParam) && (params.get('n') || params.get('c'))) {
        // 친구가 초대 링크(?c= 또는 ?n= + &r=)를 실제로 열었을 때 서버에 클릭을 기록
        try { BACKEND.clickInvite(refParam, { via: getVia() }).catch(() => {}); } catch (e) { /* ignore */ }
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (pendingInvite.saju && rewardStateFor('saju') === 'pending') checkPending('saju', false);
      if (pendingInvite.name && rewardStateFor('name') === 'pending') checkPending('name', false);
    });

    const nCode = params.get('n');
    if (nCode) {
      const nm = (typeof SajuName !== 'undefined') ? SajuName.decodeName(nCode) : null;
      if (nm) {
        state.nameInviter = nm;
        renderHome({ mode: 'name' });
        return;
      }
      showToast('초대 링크가 올바르지 않아요. 이름 천생연분부터 볼까요?');
      clearInviteUrl();
      renderHome({ mode: 'name' });
      return;
    }
    const code = params.get('c');
    if (code) {
      const inv = Saju.decodeInvite(code);
      if (inv) {
        try {
          state.inviter = inv;
          state.inviterReport = Saju.calcReport(inv);
          renderHome({ mode: 'saju' });
          return;
        } catch (e) {
          state.inviter = null; state.inviterReport = null;
        }
      }
      showToast('초대 링크가 올바르지 않아요. 내 사주부터 볼까요?');
      clearInviteUrl();
    }
    const modeParam = String(params.get('mode') || '').toLowerCase();
    if (modeParam === 'talisman') { renderHome({ mode: 'talisman' }); return; }
    if (modeParam === 'name') { renderHome({ mode: 'name' }); return; }
    renderHome({ mode: 'saju' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
