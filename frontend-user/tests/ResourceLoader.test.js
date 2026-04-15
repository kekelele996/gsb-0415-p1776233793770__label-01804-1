/**
 * 资源加载器测试
 */
const {
  ResourceLoader,
  GameResourceLoader,
  RESOURCE_TYPE,
  LOAD_STATUS
} = require('../src/utils/ResourceLoader.js');

describe('ResourceLoader', () => {
  let loader;

  beforeEach(() => {
    loader = new ResourceLoader();
  });

  afterEach(() => {
    loader.clear();
  });

  describe('基本功能', () => {
    test('初始状态应正确', () => {
      expect(loader.cache.size).toBe(0);
      expect(loader.queue.length).toBe(0);
      expect(loader.isLoading).toBe(false);
    });

    test('add应添加资源到队列', () => {
      loader.add('test', 'test.png', RESOURCE_TYPE.IMAGE);

      expect(loader.queue.length).toBe(1);
      expect(loader.status.get('test')).toBe(LOAD_STATUS.PENDING);
      expect(loader.progress.total).toBe(1);
    });

    test('重复添加相同key应跳过', () => {
      loader.add('test', 'test.png', RESOURCE_TYPE.IMAGE);
      loader.cache.set('test', {}); // 模拟已缓存
      loader.add('test', 'test2.png', RESOURCE_TYPE.IMAGE);

      expect(loader.queue.length).toBe(1);
    });

    test('addBatch应批量添加资源', () => {
      loader.addBatch([
        { key: 'img1', url: 'img1.png', type: RESOURCE_TYPE.IMAGE },
        { key: 'img2', url: 'img2.png', type: RESOURCE_TYPE.IMAGE },
        { key: 'audio1', url: 'audio1.mp3', type: RESOURCE_TYPE.AUDIO }
      ]);

      expect(loader.queue.length).toBe(3);
      expect(loader.progress.total).toBe(3);
    });
  });

  describe('便捷方法', () => {
    test('addImage应添加图片资源', () => {
      loader.addImage('img', 'test.png');

      expect(loader.queue[0].type).toBe(RESOURCE_TYPE.IMAGE);
    });

    test('addAudio应添加音频资源', () => {
      loader.addAudio('audio', 'test.mp3');

      expect(loader.queue[0].type).toBe(RESOURCE_TYPE.AUDIO);
    });

    test('addJSON应添加JSON资源', () => {
      loader.addJSON('config', 'config.json');

      expect(loader.queue[0].type).toBe(RESOURCE_TYPE.JSON);
    });
  });

  describe('事件系统', () => {
    test('on应添加事件监听', () => {
      const callback = jest.fn();
      loader.on('test', callback);

      loader.emit('test', { data: 1 });

      expect(callback).toHaveBeenCalledWith({ data: 1 });
    });

    test('off应移除事件监听', () => {
      const callback = jest.fn();
      loader.on('test', callback);
      loader.off('test', callback);

      loader.emit('test', { data: 1 });

      expect(callback).not.toHaveBeenCalled();
    });

    test('emit应触发所有监听器', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();
      loader.on('test', callback1);
      loader.on('test', callback2);

      loader.emit('test', { data: 1 });

      expect(callback1).toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
    });

    test('监听器错误不应影响其他监听器', () => {
      const callback1 = jest.fn(() => { throw new Error('test'); });
      const callback2 = jest.fn();
      loader.on('test', callback1);
      loader.on('test', callback2);

      loader.emit('test', { data: 1 });

      expect(callback2).toHaveBeenCalled();
    });
  });

  describe('加载功能', () => {
    test('loadAll空队列应立即完成', async () => {
      const onComplete = jest.fn();
      loader.on('complete', onComplete);

      await loader.loadAll();

      expect(onComplete).toHaveBeenCalled();
    });

    test('loadAll应触发start事件', async () => {
      const onStart = jest.fn();
      loader.on('start', onStart);
      loader.add('test', 'test.png', RESOURCE_TYPE.IMAGE);

      await loader.loadAll();

      expect(onStart).toHaveBeenCalledWith({ total: 1 });
    });

    test('loadAll重复调用应拒绝', async () => {
      loader.add('test', 'test.png', RESOURCE_TYPE.IMAGE);
      loader.isLoading = true;

      await expect(loader.loadAll()).rejects.toThrow('Already loading');
    });

    test('loadResource应更新状态', async () => {
      const item = {
        key: 'test',
        url: 'test.png',
        type: RESOURCE_TYPE.IMAGE,
        options: {}
      };

      await loader.loadResource(item);

      expect(loader.status.get('test')).toBe(LOAD_STATUS.LOADED);
      expect(loader.progress.loaded).toBe(1);
    });

    test('loadResource失败应更新错误状态', async () => {
      // 模拟加载失败
      loader.loadImage = jest.fn().mockRejectedValue(new Error('Load failed'));

      const item = {
        key: 'test',
        url: 'test.png',
        type: RESOURCE_TYPE.IMAGE,
        options: {}
      };

      await loader.loadResource(item);

      expect(loader.status.get('test')).toBe(LOAD_STATUS.ERROR);
      expect(loader.progress.failed).toBe(1);
    });

    test('required资源加载失败应抛出错误', async () => {
      loader.loadImage = jest.fn().mockRejectedValue(new Error('Load failed'));

      const item = {
        key: 'test',
        url: 'test.png',
        type: RESOURCE_TYPE.IMAGE,
        options: { required: true }
      };

      await expect(loader.loadResource(item)).rejects.toThrow('Load failed');
    });
  });

  describe('资源访问', () => {
    test('get应返回缓存的资源', () => {
      const resource = { data: 'test' };
      loader.cache.set('test', resource);

      expect(loader.get('test')).toBe(resource);
    });

    test('has应检查资源是否已加载', () => {
      loader.cache.set('test', {});
      loader.status.set('test', LOAD_STATUS.LOADED);

      expect(loader.has('test')).toBe(true);
      expect(loader.has('nonexistent')).toBe(false);
    });

    test('getStatus应返回加载状态', () => {
      loader.status.set('test', LOAD_STATUS.LOADING);

      expect(loader.getStatus('test')).toBe(LOAD_STATUS.LOADING);
      expect(loader.getStatus('nonexistent')).toBe(LOAD_STATUS.PENDING);
    });
  });

  describe('进度统计', () => {
    test('getProgress应返回正确的进度', () => {
      loader.progress = { total: 10, loaded: 5, failed: 1 };

      const progress = loader.getProgress();

      expect(progress.total).toBe(10);
      expect(progress.loaded).toBe(5);
      expect(progress.failed).toBe(1);
      expect(progress.percent).toBe(50);
    });

    test('空队列进度应为0', () => {
      const progress = loader.getProgress();

      expect(progress.percent).toBe(0);
    });
  });

  describe('资源清理', () => {
    test('remove应删除指定资源', () => {
      loader.cache.set('test', {});
      loader.status.set('test', LOAD_STATUS.LOADED);

      loader.remove('test');

      expect(loader.cache.has('test')).toBe(false);
      expect(loader.status.has('test')).toBe(false);
    });

    test('remove应调用资源的destroy方法', () => {
      const destroy = jest.fn();
      loader.cache.set('test', { destroy });

      loader.remove('test');

      expect(destroy).toHaveBeenCalled();
    });

    test('clear应清除所有资源', () => {
      loader.cache.set('test1', {});
      loader.cache.set('test2', {});
      loader.status.set('test1', LOAD_STATUS.LOADED);
      loader.status.set('test2', LOAD_STATUS.LOADED);
      loader.queue.push({ key: 'test3' });
      loader.progress = { total: 3, loaded: 2, failed: 0 };

      loader.clear();

      expect(loader.cache.size).toBe(0);
      expect(loader.status.size).toBe(0);
      expect(loader.queue.length).toBe(0);
      expect(loader.progress.total).toBe(0);
    });
  });

  describe('统计功能', () => {
    test('getStats应返回完整统计', () => {
      loader.cache.set('test', {});
      loader.queue.push({ key: 'pending' });
      loader.progress = { total: 2, loaded: 1, failed: 0 };

      const stats = loader.getStats();

      expect(stats.cached).toBe(1);
      expect(stats.pending).toBe(1);
      expect(stats.progress.percent).toBe(50);
    });
  });

  describe('优先级排序', () => {
    test('loadAll应按优先级排序', async () => {
      loader.add('low', 'low.png', RESOURCE_TYPE.IMAGE, { priority: 1 });
      loader.add('high', 'high.png', RESOURCE_TYPE.IMAGE, { priority: 10 });
      loader.add('medium', 'medium.png', RESOURCE_TYPE.IMAGE, { priority: 5 });

      // 开始加载前检查队列顺序
      const loadOrder = [];
      const originalLoadResource = loader.loadResource.bind(loader);
      loader.loadResource = async (item) => {
        loadOrder.push(item.key);
        return originalLoadResource(item);
      };

      await loader.loadAll();

      expect(loadOrder[0]).toBe('high');
      expect(loadOrder[1]).toBe('medium');
      expect(loadOrder[2]).toBe('low');
    });
  });
});

