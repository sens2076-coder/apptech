// 독립군 머지 v2 — 영웅 10인 실존 인물 커스텀 벡터 초상 & 하위 등급 아바타
// 모든 좌표는 100×100 박스(-50..50) 기준. 외부 라이브러리 0.

export const ROLE_KEYS = ['warrior', 'archer', 'control', 'mage', 'summon'];
export const ROLES = {
  warrior: { key: 'warrior', name: '전사', glyph: '⚔️', color: '#ff5d4f', deep: '#5a120e', light: '#ffc4ba', mid: '#c23a30' },
  archer: { key: 'archer', name: '궁수', glyph: '🏹', color: '#45d483', deep: '#0a4030', light: '#c2ffe0', mid: '#1f9a5f' },
  control: { key: 'control', name: '제어', glyph: '🕸️', color: '#9d8cff', deep: '#2a1f63', light: '#dcd4ff', mid: '#6552c9' },
  mage: { key: 'mage', name: '마법', glyph: '✨', color: '#5bc8ff', deep: '#0d3a5c', light: '#c9ecff', mid: '#2b8fd6' },
  summon: { key: 'summon', name: '소환', glyph: '📣', color: '#ffb23e', deep: '#5c3406', light: '#ffe0ad', mid: '#c97d1c' },
};

export const HERO_LIST = [
  {
    id: 'kimsangok', name: '김상옥', role: 'warrior', org: '의열단', life: '1889 — 1923',
    history: '1923년 종로경찰서에 폭탄을 던지고 시내 한복판에서 총격전을 벌이다 순국한 의열단원.',
    ult: { name: '종로 시가전!', desc: '양손 권총 섬광으로 맵 내 다수 적을 초고속 연사·넉백한다.' },
    quote: '시가전은 내가 맡는다!',
  },
  {
    id: 'yoonbonggil', name: '윤봉길', role: 'warrior', org: '한인애국단', life: '1908 — 1932',
    history: '1932년 상하이 훙커우 공원 의식장에 도시락 폭탄을 던져 일제 요인들을 응징했다.',
    ult: { name: '도시락 폭탄 투척!', desc: '포물선으로 던진 폭탄이 거대 폭발을 일으켜 광역 고피해와 방어 파괴를 입힌다.' },
    quote: '이 도시락, 받아라!',
  },
  {
    id: 'ahnjunggeun', name: '안중근', role: 'archer', org: '대한의군', life: '1879 — 1910',
    history: '1909년 하얼빈역에서 이토 히로부미를 저격한 대한의군 참모중장. 1910년 순국.',
    ult: { name: '하얼빈의 한 발!', desc: '화면이 암전되고 붉은 조준선이 보스·최강 적을 꿰뚫는 초고화력 저격 관통탄.' },
    quote: '단 한 발이면 충분하다.',
  },
  {
    id: 'hongbeomdo', name: '홍범도', role: 'archer', org: '대한독립군', life: '1868 — 1943',
    history: '대한독립군 총사령. 1920년 6월 봉오동 전투에서 일본군 월강추격대를 대파했다.',
    ult: { name: '봉오동 매복 사격!', desc: '3갈래 황금 예광 관통탄이 맵 전체를 휩쓸어 모든 적을 꿰뚫는다.' },
    quote: '골짜기로 끌어들여라!',
  },
  {
    id: 'namjahyeon', name: '남자현', role: 'control', org: '서로군정서', life: '1872 — 1933',
    history: '1932년 혈서로 항일의지를 알리고 만주와 국내를 오가며 독립운동을 이끈 여성 독립운동가.',
    ult: { name: '혈서의 맹세!', desc: '붉은 묵 파동이 퍼지며 적 전체를 3초 속박하고 지속 출혈 피해를 입힌다.' },
    quote: '이 피로 맹세하노라.',
  },
  {
    id: 'jeongjeonghwa', name: '정정화', role: 'control', org: '임시정부 특파원', life: '1900 — 1991',
    history: '상하이·충칭의 임시정부와 국내를 오가며 군자금과 밀서를 전달한 임정 특파원.',
    ult: { name: '임정 특파 밀령!', desc: '안개 장막으로 적 전체를 4초간 50% 감속시키고 군자금을 대량 획득한다.' },
    quote: '밀서는 내가 직접 전한다.',
  },
  {
    id: 'kimgu', name: '김구', role: 'mage', org: '대한민국임시정부', life: '1876 — 1949',
    history: '대한민국 임시정부 주석. 1940년 한국광복군 창설을 이끌어 국내 진공을 준비했다.',
    ult: { name: '백범의 지휘!', desc: '5초간 아군 전체 공격력 +45%·공속 +30%, 다른 영웅의 필살기 충전을 앞당긴다.' },
    quote: '겨레의 길을 열라!',
  },
  {
    id: 'songkijeong', name: '손기정', role: 'mage', org: '1936 베를린 올림픽', life: '1912 — 2002',
    history: '1936년 베를린 올림픽 마라톤 금메달. 동아일보가 사진 속 일장기를 지워 보도할 만큼 세계를 울린 조선의 마라토너.',
    ult: { name: '베를린의 질주!', desc: '월계관 금빛 돌풍이 맵을 가로지르며 5초간 아군 공속 +50%·치명타 +30%.' },
    quote: '끝까지 달린다!',
  },
  {
    id: 'yugwansun', name: '유관순', role: 'summon', org: '3·1운동', life: '1902 — 1920',
    history: '1919년 아우내 장터 만세 시위를 주도하다 옥중에서 순국한 열일곱의 만세 소녀.',
    ult: { name: '대한독립만세!', desc: '태극기를 든 시민 무리가 행군로를 따라 화면을 휩쓸며 적에게 대량 피해와 넉백을 준다.' },
    quote: '대한독립만세!',
  },
  {
    id: 'kimjwajin', name: '김좌진', role: 'summon', org: '북로군정서', life: '1889 — 1930',
    history: '북로군정서 총사령. 1920년 10월 청산리 대첩을 지휘해 일본군을 격파했다.',
    ult: { name: '모두 돌격하라!', desc: '독립군 분대를 약 2초간 필드에 소환해 맵 전체에 집중 총격을 난사한다.' },
    quote: '전군, 돌격!',
  },
];
HERO_LIST.forEach((h) => { h.grade = 4; h.ultKey = 'hero_' + h.id; });
export const HEROES = Object.fromEntries(HERO_LIST.map((h) => [h.id, h]));
export const HEROES_BY_ROLE = ROLE_KEYS.reduce((m, r) => { m[r] = HERO_LIST.filter((h) => h.role === r); return m; }, {});

export const GRADE_TITLES = {
  warrior: ['', '의열 견습', '의열 단원', '행동 정예'],
  archer: ['', '저격 견습', '포수 단원', '사격 정예'],
  control: ['', '첩보 견습', '밀정 단원', '특파 정예'],
  mage: ['', '선전 견습', '문예 단원', '지휘 정예'],
  summon: ['', '호소 견습', '만세 단원', '의용 정예'],
};
export const GRADE_NAMES = ['', '견습', '단원', '정예', '영웅'];
export const GRADE_COLORS = ['', '#a9b2c7', '#cfe6ff', '#ffd166', '#ffe27a'];

/* ══════════════════════ 공통 드로잉 헬퍼 ══════════════════════ */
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
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function poly(c, pts, fill, stroke, lw = 1.3) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
const OL = 'rgba(8,10,20,.55)';

export function drawTaegeuk(c, x, y, r, rot = -0.45) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
  // 위 빨강 / 아래 파랑
  c.fillStyle = '#cd2e3a'; c.fillRect(-r, -r, r * 2, r);
  c.fillStyle = '#0047a0'; c.fillRect(-r, 0, r * 2, r);
  // S 곡선
  c.fillStyle = '#cd2e3a'; c.beginPath(); c.arc(-r / 2, 0, r / 2, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0047a0'; c.beginPath(); c.arc(r / 2, 0, r / 2, 0, Math.PI * 2); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(20,16,10,.35)'; c.lineWidth = Math.max(1, r * 0.12);
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
}

