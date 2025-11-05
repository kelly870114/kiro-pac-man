import { GameStateManager as IGameStateManager, GameState, Maze, DifficultyLevel } from '@/types';
import { GAME_CONFIG } from '@/config/gameConfig';
import { DifficultyConfig, getDifficultyConfig } from '@/config/difficultyConfig';

export class GameStateManager implements IGameStateManager {
  public currentState: GameState;
  public score: number;
  public lives: number;
  public level: number;
  public difficulty: DifficultyLevel;
  public difficultyConfig: DifficultyConfig;

  // State change callbacks
  private onStateChangeCallbacks: ((newState: GameState, oldState: GameState) => void)[] = [];
  private onScoreUpdateCallbacks: ((newScore: number, pointsAdded: number) => void)[] = [];
  private onDifficultyChangeCallbacks: ((newDifficulty: DifficultyLevel) => void)[] = [];

  constructor() {
    this.currentState = GameState.MENU;
    this.score = 0;
    this.lives = 3; // Traditional Pac-Man starts with 3 lives
    this.level = 1;
    this.difficulty = DifficultyLevel.MEDIUM; // Default difficulty
    this.difficultyConfig = getDifficultyConfig(this.difficulty);
  }

  /**
   * Set the current game state and notify listeners
   */
  public setState(newState: GameState): void {
    const oldState = this.currentState;
    this.currentState = newState;
    
    console.log(`🎮 Game state changed: ${oldState} → ${newState}`);
    
    // Notify all registered callbacks
    this.onStateChangeCallbacks.forEach(callback => {
      callback(newState, oldState);
    });
  }

  /**
   * Update the player's score
   */
  public updateScore(points: number): void {
    this.score += points;
    
    console.log(`💯 Score updated: +${points} (Total: ${this.score})`);
    
    // Notify score update callbacks
    this.onScoreUpdateCallbacks.forEach(callback => {
      callback(this.score, points);
    });
  }

  /**
   * Check if the player has won the game (all dots collected)
   */
  public checkWinCondition(maze: Maze): boolean {
    const totalDots = maze.getTotalDots();
    const totalPowerPellets = maze.getTotalPowerPellets();
    
    // Win condition: all dots and power pellets collected
    const hasWon = totalDots === 0 && totalPowerPellets === 0;
    
    if (hasWon && this.currentState === GameState.PLAYING) {
      console.log('🎉 Win condition met! All collectibles gathered!');
      this.setState(GameState.VICTORY);
    }
    
    return hasWon;
  }

  /**
   * Check if the game should end (no lives remaining)
   */
  public checkGameOverCondition(): boolean {
    const isGameOver = this.lives <= 0;
    
    if (isGameOver && this.currentState === GameState.PLAYING) {
      console.log('💀 Game over condition met! No lives remaining!');
      this.setState(GameState.GAME_OVER);
    }
    
    return isGameOver;
  }

  /**
   * Lose a life and check for game over
   */
  public loseLife(): void {
    this.lives = Math.max(0, this.lives - 1);
    console.log(`💔 Life lost! Lives remaining: ${this.lives}`);
    
    // Check if game should end
    this.checkGameOverCondition();
  }

  /**
   * Gain an extra life (bonus for high scores)
   */
  public gainLife(): void {
    this.lives++;
    console.log(`💚 Extra life gained! Lives: ${this.lives}`);
  }

  /**
   * Reset the game state to initial values
   */
  public reset(): void {
    const oldState = this.currentState;
    this.currentState = GameState.MENU;
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    // Keep difficulty setting when resetting
    
    console.log('🔄 Game state reset to initial values');
    
    // Notify state change
    this.onStateChangeCallbacks.forEach(callback => {
      callback(this.currentState, oldState);
    });
  }

  /**
   * Show difficulty selection screen
   */
  public showDifficultySelect(): void {
    if (this.currentState === GameState.MENU) {
      this.setState(GameState.DIFFICULTY_SELECT);
    }
  }

  /**
   * Set difficulty level
   */
  public setDifficulty(difficulty: DifficultyLevel): void {
    this.difficulty = difficulty;
    this.difficultyConfig = getDifficultyConfig(difficulty);
    
    console.log(`🎯 Difficulty set to: ${this.difficultyConfig.name}`);
    
    // Notify difficulty change callbacks
    this.onDifficultyChangeCallbacks.forEach(callback => {
      callback(difficulty);
    });
  }

