// ═══════════════════════════════════════════════════════════════
//  경성 독립투사 — 1928 경성 누아르 탑다운 잠입·추격 활극
//  part 1: 코어 · 입력 · 기록 · 미니맵
// ═══════════════════════════════════════════════════════════════
import { AudioEngine, clamp } from './audio.js?v=5';
import * as W from './world.js?v=5';

const POI = W.POI;
const PLAYER_R = 12;
const WALK_SPEED = 172;
const SPRINT_SPEED = 272;
const ROLL_SPEED = 560;
const ROLL_TIME = 0.24;
const ROLL_CD = 0.82;
const VISION_RANGE = 300;
const VISION_HALF = 0.56;
const COOL_TIMES = [0, 7, 10, 13];
const MAX_AMMO = 12;
const MAX_SMOKE = 3;
const MAX_HP = 100;
const REC_KEY = 'gyeongseong.records.v2';
const MUTE_KEY = 'gyeongseong.muted.v1';

const MISSIONS = {
  1: {
    id: 1, chapter: '제1장', title: '비밀문서 탈취',
    sub: '총독부 보안관청 별관의 기밀 명부를 탈취하라',
    desc: '기밀 명부를 안가로 무사히 옮겼다. 종로의 밤이 조용히 숨을 고른다.',
    spawn: { x: 690, y: 800, a: 0 }, startWanted: 0
  },
  2: {
    id: 2, chapter: '제2장', title: '전단지 살포',
    sub: '경성역 광장 · 파고다공원 입구 · 종로 사거리, 세 곳에 전단을 뿌려라',
    desc: '독립 선언 전단이 밤의 경성 곳곳에 흩날렸다. 인쇄 잉크 냄새가 아직 손끝에 남아 있다.',
    spawn: { x: 1590, y: 2090, a: 0 }, startWanted: 0
  },
  3: {
    id: 3, chapter: '제3장', title: '경성역 탈출 추격전',
    sub: '자동차를 탈취해 순찰차를 따돌리고 경성역 탈출 지점을 돌파하라',
    desc: '순찰차의 경적을 뒤로하고 경성역의 어둠 속으로 사라졌다.',
    spawn: { x: 400, y: 1085, a: 0 }, startWanted: 2
  }
};

const LEAFLET_SPOTS = {
  station: { key: 'station', x: POI.stationSpot.x, y: POI.stationSpot.y, r: POI.stationSpot.r, name: '경성역 광장' },
  park: { key: 'park', x: POI.parkSpot.x, y: POI.parkSpot.y, r: POI.parkSpot.r, name: '파고다공원 입구' },
  crossroads: { key: 'crossroads', x: POI.crossroadsSpot.x, y: POI.crossroadsSpot.y, r: POI.crossroadsSpot.r, name: '종로 사거리' }
};

// ───────────────────────── DOM ─────────────────────────
function $(id) { return document.getElementById(id); }
const canvas = $('game');
const ctx = canvas.getContext('2d');
const mmCanvas = $('minimap');
const mmCtx = mmCanvas.getContext('2d');
const el = {
  hud: $('hud'), chapter: $('chapter'), missionTitle: $('mission-title'), objective: $('objective'),
  timer: $('timer'), area: $('area'), wanted: $('wanted'), wantedLabel: $('wanted-label'),
  healthFill: $('health-fill'), healthNum: $('health-num'), vital: document.querySelector('.vital'),
  ammo: $('ammo'), smoke: $('smoke'), ammoItem: $('ammo-item'), smokeItem: $('smoke-item'),
  prompt: $('prompt'), promptKey: $('prompt-key'), promptText: $('prompt-text'),
  toast: $('toast'), banner: $('chapter-banner'), cbChapter: $('cb-chapter'), cbTitle: $('cb-title'), cbSub: $('cb-sub'),
  btnMute: $('btn-mute'), btnPause: $('btn-pause'),
  titleScreen: $('title-screen'), howto: $('howto-modal'), pauseScreen: $('pause-screen'), resultScreen: $('result-screen'),
  missionSelect: $('mission-select'), btnStart: $('btn-start'), recordsLine: $('records-line'),
  resultKicker: $('result-kicker'), resultTitle: $('result-title'), resultDesc: $('result-desc'),
  resultStats: $('result-stats'), resultRecord: $('result-record'),
  btnRetry: $('btn-retry'), btnNext: $('btn-next'), btnResultTitle: $('btn-result-title'),
  tbInteract: $('tb-interact'), tbFire: $('tb-fire'), tbSmoke: $('tb-smoke'), tbDash: $('tb-dash'),
  joy: $('joy'), joyKnob: $('joy-knob'), fatal: $('fatal')
};

// ───────────────────────── 상태 ─────────────────────────
const view = { w: 1280, h: 720, dpr: 1, zoom: 1 };
let staticCanvas = null;
let mmBase = null;
let mmSize = 176;
let mmDpr = 1;
let vigGrad = null;
let halo = null;
let puffSprite = null;

const G = {
  state: 'title', missionId: 1, selectedMission: 1, time: 0,
  wanted: 0, suspicion: 0, coolTimer: 0, seenTimer: 99, escalateTimer: 0,
  shake: 0, shakeT: 0, hitFlash: 0, titleT: 0, promptAct: null,
  fps: 60, frameMs: 16, result: null, toastT: 0, bannerT: 0, damageTaken: 0, graceT: 0
};
const cam = { x: 1450, y: 880, zoom: 1 };
const player = {
  x: 690, y: 800, angle: 0, vx: 0, vy: 0, health: MAX_HP, ammo: MAX_AMMO, smoke: MAX_SMOKE,
  inCar: null, rollT: 0, rollCd: 0, rollDx: 0, rollDy: 0, invuln: 0, fireCd: 0, stepAcc: 0,
  moving: false, sprinting: false, hidden: false, supplyCd: 0
};
let mission = MISSIONS[1];
let ms = null;
let police = [];
let cars = [];
let policeCars = [];
let bullets = [];
let smokes = [];
let particles = [];
let floaters = [];
let skids = [];
const tram = { x: W.TRAM.startX, dir: 1, waitT: 0, bellT: 0, moving: true };

const keys = new Set();
const mouse = { x: 0, y: 0, has: false, down: false };
const stick = { active: false, id: null, x: 0, y: 0, cx: 0, cy: 0 };
const touches = { fire: false, brake: false };
const audio = new AudioEngine();
const errors = [];
let touchMode = false;

// ───────────────────────── 오류 추적 ─────────────────────────
window.addEventListener('error', function (e) {
  errors.push(String(e.message || e.error || 'error'));
  showFatal(String(e.message || e.error || 'error'));
});
window.addEventListener('unhandledrejection', function (e) {
  errors.push('rejection: ' + String(e.reason));
});
function showFatal(msg) {
  if (!el.fatal) return;
  el.fatal.classList.remove('hidden');
  el.fatal.textContent = '오류: ' + msg;
}

// ───────────────────────── 기록 (localStorage) ─────────────────────────
function loadRecords() {
  const def = { v: 2, cleared: {}, unlocked: 1, bestScore: 0, totalClears: 0 };
  try {
    const raw = localStorage.getItem(REC_KEY);
    if (!raw) return def;
    const r = JSON.parse(raw);
    if (!r || typeof r !== 'object') return def;
    return {
      v: 2,
      cleared: r.cleared && typeof r.cleared === 'object' ? r.cleared : {},
      unlocked: clamp(Number(r.unlocked) || 1, 1, 3),
      bestScore: Number(r.bestScore) || 0,
      totalClears: Number(r.totalClears) || 0
    };
  } catch (e) { return def; }
}
function saveRecords() {
  try { localStorage.setItem(REC_KEY, JSON.stringify(records)); } catch (e) {}
}
let records = loadRecords();

function fmtTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
}

function syncTitle() {
  // 미션 카드 상태
  const cards = el.missionSelect.querySelectorAll('.mission-card');
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const n = Number(c.getAttribute('data-mission'));
    const rec = records.cleared[n];
    const locked = n > records.unlocked;
    c.classList.toggle('locked', locked);
    c.classList.toggle('cleared', !!rec);
    c.classList.toggle('selected', n === G.selectedMission);
    const recEl = c.querySelector('.mc-record');
    if (locked) recEl.textContent = '🔒 잠김';
    else if (rec) recEl.textContent = '✔ ' + fmtTime(rec.time) + ' · ' + rec.score + '점';
    else recEl.textContent = '도전 가능';
  }
  const sel = MISSIONS[G.selectedMission];
  el.btnStart.textContent = '▶ ' + sel.chapter + ' 시작';
  const done = Object.keys(records.cleared).length;
  let bestT = 0;
  for (let k in records.cleared) { if (records.cleared[k] && records.cleared[k].time) bestT += records.cleared[k].time; }
  el.recordsLine.textContent = '완료 ' + done + ' / 3 · 최고 점수 ' + records.bestScore + ' · 최단 기록 ' + (done ? fmtTime(bestT) + ' (합산)' : '—');
  el.btnMute.textContent = audio.muted ? '🔇' : '🔊';
  el.btnMute.classList.toggle('off', audio.muted);
}

// ───────────────────────── 스프라이트 · 리사이즈 ─────────────────────────
function buildSprites() {
  halo = document.createElement('canvas'); halo.width = 256; halo.height = 256;
  const h = halo.getContext('2d');
  const gr = h.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,216,152,.60)');
  gr.addColorStop(0.26, 'rgba(255,188,106,.30)');
  gr.addColorStop(0.6, 'rgba(255,162,72,.10)');
  gr.addColorStop(1, 'rgba(255,150,60,0)');
  h.fillStyle = gr; h.fillRect(0, 0, 256, 256);

  puffSprite = document.createElement('canvas'); puffSprite.width = 128; puffSprite.height = 128;
  const p = puffSprite.getContext('2d');
  const pg = p.createRadialGradient(60, 56, 4, 64, 64, 64);
  pg.addColorStop(0, 'rgba(228,232,242,.95)');
  pg.addColorStop(0.5, 'rgba(192,200,216,.74)');
  pg.addColorStop(0.85, 'rgba(150,160,182,.34)');
  pg.addColorStop(1, 'rgba(140,150,170,0)');
  p.fillStyle = pg; p.fillRect(0, 0, 128, 128);
}

function isCoarse() {
  try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  view.w = w; view.h = h;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.dpr = dpr;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  view.zoom = w < 820 ? 0.74 : (h < 640 ? 0.88 : 1.0);
  touchMode = w <= 900 || isCoarse();
  document.body.classList.toggle('has-touch', touchMode);

  vigGrad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
  vigGrad.addColorStop(0, 'rgba(3,5,12,0)');
  vigGrad.addColorStop(0.72, 'rgba(3,5,12,.34)');
  vigGrad.addColorStop(1, 'rgba(2,4,10,.72)');

  mmSize = w < 820 ? 112 : 176;
  mmDpr = dpr;
  mmCanvas.width = Math.round(mmSize * dpr);
  mmCanvas.height = Math.round(mmSize * dpr);
  buildMinimapBase();
}

function buildMinimapBase() {
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(mmSize * mmDpr);
  const g = c.getContext('2d');
  g.scale(mmDpr, mmDpr);
  const k = mmSize / W.WORLD_W;
  const oy = (mmSize - W.WORLD_H * k) / 2;
  const X = function (x) { return x * k; };
  const Y = function (y) { return oy + y * k; };

  g.fillStyle = '#070b16'; g.fillRect(0, 0, mmSize, mmSize);
  // 공원
  g.fillStyle = 'rgba(34,78,56,.85)';
  g.fillRect(X(W.PARK.x), Y(W.PARK.y), W.PARK.w * k, W.PARK.h * k);
  // 광장 · 도로
  for (let i = 0; i < W.PAVEMENTS.length; i++) {
    const r = W.PAVEMENTS[i];
    g.fillStyle = r.kind === 'plaza' ? 'rgba(84,92,122,.75)' : 'rgba(64,72,98,.7)';
    g.fillRect(X(r.x), Y(r.y), Math.max(1, r.w * k), Math.max(1, r.h * k));
  }
  for (let i = 0; i < W.ROADS.length; i++) {
    const r = W.ROADS[i];
    g.fillStyle = r.kind === 'avenue' ? 'rgba(150,150,150,.62)' : 'rgba(108,116,142,.7)';
    g.fillRect(X(r.x), Y(r.y), Math.max(1, r.w * k), Math.max(1, r.h * k));
  }
  // 철길
  g.strokeStyle = 'rgba(230,190,110,.65)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(X(190), Y(W.TRAM.y)); g.lineTo(X(3140), Y(W.TRAM.y)); g.stroke();
  // 건물
  for (let i = 0; i < W.BUILDINGS.length; i++) {
    const b = W.BUILDINGS[i];
    g.fillStyle = '#0b101c'; g.fillRect(X(b.x), Y(b.y), b.w * k, b.h * k);
    g.strokeStyle = 'rgba(110,124,160,.35)'; g.lineWidth = 0.6;
    g.strokeRect(X(b.x) + .3, Y(b.y) + .3, b.w * k - .6, b.h * k - .6);
  }
  // 공원 담장
  g.strokeStyle = 'rgba(120,130,160,.5)'; g.lineWidth = 1;
  g.strokeRect(X(W.PARK.x), Y(W.PARK.y), W.PARK.w * k, W.PARK.h * k);
  mmBase = c;
}

