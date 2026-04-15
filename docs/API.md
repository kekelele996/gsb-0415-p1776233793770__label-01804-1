# API 文档

## 1. 核心类 API

### 1.1 Tile 类

麻将牌实体类，表示单张麻将牌。

#### 构造函数

```javascript
new Tile(suit, value, id)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| suit | string | 花色：'wan'/'tong'/'tiao'/'feng' |
| value | number/string | 牌值：1-9 或 'dong'/'nan'/'xi'/'bei'/'zhong'/'fa'/'bai' |
| id | number | 唯一标识符 |

#### 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| suit | string | 花色 |
| value | number/string | 牌值 |
| id | number | 唯一ID |
| isSelected | boolean | 是否被选中 |
| isRevealed | boolean | 是否已亮出（吃碰杠） |

#### 方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `isSame(other)` | boolean | 判断是否与另一张牌相同（花色和牌值） |
| `isNumeric()` | boolean | 是否为数字牌（万/筒/条） |
| `getScore()` | number | 获取牌的分值（1-9或10） |
| `toString()` | string | 转为字符串表示 |
| `toJSON()` | object | 序列化为JSON对象 |
| `clone()` | Tile | 克隆当前牌 |

#### 静态方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `Tile.fromJSON(json)` | Tile | 从JSON创建Tile实例 |

---

### 1.2 TileSet 类

牌组工具类，提供牌组操作的静态方法。

#### 静态方法

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `createFullSet()` | - | Tile[] | 创建完整的136张牌 |
| `shuffle(tiles)` | Tile[] | Tile[] | 洗牌（随机打乱） |
| `sortTiles(tiles)` | Tile[] | Tile[] | 排序（按花色、牌值） |
| `groupBySuit(tiles)` | Tile[] | Object | 按花色分组 |
| `findSame(tiles, tile)` | Tile[], Tile | Tile[] | 找出相同的牌 |
| `countSame(tiles, tile)` | Tile[], Tile | number | 统计相同牌的数量 |

---

### 1.3 WinChecker 类

胡牌判定类，检测胡牌条件和番型。

#### 静态方法

##### checkWin

检测是否可以胡牌。

```javascript
WinChecker.checkWin(handTiles, melds)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| handTiles | Tile[] | 手牌数组 |
| melds | Meld[] | 已亮出的牌组 |

**返回值**：

```javascript
{
  canWin: boolean,      // 是否可以胡牌
  patterns: string[],   // 匹配的牌型
  fanTypes: FanType[],  // 番型列表
  multiplier: number    // 总倍数
}
```

##### checkPattern

检测特定番型。

```javascript
WinChecker.checkQiDui(tiles)      // 七对
WinChecker.checkDuiDuiHu(tiles, melds)  // 对对胡
WinChecker.checkHunYiSe(tiles, melds)   // 混一色
WinChecker.checkQingYiSe(tiles, melds)  // 清一色
WinChecker.checkZiYiSe(tiles, melds)    // 字一色
```

---

### 1.4 ActionChecker 类

操作判定类，检测吃/碰/杠操作的合法性。

#### 静态方法

##### getAvailableActions

获取可用操作。

```javascript
ActionChecker.getAvailableActions(handTiles, targetTile, gameState)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| handTiles | Tile[] | 手牌 |
| targetTile | Tile | 目标牌（系统打出的牌） |
| gameState | Object | 游戏状态 |

**返回值**：

```javascript
{
  chi: ChiCombo[],   // 可吃的组合列表
  peng: boolean,     // 是否可碰
  gang: boolean,     // 是否可杠
  hu: boolean,       // 是否可胡
  anGang: Tile[][]   // 暗杠组合
}
```

##### getChiCombinations

获取可吃的组合。

```javascript
ActionChecker.getChiCombinations(handTiles, targetTile)
```

**返回值**：

```javascript
[
  {
    type: 'shunzi',
    tiles: [Tile, Tile],     // 用于吃的两张手牌
    targetTile: Tile,        // 目标牌
    values: [1, 2, 3]        // 组成的顺子值
  }
]
```

##### validateChi

验证吃牌合法性。

```javascript
ActionChecker.validateChi(selectedTiles, targetTile)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| selectedTiles | Tile[] | 选中的两张手牌 |
| targetTile | Tile | 目标牌 |

