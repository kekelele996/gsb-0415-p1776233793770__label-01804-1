/**
 * UI管理器
 * 管理所有界面元素的绘制和交互
 */

(function(global) {
  const UI_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').UI_CONFIG : global.UI_CONFIG;
  const COLORS = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').COLORS : global.COLORS;
  const GAME_STATE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').GAME_STATE : global.GAME_STATE;
  const ACTION_TYPE = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').ACTION_TYPE : global.ACTION_TYPE;
  const TileRenderer = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('./TileRenderer.js').TileRenderer : global.TileRenderer;

  /**
 * 获取设备像素比（兼容微信小游戏和浏览器）
 * @returns {number}
 */
  function getDevicePixelRatio() {
    if (typeof wx !== 'undefined' && wx.getSystemInfoSync) {
      return wx.getSystemInfoSync().pixelRatio || 1;
    }
    if (typeof window !== 'undefined') {
      return window.devicePixelRatio || 1;
    }
    return 1;
  }

  /**
 * UI管理器类
 * @class UIManager
 */
  class UIManager {
  /**
   * 构造函数
   * @param {HTMLCanvasElement} canvas - Canvas元素
   */
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.tileRenderer = new TileRenderer(this.ctx);

      // 获取设备像素比和显示尺寸（兼容微信小游戏）
      this.dpr = getDevicePixelRatio();

      // 更新尺寸
      this.updateSize();

      // 交互状态
      this.handTilePositions = [];
      this.buttonStates = {};
      this.modalVisible = false;
      this.modalData = null;

      // 提示消息
      this.toastMessage = null;
      this.toastTimer = null;

      // 动画队列
      this.animations = [];

      // 设置事件监听
      this.setupEventListeners();

      // 监听窗口尺寸变化
      this.setupResizeListener();
    }

    /**
   * 更新尺寸和布局
   */
    updateSize() {
      this.dpr = getDevicePixelRatio();

      // 浏览器环境：优先使用 canvas 的 CSS 显示尺寸
      const styleWidth = this.canvas.style && this.canvas.style.width ? parseInt(this.canvas.style.width) : 0;
      const styleHeight = this.canvas.style && this.canvas.style.height ? parseInt(this.canvas.style.height) : 0;

      if (styleWidth > 0 && styleHeight > 0) {
      // 使用 CSS 设置的尺寸（浏览器环境）
        this.width = styleWidth;
        this.height = styleHeight;
      } else if (typeof wx !== 'undefined' && wx.getSystemInfoSync && typeof window === 'undefined') {
      // 纯微信小游戏环境
        const systemInfo = wx.getSystemInfoSync();
        this.dpr = systemInfo.pixelRatio || 1;
        this.width = systemInfo.windowWidth;
        this.height = systemInfo.windowHeight;
      } else {
      // 回退：使用 canvas 物理尺寸除以 dpr
        this.width = this.canvas.width / this.dpr;
        this.height = this.canvas.height / this.dpr;
      }

      // 确保尺寸有效
      if (!this.width || this.width <= 0) this.width = 375;
      if (!this.height || this.height <= 0) this.height = 667;

      // 重新计算布局
      this.layout = this.calculateLayout();

      // 更新 TileRenderer 的上下文
      this.tileRenderer = new TileRenderer(this.ctx);
    }

    /**
   * 设置窗口尺寸变化监听
   */
    setupResizeListener() {
    // 兼容微信小游戏和浏览器环境
      if (typeof window !== 'undefined' && window.addEventListener) {
      // 使用防抖处理 resize 事件
        let resizeTimeout;
        window.addEventListener('resize', () => {
          clearTimeout(resizeTimeout);
          resizeTimeout = setTimeout(() => {
            this.updateSize();
            // 触发重绘回调
            if (this.onResize) {
              this.onResize();
            }
          }, 100);
        });
      }
    // 微信小游戏环境不需要监听 resize，因为屏幕尺寸固定
    }

    /**
   * 显示提示消息
   * @param {string} message - 提示内容
   * @param {number} duration - 显示时长（毫秒）
   */
    showToast(message, duration = 1500) {
      this.toastMessage = message;

      // 清除之前的定时器
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
      }

      // 设置自动隐藏
      this.toastTimer = setTimeout(() => {
        this.toastMessage = null;
        this.toastTimer = null;
        // 触发重绘
        if (this.onToastHide) {
          this.onToastHide();
        }
      }, duration);
    }

    /**
   * 绘制提示消息 - 精美现代风格
   */
    drawToast() {
      if (!this.toastMessage) return;

      const text = this.toastMessage;
      const iconSize = 24;
      const fontSize = 16;
      const paddingX = 24;
      const paddingY = 14;

      this.ctx.save();

      // 计算尺寸
      this.ctx.font = `bold ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
      const textWidth = this.ctx.measureText(text).width;

      const boxWidth = textWidth + paddingX * 2 + iconSize + 8;
      const boxHeight = Math.max(iconSize, fontSize) + paddingY * 2;
      const x = (this.width - boxWidth) / 2;
      const y = this.height / 2 - boxHeight / 2 - 50; // 稍微靠上显示
      const radius = 16;

      // ===== 背景层 =====
      // 外阴影
      this.ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      this.ctx.shadowBlur = 20;
      this.ctx.shadowOffsetY = 8;

      // 渐变背景 - 深色毛玻璃效果
      const bgGradient = this.ctx.createLinearGradient(x, y, x, y + boxHeight);
      bgGradient.addColorStop(0, 'rgba(45, 45, 55, 0.95)');
      bgGradient.addColorStop(1, 'rgba(30, 30, 40, 0.95)');
      this.ctx.fillStyle = bgGradient;
      this.drawRoundedRect(x, y, boxWidth, boxHeight, radius);
      this.ctx.fill();

      // 重置阴影
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
      this.ctx.shadowOffsetY = 0;

      // 边框 - 微光效果
      const borderGradient = this.ctx.createLinearGradient(x, y, x + boxWidth, y + boxHeight);
      borderGradient.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      borderGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
      borderGradient.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
      this.ctx.strokeStyle = borderGradient;
      this.ctx.lineWidth = 1.5;
      this.drawRoundedRect(x, y, boxWidth, boxHeight, radius);
      this.ctx.stroke();

      // 顶部高光线
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(x + radius + 10, y + 1);
      this.ctx.lineTo(x + boxWidth - radius - 10, y + 1);
      this.ctx.stroke();

      // ===== 图标 =====
      const iconX = x + paddingX;
      const iconY = y + boxHeight / 2;

      // 警告图标背景圆
      this.ctx.beginPath();
      this.ctx.arc(iconX + iconSize / 2, iconY, iconSize / 2 + 2, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255, 152, 0, 0.2)';
      this.ctx.fill();

      // 警告图标 - 感叹号
      this.ctx.fillStyle = '#FFA726';
      this.ctx.font = `bold ${iconSize}px Arial`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('!', iconX + iconSize / 2, iconY);

      // ===== 文字 =====
      // 文字阴影
      this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      this.ctx.shadowBlur = 4;
      this.ctx.shadowOffsetY = 1;

      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.font = `bold ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(text, iconX + iconSize + 12, iconY);

      this.ctx.restore();
    }

    /**
   * 计算界面布局
   * 三个主要区域：系统出牌、过牌展示、玩家亮牌
   * 采用自适应布局，紧凑排列避免空隙
   * @returns {Object} 布局配置
   */
    calculateLayout() {
      const padding = 10;
      const buttonHeight = 55;
      const infoHeight = 65;
      const handAreaHeight = 85;

      // 微信小游戏安全区域检测
      // 在微信环境中（包括开发者工具），需要避开状态栏和胶囊按钮
      let safeTop = 0;
      if (typeof wx !== 'undefined' && wx.getSystemInfoSync) {
        try {
          const systemInfo = wx.getSystemInfoSync();
          if (systemInfo.safeArea) {
            safeTop = systemInfo.safeArea.top || 0;
          }
          // 考虑胶囊按钮（优先使用胶囊按钮位置）
          if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
            const menuButton = wx.getMenuButtonBoundingClientRect();
            if (menuButton && menuButton.bottom > 0) {
              // 胶囊按钮底部 + 间距 作为安全区域顶部
              safeTop = Math.max(safeTop, menuButton.bottom + 10);
            }
          }
        } catch (e) {
          // 获取失败时使用默认值
        }
      }

      // 根据屏幕宽度动态计算牌尺寸
      const maxHandTiles = 14;
      const handAreaPadding = 10;
      const availableWidth = this.width - padding * 2 - handAreaPadding * 2;
      const baseGap = 2;

      // 计算能容纳的牌宽度
      let tileWidth = Math.floor((availableWidth - baseGap * (maxHandTiles - 1)) / maxHandTiles);
      tileWidth = Math.min(tileWidth, 45);
      tileWidth = Math.max(tileWidth, 28);

      const tileHeight = Math.floor(tileWidth * 1.35);
      const tileGap = baseGap;

      // 固定区域位置计算
      const infoY = safeTop + padding;
      const handY = this.height - handAreaHeight - padding;
      const buttonY = handY - buttonHeight - padding;

      // 中间可用区域（从信息区底部到按钮区顶部）
      const middleTop = infoY + infoHeight + padding;
      const middleBottom = buttonY - padding;
      const middleAvailableHeight = middleBottom - middleTop;

      // 三个中间区域的高度分配
      const minSystemHeight = 70;
      const minPoolHeight = 90;
      const minMeldsHeight = 55;
      const totalMinHeight = minSystemHeight + minPoolHeight + minMeldsHeight + padding * 2;

      let systemDiscardHeight, poolAreaHeight, meldsHeight;

      if (middleAvailableHeight <= totalMinHeight) {
        // 空间不足，使用最小高度
        systemDiscardHeight = minSystemHeight;
        poolAreaHeight = minPoolHeight;
        meldsHeight = minMeldsHeight;
      } else {
        // 空间充足，按比例分配额外空间
        const extraHeight = middleAvailableHeight - totalMinHeight;
        systemDiscardHeight = minSystemHeight + Math.floor(extraHeight * 0.25);
        poolAreaHeight = minPoolHeight + Math.floor(extraHeight * 0.5);
        meldsHeight = minMeldsHeight + Math.floor(extraHeight * 0.25);

        // 设置最大高度限制
        systemDiscardHeight = Math.min(systemDiscardHeight, 100);
        poolAreaHeight = Math.min(poolAreaHeight, 180);
        meldsHeight = Math.min(meldsHeight, 80);
      }

      // 从上往下紧凑排列中间区域
      const systemY = middleTop;
      const poolY = systemY + systemDiscardHeight + padding;
      const meldsY = poolY + poolAreaHeight + padding;

      return {
        // 游戏信息区域（顶部，考虑安全区域）
        infoArea: {
          x: padding,
          y: infoY,
          width: this.width - padding * 2,
          height: infoHeight
        },

        // 系统出牌区域（上）- 显示系统本回合打出的牌
        systemDiscardArea: {
          x: padding,
          y: systemY,
          width: this.width - padding * 2,
          height: systemDiscardHeight,
          centerX: this.width / 2
        },

        // 过牌展示区域（中）- 显示所有已打出的牌
        discardPoolArea: {
          x: padding,
          y: poolY,
          width: this.width - padding * 2,
          height: poolAreaHeight,
          centerX: this.width / 2
        },

        // 玩家亮牌区域（下）- 显示玩家吃/碰/杠的牌组
        meldsArea: {
          x: padding,
          y: meldsY,
          width: this.width - padding * 2,
          height: meldsHeight
        },

        // 操作按钮区域
        buttonArea: {
          x: padding,
          y: buttonY,
          width: this.width - padding * 2,
          height: buttonHeight
        },

        // 手牌区域（底部）
        handArea: {
          x: padding,
          y: handY,
          width: this.width - padding * 2,
          height: handAreaHeight,
          centerX: this.width / 2
        },

        // 动态计算的牌尺寸
        tileWidth: tileWidth,
        tileHeight: tileHeight,
        tileGap: tileGap
      };
    }

    /**
   * 设置事件监听
   */
    setupEventListeners() {
    // 浏览器环境下设置事件监听
    // 微信小游戏环境由 game.js 处理事件
      if (this.canvas.addEventListener) {
      // 标记是否刚处理过触摸事件，用于防止触摸后的 click 事件重复触发
        this._touchHandled = false;

        this.canvas.addEventListener('click', (event) => {
        // 如果刚处理过触摸事件，跳过这次 click
          if (this._touchHandled) {
            this._touchHandled = false;
            return;
          }
          this.handleClick(event);
        });

        this.canvas.addEventListener('touchstart', (event) => {
          this._touchHandled = true;
          this.handleTouch(event);
          // 300ms 后重置标记，以防 click 事件没有触发
          setTimeout(() => {
            this._touchHandled = false;
          }, 300);
        });
      }
    }

    /**
   * 处理点击事件
   * @param {MouseEvent} event - 鼠标事件
   */
    handleClick(event) {
      const rect = this.canvas.getBoundingClientRect();
      // 计算缩放比例：CSS 显示尺寸与实际 bounding rect 的比例
      const scaleX = this.width / rect.width;
      const scaleY = this.height / rect.height;

      const x = (event.clientX - rect.left) * scaleX;
      const y = (event.clientY - rect.top) * scaleY;

      this.processClick(x, y);
    }

    /**
   * 处理触摸事件
   * @param {TouchEvent} event - 触摸事件
   */
    handleTouch(event) {
      event.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const touch = event.touches[0];

      // 计算缩放比例：CSS 显示尺寸与实际 bounding rect 的比例
      const scaleX = this.width / rect.width;
      const scaleY = this.height / rect.height;

      const x = (touch.clientX - rect.left) * scaleX;
      const y = (touch.clientY - rect.top) * scaleY;

      this.processClick(x, y);
    }

    /**
   * 处理点击位置
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   */
    processClick(x, y) {
    // 检查是否点击了模态框
      if (this.modalVisible) {
        this.handleModalClick(x, y);
        return;
      }

      // 检查是否点击了手牌
      const clickedTile = this.getClickedTile(x, y);
      if (clickedTile) {
        this.onTileClick && this.onTileClick(clickedTile);
        return;
      }

      // 检查是否点击了按钮
      const clickedButton = this.getClickedButton(x, y);
      if (clickedButton) {
        if (clickedButton.enabled) {
        // 按钮启用，执行操作
          this.onButtonClick && this.onButtonClick(clickedButton.id);
        } else {
        // 按钮禁用，触发禁用按钮点击回调
        // 由回调决定是否显示提示（避免在动画期间或处理中显示错误提示）
          if (this.onDisabledButtonClick) {
            this.onDisabledButtonClick(clickedButton.id, clickedButton.label);
          }
        }
        return;
      }
    }

    /**
   * 获取点击的牌
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {Object|null} 点击的牌信息
   */
    getClickedTile(x, y) {
      for (const pos of this.handTilePositions) {
        if (x >= pos.x && x <= pos.x + pos.width &&
          y >= pos.y && y <= pos.y + pos.height) {
          return pos;
        }
      }
      return null;
    }

    /**
   * 获取点击的按钮
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {Object|null} 包含按钮ID和状态的对象
   */
    getClickedButton(x, y) {
      for (const [buttonId, buttonRect] of Object.entries(this.buttonStates)) {
        if (x >= buttonRect.x && x <= buttonRect.x + buttonRect.width &&
          y >= buttonRect.y && y <= buttonRect.y + buttonRect.height) {
        // 返回按钮信息，包括是否启用
          return {
            id: buttonId,
            enabled: buttonRect.enabled,
            label: buttonRect.label
          };
        }
      }
      return null;
    }

    /**
   * 处理模态框点击
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   */
    handleModalClick(x, y) {
      if (!this.modalData || !this.modalData.buttons) return;

      for (const button of this.modalData.buttons) {
        if (x >= button.x && x <= button.x + button.width &&
          y >= button.y && y <= button.y + button.height) {
          this.onModalButtonClick && this.onModalButtonClick(button.action);
          return;
        }
      }
    }

    /**
   * 清空画布
   * 使用麻将桌绿色作为背景，避免紫色
   */
    clear() {
    // 渐变背景 - 麻将桌绿色
      const gradient = this.ctx.createLinearGradient(0, 0, this.width, this.height);
      gradient.addColorStop(0, COLORS.PRIMARY_DARK || '#1B5E20');
      gradient.addColorStop(1, COLORS.PRIMARY || '#2E7D32');
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, this.width, this.height);
    }

    /**
   * 绘制游戏信息面板
   * 使用明确的视觉层级和区域分隔
   * @param {Object} gameState - 游戏状态
   */
    drawInfoPanel(gameState) {
      const area = this.layout.infoArea;

      // 背景 - 半透明深色，与游戏区域明显区分
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.fill();

      // 边框 - 增强区域分隔
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      this.ctx.lineWidth = 1;
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.stroke();

      // H3 级别 - 关卡信息
      this.ctx.fillStyle = COLORS.TEXT_PRIMARY || '#FFFFFF';
      this.ctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(`第 ${gameState.currentLevel} 关`, area.x + 15, area.y + 30);

      // Body 级别 - 回合信息
      this.ctx.font = '16px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.fillText(`回合: ${gameState.currentRound}/${gameState.maxRounds}`, area.x + 15, area.y + 55);

      // H2 级别 - 分数（最重要的信息）
      this.ctx.textAlign = 'center';
      this.ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.fillStyle = gameState.score >= gameState.targetScore
        ? (COLORS.SUCCESS || '#4CAF50')
        : (COLORS.TEXT_PRIMARY || '#FFFFFF');
      this.ctx.fillText(`${gameState.score} / ${gameState.targetScore}`, this.width / 2, area.y + 45);

      // Small 级别 - 状态指示
      this.ctx.textAlign = 'right';
      this.ctx.font = '14px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.fillStyle = COLORS.ACCENT || '#FFC107';

      let statusText = '';
      switch (gameState.gameState) {
      case GAME_STATE.SYSTEM_TURN:
        statusText = '系统出牌中...';
        break;
      case GAME_STATE.PLAYER_TURN:
        statusText = '请出牌';
        break;
      case GAME_STATE.PLAYER_RESPONSE:
        statusText = '请选择操作';
        break;
      default:
        statusText = '';
      }
      this.ctx.fillText(statusText, area.x + area.width - 15, area.y + 30);

      // Small 级别 - 吃牌次数
      this.ctx.fillStyle = COLORS.TEXT_PRIMARY || '#FFFFFF';
      this.ctx.fillText(`吃牌: ${gameState.chiCount}/${gameState.maxChiCount}`, area.x + area.width - 15, area.y + 55);
    }

    /**
   * 绘制系统出牌区域（上方）
   * @param {Tile[]} systemDiscardedThisRound - 本回合系统打出的牌
   */
    drawSystemDiscardArea(systemDiscardedThisRound = []) {
      const area = this.layout.systemDiscardArea;

      // 背景
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.fill();

      // 边框
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      this.ctx.lineWidth = 1;
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.stroke();

      // 标题
      this.ctx.fillStyle = COLORS.TEXT_SECONDARY || 'rgba(255, 255, 255, 0.7)';
      this.ctx.font = '12px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('系统出牌', area.centerX, area.y + 15);

      // 绘制系统本回合打出的牌
      if (systemDiscardedThisRound.length > 0) {
        const titleHeight = 18;
        const bottomPadding = 8;
        const availableHeight = area.height - titleHeight - bottomPadding;

        // 根据可用高度动态计算缩放
        const baseTileH = this.layout.tileHeight || 60;
        const baseTileW = this.layout.tileWidth || 45;
        let scale = Math.min(0.55, (availableHeight - 4) / baseTileH);
        scale = Math.max(scale, 0.35); // 最小缩放

        const tileW = baseTileW * scale;
        const tileH = baseTileH * scale;
        const gap = 4;
        const totalW = systemDiscardedThisRound.length * (tileW + gap) - gap;
        const startX = area.centerX - totalW / 2;
        const startY = area.y + titleHeight + (availableHeight - tileH) / 2;

        systemDiscardedThisRound.forEach((tile, index) => {
          this.tileRenderer.drawTile(tile, startX + index * (tileW + gap), startY, {
            scale: scale,
            showShadow: true
          });
        });
      } else {
      // 无系统出牌时显示提示
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.font = '14px "Microsoft YaHei", "PingFang SC", sans-serif';
        this.ctx.fillText('等待系统出牌...', area.centerX, area.y + area.height / 2 + 5);
      }
    }

    /**
   * 绘制过牌展示区域（中间）- 支持多行折叠
   * @param {Tile[]} discardedTiles - 所有已打出的牌
   */
    drawDiscardPoolArea(discardedTiles = []) {
      const area = this.layout.discardPoolArea;

      // 背景
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.fill();

      // 边框
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      this.ctx.lineWidth = 1;
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.stroke();

      // 标题
      this.ctx.fillStyle = COLORS.TEXT_SECONDARY || 'rgba(255, 255, 255, 0.7)';
      this.ctx.font = '12px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('过牌区', area.centerX, area.y + 14);

      // 绘制所有已打出的牌
      if (discardedTiles.length > 0) {
        const titleHeight = 18;
        const innerPadding = 8;
        const availableWidth = area.width - innerPadding * 2;
        const availableHeight = area.height - titleHeight - innerPadding;

        // 动态计算缩放比例，确保能显示至少2行
        const baseTileW = this.layout.tileWidth || 45;
        const baseTileH = this.layout.tileHeight || 60;
        const gap = 2;

        // 计算最佳缩放
        let scale = 0.35;
        let tileW = baseTileW * scale;
        let tileH = baseTileH * scale;

        // 计算每行能放多少张
        const maxPerRow = Math.floor((availableWidth + gap) / (tileW + gap));
        const rows = Math.ceil(discardedTiles.length / maxPerRow);
        const totalH = rows * (tileH + gap) - gap;

        // 如果高度超出，进一步缩小
        if (totalH > availableHeight) {
          scale = 0.28;
          tileW = baseTileW * scale;
          tileH = baseTileH * scale;
        }

        // 重新计算每行数量
        const finalMaxPerRow = Math.floor((availableWidth + gap) / (tileW + gap));

        // 从左上角开始绘制，左对齐
        const startX = area.x + innerPadding;
        const startY = area.y + titleHeight;

        discardedTiles.forEach((tile, index) => {
          const row = Math.floor(index / finalMaxPerRow);
          const col = index % finalMaxPerRow;

          const tileX = startX + col * (tileW + gap);
          const tileY = startY + row * (tileH + gap);

          // 只绘制在区域内的牌
          if (tileY + tileH <= area.y + area.height - 2) {
            this.tileRenderer.drawTile(tile, tileX, tileY, {
              scale: scale,
              showShadow: false
            });
          }
        });
      } else {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.font = '12px "Microsoft YaHei", "PingFang SC", sans-serif';
        this.ctx.fillText('暂无过牌', area.centerX, area.y + area.height / 2 + 5);
      }
    }

    /**
   * 绘制已亮出的牌组
   * 与其他区域有明显视觉分隔
   * @param {Object[]} melds - 牌组数组
   */
    drawMeldsArea(melds) {
      const area = this.layout.meldsArea;

      // 背景 - 半透明（无论有没有牌组都显示区域）
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.fill();

      // 边框
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      this.ctx.lineWidth = 1;
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.stroke();

      // 标题
      this.ctx.fillStyle = COLORS.TEXT_SECONDARY || 'rgba(255, 255, 255, 0.7)';
      this.ctx.font = '12px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.fillText('玩家亮牌', area.x + 10, area.y + 15);

      if (melds.length === 0) {
      // 无亮牌时显示提示
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('吃/碰/杠后在此显示', area.x + area.width / 2, area.y + area.height / 2 + 5);
        return;
      }

      // 计算牌的缩放比例，确保在区域内
      const titleHeight = 18;
      const bottomPadding = 5;
      const availableHeight = area.height - titleHeight - bottomPadding;
      const baseTileHeight = this.tileRenderer.tileHeight || 70;
      const baseTileWidth = this.tileRenderer.tileWidth || 50;

      // 根据高度计算缩放，确保牌不超出
      let scale = (availableHeight - 4) / baseTileHeight;
      scale = Math.min(scale, 0.45); // 最大缩放
      scale = Math.max(scale, 0.3);  // 最小缩放

      const scaledTileW = baseTileWidth * scale;
      const scaledTileH = baseTileHeight * scale;
      const gap = 2;

      // 垂直居中
      const tileY = area.y + titleHeight + (availableHeight - scaledTileH) / 2;

      // 绘制牌组
      let offsetX = area.x + 10;
      melds.forEach((meld) => {
        this.tileRenderer.drawMeld(meld, offsetX, tileY, { scale: scale });
        offsetX += (meld.tiles.length * (scaledTileW + gap)) + 12;
      });
    }

    /**
   * 绘制操作按钮 - 精美现代风格
   * @param {Object} availableActions - 可用操作
   * @param {string} gameState - 游戏状态
   */
    drawActionButtons(availableActions, gameState) {
      const area = this.layout.buttonArea;
      const buttonWidth = 60;
      const buttonHeight = 50;
      const buttonGap = 10;

      // 按钮配置：渐变色、图标符号
      const buttons = [
        {
          id: ACTION_TYPE.PASS,
          label: '过',
          gradientStart: '#90A4AE',
          gradientEnd: '#607D8B',
          disabledColor: '#455A64',
          icon: '→'
        },
        {
          id: ACTION_TYPE.CHI,
          label: '吃',
          gradientStart: '#42A5F5',
          gradientEnd: '#1E88E5',
          disabledColor: '#37474F',
          icon: '⊕'
        },
        {
          id: ACTION_TYPE.PENG,
          label: '碰',
          gradientStart: '#66BB6A',
          gradientEnd: '#43A047',
          disabledColor: '#37474F',
          icon: '◆'
        },
        {
          id: ACTION_TYPE.GANG,
          label: '杠',
          gradientStart: '#FFA726',
          gradientEnd: '#FB8C00',
          disabledColor: '#37474F',
          icon: '▣'
        },
        {
          id: ACTION_TYPE.HU,
          label: '胡',
          gradientStart: '#EF5350',
          gradientEnd: '#E53935',
          disabledColor: '#37474F',
          icon: '★'
        }
      ];

      const totalWidth = buttons.length * (buttonWidth + buttonGap) - buttonGap;
      let startX = (this.width - totalWidth) / 2;

      this.buttonStates = {};

      buttons.forEach((btn, index) => {
        const x = startX + index * (buttonWidth + buttonGap);
        const y = area.y;

        // 确定按钮是否启用
        let enabled = false;
        if (gameState === GAME_STATE.PLAYER_RESPONSE) {
          switch (btn.id) {
          case ACTION_TYPE.PASS:
            enabled = true;
            break;
          case ACTION_TYPE.CHI:
            enabled = availableActions.chi && availableActions.chi.length > 0;
            break;
          case ACTION_TYPE.PENG:
            enabled = availableActions.peng;
            break;
          case ACTION_TYPE.GANG:
            enabled = availableActions.gang;
            break;
          case ACTION_TYPE.HU:
            enabled = availableActions.hu;
            break;
          }
        } else if (gameState === GAME_STATE.PLAYER_TURN) {
          switch (btn.id) {
          case ACTION_TYPE.GANG:
            enabled = availableActions.anGang && availableActions.anGang.length > 0;
            break;
          case ACTION_TYPE.HU:
            enabled = availableActions.hu;
            break;
          }
        }

        // 保存按钮状态
        this.buttonStates[btn.id] = {
          x, y, width: buttonWidth, height: buttonHeight,
          enabled, label: btn.label
        };

        this.ctx.save();

        if (enabled) {
        // ===== 启用状态 - 精美渐变按钮 =====

          // 外发光效果
          this.ctx.shadowColor = btn.gradientStart;
          this.ctx.shadowBlur = 12;
          this.ctx.shadowOffsetY = 2;

          // 渐变背景
          const gradient = this.ctx.createLinearGradient(x, y, x, y + buttonHeight);
          gradient.addColorStop(0, btn.gradientStart);
          gradient.addColorStop(1, btn.gradientEnd);
          this.ctx.fillStyle = gradient;

          this.drawRoundedRect(x, y, buttonWidth, buttonHeight, 12);
          this.ctx.fill();

          // 重置阴影绘制高光
          this.ctx.shadowColor = 'transparent';
          this.ctx.shadowBlur = 0;

          // 顶部高光条
          this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          this.drawRoundedRect(x + 4, y + 3, buttonWidth - 8, 6, 3);
          this.ctx.fill();

          // 边框
          this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
          this.ctx.lineWidth = 1.5;
          this.drawRoundedRect(x, y, buttonWidth, buttonHeight, 12);
          this.ctx.stroke();

          // 文字阴影
          this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
          this.ctx.shadowBlur = 2;
          this.ctx.shadowOffsetY = 1;

          // 按钮文字
          this.ctx.fillStyle = '#FFFFFF';
          this.ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(btn.label, x + buttonWidth / 2, y + buttonHeight / 2);

        } else {
        // ===== 禁用状态 - 暗淡扁平按钮 =====

          // 背景
          this.ctx.fillStyle = btn.disabledColor;
          this.drawRoundedRect(x, y, buttonWidth, buttonHeight, 12);
          this.ctx.fill();

          // 内阴影效果（凹陷感）
          const innerGradient = this.ctx.createLinearGradient(x, y, x, y + buttonHeight);
          innerGradient.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
          innerGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
          innerGradient.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
          this.ctx.fillStyle = innerGradient;
          this.drawRoundedRect(x, y, buttonWidth, buttonHeight, 12);
          this.ctx.fill();

          // 边框
          this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          this.ctx.lineWidth = 1;
          this.drawRoundedRect(x, y, buttonWidth, buttonHeight, 12);
          this.ctx.stroke();

          // 按钮文字
          this.ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          this.ctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(btn.label, x + buttonWidth / 2, y + buttonHeight / 2);
        }

        this.ctx.restore();
      });
    }

    /**
   * 绘制手牌
   * 底部主要交互区域，自适应屏幕宽度
   * @param {Tile[]} handTiles - 手牌数组
   * @param {boolean} canSelect - 是否可以选择
   * @param {boolean} allowSelection - 是否允许显示选中状态（牌上移）
   */
    drawHandTiles(handTiles, canSelect = true, allowSelection = false, anGangInfo = {}) {
      const area = this.layout.handArea;
      const { tileWidth, tileHeight, tileGap } = this.layout;

      // 背景 - 稍微深一些，表示可交互区域
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.fill();

      // 边框 - 强调手牌区域
      this.ctx.strokeStyle = canSelect
        ? 'rgba(255, 255, 255, 0.3)'
        : 'rgba(255, 255, 255, 0.15)';
      this.ctx.lineWidth = canSelect ? 2 : 1;
      this.drawRoundedRect(area.x, area.y, area.width, area.height, 10);
      this.ctx.stroke();

      // 计算手牌位置 - 使用动态牌尺寸，确保不超出区域
      const innerPadding = 8; // 手牌区域内边距
      const maxWidth = area.width - innerPadding * 2;
      const totalWidth = handTiles.length * (tileWidth + tileGap) - tileGap;

      // 如果总宽度超出，进一步缩小牌
      let actualTileWidth = tileWidth;
      let actualTileHeight = tileHeight;
      let actualGap = tileGap;

      if (totalWidth > maxWidth) {
      // 重新计算尺寸以适应
        actualGap = 1;
        actualTileWidth = Math.floor((maxWidth - actualGap * (handTiles.length - 1)) / handTiles.length);
        actualTileHeight = Math.floor(actualTileWidth * 1.35);
      }

      const actualTotalWidth = handTiles.length * (actualTileWidth + actualGap) - actualGap;
      const startX = area.x + (area.width - actualTotalWidth) / 2;
      // 垂直居中显示手牌
      const startY = area.y + (area.height - actualTileHeight) / 2;

      // 绘制手牌并保存位置 - 传递动态尺寸
      this.handTilePositions = this.tileRenderer.drawHandTiles(
        handTiles,
        startX,
        startY,
        {
          isDisabled: !canSelect,
          tileWidth: actualTileWidth,
          tileHeight: actualTileHeight,
          tileGap: actualGap,
          allowSelection: allowSelection,  // 只有在允许时才显示选中状态
          selectingAnGang: anGangInfo.selectingAnGang,
          anGangOptions: anGangInfo.anGangOptions
        }
      );

      // 调整点击区域，确保包含上移的牌
      this.handTilePositions.forEach(pos => {
      // 扩展点击区域的高度，包含可能上移的部分
        const originalY = startY;
        const minY = Math.min(pos.y, originalY);
        pos.y = minY;
        pos.height = Math.max(actualTileHeight, originalY + actualTileHeight - minY);
      });
    }

    /**
   * 显示模态框
   * @param {Object} config - 模态框配置
   */
    showModal(config) {
      this.modalVisible = true;
      this.modalData = config;
      this.drawModal();
    }

    /**
   * 隐藏模态框
   */
    hideModal() {
      this.modalVisible = false;
      this.modalData = null;
    }

    /**
   * 绘制模态框
   * 明确的视觉层级：遮罩 -> 弹窗背景 -> 内容
   */
    drawModal() {
      if (!this.modalVisible || !this.modalData) return;

      const { title, message, buttons } = this.modalData;

      // 遮罩层
      this.ctx.fillStyle = COLORS.OVERLAY || `rgba(0, 0, 0, ${UI_CONFIG.MODAL_OVERLAY_OPACITY})`;
      this.ctx.fillRect(0, 0, this.width, this.height);

      // 模态框尺寸和内边距
      const padding = 24;
      const modalWidth = 320;
      const modalHeight = 220;
      const modalX = (this.width - modalWidth) / 2;
      const modalY = (this.height - modalHeight) / 2;

      // 阴影
      this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      this.ctx.shadowBlur = 20;
      this.ctx.shadowOffsetY = 10;

      this.ctx.fillStyle = '#FFFFFF';
      this.drawRoundedRect(modalX, modalY, modalWidth, modalHeight, 15);
      this.ctx.fill();

      // 重置阴影
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
      this.ctx.shadowOffsetY = 0;

      // 内容区域（保留变量以备将来使用）
      const _contentX = modalX + padding;
      const _contentWidth = modalWidth - padding * 2;

      // 标题 - H2 级别
      this.ctx.fillStyle = COLORS.TEXT_ON_LIGHT || '#212121';
      this.ctx.font = 'bold 22px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(title, modalX + modalWidth / 2, modalY + padding + 24);

      // 消息 - Body 级别，支持多行
      this.ctx.font = '15px "Microsoft YaHei", "PingFang SC", sans-serif';
      this.ctx.fillStyle = COLORS.TEXT_MUTED || '#757575';

      // 处理换行
      const lines = message.split('\n');
      const lineHeight = 22;
      const messageStartY = modalY + padding + 60;
      lines.forEach((line, index) => {
        this.ctx.fillText(line, modalX + modalWidth / 2, messageStartY + index * lineHeight);
      });

      // 按钮
      if (buttons) {
        const buttonWidth = 110;
        const buttonHeight = 42;
        const buttonGap = 16;
        const totalButtonWidth = buttons.length * buttonWidth + (buttons.length - 1) * buttonGap;
        let buttonStartX = modalX + (modalWidth - totalButtonWidth) / 2;
        const buttonY = modalY + modalHeight - padding - buttonHeight;

        buttons.forEach((btn, index) => {
          const btnX = buttonStartX + index * (buttonWidth + buttonGap);

          // 保存按钮位置
          btn.x = btnX;
          btn.y = buttonY;
          btn.width = buttonWidth;
          btn.height = buttonHeight;

          // 按钮背景 - 主按钮使用主色调，次按钮使用灰色
          this.ctx.fillStyle = btn.primary ? (COLORS.PRIMARY || '#2E7D32') : '#E0E0E0';
          this.drawRoundedRect(btnX, buttonY, buttonWidth, buttonHeight, 8);
          this.ctx.fill();

          // 按钮文字
          this.ctx.fillStyle = btn.primary ? '#FFFFFF' : '#424242';
          this.ctx.font = 'bold 16px "Microsoft YaHei", "PingFang SC", sans-serif';
          this.ctx.fillText(btn.label, btnX + buttonWidth / 2, buttonY + buttonHeight / 2 + 5);
        });
      }
    }

    /**
   * 显示成功界面
   * @param {Object} data - 成功数据
   */
    showSuccessScreen(data) {
      this.showModal({
        title: '🎉 闯关成功！',
        message: `得分: ${data.score} | 评价: ${data.rating.rating}`,
        buttons: [
          { label: '下一关', action: 'nextLevel', primary: true }
        ]
      });
    }

    /**
   * 显示失败界面
   * @param {Object} data - 失败数据
   */
    showFailureScreen(data) {
      this.showModal({
        title: '闯关失败',
        message: `得分: ${data.score} / ${data.targetScore}`,
        buttons: [
          { label: '重来此关', action: 'restartLevel', primary: true },
          { label: '重新开始', action: 'restartGame', primary: false }
        ]
      });
    }

    /**
   * 绘制分数变化动画
   * @param {Object} scoreChange - 分数变化数据
   */
    drawScoreAnimation(scoreChange) {
      const text = `+${scoreChange.delta}`;
      const x = this.width / 2;
      const y = this.layout.infoArea.y + this.layout.infoArea.height + 30;

      this.ctx.fillStyle = '#FFC107';
      this.ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(text, x, y);
    }

    /**
   * 绘制圆角矩形
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @param {number} width - 宽度
   * @param {number} height - 高度
   * @param {number} radius - 圆角半径
   */
    drawRoundedRect(x, y, width, height, radius) {
      this.ctx.beginPath();
      this.ctx.moveTo(x + radius, y);
      this.ctx.lineTo(x + width - radius, y);
      this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
      this.ctx.lineTo(x + width, y + height - radius);
      this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
      this.ctx.lineTo(x + radius, y + height);
      this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
      this.ctx.lineTo(x, y + radius);
      this.ctx.quadraticCurveTo(x, y, x + radius, y);
      this.ctx.closePath();
    }

    /**
   * 完整重绘界面
   * @param {Object} gameData - 游戏数据
   */
    render(gameData) {
      this.clear();

      if (gameData) {
      // 注意：不要在这里修改牌对象的isSelected状态
      // 选择状态的管理应该由PlayerController负责
      // UIManager只负责根据当前状态进行渲染

        // 顶部信息栏
        this.drawInfoPanel(gameData.state);
        // 上方：系统出牌区
        this.drawSystemDiscardArea(gameData.systemDiscardedThisRound);
        // 中间：过牌展示区
        this.drawDiscardPoolArea(gameData.allDiscardedTiles);
        // 下方：玩家亮牌区
        this.drawMeldsArea(gameData.melds);
        // 操作按钮
        this.drawActionButtons(gameData.availableActions || {}, gameData.state.gameState);
        // 底部：玩家手牌
        // 只有在 PLAYER_RESPONSE 状态才允许显示选中状态（牌上移）
        const allowSelection = gameData.state.gameState === GAME_STATE.PLAYER_RESPONSE;
        this.drawHandTiles(gameData.handTiles, gameData.canSelect, allowSelection, {
          selectingAnGang: gameData.selectingAnGang,
          anGangOptions: gameData.anGangOptions
        });
      }

      // 绘制提示消息（在模态框下层）
      this.drawToast();

      // 最后绘制模态框（在最上层）
      if (this.modalVisible) {
        this.drawModal();
      }
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { UIManager };
  }
  global.UIManager = UIManager;

})(typeof window !== 'undefined' ? window : global);
