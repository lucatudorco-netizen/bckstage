import {
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

// Loaded only through dynamic import() from Speaker3D, so three stays out of the main bundle.

export type SpeakerPose = "idle" | "playing" | "off";

export type SpeakerScene = {
  setPose: (pose: SpeakerPose) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
};

type MountOptions = {
  pose: SpeakerPose;
  onReady: () => void;
  onFail: () => void;
};

// Proportions taken from the drawing (speaker-line.png, 578x688).
const W = 1.34;
const H = 2.2;
const D = 1.15;
const R = 0.11;
const FRONT = D / 2;
const TWEETER = { y: 0.6, outer: 0.3, inner: 0.15 };
const WOOFER = { y: -0.38, outer: 0.5, inner: 0.37 };
const BPM = 72; // a soft round pulse, not a sharp club kick
const BASE_YAW = -0.58;
const WAVE = { count: 2, period: 3.2, grow: 0.9, travel: 0.7, peak: 0.42 };
const FOV = 30;
const CAMERA_DIST = 5.0;
const MAX_DPR = 2;
const OFF_DIM = 0.35;

const ENERGY: Record<SpeakerPose, number> = { idle: 0.6, playing: 1, off: 0.25 };
const dimFor = (pose: SpeakerPose) => (pose === "off" ? OFF_DIM : 1);

// Line width in CSS px: thinner at the small sizes, ~1.4 at the big landing size.
const lineWidthFor = (cssHeight: number) => {
  const size = cssHeight / 1.19;
  const k = Math.min(Math.max((size - 96) / (160 - 96), 0), 1);
  return 0.9 + k * 0.5;
};

// Frame-rate independent version of `a += (b - a) * k` tuned for 60 fps.
const easeTo = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.pow(1 - k, dt * 60));

// Brightness is set through the colour, not opacity: short overlapping
// segments would stack their alpha and look solid white.
type Tone = { mat: LineMaterial; level: number };

type Wave = { obj: Line2; tone: Tone; offset: number };

function buildSpeaker() {
  const geometries: { dispose: () => void }[] = [];
  const tones: Tone[] = [];

  const tone = (level: number): Tone => {
    const t = { mat: new LineMaterial({ color: 0xffffff, linewidth: 1 }), level };
    tones.push(t);
    return t;
  };
  const line = (pts: Vector3[], t: Tone, closed = false) => {
    const all = closed ? [...pts, pts[0]!] : pts;
    const positions: number[] = [];
    for (const p of all) positions.push(p.x, p.y, p.z);
    const g = new LineGeometry();
    g.setPositions(positions);
    geometries.push(g);
    const l = new Line2(g, t.mat);
    l.computeLineDistances();
    return l;
  };
  const arc = (cx: number, cy: number, z: number, r: number, a0: number, a1: number, n = 96) => {
    const pts: Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      pts.push(new Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z));
    }
    return pts;
  };
  const roundRect = (z: number) => {
    const x = W / 2 - R;
    const y = H / 2 - R;
    const corners: [number, number, number][] = [
      [x, y, 0],
      [-x, y, Math.PI / 2],
      [-x, -y, Math.PI],
      [x, -y, Math.PI * 1.5],
    ];
    return corners.flatMap(([cx, cy, a]) => arc(cx, cy, z, R, a, a + Math.PI / 2, 10));
  };

  const root = new Group();
  const body = new Group();
  root.add(body);

  // Black solid that hides the lines behind it, like the drawing.
  const hw = W / 2;
  const hh = H / 2;
  const shape = new Shape();
  shape.moveTo(-hw + R, -hh);
  shape.lineTo(hw - R, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + R);
  shape.lineTo(hw, hh - R);
  shape.quadraticCurveTo(hw, hh, hw - R, hh);
  shape.lineTo(-hw + R, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - R);
  shape.lineTo(-hw, -hh + R);
  shape.quadraticCurveTo(-hw, -hh, -hw + R, -hh);
  const solidGeo = new ExtrudeGeometry(shape, { depth: D - 0.004, bevelEnabled: false, curveSegments: 10 });
  solidGeo.translate(0, 0, -D / 2 + 0.002);
  geometries.push(solidGeo);
  const solidMat = new MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  body.add(new Mesh(solidGeo, solidMat));

  const shell = tone(1);
  body.add(line(roundRect(FRONT), shell, true));
  body.add(line(roundRect(-FRONT), shell, true));
  const ex = W / 2 - R * (1 - Math.SQRT1_2);
  const ey = H / 2 - R * (1 - Math.SQRT1_2);
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ] as const) {
    body.add(line([new Vector3(sx * ex, sy * ey, FRONT), new Vector3(sx * ex, sy * ey, -FRONT)], shell));
  }

  const z = FRONT + 0.002;
  // Tweeter: two rings.
  body.add(line(arc(0, TWEETER.y, z, TWEETER.outer, 0, Math.PI * 2), shell));
  const tweeter = line(arc(0, 0, 0, TWEETER.inner, 0, Math.PI * 2), shell);
  tweeter.position.set(0, TWEETER.y, z);
  body.add(tweeter);

  // Woofer: outer ring with the gap on the right, inner cone that pumps.
  body.add(line(arc(0, WOOFER.y, z, WOOFER.outer, 0.48, Math.PI * 2 - 0.02), shell));
  body.add(line(arc(0, WOOFER.y, z, WOOFER.outer, -0.02, 0.3, 20), shell));
  const cone = line(arc(0, 0, 0, WOOFER.inner, 0, Math.PI * 2), shell);
  cone.position.set(0, WOOFER.y, z);
  body.add(cone);

  // Sound waves: rings that leave the woofer and fade.
  const waves: Wave[] = [];
  for (let i = 0; i < WAVE.count; i++) {
    const t = tone(0);
    const obj = line(arc(0, 0, 0, WOOFER.outer, 0, Math.PI * 2), t);
    obj.position.set(0, WOOFER.y, z);
    obj.visible = false;
    body.add(obj);
    waves.push({ obj, tone: t, offset: i / WAVE.count });
  }

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const t of tones) t.mat.dispose();
    solidMat.dispose();
  };

  return { root, cone, tweeter, waves, tones, dispose };
}