**返回值**：boolean

---

### 1.5 ScoreCalculator 类

计分类，计算各种操作的得分。

#### 静态方法

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `calculateDiscardScore(tile)` | Tile | number | 计算出牌得分 |
| `calculateChiScore()` | - | number | 计算吃牌得分（10分） |
| `calculatePengScore()` | - | number | 计算碰牌得分（20分） |
| `calculateGangScore()` | - | number | 计算杠牌得分（50分） |
| `calculateHuScore(winResult)` | WinResult | number | 计算胡牌得分 |
| `calculateHandScore(tiles)` | Tile[] | number | 计算手牌总分 |
| `getLevelRating(score, target)` | number, number | string | 获取关卡评价 |

---

## 2. 游戏层 API

### 2.1 GameEngine 类

游戏引擎，控制游戏主流程。

#### 构造函数

```javascript
new GameEngine()
```

#### 方法

##### 游戏控制

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `startGame(level)` | number | void | 开始游戏 |
| `restartLevel()` | - | void | 重新开始当前关卡 |
| `restartGame()` | - | void | 重新开始游戏 |
| `nextLevel()` | - | void | 进入下一关 |
| `pause()` | - | void | 暂停游戏 |
| `resume()` | - | void | 继续游戏 |

##### 玩家操作

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `handlePlayerResponse(actionType, data)` | string, Object | Result | 处理玩家响应 |
| `handlePlayerDiscard(tile)` | Tile | Result | 处理玩家出牌 |
| `handlePlayerAnGang(option)` | Object | Result | 处理玩家暗杠 |
| `handlePlayerSelfHu()` | - | Result | 处理玩家自摸 |

##### 状态获取

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `getGameState()` | - | GameState | 获取当前游戏状态 |

##### 事件

| 方法 | 参数 | 说明 |
|------|------|------|
| `on(event, callback)` | string, Function | 订阅事件 |
| `off(event, callback)` | string, Function | 取消订阅 |
| `emit(event, data)` | string, any | 发布事件 |

##### 存档

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `saveGame()` | - | string | 序列化游戏状态 |
| `loadGame(data)` | string | void | 加载游戏状态 |

---

### 2.2 PlayerController 类

玩家控制器，管理玩家手牌和操作。

#### 方法

##### 手牌管理

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `getHandTiles()` | - | Tile[] | 获取手牌 |
| `getMelds()` | - | Meld[] | 获取已亮出牌组 |
| `addDrawnTile(tile)` | Tile | void | 添加摸到的牌 |
| `discardTile(tile)` | Tile | Result | 出牌 |

##### 选择管理

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `selectTile(tile)` | Tile | boolean | 选择/取消选择牌 |
| `clearSelection()` | - | void | 清除所有选择 |

##### 操作执行

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `executeChi(tiles, target)` | Tile[], Tile | Result | 执行吃牌 |
| `executePeng(target)` | Tile | Result | 执行碰牌 |
| `executeGang(target)` | Tile | Result | 执行杠牌 |
| `executeAnGang(tiles)` | Tile[] | Result | 执行暗杠 |
| `executeHu(winResult)` | WinResult | Result | 执行胡牌 |

##### 操作检测

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `getAvailableActions(target, state)` | Tile, Object | Actions | 获取可用操作 |
| `calculateHandScore()` | - | number | 计算手牌分数 |

---

### 2.3 AIController 类

AI 控制器，控制系统出牌。

#### 方法

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `initialize()` | - | void | 初始化牌库 |
| `discardOne()` | - | Tile | 出一张牌 |
| `drawTile()` | - | Tile | 玩家摸一张牌 |
| `getRemainingCount()` | - | number | 获取剩余牌数 |

