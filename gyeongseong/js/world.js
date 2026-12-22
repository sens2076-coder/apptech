// 경성 독립투사 — 1928 경성 월드 데이터 · 정적 배경 렌더 · 충돌/시야 판정

export const WORLD_W = 3400;
export const WORLD_H = 2400;

// ───────────────────────── 지형(도로·광장·골목) ─────────────────────────
export const ROADS = [
  { x: 0, y: 980, w: 3400, h: 130, kind: 'avenue', name: '종로' },
  { x: 0, y: 1700, w: 3400, h: 110, kind: 'street', name: '을지로' },
  { x: 0, y: 0, w: 180, h: 2400, kind: 'street', name: '서대문로' },
  { x: 3180, y: 0, w: 220, h: 2400, kind: 'street', name: '동대문로' },
  { x: 520, y: 1110, w: 140, h: 590, kind: 'street', name: '경성역로' },
  { x: 1500, y: 1110, w: 120, h: 590, kind: 'street', name: '경성역 앞길' },
  { x: 2450, y: 760, w: 120, h: 940, kind: 'street', name: '파고다길' },
];

export const PAVEMENTS = [
  { x: 1290, y: 420, w: 810, h: 560, kind: 'plaza', name: '총독부 광장' },
  { x: 2100, y: 420, w: 560, h: 440, kind: 'yard', name: '별관 마당' },
  { x: 2660, y: 762, w: 480, h: 98, kind: 'lane', name: '파고다 앞길' },
  { x: 1320, y: 1810, w: 580, h: 590, kind: 'plaza', name: '경성역 광장' },
  { x: 430, y: 740, w: 670, h: 98, kind: 'lane', name: '안가 골목' },
  { x: 430, y: 838, w: 90, h: 142, kind: 'lane', name: '안가 골목' },
  { x: 660, y: 1810, w: 660, h: 90, kind: 'lane', name: '경성역 앞' },
];

export const PARK = { x: 2660, y: 140, w: 480, h: 620 };

// ───────────────────────── 주요 지점 ─────────────────────────
export const POI = {
  safehouse: { x: 710, y: 800, r: 78, name: '종로 안가' },
  vault: { x: 2340, y: 806, r: 72, name: '보안관청 별관 금고' },
  stationSpot: { x: 1710, y: 2180, r: 78, name: '경성역 광장' },
  parkSpot: { x: 2900, y: 815, r: 72, name: '파고다공원 입구' },
  crossroadsSpot: { x: 2510, y: 1136, r: 76, name: '종로 사거리' },
  escape: { x: 1440, y: 2120, r: 88, name: '경성역 탈출 지점' },
  stationDoor: { x: 1310, y: 2120 },
};

// ───────────────────────── 건물 ─────────────────────────
// type: hanok | stone | brick, custom: gov | station | safehouse | annex | print | bank
export const BUILDINGS = [
  // 북촌 · 종로 안가 일대
  { x: 190, y: 840, w: 230, h: 135, type: 'hanok', name: '종로상회' },
  { x: 530, y: 840, w: 260, h: 135, type: 'hanok', name: '대화권번' },
  { x: 800, y: 840, w: 230, h: 135, type: 'brick', name: '경성인쇄소', custom: 'print' },
  { x: 1040, y: 840, w: 240, h: 135, type: 'stone', name: '조선은행 종로지점', custom: 'bank' },
  { x: 620, y: 540, w: 180, h: 200, type: 'hanok', name: '안가', custom: 'safehouse' },
  { x: 210, y: 520, w: 210, h: 220, type: 'hanok' },
  { x: 210, y: 120, w: 210, h: 360, type: 'hanok' },
  { x: 460, y: 180, w: 300, h: 250, type: 'hanok' },
  { x: 800, y: 120, w: 280, h: 260, type: 'stone', name: '경성일보사' },
  { x: 800, y: 430, w: 280, h: 270, type: 'hanok' },
  { x: 1100, y: 120, w: 180, h: 300, type: 'brick', name: '경성우편국' },
  { x: 1100, y: 460, w: 180, h: 300, type: 'stone', name: '경성전기' },

  // 총독부 · 보안관청 · 파고다공원
  { x: 1350, y: 40, w: 700, h: 380, type: 'stone', name: '조선총독부', custom: 'gov' },
  { x: 2130, y: 70, w: 440, h: 310, type: 'stone', name: '경성지방법원' },
  { x: 2160, y: 500, w: 360, h: 260, type: 'stone', name: '보안관청 별관', custom: 'annex' },
  { x: 2600, y: 50, w: 260, h: 80, type: 'hanok' },
  { x: 2880, y: 50, w: 260, h: 80, type: 'hanok' },
  { x: 2100, y: 880, w: 340, h: 95, type: 'hanok', name: '종로시전' },
  { x: 2580, y: 880, w: 590, h: 95, type: 'hanok', name: '파고다상회' },

  // 종로~을지로 사이
  { x: 210, y: 1150, w: 280, h: 250, type: 'brick', name: '남산제분' },
  { x: 210, y: 1430, w: 280, h: 250, type: 'hanok' },
  { x: 690, y: 1150, w: 240, h: 270, type: 'stone', name: '경성상회' },
  { x: 950, y: 1150, w: 240, h: 270, type: 'hanok' },
  { x: 690, y: 1450, w: 210, h: 230, type: 'brick', name: '동양척식 창고' },
  { x: 920, y: 1450, w: 260, h: 230, type: 'hanok' },
  { x: 1200, y: 1150, w: 270, h: 190, type: 'stone', name: '종로파출소' },
  { x: 1200, y: 1370, w: 270, h: 310, type: 'brick', name: '인쇄소 별관' },
  { x: 1650, y: 1150, w: 300, h: 250, type: 'stone', name: '경성전당포' },
  { x: 1970, y: 1150, w: 260, h: 250, type: 'hanok' },
  { x: 1650, y: 1430, w: 250, h: 250, type: 'hanok', name: '대창상점' },
  { x: 1920, y: 1430, w: 280, h: 250, type: 'brick', name: '조선극장' },
  { x: 2220, y: 1430, w: 210, h: 250, type: 'hanok' },
  { x: 2600, y: 1150, w: 300, h: 270, type: 'hanok' },
  { x: 2920, y: 1150, w: 240, h: 270, type: 'stone', name: '경성전화국' },
  { x: 2600, y: 1450, w: 220, h: 230, type: 'hanok' },
  { x: 2840, y: 1450, w: 320, h: 230, type: 'brick', name: '동대문상회' },

  // 을지로 이남 · 경성역
  { x: 210, y: 1850, w: 170, h: 250, type: 'hanok' },
  { x: 210, y: 2130, w: 170, h: 240, type: 'hanok' },
  { x: 400, y: 1850, w: 220, h: 300, type: 'brick', name: '경성창고' },
  { x: 400, y: 2180, w: 220, h: 190, type: 'hanok' },
  { x: 660, y: 1900, w: 640, h: 450, type: 'brick', name: '경성역', custom: 'station' },
  { x: 1930, y: 1850, w: 270, h: 270, type: 'hanok', name: '남대문시장' },
  { x: 2220, y: 1850, w: 280, h: 270, type: 'hanok' },
  { x: 1930, y: 2150, w: 290, h: 220, type: 'brick', name: '경성상설시장' },
  { x: 2240, y: 2150, w: 260, h: 220, type: 'hanok' },
  { x: 2620, y: 1850, w: 280, h: 270, type: 'stone', name: '용산상점' },
  { x: 2920, y: 1850, w: 240, h: 270, type: 'hanok' },
  { x: 2620, y: 2150, w: 230, h: 220, type: 'hanok' },
  { x: 2870, y: 2150, w: 290, h: 220, type: 'brick', name: '경성물산' },
];

