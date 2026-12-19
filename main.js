// ----------------------------------------------------------------------------
// Virtual Lab: depth testing, hidden surface removal, and antialiasing
// CS 4406 Unit 6 | Three.js r160 | single file for CodePen
// ----------------------------------------------------------------------------

import * as THREE from "https://esm.sh/three@0.160.0";
import { OrbitControls } from "https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js";

// ----------------------------------------------------------------------------
// Initial setup: scene, camera, renderer, controls, lights, floor, text box
// ----------------------------------------------------------------------------

// ---------- 1. Scene and camera ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9cc9ee);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
camera.position.set(4, 3, 6);

// ---------- Renderer and orbit controls ----------
// Antialiasing can only be chosen when a renderer is created, so the app
// rebuilds the renderer and its controls whenever the setting is switched.
let renderer, controls;

function buildRenderer(antialias) {
  if (renderer) {
    renderer.forceContextLoss(); // free the old WebGL context
    renderer.dispose();
    renderer.domElement.remove();
  }
  renderer = new THREE.WebGLRenderer({ antialias });
  renderer.setPixelRatio(1); // one canvas pixel per screen pixel, so jagged edges stay visible
  renderer.setSize(innerWidth, innerHeight);
  document.getElementById("app").appendChild(renderer.domElement);

  const target = controls ? controls.target.clone() : new THREE.Vector3(0, 1.3, 0);
  if (controls) controls.dispose();
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.update();
}
buildRenderer(true);

// ---------- 4. Lights ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(5, 8, 4);
scene.add(sun);

// ---------- 5. Floor ----------
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0xb9c2cc })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// ---------- Text box ----------
const hud = document.getElementById("hud");

// Each step adds its own lines to the text box with hudLines.push(...)
const hudLines = [
  () => "Virtual Laboratory",
  () => "Triangles: " + renderer.info.render.triangles + "   Draw calls: " + renderer.info.render.calls,
];

function updateHud() {
  hud.textContent = hudLines.map((line) => line()).join("\n");
}

// ----------------------------------------------------------------------------
// Laboratory bench: the surface every experiment sits on
// ----------------------------------------------------------------------------

// ---------- Bench top and legs ----------
const BENCH_TOP = 1.0; // height of the bench surface, used by the apparatus added later
const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b6b4a });

const benchTop = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 4), woodMat);
benchTop.position.y = BENCH_TOP - 0.1;
scene.add(benchTop);

for (const x of [-3.8, 3.8]) {
  for (const z of [-1.8, 1.8]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, BENCH_TOP - 0.2, 0.2), woodMat);
    leg.position.set(x, (BENCH_TOP - 0.2) / 2, z);
    scene.add(leg);
  }
}

// ----------------------------------------------------------------------------
// 2a. Overlapping objects: a glass beaker holding liquid and a steel ball
// ----------------------------------------------------------------------------

// ---------- 2a.1 Materials ----------
// Glass and liquid are transparent and do not write depth, so they never hide
// what is behind them. renderOrder draws the liquid first, then the glass.
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xdff1ff, roughness: 0.05, transparent: true, opacity: 0.22,
  side: THREE.DoubleSide, depthWrite: false,
});
const liquidMat = new THREE.MeshStandardMaterial({
  color: 0x2f7fd0, roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false,
});
const steelMat = new THREE.MeshStandardMaterial({ color: 0xaab4be, metalness: 0.5, roughness: 0.3 });

// ---------- 2a.2 Beaker, liquid and ball ----------
const BEAKER_R = 0.5;
const BEAKER_H = 1.2;
const LIQUID_H = 0.75;

const beaker = new THREE.Group();
beaker.position.set(-1.2, BENCH_TOP, 0.3);
scene.add(beaker);

const wall = new THREE.Mesh(new THREE.CylinderGeometry(BEAKER_R, BEAKER_R, BEAKER_H, 48, 1, true), glassMat);
wall.position.y = BEAKER_H / 2;
wall.renderOrder = 2;
beaker.add(wall);

const base = new THREE.Mesh(new THREE.CircleGeometry(BEAKER_R, 48), glassMat);
base.rotation.x = -Math.PI / 2;
base.position.y = 0.01;
base.renderOrder = 2;
beaker.add(base);

