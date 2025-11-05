import { GAME_CONFIG } from '@/config/gameConfig';

export interface PowerPelletEffect {
  isActive: boolean;
  timeRemaining: number;
  totalDuration: number;
  onActivate?: () => void;
  onDeactivate?: () => void;
  onTimeUpdate?: (timeRemaining: number) => void;
}

export class PowerPelletManager {
  private effect: PowerPelletEffect;
  private callbacks: {
    onActivate: (() => void)[];
    onDeactivate: (() => void)[];
    onTimeUpdate: ((timeRemaining: number) => void)[];
  };

  constructor() {
    this.effect = {
      isActive: false,
      timeRemaining: 0,
      totalDuration: GAME_CONFIG.ghosts.frightenedDuration
    };
    
    this.callbacks = {
      onActivate: [],
      onDeactivate: [],
      onTimeUpdate: []
    };
  }

  /**
   * Activate power pellet effect
   */
  public activateEffect(): void {
    this.effect.isActive = true;
    this.effect.timeRemaining = this.effect.totalDuration;
    
    console.log('⚡ Power pellet effect activated!');
    
    // Notify activation callbacks
    this.callbacks.onActivate.forEach(callback => callback());
  }

  /**
   * Update the power pellet effect timer
   */
  public update(deltaTime: number): void {
    if (!this.effect.isActive) return;

    this.effect.timeRemaining -= deltaTime;
    
    // Notify time update callbacks
    this.callbacks.onTimeUpdate.forEach(callback => 
      callback(this.effect.timeRemaining)
    );

    // Check if effect should end
    if (this.effect.timeRemaining <= 0) {
      this.deactivateEffect();
    }
  }

  /**
   * Deactivate power pellet effect
   */
  private deactivateEffect(): void {
    this.effect.isActive = false;
    this.effect.timeRemaining = 0;
    
    console.log('⚡ Power pellet effect ended');
    
    // Notify deactivation callbacks
    this.callbacks.onDeactivate.forEach(callback => callback());
  }

  /**
   * Force deactivate the effect (for game reset)
   */
  public forceDeactivate(): void {
    if (this.effect.isActive) {
      this.deactivateEffect();
    }
  }

  /**
   * Check if power pellet effect is currently active
   */
  public isEffectActive(): boolean {
    return this.effect.isActive;
  }

  /**
   * Get remaining time for the effect
   */
  public getTimeRemaining(): number {
    return this.effect.timeRemaining;
  }

  /**
   * Get total duration of the effect
   */
  public getTotalDuration(): number {
    return this.effect.totalDuration;
  }

  /**
   * Get effect progress (0 to 1, where 1 is just started, 0 is ended)
   */
  public getEffectProgress(): number {
    if (!this.effect.isActive) return 0;
    return this.effect.timeRemaining / this.effect.totalDuration;
  }

  /**
   * Check if effect is about to end (last 3 seconds)
   */
  public isEffectEndingSoon(): boolean {
    return this.effect.isActive && this.effect.timeRemaining <= 3000;
  }

  /**
   * Register callback for when effect activates
   */
  public onActivate(callback: () => void): void {
    this.callbacks.onActivate.push(callback);
  }

  /**
   * Register callback for when effect deactivates
   */
  public onDeactivate(callback: () => void): void {
    this.callbacks.onDeactivate.push(callback);
  }

  /**
   * Register callback for time updates
   */
  public onTimeUpdate(callback: (timeRemaining: number) => void): void {
    this.callbacks.onTimeUpdate.push(callback);
  }

  /**
   * Remove a callback
   */
  public removeCallback(type: 'activate' | 'deactivate' | 'timeUpdate', callback: Function): void {
    const callbackArray = this.callbacks[type === 'activate' ? 'onActivate' : 
                                      type === 'deactivate' ? 'onDeactivate' : 'onTimeUpdate'];
    const index = callbackArray.indexOf(callback as any);
    if (index > -1) {
      callbackArray.splice(index, 1);
    }
  }

  /**
   * Reset the power pellet manager
   */
  public reset(): void {
    this.effect.isActive = false;
    this.effect.timeRemaining = 0;
  }

  /**
   * Set the duration of the power pellet effect (for difficulty adjustment)
   */
  public setDuration(newDuration: number): void {
    this.effect.totalDuration = newDuration;
    console.log(`⚡ Power pellet duration set to: ${newDuration}ms`);
  }

  /**
   * Get effect statistics for debugging
   */
  public getEffectStats(): {
    isActive: boolean;
    timeRemaining: number;
    totalDuration: number;
    progress: number;
    isEndingSoon: boolean;
  } {
    return {
      isActive: this.effect.isActive,
      timeRemaining: this.effect.timeRemaining,
      totalDuration: this.effect.totalDuration,
      progress: this.getEffectProgress(),
      isEndingSoon: this.isEffectEndingSoon()
    };
  }
}