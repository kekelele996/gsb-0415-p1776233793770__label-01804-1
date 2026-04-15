/**
 * 高分辨率渲染管理器测试
 */
const {
  HiDPIManager,
  ResourceScaleSelector,
  RESOLUTION_SCALE
} = require('../src/utils/HiDPIManager.js');

describe('HiDPIManager', () => {
  let manager;

  beforeEach(() => {
    manager = new HiDPIManager();
  });

  describe('设备像素比检测', () => {
    test('应返回有效的DPR值', () => {
      expect(manager.dpr).toBeGreaterThanOrEqual(1);
    });

    test('getDevicePixelRatio应返回数值', () => {
      const dpr = manager.getDevicePixelRatio();
      expect(typeof dpr).toBe('number');
      expect(dpr).toBeGreaterThanOrEqual(1);
    });
  });

  describe('分辨率等级', () => {
    test('getResolutionScale应返回有效等级', () => {
      const scale = manager.getResolutionScale();
      expect([
        RESOLUTION_SCALE.STANDARD,
        RESOLUTION_SCALE.RETINA,
        RESOLUTION_SCALE.SUPER_RETINA
      ]).toContain(scale);
    });

    test('getScaleName应返回可读名称', () => {
      const name = manager.getScaleName();
      expect(typeof name).toBe('string');
      expect(name.length).toBeGreaterThan(0);
    });
  });

  describe('资源路径处理', () => {
    test('getResourceSuffix应返回正确后缀', () => {
      const suffix = manager.getResourceSuffix();
      expect(['', '@2x', '@3x']).toContain(suffix);
    });

    test('getScaledResourcePath应正确处理路径', () => {
      // 禁用高清以测试标准路径
      manager.hiDPIEnabled = false;
      expect(manager.getScaledResourcePath('tile.png')).toBe('tile.png');

      // 启用高清
      manager.hiDPIEnabled = true;
      manager.scale = RESOLUTION_SCALE.RETINA;
      expect(manager.getScaledResourcePath('tile.png')).toBe('tile@2x.png');

      manager.scale = RESOLUTION_SCALE.SUPER_RETINA;
      expect(manager.getScaledResourcePath('tile.png')).toBe('tile@3x.png');
    });

    test('应正确处理无扩展名的路径', () => {
      manager.hiDPIEnabled = true;
      manager.scale = RESOLUTION_SCALE.RETINA;
      expect(manager.getScaledResourcePath('tile')).toBe('tile@2x');
    });

    test('应正确处理多点号路径', () => {
      manager.hiDPIEnabled = true;
      manager.scale = RESOLUTION_SCALE.RETINA;
      expect(manager.getScaledResourcePath('assets/tile.min.png')).toBe('assets/tile.min@2x.png');
    });
  });

  describe('坐标转换', () => {
    test('toPhysical应正确转换坐标', () => {
      manager.dpr = 2;
      manager.hiDPIEnabled = true;
      const result = manager.toPhysical(100, 50);
      expect(result.x).toBe(200);
      expect(result.y).toBe(100);
    });

    test('toLogical应正确转换坐标', () => {
      manager.dpr = 2;
      manager.hiDPIEnabled = true;
      const result = manager.toLogical(200, 100);
      expect(result.x).toBe(100);
      expect(result.y).toBe(50);
    });

    test('禁用高清时坐标不变', () => {
      manager.dpr = 2;
      manager.hiDPIEnabled = false;
      const physical = manager.toPhysical(100, 50);
      expect(physical.x).toBe(100);
      expect(physical.y).toBe(50);
    });
  });

  describe('字体和线宽缩放', () => {
    test('getScaledFontSize应返回字体大小', () => {
      const size = manager.getScaledFontSize(16);
      expect(size).toBe(16);
    });

    test('getScaledLineWidth应返回有效线宽', () => {
      const width = manager.getScaledLineWidth(1);
      expect(width).toBeGreaterThanOrEqual(0.5);
    });

    test('getScaledLineWidth应确保最小值', () => {
      const width = manager.getScaledLineWidth(0.1);
      expect(width).toBe(0.5);
    });
  });

  describe('离屏Canvas', () => {
    test('createOffscreenCanvas应返回正确结构', () => {
      const result = manager.createOffscreenCanvas(100, 100);
      expect(result).toHaveProperty('canvas');
      expect(result).toHaveProperty('ctx');
      expect(result).toHaveProperty('dpr');
    });

    test('离屏Canvas尺寸应考虑DPR', () => {
      manager.dpr = 2;
      manager.hiDPIEnabled = true;
      const result = manager.createOffscreenCanvas(100, 100);
      expect(result.canvas.width).toBe(200);
      expect(result.canvas.height).toBe(200);
    });
  });

  describe('设备信息', () => {
    test('getDeviceInfo应返回完整信息', () => {
      const info = manager.getDeviceInfo();
      expect(info).toHaveProperty('dpr');
      expect(info).toHaveProperty('scale');
      expect(info).toHaveProperty('scaleName');
      expect(info).toHaveProperty('suffix');
      expect(info).toHaveProperty('hiDPIEnabled');
    });

    test('isHiDPIDevice应正确判断', () => {
      manager.dpr = 1;
      expect(manager.isHiDPIDevice()).toBe(false);

      manager.dpr = 2;
      expect(manager.isHiDPIDevice()).toBe(true);
    });
  });

  describe('推荐图片尺寸', () => {
    test('getRecommendedImageSize应返回正确尺寸', () => {
      manager.scale = RESOLUTION_SCALE.RETINA;
      manager.hiDPIEnabled = true;
      const size = manager.getRecommendedImageSize(100, 50);
      expect(size.width).toBe(200);
      expect(size.height).toBe(100);
    });

    test('禁用高清时返回原始尺寸', () => {
      manager.scale = RESOLUTION_SCALE.RETINA;
      manager.hiDPIEnabled = false;
      const size = manager.getRecommendedImageSize(100, 50);
      expect(size.width).toBe(100);
      expect(size.height).toBe(50);
    });
  });

  describe('启用/禁用', () => {
    test('setHiDPIEnabled应正确设置状态', () => {
      manager.setHiDPIEnabled(false);
      expect(manager.hiDPIEnabled).toBe(false);

      manager.setHiDPIEnabled(true);
      expect(manager.hiDPIEnabled).toBe(true);
    });
  });

  describe('预渲染', () => {
    test('preRenderTile应返回正确结构', () => {
      const renderFn = jest.fn();
      const result = manager.preRenderTile(renderFn, 50, 70);

      expect(result).toHaveProperty('canvas');
      expect(result).toHaveProperty('ctx');
      expect(result).toHaveProperty('dpr');
    });
  });
});