const rim = new THREE.Mesh(new THREE.TorusGeometry(BEAKER_R, 0.025, 8, 48), glassMat);
rim.rotation.x = Math.PI / 2;
rim.position.y = BEAKER_H;
rim.renderOrder = 2;
beaker.add(rim);

const liquid = new THREE.Mesh(
  new THREE.CylinderGeometry(BEAKER_R - 0.03, BEAKER_R - 0.03, LIQUID_H, 48),
  liquidMat
);
liquid.position.y = 0.02 + LIQUID_H / 2;
liquid.renderOrder = 1;
beaker.add(liquid);

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 48, 32), steelMat);
ball.position.y = 0.02 + 0.22; // resting on the bottom, inside the liquid
beaker.add(ball);

// ----------------------------------------------------------------------------
// Camera views: fixed viewpoints so paired screenshots line up
// ----------------------------------------------------------------------------

// ---------- Views and keys ----------
const views = {
  Digit1: { name: "overview", position: [4, 3, 6], target: [0, 1.3, 0] },
  Digit2: { name: "beaker", position: [-0.6, 1.9, 2.6], target: [-1.2, 1.55, 0.3] },
  Digit3: { name: "depth test", position: [1.6, 2.0, 4.6], target: [1.6, 1.45, 0] },
};

addEventListener("keydown", (e) => {
  const v = views[e.code];
  if (!v) return;
  camera.position.set(...v.position);
  controls.target.set(...v.target);
  controls.update();
});

hudLines.push(() => "Views: " + Object.entries(views).map(([k, v]) => k.slice(5) + " " + v.name).join("   "));

// ----------------------------------------------------------------------------
// 2b. Depth testing: three objects at different distances from the camera
// ----------------------------------------------------------------------------

// ---------- 2b.1 Front, middle and back objects ----------
const front = new THREE.Mesh(
  new THREE.BoxGeometry(0.7, 0.7, 0.7),
  new THREE.MeshStandardMaterial({ color: 0xd04a3a })
);
front.position.set(1.5, BENCH_TOP + 0.35, 1.0);

const middle = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 48, 32),
  new THREE.MeshStandardMaterial({ color: 0x3fa34d })
);
middle.position.set(2.0, BENCH_TOP + 0.42, 0.1);

const back = new THREE.Mesh(
  new THREE.CylinderGeometry(0.2, 0.4, 1.2, 48),
  new THREE.MeshStandardMaterial({ color: 0x3a6fd0 })
);
back.position.set(2.5, BENCH_TOP + 0.6, -0.8);

// Drawn nearest first: the worst order for a renderer without a depth test
front.renderOrder = 1;
middle.renderOrder = 2;
back.renderOrder = 3;

const depthObjects = [front, middle, back];
scene.add(...depthObjects);

// ---------- 2b.2 Depth test switch (key D) ----------
const state = { depthTest: true };

addEventListener("keydown", (e) => {
  if (e.code !== "KeyD") return;
  state.depthTest = !state.depthTest;
  for (const o of depthObjects) o.material.depthTest = state.depthTest;
});

hudLines.push(() => "D: depth test " + (state.depthTest ? "ON" : "OFF (draw order decides)"));

// ----------------------------------------------------------------------------
// 2c. Hidden surface removal: depth buffer view and the painter's algorithm
// ----------------------------------------------------------------------------

// ---------- 2c.1 Two boards that cross each other ----------
// Each board is in front of the other along one half of its length, so no
// single drawing order can show both correctly.
const boardA = new THREE.Mesh(
  new THREE.BoxGeometry(1.6, 0.8, 0.04),
  new THREE.MeshStandardMaterial({ color: 0xe8a33a })
);
const boardB = new THREE.Mesh(
  new THREE.BoxGeometry(0.04, 0.76, 1.6),
  new THREE.MeshStandardMaterial({ color: 0x2aa6a0 })
);
boardA.position.set(0.1, BENCH_TOP + 0.4, -0.3);
boardB.position.set(0.1, BENCH_TOP + 0.38, -0.3);
boardA.rotation.y = boardB.rotation.y = Math.PI / 4; // turn the pair so both boards are seen at an angle
scene.add(boardA, boardB);

// ---------- 2c.2 Depth buffer view (key V) ----------
const SKY = 0x9cc9ee;
const depthMat = new THREE.MeshDepthMaterial(); // each pixel shows its stored depth: near = white, far = dark
const view2c = { depthView: false, painter: false };

