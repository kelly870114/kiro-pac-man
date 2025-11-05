import { GameState, GameStateManager, DifficultyLevel } from '@/types';
import { COLORS } from '@/config/gameConfig';
import { PowerPelletManager } from '@/maze';
import { getAllDifficultyConfigs } from '@/config/difficultyConfig';
import { LeaderboardManager, LeaderboardUI } from '@/leaderboard';

export interface UIElement {
  render(context: CanvasRenderingContext2D): void;
  update?(deltaTime: number): void;
}

export class UISystem {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private gameStateManager: GameStateManager;
  
  // UI Elements
  private elements: UIElement[] = [];
  
  // Leaderboard system
  private leaderboardManager: LeaderboardManager;
  private leaderboardUI: LeaderboardUI;
  
  // Animation properties
  private blinkTimer: number = 0;
  private blinkInterval: number = 500; // milliseconds
  
  constructor(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, gameStateManager: GameStateManager) {
    this.canvas = canvas;
    this.context = context;
    this.gameStateManager = gameStateManager;
    
    // Initialize leaderboard system
    this.leaderboardManager = new LeaderboardManager();
    this.leaderboardUI = new LeaderboardUI(this.leaderboardManager, canvas);
    
    this.initializeUI();
    this.setupLeaderboardCallbacks();
    this.setupCanvasClickHandler();
    console.log('🎮 UI System initialized - using HTML buttons for controls');
  }

  private initializeUI(): void {
    // Create UI elements
    this.elements = [
      new ScoreDisplay(this.gameStateManager),
      new LivesDisplay(this.gameStateManager),
      new LevelDisplay(this.gameStateManager),
      new DifficultyDisplay(this.gameStateManager),
      new GameStateDisplay(this.gameStateManager, this.canvas),
    ];
  }

  public setPowerPelletManager(powerPelletManager: PowerPelletManager): void {
    // Add power pellet effect display if not already added
    const hasEffectDisplay = this.elements.some(element => element instanceof PowerPelletEffectDisplay);
    if (!hasEffectDisplay) {
      this.elements.push(new PowerPelletEffectDisplay(powerPelletManager));
    }
  }

  public update(deltaTime: number): void {
    // Update blink timer for animated elements
    this.blinkTimer += deltaTime * 1000; // Convert to milliseconds
    if (this.blinkTimer >= this.blinkInterval * 2) {
      this.blinkTimer = 0;
    }
    
    // Update UI elements that need animation
    this.elements.forEach(element => {
      if (element.update) {
        element.update(deltaTime);
      }
    });
    
    // Update leaderboard UI
    this.leaderboardUI.update(deltaTime);
  }

  public render(): void {
    // Render all UI elements
    this.elements.forEach(element => {
      element.render(this.context);
    });
    
    // Render leaderboard
    this.leaderboardUI.render(this.context, this.gameStateManager.currentState);
  }

  public shouldBlink(): boolean {
    return this.blinkTimer < this.blinkInterval;
  }

  public destroy(): void {
    this.elements = [];
    this.leaderboardManager.destroy();
  }

  /**
   * Setup leaderboard callbacks
   */
  private setupLeaderboardCallbacks(): void {
    // Listen for game state changes to trigger leaderboard entry
    this.gameStateManager.onStateChange((newState: GameState, oldState: GameState) => {
      if ((newState === GameState.GAME_OVER || newState === GameState.VICTORY) && 
          oldState === GameState.PLAYING) {
        
        const stats = this.gameStateManager.getGameStats();
        
        // Check if score qualifies for leaderboard
        if (this.leaderboardManager.qualifiesForLeaderboard(stats.score)) {
          this.leaderboardManager.startNameInput(
            stats.score, 
            stats.level, 
            stats.difficultyName
          );
        }
      }
    });

    // Handle name submission
    this.leaderboardManager.onNameSubmitted((entry) => {
      console.log('🏆 New leaderboard entry added:', entry);
    });

    // Listen for difficulty changes to update UI display
    this.gameStateManager.onDifficultyChange((newDifficulty: DifficultyLevel) => {
      console.log('🎯 UI: Difficulty changed to:', newDifficulty);
      // Force a render update by triggering the game loop
      // The UI will automatically show the new difficulty on next render
    });
  }

