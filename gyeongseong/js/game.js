// 경성 독립투사 3D — 1928 경성 누아르 3D 액션 (Three.js + Rapier 3D)
// 렌더: WebGPU 자동 감지(실제 어댑터 있을 때) → WebGL2(ACESFilmic + PCFSoftShadowMap) 폴백
// 물리: Rapier 3D — 정적 건물/담장/목책, 키네마틱 캐릭터(캐릭터 컨트롤러), 다이내믹 상자·기름통
// 게임 좌표는 픽셀(x 0..3400, y 0..2400)로 유지하고 *S(0.1)로 3D 월드에 매핑한다.

import { AudioEngine } from './audio.js?v=7';
import * as W from './world.js?v=7';
import { createTextures } from './textures.js?v=7';
import { buildWorld3D, S, PROP_DEFS } from './world3d.js?v=7';
import { createCharacter, poseCharacter, createSedan, createTram, yawFromAngle } from './rigs.js?v=7';
import { Physics, initRapier } from './physics.js?v=7';
import { AssetsLoader } from './assets-loader.js?v=7';

// ───────────────────────── 상수 · 미션 정의 ─────────────────────────
const POI = W.POI;
const WALK_SPEED = 172, SPRINT_SPEED = 272, ROLL_SPEED = 560, ROLL_TIME = 0.24, ROLL_CD = 0.82;
const VISION_RANGE = 300, VISION_HALF = 0.56;
const COOL_TIMES = [0, 7, 10, 13];
const MAX_AMMO = 12, MAX_SMOKE = 3, MAX_HP = 100;
const MELEE_CD = 0.34, MELEE_CD3 = 0.5, MELEE_DUR = 0.3, COMBO_WINDOW = 0.85;
const REC_KEY = 'gyeongseong.records.v3';
const REC_OLD_KEY = 'gyeongseong.records.v2';
const MUTE_KEY = 'gyeongseong.muted.v1';
const PITCH = 52 * Math.PI / 180;
const VERSION = '2.0.0';

const MISSIONS = {
  1: {
    id: 1, chapter: '제1장', title: '비밀문서 탈취',
    sub: '총독부 보안관청 별관의 기밀 명부를 탈취하라',
    desc: '기밀 명부를 안가로 무사히 옮겼다. 종로의 밤이 조용히 숨을 고른다.',
    spawn: { x: 690, y: 800, a: 0 }, startWanted: 0,
  },
  2: {
    id: 2, chapter: '제2장', title: '전단지 살포',
    sub: '경성역 광장 · 파고다공원 입구 · 종로 사거리, 세 곳에 전단을 뿌려라',
    desc: '독립 선언 전단이 밤의 경성 곳곳에 흩날렸다. 인쇄 잉크 냄새가 아직 손끝에 남아 있다.',
    spawn: { x: 1590, y: 2090, a: 0 }, startWanted: 0,
  },
  3: {
    id: 3, chapter: '제3장', title: '경성역 탈출 추격전',
    sub: '자동차를 탈취해 검문소를 돌파하고 순찰차를 따돌려 경성역 탈출 지점으로',
    desc: '순찰차의 경적을 뒤로하고 경성역의 어둠 속으로 사라졌다.',
    spawn: { x: 400, y: 1085, a: 0 }, startWanted: 2,
  },
};

const LEAFLET_SPOTS = {
  station: { key: 'station', x: POI.stationSpot.x, y: POI.stationSpot.y, r: POI.stationSpot.r, name: '경성역 광장' },
  park: { key: 'park', x: POI.parkSpot.x, y: POI.parkSpot.y, r: POI.parkSpot.r, name: '파고다공원 입구' },
  crossroads: { key: 'crossroads', x: POI.crossroadsSpot.x, y: POI.crossroadsSpot.y, r: POI.crossroadsSpot.r, name: '종로 사거리' },
};

// ───────────────────────── DOM ─────────────────────────
function $(id) { return document.getElementById(id); }
const canvas = $('game');
const mmCanvas = $('minimap');
const mmCtx = mmCanvas.getContext('2d');
const el = {
  hud: $('hud'), chapter: $('chapter'), missionTitle: $('mission-title'), objective: $('objective'),
  timer: $('timer'), area: $('area'), wanted: $('wanted'), wantedLabel: $('wanted-label'),
  bossBar: $('boss-bar'), bossName: $('boss-name'), bossRole: $('boss-role'), bossFill: $('boss-fill'),
  healthFill: $('health-fill'), healthNum: $('health-num'), hpOrb: $('hp-orb'), hpFill: $('hp-fill'), vital: document.querySelector('.vital'),
  ammo: $('ammo'), smoke: $('smoke'), ammoItem: $('ammo-item'), smokeItem: $('smoke-item'),
  prompt: $('prompt'), promptKey: $('prompt-key'), promptText: $('prompt-text'),
  toast: $('toast'), banner: $('chapter-banner'), cbChapter: $('cb-chapter'), cbTitle: $('cb-title'), cbSub: $('cb-sub'),
  btnMute: $('btn-mute'), btnPause: $('btn-pause'), floaters: $('floaters'), touch: $('touch'),
  titleScreen: $('title-screen'), howto: $('howto-modal'), pauseScreen: $('pause-screen'), resultScreen: $('result-screen'),
  missionSelect: $('mission-select'), btnStart: $('btn-start'), recordsLine: $('records-line'),
  resultKicker: $('result-kicker'), resultTitle: $('result-title'), resultDesc: $('result-desc'),
  resultStats: $('result-stats'), resultRecord: $('result-record'),
  btnRetry: $('btn-retry'), btnNext: $('btn-next'), btnResultTitle: $('btn-result-title'),
  tbInteract: $('tb-interact'), tbFire: $('tb-fire'), tbSmoke: $('tb-smoke'), tbDash: $('tb-dash'), tbMelee: $('tb-melee'),
  tbSmokeN: $('tb-smoke-n'), joy: $('joy'), joyKnob: $('joy-knob'), fatal: $('fatal'),
  slotMelee: $('slot-melee'), slotShoot: $('slot-shoot'), slotSmoke: $('slot-smoke'), slotRoll: $('slot-roll'),
  slotUse: $('slot-use'), slotSprint: $('slot-sprint'), slotAmmo: $('slot-ammo'), slotSmokeN: $('slot-smoke-n'),
};

// ───────────────────────── 상태 ─────────────────────────
const view = { w: 1280, h: 800, dpr: 1, dist: 50, distTarget: 50, userDist: 50, touch: false };
const G = {
  phase: 'title', missionId: 1, selectedMission: 1, time: 0,
  wanted: 0, suspicion: 0, coolTimer: 0, seenTimer: 99, escalateTimer: 0,
  shake: 0, shakeT: 0, hitFlash: 0, titleT: 0, promptAct: null,
  fps: 60, frameMs: 16, result: null, toastT: 0, damageTaken: 0, graceT: 0,
  cratesBroken: 0, timeScale: 1, ready: false, frames: 0, errors: [],
  rendererBackend: 'none', rapierReady: false,
};
const cam = { x: 690, y: 800 };

let THREE = null, renderer = null, scene = null, camera = null, tex = null, sun = null, hemi = null;
let physics = null, assets = null, world3d = null, raycaster = null;
let heroRig = null, guardRigs = [], guardCones = [], guardMovers = [], bossRigs = {}, bossMovers = {};
let tramRig = null, tramPhy = null;
let rainLines = null, rainDrops = [];
let lampLights = [], lampPool = 6;
const errors = G.errors;

const player = {
  x: 690, y: 800, angle: 0, vx: 0, vy: 0, health: MAX_HP, ammo: MAX_AMMO, smoke: MAX_SMOKE,
  inCar: null, rollT: 0, rollCd: 0, rollDx: 0, rollDy: 0, invuln: 0, fireCd: 0, stepAcc: 0,
  moving: false, sprinting: false, hidden: false, supplyCd: 0,
  meleeT: 0, meleeCd: 0, comboT: 0, combo: 0, fireT: 0, hitT: 0, mover: null, dustAcc: 0,
};

let mission = MISSIONS[1];
let ms = null;
let police = [];
let boss = null;
let cars = [];
let policeCars = [];
let bullets = [];
let smokes = [];
let props = [];
let floaters = [];
let floorRings = [];   // shockwave rings
let muzzlePool = [];
let bulletPool = [];
let slashPool = [];
let objMarker = null, safeRing = null, spotRings = {};
const tram = { x: W.TRAM.startX, dir: 1, waitT: 0, bellT: 1.5, moving: true };

const keys = new Set();
const mouse = { x: 0, y: 0, has: false, down: false };
const stick = { active: false, id: null, x: 0, y: 0, cx: 0, cy: 0 };
const touches = { fire: false, brake: false };
const audio = new AudioEngine();
let touchMode = false;

// ───────────────────────── 유틸 ─────────────────────────
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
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
function fmtTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
}
function showFatal(msg) {
  if (el.fatal) { el.fatal.classList.remove('hidden'); el.fatal.textContent = '오류: ' + msg; }
}
window.addEventListener('error', function (e) {
  const m = String(e.message || e.error || 'error');
  errors.push(m);
});
window.addEventListener('unhandledrejection', function (e) {
  errors.push('rejection: ' + String(e.reason && e.reason.message ? e.reason.message : e.reason));
});

// ───────────────────────── 기록 (localStorage) ─────────────────────────
function loadRecords() {
  const def = { v: 3, cleared: {}, unlocked: 1, bestScore: 0, totalClears: 0 };
  try {
    let raw = localStorage.getItem(REC_KEY);
    if (!raw) raw = localStorage.getItem(REC_OLD_KEY);   // v2 → v3 마이그레이션
    if (!raw) return def;
    const r = JSON.parse(raw);
    if (!r || typeof r !== 'object') return def;
    return {
      v: 3,
      cleared: r.cleared && typeof r.cleared === 'object' ? r.cleared : {},
      unlocked: clamp(Number(r.unlocked) || 1, 1, 3),
      bestScore: Number(r.bestScore) || 0,
      totalClears: Number(r.totalClears) || 0,
    };
  } catch (e) { return def; }
}
function saveRecords() { try { localStorage.setItem(REC_KEY, JSON.stringify(records)); } catch (e) {} }
let records = loadRecords();

function syncTitle() {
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
  for (const k in records.cleared) { if (records.cleared[k] && records.cleared[k].time) bestT += records.cleared[k].time; }
  el.recordsLine.textContent = '완료 ' + done + ' / 3 · 최고 점수 ' + records.bestScore + ' · 최단 기록 ' + (done ? fmtTime(bestT) + ' (합산)' : '—');
  el.btnMute.textContent = audio.muted ? '🔇' : '🔊';
  el.btnMute.classList.toggle('off', audio.muted);
}

// ───────────────────────── 렌더러 생성 (WebGPU → WebGL2 폴백) ─────────────────────────
// 소프트웨어 렌더러(SwiftShader·llvmpipe 등)는 자동으로 '경량 품질'로 내려 GPU 메모리를 아낀다.
function probeGpu() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { tier: 'software', name: 'none' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return { tier: /swiftshader|llvmpipe|software|basic render/i.test(name) ? 'software' : 'hardware', name: name };
  } catch (e) { return { tier: 'hardware', name: 'unknown' }; }
}

async function createRenderer() {
  let gpu = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.gpu && navigator.gpu.requestAdapter) {
      const adapter = await navigator.gpu.requestAdapter();
      gpu = !!adapter;
    }
  } catch (e) { gpu = false; }
  if (gpu) {
    try {
      const ns = await import('three/webgpu');
      const r = new ns.WebGPURenderer({ canvas: canvas, antialias: true });
      await r.init();
      THREE = ns;
      r.toneMapping = ns.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.35;
      r.shadowMap.enabled = true;
      if ('PCFSoftShadowMap' in ns && ns.PCFSoftShadowMap != null) r.shadowMap.type = ns.PCFSoftShadowMap;
      G.rendererBackend = 'webgpu';
      return r;
    } catch (e) {
      errors.push('webgpu fallback: ' + (e && e.message ? e.message : e));
      G.rendererBackend = 'webgl2';
    }
  }
  const gpuInfo = probeGpu();
  G.gpuTier = gpuInfo.tier; G.gpuName = gpuInfo.name;
  THREE = await import('three');
  const r = new THREE.WebGLRenderer({ canvas: canvas, antialias: gpuInfo.tier !== 'software', powerPreference: 'high-performance', alpha: false });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.35;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace;
  // SwiftShader 등에서 드라이버 로그가 null로 오는 경우 three 내부 진단이 예외를 던지지 않도록
  if (r.debug) r.debug.checkShaderErrors = false;
  canvas.addEventListener('webglcontextlost', function (ev) { errors.push('webglcontextlost'); }, false);
  canvas.addEventListener('webglcontextrestored', function () { errors.push('webglcontextrestored'); }, false);
  G.rendererBackend = 'webgl2';
  return r;
}