---

## 3. 管理层 API

### 3.1 GameStateManager 类

游戏状态管理器。

#### 方法

##### 状态管理

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `getState()` | - | State | 获取当前状态 |
| `setState(key, value)` | string, any | void | 设置状态 |
| `reset()` | - | void | 重置状态 |

##### 游戏流程

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `startLevel(level)` | number | void | 开始关卡 |
| `endGame(isWin)` | boolean | void | 结束游戏 |
| `nextRound()` | - | void | 下一回合 |
| `isLastRound()` | - | boolean | 是否最后回合 |

##### 状态切换

| 方法 | 参数 | 说明 |
|------|------|------|
| `switchToSystemTurn()` | - | 切换到系统回合 |
| `switchToPlayerResponse()` | - | 切换到玩家响应 |
| `switchToPlayerTurn()` | - | 切换到玩家回合 |

##### 分数管理

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `addScore(delta, reason)` | number, string | number | 增加分数 |
| `getScore()` | - | number | 获取当前分数 |

##### 操作计数

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `incrementChiCount()` | - | boolean | 增加吃牌次数 |
| `canChi()` | - | boolean | 是否可以吃牌 |

##### 事件

| 方法 | 参数 | 说明 |
|------|------|------|
| `on(event, callback)` | string, Function | 订阅事件 |
| `emit(event, data)` | string, any | 发布事件 |

---

### 3.2 StorageManager 类

存储管理器，处理数据持久化。

#### 方法

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `saveGameState(data)` | Object | Promise | 保存游戏状态 |
| `loadGameState()` | - | Promise<Object> | 加载游戏状态 |
| `clearGameState()` | - | Promise | 清除游戏状态 |
| `hasSavedGame()` | - | Promise<boolean> | 是否有存档 |
| `saveHighScore(level, score)` | number, number | Promise | 保存最高分 |
| `getHighScore(level)` | number | Promise<number> | 获取最高分 |

---

## 4. UI 层 API

### 4.1 UIManager 类

UI 管理器，处理界面渲染和用户交互。

#### 构造函数

