import "./style.css";
import * as THREE from "three";

const keys = new Set<string>();

window.addEventListener("keydown", (e) => {
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06060a);
scene.fog = new THREE.Fog(0x06060a, 8, 45);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  200,
);
camera.position.set(0, 5, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0x334466, 0x080810, 0.35);
scene.add(hemi);

const dir = new THREE.DirectionalLight(0xaaccff, 0.9);
dir.position.set(10, 18, 6);
dir.castShadow = true;
dir.shadow.mapSize.set(1024, 1024);
dir.shadow.camera.near = 0.5;
dir.shadow.camera.far = 60;
dir.shadow.camera.left = -25;
dir.shadow.camera.right = 25;
dir.shadow.camera.top = 25;
dir.shadow.camera.bottom = -25;
scene.add(dir);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 120, 1, 1),
  new THREE.MeshStandardMaterial({
    color: 0x15151c,
    roughness: 0.85,
    metalness: 0.15,
  }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(120, 60, 0x2a2a3a, 0x14141c);
grid.position.y = 0.02;
scene.add(grid);

const car = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.BoxGeometry(1.2, 0.45, 2.4),
  new THREE.MeshStandardMaterial({
    color: 0x1a1a22,
    roughness: 0.4,
    metalness: 0.6,
    emissive: 0x220044,
    emissiveIntensity: 0.35,
  }),
);
body.castShadow = true;
body.position.y = 0.35;
car.add(body);

const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 0.35, 1.1),
  new THREE.MeshStandardMaterial({
    color: 0x0a0a12,
    roughness: 0.2,
    metalness: 0.85,
  }),
);
cabin.position.set(0, 0.75, -0.15);
cabin.castShadow = true;
car.add(cabin);

const tailLightMat = new THREE.MeshStandardMaterial({
  color: 0xff2244,
  emissive: 0xff0022,
  emissiveIntensity: 1.2,
});
const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.08), tailLightMat);
tailL.position.set(-0.42, 0.35, 1.22);
const tailR = tailL.clone();
tailR.position.x = 0.42;
car.add(tailL, tailR);

car.position.y = 0.05;
scene.add(car);

let speed = 0;
let steer = 0;
const maxSpeed = 0.22;
const accel = 0.0045;
const friction = 0.0028;
const brake = 0.012;
const turnSpeed = 0.028;

function updateCar(dt: number) {
  const forward =
    keys.has("KeyW") || keys.has("ArrowUp") ? 1 : keys.has("KeyS") || keys.has("ArrowDown") ? -1 : 0;
  const turn =
    keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : keys.has("KeyD") || keys.has("ArrowRight") ? -1 : 0;
  const braking = keys.has("Space");

  if (braking) {
    speed *= 0.92;
    if (Math.abs(speed) < 0.001) speed = 0;
  } else {
    speed += forward * accel * dt;
    speed -= Math.sign(speed) * friction * dt;
  }

  if (forward === 0 && !braking) {
    speed *= 0.985;
  }

  speed = THREE.MathUtils.clamp(speed, -maxSpeed * 0.45, maxSpeed);

  const minTurn = 0.002;
  if (Math.abs(speed) > minTurn) {
    steer = turn * turnSpeed * Math.sign(speed || 1);
    car.rotation.y += steer * (Math.abs(speed) / maxSpeed) * dt;
  }

  const dx = Math.sin(car.rotation.y) * speed * dt;
  const dz = Math.cos(car.rotation.y) * speed * dt;
  car.position.x -= dx;
  car.position.z -= dz;

  const lim = 52;
  car.position.x = THREE.MathUtils.clamp(car.position.x, -lim, lim);
  car.position.z = THREE.MathUtils.clamp(car.position.z, -lim, lim);
}

const clock = new THREE.Clock();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05) * 60;
  updateCar(dt);

  const camDist = 9;
  const camHeight = 4.2;
  const cx = car.position.x + Math.sin(car.rotation.y) * camDist;
  const cz = car.position.z + Math.cos(car.rotation.y) * camDist;
  camera.position.lerp(new THREE.Vector3(cx, camHeight, cz), 0.08);
  camera.lookAt(car.position.x, 0.6, car.position.z);

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

tick();
