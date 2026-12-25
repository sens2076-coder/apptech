// 경성 독립투사 3D — 절차적 관절(rig) 캐릭터 · 1920년대 세단/순찰차 · 전차 모델
// (Mixamo/TRELLIS .glb 대신 런타임에 만드는 절차적 리그. assets-loader.js로 .glb 교체 지원)

export const yawFromAngle = function (a) { return Math.PI / 2 - a; };

const LOOKS = {
  hero: { coat: 0x1a2335, coat2: 0x27344c, pants: 0x121826, skin: 0xd6a482, hat: 'fedora', hatCol: 0x171a22, accent: 0xb5413a, weapon: 'pistol', lantern: true, scale: 0.95 },
  guard: { coat: 0x19213a, coat2: 0x222d4a, pants: 0x0f131e, skin: 0xcfa07e, hat: 'cap', hatCol: 0x121827, accent: 0xd9b25e, weapon: 'baton', lantern: true, scale: 0.95 },
  bossA: { coat: 0x2d1a1d, coat2: 0x44242a, pants: 0x120e18, skin: 0xce9e7c, hat: 'bossCap', hatCol: 0x1a1215, accent: 0xe6b652, weapon: 'saber', lantern: false, scale: 1.42 },
  bossB: { coat: 0x1b2a1f, coat2: 0x2a3c2c, pants: 0x0f1410, skin: 0xce9e7c, hat: 'bossCap', hatCol: 0x121c16, accent: 0xe6b652, weapon: 'saber', lantern: false, scale: 1.42 },
};

function std(THREE, color, rough, metal) {
  return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.8 : rough, metalness: metal == null ? 0.05 : metal });
}

