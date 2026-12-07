import * as THREE from "three";
import { buildMuseumArchitecture } from "@/lib/museum/architecture";
import {
  applyLightingMood,
  createGalleryAtmosphere,
} from "@/lib/museum/atmosphere";
import { buildVisitorAvatar, updateAvatarAnimation } from "@/lib/museum/avatar";
import {
  getRoomAtPosition,
  MUSEUM_CONSTANTS,
  ROOM_MAP,
} from "@/lib/museum/config";
import { buildMuseumExhibits, type ExhibitsController } from "@/lib/museum/exhibits";
import { buildExteriorCourtyard } from "@/lib/museum/exterior";
import { ResourceRegistry } from "@/lib/museum/materials";
import {
  computeInspectCameraPosition,
  findNearestInteractiveItem,
  resolvePlayerCollision,
  shortestAngleDelta,
} from "@/lib/museum/physics";
import type {
  InteractiveItem,
  LightingMood,
  PhotoManifestEntry,
  PlayerTelemetry,
  RoomId,
  WordsContent,
} from "@/types/museum";

export interface MuseumEngineOptions {
  container: HTMLElement;
  initialManifest: PhotoManifestEntry[];
  initialWords: WordsContent;
  onTelemetry?: (telemetry: PlayerTelemetry) => void;
  onNearestItemChange?: (item: InteractiveItem | null) => void;
  onViewingChange?: (item: InteractiveItem | null) => void;
  onFilmStateChange?: (playing: boolean, muted: boolean) => void;
  onGatePrompt?: () => void;
}

export interface MuseumEngineHandle {
  openInspect: (item?: InteractiveItem) => void;
  closeInspect: () => void;
  inspectPhotoBySlot: (slotNumber: number) => void;
  inspectExhibitById: (id: string) => void;
  teleportToRoom: (roomId: RoomId) => void;
  unlockMuseum: () => void;
  setLightingMood: (mood: LightingMood) => void;
  setFrameImage: (slotId: string, url: string | null) => void;
  setFrameCaption: (slotId: string, caption: string) => void;
  updateWords: (words: WordsContent) => void;
  setVideoSource: (objectUrl: string) => void;
  clearVideoSource: () => void;
  toggleVideoPlay: () => boolean;
  toggleVideoMute: () => boolean;
  setInputBlocked: (blocked: boolean) => void;
  setJoystickVector: (mx: number, my: number) => void;
  dispose: () => void;
}

