// 독립군 머지 v2: 영웅전 — 광고 · 수익화 중앙 설정 파일
// ─────────────────────────────────────────────────────────────
// 이 파일의 값만 바꾸면 광고 노출/리워드가 켜집니다. (코드 수정 불필요)
//   · 기본값은 provider: 'none' — 승인 전에는 빈 박스·가짜 광고를 절대 띄우지 않습니다.
//   · 자세한 발급·적용 절차는 같은 폴더의 MONETIZATION.md 를 보세요.
// ─────────────────────────────────────────────────────────────
const ADS_CONFIG = {
  // 광고 제공자: 'none' | 'adsense' | 'adfit'
  //  - 'none'    : 광고 없음 (하단 배너 높이 0, 게임 화면 최대화)
  //  - 'adfit'   : 카카오 AdFit 웹 배너 (한국 트래픽에 현실적 추천)
  //  - 'adsense' : Google AdSense
  provider: 'none',

  // Google AdSense — AdSense 콘솔의 "광고 → 단위별" 에서 발급된 값
  adsense: {
    client: '',          // 예: 'ca-pub-1234567890123456'
    bannerSlot: '',      // 예: '1234567890'  (하단 배너 320×50 ~ 반응형)
    interstitialSlot: '', // (선택) 전면 광고 슬롯 — 현재 미사용, 추후 연결용
  },

  // 카카오 AdFit — adfit.kakao.com > 매체 관리 > 광고단위(320×50) 생성 후
  adfit: {
    bannerUnitId: '',    // 예: 'DAN-xxxxxxxxxxxxxxxx'
    width: 320,
    height: 50,
  },

  // (선택) Google Analytics 4 측정 ID — 비어 있으면 GA 스크립트를 불러오지 않습니다.
  // 예: 'G-XXXXXXXXXX'  ·  이벤트는 window.DongnipAds.trackEvent(name, params) 로 전송
  ga4MeasurementId: '',

  // 리워드 광고(보상형) 설정
  //  - enabled : true 로 켜야 리워드 보상이 지급됩니다.
  //  - demoMode: true 면 실제 SDK 없이도 2초 "광고 시청 중(데모)" 후 보상 지급 (QA·스토어 심사 데모용)
  //  - 실제 AdMob / 앱인토스 / 웹 리워드 SDK 연동 시에는
  //    window.DongnipAds.showRewarded = async (kind) => { ... true/false ... } 훅만 교체하세요.
  rewarded: {
    enabled: false,
    demoMode: false,
    // 연동 전(또는 enabled=false)일 때 버튼을 숨기려면 true, "준비 중" 안내를 보여주려면 false
    hideWhenUnavailable: false,
  },

  // 개인정보처리방침 문의처 (privacy.html 문의 항목에 자동 표시)
  contactEmail: '',

  // 개인정보처리방침 상대 경로
  privacyUrl: 'privacy.html',
};

export default ADS_CONFIG;
