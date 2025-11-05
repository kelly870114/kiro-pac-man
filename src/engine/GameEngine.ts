import { GameEngine as IGameEngine, GameState, DifficultyLevel } from '@/types';
import { GAME_CONFIG } from '@/config/gameConfig';
import { TimeUtils } from '@/utils';
import { Maze } from '@/maze';
import { Player } from '@/player';
import { InputManager, getInputManager } from '@/input';
import { GameStateManager } from '@/gamestate';
import { UISystem } from '@/ui';
import { GhostManager } from '@/ghost';
import { CollisionSystem } from '@/collision';

export class GameEngine implements IGameEngine {
  public canvas: HTMLCanvasElement;
  public context: CanvasRenderingContext2D;
  
  private lastFrameTime: number = 0;
  private animationFrameId: number | null = null;
  private isRunning: boolean = false;
  
  // Game loop timing
  private readonly targetFPS = 60;
  private readonly frameTime = 1000 / this.targetFPS; // 16.67ms per frame
  private accumulator = 0;

  // Game systems
  private maze!: Maze;
  private player!: Player;
  private inputManager!: InputManager;
  private gameStateManager!: GameStateManager;
  private uiSystem!: UISystem;
  private ghostManager!: GhostManager;
  private collisionSystem!: CollisionSystem;

