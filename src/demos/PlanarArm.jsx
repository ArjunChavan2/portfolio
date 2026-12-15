import { useEffect, useRef } from 'react';

const SIZE = 480;

// The canvas both planar demos draw on. Click to set a target; the sliders do the same from a keyboard.
export default function PlanarArm({ joints, target, reach, onTarget, label, readout }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const css = getComputedStyle(canvas);
    const v = (name) => css.getPropertyValue(name).trim();
    const ctx = canvas.getContext('2d');
    // Backing store at device pixels; drawing stays in SIZE units.
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scale = SIZE / 2 / (reach * 1.15);
    const at = ([x, y]) => [SIZE / 2 + x * scale, SIZE / 2 - y * scale];

    ctx.fillStyle = v('--demo-bg');
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = v('--demo-grid');
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, reach * scale, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = v('--text');
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    joints.forEach((p) => ctx.lineTo(...at(p)));
    ctx.stroke();
    ctx.fillStyle = v('--text');
    joints.forEach((p) => { ctx.beginPath(); ctx.arc(...at(p), 7, 0, 2 * Math.PI); ctx.fill(); });

    const [tx, ty] = at(target);
    ctx.strokeStyle = v('--demo-path');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tx, ty, 10, 0, 2 * Math.PI);
    ctx.moveTo(tx - 16, ty); ctx.lineTo(tx + 16, ty);
    ctx.moveTo(tx, ty - 16); ctx.lineTo(tx, ty + 16);
    ctx.stroke();
  }, [joints, target, reach]);

  const click = (e) => {
    const r = ref.current.getBoundingClientRect();
    const span = 2 * reach * 1.15;
    onTarget([((e.clientX - r.left) / r.width - 0.5) * span, (0.5 - (e.clientY - r.top) / r.height) * span]);
  };

  return (
    <div className="demo-split">
      <div className="demo-canvas">
        <canvas ref={ref} onClick={click} aria-label={label} style={{ width: '100%', aspectRatio: '1' }} />
      </div>
      <div className="demo-rail">
        {readout}
        <div className="demo-controls" style={{ marginTop: 16 }}>
        {['x', 'y'].map((axis, i) => (
          <label key={axis}>
            Target {axis}
            <input
              type="range" min={-reach} max={reach} step={0.05} value={target[i]}
              onChange={(e) => onTarget(target.map((t, j) => (j === i ? Number(e.target.value) : t)))}
            />
          </label>
        ))}
        </div>
      </div>
    </div>
  );
}