// ───────────────────────── 미니맵 ─────────────────────────
function drawMinimap(t) {
  const k = mmSize / W.WORLD_W;
  const oy = (mmSize - W.WORLD_H * k) / 2;
  const X = function (x) { return x * k; };
  const Y = function (y) { return oy + y * k; };
  mmCtx.setTransform(mmDpr, 0, 0, mmDpr, 0, 0);
  mmCtx.clearRect(0, 0, mmSize, mmSize);
  if (mmBase) mmCtx.drawImage(mmBase, 0, 0, mmSize, mmSize);

  // 안가 표시
  mmCtx.fillStyle = 'rgba(116,214,149,.95)';
  mmCtx.beginPath(); mmCtx.arc(X(POI.safehouse.x), Y(POI.safehouse.y), 3, 0, Math.PI * 2); mmCtx.fill();
  mmCtx.strokeStyle = 'rgba(116,214,149,.5)'; mmCtx.lineWidth = 1;
  mmCtx.beginPath(); mmCtx.arc(X(POI.safehouse.x), Y(POI.safehouse.y), 5.5, 0, Math.PI * 2); mmCtx.stroke();

  // 전차
  if (tram) {
    mmCtx.fillStyle = 'rgba(255,170,90,.9)';
    mmCtx.fillRect(X(tram.x - 95), Y(W.TRAM.y - 14), Math.max(2, 190 * k), Math.max(2, 28 * k));
  }
  // 주차 차량
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    mmCtx.fillStyle = 'rgba(150,170,200,.7)';
    mmCtx.fillRect(X(c.x) - 1.5, Y(c.y) - 1.5, 3, 3);
  }
  // 목표 마커
  if (G.state === 'playing' && ms && ms.marker) {
    const mk = ms.marker;
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    mmCtx.fillStyle = mk.color === 'green' ? 'rgba(116,214,149,' + (0.55 + 0.45 * pulse) + ')' : 'rgba(255,216,120,' + (0.55 + 0.45 * pulse) + ')';
    mmCtx.beginPath(); mmCtx.arc(X(mk.x), Y(mk.y), 4 + pulse * 3.5, 0, Math.PI * 2); mmCtx.fill();
    mmCtx.strokeStyle = 'rgba(255,255,255,.85)'; mmCtx.lineWidth = 1;
    mmCtx.beginPath(); mmCtx.arc(X(mk.x), Y(mk.y), 6 + pulse * 3.5, 0, Math.PI * 2); mmCtx.stroke();
  }
  // 전단지 미살포 지점
  if (ms && ms.spots) {
    for (let key in ms.spots) {
      const s = ms.spots[key];
      if (s.spread) continue;
      mmCtx.fillStyle = 'rgba(140,200,255,.9)';
      mmCtx.beginPath(); mmCtx.arc(X(s.x), Y(s.y), 3.2, 0, Math.PI * 2); mmCtx.fill();
    }
  }
  // 순사 시야 · 위치
  for (let i = 0; i < police.length; i++) {
    const p = police[i];
    if (p.state === 'downed') continue;
    const col = p.state === 'chase' ? 'rgba(255,96,72,' : (p.state === 'suspicious' ? 'rgba(255,190,90,' : 'rgba(255,230,140,');
    if (p.state === 'chase' || p.state === 'suspicious' || p.saw > 0.05) {
      mmCtx.fillStyle = col + '0.30)';
      mmCtx.beginPath();
      mmCtx.moveTo(X(p.x), Y(p.y));
      mmCtx.arc(X(p.x), Y(p.y), VISION_RANGE * k * 1.05, p.facing - VISION_HALF, p.facing + VISION_HALF);
      mmCtx.closePath(); mmCtx.fill();
    }
    mmCtx.fillStyle = p.state === 'chase' ? '#ff6048' : (p.state === 'suspicious' ? '#ffbe5a' : '#ffe68c');
    mmCtx.beginPath(); mmCtx.arc(X(p.x), Y(p.y), 2.6, 0, Math.PI * 2); mmCtx.fill();
    if (p.state === 'chase') {
      mmCtx.fillStyle = 'rgba(255,255,255,.9)';
      mmCtx.beginPath(); mmCtx.arc(X(p.x), Y(p.y), 1.1, 0, Math.PI * 2); mmCtx.fill();
    }
  }
  // 순찰차
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    if (!c.active) continue;
    mmCtx.fillStyle = (Math.sin(t * 12 + i) > 0) ? '#ff4d3a' : '#ffd0c0';
    mmCtx.fillRect(X(c.x) - 2.5, Y(c.y) - 2.5, 5, 5);
  }
  // 플레이어
  const px = player.inCar ? player.inCar.x : player.x;
  const py = player.inCar ? player.inCar.y : player.y;
  const pa = player.inCar ? player.inCar.angle : player.angle;
  mmCtx.save();
  mmCtx.translate(X(px), Y(py));
  mmCtx.rotate(pa);
  mmCtx.fillStyle = '#ffffff';
  mmCtx.strokeStyle = 'rgba(0,0,0,.8)'; mmCtx.lineWidth = 1;
  mmCtx.beginPath(); mmCtx.moveTo(6, 0); mmCtx.lineTo(-4, 4); mmCtx.lineTo(-2, 0); mmCtx.lineTo(-4, -4); mmCtx.closePath();
  mmCtx.fill(); mmCtx.stroke();
  mmCtx.restore();
  // 북쪽 표시
  mmCtx.fillStyle = 'rgba(231,184,102,.75)';
  mmCtx.font = '700 8px sans-serif'; mmCtx.textAlign = 'center'; mmCtx.textBaseline = 'top';
  mmCtx.fillText('N', mmSize - 9, 4);
}

// ───────────────────────── 입력 ─────────────────────────
window.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const code = e.code;
  if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') e.preventDefault();
  if (e.repeat) { keys.add(code); return; }
  keys.add(code);
  if (G.state === 'title') {
    if (code === 'Enter') startSelected();
    return;
  }
  if (code === 'KeyM') { toggleMute(); return; }
  if (G.state === 'result') {
    if (code === 'Enter' && G.result && G.result.success) nextOrTitle();
    else if (code === 'KeyR') startMission(G.missionId);
    return;
  }
  if (code === 'Escape' || code === 'KeyP') { togglePause(G.state === 'playing'); return; }
  if (G.state !== 'playing') return;
  if (code === 'KeyE' || code === 'KeyF') doInteract();
  if (code === 'KeyJ') fireShot();
  if (code === 'KeyQ') throwSmoke();
  if (code === 'Space') onSpaceDown(false);
});
window.addEventListener('keyup', function (e) { keys.delete(e.code); });
window.addEventListener('blur', function () {
  keys.clear(); mouse.down = false;
  if (G.state === 'playing' && !touchMode) togglePause(true);
});
document.addEventListener('visibilitychange', function () {
  if (document.hidden && G.state === 'playing') togglePause(true);
});

canvas.addEventListener('mousemove', function (e) {
  const r = canvas.getBoundingClientRect();
  mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.has = true;
});
canvas.addEventListener('mousedown', function (e) {
  if (touchMode && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
  if (G.state !== 'playing') return;
  if (e.button === 0) { mouse.down = true; fireShot(); }
  else if (e.button === 2) { throwSmoke(); }
  e.preventDefault();
});
window.addEventListener('mouseup', function () { mouse.down = false; });
canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

// 터치 조이스틱
const joyEl = el.joy, knob = el.joyKnob;
let joyId = null;
function updateJoy(cx, cy) {
  const dx = cx - stick.cx, dy = cy - stick.cy;
  const max = 42;
  const d = Math.hypot(dx, dy) || 0.0001;
  let nx = dx, ny = dy;
  if (d > max) { nx = dx / d * max; ny = dy / d * max; }
  stick.active = true;
  stick.x = nx / max; stick.y = ny / max;
  knob.style.transform = 'translate(' + nx.toFixed(1) + 'px,' + ny.toFixed(1) + 'px)';
}
function onJoyDown(e) {
  e.preventDefault();
  joyId = e.pointerId;
  try { joyEl.setPointerCapture(joyId); } catch (err) {}
  const r = joyEl.getBoundingClientRect();
  stick.cx = r.left + r.width / 2; stick.cy = r.top + r.height / 2;
  updateJoy(e.clientX, e.clientY);
}
function onJoyMove(e) {
  if (joyId === null || e.pointerId !== joyId) return;
  e.preventDefault();
  updateJoy(e.clientX, e.clientY);
}
function onJoyUp(e) {
  if (joyId === null || e.pointerId !== joyId) return;
  joyId = null; stick.active = false; stick.x = 0; stick.y = 0;
  knob.style.transform = 'translate(0px,0px)';
}
joyEl.addEventListener('pointerdown', onJoyDown);
joyEl.addEventListener('pointermove', onJoyMove);
joyEl.addEventListener('pointerup', onJoyUp);
joyEl.addEventListener('pointercancel', onJoyUp);

function bindTouchBtn(node, onDown, onUp) {
  if (!node) return;
  node.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    node.classList.add('down');
    if (onDown) onDown();
  });
  const up = function (e) {
    node.classList.remove('down');
    if (onUp) onUp();
  };
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', up);
  node.addEventListener('pointerleave', up);
  node.addEventListener('contextmenu', function (e) { e.preventDefault(); });
}
bindTouchBtn(el.tbInteract, function () { if (G.state === 'playing') doInteract(); });
bindTouchBtn(el.tbDash, function () {
  if (G.state !== 'playing') return;
  if (player.inCar) touches.brake = true;
  else startRoll();
}, function () { touches.brake = false; });
bindTouchBtn(el.tbSmoke, function () { if (G.state === 'playing') throwSmoke(); });
bindTouchBtn(el.tbFire, function () { touches.fire = true; if (G.state === 'playing') fireShot(); }, function () { touches.fire = false; });

// UI 버튼
el.btnStart.addEventListener('click', function () { audio.init(); audio.click(); startSelected(); });
$('btn-howto').addEventListener('click', function () { el.howto.classList.remove('hidden'); });
$('btn-howto-close').addEventListener('click', function () { el.howto.classList.add('hidden'); });
el.btnMute.addEventListener('click', function () { toggleMute(); });
el.btnPause.addEventListener('click', function () { togglePause(G.state === 'playing'); });
$('btn-resume').addEventListener('click', function () { togglePause(false); });
$('btn-pause-retry').addEventListener('click', function () { audio.click(); startMission(G.missionId); });
$('btn-pause-title').addEventListener('click', function () { audio.click(); gotoTitle(); });
el.btnRetry.addEventListener('click', function () { audio.click(); startMission(G.missionId); });
el.btnNext.addEventListener('click', function () { audio.click(); nextOrTitle(); });
el.btnResultTitle.addEventListener('click', function () { audio.click(); gotoTitle(); });
el.missionSelect.addEventListener('click', function (e) {
  const card = e.target.closest ? e.target.closest('.mission-card') : null;
  if (!card) return;
  const n = Number(card.getAttribute('data-mission'));
  if (n > records.unlocked) { audio.dryFire(); return; }
  G.selectedMission = n;
  audio.click();
  syncTitle();
});

function toggleMute() {
  audio.init();
  audio.setMuted(!audio.muted);
  try { localStorage.setItem(MUTE_KEY, audio.muted ? '1' : '0'); } catch (e) {}
  el.btnMute.textContent = audio.muted ? '🔇' : '🔊';
  el.btnMute.classList.toggle('off', audio.muted);
}

// 잔여 파트는 이어서 정의됨 (part 2~4)

// ═══════════════════════════════════════════════════════════════
//  part 2: 월드 초기화 · 게임 로직 (플레이어 · 차량 · 순사 · 수배 · 미션)
// ═══════════════════════════════════════════════════════════════
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function turnToward(cur, target, maxStep) {
  const d = angDiff(target, cur);
  if (Math.abs(d) <= maxStep) return target;
  return cur + (d > 0 ? maxStep : -maxStep);
}
function screenToWorld(sx, sy) {
  return { x: cam.x + (sx - view.w / 2) / cam.zoom, y: cam.y + (sy - view.h / 2) / cam.zoom };
}

function makeCar(x, y, a, color) {
  return { x: x, y: y, angle: a, vx: 0, vy: 0, fSpeed: 0, lSpeed: 0, color: color, driver: null, isPolice: false, active: true, crashCd: 0, aiThrottle: 0, aiSteer: 0, revT: 0, ramCd: 0, flashT: 0, hornT: 1, stuckT: 0 };
}

function makePoliceFromRoutes() {
  police = [];
  for (let i = 0; i < W.POLICE_ROUTES.length; i++) {
    const r = W.POLICE_ROUTES[i];
    let f = 0;
    if (r.pts.length > 1) f = Math.atan2(r.pts[1][1] - r.pts[0][1], r.pts[1][0] - r.pts[0][0]);
    police.push({
      id: r.id, route: r, x: r.pts[0][0], y: r.pts[0][1], angle: f, facing: f,
      state: 'patrol', wp: 1, pauseT: 0, sweepT: i * 0.7, lastKnown: null,
      downT: 0, attackCd: 0, saw: 0, suspT: 0, searchT: 0, stuckT: 0, stepT: 0
    });
  }
}

