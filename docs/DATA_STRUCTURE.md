# 数据结构文档

## 1. 概述

本项目使用 LocalStorage 进行数据持久化，不使用传统数据库。本文档描述游戏中使用的所有数据结构。

## 2. 本地存储结构

### 2.1 存储键名

| 键名 | 说明 |
|------|------|
| `mahjong_game_state` | 游戏进度存档 |
| `mahjong_high_scores` | 各关卡最高分 |
| `mahjong_settings` | 游戏设置 |

### 2.2 游戏存档结构 (mahjong_game_state)

```json
{
  "version": "1.0.0",
  "savedAt": "2024-01-01T12:00:00.000Z",
  "gameState": {
    "level": 1,
    "round": 5,
    "score": 150,
    "targetScore": 200,
    "chiCount": 1,
    "gameState": "playerTurn"
  },
  "playerController": {
    "handTiles": [
      { "suit": "wan", "value": 1, "id": 1, "isSelected": false },
      { "suit": "wan", "value": 2, "id": 2, "isSelected": false }
    ],
    "melds": [
      {
        "type": "shunzi",
        "tiles": [
          { "suit": "tong", "value": 1, "id": 10 },
          { "suit": "tong", "value": 2, "id": 11 },
          { "suit": "tong", "value": 3, "id": 12 }
        ],
        "actionType": "chi",
        "isConcealed": false
      }
    ],
    "selectedTiles": []
  },
  "aiController": {
    "remainingTiles": [
      { "suit": "wan", "value": 5, "id": 50 }
    ]
  },
  "currentSystemTile": { "suit": "tiao", "value": 3, "id": 100 },
  "systemDiscardedThisRound": [
    { "suit": "tiao", "value": 1, "id": 98 },
    { "suit": "tiao", "value": 2, "id": 99 }
  ],
  "allDiscardedTiles": [
    { "suit": "feng", "value": "dong", "id": 120 }
  ]
}
```

### 2.3 最高分结构 (mahjong_high_scores)

```json
{
  "1": { "score": 250, "rating": "S", "date": "2024-01-01" },
  "2": { "score": 320, "rating": "A", "date": "2024-01-02" },
  "3": { "score": 0, "rating": null, "date": null }
}
```

### 2.4 游戏设置结构 (mahjong_settings)

```json
{
  "soundEnabled": true,
  "musicEnabled": true,
  "vibrationEnabled": true,
  "autoSave": true
}
```

---

## 3. 核心数据结构

### 3.1 Tile（麻将牌）

表示单张麻将牌。

```javascript
{
  // 花色：wan(万)/tong(筒)/tiao(条)/feng(风)
  "suit": "wan",

  // 牌值：
  // - 数字牌: 1-9
  // - 风牌: dong/nan/xi/bei/zhong/fa/bai
  "value": 1,

  // 唯一标识符（0-135）
  "id": 0,

  // 是否被选中（用于吃牌选择）
  "isSelected": false,

  // 是否已亮出（吃/碰/杠的牌）
  "isRevealed": false
}
```

#### 牌的数量分布

| 花色 | 牌值范围 | 每种数量 | 总数 |
|------|---------|---------|------|
| 万 (wan) | 1-9 | 4 | 36 |
| 筒 (tong) | 1-9 | 4 | 36 |
| 条 (tiao) | 1-9 | 4 | 36 |
| 风 (feng) | 东南西北中发白 | 4 | 28 |
| **总计** | - | - | **136** |

#### 牌的唯一ID分配

```
ID 范围        花色    牌值
0-35          万      1-9 (每个值4张)
36-71         筒      1-9 (每个值4张)
72-107        条      1-9 (每个值4张)
108-111       风      东 (4张)
112-115       风      南 (4张)
116-119       风      西 (4张)
120-123       风      北 (4张)
124-127       风      中 (4张)
128-131       风      发 (4张)
132-135       风      白 (4张)
```

---

### 3.2 Meld（牌组）

表示吃/碰/杠形成的牌组。

```javascript
{
  // 牌组类型
  // - shunzi: 顺子（吃）
  // - kezi: 刻子（碰）
  // - gangzi: 杠子（杠）
  "type": "shunzi",

  // 组成牌组的牌（3-4张）
  "tiles": [
    { "suit": "wan", "value": 1, "id": 0 },
    { "suit": "wan", "value": 2, "id": 4 },
    { "suit": "wan", "value": 3, "id": 8 }
  ],

  // 操作类型
  // - chi: 吃
  // - peng: 碰
  // - gang: 明杠
  // - anGang: 暗杠
  "actionType": "chi",

  // 是否暗牌（暗杠为true）
  "isConcealed": false
}
```

