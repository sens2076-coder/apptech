# NEON ORB — 네온 오브 머지

> 같은 숫자의 네온 오브를 떨어뜨려 합치고, 11단계 **프리즘 오브**를 노리는 한 판 1분 캐주얼 물리 머지 웹게임.

- **플레이 URL**: https://sens2076-coder.github.io/apptech/orb-merge/
- **폴더**: `sens2076-coder/apptech` 저장소의 `orb-merge/` (기존 루트 페이지·`dualcam/`은 건드리지 않음)
- **의존성**: 외부 CDN·라이브러리 0. 정적 파일만으로 오프라인에서도 즉시 동작.

## 조작
- **모바일**: 화면을 탭/드래그해 위치를 잡고 손을 떼면 드롭
- **PC**: 마우스 이동으로 조준 + 클릭으로 드롭, 또는 `←` `→` 이동 + `Space` 드롭
- `P`/`Esc` 일시정지 · `M` 음소거

## 게임 규칙
- 오브는 1~4단계 중 무작위로 나오며, **같은 숫자끼리 닿으면 한 단계 위 오브로 합쳐집니다.**
- 합체 점수: 1→2 `2점`, 2→3 `6점`, 3→4 `12점` … 10→11 `110점` (단계가 오를수록 급증)
- **콤보**: 1.15초 안에 연속 합체하면 x1 → x1.5 → x2 … 배수 적용
- **프리즘 오브(11)**: 10+10을 합치면 두 오브가 터지며 기본 `777점`(+콤보 배수)
- **게임 오버**: 위험선(점선) 위로 오브 윗부분이 2.2초 이상 머물면 종료
- **이어하기**: 한 판에 1회. 게임 오버 시 위쪽 오브를 정리하고 이어서 플레이
- **최고 점수**: `localStorage`(`neon-orb.best.v1`)에 브라우저별 저장
- **효과음**: Web Audio API로 합성(음소거 설정 `neon-orb.muted.v1` 저장)

## 파일 구조
| 파일 | 역할 |
|---|---|
| `index.html` | 게임 UI·오버레이·메타/OG 태그·광고 슬롯 주석 |
| `style.css` | 전체 스타일(모바일 세로 / 데스크톱 사이드 패널 반응형) |
| `game.js` | 자체 물리 엔진·렌더링·사운드·게임 로직·공유 기능 |
| `ads.config.js` | **광고 설정 파일** (provider / AdSense·AdFit ID / 리워드 모드) |
| `ads.js` | 설정을 읽어 배너 주입, `window.OrbAds.showRewarded()` 훅 제공 |
| `manifest.json`, `favicon.svg`, `icon-*.png`, `apple-touch-icon.png` | PWA·아이콘 |
| `og-image.png` | 스레드·카톡·X 링크 미리보기 이미지 (1200×630) |
| `privacy.html` | 개인정보처리방침 (AdSense 심사용) |
| `robots.txt`, `ads.txt`, `sitemap.xml` | 검색·광고 안내용 템플릿 |

## 광고 연동 방법

### 1) 하단 배너 (320×50, 레이아웃과 분리된 고정 슬롯)
`ads.config.js`의 `banner.provider`만 바꾸고 ID를 채우면 `ads.js`가 스크립트와 광고 태그를 자동 주입합니다.

**Google AdSense**
1. AdSense에서 사이트(`sens2076-coder.github.io`) 심사·승인
2. 디스플레이 광고 단위(320×50) 생성 → 게시자 ID(`ca-pub-…`)와 슬롯 ID 확인
3. `ads.config.js`:
   ```js
   banner: { provider: "adsense", adsense: { client: "ca-pub-1234567890123456", slot: "1234567890" }, adfit: { … } }
   ```
4. `index.html`의 `ad-banner` 안 주석에 직접 붙여넣는 예시 코드도 있습니다(둘 중 하나만 사용).

**카카오 AdFit**
1. https://adfit.kakao.com 에서 매체 등록 → 320×50 배너 단위 생성 (`DAN-…`)
2. `ads.config.js`:
   ```js
   banner: { provider: "adfit", adsense: { … }, adfit: { unitId: "DAN-xxxxxxxxxxxxxxxx" } }
   ```

### 2) 리워드 광고(이어하기) 훅
- 기본값 `rewarded.provider: "demo"` → 실제 광고 없이 약 0.4초 뒤 보상을 지급해 **"이번 판 1회 무료 이어하기"**로 자연스럽게 동작합니다.
- 실제 연동 시: `rewarded.provider`·`adUnitId`를 설정하고, 리워드 SDK를 호출하는 어댑터를 등록하세요.
  ```js
  window.ORB_REWARDED_ADAPTER = function ({ unitId, onReward, onUnavailable }) {
    // 리워드 광고 표시 → 시청 완료 시 onReward(), 미충전/실패 시 onUnavailable()
  };
  ```
- 게임 쪽 호출부: `window.OrbAds.showRewarded({ placement: 'revive', onReward, onUnavailable })`

### 3) ads.txt / robots.txt 참고
- GitHub Pages 프로젝트 페이지는 **도메인 루트**(`https://sens2076-coder.github.io/`)의 `ads.txt`·`robots.txt`만 크롤러/AdSense가 읽습니다. 이 폴더의 파일은 템플릿이며, 실제 배포 시 도메인 루트 저장소에 같은 내용을 두세요.
- AdSense `ads.txt` 예: `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0`

## 로컬에서 실행
```bash
# 폴더째 열어도 동작하지만, 아래처럼 정적 서버로 열면 확실합니다.
cd orb-merge && python3 -m http.server 8080
# http://localhost:8080/
```

## QA용 상태 확인
브라우저 콘솔에서 `window.NeonOrb.getState()`로 현재 점수·상태·오브 수 등을 읽을 수 있습니다.
검증용으로 `window.NeonOrb.qaPlaceOrb(tier, x, y)`가 있어 게임오버·이어하기 같은 상태 전환을 빠르게 재현할 수 있습니다(평소 플레이에는 쓰지 않으며 UI에도 노출되지 않음).