// ───────────────────────── 씬 구성 ─────────────────────────
function buildScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070f);
  scene.fog = new THREE.FogExp2(0x080c1a, 0.0086);
  camera = new THREE.PerspectiveCamera(36, view.w / view.h, 0.5, 420);
  raycaster = new THREE.Raycaster();

  // 환경맵 (달빛 하늘 + 지평선 불빛) → 젖은 바닥 반사
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    const rt = pm.fromEquirectangular(tex.env);
    scene.environment = rt.texture;
    pm.dispose();
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.6;
  } catch (e) { scene.environment = tex.env; }

  // 조명: 찬 달빛 방향광(그림자) + 하늘/땅 반구광
  hemi = new THREE.HemisphereLight(0x40598c, 0x1c2436, 1.1);
  scene.add(hemi);
  const swTier = G.gpuTier === 'software';
  sun = new THREE.DirectionalLight(0x9cb8ea, 2.6);
  // 소프트웨어 렌더러(SwiftShader)에서는 그림자 패스 생략 → GPU 메모리·시간 절약 (실제 GPU는 그림자 켬)
  sun.castShadow = !swTier;
  if (!swTier) {
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -44; sun.shadow.camera.right = 44;
    sun.shadow.camera.top = 44; sun.shadow.camera.bottom = -44;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 180;
    sun.shadow.bias = -0.0009;
    sun.shadow.normalBias = 0.05;
  }
  scene.add(sun);
  scene.add(sun.target);

  // 가로등·횃불 점광 풀 (근접 N개만 활성 — 소프트웨어 렌더 시 4개)
  lampPool = swTier ? 4 : 6;
  for (let i = 0; i < lampPool; i++) {
    const l = new THREE.PointLight(0xffb060, 0, 34, 1.7);
    scene.add(l); lampLights.push(l);
  }

  // 월드 지오메트리
  world3d = buildWorld3D(THREE, tex);
  scene.add(world3d.root);

  // Rapier 물리 월드 + 정적 콜라이더
  physics = new Physics();
  for (let i = 0; i < world3d.colliders.length; i++) {
    const c = world3d.colliders[i];
    if (c.kind === 'box') physics.addStaticBox(c.x, c.z, c.hw, c.hd, c.h);
    else physics.addStaticCyl(c.x, c.z, c.r, c.h);
  }
  physics.addBoundary(0, 340, 0, 240, 8);

  // 히어로
  heroRig = createCharacter(THREE, 'hero', tex);
  scene.add(heroRig.group);
  player.mover = physics.addMover(player.x * S, player.y * S, 0.7, 0.55, 80);

  // 순사 9명 (리그·시야 콘·캡슐 컨트롤러)
  const coneGeo = new THREE.CircleGeometry(VISION_RANGE * S, 22, -VISION_HALF, VISION_HALF * 2);
  coneGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < W.POLICE_ROUTES.length; i++) {
    const rig = createCharacter(THREE, 'guard', tex);
    scene.add(rig.group);
    guardRigs.push(rig);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 0.12; cone.renderOrder = 2;
    scene.add(cone);
    guardCones.push(cone);
    guardMovers.push(physics.addMover(W.POLICE_ROUTES[i].pts[0][0] * S, W.POLICE_ROUTES[i].pts[0][1] * S, 0.55, 0.5, 62));
  }

  // 보스 리그 (경비대장 A / 헌병 순찰대장 B·C)
  for (const k of ['A', 'B']) {
    const rig = createCharacter(THREE, k === 'A' ? 'bossA' : 'bossB', tex);
    rig.group.visible = false;
    scene.add(rig.group);
    bossRigs[k] = rig;
    bossMovers[k] = physics.addMover(2380 * S, 790 * S, 0.95, 0.8, 150);
  }
  boss = {
    active: false, kind: 'A', name: '', role: '', x: 2380, y: 790, angle: 0, hp: 0, maxHp: 0,
    downed: false, downT: 0, slamCd: 0, slamWind: 0, slamT: 0, hitT: 0, aggro: false,
    patrol: [], pIdx: 0, pauseT: 0, speed: 150, rig: null, mover: null, ramCd: 0, windMax: 0.9,
  };

  // 전차
  tramRig = createTram(THREE, tex);
  scene.add(tramRig.group);
  tramPhy = physics.addCarBody(tram.x * S, W.TRAM.y * S, 0, 1.8, 9.5, 2.1);

  // 주차된 클래식 세단 10대
  for (let i = 0; i < W.CAR_SPAWNS.length; i++) {
    const s = W.CAR_SPAWNS[i];
    const rig = createSedan(THREE, tex, { color: new THREE.Color(s.color).getHex() });
    scene.add(rig.group);
    const c = makeCar(s.x, s.y, s.a, s.color, false);
    c.rig = rig;
    c.phy = physics.addCarBody(s.x * S, s.y * S, yawFromAngle(s.a), 0.55, 1.05, 2.3);
    cars.push(c);
  }
  // 순찰차 풀 4대
  for (let i = 0; i < 4; i++) {
    const rig = createSedan(THREE, tex, { color: 0x131a2b, police: true });
    rig.group.visible = false;
    scene.add(rig.group);
    const c = makeCar(0, 0, 0, '#161c2e', true);
    c.isPolice = true; c.active = false; c.flashT = i * 0.5; c.rig = rig;
    c.phy = physics.addCarBody(-500, -500, 0, 0.55, 1.05, 2.3);
    policeCars.push(c);
  }

  // 동적 상자·기름통
  buildProps();

  // VFX 풀
  initVfx();

  // 목표 마커 / 안가 링 / 전단지 링
  buildMarkers();

  // 빗줄기
  buildRain();
}

function makeCar(x, y, a, color, isPolice) {
  return {
    x: x, y: y, angle: a, vx: 0, vy: 0, fSpeed: 0, lSpeed: 0, color: color, driver: null, isPolice: !!isPolice,
    active: true, crashCd: 0, aiThrottle: 0, aiSteer: 0, revT: 0, ramCd: 0, flashT: 0, hornT: 1, stuckT: 0,
    rig: null, phy: null, forcedLights: false,
  };
}

// ───────────────────────── 상자·기름통 ─────────────────────────
function createPropMesh(p) {
  const g = new THREE.Group();
  const M = world3d.M;
  if (p.kind === 'barrel') {
    const u = p.hy * 2;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r * 0.9, u, 12), M.crate);
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    for (const yy of [-u * 0.28, u * 0.28]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 1.04, p.r * 1.04, u * 0.1, 12), M.barrelBand);
      band.position.y = yy; g.add(band);
    }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.86, p.r * 0.86, 0.08, 12), M.crateEdge);
    lid.position.y = u * 0.5; g.add(lid);
  } else {
    const u = p.hy * 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(u, u, u), M.crate);
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    for (const yy of [-u * 0.32, u * 0.32]) {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(u * 1.04, u * 0.12, u * 1.04), M.crateEdge);
      bat.position.y = yy; bat.castShadow = true; g.add(bat);
    }
    const diag = new THREE.Mesh(new THREE.BoxGeometry(u * 0.12, u * 1.02, u * 1.04), M.crateEdge);
    diag.position.z = 0.01; g.add(diag);
  }
  return g;
}
function buildProps() {
  props = [];
  for (let i = 0; i < PROP_DEFS.length; i++) {
    const def = PROP_DEFS[i];
    const u = def.size * S;
    let p;
    if (def.kind === 'barrel') {
      const r = u * 0.42, hy = u * 0.5;
      p = { kind: 'barrel', x: def.x * S, z: def.y * S, hy: hy, r: r, hx: r, hz: r, big: false, x0: def.x, y0: def.y, sizePx: def.size };
    } else {
      const hs = u * 0.5;
      p = { kind: 'crate', x: def.x * S, z: def.y * S, hy: hs, hx: hs, hz: hs, big: !!def.big, x0: def.x, y0: def.y, sizePx: def.size };
    }
    p.broken = false; p.fadeT = 0;
    p.mesh = createPropMesh(p);
    scene.add(p.mesh);
    physics.addPropBody(p);
    props.push(p);
  }
}
function resetProps() {
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.body) physics.removePropBody(p);
    if (p.mesh) {
      scene.remove(p.mesh);
      p.mesh.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
  }
  G.cratesBroken = 0;
  buildProps();
}
function breakProp(p, dx, dz, power) {
  if (!p || p.broken || !p.body) return;
  p.broken = true; p.fadeT = 1.6; G.cratesBroken++;
  try {
    p.body.applyImpulse({ x: dx * power, y: power * 0.78 + 5.5, z: dz * power }, true);
    p.body.applyTorqueImpulse({ x: (Math.random() - 0.5) * power * 0.42, y: (Math.random() - 0.5) * power * 0.3, z: (Math.random() - 0.5) * power * 0.42 }, true);
  } catch (e) {}
  spawnBurst(p.x, p.z, p.hy * 2.4, 22, 0xe0aa62, 8, 4.4);
  audio.crateBreak(); addShake(0.16);
}
function pushProp(p, dx, dz, power) {
  if (!p || p.broken || !p.body) return;
  try {
    p.body.applyImpulse({ x: dx * power, y: power * 0.1, z: dz * power }, true);
    p.body.applyTorqueImpulse({ x: (Math.random() - 0.5) * power * 0.15, y: (Math.random() - 0.5) * power * 0.1, z: (Math.random() - 0.5) * power * 0.15 }, true);
  } catch (e) {}
}

// ───────────────────────── VFX ─────────────────────────
let pPos, pCol, pGeo, pPoints, parts = [];
const PMAX = 420;

function initVfx() {
  // 파티클 Points
  pPos = new Float32Array(PMAX * 3); pCol = new Float32Array(PMAX * 3);
  pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  pGeo.setDrawRange(0, 0);
  const pMat = new THREE.PointsMaterial({ size: 0.36, map: tex.halo, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  pPoints = new THREE.Points(pGeo, pMat);
  pPoints.frustumCulled = false;
  scene.add(pPoints);

  // 베기 크레센트 4 (금빛 초승달 스프라이트 — 빌보드)
  for (let i = 0; i < 4; i++) {
    const m = new THREE.SpriteMaterial({ map: tex.slash, color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(m);
    sp.visible = false; sp.renderOrder = 6;
    scene.add(sp);
    slashPool.push({ mesh: sp, life: 0, max: 0.3, spin: 1, angle: 0, combo: 1 });
  }
  // 충격파 링 4
  for (let i = 0; i < 4; i++) {
    const g = new THREE.RingGeometry(0.84, 1.0, 40);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.visible = false; mesh.renderOrder = 4;
    scene.add(mesh);
    floorRings.push({ mesh: mesh, life: 0, max: 0.55, r0: 1, r1: 8 });
  }
  // 머즐 플래시 스프라이트 4
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex.muzzle, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.visible = false; scene.add(sp);
    muzzlePool.push({ sprite: sp, life: 0 });
  }
  // 탄환 트레이서 8
  for (let i = 0; i < 8; i++) {
    const g = new THREE.BoxGeometry(0.1, 0.1, 2.4);
    const m = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.visible = false; scene.add(mesh);
    bulletPool.push(mesh);
  }
}
function spawnBurst(wx, wy, yUnit, n, color, power, up) {
  const c = new THREE.Color(color);
  for (let i = 0; i < n && parts.length < PMAX; i++) {
    const a = Math.random() * Math.PI * 2, sp = (0.4 + Math.random()) * power;
    parts.push({
      x: wx * S, y: yUnit || 1.2, z: wy * S,
      vx: Math.cos(a) * sp, vy: (0.4 + Math.random() * 0.6) * (up || 2.5), vz: Math.sin(a) * sp,
      life: 0.35 + Math.random() * 0.35, max: 0.7, r: c.r, g: c.g, b: c.b,
    });
  }
}
function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.06) { p.y = 0.06; p.vy *= -0.32; p.vx *= 0.7; p.vz *= 0.7; }
  }
  const n = parts.length;
  for (let i = 0; i < n; i++) {
    const p = parts[i];
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
    const f = Math.min(1, p.life / (p.max * 0.6));
    pCol[i * 3] = p.r * f; pCol[i * 3 + 1] = p.g * f; pCol[i * 3 + 2] = p.b * f;
  }
  pGeo.setDrawRange(0, n);
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.color.needsUpdate = true;
}
function spawnSlash(px, py, angle, combo) {
  const slot = slashPool.find(function (s) { return s.life <= 0; }) || slashPool[0];
  slot.life = slot.max = combo === 3 ? 0.42 : 0.32;
  slot.spin = combo === 2 ? -1 : 1;
  slot.angle = angle; slot.combo = combo;
  slot.mesh.position.set(px * S + Math.cos(angle) * 1.15, 1.5, py * S + Math.sin(angle) * 1.15);
  slot.mesh.material.color.setHex(combo === 3 ? 0xffe6b0 : 0xffc470);
  slot.mesh.visible = true;
}
function updateSlashes(dt) {
  for (let i = 0; i < slashPool.length; i++) {
    const s = slashPool[i];
    if (s.life <= 0) continue;
    s.life -= dt;
    const t = clamp(1 - s.life / s.max, 0, 1);
    const sc = (s.combo === 3 ? 10.5 : 7.6) + (s.combo === 3 ? 8.5 : 6.0) * t;
    s.mesh.scale.set(sc, sc, 1);
    s.mesh.material.rotation = -(s.angle + Math.PI / 2) + s.spin * (t - 0.5) * 1.1;
    s.mesh.material.opacity = Math.pow(1 - t, 1.25) * 0.98;
    if (s.life <= 0) { s.mesh.visible = false; s.mesh.material.opacity = 0; }
  }
}
function spawnFloorRing(px, py, maxRx, colorHex, dur) {
  const r = floorRings.find(function (x) { return x.life <= 0; }) || floorRings[0];
  r.life = r.max = dur || 0.55; r.r1 = maxRx;
  r.mesh.position.set(px * S, 0.14, py * S);
  r.mesh.material.color.setHex(colorHex);
  r.mesh.visible = true;
}
function updateFloorRings(dt) {
  for (let i = 0; i < floorRings.length; i++) {
    const r = floorRings[i];
    if (r.life <= 0) continue;
    r.life -= dt;
    const t = clamp(1 - r.life / r.max, 0, 1);
    const sc = r.r1 * (0.2 + 0.8 * t);
    r.mesh.scale.set(sc, 1, sc);
    r.mesh.material.opacity = Math.pow(1 - t, 1.4) * 0.75;
    if (r.life <= 0) { r.mesh.visible = false; }
  }
}
function spawnMuzzle(px, py, angle) {
  const m = muzzlePool.find(function (x) { return x.life <= 0; }) || muzzlePool[0];
  m.life = 0.07;
  m.sprite.position.set(px * S + Math.cos(angle) * 0.9, 1.5, py * S + Math.sin(angle) * 0.9);
  m.sprite.scale.set(1.9, 1.9, 1);
  m.sprite.material.opacity = 1;
  m.sprite.visible = true;
}
function updateMuzzles(dt) {
  for (let i = 0; i < muzzlePool.length; i++) {
    const m = muzzlePool[i];
    if (m.life <= 0) continue;
    m.life -= dt;
    if (m.life <= 0) m.sprite.visible = false;
  }
}
function spawnSmokeCloud(px, py) {
  const g = new THREE.Group();
  const sprites = [];
  for (let i = 0; i < 13; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex.puff, color: 0xdbe4f4, transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(mat);
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 0.62 * 128 * S;
    const sc = 4.6 + Math.random() * 4.8;
    s.position.set(px * S + Math.cos(a) * rr, 1.5 + Math.random() * 1.8, py * S + Math.sin(a) * rr);
    s.scale.set(sc, sc, 1);
    s.material.rotation = Math.random() * 6;
    g.add(s); sprites.push({ sprite: s, sc: sc });
  }
  scene.add(g);
  smokes.push({ x: px, y: py, r: 128, a: 0.05, life: 6.4, maxLife: 6.4, group: g, sprites: sprites });
}
function updateSmokeVisuals(dt, t) {
  for (let i = 0; i < smokes.length; i++) {
    const s = smokes[i];
    for (let k = 0; k < s.sprites.length; k++) {
      const sp = s.sprites[k];
      sp.sprite.material.opacity = s.a * 0.5;
      const sc = sp.sc * (0.75 + 0.35 * s.a) * (1 + Math.sin(t * 0.8 + k) * 0.04);
      sp.sprite.scale.set(sc, sc, 1);
      sp.sprite.material.rotation += dt * 0.25 * (k % 2 ? 1 : -1);
    }
  }
}

