// 독립군 머지: 거사 — 1919 경성 머지 디펜스
// 순수 HTML5 Canvas + DOM + Web Audio. 외부 라이브러리 0.
import { Sfx } from './audio.js?v=1';

const sfx = new Sfx();

/* ══════════════════════ 1. 상수 · 경로 ══════════════════════ */
const W = 390, H = 600, BF_H = 250;
const BOARD = { x0: 8, y0: 256, cw: 70, ch: 108, gap: 6, stepX: 76, stepY: 114, cols: 5, rows: 3 };
const CELLS = BOARD.cols * BOARD.rows;
const PATH_PTS = [[-24, 60], [84, 60], [84, 148], [196, 148], [196, 60], [300, 60], [300, 192], [344, 192]];
const SEGS = [];
let PATH_LEN = 0;
for (let i = 0; i < PATH_PTS.length - 1; i++) {
  const [x0, y0] = PATH_PTS[i], [x1, y1] = PATH_PTS[i + 1];
  const len = Math.hypot(x1 - x0, y1 - y0);
  SEGS.push({ x0, y0, x1, y1, len });
  PATH_LEN += len;
}
const LAMPS = [[64, 42], [104, 170], [212, 130], [320, 42], [318, 212]];
const FONT = "'Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
const SERIF = "'Noto Serif KR','Noto Serif CJK KR','Nanum Myeongjo','Batang',serif";

function pathPos(d) {
  if (d <= 0) return { x: PATH_PTS[0][0], y: PATH_PTS[0][1] };
  let rem = d;
  for (const s of SEGS) {
    if (rem <= s.len) {
      const t = rem / s.len;
      return { x: s.x0 + (s.x1 - s.x0) * t, y: s.y0 + (s.y1 - s.y0) * t };
    }
    rem -= s.len;
  }
  const l = PATH_PTS[PATH_PTS.length - 1];
  return { x: l[0], y: l[1] };
}
const cellX = (i) => BOARD.x0 + (i % BOARD.cols) * BOARD.stepX + BOARD.cw / 2;
const cellY = (i) => BOARD.y0 + Math.floor(i / BOARD.cols) * BOARD.stepY + BOARD.ch / 2;
function cellAt(x, y) {
  for (let r = 0; r < BOARD.rows; r++) {
    for (let c = 0; c < BOARD.cols; c++) {
      const x0 = BOARD.x0 + c * BOARD.stepX, y0 = BOARD.y0 + r * BOARD.stepY;
      if (x >= x0 && x <= x0 + BOARD.cw && y >= y0 && y <= y0 + BOARD.ch) return r * BOARD.cols + c;
    }
  }
  return -1;
}

/* ══════════════════════ 2. 데이터 ══════════════════════ */
const JOB_KEYS = ['press', 'intel', 'shoot', 'spy'];
const JOB = {
  press: { name: '기자', role: '신문·선전', glyph: '📰', color: '#f6b83f', deep: '#5c3d06', light: '#ffe3ad',
    desc: '군자금을 캐내고 주변 동지의 공격 속도를 높인다. 호외 투척으로 범위 혼란과 광역 피해를 준다.' },
  intel: { name: '자료수집', role: '정보원', glyph: '🗂️', color: '#2fd0bd', deep: '#0a4740', light: '#b8fff4',
    desc: '적에게 약점 표식을 찍어 받는 피해를 +25% 늘린다. 표식된 적에게 치명타 확률이 오른다.' },
  shoot: { name: '사격전문', role: '행동대·저격수', glyph: '🎯', color: '#ff5d57', deep: '#56100e', light: '#ffc7c2',
    desc: '높은 단일 화력으로 거물을 집중 저격한다. ★3+부터 관통탄·예광탄을 쏜다.' },
  spy: { name: '밀정전문', role: '첩보원', glyph: '🕵️', color: '#8f96ff', deep: '#20255e', light: '#d3d6ff',
    desc: '적을 감속·기절시켜 경보를 늦춘다. 기습 치명타가 높고 ★3+부터 연막 기절 파동을 일으킨다.' },
};
const JOB_BASE = {
  press: { dmg: 6, interval: 1.15, reach: 82, crit: 0.05, gold: 3, goldInt: 3.2, buff: 0.12 },
  intel: { dmg: 7, interval: 1.0, reach: 108, crit: 0.10, mark: 0.25, markDur: 3.6 },
  shoot: { dmg: 12, interval: 0.82, reach: 98, crit: 0.10, bossMul: 1.5 },
  spy: { dmg: 8, interval: 0.88, reach: 92, crit: 0.25, slow: 0.25, slowDur: 1.4, stunEvery: 5, stunDur: 0.8 },
};
const RANK = ['', '신참', '대원', '간부', '행동대장', '전설'];
const LEGEND = {
  press: { 4: '호외 총수', 5: '독립의 나팔수' },
  intel: { 4: '암호 해독가', 5: '경성의 눈' },
  shoot: { 4: '백발백중', 5: '의열의 명사수' },
  spy: { 4: '그림자 첩보', 5: '무형의 밀정' },
};
const LEGEND_DESC = {
  press: '각성 — 호외 투척이 강화되고 골드 생산과 공속 오라가 1.5배로 커진다.',
  intel: '각성 — 약점 표식이 주변 적에게 번지고 표식 추가 피해가 +10%p 늘어난다.',
  shoot: '각성 — 관통탄이 2명을 꿰뚫고 거물·보스에게 2배 가까운 피해를 준다.',
  spy: '각성 — 기절 파동이 사정거리 내 모든 적을 울리고 감속이 강화된다.',
};
const SYN_DESC = {
  press: '군자금 생산 +25%',
  intel: '약점 표식 피해 +10%p',
  shoot: '사격전문 공격력 +25%',
  spy: '감속 효과 +10%p',
};
const ENEMY = {
  cop: { name: '순사', hp: 26, speed: 50, dmg: 2, gold: 4, score: 10, r: 12.5, color: '#4a5d86', accent: '#c9a24b' },
  mp: { name: '헌병', hp: 88, speed: 34, dmg: 4, gold: 8, score: 20, r: 15.5, color: '#6b5a3c', accent: '#c0392b' },
  tracker: { name: '밀정 수색대', hp: 44, speed: 68, dmg: 3, gold: 6, score: 15, r: 13.5, color: '#4b3f70', accent: '#c084fc' },
};
const CHAPTERS = [
  {
    num: 1, title: '종로의 작은 인쇄소', org: '안가 결사대', hpMul: 1,
    boss: { name: '다카하시', title: '종로경찰서장', hp: 650, speed: 25, dmg: 10, gold: 60 },
    briefing: [
      ['해설', '1919년 겨울, 경성 종로. 총독부의 감시망이 골목마다 스며들었다.'],
      ['인쇄소 주인', '"선생님, 종로경찰서장 다카하시가 우리 인쇄소를 뒤지고 다닙니다."'],
      ['안가의 지령', '"동지를 모아라. 작은 인쇄소의 활자가 거사의 불씨가 된다."'],
      ['해설', '기자 · 자료수집 · 사격전문 · 밀정전문 — 네 갈래 동지가 모여 결사대를 이룬다.'],
    ],
    clear: [
      ['해설', '호외가 종로 거리에 뿌려졌다. "종로경찰서장 다카하시, 의열단의 손에 격퇴!"'],
      ['인쇄공', '"우리 인쇄소가 안가가 되었습니다. 이제 경성역 쪽 암호망을 끊어야 합니다."'],
    ],
    waves: [
      { hint: '순사 순찰대 접근', spawns: [['cop', 6, 1.15]] },
      { hint: '밀정 수색대 발견', spawns: [['cop', 6, 1.0], ['tracker', 3, 1.1]] },
      { hint: '헌병대 출동', spawns: [['cop', 6, 1.0], ['mp', 3, 1.5]] },
      { bossWave: true, hint: '거물 다카하시 출현', spawns: [['cop', 4, 1.3]] },
    ],
  },
  {
    num: 2, title: '경성역의 암호망', org: '비밀 결사단', hpMul: 2.1,
    boss: { name: '사토', title: '보안과 특무대장', hp: 2600, speed: 26, dmg: 10, gold: 80 },
    briefing: [
      ['해설', '경성역 대합실 너머, 보안과 특무대장 사토가 밀정들을 풀어 암호망을 훑고 있다.'],
      ['밀정전문', '"암호는 역 창고의 짐표 속에 숨어 있습니다. 제가 먼저 들어가겠습니다."'],
      ['자료수집', '"사토의 동선을 표식해 두겠습니다. 우리 손끝에서 그는 꼼짝 못 합니다."'],
    ],
    clear: [
      ['해설', '사토가 쓰러지자 경성역의 암호망이 무너졌다. 동지들은 총독부 쪽을 바라보았다.'],
      ['기자', '"다음은 총독부다. 호외를 준비하라. 이번엔 전국이 읽는다."'],
    ],
    waves: [
      { hint: '경성역 순사 경비대', spawns: [['cop', 8, 0.9], ['tracker', 4, 1.0]] },
      { hint: '헌병 혼성대', spawns: [['mp', 5, 1.4], ['cop', 7, 0.85]] },
      { hint: '밀정 수색망', spawns: [['tracker', 6, 0.85], ['mp', 5, 1.4]] },
      { bossWave: true, hint: '거물 사토 출현', spawns: [['tracker', 5, 1.2]] },
    ],
  },
  {
    num: 3, title: '총독부 앞 거사', org: '경성 의열대', hpMul: 3.6,
    boss: { name: '고바야시', title: '총독부 정무총감', hp: 7500, speed: 27, dmg: 12, gold: 100 },
    briefing: [
      ['해설', '총독부 정문 앞. 정무총감 고바야시가 호위대와 함께 모습을 드러낸다.'],
      ['해설', '거사 결성. 사격대와 밀정대가 길목을 막고, 기자와 정보원이 현장을 장악한다.'],
      ['안가의 지령', '"오늘의 호외는 광복의 첫 장이 될 것이다. 거사 개시!"'],
    ],
    clear: [
      ['해설', '"호외! 총독부 정무총감 고바야시, 경성 의열대의 거사에 무릎 꿇다!"'],
      ['해설', '거리의 사람들이 호외를 받아 들었다. 불씨는 이미 온 땅에 번졌다.'],
    ],
    waves: [
      { hint: '헌병 수색대 전개', spawns: [['mp', 6, 1.3], ['tracker', 5, 0.9]] },
      { hint: '총독부 호위 순사대', spawns: [['cop', 14, 0.65], ['mp', 5, 1.4]] },
      { hint: '특무 밀정 총출동', spawns: [['tracker', 10, 0.75], ['mp', 7, 1.2]] },
      { bossWave: true, hint: '거물 고바야시 출현', spawns: [['mp', 5, 1.4], ['tracker', 5, 1.1]] },
    ],
  },
];
function defaultMods() {
  return { atk: 1, aspd: 1, crit: 0, gold: 1, slow: 0, mark: 0, reach: 0, shootAtk: 1, intelAtk: 1, spyAtk: 1, sameJob: 0, recDiscount: 0, skillMul: 1 };
}
const CARDS = [
  { id: 'hoewoe', ico: '📰', name: '호외 대량 인쇄', desc: '기자 군자금 생산 +50% · 즉시 군자금 +40',
    apply() { S.mods.gold *= 1.5; addGold(40); showToast('호외 대량 인쇄 — 군자금이 쏟아진다!'); } },
  { id: 'naetong', ico: '🕵️', name: '밀정 내통', desc: '아군 전체 치명타 +8% · 밀정 감속 +15%',
    apply() { S.mods.crit += 0.08; S.mods.slow += 0.15; } },
  { id: 'poktan', ico: '🧨', name: '폭탄 반입', desc: '적 전체에 120 피해·기절 1초 · 전체 공격력 +10%',
    apply() { blastAll(120, 1.0); S.mods.atk *= 1.10; } },
  { id: 'jomyeong', ico: '🔭', name: '야간 조준경', desc: '사격전문 공격력 +25% · 사거리 +18',
    apply() { S.mods.shootAtk *= 1.25; S.mods.reach += 18; } },
  { id: 'jageum', ico: '💰', name: '비밀 자금 확보', desc: '즉시 군자금 +90 · 영입 비용 -10%',
    apply() { addGold(90); S.mods.recDiscount = Math.min(0.6, S.mods.recDiscount + 0.10); } },
  { id: 'halin', ico: '🏷️', name: '영입 할인', desc: '영입 비용 -20%',
    apply() { S.mods.recDiscount = Math.min(0.7, S.mods.recDiscount + 0.20); } },
  { id: 'yeondae', ico: '🤝', name: '동지의 연대', desc: '합성 시 같은 직업이 될 확률 +40%p',
    apply() { S.mods.sameJob += 0.4; } },
  { id: 'chongpo', ico: '🔫', name: '총포 확보', desc: '전체 공격력 +18%',
    apply() { S.mods.atk *= 1.18; } },
  { id: 'seonjeon', ico: '📣', name: '선전 포고', desc: '전체 공격속도 +15%',
    apply() { S.mods.aspd *= 1.15; } },
  { id: 'hwiho', ico: '🏠', name: '호위 파견', desc: '안가 체력 +6 회복',
    apply() { S.hp = Math.min(S.maxHp, S.hp + 6); } },
  { id: 'amho', ico: '🗂️', name: '암호서 취득', desc: '약점 표식 추가 피해 +15%p · 정보원 공격력 +15%',
    apply() { S.mods.mark += 0.15; S.mods.intelAtk *= 1.15; } },
  { id: 'bulssi', ico: '🔥', name: '의열의 불씨', desc: '거사 스킬 위력 +40% · 스킬 충전 +25%',
    apply() { S.mods.skillMul *= 1.4; addSkill(25); } },
];

/* ══════════════════════ 3. 저장 · 상태 ══════════════════════ */
const SAVE_KEY = 'dongnip_merge_v1';
function defaultSave() {
  return { maxChapter: 1, bestScore: 0, cleared: [false, false, false], codex: {}, muted: false };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const o = JSON.parse(raw);
    const base = defaultSave();
    return {
      maxChapter: Math.min(3, Math.max(1, +o.maxChapter || 1)),
      bestScore: Math.max(0, +o.bestScore || 0),
      cleared: Array.isArray(o.cleared) && o.cleared.length === 3 ? o.cleared.map(Boolean) : [false, false, false],
      codex: o.codex && typeof o.codex === 'object' ? o.codex : {},
      muted: !!o.muted,
    };
  } catch (e) { return defaultSave(); }
}
let save = loadSave();
function persistSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}
function unlockedChapter() {
  let c = 1;
  for (let i = 0; i < 3; i++) { if (save.cleared[i]) c = i + 2; else break; }
  return Math.min(3, c);
}