  /**
   * Start a new game
   */
  public startGame(): void {
    if (this.currentState === GameState.MENU || 
        this.currentState === GameState.DIFFICULTY_SELECT ||
        this.currentState === GameState.GAME_OVER || 
        this.currentState === GameState.VICTORY) {
      
      // Reset game data when starting from game over or victory states
      if (this.currentState === GameState.GAME_OVER || this.currentState === GameState.VICTORY) {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        console.log('🔄 Game data reset for new game: Score=0, Lives=3, Level=1');
        
        // Notify score update callbacks about the reset
        this.onScoreUpdateCallbacks.forEach(callback => {
          callback(this.score, -this.score); // Negative points to indicate reset
        });
      }
      
      this.setState(GameState.PLAYING);
    }
  }

  /**
   * Pause the current game
   */
  public pauseGame(): void {
    if (this.currentState === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
    } else if (this.currentState === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
    }
  }

  /**
   * Advance to the next level
   */
  public nextLevel(): void {
    this.level++;
    console.log(`🆙 Advanced to level ${this.level}`);
    
    // Reset to playing state for next level
    this.setState(GameState.PLAYING);
  }

  /**
   * Get formatted score string with leading zeros
   */
  public getFormattedScore(): string {
    return this.score.toString().padStart(6, '0');
  }

  /**
   * Check if the player should get an extra life based on score
   * Traditional Pac-Man gives extra life at 10,000 points
   */
  public checkExtraLifeScore(): boolean {
    const extraLifeThreshold = 10000;
    const shouldGainLife = this.score >= extraLifeThreshold && 
                          this.score - extraLifeThreshold < GAME_CONFIG.scoring.dotPoints;
    
    if (shouldGainLife) {
      this.gainLife();
      return true;
    }
    
    return false;
  }

  /**
   * Register a callback for state changes
   */
  public onStateChange(callback: (newState: GameState, oldState: GameState) => void): void {
    this.onStateChangeCallbacks.push(callback);
  }

  /**
   * Register a callback for score updates
   */
  public onScoreUpdate(callback: (newScore: number, pointsAdded: number) => void): void {
    this.onScoreUpdateCallbacks.push(callback);
  }

  /**
   * Register a callback for difficulty changes
   */
  public onDifficultyChange(callback: (newDifficulty: DifficultyLevel) => void): void {
    this.onDifficultyChangeCallbacks.push(callback);
  }

  /**
   * Remove a state change callback
   */
  public removeStateChangeCallback(callback: (newState: GameState, oldState: GameState) => void): void {
    const index = this.onStateChangeCallbacks.indexOf(callback);
    if (index > -1) {
      this.onStateChangeCallbacks.splice(index, 1);
    }
  }

  /**
   * Remove a score update callback
   */
  public removeScoreUpdateCallback(callback: (newScore: number, pointsAdded: number) => void): void {
    const index = this.onScoreUpdateCallbacks.indexOf(callback);
    if (index > -1) {
      this.onScoreUpdateCallbacks.splice(index, 1);
    }
  }

  /**
   * Get current game statistics
   */
  public getGameStats(): {
    score: number;
    lives: number;
    level: number;
    state: GameState;
    difficulty: DifficultyLevel;
    difficultyName: string;
    formattedScore: string;
  } {
    return {
      score: this.score,
      lives: this.lives,
      level: this.level,
      state: this.currentState,
      difficulty: this.difficulty,
      difficultyName: this.difficultyConfig.name,
      formattedScore: this.getFormattedScore()
    };
  }

  /**
   * Check if the game is in a playable state
   */
  public isPlayable(): boolean {
    return this.currentState === GameState.PLAYING;
  }

  /**
   * Check if the game is paused
   */
  public isPaused(): boolean {
    return this.currentState === GameState.PAUSED;
  }

  /**
   * Check if the game has ended (game over or victory)
   */
  public hasEnded(): boolean {
    return this.currentState === GameState.GAME_OVER || 
           this.currentState === GameState.VICTORY;
  }

  /**
   * Cleanup method to remove all callbacks
   */
  public destroy(): void {
    this.onStateChangeCallbacks = [];
    this.onScoreUpdateCallbacks = [];
    this.onDifficultyChangeCallbacks = [];
  }
}