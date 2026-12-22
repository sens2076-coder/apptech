# 독립군 머지 v2: 영웅전 — 수익화 실행 가이드 (MONETIZATION)

`dongnip-merge/` 는 **ID만 꽂으면 바로 가동되는** 광고 구조를 미리 갖춰 두었습니다.
모든 설정은 한 파일, **`ads.config.js`** 에서 바꿉니다. (기본값 `provider: 'none'` = 광고 없음 · 빈 박스 없음)

- 배포 주소: `https://sens2076-coder.github.io/apptech/dongnip-merge/`
- 광고 미리보기: 같은 주소 끝에 `?adpreview=1` → 실제 광고 없이 하단 320×50 배너 자리 레이아웃만 확인
- 리워드 데모: `?addemo=1` → 리워드 버튼이 2초 "데모 광고" 후 보상을 지급하는지 확인 (심사·시연용)

---

## 0. 현재 상태 (2026-12-22 기준)

| 기능 | 상태 | 켜는 법 |
| --- | --- | --- |
| 하단 배너 (AdFit / AdSense) | 꺼짐 (`provider: 'none'`) | `ads.config.js` → `provider` 와 ID 입력 |
| 리워드 3종 (이어하기·군자금·지령 리롤) | 버튼은 보이되 누르면 "광고 연동 준비 중" 안내 | `rewarded.enabled: true` + SDK 훅 교체 |
| GA4 이벤트 계측 | 꺼짐 | `ga4MeasurementId: 'G-…'` |
| 개인정보처리방침 | `privacy.html` (타이틀·도감 하단 링크) | 문의 메일은 `contactEmail` 에 입력 |
| 결과 공유 버튼 (엔딩·실패) | 동작 | 수정 불필요 |

---

## 1. 웹 광고 — ① 카카오 AdFit (한국 트래픽 · 현실적 추천) vs ② Google AdSense

### ① 카카오 AdFit — 먼저 시도할 것을 추천

이유: 한국어·모바일 게임 트래픽에 맞는 국내 광고 풀, 웹사이트 단위 등록이라 심사 문턱이 낮고, 320×50 모바일 배너가 이 게임의 세로 화면(390px)에 딱 맞습니다. **단, 등록한 매체 도메인과 광고가 호출되는 페이지 도메인이 일치해야** 광고가 나옵니다.

1. <https://adfit.kakao.com> 가입 → **매체 관리 → 매체 등록**에서 웹 매체 추가
   - 사이트 URL: `https://sens2076-coder.github.io/apptech/dongnip-merge/`
   - (GitHub Pages 서브도메인 `sens2076-coder.github.io` 가 매체 도메인으로 등록됩니다.)
2. **광고단위 생성 → 배너(320×50)** → 발급된 광고단위 ID 확인 (예: `DAN-xxxxxxxxxxxxxxxx`)
3. `dongnip-merge/ads.config.js` 를 열어 아래처럼 수정:

```js
provider: 'adfit',
adfit: {
  bannerUnitId: 'DAN-여기에_발급받은_광고단위ID',
  width: 320,
  height: 50,
},
```

4. 커밋·푸시 후 배포 확인. `ads.js` 가 `<ins class="kakao_ad_area" data-ad-unit=…>` 와
   `https://t1.kakaocdn.net/kas/static/ba.min.js` 를 자동으로 넣습니다.
   광고 없음(NO-AD) 응답이면 빈 박스를 남기지 않고 배너 영역이 자동으로 접힙니다.
5. 광고가 안 나올 때: AdFit 매체 관리에서 **도메인 일치**·광고단위 상태(검수 중/활성)·브라우저 광고차단 확장 여부를 확인하세요.

### ② Google AdSense — 단가·브랜드 신뢰는 높지만 심사가 까다로움

