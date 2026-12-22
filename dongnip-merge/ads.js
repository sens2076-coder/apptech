// 독립군 머지 v2: 영웅전 — 광고/리워드/계측 어댑터
// ads.config.js 의 값만으로 하단 배너(AdFit / AdSense)와 리워드 훅이 동작합니다.
//  · 하단 배너: provider에 ID가 들어 있을 때만 실제 스크립트 로드, 없으면 높이 0으로 숨김
//  · 미리보기: URL에 ?adpreview=1 을 붙이면 실제 광고 없이 배너 영역 레이아웃만 표시
//  · 리워드  : window.DongnipAds.showRewarded(kind) 훅 — AdMob/앱인토스/웹 SDK 연동 시 이 함수만 교체
import ADS_CONFIG from './ads.config.js?v=12';

const QS = new URLSearchParams(window.location.search);
const PREVIEW = QS.get('adpreview') === '1';
const DEMO_FORCE = QS.get('addemo') === '1';

const events = [];
let inited = false;
let demoOverlay = null;
let demoCancel = null;

function byId(id) { return document.getElementById(id); }
function notifyToast(msg, dur) {
  window.dispatchEvent(new CustomEvent('dongnip-toast', { detail: { msg, dur: dur || 2000 } }));
}

export function trackEvent(name, params = {}) {
  events.push({ name, params, t: Date.now() });
  if (events.length > 80) events.shift();
  try {
    if (ADS_CONFIG.ga4MeasurementId && typeof window.gtag === 'function') window.gtag('event', name, params);
  } catch (e) { /* 계측 실패가 게임을 막지 않는다 */ }
}

function initGa() {
  const id = ADS_CONFIG.ga4MeasurementId;
  if (!id) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', id, { anonymize_ip: true });
}

let lastAdbar = -1;
function syncAdbar(app, slot) {
  if (!app || !slot) return;
  const h = slot.classList.contains('show') ? Math.round(slot.getBoundingClientRect().height) : 0;
  const v = h + 'px';
  if (v === lastAdbar) return;
  lastAdbar = h;
  app.style.setProperty('--adbar', v);
  // 레이아웃 변경 알림 (resize 이벤트를 다시 dispatch하면 루프가 되므로 별도 이벤트를 쓴다)
  window.dispatchEvent(new CustomEvent('dongnip-adbar', { detail: { height: h } }));
}

function hideSlot(slot, app) {
  if (!slot) return;
  slot.classList.add('hidden');
  slot.classList.remove('show');
  slot.style.minHeight = '';
  slot.innerHTML = '';
  if (app) app.classList.remove('has-ad');
  syncAdbar(app, slot);
}

function showSlot(slot, app, reserveH) {
  if (!slot) return;
  if (reserveH) slot.style.minHeight = (reserveH + 8) + 'px';  // 광고 로딩 중 레이아웃 점프 방지
  else slot.style.minHeight = '';
  slot.classList.remove('hidden');
  slot.classList.add('show');
  if (app) app.classList.add('has-ad');
  requestAnimationFrame(() => syncAdbar(app, slot));
}

function loadScript(src, id, onload, onerror) {
  if (document.getElementById(id)) { if (onload) onload(); return; }
  const s = document.createElement('script');
  s.id = id; s.async = true; s.src = src;
  if (src.includes('adsbygoogle')) s.crossOrigin = 'anonymous';
  s.onload = () => { if (onload) onload(); };
  s.onerror = () => { if (onerror) onerror(); };
  document.head.appendChild(s);
}

function renderPreview(slot, app) {
  const w = (ADS_CONFIG.adfit && ADS_CONFIG.adfit.width) || 320;
  const h = (ADS_CONFIG.adfit && ADS_CONFIG.adfit.height) || 50;
  slot.innerHTML = `<div class="ad-preview-box" style="width:${w}px;height:${h}px" aria-hidden="true">
    <span>광고 영역 미리보기 · ${w}×${h}</span><small>실제 광고 아님 (?adpreview=1)</small></div>`;
  showSlot(slot, app);
}

function renderAdfit(slot, app) {
  const cfg = ADS_CONFIG.adfit || {};
  slot.innerHTML = '';
  const ins = document.createElement('ins');
  ins.className = 'kakao_ad_area';
  ins.style.display = 'none';
  ins.style.width = '100%';
  ins.dataset.adUnit = cfg.bannerUnitId;
  ins.dataset.adWidth = String(cfg.width || 320);
  ins.dataset.adHeight = String(cfg.height || 50);
  ins.dataset.adOnfail = 'DongnipAdfitNoAd';
  slot.appendChild(ins);
  showSlot(slot, app, cfg.height || 50);
  // 광고 없음(NO-AD) 응답이면 빈 박스를 남기지 않고 슬롯을 접는다
  window.DongnipAdfitNoAd = () => { hideSlot(slot, app); trackEvent('ad_no_fill', { provider: 'adfit' }); };
  loadScript('https://t1.kakaocdn.net/kas/static/ba.min.js', 'adfit-sdk',
    () => trackEvent('ad_request', { provider: 'adfit' }),
    () => { hideSlot(slot, app); });
}