// ───────────────────────── 목표 마커 · 링 ─────────────────────────
function buildMarkers() {
  // 목표 마커 (지면 링 + 빛기둥 + 부유 다이아)
  objMarker = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 36), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; objMarker.add(ring);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 10, 10, 1, true), beamMat);
  beam.position.y = 5; objMarker.add(beam);
  const gemMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb545, emissiveIntensity: 2.2, roughness: 0.3, metalness: 0.4 });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), gemMat);
  gem.position.y = 4.4; objMarker.add(gem);
  objMarker.userData = { ring: ring, beam: beam, gem: gem };
  objMarker.visible = false;
  scene.add(objMarker);

  // 안가 링
  const sg = new THREE.RingGeometry(POI.safehouse.r * S - 0.5, POI.safehouse.r * S, 44);
  sg.rotateX(-Math.PI / 2);
  safeRing = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x7fe09a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  safeRing.position.set(POI.safehouse.x * S, 0.13, POI.safehouse.y * S);
  scene.add(safeRing);

  // 전단지 스팟 링
  for (const k in LEAFLET_SPOTS) {
    const sp = LEAFLET_SPOTS[k];
    const g = new THREE.RingGeometry(sp.r * S - 0.9, sp.r * S, 36);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(sp.x * S, 0.14, sp.y * S);
    m.visible = false;
    scene.add(m);
    spotRings[k] = m;
  }
}
function updateMarkers(dt, t) {
  const m = ms ? ms.marker : null;
  if (m && G.phase === 'playing') {
    objMarker.visible = true;
    objMarker.position.set(m.x * S, 0, m.y * S);
    const col = m.color === 'green' ? 0x86e6a0 : 0xffc860;
    objMarker.userData.ring.material.color.setHex(col);
    objMarker.userData.beam.material.color.setHex(col);
    objMarker.userData.gem.material.emissive.setHex(col);
    objMarker.userData.gem.material.color.setHex(col);
    const pulse = 1 + Math.sin(t * 4) * 0.08;
    objMarker.userData.ring.scale.set(pulse, pulse, 1);
    objMarker.userData.ring.material.opacity = 0.45 + Math.sin(t * 4) * 0.18;
    objMarker.userData.gem.rotation.y += dt * 2.2;
    objMarker.userData.gem.position.y = 4.4 + Math.sin(t * 2.4) * 0.3;
  } else objMarker.visible = false;
  if (safeRing) safeRing.material.opacity = 0.22 + Math.sin(t * 2.2) * 0.08;
  for (const k in spotRings) {
    const on = ms && ms.id === 2 && ms.spots && ms.spots[k] && !ms.spots[k].spread && G.phase === 'playing';
    spotRings[k].visible = !!on;
    if (on) spotRings[k].material.opacity = 0.3 + Math.sin(t * 3 + sp(k)) * 0.14;
  }
}
function sp(k) { return k === 'station' ? 0 : (k === 'park' ? 2 : 4); }

// ───────────────────────── 비 ─────────────────────────
function buildRain() {
  const N = G.gpuTier === 'software' ? 620 : 1100;
  const pos = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x9fb9e2, transparent: true, opacity: 0.3, fog: true });
  rainLines = new THREE.LineSegments(geo, mat);
  rainLines.frustumCulled = false;
  scene.add(rainLines);
  for (let i = 0; i < N; i++) {
    rainDrops.push({ x: (Math.random() - 0.5) * 80, y: Math.random() * 40, z: (Math.random() - 0.5) * 60, len: 0.8 + Math.random() * 0.9, sp: 40 + Math.random() * 22 });
  }
}
function updateRain(dt) {
  if (!rainLines) return;
  const cx = cam.x * S, cz = cam.y * S;
  const pos = rainLines.geometry.attributes.position.array;
  const wind = 4.5;
  for (let i = 0; i < rainDrops.length; i++) {
    const d = rainDrops[i];
    d.y -= d.sp * dt; d.x += wind * dt;
    if (d.y < 0 || Math.abs(d.x) > 46 || Math.abs(d.z) > 36) {
      d.x = (Math.random() - 0.5) * 84 - 6; d.y = 30 + Math.random() * 12; d.z = (Math.random() - 0.5) * 60;
    }
    const o = i * 6;
    const px = cx + d.x, pz = cz + d.z;
    pos[o] = px; pos[o + 1] = d.y; pos[o + 2] = pz;
    pos[o + 3] = px - wind * 0.03; pos[o + 4] = d.y + d.len; pos[o + 5] = pz;
  }
  rainLines.geometry.attributes.position.needsUpdate = true;
}

// ───────────────────────── 입력 ─────────────────────────
function initTouchMode() {
  touchMode = (view.w <= 820) || (function () { try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
  view.touch = touchMode;
  document.body.classList.toggle('has-touch', touchMode);
}

function bindInput() {
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') e.preventDefault();
    if (e.repeat) { keys.add(code); return; }
    keys.add(code);
    if (G.phase === 'title') {
      if (code === 'Enter') startSelected();
      return;
    }
    if (code === 'KeyM') { toggleMute(); return; }
    if (G.phase === 'result') {
      if (code === 'Enter' && G.result && G.result.success) nextOrTitle();
      else if (code === 'KeyR') startMission(G.missionId);
      return;
    }
    if (code === 'Escape' || code === 'KeyP') { togglePause(G.phase === 'playing'); return; }
    if (G.phase !== 'playing') return;
    if (code === 'KeyE' || code === 'KeyF') doInteract();
    if (code === 'KeyJ') fireShot();
    if (code === 'KeyK') doMelee();
    if (code === 'KeyQ') throwSmoke();
    if (code === 'Space') onSpaceDown(false);
  });
  window.addEventListener('keyup', function (e) { keys.delete(e.code); });
  window.addEventListener('blur', function () {
    keys.clear(); mouse.down = false; touches.brake = false;
  });

  canvas.addEventListener('mousemove', function (e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.has = true;
  });
  canvas.addEventListener('mousedown', function (e) {
    if (touchMode && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
    if (G.phase !== 'playing') return;
    if (e.button === 0) { mouse.down = true; fireShot(); }
    else if (e.button === 2) { throwSmoke(); }
    e.preventDefault();
  });
  window.addEventListener('mouseup', function () { mouse.down = false; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    view.userDist = clamp(view.userDist + (e.deltaY > 0 ? 4 : -4), 36, 96);
    applyZoom();
  }, { passive: false });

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
    node.addEventListener('pointerdown', function (e) { e.preventDefault(); node.classList.add('down'); if (onDown) onDown(); });
    const up = function () { node.classList.remove('down'); if (onUp) onUp(); };
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    node.addEventListener('pointerleave', up);
    node.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  bindTouchBtn(el.tbInteract, function () { if (G.phase === 'playing') doInteract(); });
  bindTouchBtn(el.tbDash, function () {
    if (G.phase !== 'playing') return;
    if (player.inCar) touches.brake = true; else startRoll();
  }, function () { touches.brake = false; });
  bindTouchBtn(el.tbSmoke, function () { if (G.phase === 'playing') throwSmoke(); });
  bindTouchBtn(el.tbFire, function () { touches.fire = true; if (G.phase === 'playing') fireShot(); }, function () { touches.fire = false; });
  bindTouchBtn(el.tbMelee, function () { if (G.phase === 'playing') doMelee(); });

  // UI 버튼
  el.btnStart.addEventListener('click', function () { audio.init(); audio.click(); startSelected(); });
  $('btn-howto').addEventListener('click', function () { el.howto.classList.remove('hidden'); });
  $('btn-howto-close').addEventListener('click', function () { el.howto.classList.add('hidden'); });
  el.btnMute.addEventListener('click', function () { toggleMute(); });
  el.btnPause.addEventListener('click', function () { togglePause(G.phase === 'playing'); });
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
}

function toggleMute() {
  audio.init();
  audio.setMuted(!audio.muted);
  try { localStorage.setItem(MUTE_KEY, audio.muted ? '1' : '0'); } catch (e) {}
  el.btnMute.textContent = audio.muted ? '🔇' : '🔊';
  el.btnMute.classList.toggle('off', audio.muted);
}
function onSpaceDown(touch) {
  if (G.phase !== 'playing') return;
  if (player.inCar) { if (touch) touches.brake = true; return; }
  startRoll();
}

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
function screenToWorld(sx, sy) {
  const nx = (sx / view.w) * 2 - 1, ny = -(sy / view.h) * 2 + 1;
  raycaster.setFromCamera({ x: nx, y: ny }, camera);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  const t = (1.2 - o.y) / (d.y || -0.001);
  return { x: (o.x + d.x * t) / S, y: (o.z + d.z * t) / S };
}

// ───────────────────────── 월드 리셋 · 미션 초기화 ─────────────────────────
function resetWorld(missionId) {
  mission = MISSIONS[missionId];
  G.missionId = missionId;
  bullets.length = 0; smokes.length = 0; parts.length = 0;
  for (let i = 0; i < smokes.length; i++) {}
  // 남아있는 연막 그룹 제거는 updateSmokes에서 처리되므로 여기서는 비우기만
  for (const k in smokes) {}
  clearAllSmokes();
  player.x = mission.spawn.x; player.y = mission.spawn.y; player.angle = mission.spawn.a || 0;
  player.vx = 0; player.vy = 0; player.health = MAX_HP; player.ammo = MAX_AMMO; player.smoke = MAX_SMOKE;
  player.inCar = null; player.rollT = 0; player.rollCd = 0; player.invuln = 0; player.fireCd = 0; player.stepAcc = 0;
  player.meleeT = 0; player.meleeCd = 0; player.comboT = 0; player.combo = 0; player.fireT = 0;
  player.moving = false; player.sprinting = false; player.hidden = false;
  physics.teleportMover(player.mover, player.x * S, player.y * S);

  // 순사
  police.length = 0;
  for (let i = 0; i < W.POLICE_ROUTES.length; i++) {
    const r = W.POLICE_ROUTES[i];
    let f = 0;
    if (r.pts.length > 1) f = Math.atan2(r.pts[1][1] - r.pts[0][1], r.pts[1][0] - r.pts[0][0]);
    physics.teleportMover(guardMovers[i], r.pts[0][0] * S, r.pts[0][1] * S);
    police.push({
      id: r.id, route: r, x: r.pts[0][0], y: r.pts[0][1], angle: f, facing: f,
      state: 'patrol', wp: 1, pauseT: 0, sweepT: i * 0.7, lastKnown: null,
      downT: 0, attackCd: 0, saw: 0, suspT: 0, searchT: 0, stuckT: 0, stepT: 0,
      rig: guardRigs[i], mover: guardMovers[i], cone: guardCones[i],
    });
  }
  // 보스 비활성
  boss.active = false; boss.downed = false; boss.hp = 0; boss.slamWind = 0;
  for (const k of ['A', 'B']) bossRigs[k].group.visible = false;

  // 차량
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i], s = W.CAR_SPAWNS[i];
    c.x = s.x; c.y = s.y; c.angle = s.a; c.vx = 0; c.vy = 0; c.fSpeed = 0; c.lSpeed = 0;
    c.driver = null; c.active = true; c.crashCd = 0; c.aiThrottle = 0; c.aiSteer = 0; c.revT = 0; c.ramCd = 0; c.stuckT = 0;
  }
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    c.active = false; c.driver = null; c.vx = 0; c.vy = 0; c.fSpeed = 0; c.lSpeed = 0; c.x = 0; c.y = 0;
  }
  tram.x = W.TRAM.startX; tram.dir = 1; tram.waitT = 0; tram.bellT = 1.5; tram.moving = true;

  // 상자·기름통 리셋
  resetProps();

  G.time = 0; G.suspicion = 0; G.coolTimer = 0; G.seenTimer = 99; G.escalateTimer = 0;
  G.shake = 0; G.shakeT = 0; G.hitFlash = 0; G.damageTaken = 0; G.wanted = 0; G.promptAct = null; G.graceT = 0;
  audio.stopEngine();
  hudCache.hp = -1; hudCache.ammo = -1; hudCache.smoke = -1; hudCache.wanted = -1; hudCache.objective = ''; hudCache.area = ''; hudCache.bossVis = null; hudCache.bossKey = ''; hudCache.timer = '';
  for (const k in floaters) {}
  clearFloaters();
}
function clearAllSmokes() {
  for (let i = 0; i < smokes.length; i++) {
    const s = smokes[i];
    scene.remove(s.group);
    for (let k = 0; k < s.sprites.length; k++) s.sprites[k].sprite.material.dispose();
  }
  smokes.length = 0;
}
function clearFloaters() {
  for (let i = 0; i < floaters.length; i++) { if (floaters[i].el.parentNode) floaters[i].el.parentNode.removeChild(floaters[i].el); }
  floaters.length = 0;
}