1. <https://adsense.google.com> 에서 사이트 추가 → `https://sens2076-coder.github.io/apptech/dongnip-merge/`
2. **소유 확인** 방식 선택: AdSense가 주는 메타 태그(또는 HTML 파일)를 `<head>` 에 넣거나,
   GitHub Pages에는 파일 업로드가 쉬우니 **HTML 파일 확인 방식을 권장**합니다.
3. **사이트 검토(심사)** — AdSense는 도메인 전체의 콘텐츠를 봅니다.
   - 필수: 개인정보처리방침(`privacy.html` — 이미 있음, 문의 메일을 꼭 채우기), 충분한 본문/게임 콘텐츠, 깨진 링크 0
   - `orb-merge/`, `gyeongseong/` 등 같은 도메인의 다른 게임 페이지도 함께 두면 콘텐츠 볼륨에 유리합니다(아래 4장 참고).
   - **주의**: `github.io` 같은 무료 호스팅 서브도메인은 소유 확인·정책 검토가 까다롭다는 알려진 사례가 있습니다. 승인이 계속 안 되면 커스텀 도메인(또는 AdFit → 앱 경로)으로 전환하는 편이 빠릅니다.
4. 승인되면 **광고 → 단위별 → 디스플레이 광고**에서 하단 배너 단위 생성 후:

```js
provider: 'adsense',
adsense: {
  client: 'ca-pub-0000000000000000',
  bannerSlot: '0000000000',
  interstitialSlot: '',   // 현재 미사용(추후 전면광고 연결용)
},
```

5. `ads.js` 가 `adsbygoogle.js` 로드 → `<ins class="adsbygoogle" data-ad-client data-ad-slot>` 생성 →
   `adsbygoogle.push({})` 를 자동 수행합니다. 광고가 채워지지 않으면(높이 0) 4초 뒤 슬롯을 접습니다.

> 두 제공자는 **한 번에 하나만** 켜집니다(`provider` 값). 한쪽이 승인될 때까지 다른 쪽으로 바꿔가며 시도해도 됩니다.

### 광고가 들어가도 레이아웃은?

하단 슬롯(`#ad-slot-bottom`)이 `#app` 의 막내 flex 자식으로 들어가고, 배너가 뜨면
`--adbar` 만큼 오버레이·캔버스 높이가 자동으로 줄어듭니다.
390×844 기준 배너(320×50+여백 58px)가 떠도 게임 캔버스(390×600)와 하단 컨트롤 바가 잘리지 않습니다.
`?adpreview=1` 로 미리 확인해 보세요.

---

## 2. 리워드(보상형) 광고 — 웹 배너보다 단가가 높은 앱·미니앱 경로

AdSense·AdFit **웹 배너 SDK**는 보상형 광고를 내장하지 않습니다. 그래서 리워드 3종은 훅만 열어 두었고,
아래 경로 중 하나로 감싸면 보상형 광고를 켤 수 있습니다.

| 경로 | 방식 | 특징 |
| --- | --- | --- |
| **Android 앱 (TWA/Capacitor) + Google AdMob** | 게임 URL을 WebView/TWA로 감싸고 AdMob 리워드 광고 연동 | 보상형 eCPM이 웹 배너보다 훨씬 높음 · Google Play 등록 필요 |
| **토스 앱인토스(미니앱)** | HTML 게임을 앱인토스 미니앱으로 등록 | 국내 토스 사용자 유입 · 앱인토스 콘솔에서 리워드 광고 연동 |
| 웹 리워드 중개 SDK (예: 국내 리워드 광고 네트워크) | JS SDK를 페이지에 붙여 보상형 광고 재생 | 승인·정책은 각 네트워크에 문의 |

### 훅 교체 지점 — 단 한 함수

게임은 보상형 광고를 부를 때 항상 **`window.DongnipAds.showRewarded(kind)`** 를 호출합니다.
`kind` 는 다음 3가지이며, **`true`(또는 resolve true)를 돌려주면** 게임이 보상을 지급합니다.

