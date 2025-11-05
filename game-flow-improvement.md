# 🎮 遊戲流程改進 - 按鈕狀態管理

## 新的遊戲流程

### 🎯 設計目標
1. **NEW GAME** 按鈕：從任何狀態回到菜單
2. **START GAME** 按鈕：只在菜單狀態下可用
3. **PAUSE** 按鈕：只在遊戲進行時可用
4. 提供清晰的視覺反饋

## 修改內容

### 1. 按鈕狀態管理
**位置**: `src/main.ts`

**新增方法**: `updateButtonStates()`
```typescript
private updateButtonStates(): void {
  const currentState = this.gameEngine.getGameState();
  
  // START GAME 按鈕 - 只在 MENU 狀態下可用
  if (startBtn) {
    const canStart = currentState === GameState.MENU;
    startBtn.style.opacity = canStart ? '1' : '0.5';
    startBtn.style.cursor = canStart ? 'pointer' : 'not-allowed';
    startBtn.title = canStart ? 'Start the game' : 'Return to menu first';
  }
  
  // PAUSE 按鈕 - 只在 PLAYING/PAUSED 狀態下可用
  if (pauseBtn) {
    const canPause = currentState === GameState.PLAYING || currentState === GameState.PAUSED;
    pauseBtn.style.opacity = canPause ? '1' : '0.5';
    pauseBtn.textContent = currentState === GameState.PAUSED ? 'RESUME' : 'PAUSE';
  }
}
```

### 2. 按鈕事件邏輯更新

#### START GAME 按鈕
```typescript
// 修改前：任何狀態都可以開始遊戲
startBtn?.addEventListener('click', () => {
  this.gameEngine.start();
});

// 修改後：只在 MENU 狀態下可以開始
startBtn?.addEventListener('click', () => {
  const currentState = this.gameEngine.getGameState();
  
  if (currentState === GameState.MENU) {
    this.gameEngine.start();
    this.updateButtonStates();
  } else {
    this.showStartGameBlocked(); // 視覺反饋
  }
});
```

#### NEW GAME 按鈕
```typescript
// 修改前：重置並立即開始遊戲
resetBtn?.addEventListener('click', () => {
  this.gameEngine.reset();
  // 自動開始遊戲
});

// 修改後：重置到菜單狀態
resetBtn?.addEventListener('click', () => {
  this.gameEngine.reset();        // 重置到 MENU 狀態
  this.updateButtonStates();      // 更新按鈕狀態
  // 用戶需要再次點擊 START GAME
});
```

#### PAUSE 按鈕
```typescript
// 修改後：只在適當狀態下工作
pauseBtn?.addEventListener('click', () => {
  const currentState = this.gameEngine.getGameState();
  
  if (currentState === GameState.PLAYING || currentState === GameState.PAUSED) {
    this.gameEngine.pause();
    this.updateButtonStates();
  } else {
    this.showPauseBlocked(); // 視覺反饋
  }
});
```

### 3. 視覺反饋系統

**按鈕被阻止時的紅色閃爍效果**:
```typescript
private showStartGameBlocked(): void {
  const startBtn = document.getElementById('startBtn');
  if (startBtn) {
    startBtn.style.backgroundColor = '#ef4444'; // 紅色
    startBtn.style.color = 'white';
    
    setTimeout(() => {
      startBtn.style.backgroundColor = originalColor;
      startBtn.style.color = '';
    }, 200);
  }
}
```

### 4. 自動狀態同步

**遊戲狀態變化時自動更新按鈕**:
```typescript
gameStateManager.onStateChange(() => {
  this.updateDifficultyButton();
  this.updateButtonStates();  // 新增：自動更新按鈕狀態
});
```

## 新的遊戲流程圖

```
┌─────────────┐    START GAME     ┌─────────────┐    Game Over/     ┌─────────────┐
│    MENU     │ ───────────────► │   PLAYING   │ ──── Victory ───► │ GAME_OVER/  │
│             │                  │             │                   │  VICTORY    │
│ ✅ START    │                  │ ✅ PAUSE    │                   │ ❌ START    │
│ ✅ NEW GAME │                  │ ✅ NEW GAME │                   │ ✅ NEW GAME │
│ ✅ DIFFICULTY│                  │ ❌ START    │                   │ ❌ PAUSE    │
└─────────────┘                  │ ❌ DIFFICULTY│                   │ ❌ DIFFICULTY│
       ▲                         └─────────────┘                   └─────────────┘
       │                                │                                   │
       │                                │ PAUSE                             │
       │                                ▼                                   │
       │                         ┌─────────────┐                           │
       │                         │   PAUSED    │                           │
       │                         │             │                           │
       │                         │ ✅ RESUME   │                           │
       │                         │ ✅ NEW GAME │                           │
       │                         │ ❌ START    │                           │
       │                         │ ❌ DIFFICULTY│                           │
       │                         └─────────────┘                           │
       │                                                                   │
       └─────────────────────────── NEW GAME ──────────────────────────────┘
```

## 按鈕狀態表

| 遊戲狀態 | START GAME | PAUSE/RESUME | NEW GAME | DIFFICULTY |
|----------|------------|--------------|----------|------------|
| MENU     | ✅ 可用    | ❌ 禁用      | ✅ 可用  | ✅ 可用    |
| PLAYING  | ❌ 禁用    | ✅ 可用(PAUSE)| ✅ 可用  | ❌ 禁用    |
| PAUSED   | ❌ 禁用    | ✅ 可用(RESUME)| ✅ 可用 | ❌ 禁用    |
| GAME_OVER| ❌ 禁用    | ❌ 禁用      | ✅ 可用  | ❌ 禁用    |
| VICTORY  | ❌ 禁用    | ❌ 禁用      | ✅ 可用  | ❌ 禁用    |

## 用戶體驗改進

### ✅ 優點
1. **清晰的流程**：用戶知道何時可以做什麼
2. **防止誤操作**：不能在錯誤的時機執行操作
3. **視覺反饋**：按鈕狀態和閃爍效果提供即時反饋
4. **一致性**：所有按鈕都遵循相同的狀態管理邏輯

### 🎯 新的用戶流程
1. **開始遊戲**：菜單 → 點擊 START GAME → 遊戲開始
2. **暫停遊戲**：遊戲中 → 點擊 PAUSE → 暫停 → 點擊 RESUME → 繼續
3. **重新開始**：任何狀態 → 點擊 NEW GAME → 回到菜單 → 點擊 START GAME → 新遊戲
4. **遊戲結束**：Game Over/Victory → 點擊 NEW GAME → 回到菜單 → 選擇難度 → 點擊 START GAME

現在遊戲流程更加直觀和用戶友好！🎮✨