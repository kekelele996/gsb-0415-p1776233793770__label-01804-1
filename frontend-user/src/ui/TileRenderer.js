/**
 * 牌面渲染器
 * 负责绘制麻将牌的视觉表现
 * 使用真实麻将图案风格
 */

(function(global) {
  const SUIT_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').SUIT_TYPES : global.SUIT_TYPES;
  const WIND_TYPES = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').WIND_TYPES : global.WIND_TYPES;
  const UI_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').UI_CONFIG : global.UI_CONFIG;
  const COLORS = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').COLORS : global.COLORS;

  /**
 * 牌面渲染器类
 * @class TileRenderer
 */
  class TileRenderer {
  /**
   * 构造函数
   * @param {CanvasRenderingContext2D} ctx - Canvas 2D上下文
   */
    constructor(ctx) {
      this.ctx = ctx;
      this.tileWidth = UI_CONFIG.TILE_WIDTH;
      this.tileHeight = UI_CONFIG.TILE_HEIGHT;
      this.tileGap = UI_CONFIG.TILE_GAP;

      // 预定义颜色 - 真实麻将配色
      this.colors = {
        wan: '#D32F2F',        // 万 - 深红色
        tong: '#1565C0',       // 筒 - 深蓝色
        tiao: '#2E7D32',       // 条 - 深绿色
        feng: '#37474F',       // 风牌 - 深灰蓝色
        background: '#FAFAFA', // 牌背景 - 纯白色
        border: '#5D4037',     // 牌边框 - 深棕色
        selected: COLORS.ACCENT || '#FFC107',
        disabled: '#9E9E9E',
        tileBack: '#1B5E20'    // 牌背面 - 深绿色
      };
    }

    /**
   * 绘制圆角矩形（兼容微信小游戏）
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @param {number} width - 宽度
   * @param {number} height - 高度
   * @param {number} radius - 圆角半径
   */
    drawRoundRect(x, y, width, height, radius) {
      const ctx = this.ctx;
      const r = Math.min(radius, width / 2, height / 2);

      ctx.moveTo(x + r, y);
      ctx.lineTo(x + width - r, y);
      ctx.arcTo(x + width, y, x + width, y + r, r);
      ctx.lineTo(x + width, y + height - r);
      ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
      ctx.lineTo(x + r, y + height);
      ctx.arcTo(x, y + height, x, y + height - r, r);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
    }

    /**
   * 绘制单张牌
   * @param {Tile} tile - 牌对象
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @param {Object} options - 绘制选项
   */
    drawTile(tile, x, y, options = {}) {
      const {
        scale = 1,
        isSelected = false,
        isDisabled = false,
        isFaceDown = false,
        showShadow = true,
        isAnGangCandidate = false
      } = options;

      const width = this.tileWidth * scale;
      const height = this.tileHeight * scale;

      this.ctx.save();

      // 绘制更清晰的阴影
      if (showShadow) {
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        this.ctx.shadowBlur = 6 * scale;
        this.ctx.shadowOffsetX = 2 * scale;
        this.ctx.shadowOffsetY = 3 * scale;
      }

      // 绘制牌背景 - 3D 效果
      this.draw3DTile(x, y, width, height, isFaceDown, isSelected);

      // 重置阴影
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;

      // 如果是牌面朝上，绘制牌面内容
      if (!isFaceDown && tile) {
        this.drawTileContent(tile, x, y, width, height, isDisabled, scale);
      }

      // 选中效果 - 金色光晕
      if (isSelected) {
        this.ctx.strokeStyle = '#FFD700';
        this.ctx.lineWidth = 3 * scale;
        this.drawRoundedRect(x - 2, y - 2, width + 4, height + 4, 6 * scale);
        this.ctx.stroke();
      }

      // 暗杠候选牌效果 - 绿色光晕
      if (isAnGangCandidate) {
        this.ctx.shadowColor = '#4CAF50';
        this.ctx.shadowBlur = 12 * scale;
        this.ctx.strokeStyle = '#4CAF50';
        this.ctx.lineWidth = 3 * scale;
        this.drawRoundedRect(x - 2, y - 2, width + 4, height + 4, 6 * scale);
        this.ctx.stroke();
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
      }

      // 禁用效果
      if (isDisabled) {
        this.ctx.fillStyle = 'rgba(128, 128, 128, 0.4)';
        this.drawRoundedRect(x, y, width, height, 4 * scale);
        this.ctx.fill();
      }

      this.ctx.restore();
    }

    /**
   * 绘制3D效果的麻将牌
   */
    draw3DTile(x, y, width, height, isFaceDown, isSelected) {
      const radius = Math.min(4, width * 0.1);

      if (isFaceDown) {
      // 牌背面 - 绿色带纹理
        this.ctx.fillStyle = this.colors.tileBack;
        this.drawRoundedRect(x, y, width, height, radius);
        this.ctx.fill();

        // 背面装饰纹理
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.lineWidth = 1;
        const patternSize = width * 0.3;
        this.ctx.strokeRect(x + width/2 - patternSize/2, y + height/2 - patternSize/2, patternSize, patternSize);
      } else {
      // 牌正面 - 白色带立体效果
      // 底部阴影层
        this.ctx.fillStyle = '#BDBDBD';
        this.drawRoundedRect(x + 1, y + 2, width, height, radius);
        this.ctx.fill();

        // 主牌面
        const gradient = this.ctx.createLinearGradient(x, y, x, y + height);
        gradient.addColorStop(0, '#FFFFFF');
        gradient.addColorStop(0.5, '#FAFAFA');
        gradient.addColorStop(1, '#F0F0F0');
        this.ctx.fillStyle = gradient;
        this.drawRoundedRect(x, y, width, height, radius);
        this.ctx.fill();

        // 边框
        this.ctx.strokeStyle = isSelected ? '#FFD700' : '#8D6E63';
        this.ctx.lineWidth = isSelected ? 2 : 1;
        this.drawRoundedRect(x, y, width, height, radius);
        this.ctx.stroke();

        // 顶部高光
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.lineTo(x + width - radius, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.ctx.lineTo(x + width - 2, y + radius);
        this.ctx.quadraticCurveTo(x + width - 2, y + 2, x + width - radius, y + 2);
        this.ctx.lineTo(x + radius, y + 2);
        this.ctx.quadraticCurveTo(x + 2, y + 2, x + 2, y + radius);
        this.ctx.lineTo(x, y + radius);
        this.ctx.quadraticCurveTo(x, y, x + radius, y);
        this.ctx.closePath();
        this.ctx.fill();
      }
    }

    /**
   * 绘制牌面内容
   */
    drawTileContent(tile, x, y, width, height, isDisabled, scale) {
      const centerX = x + width / 2;
      const centerY = y + height / 2;

      if (tile.suit === SUIT_TYPES.FENG) {
        this.drawWindTile(tile, centerX, centerY, width, height, isDisabled, scale);
      } else {
        this.drawNumberTile(tile, x, y, width, height, isDisabled, scale);
      }
    }

    /**
   * 绘制数字牌 - 真实麻将图案
   */
    drawNumberTile(tile, x, y, width, height, isDisabled, scale) {
      const value = tile.value;
      const suit = tile.suit;
      const color = isDisabled ? this.colors.disabled : this.colors[suit];

      const padding = width * 0.1;
      const contentWidth = width - padding * 2;
      const contentHeight = height - padding * 2;
      const contentX = x + padding;
      const contentY = y + padding;

      switch (suit) {
      case SUIT_TYPES.WAN:
        this.drawWanPattern(value, contentX, contentY, contentWidth, contentHeight, color, scale);
        break;
      case SUIT_TYPES.TONG:
        this.drawTongPattern(value, contentX, contentY, contentWidth, contentHeight, color, scale);
        break;
      case SUIT_TYPES.TIAO:
        this.drawTiaoPattern(value, contentX, contentY, contentWidth, contentHeight, color, scale);
        break;
      }
    }

    /**
   * 绘制万子牌 - 中文数字 + 万字
   */
    drawWanPattern(value, x, y, width, height, color, scale) {
      const centerX = x + width / 2;

      // 中文数字
      const chineseNumbers = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
      const numChar = chineseNumbers[value - 1];

      this.ctx.fillStyle = color;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';

      // 数字 - 上半部分
      const numSize = Math.max(14, Math.floor(height * 0.38 * scale));
      this.ctx.font = `bold ${numSize}px "SimSun", "STSong", serif`;
      this.ctx.fillText(numChar, centerX, y + height * 0.32);

      // "万" 字 - 下半部分
      const wanSize = Math.max(12, Math.floor(height * 0.32 * scale));
      this.ctx.font = `bold ${wanSize}px "SimSun", "STSong", serif`;
      this.ctx.fillText('萬', centerX, y + height * 0.72);
    }

    /**
   * 绘制筒子牌 - 同心圆图案
   */
    drawTongPattern(value, x, y, width, height, color, _scale) {
    // 一筒特殊处理 - 一个大圆
      if (value === 1) {
        this.drawOneTong(x + width / 2, y + height / 2, width, height, color);
        return;
      }

      // 根据数值调整圆的大小
      const circleRadius = Math.min(width, height) * (value <= 4 ? 0.15 : 0.12);

      // 根据数字决定圆的布局
      const positions = this.getTongPositions(value, x, y, width, height);

      positions.forEach(pos => {
        this.drawTongCircle(pos.x, pos.y, circleRadius, color);
      });
    }

    /**
   * 绘制一筒 - 单个大圆（特殊样式）
   */
    drawOneTong(cx, cy, width, height, color) {
      const radius = Math.min(width, height) * 0.38;

      // 外圆 - 蓝色
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      this.ctx.fillStyle = color;
      this.ctx.fill();

      // 第二层 - 白色
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius * 0.75, 0, Math.PI * 2);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fill();

      // 第三层 - 红色（一筒特殊为红心）
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2);
      this.ctx.fillStyle = '#D32F2F';
      this.ctx.fill();

      // 最内层 - 白色
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius * 0.25, 0, Math.PI * 2);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fill();
    }

    /**
   * 绘制单个筒子圆
   */
    drawTongCircle(cx, cy, radius, color) {
    // 外圆
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      this.ctx.fillStyle = color;
      this.ctx.fill();

      // 内白圆
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fill();

      // 最内圆
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius * 0.2, 0, Math.PI * 2);
      this.ctx.fillStyle = color;
      this.ctx.fill();
    }

    /**
   * 获取筒子的位置布局
   */
    getTongPositions(value, x, y, width, height) {
      const cx = x + width / 2;
      const cy = y + height / 2;
      const gapX = width * 0.28;
      const gapY = height * 0.22;

      const layouts = {
        1: [[cx, cy]],
        2: [[cx, cy - gapY], [cx, cy + gapY]],
        3: [[cx, cy - gapY], [cx, cy], [cx, cy + gapY]],
        4: [[cx - gapX/1.5, cy - gapY], [cx + gapX/1.5, cy - gapY],
          [cx - gapX/1.5, cy + gapY], [cx + gapX/1.5, cy + gapY]],
        5: [[cx - gapX/1.5, cy - gapY], [cx + gapX/1.5, cy - gapY],
          [cx, cy],
          [cx - gapX/1.5, cy + gapY], [cx + gapX/1.5, cy + gapY]],
        6: [[cx - gapX/1.5, cy - gapY], [cx + gapX/1.5, cy - gapY],
          [cx - gapX/1.5, cy], [cx + gapX/1.5, cy],
          [cx - gapX/1.5, cy + gapY], [cx + gapX/1.5, cy + gapY]],
        7: [[cx - gapX/1.5, cy - gapY], [cx + gapX/1.5, cy - gapY],
          [cx - gapX/1.5, cy], [cx, cy], [cx + gapX/1.5, cy],
          [cx - gapX/1.5, cy + gapY], [cx + gapX/1.5, cy + gapY]],
        8: [[cx - gapX/1.5, cy - gapY*1.1], [cx, cy - gapY*1.1], [cx + gapX/1.5, cy - gapY*1.1],
          [cx - gapX/1.5, cy], [cx + gapX/1.5, cy],
          [cx - gapX/1.5, cy + gapY*1.1], [cx, cy + gapY*1.1], [cx + gapX/1.5, cy + gapY*1.1]],
        9: [[cx - gapX/1.5, cy - gapY*1.1], [cx, cy - gapY*1.1], [cx + gapX/1.5, cy - gapY*1.1],
          [cx - gapX/1.5, cy], [cx, cy], [cx + gapX/1.5, cy],
          [cx - gapX/1.5, cy + gapY*1.1], [cx, cy + gapY*1.1], [cx + gapX/1.5, cy + gapY*1.1]]
      };

      return (layouts[value] || []).map(pos => ({ x: pos[0], y: pos[1] }));
    }

    /**
   * 绘制条子牌 - 竹子图案
   */
    drawTiaoPattern(value, x, y, width, height, color, _scale) {
      if (value === 1) {
      // 一条特殊 - 画一只鸟
        this.drawBird(x + width/2, y + height/2, width * 0.7, height * 0.7, color);
      } else {
      // 其他条子 - 画竹子
        const positions = this.getTiaoPositions(value, x, y, width, height);
        positions.forEach(pos => {
          this.drawBamboo(pos.x, pos.y, pos.w, pos.h, color);
        });
      }
    }

    /**
   * 绘制一条的小鸟 - 更大更清晰的传统样式
   */
    drawBird(cx, cy, width, height, _color) {
      this.ctx.save();
      this.ctx.translate(cx, cy);

      // 增大尺寸使其更清晰
      const s = Math.min(width, height) * 0.7;

      // 身体 - 更大的椭圆，绿色
      this.ctx.fillStyle = '#2E7D32';
      this.ctx.beginPath();
      this.ctx.ellipse(0, s * 0.05, s * 0.45, s * 0.32, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // 身体边框
      this.ctx.strokeStyle = '#1B5E20';
      this.ctx.lineWidth = Math.max(1, s * 0.04);
      this.ctx.stroke();

      // 头部 - 红色圆
      this.ctx.fillStyle = '#D32F2F';
      this.ctx.beginPath();
      this.ctx.arc(-s * 0.32, -s * 0.2, s * 0.22, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = '#B71C1C';
      this.ctx.lineWidth = Math.max(1, s * 0.03);
      this.ctx.stroke();

      // 嘴 - 橙黄色三角形
      this.ctx.fillStyle = '#FF9800';
      this.ctx.beginPath();
      this.ctx.moveTo(-s * 0.52, -s * 0.22);
      this.ctx.lineTo(-s * 0.72, -s * 0.15);
      this.ctx.lineTo(-s * 0.52, -s * 0.08);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.strokeStyle = '#E65100';
      this.ctx.lineWidth = Math.max(1, s * 0.02);
      this.ctx.stroke();

      // 眼睛 - 白底黑点
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.beginPath();
      this.ctx.arc(-s * 0.28, -s * 0.24, s * 0.08, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#000000';
      this.ctx.beginPath();
      this.ctx.arc(-s * 0.28, -s * 0.24, s * 0.04, 0, Math.PI * 2);
      this.ctx.fill();

      // 翅膀 - 深绿色椭圆
      this.ctx.fillStyle = '#1B5E20';
      this.ctx.beginPath();
      this.ctx.ellipse(s * 0.08, 0, s * 0.22, s * 0.18, -0.2, 0, Math.PI * 2);
      this.ctx.fill();

      // 尾巴 - 三叉形
      this.ctx.fillStyle = '#2E7D32';
      this.ctx.beginPath();
      this.ctx.moveTo(s * 0.35, s * 0.05);
      this.ctx.lineTo(s * 0.65, -s * 0.2);
      this.ctx.lineTo(s * 0.45, s * 0.05);
      this.ctx.lineTo(s * 0.7, s * 0.05);
      this.ctx.lineTo(s * 0.45, s * 0.1);
      this.ctx.lineTo(s * 0.65, s * 0.3);
      this.ctx.lineTo(s * 0.35, s * 0.1);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.strokeStyle = '#1B5E20';
      this.ctx.lineWidth = Math.max(1, s * 0.02);
      this.ctx.stroke();

      // 脚 - 两条小线
      this.ctx.strokeStyle = '#FF9800';
      this.ctx.lineWidth = Math.max(1, s * 0.04);
      this.ctx.beginPath();
      this.ctx.moveTo(-s * 0.1, s * 0.3);
      this.ctx.lineTo(-s * 0.15, s * 0.45);
      this.ctx.moveTo(s * 0.1, s * 0.3);
      this.ctx.lineTo(s * 0.15, s * 0.45);
      this.ctx.stroke();

      this.ctx.restore();
    }

    /**
   * 获取条子的位置布局
   */
    getTiaoPositions(value, x, y, width, height) {
      const bambooW = width * 0.18;
      const bambooH = height * 0.4;
      const cx = x + width / 2;
      const cy = y + height / 2;
      const gapX = width * 0.22;
      const gapY = height * 0.26;

      const layouts = {
        2: [
          { x: cx, y: cy - gapY, w: bambooW, h: bambooH },
          { x: cx, y: cy + gapY, w: bambooW, h: bambooH }
        ],
        3: [
          { x: cx - gapX, y: cy, w: bambooW, h: bambooH },
          { x: cx, y: cy, w: bambooW, h: bambooH },
          { x: cx + gapX, y: cy, w: bambooW, h: bambooH }
        ],
        4: [
          { x: cx - gapX/1.5, y: cy - gapY, w: bambooW, h: bambooH * 0.9 },
          { x: cx + gapX/1.5, y: cy - gapY, w: bambooW, h: bambooH * 0.9 },
          { x: cx - gapX/1.5, y: cy + gapY, w: bambooW, h: bambooH * 0.9 },
          { x: cx + gapX/1.5, y: cy + gapY, w: bambooW, h: bambooH * 0.9 }
        ],
        5: [
          { x: cx - gapX/1.5, y: cy - gapY, w: bambooW, h: bambooH * 0.85 },
          { x: cx + gapX/1.5, y: cy - gapY, w: bambooW, h: bambooH * 0.85 },
          { x: cx, y: cy, w: bambooW, h: bambooH * 0.85 },
          { x: cx - gapX/1.5, y: cy + gapY, w: bambooW, h: bambooH * 0.85 },
          { x: cx + gapX/1.5, y: cy + gapY, w: bambooW, h: bambooH * 0.85 }
        ],
        6: [
          { x: cx - gapX/1.5, y: cy - gapY, w: bambooW, h: bambooH * 0.85 },
          { x: cx + gapX/1.5, y: cy - gapY, w: bambooW, h: bambooH * 0.85 },
          { x: cx - gapX/1.5, y: cy, w: bambooW, h: bambooH * 0.85 },
          { x: cx + gapX/1.5, y: cy, w: bambooW, h: bambooH * 0.85 },
          { x: cx - gapX/1.5, y: cy + gapY, w: bambooW, h: bambooH * 0.85 },
          { x: cx + gapX/1.5, y: cy + gapY, w: bambooW, h: bambooH * 0.85 }
        ],
        7: [
          { x: cx - gapX, y: cy - gapY, w: bambooW * 0.9, h: bambooH * 0.8 },
          { x: cx, y: cy - gapY, w: bambooW * 0.9, h: bambooH * 0.8 },
          { x: cx + gapX, y: cy - gapY, w: bambooW * 0.9, h: bambooH * 0.8 },
          { x: cx, y: cy, w: bambooW * 0.9, h: bambooH * 0.8 },
          { x: cx - gapX, y: cy + gapY, w: bambooW * 0.9, h: bambooH * 0.8 },
          { x: cx, y: cy + gapY, w: bambooW * 0.9, h: bambooH * 0.8 },
          { x: cx + gapX, y: cy + gapY, w: bambooW * 0.9, h: bambooH * 0.8 }
        ],
        8: [
          { x: cx - gapX, y: cy - gapY, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx, y: cy - gapY, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx + gapX, y: cy - gapY, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx - gapX/2, y: cy, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx + gapX/2, y: cy, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx - gapX, y: cy + gapY, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx, y: cy + gapY, w: bambooW * 0.85, h: bambooH * 0.75 },
          { x: cx + gapX, y: cy + gapY, w: bambooW * 0.85, h: bambooH * 0.75 }
        ],
        9: [
          { x: cx - gapX, y: cy - gapY, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx, y: cy - gapY, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx + gapX, y: cy - gapY, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx - gapX, y: cy, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx, y: cy, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx + gapX, y: cy, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx - gapX, y: cy + gapY, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx, y: cy + gapY, w: bambooW * 0.8, h: bambooH * 0.7 },
          { x: cx + gapX, y: cy + gapY, w: bambooW * 0.8, h: bambooH * 0.7 }
        ]
      };

      return layouts[value] || [];
    }

    /**
   * 绘制单根竹子
   */
    drawBamboo(cx, cy, width, height, color) {
      const w = width;
      const h = height;
      const x = cx - w / 2;
      const y = cy - h / 2;

      // 竹子主体 - 渐变绿色
      const gradient = this.ctx.createLinearGradient(x, y, x + w, y);
      gradient.addColorStop(0, this.adjustColor(color, 20));
      gradient.addColorStop(0.3, color);
      gradient.addColorStop(0.7, color);
      gradient.addColorStop(1, this.adjustColor(color, -20));

      // 上半节
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.drawRoundRect(x, y, w, h * 0.45, 2);
      this.ctx.fill();

      // 下半节
      this.ctx.beginPath();
      this.drawRoundRect(x, y + h * 0.55, w, h * 0.45, 2);
      this.ctx.fill();

      // 竹节 - 中间的节点
      this.ctx.fillStyle = this.adjustColor(color, -30);
      this.ctx.fillRect(x - w * 0.1, y + h * 0.45, w * 1.2, h * 0.1);

      // 高光
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      this.ctx.fillRect(x + w * 0.2, y + h * 0.05, w * 0.15, h * 0.35);
      this.ctx.fillRect(x + w * 0.2, y + h * 0.6, w * 0.15, h * 0.35);
    }

    /**
   * 绘制风牌/字牌
   */
    drawWindTile(tile, centerX, centerY, width, height, isDisabled, _scale) {
      const windChar = this.getWindChar(tile.value);
      const color = isDisabled ? this.colors.disabled : this.getWindColor(tile.value);

      this.ctx.fillStyle = color;
      const fontSize = Math.max(16, Math.floor(height * 0.55));
      this.ctx.font = `bold ${fontSize}px "SimSun", "STSong", "KaiTi", serif`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';

      // 添加文字描边使其更清晰
      this.ctx.strokeStyle = this.adjustColor(color, -40);
      this.ctx.lineWidth = 0.5;
      this.ctx.strokeText(windChar, centerX, centerY);
      this.ctx.fillText(windChar, centerX, centerY);
    }

    /**
   * 调整颜色明暗
   */
    adjustColor(color, amount) {
      const hex = color.replace('#', '');
      const r = Math.max(0, Math.min(255, parseInt(hex.substr(0, 2), 16) + amount));
      const g = Math.max(0, Math.min(255, parseInt(hex.substr(2, 2), 16) + amount));
      const b = Math.max(0, Math.min(255, parseInt(hex.substr(4, 2), 16) + amount));
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }

    /**
   * 获取风牌字符
   */
    getWindChar(wind) {
      const chars = {
        [WIND_TYPES.DONG]: '東',
        [WIND_TYPES.NAN]: '南',
        [WIND_TYPES.XI]: '西',
        [WIND_TYPES.BEI]: '北',
        [WIND_TYPES.ZHONG]: '中',
        [WIND_TYPES.FA]: '發',
        [WIND_TYPES.BAI]: '白'
      };
      return chars[wind] || wind;
    }

    /**
   * 获取风牌颜色
   */
    getWindColor(wind) {
      switch (wind) {
      case WIND_TYPES.ZHONG:
        return '#C62828'; // 深红色
      case WIND_TYPES.FA:
        return '#2E7D32'; // 深绿色
      case WIND_TYPES.BAI:
        return '#1565C0'; // 深蓝色
      default:
        return '#37474F'; // 深灰蓝色
      }
    }

    /**
   * 绘制圆角矩形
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
   * 绘制一组手牌
   * @param {Tile[]} tiles - 牌数组
   * @param {number} startX - 起始X坐标
   * @param {number} y - Y坐标
   * @param {Object} options - 绘制选项，支持动态尺寸
   */
    drawHandTiles(tiles, startX, y, options = {}) {
      const positions = [];
      // 使用传入的动态尺寸，否则使用默认值
      const tileWidth = options.tileWidth || this.tileWidth;
      const tileHeight = options.tileHeight || this.tileHeight;
      const gap = options.tileGap || this.tileGap;
      // 是否允许显示选中状态（牌上移）
      const allowSelection = options.allowSelection === true;  // 严格检查 true
      // 暗杠选择状态
      const selectingAnGang = options.selectingAnGang === true;
      const anGangOptions = options.anGangOptions || [];

      // 计算缩放比例（相对于默认尺寸）
      const scale = tileWidth / this.tileWidth;

      tiles.forEach((tile, index) => {
        const x = startX + index * (tileWidth + gap);

        // 如果牌被选中且允许显示选中状态，向上移动半个牌高
        const tileY = (allowSelection && tile.isSelected) ? y - tileHeight * 0.5 : y;

        // 检查当前牌是否属于某个暗杠选项
        let isAnGangCandidate = false;
        if (selectingAnGang && anGangOptions.length > 0) {
          isAnGangCandidate = anGangOptions.some(option =>
            option.some(t => t.suit === tile.suit && t.value === tile.value)
          );
        }

        positions.push({
          tile,
          x,
          y: tileY,
          width: tileWidth,
          height: tileHeight,
          index
        });

        this.drawTile(tile, x, tileY, {
          ...options,
          scale: scale,
          isSelected: false, // 不使用黄色边框，用位置变化表示选中
          isAnGangCandidate: isAnGangCandidate // 暗杠候选牌高亮
        });
      });

      return positions;
    }

    /**
   * 绘制已亮出的牌组
   */
    drawMeld(meld, x, y, options = {}) {
      const scale = options.scale || 0.8;
      const gap = this.tileGap * scale;
      const tileWidth = this.tileWidth * scale;

      meld.tiles.forEach((tile, index) => {
        const tileX = x + index * (tileWidth + gap);
        this.drawTile(tile, tileX, y, { ...options, scale });
      });
    }

    /**
   * 绘制出牌区的牌
   */
    drawDiscardedTiles(tiles, centerX, y, maxPerRow = 10, options = {}) {
      const scale = options.scale || 0.7;
      const gap = this.tileGap * scale;
      const tileWidth = this.tileWidth * scale;
      const tileHeight = this.tileHeight * scale;

      const rows = Math.ceil(tiles.length / maxPerRow);

      tiles.forEach((tile, index) => {
        const row = Math.floor(index / maxPerRow);
        const col = index % maxPerRow;
        const tilesInRow = row === rows - 1 ? tiles.length - row * maxPerRow : maxPerRow;

        const rowWidth = tilesInRow * (tileWidth + gap) - gap;
        const startX = centerX - rowWidth / 2;

        const tileX = startX + col * (tileWidth + gap);
        const tileY = y + row * (tileHeight + gap);

        this.drawTile(tile, tileX, tileY, { ...options, scale });
      });
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TileRenderer };
  }
  global.TileRenderer = TileRenderer;

})(typeof window !== 'undefined' ? window : global);
