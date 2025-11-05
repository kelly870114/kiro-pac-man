import { Vector2D, CollisionSystem as ICollisionSystem, Player, Maze } from '@/types';
import { Ghost } from '@/ghost';
import { GAME_CONFIG } from '@/config/gameConfig';

export class CollisionSystem implements ICollisionSystem {
  private cellSize: number;
  private collisionTolerance: number;

  constructor() {
    this.cellSize = GAME_CONFIG.grid.cellSize;
    this.collisionTolerance = this.cellSize * 0.4; // Player collision radius
  }

  /**
   * Check if player would collide with walls at the given position
   */
  public checkPlayerWallCollision(player: Player, maze: Maze): boolean {
    const playerRadius = this.collisionTolerance;
    const position = player.position;

    // Check collision at player's current position with some padding
    const checkPoints = [
      { x: position.x - playerRadius, y: position.y - playerRadius }, // Top-left
      { x: position.x + playerRadius, y: position.y - playerRadius }, // Top-right
      { x: position.x - playerRadius, y: position.y + playerRadius }, // Bottom-left
      { x: position.x + playerRadius, y: position.y + playerRadius }, // Bottom-right
      { x: position.x, y: position.y - playerRadius }, // Top-center
      { x: position.x, y: position.y + playerRadius }, // Bottom-center
      { x: position.x - playerRadius, y: position.y }, // Left-center
      { x: position.x + playerRadius, y: position.y }  // Right-center
    ];

    // Check if any of the check points are in a wall
    for (const point of checkPoints) {
      if (maze.isWall(point.x, point.y)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if player would collide with walls when moving in a specific direction
   */
  public checkPlayerWallCollisionInDirection(
    player: Player, 
    maze: Maze, 
    direction: Vector2D, 
    distance: number
  ): boolean {
    // Calculate the future position
    const futurePosition: Vector2D = {
      x: player.position.x + direction.x * distance,
      y: player.position.y + direction.y * distance
    };

    // Create a temporary player object with the future position
    const tempPlayer = {
      ...player,
      position: futurePosition
    };

    return this.checkPlayerWallCollision(tempPlayer as Player, maze);
  }

  /**
   * Check collision between player and dots, return the dot position if collected
   */
  public checkPlayerDotCollision(player: Player, maze: Maze): Vector2D | null {
    const playerPosition = player.position;
    
    // Try to collect a dot at the player's position using maze's collectDot method
    const collected = maze.collectDot(playerPosition.x, playerPosition.y);
    
    if (collected) {
      return playerPosition;
    }
    
    return null;
  }

  /**
   * Check collision between player and power pellets, return the pellet position if collected
   */
  public checkPlayerPowerPelletCollision(player: Player, maze: Maze): Vector2D | null {
    const playerPosition = player.position;
    
    // Try to collect a power pellet at the player's position using maze's collectPowerPellet method
    const collected = maze.collectPowerPellet(playerPosition.x, playerPosition.y);
    
    if (collected) {
      return playerPosition;
    }
    
    return null;
  }

  /**
   * Check collision between player and ghosts
   */
  public checkPlayerGhostCollision(player: Player, ghosts: Ghost[]): Ghost | null {
    const playerRadius = this.collisionTolerance;
    const ghostRadius = this.cellSize * 0.4; // Similar size to player
    
    for (const ghost of ghosts) {
      const distance = CollisionSystem.getDistance(player.position, ghost.position);
      
      if (distance <= (playerRadius + ghostRadius)) {
        return ghost;
      }
    }
    
    return null;
  }

  /**
   * Utility function to calculate distance between two points
   */
  public static getDistance(pos1: Vector2D, pos2: Vector2D): number {
    return Math.sqrt(
      Math.pow(pos2.x - pos1.x, 2) + Math.pow(pos2.y - pos1.y, 2)
    );
  }

  /**
   * Utility function to check if two circular objects are colliding
   */
  public static areCirclesColliding(
    pos1: Vector2D, 
    radius1: number, 
    pos2: Vector2D, 
    radius2: number
  ): boolean {
    const distance = this.getDistance(pos1, pos2);
    return distance <= (radius1 + radius2);
  }

  /**
   * Utility function to check if a point is within a rectangular area
   */
  public static isPointInRectangle(
    point: Vector2D, 
    rectPos: Vector2D, 
    width: number, 
    height: number
  ): boolean {
    return point.x >= rectPos.x && 
           point.x <= rectPos.x + width &&
           point.y >= rectPos.y && 
           point.y <= rectPos.y + height;
  }

  /**
   * Get the grid position from pixel coordinates
   */
  public getGridPosition(position: Vector2D): Vector2D {
    return {
      x: Math.floor(position.x / this.cellSize),
      y: Math.floor(position.y / this.cellSize)
    };
  }

  /**
   * Get pixel position from grid coordinates
   */
  public getPixelPosition(gridPosition: Vector2D): Vector2D {
    return {
      x: gridPosition.x * this.cellSize + this.cellSize / 2,
      y: gridPosition.y * this.cellSize + this.cellSize / 2
    };
  }

  /**
   * Check if a position is aligned to the grid within tolerance
   */
  public isAlignedToGrid(position: Vector2D, tolerance: number = 2): boolean {
    const gridX = Math.round(position.x / this.cellSize) * this.cellSize;
    const gridY = Math.round(position.y / this.cellSize) * this.cellSize;
    
    return Math.abs(position.x - gridX) < tolerance && 
           Math.abs(position.y - gridY) < tolerance;
  }

  /**
   * Snap a position to the nearest grid alignment
   */
  public snapToGrid(position: Vector2D): Vector2D {
    return {
      x: Math.round(position.x / this.cellSize) * this.cellSize,
      y: Math.round(position.y / this.cellSize) * this.cellSize
    };
  }
}