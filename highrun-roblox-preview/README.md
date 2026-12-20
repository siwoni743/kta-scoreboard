# MVP 당구클럽 · Roblox 미리보기 (Three.js)

`MVP_Billiard_Club.rbxlx` (Roblox XML Place) 를 브라우저에서 **그대로 파싱** 해 3D로 보여 주는 미리보기 뷰어입니다.
Roblox Studio 없이도 `.rbxlx` 안의 Part(위치·크기·회전·색상·재질·Transparency)와 SurfaceGui/TextLabel 텍스트가 어떻게 생겼는지 확인할 수 있습니다.

- **라이브 URL**: https://siwoni743.github.io/kta-scoreboard/highrun-roblox-preview/
- **고정 뷰 (스크린샷용)**
  - `?view=hall` — 홀 전체 전경
  - `?view=fp` — 1번 테이블 1인칭 플레이 시점 (1인칭 큐대 + PlayHud 미리보기)
  - `?view=counter` — INFORMATION 카운터 · 장갑 바구니 · 요금표 · 만취손님 입장불가 · 해바라기 문
  - `?view=cuesco` — CUESCO 스코어보드 + 대각선 카메라 리플레이 뷰포트 (`ReplayCamera` 기준 CFrame)
  - `?view=home` — CUESCO 태블릿 홈 화면
- **자유 뷰어**: 파라미터 없이 열면 도구막대가 나오고 드래그(360° 회전) · 휠(확대/축소)로 돌려 볼 수 있습니다.

## 파일

```
index.html               # 캔버스 · 오버레이(CUESCO UI / 홈 / 1인칭 HUD) 마크업
css/style.css            # 스타일
js/place.js              # .rbxlx 파서 (Item 트리 → Three.js 메쉬 + SurfaceGui 캔버스 텍스트)
js/preview.js            # 뷰 프리셋 · 궤도 카메라 · 1인칭 큐대 · CUESCO 리플레이 캔버스
vendor/three.module.min.js  # Three.js r160 (저장소 번들, 외부 CDN 없음)
MVP_Billiard_Club.rbxlx  # work/mvp-billiard-roblox 의 최신 빌드 복사본
```

## 주의

- 이 미리보기는 `.rbxlx` 의 **XML 구조(파트·텍스트)** 를 재현한 것입니다. Roblox Studio의 실제 물리·조명·스크립트 실행 결과가 아닙니다.
- `?view=cuesco` 의 스코어보드/리플레이 UI는 StarterGui `CuescoGui` 의 구조를 HTML/CSS로 재현한 시뮬레이션 프리뷰이고,
  리플레이 뷰포트 화면만 `.rbxlx` 의 `Table_1/ReplayCamera` CFrame 을 사용해 Three.js로 실제 렌더링합니다.
- 배포: `python3 work/deploy-roblox-preview.py <버전>` → `work/kta-scoreboard-gh/highrun-roblox-preview/` 에 복사 후 `main` 에 푸시 (기존 `highrun/` 폴더는 건드리지 않음).
