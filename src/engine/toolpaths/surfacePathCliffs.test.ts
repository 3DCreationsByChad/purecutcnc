/**
 * Copyright 2026 Franja (Frank) Povazanj
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import assert from 'node:assert/strict'
import { refineSurfacePathAtCliffs } from './surfacePathCliffs'
import type { ToolpathPoint } from './types'

// A wall taller than the cutter radius makes the cutter-location surface jump:
// low until `wallAt`, then high. A segment no longer than one cell whose jump
// lies past its midpoint passed the half-cell sampling and was cut as one
// near-vertical line, into the wall.
const cell = 0.1
const low = -4
const high = -0.4

/** Z of the polyline at x, taking the lowest where a leg is vertical. */
function lowestZAt(path: ToolpathPoint[], x: number): number {
  let lowest = Number.POSITIVE_INFINITY
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1]
    const b = path[i]
    if (x < Math.min(a.x, b.x) - 1e-12 || x > Math.max(a.x, b.x) + 1e-12) continue
    const t = a.x === b.x ? null : (x - a.x) / (b.x - a.x)
    lowest = Math.min(lowest, t === null ? Math.min(a.z, b.z) : a.z + (b.z - a.z) * t)
  }
  return lowest
}

for (const wallAt of [0.06, 0.07, 0.085]) {
  const requiredZ = (x: number): number => (x >= wallAt ? high : low)
  const up: ToolpathPoint[] = [{ x: 0, y: 0, z: low }, { x: 0.09, y: 0, z: high }]
  for (const [name, input] of [['rising', up], ['descending', [...up].reverse()]] as const) {
    const out = refineSurfacePathAtCliffs(input, requiredZ, cell, false, true)
    for (let x = wallAt; x <= 0.09; x += 0.001) {
      assert.ok(lowestZAt(out, x) >= high - 1e-9, `${name}, wall at ${wallAt}: below the wall top at x=${x.toFixed(3)}`)
    }
    assert.deepEqual(out[0], input[0])
    assert.deepEqual(out[out.length - 1], input[1])
  }
}

const up0: ToolpathPoint[] = [{ x: 0, y: 0, z: low }, { x: 0.09, y: 0, z: high }]

// A gentle slope is left exactly as it was.
const gentle: ToolpathPoint[] = [{ x: 0, y: 0, z: 0 }, { x: 0.09, y: 0, z: 0.09 }]
assert.equal(refineSurfacePathAtCliffs(gentle, (x) => x, cell, false, true), gentle)
// Callers that do not ask for it keep their path.
assert.equal(refineSurfacePathAtCliffs(up0, () => low, cell), up0)

console.log('surfacePathCliffs: ok')
