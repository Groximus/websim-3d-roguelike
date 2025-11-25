export class GameState {
  constructor() {
    this.score = 0;
    this.lives = 1;
    this.gameOver = false;
  }
  
  reset() {
    this.score = 0;
    this.lives = 1;
    this.gameOver = false;
  }
}

