import type { ColliderBox, InteractiveItem, Vec3Tuple } from "@/types/museum";

/**
 * Resolves circle-vs-AABB collisions for the visitor avatar in the XZ plane.
 * Mutates `position.x` and `position.z` in place for zero per-frame allocations.
 */
export function resolvePlayerCollision(
  position: { x: number; z: number },
  radius: number,
  colliders: readonly ColliderBox[]
): void {
  for (const box of colliders) {
    const nearestX = Math.max(box.minX, Math.min(position.x, box.maxX));
    const nearestZ = Math.max(box.minZ, Math.min(position.z, box.maxZ));
    const dx = position.x - nearestX;
    const dz = position.z - nearestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        position.x = nearestX + (dx / dist) * radius;
        position.z = nearestZ + (dz / dist) * radius;
      } else {
        position.x += radius;
      }
    }
  }
}

/**
 * Finds the nearest interactive exhibit whose front normal faces the player
 * and is within that exhibit's interaction reach.
 */
export function findNearestInteractiveItem(
  playerPos: { x: number; z: number },
  items: readonly InteractiveItem[]
): InteractiveItem | null {
  let bestDistance = Number.POSITIVE_INFINITY;
  let closest: InteractiveItem | null = null;

  for (const item of items) {
    const dx = playerPos.x - item.center.x;
    const dz = playerPos.z - item.center.z;
    const distance = Math.hypot(dx, dz);

    if (
      distance < item.reach &&
      dx * item.normal.x + dz * item.normal.z > 0 &&
      distance < bestDistance
    ) {
      bestDistance = distance;
      closest = item;
    }
  }

  return closest;
}

/**
 * Computes the ideal camera viewpoint directly facing an exhibit so that
 * it fills roughly 80% of the limiting viewport dimension.
 */
export function computeInspectCameraPosition(
  target: Pick<InteractiveItem, "center" | "normal" | "width" | "height">,
  fovDegrees: number,
  aspect: number
): Vec3Tuple {
  const halfFovTan = Math.tan((fovDegrees * Math.PI) / 360);
  const safeAspect = Math.max(aspect, 0.25);
  const distance = Math.max(
    target.height / (2 * halfFovTan * 0.8),
    target.width / (2 * halfFovTan * safeAspect * 0.8),
    0.6
  );

  return {
    x: target.center.x + target.normal.x * distance,
    y: target.center.y + target.normal.y * distance,
    z: target.center.z + target.normal.z * distance,
  };
}

/**
 * Computes shortest signed angle interpolation delta between two angles in radians.
 */
export function shortestAngleDelta(targetAngle: number, currentAngle: number): number {
  const diff = targetAngle - currentAngle;
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

/**
 * Computes fit scale so an image with dimensions (imgW, imgH) fits inside (boxW, boxH)
 * without distortion.
 */
export function computeAspectFitScale(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number
): { width: number; height: number } {
  if (imageWidth <= 0 || imageHeight <= 0) {
    return { width: frameWidth, height: frameHeight };
  }
  const scale = Math.min(frameWidth / imageWidth, frameHeight / imageHeight);
  return {
    width: imageWidth * scale,
    height: imageHeight * scale,
  };
}
