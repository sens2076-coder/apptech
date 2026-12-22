// 독립군 머지 v2: 영웅전 — 1905~1945 겨레의 머지 디펜스
// 순수 HTML5 Canvas + DOM + Web Audio. 외부 라이브러리 0.
import { Sfx } from './audio.js?v=12';
import {
  ROLES, ROLE_KEYS, HEROES, HERO_LIST, HEROES_BY_ROLE, GRADE_TITLES, GRADE_NAMES,
  drawHeroArt, drawGradeAvatar, drawTaegeuk, drawTaegeukgi,
} from './heroes.js?v=12';
import { initAds, trackEvent, rewardsHidden } from './ads.js?v=12';

const SHARE_URL = 'https://sens2076-coder.github.io/apptech/dongnip-merge/';
const TOTAL_CODEX = ROLE_KEYS.length * 3 + HERO_LIST.length;

const sfx = new Sfx();

/* ══════════════════════ 1. 상수 · 경로 · 보드 ══════════════════════ */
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

/* ══════════════════════ 2. 역할 · 등급 · 영웅 데이터 ══════════════════════ */
const ROLE_BASE = {
  warrior: { dmg: 13, interval: 0.95, reach: 78, crit: 0.08, cleave: 1 },
  archer: { dmg: 17, interval: 1.05, reach: 132, crit: 0.12, bossMul: 1.35 },
  control: { dmg: 8, interval: 0.95, reach: 122, crit: 0.06, slow: 0.30, slowDur: 1.5, bindEvery: 4, bindDur: 0.75 },
  mage: { dmg: 13, interval: 1.25, reach: 112, crit: 0.06, aoe: 44 },
  summon: { dmg: 8, interval: 1.0, reach: 104, crit: 0.06, gold: 3, goldInt: 3.8, pet: 0.45 },
};
const SYN_DESC = {
  warrior: '전사 공격력 +25%',
  archer: '궁수 사거리 +15 · 보스 피해 +20%',
  control: '제어 지속시간 +30%',
  mage: '마법 공격력 +25% · 범위 +12',
  summon: '소환수 강화 · 모금 +25%',
};
const SYN_ALL_DESC = '대한독립군 결성 — 전체 공속 +20% · 필살기 충전 +30%';

const ENEMY = {
  cop: { name: '순사', hp: 26, speed: 50, dmg: 2, gold: 4, score: 10, r: 12.5, color: '#4a5d86', accent: '#c9a24b' },
  mp: { name: '헌병', hp: 74, speed: 35, dmg: 4, gold: 7, score: 20, r: 15.5, color: '#6b5a3c', accent: '#c0392b' },
  tracker: { name: '밀정', hp: 42, speed: 68, dmg: 3, gold: 6, score: 15, r: 13.5, color: '#4b3f70', accent: '#c084fc' },
  soldier: { name: '일본군 보병', hp: 122, speed: 33, dmg: 4, gold: 9, score: 24, r: 15, color: '#55613f', accent: '#d0453e' },
  officer: { name: '일본군 장교', hp: 215, speed: 29, dmg: 6, gold: 13, score: 40, r: 17.5, color: '#3c4a3a', accent: '#e6b94a' },
};

/* 0장 프롤로그 (1905~1910) */
const PROLOGUE = [
  { year: '1905', tag: '을사늑약', title: '외교권을 빼앗기다',
    text: '일본의 강요로 을사늑약이 체결되었다. 대한제국은 스스로 외교의 문을 닫아야 했고, 겨레의 분노가 전국으로 번졌다.' },
  { year: '1909', tag: '하얼빈 의거', title: '안중근의 한 발',
    text: '10월 26일 하얼빈역. 안중근이 이토 히로부미를 저격했다. 한 발의 총성이 온 겨레의 가슴에 불을 지폈다.' },
  { year: '1910', tag: '경술국치', title: '한일병합, 35년의 겨울',
    text: '8월 22일 병합조약이 강제 체결되었다. 나라는 잃었지만, 의병과 지하 조직의 싸움은 그날부터 다시 시작되었다.' },
];
const PROLOGUE_YEARS = ['1905', '1910', '1919', '1920', '1932', '1940', '1945'];

/* 1905~1945 연표 */
const TIMELINE = [
  { year: '1905', label: '을사늑약', ch: 0 },
  { year: '1909', label: '하얼빈 의거', ch: 0 },
  { year: '1910', label: '경술국치', ch: 0 },
  { year: '1911', label: '105인 사건', ch: 1 },
  { year: '1919', label: '3·1운동', ch: 1 },
  { year: '1919', label: '임시정부 수립', ch: 1 },
  { year: '1920', label: '봉오동 전투', ch: 2 },
  { year: '1920', label: '청산리 대첩', ch: 2 },
  { year: '1923', label: '종로경찰서 의거', ch: 2 },
  { year: '1932', label: '윤봉길 의거', ch: 3 },
  { year: '1932', label: '남자현 혈서', ch: 3 },
  { year: '1933', label: '대전자령 전투', ch: 3 },
  { year: '1936', label: '손기정 베를린', ch: 3 },
  { year: '1940', label: '한국광복군 창설', ch: 4 },
  { year: '1941', label: '대일 선전포고', ch: 4 },
  { year: '1942', label: '조선어학회 사건', ch: 4 },
  { year: '1945', label: '광복', ch: 4 },
];

/* 4장 보스 스펙 */
const BOSS_DEFS = {
  ch1: {
    id: 'ch1', name: '헌병경찰 진압대장', short: '진압대장', hp: 1250, speed: 24, dmg: 10, gold: 70,
    alertTitle: '보스 출현! — 헌병경찰 진압대장', alertSub: '1910년대 지하 조직을 짓밟으러 온 경성 헌병경찰의 우두머리',
    headline: '헌병경찰 진압대장 격퇴!', sub: '경성 지하 조직, 첫 승리를 거두다',
    history: { year: '1919', title: '3·1운동과 대한민국 임시정부', text: '1919년 3월 1일 전국에 만세의 함성이 울렸고, 4월 상하이에 대한민국 임시정부가 수립되었다.' },
  },
  bongo: {
    id: 'bongo', name: '월강추격대장', short: '월강추격대장', hp: 3400, speed: 26, dmg: 10, gold: 80,
    alertTitle: '보스 출현! — 봉오동 전투 (1920.6)', alertSub: '일본군 월강추격대가 독립군을 추격해 온다',
    headline: '봉오동 전투 대승!', sub: '1920.6.7 — 홍범도 대한독립군, 월강추격대를 격파',
    history: { year: '1920.6', title: '봉오동 전투', text: '홍범도 대한독립군이 봉오동 골짜기로 일본군 월강추격대를 끌어들여 큰 승리를 거두었다.' },
  },
  cheongsanri: {
    id: 'cheongsanri', name: '청산리 추격대장', short: '청산리 추격대장', hp: 5000, speed: 26, dmg: 11, gold: 95,
    alertTitle: '보스 출현! — 청산리 대첩 (1920.10)', alertSub: '간도 벌판, 일본군 대부대가 밀려온다',
    headline: '청산리 대첩!', sub: '1920.10 — 김좌진 북로군정서, 간도 벌판을 지켜내다',
    history: { year: '1920.10', title: '청산리 대첩', text: '김좌진의 북로군정서와 홍범도의 대한독립군이 청산리 일대에서 일본군을 연일 격파했다.' },
  },
  daejeon: {
    id: 'daejeon', name: '대전자령 수색대장', short: '대전자령 수색대장', hp: 9800, speed: 26, dmg: 12, gold: 110,
    alertTitle: '보스 출현! — 대전자령 전투 (1933)', alertSub: '눈보라 자욱한 대전자령, 한국독립군의 매복이 시작된다',
    headline: '대전자령 전투 대승!', sub: '1933.7 — 한국독립군, 한·중 연합 작전으로 일본군 격파',
    history: { year: '1933', title: '대전자령 전투 · 한중 연합', text: '지청천의 한국독립군이 중국 의용군과 연합해 대전자령에서 일본군 수색대를 크게 무찔렀다.' },
  },
  kanto: {
    id: 'kanto', name: '관동군 총사령관', short: '관동군 총사령관', hp: 15500, speed: 26, dmg: 12, gold: 130,
    alertTitle: '보스 출현! — 관동군 총공세', alertSub: '만주 벌판, 관동군의 총공세가 시작된다',
    headline: '관동군 총공세 격퇴!', sub: '광복군과 독립군, 남은 힘을 모아 맞선다',
    history: { year: '1941', title: '대일 선전포고 · 한국광복군', text: '1940년 충칭에서 한국광복군이 창설되었고, 1941년 12월 9일 임시정부는 일본에 선전포고를 했다.' },
  },
  final: {
    id: 'final', name: '조선총독', short: '조선총독', hp: 26000, speed: 23, dmg: 14, gold: 200, final: true,
    alertTitle: '최종 보스 출현! — 총독부 최후 결전', alertSub: '1945 — 총독부와 관동군의 마지막 총공세를 꺾어라',
    headline: '1945.8.15 광복!', sub: '35년의 겨울이 끝나고, 마침내 봄이 왔다',
    history: { year: '1945.8.15', title: '광복', text: '1945년 8월 15일, 일본의 무조건 항복으로 35년 일제강점기가 끝나고 광복을 맞았다.' },
  },
};

const CHAPTERS = [
  {
    num: 1, era: '1910년대', title: '지하 조직화', full: '1910년대 · 지하 조직화', org: '지하 결사',
    years: '1910 — 1919', hpMul: 1.0, goldMul: 1.0,
    briefing: [
      ['해설', '1910년 경술국치. 나라는 잃었지만 겨레의 불씨는 지하에서 타오른다.'],
      ['해설', '1911년 105인 사건 — 신민회의 지도자들이 헌병대에 끌려갔다.'],
      ['해설', '1919년 3월 1일, 전국에 독립 만세의 함성이 퍼졌고 상하이에 임시정부가 섰다.'],
      ['지령', '"경성 헌병경찰의 진압대장을 꺾어라. 조직을 지키는 것이 첫 거사다."'],
    ],
    events: [
      { year: '1911', name: '105인 사건', text: '신민회와 애국계몽 운동가들이 대거 체포되었다.' },
      { year: '1919', name: '3·1운동', text: '3월 1일, 전국에 독립 만세의 함성이 퍼졌다.' },
      { year: '1919', name: '임시정부 수립', text: '4월, 상하이에 대한민국 임시정부가 수립되었다.' },
    ],
    waves: [
      { title: '105인 사건', year: '1911', hint: '105인 사건 — 헌병 수색대가 신민회를 뒤진다',
        spawns: [['cop', 6, 0.85], ['tracker', 2, 1.0]] },
      { title: '3·1운동', year: '1919', hint: '3·1운동 — 만세 시위를 진압하는 순사대',
        spawns: [['cop', 8, 0.7], ['mp', 2, 1.3]] },
      { title: '임시정부 수립', year: '1919', hint: '임시정부 수립 — 밀정과 헌병이 뒤엉킨다',
        spawns: [['tracker', 5, 0.8], ['mp', 3, 1.2], ['cop', 6, 0.6]] },
      { title: '헌병경찰 진압대', year: '1919', hint: '보스 출현', bossWave: true, boss: 'ch1',
        spawns: [['mp', 4, 1.3], ['cop', 5, 0.9]] },
    ],
    clear: [
      ['해설', '호외가 종로 거리에 뿌려졌다. "헌병경찰 진압대장, 지하 조직의 손에 격퇴!"'],
      ['지령', '"조직은 살아남았다. 이제 만주 벌판으로 — 무장투쟁의 시대다."'],
    ],
    nextHint: '만주 무장투쟁 & 의열단',
  },
  {
    num: 2, era: '1920년대', title: '만주 무장투쟁', full: '1920년대 · 만주 무장투쟁 & 의열단', org: '의열단·대한독립군',
    years: '1920 — 1923', hpMul: 1.75, goldMul: 1.15,
    briefing: [
      ['해설', '1920년대, 만주 벌판과 경성 시가. 총을 든 독립군과 의열단이 함께 일어섰다.'],
      ['해설', '1923년 1월 — 김상옥이 종로경찰서에 폭탄을 던지고 시내에서 총격전을 벌였다.'],
      ['해설', '1920년 6월 봉오동, 10월 청산리 — 독립군은 잇달아 일본군을 무찔렀다.'],
      ['지령', '"이번엔 전투다. 큰 웨이브를 막아내고 지휘관을 꺾어라!"'],
    ],
    events: [
      { year: '1920.6', name: '봉오동 전투', text: '홍범도 대한독립군이 월강추격대를 격파했다.' },
      { year: '1920.10', name: '청산리 대첩', text: '김좌진 북로군정서가 간도에서 일본군을 무찔렀다.' },
      { year: '1923', name: '김상옥 의거', text: '종로경찰서 폭탄 의거와 시가 총격전, 의열단의 불꽃.' },
    ],
    waves: [
      { title: '김상옥 종로경찰서 의거', year: '1923', hint: '종로경찰서 의거 — 김상옥, 폭탄을 들고 들어가다',
        spawns: [['cop', 8, 0.6], ['tracker', 4, 0.8], ['mp', 2, 1.3]] },
      { title: '의열단 무장투쟁', year: '1923', hint: '만주 벌판 — 의열단의 무장전선이 열린다',
        spawns: [['soldier', 4, 1.1], ['tracker', 5, 0.7], ['mp', 3, 1.1]] },
      { title: '봉오동 전투', year: '1920.6', hint: '보스 출현', bossWave: true, boss: 'bongo',
        spawns: [['soldier', 6, 0.9], ['mp', 3, 1.2]] },
      { title: '청산리 대첩', year: '1920.10', hint: '보스 출현', bossWave: true, boss: 'cheongsanri',
        spawns: [['soldier', 8, 0.8], ['officer', 2, 1.4]] },
    ],
    clear: [
      ['해설', '"호외! 청산리 대첩 — 간도 벌판에서 일본군 대부대가 무너졌다!"'],
      ['지령', '"총성은 아직 멀리 있다. 1930년대, 의거와 연합의 시대가 온다."'],
    ],
    nextHint: '의거와 한·중 연합',
  },
  {
    num: 3, era: '1930년대', title: '의거와 연합', full: '1930년대 · 의거 & 한·중 연합군', org: '한인애국단·한국독립군',
    years: '1932 — 1936', hpMul: 2.9, goldMul: 1.3,
    briefing: [
      ['해설', '1930년대. 의열단의 폭탄이 상하이와 도쿄를 흔들고, 만주에서는 한·중 연합군이 싸운다.'],
      ['해설', '1932년 4월 29일 — 윤봉길이 상하이 훙커우 공원에 도시락 폭탄을 던졌다.'],
      ['해설', '남자현은 피로 혈서를 썼고, 1936년 베를린에서는 손기정이 마라톤 금메달을 차지했다.'],
      ['지령', '"한·중 연합군의 매복이 기다린다. 대전자령에서 수색대를 끝장내라!"'],
    ],
    events: [
      { year: '1932', name: '윤봉길 의거', text: '상하이 훙커우 공원에서 도시락 폭탄 의거를 벌였다.' },
      { year: '1932', name: '남자현 혈서', text: '피로 쓴 혈서로 항일 의지를 호소했다.' },
      { year: '1933', name: '대전자령 전투', text: '한국독립군이 중국 의용군과 연합해 큰 승리를 거두었다.' },
      { year: '1936', name: '손기정 베를린 금메달', text: '베를린 올림픽 마라톤에서 금메달을 차지했다.' },
    ],
    waves: [
      { title: '윤봉길 의거', year: '1932', hint: '윤봉길 의거 — 훙커우 공원의 폭탄 소리',
        spawns: [['cop', 10, 0.5], ['tracker', 6, 0.7], ['officer', 1, 1.0]] },
      { title: '남자현의 혈서', year: '1932', hint: '남자현 혈서 — 한중 연합의 봉화가 오른다',
        spawns: [['soldier', 6, 0.9], ['mp', 4, 1.0]] },
      { title: '베를린의 질주', year: '1936', hint: '손기정 베를린 — 세계가 조선의 질주를 본다',
        spawns: [['tracker', 8, 0.55], ['soldier', 5, 0.9]] },
      { title: '대전자령 전투', year: '1933', hint: '보스 출현', bossWave: true, boss: 'daejeon',
        spawns: [['soldier', 8, 0.75], ['officer', 2, 1.2]] },
    ],
    clear: [
      ['해설', '"호외! 대전자령 전투 대승 — 한국독립군, 한·중 연합으로 일본군 수색대를 격파!"'],
      ['지령', '"이제 남은 것은 광복군. 1940년대, 국내 진공의 때가 왔다."'],
    ],
    nextHint: '광복군 & 국내 진공',
  },
  {
    num: 4, era: '1940년대', title: '광복군 진공', full: '1940년대 · 광복군 & 국내 진공', org: '한국광복군',
    years: '1940 — 1945', hpMul: 4.3, goldMul: 1.45,
    briefing: [
      ['해설', '1940년 충칭. 한국광복군이 창설되어 창설식의 깃발이 펄럭인다.'],
      ['해설', '1941년 12월 9일, 임시정부는 일본에 선전포고했다. 1942년 조선어학회 사건으로 민족혼은 다시 시험대에 올랐다.'],
      ['해설', '1945년 — 총독부와 관동군이 마지막 총공세를 퍼붓는다.'],
      ['지령', '"모든 필살기를 쏟아라. 광복은 바로 저 앞에 있다!"'],
    ],
    events: [
      { year: '1940', name: '한국광복군 창설', text: '충칭에서 한국광복군이 창설되었다.' },
      { year: '1941', name: '대일 선전포고', text: '12월 9일, 임시정부가 일본에 선전포고했다.' },
      { year: '1942', name: '조선어학회 사건', text: '우리말 큰사전을 만들던 학자들이 탄압받았다.' },
      { year: '1945.8.15', name: '광복', text: '35년 일제강점기가 끝나고 광복을 맞았다.' },
    ],
    waves: [
      { title: '한국광복군 창설', year: '1940', hint: '한국광복군 창설 — 충칭의 깃발이 오른다',
        spawns: [['mp', 6, 0.8], ['soldier', 6, 0.8]] },
      { title: '대일 선전포고', year: '1941', hint: '대일 선전포고 — 광복군 출동, 국내 진공',
        spawns: [['officer', 3, 1.1], ['soldier', 8, 0.7], ['tracker', 5, 0.6]] },
      { title: '관동군 총공세', year: '1945', hint: '보스 출현', bossWave: true, boss: 'kanto',
        spawns: [['soldier', 8, 0.7], ['officer', 2, 1.2]] },
      { title: '총독부 최후 결전', year: '1945.8.15', hint: '최종 보스 출현', bossWave: true, boss: 'final',
        spawns: [['mp', 5, 1.0], ['soldier', 6, 0.8]] },
    ],
    clear: [
      ['해설', '"호외! 1945년 8월 15일 — 광복! 35년의 겨울이 끝났다."'],
      ['해설', '거리의 사람들이 태극기를 흔들었다. 겨레의 35년이 마침내 빛을 보았다.'],
    ],
    nextHint: '',
  },
];
function getChapter(n) { return CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, n - 1))]; }
function getWaveDef(ch, w) { return getChapter(ch).waves[Math.max(0, Math.min(3, w - 1))]; }
function getBossDef(id) { return BOSS_DEFS[id]; }

/* 작전 지령 카드 */
const CARDS = [
  { id: 'chongpo', ico: '🔫', name: '총포 확보', desc: '전체 공격력 +18%',
    apply() { S.mods.atk *= 1.18; } },
  { id: 'seonjeon', ico: '📣', name: '선전 포고', desc: '전체 공격속도 +15%',
    apply() { S.mods.aspd *= 1.15; } },
  { id: 'gyeongbi', ico: '🧭', name: '야간 경계', desc: '전체 사거리 +14',
    apply() { S.mods.reach += 14; } },
  { id: 'jageum', ico: '💰', name: '비밀 자금', desc: '즉시 군자금 +90 · 영입 비용 -10%',
    apply() { addGold(90); S.mods.recDiscount = Math.min(0.6, S.mods.recDiscount + 0.10); } },
  { id: 'halin', ico: '🏷️', name: '영입 할인', desc: '영입 비용 -20%',
    apply() { S.mods.recDiscount = Math.min(0.7, S.mods.recDiscount + 0.20); } },
  { id: 'yeondae', ico: '🤝', name: '동지의 연대', desc: '합성 시 같은 역할 유지 확률 +15%p (기본 70%)',
    apply() { S.mods.sameRole = Math.min(0.25, S.mods.sameRole + 0.15); } },
  { id: 'hoewoe', ico: '📰', name: '호외 대량 인쇄', desc: '보유 영웅 필살기 게이지 +25% · 군자금 +30',
    apply() { addGold(30); for (const u of S.units) if (u && u.grade === 4) u.ult = Math.min(100, u.ult + 25); } },
  { id: 'pihui', ico: '⚡', name: '비책 결의', desc: '필살기 충전 속도 +25%',
    apply() { S.mods.ultCharge += 0.25; } },
  { id: 'bulssi', ico: '🔥', name: '의열의 불씨', desc: '전체 거사(팀 스킬) 위력 +40% · 충전 +25%',
    apply() { S.mods.skillMul *= 1.4; addSkill(25); } },
  { id: 'mitjang', ico: '🕸️', name: '밀정 내통', desc: '아군 치명타 +8% · 제어 지속시간 +15%',
    apply() { S.mods.crit += 0.08; S.mods.controlBonus += 0.15; } },
  { id: 'jomyeong', ico: '🔭', name: '야간 조준경', desc: '궁수 공격력 +25% · 보스 피해 +15%p',
    apply() { S.mods.archerAtk *= 1.25; S.mods.bossBonus += 0.15; } },
  { id: 'boho', ico: '🏠', name: '근거지 보강', desc: '최대 체력 +2 · 근거지 체력 +6 회복',
    apply() { S.maxHp += 2; S.hp = Math.min(S.maxHp, S.hp + 6); } },
  { id: 'pilseung', ico: '🎯', name: '필승의 각오', desc: '영웅 공격력 +20% · 필살기 위력 +20%',
    apply() { S.mods.heroAtk *= 1.2; S.mods.ultDmg += 0.2; } },
  { id: 'dangyo', ico: '🧨', name: '화공 전술', desc: '적 전체에 즉시 피해 · 1초 기절',
    apply() { blastAll(90 + S.chapter * 45, 1.0); } },
];

function defaultMods() {
  return {
    atk: 1, aspd: 1, crit: 0, gold: 1, reach: 0, recDiscount: 0, sameRole: 0,
    ultCharge: 0, ultDmg: 0, skillMul: 1, warriorAtk: 1, archerAtk: 1, mageAtk: 1,
    controlBonus: 0, heroAtk: 1, bossBonus: 0, summonBonus: 0,
  };
}

/* ══════════════════════ 3. 저장 · 상태 ══════════════════════ */
const SAVE_KEY = 'dongnip_merge_v2';
function defaultSave() {
  return { maxChapter: 1, bestScore: 0, cleared: [false, false, false, false], codex: {}, muted: false, autoUlt: true, endingSeen: false, prologueSeen: false };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const base = defaultSave();
    if (!raw) return base;
    const o = JSON.parse(raw);
    return {
      maxChapter: Math.min(4, Math.max(1, +o.maxChapter || 1)),
      bestScore: Math.max(0, +o.bestScore || 0),
      cleared: Array.isArray(o.cleared) && o.cleared.length === 4 ? o.cleared.map(Boolean) : [false, false, false, false],
      codex: o.codex && typeof o.codex === 'object' ? o.codex : {},
      muted: !!o.muted,
      autoUlt: o.autoUlt === undefined ? true : !!o.autoUlt,
      endingSeen: !!o.endingSeen,
      prologueSeen: !!o.prologueSeen,
    };
  } catch (e) { return defaultSave(); }
}
let save = loadSave();
function persistSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}
function unlockedChapter() {
  let c = 1;
  for (let i = 0; i < 4; i++) { if (save.cleared[i]) c = i + 2; else break; }
  return Math.min(4, c);
}

