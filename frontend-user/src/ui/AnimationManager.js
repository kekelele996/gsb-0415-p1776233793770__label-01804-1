/**
 * 动画管理器
 * 管理游戏中的所有动画效果
 */

(function(global) {
  const UI_CONFIG = (typeof require !== 'undefined' && typeof module !== 'undefined')
    ? require('../core/constants.js').UI_CONFIG : global.UI_CONFIG;

  /**
 * 动画管理器类
 * @class AnimationManager
 */
  class AnimationManager {
    constructor() {
      this.animations = [];
      this.isRunning = false;
      this.lastFrameTime = 0;
    }

    /**
   * 添加动画
   * @param {Object} animation - 动画配置
   * @returns {Promise} 动画完成的Promise
   */
    addAnimation(animation) {
      return new Promise((resolve) => {
        const anim = {
          ...animation,
          startTime: performance.now(),
          duration: animation.duration || UI_CONFIG.ANIMATION_DURATION,
          resolve
        };

        this.animations.push(anim);

        if (!this.isRunning) {
          this.start();
        }
      });
    }

    /**
   * 创建牌移动动画
   * @param {Object} params - 动画参数
   * @returns {Promise}
   */
    createTileMoveAnimation(params) {
      const { tile, fromX, fromY, toX, toY, duration = UI_CONFIG.ANIMATION_DURATION, onUpdate } = params;

      return this.addAnimation({
        type: 'move',
        tile,
        fromX,
        fromY,
        toX,
        toY,
        duration,
        onUpdate,
        easing: this.easeOutCubic
      });
    }

    /**
   * 创建牌翻转动画
   * @param {Object} params - 动画参数
   * @returns {Promise}
   */
    createTileFlipAnimation(params) {
      const { tile, x, y, duration = UI_CONFIG.ANIMATION_DURATION, onUpdate } = params;

      return this.addAnimation({
        type: 'flip',
        tile,
        x,
        y,
        duration,
        onUpdate,
        easing: this.easeInOutQuad
      });
    }

    /**
   * 创建分数变化动画
   * @param {Object} params - 动画参数
   * @returns {Promise}
   */
    createScoreAnimation(params) {
      const { score, x, y, duration = 1000, onUpdate } = params;

      return this.addAnimation({
        type: 'score',
        score,
        x,
        y,
        duration,
        onUpdate,
        easing: this.easeOutQuad
      });
    }

    /**
   * 创建缩放动画
   * @param {Object} params - 动画参数
   * @returns {Promise}
   */
    createScaleAnimation(params) {
      const { fromScale = 1, toScale, duration = 200, onUpdate } = params;

      return this.addAnimation({
        type: 'scale',
        fromScale,
        toScale,
        duration,
        onUpdate,
        easing: this.easeOutBack
      });
    }

    /**
   * 创建淡入淡出动画
   * @param {Object} params - 动画参数
   * @returns {Promise}
   */
    createFadeAnimation(params) {
      const { fromAlpha = 0, toAlpha = 1, duration = 300, onUpdate } = params;

      return this.addAnimation({
        type: 'fade',
        fromAlpha,
        toAlpha,
        duration,
        onUpdate,
        easing: this.easeInOutQuad
      });
    }

    /**
   * 创建震动动画
   * @param {Object} params - 动画参数
   * @returns {Promise}
   */
    createShakeAnimation(params) {
      const { x, y, intensity = 5, duration = 200, onUpdate } = params;

      return this.addAnimation({
        type: 'shake',
        x,
        y,
        intensity,
        duration,
        onUpdate
      });
    }

    /**
   * 创建粒子特效
   * @param {Object} params - 特效参数
   * @returns {Promise}
   */
    createParticleEffect(params) {
      const { x, y, count = 10, color = '#FFC107', duration = 1000, onUpdate } = params;

      const particles = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const speed = 50 + Math.random() * 50;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          size: 3 + Math.random() * 3
        });
      }

      return this.addAnimation({
        type: 'particles',
        particles,
        color,
        duration,
        onUpdate
      });
    }

    /**
   * 启动动画循环
   */
    start() {
      if (this.isRunning) return;

      this.isRunning = true;
      this.lastFrameTime = performance.now();
      this.loop();
    }

    /**
   * 停止动画循环
   */
    stop() {
      this.isRunning = false;
    }

    /**
   * 动画主循环
   */
    loop() {
      if (!this.isRunning) return;

      const currentTime = performance.now();
      this.lastFrameTime = currentTime;

      // 更新所有动画
      this.animations = this.animations.filter(anim => {
        const elapsed = currentTime - anim.startTime;
        const progress = Math.min(elapsed / anim.duration, 1);
        const easedProgress = anim.easing ? anim.easing(progress) : progress;

        // 计算当前动画值
        const value = this.calculateAnimationValue(anim, easedProgress);

        // 调用更新回调
        if (anim.onUpdate) {
          anim.onUpdate(value, easedProgress);
        }

        // 动画完成
        if (progress >= 1) {
          anim.resolve(value);
          return false;
        }

        return true;
      });

      // 如果还有动画，继续循环
      if (this.animations.length > 0) {
        requestAnimationFrame(() => this.loop());
      } else {
        this.isRunning = false;
      }
    }

    /**
   * 计算动画当前值
   * @param {Object} anim - 动画对象
   * @param {number} progress - 进度（0-1）
   * @returns {Object} 当前动画值
   */
    calculateAnimationValue(anim, progress) {
      switch (anim.type) {
      case 'move':
        return {
          x: anim.fromX + (anim.toX - anim.fromX) * progress,
          y: anim.fromY + (anim.toY - anim.fromY) * progress,
          tile: anim.tile
        };

      case 'flip':
        return {
          scaleX: progress < 0.5
            ? 1 - progress * 2
            : (progress - 0.5) * 2,
          showFront: progress >= 0.5,
          tile: anim.tile
        };

      case 'score':
        return {
          score: anim.score,
          x: anim.x,
          y: anim.y - 30 * progress,  // 向上飘
          alpha: 1 - progress * 0.5
        };

      case 'scale':
        return {
          scale: anim.fromScale + (anim.toScale - anim.fromScale) * progress
        };

      case 'fade':
        return {
          alpha: anim.fromAlpha + (anim.toAlpha - anim.fromAlpha) * progress
        };

      case 'shake': {
        const shakeProgress = Math.sin(progress * Math.PI * 8);
        return {
          x: anim.x + shakeProgress * anim.intensity * (1 - progress),
          y: anim.y
        };
      }

      case 'particles':
        return {
          particles: anim.particles.map(p => ({
            x: p.x + p.vx * progress,
            y: p.y + p.vy * progress + 50 * progress * progress,  // 重力
            alpha: 1 - progress,
            size: p.size * (1 - progress * 0.5)
          })),
          color: anim.color
        };

      default:
        return { progress };
      }
    }

    /**
   * 等待所有动画完成
   * @returns {Promise}
   */
    waitForAll() {
      return Promise.all(this.animations.map(a =>
        new Promise(resolve => {
          const originalResolve = a.resolve;
          a.resolve = (value) => {
            originalResolve(value);
            resolve(value);
          };
        })
      ));
    }

    /**
   * 清除所有动画
   */
    clear() {
      this.animations.forEach(anim => anim.resolve());
      this.animations = [];
    }

    /**
   * 缓动函数：Ease Out Cubic
   * @param {number} t - 进度（0-1）
   * @returns {number}
   */
    easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    /**
   * 缓动函数：Ease In Out Quad
   * @param {number} t - 进度（0-1）
   * @returns {number}
   */
    easeInOutQuad(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    /**
   * 缓动函数：Ease Out Quad
   * @param {number} t - 进度（0-1）
   * @returns {number}
   */
    easeOutQuad(t) {
      return 1 - (1 - t) * (1 - t);
    }

    /**
   * 缓动函数：Ease Out Back（带回弹）
   * @param {number} t - 进度（0-1）
   * @returns {number}
   */
    easeOutBack(t) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }

    /**
   * 缓动函数：Elastic
   * @param {number} t - 进度（0-1）
   * @returns {number}
   */
    easeOutElastic(t) {
      const c4 = (2 * Math.PI) / 3;
      return t === 0 ? 0 : t === 1 ? 1 :
        Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    }

    /**
   * 缓动函数：Bounce
   * @param {number} t - 进度（0-1）
   * @returns {number}
   */
    easeOutBounce(t) {
      const n1 = 7.5625;
      const d1 = 2.75;

      if (t < 1 / d1) {
        return n1 * t * t;
      } else if (t < 2 / d1) {
        return n1 * (t -= 1.5 / d1) * t + 0.75;
      } else if (t < 2.5 / d1) {
        return n1 * (t -= 2.25 / d1) * t + 0.9375;
      } else {
        return n1 * (t -= 2.625 / d1) * t + 0.984375;
      }
    }
  }

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AnimationManager };
  }
  global.AnimationManager = AnimationManager;

})(typeof window !== 'undefined' ? window : global);
