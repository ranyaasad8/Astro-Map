import assert from 'node:assert/strict'
import { MAX_FIELD_OF_VIEW, MIN_FIELD_OF_VIEW, clampFieldOfView, identityQuaternion, projectCameraDirection, raDecToVector, rollCamera, rotateCamera, rotateVector } from '../src/lib/celestial.ts'

const closeTo = (actual: number, expected: number, tolerance = 1e-9) => {
  assert.ok(Math.abs(actual - expected) < tolerance, `expected ${actual} to be close to ${expected}`)
}

closeTo(raDecToVector(0, 0).x, 1)
closeTo(raDecToVector(90, 0).z, 1)
closeTo(raDecToVector(0, 90).y, 1)
closeTo(raDecToVector(360, -90).y, -1)

const turnedCamera = rotateCamera(identityQuaternion(), Math.PI / 2, 0)
const turnedForward = rotateVector({ x: 0, y: 0, z: -1 }, turnedCamera)
closeTo(turnedForward.x, -1)
closeTo(Math.hypot(turnedForward.x, turnedForward.y, turnedForward.z), 1)

const rolledForward = rotateVector({ x: 0, y: 0, z: -1 }, rollCamera(identityQuaternion(), Math.PI / 2))
closeTo(rolledForward.z, -1)

const centred = projectCameraDirection({ x: 0, y: 0, z: -1 }, 800, 600, 60)
assert.deepEqual(centred && { x: centred.x, y: centred.y }, { x: 400, y: 300 })
assert.equal(projectCameraDirection({ x: 1, y: 0, z: 0 }, 800, 600, 60), null)
assert.equal(projectCameraDirection({ x: 0, y: 0, z: 1 }, 800, 600, 60), null)
assert.equal(clampFieldOfView(-5), MIN_FIELD_OF_VIEW)
assert.equal(clampFieldOfView(200), MAX_FIELD_OF_VIEW)
console.log('Celestial math checks passed.')