function resetWorld(missionId) {
  mission = MISSIONS[missionId];
  G.missionId = missionId;
  bullets = []; smokes = []; particles = []; floaters = []; skids = [];
  player.x = mission.spawn.x; player.y = mission.spawn.y; player.angle = mission.spawn.a || 0;
  player.vx = 0; player.vy = 0; player.health = MAX_HP; player.ammo = MAX_AMMO; player.smoke = MAX_SMOKE;
  player.inCar = null; player.rollT = 0; player.rollCd = 0; player.invuln = 0; player.fireCd = 0; player.stepAcc = 0;
  player.moving = false; player.sprinting = false; player.hidden = false;
  makePoliceFromRoutes();
  cars = [];
  for (let i = 0; i < W.CAR_SPAWNS.length; i++) {
    const s = W.CAR_SPAWNS[i];
    cars.push(makeCar(s.x, s.y, s.a, s.color));
  }
  policeCars = [];
  for (let i = 0; i < 4; i++) {
    const c = makeCar(0, 0, 0, '#161c2e');
    c.isPolice = true; c.active = false; c.flashT = i * 0.5;
    policeCars.push(c);
  }
  tram.x = W.TRAM.startX; tram.dir = 1; tram.waitT = 0; tram.bellT = 1.5; tram.moving = true;
  G.time = 0; G.suspicion = 0; G.coolTimer = 0; G.seenTimer = 99; G.escalateTimer = 0;
  G.shake = 0; G.shakeT = 0; G.hitFlash = 0; G.damageTaken = 0; G.wanted = 0; G.promptAct = null; G.graceT = 0;
  audio.stopEngine();
}

function initMissionState(id) {
  if (id === 1) {
    ms = { id: 1, step: 0, doc: false, marker: null, objective: '', objectivePlain: '', inSafe: false };
  } else if (id === 2) {
    const spots = {};
    for (let k in LEAFLET_SPOTS) spots[k] = { key: k, x: LEAFLET_SPOTS[k].x, y: LEAFLET_SPOTS[k].y, r: LEAFLET_SPOTS[k].r, name: LEAFLET_SPOTS[k].name, spread: false };
    ms = { id: 2, step: 0, spots: spots, count: 0, alarmFired: false, marker: null, objective: '', objectivePlain: '', inSafe: false };
  } else {
    ms = { id: 3, step: 0, marker: null, objective: '', objectivePlain: '', inSafe: false, escapedByCar: false };
  }
}

// ───────────────────────── 입력 방향 ─────────────────────────
function getMoveInput() {
  let x = 0, y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  if (stick.active) { x += stick.x; y += stick.y; }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  return { x: x, y: y, mag: Math.min(1, l) };
}

// ───────────────────────── 플레이어 ─────────────────────────
function startRoll() {
  if (player.rollCd > 0 || player.rollT > 0 || player.inCar) return;
  const inp = getMoveInput();
  let dx = inp.x, dy = inp.y;
  if (Math.hypot(dx, dy) < 0.2) { dx = Math.cos(player.angle); dy = Math.sin(player.angle); }
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  player.rollT = ROLL_TIME; player.rollCd = ROLL_CD; player.invuln = 0.36; player.rollDx = dx; player.rollDy = dy;
  audio.roll();
  for (let i = 0; i < 6; i++) addDust(player.x, player.y);
}

function onSpaceDown(touch) {
  if (G.state !== 'playing') return;
  if (player.inCar) { if (touch) touches.brake = true; return; }
  startRoll();
}

function updatePlayer(dt) {
  player.fireCd -= dt; player.rollCd -= dt; player.invuln -= dt;
  if (player.fireCd < 0) player.fireCd = 0;
  if (player.inCar) {
    const c = player.inCar;
    player.x = c.x; player.y = c.y; player.angle = c.angle;
    player.moving = Math.abs(c.fSpeed) > 16;
    player.sprinting = false; player.rollT = 0;
    return;
  }
  const inp = getMoveInput();
  player.moving = inp.mag > 0.08;
  const wantSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && player.moving && inp.mag > 0.55;
  player.sprinting = wantSprint;
  if (player.rollT > 0) {
    player.rollT -= dt;
    const mv = ROLL_SPEED * dt;
    const rw = W.resolveWorld(player.x + player.rollDx * mv, player.y + player.rollDy * mv, PLAYER_R);
    player.x = rw.x; player.y = rw.y;
    player.angle = Math.atan2(player.rollDy, player.rollDx);
    if (Math.random() < 0.6) addDust(player.x, player.y);
    return;
  }
  if (player.moving) {
    const spd = wantSprint ? SPRINT_SPEED : WALK_SPEED;
    const rw = W.resolveWorld(player.x + inp.x * spd * dt * inp.mag, player.y + inp.y * spd * dt * inp.mag, PLAYER_R);
    player.x = rw.x; player.y = rw.y;
    if (inp.mag > 0.15) player.angle = Math.atan2(inp.y, inp.x);
    player.stepAcc += spd * dt * inp.mag;
    if (player.stepAcc > (wantSprint ? 60 : 46)) { player.stepAcc = 0; audio.step(wantSprint); }
  } else if (mouse.has && !touchMode) {
    const wp = screenToWorld(mouse.x, mouse.y);
    player.angle = Math.atan2(wp.y - player.y, wp.x - player.x);
  }
}

function damagePlayer(amount, kind, sx, sy) {
  if (G.state !== 'playing') return;
  if (player.invuln > 0) return;
  player.health -= amount; G.damageTaken += amount;
  G.hitFlash = 0.42; addShake(kind === 'melee' ? 0.36 : 0.3);
  audio.hit();
  if (sx != null) {
    const l = Math.hypot(player.x - sx, player.y - sy) || 1;
    player.x += (player.x - sx) / l * 14; player.y += (player.y - sy) / l * 14;
    player.invuln = 0.75;
  }
  addFloater(player.x, player.y - 26, '-' + Math.round(amount), '#ff8d7a', 14);
  if (player.health <= 0) { player.health = 0; finishMission(false, '체포'); }
}

function nearestCar(maxD) {
  let best = null, bd = maxD || 84;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.driver) continue;
    const d = Math.hypot(c.x - player.x, c.y - player.y) - 22;
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function enterCar(c) {
  player.inCar = c; c.driver = 'player'; player.rollT = 0;
  audio.init(); audio.startEngine(); audio.click();
  addFloater(c.x, c.y - 34, '시동!', '#ffd996', 15);
  addShake(0.1);
}
function exitCar() {
  const c = player.inCar; if (!c) return;
  const sx = -Math.sin(c.angle), sy = Math.cos(c.angle);
  let rw = W.resolveWorld(c.x + sx * 30, c.y + sy * 30, PLAYER_R);
  if (Math.hypot(rw.x - c.x, rw.y - c.y) < 26) rw = W.resolveWorld(c.x - sx * 30, c.y - sy * 30, PLAYER_R);
  player.x = rw.x; player.y = rw.y;
  c.driver = null; player.inCar = null;
  c.vx *= 0.3; c.vy *= 0.3;
  audio.stopEngine(); audio.click();
}

// ───────────────────────── 차량 물리 ─────────────────────────
function updateCar(c, dt) {
  const isPlayer = c === player.inCar;
  let throttle = 0, steer = 0, handbrake = false;
  if (isPlayer) {
    const inp = getMoveInput();
    throttle = -inp.y; steer = inp.x;
    handbrake = keys.has('Space') || touches.brake;
  } else if (c.isPolice && c.active) {
    throttle = c.aiThrottle; steer = c.aiSteer; handbrake = c.revT > 0;
  }
  const cosA = Math.cos(c.angle), sinA = Math.sin(c.angle);
  let f = c.vx * cosA + c.vy * sinA;
  let l = -c.vx * sinA + c.vy * cosA;
  const maxF = c.isPolice ? 362 : 425;
  if (throttle > 0) f += (c.isPolice ? 470 : 560) * throttle * dt;
  else if (throttle < 0) {
    if (f > 14) f -= 780 * dt;
    else f += 420 * throttle * dt;
  } else f *= Math.exp(-1.15 * dt);
  f = clamp(f, -175, maxF);
  if (handbrake) f *= Math.exp(-1.7 * dt);
  l *= Math.exp(-(handbrake ? 1.8 : 9.5) * dt);
  c.angle += steer * 2.55 * dt * clamp(f / 210, -1, 1) * (handbrake ? 1.4 : 1);
  const c2 = Math.cos(c.angle), s2 = Math.sin(c.angle);
  c.vx = c2 * f - s2 * l; c.vy = s2 * f + c2 * l;

  const px0 = c.x, py0 = c.y;
  const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
  const rw = W.resolveWorld(nx, ny, 19);
  if (rw.hit) {
    const vn = c.vx * rw.nx + c.vy * rw.ny;
    if (vn < 0) {
      const impact = -vn;
      c.vx -= 1.35 * vn * rw.nx; c.vy -= 1.35 * vn * rw.ny;
      c.vx *= 0.86; c.vy *= 0.86;
      if (impact > 150 && c.crashCd <= 0) {
        c.crashCd = 0.4;
        audio.crash(); addShake(Math.min(0.5, impact / 900));
        addSparks(rw.x + rw.nx * 16, rw.y + rw.ny * 16, 7);
        if (isPlayer) damagePlayer(Math.min(10, 2 + impact / 70), 'crash');
      }
    }
  }
  c.x = rw.x; c.y = rw.y;
  c.fSpeed = c.vx * c2 + c.vy * s2; c.lSpeed = -c.vx * s2 + c.vy * c2;
  if (c.crashCd > 0) c.crashCd -= dt;
  if (isPlayer) {
    audio.updateEngine(Math.abs(c.fSpeed) / maxF, throttle > 0);
    if (handbrake && Math.abs(c.fSpeed) > 80 && skids.length < 520) {
      skids.push({ x1: px0, y1: py0, x2: c.x, y2: c.y, life: 7 });
    }
  }
}

function collideCars() {
  const all = [];
  for (let i = 0; i < cars.length; i++) all.push(cars[i]);
  for (let i = 0; i < policeCars.length; i++) if (policeCars[i].active) all.push(policeCars[i]);
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy);
      if (d >= 40 || d < 0.001) continue;
      const nx = dx / d, ny = dy / d, pen = (40 - d) / 2;
      a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
      const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
      if (va - vb > 0) {
        const imp = (va - vb) * 0.55;
        a.vx -= nx * imp; a.vy -= ny * imp; b.vx += nx * imp; b.vy += ny * imp;
        const pc = (a === player.inCar) ? b : ((b === player.inCar) ? a : null);
        if (pc && pc.isPolice && pc.ramCd <= 0 && Math.abs(va - vb) > 70) {
          pc.ramCd = 0.9; audio.crash(); addShake(0.3); damagePlayer(5, 'crash');
        }
      }
    }
  }
}

// ───────────────────────── 전차 ─────────────────────────
function tramRect() { return { x: tram.x - 95, y: W.TRAM.y - 21, w: 190, h: 42 }; }
function tramExtra() { return [tramRect()]; }
function tramOverlap(x, y, r) {
  const x0 = tram.x - 95, x1 = tram.x + 95, y0 = W.TRAM.y - 21, y1 = W.TRAM.y + 21;
  const px = clamp(x, x0, x1), py = clamp(y, y0, y1);
  const dx = x - px, dy = y - py; const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return null;
  if (d2 > 0.0001) { const d = Math.sqrt(d2); return { x: px + dx / d * r, y: py + dy / d * r, nx: dx / d, ny: dy / d }; }
  const dl = x - x0, dr = x1 - x, dt2 = y - y0, db = y1 - y;
  const m = Math.min(dl, dr, dt2, db);
  if (m === dl) return { x: x0 - r, y: y, nx: -1, ny: 0 };
  if (m === dr) return { x: x1 + r, y: y, nx: 1, ny: 0 };
  if (m === dt2) return { x: x, y: y0 - r, nx: 0, ny: -1 };
  return { x: x, y: y1 + r, nx: 0, ny: 1 };
}
function updateTram(dt) {
  tram.bellT -= dt;
  if (tram.waitT > 0) {
    tram.waitT -= dt; tram.moving = false;
    if (tram.waitT <= 0) { tram.dir *= -1; tram.moving = true; }
  } else {
    tram.moving = true;
    tram.x += tram.dir * W.TRAM.speed * dt;
    if (tram.x >= W.TRAM.maxX) { tram.x = W.TRAM.maxX; tram.waitT = 2.4; }
    if (tram.x <= W.TRAM.minX) { tram.x = W.TRAM.minX; tram.waitT = 2.4; }
  }
  const dp = Math.hypot(player.x - tram.x, player.y - W.TRAM.y);
  if (tram.bellT <= 0 && dp < 650) { tram.bellT = 4.2 + Math.random() * 2; audio.bell(); }
  // 보행자 충돌
  if (!player.inCar) {
    const o = tramOverlap(player.x, player.y, PLAYER_R);
    if (o) {
      player.x = o.x; player.y = o.y;
      if (tram.moving && player.invuln <= 0) {
        const kb = Math.cos((tram.dir > 0 ? 0 : Math.PI)) * 30;
        damagePlayer(12, 'tram'); player.x += kb;
      }
    }
  }
  // 차량 충돌
  const list = cars.concat(policeCars);
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c.isPolice && !c.active) continue;
    const o = tramOverlap(c.x, c.y, 19);
    if (o) {
      const vn = c.vx * o.nx + c.vy * o.ny;
      if (vn < 0) { c.vx -= 1.3 * vn * o.nx; c.vy -= 1.3 * vn * o.ny; if (c === player.inCar && -vn > 160) { audio.crash(); addShake(0.35); damagePlayer(6, 'crash'); } }
      c.x = o.x; c.y = o.y;
    }
  }
}

