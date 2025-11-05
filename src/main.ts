// Kiro Pac-Man Game Main Entry
import { GameEngine } from '@/engine/GameEngine';
import { GameState } from '@/types';

console.log('🎮 Kiro Pac-Man Game Starting...');

class GameApp {
  private gameEngine: GameEngine;

  constructor() {
    // Initialize game engine
    this.gameEngine = new GameEngine('gameCanvas');

    // Expose game engine to window for UI system access
    (window as any).gameEngine = this.gameEngine;

    this.setupEventListeners();
    this.setupUIControls();
    
    // Start with initial render
    this.gameEngine.render();
  }

  private setupEventListeners(): void {
    // Keyboard controls
    document.addEventListener('keydown', (event) => this.handleKeyDown(event));
  }

  private setupUIControls(): void {
    // Game control buttons
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const resetBtn = document.getElementById('resetBtn');
    const difficultyBtn = document.getElementById('difficultyBtn');

    startBtn?.addEventListener('click', () => {
      console.log('🎮 Start button clicked');
      const currentState = this.gameEngine.getGameState();
      
      // Only allow starting from MENU state
      if (currentState === GameState.MENU) {
        this.gameEngine.start();
        this.updateGameStatus('GAME PLAYING');
        this.updateButtonStates();
      } else {
        console.log('🚫 Cannot start game from state:', currentState);
        this.showStartGameBlocked();
      }
    });

    pauseBtn?.addEventListener('click', () => {
      console.log('⏸️ Pause button clicked');
      const currentState = this.gameEngine.getGameState();
      
      // Only allow pause/resume during PLAYING or PAUSED states
      if (currentState === GameState.PLAYING || currentState === GameState.PAUSED) {
        this.gameEngine.pause();
        const newState = this.gameEngine.getGameState();
        this.updateGameStatus(newState === GameState.PAUSED ? 'GAME PAUSED' : 'GAME PLAYING');
        this.updateButtonStates();
      } else {
        console.log('🚫 Cannot pause from state:', currentState);
        this.showPauseBlocked();
      }
    });

    // NEW GAME button - returns to menu from any state
    resetBtn?.addEventListener('click', () => {
      console.log('🆕 New Game button clicked');
      
      // First check if name input is active and handle cancellation
      const nameInputCancelled = this.gameEngine.handleNewGameDuringNameInput();
      if (nameInputCancelled) {
        console.log('🆕 Name input cancelled, not resetting game');
        return; // Don't reset the game, just cancel the name input
      }
      
      const state = this.gameEngine.getGameState();
      console.log('🆕 Current state:', state);
      
      this.gameEngine.reset();
      this.updateGameStatus('READY TO PLAY');
      
      // Update score display to reflect the reset score
      const gameStateManager = this.gameEngine.getGameStateManager();
      this.updateScore(gameStateManager.score);
      
      // Update button states after reset
      this.updateButtonStates();
      
      console.log('🆕 Game reset to menu state');
    });

    difficultyBtn?.addEventListener('click', () => {
      console.log('🎯 Difficulty button clicked');
      const success = this.gameEngine.cycleDifficulty(1);
      if (success) {
        this.updateDifficultyButton();
      } else {
        // Show visual feedback that difficulty cannot be changed
        this.showDifficultyChangeBlocked();
      }
    });

    // Initialize difficulty button text and score display
    this.updateDifficultyButton();
    
    // Get game state manager for event listeners and initialization
    const gameStateManager = this.gameEngine.getGameStateManager();
    
    // Initialize score display
    this.updateScore(gameStateManager.score);

    // Listen for game state changes to update button states
    gameStateManager.onStateChange(() => {
      this.updateDifficultyButton();
      this.updateButtonStates();
    });

    // Listen for score updates to sync the header score display
    gameStateManager.onScoreUpdate((newScore: number) => {
      this.updateScore(newScore);
    });

    // Listen for difficulty changes to update button
    gameStateManager.onDifficultyChange(() => {
      console.log('🎯 Main: Difficulty changed, updating button');
      this.updateDifficultyButton();
    });

    // Initialize button states
    this.updateButtonStates();
  }

  private updateDifficultyButton(): void {
    const difficultyBtn = document.getElementById('difficultyBtn');
    if (difficultyBtn && this.gameEngine) {
      const gameStateManager = this.gameEngine.getGameStateManager();
      const stats = gameStateManager.getGameStats();
      const canChange = this.gameEngine.canChangeDifficulty();
      
      console.log('🎯 Button: Updating difficulty button with stats:', stats);
      console.log('🎯 Button: difficulty =', stats.difficulty, 'difficultyName =', stats.difficultyName);
      
      difficultyBtn.textContent = `DIFFICULTY: ${stats.difficultyName.toUpperCase()}`;
      
      // Update button appearance based on whether difficulty can be changed
      if (canChange) {
        difficultyBtn.style.opacity = '1';
        difficultyBtn.style.cursor = 'pointer';
        difficultyBtn.title = 'Click to change difficulty';
      } else {
        difficultyBtn.style.opacity = '0.5';
        difficultyBtn.style.cursor = 'not-allowed';
        difficultyBtn.title = 'Cannot change difficulty during gameplay';
      }
    }
  }

