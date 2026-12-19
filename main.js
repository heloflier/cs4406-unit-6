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
  if (e.code !== "KeyA") return;
  aa.on = !aa.on;
  buildRenderer(aa.on);
});

hudLines.push(() => {
  const gl = renderer.getContext();
  return "A: antialiasing " + (aa.on ? "ON" : "OFF") + " (" + gl.getParameter(gl.SAMPLES) + " samples)";
});

// ---------- 7. Resize and loop ----------
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
  updateHud();
}
animate();