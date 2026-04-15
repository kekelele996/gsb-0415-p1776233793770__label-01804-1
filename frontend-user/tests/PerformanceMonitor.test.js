/**
 * 性能监控器测试
 */
const { PerformanceMonitor, performanceMonitor } = require('../src/utils/PerformanceMonitor.js');

describe('PerformanceMonitor', () => {
  let monitor;

  beforeEach(() => {
    monitor = new PerformanceMonitor();
  });

  describe('启用/禁用', () => {
    test('默认应为禁用状态', () => {
      expect(monitor.enabled).toBe(false);
    });

    test('enable应启用监控', () => {
      monitor.enable();
      expect(monitor.enabled).toBe(true);
    });

    test('disable应禁用监控', () => {
      monitor.enable();
      monitor.disable();
      expect(monitor.enabled).toBe(false);
    });
  });

  describe('帧率统计', () => {
    test('初始FPS应为60', () => {
      expect(monitor.getFps()).toBe(60);
    });

    test('frameStart和frameEnd应记录帧时间', () => {
      monitor.enable();

      monitor.frameStart();
      // 模拟一些工作
      for (let i = 0; i < 1000; i++) { Math.random(); }
      monitor.frameEnd();

      expect(monitor.frameTimes.length).toBeGreaterThan(0);
    });

    test('禁用时不应记录', () => {
      monitor.frameStart();
      monitor.frameEnd();

      expect(monitor.frameTimes.length).toBe(0);
    });
  });

  describe('统计方法', () => {
    test('getAverageFrameTime应返回平均帧时间', () => {
      monitor.frameTimes = [10, 20, 30];
      expect(monitor.getAverageFrameTime()).toBe(20);
    });

    test('getMaxFrameTime应返回最大帧时间', () => {
      monitor.frameTimes = [10, 20, 30];
      expect(monitor.getMaxFrameTime()).toBe(30);
    });

    test('空数组时应返回0', () => {
      expect(monitor.getAverageFrameTime()).toBe(0);
      expect(monitor.getMaxFrameTime()).toBe(0);
    });
  });

  describe('getStats', () => {
    test('应返回完整的统计对象', () => {
      const stats = monitor.getStats();

      expect(stats).toHaveProperty('fps');
      expect(stats).toHaveProperty('avgFrameTime');
      expect(stats).toHaveProperty('maxFrameTime');
      expect(stats).toHaveProperty('memory');
      expect(stats).toHaveProperty('fpsHistory');
    });
  });

  describe('日志功能', () => {
    test('log应记录日志', () => {
      monitor.log('test message');

      expect(monitor.logs.length).toBe(1);
      expect(monitor.logs[0].message).toBe('test message');
      expect(monitor.logs[0].level).toBe('info');
    });

    test('应支持不同日志级别', () => {
      monitor.log('info message', 'info');
      monitor.log('warn message', 'warn');
      monitor.log('error message', 'error');

      expect(monitor.logs[0].level).toBe('info');
      expect(monitor.logs[1].level).toBe('warn');
      expect(monitor.logs[2].level).toBe('error');
    });

    test('日志应有时间戳', () => {
      monitor.log('test');

      expect(monitor.logs[0].timestamp).toBeDefined();
      expect(monitor.logs[0].time).toBeDefined();
    });

    test('超过最大日志数应删除旧日志', () => {
      for (let i = 0; i < 150; i++) {
        monitor.log(`message ${i}`);
      }

      expect(monitor.logs.length).toBe(100);
    });
  });

  describe('measure', () => {
    test('应返回函数结果', () => {
      monitor.enable();

      const result = monitor.measure('test', () => 42);

      expect(result).toBe(42);
    });

    test('禁用时应直接执行函数', () => {
      const result = monitor.measure('test', () => 42);

      expect(result).toBe(42);
    });
  });

  describe('measureAsync', () => {
    test('应返回异步函数结果', async () => {
      monitor.enable();

      const result = await monitor.measureAsync('test', async () => {
        return 42;
      });

      expect(result).toBe(42);
    });
  });

  describe('toggleOverlay', () => {
    test('应切换显示状态', () => {
      expect(monitor.showOverlay).toBe(false);

      monitor.toggleOverlay();
      expect(monitor.showOverlay).toBe(true);

      monitor.toggleOverlay();
      expect(monitor.showOverlay).toBe(false);
    });
  });

  describe('getReport', () => {
    test('应返回完整的性能报告', () => {
      monitor.fpsHistory = [60, 58, 59];

      const report = monitor.getReport();

      expect(report).toHaveProperty('currentFps');
      expect(report).toHaveProperty('averageFps');
      expect(report).toHaveProperty('minFps');
      expect(report).toHaveProperty('avgFrameTime');
      expect(report).toHaveProperty('maxFrameTime');
      expect(report).toHaveProperty('logs');
      expect(report).toHaveProperty('timestamp');

      expect(report.averageFps).toBe(59);
      expect(report.minFps).toBe(58);
    });
  });

  describe('reset', () => {
    test('应重置所有统计数据', () => {
      monitor.frameCount = 100;
      monitor.fpsHistory = [60, 60, 60];
      monitor.frameTimes = [10, 20, 30];
      monitor.logs = [{ message: 'test' }];

      monitor.reset();

      expect(monitor.frameCount).toBe(0);
      expect(monitor.fpsHistory.length).toBe(0);
      expect(monitor.frameTimes.length).toBe(0);
      expect(monitor.logs.length).toBe(1); // reset会添加一条日志
    });
  });
});

