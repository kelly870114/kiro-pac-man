# 設計文件

## 概述

Kiro 風格小精靈遊戲是一個基於 HTML5 Canvas 的網頁遊戲，採用模組化架構設計。遊戲使用 TypeScript 開發，提供類型安全和更好的開發體驗。整體設計遵循 Kiro 品牌的簡潔現代美學，使用清晰的色彩方案和流暢的動畫效果。

## 架構

### 整體架構

```
遊戲應用程式
├── 遊戲引擎 (GameEngine)
├── 渲染系統 (RenderSystem)
├── 輸入管理器 (InputManager)
├── 遊戲狀態管理器 (GameStateManager)
├── 實體系統 (EntitySystem)
└── 音效系統 (AudioSystem)
```

### 技術棧

- **前端框架**: 純 TypeScript/JavaScript (無外部框架依賴)
- **渲染**: HTML5 Canvas API
- **建構工具**: Vite (快速開發和建構)
- **樣式**: CSS3 (Kiro 品牌風格)
- **類型檢查**: TypeScript
- **模組系統**: ES6 Modules

## 組件和介面

### 核心遊戲引擎 (GameEngine)

```typescript
interface GameEngine {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  gameLoop(): void;
  start(): void;
  pause(): void;
  reset(): void;
  update(deltaTime: number): void;
  render(): void;
}
```

**職責**:

- 管理主要遊戲循環 (60 FPS)
- 協調各個系統的更新和渲染
- 處理遊戲狀態轉換

### 實體系統 (EntitySystem)

#### 玩家角色 (Player)

```typescript
interface Player {
  position: Vector2D;
  direction: Direction;
  speed: number;
  animationFrame: number;
  move(direction: Direction): void;
  update(deltaTime: number): void;
  render(context: CanvasRenderingContext2D): void;
}
```

#### 鬼怪實體 (Ghost)

```typescript
interface Ghost {
  position: Vector2D;
  direction: Direction;
  speed: number;
  state: GhostState; // CHASE, SCATTER, FRIGHTENED, EATEN
  color: string;
  aiStrategy: AIStrategy;
  update(deltaTime: number, playerPosition: Vector2D): void;
  render(context: CanvasRenderingContext2D): void;
}
```

#### 迷宮系統 (Maze)

```typescript
interface Maze {
  grid: CellType[][];
  width: number;
  height: number;
  dots: Vector2D[];
  powerPellets: Vector2D[];
  walls: Vector2D[];
  isWall(x: number, y: number): boolean;
  collectDot(x: number, y: number): boolean;
  collectPowerPellet(x: number, y: number): boolean;
  render(context: CanvasRenderingContext2D): void;
}
```

### 輸入管理器 (InputManager)

```typescript
interface InputManager {
  keys: Map<string, boolean>;
  onKeyDown(event: KeyboardEvent): void;
  onKeyUp(event: KeyboardEvent): void;
  isKeyPressed(key: string): boolean;
  getDirection(): Direction | null;
}
```

### 遊戲狀態管理器 (GameStateManager)

```typescript
interface GameStateManager {
  currentState: GameState;
  score: number;
  lives: number;
  level: number;
  setState(newState: GameState): void;
  updateScore(points: number): void;
  checkWinCondition(): boolean;
  checkGameOverCondition(): boolean;
}
```

### 碰撞檢測系統 (CollisionSystem)

```typescript
interface CollisionSystem {
  checkPlayerWallCollision(player: Player, maze: Maze): boolean;
  checkPlayerDotCollision(player: Player, maze: Maze): Vector2D | null;
  checkPlayerGhostCollision(player: Player, ghosts: Ghost[]): Ghost | null;
  checkPlayerPowerPelletCollision(player: Player, maze: Maze): Vector2D | null;
}
```

## 資料模型

### 基礎類型

```typescript
interface Vector2D {
  x: number;
  y: number;
}

enum Direction {
  UP = "UP",
  DOWN = "DOWN",
  LEFT = "LEFT",
  RIGHT = "RIGHT",
}

enum GameState {
  MENU = "MENU",
  PLAYING = "PLAYING",
  PAUSED = "PAUSED",
  GAME_OVER = "GAME_OVER",
  VICTORY = "VICTORY",
}

enum CellType {
  EMPTY = 0,
  WALL = 1,
  DOT = 2,
  POWER_PELLET = 3,
  GHOST_SPAWN = 4,
  PLAYER_SPAWN = 5,
}

enum GhostState {
  CHASE = "CHASE",
  SCATTER = "SCATTER",
  FRIGHTENED = "FRIGHTENED",
  EATEN = "EATEN",
}
```

### 遊戲配置

```typescript
interface GameConfig {
  canvas: {
    width: number;
    height: number;
  };
  grid: {
    cellSize: number;
    rows: number;
    cols: number;
  };
  player: {
    speed: number;
    animationSpeed: number;
  };
  ghosts: {
    count: number;
    speed: number;
    frightenedDuration: number;
  };
  scoring: {
    dotPoints: number;
    powerPelletPoints: number;
    ghostPoints: number;
  };
  colors: {
    primary: string; // Kiro主色 #874AF6
    secondary: string; // Kiro輔助色
    accent: string; // 強調色
    background: string; // 背景色
    text: string; // 文字色 白色
  };
}
```

