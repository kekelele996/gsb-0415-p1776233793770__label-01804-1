/**
 * 计分器
 * 实现游戏的各种计分逻辑
 */

(function(global) {
// 获取依赖
  const SCORE_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SCORE_CONFIG : global.SCORE_CONFIG;
  const FAN_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').FAN_TYPE : global.FAN_TYPE;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const SUIT_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./constants.js').SUIT_TYPES : global.SUIT_TYPES;

  /**
 * 计分器类
 * @class ScoreCalculator
 */
  class ScoreCalculator {
  /**
   * 计算出牌得分
   * @param {Tile} tile - 打出的牌
   * @returns {number} 得分
   */
    static calculateDiscardScore(tile) {
      if (tile.suit === SUIT_TYPES.FENG) {
        return SCORE_CONFIG.WIND_TILE_SCORE;
      }
      return tile.value;
    }

    /**
   * 计算吃牌得分
   * @returns {number} 得分（固定10分）
   */
    static calculateChiScore() {
      return SCORE_CONFIG.CHI_SCORE;
    }

    /**
   * 计算碰牌得分
   * @returns {number} 得分（固定20分）
   */
    static calculatePengScore() {
      return SCORE_CONFIG.PENG_SCORE;
    }

    /**
   * 计算杠牌得分
   * @returns {number} 得分（固定50分）
   */
    static calculateGangScore() {
      return SCORE_CONFIG.GANG_SCORE;
    }

    /**
   * 计算胡牌得分
   * @param {Object} winResult - 胡牌结果
   * @returns {Object} { baseScore: number, multiplier: number, totalScore: number, breakdown: string[] }
   */
    static calculateHuScore(winResult) {
      const baseScore = SCORE_CONFIG.HU_BASE_SCORE;
      let multiplier = 1;
      const breakdown = [];

      // 根据番型计算倍数
      if (winResult.fanTypes && winResult.fanTypes.length > 0) {
        winResult.fanTypes.forEach(fanType => {
          const fanMultiplier = SCORE_CONFIG.FAN_MULTIPLIERS[fanType] || 1;
          multiplier *= fanMultiplier;

          // 添加分数明细
          breakdown.push({
            type: fanType,
            name: this.getFanTypeName(fanType),
            multiplier: fanMultiplier
          });
        });
      }

      const totalScore = Math.floor(baseScore * multiplier);

      return {
        baseScore,
        multiplier,
        totalScore,
        breakdown
      };
    }

    /**
   * 计算操作得分
   * @param {string} actionType - 操作类型
   * @param {Object} [details] - 额外信息
   * @returns {number} 得分
   */
    static calculateActionScore(actionType, details = {}) {
      switch (actionType) {
      case ACTION_TYPE.CHI:
        return this.calculateChiScore();
      case ACTION_TYPE.PENG:
        return this.calculatePengScore();
      case ACTION_TYPE.GANG:
        return this.calculateGangScore();
      case ACTION_TYPE.HU:
        return this.calculateHuScore(details).totalScore;
      case ACTION_TYPE.DISCARD:
        return details.tile ? this.calculateDiscardScore(details.tile) : 0;
      default:
        return 0;
      }
    }

    /**
   * 计算手牌总分（回合结束时结算）
   * @param {Tile[]} handTiles - 手牌
   * @returns {number} 手牌总分
   */
    static calculateHandScore(handTiles) {
      return handTiles.reduce((sum, tile) => sum + this.calculateDiscardScore(tile), 0);
    }

    /**
   * 获取番型名称
   * @param {string} fanType - 番型枚举值
   * @returns {string} 番型中文名称
   */
    static getFanTypeName(fanType) {
      const names = {
        [FAN_TYPE.PING_HU]: '平胡',
        [FAN_TYPE.QI_DUI]: '七对',
        [FAN_TYPE.DUI_DUI_HU]: '对对胡',
        [FAN_TYPE.QING_YI_SE]: '清一色',
        [FAN_TYPE.HUN_YI_SE]: '混一色',
        [FAN_TYPE.ZI_YI_SE]: '字一色',
        [FAN_TYPE.MEN_QING]: '门清',
        [FAN_TYPE.GANG_SHANG_HUA]: '杠上花',
        [FAN_TYPE.XIAO_SI_XI]: '小四喜',
        [FAN_TYPE.DA_SI_XI]: '大四喜',
        [FAN_TYPE.QING_LONG]: '清龙',
        [FAN_TYPE.HAI_DI_LAO]: '海底捞',
        [FAN_TYPE.QUAN_QIUREN]: '全求人'
      };
      return names[fanType] || fanType;
    }

    /**
   * 获取关卡评价
   * @param {number} score - 获得的分数
   * @param {number} targetScore - 目标分数
   * @returns {Object} { stars: number, rating: string }
   */
    static getLevelRating(score, targetScore) {
      const ratio = score / targetScore;

      if (ratio >= 2.0) {
        return { stars: 3, rating: '完美' };
      } else if (ratio >= 1.5) {
        return { stars: 3, rating: '优秀' };
      } else if (ratio >= 1.2) {
        return { stars: 2, rating: '良好' };
      } else if (ratio >= 1.0) {
        return { stars: 1, rating: '通过' };
      }
      return { stars: 0, rating: '未通过' };
    }

    /**
   * 计算连击加成
   * @param {number} comboCount - 连续成功操作次数
   * @returns {number} 加成倍数
   */
    static getComboMultiplier(comboCount) {
      if (comboCount <= 1) return 1;
      if (comboCount <= 3) return 1.1;
      if (comboCount <= 5) return 1.2;
      return 1.3;
    }

    /**
   * 生成分数变化动画数据
   * @param {number} oldScore - 旧分数
   * @param {number} newScore - 新分数
   * @param {string} reason - 得分原因
   * @returns {Object} 动画数据
   */
    static createScoreChangeData(oldScore, newScore, reason) {
      const delta = newScore - oldScore;
      return {
        from: oldScore,
        to: newScore,
        delta,
        isPositive: delta > 0,
        reason,
        timestamp: Date.now()
      };
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ScoreCalculator };
  }
  global.ScoreCalculator = ScoreCalculator;

})(typeof window !== 'undefined' ? window : global);
