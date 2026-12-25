# 경성 독립투사 3D — 1928 경성 누아르 액션 (Three.js + Rapier 3D)

`https://sens2076-coder.github.io/apptech/gyeongseong/`

비 오는 1928년 밤의 경성(종로·총독부·보안관청 별관·파고다공원·경성역)을 무대로, 기와지붕과 등불이 번지는 3D 거리에서 금빛 베기 콤보·권총 제압·연막탄·클래식 세단 추격전을 펼치는 3/4 시점 액션 RPG입니다.

- **렌더링**: Three.js `0.170.0` (jsDelivr, importmap) — WebGPU 자동 감지(`navigator.gpu.requestAdapter()` + `three/webgpu`의 `WebGPURenderer`) → 미지원 시 `WebGLRenderer`(ACESFilmicToneMapping, PCFSoftShadowMap) 폴백. 활성 백엔드는 `window.Gyeongseong.getState().rendererBackend`로 확인.
- **물리**: Rapier 3D `@dimforge/rapier3d-compat@0.14.0` (WASM 내장 ESM) — 정적 건물·담장·목책·가로등·나무·화단 콜라이더, 키네마틱 캐릭터(캡슐 + `KinematicCharacterController`), 키네마틱 전차·자동차, 다이내믹 나무상자·기름통(임펄스·회전으로 흩어짐).
- **에셋**: 외부 모델/오디오 없이 100% 절차적 — `textures.js`가 캔버스로 PBR 텍스처(albedo/bump/roughness/emissive)를 그리고, `rigs.js`가 관절 캐릭터·세단·전차를 런타임에 조립하며, `audio.js`가 Web Audio로 효과음을 합성합니다.
- **소프트웨어 GPU 자동 경량화**: SwiftShader·llvmpipe 감지 시 안티앨리어싱 off, 그림자 off, 점광 4개, DPR 1, 빗줄기 620개로 자동 하향(실제 GPU는 그림자 2048·점광 6·DPR 2).

## 구성 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 화면 셸, importmap, 새 HUD(보스 HP 바·수배 배지·스킬 단축바·HP 오브·미니맵·플로터), 오버레이, 모바일 터치 조작 |
| `style.css` | 누아르 다크골드 UI, 390×844 모바일 반응형(겹침 없음) |
| `js/game.js` | 게임 루프, 미션 3장, 적/보스 AI, 수배, 차량, 카메라, HUD, 미니맵, `window.Gyeongseong` API |
| `js/world.js` | (기존 데이터 유지) 1928 경성 지도 데이터 — 건물·도로·전차 선로·가로등·나무·순사 경로·충돌/시야 판정 |
| `js/world3d.js` | 지도 데이터로 3D 월드 구축 — 기와집(우진각 지붕), 식민지풍 벽돌/석조 파사드, 총독부 돔·경성역 시계탑, 팔각정, 철길·침목, 목책, 횃불, 라벨 |
| `js/textures.js` | 절차적 CanvasTextures (젖은 조약돌·아스팔트·광장 타일·기와·목재·한옥 회벽 창살·벽돌/석조 파사드+불 켜진 창·금빛 베기 크레센트·연막·불꽃·빛줄기·환경맵) |
| `js/rigs.js` | 절차적 관절 캐릭터(영웅·순사·보스 2종)와 포즈 애니메이션(호흡·걷기/질주·구르기·3연 베기·사격 반동·기절 별·보스 철퇴 예고/내려치기), 1920년대 세단·순찰차(비콘 점멸·헤드라이트 빛줄기)·전차 |
| `js/physics.js` | Rapier 래퍼 — 정적 콜라이더, 캐릭터 컨트롤러 이동, 다이내믹 상자/통, 차량 키네마틱, 스텝 |
| `js/audio.js` | Web Audio 합성 — 밤비 앰비언스, 발소리, 구르기, 금속성 베기(1·2·3콤보), 제압/타격, 권총, 상자 부서짐, 묵직한 착지(thud), 보스 예고, 호각, 경보, 전차 종소리, 엔진·스키드, 팡파레 |
| `js/assets-loader.js` | (드롭인 확장) `.glb` 모델·`.ogg/.mp3` 오디오 오버라이드 로더 스텁 — 아래 “에셋 교체” 참고 |

## 조작

- **PC**: `WASD`/방향키 이동·운전 · `K` 근접 베기 3연 콤보 · `J`/좌클릭 권총 제압 · `Q`/우클릭 연막탄 · `Space` 구르기(차량은 브레이크·드리프트) · `Shift` 질주 · `E`/`F` 상호작용·탑승/하차 · 마우스 휠 줌 · `P`/`Esc` 일시정지 · `M` 음소거
- **모바일(390×844 포함)**: 왼쪽 조이스틱 + 오른쪽 버튼(베기·사격·연막·구르기·상호작용). 사격은 가까운 순사를 자동 조준. 데스크톱 단축바는 숨겨지고 썸 버튼으로 대체됩니다.
- **단축바**: `[K] 베기 · [J] 사격 · [Q] 연막 · [Space] 구르기 · [E] 상호작용 · [Shift] 질주` — 방사형 쿨다운 스윕과 발동 글로우.

## 미션