describe('GameResourceLoader', () => {
  let loader;

  beforeEach(() => {
    loader = new GameResourceLoader();
  });

  afterEach(() => {
    loader.clear();
  });

  describe('游戏资源添加', () => {
    test('addTileImages应添加所有牌面图片', () => {
      loader.addTileImages();

      // 3种花色 * 9 + 7种风牌 + 1牌背 = 35
      expect(loader.queue.length).toBe(35);
    });

    test('addSoundEffects应添加所有音效', () => {
      loader.addSoundEffects();

      expect(loader.queue.length).toBe(9);
    });

    test('addUIImages应添加UI图片', () => {
      loader.addUIImages();

      expect(loader.queue.length).toBe(6);
    });

    test('addConfigFiles应添加配置文件', () => {
      loader.addConfigFiles();

      expect(loader.queue.length).toBe(1);
      expect(loader.queue[0].options.required).toBe(true);
    });
  });

  describe('资源获取', () => {
    test('getTileImage应返回牌面图片', () => {
      const mockImage = { src: 'test.png' };
      loader.cache.set('tile_wan_1', mockImage);

      expect(loader.getTileImage('wan', 1)).toBe(mockImage);
    });

    test('getSound应返回音效', () => {
      const mockSound = { play: jest.fn() };
      loader.cache.set('sound_chi', mockSound);

      expect(loader.getSound('chi')).toBe(mockSound);
    });

    test('getUIImage应返回UI图片', () => {
      const mockImage = { src: 'button.png' };
      loader.cache.set('ui_button', mockImage);

      expect(loader.getUIImage('button')).toBe(mockImage);
    });
  });

  describe('音效播放', () => {
    test('playSound应播放音效', () => {
      const mockSound = { play: jest.fn(), seek: jest.fn() };
      loader.cache.set('sound_chi', mockSound);

      loader.playSound('chi');

      expect(mockSound.seek).toHaveBeenCalledWith(0);
      expect(mockSound.play).toHaveBeenCalled();
    });

    test('playSound不存在的音效应静默失败', () => {
      expect(() => loader.playSound('nonexistent')).not.toThrow();
    });
  });

  describe('预加载', () => {
    test('preloadGameResources应添加所有游戏资源', async () => {
      const onProgress = jest.fn();

      // 不实际加载，只检查队列
      loader.loadAll = jest.fn().mockResolvedValue({});

      await loader.preloadGameResources({ onProgress });

      // 35牌面 + 9音效 + 6UI + 1配置 = 51
      expect(loader.progress.total).toBe(51);
    });

    test('preloadGameResources应注册进度回调', async () => {
      const onProgress = jest.fn();
      loader.loadAll = jest.fn().mockResolvedValue({});

      await loader.preloadGameResources({ onProgress });

      // 触发进度事件
      loader.emit('progress', { percent: 50 });

      expect(onProgress).toHaveBeenCalledWith({ percent: 50 });
    });
  });
});