// 파고다공원 담장 (출입구: 남쪽 x 2874~2926)
export const WALLS = [
  { x: 2654, y: 134, w: 492, h: 12 },
  { x: 2654, y: 134, w: 12, h: 632 },
  { x: 3134, y: 134, w: 12, h: 632 },
  { x: 2654, y: 754, w: 220, h: 12 },
  { x: 2926, y: 754, w: 220, h: 12 },
];

// 상자 · 바리케이드 (엄폐물: 이동 + 시야 차단)
export const CRATES = [
  { x: 438, y: 770, w: 26, h: 26 },
  { x: 1044, y: 766, w: 26, h: 26 },
  { x: 986, y: 812, w: 24, h: 24 },
  { x: 848, y: 1712, w: 26, h: 24 },
  { x: 1008, y: 1822, w: 28, h: 28 },
  { x: 1268, y: 1838, w: 28, h: 28 },
  { x: 2150, y: 780, w: 24, h: 24 },
  { x: 2456, y: 1630, w: 24, h: 24 },
];

// 가로등 (동적 빛무리 + 충돌)
export const LAMPS = [
  // 종로 북측 / 남측
  [250, 992], [760, 992], [1100, 992], [1420, 992], [2240, 992], [2660, 992], [3000, 992],
  [360, 1098], [700, 1098], [1180, 1098], [1700, 1098], [2350, 1098], [2640, 1098], [2900, 1098], [3120, 1098],
  // 을지로
  [300, 1712], [760, 1712], [1300, 1712], [2200, 1712], [2780, 1712], [3080, 1712],
  [340, 1798], [940, 1798], [1850, 1798], [2360, 1798], [2960, 1798],
  // 세로 길
  [535, 1260], [648, 1560], [1512, 1220], [1608, 1600], [2462, 900], [2558, 1150], [2462, 1460], [2558, 1650],
  // 총독부 광장
  [1340, 480], [2060, 480], [1340, 950], [2060, 950], [1700, 470],
  // 별관 마당 / 파고다 앞길 / 공원
  [2130, 540], [2620, 460], [2620, 830], [2760, 842], [3060, 842],
  [2710, 230], [3100, 230], [2710, 690], [3090, 690], [2900, 305],
  // 안가 골목
  [452, 822], [770, 812],
  // 경성역 광장 · 앞
  [1360, 1850], [1860, 1850], [1360, 2340], [1860, 2340], [1560, 1960], [1840, 2210],
  [760, 1852], [1180, 1852],
  // 가장자리
  [100, 720], [100, 1400], [100, 2080], [3288, 420], [3288, 1120], [3288, 1900],
];

// 나무 (공원 · 광장 · 광장 화단)
export const TREES = [
  // 파고다공원
  [2720, 200], [2830, 205], [3010, 190], [3090, 280], [2720, 400], [3080, 470], [2730, 600], [3090, 640], [2800, 705], [3010, 705],
  // 총독부 광장
  [1390, 560], [2000, 560], [1390, 810], [2000, 810],
  // 별관 마당 · 경성역 앞
  [2620, 600], [712, 1852],
];

export const PLANTERS = [
  { x: 1760, y: 2050, r: 44 }, // 경성역 광장 화단
  { x: 2900, y: 380, r: 44 }, // 파고다공원 팔각정
];

// 전차
export const TRAM = { y: 1045, minX: 190, maxX: 3140, speed: 135, len: 190, wid: 40, startX: 760, dir: 1 };

// 주차된 클래식 자동차 (탈취 가능)
export const CAR_SPAWNS = [
  { x: 430, y: 1092, a: 0, color: '#8f2f27' },
  { x: 1220, y: 1722, a: 0, color: '#1f2a44' },
  { x: 1560, y: 1460, a: -Math.PI / 2, color: '#2f3a2a' },
  { x: 2545, y: 1340, a: Math.PI / 2, color: '#3a2a20' },
  { x: 3000, y: 1722, a: 0, color: '#5a4a2a' },
  { x: 2030, y: 700, a: 0.3, color: '#6f2a22' },
  { x: 3288, y: 1500, a: -Math.PI / 2, color: '#28323f' },
  { x: 950, y: 1722, a: 0, color: '#2a2f38' },
  { x: 2850, y: 1722, a: 0, color: '#4a2a2a' },
  { x: 1700, y: 1950, a: 0, color: '#1f2f3f' },
];