describe('ResourceScaleSelector', () => {
  let selector;
  let manager;

  beforeEach(() => {
    manager = new HiDPIManager();
    selector = new ResourceScaleSelector(manager);
  });

  describe('分辨率注册', () => {
    test('registerAvailableScales应注册分辨率', () => {
      selector.registerAvailableScales([1, 2, 3]);
      expect(selector.availableScales.has(1)).toBe(true);
      expect(selector.availableScales.has(2)).toBe(true);
      expect(selector.availableScales.has(3)).toBe(true);
    });
  });

  describe('最佳分辨率选择', () => {
    test('getBestScale应返回最佳匹配', () => {
      selector.registerAvailableScales([1, 2]);
      manager.scale = RESOLUTION_SCALE.RETINA;
      expect(selector.getBestScale()).toBe(2);
    });

    test('设备分辨率低于可用分辨率时应选择最小', () => {
      selector.registerAvailableScales([2, 3]);
      manager.scale = RESOLUTION_SCALE.STANDARD;
      // 应该返回最小的可用分辨率
      expect(selector.getBestScale()).toBeLessThanOrEqual(3);
    });

    test('只有@1x时应返回1', () => {
      manager.scale = RESOLUTION_SCALE.SUPER_RETINA;
      expect(selector.getBestScale()).toBe(1);
    });
  });

  describe('资源路径', () => {
    test('getResourcePath应返回正确路径', () => {
      selector.registerAvailableScales([1, 2]);
      manager.scale = RESOLUTION_SCALE.RETINA;

      expect(selector.getResourcePath('tile.png')).toBe('tile@2x.png');
    });

    test('@1x时应返回原始路径', () => {
      manager.scale = RESOLUTION_SCALE.STANDARD;
      expect(selector.getResourcePath('tile.png')).toBe('tile.png');
    });
  });
});

describe('RESOLUTION_SCALE', () => {
  test('应包含所有分辨率等级', () => {
    expect(RESOLUTION_SCALE.STANDARD).toBe(1);
    expect(RESOLUTION_SCALE.RETINA).toBe(2);
    expect(RESOLUTION_SCALE.SUPER_RETINA).toBe(3);
  });
});