const S = {
  phase: 'title',
  chapter: 1, waveInChapter: 1, wave: 1,
  waveState: 'idle', timeline: [], spawnIdx: 0, waveT: 0,
  hp: 20, maxHp: 20, gold: 70, score: 0, kills: 0, recruits: 0, goldEarned: 0,
  units: new Array(CELLS).fill(null),
  enemies: [], bullets: [], parts: [], texts: [], rings: [], timers: [],
  skill: 0, mods: defaultMods(),
  speed: 1, timeScale: 1, slowmoT: 0, bossDownT: 0,
  time: 0, realTime: 0,
  selected: -1, dragging: null, dragCell: -1,
  boss: null, bossDefeated: false, bossRespawn: null, bossAlertT: 0,
  headline: null, cards: [], cardAfter: null, retryChapter: 1,
  shake: 0, flash: 0, homeFlash: 0,
  coachT: 0, skillCoach: false,
  syn: { count: { press: 0, intel: 0, shoot: 0, spy: 0 }, active: { press: false, intel: false, shoot: false, spy: false }, all: false },
  newBest: false,
};
let uidSeq = 0;

/* ══════════════════════ 4. 유틸 ══════════════════════ */
function hexRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgba(hex, a) { const { r, g, b } = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function fmt(n) {
  const v = Math.round(n);
  return v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(v);
}
function rr(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
const randInt = (n) => Math.floor(Math.random() * n);
function randJob() { return JOB_KEYS[randInt(4)]; }
function unitName(u) {
  if (u.star >= 4 && u.awakened) return LEGEND[u.job][u.star];
  return `${RANK[u.star]} ${JOB[u.job].name}`;
}
function orgName() {
  const w = S.wave;
  return w <= 3 ? '안가 결사대' : w <= 6 ? '비밀결사' : w <= 9 ? '독립단' : '의열대';
}

/* ══════════════════════ 5. DOM 헬퍼 ══════════════════════ */
const E = {};
function el(id) { return E[id] || (E[id] = document.getElementById(id)); }
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const bg = document.createElement('canvas');

const hudCache = {};
function setTxt(id, v) {
  if (hudCache['t_' + id] !== v) { hudCache['t_' + id] = v; el(id).textContent = v; }
}

let toastTimer = 0;
function showToast(msg, dur = 1900) {
  const t = el('toast');
  t.innerHTML = msg;
  t.classList.remove('hidden', 'pop');
  void t.offsetWidth;
  t.classList.add('pop');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), dur);
}
function coach(msg, dur = 5.5) {
  const c = el('coach');
  c.innerHTML = msg;
  c.classList.remove('hidden');
  S.coachT = dur;
}
function hideCoach() { const c = el('coach'); if (c) c.classList.add('hidden'); S.coachT = 0; }

const MAIN_OVERLAYS = ['ov-title', 'ov-brief', 'ov-cut', 'ov-card', 'ov-pause', 'ov-result'];
function setMainOverlay(id) {
  for (const o of MAIN_OVERLAYS) el(o).classList.toggle('show', o === id);
}
function openModal(id) { el(id).classList.add('show'); }
function closeModal(id) { el(id).classList.remove('show'); }

/* ══════════════════════ 6. 핵심 로직 ══════════════════════ */
function resetRun() {
  S.waveInChapter = 1; S.wave = 1; S.waveState = 'idle'; S.timeline = []; S.spawnIdx = 0; S.waveT = 0;
  S.hp = S.maxHp = 20; S.gold = 70; S.score = 0; S.kills = 0; S.recruits = 0; S.goldEarned = 0;
  S.units = new Array(CELLS).fill(null);
  S.enemies = []; S.bullets = []; S.parts = []; S.texts = []; S.rings = []; S.timers = [];
  S.skill = 0; S.mods = defaultMods();
  S.speed = 1; S.timeScale = 1; S.slowmoT = 0; S.bossDownT = 0;
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  S.boss = null; S.bossDefeated = false; S.bossRespawn = null;
  S.headline = null; S.cards = []; S.cardAfter = null; S.newBest = false;
  S.shake = 0; S.flash = 0; S.homeFlash = 0;
  S.skillCoach = false; S.mergeCoach = false; S.coachT = 0; hideCoach();
  S.syn = { count: { press: 0, intel: 0, shoot: 0, spy: 0 }, active: { press: false, intel: false, shoot: false, spy: false }, all: false };
  hideBossAlert();
  el('boss-bar').classList.add('hidden');
  hudCache.bossShown = false; hudCache.bp = null; hudCache.rco = null; hudCache.pairs = -1; hudCache.sw = null;
  updateSynChips();
}

function startGame(chapter = 1) {
  sfx.unlock();
  resetRun();
  S.chapter = Math.max(1, Math.min(3, chapter));
  S.wave = (S.chapter - 1) * 4 + 1;
  save.maxChapter = Math.max(save.maxChapter || 1, S.chapter);
  persistSave();
  showBriefing(S.chapter);
  recomputeSyn(true);
  syncHud();
}

function showBriefing(ch) {
  const c = CHAPTERS[ch - 1];
  S.phase = 'brief';
  el('brief-chap').textContent = `제${c.num}장`;
  el('brief-org').textContent = c.org;
  el('brief-title').textContent = c.title;
  el('brief-dialogue').innerHTML = c.briefing.map(([who, line]) => `<div class="dlg"><span class="dlg-who">${who}</span><span class="dlg-line">${line}</span></div>`).join('');
  el('brief-enemy').innerHTML = `<span class="be-ico">⚠</span> 최종 웨이브 거물 — <b>${c.boss.title} ${c.boss.name}</b>`;
  el('btn-brief-go').textContent = ch === 1 ? '거사 개시 ▶' : `제${ch}장 개시 ▶`;
  setMainOverlay('ov-brief');
  syncHud();
}

function beginFromBrief() {
  if (S.phase !== 'brief') return;
  setMainOverlay(null);
  S.phase = 'playing';
  if (S.chapter === 1) coach('① <b>동지 영입</b>을 눌러 동지를 모으세요. 같은 ★ 두 명은 <b>합성</b> 가능!', 7);
  else coach('같은 ★ 동지를 <b>탭→탭</b> 또는 <b>드래그</b>로 합성해 상위 등급으로 승급하세요!', 6);
  beginWave(1);
}

function waveDef() { return CHAPTERS[S.chapter - 1].waves[S.waveInChapter - 1]; }

function buildTimeline(ch, w) {
  const def = CHAPTERS[ch - 1].waves[w - 1];
  const out = [];
  let t = 0.6;
  if (def.bossWave) { out.push({ type: 'boss', at: 2.3 }); t = 4.5; }
  for (const [type, count, interval] of def.spawns) {
    for (let i = 0; i < count; i++) out.push({ type, at: t + i * interval });
    t += count * interval + 1.1;
  }
  return out.sort((a, b) => a.at - b.at);
}

function beginWave(w) {
  S.waveInChapter = w;
  S.wave = (S.chapter - 1) * 4 + w;
  S.timeline = buildTimeline(S.chapter, w);
  S.spawnIdx = 0; S.waveT = 0; S.waveState = 'active';
  S.bossDefeated = false; S.bossRespawn = null;
  const def = waveDef();
  if (def.bossWave) {
    showBossAlert();
    sfx.bossAlert();
  } else {
    showToast(`웨이브 ${S.wave} — ${def.hint}`);
  }
  hudCache.rco = null;
}

function showBossAlert() {
  const c = CHAPTERS[S.chapter - 1];
  const b = c.boss;
  const hasIntel = S.units.some((u) => u && u.job === 'intel');
  el('boss-alert-title').textContent = `⚠ 거물 출현! — ${b.title} ${b.name}`;
  el('boss-alert-sub').textContent = `암살 작전 개시 · ${hasIntel ? '약점 표식 준비 완료' : '정보원을 배치하면 약점 표식을 노릴 수 있다'}`;
  el('boss-alert').classList.remove('hidden');
  S.bossAlertT = 2.1;
  clearTimeout(toastTimer);
  el('toast').classList.add('hidden');
}
function hideBossAlert() { el('boss-alert').classList.add('hidden'); S.bossAlertT = 0; }
function updateBossBarDom() { hudCache.bp = null; hudCache.bossShown = null; }
function hideBossBar() { hudCache.bossShown = null; }

function spawnEnemy(type) {
  if (type === 'boss') { spawnBoss(); return; }
  const chDef = CHAPTERS[S.chapter - 1];
  const base = ENEMY[type];
  const hp = Math.round(base.hp * chDef.hpMul);
  S.enemies.push({
    type, name: base.name, boss: false, hp, maxHp: hp, speed: base.speed, dmg: base.dmg,
    gold: Math.round(base.gold * (1 + 0.25 * (S.chapter - 1))), score: base.score, r: base.r,
    color: base.color, accent: base.accent, dist: 0, x: PATH_PTS[0][0], y: PATH_PTS[0][1],
    alive: true, slowAmt: 0, slowT: 0, stunT: 0, markT: 0, markVal: 0, hitT: 0, seed: Math.random() * 10,
  });
}
function spawnBoss(hp, maxHp) {
  const b = CHAPTERS[S.chapter - 1].boss;
  const bh = hp ?? Math.round(b.hp), bm = maxHp ?? Math.round(b.hp);
  const e = {
    type: 'boss', boss: true, name: b.name, title: b.title, hp: bh, maxHp: bm, speed: b.speed, dmg: b.dmg,
    gold: b.gold, score: 300, r: 24, color: '#8f2f2a', accent: '#f2c14e', dist: 0, x: PATH_PTS[0][0], y: PATH_PTS[0][1],
    alive: true, slowAmt: 0, slowT: 0, stunT: 0, markT: 0, markVal: 0, hitT: 0, seed: 1.7,
  };
  S.enemies.push(e);
  S.boss = e;
  updateBossBarDom();
  S.rings.push({ x: 30, y: 60, r: 6, toR: 60, t: 0, dur: 0.55, color: '#ff6b6b', w: 3 });
}

/* ── 유닛 ── */
function makeUnit(job, star, cell, opts = {}) {
  const cx = cellX(cell), cy = cellY(cell) - 8;
  const u = {
    job, star, cell, x: cx, y: cy, cd: 0.25 + Math.random() * 0.3, goldT: 1.0, hits: 0,
    anim: Math.random() * 6, spawnT: 0.35, popT: 0, awakened: false, uid: ++uidSeq,
  };
  if (star >= 4) u.awakened = opts.awakened !== undefined ? !!opts.awakened : Math.random() < (star === 4 ? 0.65 : 0.8);
  return u;
}

function unlockCodex(job, star) {
  const k = job + '_' + star;
  if (!save.codex[k]) { save.codex[k] = 1; persistSave(); }
}

function recruitCost() {
  return Math.max(5, Math.round((12 + S.recruits * 9) * (1 - S.mods.recDiscount)));
}

function recruit() {
  if (S.phase !== 'playing') return false;
  const empty = S.units.findIndex((u) => !u);
  if (empty < 0) { showToast('배치 보드가 가득 찼다! 같은 ★ 동지를 합성해 자리를 비우자'); sfx.deny(); return false; }
  const cost = recruitCost();
  if (S.gold < cost) { showToast(`군자금이 부족하다 (필요 💰${cost})`); sfx.deny(); return false; }
  S.gold -= cost; S.recruits++;
  const job = randJob();
  const u = makeUnit(job, 1, empty);
  S.units[empty] = u;
  unlockCodex(job, 1);
  const jc = JOB[job].color;
  S.rings.push({ x: u.x, y: u.y, r: 6, toR: 34, t: 0, dur: 0.35, color: jc, w: 2.5 });
  spawnParticles(u.x, u.y, jc, 10, { spd: 80, life: 0.4, size: 2.2, colors: [jc, '#fff2c4', '#ffd166'] });
  addFloat(u.x, u.y - 38, `${JOB[job].name} 합류!`, jc, 10.5, true);
  sfx.recruit();
  if (S.chapter === 1 && S.recruits === 1) coach('② 같은 ★ 동지가 보이면 <b>탭→탭</b>하거나 <b>드래그</b>해 합성! 결과 직업은 무작위!', 7);
  else if (S.chapter === 1 && S.recruits === 3 && S.kills === 0) coach('② 같은 ★ 동지가 보이면 <b>탭→탭</b>하거나 <b>드래그</b>해 합성! 결과 직업은 무작위!', 6);
  recomputeSyn();
  hudCache.rco = null;
  syncHud();
  return true;
}

function canMerge(a, b) {
  const A = S.units[a], B = S.units[b];
  return !!A && !!B && a !== b && A.star === B.star && A.star < 5;
}

function doMerge(a, b) {
  if (!canMerge(a, b)) return false;
  const A = S.units[a], B = S.units[b];
  const star = A.star + 1;
  const keepProb = Math.min(0.95, 0.5 + S.mods.sameJob);
  let job;
  if (Math.random() < keepProb) job = Math.random() < 0.5 ? A.job : B.job;
  else {
    const others = JOB_KEYS.filter((j) => j !== A.job && j !== B.job);
    job = others.length ? others[randInt(others.length)] : randJob();
  }
  const U = makeUnit(job, star, b, {});
  U.popT = 0.45; U.cd = 0.15;
  S.units[a] = null; S.units[b] = U;
  unlockCodex(job, star);
  const x = cellX(b), y = cellY(b) - 8;
  const jc = JOB[job].color;
  S.rings.push({ x, y, r: 8, toR: 62, t: 0, dur: 0.45, color: U.awakened ? '#ffe27a' : '#f2c14e', w: 3 });
  S.rings.push({ x, y, r: 4, toR: 34, t: 0, dur: 0.3, color: jc, w: 2 });
  const burstCols = U.awakened ? ['#ffe27a', '#fff2c4', '#ff9f43', jc] : ['#f2c14e', '#ffe9a8', jc, '#fff2c4'];
  spawnParticles(x, y, jc, star >= 4 ? 26 : 14, { spd: star >= 4 ? 190 : 120, life: 0.5, size: 2.6, colors: burstCols });
  addFloat(x, y - 34, `★${star} ${unitName(U)}`, U.awakened ? '#ffe27a' : jc, U.awakened ? 12 : 10.5, U.awakened);
  if (U.awakened) addFloat(x, y - 52, '각성!', '#ff9f43', 12.5, true);
  if (star === 5 && S.units.filter((u) => u && u.star === 5).length === 1) showToast(`★5 전설 탄생 — ${unitName(U)}!`);
  S.shake = Math.max(S.shake, star >= 4 ? 7 : 3);
  S.flash = Math.max(S.flash, U.awakened ? 0.4 : 0.15);
  sfx.merge(star);
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  if (S.chapter === 1 && S.kills === 0 && S.recruits <= 5 && !S.mergeCoach) {
    S.mergeCoach = true;
    coach('③ 4직업을 모두 배치하면 <b>거사 결성</b> 시너지! ★4·★5는 높은 확률로 <b>각성</b>한다', 6);
  }
  recomputeSyn();
  hudCache.rco = null;
  syncHud();
  return true;
}