1. **제1장 · 비밀문서 탈취** — 종로 안가에서 지령 → 보안관청 별관 금고로 → 금고를 지키는 **보안관청 경비대장**(보스 HP 바, 3연 베기·사격·차량 돌진으로 제압, 또는 시야를 피해 우회) → 기밀 명부 탈취 → 안가 복귀
2. **제2장 · 전단지 살포** — 경성역 광장 · 파고다공원 입구 · 종로 사거리 3곳에 살포. 2곳째에 경보가 울리며 **헌병 순찰대장**과 순찰차가 출동, 상자·기름통은 Rapier로 격파·산개
3. **제3장 · 경성역 탈출 추격전** — 수배 2단계로 시작, 3D 클래식 세단(`[E]` 탑승) → 경성역 검문소 바리케이드(상자·기름통) 격파 → 순찰차를 따돌리고 경성역 탈출 지점 돌파

클리어 시 다음 장이 열리며 `localStorage`(`gyeongseong.records.v3`)에 완료·최단 기록·최고 점수를 저장합니다(기존 `v2` 기록은 자동 이관).

## 시스템 요약

- 순사 9명 도보 순찰 + 노란 부채꼴 시야(건물·담장·목책·상자·전차·연막이 시야 차단), 의심도 → 수배 1~3단계 → 순찰차 출동(비콘 점멸·경적), 시야에서 7~13초 벗어나면 단계 하강
- 3연 베기 콤보(12/15/26 피해, 3타는 상자·기름통 격파 + 주변 산개), 권총은 비살상 “제압”(기절), 연막 6.4초, 구르기 무적 프레임
- 상자·기름통 37개(동적 Rapier 바디): 베기 3타·사격·구르기 대시·차량/전차 충돌로 부서지거나 밀려남
- 보스: 경비대장(금고 수호) / 헌병 순찰대장(경보 추격대·경성역 검문소) — 철퇴 예고(0.8~0.95초) 후 충격파
- 조명: 달빛 방향광 + 메탈릭 환경맵 반사(젖은 바닥) + 근접 가로등·횃불 점광 풀(실시간 점멸) + 빗줄기 1100
- 카메라: 52° 틸트 3/4 액션 카메라, 부드러운 추적·차량 리드, 휠 줌, 베기·사격·충돌·보스 착지 시 마이크로 셰이크
- 미니맵: 건물·도로·전차·순사 시야 부채꼴·보스·순찰차·안가·목표 마커

## 에셋 교체 (Mixamo / TRELLIS / Blender / Sonniss / MOSS 등으로 만든 결과물 끼워넣기)

기본 빌드는 어떤 네트워크 요청도 하지 않습니다. 나중에 외부 파이프라인 결과물을 드롭인 하려면:

1. `index.html`의 모듈 스크립트 앞에
   `<script>window.GYEONGSEONG_ASSETS = { manifest: 'assets/manifest.json' };</script>`를 추가하거나 URL에 `?assets=1`을 붙입니다.
2. `assets/manifest.json` 예시:
   ```json
   {
     "models": { "hero": "assets/models/hero.glb", "guard": "assets/models/guard.glb",
                 "bossA": "assets/models/boss_guard.glb", "bossB": "assets/models/boss_military.glb",
                 "sedan": "assets/models/sedan.glb", "patrol": "assets/models/patrol.glb", "tram": "assets/models/tram.glb" },
     "audio": { "rain": "assets/audio/rain.ogg", "slash1": "assets/audio/slash1.ogg", "gun": "assets/audio/gun.ogg",
                "crate": "assets/audio/crate.ogg", "thud": "assets/audio/thud.ogg", "bell": "assets/audio/bell.ogg" }
   }
   ```
3. `js/assets-loader.js`가 `GLTFLoader`(three 0.170 예제, jsDelivr)로 `.glb`를 읽어 `AssetsLoader.model(slot)` / `.audioUrl(slot)`로 제공합니다. 파일이 없거나 로드에 실패하면 조용히 절차적 버전으로 폴백합니다(게임 중단 없음).

> 이 환경에는 계정·로컬 GPU·Blender GUI가 없어 TRELLIS/Higgsfield/Mixamo/Sonniss/MOSS로 에셋을 생성·다운로드하지 않았습니다. 현재의 캐릭터·차량은 절차적 관절 리그(`rigs.js`), 오디오는 Web Audio 합성(`audio.js`)입니다.

## QA 훅

`window.Gyeongseong.getState()` — `phase`, `mission`, `step`, `objective`, `wanted`, `hp`, `ammo`, `smoke`, `inCar`, `enemiesDown`, `bossHp`, `bossActive`, `bossName`, `bossEngaged`, `cratesBroken`, `rendererBackend`, `gpuTier`, `rapierReady`, `physicsBodyCount`, `errors`, `records`, `result`, `view` 등.
`window.Gyeongseong.startMission(n)` / `gotoTitle()` / `qa.teleport(x,y)` / `qa.setWanted(n)` / `qa.damage(n)` / `qa.interact()` / `qa.melee()` / `qa.shoot()` / `qa.smoke()` / `qa.timeScale(v)`.

## 수정 시

파일을 고치면 `index.html`의 `style.css?v=`, `js/game.js?v=`와 각 모듈 import의 `?v=` 번호를 함께 올려 GitHub Pages 캐시를 갱신하세요.
