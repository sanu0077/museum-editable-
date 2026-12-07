import * as THREE from "three";
import type { MuseumLightRig } from "@/lib/museum/architecture";
import type { ResourceRegistry } from "@/lib/museum/materials";
import type { LightingMood } from "@/types/museum";

export interface GalleryAtmosphereHandle {
  update: (dt: number, elapsed: number) => void;
}

function createDustSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const center = size / 2;
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
    gradient.addColorStop(0, "rgba(255, 245, 220, 0.95)");
    gradient.addColorStop(0.35, "rgba(255, 232, 190, 0.45)");
    gradient.addColorStop(0.7, "rgba(255, 220, 170, 0.1)");
    gradient.addColorStop(1, "rgba(255, 220, 170, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createGalleryAtmosphere(
  scene: THREE.Scene,
  registry: ResourceRegistry
): GalleryAtmosphereHandle {
  const moteCount = 140;
  const positions = new Float32Array(moteCount * 3);
  const basePositions = new Float32Array(moteCount * 3);
  const phases = new Float32Array(moteCount);
  const speeds = new Float32Array(moteCount);

  for (let i = 0; i < moteCount; i++) {
    const inCourtyard = i >= moteCount / 2;
    const x = inCourtyard
      ? -18 + Math.random() * 20
      : -15.2 + Math.random() * 14.4;
    const y = 0.45 + Math.random() * 3.35;
    const z = inCourtyard
      ? 6.6 + Math.random() * 18.4
      : -7.2 + Math.random() * 12.2;

    const idx = i * 3;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;

    basePositions[idx] = x;
    basePositions[idx + 1] = y;
    basePositions[idx + 2] = z;

    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.35 + Math.random() * 0.45;
  }

  const geometry = registry.trackGeometry(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const spriteTex = registry.trackTexture(createDustSpriteTexture());
  const material = registry.trackMaterial(
    new THREE.PointsMaterial({
      size: 0.095,
      map: spriteTex,
      color: 0xfff0d4,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const posAttr = geometry.getAttribute("position") as THREE.BufferAttribute;

  return {
    update: (_dt: number, elapsed: number) => {
      for (let i = 0; i < moteCount; i++) {
        const idx = i * 3;
        const phase = phases[i];
        const speed = speeds[i];
        const t = elapsed * speed + phase;

        posAttr.array[idx] = basePositions[idx] + Math.sin(t * 0.7) * 0.22;
        posAttr.array[idx + 1] =
          basePositions[idx + 1] + Math.sin(t * 0.5 + 1.1) * 0.16;
        posAttr.array[idx + 2] =
          basePositions[idx + 2] + Math.cos(t * 0.6) * 0.22;
      }
      posAttr.needsUpdate = true;
    },
  };
}

interface MoodPreset {
  background: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  roomColor: number;
  roomIntensity: number;
  spotColor: number;
  spotIntensities: number[];
  accentColor: number;
  accentIntensity: number;
  accentStripEmissive: number;
  accentStripIntensity: number;
  coveEmissive: number;
  coveIntensity: number;
}

const MOOD_PRESETS: Record<LightingMood, MoodPreset> = {
  warm: {
    background: 0xa7a49e,
    hemiSky: 0xfff4e6,
    hemiGround: 0x3a352e,
    hemiIntensity: 0.72,
    roomColor: 0xfff0dc,
    roomIntensity: 22,
    spotColor: 0xfff0dc,
    spotIntensities: [36, 22, 28, 28, 24],
    accentColor: 0xffc88a,
    accentIntensity: 3.8,
    accentStripEmissive: 0xffb86c,
    accentStripIntensity: 1.4,
    coveEmissive: 0xffe0b5,
    coveIntensity: 0.9,
  },
  noir: {
    background: 0x16181d,
    hemiSky: 0x7a8599,
    hemiGround: 0x14151a,
    hemiIntensity: 0.26,
    roomColor: 0xd8e0ec,
    roomIntensity: 7.5,
    spotColor: 0xfff1dc,
    spotIntensities: [48, 30, 36, 36, 32],
    accentColor: 0xffa85c,
    accentIntensity: 5.5,
    accentStripEmissive: 0xff9b42,
    accentStripIntensity: 1.85,
    coveEmissive: 0x8fa8c8,
    coveIntensity: 0.45,
  },
  golden: {
    background: 0xd2ad7e,
    hemiSky: 0xffdfa8,
    hemiGround: 0x523b24,
    hemiIntensity: 0.85,
    roomColor: 0xffd9a0,
    roomIntensity: 25,
    spotColor: 0xffe2b0,
    spotIntensities: [40, 25, 32, 30, 26],
    accentColor: 0xffb766,
    accentIntensity: 4.8,
    accentStripEmissive: 0xffaa4d,
    accentStripIntensity: 1.65,
    coveEmissive: 0xffd28e,
    coveIntensity: 1.2,
  },
};

export function applyLightingMood(
  lightRig: MuseumLightRig,
  scene: THREE.Scene,
  mood: LightingMood
): void {
  const preset = MOOD_PRESETS[mood];
  scene.background = new THREE.Color(preset.background);

  lightRig.hemiLight.color.setHex(preset.hemiSky);
  lightRig.hemiLight.groundColor.setHex(preset.hemiGround);
  lightRig.hemiLight.intensity = preset.hemiIntensity;

  for (const light of lightRig.roomLights) {
    light.color.setHex(preset.roomColor);
    light.intensity = preset.roomIntensity;
  }

  lightRig.spotLights.forEach((spot, index) => {
    spot.color.setHex(preset.spotColor);
    spot.intensity = preset.spotIntensities[index] ?? preset.spotIntensities[0];
  });

  for (const accent of lightRig.accentLights) {
    accent.color.setHex(preset.accentColor);
    accent.intensity = preset.accentIntensity;
  }

  for (const strip of lightRig.accentStrips) {
    strip.emissive.setHex(preset.accentStripEmissive);
    strip.emissiveIntensity = preset.accentStripIntensity;
  }

  for (const cove of lightRig.coveStrips) {
    cove.emissive.setHex(preset.coveEmissive);
    cove.emissiveIntensity = preset.coveIntensity;
  }
}
