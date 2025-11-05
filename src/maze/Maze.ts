import { Vector2D, CellType, Maze as MazeInterface } from '@/types';
import { GAME_CONFIG } from '@/config/gameConfig';
import { RenderSystem } from '@/rendering/RenderSystem';
import { CollectibleManager } from './CollectibleManager';

export class Maze implements MazeInterface {
  public grid: CellType[][] = [];
  public width: number;
  public height: number;
  public dots: Vector2D[] = [];
  public powerPellets: Vector2D[] = [];
  public walls: Vector2D[] = [];
  
  private cellSize: number;
  private collectibleManager: CollectibleManager;

  constructor() {
    this.width = GAME_CONFIG.grid.cols;
    this.height = GAME_CONFIG.grid.rows;
    this.cellSize = GAME_CONFIG.grid.cellSize;
    this.collectibleManager = new CollectibleManager();
    
    // Initialize with default maze layout
    this.initializeDefaultMaze();
  }

  private initializeDefaultMaze(): void {
    // Create a simple maze layout for testing
    // This creates a border of walls with some internal structure
    this.grid = Array(this.height).fill(null).map(() => Array(this.width).fill(CellType.EMPTY));
    
    // Default maze layout - classic Pac-Man inspired with distributed ghost spawns
    const mazeLayout = [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,4,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,4,1],
      [1,3,1,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,1,3,1],
      [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
      [1,2,1,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,1,2,1],
      [1,2,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,2,1],
      [1,1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1,1],
      [0,0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0,0],
      [1,1,1,1,1,2,1,0,1,0,0,0,1,0,1,2,1,1,1,1,1],
      [0,0,0,0,0,2,0,0,1,0,5,0,1,0,0,2,0,0,0,0,0],
      [1,1,1,1,1,2,1,0,1,0,0,0,1,0,1,2,1,1,1,1,1],
      [0,0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0,0],
      [1,1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1,1],
      [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
      [1,2,1,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,1,2,1],
      [1,3,2,2,1,2,2,2,2,2,2,2,2,2,2,2,1,2,2,3,1],
      [1,4,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,4,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ];

    // Apply the maze layout to the grid
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (row < mazeLayout.length && col < mazeLayout[row].length) {
          this.grid[row][col] = mazeLayout[row][col] as CellType;
        } else {
          this.grid[row][col] = CellType.WALL;
        }
      }
    }

    // Extract collectible items and walls from the grid
    this.extractGameElements();
    
    // Initialize collectible manager with the grid
    this.collectibleManager.initializeFromGrid(this.grid);
  }

  private extractGameElements(): void {
    this.dots = [];
    this.powerPellets = [];
    this.walls = [];

    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        const cellType = this.grid[row][col];
        const position: Vector2D = {
          x: col * this.cellSize + this.cellSize / 2,
          y: row * this.cellSize + this.cellSize / 2
        };

        switch (cellType) {
          case CellType.DOT:
            this.dots.push(position);
            break;
          case CellType.POWER_PELLET:
            this.powerPellets.push(position);
            break;
          case CellType.WALL:
            this.walls.push({
              x: col * this.cellSize,
              y: row * this.cellSize
            });
            break;
        }
      }
    }
  }

  public isWall(x: number, y: number): boolean {
    // Convert pixel coordinates to grid coordinates
    const gridX = Math.floor(x / this.cellSize);
    const gridY = Math.floor(y / this.cellSize);
    
    // Check bounds
    if (gridX < 0 || gridX >= this.width || gridY < 0 || gridY >= this.height) {
      return true; // Out of bounds is considered a wall
    }
    
    return this.grid[gridY][gridX] === CellType.WALL;
  }

  public collectDot(x: number, y: number): boolean {
    const collectedItem = this.collectibleManager.collectItemAt({ x, y });
    
    if (collectedItem && collectedItem.type === CellType.DOT) {
      // Update grid
      const gridX = Math.floor(x / this.cellSize);
      const gridY = Math.floor(y / this.cellSize);
      
      if (gridX >= 0 && gridX < this.width && gridY >= 0 && gridY < this.height) {
        this.grid[gridY][gridX] = CellType.EMPTY;
      }
      
      // Update dots array for backward compatibility
      this.dots = this.collectibleManager.getActiveDots().map(item => item.position);
      
      return true;
    }
    
    return false;
  }

  public collectPowerPellet(x: number, y: number): boolean {
    const collectedItem = this.collectibleManager.collectItemAt({ x, y });
    
    if (collectedItem && collectedItem.type === CellType.POWER_PELLET) {
      // Update grid
      const gridX = Math.floor(x / this.cellSize);
      const gridY = Math.floor(y / this.cellSize);
      
      if (gridX >= 0 && gridX < this.width && gridY >= 0 && gridY < this.height) {
        this.grid[gridY][gridX] = CellType.EMPTY;
      }
      
      // Update power pellets array for backward compatibility
      this.powerPellets = this.collectibleManager.getActivePowerPellets().map(item => item.position);
      
      return true;
    }
    
    return false;
  }

  public render(context: CanvasRenderingContext2D): void {
    const renderSystem = new RenderSystem(context);
    
    // Render walls
    for (const wall of this.walls) {
      renderSystem.drawWall(wall, this.cellSize, this.cellSize);
    }
    
    // Render collectible items using the collectible manager
    this.collectibleManager.render(context);
  }

  // Utility methods for game logic
  public getTotalDots(): number {
    return this.collectibleManager.getActiveDotCount();
  }

  public getTotalPowerPellets(): number {
    return this.collectibleManager.getActivePowerPelletCount();
  }

  public isAllDotsCollected(): boolean {
    return this.collectibleManager.areAllDotsCollected();
  }

  public getPlayerSpawnPosition(): Vector2D {
    // Find player spawn position in the grid
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (this.grid[row][col] === CellType.PLAYER_SPAWN) {
          return {
            x: col * this.cellSize + this.cellSize / 2,
            y: row * this.cellSize + this.cellSize / 2
          };
        }
      }
    }
    
    // Default spawn position if not found in grid
    return {
      x: this.cellSize * 10.5,
      y: this.cellSize * 9.5
    };
  }

  public getGhostSpawnPositions(): Vector2D[] {
    const spawnPositions: Vector2D[] = [];
    
    // Find ghost spawn positions in the grid
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (this.grid[row][col] === CellType.GHOST_SPAWN) {
          spawnPositions.push({
            x: col * this.cellSize + this.cellSize / 2,
            y: row * this.cellSize + this.cellSize / 2
          });
        }
      }
    }
    
    return spawnPositions;
  }

  // Reset maze to initial state
  public reset(): void {
    this.initializeDefaultMaze();
  }

  // Get collectible manager for advanced operations
  public getCollectibleManager(): CollectibleManager {
    return this.collectibleManager;
  }
}