function setDepthView(on) {
  view2c.depthView = on;
  if (on) setPainter(false);
  scene.overrideMaterial = on ? depthMat : null;
  scene.background = new THREE.Color(on ? 0x000000 : SKY);
  camera.near = on ? 2 : 0.1; // a tighter range spreads the grays across the scene
  camera.far = on ? 10 : 100;
  camera.updateProjectionMatrix();
  // transparent glass does not write depth, so it is left out of this view
  scene.traverse((o) => {
    if (o.isMesh && o.material.transparent) o.visible = !on;
  });
}

// ---------- 2c.3 Painter's algorithm (key P) ----------
// Depth test and depth writes are switched off, and the objects are drawn
// farthest first by sorting renderOrder on the distance to the camera.
const savedMat = new Map(); // material -> its original depth settings (several meshes can share one material)
const savedOrder = new Map(); // mesh -> its original renderOrder
const tmp = new THREE.Vector3();

function setPainter(on) {
  if (on === view2c.painter) return;
  view2c.painter = on;
  if (on) {
    setDepthView(false);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      savedOrder.set(o, o.renderOrder);
      if (!savedMat.has(o.material)) {
        savedMat.set(o.material, { test: o.material.depthTest, write: o.material.depthWrite });
      }
    });
    for (const m of savedMat.keys()) m.depthWrite = false;
  } else {
    for (const [m, s] of savedMat) {
      m.depthTest = s.test;
      m.depthWrite = s.write;
    }
    for (const [o, order] of savedOrder) o.renderOrder = order;
    savedMat.clear();
    savedOrder.clear();
    for (const o of depthObjects) o.material.depthTest = state.depthTest;
  }
}

scene.onBeforeRender = () => {
  if (!view2c.painter) return;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.getWorldPosition(tmp);
    o.renderOrder = -tmp.distanceTo(camera.position); // far = small number = drawn first
    o.material.depthTest = false;
  });
};

addEventListener("keydown", (e) => {
  if (e.code === "KeyV") setDepthView(!view2c.depthView);
  if (e.code === "KeyP") setPainter(!view2c.painter);
});

hudLines.push(() => "V: depth buffer view " + (view2c.depthView ? "ON" : "OFF"));
hudLines.push(() => "P: painter's algorithm " + (view2c.painter ? "ON (no depth test)" : "OFF"));

// ----------------------------------------------------------------------------
// 3a / 3b. Antialiasing: a ring stand with thin parts, and a switch for the setting
// ----------------------------------------------------------------------------

// ---------- 3a.1 Ring stand: thin rods and a wire ring show jagged edges ----------
const standMat = new THREE.MeshStandardMaterial({ color: 0x2b323a, metalness: 0.3, roughness: 0.5 });
const ringStand = new THREE.Group();
ringStand.position.set(-2.8, BENCH_TOP, -1.0);
scene.add(ringStand);

const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.4), standMat);
standBase.position.y = 0.025;

const standRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 12), standMat);
standRod.position.y = 0.05 + 0.85;

const standArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), standMat);
standArm.rotation.z = Math.PI / 2;
standArm.position.set(0.225, 1.4, 0);

const standBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.96, 8), standMat);
standBrace.rotation.z = -0.487; // diagonal support from the rod up to the arm
standBrace.position.set(0.225, 0.975, 0);

const standRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 6, 64), standMat);
standRing.rotation.x = Math.PI / 2;
standRing.position.set(0.85, 1.4, 0);

ringStand.add(standBase, standRod, standArm, standBrace, standRing);

views.Digit4 = { name: "antialiasing", position: [-3.3, 3.0, 2.0], target: [-2.4, 2.2, -1.0] };

// ---------- 3b.1 Antialiasing switch (key A) ----------
const aa = { on: true };

addEventListener("keydown", (e) => {
  if (e.code !== "KeyA" || bench.phase) return; // locked while the benchmark run
  aa.on = !aa.on;
  buildRenderer(aa.on);
});

hudLines.push(() => {
  const gl = renderer.getContext();
  return "A: antialiasing " + (aa.on ? "ON" : "OFF") + " (" + gl.getParameter(gl.SAMPLES) + " samples)";
});

// ----------------------------------------------------------------------------
// 3c. Animated scene: a helicopter rotor, and a render-time benchmark
// ----------------------------------------------------------------------------

