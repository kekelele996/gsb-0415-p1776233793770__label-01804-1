/**
 * 测试牌选择问题的修复
 * 验证排序后选择状态的一致性
 */

const { PlayerController } = require('../src/game/PlayerController.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES } = require('../src/core/constants.js');

describe('Tile Selection Fix', () => {
  let playerController;
  let testTiles;

  beforeEach(() => {
    playerController = new PlayerController();
    testTiles = [
      new Tile(SUIT_TYPES.WAN, 5),
      new Tile(SUIT_TYPES.WAN, 2),
      new Tile(SUIT_TYPES.WAN, 8),
      new Tile(SUIT_TYPES.WAN, 1),
      new Tile(SUIT_TYPES.TONG, 3),
      new Tile(SUIT_TYPES.TONG, 7),
      new Tile(SUIT_TYPES.TIAO, 4),
      new Tile(SUIT_TYPES.TIAO, 9)
    ];
    playerController.setInitialHand(testTiles);
  });

  describe('排序后选择状态保持', () => {
    it('选中牌后排序应保持选择状态', () => {
      // 选中几张牌
      const tile1 = playerController.handTiles[0]; // 应该是万1（排序后）
      const tile2 = playerController.handTiles[2]; // 应该是万5（排序后）

      playerController.selectTile(tile1);
      playerController.selectTile(tile2);

      expect(playerController.selectedTiles).toHaveLength(2);
      expect(tile1.isSelected).toBe(true);
      expect(tile2.isSelected).toBe(true);

      // 再次排序（模拟摸牌后的排序）
      playerController.sortHand();

      // 选择状态应该保持
      expect(playerController.selectedTiles).toHaveLength(2);

      // 检查选中的牌仍然是正确的
      const selectedIds = playerController.selectedTiles.map(t => t.id);
      expect(selectedIds).toContain(tile1.id);
      expect(selectedIds).toContain(tile2.id);

      // 检查手牌中对应的牌确实被选中
      playerController.handTiles.forEach(tile => {
        if (selectedIds.includes(tile.id)) {
          expect(tile.isSelected).toBe(true);
        } else {
          expect(tile.isSelected).toBe(false);
        }
      });
    });

    it('摸牌后选择状态应保持一致', () => {
      // 选中一张牌
      const selectedTile = playerController.handTiles[1];
      playerController.selectTile(selectedTile);

      expect(selectedTile.isSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(1);

      // 摸一张新牌（这会触发排序）
      const newTile = new Tile(SUIT_TYPES.WAN, 6);
      playerController.addDrawnTile(newTile);

      // 选择状态应该保持
      expect(playerController.selectedTiles).toHaveLength(1);

      // 找到原来选中的牌（可能位置已变）
      const stillSelectedTile = playerController.handTiles.find(t => t.id === selectedTile.id);
      expect(stillSelectedTile).toBeDefined();
      expect(stillSelectedTile.isSelected).toBe(true);

      // 新摸的牌不应该被选中
      expect(newTile.isSelected).toBe(false);

      // 其他牌也不应该被选中
      playerController.handTiles.forEach(tile => {
        if (tile.id !== selectedTile.id) {
          expect(tile.isSelected).toBe(false);
        }
      });
    });

    it('多次摸牌排序后选择状态应保持正确', () => {
      // 选中两张牌
      const tile1 = playerController.handTiles[0];
      const tile2 = playerController.handTiles[3];

      playerController.selectTile(tile1);
      playerController.selectTile(tile2);

      const originalSelectedIds = [tile1.id, tile2.id];

      // 连续摸几张牌
      const newTiles = [
        new Tile(SUIT_TYPES.WAN, 3),
        new Tile(SUIT_TYPES.TONG, 1),
        new Tile(SUIT_TYPES.TIAO, 6)
      ];

      newTiles.forEach(tile => {
        playerController.addDrawnTile(tile);

        // 每次摸牌后检查选择状态
        expect(playerController.selectedTiles).toHaveLength(2);

        const currentSelectedIds = playerController.selectedTiles.map(t => t.id);
        expect(currentSelectedIds.sort()).toEqual(originalSelectedIds.sort());

        // 新摸的牌不应该被选中
        expect(tile.isSelected).toBe(false);
      });

      // 最终检查：只有原来选中的牌被选中
      playerController.handTiles.forEach(tile => {
        if (originalSelectedIds.includes(tile.id)) {
          expect(tile.isSelected).toBe(true);
        } else {
          expect(tile.isSelected).toBe(false);
        }
      });
    });

    it('ensureNoAutoSelection应该正确同步选择状态', () => {
      // 选中一张牌
      const selectedTile = playerController.handTiles[0];
      playerController.selectTile(selectedTile);

      // 模拟排序导致的不一致状态（手动破坏一致性）
      playerController.handTiles[2].isSelected = true; // 意外选中

      // ensureNoAutoSelection应该修复这个问题
      const hasAutoSelected = playerController.ensureNoAutoSelection();

      expect(hasAutoSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(1);
      expect(playerController.selectedTiles[0].id).toBe(selectedTile.id);

      // 只有原来选中的牌应该保持选中
      playerController.handTiles.forEach(tile => {
        if (tile.id === selectedTile.id) {
          expect(tile.isSelected).toBe(true);
        } else {
          expect(tile.isSelected).toBe(false);
        }
      });
    });
  });

  describe('防止最右侧牌自动选中', () => {
    it('摸牌后最右侧的牌不应该自动被选中', () => {
      // 摸一张牌
      const newTile = new Tile(SUIT_TYPES.TIAO, 9);
      playerController.addDrawnTile(newTile);

      // 找到最右侧的牌（排序后的最后一张）
      const lastTile = playerController.handTiles[playerController.handTiles.length - 1];

      // 最右侧的牌不应该被自动选中
      expect(lastTile.isSelected).toBe(false);
      expect(playerController.selectedTiles).toHaveLength(0);

      // 所有牌都不应该被选中
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
    });

    it('连续摸牌后都不应该有自动选中', () => {
      const newTiles = [
        new Tile(SUIT_TYPES.WAN, 9),
        new Tile(SUIT_TYPES.TONG, 9),
        new Tile(SUIT_TYPES.TIAO, 1)
      ];

      newTiles.forEach(tile => {
        playerController.addDrawnTile(tile);

        // 每次摸牌后都不应该有自动选中
        expect(playerController.selectedTiles).toHaveLength(0);

        playerController.handTiles.forEach(handTile => {
          expect(handTile.isSelected).toBe(false);
        });
      });
    });
  });
});
