import * as THREE from "three";
import {
  FACE_NORMALS,
  FRAME_SLOTS,
  MUSEUM_CONSTANTS,
} from "@/lib/museum/config";
import { createMuseumMaterial, ResourceRegistry } from "@/lib/museum/materials";
import {
  createCanvasTexture,
  createGlowTexture,
  createOffscreenCanvas,
  createProceduralArtCanvas,
  drawAmbientFilmFrame,
  drawWordsCanvas,
} from "@/lib/museum/textures";
import type {
  FaceDirection,
  FrameConfig,
  InteractiveItem,
  PhotoManifestEntry,
  WordsContent,
} from "@/types/museum";

export interface ManagedFrame {
  config: FrameConfig;
  mesh: THREE.Mesh;
  frameBox: THREE.Mesh;
  matBoard: THREE.Mesh;
  captionPlaque: THREE.Mesh;
  captionMaterial: THREE.MeshBasicMaterial;
  captionTexture: THREE.Texture | null;
  captionText: string;
  material: THREE.MeshBasicMaterial;
  currentTexture: THREE.Texture;
  interactiveItem: InteractiveItem;
  loadToken: number;
}

export interface ExhibitsController {
  frames: ManagedFrame[];
  items: InteractiveItem[];
  setFrameImage: (slotId: string, url: string | null) => void;
  setFrameCaption: (slotId: string, caption: string) => void;
  updateWords: (words: WordsContent) => void;
  setVideoSource: (
    objectUrl: string,
    onStateChange?: (playing: boolean, muted: boolean) => void
  ) => void;
  clearVideoSource: () => void;
  toggleVideoPlay: () => boolean;
  toggleVideoMute: () => boolean;
  updateAmbientFilm: (elapsedSeconds: number) => void;
  hasCustomVideo: () => boolean;
  dispose: () => void;
}

function createWallMountGroup(
  scene: THREE.Scene,
  face: FaceDirection,
  cx: number,
  cz: number
): THREE.Group {
  const offset = MUSEUM_CONSTANTS.WALL_THICKNESS / 2 + 0.005;
  let x = cx;
  let z = cz;
  let ry = 0;

  if (face === "+z") z += offset;
  else if (face === "-z") {
    z -= offset;
    ry = Math.PI;
  } else if (face === "+x") {
    x += offset;
    ry = Math.PI / 2;
  } else {
    x -= offset;
    ry = -Math.PI / 2;
  }

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = ry;
  scene.add(group);
  return group;
}

function getNormalVector(face: FaceDirection): { x: number; y: number; z: number } {
  const [x, y, z] = FACE_NORMALS[face];
  return { x, y, z };
}

function renderImageToBoundedCanvas(
  img: HTMLImageElement,
  fallbackRatio: number
): HTMLCanvasElement {
  const rawW = img.naturalWidth || img.width || Math.round(600 * fallbackRatio);
  const rawH = img.naturalHeight || img.height || 600;
  const maxDimension = 1600;
  const scale = Math.min(1, maxDimension / Math.max(rawW, rawH));
  const targetW = Math.max(1, Math.round(rawW * scale));
  const targetH = Math.max(1, Math.round(rawH * scale));

  const canvas = createOffscreenCanvas(targetW, targetH);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, targetW, targetH);
  }
  return canvas;
}