// ---------- 3c.1 Rotor on a simplified transmission block ----------
const rotorMat = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.4 });
const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.2, roughness: 0.5 });
const rotorStand = new THREE.Group();
rotorStand.position.set(-2.8, BENCH_TOP, 0.8);
scene.add(rotorStand);

const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.5), rotorMat);
gearbox.position.y = 0.15;

const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16), rotorMat);
mast.position.y = 0.3 + 0.25;

const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), rotorMat);
hub.position.y = 0.84;

// The rotor head spins as one group; four blades, 90 degrees apart
const rotor = new THREE.Group();
rotor.position.y = 0.88;
for (let i = 0; i < 4; i++) {
  const arm = new THREE.Group();
  arm.rotation.y = (i * Math.PI) / 2;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.015, 0.14), bladeMat);
  blade.position.x = 0.12 + 0.5;
  blade.rotation.x = 0.1; // slight blade pitch
  arm.add(blade);
  rotor.add(arm);
}
rotorStand.add(gearbox, mast, hub, rotor);

const ROTOR_SPEED = 2.0; // radians per second, independent of the frame rate
const clock = new THREE.Clock();

views.Digit5 = { name: "rotor", position: [-1.3, 3.1, 2.9], target: [-2.8, 1.2, 0.8] };

// ---------- 3c.2 Render-time benchmark (key B): AA on and off, alternating over several rounds ----------
// Plain frame time is capped by the screen refresh rate, so the benchmark times
// render() plus a one-pixel readback, which makes the CPU wait until the GPU is done.
// Each sample is a batch of renders with one wait at the end: the browser's clock
// is coarse, so timing a single 1 ms render would be mostly rounding error.
// Alternating the two settings cancels drift (GPU clock ramp-up, heat), and the
// median ignores the occasional slow batch.
const WARMUP = 20; // frames ignored after each renderer rebuild
const SAMPLES = 60; // batches recorded per setting in each round
const BATCH = 10; // renders per batch
const ROUNDS = 5;
const bench = { phase: null, frames: 0, round: 0, restore: true, times: { on: [], off: [] }, result: {} };
const pixel = new Uint8Array(4);

function median(list) {
  const sorted = [...list].sort((x, y) => x - y);
  return sorted[Math.floor(sorted.length / 2)];
}

function beginPhase(on) {
  aa.on = on;
  buildRenderer(on);
  bench.phase = on ? "on" : "off";
  bench.frames = 0;
}

function startBenchmark() {
  bench.restore = aa.on;
  bench.times = { on: [], off: [] };
  bench.result = {};
  bench.round = 0;
  camera.position.set(...views.Digit1.position); // same camera for every run
  controls.target.set(...views.Digit1.target);
  controls.update();
  beginPhase(true);
}

function timedRender() {
  const gl = renderer.getContext();
  const t0 = performance.now();
  for (let i = 0; i < BATCH; i++) renderer.render(scene, camera);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // forces the GPU to finish
  const ms = (performance.now() - t0) / BATCH;

  bench.frames++;
  if (bench.frames > WARMUP) bench.times[bench.phase].push(ms);
  if (bench.frames < WARMUP + SAMPLES) return;

  if (bench.phase === "on") return beginPhase(false);
  bench.round++;
  if (bench.round < ROUNDS) return beginPhase(true);

  bench.result = { on: median(bench.times.on), off: median(bench.times.off) };
  bench.phase = null;
  aa.on = bench.restore;
  buildRenderer(aa.on);
}

addEventListener("keydown", (e) => {
  if (e.code === "KeyB" && !bench.phase) startBenchmark();
});

hudLines.push(() => {
  const r = bench.result;
  if (bench.phase) return "Benchmark round " + (bench.round + 1) + "/" + ROUNDS + ", AA " + bench.phase.toUpperCase();
  if (r.on === undefined) return "B: run render-time benchmark";
  const extra = ((r.on / r.off - 1) * 100).toFixed(0);
  return "Median render ms/frame: AA ON " + r.on.toFixed(2) + " | AA OFF " + r.off.toFixed(2) + "\nAA cost: " + (extra > 0 ? "+" : "") + extra + "%";
});

// ---------- 7. Resize and loop ----------
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  rotor.rotation.y += ROTOR_SPEED * clock.getDelta();
  controls.update();
  if (bench.phase) timedRender();
  else renderer.render(scene, camera);
  updateHud();
}

animate();
