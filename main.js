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

// ---------- 2. Renderer: draws the scene into a <canvas> inside #app ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); // one canvas pixel per screen pixel, so jagged edges stay visible later
renderer.setSize(innerWidth, innerHeight);
document.getElementById("app").appendChild(renderer.domElement);

// ---------- 3. Orbit controls ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.3, 0);
controls.update();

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

// ---------- 6. Text box ----------
const hud = document.getElementById("hud");

function updateHud() {
  const info = renderer.info.render;
  hud.textContent = [
    "Virtual Laboratory",
    "Triangles: " + info.triangles + "   Draw calls: " + info.calls,
  ].join("\n");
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