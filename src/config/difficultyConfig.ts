import { DifficultyLevel } from '@/types';

export interface DifficultyConfig {
  level: DifficultyLevel;
  name: string;
  description: string;
  playerSpeed: number;
  ghostSpeed: number;
  ghostCount: number;
  frightenedDuration: number; // milliseconds
  directionChangeInterval: number; // milliseconds
  scatterModeChance: number; // 0-1 probability
  aggressiveness: number; // 0-1, affects AI behavior
  powerPelletSpawnRate: number; // 0-1, affects power pellet count
}

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  [DifficultyLevel.EASY]: {
    level: DifficultyLevel.EASY,
    name: 'Easy',
    description: 'Perfect for beginners, ghosts move slower and are less aggressive',
    playerSpeed: 120, // Faster player
    ghostSpeed: 60,   // Slower ghosts
    ghostCount: 2,    // Only 2 ghosts
    frightenedDuration: 12000, // Longer power pellet effect
    directionChangeInterval: 800, // Slower decision making
    scatterModeChance: 0.4, // More scatter mode
    aggressiveness: 0.3, // Less aggressive AI
    powerPelletSpawnRate: 1.0, // All power pellets available
  },
  
  [DifficultyLevel.MEDIUM]: {
    level: DifficultyLevel.MEDIUM,
    name: 'Medium',
    description: 'Balanced gameplay experience, suitable for most players',
    playerSpeed: 100, // Normal player speed
    ghostSpeed: 80,   // Normal ghost speed
    ghostCount: 3,    // 3 ghosts
    frightenedDuration: 10000, // Normal power pellet effect
    directionChangeInterval: 600, // Normal decision making
    scatterModeChance: 0.2, // Some scatter mode
    aggressiveness: 0.6, // Moderate AI aggression
    powerPelletSpawnRate: 1.0, // All power pellets available
  },
  
  [DifficultyLevel.HARD]: {
    level: DifficultyLevel.HARD,
    name: 'Hard',
    description: 'Extremely challenging, ghosts are fast and highly aggressive',
    playerSpeed: 90,  // Slower player
    ghostSpeed: 100,  // Faster ghosts
    ghostCount: 4,    // All ghosts
    frightenedDuration: 7000, // Shorter power pellet effect
    directionChangeInterval: 400, // Faster decision making
    scatterModeChance: 0.1, // Minimal scatter mode
    aggressiveness: 0.9, // Highly aggressive AI
    powerPelletSpawnRate: 0.75, // Fewer power pellets
  },
};

export function getDifficultyConfig(level: DifficultyLevel): DifficultyConfig {
  return DIFFICULTY_CONFIGS[level];
}

export function getAllDifficultyConfigs(): DifficultyConfig[] {
  return Object.values(DIFFICULTY_CONFIGS);
}