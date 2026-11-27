/**
 * Coordinate conventions used by the map:
 * - Input RA and Dec are ICRS degrees. RA increases eastward from +X.
 * - World axes are +X at RA 0°, +Y at Dec +90°, and +Z at RA 90°.
 * - Camera space is right-handed: +X right, +Y up, and -Z forward.
 * - `cameraOrientation` rotates world directions into camera space.
 */

export interface Vector3 { x: number; y: number; z: number }
export interface Quaternion { x: number; y: number; z: number; w: number }
export interface Projection { x: number; y: number; scale: number }

const DEGREES_TO_RADIANS = Math.PI / 180
const EPSILON = 1e-6
export const MIN_FIELD_OF_VIEW = 15
export const MAX_FIELD_OF_VIEW = 110

export const identityQuaternion = (): Quaternion => ({ x: 0, y: 0, z: 0, w: 1 })

export function raDecToVector(raDegrees: number, decDegrees: number): Vector3 {
  const ra = raDegrees * DEGREES_TO_RADIANS
  const dec = Math.max(-90, Math.min(90, decDegrees)) * DEGREES_TO_RADIANS
  const cosDec = Math.cos(dec)
  return { x: cosDec * Math.cos(ra), y: Math.sin(dec), z: cosDec * Math.sin(ra) }
}

/** Converts ecliptic longitude on the ecliptic plane to the ICRS-equatorial axes used by the map. */
export function eclipticLongitudeToVector(longitudeDegrees: number): Vector3 {
  const longitude = longitudeDegrees * DEGREES_TO_RADIANS
  const obliquity = 23.43928 * DEGREES_TO_RADIANS
  return {
    x: Math.cos(longitude),
    y: Math.sin(longitude) * Math.sin(obliquity),
    z: Math.sin(longitude) * Math.cos(obliquity),
  }
}

export function normalizeQuaternion(quaternion: Quaternion): Quaternion {
  const length = Math.hypot(quaternion.x, quaternion.y, quaternion.z, quaternion.w)
  if (length < EPSILON) return identityQuaternion()
  return { x: quaternion.x / length, y: quaternion.y / length, z: quaternion.z / length, w: quaternion.w / length }
}

export function multiplyQuaternions(left: Quaternion, right: Quaternion): Quaternion {
  return normalizeQuaternion({
    x: left.w * right.x + left.x * right.w + left.y * right.z - left.z * right.y,
    y: left.w * right.y - left.x * right.z + left.y * right.w + left.z * right.x,
    z: left.w * right.z + left.x * right.y - left.y * right.x + left.z * right.w,
    w: left.w * right.w - left.x * right.x - left.y * right.y - left.z * right.z,
  })
}

export function quaternionFromAxisAngle(axis: Vector3, angleRadians: number): Quaternion {
  const axisLength = Math.hypot(axis.x, axis.y, axis.z)
  if (axisLength < EPSILON) return identityQuaternion()
  const halfAngle = angleRadians / 2
  const scale = Math.sin(halfAngle) / axisLength
  return { x: axis.x * scale, y: axis.y * scale, z: axis.z * scale, w: Math.cos(halfAngle) }
}

/** Returns the shortest rotation that takes one normalized direction to another. */
export function quaternionFromUnitVectors(from: Vector3, to: Vector3): Quaternion {
  const dot = from.x * to.x + from.y * to.y + from.z * to.z
  if (dot < -1 + EPSILON) return quaternionFromAxisAngle({ x: 1, y: 0, z: 0 }, Math.PI)
  const axis = {
    x: from.y * to.z - from.z * to.y,
    y: from.z * to.x - from.x * to.z,
    z: from.x * to.y - from.y * to.x,
  }
  return normalizeQuaternion({ x: axis.x, y: axis.y, z: axis.z, w: 1 + dot })
}

export function rotateVector(vector: Vector3, rotation: Quaternion): Vector3 {
  const q = normalizeQuaternion(rotation)
  const tx = 2 * (q.y * vector.z - q.z * vector.y)
  const ty = 2 * (q.z * vector.x - q.x * vector.z)
  const tz = 2 * (q.x * vector.y - q.y * vector.x)
  return {
    x: vector.x + q.w * tx + (q.y * tz - q.z * ty),
    y: vector.y + q.w * ty + (q.z * tx - q.x * tz),
    z: vector.z + q.w * tz + (q.x * ty - q.y * tx),
  }
}

/** Applies a trackball-like local yaw/pitch rotation. */
export function rotateCamera(cameraOrientation: Quaternion, yawRadians: number, pitchRadians: number): Quaternion {
  const yaw = quaternionFromAxisAngle({ x: 0, y: 1, z: 0 }, yawRadians)
  const pitch = quaternionFromAxisAngle({ x: 1, y: 0, z: 0 }, pitchRadians)
  return multiplyQuaternions(pitch, multiplyQuaternions(yaw, cameraOrientation))
}

/** Rolls the view around the camera's forward axis, perpendicular to the screen. */
export function rollCamera(cameraOrientation: Quaternion, rollRadians: number): Quaternion {
  return multiplyQuaternions(quaternionFromAxisAngle({ x: 0, y: 0, z: 1 }, rollRadians), cameraOrientation)
}

export function clampFieldOfView(fieldOfView: number): number {
  return Math.max(MIN_FIELD_OF_VIEW, Math.min(MAX_FIELD_OF_VIEW, fieldOfView))
}

/** Gnomonic projection. Directions at or behind the horizon (`z >= 0`) are invisible. */
export function projectCameraDirection(direction: Vector3, viewportWidth: number, viewportHeight: number, fieldOfViewDegrees: number): Projection | null {
  if (direction.z >= -EPSILON || viewportWidth <= 0 || viewportHeight <= 0) return null
  const fieldOfViewRadians = clampFieldOfView(fieldOfViewDegrees) * DEGREES_TO_RADIANS
  const focalLength = Math.min(viewportWidth, viewportHeight) / (2 * Math.tan(fieldOfViewRadians / 2))
  const scale = focalLength / -direction.z
  // Mirror horizontally to match conventional planetarium/chart orientation.
  const x = viewportWidth / 2 - direction.x * scale
  const y = viewportHeight / 2 - direction.y * scale
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y, scale } : null
}
