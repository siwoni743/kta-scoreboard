# MVP 당구클럽 · Roblox 미리보기 (Three.js) · v14

`MVP_Billiard_Club.rbxlx` (Roblox XML Place) 를 브라우저에서 **그대로 파싱** 해 3D로 보여 주는 미리보기 뷰어입니다.
Roblox Studio 없이도 `.rbxlx` 안의 Part(위치·크기·회전·색상·재질·Transparency)와 SurfaceGui/TextLabel 텍스트가 어떻게 생겼는지 확인할 수 있습니다.

- **라이브 URL**: https://siwoni743.github.io/kta-scoreboard/highrun-roblox-preview/
- **고정 뷰 (스크린샷용)**
  - `?view=hall` — 홀 전체 전경 (v14 실제 비율 테이블 6대 + 작은 공)
  - `?view=fp` — 1번 테이블 **집중 모드** 1인칭 플레이 시점 — **실시간 3D 공 궤도 가이드**(1차 진행선·고스트볼·적구 방향 화살표·쿠션 1차/2차 반사선), 상단 바, 당구공 모양 당점 UI, 파워/샷, 미니맵, `🔊 테스트 샷 사운드` 버튼
  - `?view=counter` — INFORMATION 카운터 · 요금표 · 학생할인 · 만취손님 입장불가 · 해바라기 문 · 유리 출입문
  - `?view=cuesco` — CUESCO 스코어보드 + 대각선 카메라 리플레이 뷰포트 (`ReplayCamera` 기준 CFrame, 실제 비율 테이블)
  - `?view=home` — CUESCO 태블릿 홈 화면
  - `?view=shop` — v14 큐대 상점 모달 **🎁 큐대 뽑기(상자)** 탭 (확률 공개 · 1회/10연 버튼 클릭 시 결과 데모)
  - `?view=shop&tab=vip` — v14 큐대 상점 모달 **👑 VIP 패스** 탭 (혜택 · 구매/확인 · 2쿠션 토글 · Robux 상품)
- **자유 뷰어**: 파라미터 없이 열면 도구막대가 나오고 드래그(360° 회전) · 휠(확대/축소) · 상단 버튼으로 뷰 전환.

## v14 반영 내용

- **실제 비율**: `.rbxlx` 의 새 테이블(플레이 천 12×6 · 프레임 14×8 studs · 천 높이 2.60)과 **공 직경 0.32 studs** 를 그대로 렌더링.
  접촉 AO 디스크도 공 크기에 맞춰 축소(`size[0] * 1.85`), `ReplayCamera` 도 새 스케일.
- **집중 모드 미리보기 (`?view=fp`)**: Roblox 클라이언트와 같은 규칙으로 **1번 테이블 + 그 테이블의 스탠드/의자 + 홀 껍데기(바닥·벽·천장·LED·창문·문·조명)** 만 남기고
  다른 테이블 5대 · 카운터 · 소품 · 현수막/표지판(SurfaceGui 메쉬 포함)을 로컬 숨김 (`applyPreviewFocus`).
- **실시간 3D 공 궤도 가이드**: `BilliardPhysics.predictAim` 을 JS 로 포팅(`computeAim`)해
  · 1차 진행선(시안) · 충돌 지점 **고스트볼**(반투명 공 + 와이어프레임 + 글로우) · **적구 방향 화살표**(앰버 + 화살촉·1차 반사선)
  · **쿠션 반사 1차(마젠타) · 2차(골드) 궤도선** + 반사 지점 마커 를 Three.js 실린더 라인/구체 메쉬로 렌더링.
  `?view=fp` 프리셋은 큐볼(-33.4, 11.0) 뒤에서 옐로우볼(-34.8, 9.0)을 5° 컷으로 조준하는 시점이라 고스트볼·적구 방향·1·2차 쿠션 반사가 모두 한 화면에 보입니다.
