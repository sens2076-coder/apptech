/* ============================================================
   NEON ORB — 광고 로더 (ads.js)
   - ads.config.js 설정을 읽어 하단 320×50 배너 슬롯을 채웁니다.
   - 설정이 없으면 레이아웃을 침범하지 않는 플레이스홀더를 표시합니다.
   - window.OrbAds.showRewarded({ onReward, onUnavailable }) 훅 제공
   ============================================================ */
(function () {
  'use strict';

  var cfg = window.ORB_ADS_CONFIG || {};
  var banner = cfg.banner || {};
  var rewarded = cfg.rewarded || {};

  function looksLikePlaceholder(v) {
    if (!v) return true;
    var s = String(v);
    return /X{3,}/i.test(s) || /^0+$/.test(s) || /x{3,}/i.test(s);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function renderPlaceholder(host, text) {
    host.innerHTML = '';
    var box = el('div', 'ad-placeholder');
    box.appendChild(el('span', 'ad-ph-badge', 'AD'));
    box.appendChild(el('span', null, text));
    host.appendChild(box);
  }

  function loadScriptOnce(src, attr, opts) {
    if (document.querySelector('script[' + attr + ']')) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    s.setAttribute(attr, '1');
    if (opts && opts.crossOrigin) s.crossOrigin = opts.crossOrigin;
    document.head.appendChild(s);
  }

  function renderBanner() {
    var host = document.getElementById('ad-banner');
    if (!host) return;

    var provider = banner.provider || 'none';

    // ── 1) Google AdSense 디스플레이 배너 ──────────────────────
    if (provider === 'adsense') {
      var a = banner.adsense || {};
      if (looksLikePlaceholder(a.client) || looksLikePlaceholder(a.slot)) {
        renderPlaceholder(host, 'AdSense ID를 ads.config.js에 입력하세요');
        return;
      }
      loadScriptOnce(
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(a.client),
        'data-orb-adsense',
        { crossOrigin: 'anonymous' }
      );
      host.innerHTML = '';
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'inline-block';
      ins.style.width = '320px';
      ins.style.height = '50px';
      ins.setAttribute('data-ad-client', a.client);
      ins.setAttribute('data-ad-slot', a.slot);
      host.appendChild(ins);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) { /* AdSense 스크립트 로드 전이면 스크립트가 처리 */ }
      return;
    }

    // ── 2) 카카오 AdFit 배너 ──────────────────────────────────
    if (provider === 'adfit') {
      var k = banner.adfit || {};
      if (looksLikePlaceholder(k.unitId)) {
        renderPlaceholder(host, 'AdFit 단위 ID를 ads.config.js에 입력하세요');
        return;
      }
      host.innerHTML = '';
      var kIns = document.createElement('ins');
      kIns.className = 'kakao_ad_area';
      kIns.style.display = 'none';
      kIns.setAttribute('data-ad-unit', k.unitId);
      kIns.setAttribute('data-ad-width', '320');
      kIns.setAttribute('data-ad-height', '50');
      host.appendChild(kIns);
      loadScriptOnce('https://t1.daumcdn.net/kas/static/ba.min.js', 'data-orb-adfit');
      return;
    }

    // ── 3) 미설정: 플레이스홀더 ────────────────────────────────
    renderPlaceholder(host, '320×50 배너 광고 슬롯');
  }

  /* ------------------------------------------------------------
     리워드 광고 훅 — 게임오버 "이어하기" 버튼에서 호출됨
     opts = { placement: 'revive', onReward(info), onUnavailable() }

     · provider "demo" (기본): 실제 광고 없이 약 0.4초 뒤
       onReward({ demo: true }) 를 호출해 "무료 1회 이어하기"가
       자연스럽게 동작합니다.
     · 실제 리워드 광고 연동 시:
       1) ads.config.js 의 rewarded.provider / adUnitId 를 설정
       2) 리워드 SDK(Google AdSense 리워드 / AdFit 리워드 / 기타 SSP)를
          로드하는 어댑터 함수를 window.ORB_REWARDED_ADAPTER 로 등록
          → 예: window.ORB_REWARDED_ADAPTER = function ({ unitId, onReward, onUnavailable }) { ...광고 표시... }
       3) 광고 시청 완료 시 onReward(), 미충전/실패 시 onUnavailable()
       어댑터가 없으면 onUnavailable() 이 호출됩니다.
     ------------------------------------------------------------ */
  function showRewarded(opts) {
    opts = opts || {};
    var provider = rewarded.provider || 'demo';

    if (provider === 'demo') {
      window.setTimeout(function () {
        if (typeof opts.onReward === 'function') opts.onReward({ demo: true });
      }, 420);
      return;
    }

    if (typeof window.ORB_REWARDED_ADAPTER === 'function') {
      try {
        window.ORB_REWARDED_ADAPTER({
          unitId: rewarded.adUnitId || '',
          placement: opts.placement || 'revive',
          onReward: function () {
            if (typeof opts.onReward === 'function') opts.onReward({ demo: false });
          },
          onUnavailable: function () {
            if (typeof opts.onUnavailable === 'function') opts.onUnavailable();
          }
        });
        return;
      } catch (e) { /* 아래 onUnavailable 로 폴스루 */ }
    }

    if (typeof opts.onUnavailable === 'function') opts.onUnavailable();
  }

  window.OrbAds = {
    showRewarded: showRewarded,
    refreshBanner: renderBanner,
    config: cfg
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderBanner);
  } else {
    renderBanner();
  }
})();