function initMissionState(id) {
  if (id === 1) {
    ms = { id: 1, step: 0, doc: false, marker: null, objective: '', objectivePlain: '', inSafe: false };
    activateBoss('A', 2386, 790);
  } else if (id === 2) {
    const spots = {};
    for (const k in LEAFLET_SPOTS) spots[k] = { key: k, x: LEAFLET_SPOTS[k].x, y: LEAFLET_SPOTS[k].y, r: LEAFLET_SPOTS[k].r, name: LEAFLET_SPOTS[k].name, spread: false };
    ms = { id: 2, step: 0, spots: spots, count: 0, alarmFired: false, marker: null, objective: '', objectivePlain: '', inSafe: false };
  } else {
    ms = { id: 3, step: 0, marker: null, objective: '', objectivePlain: '', inSafe: false, escapedByCar: false };
    activateBoss('C', 1715, 1925);
  }
}

// ───────────────────────── 보스 ─────────────────────────
const BOSS_DEFS = {
  A: { name: '보안관청 경비대장', role: '금고 수호', hp: 110, speed: 148, patrol: [[2386, 790], [2500, 792], [2220, 794]], wind: 0.95, dmg: 16 },
  B: { name: '헌병 순찰대장', role: '경보 추격대', hp: 92, speed: 176, patrol: [[0, 0]], wind: 0.8, dmg: 14 },
  C: { name: '헌병 순찰대장', role: '경성역 검문소', hp: 110, speed: 158, patrol: [[1715, 1925], [1620, 1930], [1812, 1928]], wind: 0.9, dmg: 16 },
};
function activateBoss(kind, x, y) {
  const def = BOSS_DEFS[kind];
  boss.active = true; boss.kind = kind; boss.name = def.name; boss.role = def.role;
  boss.hp = boss.maxHp = def.hp; boss.speed = def.speed;
  boss.downed = false; boss.downT = 0; boss.slamCd = 1.2; boss.slamWind = 0; boss.slamT = 0; boss.hitT = 0; boss.aggro = false; boss.ramCd = 0;
  boss.windMax = def.wind; boss.dmg = def.dmg;
  boss.patrol = def.patrol.map(function (p) { return { x: p[0], y: p[1] }; });
  boss.pIdx = 1 % boss.patrol.length; boss.pauseT = 0;
  boss.x = x; boss.y = y; boss.angle = 0;
  boss.rig = bossRigs[kind === 'A' ? 'A' : 'B'];
  boss.mover = bossMovers[kind === 'A' ? 'A' : 'B'];
  for (const k of ['A', 'B']) bossRigs[k].group.visible = (k === (kind === 'A' ? 'A' : 'B'));
  physics.teleportMover(boss.mover, x * S, y * S);
}
function damageBoss(amount, dx, dy) {
  if (!boss || !boss.active || boss.downed) return;
  boss.hp = Math.max(0, boss.hp - amount); boss.hitT = 0.22; boss.aggro = true;
  addFloater(boss.x + (Math.random() - 0.5) * 20, boss.y - 10, '-' + amount, '#ffd27a', 17);
  spawnBurst(boss.x, boss.y, 2.4, 9, 0xffc070, 5, 2.4);
  addShake(0.22); audio.hit();
  el.bossBar.classList.remove('hit'); void el.bossBar.offsetWidth; el.bossBar.classList.add('hit');
  if (boss.hp <= 0) {
    boss.downed = true; boss.slamWind = 0; boss.downT = 99999;
    toast(boss.name + ' 제압! 검문이 무너졌다', 'good', 2.6);
    audio.alert(); addShake(0.45); spawnFloorRing(boss.x, boss.y, 10, 0xffd27a, 0.7);
    addFloater(boss.x, boss.y - 20, '제압!', '#ffe3a6', 20);
  }
}
function updateBoss(dt) {
  if (!boss || !boss.active) return;
  const rig = boss.rig;
  if (boss.downed) {
    // 기절 상태 유지
    return;
  }
  if (boss.hitT > 0) boss.hitT -= dt;
  if (boss.ramCd > 0) boss.ramCd -= dt;
  const dx = player.x - boss.x, dy = player.y - boss.y;
  const d = Math.hypot(dx, dy);
  const toP = Math.atan2(dy, dx);
  if (d < 480) boss.aggro = true; else if (d > 820) boss.aggro = false;

  if (boss.slamWind > 0) {
    boss.slamWind -= dt;
    boss.angle = turnToward(boss.angle, toP, dt * 3.5);
    if (boss.slamWind <= 0) {
      boss.slamT = 0.28;
      spawnFloorRing(boss.x, boss.y, 11, 0xff6a4a, 0.6);
      spawnBurst(boss.x + Math.cos(boss.angle) * 30, boss.y + Math.sin(boss.angle) * 30, 0.4, 18, 0xd9a45e, 7, 2.6);
      audio.thud(); addShake(0.6);
      if (d < 100) damagePlayer(boss.dmg, 'melee', boss.x, boss.y);
      boss.slamCd = 2.1;
    }
    return;
  }
  if (boss.slamT > 0) boss.slamT -= dt;
  if (boss.slamCd > 0) boss.slamCd -= dt;

  if (boss.aggro && G.graceT <= 0) {
    if (d > 78) {
      const spd = boss.speed;
      const bx = boss.x, by = boss.y;
      physics.moveMover(boss.mover, Math.cos(toP) * spd * dt * S, Math.sin(toP) * spd * dt * S);
      boss.angle = turnToward(boss.angle, toP, dt * 6);
      const moved = Math.hypot(boss.x - bx, boss.y - by);
      if (moved < spd * dt * 0.2) boss.stuckT = (boss.stuckT || 0) + dt; else boss.stuckT = 0;
    } else {
      boss.angle = turnToward(boss.angle, toP, dt * 6);
    }
    if (d < 100 && boss.slamCd <= 0) {
      boss.slamWind = boss.windMax; boss.slamCd = 1.2;
      audio.bossWindup();
    }
    // 차량 돌진 피해
    if (player.inCar && boss.ramCd <= 0) {
      const c = player.inCar;
      if (Math.hypot(c.x - boss.x, c.y - boss.y) < 46 && Math.abs(c.fSpeed) > 110) {
        boss.ramCd = 0.9;
        damageBoss(Math.min(45, 22 + Math.abs(c.fSpeed) * 0.04), Math.cos(c.angle), Math.sin(c.angle));
        c.vx *= 0.6; c.vy *= 0.6; addShake(0.4);
      }
    }
  } else {
    // 순찰
    if (boss.patrol.length > 1) {
      if (boss.pauseT > 0) { boss.pauseT -= dt; boss.angle += Math.sin(G.time * 2.1) * dt * 1.1; }
      else {
        const t = boss.patrol[boss.pIdx];
        const tdx = t.x - boss.x, tdy = t.y - boss.y; const td = Math.hypot(tdx, tdy);
        if (td < 12) { boss.pauseT = 1.4; boss.pIdx = (boss.pIdx + 1) % boss.patrol.length; }
        else {
          physics.moveMover(boss.mover, tdx / td * 62 * dt * S, tdy / td * 62 * dt * S);
          boss.angle = turnToward(boss.angle, Math.atan2(tdy, tdx), dt * 4);
        }
      }
    }
  }
}
function bossEngaged() {
  if (!boss || !boss.active || boss.downed) return false;
  return Math.hypot(player.x - boss.x, player.y - boss.y) < 360;
}

// ───────────────────────── 플레이어 ─────────────────────────
function startRoll() {
  if (player.rollCd > 0 || player.rollT > 0 || player.inCar) return;
  const inp = getMoveInput();
  let dx = inp.x, dy = inp.y;
  if (Math.hypot(dx, dy) < 0.2) { dx = Math.cos(player.angle); dy = Math.sin(player.angle); }
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  player.rollT = ROLL_TIME; player.rollCd = ROLL_CD; player.invuln = 0.36; player.rollDx = dx; player.rollDy = dy;
  audio.roll(); flashSlot('roll');
  spawnBurst(player.x, player.y, 0.3, 6, 0x8a94aa, 3, 1.2);
}
function updatePlayer(dt) {
  player.fireCd = Math.max(0, player.fireCd - dt); player.rollCd = Math.max(0, player.rollCd - dt);
  player.invuln = Math.max(0, player.invuln - dt); player.meleeCd = Math.max(0, player.meleeCd - dt);
  player.meleeT = Math.max(0, player.meleeT - dt); player.fireT = Math.max(0, player.fireT - dt);
  player.comboT = Math.max(0, player.comboT - dt); if (player.comboT <= 0) player.combo = 0;
  if (player.inCar) {
    const c = player.inCar;
    player.x = c.x; player.y = c.y; player.angle = c.angle;
    player.moving = Math.abs(c.fSpeed) > 16; player.sprinting = false; player.rollT = 0;
    physics.teleportMover(player.mover, c.x * S, c.y * S);
    return;
  }
  const inp = getMoveInput();
  player.moving = inp.mag > 0.08;
  const wantSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && player.moving && inp.mag > 0.55;
  player.sprinting = wantSprint;
  let dx = 0, dy = 0;
  if (player.rollT > 0) {
    player.rollT -= dt;
    dx = player.rollDx * ROLL_SPEED * dt; dy = player.rollDy * ROLL_SPEED * dt;
    player.angle = Math.atan2(player.rollDy, player.rollDx);
    player.dustAcc += dt;
    if (player.dustAcc > 0.05) { player.dustAcc = 0; spawnBurst(player.x, player.y, 0.25, 2, 0x7a849a, 1.5, 0.8); }
    // 구르기(대시)로 상자 밀치기·격파
    const ax = Math.cos(player.angle), ay = Math.sin(player.angle);
    for (let i = 0; i < props.length; i++) {
      const p = props[i]; if (p.broken) continue;
      const pdx = p.x / S - player.x, pdy = p.z / S - player.y;
      if (Math.abs(pdx) < 30 && Math.abs(pdy) < 30 && Math.hypot(pdx, pdy) < 34) {
        breakProp(p, ax, ay, 16);
      }
    }
  } else if (player.moving) {
    const spd = wantSprint ? SPRINT_SPEED : WALK_SPEED;
    dx = inp.x * spd * dt * inp.mag; dy = inp.y * spd * dt * inp.mag;
    if (inp.mag > 0.15) player.angle = Math.atan2(inp.y, inp.x);
    player.stepAcc += spd * dt * inp.mag;
    if (player.stepAcc > (wantSprint ? 60 : 46)) { player.stepAcc = 0; audio.step(wantSprint); }
  } else if (mouse.has && !view.touch) {
    const wp = screenToWorld(mouse.x, mouse.y);
    player.angle = Math.atan2(wp.y - player.y, wp.x - player.x);
  }
  if (dx !== 0 || dy !== 0) {
    const r = physics.moveMover(player.mover, dx * S, dy * S);
    player.x = r.x / S; player.y = r.z / S;
  }
}
function damagePlayer(amount, kind, sx, sy) {
  if (G.phase !== 'playing') return;
  if (player.invuln > 0) return;
  player.health -= amount; G.damageTaken += amount;
  G.hitFlash = 0.42; addShake(kind === 'melee' ? 0.36 : 0.3);
  audio.hit();
  if (sx != null) {
    const l = Math.hypot(player.x - sx, player.y - sy) || 1;
    const kx = (player.x - sx) / l * 18, ky = (player.y - sy) / l * 18;
    if (!player.inCar) {
      const r = physics.moveMover(player.mover, kx * S, ky * S);
      player.x = r.x / S; player.y = r.z / S;
      player.invuln = 0.75;
    } else player.invuln = 0.4;
  }
  addFloater(player.x, player.y, '-' + Math.round(amount), '#ff8d7a', 15);
  if (player.health <= 0) { player.health = 0; finishMission(false, '체포'); }
}