  /**
   * Handle keyboard input for leaderboard name entry
   */
  public handleLeaderboardInput(event: KeyboardEvent): boolean {
    if (!this.leaderboardManager.isNameInputActive()) {
      return false;
    }

    if (event.key === 'Enter') {
      const stats = this.gameStateManager.getGameStats();
      this.leaderboardManager.submitName(stats.score, stats.level, stats.difficultyName);
      return true;
    }

    if (event.key === 'Escape') {
      this.leaderboardManager.cancelNameInput();
      return true;
    }

    if (event.key === 'Backspace') {
      this.leaderboardManager.handleNameBackspace();
      return true;
    }

    // Handle character input
    if (event.key.length === 1) {
      this.leaderboardManager.handleNameInput(event.key);
      return true;
    }

    return false;
  }

  /**
   * Get leaderboard manager for external access
   */
  public getLeaderboardManager(): LeaderboardManager {
    return this.leaderboardManager;
  }

  /**
   * Check if name input is currently active
   */
  public isNameInputActive(): boolean {
    return this.leaderboardManager.isNameInputActive();
  }

  /**
   * Setup canvas click handler for cancel button
   */
  private setupCanvasClickHandler(): void {
    this.canvas.addEventListener('click', (event) => {
      if (!this.leaderboardManager.isNameInputActive()) {
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      // Check if click is on cancel button
      if (this.leaderboardUI.isClickOnCancelButton(x, y)) {
        console.log('❌ Cancel button clicked - cancelling name input');
        this.leaderboardManager.cancelNameInput();
      }
    });
  }

  /**
   * Handle "New Game" button click during name input (cancel functionality)
   */
  public handleNewGameDuringNameInput(): boolean {
    if (this.leaderboardManager.isNameInputActive()) {
      console.log('🆕 New Game clicked during name input - cancelling name input');
      this.leaderboardManager.cancelNameInput();
      return true; // Indicate that we handled the name input cancellation
    }
    return false; // Name input was not active
  }
}

/**
 * Score display UI element
 */
class ScoreDisplay implements UIElement {
  private gameStateManager: GameStateManager;

  constructor(gameStateManager: GameStateManager) {
    this.gameStateManager = gameStateManager;
  }

  public render(context: CanvasRenderingContext2D): void {
    // Set font and color
    context.fillStyle = COLORS.WHITE;
    context.font = '16px monospace';
    context.textAlign = 'left';
    
    // Render score
    const formattedScore = this.gameStateManager.getFormattedScore();
    context.fillText(`SCORE: ${formattedScore}`, 20, 30);
  }
}

/**
 * Lives display UI element
 */
class LivesDisplay implements UIElement {
  private gameStateManager: GameStateManager;

  constructor(gameStateManager: GameStateManager) {
    this.gameStateManager = gameStateManager;
  }

  public render(context: CanvasRenderingContext2D): void {
    // Set font and color
    context.fillStyle = COLORS.WHITE;
    context.font = '16px monospace';
    context.textAlign = 'left';
    
    // Render lives text
    context.fillText(`LIVES: ${this.gameStateManager.lives}`, 20, 55);
    
    // Render life icons (small Pac-Man symbols)
    const iconSize = 12;
    const iconSpacing = 16;
    const startX = 100;
    const iconY = 55;
    
    context.fillStyle = COLORS.KIRO_PURPLE;
    for (let i = 0; i < this.gameStateManager.lives; i++) {
      const x = startX + (i * iconSpacing);
      this.renderLifeIcon(context, x, iconY - iconSize/2, iconSize);
    }
  }

  private renderLifeIcon(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    // Simple Pac-Man icon - circle with mouth
    context.beginPath();
    context.arc(x + size/2, y + size/2, size/2, 0.2 * Math.PI, 1.8 * Math.PI);
    context.lineTo(x + size/2, y + size/2);
    context.closePath();
    context.fill();
  }
}

/**
 * Level display UI element
 */
class LevelDisplay implements UIElement {
  private gameStateManager: GameStateManager;

  constructor(gameStateManager: GameStateManager) {
    this.gameStateManager = gameStateManager;
  }

  public render(context: CanvasRenderingContext2D): void {
    // Set font and color
    context.fillStyle = COLORS.WHITE;
    context.font = '16px monospace';
    context.textAlign = 'left';
    
    // Render level
    context.fillText(`LEVEL: ${this.gameStateManager.level}`, 20, 80);
  }
}

/**
 * Difficulty display UI element
 */
class DifficultyDisplay implements UIElement {
  private gameStateManager: GameStateManager;

  constructor(gameStateManager: GameStateManager) {
    this.gameStateManager = gameStateManager;
  }