export function createMuseumEngine(
  options: MuseumEngineOptions
): MuseumEngineHandle {
  const {
    container,
    initialManifest,
    initialWords,
    onTelemetry,
    onNearestItemChange,
    onViewingChange,
    onFilmStateChange,
    onGatePrompt,
  } = options;

  const registry = new ResourceRegistry();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa7a49e);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = "none";
  container.appendChild(renderer.domElement);

  const arch = buildMuseumArchitecture(scene, registry);
  const exterior = buildExteriorCourtyard(scene, registry);
  const atmosphere = createGalleryAtmosphere(scene, registry);
  applyLightingMood(arch.lightRig, scene, "warm");

  // Filter out the overhead doorway lintel collider (y=3.34m) so visitors can walk through once doors open
  const passableArchColliders = arch.colliders.filter(
    (c) => !(c.minX <= -10.5 && c.maxX >= -5.5 && c.minZ >= 5.2 && c.maxZ <= 6.3)
  );
  const baseColliders = [...passableArchColliders, ...exterior.colliders];
  const walls = [...arch.walls, ...exterior.walls];

  let isMuseumUnlocked = false;
  let doorOpenProgress = 0;

  const getActiveColliders = () =>
    isMuseumUnlocked ? baseColliders : [...baseColliders, ...arch.doorColliders];

  const avatar = buildVisitorAvatar(scene, registry);
  avatar.group.position.set(
    MUSEUM_CONSTANTS.SPAWN_POS.x,
    0,
    MUSEUM_CONSTANTS.SPAWN_POS.z
  );

  const exhibits: ExhibitsController = buildMuseumExhibits(
    scene,
    registry,
    initialManifest,
    initialWords
  );

  // Runtime navigation state
  const keys: Record<string, boolean> = {};
  let yaw: number = MUSEUM_CONSTANTS.SPAWN_POS.yaw;
  let pitch: number = MUSEUM_CONSTANTS.SPAWN_POS.pitch;
  let avatarAngle: number = MUSEUM_CONSTANTS.SPAWN_POS.avatarAngle;
  let stridePhase = 0;

  let joyX = 0;
  let joyY = 0;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let lookTouchId: number | null = null;
  let lastTouchX = 0;
  let lastTouchY = 0;

  let inputBlocked = false;
  let nearestItem: InteractiveItem | null = null;
  let viewingItem: InteractiveItem | null = null;
  let inspectTarget: InteractiveItem | null = null;
  let inspectBlend = 0;

  const raycaster = new THREE.Raycaster();
  const cameraTarget = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const cameraDir = new THREE.Vector3();
  const followCamPos = new THREE.Vector3();
  const inspectVec = new THREE.Vector3();
  const inspectLookVec = new THREE.Vector3();

  let animationFrameId = 0;
  let lastTime = performance.now();
  let elapsedSeconds = 0;
  let lastTelemetryEmit = 0;
  let lastReportedRoom: RoomId = getRoomAtPosition(
    MUSEUM_CONSTANTS.SPAWN_POS.x,
    MUSEUM_CONSTANTS.SPAWN_POS.z
  );

  const emitTelemetry = (force = false) => {
    if (!onTelemetry) return;
    const now = performance.now();
    const px = avatar.group.position.x;
    const pz = avatar.group.position.z;
    const currentRoom = getRoomAtPosition(px, pz);
    if (!force && currentRoom === lastReportedRoom && now - lastTelemetryEmit < 120) {
      return;
    }
    lastTelemetryEmit = now;
    lastReportedRoom = currentRoom;
    onTelemetry({ x: px, z: pz, yaw, room: currentRoom });
  };

  const openInspect = (item?: InteractiveItem) => {
    const target = item ?? nearestItem;
    if (!target) return;
    if (target.kind === "gate") {
      onGatePrompt?.();
      return;
    }
    viewingItem = target;
    inspectTarget = target;
    onViewingChange?.(target);
  };

  const closeInspect = () => {
    if (!viewingItem) return;
    viewingItem = null;
    onViewingChange?.(null);
  };

  const inspectPhotoBySlot = (slotNumber: number) => {
    if (!isMuseumUnlocked) return;
    const frame = exhibits.frames.find((f) => f.config.slotNumber === slotNumber);
    if (!frame) return;
    // Place avatar safely in front of the frame when jumping from studio/UI
    const item = frame.interactiveItem;
    const standDist = 2.0;
    const candidate = {
      x: item.center.x + item.normal.x * standDist,
      z: item.center.z + item.normal.z * standDist,
    };
    resolvePlayerCollision(
      candidate,
      MUSEUM_CONSTANTS.PLAYER_RADIUS,
      getActiveColliders()
    );
    avatar.group.position.x = candidate.x;
    avatar.group.position.z = candidate.z;
    yaw = Math.atan2(item.normal.x, item.normal.z);
    avatarAngle = yaw + Math.PI;
    openInspect(item);
    emitTelemetry(true);
  };

  const inspectExhibitById = (id: string) => {
    if (!isMuseumUnlocked) return;
    const item = exhibits.items.find((entry) => entry.id === id);
    if (!item) return;
    const standDist = item.kind === "placard" ? 1.6 : item.kind === "film" ? 4.5 : 3.6;
    const candidate = {
      x: item.center.x + item.normal.x * standDist,
      z: item.center.z + item.normal.z * standDist,
    };
    resolvePlayerCollision(
      candidate,
      MUSEUM_CONSTANTS.PLAYER_RADIUS,
      getActiveColliders()
    );
    avatar.group.position.x = candidate.x;
    avatar.group.position.z = candidate.z;
    yaw = Math.atan2(item.normal.x, item.normal.z);
    avatarAngle = yaw + Math.PI;
    openInspect(item);
    emitTelemetry(true);
  };

  const teleportToRoom = (roomId: RoomId) => {
    if (!isMuseumUnlocked && roomId !== "courtyard") return;
    const room = ROOM_MAP[roomId];
    if (!room) return;
    closeInspect();
    const pos = { x: room.waypoint.x, z: room.waypoint.z };
    resolvePlayerCollision(
      pos,
      MUSEUM_CONSTANTS.PLAYER_RADIUS,
      getActiveColliders()
    );
    avatar.group.position.x = pos.x;
    avatar.group.position.z = pos.z;
    yaw = room.waypoint.yaw;
    pitch = MUSEUM_CONSTANTS.SPAWN_POS.pitch;
    avatarAngle = Math.PI;
    emitTelemetry(true);
  };

  const unlockMuseum = () => {
    if (isMuseumUnlocked) return;
    isMuseumUnlocked = true;
    if (nearestItem?.id === exterior.gateItem.id) {
      nearestItem = null;
      onNearestItemChange?.(null);
    }
  };

  const setLightingMood = (mood: LightingMood) => {
    applyLightingMood(arch.lightRig, scene, mood);
  };

  // Input Listeners
  const onKeyDown = (event: KeyboardEvent) => {
    if (inputBlocked) {
      if (event.code === "Escape" && viewingItem) {
        closeInspect();
      }
      return;
    }

    if (
      [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
      ].includes(event.code)
    ) {
      event.preventDefault();
    }

    keys[event.code] = true;

    if (event.code === "KeyE") {
      if (viewingItem) closeInspect();
      else openInspect();
    } else if (event.code === "Escape") {
      closeInspect();
    } else if (viewingItem?.kind === "photo" && viewingItem.slotNumber) {
      if (event.code === "ArrowRight") {
        const nextSlot = viewingItem.slotNumber >= 13 ? 1 : viewingItem.slotNumber + 1;
        inspectPhotoBySlot(nextSlot);
      } else if (event.code === "ArrowLeft") {
        const prevSlot = viewingItem.slotNumber <= 1 ? 13 : viewingItem.slotNumber - 1;
        inspectPhotoBySlot(prevSlot);
      }
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    keys[event.code] = false;
  };

  const onWindowBlur = () => {
    for (const key of Object.keys(keys)) {
      keys[key] = false;
    }
    isDragging = false;
    lookTouchId = null;
  };

  const canvasEl = renderer.domElement;

  const onMouseDown = (event: MouseEvent) => {
    if (inputBlocked || viewingItem) return;
    isDragging = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
  };

  const onMouseUp = () => {
    isDragging = false;
  };

  const onMouseMove = (event: MouseEvent) => {
    if (!isDragging || inputBlocked || viewingItem) return;
    yaw -= (event.clientX - lastMouseX) * 0.005;
    pitch = Math.max(-0.1, Math.min(1, pitch + (event.clientY - lastMouseY) * 0.004));
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
  };

  const onTouchStart = (event: TouchEvent) => {
    if (inputBlocked || viewingItem) return;
    event.preventDefault();
    for (const touch of Array.from(event.changedTouches)) {
      if (touch.clientX >= window.innerWidth * 0.38 && lookTouchId === null) {
        lookTouchId = touch.identifier;
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
      }
    }
  };

  const onTouchMove = (event: TouchEvent) => {
    if (inputBlocked || viewingItem) return;
    event.preventDefault();
    for (const touch of Array.from(event.changedTouches)) {
      if (touch.identifier === lookTouchId) {
        yaw -= (touch.clientX - lastTouchX) * 0.007;
        pitch = Math.max(
          -0.1,
          Math.min(1, pitch + (touch.clientY - lastTouchY) * 0.005)
        );
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
      }
    }
  };

  const onTouchEnd = (event: TouchEvent) => {
    for (const touch of Array.from(event.changedTouches)) {
      if (touch.identifier === lookTouchId) {
        lookTouchId = null;
      }
    }
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("resize", onResize);
  canvasEl.addEventListener("mousedown", onMouseDown);
  canvasEl.addEventListener("touchstart", onTouchStart, { passive: false });
  canvasEl.addEventListener("touchmove", onTouchMove, { passive: false });
  canvasEl.addEventListener("touchend", onTouchEnd);
  canvasEl.addEventListener("touchcancel", onTouchEnd);

  const resizeObserver = new ResizeObserver(() => onResize());
  resizeObserver.observe(container);

  const tick = (now: number) => {
    animationFrameId = window.requestAnimationFrame(tick);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsedSeconds += dt;

    const pos = avatar.group.position;
    const canMove = !inputBlocked && !viewingItem;

    if (canMove) {
      if (keys.ArrowLeft) yaw += 1.8 * dt;
      if (keys.ArrowRight) yaw -= 1.8 * dt;

      const forward =
        (keys.KeyW || keys.ArrowUp ? 1 : 0) -
        (keys.KeyS || keys.ArrowDown ? 1 : 0) -
        joyY;
      const strafe = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joyX;

      const dx = -Math.sin(yaw) * forward + Math.cos(yaw) * strafe;
      const dz = -Math.cos(yaw) * forward - Math.sin(yaw) * strafe;
      const moveLen = Math.hypot(dx, dz);

      if (moveLen > 0.05) {
        const clamped = Math.min(1, moveLen);
        const step = MUSEUM_CONSTANTS.WALK_SPEED * dt;
        pos.x += (dx / moveLen) * step * clamped;
        pos.z += (dz / moveLen) * step * clamped;
        resolvePlayerCollision(
          pos,
          MUSEUM_CONSTANTS.PLAYER_RADIUS,
          getActiveColliders()
        );

        const targetAngle = Math.atan2(dx, dz);
        avatarAngle +=
          shortestAngleDelta(targetAngle, avatarAngle) * Math.min(1, dt * 10);
        stridePhase += dt * 8 * clamped;
      } else {
        stridePhase *= 0.9;
      }
    } else {
      stridePhase *= 0.9;
    }

    updateAvatarAnimation(avatar, stridePhase, avatarAngle, true);

    // Smoothly open double doors once unlocked
    if (isMuseumUnlocked && doorOpenProgress < 1) {
      doorOpenProgress = Math.min(1, doorOpenProgress + dt * 1.4);
      arch.setDoorsOpen(doorOpenProgress);
    }

    // Update proximity prompt target
    const interactiveItems = isMuseumUnlocked
      ? exhibits.items
      : [...exhibits.items, exterior.gateItem];
    const nextNearest = canMove
      ? findNearestInteractiveItem(pos, interactiveItems)
      : null;
    if (nextNearest?.id !== nearestItem?.id) {
      nearestItem = nextNearest;
      onNearestItemChange?.(nearestItem);
    }

    // Third-person camera collision raycast
    cameraTarget.set(pos.x, MUSEUM_CONSTANTS.EYE_TARGET_HEIGHT, pos.z);
    cameraDir
      .set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
      )
      .normalize();

    let camDist: number = MUSEUM_CONSTANTS.CAMERA_DISTANCE;
    raycaster.set(cameraTarget, cameraDir);
    raycaster.far = camDist;
    const hits = raycaster.intersectObjects(walls, false);
    if (hits.length > 0) {
      camDist = Math.max(
        MUSEUM_CONSTANTS.MIN_CAMERA_DISTANCE,
        hits[0].distance - 0.3
      );
    }

    followCamPos
      .copy(cameraTarget)
      .addScaledVector(cameraDir, camDist);
    followCamPos.y = Math.min(followCamPos.y, MUSEUM_CONSTANTS.WALL_HEIGHT - 0.25);

    inspectBlend += ((viewingItem ? 1 : 0) - inspectBlend) * Math.min(1, dt * 5);

    if (inspectBlend > 0.002 && inspectTarget) {
      const idealPos = computeInspectCameraPosition(
        inspectTarget,
        camera.fov,
        camera.aspect
      );
      inspectVec.set(idealPos.x, idealPos.y, idealPos.z);
      inspectLookVec.set(
        inspectTarget.center.x,
        inspectTarget.center.y,
        inspectTarget.center.z
      );
      camera.position.lerpVectors(followCamPos, inspectVec, inspectBlend);
      lookTarget.lerpVectors(cameraTarget, inspectLookVec, inspectBlend);
    } else {
      camera.position.copy(followCamPos);
      lookTarget.copy(cameraTarget);
    }

    camera.lookAt(lookTarget);
    const showAvatar = inspectBlend < 0.5;
    avatar.group.visible = showAvatar;
    avatar.shadowBlob.visible = showAvatar;

    exhibits.updateAmbientFilm(elapsedSeconds);
    atmosphere.update(dt, elapsedSeconds);
    emitTelemetry(false);
    renderer.render(scene, camera);
  };

  emitTelemetry(true);
  animationFrameId = window.requestAnimationFrame(tick);

  return {
    openInspect,
    closeInspect,
    inspectPhotoBySlot,
    inspectExhibitById,
    teleportToRoom,
    unlockMuseum,
    setLightingMood,
    setFrameImage: (slotId, url) => exhibits.setFrameImage(slotId, url),
    setFrameCaption: (slotId, caption) => exhibits.setFrameCaption(slotId, caption),
    updateWords: (words) => exhibits.updateWords(words),
    setVideoSource: (objectUrl) => exhibits.setVideoSource(objectUrl, onFilmStateChange),
    clearVideoSource: () => exhibits.clearVideoSource(),
    toggleVideoPlay: () => exhibits.toggleVideoPlay(),
    toggleVideoMute: () => exhibits.toggleVideoMute(),
    setInputBlocked: (blocked) => {
      inputBlocked = blocked;
      if (blocked) {
        onWindowBlur();
      }
    },
    setJoystickVector: (mx, my) => {
      joyX = mx;
      joyY = my;
    },
    dispose: () => {
      window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
      canvasEl.removeEventListener("mousedown", onMouseDown);
      canvasEl.removeEventListener("touchstart", onTouchStart);
      canvasEl.removeEventListener("touchmove", onTouchMove);
      canvasEl.removeEventListener("touchend", onTouchEnd);
      canvasEl.removeEventListener("touchcancel", onTouchEnd);

      exterior.dispose?.();
      exhibits.dispose();
      registry.disposeAll();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    },
  };
}
