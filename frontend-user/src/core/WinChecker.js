/**
 * 胡牌判定器
 * 实现麻将胡牌规则判定算法
 * 优化：记忆化搜索、剪枝优化、预计算表
 */

// 兼容浏览器和 Node.js - 使用 IIFE 避免变量冲突
(function(global) {
  const SUIT_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SUIT_TYPES : global.SUIT_TYPES;
  const MELD_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').MELD_TYPE : global.MELD_TYPE;
  const FAN_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').FAN_TYPE : global.FAN_TYPE;

  // ==================== 预计算表 ====================
  // 预计算所有可能的面子组合，避免运行时重复计算

  /**
 * 预计算的顺子组合表
 * 键: 花色, 值: 所有可能的顺子起始值
 */
  const SHUNZI_TABLE = {
    [SUIT_TYPES.WAN]: [1, 2, 3, 4, 5, 6, 7],
    [SUIT_TYPES.TONG]: [1, 2, 3, 4, 5, 6, 7],
    [SUIT_TYPES.TIAO]: [1, 2, 3, 4, 5, 6, 7],
    [SUIT_TYPES.FENG]: [] // 风牌不能组顺子
  };

  /**
 * 预计算的所有可能牌类型
 * 用于听牌检测，避免每次重新生成
 */
  const ALL_TILE_TYPES = (() => {
    const tiles = [];
    // 数字牌
    [SUIT_TYPES.WAN, SUIT_TYPES.TONG, SUIT_TYPES.TIAO].forEach(suit => {
      for (let value = 1; value <= 9; value++) {
        tiles.push({ suit, value });
      }
    });
    // 字牌
    ['dong', 'nan', 'xi', 'bei', 'zhong', 'fa', 'bai'].forEach(value => {
      tiles.push({ suit: SUIT_TYPES.FENG, value });
    });
    return Object.freeze(tiles);
  })();

  /**
 * 数字牌花色集合（用于快速判断）
 */
  const NUMBER_SUITS = new Set([SUIT_TYPES.WAN, SUIT_TYPES.TONG, SUIT_TYPES.TIAO]);

  // ==================== 缓存系统 ====================

  // 内部缓存 - LRU策略
  const winCheckCache = new Map();
  const memoCache = new Map(); // 记忆化搜索缓存
  const CACHE_MAX_SIZE = 200;
  const MEMO_MAX_SIZE = 500;
  const CACHE_TTL = 5000;

  /**
 * 生成缓存键（优化版：使用更高效的键生成）
 */
  function generateCacheKey(tiles, melds) {
  // 使用计数数组生成键，比排序字符串更快
    const counts = new Map();
    for (const t of tiles) {
      const key = `${t.suit}${t.value}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    // 排序键以确保一致性
    const sortedKeys = Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    const meldsKey = melds.length > 0 ? melds.map(m => m.type).join(',') : '';
    return `${sortedKeys}|${meldsKey}`;
  }

  /**
 * 生成记忆化键（用于tryFormMelds）
 */
  function generateMemoKey(data) {
    const parts = [];
    for (const suit of Object.keys(data)) {
      for (const value of Object.keys(data[suit])) {
        const count = data[suit][value];
        if (count > 0) {
          parts.push(`${suit}${value}:${count}`);
        }
      }
    }
    return parts.sort().join(',');
  }

  /**
 * 清理过期缓存
 */
  function cleanExpiredCache() {
    const now = Date.now();
    for (const [key, entry] of winCheckCache.entries()) {
      if (now - entry.timestamp > CACHE_TTL) {
        winCheckCache.delete(key);
      }
    }
    if (winCheckCache.size > CACHE_MAX_SIZE) {
      const keysToDelete = Array.from(winCheckCache.keys()).slice(0, 50);
      keysToDelete.forEach(k => winCheckCache.delete(k));
    }
  }

  /**
 * 清理记忆化缓存
 */
  function cleanMemoCache() {
    if (memoCache.size > MEMO_MAX_SIZE) {
      const keysToDelete = Array.from(memoCache.keys()).slice(0, 100);
      keysToDelete.forEach(k => memoCache.delete(k));
    }
  }

  // ==================== 快速判断工具函数 ====================

  /**
 * 快速检查牌数是否可能胡牌
 * 剪枝：如果牌数不对，直接返回false
 * @private 预留函数，供未来优化使用
 */
  function _quickValidate(handTiles, melds) {
    const handCount = handTiles.length;
    const meldCount = melds.length;
    // 标准胡牌：手牌 + 亮牌*3 = 14 (不考虑杠的额外牌)
    // 手牌应该是 14 - meldCount * 3 + 杠数
    const gangCount = melds.filter(m => m.type === MELD_TYPE.GANGZI).length;
    const expectedHand = 14 - meldCount * 3 + gangCount;
    return handCount === expectedHand || handCount === 14;
  }

  /**
 * 快速统计牌型（优化版）
 * 返回一个紧凑的数据结构
 */
  function quickAnalyze(tiles) {
    const data = {};
    for (const tile of tiles) {
      if (!data[tile.suit]) {
        data[tile.suit] = {};
      }
      const v = tile.value;
      data[tile.suit][v] = (data[tile.suit][v] || 0) + 1;
    }
    return data;
  }

  /**
 * 检查数据是否为空（所有计数为0）
 */
  function isDataEmpty(data) {
    for (const suit in data) {
      for (const value in data[suit]) {
        if (data[suit][value] > 0) return false;
      }
    }
    return true;
  }

  /**
 * 获取数据中第一个非零项
 */
  function getFirstNonZero(data) {
    for (const suit in data) {
      const values = Object.keys(data[suit])
        .filter(v => data[suit][v] > 0)
        .sort((a, b) => {
          const na = parseInt(a), nb = parseInt(b);
          if (!isNaN(na) && !isNaN(nb)) return na - nb;
          return String(a).localeCompare(String(b));
        });
      if (values.length > 0) {
        const value = values[0];
        return { suit, value: isNaN(parseInt(value)) ? value : parseInt(value) };
      }
    }
    return null;
  }

  /**
 * 深拷贝数据（优化版：只拷贝非零项）
 */
  function cloneData(data) {
    const clone = {};
    for (const suit in data) {
      clone[suit] = {};
      for (const value in data[suit]) {
        if (data[suit][value] > 0) {
          clone[suit][value] = data[suit][value];
        }
      }
    }
    return clone;
  }

  // ==================== WinChecker 类 ====================

  /**
 * 胡牌判定器类
 * @class WinChecker
 */
  class WinChecker {
  /**
   * 获取缓存统计
   */
    static getCacheStats() {
      return {
        size: winCheckCache.size,
        maxSize: CACHE_MAX_SIZE,
        memoSize: memoCache.size,
        memoMaxSize: MEMO_MAX_SIZE
      };
    }

    /**
   * 清除缓存
   */
    static clearCache() {
      winCheckCache.clear();
      memoCache.clear();
    }

    /**
   * 检查是否可以胡牌（带缓存）
   */
    static checkWin(handTiles, melds = []) {
    // 剪枝：快速验证
      if (!handTiles || handTiles.length === 0) {
        return { canWin: false, patterns: [], melds: [], fanTypes: [] };
      }

      // 生成缓存键
      const cacheKey = generateCacheKey(handTiles, melds);

      // 检查缓存
      const cached = winCheckCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.result;
      }

      // 执行实际计算
      const result = this._checkWinInternal(handTiles, melds);

      // 存入缓存
      winCheckCache.set(cacheKey, { result, timestamp: Date.now() });

      // 定期清理
      if (winCheckCache.size > CACHE_MAX_SIZE * 0.8) {
        cleanExpiredCache();
      }

      return result;
    }

    /**
   * 内部胡牌检查实现
   */
    static _checkWinInternal(handTiles, melds) {
      const analysisData = quickAnalyze(handTiles);
      const result = {
        canWin: false,
        patterns: [],
        melds: [],
        fanTypes: []
      };

      // 检查七对（仅14张手牌且无亮牌时）
      if (handTiles.length === 14 && melds.length === 0) {
        if (this.checkSevenPairs(analysisData)) {
          result.canWin = true;
          result.patterns.push('七对');
          result.fanTypes.push(FAN_TYPE.QI_DUI);
          return result;
        }
      }

      // 检查标准胡牌（4面子+1对子）
      const winResult = this.checkStandardWin(analysisData);
      if (winResult.canWin) {
        result.canWin = true;
        result.melds = winResult.melds;
        result.patterns = winResult.patterns;
        result.fanTypes = this.identifyFanTypes(handTiles, melds, winResult);
      }

      return result;
    }

    /**
   * 检查七对胡牌（优化版）
   */
    static checkSevenPairs(analysisData) {
      let pairCount = 0;
      for (const suit in analysisData) {
        for (const value in analysisData[suit]) {
          const count = analysisData[suit][value];
          if (count === 2) {
            pairCount++;
          } else if (count === 4) {
            pairCount += 2;
          } else if (count !== 0) {
            return false; // 剪枝：有非对子直接返回
          }
        }
      }
      return pairCount === 7;
    }

    /**
   * 检查标准胡牌（4面子+1对子）- 优化版
   * 使用记忆化搜索减少重复计算
   */
    static checkStandardWin(analysisData) {
      const data = cloneData(analysisData);

      // 收集所有可能的将牌
      const possiblePairs = [];
      for (const suit in data) {
        for (const value in data[suit]) {
          if (data[suit][value] >= 2) {
            possiblePairs.push({ suit, value: this.parseValue(value) });
          }
        }
      }

      // 剪枝：如果没有可能的将牌，直接返回
      if (possiblePairs.length === 0) {
        return { canWin: false, melds: [], patterns: [] };
      }

      // 尝试每个可能的将牌
      for (const pair of possiblePairs) {
        const testData = cloneData(data);
        const pairKey = String(pair.value);
        testData[pair.suit][pairKey] -= 2;
        if (testData[pair.suit][pairKey] === 0) {
          delete testData[pair.suit][pairKey];
        }

        // 使用记忆化搜索
        const melds = this.tryFormMeldsWithMemo(testData);
        if (melds !== null) {
          return {
            canWin: true,
            melds: melds,
            pair: pair,
            patterns: this.getMeldPatterns(melds)
          };
        }
      }

      return { canWin: false, melds: [], patterns: [] };
    }

    /**
   * 尝试组成面子（带记忆化）
   */
    static tryFormMeldsWithMemo(data) {
      const memoKey = generateMemoKey(data);

      // 检查记忆化缓存
      if (memoCache.has(memoKey)) {
        const cached = memoCache.get(memoKey);
        return cached === null ? null : JSON.parse(cached);
      }

      const result = this.tryFormMelds(data);

      // 存入记忆化缓存
      memoCache.set(memoKey, result === null ? null : JSON.stringify(result));

      // 清理缓存
      if (memoCache.size > MEMO_MAX_SIZE * 0.9) {
        cleanMemoCache();
      }

      return result;
    }

    /**
   * 尝试将剩余牌组成面子（优化版：剪枝+迭代优先）
   */
    static tryFormMelds(data) {
    // 检查是否为空
      if (isDataEmpty(data)) {
        return [];
      }

      // 获取第一个非零项
      const first = getFirstNonZero(data);
      if (!first) return [];

      const { suit, value } = first;
      const count = data[suit][value];

      // 剪枝：如果某张牌只有1张且不能组成顺子，则无法胡牌
      if (count === 1) {
      // 检查是否能组成顺子
        const canFormShunzi = this.canFormShunziAt(data, suit, value);
        if (!canFormShunzi) {
          return null; // 剪枝
        }
      }

      // 策略1：优先尝试刻子（如果有3张或更多）
      if (count >= 3) {
        const newData = cloneData(data);
        newData[suit][value] -= 3;
        if (newData[suit][value] === 0) delete newData[suit][value];

        const remainingMelds = this.tryFormMelds(newData);
        if (remainingMelds !== null) {
          return [{
            type: MELD_TYPE.KEZI,
            suit,
            values: [value, value, value]
          }, ...remainingMelds];
        }
      }

      // 策略2：尝试顺子（仅数字牌）
      if (NUMBER_SUITS.has(suit) && typeof value === 'number' && value <= 7) {
        const v1 = value, v2 = value + 1, v3 = value + 2;
        if ((data[suit][v1] || 0) > 0 &&
          (data[suit][v2] || 0) > 0 &&
          (data[suit][v3] || 0) > 0) {
          const newData = cloneData(data);
          newData[suit][v1]--;
          newData[suit][v2]--;
          newData[suit][v3]--;
          if (newData[suit][v1] === 0) delete newData[suit][v1];
          if (newData[suit][v2] === 0) delete newData[suit][v2];
          if (newData[suit][v3] === 0) delete newData[suit][v3];

          const remainingMelds = this.tryFormMelds(newData);
          if (remainingMelds !== null) {
            return [{
              type: MELD_TYPE.SHUNZI,
              suit,
              values: [v1, v2, v3]
            }, ...remainingMelds];
          }
        }
      }

      // 策略3：如果刻子失败，尝试先组顺子再组刻子
      if (count >= 3 && NUMBER_SUITS.has(suit) && typeof value === 'number') {
      // 已经在上面尝试过了，这里跳过
      }

      return null;
    }

    /**
   * 检查某位置是否能组成顺子
   */
    static canFormShunziAt(data, suit, value) {
      if (!NUMBER_SUITS.has(suit) || typeof value !== 'number') {
        return false;
      }
      // 检查 value-2, value-1, value 或 value-1, value, value+1 或 value, value+1, value+2
      const checks = [
        [value - 2, value - 1, value],
        [value - 1, value, value + 1],
        [value, value + 1, value + 2]
      ];
      for (const [v1, v2, v3] of checks) {
        if (v1 >= 1 && v3 <= 9) {
          if ((data[suit][v1] || 0) > 0 &&
            (data[suit][v2] || 0) > 0 &&
            (data[suit][v3] || 0) > 0) {
            return true;
          }
        }
      }
      return false;
    }

    /**
   * 解析值
   */
    static parseValue(value) {
      const num = parseInt(value);
      return isNaN(num) ? value : num;
    }

    /**
   * 获取面子的模式描述
   */
    static getMeldPatterns(melds) {
      return melds.map(meld => {
        if (meld.type === MELD_TYPE.KEZI) {
          return `刻子(${meld.values[0]})`;
        } else if (meld.type === MELD_TYPE.SHUNZI) {
          return `顺子(${meld.values.join('')})`;
        }
        return meld.type;
      });
    }

    /**
   * 识别番型
   */
    static identifyFanTypes(handTiles, melds, winResult) {
      const fanTypes = [];
      const allTiles = [...handTiles];

      melds.forEach(meld => {
        if (meld.tiles) {
          allTiles.push(...meld.tiles);
        }
      });

      // 使用位标记优化多次遍历
      let hasNumberTile = false;
      let hasWindTile = false;
      const numberSuits = new Set();

      for (const tile of allTiles) {
        if (tile.suit === SUIT_TYPES.FENG) {
          hasWindTile = true;
        } else {
          hasNumberTile = true;
          numberSuits.add(tile.suit);
        }
      }

      // 检查字一色（优先级最高）
      if (!hasNumberTile && hasWindTile) {
        fanTypes.push(FAN_TYPE.ZI_YI_SE);
      }
      // 检查清一色
      else if (numberSuits.size === 1 && !hasWindTile) {
        fanTypes.push(FAN_TYPE.QING_YI_SE);
      }
      // 检查混一色
      else if (numberSuits.size === 1 && hasWindTile) {
        fanTypes.push(FAN_TYPE.HUN_YI_SE);
      }

      // 检查对对胡
      if (this.isDuiDuiHu(winResult.melds, melds)) {
        fanTypes.push(FAN_TYPE.DUI_DUI_HU);
      }

      // 检查门清
      if (melds.length === 0) {
        fanTypes.push(FAN_TYPE.MEN_QING);
      }

      // 如果没有特殊番型，则为平胡
      if (fanTypes.length === 0) {
        fanTypes.push(FAN_TYPE.PING_HU);
      }

      return fanTypes;
    }

    /**
   * 检查是否清一色
   */
    static isQingYiSe(tiles) {
      const suits = new Set();
      let hasWindTile = false;
      for (const tile of tiles) {
        if (tile.suit === SUIT_TYPES.FENG) {
          hasWindTile = true;
        } else {
          suits.add(tile.suit);
        }
      }
      return suits.size === 1 && !hasWindTile;
    }

    /**
   * 检查是否混一色
   */
    static isHunYiSe(tiles) {
      const numberSuits = new Set();
      let hasWindTile = false;
      for (const tile of tiles) {
        if (tile.suit === SUIT_TYPES.FENG) {
          hasWindTile = true;
        } else {
          numberSuits.add(tile.suit);
        }
      }
      return numberSuits.size === 1 && hasWindTile;
    }

    /**
   * 检查是否字一色
   */
    static isZiYiSe(tiles) {
      return tiles.every(tile => tile.suit === SUIT_TYPES.FENG);
    }

    /**
   * 检查是否对对胡
   */
    static isDuiDuiHu(handMelds, revealedMelds) {
      const allMelds = [...(handMelds || []), ...(revealedMelds || [])];
      return allMelds.every(meld =>
        meld.type === MELD_TYPE.KEZI || meld.type === MELD_TYPE.GANGZI
      );
    }

    /**
   * 检查是否可以听牌（优化版）
   * 使用预计算表避免重复生成牌类型
   */
    static checkTingpai(handTiles, melds = []) {
      const waitingTiles = [];
      const seen = new Set(); // 去重

      for (const testTile of ALL_TILE_TYPES) {
        const testHand = [...handTiles, testTile];
        const result = this.checkWin(testHand, melds);

        if (result.canWin) {
          const key = `${testTile.suit}_${testTile.value}`;
          if (!seen.has(key)) {
            seen.add(key);
            waitingTiles.push(testTile);
          }
        }
      }

      return {
        isTingpai: waitingTiles.length > 0,
        waitingTiles
      };
    }

    /**
   * 获取所有可能的牌类型（使用预计算表）
   */
    static getAllPossibleTiles() {
      return ALL_TILE_TYPES;
    }

    /**
   * 批量检查胡牌（优化：一次性检查多个可能的胡牌）
   * 用于AI决策等场景
   */
    static batchCheckWin(handTiles, possibleTiles, melds = []) {
      const results = [];
      for (const tile of possibleTiles) {
        const testHand = [...handTiles, tile];
        const result = this.checkWin(testHand, melds);
        if (result.canWin) {
          results.push({ tile, result });
        }
      }
      return results;
    }

    /**
   * 获取算法性能统计
   */
    static getPerformanceStats() {
      return {
        cacheSize: winCheckCache.size,
        cacheMaxSize: CACHE_MAX_SIZE,
        memoSize: memoCache.size,
        memoMaxSize: MEMO_MAX_SIZE,
        precomputedTileTypes: ALL_TILE_TYPES.length,
        shunziTableSize: Object.keys(SHUNZI_TABLE).length
      };
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WinChecker };
  }
  global.WinChecker = WinChecker;

})(typeof window !== 'undefined' ? window : global);