function renderAdsense(slot, app) {
  const cfg = ADS_CONFIG.adsense || {};
  slot.innerHTML = '';
  const ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  ins.style.width = '100%';
  ins.dataset.adClient = cfg.client;
  ins.dataset.adSlot = cfg.bannerSlot;
  ins.dataset.adFormat = 'auto';
  ins.dataset.fullWidthResponsive = 'true';
  slot.appendChild(ins);
  showSlot(slot, app, 50);
  const src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.client);
  loadScript(src, 'adsense-sdk', () => {
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    trackEvent('ad_request', { provider: 'adsense' });
    // 광고가 채워지지 않으면(높이 0) 빈 박스를 남기지 않는다
    setTimeout(() => { if (ins.getBoundingClientRect().height < 10) hideSlot(slot, app); }, 4000);
  }, () => hideSlot(slot, app));
}

export function initAds() {
  if (inited) return;
  inited = true;
  initGa();
  const slot = byId('ad-slot-bottom');
  const app = byId('app');
  if (!slot) return;
  if (PREVIEW) { renderPreview(slot, app); }
  else if (ADS_CONFIG.provider === 'adfit' && ADS_CONFIG.adfit && ADS_CONFIG.adfit.bannerUnitId) { renderAdfit(slot, app); }
  else if (ADS_CONFIG.provider === 'adsense' && ADS_CONFIG.adsense && ADS_CONFIG.adsense.client && ADS_CONFIG.adsense.bannerSlot) { renderAdsense(slot, app); }
  else { hideSlot(slot, app); }
  window.addEventListener('resize', () => syncAdbar(app, slot));
}

/* ── 리워드 광고 ─────────────────────────────────────────────── */
export function rewardsAvailable() {
  const r = ADS_CONFIG.rewarded || {};
  return !!(r.enabled || DEMO_FORCE);
}
export function rewardsHidden() {
  const r = ADS_CONFIG.rewarded || {};
  return !!r.hideWhenUnavailable && !rewardsAvailable();
}

function runDemoAd(kind) {
  return new Promise((resolve) => {
    if (demoOverlay) { demoOverlay.remove(); demoOverlay = null; }
    const ov = document.createElement('div');
    ov.className = 'ad-demo';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', '광고 시청 중');
    ov.innerHTML = `<div class="ad-demo-card">
      <div class="ad-demo-kicker">🎬 리워드 광고 · 데모</div>
      <div class="ad-demo-title">광고 시청 중…</div>
      <div class="ad-demo-bar"><i></i></div>
      <div class="ad-demo-sub">잠시 후 보상이 지급됩니다</div>
      <button type="button" class="ad-demo-cancel">취소</button>
    </div>`;
    const host = byId('app') || document.body;
    host.appendChild(ov);
    demoOverlay = ov;
    let done = false;
    const finish = (ok) => {
      if (done) return; done = true;
      clearTimeout(timer);
      ov.remove(); demoOverlay = null; demoCancel = null;
      resolve(ok);
    };
    demoCancel = () => finish(false);
    ov.querySelector('.ad-demo-cancel').addEventListener('click', () => finish(false));
    const timer = setTimeout(() => finish(true), 2000);
  });
}

export async function defaultShowRewarded(kind) {
  const r = ADS_CONFIG.rewarded || {};
  const demo = !!(r.demoMode || DEMO_FORCE);
  if (demo && rewardsAvailable()) return runDemoAd(kind);
  if (r.enabled) {
    try { console.warn('[DongnipAds] rewarded.enabled=true 이지만 리워드 SDK가 연결되지 않았습니다. window.DongnipAds.showRewarded 훅을 교체하세요.'); } catch (e) {}
    notifyToast('광고 SDK 연결이 필요합니다 — 리워드 광고 연동 준비 중');
    return false;
  }
  notifyToast('🎬 광고 연동 준비 중 — 광고를 켜면 보상을 받을 수 있습니다');
  return false;
}

export function getAdState() {
  const slot = byId('ad-slot-bottom');
  return {
    provider: ADS_CONFIG.provider,
    preview: PREVIEW,
    demoForce: DEMO_FORCE,
    rewardedEnabled: !!(ADS_CONFIG.rewarded && ADS_CONFIG.rewarded.enabled),
    rewardsAvailable: rewardsAvailable(),
    rewardsHidden: rewardsHidden(),
    ga4: !!ADS_CONFIG.ga4MeasurementId,
    slotShown: !!(slot && slot.classList.contains('show')),
    slotHeight: slot ? Math.round(slot.getBoundingClientRect().height) : 0,
    adbar: byId('app') ? getComputedStyle(byId('app')).getPropertyValue('--adbar').trim() : '0px',
    events: events.slice(),
    hasCustomHook: !!(window.DongnipAds && window.DongnipAds._isCustomHook),
  };
}

window.DongnipAds = {
  config: ADS_CONFIG,
  init: initAds,
  showRewarded: defaultShowRewarded,
  trackEvent,
  rewardsAvailable,
  rewardsHidden,
  getState: getAdState,
  events,
};

export default window.DongnipAds;
