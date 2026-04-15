# 模块详细说明文档

## 1. 模块总览

```
src/
├── core/                 # 核心层 - 基础能力和算法
│   ├── constants.js      # 常量定义
│   ├── Tile.js          # 麻将牌类
│   ├── TileSet.js       # 牌组工具类
│   ├── WinChecker.js    # 胡牌判定
│   ├── ActionChecker.js # 操作判定
│   └── ScoreCalculator.js # 计分系统
│
├── game/                 # 游戏层 - 核心流程控制
│   ├── GameEngine.js    # 游戏引擎
│   ├── MahjongGame.js   # 游戏主类
│   ├── PlayerController.js # 玩家控制器
│   └── AIController.js  # AI控制器
│
├── managers/             # 管理层 - 状态和数据管理
│   ├── GameStateManager.js # 状态管理
│   ├── TurnManager.js   # 回合管理
│   └── StorageManager.js # 存储管理
│
├── ui/                   # 表现层 - 视觉和交互
│   ├── UIManager.js     # UI管理器
│   ├── TileRenderer.js  # 牌面渲染
│   └── AnimationManager.js # 动画管理
│
└── config/               # 配置层
    └── levels.json      # 关卡配置
```

---

## 2. 核心层模块

### 2.1 constants.js

**职责**：定义游戏中使用的所有常量。

**导出内容**：

| 常量名 | 类型 | 说明 |
|--------|------|------|
| SUIT_TYPES | Object | 花色类型枚举 |
| WIND_TYPES | Object | 风牌类型枚举 |
| MELD_TYPE | Object | 牌组类型枚举 |
| ACTION_TYPE | Object | 操作类型枚举 |
| GAME_STATE | Object | 游戏状态枚举 |
| GAME_CONFIG | Object | 游戏配置参数 |
| SCORE_CONFIG | Object | 计分配置 |
| LEVEL_CONFIG | Array | 关卡配置数组 |
| COLORS | Object | UI颜色配置 |
| UI_CONFIG | Object | UI参数配置 |

**使用示例**：

```javascript
import { SUIT_TYPES, ACTION_TYPE, GAME_CONFIG } from './constants.js';

// 检查是否为万牌
if (tile.suit === SUIT_TYPES.WAN) { ... }

// 检查操作类型
if (action === ACTION_TYPE.CHI) { ... }

// 获取配置
const maxRounds = GAME_CONFIG.MAX_ROUNDS; // 20
```

---

### 2.2 Tile.js

**职责**：麻将牌实体类，表示单张麻将牌的数据和行为。

**类结构**：

```javascript
class Tile {
  // 属性
  suit: string       // 花色
  value: number|string // 牌值
  id: number         // 唯一ID
  isSelected: boolean // 是否选中
  isRevealed: boolean // 是否亮出

  // 方法
  constructor(suit, value, id)
  isSame(other): boolean
  isNumeric(): boolean
  getScore(): number
  toString(): string
  toJSON(): object
  clone(): Tile

  // 静态方法
  static fromJSON(json): Tile
}
```

**核心算法**：

```javascript
// 牌值比较
isSame(other) {
  return this.suit === other.suit && this.value === other.value;
}

// 分值计算
getScore() {
  if (this.suit === SUIT_TYPES.FENG) {
    return 10; // 风牌固定10分
  }
  return this.value; // 数字牌按牌面计分
}
```

**依赖关系**：
- 依赖 `constants.js`

---

### 2.3 TileSet.js

**职责**：牌组工具类，提供牌组相关的静态方法。

**核心方法**：

#### createFullSet()

创建完整的136张牌。

```javascript
static createFullSet() {
  const tiles = [];
  let id = 0;

  // 万、筒、条各36张
  [SUIT_TYPES.WAN, SUIT_TYPES.TONG, SUIT_TYPES.TIAO].forEach(suit => {
    for (let value = 1; value <= 9; value++) {
      for (let i = 0; i < 4; i++) {
        tiles.push(new Tile(suit, value, id++));
      }
    }
  });

  // 风牌28张
  Object.values(WIND_TYPES).forEach(wind => {
    for (let i = 0; i < 4; i++) {
      tiles.push(new Tile(SUIT_TYPES.FENG, wind, id++));
    }
  });

  return tiles;
}
```

#### shuffle(tiles)

使用 Fisher-Yates 算法洗牌。

```javascript
static shuffle(tiles) {
  const result = [...tiles];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
```

#### sortTiles(tiles)

按花色和牌值排序。