const S = {
  phase: 'title',
  chapter: 1, waveInChapter: 1, wave: 1,
  waveState: 'idle', timeline: [], spawnIdx: 0, waveT: 0, waveTitle: '',
  hp: 20, maxHp: 20, gold: 60, score: 0, kills: 0, recruits: 0, goldEarned: 0,
  units: new Array(CELLS).fill(null),
  enemies: [], bullets: [], parts: [], texts: [], rings: [], timers: [], ultFx: [],
  skill: 0, mods: defaultMods(),
  buffs: { command: { t: 0 }, sprint: { t: 0 } },
  speed: 1, timeScale: 1, slowmoT: 0, bossDownT: 0,
  time: 0, realTime: 0,
  selected: -1, dragging: null, dragCell: -1,
  boss: null, bossDefeated: false, bossRespawn: null, bossAlertT: 0, bossEnrage: false,
  headline: null, cards: [], cardAfter: null, retryChapter: 1, cutKind: 'chapter',
  shake: 0, flash: 0, homeFlash: 0, darken: 0,
  coachT: 0, skillCoach: false, mergeCoach: false, ultCoach: false,
  syn: { count: { warrior: 0, archer: 0, control: 0, mage: 0, summon: 0 }, active: { warrior: false, archer: false, control: false, mage: false, summon: false }, all: false },
  cutin: null, ultsCast: {}, lastUlt: null,
  newBest: false, previewData: null,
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
function randRole(exclude) {
  const pool = exclude ? ROLE_KEYS.filter((r) => r !== exclude) : ROLE_KEYS;
  return pool[randInt(pool.length)];
}
function unitName(u) {
  if (u.grade === 4 && u.heroId) return HEROES[u.heroId].name;
  return GRADE_TITLES[u.role][u.grade];
}
function unitTitle(u) {
  if (u.grade === 4 && u.heroId) return `${ROLES[u.role].name} · ${HEROES[u.heroId].org}`;
  return `${ROLES[u.role].name} · ${GRADE_NAMES[u.grade]}`;
}
function pickHeroForRole(role) {
  const list = HEROES_BY_ROLE[role];
  if (!list || !list.length) return null;
  if (list.length === 1) return list[0];
  const owned = list.map((h) => !!save.codex[h.ultKey]);
  if (owned[0] && !owned[1]) return Math.random() < 0.7 ? list[1] : list[0];
  if (!owned[0] && owned[1]) return Math.random() < 0.7 ? list[0] : list[1];
  return list[randInt(list.length)];
}
function codexCount() { return Object.keys(save.codex).length; }

/* ══════════════════════ 5. DOM 헬퍼 ══════════════════════ */
const E = {};
function el(id) { return E[id] || (E[id] = document.getElementById(id)); }
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const bg = document.createElement('canvas');

const hudCache = {};
function setTxt(id, v) {
  if (hudCache['t_' + id] !== v) { hudCache['t_' + id] = v; const e = el(id); if (e) e.textContent = v; }
}

let toastTimer = 0;
function placeToast() {
  const t = el('toast');
  if (!t) return;
  const c = el('coach');
  // 코치 배너가 떠 있으면 토스트를 그 아래로 내려 겹치지 않게 한다
  if (c && !c.classList.contains('hidden')) t.style.top = Math.round(c.offsetTop + c.offsetHeight + 6) + 'px';
  else t.style.top = '';
}
function showToast(msg, dur = 1900) {
  const t = el('toast');
  if (!t) return;
  t.innerHTML = msg;
  t.classList.remove('hidden', 'pop');
  placeToast();
  void t.offsetWidth;
  t.classList.add('pop');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), dur);
}
function coach(msg, dur = 6) {
  const c = el('coach');
  if (!c) return;
  c.innerHTML = msg;
  c.classList.remove('hidden');
  S.coachT = dur;
  placeToast();
}
function hideCoach() {
  const c = el('coach'); if (c) c.classList.add('hidden'); S.coachT = 0;
  const t = el('toast'); if (t) t.style.top = '';
}

const MAIN_OVERLAYS = ['ov-title', 'ov-brief', 'ov-cut', 'ov-card', 'ov-pause', 'ov-result', 'ov-ending', 'ov-prologue'];
function setMainOverlay(id) {
  for (const o of MAIN_OVERLAYS) { const e = el(o); if (e) e.classList.toggle('show', o === id); }
}
function openModal(id) { el(id).classList.add('show'); }
function closeModal(id) { el(id).classList.remove('show'); }
/* ══════════════════════ 6. 핵심 로직 ══════════════════════ */
function resetRun() {
  S.waveInChapter = 1; S.wave = 1; S.waveState = 'idle'; S.timeline = []; S.spawnIdx = 0; S.waveT = 0; S.waveTitle = '';
  S.hp = S.maxHp = 20; S.gold = 60; S.score = 0; S.kills = 0; S.recruits = 0; S.goldEarned = 0;
  S.units = new Array(CELLS).fill(null);
  S.enemies = []; S.bullets = []; S.parts = []; S.texts = []; S.rings = []; S.timers = []; S.ultFx = [];
  S.skill = 0; S.mods = defaultMods();
  S.buffs = { command: { t: 0 }, sprint: { t: 0 } };
  S.speed = 1; S.timeScale = 1; S.slowmoT = 0; S.bossDownT = 0;
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  S.boss = null; S.bossDefeated = false; S.bossRespawn = null; S.bossEnrage = false;
  S.headline = null; S.cards = []; S.cardAfter = null; S.newBest = false; S.cutKind = 'chapter';
  S.shake = 0; S.flash = 0; S.homeFlash = 0; S.darken = 0;
  S.skillCoach = false; S.mergeCoach = false; S.ultCoach = false; S.coachT = 0; hideCoach();
  S.syn = { count: { warrior: 0, archer: 0, control: 0, mage: 0, summon: 0 }, active: { warrior: false, archer: false, control: false, mage: false, summon: false }, all: false };
  S.cutin = null; S.ultsCast = {}; S.lastUlt = null;
  S.resultKind = null;
  hideBossAlert();
  const bb = el('boss-bar'); if (bb) bb.classList.add('hidden');
  hudCache.bossShown = false; hudCache.bp = null; hudCache.rco = null; hudCache.pairs = -1; hudCache.sw = null; hudCache.uv = null;
  updateSynChips();
}

function startGame(chapter = 1) {
  sfx.unlock();
  resetRun();
  S.chapter = Math.max(1, Math.min(4, chapter));
  S.wave = (S.chapter - 1) * 4 + 1;
  save.maxChapter = Math.max(save.maxChapter || 1, S.chapter);
  persistSave();
  showBriefing(S.chapter);
  recomputeSyn(true);
  syncHud();
}

function timelineStripHtml(activeCh) {
  const ticks = [
    ['1905', '을사늑약', 0], ['1910', '경술국치', 0], ['1919', '3·1운동', 1],
    ['1920', '만주전투', 2], ['1932', '의거·연합', 3], ['1940', '광복군', 4], ['1945', '광복', 4],
  ];
  return `<div class="tl-strip">${ticks.map(([y, l, c]) => `<div class="tl-tick ${c === activeCh ? 'on' : ''}"><b>${y}</b><span>${l}</span></div>`).join('')}</div>`;
}

function showBriefing(ch) {
  const c = getChapter(ch);
  S.phase = 'brief';
  el('brief-chap').textContent = `제${c.num}장`;
  el('brief-era').textContent = c.years;
  el('brief-org').textContent = c.org;
  el('brief-title').textContent = c.full;
  el('brief-timeline').innerHTML = timelineStripHtml(c.num);
  el('brief-dialogue').innerHTML = c.briefing.map(([who, line]) => `<div class="dlg"><span class="dlg-who">${who}</span><span class="dlg-line">${line}</span></div>`).join('');
  el('brief-events').innerHTML = c.events.map((e) => `<div class="be-row"><span class="bey">${e.year}</span><b>${e.name}</b><span>${e.text}</span></div>`).join('');
  const lastWave = c.waves[c.waves.length - 1];
  const lastBoss = getBossDef(lastWave.boss);
  el('brief-enemy').innerHTML = `<span class="be-ico">⚠</span> 최종 보스 — <b>${lastBoss.name}</b> · ${lastWave.title} (${lastWave.year})`;
  el('btn-brief-go').textContent = ch === 1 ? '제1장 거사 개시 ▶' : `제${ch}장 개시 ▶`;
  setMainOverlay('ov-brief');
  syncHud();
}

function beginFromBrief() {
  if (S.phase !== 'brief') return;
  setMainOverlay(null);
  S.phase = 'playing';
  if (S.chapter === 1 && S.recruits === 0) coach('① <b>동지 영입</b>으로 같은 등급 동지를 모으세요. 같은 역할끼리 합치면 <b>70%</b>로 역할 유지!', 7.5);
  else coach('같은 등급 두 명을 <b>탭→탭</b> 또는 <b>드래그</b>로 합성! 3등급 두 명 = <b>영웅 탄생</b>', 6);
  trackEvent('game_start', { chapter: S.chapter });
  beginWave(1);
}

/* ── 프롤로그 (0장) ── */
function openPrologue(fromStart) {
  sfx.unlock(); sfx.click();
  S.proFromStart = !!fromStart; S.proIdx = 0;
  S.phase = 'prologue';
  renderPrologue();
  setMainOverlay('ov-prologue');
}
function renderPrologue() {
  const p = PROLOGUE[S.proIdx];
  el('pro-step').textContent = `${S.proIdx + 1} / ${PROLOGUE.length}`;
  el('pro-year').textContent = p.year;
  el('pro-tag').textContent = p.tag;
  el('pro-title').textContent = p.title;
  el('pro-text').textContent = p.text;
  el('pro-dots').innerHTML = PROLOGUE.map((_, i) => `<i class="${i === S.proIdx ? 'on' : ''}"></i>`).join('');
  el('btn-pro-prev').style.visibility = S.proIdx === 0 ? 'hidden' : 'visible';
  el('btn-pro-next').textContent = S.proIdx === PROLOGUE.length - 1 ? '제1장 거사 개시 ▶' : '다음 ▶';
  el('btn-pro-skip').textContent = S.proFromStart ? '건너뛰고 제1장 ▶' : '닫기';
}
function prologueNext() {
  sfx.click();
  if (S.proIdx >= PROLOGUE.length - 1) { finishPrologue(true); return; }
  S.proIdx++; renderPrologue();
}
function prologuePrev() {
  sfx.click();
  if (S.proIdx > 0) { S.proIdx--; renderPrologue(); }
}
function finishPrologue(goGame) {
  // 처음 시작에서 열었거나 끝까지 넘긴 경우에만 '본 것'으로 기록 (타이틀에서 열어 닫기만 하면 기록하지 않는다)
  const fromStart = !!S.proFromStart;
  if (goGame || fromStart) { save.prologueSeen = true; persistSave(); }
  if (goGame || fromStart) startGame(1);
  else { S.phase = 'title'; renderTitle(); setMainOverlay('ov-title'); syncHud(); }
}

/* ── 웨이브 ── */
function waveDef() { return getWaveDef(S.chapter, S.waveInChapter); }

function buildTimeline(def) {
  const out = [];
  let t = 0.6;
  if (def.bossWave) { out.push({ type: 'boss', at: 2.4 }); t = 4.6; }
  for (const [type, count, interval] of def.spawns) {
    for (let i = 0; i < count; i++) out.push({ type, at: t + i * interval });
    t += count * interval + 1.1;
  }
  return out.sort((a, b) => a.at - b.at);
}

function beginWave(w) {
  S.waveInChapter = Math.max(1, Math.min(4, w));
  S.wave = (S.chapter - 1) * 4 + S.waveInChapter;
  const def = waveDef();
  S.waveTitle = def.title;
  S.timeline = buildTimeline(def);
  S.spawnIdx = 0; S.waveT = 0; S.waveState = 'active';
  S.bossDefeated = false; S.bossRespawn = null; S.bossEnrage = false;
  if (def.bossWave) {
    showBossAlert(def);
    sfx.bossAlert();
  } else {
    showToast(`웨이브 ${S.wave}/16 — ${def.title} (${def.year})`);
  }
  hudCache.rco = null;
  syncHud();
}

function showBossAlert(def) {
  const b = getBossDef(def.boss);
  el('boss-alert-title').textContent = `⚠ ${b.alertTitle}`;
  el('boss-alert-sub').textContent = b.alertSub;
  el('boss-alert').classList.remove('hidden');
  S.bossAlertT = 2.15;
  hideCoach();
  clearTimeout(toastTimer);
  el('toast').classList.add('hidden');
}
function hideBossAlert() { const e = el('boss-alert'); if (e) e.classList.add('hidden'); S.bossAlertT = 0; }
function updateBossBarDom() { hudCache.bp = null; hudCache.bossShown = null; }
function hideBossBar() { hudCache.bossShown = null; }

function spawnEnemy(type, opts = {}) {
  if (type === 'boss') { spawnBoss(getWaveDef(S.chapter, S.waveInChapter).boss); return null; }
  const chDef = getChapter(S.chapter);
  const base = ENEMY[type];
  if (!base) return null;
  const isDummy = !!opts.dummy;
  const hp = isDummy ? 99999 : Math.round(base.hp * chDef.hpMul);
  const dist = opts.dist ?? 0;
  const p = pathPos(dist);
  const e = {
    type, name: base.name, boss: false, hp, maxHp: hp, speed: base.speed, dmg: base.dmg,
    gold: isDummy ? 0 : Math.round(base.gold * chDef.goldMul), score: base.score, r: base.r,
    color: base.color, accent: base.accent, dist, x: p.x, y: p.y,
    alive: true, slowAmt: 0, slowT: 0, stunT: 0, boundT: 0, vulnT: 0, vulnAmt: 0.35, bleed: null,
    hitT: 0, seed: Math.random() * 10, dummy: isDummy,
  };
  S.enemies.push(e);
  return e;
}

function spawnBoss(defId, hp, maxHp) {
  const b = getBossDef(defId || waveDef().boss);
  const bh = hp ?? b.hp, bm = maxHp ?? b.hp;
  const e = {
    type: 'boss', boss: true, bossId: b.id, bossDef: b, name: b.name, title: b.short,
    hp: bh, maxHp: bm, speed: b.speed, dmg: b.dmg, gold: b.gold, score: 600,
    r: 25, color: '#7d2320', accent: '#f2c14e', dist: 0, x: PATH_PTS[0][0], y: PATH_PTS[0][1],
    alive: true, slowAmt: 0, slowT: 0, stunT: 0, boundT: 0, vulnT: 0, vulnAmt: 0.35, bleed: null,
    hitT: 0, seed: 1.7, dummy: false,
  };
  S.enemies.push(e);
  S.boss = e;
  updateBossBarDom();
  S.rings.push({ x: 30, y: 60, r: 6, toR: 70, t: 0, dur: 0.55, color: '#ff6b6b', w: 3 });
}

/* ── 유닛 ── */
function makeUnit(role, grade, cell, opts = {}) {
  const cx = cellX(cell), cy = cellY(cell) - 8;
  const u = {
    role: ROLE_KEYS.includes(role) ? role : 'warrior', grade: Math.max(1, Math.min(4, grade)), cell,
    x: cx, y: cy, cd: 0.25 + Math.random() * 0.3, goldT: 1.0, hits: 0,
    anim: Math.random() * 6, spawnT: 0.35, popT: 0, uid: ++uidSeq, ult: 0, autoT: 0, heroId: null,
  };
  if (u.grade === 4) {
    const hid = opts.heroId && HEROES[opts.heroId] ? opts.heroId : (pickHeroForRole(u.role) || {}).id;
    if (hid && HEROES[hid]) {
      u.heroId = hid; u.role = HEROES[hid].role;
      u.ult = opts.ult !== undefined ? opts.ult : 25;
    } else { u.grade = 3; }
  }
  if (opts.ult !== undefined && u.grade === 4) u.ult = opts.ult;
  return u;
}

function unlockCodex(role, grade, heroId) {
  const k = grade === 4 ? 'hero_' + heroId : role + '_' + grade;
  if (!save.codex[k]) { save.codex[k] = 1; persistSave(); }
}

function recruitCost() {
  return Math.max(4, Math.round((8 + 2.5 * S.recruits) * (1 - S.mods.recDiscount)));
}

function recruit() {
  if (S.phase !== 'playing') return false;
  const empty = S.units.findIndex((u) => !u);
  if (empty < 0) { showToast('보드가 가득 찼다! 같은 등급끼리 합성해 자리를 비우자'); sfx.deny(); return false; }
  const cost = recruitCost();
  if (S.gold < cost) { showToast(`군자금이 부족하다 (필요 💰${cost})`); sfx.deny(); return false; }
  S.gold -= cost; S.recruits++;
  const role = randRole();
  const u = makeUnit(role, 1, empty);
  S.units[empty] = u;
  unlockCodex(role, 1);
  const R = ROLES[role];
  S.rings.push({ x: u.x, y: u.y, r: 6, toR: 34, t: 0, dur: 0.35, color: R.color, w: 2.5 });
  spawnParticles(u.x, u.y, R.color, 10, { spd: 80, life: 0.4, size: 2.2, colors: [R.color, '#fff2c4', '#ffd166'] });
  addFloat(u.x, u.y - 38, `${GRADE_TITLES[role][1]}`, R.light, 10.2, true);
  sfx.recruit();
  if (S.chapter === 1 && S.recruits === 1) coach('② 같은 등급 동지가 보이면 <b>탭→탭</b> 또는 <b>드래그</b>로 합성! 같은 역할끼리는 70% 그 역할 유지', 7.5);
  else if (S.chapter === 1 && S.recruits === 3 && S.kills === 0) coach('② 같은 등급 동지가 보이면 <b>탭→탭</b> 또는 <b>드래그</b>로 합성!', 6);
  recomputeSyn();
  hudCache.rco = null;
  syncHud();
  return true;
}

function canMerge(a, b) {
  const A = S.units[a], B = S.units[b];
  return !!A && !!B && a !== b && A.grade === B.grade && A.grade < 4;
}

function doMerge(a, b) {
  if (!canMerge(a, b)) return false;
  const A = S.units[a], B = S.units[b];
  const grade = A.grade + 1;
  let role;
  if (A.role === B.role) {
    const keepProb = 0.70 + S.mods.sameRole;
    role = Math.random() < keepProb ? A.role : randRole(A.role);
  } else {
    role = randRole();
  }
  let heroId = null;
  if (grade === 4) {
    const h = pickHeroForRole(role);
    if (h) { heroId = h.id; role = h.role; }
  }
  const U = makeUnit(role, grade, b, { heroId: heroId || undefined });
  U.popT = 0.45; U.cd = 0.15;
  S.units[a] = null; S.units[b] = U;
  if (grade === 4) unlockCodex(U.role, 4, U.heroId); else unlockCodex(role, grade);
  const x = cellX(b), y = cellY(b) - 8;
  const R = ROLES[U.role];
  const isHero = grade === 4;
  S.rings.push({ x, y, r: 8, toR: isHero ? 96 : 62, t: 0, dur: isHero ? 0.6 : 0.45, color: isHero ? '#ffe27a' : '#f2c14e', w: 3.4 });
  S.rings.push({ x, y, r: 4, toR: 34, t: 0, dur: 0.3, color: R.color, w: 2 });
  const burstCols = isHero ? ['#ffe27a', '#fff2c4', '#ff9f43', R.color] : ['#f2c14e', '#ffe9a8', R.color, '#fff2c4'];
  spawnParticles(x, y, R.color, isHero ? 40 : grade === 3 ? 20 : 12, { spd: isHero ? 220 : 130, life: 0.55, size: isHero ? 3 : 2.5, colors: burstCols });
  addFloat(x, y - (isHero ? 42 : 34), isHero ? `영웅! ${unitName(U)}` : `${GRADE_NAMES[grade]} ${unitName(U)}`, isHero ? '#ffe27a' : (grade === 3 ? '#ffd166' : R.light), isHero ? 12.5 : 10.5, true);
  if (isHero) {
    addFloat(x, y - 58, '필살기 해방!', '#ff9f43', 11.5, true);
    showToast(`🎖 영웅 탄생 — ${unitName(U)} (${ROLES[U.role].name} · ${HEROES[U.heroId].org})!`, 2400);
    sfx.heroJoin();
    if (!S.ultCoach) { S.ultCoach = true; coach('영웅은 공격·시간으로 <b>필살기 게이지</b>가 차오른다. 100%에서 황금빛으로 빛나고 <b>자동 발동</b> 또는 탭 발동!', 7); }
  } else if (grade === 3 && S.units.filter((u) => u && u.grade === 3).length === 1) {
    showToast(`✨ 3등급 정예 탄생 — ${unitName(U)}! 두 명을 합치면 영웅!`, 2200);
    sfx.merge(grade);
  } else {
    sfx.merge(grade);
  }
  S.shake = Math.max(S.shake, isHero ? 8 : grade >= 3 ? 5 : 3);
  S.flash = Math.max(S.flash, isHero ? 0.5 : grade >= 3 ? 0.22 : 0.12);
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  if (S.chapter === 1 && S.kills === 0 && S.recruits <= 5 && !S.mergeCoach) {
    S.mergeCoach = true;
    coach('③ 5역할을 모두 배치하면 <b>대한독립군 결성</b>! 같은 역할 2명은 역할별 시너지!', 6.5);
  }
  recomputeSyn();
  hudCache.rco = null;
  syncHud();
  return true;
}

function mergePairCount() {
  const cnt = [0, 0, 0, 0, 0];
  for (const u of S.units) if (u) cnt[u.grade]++;
  let pairs = 0;
  for (let g = 1; g <= 3; g++) pairs += Math.floor(cnt[g] / 2);
  return pairs;
}
function mergeableSet() {
  const cnt = [0, 0, 0, 0, 0];
  for (const u of S.units) if (u) cnt[u.grade]++;
  const set = new Set();
  for (let i = 0; i < CELLS; i++) {
    const u = S.units[i];
    if (u && u.grade < 4 && cnt[u.grade] >= 2) set.add(i);
  }
  return set;
}
function tidy() {
  if (S.phase !== 'playing') return false;
  for (let g = 1; g <= 3; g++) {
    // 같은 역할 쌍 우선 (70% 유지 보너스)
    for (const role of ROLE_KEYS) {
      const idx = [];
      for (let i = 0; i < CELLS; i++) if (S.units[i] && S.units[i].grade === g && S.units[i].role === role) idx.push(i);
      if (idx.length >= 2) return doMerge(idx[0], idx[1]);
    }
    const idx = [];
    for (let i = 0; i < CELLS; i++) if (S.units[i] && S.units[i].grade === g) idx.push(i);
    if (idx.length >= 2) return doMerge(idx[0], idx[1]);
  }
  showToast('합성 가능한 같은 등급 동지가 없다');
  return false;
}

function recomputeSyn(silent = false) {
  const prev = { ...S.syn.active };
  const wasAll = S.syn.all;
  const c = { warrior: 0, archer: 0, control: 0, mage: 0, summon: 0 };
  for (const u of S.units) if (u) c[u.role]++;
  S.syn.count = c;
  S.syn.active = {
    warrior: c.warrior >= 2, archer: c.archer >= 2, control: c.control >= 2, mage: c.mage >= 2, summon: c.summon >= 2,
  };
  S.syn.all = ROLE_KEYS.every((r) => c[r] >= 1);
  updateSynChips();
  hudCache.pairs = -1;
  if (!silent && S.phase === 'playing') {
    for (const r of ROLE_KEYS) {
      if (S.syn.active[r] && !prev[r]) { showToast(`시너지 발동! ${ROLES[r].glyph} ${ROLES[r].name} 2 — ${SYN_DESC[r]}`); sfx.synergy(); }
    }
    if (S.syn.all && !wasAll) { showToast('✊ 대한독립군 결성! 전체 공속 +20% · 필살기 충전 +30%', 2400); sfx.synergyBig(); }
  }
}