describe('RESOURCE_TYPE', () => {
  test('应包含所有资源类型', () => {
    expect(RESOURCE_TYPE.IMAGE).toBe('image');
    expect(RESOURCE_TYPE.AUDIO).toBe('audio');
    expect(RESOURCE_TYPE.JSON).toBe('json');
    expect(RESOURCE_TYPE.FONT).toBe('font');
  });
});

describe('LOAD_STATUS', () => {
  test('应包含所有加载状态', () => {
    expect(LOAD_STATUS.PENDING).toBe('pending');
    expect(LOAD_STATUS.LOADING).toBe('loading');
    expect(LOAD_STATUS.LOADED).toBe('loaded');
    expect(LOAD_STATUS.ERROR).toBe('error');
  });
});

describe('ResourceLoader加载方法', () => {
  let loader;

  beforeEach(() => {
    loader = new ResourceLoader();
  });

  afterEach(() => {
    loader.clear();
  });

  describe('loadImage', () => {
    test('测试环境应返回模拟图片对象', async () => {
      const result = await loader.loadImage('test.png');
      expect(result.src).toBe('test.png');
      expect(result.width).toBe(100);
      expect(result.height).toBe(100);
    });

    test('应支持crossOrigin选项', async () => {
      const result = await loader.loadImage('test.png', { crossOrigin: 'anonymous' });
      expect(result).toBeDefined();
    });
  });

  describe('loadAudio', () => {
    test('测试环境应返回模拟音频对象', async () => {
      const result = await loader.loadAudio('test.mp3');
      expect(result.src).toBe('test.mp3');
      expect(typeof result.play).toBe('function');
      expect(typeof result.pause).toBe('function');
    });

    test('应支持timeout选项', async () => {
      const result = await loader.loadAudio('test.mp3', { timeout: 1000 });
      expect(result).toBeDefined();
    });
  });

  describe('loadJSON', () => {
    test('测试环境应处理JSON加载', async () => {
      // 在测试环境中，fetch可能存在，所以我们mock它
      const originalFetch = global.fetch;
      global.fetch = undefined;

      const result = await loader.loadJSON('config.json');
      expect(result).toEqual({});

      global.fetch = originalFetch;
    });

    test('fetch存在时应使用fetch加载', async () => {
      const mockData = { test: 'data' };
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        json: () => Promise.resolve(mockData)
      });

      const result = await loader.loadJSON('config.json');
      expect(result).toEqual(mockData);

      global.fetch = originalFetch;
    });

    test('fetch失败时应抛出错误', async () => {
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

      await expect(loader.loadJSON('config.json')).rejects.toThrow('Failed to load JSON');

      global.fetch = originalFetch;
    });
  });

  describe('loadFont', () => {
    test('测试环境应返回字体对象', async () => {
      const result = await loader.loadFont('font.woff', { fontFamily: 'TestFont' });
      expect(result.fontFamily).toBe('TestFont');
    });

    test('无fontFamily选项时应使用默认值', async () => {
      const result = await loader.loadFont('font.woff');
      expect(result.fontFamily).toBe('CustomFont');
    });
  });

  describe('loadResource不同类型', () => {
    test('应加载FONT类型资源', async () => {
      const item = {
        key: 'testFont',
        url: 'font.woff',
        type: RESOURCE_TYPE.FONT,
        options: { fontFamily: 'TestFont' }
      };

      await loader.loadResource(item);

      expect(loader.status.get('testFont')).toBe(LOAD_STATUS.LOADED);
      expect(loader.cache.get('testFont').fontFamily).toBe('TestFont');
    });

    test('未知资源类型应抛出错误', async () => {
      const item = {
        key: 'test',
        url: 'test.xyz',
        type: 'unknown',
        options: {}
      };

      await loader.loadResource(item);

      expect(loader.status.get('test')).toBe(LOAD_STATUS.ERROR);
    });

    test('应触发load事件', async () => {
      const onLoad = jest.fn();
      loader.on('load', onLoad);

      const item = {
        key: 'test',
        url: 'test.png',
        type: RESOURCE_TYPE.IMAGE,
        options: {}
      };

      await loader.loadResource(item);

      expect(onLoad).toHaveBeenCalledWith(expect.objectContaining({
        key: 'test',
        type: RESOURCE_TYPE.IMAGE
      }));
    });

    test('失败时应触发error事件', async () => {
      const onError = jest.fn();
      loader.on('error', onError);
      loader.loadImage = jest.fn().mockRejectedValue(new Error('Load failed'));

      const item = {
        key: 'test',
        url: 'test.png',
        type: RESOURCE_TYPE.IMAGE,
        options: {}
      };

      await loader.loadResource(item);

      expect(onError).toHaveBeenCalledWith(expect.objectContaining({
        key: 'test',
        url: 'test.png'
      }));
    });
  });

  describe('remove资源释放', () => {
    test('应调用资源的close方法', () => {
      const close = jest.fn();
      loader.cache.set('test', { close });

      loader.remove('test');

      expect(close).toHaveBeenCalled();
    });

    test('无destroy和close方法时应正常删除', () => {
      loader.cache.set('test', { data: 'test' });
      loader.status.set('test', LOAD_STATUS.LOADED);

      loader.remove('test');

      expect(loader.cache.has('test')).toBe(false);
    });
  });

  describe('off移除不存在的监听器', () => {
    test('移除不存在的事件应安全处理', () => {
      const callback = jest.fn();
      expect(() => loader.off('nonexistent', callback)).not.toThrow();
    });

    test('移除不存在的回调应安全处理', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();
      loader.on('test', callback1);

      expect(() => loader.off('test', callback2)).not.toThrow();

      loader.emit('test', {});
      expect(callback1).toHaveBeenCalled();
    });
  });
});

describe('GameResourceLoader高级功能', () => {
  let loader;

  beforeEach(() => {
    loader = new GameResourceLoader();
  });

  afterEach(() => {
    loader.clear();
  });

  describe('playSound边界情况', () => {
    test('音效无seek方法时应正常播放', () => {
      const mockSound = { play: jest.fn() };
      loader.cache.set('sound_chi', mockSound);

      loader.playSound('chi');

      expect(mockSound.play).toHaveBeenCalled();
    });
  });

  describe('getTileImage不存在的牌', () => {
    test('获取不存在的牌面图片应返回undefined', () => {
      expect(loader.getTileImage('wan', 10)).toBeUndefined();
    });
  });

  describe('getSound不存在的音效', () => {
    test('获取不存在的音效应返回undefined', () => {
      expect(loader.getSound('nonexistent')).toBeUndefined();
    });
  });

  describe('getUIImage不存在的UI图片', () => {
    test('获取不存在的UI图片应返回undefined', () => {
      expect(loader.getUIImage('nonexistent')).toBeUndefined();
    });
  });
});
