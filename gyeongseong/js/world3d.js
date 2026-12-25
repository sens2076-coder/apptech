// 경성 독립투사 3D — 1928 경성 월드의 Three.js 3D 빌더
// world.js의 2D 지도 데이터(건물·도로·전차 선로·가로등·나무)를 그대로 사용해
// 기와집·식민지풍 벽돌/석조 건물·젖은 조약돌 거리·목책·횃불·전차 선로를 3D로 세운다.
// 좌표 규약: 픽셀 (x, y) → 월드 (x*S, 높이, y*S), S = 0.1 (10px = 1 unit ≈ 1m).

import * as W from './world.js?v=7';

export const S = 0.1;

// 목책 (게이트를 남겨 차량·보행 동선 확보). 좌표는 픽셀.
export const FENCES = [
  // 총독부 광장 남측 (종로변) — 게이트 x 1500~1780
  { x1: 1300, y1: 976, x2: 1500, y2: 976 },
  { x1: 1780, y1: 976, x2: 2060, y2: 976 },
  // 보안관청 별관 마당 남측 — 게이트 x 2280~2400 (금고 정문)
  { x1: 2100, y1: 858, x2: 2280, y2: 858 },
  { x1: 2400, y1: 858, x2: 2660, y2: 858 },
  // 경성역 광장 북측 — 게이트 x 1650~1780
  { x1: 1320, y1: 1808, x2: 1650, y2: 1808 },
  { x1: 1780, y1: 1808, x2: 1900, y2: 1808 },
];

// 목책 게이트·안가 문·공원 입구의 횃불/랜턴 기둥
export const TORCHES = [
  [1500, 976], [1780, 976], [2280, 858], [2400, 858], [1650, 1808], [1780, 1808],
  [632, 782], [788, 782], [2874, 764], [2926, 764], [2462, 1092], [2558, 1092],
];

// 동적(파괴·밀침 가능) 나무상자·기름통. world.js의 CRATES 8개 + 추가 배치.
const EXTRA_PROPS = [
  // 안가 골목
  { x: 600, y: 788, kind: 'barrel' }, { x: 852, y: 793, kind: 'barrel' }, { x: 470, y: 792, kind: 'crate' },
  // 별관 마당 · 금고 앞 (제1장)
  { x: 2258, y: 820, kind: 'crate' }, { x: 2422, y: 822, kind: 'crate' }, { x: 2298, y: 836, kind: 'barrel' }, { x: 2388, y: 837, kind: 'barrel' },
  // 경성역 광장 (제2장)
  { x: 1638, y: 2150, kind: 'crate' }, { x: 1780, y: 2152, kind: 'crate' }, { x: 1690, y: 2282, kind: 'crate' },
  { x: 1618, y: 2252, kind: 'barrel' }, { x: 1812, y: 2248, kind: 'barrel' },
  // 파고다공원 입구 (제2장)
  { x: 2832, y: 826, kind: 'crate' }, { x: 2972, y: 826, kind: 'crate' }, { x: 2858, y: 792, kind: 'barrel' },
  // 종로 사거리 (제2장)
  { x: 2452, y: 1118, kind: 'crate' }, { x: 2568, y: 1150, kind: 'crate' }, { x: 2464, y: 1246, kind: 'crate' }, { x: 2546, y: 1088, kind: 'barrel' },
  // 경성역 탈출 검문소 바리케이드 (제3장)
  { x: 1400, y: 1958, kind: 'crate', big: true }, { x: 1482, y: 1958, kind: 'crate', big: true }, { x: 1564, y: 1958, kind: 'crate', big: true },
  { x: 1646, y: 1958, kind: 'crate', big: true }, { x: 1728, y: 1958, kind: 'crate', big: true }, { x: 1810, y: 1958, kind: 'crate', big: true },
  { x: 1352, y: 1958, kind: 'barrel' }, { x: 1862, y: 1958, kind: 'barrel' },
];