// 태극기 (깃발만). (x,y) = 깃발 좌상단 기준.
export function drawTaegeukgi(c, x, y, w, h, opt = {}) {
  const t = opt.time ?? 0;
  const amp = opt.amp ?? 1;
  c.save();
  const segs = 8;
  // 깃발 물결: 세로로 나눈 띠를 사인파로 흔든다
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs, u1 = (i + 1) / segs;
    const wv0 = Math.sin(u0 * Math.PI * 2.4 + t * 6) * h * 0.055 * amp * u0;
    const wv1 = Math.sin(u1 * Math.PI * 2.4 + t * 6) * h * 0.055 * amp * u1;
    const lift0 = Math.cos(u0 * Math.PI * 2.4 + t * 6) * h * 0.03 * amp * u0;
    const lift1 = Math.cos(u1 * Math.PI * 2.4 + t * 6) * h * 0.03 * amp * u1;
    c.beginPath();
    c.moveTo(x + w * u0, y + wv0 + lift0);
    c.lineTo(x + w * u1, y + wv1 + lift1);
    c.lineTo(x + w * u1, y + h + wv1 - lift1);
    c.lineTo(x + w * u0, y + h + wv0 - lift0);
    c.closePath();
    c.fillStyle = i % 2 ? '#f6f2e4' : '#fdfaf0'; c.fill();
  }
  // 태극 (중앙)
  const cxm = x + w * 0.5, cym = y + h * 0.5 + Math.sin(0.5 * Math.PI * 2.4 + t * 6) * h * 0.03 * amp;
  drawTaegeuk(c, cxm, cym, h * 0.25, -0.58);
  // 4괘 (검은 막대 3개씩)
  const trigram = (tx, ty, rot, pattern) => {
    c.save(); c.translate(tx, ty); c.rotate(rot);
    const bw = h * 0.24, bh = h * 0.042, gap = h * 0.062;
    for (let k = 0; k < 3; k++) {
      const yy = (k - 1) * gap - bh / 2;
      c.fillStyle = '#15161b';
      if (pattern[k] === 1) { c.fillRect(-bw / 2, yy, bw, bh); }
      else { c.fillRect(-bw / 2, yy, bw * 0.42, bh); c.fillRect(bw * 0.08, yy, bw * 0.42, bh); }
    }
    c.restore();
  };
  const dx = w * 0.28, dy = h * 0.28;
  trigram(cxm - dx, cym - dy, -0.96, [1, 1, 1]);   // 건
  trigram(cxm + dx, cym - dy, 0.96, [0, 1, 0]);    // 감
  trigram(cxm - dx, cym + dy, 0.96, [0, 0, 0]);    // 곤
  trigram(cxm + dx, cym + dy, -0.96, [0, 1, 1]);   // 이
  // 테두리
  c.strokeStyle = 'rgba(40,32,20,.5)'; c.lineWidth = Math.max(1, h * 0.035);
  c.strokeRect(x, y, w, h);
  c.restore();
}

function face(c, o = {}) {
  const skin = o.skin || '#e8b48a';
  const skinL = o.skinL || '#f8d0ac';
  const shade = o.shade || '#c58c64';
  // 목
  c.fillStyle = shade; rr(c, -7.5, 2, 15, 13, 4); c.fill();
  // 귀
  c.fillStyle = skin;
  ell(c, -17, -12, 3.6, 5.2); c.fill();
  ell(c, 17, -12, 3.6, 5.2); c.fill();
  // 얼굴
  const g = c.createLinearGradient(0, -34, 0, 8);
  g.addColorStop(0, skinL); g.addColorStop(1, skin);
  c.fillStyle = g; ell(c, 0, -13, 16.4, 19); c.fill();
  c.strokeStyle = 'rgba(60,30,15,.32)'; c.lineWidth = 1.2; c.stroke();
  // 볼터치
  c.fillStyle = o.blush || 'rgba(200,90,70,.14)';
  ell(c, -10.5, -4, 4, 2.4); c.fill(); ell(c, 10.5, -4, 4, 2.4); c.fill();
  // 눈썹
  const bw = o.browW || 2.1;
  c.strokeStyle = o.brow || '#2a1b12'; c.lineWidth = bw; c.lineCap = 'round';
  const tilt = o.browTilt ?? -1.2;
  c.beginPath();
  c.moveTo(-11.6, -17.6 + tilt); c.lineTo(-4.6, -16.4 + tilt * 0.3);
  c.moveTo(11.6, -17.6 + tilt); c.lineTo(4.6, -16.4 + tilt * 0.3);
  c.stroke();
  // 눈
  if (o.eyes !== 'closed') {
    c.fillStyle = '#20160f';
    ell(c, -7.6, -10.8, 2.5, 3.1); c.fill();
    ell(c, 7.6, -10.8, 2.5, 3.1); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)';
    ell(c, -8.4, -11.8, 0.85, 0.95); c.fill(); ell(c, 6.8, -11.8, 0.85, 0.95); c.fill();
  } else {
    c.strokeStyle = '#20160f'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-10, -10.5); c.lineTo(-5.2, -10.5); c.moveTo(5.2, -10.5); c.lineTo(10, -10.5); c.stroke();
  }
  // 코
  c.strokeStyle = 'rgba(120,70,45,.55)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(0.4, -7.6); c.lineTo(-1.6, -2.6); c.lineTo(1.8, -2.2); c.stroke();
  // 입
  if (o.lip) {
    c.fillStyle = o.lip;
    c.beginPath(); c.moveTo(-4.6, 1.8); c.quadraticCurveTo(0, 0.6, 4.6, 1.8); c.quadraticCurveTo(0, 5.4, -4.6, 1.8); c.fill();
  } else {
    c.strokeStyle = o.mouth || '#7c3a2e'; c.lineWidth = 1.9; c.lineCap = 'round';
    if (o.smile) { c.beginPath(); c.arc(0, 0.4, 4.6, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke(); }
    else if (o.frown) { c.beginPath(); c.moveTo(-4.6, 3.2); c.quadraticCurveTo(0, 1.2, 4.6, 3.2); c.stroke(); }
    else { c.beginPath(); c.moveTo(-4.2, 2.2); c.lineTo(4.2, 2.2); c.stroke(); }
  }
  // 주름
  if (o.wrinkles) {
    c.strokeStyle = 'rgba(110,65,45,.4)'; c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-10.5, -3.2); c.lineTo(-6, -2.6); c.moveTo(10.5, -3.2); c.lineTo(6, -2.6);
    c.moveTo(-5.4, -19.6); c.lineTo(5.4, -19.6);
    c.stroke();
  }
  // 콧수염
  if (o.mustache) {
    c.fillStyle = o.mustache;
    ell(c, 0, -1.8, 8.4, 2.5); c.fill();
    ell(c, -7.2, 0.2, 4, 1.9, 0.32); c.fill();
    ell(c, 7.2, 0.2, 4, 1.9, -0.32); c.fill();
  }
}

function torso(c, o) {
  const { color, light, dark, lapel, shirt = '#f4f0e4', line = OL } = o;
  // 어깨~가슴
  const g = c.createLinearGradient(0, 6, 0, 52);
  g.addColorStop(0, light || color); g.addColorStop(0.45, color); g.addColorStop(1, dark || color);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-37, 52);
  c.bezierCurveTo(-37, 30, -33, 18, -20, 11);
  c.lineTo(-8, 6); c.lineTo(8, 6); c.lineTo(20, 11);
  c.bezierCurveTo(33, 18, 37, 30, 37, 52);
  c.closePath(); c.fill();
  c.strokeStyle = line; c.lineWidth = 1.5; c.stroke();
  // 셔츠 V
  if (shirt) {
    poly(c, [[-7, 7], [7, 7], [0, 24]], shirt);
  }
  // 깃 (라펠)
  if (lapel) {
    poly(c, [[-12, 9], [-2, 7], [-8, 26], [-16, 18]], lapel);
    poly(c, [[12, 9], [2, 7], [8, 26], [16, 18]], lapel);
  }
}

