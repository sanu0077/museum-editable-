import * as THREE from "three";
import { createMuseumMaterial, ResourceRegistry } from "@/lib/museum/materials";
import {
  createCanvasTexture,
  createOffscreenCanvas,
} from "@/lib/museum/textures";
import type { ColliderBox, InteractiveItem } from "@/types/museum";

export interface ExteriorBuildResult {
  colliders: ColliderBox[];
  walls: THREE.Object3D[];
  gateItem: InteractiveItem;
  dispose?: () => void;
}

function createTravertineTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(512, 512);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#cfc7b8";
    ctx.fillRect(0, 0, 512, 512);

    let seed = 109;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Subtle travertine veining and mineral speckles
    for (let i = 0; i < 900; i++) {
      const alpha = (0.02 + nextRand() * 0.05).toFixed(4);
      ctx.fillStyle =
        nextRand() > 0.5
          ? `rgba(110, 98, 82, ${alpha})`
          : `rgba(245, 240, 230, ${alpha})`;
      ctx.fillRect(
        nextRand() * 512,
        nextRand() * 512,
        2 + nextRand() * 14,
        1 + nextRand() * 3
      );
    }

    // Running-bond paver joints
    ctx.strokeStyle = "#b5ac9c";
    ctx.lineWidth = 3;
    const rows = 4;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();

      const offset = r % 2 === 0 ? 0 : 128;
      for (let x = offset; x < 512; x += 256) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
  }
  return createCanvasTexture(canvas, [10, 6]);
}

function createWalkwayTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(256, 256);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#dfd8ca";
    ctx.fillRect(0, 0, 256, 256);

    let seed = 73;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 360; i++) {
      const alpha = (nextRand() * 0.045).toFixed(4);
      ctx.fillStyle = `rgba(120, 108, 92, ${alpha})`;
      ctx.fillRect(nextRand() * 256, nextRand() * 256, 4, 2);
    }

    ctx.strokeStyle = "#c2b9a8";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 256, 256);
  }
  return createCanvasTexture(canvas, [2, 8]);
}

function createEntranceSignTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(1024, 256);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1c1a17";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#b8965a";
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, 988, 220);

    ctx.fillStyle = "#b8965a";
    ctx.font = "600 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("PRIVATE COLLECTION · COURTYARD ENTRANCE", 512, 76);

    ctx.fillStyle = "#f4efe6";
    ctx.font = "600 72px Georgia, serif";
    ctx.fillText("OUR MUSEUM", 512, 158);

    ctx.fillStyle = "#d5cbb8";
    ctx.font = "500 22px Georgia, serif";
    ctx.fillText("ADMISSION BY PASSWORD · ALL CAPS", 512, 206);
  }
  return createCanvasTexture(canvas);
}