```javascript
static sortTiles(tiles) {
  const suitOrder = { wan: 0, tong: 1, tiao: 2, feng: 3 };
  const windOrder = { dong: 0, nan: 1, xi: 2, bei: 3, zhong: 4, fa: 5, bai: 6 };

  return [...tiles].sort((a, b) => {
    if (a.suit !== b.suit) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    if (a.suit === SUIT_TYPES.FENG) {
      return windOrder[a.value] - windOrder[b.value];
    }
    return a.value - b.value;
  });
}
```

**依赖关系**：
- 依赖 `Tile.js`
- 依赖 `constants.js`

---

### 2.4 WinChecker.js

**职责**：胡牌判定，检测手牌是否满足胡牌条件，识别番型。

**核心算法**：

#### checkWin(handTiles, melds)

主入口，检测是否可以胡牌。

```javascript
static checkWin(handTiles, melds) {
  const result = {
    canWin: false,
    patterns: [],
    fanTypes: [],
    multiplier: 1
  };

  // 基础胡牌检测（3N+2结构）
  if (this.checkBasicWin(handTiles)) {
    result.canWin = true;
    result.patterns.push('平胡');
  }

  // 特殊牌型检测
  if (this.checkQiDui(handTiles)) {
    result.canWin = true;
    result.patterns.push('七对');
    result.fanTypes.push({ name: '七对', multiplier: 2 });
  }

  // 更多番型检测...

  // 计算总倍数
  result.multiplier = this.calculateMultiplier(result.fanTypes);

  return result;
}
```

#### checkBasicWin(tiles)

检测基础胡牌（3N+2结构）。

```javascript
static checkBasicWin(tiles) {
  // 必须是14张牌（3*4+2 或加上吃碰杠）
  if (tiles.length % 3 !== 2) return false;

  // 尝试每张牌作为将牌
  const tileMap = this.groupTiles(tiles);

  for (const [key, count] of Object.entries(tileMap)) {
    if (count >= 2) {
      // 移除将牌后，检查剩余牌是否都能组成顺子或刻子
      const remaining = this.removeTiles(tiles, key, 2);
      if (this.canFormMelds(remaining)) {
        return true;
      }
    }
  }

  return false;
}
```

#### canFormMelds(tiles)

递归检测是否能全部组成顺子或刻子。

```javascript
static canFormMelds(tiles) {
  if (tiles.length === 0) return true;

  const sorted = TileSet.sortTiles(tiles);
  const first = sorted[0];

  // 尝试组成刻子
  if (this.tryKezi(sorted, first)) {
    const remaining = this.removeKezi(sorted, first);
    if (this.canFormMelds(remaining)) return true;
  }

  // 尝试组成顺子
  if (first.isNumeric() && this.tryShunzi(sorted, first)) {
    const remaining = this.removeShunzi(sorted, first);
    if (this.canFormMelds(remaining)) return true;
  }

  return false;
}
```

**番型检测方法**：

| 方法 | 说明 | 倍数 |
|------|------|------|
| checkQiDui | 七对（7个对子） | 2× |
| checkDuiDuiHu | 对对胡（全部刻子） | 2× |
| checkHunYiSe | 混一色（一种花色+字牌） | 3× |
| checkQingYiSe | 清一色（只有一种花色） | 4× |
| checkZiYiSe | 字一色（全部字牌） | 5× |
| checkMenQing | 门清（没有吃碰杠） | 1.5× |

**依赖关系**：
- 依赖 `TileSet.js`
- 依赖 `constants.js`

---

### 2.5 ActionChecker.js

**职责**：操作判定，检测吃/碰/杠操作的合法性。

**核心方法**：

#### getAvailableActions(handTiles, targetTile, gameState)

获取所有可用操作。

```javascript
static getAvailableActions(handTiles, targetTile, gameState) {
  const actions = {
    chi: [],
    peng: false,
    gang: false,
    hu: false,
    anGang: []
  };

  if (!targetTile) return actions;

  // 检查吃牌（每关限2次）
  if (gameState.chiCount < 2) {
    actions.chi = this.getChiCombinations(handTiles, targetTile);
  }

  // 检查碰牌
  actions.peng = this.canPeng(handTiles, targetTile);

  // 检查杠牌
  actions.gang = this.canGang(handTiles, targetTile);

  // 检查胡牌
  const testHand = [...handTiles, targetTile];
  const winResult = WinChecker.checkWin(testHand, gameState.melds || []);
  actions.hu = winResult.canWin;
  actions.huResult = winResult;

  return actions;
}
```