export const PROP_DEFS = (function () {
  const out = [];
  for (let i = 0; i < W.CRATES.length; i++) {
    const c = W.CRATES[i];
    out.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, kind: 'crate', size: Math.max(c.w, c.h) });
  }
  for (let i = 0; i < EXTRA_PROPS.length; i++) {
    const e = EXTRA_PROPS[i];
    out.push({ x: e.x, y: e.y, kind: e.kind, size: e.big ? 32 : (e.kind === 'barrel' ? 24 : 27), big: !!e.big });
  }
  return out;
})();

// ───────────────────────── 라벨 스프라이트 ─────────────────────────
function makeLabel(THREE, text, opts) {
  opts = opts || {};
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 128);
  g.font = '800 66px "Nanum Myeongjo","Noto Serif KR","Batang","Malgun Gothic",serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(text).width + 64;
  const x0 = (512 - tw) / 2;
  g.fillStyle = opts.bg || 'rgba(7,10,18,0.78)';
  g.strokeStyle = opts.border || 'rgba(231,184,102,0.9)';
  g.lineWidth = 4;
  g.beginPath();
  const r = 22, y0 = 14, w = tw, h = 100;
  g.moveTo(x0 + r, y0); g.lineTo(x0 + w - r, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  g.lineTo(x0 + w, y0 + h - r); g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  g.lineTo(x0 + r, y0 + h); g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = opts.color || '#ffe1a6';
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 8;
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(opts.scale || 8.2, (opts.scale || 8.2) * 0.25, 1);
  return sp;
}

// ───────────────────────── 바닥 UV 반복 헬퍼 ─────────────────────────
function planeUV(THREE, wU, dU, tileU, tileV) {
  const g = new THREE.PlaneGeometry(wU, dU);
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wU / tileU, uv.getY(i) * dU / tileV);
  uv.needsUpdate = true;
  return g;
}
function scaleBoxUV(geo, w, h, d, tileU, tileV) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    let fw, fh;
    if (face < 2) { fw = d; fh = h; }
    else if (face < 4) { fw = w; fh = d; }
    else { fw = w; fh = h; }
    uv.setXY(i, uv.getX(i) * fw / tileU, uv.getY(i) * fh / tileV);
  }
  uv.needsUpdate = true;
  return geo;
}

function bInfo(b) {
  if (b.custom === 'gov') return { h: 15 };
  if (b.custom === 'station') return { h: 10 };
  if (b.custom === 'annex') return { h: 9 };
  if (b.custom === 'safehouse') return { h: 3.1 };
  if (b.custom === 'bank') return { h: 9.5 };
  if (b.custom === 'print') return { h: 6.5 };
  if (b.type === 'hanok') return { h: 3.1 };
  if (b.type === 'brick') return { h: 6.8 };
  return { h: 8.2 };
}

const LABELED = {
  '조선총독부': 12.5, '경성지방법원': 9.5, '보안관청 별관': 11.5, '경성역': 14.5,
  '경성우편국': 9.5, '조선은행 종로지점': 9.2, '조선극장': 9.2, '남대문시장': 9.4,
};