function buttonRow(c, x, y0, n, gap, r = 2.1, color = '#e6b94a') {
  for (let i = 0; i < n; i++) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y0 + i * gap, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(40,25,5,.5)'; c.lineWidth = 0.9; c.stroke();
  }
}

function hand(c, x, y, r = 5.2, skin = '#e8b48a') {
  c.fillStyle = skin; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(50,25,12,.45)'; c.lineWidth = 1.2; c.stroke();
}

// 권총 (손 포함). (x,y)=손잡이 위치, ang=총이 향하는 각도(라디안, -PI/2 = 위)
function pistol(c, x, y, ang, s = 1, skin = '#e8b48a', steel = '#cfd6e2', grip = '#6b4226') {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  // 총열
  c.fillStyle = steel; rr(c, -4.2, -30, 8.4, 27, 2.4); c.fill();
  c.strokeStyle = 'rgba(20,24,34,.6)'; c.lineWidth = 1.1; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-2.6, -29, 1.8, 22);
  // 슬라이드 홈
  c.fillStyle = 'rgba(40,48,64,.55)'; c.fillRect(-4.2, -24, 8.4, 1.6); c.fillRect(-4.2, -13, 8.4, 1.6);
  // 방아쇠울
  c.strokeStyle = steel; c.lineWidth = 2; c.beginPath(); c.arc(0, -2, 5.5, -0.2, 1.8); c.stroke();
  // 손잡이
  c.save(); c.rotate(0.28);
  c.fillStyle = grip; rr(c, -4, -2, 8.6, 13, 2.6); c.fill();
  c.strokeStyle = 'rgba(20,12,6,.6)'; c.lineWidth = 1; c.stroke();
  c.restore();
  // 총구
  c.fillStyle = '#2a303c'; ell(c, 0, -30.5, 2.6, 2.6); c.fill();
  c.restore();
  hand(c, x, y + 1.5, 5, skin);
}

/* ══════════════════════ 영웅 10인 개별 초상 ══════════════════════ */

function heroKimSangOk(c) {
  // 어두운 코트 (깃 안쪽 붉은 줄)
  torso(c, { color: '#242a38', light: '#39445c', dark: '#141925', lapel: '#1a1f2c', shirt: '#d9dde6' });
  // 셔츠 넥타이
  poly(c, [[-2.2, 8], [2.2, 8], [1.8, 22], [-1.8, 22]], '#8f2630');
  // 코트 단추
  buttonRow(c, 0, 30, 3, 7, 1.9, '#c9a24b');
  // 붉은 인대/스카프
  c.strokeStyle = '#b0362f'; c.lineWidth = 3.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-13, 12); c.quadraticCurveTo(0, 17, 13, 12); c.stroke();
  face(c, { brows: true, browTilt: 1.4, browW: 2.4, mouth: '#6b2f26', frown: true });
  // 모자 챙 그림자
  c.fillStyle = 'rgba(10,10,18,.35)'; ell(c, 0, -27.5, 21, 4.5); c.fill();
  // 중절모
  c.fillStyle = '#191c26'; ell(c, 0, -27.5, 31, 6.2); c.fill();
  c.strokeStyle = 'rgba(70,80,110,.6)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#222635';
  c.beginPath();
  c.moveTo(-16.5, -27.5);
  c.quadraticCurveTo(-16, -42, -11.5, -45.5);
  c.lineTo(11.5, -45.5);
  c.quadraticCurveTo(16, -42, 16.5, -27.5);
  c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
  // 모자 밴드 (진홍)
  c.fillStyle = '#b0362f'; rr(c, -16.2, -32.5, 32.4, 5.2, 1.6); c.fill();
  c.fillStyle = '#e6b94a'; c.fillRect(-2, -32.2, 4, 4.6);
  // 모자 하이라이트
  c.strokeStyle = 'rgba(150,165,200,.25)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-11, -43); c.lineTo(-8, -35); c.stroke();
  // 양손 권총 (양옆으로 치켜듦)
  pistol(c, -29, 25, -0.22, 0.98, '#efc09a', '#c9d2e0', '#5a3920');
  pistol(c, 29, 25, 0.22, 0.98, '#efc09a', '#c9d2e0', '#5a3920');
  // 총구 섬광
  const fl = (cx, cy) => {
    c.fillStyle = '#ffd166';
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const r = i % 2 ? 2.4 : 6.4; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath(); c.fill();
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(cx, cy, 2.3, 0, 7); c.fill();
  };
  fl(-36, -5); fl(36, -5);
}