export function createCharacter(THREE, kind, tex) {
  const look = LOOKS[kind] || LOOKS.hero;
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  group.scale.setScalar(look.scale);

  const matCoat = std(THREE, look.coat, 0.72);
  const matCoat2 = std(THREE, look.coat2, 0.7);
  const matPants = std(THREE, look.pants, 0.85);
  const matSkin = std(THREE, look.skin, 0.75);
  const matHat = std(THREE, look.hatCol, 0.7);
  const matAccent = std(THREE, look.accent, 0.45, 0.55);
  const matDark = std(THREE, 0x0c0e14, 0.5, 0.45);

  function box(w, h, d, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = true;
    return m;
  }

  // ── 다리 ──
  function makeLeg(sx) {
    const g = new THREE.Group();
    g.position.set(sx, 1.14, 0);
    const leg = box(0.3, 1.14, 0.34, matPants); leg.position.y = -0.57; g.add(leg);
    const boot = box(0.33, 0.22, 0.46, matDark); boot.position.set(0, -1.04, 0.06); g.add(boot);
    return g;
  }
  const legL = makeLeg(-0.2), legR = makeLeg(0.2);
  root.add(legL, legR);

  // ── 몸통 ──
  const torso = new THREE.Group();
  torso.position.y = 1.14;
  root.add(torso);
  const chest = box(0.72, 0.9, 0.46, matCoat); chest.position.y = 0.47; torso.add(chest);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.58, 0.62, 8), matCoat);
  skirt.position.y = 0.02; skirt.castShadow = true; torso.add(skirt);
  const belt = box(0.78, 0.1, 0.5, matDark); belt.position.y = 0.12; torso.add(belt);
  const shoulders = box(0.88, 0.18, 0.5, matCoat2); shoulders.position.y = 0.9; torso.add(shoulders);
  const lapelL = box(0.14, 0.44, 0.03, matAccent); lapelL.position.set(-0.15, 0.64, 0.235); torso.add(lapelL);
  const lapelR = box(0.14, 0.44, 0.03, matAccent); lapelR.position.set(0.15, 0.64, 0.235); torso.add(lapelR);
  const backCoat = box(0.7, 0.8, 0.03, matCoat2); backCoat.position.set(0, 0.48, -0.24); torso.add(backCoat);

  // ── 머리 ──
  const head = new THREE.Group();
  head.position.y = 1.0;
  torso.add(head);
  const skull = box(0.42, 0.44, 0.42, matSkin); skull.position.y = 0.24; head.add(skull);
  if (look.hat === 'fedora') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.05, 14), matHat); brim.position.y = 0.5; brim.castShadow = true; head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 12), matHat); crown.position.y = 0.66; crown.castShadow = true; head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.287, 0.292, 0.08, 12), matAccent); band.position.y = 0.56; head.add(band);
  } else if (look.hat === 'cap') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 0.18, 12), matHat); top.position.y = 0.54; top.castShadow = true; head.add(top);
    const visor = box(0.36, 0.05, 0.22, matDark); visor.position.set(0, 0.46, 0.27); head.add(visor);
    const badge = box(0.11, 0.11, 0.03, matAccent); badge.position.set(0, 0.53, 0.28); head.add(badge);
  } else {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.31, 0.24, 12), matHat); top.position.y = 0.58; top.castShadow = true; head.add(top);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.318, 0.318, 0.08, 12), matAccent); band.position.y = 0.49; head.add(band);
    const visor = box(0.42, 0.06, 0.28, matDark); visor.position.set(0, 0.45, 0.29); head.add(visor);
    const badge = box(0.16, 0.16, 0.04, matAccent); badge.position.set(0, 0.56, 0.31); head.add(badge);
    // 어깨 견장
    const epL = box(0.3, 0.06, 0.46, matAccent); epL.position.set(-0.4, 1.02, 0); torso.add(epL);
    const epR = box(0.3, 0.06, 0.46, matAccent); epR.position.set(0.4, 1.02, 0); torso.add(epR);
  }

  // ── 팔 ──
  function makeArm(sx) {
    const g = new THREE.Group();
    g.position.set(sx, 0.86, 0);
    const up = box(0.22, 0.84, 0.26, matCoat2); up.position.y = -0.42; g.add(up);
    const hand = box(0.2, 0.16, 0.22, matSkin); hand.position.y = -0.9; g.add(hand);
    return g;
  }
  const armL = makeArm(-0.5), armR = makeArm(0.5);
  torso.add(armL, armR);

  // ── 무기 ──
  const muzzle = new THREE.Object3D();
  let weapon;
  if (look.weapon === 'pistol') {
    weapon = box(0.1, 0.2, 0.46, matDark); weapon.position.set(0, -0.92, 0.26); armR.add(weapon);
    const grip = box(0.1, 0.24, 0.12, std(THREE, 0x3a2a1a, 0.7)); grip.position.set(0, -0.84, 0.04); armR.add(grip);
    muzzle.position.set(0, -0.9, 0.52); armR.add(muzzle);
  } else if (look.weapon === 'baton') {
    weapon = box(0.1, 0.8, 0.1, matDark); weapon.position.set(0, -0.95, 0.3); weapon.rotation.x = 1.15; armR.add(weapon);
    muzzle.position.set(0, -0.95, 0.68); armR.add(muzzle);
  } else {
    weapon = box(0.11, 1.7, 0.14, std(THREE, 0xc8d0dc, 0.25, 0.9)); weapon.position.set(0, -1.1, 0.55); weapon.rotation.x = 1.25; armR.add(weapon);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 10), matAccent); guard.position.set(0, -0.96, 0.26); guard.rotation.x = 1.25; armR.add(guard);
    muzzle.position.set(0, -0.95, 1.35); armR.add(muzzle);
  }

  // ── 랜턴 (왼손) ──
  let lantern = null, lanternHalo = null;
  if (look.lantern) {
    lantern = new THREE.Group();
    const handle = box(0.04, 0.28, 0.04, matDark); handle.position.y = -1.06; lantern.add(handle);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x4a3314, emissive: 0xffb45e, emissiveIntensity: 2.2, roughness: 0.5 });
    const lg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), lampMat); lg.position.y = -1.3; lantern.add(lg);
    lantern.position.set(0, 0, 0.06);
    armL.add(lantern);
    lanternHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.halo, color: 0xffb05e, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    lanternHalo.position.set(0, -1.3, 0.06); lanternHalo.scale.set(2.6, 2.6, 1); armL.add(lanternHalo);
  }

  // ── 기절 별 (제압 상태에서만 표시) ──
  const stars = new THREE.Group();
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc040, emissiveIntensity: 1.6, roughness: 0.4 });
  for (let k = 0; k < 3; k++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), starMat);
    const a = k / 3 * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
    stars.add(s);
  }
  stars.position.y = 0.95;
  stars.visible = false;
  head.add(stars);

  const rig = {
    kind: kind, group: group, root: root, look: look, tex: tex,
    parts: { torso: torso, head: head, armL: armL, armR: armR, legL: legL, legR: legR, muzzle: muzzle, stars: stars, lantern: lantern, lanternHalo: lanternHalo, weapon: weapon },
    phase: Math.random() * 6, seed: Math.random() * 10, flashT: 0,
  };
  return rig;
}