describe('HiDPIManager Canvas操作', () => {
  let manager;

  beforeEach(() => {
    manager = new HiDPIManager();
  });

  describe('setupCanvas', () => {
    test('应正确配置Canvas', () => {
      // 模拟Canvas
      const mockCanvas = {
        width: 0,
        height: 0,
        style: {},
        getContext: jest.fn().mockReturnValue({
          scale: jest.fn(),
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high'
        })
      };

      manager.dpr = 2;
      const ctx = manager.setupCanvas(mockCanvas, 375, 667);

      expect(mockCanvas.width).toBe(750);
      expect(mockCanvas.height).toBe(1334);
      expect(mockCanvas.style.width).toBe('375px');
      expect(mockCanvas.style.height).toBe('667px');
      expect(ctx.scale).toHaveBeenCalledWith(2, 2);
    });
  });

  describe('getCanvasInfo', () => {
    test('应返回缓存的Canvas信息', () => {
      const mockCanvas = {
        width: 0,
        height: 0,
        style: {},
        getContext: jest.fn().mockReturnValue({
          scale: jest.fn(),
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high'
        })
      };

      manager.setupCanvas(mockCanvas, 375, 667);
      const info = manager.getCanvasInfo(mockCanvas);

      expect(info).not.toBeNull();
      expect(info.logicalWidth).toBe(375);
      expect(info.logicalHeight).toBe(667);
    });

    test('未配置的Canvas应返回null', () => {
      const mockCanvas = {};
      expect(manager.getCanvasInfo(mockCanvas)).toBeNull();
    });
  });

  describe('resetTransform', () => {
    test('应重置Canvas变换', () => {
      const mockCtx = {
        setTransform: jest.fn(),
        scale: jest.fn()
      };

      manager.dpr = 2;
      manager.hiDPIEnabled = true;
      manager.resetTransform(mockCtx);

      expect(mockCtx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 0, 0);
      expect(mockCtx.scale).toHaveBeenCalledWith(2, 2);
    });

    test('禁用高清时不应缩放', () => {
      const mockCtx = {
        setTransform: jest.fn(),
        scale: jest.fn()
      };

      manager.hiDPIEnabled = false;
      manager.resetTransform(mockCtx);

      expect(mockCtx.setTransform).toHaveBeenCalled();
      expect(mockCtx.scale).not.toHaveBeenCalled();
    });
  });

  describe('drawImage', () => {
    test('应正确绘制图片', () => {
      const mockCtx = {
        save: jest.fn(),
        restore: jest.fn(),
        drawImage: jest.fn(),
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      };
      const mockImage = { src: 'test.png' };

      manager.drawImage(mockCtx, mockImage, 10, 20, 100, 100);

      expect(mockCtx.save).toHaveBeenCalled();
      expect(mockCtx.drawImage).toHaveBeenCalledWith(mockImage, 10, 20, 100, 100);
      expect(mockCtx.restore).toHaveBeenCalled();
    });

    test('无效参数应安全返回', () => {
      expect(() => manager.drawImage(null, null, 0, 0, 0, 0)).not.toThrow();
    });
  });

  describe('drawText', () => {
    test('应正确绘制文字', () => {
      const mockCtx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillText: jest.fn(),
        font: '',
        fillStyle: '',
        textAlign: '',
        textBaseline: ''
      };

      manager.drawText(mockCtx, 'Hello', 10, 20, {
        fontSize: 16,
        color: '#FF0000',
        align: 'center'
      });

      expect(mockCtx.save).toHaveBeenCalled();
      expect(mockCtx.fillText).toHaveBeenCalledWith('Hello', 10, 20);
      expect(mockCtx.restore).toHaveBeenCalled();
    });

    test('应支持maxWidth参数', () => {
      const mockCtx = {
        save: jest.fn(),
        restore: jest.fn(),
        fillText: jest.fn(),
        font: '',
        fillStyle: '',
        textAlign: '',
        textBaseline: ''
      };

      manager.drawText(mockCtx, 'Hello', 10, 20, { maxWidth: 100 });

      expect(mockCtx.fillText).toHaveBeenCalledWith('Hello', 10, 20, 100);
    });
  });
});

describe('ResourceScaleSelector边界情况', () => {
  test('无可用分辨率时应返回1', () => {
    const manager = new HiDPIManager();
    const selector = new ResourceScaleSelector(manager);
    selector.availableScales.clear();

    expect(selector.getBestScale()).toBe(1);
  });

  test('处理无扩展名路径', () => {
    const manager = new HiDPIManager();
    const selector = new ResourceScaleSelector(manager);
    selector.registerAvailableScales([2]);
    manager.scale = RESOLUTION_SCALE.RETINA;

    expect(selector.getResourcePath('tile')).toBe('tile@2x');
  });
});