// ───────────────────────── 순사 · 시야 · 수배 ─────────────────────────
function hasLOS(x1, y1, x2, y2) {
  return !W.segmentBlocked(x1, y1, x2, y2, tramExtra(), smokes);
}
function playerInSmoke() {
  for (let i = 0; i < smokes.length; i++) {
    const s = smokes[i];
    if (s.a > 0.55 && Math.hypot(player.x - s.x, player.y - s.y) < s.r * 0.82) return true;
  }
  return false;
}
function stepMove(p, tx, ty, spd, dt) {
  const dx = tx - p.x, dy = ty - p.y; const d = Math.hypot(dx, dy) || 1;
  const rw = W.resolveWorld(p.x + dx / d * spd * dt, p.y + dy / d * spd * dt, 11);
  p.x = rw.x; p.y = rw.y;
  p.angle = Math.atan2(dy, dx);
}
function movePatrol(p, dt) {
  const r = p.route;
  if (p.pauseT > 0) {
    p.pauseT -= dt;
    p.sweepT += dt;
    p.facing += Math.sin(p.sweepT * 2.2) * dt * 1.4;
    if (p.pauseT <= 0) p.wp = (p.wp + 1) % r.pts.length;
    return;
  }
  const t = r.pts[p.wp];
  const dx = t[0] - p.x, dy = t[1] - p.y; const d = Math.hypot(dx, dy);
  if (d < 8) { p.pauseT = r.pause || 1; p.sweepT = 0; return; }
  stepMove(p, t[0], t[1], 58, dt);
  p.facing = turnToward(p.facing, Math.atan2(dy, dx), dt * 5);
}
function nearestWaypoint(p) {
  let best = 0, bd = 1e9;
  for (let i = 0; i < p.route.pts.length; i++) {
    const d = Math.hypot(p.route.pts[i][0] - p.x, p.route.pts[i][1] - p.y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function setWanted(n, pos, loud) {
  n = clamp(n, 0, 3);
  const prev = G.wanted;
  if (n === prev) return;
  G.wanted = n;
  G.coolTimer = 0;
  if (n > prev) {
    G.escalateTimer = 0;
    const sorted = police.slice().sort(function (a, b) {
      return Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y);
    });
    let cnt = 0;
    const wantChasers = n >= 2 ? 3 : 2;
    for (let i = 0; i < sorted.length && cnt < wantChasers; i++) {
      const p = sorted[i];
      if (p.state === 'downed') continue;
      if (Math.hypot(p.x - player.x, p.y - player.y) < 1700) {
        p.state = 'chase'; p.searchT = 0; p.suspT = 0;
        p.lastKnown = pos ? { x: pos.x, y: pos.y } : { x: player.x, y: player.y };
        cnt++;
      }
    }
    if (loud) { audio.whistle(n >= 2); addShake(0.28); }
    if (n === 1) toast('순사에게 발각되었다! 수배 1단계 — 호각이 울린다', 'warn');
    else if (n === 2) toast('수배 2단계 — 순찰차가 출동한다!', 'warn');
    else if (n === 3) toast('수배 3단계 — 경성 전역에 비상이 걸렸다!', 'warn');
  } else if (n === 0) {
    for (let i = 0; i < police.length; i++) {
      if (police[i].state === 'chase' || police[i].state === 'suspicious') { police[i].state = 'patrol'; police[i].suspT = 0; police[i].wp = nearestWaypoint(police[i]); police[i].pauseT = 0; }
    }
  }
  if (G.suspicion > 0.5) G.suspicion = 0.5;
}

function updatePolice(dt) {
  player.hidden = playerInSmoke();
  let anySee = false, rateMax = 0;
  const px = player.x, py = player.y;
  for (let i = 0; i < police.length; i++) {
    const p = police[i];
    p.attackCd -= dt;
    if (p.state === 'downed') {
      p.downT -= dt; p.saw = Math.max(0, p.saw - dt * 3);
      if (p.downT <= 0) { p.state = 'suspicious'; p.suspT = 0.5; p.lastKnown = { x: px, y: py }; }
      continue;
    }
    const dx = px - p.x, dy = py - p.y; const d = Math.hypot(dx, dy);
    const toPlayer = Math.atan2(dy, dx);
    const diff = angDiff(toPlayer, p.facing);
    let range = VISION_RANGE;
    if (player.sprinting) range *= 1.2;
    if (player.inCar && Math.abs(player.inCar.fSpeed) > 150) range *= 1.12;
    let sees = false;
    if (!player.hidden && d < range) {
      if (Math.abs(diff) < VISION_HALF || (p.state === 'chase' && d < 95)) {
        if (hasLOS(p.x, p.y, px, py)) sees = true;
      }
    }
    if (sees) {
      p.saw = Math.min(1, p.saw + dt * 4.5);
      p.lastKnown = { x: px, y: py };
      anySee = true;
      const r = (0.55 + 1.35 * (1 - d / range)) * (player.sprinting ? 1.35 : 1);
      if (r > rateMax) rateMax = r;
      if (p.state === 'patrol') { p.state = 'suspicious'; p.suspT = 0; }
    } else {
      p.saw = Math.max(0, p.saw - dt * 1.8);
    }

    if (p.state === 'patrol') {
      movePatrol(p, dt);
      if (!sees) p.facing = turnToward(p.facing, p.angle, dt * 5);
    } else if (p.state === 'suspicious') {
      p.facing = turnToward(p.facing, sees ? toPlayer : (p.lastKnown ? Math.atan2(p.lastKnown.y - p.y, p.lastKnown.x - p.x) : p.facing), dt * 3.4);
      if (sees) p.suspT += dt; else p.suspT -= dt * 0.35;
      // 소리·목격 지점 조사
      if (!sees && p.lastKnown && p.suspT > 0.9 && Math.hypot(p.lastKnown.x - p.x, p.lastKnown.y - p.y) > 34) {
        stepMove(p, p.lastKnown.x, p.lastKnown.y, 112, dt);
      }
      if (G.wanted > 0 && (sees || p.suspT > 1.2)) { p.state = 'chase'; p.searchT = 0; }
      if (p.suspT < -1.4 || (G.wanted === 0 && p.saw < 0.05 && p.suspT < 0)) { p.state = 'patrol'; p.wp = nearestWaypoint(p); p.pauseT = 0.4; }
    } else if (p.state === 'chase') {
      if (G.graceT > 0) {
        // 출동 유예: 호각만 불고 제자리에서 노려본다
        p.facing = turnToward(p.facing, toPlayer, dt * 5);
        continue;
      }
      const tx = p.lastKnown ? p.lastKnown.x : px, ty = p.lastKnown ? p.lastKnown.y : py;
      const td = Math.hypot(tx - p.x, ty - p.y);
      if (td > 20) {
        const spd = 196 + G.wanted * 9;
        const bx = p.x, by = p.y;
        stepMove(p, tx, ty, spd, dt);
        p.facing = turnToward(p.facing, Math.atan2(ty - p.y, tx - p.x), dt * 9);
        p.searchT = 0;
        // 끼임 감지
        if (Math.hypot(p.x - bx, p.y - by) < spd * dt * 0.25) {
          p.stuckT += dt;
          if (p.stuckT > 1.4) { p.stuckT = 0; p.lastKnown = { x: px, y: py }; }
        } else p.stuckT = 0;
      } else if (!sees) {
        p.searchT += dt;
        p.facing += dt * 1.8;
        if (p.searchT > 2.4) { p.state = 'suspicious'; p.suspT = 1.2; }
      }
      if (d < 36 && p.attackCd <= 0 && !player.inCar) {
        p.attackCd = 0.95;
        damagePlayer(10, 'melee', p.x, p.y);
      }
      if (G.wanted === 0) { p.state = 'patrol'; p.wp = nearestWaypoint(p); }
    }
  }

  // 전역 의심도 · 수배
  if (anySee) G.seenTimer = 0; else G.seenTimer += dt;
  if (anySee && G.wanted === 0) {
    G.escalateTimer = 0;
    G.suspicion = Math.min(1, G.suspicion + dt * rateMax);
    if (G.suspicion >= 1) { setWanted(1, { x: px, y: py }, true); G.suspicion = 0.3; }
  } else if (!anySee) {
    G.suspicion = Math.max(0, G.suspicion - dt * 0.42);
  }
  if (anySee && G.wanted > 0) {
    G.suspicion = Math.min(1, G.suspicion + dt * 0.8);
    if (G.wanted < 3) {
      G.escalateTimer += dt;
      if (G.escalateTimer > 11) { const nw = G.wanted + 1; G.escalateTimer = 0; setWanted(nw, { x: px, y: py }, true); }
    }
  } else if (G.wanted > 0) {
    G.escalateTimer = Math.max(0, G.escalateTimer - dt * 0.7);
  }
  if (G.wanted > 0) {
    if (G.seenTimer > 0.6) G.coolTimer += dt; else G.coolTimer = 0;
    if (G.coolTimer >= COOL_TIMES[G.wanted]) {
      const nw = G.wanted - 1;
      G.coolTimer = 0;
      setWanted(nw, null, false);
      if (nw === 0) { audio.evaded(); toast('수배 해제 — 자취를 감췄다', 'good'); }
      else toast('수배 ' + nw + '단계 — 포위망이 좁혀오고 있다', 'warn');
    }
  }
}

// ───────────────────────── 순찰차 ─────────────────────────
function spawnPoliceCar(c) {
  let best = null, bd = -1e9;
  for (let i = 0; i < W.POLICE_CAR_SPAWNS.length; i++) {
    const s = W.POLICE_CAR_SPAWNS[i];
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    const score = d > 420 ? d : d - 4000;
    if (score > bd) { bd = score; best = s; }
  }
  if (!best) best = W.POLICE_CAR_SPAWNS[0];
  c.x = best.x; c.y = best.y; c.angle = best.a; c.vx = 0; c.vy = 0; c.fSpeed = 0; c.lSpeed = 0;
  c.active = true; c.ramCd = 1.0; c.revT = 0; c.hornT = 0.8; c.stuckT = 0; c.crashCd = 0;
}
function ensurePoliceCars() {
  const target = G.wanted >= 3 ? 2 : (G.wanted >= 2 ? 1 : 0);
  let active = 0;
  for (let i = 0; i < policeCars.length; i++) if (policeCars[i].active) active++;
  if (target === 0) {
    for (let i = 0; i < policeCars.length; i++) policeCars[i].active = false;
    return;
  }
  for (let i = 0; i < policeCars.length && active < target; i++) {
    if (!policeCars[i].active) { spawnPoliceCar(policeCars[i]); active++; }
  }
  for (let i = 0; i < policeCars.length && active > target; i++) {
    if (policeCars[i].active) { policeCars[i].active = false; active--; }
  }
}
function updatePoliceCars(dt) {
  ensurePoliceCars();
  const px = player.x, py = player.y;
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    if (!c.active) continue;
    c.ramCd -= dt; c.flashT += dt; c.revT -= dt; c.hornT -= dt;
    const dx = px - c.x, dy = py - c.y; const d = Math.hypot(dx, dy);
    const desired = Math.atan2(dy, dx);
    const diff = angDiff(desired, c.angle);
    let steer = clamp(diff * 2.3, -1, 1);
    let throttle = 1;
    if (Math.abs(diff) > 1.25) throttle = 0.4;
    if (d < 100 && !player.inCar) throttle = 0.55;
    if (c.revT > 0) { throttle = -1; steer = -steer; }
    c.aiThrottle = throttle; c.aiSteer = steer;
    const bx = c.x, by = c.y;
    updateCar(c, dt);
    if (c.revT <= 0 && Math.abs(c.fSpeed) < 70 && Math.hypot(c.x - bx, c.y - by) < 30 * dt) {
      c.stuckT += dt;
      if (c.stuckT > 0.45) { c.revT = 0.8; c.stuckT = 0; }
    } else if (c.revT <= 0) c.stuckT = 0;
    if (!player.inCar && d < 48) {
      if (c.ramCd <= 0 && Math.abs(c.fSpeed) > 55) {
        c.ramCd = 1.5;
        damagePlayer(14, 'car', c.x, c.y);
        audio.crash(); addShake(0.42);
      }
    }
    if (c.hornT <= 0 && d < 760) { c.hornT = 2.4 + Math.random() * 1.6; audio.whistle(false); }
  }
  collideCars();
}

// ───────────────────────── 총알 · 연막 · 파티클 ─────────────────────────
function addParticle(p) { if (particles.length < 340) particles.push(p); }
function addSparks(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 260;
    addParticle({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.28 + Math.random() * 0.2, maxLife: 0.5, size: 1.5 + Math.random() * 1.5, color: '#ffd27a', type: 'spark' });
  }
}
function addDust(x, y) {
  addParticle({ x: x + (Math.random() - .5) * 10, y: y + (Math.random() - .5) * 10, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30 - 8, life: 0.45, maxLife: 0.45, size: 6 + Math.random() * 6, color: '#b9bfd0', type: 'dust' });
}
function addMuzzleFlash(x, y, ang) {
  addParticle({ x: x, y: y, vx: 0, vy: 0, life: 0.07, maxLife: 0.07, size: 28, color: '#ffe2a0', type: 'flash' });
  for (let i = 0; i < 5; i++) {
    const a = ang + (Math.random() - .5) * 0.9, sp = 120 + Math.random() * 260;
    addParticle({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.16, maxLife: 0.16, size: 1.6, color: '#ffe9b8', type: 'spark' });
  }
}
function addPaper(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 95;
    addParticle({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 1.1 + Math.random() * 0.9, maxLife: 2.0, size: 5 + Math.random() * 4, color: '#f2e7cf', type: 'paper', rot: Math.random() * 6, vr: 2 + Math.random() * 4 });
  }
}
function addFloater(x, y, text, color, size) {
  floaters.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 14, life: 1.1, maxLife: 1.1 });
}
function addShake(m) { G.shake = Math.max(G.shake, m); G.shakeT = Math.max(G.shakeT, 0.3); }

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-2.4 * dt); p.vy *= Math.exp(-2.4 * dt);
    if (p.type === 'paper') { p.vy += 26 * dt; if (p.rot != null) p.rot += p.vr * dt; }
    if (p.type === 'dust') { p.size += 12 * dt; }
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.life -= dt; f.y -= 20 * dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
  for (let i = skids.length - 1; i >= 0; i--) {
    skids[i].life -= dt;
    if (skids[i].life <= 0) skids.splice(i, 1);
  }
}

