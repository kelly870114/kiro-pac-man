import { LeaderboardManager } from "./LeaderboardManager";
import { COLORS } from "@/config/gameConfig";
import { GameState } from "@/types";

export class LeaderboardUI {
  private leaderboardManager: LeaderboardManager;
  private canvas: HTMLCanvasElement;
  private x: number;
  private y: number;
  private width: number;
  private height: number;

  constructor(
    leaderboardManager: LeaderboardManager,
    canvas: HTMLCanvasElement
  ) {
    this.leaderboardManager = leaderboardManager;
    this.canvas = canvas;

    // Position leaderboard on the right side of the game
    this.width = 280;
    this.height = canvas.height;
    this.x = canvas.width - this.width;
    this.y = 0;
  }

  /**
   * Update leaderboard UI (for animations)
   */
  public update(deltaTime: number): void {
    this.leaderboardManager.updateCursor(deltaTime);
  }

  /**
   * Render the leaderboard
   */
  public render(
    context: CanvasRenderingContext2D,
    _gameState: GameState
  ): void {
    // Show leaderboard in all states except when name input is active
    if (!this.leaderboardManager.isNameInputActive()) {
      this.renderBackground(context);
      this.renderLeaderboard(context);
    }

    // Render name input in the center of the game area (not in leaderboard area)
    if (this.leaderboardManager.isNameInputActive()) {
      this.renderNameInputInGameArea(context);
    }
  }

  /**
   * Render the background with pixel art style border
   */
  private renderBackground(context: CanvasRenderingContext2D): void {
    // Main background
    context.fillStyle = "rgba(0, 0, 0, 0.85)";
    context.fillRect(this.x, this.y, this.width, this.height);

    // Purple pixel art border
    const borderWidth = 4;
    context.fillStyle = COLORS.KIRO_PURPLE;

    // Top border
    context.fillRect(this.x, this.y, this.width, borderWidth);
    // Bottom border
    context.fillRect(
      this.x,
      this.y + this.height - borderWidth,
      this.width,
      borderWidth
    );
    // Left border
    context.fillRect(this.x, this.y, borderWidth, this.height);
    // Right border
    context.fillRect(
      this.x + this.width - borderWidth,
      this.y,
      borderWidth,
      this.height
    );

    // Inner decorative border (pixel art style)
    context.fillStyle = "rgba(135, 74, 246, 0.3)";

    // Draw pixel art decorative elements
    this.drawPixelDecorations(context);
  }

  /**
   * Draw pixel art decorative elements
   */
  private drawPixelDecorations(context: CanvasRenderingContext2D): void {
    const pixelSize = 2;
    context.fillStyle = COLORS.KIRO_PURPLE;

    // Top decoration pattern
    for (let i = 0; i < 10; i++) {
      const x = this.x + 20 + i * 24;
      const y = this.y + 12;

      // Simple pixel pattern
      context.fillRect(x, y, pixelSize, pixelSize);
      context.fillRect(x + pixelSize * 2, y, pixelSize, pixelSize);
      context.fillRect(x + pixelSize, y + pixelSize, pixelSize, pixelSize);
    }

    // Side decoration patterns
    for (let i = 0; i < 20; i++) {
      const x = this.x + 8;
      const y = this.y + 40 + i * 20;

      if (i % 3 === 0) {
        context.fillRect(x, y, pixelSize, pixelSize);
        context.fillRect(x, y + pixelSize * 2, pixelSize, pixelSize);
      }
    }
  }