// 순찰차 출현 지점
export const POLICE_CAR_SPAWNS = [
  { x: 90, y: 1045, a: 0 },
  { x: 3300, y: 1045, a: Math.PI },
  { x: 1560, y: 1660, a: -Math.PI / 2 },
  { x: 2510, y: 1660, a: -Math.PI / 2 },
  { x: 1760, y: 1870, a: Math.PI / 2 },
  { x: 760, y: 1770, a: 0 },
  { x: 1560, y: 1280, a: -Math.PI / 2 },
  { x: 2510, y: 1200, a: Math.PI / 2 },
];

// 도보 순사 순찰 경로
export const POLICE_ROUTES = [
  { id: 'jongno-mid', pts: [[1350, 1010], [1950, 1010], [1950, 1085], [1350, 1085]], pause: 1.0 },
  { id: 'plaza', pts: [[1450, 640], [1950, 640], [1950, 900], [1450, 900]], pause: 1.2 },
  { id: 'annex', pts: [[2180, 800], [2640, 800]], pause: 1.5 },
  { id: 'park', pts: [[2900, 620], [2900, 825]], pause: 1.4 },
  { id: 'euljiro', pts: [[800, 1762], [1450, 1762], [1450, 1788], [800, 1788]], pause: 0.9 },
  { id: 'station', pts: [[1500, 2250], [1780, 2250], [1780, 2330], [1500, 2330]], pause: 1.1 },
  { id: 'jongno-west', pts: [[1000, 1085], [600, 1085], [600, 1010], [1000, 1010]], pause: 1.0 },
  { id: 'jongno-east', pts: [[2650, 1010], [3050, 1010], [3050, 1085], [2650, 1085]], pause: 1.0 },
  { id: 'station-road', pts: [[590, 1590], [590, 1230]], pause: 1.3 },
];

// ───────────────────────── 충돌용 솔리드 ─────────────────────────
const RECT_SOLIDS = [];
const CIRCLE_SOLIDS = [];
for (let i = 0; i < BUILDINGS.length; i++) {
  const b = BUILDINGS[i];
  RECT_SOLIDS.push({ x: b.x, y: b.y, w: b.w, h: b.h, kind: 'building' });
}
for (let i = 0; i < WALLS.length; i++) RECT_SOLIDS.push({ x: WALLS[i].x, y: WALLS[i].y, w: WALLS[i].w, h: WALLS[i].h, kind: 'wall' });
for (let i = 0; i < CRATES.length; i++) RECT_SOLIDS.push({ x: CRATES[i].x, y: CRATES[i].y, w: CRATES[i].w, h: CRATES[i].h, kind: 'crate' });
for (let i = 0; i < LAMPS.length; i++) CIRCLE_SOLIDS.push({ x: LAMPS[i][0], y: LAMPS[i][1], r: 4, kind: 'lamp' });
for (let i = 0; i < TREES.length; i++) CIRCLE_SOLIDS.push({ x: TREES[i][0], y: TREES[i][1], r: 9, kind: 'tree' });
for (let i = 0; i < PLANTERS.length; i++) CIRCLE_SOLIDS.push({ x: PLANTERS[i].x, y: PLANTERS[i].y, r: PLANTERS[i].r, kind: 'planter' });

// 시야 차단 사각형 (건물 + 담장 + 상자)
const RECT_BLOCKERS = RECT_SOLIDS.filter(function (s) { return s.kind !== 'crate' ? true : true; });

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

// 원형 개체를 월드 밖으로 밀어냄. 반환: {x, y, hit, nx, ny}
export function resolveWorld(x, y, r) {
  let hit = false, nx = 0, ny = 0;
  for (let i = 0; i < RECT_SOLIDS.length; i++) {
    const s = RECT_SOLIDS[i];
    const px = clamp(x, s.x, s.x + s.w);
    const py = clamp(y, s.y, s.y + s.h);
    const dx = x - px, dy = y - py;
    const d2 = dx * dx + dy * dy;
    if (d2 > r * r) continue;
    hit = true;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2);
      x = px + (dx / d) * r;
      y = py + (dy / d) * r;
      nx = dx / d; ny = dy / d;
    } else {
      // 중심이 사각형 내부: 가장 가까운 면으로 밀어냄
      const dl = x - s.x, dr = s.x + s.w - x, dt = y - s.y, db = s.y + s.h - y;
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) { x = s.x - r; nx = -1; ny = 0; }
      else if (m === dr) { x = s.x + s.w + r; nx = 1; ny = 0; }
      else if (m === dt) { y = s.y - r; nx = 0; ny = -1; }
      else { y = s.y + s.h + r; nx = 0; ny = 1; }
    }
  }
  for (let i = 0; i < CIRCLE_SOLIDS.length; i++) {
    const c = CIRCLE_SOLIDS[i];
    if (c.kind === 'lamp' && r > 14) continue; // 차량은 가로등 기둥을 스친 채 지나간다
    const dx = x - c.x, dy = y - c.y;
    const rr = r + c.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) continue;
    hit = true;
    const d = Math.sqrt(d2) || 0.001;
    x = c.x + (dx / d) * rr;
    y = c.y + (dy / d) * rr;
    nx = dx / d; ny = dy / d;
  }
  if (x < r) { x = r; hit = true; nx = 1; ny = 0; }
  if (x > WORLD_W - r) { x = WORLD_W - r; hit = true; nx = -1; ny = 0; }
  if (y < r) { y = r; hit = true; nx = 0; ny = 1; }
  if (y > WORLD_H - r) { y = WORLD_H - r; hit = true; nx = 0; ny = -1; }
  return { x: x, y: y, hit: hit, nx: nx, ny: ny };
}

function segRect(x1, y1, x2, y2, rx, ry, rw, rh) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - rx, rx + rw - x1, y1 - ry, ry + rh - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; }
    else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 <= t1;
}

function segCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  const px = x1 + dx * t, py = y1 + dy * t;
  const ddx = cx - px, ddy = cy - py;
  return ddx * ddx + ddy * ddy <= r * r;
}

