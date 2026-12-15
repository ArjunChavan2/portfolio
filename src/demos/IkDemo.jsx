import { useEffect, useState } from 'react';
import PlanarArm from './PlanarArm';
import { error, ikStep, LENGTHS, points } from './ik';

const TOLERANCE = 0.005;
const MAX_STEPS = 500;
const START = [0.4, 0.6, 0.6];

export default function IkDemo() {
  const [method, setMethod] = useState('pseudoinverse');
  const [run, setRun] = useState({ q: START, target: [-0.9, 1.1], steps: 0 });
  const distance = error(run.q, run.target);
  const done = distance < TOLERANCE || run.steps >= MAX_STEPS;

  useEffect(() => {
    if (done) return undefined;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = requestAnimationFrame(() => setRun((r) => {
      let { q, steps } = r;
      do { q = ikStep(q, r.target, method); steps += 1; }
      while (still && error(q, r.target) >= TOLERANCE && steps < MAX_STEPS);
      return { ...r, q, steps };
    }));
    return () => cancelAnimationFrame(frame);
  }, [run, done, method]);

  const aim = (target) => setRun((r) => ({ q: r.q, target, steps: 0 }));
  const choose = (m) => { setMethod(m); setRun((r) => ({ ...r, q: START, steps: 0 })); };

  return (
    <div className="demo">
      <div className="demo-toolbar">
        <div className="demo-opts">
        <div className="segmented" role="group" aria-label="Step method">
          {['pseudoinverse', 'transpose'].map((m) => (
            <button key={m} type="button" className={m === method ? 'active' : ''} aria-pressed={m === method} onClick={() => choose(m)}>
              Jacobian {m}
            </button>
          ))}
        </div>
        </div>
        <div className="demo-actions">
          <button type="button" className="btn btn-primary" onClick={() => aim(run.target)}>Solve again</button>
          <button type="button" className="btn btn-secondary" onClick={() => choose(method)}>Reset</button>
        </div>
      </div>
      <PlanarArm joints={points(run.q)} target={run.target} reach={LENGTHS.reduce((a, b) => a + b)} onTarget={aim} label="Three-link arm solving inverse kinematics. Click to set a target."
        readout={(
          <dl className="demo-readout" role="status">
            <div><dt>Steps</dt><dd>{run.steps}</dd></div>
            <div><dt>Error (mm)</dt><dd>{(distance * 1000).toFixed(1)}</dd></div>
            <div><dt>Status</dt><dd>{done ? (distance < TOLERANCE ? 'Reached' : 'Not reached') : 'Solving'}</dd></div>
            <div><dt>Target x, y (m)</dt><dd>{run.target.map((v) => v.toFixed(2)).join(', ')}</dd></div>
          </dl>
        )}
      />
      <p className="demo-hint">Click the canvas or use the sliders to move the target; the arm solves toward it step by step.</p>
    </div>
  );
}
