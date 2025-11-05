import { Vector2D, Direction, GhostState, Ghost as GhostInterface, Maze } from '@/types';
import { GAME_CONFIG, COLORS } from '@/config/gameConfig';
import { CollisionSystem } from '@/collision';

export class Ghost implements GhostInterface {
  public position: Vector2D;
  public direction: Direction;
  public speed: number;
  public state: GhostState;
  public color: string;
  
  private cellSize: number;
  private lastDirection: Direction;
  private moveTimer: number = 0;
  private directionChangeInterval: number = 500; // Change direction every 0.5 seconds
  private animationTimer: number = 0;
  private animationFrame: number = 0;
  private spawnPosition: Vector2D;
  private respawnTimer: number = 0;
  private respawnDuration: number = 3000; // 3 seconds to respawn
  private ghostId: number = 0; // For different behaviors
  private collisionSystem: CollisionSystem;
  
  constructor(
    startPosition: Vector2D,
    color: string,
    initialDirection: Direction = Direction.UP,
    ghostId: number = 0
  ) {
    this.position = { ...startPosition };
    this.spawnPosition = { ...startPosition };
    this.direction = initialDirection;
    this.lastDirection = initialDirection;
    this.speed = GAME_CONFIG.ghosts.speed;
    this.state = GhostState.CHASE;
    this.color = color;
    this.cellSize = GAME_CONFIG.grid.cellSize;
    this.ghostId = ghostId;
    this.collisionSystem = new CollisionSystem();
    
    // Vary behavior timing based on ghost ID
    this.directionChangeInterval = 500 + (ghostId * 200); // 500ms, 700ms, 900ms, 1100ms
  }

  public update(deltaTime: number, playerPosition: Vector2D, maze?: Maze): void {
    const deltaTimeMs = deltaTime * 1000; // Convert to milliseconds
    
    this.moveTimer += deltaTimeMs;
    this.animationTimer += deltaTimeMs;
    
    // Update animation frame
    if (this.animationTimer >= 200) { // Change animation frame every 200ms
      this.animationFrame = (this.animationFrame + 1) % 2;
      this.animationTimer = 0;
    }
    
    // Handle respawn timer for eaten ghosts
    if (this.state === GhostState.EATEN) {
      this.respawnTimer += deltaTimeMs;
      if (this.respawnTimer >= this.respawnDuration) {
        this.respawn();
      }
    }
    
    // Update AI behavior based on current state
    this.updateAI(playerPosition, maze);
    
    // Move the ghost
    this.move(deltaTime, maze);
  }

  private updateAI(playerPosition: Vector2D, maze?: Maze): void {
    // Simple AI: periodically change direction towards player or random direction
    if (this.moveTimer >= this.directionChangeInterval) {
      this.moveTimer = 0;
      
      switch (this.state) {
        case GhostState.CHASE:
          this.chasePlayer(playerPosition, maze);
          break;
        case GhostState.SCATTER:
          this.scatterBehavior(maze);
          break;
        case GhostState.FRIGHTENED:
          this.frightenedBehavior(maze);
          break;
        case GhostState.EATEN:
          this.returnToSpawn(maze);
          break;
      }
    }
  }

