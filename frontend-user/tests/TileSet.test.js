/**
 * TileSet牌组工厂类测试
 */
const { TileSet } = require('../src/core/TileSet.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, WIND_TYPES } = require('../src/core/constants.js');

describe('TileSet', () => {
  describe('createFullSet', () => {
    test('应创建136张牌', () => {
      const tiles = TileSet.createFullSet();
      expect(tiles.length).toBe(136);
    });

    test('应包含正确数量的数字牌', () => {
      const tiles = TileSet.createFullSet();
      // 万筒条各36张 (9种 × 4张)
      const wanTiles = tiles.filter(t => t.suit === SUIT_TYPES.WAN);
      const tongTiles = tiles.filter(t => t.suit === SUIT_TYPES.TONG);
      const tiaoTiles = tiles.filter(t => t.suit === SUIT_TYPES.TIAO);

      expect(wanTiles.length).toBe(36);
      expect(tongTiles.length).toBe(36);
      expect(tiaoTiles.length).toBe(36);
    });

    test('应包含正确数量的风牌', () => {
      const tiles = TileSet.createFullSet();
      // 风牌28张 (7种 × 4张)
      const fengTiles = tiles.filter(t => t.suit === SUIT_TYPES.FENG);
      expect(fengTiles.length).toBe(28);
    });

    test('每种牌应有4张', () => {
      const tiles = TileSet.createFullSet();
      const counts = TileSet.countTiles(tiles);

      // 检查万子1-9
      for (let i = 1; i <= 9; i++) {
        expect(counts.get(`wan_${i}`)).toBe(4);
      }

      // 检查风牌
      expect(counts.get('feng_dong')).toBe(4);
      expect(counts.get('feng_zhong')).toBe(4);
    });
  });

  describe('shuffle', () => {
    test('洗牌后数量不变', () => {
      const tiles = TileSet.createFullSet();
      const shuffled = TileSet.shuffle(tiles);
      expect(shuffled.length).toBe(tiles.length);
    });

    test('洗牌不应修改原数组', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.WAN, 3)
      ];
      const originalFirst = tiles[0];
      TileSet.shuffle(tiles);
      expect(tiles[0]).toBe(originalFirst);
    });

    test('洗牌后应包含相同的牌', () => {
      const tiles = TileSet.createFullSet();
      const shuffled = TileSet.shuffle(tiles);

      const originalCounts = TileSet.countTiles(tiles);
      const shuffledCounts = TileSet.countTiles(shuffled);

      originalCounts.forEach((count, key) => {
        expect(shuffledCounts.get(key)).toBe(count);
      });
    });
  });

  describe('sortTiles', () => {
    test('应按花色和数值排序', () => {
      const tiles = [
        new Tile(SUIT_TYPES.TONG, 5),
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.TIAO, 9),
        new Tile(SUIT_TYPES.WAN, 9),
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG)
      ];

      const sorted = TileSet.sortTiles(tiles);

      expect(sorted[0].suit).toBe(SUIT_TYPES.WAN);
      expect(sorted[0].value).toBe(1);
      expect(sorted[1].suit).toBe(SUIT_TYPES.WAN);
      expect(sorted[1].value).toBe(9);
      expect(sorted[2].suit).toBe(SUIT_TYPES.TONG);
      expect(sorted[3].suit).toBe(SUIT_TYPES.TIAO);
      expect(sorted[4].suit).toBe(SUIT_TYPES.FENG);
    });

    test('排序不应修改原数组', () => {
      const tiles = [
        new Tile(SUIT_TYPES.TONG, 5),
        new Tile(SUIT_TYPES.WAN, 1)
      ];
      const originalFirst = tiles[0];
      TileSet.sortTiles(tiles);
      expect(tiles[0]).toBe(originalFirst);
    });
  });

  describe('countTiles', () => {
    test('应正确统计牌的数量', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.TONG, 5)
      ];

      const counts = TileSet.countTiles(tiles);

      expect(counts.get('wan_1')).toBe(2);
      expect(counts.get('wan_2')).toBe(1);
      expect(counts.get('tong_5')).toBe(1);
      expect(counts.get('tiao_1')).toBeUndefined();
    });

    test('空数组应返回空Map', () => {
      const counts = TileSet.countTiles([]);
      expect(counts.size).toBe(0);
    });
  });

  describe('findTiles', () => {
    test('应找到匹配的牌', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.TONG, 1)
      ];

      const found = TileSet.findTiles(tiles, SUIT_TYPES.WAN, 1);
      expect(found.length).toBe(2);
      found.forEach(t => {
        expect(t.suit).toBe(SUIT_TYPES.WAN);
        expect(t.value).toBe(1);
      });
    });

    test('找不到时应返回空数组', () => {
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const found = TileSet.findTiles(tiles, SUIT_TYPES.TONG, 5);
      expect(found.length).toBe(0);
    });
  });

  describe('getTilesBySuit', () => {
    test('应返回指定花色的所有牌', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 5),
        new Tile(SUIT_TYPES.TONG, 3),
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG)
      ];

      const wanTiles = TileSet.getTilesBySuit(tiles, SUIT_TYPES.WAN);
      expect(wanTiles.length).toBe(2);
      wanTiles.forEach(t => expect(t.suit).toBe(SUIT_TYPES.WAN));
    });

    test('没有该花色时应返回空数组', () => {
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const tiaoTiles = TileSet.getTilesBySuit(tiles, SUIT_TYPES.TIAO);
      expect(tiaoTiles.length).toBe(0);
    });
  });

  describe('removeTile', () => {
    test('应移除指定的牌', () => {
      const tile1 = new Tile(SUIT_TYPES.WAN, 1, 'id1');
      const tile2 = new Tile(SUIT_TYPES.WAN, 1, 'id2');
      const tiles = [tile1, tile2];

      const result = TileSet.removeTile(tiles, tile1);
      expect(result.length).toBe(1);
      expect(result[0].id).toBe('id2');
    });

    test('移除不存在的牌应返回原数组', () => {
      const tiles = [new Tile(SUIT_TYPES.WAN, 1, 'id1')];
      const otherTile = new Tile(SUIT_TYPES.WAN, 1, 'id2');

      const result = TileSet.removeTile(tiles, otherTile);
      expect(result.length).toBe(1);
    });

    test('不应修改原数组', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 1);
      const tiles = [tile];
      TileSet.removeTile(tiles, tile);
      expect(tiles.length).toBe(1);
    });
  });

  describe('removeOneTile', () => {
    test('应移除一张匹配的牌', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2)
      ];

      const result = TileSet.removeOneTile(tiles, SUIT_TYPES.WAN, 1);
      expect(result.length).toBe(2);

      const counts = TileSet.countTiles(result);
      expect(counts.get('wan_1')).toBe(1);
    });

    test('找不到时应返回原数组', () => {
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const result = TileSet.removeOneTile(tiles, SUIT_TYPES.TONG, 5);
      expect(result.length).toBe(1);
    });
  });

  describe('cloneTiles', () => {
    test('应克隆所有牌', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.TONG, 5)
      ];
      tiles[0].isSelected = true;

      const cloned = TileSet.cloneTiles(tiles);

      expect(cloned.length).toBe(2);
      expect(cloned[0].suit).toBe(SUIT_TYPES.WAN);
      expect(cloned[0].isSelected).toBe(true);
    });

    test('修改克隆不应影响原数组', () => {
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const cloned = TileSet.cloneTiles(tiles);

      cloned[0].isSelected = true;
      expect(tiles[0].isSelected).toBe(false);
    });
  });

  describe('calculateTotalScore', () => {
    test('应正确计算总分', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 9),
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG)
      ];

      // 1 + 9 + 10 = 20
      expect(TileSet.calculateTotalScore(tiles)).toBe(20);
    });

    test('空数组应返回0', () => {
      expect(TileSet.calculateTotalScore([])).toBe(0);
    });
  });

  describe('toAnalysisFormat', () => {
    test('应转换为正确的分析格式', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG)
      ];

      const result = TileSet.toAnalysisFormat(tiles);

      expect(result[SUIT_TYPES.WAN][1]).toBe(2);
      expect(result[SUIT_TYPES.WAN][2]).toBe(1);
      expect(result[SUIT_TYPES.FENG][WIND_TYPES.DONG]).toBe(1);
      expect(result[SUIT_TYPES.TONG]).toEqual({});
    });

    test('空数组应返回空结构', () => {
      const result = TileSet.toAnalysisFormat([]);

      expect(result[SUIT_TYPES.WAN]).toEqual({});
      expect(result[SUIT_TYPES.TONG]).toEqual({});
      expect(result[SUIT_TYPES.TIAO]).toEqual({});
      expect(result[SUIT_TYPES.FENG]).toEqual({});
    });
  });
});