## 能量球機制系統

### 設計概述

能量球系統提供玩家臨時的優勢，讓鬼怪進入脆弱狀態，可以被玩家吃掉獲得額外分數。

### 核心組件

#### PowerPelletManager

```typescript
interface PowerPelletManager {
  activateEffect(): void;
  update(deltaTime: number): void;
  isEffectActive(): boolean;
  getTimeRemaining(): number;
  isEffectEndingSoon(): boolean;
}
```

#### 效果系統

- **持續時間**: 10 秒的能量球效果
- **計時器系統**: 精確的毫秒級倒數計時
- **視覺回饋**: 進度條和剩餘時間顯示
- **警告機制**: 最後 3 秒閃爍警告

#### 鬼怪狀態管理

1. **脆弱狀態 (FRIGHTENED)**

   - 鬼怪變為藍色
   - 移動速度減半
   - 行為變為隨機逃跑

2. **視覺變化**

   - 正常時：藍色鬼怪
   - 即將結束：白色閃爍

3. **被吃掉狀態 (EATEN)**
   - 鬼怪變為眼睛狀態
   - 快速返回生成點
   - 3 秒後重生為正常狀態

#### 分數系統

- **能量球收集**: 50 分
- **吃掉鬼怪**: 200 分
- **連續吃鬼**: 可考慮實作倍數加分

### UI 整合

- **效果指示器**: 右上角顯示 "POWER MODE!"
- **倒數計時**: 視覺進度條和數字倒數
- **閃爍警告**: 效果即將結束時的視覺提示

## 鬼怪碰撞檢測系統

### 設計概述

鬼怪碰撞檢測系統確保鬼怪像玩家一樣遵循迷宮路徑，不能穿牆移動。

### 核心組件

#### 碰撞檢測方法

```typescript
interface GhostCollisionSystem {
  canMoveInDirection(direction: Direction, maze: Maze): boolean;
  handleWallCollision(maze: Maze): void;
  getDirectionVector(direction: Direction): Vector2D;
}
```

#### 智能路徑選擇

- **預測性檢測**: 在移動前檢查目標位置是否有效
- **動態路徑調整**: 撞牆時立即尋找替代路徑
- **方向優先級**: 優先選擇非反向的有效方向
- **避免卡住**: 確保總能找到至少一個可行方向

#### AI 行為整合

每種 AI 行為都整合了碰撞檢測：

1. **追逐模式 (Chase)**

   - 計算朝向玩家的理想方向
   - 檢查該方向是否可行
   - 如果被阻擋，選擇最接近的有效方向

2. **散佈模式 (Scatter)**

   - 從所有有效方向中隨機選擇
   - 優先選擇非反向方向

3. **恐懼模式 (Frightened)**

   - 隨機選擇有效方向進行逃跑
   - 更高的隨機性，較少避免反向

4. **返回模式 (Eaten)**
   - 計算朝向生成點的方向
   - 如果直接路徑被阻擋，使用替代路徑

### 個性化行為系統

#### 鬼怪個性設計

每個鬼怪都有獨特的行為模式：

1. **紅鬼 (Aggressive)**: 直接追逐玩家 - 從左上角開始
2. **粉鬼 (Ambush)**: 嘗試攔截玩家路徑 - 從右上角開始
3. **青鬼 (Patrol)**: 混合追逐和巡邏行為 - 從左下角開始
4. **橙鬼 (Shy)**: 近距離時會逃跑，遠距離時追逐 - 從右下角開始

#### 鬼怪生成位置

鬼怪從迷宮的四個角落開始，創造更具挑戰性和策略性的遊戲體驗：

- **左上角** (1, 1): 紅鬼生成位置
- **右上角** (19, 1): 粉鬼生成位置
- **左下角** (1, 16): 青鬼生成位置
- **右下角** (19, 16): 橙鬼生成位置

這種分散式的生成設計讓玩家需要同時應對來自不同方向的威脅，增加了遊戲的策略深度。

#### 行為參數

- **方向改變間隔**: 每個鬼怪有不同的決策頻率 (500ms-1100ms)
- **行為權重**: 不同情況下的行為選擇概率
- **狀態切換**: 在 CHASE 和 SCATTER 模式間動態切換

## 錯誤處理

### 遊戲循環錯誤處理

- 使用 try-catch 包裝遊戲循環，防止單一錯誤導致整個遊戲崩潰
- 實作錯誤恢復機制，在非致命錯誤時繼續遊戲
- 記錄錯誤資訊到控制台，便於除錯

### 資源載入錯誤處理

- 實作資源載入失敗的後備方案
- 提供載入進度指示器
- 在資源載入失敗時顯示友善的錯誤訊息

### 輸入驗證

- 驗證所有使用者輸入，防止無效操作
- 處理快速連續按鍵輸入
- 實作輸入緩衝機制，提升響應性