function updateSmokes(dt) {
  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes[i]; s.life -= dt;
    const t = s.maxLife - s.life;
    if (t < 0.4) s.a = Math.min(1, s.a + dt * 2.8);
    else if (s.life < 1.2) s.a = Math.max(0, s.life / 1.2);
    else s.a = 1;
    if (s.life <= 0) smokes.splice(i, 1);
  }
}

function fireShot() {
  if (G.state !== 'playing' || player.inCar || player.fireCd > 0) return;
  if (player.ammo <= 0) {
    audio.dryFire();
    if (G.toastT <= 0) toast('탄약이 떨어졌다 — 종로 안가에서 보급하라', 'warn', 1.6);
    return;
  }
  player.fireCd = 0.32; player.ammo--;
  let ang = player.angle;
  if (touchMode) {
    let best = null, bd = 660;
    for (let i = 0; i < police.length; i++) {
      const p = police[i]; if (p.state === 'downed') continue;
      const d = Math.hypot(p.x - player.x, p.y - player.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) ang = Math.atan2(best.y - player.y, best.x - player.x);
    else { const inp = getMoveInput(); if (inp.mag > 0.2) ang = Math.atan2(inp.y, inp.x); }
  } else if (mouse.has) {
    const wp = screenToWorld(mouse.x, mouse.y);
    ang = Math.atan2(wp.y - player.y, wp.x - player.x);
  } else {
    const inp = getMoveInput();
    if (inp.mag > 0.2) ang = Math.atan2(inp.y, inp.x);
  }
  player.angle = ang;
  bullets.push({ x: player.x + Math.cos(ang) * 16, y: player.y + Math.sin(ang) * 16, vx: Math.cos(ang) * 940, vy: Math.sin(ang) * 940, life: 0.6 });
  audio.gun(); addShake(0.15);
  addMuzzleFlash(player.x + Math.cos(ang) * 20, player.y + Math.sin(ang) * 20, ang);
  let heard = false;
  for (let i = 0; i < police.length; i++) {
    const p = police[i]; if (p.state === 'downed') continue;
    const d = Math.hypot(p.x - player.x, p.y - player.y);
    if (d < 560) {
      heard = true;
      p.lastKnown = { x: player.x, y: player.y };
      if (G.wanted > 0) { p.state = 'chase'; p.searchT = 0; } else if (p.state === 'patrol') { p.state = 'suspicious'; p.suspT = 1.0; }
    }
  }
  if (heard) {
    G.seenTimer = Math.min(G.seenTimer, 0.2);
    if (G.wanted === 0) {
      G.suspicion = Math.min(1, G.suspicion + 0.6);
      if (G.suspicion >= 1) { setWanted(1, { x: player.x, y: player.y }, true); G.suspicion = 0.25; }
    }
  }
}

function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let dead = b.life <= 0;
    if (!dead) {
      for (let j = 0; j < W.BUILDINGS.length; j++) {
        const s = W.BUILDINGS[j];
        if (b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) { dead = true; addSparks(b.x, b.y, 4); break; }
      }
    }
    if (!dead) {
      for (let j = 0; j < W.CRATES.length; j++) {
        const s = W.CRATES[j];
        if (b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) { dead = true; addSparks(b.x, b.y, 4); break; }
      }
    }
    if (!dead) {
      const tr = tramRect();
      if (b.x > tr.x && b.x < tr.x + tr.w && b.y > tr.y && b.y < tr.y + tr.h) { dead = true; addSparks(b.x, b.y, 4); }
    }
    if (!dead) {
      for (let j = 0; j < police.length; j++) {
        const p = police[j]; if (p.state === 'downed') continue;
        if (Math.hypot(p.x - b.x, p.y - b.y) < 17) {
          p.state = 'downed'; p.downT = 4.6; p.saw = 0; dead = true;
          audio.hit(); addShake(0.2); addSparks(b.x, b.y, 8);
          addFloater(p.x, p.y - 26, '제압!', '#ffe3a6', 16);
          break;
        }
      }
    }
    if (dead) bullets.splice(i, 1);
  }
}

function throwSmoke() {
  if (G.state !== 'playing') return;
  if (player.inCar) { toast('차 안에서는 연막을 쓸 수 없다', 'warn', 1.2); return; }
  if (player.smoke <= 0) {
    audio.dryFire();
    if (G.toastT <= 0) toast('연막이 떨어졌다 — 종로 안가에서 보급하라', 'warn', 1.6);
    return;
  }
  let tx = player.x + Math.cos(player.angle) * 110, ty = player.y + Math.sin(player.angle) * 110;
  if (!touchMode && mouse.has) {
    const wp = screenToWorld(mouse.x, mouse.y);
    const dx = wp.x - player.x, dy = wp.y - player.y; const d = Math.hypot(dx, dy) || 1;
    const dd = Math.min(d, 200);
    tx = player.x + dx / d * dd; ty = player.y + dy / d * dd;
  }
  tx = clamp(tx, 30, W.WORLD_W - 30); ty = clamp(ty, 30, W.WORLD_H - 30);
  player.smoke--;
  audio.smoke();
  const puffs = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 0.64;
    puffs.push({ dx: Math.cos(a) * rr, dy: Math.sin(a) * rr, s: 0.55 + Math.random() * 0.65, rot: Math.random() * 6 });
  }
  smokes.push({ x: tx, y: ty, r: 128, a: 0.05, life: 6.4, maxLife: 6.4, puffs: puffs, seed: Math.random() * 10 });
  addFloater(player.x, player.y - 30, '연막!', '#d7e2f5', 14);
}

// ───────────────────────── 상호작용 · 미션 ─────────────────────────
function nearPOI(poi, pad) {
  return Math.hypot(player.x - poi.x, player.y - poi.y) <= poi.r + (pad || 0);
}

// 현재 E 키로 할 수 있는 행동 (없으면 null)
function computeInteract() {
  if (G.state !== 'playing' || !ms) return null;
  if (player.inCar) {
    return { label: '하차', short: '하차', key: 'E', run: exitCar };
  }
  if (ms.id === 1) {
    if (ms.step === 0 && nearPOI(POI.safehouse)) {
      return { label: '지령 수령', short: '수령', key: 'E', run: function () {
        ms.step = 1;
        audio.alert();
        toast('지령 — 보안관청 별관 금고의 기밀 명부를 탈취해 안가로 복귀하라', 'gold', 3.2);
        addFloater(player.x, player.y - 30, '지령 수령', '#ffd996', 15);
      } };
    }
    if (ms.step === 1 && nearPOI(POI.vault)) {
      return { label: '기밀 명부 탈취', short: '탈취', key: 'E', run: function () {
        ms.doc = true; ms.step = 2;
        audio.pickup(); addPaper(POI.vault.x, POI.vault.y - 8, 10);
        addFloater(player.x, player.y - 32, '기밀 명부 획득', '#ffd996', 16);
        setWanted(Math.max(G.wanted, 1), { x: player.x, y: player.y }, true);
        toast('기밀 명부 획득! 호각이 울린다 — 안가로 복귀하라', 'warn', 3.0);
      } };
    }
    if (ms.step === 2 && nearPOI(POI.safehouse)) {
      return { label: '안가로 복귀 (임무 완료)', short: '복귀', key: 'E', run: function () { finishMission(true, '복귀'); } };
    }
  } else if (ms.id === 2) {
    for (let k in ms.spots) {
      const s = ms.spots[k];
      if (s.spread) continue;
      if (Math.hypot(player.x - s.x, player.y - s.y) <= s.r) {
        return { label: s.name + ' 전단지 살포', short: '살포', key: 'E', run: function () { spreadLeaflet(s); } };
      }
    }
  }
  const c = nearestCar(ms.id === 3 && ms.step === 0 ? 120 : 84);
  if (c) {
    const lbl = (ms.id === 3 && ms.step === 0) ? '자동차 탈취 (탑승)' : '자동차 탑승 (훔치기)';
    return { label: lbl, short: '탑승', key: 'E', run: function () { enterCar(c); } };
  }
  return null;
}

function doInteract() {
  const act = computeInteract();
  if (act) act.run();
}

function spreadLeaflet(s) {
  if (s.spread) return;
  s.spread = true; ms.count++;
  audio.leaflet(); addPaper(s.x, s.y - 6, 14);
  addFloater(s.x, s.y - 26, '전단지 살포!', '#ffe3a6', 15);
  if (ms.count >= 2 && !ms.alarmFired) {
    ms.alarmFired = true;
    setWanted(Math.max(G.wanted, 2), { x: player.x, y: player.y }, true);
    toast('누군가 신고했다! 경보 발령 — 남은 전단지를 살포하고 빠져라', 'warn', 3.0);
  } else if (ms.count < 3) {
    toast('전단지 살포 (' + ms.count + '/3) — ' + s.name, 'good', 2.2);
  }
  if (ms.count >= 3) setTimeout(function () { if (G.state === 'playing' && ms && ms.id === 2 && ms.count >= 3) finishMission(true, '살포 완료'); }, 420);
}

function updateMissionLogic(dt) {
  if (!ms) return;
  if (ms.id === 1) {
    if (ms.step === 0) {
      ms.objective = '종로 안가에서 <b>지령</b>을 받으라';
      ms.objectivePlain = '종로 안가에서 지령 수령';
      ms.marker = { x: POI.safehouse.x, y: POI.safehouse.y - 10, color: 'green' };
    } else if (ms.step === 1) {
      ms.objective = '보안관청 별관 <b>금고</b>에서 기밀 명부를 탈취하라';
      ms.objectivePlain = '보안관청 별관 금고에서 기밀 명부 탈취';
      ms.marker = { x: POI.vault.x, y: POI.vault.y + 6, color: 'gold' };
    } else if (ms.step === 2) {
      ms.objective = '종로 <b>안가</b>로 복귀하라 — 순사를 따돌려라';
      ms.objectivePlain = '종로 안가로 복귀';
      ms.marker = { x: POI.safehouse.x, y: POI.safehouse.y - 10, color: 'green' };
    }
  } else if (ms.id === 2) {
    let left = 0, nx = null, nd = 1e9;
    for (let k in ms.spots) {
      const s = ms.spots[k];
      if (s.spread) continue;
      left++;
      const d = Math.hypot(s.x - player.x, s.y - player.y);
      if (d < nd) { nd = d; nx = s; }
    }
    ms.objective = '전단지 살포 <b>' + ms.count + ' / 3</b> — ' + (left > 0 ? '경성역 광장 · 파고다공원 입구 · 종로 사거리' : '완료');
    ms.objectivePlain = '전단지 살포 ' + ms.count + '/3';
    ms.marker = nx ? { x: nx.x, y: nx.y, color: 'gold' } : null;
  } else if (ms.id === 3) {
    if (ms.step === 0) {
      ms.objective = '거리의 <b>자동차를 탈취</b>해 경성역 탈출 지점으로 돌파하라';
      ms.objectivePlain = '자동차 탈취 후 경성역 탈출 지점으로 돌파';
      ms.marker = { x: POI.escape.x, y: POI.escape.y, color: 'gold' };
      if (player.inCar) {
        ms.step = 1;
        audio.alert();
        toast('자동차 탈취 성공! 순찰차를 따돌리고 경성역으로!', 'gold', 2.6);
      }
    }
    if (ms.step === 1) {
      ms.objective = '경성역 <b>탈출 지점</b>으로 돌파하라';
      ms.objectivePlain = '경성역 탈출 지점 돌파';
      ms.marker = { x: POI.escape.x, y: POI.escape.y, color: 'gold' };
      if (Math.hypot(player.x - POI.escape.x, player.y - POI.escape.y) <= POI.escape.r) {
        ms.escapedByCar = !!player.inCar;
        finishMission(true, player.inCar ? '차량 탈출' : '탈출');
      }
    }
  }
}

function updateSupply(dt) {
  if (player.inCar || !ms) { if (ms) ms.inSafe = false; return; }
  const near = Math.hypot(player.x - POI.safehouse.x, player.y - POI.safehouse.y) < POI.safehouse.r;
  if (near) {
    if (player.health < MAX_HP) player.health = Math.min(MAX_HP, player.health + 16 * dt);
    if (!ms.inSafe) {
      ms.inSafe = true;
      let supplied = false;
      if (player.ammo < MAX_AMMO) { player.ammo = MAX_AMMO; supplied = true; }
      if (player.smoke < MAX_SMOKE) { player.smoke = MAX_SMOKE; supplied = true; }
      if (supplied) {
        audio.pickup();
        addFloater(player.x, player.y - 30, '탄약·연막 보급', '#9be6b0', 14);
        toast('안가 보급 — 탄약·연막을 채웠다', 'good', 1.6);
      }
    }
  } else ms.inSafe = false;
}

// ───────────────────────── 카메라 ─────────────────────────
function updateCamera(dt) {
  const tgt = player.inCar || player;
  let tx = tgt.x, ty = tgt.y;
  if (player.inCar) { tx += player.inCar.vx * 0.26; ty += player.inCar.vy * 0.26; }
  const vw = view.w / view.zoom, vh = view.h / view.zoom;
  const k = 1 - Math.exp(-dt * 5.4);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  const minX = Math.min(vw / 2, W.WORLD_W / 2), maxX = Math.max(W.WORLD_W - vw / 2, W.WORLD_W / 2);
  const minY = Math.min(vh / 2, W.WORLD_H / 2), maxY = Math.max(W.WORLD_H - vh / 2, W.WORLD_H / 2);
  cam.x = clamp(cam.x, minX, maxX); cam.y = clamp(cam.y, minY, maxY);
  cam.zoom = view.zoom;
}

