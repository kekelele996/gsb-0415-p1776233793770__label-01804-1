/**
 * 游戏状态管理器
 * 负责管理和跟踪游戏的所有状态
 */

(function(global) {
  const GAME_STATE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_STATE : global.GAME_STATE;
  const GAME_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_CONFIG : global.GAME_CONFIG;
  const LEVEL_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').LEVEL_CONFIG : global.LEVEL_CONFIG;

  /**
 * 游戏状态管理器类
 * @class GameStateManager
 */
  class GameStateManager {
    constructor() {
      this.reset();
      this.listeners = new Map();
    }

    /**
   * 重置游戏状态
   */
    reset() {
      this.state = {
      // 游戏流程状态
        gameState: GAME_STATE.IDLE,

        // 关卡信息
        currentLevel: 1,
        targetScore: LEVEL_CONFIG[0].targetScore,

        // 回合信息
        currentRound: 1,
        maxRounds: GAME_CONFIG.MAX_ROUNDS,

        // 分数
        score: 0,

        // 操作计数
        chiCount: 0,
        maxChiCount: GAME_CONFIG.MAX_CHI_COUNT,

        // 系统出牌状态
        systemDiscardCount: 0,
        systemDiscardMax: GAME_CONFIG.SYSTEM_DISCARD_COUNT,

        // 牌库信息
        remainingTiles: 0,

        // 时间戳
        levelStartTime: null,
        lastActionTime: null,

        // 历史记录
        actionHistory: [],
        scoreHistory: []
      };
    }

    /**
   * 获取当前状态
   * @returns {Object} 当前游戏状态
   */
    getState() {
      return { ...this.state };
    }

    /**
   * 更新状态
   * @param {Object} updates - 要更新的状态字段
   */
    updateState(updates) {
      const oldState = { ...this.state };
      this.state = { ...this.state, ...updates };
      this.notifyListeners('stateChange', { oldState, newState: this.state });
    }

    /**
   * 设置游戏状态
   * @param {string} gameState - 新的游戏状态
   */
    setGameState(gameState) {
      if (Object.values(GAME_STATE).includes(gameState)) {
        this.updateState({ gameState });
        this.notifyListeners('gameStateChange', gameState);
      } else {
        console.error(`Invalid game state: ${gameState}`);
      }
    }

    /**
   * 开始新关卡
   * @param {number} level - 关卡数
   */
    startLevel(level) {
      const levelConfig = LEVEL_CONFIG[level - 1] || LEVEL_CONFIG[LEVEL_CONFIG.length - 1];

      this.updateState({
        gameState: GAME_STATE.SYSTEM_TURN,
        currentLevel: level,
        targetScore: levelConfig.targetScore,
        currentRound: 1,
        score: 0,
        chiCount: 0,
        systemDiscardCount: 0,
        levelStartTime: Date.now(),
        actionHistory: [],
        scoreHistory: []
      });

      this.notifyListeners('levelStart', { level, targetScore: levelConfig.targetScore });
    }

    /**
   * 进入下一回合
   */
    nextRound() {
      const newRound = this.state.currentRound + 1;

      if (newRound > this.state.maxRounds) {
      // 达到最大回合，结束游戏
        this.endGame(false);
        return;
      }

      this.updateState({
        currentRound: newRound,
        gameState: GAME_STATE.SYSTEM_TURN,
        systemDiscardCount: 0
      });

      this.notifyListeners('roundChange', newRound);
    }

    /**
   * 切换到玩家回合
   */
    switchToPlayerTurn() {
      this.updateState({
        gameState: GAME_STATE.PLAYER_TURN,
        systemDiscardCount: 0
      });
      this.notifyListeners('turnChange', 'player');
    }

    /**
   * 切换到玩家响应状态
   */
    switchToPlayerResponse() {
      this.updateState({
        gameState: GAME_STATE.PLAYER_RESPONSE
      });
      this.notifyListeners('turnChange', 'player_response');
    }

    /**
   * 系统出牌
   */
    systemDiscard() {
      const newCount = this.state.systemDiscardCount + 1;
      this.updateState({ systemDiscardCount: newCount });

      // 系统出完3张牌后切换到玩家回合
      if (newCount >= this.state.systemDiscardMax) {
        this.nextRound();
      }
    }

    /**
   * 增加分数
   * @param {number} points - 增加的分数
   * @param {string} reason - 得分原因
   * @returns {boolean} 是否达到目标分数
   */
    addScore(points, reason = '') {
      const newScore = this.state.score + points;

      this.state.scoreHistory.push({
        points,
        reason,
        timestamp: Date.now(),
        totalScore: newScore
      });

      this.updateState({ score: newScore });
      this.notifyListeners('scoreChange', { points, newScore, reason });

      // 检查是否达到目标分数
      const targetReached = newScore >= this.state.targetScore;
      if (targetReached) {
        this.notifyListeners('targetReached', newScore);
      }

      return targetReached;
    }

    /**
   * 增加吃牌次数
   * @returns {boolean} 是否还可以继续吃牌
   */
    incrementChiCount() {
      const newCount = this.state.chiCount + 1;
      this.updateState({ chiCount: newCount });
      return newCount < this.state.maxChiCount;
    }

    /**
   * 记录操作历史
   * @param {Object} action - 操作信息
   */
    recordAction(action) {
      this.state.actionHistory.push({
        ...action,
        timestamp: Date.now(),
        round: this.state.currentRound
      });
      this.updateState({ lastActionTime: Date.now() });
    }

    /**
   * 结束游戏
   * @param {boolean} isWin - 是否胜利
   */
    endGame(isWin) {
      const finalState = isWin ? GAME_STATE.LEVEL_COMPLETE : GAME_STATE.LEVEL_FAILED;
      this.updateState({ gameState: finalState });

      this.notifyListeners('gameEnd', {
        isWin,
        score: this.state.score,
        targetScore: this.state.targetScore,
        level: this.state.currentLevel,
        rounds: this.state.currentRound
      });
    }

    /**
   * 检查是否可以执行吃牌
   * @returns {boolean}
   */
    canChi() {
      return this.state.chiCount < this.state.maxChiCount;
    }

    /**
   * 获取剩余回合数
   * @returns {number}
   */
    getRemainingRounds() {
      return this.state.maxRounds - this.state.currentRound;
    }

    /**
   * 检查是否是最后回合
   * @returns {boolean}
   */
    isLastRound() {
      return this.state.currentRound >= this.state.maxRounds;
    }

    /**
   * 更新剩余牌数
   * @param {number} count - 剩余牌数
   */
    setRemainingTiles(count) {
      this.updateState({ remainingTiles: count });
    }

    /**
   * 添加状态监听器
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
    on(event, callback) {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      this.listeners.get(event).push(callback);
    }

    /**
   * 移除状态监听器
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
    off(event, callback) {
      if (this.listeners.has(event)) {
        const callbacks = this.listeners.get(event);
        const index = callbacks.indexOf(callback);
        if (index !== -1) {
          callbacks.splice(index, 1);
        }
      }
    }

    /**
   * 通知所有监听器
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
    notifyListeners(event, data) {
      if (this.listeners.has(event)) {
        this.listeners.get(event).forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error(`Error in listener for event ${event}:`, error);
          }
        });
      }
    }

    /**
   * 序列化状态（用于存档）
   * @returns {string} JSON字符串
   */
    serialize() {
      return JSON.stringify(this.state);
    }

    /**
   * 从序列化数据恢复状态
   * @param {string} data - JSON字符串
   */
    deserialize(data) {
      try {
        const savedState = JSON.parse(data);
        this.state = { ...this.state, ...savedState };
        this.notifyListeners('stateRestored', this.state);
      } catch (error) {
        console.error('Failed to deserialize game state:', error);
      }
    }
  }

  // 导出单例
  const gameStateManager = new GameStateManager();

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GameStateManager, gameStateManager };
  }
  global.GameStateManager = GameStateManager;
  global.gameStateManager = gameStateManager;

})(typeof window !== 'undefined' ? window : global);