function heroYoonBongGil(c) {
  // 트렌치코트 (카키)
  torso(c, { color: '#b08e5e', light: '#d2b57e', dark: '#7c6238', lapel: '#96784c', shirt: '#f1ead8' });
  // 셔츠 넥타이
  poly(c, [[-2.4, 7], [2.4, 7], [1.8, 19], [-1.8, 19]], '#3c4a5c');
  // 트렌치 벨트 + 버클
  c.fillStyle = '#6d4f2c'; rr(c, -30, 37, 60, 7.5, 2.2); c.fill();
  c.fillStyle = '#e6b94a'; rr(c, -5.5, 36.2, 11, 9.2, 2); c.fill();
  c.fillStyle = '#6d4f2c'; rr(c, -2.6, 38.2, 5.2, 5.2, 1); c.fill();
  // 코트 깃 단추
  buttonRow(c, -21, 22, 2, 9, 2, '#6d4f2c'); buttonRow(c, 21, 22, 2, 9, 2, '#6d4f2c');
  // 어깨 견장
  c.fillStyle = '#8a6c40'; rr(c, -32, 17, 15, 5.5, 2.5); c.fill(); rr(c, 17, 17, 15, 5.5, 2.5); c.fill();
  face(c, { brows: true, browTilt: -0.8, browW: 2, mouth: '#7c3a2e', smile: false });
  // 머리 (짧은 흑발, 가르마)
  c.fillStyle = '#221913';
  c.beginPath();
  c.moveTo(-17.2, -19);
  c.quadraticCurveTo(-18, -34.5, 0, -35.5);
  c.quadraticCurveTo(18.5, -34.5, 17.2, -19);
  c.quadraticCurveTo(12, -28, 3, -28.5);
  c.quadraticCurveTo(-3, -33, -9, -28);
  c.quadraticCurveTo(-14, -27, -17.2, -19);
  c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.1; c.stroke();
  // 둥근테 안경
  c.strokeStyle = '#f2dfa8'; c.lineWidth = 2;
  c.beginPath(); c.arc(-7.6, -10.8, 6.3, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(7.6, -10.8, 6.3, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(-1.5, -11.5); c.lineTo(1.5, -11.5); c.moveTo(-14, -12); c.lineTo(-17, -13); c.moveTo(14, -12); c.lineTo(17, -13); c.stroke();
  c.fillStyle = 'rgba(190,225,255,.22)';
  ell(c, -8.5, -11.8, 4.2, 4.2); c.fill(); ell(c, 6.8, -11.8, 4.2, 4.2); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.4;
  c.beginPath(); c.arc(-9, -12.5, 4.2, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
  // 도시락 폭탄 (왼손에 든 상자)
  c.save(); c.translate(23, 23); c.rotate(-0.14);
  c.fillStyle = '#5c6a4d'; rr(c, -14, -9, 28, 19, 4); c.fill();
  c.strokeStyle = 'rgba(15,20,10,.7)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#77855f'; rr(c, -14, -9, 28, 5, 3); c.fill();
  // 띠와 손잡이
  c.fillStyle = '#c9a24b'; c.fillRect(-2.2, -9, 4.4, 19);
  c.strokeStyle = '#3c3020'; c.lineWidth = 2; c.beginPath(); c.arc(0, -9, 6, Math.PI, 0); c.stroke();
  // 시계 다이얼
  c.fillStyle = '#f4ecd8'; c.beginPath(); c.arc(7.5, 3, 4.4, 0, 7); c.fill();
  c.strokeStyle = '#8f2630'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(7.5, 3); c.lineTo(7.5, 0.2); c.lineTo(10, 3.4); c.stroke();
  c.fillStyle = '#d64541'; c.beginPath(); c.arc(-8, 3.4, 2, 0, 7); c.fill();
  c.restore();
  hand(c, 11, 29, 4.8, '#efc09a');
}

function heroAhnJungGeun(c) {
  // 대한의군 코트 (짙은 감색, 금 단추)
  torso(c, { color: '#2a3040', light: '#414b63', dark: '#171c28', lapel: '#333c50', shirt: '#e9e4d6' });
  poly(c, [[-2, 8], [2, 8], [1.4, 20], [-1.4, 20]], '#5a2a2a');
  buttonRow(c, -10, 28, 3, 8, 2, '#e6b94a');
  buttonRow(c, 10, 28, 3, 8, 2, '#e6b94a');
  // 가죽 크로스 벨트
  c.strokeStyle = '#6b4a2a'; c.lineWidth = 4.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-24, 15); c.lineTo(22, 50); c.stroke();
  face(c, { brows: true, browTilt: 1.8, browW: 2.5, mustache: '#241811', mouth: '#6b2f26', frown: true });
  // 군모 (첨모)
  c.fillStyle = '#151b2a'; ell(c, 0, -25, 27, 7.2); c.fill();     // 챙(아래)
  c.fillStyle = '#0d1220';
  c.beginPath(); c.moveTo(-20, -25); c.quadraticCurveTo(-24, -24, -18, -20); c.lineTo(8, -22); c.lineTo(20, -25); c.closePath(); c.fill();
  // 모자 몸통 (원통형)
  c.fillStyle = '#222b3f';
  c.beginPath();
  c.moveTo(-19, -25);
  c.lineTo(-21.5, -40);
  c.quadraticCurveTo(0, -50, 21.5, -40);
  c.lineTo(19, -25);
  c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
  // 금 밴드 + 휘장
  c.fillStyle = '#e6b94a'; rr(c, -19.6, -30, 39.2, 4.6, 1.4); c.fill();
  c.fillStyle = '#ffd978'; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 2.6 : 5.4; c.lineTo(0 + Math.cos(a) * r, -37 + Math.sin(a) * r); }
  c.closePath(); c.fill();
  // 브라우닝 권총 (오른손, 어깨 옆으로 세움)
  pistol(c, 26, 25, -0.02, 1.08, '#eec09a', '#b9c3d2', '#5a3a22');
  // 총구 연기
  c.fillStyle = 'rgba(230,235,245,.4)'; c.beginPath(); c.arc(27.6, -8, 3.2, 0, 7); c.fill();
  c.fillStyle = 'rgba(230,235,245,.25)'; c.beginPath(); c.arc(28.6, -14, 4.4, 0, 7); c.fill();
}

function heroHongBeomDo(c) {
  // 야전 군복 (올리브)
  torso(c, { color: '#5b6744', light: '#7c8a5f', dark: '#3c462c', lapel: '#4c5838', shirt: '#e7e0cc' });
  buttonRow(c, 0, 26, 4, 7, 1.9, '#d8c07a');
  // 탄띠 (가슴 대각선)
  c.strokeStyle = '#6d4f2c'; c.lineWidth = 5; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(-22, 12); c.lineTo(24, 50); c.stroke();
  for (let i = 0; i < 5; i++) {
    c.fillStyle = '#e6b94a';
    const t = 0.18 + i * 0.17;
    c.beginPath(); c.arc(-22 + 46 * t, 12 + 38 * t, 2, 0, 7); c.fill();
  }
  face(c, { skin: '#d69b6c', skinL: '#eab88a', shade: '#b07a4f', brows: true, browTilt: 1.6, browW: 2.7, brow: '#4a3a2a', mustache: '#5a4a3a', mouth: '#6b3126', frown: true, wrinkles: true });
  // 만주 털모자 (털 귀덮개)
  c.fillStyle = '#5a3e26';
  c.beginPath();
  c.moveTo(-24, -22);
  c.quadraticCurveTo(-27, -44, 0, -47);
  c.quadraticCurveTo(27, -44, 24, -22);
  c.lineTo(20, -18); c.lineTo(-20, -18);
  c.closePath(); c.fill();
  // 귀덮개
  c.fillStyle = '#4a3220';
  rr(c, -25.5, -26, 8.5, 21, 4); c.fill(); rr(c, 17, -26, 8.5, 21, 4); c.fill();
  // 털결
  c.strokeStyle = 'rgba(160,120,80,.5)'; c.lineWidth = 1.6; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = -18 + i * 4.5;
    c.beginPath(); c.moveTo(x, -43 + Math.abs(i - 4) * 1.1); c.lineTo(x + 1.5, -33); c.stroke();
  }
  c.strokeStyle = 'rgba(30,20,10,.5)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-24, -31); c.lineTo(24, -31); c.stroke();
  // 모자 앞 휘장 (붉은 별)
  c.fillStyle = '#c0392b';
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 1.7 : 3.8; c.lineTo(0 + Math.cos(a) * r, -37 + Math.sin(a) * r); }
  c.closePath(); c.fill();
  // 장총 (오른쪽 세로로 세워 듦)
  c.save(); c.translate(33, 14); c.rotate(0.06);
  c.fillStyle = '#7a4b27'; rr(c, -3.4, 4, 6.8, 22, 2); c.fill();     // 개머리판
  c.fillStyle = '#86562e'; rr(c, -3, -8, 6, 16, 2); c.fill();        // 방아쇠 부근
  c.fillStyle = '#c6cedb'; rr(c, -2.2, -42, 4.4, 36, 1.6); c.fill(); // 총열
  c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-1.3, -40, 1.3, 30);
  c.fillStyle = '#3c2a18'; rr(c, -4.5, -6, 9, 2.2, 1); c.fill();
  c.strokeStyle = '#b9a06a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -14); c.lineTo(0, -28); c.stroke(); // 가죽끈
  c.restore();
  hand(c, 31, 16, 5.2, '#d69b6c');
}

function heroNamJaHyeon(c) {
  // 흰 저고리 (깃·고름은 보랏빛)
  torso(c, { color: '#ece6d8', light: '#ffffff', dark: '#bdb5a2', lapel: '#d9d0bc', shirt: '#e7e0d0', line: 'rgba(60,50,30,.45)' });
  // 옷고름
  c.fillStyle = '#6a3f8f';
  c.beginPath(); c.moveTo(-3, 16); c.quadraticCurveTo(-12, 24, -10, 36); c.quadraticCurveTo(-5, 34, -3, 26); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(2, 16); c.quadraticCurveTo(10, 26, 8, 40); c.quadraticCurveTo(3, 36, 2, 26); c.closePath(); c.fill();
  // 어깨 주름
  c.strokeStyle = 'rgba(110,100,80,.3)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-28, 26); c.quadraticCurveTo(-22, 40, -20, 50); c.moveTo(28, 26); c.quadraticCurveTo(22, 40, 20, 50); c.stroke();
  // 쪽진 머리 (회색 섞인 흑발)
  c.fillStyle = '#3a3634';
  c.beginPath();
  c.moveTo(-17.5, -14);
  c.quadraticCurveTo(-21, -35, 0, -37.5);
  c.quadraticCurveTo(21, -35, 17.5, -14);
  c.quadraticCurveTo(12, -27, 0, -27.5);
  c.quadraticCurveTo(-12, -27, -17.5, -14);
  c.closePath(); c.fill();
  // 쪽 (뒤 머리)
  c.fillStyle = '#33302e'; ell(c, 0, -38.5, 8.5, 6.2); c.fill();
  // 비녀
  c.strokeStyle = '#d8b25a'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-11, -41.5); c.lineTo(12, -36.5); c.stroke();
  c.fillStyle = '#d0453e'; c.beginPath(); c.arc(13.5, -36, 2.4, 0, 7); c.fill();
  // 머리카락 하이라이트
  c.strokeStyle = 'rgba(180,175,170,.4)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-13, -27); c.quadraticCurveTo(-8, -34, 0, -34.5); c.stroke();
  face(c, { skin: '#e2b38d', skinL: '#f2cba8', shade: '#bd8d68', brows: true, browTilt: -1.6, browW: 1.8, brow: '#4a4440', mouth: '#7c3a36', frown: true, wrinkles: true, lip: null });
  // 귀걸이
  c.fillStyle = '#e6b94a'; c.beginPath(); c.arc(-17.5, -6, 1.8, 0, 7); c.fill();
  // 밀서 (왼손, 가슴 앞)
  c.save(); c.translate(-26, 28); c.rotate(-0.2);
  c.fillStyle = '#f7f0dc'; rr(c, -11, -7.5, 21, 15, 2); c.fill();
  c.strokeStyle = 'rgba(60,40,20,.6)'; c.lineWidth = 1.1; c.stroke();
  c.strokeStyle = 'rgba(90,60,40,.5)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-7, -3.5); c.lineTo(6, -3.5); c.moveTo(-7, 0); c.lineTo(4, 0); c.moveTo(-7, 3.4); c.lineTo(6, 3.4); c.stroke();
  c.fillStyle = '#b0362f'; rr(c, 3.2, 2.2, 4.6, 4.6, 1); c.fill();
  c.restore();
  hand(c, -20, 33, 4.6, '#e2b38d');
  // 작은 권총 (오른손)
  pistol(c, 28, 30, 0.3, 0.82, '#e2b38d', '#9aa4b6', '#3a2a20');
}