#### 牌组类型说明

| 类型 | 说明 | 牌数 | 示例 |
|------|------|------|------|
| shunzi | 顺子 | 3 | 123万、456筒 |
| kezi | 刻子 | 3 | 111万、东东东 |
| gangzi | 杠子 | 4 | 1111万、东东东东 |

---

### 3.3 GameState（游戏状态）

运行时游戏状态对象。

```javascript
{
  // 游戏状态
  // - init: 初始化
  // - systemTurn: 系统回合
  // - playerResponse: 玩家响应阶段
  // - playerTurn: 玩家回合
  // - gameEnd: 游戏结束
  "gameState": "playerTurn",

  // 当前关卡（1-10）
  "level": 1,

  // 当前回合（1-20）
  "round": 1,

  // 最大回合数
  "maxRounds": 20,

  // 当前分数
  "score": 0,

  // 目标分数
  "targetScore": 200,

  // 吃牌次数（当前关卡）
  "chiCount": 0,

  // 最大吃牌次数
  "maxChiCount": 2,

  // 剩余牌数
  "remainingTiles": 95,

  // 游戏是否暂停
  "isPaused": false
}
```

---

### 3.4 Actions（可用操作）

表示当前可执行的操作。

```javascript
{
  // 可吃的组合列表
  "chi": [
    {
      "type": "shunzi",
      "tiles": [
        { "suit": "wan", "value": 1, "id": 0 },
        { "suit": "wan", "value": 2, "id": 4 }
      ],
      "targetTile": { "suit": "wan", "value": 3, "id": 8 },
      "values": [1, 2, 3]
    }
  ],

  // 是否可碰
  "peng": false,

  // 是否可杠（明杠）
  "gang": false,

  // 是否可胡
  "hu": false,

  // 暗杠选项（玩家回合）
  "anGang": [],

  // 胡牌结果（如果可胡）
  "huResult": {
    "canWin": true,
    "patterns": ["平胡"],
    "fanTypes": [{ "name": "平胡", "multiplier": 1 }],
    "multiplier": 1
  }
}
```

---

### 3.5 WinResult（胡牌结果）

表示胡牌判定结果。

```javascript
{
  // 是否可以胡牌
  "canWin": true,

  // 匹配的牌型名称列表
  "patterns": ["平胡", "门清"],

  // 番型详情
  "fanTypes": [
    { "name": "平胡", "multiplier": 1, "description": "基础胡牌" },
    { "name": "门清", "multiplier": 1.5, "description": "没有吃碰杠" }
  ],

  // 总倍数
  "multiplier": 1.5,

  // 胡牌类型
  // - normal: 点炮胡
  // - selfDraw: 自摸
  "winType": "selfDraw"
}
```

---

### 3.6 LevelConfig（关卡配置）

关卡配置数据（来自 levels.json）。

```javascript
{
  // 关卡编号
  "level": 1,

  // 目标分数
  "targetScore": 200,

  // 关卡描述
  "description": "新手入门",

  // 游戏提示
  "tips": [
    "先熟悉基本操作",
    "尝试吃碰杠来快速得分",
    "注意管理吃牌次数"
  ],

  // 解锁条件（可选）
  "unlockCondition": {
    "previousLevel": 0,
    "minRating": null
  }
}
```

---

### 3.7 ScoreRecord（分数记录）

分数变化记录。

```javascript
{
  // 分数变化量
  "delta": 10,

  // 变化原因
  "reason": "吃牌",

  // 变化后的总分
  "total": 150,

  // 时间戳
  "timestamp": 1704067200000
}
```

---

## 4. 事件数据结构

### 4.1 gameStateChange

```javascript
{
  "previousState": "systemTurn",
  "currentState": "playerResponse"
}
```

### 4.2 scoreChange

```javascript
{
  "score": 160,
  "delta": 10,
  "reason": "吃牌"
}
```

### 4.3 systemDiscard

```javascript
{
  "tile": { "suit": "wan", "value": 5, "id": 20 },
  "discardCount": 2,
  "maxDiscard": 3,
  "availableActions": { /* Actions 结构 */ }
}
```

### 4.4 playerTurnStart

```javascript
{
  "drawnTile": { "suit": "tong", "value": 3, "id": 45 },
  "handTiles": [ /* Tile 数组 */ ],
  "canHu": false,
  "huResult": null,
  "anGangOptions": []
}
```

