import * as THREE from 'three';

export class EnemyManager {
  constructor(scene, gameState) {
    this.scene = scene;
    this.gameState = gameState;
    this.enemies = [];
    this.spawnCooldown = 0;
    this.spawnInterval = 1.5;
  }

  update(deltaTime, player) {
    if (this.gameState.gameOver) return;

    // Spawn enemies
    this.spawnCooldown -= deltaTime;
    if (this.spawnCooldown <= 0) {
      this.spawnEnemy(player.position.z);
      this.spawnCooldown = this.spawnInterval;
      this.spawnInterval = Math.max(0.5, this.spawnInterval * 0.99);
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];

      // Move towards player
      const dirToPlayer = new THREE.Vector3()
        .subVectors(player.position, enemy.position)
        .normalize();

      enemy.position.add(dirToPlayer.multiplyScalar(3 * deltaTime));

      // Check collision with player
      const distToPlayer = enemy.position.distanceTo(player.position);
      if (distToPlayer < 1) {
        player.takeDamage();
        this.scene.remove(enemy);
        this.enemies.splice(i, 1);
        continue;
      }

      // Check collision with companion
      let hitCompanion = false;
      for (const companion of player.companions) {
        if (enemy.position.distanceTo(companion.position) < 0.9) {
          player.takeDamage();
          this.scene.remove(enemy);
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
        if (enemy.position.distanceTo(bullet.position) < 0.6) {
          this.scene.remove(enemy);
          this.scene.remove(bullet);
          this.enemies.splice(i, 1);
          player.bullets.splice(j, 1);
          this.gameState.score += 10;

          // Chance to spawn companion
          if (Math.random() < 0.15) {
            player.addCompanion();
          }

          hitByBullet = true;
          break;
        }
      }
      if (hitByBullet) continue;

      // Remove if too far behind
      if (enemy.position.z < player.position.z - 20) {
        this.scene.remove(enemy);
        this.enemies.splice(i, 1);
      }
    }
  }

  spawnEnemy(playerZ) {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0xff4444,
      emissive: 0xff0000,
      emissiveIntensity: 0.3
    });
    const enemy = new THREE.Mesh(geometry, material);

    const x = (Math.random() - 0.5) * 8;
    const z = playerZ + 30 + Math.random() * 10;
    enemy.position.set(x, 0, z);

    this.scene.add(enemy);
    this.enemies.push(enemy);
  }
}