#### getChiCombinations(handTiles, targetTile)

获取可吃的组合。

```javascript
static getChiCombinations(handTiles, targetTile) {
  const combinations = [];

  // 字牌不能吃
  if (targetTile.suit === SUIT_TYPES.FENG) return combinations;

  const targetValue = targetTile.value;
  const suit = targetTile.suit;
  const sameSuitTiles = handTiles.filter(t => t.suit === suit);

  // 三种吃法
  const patterns = [
    [1, 2],   // 目标牌最小
    [-1, 1],  // 目标牌居中
    [-2, -1]  // 目标牌最大
  ];

  patterns.forEach(pattern => {
    const needed1 = targetValue + pattern[0];
    const needed2 = targetValue + pattern[1];

    if (needed1 >= 1 && needed1 <= 9 && needed2 >= 1 && needed2 <= 9) {
      const tile1 = sameSuitTiles.find(t => t.value === needed1);
      const tile2 = sameSuitTiles.find(t =>
        t.value === needed2 && (!tile1 || t.id !== tile1.id)
      );

      if (tile1 && tile2) {
        combinations.push({
          type: MELD_TYPE.SHUNZI,
          tiles: [tile1, tile2],
          targetTile,
          values: [needed1, needed2, targetValue].sort((a, b) => a - b)
        });
      }
    }
  });

  return combinations;
}
```

**依赖关系**：
- 依赖 `WinChecker.js`
- 依赖 `constants.js`

---

### 2.6 ScoreCalculator.js

**职责**：计分系统，计算各种操作的得分。

**计分规则**：

| 操作 | 得分 | 说明 |
|------|------|------|
| 出牌 | 1-10 | 数字牌按牌面，风牌10分 |
| 吃牌 | 10 | 每关限2次 |
| 碰牌 | 20 | 无限制 |
| 杠牌 | 50 | 无限制 |
| 胡牌 | 100×倍数 | 根据番型计算 |

**核心方法**：

```javascript
static calculateHuScore(winResult) {
  const baseScore = SCORE_CONFIG.HU_BASE_SCORE; // 100
  return Math.floor(baseScore * winResult.multiplier);
}

static getLevelRating(score, targetScore) {
  const ratio = score / targetScore;
  if (ratio >= 1.5) return 'S';
  if (ratio >= 1.2) return 'A';
  if (ratio >= 1.0) return 'B';
  return 'C';
}
```

**依赖关系**：
- 依赖 `constants.js`

---

## 3. 游戏层模块

### 3.1 GameEngine.js

**职责**：游戏引擎，整合所有游戏模块，控制游戏主流程。

**类结构**：

```javascript
class GameEngine {
  // 依赖
  gameStateManager: GameStateManager
  turnManager: TurnManager
  aiController: AIController
  playerController: PlayerController

  // 状态
  currentSystemTile: Tile
  systemDiscardedThisRound: Tile[]
  allDiscardedTiles: Tile[]
  eventCallbacks: Map

  // 生命周期
  constructor()
  startGame(level)
  startLevel(level)
  restartLevel()
  restartGame()
  nextLevel()

  // 回合控制
  startSystemTurn()
  systemDiscardNext()
  startPlayerTurn()

  // 玩家操作
  handlePlayerResponse(actionType, actionData)
  handlePlayerDiscard(tile)
  handlePlayerAnGang(option)
  handlePlayerSelfHu()

  // 事件系统
  on(event, callback)
  off(event, callback)
  emit(event, data)

  // 存档
  saveGame()
  loadGame(data)
  getGameState()
}
```

**游戏流程**：

```
startGame(level)
    │
    ▼
startLevel(level)
    │
    ├── 初始化牌库 (aiController.initialize())
    ├── 发牌 (playerController.dealInitialHand())
    └── 开始系统回合 (startSystemTurn())
            │
            ▼
    ┌─► systemDiscardNext()
    │       │
    │       ├── AI出牌
    │       └── 切换到玩家响应
    │               │
    │               ▼
    │       handlePlayerResponse()
    │           │
    │           ├── PASS → 继续系统出牌或进入玩家回合
    │           ├── CHI/PENG/GANG → 执行操作，等待出牌
    │           └── HU → 结束关卡
    │               │
    │               ▼
    │       startPlayerTurn()
    │           │
    │           ├── 摸牌
    │           └── 等待出牌或自摸胡牌
    │               │
    │               ▼
    │       handlePlayerDiscard()
    │           │
    │           └── 下一回合
    │               │
    └───────────────┘
```