// ───────────────────────── 근접 콤보 ─────────────────────────
function doMelee() {
  if (G.phase !== 'playing' || player.inCar || player.meleeCd > 0) return false;
  const combo = player.comboT > 0 ? (player.combo % 3) + 1 : 1;
  player.combo = combo; player.comboT = COMBO_WINDOW;
  player.meleeT = MELEE_DUR; player.meleeCd = combo === 3 ? MELEE_CD3 : MELEE_CD;
  audio.slash(combo); flashSlot('melee');
  spawnSlash(player.x, player.y, player.angle, combo);
  addShake(combo === 3 ? 0.28 : 0.12);
  applyMeleeHit(combo);
  return true;
}
function applyMeleeHit(combo) {
  const range = combo === 3 ? 66 : 54;
  const half = combo === 3 ? 1.2 : 1.0;
  const ax = Math.cos(player.angle), ay = Math.sin(player.angle);
  let hit = false;
  for (let i = 0; i < police.length; i++) {
    const p = police[i]; if (p.state === 'downed') continue;
    const ddx = p.x - player.x, ddy = p.y - player.y; const d = Math.hypot(ddx, ddy);
    if (d < range + 10 && Math.abs(angDiff(Math.atan2(ddy, ddx), player.angle)) < half) { stunGuard(p); hit = true; }
  }
  if (boss && boss.active && !boss.downed) {
    const ddx = boss.x - player.x, ddy = boss.y - player.y; const d = Math.hypot(ddx, ddy);
    if (d < range + 24 && Math.abs(angDiff(Math.atan2(ddy, ddx), player.angle)) < half + 0.2) {
      damageBoss(combo === 3 ? 26 : (combo === 2 ? 15 : 12), ax, ay); hit = true;
    }
  }
  for (let i = 0; i < props.length; i++) {
    const p = props[i]; if (p.broken) continue;
    const ddx = p.x / S - player.x, ddy = p.z / S - player.y; const d = Math.hypot(ddx, ddy);
    if (d > range + 18) continue;
    const dd = Math.atan2(ddy, ddx);
    if (Math.abs(angDiff(dd, player.angle)) < half + 0.45) {
      if (combo === 3) { breakProp(p, ax, ay, 32); hit = true; }
      else pushProp(p, ddx / (d || 1), ddy / (d || 1), combo === 2 ? 10 : 6);
    }
  }
  if (combo === 3) {
    for (let i = 0; i < props.length; i++) {
      const p = props[i]; if (p.broken) continue;
      const ddx = p.x / S - player.x, ddy = p.z / S - player.y; const d = Math.hypot(ddx, ddy);
      if (d < 96 && d > 1) pushProp(p, ddx / d, ddy / d, 4);
    }
  }
  if (hit) { audio.hit(); addShake(0.16); }
}
function stunGuard(p) {
  p.state = 'downed'; p.downT = 4.6; p.saw = 0;
  audio.hit(); addShake(0.2); spawnBurst(p.x, p.y, 1.6, 9, 0xffe0a0, 4.5, 2.6);
  addFloater(p.x, p.y - 12, '제압!', '#ffe3a6', 16);
}

// ───────────────────────── 사격 · 연막 · 탄환 ─────────────────────────
function fireShot() {
  if (G.phase !== 'playing' || player.inCar || player.fireCd > 0) return;
  if (player.ammo <= 0) {
    audio.dryFire();
    if (G.toastT <= 0) toast('탄약이 떨어졌다 — 종로 안가에서 보급하라', 'warn', 1.6);
    return;
  }
  player.fireCd = 0.32; player.ammo--; player.fireT = 0.16;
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
  const mesh = bulletPool.find(function (m) { return !m.visible; }) || bulletPool[0];
  mesh.visible = true;
  bullets.push({ x: player.x + Math.cos(ang) * 18, y: player.y + Math.sin(ang) * 18, ang: ang, vx: Math.cos(ang) * 940, vy: Math.sin(ang) * 940, life: 0.6, mesh: mesh });
  audio.gun(); addShake(0.15); flashSlot('shoot');
  spawnMuzzle(player.x, player.y, ang);
  let heard = false;
  for (let i = 0; i < police.length; i++) {
    const p = police[i]; if (p.state === 'downed') continue;
    const d = Math.hypot(p.x - player.x, p.y - player.y);
    if (d < 560) {
      heard = true;
      p.lastKnown = { x: player.x, y: player.y };
      if (G.wanted > 0) { p.state = 'chase'; p.searchT = 0; }
      else if (p.state === 'patrol') { p.state = 'suspicious'; p.suspT = 1.0; }
    }
  }
  if (boss && boss.active && !boss.downed && Math.hypot(boss.x - player.x, boss.y - player.y) < 600) {
    heard = true; boss.aggro = true;
    if (G.wanted > 0) boss.slamCd = Math.max(boss.slamCd, 0);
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
        if (b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) { dead = true; spawnBurst(b.x, b.y, 1.3, 4, 0xffd27a, 3, 1.2); break; }
      }
    }
    if (!dead) {
      for (let j = 0; j < props.length; j++) {
        const p = props[j]; if (p.broken) continue;
        const rpx = p.sizePx * 0.5 + 5;
        if (Math.abs(b.x - p.x / S) < rpx && Math.abs(b.y - p.z / S) < rpx) {
          dead = true;
          breakProp(p, Math.cos(b.ang), Math.sin(b.ang), 14);
          break;
        }
      }
    }
    if (!dead) {
      const tr = tramRect();
      if (b.x > tr.x && b.x < tr.x + tr.w && b.y > tr.y && b.y < tr.y + tr.h) { dead = true; spawnBurst(b.x, b.y, 1.5, 4, 0xffd27a, 3, 1.2); }
    }
    if (!dead) {
      for (let j = 0; j < police.length; j++) {
        const p = police[j]; if (p.state === 'downed') continue;
        if (Math.hypot(p.x - b.x, p.y - b.y) < 18) {
          stunGuard(p); dead = true; spawnBurst(b.x, b.y, 1.4, 8, 0xffe0a0, 4, 1.8);
          break;
        }
      }
    }
    if (!dead && boss && boss.active && !boss.downed) {
      if (Math.hypot(boss.x - b.x, boss.y - b.y) < 32) {
        damageBoss(10, Math.cos(b.ang), Math.sin(b.ang)); dead = true;
      }
    }
    if (dead) {
      if (b.mesh) b.mesh.visible = false;
      bullets.splice(i, 1);
    } else if (b.mesh) {
      b.mesh.position.set(b.x * S, 1.4, b.y * S);
      b.mesh.rotation.y = yawFromAngle(b.ang);
    }
  }
}
function throwSmoke() {
  if (G.phase !== 'playing') return;
  if (player.inCar) { toast('차 안에서는 연막을 쓸 수 없다', 'warn', 1.2); return; }
  if (player.smoke <= 0) {
    audio.dryFire();
    if (G.toastT <= 0) toast('연막이 떨어졌다 — 종로 안가에서 보급하라', 'warn', 1.6);
    return;
  }
  let tx = player.x + Math.cos(player.angle) * 110, ty = player.y + Math.sin(player.angle) * 110;
  if (!touchMode && mouse.has) {
    const wp = screenToWorld(mouse.x, mouse.y);
    const ddx = wp.x - player.x, ddy = wp.y - player.y; const d = Math.hypot(ddx, ddy) || 1;
    const dd = Math.min(d, 200);
    tx = player.x + ddx / d * dd; ty = player.y + ddy / d * dd;
  }
  tx = clamp(tx, 30, W.WORLD_W - 30); ty = clamp(ty, 30, W.WORLD_H - 30);
  player.smoke--;
  audio.smoke(); flashSlot('smoke');
  spawnSmokeCloud(tx, ty);
  addFloater(player.x, player.y - 10, '연막!', '#d7e2f5', 14);
}
function updateSmokes(dt) {
  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes[i]; s.life -= dt;
    const t = s.maxLife - s.life;
    if (t < 0.4) s.a = Math.min(1, s.a + dt * 2.8);
    else if (s.life < 1.2) s.a = Math.max(0, s.life / 1.2);
    else s.a = 1;
    if (s.life <= 0) {
      scene.remove(s.group);
      for (let k = 0; k < s.sprites.length; k++) s.sprites[k].sprite.material.dispose();
      smokes.splice(i, 1);
    }
  }
}

