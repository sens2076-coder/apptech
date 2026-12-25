// 경성 독립투사 3D — Rapier 3D 물리 (@dimforge/rapier3d-compat, WASM 내장 빌드)
// 정적: 건물·담장·목책·가로등·나무·화단·금고 키오스크, 키네마틱: 플레이어·순사·보스(캡슐 + 캐릭터 컨트롤러),
// 전차·자동차(키네마틱 바디), 다이내믹: 나무상자·기름통(Rapier 임펄스·회전으로 흩어짐).

import RAPIER from '@dimforge/rapier3d-compat';

let inited = false;
export async function initRapier() {
  if (!inited) { await RAPIER.init(); inited = true; }
  return RAPIER;
}
export function rapierVersion() { try { return RAPIER.version ? RAPIER.version() : 'unknown'; } catch (e) { return 'unknown'; } }

function yawQuat(yaw) {
  return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}

export class Physics {
  constructor() {
    this.RAPIER = RAPIER;
    this.world = new RAPIER.World({ x: 0, y: -26, z: 0 });
    this.propMap = new Map(); // collider handle → prop
  }

  addStaticBox(x, z, hw, hd, h) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, h / 2, z));
    const cd = RAPIER.ColliderDesc.cuboid(Math.max(0.05, hw), h / 2, Math.max(0.05, hd)).setFriction(0.85).setRestitution(0.05);
    const c = this.world.createCollider(cd, body);
    return { body, collider: c };
  }
  addStaticCyl(x, z, r, h) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, h / 2, z));
    const cd = RAPIER.ColliderDesc.cylinder(h / 2, r).setFriction(0.85).setRestitution(0.05);
    const c = this.world.createCollider(cd, body);
    return { body, collider: c };
  }
  addBoundary(minX, maxX, minZ, maxZ, h) {
    const t = 2;
    this.addStaticBox((minX + maxX) / 2, minZ - t / 2, (maxX - minX) / 2 + t, t / 2, h);
    this.addStaticBox((minX + maxX) / 2, maxZ + t / 2, (maxX - minX) / 2 + t, t / 2, h);
    this.addStaticBox(minX - t / 2, (minZ + maxZ) / 2, t / 2, (maxZ - minZ) / 2 + t, h);
    this.addStaticBox(maxX + t / 2, (minZ + maxZ) / 2, t / 2, (maxZ - minZ) / 2 + t, h);
  }

  // 키네마틱 캡슐 + KinematicCharacterController (플레이어·순사·보스)
  addMover(x, z, radius, halfHeight, mass) {
    const baseY = halfHeight + radius;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, baseY, z));
    const collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(halfHeight, radius).setFriction(0.0), body);
    const ctrl = this.world.createCharacterController(0.06);
    ctrl.setUp({ x: 0, y: 1, z: 0 });
    ctrl.enableAutostep(0.5, 0.2, true);
    ctrl.enableSnapToGround(0.4);
    ctrl.setApplyImpulsesToDynamicBodies(true);
    ctrl.setCharacterMass(mass || 70);
    ctrl.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    ctrl.setMinSlopeSlideAngle(30 * Math.PI / 180);
    return { body: body, collider: collider, ctrl: ctrl, baseY: baseY, radius: radius, halfHeight: halfHeight, moved: 0 };
  }
  // dx, dz는 이번 프레임에 이동하려는 '변위'(units). 반환: 보정된 목표 위치(units).
  moveMover(m, dx, dz) {
    const t = m.body.translation();
    m.ctrl.computeColliderMovement(m.collider, { x: dx, y: -0.18, z: dz });
    const mv = m.ctrl.computedMovement();
    const nx = t.x + mv.x, nz = t.z + mv.z;
    m.moved = Math.hypot(mv.x, mv.z);
    m.body.setNextKinematicTranslation({ x: nx, y: m.baseY, z: nz });
    return { x: nx, z: nz };
  }
  teleportMover(m, x, z) {
    m.body.setTranslation({ x: x, y: m.baseY, z: z }, true);
    m.body.setNextKinematicTranslation({ x: x, y: m.baseY, z: z });
  }

  // 다이내믹 상자/기름통
  addPropBody(prop) {
    const bd = RAPIER.RigidBodyDesc.dynamic().setTranslation(prop.x, prop.hy, prop.z)
      .setLinearDamping(0.25).setAngularDamping(0.45).setCanSleep(true);
    const body = this.world.createRigidBody(bd);
    let cd;
    if (prop.kind === 'barrel') cd = RAPIER.ColliderDesc.cylinder(prop.hy, prop.r);
    else cd = RAPIER.ColliderDesc.cuboid(prop.hx, prop.hy, prop.hz);
    cd.setMass(prop.kind === 'barrel' ? 7 : (prop.big ? 15 : 8)).setFriction(0.72).setRestitution(0.14);
    const collider = this.world.createCollider(cd, body);
    this.propMap.set(collider.handle, prop);
    prop.body = body; prop.collider = collider;
    return body;
  }
  removePropBody(prop) {
    if (!prop.body) return;
    this.propMap.delete(prop.collider.handle);
    this.world.removeRigidBody(prop.body);
    prop.body = null; prop.collider = null;
  }

  // 차량·전차용 키네마틱 박스
  addCarBody(x, z, yaw, hy, hx, hz) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, hy, z).setRotation(yawQuat(yaw)));
    const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.6).setRestitution(0.1), body);
    return { body: body, collider: collider, hy: hy };
  }
  setCarPose(car, x, z, yaw) {
    car.body.setNextKinematicTranslation({ x: x, y: car.hy, z: z });
    car.body.setNextKinematicRotation(yawQuat(yaw));
  }

  step(dt) {
    this.world.timestep = Math.min(0.05, Math.max(0.006, dt));
    this.world.step();
  }
  bodyCount() { return this.world.bodies.len(); }
  contacts(collider, cb) {
    this.world.contactPairsWith(collider, function (other) {
      cb(other && other.handle != null ? other.handle : other);
    });
  }
}
