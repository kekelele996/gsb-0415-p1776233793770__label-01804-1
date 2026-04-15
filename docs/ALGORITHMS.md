# 关键算法说明

本文档提供麻将闯关游戏中关键算法的流程图和伪代码说明。

## 目录

- [胡牌判定算法 (WinChecker)](#胡牌判定算法-winchecker)
- [操作判定算法 (ActionChecker)](#操作判定算法-actionchecker)
- [游戏流程控制 (GameEngine)](#游戏流程控制-gameengine)
- [回合管理 (TurnManager)](#回合管理-turnmanager)

---

## 胡牌判定算法 (WinChecker)

### 算法概述

胡牌判定是麻将游戏的核心算法，需要判断14张牌是否能组成合法的胡牌牌型。

### 流程图

```
┌─────────────────────────────────────────────────────────────┐
│                    WinChecker.checkWin                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  检查缓存命中？  │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │ 是                          │ 否
              ▼                             ▼
     ┌────────────────┐          ┌─────────────────────┐
     │  返回缓存结果   │          │  统计牌型数据       │
     └────────────────┘          │  (quickAnalyze)     │
                                 └──────────┬──────────┘
                                            │
                                            ▼
                                 ┌─────────────────────┐
                                 │ 手牌=14 且 无亮牌？ │
                                 └──────────┬──────────┘
                                            │
                         ┌──────────────────┴──────────────────┐
                         │ 是                                  │ 否
                         ▼                                     │
              ┌─────────────────────┐                          │
              │  检查七对胡牌       │                          │
              │  (checkSevenPairs)  │                          │
              └──────────┬──────────┘                          │
                         │                                     │
              ┌──────────┴──────────┐                          │
              │ 是七对              │ 否                       │
              ▼                     ▼                          │
     ┌────────────────┐  ┌─────────────────────┐               │
     │ 返回七对胡牌   │  │                     │◄──────────────┘
     └────────────────┘  │  检查标准胡牌       │
                         │  (checkStandardWin) │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │  遍历所有可能将牌   │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │  移除将牌后尝试     │
                         │  组成4个面子        │
                         │  (tryFormMelds)     │
                         └──────────┬──────────┘
                                    │
                         ┌──────────┴──────────┐
                         │ 成功                │ 失败
                         ▼                     ▼
              ┌─────────────────────┐  ┌────────────────┐
              │  识别番型           │  │  尝试下一个    │
              │  (identifyFanTypes) │  │  可能的将牌    │
              └──────────┬──────────┘  └────────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │  缓存结果并返回     │
              └─────────────────────┘
```

### 伪代码

```
FUNCTION checkWin(handTiles, melds):
    // 1. 缓存检查
    cacheKey = generateCacheKey(handTiles, melds)
    IF cache.has(cacheKey) AND NOT expired:
        RETURN cache.get(cacheKey)

    // 2. 统计牌型
    tileCount = {}
    FOR each tile IN handTiles:
        tileCount[tile.suit][tile.value]++

    // 3. 检查七对（仅14张手牌且无亮牌）
    IF handTiles.length == 14 AND melds.length == 0:
        IF checkSevenPairs(tileCount):
            RETURN { canWin: true, fanTypes: ['七对'] }

    // 4. 检查标准胡牌（4面子+1对子）
    result = checkStandardWin(tileCount)

    // 5. 缓存并返回
    cache.set(cacheKey, result)
    RETURN result

FUNCTION checkSevenPairs(tileCount):
    pairCount = 0
    FOR each suit IN tileCount:
        FOR each value IN tileCount[suit]:
            count = tileCount[suit][value]
            IF count == 2:
                pairCount++
            ELSE IF count == 4:
                pairCount += 2  // 4张算2对
            ELSE IF count != 0:
                RETURN false    // 剪枝：有非对子
    RETURN pairCount == 7

FUNCTION checkStandardWin(tileCount):
    // 收集所有可能的将牌（对子）
    possiblePairs = []
    FOR each suit IN tileCount:
        FOR each value IN tileCount[suit]:
            IF tileCount[suit][value] >= 2:
                possiblePairs.add({suit, value})

    // 剪枝：没有将牌则无法胡牌
    IF possiblePairs.isEmpty():
        RETURN { canWin: false }

    // 尝试每个可能的将牌
    FOR each pair IN possiblePairs:
        testData = clone(tileCount)
        testData[pair.suit][pair.value] -= 2

        // 记忆化搜索：尝试组成面子
        melds = tryFormMeldsWithMemo(testData)
        IF melds != null:
            RETURN { canWin: true, melds: melds, pair: pair }

    RETURN { canWin: false }

FUNCTION tryFormMelds(tileCount):
    // 递归终止：所有牌用完
    IF isEmpty(tileCount):
        RETURN []

    // 找到第一张牌
    (suit, value) = getFirstNonZero(tileCount)
    count = tileCount[suit][value]

    // 剪枝：单张牌无法组成顺子则失败
    IF count == 1 AND NOT canFormShunzi(tileCount, suit, value):
        RETURN null

    // 策略1：尝试刻子（3张相同）
    IF count >= 3:
        newData = clone(tileCount)
        newData[suit][value] -= 3
        remaining = tryFormMelds(newData)
        IF remaining != null:
            RETURN [Kezi(suit, value)] + remaining

    // 策略2：尝试顺子（仅数字牌）
    IF isNumberSuit(suit) AND value <= 7:
        IF tileCount[suit][value] > 0 AND
           tileCount[suit][value+1] > 0 AND
           tileCount[suit][value+2] > 0:
            newData = clone(tileCount)
            newData[suit][value]--
            newData[suit][value+1]--
            newData[suit][value+2]--
            remaining = tryFormMelds(newData)
            IF remaining != null:
                RETURN [Shunzi(suit, value, value+1, value+2)] + remaining

    RETURN null  // 无法组成面子
```

### 时间复杂度

- 最坏情况：O(n! / (3!)^4) 其中 n=12（移除将牌后）
- 通过记忆化搜索和剪枝优化后，实际复杂度大幅降低
- 缓存命中时：O(1)

---

## 操作判定算法 (ActionChecker)

### 算法概述

操作判定算法用于检测玩家对系统出牌可以执行的操作（吃、碰、杠、胡）。

### 流程图

```
┌─────────────────────────────────────────────────────────────┐
│              ActionChecker.getAvailableActions               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  目标牌为空？    │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │ 是                          │ 否
              ▼                             ▼
     ┌────────────────┐          ┌─────────────────────┐
     │  返回空操作    │          │  统计手牌中目标牌   │
     └────────────────┘          │  的数量             │
                                 └──────────┬──────────┘
                                            │
                    ┌───────────────────────┼───────────────────────┐
                    │                       │                       │
                    ▼                       ▼                       ▼
         ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
         │  检查吃牌       │    │  检查碰牌       │    │  检查杠牌       │
         │  (getChiCombo)  │    │  (canPeng)      │    │  (canGang)      │
         └────────┬────────┘    └────────┬────────┘    └────────┬────────┘
                  │                      │                      │
                  ▼                      ▼                      ▼
         ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
         │ 花色相同？      │    │ 手牌中有≥2张   │    │ 手牌中有≥3张   │
         │ 是数字牌？      │    │ 相同牌？        │    │ 相同牌？        │
         │ 吃牌次数未满？  │    └────────┬────────┘    └────────┬────────┘
         └────────┬────────┘             │                      │
                  │                      │                      │
                  ▼                      ▼                      ▼
         ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
         │ 查找可组成顺子  │    │ peng = true/    │    │ gang = true/    │
         │ 的牌组合        │    │        false    │    │        false    │
         └────────┬────────┘    └────────┬────────┘    └────────┬────────┘
                  │                      │                      │
                  └──────────────────────┼──────────────────────┘
                                         │
                                         ▼
                              ┌─────────────────────┐
                              │  检查胡牌           │
                              │  (WinChecker)       │
                              └──────────┬──────────┘
                                         │
                                         ▼
                              ┌─────────────────────┐
                              │  返回可用操作集合   │
                              │  { chi, peng,       │
                              │    gang, hu }       │
                              └─────────────────────┘
```

### 伪代码

```
FUNCTION getAvailableActions(handTiles, targetTile, gameState):
    result = {
        chi: [],
        peng: false,
        gang: false,
        hu: false
    }

    // 空目标牌检查
    IF targetTile == null:
        RETURN result

    // 1. 检查吃牌（仅数字牌，且吃牌次数未满）
    IF isNumberTile(targetTile) AND gameState.chiCount < MAX_CHI:
        result.chi = getChiCombinations(handTiles, targetTile)

    // 2. 检查碰牌（手牌中有2张相同牌）
    sameCount = countSameTiles(handTiles, targetTile)
    IF sameCount >= 2:
        result.peng = true

    // 3. 检查杠牌（手牌中有3张相同牌）
    IF sameCount >= 3:
        result.gang = true

    // 4. 检查胡牌
    testHand = handTiles + [targetTile]
    winResult = WinChecker.checkWin(testHand, gameState.melds)
    result.hu = winResult.canWin
    result.huResult = winResult

    RETURN result

FUNCTION getChiCombinations(handTiles, targetTile):
    combinations = []
    suit = targetTile.suit
    value = targetTile.value

    // 风牌不能吃
    IF suit == FENG:
        RETURN []

    // 检查三种可能的顺子组合
    // 组合1: target-2, target-1, target
    IF value >= 3:
        IF hasTile(handTiles, suit, value-2) AND
           hasTile(handTiles, suit, value-1):
            combinations.add({
                tiles: [value-2, value-1],
                type: 'left'
            })

    // 组合2: target-1, target, target+1
    IF value >= 2 AND value <= 8:
        IF hasTile(handTiles, suit, value-1) AND
           hasTile(handTiles, suit, value+1):
            combinations.add({
                tiles: [value-1, value+1],
                type: 'middle'
            })

    // 组合3: target, target+1, target+2
    IF value <= 7:
        IF hasTile(handTiles, suit, value+1) AND
           hasTile(handTiles, suit, value+2):
            combinations.add({
                tiles: [value+1, value+2],
                type: 'right'
            })

    RETURN combinations

FUNCTION canPeng(handTiles, targetTile):
    count = 0
    FOR each tile IN handTiles:
        IF tile.suit == targetTile.suit AND
           tile.value == targetTile.value:
            count++
    RETURN count >= 2

FUNCTION canGang(handTiles, targetTile):
    count = 0
    FOR each tile IN handTiles:
        IF tile.suit == targetTile.suit AND
           tile.value == targetTile.value:
            count++
    RETURN count >= 3
```

### 操作优先级

```
优先级（从高到低）:
1. 胡 (HU)     - 优先级 100
2. 杠 (GANG)   - 优先级 80
3. 碰 (PENG)   - 优先级 60
4. 吃 (CHI)    - 优先级 40
5. 过 (PASS)   - 优先级 20
```

---

## 游戏流程控制 (GameEngine)

### 算法概述

游戏引擎控制整个游戏的主流程，包括关卡管理、回合控制、玩家操作处理等。

### 主流程图

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           游戏主流程                                     │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────┐
│  游戏开始   │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  初始化关卡     │
│  - 设置目标分数 │
│  - 初始化牌库   │
│  - 发放手牌     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────────────────────────────────┐
│  回合开始       │     │                                             │
│  (round <= 20)  │────▶│              单回合流程                     │
└────────┬────────┘     │                                             │
         │              │  ┌─────────────┐                            │
         │              │  │ 系统回合    │                            │
         │              │  │ 出3张牌     │                            │
         │              │  └──────┬──────┘                            │
         │              │         │                                   │
         │              │         ▼                                   │
         │              │  ┌─────────────────┐                        │
         │              │  │ 玩家响应阶段    │                        │
         │              │  │ (每张牌可响应)  │                        │
         │              │  └──────┬──────────┘                        │
         │              │         │                                   │
         │              │         ▼                                   │
         │              │  ┌─────────────────┐                        │
         │              │  │ 玩家回合        │                        │
         │              │  │ 摸牌 -> 出牌    │                        │
         │              │  └──────┬──────────┘                        │
         │              │         │                                   │
         │              └─────────┼───────────────────────────────────┘
         │                        │
         │◀───────────────────────┘
         │
         ▼
┌─────────────────┐
│  检查游戏结束   │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌───────┐ ┌───────────┐
│ 继续  │ │ 结束判定  │
│ 下回合│ │           │
└───────┘ └─────┬─────┘
                │
       ┌────────┼────────┐
       │        │        │
       ▼        ▼        ▼
   ┌──────┐ ┌──────┐ ┌──────┐
   │ 胡牌 │ │ 达标 │ │ 失败 │
   │ 胜利 │ │ 胜利 │ │      │
   └──────┘ └──────┘ └──────┘
```

### 单回合详细流程

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           单回合流程                                     │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────┐
│  系统回合开始   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  系统出第1张牌  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────────────────────────────────┐
│  玩家响应       │────▶│  可选操作: 吃/碰/杠/胡/过                   │
└────────┬────────┘     └─────────────────────────────────────────────┘
         │
    ┌────┴────────────────────────┐
    │                             │
    ▼                             ▼
┌───────────┐              ┌─────────────┐
│ 选择操作  │              │ 选择"过"    │
│ (吃/碰/杠)│              └──────┬──────┘
└─────┬─────┘                     │
      │                           │
      ▼                           ▼
┌───────────────┐          ┌─────────────────┐
│ 执行操作      │          │ 系统出第2张牌   │
│ 计算得分      │          └────────┬────────┘
│ 更新亮牌      │                   │
└───────┬───────┘                   ▼
        │                   ┌─────────────────┐
        │                   │  玩家响应       │
        │                   └────────┬────────┘
        │                            │
        │                   (重复直到3张牌出完)
        │                            │
        ▼                            ▼
┌───────────────────────────────────────────────┐
│              玩家回合                          │
├───────────────────────────────────────────────┤
│  1. 从牌库摸1张牌                             │
│  2. 检查暗杠/自摸胡                           │
│  3. 选择1张牌打出                             │
│  4. 计算出牌得分                              │
└───────────────────────────────────────────────┘
         │
         ▼
┌─────────────────┐
│  回合结束       │
│  进入下一回合   │
└─────────────────┘
```

### 伪代码

```
CLASS GameEngine:

    FUNCTION startGame(level):
        // 初始化关卡
        this.level = level
        this.targetScore = LEVEL_CONFIG[level].targetScore
        this.score = 0
        this.round = 1

        // 初始化牌库
        this.deck = TileSet.createFullSet()
        this.deck = TileSet.shuffle(this.deck)

        // 发放初始手牌（13张）
        this.handTiles = this.deck.splice(0, 13)
        this.melds = []

        // 开始第一回合
        this.startRound()

    FUNCTION startRound():
        IF this.round > MAX_ROUNDS:
            this.endGame()
            RETURN

        // 系统回合：出3张牌
        this.systemTurn()

    FUNCTION systemTurn():
        this.state = SYSTEM_TURN
        this.systemDiscardQueue = []

        FOR i = 1 TO 3:
            // 从牌库取牌
            tile = this.deck.shift()
            this.systemDiscardQueue.push(tile)

            // 检查玩家可用操作
            actions = ActionChecker.getAvailableActions(
                this.handTiles,
                tile,
                this.getGameState()
            )

            // 等待玩家响应
            this.state = PLAYER_RESPONSE
            this.waitForPlayerResponse(tile, actions)

    FUNCTION handlePlayerResponse(action, data):
        SWITCH action:
            CASE PASS:
                // 继续下一张系统出牌
                this.continueSystemTurn()

            CASE CHI:
                // 执行吃牌
                this.executeChi(data.selectedTiles)
                this.score += CHI_SCORE
                this.chiCount++
                // 玩家需要出牌
                this.waitForDiscard()

            CASE PENG:
                // 执行碰牌
                this.executePeng()
                this.score += PENG_SCORE
                // 玩家需要出牌
                this.waitForDiscard()

            CASE GANG:
                // 执行杠牌
                this.executeGang()
                this.score += GANG_SCORE
                // 玩家摸牌后出牌
                this.drawAndDiscard()

            CASE HU:
                // 胡牌
                this.executeHu()
                this.endGame(WIN)

    FUNCTION playerTurn():
        this.state = PLAYER_TURN

        // 摸牌
        drawnTile = this.deck.shift()
        this.handTiles.push(drawnTile)

        // 检查暗杠和自摸
        anGangOptions = this.checkAnGang()
        canSelfHu = WinChecker.checkWin(this.handTiles, this.melds)

        // 等待玩家出牌
        this.waitForDiscard()

    FUNCTION handlePlayerDiscard(tile):
        // 从手牌移除
        this.handTiles.remove(tile)

        // 计算得分
        score = ScoreCalculator.calculateDiscardScore(tile)
        this.score += score

        // 进入下一回合
        this.round++
        this.startRound()

    FUNCTION endGame(result):
        this.state = GAME_OVER

        IF result == WIN OR this.score >= this.targetScore:
            // 关卡成功
            this.emit('levelComplete', {
                score: this.score,
                rating: this.calculateRating()
            })
        ELSE:
            // 关卡失败
            this.emit('levelFailed', {
                score: this.score,
                targetScore: this.targetScore
            })
```

---

## 回合管理 (TurnManager)

### 算法概述

回合管理器负责控制游戏回合的流转，处理系统出牌和玩家响应的状态机。

### 状态机图

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         游戏状态机                                       │
└─────────────────────────────────────────────────────────────────────────┘

                              ┌──────────┐
                              │   IDLE   │
                              └────┬─────┘
                                   │ startGame()
                                   ▼
                         ┌─────────────────┐
            ┌───────────▶│  SYSTEM_TURN    │◀───────────┐
            │            └────────┬────────┘            │
            │                     │ systemDiscard()     │
            │                     ▼                     │
            │            ┌─────────────────┐            │
            │            │ PLAYER_RESPONSE │            │
            │            └────────┬────────┘            │
            │                     │                     │
            │     ┌───────────────┼───────────────┐     │
            │     │               │               │     │
            │     ▼               ▼               ▼     │
            │  ┌──────┐      ┌────────┐      ┌──────┐   │
            │  │ PASS │      │ 吃/碰  │      │  胡  │   │
            │  └──┬───┘      └───┬────┘      └──┬───┘   │
            │     │              │              │       │
            │     │              ▼              ▼       │
            │     │     ┌─────────────────┐  ┌──────────┴──┐
            │     │     │  PLAYER_TURN    │  │  GAME_OVER  │
            │     │     │  (需要出牌)     │  │  (胡牌胜利) │
            │     │     └────────┬────────┘  └─────────────┘
            │     │              │
            │     │              │ discard()
            │     │              ▼
            │     │     ┌─────────────────┐
            │     │     │  检查回合结束   │
            │     │     └────────┬────────┘
            │     │              │
            │     │    ┌─────────┴─────────┐
            │     │    │                   │
            │     │    ▼                   ▼
            │     │ ┌──────────┐    ┌─────────────┐
            │     │ │ 继续系统 │    │ 进入下回合  │
            │     │ │ 出牌     │    │             │
            │     │ └────┬─────┘    └──────┬──────┘
            │     │      │                 │
            │     └──────┴─────────────────┘
            │                   │
            └───────────────────┘
```

### 伪代码

```
CLASS TurnManager:

    CONSTRUCTOR():
        this.state = IDLE
        this.currentRound = 0
        this.systemDiscardQueue = []
        this.systemDiscardIndex = 0

    FUNCTION startNewRound():
        this.currentRound++
        this.systemDiscardQueue = []
        this.systemDiscardIndex = 0
        this.state = SYSTEM_TURN

    FUNCTION systemDiscardOne(tile):
        // 将牌加入出牌队列
        this.systemDiscardQueue.push(tile)
        this.systemDiscardIndex++

        // 检查是否出完3张
        isComplete = this.systemDiscardIndex >= 3

        RETURN {
            discardCount: this.systemDiscardIndex,
            isComplete: isComplete,
            waitingForResponse: !isComplete
        }

    FUNCTION handlePlayerResponse(action, data):
        result = { success: false }

        SWITCH action:
            CASE PASS:
                result.success = true
                result.nextState = this.getNextStateAfterPass()

            CASE CHI:
                IF this.canChi(data):
                    result.success = true
                    result.needsDiscard = true
                    result.score = CHI_SCORE
                ELSE:
                    result.error = "无法吃牌"

            CASE PENG:
                result.success = true
                result.needsDiscard = true
                result.score = PENG_SCORE

            CASE GANG:
                result.success = true
                result.needsDrawAndDiscard = true
                result.score = GANG_SCORE

            CASE HU:
                result.success = true
                result.isWin = true
                result.score = this.calculateHuScore()

        RETURN result

    FUNCTION getNextStateAfterPass():
        IF this.systemDiscardIndex < 3:
            // 系统还有牌要出
            RETURN SYSTEM_TURN
        ELSE:
            // 系统出完，进入玩家回合
            RETURN PLAYER_TURN

    FUNCTION handlePlayerAction(action, data):
        SWITCH action:
            CASE DISCARD:
                // 出牌后结束回合
                RETURN {
                    success: true,
                    roundComplete: true,
                    score: calculateDiscardScore(data.tile)
                }

            CASE GANG:
                // 暗杠后需要摸牌再出牌
                RETURN {
                    success: true,
                    needsDrawAndDiscard: true,
                    score: GANG_SCORE
                }

            CASE HU:
                // 自摸胡牌
                RETURN {
                    success: true,
                    isWin: true,
                    score: calculateHuScore()
                }

    FUNCTION checkGameEnd(gameState):
        // 检查是否达到最大回合
        IF this.currentRound >= MAX_ROUNDS:
            RETURN {
                isEnd: true,
                reason: 'maxRounds',
                isWin: gameState.score >= gameState.targetScore
            }

        // 检查牌库是否耗尽
        IF gameState.deckSize <= 0:
            RETURN {
                isEnd: true,
                reason: 'deckEmpty',
                isWin: gameState.score >= gameState.targetScore
            }

        RETURN { isEnd: false }
```

---

## 计分算法 (ScoreCalculator)

### 计分规则

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           计分规则                                       │
└─────────────────────────────────────────────────────────────────────────┘

1. 出牌得分
   ├── 数字牌: 牌面值 (1-9分)
   └── 风牌: 固定10分

2. 操作得分
   ├── 吃牌: 10分 (每关限2次)
   ├── 碰牌: 20分
   └── 杠牌: 50分

3. 胡牌得分
   基础分: 100分

   番型倍数:
   ├── 平胡:     1.0x
   ├── 七对:     2.0x
   ├── 对对胡:   2.0x
   ├── 混一色:   3.0x
   ├── 清一色:   4.0x
   ├── 字一色:   5.0x
   ├── 门清:     1.5x (可叠加)
   └── 杠上花:   2.0x (可叠加)

   最终得分 = 基础分 × 番型倍数1 × 番型倍数2 × ...
```

### 伪代码

```
FUNCTION calculateHuScore(fanTypes):
    baseScore = 100
    multiplier = 1.0

    FOR each fan IN fanTypes:
        multiplier *= FAN_MULTIPLIERS[fan]

    RETURN floor(baseScore * multiplier)

FUNCTION calculateDiscardScore(tile):
    IF tile.suit == FENG:
        RETURN 10
    ELSE:
        RETURN tile.value  // 1-9
```

---

## 缓存策略

### LRU缓存算法

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         LRU缓存策略                                      │
└─────────────────────────────────────────────────────────────────────────┘

缓存结构:
┌─────────────────────────────────────────────────────────────────────────┐
│  Map<key, {value, timestamp}>                                           │
│                                                                         │
│  最近使用 ◀────────────────────────────────────────────▶ 最久未使用    │
│  [key5] ─── [key3] ─── [key1] ─── [key4] ─── [key2]                    │
│                                                                         │
│  访问 key4 后:                                                          │
│  [key4] ─── [key5] ─── [key3] ─── [key1] ─── [key2]                    │
│                                                                         │
│  插入新 key6 (超出容量):                                                │
│  [key6] ─── [key4] ─── [key5] ─── [key3] ─── [key1]  (key2被淘汰)      │
└─────────────────────────────────────────────────────────────────────────┘

伪代码:
FUNCTION get(key):
    entry = cache.get(key)
    IF entry == null:
        misses++
        RETURN undefined

    IF isExpired(entry):
        cache.delete(key)
        misses++
        RETURN undefined

    // LRU: 移动到末尾
    cache.delete(key)
    cache.set(key, entry)

    hits++
    RETURN entry.value

FUNCTION set(key, value):
    IF cache.has(key):
        cache.delete(key)

    IF cache.size >= maxSize:
        // 删除最旧的条目
        oldestKey = cache.keys().next().value
        cache.delete(oldestKey)

    cache.set(key, {value, timestamp: now()})
```

---

*最后更新: 2026-02-05*
