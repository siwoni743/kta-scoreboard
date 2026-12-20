# MVP 당구클럽 · Roblox 미리보기 (Three.js)

`MVP_Billiard_Club.rbxlx` (Roblox XML Place) 를 브라우저에서 **그대로 파싱** 해 3D로 보여 주는 미리보기 뷰어입니다.
Roblox Studio 없이도 `.rbxlx` 안의 Part(위치·크기·회전·색상·재질·Transparency)와 SurfaceGui/TextLabel 텍스트가 어떻게 생겼는지 확인할 수 있습니다.

- **라이브 URL**: https://siwoni743.github.io/kta-scoreboard/highrun-roblox-preview/
- **고정 뷰 (스크린샷용)**
  - `?view=hall` — 홀 전체 전경 (서쪽 카운터 앞에서 동쪽 창가·북쪽 벽을 바라보는 시점)
  - `?view=fp` — 1번 테이블 1인칭 플레이 시점 (1인칭 큐대 + PlayHud 미리보기)
  - `?view=counter` — INFORMATION 카운터 · 장갑 바구니 · 요금표 · 학생할인 · 만취손님 입장불가 · 해바라기 문 · 유리 출입문
  - `?view=cuesco` — CUESCO 스코어보드 + 대각선 카메라 리플레이 뷰포트 (`ReplayCamera` 기준 CFrame)
  - `?view=home` — CUESCO 태블릿 홈 화면
- **자유 뷰어**: 파라미터 없이 열면 도구막대가 나오고 드래그(360° 회전) · 휠(확대/축소)로 돌려 볼 수 있습니다.

## v13 극사실주의(4D 느낌) 렌더링

- **톤매핑·그림자**: `ACESFilmicToneMapping` + `PCFSoftShadowMap` (키 라이트 2048 그림자 맵 + 접촉 AO 디스크)
- **PMREM 실내 환경맵**: 천장 LED 줄·앰버 펜던트·베이지 바닥·파란 천이 반영된 절차적 실내 환경(`buildIndoorEnvironment`)을
  `PMREMGenerator.fromScene` 으로 구워 대리석·당구공·금속·유리에 반사
- **절차적 PBR 텍스처**(모두 캔버스 생성, 외부 이미지 없음):
  - 흰/황토 **파벽돌** — 컬러맵 + 범프맵(입체 요철), 4 studs 타일 (월드 UV 스케일)
  - 베이지 **대리석 타일 바닥** — 대리석 결 베인 컬러맵 + roughnessMap + 범프맵, `roughness 0.26 · metalness 0.08 · clearcoat 0.45`
    + **평면 반사 오버레이**(`createFloorReflection`: 가상 카메라로 장면을 한 번 더 렌더해 흐릿한(밉맵 바이어스) 반사로 합성 → 당구대·LED가 바닥에 은은하게 비침)
  - 파란 **시모니스 천** — 직조 노이즈 컬러맵 + 범프맵 + sheen(천 광택)
  - **우드 그레인**(카운터·책장·큐 거치대 등), **천장 텍스 패널**(흡음공 + 이음매), **창밖 어두운 밤**(도시 불빛 보케)
  - **당구공** — `clearcoat 1.0 · roughness 0.05` 유리알 광택 + 천 위 접촉 AO 그림자
  - **LED 발광 줄** — Neon emissive + additive 글로우 헤일로, 유리(`MeshPhysicalMaterial`) 반사
- **1인칭 큐대 뷰모델**: 우드 그레인 버트(락카 clearcoat) · 골드 링 · 실버 조인트 · 라이트 메이플 샤프트 · 아이보리 페룰 ·
  가죽 팁 + 파란 쵸크 가루(가루 입자·쵸크 묻은 끝면)
- 사진 느낌의 아주 옅은 **비네트**(`#vignette`) 오버레이

## 파일

```
index.html               # 캔버스 · 오버레이(CUESCO UI / 홈 / 1인칭 HUD) 마크업
css/style.css            # 스타일
js/place.js              # .rbxlx 파서 (Item 트리 → Three.js 메쉬 + 절차적 PBR 재질 + SurfaceGui 캔버스 텍스트 + 실내 환경맵)
js/preview.js            # 뷰 프리셋 · 궤도 카메라 · 1인칭 큐대 · 바닥 반사 · CUESCO 리플레이 캔버스
vendor/three.module.min.js  # Three.js r160 (저장소 번들, 외부 CDN 없음)
MVP_Billiard_Club.rbxlx  # work/mvp-billiard-roblox 의 최신 빌드 복사본
```

## 주의

- 이 미리보기는 `.rbxlx` 의 **XML 구조(파트·텍스트)** 를 재현한 것입니다. Roblox Studio의 실제 물리·조명·스크립트 실행 결과가 아닙니다.
- `?view=cuesco` 의 스코어보드/리플레이 UI는 StarterGui `CuescoGui` 의 구조를 HTML/CSS로 재현한 시뮬레이션 프리뷰이고,
  리플레이 뷰포트 화면만 `.rbxlx` 의 `Table_1/ReplayCamera` CFrame 을 사용해 Three.js로 실제 렌더링합니다.
- 배포: `python3 work/deploy-roblox-preview.py <버전>` → `work/kta-scoreboard-gh/highrun-roblox-preview/` 에 복사 후 `main` 에 푸시 (기존 `highrun/` 폴더는 건드리지 않음).