// 시야선 차단 여부. extra: [{x,y,w,h}] (전차 등) / extraSmoke: [{x,y,r}]
export function segmentBlocked(x1, y1, x2, y2, extraRects, smoke) {
  for (let i = 0; i < RECT_BLOCKERS.length; i++) {
    const s = RECT_BLOCKERS[i];
    if (segRect(x1, y1, x2, y2, s.x, s.y, s.w, s.h)) return true;
  }
  if (extraRects) {
    for (let i = 0; i < extraRects.length; i++) {
      const s = extraRects[i];
      if (segRect(x1, y1, x2, y2, s.x, s.y, s.w, s.h)) return true;
    }
  }
  if (smoke) {
    for (let i = 0; i < smoke.length; i++) {
      const c = smoke[i];
      if (c.a > 0.3 && segCircle(x1, y1, x2, y2, c.x, c.y, c.r * 0.9)) return true;
    }
  }
  return false;
}

export function getAreaName(x, y) {
  if (x < 180) return '서대문로';
  if (x > 3180) return '동대문로';
  if (y < 980) {
    if (y > 740 && x > 430 && x < 1100) return '안가 골목';
    if (x < 1300) return '북촌 · 안가';
    if (x < 2100) return '총독부 광장';
    if (x < 2660) return '보안관청 별관';
    return '파고다공원';
  }
  if (y <= 1110) return '종로';
  if (y < 1700) {
    if (x < 520) return '경성역로';
    if (x < 1500) return '남촌 상가';
    if (x < 1620) return '경성역 앞길';
    if (x < 2450) return '조선극장 거리';
    if (x < 2570) return '파고다길';
    return '동대문 골목';
  }
  if (y <= 1810) return '을지로';
  if (x < 1320) return '경성역';
  if (x < 1900) return '경성역 광장';
  return '남대문시장';
}

// ───────────────────────── 정적 배경 렌더링 ─────────────────────────
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const SERIF = '"Nanum Myeongjo","Noto Serif KR","Batang","Malgun Gothic",serif';
const SANS = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';

function drawRoadBase(g, r, rnd) {
  // 바탕
  if (r.kind === 'plaza') {
    g.fillStyle = '#2a2b3a'; g.fillRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1;
    for (let x = r.x; x <= r.x + r.w; x += 46) { g.beginPath(); g.moveTo(x + .5, r.y); g.lineTo(x + .5, r.y + r.h); g.stroke(); }
    for (let y = r.y; y <= r.y + r.h; y += 46) { g.beginPath(); g.moveTo(r.x, y + .5); g.lineTo(r.x + r.w, y + .5); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.04)';
    for (let i = 0; i < 60; i++) {
      const x = r.x + Math.floor(rnd() * (r.w / 46)) * 46 + 2, y = r.y + Math.floor(rnd() * (r.h / 46)) * 46 + 2;
      g.strokeRect(x, y, 42, 42);
    }
  } else if (r.kind === 'yard' || r.kind === 'lane') {
    g.fillStyle = r.kind === 'yard' ? '#242633' : '#1e2130'; g.fillRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 1;
    for (let x = r.x; x <= r.x + r.w; x += 34) { g.beginPath(); g.moveTo(x + .5, r.y); g.lineTo(x + .5, r.y + r.h); g.stroke(); }
    for (let y = r.y; y <= r.y + r.h; y += 26) { g.beginPath(); g.moveTo(r.x, y + .5); g.lineTo(r.x + r.w, y + .5); g.stroke(); }
  } else {
    // 젖은 밤거리 아스팔트·조약돌
    g.fillStyle = '#20263a'; g.fillRect(r.x, r.y, r.w, r.h);
    // 조약돌 결
    const horiz = r.w >= r.h;
    if (horiz) {
      for (let y = r.y + 10; y < r.y + r.h - 4; y += 18) {
        g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(r.x, y, r.w, 1);
        for (let x = r.x + ((Math.floor((y - r.y) / 18) % 2) ? 16 : 0); x < r.x + r.w; x += 32) {
          g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.12)';
          g.fillRect(x, y + 1, 30, 16);
        }
      }
    } else {
      for (let x = r.x + 10; x < r.x + r.w - 4; x += 18) {
        g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, r.y, 1, r.h);
        for (let y = r.y + ((Math.floor((x - r.x) / 18) % 2) ? 16 : 0); y < r.y + r.h; y += 32) {
          g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.12)';
          g.fillRect(x + 1, y, 16, 30);
        }
      }
    }
    // 커브(연석)
    g.fillStyle = 'rgba(120,132,160,.35)';
    if (horiz) { g.fillRect(r.x, r.y, r.w, 3); g.fillRect(r.x, r.y + r.h - 3, r.w, 3); }
    else { g.fillRect(r.x, r.y, 3, r.h); g.fillRect(r.x + r.w - 3, r.y, 3, r.h); }
  }
  // 젖은 반사 얼룩
  const puddles = Math.max(2, Math.floor((r.w * r.h) / 34000));
  for (let i = 0; i < puddles; i++) {
    const px = r.x + 20 + rnd() * (r.w - 40), py = r.y + 14 + rnd() * (r.h - 28);
    const rw = 26 + rnd() * 58, rh = 8 + rnd() * 14;
    const warm = rnd() > 0.45;
    const grd = g.createRadialGradient(px, py, 0, px, py, rw);
    if (warm) {
      grd.addColorStop(0, 'rgba(255,196,120,.13)');
      grd.addColorStop(0.55, 'rgba(255,170,90,.05)');
      grd.addColorStop(1, 'rgba(255,170,90,0)');
    } else {
      grd.addColorStop(0, 'rgba(140,180,255,.11)');
      grd.addColorStop(0.55, 'rgba(110,150,230,.04)');
      grd.addColorStop(1, 'rgba(110,150,230,0)');
    }
    g.save(); g.translate(px, py); g.scale(1, rh / rw); g.translate(-px, -py);
    g.fillStyle = grd; g.beginPath(); g.arc(px, py, rw, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}

function drawRails(g) {
  const y = TRAM.y;
  // 침목(선로 바탕)
  g.fillStyle = 'rgba(14,12,18,.62)'; g.fillRect(176, y - 23, 2988, 46);
  for (let x = 184; x < 3160; x += 16) {
    g.fillStyle = '#2b2019'; g.fillRect(x, y - 20, 6, 40);
    g.fillStyle = 'rgba(255,210,150,.06)'; g.fillRect(x, y - 20, 6, 2);
  }
  // 레일
  for (let k = -1; k <= 1; k += 2) {
    const ry = y + k * 11;
    g.fillStyle = '#6e788a'; g.fillRect(178, ry - 1.5, 2990, 4);
    g.fillStyle = '#c3cede'; g.fillRect(178, ry - 1.5, 2990, 1.4);
    g.fillStyle = 'rgba(200,215,240,.18)'; g.fillRect(178, ry + 2.5, 2990, 2);
  }
}

function drawPark(g, rnd) {
  g.fillStyle = '#132219'; g.fillRect(PARK.x, PARK.y, PARK.w, PARK.h);
  // 풀결
  for (let i = 0; i < 900; i++) {
    const x = PARK.x + rnd() * PARK.w, y = PARK.y + rnd() * PARK.h;
    g.fillStyle = rnd() > 0.5 ? 'rgba(60,110,80,.16)' : 'rgba(0,0,0,.18)';
    g.fillRect(x, y, 2 + rnd() * 3, 1 + rnd() * 2);
  }
  // 산책로
  g.strokeStyle = '#3c3a3c'; g.lineCap = 'round';
  g.lineWidth = 44; g.beginPath(); g.moveTo(2900, 760); g.lineTo(2900, 470); g.stroke();
  g.lineWidth = 34; g.beginPath(); g.moveTo(2720, 470); g.lineTo(3080, 470); g.stroke();
  g.lineWidth = 26; g.beginPath(); g.arc(2900, 380, 116, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 44;
  g.beginPath(); g.moveTo(2900, 760); g.lineTo(2900, 470); g.stroke();
  g.strokeStyle = 'rgba(255,220,170,.05)'; g.lineWidth = 3; g.setLineDash([6, 10]);
  g.beginPath(); g.moveTo(2900, 756); g.lineTo(2900, 470); g.stroke(); g.setLineDash([]);
}

function drawWallsAndGate(g) {
  for (let i = 0; i < WALLS.length; i++) {
    const w = WALLS[i];
    g.fillStyle = '#3f4252'; g.fillRect(w.x, w.y, w.w, w.h);
    g.fillStyle = '#5a5e72'; g.fillRect(w.x, w.y, w.w, 3);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w.x, w.y + w.h - 2, w.w, 2);
    // 돌 이음새
    if (w.w > w.h) { for (let x = w.x + 24; x < w.x + w.w; x += 24) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, w.y + 1, 1, w.h - 2); } }
    else { for (let y = w.y + 24; y < w.y + w.h; y += 24) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(w.x + 1, y, w.w - 2, 1); } }
  }
  // 공원 출입구 기둥
  for (let k = 0; k < 2; k++) {
    const gx = k === 0 ? 2870 : 2924;
    g.fillStyle = '#4d5164'; g.fillRect(gx, 744, 10, 32);
    g.fillStyle = '#686d84'; g.fillRect(gx, 744, 10, 3);
    g.fillStyle = '#ffcf7d'; g.beginPath(); g.arc(gx + 5, 744, 5, 0, Math.PI * 2); g.fill();
  }
}

