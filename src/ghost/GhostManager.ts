import { Vector2D, Direction, GhostState } from '@/types';
import { GAME_CONFIG, COLORS } from '@/config/gameConfig';
import { DifficultyConfig } from '@/config/difficultyConfig';
import { Ghost } from './Ghost';
import { PowerPelletManager } from '@/maze';

export class GhostManager {
  private ghosts: Ghost[] = [];
  private frightenedTimer: number = 0;
  private isFrightenedMode: boolean = false;
  private powerPelletManager: PowerPelletManager;
  private activeGhostCount: number = 4; // Track how many ghosts should be active

  constructor() {
    this.powerPelletManager = new PowerPelletManager();
    this.setupPowerPelletCallbacks();
    this.initializeGhosts();
  }

  private initializeGhosts(): void {
    // Create four ghosts with different colors and spawn positions
    const ghostColors = [
      COLORS.GHOST_RED,
      COLORS.GHOST_PINK,
      COLORS.GHOST_CYAN,
      COLORS.GHOST_ORANGE
    ];

    // Default spawn positions (will be updated when maze provides spawn points)
    const defaultSpawnPositions: Vector2D[] = [
      { x: GAME_CONFIG.canvas.width / 2 - 32, y: GAME_CONFIG.canvas.height / 2 - 32 },
      { x: GAME_CONFIG.canvas.width / 2, y: GAME_CONFIG.canvas.height / 2 - 32 },
      { x: GAME_CONFIG.canvas.width / 2 + 32, y: GAME_CONFIG.canvas.height / 2 - 32 },
      { x: GAME_CONFIG.canvas.width / 2, y: GAME_CONFIG.canvas.height / 2 }
    ];

    // Different initial directions for variety
    const initialDirections = [Direction.UP, Direction.LEFT, Direction.DOWN, Direction.RIGHT];

    // Always create 4 ghosts, but some may be inactive based on difficulty
    for (let i = 0; i < 4; i++) {
      const ghost = new Ghost(
        defaultSpawnPositions[i],
        ghostColors[i],
        initialDirections[i],
        i // Pass ghost ID for different behaviors
      );
      this.ghosts.push(ghost);
    }
  }

  private setupPowerPelletCallbacks(): void {
    // When power pellet activates, make ghosts frightened
    this.powerPelletManager.onActivate(() => {
      this.isFrightenedMode = true;
      this.frightenedTimer = GAME_CONFIG.ghosts.frightenedDuration;
      
      // Set all ghosts to frightened state
      for (const ghost of this.ghosts) {
        if (ghost.state !== GhostState.EATEN) {
          ghost.setState(GhostState.FRIGHTENED);
        }
      }
      
      console.log('👻 Ghosts are now frightened!');
    });

    // When power pellet deactivates, return ghosts to normal
    this.powerPelletManager.onDeactivate(() => {
      this.endFrightenedMode();
    });
  }

  public setSpawnPositions(spawnPositions: Vector2D[]): void {
    // Update ghost positions with actual spawn positions from maze
    // Only set positions for active ghosts
    for (let i = 0; i < this.activeGhostCount && i < spawnPositions.length && i < this.ghosts.length; i++) {
      this.ghosts[i].reset(spawnPositions[i]);
    }
  }

  public update(deltaTime: number, playerPosition: Vector2D, maze?: any): void {
    // Update power pellet manager
    this.powerPelletManager.update(deltaTime);
    
    // Update frightened timer (legacy support)
    if (this.isFrightenedMode) {
      this.frightenedTimer -= deltaTime;
      
      if (this.frightenedTimer <= 0) {
        this.endFrightenedMode();
      }
    }

    // Periodically switch some ghosts to scatter mode for variety
    if (Math.random() < 0.001) { // Very rarely
      for (const ghost of this.ghosts) {
        if (ghost.state === GhostState.CHASE && Math.random() < 0.3) {
          ghost.setState(GhostState.SCATTER);
        } else if (ghost.state === GhostState.SCATTER && Math.random() < 0.5) {
          ghost.setState(GhostState.CHASE);
        }
      }
    }

    // Update all active ghosts
    for (let i = 0; i < this.ghosts.length; i++) {
      const ghost = this.ghosts[i];
      // Only update ghosts that are on-screen (active)
      if (ghost.position.x >= 0 && ghost.position.y >= 0) {
        ghost.update(deltaTime, playerPosition, maze);
      }
    }
  }

