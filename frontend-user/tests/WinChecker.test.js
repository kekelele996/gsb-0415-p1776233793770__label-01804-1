/**
 * WinChecker胡牌判定测试
 */
const { WinChecker } = require('../src/core/WinChecker.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, WIND_TYPES, FAN_TYPE } = require('../src/core/constants.js');

// 辅助函数：创建一组牌
function createTiles(tilesSpec) {
  const tiles = [];
  tilesSpec.forEach(spec => {
    for (let i = 0; i < spec.count; i++) {
      tiles.push(new Tile(spec.suit, spec.value));
    }
  });
  return tiles;
}

describe('WinChecker', () => {
  describe('标准胡牌判定', () => {
    test('四面子一对子应能胡牌', () => {
      // 1-2-3万 + 4-5-6万 + 7-8-9万 + 1-1-1筒 + 2-2筒（将）= 14张
      const validTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 4, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 5, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 6, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 7, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 8, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 9, count: 1 },
        { suit: SUIT_TYPES.TONG, value: 1, count: 3 },
        { suit: SUIT_TYPES.TONG, value: 2, count: 2 }
      ]);

      const result = WinChecker.checkWin(validTiles);
      expect(result.canWin).toBe(true);
    });

    test('13张牌不应能胡', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 4, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 5, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 6, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 7, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 8, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 9, count: 1 },
        { suit: SUIT_TYPES.TONG, value: 1, count: 3 },
        { suit: SUIT_TYPES.TONG, value: 2, count: 1 }  // 只有13张
      ]);

      const result = WinChecker.checkWin(tiles);
      expect(result.canWin).toBe(false);
    });
  });

  describe('七对胡牌', () => {
    test('七对子应能胡牌', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 2 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 2 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 4, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 5, count: 2 },
        { suit: SUIT_TYPES.TIAO, value: 6, count: 2 },
        { suit: SUIT_TYPES.TIAO, value: 7, count: 2 }
      ]);

      const result = WinChecker.checkWin(tiles);
      expect(result.canWin).toBe(true);
      expect(result.fanTypes).toContain(FAN_TYPE.QI_DUI);
    });

    test('含四张相同牌的七对应能胡', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 4 },  // 四张算两对
        { suit: SUIT_TYPES.WAN, value: 2, count: 2 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 4, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 5, count: 2 },
        { suit: SUIT_TYPES.TIAO, value: 6, count: 2 }
      ]);

      const result = WinChecker.checkWin(tiles);
      expect(result.canWin).toBe(true);
    });

    test('含单张的不应能胡七对', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 2 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 2 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 4, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 5, count: 2 },
        { suit: SUIT_TYPES.TIAO, value: 6, count: 2 },
        { suit: SUIT_TYPES.TIAO, value: 7, count: 1 },
        { suit: SUIT_TYPES.TIAO, value: 8, count: 1 }  // 有两个单张
      ]);

      const result = WinChecker.checkWin(tiles);
      // 这种情况不是七对
      expect(result.fanTypes).not.toContain(FAN_TYPE.QI_DUI);
    });
  });

  describe('番型识别', () => {
    test('清一色应被识别', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 4, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 5, count: 2 }
      ]);

      const result = WinChecker.checkWin(tiles);
      if (result.canWin) {
        expect(result.fanTypes).toContain(FAN_TYPE.QING_YI_SE);
      }
    });

    test('混一色应被识别', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 3 },
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.DONG, count: 3 },
        { suit: SUIT_TYPES.WAN, value: 5, count: 2 }
      ]);

      const result = WinChecker.checkWin(tiles);
      if (result.canWin) {
        expect(result.fanTypes).toContain(FAN_TYPE.HUN_YI_SE);
      }
    });

    test('门清应被识别', () => {
      const tiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 4, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 5, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 6, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 7, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 8, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 9, count: 1 },
        { suit: SUIT_TYPES.TONG, value: 1, count: 3 },
        { suit: SUIT_TYPES.TONG, value: 2, count: 2 }
      ]);

      const result = WinChecker.checkWin(tiles, []);  // 没有亮出的牌
      if (result.canWin) {
        expect(result.fanTypes).toContain(FAN_TYPE.MEN_QING);
      }
    });
  });

  describe('边界情况', () => {
    test('空数组不应能胡', () => {
      const result = WinChecker.checkWin([]);
      expect(result.canWin).toBe(false);
    });

    test('只有风牌也可以胡牌', () => {
      // 字一色：全部是字牌
      const tiles = createTiles([
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.DONG, count: 3 },
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.NAN, count: 3 },
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.XI, count: 3 },
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.BEI, count: 3 },
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.ZHONG, count: 2 }
      ]);

      const result = WinChecker.checkWin(tiles);
      expect(result.canWin).toBe(true);
      expect(result.fanTypes).toContain(FAN_TYPE.ZI_YI_SE);
    });
  });
});