### 4.5 levelEnd

```javascript
{
  "level": 1,
  "isWin": true,
  "score": 250,
  "targetScore": 200,
  "rating": "S",
  "reason": "达到目标分数"
}
```

---

## 5. UI 渲染数据

### 5.1 RenderData

传递给 UIManager.render() 的数据。

```javascript
{
  // 游戏状态
  "state": { /* GameState 结构 */ },

  // 玩家手牌
  "handTiles": [ /* Tile 数组 */ ],

  // 已亮出牌组
  "melds": [ /* Meld 数组 */ ],

  // 所有已打出的牌
  "allDiscardedTiles": [ /* Tile 数组 */ ],

  // 本回合系统打出的牌
  "systemDiscardedThisRound": [ /* Tile 数组 */ ],

  // 可用操作
  "availableActions": { /* Actions 结构 */ },

  // 是否可以选择牌
  "canSelect": true
}
```

### 5.2 ModalConfig

模态框配置。

```javascript
{
  // 标题
  "title": "闯关成功",

  // 消息内容
  "message": "得分: 250 / 目标: 200",

  // 按钮列表
  "buttons": [
    { "text": "下一关", "action": "nextLevel", "primary": true },
    { "text": "重玩", "action": "restartLevel", "primary": false }
  ]
}
```

### 5.3 Layout（布局配置）

UIManager 内部使用的布局配置。

```javascript
{
  "infoArea": { "x": 10, "y": 10, "width": 480, "height": 65 },
  "systemDiscardArea": { "x": 10, "y": 85, "width": 480, "height": 80, "centerX": 250 },
  "discardPoolArea": { "x": 10, "y": 175, "width": 480, "height": 110, "centerX": 250 },
  "meldsArea": { "x": 10, "y": 295, "width": 480, "height": 65 },
  "buttonArea": { "x": 10, "y": 370, "width": 480, "height": 45 },
  "handArea": { "x": 10, "y": 425, "width": 480, "height": 85, "centerX": 250 },
  "tileWidth": 32,
  "tileHeight": 43,
  "tileGap": 2
}
```

---

## 6. 数据校验规则

### 6.1 Tile 校验

```javascript
function validateTile(tile) {
  // suit 必须是有效值
  const validSuits = ['wan', 'tong', 'tiao', 'feng'];
  if (!validSuits.includes(tile.suit)) return false;

  // 数字牌 value 必须是 1-9
  if (['wan', 'tong', 'tiao'].includes(tile.suit)) {
    if (typeof tile.value !== 'number' || tile.value < 1 || tile.value > 9) {
      return false;
    }
  }

  // 风牌 value 必须是有效值
  if (tile.suit === 'feng') {
    const validWinds = ['dong', 'nan', 'xi', 'bei', 'zhong', 'fa', 'bai'];
    if (!validWinds.includes(tile.value)) return false;
  }

  // id 必须是 0-135
  if (typeof tile.id !== 'number' || tile.id < 0 || tile.id > 135) {
    return false;
  }

  return true;
}
```

### 6.2 存档数据校验

```javascript
function validateSaveData(data) {
  // 检查版本
  if (!data.version) return false;

  // 检查必要字段
  if (!data.gameState || !data.playerController || !data.aiController) {
    return false;
  }

  // 检查关卡范围
  if (data.gameState.level < 1 || data.gameState.level > 10) {
    return false;
  }

  // 检查回合范围
  if (data.gameState.round < 1 || data.gameState.round > 20) {
    return false;
  }

  // 检查分数非负
  if (data.gameState.score < 0) {
    return false;
  }

  return true;
}
```

---

## 7. 数据迁移

### 7.1 版本升级策略

当数据结构发生变化时，通过版本号进行迁移：

```javascript
function migrateData(data) {
  const currentVersion = '1.0.0';

  if (!data.version) {
    // 无版本号，视为旧版本
    data = migrateFromV0(data);
  }

  if (data.version === '0.9.0') {
    data = migrateFromV090(data);
  }

  data.version = currentVersion;
  return data;
}
```

### 7.2 清理过期数据

```javascript
function cleanupOldData() {
  const maxAge = 30 * 24 * 60 * 60 * 1000; // 30天
  const savedAt = new Date(data.savedAt).getTime();
  const now = Date.now();

  if (now - savedAt > maxAge) {
    localStorage.removeItem('mahjong_game_state');
  }
}
```
