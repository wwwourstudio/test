import * as THREE from 'three';

const canvas = document.getElementById('bg-canvas');
if (!canvas) {
  throw new Error('scene.js: expected a <canvas id="bg-canvas"> element in the document.');
}

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b0c0f, 0.045);

// Framing constants, shared by the initial placement and the scroll animation
// below so the two can't drift apart. The monument's highest point (the scale
// finial) sits at roughly y = 3.6, which the previous 9-unit distance cropped.
const CAM_BASE_Y = 1.6;
const CAM_BASE_Z = 11;
const CAM_SCROLL_Y = 2.5;  // rise over a full scroll
const CAM_SCROLL_Z = -6;   // approach over a full scroll
const CAM_TARGET_Y = 0.9;

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, CAM_BASE_Y, CAM_BASE_Z);
camera.lookAt(0, CAM_TARGET_Y, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Lighting
const ambient = new THREE.AmbientLight(0x8899aa, 0.5);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
keyLight.position.set(5, 8, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 30;
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
keyLight.shadow.bias = -0.001;
keyLight.shadow.normalBias = 0.02;
// The shadow camera's projection is built at construction time, so the frustum
// bounds above have no effect until it is recomputed.
keyLight.shadow.camera.updateProjectionMatrix();
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xc9a24b, 1.1);
rimLight.position.set(-6, 4, -4);
scene.add(rimLight);

const fillLight = new THREE.PointLight(0x4466ff, 0.4, 20);
fillLight.position.set(-3, 2, 4);
scene.add(fillLight);

// Materials
const marbleMat = new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.35, metalness: 0.15 });
const marbleDarkMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.4, metalness: 0.1 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.28, metalness: 0.85 });
// The scale dishes are open-ended cones, so their inner wall needs back faces.
const goldMatDoubleSided = new THREE.MeshStandardMaterial({
  color: 0xc9a24b, roughness: 0.28, metalness: 0.85, side: THREE.DoubleSide
});

// Group for parallax
const rig = new THREE.Group();
scene.add(rig);

// Floor disc (reflective marble base)
const floor = new THREE.Mesh(
  new THREE.CylinderGeometry(6, 6, 0.3, 64),
  marbleMat
);
floor.position.y = -2.2;
floor.receiveShadow = true;
floor.name = 'floor';
rig.add(floor);

// Central fluted column
const columnGroup = new THREE.Group();
columnGroup.name = 'columnGroup';
rig.add(columnGroup);

const colRadius = 0.7;
const colHeight = 3.6;
const columnGeo = new THREE.CylinderGeometry(colRadius, colRadius * 1.08, colHeight, 32, 1, false);
const column = new THREE.Mesh(columnGeo, marbleMat);
column.position.y = -0.4;
column.castShadow = true;
column.receiveShadow = true;
column.name = 'column';
columnGroup.add(column);

// Fluting grooves
const fluteCount = 20;
for (let i = 0; i < fluteCount; i++) {
  const angle = (i / fluteCount) * Math.PI * 2;
  const grooveGeo = new THREE.CylinderGeometry(0.03, 0.03, colHeight * 0.98, 8);
  const groove = new THREE.Mesh(grooveGeo, marbleDarkMat);
  groove.position.set(Math.cos(angle) * colRadius * 0.98, -0.4, Math.sin(angle) * colRadius * 0.98);
  groove.name = `flute_${i}`;
  columnGroup.add(groove);
}

// Column capital and base rings
const capitalGeo = new THREE.CylinderGeometry(0.95, 0.75, 0.35, 32);
const capital = new THREE.Mesh(capitalGeo, goldMat);
capital.position.y = 1.55;
capital.castShadow = true;
capital.name = 'capital';
columnGroup.add(capital);

const baseRingGeo = new THREE.CylinderGeometry(0.85, 0.95, 0.3, 32);
const baseRing = new THREE.Mesh(baseRingGeo, goldMat);
baseRing.position.y = -2.15;
baseRing.castShadow = true;
baseRing.name = 'baseRing';
columnGroup.add(baseRing);

// Scales of justice on top of column
const scalesGroup = new THREE.Group();
scalesGroup.position.y = 1.85;
scalesGroup.name = 'scalesGroup';
columnGroup.add(scalesGroup);

const postGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.7, 16);
const post = new THREE.Mesh(postGeo, goldMat);
post.position.y = 0.85;
post.castShadow = true;
post.name = 'post';
scalesGroup.add(post);

const finialGeo = new THREE.SphereGeometry(0.08, 16, 16);
const finial = new THREE.Mesh(finialGeo, goldMat);
finial.position.y = 1.72;
finial.name = 'finial';
scalesGroup.add(finial);

const beamGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.9, 12);
const beam = new THREE.Mesh(beamGeo, goldMat);
beam.rotation.z = Math.PI / 2;
beam.position.y = 1.65;
beam.castShadow = true;
beam.name = 'beam';
scalesGroup.add(beam);