  /**
   * Render the leaderboard entries
   */
  private renderLeaderboard(context: CanvasRenderingContext2D): void {
    const entries = this.leaderboardManager.getEntries();
    const startY = this.y + 50;
    const lineHeight = 35;

    // Title
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.font = "bold 20px monospace";
    context.textAlign = "center";
    context.fillText("HIGH SCORES", this.x + this.width / 2, this.y + 35);

    // Headers
    context.fillStyle = COLORS.WHITE;
    context.font = "bold 12px monospace";
    context.textAlign = "left";
    context.fillText("RANK", this.x + 15, startY);
    context.fillText("NAME", this.x + 55, startY);
    context.fillText("SCORE", this.x + 140, startY);
    context.fillText("LVL", this.x + 210, startY);
    context.fillText("DIFF", this.x + 240, startY);

    // Separator line
    context.strokeStyle = COLORS.KIRO_PURPLE;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(this.x + 10, startY + 8);
    context.lineTo(this.x + this.width - 10, startY + 8);
    context.stroke();

    // Entries
    entries.forEach((entry, index) => {
      const y = startY + 25 + index * lineHeight;
      const rank = index + 1;

      // Highlight top 3
      let textColor = COLORS.WHITE;
      if (rank === 1) textColor = "#FFD700" as any; // Gold
      else if (rank === 2) textColor = "#C0C0C0" as any; // Silver
      else if (rank === 3) textColor = "#CD7F32" as any; // Bronze

      context.fillStyle = textColor;
      context.font = "12px monospace";
      context.textAlign = "left";

      // Rank with medal emoji for top 3
      let rankText = rank.toString();
      if (rank === 1) rankText = "🥇";
      else if (rank === 2) rankText = "🥈";
      else if (rank === 3) rankText = "🥉";

      context.fillText(rankText, this.x + 15, y);

      // Name (truncate if too long)
      const displayName =
        entry.name.length > 8 ? entry.name.substring(0, 8) + "..." : entry.name;
      context.fillText(displayName, this.x + 55, y);

      // Score
      const formattedScore = entry.score.toString().padStart(6, "0");
      context.fillText(formattedScore, this.x + 140, y);

      // Level
      context.fillText(entry.level.toString(), this.x + 210, y);

      // Difficulty (first letter)
      const difficultyShort = entry.difficulty.charAt(0);
      context.fillText(difficultyShort, this.x + 240, y);

      // Date (small text)
      context.fillStyle = COLORS.GRAY;
      context.font = "10px monospace";
      context.fillText(entry.date, this.x + 15, y + 12);

      // Separator line between entries
      if (index < entries.length - 1) {
        context.strokeStyle = "rgba(135, 74, 246, 0.3)";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(this.x + 15, y + 18);
        context.lineTo(this.x + this.width - 15, y + 18);
        context.stroke();
      }
    });

    // Empty state message
    if (entries.length === 0) {
      context.fillStyle = COLORS.GRAY;
      context.font = "14px monospace";
      context.textAlign = "center";
      context.fillText("No scores yet!", this.x + this.width / 2, startY + 50);
      context.fillText("Play to set a", this.x + this.width / 2, startY + 70);
      context.fillText("high score!", this.x + this.width / 2, startY + 90);
    }

    // Footer info
    const footerY = this.y + this.height - 40;
    context.fillStyle = COLORS.LIGHT_PURPLE;
    context.font = "10px monospace";
    context.textAlign = "center";
    context.fillText("🏆 KIRO PAC-MAN 🏆", this.x + this.width / 2, footerY);
    context.fillText(
      "Pixel Perfect Scores",
      this.x + this.width / 2,
      footerY + 15
    );
  }

  /**
   * Draw decorative elements around name input
   */
  private drawInputDecorations(
    context: CanvasRenderingContext2D,
    centerX: number,
    centerY: number
  ): void {
    const pixelSize = 3;
    context.fillStyle = COLORS.KIRO_PURPLE;

    // Left decoration
    const leftX = centerX - 120;
    for (let i = 0; i < 5; i++) {
      context.fillRect(
        leftX - i * pixelSize,
        centerY - 10 + i * pixelSize,
        pixelSize,
        pixelSize
      );
      context.fillRect(
        leftX - i * pixelSize,
        centerY + 10 - i * pixelSize,
        pixelSize,
        pixelSize
      );
    }

    // Right decoration
    const rightX = centerX + 120;
    for (let i = 0; i < 5; i++) {
      context.fillRect(
        rightX + i * pixelSize,
        centerY - 10 + i * pixelSize,
        pixelSize,
        pixelSize
      );
      context.fillRect(
        rightX + i * pixelSize,
        centerY + 10 - i * pixelSize,
        pixelSize,
        pixelSize
      );
    }

    // Top and bottom stars
    this.drawPixelStar(context, centerX - 50, centerY - 100, pixelSize);
    this.drawPixelStar(context, centerX + 50, centerY - 100, pixelSize);
    this.drawPixelStar(context, centerX - 30, centerY + 100, pixelSize);
    this.drawPixelStar(context, centerX + 30, centerY + 100, pixelSize);
  }

  /**
   * Draw a simple pixel art star
   */
  private drawPixelStar(
    context: CanvasRenderingContext2D,
    centerX: number,
    centerY: number,
    pixelSize: number
  ): void {
    // Simple 5-pixel star pattern
    context.fillRect(centerX, centerY - pixelSize, pixelSize, pixelSize); // Top
    context.fillRect(centerX - pixelSize, centerY, pixelSize, pixelSize); // Left
    context.fillRect(centerX, centerY, pixelSize, pixelSize); // Center
    context.fillRect(centerX + pixelSize, centerY, pixelSize, pixelSize); // Right
    context.fillRect(centerX, centerY + pixelSize, pixelSize, pixelSize); // Bottom
  }