  private chasePlayer(playerPosition: Vector2D, maze?: Maze): void {
    // Calculate direction towards player
    const dx = playerPosition.x - this.position.x;
    const dy = playerPosition.y - this.position.y;
    
    // Different chase behaviors based on ghost ID
    let targetDirection: Direction;
    
    switch (this.ghostId) {
      case 0: // Red ghost - direct chase
        if (Math.abs(dx) > Math.abs(dy)) {
          targetDirection = dx > 0 ? Direction.RIGHT : Direction.LEFT;
        } else {
          targetDirection = dy > 0 ? Direction.DOWN : Direction.UP;
        }
        break;
        
      case 1: // Pink ghost - ambush (target ahead of player)
        // Try to get ahead of the player
        if (Math.abs(dx) > Math.abs(dy)) {
          targetDirection = dx > 0 ? Direction.RIGHT : Direction.LEFT;
        } else {
          targetDirection = dy > 0 ? Direction.DOWN : Direction.UP;
        }
        break;
        
      case 2: // Cyan ghost - patrol behavior
        // Mix of chase and random movement
        if (Math.random() < 0.7) {
          if (Math.abs(dx) > Math.abs(dy)) {
            targetDirection = dx > 0 ? Direction.RIGHT : Direction.LEFT;
          } else {
            targetDirection = dy > 0 ? Direction.DOWN : Direction.UP;
          }
        } else {
          const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
          targetDirection = directions[Math.floor(Math.random() * directions.length)];
        }
        break;
        
      case 3: // Orange ghost - shy behavior (runs away when close)
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 100) { // Run away when close
          if (Math.abs(dx) > Math.abs(dy)) {
            targetDirection = dx > 0 ? Direction.LEFT : Direction.RIGHT;
          } else {
            targetDirection = dy > 0 ? Direction.UP : Direction.DOWN;
          }
        } else { // Chase when far
          if (Math.abs(dx) > Math.abs(dy)) {
            targetDirection = dx > 0 ? Direction.RIGHT : Direction.LEFT;
          } else {
            targetDirection = dy > 0 ? Direction.DOWN : Direction.UP;
          }
        }
        break;
        
      default:
        targetDirection = Direction.UP;
    }
    
    // Check if the target direction is valid (no wall collision)
    if (maze && !this.canMoveInDirection(targetDirection, maze)) {
      // Target direction blocked, find alternative
      const validDirections = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT]
        .filter(dir => this.canMoveInDirection(dir, maze));
      