/** Creates its own canvas inside `host`. Throws if WebGL is unavailable. */
export function mountSpeaker(host: HTMLElement, { pose: initialPose, onReady, onFail }: MountOptions): SpeakerScene {
  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  host.appendChild(canvas);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (error) {
    canvas.remove();
    throw error;
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.set(0, 0.05, CAMERA_DIST);
  camera.lookAt(0, -0.02, 0);
  const speaker = buildSpeaker();
  scene.add(speaker.root);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const lw = lineWidthFor(h);
    for (const t of speaker.tones) {
      t.mat.resolution.set(w * dpr, h * dpr);
      t.mat.linewidth = lw * dpr;
    }
    if (!running) draw(performance.now(), 0);
  };

  let pose = initialPose;
  let dim = dimFor(pose);
  let energy = ENERGY[pose];
  let running = false;
  let raf = 0;
  let last = 0;
  let readySent = false;

  function draw(now: number, dt: number) {
    const t = now / 1000;
    dim = easeTo(dim, dimFor(pose), 0.08, dt);
    energy = easeTo(energy, ENERGY[pose], 0.05, dt);
    const playing = pose === "playing";

    const sway = Math.sin(t * 0.35) * 0.08 * energy;
    const beatT = ((t * BPM) / 60) % 1;
    const kick = playing ? Math.pow(0.5 + 0.5 * Math.cos(beatT * Math.PI * 2), 3) : 0;

    const { root, cone, tweeter, waves, tones } = speaker;
    root.rotation.y = BASE_YAW + sway;
    root.rotation.x = Math.sin(t * 0.5) * 0.025;
    root.position.y = Math.sin(t * 0.8) * 0.035 * energy - kick * 0.01;

    cone.position.z = FRONT + 0.003 + kick * 0.06;
    cone.scale.setScalar(1 + kick * 0.022);
    tweeter.position.z = FRONT + 0.003 + kick * 0.012;

    for (const w of waves) {
      const p = (t / WAVE.period + w.offset) % 1;
      const target = playing ? WAVE.peak * Math.pow(1 - p, 1.6) : 0;
      w.tone.level = playing ? target : easeTo(w.tone.level, 0, 0.15, dt);
      w.obj.visible = w.tone.level > 0.01;
      w.obj.scale.setScalar(1 + p * WAVE.grow);
      w.obj.position.z = FRONT + 0.002 + p * WAVE.travel;
    }

    // The page is black, so dimming is a lerp toward black.
    for (const tone of tones) {
      const x = tone.level * dim;
      tone.mat.color.setRGB(x, x, x, SRGBColorSpace);
    }
    renderer.render(scene, camera);

    if (!readySent) {
      readySent = true;
      onReady();
    }
  }

  const frame = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    draw(now, dt);
    raf = requestAnimationFrame(frame);
  };

  const setRunning = (next: boolean) => {
    if (next === running) return;
    running = next;
    if (running) {
      last = 0;
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
    }
  };

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    setRunning(false);
    onFail();
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    setPose: (next) => {
      pose = next;
    },
    setRunning,
    dispose: () => {
      setRunning(false);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      speaker.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