function updateSynChips() {
  for (const r of ROLE_KEYS) {
    const chip = document.querySelector(`.syn-chip[data-role="${r}"]`);
    if (!chip) continue;
    chip.classList.toggle('active', !!S.syn.active[r]);
    const n = chip.querySelector('.sc-n');
    if (n) n.textContent = String(S.syn.count[r]);
  }
  const all = el('syn-all');
  if (all) all.classList.toggle('active', !!S.syn.all);
}
function buildSynergyChips() {
  const row = el('synergy-row');
  if (!row) return;
  row.innerHTML = '';
  for (const r of ROLE_KEYS) {
    const d = document.createElement('div');
    d.className = 'syn-chip jc-' + r;
    d.dataset.role = r;
    d.title = `${ROLES[r].name} 2+ : ${SYN_DESC[r]}`;
    d.innerHTML = `<span class="sc-g">${ROLES[r].glyph}</span><span class="sc-l">${ROLES[r].name}</span><b class="sc-n">0</b>`;
    row.appendChild(d);
  }
  const all = document.createElement('div');
  all.className = 'syn-chip syn-all';
  all.id = 'syn-all';
  all.title = '5역할 모두 배치 : 대한독립군 결성 — 전체 공속 +20%, 필살기 충전 +30%';
  all.innerHTML = `<span class="sc-g">✊</span><span class="sc-l">독립군</span>`;
  row.appendChild(all);
}

/* ── 스탯 ── */
function statsOf(u) {
  const b = ROLE_BASE[u.role];
  const g = u.grade;
  const hero = g === 4;
  const k = Math.pow(1.85, g - 1);
  let dmg = b.dmg * k * (hero ? 1.35 : 1) * S.mods.atk;
  if (hero) dmg *= S.mods.heroAtk;
  if (u.role === 'warrior') dmg *= S.mods.warriorAtk * (S.syn.active.warrior ? 1.25 : 1);
  if (u.role === 'archer') dmg *= S.mods.archerAtk;
  if (u.role === 'mage') dmg *= S.mods.mageAtk * (S.syn.active.mage ? 1.25 : 1);
  if (u.role === 'summon') dmg *= 1 + S.mods.summonBonus;
  if (S.buffs.command.t > 0) dmg *= 1.45;
  const interval = b.interval * Math.pow(0.94, g - 1) * (hero ? 0.88 : 1);
  const reach = b.reach + 10 * (g - 1) + (hero ? 22 : 0) + S.mods.reach + (u.role === 'archer' && S.syn.active.archer ? 15 : 0);
  const crit = Math.min(0.9, 0.06 + (b.crit || 0) + 0.03 * (g - 1) + (hero ? 0.10 : 0) + S.mods.crit + (S.buffs.sprint.t > 0 ? 0.30 : 0));
  const st = { dmg, interval, reach, crit };
  if (u.role === 'warrior') {
    st.cleave = g >= 3 ? 2 : 1;
    st.knock = hero ? 5 : 2;
  } else if (u.role === 'archer') {
    st.bossMul = (b.bossMul + S.mods.bossBonus + (hero ? 0.15 : 0)) * (S.syn.active.archer ? 1.2 : 1);
    st.pierce = (g >= 3 ? 1 : 0) + (hero ? 1 : 0);
  } else if (u.role === 'control') {
    const durMul = (S.syn.active.control ? 1.3 : 1) * (1 + S.mods.controlBonus);
    st.slow = Math.min(0.7, b.slow + 0.04 * (g - 1) + (hero ? 0.08 : 0));
    st.slowDur = (b.slowDur + 0.15 * (g - 1)) * durMul;
    st.bindEvery = b.bindEvery;
    st.bindDur = (0.75 + 0.15 * (g - 1) + (hero ? 0.2 : 0)) * durMul;
    st.bindRadius = g >= 3 ? 74 : 0;
  } else if (u.role === 'mage') {
    st.aoe = b.aoe + (g >= 3 ? 14 : 0) + (hero ? 12 : 0) + (S.syn.active.mage ? 12 : 0);
  } else if (u.role === 'summon') {
    st.pet = (b.pet + 0.08 * (g - 1) + (hero ? 0.12 : 0)) * (S.syn.active.summon ? 1.25 : 1);
    st.petCount = g >= 3 ? 2 : 1;
    st.goldGain = b.gold * Math.pow(1.7, g - 1) * (hero ? 1.4 : 1) * S.mods.gold * (S.syn.active.summon ? 1.25 : 1);
    st.goldInt = b.goldInt;
  }
  return st;
}
function totalAspd() {
  return S.mods.aspd * (S.syn.all ? 1.2 : 1) * (S.buffs.command.t > 0 ? 1.30 : 1) * (S.buffs.sprint.t > 0 ? 1.50 : 1);
}

function addGold(n) { const v = Math.round(n); S.gold += v; S.goldEarned += v; }
function addSkill(n) {
  if (S.skill >= 100) return;
  S.skill = Math.min(100, S.skill + n);
  if (S.skill >= 100 && !S.skillCoach) {
    S.skillCoach = true;
    if (S.phase === 'playing') coach('🔥 <b>전체 거사</b> 게이지 충전 완료! 하단 버튼을 눌러 팀 총공격 — 영웅이 준비되면 필살기가 먼저 발동한다', 5.5);
  }
}

function pickTarget(u, st) {
  let best = null, bs = -1e9;
  for (const e of S.enemies) {
    if (!e.alive) continue;
    if (Math.abs(e.x - u.x) > st.reach) continue;
    let sc = e.dist;
    if (u.role === 'archer' && e.boss) sc += 1e6;
    if (u.role === 'mage') {
      let n = 0;
      for (const o of S.enemies) if (o.alive && Math.hypot(o.x - e.x, o.y - e.y) <= (st.aoe || 44)) n++;
      sc = n * 1000 + e.dist * 0.1;
    }
    if (u.role === 'control' && e.boundT > 0.2) sc -= 500;
    if (sc > bs) { bs = sc; best = e; }
  }
  return best;
}

function chargeHeroOnAttack(u) {
  if (u.grade !== 4 || u.ult >= 100) return;
  const mul = (1 + S.mods.ultCharge) * (S.syn.all ? 1.3 : 1);
  u.ult = Math.min(100, u.ult + 1.1 * mul);
  if (u.ult >= 100) sfx.ultReady();
}

function updateUnits(dt) {
  const chargeMul = (1 + S.mods.ultCharge) * (S.syn.all ? 1.3 : 1);
  for (let i = 0; i < CELLS; i++) {
    const u = S.units[i];
    if (!u) continue;
    if (u.popT > 0) u.popT = Math.max(0, u.popT - dt);
    if (u.spawnT > 0) u.spawnT = Math.max(0, u.spawnT - dt);
    const st = statsOf(u);
    if (u.grade === 4) {
      if (u.ult < 100) {
        const before = u.ult;
        u.ult = Math.min(100, u.ult + 2.0 * chargeMul * dt);
        if (before < 100 && u.ult >= 100) { sfx.ultReady(); u.autoT = 0; }
      }
      if (u.ult >= 100) {
        if (save.autoUlt && S.phase === 'playing' && S.waveState === 'active' && S.enemies.some((e) => e.alive)) {
          u.autoT = (u.autoT || 0) + dt;
          if (u.autoT >= 0.35) { castUlt(u); continue; }
        }
      }
    }
    if (u.role === 'summon') {
      u.goldT -= dt;
      if (u.goldT <= 0) {
        u.goldT = st.goldInt;
        const g = Math.max(1, Math.round(st.goldGain));
        addGold(g);
        addFloat(u.x + (Math.random() - 0.5) * 14, u.y - 30, `+${g}💰`, '#ffb23e', 9.2, false);
      }
    }
    if (u.cd > 0) u.cd -= dt;
    if (u.cd <= 0) {
      const tgt = pickTarget(u, st);
      if (tgt) {
        fireUnit(u, st, tgt);
        u.cd = st.interval / totalAspd();
      } else u.cd = 0.05;
    }
  }
}

function fireUnit(u, st, target) {
  chargeHeroOnAttack(u);
  const R = ROLES[u.role];
  if (u.role === 'warrior') {
    const crit = Math.random() < st.crit;
    const d = st.dmg * (crit ? 1.7 : 1);
    hitEnemy(target, d, { crit, color: crit ? '#ffe9a8' : '#ffc2b8', src: 'warrior' });
    S.bullets.push({ type: 'slash', x0: u.x, y0: u.y - 4, x1: target.x, y1: target.y, t: 0, dur: 0.12, color: crit ? '#ffe27a' : R.color, w: 3 });
    const extras = S.enemies.filter((e) => e.alive && e !== target && Math.abs(e.x - u.x) <= st.reach)
      .sort((a, b) => a.dist - b.dist).slice(0, st.cleave || 1);
    for (const o of extras) {
      hitEnemy(o, d * 0.55, { color: '#ffb9a6', src: 'cleave' });
      S.bullets.push({ type: 'slash', x0: u.x, y0: u.y - 4, x1: o.x, y1: o.y, t: 0, dur: 0.1, color: '#ff8f7a', w: 2 });
    }
    if (!target.boss && st.knock) moveEnemyDist(target, -st.knock);
    sfx.shoot(u.grade, 0.82);
  } else if (u.role === 'archer') {
    const crit = Math.random() < st.crit;
    const d = st.dmg * (crit ? 1.75 : 1) * (target.boss ? st.bossMul : 1);
    hitEnemy(target, d, { crit, color: crit ? '#ffe9a8' : '#c9ffd9', src: 'archer' });
    const heavy = u.grade >= 3;
    S.bullets.push({ type: 'arrow', x0: u.x, y0: u.y - 4, x1: target.x, y1: target.y, t: 0, dur: heavy ? 0.075 : 0.09, color: heavy ? '#ffe27a' : '#9cf0b8', w: heavy ? 3.2 : 2.2 });
    if (st.pierce > 0) {
      const others = S.enemies
        .filter((o) => o.alive && o !== target && Math.abs(o.dist - target.dist) < 70 && Math.abs(o.x - u.x) <= st.reach)
        .sort((a, b) => Math.abs(a.dist - target.dist) - Math.abs(b.dist - target.dist)).slice(0, st.pierce);
      for (const o of others) {
        hitEnemy(o, d * 0.6, { color: '#c9ffd9', src: 'pierce' });
        S.bullets.push({ type: 'beam', x0: target.x, y0: target.y, x1: o.x, y1: o.y, t: 0, dur: 0.1, color: '#9cf0b8', w: 2 });
      }
    }
    sfx.shoot(u.grade, 1.08);
  } else if (u.role === 'control') {
    const crit = Math.random() < st.crit;
    const d = st.dmg * (crit ? 1.7 : 1);
    u.hits = (u.hits || 0) + 1;
    const doBind = u.hits % st.bindEvery === 0;
    hitEnemy(target, d, { crit, color: '#d9d1ff', src: 'control' });
    if (target.alive) {
      target.slowAmt = Math.max(target.slowAmt, st.slow);
      target.slowT = Math.max(target.slowT, st.slowDur);
    }
    S.bullets.push({ type: 'web', x0: u.x, y0: u.y - 4, x1: target.x, y1: target.y, t: 0, dur: 0.14, color: '#b7a8ff' });
    if (doBind) {
      if (st.bindRadius) {
        const victims = S.enemies.filter((e) => e.alive && Math.hypot(e.x - target.x, e.y - target.y) <= st.bindRadius);
        for (const e of victims) {
          e.boundT = Math.max(e.boundT, st.bindDur);
          S.rings.push({ x: e.x, y: e.y, r: 4, toR: 24, t: 0, dur: 0.3, color: '#c2b6ff', w: 2 });
        }
        S.rings.push({ x: target.x, y: target.y, r: 8, toR: st.bindRadius, t: 0, dur: 0.45, color: '#9d8cff', w: 2.4, ellipseY: 0.7 });
      } else {
        target.boundT = Math.max(target.boundT, st.bindDur);
        S.rings.push({ x: target.x, y: target.y, r: 4, toR: 24, t: 0, dur: 0.3, color: '#c2b6ff', w: 2 });
      }
      sfx.stunBell();
    } else sfx.shoot(u.grade, 1.3);
  } else if (u.role === 'mage') {
    const crit = Math.random() < st.crit;
    const d = st.dmg * (crit ? 1.7 : 1);
    hitEnemy(target, d, { crit, color: crit ? '#fff3c4' : '#bfe9ff', src: 'mage' });
    for (const o of S.enemies.slice()) {
      if (!o.alive || o === target) continue;
      if (Math.hypot(o.x - target.x, o.y - target.y) <= st.aoe) hitEnemy(o, d * 0.62, { color: '#a9dcff', src: 'splash' });
    }
    S.rings.push({ x: target.x, y: target.y, r: 6, toR: st.aoe, t: 0, dur: 0.32, color: '#5bc8ff', w: 2.6 });
    S.bullets.push({ type: 'orb', x0: u.x, y0: u.y - 4, x1: target.x, y1: target.y, t: 0, dur: 0.16, color: '#8fd8ff' });
    spawnParticles(target.x, target.y, '#8fd8ff', 6, { spd: 70, life: 0.3, size: 2.2, colors: ['#8fd8ff', '#d8f2ff', '#ffe27a'] });
    sfx.magic();
  } else if (u.role === 'summon') {
    const crit = Math.random() < st.crit;
    const d = st.dmg * (crit ? 1.7 : 1);
    hitEnemy(target, d, { crit, color: '#ffe2b0', src: 'summon' });
    S.bullets.push({ type: 'flag', x0: u.x, y0: u.y - 4, x1: target.x, y1: target.y, t: 0, dur: 0.16, color: '#ffb23e' });
    const pets = S.enemies.filter((o) => o.alive && o !== target && Math.abs(o.x - u.x) <= st.reach)
      .sort((a, b) => a.dist - b.dist).slice(0, st.petCount);
    for (const o of pets) {
      hitEnemy(o, d * st.pet, { color: '#ffcf8a', src: 'pet' });
      S.bullets.push({ type: 'beam', x0: target.x, y0: target.y, x1: o.x, y1: o.y, t: 0, dur: 0.12, color: '#ffb23e', w: 1.8 });
    }
    sfx.shoot(u.grade, 0.95);
  }
}

function moveEnemyDist(e, delta) {
  e.dist = Math.max(0, Math.min(PATH_LEN - 1, e.dist + delta));
  const p = pathPos(e.dist);
  e.x = p.x; e.y = p.y;
}

function hitEnemy(e, amount, opts = {}) {
  if (!e || !e.alive) return;
  let dmg = amount;
  if (e.vulnT > 0) dmg *= 1 + (e.vulnAmt || 0.35);
  if (dmg < 1) dmg = 1;
  e.hp -= dmg;
  e.hitT = 0.1;
  const isPreview = S.phase === 'preview';
  const txt = (opts.crit ? '치명 ' : '') + fmt(dmg);
  addFloat(e.x + (Math.random() - 0.5) * 14, e.y - e.r - 6, txt, opts.crit ? '#ffe27a' : (opts.color || '#ffe9c7'), opts.crit ? 12.5 : (e.boss ? 11 : 9.6), !!opts.crit);
  spawnParticles(e.x, e.y, opts.crit ? '#ffe27a' : (opts.color || '#ffd27a'), opts.crit ? 6 : 3, { spd: opts.crit ? 120 : 80, life: 0.28, size: 2.1 });
  if (!isPreview) {
    S.score += opts.crit ? 2 : 1;
    addSkill(e.boss ? 0.22 : 0.09);
  }
  if (e.hp <= 0) { if (e.dummy) e.alive = false; else killEnemy(e); }
  else if (e.boss) updateBossBarDom();
  if (opts.crit && Math.random() < 0.4 && !isPreview) sfx.crit();
}

function killEnemy(e) {
  if (!e.alive) return;
  e.alive = false;
  S.kills++;
  S.score += e.score || 10;
  const g = Math.round(e.gold);
  addGold(g);
  addFloat(e.x, e.y - e.r - 16, `+${g}💰`, '#f2c14e', 9.2, false);
  addSkill(e.boss ? 4 : 0.5);
  for (const u of S.units) if (u && u.grade === 4 && u.ult < 100) u.ult = Math.min(100, u.ult + 1.4);
  spawnParticles(e.x, e.y, e.color || '#cbd5e1', e.boss ? 34 : 6, { spd: e.boss ? 190 : 100, life: 0.45, size: 2.6 });
  if (e.boss) bossDefeated(e);
}

function bossDefeated(e) {
  const b = e.bossDef || BOSS_DEFS.ch1;
  S.bossDefeated = true;
  S.boss = null;
  S.waveState = 'bossdown';
  S.bossDownT = 1.55;
  S.slowmoT = 1.2; S.timeScale = 0.32;
  S.shake = 10; S.flash = 0.55;
  S.headline = { t: 2.1, max: 2.1, kicker: '호외', title: b.headline, sub: b.sub };
  sfx.bossDown();
  for (const o of S.enemies) {
    if (o !== e && o.alive) { o.alive = false; spawnParticles(o.x, o.y, o.color, 6, { spd: 110, life: 0.4 }); }
  }
  S.enemies = [];
  S.bossRespawn = null;
  S.rings.push({ x: e.x, y: e.y, r: 10, toR: 140, t: 0, dur: 0.65, color: '#ffd166', w: 4 });
  S.rings.push({ x: e.x, y: e.y, r: 4, toR: 76, t: 0, dur: 0.45, color: '#fff2c4', w: 3 });
  spawnParticles(e.x, e.y, '#ffd166', 50, { spd: 240, life: 0.8, size: 3, colors: ['#ffd166', '#ff8a5c', '#fff2c4', '#c0392b'] });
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
    addFloat(344, 168, '보스 습격!', '#ff6b6b', 13, true);
    S.boss = null; hideBossBar(); updateBossBarDom();
    if (S.hp <= 0) { defeat(); return; }
    showToast('보스가 근거지를 습격했다! 잠시 후 다시 나타난다');
    S.bossRespawn = { t: 2.4, hp: Math.max(1, Math.round(e.maxHp * 0.65)), maxHp: e.maxHp, boss: e.bossId };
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
    if (e.vulnT > 0) e.vulnT -= dt;
    if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowAmt = 0; }
    if (e.stunT > 0) e.stunT -= dt;
    if (e.boundT > 0) e.boundT -= dt;
    if (e.bleed) {
      e.bleed.t -= dt; e.bleed.acc += dt;
      while (e.bleed.acc >= 0.5) {
        e.bleed.acc -= 0.5;
        addFloat(e.x + 10, e.y - e.r - 14, '출혈', '#ff5a5a', 8.4, false);
        hitEnemy(e, e.bleed.dps * 0.5, { color: '#ff6b6b', src: 'bleed' });
        if (!e.alive) break;
      }
      if (e.bleed && e.bleed.t <= 0) e.bleed = null;
    }
    if (!e.alive) continue;
    if (e.stunT <= 0 && e.boundT <= 0) e.dist += e.speed * (1 - Math.min(0.7, e.slowAmt)) * dt;
    const p = pathPos(e.dist);
    e.x = p.x; e.y = p.y;
    if (e.dist >= PATH_LEN) { reachHome(e); if (S.phase !== 'playing') return; }
    // 최종 보스 50% 이하 — 최후의 발악
    if (e.boss && e.bossDef && e.bossDef.final && !S.bossEnrage && e.hp < e.maxHp * 0.5) {
      S.bossEnrage = true;
      showToast('🔥 총독부의 최후 발악! 호위대가 쏟아진다', 2000);
      sfx.bossAlert();
      for (let i = 0; i < 5; i++) { const g = spawnEnemy(i % 2 ? 'soldier' : 'mp'); if (g) g.dist = Math.max(0, e.dist - 40 - i * 22); }
    }
  }
}

function onWaveCleared() {
  if (S.waveState !== 'active') return;
  S.waveState = 'clear';
  const bonus = Math.round((14 + S.wave * 3) * (S.mods.gold || 1));
  addGold(bonus);
  S.score += 40 + S.wave * 10;
  showToast(`웨이브 ${S.wave}/16 클리어! +${bonus}💰`);
  sfx.waveClear();
  if (S.waveInChapter === 2) {
    S.timers.push({ t: 0.7, fn: () => openCardChoice(() => beginWave(S.waveInChapter + 1)) });
  } else {
    S.timers.push({ t: 1.15, fn: () => beginWave(S.waveInChapter + 1) });
  }
}

function blastAll(dmg, stun) {
  for (const e of S.enemies.slice()) {
    if (!e.alive) continue;
    if (stun) e.stunT = Math.max(e.stunT, stun);
    hitEnemy(e, dmg, { color: '#ffb45c', src: 'blast' });
  }
}

/* ── 전체 거사 (영웅 필살기 / 팀 총공격) ── */
function heroesOnBoard() { return S.units.filter((u) => u && u.grade === 4); }
function topUltPct() {
  const hs = heroesOnBoard();
  if (hs.length) return Math.floor(Math.max(...hs.map((u) => u.ult)));
  return Math.floor(S.skill);
}
function useTeamUlt() {
  if (S.phase !== 'playing') return false;
  const ready = heroesOnBoard().filter((u) => u.ult >= 100).sort((a, b) => b.ult - a.ult);
  if (ready.length) return castUlt(ready[0]);
  if (S.skill >= 100) return teamBlast();
  const hs = heroesOnBoard();
  if (hs.length) showToast(`필살기 충전 중… (${topUltPct()}%)`);
  else showToast(`전체 거사 충전 중… (${Math.floor(S.skill)}%) — 영웅을 만들면 필살기가 열린다`);
  sfx.deny();
  return false;
}
function teamBlast() {
  if (S.skill < 100) return false;
  S.skill = 0;
  const power = (45 + S.chapter * 24 + S.wave * 4) * S.mods.skillMul;
  blastAll(power, 1.2);
  S.flash = 0.65; S.shake = 9;
  S.rings.push({ x: W / 2, y: 112, r: 20, toR: 250, t: 0, dur: 0.7, color: '#ffd166', w: 5, ellipseY: 0.4 });
  spawnParticles(W / 2, 120, '#ffd166', 42, { spd: 260, life: 0.7, size: 3, colors: ['#ffd166', '#ff8a5c', '#c0392b', '#fff2c4'] });
  sfx.skill();
  showToast(`🔥 전체 거사 총공격! 전장을 강타했다 (${Math.round(power)} 피해)`);
  return true;
}

/* ── 작전 지령 카드 ── */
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
  trackEvent('card_pick', { card: c.id });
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