  private showDifficultyChangeBlocked(): void {
    const difficultyBtn = document.getElementById('difficultyBtn');
    if (difficultyBtn) {
      // Temporarily flash the button to show it's blocked
      const originalColor = difficultyBtn.style.backgroundColor;
      difficultyBtn.style.backgroundColor = '#ef4444'; // Red color
      difficultyBtn.style.color = 'white';
      
      setTimeout(() => {
        difficultyBtn.style.backgroundColor = originalColor;
        difficultyBtn.style.color = '';
      }, 200);
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    // First let the game engine handle leaderboard input
    this.gameEngine.handleKeyboardInput(event);
    
    // Let the game engine's input manager handle all other keyboard input
    // This prevents conflicts between main.ts and InputManager
    switch (event.code) {
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'KeyW':
      case 'KeyA':
      case 'KeyS':
      case 'KeyD':
      case 'Space':
      case 'KeyR':
        // Don't handle these keys here - let InputManager handle them
        break;
      default:
        // Handle other keys if needed
        break;
    }
  }

  private updateGameStatus(status: string): void {
    const statusElement = document.getElementById('gameStatus');
    if (statusElement) {
      statusElement.textContent = status;
    }
  }

  private updateScore(score: number): void {
    const scoreElement = document.getElementById('score');
    if (scoreElement) {
      scoreElement.textContent = score.toString();
    }
  }

  private updateButtonStates(): void {
    const currentState = this.gameEngine.getGameState();
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    
    console.log('🎮 Updating button states for game state:', currentState);

    // START GAME button - only enabled in MENU state
    if (startBtn) {
      const canStart = currentState === GameState.MENU;
      startBtn.style.opacity = canStart ? '1' : '0.5';
      startBtn.style.cursor = canStart ? 'pointer' : 'not-allowed';
      startBtn.title = canStart ? 'Start the game' : 'Return to menu first';
      
      // Update button text based on state
      if (canStart) {
        startBtn.textContent = 'START GAME';
      } else {
        startBtn.textContent = 'START GAME';
      }
    }

    // PAUSE button - only enabled during PLAYING state
    if (pauseBtn) {
      const canPause = currentState === GameState.PLAYING || currentState === GameState.PAUSED;
      pauseBtn.style.opacity = canPause ? '1' : '0.5';
      pauseBtn.style.cursor = canPause ? 'pointer' : 'not-allowed';
      
      if (currentState === GameState.PAUSED) {
        pauseBtn.textContent = 'RESUME';
        pauseBtn.title = 'Resume the game';
      } else if (currentState === GameState.PLAYING) {
        pauseBtn.textContent = 'PAUSE';
        pauseBtn.title = 'Pause the game';
      } else {
        pauseBtn.textContent = 'PAUSE';
        pauseBtn.title = 'Start a game first';
      }
    }
  }

  private showStartGameBlocked(): void {
    const startBtn = document.getElementById('startBtn');
    if (startBtn) {
      // Temporarily flash the button to show it's blocked
      const originalColor = startBtn.style.backgroundColor;
      startBtn.style.backgroundColor = '#ef4444'; // Red color
      startBtn.style.color = 'white';
      
      setTimeout(() => {
        startBtn.style.backgroundColor = originalColor;
        startBtn.style.color = '';
      }, 200);
    }
  }

  private showPauseBlocked(): void {
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
      // Temporarily flash the button to show it's blocked
      const originalColor = pauseBtn.style.backgroundColor;
      pauseBtn.style.backgroundColor = '#ef4444'; // Red color
      pauseBtn.style.color = 'white';
      
      setTimeout(() => {
        pauseBtn.style.backgroundColor = originalColor;
        pauseBtn.style.color = '';
      }, 200);
    }
  }

  // Cleanup method
  public destroy(): void {
    this.gameEngine.destroy();
  }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  try {
    const gameApp = new GameApp();
    console.log('✅ Kiro Pac-Man Game initialized successfully');
    
    // Handle page unload
    window.addEventListener('beforeunload', () => {
      gameApp.destroy();
    });
  } catch (error) {
    console.error('❌ Game initialization failed:', error);
  }
});