/**
 * 玩家控制器
 * 处理玩家的所有操作
 */

(function(global) {
  const TileSet = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/TileSet.js').TileSet : global.TileSet;
  const ActionChecker = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/ActionChecker.js').ActionChecker : global.ActionChecker;
  const ScoreCalculator = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/ScoreCalculator.js').ScoreCalculator : global.ScoreCalculator;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const MELD_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').MELD_TYPE : global.MELD_TYPE;

  /**
 * 玩家控制器类
 * @class PlayerController
 */
  class PlayerController {
    constructor() {
      this.handTiles = [];      // 手牌
      this.melds = [];          // 已吃碰杠的牌组
      this.selectedTiles = [];  // 当前选中的牌
      this.drawnTile = null;    // 刚摸到的牌
    }

    /**
   * 设置初始手牌
   * @param {Tile[]} tiles - 初始手牌
   */
    setInitialHand(tiles) {
      this.handTiles = TileSet.sortTiles(tiles);
      this.melds = [];
      this.selectedTiles = [];
      this.drawnTile = null;
    }

    /**
   * 获取手牌
   * @returns {Tile[]}
   */
    getHandTiles() {
      return [...this.handTiles];
    }

    /**
   * 获取手牌数量
   * @returns {number}
   */
    getHandCount() {
      return this.handTiles.length;
    }

    /**
   * 获取已亮出的牌组
   * @returns {Object[]}
   */
    getMelds() {
      return [...this.melds];
    }

    /**
   * 添加摸到的牌到手牌
   * @param {Tile} tile - 摸到的牌
   */
    addDrawnTile(tile) {
      this.drawnTile = tile;
      this.handTiles.push(tile);
      this.sortHand();
    }

    /**
   * 对手牌排序
   * 保持选择状态的一致性
   */
    sortHand() {
    // 保存当前选中牌的ID
      const selectedIds = this.selectedTiles.map(tile => tile.id);

      // 排序手牌
      this.handTiles = TileSet.sortTiles(this.handTiles);

      // 重新同步选择状态
      this.selectedTiles = [];
      this.handTiles.forEach(tile => {
        if (selectedIds.includes(tile.id)) {
          tile.isSelected = true;
          this.selectedTiles.push(tile);
        } else {
          tile.isSelected = false;
        }
      });
    }

    /**
   * 选择一张牌（用于吃牌模式）
   * @param {Tile} tile - 要选择的牌
   * @returns {boolean} 是否成功选择
   */
    selectTile(tile) {
    // 使用 id 比较而不是 isSame，避免 instanceof 问题
      const found = this.handTiles.find(t => t.id === tile.id);

      if (found) {
      // 切换选择状态
        found.isSelected = !found.isSelected;

        if (found.isSelected) {
        // 添加到选中列表
          this.selectedTiles.push(found);
          console.log('选中牌:', found.getDisplayName ? found.getDisplayName() : found.id, '当前选中数:', this.selectedTiles.length);
        } else {
        // 从选中列表移除
          this.selectedTiles = this.selectedTiles.filter(t => t.id !== found.id);
          console.log('取消选中:', found.getDisplayName ? found.getDisplayName() : found.id, '当前选中数:', this.selectedTiles.length);
        }
        return true;
      }
      return false;
    }

    /**
   * 清除所有选择
   */
    clearSelection() {
      this.handTiles.forEach(tile => tile.isSelected = false);
      this.selectedTiles = [];
    }

    /**
   * 确保没有自动选择的牌（防止意外的自动选择）
   */
    ensureNoAutoSelection() {
      let hasAutoSelected = false;
      this.handTiles.forEach(tile => {
      // 使用 id 比较而不是对象引用比较
        const isInSelectedTiles = this.selectedTiles.some(t => t.id === tile.id);
        if (tile.isSelected && !isInSelectedTiles) {
          tile.isSelected = false;
          hasAutoSelected = true;
        }
      });

      // 同步 selectedTiles 数组 - 使用 id 确保一致性
      this.selectedTiles = this.handTiles.filter(tile => tile.isSelected);

      return hasAutoSelected;
    }

    /**
   * 出牌
   * @param {Tile} tile - 要打出的牌
   * @returns {Object} { success: boolean, tile: Tile, score: number }
   */
    discardTile(tile) {
      const index = this.handTiles.findIndex(t => t.isSame(tile));

      if (index === -1) {
        return { success: false, error: '手牌中没有这张牌' };
      }

      const discarded = this.handTiles.splice(index, 1)[0];
      const score = ScoreCalculator.calculateDiscardScore(discarded);

      this.clearSelection();
      this.drawnTile = null;

      return {
        success: true,
        tile: discarded,
        score
      };
    }

    /**
   * 执行吃牌
   * @param {Tile[]} handTilesToUse - 用于吃牌的两张手牌
   * @param {Tile} targetTile - 要吃的牌（系统打出的）
   * @returns {Object} 吃牌结果
   */
    executeChi(handTilesToUse, targetTile) {
    // 验证吃牌合法性
      if (!ActionChecker.validateChi(handTilesToUse, targetTile)) {
        return { success: false, error: '吃牌组合不合法' };
      }

      // 从手牌中移除用于吃牌的牌
      handTilesToUse.forEach(tile => {
        const index = this.handTiles.findIndex(t => t.isSame(tile));
        if (index !== -1) {
          this.handTiles.splice(index, 1);
        }
      });

      // 创建吃牌组合
      const meld = {
        type: MELD_TYPE.SHUNZI,
        tiles: [...handTilesToUse, targetTile].sort((a, b) => a.getSortKey() - b.getSortKey()),
        actionType: ACTION_TYPE.CHI,
        isRevealed: true
      };

      this.melds.push(meld);
      this.clearSelection();

      const score = ScoreCalculator.calculateChiScore();

      return {
        success: true,
        meld,
        score,
        needDiscard: true
      };
    }

    /**
   * 执行碰牌
   * @param {Tile} targetTile - 要碰的牌（系统打出的）
   * @returns {Object} 碰牌结果
   */
    executePeng(targetTile) {
    // 获取用于碰牌的手牌
      const pengTiles = ActionChecker.getPengTiles(this.handTiles, targetTile);

      if (pengTiles.length < 2) {
        return { success: false, error: '手牌中没有足够的牌来碰' };
      }

      // 从手牌中移除
      pengTiles.forEach(tile => {
        const index = this.handTiles.findIndex(t => t.isSame(tile));
        if (index !== -1) {
          this.handTiles.splice(index, 1);
        }
      });

      // 创建碰牌组合
      const meld = {
        type: MELD_TYPE.KEZI,
        tiles: [...pengTiles, targetTile],
        actionType: ACTION_TYPE.PENG,
        isRevealed: true
      };

      this.melds.push(meld);
      this.clearSelection();

      const score = ScoreCalculator.calculatePengScore();

      return {
        success: true,
        meld,
        score,
        needDiscard: true
      };
    }

    /**
   * 执行杠牌（明杠）
   * @param {Tile} targetTile - 要杠的牌（系统打出的）
   * @returns {Object} 杠牌结果
   */
    executeGang(targetTile) {
    // 获取用于杠牌的手牌
      const gangTiles = ActionChecker.getGangTiles(this.handTiles, targetTile);

      if (gangTiles.length < 3) {
        return { success: false, error: '手牌中没有足够的牌来杠' };
      }

      // 从手牌中移除
      gangTiles.forEach(tile => {
        const index = this.handTiles.findIndex(t => t.isSame(tile));
        if (index !== -1) {
          this.handTiles.splice(index, 1);
        }
      });

      // 创建杠牌组合
      const meld = {
        type: MELD_TYPE.GANGZI,
        tiles: [...gangTiles, targetTile],
        actionType: ACTION_TYPE.GANG,
        isRevealed: true,
        isAnGang: false
      };

      this.melds.push(meld);
      this.clearSelection();

      const score = ScoreCalculator.calculateGangScore();

      return {
        success: true,
        meld,
        score,
        needDraw: true,    // 杠完需要摸牌
        needDiscard: true  // 然后需要出牌
      };
    }

    /**
   * 执行暗杠
   * @param {Tile[]} tiles - 4张相同的手牌
   * @returns {Object} 暗杠结果
   */
    executeAnGang(tiles) {
      if (tiles.length !== 4) {
        return { success: false, error: '暗杠需要4张相同的牌' };
      }

      // 验证4张牌是否相同
      const first = tiles[0];
      if (!tiles.every(t => t.equals(first))) {
        return { success: false, error: '4张牌必须相同' };
      }

      // 从手牌中移除
      tiles.forEach(tile => {
        const index = this.handTiles.findIndex(t => t.isSame(tile));
        if (index !== -1) {
          this.handTiles.splice(index, 1);
        }
      });

      // 创建暗杠组合
      const meld = {
        type: MELD_TYPE.GANGZI,
        tiles: tiles,
        actionType: ACTION_TYPE.GANG,
        isRevealed: false, // 暗杠不完全亮出
        isAnGang: true
      };

      this.melds.push(meld);
      this.clearSelection();

      const score = ScoreCalculator.calculateGangScore();

      return {
        success: true,
        meld,
        score,
        needDraw: true,
        needDiscard: true
      };
    }

    /**
   * 执行加杠
   * @param {Tile} tile - 要加杠的牌
   * @returns {Object} 加杠结果
   */
    executeAddGang(tile) {
    // 找到对应的碰牌组
      const meldIndex = this.melds.findIndex(m =>
        m.type === MELD_TYPE.KEZI && m.tiles[0].equals(tile)
      );

      if (meldIndex === -1) {
        return { success: false, error: '没有可以加杠的碰牌' };
      }

      // 从手牌中移除
      const index = this.handTiles.findIndex(t => t.isSame(tile));
      if (index === -1) {
        return { success: false, error: '手牌中没有这张牌' };
      }

      this.handTiles.splice(index, 1);

      // 更新碰牌为杠牌
      this.melds[meldIndex].type = MELD_TYPE.GANGZI;
      this.melds[meldIndex].tiles.push(tile);
      this.melds[meldIndex].isAddGang = true;

      this.clearSelection();

      const score = ScoreCalculator.calculateGangScore();

      return {
        success: true,
        meld: this.melds[meldIndex],
        score,
        needDraw: true,
        needDiscard: true
      };
    }

    /**
   * 获取当前可用的操作
   * @param {Tile} targetTile - 目标牌
   * @param {Object} gameState - 游戏状态
   * @returns {Object} 可用操作
   */
    getAvailableActions(targetTile, gameState) {
      return ActionChecker.getAvailableActions(this.handTiles, targetTile, gameState);
    }

    /**
   * 检查是否可以胡牌
   * @param {Tile} [newTile] - 新摸到的牌（可选）
   * @param {Object} WinCheckerModule - WinChecker模块（动态导入）
   * @returns {Object} 胡牌检查结果
   */
    checkHu(newTile = null, WinCheckerModule = null) {
      const tilesToCheck = newTile
        ? [...this.handTiles, newTile]
        : this.handTiles;

      // 使用传入的模块或延迟导入
      if (WinCheckerModule) {
        return WinCheckerModule.checkWin(tilesToCheck, this.melds);
      }
      // 返回默认结果，实际使用时应传入 WinChecker
      return { canWin: false };
    }

    /**
   * 执行胡牌
   * @param {Object} winResult - 胡牌判定结果
   * @returns {Object} 胡牌结果
   */
    executeHu(winResult) {
      const scoreResult = ScoreCalculator.calculateHuScore(winResult);

      return {
        success: true,
        score: scoreResult.totalScore,
        scoreDetails: scoreResult,
        patterns: winResult.patterns,
        fanTypes: winResult.fanTypes
      };
    }

    /**
   * 计算当前手牌总分
   * @returns {number}
   */
    calculateHandScore() {
      return ScoreCalculator.calculateHandScore(this.handTiles);
    }

    /**
   * 序列化玩家状态
   * @returns {Object}
   */
    serialize() {
      return {
        handTiles: this.handTiles.map(t => t.toJSON()),
        melds: this.melds.map(m => ({
          ...m,
          tiles: m.tiles.map(t => t.toJSON())
        })),
        drawnTile: this.drawnTile ? this.drawnTile.toJSON() : null
      };
    }

    /**
   * 从序列化数据恢复
   * @param {Object} data - 序列化数据
   * @param {Function} TileClass - Tile类引用
   */
    deserialize(data, TileClass) {
      if (data.handTiles) {
        this.handTiles = data.handTiles.map(t => TileClass.fromJSON(t));
      }
      if (data.melds) {
        this.melds = data.melds.map(m => ({
          ...m,
          tiles: m.tiles.map(t => TileClass.fromJSON(t))
        }));
      }
      if (data.drawnTile) {
        this.drawnTile = TileClass.fromJSON(data.drawnTile);
      }
    }

    /**
   * 重置玩家状态
   */
    reset() {
      this.handTiles = [];
      this.melds = [];
      this.selectedTiles = [];
      this.drawnTile = null;
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PlayerController };
  }
  global.PlayerController = PlayerController;

})(typeof window !== 'undefined' ? window : global);
