/**
 * 操作判定器
 * 检查玩家可以执行的吃、碰、杠操作
 * 使用缓存机制优化重复计算
 */

(function(global) {
  const SUIT_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SUIT_TYPES : global.SUIT_TYPES;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const MELD_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').MELD_TYPE : global.MELD_TYPE;
  const WinChecker = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./WinChecker.js').WinChecker : global.WinChecker;

  // 内部缓存 - 用于减少重复计算
  const actionCheckCache = new Map();
  const CACHE_MAX_SIZE = 100;
  const CACHE_TTL = 3000; // 3秒过期

  /**
 * 生成操作缓存键
 * @param {Tile[]} handTiles - 手牌
 * @param {Tile} targetTile - 目标牌
 * @param {Object} gameState - 游戏状态
 * @returns {string}
 */
  function generateActionCacheKey(handTiles, targetTile, gameState) {
    const tilesKey = handTiles
      .map(t => `${t.suit}_${t.value}`)
      .sort()
      .join('|');
    const targetKey = targetTile ? `${targetTile.suit}_${targetTile.value}` : 'none';
    const stateKey = `chi${gameState.chiCount || 0}_turn${gameState.isPlayerTurn ? 1 : 0}`;
    return `${tilesKey}__${targetKey}__${stateKey}`;
  }

  /**
 * 清理过期缓存
 */
  function cleanActionCache() {
    const now = Date.now();
    for (const [key, entry] of actionCheckCache.entries()) {
      if (now - entry.timestamp > CACHE_TTL) {
        actionCheckCache.delete(key);
      }
    }
    if (actionCheckCache.size > CACHE_MAX_SIZE) {
      const keysToDelete = Array.from(actionCheckCache.keys()).slice(0, 30);
      keysToDelete.forEach(k => actionCheckCache.delete(k));
    }
  }

  /**
 * 操作判定器类
 * @class ActionChecker
 */
  class ActionChecker {
  /**
   * 获取缓存统计
   * @returns {Object}
   */
    static getCacheStats() {
      return {
        size: actionCheckCache.size,
        maxSize: CACHE_MAX_SIZE
      };
    }

    /**
   * 清除缓存
   */
    static clearCache() {
      actionCheckCache.clear();
    }

    /**
   * 获取玩家可以对某张牌执行的所有操作（带缓存）
   * @param {Tile[]} handTiles - 玩家手牌
   * @param {Tile} targetTile - 目标牌（系统打出的牌或摸到的牌）
   * @param {Object} gameState - 游戏状态
   * @returns {Object} 可执行的操作 { chi: [], peng: boolean, gang: boolean, hu: boolean }
   */
    static getAvailableActions(handTiles, targetTile, gameState) {
    // 生成缓存键
      const cacheKey = generateActionCacheKey(handTiles, targetTile, gameState);

      // 检查缓存
      const cached = actionCheckCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.result;
      }

      // 执行实际计算
      const result = this._getAvailableActionsInternal(handTiles, targetTile, gameState);

      // 存入缓存
      actionCheckCache.set(cacheKey, {
        result,
        timestamp: Date.now()
      });

      // 定期清理
      if (actionCheckCache.size > CACHE_MAX_SIZE * 0.8) {
        cleanActionCache();
      }

      return result;
    }

    /**
   * 内部操作判定实现
   * @param {Tile[]} handTiles - 玩家手牌
   * @param {Tile} targetTile - 目标牌
   * @param {Object} gameState - 游戏状态
   * @returns {Object}
   */
    static _getAvailableActionsInternal(handTiles, targetTile, gameState) {
      const actions = {
        chi: [],      // 可吃的组合
        peng: false,  // 是否可碰
        gang: false,  // 是否可杠
        hu: false,    // 是否可胡
        anGang: []    // 暗杠组合（玩家回合）
      };

      if (!targetTile) return actions;

      // 检查吃牌
      if (gameState.chiCount < 2) { // 每关最多吃2次
        actions.chi = this.getChiCombinations(handTiles, targetTile);
      }

      // 检查碰牌
      actions.peng = this.canPeng(handTiles, targetTile);

      // 检查杠牌
      actions.gang = this.canGang(handTiles, targetTile);

      // 检查暗杠（玩家回合自己的牌）
      if (gameState.isPlayerTurn) {
        actions.anGang = this.getAnGangCombinations(handTiles);
      }

      // 检查胡牌
      const testHand = [...handTiles, targetTile];
      const winResult = WinChecker.checkWin(testHand, gameState.melds || []);
      actions.hu = winResult.canWin;
      actions.huResult = winResult;

      return actions;
    }

    /**
   * 获取可吃的组合
   * 吃牌：用两张手牌与一张牌组成顺子
   * @param {Tile[]} handTiles - 手牌
   * @param {Tile} targetTile - 目标牌
   * @returns {Array} 可吃的组合列表
   */
    static getChiCombinations(handTiles, targetTile) {
      const combinations = [];

      // 字牌不能吃
      if (targetTile.suit === SUIT_TYPES.FENG) {
        return combinations;
      }

      const targetValue = targetTile.value;
      const suit = targetTile.suit;

      // 获取同花色的手牌
      const sameSuitTiles = handTiles.filter(t => t.suit === suit);

      // 三种吃法：
      // 1. 目标牌作为最小值：需要+1和+2
      // 2. 目标牌作为中间值：需要-1和+1
      // 3. 目标牌作为最大值：需要-2和-1

      const patterns = [
        [1, 2],   // 目标牌最小
        [-1, 1],  // 目标牌居中
        [-2, -1]  // 目标牌最大
      ];

      patterns.forEach(pattern => {
        const needed1 = targetValue + pattern[0];
        const needed2 = targetValue + pattern[1];

        // 检查所需的牌是否在有效范围内
        if (needed1 >= 1 && needed1 <= 9 && needed2 >= 1 && needed2 <= 9) {
        // 查找手牌中是否有这两张牌
          const tile1 = sameSuitTiles.find(t => t.value === needed1);
          const tile2 = sameSuitTiles.find(t =>
            t.value === needed2 && (!tile1 || t.id !== tile1.id)
          );

          if (tile1 && tile2) {
            combinations.push({
              type: MELD_TYPE.SHUNZI,
              tiles: [tile1, tile2],
              targetTile: targetTile,
              values: [needed1, needed2, targetValue].sort((a, b) => a - b)
            });
          }
        }
      });

      return combinations;
    }

    /**
   * 检查是否可以碰牌
   * 碰牌：用两张相同的手牌与一张牌组成刻子
   * @param {Tile[]} handTiles - 手牌
   * @param {Tile} targetTile - 目标牌
   * @returns {boolean}
   */
    static canPeng(handTiles, targetTile) {
      const count = handTiles.filter(t => t.equals(targetTile)).length;
      return count >= 2;
    }

    /**
   * 获取碰牌需要的手牌
   * @param {Tile[]} handTiles - 手牌
   * @param {Tile} targetTile - 目标牌
   * @returns {Tile[]} 两张用于碰牌的手牌
   */
    static getPengTiles(handTiles, targetTile) {
      const matchingTiles = handTiles.filter(t => t.equals(targetTile));
      return matchingTiles.slice(0, 2);
    }

    /**
   * 检查是否可以杠牌（明杠）
   * 明杠：用三张相同的手牌与一张牌组成杠子
   * @param {Tile[]} handTiles - 手牌
   * @param {Tile} targetTile - 目标牌
   * @returns {boolean}
   */
    static canGang(handTiles, targetTile) {
      const count = handTiles.filter(t => t.equals(targetTile)).length;
      return count >= 3;
    }

    /**
   * 获取杠牌需要的手牌
   * @param {Tile[]} handTiles - 手牌
   * @param {Tile} targetTile - 目标牌
   * @returns {Tile[]} 三张用于杠牌的手牌
   */
    static getGangTiles(handTiles, targetTile) {
      const matchingTiles = handTiles.filter(t => t.equals(targetTile));
      return matchingTiles.slice(0, 3);
    }

    /**
   * 获取可暗杠的组合
   * 暗杠：手牌中有4张相同的牌
   * @param {Tile[]} handTiles - 手牌
   * @returns {Array} 可暗杠的组合
   */
    static getAnGangCombinations(handTiles) {
      const combinations = [];
      const counts = new Map();

      // 统计每种牌的数量
      handTiles.forEach(tile => {
        const key = `${tile.suit}_${tile.value}`;
        if (!counts.has(key)) {
          counts.set(key, { tiles: [], suit: tile.suit, value: tile.value });
        }
        counts.get(key).tiles.push(tile);
      });

      // 找出数量为4的牌
      counts.forEach((data) => {
        if (data.tiles.length >= 4) {
          combinations.push({
            type: MELD_TYPE.GANGZI,
            tiles: data.tiles.slice(0, 4),
            suit: data.suit,
            value: data.value,
            isAnGang: true
          });
        }
      });

      return combinations;
    }

    /**
   * 检查是否可以加杠
   * 加杠：已碰的牌再摸到第四张
   * @param {Object[]} melds - 已亮出的牌组
   * @param {Tile} drawnTile - 摸到的牌
   * @returns {Object|null} 可加杠的碰牌组，或null
   */
    static canAddGang(melds, drawnTile) {
      for (const meld of melds) {
        if (meld.type === MELD_TYPE.KEZI) {
        // 检查碰的牌是否与摸到的牌相同
          if (meld.tiles[0].equals(drawnTile)) {
            return meld;
          }
        }
      }
      return null;
    }

    /**
   * 验证吃牌操作的合法性
   * @param {Tile[]} selectedTiles - 选中的两张手牌
   * @param {Tile} targetTile - 目标牌
   * @returns {boolean}
   */
    static validateChi(selectedTiles, targetTile) {
      if (selectedTiles.length !== 2) return false;
      if (targetTile.suit === SUIT_TYPES.FENG) return false;

      // 检查是否同花色
      if (selectedTiles.some(t => t.suit !== targetTile.suit)) return false;

      // 检查是否能组成顺子
      const values = [...selectedTiles.map(t => t.value), targetTile.value].sort((a, b) => a - b);
      return values[1] - values[0] === 1 && values[2] - values[1] === 1;
    }

    /**
   * 获取操作优先级
   * 胡 > 杠 > 碰 > 吃
   * @param {string} actionType - 操作类型
   * @returns {number}
   */
    static getActionPriority(actionType) {
      const priorities = {
        [ACTION_TYPE.HU]: 4,
        [ACTION_TYPE.GANG]: 3,
        [ACTION_TYPE.PENG]: 2,
        [ACTION_TYPE.CHI]: 1,
        [ACTION_TYPE.PASS]: 0
      };
      return priorities[actionType] || 0;
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ActionChecker };
  }
  global.ActionChecker = ActionChecker;

})(typeof window !== 'undefined' ? window : global);
