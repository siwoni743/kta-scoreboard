/* =========================================================
   2027 신년 사주 · 궁합 — 설정 & GA4 이벤트 헬퍼
   ---------------------------------------------------------
   GA4를 켜려면 아래 GA_MEASUREMENT_ID 에 발급받은 ID
   (예: 'G-XXXXXXXXXX')만 넣으면 됩니다.
   - ID가 있으면 gtag 스크립트를 자동으로 불러오고 주요 이벤트가 전송됩니다.
   - 비어 있으면 네트워크 요청 없이 모든 이벤트를 조용히 스킵합니다.

   전송 이벤트
   - view_result        내 2027 사주 결과 화면 진입
   - save_story_card    스토리 카드 PNG 저장 (single / couple / name)
   - copy_compat_link   궁합 초대 링크 복사·공유 (top / make / copy / share / noble / reward)
   - copy_name_link     이름 천생연분 초대 링크 복사·공유 (top / copy / reward / share_again)
   - view_compat_result 궁합 결과 화면 진입
   - view_name_result   이름 천생연분 결과 화면 진입
   - affiliate_click    제휴(개운 아이템) 링크 클릭
   ========================================================= */
window.SAJU_CONFIG = {
  GA_MEASUREMENT_ID: '', // 예: 'G-XXXXXXXXXX'

  /* ---------- 수익화(광고·제휴) 슬롯 — 비워 두면 화면에 아무것도 안 뜹니다 ---------- */
  // 카카오 애드핏 광고 단위 ID (예: 'DAN-xxxxxxxx'). 값이 있으면 결과 화면 하단에 배너가 자동으로 붙어요.
  ADFIT_UNIT_ID: '',
  // 구글 애드센스 클라이언트 ID (예: 'ca-pub-0000000000000000'). 값이 있으면 애드센스 배너 슬롯도 함께 준비돼요.
  ADSENSE_CLIENT: '',
  // 쿠팡 파트너스 등 제휴 링크로 연결할 '2027 개운 아이템' 배열.
  // 예: [{ label: '초록색 행운 키링', url: 'https://link.coupang.com/a/xxxx', note: '초록색 · 행운의 색' }]
  // 값이 있으면 사주 결과의 행운 아이템 섹션에 '2027 개운 아이템 보러가기 →' 버튼이 붙어요.
  AFFILIATE_ITEMS: []
};

const SajuGA = (() => {
  'use strict';
  const conf = window.SAJU_CONFIG || {};
  const id = String(conf.GA_MEASUREMENT_ID || '').trim();
  let booted = false;

  function init() {
    if (!id || booted || typeof document === 'undefined') return;
    booted = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, { send_page_view: true });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  function track(name, params) {
    if (!id) return; // 측정 ID가 비어 있으면 조용히 스킵
    init();
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, Object.assign({ app: 'saju2027' }, params || {}));
    }
  }

  if (id) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return { GA_MEASUREMENT_ID: id, enabled: !!id, init, track };
})();
if (typeof window !== 'undefined') window.SajuGA = SajuGA;

/* =========================================================
   SajuMonetize — 광고(애드핏·애드센스)와 제휴 링크 슬롯 도우미
   - SAJU_CONFIG 값이 비어 있으면 아무것도 렌더링하지 않습니다.
   ========================================================= */
const SajuMonetize = (() => {
  'use strict';
  const conf = () => (typeof window !== 'undefined' && window.SAJU_CONFIG) ? window.SAJU_CONFIG : {};

  function affiliateItems() {
    const raw = conf().AFFILIATE_ITEMS;
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((it) => {
      if (!it) return;
      if (typeof it === 'string') {
        if (/^https?:\/\//i.test(it)) out.push({ label: '2027 개운 아이템', url: it, note: '' });
        return;
      }
      const url = String(it.url || it.link || '').trim();
      if (!/^https?:\/\//i.test(url)) return;
      out.push({
        label: String(it.label || it.name || '2027 개운 아이템').trim(),
        url,
        note: String(it.note || it.desc || '').trim()
      });
    });
    return out;
  }

  function adfitUnit() { return String(conf().ADFIT_UNIT_ID || '').trim(); }
  function adsenseClient() { return String(conf().ADSENSE_CLIENT || '').trim(); }
  function hasAds() { return !!(adfitUnit() || adsenseClient()); }

  let adsenseLoaded = false;
  function loadScript(src, attrs) {
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.async = true;
      s.src = src;
      if (attrs) Object.keys(attrs).forEach(k => s.setAttribute(k, attrs[k]));
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  // 슬롯 컨테이너 안에 광고를 붙입니다. (설정이 비어 있으면 컨테이너를 숨긴 채 둡니다)
  function mountAdSlot(el) {
    if (!el) return;
    const unit = adfitUnit();
    const client = adsenseClient();
    if (!unit && !client) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<div class="ad-label">광고 · AD</div><div class="ad-body"></div>';
    const body = el.querySelector('.ad-body');

    if (unit) {
      const box = document.createElement('div');
      box.className = 'adfit-wrap';
      const ins = document.createElement('ins');
      ins.className = 'kakao_ad_area';
      ins.style.display = 'none';
      ins.setAttribute('data-ad-unit', unit);
      ins.setAttribute('data-ad-width', '320');
      ins.setAttribute('data-ad-height', '100');
      box.appendChild(ins);
      body.appendChild(box);
      // ba.min.js는 페이지 로드 시점의 .kakao_ad_area를 스캔하므로 새 스크립트로 다시 붙여 줍니다.
      const old = document.querySelector('script[data-adfit="1"]');
      if (old) old.remove();
      const s = document.createElement('script');
      s.async = true; s.dataset.adfit = '1';
      s.src = 'https://t1.daumcdn.net/kas/static/ba.min.js?ts=' + Date.now();
      document.head.appendChild(s);
    }

    if (client) {
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', client);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      body.appendChild(ins);
      if (!adsenseLoaded) {
        adsenseLoaded = true;
        loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client), { crossorigin: 'anonymous' });
      }
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* ignore */ }
    }
  }

  return { affiliateItems, adfitUnit, adsenseClient, hasAds, mountAdSlot };
})();
if (typeof window !== 'undefined') window.SajuMonetize = SajuMonetize;