function mergePairCount() {
  const cnt = [0, 0, 0, 0, 0, 0];
  for (const u of S.units) if (u) cnt[u.star]++;
  let pairs = 0;
  for (let s = 1; s <= 4; s++) pairs += Math.floor(cnt[s] / 2);
  return pairs;
}
function mergeableSet() {
  const cnt = [0, 0, 0, 0, 0, 0];
  for (const u of S.units) if (u) cnt[u.star]++;
  const set = new Set();
  for (let i = 0; i < CELLS; i++) {
    const u = S.units[i];
    if (u && u.star < 5 && cnt[u.star] >= 2) set.add(i);
  }
  return set;
}
function tidy() {
  if (S.phase !== 'playing') return false;
  for (let s = 1; s <= 4; s++) {
    const idx = [];
    for (let i = 0; i < CELLS; i++) if (S.units[i] && S.units[i].star === s) idx.push(i);
    if (idx.length >= 2) return doMerge(idx[0], idx[1]);
  }
  showToast('합성 가능한 같은 ★ 동지가 없다');
  return false;
}

function recomputeSyn(silent = false) {
  const prev = { ...S.syn.active };
  const wasAll = S.syn.all;
  const c = { press: 0, intel: 0, shoot: 0, spy: 0 };
  for (const u of S.units) if (u) c[u.job]++;
  S.syn.count = c;
  S.syn.active = { press: c.press >= 2, intel: c.intel >= 2, shoot: c.shoot >= 2, spy: c.spy >= 2 };
  S.syn.all = c.press >= 1 && c.intel >= 1 && c.shoot >= 1 && c.spy >= 1;
  updateSynChips();
  hudCache.pairs = -1;
  if (!silent && S.phase === 'playing') {
    for (const j of JOB_KEYS) {
      if (S.syn.active[j] && !prev[j]) { showToast(`시너지 발동! ${JOB[j].glyph} ${JOB[j].name} 2 — ${SYN_DESC[j]}`); sfx.synergy(); }
    }
    if (S.syn.all && !wasAll) { showToast('⚔️ 거사 결성! 전체 공속 +20% · 치명타 +15%'); sfx.synergyBig(); }
  }
}

function updateSynChips() {
  for (const j of JOB_KEYS) {
    const chip = document.querySelector(`.syn-chip[data-job="${j}"]`);
    if (!chip) continue;
    chip.classList.toggle('active', !!S.syn.active[j]);
    const n = chip.querySelector('.sc-n');
    if (n) n.textContent = String(S.syn.count[j]);
  }
  const all = el('syn-all');
  if (all) all.classList.toggle('active', !!S.syn.all);
}
function buildSynergyChips() {
  const row = el('synergy-row');
  row.innerHTML = '';
  for (const j of JOB_KEYS) {
    const d = document.createElement('div');
    d.className = 'syn-chip jc-' + j;
    d.dataset.job = j;
    d.title = `${JOB[j].name} 2+ : ${SYN_DESC[j]}`;
    d.innerHTML = `<span class="sc-dot"></span><span class="sc-g">${JOB[j].glyph}</span><span class="sc-l">${JOB[j].name}</span><b class="sc-n">0</b>`;
    row.appendChild(d);
  }
  const all = document.createElement('div');
  all.className = 'syn-chip syn-all';
  all.id = 'syn-all';
  all.title = '4직업 모두 배치 : 전체 공속 +20%, 치명타 +15%';
  all.innerHTML = `<span class="sc-dot"></span><span class="sc-g">⚔️</span><span class="sc-l">거사</span>`;
  row.appendChild(all);
}

/* ── 스탯 ── */
function statsOf(u) {
  const b = JOB_BASE[u.job];
  const k = u.star - 1;
  const aw = u.awakened;
  let dmg = b.dmg * Math.pow(1.72, k) * (aw ? 1.25 : 1) * S.mods.atk;
  if (u.job === 'shoot') dmg *= S.mods.shootAtk * (S.syn.active.shoot ? 1.25 : 1);
  if (u.job === 'intel') dmg *= S.mods.intelAtk;
  if (u.job === 'spy') dmg *= S.mods.spyAtk;
  const interval = b.interval * Math.pow(0.95, k) * (aw ? 0.88 : 1);
  const reach = b.reach + 15 * k + S.mods.reach;
  const crit = Math.min(0.85, 0.08 + (b.crit || 0) + 0.03 * k + (aw ? 0.05 : 0) + S.mods.crit + (S.syn.all ? 0.15 : 0));
  const st = { dmg, interval, reach, crit };
  if (u.job === 'press') {
    st.goldGain = b.gold * Math.pow(1.65, k) * (aw ? 1.5 : 1) * S.mods.gold * (S.syn.active.press ? 1.25 : 1);
    st.goldInt = b.goldInt;
    st.buff = b.buff * (1 + 0.25 * k) * (aw ? 1.6 : 1);
  } else if (u.job === 'intel') {
    st.mark = b.mark + 0.05 * k + (aw ? 0.10 : 0);
    st.markDur = b.markDur + 0.3 * k + (aw ? 1.0 : 0);
  } else if (u.job === 'shoot') {
    st.bossMul = b.bossMul * (aw ? 1.35 : 1);
    st.pierce = (u.star >= 3 ? 1 : 0) + (aw ? 1 : 0);
  } else if (u.job === 'spy') {
    st.slow = Math.min(0.7, b.slow + 0.03 * k + (aw ? 0.08 : 0) + S.mods.slow + (S.syn.active.spy ? 0.10 : 0));
    st.slowDur = b.slowDur + 0.15 * k;
    st.stunEvery = b.stunEvery;
    st.stunDur = (u.star >= 3 ? 1.0 : b.stunDur) * (aw ? 1.3 : 1);
  }
  return st;
}
function auraOf(u) {
  let add = 0;
  for (const p of S.units) {
    if (!p || p.job !== 'press' || p === u) continue;
    const ps = statsOf(p);
    if (Math.abs(p.x - u.x) <= ps.reach) add += ps.buff;
  }
  return 1 + Math.min(0.6, add);
}
function totalAspd(u) { return S.mods.aspd * (S.syn.all ? 1.2 : 1) * auraOf(u); }
function markBonusOf(e) { return (e.markVal || 0) + (S.syn.active.intel ? 0.10 : 0) + S.mods.mark; }

function addGold(n) { S.gold += n; S.goldEarned += n; }
function addSkill(n) {
  if (S.skill >= 100) return;
  S.skill = Math.min(100, S.skill + n);
  if (S.skill >= 100 && !S.skillCoach) {
    S.skillCoach = true;
    if (S.phase === 'playing') coach('⚔️ <b>거사 스킬</b> 충전 완료! 하단 <b>거사</b> 버튼을 눌러 전장을 강타하세요', 5);
  }
}

function pickTarget(u, st) {
  let best = null, bs = -1e9;
  for (const e of S.enemies) {
    if (!e.alive) continue;
    if (Math.abs(e.x - u.x) > st.reach) continue;
    let sc = e.dist;
    if (u.job === 'shoot' && e.boss) sc += 1e6;
    if (u.job === 'intel' && e.markT <= 0) sc += 400;
    if (u.job === 'intel' && e.boss) sc += 200;
    if (sc > bs) { bs = sc; best = e; }
  }
  return best;
}

function updateUnits(dt) {
  for (let i = 0; i < CELLS; i++) {
    const u = S.units[i];
    if (!u) continue;
    if (u.popT > 0) u.popT = Math.max(0, u.popT - dt);
    if (u.spawnT > 0) u.spawnT = Math.max(0, u.spawnT - dt);
    const st = statsOf(u);
    if (u.job === 'press') {
      u.goldT -= dt;
      if (u.goldT <= 0) {
        u.goldT = st.goldInt;
        const g = Math.max(1, Math.round(st.goldGain));
        addGold(g);
        addFloat(u.x + (Math.random() - 0.5) * 14, u.y - 30, `+${g}💰`, '#f2c14e', 9.5, false);
      }
    }
    if (u.cd > 0) u.cd -= dt;
    if (u.cd <= 0) {
      const tgt = pickTarget(u, st);
      if (tgt) {
        fireUnit(u, st, tgt);
        u.cd = st.interval / totalAspd(u);
      } else {
        u.cd = 0.05;
      }
    }
  }
}

function fireUnit(u, st, target) {
  const ux = u.x, uy = u.y;
  if (u.job === 'press') {
    S.bullets.push({
      type: 'news', x0: ux, y0: uy, x1: target.x, y1: target.y, t: 0, dur: 0.4,
      onHit: () => newsImpact(u, target.x, target.y, st),
    });
    sfx.newspaper();
  } else if (u.job === 'shoot') {
    const crit = Math.random() < st.crit;
    let d = st.dmg * (crit ? 1.8 : 1) * (target.boss ? st.bossMul : 1);
    hitEnemy(target, d, { crit, color: crit ? '#ffe9a8' : '#ffc2b8', src: 'shoot' });
    const heavy = u.star >= 3 || u.awakened;
    S.bullets.push({
      type: heavy ? 'tracer' : 'shot', x0: ux, y0: uy, x1: target.x, y1: target.y, t: 0,
      dur: heavy ? 0.075 : 0.085, color: heavy ? (u.awakened ? '#ffd166' : '#ff8f6b') : '#ffe1b0', w: heavy ? 3.6 : 2,
    });
    spawnParticles(ux, uy - 22, '#ffe1b0', 2, { spd: 70, life: 0.15, size: 1.8, angle: -Math.PI / 2, spread: 1.2 });
    sfx.shoot(u.star, 1 + (Math.random() - 0.5) * 0.12);
    // 관통탄: ★3+ 1명, 각성 2명
    if (heavy) {
      const extra = u.awakened ? 2 : 1;
      const others = S.enemies
        .filter((o) => o.alive && o !== target && Math.abs(o.dist - target.dist) < 85 && Math.abs(o.x - u.x) <= st.reach)
        .sort((a, b) => Math.abs(a.dist - target.dist) - Math.abs(b.dist - target.dist))
        .slice(0, extra);
      for (const o of others) {
        hitEnemy(o, d * 0.6, { crit: false, color: '#ffcf9c', src: 'pierce' });
        S.bullets.push({ type: 'beam', x0: target.x, y0: target.y, x1: o.x, y1: o.y, t: 0, dur: 0.12, color: '#ffb26b', w: 2 });
      }
    }
  } else if (u.job === 'intel') {
    const crit = Math.random() < st.crit + (target.markT > 0 ? 0.15 : 0);
    const d = st.dmg * (crit ? 1.8 : 1);
    hitEnemy(target, d, { crit, color: '#9ff7e9', src: 'intel' });
    if (target.alive || target.boss) {
      target.markT = Math.max(target.markT, st.markDur);
      target.markVal = Math.max(target.markVal || 0, st.mark);
    }
    S.rings.push({ x: target.x, y: target.y, r: 6, toR: 30, t: 0, dur: 0.34, color: '#2fd0bd', w: 2 });
    S.bullets.push({ type: 'scan', x0: ux, y0: uy, x1: target.x, y1: target.y, t: 0, dur: 0.13, color: '#2fd0bd' });
    if (u.awakened) {
      const near = S.enemies.find((o) => o.alive && o !== target && Math.hypot(o.x - target.x, o.y - target.y) < 64);
      if (near) { near.markT = Math.max(near.markT, st.markDur * 0.8); near.markVal = Math.max(near.markVal || 0, st.mark); }
    }
    sfx.scan();
  } else if (u.job === 'spy') {
    const crit = Math.random() < st.crit;
    const d = st.dmg * (crit ? 1.8 : 1);
    u.hits = (u.hits || 0) + 1;
    const doStun = u.hits % st.stunEvery === 0;
    hitEnemy(target, d, { crit, color: '#c9c4ff', src: 'spy' });
    if (target.alive) {
      target.slowAmt = Math.max(target.slowAmt, st.slow);
      target.slowT = Math.max(target.slowT, st.slowDur);
    }
    S.bullets.push({ type: 'dart', x0: ux, y0: uy, x1: target.x, y1: target.y, t: 0, dur: 0.15, color: '#a5a1ff' });
    if (doStun) {
      const wave = u.star >= 3 || u.awakened;
      if (wave) {
        const victims = S.enemies.filter((e) => e.alive && Math.abs(e.x - u.x) <= st.reach);
        for (const e of victims) {
          e.stunT = Math.max(e.stunT, st.stunDur);
          S.rings.push({ x: e.x, y: e.y, r: 4, toR: 26, t: 0, dur: 0.32, color: '#ffe08a', w: 2 });
        }
        S.rings.push({ x: ux, y: uy - 26, r: 12, toR: st.reach, t: 0, dur: 0.5, color: '#8f96ff', w: 2.4, ellipseY: 0.32 });
        for (let k = 0; k < 6; k++) spawnParticles(ux + (Math.random() - 0.5) * st.reach * 1.6, uy - 30 - Math.random() * 34, '#8f96ff', 1, { spd: 20, life: 0.7, size: 9, type: 'smoke' });
      } else {
        target.stunT = Math.max(target.stunT, st.stunDur);
        S.rings.push({ x: target.x, y: target.y, r: 4, toR: 24, t: 0, dur: 0.3, color: '#ffe08a', w: 2 });
      }
      sfx.stunBell();
    } else {
      sfx.shoot(u.star, 1.25);
    }
  }
}

function newsImpact(u, tx, ty, st) {
  const big = u.star >= 3 || u.awakened;
  const radius = big ? 58 : 44;
  for (const e of S.enemies.slice()) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - tx, e.y - ty);
    if (d <= radius + e.r) {
      hitEnemy(e, st.dmg * (d < 26 ? 1 : 0.75), { color: '#ffd58a', src: 'press' });
      if (e.alive) {
        e.slowAmt = Math.max(e.slowAmt, 0.16); e.slowT = Math.max(e.slowT, 0.9);
        if (big) e.stunT = Math.max(e.stunT, 0.3);
      }
    }
  }
  S.rings.push({ x: tx, y: ty, r: 6, toR: radius, t: 0, dur: 0.32, color: '#ffd166', w: 2.6 });
  spawnParticles(tx, ty, '#f1e3bf', 10, { type: 'paper', spd: 80, life: 0.6, size: 3, colors: ['#f1e3bf', '#ffe6a8', '#d8c086'], grav: 90 });
}