// ═══════════════════════════════════════════════════════════════
//  part 3: 렌더링 (월드 · 개체 · 조명 · 연출)
// ═══════════════════════════════════════════════════════════════
function worldToScreen(wx, wy) {
  return { x: (wx - cam.x) * cam.zoom + view.w / 2, y: (wy - cam.y) * cam.zoom + view.h / 2 };
}
function roundRect(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.lineTo(x + w - rr, y); g.arcTo(x + w, y, x + w, y + rr, rr);
  g.lineTo(x + w, y + h - rr); g.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  g.lineTo(x + rr, y + h); g.arcTo(x, y + h, x, y + h - rr, rr);
  g.lineTo(x, y + rr); g.arcTo(x, y, x + rr, y, rr);
  g.closePath();
}

function drawZoneRing(g, x, y, r, color, t, label) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
  g.save();
  const gr = g.createRadialGradient(x, y, r * 0.15, x, y, r);
  gr.addColorStop(0, color + '30'); gr.addColorStop(0.75, color + '14'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = color; g.globalAlpha = 0.62 + 0.3 * pulse; g.lineWidth = 2.6;
  g.setLineDash([12, 9]); g.lineDashOffset = -t * 24;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 0.75; g.lineWidth = 1.5;
  g.beginPath(); g.arc(x, y, r * 0.5 + pulse * 6, 0, Math.PI * 2); g.stroke();
  // 위로 뻗는 빛기둥
  const bg = g.createLinearGradient(x, y - 150, x, y);
  bg.addColorStop(0, color + '00'); bg.addColorStop(1, color + '66');
  g.fillStyle = bg; g.globalAlpha = 0.35 + 0.3 * pulse; g.fillRect(x - 10, y - 150, 20, 150);
  g.restore();
}

function drawGroundMarkers(g, t) {
  // 안가 (항상 은은하게)
  drawZoneRing(g, POI.safehouse.x, POI.safehouse.y, POI.safehouse.r, '#74d695', t);
  if (!ms) return;
  if (ms.marker) {
    if (ms.marker.color === 'green') drawZoneRing(g, ms.marker.x, ms.marker.y + 10, POI.safehouse.r, '#74d695', t);
    else drawZoneRing(g, ms.marker.x, ms.marker.y, 64, '#ffd166', t);
  }
  if (ms.id === 2 && ms.spots) {
    for (let k in ms.spots) {
      const s = ms.spots[k];
      if (s.spread) continue;
      drawZoneRing(g, s.x, s.y, s.r, '#8fd0ff', t);
    }
  }
  if (ms.id === 3 && ms.step >= 1) {
    drawZoneRing(g, POI.escape.x, POI.escape.y, POI.escape.r, '#74d695', t);
  }
  if (ms.id === 1 && ms.step === 1) {
    // 금고 앞 은은한 표식
    const vx = POI.vault.x, vy = POI.vault.y;
    g.save();
    g.strokeStyle = 'rgba(255,209,102,' + (0.5 + 0.35 * Math.sin(t * 4)) + ')';
    g.lineWidth = 2; g.beginPath(); g.arc(vx, vy - 4, 12, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
}

function drawCones(g, t) {
  for (let i = 0; i < police.length; i++) {
    const p = police[i];
    if (p.state === 'downed') continue;
    let col = '255,214,120', alpha = 0.09 + p.saw * 0.11;
    if (p.state === 'suspicious') { col = '255,170,80'; alpha = 0.12 + p.saw * 0.15; }
    if (p.state === 'chase') { col = '255,96,72'; alpha = 0.16; }
    const r = VISION_RANGE * (p.state === 'chase' ? 1.04 : 1);
    const gr = g.createRadialGradient(p.x, p.y, 14, p.x, p.y, r);
    gr.addColorStop(0, 'rgba(' + col + ',' + alpha + ')');
    gr.addColorStop(0.7, 'rgba(' + col + ',' + (alpha * 0.55) + ')');
    gr.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.arc(p.x, p.y, r, p.facing - VISION_HALF, p.facing + VISION_HALF);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(' + col + ',' + Math.min(0.7, alpha * 2.2) + ')';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(p.facing - VISION_HALF) * r, p.y + Math.sin(p.facing - VISION_HALF) * r);
    g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(p.facing + VISION_HALF) * r, p.y + Math.sin(p.facing + VISION_HALF) * r);
    g.stroke();
  }
}

function drawTram(g, t) {
  g.save();
  g.translate(tram.x, W.TRAM.y);
  // 그림자
  g.fillStyle = 'rgba(0,0,0,.5)'; roundRect(g, -88, -12, 190, 44, 12); g.fill();
  if (tram.dir < 0) g.scale(-1, 1);
  // 차체
  g.fillStyle = '#5b2b23'; roundRect(g, -95, -21, 190, 42, 11); g.fill();
  g.fillStyle = '#d9c6a4'; roundRect(g, -95, -21, 190, 11, 8); g.fill();
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-95, 9, 190, 3);
  // 지붕
  g.fillStyle = '#2b303c'; roundRect(g, -80, -12, 158, 24, 6); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-80, i * 3.4); g.lineTo(78, i * 3.4); g.stroke(); }
  // 창문 불빛 (양쪽)
  for (let i = 0; i < 8; i++) {
    const wx = -84 + i * 20;
    g.fillStyle = '#ffd489'; g.fillRect(wx, -19, 14, 4.5); g.fillRect(wx, 14.5, 14, 4.5);
  }
  // 번호판
  g.fillStyle = '#1c1408'; g.fillRect(62, -8, 22, 16);
  g.strokeStyle = 'rgba(231,184,102,.6)'; g.lineWidth = 1; g.strokeRect(62.5, -7.5, 21, 15);
  g.save(); g.translate(73, 0); g.scale(tram.dir < 0 ? -1 : 1, 1);
  g.fillStyle = '#ffd996'; g.font = '800 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('3호', 0, 0.5);
  g.restore();
  // 앞 범퍼 · 헤드라이트
  g.fillStyle = '#141720'; g.fillRect(93, -15, 4, 30);
  g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(95, 0, 4.5, 0, Math.PI * 2); g.fill();
  // 집전장치
  g.strokeStyle = 'rgba(200,212,235,.55)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(-16, 0); g.lineTo(0, 0); g.lineTo(8, -4); g.moveTo(-16, 0); g.lineTo(0, 0); g.lineTo(8, 4); g.stroke();
  g.restore();
}

function drawCarShape(g, c, isPolice, t) {
  g.save();
  g.translate(c.x, c.y);
  // 그림자
  g.save(); g.rotate(c.angle);
  g.fillStyle = 'rgba(0,0,0,.5)'; roundRect(g, -24, -8, 56, 30, 10); g.fill();
  g.restore();
  g.rotate(c.angle);

  // 바퀴
  g.fillStyle = '#0b0c11';
  g.fillRect(-19, -14, 12, 4); g.fillRect(-19, 10, 12, 4);
  g.fillRect(7, -14, 12, 4); g.fillRect(7, 10, 12, 4);
  // 흙받이
  g.fillStyle = 'rgba(0,0,0,.5)';
  roundRect(g, -23, -15.5, 15, 4.5, 2); g.fill(); roundRect(g, 8, -15.5, 15, 4.5, 2); g.fill();
  roundRect(g, -23, 11, 15, 4.5, 2); g.fill(); roundRect(g, 8, 11, 15, 4.5, 2); g.fill();
  // 차체
  g.fillStyle = isPolice ? '#1b2238' : c.color;
  roundRect(g, -27, -12, 54, 24, 7); g.fill();
  const grd = g.createLinearGradient(0, -12, 0, 12);
  grd.addColorStop(0, 'rgba(255,255,255,.16)'); grd.addColorStop(0.5, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,.28)');
  g.fillStyle = grd; roundRect(g, -27, -12, 54, 24, 7); g.fill();
  // 보닛
  g.fillStyle = 'rgba(255,255,255,.08)'; roundRect(g, 9, -9, 16, 18, 4); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(11, -9); g.lineTo(11, 9); g.stroke();
  // 캐빈
  g.fillStyle = isPolice ? '#2c3652' : 'rgba(15,17,25,.9)';
  roundRect(g, -17, -9.5, 27, 19, 5); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
  roundRect(g, -15, -7.5, 23, 15, 4); g.stroke();
  // 앞유리
  g.fillStyle = 'rgba(150,195,235,.25)'; g.fillRect(8, -8, 3.5, 16);
  // 헤드라이트 · 후미등
  g.fillStyle = '#fff6d0';
  g.beginPath(); g.arc(26, -7.5, 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(26, 7.5, 2.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8382a'; g.fillRect(-28, -8, 2, 4); g.fillRect(-28, 4, 2, 4);
  if (isPolice) {
    g.fillStyle = '#f2e7cf'; g.beginPath(); g.arc(14, 0, 4.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b2238'; g.font = '800 6.5px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('경', 14, 0.5);
  }
  g.restore();
  // 경찰차 경광등 (차체 위)
  if (isPolice && c.active) {
    const on = Math.sin(c.flashT * 15) > 0;
    g.fillStyle = on ? 'rgba(255,90,68,.95)' : 'rgba(120,30,22,.9)';
    g.beginPath(); g.arc(c.x - Math.cos(c.angle) * 2, c.y - Math.sin(c.angle) * 2, 4.6, 0, Math.PI * 2); g.fill();
    if (on) {
      const gr = g.createRadialGradient(c.x, c.y, 2, c.x, c.y, 26);
      gr.addColorStop(0, 'rgba(255,90,68,.6)'); gr.addColorStop(1, 'rgba(255,90,68,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, 26, 0, Math.PI * 2); g.fill();
    }
  }
}

function drawPolice(g, p, t) {
  g.save();
  g.translate(p.x, p.y);
  // 그림자
  g.fillStyle = 'rgba(0,0,0,.5)';
  g.beginPath(); g.ellipse(3, 5, 13, 9, 0, 0, Math.PI * 2); g.fill();
  if (p.state === 'downed') {
    g.rotate(1.1);
  } else {
    g.rotate(p.facing + Math.PI / 2);
  }
  // 제복
  g.fillStyle = p.state === 'downed' ? '#3d4254' : '#243454';
  g.beginPath(); g.ellipse(0, 0, 10.5, 12.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.10)';
  g.beginPath(); g.ellipse(-2, -2, 6, 7, 0, 0, Math.PI * 2); g.fill();
  // 어깨 견장
  g.fillStyle = '#c9a25a'; g.fillRect(-9, -3, 3, 2); g.fillRect(6, -3, 3, 2);
  // 머리 · 모자
  g.fillStyle = '#e2b48c'; g.beginPath(); g.arc(0, -3.5, 4.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#131b2e'; g.beginPath(); g.arc(0, -4.5, 5.2, Math.PI, 0); g.fill();
  g.fillStyle = '#0d1322'; g.fillRect(-5.2, -5.2, 10.4, 2.4);
  g.fillStyle = '#d8b25a'; g.beginPath(); g.arc(0, -7.4, 1.4, 0, Math.PI * 2); g.fill();
  // 경찰봉 (추격 시)
  if (p.state === 'chase') {
    g.strokeStyle = '#d9c9a8'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(7, -9); g.lineTo(12, -17); g.stroke();
  }
  g.restore();

  // 머리 위 표시
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (p.state === 'suspicious') {
    const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 6));
    g.globalAlpha = a;
    g.fillStyle = '#ffd166'; g.font = '900 20px sans-serif';
    g.fillText('?', p.x, p.y - 30 + Math.sin(t * 5) * 2);
  } else if (p.state === 'chase') {
    const a = 0.55 + 0.45 * Math.abs(Math.sin(t * 9));
    g.globalAlpha = a;
    g.fillStyle = '#ff5a44'; g.font = '900 22px sans-serif';
    g.fillText('!', p.x, p.y - 32 + Math.sin(t * 7) * 2);
  } else if (p.state === 'downed') {
    g.globalAlpha = 0.9; g.fillStyle = '#ffe7a8'; g.font = '800 13px sans-serif';
    g.fillText('z', p.x + 8, p.y - 18 - Math.sin(t * 4) * 2);
  }
  g.restore();
}

function drawPlayer(g, t) {
  if (player.inCar) return;
  g.save();
  g.translate(player.x, player.y);
  g.fillStyle = 'rgba(0,0,0,.5)';
  g.beginPath(); g.ellipse(3, 5, 12, 9, 0, 0, Math.PI * 2); g.fill();
  const rolling = player.rollT > 0;
  const spin = rolling ? (ROLL_TIME - player.rollT) * 20 : 0;
  g.rotate(player.angle + Math.PI / 2 + spin);
  // 롤링 중 흐림
  if (rolling) g.globalAlpha = 0.8;
  // 롱코트
  g.fillStyle = '#34477a';
  g.beginPath(); g.ellipse(0, 0, 10.5, 12.5, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(190,212,255,.5)'; g.lineWidth = 1.4;
  g.beginPath(); g.ellipse(0, 0, 10.5, 12.5, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.13)';
  g.beginPath(); g.ellipse(-2, -2, 6, 7, 0, 0, Math.PI * 2); g.fill();
  // 붉은 목도리
  g.fillStyle = '#b8483a'; g.fillRect(-5, 3.5, 10, 3);
  // 페도라 모자
  g.fillStyle = '#171c2b'; g.beginPath(); g.arc(0, -3, 7.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#273149'; g.beginPath(); g.arc(0, -3, 4.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c9a25a'; g.fillRect(-4.6, -3.8, 9.2, 1.3);
  // 권총
  g.fillStyle = '#c9a25a'; g.fillRect(-1.5, -18, 3, 8);
  g.fillStyle = '#7c6a48'; g.fillRect(-2.5, -12, 5, 3);
  g.restore();
}

function drawBullets(g) {
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    g.strokeStyle = 'rgba(255,232,165,.95)'; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.017, b.y - b.vy * 0.017); g.stroke();
  }
}

function drawParticles(g) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const k = Math.max(0, p.life / p.maxLife);
    if (p.type === 'spark') {
      g.globalAlpha = k; g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.size * (0.4 + k * 0.6), 0, Math.PI * 2); g.fill();
    } else if (p.type === 'dust') {
      g.globalAlpha = 0.3 * k; g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill();
    } else if (p.type === 'paper') {
      g.save(); g.globalAlpha = Math.min(1, k * 1.6); g.translate(p.x, p.y); g.rotate(p.rot || 0);
      g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size * 0.65, p.size, p.size * 1.3);
      g.fillStyle = 'rgba(130,64,44,.55)'; g.fillRect(-p.size / 2, -p.size * 0.65, p.size, 1.6);
      g.restore();
    } else if (p.type === 'flash') {
      g.globalAlpha = k;
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      gr.addColorStop(0, 'rgba(255,238,186,.95)'); gr.addColorStop(0.5, 'rgba(255,202,112,.5)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
}

function drawSmokes(g) {
  for (let i = 0; i < smokes.length; i++) {
    const s = smokes[i];
    for (let j = 0; j < s.puffs.length; j++) {
      const p = s.puffs[j];
      const px = s.x + p.dx * s.r + Math.sin(s.seed + j) * 3;
      const py = s.y + p.dy * s.r + Math.cos(s.seed * 2 + j) * 2;
      const size = s.r * 1.15 * p.s;
      g.globalAlpha = 0.74 * s.a;
      g.drawImage(puffSprite, px - size / 2, py - size / 2, size, size);
    }
  }
  g.globalAlpha = 1;
}

function drawFloaters(g) {
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < floaters.length; i++) {
    const f = floaters[i];
    g.globalAlpha = Math.min(1, f.life / f.maxLife * 1.5);
    g.font = '800 ' + f.size + 'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    g.fillStyle = 'rgba(0,0,0,.8)'; g.fillText(f.text, f.x + 1.5, f.y + 1.5);
    g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
  }
  g.restore();
}

function drawHeadlightLong(g, x, y, ang, len, intensity, spread) {
  const sp = spread || 0.4;
  const gr = g.createRadialGradient(x, y, 6, x, y, len);
  gr.addColorStop(0, 'rgba(255,238,188,' + intensity + ')');
  gr.addColorStop(0.45, 'rgba(255,222,152,' + (intensity * 0.42) + ')');
  gr.addColorStop(1, 'rgba(255,210,130,0)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, ang - sp, ang + sp); g.closePath(); g.fill();
}

function drawLights(g, t) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  const vw = view.w / cam.zoom, vh = view.h / cam.zoom;
  const x0 = cam.x - vw / 2 - 170, x1 = cam.x + vw / 2 + 170, y0 = cam.y - vh / 2 - 170, y1 = cam.y + vh / 2 + 170;
  // 가로등 빛번짐
  for (let i = 0; i < W.LAMPS.length; i++) {
    const lx = W.LAMPS[i][0], ly = W.LAMPS[i][1];
    if (lx < x0 || lx > x1 || ly < y0 || ly > y1) continue;
    const fl = 0.8 + 0.2 * Math.sin(t * 6.1 + lx * 0.13 + ly * 0.07);
    g.globalAlpha = fl;
    g.drawImage(halo, lx - 150, ly - 150, 300, 300);
  }
  g.globalAlpha = 1;
  // 차량 헤드라이트
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.x < x0 - 250 || c.x > x1 + 250 || c.y < y0 - 250 || c.y > y1 + 250) continue;
    drawHeadlightLong(g, c.x + Math.cos(c.angle) * 26, c.y + Math.sin(c.angle) * 26, c.angle, 215, 0.4);
  }
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    if (!c.active) continue;
    drawHeadlightLong(g, c.x + Math.cos(c.angle) * 26, c.y + Math.sin(c.angle) * 26, c.angle, 225, 0.42);
  }
  // 전차 헤드라이트
  drawHeadlightLong(g, tram.x + tram.dir * 96, W.TRAM.y, tram.dir > 0 ? 0 : Math.PI, 310, 0.5, 0.34);
  // 순찰차 경광등
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    if (!c.active) continue;
    if (Math.sin(c.flashT * 15) > 0) {
      g.globalAlpha = 0.55;
      drawGlowCircle(g, c.x, c.y, 70, 'rgba(255,86,64,0.8)');
    }
  }
  // 플레이어 위치 보조광(아주 은은하게)
  if (!player.inCar) {
    g.globalAlpha = 0.5;
    drawGlowCircle(g, player.x, player.y, 52, 'rgba(255,225,170,0.22)');
    g.globalAlpha = 1;
  }
  // 총알 궤적 빛
  g.globalAlpha = 1;
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    drawGlowCircle(g, b.x, b.y, 16, 'rgba(255,220,140,0.7)');
  }
  g.restore();
}
function drawGlowCircle(g, x, y, r, rgb) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgb); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

