import * as THREE from "three";
import { createMuseumMaterial, ResourceRegistry } from "@/lib/museum/materials";
import { createShadowBlobTexture } from "@/lib/museum/textures";

export interface AvatarRig {
  group: THREE.Group;
  armLeft: THREE.Group;
  armRight: THREE.Group;
  legLeft: THREE.Group;
  legRight: THREE.Group;
  shadowBlob: THREE.Mesh;
}

export function buildVisitorAvatar(
  scene: THREE.Scene,
  registry: ResourceRegistry
): AvatarRig {
  const group = new THREE.Group();
  const skinMat = createMuseumMaterial(registry, 0xd9a47c, 0.7);
  const topMat = createMuseumMaterial(registry, 0x9b5662, 0.82);
  const skirtMat = createMuseumMaterial(registry, 0x243b43, 0.78);
  const beltMat = createMuseumMaterial(registry, 0xb88a63, 0.65);
  const pantsMat = createMuseumMaterial(registry, 0x1b2030, 0.8);
  const shoeMat = createMuseumMaterial(registry, 0x5a3322, 0.6);
  const hairMat = createMuseumMaterial(registry, 0x382116, 0.95);

  const addPart = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = group
  ): THREE.Mesh => {
    registry.trackGeometry(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // Torso, skirt, waist sash, neck, and head
  addPart(new THREE.BoxGeometry(0.38, 0.43, 0.22), topMat, 0, 1.27, 0);
  addPart(new THREE.CylinderGeometry(0.13, 0.24, 0.34, 14), skirtMat, 0, 0.82, 0);
  addPart(new THREE.CylinderGeometry(0.13, 0.14, 0.07, 14), beltMat, 0, 1.015, 0);
  addPart(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), skinMat, 0, 1.52, 0);
  addPart(new THREE.SphereGeometry(0.14, 16, 12), skinMat, 0, 1.68, 0);

  // Hair crown, back fall, and side locks
  const hairCap = addPart(
    new THREE.SphereGeometry(0.15, 16, 12),
    hairMat,
    0,
    1.79,
    -0.035
  );
  hairCap.scale.set(1.04, 0.78, 1.12);

  const hairBack = addPart(
    new THREE.SphereGeometry(0.13, 14, 12),
    hairMat,
    0,
    1.55,
    -0.085
  );
  hairBack.scale.set(1.02, 1.55, 0.85);

  for (const side of [-1, 1]) {
    const lock = addPart(
      new THREE.SphereGeometry(0.065, 12, 10),
      hairMat,
      side * 0.125,
      1.52,
      -0.01
    );
    lock.scale.set(1.08, 2.3, 1.08);
  }

  const makeLimb = (
    x: number,
    mat: THREE.Material,
    len: number,
    pivotY: number,
    isLeg: boolean
  ): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, pivotY, 0);
    group.add(pivot);

    addPart(
      new THREE.CylinderGeometry(
        isLeg ? 0.075 : 0.055,
        isLeg ? 0.065 : 0.05,
        len,
        10
      ),
      mat,
      0,
      -len / 2,
      0,
      pivot
    );

    if (isLeg) {
      addPart(new THREE.BoxGeometry(0.14, 0.09, 0.26), shoeMat, 0, -len - 0.02, 0.05, pivot);
    } else {
      addPart(new THREE.SphereGeometry(0.055, 8, 6), skinMat, 0, -len - 0.02, 0, pivot);
    }

    return pivot;
  };

  const armLeft = makeLimb(-0.24, topMat, 0.55, 1.45, false);
  const armRight = makeLimb(0.24, topMat, 0.55, 1.45, false);
  const legLeft = makeLimb(-0.11, pantsMat, 0.86, 0.88, true);
  const legRight = makeLimb(0.11, pantsMat, 0.86, 0.88, true);

  scene.add(group);

  const shadowTex = registry.trackTexture(createShadowBlobTexture());
  const shadowMat = registry.trackMaterial(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const shadowBlob = new THREE.Mesh(
    registry.trackGeometry(new THREE.PlaneGeometry(0.9, 0.9)),
    shadowMat
  );
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.y = 0.01;
  scene.add(shadowBlob);

  return { group, armLeft, armRight, legLeft, legRight, shadowBlob };
}

export function updateAvatarAnimation(
  rig: AvatarRig,
  stridePhase: number,
  facingAngle: number,
  isRunning: boolean
): void {
  const swing = Math.sin(stridePhase) * 0.7 * (isRunning ? 1 : 0);
  rig.legLeft.rotation.x = swing;
  rig.legRight.rotation.x = -swing;
  rig.armLeft.rotation.x = -swing * 0.7;
  rig.armRight.rotation.x = swing * 0.7;
  rig.group.rotation.y = facingAngle;
  rig.shadowBlob.position.x = rig.group.position.x;
  rig.shadowBlob.position.z = rig.group.position.z;
}
