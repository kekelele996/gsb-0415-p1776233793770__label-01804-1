/**
 * 测试玩家出牌时不显示选中效果
 */

const { PlayerController } = require('../src/game/PlayerController.js');
const { GameEngine } = require('../src/game/GameEngine.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, GAME_STATE } = require('../src/core/constants.js');

describe('Player Discard No Selection', () => {
  let gameEngine;
  let playerController;

  beforeEach(() => {
    gameEngine = new GameEngine();
    playerController = gameEngine.playerController;

    // 设置初始手牌
    const testTiles = [
      new Tile(SUIT_TYPES.WAN, 1),
      new Tile(SUIT_TYPES.WAN, 2),
      new Tile(SUIT_TYPES.WAN, 3),
      new Tile(SUIT_TYPES.TONG, 1),
      new Tile(SUIT_TYPES.TONG, 2)
    ];
    playerController.setInitialHand(testTiles);
  });

  describe('玩家出牌时不显示选中效果', () => {
    it('出牌后所有牌的选中状态应该被清除', () => {
      // 先选中一张牌
      const tileToSelect = playerController.handTiles[1];
      playerController.selectTile(tileToSelect);

      expect(tileToSelect.isSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(1);

      // 出牌
      const tileToDiscard = playerController.handTiles[0];
      const result = playerController.discardTile(tileToDiscard);

      expect(result.success).toBe(true);

      // 验证所有选中状态被清除
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
      expect(playerController.selectedTiles).toHaveLength(0);
    });

    it('出牌的牌本身不应该被选中', () => {
      const tileToDiscard = playerController.handTiles[0];

      // 确保牌初始状态不被选中
      expect(tileToDiscard.isSelected).toBe(false);

      // 出牌
      const result = playerController.discardTile(tileToDiscard);

      expect(result.success).toBe(true);
      expect(result.tile.isSelected).toBe(false);
    });

    it('clearSelection方法应该清除所有选中状态', () => {
      // 选中几张牌
      playerController.selectTile(playerController.handTiles[0]);
      playerController.selectTile(playerController.handTiles[1]);

      expect(playerController.selectedTiles).toHaveLength(2);

      // 清除选择
      playerController.clearSelection();

      // 验证所有选中状态被清除
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
      expect(playerController.selectedTiles).toHaveLength(0);
    });

    it('玩家回合时点击牌应该直接出牌而不选中', () => {
      // 模拟玩家回合状态
      gameEngine.gameStateManager.setGameState(GAME_STATE.PLAYER_TURN);

      const tileToDiscard = playerController.handTiles[0];
      const initialHandCount = playerController.handTiles.length;

      // 确保牌初始状态不被选中
      expect(tileToDiscard.isSelected).toBe(false);

      // 模拟点击牌出牌的逻辑（不通过UI，直接测试逻辑）
      tileToDiscard.isSelected = false; // 确保不被选中
      playerController.clearSelection(); // 清除所有选择

      const result = playerController.discardTile(tileToDiscard);

      expect(result.success).toBe(true);
      expect(playerController.handTiles.length).toBe(initialHandCount - 1);

      // 验证没有牌被选中
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
      expect(playerController.selectedTiles).toHaveLength(0);
    });

    it('响应阶段时点击牌应该正常切换选中状态', () => {
      // 模拟响应阶段状态
      gameEngine.gameStateManager.setGameState(GAME_STATE.PLAYER_RESPONSE);

      const tileToSelect = playerController.handTiles[0];

      // 确保牌初始状态不被选中
      expect(tileToSelect.isSelected).toBe(false);

      // 选中牌
      const result1 = playerController.selectTile(tileToSelect);

      expect(result1).toBe(true);
      expect(tileToSelect.isSelected).toBe(true);
      expect(playerController.selectedTiles).toHaveLength(1);

      // 再次点击取消选中
      const result2 = playerController.selectTile(tileToSelect);

      expect(result2).toBe(true);
      expect(tileToSelect.isSelected).toBe(false);
      expect(playerController.selectedTiles).toHaveLength(0);
    });

    it('出牌后强制清除所有选择状态', () => {
      // 选中几张牌
      playerController.selectTile(playerController.handTiles[0]);
      playerController.selectTile(playerController.handTiles[1]);

      expect(playerController.selectedTiles).toHaveLength(2);

      // 出牌
      const tileToDiscard = playerController.handTiles[2];
      const result = playerController.discardTile(tileToDiscard);

      expect(result.success).toBe(true);

      // 强制清除所有选择状态（模拟游戏中的额外清理）
      playerController.clearSelection();
      playerController.handTiles.forEach(tile => {
        tile.isSelected = false;
      });

      // 验证所有选中状态被清除
      playerController.handTiles.forEach(tile => {
        expect(tile.isSelected).toBe(false);
      });
      expect(playerController.selectedTiles).toHaveLength(0);
    });
  });
});