  public render(context: CanvasRenderingContext2D): void {
    // Only show during gameplay states
    if (this.gameStateManager.currentState !== GameState.PLAYING && 
        this.gameStateManager.currentState !== GameState.PAUSED) {
      return;
    }

    // Set font and color
    context.fillStyle = COLORS.LIGHT_PURPLE;
    context.font = '14px monospace';
    context.textAlign = 'left';
    
    // Get difficulty info
    const stats = this.gameStateManager.getGameStats();
    context.fillText(`Difficulty: ${stats.difficultyName}`, 20, 105);
  }
}

/**
 * Game state display UI element (messages, overlays)
 */
class GameStateDisplay implements UIElement {
  private gameStateManager: GameStateManager;
  private canvas: HTMLCanvasElement;
  private blinkTimer: number = 0;
  constructor(gameStateManager: GameStateManager, canvas: HTMLCanvasElement) {
    this.gameStateManager = gameStateManager;
    this.canvas = canvas;
  }

  public update(deltaTime: number): void {
    this.blinkTimer += deltaTime * 1000;
    if (this.blinkTimer >= 1000) { // 1 second blink cycle
      this.blinkTimer = 0;
    }
  }

  public render(context: CanvasRenderingContext2D): void {
    const state = this.gameStateManager.currentState;
    console.log('🎯 UI: Rendering with state:', state);
    
    // Calculate center of game area (excluding leaderboard area)
    const gameAreaWidth = this.canvas.width - 280; // 280px is leaderboard width
    const centerX = gameAreaWidth / 2;
    const centerY = this.canvas.height / 2;

    switch (state) {
      case GameState.MENU:
        this.renderMenuState(context, centerX, centerY);
        break;
      case GameState.DIFFICULTY_SELECT:
        this.renderDifficultySelectState(context, centerX, centerY);
        break;
      case GameState.PAUSED:
        this.renderPausedState(context, centerX, centerY);
        break;
      case GameState.GAME_OVER:
        this.renderGameOverState(context, centerX, centerY);
        break;
      case GameState.VICTORY:
        this.renderVictoryState(context, centerX, centerY);
        break;
      case GameState.PLAYING:
        // No overlay for playing state
        console.log('🎯 UI: In PLAYING state, no overlay rendered');
        break;
    }
  }

  private renderMenuState(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    console.log('🎯 UI: Rendering menu state');
    
    // Semi-transparent background (only over game area, not leaderboard)
    const gameAreaWidth = this.canvas.width - 280;
    context.fillStyle = 'rgba(31, 41, 55, 0.9)';
    context.fillRect(0, 0, gameAreaWidth, this.canvas.height);

    // Kiro logo area
    this.renderKiroLogo(context, centerX, centerY - 100);

    // Game title
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.font = 'bold 32px monospace';
    context.textAlign = 'center';
    context.fillText('KIRO PAC-MAN', centerX, centerY - 20);

    // Current difficulty display
    const gameStats = this.gameStateManager.getGameStats();
    console.log('🎯 UI: Menu rendering with gameStats:', gameStats);
    context.fillStyle = COLORS.WHITE;
    context.font = '18px monospace';
    context.fillText(`Current Difficulty: ${this.getDifficultyNameInEnglish(gameStats.difficulty)}`, centerX, centerY + 20);

    // Difficulty description
    context.fillStyle = COLORS.LIGHT_PURPLE;
    context.font = '14px monospace';
    // Get difficulty description based on current difficulty
    const difficulties = getAllDifficultyConfigs();
    const currentDifficultyConfig = difficulties.find(d => d.level === gameStats.difficulty);
    if (currentDifficultyConfig) {
      context.fillText(currentDifficultyConfig.description, centerX, centerY + 45);
    }

    // Instructions
    context.fillStyle = COLORS.LIGHT_PURPLE;
    context.font = '12px monospace';
    context.fillText('Use buttons below to control the game', centerX, centerY + 80);
    context.fillText('In game: Arrow keys to move | SPACE to pause', centerX, centerY + 100);
    context.fillText('Collect all dots to win!', centerX, centerY + 120);

    // Blinking start instruction
    if (this.shouldBlink()) {
      context.fillStyle = COLORS.KIRO_PURPLE;
      context.font = 'bold 16px monospace';
      context.fillText('PRESS START GAME TO BEGIN!', centerX, centerY + 150);
    }
  }