- **Web Audio (아라미스 페놀릭 사운드)**: `BilliardAudio` — 2.2~12kHz 고주파 공명 partial + 1.1kHz/640Hz 묵직한 바디 + 고역 노이즈 클릭으로
  페놀릭 당구공 특유의 맑고 묵직한 "틱" 을 합성합니다. `🔊 테스트 샷 사운드 (Web Audio)` 버튼(또는 `샷 (Space 길게)` 클릭)은
  큐 스트로크(뒤로 빼기 → 찌르기) + 쵸크 가루 파티클 + 큐 타격 → 공 충돌 → 쿠션 → 2차 충돌 사운드 시퀀스를 재생합니다.
  (우측 상단 `🔊 소리 ON/OFF` 토글, 스코어/파울/레벨업/클릭 합성음 포함)
- **상단 바·당구공 당점 UI**: `#fp-hud` 오버레이를 v14 Roblox HUD 와 동일하게 —
  좌상단 LV/XP/코인/큐대 + `👑 VIP · 코인/XP 2배`, 상단 바(`📱 CUESCO · 🏪 상점 · 📷 카메라 · 🔊 소리 ON · 🎯 2쿠션 ON · ✕ 나가기`),
  상단 안내문·집중 모드 배지·범례, 좌하단 **원형 당구공 당점 UI**(CSS 방사형 그라데이션 + 하이라이트 + 빨간 타격점), 우하단 파워/샷, 우상단 미니맵.
- **상점 3탭 미리보기**: `?view=shop` / `?view=shop&tab=vip` — 뽑기 상자 확률표(전설 3% · 영웅 13% · 레어 30% · 일반 54%)·결과창·1회/10연 버튼(클릭 시 결과 데모·합성음), VIP 혜택·구매/확인·2쿠션 토글·Robux 상품.

## v13 극사실주의 렌더링 (유지)

- `ACESFilmicToneMapping` + `PCFSoftShadowMap` (키 라이트 2048 그림자 + 접촉 AO), `PMREMGenerator.fromScene` 절차적 실내 환경맵
- 절차적 PBR 텍스처(파벽돌·대리석 타일+평면 반사 오버레이·시모니스 천·우드 그레인·천장 텍스·창밖 어두운 밤·LED 발광)
- 1인칭 큐대 뷰모델(우드 그레인 버트·골드 링·실버 조인트·아이보리 페룰·가죽 팁·쵸크 가루), 옅은 비네트

## 파일

```
index.html               # 캔버스 · 오버레이(CUESCO UI / 홈 / 1인칭 HUD v14 / 상점 3탭)
css/style.css            # 스타일 (v14 HUD·상점·당구공 당점 UI)
js/place.js              # .rbxlx 파서 (Item 트리 → Three.js 메쉬 + 절차적 PBR 재질 + SurfaceGui 캔버스 텍스트 + 실내 환경맵)
js/preview.js            # 뷰 프리셋 · 궤도 카메라 · 1인칭 큐대 · 집중 모드 · 공 궤도 가이드 · Web Audio · 상점 뷰
vendor/three.module.min.js  # Three.js r160 (저장소 번들, 외부 CDN 없음)
MVP_Billiard_Club.rbxlx  # work/mvp-billiard-roblox 의 최신 빌드 복사본
```

## 주의

- 이 미리보기는 `.rbxlx` 의 **XML 구조(파트·텍스트)** 를 재현한 것입니다. Roblox Studio의 실제 물리·조명·스크립트 실행 결과가 아닙니다.
- `?view=fp` 의 공 궤도 가이드는 Roblox 클라이언트 `BilliardPhysics.predictAim` 과 같은 알고리즘을 JS 로 포팅해 그린 것이며,
  실제 Roblox 에서는 `BilliardClient.client.luau` 가 Neon 파트(라인·고스트볼·화살표·마커)로 같은 것을 그립니다.
- `?view=cuesco` 의 스코어보드/리플레이 UI는 StarterGui `CuescoGui` 구조를 HTML/CSS로 재현한 시뮬레이션 프리뷰이고, 리플레이 뷰포트만 Three.js로 실제 렌더링합니다.
- 배포: `python3 work/deploy-roblox-preview.py <버전>` → `work/kta-scoreboard-gh/highrun-roblox-preview/` 에 복사 후 커밋·푸시 (기존 `highrun/` 폴더는 건드리지 않음).