function drawTree(g, x, y, rnd, scale) {
  const s = scale || 1;
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.beginPath(); g.ellipse(x + 8 * s, y + 10 * s, 26 * s, 20 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a2c1e'; g.beginPath(); g.arc(x, y, 6 * s, 0, Math.PI * 2); g.fill();
  const blobs = [[0, 0, 24], [-14, 6, 17], [15, 5, 17], [2, -13, 17], [-6, 15, 15], [10, -10, 15]];
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    g.fillStyle = i % 2 ? '#1c3a2b' : '#18301f';
    g.beginPath(); g.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = 'rgba(110,170,120,.20)';
  g.beginPath(); g.arc(x - 8 * s, y - 9 * s, 13 * s, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(230,220,160,.07)';
  g.beginPath(); g.arc(x + 8 * s, y + 2 * s, 9 * s, 0, Math.PI * 2); g.fill();
}

function drawPlanter(g, p) {
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(p.x + 6, p.y + 8, p.r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3d4052'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#5d6278'; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, p.r - 2, 0, Math.PI * 2); g.stroke();
  if (p.x === 2900) {
    // 팔각정 지붕
    g.fillStyle = '#1b2733'; octPath(g, p.x, p.y, p.r - 2); g.fill();
    g.fillStyle = '#243a4a'; octPath(g, p.x, p.y, p.r - 14); g.fill();
    g.strokeStyle = 'rgba(140,190,220,.22)'; g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + i * Math.PI / 4;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * (p.r - 4), p.y + Math.sin(a) * (p.r - 4)); g.stroke();
    }
    g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(p.x, p.y, 6, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = '#1a2a1f'; g.beginPath(); g.arc(p.x, p.y, p.r - 8, 0, Math.PI * 2); g.fill();
    drawTree(g, p.x, p.y, Math.random, 1.5);
  }
}

function octPath(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + i * Math.PI / 4;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}

function drawLabel(g, text, x, y, size, color, font, align) {
  g.font = (font || '700') + ' ' + size + 'px ' + SERIF;
  g.textAlign = align || 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,.75)';
  g.fillText(text, x + 1.5, y + 1.5);
  g.fillStyle = color;
  g.fillText(text, x, y);
}