```javascript
new UIManager(canvas, ctx)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| canvas | HTMLCanvasElement | Canvas 元素 |
| ctx | CanvasRenderingContext2D | 2D 渲染上下文 |

#### 方法

##### 渲染

| 方法 | 参数 | 说明 |
|------|------|------|
| `render(gameData)` | Object | 完整重绘界面 |
| `clear()` | - | 清空画布 |

##### 区域绘制

| 方法 | 参数 | 说明 |
|------|------|------|
| `drawInfoPanel(state)` | Object | 绘制信息面板 |
| `drawSystemDiscardArea(tiles)` | Tile[] | 绘制系统出牌区 |
| `drawDiscardPoolArea(tiles)` | Tile[] | 绘制过牌区 |
| `drawMeldsArea(melds)` | Meld[] | 绘制亮牌区 |
| `drawActionButtons(actions, state)` | Object, string | 绘制操作按钮 |
| `drawHandTiles(tiles, canSelect)` | Tile[], boolean | 绘制手牌 |

##### 模态框

| 方法 | 参数 | 说明 |
|------|------|------|
| `showModal(config)` | Object | 显示模态框 |
| `hideModal()` | - | 隐藏模态框 |

##### 提示

| 方法 | 参数 | 说明 |
|------|------|------|
| `showToast(message, duration)` | string, number | 显示提示消息 |

#### 回调

| 属性 | 类型 | 说明 |
|------|------|------|
| `onTileClick` | Function | 牌点击回调 |
| `onButtonClick` | Function | 按钮点击回调 |
| `onModalButtonClick` | Function | 模态框按钮回调 |
| `onDisabledButtonClick` | Function | 禁用按钮点击回调 |
| `onToastHide` | Function | 提示隐藏回调 |

---

### 4.2 TileRenderer 类

牌面渲染器，绘制麻将牌图案。

#### 构造函数

```javascript
new TileRenderer(ctx)
```

#### 方法

| 方法 | 参数 | 说明 |
|------|------|------|
| `drawTile(tile, x, y, options)` | Tile, number, number, Object | 绘制单张牌 |
| `drawHandTiles(tiles, x, y, options)` | Tile[], number, number, Object | 绘制手牌组 |
| `drawMeld(meld, x, y, options)` | Meld, number, number, Object | 绘制牌组 |
| `drawDiscardedTiles(tiles, x, y, max, options)` | Tile[], number, number, number, Object | 绘制弃牌 |

#### Options 参数

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| scale | number | 1 | 缩放比例 |
| isDisabled | boolean | false | 是否禁用状态 |
| showShadow | boolean | true | 是否显示阴影 |
| tileWidth | number | 50 | 牌宽度 |
| tileHeight | number | 70 | 牌高度 |
| tileGap | number | 4 | 牌间距 |

---

## 5. 数据类型定义

### 5.1 GameState

```typescript
interface GameState {
  gameState: 'init' | 'systemTurn' | 'playerResponse' | 'playerTurn' | 'gameEnd';
  level: number;
  round: number;
  maxRounds: number;
  score: number;
  targetScore: number;
  chiCount: number;
  maxChiCount: number;
  remainingTiles: number;
}
```

### 5.2 Meld

```typescript
interface Meld {
  type: 'shunzi' | 'kezi' | 'gangzi';
  tiles: Tile[];
  actionType: 'chi' | 'peng' | 'gang' | 'anGang';
  isConcealed: boolean;
}
```

### 5.3 WinResult

```typescript
interface WinResult {
  canWin: boolean;
  patterns: string[];
  fanTypes: FanType[];
  multiplier: number;
}
```

### 5.4 Result

```typescript
interface Result {
  success: boolean;
  error?: string;
  score?: number;
  meld?: Meld;
}
```

### 5.5 Actions

```typescript
interface Actions {
  chi: ChiCombo[];
  peng: boolean;
  gang: boolean;
  hu: boolean;
  anGang: Tile[][];
}
```

---

## 6. 常量定义

### 6.1 花色类型 (SUIT_TYPES)

```javascript
{
  WAN: 'wan',    // 万
  TONG: 'tong',  // 筒
  TIAO: 'tiao',  // 条
  FENG: 'feng'   // 风/字牌
}
```

### 6.2 风牌类型 (WIND_TYPES)

```javascript
{
  DONG: 'dong',    // 东
  NAN: 'nan',      // 南
  XI: 'xi',        // 西
  BEI: 'bei',      // 北
  ZHONG: 'zhong',  // 中
  FA: 'fa',        // 发
  BAI: 'bai'       // 白
}
```

### 6.3 操作类型 (ACTION_TYPE)

```javascript
{
  PASS: 'pass',  // 过
  CHI: 'chi',    // 吃
  PENG: 'peng',  // 碰
  GANG: 'gang',  // 杠
  HU: 'hu'       // 胡
}
```

### 6.4 游戏状态 (GAME_STATE)

```javascript
{
  INIT: 'init',
  SYSTEM_TURN: 'systemTurn',
  PLAYER_RESPONSE: 'playerResponse',
  PLAYER_TURN: 'playerTurn',
  GAME_END: 'gameEnd'
}
```

### 6.5 游戏配置 (GAME_CONFIG)

```javascript
{
  INITIAL_HAND_COUNT: 13,    // 初始手牌数
  MAX_ROUNDS: 20,            // 最大回合数
  SYSTEM_DISCARD_COUNT: 3,   // 系统每回合出牌数
  MAX_CHI_COUNT: 2           // 每关最大吃牌次数
}
```

### 6.6 计分配置 (SCORE_CONFIG)

```javascript
{
  CHI_SCORE: 10,             // 吃牌得分
  PENG_SCORE: 20,            // 碰牌得分
  GANG_SCORE: 50,            // 杠牌得分
  HU_BASE_SCORE: 100         // 胡牌基础分
}
```
