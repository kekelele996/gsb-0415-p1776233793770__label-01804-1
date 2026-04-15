/**
 * 回合管理器
 * 负责管理游戏回合的流转和状态切换
 */

(function(global) {
  const GAME_STATE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_STATE : global.GAME_STATE;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const GAME_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_CONFIG : global.GAME_CONFIG;

  /**
 * 回合管理器类
 * @class TurnManager
 */
  class TurnManager {
  /**
   * 构造函数
   * @param {GameStateManager} gameStateManager - 游戏状态管理器
   */
    constructor(gameStateManager) {
      this.gameState = gameStateManager;
      this.pendingAction = null;
      this.systemDiscardQueue = [];
    }

    /**
   * 开始新回合
   */
    startNewRound() {
      this.systemDiscardQueue = [];
      this.pendingAction = null;

      // 系统回合开始
      this.gameState.setGameState(GAME_STATE.SYSTEM_TURN);
    }

    /**
   * 处理系统出牌
   * @param {Tile[]} tiles - 系统要打出的牌（最多3张）
   * @returns {Object} 出牌结果
   */
    processSystemDiscard(tiles) {
      const results = [];

      for (const tile of tiles) {
        this.systemDiscardQueue.push(tile);
        results.push({
          tile,
          index: this.systemDiscardQueue.length
        });

      // 每出一张牌，检查玩家是否可以响应
      // 这里返回，让外部决定是否继续
      }

      return {
        discardedTiles: results,
        completed: this.systemDiscardQueue.length >= GAME_CONFIG.SYSTEM_DISCARD_COUNT
      };
    }

    /**
   * 系统出一张牌
   * @param {Tile} tile - 打出的牌
   * @returns {Object} 出牌状态
   */
    systemDiscardOne(tile) {
      this.systemDiscardQueue.push(tile);
      this.gameState.systemDiscard();

      const currentCount = this.systemDiscardQueue.length;
      const isComplete = currentCount >= GAME_CONFIG.SYSTEM_DISCARD_COUNT;

      return {
        tile,
        currentCount,
        isComplete,
        // 如果系统还没出完，等待玩家响应
        waitingForResponse: !isComplete
      };
    }

    /**
   * 玩家响应系统出牌
   * @param {string} actionType - 操作类型（chi/peng/gang/hu/pass）
   * @param {Object} _actionData - 操作数据（预留参数）
   * @returns {Object} 响应结果
   */
    handlePlayerResponse(actionType, _actionData = {}) {
      const result = {
        success: false,
        actionType,
        nextState: null
      };

      switch (actionType) {
      case ACTION_TYPE.PASS:
      // 玩家选择过，系统继续出牌或切换回合
        result.success = true;
        result.nextState = this.getNextStateAfterPass();
        break;

      case ACTION_TYPE.CHI:
        result.success = this.gameState.canChi();
        if (result.success) {
          result.nextState = GAME_STATE.PLAYER_RESPONSE;
          result.needDiscard = true; // 吃完需要打一张牌
        }
        break;

      case ACTION_TYPE.PENG:
        result.success = true;
        result.nextState = GAME_STATE.PLAYER_RESPONSE;
        result.needDiscard = true; // 碰完需要打一张牌
        break;

      case ACTION_TYPE.GANG:
        result.success = true;
        result.nextState = GAME_STATE.PLAYER_TURN;
        result.needDraw = true; // 杠完需要摸一张牌
        result.needDiscard = true; // 然后打一张牌
        break;

      case ACTION_TYPE.HU:
        result.success = true;
        result.nextState = GAME_STATE.LEVEL_COMPLETE;
        result.isWin = true;
        break;

      default:
        console.error(`Unknown action type: ${actionType}`);
      }

      return result;
    }

    /**
   * 获取玩家过牌后的下一个状态
   * @returns {string} 下一个游戏状态
   */
    getNextStateAfterPass() {
      const discardCount = this.gameState.getState().systemDiscardCount;

      if (discardCount < GAME_CONFIG.SYSTEM_DISCARD_COUNT) {
      // 系统还没出完，继续系统回合
        return GAME_STATE.SYSTEM_TURN;
      }

      // 系统出完了，切换到玩家回合
      return GAME_STATE.PLAYER_TURN;
    }

    /**
   * 开始玩家回合
   */
    startPlayerTurn() {
      this.gameState.switchToPlayerTurn();
    }

    /**
   * 处理玩家摸牌后的操作
   * @param {string} actionType - 操作类型
   * @param {Object} _actionData - 操作数据（预留参数）
   * @returns {Object} 操作结果
   */
    handlePlayerAction(actionType, _actionData = {}) {
      const result = {
        success: false,
        actionType,
        nextState: null
      };

      switch (actionType) {
      case ACTION_TYPE.DISCARD:
      // 玩家出牌，准备进入下一回合
        result.success = true;
        result.nextState = GAME_STATE.SYSTEM_TURN;
        result.endTurn = true;
        break;

      case ACTION_TYPE.GANG:
      // 暗杠或加杠
        result.success = true;
        result.needDraw = true;
        result.needDiscard = true;
        result.nextState = GAME_STATE.PLAYER_TURN;
        break;

      case ACTION_TYPE.HU:
      // 自摸胡牌
        result.success = true;
        result.nextState = GAME_STATE.LEVEL_COMPLETE;
        result.isWin = true;
        break;

      default:
        console.error(`Unknown action type: ${actionType}`);
      }

      return result;
    }

    /**
   * 玩家出牌后处理
   */
    afterPlayerDiscard() {
    // 回合数+1，切换到系统回合
      this.gameState.nextRound();
      this.systemDiscardQueue = [];
    }

    /**
   * 检查游戏是否应该结束
   * @returns {Object} { shouldEnd: boolean, reason: string }
   */
    checkGameEnd() {
      const state = this.gameState.getState();

      // 达到最大回合数
      if (state.currentRound > state.maxRounds) {
        return {
          shouldEnd: true,
          reason: 'max_rounds',
          isWin: state.score >= state.targetScore
        };
      }

      // 牌库耗尽
      if (state.remainingTiles <= 0) {
        return {
          shouldEnd: true,
          reason: 'no_tiles',
          isWin: state.score >= state.targetScore
        };
      }

      return { shouldEnd: false };
    }

    /**
   * 结算当前回合
   * @param {Tile[]} handTiles - 玩家手牌
   * @returns {Object} 结算结果
   */
    settleRound(handTiles) {
    // 如果是最后回合，强制结算手牌
      if (this.gameState.isLastRound()) {
        return this.settleFinalHand(handTiles);
      }
      return { settled: false };
    }

    /**
   * 结算最终手牌
   * @param {Tile[]} handTiles - 玩家手牌
   * @returns {Object} 结算结果
   */
    settleFinalHand(handTiles) {
      let totalScore = 0;
      const details = [];

      handTiles.forEach(tile => {
        const score = tile.getScore();
        totalScore += score;
        details.push({
          tile: tile.getDisplayName(),
          score
        });
      });

      return {
        settled: true,
        totalScore,
        details
      };
    }

    /**
   * 获取当前回合信息
   * @returns {Object} 回合信息
   */
    getTurnInfo() {
      const state = this.gameState.getState();
      return {
        round: state.currentRound,
        maxRounds: state.maxRounds,
        remaining: state.maxRounds - state.currentRound,
        gameState: state.gameState,
        systemDiscardCount: state.systemDiscardCount,
        isPlayerTurn: state.gameState === GAME_STATE.PLAYER_TURN,
        isSystemTurn: state.gameState === GAME_STATE.SYSTEM_TURN,
        isResponsePhase: state.gameState === GAME_STATE.PLAYER_RESPONSE
      };
    }

    /**
   * 重置回合管理器
   */
    reset() {
      this.systemDiscardQueue = [];
      this.pendingAction = null;
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TurnManager };
  }
  global.TurnManager = TurnManager;

})(typeof window !== 'undefined' ? window : global);