function createPan(xOffset, name) {
  const panGroup = new THREE.Group();
  panGroup.name = name;

  const chainPositions = [-0.28, 0.28];
  chainPositions.forEach((cx, idx) => {
    const chainGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6);
    const chain = new THREE.Mesh(chainGeo, goldMat);
    chain.position.set(cx * 0.35, -0.28, 0);
    chain.name = `${name}_chain_${idx}`;
    panGroup.add(chain);
  });

  const panGeo = new THREE.CylinderGeometry(0.32, 0.26, 0.06, 24, 1, true);
  panGeo.rotateX(Math.PI);
  const pan = new THREE.Mesh(panGeo, goldMatDoubleSided);
  pan.position.y = -0.56;
  pan.castShadow = true;
  pan.name = `${name}_dish`;
  panGroup.add(pan);

  const panBottomGeo = new THREE.CircleGeometry(0.26, 24);
  const panBottom = new THREE.Mesh(panBottomGeo, goldMat);
  panBottom.rotation.x = -Math.PI / 2;
  panBottom.position.y = -0.585;
  panBottom.name = `${name}_bottom`;
  panGroup.add(panBottom);

  panGroup.position.set(xOffset, 1.65, 0);
  return panGroup;
}

const leftPan = createPan(-0.95, 'leftPan');
const rightPan = createPan(0.95, 'rightPan');
scalesGroup.add(leftPan);
scalesGroup.add(rightPan);

// Side monument slabs flanking the column
function createSlab(x, z, name) {
  const slabGroup = new THREE.Group();
  slabGroup.name = name;

  const slabGeo = new THREE.BoxGeometry(0.9, 2.4, 0.5);
  const slab = new THREE.Mesh(slabGeo, marbleDarkMat);
  slab.position.y = -1.0;
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.name = `${name}_body`;
  slabGroup.add(slab);

  const trimGeo = new THREE.BoxGeometry(0.94, 0.08, 0.54);
  const trimTop = new THREE.Mesh(trimGeo, goldMat);
  trimTop.position.y = 0.24;
  trimTop.name = `${name}_trimTop`;
  slabGroup.add(trimTop);

  slabGroup.position.set(x, 0, z);
  return slabGroup;
}

const slabLeft = createSlab(-3.4, -1.5, 'slabLeft');
const slabRight = createSlab(3.4, -1.5, 'slabRight');
rig.add(slabLeft);
rig.add(slabRight);

// Ambient floating dust particles
const particleCount = 120;
const particleGeo = new THREE.BufferGeometry();
const particlePositions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i++) {
  particlePositions[i * 3] = (Math.random() - 0.5) * 12;
  particlePositions[i * 3 + 1] = Math.random() * 6 - 1;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particleMat = new THREE.PointsMaterial({ color: 0xc9a24b, size: 0.02, transparent: true, opacity: 0.5 });
const particles = new THREE.Points(particleGeo, particleMat);
particles.name = 'particles';
rig.add(particles);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Interaction: mouse parallax
let targetRotY = 0, targetRotX = 0;
window.addEventListener('mousemove', (e) => {
  if (reducedMotion.matches) return;
  const mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  const mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  targetRotY = mouseX * 0.25;
  targetRotX = mouseY * 0.08;
}, { passive: true });

// Scroll-driven camera movement
let scrollProgress = 0;
function updateScroll() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
}
window.addEventListener('scroll', updateScroll, { passive: true });
updateScroll();

const clock = new THREE.Clock();

function animate() {
  const elapsed = reducedMotion.matches ? 0 : clock.getElapsedTime();

  rig.rotation.y += (targetRotY - rig.rotation.y) * 0.04;
  rig.rotation.x += (targetRotX - rig.rotation.x) * 0.04;

  const sway = Math.sin(elapsed * 0.6);
  scalesGroup.rotation.z = sway * 0.03;
  leftPan.position.y = 1.65 + sway * 0.025;
  rightPan.position.y = 1.65 - sway * 0.025;

  particles.rotation.y = elapsed * 0.02;

  const camZ = CAM_BASE_Z + scrollProgress * CAM_SCROLL_Z;
  const camY = CAM_BASE_Y + scrollProgress * CAM_SCROLL_Y;
  camera.position.z += (camZ - camera.position.z) * 0.06;
  camera.position.y += (camY - camera.position.y) * 0.06;
  camera.lookAt(0, CAM_TARGET_Y, 0);

  const heroOpacity = Math.max(0, 1 - scrollProgress * 2.2);
  canvas.style.opacity = heroOpacity.toFixed(3);

  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  // Page height and viewport height both change on resize, so the scroll
  // progress the camera is driven by has to be recomputed.
  updateScroll();
});