function hitEnemy(e, amount, opts = {}) {
  if (!e || !e.alive) return;
  let dmg = amount;
  if (e.markT > 0) dmg *= 1 + markBonusOf(e);
  if (dmg < 1) dmg = 1;
  e.hp -= dmg;
  e.hitT = 0.1;
  const txt = (opts.crit ? '치명 ' : '') + fmt(dmg);
  addFloat(e.x + (Math.random() - 0.5) * 14, e.y - e.r - 6, txt, opts.crit ? '#ffe27a' : (opts.color || '#ffe9c7'), opts.crit ? 13 : (e.boss ? 11 : 10), !!opts.crit);
  spawnParticles(e.x, e.y, opts.crit ? '#ffe27a' : (opts.color || '#ffd27a'), opts.crit ? 7 : 3, { spd: opts.crit ? 130 : 80, life: 0.3, size: 2.2 });
  S.score += opts.crit ? 2 : 1;
  addSkill(opts.crit ? 0.32 : 0.18);
  if (e.hp <= 0) killEnemy(e);
  else if (e.boss) updateBossBarDom();
  if (opts.crit && Math.random() < 0.45) sfx.crit();
}

function killEnemy(e) {
  if (!e.alive) return;
  e.alive = false;
  S.kills++;
  S.score += e.score || 10;
  const g = Math.round(e.gold);
  addGold(g);
  addFloat(e.x, e.y - e.r - 16, `+${g}💰`, '#f2c14e', 9.5, false);
  addSkill(e.boss ? 5 : 1.4);
  spawnParticles(e.x, e.y, e.color || '#cbd5e1', e.boss ? 30 : 6, { spd: e.boss ? 190 : 100, life: 0.45, size: 2.6 });
  if (e.boss) bossDefeated(e);
}

function bossDefeated(e) {
  S.bossDefeated = true;
  S.boss = null;
  S.waveState = 'bossdown';
  S.bossDownT = 1.45;
  S.slowmoT = 1.15; S.timeScale = 0.32;
  S.shake = 10; S.flash = 0.55;
  S.headline = { t: 2.0, max: 2.0, kicker: '호외', title: `${e.name} 격퇴!`, sub: `${e.title} — 경성 의열대의 거사` };
  sfx.bossDown();
  for (const o of S.enemies) {
    if (o !== e && o.alive) { o.alive = false; spawnParticles(o.x, o.y, o.color, 7, { spd: 110, life: 0.4 }); }
  }
  S.enemies = [];
  S.bossRespawn = null;
  S.rings.push({ x: e.x, y: e.y, r: 10, toR: 132, t: 0, dur: 0.65, color: '#ffd166', w: 4 });
  S.rings.push({ x: e.x, y: e.y, r: 4, toR: 70, t: 0, dur: 0.45, color: '#fff2c4', w: 3 });
  spawnParticles(e.x, e.y, '#ffd166', 46, { spd: 240, life: 0.8, size: 3, colors: ['#ffd166', '#ff8a5c', '#fff2c4', '#c0392b'] });
  spawnParticles(e.x - 40, 30, '#f1e3bf', 34, { type: 'paper', spd: 150, life: 1.9, size: 3.4, colors: ['#f1e3bf', '#ffe6a8', '#fff7e0'], grav: 70, angle: Math.PI / 2, spread: 2.2 });
  spawnParticles(e.x + 20, 30, '#f1e3bf', 26, { type: 'paper', spd: 120, life: 2.1, size: 3.2, colors: ['#f1e3bf', '#ffe6a8', '#d8c086'], grav: 60, angle: Math.PI / 2, spread: 2.0 });
  hideBossAlert();
  updateBossBarDom();
}

function reachHome(e) {
  e.alive = false;
  if (e.boss) {
    S.hp = Math.max(0, S.hp - 10);
    S.homeFlash = 1; S.shake = 9; sfx.homeHit();
    addFloat(344, 168, '거물 습격!', '#ff6b6b', 13, true);
    S.boss = null; hideBossBar(); updateBossBarDom();
    if (S.hp <= 0) { defeat(); return; }
    showToast('거물이 안가를 습격했다! 잠시 후 다시 나타난다');
    S.bossRespawn = { t: 2.4, hp: Math.max(1, Math.round(e.maxHp * 0.65)), maxHp: e.maxHp };
  } else {
    S.hp = Math.max(0, S.hp - e.dmg);
    S.homeFlash = 1; S.shake = Math.max(S.shake, 4); sfx.homeHit();
    addFloat(344, 176, `-${e.dmg}`, '#ff6b6b', 12, true);
    if (S.hp <= 0) defeat();
  }
}

function updateEnemies(dt) {
  for (const e of S.enemies) {
    if (!e.alive) continue;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.markT > 0) e.markT -= dt;
    if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowAmt = 0; }
    if (e.stunT > 0) e.stunT -= dt;
    else e.dist += e.speed * (1 - Math.min(0.7, e.slowAmt)) * dt;
    const p = pathPos(e.dist);
    e.x = p.x; e.y = p.y;
    if (e.dist >= PATH_LEN) { reachHome(e); if (S.phase !== 'playing') return; }
  }
}

function onWaveCleared() {
  if (S.waveState !== 'active') return;
  S.waveState = 'clear';
  const bonus = 8 + S.wave * 2;
  addGold(bonus);
  S.score += 40 + S.wave * 10;
  showToast(`웨이브 ${S.wave} 클리어!  +${bonus}💰`);
  sfx.waveClear();
  if (S.wave % 3 === 0) {
    S.timers.push({ t: 0.65, fn: () => openCardChoice(() => { S.waveInChapter++; beginWave(S.waveInChapter); }) });
  } else {
    S.timers.push({ t: 1.3, fn: () => { S.waveInChapter++; beginWave(S.waveInChapter); } });
  }
}

function blastAll(dmg, stun) {
  for (const e of S.enemies.slice()) {
    if (!e.alive) continue;
    if (stun) e.stunT = Math.max(e.stunT, stun);
    hitEnemy(e, dmg, { color: '#ffb45c' });
  }
}

function useSkill() {
  if (S.phase !== 'playing') return false;
  if (S.skill < 100) { showToast(`거사 스킬 충전 중… (${Math.floor(S.skill)}%)`); sfx.deny(); return false; }
  S.skill = 0;
  const power = (52 + S.wave * 12) * S.mods.skillMul;
  blastAll(power, 1.2);
  S.flash = 0.65; S.shake = 9;
  S.rings.push({ x: W / 2, y: 112, r: 20, toR: 250, t: 0, dur: 0.7, color: '#ffd166', w: 5, ellipseY: 0.4 });
  spawnParticles(W / 2, 120, '#ffd166', 42, { spd: 260, life: 0.7, size: 3, colors: ['#ffd166', '#ff8a5c', '#c0392b', '#fff2c4'] });
  sfx.skill();
  showToast(`⚔️ 거사 총공격! 전장을 강타했다 (${Math.round(power)} 피해)`);
  return true;
}

/* ── 카드 ── */
function rollCards(n) {
  const pool = CARDS.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}
function openCardChoice(after) {
  S.cards = rollCards(3);
  S.cardAfter = after;
  S.phase = 'card';
  renderCards();
  setMainOverlay('ov-card');
  sfx.click();
}
function renderCards() {
  const list = el('card-list');
  list.innerHTML = S.cards.map((c, i) =>
    `<button type="button" class="card-item" data-i="${i}"><span class="card-ico">${c.ico}</span><span class="card-body"><b class="card-name">${c.name}</b><span class="card-desc">${c.desc}</span></span><span class="card-arrow">›</span></button>`
  ).join('');
  list.querySelectorAll('.card-item').forEach((b) => b.addEventListener('click', () => pickCard(+b.dataset.i)));
}
function pickCard(i) {
  if (S.phase !== 'card') return false;
  const c = S.cards[i];
  if (!c) return false;
  sfx.unlock();
  sfx.cardPick();
  c.apply();
  S.cards = [];
  setMainOverlay(null);
  S.phase = 'playing';
  const after = S.cardAfter;
  S.cardAfter = null;
  if (after) after();
  recomputeSyn(true);
  syncHud();
  return true;
}

/* ── 장 클리어 · 승패 ── */
function chapterClearScene() {
  const ch = S.chapter;
  save.cleared[ch - 1] = true;
  save.maxChapter = Math.max(save.maxChapter || 1, Math.min(3, ch + 1));
  if (S.score > save.bestScore) save.bestScore = S.score;
  persistSave();
  S.phase = 'cut';
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  renderCutscene(ch);
  setMainOverlay('ov-cut');
  sfx.waveClear();
  syncHud();
}
function renderCutscene(ch) {
  const c = CHAPTERS[ch - 1];
  const b = c.boss;
  el('cut-title').textContent = `호외! ${b.title} ${b.name} 격퇴!`;
  el('cut-lines').innerHTML = c.clear.map(([who, line]) => `<div class="dlg"><span class="dlg-who">${who}</span><span class="dlg-line">${line}</span></div>`).join('');
  if (ch < 3) {
    const job = randJob();
    const nm = `${RANK[2]} ${JOB[job].name}`;
    el('cut-ally').innerHTML = `<span class="ca-ico" style="background:${JOB[job].color}">${JOB[job].glyph}</span><div><small>새 동지 합류 — 조직이 커진다</small><b>${nm}</b></div>`;
    el('cut-ally').classList.remove('hidden');
    el('btn-cut-go').textContent = `제${ch + 1}장으로 ▶`;
  } else {
    el('cut-ally').classList.add('hidden');
    el('btn-cut-go').textContent = '거사 결론 ▶';
  }
}
function onCutContinue() {
  if (S.phase !== 'cut') return;
  if (S.chapter < 3) {
    const next = S.chapter + 1;
    openCardChoice(() => {
      S.chapter = next;
      S.waveInChapter = 1;
      S.wave = (next - 1) * 4 + 1;
      S.waveState = 'idle'; S.timeline = []; S.spawnIdx = 0; S.enemies = []; S.boss = null;
      showBriefing(next);
    });
  } else {
    victory();
  }
}

function finishRecord() {
  S.newBest = S.score > save.bestScore;
  if (S.newBest) save.bestScore = S.score;
  save.maxChapter = Math.max(save.maxChapter || 1, S.chapter);
  persistSave();
}
function defeat() {
  if (S.phase === 'result') return;
  S.phase = 'result';
  S.timeScale = 1; S.slowmoT = 0;
  S.shake = 12; S.flash = 0.4;
  spawnParticles(360, 198, '#c0392b', 30, { spd: 200, life: 0.7, size: 3 });
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  finishRecord();
  sfx.defeat();
  renderResult('defeat');
  setMainOverlay('ov-result');
  syncHud();
}
function victory() {
  if (S.phase === 'result') return;
  S.phase = 'result';
  S.score += S.hp * 20 + Math.floor(S.gold / 2);
  save.cleared[2] = true;
  finishRecord();
  sfx.victory();
  renderResult('victory');
  setMainOverlay('ov-result');
  syncHud();
}
function statsHtml() {
  const stars = [0, 0, 0, 0, 0, 0];
  for (const u of S.units) if (u) stars[u.star]++;
  const unitStr = ['★1', '★2', '★3', '★4', '★5'].map((s, i) => (stars[i + 1] ? `${s}×${stars[i + 1]}` : null)).filter(Boolean).join(' ') || '없음';
  return `<div><span>도달</span><b>제${S.chapter}장 · 웨이브 ${S.wave}/12</b></div>
  <div><span>안가 체력</span><b>${S.hp} / ${S.maxHp}</b></div>
  <div><span>군자금</span><b>${S.gold}</b></div>
  <div><span>점수</span><b>${S.score}</b></div>
  <div><span>처치</span><b>${S.kills}</b></div>
  <div><span>보유 동지</span><b>${unitStr}</b></div>`;
}
function renderResult(type) {
  const win = type === 'victory';
  const st = el('result-stamp');
  st.textContent = win ? '성공' : '실패';
  st.className = 'result-stamp ' + (win ? 'win' : 'lose');
  el('result-title').textContent = win ? '거사 성공 — 광복의 불씨' : '거사 실패 — 안가 함락';
  el('result-desc').textContent = win
    ? '총독부 앞 거사까지 완수했다! 경성 거리에 호외가 뿌려지고, 불씨는 온 땅에 번졌다.'
    : '안가가 함락되었다. 동지를 다시 모아 거사를 재개하라.';
  el('result-stats').innerHTML = statsHtml() + `<div><span>최고 점수</span><b>${save.bestScore}${S.newBest ? ' <em class="nb">NEW!</em>' : ''}</b></div>`;
  el('btn-result-retry').textContent = win ? '제1장부터 다시 ▶' : '이 장 다시 도전 ▶';
  S.retryChapter = win ? 1 : S.chapter;
}

function gotoTitle() {
  resetRun();
  S.chapter = 1; S.wave = 1; S.waveInChapter = 1;
  S.phase = 'title';
  renderTitle();
  setMainOverlay('ov-title');
  syncHud();
}
function renderTitle() {
  const unlocked = unlockedChapter();
  const codexN = Object.keys(save.codex).length;
  el('title-record').innerHTML = `최고 도달 <b>제${save.maxChapter || 1}장</b> · 최고 점수 <b>${save.bestScore}</b> · 도감 <b>${codexN}/20</b>`;
  const allDone = !!save.cleared[2];
  el('btn-start').textContent = allDone ? '▶ 제1장부터 다시 거사' : (unlocked > 1 ? `▶ 제${unlocked}장 거사 이어하기` : '▶ 제1장 거사 개시');
  let html = '';
  for (let ch = 1; ch <= 3; ch++) {
    const ok = unlocked >= ch;
    const done = save.cleared[ch - 1];
    html += `<button type="button" class="chap-chip ${ok ? '' : 'locked'} ${done ? 'done' : ''}" data-ch="${ch}" ${ok ? '' : 'disabled'}>제${ch}장${done ? ' ✓' : ''}${ok ? '' : ' 🔒'}</button>`;
  }
  const box = el('title-chapters');
  box.innerHTML = html;
  box.querySelectorAll('.chap-chip:not(.locked)').forEach((b) => b.addEventListener('click', () => { sfx.unlock(); sfx.click(); startGame(+b.dataset.ch); }));
}

