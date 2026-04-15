/**
 * 高分辨率渲染管理器
 * 确保在不同设备上的显示效果清晰
 * 支持 @1x, @2x, @3x 等多分辨率资源
 */

(function(global) {

  /**
 * 分辨率等级
 */
  const RESOLUTION_SCALE = {
    STANDARD: 1,    // @1x 标准分辨率
    RETINA: 2,      // @2x Retina 分辨率
    SUPER_RETINA: 3 // @3x 超高分辨率
  };

  /**
 * 高分辨率管理器类
 * @class HiDPIManager
 */
  class HiDPIManager {
    constructor() {
    // 设备像素比
      this.dpr = this.getDevicePixelRatio();
      // 分辨率等级
      this.scale = this.getResolutionScale();
      // 是否启用高清渲染
      this.hiDPIEnabled = true;
      // 缓存的 Canvas 上下文
      this.canvasContexts = new WeakMap();
    }

    /**
   * 获取设备像素比
   * @returns {number}
   */
    getDevicePixelRatio() {
    // 微信小游戏环境
      if (typeof wx !== 'undefined' && wx.getSystemInfoSync) {
        try {
          const info = wx.getSystemInfoSync();
          return info.pixelRatio || 1;
        } catch (e) {
          return 1;
        }
      }
      // 浏览器环境
      if (typeof window !== 'undefined') {
        return window.devicePixelRatio || 1;
      }
      return 1;
    }

    /**
   * 获取分辨率等级
   * @returns {number}
   */
    getResolutionScale() {
      const dpr = this.dpr;
      if (dpr >= 2.5) return RESOLUTION_SCALE.SUPER_RETINA;
      if (dpr >= 1.5) return RESOLUTION_SCALE.RETINA;
      return RESOLUTION_SCALE.STANDARD;
    }

    /**
   * 获取资源后缀
   * @returns {string}
   */
    getResourceSuffix() {
      switch (this.scale) {
      case RESOLUTION_SCALE.SUPER_RETINA:
        return '@3x';
      case RESOLUTION_SCALE.RETINA:
        return '@2x';
      default:
        return '';
      }
    }

    /**
   * 获取适配分辨率的资源路径
   * @param {string} basePath - 基础路径 (如 'assets/images/tile.png')
   * @returns {string} 适配后的路径
   */
    getScaledResourcePath(basePath) {
      if (!this.hiDPIEnabled || this.scale === RESOLUTION_SCALE.STANDARD) {
        return basePath;
      }

      const suffix = this.getResourceSuffix();
      const lastDot = basePath.lastIndexOf('.');

      if (lastDot === -1) {
        return basePath + suffix;
      }

      return basePath.slice(0, lastDot) + suffix + basePath.slice(lastDot);
    }

    /**
   * 配置 Canvas 以支持高清渲染
   * @param {HTMLCanvasElement} canvas - Canvas 元素
   * @param {number} logicalWidth - 逻辑宽度
   * @param {number} logicalHeight - 逻辑高度
   * @returns {CanvasRenderingContext2D} 配置好的上下文
   */
    setupCanvas(canvas, logicalWidth, logicalHeight) {
      const ctx = canvas.getContext('2d');
      const dpr = this.hiDPIEnabled ? this.dpr : 1;

      // 设置实际像素尺寸
      canvas.width = Math.floor(logicalWidth * dpr);
      canvas.height = Math.floor(logicalHeight * dpr);

      // 设置 CSS 显示尺寸
      canvas.style.width = logicalWidth + 'px';
      canvas.style.height = logicalHeight + 'px';

      // 缩放上下文以匹配 DPR
      ctx.scale(dpr, dpr);

      // 启用图像平滑（对于缩放的图片）
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // 缓存配置信息
      this.canvasContexts.set(canvas, {
        dpr,
        logicalWidth,
        logicalHeight,
        physicalWidth: canvas.width,
        physicalHeight: canvas.height
      });

      return ctx;
    }

    /**
   * 获取 Canvas 配置信息
   * @param {HTMLCanvasElement} canvas - Canvas 元素
   * @returns {Object|null}
   */
    getCanvasInfo(canvas) {
      return this.canvasContexts.get(canvas) || null;
    }

    /**
   * 重置 Canvas 上下文变换
   * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
   */
    resetTransform(ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (this.hiDPIEnabled) {
        ctx.scale(this.dpr, this.dpr);
      }
    }

    /**
   * 将逻辑坐标转换为物理坐标
   * @param {number} x - 逻辑 X 坐标
   * @param {number} y - 逻辑 Y 坐标
   * @returns {Object} { x, y } 物理坐标
   */
    toPhysical(x, y) {
      const dpr = this.hiDPIEnabled ? this.dpr : 1;
      return {
        x: Math.floor(x * dpr),
        y: Math.floor(y * dpr)
      };
    }

    /**
   * 将物理坐标转换为逻辑坐标
   * @param {number} x - 物理 X 坐标
   * @param {number} y - 物理 Y 坐标
   * @returns {Object} { x, y } 逻辑坐标
   */
    toLogical(x, y) {
      const dpr = this.hiDPIEnabled ? this.dpr : 1;
      return {
        x: x / dpr,
        y: y / dpr
      };
    }

    /**
   * 获取适配 DPR 的字体大小
   * @param {number} baseFontSize - 基础字体大小
   * @returns {number}
   */
    getScaledFontSize(baseFontSize) {
    // Canvas 已经通过 scale 处理了 DPR，所以字体大小保持不变
    // 但可以根据需要进行微调
      return baseFontSize;
    }

    /**
   * 获取适配 DPR 的线宽
   * @param {number} baseLineWidth - 基础线宽
   * @returns {number}
   */
    getScaledLineWidth(baseLineWidth) {
    // 确保线条在高分辨率下仍然清晰
    // 使用 0.5 的倍数以获得更清晰的线条
      return Math.max(0.5, baseLineWidth);
    }

    /**
   * 创建高清离屏 Canvas
   * @param {number} logicalWidth - 逻辑宽度
   * @param {number} logicalHeight - 逻辑高度
   * @returns {Object} { canvas, ctx }
   */
    createOffscreenCanvas(logicalWidth, logicalHeight) {
      let canvas;
      const dpr = this.hiDPIEnabled ? this.dpr : 1;

      // 微信小游戏环境
      if (typeof wx !== 'undefined' && wx.createOffscreenCanvas) {
        canvas = wx.createOffscreenCanvas({
          type: '2d',
          width: Math.floor(logicalWidth * dpr),
          height: Math.floor(logicalHeight * dpr)
        });
      }
      // 浏览器环境
      else if (typeof OffscreenCanvas !== 'undefined') {
        canvas = new OffscreenCanvas(
          Math.floor(logicalWidth * dpr),
          Math.floor(logicalHeight * dpr)
        );
      }
      // 回退到普通 Canvas
      else if (typeof document !== 'undefined') {
        canvas = document.createElement('canvas');
        canvas.width = Math.floor(logicalWidth * dpr);
        canvas.height = Math.floor(logicalHeight * dpr);
      }
      // 测试环境
      else {
        return {
          canvas: { width: logicalWidth * dpr, height: logicalHeight * dpr },
          ctx: null,
          dpr
        };
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }

      return { canvas, ctx, dpr };
    }

    /**
   * 绘制高清图片
   * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
   * @param {Image} image - 图片对象
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @param {number} width - 显示宽度
   * @param {number} height - 显示高度
   */
    drawImage(ctx, image, x, y, width, height) {
      if (!image || !ctx) return;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, x, y, width, height);
      ctx.restore();
    }

    /**
   * 绘制高清文字
   * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
   * @param {string} text - 文字内容
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @param {Object} options - 选项
   */
    drawText(ctx, text, x, y, options = {}) {
      const {
        fontSize = 16,
        fontFamily = '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontWeight = 'normal',
        color = '#000000',
        align = 'left',
        baseline = 'top',
        maxWidth = undefined
      } = options;

      ctx.save();
      ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;

      if (maxWidth) {
        ctx.fillText(text, x, y, maxWidth);
      } else {
        ctx.fillText(text, x, y);
      }

      ctx.restore();
    }

    /**
   * 获取设备信息
   * @returns {Object}
   */
    getDeviceInfo() {
      return {
        dpr: this.dpr,
        scale: this.scale,
        scaleName: this.getScaleName(),
        suffix: this.getResourceSuffix(),
        hiDPIEnabled: this.hiDPIEnabled
      };
    }

    /**
   * 获取分辨率等级名称
   * @returns {string}
   */
    getScaleName() {
      switch (this.scale) {
      case RESOLUTION_SCALE.SUPER_RETINA:
        return 'Super Retina (@3x)';
      case RESOLUTION_SCALE.RETINA:
        return 'Retina (@2x)';
      default:
        return 'Standard (@1x)';
      }
    }

    /**
   * 启用/禁用高清渲染
   * @param {boolean} enabled - 是否启用
   */
    setHiDPIEnabled(enabled) {
      this.hiDPIEnabled = enabled;
    }

    /**
   * 检查是否为高清设备
   * @returns {boolean}
   */
    isHiDPIDevice() {
      return this.dpr > 1;
    }

    /**
   * 获取推荐的图片尺寸
   * @param {number} baseWidth - 基础宽度
   * @param {number} baseHeight - 基础高度
   * @returns {Object} { width, height }
   */
    getRecommendedImageSize(baseWidth, baseHeight) {
      const scale = this.hiDPIEnabled ? this.scale : 1;
      return {
        width: Math.ceil(baseWidth * scale),
        height: Math.ceil(baseHeight * scale)
      };
    }

    /**
   * 预渲染牌面到离屏 Canvas（用于性能优化）
   * @param {Function} renderFn - 渲染函数
   * @param {number} width - 宽度
   * @param {number} height - 高度
   * @returns {Object} { canvas, ctx }
   */
    preRenderTile(renderFn, width, height) {
      const { canvas, ctx, dpr } = this.createOffscreenCanvas(width, height);

      if (ctx && renderFn) {
        renderFn(ctx, width, height);
      }

      return { canvas, ctx, dpr };
    }
  }

  /**
 * 资源分辨率选择器
 * 根据设备选择最佳分辨率的资源
 */
  class ResourceScaleSelector {
    constructor(hiDPIManager) {
      this.manager = hiDPIManager || new HiDPIManager();
      this.availableScales = new Set([1]); // 默认只有 @1x
    }

    /**
   * 注册可用的分辨率
   * @param {number[]} scales - 可用的分辨率数组 [1, 2, 3]
   */
    registerAvailableScales(scales) {
      scales.forEach(s => this.availableScales.add(s));
    }

    /**
   * 获取最佳匹配的分辨率
   * @returns {number}
   */
    getBestScale() {
      const deviceScale = this.manager.scale;
      const available = Array.from(this.availableScales).sort((a, b) => b - a);

      // 找到不超过设备分辨率的最大可用分辨率
      for (const scale of available) {
        if (scale <= deviceScale) {
          return scale;
        }
      }

      // 如果没有合适的，返回最小的
      return available[available.length - 1] || 1;
    }

    /**
   * 获取资源路径
   * @param {string} basePath - 基础路径
   * @returns {string}
   */
    getResourcePath(basePath) {
      const scale = this.getBestScale();
      if (scale === 1) return basePath;

      const suffix = `@${scale}x`;
      const lastDot = basePath.lastIndexOf('.');

      if (lastDot === -1) {
        return basePath + suffix;
      }

      return basePath.slice(0, lastDot) + suffix + basePath.slice(lastDot);
    }
  }

  // 导出单例
  const hiDPIManager = new HiDPIManager();

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { HiDPIManager, ResourceScaleSelector, hiDPIManager, RESOLUTION_SCALE };
  }
  global.HiDPIManager = HiDPIManager;
  global.ResourceScaleSelector = ResourceScaleSelector;
  global.hiDPIManager = hiDPIManager;
  global.RESOLUTION_SCALE = RESOLUTION_SCALE;

})(typeof window !== 'undefined' ? window : global);