function drawHanok(g, b, rnd) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  g.fillRect(x, y, w, h);
  // 기와 결 (세로 줄무늬)
  for (let rx = x + 5, i = 0; rx < x + w - 4; rx += 8, i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.34)';
    g.fillRect(rx, y + 4, 2.5, h - 8);
  }
  // 용마루
  g.fillStyle = '#3c4654'; g.fillRect(x + 3, y + h * 0.46 - 3, w - 6, 6);
  g.fillStyle = '#5a6678'; g.fillRect(x + 3, y + h * 0.46 - 3, w - 6, 1.6);
  // 처마
  g.strokeStyle = '#14181f'; g.lineWidth = 5; g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  // 기와 끝 망와
  g.fillStyle = '#4b5868';
  for (let rx = x + 8; rx < x + w - 6; rx += 10) {
    g.beginPath(); g.arc(rx, y + 6, 2.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(rx, y + h - 6, 2.2, 0, Math.PI * 2); g.fill();
  }
  // 남쪽 창호(한지 불빛)
  const wins = Math.max(1, Math.floor(w / 70));
  for (let i = 0; i < wins; i++) {
    const wx = x + (w / wins) * i + (w / wins) * 0.5 - 15;
    const lit = rnd() > 0.32;
    if (lit) {
      const gr = g.createRadialGradient(wx + 15, y + h - 3, 0, wx + 15, y + h - 3, 30);
      gr.addColorStop(0, 'rgba(255,196,110,.44)'); gr.addColorStop(1, 'rgba(255,196,110,0)');
      g.fillStyle = gr; g.fillRect(wx - 20, y + h - 26, 70, 40);
    }
    g.fillStyle = lit ? '#f1c070' : '#1a1712';
    g.fillRect(wx, y + h - 9, 30, 6);
    g.fillStyle = 'rgba(60,30,10,.55)';
    g.fillRect(wx + 9, y + h - 9, 1.5, 6); g.fillRect(wx + 19, y + h - 9, 1.5, 6);
  }
}

function drawStone(g, b, rnd, palette) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  g.fillRect(x, y, w, h);
  // 옥상 그라데이션
  const grd = g.createLinearGradient(x, y, x + w, y + h);
  grd.addColorStop(0, 'rgba(140,160,200,.10)'); grd.addColorStop(0.5, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,.22)');
  g.fillStyle = grd; g.fillRect(x, y, w, h);
  // 파라펫
  g.strokeStyle = palette.parapet; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.strokeRect(x + 6.5, y + 6.5, w - 13, h - 13);
  // 옥상 구조물
  g.fillStyle = 'rgba(0,0,0,.28)';
  const n = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const rx = x + 16 + rnd() * (w - 60), ry = y + 14 + rnd() * (h - 60);
    g.fillRect(rx, ry, 22 + rnd() * 18, 16 + rnd() * 12);
  }
  // 남측 입면
  const fy = y + h - 16;
  g.fillStyle = 'rgba(8,10,18,.7)'; g.fillRect(x + 4, fy, w - 8, 14);
  // 입면 창
  const cols = Math.max(2, Math.floor((w - 20) / 30));
  for (let i = 0; i < cols; i++) {
    const wx = x + 10 + (w - 20) / cols * i + ((w - 20) / cols - 13) * 0.5;
    const lit = rnd() > 0.42;
    g.fillStyle = lit ? '#f3c26c' : '#0c1018';
    g.fillRect(wx, fy + 3.5, 13, 7);
    if (lit) { g.fillStyle = 'rgba(255,190,100,.18)'; g.fillRect(wx - 4, fy + 1, 21, 12); }
  }
  // 간판
  if (b.name) {
    g.font = '700 11px ' + SANS;
    const tw = g.measureText(b.name).width + 16;
    const sx = x + w / 2 - tw / 2, sy = y + h - 31;
    g.fillStyle = '#231710'; g.fillRect(sx, sy, tw, 16);
    g.strokeStyle = 'rgba(231,184,102,.55)'; g.lineWidth = 1; g.strokeRect(sx + .5, sy + .5, tw - 1, 15);
    g.fillStyle = '#e8c07a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(b.name, x + w / 2, sy + 8.5);
  }
}

function drawBuilding(g, b, rnd) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  // 그림자
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 8, y + 10, w, h);

  if (b.custom === 'gov') { drawGov(g, b, rnd); return; }
  if (b.custom === 'station') { drawStation(g, b, rnd); return; }
  if (b.custom === 'safehouse') { drawSafehouse(g, b, rnd); return; }
  if (b.custom === 'annex') { drawAnnex(g, b, rnd); return; }

  if (b.type === 'hanok') {
    g.fillStyle = '#252c36'; drawHanok(g, b, rnd);
    if (b.name) {
      g.font = '700 11px ' + SANS;
      const tw = g.measureText(b.name).width + 16;
      const sx = x + w / 2 - tw / 2, sy = y + h - 34;
      g.fillStyle = '#261a12'; g.fillRect(sx, sy, tw, 16);
      g.strokeStyle = 'rgba(231,184,102,.45)'; g.lineWidth = 1; g.strokeRect(sx + .5, sy + .5, tw - 1, 15);
      g.fillStyle = '#e2b877'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(b.name, x + w / 2, sy + 8.5);
    }
  } else if (b.type === 'brick') {
    g.fillStyle = '#3b2c29';
    drawStone(g, b, rnd, { parapet: '#5c4841' });
    // 벽돌 줄눈
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1;
    for (let yy = y + 12; yy < y + h - 18; yy += 12) { g.beginPath(); g.moveTo(x + 7, yy + .5); g.lineTo(x + w - 7, yy + .5); g.stroke(); }
    if (b.custom === 'print') drawPrintDetail(g, b);
  } else {
    g.fillStyle = '#2f3444';
    drawStone(g, b, rnd, { parapet: '#586179' });
    if (b.custom === 'bank') {
      // 은행 기둥
      g.fillStyle = '#6b7389';
      for (let cx = x + 18; cx < x + w - 14; cx += 22) g.fillRect(cx, y + h - 30, 7, 14);
      g.fillStyle = '#ffd58a'; g.beginPath(); g.arc(x + w / 2, y + 22, 5, 0, Math.PI * 2); g.fill();
    }
  }
}