function togglePause(force) {
  if (S.phase === 'playing') {
    S.phase = 'pause';
    renderPause();
    setMainOverlay('ov-pause');
    sfx.click();
  } else if (S.phase === 'pause' && force !== true) {
    S.phase = 'playing';
    setMainOverlay(null);
    sfx.click();
  }
}
function renderPause() {
  el('pause-stats').innerHTML = statsHtml();
  const act = [];
  for (const job of JOB_KEYS) if (S.syn.active[job]) act.push(`${JOB[job].glyph} ${JOB[job].name} 2 — ${SYN_DESC[job]}`);
  if (S.syn.all) act.push('⚔️ 거사 결성 — 전체 공속 +20% · 치명타 +15%');
  el('pause-synergy').innerHTML = act.length
    ? act.map((t) => `<span class="ps-chip">${t}</span>`).join('')
    : '<span class="ps-none">발동 중인 시너지 없음 — 같은 직업 2명, 또는 4직업을 모두 배치해 보세요.</span>';
}

function toggleMute() {
  sfx.unlock();
  sfx.setMuted(!sfx.muted);
  save.muted = sfx.muted;
  persistSave();
  hudCache['t_btn-mute'] = null;
  syncHud();
}

/* ── 도감 ── */
function openCodex() {
  sfx.unlock();
  if (S.phase === 'playing') { S.phase = 'pause'; renderPause(); setMainOverlay('ov-pause'); }
  sfx.click();
  renderCodex();
  openModal('ov-codex');
}
function renderCodex() {
  const list = el('codex-list');
  let unlockedCount = 0;
  let html = '';
  for (const job of JOB_KEYS) {
    const j = JOB[job];
    let cnt = 0;
    let cells = '';
    for (let s = 1; s <= 5; s++) {
      const on = !!save.codex[job + '_' + s];
      if (on) { cnt++; unlockedCount++; }
      const nm = s >= 4 ? LEGEND[job][s] : `${RANK[s]} ${j.name}`;
      cells += `<button type="button" class="codex-cell ${on ? 'on' : 'off'}" data-job="${job}" data-star="${s}" style="--jc:${j.color}">
        <span class="cc-disc">${on ? j.glyph : '?'}</span>
        <span class="cc-star">${'★'.repeat(s)}</span>
        <span class="cc-name">${on ? nm : '???'}</span>
      </button>`;
    }
    html += `<section class="codex-job"><div class="cj-head"><span class="cj-ico" style="background:${j.color}">${j.glyph}</span><b>${j.name}</b><em>${j.role}</em><span class="cj-count">${cnt}/5</span></div><div class="cj-grid">${cells}</div></section>`;
  }
  list.innerHTML = html;
  el('codex-progress').textContent = `${unlockedCount} / 20`;
  list.querySelectorAll('.codex-cell').forEach((btn) => btn.addEventListener('click', () => {
    sfx.click();
    list.querySelectorAll('.codex-cell').forEach((b) => b.classList.remove('sel'));
    btn.classList.add('sel');
    showCodexDetail(btn.dataset.job, +btn.dataset.star);
  }));
  let dj = 'press', ds = 1;
  outer: for (const job of JOB_KEYS) {
    for (let s = 1; s <= 5; s++) if (save.codex[job + '_' + s]) { dj = job; ds = s; break outer; }
  }
  showCodexDetail(dj, ds);
}
function showCodexDetail(job, star) {
  const j = JOB[job];
  const on = !!save.codex[job + '_' + star];
  const d = el('codex-detail');
  if (!on) {
    d.innerHTML = `<b style="color:#8b91a8">??? — 아직 만나지 못한 동지</b><p>${j.name} ${'★'.repeat(star)} 등급을 영입·합성하면 도감에 기록됩니다.</p>`;
    return;
  }
  const nm = star >= 4 ? LEGEND[job][star] : `${RANK[star]} ${j.name}`;
  const extra = star >= 4 ? ' ' + LEGEND_DESC[job] : '';
  d.innerHTML = `<b style="color:${j.color}">★${star} ${nm}</b><p>${j.desc}${extra}</p>`;
}

/* ══════════════════════ 7. HUD 동기화 ══════════════════════ */
function syncHud() {
  const chDef = CHAPTERS[Math.max(0, Math.min(2, S.chapter - 1))];
  setTxt('chap-num', `제${S.chapter}장`);
  setTxt('chap-title', chDef ? chDef.title : '');
  setTxt('org-badge', orgName());
  const total = S.timeline.length || 1;
  const prog = S.waveState === 'active' ? Math.max(0, Math.min(1, (S.spawnIdx - S.enemies.length) / total)) : 1;
  const pct = Math.max(0, Math.min(1, ((S.waveInChapter - 1) + (S.waveState === 'active' ? prog : 1)) / 4));
  const pw = (pct * 100).toFixed(1) + '%';
  if (hudCache.wf !== pw) { hudCache.wf = pw; el('wave-fill').style.width = pw; }
  setTxt('wave-label', `웨이브 ${S.wave}/12 · ${S.waveInChapter}/4`);
  const hpP = (S.hp / S.maxHp * 100).toFixed(0) + '%';
  if (hudCache.hp !== hpP) {
    hudCache.hp = hpP;
    el('hp-fill').style.width = hpP;
    el('hp-fill').classList.toggle('low', S.hp <= S.maxHp * 0.35);
  }
  setTxt('hp-num', String(S.hp));
  setTxt('gold-num', String(S.gold));
  const cost = recruitCost();
  const full = !S.units.includes(null);
  setTxt('recruit-cost', full ? '자리 없음' : `💰 ${cost}`);
  const off = full || S.gold < cost;
  if (hudCache.rco !== off) { hudCache.rco = off; el('btn-recruit').classList.toggle('off', off); }
  const sp = Math.floor(S.skill);
  if (hudCache.sw !== sp) {
    hudCache.sw = sp;
    el('skill-fill').style.width = sp + '%';
    setTxt('skill-pct', sp + '%');
    el('btn-skill').classList.toggle('ready', S.skill >= 100);
  }
  const pairs = mergePairCount();
  if (hudCache.pairs !== pairs) {
    hudCache.pairs = pairs;
    setTxt('tidy-count', String(pairs));
    el('btn-tidy').classList.toggle('ready', pairs > 0);
  }
  if (S.boss && S.boss.alive) {
    if (hudCache.bossShown !== true) { hudCache.bossShown = true; el('boss-bar').classList.remove('hidden'); }
    setTxt('boss-name', `${S.boss.name} · ${S.boss.title}`);
    const bp = Math.max(0, S.boss.hp / S.boss.maxHp * 100).toFixed(1) + '%';
    if (hudCache.bp !== bp) {
      hudCache.bp = bp;
      el('boss-fill').style.width = bp;
      setTxt('boss-hp-txt', `${Math.ceil(S.boss.hp)} / ${S.boss.maxHp}`);
    }
  } else if (hudCache.bossShown !== false) {
    hudCache.bossShown = false;
    el('boss-bar').classList.add('hidden');
  }
  setTxt('btn-speed', S.speed === 2 ? '2×' : '1×');
  const mm = sfx.muted ? '🔇' : '🔊';
  if (hudCache['t_btn-mute'] !== mm) { hudCache['t_btn-mute'] = mm; el('btn-mute').textContent = mm; }
}

/* ══════════════════════ 8. 시뮬레이션 루프 ══════════════════════ */
function update(raw) {
  S.realTime += raw;
  S.time += raw;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - raw * 26);
  if (S.flash > 0) S.flash = Math.max(0, S.flash - raw * 2.2);
  if (S.homeFlash > 0) S.homeFlash = Math.max(0, S.homeFlash - raw * 2.6);
  if (S.headline) { S.headline.t -= raw; if (S.headline.t <= 0) S.headline = null; }
  if (S.bossAlertT > 0) { S.bossAlertT -= raw; if (S.bossAlertT <= 0) hideBossAlert(); }
  if (S.coachT > 0) { S.coachT -= raw; if (S.coachT <= 0) { S.coachT = 0; el('coach').classList.add('hidden'); } }

  if (S.phase === 'playing') {
    for (let i = S.timers.length - 1; i >= 0; i--) {
      const tm = S.timers[i];
      tm.t -= raw;
      if (tm.t <= 0) {
        S.timers.splice(i, 1);
        tm.fn();
        if (S.phase !== 'playing' || i > S.timers.length) { if (S.phase !== 'playing') break; }
      }
    }
  }
  if (S.phase === 'playing') {
    if (S.slowmoT > 0) { S.slowmoT -= raw; if (S.slowmoT <= 0) S.timeScale = 1; }
    if (S.waveState === 'bossdown') {
      S.bossDownT -= raw;
      if (S.bossDownT <= 0) { S.timeScale = 1; S.slowmoT = 0; S.waveState = 'cut'; chapterClearScene(); }
    }
    if (S.phase === 'playing') simulate(raw * S.speed * S.timeScale, raw);
  }
  syncHud();
}

function simulate(dt, raw) {
  if (S.waveState === 'active') {
    S.waveT += dt;
    while (S.spawnIdx < S.timeline.length && S.timeline[S.spawnIdx].at <= S.waveT) {
      spawnEnemy(S.timeline[S.spawnIdx].type);
      S.spawnIdx++;
    }
    if (S.spawnIdx >= S.timeline.length && S.enemies.length === 0 && S.waveT > 0.5) {
      const def = waveDef();
      if (!def.bossWave || S.bossDefeated) onWaveCleared();
    }
  }
  if (S.bossRespawn) {
    S.bossRespawn.t -= raw;
    if (S.bossRespawn.t <= 0) {
      const r = S.bossRespawn;
      S.bossRespawn = null;
      spawnBoss(r.hp, r.maxHp);
    }
  }
  updateUnits(dt);
  updateEnemies(dt);
  if (S.phase !== 'playing') return;
  updateFx(dt);
  S.enemies = S.enemies.filter((e) => e.alive);
}

function updateFx(dt) {
  for (let i = S.bullets.length - 1; i >= 0; i--) {
    const b = S.bullets[i];
    b.t += dt;
    if (b.t >= b.dur) {
      S.bullets.splice(i, 1);
      if (b.onHit) b.onHit();
    }
  }
  for (let i = S.rings.length - 1; i >= 0; i--) {
    const r = S.rings[i];
    r.t += dt;
    if (r.t >= r.dur) S.rings.splice(i, 1);
  }
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const p = S.parts[i];
    p.life -= dt;
    if (p.life <= 0) { S.parts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    p.vx *= Math.max(0, 1 - 1.8 * dt); p.vy *= Math.max(0, 1 - 0.5 * dt);
    p.rot += p.vr * dt;
  }
  for (let i = S.texts.length - 1; i >= 0; i--) {
    const t = S.texts[i];
    t.life -= dt;
    if (t.life <= 0) { S.texts.splice(i, 1); continue; }
    t.y += t.vy * dt;
    t.vy *= Math.max(0, 1 - 1.2 * dt);
  }
}

/* ══════════════════════ 9. 이펙트 스포너 ══════════════════════ */
function addFloat(x, y, text, color = '#fff', size = 10, big = false) {
  if (S.texts.length > 70) S.texts.shift();
  x = Math.max(36, Math.min(W - 36, x));
  y = Math.max(22, Math.min(H - 14, y));
  const life = big ? 1.15 : 0.85;
  S.texts.push({ x, y, text: String(text), color, size, big, life, max: life, vy: big ? -30 : -34, seed: Math.random() * 6 });
}
function spawnParticles(x, y, color, n, opt = {}) {
  const spd = opt.spd ?? 90, life = opt.life ?? 0.45, size = opt.size ?? 2.4, type = opt.type ?? 'dot';
  for (let i = 0; i < n; i++) {
    const a = opt.angle !== undefined ? opt.angle + (Math.random() - 0.5) * (opt.spread ?? Math.PI * 2) : Math.random() * Math.PI * 2;
    const v = spd * (0.35 + Math.random() * 0.9);
    S.parts.push({
      type, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: life * (0.6 + Math.random() * 0.7), max: life,
      color: opt.colors ? opt.colors[randInt(opt.colors.length)] : color,
      size: size * (0.6 + Math.random() * 0.8),
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 10, grav: opt.grav ?? 0,
    });
  }
  if (S.parts.length > 420) S.parts.splice(0, S.parts.length - 420);
}

/* ══════════════════════ 10. 렌더링 ══════════════════════ */
function setupCanvas() {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fitCanvasCss();
}
function fitCanvasCss() {
  const st = el('stage');
  const availW = st.clientWidth, availH = st.clientHeight;
  if (!availW || !availH) return;
  const scale = Math.max(0.4, Math.min(availW / W, availH / H));
  cv.style.width = Math.floor(W * scale) + 'px';
  cv.style.height = Math.floor(H * scale) + 'px';
}