describe('performanceMonitor单例', () => {
  test('应导出单例实例', () => {
    expect(performanceMonitor).toBeInstanceOf(PerformanceMonitor);
  });
});

describe('PerformanceMonitor高级功能', () => {
  let monitor;

  beforeEach(() => {
    monitor = new PerformanceMonitor();
  });

  describe('frameEnd FPS更新', () => {
    test('经过1秒后应更新FPS', () => {
      monitor.enable();

      // 模拟多帧
      const originalNow = performance.now;
      let mockTime = 0;
      performance.now = () => mockTime;

      monitor.lastFpsUpdate = 0;
      monitor.frameStartTime = 0;

      // 模拟60帧在1秒内
      for (let i = 0; i < 60; i++) {
        mockTime = i * 16.67;
        monitor.frameStart();
        mockTime += 10;
        monitor.frameEnd();
      }

      // 模拟超过1秒
      mockTime = 1100;
      monitor.frameStart();
      mockTime += 10;
      monitor.frameEnd();

      performance.now = originalNow;

      expect(monitor.fpsHistory.length).toBeGreaterThan(0);
    });

    test('低FPS应记录警告', () => {
      monitor.enable();

      const originalNow = performance.now;
      let mockTime = 0;
      performance.now = () => mockTime;

      monitor.lastFpsUpdate = 0;
      monitor.frameCount = 20; // 模拟低帧率

      // 模拟超过1秒
      mockTime = 1100;
      monitor.frameStartTime = mockTime - 10;
      monitor.frameEnd();

      performance.now = originalNow;

      // 检查是否记录了低FPS警告
      const hasWarning = monitor.logs.some(log =>
        log.level === 'warn' && log.message.includes('Low FPS')
      );
      expect(hasWarning).toBe(true);
    });
  });

  describe('updateMemoryInfo', () => {
    test('有performance.memory时应更新内存信息', () => {
      // 模拟performance.memory
      const originalMemory = performance.memory;
      Object.defineProperty(performance, 'memory', {
        value: {
          usedJSHeapSize: 10485760, // 10MB
          totalJSHeapSize: 20971520, // 20MB
          jsHeapSizeLimit: 2147483648 // 2GB
        },
        configurable: true
      });

      monitor.updateMemoryInfo();

      expect(monitor.memoryInfo).not.toBeNull();
      expect(monitor.memoryInfo.usedJSHeapSize).toBe(10);
      expect(monitor.memoryInfo.totalJSHeapSize).toBe(20);

      // 恢复
      if (originalMemory) {
        Object.defineProperty(performance, 'memory', {
          value: originalMemory,
          configurable: true
        });
      } else {
        delete performance.memory;
      }
    });
  });

  describe('measureAsync慢操作警告', () => {
    test('慢异步操作应记录警告', async () => {
      monitor.enable();

      await monitor.measureAsync('slowOp', async () => {
        // 模拟慢操作
        const start = Date.now();
        while (Date.now() - start < 20) {
          // 等待超过16.67ms
        }
        return 'done';
      });

      const hasWarning = monitor.logs.some(log =>
        log.level === 'warn' && log.message.includes('Slow async operation')
      );
      expect(hasWarning).toBe(true);
    });
  });

  describe('measure慢操作警告', () => {
    test('慢同步操作应记录警告', () => {
      monitor.enable();

      monitor.measure('slowOp', () => {
        // 模拟慢操作
        const start = Date.now();
        while (Date.now() - start < 20) {
          // 等待超过16.67ms
        }
        return 'done';
      });

      const hasWarning = monitor.logs.some(log =>
        log.level === 'warn' && log.message.includes('Slow operation')
      );
      expect(hasWarning).toBe(true);
    });
  });

  describe('drawOverlay', () => {
    test('禁用时不应绘制', () => {
      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn()
      };

      monitor.drawOverlay(ctx);

      expect(ctx.save).not.toHaveBeenCalled();
    });

    test('showOverlay为false时不应绘制', () => {
      monitor.enable();
      monitor.showOverlay = false;

      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn()
      };

      monitor.drawOverlay(ctx);

      expect(ctx.save).not.toHaveBeenCalled();
    });

    test('启用且showOverlay为true时应绘制', () => {
      monitor.enable();
      monitor.showOverlay = true;
      monitor.currentFps = 60;

      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn(),
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 0,
        font: '',
        textAlign: ''
      };

      monitor.drawOverlay(ctx, 10, 10);

      expect(ctx.save).toHaveBeenCalled();
      expect(ctx.restore).toHaveBeenCalled();
      expect(ctx.fillRect).toHaveBeenCalled();
      expect(ctx.strokeRect).toHaveBeenCalled();
      expect(ctx.fillText).toHaveBeenCalled();
    });

    test('低FPS时边框应为红色', () => {
      monitor.enable();
      monitor.showOverlay = true;
      monitor.currentFps = 20;

      let strokeColor = '';
      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn(),
        set strokeStyle(val) { strokeColor = val; },
        get strokeStyle() { return strokeColor; },
        fillStyle: '',
        lineWidth: 0,
        font: '',
        textAlign: ''
      };

      monitor.drawOverlay(ctx);

      expect(strokeColor).toBe('#F44336');
    });

    test('中等FPS时边框应为黄色', () => {
      monitor.enable();
      monitor.showOverlay = true;
      monitor.currentFps = 40;

      let strokeColor = '';
      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn(),
        set strokeStyle(val) { strokeColor = val; },
        get strokeStyle() { return strokeColor; },
        fillStyle: '',
        lineWidth: 0,
        font: '',
        textAlign: ''
      };

      monitor.drawOverlay(ctx);

      expect(strokeColor).toBe('#FFC107');
    });

    test('高FPS时边框应为绿色', () => {
      monitor.enable();
      monitor.showOverlay = true;
      monitor.currentFps = 60;

      let strokeColor = '';
      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn(),
        set strokeStyle(val) { strokeColor = val; },
        get strokeStyle() { return strokeColor; },
        fillStyle: '',
        lineWidth: 0,
        font: '',
        textAlign: ''
      };

      monitor.drawOverlay(ctx);

      expect(strokeColor).toBe('#4CAF50');
    });

    test('有内存信息时应显示内存', () => {
      monitor.enable();
      monitor.showOverlay = true;
      monitor.memoryInfo = { usedJSHeapSize: 50 };

      const fillTextCalls = [];
      const ctx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        fillText: jest.fn((text) => fillTextCalls.push(text)),
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 0,
        font: '',
        textAlign: ''
      };

      monitor.drawOverlay(ctx);

      const hasMemoryText = fillTextCalls.some(text => text.includes('Mem:'));
      expect(hasMemoryText).toBe(true);
    });
  });

  describe('getReport边界情况', () => {
    test('空fpsHistory应返回0', () => {
      monitor.fpsHistory = [];
      const report = monitor.getReport();

      expect(report.averageFps).toBe(0);
      expect(report.minFps).toBe(0);
    });
  });

  describe('帧时间限制', () => {
    test('帧时间数组应限制在maxFrameTimes', () => {
      monitor.enable();
      monitor.maxFrameTimes = 5;

      for (let i = 0; i < 10; i++) {
        monitor.frameStart();
        monitor.frameEnd();
      }

      expect(monitor.frameTimes.length).toBeLessThanOrEqual(5);
    });
  });
});