function drawPrintDetail(g, b) {
  // 인쇄소: 말린 전단지 더미 · 잉크통
  const x = b.x, y = b.y, w = b.w, h = b.h;
  for (let i = 0; i < 4; i++) {
    g.fillStyle = 'rgba(238,226,200,.75)';
    g.save(); g.translate(x + w - 34, y + 16 + i * 5); g.rotate(-0.08 + i * 0.05); g.fillRect(0, 0, 26, 18); g.restore();
  }
  g.fillStyle = '#1a1c24'; g.beginPath(); g.arc(x + 22, y + 22, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a4a5a'; g.beginPath(); g.arc(x + 22, y + 22, 5, 0, Math.PI * 2); g.fill();
}

function drawGov(g, b, rnd) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  g.fillStyle = '#333a4b'; g.fillRect(x, y, w, h);
  const grd = g.createLinearGradient(x, y, x, y + h);
  grd.addColorStop(0, 'rgba(150,170,210,.10)'); grd.addColorStop(1, 'rgba(0,0,0,.28)');
  g.fillStyle = grd; g.fillRect(x, y, w, h);
  g.strokeStyle = '#5d6781'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  // 지붕 구조
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1;
  for (let yy = y + 30; yy < y + h - 20; yy += 26) { g.beginPath(); g.moveTo(x + 10, yy + .5); g.lineTo(x + w - 10, yy + .5); g.stroke(); }
  // 중앙 돔
  const cx = x + w / 2, cy = y + 150;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(cx + 8, cy + 10, 92, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#414a5e'; g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4c566c'; g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(180,196,228,.28)'; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); g.lineTo(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86); g.stroke();
  }
  g.fillStyle = '#59647c'; g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8c07a'; g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,220,150,.10)'; g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.fill();
  // 남측 열주(기둥)
  g.fillStyle = 'rgba(6,8,14,.75)'; g.fillRect(x + 6, y + h - 26, w - 12, 22);
  for (let px = x + 30; px < x + w - 26; px += 26) {
    g.fillStyle = '#6c758c'; g.fillRect(px, y + h - 26, 8, 20);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(px, y + h - 26, 8, 2);
  }
  // 계단
  g.fillStyle = '#3b4254'; g.fillRect(cx - 110, y + h, 220, 14);
  g.fillStyle = '#4c556a'; g.fillRect(cx - 110, y + h, 220, 3);
  // 창
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 2; k++) {
      const wx = x + 70 + i * 100 + (i >= 3 ? 44 : 0), wy = y + h - 58 - k * 30;
      g.fillStyle = rnd() > 0.5 ? 'rgba(243,194,108,.8)' : '#0c1018';
      g.fillRect(wx, wy, 26, 12);
    }
  }
  drawLabel(g, '조선총독부', cx, y + 46, 26, '#e8c07a', '800');
}

function drawStation(g, b, rnd) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  g.fillStyle = '#4a2f2a'; g.fillRect(x, y, w, h);
  const grd = g.createLinearGradient(x, y, x + w, y + h);
  grd.addColorStop(0, 'rgba(255,180,130,.09)'); grd.addColorStop(1, 'rgba(0,0,0,.25)');
  g.fillStyle = grd; g.fillRect(x, y, w, h);
  g.strokeStyle = '#6d4a3c'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1;
  for (let yy = y + 26; yy < y + h - 22; yy += 20) { g.beginPath(); g.moveTo(x + 8, yy + .5); g.lineTo(x + w - 8, yy + .5); g.stroke(); }
  // 중앙 돔 + 시계
  const cx = x + w / 2, cy = y + 210;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(cx + 8, cy + 10, 82, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#57382e'; g.beginPath(); g.arc(cx, cy, 78, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c9b18a'; g.beginPath(); g.arc(cx, cy, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f5e8cc'; g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2a2018'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 20); g.stroke();
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 15, cy + 8); g.stroke();
  g.fillStyle = '#2a2018'; g.beginPath(); g.arc(cx, cy, 3.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,210,150,.25)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 76, 0, Math.PI * 2); g.stroke();
  // 동측 입면(정면): 아치 창
  g.fillStyle = 'rgba(8,8,14,.78)'; g.fillRect(x + w - 18, y + 10, 16, h - 20);
  for (let wy = y + 30; wy < y + h - 40; wy += 42) {
    const lit = rnd() > 0.3;
    g.fillStyle = lit ? '#ffcf85' : '#0d1018';
    g.beginPath(); g.moveTo(x + w - 14, wy + 22); g.lineTo(x + w - 14, wy + 8); g.arc(x + w - 9.5, wy + 8, 4.5, Math.PI, 0); g.lineTo(x + w - 5, wy + 22); g.closePath(); g.fill();
  }
  // 지붕 표기
  drawLabel(g, '경성역', cx, y + 60, 30, '#f2d29a', '800');
  // 역 앞 계단
  g.fillStyle = '#3b3d4c'; g.fillRect(x + w, 2090, 20, 70);
  g.fillStyle = '#565a6e'; g.fillRect(x + w, 2090, 4, 70);
}

