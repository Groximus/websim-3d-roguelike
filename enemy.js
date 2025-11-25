import * as THREE from 'three';

export class EnemyManager {
  constructor(scene, gameState) {
    this.scene = scene;
    this.gameState = gameState;
    this.enemies = [];
    this.spawnCooldown = 0;
    this.spawnInterval = 1.5;
    this.healthScaling = 1; // Exponential health scaling
  }

  update(deltaTime, player) {
    if (this.gameState.gameOver) return;

    // Increase health scaling exponentially
    this.healthScaling += deltaTime * 0.05;

    // Spawn enemies
    this.spawnCooldown -= deltaTime;
    if (this.spawnCooldown <= 0) {
      this.spawnEnemy();
      this.spawnCooldown = this.spawnInterval;
      this.spawnInterval = Math.max(0.5, this.spawnInterval * 0.99);
    }

    // Update enemies - move toward player
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];

      // Move toward player
      const dirToPlayer = new THREE.Vector3()
        .subVectors(player.position, enemy.mesh.position)
        .normalize();

      enemy.mesh.position.add(dirToPlayer.multiplyScalar(3 * deltaTime));
      enemy.label.position.copy(enemy.mesh.position);
      enemy.label.position.y += 1;

      // Check collision with player
      const distToPlayer = enemy.mesh.position.distanceTo(player.position);
      if (distToPlayer < 1) {
        player.takeDamage();
        this.scene.remove(enemy.mesh);
        this.scene.remove(enemy.label);
        this.enemies.splice(i, 1);
        continue;
      }

      // Check collision with companion
      let hitCompanion = false;
      for (const companion of player.companions) {
        if (enemy.mesh.position.distanceTo(companion.position) < 0.9) {
          player.takeDamage();
          this.scene.remove(enemy.mesh);
          this.scene.remove(enemy.label);
          this.enemies.splice(i, 1);
          hitCompanion = true;
          break;
        }
      }
      if (hitCompanion) continue;

      // Check collision with bullets
      let hitByBullet = false;
      for (let j = player.bullets.length - 1; j >= 0; j--) {
        const bullet = player.bullets[j];
        if (enemy.mesh.position.distanceTo(bullet.position) < 0.6) {
          this.scene.remove(bullet);
          player.bullets.splice(j, 1);
          
          enemy.health--;
          this.updateEnemyLabel(enemy);
          
          if (enemy.health <= 0) {
            this.scene.remove(enemy.mesh);
            this.scene.remove(enemy.label);
            this.enemies.splice(i, 1);
            this.gameState.score += 10;

            // Chance to spawn companion
            if (Math.random() < 0.15) {
              player.addCompanion();
            }
          }

          hitByBullet = true;
          break;
        }
      }
      if (hitByBullet) continue;

      // Remove if too far behind player
      if (enemy.mesh.position.z < player.position.z - 10) {
        this.scene.remove(enemy.mesh);
        this.scene.remove(enemy.label);
        this.enemies.splice(i, 1);
      }
    }
  }

  createTextSprite(text) {
    const canvas = document.createElement('canvas');
    const size = 256;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, size, size);
    
    context.font = 'bold 120px Noto Sans';
    context.fillStyle = 'white';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, size / 2, size / 2);
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1, 1, 1);
    
    return sprite;
  }

  updateEnemyLabel(enemy) {
    this.scene.remove(enemy.label);
    enemy.label = this.createTextSprite(enemy.health.toString());
    enemy.label.position.copy(enemy.mesh.position);
    enemy.label.position.y += 1;
    this.scene.add(enemy.label);
  }

  spawnEnemy() {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0xff4444,
      emissive: 0xff0000,
      emissiveIntensity: 0.3
    });
    const mesh = new THREE.Mesh(geometry, material);

    const x = (Math.random() - 0.5) * 8;
    // Enemies always spawn 30-40 units ahead of player
    const z = 30 + Math.random() * 10;
    mesh.position.set(x, 0, z);

    // Calculate health with exponential scaling
    const baseHealth = Math.floor(Math.pow(this.healthScaling, 1.3));
    const health = Math.max(1, baseHealth + Math.floor(Math.random() * Math.max(1, baseHealth)));

    const label = this.createTextSprite(health.toString());
    label.position.set(x, 1, z);

    this.scene.add(mesh);
    this.scene.add(label);
    
    this.enemies.push({ mesh, label, health });
  }
}