function heroJeongJeongHwa(c) {
  // 망토 (짙은 청록)
  c.fillStyle = '#1b4b57';
  c.beginPath();
  c.moveTo(-39, 52);
  c.bezierCurveTo(-40, 26, -34, 14, -18, 8);
  c.lineTo(18, 8);
  c.bezierCurveTo(34, 14, 40, 26, 39, 52);
  c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.5; c.stroke();
  // 개량 한복 저고리 (옥빛)
  c.fillStyle = '#cfe6d8';
  c.beginPath();
  c.moveTo(-24, 52); c.lineTo(-22, 16); c.lineTo(-8, 8); c.lineTo(8, 8); c.lineTo(22, 16); c.lineTo(24, 52);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(40,70,60,.45)'; c.lineWidth = 1.2; c.stroke();
  // 흰 동정깃 + 청록 고름
  c.fillStyle = '#f8f6ef';
  poly(c, [[-9, 9], [0, 22], [9, 9], [5, 7], [0, 15], [-5, 7]], '#f8f6ef');
  c.strokeStyle = '#2f6b58'; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-1, 22); c.quadraticCurveTo(-7, 30, -6, 40); c.stroke();
  c.beginPath(); c.moveTo(1, 22); c.quadraticCurveTo(7, 30, 6, 42); c.stroke();
  // 망토 깃 + 금 브로치
  c.fillStyle = '#17404b';
  poly(c, [[-24, 12], [-10, 8], [-14, 26], [-30, 22]], '#17404b');
  poly(c, [[24, 12], [10, 8], [14, 26], [30, 22]], '#17404b');
  c.fillStyle = '#e6b94a'; c.beginPath(); c.arc(0, 12, 3.6, 0, 7); c.fill();
  c.strokeStyle = '#7a5416'; c.lineWidth = 1; c.stroke();
  // 가죽 밀사 가방 + 크로스 스트랩
  c.strokeStyle = '#6d4526'; c.lineWidth = 5; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(-22, 12); c.lineTo(22, 44); c.stroke();
  c.save(); c.translate(21, 33); c.rotate(0.06);
  c.fillStyle = '#7a4e2c'; rr(c, -13, -10, 26, 21, 4); c.fill();
  c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#8c5d36'; rr(c, -13, -10, 26, 9, 3); c.fill();
  c.fillStyle = '#e6b94a'; rr(c, -3.2, -4.4, 6.4, 6.2, 1.4); c.fill();
  c.fillStyle = 'rgba(248,243,228,.95)'; c.fillRect(-8, 3, 9, 5); // 가방 속 밀서 모서리
  c.restore();
  // 머리 (단정한 쪽머리)
  c.fillStyle = '#1e1714';
  c.beginPath();
  c.moveTo(-17.5, -12);
  c.quadraticCurveTo(-20.5, -34.5, 0, -36);
  c.quadraticCurveTo(20.5, -34.5, 17.5, -12);
  c.quadraticCurveTo(14, -26, 2, -26);
  c.quadraticCurveTo(-4, -31, -9, -25);
  c.quadraticCurveTo(-14, -24, -17.5, -12);
  c.closePath(); c.fill();
  c.fillStyle = '#1b1512'; ell(c, 2, -37.5, 7.5, 5.2); c.fill();
  c.strokeStyle = '#e6b94a'; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(8, -39); c.lineTo(15, -36.5); c.stroke();
  face(c, { skin: '#f0c6a0', skinL: '#ffdcbc', shade: '#cf9f77', brows: true, browTilt: -1, browW: 1.7, mouth: '#a0444a', lip: '#c25a5c', smile: true });
  // 귀걸이 (진주)
  c.fillStyle = '#f7f2e2'; c.beginPath(); c.arc(-17.2, -4.5, 1.9, 0, 7); c.fill(); c.beginPath(); c.arc(17.2, -4.5, 1.9, 0, 7); c.fill();
}

