/**
 * 缓存管理器
 * 提供通用缓存机制，减少重复计算
 */

(function(global) {

  /**
 * LRU缓存类
 * @class LRUCache
 */
  class LRUCache {
  /**
   * 构造函数
   * @param {number} maxSize - 最大缓存条目数
   * @param {number} ttl - 缓存过期时间（毫秒），0表示不过期
   */
    constructor(maxSize = 100, ttl = 0) {
      this.maxSize = maxSize;
      this.ttl = ttl;
      this.cache = new Map();
      this.hits = 0;
      this.misses = 0;
    }

    /**
   * 生成缓存键
   * @param {...*} args - 参数
   * @returns {string}
   */
    static generateKey(...args) {
      return JSON.stringify(args);
    }

    /**
   * 获取缓存值
   * @param {string} key - 缓存键
   * @returns {*} 缓存值或undefined
   */
    get(key) {
      const entry = this.cache.get(key);

      if (!entry) {
        this.misses++;
        return undefined;
      }

      // 检查是否过期
      if (this.ttl > 0 && Date.now() - entry.timestamp > this.ttl) {
        this.cache.delete(key);
        this.misses++;
        return undefined;
      }

      // LRU: 移动到末尾（最近使用）
      this.cache.delete(key);
      this.cache.set(key, entry);

      this.hits++;
      return entry.value;
    }

    /**
   * 设置缓存值
   * @param {string} key - 缓存键
   * @param {*} value - 缓存值
   */
    set(key, value) {
    // 如果已存在，先删除
      if (this.cache.has(key)) {
        this.cache.delete(key);
      }

      // 检查容量
      if (this.cache.size >= this.maxSize) {
      // 删除最旧的条目（Map的第一个）
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }

      this.cache.set(key, {
        value,
        timestamp: Date.now()
      });
    }

    /**
   * 检查是否存在
   * @param {string} key - 缓存键
   * @returns {boolean}
   */
    has(key) {
      const entry = this.cache.get(key);
      if (!entry) return false;

      // 检查是否过期
      if (this.ttl > 0 && Date.now() - entry.timestamp > this.ttl) {
        this.cache.delete(key);
        return false;
      }

      return true;
    }

    /**
   * 删除缓存
   * @param {string} key - 缓存键
   */
    delete(key) {
      this.cache.delete(key);
    }

    /**
   * 清空缓存
   */
    clear() {
      this.cache.clear();
      this.hits = 0;
      this.misses = 0;
    }

    /**
   * 获取缓存统计
   * @returns {Object}
   */
    getStats() {
      const total = this.hits + this.misses;
      return {
        size: this.cache.size,
        maxSize: this.maxSize,
        hits: this.hits,
        misses: this.misses,
        hitRate: total > 0 ? Math.round((this.hits / total) * 100) : 0
      };
    }

    /**
   * 获取或计算值
   * @param {string} key - 缓存键
   * @param {Function} computeFn - 计算函数
   * @returns {*}
   */
    getOrCompute(key, computeFn) {
      const cached = this.get(key);
      if (cached !== undefined) {
        return cached;
      }

      const value = computeFn();
      this.set(key, value);
      return value;
    }
  }

  /**
 * 游戏计算缓存
 * 专门用于缓存胡牌判定、操作检查等计算结果
 */
  class GameCache {
    constructor() {
    // 胡牌判定缓存 - 较大容量，短TTL
      this.winCheckCache = new LRUCache(200, 5000);

      // 操作判定缓存 - 中等容量，短TTL
      this.actionCheckCache = new LRUCache(100, 3000);

      // 牌型分析缓存 - 较大容量，中等TTL
      this.analysisCache = new LRUCache(150, 10000);

      // 分数计算缓存 - 小容量，长TTL
      this.scoreCache = new LRUCache(50, 30000);
    }

    /**
   * 生成手牌的唯一标识
   * @param {Tile[]} tiles - 牌数组
   * @returns {string}
   */
    generateTilesKey(tiles) {
      if (!tiles || tiles.length === 0) return 'empty';

      // 按花色和值排序后生成键
      const sorted = [...tiles].sort((a, b) => {
        if (a.suit !== b.suit) return a.suit.localeCompare(b.suit);
        if (typeof a.value === 'number' && typeof b.value === 'number') {
          return a.value - b.value;
        }
        return String(a.value).localeCompare(String(b.value));
      });

      return sorted.map(t => `${t.suit}_${t.value}`).join('|');
    }

    /**
   * 缓存胡牌判定结果
   * @param {Tile[]} handTiles - 手牌
   * @param {Object[]} melds - 亮牌
   * @param {Function} checkFn - 判定函数
   * @returns {Object}
   */
    getCachedWinCheck(handTiles, melds, checkFn) {
      const tilesKey = this.generateTilesKey(handTiles);
      const meldsKey = melds.length > 0
        ? melds.map(m => m.type + '_' + this.generateTilesKey(m.tiles || [])).join('|')
        : 'none';
      const key = `win_${tilesKey}_${meldsKey}`;

      return this.winCheckCache.getOrCompute(key, checkFn);
    }

    /**
   * 缓存操作判定结果
   * @param {Tile[]} handTiles - 手牌
   * @param {Tile} targetTile - 目标牌
   * @param {Object} gameState - 游戏状态
   * @param {Function} checkFn - 判定函数
   * @returns {Object}
   */
    getCachedActionCheck(handTiles, targetTile, gameState, checkFn) {
      const tilesKey = this.generateTilesKey(handTiles);
      const targetKey = targetTile ? `${targetTile.suit}_${targetTile.value}` : 'none';
      const stateKey = `chi${gameState.chiCount}_turn${gameState.isPlayerTurn}`;
      const key = `action_${tilesKey}_${targetKey}_${stateKey}`;

      return this.actionCheckCache.getOrCompute(key, checkFn);
    }

    /**
   * 缓存牌型分析结果
   * @param {Tile[]} tiles - 牌数组
   * @param {Function} analysisFn - 分析函数
   * @returns {Object}
   */
    getCachedAnalysis(tiles, analysisFn) {
      const key = `analysis_${this.generateTilesKey(tiles)}`;
      return this.analysisCache.getOrCompute(key, analysisFn);
    }

    /**
   * 缓存分数计算结果
   * @param {string} type - 计算类型
   * @param {*} params - 参数
   * @param {Function} calcFn - 计算函数
   * @returns {*}
   */
    getCachedScore(type, params, calcFn) {
      const key = `score_${type}_${JSON.stringify(params)}`;
      return this.scoreCache.getOrCompute(key, calcFn);
    }

    /**
   * 清除所有缓存
   */
    clearAll() {
      this.winCheckCache.clear();
      this.actionCheckCache.clear();
      this.analysisCache.clear();
      this.scoreCache.clear();
    }

    /**
   * 清除特定类型的缓存
   * @param {string} type - 缓存类型
   */
    clearByType(type) {
      switch (type) {
      case 'win':
        this.winCheckCache.clear();
        break;
      case 'action':
        this.actionCheckCache.clear();
        break;
      case 'analysis':
        this.analysisCache.clear();
        break;
      case 'score':
        this.scoreCache.clear();
        break;
      }
    }

    /**
   * 获取缓存统计
   * @returns {Object}
   */
    getStats() {
      return {
        winCheck: this.winCheckCache.getStats(),
        actionCheck: this.actionCheckCache.getStats(),
        analysis: this.analysisCache.getStats(),
        score: this.scoreCache.getStats()
      };
    }

    /**
   * 获取总体命中率
   * @returns {number}
   */
    getOverallHitRate() {
      const stats = this.getStats();
      let totalHits = 0;
      let totalMisses = 0;

      Object.values(stats).forEach(s => {
        totalHits += s.hits;
        totalMisses += s.misses;
      });

      const total = totalHits + totalMisses;
      return total > 0 ? Math.round((totalHits / total) * 100) : 0;
    }
  }

  // 导出单例
  const gameCache = new GameCache();

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LRUCache, GameCache, gameCache };
  }
  global.LRUCache = LRUCache;
  global.GameCache = GameCache;
  global.gameCache = gameCache;

})(typeof window !== 'undefined' ? window : global);
