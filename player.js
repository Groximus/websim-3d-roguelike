import * as THREE from 'three';
import nipplejs from 'nipplejs';

export class Player {
  constructor(scene, gameState) {
    this.scene = scene;
    this.gameState = gameState;
    this.position = new THREE.Vector3(0, 0, 0);
    this.targetX = 0;
    this.moveSpeed = 8;
    this.forwardSpeed = 5;
    this.shootCooldown = 0;
    this.shootInterval = 0.3;
    this.bullets = [];
    this.companions = [];

    // Create player mesh
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshStandardMaterial({ color: 0x4444ff });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);

    this.setupControls();
  }

  setupControls() {
    const isMobile = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      const joystickZone = document.getElementById('joystick-zone');
      const manager = nipplejs.create({
        zone: joystickZone,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: 'rgba(255, 255, 255, 0.5)'
      });

      manager.on('move', (evt, data) => {
        if (data.vector) {
          this.targetX = data.vector.x * 6;
        }
      });

      manager.on('end', () => {
        this.targetX = this.position.x;
      });
    } else {
      let isMouseDown = false;

      window.addEventListener('mousedown', () => {
        isMouseDown = true;
      });

      window.addEventListener('mouseup', () => {
        isMouseDown = false;
      });

      window.addEventListener('mousemove', (e) => {
        if (isMouseDown) {
          const x = (e.clientX / window.innerWidth) * 2 - 1;
          this.targetX = x * 6;
        }
      });
    }
  }

  update(deltaTime, scene) {
    // Horizontal movement
    this.position.x += (this.targetX - this.position.x) * this.moveSpeed * deltaTime;
    this.position.x = Math.max(-5, Math.min(5, this.position.x));

    // Player stays at fixed Z position (no forward movement)

    this.mesh.position.copy(this.position);

    // Update companions
    this.companions.forEach((companion, index) => {
      const angle = (index / this.companions.length) * Math.PI * 2;
      const radius = 1.2;
      companion.position.x = this.position.x + Math.cos(angle) * radius;
      companion.position.y = this.position.y;
      companion.position.z = this.position.z + Math.sin(angle) * radius;
    });

    // Shooting
    this.shootCooldown -= deltaTime;
    if (this.shootCooldown <= 0) {
      this.shoot(scene);
      this.shootCooldown = this.shootInterval;
    }

    // Update bullets - shorter lifespan
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      bullet.position.z += 20 * deltaTime;

      // Shorter lifespan - only 15 units ahead
      if (bullet.position.z > this.position.z + 15) {
        scene.remove(bullet);
        this.bullets.splice(i, 1);
      }
    }
  }

  shoot(scene) {
    const shootPositions = [this.position];
    this.companions.forEach(c => shootPositions.push(c.position));

    shootPositions.forEach(pos => {
      const geometry = new THREE.SphereGeometry(0.15, 8, 8);
      const material = new THREE.MeshStandardMaterial({ 
        color: 0xffff00,
        emissive: 0xffff00,
        emissiveIntensity: 0.5
      });
      const bullet = new THREE.Mesh(geometry, material);
      bullet.position.set(pos.x, pos.y, pos.z);
      scene.add(bullet);
      this.bullets.push(bullet);
    });
  }

  addCompanion() {
    const geometry = new THREE.SphereGeometry(0.4, 16, 16);
    const material = new THREE.MeshStandardMaterial({ color: 0x6666ff });
    const companion = new THREE.Mesh(geometry, material);
    this.scene.add(companion);
    this.companions.push(companion);
    this.gameState.lives++;
  }

  takeDamage() {
    if (this.companions.length > 0) {
      const companion = this.companions.pop();
      this.scene.remove(companion);
      this.gameState.lives--;
    } else {
      this.gameState.lives--;
      if (this.gameState.lives <= 0) {
        this.gameState.gameOver = true;
      }
    }
  }
}