// ───────────────────────── 차량 · 전차 ─────────────────────────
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
  audio.init(); audio.startEngine(); audio.click(); flashSlot('use');
  addFloater(c.x, c.y - 20, '시동!', '#ffd996', 15);
  addShake(0.1);
}
function exitCar() {
  const c = player.inCar; if (!c) return;
  const sx = -Math.sin(c.angle), sy = Math.cos(c.angle);
  let nx = c.x + sx * 34, ny = c.y + sy * 34;
  if (!isFreeSpot(nx, ny)) { nx = c.x - sx * 34; ny = c.y - sy * 34; }
  if (!isFreeSpot(nx, ny)) { nx = c.x; ny = c.y; }
  player.x = nx; player.y = ny;
  physics.teleportMover(player.mover, nx * S, ny * S);
  c.driver = null; player.inCar = null;
  c.vx *= 0.3; c.vy *= 0.3;
  audio.stopEngine(); audio.click();
}
function isFreeSpot(x, y) {
  for (let i = 0; i < W.BUILDINGS.length; i++) {
    const b = W.BUILDINGS[i];
    if (x > b.x - 10 && x < b.x + b.w + 10 && y > b.y - 10 && y < b.y + b.h + 10) return false;
  }
  return x > 8 && x < W.WORLD_W - 8 && y > 8 && y < W.WORLD_H - 8;
}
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

  const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
  const rw = W.resolveWorld(nx, ny, 19);
  // 목책 등 3D 전용 정적 콜라이더도 차량에 반영(건물은 위에서 처리됨)
  if (rw.hit) {
    const vn = c.vx * rw.nx + c.vy * rw.ny;
    if (vn < 0) {
      const impact = -vn;
      c.vx -= 1.35 * vn * rw.nx; c.vy -= 1.35 * vn * rw.ny;
      c.vx *= 0.86; c.vy *= 0.86;
      if (impact > 150 && c.crashCd <= 0) {
        c.crashCd = 0.4;
        audio.crash(); addShake(Math.min(0.5, impact / 900));
        spawnBurst(rw.x + rw.nx * 16, rw.y + rw.ny * 16, 0.8, 7, 0xffd27a, 5, 1.6);
        if (isPlayer) damagePlayer(Math.min(10, 2 + impact / 70), 'crash');
      }
    }
  }
  c.x = rw.x; c.y = rw.y;
  c.fSpeed = c.vx * c2 + c.vy * s2; c.lSpeed = -c.vx * s2 + c.vy * c2;
  if (c.crashCd > 0) c.crashCd -= dt;
  if (isPlayer) {
    audio.updateEngine(Math.abs(c.fSpeed) / maxF, throttle > 0);
    if (handbrake && Math.abs(c.fSpeed) > 80) audio.skid();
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
  if (G.phase !== 'playing') return;
  if (!player.inCar) {
    const o = tramOverlap(player.x, player.y, PLAYER_R_FOR_TRAM);
    if (o) {
      player.x = o.x; player.y = o.y;
      physics.teleportMover(player.mover, o.x * S, o.y * S);
      if (tram.moving && player.invuln <= 0) damagePlayer(12, 'tram');
    }
  }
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
const PLAYER_R_FOR_TRAM = 12;

// ───────────────────────── 순사 · 시야 · 수배 ─────────────────────────
function hasLOS(x1, y1, x2, y2) { return !W.segmentBlocked(x1, y1, x2, y2, tramExtra(), smokes); }
function playerInSmoke() {
  for (let i = 0; i < smokes.length; i++) {
    const s = smokes[i];
    if (s.a > 0.55 && Math.hypot(player.x - s.x, player.y - s.y) < s.r * 0.82) return true;
  }
  return false;
}
function stepMove(p, tx, ty, spd, dt) {
  const dx = tx - p.x, dy = ty - p.y; const d = Math.hypot(dx, dy) || 1;
  const r = physics.moveMover(p.mover, dx / d * spd * dt * S, dy / d * spd * dt * S);
  p.x = r.x / S; p.y = r.z / S;
  p.angle = Math.atan2(dy, dx);
}
function movePatrol(p, dt) {
  const r = p.route;
  if (p.pauseT > 0) {
    p.pauseT -= dt; p.sweepT += dt;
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
    const wantChasers = n >= 2 ? 4 : 2;
    for (let i = 0; i < sorted.length && cnt < wantChasers; i++) {
      const p = sorted[i];
      if (p.state === 'downed') continue;
      if (Math.hypot(p.x - player.x, p.y - player.y) < 1900) {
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
      if (!sees && p.lastKnown && p.suspT > 0.9 && Math.hypot(p.lastKnown.x - p.x, p.lastKnown.y - p.y) > 34) {
        stepMove(p, p.lastKnown.x, p.lastKnown.y, 112, dt);
      }
      if (G.wanted > 0 && (sees || p.suspT > 1.2)) { p.state = 'chase'; p.searchT = 0; }
      if (p.suspT < -1.4 || (G.wanted === 0 && p.saw < 0.05 && p.suspT < 0)) { p.state = 'patrol'; p.wp = nearestWaypoint(p); p.pauseT = 0.4; }
    } else if (p.state === 'chase') {
      if (G.graceT > 0) {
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

// ───────────────────────── 상호작용 · 미션 ─────────────────────────
function nearPOI(poi, pad) { return Math.hypot(player.x - poi.x, player.y - poi.y) <= poi.r + (pad || 0); }
function computeInteract() {
  if (G.phase !== 'playing' || !ms) return null;
  if (player.inCar) return { label: '하차', short: '하차', key: 'E', run: exitCar };
  if (ms.id === 1) {
    if (ms.step === 0 && nearPOI(POI.safehouse)) {
      return { label: '지령 수령', short: '수령', key: 'E', run: function () {
        ms.step = 1; audio.alert(); flashSlot('use');
        toast('지령 — 보안관청 별관 금고의 기밀 명부를 탈취하라. 경비대장을 제압하거나 우회하라', 'gold', 3.2);
        addFloater(player.x, player.y - 12, '지령 수령', '#ffd996', 15);
      } };
    }
    if (ms.step === 1 && nearPOI(POI.vault)) {
      return { label: '기밀 명부 탈취', short: '탈취', key: 'E', run: function () {
        ms.doc = true; ms.step = 2;
        audio.pickup(); flashSlot('use'); spawnBurst(POI.vault.x, POI.vault.y, 1.4, 12, 0xffe0a0, 4, 2.2);
        addFloater(player.x, player.y - 14, '기밀 명부 획득', '#ffd996', 16);
        setWanted(Math.max(G.wanted, 1), { x: player.x, y: player.y }, true);
        toast('기밀 명부 획득! 호각이 울린다 — 안가로 복귀하라', 'warn', 3.0);
      } };
    }
    if (ms.step === 2 && nearPOI(POI.safehouse)) {
      return { label: '안가로 복귀 (임무 완료)', short: '복귀', key: 'E', run: function () { finishMission(true, '복귀'); } };
    }
  } else if (ms.id === 2) {
    for (const k in ms.spots) {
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
  return act;
}
function spreadLeaflet(s) {
  if (s.spread) return;
  s.spread = true; ms.count++;
  audio.leaflet(); flashSlot('use');
  spawnBurst(s.x, s.y, 1.0, 16, 0xffe6b0, 5, 3.4);
  addFloater(s.x, s.y - 20, '전단지 살포!', '#ffe3a6', 15);
  if (ms.count >= 2 && !ms.alarmFired) {
    ms.alarmFired = true;
    setWanted(Math.max(G.wanted, 2), { x: player.x, y: player.y }, true);
    // 헌병 순찰대장 출동
    const cands = [[2510, 1200], [1560, 1280], [760, 1770], [1760, 1870]];
    let best = cands[0], bd = 1e9;
    for (let i = 0; i < cands.length; i++) {
      const d = Math.hypot(cands[i][0] - player.x, cands[i][1] - player.y);
      if (d >= 160 && d < bd) { bd = d; best = cands[i]; }
    }
    activateBoss('B', best[0], best[1]);
    toast('누군가 신고했다! 경보 발령 — 헌병 순찰대장이 출동했다. 남은 전단지를 살포하고 빠져라', 'warn', 3.4);
  } else if (ms.count < 3) {
    toast('전단지 살포 (' + ms.count + '/3) — ' + s.name, 'good', 2.2);
  }
  if (ms.count >= 3) setTimeout(function () { if (G.phase === 'playing' && ms && ms.id === 2 && ms.count >= 3) finishMission(true, '살포 완료'); }, 420);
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
    for (const k in ms.spots) {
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
        ms.step = 1; audio.alert();
        toast('자동차 탈취 성공! 검문소를 돌파하고 경성역으로!', 'gold', 2.6);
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
        addFloater(player.x, player.y - 12, '탄약·연막 보급', '#9be6b0', 14);
        toast('안가 보급 — 탄약·연막을 채웠다', 'good', 1.6);
      }
    }
  } else ms.inSafe = false;
}

// ───────────────────────── 물리 스텝 전후 동기화 ─────────────────────────
function prePhysicsSync(dt, t) {
  // 자동차 키네마틱 바디 자세
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    const yaw = yawFromAngle(c.angle);
    physics.setCarPose(c.phy, c.x * S, c.y * S, yaw);
  }
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    if (c.active) physics.setCarPose(c.phy, c.x * S, c.y * S, yawFromAngle(c.angle));
    else physics.setCarPose(c.phy, -500, -500, 0);
  }
  physics.setCarPose(tramPhy, tram.x * S, W.TRAM.y * S, tram.dir > 0 ? 0 : Math.PI);
}
function postPhysicsSync(dt) {
  // 차량·전차가 부딪힌 상자 격파/밀침 (차량 로컬 좌표 OBB 판정 → Rapier 임펄스)
  const hitByCar = function (cx, cy, ang, halfLen, halfWid, vx, vy, speed) {
    if (speed <= 20) return;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const len = Math.hypot(vx, vy) || 1;
    for (let i = 0; i < props.length; i++) {
      const p = props[i]; if (p.broken) continue;
      const dx = p.x / S - cx, dy = p.z / S - cy;
      const fwd = dx * cos + dy * sin, lat = -dx * sin + dy * cos;
      const pr = p.sizePx * 0.5;
      if (Math.abs(fwd) < halfLen + pr && Math.abs(lat) < halfWid + pr) {
        if (speed > 105) breakProp(p, vx / len, vy / len, 18 + Math.min(14, speed * 0.02));
        else pushProp(p, vx / len, vy / len, 7);
      }
    }
  };
  const pl = player.inCar;
  if (pl) hitByCar(pl.x, pl.y, pl.angle, 24, 12, pl.vx, pl.vy, Math.abs(pl.fSpeed));
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i];
    if (c.active) hitByCar(c.x, c.y, c.angle, 24, 12, c.vx, c.vy, Math.abs(c.fSpeed));
  }
  hitByCar(tram.x, W.TRAM.y, 0, 96, 22, tram.dir * 130, 0, tram.moving ? 150 : 0);

  // 상자 메시 동기화 + 파괴 페이드
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (!p.body || !p.mesh) continue;
    const t = p.body.translation();
    const q = p.body.rotation();
    p.mesh.position.set(t.x, t.y, t.z);
    p.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    if (p.broken) {
      p.fadeT -= dt;
      if (p.fadeT < 0.7) {
        const s = clamp(p.fadeT / 0.7, 0, 1);
        p.mesh.scale.setScalar(s);
      }
      if (p.fadeT <= 0) {
        physics.removePropBody(p);
        p.mesh.visible = false;
      }
    }
  }
}

// ───────────────────────── 카메라 · 조명 · 시각 동기화 ─────────────────────────
function applyZoom() {
  const portrait = view.w / view.h < 0.82;
  view.distTarget = clamp(view.userDist * (portrait ? 1.42 : 1), 34, 130);
}
function updateCamera(dt) {
  if (G.phase === 'title') {
    // 타이틀: 종로 대로를 따라 동쪽으로 천천히 미끄러지는 시네마틱 카메라 (전차·등불·기와지붕·비)
    const tt = G.titleT;
    const cx = 88, cz = 101; // 바라보는 지점 (px 880, 1010)
    const pxC = 52 + Math.sin(tt * 0.16) * 2.4;
    camera.position.set(pxC, 11.2 + Math.sin(tt * 0.4) * 0.4, 112.2 + Math.cos(tt * 0.13) * 1.3);
    camera.lookAt(cx, 1.9, 102.5);
    cam.x = 760; cam.y = 1010;
    updateLampPool(cam.x * S, cam.y * S, 0);
    sun.position.set(cam.x * S - 30, 56, cam.y * S + 26);
    sun.target.position.set(cam.x * S, 0, cam.y * S);
    sun.target.updateMatrixWorld();
    return;
  }
  const tgt = player.inCar || player;
  let tx = tgt.x, ty = tgt.y;
  if (player.inCar) { tx += player.inCar.vx * 0.26; ty += player.inCar.vy * 0.26; }
  const k = 1 - Math.exp(-dt * 5.4);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  cam.x = clamp(cam.x, 20, W.WORLD_W - 20); cam.y = clamp(cam.y, 20, W.WORLD_H - 20);
  view.dist += (view.distTarget - view.dist) * (1 - Math.exp(-dt * 8));
  const dist = view.dist;
  let sx = 0, sy = 0, sz = 0;
  if (G.shakeT > 0) {
    const m = G.shake * (G.shakeT / 0.3);
    sx = (Math.random() - 0.5) * m * 2.4; sy = (Math.random() - 0.5) * m * 1.5; sz = (Math.random() - 0.5) * m * 2.4;
  }
  const px = cam.x * S, pz = cam.y * S;
  camera.position.set(px + sx, Math.sin(PITCH) * dist + sy, pz + Math.cos(PITCH) * dist + sz);
  camera.lookAt(px, 1.1, pz + 0.5);
  updateLampPool(px, pz, G.phase === 'title' ? 0 : G.time);
  sun.position.set(px - 30, 56, pz + 26);
  sun.target.position.set(px, 0, pz);
  sun.target.updateMatrixWorld();
}
function updateLampPool(cx, cz, t) {
  const src = world3d.lampSources;
  const best = [];
  for (let i = 0; i < src.length; i++) {
    const s = src[i];
    const d2 = (s.x - cx) * (s.x - cx) + (s.z - cz) * (s.z - cz);
    if (best.length < lampPool) { best.push({ s: s, d2: d2 }); best.sort(function (a, b) { return a.d2 - b.d2; }); }
    else if (d2 < best[best.length - 1].d2) { best[lampPool - 1] = { s: s, d2: d2 }; best.sort(function (a, b) { return a.d2 - b.d2; }); }
  }
  for (let i = 0; i < lampPool; i++) {
    const l = lampLights[i];
    if (i >= best.length) { l.intensity = 0; continue; }
    const s = best[i].s;
    l.position.set(s.x, s.y, s.z);
    l.color.setHex(s.color);
    let inten = s.intensity;
    if (s.kind === 'torch') inten *= 0.82 + 0.2 * Math.sin(t * 13 + s.seed) + 0.08 * Math.sin(t * 29 + s.seed * 2.3);
    else inten *= 0.93 + 0.07 * Math.sin(t * 7 + s.x);
    // 거리 감쇠 (멀수록 약하게)
    const d = Math.sqrt(best[i].d2);
    inten *= 1.25 * clamp(1.15 - d / 46, 0.15, 1);
    l.intensity = inten;
  }
}

function updateFlames(t) {
  const fl = world3d.flames;
  for (let i = 0; i < fl.length; i++) {
    const f = fl[i];
    const k = 1 + Math.sin(t * 15 + f.seed) * 0.16 + Math.sin(t * 31 + f.seed * 3) * 0.08;
    f.sprite.scale.set(1.3 * k, 1.8 * (0.9 + k * 0.14), 1);
    f.sprite.material.opacity = 0.8 + Math.sin(t * 19 + f.seed) * 0.14;
  }
}

function syncVisuals(dt, t) {
  // 히어로
  heroRig.group.visible = !player.inCar;
  if (!player.inCar) {
    heroRig.group.position.set(player.x * S, 0, player.y * S);
    heroRig.group.rotation.y = yawFromAngle(player.angle);
    poseCharacter(heroRig, {
      t: t, moving: player.moving, speed: player.sprinting ? SPRINT_SPEED : WALK_SPEED, sprinting: player.sprinting,
      meleeP: player.meleeT > 0 ? 1 - player.meleeT / MELEE_DUR : -1, combo: player.combo,
      fireP: player.fireT > 0 ? 1 - player.fireT / 0.16 : -1,
      rollP: player.rollT > 0 ? 1 - player.rollT / ROLL_TIME : -1,
    }, dt);
  }
  // 순사
  for (let i = 0; i < police.length; i++) {
    const p = police[i];
    const rig = p.rig;
    rig.group.position.set(p.x * S, 0, p.y * S);
    rig.group.rotation.y = yawFromAngle(p.facing);
    const moving = p.state === 'chase' || p.state === 'suspicious';
    poseCharacter(rig, {
      t: t, moving: moving, speed: p.state === 'chase' ? 210 : 112, sprinting: p.state === 'chase',
      downed: p.state === 'downed',
      meleeP: (p.state === 'chase' && p.attackCd > 0.7) ? 1 - (p.attackCd - 0.7) / 0.25 : -1, combo: 1,
    }, dt);
    const cone = p.cone;
    const downed = p.state === 'downed';
    cone.visible = !downed && G.phase === 'playing';
    if (!downed) {
      cone.position.set(p.x * S, 0.12, p.y * S);
      cone.rotation.y = -p.facing;
      if (p.state === 'chase') { cone.material.color.setHex(0xff4a3a); cone.material.opacity = 0.2; }
      else if (p.state === 'suspicious') { cone.material.color.setHex(0xff9a4a); cone.material.opacity = 0.18; }
      else { cone.material.color.setHex(0xffd76a); cone.material.opacity = 0.13; }
    }
  }
  // 보스
  for (const k of ['A', 'B']) {
    const show = boss.active && boss.rig === bossRigs[k];
    bossRigs[k].group.visible = show;
    if (!show) continue;
    const rig = bossRigs[k];
    rig.group.position.set(boss.x * S, 0, boss.y * S);
    rig.group.rotation.y = yawFromAngle(boss.angle);
    const moving = boss.aggro && Math.hypot(player.x - boss.x, player.y - boss.y) > 78 && boss.slamWind <= 0 && boss.slamT <= 0;
    poseCharacter(rig, {
      t: t, moving: moving, speed: boss.speed, sprinting: true,
      downed: boss.downed,
      windupP: boss.slamWind > 0 ? 1 - boss.slamWind / boss.windMax : -1,
      slamP: boss.slamT > 0 ? 1 - boss.slamT / 0.28 : -1,
      meleeP: -1, combo: 1,
    }, dt);
  }
  // 차량
  for (let i = 0; i < cars.length; i++) syncCarRig(cars[i], dt, false);
  for (let i = 0; i < policeCars.length; i++) syncCarRig(policeCars[i], dt, true);
  // 전차
  tramRig.group.position.set(tram.x * S, 0, W.TRAM.y * S);
  tramRig.group.rotation.y = tram.dir > 0 ? 0 : Math.PI;
  // 타격·발사 시각효과
  updateSlashes(dt); updateFloorRings(dt); updateMuzzles(dt); updateParticles(dt);
  updateSmokes(dt); updateSmokeVisuals(dt, t);
  updateMarkers(dt, t);
  updateFlames(t);
  updateRain(dt);
}
function syncCarRig(c, dt, isPolice) {
  const rig = c.rig;
  if (isPolice && !c.active) { rig.group.visible = false; return; }
  rig.group.visible = true;
  rig.group.position.set(c.x * S, 0, c.y * S);
  rig.group.rotation.y = yawFromAngle(c.angle);
  const spin = c.fSpeed * dt * 0.5;
  for (let i = 0; i < rig.wheels.length; i++) rig.wheels[i].rotation.x += spin;
  const lightsOn = (c === player.inCar) || (c.isPolice && c.active) || c.forcedLights || G.phase === 'title' && c === cars[0];
  rig.beam.visible = lightsOn;
  rig.headMat.emissiveIntensity = lightsOn ? 3.4 : 0.15;
  if (isPolice && rig.beaconR) {
    c.flashT += dt;
    const fl = Math.sin(c.flashT * 11) > 0;
    rig.beaconR.emissiveIntensity = fl ? 3.4 : 0.12;
    rig.beaconB.emissiveIntensity = fl ? 0.12 : 3.4;
    rig.haloR.material.opacity = fl ? 0.8 : 0.06;
    rig.haloB.material.opacity = fl ? 0.06 : 0.8;
  }
}

// ───────────────────────── 미니맵 ─────────────────────────
let mmDpr = 1, mmSize = 176, mmScale = 1, mmOffX = 0, mmOffY = 0, mmBase = null;
function buildMinimapBase() {
  mmSize = mmCanvas.clientWidth || 176;
  mmDpr = Math.min(window.devicePixelRatio || 1, 2);
  mmCanvas.width = Math.round(mmSize * mmDpr); mmCanvas.height = Math.round(mmSize * mmDpr);
  mmScale = mmSize / W.WORLD_W;
  mmOffX = 0; mmOffY = (mmSize - W.WORLD_H * mmScale) / 2;
  mmBase = document.createElement('canvas');
  mmBase.width = mmCanvas.width; mmBase.height = mmCanvas.height;
  const g = mmBase.getContext('2d');
  g.setTransform(mmDpr, 0, 0, mmDpr, 0, 0);
  g.fillStyle = '#0a0f1c'; g.fillRect(0, 0, mmSize, mmSize);
  const X = function (x) { return x * mmScale + mmOffX; };
  const Y = function (y) { return y * mmScale + mmOffY; };
  // 공원
  g.fillStyle = 'rgba(28,60,40,.55)';
  g.fillRect(X(W.PARK.x), Y(W.PARK.y), W.PARK.w * mmScale, W.PARK.h * mmScale);
  // 도로
  g.fillStyle = 'rgba(70,84,112,.55)';
  for (let i = 0; i < W.ROADS.length; i++) {
    const r = W.ROADS[i];
    g.fillRect(X(r.x), Y(r.y), Math.max(1.5, r.w * mmScale), Math.max(1.5, r.h * mmScale));
  }
  // 광장
  g.fillStyle = 'rgba(52,62,86,.5)';
  for (let i = 0; i < W.PAVEMENTS.length; i++) {
    const p = W.PAVEMENTS[i];
    g.fillRect(X(p.x), Y(p.y), p.w * mmScale, p.h * mmScale);
  }
  // 건물
  g.fillStyle = '#27324e';
  g.strokeStyle = 'rgba(150,170,210,.28)'; g.lineWidth = 0.6;
  for (let i = 0; i < W.BUILDINGS.length; i++) {
    const b = W.BUILDINGS[i];
    g.fillRect(X(b.x), Y(b.y), b.w * mmScale, b.h * mmScale);
    g.strokeRect(X(b.x), Y(b.y), b.w * mmScale, b.h * mmScale);
  }
  // 전차 선로
  g.strokeStyle = 'rgba(200,170,110,.4)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(X(190), Y(W.TRAM.y)); g.lineTo(X(3140), Y(W.TRAM.y)); g.stroke();
  // 안가
  g.fillStyle = '#74d695'; g.beginPath(); g.arc(X(POI.safehouse.x), Y(POI.safehouse.y), 3.2, 0, 7); g.fill();
}
function drawMinimap(t) {
  const g = mmCtx;
  if (!mmBase || mmCanvas.clientWidth !== mmSize) buildMinimapBase();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, mmCanvas.width, mmCanvas.height);
  g.drawImage(mmBase, 0, 0);
  g.setTransform(mmDpr, 0, 0, mmDpr, 0, 0);
  const X = function (x) { return x * mmScale + mmOffX; };
  const Y = function (y) { return y * mmScale + mmOffY; };
  // 전단지 스팟
  if (ms && ms.id === 2 && ms.spots) {
    for (const k in ms.spots) {
      const s = ms.spots[k];
      g.fillStyle = s.spread ? 'rgba(116,214,149,.6)' : 'rgba(255,200,96,' + (0.5 + Math.sin(t * 5) * 0.3) + ')';
      g.beginPath(); g.arc(X(s.x), Y(s.y), 3, 0, 7); g.fill();
    }
  }
  // 보스
  if (boss && boss.active && !boss.downed) {
    g.fillStyle = '#ff5a40';
    g.beginPath(); g.arc(X(boss.x), Y(boss.y), 3.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,90,64,.6)'; g.lineWidth = 1;
    g.beginPath(); g.arc(X(boss.x), Y(boss.y), 5.5, 0, 7); g.stroke();
  }
  // 전차
  g.fillStyle = '#e7b866';
  g.fillRect(X(tram.x - 95), Y(W.TRAM.y) - 2.2, 190 * mmScale, 4.4);
  // 순찰차
  for (let i = 0; i < policeCars.length; i++) {
    const c = policeCars[i]; if (!c.active) continue;
    g.fillStyle = (Math.sin(c.flashT * 11) > 0) ? '#ff4a3a' : '#4a8cff';
    g.fillRect(X(c.x) - 2.4, Y(c.y) - 2.4, 4.8, 4.8);
  }
  // 주차 차량 (회색)
  g.fillStyle = 'rgba(180,190,210,.5)';
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c === player.inCar) continue;
    g.fillRect(X(c.x) - 1.4, Y(c.y) - 1.4, 2.8, 2.8);
  }
  // 순사 + 시야 부채꼴
  for (let i = 0; i < police.length; i++) {
    const p = police[i];
    if (p.state === 'downed') { g.fillStyle = 'rgba(150,160,180,.5)'; g.beginPath(); g.arc(X(p.x), Y(p.y), 1.8, 0, 7); g.fill(); continue; }
    const col = p.state === 'chase' ? 'rgba(255,74,58,.85)' : (p.state === 'suspicious' ? 'rgba(255,154,74,.85)' : 'rgba(255,215,106,.8)');
    g.fillStyle = p.state === 'chase' ? 'rgba(255,74,58,.22)' : 'rgba(255,215,106,.15)';
    g.beginPath(); g.moveTo(X(p.x), Y(p.y));
    g.arc(X(p.x), Y(p.y), VISION_RANGE * mmScale, p.facing - VISION_HALF, p.facing + VISION_HALF);
    g.closePath(); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(X(p.x), Y(p.y), 2.2, 0, 7); g.fill();
  }
  // 목표 마커
  if (ms && ms.marker && G.phase === 'playing') {
    const mr = ms.marker;
    const rad = 4 + Math.sin(t * 5) * 1.2;
    g.strokeStyle = mr.color === 'green' ? '#86e6a0' : '#ffd27a'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(X(mr.x), Y(mr.y), rad, 0, 7); g.stroke();
    g.fillStyle = mr.color === 'green' ? '#86e6a0' : '#ffd27a';
    g.beginPath(); g.arc(X(mr.x), Y(mr.y), 2, 0, 7); g.fill();
  }
  // 플레이어 화살표
  const px = X(player.x), py = Y(player.y), pa = player.angle;
  g.save();
  g.translate(px, py); g.rotate(pa + Math.PI / 2);
  g.fillStyle = '#fff3d6'; g.strokeStyle = '#1a1308'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, -5.5); g.lineTo(4, 4); g.lineTo(0, 2); g.lineTo(-4, 4); g.closePath(); g.fill(); g.stroke();
  g.restore();
  // N 표시
  g.fillStyle = 'rgba(231,184,102,.75)'; g.font = '700 8px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillText('N', mmSize - 9, 4);
}