export function buildExteriorCourtyard(
  scene: THREE.Scene,
  registry: ResourceRegistry
): ExteriorBuildResult {
  const colliders: ColliderBox[] = [];
  const walls: THREE.Object3D[] = [];
  const addedObjects: THREE.Object3D[] = [];

  const trackObject = <T extends THREE.Object3D>(obj: T): T => {
    scene.add(obj);
    addedObjects.push(obj);
    return obj;
  };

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
    trackObject(mesh);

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

  // Courtyard materials
  const travertineTex = registry.trackTexture(createTravertineTexture());
  const plazaFloorMat = createMuseumMaterial(
    registry,
    0xffffff,
    0.85,
    0.02,
    travertineTex
  );
  const walkwayTex = registry.trackTexture(createWalkwayTexture());
  const walkwayMat = createMuseumMaterial(
    registry,
    0xffffff,
    0.72,
    0.04,
    walkwayTex
  );
  const stoneWallMat = createMuseumMaterial(registry, 0xc7bfb0, 0.88);
  const stoneCapMat = createMuseumMaterial(registry, 0xddd6c7, 0.78);
  const darkSlateMat = createMuseumMaterial(registry, 0x3b3833, 0.75, 0.08);
  const bronzeMat = createMuseumMaterial(registry, 0x26211c, 0.42, 0.65);
  const brassMat = createMuseumMaterial(registry, 0xa88446, 0.36, 0.6);
  const soilMat = createMuseumMaterial(registry, 0x33281e, 0.96);
  const trunkMat = createMuseumMaterial(registry, 0x4b382a, 0.92);
  const foliageDarkMat = createMuseumMaterial(registry, 0x364d36, 0.88);
  const foliageOliveMat = createMuseumMaterial(registry, 0x4b6344, 0.86);
  const lanternGlowMat = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xffe6b8),
      emissive: new THREE.Color(0xffc773),
      emissiveIntensity: 1.5,
      roughness: 0.35,
      metalness: 0.05,
    })
  );

  // Courtyard plaza floor: x in [-20, 20], z in [6, 28]
  const plazaFloor = new THREE.Mesh(
    registry.trackGeometry(new THREE.PlaneGeometry(40, 22)),
    plazaFloorMat
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(0, -0.01, 17);
  trackObject(plazaFloor);

  // Central ceremonial walkway leading to the monumental doors at x=-8, z=6..24
  addBox(4.8, 0.04, 18.0, walkwayMat, -8, 0.01, 15.1);
  addBox(0.22, 0.05, 18.0, darkSlateMat, -10.5, 0.015, 15.1);
  addBox(0.22, 0.05, 18.0, darkSlateMat, -5.5, 0.015, 15.1);

  // Low perimeter stone walls with colliders to keep visitor within plaza
  const wallH = 1.05;
  const wallT = 0.45;
  // West perimeter (x = -20)
  addBox(wallT, wallH, 22.4, stoneWallMat, -20, wallH / 2, 17, true, true);
  addBox(wallT + 0.14, 0.12, 22.5, stoneCapMat, -20, wallH + 0.06, 17);
  // East perimeter (x = 20)
  addBox(wallT, wallH, 22.4, stoneWallMat, 20, wallH / 2, 17, true, true);
  addBox(wallT + 0.14, 0.12, 22.5, stoneCapMat, 20, wallH + 0.06, 17);
  // South perimeter (z = 28)
  addBox(40.4, wallH, wallT, stoneWallMat, 0, wallH / 2, 28, true, true);
  addBox(40.5, 0.12, wallT + 0.14, stoneCapMat, 0, wallH + 0.06, 28);
  // North wing walls closing gaps between museum building (x in [-16, 16]) and plaza edges
  addBox(4.2, wallH, wallT, stoneWallMat, -18, wallH / 2, 6.15, true, true);
  addBox(4.3, 0.12, wallT + 0.14, stoneCapMat, -18, wallH + 0.06, 6.15);
  addBox(4.2, wallH, wallT, stoneWallMat, 18, wallH / 2, 6.15, true, true);
  addBox(4.3, 0.12, wallT + 0.14, stoneCapMat, 18, wallH + 0.06, 6.15);

  // Exterior museum stone facade columns flanking the entrance + pilasters along south facade
  const colShaftGeo = registry.trackGeometry(
    new THREE.CylinderGeometry(0.32, 0.36, 3.4, 16)
  );
  const entranceColPositions = [-11.5, -4.5];
  for (const cx of entranceColPositions) {
    // Plinth base
    addBox(0.95, 0.35, 0.95, stoneCapMat, cx, 0.175, 6.65, true);
    // Shaft
    const shaft = new THREE.Mesh(colShaftGeo, stoneCapMat);
    shaft.position.set(cx, 2.05, 6.65);
    trackObject(shaft);
    // Capital
    addBox(0.92, 0.24, 0.92, stoneCapMat, cx, 3.87, 6.65);
  }

  // Facade pilasters along the south exterior wall (z = 6.25)
  for (const px of [-15.6, -0.4, 7.6, 15.6]) {
    addBox(0.65, 4.2, 0.35, stoneCapMat, px, 2.1, 6.25, true);
  }

  // Portico lintel & architectural entrance sign above doors
  addBox(8.2, 0.52, 1.25, stoneCapMat, -8, 4.18, 6.65);
  addBox(8.45, 0.12, 1.38, darkSlateMat, -8, 4.48, 6.65);

  const signTex = registry.trackTexture(createEntranceSignTexture());
  const signMat = createMuseumMaterial(registry, 0xffffff, 0.55, 0.1, signTex);
  const signMesh = new THREE.Mesh(
    registry.trackGeometry(new THREE.PlaneGeometry(5.6, 1.15)),
    signMat
  );
  signMesh.position.set(-8, 4.18, 7.285);
  trackObject(signMesh);

  // Architectural planters with stylized cypress/olive trees
  const trunkGeo = registry.trackGeometry(
    new THREE.CylinderGeometry(0.09, 0.13, 1.1, 10)
  );
  const cypressLowerGeo = registry.trackGeometry(
    new THREE.ConeGeometry(0.62, 1.9, 12)
  );
  const cypressUpperGeo = registry.trackGeometry(
    new THREE.ConeGeometry(0.45, 1.6, 12)
  );
  const oliveCanopyGeo = registry.trackGeometry(
    new THREE.DodecahedronGeometry(0.72, 1)
  );

  const addPlanterTree = (
    x: number,
    z: number,
    variant: "cypress" | "olive"
  ) => {
    // Stone planter box with collider
    addBox(1.6, 0.62, 1.6, stoneWallMat, x, 0.31, z, true);
    addBox(1.72, 0.1, 1.72, stoneCapMat, x, 0.65, z);
    addBox(1.36, 0.08, 1.36, soilMat, x, 0.63, z);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 1.15, z);
    trackObject(trunk);

    if (variant === "cypress") {
      const lower = new THREE.Mesh(cypressLowerGeo, foliageDarkMat);
      lower.position.set(x, 2.25, z);
      trackObject(lower);

      const upper = new THREE.Mesh(cypressUpperGeo, foliageOliveMat);
      upper.position.set(x, 3.15, z);
      trackObject(upper);
    } else {
      const mainCanopy = new THREE.Mesh(oliveCanopyGeo, foliageOliveMat);
      mainCanopy.position.set(x, 2.05, z);
      mainCanopy.scale.set(1.15, 0.88, 1.15);
      trackObject(mainCanopy);

      const topCanopy = new THREE.Mesh(oliveCanopyGeo, foliageDarkMat);
      topCanopy.position.set(x + 0.22, 2.45, z - 0.15);
      topCanopy.scale.set(0.72, 0.65, 0.72);
      trackObject(topCanopy);
    }
  };

  addPlanterTree(-13.2, 11.5, "cypress");
  addPlanterTree(-2.8, 11.5, "cypress");
  addPlanterTree(-13.2, 20.5, "olive");
  addPlanterTree(-2.8, 20.5, "olive");
  addPlanterTree(6.5, 13.0, "olive");
  addPlanterTree(13.5, 19.5, "cypress");

  // Courtyard stone benches
  const addCourtyardBench = (
    x: number,
    z: number,
    orientation: "ns" | "ew"
  ) => {
    const w = orientation === "ns" ? 0.75 : 2.6;
    const d = orientation === "ns" ? 2.6 : 0.75;
    addBox(w, 0.12, d, stoneCapMat, x, 0.46, z, true);
    if (orientation === "ns") {
      addBox(0.55, 0.4, 0.22, darkSlateMat, x, 0.2, z - 0.95);
      addBox(0.55, 0.4, 0.22, darkSlateMat, x, 0.2, z + 0.95);
    } else {
      addBox(0.22, 0.4, 0.55, darkSlateMat, x - 0.95, 0.2, z);
      addBox(0.22, 0.4, 0.55, darkSlateMat, x + 0.95, 0.2, z);
    }
  };

  addCourtyardBench(-12.8, 16.0, "ns");
  addCourtyardBench(-3.2, 16.0, "ns");
  addCourtyardBench(9.5, 16.5, "ew");

  // Warm glowing bollard path lanterns
  const bollardCapGeo = registry.trackGeometry(
    new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12)
  );
  const bollardPositions: Array<{ x: number; z: number; hasLight: boolean }> = [
    { x: -10.8, z: 9.5, hasLight: true },
    { x: -5.2, z: 9.5, hasLight: true },
    { x: -10.8, z: 14.5, hasLight: false },
    { x: -5.2, z: 14.5, hasLight: false },
    { x: -10.8, z: 19.5, hasLight: true },
    { x: -5.2, z: 19.5, hasLight: true },
    { x: -10.8, z: 24.0, hasLight: false },
    { x: -5.2, z: 24.0, hasLight: false },
  ];

  for (const pos of bollardPositions) {
    addBox(0.26, 0.78, 0.26, bronzeMat, pos.x, 0.39, pos.z, true);
    const lanternCap = new THREE.Mesh(bollardCapGeo, lanternGlowMat);
    lanternCap.position.set(pos.x, 0.87, pos.z);
    trackObject(lanternCap);

    addBox(0.28, 0.06, 0.28, brassMat, pos.x, 0.99, pos.z);

    if (pos.hasLight) {
      const pointLight = new THREE.PointLight(0xffcf88, 6.5, 11, 1.5);
      pointLight.position.set(pos.x, 1.15, pos.z);
      trackObject(pointLight);
    }
  }

  // Portico entrance warm downlight
  const porticoLight = new THREE.PointLight(0xffe0ad, 14, 14, 1.3);
  porticoLight.position.set(-8, 3.6, 7.1);
  trackObject(porticoLight);

  const gateItem: InteractiveItem = {
    id: "museum-entrance-gate",
    kind: "gate",
    title: "Museum Entrance",
    room: "courtyard",
    center: { x: -8, y: 1.6, z: 6.2 },
    normal: { x: 0, y: 0, z: 1 },
    width: 4.5,
    height: 3.2,
    reach: 4.2,
    label: "Enter Museum",
  };

  return {
    colliders,
    walls,
    gateItem,
    dispose: () => {
      for (const obj of addedObjects) {
        scene.remove(obj);
      }
      addedObjects.length = 0;
    },
  };
}
