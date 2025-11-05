import { Vector2D } from '@/types';
import { COLORS } from '@/config/gameConfig';

export interface RenderOptions {
  fillColor?: string;
  strokeColor?: string;
  lineWidth?: number;
  alpha?: number;
}

export class RenderSystem {
  private context: CanvasRenderingContext2D;

  constructor(context: CanvasRenderingContext2D) {
    this.context = context;
  }

  // Basic shape rendering methods
  public drawRectangle(
    position: Vector2D, 
    width: number, 
    height: number, 
    options: RenderOptions = {}
  ): void {
    this.applyRenderOptions(options);
    
    if (options.fillColor) {
      this.context.fillStyle = options.fillColor;
      this.context.fillRect(position.x, position.y, width, height);
    }
    
    if (options.strokeColor) {
      this.context.strokeStyle = options.strokeColor;
      this.context.strokeRect(position.x, position.y, width, height);
    }
  }

  public drawCircle(
    center: Vector2D, 
    radius: number, 
    options: RenderOptions = {}
  ): void {
    this.applyRenderOptions(options);
    
    this.context.beginPath();
    this.context.arc(center.x, center.y, radius, 0, Math.PI * 2);
    
    if (options.fillColor) {
      this.context.fillStyle = options.fillColor;
      this.context.fill();
    }
    
    if (options.strokeColor) {
      this.context.strokeStyle = options.strokeColor;
      this.context.stroke();
    }
  }

  public drawText(
    text: string,
    position: Vector2D,
    fontSize: number = 16,
    options: RenderOptions = {}
  ): void {
    this.applyRenderOptions(options);
    
    this.context.font = `${fontSize}px monospace`;
    this.context.textAlign = 'center';
    this.context.textBaseline = 'middle';
    
    if (options.fillColor) {
      this.context.fillStyle = options.fillColor;
      this.context.fillText(text, position.x, position.y);
    }
    
    if (options.strokeColor) {
      this.context.strokeStyle = options.strokeColor;
      this.context.strokeText(text, position.x, position.y);
    }
  }

  // Pixel-perfect drawing methods for retro game feel
  public drawPixelRectangle(
    position: Vector2D,
    width: number,
    height: number,
    color: string
  ): void {
    // Ensure pixel-perfect positioning
    const x = Math.floor(position.x);
    const y = Math.floor(position.y);
    
    this.context.fillStyle = color;
    this.context.fillRect(x, y, width, height);
  }

