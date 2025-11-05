import { DifficultyLevel } from '@/types';
import { DifficultyConfig, getDifficultyConfig } from '@/config/difficultyConfig';

export class DifficultyManager {
  private currentDifficulty: DifficultyLevel;
  private currentConfig: DifficultyConfig;

  constructor(initialDifficulty: DifficultyLevel = DifficultyLevel.MEDIUM) {
    this.currentDifficulty = initialDifficulty;
    this.currentConfig = getDifficultyConfig(initialDifficulty);
  }

  /**
   * Set the current difficulty level
   * Only allowed when game is not in progress (MENU, GAME_OVER, VICTORY states)
   */
  public setDifficulty(difficulty: DifficultyLevel, currentGameState?: string): boolean {
    // Check if difficulty change is allowed based on game state
    if (!this.canChangeDifficulty(currentGameState)) {
      console.warn('🚫 Cannot change difficulty during gameplay');
      return false;
    }

    this.currentDifficulty = difficulty;
    this.currentConfig = getDifficultyConfig(difficulty);
    
    console.log(`🎯 Difficulty changed to: ${this.currentConfig.name}`);
    return true;
  }

  /**
   * Check if difficulty can be changed based on current game state
   */
  public canChangeDifficulty(gameState?: string): boolean {
    if (!gameState) return true; // Allow if no state provided (for initialization)
    
    // Only allow difficulty changes in these states
    const allowedStates = ['MENU', 'DIFFICULTY_SELECT', 'GAME_OVER', 'VICTORY'];
    return allowedStates.includes(gameState);
  }

  /**
   * Get current difficulty level
   */
  public getCurrentDifficulty(): DifficultyLevel {
    return this.currentDifficulty;
  }

  /**
   * Get current difficulty configuration
   */
  public getCurrentConfig(): DifficultyConfig {
    return this.currentConfig;
  }

  /**
   * Apply difficulty settings to game systems
   */
  public applyDifficultySettings(): {
    playerSpeed: number;
    ghostSpeed: number;
    ghostCount: number;
    frightenedDuration: number;
  } {
    return {
      playerSpeed: this.currentConfig.playerSpeed,
      ghostSpeed: this.currentConfig.ghostSpeed,
      ghostCount: this.currentConfig.ghostCount,
      frightenedDuration: this.currentConfig.frightenedDuration,
    };
  }

  /**
   * Get ghost AI parameters based on difficulty
   */
  public getGhostAIParams(): {
    directionChangeInterval: number;
    scatterModeChance: number;
    aggressiveness: number;
  } {
    return {
      directionChangeInterval: this.currentConfig.directionChangeInterval,
      scatterModeChance: this.currentConfig.scatterModeChance,
      aggressiveness: this.currentConfig.aggressiveness,
    };
  }

  /**
   * Check if power pellet should spawn based on difficulty
   */
  public shouldSpawnPowerPellet(): boolean {
    return Math.random() < this.currentConfig.powerPelletSpawnRate;
  }

  /**
   * Get all available difficulty options for UI
   */
  public getAllDifficulties(): DifficultyConfig[] {
    return [
      getDifficultyConfig(DifficultyLevel.EASY),
      getDifficultyConfig(DifficultyLevel.MEDIUM),
      getDifficultyConfig(DifficultyLevel.HARD),
    ];
  }

  /**
   * Get difficulty display information
   */
  public getDifficultyInfo(): {
    name: string;
    description: string;
    level: DifficultyLevel;
  } {
    return {
      name: this.currentConfig.name,
      description: this.currentConfig.description,
      level: this.currentDifficulty,
    };
  }
}