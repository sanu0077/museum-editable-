import * as THREE from "three";
import {
  GALLERY_BENCHES,
  MUSEUM_CONSTANTS,
  ROOMS,
} from "@/lib/museum/config";
import { createMuseumMaterial, ResourceRegistry } from "@/lib/museum/materials";
import { createCeilingTexture, createFloorTexture } from "@/lib/museum/textures";
import type { ColliderBox } from "@/types/museum";

export interface MuseumLightRig {
  hemiLight: THREE.HemisphereLight;
  roomLights: THREE.PointLight[];
  spotLights: THREE.SpotLight[];
  accentLights: THREE.PointLight[];
  accentStrips: THREE.MeshStandardMaterial[];
  coveStrips: THREE.MeshStandardMaterial[];
}

export interface ArchitectureBuildResult {
  colliders: ColliderBox[];
  doorColliders: ColliderBox[];
  walls: THREE.Object3D[];
  setDoorsOpen: (progress: number) => void;
  lightRig: MuseumLightRig;
}

export function buildMuseumArchitecture(
  scene: THREE.Scene,
  registry: ResourceRegistry
): ArchitectureBuildResult {
  const H = MUSEUM_CONSTANTS.WALL_HEIGHT;
  const T = MUSEUM_CONSTANTS.WALL_THICKNESS;
  const halfT = T / 2;
  const colliders: ColliderBox[] = [];
  const doorColliders: ColliderBox[] = [];
  const walls: THREE.Object3D[] = [];

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    hasCollider = false,
    isWall = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(
      registry.trackGeometry(new THREE.BoxGeometry(w, h, d)),
      mat
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);

    if (hasCollider) {
      colliders.push({
        minX: x - w / 2,
        minZ: z - d / 2,
        maxX: x + w / 2,
        maxZ: z + d / 2,
      });
    }
    if (isWall) {
      walls.push(mesh);
    }
    return mesh;
  };

  // Architectural surfaces
  const wallMat = createMuseumMaterial(registry, 0xa9a69f, 0.95);
  const darkMat = createMuseumMaterial(registry, 0x101211, 0.9);
  const baseMat = createMuseumMaterial(registry, 0x1a1a1a, 0.6);
  const whiteMat = createMuseumMaterial(registry, 0xe6e4df, 0.7);
  const trimMat = createMuseumMaterial(registry, 0xe8e5df, 0.8);
  const columnStoneMat = createMuseumMaterial(registry, 0xd8d4cc, 0.84);
  const columnFluteMat = createMuseumMaterial(registry, 0xc7c2b9, 0.88);
  const woodMat = createMuseumMaterial(registry, 0x39261e, 0.82);
  const woodInsetMat = createMuseumMaterial(registry, 0x291c17, 0.86);
  const brassMat = createMuseumMaterial(registry, 0x9b7841, 0.38, 0.55);
  const skirtMat = createMuseumMaterial(registry, 0x77746f, 0.72);
  const fixtureMat = createMuseumMaterial(registry, 0x0a0a0a, 0.45, 0.25);

  const floorTex = registry.trackTexture(createFloorTexture());
  const floorMat = createMuseumMaterial(registry, 0xffffff, 0.45, 0.02, floorTex);
  const floor = new THREE.Mesh(
    registry.trackGeometry(new THREE.PlaneGeometry(33, 33)),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -10);
  scene.add(floor);

  const ceilingTex = registry.trackTexture(createCeilingTexture());
  const ceilingMat = createMuseumMaterial(registry, 0xffffff, 0.9, 0, ceilingTex);
  const ceiling = new THREE.Mesh(
    registry.trackGeometry(new THREE.PlaneGeometry(33, 33)),
    ceilingMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, -10);
  scene.add(ceiling);

  const addWallSegment = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    mat: THREE.Material = wallMat
  ) => {
    if (x1 === x2) {
      addBox(T, H, z2 - z1, mat, x1, H / 2, (z1 + z2) / 2, true, true);
    } else {
      addBox(x2 - x1, H, T, mat, (x1 + x2) / 2, H / 2, z1, true, true);
    }
  };

  // Perimeter gallery walls
  addWallSegment(-16, -26 - halfT, -16, 6 + halfT);
  addWallSegment(16, -26 - halfT, 16, 6 + halfT);
  addWallSegment(-16 - halfT, -26, 16 + halfT, -26);
  addWallSegment(-16 - halfT, 6, -10.8, 6);
  addWallSegment(-5.2, 6, 16 + halfT, 6);

  // Horizontal divider wall (z = -8) with passageways into rooms 3 and 4
  const horizontalSpans: Array<[number, number]> = [
    [-16, -9],
    [-5, 5],
    [9, 16],
  ];
  for (const [x1, x2] of horizontalSpans) {
    addWallSegment(x1, -8, x2, -8);
  }

  // Vertical divider walls (x = 0) with passageways between east/west rooms
  const verticalSpans: Array<[number, number]> = [
    [-8, -3],
    [1, 6],
    [-26, -17],
    [-13, -8],
  ];
  for (const [z1, z2] of verticalSpans) {
    addWallSegment(0, z1, 0, z2);
  }

  // Monumental timber double doors with a pale stone surround
  addBox(0.34, 3.45, 0.46, trimMat, -10.8, 1.725, 5.78, true);
  addBox(0.34, 3.45, 0.46, trimMat, -5.2, 1.725, 5.78, true);
  addBox(5.9, 0.34, 0.46, trimMat, -8, 3.34, 5.78, true);

  const createDoorLeaf = (
    pivotX: number,
    isLeft: boolean
  ): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(pivotX, 0, 5.73);
    scene.add(pivot);

    const leafOffset = isLeft ? 1.31 : -1.31;
    const handleOffset = isLeft ? 1.02 : -1.02;

    const addDoorPart = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number
    ) => {
      const mesh = new THREE.Mesh(
        registry.trackGeometry(new THREE.BoxGeometry(w, h, d)),
        mat
      );
      mesh.position.set(x, y, z);
      pivot.add(mesh);
    };

    // Main timber leaf
    addDoorPart(2.62, 2.92, 0.16, woodMat, leafOffset, 1.52, 0);

    // Interior & exterior recessed wood panels
    for (const dx of [-0.72, 0.72]) {
      for (const zFace of [-0.105, 0.105]) {
        addDoorPart(0.92, 0.82, 0.025, woodInsetMat, leafOffset + dx, 2.18, zFace);
        addDoorPart(0.92, 0.78, 0.025, woodInsetMat, leafOffset + dx, 0.96, zFace);
      }
    }

    // Horizontal rails & brass pulls on both sides
    for (const zRail of [-0.13, 0.13]) {
      for (const dy of [-0.02, 0.34]) {
        addDoorPart(0.82, 0.065, 0.045, woodMat, leafOffset, dy + 1.49, zRail);
      }
    }
    for (const zHandle of [-0.18, 0.18]) {
      addDoorPart(0.045, 0.5, 0.07, brassMat, leafOffset + handleOffset, 1.56, zHandle);
    }

    // Separate door collider so unlocking bypasses collision cleanly
    const worldCenterX = pivotX + leafOffset;
    doorColliders.push({
      minX: worldCenterX - 1.31,
      minZ: 5.73 - 0.12,
      maxX: worldCenterX + 1.31,
      maxZ: 5.73 + 0.12,
    });

    return pivot;
  };

  const leftDoorPivot = createDoorLeaf(-10.66, true);
  const rightDoorPivot = createDoorLeaf(-5.34, false);

  const setDoorsOpen = (progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const maxAngle = Math.PI * 0.48;
    leftDoorPivot.rotation.y = clamped * maxAngle;
    rightDoorPivot.rotation.y = -clamped * maxAngle;
  };

  // Skirting molding along perimeter walls
  addBox(31.6, 0.12, 0.12, skirtMat, 0, 0.08, 5.78);
  addBox(0.12, 0.12, 31.6, skirtMat, -15.78, 0.08, -10);
  addBox(0.12, 0.12, 31.6, skirtMat, 15.78, 0.08, -10);

  // Dark feature wall and stepped display plinth in Room 1
  addBox(8, H - 0.6, 0.3, darkMat, -8, (H - 0.6) / 2, -2, true, true);
  addBox(8.4, 0.32, 1.5, whiteMat, -8, 0.16, -1.0, true);
  addBox(8.4, 0.05, 1.52, baseMat, -8, 0.02, -1.0);

  // Warm recessed LED underglow along the Room 1 feature wall plinth
  const plinthLedMat = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xffe1b8),
      emissive: new THREE.Color(0xffb86c),
      emissiveIntensity: 1.4,
      roughness: 0.3,
    })
  );
  addBox(8.26, 0.035, 0.05, plinthLedMat, -8, 0.06, -0.23);
  addBox(0.05, 0.035, 1.44, plinthLedMat, -12.15, 0.06, -1.0);
  addBox(0.05, 0.035, 1.44, plinthLedMat, -3.85, 0.06, -1.0);

  const plinthUnderglow = new THREE.PointLight(0xffc88a, 3.8, 6.5, 1.6);
  plinthUnderglow.position.set(-8, 0.24, 0.25);
  scene.add(plinthUnderglow);

  // Fluted stone gallery columns in Main Hall and East Wing
  const columnPlinthGeo = registry.trackGeometry(new THREE.BoxGeometry(0.72, 0.22, 0.72));
  const columnShaftGeo = registry.trackGeometry(
    new THREE.CylinderGeometry(0.25, 0.27, H - 0.44, 20)
  );
  const columnFluteGeo = registry.trackGeometry(
    new THREE.BoxGeometry(0.034, H - 0.58, 0.038)
  );
  const columnLocations: Array<[number, number]> = [
    // Main Hall
    [-13.2, 2.8],
    [-2.8, 2.8],
    [-13.2, -5.2],
    [-2.8, -5.2],
    // East Wing
    [3.2, 2.8],
    [12.8, 2.8],
    [3.2, -5.2],
    [12.8, -5.2],
  ];

  for (const [cx, cz] of columnLocations) {
    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, cz);
    scene.add(colGroup);

    const base = new THREE.Mesh(columnPlinthGeo, trimMat);
    base.position.y = 0.11;
    colGroup.add(base);

    const cap = new THREE.Mesh(columnPlinthGeo, trimMat);
    cap.position.y = H - 0.11;
    colGroup.add(cap);

    const shaft = new THREE.Mesh(columnShaftGeo, columnStoneMat);
    shaft.position.y = H / 2;
    colGroup.add(shaft);

    const fluteCount = 12;
    for (let i = 0; i < fluteCount; i++) {
      const angle = (i / fluteCount) * Math.PI * 2;
      const flute = new THREE.Mesh(columnFluteGeo, columnFluteMat);
      flute.position.set(Math.cos(angle) * 0.255, H / 2, Math.sin(angle) * 0.255);
      flute.rotation.y = -angle;
      colGroup.add(flute);
    }

    colliders.push({
      minX: cx - 0.38,
      minZ: cz - 0.38,
      maxX: cx + 0.38,
      maxZ: cz + 0.38,
    });
  }

  // Sleek cove ceiling light strips in Main Hall and East Wing
  const coveLedMat = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xfff1dc),
      emissive: new THREE.Color(0xffe0b5),
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  const coveCoords: Array<[number, number, number, number]> = [
    [-12.5, -1, 0.08, 10.5],
    [-3.5, -1, 0.08, 10.5],
    [3.5, -1, 0.08, 10.5],
    [12.5, -1, 0.08, 10.5],
  ];
  for (const [cx, cz, cw, cd] of coveCoords) {
    addBox(cw + 0.08, 0.06, cd + 0.08, fixtureMat, cx, H - 0.03, cz);
    addBox(cw, 0.03, cd, coveLedMat, cx, H - 0.065, cz);
  }

  // Placard pedestal in Room 1
  addBox(
    0.9,
    0.95,
    0.9,
    whiteMat,
    MUSEUM_CONSTANTS.PLACARD_POS.x,
    0.475,
    MUSEUM_CONSTANTS.PLACARD_POS.z,
    true
  );

  // Gallery benches across rooms
  for (const bench of GALLERY_BENCHES) {
    addBox(3, 0.45, 0.8, whiteMat, bench.x, 0.225, bench.z, true);
  }

  // Lighting & ceiling tracks calibrated for Three.js physically-based units
  const hemiLight = new THREE.HemisphereLight(0xfff4e6, 0x3a352e, 0.72);
  scene.add(hemiLight);

  const trackCanGeo = registry.trackGeometry(
    new THREE.CylinderGeometry(0.07, 0.09, 0.22, 12)
  );

  const roomLights: THREE.PointLight[] = [];
  const interiorRooms = ROOMS.filter((room) => room.id !== "courtyard");
  for (const room of interiorRooms) {
    const [rx, rz] = room.center;
    const roomLight = new THREE.PointLight(0xfff0dc, 22, 22, 1.4);
    roomLight.position.set(rx, H - 0.9, rz);
    scene.add(roomLight);
    roomLights.push(roomLight);

    addBox(10, 0.05, 0.05, fixtureMat, rx, H - 0.08, rz);

    for (const offset of [-3.5, 0, 3.5]) {
      const can = new THREE.Mesh(trackCanGeo, fixtureMat);
      can.position.set(rx + offset, H - 0.2, rz);
      can.rotation.z = 0.2;
      scene.add(can);
    }
  }

  // Spotlight on Main Hall feature frame
  const featureSpot = new THREE.SpotLight(0xfff0dc, 36, 15, 0.55, 0.8, 1.2);
  featureSpot.position.set(-8, H - 0.3, 2);
  featureSpot.target.position.set(-8, 1.8, -2);
  scene.add(featureSpot, featureSpot.target);

  // Spotlight on Main Hall placard pedestal
  const placardSpot = new THREE.SpotLight(0xfff2e0, 22, 10, 0.45, 0.75, 1.3);
  placardSpot.position.set(
    MUSEUM_CONSTANTS.PLACARD_POS.x,
    H - 0.3,
    MUSEUM_CONSTANTS.PLACARD_POS.z + 1.4
  );
  placardSpot.target.position.set(
    MUSEUM_CONSTANTS.PLACARD_POS.x,
    0.95,
    MUSEUM_CONSTANTS.PLACARD_POS.z
  );
  scene.add(placardSpot, placardSpot.target);

  // Spotlight on East Wing South Panorama & salon
  const eastWingSpot = new THREE.SpotLight(0xfff0dc, 28, 16, 0.6, 0.8, 1.2);
  eastWingSpot.position.set(8, H - 0.3, 1.5);
  eastWingSpot.target.position.set(8, 1.75, 5.9);
  scene.add(eastWingSpot, eastWingSpot.target);

  // Spotlight on Words Sanctuary letter wall
  const wordsSpot = new THREE.SpotLight(0xfff0dc, 28, 16, 0.65, 0.8, 1.2);
  wordsSpot.position.set(-8, H - 0.3, -20.5);
  wordsSpot.target.position.set(-8, 2.2, -26);
  scene.add(wordsSpot, wordsSpot.target);

  // Spotlight on Screening Room cinema screen
  const cinemaSpot = new THREE.SpotLight(0xfff0dc, 24, 18, 0.7, 0.8, 1.2);
  cinemaSpot.position.set(8, H - 0.3, -19);
  cinemaSpot.target.position.set(8, 2, -26);
  scene.add(cinemaSpot, cinemaSpot.target);

  const lightRig: MuseumLightRig = {
    hemiLight,
    roomLights,
    spotLights: [featureSpot, placardSpot, eastWingSpot, wordsSpot, cinemaSpot],
    accentLights: [plinthUnderglow],
    accentStrips: [plinthLedMat],
    coveStrips: [coveLedMat],
  };

  return { colliders, doorColliders, walls, setDoorsOpen, lightRig };
}