| kind | 버튼 | 보상 |
| --- | --- | --- |
| `'revive'` | 패배 화면 「🎬 광고 보고 이어하기 (근거지 HP 50% 회복)」 | 근거지 HP 50% 회복 후 같은 웨이브 계속 |
| `'gold'` | HUD 「🎬 군자금」 (전투 중) · 일시정지 「🎬 긴급 군자금 지원」 (휴식 중) | 긴급 군자금 `45 + 장×15` 💰 |
| `'reroll'` | 작전 지령 3택 화면 「🎬 지령 다시 뽑기」 | 지령서 3장 다시 뽑기 |

적용 예 (AdMob 연동 Capacitor 앱에서):

```js
// ads.js 또는 앱 셸의 브리지 스크립트에서 — 기본 구현을 덮어쓴다
window.DongnipAds.showRewarded = async (kind) => {
  try {
    const { AdMob } = Capacitor.Plugins;
    const rewarded = await AdMob.prepareRewardVideoAd({ adId: 'ca-app-pub-…/…' });
    const res = await AdMob.showRewardVideoAd();
    return !!res;             // 시청 완료 → true
  } catch (e) { return false; } // 취소·실패 → false (게임은 보상 지급 안 함)
};
```

토스 앱인토스에서도 같은 방식으로 `window.DongnipAds.showRewarded` 만 SDK 호출로 덮으면 됩니다.

- 설정: `ads.config.js` → `rewarded: { enabled: true, demoMode: false }`
- 연동을 마치기 전에 버튼을 숨기고 싶으면 `rewarded.hideWhenUnavailable: true`
- 심사·시연용 데모(실제 SDK 없이 2초 "광고 시청 중" 뒤 지급): `rewarded.demoMode: true` 또는 URL에 `?addemo=1`
- 버튼은 **플레이어가 원할 때만** 누르는 보조 버튼이며, 게임 흐름을 강제하지 않습니다.

---

## 3. 계측(선택) — GA4

`ads.config.js` → `ga4MeasurementId: 'G-XXXXXXXXXX'` 를 넣으면 gtag 가 로드되고 아래 이벤트가 전송됩니다.

`game_start`, `card_pick`, `chapter_clear`, `ending`, `defeat`, `share`,
`reward_request`, `reward_granted`, `reward_skipped`, `ad_request`, `ad_no_fill`

개별 이벤트는 브라우저 콘솔에서 `window.DongnipAds.getState().events` 로 확인 가능합니다.

---

## 4. 게임 포털 전략 한 줄 팁

`orb-merge/` · `gyeongseong/` · `dongnip-merge/` 를 **한 도메인(`sens2076-coder.github.io/apptech/`)의 게임 포털**로 묶으면
AdSense가 보는 "도메인 전체 콘텐츠 볼륨"이 커져 심사에 유리하고, 게임 간 상호 링크로 체류 시간과 페이지뷰도 올라갑니다.
(장기적으로는 커스텀 도메인을 붙이면 AdSense 소유 확인·신뢰도·재방문 모두 유리합니다.)

---

## 5. 체크리스트

1. `privacy.html` 문의 메일 확인 → `ads.config.js` 의 `contactEmail` 에 입력 (정의되지 않으면 플레이스홀더가 보임)
2. AdFit 또는 AdSense 중 하나의 ID를 `ads.config.js` 에 입력 → 배포 → `?adpreview=1` 로 레이아웃 확인
3. 실제 광고 노출 확인 (광고차단 확장 끄고 모바일에서 확인)
4. 리워드가 필요하면 `rewarded.enabled: true` + 앱/미니앱 SDK 로 `window.DongnipAds.showRewarded` 교체
5. 자산 수정 후 배포 시 `index.html` 의 `style.css?v=`, `game.js?v=`, `game.js` 안의 `./audio.js?v=`, `./heroes.js?v=`, `./ads.js?v=`, `./ads.config.js?v=` 번호를 함께 올려 캐시를 갱신
