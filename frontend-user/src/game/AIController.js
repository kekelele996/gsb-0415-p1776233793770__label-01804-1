/**
 * AI控制器
 * 控制系统的出牌逻辑
 */

(function(global) {
  const TileSet = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/TileSet.js').TileSet : global.TileSet;
  const GAME_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_CONFIG : global.GAME_CONFIG;

  /**
 * AI控制器类
 * @class AIController
 */
  class AIController {
  /**
   * 构造函数
   * @param {Tile[]} deck - 牌库
   */
    constructor(deck = []) {
      this.deck = deck;
      this.discardedTiles = [];
    }

    /**
   * 设置牌库
   * @param {Tile[]} deck - 新的牌库
   */
    setDeck(deck) {
      this.deck = [...deck];
    }

    /**
   * 初始化牌库
   * @returns {Tile[]} 洗好的牌库
   */
    initializeDeck() {
      const fullSet = TileSet.createFullSet();
      this.deck = TileSet.shuffle(fullSet);
      this.discardedTiles = [];
      return this.deck;
    }

    /**
   * 发初始手牌
   * @param {number} count - 手牌数量
   * @returns {Tile[]} 初始手牌
   */
    dealInitialHand(count = GAME_CONFIG.HAND_SIZE) {
      if (this.deck.length < count) {
        console.error('Not enough tiles in deck');
        return [];
      }

      const hand = this.deck.splice(0, count);
      return TileSet.sortTiles(hand);
    }

    /**
   * 系统出牌（每回合出3张）
   * @param {number} count - 出牌数量
   * @returns {Tile[]} 打出的牌
   */
    systemDiscard(count = GAME_CONFIG.SYSTEM_DISCARD_COUNT) {
      const discarded = [];

      for (let i = 0; i < count && this.deck.length > 0; i++) {
        const tile = this.deck.shift();
        discarded.push(tile);
        this.discardedTiles.push(tile);
      }

      return discarded;
    }

    /**
   * 系统出一张牌
   * @returns {Tile|null} 打出的牌
   */
    discardOne() {
      if (this.deck.length === 0) {
        return null;
      }

      const tile = this.deck.shift();
      this.discardedTiles.push(tile);
      return tile;
    }

    /**
   * 玩家摸牌
   * @returns {Tile|null} 摸到的牌
   */
    drawTile() {
      if (this.deck.length === 0) {
        return null;
      }

      return this.deck.shift();
    }

    /**
   * 检查牌库是否还有牌
   * @returns {boolean}
   */
    hasTiles() {
      return this.deck.length > 0;
    }

    /**
   * 获取剩余牌数
   * @returns {number}
   */
    getRemainingCount() {
      return this.deck.length;
    }

    /**
   * 获取已打出的牌
   * @returns {Tile[]}
   */
    getDiscardedTiles() {
      return [...this.discardedTiles];
    }

    /**
   * 将牌放回牌库（用于取消操作）
   * @param {Tile[]} tiles - 要放回的牌
   */
    returnTiles(tiles) {
      this.deck.unshift(...tiles);
    }

    /**
   * 移除特定的牌（用于发牌给玩家）
   * @param {Tile} tile - 要移除的牌
   * @returns {boolean} 是否成功移除
   */
    removeTile(tile) {
      const index = this.deck.findIndex(t => t.isSame(tile));
      if (index !== -1) {
        this.deck.splice(index, 1);
        return true;
      }
      return false;
    }

    /**
   * 获取智能出牌建议（可扩展为更复杂的AI）
   * @param {Tile[]} availableTiles - 可打出的牌
   * @returns {Tile} 建议打出的牌
   */
    getSuggestedDiscard(availableTiles) {
    // 当前实现：随机选择
    // 可扩展为基于策略的选择
      if (availableTiles.length === 0) return null;

      const index = Math.floor(Math.random() * availableTiles.length);
      return availableTiles[index];
    }

    /**
   * 统计牌库中各种牌的数量
   * @returns {Map<string, number>}
   */
    getDeckStats() {
      return TileSet.countTiles(this.deck);
    }

    /**
   * 序列化牌库状态
   * @returns {Object}
   */
    serialize() {
      return {
        deck: this.deck.map(t => t.toJSON()),
        discardedTiles: this.discardedTiles.map(t => t.toJSON())
      };
    }

    /**
   * 从序列化数据恢复
   * @param {Object} data - 序列化数据
   * @param {Function} TileClass - Tile类引用
   */
    deserialize(data, TileClass) {
      if (data.deck) {
        this.deck = data.deck.map(t => TileClass.fromJSON(t));
      }
      if (data.discardedTiles) {
        this.discardedTiles = data.discardedTiles.map(t => TileClass.fromJSON(t));
      }
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIController };
  }
  global.AIController = AIController;

})(typeof window !== 'undefined' ? window : global);