  public drawPixelCircle(
    center: Vector2D,
    radius: number,
    color: string
  ): void {
    // Draw a pixelated circle using rectangles for retro feel
    const x = Math.floor(center.x);
    const y = Math.floor(center.y);
    
    this.context.fillStyle = color;
    
    // Simple pixel circle approximation
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (dx * dx + dy * dy <= radius * radius) {
          this.context.fillRect(x + dx, y + dy, 1, 1);
        }
      }
    }
  }

  // Specialized drawing methods for game elements
  public drawDot(position: Vector2D, size: number = 4): void {
    this.drawPixelRectangle(
      { x: position.x - size / 2, y: position.y - size / 2 },
      size,
      size,
      COLORS.DOT
    );
  }

  public drawPowerPellet(position: Vector2D, size: number = 12, pulse: number = 1): void {
    const actualSize = size * pulse;
    this.drawPixelCircle(position, actualSize / 2, COLORS.POWER_PELLET);
  }

  public drawWall(position: Vector2D, width: number, height: number): void {
    this.drawPixelRectangle(position, width, height, COLORS.WALL);
    
    // Add a subtle border for depth
    this.drawRectangle(
      position,
      width,
      height,
      { strokeColor: COLORS.LIGHT_PURPLE, lineWidth: 1 }
    );
  }

  // Player rendering
  public drawPlayer(
    position: Vector2D,
    size: number,
    direction: number = 0,
    animationFrame: number = 0
  ): void {
    const centerX = position.x + size / 2;
    const centerY = position.y + size / 2;
    const radius = size / 2 - 2;

    // Draw player as a circle with mouth animation
    this.context.fillStyle = COLORS.KIRO_PURPLE;
    this.context.beginPath();
    
    // Calculate mouth opening based on animation frame
    const mouthAngle = (Math.sin(animationFrame * 0.3) * 0.5 + 0.5) * Math.PI * 0.6;
    const startAngle = direction + mouthAngle / 2;
    const endAngle = direction - mouthAngle / 2;
    
    this.context.arc(centerX, centerY, radius, startAngle, endAngle);
    this.context.lineTo(centerX, centerY);
    this.context.fill();
  }

  // Ghost rendering
  public drawGhost(
    position: Vector2D,
    size: number,
    color: string,
    isVulnerable: boolean = false,
    _animationFrame: number = 0
  ): void {
    const x = position.x;
    const y = position.y;
    
    // Use vulnerable color if ghost is frightened
    const ghostColor = isVulnerable ? COLORS.GHOST_FRIGHTENED : color;
    
    // Draw ghost body (rounded top, wavy bottom)
    this.context.fillStyle = ghostColor;
    this.context.beginPath();
    
    // Top half circle
    this.context.arc(x + size / 2, y + size / 2, size / 2 - 2, Math.PI, 0);
    
    // Bottom wavy part
    const waveHeight = 4;
    const waveWidth = size / 4;
    for (let i = 0; i <= 4; i++) {
      const waveX = x + i * waveWidth;
      const waveY = y + size - 2 + (i % 2 === 0 ? 0 : waveHeight);
      this.context.lineTo(waveX, waveY);
    }
    
    this.context.closePath();
    this.context.fill();
    
    // Draw eyes
    const eyeSize = 3;
    const eyeY = y + size / 3;
    
    this.context.fillStyle = COLORS.WHITE;
    this.context.fillRect(x + size / 3 - eyeSize / 2, eyeY, eyeSize, eyeSize);
    this.context.fillRect(x + (2 * size) / 3 - eyeSize / 2, eyeY, eyeSize, eyeSize);
    
    // Draw pupils
    this.context.fillStyle = COLORS.BLACK;
    this.context.fillRect(x + size / 3 - 1, eyeY + 1, 2, 2);
    this.context.fillRect(x + (2 * size) / 3 - 1, eyeY + 1, 2, 2);
  }

  // UI rendering methods
  public drawScore(score: number, position: Vector2D): void {
    this.drawText(
      `SCORE: ${score.toString().padStart(6, '0')}`,
      position,
      20,
      { fillColor: COLORS.WHITE }
    );
  }

  public drawLives(lives: number, position: Vector2D): void {
    this.drawText(
      `LIVES: ${lives}`,
      position,
      16,
      { fillColor: COLORS.WHITE }
    );
  }

  public drawGameStateMessage(message: string, position: Vector2D, color: string = COLORS.WHITE): void {
    this.drawText(message, position, 24, { fillColor: color });
  }

  // Utility methods
  private applyRenderOptions(options: RenderOptions): void {
    if (options.lineWidth !== undefined) {
      this.context.lineWidth = options.lineWidth;
    }
    
    if (options.alpha !== undefined) {
      this.context.globalAlpha = options.alpha;
    } else {
      this.context.globalAlpha = 1.0;
    }
  }

  public clear(color: string = COLORS.DARK_GRAY): void {
    this.context.fillStyle = color;
    this.context.fillRect(0, 0, this.context.canvas.width, this.context.canvas.height);
  }

  // Save and restore context state
  public save(): void {
    this.context.save();
  }

  public restore(): void {
    this.context.restore();
  }

  // Transform methods
  public translate(x: number, y: number): void {
    this.context.translate(x, y);
  }

  public rotate(angle: number): void {
    this.context.rotate(angle);
  }

  public scale(x: number, y: number): void {
    this.context.scale(x, y);
  }
}