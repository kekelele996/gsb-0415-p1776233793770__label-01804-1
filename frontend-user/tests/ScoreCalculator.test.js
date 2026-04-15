/**
 * ScoreCalculator计分系统测试
 */
const { ScoreCalculator } = require('../src/core/ScoreCalculator.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, WIND_TYPES, FAN_TYPE, SCORE_CONFIG } = require('../src/core/constants.js');

describe('ScoreCalculator', () => {
  describe('出牌计分', () => {
    test('数字牌应返回牌面值', () => {
      for (let value = 1; value <= 9; value++) {
        const tile = new Tile(SUIT_TYPES.WAN, value);
        expect(ScoreCalculator.calculateDiscardScore(tile)).toBe(value);
      }
    });

    test('筒子牌应返回牌面值', () => {
      const tile = new Tile(SUIT_TYPES.TONG, 7);
      expect(ScoreCalculator.calculateDiscardScore(tile)).toBe(7);
    });

    test('条子牌应返回牌面值', () => {
      const tile = new Tile(SUIT_TYPES.TIAO, 3);
      expect(ScoreCalculator.calculateDiscardScore(tile)).toBe(3);
    });

    test('风牌应返回10分', () => {
      const tile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);
      expect(ScoreCalculator.calculateDiscardScore(tile)).toBe(SCORE_CONFIG.WIND_TILE_SCORE);
    });

    test('中发白应返回10分', () => {
      const zhong = new Tile(SUIT_TYPES.FENG, WIND_TYPES.ZHONG);
      const fa = new Tile(SUIT_TYPES.FENG, WIND_TYPES.FA);
      const bai = new Tile(SUIT_TYPES.FENG, WIND_TYPES.BAI);

      expect(ScoreCalculator.calculateDiscardScore(zhong)).toBe(SCORE_CONFIG.WIND_TILE_SCORE);
      expect(ScoreCalculator.calculateDiscardScore(fa)).toBe(SCORE_CONFIG.WIND_TILE_SCORE);
      expect(ScoreCalculator.calculateDiscardScore(bai)).toBe(SCORE_CONFIG.WIND_TILE_SCORE);
    });
  });

  describe('操作计分', () => {
    test('吃牌应返回10分', () => {
      expect(ScoreCalculator.calculateChiScore()).toBe(SCORE_CONFIG.CHI_SCORE);
    });

    test('碰牌应返回20分', () => {
      expect(ScoreCalculator.calculatePengScore()).toBe(SCORE_CONFIG.PENG_SCORE);
    });

    test('杠牌应返回50分', () => {
      expect(ScoreCalculator.calculateGangScore()).toBe(SCORE_CONFIG.GANG_SCORE);
    });
  });

  describe('胡牌计分', () => {
    test('平胡基础分100分', () => {
      const winResult = {
        fanTypes: [FAN_TYPE.PING_HU]
      };

      const score = ScoreCalculator.calculateHuScore(winResult);
      expect(score.baseScore).toBe(SCORE_CONFIG.HU_BASE_SCORE);
      expect(score.totalScore).toBe(SCORE_CONFIG.HU_BASE_SCORE);
    });

    test('清一色应有4倍加成', () => {
      const winResult = {
        fanTypes: [FAN_TYPE.QING_YI_SE]
      };

      const score = ScoreCalculator.calculateHuScore(winResult);
      expect(score.multiplier).toBe(SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.QING_YI_SE]);
      expect(score.totalScore).toBe(SCORE_CONFIG.HU_BASE_SCORE * SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.QING_YI_SE]);
    });

    test('门清清一色应有6倍加成', () => {
      const winResult = {
        fanTypes: [FAN_TYPE.QING_YI_SE, FAN_TYPE.MEN_QING]
      };

      const score = ScoreCalculator.calculateHuScore(winResult);
      // 4 * 1.5 = 6
      const expectedMultiplier = SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.QING_YI_SE] * SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.MEN_QING];
      expect(score.multiplier).toBe(expectedMultiplier);
      expect(score.totalScore).toBe(Math.floor(SCORE_CONFIG.HU_BASE_SCORE * expectedMultiplier));
    });

    test('七对应有2倍加成', () => {
      const winResult = {
        fanTypes: [FAN_TYPE.QI_DUI]
      };

      const score = ScoreCalculator.calculateHuScore(winResult);
      expect(score.multiplier).toBe(SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.QI_DUI]);
      expect(score.totalScore).toBe(SCORE_CONFIG.HU_BASE_SCORE * SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.QI_DUI]);
    });

    test('字一色应有5倍加成', () => {
      const winResult = {
        fanTypes: [FAN_TYPE.ZI_YI_SE]
      };

      const score = ScoreCalculator.calculateHuScore(winResult);
      expect(score.multiplier).toBe(SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.ZI_YI_SE]);
      expect(score.totalScore).toBe(SCORE_CONFIG.HU_BASE_SCORE * SCORE_CONFIG.FAN_MULTIPLIERS[FAN_TYPE.ZI_YI_SE]);
    });
  });

  describe('手牌结算', () => {
    test('应正确计算手牌总分', () => {
      const handTiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 5),
        new Tile(SUIT_TYPES.WAN, 9),
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG)
      ];

      // 1 + 5 + 9 + 10 = 25
      expect(ScoreCalculator.calculateHandScore(handTiles)).toBe(25);
    });

    test('空手牌应返回0分', () => {
      expect(ScoreCalculator.calculateHandScore([])).toBe(0);
    });
  });

  describe('关卡评价', () => {
    test('200%以上得分应获得完美评价', () => {
      const rating = ScoreCalculator.getLevelRating(200, 100);
      expect(rating.stars).toBe(3);
      expect(rating.rating).toBe('完美');
    });

    test('150%-200%得分应获得优秀评价', () => {
      const rating = ScoreCalculator.getLevelRating(150, 100);
      expect(rating.stars).toBe(3);
      expect(rating.rating).toBe('优秀');
    });

    test('120%-150%得分应获得良好评价', () => {
      const rating = ScoreCalculator.getLevelRating(120, 100);
      expect(rating.stars).toBe(2);
      expect(rating.rating).toBe('良好');
    });

    test('100%-120%得分应获得通过评价', () => {
      const rating = ScoreCalculator.getLevelRating(100, 100);
      expect(rating.stars).toBe(1);
      expect(rating.rating).toBe('通过');
    });

    test('低于100%得分应获得未通过评价', () => {
      const rating = ScoreCalculator.getLevelRating(80, 100);
      expect(rating.stars).toBe(0);
      expect(rating.rating).toBe('未通过');
    });
  });

  describe('番型名称', () => {
    test('应返回正确的番型中文名称', () => {
      expect(ScoreCalculator.getFanTypeName(FAN_TYPE.PING_HU)).toBe('平胡');
      expect(ScoreCalculator.getFanTypeName(FAN_TYPE.QING_YI_SE)).toBe('清一色');
      expect(ScoreCalculator.getFanTypeName(FAN_TYPE.QI_DUI)).toBe('七对');
      expect(ScoreCalculator.getFanTypeName(FAN_TYPE.MEN_QING)).toBe('门清');
    });

    test('未知番型应返回原值', () => {
      expect(ScoreCalculator.getFanTypeName('unknown')).toBe('unknown');
    });
  });
});