/* ── 보스 격퇴 호외 · 역사 카드 · 장 클리어 ── */
function midBossCutScene() {
  S.cutKind = 'mid';
  S.phase = 'cut';
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  renderCutscene('mid');
  setMainOverlay('ov-cut');
  sfx.waveClear();
  syncHud();
}
function chapterClearScene() {
  const ch = S.chapter;
  save.cleared[ch - 1] = true;
  save.maxChapter = Math.max(save.maxChapter || 1, Math.min(4, ch + 1));
  if (S.score > save.bestScore) save.bestScore = S.score;
  persistSave();
  trackEvent('chapter_clear', { chapter: ch, score: S.score });
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  if (ch === 4) {
    S.cutKind = 'ending';
    finishRecord();
    save.endingSeen = true;
    save.cleared[3] = true;
    persistSave();
    S.phase = 'ending';
    renderEnding();
    setMainOverlay('ov-ending');
    sfx.victory();
    trackEvent('ending', { score: S.score, codex: codexCount() });
    syncHud();
    return;
  }
  S.cutKind = 'chapter';
  S.phase = 'cut';
  renderCutscene('chapter');
  setMainOverlay('ov-cut');
  sfx.waveClear();
  syncHud();
}
function renderCutscene(kind) {
  const c = getChapter(S.chapter);
  const w = kind === 'mid' ? S.waveInChapter : 4;
  const def = getWaveDef(S.chapter, w);
  const b = getBossDef(def.boss);
  el('cut-title').textContent = b.headline;
  el('cut-sub').textContent = b.sub || '';
  el('cut-date').textContent = b.history.year;
  el('cut-history').innerHTML =
    `<span class="hc-year">${b.history.year}</span><div class="hc-body"><b class="hc-title">${b.history.title}</b><p>${b.history.text}</p></div>`;
  const lines = kind === 'chapter' ? c.clear : [['속보', `${b.history.title} — ${b.sub}`]];
  el('cut-lines').innerHTML = lines.map(([who, line]) => `<div class="dlg"><span class="dlg-who">${who}</span><span class="dlg-line">${line}</span></div>`).join('');
  if (kind === 'chapter' && S.chapter < 4) {
    const nc = getChapter(S.chapter + 1);
    el('cut-ally').innerHTML = `<span class="ca-ico">➡</span><div><small>다음 장 · ${nc.era}</small><b>제${nc.num}장 — ${nc.title}</b></div>`;
    el('cut-ally').classList.remove('hidden');
    el('btn-cut-go').textContent = `제${S.chapter + 1}장으로 ▶`;
  } else if (kind === 'mid') {
    el('cut-ally').innerHTML = `<span class="ca-ico">⚔</span><div><small>전투 계속 — 같은 장의 다음 웨이브</small><b>${getWaveDef(S.chapter, w + 1).title} (${getWaveDef(S.chapter, w + 1).year})</b></div>`;
    el('cut-ally').classList.remove('hidden');
    el('btn-cut-go').textContent = '전투 계속 ▶';
  } else {
    el('cut-ally').classList.add('hidden');
    el('btn-cut-go').textContent = '다음 ▶';
  }
}
function onCutContinue() {
  if (S.phase !== 'cut') return;
  if (S.cutKind === 'mid') {
    const nw = S.waveInChapter + 1;
    openCardChoice(() => beginWave(nw));
    return;
  }
  if (S.chapter < 4) {
    const next = S.chapter + 1;
    openCardChoice(() => gotoChapter(next));
  }
}
function gotoChapter(n) {
  S.chapter = Math.max(1, Math.min(4, n));
  S.waveInChapter = 1;
  S.wave = (S.chapter - 1) * 4 + 1;
  S.waveState = 'idle'; S.timeline = []; S.spawnIdx = 0; S.enemies = []; S.boss = null; S.bossDefeated = false; S.bossRespawn = null;
  showBriefing(S.chapter);
}

function renderEnding() {
  const ev = getChapter(4).events;
  el('ending-events').innerHTML = ev.map((e) => `<div class="ee-row"><span class="eey">${e.year}</span><b>${e.name}</b><span>${e.text}</span></div>`).join('');
  el('ending-stats').innerHTML = `<div><span>최종 점수</span><b>${S.score}</b></div><div><span>총 처치</span><b>${S.kills}</b></div><div><span>도감</span><b>${codexCount()} / 25</b></div><div><span>최고 점수</span><b>${save.bestScore}</b></div>`;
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
  trackEvent('defeat', { chapter: S.chapter, wave: S.wave, score: S.score });
  sfx.defeat();
  renderResult('defeat');
  setMainOverlay('ov-result');
  syncHud();
}
function statsHtml() {
  const cnt = [0, 0, 0, 0, 0];
  for (const u of S.units) if (u) cnt[u.grade]++;
  const unitStr = [1, 2, 3, 4].map((g) => (cnt[g] ? `${GRADE_NAMES[g]}×${cnt[g]}` : null)).filter(Boolean).join(' ') || '없음';
  return `<div><span>도달</span><b>제${S.chapter}장 · 웨이브 ${S.wave}/16</b></div>
  <div><span>근거지 체력</span><b>${S.hp} / ${S.maxHp}</b></div>
  <div><span>군자금</span><b>${S.gold}</b></div>
  <div><span>점수</span><b>${S.score}</b></div>
  <div><span>처치</span><b>${S.kills}</b></div>
  <div><span>보유 동지</span><b>${unitStr}</b></div>`;
}
function renderResult(type) {
  const win = type === 'victory';
  S.resultKind = type;
  const st = el('result-stamp');
  st.textContent = win ? '광복' : '실패';
  st.className = 'result-stamp ' + (win ? 'win' : 'lose');
  el('result-title').textContent = win ? '광복 — 겨레의 승리' : '거사 실패 — 근거지 함락';
  el('result-desc').textContent = win
    ? '35년의 싸움 끝에 광복을 맞았다!'
    : '근거지가 함락되었다. 동지를 다시 모아 거사를 재개하라.';
  el('result-stats').innerHTML = statsHtml() + `<div><span>최고 점수</span><b>${save.bestScore}${S.newBest ? ' <em class="nb">NEW!</em>' : ''}</b></div>`;
  el('btn-result-retry').textContent = win ? '제1장부터 다시 ▶' : '이 장 다시 도전 ▶';
  const rb = el('btn-reward-revive');
  if (rb) rb.classList.toggle('hidden', win || rewardsHidden());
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
  el('title-record').innerHTML = `최고 도달 <b>제${save.maxChapter || 1}장</b> · 최고 점수 <b>${save.bestScore}</b> · 도감 <b>${codexCount()}/25</b>${save.endingSeen ? ' · <b>광복 완주</b>' : ''}`;
  const allDone = !!save.cleared[3];
  el('btn-start').textContent = allDone ? '▶ 제1장부터 다시 거사' : (unlocked > 1 ? `▶ 제${unlocked}장 거사 이어하기` : '▶ 제1장 거사 개시');
  let html = `<button type="button" class="chap-chip pro" data-pro="1">0장 프롤로그</button>`;
  for (let ch = 1; ch <= 4; ch++) {
    const ok = unlocked >= ch;
    const done = save.cleared[ch - 1];
    html += `<button type="button" class="chap-chip ${ok ? '' : 'locked'} ${done ? 'done' : ''}" data-ch="${ch}" ${ok ? '' : 'disabled'}>제${ch}장${done ? ' ✓' : ''}${ok ? '' : ' 🔒'}</button>`;
  }
  const box = el('title-chapters');
  box.innerHTML = html;
  box.querySelectorAll('.chap-chip[data-pro]').forEach((b) => b.addEventListener('click', () => openPrologue(false)));
  box.querySelectorAll('.chap-chip[data-ch]:not(.locked)').forEach((b) => b.addEventListener('click', () => { sfx.unlock(); sfx.click(); startGame(+b.dataset.ch); }));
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
  for (const r of ROLE_KEYS) if (S.syn.active[r]) act.push(`${ROLES[r].glyph} ${ROLES[r].name} 2 — ${SYN_DESC[r]}`);
  if (S.syn.all) act.push(`✊ ${SYN_ALL_DESC}`);
  el('pause-synergy').innerHTML = act.length
    ? act.map((t) => `<span class="ps-chip">${t}</span>`).join('')
    : '<span class="ps-none">발동 중인 시너지 없음 — 같은 역할 2명, 또는 5역할을 모두 배치해 <b>대한독립군</b>을 결성하세요.</span>';
}

function toggleMute() {
  sfx.unlock();
  sfx.setMuted(!sfx.muted);
  save.muted = sfx.muted;
  persistSave();
  hudCache['t_btn-mute'] = null;
  syncHud();
}
function toggleAuto() {
  sfx.unlock();
  save.autoUlt = !save.autoUlt;
  persistSave();
  hudCache.auto = null;
  showToast(save.autoUlt ? '⚡ 필살기 자동 발동 켜짐' : '✋ 수동 발동 — 영웅이 빛나면 탭하거나 [전체 거사]를 누르세요');
  syncHud();
}
function onStartClick() {
  sfx.unlock(); sfx.click();
  if (!save.prologueSeen && !save.cleared[0] && !save.cleared[1]) { openPrologue(true); return; }
  startGame(save.cleared[3] ? 1 : unlockedChapter());
}

/* ── 수익화: 리워드 보상 훅 3종 ───────────────────────────────
   window.DongnipAds.showRewarded(kind) 가 true를 돌려주면 보상을 지급한다.
   (ads.js 기본 구현: rewarded.enabled=false → "연동 준비 중" 안내, demoMode → 2초 데모 후 지급) */
let rewardBusy = false;
function applyRewardVisibility() {
  const hide = rewardsHidden();
  for (const id of ['btn-reward-gold', 'btn-pause-reward', 'btn-card-reroll', 'btn-reward-revive']) {
    const b = el(id); if (b) b.classList.toggle('hidden', hide);
  }
}
async function requestReward(kind) {
  if (rewardBusy) return false;
  rewardBusy = true;
  trackEvent('reward_request', { kind });
  let ok = false;
  try {
    const hook = window.DongnipAds && window.DongnipAds.showRewarded;
    ok = hook ? !!(await hook(kind)) : false;
  } catch (e) { ok = false; }
  rewardBusy = false;
  if (!ok) { trackEvent('reward_skipped', { kind }); return false; }
  let applied = false;
  if (kind === 'revive') applied = applyReviveReward();
  else if (kind === 'gold') applied = applyGoldReward();
  else if (kind === 'reroll') applied = applyRerollReward();
  if (applied) trackEvent('reward_granted', { kind });
  else trackEvent('reward_skipped', { kind, reason: 'state' });
  return applied;
}
function applyReviveReward() {
  if (S.phase !== 'result' || S.resultKind === 'victory') return false;
  S.hp = Math.max(1, Math.ceil(S.maxHp * 0.5));
  // 부활 직후 연속 함락을 막기 위해 근거지에 바짝 붙은 적은 뒤로 밀고 잠시 기절시킨다
  for (const e of S.enemies) {
    if (!e.alive) continue;
    if (e.dist > PATH_LEN - 90) { moveEnemyDist(e, -70); e.stunT = Math.max(e.stunT || 0, 1.0); }
  }
  // 보스가 근거지를 때려 패배한 경우 보스 재등장 예약이 없다 — 웨이브가 막히지 않게 다시 예약
  const wd = waveDef();
  if (wd.bossWave && !S.boss && !S.bossDefeated && !S.bossRespawn) {
    const b = getBossDef(wd.boss);
    if (b) S.bossRespawn = { t: 2.2, hp: Math.max(1, Math.round(b.hp * 0.65)), maxHp: b.hp, boss: b.id };
  }
  S.phase = 'playing';
  S.timeScale = 1; S.slowmoT = 0; S.homeFlash = 0;
  S.selected = -1; S.dragging = null; S.dragCell = -1;
  setMainOverlay(null);
  S.rings.push({ x: 344, y: 186, r: 8, toR: 96, t: 0, dur: 0.55, color: '#7dffb0', w: 3.5 });
  addFloat(344, 150, '재기! HP 50%', '#7dffb0', 13, true);
  showToast('🎬 광고 보상 — 근거지 HP 50% 회복! 거사를 이어간다', 2300);
  sfx.synergyBig();
  syncHud();
  return true;
}
function applyGoldReward() {
  if (S.phase !== 'playing' && S.phase !== 'pause') return false;
  const gain = 45 + S.chapter * 15;
  addGold(gain);
  addFloat(W / 2, 150, `+${gain}💰 긴급 군자금!`, '#ffd166', 13, true);
  spawnParticles(W / 2, 150, '#ffd166', 24, { spd: 170, life: 0.6, size: 2.8, colors: ['#ffd166', '#fff2c4', '#ffb45c'] });
  showToast(`🎬 광고 보상 — 긴급 군자금 +${gain}💰 지원 완료!`, 2300);
  if (S.phase === 'pause') {
    renderPause();
    // 일시정지 패널은 토스트 위에 덮여 있으므로 버튼 자체에 결과를 잠시 표시한다
    const pb = el('btn-pause-reward');
    if (pb) {
      pb.classList.add('reward-done');
      pb.innerHTML = `✅ 긴급 군자금 +${gain}💰 지급 완료`;
      clearTimeout(applyGoldReward._t);
      applyGoldReward._t = setTimeout(() => {
        pb.classList.remove('reward-done');
        pb.innerHTML = '🎬 긴급 군자금 지원 <span class="rw-sub">광고 시청</span>';
      }, 1800);
    }
  }
  syncHud();
  return true;
}
function applyRerollReward() {
  if (S.phase !== 'card' || !S.cards.length) return false;
  S.cards = rollCards(3);
  renderCards();
  showToast('🎬 광고 보상 — 작전 지령을 다시 뽑았다!');
  return true;
}

/* ── 결과 공유 (모바일 navigator.share 우선, 실패 시 클립보드 복사) ── */
function buildShareText(kind) {
  const cx = `${codexCount()}/${TOTAL_CODEX}`;
  if (kind === 'ending') return `[독립군 머지: 거사] 제4장 돌파 · 1945 광복! · 점수 ${S.score} · 도감 ${cx}`;
  if (kind === 'victory') return `[독립군 머지: 거사] 승리! · 점수 ${S.score} · 도감 ${cx}`;
  return `[독립군 머지: 거사] 제${S.chapter}장 도전 · 점수 ${S.score} · 도감 ${cx}`;
}
async function copyText(str) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(str); return true; }
  } catch (e) { /* 아래 폴백 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = str; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-999px'; ta.style.top = '0'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus(); ta.select(); ta.setSelectionRange(0, str.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}
async function shareResult(kind) {
  sfx.click();
  const text = buildShareText(kind);
  const full = `${text} ${SHARE_URL}`;
  trackEvent('share', { kind });
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: '독립군 머지 v2: 영웅전', text, url: SHARE_URL });
      showToast('📤 결과를 공유했다!', 1800);
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      /* 공유 미지원·실패 시 클립보드 복사로 폴백 */
    }
  }
  const ok = await copyText(full);
  showToast(ok ? '📋 결과를 복사했다 — 친구에게 붙여넣어 공유!' : '복사가 막혔다 — 주소창의 링크를 공유해 주세요', 2400);
  return ok;
}

/* ── 조직 도감 (5역할 × 4등급 25칸) ── */
let codexSel = { kind: 'role', role: 'warrior', grade: 1, heroId: null };
function openCodex() {
  sfx.unlock();
  if (S.phase === 'playing') { S.phase = 'pause'; renderPause(); setMainOverlay('ov-pause'); }
  sfx.click();
  renderCodex();
  openModal('ov-codex');
}
function roleCodexKey(role, g) { return role + '_' + g; }
function heroCodexKey(id) { return 'hero_' + id; }

function renderCodex(focusKey) {
  const list = el('codex-list');
  if (!list) return;
  let unlockedCount = 0;
  let html = '';
  for (const rk of ROLE_KEYS) {
    const R = ROLES[rk];
    let cnt = 0;
    for (let g = 1; g <= 3; g++) if (save.codex[roleCodexKey(rk, g)]) cnt++;
    for (const h of HEROES_BY_ROLE[rk]) if (save.codex[heroCodexKey(h.id)]) cnt++;
    unlockedCount += cnt;
    let cells = '';
    for (let g = 1; g <= 3; g++) {
      const on = !!save.codex[roleCodexKey(rk, g)];
      cells += `<button type="button" class="codex-cell ${on ? 'on' : 'off'}" data-kind="role" data-role="${rk}" data-grade="${g}" data-key="${roleCodexKey(rk, g)}" style="--jc:${R.color}">
        <canvas class="cc-cv" width="96" height="96"></canvas>
        <span class="cc-grade">${GRADE_NAMES[g]}</span>
        <span class="cc-name">${on ? GRADE_TITLES[rk][g] : '???'}</span>
      </button>`;
    }
    for (const h of HEROES_BY_ROLE[rk]) {
      const on = !!save.codex[heroCodexKey(h.id)];
      cells += `<button type="button" class="codex-cell hero ${on ? 'on' : 'off'}" data-kind="hero" data-id="${h.id}" data-key="${heroCodexKey(h.id)}" style="--jc:${R.color}">
        <canvas class="cc-cv" width="96" height="96"></canvas>
        <span class="cc-grade hero">영웅</span>
        <span class="cc-name">${on ? h.name : '???'}</span>
      </button>`;
    }
    html += `<section class="codex-role" data-role="${rk}">
      <div class="cj-head"><span class="cj-ico" style="background:${R.color}">${R.glyph}</span><b>${R.name}</b><em>2명 시너지: ${SYN_DESC[rk]}</em><span class="cj-count">${cnt}/5</span></div>
      <div class="cj-grid">${cells}</div>
    </section>`;
  }
  list.innerHTML = html;
  el('codex-progress').textContent = `${unlockedCount} / 25`;
  list.querySelectorAll('.codex-cell').forEach((btn) => {
    drawCodexCell(btn);
    btn.addEventListener('click', () => {
      sfx.click();
      selectCodexCell(btn);
    });
  });
  // default / focus selection
  let target = null;
  if (focusKey) target = list.querySelector(`.codex-cell[data-key="${focusKey}"]`);
  if (!target) {
    const firstOn = list.querySelector('.codex-cell.on');
    target = firstOn || list.querySelector('.codex-cell');
  }
  if (target) selectCodexCell(target, true);
}
function drawCodexCell(btn) {
  const cvs = btn.querySelector('canvas');
  if (!cvs) return;
  const cc = cvs.getContext('2d');
  const s = 96;
  cc.clearRect(0, 0, s, s);
  const on = btn.classList.contains('on');
  const kind = btn.dataset.kind;
  const role = kind === 'hero' ? HEROES[btn.dataset.id].role : btn.dataset.role;
  const R = ROLES[role];
  cc.save();
  cc.beginPath(); cc.arc(s / 2, s / 2, s / 2 - 5, 0, Math.PI * 2); cc.clip();
  if (on) {
    const g = cc.createRadialGradient(s * 0.38, s * 0.34, 4, s / 2, s / 2, s * 0.62);
    g.addColorStop(0, R.light); g.addColorStop(0.5, R.color); g.addColorStop(1, R.deep);
    cc.fillStyle = g; cc.fillRect(0, 0, s, s);
    if (kind === 'hero') drawHeroArt(cc, btn.dataset.id, s / 2, s / 2 + 3, s * 0.95, { time: 0.6 });
    else drawGradeAvatar(cc, role, +btn.dataset.grade, s / 2, s / 2 + 3, s * 0.88);
  } else {
    cc.fillStyle = '#0c1322'; cc.fillRect(0, 0, s, s);
    cc.fillStyle = '#44506e'; cc.font = '900 36px sans-serif'; cc.textAlign = 'center'; cc.textBaseline = 'middle';
    cc.fillText('?', s / 2, s / 2 + 2);
  }
  cc.restore();
  const g = btn.dataset.grade ? +btn.dataset.grade : 4;
  const ring = kind === 'hero' ? '#ffe27a' : (on ? ['', '#a9b2c7', '#cfe6ff', '#ffd166'][g] : '#39435e');
  cc.strokeStyle = ring; cc.lineWidth = kind === 'hero' ? 5 : 4;
  cc.beginPath(); cc.arc(s / 2, s / 2, s / 2 - 5, 0, Math.PI * 2); cc.stroke();
}

function selectCodexCell(btn, silent) {
  const list = el('codex-list');
  list.querySelectorAll('.codex-cell').forEach((b) => b.classList.remove('sel'));
  btn.classList.add('sel');
  const kind = btn.dataset.kind;
  if (kind === 'hero') {
    const id = btn.dataset.id;
    codexSel = { kind: 'hero', role: HEROES[id].role, grade: 4, heroId: id };
    showCodexDetail('hero', HEROES[id].role, 4, id);
  } else {
    const role = btn.dataset.role, grade = +btn.dataset.grade;
    codexSel = { kind: 'role', role, grade, heroId: null };
    showCodexDetail('role', role, grade, null);
  }
}

function showCodexDetail(kind, role, grade, heroId) {
  const d = el('codex-detail');
  const R = ROLES[role];
  // 동적으로 다시 그려지는 캔버스·버튼은 el() 캐시를 비운다
  delete E['cd-hero-cv']; delete E['cd-role-cv']; delete E['btn-ult-preview'];
  if (kind === 'hero') {
    const h = HEROES[heroId];
    const on = !!save.codex[heroCodexKey(heroId)];
    if (!on) {
      d.innerHTML = `<div class="cd-locked"><span class="cd-q">?</span><div><b>??? — 아직 만나지 못한 영웅</b><p>${R.name} 역할의 3등급 동지 두 명을 합성하면 영웅이 등장합니다. 획득하면 상세 기록과 필살기 미리보기가 해금됩니다.</p></div></div>`;
      return;
    }
    d.innerHTML = `<div class="cd-hero">
        <canvas id="cd-hero-cv" width="240" height="240"></canvas>
        <div class="cd-hero-info">
          <span class="cd-tag" style="color:${R.light}">${R.glyph} ${R.name} · 영웅</span>
          <h3>${h.name}</h3>
          <small>${h.org} · ${h.life}</small>
          <p>${h.history}</p>
        </div>
      </div>
      <div class="cd-ult">
        <span class="cdu-tag">필살기</span>
        <b>「${h.ult.name}」</b>
        <p>${h.ult.desc}</p>
      </div>
      <div class="cd-row"><span class="cd-quote">“${h.quote}”</span><button type="button" id="btn-ult-preview" class="btn primary cd-prev" data-id="${h.id}">▶ 필살기 미리보기</button></div>`;
    const cvs = el('cd-hero-cv');
    const cc = cvs.getContext('2d');
    cc.clearRect(0, 0, 240, 240);
    cc.save();
    rr(cc, 2, 2, 236, 236, 26); cc.clip();
    const g = cc.createRadialGradient(92, 76, 10, 120, 120, 150);
    g.addColorStop(0, R.light); g.addColorStop(0.48, R.color); g.addColorStop(1, R.deep);
    cc.fillStyle = g; cc.fillRect(0, 0, 240, 240);
    cc.fillStyle = 'rgba(8,10,20,.22)'; cc.fillRect(0, 140, 240, 100);
    drawHeroArt(cc, heroId, 120, 128, 236, { time: 0.7 });
    cc.restore();
    cc.strokeStyle = '#ffe27a'; cc.lineWidth = 5; rr(cc, 3, 3, 234, 234, 25); cc.stroke();
    const pb = el('btn-ult-preview');
    if (pb) pb.addEventListener('click', () => { sfx.click(); previewUlt(heroId); });
    return;
  }
  const on = !!save.codex[roleCodexKey(role, grade)];
  if (!on) {
    d.innerHTML = `<div class="cd-locked"><span class="cd-q">?</span><div><b>??? — ${GRADE_NAMES[grade]} ${R.name} (${GRADE_TITLES[role][grade]})</b><p>동지를 영입·합성하면 도감에 기록됩니다.</p></div></div>`;
    return;
  }
  d.innerHTML = `<div class="cd-role">
      <canvas id="cd-role-cv" width="180" height="180"></canvas>
      <div>
        <span class="cd-tag" style="color:${R.light}">${R.glyph} ${R.name} · ${grade}등급 ${GRADE_NAMES[grade]}</span>
        <h3>${GRADE_TITLES[role][grade]}</h3>
        <p>${ROLE_BASE_DESC[role]}</p>
      </div>
    </div>`;
  const cvs = el('cd-role-cv');
  const cc = cvs.getContext('2d');
  cc.clearRect(0, 0, 180, 180);
  cc.save();
  cc.beginPath(); cc.arc(90, 90, 84, 0, Math.PI * 2); cc.clip();
  const g = cc.createRadialGradient(66, 60, 6, 90, 90, 100);
  g.addColorStop(0, R.light); g.addColorStop(0.5, R.color); g.addColorStop(1, R.deep);
  cc.fillStyle = g; cc.fillRect(0, 0, 180, 180);
  drawGradeAvatar(cc, role, grade, 90, 94, 168);
  cc.restore();
  cc.strokeStyle = ['', '#a9b2c7', '#cfe6ff', '#ffd166'][grade]; cc.lineWidth = 6;
  cc.beginPath(); cc.arc(90, 90, 84, 0, Math.PI * 2); cc.stroke();
}