function heroKimGu(c) {
  // 흰 두루마기
  torso(c, { color: '#efede4', light: '#ffffff', dark: '#bcb8ab', lapel: '#dedad0', shirt: '#e9e6dc', line: 'rgba(60,55,40,.42)' });
  // 두루마기 큰깃 (회색)
  c.strokeStyle = '#6f7480'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-11, 10); c.lineTo(0, 24); c.lineTo(11, 10); c.stroke();
  c.beginPath(); c.moveTo(0, 24); c.lineTo(0, 50); c.stroke();
  // 옷고름
  c.strokeStyle = '#5c6270'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(-1, 26); c.quadraticCurveTo(-10, 33, -9, 43); c.moveTo(1, 26); c.quadraticCurveTo(10, 34, 9, 45); c.stroke();
  // 머리 (짧은 백발)
  c.fillStyle = '#9a9a9c';
  c.beginPath();
  c.moveTo(-16.5, -20);
  c.quadraticCurveTo(-16, -35, 0, -36.5);
  c.quadraticCurveTo(16, -35, 16.5, -20);
  c.quadraticCurveTo(10, -27, 2, -27.5);
  c.quadraticCurveTo(-8, -27.5, -16.5, -20);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,60,64,.4)'; c.lineWidth = 1.1; c.stroke();
  face(c, { skin: '#e7bb96', skinL: '#f6d2b2', shade: '#c2946e', brows: true, browTilt: -0.4, browW: 2, brow: '#6a6a6c', mouth: '#6b342c', wrinkles: true, smile: true });
  // 동그란 안경 (금테)
  c.strokeStyle = '#d9b45a'; c.lineWidth = 2.2;
  c.beginPath(); c.arc(-7.6, -10.6, 6.5, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(7.6, -10.6, 6.5, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(-1.1, -11); c.lineTo(1.1, -11); c.moveTo(-14.1, -11.4); c.lineTo(-17, -12.4); c.moveTo(14.1, -11.4); c.lineTo(17, -12.4); c.stroke();
  c.fillStyle = 'rgba(190,225,255,.2)';
  ell(c, -8.4, -11.6, 4.4, 4.4); c.fill(); ell(c, 6.8, -11.6, 4.4, 4.4); c.fill();
  // 태극 인장 (왼가슴)
  c.fillStyle = '#fbf7ea'; c.beginPath(); c.arc(-17, 31, 8.2, 0, 7); c.fill();
  c.strokeStyle = '#e6b94a'; c.lineWidth = 2; c.stroke();
  drawTaegeuk(c, -17, 31, 5.6, -0.5);
  // 지휘봉 대신 펼친 지령서
  c.save(); c.translate(25, 33); c.rotate(0.16);
  c.fillStyle = '#f8f2e0'; rr(c, -11, -8, 22, 16, 2); c.fill();
  c.strokeStyle = 'rgba(60,45,25,.55)'; c.lineWidth = 1.1; c.stroke();
  c.fillStyle = '#b0362f'; rr(c, -8.5, -5.5, 8, 5, 1); c.fill();
  c.strokeStyle = 'rgba(70,55,35,.55)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-8, 2); c.lineTo(8, 2); c.moveTo(-8, 4.6); c.lineTo(4, 4.6); c.stroke();
  c.restore();
  hand(c, 18, 35, 4.8);
}

function heroSonGiJeong(c) {
  // 흰 러닝복 (일장기 없는 깔끔한 흰 셔츠)
  torso(c, { color: '#f4f4ee', light: '#ffffff', dark: '#c6cdd4', lapel: null, shirt: '#ffffff', line: 'rgba(50,60,70,.4)' });
  // 둥근 목선 + 민소매/반팔 티 라인
  c.strokeStyle = '#2a5d8f'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(0, 8, 9, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
  // 소매 경계선
  c.strokeStyle = 'rgba(50,70,95,.4)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-25, 20); c.quadraticCurveTo(-27, 32, -23, 42); c.moveTo(25, 20); c.quadraticCurveTo(27, 32, 23, 42); c.stroke();
  // 가슴 번호표 (1936)
  c.fillStyle = '#fbf7e9'; rr(c, -15, 24, 30, 15, 2.4); c.fill();
  c.strokeStyle = 'rgba(40,50,70,.5)'; c.lineWidth = 1.1; c.stroke();
  c.fillStyle = '#1d3a63'; c.font = '900 10px "Noto Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('1936', 0, 32.2);
  // 짧은 흑발
  c.fillStyle = '#211a15';
  c.beginPath();
  c.moveTo(-17, -15);
  c.quadraticCurveTo(-19, -34.5, 0, -36);
  c.quadraticCurveTo(19, -34.5, 17, -15);
  c.quadraticCurveTo(13, -27, 3, -27.5);
  c.quadraticCurveTo(-6, -31, -11, -25);
  c.quadraticCurveTo(-15, -24, -17, -15);
  c.closePath(); c.fill();
  face(c, { skin: '#e2ad80', skinL: '#f6cba0', shade: '#bf8a5e', brows: true, browTilt: 1.2, browW: 2.2, mouth: '#7c3a2e', smile: false });
  // 초록 월계관 (머리 위 관)
  const leaf = (x, y, rot, col, col2) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = col; c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(0, -4.6, 7, 0); c.quadraticCurveTo(0, 4.6, -7, 0); c.fill();
    c.strokeStyle = 'rgba(20,50,20,.55)'; c.lineWidth = 0.9; c.stroke();
    c.strokeStyle = col2; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.stroke();
    c.restore();
  };
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 1.12 + (i / 10) * Math.PI * 1.24;
    const lx = Math.cos(a) * 19.5, ly = -20.5 + Math.sin(a) * 17.5;
    const col = i % 2 ? '#4f9a4a' : '#6cc062';
    leaf(lx, ly, a + Math.PI / 2 + 0.35, col, '#cdeeb0');
  }
  // 월계관 금 열매
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI * 1.05 + i * Math.PI * 0.33;
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(Math.cos(a) * 19.5, -20.5 + Math.sin(a) * 17.5, 2.1, 0, 7); c.fill();
  }
  // 질주하는 듯한 어깨 스피드 라인 (연출)
  c.strokeStyle = 'rgba(255,225,120,.55)'; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-42, 20); c.lineTo(-31, 20); c.moveTo(-44, 30); c.lineTo(-33, 30); c.stroke();
}

function heroYuGwanSun(c) {
  // 검정 치마 어깨선 위로 흰 저고리
  c.fillStyle = '#1d1d24';
  c.beginPath(); c.moveTo(-33, 52); c.bezierCurveTo(-34, 40, -28, 32, 0, 30); c.bezierCurveTo(28, 32, 34, 40, 33, 52); c.closePath(); c.fill();
  torso(c, { color: '#f1eee4', light: '#ffffff', dark: '#c5c0b1', lapel: '#e4dfd0', shirt: '#f7f4ea', line: 'rgba(70,60,45,.42)' });
  // 고름 (진홍 리본)
  c.fillStyle = '#c0392b';
  c.beginPath(); c.moveTo(-3, 15); c.quadraticCurveTo(-11, 22, -9, 34); c.quadraticCurveTo(-4, 31, -3, 24); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(2, 15); c.quadraticCurveTo(9, 24, 7, 38); c.quadraticCurveTo(2, 34, 2, 24); c.closePath(); c.fill();
  // 댕기머리 (어깨 위로 늘어뜨린 긴 댕기)
  c.fillStyle = '#1d1612';
  c.beginPath();
  c.moveTo(-18, -12);
  c.quadraticCurveTo(-20.5, -34.5, 0, -37);
  c.quadraticCurveTo(20.5, -34.5, 18, -12);
  c.quadraticCurveTo(13, -25, 2, -25);
  c.quadraticCurveTo(-4, -30, -9, -24);
  c.quadraticCurveTo(-14, -23, -18, -12);
  c.closePath(); c.fill();
  // 앞머리 가르마
  c.strokeStyle = 'rgba(140,120,105,.35)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(1, -35); c.lineTo(1, -26); c.stroke();
  // 왼쪽 어깨 댕기 (굵은 땋은 머리 + 붉은 댕기)
  c.strokeStyle = '#1d1612'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-16, -8); c.quadraticCurveTo(-25, 10, -22, 34); c.stroke();
  c.strokeStyle = 'rgba(120,100,85,.5)'; c.lineWidth = 1.3;
  for (let i = 0; i < 4; i++) {
    const ty = -2 + i * 9;
    c.beginPath(); c.moveTo(-22.5 + i * 0.6, ty); c.lineTo(-17 - i * 0.4, ty + 2.2); c.stroke();
  }
  c.fillStyle = '#d64541';
  c.beginPath(); c.moveTo(-24, 33); c.lineTo(-16, 30); c.lineTo(-19, 42); c.closePath(); c.fill();
  face(c, { skin: '#f4cda9', skinL: '#ffe2c6', shade: '#d4a680', brows: true, browTilt: -0.8, browW: 1.7, mouth: '#b0484e', lip: '#cf5c5e', smile: true });
  // 태극기 (오른손으로 높이 듦)
  c.strokeStyle = '#8a5c30'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(15, 40); c.lineTo(20, -35); c.stroke();
  drawTaegeukgi(c, 19.5, -35.5, 26, 18, { time: (c.__t || 0) * 0.5, amp: 1 });
  // 손
  hand(c, 15, 31, 4.6, '#f4cda9');
}

