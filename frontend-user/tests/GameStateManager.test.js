/**
 * GameStateManager 游戏状态管理器测试
 */
const { GameStateManager } = require('../src/managers/GameStateManager.js');
const { GAME_STATE, GAME_CONFIG, LEVEL_CONFIG } = require('../src/core/constants.js');

describe('GameStateManager', () => {
  let manager;

  beforeEach(() => {
    manager = new GameStateManager();
  });

  describe('初始化和重置', () => {
    test('初始状态应为IDLE', () => {
      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.IDLE);
    });

    test('初始分数应为0', () => {
      const state = manager.getState();
      expect(state.score).toBe(0);
    });

    test('初始回合应为1', () => {
      const state = manager.getState();
      expect(state.currentRound).toBe(1);
    });

    test('初始关卡应为1', () => {
      const state = manager.getState();
      expect(state.currentLevel).toBe(1);
    });

    test('reset应重置所有状态', () => {
      manager.addScore(100, 'test');
      manager.updateState({ currentRound: 10 });

      manager.reset();

      const state = manager.getState();
      expect(state.score).toBe(0);
      expect(state.currentRound).toBe(1);
    });
  });

  describe('关卡管理', () => {
    test('startLevel应正确初始化关卡', () => {
      manager.startLevel(1);

      const state = manager.getState();
      expect(state.currentLevel).toBe(1);
      expect(state.targetScore).toBe(LEVEL_CONFIG[0].targetScore);
      expect(state.gameState).toBe(GAME_STATE.SYSTEM_TURN);
      expect(state.score).toBe(0);
      expect(state.chiCount).toBe(0);
    });

    test('startLevel应设置正确的目标分数', () => {
      manager.startLevel(5);

      const state = manager.getState();
      expect(state.currentLevel).toBe(5);
      expect(state.targetScore).toBe(LEVEL_CONFIG[4].targetScore);
    });

    test('超出关卡范围应使用最后一关配置', () => {
      manager.startLevel(100);

      const state = manager.getState();
      expect(state.targetScore).toBe(LEVEL_CONFIG[LEVEL_CONFIG.length - 1].targetScore);
    });
  });

  describe('回合管理', () => {
    test('nextRound应增加回合数', () => {
      manager.startLevel(1);
      manager.nextRound();

      const state = manager.getState();
      expect(state.currentRound).toBe(2);
    });

    test('达到最大回合数应结束游戏', () => {
      manager.startLevel(1);
      manager.updateState({ currentRound: GAME_CONFIG.MAX_ROUNDS });

      manager.nextRound();

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.LEVEL_FAILED);
    });

    test('getRemainingRounds应返回正确的剩余回合', () => {
      manager.startLevel(1);
      manager.updateState({ currentRound: 5 });

      expect(manager.getRemainingRounds()).toBe(15);
    });

    test('isLastRound应正确判断最后回合', () => {
      manager.startLevel(1);
      expect(manager.isLastRound()).toBe(false);

      manager.updateState({ currentRound: GAME_CONFIG.MAX_ROUNDS });
      expect(manager.isLastRound()).toBe(true);
    });
  });

  describe('分数管理', () => {
    test('addScore应正确增加分数', () => {
      manager.startLevel(1);
      manager.addScore(50, '出牌');

      const state = manager.getState();
      expect(state.score).toBe(50);
    });

    test('addScore应记录得分历史', () => {
      manager.startLevel(1);
      manager.addScore(50, '出牌');
      manager.addScore(20, '碰牌');

      const state = manager.getState();
      expect(state.scoreHistory.length).toBe(2);
      expect(state.scoreHistory[0].points).toBe(50);
      expect(state.scoreHistory[1].points).toBe(20);
    });

    test('达到目标分数应触发事件', () => {
      let targetReached = false;
      manager.on('targetReached', () => { targetReached = true; });

      manager.startLevel(1);
      manager.addScore(LEVEL_CONFIG[0].targetScore, '胡牌');

      expect(targetReached).toBe(true);
    });
  });

  describe('吃牌次数管理', () => {
    test('incrementChiCount应增加吃牌次数', () => {
      manager.startLevel(1);
      manager.incrementChiCount();

      const state = manager.getState();
      expect(state.chiCount).toBe(1);
    });

    test('canChi应正确判断是否可以吃牌', () => {
      manager.startLevel(1);
      expect(manager.canChi()).toBe(true);

      manager.incrementChiCount();
      manager.incrementChiCount();
      expect(manager.canChi()).toBe(false);
    });

    test('incrementChiCount应返回是否还能继续吃', () => {
      manager.startLevel(1);
      expect(manager.incrementChiCount()).toBe(true);
      expect(manager.incrementChiCount()).toBe(false);
    });
  });

  describe('状态切换', () => {
    test('setGameState应正确设置游戏状态', () => {
      manager.setGameState(GAME_STATE.PLAYER_TURN);

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.PLAYER_TURN);
    });

    test('无效状态不应被设置', () => {
      manager.setGameState('invalid_state');

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.IDLE);
    });

    test('switchToPlayerTurn应切换到玩家回合', () => {
      manager.switchToPlayerTurn();

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.PLAYER_TURN);
    });

    test('switchToPlayerResponse应切换到玩家响应状态', () => {
      manager.switchToPlayerResponse();

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.PLAYER_RESPONSE);
    });
  });

  describe('系统出牌', () => {
    test('systemDiscard应增加出牌计数', () => {
      manager.startLevel(1);
      manager.systemDiscard();

      const state = manager.getState();
      expect(state.systemDiscardCount).toBe(1);
    });

    test('系统出完3张牌后应进入下一回合', () => {
      manager.startLevel(1);
      manager.systemDiscard();
      manager.systemDiscard();
      manager.systemDiscard();

      const state = manager.getState();
      expect(state.currentRound).toBe(2);
      expect(state.systemDiscardCount).toBe(0);
    });
  });

  describe('游戏结束', () => {
    test('endGame(true)应设置为关卡完成', () => {
      manager.startLevel(1);
      manager.endGame(true);

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.LEVEL_COMPLETE);
    });

    test('endGame(false)应设置为关卡失败', () => {
      manager.startLevel(1);
      manager.endGame(false);

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.LEVEL_FAILED);
    });

    test('endGame应触发gameEnd事件', () => {
      let endData = null;
      manager.on('gameEnd', (data) => { endData = data; });

      manager.startLevel(1);
      manager.addScore(30, 'test');
      manager.endGame(false);

      expect(endData).not.toBeNull();
      expect(endData.isWin).toBe(false);
      expect(endData.score).toBe(30);
    });
  });

  describe('操作历史', () => {
    test('recordAction应记录操作', () => {
      manager.startLevel(1);
      manager.recordAction({ type: 'discard', tile: '5万' });

      const state = manager.getState();
      expect(state.actionHistory.length).toBe(1);
      expect(state.actionHistory[0].type).toBe('discard');
    });

    test('recordAction应包含时间戳和回合数', () => {
      manager.startLevel(1);
      manager.updateState({ currentRound: 5 });
      manager.recordAction({ type: 'peng' });

      const state = manager.getState();
      expect(state.actionHistory[0].round).toBe(5);
      expect(state.actionHistory[0].timestamp).toBeDefined();
    });
  });

  describe('事件监听', () => {
    test('on应添加监听器', () => {
      let called = false;
      manager.on('testEvent', () => { called = true; });
      manager.notifyListeners('testEvent', {});

      expect(called).toBe(true);
    });

    test('off应移除监听器', () => {
      let callCount = 0;
      const callback = () => { callCount++; };

      manager.on('testEvent', callback);
      manager.notifyListeners('testEvent', {});
      manager.off('testEvent', callback);
      manager.notifyListeners('testEvent', {});

      expect(callCount).toBe(1);
    });

    test('监听器错误不应影响其他监听器', () => {
      let secondCalled = false;
      manager.on('testEvent', () => { throw new Error('test'); });
      manager.on('testEvent', () => { secondCalled = true; });

      manager.notifyListeners('testEvent', {});

      expect(secondCalled).toBe(true);
    });
  });

  describe('序列化', () => {
    test('serialize应返回JSON字符串', () => {
      manager.startLevel(1);
      manager.addScore(100, 'test');

      const serialized = manager.serialize();
      const parsed = JSON.parse(serialized);

      expect(parsed.score).toBe(100);
      expect(parsed.currentLevel).toBe(1);
    });

    test('deserialize应恢复状态', () => {
      const savedState = JSON.stringify({
        score: 200,
        currentLevel: 3,
        currentRound: 10
      });

      manager.deserialize(savedState);

      const state = manager.getState();
      expect(state.score).toBe(200);
      expect(state.currentLevel).toBe(3);
      expect(state.currentRound).toBe(10);
    });

    test('deserialize应处理无效数据', () => {
      const originalState = manager.getState();
      manager.deserialize('invalid json');

      // 状态应保持不变
      expect(manager.getState().gameState).toBe(originalState.gameState);
    });
  });

  describe('边界条件 - 20回合结算', () => {
    test('第20回合应是最后回合', () => {
      manager.startLevel(1);
      manager.updateState({ currentRound: 20 });

      expect(manager.isLastRound()).toBe(true);
      expect(manager.getRemainingRounds()).toBe(0);
    });

    test('第20回合后nextRound应结束游戏', () => {
      manager.startLevel(1);
      manager.updateState({ currentRound: 20 });

      manager.nextRound();

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.LEVEL_FAILED);
    });

    test('达到目标分数后第20回合应胜利', () => {
      manager.startLevel(1);
      manager.addScore(LEVEL_CONFIG[0].targetScore, '胡牌');
      manager.updateState({ currentRound: 20 });

      manager.endGame(true);

      const state = manager.getState();
      expect(state.gameState).toBe(GAME_STATE.LEVEL_COMPLETE);
    });
  });
});
