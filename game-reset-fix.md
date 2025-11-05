# 🔧 遊戲重置問題修復

## 問題描述
- Game Over 後點擊 Start Game 會延續之前的分數
- 生命值不會重置為3，只剩1條命

## 修復內容

### 1. GameStateManager.startGame() 修復
**位置**: `src/gamestate/GameStateManager.ts`

**修改前**:
```typescript
public startGame(): void {
  if (this.currentState === GameState.GAME_OVER || this.currentState === GameState.VICTORY) {
    this.setState(GameState.PLAYING); // 只改變狀態，不重置數據
  }
}
```

**修改後**:
```typescript
public startGame(): void {
  // 從 Game Over 或 Victory 狀態開始新遊戲時重置所有數據
  if (this.currentState === GameState.GAME_OVER || this.currentState === GameState.VICTORY) {
    this.score = 0;      // 重置分數
    this.lives = 3;      // 重置生命值為3
    this.level = 1;      // 重置關卡
    console.log('🔄 Game data reset for new game: Score=0, Lives=3, Level=1');
    
    // 通知UI更新分數顯示
    this.onScoreUpdateCallbacks.forEach(callback => {
      callback(this.score, -this.score);
    });
  }
  
  this.setState(GameState.PLAYING);
}
```

### 2. GameEngine.start() 修復
**位置**: `src/engine/GameEngine.ts`

**新增功能**:
```typescript
public start(): void {
  // 從 Game Over 或 Victory 狀態開始時重置遊戲世界
  if (this.gameStateManager.currentState === GameState.GAME_OVER || 
      this.gameStateManager.currentState === GameState.VICTORY) {
    console.log('🔄 Resetting game world for new game...');
    
    // 重置迷宮（恢復所有點點和能量球）
    this.maze.reset();
    
    // 重置玩家位置
    const playerSpawnPosition = this.maze.getPlayerSpawnPosition();
    this.player.reset(playerSpawnPosition);
    
    // 重置鬼怪位置和狀態
    this.ghostManager.reset();
    const ghostSpawnPositions = this.maze.getGhostSpawnPositions();
    if (ghostSpawnPositions.length > 0) {
      this.ghostManager.setSpawnPositions(ghostSpawnPositions);
    }
  }
  
  // 繼續原有的啟動邏輯...
}
```

## 測試步驟

### ✅ 驗證修復
1. 開始新遊戲
2. 故意讓遊戲結束（被鬼抓到或按G鍵）
3. 點擊 "START GAME" 按鈕
4. 確認：
   - 分數重置為 0
   - 生命值重置為 3
   - 關卡重置為 1
   - 所有點點和能量球都恢復了
   - 玩家和鬼怪回到初始位置

### 🎯 預期行為
- **Game Over → Start Game**: 完全重置，就像第一次開始遊戲
- **Menu → Start Game**: 正常開始新遊戲
- **Victory → Start Game**: 完全重置，開始新遊戲
- **Pause → Resume**: 繼續當前遊戲（不重置）

## 技術細節

### 重置的內容
1. **遊戲狀態**: 分數、生命值、關卡
2. **遊戲世界**: 迷宮中的點點和能量球
3. **角色位置**: 玩家和鬼怪回到出生點
4. **鬼怪狀態**: 重置為初始狀態
5. **UI顯示**: 分數顯示更新

### 保持的內容
- 難度設定（用戶選擇的難度不會改變）
- 計分版記錄（高分記錄保持不變）

現在遊戲的重置邏輯已經完全修復！🎮