function heroKimJwaJin(c) {
  // 군복 망토 (짙은 감청 + 금 클랫프)
  c.fillStyle = '#1c2638';
  c.beginPath();
  c.moveTo(-40, 52);
  c.bezierCurveTo(-41, 26, -35, 14, -18, 8);
  c.lineTo(18, 8);
  c.bezierCurveTo(35, 14, 41, 26, 40, 52);
  c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.5; c.stroke();
  // 군복 (올리브)
  c.fillStyle = '#42594a';
  c.beginPath(); c.moveTo(-24, 52); c.lineTo(-21, 15); c.lineTo(-8, 8); c.lineTo(8, 8); c.lineTo(21, 15); c.lineTo(24, 52); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(10,20,12,.5)'; c.lineWidth = 1.2; c.stroke();
  // 붉은 깃 장식
  poly(c, [[-10, 10], [-2, 9], [-4, 20], [-11, 17]], '#a42c28');
  poly(c, [[10, 10], [2, 9], [4, 20], [11, 17]], '#a42c28');
  // 금 단추 + 견장
  buttonRow(c, 0, 24, 4, 7, 1.9, '#e6b94a');
  c.fillStyle = '#e6b94a';
  rr(c, -36, 16, 17, 6, 3); c.fill(); rr(c, 19, 16, 17, 6, 3); c.fill();
  c.strokeStyle = 'rgba(90,60,10,.5)'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < 4; i++) { c.moveTo(-33 + i * 4, 17); c.lineTo(-33 + i * 4, 21); c.moveTo(22 + i * 4, 17); c.lineTo(22 + i * 4, 21); }
  c.stroke();
  // 망토 클랫프 체인
  c.strokeStyle = '#e6b94a'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-20, 20); c.quadraticCurveTo(0, 27, 20, 20); c.stroke();
  // 머리 (짧은 흑발)
  c.fillStyle = '#201812';
  c.beginPath();
  c.moveTo(-17, -15);
  c.quadraticCurveTo(-18.5, -31, 0, -32.5);
  c.quadraticCurveTo(18.5, -31, 17, -15);
  c.quadraticCurveTo(12, -24, 0, -24.5);
  c.quadraticCurveTo(-12, -24, -17, -15);
  c.closePath(); c.fill();
  face(c, { skin: '#e3b288', skinL: '#f7cfa7', shade: '#be8e63', brows: true, browTilt: 1.8, browW: 2.6, mustache: '#2a1d14', mouth: '#6b2f26', frown: true });
  // 장군 모자 (금 테두리 + 휘장)
  c.fillStyle = '#141b2b'; ell(c, 0, -25.5, 30, 7.2); c.fill();
  c.fillStyle = '#0c1120';
  c.beginPath(); c.moveTo(-23, -25.5); c.quadraticCurveTo(-26, -24, -19, -20.5); c.lineTo(9, -22.5); c.lineTo(23, -25.5); c.closePath(); c.fill();
  c.fillStyle = '#26324a';
  c.beginPath();
  c.moveTo(-21, -26);
  c.lineTo(-24.5, -43);
  c.quadraticCurveTo(0, -53, 24.5, -43);
  c.lineTo(21, -26);
  c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
  c.fillStyle = '#e6b94a'; rr(c, -21.6, -32, 43.2, 5.4, 1.6); c.fill();
  // 금 휘장 (별 + 잎)
  c.fillStyle = '#ffd978';
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 2.8 : 6.2; c.lineTo(0 + Math.cos(a) * r, -40 + Math.sin(a) * r); }
  c.closePath(); c.fill();
  // 군도 (오른쪽에 세워 듦)
  c.save(); c.translate(34, 16); c.rotate(0.12);
  c.fillStyle = '#d5dde8';
  c.beginPath(); c.moveTo(-2.4, -8); c.quadraticCurveTo(-1.5, -36, 3, -46); c.lineTo(4.6, -44); c.quadraticCurveTo(2.4, -32, 2.4, -8); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(30,40,60,.55)'; c.lineWidth = 1; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1.2, -12); c.lineTo(0.6, -40); c.stroke();
  c.fillStyle = '#e6b94a'; rr(c, -6, -9, 12, 3.4, 1.6); c.fill();   // 가드
  c.fillStyle = '#5a3b22'; rr(c, -2.6, -6, 5.2, 13, 2); c.fill();   // 손잡이
  c.restore();
  hand(c, 33, 24, 5, '#e3b288');
}

export function drawHeroArt(c, heroId, x, y, size, opt = {}) {
  const fn = HERO_DRAW[heroId];
  if (!fn) return;
  c.save();
  c.translate(x, y);
  const s = size / 100;
  c.scale(s, s);
  if (opt.time !== undefined) c.__t = opt.time;
  fn(c);
  c.restore();
}
const HERO_DRAW = {
  kimsangok: heroKimSangOk,
  yoonbonggil: heroYoonBongGil,
  ahnjunggeun: heroAhnJungGeun,
  hongbeomdo: heroHongBeomDo,
  namjahyeon: heroNamJaHyeon,
  jeongjeonghwa: heroJeongJeongHwa,
  kimgu: heroKimGu,
  songkijeong: heroSonGiJeong,
  yugwansun: heroYuGwanSun,
  kimjwajin: heroKimJwaJin,
};