/* 배경(정적) — 한지·딥네이비 누아르 경성 시가지 */
function buildBackground() {
  bg.width = W * 2; bg.height = BF_H * 2;
  const c = bg.getContext('2d');
  c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 0, BF_H);
  g.addColorStop(0, '#060a15'); g.addColorStop(0.4, '#0f1930'); g.addColorStop(1, '#0b1222');
  c.fillStyle = g; c.fillRect(0, 0, W, BF_H);
  // 별
  let seed = 17;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 54; i++) {
    const x = rnd() * W, y = rnd() * 58;
    c.fillStyle = `rgba(241,227,191,${0.12 + rnd() * 0.45})`;
    c.fillRect(x, y, 1.3, 1.3);
  }
  // 달
  const mg = c.createRadialGradient(64, 30, 2, 64, 30, 44);
  mg.addColorStop(0, 'rgba(241,227,191,.3)'); mg.addColorStop(1, 'rgba(241,227,191,0)');
  c.fillStyle = mg; c.beginPath(); c.arc(64, 30, 44, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f1e3bf'; c.beginPath(); c.arc(64, 30, 12, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(15,22,40,.3)'; c.beginPath(); c.arc(59, 27, 10, 0, Math.PI * 2); c.fill();

  // 먼 기와지붕 스카이라인
  const roof = (cx, baseY, w, h, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(cx - w / 2 - 4, baseY);
    c.quadraticCurveTo(cx - w / 2 + 5, baseY - 2, cx - w * 0.28, baseY - h);
    c.lineTo(cx + w * 0.28, baseY - h);
    c.quadraticCurveTo(cx + w / 2 - 5, baseY - 2, cx + w / 2 + 4, baseY);
    c.lineTo(cx + w * 0.4, baseY + 3);
    c.lineTo(cx - w * 0.4, baseY + 3);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(201,162,75,.22)'; c.fillRect(cx - w * 0.28, baseY - h - 1.2, w * 0.56, 2);
  };
  roof(30, 50, 74, 15, '#0a1222');
  roof(104, 51, 86, 19, '#0c1528');
  roof(178, 50, 70, 14, '#0a1222');
  roof(250, 52, 64, 17, '#0c1528');
  // 총독부 실루엣 (오른쪽)
  c.fillStyle = '#0a1120';
  c.fillRect(306, 34, 80, 20);
  c.beginPath(); c.moveTo(300, 34); c.lineTo(346, 20); c.lineTo(392, 34); c.closePath(); c.fill();
  c.beginPath(); c.arc(346, 20, 9, Math.PI, 0); c.fill();
  c.fillRect(343, 6, 6, 8);
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(20,30,52,.9)'; c.fillRect(310 + i * 12, 38, 5, 16); }
  c.fillStyle = 'rgba(242,193,78,.35)'; c.fillRect(345, 11, 2, 3);
  // 지붕 위 창불 점점
  c.fillStyle = 'rgba(255,190,100,.5)';
  c.fillRect(96, 44, 4, 4); c.fillRect(112, 44, 4, 4); c.fillRect(168, 44, 3.5, 3.5); c.fillRect(242, 45, 3.5, 3.5);

  // 땅
  const gg = c.createLinearGradient(0, 52, 0, BF_H);
  gg.addColorStop(0, '#0c1426'); gg.addColorStop(0.55, '#0a1120'); gg.addColorStop(1, '#070c18');
  c.fillStyle = gg; c.fillRect(0, 54, W, BF_H - 54);
  // 바닥 결
  c.strokeStyle = 'rgba(255,255,255,.025)'; c.lineWidth = 1;
  for (let y = 66; y < BF_H; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = 60 + rnd() * (BF_H - 70); c.fillStyle = `rgba(201,162,75,${0.03 + rnd() * 0.05})`; c.fillRect(x, y, 2, 2); }

  // 아래쪽 한옥 담장 실루엣
  const baseY = 228;
  roof(46, baseY, 92, 22, '#0b1324');
  roof(144, baseY, 104, 20, '#0c1528');
  roof(246, baseY, 96, 22, '#0b1324');
  roof(336, baseY, 82, 19, '#0c1528');
  c.fillStyle = '#0a1120'; c.fillRect(0, baseY + 3, W, BF_H - baseY - 3);
  // 담장 창불
  for (const [wx, wy] of [[38, 239], [60, 239], [132, 240], [158, 240], [232, 239], [258, 239], [326, 240]]) {
    c.fillStyle = 'rgba(255,190,105,.45)'; c.fillRect(wx, wy, 7, 5);
    c.fillStyle = 'rgba(20,14,8,.8)'; c.fillRect(wx + 3, wy, 1, 5);
  }
  // 안개 그라데이션 (아래)
  const fg = c.createLinearGradient(0, 150, 0, BF_H);
  fg.addColorStop(0, 'rgba(8,12,24,0)'); fg.addColorStop(1, 'rgba(6,9,18,.55)');
  c.fillStyle = fg; c.fillRect(0, 150, W, BF_H - 150);
}

