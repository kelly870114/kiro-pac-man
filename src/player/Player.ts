import { Player as IPlayer, Vector2D, Direction, Maze } from '@/types';
import { GAME_CONFIG, COLORS } from '@/config/gameConfig';
import { CollisionSystem } from '@/collision';

export class Player implements IPlayer {
  public position: Vector2D;
  public direction: Direction;
  public speed: number;
  public animationFrame: number;
  
  private nextDirection: Direction | null = null;
  private cellSize: number;
  private animationTimer: number = 0;
  private readonly animationSpeed: number;
  private collisionSystem: CollisionSystem;

  constructor(startPosition: Vector2D) {
    this.position = { ...startPosition };
    this.direction = Direction.RIGHT; // Default facing direction
    this.speed = GAME_CONFIG.player.speed;
    this.animationFrame = 0;
    this.cellSize = GAME_CONFIG.grid.cellSize;
    this.animationSpeed = GAME_CONFIG.player.animationSpeed;
    this.collisionSystem = new CollisionSystem();
  }

  public move(direction: Direction): void {
    // Store the requested direction for next valid move
    this.nextDirection = direction;
  }

  public update(deltaTime: number, maze?: Maze): void {
    // Update animation
    this.updateAnimation(deltaTime);
    
    // Try to change direction if a new direction was requested
    if (this.nextDirection && maze && this.canChangeDirection(this.nextDirection, maze)) {
      this.direction = this.nextDirection;
      this.nextDirection = null;
    }
    
    // Move in current direction
    this.updatePosition(deltaTime, maze);
  }

  private updateAnimation(deltaTime: number): void {
    this.animationTimer += deltaTime * 1000; // Convert to milliseconds
    
    // Update animation frame based on speed
    if (this.animationTimer >= (1000 / this.animationSpeed)) {
      this.animationFrame = (this.animationFrame + 1) % 4; // 4 frame animation cycle
      this.animationTimer = 0;
    }
  }

  private canChangeDirection(newDirection: Direction, maze: Maze): boolean {
    if (!maze) return true;
    
    // Calculate direction vector for the new direction
    const directionVector = this.getDirectionVector(newDirection);
    const testDistance = this.speed * 0.1; // Small test distance
    
    // Check if moving in the new direction would cause a wall collision
    return !this.collisionSystem.checkPlayerWallCollisionInDirection(
      this, 
      maze, 
      directionVector, 
      testDistance
    );
  }

  private updatePosition(deltaTime: number, maze?: Maze): void {
    if (!maze) {
      // Fallback to basic movement without collision detection
      this.updatePositionBasic(deltaTime);
      return;
    }

    const moveDistance = this.speed * deltaTime;
    const directionVector = this.getDirectionVector(this.direction);
    
    // Calculate the intended new position
    const newPosition: Vector2D = {
      x: this.position.x + directionVector.x * moveDistance,
      y: this.position.y + directionVector.y * moveDistance
    };
    
    // Check if the new position would cause a wall collision
    const tempPlayer = { ...this, position: newPosition };
    const wouldCollide = this.collisionSystem.checkPlayerWallCollision(tempPlayer as Player, maze);
    
    if (!wouldCollide) {
      // Safe to move to new position
      this.position = newPosition;
    }
    // If collision detected, player stays in current position
    
    // Keep player within canvas bounds as a safety measure
    this.position.x = Math.max(this.cellSize / 2, 
      Math.min(GAME_CONFIG.canvas.width - this.cellSize / 2, this.position.x));
    this.position.y = Math.max(this.cellSize / 2, 
      Math.min(GAME_CONFIG.canvas.height - this.cellSize / 2, this.position.y));
  }

  private updatePositionBasic(deltaTime: number): void {
    const moveDistance = this.speed * deltaTime;
    
    switch (this.direction) {
      case Direction.UP:
        this.position.y -= moveDistance;
        break;
      case Direction.DOWN:
        this.position.y += moveDistance;
        break;
      case Direction.LEFT:
        this.position.x -= moveDistance;
        break;
      case Direction.RIGHT:
        this.position.x += moveDistance;
        break;
    }
    
    // Keep player within canvas bounds (basic boundary check)
    this.position.x = Math.max(this.cellSize / 2, 
      Math.min(GAME_CONFIG.canvas.width - this.cellSize / 2, this.position.x));
    this.position.y = Math.max(this.cellSize / 2, 
      Math.min(GAME_CONFIG.canvas.height - this.cellSize / 2, this.position.y));
  }