  public render(context: CanvasRenderingContext2D): void {
    const isEffectEndingSoon = this.powerPelletManager.isEffectEndingSoon();
    
    for (const ghost of this.ghosts) {
      // Only render ghosts that are on-screen (active)
      if (ghost.position.x >= 0 && ghost.position.y >= 0) {
        ghost.render(context, isEffectEndingSoon);
      }
    }
  }

  public getGhosts(): Ghost[] {
    return this.ghosts;
  }

  public activateFrightenedMode(): void {
    // Activate power pellet effect
    this.powerPelletManager.activateEffect();
  }

  private endFrightenedMode(): void {
    this.isFrightenedMode = false;
    this.frightenedTimer = 0;
    
    // Return ghosts to chase state
    for (const ghost of this.ghosts) {
      if (ghost.state === GhostState.FRIGHTENED) {
        ghost.setState(GhostState.CHASE);
      }
    }
  }

  public eatGhost(ghost: Ghost): number {
    if (ghost.state === GhostState.FRIGHTENED) {
      ghost.setState(GhostState.EATEN);
      const points = GAME_CONFIG.scoring.ghostPoints;
      console.log(`👻 Ghost eaten! +${points} points`);
      return points;
    }
    return 0;
  }

  public canEatGhost(ghost: Ghost): boolean {
    return ghost.state === GhostState.FRIGHTENED;
  }

  public isGhostDangerous(ghost: Ghost): boolean {
    return ghost.state === GhostState.CHASE || ghost.state === GhostState.SCATTER;
  }

  public reset(): void {
    this.isFrightenedMode = false;
    this.frightenedTimer = 0;
    
    // Reset power pellet manager
    this.powerPelletManager.reset();
    
    // Reset ghosts based on active count
    for (let i = 0; i < this.ghosts.length; i++) {
      if (i < this.activeGhostCount) {
        // Reset active ghosts to chase state
        this.ghosts[i].setState(GhostState.CHASE);
        this.ghosts[i].setActive(true);
      } else {
        // Keep inactive ghosts disabled
        this.ghosts[i].setActive(false);
      }
    }
  }

  public isFrightened(): boolean {
    return this.isFrightenedMode;
  }

  public getFrightenedTimeRemaining(): number {
    return this.frightenedTimer;
  }

  public getPowerPelletManager(): PowerPelletManager {
    return this.powerPelletManager;
  }

  public isPowerPelletActive(): boolean {
    return this.powerPelletManager.isEffectActive();
  }

  public getPowerPelletTimeRemaining(): number {
    return this.powerPelletManager.getTimeRemaining();
  }

  public isPowerPelletEndingSoon(): boolean {
    return this.powerPelletManager.isEffectEndingSoon();
  }

  /**
   * Apply difficulty settings to ghost system
   */
  public applyDifficultySettings(difficultyConfig: DifficultyConfig): void {
    // Store the target ghost count
    this.activeGhostCount = Math.min(difficultyConfig.ghostCount, 4);
    
    // Apply speed settings to all ghosts
    for (const ghost of this.ghosts) {
      ghost.setSpeed(difficultyConfig.ghostSpeed);
      ghost.setAIParameters({
        directionChangeInterval: difficultyConfig.directionChangeInterval,
        scatterModeChance: difficultyConfig.scatterModeChance,
        aggressiveness: difficultyConfig.aggressiveness
      });
    }

    // Update power pellet duration
    this.powerPelletManager.setDuration(difficultyConfig.frightenedDuration);

    // Enable/disable ghosts based on difficulty
    for (let i = 0; i < this.ghosts.length; i++) {
      if (i < this.activeGhostCount) {
        this.ghosts[i].setActive(true);
      } else {
        this.ghosts[i].setActive(false);
      }
    }

    console.log(`👻 Applied difficulty settings to ${this.activeGhostCount} ghosts`);
  }
}