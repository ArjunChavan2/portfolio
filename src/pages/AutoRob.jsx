// Course portfolio for AutoRob (EECS 367): Projects 1 to 4 and 6.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { projects } from '../data/projects';
import { applyMeta, PAGES } from '../seo';
import { asset } from '../site';
// The demo frame styles are shared with the project pages.
import '../styles/project-detail.css';
import '../styles/autorob.css';

const media = (name) => asset(`media/autorob/${name}`);
const repo = (name) => `https://github.com/ArjunChavan2/${name}`;

const DEMOS = {
  astar: lazy(() => import('../demos/AStarDemo')),
  pendularm: lazy(() => import('../demos/PendularmDemo')),
  fk: lazy(() => import('../demos/FkDemo')),
  ik: lazy(() => import('../demos/IkDemo')),
};

// Loads a demo only once its section is close, so four of them don't all start at once.
function LazyDemo({ name }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '400px' });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  const Demo = DEMOS[name];
  const loading = <div className="demo-loading">Loading demo…</div>;
  return (
    <div className="ar-demo" ref={ref}>
      <h3>Try it in the browser</h3>
      {near ? <Suspense fallback={loading}><Demo /></Suspense> : loading}
    </div>
  );
}

// Looked up by title so the case study links follow the slugs in slugs.json.
const caseStudy = (title) => `/projects/${projects.find((p) => p.title === title).slug}`;

const PROJECTS = [
  {
    id: 'project-1', verb: 'Plan',
    title: 'Project 1: A* path planning',
    href: repo('A-Star-Path-Planning'),
    demo: 'astar',
    study: caseStudy('A* Path Planning and MBot Navigation'),
    facts: '4-connected A* · binary min-heap · MBot Omni',
    text: [
      'I built a ROS-style runtime in Python (standard library only) with topics and services over a rosbridge-style TCP and JSON gateway. On top of it run a binary min-heap written from scratch and an A* planner over 2D occupancy grids.',
      'To drive a real MBot Omni, the runtime talks to the MBot Bridge websocket: it reads the SLAM map and pose, plans with the same A*, and sends the path to the robot\'s onboard controller. Unknown cells count as obstacles, so the planner never routes through unseen space.',
    ],
    video: 'p1-mbot',
    label: 'Real robot · MBot Omni',
    caption: 'My Project 1 navigation system driving an MBot Omni through a maze, with the planned path on the laptop.',
  },
  {
    id: 'project-2', verb: 'Simulate',
    title: 'Project 2: Pendularm',
    href: repo('Pendularm'),
    demo: 'pendularm',
    facts: '2 and 3 links · 4 integrators · PID',
    text: [
      'A real-time physics simulator for a planar arm with 2 or 3 links. I implemented the arm dynamics, four numerical integrators (Euler, midpoint, Verlet and RK4), a PID controller for each joint, and closed-form inverse kinematics to move the end effector to a clicked target.',
    ],
    spec: [
      ['Arm', '2 or 3 links, uniform rods'],
      ['Timestep', '2 ms'],
      ['Integrators', 'Euler · midpoint · Verlet · RK4'],
      ['PID gains, kp', '600 / 400 / 200 per joint'],
      ['Integral limit', '10'],
      ['Physics loop', 'paced to wall time'],
    ],
  },
  {
    id: 'project-3', verb: 'Pose',
    title: 'Project 3: Forward kinematics',
    href: repo('Forward-Kinematics'),
    demo: 'fk',
    study: caseStudy('Forward and Inverse Kinematics for URDF Robots'),
    facts: 'URDF parser · /tf every 0.1 s · RX200',
    text: [
      'A URDF parser and forward kinematics solver that place every link of a robot from its joint angles. Nodes publish the transforms over the same gateway, and a state machine steps through saved choreographies.',
      'I ran a choreography on a real RX200 arm from a browser control panel that draws the arm with forward kinematics.',
    ],
    video: 'p3-rx200',
    label: 'Real robot · RX200 arm',
    caption: 'The RX200 arm performing a wave choreography sent from my Project 3 runtime.',
  },
  {
    id: 'project-4', verb: 'Solve',
    title: 'Project 4: Inverse kinematics',
    href: repo('Inverse-Kinematics'),
    demo: 'ik',
    facts: 'Jacobian transpose · damped pseudoinverse',
    text: [
      'Iterative inverse kinematics for URDF robots: a geometric Jacobian, then steps by either the Jacobian transpose or a damped pseudoinverse until the end effector reaches the target.',
    ],
    spec: [
      ['Robot model', 'any URDF, via the Project 3 parser'],
      ['Jacobian', 'geometric, checked against finite differences'],
      ['Step methods', 'Jacobian transpose · damped pseudoinverse'],
      ['Stops when', 'within tolerance, or out of iterations'],
      ['Joint limits', 'clamped in the full solve'],
      ['Known limit', 'tested on planar arms only'],
    ],
  },
  {
    id: 'project-6', verb: 'Replan',
    title: 'Project 6: Navigation that replans',
    href: repo('advanced-path-planning'),
    facts: 'behavior tree · lidar check · replan and recover',
    text: [
      'Project 1 sent the robot one path and hoped the room stayed the same. For Project 6 the runtime drives the MBot Omni itself with a behavior tree that it ticks every half second: is the robot at the goal, is the path still clear on a freshly read SLAM map, is the robot still moving, then follow the next waypoint.',
      'A lidar check stops the robot for obstacles the map does not show. It marks the spot as blocked, plans a new route around it and keeps going. If the robot stops making progress, it backs up and replans, and after three failed recoveries it gives up and says why.',
    ],
    video: 'p6-mbot',
    label: 'Real robot · MBot Omni',
    caption: 'A box is placed in the path after the map was made. The MBot Omni stops, plans a new route on the laptop map and drives around it.',
    pitch: {
      video: 'p6-pitch',
      title: 'The pitch',
      caption: 'A 70 second pitch: the problem, the plan for indoor delivery robots, and how I would measure the return. The hospital and lab use is a plan; today it is a class prototype.',
    },
  },
];

