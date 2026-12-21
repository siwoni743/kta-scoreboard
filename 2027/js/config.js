/* =========================================================
   2027 신년 사주 · 궁합 — 설정 & GA4 이벤트 헬퍼
   ---------------------------------------------------------
   GA4를 켜려면 아래 GA_MEASUREMENT_ID 에 발급받은 ID
   (예: 'G-XXXXXXXXXX')만 넣으면 됩니다.
   - ID가 있으면 gtag 스크립트를 자동으로 불러오고 주요 이벤트가 전송됩니다.
   - 비어 있으면 네트워크 요청 없이 모든 이벤트를 조용히 스킵합니다.

   전송 이벤트
   - view_result        내 2027 사주 결과 화면 진입
   - save_story_card    스토리 카드 PNG 저장 (single / couple)
   - copy_compat_link   궁합 초대 링크 복사·공유 (top / make / copy / share / noble)
   - view_compat_result 궁합 결과 화면 진입
   ========================================================= */
window.SAJU_CONFIG = {
  GA_MEASUREMENT_ID: '' // 예: 'G-XXXXXXXXXX'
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
