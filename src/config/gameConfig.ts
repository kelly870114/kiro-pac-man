import { GameConfig } from '@/types';

export const GAME_CONFIG: GameConfig = {
  canvas: {
    width: 952, // 672 + 280 (game area + leaderboard area)
    height: 576, // 18 * 32 = pixel perfect
  },
  grid: {
    cellSize: 32, // Larger pixel grid
    rows: 18,
    cols: 21,
  },
  player: {
    speed: 100, // pixels per second
    animationSpeed: 8, // frames per animation cycle
  },
  ghosts: {
    count: 4,
    speed: 80, // pixels per second
    frightenedDuration: 10000, // 10 seconds in milliseconds
  },
  scoring: {
    dotPoints: 10,
    powerPelletPoints: 50,
    ghostPoints: 200,
  },
  colors: {
    primary: '#874AF6',    // Kiro purple
    secondary: '#A78BFA',  // Light purple
    accent: '#F59E0B',     // Orange (power pellets and effects)
    background: '#1F2937', // Dark gray
    text: '#FFFFFF',       // White
  },
};

// Kiro brand color constants
export const COLORS = {
  KIRO_PURPLE: '#874AF6',
  LIGHT_PURPLE: '#A78BFA',
  ORANGE: '#F59E0B',
  DARK_GRAY: '#1F2937',
  GRAY: '#6B7280',
  WHITE: '#FFFFFF',
  BLACK: '#000000',
  
  // Game-specific colors - Kiro themed pixel style
  WALL: '#874AF6', // Kiro purple walls
  DOT: '#FBBF24', // Golden yellow dots
  POWER_PELLET: '#F59E0B', // Orange power pellets
  
  // Ghost colors - Classic pixel style
  GHOST_RED: '#DC2626',    // Red ghost
  GHOST_PINK: '#EC4899',   // Pink ghost
  GHOST_CYAN: '#0891B2',   // Cyan ghost
  GHOST_ORANGE: '#EA580C', // Orange ghost
  GHOST_FRIGHTENED: '#3B82F6', // Frightened state blue
} as const;