export default function AutoRob() {
  useEffect(() => { applyMeta(PAGES.autorob); }, []);
  return (
    <article className="page-project page-autorob">
      <header className="container">
      <div className="ar-intro">
        <div>
          <h1>AutoRob portfolio</h1>
          <p className="ar-lede">
            My work on Projects 1 through 4 and Project 6 of AutoRob (EECS 367) at the University of Michigan.
          </p>
        </div>
        <div className="ar-side">
          <nav aria-label="Projects">
            <ol className="ar-index">
              {PROJECTS.map((p) => (
                <li key={p.id}>
                  <a href={`#${p.id}`}><span>{p.id.slice(-1).padStart(2, '0')}</span>{p.verb}</a>
                </li>
              ))}
            </ol>
          </nav>
          <dl className="ar-metrics">
            <div><dt>A* vs Dijkstra node expansions on the demo maze</dt><dd>191 vs 322</dd></div>
            <div><dt>transform publish interval (Project 3)</dt><dd>0.1 s</dd></div>
            <div><dt>real robots: MBot Omni and RX200 arm</dt><dd>2</dd></div>
          </dl>
        </div>
      </div>
      </header>
      <div className="container">
      {PROJECTS.map((p) => (
        <section key={p.title} id={p.id} className="ar-project" aria-label={p.title}>
          <div>
            <h2>{p.title}</h2>
            <p className="ar-facts">{p.facts}</p>
            {p.text.map((t) => <p key={t}>{t}</p>)}
            <p className="ar-links">
              {p.study && <Link viewTransition className="text-link" to={p.study}>Case study →</Link>}
              <a className="text-link" href={p.href} target="_blank" rel="noreferrer">Source on GitHub →</a>
            </p>
          </div>
          {/* Every project gets the same evidence stage: a real robot video, or its spec from the code. */}
          {p.video ? (
            <figure className="ar-stage">
              <video controls preload="metadata" playsInline poster={media(`${p.video}.jpg`)} aria-label={p.caption}>
                <source src={media(`${p.video}.mp4`)} type="video/mp4" />
              </video>
              <figcaption><span className="ar-label">{p.label}</span>{p.caption}</figcaption>
            </figure>
          ) : (
            <div className="ar-stage ar-stage-spec">
              <span className="ar-label">Spec · from the code</span>
              <dl>
                {p.spec.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            </div>
          )}
          {p.demo && <LazyDemo name={p.demo} />}
          {p.pitch && (
            <figure className="ar-pitch">
              <h3>{p.pitch.title}</h3>
              <video controls preload="metadata" playsInline poster={media(`${p.pitch.video}.jpg`)} aria-label={p.pitch.caption}>
                <source src={media(`${p.pitch.video}.mp4`)} type="video/mp4" />
              </video>
              <figcaption>{p.pitch.caption}</figcaption>
            </figure>
          )}
        </section>
      ))}
      </div>
    </article>
  );
}
