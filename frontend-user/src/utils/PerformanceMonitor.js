/**
 * 性能监控器
 * 监控游戏帧率、内存占用和性能指标
 */

(function(global) {

  /**
 * 性能监控器类
 * @class PerformanceMonitor
 */
  class PerformanceMonitor {
    constructor() {
    // 帧率统计
      this.frameCount = 0;
      this.lastFpsUpdate = performance.now();
      this.currentFps = 60;
      this.fpsHistory = [];
      this.maxFpsHistory = 60; // 保存最近60帧的数据

      // 帧时间统计
      this.lastFrameTime = performance.now();
      this.frameTimes = [];
      this.maxFrameTimes = 100;

      // 内存监控（如果可用）
      this.memoryInfo = null;

      // 性能日志
      this.logs = [];
      this.maxLogs = 100;

      // 是否启用监控显示
      this.enabled = false;
      this.showOverlay = false;
    }

    /**
   * 启用性能监控
   */
    enable() {
      this.enabled = true;
      this.log('Performance monitoring enabled');
    }

    /**
   * 禁用性能监控
   */
    disable() {
      this.enabled = false;
    }

    /**
   * 切换性能面板显示
   */
    toggleOverlay() {
      this.showOverlay = !this.showOverlay;
    }

    /**
   * 记录帧开始
   */
    frameStart() {
      if (!this.enabled) return;
      this.frameStartTime = performance.now();
    }

    /**
   * 记录帧结束并更新统计
   */
    frameEnd() {
      if (!this.enabled) return;

      const now = performance.now();
      const frameTime = now - this.frameStartTime;

      // 记录帧时间
      this.frameTimes.push(frameTime);
      if (this.frameTimes.length > this.maxFrameTimes) {
        this.frameTimes.shift();
      }

      // 更新帧计数
      this.frameCount++;

      // 每秒更新一次FPS
      const elapsed = now - this.lastFpsUpdate;
      if (elapsed >= 1000) {
        this.currentFps = Math.round((this.frameCount * 1000) / elapsed);
        this.fpsHistory.push(this.currentFps);
        if (this.fpsHistory.length > this.maxFpsHistory) {
          this.fpsHistory.shift();
        }

        this.frameCount = 0;
        this.lastFpsUpdate = now;

        // 更新内存信息
        this.updateMemoryInfo();

        // 如果帧率过低，记录警告
        if (this.currentFps < 30) {
          this.log(`Low FPS warning: ${this.currentFps}`, 'warn');
        }
      }

      this.lastFrameTime = now;
    }

    /**
   * 更新内存信息
   */
    updateMemoryInfo() {
      if (performance.memory) {
        this.memoryInfo = {
          usedJSHeapSize: Math.round(performance.memory.usedJSHeapSize / 1048576),
          totalJSHeapSize: Math.round(performance.memory.totalJSHeapSize / 1048576),
          jsHeapSizeLimit: Math.round(performance.memory.jsHeapSizeLimit / 1048576)
        };
      }
    }

    /**
   * 获取当前帧率
   * @returns {number}
   */
    getFps() {
      return this.currentFps;
    }

    /**
   * 获取平均帧时间
   * @returns {number}
   */
    getAverageFrameTime() {
      if (this.frameTimes.length === 0) return 0;
      const sum = this.frameTimes.reduce((a, b) => a + b, 0);
      return Math.round(sum / this.frameTimes.length * 100) / 100;
    }

    /**
   * 获取最大帧时间
   * @returns {number}
   */
    getMaxFrameTime() {
      if (this.frameTimes.length === 0) return 0;
      return Math.round(Math.max(...this.frameTimes) * 100) / 100;
    }

    /**
   * 获取性能统计
   * @returns {Object}
   */
    getStats() {
      return {
        fps: this.currentFps,
        avgFrameTime: this.getAverageFrameTime(),
        maxFrameTime: this.getMaxFrameTime(),
        memory: this.memoryInfo,
        fpsHistory: [...this.fpsHistory]
      };
    }

    /**
   * 记录性能日志
   * @param {string} message - 日志消息
   * @param {string} level - 日志级别 (info/warn/error)
   */
    log(message, level = 'info') {
      const entry = {
        timestamp: Date.now(),
        time: new Date().toISOString(),
        level,
        message
      };

      this.logs.push(entry);
      if (this.logs.length > this.maxLogs) {
        this.logs.shift();
      }

      // 同时输出到控制台
      if (level === 'warn') {
        console.warn(`[Perf] ${message}`);
      } else if (level === 'error') {
        console.error(`[Perf] ${message}`);
      } else {
        console.log(`[Perf] ${message}`);
      }
    }

    /**
   * 测量函数执行时间
   * @param {string} name - 操作名称
   * @param {Function} fn - 要测量的函数
   * @returns {*} 函数返回值
   */
    measure(name, fn) {
      if (!this.enabled) return fn();

      const start = performance.now();
      const result = fn();
      const duration = performance.now() - start;

      if (duration > 16.67) { // 超过一帧时间
        this.log(`Slow operation: ${name} took ${duration.toFixed(2)}ms`, 'warn');
      }

      return result;
    }

    /**
   * 异步测量函数执行时间
   * @param {string} name - 操作名称
   * @param {Function} fn - 要测量的异步函数
   * @returns {Promise<*>} 函数返回值
   */
    async measureAsync(name, fn) {
      if (!this.enabled) return fn();

      const start = performance.now();
      const result = await fn();
      const duration = performance.now() - start;

      if (duration > 16.67) {
        this.log(`Slow async operation: ${name} took ${duration.toFixed(2)}ms`, 'warn');
      }

      return result;
    }

    /**
   * 绘制性能面板
   * @param {CanvasRenderingContext2D} ctx - Canvas上下文
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   */
    drawOverlay(ctx, x = 10, y = 10) {
      if (!this.showOverlay || !this.enabled) return;

      const width = 150;
      const height = 80;
      const padding = 8;

      ctx.save();

      // 背景
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(x, y, width, height);

      // 边框
      ctx.strokeStyle = this.currentFps >= 55 ? '#4CAF50' :
        this.currentFps >= 30 ? '#FFC107' : '#F44336';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);

      // FPS
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`FPS: ${this.currentFps}`, x + padding, y + 20);

      // 帧时间
      ctx.font = '12px monospace';
      ctx.fillText(`Frame: ${this.getAverageFrameTime()}ms`, x + padding, y + 38);
      ctx.fillText(`Max: ${this.getMaxFrameTime()}ms`, x + padding, y + 54);

      // 内存（如果可用）
      if (this.memoryInfo) {
        ctx.fillText(`Mem: ${this.memoryInfo.usedJSHeapSize}MB`, x + padding, y + 70);
      }

      ctx.restore();
    }

    /**
   * 获取性能报告
   * @returns {Object}
   */
    getReport() {
      const avgFps = this.fpsHistory.length > 0
        ? Math.round(this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length)
        : 0;

      const minFps = this.fpsHistory.length > 0
        ? Math.min(...this.fpsHistory)
        : 0;

      return {
        currentFps: this.currentFps,
        averageFps: avgFps,
        minFps: minFps,
        avgFrameTime: this.getAverageFrameTime(),
        maxFrameTime: this.getMaxFrameTime(),
        memory: this.memoryInfo,
        logs: [...this.logs],
        timestamp: new Date().toISOString()
      };
    }

    /**
   * 重置统计数据
   */
    reset() {
      this.frameCount = 0;
      this.lastFpsUpdate = performance.now();
      this.currentFps = 60;
      this.fpsHistory = [];
      this.frameTimes = [];
      this.logs = [];
      this.log('Performance stats reset');
    }
  }

  // 导出单例
  const performanceMonitor = new PerformanceMonitor();

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PerformanceMonitor, performanceMonitor };
  }
  global.PerformanceMonitor = PerformanceMonitor;
  global.performanceMonitor = performanceMonitor;

})(typeof window !== 'undefined' ? window : global);
