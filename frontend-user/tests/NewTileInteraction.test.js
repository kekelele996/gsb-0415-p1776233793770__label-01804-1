/**
 * 测试新的牌交互逻辑
 * 出牌模式：点击直接出牌，不显示选择效果
 * 吃牌模式：点击牌向上移动表示选中，再次点击取消选中
 */

const { PlayerController } = require('../src/game/PlayerController.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES } = require('../src/core/constants.js');

describe('New Tile Interaction', () => {
  let playerController;

  beforeEach(() => {
    playerController = new PlayerController();

    // 创建测试手牌
    const testTiles = [
      new Tile(SUIT_TYPES.WAN, 1),
      new Tile(SUIT_TYPES.WAN, 2),
      new Tile(SUIT_TYPES.WAN, 3),
      new Tile(SUIT_TYPES.TONG, 4),
      new Tile(SUIT_TYPES.TIAO, 5)
    ];

    playerController.setInitialHand(testTiles);
  });

  describe('吃牌模式下的选择交互', () => {
    it('点击牌应该切换选中状态', () => {
      const tile = playerController.handTiles[0];

      // 初始状态：未选中
      expect(tile.isSelected).toBe(false);
      expect(playerController.selectedTiles.length).toBe(0);

      // 第一次点击：选中
      const result1 = playerController.selectTile(tile);
      expect(result1).toBe(true);
      expect(tile.isSelected).toBe(true);
      expect(playerController.selectedTiles.length).toBe(1);
      expect(playerController.selectedTiles[0].id).toBe(tile.id);

      // 第二次点击：取消选中
      const result2 = playerController.selectTile(tile);
      expect(result2).toBe(true);
      expect(tile.isSelected).toBe(false);
      expect(playerController.selectedTiles.length).toBe(0);
    });

    it('可以同时选中多张牌', () => {
      const tile1 = playerController.handTiles[0];
      const tile2 = playerController.handTiles[1];

      // 选中第一张牌
      playerController.selectTile(tile1);
      expect(tile1.isSelected).toBe(true);
      expect(playerController.selectedTiles.length).toBe(1);

      // 选中第二张牌
      playerController.selectTile(tile2);
      expect(tile1.isSelected).toBe(true);
      expect(tile2.isSelected).toBe(true);
      expect(playerController.selectedTiles.length).toBe(2);

      // 取消选中第一张牌
      playerController.selectTile(tile1);
      expect(tile1.isSelected).toBe(false);
      expect(tile2.isSelected).toBe(true);
      expect(playerController.selectedTiles.length).toBe(1);
      expect(playerController.selectedTiles[0].id).toBe(tile2.id);
    });

    it('clearSelection应该清除所有选中状态', () => {
      // 选中两张牌
      playerController.selectTile(playerController.handTiles[0]);
      playerController.selectTile(playerController.handTiles[1]);

      expect(playerController.selectedTiles.length).toBe(2);
      expect(playerController.handTiles[0].isSelected).toBe(true);
      expect(playerController.handTiles[1].isSelected).toBe(true);

      // 清除选择
      playerController.clearSelection();

      expect(playerController.selectedTiles.length).toBe(0);
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
    });

    it('选中状态应该在排序后保持一致', () => {
      const tile1 = playerController.handTiles[0];
      const tile2 = playerController.handTiles[1];

      // 选中两张牌
      playerController.selectTile(tile1);
      playerController.selectTile(tile2);

      expect(playerController.selectedTiles.length).toBe(2);

      // 排序手牌
      playerController.sortHand();

      // 验证选中状态保持
      expect(playerController.selectedTiles.length).toBe(2);
      expect(tile1.isSelected).toBe(true);
      expect(tile2.isSelected).toBe(true);

      // 验证selectedTiles数组与实际选中状态一致
      const actualSelectedTiles = playerController.handTiles.filter(t => t.isSelected);
      expect(actualSelectedTiles.length).toBe(2);
      expect(actualSelectedTiles.every(t =>
        playerController.selectedTiles.some(st => st.id === t.id)
      )).toBe(true);
    });
  });

  describe('出牌模式下的直接出牌', () => {
    it('出牌应该直接移除牌而不设置选中状态', () => {
      const tileToDiscard = playerController.handTiles[0];
      const initialCount = playerController.handTiles.length;

      // 确保牌未被选中
      expect(tileToDiscard.isSelected).toBe(false);

      // 出牌
      const result = playerController.discardTile(tileToDiscard);

      expect(result.success).toBe(true);
      expect(result.tile.isSelected).toBe(false);
      expect(playerController.handTiles.length).toBe(initialCount - 1);
      expect(playerController.selectedTiles.length).toBe(0);
    });

    it('出牌后应该清除所有现有的选中状态', () => {
      // 先选中一些牌（模拟之前的吃牌选择）
      playerController.selectTile(playerController.handTiles[1]);
      playerController.selectTile(playerController.handTiles[2]);

      expect(playerController.selectedTiles.length).toBe(2);

      // 出牌
      const result = playerController.discardTile(playerController.handTiles[0]);

      expect(result.success).toBe(true);

      // 验证所有选中状态被清除
      expect(playerController.selectedTiles.length).toBe(0);
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
    });
  });

  describe('ensureNoAutoSelection方法', () => {
    it('应该同步选中状态和selectedTiles数组', () => {
      const tile1 = playerController.handTiles[0];
      const tile2 = playerController.handTiles[1];

      // 正常选中一张牌
      playerController.selectTile(tile1);
      expect(tile1.isSelected).toBe(true);
      expect(playerController.selectedTiles.length).toBe(1);

      // 模拟意外的选中状态（不在selectedTiles中）
      tile2.isSelected = true;

      // 调用ensureNoAutoSelection应该修复这个问题
      const hasAutoSelected = playerController.ensureNoAutoSelection();

      expect(hasAutoSelected).toBe(true);
      expect(tile1.isSelected).toBe(true); // 正常选中的保持
      expect(tile2.isSelected).toBe(false); // 意外选中的被清除
      expect(playerController.selectedTiles.length).toBe(1);
      expect(playerController.selectedTiles[0].id).toBe(tile1.id);
    });

    it('正常状态下不应该有任何变化', () => {
      const tile1 = playerController.handTiles[0];
      const tile2 = playerController.handTiles[1];

      // 正常选中两张牌
      playerController.selectTile(tile1);
      playerController.selectTile(tile2);

      // 调用ensureNoAutoSelection
      const hasAutoSelected = playerController.ensureNoAutoSelection();

      expect(hasAutoSelected).toBe(false);
      expect(tile1.isSelected).toBe(true);
      expect(tile2.isSelected).toBe(true);
      expect(playerController.selectedTiles.length).toBe(2);
    });
  });
});
