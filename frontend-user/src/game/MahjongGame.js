/**
 * 麻将闯关游戏主类
 * 整合游戏引擎、UI管理器和存储管理器
 */

(function(global) {
  const GameEngine = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./GameEngine.js').GameEngine : global.GameEngine;
  const UIManager = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../ui/UIManager.js').UIManager : global.UIManager;
  const AnimationManager = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../ui/AnimationManager.js').AnimationManager : global.AnimationManager;
  const StorageManager = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../managers/StorageManager.js').StorageManager : global.StorageManager;
  const GAME_STATE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_STATE : global.GAME_STATE;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const UI_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').UI_CONFIG : global.UI_CONFIG;

  /**
 * 麻将闯关游戏主类
 * @class MahjongGame
 */
  class MahjongGame {
  /**
   * 构造函数
   * @param {HTMLCanvasElement} canvas - Canvas元素
   * @param {Object} options - 游戏选项
   */
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.options = {
        autoSave: true,
        ...options
      };

      // 初始化各个模块
      this.gameEngine = new GameEngine();
      this.uiManager = new UIManager(canvas);
      this.animationManager = new AnimationManager();
      this.storageManager = new StorageManager();

      // 游戏状态
      this.isRunning = false;
      this.isPaused = false;
      this.lastRenderTime = 0;

      // 当前等待玩家响应的数据
      this.pendingAction = null;
      this.availableActions = {};

      // 防止重复点击的标志
      this.isProcessingAction = false;

      // 暗杠选择状态
      this.selectingAnGang = false;
      this.anGangOptions = [];

      // 是否已经显示过关提示（避免重复提示）
      this.hasShownTargetReached = false;

      // 设置事件处理
      this.setupEventHandlers();
      this.setupUICallbacks();
    }

    /**
   * 设置游戏引擎事件处理
   */
    setupEventHandlers() {
    // 游戏开始
      this.gameEngine.on('gameStart', (data) => {
        console.log('游戏开始:', data);
        // 重置过关提示标志
        this.hasShownTargetReached = false;
        this.render();
      });

      // 系统出牌
      this.gameEngine.on('systemDiscard', async (data) => {
        console.log('系统出牌:', data.tile.getDisplayName());

        // 动画期间禁止操作
        this.isProcessingAction = true;

        // 播放出牌动画
        await this.playSystemDiscardAnimation(data);

        // 更新可用操作
        this.availableActions = data.availableActions;
        this.pendingAction = data.tile;

        // 动画结束后允许操作
        this.isProcessingAction = false;

        this.render();
      });

      // 等待玩家出牌
      this.gameEngine.on('waitForDiscard', (data) => {
        console.log('等待玩家出牌:', data.reason);
        this.render();
      });

      // 玩家回合开始
      this.gameEngine.on('playerTurnStart', async (data) => {
        console.log('玩家回合开始，摸到:', data.drawnTile?.getDisplayName());

        // 播放摸牌动画
        if (data.drawnTile) {
          await this.playDrawAnimation(data.drawnTile);
        }

        // 更新可用操作
        this.availableActions = {
          anGang: data.anGangOptions,
          hu: data.canHu,
          huResult: data.huResult
        };

        this.render();
      });

      // 玩家操作事件
      this.gameEngine.on('playerChi', (data) => {
        console.log('玩家吃牌，得分:', data.score);
        this.playActionAnimation('chi', data);
        this.render();
      });

      this.gameEngine.on('playerPeng', (data) => {
        console.log('玩家碰牌，得分:', data.score);
        this.playActionAnimation('peng', data);
        this.render();
      });

      this.gameEngine.on('playerGang', (data) => {
        console.log('玩家杠牌，得分:', data.score);
        this.playActionAnimation('gang', data);
        this.render();
      });

      this.gameEngine.on('playerAnGang', (data) => {
        console.log('玩家暗杠，得分:', data.score);
        this.playActionAnimation('gang', data);
        this.render();
      });

      this.gameEngine.on('playerHu', (data) => {
        console.log('玩家胡牌！得分:', data.score);
        this.playWinAnimation(data);
      });

      this.gameEngine.on('playerSelfHu', (data) => {
        console.log('玩家自摸胡牌！得分:', data.score);
        this.playWinAnimation(data);
      });

      this.gameEngine.on('playerDiscard', (data) => {
        console.log('玩家出牌:', data.tile.getDisplayName(), '得分:', data.score);

        // 确保出牌后清除所有选择状态
        this.gameEngine.playerController.clearSelection();
        this.gameEngine.playerController.handTiles.forEach(tile => {
          tile.isSelected = false;
        });

        this.playScoreAnimation(data.score);
        this.render();
      });

      // 分数变化
      this.gameEngine.on('scoreChange', (data) => {
        console.log('分数变化:', data);
        if (data.points > 0) {
          this.playScoreAnimation(data.points);
        }
      });

      // 达到目标分数
      this.gameEngine.on('targetReached', (data) => {
        console.log('达到目标分数:', data);
        // 只显示一次过关提示
        if (!this.hasShownTargetReached) {
          this.hasShownTargetReached = true;
          // 显示过关提示，让玩家选择是继续还是直接过关
          this.uiManager.showModal({
            title: '恭喜过关！',
            message: `得分: ${data.score} / ${data.targetScore}\n可以继续游戏争取更高分数`,
            buttons: [
              { label: '直接过关', action: 'endLevelNow', primary: true },
              { label: '继续游戏', action: 'continue', primary: false }
            ]
          });
        }
      });

      // 回合变化
      this.gameEngine.on('roundChange', (round) => {
        console.log('回合变化:', round);
        this.render();
      });

      // 关卡结束
      this.gameEngine.on('levelEnd', async (data) => {
        console.log('关卡结束:', data);

        // 保存记录
        await this.storageManager.saveLevelRecord(data.level, {
          score: data.score,
          isWin: data.isWin,
          rating: data.rating
        });

        // 显示结果界面
        if (data.isWin) {
          this.uiManager.showSuccessScreen(data);

          // 更新进度
          const progress = await this.storageManager.loadProgress();
          if (data.level >= progress.highestLevel) {
            progress.highestLevel = data.level + 1;
          }
          progress.totalScore += data.score;
          await this.storageManager.saveProgress(progress);
        } else {
          this.uiManager.showFailureScreen(data);
        }

        this.render();
      });

      // 游戏完成
      this.gameEngine.on('gameComplete', (_data) => {
        console.log('恭喜通关所有关卡！');
        this.uiManager.showModal({
          title: '🎊 恭喜通关！',
          message: '你已完成全部关卡，成为麻将大师！',
          buttons: [
            { label: '重新挑战', action: 'restartGame', primary: true }
          ]
        });
        this.render();
      });
    }

    /**
   * 设置UI回调
   */
    setupUICallbacks() {
    // 牌点击
      this.uiManager.onTileClick = (tileInfo) => {
        this.handleTileClick(tileInfo);
      };

      // 按钮点击
      this.uiManager.onButtonClick = (buttonId) => {
        this.handleButtonClick(buttonId);
      };

      // 模态框按钮点击
      this.uiManager.onModalButtonClick = (action) => {
        this.handleModalAction(action);
      };

      // 禁用按钮点击
      this.uiManager.onDisabledButtonClick = (buttonId, buttonLabel) => {
      // 只有在非处理中状态才显示提示
      // 避免在动画期间或操作处理中显示错误的"当前无法XX"提示
        if (!this.isProcessingAction) {
          this.uiManager.showToast(`当前无法${buttonLabel}`);
          this.render();
        }
      };

      // 提示消息隐藏后重绘
      this.uiManager.onToastHide = () => {
        this.render();
      };
    }

    /**
   * 处理牌点击
   * @param {Object} tileInfo - 牌信息
   */
    handleTileClick(tileInfo) {
    // 防止重复点击（300ms 内只处理一次）
      const now = Date.now();
      if (this._lastTileClickTime && now - this._lastTileClickTime < 300) {
        return;
      }
      this._lastTileClickTime = now;

      const state = this.gameEngine.getGameState();

      // 暗杠选择模式
      if (this.selectingAnGang && this.anGangOptions.length > 0) {
        this.handleAnGangSelection(tileInfo.tile);
        return;
      }

      // 玩家回合，点击出牌（直接出牌，不显示选择效果）
      if (state.gameState === GAME_STATE.PLAYER_TURN) {
        const result = this.gameEngine.handlePlayerDiscard(tileInfo.tile);
        if (result.success) {
        // 出牌成功后，确保清除所有选择状态
          this.gameEngine.playerController.clearSelection();
          this.gameEngine.playerController.handTiles.forEach(tile => {
            tile.isSelected = false;
          });
          this.render();
        }
      }
      // 响应阶段，选择用于吃牌的牌（牌向上移动表示选中）
      else if (state.gameState === GAME_STATE.PLAYER_RESPONSE) {
      // 切换选中状态
        const success = this.gameEngine.playerController.selectTile(tileInfo.tile);
        if (success) {
          this.render();
        }
      }
    }

    /**
     * 处理暗杠选择
     * @param {Tile} tile - 点击的牌
     */
    handleAnGangSelection(tile) {
      // 查找包含该牌的暗杠选项
      const selectedOption = this.anGangOptions.find(option =>
        option.some(t => t.suit === tile.suit && t.value === tile.value)
      );

      if (selectedOption) {
        // 执行暗杠
        const result = this.gameEngine.handlePlayerAnGang(selectedOption);
        if (result.success) {
          // 暗杠成功后，重新检查自摸和暗杠
          this.updatePlayerTurnAvailableActions();
        } else {
          this.uiManager.showToast(result.error || '暗杠失败');
        }
      } else {
        this.uiManager.showToast('请选择可以暗杠的牌组');
      }

      // 无论成功与否，都退出暗杠选择模式
      this.cancelAnGangSelection();
      this.render();
    }

    /**
     * 取消暗杠选择
     */
    cancelAnGangSelection() {
      this.selectingAnGang = false;
      this.anGangOptions = [];
      // 清除手牌选中状态
      this.gameEngine.playerController.handTiles.forEach(tile => {
        tile.isSelected = false;
      });
    }

    /**
   * 处理按钮点击
   * @param {string} buttonId - 按钮ID
   */
    handleButtonClick(buttonId) {
    // 防止重复点击
      if (this.isProcessingAction) {
        return;
      }

      const state = this.gameEngine.getGameState();

      // 玩家回合状态处理（暗杠、自摸）
      if (state.gameState === GAME_STATE.PLAYER_TURN) {
        this.handlePlayerTurnAction(buttonId);
        return;
      }

      if (state.gameState !== GAME_STATE.PLAYER_RESPONSE) {
      // 如果不在响应阶段，不显示错误提示，直接忽略
        return;
      }

      // 设置处理中标志
      this.isProcessingAction = true;

      try {
        switch (buttonId) {
        case ACTION_TYPE.PASS:
          this.gameEngine.handlePlayerResponse(ACTION_TYPE.PASS);
          break;

        case ACTION_TYPE.CHI: {
        // 获取可用的吃牌组合
          const gameState = this.gameEngine.getGameState();
          const chiCombos = gameState.availableActions?.chi || [];

          if (chiCombos.length === 0) {
            this.uiManager.showToast('当前无法吃牌');
            break;
          }

          // 获取选中的牌
          const selectedTiles = this.gameEngine.playerController.selectedTiles;

          if (selectedTiles.length === 2) {
          // 已选择2张牌，尝试吃牌
            const result = this.gameEngine.handlePlayerResponse(ACTION_TYPE.CHI, { selectedTiles });
            if (!result.success) {
              this.uiManager.showToast(result.error || '吃牌失败');
            }
          } else if (chiCombos.length === 1) {
          // 只有一种吃法，自动执行
            const combo = chiCombos[0];
            const result = this.gameEngine.handlePlayerResponse(ACTION_TYPE.CHI, {
              selectedTiles: combo.tiles
            });
            if (!result.success) {
              this.uiManager.showToast(result.error || '吃牌失败');
            }
          } else {
          // 有多种吃法，提示选择
            this.uiManager.showToast('请先选择2张手牌用于吃牌');
          }
          break;
        }

        case ACTION_TYPE.PENG:
          this.gameEngine.handlePlayerResponse(ACTION_TYPE.PENG);
          break;

        case ACTION_TYPE.GANG:
          this.gameEngine.handlePlayerResponse(ACTION_TYPE.GANG);
          break;

        case ACTION_TYPE.HU:
          this.gameEngine.handlePlayerResponse(ACTION_TYPE.HU);
          break;
        }

        this.render();
      } finally {
      // 延迟重置处理标志，防止快速连续点击
        setTimeout(() => {
          this.isProcessingAction = false;
        }, 300);
      }
    }

    /**
     * 处理玩家回合的操作（暗杠、自摸）
     * @param {string} buttonId - 按钮ID
     */
    handlePlayerTurnAction(buttonId) {
      // 设置处理中标志
      this.isProcessingAction = true;

      try {
        switch (buttonId) {
        case ACTION_TYPE.GANG: {
          // 暗杠
          const anGangOptions = this.availableActions?.anGang || [];
          if (anGangOptions.length === 0) {
            this.uiManager.showToast('当前无法暗杠');
            break;
          }

          // 如果已经在暗杠选择模式，再次点击则取消选择
          if (this.selectingAnGang) {
            this.cancelAnGangSelection();
            this.uiManager.showToast('已取消暗杠选择');
            break;
          }

          // 只有一个暗杠选项，直接执行
          if (anGangOptions.length === 1) {
            const result = this.gameEngine.handlePlayerAnGang(anGangOptions[0]);
            if (result.success) {
              // 暗杠成功后，重新检查自摸和暗杠
              this.updatePlayerTurnAvailableActions();
            } else {
              this.uiManager.showToast(result.error || '暗杠失败');
            }
          } else {
            // 多个暗杠选项，进入选择模式
            this.selectingAnGang = true;
            this.anGangOptions = anGangOptions;
            this.uiManager.showToast(`有${anGangOptions.length}组牌可以暗杠，请点击要杠的牌`);
          }
          break;
        }

        case ACTION_TYPE.HU: {
          // 自摸胡牌
          if (!this.availableActions?.hu) {
            this.uiManager.showToast('当前无法自摸');
            break;
          }

          const result = this.gameEngine.handlePlayerSelfHu();
          if (!result.success) {
            this.uiManager.showToast(result.error || '自摸失败');
          }
          break;
        }
        }

        this.render();
      } finally {
        // 延迟重置处理标志，防止快速连续点击
        setTimeout(() => {
          this.isProcessingAction = false;
        }, 300);
      }
    }

    /**
     * 更新玩家回合的可用操作（暗杠后重新检查）
     */
    updatePlayerTurnAvailableActions() {
      const WinChecker = (typeof require !== 'undefined' && typeof module !== 'undefined')
        ? require('../core/WinChecker.js').WinChecker : window.WinChecker;
      const ActionChecker = (typeof require !== 'undefined' && typeof module !== 'undefined')
        ? require('../core/ActionChecker.js').ActionChecker : window.ActionChecker;

      // 检查自摸胡牌
      const winResult = WinChecker.checkWin(
        this.gameEngine.playerController.getHandTiles(),
        this.gameEngine.playerController.getMelds()
      );

      // 检查暗杠
      const anGangOptions = ActionChecker.getAnGangCombinations(
        this.gameEngine.playerController.getHandTiles()
      );

      // 更新可用操作
      this.availableActions = {
        anGang: anGangOptions,
        hu: winResult.canWin,
        huResult: winResult
      };
    }

    /**
   * 处理模态框操作
   * @param {string} action - 操作类型
   */
    handleModalAction(action) {
      this.uiManager.hideModal();

      switch (action) {
      case 'nextLevel':
        this.gameEngine.nextLevel();
        break;

      case 'restartLevel':
        this.gameEngine.restartLevel();
        break;

      case 'restartGame':
        this.gameEngine.restartGame();
        break;

      case 'endLevelNow':
      // 直接过关
        this.gameEngine.endLevel(true);
        break;

      case 'continue':
      // 继续游戏
        break;

      case 'loadGame':
      // 加载存档
        this.loadSavedGame();
        break;

      case 'newGame':
      // 新游戏
        this.startNewGame(1);
        break;
      }

      this.render();
    }

    /**
   * 播放系统出牌动画
   * @param {Object} data - 出牌数据
   */
    async playSystemDiscardAnimation(_data) {
      await new Promise(resolve => setTimeout(resolve, UI_CONFIG.ANIMATION_DURATION));
    }

    /**
   * 播放摸牌动画
   * @param {Tile} tile - 摸到的牌
   */
    async playDrawAnimation(_tile) {
      await new Promise(resolve => setTimeout(resolve, UI_CONFIG.ANIMATION_DURATION / 2));
    }

    /**
   * 播放操作动画
   * @param {string} actionType - 操作类型
   * @param {Object} data - 操作数据
   */
    playActionAnimation(actionType, data) {
      this.playScoreAnimation(data.score);
    }

    /**
   * 播放胡牌动画
   * @param {Object} data - 胡牌数据
   */
    playWinAnimation(_data) {
      this.animationManager.createParticleEffect({
        x: this.canvas.width / 2,
        y: this.canvas.height / 2,
        count: 30,
        color: '#FFD700'
      });
    }

    /**
   * 播放分数动画
   * @param {number} score - 分数
   */
    playScoreAnimation(score) {
      this.animationManager.createScoreAnimation({
        score: `+${score}`,
        x: this.canvas.width / 2,
        y: 150,
        onUpdate: () => this.render()
      });
    }

    /**
   * 渲染游戏画面
   */
    render() {
    // 获取当前游戏状态
      const currentState = this.gameEngine.gameStateManager.getState();

      // 如果不是响应阶段，强制清除所有选择状态
      if (currentState.gameState !== GAME_STATE.PLAYER_RESPONSE) {
        this.gameEngine.playerController.clearSelection();
      }
      // 注意：在 PLAYER_RESPONSE 状态下，不要调用任何可能清除选择的方法

      // 获取游戏状态
      const state = this.gameEngine.getGameState();

      const renderData = {
        state: state,
        handTiles: state.handTiles,
        melds: state.melds,
        allDiscardedTiles: state.allDiscardedTiles,
        systemDiscardedThisRound: state.systemDiscardedThisRound,
        availableActions: state.availableActions || this.availableActions || {},
        canSelect: state.gameState === GAME_STATE.PLAYER_TURN ||
                 state.gameState === GAME_STATE.PLAYER_RESPONSE,
        selectingAnGang: this.selectingAnGang,
        anGangOptions: this.anGangOptions
      };

      this.uiManager.render(renderData);
    }

    /**
   * 开始游戏
   * @param {number} level - 起始关卡
   */
    async start(level = 1) {
    // 检查是否有存档
      const hasSaved = await this.storageManager.hasSavedGame();

      if (hasSaved) {
      // 询问是否继续
        this.uiManager.showModal({
          title: '发现存档',
          message: '是否继续上次的游戏？',
          buttons: [
            { label: '继续', action: 'loadGame', primary: true },
            { label: '新游戏', action: 'newGame', primary: false }
          ]
        });

        // 等待用户选择
        return;
      }

      this.startNewGame(level);
    }

    /**
   * 开始新游戏
   * @param {number} level - 起始关卡
   */
    startNewGame(level = 1) {
      this.isRunning = true;
      this.gameEngine.startGame(level);
      this.gameLoop();
    }

    /**
   * 加载存档
   */
    async loadSavedGame() {
      const saved = await this.storageManager.loadSavedGame();
      if (saved) {
        this.gameEngine.loadGame(saved.data);
        this.isRunning = true;
        this.render();
        this.gameLoop();
      }
    }

    /**
   * 保存游戏
   */
    async saveGame() {
      const saveData = this.gameEngine.saveGame();
      await this.storageManager.saveGame(saveData);
    }

    /**
   * 游戏主循环
   */
    gameLoop() {
      if (!this.isRunning || this.isPaused) return;

      const currentTime = performance.now();
      const deltaTime = currentTime - this.lastRenderTime;

      // 限制帧率在60fps
      if (deltaTime >= 1000 / 60) {
        this.lastRenderTime = currentTime;
        this.render();
      }

      requestAnimationFrame(() => this.gameLoop());
    }

    /**
   * 暂停游戏
   */
    pause() {
      this.isPaused = true;
      this.gameEngine.pause();

      if (this.options.autoSave) {
        this.saveGame();
      }
    }

    /**
   * 继续游戏
   */
    resume() {
      this.isPaused = false;
      this.gameEngine.resume();
      this.gameLoop();
    }

    /**
   * 停止游戏
   */
    stop() {
      this.isRunning = false;
      this.isPaused = false;
    }

    /**
   * 获取游戏进度
   * @returns {Promise<Object>}
   */
    async getProgress() {
      return this.storageManager.loadProgress();
    }

    /**
   * 重置游戏进度
   */
    async resetProgress() {
      await this.storageManager.clearAll();
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MahjongGame };
  }
  global.MahjongGame = MahjongGame;

})(typeof window !== 'undefined' ? window : global);