function drawSafehouse(g, b, rnd) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  g.fillStyle = '#262d38'; drawHanok(g, b, rnd);
  // 따뜻한 한지 문
  const dx = x + w / 2;
  const gr = g.createRadialGradient(dx, y + h, 4, dx, y + h, 78);
  gr.addColorStop(0, 'rgba(255,200,110,.62)'); gr.addColorStop(0.5, 'rgba(255,180,90,.22)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(dx, y + h, 78, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd98f'; g.fillRect(dx - 20, y + h - 9, 40, 8);
  g.fillStyle = 'rgba(70,34,10,.6)'; g.fillRect(dx - 7, y + h - 9, 1.5, 8); g.fillRect(dx + 6, y + h - 9, 1.5, 8);
  // 청사초롱
  g.fillStyle = '#e0513f'; g.beginPath(); g.arc(x + 22, y + h + 5, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4d7fd0'; g.beginPath(); g.arc(x + w - 22, y + h + 5, 5, 0, Math.PI * 2); g.fill();
  drawLabel(g, '안가', dx, y + 44, 17, '#f0c880', '800');
}

function drawAnnex(g, b, rnd) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  g.fillStyle = '#272b39';
  drawStone(g, b, rnd, { parapet: '#454e63' });
  // 창살
  g.fillStyle = '#0b0e16';
  for (let i = 0; i < 4; i++) g.fillRect(x + 40 + i * 82, y + 26, 28, 14);
  g.fillStyle = 'rgba(140,150,175,.4)';
  for (let i = 0; i < 4; i++) { g.fillRect(x + 46 + i * 82, y + 26, 2, 14); g.fillRect(x + 56 + i * 82, y + 26, 2, 14); }
  // 금고 문 (남쪽 벽 중앙)
  const vx = x + w / 2, vy = y + h - 2;
  g.fillStyle = '#1a1d27'; g.beginPath(); g.arc(vx, vy, 17, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7c869b'; g.beginPath(); g.arc(vx, vy, 13, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#4a5164'; g.lineWidth = 2; g.beginPath(); g.arc(vx, vy, 8, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#232838'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(vx - 6, vy); g.lineTo(vx + 6, vy); g.moveTo(vx, vy - 6); g.lineTo(vx, vy + 6); g.stroke();
  g.fillStyle = 'rgba(255,205,120,.85)'; g.beginPath(); g.arc(vx, vy, 2.2, 0, Math.PI * 2); g.fill();
}

function drawLampStatic(g, x, y) {
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(x + 3, y + 4, 7, 5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#232836'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a5064'; g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd694'; g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill();
}

function drawCrate(g, c) {
  const x = c.x, y = c.y, w = c.w, h = c.h;
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 4, y + 5, w, h);
  g.fillStyle = '#3a2b1c'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#1f150c'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  g.strokeStyle = 'rgba(210,170,110,.35)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + w - 2, y + h - 2); g.moveTo(x + w - 2, y + 2); g.lineTo(x + 2, y + h - 2); g.stroke();
  g.fillStyle = 'rgba(255,220,160,.14)'; g.fillRect(x + 1, y + 1, w - 2, 3);
}

function drawTramStop(g, x, y) {
  g.fillStyle = '#20242f'; g.fillRect(x - 1.5, y - 22, 3, 24);
  g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(x, y - 26, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1c1508'; g.font = '700 8px ' + SANS; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('전차', x, y - 25.5);
}

export function buildStaticWorld() {
  const c = document.createElement('canvas');
  c.width = WORLD_W; c.height = WORLD_H;
  const g = c.getContext('2d');
  const rnd = mulberry32(19280401);

  // 어두운 지반
  g.fillStyle = '#0d1120'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  // 흙·자갈 결
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * WORLD_W, y = rnd() * WORLD_H;
    g.fillStyle = rnd() > .5 ? 'rgba(60,70,100,.10)' : 'rgba(0,0,0,.22)';
    g.fillRect(x, y, 2 + rnd() * 3, 2 + rnd() * 2);
  }

  // 공원 바탕
  drawPark(g, rnd);

  // 도로 · 광장 · 골목
  for (let i = 0; i < ROADS.length; i++) drawRoadBase(g, ROADS[i], rnd);
  for (let i = 0; i < PAVEMENTS.length; i++) drawRoadBase(g, PAVEMENTS[i], rnd);

  // 노면 표기
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 30px ' + SERIF; g.fillStyle = 'rgba(230,210,170,.10)';
  g.fillText('종  로', 1150, 1046);
  g.fillText('종  로', 2750, 1046);
  g.font = '800 24px ' + SERIF; g.fillStyle = 'rgba(230,210,170,.09)';
  g.fillText('을 지 로', 520, 1756);
  g.fillText('을 지 로', 2200, 1756);
  g.font = '700 22px ' + SERIF; g.fillStyle = 'rgba(230,210,170,.12)';
  g.fillText('총독부 광장', 1700, 838);
  g.fillText('경성역 광장', 1600, 2060);
  g.font = '700 18px ' + SERIF; g.fillText('파고다공원', 2900, 612);

  // 광장 로제트 장식
  g.strokeStyle = 'rgba(220,200,160,.10)'; g.lineWidth = 3;
  for (let r = 60; r <= 220; r += 40) { g.beginPath(); g.arc(1700, 760, r, 0, Math.PI * 2); g.stroke(); }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    g.beginPath(); g.moveTo(1700 + Math.cos(a) * 40, 760 + Math.sin(a) * 40); g.lineTo(1700 + Math.cos(a) * 220, 760 + Math.sin(a) * 220); g.stroke();
  }
  g.strokeStyle = 'rgba(220,200,160,.12)'; g.lineWidth = 3;
  for (let r = 70; r <= 170; r += 34) { g.beginPath(); g.arc(1760, 2050, r, 0, Math.PI * 2); g.stroke(); }

  // 전차 선로
  drawRails(g);

  // 담장 · 공원 출입구
  drawWallsAndGate(g);

  // 건물 그림자 → 건물
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      if (pass === 0) {
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(b.x + 8, b.y + 10, b.w, b.h);
      } else {
        drawBuilding(g, b, rnd);
      }
    }
  }

  // 화단 · 팔각정
  for (let i = 0; i < PLANTERS.length; i++) drawPlanter(g, PLANTERS[i]);

  // 나무
  for (let i = 0; i < TREES.length; i++) drawTree(g, TREES[i][0], TREES[i][1], rnd, 1);

  // 상자
  for (let i = 0; i < CRATES.length; i++) drawCrate(g, CRATES[i]);

  // 전차 정류장 표지
  drawTramStop(g, 1200, 992); drawTramStop(g, 2820, 992);

  // 가로등 기둥
  for (let i = 0; i < LAMPS.length; i++) drawLampStatic(g, LAMPS[i][0], LAMPS[i][1]);

  // 전선(가로지르는 얇은 선)
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
  for (let x = 260; x < 3200; x += 400) {
    g.beginPath(); g.moveTo(x, 984); g.quadraticCurveTo(x + 200, 1020, x + 400, 984); g.stroke();
  }

  return c;
}