// 절차적 애니메이션. s: { t, moving, speed(px/s), sprinting, meleeP(-1..1), combo, fireP(-1..1), rollP(-1..1), downed, windupP(-1..1), slamP(-1..1) }
export function poseCharacter(rig, s, dt) {
  const P = rig.parts;
  const k = 1 - Math.exp(-Math.min(0.1, dt) * 18);
  const L = function (cur, tgt) { return cur + (tgt - cur) * k; };
  const moving = !!s.moving;
  rig.phase += (moving ? s.speed * (s.sprinting ? 0.04 : 0.034) : 0) * dt;
  const legAmp = moving ? (s.sprinting ? 0.95 : 0.6) : 0;
  const lx = Math.sin(rig.phase) * legAmp;
  P.legL.rotation.x = L(P.legL.rotation.x, lx);
  P.legR.rotation.x = L(P.legR.rotation.x, -lx);
  const bob = moving ? Math.abs(Math.sin(rig.phase)) * 0.06 : Math.sin(s.t * 1.8 + rig.seed) * 0.014;
  rig.root.position.y = L(rig.root.position.y, bob);
  rig.root.position.z = L(rig.root.position.z, 0);
  rig.root.rotation.x = L(rig.root.rotation.x, 0);
  P.torso.rotation.x = L(P.torso.rotation.x, moving ? (s.sprinting ? 0.2 : 0.08) : 0.02);
  P.torso.rotation.y = L(P.torso.rotation.y, 0);
  P.torso.rotation.z = 0;
  P.head.rotation.y = L(P.head.rotation.y, 0);
  P.armL.rotation.x = L(P.armL.rotation.x, rig.look.lantern ? -0.5 : -Math.sin(rig.phase) * legAmp * 0.6 - 0.1);
  P.armL.rotation.z = L(P.armL.rotation.z, rig.look.lantern ? 0.1 : 0);
  P.armR.rotation.x = L(P.armR.rotation.x, -Math.sin(rig.phase) * legAmp * 0.65 - 0.28);
  P.armR.rotation.y = L(P.armR.rotation.y, 0);
  P.armR.rotation.z = L(P.armR.rotation.z, 0);
  P.stars.visible = false;

  if (s.meleeP != null && s.meleeP >= 0) {
    const p = Math.min(1, s.meleeP);
    const e = 1 - Math.pow(1 - p, 2.2);
    if (s.combo === 1) {
      P.torso.rotation.y = -0.95 + 1.9 * e;
      P.armR.rotation.x = -1.35; P.armR.rotation.z = -0.45 + 0.95 * e;
    } else if (s.combo === 2) {
      P.torso.rotation.y = 0.95 - 1.9 * e;
      P.armR.rotation.x = -1.2; P.armR.rotation.z = 0.55 - 1.05 * e;
    } else {
      P.torso.rotation.y = -0.5 + 0.95 * e;
      P.armR.rotation.x = p < 0.34 ? -2.95 * (p / 0.34) : -2.95 + 2.6 * ((p - 0.34) / 0.66);
      P.armR.rotation.z = 0;
      P.torso.rotation.x = 0.28 * Math.sin(p * Math.PI);
      rig.root.position.y = 0.24 * (p < 0.34 ? p / 0.34 : 1 - (p - 0.34) / 0.66);
    }
    P.armL.rotation.x = -0.95; P.armL.rotation.z = -0.3;
  }
  if (s.fireP != null && s.fireP >= 0) {
    P.armR.rotation.x = -1.52 + 0.42 * Math.min(1, s.fireP * 3.2);
    P.armR.rotation.z = 0.04;
    P.torso.rotation.y = 0.14;
  }
  if (s.rollP != null && s.rollP >= 0) {
    const p = Math.min(1, s.rollP);
    rig.root.rotation.x = -p * Math.PI * 2;
    rig.root.position.y = 0.34 * Math.sin(p * Math.PI);
    P.legL.rotation.x = -1.3; P.legR.rotation.x = -1.15;
    P.torso.rotation.x = 0.5;
    P.armR.rotation.x = -1.1; P.armL.rotation.x = -1.1;
  }
  if (s.windupP != null && s.windupP >= 0) {
    const p = Math.min(1, s.windupP);
    P.armR.rotation.x = -2.85 + 0.2 * Math.sin(p * 22) * 0.2;
    P.armL.rotation.x = -2.2;
    P.torso.rotation.x = -0.22 * p;
    rig.root.position.y = 0.14 * p;
    P.legL.rotation.x = -0.25; P.legR.rotation.x = 0.3;
  }
  if (s.slamP != null && s.slamP >= 0) {
    P.armR.rotation.x = -0.15;
    P.armL.rotation.x = -0.4;
    P.torso.rotation.x = 0.62;
    P.torso.rotation.y = 0.18;
    rig.root.position.y = 0;
  }
  if (s.downed) {
    rig.root.rotation.x = -1.42;
    rig.root.position.y = 0.34;
    P.legL.rotation.x = -0.1; P.legR.rotation.x = 0.08;
    P.armR.rotation.x = -0.4; P.armL.rotation.x = -0.3;
    P.torso.rotation.x = 0.05;
    P.stars.visible = true;
    P.stars.rotation.y += dt * 4.5;
  }
}

