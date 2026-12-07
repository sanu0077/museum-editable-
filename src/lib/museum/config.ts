import type {
  FaceDirection,
  FrameConfig,
  GateValidationResult,
  RoomDefinition,
  RoomId,
  WordsContent,
} from "@/types/museum";

export const MUSEUM_CONSTANTS = {
  WALL_HEIGHT: 4.2,
  WALL_THICKNESS: 0.3,
  PLAYER_RADIUS: 0.38,
  WALK_SPEED: 2.6,
  FRAME_CENTER_Y: 1.75,
  WORDS_WALL_CENTER_Y: 2.2,
  FILM_SCREEN_CENTER_Y: 2.2,
  PLACARD_POS: { x: -4.6, z: 1.2 },
  SPAWN_POS: { x: -8, z: 16, yaw: 0, pitch: 0.22, avatarAngle: Math.PI },
  CAMERA_DISTANCE: 4.2,
  MIN_CAMERA_DISTANCE: 0.9,
  EYE_TARGET_HEIGHT: 1.35,
} as const;

export const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "svg"] as const;

export const FACE_NORMALS: Record<FaceDirection, [number, number, number]> = {
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
};

export const DEFAULT_WORDS: WordsContent = {
  eyebrow: "A PERMANENT COLLECTION",
  title: "For Emily",
  message: "Hey visitor, this is a demo. Your own words will hang here.",
  signature: "Love, James",
};

export const ROOMS: RoomDefinition[] = [
  {
    id: "courtyard",
    name: "Courtyard · Entrance Plaza",
    subtitle: "Exterior Approach",
    bounds: { minX: -20, maxX: 20, minZ: 6, maxZ: 28 },
    waypoint: { x: -8, z: 16, yaw: 0 },
    center: [-8, 17],
  },
  {
    id: "main-hall",
    name: "Gallery I · Main Hall",
    subtitle: "Feature Wall & Entry",
    bounds: { minX: -16, maxX: 0, minZ: -8, maxZ: 6 },
    waypoint: { x: -8, z: 3.4, yaw: 0 },
    center: [-8, -1],
  },
  {
    id: "east-wing",
    name: "Gallery II · East Wing",
    subtitle: "Four-Wall Salon",
    bounds: { minX: 0, maxX: 16, minZ: -8, maxZ: 6 },
    waypoint: { x: 8, z: -1, yaw: 0 },
    center: [8, -1],
  },
  {
    id: "words-sanctuary",
    name: "Gallery III · Words Sanctuary",
    subtitle: "Dedicated Letter Wall",
    bounds: { minX: -16, maxX: 0, minZ: -26, maxZ: -8 },
    waypoint: { x: -8, z: -17, yaw: 0 },
    center: [-8, -17],
  },
  {
    id: "screening-room",
    name: "Gallery IV · Screening Room",
    subtitle: "Projection & Photographs",
    bounds: { minX: 0, maxX: 16, minZ: -26, maxZ: -8 },
    waypoint: { x: 8, z: -17, yaw: 0 },
    center: [8, -17],
  },
];

export const ROOM_MAP: Record<RoomId, RoomDefinition> = ROOMS.reduce(
  (acc, room) => {
    acc[room.id] = room;
    return acc;
  },
  {} as Record<RoomId, RoomDefinition>
);

export const FRAME_SLOTS: FrameConfig[] = [
  {
    id: "photo-01",
    slotNumber: 1,
    room: "main-hall",
    title: "Centerpiece Portrait",
    face: "+z",
    cx: -8,
    cz: -2,
    width: 1.7,
    height: 2.2,
  },
  {
    id: "photo-02",
    slotNumber: 2,
    room: "main-hall",
    title: "West Alcove North",
    face: "+x",
    cx: -16,
    cz: -4,
    width: 1.1,
    height: 1.4,
  },
  {
    id: "photo-03",
    slotNumber: 3,
    room: "main-hall",
    title: "West Alcove South",
    face: "+x",
    cx: -16,
    cz: 0.2,
    width: 1.4,
    height: 1.0,
  },
  {
    id: "photo-04",
    slotNumber: 4,
    room: "main-hall",
    title: "Entrance Return",
    face: "-z",
    cx: -12,
    cz: 6,
    width: 1.1,
    height: 1.4,
  },
  {
    id: "photo-05",
    slotNumber: 5,
    room: "east-wing",
    title: "East Wall North",
    face: "-x",
    cx: 16,
    cz: -4,
    width: 1.1,
    height: 1.4,
  },
  {
    id: "photo-06",
    slotNumber: 6,
    room: "east-wing",
    title: "East Wall South",
    face: "-x",
    cx: 16,
    cz: 2,
    width: 1.4,
    height: 1.0,
  },
  {
    id: "photo-07",
    slotNumber: 7,
    room: "east-wing",
    title: "Passage Divider",
    face: "+x",
    cx: 0,
    cz: -5.5,
    width: 1.1,
    height: 1.4,
  },
  {
    id: "photo-08",
    slotNumber: 8,
    room: "east-wing",
    title: "South Panorama",
    face: "-z",
    cx: 8,
    cz: 6,
    width: 2.0,
    height: 1.4,
  },
  {
    id: "photo-09",
    slotNumber: 9,
    room: "words-sanctuary",
    title: "Sanctuary South",
    face: "+x",
    cx: -16,
    cz: -12,
    width: 1.4,
    height: 1.0,
  },
  {
    id: "photo-10",
    slotNumber: 10,
    room: "words-sanctuary",
    title: "Sanctuary North",
    face: "+x",
    cx: -16,
    cz: -20,
    width: 1.1,
    height: 1.4,
  },
  {
    id: "photo-11",
    slotNumber: 11,
    room: "screening-room",
    title: "Cinema East South",
    face: "-x",
    cx: 16,
    cz: -12,
    width: 1.1,
    height: 1.4,
  },
  {
    id: "photo-12",
    slotNumber: 12,
    room: "screening-room",
    title: "Cinema East North",
    face: "-x",
    cx: 16,
    cz: -20,
    width: 1.4,
    height: 1.0,
  },
  {
    id: "photo-13",
    slotNumber: 13,
    room: "screening-room",
    title: "Cinema West Alcove",
    face: "+x",
    cx: 0,
    cz: -22,
    width: 1.1,
    height: 1.4,
  },
];

export const GALLERY_BENCHES: Array<{ x: number; z: number; room: RoomId }> = [
  { x: 8, z: -4, room: "east-wing" },
  { x: -8, z: -14, room: "words-sanctuary" },
  { x: -8, z: -20, room: "words-sanctuary" },
  { x: 8, z: -20, room: "screening-room" },
];

export const AMBIENT_FILM_SLIDES = [
  "Our story",
  "The first photo",
  "Every place we went",
  "Still going",
];

export function getRoomAtPosition(x: number, z: number): RoomId {
  for (const room of ROOMS) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return room.id;
    }
  }
  return "main-hall";
}

export function validateEntryName(name: string): GateValidationResult {
  if (name.trim().length === 0) {
    return {
      valid: false,
      reason: "empty",
      message: "Please enter the password in ALL CAPITAL LETTERS.",
    };
  }
  if (name === "FORING") {
    return { valid: true };
  }
  if (name.toUpperCase() === "FORING") {
    return {
      valid: false,
      reason: "not_uppercase",
      message: "All capital letters required — please enter the password in ALL CAPS.",
    };
  }
  return {
    valid: false,
    reason: "wrong_name",
    message: "Incorrect password. All capital letters are required.",
  };
}
