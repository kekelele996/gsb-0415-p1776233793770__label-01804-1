/**
 * ActionChecker 操作判定器测试
 */
const { ActionChecker } = require('../src/core/ActionChecker.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, WIND_TYPES, ACTION_TYPE, MELD_TYPE } = require('../src/core/constants.js');

/**
 * 辅助函数：创建一组牌
 */
function createTiles(tilesSpec) {
  const tiles = [];
  tilesSpec.forEach(spec => {
    for (let i = 0; i < spec.count; i++) {
      tiles.push(new Tile(spec.suit, spec.value));
    }
  });
  return tiles;
}

describe('ActionChecker', () => {
  describe('getChiCombinations - 吃牌判定', () => {
    test('应检测到可吃的顺子组合（目标牌最小）', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 },
        { suit: SUIT_TYPES.TONG, value: 5, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(1);
      expect(combinations[0].values).toEqual([1, 2, 3]);
    });

    test('应检测到可吃的顺子组合（目标牌居中）', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 4, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 6, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(1);
      expect(combinations[0].values).toEqual([4, 5, 6]);
    });

    test('应检测到可吃的顺子组合（目标牌最大）', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 7, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 8, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 9);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(1);
      expect(combinations[0].values).toEqual([7, 8, 9]);
    });

    test('应检测到多个可吃组合', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 4, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 6, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 7, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(3); // 3-4-5, 4-5-6, 5-6-7
    });

    test('风牌不能吃', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.NAN, count: 1 },
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.XI, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(0);
    });

    test('不同花色不能吃', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.TONG, value: 2, count: 1 },
        { suit: SUIT_TYPES.TIAO, value: 3, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(0);
    });

    test('手牌不足时不能吃', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      const combinations = ActionChecker.getChiCombinations(handTiles, targetTile);

      expect(combinations.length).toBe(0);
    });
  });

  describe('canPeng - 碰牌判定', () => {
    test('有两张相同牌时可以碰', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 2 },
        { suit: SUIT_TYPES.TONG, value: 3, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      expect(ActionChecker.canPeng(handTiles, targetTile)).toBe(true);
    });

    test('有三张相同牌时也可以碰', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 3 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      expect(ActionChecker.canPeng(handTiles, targetTile)).toBe(true);
    });

    test('只有一张相同牌时不能碰', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 6, count: 2 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      expect(ActionChecker.canPeng(handTiles, targetTile)).toBe(false);
    });

    test('风牌也可以碰', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.DONG, count: 2 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);

      expect(ActionChecker.canPeng(handTiles, targetTile)).toBe(true);
    });
  });

  describe('getPengTiles - 获取碰牌', () => {
    test('应返回两张用于碰牌的手牌', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 3 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      const pengTiles = ActionChecker.getPengTiles(handTiles, targetTile);

      expect(pengTiles.length).toBe(2);
      pengTiles.forEach(t => {
        expect(t.suit).toBe(SUIT_TYPES.WAN);
        expect(t.value).toBe(5);
      });
    });
  });

  describe('canGang - 杠牌判定', () => {
    test('有三张相同牌时可以明杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 3 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      expect(ActionChecker.canGang(handTiles, targetTile)).toBe(true);
    });

    test('只有两张相同牌时不能杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 2 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      expect(ActionChecker.canGang(handTiles, targetTile)).toBe(false);
    });

    test('风牌也可以杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.FENG, value: WIND_TYPES.ZHONG, count: 3 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.ZHONG);

      expect(ActionChecker.canGang(handTiles, targetTile)).toBe(true);
    });
  });

  describe('getGangTiles - 获取杠牌', () => {
    test('应返回三张用于杠牌的手牌', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 4 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 5);

      const gangTiles = ActionChecker.getGangTiles(handTiles, targetTile);

      expect(gangTiles.length).toBe(3);
    });
  });

  describe('getAnGangCombinations - 暗杠判定', () => {
    test('手牌中有四张相同牌时可以暗杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 4 },
        { suit: SUIT_TYPES.TONG, value: 3, count: 2 }
      ]);

      const combinations = ActionChecker.getAnGangCombinations(handTiles);

      expect(combinations.length).toBe(1);
      expect(combinations[0].isAnGang).toBe(true);
      expect(combinations[0].value).toBe(5);
    });

    test('手牌中有多组四张相同牌时应返回多个暗杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 4 },
        { suit: SUIT_TYPES.TONG, value: 3, count: 4 }
      ]);

      const combinations = ActionChecker.getAnGangCombinations(handTiles);

      expect(combinations.length).toBe(2);
    });

    test('没有四张相同牌时不能暗杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 3 },
        { suit: SUIT_TYPES.TONG, value: 3, count: 3 }
      ]);

      const combinations = ActionChecker.getAnGangCombinations(handTiles);

      expect(combinations.length).toBe(0);
    });
  });

  describe('canAddGang - 加杠判定', () => {
    test('已碰的牌摸到第四张时可以加杠', () => {
      const melds = [{
        type: MELD_TYPE.KEZI,
        tiles: createTiles([{ suit: SUIT_TYPES.WAN, value: 5, count: 3 }])
      }];
      const drawnTile = new Tile(SUIT_TYPES.WAN, 5);

      const result = ActionChecker.canAddGang(melds, drawnTile);

      expect(result).not.toBeNull();
      expect(result.type).toBe(MELD_TYPE.KEZI);
    });

    test('摸到的牌与已碰的牌不同时不能加杠', () => {
      const melds = [{
        type: MELD_TYPE.KEZI,
        tiles: createTiles([{ suit: SUIT_TYPES.WAN, value: 5, count: 3 }])
      }];
      const drawnTile = new Tile(SUIT_TYPES.WAN, 6);

      const result = ActionChecker.canAddGang(melds, drawnTile);

      expect(result).toBeNull();
    });

    test('没有碰牌时不能加杠', () => {
      const melds = [];
      const drawnTile = new Tile(SUIT_TYPES.WAN, 5);

      const result = ActionChecker.canAddGang(melds, drawnTile);

      expect(result).toBeNull();
    });
  });

  describe('validateChi - 吃牌验证', () => {
    test('有效的吃牌组合应通过验证', () => {
      const selectedTiles = [
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.WAN, 3)
      ];
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      expect(ActionChecker.validateChi(selectedTiles, targetTile)).toBe(true);
    });

    test('选中牌数量不是2时应失败', () => {
      const selectedTiles = [new Tile(SUIT_TYPES.WAN, 2)];
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      expect(ActionChecker.validateChi(selectedTiles, targetTile)).toBe(false);
    });

    test('风牌吃牌应失败', () => {
      const selectedTiles = [
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.NAN),
        new Tile(SUIT_TYPES.FENG, WIND_TYPES.XI)
      ];
      const targetTile = new Tile(SUIT_TYPES.FENG, WIND_TYPES.DONG);

      expect(ActionChecker.validateChi(selectedTiles, targetTile)).toBe(false);
    });

    test('不同花色吃牌应失败', () => {
      const selectedTiles = [
        new Tile(SUIT_TYPES.TONG, 2),
        new Tile(SUIT_TYPES.WAN, 3)
      ];
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      expect(ActionChecker.validateChi(selectedTiles, targetTile)).toBe(false);
    });

    test('不能组成顺子时应失败', () => {
      const selectedTiles = [
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.WAN, 5)
      ];
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);

      expect(ActionChecker.validateChi(selectedTiles, targetTile)).toBe(false);
    });
  });

  describe('getActionPriority - 操作优先级', () => {
    test('胡牌优先级最高', () => {
      expect(ActionChecker.getActionPriority(ACTION_TYPE.HU)).toBe(4);
    });

    test('杠牌优先级次之', () => {
      expect(ActionChecker.getActionPriority(ACTION_TYPE.GANG)).toBe(3);
    });

    test('碰牌优先级第三', () => {
      expect(ActionChecker.getActionPriority(ACTION_TYPE.PENG)).toBe(2);
    });

    test('吃牌优先级第四', () => {
      expect(ActionChecker.getActionPriority(ACTION_TYPE.CHI)).toBe(1);
    });

    test('过牌优先级最低', () => {
      expect(ActionChecker.getActionPriority(ACTION_TYPE.PASS)).toBe(0);
    });

    test('未知操作返回0', () => {
      expect(ActionChecker.getActionPriority('unknown')).toBe(0);
    });

    test('优先级顺序正确', () => {
      const hu = ActionChecker.getActionPriority(ACTION_TYPE.HU);
      const gang = ActionChecker.getActionPriority(ACTION_TYPE.GANG);
      const peng = ActionChecker.getActionPriority(ACTION_TYPE.PENG);
      const chi = ActionChecker.getActionPriority(ACTION_TYPE.CHI);
      const pass = ActionChecker.getActionPriority(ACTION_TYPE.PASS);

      expect(hu).toBeGreaterThan(gang);
      expect(gang).toBeGreaterThan(peng);
      expect(peng).toBeGreaterThan(chi);
      expect(chi).toBeGreaterThan(pass);
    });
  });

  describe('getAvailableActions - 综合操作判定', () => {
    test('应返回所有可用操作', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 1, count: 2 },
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);
      const gameState = { chiCount: 0, isPlayerTurn: false, melds: [] };

      const actions = ActionChecker.getAvailableActions(handTiles, targetTile, gameState);

      expect(actions.peng).toBe(true);
      expect(actions.gang).toBe(false);
      expect(actions.chi.length).toBeGreaterThan(0);
    });

    test('吃牌次数用完后不能吃', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 2, count: 1 },
        { suit: SUIT_TYPES.WAN, value: 3, count: 1 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.WAN, 1);
      const gameState = { chiCount: 2, isPlayerTurn: false, melds: [] };

      const actions = ActionChecker.getAvailableActions(handTiles, targetTile, gameState);

      expect(actions.chi.length).toBe(0);
    });

    test('目标牌为null时应返回空操作', () => {
      const handTiles = createTiles([{ suit: SUIT_TYPES.WAN, value: 1, count: 3 }]);
      const gameState = { chiCount: 0, isPlayerTurn: false, melds: [] };

      const actions = ActionChecker.getAvailableActions(handTiles, null, gameState);

      expect(actions.chi.length).toBe(0);
      expect(actions.peng).toBe(false);
      expect(actions.gang).toBe(false);
      expect(actions.hu).toBe(false);
    });

    test('玩家回合时应检测暗杠', () => {
      const handTiles = createTiles([
        { suit: SUIT_TYPES.WAN, value: 5, count: 4 },
        { suit: SUIT_TYPES.TONG, value: 3, count: 2 }
      ]);
      const targetTile = new Tile(SUIT_TYPES.TONG, 3);
      const gameState = { chiCount: 0, isPlayerTurn: true, melds: [] };

      const actions = ActionChecker.getAvailableActions(handTiles, targetTile, gameState);

      expect(actions.anGang.length).toBe(1);
    });
  });
});
