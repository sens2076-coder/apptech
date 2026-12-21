/* ============================================================
   NEON ORB — 광고 설정 (ads.config.js)
   ------------------------------------------------------------
   실제 광고를 켤 때는 아래 값만 바꾸면 ads.js 가 알아서
   배너 슬롯(#ad-banner, 320×50)에 광고 코드를 주입합니다.
   외부 광고 스크립트는 provider 를 "adsense" 또는 "adfit" 으로
   바꾸고 ID를 채운 뒤에만 로드됩니다. (기본값은 로드 안 함)

   1) Google AdSense
      - AdSense 사이트 심사 승인 후 게시자 ID(ca-pub-…)와
        광고 단위 슬롯 ID를 아래에 입력하세요.
      - provider: "adsense"

   2) 카카오 AdFit
      - https://adfit.kakao.com 에서 매체(사이트) 등록 후
        320×50 배너 단위를 만들면 DAN-… 형태의 단위 ID가 나옵니다.
      - provider: "adfit"

   3) 리워드 광고(이어하기)
      - 기본 "demo": 실제 광고 없이 이어하기 1회 무료 보상
      - 실제 SDK 연동 시 provider 를 바꾸고 ads.js 하단 주석 참고
   ============================================================ */
window.ORB_ADS_CONFIG = {
  siteUrl: "https://sens2076-coder.github.io/apptech/orb-merge/",

  banner: {
    provider: "none", // "none" | "adsense" | "adfit"
    adsense: {
      client: "ca-pub-XXXXXXXXXXXXXXXX", // 예: "ca-pub-1234567890123456"
      slot: "0000000000"                 // 예: "1234567890"
    },
    adfit: {
      unitId: "DAN-xxxxxxxxxxxxxxxx"     // 예: "DAN-abc123def456ghi7"
    }
  },

  rewarded: {
    provider: "demo", // "demo" | "adsense-rewarded" | "adfit" | "custom"
    adUnitId: ""
  }
};