function drawBattlefield(c) {
  c.drawImage(bg, 0, 0, W, BF_H);
  // 도로
  c.lineJoin = 'round'; c.lineCap = 'round';
  const road = () => {
    c.beginPath();
    c.moveTo(PATH_PTS[0][0], PATH_PTS[0][1]);
    for (let i = 1; i < PATH_PTS.length; i++) c.lineTo(PATH_PTS[i][0], PATH_PTS[i][1]);
  };
  road(); c.strokeStyle = 'rgba(201,162,75,.18)'; c.lineWidth = 35; c.stroke();
  road(); c.strokeStyle = '#1d2438'; c.lineWidth = 30; c.stroke();
  road(); c.strokeStyle = '#252e46'; c.lineWidth = 25; c.stroke();
  c.save(); road(); c.setLineDash([5, 7]); c.strokeStyle = 'rgba(201,162,75,.4)'; c.lineWidth = 1.4; c.stroke(); c.restore();
  road(); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; c.stroke();

  // 가로등
  for (const [lx, ly] of LAMPS) {
    const fl = 0.82 + Math.sin(S.time * 7 + lx * 0.7) * 0.12 + Math.sin(S.time * 13 + ly) * 0.05;
    const lg = c.createRadialGradient(lx, ly - 6, 1, lx, ly - 6, 26);
    lg.addColorStop(0, `rgba(255,180,90,${0.42 * fl})`); lg.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(lx, ly - 6, 26, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#0c1220'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, ly + 12); c.lineTo(lx, ly - 2); c.stroke();
    c.fillStyle = '#ffb45c'; rr(c, lx - 3, ly - 8, 6, 8, 2); c.fill();
    c.fillStyle = 'rgba(255,220,160,.8)'; rr(c, lx - 1.5, ly - 6.5, 3, 4, 1); c.fill();
  }
  drawHome(c);
}

function drawHome(c) {
  const hx = 362, roofY = 184;
  c.fillStyle = '#2a2118'; rr(c, hx - 22, roofY, 44, 50, 3); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(hx - 22, roofY, 44, 5);
  const fl = 0.85 + Math.sin(S.time * 9) * 0.08;
  const dg = c.createLinearGradient(0, roofY + 8, 0, roofY + 40);
  dg.addColorStop(0, `rgba(255,200,105,${0.95 * fl})`); dg.addColorStop(1, `rgba(180,95,30,${0.95 * fl})`);
  c.fillStyle = dg; rr(c, hx - 10, roofY + 10, 20, 30, 2); c.fill();
  c.strokeStyle = 'rgba(20,14,8,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx, roofY + 10); c.lineTo(hx, roofY + 40); c.stroke();
  // 기와지붕
  c.fillStyle = '#101828';
  c.beginPath();
  c.moveTo(hx - 32, roofY + 2);
  c.quadraticCurveTo(hx - 24, roofY - 1, hx - 18, roofY - 14);
  c.lineTo(hx + 18, roofY - 14);
  c.quadraticCurveTo(hx + 24, roofY - 1, hx + 32, roofY + 2);
  c.lineTo(hx + 24, roofY + 5);
  c.lineTo(hx - 24, roofY + 5);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(201,162,75,.55)'; c.fillRect(hx - 18, roofY - 15, 36, 2);
  c.fillStyle = '#c9a24b'; c.beginPath(); c.arc(hx, roofY - 15, 2.2, 0, Math.PI * 2); c.fill();
  // 등롱
  const lg = c.createRadialGradient(hx - 30, roofY + 8, 1, hx - 30, roofY + 8, 20);
  lg.addColorStop(0, 'rgba(255,170,80,.55)'); lg.addColorStop(1, 'rgba(255,170,80,0)');
  c.fillStyle = lg; c.beginPath(); c.arc(hx - 30, roofY + 8, 20, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffb45c'; rr(c, hx - 33, roofY + 4, 6, 8, 2); c.fill();
  // 이름표
  c.font = `700 10px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 3; c.strokeStyle = 'rgba(8,10,18,.9)'; c.strokeText('안가', hx, roofY + 46);
  c.fillStyle = '#f1e3bf'; c.fillText('안가', hx, roofY + 46);
  if (S.homeFlash > 0) {
    c.fillStyle = `rgba(214,69,65,${0.5 * S.homeFlash})`;
    rr(c, hx - 32, roofY - 16, 64, 70, 6); c.fill();
  }
}

/* ── 직업 아이콘(벡터) ── */
function drawJobIcon(c, job, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (job === 'press') {
    // 신문
    c.fillStyle = '#c9b07a'; rr(c, -13, -11, 22, 20, 2); c.fill();
    c.fillStyle = '#f4ead0'; rr(c, -11, -12, 22, 21, 2); c.fill();
    c.fillStyle = '#5c3d06'; c.fillRect(-8.5, -9.5, 10, 4.4); c.fillRect(3.5, -9.5, 5.5, 4.4);
    c.fillStyle = 'rgba(92,61,6,.72)';
    c.fillRect(-8.5, -3, 16, 1.7); c.fillRect(-8.5, 0.4, 16, 1.7); c.fillRect(-8.5, 3.8, 11, 1.7);
    c.fillStyle = '#d9c08a'; c.beginPath(); c.moveTo(11, -12); c.lineTo(11, -6.6); c.lineTo(5.6, -12); c.closePath(); c.fill();
  } else if (job === 'intel') {
    // 폴더 + 돋보기
    c.fillStyle = '#e6fff9';
    c.beginPath(); c.moveTo(-13, -7); c.lineTo(-4.5, -7); c.lineTo(-1.5, -4); c.lineTo(12, -4); c.lineTo(12, 10.5); c.lineTo(-13, 10.5); c.closePath(); c.fill();
    c.fillStyle = 'rgba(10,71,64,.28)'; c.fillRect(-13, -1.6, 25, 2);
    c.strokeStyle = '#0a4740'; c.lineWidth = 2; c.beginPath(); c.arc(2.5, 2.6, 5.2, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(6.4, 6.5); c.lineTo(10.2, 10.4); c.stroke();
  } else if (job === 'shoot') {
    // 조준경
    c.strokeStyle = '#fff2ef'; c.lineWidth = 2.1;
    c.beginPath(); c.arc(0, 0, 9.4, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(0, 0, 3.1, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    c.moveTo(0, -14); c.lineTo(0, -6.4); c.moveTo(0, 6.4); c.lineTo(0, 14);
    c.moveTo(-14, 0); c.lineTo(-6.4, 0); c.moveTo(6.4, 0); c.lineTo(14, 0);
    c.stroke();
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(0, 0, 1.7, 0, Math.PI * 2); c.fill();
  } else {
    // 중절모 + 복면
    c.fillStyle = '#1b1f52';
    c.beginPath(); c.moveTo(-8, 0.5); c.quadraticCurveTo(-7.4, -11, 0, -11); c.quadraticCurveTo(7.4, -11, 8, 0.5); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, 2, 13, 3.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9c4ff'; c.fillRect(-7.6, -3, 15.2, 2);
    c.fillStyle = '#e6e4ff'; rr(c, -8, 6, 16, 5.2, 2.6); c.fill();
    c.fillStyle = '#1b1f52'; c.beginPath(); c.arc(-3.6, 8.6, 1.5, 0, Math.PI * 2); c.arc(3.6, 8.6, 1.5, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

/* ── 적 ── */
function drawEnemies(c) {
  for (const e of S.enemies) {
    if (!e.alive) continue;
    const bob = e.stunT > 0 ? 0 : Math.sin(S.time * 7 + e.seed) * 1.3;
    const ex = e.x, ey = e.y + bob, r = e.r;
    // 뒤광 — 어두운 도로 위에서 실루엣이 또렷하게
    const blg = c.createRadialGradient(ex, ey, 2, ex, ey, r * 1.7);
    blg.addColorStop(0, e.boss ? 'rgba(255,150,120,.26)' : 'rgba(241,227,191,.2)');
    blg.addColorStop(1, 'rgba(241,227,191,0)');
    c.fillStyle = blg; c.beginPath(); c.arc(ex, ey, r * 1.7, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(0,0,0,.4)'; ell(c, e.x, e.y + r * 0.95, r * 0.95, r * 0.36); c.fill();
    if (e.slowT > 0) { c.strokeStyle = 'rgba(120,220,255,.6)'; c.lineWidth = 1.5; ell(c, e.x, e.y + r * 0.95, r * 1.1, r * 0.42); c.stroke(); }
    if (e.boss) {
      const ag = c.createRadialGradient(ex, ey, 4, ex, ey, r * 2.4);
      ag.addColorStop(0, 'rgba(214,69,65,.42)'); ag.addColorStop(1, 'rgba(214,69,65,0)');
      c.fillStyle = ag; c.beginPath(); c.arc(ex, ey, r * 2.4, 0, Math.PI * 2); c.fill();
    }
    c.save(); c.translate(ex, ey);
    const acc = e.accent;
    if (e.type === 'tracker') {
      // 밀정 — 망토 + 중절모
      c.fillStyle = e.color;
      c.beginPath(); c.moveTo(0, -r * 0.2); c.quadraticCurveTo(r * 0.85, r * 0.1, r * 0.68, r * 0.9);
      c.lineTo(-r * 0.68, r * 0.9); c.quadraticCurveTo(-r * 0.85, r * 0.1, 0, -r * 0.2); c.closePath(); c.fill();
      c.fillStyle = '#e2bb92'; c.beginPath(); c.arc(0, -r * 0.42, r * 0.38, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#241c3c'; c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.84, r * 0.2, 0, 0, Math.PI * 2); c.fill();
      rr(c, -r * 0.42, -r * 1.06, r * 0.84, r * 0.46, r * 0.14); c.fill();
      c.fillStyle = acc; c.fillRect(-r * 0.42, -r * 0.76, r * 0.84, r * 0.12);
      c.fillStyle = 'rgba(192,132,252,.95)'; c.beginPath(); c.arc(r * 0.62, r * 0.25, r * 0.16, 0, Math.PI * 2); c.fill();
    } else {
      // 순사 · 헌병 · 거물
      c.fillStyle = e.color; rr(c, -r * 0.72, -r * 0.15, r * 1.44, r * 1.12, r * 0.28); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-r * 0.72, r * 0.36, r * 1.44, 2.4);
      c.fillStyle = acc; c.fillRect(-r * 0.72, r * 0.24, r * 1.44, 2.2);
      c.fillStyle = '#e2bb92'; c.beginPath(); c.arc(0, -r * 0.52, r * 0.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = e.type === 'mp' ? '#3f3320' : e.type === 'boss' ? '#1d1526' : '#232f4c';
      rr(c, -r * 0.6, -r * 1.06, r * 1.2, r * 0.46, r * 0.12); c.fill();
      c.fillStyle = e.type === 'mp' ? '#c0392b' : acc; c.fillRect(-r * 0.6, -r * 0.72, r * 1.2, r * 0.18);
      c.fillStyle = '#0c1018'; rr(c, -r * 0.72, -r * 0.64, r * 1.44, r * 0.16, 2); c.fill();
      if (e.type === 'boss') {
        c.fillStyle = '#f2c14e';
        c.beginPath(); c.arc(-r * 0.62, -r * 0.1, r * 0.16, 0, 6.28); c.arc(r * 0.62, -r * 0.1, r * 0.16, 0, 6.28); c.fill();
        c.strokeStyle = '#f2c14e'; c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.05); c.lineTo(r * 0.55, r * 0.75); c.stroke();
        c.beginPath(); c.arc(0, -r * 1.0, r * 0.14, 0, 6.28); c.fill();
      }
      if (e.type === 'mp') { c.fillStyle = '#c0392b'; c.fillRect(r * 0.4, -r * 0.02, r * 0.34, r * 0.2); }
      if (e.type === 'cop') { c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(-r * 0.34, 0.02 * r + r * 0.06, r * 0.11, 0, 6.28); c.fill(); }
    }
    c.restore();
    if (e.hitT > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(0.5, e.hitT * 3.2)})`; c.beginPath(); c.arc(ex, ey, r * 1.12, 0, Math.PI * 2); c.fill(); }
    // 약점 표식
    if (e.markT > 0) {
      c.save();
      c.translate(e.x, ey - r - 12 + Math.sin(S.time * 14 + e.seed) * 1.5);
      c.rotate(Math.PI / 4);
      c.fillStyle = 'rgba(47,208,189,.4)'; c.fillRect(-4, -4, 8, 8);
      c.strokeStyle = '#2fd0bd'; c.lineWidth = 2; c.strokeRect(-4, -4, 8, 8);
      c.restore();
    }
    // 기절 별
    if (e.stunT > 0) {
      for (let i = 0; i < 3; i++) {
        const a = S.time * 5 + i * 2.094;
        c.fillStyle = '#ffe08a';
        c.beginPath(); c.arc(e.x + Math.cos(a) * 10, ey - r - 12 + Math.sin(a) * 3, 1.9, 0, 6.28); c.fill();
      }
    }
    // 체력 바
    if (e.hp < e.maxHp || e.boss) {
      const bw = e.boss ? 54 : 24, bh = e.boss ? 4.5 : 3;
      const bx = e.x - bw / 2, by = ey - r - (e.boss ? 21 : 14);
      c.fillStyle = 'rgba(4,7,14,.8)'; rr(c, bx - 1, by - 1, bw + 2, bh + 2, 2); c.fill();
      c.fillStyle = e.boss ? '#ff8a3d' : '#ff5d57';
      rr(c, bx, by, Math.max(2, bw * Math.max(0, e.hp / e.maxHp)), bh, 1.4); c.fill();
    }
    if (e.boss) {
      c.font = `700 9.5px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 3; c.strokeStyle = 'rgba(6,8,16,.92)'; c.strokeText(`거물 ${e.name}`, e.x, ey - r - 29);
      c.fillStyle = '#ffd166'; c.fillText(`거물 ${e.name}`, e.x, ey - r - 29);
    }
  }
}

/* ── 탄환/투척물 ── */
function drawBullets(c) {
  for (const b of S.bullets) {
    const p = Math.min(1, b.t / b.dur);
    if (b.type === 'news') {
      const mx = (b.x0 + b.x1) / 2, my = Math.min(b.y0, b.y1) - 54;
      const u = 1 - p;
      const px = u * u * b.x0 + 2 * u * p * mx + p * p * b.x1;
      const py = u * u * b.y0 + 2 * u * p * my + p * p * b.y1;
      c.save(); c.translate(px, py); c.rotate(S.time * 14);
      c.fillStyle = '#f6b83f'; rr(c, -6.5, -5, 13, 10, 1.8); c.fill();
      c.fillStyle = '#5c3d06'; c.fillRect(-4.4, -2.8, 8.8, 1.5); c.fillRect(-4.4, 0.2, 8.8, 1.3);
      c.restore();
    } else if (b.type === 'shot' || b.type === 'tracer') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      const tp = Math.max(0, p - (b.type === 'tracer' ? 0.6 : 0.35));
      const tx = b.x0 + (b.x1 - b.x0) * tp, ty = b.y0 + (b.y1 - b.y0) * tp;
      c.strokeStyle = b.color; c.lineCap = 'round'; c.lineWidth = b.w;
      if (b.type === 'tracer') { c.shadowColor = b.color; c.shadowBlur = 9; }
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke();
      c.shadowBlur = 0;
    } else if (b.type === 'beam') {
      c.strokeStyle = rgba(b.color || '#ffb26b', 0.8 * (1 - p)); c.lineWidth = b.w;
      c.beginPath(); c.moveTo(b.x0, b.y0); c.lineTo(b.x1, b.y1); c.stroke();
    } else if (b.type === 'scan') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      c.save(); c.strokeStyle = rgba(b.color, 0.55); c.lineWidth = 1.4; c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(b.x0, b.y0); c.lineTo(hx, hy); c.stroke(); c.restore();
      c.fillStyle = b.color; c.beginPath(); c.arc(hx, hy, 2.6, 0, Math.PI * 2); c.fill();
    } else if (b.type === 'dart') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      const ang = Math.atan2(b.y1 - b.y0, b.x1 - b.x0);
      c.strokeStyle = rgba(b.color, 0.35); c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(b.x0 + (b.x1 - b.x0) * Math.max(0, p - 0.4), b.y0 + (b.y1 - b.y0) * Math.max(0, p - 0.4));
      c.lineTo(hx, hy); c.stroke();
      c.save(); c.translate(hx, hy); c.rotate(ang + Math.PI / 2 + p * 6);
      c.fillStyle = b.color; c.beginPath(); c.moveTo(0, -6); c.lineTo(3, 4); c.lineTo(0, 2); c.lineTo(-3, 4); c.closePath(); c.fill();
      c.restore();
    }
  }
}

function drawRings(c) {
  for (const r of S.rings) {
    const p = Math.min(1, r.t / r.dur);
    const rad = r.r + (r.toR - r.r) * (1 - Math.pow(1 - p, 2.2));
    c.strokeStyle = rgba(r.color, Math.max(0, 0.85 * (1 - p)));
    c.lineWidth = Math.max(0.5, r.w * (1 - p * 0.6));
    c.beginPath(); c.ellipse(r.x, r.y, rad, rad * (r.ellipseY ?? 1), 0, 0, Math.PI * 2); c.stroke();
  }
}
function drawParts(c) {
  for (const p of S.parts) {
    const a = Math.max(0, Math.min(1, p.life / p.max));
    if (p.type === 'paper') {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = a;
      c.fillStyle = p.color; c.fillRect(-p.size * 1.6, -p.size, p.size * 3.2, p.size * 2);
      c.restore();
    } else if (p.type === 'smoke') {
      c.fillStyle = rgba(p.color, 0.2 * a);
      c.beginPath(); c.arc(p.x, p.y, p.size * (2.2 - a), 0, Math.PI * 2); c.fill();
    } else {
      c.globalAlpha = a; c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }
  }
}
function drawTexts(c) {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const t of S.texts) {
    const p = 1 - t.life / t.max;
    const a = t.life < 0.25 ? t.life / 0.25 : 1;
    const sc = p < 0.18 ? 0.7 + (p / 0.18) * 0.45 : 1.15 - Math.min(0.15, (p - 0.18) * 0.6);
    c.save();
    c.globalAlpha = a;
    c.translate(Math.round(t.x) + Math.sin(t.seed + p * 3) * 1.5, t.y);
    c.scale(sc, sc);
    c.font = `${t.big ? 800 : 600} ${t.size}px ${FONT}`;
    c.lineWidth = t.big ? 3.4 : 2.6;
    c.strokeStyle = 'rgba(6,8,16,.92)';
    c.strokeText(t.text, 0, 0);
    c.fillStyle = t.color;
    c.fillText(t.text, 0, 0);
    c.restore();
  }
}

/* ── 유닛 배지 ── */
function drawUnitDisc(c, u, x, y, r, o = {}) {
  const j = JOB[u.job];
  const star = u.star;
  const aw = u.awakened;
  c.save(); c.translate(x, y);
  if (star >= 4) {
    const ar = r + 9 + Math.sin(S.time * 4 + (u.uid || 0)) * 1.5;
    const ag = c.createRadialGradient(0, 0, r * 0.5, 0, 0, ar + 8);
    ag.addColorStop(0, rgba(star === 5 ? '#ffe27a' : j.color, star === 5 ? 0.5 : 0.35));
    ag.addColorStop(1, rgba(j.color, 0));
    c.fillStyle = ag; c.beginPath(); c.arc(0, 0, ar + 8, 0, Math.PI * 2); c.fill();
    if (star === 5) {
      c.save(); c.rotate(S.time * 0.9);
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.fillStyle = 'rgba(255,226,122,.5)';
        c.beginPath(); c.moveTo(r + 2, -2.2); c.lineTo(r + 11, 0); c.lineTo(r + 2, 2.2); c.closePath(); c.fill();
      }
      c.restore();
    }
  }
  if (o.mergeable && !o.sel) {
    c.strokeStyle = `rgba(255,209,102,${0.25 + 0.45 * (0.5 + 0.5 * Math.sin(S.time * 6))})`;
    c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r + 4.5, 0, Math.PI * 2); c.stroke();
  }
  // 원판
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
  g.addColorStop(0, j.light); g.addColorStop(0.45, j.color); g.addColorStop(1, j.deep);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(8,10,20,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r - 1.2, 0, Math.PI * 2); c.stroke();
  const borderCol = star === 1 ? '#8b93a8' : star === 2 ? '#cfd8e8' : star === 3 ? '#f2c14e' : star === 4 ? '#ff9f43' : '#ffe27a';
  c.strokeStyle = borderCol; c.lineWidth = star >= 4 ? 3 : 2.2;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  if (star === 5) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r - 3.6, 0, Math.PI * 2); c.stroke(); }
  if (star === 4 && aw) { c.strokeStyle = 'rgba(255,226,122,.8)'; c.lineWidth = 1.2; c.setLineDash([3, 3]); c.beginPath(); c.arc(0, 0, r + 3.4, S.time * 1.2, S.time * 1.2 + Math.PI * 2); c.stroke(); c.setLineDash([]); }
  drawJobIcon(c, u.job, 0, 0, (r / 24) * 1.02);
  c.restore();
}

function drawUnit(c, u, cx, cy, o = {}) {
  const pcy = cy - 8;
  let scale = 1;
  if (u.spawnT > 0) scale *= 0.72 + 0.28 * (1 - u.spawnT / 0.35);
  if (u.popT > 0) { const p = 1 - u.popT / 0.45; scale *= 1 + Math.sin(Math.min(1, p) * Math.PI) * 0.3; }
  c.save();
  c.translate(cx, pcy); c.scale(scale, scale); c.translate(-cx, -pcy);
  drawUnitDisc(c, u, cx, pcy, 24, o);
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // 별
  const starStr = '★'.repeat(u.star);
  c.font = `700 ${u.star >= 5 ? 10 : 9.5}px ${FONT}`;
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(6,8,16,.88)';
  const sy = pcy - 33;
  c.strokeText(starStr, cx, sy);
  c.fillStyle = u.star >= 5 ? '#ffe27a' : u.star >= 4 ? '#ffbe5c' : u.star >= 3 ? '#f2c14e' : '#cfd8e8';
  c.fillText(starStr, cx, sy);
  // 이름표
  const nm = unitName(u);
  c.font = `600 9px ${FONT}`;
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(6,8,16,.88)';
  const ny = cy + 33;
  c.strokeText(nm, cx, ny);
  c.fillStyle = u.awakened ? '#ffe27a' : '#efe6cf';
  c.fillText(nm, cx, ny);
  // 각성 휘장
  if (u.awakened) {
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(cx + 20, pcy - 20, 6.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#7a4b06'; c.lineWidth = 1; c.beginPath(); c.arc(cx + 20, pcy - 20, 6.6, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#5c3d06'; c.font = '700 8px sans-serif'; c.fillText('✦', cx + 20, pcy - 19.5);
  }
  // 합성 가능 표시 화살표
  if (o.mergeable && !o.sel) {
    const ax = cx + 24, ay = cy - 44;
    c.fillStyle = `rgba(255,209,102,${0.55 + 0.45 * Math.sin(S.time * 6)})`;
    c.beginPath(); c.moveTo(ax - 4.5, ay + 5); c.lineTo(ax + 4.5, ay + 5); c.lineTo(ax, ay - 3.5); c.closePath(); c.fill();
  }
}

function drawBoard(c) {
  const selIdx = S.selected >= 0 && S.units[S.selected] ? S.selected : -1;
  // 선택 유닛 사거리 열 (전장 위에 표시)
  if (selIdx >= 0) {
    const u = S.units[selIdx];
    const st = statsOf(u);
    const col = JOB[u.job].color;
    const x0 = Math.max(0, u.x - st.reach), x1 = Math.min(W, u.x + st.reach);
    const gr = c.createLinearGradient(0, 8, 0, 248);
    gr.addColorStop(0, rgba(col, 0.02)); gr.addColorStop(0.5, rgba(col, 0.15)); gr.addColorStop(1, rgba(col, 0.02));
    c.fillStyle = gr; c.fillRect(x0, 8, x1 - x0, 240);
    c.save(); c.setLineDash([4, 4]); c.strokeStyle = rgba(col, 0.8); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x0, 8); c.lineTo(x0, 248); c.moveTo(x1, 8); c.lineTo(x1, 248); c.stroke(); c.restore();
    c.font = `700 9px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = 'rgba(6,8,16,.9)';
    const lx = Math.max(40, Math.min(W - 40, u.x));
    c.strokeText(`${JOB[u.job].name} 사거리`, lx, 14);
    c.fillStyle = rgba(col, 0.98); c.fillText(`${JOB[u.job].name} 사거리`, lx, 14);
  }
  // 보드 프레임
  const fg = c.createLinearGradient(0, 252, 0, 596);
  fg.addColorStop(0, 'rgba(15,22,40,.97)'); fg.addColorStop(1, 'rgba(8,12,24,.985)');
  c.fillStyle = fg; rr(c, 4, 252, 382, 344, 14); c.fill();
  c.strokeStyle = 'rgba(201,162,75,.45)'; c.lineWidth = 1.2; rr(c, 4.5, 252.5, 381, 343, 14); c.stroke();
  c.strokeStyle = 'rgba(201,162,75,.12)'; c.lineWidth = 1; rr(c, 8.5, 256.5, 373, 335, 11); c.stroke();

  const mergeable = mergeableSet();
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 6);
  for (let i = 0; i < CELLS; i++) {
    const col = i % BOARD.cols, row = Math.floor(i / BOARD.cols);
    const x = BOARD.x0 + col * BOARD.stepX, y = BOARD.y0 + row * BOARD.stepY;
    c.fillStyle = '#0f182c'; rr(c, x, y, BOARD.cw, BOARD.ch, 11); c.fill();
    const cg = c.createLinearGradient(0, y, 0, y + BOARD.ch);
    cg.addColorStop(0, 'rgba(255,255,255,.055)'); cg.addColorStop(0.3, 'rgba(255,255,255,0)');
    c.fillStyle = cg; rr(c, x, y, BOARD.cw, BOARD.ch, 11); c.fill();
    c.strokeStyle = 'rgba(130,150,200,.16)'; c.lineWidth = 1; rr(c, x + 0.5, y + 0.5, BOARD.cw - 1, BOARD.ch - 1, 11); c.stroke();
    const u = S.units[i];
    if (!u) {
      c.save(); c.setLineDash([3, 4]); c.strokeStyle = 'rgba(130,150,200,.2)'; c.lineWidth = 1;
      rr(c, x + 6, y + 6, BOARD.cw - 12, BOARD.ch - 12, 8); c.stroke(); c.restore();
      c.fillStyle = 'rgba(130,150,200,.22)'; c.font = '500 16px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('+', x + BOARD.cw / 2, y + BOARD.ch / 2);
      continue;
    }
    const isSel = i === selIdx;
    const isDragSrc = S.dragging && S.dragging.moved && S.dragging.cell === i;
    if (isSel && !isDragSrc) {
      c.save(); c.strokeStyle = `rgba(255,236,170,${0.65 + 0.35 * pulse})`; c.lineWidth = 2;
      c.shadowColor = '#ffd166'; c.shadowBlur = 10;
      rr(c, x + 1, y + 1, BOARD.cw - 2, BOARD.ch - 2, 11); c.stroke(); c.restore();
    } else if (mergeable.has(i) && !isDragSrc) {
      c.strokeStyle = `rgba(255,209,102,${0.35 + 0.4 * pulse})`; c.lineWidth = 1.6;
      rr(c, x + 1, y + 1, BOARD.cw - 2, BOARD.ch - 2, 11); c.stroke();
    }
    if (selIdx >= 0 && i !== selIdx && canMerge(selIdx, i)) {
      c.save(); c.strokeStyle = `rgba(160,255,190,${0.55 + 0.45 * pulse})`; c.lineWidth = 2.4;
      c.shadowColor = '#7dffb0'; c.shadowBlur = 12;
      rr(c, x + 1.5, y + 1.5, BOARD.cw - 3, BOARD.ch - 3, 11); c.stroke(); c.restore();
      c.fillStyle = 'rgba(160,255,190,.95)';
      c.beginPath(); c.moveTo(x + BOARD.cw - 15, y + 19); c.lineTo(x + BOARD.cw - 7, y + 19); c.lineTo(x + BOARD.cw - 11, y + 10.5); c.closePath(); c.fill();
    }
    if (S.dragging && S.dragging.moved && S.dragCell === i && i !== S.dragging.cell) {
      const ok = canMerge(S.dragging.cell, i);
      c.save(); c.strokeStyle = ok ? '#9dffb8' : 'rgba(255,120,120,.85)'; c.lineWidth = 2.6;
      c.shadowColor = ok ? '#7dffb0' : '#ff6b6b'; c.shadowBlur = 12;
      rr(c, x + 1.5, y + 1.5, BOARD.cw - 3, BOARD.ch - 3, 11); c.stroke(); c.restore();
    }
    if (isDragSrc) c.globalAlpha = 0.32;
    drawUnit(c, u, x + BOARD.cw / 2, y + BOARD.ch / 2, { mergeable: mergeable.has(i), sel: isSel });
    c.globalAlpha = 1;
  }
}

