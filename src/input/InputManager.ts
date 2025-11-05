import { InputManager as IInputManager, Direction } from '@/types';

export class InputManager implements IInputManager {
  public keys: Map<string, boolean> = new Map();
  private previousKeys: Map<string, boolean> = new Map();
  
  private keyDownHandler: (event: KeyboardEvent) => void;
  private keyUpHandler: (event: KeyboardEvent) => void;
  private isActive: boolean = false;

  constructor() {
    // Bind event handlers to maintain 'this' context
    this.keyDownHandler = this.onKeyDown.bind(this);
    this.keyUpHandler = this.onKeyUp.bind(this);
    
    this.activate();
  }

  public activate(): void {
    if (!this.isActive) {
      document.addEventListener('keydown', this.keyDownHandler);
      document.addEventListener('keyup', this.keyUpHandler);
      this.isActive = true;
      console.log('🎮 Input Manager activated');
    }
  }

  public deactivate(): void {
    if (this.isActive) {
      document.removeEventListener('keydown', this.keyDownHandler);
      document.removeEventListener('keyup', this.keyUpHandler);
      this.isActive = false;
      console.log('🎮 Input Manager deactivated');
    }
  }

  public onKeyDown(event: KeyboardEvent): void {
    // Prevent default behavior for game keys
    if (this.isGameKey(event.code)) {
      event.preventDefault();
    }
    
    this.keys.set(event.code, true);
    
    // Log key presses for debugging (can be removed in production)
    if (this.isGameKey(event.code)) {
      console.log(`🔽 Key pressed: ${event.code}`);
    }
  }

  public onKeyUp(event: KeyboardEvent): void {
    // Prevent default behavior for game keys
    if (this.isGameKey(event.code)) {
      event.preventDefault();
    }
    
    this.keys.set(event.code, false);
  }

  public isKeyPressed(key: string): boolean {
    return this.keys.get(key) === true;
  }

  public isKeyJustPressed(key: string): boolean {
    return this.keys.get(key) === true && this.previousKeys.get(key) !== true;
  }

  public updateKeyStates(): void {
    // Update previous key states for next frame
    this.previousKeys.clear();
    for (const [key, isPressed] of this.keys.entries()) {
      this.previousKeys.set(key, isPressed);
    }
  }

  public getDirection(): Direction | null {
    // Check arrow keys and WASD keys (removed KeyD to avoid conflict with difficulty selection)
    if (this.isKeyPressed('ArrowUp') || this.isKeyPressed('KeyW')) {
      return Direction.UP;
    }
    if (this.isKeyPressed('ArrowDown') || this.isKeyPressed('KeyS')) {
      return Direction.DOWN;
    }
    if (this.isKeyPressed('ArrowLeft') || this.isKeyPressed('KeyA')) {
      return Direction.LEFT;
    }
    if (this.isKeyPressed('ArrowRight')) {
      return Direction.RIGHT;
    }
    
    return null;
  }

  // Check if space key is pressed (for pause functionality)
  public isSpacePressed(): boolean {
    return this.isKeyJustPressed('Space');
  }

  // Check if R key is pressed (for restart functionality) - DEPRECATED: Use HTML button instead
  public isRestartPressed(): boolean {
    return this.isKeyJustPressed('KeyR');
  }

  // Check if Enter key is pressed (for menu selection)
  public isEnterPressed(): boolean {
    return this.isKeyPressed('Enter');
  }

  // Check if Escape key is pressed (for menu/pause)
  public isEscapePressed(): boolean {
    return this.isKeyJustPressed('Escape');
  }

  // Check if Enter key is just pressed (for menu selection)
  public isEnterJustPressed(): boolean {
    return this.isKeyJustPressed('Enter');
  }

  // Check if C key is pressed (for difficulty cycling)
  public isDifficultyTogglePressed(): boolean {
    return this.isKeyJustPressed('KeyC');
  }

  // Get direction for menu navigation (only arrow keys, no WASD to avoid conflicts)
  public getMenuDirection(): Direction | null {
    if (this.isKeyJustPressed('ArrowUp')) {
      return Direction.UP;
    }
    if (this.isKeyJustPressed('ArrowDown')) {
      return Direction.DOWN;
    }
    if (this.isKeyJustPressed('ArrowLeft')) {
      return Direction.LEFT;
    }
    if (this.isKeyJustPressed('ArrowRight')) {
      return Direction.RIGHT;
    }
    
    return null;
  }

  private isGameKey(keyCode: string): boolean {
    const gameKeys = [
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'Space', 'KeyR', 'Enter', 'Escape'
    ];
    
    return gameKeys.includes(keyCode);
  }

  // Get all currently pressed keys (for debugging)
  public getPressedKeys(): string[] {
    const pressedKeys: string[] = [];
    
    for (const [key, isPressed] of this.keys.entries()) {
      if (isPressed) {
        pressedKeys.push(key);
      }
    }
    
    return pressedKeys;
  }

  // Clear all key states (useful for game state transitions)
  public clearAllKeys(): void {
    this.keys.clear();
  }

  // Check for any directional input
  public hasDirectionalInput(): boolean {
    return this.getDirection() !== null;
  }

  // Get the most recently pressed direction (useful for buffered input)
  public getLastDirection(): Direction | null {
    // This is a simplified version - in a more advanced implementation,
    // you might want to track the order of key presses
    return this.getDirection();
  }

  // Utility method to check multiple keys at once
  public areKeysPressed(keys: string[]): boolean {
    return keys.some(key => this.isKeyPressed(key));
  }

  // Check if any key is currently pressed
  public isAnyKeyPressed(): boolean {
    for (const isPressed of this.keys.values()) {
      if (isPressed) {
        return true;
      }
    }
    return false;
  }

  // Cleanup method
  public destroy(): void {
    this.deactivate();
    this.keys.clear();
  }
}

// Singleton pattern for global input access
let inputManagerInstance: InputManager | null = null;

export function getInputManager(): InputManager {
  if (!inputManagerInstance) {
    inputManagerInstance = new InputManager();
  }
  return inputManagerInstance;
}

export function destroyInputManager(): void {
  if (inputManagerInstance) {
    inputManagerInstance.destroy();
    inputManagerInstance = null;
  }
}