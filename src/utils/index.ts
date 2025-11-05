import { Vector2D, Direction } from '@/types';

// 向量工具函數
export class Vector2DUtils {
  static create(x: number, y: number): Vector2D {
    return { x, y };
  }

  static add(a: Vector2D, b: Vector2D): Vector2D {
    return { x: a.x + b.x, y: a.y + b.y };
  }

  static subtract(a: Vector2D, b: Vector2D): Vector2D {
    return { x: a.x - b.x, y: a.y - b.y };
  }

  static multiply(v: Vector2D, scalar: number): Vector2D {
    return { x: v.x * scalar, y: v.y * scalar };
  }

  static distance(a: Vector2D, b: Vector2D): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  static equals(a: Vector2D, b: Vector2D): boolean {
    return a.x === b.x && a.y === b.y;
  }

  static clone(v: Vector2D): Vector2D {
    return { x: v.x, y: v.y };
  }
}

// 方向工具函數
export class DirectionUtils {
  static getDirectionVector(direction: Direction): Vector2D {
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

  static getOppositeDirection(direction: Direction): Direction {
    switch (direction) {
      case Direction.UP:
        return Direction.DOWN;
      case Direction.DOWN:
        return Direction.UP;
      case Direction.LEFT:
        return Direction.RIGHT;
      case Direction.RIGHT:
        return Direction.LEFT;
      default:
        return direction;
    }
  }

  static isHorizontal(direction: Direction): boolean {
    return direction === Direction.LEFT || direction === Direction.RIGHT;
  }

  static isVertical(direction: Direction): boolean {
    return direction === Direction.UP || direction === Direction.DOWN;
  }
}

// 數學工具函數
export class MathUtils {
  static clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }

  static lerp(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }

  static roundToGrid(value: number, gridSize: number): number {
    return Math.round(value / gridSize) * gridSize;
  }

  static gridToPixel(gridPos: number, cellSize: number): number {
    return gridPos * cellSize;
  }

  static pixelToGrid(pixelPos: number, cellSize: number): number {
    return Math.floor(pixelPos / cellSize);
  }
}

// 時間工具函數
export class TimeUtils {
  static now(): number {
    return performance.now();
  }

  static deltaTime(lastTime: number, currentTime: number): number {
    return (currentTime - lastTime) / 1000; // Convert to seconds
  }
}

// 隨機工具函數
export class RandomUtils {
  static randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  static randomFloat(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  static randomChoice<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  static shuffle<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}