**依赖关系**：
- 依赖所有 Manager 类
- 依赖 `PlayerController.js`
- 依赖 `AIController.js`
- 依赖核心层所有类

---

### 3.2 MahjongGame.js

**职责**：游戏主类，作为入口协调 GameEngine 和 UIManager。

**类结构**：

```javascript
class MahjongGame {
  gameEngine: GameEngine
  uiManager: UIManager
  animationManager: AnimationManager
  storageManager: StorageManager
  availableActions: Actions

  constructor(canvas)
  setupEventListeners()
  setupUICallbacks()
  handleTileClick(tileInfo)
  handleButtonClick(buttonId)
  handleModalAction(action)
  render()
  start(level)
}
```

**职责划分**：

| 方法 | 职责 |
|------|------|
| setupEventListeners | 监听 GameEngine 事件，更新 UI |
| setupUICallbacks | 设置 UI 回调，处理用户交互 |
| handleTileClick | 处理牌点击（出牌/选牌） |
| handleButtonClick | 处理按钮点击（吃/碰/杠/胡/过） |
| render | 收集数据，调用 UIManager 渲染 |

**依赖关系**：
- 依赖 `GameEngine.js`
- 依赖 `UIManager.js`
- 依赖 `AnimationManager.js`
- 依赖 `StorageManager.js`

---

### 3.3 PlayerController.js

**职责**：管理玩家手牌和操作执行。

**核心功能**：

1. **手牌管理**：添加、移除、排序手牌
2. **选择管理**：记录用户选择的牌（用于吃牌）
3. **操作执行**：执行吃/碰/杠/胡操作
4. **操作验证**：验证操作合法性

**状态数据**：

```javascript
{
  handTiles: Tile[],     // 手牌
  melds: Meld[],         // 已亮出牌组
  selectedTiles: Tile[], // 选中的牌
  drawnTile: Tile        // 刚摸到的牌
}
```

---

### 3.4 AIController.js

**职责**：控制系统出牌和牌库管理。

**核心功能**：

1. **牌库管理**：初始化、洗牌、发牌
2. **系统出牌**：从牌库顶部取牌
3. **玩家摸牌**：从牌库给玩家发牌

**状态数据**：

```javascript
{
  tilePool: Tile[],     // 牌库
  discardedTiles: Tile[] // 已打出的牌
}
```

---

## 4. 管理层模块

### 4.1 GameStateManager.js

**职责**：集中管理游戏状态，提供状态变更接口。

**状态数据**：

```javascript
{
  gameState: string,   // 游戏状态
  level: number,       // 当前关卡
  round: number,       // 当前回合
  maxRounds: number,   // 最大回合
  score: number,       // 当前分数
  targetScore: number, // 目标分数
  chiCount: number,    // 吃牌次数
  maxChiCount: number, // 最大吃牌次数
  remainingTiles: number // 剩余牌数
}
```

**事件发布**：

| 事件 | 触发时机 |
|------|---------|
| gameStateChange | 状态切换时 |
| scoreChange | 分数变化时 |
| levelStart | 关卡开始时 |
| gameEnd | 游戏结束时 |

---

### 4.2 TurnManager.js

**职责**：管理回合切换逻辑。

**核心逻辑**：

```javascript
processAction(actionType, actionData) {
  const result = { success: false };

  switch (actionType) {
    case ACTION_TYPE.PASS:
      result.success = true;
      result.nextPhase = 'continueOrNext';
      break;

    case ACTION_TYPE.CHI:
    case ACTION_TYPE.PENG:
    case ACTION_TYPE.GANG:
      result.success = true;
      result.needDiscard = true; // 需要出牌
      break;

    case ACTION_TYPE.HU:
      result.success = true;
      result.gameEnd = true;
      break;
  }

  return result;
}
```

---

### 4.3 StorageManager.js

**职责**：处理游戏数据的持久化存储。

**存储接口**：

```javascript
class StorageManager {
  // 游戏存档
  async saveGameState(data): Promise<void>
  async loadGameState(): Promise<Object|null>
  async clearGameState(): Promise<void>
  async hasSavedGame(): Promise<boolean>

  // 最高分
  async saveHighScore(level, score): Promise<void>
  async getHighScore(level): Promise<number>

  // 设置
  async saveSettings(settings): Promise<void>
  async loadSettings(): Promise<Object>
}
```

**环境适配**：