  private getDifficultyNameInEnglish(difficulty: DifficultyLevel): string {
    const gameStats = this.gameStateManager.getGameStats();
    console.log('🎯 UI: Getting difficulty name for:', difficulty, 'Type:', typeof difficulty);
    console.log('🎯 UI: GameStats difficulty:', gameStats.difficulty);
    console.log('🎯 UI: GameStats difficultyName:', gameStats.difficultyName);
    
    switch (difficulty) {
      case DifficultyLevel.EASY: return 'Easy';
      case DifficultyLevel.MEDIUM: return 'Medium';
      case DifficultyLevel.HARD: return 'Hard';
      default: 
        console.warn('🎯 UI: Unknown difficulty:', difficulty, 'Defaulting to Medium');
        return 'Medium';
    }
  }

  private renderDifficultySelectState(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    // Semi-transparent background (only over game area, not leaderboard)
    const gameAreaWidth = this.canvas.width - 280;
    context.fillStyle = 'rgba(31, 41, 55, 0.9)';
    context.fillRect(0, 0, gameAreaWidth, this.canvas.height);

    // Title
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.font = 'bold 32px monospace';
    context.textAlign = 'center';
    context.fillText('SELECT DIFFICULTY', centerX, centerY - 80);

    // Get all difficulty configs
    const difficulties = getAllDifficultyConfigs();
    const currentDifficulty = this.gameStateManager.difficulty;

    // Render difficulty options
    difficulties.forEach((config, index) => {
      const y = centerY - 20 + (index * 60);
      const isSelected = config.level === currentDifficulty;

      // Highlight selected difficulty
      if (isSelected) {
        context.fillStyle = 'rgba(135, 74, 246, 0.3)';
        context.fillRect(centerX - 200, y - 25, 400, 50);
      }

      // Difficulty name
      context.fillStyle = isSelected ? COLORS.KIRO_PURPLE : COLORS.WHITE;
      context.font = isSelected ? 'bold 24px monospace' : '20px monospace';
      context.fillText(config.name, centerX - 100, y);

      // Difficulty description
      context.fillStyle = isSelected ? COLORS.LIGHT_PURPLE : COLORS.GRAY;
      context.font = '14px monospace';
      context.fillText(config.description, centerX - 100, y + 20);

      // Selection indicator
      if (isSelected) {
        context.fillStyle = COLORS.KIRO_PURPLE;
        context.font = 'bold 20px monospace';
        context.fillText('►', centerX - 150, y);
      }
    });

    // Instructions
    context.fillStyle = COLORS.WHITE;
    context.font = '16px monospace';
    context.fillText('Use ↑↓ keys to select difficulty', centerX, centerY + 120);
    
    if (this.shouldBlink()) {
      context.fillText('Press ENTER to confirm', centerX, centerY + 145);
    }
    
    context.fillText('Press ESC to return to menu', centerX, centerY + 170);
  }

  private renderPausedState(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    // Semi-transparent overlay (only over game area, not leaderboard)
    const gameAreaWidth = this.canvas.width - 280;
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, gameAreaWidth, this.canvas.height);

    // Pause text
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.font = 'bold 48px monospace';
    context.textAlign = 'center';
    context.fillText('PAUSED', centerX, centerY);

    // Instructions
    context.fillStyle = COLORS.WHITE;
    context.font = '18px monospace';
    
    if (this.shouldBlink()) {
      context.fillText('PRESS SPACE TO RESUME', centerX, centerY + 60);
    }
  }

  private renderGameOverState(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    // Semi-transparent background (only over game area, not leaderboard)
    const gameAreaWidth = this.canvas.width - 280;
    context.fillStyle = 'rgba(220, 38, 38, 0.2)'; // Red tint
    context.fillRect(0, 0, gameAreaWidth, this.canvas.height);

    // Game Over text
    context.fillStyle = COLORS.ORANGE;
    context.font = 'bold 48px monospace';
    context.textAlign = 'center';
    context.fillText('GAME OVER', centerX, centerY - 40);

    // Final score
    context.fillStyle = COLORS.WHITE;
    context.font = '24px monospace';
    const formattedScore = this.gameStateManager.getFormattedScore();
    context.fillText(`FINAL SCORE: ${formattedScore}`, centerX, centerY + 20);

    // Instructions
    context.font = '18px monospace';
    if (this.shouldBlink()) {
      context.fillText('CLICK NEW GAME BUTTON TO PLAY AGAIN', centerX, centerY + 80);
    }
  }

