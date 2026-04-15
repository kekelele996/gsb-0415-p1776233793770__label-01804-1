/**
 * 游戏引擎
 * 整合所有游戏模块，控制游戏主流程
 */

(function(global) {
  const GAME_STATE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_STATE : global.GAME_STATE;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const GAME_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_CONFIG : global.GAME_CONFIG;
  const LEVEL_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').LEVEL_CONFIG : global.LEVEL_CONFIG;
  const Tile = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/Tile.js').Tile : global.Tile;
  const WinChecker = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/WinChecker.js').WinChecker : global.WinChecker;
  const ActionChecker = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/ActionChecker.js').ActionChecker : global.ActionChecker;
  const ScoreCalculator = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/ScoreCalculator.js').ScoreCalculator : global.ScoreCalculator;
  const GameStateManager = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../managers/GameStateManager.js').GameStateManager : global.GameStateManager;
  const TurnManager = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../managers/TurnManager.js').TurnManager : global.TurnManager;
  const AIController = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./AIController.js').AIController : global.AIController;
  const PlayerController = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./PlayerController.js').PlayerController : global.PlayerController;

  /**
 * 游戏引擎类
 * @class GameEngine
 */
  class GameEngine {
    constructor() {
    // 初始化各个管理器和控制器
      this.gameStateManager = new GameStateManager();
      this.turnManager = new TurnManager(this.gameStateManager);
      this.aiController = new AIController();
      this.playerController = new PlayerController();

      // 游戏数据
      this.currentSystemTile = null;  // 当前系统打出的牌
      this.systemDiscardedThisRound = []; // 本回合系统打出的牌
      this.allDiscardedTiles = [];    // 所有打出的牌

      // 事件回调
      this.eventCallbacks = new Map();

      // 绑定状态管理器事件
      this.setupEventListeners();
    }

    /**
   * 设置事件监听器
   */
    setupEventListeners() {
      this.gameStateManager.on('gameStateChange', (state) => {
        this.emit('gameStateChange', state);
      });

      this.gameStateManager.on('scoreChange', (data) => {
        this.emit('scoreChange', data);
      });

      this.gameStateManager.on('levelStart', (data) => {
        this.emit('levelStart', data);
      });

      this.gameStateManager.on('gameEnd', (data) => {
        this.emit('gameEnd', data);
      });

      // 监听达到目标分数事件
      this.gameStateManager.on('targetReached', (score) => {
        this.emit('targetReached', {
          score,
          targetScore: this.gameStateManager.getState().targetScore
        });
      });

      this.gameStateManager.on('roundChange', (round) => {
        this.emit('roundChange', round);
      });
    }

    /**
   * 注册事件回调
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
    on(event, callback) {
      if (!this.eventCallbacks.has(event)) {
        this.eventCallbacks.set(event, []);
      }
      this.eventCallbacks.get(event).push(callback);
    }

    /**
   * 触发事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
    emit(event, data) {
      if (this.eventCallbacks.has(event)) {
        this.eventCallbacks.get(event).forEach(cb => cb(data));
      }
    }

    /**
   * 开始新游戏
   * @param {number} level - 起始关卡
   */
    startGame(level = 1) {
    // 重置所有状态
      this.gameStateManager.reset();
      this.playerController.reset();
      this.allDiscardedTiles = [];
      this.systemDiscardedThisRound = [];

      // 初始化牌库
      this.aiController.initializeDeck();

      // 发初始手牌
      const initialHand = this.aiController.dealInitialHand(GAME_CONFIG.HAND_SIZE);
      this.playerController.setInitialHand(initialHand);

      // 开始关卡
      this.gameStateManager.startLevel(level);
      this.gameStateManager.setRemainingTiles(this.aiController.getRemainingCount());

      // 开始第一回合
      this.startSystemTurn();

      this.emit('gameStart', {
        level,
        handTiles: this.playerController.getHandTiles(),
        targetScore: LEVEL_CONFIG[level - 1]?.targetScore || LEVEL_CONFIG[0].targetScore
      });
    }

    /**
   * 开始系统回合
   */
    startSystemTurn() {
    // 清除选中状态（从玩家回合进入系统回合时）
      this.playerController.clearSelection();

      this.systemDiscardedThisRound = [];
      this.currentSystemTile = null;

      // 系统出第一张牌
      this.systemDiscardNext();
    }

    /**
   * 系统出下一张牌
   */
    systemDiscardNext() {
      const tile = this.aiController.discardOne();

      if (!tile) {
      // 牌库已空
        this.handleDeckEmpty();
        return;
      }

      this.currentSystemTile = tile;
      this.systemDiscardedThisRound.push(tile);
      this.gameStateManager.setRemainingTiles(this.aiController.getRemainingCount());

      // 确保没有自动选择的牌
      this.playerController.ensureNoAutoSelection();

      // 检查玩家可用的操作
      const availableActions = this.playerController.getAvailableActions(tile, {
        chiCount: this.gameStateManager.getState().chiCount,
        melds: this.playerController.getMelds(),
        isPlayerTurn: false
      });

      this.emit('systemDiscard', {
        tile,
        discardCount: this.systemDiscardedThisRound.length,
        maxDiscard: GAME_CONFIG.SYSTEM_DISCARD_COUNT,
        availableActions
      });

      // 切换到玩家响应状态
      this.gameStateManager.switchToPlayerResponse();
    }

    /**
   * 处理玩家响应
   * @param {string} actionType - 操作类型
   * @param {Object} actionData - 操作数据
   * @returns {Object} 操作结果
   */
    handlePlayerResponse(actionType, actionData = {}) {
      let result = {
        success: false,
        actionType
      };

      switch (actionType) {
      case ACTION_TYPE.PASS:
        result.success = true;
        this.handlePass();
        break;

      case ACTION_TYPE.CHI:
        result = this.handleChi(actionData.selectedTiles);
        break;

      case ACTION_TYPE.PENG:
        result = this.handlePeng();
        break;

      case ACTION_TYPE.GANG:
        result = this.handleGang();
        break;

      case ACTION_TYPE.HU:
        result = this.handleHu();
        break;

      default:
        result.error = '未知操作';
      }

      return result;
    }

    /**
   * 处理过牌
   */
    handlePass() {
    // 清除选中状态
      this.playerController.clearSelection();

      // 将当前牌加入弃牌堆
      if (this.currentSystemTile) {
        this.allDiscardedTiles.push(this.currentSystemTile);
      }

      // 检查系统是否还需要出牌
      if (this.systemDiscardedThisRound.length < GAME_CONFIG.SYSTEM_DISCARD_COUNT) {
      // 继续系统出牌
        this.systemDiscardNext();
      } else {
      // 系统出完，进入玩家回合
        this.startPlayerTurn();
      }

      this.emit('playerPass', {});
    }

    /**
   * 处理吃牌
   * @param {Tile[]} selectedTiles - 选中的手牌
   * @returns {Object} 操作结果
   */
    handleChi(selectedTiles) {
      if (!this.gameStateManager.canChi()) {
        return { success: false, error: '吃牌次数已用完' };
      }

      const result = this.playerController.executeChi(selectedTiles, this.currentSystemTile);

      if (result.success) {
        this.gameStateManager.incrementChiCount();
        this.gameStateManager.addScore(result.score, '吃牌');
        this.currentSystemTile = null;

        this.emit('playerChi', {
          meld: result.meld,
          score: result.score
        });

        // 吃完需要等待玩家出牌
        this.emit('waitForDiscard', { reason: 'chi' });
      }

      return result;
    }

    /**
   * 处理碰牌
   * @returns {Object} 操作结果
   */
    handlePeng() {
      const result = this.playerController.executePeng(this.currentSystemTile);

      if (result.success) {
        this.gameStateManager.addScore(result.score, '碰牌');
        this.currentSystemTile = null;

        this.emit('playerPeng', {
          meld: result.meld,
          score: result.score
        });

        // 碰完需要等待玩家出牌
        this.emit('waitForDiscard', { reason: 'peng' });
      }

      return result;
    }

    /**
   * 处理杠牌（响应系统出牌时的明杠）
   * @returns {Object} 操作结果
   */
    handleGang() {
      const result = this.playerController.executeGang(this.currentSystemTile);

      if (result.success) {
        this.gameStateManager.addScore(result.score, '杠牌');
        this.currentSystemTile = null;

        // 杠完摸一张牌
        const drawnTile = this.aiController.drawTile();
        if (drawnTile) {
          this.playerController.addDrawnTile(drawnTile);
          this.gameStateManager.setRemainingTiles(this.aiController.getRemainingCount());
        }

        this.emit('playerGang', {
          meld: result.meld,
          score: result.score,
          drawnTile
        });

        // 杠完进入玩家回合（需要出牌）
        this.gameStateManager.switchToPlayerTurn();
        this.emit('waitForDiscard', { reason: 'gang' });
      }

      return result;
    }

    /**
   * 处理胡牌
   * @returns {Object} 操作结果
   */
    handleHu() {
      const handWithTarget = [...this.playerController.getHandTiles()];
      if (this.currentSystemTile) {
        handWithTarget.push(this.currentSystemTile);
      }

      const winResult = WinChecker.checkWin(handWithTarget, this.playerController.getMelds());

      if (!winResult.canWin) {
        return { success: false, error: '不满足胡牌条件' };
      }

      const huResult = this.playerController.executeHu(winResult);
      this.gameStateManager.addScore(huResult.score, '胡牌');

      this.emit('playerHu', {
        score: huResult.score,
        scoreDetails: huResult.scoreDetails,
        patterns: huResult.patterns,
        fanTypes: huResult.fanTypes
      });

      // 胡牌后结束关卡
      this.endLevel(true);

      return { success: true, ...huResult };
    }

    /**
   * 开始玩家回合
   */
    startPlayerTurn() {
    // 清除选中状态（从响应阶段进入玩家回合时）
      this.playerController.clearSelection();

      // 玩家摸牌
      const drawnTile = this.aiController.drawTile();

      if (!drawnTile) {
        this.handleDeckEmpty();
        return;
      }

      this.playerController.addDrawnTile(drawnTile);
      this.gameStateManager.switchToPlayerTurn();
      this.gameStateManager.setRemainingTiles(this.aiController.getRemainingCount());

      // 检查自摸胡牌
      const winResult = WinChecker.checkWin(
        this.playerController.getHandTiles(),
        this.playerController.getMelds()
      );

      // 检查暗杠
      const anGangOptions = ActionChecker.getAnGangCombinations(
        this.playerController.getHandTiles()
      );

      this.emit('playerTurnStart', {
        drawnTile,
        handTiles: this.playerController.getHandTiles(),
        canHu: winResult.canWin,
        huResult: winResult,
        anGangOptions
      });
    }

    /**
   * 处理玩家出牌
   * @param {Tile} tile - 要打出的牌
   * @returns {Object} 出牌结果
   */
    handlePlayerDiscard(tile) {
      const result = this.playerController.discardTile(tile);

      if (result.success) {
        this.gameStateManager.addScore(result.score, '出牌');
        this.allDiscardedTiles.push(result.tile);

        this.emit('playerDiscard', {
          tile: result.tile,
          score: result.score,
          handTiles: this.playerController.getHandTiles()
        });

        // 检查是否达到最大回合
        if (this.gameStateManager.isLastRound()) {
          this.handleLastRound();
        } else {
        // 进入下一回合
          this.gameStateManager.nextRound();
          this.startSystemTurn();
        }
      }

      return result;
    }

    /**
   * 处理玩家暗杠
   * @param {Object} gangOption - 暗杠选项
   * @returns {Object} 操作结果
   */
    handlePlayerAnGang(gangOption) {
      const result = this.playerController.executeAnGang(gangOption.tiles);

      if (result.success) {
        this.gameStateManager.addScore(result.score, '暗杠');

        // 摸一张牌
        const drawnTile = this.aiController.drawTile();
        if (drawnTile) {
          this.playerController.addDrawnTile(drawnTile);
          this.gameStateManager.setRemainingTiles(this.aiController.getRemainingCount());
        }

        this.emit('playerAnGang', {
          meld: result.meld,
          score: result.score,
          drawnTile,
          handTiles: this.playerController.getHandTiles()
        });
      }

      return result;
    }

    /**
   * 处理玩家自摸胡牌
   * @returns {Object} 操作结果
   */
    handlePlayerSelfHu() {
      const winResult = WinChecker.checkWin(
        this.playerController.getHandTiles(),
        this.playerController.getMelds()
      );

      if (!winResult.canWin) {
        return { success: false, error: '不满足胡牌条件' };
      }

      const huResult = this.playerController.executeHu(winResult);
      this.gameStateManager.addScore(huResult.score, '自摸胡牌');

      this.emit('playerSelfHu', {
        score: huResult.score,
        scoreDetails: huResult.scoreDetails,
        patterns: huResult.patterns,
        fanTypes: huResult.fanTypes
      });

      this.endLevel(true);

      return { success: true, ...huResult };
    }

    /**
   * 处理最后回合
   */
    handleLastRound() {
    // 结算剩余手牌
      const handScore = this.playerController.calculateHandScore();
      this.gameStateManager.addScore(handScore, '手牌结算');

      const state = this.gameStateManager.getState();
      const isWin = state.score >= state.targetScore;

      this.emit('lastRoundSettle', {
        handScore,
        totalScore: state.score,
        targetScore: state.targetScore,
        isWin
      });

      this.endLevel(isWin);
    }

    /**
   * 处理牌库耗尽
   */
    handleDeckEmpty() {
    // 结算剩余手牌
      const handScore = this.playerController.calculateHandScore();
      this.gameStateManager.addScore(handScore, '手牌结算');

      const state = this.gameStateManager.getState();
      const isWin = state.score >= state.targetScore;

      this.emit('deckEmpty', {
        handScore,
        totalScore: state.score,
        targetScore: state.targetScore,
        isWin
      });

      this.endLevel(isWin);
    }

    /**
   * 结束当前关卡
   * @param {boolean} isWin - 是否胜利
   */
    endLevel(isWin) {
      this.gameStateManager.endGame(isWin);

      const state = this.gameStateManager.getState();
      const rating = ScoreCalculator.getLevelRating(state.score, state.targetScore);

      this.emit('levelEnd', {
        isWin,
        level: state.currentLevel,
        score: state.score,
        targetScore: state.targetScore,
        rating
      });
    }

    /**
   * 进入下一关
   */
    nextLevel() {
      const currentLevel = this.gameStateManager.getState().currentLevel;
      const nextLevel = currentLevel + 1;

      if (nextLevel > LEVEL_CONFIG.length) {
        this.emit('gameComplete', { finalLevel: currentLevel });
        return;
      }

      this.startGame(nextLevel);
    }

    /**
   * 重新开始当前关
   */
    restartLevel() {
      const currentLevel = this.gameStateManager.getState().currentLevel;
      this.startGame(currentLevel);
    }

    /**
   * 重新开始游戏
   */
    restartGame() {
      this.startGame(1);
    }

    /**
   * 获取当前游戏状态
   * @returns {Object}
   */
    getGameState() {
      const state = this.gameStateManager.getState();

      // 计算当前可用的操作
      let availableActions = { chi: [], peng: false, gang: false, hu: false, anGang: [] };
      if (state.gameState === GAME_STATE.PLAYER_RESPONSE && this.currentSystemTile) {
        availableActions = this.playerController.getAvailableActions(this.currentSystemTile, {
          chiCount: state.chiCount,
          melds: this.playerController.getMelds(),
          isPlayerTurn: false
        });
      } else if (state.gameState === GAME_STATE.PLAYER_TURN) {
        // 玩家回合状态：检查暗杠和自摸
        const winResult = WinChecker.checkWin(
          this.playerController.getHandTiles(),
          this.playerController.getMelds()
        );
        const anGangOptions = ActionChecker.getAnGangCombinations(
          this.playerController.getHandTiles()
        );
        availableActions = {
          anGang: anGangOptions,
          hu: winResult.canWin,
          huResult: winResult
        };
      }

      return {
        ...state,
        handTiles: this.playerController.getHandTiles(),
        melds: this.playerController.getMelds(),
        currentSystemTile: this.currentSystemTile,
        systemDiscardedThisRound: this.systemDiscardedThisRound,
        allDiscardedTiles: this.allDiscardedTiles,
        remainingTiles: this.aiController.getRemainingCount(),
        availableActions
      };
    }

    /**
   * 暂停游戏
   */
    pause() {
      this.emit('gamePause', this.getGameState());
    }

    /**
   * 继续游戏
   */
    resume() {
      this.emit('gameResume', this.getGameState());
    }

    /**
   * 保存游戏
   * @returns {string} 序列化的游戏数据
   */
    saveGame() {
      return JSON.stringify({
        gameState: this.gameStateManager.serialize(),
        aiController: this.aiController.serialize(),
        playerController: this.playerController.serialize(),
        currentSystemTile: this.currentSystemTile?.toJSON(),
        systemDiscardedThisRound: this.systemDiscardedThisRound.map(t => t.toJSON()),
        allDiscardedTiles: this.allDiscardedTiles.map(t => t.toJSON())
      });
    }

    /**
   * 加载游戏
   * @param {string} data - 序列化的游戏数据
   */
    loadGame(data) {
      try {
        const parsed = JSON.parse(data);

        this.gameStateManager.deserialize(parsed.gameState);
        this.aiController.deserialize(parsed.aiController, Tile);
        this.playerController.deserialize(parsed.playerController, Tile);

        if (parsed.currentSystemTile) {
          this.currentSystemTile = Tile.fromJSON(parsed.currentSystemTile);
        }

        this.systemDiscardedThisRound = parsed.systemDiscardedThisRound.map(t => Tile.fromJSON(t));
        this.allDiscardedTiles = parsed.allDiscardedTiles.map(t => Tile.fromJSON(t));

        this.emit('gameLoaded', this.getGameState());
      } catch (error) {
        console.error('Failed to load game:', error);
        throw error;
      }
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GameEngine };
  }
  global.GameEngine = GameEngine;

})(typeof window !== 'undefined' ? window : global);