const ROLE_BASE_DESC = {
  warrior: '근접 돌격형. 강한 단일 타격과 함께 주변 적을 베어내고 밀어낸다. 2명 배치 시 전사 공격력 +25%.',
  archer: '원거리 저격형. 긴 사거리에서 보스에게 추가 피해를 준다. 3등급·영웅은 관통탄. 2명 배치 시 사거리 +15, 보스 피해 +20%.',
  control: '속박·감속형. 적을 느리게 하고 일정 타격마다 속박한다. 3등급은 속박 파동이 주변까지 번진다. 2명 배치 시 지속시간 +30%.',
  mage: '광역 폭발형. 뭉친 적에게 범위 마법 피해를 준다. 2명 배치 시 공격력 +25%, 범위 +12.',
  summon: '소환·모금형. 의용대 지원사격이 함께 나가고 주기적으로 군자금을 모은다. 2명 배치 시 소환수 강화·모금 +25%.',
};

/* ── 필살기 미리보기 ── */
function makePreviewDummies() {
  const list = [];
  const spots = [['cop', 120], ['mp', 215], ['tracker', 300], ['soldier', 390], ['officer', 470], ['mp', 540]];
  for (const [type, dist] of spots) {
    const base = ENEMY[type];
    const p = pathPos(dist);
    list.push({
      type, name: base.name, boss: false, hp: 99999, maxHp: 99999, speed: base.speed, dmg: 0, gold: 0, score: 0,
      r: base.r, color: base.color, accent: base.accent, dist, x: p.x, y: p.y, alive: true,
      slowAmt: 0, slowT: 0, stunT: 0, boundT: 0, vulnT: 0, vulnAmt: 0.35, bleed: null, hitT: 0, seed: Math.random() * 10, dummy: true,
    });
  }
  return list;
}
function previewUlt(heroId) {
  if (S.phase !== 'title' && S.phase !== 'pause') return false;
  if (!HEROES[heroId]) return false;
  const prevPhase = S.phase;
  const prevOverlay = prevPhase === 'title' ? 'ov-title' : 'ov-pause';
  S.previewData = {
    heroId, prevPhase, prevOverlay,
    enemies: S.enemies, bullets: S.bullets, parts: S.parts, texts: S.texts, rings: S.rings, ultFx: S.ultFx, cutin: S.cutin, boss: S.boss,
    t: 2.9,
  };
  S.enemies = makePreviewDummies();
  S.bullets = []; S.parts = []; S.texts = []; S.rings = []; S.ultFx = []; S.cutin = null;
  S.boss = null; updateBossBarDom();
  closeModal('ov-codex'); closeModal('ov-help');
  setMainOverlay(null);
  S.phase = 'preview';
  const bar = el('preview-bar');
  bar.innerHTML = `🎬 <b>${HEROES[heroId].name}</b> — 「${HEROES[heroId].ult.name}」 미리보기 <span>곧 도감으로 돌아갑니다…</span>`;
  bar.classList.remove('hidden');
  sfx.unlock();
  castUlt(heroId, { origin: { x: W / 2, y: 128 } });
  return true;
}
function endPreview() {
  const pd = S.previewData;
  if (!pd) return;
  S.previewData = null;
  S.enemies = pd.enemies; S.bullets = pd.bullets; S.parts = pd.parts; S.texts = pd.texts; S.rings = pd.rings; S.ultFx = pd.ultFx; S.cutin = pd.cutin; S.boss = pd.boss;
  S.phase = pd.prevPhase;
  el('preview-bar').classList.add('hidden');
  updateBossBarDom();
  setMainOverlay(pd.prevOverlay);
  openModal('ov-codex');
  renderCodex(heroCodexKey(pd.heroId));
  syncHud();
}
/* ══════════════════════ 7. 영웅 필살기 시스템 ══════════════════════ */
function castUlt(target, opts = {}) {
  let u = null, heroId = null;
  if (typeof target === 'string') heroId = target;
  else if (target && target.heroId) { u = target; heroId = target.heroId; }
  const hero = HEROES[heroId];
  if (!hero) return false;
  const playing = S.phase === 'playing';
  const preview = S.phase === 'preview';
  if (!playing && !preview) return false;
  if (u && playing && u.ult < 100 && !opts.force) return false;
  let origin = opts.origin;
  let power = opts.power;
  if (u) {
    u.ult = 0; u.autoT = 0;
    if (!origin) {
      const fieldWide = heroId === 'kimgu' || heroId === 'songkijeong' || heroId === 'jeongjeonghwa';
      origin = heroId === 'namjahyeon' ? { x: W / 2, y: 168 } : fieldWide ? { x: W / 2, y: 128 } : { x: u.x, y: u.y - 4 };
    }
    if (power === undefined) power = statsOf(u).dmg;
  } else {
    const proxy = { role: hero.role, grade: 4, heroId: hero.id };
    if (!origin) origin = { x: W / 2, y: 124 };
    if (power === undefined) power = statsOf(proxy).dmg;
  }
  if (playing) S.ultsCast[heroId] = (S.ultsCast[heroId] || 0) + 1;
  S.lastUlt = heroId;
  S.cutin = { heroId, role: hero.role, name: hero.name, ultName: hero.ult.name, t: 0, dur: 1.15 };
  sfx.ult(heroId);
  S.flash = Math.max(S.flash, 0.3);
  const fx = createUltFx(hero, origin, power, playing, u);
  if (fx) S.ultFx.push(fx);
  return true;
}

function strongestEnemy() {
  let best = null, bs = -1;
  for (const e of S.enemies) {
    if (!e.alive) continue;
    const sc = (e.boss ? 1e9 : 0) + e.hp + e.dist * 0.01;
    if (sc > bs) { bs = sc; best = e; }
  }
  return best;
}
function densestPoint() {
  let best = null, bs = -1;
  for (const e of S.enemies) {
    if (!e.alive) continue;
    let n = 0;
    for (const o of S.enemies) if (o.alive && Math.hypot(o.x - e.x, o.y - e.y) <= 95) n++;
    const sc = n * 1000 + e.hp * 0.01 + e.dist * 0.05;
    if (sc > bs) { bs = sc; best = e; }
  }
  if (best) return { x: best.x, y: best.y };
  return { x: 200, y: 118 };
}

function updateUltFx(dt) {
  for (let i = S.ultFx.length - 1; i >= 0; i--) {
    const f = S.ultFx[i];
    f.t += dt;
    if (f.update) f.update(dt);
    if (f.t >= f.dur) {
      if (f.onEnd) f.onEnd();
      S.ultFx.splice(i, 1);
    }
  }
}

