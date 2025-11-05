import { GameState } from '@/types';

export interface LeaderboardEntry {
  name: string;
  score: number;
  level: number;
  difficulty: string;
  date: string;
}

export interface NameInputState {
  isActive: boolean;
  currentName: string;
  maxLength: number;
  cursorVisible: boolean;
  cursorTimer: number;
}

export class LeaderboardManager {
  private entries: LeaderboardEntry[] = [];
  private maxEntries: number = 10;
  private storageKey: string = 'kiro-pacman-leaderboard';
  
  // Name input state
  private nameInputState: NameInputState = {
    isActive: false,
    currentName: '',
    maxLength: 12,
    cursorVisible: true,
    cursorTimer: 0
  };

  // Callbacks
  private onNameSubmittedCallback?: (entry: LeaderboardEntry) => void;

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Check if a score qualifies for the leaderboard
   */
  public qualifiesForLeaderboard(score: number): boolean {
    if (this.entries.length < this.maxEntries) {
      return true;
    }
    
    const lowestScore = Math.min(...this.entries.map(entry => entry.score));
    return score > lowestScore;
  }

  /**
   * Start name input process for a new high score
   */
  public startNameInput(score: number, level: number, difficulty: string): void {
    if (!this.qualifiesForLeaderboard(score)) {
      return;
    }

    this.nameInputState = {
      isActive: true,
      currentName: '',
      maxLength: 12,
      cursorVisible: true,
      cursorTimer: 0
    };

    console.log('🏆 Starting name input for high score:', score);
  }

  /**
   * Handle character input for name entry
   */
  public handleNameInput(char: string): void {
    if (!this.nameInputState.isActive) return;

    // Only allow alphanumeric characters and spaces
    if (/^[a-zA-Z0-9 ]$/.test(char) && this.nameInputState.currentName.length < this.nameInputState.maxLength) {
      this.nameInputState.currentName += char.toUpperCase();
    }
  }

  /**
   * Handle backspace for name entry
   */
  public handleNameBackspace(): void {
    if (!this.nameInputState.isActive) return;

    if (this.nameInputState.currentName.length > 0) {
      this.nameInputState.currentName = this.nameInputState.currentName.slice(0, -1);
    }
  }

  /**
   * Submit the entered name and add to leaderboard
   */
  public submitName(score: number, level: number, difficulty: string): void {
    if (!this.nameInputState.isActive) return;

    const name = this.nameInputState.currentName.trim() || 'ANONYMOUS';
    const entry: LeaderboardEntry = {
      name,
      score,
      level,
      difficulty,
      date: new Date().toLocaleDateString()
    };

    this.addEntry(entry);
    this.nameInputState.isActive = false;

    if (this.onNameSubmittedCallback) {
      this.onNameSubmittedCallback(entry);
    }

    console.log('🏆 Name submitted and added to leaderboard:', entry);
  }

  /**
   * Cancel name input
   */
  public cancelNameInput(): void {
    this.nameInputState.isActive = false;
    console.log('❌ Name input cancelled');
  }

  /**
   * Add an entry to the leaderboard
   */
  private addEntry(entry: LeaderboardEntry): void {
    this.entries.push(entry);
    
    // Sort by score (highest first)
    this.entries.sort((a, b) => b.score - a.score);
    
    // Keep only top entries
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(0, this.maxEntries);
    }
    
    this.saveToStorage();
  }

  /**
   * Get all leaderboard entries
   */
  public getEntries(): LeaderboardEntry[] {
    return [...this.entries];
  }

  /**
   * Get the current name input state
   */
  public getNameInputState(): NameInputState {
    return { ...this.nameInputState };
  }

  /**
   * Update cursor animation
   */
  public updateCursor(deltaTime: number): void {
    if (!this.nameInputState.isActive) return;

    this.nameInputState.cursorTimer += deltaTime * 1000;
    if (this.nameInputState.cursorTimer >= 500) {
      this.nameInputState.cursorVisible = !this.nameInputState.cursorVisible;
      this.nameInputState.cursorTimer = 0;
    }
  }

  /**
   * Check if name input is currently active
   */
  public isNameInputActive(): boolean {
    return this.nameInputState.isActive;
  }

  /**
   * Set callback for when name is submitted
   */
  public onNameSubmitted(callback: (entry: LeaderboardEntry) => void): void {
    this.onNameSubmittedCallback = callback;
  }

  /**
   * Clear all leaderboard entries
   */
  public clearLeaderboard(): void {
    this.entries = [];
    this.saveToStorage();
    console.log('🗑️ Leaderboard cleared');
  }

  /**
   * Save leaderboard to localStorage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.entries));
    } catch (error) {
      console.warn('Failed to save leaderboard to localStorage:', error);
    }
  }

  /**
   * Load leaderboard from localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        this.entries = JSON.parse(stored);
        console.log('📊 Leaderboard loaded from storage:', this.entries.length, 'entries');
      }
    } catch (error) {
      console.warn('Failed to load leaderboard from localStorage:', error);
      this.entries = [];
    }
  }

  /**
   * Get rank for a given score
   */
  public getRankForScore(score: number): number {
    const rank = this.entries.filter(entry => entry.score > score).length + 1;
    return Math.min(rank, this.maxEntries);
  }

  /**
   * Cleanup
   */
  public destroy(): void {
    this.onNameSubmittedCallback = undefined;
  }
}