// ───────────────────────── HUD ─────────────────────────
const hudCache = { hp: -1, ammo: -1, smoke: -1, wanted: -1, wantedAlert: false, prompt: '', bossVis: null, bossKey: '', timer: '', area: '', objective: '', sprint: false, useActive: false };
const slotCdEl = {};
function flashSlot(name) {
  const map = { melee: el.slotMelee, shoot: el.slotShoot, smoke: el.slotSmoke, roll: el.slotRoll, use: el.slotUse };
  const n = map[name];
  if (!n) return;
  n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash');
}
function setSlotCd(node, frac) {
  if (!node) return;
  const cd = node.querySelector('.slot-cd');
  if (!cd) return;
  const f = clamp(frac, 0, 1);
  const key = Math.round(f * 40);
  if (cd._k === key) return;
  cd._k = key;
  if (f <= 0.02) cd.style.background = 'none';
  else cd.style.background = 'conic-gradient(rgba(4,6,12,.78) ' + (f * 360).toFixed(0) + 'deg, rgba(0,0,0,0) 0deg)';
}
function toast(html, kind, dur) {
  el.toast.innerHTML = html;
  el.toast.className = 'toast show' + (kind ? ' ' + kind : '');
  G.toastT = dur || 2.4;
}
function showBanner(chapter, title, sub) {
  el.cbChapter.textContent = chapter;
  el.cbTitle.textContent = title;
  el.cbSub.textContent = sub;
  el.banner.classList.remove('hidden');
  el.banner.style.animation = 'none';
  void el.banner.offsetWidth;
  el.banner.style.animation = '';
  setTimeout(function () { el.banner.classList.add('hidden'); }, 3050);
}
function addFloater(wx, wy, text, color, size) {
  const node = document.createElement('div');
  node.className = 'floater';
  node.textContent = text;
  node.style.color = color || '#ffe3a6';
  if (size) node.style.fontSize = size + 'px';
  el.floaters.appendChild(node);
  floaters.push({ el: node, x: wx, y: wy, t: 1.0, size: size || 15 });
}
const _v3 = { x: 0, y: 0, z: 0 };
function updateFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.t -= dt;
    if (f.t <= 0) { if (f.el.parentNode) f.el.parentNode.removeChild(f.el); floaters.splice(i, 1); continue; }
    if (!camera) continue;
    const v = new THREE.Vector3(f.x * S, 2.9, f.y * S);
    v.project(camera);
    if (v.z > 1) { f.el.style.opacity = '0'; continue; }
    const sx = (v.x * 0.5 + 0.5) * view.w, sy = (-v.y * 0.5 + 0.5) * view.h;
    f.el.style.left = sx.toFixed(1) + 'px';
    f.el.style.top = (sy - (1 - f.t) * 30).toFixed(1) + 'px';
    f.el.style.opacity = String(Math.min(1, f.t * 2.2));
  }
}
function updateHud() {
  const hp = Math.max(0, Math.round(player.health));
  if (hudCache.hp !== hp) {
    hudCache.hp = hp;
    el.healthFill.style.width = hp + '%';
    el.hpFill.style.height = hp + '%';
    el.healthNum.textContent = String(hp);
    const low = hp <= 30;
    if (el.vital) el.vital.classList.toggle('low', low);
    el.hpOrb.classList.toggle('low', low);
  }
  if (hudCache.ammo !== player.ammo) {
    hudCache.ammo = player.ammo;
    el.ammo.textContent = player.ammo;
    el.slotAmmo.textContent = player.ammo;
    el.ammoItem.classList.toggle('empty', player.ammo <= 0);
    el.slotShoot.classList.toggle('disabled', player.ammo <= 0);
  }
  if (hudCache.smoke !== player.smoke) {
    hudCache.smoke = player.smoke;
    el.smoke.textContent = player.smoke;
    el.slotSmokeN.textContent = player.smoke;
    el.tbSmokeN.textContent = player.smoke;
    el.smokeItem.classList.toggle('empty', player.smoke <= 0);
    el.slotSmoke.classList.toggle('disabled', player.smoke <= 0);
    el.tbSmoke.classList.toggle('disabled', player.smoke <= 0);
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
  // 타이머 · 지역 · 목표
  const tm = fmtTime(G.time);
  if (hudCache.timer !== tm) { hudCache.timer = tm; el.timer.textContent = tm; }
  const ar = W.getAreaName(player.x, player.y);
  if (hudCache.area !== ar) { hudCache.area = ar; el.area.textContent = ar; }
  if (ms && hudCache.objective !== ms.objective) { hudCache.objective = ms.objective; el.objective.innerHTML = ms.objective; }
  // 보스 바
  const bossVis = bossEngaged();
  const bossKey = bossVis ? (boss.name + '|' + boss.hp + '|' + boss.maxHp) : '';
  if (hudCache.bossVis !== bossVis || (bossVis && hudCache.bossKey !== bossKey)) {
    hudCache.bossVis = bossVis; hudCache.bossKey = bossKey;
    el.bossBar.classList.toggle('hidden', !bossVis);
    if (bossVis) {
      el.bossName.textContent = boss.name;
      el.bossRole.textContent = boss.role;
      el.bossFill.style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + '%';
    }
  }
  // 프롬프트
  const act = computeInteract();
  G.promptAct = act;
  const pk = act ? act.label : '';
  if (hudCache.prompt !== pk) {
    hudCache.prompt = pk;
    if (act) { el.promptText.textContent = act.label; el.prompt.classList.remove('hidden'); }
    else el.prompt.classList.add('hidden');
  }
  // 단축바 쿨다운
  setSlotCd(el.slotMelee, player.meleeCd > 0 ? player.meleeCd / (player.combo === 3 ? MELEE_CD3 : MELEE_CD) : 0);
  setSlotCd(el.slotShoot, player.fireCd > 0 ? player.fireCd / 0.32 : 0);
  setSlotCd(el.slotRoll, player.rollCd > 0 ? player.rollCd / ROLL_CD : 0);
  if (hudCache.sprint !== player.sprinting) { hudCache.sprint = player.sprinting; el.slotSprint.classList.toggle('active', player.sprinting); }
  const useActive = !!act;
  if (hudCache.useActive !== useActive) { hudCache.useActive = useActive; el.slotUse.classList.toggle('active', useActive); }
}

// ───────────────────────── 미션 결과 · 시작 · 타이틀 ─────────────────────────
function failText(reason) {
  if (reason === '체포') return '체력이 바닥나 순사에게 붙잡혔다. 밤의 거리에서 끌려가고 말았다.';
  return '임무를 완수하지 못했다. 다시 숨을 고르고 도전하자.';
}
function finishMission(success, reason) {
  if (G.phase !== 'playing') return;
  G.phase = 'result';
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
    if (boss && boss.active && boss.downed) { rows.push(['보스 제압', '+250']); total += 250; }
    if (G.cratesBroken > 0) { rows.push(['상자·통 격파 (' + G.cratesBroken + ')', '+' + G.cratesBroken * 15]); total += G.cratesBroken * 15; }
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
  } else recLine = '다시 도전해 순사들을 따돌려 보자';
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
  audio.init(); audio.resume(); audio.startRain();
  G.selectedMission = n;
  resetWorld(n);
  initMissionState(n);
  G.phase = 'playing';
  document.body.classList.add('playing');
  G.result = null;
  el.titleScreen.classList.add('hidden');
  el.pauseScreen.classList.add('hidden');
  el.resultScreen.classList.add('hidden');
  el.howto.classList.add('hidden');
  el.toast.classList.remove('show'); el.toast.innerHTML = '';
  el.hud.classList.remove('hidden');
  el.bossBar.classList.add('hidden');
  el.chapter.textContent = mission.chapter;
  el.missionTitle.textContent = mission.title;
  cam.x = player.x; cam.y = player.y;
  G.time = 0;
  updateMissionLogic(0);
  updateHud();
  showBanner(mission.chapter, mission.title, mission.sub);
  audio.alert();
  if (mission.startWanted > 0) {
    G.graceT = 2.4;
    setWanted(mission.startWanted, { x: player.x, y: player.y }, true);
    toast('순찰대가 곧 들이닥친다 — 지금 바로 자동차를 탈취해라!', 'warn', 2.8);
  }
  lastNow = 0;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function startSelected() { startMission(G.selectedMission); }
function gotoTitle() {
  G.phase = 'title';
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
  if (G.phase === 'playing' && pause) {
    G.phase = 'paused';
    document.body.classList.remove('playing');
    $('pause-title').textContent = mission ? mission.title : '';
    el.pauseScreen.classList.remove('hidden');
    audio.stopEngine();
  } else if (G.phase === 'paused' && !pause) {
    G.phase = 'playing';
    document.body.classList.add('playing');
    el.pauseScreen.classList.add('hidden');
    if (player.inCar) audio.startEngine();
    lastNow = 0;
  }
}

// ───────────────────────── 메인 업데이트 ─────────────────────────
function addShake(m) { G.shake = Math.max(G.shake, m); G.shakeT = Math.max(G.shakeT, 0.3); }

function update(dt) {
  G.time += dt;
  if (G.graceT > 0) G.graceT -= dt;
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) el.toast.classList.remove('show'); }
  if (G.shakeT > 0) G.shakeT -= dt;
  if (G.hitFlash > 0) G.hitFlash -= dt;

  updatePlayer(dt);
  for (let i = 0; i < cars.length; i++) updateCar(cars[i], dt);
  updateTram(dt);
  updatePolice(dt);
  if (G.phase === 'playing') {
    updateBoss(dt);
    updatePoliceCars(dt);
    updateBullets(dt);
    updateSmokes(dt);
    updateSupply(dt);
    updateMissionLogic(dt);
  }
  // 물리 스텝 (키네마틱 자세 반영 → 충돌 해소/상자 반응)
  prePhysicsSync(dt, G.time);
  physics.step(dt);
  postPhysicsSync(dt);

  if (G.phase !== 'playing') return;
  if (mouse.down || touches.fire) fireShot();
  updateHud();
}