function createUltFx(hero, origin, power, playing, caster = null) {
  const id = hero.id;
  const t0 = { type: 'ult_' + id, t: 0, dur: 1.4 };

  if (id === 'kimsangok') {
    // 「종로 시가전!」 — 양손 권총 초고속 연사 + 넉백
    const fx = {
      ...t0, dur: 1.3, fired: 0, total: 20, acc: 0, muzzles: [],
      update(dt) {
        this.acc += dt;
        while (this.fired < this.total && this.acc >= 0.052) {
          this.acc -= 0.052; this.fired++;
          const side = this.fired % 2 ? -1 : 1;
          const ox = origin.x + side * 30, oy = origin.y - 24;
          this.muzzles.push({ x: ox + side * 8, y: oy - 8, t: 0, side });
          const alive = S.enemies.filter((e) => e.alive);
          if (alive.length) {
            const tgt = alive[randInt(alive.length)];
            S.bullets.push({ type: 'tracer', x0: ox, y0: oy, x1: tgt.x, y1: tgt.y, t: 0, dur: 0.085, color: this.fired % 3 ? '#ffe27a' : '#ff9d6b', w: 3.2 });
            hitEnemy(tgt, power * 0.82, { color: '#ffe9a8', src: 'ult' });
            if (tgt.alive && !tgt.boss) moveEnemyDist(tgt, -8);
            spawnParticles(tgt.x, tgt.y, '#ffd166', 2, { spd: 90, life: 0.22, size: 2 });
          } else {
            const tx = 30 + (this.fired * 47) % 330, ty = 44 + (this.fired * 29) % 160;
            S.bullets.push({ type: 'tracer', x0: ox, y0: oy, x1: tx, y1: ty, t: 0, dur: 0.085, color: '#ffe27a', w: 2.8 });
            spawnParticles(tx, ty, '#ffd166', 2, { spd: 70, life: 0.22, size: 2 });
          }
          S.shake = Math.max(S.shake, 2.5);
          sfx.ultShot(0.8);
        }
        for (const m of this.muzzles) m.t += dt;
        this.muzzles = this.muzzles.filter((m) => m.t < 0.11);
      },
      draw(c) {
        // 속사 잔상
        for (const m of this.muzzles) {
          const a = 1 - m.t / 0.11;
          c.save(); c.globalAlpha = a; c.translate(m.x, m.y);
          c.fillStyle = '#ffe98a'; c.shadowColor = '#ffb43d'; c.shadowBlur = 12;
          c.beginPath();
          for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + m.t * 22; const r = i % 2 ? 3.4 : 9.5 * (0.7 + a * 0.5); c.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
          c.closePath(); c.fill();
          c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(0, 0, 3.2, 0, 7); c.fill();
          c.restore();
        }
        // 남은 탄피
        // 총구 주변 연기 링
        const pr = Math.min(1, this.t / this.dur);
        if (pr < 1) {
          c.save(); c.globalAlpha = 0.28 * (1 - pr);
          c.strokeStyle = '#ffd166'; c.lineWidth = 2;
          c.beginPath(); c.ellipse(origin.x, origin.y - 28, 30 + pr * 60, 12 + pr * 26, 0, 0, 7); c.stroke(); c.restore();
        }
      },
    };
    return fx;
  }

  if (id === 'yoonbonggil') {
    // 「도시락 폭탄 투척!」 — 포물선 투척 → 거대 폭발 + 방어 파괴
    const tp = densestPoint();
    const x0 = origin.x, y0 = origin.y - 20, x1 = tp.x, y1 = tp.y;
    const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 86;
    const fx = {
      ...t0, dur: 1.55, x0, y0, x1, y1, cx, cy, durToss: 0.44, exploded: false, explodeT: 0, radius: 124, smokeAcc: 0,
      update(dt) {
        if (!this.exploded) {
          this.smokeAcc += dt;
          if (this.smokeAcc > 0.035) {
            this.smokeAcc = 0;
            const p = Math.min(1, this.t / this.durToss), u = 1 - p;
            const px = u * u * x0 + 2 * u * p * cx + p * p * x1;
            const py = u * u * y0 + 2 * u * p * cy + p * p * y1;
            spawnParticles(px, py, '#cfd6e0', 1, { spd: 14, life: 0.45, size: 4.2, type: 'smoke' });
          }
          if (this.t >= this.durToss) {
            this.exploded = true; this.explodeT = this.t;
            for (const e of S.enemies.slice()) {
              if (!e.alive) continue;
              if (Math.hypot(e.x - this.x1, e.y - this.y1) <= this.radius + e.r) {
                hitEnemy(e, power * 2.6, { color: '#ffd166', src: 'ult' });
                if (e.alive) { e.vulnT = Math.max(e.vulnT, 4.0); e.vulnAmt = 0.35; }
              }
            }
            S.shake = Math.max(S.shake, 14); S.flash = Math.max(S.flash, 0.6);
            S.rings.push({ x: this.x1, y: this.y1, r: 10, toR: this.radius + 30, t: 0, dur: 0.55, color: '#ffd166', w: 6 });
            S.rings.push({ x: this.x1, y: this.y1, r: 6, toR: this.radius * 0.7, t: 0, dur: 0.4, color: '#ff8a3d', w: 4 });
            S.rings.push({ x: this.x1, y: this.y1, r: 4, toR: this.radius * 0.45, t: 0, dur: 0.3, color: '#fff2c4', w: 3 });
            spawnParticles(this.x1, this.y1, '#ffb45c', 50, { spd: 270, life: 0.75, size: 3.4, colors: ['#ffd166', '#ff8a3d', '#c0392b', '#fff2c4', '#5a5f6e'] });
            spawnParticles(this.x1, this.y1, '#8a8f9c', 18, { type: 'smoke', spd: 80, life: 1.0, size: 12, colors: ['#8a8f9c', '#6b7080', '#a6abb8'] });
            addFloat(this.x1, this.y1 - 30, '쾅!', '#ffe27a', 20, true);
            addFloat(this.x1, this.y1 - 52, '방어 파괴!', '#ff9d6b', 10.5, true);
            sfx.ultBlast();
          }
        }
      },
      draw(c) {
        // 조준 표시
        const p = Math.min(1, this.t / this.durToss);
        if (!this.exploded) {
          c.save();
          c.strokeStyle = `rgba(255,120,90,${0.5 + 0.3 * Math.sin(this.t * 30)})`; c.lineWidth = 1.6; c.setLineDash([5, 4]);
          c.beginPath(); c.arc(this.x1, this.y1, 22 + p * 22, 0, 7); c.stroke(); c.setLineDash([]);
          c.beginPath(); c.moveTo(this.x1 - 8, this.y1); c.lineTo(this.x1 + 8, this.y1); c.moveTo(this.x1, this.y1 - 8); c.lineTo(this.x1, this.y1 + 8); c.stroke();
          c.restore();
          // 그림자
          const u = 1 - p;
          const px = u * u * this.x0 + 2 * u * p * this.cx + p * p * this.x1;
          const py = u * u * this.y0 + 2 * u * p * this.cy + p * p * this.y1;
          c.fillStyle = `rgba(0,0,0,${0.25 + p * 0.2})`;
          c.beginPath(); c.ellipse(px, this.y1 + 6, 8 + p * 8, 3 + p * 2, 0, 0, 7); c.fill();
          // 도시락 폭탄
          c.save(); c.translate(px, py); c.rotate(this.t * 13);
          const s = 1.25;
          c.fillStyle = '#5c6a4d'; rr(c, -13 * s, -9 * s, 26 * s, 18 * s, 4); c.fill();
          c.strokeStyle = 'rgba(12,16,8,.7)'; c.lineWidth = 1.6; c.stroke();
          c.fillStyle = '#7a8860'; rr(c, -13 * s, -9 * s, 26 * s, 5 * s, 3); c.fill();
          c.fillStyle = '#e6b94a'; c.fillRect(-2.2 * s, -9 * s, 4.4 * s, 18 * s);
          c.fillStyle = '#f4ecd8'; c.beginPath(); c.arc(6.5 * s, 3 * s, 4.4, 0, 7); c.fill();
          c.strokeStyle = '#b0362f'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(6.5 * s, 3 * s); c.lineTo(6.5 * s, 0.2 * s); c.lineTo(9 * s, 3.4 * s); c.stroke();
          // 불꽃 점화
          c.fillStyle = '#ffd166'; c.beginPath(); c.arc(0, -10 * s, 2.6 + Math.sin(this.t * 40) * 1.2, 0, 7); c.fill();
          c.restore();
        } else {
          const et = this.t - this.explodeT;
          if (et < 0.5) {
            const k = et / 0.5;
            const R = this.radius * (0.4 + 0.6 * (1 - Math.pow(1 - k, 2)));
            c.save(); c.globalAlpha = (1 - k) * 0.95;
            const g = c.createRadialGradient(this.x1, this.y1, 4, this.x1, this.y1, R);
            g.addColorStop(0, 'rgba(255,246,214,.95)'); g.addColorStop(0.35, 'rgba(255,180,80,.8)'); g.addColorStop(0.7, 'rgba(214,69,65,.5)'); g.addColorStop(1, 'rgba(214,69,65,0)');
            c.fillStyle = g; c.beginPath(); c.arc(this.x1, this.y1, R, 0, 7); c.fill();
            c.restore();
            // 폭발 파편 궤적
            c.save(); c.globalAlpha = (1 - k) * 0.9; c.strokeStyle = '#ffe27a'; c.lineWidth = 2.2;
            for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5 + 0.3; const r0 = R * 0.55, r1 = R * (0.85 + (i % 3) * 0.12); c.beginPath(); c.moveTo(this.x1 + Math.cos(an) * r0, this.y1 + Math.sin(an) * r0); c.lineTo(this.x1 + Math.cos(an) * r1, this.y1 + Math.sin(an) * r1); c.stroke(); }
            c.restore();
          }
        }
      },
    };
    return fx;
  }

  if (id === 'ahnjunggeun') {
    // 「하얼빈의 한 발!」 — 화면 암전 + 붉은 조준선 + 저격 관통
    const tg = strongestEnemy();
    const tx = tg ? tg.x : 250, ty = tg ? tg.y : 96;
    const fx = {
      ...t0, dur: 1.6, target: tg, x0: origin.x, y0: origin.y, x1: tx, y1: ty,
      fireAt: 0.68, fired: false, fireT: 0, ex: tx, ey: ty, ux: 1, uy: 0,
      update() {
        if (!this.fired && this.t >= this.fireAt) {
          this.fired = true; this.fireT = this.t;
          const dx = this.x1 - this.x0, dy = this.y1 - this.y0;
          const len = Math.hypot(dx, dy) || 1;
          this.ux = dx / len; this.uy = dy / len;
          this.ex = this.x1 + this.ux * 190; this.ey = this.y1 + this.uy * 190;
          S.flash = Math.max(S.flash, 0.9); S.shake = Math.max(S.shake, 12);
          S.bullets.push({ type: 'tracer', x0: this.x0, y0: this.y0, x1: this.x1, y1: this.y1, t: 0, dur: 0.12, color: '#ff5d57', w: 5 });
          S.bullets.push({ type: 'beam', x0: this.x1, y0: this.y1, x1: this.ex, y1: this.ey, t: 0, dur: 0.4, color: '#ffd166', w: 3.4 });
          for (const e of S.enemies.slice()) {
            if (!e.alive) continue;
            const isMain = this.target && e === this.target;
            const segLen = len + 190;
            const tt = Math.max(0, Math.min(1, ((e.x - this.x0) * this.ux + (e.y - this.y0) * this.uy) / segLen));
            const px = this.x0 + this.ux * tt * segLen, py = this.y0 + this.uy * tt * segLen;
            const dl = Math.hypot(e.x - px, e.y - py);
            if (isMain) {
              hitEnemy(e, power * (e.boss ? 7.0 : 5.2), { crit: true, color: '#ffe27a', src: 'ult' });
              spawnParticles(e.x, e.y, '#ffd166', 26, { spd: 220, life: 0.6, size: 3, colors: ['#ffd166', '#ff5d57', '#fff2c4'] });
              S.rings.push({ x: e.x, y: e.y, r: 8, toR: 70, t: 0, dur: 0.4, color: '#ff5d57', w: 3.4 });
            } else if (dl < 26) {
              hitEnemy(e, power * 2.2, { color: '#ffcf9c', src: 'ult' });
            }
          }
          sfx.ultSnipe();
        }
      },
      draw(c) {
        const darkA = this.t < this.fireAt
          ? Math.min(1, this.t / 0.16) * 0.74
          : Math.max(0, 1 - (this.t - this.fireAt) / 0.62) * 0.74;
        if (darkA > 0) { c.fillStyle = `rgba(2,4,10,${darkA})`; c.fillRect(0, 0, W, BF_H); }
        if (!this.fired) {
          // 붉은 조준선
          c.save();
          c.strokeStyle = `rgba(255,70,60,${0.45 + 0.35 * Math.sin(this.t * 34)})`;
          c.lineWidth = 1.6; c.setLineDash([9, 6]); c.lineDashOffset = -this.t * 120;
          c.beginPath(); c.moveTo(0, this.y0); c.lineTo(this.x1, this.y1); c.stroke();
          c.restore();
          // 조준 레티클 수축
          const k = 1 - Math.min(1, this.t / this.fireAt);
          const rad = 9 + k * 28;
          c.save(); c.strokeStyle = '#ff4a3d'; c.lineWidth = 2.2; c.shadowColor = '#ff3b30'; c.shadowBlur = 8;
          c.beginPath(); c.arc(this.x1, this.y1, rad, 0, 7); c.stroke();
          c.beginPath();
          c.moveTo(this.x1 - rad - 7, this.y1); c.lineTo(this.x1 - rad + 6, this.y1);
          c.moveTo(this.x1 + rad - 6, this.y1); c.lineTo(this.x1 + rad + 7, this.y1);
          c.moveTo(this.x1, this.y1 - rad - 7); c.lineTo(this.x1, this.y1 - rad + 6);
          c.moveTo(this.x1, this.y1 + rad - 6); c.lineTo(this.x1, this.y1 + rad + 7);
          c.stroke(); c.restore();
          c.fillStyle = 'rgba(255,214,196,.9)'; c.font = `700 10px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'top';
          c.fillText('하얼빈, 1909 — 단 한 발', 12, 10);
        } else {
          const ft = this.t - this.fireT;
          const a = Math.max(0, 1 - ft / 0.42);
          c.save(); c.globalAlpha = a; c.lineCap = 'round';
          c.strokeStyle = '#fff3d6'; c.lineWidth = 5; c.shadowColor = '#ffb45c'; c.shadowBlur = 16;
          c.beginPath(); c.moveTo(this.x0, this.y0); c.lineTo(this.ex, this.ey); c.stroke();
          c.strokeStyle = '#ff5d57'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(this.x0, this.y0); c.lineTo(this.ex, this.ey); c.stroke();
          c.restore();
          if (ft < 0.5) {
            const p = ft / 0.5;
            c.save(); c.globalAlpha = 1 - p;
            c.fillStyle = '#fff2c4'; c.beginPath();
            for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + p * 2; const r = (i % 2 ? 9 : 28) * (1 - p * 0.35); c.lineTo(this.x1 + Math.cos(an) * r, this.y1 + Math.sin(an) * r); }
            c.closePath(); c.fill();
            c.strokeStyle = '#ff5d57'; c.lineWidth = 3.2 * (1 - p) + 1;
            c.beginPath(); c.arc(this.x1, this.y1, 12 + p * 60, 0, 7); c.stroke();
            c.restore();
          }
        }
      },
    };
    return fx;
  }

  if (id === 'hongbeomdo') {
    // 「봉오동 매복 사격!」 — 3갈래 황금 예광 관통탄
    const lines = [
      { y: 62, ang: -0.045, firedAt: -1 },
      { y: 122, ang: 0.03, firedAt: -1 },
      { y: 184, ang: -0.03, firedAt: -1 },
    ];
    const fx = {
      ...t0, dur: 1.35, lines, fired: 0,
      update() {
        while (this.fired < 3 && this.t >= this.fired * 0.15) {
          const li = this.fired; this.fired++;
          const line = this.lines[li];
          line.firedAt = this.t;
          const ux = Math.cos(line.ang), uy = Math.sin(line.ang);
          for (const e of S.enemies.slice()) {
            if (!e.alive) continue;
            const dl = Math.abs(e.x * uy - (e.y - line.y) * ux);
            if (dl < 20 + e.r * 0.4 && e.x > -10 && e.x < W + 10) {
              hitEnemy(e, power * 1.6, { color: '#ffe27a', src: 'ult' });
              if (e.alive && !e.boss) moveEnemyDist(e, -6);
              spawnParticles(e.x, e.y, '#ffe27a', 9, { spd: 160, life: 0.36, size: 2.4, colors: ['#ffe27a', '#fff2c4', '#ffb45c'] });
            }
          }
          S.shake = Math.max(S.shake, 7);
          sfx.ultShot(1.15);
        }
      },
      draw(c) {
        for (const line of this.lines) {
          if (line.firedAt < 0) continue;
          const ft = this.t - line.firedAt;
          if (ft > 0.6) continue;
          const a = Math.min(1, ft / 0.05) * Math.max(0, 1 - Math.max(0, ft - 0.24) / 0.36);
          const ux = Math.cos(line.ang), uy = Math.sin(line.ang);
          const sweep = Math.min(1, ft / 0.14) * 430;
          c.save(); c.globalAlpha = a; c.lineCap = 'round';
          c.shadowColor = '#ffd166'; c.shadowBlur = 18;
          c.strokeStyle = 'rgba(255,209,102,.5)'; c.lineWidth = 13;
          c.beginPath(); c.moveTo(-12, line.y); c.lineTo(-12 + ux * sweep, line.y + uy * sweep); c.stroke();
          c.strokeStyle = '#fff3c4'; c.lineWidth = 3.6;
          c.beginPath(); c.moveTo(-12, line.y); c.lineTo(-12 + ux * sweep, line.y + uy * sweep); c.stroke();
          c.shadowBlur = 0;
          for (let i = 0; i < 7; i++) {
            const tt = (ft * 2.4 + i / 7) % 1;
            c.fillStyle = '#fffbe8';
            c.beginPath(); c.arc(-12 + ux * sweep * tt, line.y + uy * sweep * tt, 2.3, 0, 7); c.fill();
          }
          c.restore();
        }
      },
    };
    return fx;
  }

  if (id === 'namjahyeon') {
    // 「혈서의 맹세!」 — 붉은 묵 파동 + 3초 속박 + 지속 출혈
    for (const e of S.enemies.slice()) {
      if (!e.alive) continue;
      e.boundT = Math.max(e.boundT, 3.0);
      e.bleed = { t: 4.2, acc: 0, dps: power * 0.45 };
      hitEnemy(e, power * 1.2, { color: '#ff8f8f', src: 'ult' });
    }
    spawnParticles(origin.x, origin.y, '#ff3b30', 26, { spd: 170, life: 0.7, size: 3.2, colors: ['#ff3b30', '#c0392b', '#ff8a7a', '#7a1f1a'] });
    const fx = {
      ...t0, dur: 1.7,
      draw(c) {
        for (const [delay, col, wMax] of [[0, '#ff4a3d', 7], [0.14, '#c0392b', 5], [0.28, '#ff8a7a', 3]]) {
          const tt = this.t - delay;
          if (tt <= 0 || tt > 0.85) continue;
          const pr = tt / 0.85;
          const rad = 8 + (1 - Math.pow(1 - pr, 2)) * 330;
          c.strokeStyle = rgba(col, (1 - pr) * 0.85);
          c.lineWidth = Math.max(0.6, wMax * (1 - pr * 0.7));
          c.beginPath(); c.arc(origin.x, origin.y, rad, 0, 7); c.stroke();
        }
        // 혈서 글자
        const fade = Math.max(0, 1 - this.t / 1.6);
        c.save(); c.globalAlpha = Math.min(1, this.t / 0.14) * fade;
        c.fillStyle = '#ff3b30'; c.font = `900 34px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.shadowColor = '#ff3b30'; c.shadowBlur = 18;
        c.fillText('血書', origin.x, origin.y - 40 - this.t * 14);
        c.restore();
        // 붉은 먹물 방울
        c.save(); c.globalAlpha = Math.max(0, 0.7 - this.t * 0.4); c.strokeStyle = '#ff3b30'; c.lineWidth = 3; c.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const an = i * Math.PI / 4 + 0.35;
          const r0 = 26 + this.t * 60, r1 = r0 + 22;
          c.beginPath(); c.moveTo(origin.x + Math.cos(an) * r0, origin.y + Math.sin(an) * r0); c.lineTo(origin.x + Math.cos(an) * r1, origin.y + Math.sin(an) * r1); c.stroke();
        }
        c.restore();
      },
    };
    return fx;
  }

  if (id === 'jeongjeonghwa') {
    // 「임정 특파 밀령!」 — 안개 장막 + 4초 50% 감속 + 군자금 대량 획득
    let gain = 0;
    for (const e of S.enemies) {
      if (!e.alive) continue;
      e.slowAmt = Math.max(e.slowAmt, 0.5);
      e.slowT = Math.max(e.slowT, 4.0);
    }
    if (playing) {
      gain = 80 + S.chapter * 20;
      addGold(gain);
      addFloat(origin.x, origin.y - 46, `+${gain}💰 군자금!`, '#ffd166', 12, true);
      spawnParticles(origin.x, origin.y - 10, '#ffd166', 26, { spd: 150, life: 0.8, size: 2.8, colors: ['#ffd166', '#fff2c4', '#ffe9a8'] });
    }
    const fog = [];
    const seed = Math.random() * 10;
    for (let i = 0; i < 14; i++) {
      const s = (Math.sin(seed + i * 12.9898) * 43758.5453) % 1;
      const s2 = (Math.sin(seed + i * 78.233) * 12543.21) % 1;
      fog.push({ x: Math.abs(s) * W, y: 20 + Math.abs(s2) * 215, r: 30 + Math.abs(s2) * 34, vx: 26 + Math.abs(s) * 38, ph: i * 1.3 });
    }
    const fx = {
      ...t0, dur: 2.0, fog,
      update(dt) { for (const f of this.fog) { f.x += f.vx * dt; if (f.x - f.r > W + 10) f.x = -f.r - 10; } },
      draw(c) {
        const env = Math.min(1, this.t / 0.25) * Math.min(1, (this.dur - this.t) / 0.55);
        if (env <= 0) return;
        c.save();
        // 안개 장막 전체 막
        const veil = c.createLinearGradient(0, 20, 0, 240);
        veil.addColorStop(0, `rgba(190,225,242,${0.1 * env})`); veil.addColorStop(0.5, `rgba(190,225,242,${0.22 * env})`); veil.addColorStop(1, `rgba(190,225,242,${0.08 * env})`);
        c.fillStyle = veil; c.fillRect(0, 16, W, BF_H - 16);
        for (const f of this.fog) {
          const a = 0.34 * env * (0.75 + 0.25 * Math.sin(this.t * 3 + f.ph));
          const g = c.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.r);
          g.addColorStop(0, `rgba(214,238,248,${a})`); g.addColorStop(0.6, `rgba(170,210,235,${a * 0.6})`); g.addColorStop(1, 'rgba(170,210,235,0)');
          c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill();
        }
        // 날아가는 밀서 봉투
        const p = Math.min(1, this.t / 1.1);
        if (p < 1) {
          const ex = origin.x + (1 - Math.pow(1 - p, 2)) * 150, ey = origin.y - 30 - p * 70;
          c.save(); c.translate(ex, ey); c.rotate(p * 5); c.globalAlpha = env;
          c.fillStyle = '#f7f0dc'; rr(c, -13, -9, 26, 18, 3); c.fill();
          c.strokeStyle = '#7c5a30'; c.lineWidth = 1.4; c.stroke();
          c.beginPath(); c.moveTo(-13, -9); c.lineTo(0, 3); c.lineTo(13, -9); c.stroke();
          c.fillStyle = '#b0362f'; c.beginPath(); c.arc(0, 3, 3.4, 0, 7); c.fill();
          c.restore();
        }
        c.restore();
      },
    };
    return fx;
  }

  if (id === 'kimgu') {
    // 「백범의 지휘!」 — 5초 아군 공격력 +45% · 공속 +30% + 다른 영웅 필살기 가속
    if (playing) {
      S.buffs.command.t = 5.0;
      for (const uu of S.units) {
        // 발동한 김구 본인을 제외한 '다른 영웅'의 필살기 충전을 앞당긴다
        if (uu && uu.grade === 4 && uu !== caster) uu.ult = Math.min(100, uu.ult + 30);
      }
      addFloat(origin.x, origin.y - 44, '공격 +45% · 공속 +30%', '#ffd166', 11.5, true);
    }
    const fx = {
      ...t0, dur: 5.2,
      draw(c) {
        const b = Math.max(0, 1 - this.t / 1.4);
        if (b > 0) {
          c.save(); c.globalAlpha = Math.min(1, b * 1.2); c.translate(origin.x, origin.y - 8); c.rotate(this.t * 1.4);
          for (let i = 0; i < 12; i++) {
            c.rotate(Math.PI / 6);
            c.fillStyle = i % 2 ? 'rgba(255,214,102,.4)' : 'rgba(120,205,255,.28)';
            c.beginPath(); c.moveTo(18, -5); c.lineTo(88 + b * 34, 0); c.lineTo(18, 5); c.closePath(); c.fill();
          }
          c.restore();
          c.save(); c.globalAlpha = Math.min(1, b * 1.3);
          drawTaegeuk(c, origin.x, origin.y - 8, 22 * (0.7 + b * 0.35), this.t * 1.3);
          c.restore();
        }
        for (let k = 0; k < 5; k++) {
          const rt = this.t - k * 1.05;
          if (rt < 0 || rt > 0.85) continue;
          const p = rt / 0.85;
          c.strokeStyle = rgba('#ffd166', 0.62 * (1 - p)); c.lineWidth = 2.6;
          c.beginPath(); c.ellipse(origin.x, origin.y - 6, 20 + p * 190, 12 + p * 100, 0, 0, 7); c.stroke();
        }
      },
    };
    return fx;
  }

  if (id === 'songkijeong') {
    // 「베를린의 질주!」 — 월계관 금빛 돌풍 + 5초 공속 +50% · 치명타 +30%
    if (playing) {
      S.buffs.sprint.t = 5.0;
      addFloat(origin.x, origin.y - 44, '공속 +50% · 치명타 +30%', '#ffe27a', 11.5, true);
    }
    const streaks = [];
    for (let i = 0; i < 18; i++) {
      const s1 = Math.abs(Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1;
      const s2 = Math.abs(Math.sin(i * 78.233 + 2.1) * 12543.21) % 1;
      streaks.push({ y: 26 + s1 * 200, len: 60 + s2 * 110, w: 2.4 + s1 * 2.8, lean: -8 + s2 * 14, delay: s1 * 0.55, dur: 0.55 + s2 * 0.3, col: i % 3 === 0 ? '#8fe07a' : '#ffd166' });
    }
    let leafAcc = 0;
    const fx = {
      ...t0, dur: 5.2, streaks, ranRunner: false,
      update(dt) {
        if (this.t < 1.6) {
          leafAcc += dt;
          if (leafAcc > 0.07) {
            leafAcc = 0;
            spawnParticles(30 + Math.random() * (W - 60), 30 + Math.random() * 180, '#ffd166', 2, { spd: 40, life: 0.8, size: 2.6, colors: ['#ffd166', '#8fe07a', '#fff2c4', '#74c46a'], grav: 40 });
          }
        }
      },
      draw(c) {
        for (const s of this.streaks) {
          const tt = this.t - s.delay;
          if (tt < 0 || tt > s.dur) continue;
          const p = tt / s.dur;
          const x = -100 + (W + 200) * p;
          c.save(); c.globalAlpha = Math.sin(Math.min(1, p * 1.15) * Math.PI) * 0.85;
          const g = c.createLinearGradient(x - s.len, s.y, x, s.y + s.lean);
          g.addColorStop(0, 'rgba(255,209,102,0)'); g.addColorStop(0.7, s.col); g.addColorStop(1, '#fff7d8');
          c.strokeStyle = g; c.lineWidth = s.w; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x - s.len, s.y); c.lineTo(x, s.y + s.lean); c.stroke();
          c.restore();
        }
        if (this.t < 1.15) {
          const p = this.t / 1.15;
          const rx = -36 + (W + 76) * p, ry = 150;
          for (let k = 2; k >= 0; k--) {
            c.save(); c.globalAlpha = k === 0 ? 0.95 : 0.22 - k * 0.07;
            drawRunner(c, rx - k * 30, ry, k === 0 ? '#ffe27a' : '#ffd166', this.t);
            c.restore();
          }
        }
      },
    };
    return fx;
  }

  if (id === 'yugwansun') {
    // 「대한독립만세!」 — 태극기를 든 시민 무리가 행군로를 휩쓸며 대량 피해 + 넉백
    const PAL = [
      { top: '#f6f2e6', bottom: '#20202a', acc: '#c0392b' },
      { top: '#e9e4d4', bottom: '#2a2a35', acc: '#7a3b8f' },
      { top: '#f3efe2', bottom: '#3a2a22', acc: '#2f5aa8' },
      { top: '#e4dcc6', bottom: '#1c1c24', acc: '#2f7a4a' },
      { top: '#f7f4ea', bottom: '#2b2430', acc: '#b0362f' },
    ];
    const citizens = [];
    for (let i = 0; i < 10; i++) citizens.push({ off: i * 21, pal: PAL[i % PAL.length], ph: i * 0.9, scale: 0.9 + (i % 3) * 0.08 });
    const marchDur = 2.15;
    const fx = {
      ...t0, dur: 2.55, citizens, marchDur, hit: new Set(), shoutAcc: 0,
      update(dt) {
        const p = Math.min(1, this.t / this.marchDur);
        const head = -70 + p * (PATH_LEN + 230);
        const tail = head - 230;
        for (const e of S.enemies.slice()) {
          if (!e.alive || this.hit.has(e)) continue;
          if (e.dist >= tail && e.dist <= head) {
            this.hit.add(e);
            hitEnemy(e, power * 3.2, { color: '#ffe27a', crit: false, src: 'ult' });
            if (e.alive && !e.boss) moveEnemyDist(e, -26);
            spawnParticles(e.x, e.y, '#ffe27a', 10, { spd: 160, life: 0.4, size: 2.6, colors: ['#ffe27a', '#ff6b6b', '#fff2c4', '#3a7bd5'] });
          }
        }
        this.shoutAcc += dt;
        if (this.shoutAcc > 0.22 && p < 0.95) {
          this.shoutAcc = 0;
          const ci = randInt(this.citizens.length);
          const cd = head - this.citizens[ci].off;
          const cp = pathPos(Math.max(0, cd));
          addFloat(cp.x + (Math.random() - 0.5) * 20, cp.y - 46, '만세!', ci % 2 ? '#ffe27a' : '#ffd0c4', 9.8, false);
        }
      },
      draw(c) {
        const p = Math.min(1, this.t / this.marchDur);
        const head = -70 + p * (PATH_LEN + 230);
        for (let i = this.citizens.length - 1; i >= 0; i--) {
          const ci = this.citizens[i];
          const cd = head - ci.off;
          if (cd < -10 || cd > PATH_LEN + 90) continue;
          let pos;
          if (cd < 0) pos = { x: PATH_PTS[0][0] + cd, y: PATH_PTS[0][1] };
          else if (cd > PATH_LEN) pos = { x: 344 + (cd - PATH_LEN), y: 192 };
          else pos = pathPos(cd);
          drawCitizen(c, pos.x, pos.y, ci, this.t, ci.scale);
        }
        // 선두 돌풍
        if (p < 1) {
          const hp = pathPos(Math.max(0, Math.min(PATH_LEN, head)));
          c.save(); c.globalAlpha = 0.5 * (1 - p * 0.5);
          c.strokeStyle = '#ffe27a'; c.lineWidth = 2.2;
          c.beginPath(); c.ellipse(hp.x, hp.y, 26, 10, 0, 0, 7); c.stroke();
          c.restore();
        }
      },
    };
    return fx;
  }

  if (id === 'kimjwajin') {
    // 「모두 돌격하라!」 — 독립군 분대 약 2초 소환, 맵 전체 집중 총격
    const spots = [[50, 92], [116, 207], [178, 96], [244, 188], [306, 90], [340, 170]];
    const soldiers = spots.map(([x, y], i) => ({ x, y, i, flash: 0 }));
    const volleyGap = 0.155;
    const fx = {
      ...t0, dur: 2.45, soldiers, acc: 0.1, volleys: 0, totalVolleys: 13,
      update(dt) {
        this.acc += dt;
        while (this.acc >= volleyGap && this.volleys < this.totalVolleys) {
          this.acc -= volleyGap; this.volleys++;
          const alive = S.enemies.filter((e) => e.alive);
          for (const s of this.soldiers) {
            s.flash = 1;
            const ox = s.x + 20, oy = s.y - 30;
            if (alive.length) {
              const tgt = alive[randInt(alive.length)];
              S.bullets.push({ type: 'tracer', x0: ox, y0: oy, x1: tgt.x, y1: tgt.y, t: 0, dur: 0.075, color: this.volleys % 2 ? '#ffe27a' : '#ffb45c', w: 2 });
              hitEnemy(tgt, power * 0.24, { color: '#ffe9a8', src: 'ult' });
            } else {
              const tx = 40 + Math.random() * (W - 80), ty = 40 + Math.random() * 160;
              S.bullets.push({ type: 'tracer', x0: ox, y0: oy, x1: tx, y1: ty, t: 0, dur: 0.075, color: '#ffe27a', w: 1.8 });
            }
          }
          S.shake = Math.max(S.shake, 4.5);
          sfx.ultVolley();
        }
        for (const s of this.soldiers) if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 9);
      },
      draw(c) {
        const app = Math.min(1, this.t / 0.16);
        const out = Math.min(1, Math.max(0, (this.dur - this.t) / 0.3));
        const alpha = Math.min(app, out);
        c.save(); c.globalAlpha = alpha;
        for (const s of this.soldiers) drawSoldier(c, s.x, s.y, 0.92 + app * 0.08 + (1 - out) * 0.1, s.flash, s.i, this.t);
        c.restore();
        // 소환진
        for (const s of this.soldiers) {
          c.save(); c.globalAlpha = 0.45 * alpha * (1 - app * 0.6 + 0.2 * Math.sin(this.t * 10 + s.i));
          c.strokeStyle = '#ffb23e'; c.lineWidth = 1.8;
          c.beginPath(); c.ellipse(s.x, s.y + 2, 21, 7, 0, 0, 7); c.stroke(); c.restore();
        }
      },
    };
    return fx;
  }
  return null;
}

/* 유닛/시민/러너 그리기 헬퍼 */
function drawCitizen(c, x, y, ci, t, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 1, 11, 4, 0, 0, 7); c.fill();
  // 치마/바지
  c.fillStyle = ci.pal.bottom;
  c.beginPath(); c.moveTo(-8, 0); c.lineTo(-5, -15); c.lineTo(5, -15); c.lineTo(8, 0); c.closePath(); c.fill();
  // 저고리
  c.fillStyle = ci.pal.top;
  c.beginPath(); c.moveTo(-7, -14); c.quadraticCurveTo(0, -18, 7, -14); c.lineTo(6, -26); c.quadraticCurveTo(0, -30, -6, -26); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(40,30,20,.4)'; c.lineWidth = 0.9; c.stroke();
  // 고름
  c.strokeStyle = ci.pal.acc; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -22); c.lineTo(-4 + Math.sin(t * 7 + ci.ph) * 2, -14); c.stroke();
  // 머리
  c.fillStyle = '#f2c9a4'; c.beginPath(); c.arc(0, -32, 5.4, 0, 7); c.fill();
  c.fillStyle = '#201812'; c.beginPath(); c.arc(0, -34, 5.6, Math.PI, 0); c.fill();
  c.beginPath(); c.arc(0, -37.5, 2.8, 0, 7); c.fill();
  // 팔 + 태극기
  const wave = Math.sin(t * 9 + ci.ph) * 2.4;
  c.strokeStyle = '#e9c49e'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(5, -24); c.lineTo(12, -32 + wave); c.stroke();
  const px = 12, py = -30 + wave;
  c.strokeStyle = '#7a5a32'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(px, py + 8); c.lineTo(px + 3, py - 24); c.stroke();
  drawTaegeukgi(c, px + 3, py - 24, 24, 16, { time: t * 2.2 + ci.ph, amp: 1.25 });
  // 다른 팔 (만세)
  c.strokeStyle = '#e9c49e'; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-5, -24); c.lineTo(-11, -36 + Math.sin(t * 10 + ci.ph) * 2); c.stroke();
  c.restore();
}

function drawRunner(c, x, y, col, t) {
  c.save(); c.translate(x, y);
  c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
  // 잔상 스피드 라인
  c.globalAlpha *= 0.55; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-18, -28); c.lineTo(-52, -28); c.moveTo(-16, -12); c.lineTo(-60, -12); c.moveTo(-18, 4); c.lineTo(-44, 4); c.stroke();
  c.globalAlpha /= 0.55;
  const sw = Math.sin(t * 24);
  // 머리
  c.beginPath(); c.arc(2, -30, 7, 0, 7); c.fill();
  // 월계관
  c.strokeStyle = '#74c46a'; c.lineWidth = 2.4; c.beginPath(); c.arc(2, -32, 7.6, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  c.strokeStyle = col;
  // 몸통
  c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, -22); c.lineTo(-4, -2); c.stroke();
  // 팔
  c.lineWidth = 4.2;
  c.beginPath(); c.moveTo(-1, -18); c.lineTo(9 * sw, -10); c.lineTo(12 * sw + 4, -1); c.stroke();
  c.beginPath(); c.moveTo(-1, -18); c.lineTo(-10 * sw, -10); c.lineTo(-12 * sw, -2); c.stroke();
  // 다리
  c.lineWidth = 4.8;
  c.beginPath(); c.moveTo(-4, -2); c.lineTo(8 * sw, 8); c.lineTo(10 * sw - 2, 20); c.stroke();
  c.beginPath(); c.moveTo(-4, -2); c.lineTo(-10 * sw, 8); c.lineTo(-12 * sw + 2, 20); c.stroke();
  c.restore();
}

function drawSoldier(c, x, y, scale, flash, idx, t) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 2, 12, 4.5, 0, 0, 7); c.fill();
  // 다리
  c.fillStyle = '#3c4a30'; c.fillRect(-6, -12, 4.6, 13); c.fillRect(1.4, -12, 4.6, 13);
  // 군복 상의
  c.fillStyle = '#566a44';
  c.beginPath(); c.moveTo(-9, -12); c.lineTo(-8, -34); c.lineTo(8, -34); c.lineTo(9, -12); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(15,22,10,.6)'; c.lineWidth = 1.2; c.stroke();
  // 탄띠 + 벨트
  c.strokeStyle = '#6d4f2c'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-7, -33); c.lineTo(7, -14); c.stroke();
  c.fillStyle = '#6d4f2c'; c.fillRect(-9, -20, 18, 3.2);
  // 머리
  c.fillStyle = '#e9b88f'; c.beginPath(); c.arc(0, -40, 6.2, 0, 7); c.fill();
  // 군모
  c.fillStyle = '#3f4e33'; c.beginPath(); c.arc(0, -42, 7.2, Math.PI, 0); c.fill();
  c.fillRect(-7.2, -43.4, 14.4, 3.2);
  c.fillStyle = '#ffd166'; c.beginPath(); c.arc(0, -45.4, 1.8, 0, 7); c.fill();
  // 장총
  c.strokeStyle = '#7a4b27'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -24); c.lineTo(8, -27); c.stroke();
  c.strokeStyle = '#d5dde8'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(6, -26.5); c.lineTo(21, -31); c.stroke();
  // 총구 섬광
  if (flash > 0) {
    c.save(); c.globalAlpha = Math.min(1, flash * 1.4); c.fillStyle = '#ffe98a'; c.shadowColor = '#ffb43d'; c.shadowBlur = 10;
    c.beginPath();
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + t * 20; const r = i % 2 ? 2.6 : 7.2 * flash; c.lineTo(23 + Math.cos(an) * r, -31 + Math.sin(an) * r); }
    c.closePath(); c.fill(); c.restore();
  }
  c.restore();
}

