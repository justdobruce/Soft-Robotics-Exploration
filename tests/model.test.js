import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { forward, inverse, radians } from '../projects/01-kinematics/model.js';
const cases = JSON.parse(readFileSync(new URL('../projects/01-kinematics/cases.json', import.meta.url)));
const tolerance = 1e-8;

for (const item of cases.forward) {
  test('FK · ' + item.name, () => {
    const { tip, determinant } = forward(...item.angle.map(radians), ...item.length);
    assert.ok(Math.hypot(tip[0]-item.point[0], tip[1]-item.point[1]) < tolerance);
    assert.ok(Math.abs(determinant-item.det) < tolerance);
  });
}

for (const item of cases.inverse) {
  test('IK · ' + item.name, () => {
    const result = inverse(...item.point,...item.length);
    assert.equal(result.state,item.state);
    assert.equal(result.solutions.length,item.count);
    if (item.count === 2) assert.ok(result.solutions[0][1] * result.solutions[1][1] < 0);
    for (const solution of result.solutions) {
      const {tip} = forward(...solution,...item.length);
      assert.ok(Math.hypot(tip[0]-item.point[0], tip[1]-item.point[1]) < tolerance);
    }
  });
}
