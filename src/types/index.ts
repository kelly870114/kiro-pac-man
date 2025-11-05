// 基礎向量類型
export interface Vector2D {
  x: number;
  y: number;
}

// 方向枚舉
export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT'
}

// 遊戲狀態枚舉
export enum GameState {
  MENU = 'MENU',
  DIFFICULTY_SELECT = 'DIFFICULTY_SELECT',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

// 難度等級枚舉
export enum DifficultyLevel {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD'
}

// 迷宮格子類型
export enum CellType {
  EMPTY = 0,
  WALL = 1,
  DOT = 2,
  POWER_PELLET = 3,
  GHOST_SPAWN = 4,
  PLAYER_SPAWN = 5
}

// 鬼怪狀態枚舉
export enum GhostState {
  CHASE = 'CHASE',
  SCATTER = 'SCATTER',
  FRIGHTENED = 'FRIGHTENED',
  EATEN = 'EATEN'
}

// 遊戲配置介面
export interface GameConfig {
  canvas: {
    width: number;
    height: number;
  };
  grid: {
    cellSize: number;
    rows: number;
    cols: number;
  };
  player: {
    speed: number;
    animationSpeed: number;
  };
  ghosts: {
    count: number;
    speed: number;
    frightenedDuration: number;
  };
  scoring: {
    dotPoints: number;
    powerPelletPoints: number;
    ghostPoints: number;
  };
  colors: {
    primary: string;    // Kiro主色 #874AF6
    secondary: string;  // Kiro輔助色
    accent: string;     // 強調色
    background: string; // 背景色
    text: string;       // 文字色 白色
  };
}

// 遊戲引擎介面
export interface GameEngine {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  start(): void;
  pause(): void;
  reset(): void;
  update(deltaTime: number): void;
  render(): void;
}

// 玩家角色介面
export interface Player {
  position: Vector2D;
  direction: Direction;
  speed: number;
  animationFrame: number;
  move(direction: Direction): void;
  update(deltaTime: number): void;
  render(context: CanvasRenderingContext2D): void;
}

// 鬼怪實體介面
export interface Ghost {
  position: Vector2D;
  direction: Direction;
  speed: number;
  state: GhostState;
  color: string;
  update(deltaTime: number, playerPosition: Vector2D): void;
  render(context: CanvasRenderingContext2D): void;
  setState(newState: GhostState): void;
  reset(spawnPosition: Vector2D): void;
}

// 迷宮系統介面
export interface Maze {
  grid: CellType[][];
  width: number;
  height: number;
  dots: Vector2D[];
  powerPellets: Vector2D[];
  walls: Vector2D[];
  isWall(x: number, y: number): boolean;
  collectDot(x: number, y: number): boolean;
  collectPowerPellet(x: number, y: number): boolean;
  render(context: CanvasRenderingContext2D): void;
  getTotalDots(): number;
  getTotalPowerPellets(): number;
  isAllDotsCollected(): boolean;
}

// 輸入管理器介面
export interface InputManager {
  keys: Map<string, boolean>;
  onKeyDown(event: KeyboardEvent): void;
  onKeyUp(event: KeyboardEvent): void;
  isKeyPressed(key: string): boolean;
  getDirection(): Direction | null;
}

// 遊戲狀態管理器介面
export interface GameStateManager {
  currentState: GameState;
  score: number;
  lives: number;
  level: number;
  difficulty: DifficultyLevel;
  setState(newState: GameState): void;
  updateScore(points: number): void;
  checkWinCondition(maze: Maze): boolean;
  checkGameOverCondition(): boolean;
  getFormattedScore(): string;
  onStateChange(callback: (newState: GameState, oldState: GameState) => void): void;
  onScoreUpdate(callback: (newScore: number, pointsAdded: number) => void): void;
  onDifficultyChange(callback: (newDifficulty: DifficultyLevel) => void): void;
  getGameStats(): {
    score: number;
    lives: number;
    level: number;
    state: GameState;
    difficulty: DifficultyLevel;
    difficultyName: string;
    formattedScore: string;
  };
}

// 碰撞檢測系統介面
export interface CollisionSystem {
  checkPlayerWallCollision(player: Player, maze: Maze): boolean;
  checkPlayerDotCollision(player: Player, maze: Maze): Vector2D | null;
  checkPlayerGhostCollision(player: Player, ghosts: Ghost[]): Ghost | null;
  checkPlayerPowerPelletCollision(player: Player, maze: Maze): Vector2D | null;
}