/* ── 필살기 컷인 배너 ── */
function drawCutin(c) {
  const cu = S.cutin;
  if (!cu) return;
  const hero = HEROES[cu.heroId];
  if (!hero) return;
  const R = ROLES[hero.role];
  const p = cu.t / cu.dur;
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const inP = Math.min(1, p / 0.13);
  const outP = p > 0.64 ? (p - 0.64) / 0.26 : 0;
  const off = (1 - ease(inP)) * 440 - ease(outP) * 440;
  const y = 30, h = 62;
  c.save();
  c.globalAlpha = Math.min(1, inP * 1.4) * (1 - outP * 0.5);
  c.translate(off, 0);
  // 배경 리본 (기울어진 띠)
  const bgGrad = c.createLinearGradient(0, y, W, y + h);
  bgGrad.addColorStop(0, 'rgba(70,16,20,.96)');
  bgGrad.addColorStop(0.45, 'rgba(20,14,28,.96)');
  bgGrad.addColorStop(1, 'rgba(16,18,34,.96)');
  c.fillStyle = bgGrad;
  c.beginPath(); c.moveTo(-30, y + 4); c.lineTo(W + 30, y - 6); c.lineTo(W + 30, y + h - 4); c.lineTo(-30, y + h + 6); c.closePath(); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-30, y + 4); c.lineTo(W + 30, y - 6); c.stroke();
  c.beginPath(); c.moveTo(-30, y + h + 6); c.lineTo(W + 30, y + h - 4); c.stroke();
  c.strokeStyle = 'rgba(255,209,102,.3)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-30, y + 10); c.lineTo(W + 30, y); c.stroke();
  // 속도선
  c.strokeStyle = 'rgba(255,226,122,.4)'; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const ly = y + 12 + i * 12;
    const lx = ((S.time * 900 + i * 90) % (W + 120)) - 60;
    c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + 42, ly - 1.5); c.stroke();
  }
  // 초상 프레임
  const px = 20, py = y + 7, ps = 48;
  c.save();
  rr(c, px, py, ps, ps, 11); c.clip();
  const pg = c.createRadialGradient(px + ps * 0.35, py + ps * 0.3, 4, px + ps / 2, py + ps / 2, ps * 0.7);
  pg.addColorStop(0, R.light); pg.addColorStop(0.5, R.color); pg.addColorStop(1, R.deep);
  c.fillStyle = pg; c.fillRect(px, py, ps, ps);
  drawHeroArt(c, hero.id, px + ps / 2, py + ps / 2 + 2, ps * 1.08, { time: S.time });
  c.restore();
  c.strokeStyle = '#ffe27a'; c.lineWidth = 2.4; rr(c, px, py, ps, ps, 11); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; rr(c, px + 1.5, py + 1.5, ps - 3, ps - 3, 9); c.stroke();
  // 텍스트
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillStyle = R.light; c.font = `800 9.5px ${FONT}`;
  c.fillText(`${R.glyph} ${R.name} · 영웅 필살기`, px + ps + 10, y + 17);
  const full = `${hero.name} — ${hero.ult.name}`;
  let fs = 18.5;
  c.font = `900 ${fs}px ${SERIF}`;
  if (c.measureText(full).width > W - (px + ps + 16) - 10) { fs = 15; c.font = `900 ${fs}px ${SERIF}`; }
  c.lineWidth = 4; c.strokeStyle = 'rgba(6,8,16,.9)';
  c.strokeText(full, px + ps + 10, y + 39);
  c.fillStyle = '#fff6dc';
  c.fillText(full, px + ps + 10, y + 39);
  c.strokeStyle = 'rgba(255,180,70,.55)'; c.lineWidth = 1; c.strokeText(full, px + ps + 10, y + 39);
  c.restore();
}

/* ── 전장 필살기 이펙트 렌더 ── */
function drawUltFx(c) {
  for (const f of S.ultFx) if (f.draw) f.draw(c);
}
/* ══════════════════════ 8. HUD 동기화 ══════════════════════ */
function syncHud() {
  const chDef = getChapter(S.chapter);
  setTxt('chap-num', `제${S.chapter}장`);
  setTxt('chap-title', chDef.title);
  setTxt('org-badge', chDef.era);
  const total = S.timeline.length || 1;
  const aliveN = S.enemies.filter((e) => e.alive).length;
  const prog = S.waveState === 'active' ? Math.max(0, Math.min(1, (S.spawnIdx - aliveN) / total)) : 1;
  const pct = Math.max(0, Math.min(1, ((S.waveInChapter - 1) + (S.waveState === 'active' ? prog : 1)) / 4));
  const pw = (pct * 100).toFixed(1) + '%';
  if (hudCache.wf !== pw) { hudCache.wf = pw; const e = el('wave-fill'); if (e) e.style.width = pw; }
  setTxt('wave-label', `웨이브 ${S.wave}/16 · ${S.waveInChapter}/4`);
  const hpP = (S.hp / S.maxHp * 100).toFixed(0) + '%';
  if (hudCache.hp !== hpP) {
    hudCache.hp = hpP;
    const hf = el('hp-fill'); if (hf) { hf.style.width = hpP; hf.classList.toggle('low', S.hp <= S.maxHp * 0.35); }
  }
  setTxt('hp-num', String(S.hp));
  setTxt('gold-num', String(S.gold));
  const cost = recruitCost();
  const full = !S.units.includes(null);
  setTxt('recruit-cost', full ? '자리 없음' : `💰 ${cost}`);
  const off = full || S.gold < cost;
  if (hudCache.rco !== off) { hudCache.rco = off; const b = el('btn-recruit'); if (b) b.classList.toggle('off', off); }
  const upRaw = topUltPct();
  const readyHeroes = heroesOnBoard().some((u) => u.ult >= 100);
  const ultReady = readyHeroes || S.skill >= 100;
  const btnPct = Math.max(upRaw, Math.floor(S.skill));
  if (hudCache.uv !== btnPct + '|' + ultReady) {
    hudCache.uv = btnPct + '|' + ultReady;
    const f = el('ult-fill'); if (f) f.style.width = Math.min(100, btnPct) + '%';
    setTxt('ult-pct', btnPct + '%');
    const b = el('btn-ult'); if (b) b.classList.toggle('ready', ultReady);
  }
  const pairs = mergePairCount();
  if (hudCache.pairs !== pairs) {
    hudCache.pairs = pairs;
    setTxt('tidy-count', String(pairs));
    const b = el('btn-tidy'); if (b) b.classList.toggle('ready', pairs > 0);
  }
  if (S.boss && S.boss.alive) {
    if (hudCache.bossShown !== true) { hudCache.bossShown = true; const e = el('boss-bar'); if (e) e.classList.remove('hidden'); const st = el('stage'); if (st) st.classList.add('boss-on'); }
    setTxt('boss-name', S.boss.name);
    const bp = Math.max(0, S.boss.hp / S.boss.maxHp * 100).toFixed(1) + '%';
    if (hudCache.bp !== bp) {
      hudCache.bp = bp;
      const bf = el('boss-fill'); if (bf) bf.style.width = bp;
      setTxt('boss-hp-txt', `${Math.ceil(S.boss.hp)} / ${S.boss.maxHp}`);
    }
  } else if (hudCache.bossShown !== false) {
    hudCache.bossShown = false;
    const e = el('boss-bar'); if (e) e.classList.add('hidden');
    const st = el('stage'); if (st) st.classList.remove('boss-on');
  }
  setTxt('btn-speed', S.speed === 2 ? '2×' : '1×');
  const mm = sfx.muted ? '🔇' : '🔊';
  if (hudCache['t_btn-mute'] !== mm) { hudCache['t_btn-mute'] = mm; const b = el('btn-mute'); if (b) b.textContent = mm; }
  const autoKey = (save.autoUlt ? 'on' : 'off');
  if (hudCache.auto !== autoKey) {
    hudCache.auto = autoKey;
    const b = el('btn-auto');
    if (b) { b.textContent = save.autoUlt ? '자동' : '수동'; b.classList.toggle('auto-on', save.autoUlt); b.classList.toggle('auto-off', !save.autoUlt); }
  }
}

/* ══════════════════════ 9. 시뮬레이션 루프 ══════════════════════ */
function update(raw) {
  S.realTime += raw;
  S.time += raw;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - raw * 26);
  if (S.flash > 0) S.flash = Math.max(0, S.flash - raw * 2.2);
  if (S.homeFlash > 0) S.homeFlash = Math.max(0, S.homeFlash - raw * 2.6);
  if (S.headline) { S.headline.t -= raw; if (S.headline.t <= 0) S.headline = null; }
  if (S.bossAlertT > 0) { S.bossAlertT -= raw; if (S.bossAlertT <= 0) hideBossAlert(); }
  if (S.coachT > 0) { S.coachT -= raw; if (S.coachT <= 0) { S.coachT = 0; const c = el('coach'); if (c) c.classList.add('hidden'); } }
  if (S.cutin) { S.cutin.t += raw; if (S.cutin.t >= S.cutin.dur) S.cutin = null; }

  if (S.phase === 'preview') {
    for (const e of S.enemies) if (e.hitT > 0) e.hitT = Math.max(0, e.hitT - raw);
    updateFx(raw);
    if (S.previewData) {
      S.previewData.t -= raw;
      if (S.previewData.t <= 0) endPreview();
    }
    syncHud();
    return;
  }

  if (S.phase === 'playing') {
    if (S.buffs.command.t > 0) S.buffs.command.t = Math.max(0, S.buffs.command.t - raw);
    if (S.buffs.sprint.t > 0) S.buffs.sprint.t = Math.max(0, S.buffs.sprint.t - raw);
    for (let i = S.timers.length - 1; i >= 0; i--) {
      const tm = S.timers[i];
      tm.t -= raw;
      if (tm.t <= 0) {
        S.timers.splice(i, 1);
        tm.fn();
        if (S.phase !== 'playing') break;
      }
    }
  }
  if (S.phase === 'playing') {
    if (S.slowmoT > 0) { S.slowmoT -= raw; if (S.slowmoT <= 0) S.timeScale = 1; }
    if (S.waveState === 'bossdown') {
      S.bossDownT -= raw;
      if (S.bossDownT <= 0) {
        S.timeScale = 1; S.slowmoT = 0;
        S.waveState = 'cut';
        const def = waveDef();
        if (def.bossWave && S.waveInChapter < getChapter(S.chapter).waves.length) midBossCutScene();
        else chapterClearScene();
      }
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
      spawnBoss(r.boss, r.hp, r.maxHp);
    }
  }
  updateUnits(dt);
  updateEnemies(dt);
  if (S.phase !== 'playing') return;
  updateFx(dt);
  S.enemies = S.enemies.filter((e) => e.alive);
}

function updateFx(dt) {
  updateUltFx(dt);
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

/* ══════════════════════ 10. 이펙트 스포너 ══════════════════════ */
function addFloat(x, y, text, color = '#fff', size = 10, big = false) {
  if (S.texts.length > 72) S.texts.shift();
  x = Math.max(34, Math.min(W - 34, x));
  y = Math.max(20, Math.min(H - 14, y));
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
  if (S.parts.length > 460) S.parts.splice(0, S.parts.length - 460);
}

/* ══════════════════════ 11. 렌더링 ══════════════════════ */
function setupCanvas() {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fitCanvasCss();
}
function fitCanvasCss() {
  const st = el('stage');
  if (!st) return;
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
  let seed = 17;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 54; i++) {
    const x = rnd() * W, y = rnd() * 58;
    c.fillStyle = `rgba(241,227,191,${0.12 + rnd() * 0.45})`;
    c.fillRect(x, y, 1.3, 1.3);
  }
  const mg = c.createRadialGradient(64, 30, 2, 64, 30, 44);
  mg.addColorStop(0, 'rgba(241,227,191,.3)'); mg.addColorStop(1, 'rgba(241,227,191,0)');
  c.fillStyle = mg; c.beginPath(); c.arc(64, 30, 44, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f1e3bf'; c.beginPath(); c.arc(64, 30, 12, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(15,22,40,.3)'; c.beginPath(); c.arc(59, 27, 10, 0, Math.PI * 2); c.fill();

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
  c.fillStyle = 'rgba(255,190,100,.5)';
  c.fillRect(96, 44, 4, 4); c.fillRect(112, 44, 4, 4); c.fillRect(168, 44, 3.5, 3.5); c.fillRect(242, 45, 3.5, 3.5);

  const gg = c.createLinearGradient(0, 52, 0, BF_H);
  gg.addColorStop(0, '#0c1426'); gg.addColorStop(0.55, '#0a1120'); gg.addColorStop(1, '#070c18');
  c.fillStyle = gg; c.fillRect(0, 54, W, BF_H - 54);
  c.strokeStyle = 'rgba(255,255,255,.025)'; c.lineWidth = 1;
  for (let y = 66; y < BF_H; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = 60 + rnd() * (BF_H - 70); c.fillStyle = `rgba(201,162,75,${0.03 + rnd() * 0.05})`; c.fillRect(x, y, 2, 2); }

  const baseY = 228;
  roof(46, baseY, 92, 22, '#0b1324');
  roof(144, baseY, 104, 20, '#0c1528');
  roof(246, baseY, 96, 22, '#0b1324');
  roof(336, baseY, 82, 19, '#0c1528');
  c.fillStyle = '#0a1120'; c.fillRect(0, baseY + 3, W, BF_H - baseY - 3);
  for (const [wx, wy] of [[38, 239], [60, 239], [132, 240], [158, 240], [232, 239], [258, 239], [326, 240]]) {
    c.fillStyle = 'rgba(255,190,105,.45)'; c.fillRect(wx, wy, 7, 5);
    c.fillStyle = 'rgba(20,14,8,.8)'; c.fillRect(wx + 3, wy, 1, 5);
  }
  const fg = c.createLinearGradient(0, 150, 0, BF_H);
  fg.addColorStop(0, 'rgba(8,12,24,0)'); fg.addColorStop(1, 'rgba(6,9,18,.55)');
  c.fillStyle = fg; c.fillRect(0, 150, W, BF_H - 150);
}

function drawBattlefield(c) {
  c.drawImage(bg, 0, 0, W, BF_H);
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
  const lg = c.createRadialGradient(hx - 30, roofY + 8, 1, hx - 30, roofY + 8, 20);
  lg.addColorStop(0, 'rgba(255,170,80,.55)'); lg.addColorStop(1, 'rgba(255,170,80,0)');
  c.fillStyle = lg; c.beginPath(); c.arc(hx - 30, roofY + 8, 20, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffb45c'; rr(c, hx - 33, roofY + 4, 6, 8, 2); c.fill();
  c.font = `700 10px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 3; c.strokeStyle = 'rgba(8,10,18,.9)'; c.strokeText('근거지', hx, roofY + 46);
  c.fillStyle = '#f1e3bf'; c.fillText('근거지', hx, roofY + 46);
  if (S.homeFlash > 0) {
    c.fillStyle = `rgba(214,69,65,${0.5 * S.homeFlash})`;
    rr(c, hx - 32, roofY - 16, 64, 70, 6); c.fill();
  }
}

/* ── 적 ── */
function drawEnemies(c) {
  for (const e of S.enemies) {
    if (!e.alive) continue;
    const stunned = e.stunT > 0 || e.boundT > 0;
    const bob = stunned ? 0 : Math.sin(S.time * 7 + e.seed) * 1.3;
    const ex = e.x, ey = e.y + bob, r = e.r;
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
      c.fillStyle = e.color;
      c.beginPath(); c.moveTo(0, -r * 0.2); c.quadraticCurveTo(r * 0.85, r * 0.1, r * 0.68, r * 0.9);
      c.lineTo(-r * 0.68, r * 0.9); c.quadraticCurveTo(-r * 0.85, r * 0.1, 0, -r * 0.2); c.closePath(); c.fill();
      c.fillStyle = '#e2bb92'; c.beginPath(); c.arc(0, -r * 0.42, r * 0.38, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#241c3c'; c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.84, r * 0.2, 0, 0, Math.PI * 2); c.fill();
      rr(c, -r * 0.42, -r * 1.06, r * 0.84, r * 0.46, r * 0.14); c.fill();
      c.fillStyle = acc; c.fillRect(-r * 0.42, -r * 0.76, r * 0.84, r * 0.12);
      c.fillStyle = 'rgba(192,132,252,.95)'; c.beginPath(); c.arc(r * 0.62, r * 0.25, r * 0.16, 0, Math.PI * 2); c.fill();
    } else {
      // 순사 · 헌병 · 보병 · 장교 · 보스
      c.fillStyle = e.color; rr(c, -r * 0.72, -r * 0.15, r * 1.44, r * 1.12, r * 0.28); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-r * 0.72, r * 0.36, r * 1.44, 2.4);
      c.fillStyle = acc; c.fillRect(-r * 0.72, r * 0.24, r * 1.44, 2.2);
      c.fillStyle = '#e2bb92'; c.beginPath(); c.arc(0, -r * 0.52, r * 0.5, 0, Math.PI * 2); c.fill();
      if (e.type === 'soldier') {
        // 철모
        c.fillStyle = '#4a5638';
        c.beginPath(); c.arc(0, -r * 0.7, r * 0.62, Math.PI, 0); c.fill();
        c.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 0.2);
        c.fillStyle = '#e6b94a'; c.beginPath(); c.arc(0, -r * 0.92, r * 0.13, 0, 7); c.fill();
        // 소총
        c.strokeStyle = '#c6cedb'; c.lineWidth = Math.max(1.6, r * 0.13); c.beginPath(); c.moveTo(r * 0.3, r * 0.5); c.lineTo(r * 0.95, -r * 0.45); c.stroke();
      } else if (e.type === 'officer') {
        c.fillStyle = '#2f3a2c';
        rr(c, -r * 0.62, -r * 1.08, r * 1.24, r * 0.48, r * 0.14); c.fill();
        c.fillStyle = '#e6b94a'; c.fillRect(-r * 0.62, -r * 0.74, r * 1.24, r * 0.17); c.fill();
        c.fillStyle = '#0c1018'; rr(c, -r * 0.78, -r * 0.68, r * 1.3, r * 0.16, 2); c.fill();
        // 군도
        c.strokeStyle = '#d5dde8'; c.lineWidth = Math.max(1.8, r * 0.14); c.beginPath(); c.moveTo(r * 0.45, r * 0.2); c.lineTo(r * 1.0, -r * 0.75); c.stroke();
      } else {
        c.fillStyle = e.type === 'mp' ? '#3f3320' : e.type === 'boss' ? '#1d1526' : '#232f4c';
        rr(c, -r * 0.6, -r * 1.06, r * 1.2, r * 0.46, r * 0.12); c.fill();
        c.fillStyle = e.type === 'mp' ? '#c0392b' : acc; c.fillRect(-r * 0.6, -r * 0.72, r * 1.2, r * 0.18);
        c.fillStyle = '#0c1018'; rr(c, -r * 0.72, -r * 0.64, r * 1.44, r * 0.16, 2); c.fill();
      }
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
    // 속박 (남자현 · 제어) — 붉은 띠
    if (e.boundT > 0) {
      c.save(); c.strokeStyle = `rgba(255,70,60,${0.75 + 0.25 * Math.sin(S.time * 14 + e.seed)})`; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(e.x - r * 0.9, ey - r * 0.7); c.lineTo(e.x + r * 0.9, ey + r * 0.7); c.moveTo(e.x + r * 0.9, ey - r * 0.7); c.lineTo(e.x - r * 0.9, ey + r * 0.7); c.stroke();
      c.restore();
    }
    // 방어 파괴 표시 (깨진 방패)
    if (e.vulnT > 0) {
      c.save(); c.translate(e.x - r - 4, ey - r - 6);
      c.fillStyle = 'rgba(255,150,90,.9)'; c.strokeStyle = '#ffe2b8'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(-4.5, -5); c.lineTo(4.5, -5); c.lineTo(4.5, 1); c.lineTo(0, 6); c.lineTo(-4.5, 1); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#3a1a10'; c.beginPath(); c.moveTo(-1, -5); c.lineTo(1.5, 0); c.lineTo(-1.5, 2); c.stroke();
      c.restore();
    }
    // 출혈 표시
    if (e.bleed) {
      c.fillStyle = '#ff3b30';
      c.beginPath(); c.arc(e.x + r + 4, ey - r - 4 + Math.sin(S.time * 8) * 1.5, 2.4, 0, 7); c.fill();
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
      const bw = e.boss ? 60 : 24, bh = e.boss ? 4.5 : 3;
      const bx = e.x - bw / 2, by = ey - r - (e.boss ? 21 : 14);
      c.fillStyle = 'rgba(4,7,14,.8)'; rr(c, bx - 1, by - 1, bw + 2, bh + 2, 2); c.fill();
      c.fillStyle = e.boss ? '#ff8a3d' : '#ff5d57';
      rr(c, bx, by, Math.max(2, bw * Math.max(0, e.hp / e.maxHp)), bh, 1.4); c.fill();
    }
    if (e.boss) {
      c.font = `700 9.5px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 3; c.strokeStyle = 'rgba(6,8,16,.92)'; c.strokeText(`보스 ${e.name}`, e.x, ey - r - 29);
      c.fillStyle = '#ffd166'; c.fillText(`보스 ${e.name}`, e.x, ey - r - 29);
    }
  }
}

