# 🏆 計分版永久顯示功能

## 修改內容

### 🎯 目標
讓計分版在遊戲進行時也保持顯示，而不僅僅在菜單、遊戲結束或勝利時顯示。

## 修改詳情

### 1. 更新顯示邏輯
**位置**: `src/leaderboard/LeaderboardUI.ts`

**修改前**:
```typescript
public render(context: CanvasRenderingContext2D, gameState: GameState): void {
  // 只在特定狀態下顯示計分版
  if ((gameState === GameState.GAME_OVER || 
       gameState === GameState.VICTORY || 
       gameState === GameState.MENU) &&
      !this.leaderboardManager.isNameInputActive()) {
    
    this.renderBackground(context);
    this.renderLeaderboard(context);
  }
  
  // 姓名輸入時顯示在遊戲區域中央
  if (this.leaderboardManager.isNameInputActive()) {
    this.renderNameInputInGameArea(context);
  }
}
```

**修改後**:
```typescript
public render(context: CanvasRenderingContext2D, _gameState: GameState): void {
  // 在所有狀態下都顯示計分版（除了姓名輸入時）
  if (!this.leaderboardManager.isNameInputActive()) {
    this.renderBackground(context);
    this.renderLeaderboard(context);
  }
  
  // 姓名輸入時顯示在遊戲區域中央
  if (this.leaderboardManager.isNameInputActive()) {
    this.renderNameInputInGameArea(context);
  }
}
```

### 2. 簡化可見性檢查
**修改前**:
```typescript
public shouldRender(gameState: GameState): boolean {
  return gameState === GameState.GAME_OVER || 
         gameState === GameState.VICTORY || 
         gameState === GameState.MENU ||
         this.leaderboardManager.isNameInputActive();
}
```

**修改後**:
```typescript
public shouldRender(_gameState: GameState): boolean {
  // 總是渲染計分版（它會處理自己的顯示邏輯）
  return true;
}
```

## 新的顯示行為

### 🎮 各遊戲狀態下的計分版顯示

| 遊戲狀態 | 計分版顯示 | 說明 |
|----------|------------|------|
| MENU     | ✅ 顯示    | 顯示高分榜，讓玩家看到目標 |
| PLAYING  | ✅ 顯示    | **新增**：遊戲中也能看到高分榜 |
| PAUSED   | ✅ 顯示    | **新增**：暫停時也能查看高分 |
| GAME_OVER| ✅ 顯示    | 顯示高分榜（除非正在輸入姓名）|
| VICTORY  | ✅ 顯示    | 顯示高分榜（除非正在輸入姓名）|
| 姓名輸入 | ❌ 隱藏    | 姓名輸入界面顯示在遊戲區域中央 |

### 🎯 用戶體驗改進

#### ✅ 優點
1. **持續激勵**：遊戲中能看到目標分數，增加動力
2. **即時比較**：隨時知道自己的分數與高分的差距
3. **更好的沉浸感**：不需要結束遊戲就能查看排行榜
4. **一致性**：計分版始終可見，提供穩定的視覺參考

#### 🎮 實際效果
- **遊戲進行時**：右側計分版顯示當前高分榜
- **達成高分時**：能立即看到自己超越了哪些記錄
- **暫停時**：可以查看高分榜來設定目標
- **姓名輸入時**：計分版暫時隱藏，輸入界面在遊戲區域中央

### 🖥️ 視覺佈局

```
┌─────────────────────────────────────────────────────────────────────┐
│                    遊戲區域 (672px)                │  計分版 (280px)  │
│  ┌─────────────────────────────────────────────┐  │  ┌─────────────┐ │
│  │                                             │  │  │ HIGH SCORES │ │
│  │         🟡 ← → ↑ ↓                         │  │  │             │ │
│  │                                             │  │  │ 🥇 ALICE    │ │
│  │         👻  👻  👻  👻                     │  │  │    001500   │ │
│  │                                             │  │  │             │ │
│  │         ● ● ● ● ● ● ● ●                     │  │  │ 🥈 BOB      │ │
│  │                                             │  │  │    001200   │ │
│  │         SCORE: 000850                       │  │  │             │ │
│  │         LIVES: ❤️❤️❤️                        │  │  │ 🥉 CAROL    │ │
│  └─────────────────────────────────────────────┘  │  │    001000   │ │
│                                                   │  │             │ │
│                                                   │  │ 4. DAVID    │ │
│                                                   │  │    000800   │ │
│                                                   │  │             │ │
│                                                   │  │ 5. EVE      │ │
│                                                   │  │    000600   │ │
│                                                   │  └─────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### 🚀 技術實現
- **簡化邏輯**：移除複雜的狀態檢查
- **性能優化**：計分版只在姓名輸入時隱藏，其他時候都顯示
- **代碼清潔**：減少條件判斷，提高可維護性

現在計分版在所有遊戲狀態下都可見，提供更好的用戶體驗！🎮✨