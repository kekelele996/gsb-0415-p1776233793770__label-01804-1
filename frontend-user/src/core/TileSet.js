/**
 * 牌组工厂类
 * 负责创建和管理麻将牌组
 */

(function(global) {
  // 获取依赖
  const Tile = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./Tile.js').Tile
    : global.Tile;
  const SUIT_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SUIT_TYPES
    : global.SUIT_TYPES;
  const WIND_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').WIND_TYPES
    : global.WIND_TYPES;

  /**
   * 牌组工厂类
   * @class TileSet
   */
  class TileSet {
    /**
     * 创建完整的一副麻将牌（136张，不含花牌）
     * 每种牌4张
     * @returns {Tile[]} 所有牌的数组
     */
    static createFullSet() {
      const tiles = [];

      // 创建数字牌（万、筒、条，每种1-9，每个数字4张）
      const numberSuits = [SUIT_TYPES.WAN, SUIT_TYPES.TONG, SUIT_TYPES.TIAO];
      numberSuits.forEach(suit => {
        for (let value = 1; value <= 9; value++) {
          for (let i = 0; i < 4; i++) {
            tiles.push(new Tile(suit, value));
          }
        }
      });

      // 创建风牌（东南西北中发白，每种4张）
      const winds = [
        WIND_TYPES.DONG,
        WIND_TYPES.NAN,
        WIND_TYPES.XI,
        WIND_TYPES.BEI,
        WIND_TYPES.ZHONG,
        WIND_TYPES.FA,
        WIND_TYPES.BAI
      ];
      winds.forEach(wind => {
        for (let i = 0; i < 4; i++) {
          tiles.push(new Tile(SUIT_TYPES.FENG, wind));
        }
      });

      return tiles;
    }

    /**
     * 洗牌
     * @param {Tile[]} tiles - 牌组
     * @returns {Tile[]} 洗过的牌组
     */
    static shuffle(tiles) {
      const shuffled = [...tiles];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    }

    /**
     * 对手牌进行排序
     * @param {Tile[]} tiles - 手牌数组
     * @returns {Tile[]} 排序后的手牌
     */
    static sortTiles(tiles) {
      return [...tiles].sort((a, b) => a.getSortKey() - b.getSortKey());
    }

    /**
     * 统计牌的数量
     * @param {Tile[]} tiles - 牌组
     * @returns {Map<string, number>} 每种牌的数量
     */
    static countTiles(tiles) {
      const counts = new Map();
      tiles.forEach(tile => {
        const key = `${tile.suit}_${tile.value}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      return counts;
    }

    /**
     * 根据花色和值查找牌
     * @param {Tile[]} tiles - 牌组
     * @param {string} suit - 花色
     * @param {number|string} value - 牌值
     * @returns {Tile[]} 匹配的牌
     */
    static findTiles(tiles, suit, value) {
      return tiles.filter(tile => tile.suit === suit && tile.value === value);
    }

    /**
     * 获取特定花色的所有牌
     * @param {Tile[]} tiles - 牌组
     * @param {string} suit - 花色
     * @returns {Tile[]} 该花色的所有牌
     */
    static getTilesBySuit(tiles, suit) {
      return tiles.filter(tile => tile.suit === suit);
    }

    /**
     * 从牌组中移除指定的牌
     * @param {Tile[]} tiles - 牌组
     * @param {Tile} tileToRemove - 要移除的牌
     * @returns {Tile[]} 移除后的牌组
     */
    static removeTile(tiles, tileToRemove) {
      const index = tiles.findIndex(t => t.isSame(tileToRemove));
      if (index !== -1) {
        const newTiles = [...tiles];
        newTiles.splice(index, 1);
        return newTiles;
      }
      return tiles;
    }

    /**
     * 从牌组中移除一张相同类型的牌（按花色和值匹配）
     * @param {Tile[]} tiles - 牌组
     * @param {string} suit - 花色
     * @param {number|string} value - 牌值
     * @returns {Tile[]} 移除后的牌组
     */
    static removeOneTile(tiles, suit, value) {
      const index = tiles.findIndex(t => t.suit === suit && t.value === value);
      if (index !== -1) {
        const newTiles = [...tiles];
        newTiles.splice(index, 1);
        return newTiles;
      }
      return tiles;
    }

    /**
     * 克隆整个牌组
     * @param {Tile[]} tiles - 牌组
     * @returns {Tile[]} 克隆后的牌组
     */
    static cloneTiles(tiles) {
      return tiles.map(tile => tile.clone());
    }

    /**
     * 计算手牌总分
     * @param {Tile[]} tiles - 牌组
     * @returns {number} 总分
     */
    static calculateTotalScore(tiles) {
      return tiles.reduce((sum, tile) => sum + tile.getScore(), 0);
    }

    /**
     * 将牌组转换为便于判定的数据结构
     * 格式：{ suit: { value: count } }
     * @param {Tile[]} tiles - 牌组
     * @returns {Object} 牌型数据结构
     */
    static toAnalysisFormat(tiles) {
      const result = {
        [SUIT_TYPES.WAN]: {},
        [SUIT_TYPES.TONG]: {},
        [SUIT_TYPES.TIAO]: {},
        [SUIT_TYPES.FENG]: {}
      };

      tiles.forEach(tile => {
        if (!result[tile.suit][tile.value]) {
          result[tile.suit][tile.value] = 0;
        }
        result[tile.suit][tile.value]++;
      });

      return result;
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TileSet };
  }
  global.TileSet = TileSet;

})(typeof window !== 'undefined' ? window : global);