  constructor(canvasId: string = 'gameCanvas') {
    // Initialize canvas
    this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!this.canvas) {
      throw new Error(`Canvas element with id "${canvasId}" not found`);
    }

    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to get Canvas 2D context');
    }
    this.context = context;

    this.initializeCanvas();
    this.setupEventListeners();
    this.initializeGameSystems();
  }

  private initializeCanvas(): void {
    // Set canvas dimensions
    this.canvas.width = GAME_CONFIG.canvas.width;
    this.canvas.height = GAME_CONFIG.canvas.height;

    // Configure rendering context for pixel-perfect graphics
    this.context.imageSmoothingEnabled = false;
    this.context.textAlign = 'center';
    this.context.textBaseline = 'middle';
  }

  private setupEventListeners(): void {
    // Handle window focus/blur for pause functionality
    window.addEventListener('blur', () => {
      if (this.gameStateManager && this.gameStateManager.currentState === GameState.PLAYING) {
        this.pause();
      }
    });

    // Handle visibility change
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.gameStateManager && this.gameStateManager.currentState === GameState.PLAYING) {
        this.pause();
      }
    });
  }

  private initializeGameSystems(): void {
    // Initialize game state manager
    this.gameStateManager = new GameStateManager();
    console.log('🎯 Game state manager initialized');
    
    // Initialize maze system
    this.maze = new Maze();
    console.log('🗺️ Maze system initialized');
    
    // Initialize input manager
    this.inputManager = getInputManager();
    console.log('🎮 Input system initialized');
    
    // Initialize collision system
    this.collisionSystem = new CollisionSystem();
    console.log('💥 Collision system initialized');
    
    // Initialize player at spawn position
    const playerSpawnPosition = this.maze.getPlayerSpawnPosition();
    this.player = new Player(playerSpawnPosition);
    console.log('👤 Player system initialized');
    
    // Initialize ghost system
    this.ghostManager = new GhostManager();
    const ghostSpawnPositions = this.maze.getGhostSpawnPositions();
    console.log(`👻 Found ${ghostSpawnPositions.length} ghost spawn positions:`, ghostSpawnPositions);
    
    if (ghostSpawnPositions.length > 0) {
      this.ghostManager.setSpawnPositions(ghostSpawnPositions);
    } else {
      console.log('⚠️ No ghost spawn positions found in maze, using default positions');
    }
    console.log('👻 Ghost system initialized');
    
    // Initialize UI system
    this.uiSystem = new UISystem(this.canvas, this.context, this.gameStateManager);
    
    // Connect power pellet manager to UI system
    const powerPelletManager = this.ghostManager.getPowerPelletManager();
    this.uiSystem.setPowerPelletManager(powerPelletManager);
    
    console.log('🖥️ UI system initialized');
    
    // Start the render loop immediately (even in MENU state)
    this.startRenderLoop();
  }

  /**
   * Start the render loop (separate from game logic loop)
   */
  private startRenderLoop(): void {
    this.lastFrameTime = TimeUtils.now();
    this.renderLoop();
  }

  /**
   * Render loop that runs continuously
   */
  private renderLoop(): void {
    // Always render, regardless of game state
    this.render();
    
    // Schedule next frame
    requestAnimationFrame(() => this.renderLoop());
  }

  public start(): void {
    console.log(`🎮 Attempting to start game. Current state: ${this.gameStateManager.currentState}`);
    
    if (this.gameStateManager.currentState === GameState.MENU || 
        this.gameStateManager.currentState === GameState.DIFFICULTY_SELECT ||
        this.gameStateManager.currentState === GameState.GAME_OVER ||
        this.gameStateManager.currentState === GameState.VICTORY) {
      
      // Reset game world when starting from game over or victory states
      if (this.gameStateManager.currentState === GameState.GAME_OVER || 
          this.gameStateManager.currentState === GameState.VICTORY) {
        console.log('🔄 Resetting game world for new game...');
        
        // Reset game systems
        this.maze.reset();
        
        // Reset player to spawn position
        const playerSpawnPosition = this.maze.getPlayerSpawnPosition();
        this.player.reset(playerSpawnPosition);
        
        // Reset ghost system
        this.ghostManager.reset();
        const ghostSpawnPositions = this.maze.getGhostSpawnPositions();
        if (ghostSpawnPositions.length > 0) {
          this.ghostManager.setSpawnPositions(ghostSpawnPositions);
        }
      }
      
      // Apply difficulty settings before starting
      this.applyDifficultySettings();
      
      this.gameStateManager.startGame();
      this.isRunning = true;
      this.lastFrameTime = TimeUtils.now();
      this.gameLogicLoop();
      console.log(`🎮 Game Engine Started! New state: ${this.gameStateManager.currentState}`);
    } else {
      console.log(`🎮 Cannot start game from state: ${this.gameStateManager.currentState}`);
    }
  }

  public pause(): void {
    if (this.gameStateManager.currentState === GameState.PLAYING) {
      this.gameStateManager.pauseGame();
      this.isRunning = false;
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      console.log('⏸️ Game Engine Paused');
    } else if (this.gameStateManager.currentState === GameState.PAUSED) {
      this.gameStateManager.pauseGame(); // This will toggle back to PLAYING
      this.isRunning = true;
      this.lastFrameTime = TimeUtils.now();
      this.gameLogicLoop();
      console.log('▶️ Game Engine Resumed');
    }
  }

  public reset(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.accumulator = 0;
    
    // Reset game state manager
    this.gameStateManager.reset();
    
    // Reset game systems
    this.maze.reset();
    
    // Reset player to spawn position
    const playerSpawnPosition = this.maze.getPlayerSpawnPosition();
    this.player.reset(playerSpawnPosition);
    
    // Reset ghost system
    this.ghostManager.reset();
    const ghostSpawnPositions = this.maze.getGhostSpawnPositions();
    if (ghostSpawnPositions.length > 0) {
      this.ghostManager.setSpawnPositions(ghostSpawnPositions);
    }
    
    // Re-apply difficulty settings after reset to ensure correct ghost count
    this.applyDifficultySettings();
    
    console.log('🔄 Game Engine Reset');
  }

  /**
   * Game logic loop (only runs when game is active)
   */
  private gameLogicLoop(): void {
    if (!this.isRunning) return;

    const currentTime = TimeUtils.now();
    const deltaTime = TimeUtils.deltaTime(this.lastFrameTime, currentTime);
    this.lastFrameTime = currentTime;

    // Fixed timestep game loop with accumulator
    this.accumulator += deltaTime * 1000; // Convert to milliseconds

    // Update game logic at fixed intervals
    while (this.accumulator >= this.frameTime) {
      this.update(this.frameTime / 1000); // Convert back to seconds for update
      this.accumulator -= this.frameTime;
    }

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(() => this.gameLogicLoop());
  }

  public update(deltaTime: number): void {
    // Update UI system
    this.uiSystem.update(deltaTime);
    
    // Update game logic based on current state
    switch (this.gameStateManager.currentState) {
      case GameState.PLAYING:
        this.updateGameplay(deltaTime);
        break;
      case GameState.MENU:
        this.updateMenu(deltaTime);
        break;
      case GameState.PAUSED:
        // No updates during pause
        break;
      case GameState.GAME_OVER:
        this.updateGameOver(deltaTime);
        break;
      case GameState.VICTORY:
        this.updateVictory(deltaTime);
        break;
    }
  }

  private updateGameplay(deltaTime: number): void {
    // Handle input
    this.handleInput();
    
    // Update input manager key states for next frame
    this.inputManager.updateKeyStates();
    
    // Update player with maze for collision detection
    this.player.update(deltaTime, this.maze);
    
    // Update ghosts
    this.ghostManager.update(deltaTime, this.player.position, this.maze);
    
    // Check for collectible collisions and update score
    this.handleCollectibleCollisions();
    
    // Check for ghost collisions
    this.handleGhostCollisions();
    
    // Check win condition using game state manager
    this.gameStateManager.checkWinCondition(this.maze);
  }

  private updateMenu(_deltaTime: number): void {
    // Menu animations or effects can be added here
  }

  private updateGameOver(_deltaTime: number): void {
    // Game over screen animations
  }

  private updateVictory(_deltaTime: number): void {
    // Victory screen animations
  }

  private handleInput(): void {
    const currentState = this.gameStateManager.currentState;

    // Only handle player movement during gameplay - all other controls are now HTML buttons
    if (currentState === GameState.PLAYING) {
      const direction = this.inputManager.getDirection();
      if (direction) {
        this.player.move(direction);
      }
      
      // Keep pause functionality for convenience
      if (this.inputManager.isSpacePressed()) {
        this.pause();
        return;
      }
      
      // Test: Press G to trigger game over (for testing restart functionality)
      if (this.inputManager.keys.get('KeyG')) {
        console.log('🧪 Test: Triggering game over with G key');
        this.gameStateManager.setState(GameState.GAME_OVER);
        return;
      }
    }
    
    // Handle pause/resume (only during paused state)
    if (currentState === GameState.PAUSED && this.inputManager.isSpacePressed()) {
      this.pause();
      return;
    }
  }

  /**
   * Handle keyboard input for the entire game (including leaderboard)
   */
  public handleKeyboardInput(event: KeyboardEvent): void {
    // First check if leaderboard needs to handle the input
    if (this.uiSystem.handleLeaderboardInput(event)) {
      return; // Leaderboard handled the input
    }

    // Handle other game inputs here if needed
    // (Currently most inputs are handled through HTML buttons)
  }

  public render(): void {
    // Clear canvas with background color
    this.context.fillStyle = GAME_CONFIG.colors.background;
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Render game world for playing and paused states
    if (this.gameStateManager.currentState === GameState.PLAYING || 
        this.gameStateManager.currentState === GameState.PAUSED) {
      this.renderGameplay();
    }

    // Render UI system (handles all state-specific overlays)
    this.uiSystem.render();
  }



  private renderGameplay(): void {
    // Render the maze
    this.maze.render(this.context);
    
    // Render the ghosts
    this.ghostManager.render(this.context);
    
    // Render the player
    this.player.render(this.context);
  }





  // Getters for game state management
  public getGameState(): GameState {
    return this.gameStateManager.currentState;
  }

  public setGameState(state: GameState): void {
    this.gameStateManager.setState(state);
  }

  public isGameRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Handle collectible collisions and update score
   */
  private handleCollectibleCollisions(): void {
    const collisions = this.player.checkCollectibleCollisions(this.maze);
    
    // Handle dot collection
    if (collisions.dot) {
      this.gameStateManager.updateScore(GAME_CONFIG.scoring.dotPoints);
      // Check for extra life
      this.gameStateManager.checkExtraLifeScore();
    }
    
    // Handle power pellet collection
    if (collisions.powerPellet) {
      this.gameStateManager.updateScore(GAME_CONFIG.scoring.powerPelletPoints);
      // Activate frightened mode for ghosts using new power pellet system
      this.ghostManager.activateFrightenedMode();
      console.log('⚡ Power pellet collected! Ghosts are now vulnerable!');
    }
  }

  /**
   * Handle ghost collisions
   */
  private handleGhostCollisions(): void {
    const ghosts = this.ghostManager.getGhosts();
    const collidedGhost = this.collisionSystem.checkPlayerGhostCollision(this.player, ghosts);
    
    if (collidedGhost) {
      console.log(`💥 Collision detected! Ghost state: ${collidedGhost.state}`);
      
      // Check if ghost can be eaten (is frightened)
      if (this.ghostManager.canEatGhost(collidedGhost)) {
        const points = this.ghostManager.eatGhost(collidedGhost);
        this.gameStateManager.updateScore(points);
        console.log(`⚡ Ghost eaten for ${points} points!`);
      } else if (this.ghostManager.isGhostDangerous(collidedGhost)) {
        // Player dies - lose a life and check for game over
        console.log('💀 Player caught by ghost!');
        this.gameStateManager.loseLife();
        
        // If still have lives, reset positions
        if (this.gameStateManager.lives > 0) {
          this.resetPlayerAndGhosts();
        }
      } else {
        console.log(`👻 Collision with ghost in state ${collidedGhost.state} - no effect`);
      }
    }
  }

  /**
   * Reset player and ghost positions after death
   */
  private resetPlayerAndGhosts(): void {
    // Reset player to spawn position
    const playerSpawnPosition = this.maze.getPlayerSpawnPosition();
    this.player.reset(playerSpawnPosition);
    
    // Reset ghosts to their spawn positions
    this.ghostManager.reset();
    const ghostSpawnPositions = this.maze.getGhostSpawnPositions();
    if (ghostSpawnPositions.length > 0) {
      this.ghostManager.setSpawnPositions(ghostSpawnPositions);
    }
  }

  /**
   * Get current score
   */
  public getScore(): number {
    return this.gameStateManager.score;
  }

  /**
   * Update score (for external systems)
   */
  public updateScore(points: number): void {
    this.gameStateManager.updateScore(points);
  }

  /**
   * Get game state manager for external access
   */
  public getGameStateManager(): GameStateManager {
    return this.gameStateManager;
  }

  /**
   * Handle "New Game" button click during name input
   */
  public handleNewGameDuringNameInput(): boolean {
    return this.uiSystem.handleNewGameDuringNameInput();
  }

  /**
   * Cycle through difficulty levels
   * Only allowed when game is not in progress
   */
  public cycleDifficulty(direction: number): boolean {
    // Check if difficulty change is allowed
    const currentState = this.gameStateManager.currentState;
    const allowedStates = [GameState.MENU, GameState.DIFFICULTY_SELECT, GameState.GAME_OVER, GameState.VICTORY];
    
    if (!allowedStates.includes(currentState)) {
      console.warn('🚫 Cannot change difficulty during gameplay');
      return false;
    }

    const difficulties = [DifficultyLevel.EASY, DifficultyLevel.MEDIUM, DifficultyLevel.HARD];
    const currentIndex = difficulties.indexOf(this.gameStateManager.difficulty);
    let newIndex = currentIndex + direction;
    
    // Wrap around
    if (newIndex < 0) {
      newIndex = difficulties.length - 1;
    } else if (newIndex >= difficulties.length) {
      newIndex = 0;
    }
    
    this.gameStateManager.setDifficulty(difficulties[newIndex]);
    this.applyDifficultySettings();
    return true;
  }

  /**
   * Check if difficulty can be changed based on current game state
   */
  public canChangeDifficulty(): boolean {
    const currentState = this.gameStateManager.currentState;
    const allowedStates = [GameState.MENU, GameState.DIFFICULTY_SELECT, GameState.GAME_OVER, GameState.VICTORY];
    return allowedStates.includes(currentState);
  }

  /**
   * Apply difficulty settings to game systems
   */
  private applyDifficultySettings(): void {
    const difficultyConfig = this.gameStateManager.difficultyConfig;
    
    // Apply to player
    this.player.setSpeed(difficultyConfig.playerSpeed);
    
    // Apply to ghosts
    this.ghostManager.applyDifficultySettings(difficultyConfig);
    
    console.log(`🎯 Applied difficulty settings: ${difficultyConfig.name}`);
  }

  // Cleanup method
  public destroy(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    // Remove event listeners
    window.removeEventListener('blur', this.pause);
    document.removeEventListener('visibilitychange', this.pause);
    
    // Cleanup input manager
    this.inputManager.destroy();
    
    // Cleanup game state manager
    this.gameStateManager.destroy();
    
    // Cleanup UI system
    this.uiSystem.destroy();
    
    // Reset ghost manager
    this.ghostManager.reset();
  }
}