/**
 * 测试牌选择功能
 */

const { PlayerController } = require('../src/game/PlayerController.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES } = require('../src/core/constants.js');

describe('Tile Selection', () => {
  let playerController;
  let testTiles;

  beforeEach(() => {
    playerController = new PlayerController();
    testTiles = [
      new Tile(SUIT_TYPES.WAN, 1),
      new Tile(SUIT_TYPES.WAN, 2),
      new Tile(SUIT_TYPES.WAN, 3),
      new Tile(SUIT_TYPES.WAN, 4),
      new Tile(SUIT_TYPES.WAN, 5),
      new Tile(SUIT_TYPES.TONG, 1),
      new Tile(SUIT_TYPES.TONG, 2),
      new Tile(SUIT_TYPES.TONG, 3)
    ];
    playerController.setInitialHand(testTiles);
  });

  describe('初始状态', () => {
    it('初始化后所有牌都不应被选中', () => {
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
      expect(playerController.selectedTiles).toHaveLength(0);
    });

    it('ensureNoAutoSelection应该清除意外的自动选择', () => {
      // 模拟意外的自动选择
      playerController.handTiles[playerController.handTiles.length - 1].isSelected = true;

      const hasAutoSelected = playerController.ensureNoAutoSelection();

      expect(hasAutoSelected).toBe(true);
      expect(playerController.handTiles[playerController.handTiles.length - 1].isSelected).toBe(false);
      expect(playerController.selectedTiles).toHaveLength(0);
    });
  });

  describe('手动选择', () => {
    it('点击牌应该切换选中状态', () => {
      const firstTile = playerController.handTiles[0];

      // 第一次点击应该选中
      const result1 = playerController.selectTile(firstTile);
      expect(result1).toBe(true);
      expect(firstTile.isSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(1);

      // 第二次点击应该取消选中
      const result2 = playerController.selectTile(firstTile);
      expect(result2).toBe(true);
      expect(firstTile.isSelected).toBe(false);
      expect(playerController.selectedTiles).toHaveLength(0);
    });

    it('可以同时选中多张牌', () => {
      const firstTile = playerController.handTiles[0];
      const lastTile = playerController.handTiles[playerController.handTiles.length - 1];

      playerController.selectTile(firstTile);
      playerController.selectTile(lastTile);

      expect(firstTile.isSelected).toBe(true);
      expect(lastTile.isSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(2);
    });

    it('clearSelection应该清除所有选择', () => {
      // 选中几张牌
      playerController.selectTile(playerController.handTiles[0]);
      playerController.selectTile(playerController.handTiles[1]);

      expect(playerController.selectedTiles).toHaveLength(2);

      // 清除选择
      playerController.clearSelection();

      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
      expect(playerController.selectedTiles).toHaveLength(0);
    });
  });

  describe('防止自动选择', () => {
    it('最右侧的牌不应该自动被选中', () => {
      const lastTile = playerController.handTiles[playerController.handTiles.length - 1];

      // 确保最后一张牌没有被自动选中
      expect(lastTile.isSelected).toBe(false);

      // 运行防自动选择检查
      const hasAutoSelected = playerController.ensureNoAutoSelection();
      expect(hasAutoSelected).toBe(false);

      // 最后一张牌仍然不应该被选中
      expect(lastTile.isSelected).toBe(false);
    });

    it('只有用户点击才能选中牌', () => {
      const tiles = playerController.handTiles;

      // 确保所有牌都没有被自动选中
      tiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });

      // 只有通过selectTile方法才能选中牌
      const targetTile = tiles[2];
      playerController.selectTile(targetTile);

      expect(targetTile.isSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(1);
      expect(playerController.selectedTiles[0]).toBe(targetTile);
    });
  });
});