function drawScreenGuides(t) {
  if (G.state !== 'playing') return;
  // 데스크톱 조준선
  if (!touchMode && mouse.has && !player.inCar) {
    const mx = mouse.x, my = mouse.y;
    ctx.strokeStyle = 'rgba(255,228,176,.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - 14, my); ctx.lineTo(mx - 4, my); ctx.moveTo(mx + 4, my); ctx.lineTo(mx + 14, my);
    ctx.moveTo(mx, my - 14); ctx.lineTo(mx, my - 4); ctx.moveTo(mx, my + 4); ctx.lineTo(mx, my + 14);
    ctx.stroke();
  }
  // 화면 밖 목표 화살표
  if (ms && ms.marker) {
    const mk = ms.marker;
    const sp = worldToScreen(mk.x, mk.y);
    const m = 56;
    if (sp.x < m || sp.x > view.w - m || sp.y < m + 48 || sp.y > view.h - m - 46) {
      const cx = view.w / 2, cy = view.h / 2;
      const ang = Math.atan2(sp.y - cy, sp.x - cx);
      const hw = view.w / 2 - m, hh = view.h / 2 - m - 40;
      const t1 = Math.min(hw / Math.max(1e-3, Math.abs(Math.cos(ang))), hh / Math.max(1e-3, Math.abs(Math.sin(ang))));
      const ax = cx + Math.cos(ang) * t1, ay = cy + Math.sin(ang) * t1;
      const ayFix = (ax > view.w - 250 && ay < 290) ? 290 : ay;
      const dist = Math.hypot(mk.x - player.x, mk.y - player.y);
      const col = mk.color === 'green' ? '#74d695' : '#ffd166';
      ctx.save(); ctx.translate(ax, ayFix); ctx.rotate(ang);
      ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, 9); ctx.lineTo(-3, 0); ctx.lineTo(-8, -9); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      const lx = ax - Math.cos(ang) * 26, ly = ayFix - Math.sin(ang) * 26;
      ctx.font = '700 12px "Malgun Gothic",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fillText(Math.round(dist / 10) + 'm', lx + 1, ly + 1);
      ctx.fillStyle = col; ctx.fillText(Math.round(dist / 10) + 'm', lx, ly);
    }
  }
}

function render(t) {
  const dpr = view.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, view.w, view.h);
  ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, view.w, view.h);

  // 타이틀: 천천히 도는 카메라
  let zoom = view.zoom;
  if (G.state === 'title') {
    zoom = view.w < 820 ? 0.74 : 0.88;
    cam.zoom = zoom;
    const tx = 1500 + Math.sin(t * 0.07) * 430, ty = 900 + Math.sin(t * 0.11 + 1) * 200;
    cam.x += (tx - cam.x) * 0.022; cam.y += (ty - cam.y) * 0.022;
  }

  let shx = 0, shy = 0;
  if (G.shakeT > 0) {
    const k = G.shake * (G.shakeT / 0.3);
    shx = (Math.random() - .5) * 2 * k * 22; shy = (Math.random() - .5) * 2 * k * 22;
  }

  ctx.save();
  ctx.translate(view.w / 2 + shx, view.h / 2 + shy);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);

  // 정적 월드
  const vw = view.w / zoom, vh = view.h / zoom;
  let sx = Math.floor(cam.x - vw / 2 - 10), sy = Math.floor(cam.y - vh / 2 - 10);
  let sw = Math.ceil(vw + 20), sh = Math.ceil(vh + 20);
  if (sx < 0) { sw += sx; sx = 0; }
  if (sy < 0) { sh += sy; sy = 0; }
  if (sx + sw > W.WORLD_W) sw = W.WORLD_W - sx;
  if (sy + sh > W.WORLD_H) sh = W.WORLD_H - sy;
  if (staticCanvas && sw > 0 && sh > 0) ctx.drawImage(staticCanvas, sx, sy, sw, sh, sx, sy, sw, sh);

  // 스키드 마크
  if (skids.length) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineWidth = 5.5; ctx.strokeStyle = 'rgba(6,7,11,.5)';
    for (let i = 0; i < skids.length; i++) {
      const s = skids[i];
      ctx.globalAlpha = Math.min(1, s.life / 2.5);
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    }
    ctx.restore();
  }

  drawGroundMarkers(ctx, t);
  drawCones(ctx, t);

  // 개체 y 정렬
  const ents = [];
  ents.push({ y: W.TRAM.y, k: 0, o: null });
  for (let i = 0; i < cars.length; i++) ents.push({ y: cars[i].y, k: 1, o: cars[i] });
  for (let i = 0; i < policeCars.length; i++) if (policeCars[i].active) ents.push({ y: policeCars[i].y, k: 2, o: policeCars[i] });
  for (let i = 0; i < police.length; i++) ents.push({ y: police[i].y, k: 3, o: police[i] });
  if (!player.inCar) ents.push({ y: player.y, k: 4, o: null });
  ents.sort(function (a, b) { return a.y - b.y; });
  for (let i = 0; i < ents.length; i++) {
    const e = ents[i];
    if (e.k === 0) drawTram(ctx, t);
    else if (e.k === 1) drawCarShape(ctx, e.o, false, t);
    else if (e.k === 2) drawCarShape(ctx, e.o, true, t);
    else if (e.k === 3) drawPolice(ctx, e.o, t);
    else drawPlayer(ctx, t);
  }

  drawBullets(ctx);
  drawParticles(ctx);
  drawSmokes(ctx);
  drawFloaters(ctx);
  drawLights(ctx, t);
  ctx.restore();

  // 화면 공간 연출
  if (G.hitFlash > 0) {
    ctx.fillStyle = 'rgba(224,60,44,' + (0.26 * (G.hitFlash / 0.42)) + ')';
    ctx.fillRect(0, 0, view.w, view.h);
  }
  if (vigGrad) { ctx.fillStyle = vigGrad; ctx.fillRect(0, 0, view.w, view.h); }
  drawScreenGuides(t);
}

// ═══════════════════════════════════════════════════════════════
//  part 4: HUD · 오버레이 · 미션 시작/종료 · 메인 루프 · QA API
// ═══════════════════════════════════════════════════════════════
const tbInteractSpan = el.tbInteract ? el.tbInteract.querySelector('span') : null;
const tbSmokeSmall = el.tbSmoke ? el.tbSmoke.querySelector('small') : null;
const hudCache = { objective: null, timer: null, area: null, hp: null, ammo: null, smoke: null, wanted: null, wantedAlert: null, prompt: null };

function resetHudCache() {
  hudCache.objective = null; hudCache.timer = null; hudCache.area = null; hudCache.hp = null;
  hudCache.ammo = null; hudCache.smoke = null; hudCache.wanted = null; hudCache.wantedAlert = null; hudCache.prompt = null;
}

function toast(html, kind, dur) {
  if (G.state !== 'playing' && G.state !== 'paused') return;
  el.toast.innerHTML = html;
  el.toast.className = 'toast show' + (kind ? ' ' + kind : '');
  G.toastT = dur || 2.6;
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, (dur || 2.6) * 1000);
}

function showBanner(chapter, title, sub) {
  el.cbChapter.textContent = chapter;
  el.cbTitle.textContent = title;
  el.cbSub.textContent = sub || '';
  el.banner.classList.add('hidden');
  void el.banner.offsetWidth;
  el.banner.classList.remove('hidden');
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(function () { el.banner.classList.add('hidden'); }, 3100);
}