function drawDragGhost(c) {
  if (!(S.dragging && S.dragging.moved)) return;
  const u = S.units[S.dragging.cell];
  if (!u) return;
  const gx = S.dragging.x, gy = S.dragging.y - 34;
  c.save(); c.globalAlpha = 0.5; c.fillStyle = rgba(JOB[u.job].color, 0.5);
  c.beginPath(); c.arc(gx, gy + 38, 26, 0, Math.PI * 2); c.fill();
  c.restore();
  c.save();
  c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
  drawUnitDisc(c, u, gx, gy, 27, {});
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 10px ${FONT}`; c.lineWidth = 2.6; c.strokeStyle = 'rgba(6,8,16,.9)';
  c.strokeText('★'.repeat(u.star), gx, gy - 36);
  c.fillStyle = '#ffd166'; c.fillText('★'.repeat(u.star), gx, gy - 36);
  const nm = unitName(u);
  c.font = `700 10px ${FONT}`;
  c.strokeText(nm, gx, gy + 38 + 12);
  c.fillStyle = u.awakened ? '#ffe27a' : '#efe6cf';
  c.fillText(nm, gx, gy + 38 + 12);
}

function drawHeadline(c) {
  const h = S.headline;
  if (!h) return;
  const e2 = h.max - h.t;
  const a = Math.min(1, e2 / 0.18) * Math.min(1, h.t / 0.35);
  const slide = (1 - Math.min(1, e2 / 0.25)) * -26;
  c.save();
  c.globalAlpha = a;
  c.translate(slide, 0);
  c.translate(W / 2, 116);
  c.rotate(-0.035);
  c.fillStyle = 'rgba(241,227,191,.97)'; rr(c, -168, -46, 336, 92, 4); c.fill();
  c.strokeStyle = 'rgba(20,16,8,.85)'; c.lineWidth = 2; rr(c, -168, -46, 336, 92, 4); c.stroke();
  c.strokeStyle = 'rgba(20,16,8,.35)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-158, 16); c.lineTo(158, 16); c.moveTo(-158, -30); c.lineTo(158, -30); c.stroke();
  c.fillStyle = '#7a1f1a'; c.font = `900 24px ${SERIF}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(h.kicker, -156, -9);
  c.fillStyle = '#1c140c'; c.font = `900 19px ${SERIF}`;
  c.fillText(h.title, -90, -8);
  c.fillStyle = '#3a2c1c'; c.font = `600 10.5px ${FONT}`; c.textAlign = 'center';
  c.fillText(h.sub, 0, 32);
  c.restore();
}

function render() {
  const c = ctx;
  c.clearRect(0, 0, W, H);
  c.save();
  if (S.shake > 0) c.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  drawBattlefield(c);
  drawEnemies(c);
  drawBullets(c);
  drawBoard(c);
  drawRings(c);
  drawParts(c);
  drawTexts(c);
  drawDragGhost(c);
  c.restore();
  if (S.flash > 0) {
    c.fillStyle = `rgba(255,232,190,${Math.min(0.5, S.flash * 0.45)})`;
    c.fillRect(0, 0, W, H);
  }
  drawHeadline(c);
}

let rafLast = 0;
function loop(ts) {
  const now = ts / 1000;
  const raw = rafLast ? Math.min(0.05, Math.max(0.001, now - rafLast)) : 0.016;
  rafLast = now;
  update(raw);
  render();
  requestAnimationFrame(loop);
}

/* ══════════════════════ 11. 포인터 · 키보드 ══════════════════════ */
function canvasPos(ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
function onPointerDown(ev) {
  sfx.unlock();
  if (S.phase !== 'playing') return;
  ev.preventDefault();
  const p = canvasPos(ev);
  const cell = cellAt(p.x, p.y);
  if (cell < 0 || !S.units[cell]) { S.selected = -1; S.dragging = null; S.dragCell = -1; return; }
  try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
  S.dragging = { id: ev.pointerId, cell, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false };
  S.dragCell = cell;
}
function onPointerMove(ev) {
  const d = S.dragging;
  if (!d || ev.pointerId !== d.id) return;
  ev.preventDefault();
  const p = canvasPos(ev);
  d.x = p.x; d.y = p.y;
  if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 12) { d.moved = true; S.selected = d.cell; }
  if (d.moved) S.dragCell = cellAt(p.x, p.y);
}
function onPointerUp(ev) {
  const d = S.dragging;
  if (!d || ev.pointerId !== d.id) return;
  ev.preventDefault();
  const p = canvasPos(ev);
  S.dragging = null;
  const cell = cellAt(p.x, p.y);
  if (d.moved) {
    S.dragCell = -1;
    if (cell >= 0 && cell !== d.cell && canMerge(d.cell, cell)) doMerge(d.cell, cell);
    else S.selected = -1;
    return;
  }
  // 탭-투-머지
  if (S.selected === -1) { S.selected = d.cell; sfx.click(); }
  else if (S.selected === d.cell) { S.selected = -1; }
  else if (canMerge(S.selected, d.cell)) { doMerge(S.selected, d.cell); }
  else { S.selected = S.units[d.cell] ? d.cell : -1; }
  S.dragCell = -1;
}
function onPointerCancel(ev) {
  if (S.dragging && ev.pointerId === S.dragging.id) { S.dragging = null; S.dragCell = -1; }
}
function onKey(e) {
  if (e.key === 'Escape') {
    if (el('ov-codex').classList.contains('show')) closeModal('ov-codex');
    else if (el('ov-help').classList.contains('show')) closeModal('ov-help');
    else if (S.phase === 'playing' || S.phase === 'pause') togglePause();
  } else if (e.key === 'm' || e.key === 'M') {
    toggleMute();
  } else if (e.key === 'f' || e.key === 'F') {
    if (S.phase === 'playing') S.speed = S.speed === 1 ? 2 : 1;
  }
}

function bindEvents() {
  el('btn-speed').addEventListener('click', () => { sfx.unlock(); sfx.click(); S.speed = S.speed === 1 ? 2 : 1; });
  el('btn-mute').addEventListener('click', () => { sfx.unlock(); toggleMute(); sfx.click(); });
  el('btn-pause').addEventListener('click', () => { sfx.unlock(); togglePause(); });
  el('btn-codex').addEventListener('click', openCodex);
  el('btn-recruit').addEventListener('click', () => { sfx.unlock(); recruit(); });
  el('btn-tidy').addEventListener('click', () => { sfx.unlock(); tidy(); });
  el('btn-skill').addEventListener('click', () => { sfx.unlock(); useSkill(); });
  el('btn-start').addEventListener('click', () => { sfx.unlock(); sfx.click(); startGame(save.cleared[2] ? 1 : unlockedChapter()); });
  el('btn-title-codex').addEventListener('click', openCodex);
  el('btn-title-help').addEventListener('click', () => { sfx.unlock(); sfx.click(); openModal('ov-help'); });
  el('btn-brief-skip').addEventListener('click', () => { sfx.unlock(); sfx.click(); beginFromBrief(); });
  el('btn-brief-go').addEventListener('click', () => { sfx.unlock(); sfx.click(); beginFromBrief(); });
  el('btn-cut-go').addEventListener('click', () => { sfx.unlock(); sfx.click(); onCutContinue(); });
  el('btn-resume').addEventListener('click', () => { sfx.unlock(); sfx.click(); togglePause(); });
  el('btn-pause-codex').addEventListener('click', openCodex);
  el('btn-retry').addEventListener('click', () => { sfx.unlock(); sfx.click(); startGame(S.chapter); });
  el('btn-pause-title').addEventListener('click', () => { sfx.unlock(); sfx.click(); gotoTitle(); });
  el('btn-result-retry').addEventListener('click', () => { sfx.unlock(); sfx.click(); startGame(S.retryChapter || S.chapter); });
  el('btn-result-title').addEventListener('click', () => { sfx.unlock(); sfx.click(); gotoTitle(); });
  el('btn-codex-close').addEventListener('click', () => { sfx.click(); closeModal('ov-codex'); });
  el('btn-help-close').addEventListener('click', () => { sfx.click(); closeModal('ov-help'); });
  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerup', onPointerUp);
  cv.addEventListener('pointercancel', onPointerCancel);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => { fitCanvasCss(); });
  window.addEventListener('orientationchange', () => setTimeout(fitCanvasCss, 80));
}

/* ══════════════════════ 12. 초기화 · QA 훅 ══════════════════════ */
function init() {
  buildSynergyChips();
  setupCanvas();
  buildBackground();
  bindEvents();
  sfx.setMuted(!!save.muted);
  resetRun();
  S.chapter = 1; S.wave = 1; S.phase = 'title';
  renderTitle();
  setMainOverlay('ov-title');
  syncHud();
  requestAnimationFrame(() => { fitCanvasCss(); requestAnimationFrame(loop); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitCanvasCss()).catch(() => {});
}

window.DongnipMerge = {
  getState() {
    return {
      phase: S.phase, chapter: S.chapter, wave: S.wave, waveInChapter: S.waveInChapter, waveState: S.waveState,
      hp: S.hp, maxHp: S.maxHp, gold: S.gold, score: S.score, kills: S.kills, recruits: S.recruits, skill: Math.floor(S.skill),
      recruitCost: recruitCost(),
      units: S.units.map((u, i) => (u ? { cell: i, job: u.job, star: u.star, awakened: u.awakened, name: unitName(u) } : null)).filter(Boolean),
      enemies: S.enemies.filter((e) => e.alive).length,
      boss: S.boss ? { name: S.boss.name, hp: Math.ceil(S.boss.hp), maxHp: S.boss.maxHp } : null,
      synergy: { ...S.syn.active, all: S.syn.all, count: { ...S.syn.count } },
      cards: S.cards.map((c) => c.id), cardOpen: S.phase === 'card',
      mergePairs: mergePairCount(),
      save: { bestScore: save.bestScore, cleared: save.cleared.slice(), codex: Object.keys(save.codex).length, maxChapter: save.maxChapter || 1 },
      speed: S.speed, muted: sfx.muted, mods: { ...S.mods },
      selected: S.selected,
    };
  },
  start(chapter = 1, autoBegin = true) { startGame(chapter); if (autoBegin) beginFromBrief(); return this.getState(); },
  recruit, tidy, merge: doMerge, pickCard, useSkill, continueCut: onCutContinue, useTidy: tidy,
  debug: {
    addGold(n) { addGold(n); },
    setGold(n) { S.gold = n; },
    setHp(n) { S.hp = Math.max(1, Math.min(S.maxHp, n)); },
    hurtHome(n) { S.hp = Math.max(0, S.hp - n); S.homeFlash = 1; if (S.hp <= 0) defeat(); },
    fillSkill() { S.skill = 100; },
    grant(job, star = 1, awakened = undefined, cell = undefined) {
      const idx = cell !== undefined ? cell : S.units.findIndex((u) => !u);
      if (idx < 0 || idx >= CELLS) return -1;
      const u = makeUnit(job, star, idx, awakened === undefined ? {} : { awakened: !!awakened });
      S.units[idx] = u; unlockCodex(job, star); recomputeSyn(true); syncHud();
      return idx;
    },
    jumpToBoss() {
      S.timers = []; S.enemies = []; S.timeline = []; S.spawnIdx = 0; S.waveState = 'idle'; S.boss = null; S.bossDefeated = false; S.bossRespawn = null;
      S.waveInChapter = 4; beginWave(4); syncHud();
    },
    damageBoss(n) { if (S.boss) hitEnemy(S.boss, n, { color: '#ffe27a' }); },
    killBoss() { if (S.boss) hitEnemy(S.boss, S.boss.hp + 99999, { color: '#ffe27a' }); },
    killAllEnemies() { for (const e of S.enemies.slice()) if (e.alive) hitEnemy(e, e.hp + 99999, {}); },
    clearWaveNow() {
      for (const e of S.enemies) e.alive = false;
      S.enemies = []; S.spawnIdx = S.timeline.length;
    },
    setSpeed(v) { S.speed = v === 2 ? 2 : 1; },
    resetSave() { save = defaultSave(); persistSave(); renderTitle(); },
  },
};

init();