  /**
   * Get the leaderboard bounds for click detection
   */
  public getBounds(): { x: number; y: number; width: number; height: number } {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  /**
   * Render name input interface in the center of the game area
   */
  private renderNameInputInGameArea(context: CanvasRenderingContext2D): void {
    const nameInputState = this.leaderboardManager.getNameInputState();
    const gameAreaWidth = this.canvas.width - 280; // Exclude leaderboard width
    const centerX = gameAreaWidth / 2;
    const centerY = this.canvas.height / 2;

    // Semi-transparent background overlay (only over game area)
    context.fillStyle = "rgba(0, 0, 0, 0.8)";
    context.fillRect(0, 0, gameAreaWidth, this.canvas.height);

    // Title
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.font = "bold 24px monospace";
    context.textAlign = "center";
    context.fillText("NEW HIGH SCORE!", centerX, centerY - 100);

    // Congratulations message
    context.fillStyle = COLORS.WHITE;
    context.font = "16px monospace";
    context.fillText("🎉 CONGRATULATIONS! 🎉", centerX, centerY - 70);

    // Input prompt
    context.fillStyle = COLORS.LIGHT_PURPLE;
    context.font = "14px monospace";
    context.fillText("Enter your name:", centerX, centerY - 40);

    // Input box background
    const inputBoxWidth = 240;
    const inputBoxHeight = 40;
    const inputBoxX = centerX - inputBoxWidth / 2;
    const inputBoxY = centerY - 20;

    // Input box border (pixel art style)
    context.fillStyle = COLORS.KIRO_PURPLE;
    context.fillRect(
      inputBoxX - 3,
      inputBoxY - 3,
      inputBoxWidth + 6,
      inputBoxHeight + 6
    );
    context.fillStyle = "rgba(0, 0, 0, 0.9)";
    context.fillRect(inputBoxX, inputBoxY, inputBoxWidth, inputBoxHeight);

    // Current name text
    context.fillStyle = COLORS.WHITE;
    context.font = "bold 18px monospace";
    context.textAlign = "left";
    const textX = inputBoxX + 15;
    const textY = inputBoxY + 25;
    context.fillText(nameInputState.currentName, textX, textY);

    // Cursor
    if (nameInputState.cursorVisible) {
      const cursorX =
        textX + context.measureText(nameInputState.currentName).width;
      context.fillStyle = COLORS.KIRO_PURPLE;
      context.fillRect(cursorX, textY - 18, 3, 22);
    }

    // Character limit indicator
    context.fillStyle = COLORS.GRAY;
    context.font = "12px monospace";
    context.textAlign = "center";
    const charCount = `${nameInputState.currentName.length}/${nameInputState.maxLength}`;
    context.fillText(charCount, centerX, centerY + 35);

    // Cancel button (X button in top-right corner)
    this.renderCancelButton(context, centerX, centerY);

    // Instructions
    context.fillStyle = COLORS.LIGHT_PURPLE;
    context.font = "14px monospace";
    context.fillText("Type your name and press ENTER", centerX, centerY + 65);
    context.fillText(
      "Press ESC to skip or click ✕ to cancel",
      centerX,
      centerY + 85
    );
    context.fillText(
      'Click "New Game" button to cancel',
      centerX,
      centerY + 105
    );

    // Pixel art decorations around input
    this.drawInputDecorations(context, centerX, centerY);
  }

  /**
   * Render cancel button (X) in the top-right corner of the name input dialog
   */
  private renderCancelButton(
    context: CanvasRenderingContext2D,
    centerX: number,
    centerY: number
  ): void {
    const buttonSize = 30;
    const buttonX = centerX + 150;
    const buttonY = centerY - 120;

    // Button background
    context.fillStyle = "rgba(220, 38, 38, 0.8)"; // Red background
    context.fillRect(buttonX, buttonY, buttonSize, buttonSize);

    // Button border
    context.strokeStyle = COLORS.WHITE;
    context.lineWidth = 2;
    context.strokeRect(buttonX, buttonY, buttonSize, buttonSize);

    // X symbol
    context.strokeStyle = COLORS.WHITE;
    context.lineWidth = 3;
    context.beginPath();
    // Draw X
    context.moveTo(buttonX + 8, buttonY + 8);
    context.lineTo(buttonX + buttonSize - 8, buttonY + buttonSize - 8);
    context.moveTo(buttonX + buttonSize - 8, buttonY + 8);
    context.lineTo(buttonX + 8, buttonY + buttonSize - 8);
    context.stroke();

    // Store button bounds for click detection
    this.cancelButtonBounds = {
      x: buttonX,
      y: buttonY,
      width: buttonSize,
      height: buttonSize,
    };
  }

  private cancelButtonBounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null = null;

  /**
   * Check if a click position is within the cancel button
   */
  public isClickOnCancelButton(x: number, y: number): boolean {
    if (
      !this.cancelButtonBounds ||
      !this.leaderboardManager.isNameInputActive()
    ) {
      return false;
    }

    return (
      x >= this.cancelButtonBounds.x &&
      x <= this.cancelButtonBounds.x + this.cancelButtonBounds.width &&
      y >= this.cancelButtonBounds.y &&
      y <= this.cancelButtonBounds.y + this.cancelButtonBounds.height
    );
  }

  /**
   * Check if leaderboard should be visible
   */
  public shouldRender(_gameState: GameState): boolean {
    // Always render leaderboard (it handles its own display logic)
    return true;
  }
}
