/**
 * Tile类单元测试
 */
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, WIND_TYPES, SCORE_CONFIG } = require('../src/core/constants.js');

describe('Tile Class', () => {
  describe('构造函数', () => {
    test('应该正确创建数字牌', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 5);
      expect(tile.suit).toBe(SUIT_TYPES.WAN);
      expect(tile.value).toBe(5);
      expect(tile.id).toBeDefined();
    });

    test('应该正确创建风牌', () => {
      const tile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);
      expect(tile.suit).toBe(SUIT_TYPES.FENG);
      expect(tile.value).toBe(WIND_TYPES.DONG);
    });

    test('应该使用自定义ID', () => {
      const customId = 'custom_id_123';
      const tile = new Tile(SUIT_TYPES.WAN, 1, customId);
      expect(tile.id).toBe(customId);
    });
  });

  describe('getScore', () => {
    test('数字牌应返回牌面值作为分数', () => {
      for (let value = 1; value <= 9; value++) {
        const tile = new Tile(SUIT_TYPES.WAN, value);
        expect(tile.getScore()).toBe(value);
      }
    });

    test('风牌应返回固定分数10', () => {
      const tile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);
      expect(tile.getScore()).toBe(SCORE_CONFIG.WIND_TILE_SCORE);
    });
  });

  describe('isWindTile / isNumberTile', () => {
    test('万字牌应为数字牌', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 5);
      expect(tile.isNumberTile()).toBe(true);
      expect(tile.isWindTile()).toBe(false);
    });

    test('风牌应为字牌', () => {
      const tile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.ZHONG);
      expect(tile.isWindTile()).toBe(true);
      expect(tile.isNumberTile()).toBe(false);
    });
  });

  describe('equals', () => {
    test('相同花色和值的牌应相等', () => {
      const tile1 = new Tile(SUIT_TYPES.WAN, 5);
      const tile2 = new Tile(SUIT_TYPES.WAN, 5);
      expect(tile1.equals(tile2)).toBe(true);
    });

    test('不同花色的牌不应相等', () => {
      const tile1 = new Tile(SUIT_TYPES.WAN, 5);
      const tile2 = new Tile(SUIT_TYPES.TONG, 5);
      expect(tile1.equals(tile2)).toBe(false);
    });

    test('不同值的牌不应相等', () => {
      const tile1 = new Tile(SUIT_TYPES.WAN, 5);
      const tile2 = new Tile(SUIT_TYPES.WAN, 6);
      expect(tile1.equals(tile2)).toBe(false);
    });

    test('与null比较应返回false', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 5);
      expect(tile.equals(null)).toBe(false);
    });
  });

  describe('isSame', () => {
    test('相同ID的牌应是同一张', () => {
      const tile1 = new Tile(SUIT_TYPES.WAN, 5, 'same_id');
      const tile2 = new Tile(SUIT_TYPES.WAN, 5, 'same_id');
      expect(tile1.isSame(tile2)).toBe(true);
    });

    test('不同ID的牌不是同一张', () => {
      const tile1 = new Tile(SUIT_TYPES.WAN, 5);
      const tile2 = new Tile(SUIT_TYPES.WAN, 5);
      expect(tile1.isSame(tile2)).toBe(false);
    });
  });

  describe('getSortKey', () => {
    test('万字牌排序键应最小', () => {
      const wan = new Tile(SUIT_TYPES.WAN, 1);
      const tong = new Tile(SUIT_TYPES.TONG, 1);
      expect(wan.getSortKey()).toBeLessThan(tong.getSortKey());
    });

    test('同花色牌应按数值排序', () => {
      const tile5 = new Tile(SUIT_TYPES.WAN, 5);
      const tile9 = new Tile(SUIT_TYPES.WAN, 9);
      expect(tile5.getSortKey()).toBeLessThan(tile9.getSortKey());
    });

    test('风牌排序键应最大', () => {
      const tiao = new Tile(SUIT_TYPES.TIAO, 9);
      const feng = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);
      expect(tiao.getSortKey()).toBeLessThan(feng.getSortKey());
    });
  });

  describe('getDisplayName', () => {
    test('数字牌应显示正确名称', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 5);
      expect(tile.getDisplayName()).toBe('5万');
    });

    test('风牌应显示正确名称', () => {
      const tile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.ZHONG);
      expect(tile.getDisplayName()).toBe('中');
    });
  });

  describe('clone', () => {
    test('克隆的牌应有相同的属性', () => {
      const original = new Tile(SUIT_TYPES.WAN, 5);
      original.isSelected = true;
      const cloned = original.clone();

      expect(cloned.suit).toBe(original.suit);
      expect(cloned.value).toBe(original.value);
      expect(cloned.isSelected).toBe(original.isSelected);
    });
  });

  describe('序列化', () => {
    test('toJSON和fromJSON应正确工作', () => {
      const original = new Tile(SUIT_TYPES.WAN, 5, 'test_id');
      original.isSelected = true;

      const json = original.toJSON();
      const restored = Tile.fromJSON(json);

      expect(restored.suit).toBe(original.suit);
      expect(restored.value).toBe(original.value);
      expect(restored.id).toBe(original.id);
      expect(restored.isSelected).toBe(original.isSelected);
    });
  });
});
