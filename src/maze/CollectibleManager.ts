import { Vector2D, CellType } from '@/types';
import { GAME_CONFIG } from '@/config/gameConfig';
import { RenderSystem } from '@/rendering/RenderSystem';

export interface CollectibleItem {
  position: Vector2D;
  type: CellType.DOT | CellType.POWER_PELLET;
  collected: boolean;
  id: string;
}

export class CollectibleManager {
  private items: Map<string, CollectibleItem>;
  private cellSize: number;

  constructor() {
    this.items = new Map();
    this.cellSize = GAME_CONFIG.grid.cellSize;
  }

  // Initialize collectibles from maze grid
  public initializeFromGrid(grid: CellType[][]): void {
    this.items.clear();
    
    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        const cellType = grid[row][col];
        
        if (cellType === CellType.DOT || cellType === CellType.POWER_PELLET) {
          const position: Vector2D = {
            x: col * this.cellSize + this.cellSize / 2,
            y: row * this.cellSize + this.cellSize / 2
          };
          
          const id = `${cellType}_${col}_${row}`;
          const item: CollectibleItem = {
            position,
            type: cellType,
            collected: false,
            id
          };
          
          this.items.set(id, item);
        }
      }
    }
  }

  // Add a single collectible item
  public addItem(position: Vector2D, type: CellType.DOT | CellType.POWER_PELLET): string {
    const gridX = Math.floor((position.x - this.cellSize / 2) / this.cellSize);
    const gridY = Math.floor((position.y - this.cellSize / 2) / this.cellSize);
    const id = `${type}_${gridX}_${gridY}`;
    
    const item: CollectibleItem = {
      position: { ...position },
      type,
      collected: false,
      id
    };
    
    this.items.set(id, item);
    return id;
  }

  // Remove a collectible item
  public removeItem(id: string): boolean {
    return this.items.delete(id);
  }

  // Collect an item at the given position
  public collectItemAt(position: Vector2D, tolerance: number = 16): CollectibleItem | null {
    for (const item of this.items.values()) {
      if (!item.collected) {
        const distance = Math.sqrt(
          Math.pow(item.position.x - position.x, 2) + 
          Math.pow(item.position.y - position.y, 2)
        );
        
        if (distance <= tolerance) {
          item.collected = true;
          return item;
        }
      }
    }
    
    return null;
  }

  // Get all active (non-collected) items of a specific type
  public getActiveItemsByType(type: CellType.DOT | CellType.POWER_PELLET): CollectibleItem[] {
    return Array.from(this.items.values()).filter(
      item => item.type === type && !item.collected
    );
  }

  // Get all active dots
  public getActiveDots(): CollectibleItem[] {
    return this.getActiveItemsByType(CellType.DOT);
  }

  // Get all active power pellets
  public getActivePowerPellets(): CollectibleItem[] {
    return this.getActiveItemsByType(CellType.POWER_PELLET);
  }

  // Get total count of active items
  public getActiveItemCount(): number {
    return Array.from(this.items.values()).filter(item => !item.collected).length;
  }

  // Get total count of active dots
  public getActiveDotCount(): number {
    return this.getActiveDots().length;
  }

  // Get total count of active power pellets
  public getActivePowerPelletCount(): number {
    return this.getActivePowerPellets().length;
  }

  // Check if all dots are collected
  public areAllDotsCollected(): boolean {
    return this.getActiveDotCount() === 0;
  }

  // Check if all items are collected
  public areAllItemsCollected(): boolean {
    return this.getActiveItemCount() === 0;
  }

  // Reset all items to uncollected state
  public reset(): void {
    for (const item of this.items.values()) {
      item.collected = false;
    }
  }

  // Clear all items
  public clear(): void {
    this.items.clear();
  }

  // Render all active collectible items
  public render(context: CanvasRenderingContext2D): void {
    const renderSystem = new RenderSystem(context);
    const time = Date.now() * 0.005;
    
    for (const item of this.items.values()) {
      if (!item.collected) {
        switch (item.type) {
          case CellType.DOT:
            renderSystem.drawDot(item.position);
            break;
          case CellType.POWER_PELLET:
            // Add pulsing animation to power pellets
            const pulse = Math.sin(time) * 0.2 + 1.0;
            renderSystem.drawPowerPellet(item.position, 12, pulse);
            break;
        }
      }
    }
  }

  // Get item by ID
  public getItem(id: string): CollectibleItem | undefined {
    return this.items.get(id);
  }

  // Get all items (including collected ones)
  public getAllItems(): CollectibleItem[] {
    return Array.from(this.items.values());
  }

  // Get statistics about collectibles
  public getStats(): {
    totalDots: number;
    totalPowerPellets: number;
    collectedDots: number;
    collectedPowerPellets: number;
    activeDots: number;
    activePowerPellets: number;
  } {
    const allItems = this.getAllItems();
    const dots = allItems.filter(item => item.type === CellType.DOT);
    const powerPellets = allItems.filter(item => item.type === CellType.POWER_PELLET);
    
    return {
      totalDots: dots.length,
      totalPowerPellets: powerPellets.length,
      collectedDots: dots.filter(dot => dot.collected).length,
      collectedPowerPellets: powerPellets.filter(pellet => pellet.collected).length,
      activeDots: dots.filter(dot => !dot.collected).length,
      activePowerPellets: powerPellets.filter(pellet => !pellet.collected).length,
    };
  }
}