/* ══════════════════════ 하위 등급(견습·단원·정예) 아바타 ══════════════════════ */
// 역할 특징(모자·총·깃발·밀서·지팡이/펜)이 보이는 실루엣형 인물. 등급이 오를수록 장비·오라가 강화.
export function drawGradeAvatar(c, role, grade, x, y, size) {
  const R = ROLES[role];
  if (!R) return;
  c.save();
  c.translate(x, y);
  const s = size / 100;
  c.scale(s, s);
  const g = Math.max(1, Math.min(3, grade));
  const trim = g >= 3 ? '#ffd166' : g === 2 ? '#dbe7ff' : 'rgba(230,235,245,.5)';
  // 등급 오라 (정예는 금빛 후광)
  if (g >= 3) {
    const gg = c.createRadialGradient(0, -6, 8, 0, -6, 48);
    gg.addColorStop(0, 'rgba(255,214,102,.32)'); gg.addColorStop(1, 'rgba(255,214,102,0)');
    c.fillStyle = gg; c.beginPath(); c.arc(0, -6, 48, 0, Math.PI * 2); c.fill();
  } else if (g === 2) {
    const gg = c.createRadialGradient(0, -6, 8, 0, -6, 42);
    gg.addColorStop(0, R.mid + '55'); gg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gg; c.beginPath(); c.arc(0, -6, 42, 0, Math.PI * 2); c.fill();
  }
  // 망토(정예) / 어깨
  if (g >= 3) {
    c.fillStyle = R.deep;
    c.beginPath(); c.moveTo(-38, 50); c.bezierCurveTo(-40, 24, -30, 12, -14, 8); c.lineTo(14, 8); c.bezierCurveTo(30, 12, 40, 24, 38, 50); c.closePath(); c.fill();
    c.strokeStyle = trim; c.lineWidth = 1.6; c.stroke();
  }
  // 몸통 (역할 색)
  const bg = c.createLinearGradient(0, 4, 0, 52);
  bg.addColorStop(0, R.light); bg.addColorStop(0.45, R.color); bg.addColorStop(1, R.deep);
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(-30, 52); c.bezierCurveTo(-31, 30, -26, 17, -15, 11); c.lineTo(-7, 7); c.lineTo(7, 7); c.lineTo(15, 11);
  c.bezierCurveTo(26, 17, 31, 30, 30, 52); c.closePath(); c.fill();
  c.strokeStyle = OL; c.lineWidth = 1.5; c.stroke();
  // 셔츠 깃
  poly(c, [[-6, 8], [6, 8], [0, 21]], g >= 2 ? '#f5f1e4' : '#d9d6cc');
  // 단원(2+) 벨트·크로스 스트랩 / 정예 금 테두리
  if (g >= 2) {
    c.strokeStyle = '#4a3520'; c.lineWidth = 4.4; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(-18, 14); c.lineTo(18, 44); c.stroke();
    c.fillStyle = trim; rr(c, -4.5, 34, 9, 4, 1.5); c.fill();
  }
  if (g >= 3) {
    c.fillStyle = '#e6b94a'; rr(c, -28, 15, 14, 5, 2.4); c.fill(); rr(c, 14, 15, 14, 5, 2.4); c.fill();
    c.strokeStyle = '#ffd166'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-7, 9); c.lineTo(0, 22); c.lineTo(7, 9); c.stroke();
  }
  // 머리
  const skin = '#e9b88f', skinL = '#f8d2ad';
  c.fillStyle = '#c99368'; rr(c, -6, 2, 12, 10, 3); c.fill();
  const fg = c.createLinearGradient(0, -32, 0, 6);
  fg.addColorStop(0, skinL); fg.addColorStop(1, skin);
  c.fillStyle = fg; ell(c, 0, -11, 15.5, 18); c.fill();
  c.strokeStyle = 'rgba(60,30,15,.3)'; c.lineWidth = 1.1; c.stroke();
  // 눈 (단순)
  c.fillStyle = '#241a12';
  ell(c, -6.6, -9.5, 2.2, 2.8); c.fill(); ell(c, 6.6, -9.5, 2.2, 2.8); c.fill();
  c.strokeStyle = '#2a1b12'; c.lineWidth = 1.8; c.lineCap = 'round';
  const tilt = role === 'warrior' ? 1.2 : role === 'control' ? -1 : 0.4;
  c.beginPath(); c.moveTo(-10.5, -15.5 + tilt); c.lineTo(-4, -14.5); c.moveTo(10.5, -15.5 + tilt); c.lineTo(4, -14.5); c.stroke();
  c.strokeStyle = 'rgba(125,70,50,.6)'; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(-2.8, 1.2); c.lineTo(2.8, 1.2); c.stroke();

  /* ── 역할별 머리 장비 + 소품 ── */
  if (role === 'warrior') {
    // 전사: 띠 두른 강건한 투구 모자 + 칼
    c.fillStyle = R.deep; c.beginPath(); c.arc(0, -14, 17.5, Math.PI, Math.PI * 2); c.fill();
    c.fillStyle = g >= 3 ? '#e6b94a' : R.mid; rr(c, -17.5, -17.5, 35, 5, 2); c.fill();
    c.fillStyle = '#1a1d28'; ell(c, 0, -17, 19, 3.4); c.fill();
    c.fillStyle = g >= 3 ? '#ffd166' : R.color; c.beginPath(); c.arc(0, -25, 3.2, 0, 7); c.fill();
    // 검 (오른쪽 위로)
    c.save(); c.translate(28, 30); c.rotate(0.36);
    c.fillStyle = '#d7deea'; c.beginPath(); c.moveTo(-3, 4); c.lineTo(-3.4, -34); c.lineTo(0, -42); c.lineTo(3.4, -34); c.lineTo(3, 4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,28,45,.55)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = trim; rr(c, -6.5, 2, 13, 3.6, 1.6); c.fill();
    c.fillStyle = '#5a3b22'; rr(c, -2.4, 4, 4.8, 11, 2); c.fill();
    c.restore();
    hand(c, 25, 31, 4.8);
  } else if (role === 'archer') {
    // 궁수: 사냥꾼 챙모자 + 장총
    c.fillStyle = '#263042'; c.beginPath(); c.arc(0, -17, 17, Math.PI, Math.PI * 2); c.fill();
    c.fillStyle = R.mid; rr(c, -17, -19, 34, 4.6, 1.6); c.fill();
    c.fillStyle = '#1a2230'; ell(c, 0, -15.6, 24, 4.2); c.fill();
    if (g >= 3) { c.fillStyle = '#ffd166'; c.beginPath(); c.arc(0, -24, 3.2, 0, 7); c.fill(); }
    // 장총 (오른쪽 세로)
    c.save(); c.translate(27, 20); c.rotate(0.08);
    c.fillStyle = '#7a4b27'; rr(c, -3.2, 4, 6.4, 20, 2); c.fill();
    c.fillStyle = '#c6cedb'; rr(c, -2, -38, 4, 34, 1.5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-1.2, -36, 1.2, 26);
    c.fillStyle = '#3c2a18'; rr(c, -4.2, -4, 8.4, 2, 1); c.fill();
    c.restore();
    hand(c, 25, 24, 4.6);
    // 어깨 화살통
    if (g >= 2) {
      c.strokeStyle = trim; c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-24 + i * 4, 8); c.lineTo(-26 + i * 4, -10); c.stroke(); }
      c.fillStyle = R.light; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-26 + i * 4, -10); c.lineTo(-29.5 + i * 4, -5); c.lineTo(-22.5 + i * 4, -5); c.closePath(); c.fill(); }
    }
  } else if (role === 'control') {
    // 제어: 챙 깊은 첩보 모자 + 두건 + 밀서 두루마리
    c.fillStyle = '#1c1f2b';
    c.beginPath(); c.moveTo(-16, -16); c.quadraticCurveTo(-17, -34, 0, -36); c.quadraticCurveTo(17, -34, 16, -16); c.closePath(); c.fill();
    c.fillStyle = '#12141d'; ell(c, 0, -16.5, 25, 4.6); c.fill();
    c.fillStyle = R.mid; rr(c, -16, -22, 32, 4.2, 1.4); c.fill();
    // 복면 (눈 아래 가리는 천)
    c.fillStyle = g >= 3 ? '#3a2a66' : '#2a2544';
    c.beginPath(); c.moveTo(-15.5, -6); c.quadraticCurveTo(0, -1.5, 15.5, -6); c.lineTo(13, 4); c.quadraticCurveTo(0, 8, -13, 4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, -6.6, -9.5, 2.4, 2.4); c.fill(); ell(c, 6.6, -9.5, 2.4, 2.4); c.fill();
    // 밀서 두루마리 (왼손)
    c.save(); c.translate(-24, 31); c.rotate(-0.35);
    c.fillStyle = '#f5edd8'; rr(c, -4.4, -14, 8.8, 26, 3); c.fill();
    c.strokeStyle = 'rgba(70,50,25,.6)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = R.mid; c.fillRect(-4.4, -3, 8.8, 4.2);
    c.fillStyle = '#b0362f'; c.beginPath(); c.arc(0, 8, 2.4, 0, 7); c.fill();
    c.restore();
    hand(c, -20, 32, 4.6);
  } else if (role === 'mage') {
    // 마법: 학사모/두건 + 펜·책(선전 서책)
    c.fillStyle = g >= 3 ? '#2a4a72' : '#274262'; ell(c, 0, -16.5, 18, 5.6); c.fill();
    c.beginPath(); c.moveTo(-14, -17); c.quadraticCurveTo(-14, -34, 0, -36); c.quadraticCurveTo(14, -34, 14, -17); c.closePath(); c.fill();
    c.fillStyle = trim; rr(c, -13.6, -22, 27.2, 4, 1.4); c.fill();
    c.strokeStyle = trim; c.lineWidth = 1.6; c.beginPath(); c.moveTo(10, -26); c.lineTo(17, -18); c.stroke();
    // 가슴의 발광 태극 휘장
    drawTaegeuk(c, 0, 30, 8.5, -0.4);
    c.strokeStyle = '#ffd166'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 30, 9.5, 0, 7); c.stroke();
    // 별빛 장식
    if (g >= 2) {
      c.fillStyle = 'rgba(200,240,255,.9)';
      const star = (sx, sy, sr) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const r = i % 2 ? sr * 0.45 : sr; c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } c.closePath(); c.fill(); };
      star(-27, 20, 5); star(28, 12, 4.2); if (g >= 3) star(-24, 8, 4);
    }
  } else if (role === 'summon') {
    // 소환: 머리띠 + 작은 태극기(만세 깃발) + 나팔
    c.fillStyle = '#201812';
    c.beginPath(); c.moveTo(-16.5, -14); c.quadraticCurveTo(-18, -34, 0, -35.5); c.quadraticCurveTo(18, -34, 16.5, -14); c.quadraticCurveTo(10, -26, 0, -26.5); c.quadraticCurveTo(-10, -26, -16.5, -14); c.closePath(); c.fill();
    c.fillStyle = R.color; rr(c, -16.5, -25.5, 33, 4.8, 2); c.fill();
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(0, -23.2, 2.6, 0, 7); c.fill();
    // 태극기 깃발 (왼쪽 위로)
    c.strokeStyle = '#7a5a32'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-24, 36); c.lineTo(-30, -30); c.stroke();
    drawTaegeukgi(c, -48, -31, 28, 19, { amp: 0.7 });
    hand(c, -22, 34, 4.4);
    // 나팔 (오른손)
    c.save(); c.translate(22, 30); c.rotate(-0.5);
    c.fillStyle = trim; c.beginPath(); c.moveTo(-4, -12); c.lineTo(4, -12); c.lineTo(9, 12); c.lineTo(-9, 12); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,28,8,.5)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#ffd166'; ell(c, 0, 12, 10, 3.4); c.fill();
    c.restore();
  }
  c.restore();
}

// 작은 원형 아이콘(선택 시 등)용 공용 함수는 game.js에서 사용.
export const HERO_IDS = HERO_LIST.map((h) => h.id);
