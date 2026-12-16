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