let lastNow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!G.ready) return;
  if (!lastNow) lastNow = now;
  let dt = (now - lastNow) / 1000;
  lastNow = now;
  if (!(dt > 0)) dt = 0.016;
  const rawDt = Math.min(dt, 1);
  G.frameMs = G.frameMs * 0.9 + rawDt * 1000 * 0.1;
  G.fps = 1000 / Math.max(1, G.frameMs);
  if (dt > 0.05) dt = 0.05;
  dt *= G.timeScale;
  G.frames++;
  const t = now / 1000;

  if (G.phase === 'playing') update(dt);
  else if (G.phase === 'title') {
    G.titleT += dt;
    updateTram(dt);
    updateSmokes(dt);
    updateParticles(dt);
    if (G.shakeT > 0) G.shakeT -= dt;
    // 타이틀: 트램 키네마틱 자세만 갱신
    physics.setCarPose(tramPhy, tram.x * S, W.TRAM.y * S, tram.dir > 0 ? 0 : Math.PI);
  } else if (G.phase === 'result') {
    updateSmokes(dt); updateParticles(dt); updateFloorRings(dt); updateSlashes(dt); updateMuzzles(dt);
    if (G.shakeT > 0) G.shakeT -= dt;
  }

  updateCamera(dt);
  if (G.phase === 'paused') {
    // 일시정지 중에는 시점·HUD만 유지
    renderer.render(scene, camera);
    return;
  }
  syncVisuals(dt, t);
  updateFloaters(dt);
  if (G.phase === 'playing' || G.phase === 'title') drawMinimap(t);
  renderer.render(scene, camera);
}

// ───────────────────────── QA · 디버그 API ─────────────────────────
function qaTeleport(x, y) {
  player.x = x; player.y = y;
  if (player.mover) physics.teleportMover(player.mover, x * S, y * S);
  if (player.inCar) { const c = player.inCar; c.x = x; c.y = y; c.vx = 0; c.vy = 0; c.fSpeed = 0; c.lSpeed = 0; }
  cam.x = x; cam.y = y;
}
function qaSetWanted(n) { setWanted(n, { x: player.x, y: player.y }, true); }
function qaDamage(n) { damagePlayer(n, 'crash'); }
function qaTimeScale(v) { G.timeScale = clamp(Number(v) || 1, 0.05, 2); }

function getState() {
  let chasing = 0, suspicious = 0, downed = 0;
  for (let i = 0; i < police.length; i++) {
    if (police[i].state === 'chase') chasing++;
    else if (police[i].state === 'suspicious') suspicious++;
    else if (police[i].state === 'downed') downed++;
  }
  let pcars = 0, pcarPos = [];
  for (let i = 0; i < policeCars.length; i++) if (policeCars[i].active) { pcars++; pcarPos.push([Math.round(policeCars[i].x), Math.round(policeCars[i].y)]); }
  let spots = null;
  if (ms && ms.spots) {
    spots = {};
    for (const k in ms.spots) spots[k] = ms.spots[k].spread;
  }
  return {
    version: VERSION,
    ready: G.ready,
    phase: G.phase, state: G.phase,
    mission: G.missionId,
    chapter: mission ? mission.chapter : '',
    title: mission ? mission.title : '',
    step: ms ? ms.step : null,
    objective: ms ? ms.objectivePlain : null,
    time: Math.round(G.time * 10) / 10,
    wanted: G.wanted,
    suspicion: Math.round(G.suspicion * 100) / 100,
    seenTimer: Math.round(G.seenTimer * 10) / 10,
    hp: Math.round(player.health), health: Math.round(player.health),
    ammo: player.ammo, smoke: player.smoke,
    inCar: !!player.inCar,
    carSpeed: player.inCar ? Math.round(player.inCar.fSpeed) : 0,
    x: Math.round(player.x), y: Math.round(player.y),
    angle: Math.round(player.angle * 100) / 100,
    area: W.getAreaName(player.x, player.y),
    enemiesDown: downed + ((boss && boss.active && boss.downed) ? 1 : 0),
    downed: downed,
    bossHp: (boss && boss.active) ? Math.max(0, Math.round(boss.hp)) : 0,
    bossMaxHp: (boss && boss.active) ? boss.maxHp : 0,
    bossName: (boss && boss.active) ? boss.name : null,
    bossActive: !!(boss && boss.active && !boss.downed),
    bossDowned: !!(boss && boss.active && boss.downed),
    bossEngaged: bossEngaged(),
    bossX: (boss && boss.active) ? Math.round(boss.x) : 0, bossY: (boss && boss.active) ? Math.round(boss.y) : 0,
    cratesBroken: G.cratesBroken,
    rendererBackend: G.rendererBackend,
    gpuName: G.gpuName || null, gpuTier: G.gpuTier || null,
    rapierReady: G.rapierReady,
    physicsBodyCount: physics ? physics.bodyCount() : 0,
    floaters: floaters.length,
    particles: parts.length,
    smokes: smokes.length,
    bullets: bullets.length,
    police: police.length, chasing: chasing, suspicious: suspicious, policeCars: pcars, policeCarPos: pcarPos,
    tram: Math.round(tram.x),
    prompt: G.promptAct ? G.promptAct.label : null,
    spots: spots,
    records: JSON.parse(JSON.stringify(records)),
    errors: errors.slice(),
    fps: Math.round(G.fps),
    frames: G.frames,
    camPos: camera ? [Math.round(camera.position.x * 10) / 10, Math.round(camera.position.y * 10) / 10, Math.round(camera.position.z * 10) / 10] : null,
    lampSum: Math.round(lampLights.reduce(function (a, l) { return a + l.intensity; }, 0)),
    drawCalls: (renderer && renderer.info && renderer.info.render) ? renderer.info.render.calls : null,
    triangles: (renderer && renderer.info && renderer.info.render) ? renderer.info.render.triangles : null,
    camTarget: [Math.round(cam.x), Math.round(cam.y)],
    shakeT: Math.round(G.shakeT * 100) / 100, fov: camera ? camera.fov : null, camNear: camera ? camera.near : null,
    ctxLost: (function () { try { return !!(renderer && renderer.getContext && renderer.getContext().isContextLost && renderer.getContext().isContextLost()); } catch (e) { return null; } })(),
    glErr: (function () { try { return renderer && renderer.getContext ? renderer.getContext().getError() : null; } catch (e) { return null; } })(),
    lamp0: lampLights[0] ? [Math.round(lampLights[0].position.x * 10) / 10, Math.round(lampLights[0].position.z * 10) / 10, Math.round(lampLights[0].intensity)] : null,
    view: { w: view.w, h: view.h, dpr: view.dpr, touch: view.touch, dist: Math.round(view.dist), camX: Math.round(cam.x), camY: Math.round(cam.y) },
    result: G.result ? { success: G.result.success, total: G.result.total, time: Math.round(G.result.time * 10) / 10, reason: G.result.reason } : null,
  };
}

window.Gyeongseong = {
  version: VERSION,
  getState: getState,
  startMission: startMission,
  gotoTitle: gotoTitle,
  qa: { teleport: qaTeleport, setWanted: qaSetWanted, damage: qaDamage, interact: doInteract, melee: doMelee, shoot: fireShot, smoke: throwSmoke, timeScale: qaTimeScale },
};

// ───────────────────────── 부팅 ─────────────────────────
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  view.w = w; view.h = h; view.dpr = Math.min(window.devicePixelRatio || 1, G.gpuTier === 'software' ? 1 : 2);
  renderer.setPixelRatio(view.dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  initTouchMode();
  applyZoom();
}

async function boot() {
  try { audio.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
  try {
    renderer = await createRenderer();
  } catch (e) {
    errors.push('renderer: ' + (e && e.message ? e.message : e));
    showFatal('렌더러를 초기화할 수 없습니다 — ' + (e && e.message ? e.message : e));
    return;
  }
  try {
    await initRapier();
    G.rapierReady = true;
  } catch (e) {
    errors.push('rapier: ' + (e && e.message ? e.message : e));
  }
  tex = createTextures(THREE);
  buildScene();
  resize();
  window.addEventListener('resize', resize);
  bindInput();
  resetWorld(1);
  initMissionState(1);
  G.phase = 'title';
  el.hud.classList.add('hidden');
  G.selectedMission = clamp(records.unlocked, 1, 3);
  syncTitle();
  window.addEventListener('pointerdown', function () { audio.init(); }, { once: true });
  assets = new AssetsLoader(THREE);
  assets.init().catch(function () {});
  G.ready = true;
  requestAnimationFrame(frame);
}

boot().catch(function (e) {
  errors.push('boot: ' + (e && e.message ? e.message : e));
  showFatal('부팅 오류 — ' + (e && e.message ? e.message : e));
});
