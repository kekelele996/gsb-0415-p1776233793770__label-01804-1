/**
 * 测试UI渲染时不显示选中效果
 */

const { UIManager } = require('../src/ui/UIManager.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES, GAME_STATE } = require('../src/core/constants.js');

describe('UI Render No Selection', () => {
  let canvas;
  let uiManager;

  beforeEach(() => {
    // 创建模拟Canvas
    canvas = {
      width: 750,
      height: 1334,
      style: { width: '750px', height: '1334px' },
      getContext: jest.fn(() => ({
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn(),
        strokeText: jest.fn(),
        measureText: jest.fn(() => ({ width: 50 })),
        beginPath: jest.fn(),
        moveTo: jest.fn(),
        lineTo: jest.fn(),
        arc: jest.fn(),
        arcTo: jest.fn(),
        quadraticCurveTo: jest.fn(),
        closePath: jest.fn(),
        fill: jest.fn(),
        stroke: jest.fn(),
        createLinearGradient: jest.fn(() => ({
          addColorStop: jest.fn()
        })),
        ellipse: jest.fn(),
        translate: jest.fn()
      }))
    };

    uiManager = new UIManager(canvas);
  });

  describe('UI渲染选择状态处理', () => {
    it('UIManager应该根据传入的数据进行渲染，不修改牌的状态', () => {
      // 创建测试牌
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.WAN, 3)
      ];

      // 设置一些牌为选中状态
      tiles[0].isSelected = true;
      tiles[1].isSelected = false;
      tiles[2].isSelected = true;

      const gameData = {
        state: {
          gameState: GAME_STATE.PLAYER_TURN,
          currentLevel: 1,
          currentRound: 1,
          maxRounds: 20,
          score: 0,
          targetScore: 100,
          chiCount: 0,
          maxChiCount: 3
        },
        handTiles: tiles,
        melds: [],
        systemDiscardedThisRound: [],
        allDiscardedTiles: [],
        availableActions: {},
        canSelect: true
      };

      // 渲染前记录状态
      const beforeRender = tiles.map(t => t.isSelected);

      // 渲染
      uiManager.render(gameData);

      // 验证UIManager不应该修改牌的选中状态
      expect(tiles[0].isSelected).toBe(beforeRender[0]);
      expect(tiles[1].isSelected).toBe(beforeRender[1]);
      expect(tiles[2].isSelected).toBe(beforeRender[2]);
    });

    it('PLAYER_RESPONSE状态下，选中状态应正常显示', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2)
      ];

      tiles[0].isSelected = true;

      const gameData = {
        state: {
          gameState: GAME_STATE.PLAYER_RESPONSE,
          currentLevel: 1,
          currentRound: 1,
          maxRounds: 20,
          score: 0,
          targetScore: 100,
          chiCount: 0,
          maxChiCount: 3
        },
        handTiles: tiles,
        melds: [],
        systemDiscardedThisRound: [],
        allDiscardedTiles: [],
        availableActions: { chi: [], peng: false, gang: false, hu: false },
        canSelect: true
      };

      uiManager.render(gameData);

      // UIManager不应该修改选中状态，只负责渲染
      expect(tiles[0].isSelected).toBe(true);
      expect(tiles[1].isSelected).toBe(false);
    });

    it('UIManager应该能处理空的手牌数组', () => {
      const gameData = {
        state: {
          gameState: GAME_STATE.PLAYER_TURN,
          currentLevel: 1,
          currentRound: 1,
          maxRounds: 20,
          score: 0,
          targetScore: 100,
          chiCount: 0,
          maxChiCount: 3
        },
        handTiles: [],
        melds: [],
        systemDiscardedThisRound: [],
        allDiscardedTiles: [],
        availableActions: {},
        canSelect: true
      };

      // 应该不抛出异常
      expect(() => {
        uiManager.render(gameData);
      }).not.toThrow();
    });

    it('UIManager应该能处理null gameData', () => {
      // 应该不抛出异常
      expect(() => {
        uiManager.render(null);
      }).not.toThrow();
    });
  });
});