function updateHud() {
  if (!ms) return;
  if (hudCache.objective !== ms.objective) { hudCache.objective = ms.objective; el.objective.innerHTML = ms.objective; }
  const tm = fmtTime(G.time);
  if (hudCache.timer !== tm) { hudCache.timer = tm; el.timer.textContent = tm; }
  const area = W.getAreaName(player.x, player.y);
  if (hudCache.area !== area) { hudCache.area = area; el.area.textContent = area; }
  const hp = Math.max(0, Math.round(player.health));
  if (hudCache.hp !== hp) {
    hudCache.hp = hp;
    el.healthNum.textContent = hp;
    el.healthFill.style.width = clamp(player.health / MAX_HP * 100, 0, 100) + '%';
    el.vital.classList.toggle('low', hp <= 30);
  }
  if (hudCache.ammo !== player.ammo) {
    hudCache.ammo = player.ammo; el.ammo.textContent = player.ammo;
    el.ammoItem.classList.toggle('empty', player.ammo <= 0);
  }
  if (hudCache.smoke !== player.smoke) {
    hudCache.smoke = player.smoke; el.smoke.textContent = player.smoke;
    el.smokeItem.classList.toggle('empty', player.smoke <= 0);
    if (tbSmokeSmall) tbSmokeSmall.textContent = player.smoke;
    if (el.tbSmoke) el.tbSmoke.classList.toggle('disabled', player.smoke <= 0);
  }
  const w = G.wanted;
  const alert = w > 0 && G.seenTimer < 2.2;
  if (hudCache.wanted !== w || hudCache.wantedAlert !== alert) {
    hudCache.wanted = w; hudCache.wantedAlert = alert;
    el.wanted.classList.remove('lv1', 'lv2', 'lv3');
    if (w > 0) el.wanted.classList.add('lv' + w);
    el.wanted.classList.toggle('alert', alert);
    el.wantedLabel.textContent = w === 0 ? '잠행 중' : (w === 1 ? '수배 1 · 추적 중' : (w === 2 ? '수배 2 · 포위망' : '수배 3 · 전면 수색'));
  }
  const act = computeInteract();
  G.promptAct = act;
  const pk = act ? act.label : '';
  if (hudCache.prompt !== pk) {
    hudCache.prompt = pk;
    if (act) { el.promptText.textContent = act.label; el.prompt.classList.remove('hidden'); }
    else el.prompt.classList.add('hidden');
    if (tbInteractSpan) tbInteractSpan.textContent = act ? act.short : (player.inCar ? '하차' : '탑승');
  }
}

function failText(reason) {
  if (reason === '체포') return '체력이 바닥나 순사에게 붙잡혔다. 밤의 거리에서 끌려가고 말았다.';
  return '임무를 완수하지 못했다. 다시 숨을 고르고 도전하자.';
}

function finishMission(success, reason) {
  if (G.state !== 'playing') return;
  G.state = 'result';
  document.body.classList.remove('playing');
  audio.stopEngine();
  el.prompt.classList.add('hidden');
  const timeSec = G.time;
  const rows = [];
  let total = 0;
  if (success) {
    const base = 1000;
    const timeBonus = Math.max(0, Math.round(900 - timeSec * 5));
    const stealth = G.wanted === 0 ? 800 : (G.wanted === 1 ? 400 : 0);
    const healthBonus = Math.round(player.health * 4);
    rows.push(['임무 완료', base]);
    rows.push(['시간 보너스 (' + fmtTime(timeSec) + ')', '+' + timeBonus]);
    rows.push(['은신 보너스 (수배 ' + G.wanted + '단계)', '+' + stealth]);
    rows.push(['체력 보너스 (체력 ' + Math.round(player.health) + ')', '+' + healthBonus]);
    total = base + timeBonus + stealth + healthBonus;
    if (G.missionId === 3 && ms && ms.escapedByCar) { rows.push(['차량 탈출 보너스', '+300']); total += 300; }
  }
  const prev = records.cleared[G.missionId];
  let isNewTime = false, isNewScore = false;
  if (success) {
    if (!prev || timeSec < prev.time) isNewTime = true;
    if (!prev || total > prev.score) isNewScore = true;
    const rec = prev ? { time: Math.min(prev.time, timeSec), score: Math.max(prev.score, total), clears: (prev.clears || 1) + 1 } : { time: timeSec, score: total, clears: 1 };
    records.cleared[G.missionId] = rec;
    records.unlocked = Math.max(records.unlocked, Math.min(3, G.missionId + 1));
    records.totalClears = (records.totalClears || 0) + 1;
    if (total > records.bestScore) records.bestScore = total;
    saveRecords();
  }
  G.result = { success: success, reason: reason, missionId: G.missionId, time: timeSec, total: total, rows: rows, isNewTime: isNewTime, isNewScore: isNewScore };

  el.resultScreen.classList.remove('hidden');
  el.resultScreen.classList.toggle('win', success);
  el.resultScreen.classList.toggle('lose', !success);
  el.resultKicker.textContent = success ? '임무 성공' : '임무 실패 · 체포';
  el.resultTitle.textContent = mission.title;
  el.resultDesc.textContent = success ? mission.desc : failText(reason);
  let html = '';
  if (success) {
    for (let i = 0; i < rows.length; i++) html += '<div class="rs-row"><span>' + rows[i][0] + '</span><b>' + rows[i][1] + '</b></div>';
    html += '<div class="rs-row total"><span>총점</span><b>' + total + '</b></div>';
  } else {
    html += '<div class="rs-row"><span>생존 시간</span><b>' + fmtTime(timeSec) + '</b></div>';
    if (ms && ms.objectivePlain) html += '<div class="rs-row"><span>진행 상황</span><b>' + ms.objectivePlain + '</b></div>';
    html += '<div class="rs-row"><span>최고 점수</span><b>' + records.bestScore + '</b></div>';
  }
  el.resultStats.innerHTML = html;
  let recLine = '';
  if (success) {
    if (isNewTime || isNewScore) {
      const bestT = records.cleared[G.missionId].time;
      recLine = '최단 기록 ' + fmtTime(bestT) + (isNewScore ? ' · 최고 점수 갱신' : '') + '<span class="new">NEW RECORD</span>';
    } else {
      recLine = '이번 기록 ' + fmtTime(timeSec) + ' · 최고 기록 ' + fmtTime(records.cleared[G.missionId].time);
    }
    if (G.missionId === 3) recLine += ' · 전 장 클리어!';
  } else {
    recLine = '다시 도전해 순사들을 따돌려 보자';
  }
  el.resultRecord.innerHTML = recLine;
  el.btnNext.classList.toggle('hidden', !success);
  if (success) el.btnNext.textContent = G.missionId < 3 ? '다음 장 →' : '타이틀로 →';
  if (success) audio.success(); else audio.fail();
  addShake(success ? 0.2 : 0.5);
  syncTitle();
}

function nextOrTitle() {
  if (G.result && G.result.success && G.missionId < 3) startMission(G.missionId + 1);
  else gotoTitle();
}

function startMission(n) {
  audio.init(); audio.resume();
  G.selectedMission = n;
  resetWorld(n);
  initMissionState(n);
  G.state = 'playing';
  document.body.classList.add('playing');
  G.result = null;
  resetHudCache();
  el.titleScreen.classList.add('hidden');
  el.pauseScreen.classList.add('hidden');
  el.resultScreen.classList.add('hidden');
  el.howto.classList.add('hidden');
  el.toast.classList.remove('show');
  el.toast.innerHTML = '';
  el.hud.classList.remove('hidden');
  el.chapter.textContent = mission.chapter;
  el.missionTitle.textContent = mission.title;
  cam.x = player.x; cam.y = player.y; cam.zoom = view.zoom;
  G.time = 0;
  updateMissionLogic(0);
  updateHud();
  showBanner(mission.chapter, mission.title, mission.sub);
  audio.alert();
  if (mission.startWanted > 0) {
    G.graceT = 2.4;
    setWanted(mission.startWanted, { x: player.x, y: player.y }, true);
    toast('순찰대가 곧 들이닥친다 — 지금 바로 자동차를 탈취해라!', 'warn', 2.6);
  }
  lastNow = 0;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function startSelected() {
  startMission(G.selectedMission);
}

function gotoTitle() {
  G.state = 'title';
  document.body.classList.remove('playing');
  audio.stopEngine();
  el.hud.classList.add('hidden');
  el.pauseScreen.classList.add('hidden');
  el.resultScreen.classList.add('hidden');
  el.titleScreen.classList.remove('hidden');
  el.toast.classList.remove('show');
  resetWorld(1);
  initMissionState(1);
  G.selectedMission = clamp(records.unlocked, 1, 3);
  syncTitle();
  lastNow = 0;
}

function togglePause(pause) {
  if (G.state === 'playing' && pause) {
    G.state = 'paused';
    document.body.classList.remove('playing');
    $('pause-title').textContent = mission ? mission.title : '';
    el.pauseScreen.classList.remove('hidden');
    audio.stopEngine();
  } else if (G.state === 'paused' && !pause) {
    G.state = 'playing';
    document.body.classList.add('playing');
    el.pauseScreen.classList.add('hidden');
    if (player.inCar) audio.startEngine();
    lastNow = 0;
  }
}

// ───────────────────────── 메인 업데이트 ─────────────────────────
function update(dt) {
  G.time += dt;
  if (G.graceT > 0) G.graceT -= dt;
  if (G.toastT > 0) G.toastT -= dt;
  if (G.shakeT > 0) G.shakeT -= dt;
  if (G.hitFlash > 0) G.hitFlash -= dt;
  updatePlayer(dt);
  for (let i = 0; i < cars.length; i++) updateCar(cars[i], dt);
  updateTram(dt);
  updatePolice(dt);
  if (G.state !== 'playing') return;
  updatePoliceCars(dt);
  updateBullets(dt);
  updateSmokes(dt);
  updateParticles(dt);
  updateSupply(dt);
  if (G.state === 'playing') updateMissionLogic(dt);
  if (G.state !== 'playing') return;
  if (mouse.down || touches.fire || keys.has('KeyJ')) fireShot();
  updateCamera(dt);
  updateHud();
}

let lastNow = 0;
function frame(now) {
  if (!lastNow) lastNow = now;
  let dt = (now - lastNow) / 1000;
  lastNow = now;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  G.frameMs = G.frameMs * 0.9 + dt * 1000 * 0.1;
  G.fps = 1000 / Math.max(1, G.frameMs);

  if (G.state === 'playing') {
    update(dt);
  } else if (G.state === 'title') {
    G.titleT += dt;
    updateTram(dt);
    updateParticles(dt);
    if (G.shakeT > 0) G.shakeT -= dt;
  } else if (G.state === 'result') {
    updateParticles(dt);
    updateSmokes(dt);
    if (G.shakeT > 0) G.shakeT -= dt;
  }
  render(now / 1000);
  drawMinimap(now / 1000);
  requestAnimationFrame(frame);
}

// ───────────────────────── QA · 디버그 API ─────────────────────────
function qaTeleport(x, y) {
  player.x = x; player.y = y;
  if (player.inCar) { player.inCar.x = x; player.inCar.y = y; player.inCar.vx = 0; player.inCar.vy = 0; }
  cam.x = x; cam.y = y;
}
function qaSetWanted(n) { setWanted(n, { x: player.x, y: player.y }, true); }
function qaDamage(n) { damagePlayer(n, 'crash'); }

function getState() {
  let chasing = 0, suspicious = 0, downed = 0;
  for (let i = 0; i < police.length; i++) {
    if (police[i].state === 'chase') chasing++;
    else if (police[i].state === 'suspicious') suspicious++;
    else if (police[i].state === 'downed') downed++;
  }
  let pcars = 0;
  for (let i = 0; i < policeCars.length; i++) if (policeCars[i].active) pcars++;
  let spots = null;
  if (ms && ms.spots) {
    spots = {};
    for (let k in ms.spots) spots[k] = ms.spots[k].spread;
  }
  return {
    version: '1.0.0',
    state: G.state,
    mission: G.missionId,
    chapter: mission ? mission.chapter : '',
    title: mission ? mission.title : '',
    step: ms ? ms.step : null,
    objective: ms ? ms.objectivePlain : null,
    time: Math.round(G.time * 10) / 10,
    wanted: G.wanted,
    suspicion: Math.round(G.suspicion * 100) / 100,
    seenTimer: Math.round(G.seenTimer * 10) / 10,
    health: Math.round(player.health),
    ammo: player.ammo,
    smoke: player.smoke,
    inCar: !!player.inCar,
    carSpeed: player.inCar ? Math.round(player.inCar.fSpeed) : 0,
    x: Math.round(player.x), y: Math.round(player.y),
    angle: Math.round(player.angle * 100) / 100,
    cam: { x: Math.round(cam.x), y: Math.round(cam.y), zoom: Math.round(cam.zoom * 100) / 100 },
    view: { w: view.w, h: view.h, dpr: view.dpr, touch: touchMode, zoom: view.zoom },
    police: police.length, chasing: chasing, suspicious: suspicious, downed: downed, policeCars: pcars,
    tram: Math.round(tram.x), smokes: smokes.length, bullets: bullets.length, particles: particles.length,
    prompt: G.promptAct ? G.promptAct.label : null,
    area: W.getAreaName(player.x, player.y),
    spots: spots,
    records: JSON.parse(JSON.stringify(records)),
    errors: errors.slice(),
    fps: Math.round(G.fps),
    result: G.result ? { success: G.result.success, total: G.result.total, time: Math.round(G.result.time * 10) / 10, reason: G.result.reason } : null
  };
}

window.Gyeongseong = {
  version: '1.0.0',
  getState: getState,
  startMission: startMission,
  gotoTitle: gotoTitle,
  qa: { teleport: qaTeleport, setWanted: qaSetWanted, damage: qaDamage, interact: doInteract }
};

// ───────────────────────── 부팅 ─────────────────────────
function boot() {
  try { audio.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
  buildSprites();
  staticCanvas = W.buildStaticWorld();
  resize();
  window.addEventListener('resize', resize);
  resetWorld(1);
  initMissionState(1);
  G.state = 'title';
  G.selectedMission = clamp(records.unlocked, 1, 3);
  el.hud.classList.add('hidden');
  syncTitle();
  window.addEventListener('pointerdown', function () { audio.init(); }, { once: true });
  requestAnimationFrame(frame);
}

boot();