// ───────────────────────── 자동차 ─────────────────────────
function makeBeamGeometry(THREE, w, len) {
  const g = new THREE.PlaneGeometry(w, len);
  g.rotateX(-Math.PI / 2);
  g.rotateY(Math.PI);
  g.translate(0, 0, len / 2); // z=0: 밝은 끝, z=len: 흐린 끝
  return g;
}

export function createSedan(THREE, tex, opts) {
  opts = opts || {};
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: opts.color != null ? opts.color : 0x8f2f27, roughness: 0.4, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.5, metalness: 0.45 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xa9b2c0, roughness: 0.2, metalness: 0.95 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.1, metalness: 0.7, emissive: 0x12263e, emissiveIntensity: 0.5 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.92 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffe2a0, emissiveIntensity: 3.2, roughness: 0.3 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x5a0f0c, emissive: 0xff2a1a, emissiveIntensity: 1.4, roughness: 0.4 });

  function bx(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  bx(2.0, 0.66, 4.5, paint, 0, 0.86, 0);            // 차체
  bx(1.62, 0.44, 1.35, paint, 0, 1.26, 1.48);       // 엔진 후드
  bx(1.84, 0.86, 2.0, paint, 0, 1.66, -0.3);        // 캐빈
  bx(1.72, 0.1, 1.74, dark, 0, 2.13, -0.33);        // 지붕
  bx(1.87, 0.44, 1.6, glass, 0, 1.82, -0.3);        // 창유리 띠
  bx(1.6, 0.1, 0.65, paint, 0, 1.5, 2.12);          // 보닛 앞
  // 흙받이
  for (const sx of [-1.03, 1.03]) for (const sz of [-1.42, 1.42]) bx(0.32, 0.3, 1.2, dark, sx, 0.86, sz);
  for (const sx of [-1.07, 1.07]) bx(0.26, 0.12, 2.4, dark, sx, 0.5, 0);   // 러닝보드
  bx(2.12, 0.16, 0.2, chrome, 0, 0.62, 2.32);       // 앞 범퍼
  bx(2.12, 0.16, 0.2, chrome, 0, 0.62, -2.32);      // 뒤 범퍼
  bx(0.95, 0.44, 0.1, dark, 0, 1.0, 2.28);          // 라디에이터 그릴
  bx(0.12, 0.46, 0.12, chrome, 0, 1.0, 2.33);
  // 헤드라이트
  for (const sx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), headMat);
    hl.position.set(sx, 1.08, 2.24); g.add(hl);
  }
  for (const sx of [-0.72, 0.72]) bx(0.2, 0.12, 0.06, tailMat, sx, 0.96, -2.28);

  // 바퀴
  const wheels = [];
  for (const sx of [-1.0, 1.0]) for (const sz of [-1.42, 1.42]) {
    const wg = new THREE.Group(); wg.position.set(sx, 0.46, sz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 14), rubber);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true; wg.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 10), chrome);
    hub.rotation.z = Math.PI / 2; wg.add(hub);
    g.add(wg); wheels.push(wg);
  }

  // 헤드라이트 지면 빛줄기
  const beamMat = new THREE.MeshBasicMaterial({ map: tex.beam, color: 0xffe2a8, transparent: true, opacity: opts.beamOpacity != null ? opts.beamOpacity : 0.26, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const beam = new THREE.Mesh(makeBeamGeometry(THREE, 5.2, 9.5), beamMat);
  beam.position.set(0, 0.08, 2.2); g.add(beam);

  // 경찰 비콘
  let beaconR = null, beaconB = null, haloR = null, haloB = null;
  if (opts.police) {
    bx(0.95, 0.12, 0.32, dark, 0, 2.28, -0.3);
    beaconR = new THREE.MeshStandardMaterial({ color: 0x5a0c0c, emissive: 0xff2018, emissiveIntensity: 2.8, roughness: 0.3 });
    beaconB = new THREE.MeshStandardMaterial({ color: 0x0c1a5a, emissive: 0x2070ff, emissiveIntensity: 2.8, roughness: 0.3 });
    const sr = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), beaconR); sr.position.set(-0.3, 2.42, -0.3); g.add(sr);
    const sb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), beaconB); sb.position.set(0.3, 2.42, -0.3); g.add(sb);
    haloR = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.halo, color: 0xff3020, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    haloR.position.set(-0.3, 2.42, -0.3); haloR.scale.set(3.2, 3.2, 1); g.add(haloR);
    haloB = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.halo, color: 0x3a86ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    haloB.position.set(0.3, 2.42, -0.3); haloB.scale.set(3.2, 3.2, 1); g.add(haloB);
    // 경찰차 구분용 도어 띠
    bx(1.87, 0.34, 1.4, new THREE.MeshStandardMaterial({ color: 0xd8d4c4, roughness: 0.6 }), 0, 1.12, -0.1);
  }

  return { group: g, wheels: wheels, beam: beam, beamMat: beamMat, headMat: headMat, beaconR: beaconR, beaconB: beaconB, haloR: haloR, haloB: haloB };
}

