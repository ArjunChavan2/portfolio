// Port of my Project 4 IK step (jacobian.py, ik_step.py) for a planar arm, position only.
import { solve } from './pendularm.js';

export const LENGTHS = [1, 0.8, 0.5];

// Base, each joint, then the end effector.
export function points(q, lengths = LENGTHS) {
  let x = 0;
  let y = 0;
  let phi = 0;
  return [[0, 0], ...lengths.map((l, i) => {
    phi += q[i];
    x += l * Math.cos(phi);
    y += l * Math.sin(phi);
    return [x, y];
  })];
}

export function ikStep(q, target, method, stepLength = 0.5, damping = 0.05) {
  const p = points(q);
  const [ex, ey] = p[p.length - 1];
  const e = [target[0] - ex, target[1] - ey];
  // Row i is z x (p_e - p_i) for joint i.
  const rows = q.map((_, i) => [p[i][1] - ey, ex - p[i][0]]);
  let y = e;
  if (method === 'pseudoinverse') {
    const A = [0, 1].map((a) => [0, 1].map((b) => rows.reduce((s, r) => s + r[a] * r[b], a === b ? damping ** 2 : 0)));
    y = solve(A, e);
  }
  return q.map((qi, i) => qi + stepLength * (rows[i][0] * y[0] + rows[i][1] * y[1]));
}

export function error(q, target) {
  const [x, y] = points(q).at(-1);
  return Math.hypot(target[0] - x, target[1] - y);
}