export function buildWorld3D(THREE, tex) {
  const root = new THREE.Group();
  root.name = 'world';
  const colliders = [];
  const lampSources = [];
  const flames = [];
  const labels = [];

  // ── 머티리얼 ──
  const M = {};
  M.asphalt = new THREE.MeshStandardMaterial({ map: tex.asphalt, bumpMap: tex.asphaltBump, bumpScale: 0.5, roughnessMap: tex.asphaltRough, roughness: 1.0, metalness: 0.16 });
  M.cobble = new THREE.MeshStandardMaterial({ map: tex.cobble, bumpMap: tex.cobbleBump, bumpScale: 0.9, roughnessMap: tex.cobbleRough, roughness: 1.0, metalness: 0.14 });
  M.plaza = new THREE.MeshStandardMaterial({ map: tex.plaza, bumpMap: tex.plazaBump, bumpScale: 0.7, roughnessMap: tex.plazaRough, roughness: 1.0, metalness: 0.12 });
  M.grass = new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.95, metalness: 0.0 });
  M.giwa = new THREE.MeshStandardMaterial({ map: tex.giwa.clone(), bumpMap: tex.giwaBump.clone(), bumpScale: 1.5, roughness: 0.46, metalness: 0.3, color: 0xe2e8f4 });
  M.giwa.map.repeat.set(5, 2.4); M.giwa.bumpMap.repeat.set(5, 2.4); M.giwa.map.needsUpdate = true;
  M.hanokWall = new THREE.MeshStandardMaterial({ map: tex.hanokWall, bumpMap: tex.woodBump, bumpScale: 0.5, roughness: 0.85, emissiveMap: tex.hanokWallEmi, emissive: 0xffffff, emissiveIntensity: 0.75 });
  M.wood = new THREE.MeshStandardMaterial({ map: tex.wood, bumpMap: tex.woodBump, bumpScale: 0.7, roughness: 0.8 });
  M.woodDark = new THREE.MeshStandardMaterial({ color: 0x241810, roughness: 0.8 });
  M.roofFlat = new THREE.MeshStandardMaterial({ color: 0x141821, roughness: 0.72, metalness: 0.15 });
  M.roofTop = new THREE.MeshStandardMaterial({ map: tex.plaza, bumpMap: tex.plazaBump, bumpScale: 0.6, roughness: 0.85, metalness: 0.05, color: 0xc2cad8 });
  M.ridge = new THREE.MeshStandardMaterial({ color: 0x1a1f29, roughness: 0.55, metalness: 0.25 });
  M.brickA = new THREE.MeshStandardMaterial({ map: tex.brickA, bumpMap: tex.brickA, bumpScale: 0.35, roughness: 0.82 });
  M.brickB = new THREE.MeshStandardMaterial({ map: tex.brickB, bumpMap: tex.brickB, bumpScale: 0.35, roughness: 0.82, emissiveMap: tex.brickBEmi, emissive: 0xffffff, emissiveIntensity: 1.25 });
  M.stoneA = new THREE.MeshStandardMaterial({ map: tex.stoneA, bumpMap: tex.stoneA, bumpScale: 0.35, roughness: 0.78 });
  M.stoneB = new THREE.MeshStandardMaterial({ map: tex.stoneB, bumpMap: tex.stoneB, bumpScale: 0.35, roughness: 0.78, emissiveMap: tex.stoneBEmi, emissive: 0xffffff, emissiveIntensity: 1.25 });
  M.iron = new THREE.MeshStandardMaterial({ color: 0x1c2029, roughness: 0.45, metalness: 0.8 });
  M.rail = new THREE.MeshStandardMaterial({ color: 0x7f8a9c, roughness: 0.3, metalness: 0.95 });
  M.stonePlinth = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.8 });
  M.lampHead = new THREE.MeshStandardMaterial({ color: 0x3a2a14, emissive: 0xffb45e, emissiveIntensity: 2.6, roughness: 0.4 });
  M.copper = new THREE.MeshStandardMaterial({ color: 0x33544c, roughness: 0.5, metalness: 0.55 });
  M.doorGlow = new THREE.MeshStandardMaterial({ color: 0x6a4a22, emissive: 0xffb862, emissiveIntensity: 1.8, roughness: 0.6 });
  M.clockFace = new THREE.MeshStandardMaterial({ color: 0xd9c9a0, emissive: 0xffe0a0, emissiveIntensity: 0.9, roughness: 0.5 });
  M.white = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const haloSprMat = new THREE.SpriteMaterial({ map: tex.halo, color: 0xffb35c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const flameSprMat = new THREE.SpriteMaterial({ map: tex.flame, color: 0xffc070, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });

  // ── 1. 바닥: 기준 아스팔트 + 도로·광장·공원 ──
  const base = new THREE.Mesh(planeUV(THREE, 340, 240, 11, 11), M.asphalt);
  base.position.set(170, 0, 120);
  base.receiveShadow = true;
  root.add(base);

  const groundMats = { avenue: M.cobble, street: M.cobble };
  for (let i = 0; i < W.ROADS.length; i++) {
    const r = W.ROADS[i];
    const wU = r.w * S, dU = r.h * S;
    const m = new THREE.Mesh(planeUV(THREE, wU, dU, 6.5, 6.5), groundMats[r.kind] || M.cobble);
    m.position.set((r.x + r.w / 2) * S, 0.03 + i * 0.004, (r.y + r.h / 2) * S);
    m.receiveShadow = true;
    root.add(m);
  }
  for (let i = 0; i < W.PAVEMENTS.length; i++) {
    const p = W.PAVEMENTS[i];
    const tile = p.kind === 'lane' ? 3.2 : 5.5;
    const m = new THREE.Mesh(planeUV(THREE, p.w * S, p.h * S, tile, tile), M.plaza);
    m.position.set((p.x + p.w / 2) * S, 0.05, (p.y + p.h / 2) * S);
    m.receiveShadow = true;
    root.add(m);
  }
  {
    const pk = W.PARK;
    const m = new THREE.Mesh(planeUV(THREE, pk.w * S, pk.h * S, 9, 9), M.grass);
    m.position.set((pk.x + pk.w / 2) * S, 0.07, (pk.y + pk.h / 2) * S);
    m.receiveShadow = true;
    root.add(m);
  }

  // ── 2. 전차 선로 (철길 + 침목) ──
  {
    const zT = W.TRAM.y * S;
    const x0 = 19, x1 = 314, len = x1 - x0;
    for (const off of [-1.05, 1.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.2), M.rail);
      rail.position.set((x0 + x1) / 2, 0.1, zT + off);
      root.add(rail);
    }
    const n = Math.floor(len / 2.2);
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.08, 2.9), M.woodDark, n);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      mtx.makeTranslation(x0 + i * 2.2 + 1, 0.05, zT);
      inst.setMatrixAt(i, mtx);
    }
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }

  // ── 3. 건물 ──
  const roofGeo = new THREE.CylinderGeometry(0.2, 1, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);

  function addHanok(b, wallH) {
    const Wd = b.w * S, D = b.h * S;
    const cx = (b.x + b.w / 2) * S, cz = (b.y + b.h / 2) * S;
    const wall = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(Wd, wallH, D), Wd, wallH, D, 3.3, 3.3), M.hanokWall);
    wall.position.set(cx, wallH / 2, cz);
    wall.castShadow = true; wall.receiveShadow = true;
    root.add(wall);
    // 기와 지붕 (우진각/팔작 느낌의 4면 물매)
    const eave = 0.6;
    const roofH = Math.min(3.4, Math.max(1.9, Math.min(Wd, D) * 0.3));
    const roof = new THREE.Mesh(roofGeo, M.giwa);
    roof.scale.set(Wd / 2 + eave, roofH, D / 2 + eave);
    roof.position.set(cx, wallH + roofH / 2, cz);
    roof.castShadow = true; roof.receiveShadow = true;
    root.add(roof);
    // 처마 목재 띠
    const band = new THREE.Mesh(new THREE.BoxGeometry(Wd + eave * 2 + 0.14, 0.3, D + eave * 2 + 0.14), M.woodDark);
    band.position.set(cx, wallH + 0.06, cz);
    band.castShadow = true;
    root.add(band);
    // 용마루
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.8, Wd * 0.42), 0.3, Math.max(0.32, D * 0.42)), M.ridge);
    ridge.position.set(cx, wallH + roofH + 0.02, cz);
    root.add(ridge);
    // 처마 밑 등불 (한옥 상점들에 따뜻한 점광 표현)
    if (b.custom === 'safehouse') {
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.12), M.doorGlow);
      door.position.set(cx, 1.25, cz + D / 2 + 0.07);
      root.add(door);
    }
  }

  function addBlock(b, bh, sideMat) {
    const Wd = b.w * S, D = b.h * S;
    const cx = (b.x + b.w / 2) * S, cz = (b.y + b.h / 2) * S;
    const geo = scaleBoxUV(new THREE.BoxGeometry(Wd, bh, D), Wd, bh, D, 8, 8);
    const mats = [sideMat, sideMat, M.roofTop, M.roofTop, sideMat, sideMat];
    const body = new THREE.Mesh(geo, mats);
    body.position.set(cx, bh / 2, cz);
    body.castShadow = true; body.receiveShadow = true;
    root.add(body);
    // 옥상 파라펫
    const pT = 0.42, pH = 0.55;
    const mkP = function (w, d, px, pz) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, pH, d), M.stonePlinth);
      p.position.set(px, bh + pH / 2 - 0.05, pz); p.castShadow = true; root.add(p);
    };
    mkP(Wd + 0.2, pT, cx, cz - D / 2 + pT / 2);
    mkP(Wd + 0.2, pT, cx, cz + D / 2 - pT / 2);
    mkP(pT, D, cx - Wd / 2 + pT / 2, cz);
    mkP(pT, D, cx + Wd / 2 - pT / 2, cz);
    return { cx: cx, cz: cz, Wd: Wd, D: D };
  }

  for (let i = 0; i < W.BUILDINGS.length; i++) {
    const b = W.BUILDINGS[i];
    const info = bInfo(b);
    let bh = info.h;
    let c;
    if (b.type === 'hanok' && !b.custom) {
      addHanok(b, bh);
    } else if (b.custom === 'safehouse') {
      addHanok(b, bh);
    } else if (b.custom === 'gov') {
      const lit = i % 2 === 0;
      c = addBlock(b, bh, lit ? M.stoneB : M.stoneA);
      // 중앙 탑부 + 돔
      const tower = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(19, 5.5, 14), 19, 5.5, 14, 8, 8), lit ? M.stoneB : M.stoneA);
      tower.position.set(c.cx, bh + 2.75, c.cz); tower.castShadow = true; root.add(tower);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(5.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.copper);
      dome.position.set(c.cx, bh + 5.4, c.cz); dome.castShadow = true; root.add(dome);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 4.2, 6), M.copper);
      spire.position.set(c.cx, bh + 13.6, c.cz); root.add(spire);
      // 남측 열주
      for (let k = 0; k < 7; k++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 6.4, 8), M.stonePlinth);
        col.position.set(c.cx - 27 + k * 9, 3.2, c.cz + c.D / 2 + 0.8);
        col.castShadow = true; root.add(col);
      }
      const porch = new THREE.Mesh(new THREE.BoxGeometry(62, 0.7, 6.5), M.stonePlinth);
      porch.position.set(c.cx, 6.9, c.cz + c.D / 2 + 1.4); porch.castShadow = true; root.add(porch);
    } else if (b.custom === 'station') {
      c = addBlock(b, bh, M.brickB);
      // 정면(남측) 중앙 시계탑
      const tw = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(10, 7.5, 6), 10, 7.5, 6, 8, 8), M.brickA);
      tw.position.set(c.cx, bh + 3.75, c.cz + c.D / 2 - 2.5); tw.castShadow = true; root.add(tw);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(6.4, 4.2, 4), M.copper);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(c.cx, bh + 7.5 + 2.1, c.cz + c.D / 2 - 2.5); cap.castShadow = true; root.add(cap);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), M.clockFace);
      clock.position.set(c.cx, bh + 4.6, c.cz + c.D / 2 + 0.56); root.add(clock);
      // 정면 기둥
      for (let k = 0; k < 6; k++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 5.2, 8), M.stonePlinth);
        col.position.set(c.cx - 12 + k * 4.8, 2.6, c.cz + c.D / 2 + 0.7); col.castShadow = true; root.add(col);
      }
    } else if (b.custom === 'annex') {
      c = addBlock(b, bh, i % 2 ? M.stoneB : M.stoneA);
    } else if (b.custom === 'bank') {
      c = addBlock(b, bh, M.stoneB);
    } else if (b.type === 'brick') {
      c = addBlock(b, bh, (i % 3 === 0) ? M.brickB : M.brickA);
    } else {
      c = addBlock(b, bh, (i % 3 === 1) ? M.stoneB : M.stoneA);
    }
    colliders.push({ kind: 'box', x: (b.x + b.w / 2) * S, z: (b.y + b.h / 2) * S, hw: b.w * S / 2, hd: b.h * S / 2, h: bh });
    // 안가 라벨
    if (b.custom === 'safehouse') {
      const lb = makeLabel(THREE, '종로 안가', { scale: 6.2, color: '#ffe9b8', border: 'rgba(116,214,149,0.9)' });
      lb.position.set((b.x + b.w / 2) * S, 8.6, (b.y + b.h / 2) * S);
      root.add(lb); labels.push(lb);
    }
    // 라벨
    if (LABELED[b.name]) {
      const lb = makeLabel(THREE, b.name, { scale: 6.8 });
      lb.position.set((b.x + b.w / 2) * S, LABELED[b.name] + (b.custom === 'station' ? 4.5 : 0) + 2.2, (b.y + b.h / 2) * S);
      root.add(lb); labels.push(lb);
    }
  }
  // 공원 라벨
  {
    const lb = makeLabel(THREE, '파고다공원', { scale: 6.6 });
    lb.position.set(2900 * S, 11.5, 330 * S);
    root.add(lb); labels.push(lb);
  }

  // ── 4. 파고다공원 담장 + 팔각정 ──
  for (let i = 0; i < W.WALLS.length; i++) {
    const w = W.WALLS[i];
    const Wd = w.w * S, D = w.h * S;
    const m = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(Wd, 2.5, D), Wd, 2.5, D, 3.5, 3.5), M.stoneA);
    m.position.set((w.x + w.w / 2) * S, 1.25, (w.y + w.h / 2) * S);
    m.castShadow = true; m.receiveShadow = true;
    root.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(Wd + 0.3, 0.26, D + 0.3), M.ridge);
    cap.position.set((w.x + w.w / 2) * S, 2.62, (w.y + w.h / 2) * S);
    cap.castShadow = true; root.add(cap);
    colliders.push({ kind: 'box', x: (w.x + w.w / 2) * S, z: (w.y + w.h / 2) * S, hw: Math.max(Wd / 2 - 0.02, 0.1), hd: Math.max(D / 2, 0.15), h: 2.6 });
  }
  // 팔각정 (planter 2900, 380)
  {
    const px = 2900 * S, pz = 380 * S;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.7, 8), M.stonePlinth);
    base.position.set(px, 0.35, pz); base.castShadow = true; base.receiveShadow = true; root.add(base);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + Math.PI / 8;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0x5a2a22, roughness: 0.7 }));
      col.position.set(px + Math.cos(a) * 3.5, 2.4, pz + Math.sin(a) * 3.5); col.castShadow = true; root.add(col);
    }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 5.4, 2.8, 8), M.giwa);
    roof.position.set(px, 5.5, pz); roof.castShadow = true; root.add(roof);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), M.ridge);
    tip.position.set(px, 6.95, pz); root.add(tip);
    const lan = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.8), M.lampHead);
    lan.position.set(px, 3.4, pz); root.add(lan);
    const halo = new THREE.Sprite(haloSprMat); halo.position.set(px, 3.4, pz); halo.scale.set(7, 7, 1); root.add(halo);
    lampSources.push({ x: px, z: pz, y: 3.4, kind: 'lamp', color: 0xffb45e, intensity: 46 });
  }

  // ── 5. 상자/기름통용 목재 머티리얼은 rigs/world 공용으로 내보냄 ──
  M.crate = new THREE.MeshStandardMaterial({ map: tex.wood, bumpMap: tex.woodBump, bumpScale: 0.8, roughness: 0.82 });
  M.crateEdge = new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.85 });
  M.barrelBand = new THREE.MeshStandardMaterial({ color: 0x30343d, roughness: 0.4, metalness: 0.85 });

  // ── 6. 나무 ──
  for (let i = 0; i < W.TREES.length; i++) {
    const tx = W.TREES[i][0] * S, tz = W.TREES[i][1] * S;
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 2.6, 6), M.woodDark);
    trunk.position.y = 1.3; trunk.castShadow = true; g.add(trunk);
    const fMat = new THREE.MeshStandardMaterial({ color: 0x1a3324, roughness: 0.9 });
    const blobs = [[0, 3.7, 0, 1.7], [0.9, 3.2, 0.4, 1.25], [-0.8, 3.3, -0.5, 1.2], [0.2, 4.6, -0.2, 1.15]];
    for (let k = 0; k < blobs.length; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(blobs[k][3], 1), fMat);
      b.position.set(blobs[k][0], blobs[k][1], blobs[k][2]);
      b.castShadow = true; g.add(b);
    }
    g.position.set(tx, 0, tz);
    root.add(g);
    colliders.push({ kind: 'cyl', x: tx, z: tz, r: 0.85, h: 4 });
  }
  // 화단 (경성역 광장 · 팔각정)
  for (let i = 0; i < W.PLANTERS.length; i++) {
    const p = W.PLANTERS[i];
    const r = p.r * S;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.2, 0.8, 12), M.stonePlinth);
    m.position.set(p.x * S, 0.4, p.y * S); m.castShadow = true; m.receiveShadow = true; root.add(m);
    colliders.push({ kind: 'cyl', x: p.x * S, z: p.y * S, r: r, h: 2.2 });
  }

  // ── 7. 가로등 (emissive 등기구 + 후광, 실제 점광은 게임이 근접 6개만 풀링) ──
  for (let i = 0; i < W.LAMPS.length; i++) {
    const lx = W.LAMPS[i][0] * S, lz = W.LAMPS[i][1] * S;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 4.3, 6), M.iron);
    pole.position.set(lx, 2.15, lz); pole.castShadow = true; root.add(pole);
    const baseB = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.4, 6), M.iron);
    baseB.position.set(lx, 0.2, lz); root.add(baseB);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.52), M.lampHead);
    head.position.set(lx, 4.55, lz); root.add(head);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 4), M.iron);
    cap.rotation.y = Math.PI / 4; cap.position.set(lx, 5.08, lz); root.add(cap);
    const halo = new THREE.Sprite(haloSprMat);
    halo.position.set(lx, 4.55, lz); halo.scale.set(6.4, 6.4, 1); root.add(halo);
    lampSources.push({ x: lx, z: lz, y: 4.5, kind: 'lamp', color: 0xffb45e, intensity: 58 });
    colliders.push({ kind: 'cyl', x: lx, z: lz, r: 0.2, h: 4 });
  }

  // ── 8. 목책 ──
  const postGeo = new THREE.BoxGeometry(0.28, 1.55, 0.28);
  for (let i = 0; i < FENCES.length; i++) {
    const f = FENCES[i];
    const ax = f.x1 * S, az = f.y1 * S, bx = f.x2 * S, bz = f.y2 * S;
    const len = Math.hypot(bx - ax, bz - az);
    const ang = Math.atan2(bz - az, bx - ax);
    const g = new THREE.Group();
    const n = Math.max(1, Math.round(len / 3.0));
    for (let k = 0; k <= n; k++) {
      const p = new THREE.Mesh(postGeo, M.wood);
      p.position.set(-len / 2 + (k / n) * len, 0.78, 0); p.castShadow = true; g.add(p);
      const tipP = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 4), M.woodDark);
      tipP.rotation.y = Math.PI / 4;
      tipP.position.set(-len / 2 + (k / n) * len, 1.68, 0); g.add(tipP);
    }
    for (const ry of [0.48, 1.08]) {
      const rail = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(len, 0.16, 0.12), len, 0.16, 0.12, 2.5, 0.5), M.wood);
      rail.position.set(0, ry, 0); rail.castShadow = true; g.add(rail);
    }
    g.position.set((ax + bx) / 2, 0, (az + bz) / 2);
    g.rotation.y = -ang;
    root.add(g);
    colliders.push({ kind: 'box', x: (ax + bx) / 2, z: (az + bz) / 2, hw: ang === 0 || Math.abs(Math.abs(ang) - Math.PI) < 0.01 ? len / 2 : 0.18, hd: ang === 0 ? 0.18 : (Math.abs(Math.abs(ang) - Math.PI) < 0.01 ? len / 2 : 0.18), h: 1.6 });
  }

  // ── 9. 횃불 기둥 ──
  for (let i = 0; i < TORCHES.length; i++) {
    const tx = TORCHES[i][0] * S, tz = TORCHES[i][1] * S;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 6), M.woodDark);
    post.position.set(tx, 1.1, tz); post.castShadow = true; root.add(post);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.34, 7), M.iron);
    bowl.position.set(tx, 2.34, tz); root.add(bowl);
    const fl = new THREE.Sprite(flameSprMat.clone());
    fl.position.set(tx, 2.72, tz); fl.scale.set(1.3, 1.8, 1); root.add(fl);
    const halo = new THREE.Sprite(haloSprMat);
    halo.position.set(tx, 2.7, tz); halo.scale.set(4.6, 4.6, 1); halo.material = haloSprMat; root.add(halo);
    flames.push({ sprite: fl, seed: i * 1.7 + 0.3 });
    lampSources.push({ x: tx, z: tz, y: 2.7, kind: 'torch', color: 0xff8f42, intensity: 33, seed: i * 1.7 + 0.3 });
    if (i < 6) colliders.push({ kind: 'cyl', x: tx, z: tz, r: 0.18, h: 2.2 });
  }
  // 안가 문 앞 따뜻한 랜턴 광
  lampSources.push({ x: 710 * S, z: 786 * S, y: 2.2, kind: 'torch', color: 0xffa85a, intensity: 34, seed: 9.1 });

  // ── 10. 보안관청 별관 금고 키오스크 (남쪽 정문 앞) ──
  {
    const kx = 2340 * S, kz = 786 * S;
    const box = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(3.4, 2.9, 2.5), 3.4, 2.9, 2.5, 3.3, 3.3), M.stoneA);
    box.position.set(kx, 1.45, kz); box.castShadow = true; box.receiveShadow = true; root.add(box);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.3, 3.0), M.ridge);
    cap.position.set(kx, 3.0, kz); root.add(cap);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.12), new THREE.MeshStandardMaterial({ color: 0x8a6a2a, emissive: 0xffbe5c, emissiveIntensity: 1.4, metalness: 0.7, roughness: 0.35 }));
    door.position.set(kx, 1.1, kz + 1.3); root.add(door);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 14), M.iron);
    ring.position.set(kx, 1.25, kz + 1.4); root.add(ring);
    colliders.push({ kind: 'box', x: kx, z: kz, hw: 1.7, hd: 1.25, h: 3.0 });
  }

  // ── 11. 경성역 전차 정류장 표지 (시각적 앵커) ──
  // (작은 벤치/표지판 2개)
  for (const sx of [1200, 2820]) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), M.iron);
    post.position.y = 1.3; g.add(post);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.1), new THREE.MeshStandardMaterial({ color: 0x1c3a2c, emissive: 0x2a6a4c, emissiveIntensity: 0.5, roughness: 0.6 }));
    sign.position.y = 2.5; g.add(sign);
    g.position.set(sx * S, 0, 997 * S);
    root.add(g);
  }

  return { root, M, colliders, lampSources, flames, labels };
}
