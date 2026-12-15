// Port of my Project 2 math (arm_dynamics.py, pid.py, integrators.py, kinematics.py).
// q[i] is joint i's relative angle; links are uniform rods with unit mass and length.
const GRAVITY = 9.81;
const GAINS = { kp: [600, 400, 200], ki: [400, 200, 100], kd: [100, 20, 6] };
const INTEGRAL_LIMIT = 10;
export const DT = 0.002;

const zeros = (n) => Array(n).fill(0);
const square = (n) => Array.from({ length: n }, () => zeros(n));

// Jacobian of link k's center of mass, or its derivative with respect to q[c].
function comJacobian(q, k, c = -1) {
  const J = [zeros(q.length), zeros(q.length)];
  let phi = 0;
  for (let i = 0; i <= k; i++) {
    phi += q[i];
    if (c > i) continue;
    const l = i === k ? 0.5 : 1;
    const dx = c < 0 ? -l * Math.sin(phi) : -l * Math.cos(phi);
    const dy = c < 0 ? l * Math.cos(phi) : -l * Math.sin(phi);
    for (let j = 0; j <= i; j++) { J[0][j] += dx; J[1][j] += dy; }
  }
  return J;
}

export function solve(A, b) {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let p = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[p][col])) p = r;
    [m[col], m[p]] = [m[p], m[col]];
    const lead = m[col][col];
    m[col] = m[col].map((v) => v / lead);
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r][col];
      m[r] = m[r].map((v, j) => v - f * m[col][j]);
    }
  }
  return m.map((row) => row[n]);
}

export function forwardDynamics(q, qd, tau) {
  const n = q.length;
  const M = square(n);
  const dM = Array.from({ length: n }, () => square(n));
  const G = zeros(n);
  for (let k = 0; k < n; k++) {
    const J = comJacobian(q, k);
    const dJ = q.map((_, c) => comJacobian(q, k, c));
    for (let a = 0; a < n; a++) {
      G[a] += GRAVITY * J[1][a];
      for (let b = 0; b < n; b++) {
        M[a][b] += J[0][a] * J[0][b] + J[1][a] * J[1][b] + (a <= k && b <= k ? 1 / 12 : 0);
        for (let c = 0; c < n; c++) {
          const d = dJ[c];
          dM[c][a][b] += J[0][a] * d[0][b] + d[0][a] * J[0][b] + J[1][a] * d[1][b] + d[1][a] * J[1][b];
        }
      }
    }
  }
  const rhs = q.map((_, i) => {
    let coriolis = 0;
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) coriolis += 0.5 * (dM[k][i][j] + dM[j][i][k] - dM[i][j][k]) * qd[k] * qd[j];
    }
    return tau[i] - coriolis - G[i];
  });
  return solve(M, rhs);
}

const add = (a, b, s) => a.map((v, i) => v + b[i] * s);
export const INTEGRATORS = {
  euler: (f, q, v, dt) => [add(q, v, dt), add(v, f(q, v), dt)],
  midpoint: (f, q, v, dt) => {
    const qm = add(q, v, dt / 2);
    const vm = add(v, f(q, v), dt / 2);
    return [add(q, vm, dt), add(v, f(qm, vm), dt)];
  },
  verlet: (f, q, v, dt) => {
    const a0 = f(q, v);
    const q1 = add(add(q, v, dt), a0, (dt * dt) / 2);
    const a1 = f(q1, add(v, a0, dt));
    return [q1, add(v, add(a0, a1, 1), dt / 2)];
  },
  rk4: (f, q, v, dt) => {
    const a1 = f(q, v);
    const v2 = add(v, a1, dt / 2);
    const a2 = f(add(q, v, dt / 2), v2);
    const v3 = add(v, a2, dt / 2);
    const a3 = f(add(q, v2, dt / 2), v3);
    const v4 = add(v, a3, dt);
    const a4 = f(add(q, v3, dt), v4);
    const blend = (x1, x2, x3, x4) => x1.map((x, i) => x + 2 * x2[i] + 2 * x3[i] + x4[i]);
    return [add(q, blend(v, v2, v3, v4), dt / 6), add(v, blend(a1, a2, a3, a4), dt / 6)];
  },
};

// One physics tick. The torque is computed once and held across the integrator's stages.
export function step({ q, qd, integral }, setpoint, method, pid = true, dt = DT) {
  const next = pid
    ? integral.map((s, i) => Math.max(-INTEGRAL_LIMIT, Math.min(INTEGRAL_LIMIT, s + (setpoint[i] - q[i]) * dt)))
    : integral;
  const tau = q.map((qi, i) => (pid ? GAINS.kp[i] * (setpoint[i] - qi) + GAINS.ki[i] * next[i] - GAINS.kd[i] * qd[i] : 0));
  const [q1, qd1] = INTEGRATORS[method]((x, v) => forwardDynamics(x, v, tau), q, qd, dt);
  return { q: q1, qd: qd1, integral: next };
}

// Closed-form IK for the 3-link unit arm: try last-link headings from the target's outward.
export function closedFormIk(x, y) {
  if (Math.hypot(x, y) > 3) return null;
  for (let deg = 0; deg < 360; deg += 5) {
    const phi = Math.atan2(y, x) + (deg * Math.PI) / 180;
    const wx = x - Math.cos(phi);
    const wy = y - Math.sin(phi);
    const k = (wx * wx + wy * wy - 2) / 2;
    if (Math.abs(k) > 1 + 1e-9) continue;
    const q2 = Math.acos(Math.max(-1, Math.min(1, k)));
    const q1 = Math.atan2(wy, wx) - Math.atan2(Math.sin(q2), 1 + Math.cos(q2));
    return [q1, q2, phi - q1 - q2];
  }
  return null;
}