  private renderVictoryState(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    // Semi-transparent background with victory color (only over game area, not leaderboard)
    const gameAreaWidth = this.canvas.width - 280;
    context.fillStyle = 'rgba(135, 74, 246, 0.2)'; // Purple tint
    context.fillRect(0, 0, gameAreaWidth, this.canvas.height);

    // Victory text
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.font = 'bold 48px monospace';
    context.textAlign = 'center';
    context.fillText('VICTORY!', centerX, centerY - 60);

    // Congratulations
    context.fillStyle = COLORS.WHITE;
    context.font = '20px monospace';
    context.fillText('🎉 CONGRATULATIONS! 🎉', centerX, centerY - 20);

    // Final score
    context.font = '24px monospace';
    const formattedScore = this.gameStateManager.getFormattedScore();
    context.fillText(`FINAL SCORE: ${formattedScore}`, centerX, centerY + 20);

    // Level completed
    context.font = '16px monospace';
    context.fillText(`LEVEL ${this.gameStateManager.level} COMPLETED`, centerX, centerY + 50);

    // Instructions
    context.font = '18px monospace';
    if (this.shouldBlink()) {
      context.fillText('CLICK NEW GAME BUTTON TO PLAY AGAIN', centerX, centerY + 90);
    }
  }

  private renderKiroLogo(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    const pixelSize = 6;
    
    // Kiro "K" pattern in pixel art style
    const kPattern = [
      [1,0,0,0,1],
      [1,0,0,1,0],
      [1,0,1,0,0],
      [1,1,0,0,0],
      [1,0,1,0,0],
      [1,0,0,1,0],
      [1,0,0,0,1],
    ];

    context.fillStyle = COLORS.KIRO_PURPLE;
    
    for (let row = 0; row < kPattern.length; row++) {
      for (let col = 0; col < kPattern[row].length; col++) {
        if (kPattern[row][col] === 1) {
          const x = centerX - (kPattern[row].length * pixelSize) / 2 + col * pixelSize;
          const y = centerY - (kPattern.length * pixelSize) / 2 + row * pixelSize;
          context.fillRect(x, y, pixelSize, pixelSize);
        }
      }
    }
  }

  private shouldBlink(): boolean {
    return this.blinkTimer < 500; // Blink every 500ms
  }
}

/**
 * Power pellet effect display UI element
 */
class PowerPelletEffectDisplay implements UIElement {
  private powerPelletManager: PowerPelletManager;
  private flashTimer: number = 0;

  constructor(powerPelletManager: PowerPelletManager) {
    this.powerPelletManager = powerPelletManager;
  }

  public update(deltaTime: number): void {
    this.flashTimer += deltaTime * 1000;
    if (this.flashTimer >= 200) { // Flash every 200ms when ending soon
      this.flashTimer = 0;
    }
  }

  public render(context: CanvasRenderingContext2D): void {
    if (!this.powerPelletManager.isEffectActive()) return;

    const timeRemaining = this.powerPelletManager.getTimeRemaining();
    const isEndingSoon = this.powerPelletManager.isEffectEndingSoon();
    const progress = this.powerPelletManager.getEffectProgress();

    // Position in top-right area
    const x = context.canvas.width - 200;
    const y = 30;

    // Flash when ending soon
    if (isEndingSoon && this.flashTimer < 100) {
      return; // Skip rendering to create flash effect
    }

    // Draw power pellet effect indicator
    context.fillStyle = COLORS.ORANGE;
    context.font = 'bold 16px monospace';
    context.textAlign = 'left';
    context.fillText('POWER MODE!', x, y);

    // Draw timer bar
    const barWidth = 120;
    const barHeight = 8;
    const barX = x;
    const barY = y + 10;

    // Background bar
    context.fillStyle = 'rgba(255, 255, 255, 0.3)';
    context.fillRect(barX, barY, barWidth, barHeight);

    // Progress bar
    const progressWidth = barWidth * progress;
    const barColor = isEndingSoon ? COLORS.ORANGE : COLORS.KIRO_PURPLE;
    context.fillStyle = barColor;
    context.fillRect(barX, barY, progressWidth, barHeight);

    // Timer text
    const seconds = Math.ceil(timeRemaining / 1000);
    context.fillStyle = isEndingSoon ? COLORS.ORANGE : COLORS.WHITE;
    context.font = '12px monospace';
    context.fillText(`${seconds}s`, x, y + 35);

    // Add pulsing effect when ending soon
    if (isEndingSoon) {
      const pulse = Math.sin(Date.now() * 0.01) * 0.3 + 0.7;
      context.globalAlpha = pulse;
      
      // Draw warning indicator
      context.fillStyle = COLORS.ORANGE;
      context.font = 'bold 12px monospace';
      context.fillText('⚠️ ENDING SOON!', x, y + 50);
      
      context.globalAlpha = 1.0; // Reset alpha
    }
  }
}