## 測試策略

### 單元測試

- **實體邏輯測試**: 測試玩家移動、鬼怪 AI、碰撞檢測
- **遊戲狀態測試**: 測試分數計算、勝利/失敗條件
- **工具函數測試**: 測試向量運算、方向轉換等工具函數

### 整合測試

- **遊戲循環測試**: 測試完整的更新-渲染循環
- **系統互動測試**: 測試各系統間的協作
- **狀態轉換測試**: 測試遊戲狀態間的正確轉換

### 效能測試

- **幀率測試**: 確保穩定的 60 FPS 效能
- **記憶體使用測試**: 監控記憶體洩漏
- **響應時間測試**: 測試輸入響應延遲

### 瀏覽器相容性測試

- 在 Chrome、Firefox、Safari 上測試
- 測試不同螢幕尺寸的響應式行為
- 驗證觸控裝置的相容性

## 難度系統設計

### 難度等級配置

遊戲提供三個難度等級，每個等級都有不同的遊戲參數：

#### 🟢 **Easy (簡單)**

- **玩家速度**: 120 像素/秒 (最快)
- **鬼怪速度**: 60 像素/秒 (最慢)
- **鬼怪數量**: 只有 2 個鬼怪
- **能量球效果**: 12 秒 (最長)
- **鬼怪 AI**: 較不積極，更多散佈模式 (40% 散佈機率)
- **決策速度**: 800ms 間隔 (較慢)
- **適合**: 新手玩家，想要輕鬆體驗

#### 🟡 **Medium (中等)**

- **玩家速度**: 100 像素/秒 (標準)
- **鬼怪速度**: 80 像素/秒 (標準)
- **鬼怪數量**: 3 個鬼怪
- **能量球效果**: 10 秒 (標準)
- **鬼怪 AI**: 平衡的攻擊性 (20% 散佈機率)
- **決策速度**: 600ms 間隔 (標準)
- **適合**: 一般玩家，平衡的遊戲體驗

#### 🔴 **Hard (困難)**

- **玩家速度**: 90 像素/秒 (最慢)
- **鬼怪速度**: 100 像素/秒 (最快)
- **鬼怪數量**: 4 個鬼怪全部啟用
- **能量球效果**: 7 秒 (最短)
- **鬼怪 AI**: 極具攻擊性 (只有 10% 散佈機率)
- **決策速度**: 400ms 間隔 (最快)
- **適合**: 高手玩家，極具挑戰性

### 難度切換限制

為了保持遊戲的公平性和完整性，難度只能在特定時機切換：

#### 允許切換的狀態

- **MENU**: 主選單狀態
- **DIFFICULTY_SELECT**: 難度選擇畫面
- **GAME_OVER**: 遊戲結束狀態
- **VICTORY**: 遊戲勝利狀態

#### 禁止切換的狀態

- **PLAYING**: 遊戲進行中
- **PAUSED**: 遊戲暫停中

#### UI 回饋機制

- 當難度可以切換時，按鈕正常顯示且可點擊
- 當難度不可切換時，按鈕變為半透明且顯示禁用狀態
- 嘗試在禁止狀態下切換難度時，按鈕會短暫閃紅色提示

## 視覺設計規範

### Kiro 品牌色彩

- **主色**: #874AF6 (Kiro 紫色) - 用於迷宮牆壁和 UI 元素
- **輔助色**: #A78BFA (淺紫色) - 用於輔助 UI 和邊框
- **強調色**: #F59E0B (橙色，用於能量球和特效)
- **背景色**: #1F2937 (深灰色)
- **文字色**: #FFFFFF (白色)

### 視覺設計特色

#### 像素風格設計

- **標題字體**: 使用 'Press Start 2P' 像素風格字體
- **UI 元素**: 移除圓角，採用方形像素風格設計
- **陰影效果**: 使用階梯式陰影而非漸變

#### 角色設計

- **Pac-Man**: 白色實體配 Kiro 紫色邊框，符合品牌色彩
- **迷宮**: 使用 Kiro 紫色作為牆壁顏色，統一視覺風格
- **鬼怪**: 保持經典的多彩設計，與紫色主題形成對比

### 動畫設計

- 使用緩動函數創造流暢的移動動畫
- 實作粒子效果增強視覺回饋
- 鬼怪脆弱狀態使用閃爍效果
- 收集物品時的縮放動畫

### UI 設計

- 簡潔的分數顯示在頂部
- 生命值使用小精靈圖示表示
- 遊戲結束畫面使用卡片式設計
- 按鈕採用 Kiro 設計系統的樣式

## 效能最佳化

### 渲染最佳化

- 使用離屏 Canvas 預渲染靜態元素
- 實作髒矩形更新，只重繪變化區域
- 使用物件池減少垃圾回收

### 記憶體管理

- 避免在遊戲循環中創建新物件
- 重用向量和其他頻繁使用的物件
- 適當清理事件監聽器和定時器

### 網路最佳化

- 壓縮和最佳化遊戲資源
- 使用適當的快取策略
- 實作漸進式載入
