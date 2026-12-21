/* =========================================================
   2027 신년 사주 — 백엔드 연동 헬퍼 (Vercel Serverless + Upstash Redis)
   - Vercel 배포(.vercel.app / localhost)에서만 활성화됩니다.
   - GitHub Pages 같은 정적 호스팅에서는 모든 함수가 조용히 비활성화되고
     기존(즉시 잠금해제) 동작으로 자동 폴백합니다.
   - 개인 생년월일·사주 데이터는 서버로 보내지 않습니다. 이름은 전체(최대 40자)와 짧은 세부 라벨만 보냅니다.
   ========================================================= */
window.SajuBackend = (() => {
  'use strict';
  const VIEWER_KEY = 'saju2027-viewer-v1';
  const EXCLUDE_KEY = 'unse27_exclude_me';
  const host = (typeof location !== 'undefined') ? location.hostname : '';
  const ENABLED = /\.vercel\.app$/i.test(host) || host === 'localhost' || host === '127.0.0.1';

  /* 관리자 본인 기기 여부 — admin.html 로그인 시 localStorage에 '1'로 저장, 토글 가능 */
  function isExcluded() {
    try { return localStorage.getItem(EXCLUDE_KEY) === '1'; } catch (e) { return false; }
  }

  function viewerId() {
    let v = '';
    try { v = localStorage.getItem(VIEWER_KEY) || ''; } catch (e) { /* ignore */ }
    if (!v) {
      v = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(VIEWER_KEY, v); } catch (e) { /* ignore */ }
    }
    return v;
  }

  async function request(path, options) {
    const res = await fetch(path, Object.assign({
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store'
    }, options || {}));
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok || (data && data.ok === false)) {
      const err = new Error((data && data.error) || ('HTTP ' + res.status));
      err.status = res.status;
      throw err;
    }
    if (!data) {
      const err = new Error('empty_response');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /* 이벤트 전송 (실패해도 조용히 무시) — 통계 제외 기기는 아예 보내지 않음 */
  function track(event, params) {
    if (!ENABLED || isExcluded()) return;
    try {
      fetch('/api/track', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event,
          viewerId: viewerId(),
          nick: (params && params.nick) || '',
          detail: (params && params.detail) || '',
          via: (params && params.via) || '',
          mode: (params && params.mode) || ''
        })
      }).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  /* 새 초대 코드 발급 → { ok, r, invite } */
  async function createInvite(opts) {
    if (isExcluded()) return { ok: false, excluded: true };
    return request('/api/invite', {
      method: 'POST',
      body: JSON.stringify({
        mode: opts && opts.mode,
        ownerName: (opts && opts.ownerName) || '',
        via: (opts && opts.via) || '',
        viewerId: viewerId()
      })
    });
  }

  /* 초대 상태 확인 → { ok, r, mode, clicks, unlocked } */
  async function getInvite(r) {
    if (isExcluded()) return { ok: true, excluded: true, unlocked: false, clicks: 0 };
    return request('/api/invite?r=' + encodeURIComponent(r), { method: 'GET' });
  }

  /* 친구가 링크를 열었을 때 클릭 기록 */
  async function clickInvite(r, opts) {
    if (isExcluded()) return { ok: true, excluded: true, counted: false };
    return request('/api/invite?action=click', {
      method: 'POST',
      body: JSON.stringify({ r, via: (opts && opts.via) || '', viewerId: viewerId() })
    });
  }

  return { enabled: ENABLED, viewerId, isExcluded, track, createInvite, getInvite, clickInvite };
})();