  public render(context: CanvasRenderingContext2D): void {
    const radius = this.cellSize * 0.4; // Player size relative to cell
    const centerX = this.position.x;
    const centerY = this.position.y;
    
    // Save context for transformations
    context.save();
    
    // Translate to player position
    context.translate(centerX, centerY);
    
    // Rotate based on direction
    switch (this.direction) {
      case Direction.UP:
        context.rotate(-Math.PI / 2);
        break;
      case Direction.DOWN:
        context.rotate(Math.PI / 2);
        break;
      case Direction.LEFT:
        context.rotate(Math.PI);
        break;
      case Direction.RIGHT:
        // No rotation needed (default facing right)
        break;
    }
    
    // Draw Pac-Man with mouth animation
    this.drawPacMan(context, radius);
    
    // Restore context
    context.restore();
  }

  private drawPacMan(context: CanvasRenderingContext2D, radius: number): void {
    // Calculate mouth opening based on animation frame
    const mouthAngle = this.calculateMouthAngle();
    
    // Draw Pac-Man body (white fill with purple border)
    context.fillStyle = COLORS.WHITE;
    context.beginPath();
    
    if (mouthAngle > 0) {
      // Draw Pac-Man with mouth open
      context.arc(0, 0, radius, mouthAngle / 2, -mouthAngle / 2, false);
      context.lineTo(0, 0);
    } else {
      // Draw closed circle
      context.arc(0, 0, radius, 0, Math.PI * 2);
    }
    
    context.fill();
    
    // Draw purple outline (thinner border)
    context.strokeStyle = COLORS.KIRO_PURPLE;
    context.lineWidth = 2; // Thinner border
    context.stroke();
    
    // No eye - keep it simple and clean
  }

  private calculateMouthAngle(): number {
    // Create mouth opening animation (0 to PI/2 radians)
    const maxMouthAngle = Math.PI / 2;
    
    // Use sine wave for smooth mouth animation
    const animationProgress = (this.animationFrame / 4) * Math.PI * 2;
    const mouthOpenness = (Math.sin(animationProgress) + 1) / 2; // 0 to 1
    
    return maxMouthAngle * mouthOpenness;
  }



  // Utility methods for game logic
  public getGridPosition(): Vector2D {
    return {
      x: Math.floor(this.position.x / this.cellSize),
      y: Math.floor(this.position.y / this.cellSize)
    };
  }

  public getCenterPosition(): Vector2D {
    return { ...this.position };
  }

  public isAlignedToGrid(): boolean {
    const tolerance = 2; // pixels
    const gridX = Math.round(this.position.x / this.cellSize) * this.cellSize;
    const gridY = Math.round(this.position.y / this.cellSize) * this.cellSize;
    
    return Math.abs(this.position.x - gridX) < tolerance && 
           Math.abs(this.position.y - gridY) < tolerance;
  }

  public alignToGrid(): void {
    this.position.x = Math.round(this.position.x / this.cellSize) * this.cellSize;
    this.position.y = Math.round(this.position.y / this.cellSize) * this.cellSize;
  }

  // Reset player to initial state
  public reset(startPosition: Vector2D): void {
    this.position = { ...startPosition };
    this.direction = Direction.RIGHT;
    this.nextDirection = null;
    this.animationFrame = 0;
    this.animationTimer = 0;
  }

  // Get current direction for external systems
  public getCurrentDirection(): Direction {
    return this.direction;
  }

  public getNextDirection(): Direction | null {
    return this.nextDirection;
  }

  /**
   * Get direction vector for a given direction
   */
  private getDirectionVector(direction: Direction): Vector2D {
    switch (direction) {
      case Direction.UP:
        return { x: 0, y: -1 };
      case Direction.DOWN:
        return { x: 0, y: 1 };
      case Direction.LEFT:
        return { x: -1, y: 0 };
      case Direction.RIGHT:
        return { x: 1, y: 0 };
      default:
        return { x: 0, y: 0 };
    }
  }

  /**
   * Check for collectible collisions and return collected items
   */
  public checkCollectibleCollisions(maze: Maze): {
    dot: Vector2D | null;
    powerPellet: Vector2D | null;
  } {
    return {
      dot: this.collisionSystem.checkPlayerDotCollision(this, maze),
      powerPellet: this.collisionSystem.checkPlayerPowerPelletCollision(this, maze)
    };
  }

  /**
   * Set player speed (for difficulty adjustment)
   */
  public setSpeed(newSpeed: number): void {
    this.speed = newSpeed;
    console.log(`👤 Player speed set to: ${newSpeed}`);
  }
}