export function buildMuseumExhibits(
  scene: THREE.Scene,
  registry: ResourceRegistry,
  initialManifest: PhotoManifestEntry[],
  initialWords: WordsContent
): ExhibitsController {
  const items: InteractiveItem[] = [];
  const frames: ManagedFrame[] = [];

  const glowTexture = registry.trackTexture(createGlowTexture());
  const frameBoxMat = createMuseumMaterial(registry, 0x0b0b0b, 0.5);
  const matBoardMat = createMuseumMaterial(registry, 0xf2f0eb, 0.9);
  const darkPanelMat = createMuseumMaterial(registry, 0x101211, 0.9);
  const screenBezelMat = createMuseumMaterial(registry, 0x070707, 0.4);

  const addWarmGlow = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    width: number,
    opacity: number,
    height?: number
  ) => {
    const glowMat = registry.trackMaterial(
      new THREE.MeshBasicMaterial({
        map: glowTexture,
        color: 0xffe2b4,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const mesh = new THREE.Mesh(
      registry.trackGeometry(new THREE.PlaneGeometry(width, height ?? width)),
      glowMat
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
  };

  const sharedPlaneGeo = registry.trackGeometry(new THREE.PlaneGeometry(1, 1));
  const sharedBoxGeo = registry.trackGeometry(new THREE.BoxGeometry(1, 1, 1));
  const manifestById = new Map(initialManifest.map((entry) => [entry.slotId, entry]));

  // Build all 13 gallery frames mapped 1:1 to slots photo-01 .. photo-13
  for (const config of FRAME_SLOTS) {
    const mount = createWallMountGroup(scene, config.face, config.cx, config.cz);
    mount.position.y = MUSEUM_CONSTANTS.FRAME_CENTER_Y;

    addWarmGlow(
      mount,
      0,
      0.8,
      0.012,
      Math.max(config.width, config.height) * 2.6,
      0.3
    );

    const frameBox = new THREE.Mesh(sharedBoxGeo, frameBoxMat);
    frameBox.scale.set(config.width + 0.22, config.height + 0.22, 0.08);
    frameBox.position.z = 0.04;
    mount.add(frameBox);

    const matBoard = new THREE.Mesh(sharedPlaneGeo, matBoardMat);
    matBoard.scale.set(config.width + 0.13, config.height + 0.13, 1);
    matBoard.position.z = 0.085;
    mount.add(matBoard);

    const fallbackCanvas = createProceduralArtCanvas(
      config.slotNumber - 1,
      config.width / config.height
    );
    const fallbackTex = registry.trackTexture(createCanvasTexture(fallbackCanvas));
    const photoMat = registry.trackMaterial(
      new THREE.MeshBasicMaterial({
        map: fallbackTex,
        toneMapped: false,
      })
    );
    const photoMesh = new THREE.Mesh(sharedPlaneGeo, photoMat);
    photoMesh.scale.set(config.width, config.height, 1);
    photoMesh.position.z = 0.09;
    mount.add(photoMesh);

    const captionMaterial = registry.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        toneMapped: false,
      })
    );
    const captionPlaque = new THREE.Mesh(sharedPlaneGeo, captionMaterial);
    captionPlaque.position.set(0, -(config.height / 2 + 0.24), 0.045);
    captionPlaque.visible = false;
    mount.add(captionPlaque);

    const interactiveItem: InteractiveItem = {
      id: config.id,
      kind: "photo",
      slotNumber: config.slotNumber,
      title: config.title,
      room: config.room,
      center: {
        x: mount.position.x,
        y: MUSEUM_CONSTANTS.FRAME_CENTER_Y,
        z: mount.position.z,
      },
      normal: getNormalVector(config.face),
      width: config.width + 0.3,
      height: config.height + 0.3,
      reach: 3.2,
      label: "View the photo",
    };

    const managed: ManagedFrame = {
      config,
      mesh: photoMesh,
      frameBox,
      matBoard,
      captionPlaque,
      captionMaterial,
      captionTexture: null,
      captionText: "",
      material: photoMat,
      currentTexture: fallbackTex,
      interactiveItem,
      loadToken: 0,
    };

    frames.push(managed);
    items.push(interactiveItem);
  }

  const renderCaptionPlaqueCanvas = (text: string): HTMLCanvasElement => {
    const canvas = createOffscreenCanvas(768, 128);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#161513";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "rgba(210, 185, 140, 0.55)";
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

      ctx.fillStyle = "#f2ece1";
      ctx.font = "500 32px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxWidth = canvas.width - 56;
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let current = "";
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      const visibleLines = lines.slice(0, 2);
      if (visibleLines.length === 1) {
        ctx.fillText(visibleLines[0], canvas.width / 2, canvas.height / 2);
      } else {
        ctx.font = "500 26px Georgia, serif";
        ctx.fillText(visibleLines[0], canvas.width / 2, canvas.height / 2 - 18);
        ctx.fillText(visibleLines[1], canvas.width / 2, canvas.height / 2 + 18);
      }
    }
    return canvas;
  };

  const setFrameCaption = (slotId: string, caption: string) => {
    const frame = frames.find((f) => f.config.id === slotId);
    if (!frame) return;

    const trimmed = caption.trim();
    frame.captionText = trimmed;

    if (!trimmed) {
      frame.captionPlaque.visible = false;
      if (frame.captionTexture) {
        registry.disposeTexture(frame.captionTexture);
        frame.captionTexture = null;
      }
      frame.captionMaterial.map = null;
      frame.captionMaterial.needsUpdate = true;
      return;
    }

    const canvas = renderCaptionPlaqueCanvas(trimmed);
    const texture = registry.trackTexture(createCanvasTexture(canvas));
    const prev = frame.captionTexture;
    frame.captionTexture = texture;
    frame.captionMaterial.map = texture;
    frame.captionMaterial.needsUpdate = true;

    const plaqueW = Math.min(2.0, Math.max(0.95, frame.mesh.scale.x * 0.85));
    const plaqueH = 0.22;
    frame.captionPlaque.scale.set(plaqueW, plaqueH, 1);
    frame.captionPlaque.position.y = -(frame.mesh.scale.y / 2 + 0.24);
    frame.captionPlaque.visible = true;

    if (prev) {
      registry.disposeTexture(prev);
    }
  };

  const applyFrameTexture = (
    frame: ManagedFrame,
    texture: THREE.Texture,
    width: number,
    height: number
  ) => {
    const previousTexture = frame.currentTexture;
    frame.material.map = texture;
    frame.material.needsUpdate = true;
    frame.currentTexture = texture;
    frame.mesh.scale.set(width, height, 1);
    frame.matBoard.scale.set(width + 0.13, height + 0.13, 1);
    frame.frameBox.scale.set(width + 0.22, height + 0.22, 0.08);
    frame.interactiveItem.width = width + 0.3;
    frame.interactiveItem.height = height + 0.3;
    frame.captionPlaque.position.y = -(height / 2 + 0.24);
    if (frame.captionText) {
      const plaqueW = Math.min(2.0, Math.max(0.95, width * 0.85));
      frame.captionPlaque.scale.set(plaqueW, 0.22, 1);
    }
    registry.disposeTexture(previousTexture);
  };

  const computeAdaptiveFrameSize = (
    imgW: number,
    imgH: number,
    baseW: number,
    baseH: number
  ): { width: number; height: number } => {
    const aspect = Math.max(0.25, Math.min(4, imgW / Math.max(1, imgH)));
    const targetArea = Math.max(0.8, baseW * baseH);
    let width = Math.sqrt(targetArea * aspect);
    let height = Math.sqrt(targetArea / aspect);

    const maxDim = Math.max(width, height);
    if (maxDim > 2.4) {
      const s = 2.4 / maxDim;
      width *= s;
      height *= s;
    }
    const minDim = Math.min(width, height);
    if (minDim < 0.85) {
      const s = Math.min(0.85 / minDim, 2.5 / Math.max(width, height));
      width *= s;
      height *= s;
    }
    return { width, height };
  };

  const setFrameImage = (slotId: string, url: string | null) => {
    const frame = frames.find((f) => f.config.id === slotId);
    if (!frame) return;

    frame.loadToken += 1;
    const token = frame.loadToken;

    if (!url) {
      const fallbackCanvas = createProceduralArtCanvas(
        frame.config.slotNumber - 1,
        frame.config.width / frame.config.height
      );
      const tex = registry.trackTexture(createCanvasTexture(fallbackCanvas));
      applyFrameTexture(frame, tex, frame.config.width, frame.config.height);
      return;
    }

    const img = new Image();
    img.onload = () => {
      if (frame.loadToken !== token) return;
      const boundedCanvas = renderImageToBoundedCanvas(
        img,
        frame.config.width / frame.config.height
      );
      const texture = registry.trackTexture(createCanvasTexture(boundedCanvas));
      const adapted = computeAdaptiveFrameSize(
        boundedCanvas.width,
        boundedCanvas.height,
        frame.config.width,
        frame.config.height
      );
      applyFrameTexture(frame, texture, adapted.width, adapted.height);
    };
    img.onerror = () => {
      // Keep current fallback art if loading fails
    };
    img.src = url;
  };

  // Load resolved initial images from server manifest
  for (const frame of frames) {
    const entry = manifestById.get(frame.config.id);
    if (entry?.url) {
      setFrameImage(frame.config.id, entry.url);
    }
  }

  // Words Wall (Room 3)
  const wordsWallCanvas = createOffscreenCanvas(1024, 528);
  const wordsWallTex = registry.trackTexture(createCanvasTexture(wordsWallCanvas));
  {
    const wallMount = createWallMountGroup(scene, "+z", -8, -26);
    wallMount.position.y = MUSEUM_CONSTANTS.WORDS_WALL_CENTER_Y;
    addWarmGlow(wallMount, 0, 0.2, 0.012, 8, 0.28, 5);

    const backing = new THREE.Mesh(
      registry.trackGeometry(new THREE.BoxGeometry(6.4, 3.4, 0.06)),
      darkPanelMat
    );
    backing.position.z = 0.03;
    wallMount.add(backing);

    const wordsPlaneMat = registry.trackMaterial(
      new THREE.MeshBasicMaterial({
        map: wordsWallTex,
        toneMapped: false,
      })
    );
    const wordsPlane = new THREE.Mesh(
      registry.trackGeometry(new THREE.PlaneGeometry(6.2, 3.2)),
      wordsPlaneMat
    );
    wordsPlane.position.z = 0.07;
    wallMount.add(wordsPlane);
  }
  items.push({
    id: "words-wall",
    kind: "words",
    title: "Words Wall",
    room: "words-sanctuary",
    center: { x: -8, y: 2.2, z: -25.8 },
    normal: { x: 0, y: 0, z: 1 },
    width: 6.5,
    height: 3.5,
    reach: 6,
    label: "Read the wall",
  });

  // Reading Placard (Room 1)
  const placardCanvas = createOffscreenCanvas(1024, 660);
  const placardTex = registry.trackTexture(createCanvasTexture(placardCanvas));
  {
    const { x: px, z: pz } = MUSEUM_CONSTANTS.PLACARD_POS;
    const placardMat = registry.trackMaterial(
      new THREE.MeshBasicMaterial({
        map: placardTex,
        toneMapped: false,
      })
    );
    const placardMesh = new THREE.Mesh(
      registry.trackGeometry(new THREE.PlaneGeometry(0.86, 0.57)),
      placardMat
    );
    placardMesh.rotation.x = -Math.PI / 2 + 0.5;
    placardMesh.position.set(px, 1.003, pz + 0.005);
    scene.add(placardMesh);

    const placardBacking = new THREE.Mesh(
      registry.trackGeometry(new THREE.BoxGeometry(0.9, 0.05, 0.6)),
      darkPanelMat
    );
    placardBacking.rotation.x = 0.5;
    placardBacking.position.set(px, 0.97, pz);
    scene.add(placardBacking);
  }
  items.push({
    id: "words-placard",
    kind: "placard",
    title: "Curator's Placard",
    room: "main-hall",
    center: {
      x: MUSEUM_CONSTANTS.PLACARD_POS.x,
      y: 1.003,
      z: MUSEUM_CONSTANTS.PLACARD_POS.z + 0.005,
    },
    normal: { x: 0, y: 0.878, z: 0.479 },
    width: 0.95,
    height: 0.64,
    reach: 2.6,
    label: "Read the placard",
  });

  const updateWords = (words: WordsContent) => {
    drawWordsCanvas(placardCanvas, words);
    drawWordsCanvas(wordsWallCanvas, words);
    placardTex.needsUpdate = true;
    wordsWallTex.needsUpdate = true;
  };
  updateWords(initialWords);

  // Cinema Film Screen (Room 4)
  const filmCanvas = createOffscreenCanvas(640, 360);
  const ambientFilmTex = registry.trackTexture(createCanvasTexture(filmCanvas));
  const screenMat = registry.trackMaterial(
    new THREE.MeshBasicMaterial({
      map: ambientFilmTex,
      toneMapped: false,
    })
  );

  {
    const filmMount = createWallMountGroup(scene, "+z", 8, -26);
    filmMount.position.y = MUSEUM_CONSTANTS.FILM_SCREEN_CENTER_Y;
    addWarmGlow(filmMount, 0, 0, 0.012, 11, 0.3, 7);

    const bezel = new THREE.Mesh(
      registry.trackGeometry(new THREE.BoxGeometry(7.6, 4.3, 0.12)),
      screenBezelMat
    );
    bezel.position.z = 0.06;
    filmMount.add(bezel);

    const screenMesh = new THREE.Mesh(
      registry.trackGeometry(new THREE.PlaneGeometry(7.2, 4.05)),
      screenMat
    );
    screenMesh.position.z = 0.13;
    filmMount.add(screenMesh);
  }

  items.push({
    id: "cinema-film",
    kind: "film",
    title: "Screening Room Film",
    room: "screening-room",
    center: { x: 8, y: 2.2, z: -25.8 },
    normal: { x: 0, y: 0, z: 1 },
    width: 7.7,
    height: 4.4,
    reach: 7,
    label: "Watch the film",
  });

  let activeVideo: HTMLVideoElement | null = null;
  let activeVideoTexture: THREE.VideoTexture | null = null;

  const disposeVideoResources = () => {
    if (activeVideo) {
      activeVideo.pause();
      activeVideo.removeAttribute("src");
      activeVideo.load();
      activeVideo = null;
    }
    if (activeVideoTexture) {
      registry.disposeTexture(activeVideoTexture);
      activeVideoTexture = null;
    }
  };

  const setVideoSource = (
    objectUrl: string,
    onStateChange?: (playing: boolean, muted: boolean) => void
  ) => {
    disposeVideoResources();

    const video = document.createElement("video");
    video.src = objectUrl;
    video.loop = true;
    video.playsInline = true;
    video.muted = true; // Start muted so autoplay never blocks silently
    activeVideo = video;

    const videoTexture = new THREE.VideoTexture(video);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    registry.trackTexture(videoTexture);
    activeVideoTexture = videoTexture;

    screenMat.map = videoTexture;
    screenMat.needsUpdate = true;

    video.onplay = () => onStateChange?.(true, video.muted);
    video.onpause = () => onStateChange?.(false, video.muted);
    video.onvolumechange = () => onStateChange?.(!video.paused, video.muted);

    video.play().catch(() => {
      onStateChange?.(false, video.muted);
    });
  };

  const clearVideoSource = () => {
    disposeVideoResources();
    screenMat.map = ambientFilmTex;
    screenMat.needsUpdate = true;
  };

  const toggleVideoPlay = (): boolean => {
    if (!activeVideo) return false;
    if (activeVideo.paused) {
      activeVideo.play().catch(() => {});
      return true;
    }
    activeVideo.pause();
    return false;
  };

  const toggleVideoMute = (): boolean => {
    if (!activeVideo) return true;
    activeVideo.muted = !activeVideo.muted;
    return activeVideo.muted;
  };

  const updateAmbientFilm = (elapsedSeconds: number) => {
    if (activeVideo) return;
    drawAmbientFilmFrame(filmCanvas, elapsedSeconds);
    ambientFilmTex.needsUpdate = true;
  };

  return {
    frames,
    items,
    setFrameImage,
    setFrameCaption,
    updateWords,
    setVideoSource,
    clearVideoSource,
    toggleVideoPlay,
    toggleVideoMute,
    updateAmbientFilm,
    hasCustomVideo: () => activeVideo !== null,
    dispose: () => {
      disposeVideoResources();
      for (const frame of frames) {
        frame.loadToken += 1;
      }
    },
  };
}
