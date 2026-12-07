export type FaceDirection = "+z" | "-z" | "+x" | "-x";

export type RoomId =
  | "courtyard"
  | "main-hall"
  | "east-wing"
  | "words-sanctuary"
  | "screening-room";

export type LightingMood = "warm" | "noir" | "golden";

export type ExhibitKind = "photo" | "words" | "placard" | "film" | "gate";

export interface GateValidationResult {
  valid: boolean;
  reason?: "empty" | "not_uppercase" | "wrong_name";
  message?: string;
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  subtitle: string;
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  waypoint: {
    x: number;
    z: number;
    yaw: number;
  };
  center: [number, number];
}

export interface FrameConfig {
  id: string;
  slotNumber: number;
  room: RoomId;
  title: string;
  face: FaceDirection;
  cx: number;
  cz: number;
  width: number;
  height: number;
}

export interface PhotoManifestEntry {
  slotId: string;
  slotNumber: number;
  title: string;
  room: RoomId;
  url: string | null;
  extension: string | null;
  source: "disk" | "procedural";
}

export interface PhotoSlotState {
  slotId: string;
  slotNumber: number;
  title: string;
  room: RoomId;
  activeUrl: string | null;
  source: "disk" | "custom" | "procedural";
  fileName?: string;
  caption?: string;
}

export interface WordsContent {
  eyebrow: string;
  title: string;
  message: string;
  signature: string;
}

export interface ColliderBox {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

export interface InteractiveItem {
  id: string;
  kind: ExhibitKind;
  slotNumber?: number;
  title: string;
  room: RoomId;
  center: Vec3Tuple;
  normal: Vec3Tuple;
  width: number;
  height: number;
  reach: number;
  label: string;
}

export interface PlayerTelemetry {
  x: number;
  z: number;
  yaw: number;
  room: RoomId;
}

export interface FilmState {
  hasCustomVideo: boolean;
  fileName: string | null;
  isPlaying: boolean;
  isMuted: boolean;
}