```javascript
// 检测运行环境
const isWxEnv = typeof wx !== 'undefined';

// 存储方法
const storage = {
  setItem: isWxEnv
    ? (key, value) => wx.setStorageSync(key, value)
    : (key, value) => localStorage.setItem(key, value),

  getItem: isWxEnv
    ? (key) => wx.getStorageSync(key)
    : (key) => localStorage.getItem(key)
};
```

---

## 5. 表现层模块

### 5.1 UIManager.js

**职责**：管理整体 UI 布局、事件处理、界面渲染。

**布局区域**：

```
┌─────────────────────────────────────────┐
│           信息面板 (InfoPanel)           │  关卡、回合、分数等
├─────────────────────────────────────────┤
│        系统出牌区 (SystemDiscard)        │  当前回合系统打出的牌
├─────────────────────────────────────────┤
│         过牌区 (DiscardPool)            │  所有已打出的牌
├─────────────────────────────────────────┤
│        玩家亮牌区 (MeldsArea)           │  吃/碰/杠的牌组
├─────────────────────────────────────────┤
│        操作按钮区 (ActionButtons)        │  过/吃/碰/杠/胡
├─────────────────────────────────────────┤
│         手牌区 (HandTiles)              │  玩家手牌
└─────────────────────────────────────────┘
```

**事件处理**：

```javascript
// 点击事件处理流程
canvas.onclick → getClickPosition() → processClick()
                                          │
                  ┌───────────────────────┼───────────────────────┐
                  ▼                       ▼                       ▼
          getClickedTile()        getClickedButton()      handleModalClick()
                  │                       │                       │
                  ▼                       ▼                       ▼
          onTileClick()           onButtonClick()       onModalButtonClick()
```

---

### 5.2 TileRenderer.js

**职责**：绘制麻将牌面图案。

**绘制方法**：

| 方法 | 说明 |
|------|------|
| drawTile | 绘制单张牌（外框、背景、图案） |
| draw3DTile | 绘制3D效果牌面 |
| drawWanPattern | 绘制万子图案（中文数字+萬） |
| drawTongPattern | 绘制筒子图案（同心圆） |
| drawTiaoPattern | 绘制条子图案（竹子/鸟） |
| drawWindTile | 绘制风牌（東南西北中發白） |

**图案示例**：

```
万子: 一萬、二萬、...、九萬
筒子: ○ ○○ ○○○ ...（同心圆排列）
条子: 鸟(一条)、竹子排列(二条-九条)
风牌: 東、南、西、北、中(红)、發(绿)、白(蓝框)
```

---

### 5.3 AnimationManager.js

**职责**：管理游戏动画效果。

**动画类型**：

| 动画 | 说明 |
|------|------|
| scoreAnimation | 分数变化动画 |
| tileAnimation | 牌移动动画 |
| actionAnimation | 操作特效（吃/碰/杠/胡） |

**动画接口**：

```javascript
class AnimationManager {
  play(type, data, options): Promise<void>
  stop(id): void
  stopAll(): void
}
```

---

## 6. 配置层

### 6.1 levels.json

**关卡配置结构**：

```json
[
  {
    "level": 1,
    "targetScore": 200,
    "description": "新手入门",
    "tips": [
      "先熟悉基本操作",
      "尝试吃碰杠来快速得分"
    ]
  },
  {
    "level": 2,
    "targetScore": 250,
    "description": "初窥门径",
    "tips": [
      "碰牌得20分，比吃牌更划算"
    ]
  }
  // ... 更多关卡
]
```

**关卡目标分数**：

| 关卡 | 目标分数 | 难度描述 |
|------|---------|---------|
| 1 | 200 | 新手入门 |
| 2 | 250 | 初窥门径 |
| 3 | 300 | 渐入佳境 |
| 4 | 350 | 小有所成 |
| 5 | 400 | 技艺精进 |
| 6 | 450 | 炉火纯青 |
| 7 | 500 | 登堂入室 |
| 8 | 550 | 出神入化 |
| 9 | 600 | 天人合一 |
| 10 | 700 | 麻将大师 |

---

## 7. 模块依赖图

```
                    MahjongGame
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
    GameEngine      UIManager    StorageManager
         │               │
    ┌────┼────┐          ▼
    ▼    ▼    ▼    TileRenderer
GameState Turn  Player/AI
Manager  Manager Controller
    │         │          │
    └────┬────┴──────────┘
         ▼
    ┌────┴────┐
    ▼         ▼
WinChecker ActionChecker
    │         │
    └────┬────┘
         ▼
    ┌────┴────┐
    ▼         ▼
  Tile    TileSet
    │
    ▼
constants
```
