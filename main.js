import * as THREE from 'three';
import { Player } from './player.js';
import { EnemyManager } from './enemy.js';
import { GameState } from './game.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);
scene.fog = new THREE.Fog(0x111111, 20, 60);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('game-container').appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(5, 10, 5);
scene.add(directionalLight);

// Infinite ground system
const groundSegments = [];
const segmentLength = 50;
const numSegments = 4;

for (let i = 0; i < numSegments; i++) {
  const groundGeometry = new THREE.PlaneGeometry(50, segmentLength);
  const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x222222,
    roughness: 0.8
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.5;
  ground.position.z = i * segmentLength;
  scene.add(ground);

  const gridHelper = new THREE.GridHelper(segmentLength, 25, 0x333333, 0x222222);
  gridHelper.position.y = -0.49;
  gridHelper.position.z = i * segmentLength;
  gridHelper.rotation.y = Math.PI / 2;
  scene.add(gridHelper);

  groundSegments.push({ ground, grid: gridHelper, zPosition: i * segmentLength });
}

// Game objects
const gameState = new GameState();
const player = new Player(scene, gameState);
const enemyManager = new EnemyManager(scene, gameState);

// Camera positioning
function updateCamera() {
  const offset = new THREE.Vector3(0, 4, -6);
  const targetPos = player.position.clone().add(offset);
  camera.position.lerp(targetPos, 0.1);
  camera.lookAt(player.position.x, player.position.y + 1, player.position.z + 3);
}

// Update ground segments to loop
function updateGroundSegments() {
  groundSegments.forEach(segment => {
    if (segment.zPosition < player.position.z - segmentLength) {
      // Move this segment to the front
      const maxZ = Math.max(...groundSegments.map(s => s.zPosition));
      segment.zPosition = maxZ + segmentLength;
      segment.ground.position.z = segment.zPosition;
      segment.grid.position.z = segment.zPosition;
    }
  });
}

// Game loop
let lastTime = 0;
function animate(currentTime) {
  requestAnimationFrame(animate);
  
  const deltaTime = (currentTime - lastTime) / 1000;
  lastTime = currentTime;
  
  if (deltaTime > 0.1) return; // Skip large deltas
  
  player.update(deltaTime, scene);
  enemyManager.update(deltaTime, player);
  updateCamera();
  updateGroundSegments();
  
  // Update UI
  document.getElementById('score').textContent = `Score: ${gameState.score}`;
  document.getElementById('lives').textContent = `Lives: ${gameState.lives}`;
  
  renderer.render(scene, camera);
}

animate(0);

// Handle resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});