/* ── 탄환/투척물 ── */
function drawBullets(c) {
  for (const b of S.bullets) {
    const p = Math.min(1, b.t / b.dur);
    if (b.type === 'tracer' || b.type === 'beam') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      const tp = Math.max(0, p - (b.type === 'tracer' ? 0.55 : 0.3));
      const tx = b.x0 + (b.x1 - b.x0) * tp, ty = b.y0 + (b.y1 - b.y0) * tp;
      c.save(); c.lineCap = 'round'; c.lineWidth = (b.w || 2.4) * (b.type === 'beam' ? (1 - p * 0.5) : 1);
      c.strokeStyle = b.type === 'beam' ? rgba(b.color, 0.85 * (1 - p * 0.6)) : b.color;
      if (b.type === 'tracer') { c.shadowColor = b.color; c.shadowBlur = 10; }
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke(); c.restore();
    } else if (b.type === 'arrow') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      const ang = Math.atan2(b.y1 - b.y0, b.x1 - b.x0);
      const tp = Math.max(0, p - 0.45);
      const tx = b.x0 + (b.x1 - b.x0) * tp, ty = b.y0 + (b.y1 - b.y0) * tp;
      c.save(); c.lineCap = 'round'; c.strokeStyle = b.color; c.lineWidth = b.w || 2.2;
      c.shadowColor = b.color; c.shadowBlur = b.w > 2.6 ? 10 : 0;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke();
      c.translate(hx, hy); c.rotate(ang); c.shadowBlur = 0;
      c.fillStyle = '#fffbe8'; c.beginPath(); c.moveTo(5, 0); c.lineTo(-2, -3.2); c.lineTo(-2, 3.2); c.closePath(); c.fill();
      c.restore();
    } else if (b.type === 'orb') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      c.save(); c.shadowColor = b.color; c.shadowBlur = 12;
      c.fillStyle = b.color; c.beginPath(); c.arc(hx, hy, 5.2, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(hx - 1.4, hy - 1.4, 2, 0, 7); c.fill();
      c.restore();
    } else if (b.type === 'web') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      c.save(); c.strokeStyle = rgba(b.color, 0.7); c.lineWidth = 1.6;
      const ang = Math.atan2(b.y1 - b.y0, b.x1 - b.x0);
      c.beginPath(); c.moveTo(b.x0, b.y0);
      const segs = 12;
      for (let i = 1; i <= segs; i++) {
        const q = i / segs * p;
        const wig = Math.sin(q * 20 + S.time * 18) * 1.6;
        c.lineTo(b.x0 + (b.x1 - b.x0) * q + Math.cos(ang + 1.57) * wig, b.y0 + (b.y1 - b.y0) * q + Math.sin(ang + 1.57) * wig);
      }
      c.stroke();
      c.translate(hx, hy); c.rotate(S.time * 4);
      c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.moveTo(-5.5, 0); c.lineTo(5.5, 0); c.moveTo(0, -5.5); c.lineTo(0, 5.5); c.stroke();
      c.restore();
    } else if (b.type === 'flag') {
      const hx = b.x0 + (b.x1 - b.x0) * p, hy = b.y0 + (b.y1 - b.y0) * p;
      c.save(); c.translate(hx, hy);
      c.fillStyle = b.color; c.beginPath(); c.moveTo(6, 0); c.lineTo(-5, -4.5); c.lineTo(-2, 0); c.lineTo(-5, 4.5); c.closePath(); c.fill();
      c.restore();
    } else if (b.type === 'slash') {
      const mx = (b.x0 + b.x1) / 2 + (b.y1 - b.y0) * 0.14, my = (b.y0 + b.y1) / 2 - Math.abs(b.x1 - b.x0) * 0.14;
      c.save(); c.globalAlpha = 1 - p; c.strokeStyle = b.color; c.lineCap = 'round';
      c.lineWidth = (b.w || 3) * (1 - p * 0.5); c.shadowColor = b.color; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(b.x0, b.y0); c.quadraticCurveTo(mx, my, b.x1, b.y1); c.stroke();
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

/* ── 유닛 ── */
function drawUnitDisc(c, u, x, y, r, o = {}) {
  const R = ROLES[u.role];
  const g = u.grade;
  const isHero = g === 4;
  c.save(); c.translate(x, y);
  if (isHero) {
    const ar = r + 9 + Math.sin(S.time * 4 + (u.uid || 0)) * 1.5;
    const ag = c.createRadialGradient(0, 0, r * 0.5, 0, 0, ar + 8);
    ag.addColorStop(0, rgba('#ffe27a', 0.42)); ag.addColorStop(1, rgba('#ffe27a', 0));
    c.fillStyle = ag; c.beginPath(); c.arc(0, 0, ar + 8, 0, Math.PI * 2); c.fill();
  }
  if (o.mergeable && !o.sel) {
    c.strokeStyle = `rgba(255,209,102,${0.25 + 0.45 * (0.5 + 0.5 * Math.sin(S.time * 6))})`;
    c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r + 4.5, 0, Math.PI * 2); c.stroke();
  }
  const gbg = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
  gbg.addColorStop(0, R.light); gbg.addColorStop(0.5, R.color); gbg.addColorStop(1, R.deep);
  c.fillStyle = gbg; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r - 1.2, 0, Math.PI * 2); c.clip();
  if (isHero) drawHeroArt(c, u.heroId, 0, r * 0.06, r * 2.12, { time: S.time });
  else drawGradeAvatar(c, u.role, g, 0, r * 0.06, r * 2.02);
  c.restore();
  const borderCol = g === 1 ? '#a9b2c7' : g === 2 ? '#cfe6ff' : g === 3 ? '#ffd166' : '#ffe27a';
  c.strokeStyle = 'rgba(8,10,20,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = borderCol; c.lineWidth = g >= 4 ? 3 : g === 3 ? 2.6 : 2; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  if (g === 3) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r - 3.2, 0, Math.PI * 2); c.stroke(); }
  if (isHero) {
    c.strokeStyle = 'rgba(255,240,190,.8)'; c.lineWidth = 1.2; c.setLineDash([3, 3]);
    c.beginPath(); c.arc(0, 0, r + 2.4, S.time * 1.1, S.time * 1.1 + Math.PI * 2); c.stroke(); c.setLineDash([]);
  }
  if (isHero && !o.ghost) {
    const gr = r + 5.4;
    const pct = Math.max(0, Math.min(1, (u.ult || 0) / 100));
    const full = pct >= 1;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(6,8,16,.78)'; c.lineWidth = 3.8; c.beginPath(); c.arc(0, 0, gr, 0, 7); c.stroke();
    c.strokeStyle = full ? `rgba(255,230,130,${0.8 + 0.2 * Math.sin(S.time * 12)})` : '#ffd166';
    c.lineWidth = full ? 4 : 3.2;
    if (full) { c.shadowColor = '#ffd166'; c.shadowBlur = 12; }
    c.beginPath(); c.arc(0, 0, gr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, pct)); c.stroke();
    c.shadowBlur = 0;
    if (full) {
      for (let i = 0; i < 4; i++) {
        const an = S.time * 2 + i * Math.PI / 2;
        c.fillStyle = 'rgba(255,242,190,.95)';
        c.beginPath(); c.arc(Math.cos(an) * (r + 9), Math.sin(an) * (r + 9), 1.9 + 0.8 * Math.sin(S.time * 14 + i), 0, 7); c.fill();
      }
    }
  }
  c.restore();
}

function drawUnit(c, u, cx, cy, o = {}) {
  const pcy = cy - 8;
  let scale = 1;
  if (u.spawnT > 0) scale *= 0.72 + 0.28 * (1 - u.spawnT / 0.35);
  if (u.popT > 0) { const p = 1 - u.popT / 0.45; scale *= 1 + Math.sin(Math.min(1, p) * Math.PI) * 0.3; }
  // 버프 오라
  if (!o.ghost && (S.buffs.command.t > 0 || S.buffs.sprint.t > 0)) {
    const col = S.buffs.sprint.t > 0 ? '#8fe07a' : '#ffd166';
    c.save(); c.strokeStyle = rgba(col, 0.45 + 0.3 * Math.sin(S.time * 8 + u.uid)); c.lineWidth = 2;
    c.beginPath(); c.arc(cx, pcy, 24 + 10 + Math.sin(S.time * 6 + u.uid) * 1.5, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  // 필살기 준비 반짝임
  if (!o.ghost && u.grade === 4 && u.ult >= 100) {
    c.save(); c.strokeStyle = `rgba(255,226,122,${0.35 + 0.45 * (0.5 + 0.5 * Math.sin(S.time * 10))})`; c.lineWidth = 2.4;
    c.shadowColor = '#ffd166'; c.shadowBlur = 14;
    c.beginPath(); c.arc(cx, pcy, 24 + 4 + Math.sin(S.time * 8) * 1.2, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  c.save();
  c.translate(cx, pcy); c.scale(scale, scale); c.translate(-cx, -pcy);
  drawUnitDisc(c, u, cx, pcy, 24, o);
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const starStr = '★'.repeat(u.grade);
  c.font = `700 ${u.grade >= 4 ? 10 : 9.5}px ${FONT}`;
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(6,8,16,.88)';
  const sy = pcy - 33;
  c.strokeText(starStr, cx, sy);
  c.fillStyle = u.grade === 4 ? '#ffe27a' : u.grade === 3 ? '#ffd166' : u.grade === 2 ? '#cfe6ff' : '#a9b2c7';
  c.fillText(starStr, cx, sy);
  const nm = unitName(u);
  c.font = `600 9px ${FONT}`;
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(6,8,16,.88)';
  const ny = cy + 33;
  c.strokeText(nm, cx, ny);
  c.fillStyle = u.grade === 4 ? '#ffe27a' : u.grade === 3 ? '#ffe9b0' : '#efe6cf';
  c.fillText(nm, cx, ny);
  if (o.mergeable && !o.sel) {
    const ax = cx + 24, ay = cy - 44;
    c.fillStyle = `rgba(255,209,102,${0.55 + 0.45 * Math.sin(S.time * 6)})`;
    c.beginPath(); c.moveTo(ax - 4.5, ay + 5); c.lineTo(ax + 4.5, ay + 5); c.lineTo(ax, ay - 3.5); c.closePath(); c.fill();
  }
}

function drawBoard(c) {
  const selIdx = S.selected >= 0 && S.units[S.selected] ? S.selected : -1;
  if (selIdx >= 0) {
    const u = S.units[selIdx];
    const st = statsOf(u);
    const col = ROLES[u.role].color;
    const x0 = Math.max(0, u.x - st.reach), x1 = Math.min(W, u.x + st.reach);
    const gr = c.createLinearGradient(0, 8, 0, 248);
    gr.addColorStop(0, rgba(col, 0.02)); gr.addColorStop(0.5, rgba(col, 0.15)); gr.addColorStop(1, rgba(col, 0.02));
    c.fillStyle = gr; c.fillRect(x0, 8, x1 - x0, 240);
    c.save(); c.setLineDash([4, 4]); c.strokeStyle = rgba(col, 0.8); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x0, 8); c.lineTo(x0, 248); c.moveTo(x1, 8); c.lineTo(x1, 248); c.stroke(); c.restore();
    c.font = `700 9px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = 'rgba(6,8,16,.9)';
    const lx = Math.max(40, Math.min(W - 40, u.x));
    c.strokeText(`${ROLES[u.role].name} 사거리`, lx, 14);
    c.fillStyle = rgba(col, 0.98); c.fillText(`${ROLES[u.role].name} 사거리`, lx, 14);
  }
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
  c.save(); c.globalAlpha = 0.5; c.fillStyle = rgba(ROLES[u.role].color, 0.5);
  c.beginPath(); c.arc(gx, gy + 38, 26, 0, Math.PI * 2); c.fill();
  c.restore();
  c.save();
  c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
  drawUnitDisc(c, u, gx, gy, 27, { ghost: true });
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 10px ${FONT}`; c.lineWidth = 2.6; c.strokeStyle = 'rgba(6,8,16,.9)';
  c.strokeText('★'.repeat(u.grade), gx, gy - 36);
  c.fillStyle = '#ffd166'; c.fillText('★'.repeat(u.grade), gx, gy - 36);
  const nm = unitName(u);
  c.font = `700 10px ${FONT}`;
  c.strokeText(nm, gx, gy + 38 + 12);
  c.fillStyle = u.grade === 4 ? '#ffe27a' : '#efe6cf';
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
  c.fillStyle = 'rgba(241,227,191,.97)'; rr(c, -170, -46, 340, 92, 4); c.fill();
  c.strokeStyle = 'rgba(20,16,8,.85)'; c.lineWidth = 2; rr(c, -170, -46, 340, 92, 4); c.stroke();
  c.strokeStyle = 'rgba(20,16,8,.35)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-160, 16); c.lineTo(160, 16); c.moveTo(-160, -30); c.lineTo(160, -30); c.stroke();
  c.fillStyle = '#7a1f1a'; c.font = `900 24px ${SERIF}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(h.kicker, -158, -9);
  c.fillStyle = '#1c140c';
  let tfs = 18;
  c.font = `900 ${tfs}px ${SERIF}`;
  if (c.measureText(h.title).width > 246) { tfs = 14.5; c.font = `900 ${tfs}px ${SERIF}`; }
  c.fillText(h.title, -92, -8);
  c.fillStyle = '#3a2c1c'; c.font = `600 10px ${FONT}`; c.textAlign = 'center';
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
  drawUltFx(c);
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
  drawCutin(c);
}

function drawEndingFlag() {
  const cvf = el('ending-flag');
  if (!cvf) return;
  const c = cvf.getContext('2d');
  const w = cvf.width, h = cvf.height;
  c.clearRect(0, 0, w, h);
  c.save();
  c.fillStyle = 'rgba(255,246,220,.12)'; rr(c, 6, 6, w - 12, h - 12, 10); c.fill();
  drawTaegeukgi(c, 18, 16, w - 36, h - 32, { time: S.time, amp: 1.5 });
  c.restore();
}

let rafLast = 0;
function loop(ts) {
  const now = ts / 1000;
  const raw = rafLast ? Math.min(0.05, Math.max(0.001, now - rafLast)) : 0.016;
  rafLast = now;
  update(raw);
  render();
  if (S.phase === 'ending') drawEndingFlag();
  requestAnimationFrame(loop);
}

/* ══════════════════════ 12. 포인터 · 키보드 ══════════════════════ */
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
  // 탭: 필살기 준비된 영웅은 즉시 발동
  const tapU = S.units[d.cell];
  if (tapU && tapU.grade === 4 && tapU.ult >= 100) {
    castUlt(tapU);
    S.selected = -1; S.dragCell = -1;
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
  } else if (e.key === 'a' || e.key === 'A') {
    toggleAuto();
  }
}

function on(id, fn) { const b = el(id); if (b) b.addEventListener('click', fn); }
function bindEvents() {
  on('btn-speed', () => { sfx.unlock(); sfx.click(); S.speed = S.speed === 1 ? 2 : 1; });
  on('btn-mute', () => { sfx.unlock(); toggleMute(); sfx.click(); });
  on('btn-pause', () => { sfx.unlock(); togglePause(); });
  on('btn-auto', () => { toggleAuto(); sfx.click(); });
  on('btn-codex', openCodex);
  on('btn-recruit', () => { sfx.unlock(); recruit(); });
  on('btn-tidy', () => { sfx.unlock(); tidy(); });
  on('btn-ult', () => { sfx.unlock(); useTeamUlt(); });
  on('btn-start', onStartClick);
  on('btn-title-codex', openCodex);
  on('btn-title-help', () => { sfx.unlock(); sfx.click(); openModal('ov-help'); });
  on('btn-brief-skip', () => { sfx.unlock(); sfx.click(); beginFromBrief(); });
  on('btn-brief-go', () => { sfx.unlock(); sfx.click(); beginFromBrief(); });
  on('btn-cut-go', () => { sfx.unlock(); sfx.click(); onCutContinue(); });
  on('btn-resume', () => { sfx.unlock(); sfx.click(); togglePause(); });
  on('btn-pause-codex', openCodex);
  on('btn-retry', () => { sfx.unlock(); sfx.click(); startGame(S.chapter); });
  on('btn-pause-title', () => { sfx.unlock(); sfx.click(); gotoTitle(); });
  on('btn-result-retry', () => { sfx.unlock(); sfx.click(); startGame(S.retryChapter || S.chapter); });
  on('btn-result-title', () => { sfx.unlock(); sfx.click(); gotoTitle(); });
  on('btn-codex-close', () => { sfx.click(); closeModal('ov-codex'); });
  on('btn-help-close', () => { sfx.click(); closeModal('ov-help'); });
  on('preview-bar', () => { if (S.phase === 'preview') endPreview(); });
  on('btn-pro-prev', prologuePrev);
  on('btn-pro-next', prologueNext);
  on('btn-pro-skip', () => { sfx.click(); finishPrologue(false); });
  on('btn-ending-again', () => { sfx.click(); startGame(1); });
  on('btn-ending-title', () => { sfx.click(); gotoTitle(); });
  on('btn-ending-share', () => { shareResult('ending'); });
  on('btn-result-share', () => { shareResult(S.resultKind === 'victory' ? 'victory' : 'defeat'); });
  on('btn-reward-gold', () => { sfx.unlock(); sfx.click(); requestReward('gold'); });
  on('btn-pause-reward', () => { sfx.unlock(); sfx.click(); requestReward('gold'); });
  on('btn-reward-revive', () => { sfx.unlock(); sfx.click(); requestReward('revive'); });
  on('btn-card-reroll', () => { sfx.unlock(); sfx.click(); requestReward('reroll'); });
  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerup', onPointerUp);
  cv.addEventListener('pointercancel', onPointerCancel);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => { fitCanvasCss(); });
  window.addEventListener('orientationchange', () => setTimeout(fitCanvasCss, 80));
}

/* ══════════════════════ 13. 초기화 · QA 훅 ══════════════════════ */
function init() {
  initAds();
  window.addEventListener('dongnip-toast', (ev) => {
    const d = ev && ev.detail;
    if (d && d.msg) showToast(d.msg, d.dur || 2000);
  });
  applyRewardVisibility();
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
  if (window.ResizeObserver && el('stage')) { try { new ResizeObserver(() => fitCanvasCss()).observe(el('stage')); } catch (e) {} }
  window.addEventListener('dongnip-adbar', () => fitCanvasCss());
  requestAnimationFrame(() => { fitCanvasCss(); requestAnimationFrame(loop); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitCanvasCss()).catch(() => {});
}

function getStatePublic() {
  return {
    phase: S.phase, chapter: S.chapter, wave: S.wave, waveInChapter: S.waveInChapter, waveState: S.waveState, waveTitle: S.waveTitle,
    hp: S.hp, maxHp: S.maxHp, gold: S.gold, score: S.score, kills: S.kills, recruits: S.recruits,
    skill: Math.floor(S.skill), ultPct: topUltPct(), autoUlt: save.autoUlt,
    recruitCost: recruitCost(),
    units: S.units.map((u, i) => (u ? { cell: i, role: u.role, grade: u.grade, heroId: u.heroId, name: unitName(u), title: unitTitle(u), ult: Math.floor(u.ult || 0), ready: u.grade === 4 && u.ult >= 100 } : null)).filter(Boolean),
    enemies: S.enemies.filter((e) => e.alive).length,
    boss: S.boss ? { name: S.boss.name, bossId: S.boss.bossId, hp: Math.ceil(S.boss.hp), maxHp: S.boss.maxHp } : null,
    synergy: { active: { ...S.syn.active }, all: S.syn.all, count: { ...S.syn.count } },
    cards: S.cards.map((c) => c.id), cardOpen: S.phase === 'card',
    mergePairs: mergePairCount(),
    save: { bestScore: save.bestScore, cleared: save.cleared.slice(), codex: codexCount(), maxChapter: save.maxChapter || 1, endingSeen: save.endingSeen, autoUlt: save.autoUlt, prologueSeen: save.prologueSeen },
    speed: S.speed, muted: sfx.muted, mods: { ...S.mods },
    selected: S.selected,
    cutin: S.cutin ? { heroId: S.cutin.heroId, name: S.cutin.name, ultName: S.cutin.ultName, t: +S.cutin.t.toFixed(2) } : null,
    ultFx: S.ultFx.map((f) => f.type),
    ultsCast: { ...S.ultsCast }, lastUlt: S.lastUlt,
    buffs: { command: +S.buffs.command.t.toFixed(2), sprint: +S.buffs.sprint.t.toFixed(2) },
    preview: S.phase === 'preview', previewHero: S.previewData ? S.previewData.heroId : null,
    codexSel: { ...codexSel },
    resultKind: S.resultKind || null,
    chapterTitle: getChapter(S.chapter).full, era: getChapter(S.chapter).era,
  };
}

window.DongnipMerge = {
  getState: getStatePublic,
  heroIds: HERO_LIST.map((h) => h.id),
  chapters: CHAPTERS.map((c) => ({ num: c.num, title: c.title, full: c.full, era: c.era, years: c.years, waves: c.waves.map((w) => ({ title: w.title, year: w.year, bossWave: !!w.bossWave, boss: w.boss || null })) })),
  prologue: PROLOGUE, timeline: TIMELINE,
  start(chapter = 1, autoBegin = true) { startGame(chapter); if (autoBegin) beginFromBrief(); return getStatePublic(); },
  startChapter(chapter = 1) { return this.start(chapter, true); },
  openPrologue(fromStart = false) { openPrologue(fromStart); },
  prologueNext() { prologueNext(); },
  prologuePrev() { prologuePrev(); },
  closePrologue() { finishPrologue(false); return getStatePublic(); },
  beginFromBrief() { beginFromBrief(); return getStatePublic(); },
  recruit, tidy, merge: doMerge, pickCard, useTeamUlt, useSkill: useTeamUlt, teamBlast, castUlt,
  castHeroUlt(heroId) {
    const u = S.units.find((x) => x && x.grade === 4 && x.heroId === heroId);
    if (u) { u.ult = 100; return castUlt(u, { force: true }); }
    return castUlt(heroId);
  },
  continueCut: onCutContinue,
  openCodex() { openCodex(); return codexSel; },
  closeCodex() { closeModal('ov-codex'); },
  selectCodex(kind, a, b) {
    const list = el('codex-list');
    if (!list) return null;
    let btn = null;
    if (kind === 'hero') btn = list.querySelector(`.codex-cell[data-kind="hero"][data-id="${a}"]`);
    else btn = list.querySelector(`.codex-cell[data-kind="role"][data-role="${a}"][data-grade="${b}"]`);
    if (btn) { selectCodexCell(btn); }
    return { ...codexSel };
  },
  previewUlt(heroId) { return previewUlt(heroId); },
  endPreview() { endPreview(); },
  toggleAuto, toggleMute, togglePause,
  shareResult, requestReward,
  ads: () => (window.DongnipAds ? window.DongnipAds.getState() : null),
  debug: {
    addGold(n) { addGold(n); },
    setGold(n) { S.gold = n; },
    setHp(n) { S.hp = Math.max(1, Math.min(S.maxHp, n)); },
    setMaxHp(n) { S.maxHp = n; S.hp = Math.min(S.hp, n); },
    hurtHome(n) { S.hp = Math.max(0, S.hp - n); S.homeFlash = 1; if (S.hp <= 0) defeat(); },
    fillTeam() { S.skill = 100; },
    fillUlt(target) {
      if (target === undefined) { for (const u of S.units) if (u && u.grade === 4) u.ult = 100; }
      else if (typeof target === 'number') { if (S.units[target]) S.units[target].ult = 100; }
      else { for (const u of S.units) if (u && u.heroId === target) u.ult = 100; }
      syncHud();
    },
    grant(role = 'warrior', grade = 1, heroId = undefined, cell = undefined) {
      const idx = cell !== undefined ? cell : S.units.findIndex((u) => !u);
      if (idx < 0 || idx >= CELLS) return -1;
      let r = role;
      if (grade >= 4 && heroId && HEROES[heroId]) r = HEROES[heroId].role;
      const u = makeUnit(r, grade, idx, heroId ? { heroId } : {});
      S.units[idx] = u;
      unlockCodex(u.role, u.grade, u.heroId);
      recomputeSyn(true); syncHud();
      return idx;
    },
    grantHero(heroId, cell = undefined, ult = 100) {
      if (!HEROES[heroId]) return -1;
      const idx = this.grant(HEROES[heroId].role, 4, heroId, cell);
      if (idx >= 0 && S.units[idx]) S.units[idx].ult = ult;
      syncHud();
      return idx;
    },
    unlockAllCodex() {
      for (const r of ROLE_KEYS) for (let g = 1; g <= 3; g++) save.codex[r + '_' + g] = 1;
      for (const h of HERO_LIST) save.codex['hero_' + h.id] = 1;
      persistSave();
    },
    spawnAt(type, dist = 0) { const e = spawnEnemy(type, { dist }); syncHud(); return !!e; },
    spawnPack(list) { for (const [type, dist] of list) spawnEnemy(type, { dist }); syncHud(); },
    jumpToWave(w) {
      S.timers = []; S.enemies = []; S.boss = null; S.bossDefeated = false; S.bossRespawn = null; S.bossEnrage = false;
      S.waveState = 'idle'; S.timeline = []; S.spawnIdx = 0;
      beginWave(w); syncHud();
    },
    jumpToBoss(which = 'last') {
      const waves = getChapter(S.chapter).waves;
      const idxs = waves.map((w, i) => (w.bossWave ? i + 1 : 0)).filter(Boolean);
      const w = which === 'first' || which === 'mid' ? idxs[0] : idxs[idxs.length - 1];
      this.jumpToWave(w);
    },
    damageBoss(n) { if (S.boss) hitEnemy(S.boss, n, { color: '#ffe27a' }); },
    killBoss() { if (S.boss) hitEnemy(S.boss, S.boss.hp + 99999, { color: '#ffe27a' }); },
    killAllEnemies() { for (const e of S.enemies.slice()) if (e.alive) hitEnemy(e, e.hp + 99999, {}); },
    clearWaveNow() { for (const e of S.enemies) e.alive = false; S.enemies = []; S.spawnIdx = S.timeline.length; },
    setSpeed(v) { S.speed = v === 2 ? 2 : 1; },
    resetSave() { save = defaultSave(); persistSave(); renderTitle(); syncHud(); },
  },
};

init();
