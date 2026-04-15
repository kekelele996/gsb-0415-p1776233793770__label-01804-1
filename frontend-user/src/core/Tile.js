/**
 * 麻将牌类
 * 表示单张麻将牌的数据结构
 */

(function(global) {
  // 获取依赖
  const SUIT_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SUIT_TYPES
    : global.SUIT_TYPES;
  const WIND_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').WIND_TYPES
    : global.WIND_TYPES;
  const SCORE_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SCORE_CONFIG
    : global.SCORE_CONFIG;

  /**
   * 麻将牌类
   * @class Tile
   */
  class Tile {
    /**
     * 创建一张麻将牌
     * @param {string} suit - 花色（wan/tong/tiao/feng）
     * @param {number|string} value - 牌值（1-9或风牌类型）
     * @param {string} [id] - 唯一标识符
     */
    constructor(suit, value, id = null) {
      this.suit = suit;
      this.value = value;
      this.id = id || `${suit}_${value}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // 状态标记
      this.isSelected = false;   // 是否被选中
      this.isRevealed = false;   // 是否已亮出（吃碰杠）
    }

    /**
     * 获取牌的计分值
     * @returns {number} 分数
     */
    getScore() {
      if (this.suit === SUIT_TYPES.FENG) {
        return SCORE_CONFIG.WIND_TILE_SCORE;
      }
      return this.value;
    }

    /**
     * 判断是否为风牌/字牌
     * @returns {boolean}
     */
    isWindTile() {
      return this.suit === SUIT_TYPES.FENG;
    }

    /**
     * 判断是否为数字牌
     * @returns {boolean}
     */
    isNumberTile() {
      return this.suit !== SUIT_TYPES.FENG;
    }

    /**
     * 判断两张牌是否相同（花色和值都相同）
     * @param {Tile} other - 另一张牌
     * @returns {boolean}
     */
    equals(other) {
      if (!other || !(other instanceof Tile)) return false;
      return this.suit === other.suit && this.value === other.value;
    }

    /**
     * 判断是否为同一张牌（id相同）
     * @param {Tile} other - 另一张牌
     * @returns {boolean}
     */
    isSame(other) {
      if (!other || !(other instanceof Tile)) return false;
      return this.id === other.id;
    }

    /**
     * 获取牌的排序键值
     * @returns {number}
     */
    getSortKey() {
      const suitOrder = {
        [SUIT_TYPES.WAN]: 0,
        [SUIT_TYPES.TONG]: 100,
        [SUIT_TYPES.TIAO]: 200,
        [SUIT_TYPES.FENG]: 300
      };

      let valueNum = 0;
      if (this.suit === SUIT_TYPES.FENG) {
        const windOrder = {
          [WIND_TYPES.DONG]: 1,
          [WIND_TYPES.NAN]: 2,
          [WIND_TYPES.XI]: 3,
          [WIND_TYPES.BEI]: 4,
          [WIND_TYPES.ZHONG]: 5,
          [WIND_TYPES.FA]: 6,
          [WIND_TYPES.BAI]: 7
        };
        valueNum = windOrder[this.value] || 0;
      } else {
        valueNum = this.value;
      }

      return suitOrder[this.suit] + valueNum;
    }

    /**
     * 获取牌的显示名称
     * @returns {string}
     */
    getDisplayName() {
      if (this.suit === SUIT_TYPES.FENG) {
        const windNames = {
          [WIND_TYPES.DONG]: '东',
          [WIND_TYPES.NAN]: '南',
          [WIND_TYPES.XI]: '西',
          [WIND_TYPES.BEI]: '北',
          [WIND_TYPES.ZHONG]: '中',
          [WIND_TYPES.FA]: '发',
          [WIND_TYPES.BAI]: '白'
        };
        return windNames[this.value] || this.value;
      }

      const suitNames = {
        [SUIT_TYPES.WAN]: '万',
        [SUIT_TYPES.TONG]: '筒',
        [SUIT_TYPES.TIAO]: '条'
      };
      return `${this.value}${suitNames[this.suit]}`;
    }

    /**
     * 获取牌的简短标识（用于调试）
     * @returns {string}
     */
    toString() {
      return `[${this.getDisplayName()}]`;
    }

    /**
     * 克隆当前牌
     * @returns {Tile}
     */
    clone() {
      const newTile = new Tile(this.suit, this.value, this.id);
      newTile.isSelected = this.isSelected;
      newTile.isRevealed = this.isRevealed;
      return newTile;
    }

    /**
     * 序列化为JSON对象
     * @returns {Object}
     */
    toJSON() {
      return {
        suit: this.suit,
        value: this.value,
        id: this.id,
        isSelected: this.isSelected,
        isRevealed: this.isRevealed
      };
    }

    /**
     * 从JSON对象反序列化
     * @param {Object} json - JSON对象
     * @returns {Tile}
     */
    static fromJSON(json) {
      const tile = new Tile(json.suit, json.value, json.id);
      tile.isSelected = json.isSelected || false;
      tile.isRevealed = json.isRevealed || false;
      return tile;
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Tile };
  }
  global.Tile = Tile;

})(typeof window !== 'undefined' ? window : global);