      if (validDirections.length > 0) {
        // Prefer directions that aren't opposite to current
        const nonReverseDirections = validDirections.filter(dir => 
          !this.isOppositeDirection(dir, this.lastDirection)
        );
        
        if (nonReverseDirections.length > 0) {
          targetDirection = nonReverseDirections[Math.floor(Math.random() * nonReverseDirections.length)];
        } else {
          targetDirection = validDirections[Math.floor(Math.random() * validDirections.length)];
        }
      }
    }
    
    this.direction = targetDirection;
    this.lastDirection = targetDirection;
  }

  private scatterBehavior(maze?: Maze): void {
    // Random movement for scatter mode
    const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    
    if (maze) {
      // Only choose from valid directions
      const validDirections = directions.filter(dir => this.canMoveInDirection(dir, maze));
      
      if (validDirections.length > 0) {
        // Prefer directions that aren't opposite to current
        const nonReverseDirections = validDirections.filter(dir => 
          !this.isOppositeDirection(dir, this.lastDirection)
        );
        
        let newDirection: Direction;
        if (nonReverseDirections.length > 0 && Math.random() > 0.3) {
          newDirection = nonReverseDirections[Math.floor(Math.random() * nonReverseDirections.length)];
        } else {
          newDirection = validDirections[Math.floor(Math.random() * validDirections.length)];
        }
        
        this.direction = newDirection;
        this.lastDirection = newDirection;
      }
    } else {
      // Fallback to original behavior
      let newDirection = directions[Math.floor(Math.random() * directions.length)];
      
      while (this.isOppositeDirection(newDirection, this.lastDirection) && Math.random() > 0.3) {
        newDirection = directions[Math.floor(Math.random() * directions.length)];
      }
      
      this.direction = newDirection;
      this.lastDirection = newDirection;
    }
  }

  private frightenedBehavior(maze?: Maze): void {
    // Move away from player or randomly when frightened
    // Frightened ghosts should move more erratically and slower
    const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    
    if (maze) {
      // Only choose from valid directions
      const validDirections = directions.filter(dir => this.canMoveInDirection(dir, maze));
      
      if (validDirections.length > 0) {
        let newDirection = validDirections[Math.floor(Math.random() * validDirections.length)];
        
        // More random movement when frightened - less likely to avoid direction reversal
        const nonReverseDirections = validDirections.filter(dir => 
          !this.isOppositeDirection(dir, this.lastDirection)
        );
        
        if (nonReverseDirections.length > 0 && Math.random() > 0.8) {
          newDirection = nonReverseDirections[Math.floor(Math.random() * nonReverseDirections.length)];
        }
        
        this.direction = newDirection;
        this.lastDirection = newDirection;
      }
    } else {
      // Fallback to original behavior
      let newDirection = directions[Math.floor(Math.random() * directions.length)];
      
      while (this.isOppositeDirection(newDirection, this.lastDirection) && Math.random() > 0.8) {
        newDirection = directions[Math.floor(Math.random() * directions.length)];
      }
      
      this.direction = newDirection;
      this.lastDirection = newDirection;
    }
  }

  private returnToSpawn(maze?: Maze): void {
    // Move towards spawn position when eaten
    const dx = this.spawnPosition.x - this.position.x;
    const dy = this.spawnPosition.y - this.position.y;
    
    // Check if close enough to spawn position
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < this.cellSize / 2) {
      // Reached spawn position, start respawn timer
      this.position = { ...this.spawnPosition };
      return;
    }
    
    // Move towards spawn position
    let targetDirection: Direction;
    if (Math.abs(dx) > Math.abs(dy)) {
      targetDirection = dx > 0 ? Direction.RIGHT : Direction.LEFT;
    } else {
      targetDirection = dy > 0 ? Direction.DOWN : Direction.UP;
    }
    
    // Check if target direction is valid
    if (maze && !this.canMoveInDirection(targetDirection, maze)) {
      // Target direction blocked, find alternative path to spawn
      const validDirections = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT]
        .filter(dir => this.canMoveInDirection(dir, maze));
      
      if (validDirections.length > 0) {
        targetDirection = validDirections[Math.floor(Math.random() * validDirections.length)];
      }
    }
    
    this.direction = targetDirection;
  }

  private respawn(): void {
    // Reset ghost to normal state after respawn timer
    this.state = GhostState.CHASE;
    this.speed = GAME_CONFIG.ghosts.speed;
    this.respawnTimer = 0;
    this.position = { ...this.spawnPosition };
    console.log('👻 Ghost respawned!');
  }

  private isOppositeDirection(dir1: Direction, dir2: Direction): boolean {
    return (
      (dir1 === Direction.UP && dir2 === Direction.DOWN) ||
      (dir1 === Direction.DOWN && dir2 === Direction.UP) ||
      (dir1 === Direction.LEFT && dir2 === Direction.RIGHT) ||
      (dir1 === Direction.RIGHT && dir2 === Direction.LEFT)
    );
  }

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

  private handleWallCollision(maze: Maze): void {
    // When hitting a wall, try to find a valid direction
    const possibleDirections = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    const validDirections: Direction[] = [];
    
    for (const dir of possibleDirections) {
      if (this.canMoveInDirection(dir, maze)) {
        validDirections.push(dir);
      }
    }
    
    if (validDirections.length > 0) {
      // Prefer not to reverse direction unless necessary
      const nonReverseDirections = validDirections.filter(dir => 
        !this.isOppositeDirection(dir, this.lastDirection)
      );
      
      if (nonReverseDirections.length > 0) {
        this.direction = nonReverseDirections[Math.floor(Math.random() * nonReverseDirections.length)];
      } else {
        this.direction = validDirections[Math.floor(Math.random() * validDirections.length)];
      }
      
      this.lastDirection = this.direction;
    }
  }

  private canMoveInDirection(direction: Direction, maze: Maze): boolean {
    const directionVector = this.getDirectionVector(direction);
    const testDistance = this.speed * 0.1; // Small test distance
    
    const testPosition: Vector2D = {
      x: this.position.x + directionVector.x * testDistance,
      y: this.position.y + directionVector.y * testDistance
    };
    
    const tempGhost = { ...this, position: testPosition };
    return !this.collisionSystem.checkPlayerWallCollision(tempGhost as any, maze);
  }

  private move(deltaTime: number, maze?: Maze): void {
    if (!maze) {
      // Fallback to basic movement without collision detection
      this.moveBasic(deltaTime);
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
    const tempGhost = { ...this, position: newPosition };
    const wouldCollide = this.collisionSystem.checkPlayerWallCollision(tempGhost as any, maze);
    
    if (!wouldCollide) {
      // Safe to move to new position
      this.position = newPosition;
    } else {
      // Hit a wall, need to choose a new direction
      this.handleWallCollision(maze);
    }
    
    // Keep ghost within canvas bounds as a safety measure
    this.position.x = Math.max(this.cellSize / 2, 
      Math.min(GAME_CONFIG.canvas.width - this.cellSize / 2, this.position.x));
    this.position.y = Math.max(this.cellSize / 2, 
      Math.min(GAME_CONFIG.canvas.height - this.cellSize / 2, this.position.y));
  }

  private moveBasic(deltaTime: number): void {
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
    
    // Keep ghost within bounds
    this.position.x = Math.max(this.cellSize / 2, Math.min(GAME_CONFIG.canvas.width - this.cellSize / 2, this.position.x));
    this.position.y = Math.max(this.cellSize / 2, Math.min(GAME_CONFIG.canvas.height - this.cellSize / 2, this.position.y));
  }

  public render(context: CanvasRenderingContext2D, isEffectEndingSoon: boolean = false): void {
    const radius = this.cellSize * 0.4;
    
    // Choose color based on state
    let renderColor = this.color;
    let isFlashing = false;
    
    if (this.state === GhostState.FRIGHTENED) {
      renderColor = COLORS.GHOST_FRIGHTENED;
      // Flash when frightened time is running out (last 3 seconds)
      if (isEffectEndingSoon) {
        isFlashing = this.animationFrame === 1;
        if (isFlashing) {
          renderColor = COLORS.WHITE;
        }
      }
    }
    
    // Draw ghost body (circle top, wavy bottom)
    context.fillStyle = renderColor;
    context.beginPath();
    context.arc(this.position.x, this.position.y - radius * 0.2, radius, Math.PI, 0, false);
    
    // Draw wavy bottom
    const waveCount = 4;
    const waveWidth = (radius * 2) / waveCount;
    const baseY = this.position.y + radius * 0.8;
    
    context.lineTo(this.position.x + radius, baseY);
    
    for (let i = waveCount - 1; i >= 0; i--) {
      const x = this.position.x - radius + (i * waveWidth);
      const waveHeight = radius * 0.3;
      const waveY = baseY + (this.animationFrame === 0 ? waveHeight : -waveHeight) * (i % 2 === 0 ? 1 : -1);
      
      context.lineTo(x + waveWidth / 2, waveY);
      context.lineTo(x, baseY);
    }
    
    context.lineTo(this.position.x - radius, baseY);
    context.closePath();
    context.fill();
    
    // Don't draw eyes if eaten (just return to spawn)
    if (this.state === GhostState.EATEN) {
      // Draw simple eyes for eaten ghost
      context.fillStyle = COLORS.WHITE;
      const eyeSize = radius * 0.2;
      context.fillRect(this.position.x - radius * 0.3 - eyeSize/2, this.position.y - radius * 0.3 - eyeSize/2, eyeSize, eyeSize);
      context.fillRect(this.position.x + radius * 0.3 - eyeSize/2, this.position.y - radius * 0.3 - eyeSize/2, eyeSize, eyeSize);
      return;
    }
    
    // Draw eyes
    const eyeRadius = radius * 0.15;
    const eyeOffsetX = radius * 0.3;
    const eyeOffsetY = -radius * 0.2;
    
    // Left eye
    context.fillStyle = COLORS.WHITE;
    context.beginPath();
    context.arc(this.position.x - eyeOffsetX, this.position.y + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    context.fill();
    
    // Right eye
    context.beginPath();
    context.arc(this.position.x + eyeOffsetX, this.position.y + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    context.fill();
    
    // Eye pupils (direction-based) - don't show pupils when frightened
    if (this.state !== GhostState.FRIGHTENED) {
      const pupilRadius = eyeRadius * 0.6;
      let pupilOffsetX = 0;
      let pupilOffsetY = 0;
      
      switch (this.direction) {
        case Direction.LEFT:
          pupilOffsetX = -eyeRadius * 0.3;
          break;
        case Direction.RIGHT:
          pupilOffsetX = eyeRadius * 0.3;
          break;
        case Direction.UP:
          pupilOffsetY = -eyeRadius * 0.3;
          break;
        case Direction.DOWN:
          pupilOffsetY = eyeRadius * 0.3;
          break;
      }
      
      context.fillStyle = COLORS.BLACK;
      
      // Left pupil
      context.beginPath();
      context.arc(
        this.position.x - eyeOffsetX + pupilOffsetX,
        this.position.y + eyeOffsetY + pupilOffsetY,
        pupilRadius,
        0,
        Math.PI * 2
      );
      context.fill();
      
      // Right pupil
      context.beginPath();
      context.arc(
        this.position.x + eyeOffsetX + pupilOffsetX,
        this.position.y + eyeOffsetY + pupilOffsetY,
        pupilRadius,
        0,
        Math.PI * 2
      );
      context.fill();
    } else {
      // Draw frightened face (wavy mouth)
      context.strokeStyle = COLORS.BLACK;
      context.lineWidth = 2;
      context.beginPath();
      const mouthY = this.position.y + radius * 0.1;
      const mouthWidth = radius * 0.8;
      
      context.moveTo(this.position.x - mouthWidth/2, mouthY);
      for (let i = 0; i < 3; i++) {
        const x = this.position.x - mouthWidth/2 + (i * mouthWidth/3);
        const nextX = x + mouthWidth/3;
        const waveY = mouthY + (i % 2 === 0 ? 5 : -5);
        context.quadraticCurveTo(x + mouthWidth/6, waveY, nextX, mouthY);
      }
      context.stroke();
    }
  }

  // State management methods
  public setState(newState: GhostState): void {
    const oldState = this.state;
    this.state = newState;
    
    // Adjust speed based on state
    switch (newState) {
      case GhostState.FRIGHTENED:
        this.speed = GAME_CONFIG.ghosts.speed * 0.5; // Slower when frightened
        break;
      case GhostState.EATEN:
        this.speed = GAME_CONFIG.ghosts.speed * 1.5; // Faster when returning
        this.respawnTimer = 0; // Reset respawn timer when eaten
        break;
      default:
        this.speed = GAME_CONFIG.ghosts.speed;
        break;
    }
    
    // Log state changes for debugging
    if (oldState !== newState) {
      console.log(`👻 Ghost state changed: ${oldState} → ${newState}`);
    }
  }

  public reset(spawnPosition: Vector2D): void {
    this.position = { ...spawnPosition };
    this.spawnPosition = { ...spawnPosition };
    this.state = GhostState.CHASE;
    this.speed = GAME_CONFIG.ghosts.speed;
    this.direction = Direction.UP;
    this.lastDirection = Direction.UP;
    this.moveTimer = 0;
    this.animationTimer = 0;
    this.animationFrame = 0;
    this.respawnTimer = 0;
  }

  /**
   * Set ghost speed (for difficulty adjustment)
   */
  public setSpeed(newSpeed: number): void {
    this.speed = newSpeed;
  }

  /**
   * Set AI parameters (for difficulty adjustment)
   */
  public setAIParameters(params: {
    directionChangeInterval: number;
    scatterModeChance: number;
    aggressiveness: number;
  }): void {
    this.directionChangeInterval = params.directionChangeInterval;
    // Store other parameters for use in AI logic
    // These could be used to modify behavior in update method
  }

  /**
   * Set ghost active/inactive (for difficulty adjustment)
   */
  public setActive(active: boolean): void {
    if (!active) {
      // Move ghost off-screen or make invisible
      this.position = { x: -100, y: -100 };
      this.state = GhostState.EATEN; // Effectively disable
    } else {
      // Reset to spawn position
      this.position = { ...this.spawnPosition };
      this.state = GhostState.CHASE;
    }
  }
}