// ───────────────────────── 전차 ─────────────────────────
export function createTram(THREE, tex) {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: 0x214236, roughness: 0.5, metalness: 0.4 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xcbbd96, roughness: 0.6, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.55, metalness: 0.5 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x3a2c18, emissive: 0xffc478, emissiveIntensity: 1.7, roughness: 0.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffe2a0, emissiveIntensity: 3.4, roughness: 0.3 });

  function bx(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  // 차체 (길이 방향 = X)
  bx(19, 3.3, 4.2, green, 0, 2.55, 0);
  bx(19.04, 0.95, 4.24, cream, 0, 1.75, 0);
  bx(19.08, 0.12, 4.28, cream, 0, 4.22, 0);
  // 창띠 (양 옆 · 앞뒤)
  bx(17.6, 1.05, 4.26, winMat, 0, 3.35, 0);
  bx(0.12, 1.05, 3.3, winMat, 9.46, 3.35, 0);
  bx(0.12, 1.05, 3.3, winMat, -9.46, 3.35, 0);
  // 창 기둥
  for (let k = -4; k <= 4; k++) { bx(0.22, 1.1, 4.3, dark, k * 2.15, 3.35, 0); }
  // 지붕 · 팬터그래프
  bx(19.6, 0.3, 4.7, dark, 0, 4.42, 0);
  bx(3.6, 0.12, 0.16, dark, 0, 5.6, 0);
  const p1 = bx(0.14, 2.1, 0.14, dark, -0.7, 5.05, 0); p1.rotation.z = 0.62;
  const p2 = bx(0.14, 2.1, 0.14, dark, 0.7, 5.05, 0); p2.rotation.z = -0.62;
  // 하부 대차
  bx(15.5, 0.7, 3.0, dark, 0, 0.7, 0);
  for (const wx of [-6.2, 6.2]) for (const wz of [-1.3, 1.3]) {
    const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.24, 12), dark);
    wl.rotation.x = Math.PI / 2; wl.position.set(wx, 0.5, wz); g.add(wl);
  }
  // 전조등
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), headMat); hl.position.set(9.6, 2.2, 0); g.add(hl);
  const beamMat = new THREE.MeshBasicMaterial({ map: tex.beam, color: 0xffe2a8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const beam = new THREE.Mesh(makeBeamGeometry(THREE, 4.6, 11), beamMat);
  beam.rotation.y = Math.PI / 2; beam.position.set(9.6, 0.09, 0); g.add(beam);
  return { group: g, winMat: winMat, headMat: headMat, beam: beam };
}
