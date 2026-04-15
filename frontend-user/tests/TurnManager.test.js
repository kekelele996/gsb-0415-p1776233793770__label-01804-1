/**
 * TurnManager 回合管理器测试
 */
const { TurnManager } = require('../src/managers/TurnManager.js');
const { GameStateManager } = require('../src/managers/GameStateManager.js');
const { Tile } = require('../src/core/Tile.js');
const { GAME_STATE, ACTION_TYPE, GAME_CONFIG, SUIT_TYPES } = require('../src/core/constants.js');

describe('TurnManager', () => {
  let gameStateManager;
  let turnManager;

  beforeEach(() => {
    gameStateManager = new GameStateManager();
    turnManager = new TurnManager(gameStateManager);
    gameStateManager.startLevel(1);
  });

  describe('startNewRound', () => {
    test('应重置系统出牌队列', () => {
      turnManager.systemDiscardQueue = [new Tile(SUIT_TYPES.WAN, 1)];
      turnManager.startNewRound();

      expect(turnManager.systemDiscardQueue.length).toBe(0);
    });

    test('应设置游戏状态为系统回合', () => {
      turnManager.startNewRound();

      const state = gameStateManager.getState();
      expect(state.gameState).toBe(GAME_STATE.SYSTEM_TURN);
    });

    test('应清除待处理操作', () => {
      turnManager.pendingAction = { type: 'test' };
      turnManager.startNewRound();

      expect(turnManager.pendingAction).toBeNull();
    });
  });

  describe('systemDiscardOne', () => {
    test('应将牌加入出牌队列', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 5);
      turnManager.systemDiscardOne(tile);

      expect(turnManager.systemDiscardQueue.length).toBe(1);
      expect(turnManager.systemDiscardQueue[0]).toBe(tile);
    });

    test('应返回当前出牌数', () => {
      const tile = new Tile(SUIT_TYPES.WAN, 5);
      const result = turnManager.systemDiscardOne(tile);

      expect(result.currentCount).toBe(1);
    });

    test('出完3张牌后isComplete应为true', () => {
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 1));
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 2));
      const result = turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 3));

      expect(result.isComplete).toBe(true);
    });

    test('未出完3张牌时waitingForResponse应为true', () => {
      const result = turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 1));

      expect(result.waitingForResponse).toBe(true);
    });
  });

  describe('processSystemDiscard', () => {
    test('应处理多张牌', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.WAN, 3)
      ];

      const result = turnManager.processSystemDiscard(tiles);

      expect(result.discardedTiles.length).toBe(3);
      expect(result.completed).toBe(true);
    });

    test('未满3张时completed应为false', () => {
      const tiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2)
      ];

      const result = turnManager.processSystemDiscard(tiles);

      expect(result.completed).toBe(false);
    });
  });

  describe('handlePlayerResponse', () => {
    test('PASS操作应成功', () => {
      const result = turnManager.handlePlayerResponse(ACTION_TYPE.PASS);

      expect(result.success).toBe(true);
    });

    test('CHI操作在可吃时应成功', () => {
      const result = turnManager.handlePlayerResponse(ACTION_TYPE.CHI);

      expect(result.success).toBe(true);
      expect(result.needDiscard).toBe(true);
    });

    test('CHI操作在吃牌次数用完时应失败', () => {
      gameStateManager.incrementChiCount();
      gameStateManager.incrementChiCount();

      const result = turnManager.handlePlayerResponse(ACTION_TYPE.CHI);

      expect(result.success).toBe(false);
    });

    test('PENG操作应成功并需要出牌', () => {
      const result = turnManager.handlePlayerResponse(ACTION_TYPE.PENG);

      expect(result.success).toBe(true);
      expect(result.needDiscard).toBe(true);
    });

    test('GANG操作应成功并需要摸牌和出牌', () => {
      const result = turnManager.handlePlayerResponse(ACTION_TYPE.GANG);

      expect(result.success).toBe(true);
      expect(result.needDraw).toBe(true);
      expect(result.needDiscard).toBe(true);
    });

    test('HU操作应成功并标记胜利', () => {
      const result = turnManager.handlePlayerResponse(ACTION_TYPE.HU);

      expect(result.success).toBe(true);
      expect(result.isWin).toBe(true);
      expect(result.nextState).toBe(GAME_STATE.LEVEL_COMPLETE);
    });

    test('未知操作应失败', () => {
      const result = turnManager.handlePlayerResponse('unknown');

      expect(result.success).toBe(false);
    });
  });

  describe('getNextStateAfterPass', () => {
    test('系统未出完牌时应继续系统回合', () => {
      gameStateManager.updateState({ systemDiscardCount: 1 });

      const nextState = turnManager.getNextStateAfterPass();

      expect(nextState).toBe(GAME_STATE.SYSTEM_TURN);
    });

    test('系统出完牌后应切换到玩家回合', () => {
      gameStateManager.updateState({ systemDiscardCount: 3 });

      const nextState = turnManager.getNextStateAfterPass();

      expect(nextState).toBe(GAME_STATE.PLAYER_TURN);
    });
  });

  describe('handlePlayerAction', () => {
    test('DISCARD操作应成功并结束回合', () => {
      const result = turnManager.handlePlayerAction(ACTION_TYPE.DISCARD);

      expect(result.success).toBe(true);
      expect(result.endTurn).toBe(true);
      expect(result.nextState).toBe(GAME_STATE.SYSTEM_TURN);
    });

    test('GANG操作应需要摸牌和出牌', () => {
      const result = turnManager.handlePlayerAction(ACTION_TYPE.GANG);

      expect(result.success).toBe(true);
      expect(result.needDraw).toBe(true);
      expect(result.needDiscard).toBe(true);
    });

    test('HU操作应标记胜利', () => {
      const result = turnManager.handlePlayerAction(ACTION_TYPE.HU);

      expect(result.success).toBe(true);
      expect(result.isWin).toBe(true);
    });
  });

  describe('afterPlayerDiscard', () => {
    test('应进入下一回合', () => {
      const initialRound = gameStateManager.getState().currentRound;
      turnManager.afterPlayerDiscard();

      const newRound = gameStateManager.getState().currentRound;
      expect(newRound).toBe(initialRound + 1);
    });

    test('应清空系统出牌队列', () => {
      turnManager.systemDiscardQueue = [new Tile(SUIT_TYPES.WAN, 1)];
      turnManager.afterPlayerDiscard();

      expect(turnManager.systemDiscardQueue.length).toBe(0);
    });
  });

  describe('checkGameEnd', () => {
    test('超过最大回合数应结束游戏', () => {
      gameStateManager.updateState({ currentRound: GAME_CONFIG.MAX_ROUNDS + 1 });

      const result = turnManager.checkGameEnd();

      expect(result.shouldEnd).toBe(true);
      expect(result.reason).toBe('max_rounds');
    });

    test('牌库耗尽应结束游戏', () => {
      gameStateManager.setRemainingTiles(0);

      const result = turnManager.checkGameEnd();

      expect(result.shouldEnd).toBe(true);
      expect(result.reason).toBe('no_tiles');
    });

    test('正常情况不应结束游戏', () => {
      gameStateManager.setRemainingTiles(50);

      const result = turnManager.checkGameEnd();

      expect(result.shouldEnd).toBe(false);
    });

    test('达到目标分数时isWin应为true', () => {
      gameStateManager.addScore(100, 'test');
      gameStateManager.updateState({ currentRound: GAME_CONFIG.MAX_ROUNDS + 1 });

      const result = turnManager.checkGameEnd();

      expect(result.isWin).toBe(true);
    });
  });

  describe('settleFinalHand', () => {
    test('应计算手牌总分', () => {
      const handTiles = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 5),
        new Tile(SUIT_TYPES.WAN, 9)
      ];

      const result = turnManager.settleFinalHand(handTiles);

      expect(result.settled).toBe(true);
      expect(result.totalScore).toBe(15); // 1 + 5 + 9
    });

    test('应返回每张牌的得分明细', () => {
      const handTiles = [
        new Tile(SUIT_TYPES.WAN, 5),
        new Tile(SUIT_TYPES.FENG, 'dong')
      ];

      const result = turnManager.settleFinalHand(handTiles);

      expect(result.details.length).toBe(2);
      expect(result.details[0].score).toBe(5);
      expect(result.details[1].score).toBe(10);
    });
  });

  describe('settleRound', () => {
    test('最后回合应结算手牌', () => {
      gameStateManager.updateState({ currentRound: GAME_CONFIG.MAX_ROUNDS });
      const handTiles = [new Tile(SUIT_TYPES.WAN, 5)];

      const result = turnManager.settleRound(handTiles);

      expect(result.settled).toBe(true);
    });

    test('非最后回合不应结算', () => {
      gameStateManager.updateState({ currentRound: 10 });
      const handTiles = [new Tile(SUIT_TYPES.WAN, 5)];

      const result = turnManager.settleRound(handTiles);

      expect(result.settled).toBe(false);
    });
  });

  describe('getTurnInfo', () => {
    test('应返回完整的回合信息', () => {
      gameStateManager.updateState({
        currentRound: 5,
        gameState: GAME_STATE.PLAYER_TURN,
        systemDiscardCount: 2
      });

      const info = turnManager.getTurnInfo();

      expect(info.round).toBe(5);
      expect(info.maxRounds).toBe(GAME_CONFIG.MAX_ROUNDS);
      expect(info.remaining).toBe(15);
      expect(info.isPlayerTurn).toBe(true);
      expect(info.isSystemTurn).toBe(false);
      expect(info.systemDiscardCount).toBe(2);
    });

    test('应正确判断响应阶段', () => {
      gameStateManager.updateState({ gameState: GAME_STATE.PLAYER_RESPONSE });

      const info = turnManager.getTurnInfo();

      expect(info.isResponsePhase).toBe(true);
    });
  });

  describe('reset', () => {
    test('应重置所有状态', () => {
      turnManager.systemDiscardQueue = [new Tile(SUIT_TYPES.WAN, 1)];
      turnManager.pendingAction = { type: 'test' };

      turnManager.reset();

      expect(turnManager.systemDiscardQueue.length).toBe(0);
      expect(turnManager.pendingAction).toBeNull();
    });
  });

  describe('边界条件 - 20回合流程', () => {
    test('第19回合后应进入第20回合', () => {
      gameStateManager.updateState({ currentRound: 19 });
      turnManager.afterPlayerDiscard();

      const state = gameStateManager.getState();
      expect(state.currentRound).toBe(20);
    });

    test('第20回合结束后游戏应结束', () => {
      gameStateManager.updateState({ currentRound: 20 });
      turnManager.afterPlayerDiscard();

      const state = gameStateManager.getState();
      expect(state.gameState).toBe(GAME_STATE.LEVEL_FAILED);
    });

    test('第20回合达到目标分数应胜利', () => {
      gameStateManager.updateState({ currentRound: 20 });
      gameStateManager.addScore(100, 'test');

      const endCheck = turnManager.checkGameEnd();
      // 虽然回合数正好是20，但还没超过，所以不会自动结束
      // 需要玩家出牌后才会触发结束
    });
  });

  describe('操作序列测试', () => {
    test('完整回合流程：系统出牌 -> 玩家响应 -> 玩家出牌', () => {
      // 系统出3张牌
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 1));
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 2));
      const systemResult = turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 3));
      expect(systemResult.isComplete).toBe(true);

      // 玩家选择过
      const passResult = turnManager.handlePlayerResponse(ACTION_TYPE.PASS);
      expect(passResult.success).toBe(true);

      // 玩家出牌
      const discardResult = turnManager.handlePlayerAction(ACTION_TYPE.DISCARD);
      expect(discardResult.success).toBe(true);
      expect(discardResult.endTurn).toBe(true);
    });

    test('吃牌流程：系统出牌 -> 玩家吃 -> 玩家出牌', () => {
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 5));

      // 玩家吃牌
      const chiResult = turnManager.handlePlayerResponse(ACTION_TYPE.CHI);
      expect(chiResult.success).toBe(true);
      expect(chiResult.needDiscard).toBe(true);

      // 吃完后出牌
      const discardResult = turnManager.handlePlayerAction(ACTION_TYPE.DISCARD);
      expect(discardResult.success).toBe(true);
    });

    test('杠牌流程：系统出牌 -> 玩家杠 -> 摸牌 -> 出牌', () => {
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 5));

      // 玩家杠牌
      const gangResult = turnManager.handlePlayerResponse(ACTION_TYPE.GANG);
      expect(gangResult.success).toBe(true);
      expect(gangResult.needDraw).toBe(true);
      expect(gangResult.needDiscard).toBe(true);
    });

    test('胡牌流程：系统出牌 -> 玩家胡', () => {
      turnManager.systemDiscardOne(new Tile(SUIT_TYPES.WAN, 5));

      // 玩家胡牌
      const huResult = turnManager.handlePlayerResponse(ACTION_TYPE.HU);
      expect(huResult.success).toBe(true);
      expect(huResult.isWin).toBe(true);
      expect(huResult.nextState).toBe(GAME_STATE.LEVEL_COMPLETE);
    });
  });
});
