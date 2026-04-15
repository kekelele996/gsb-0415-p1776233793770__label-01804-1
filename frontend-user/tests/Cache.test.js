/**
 * 缓存机制测试
 */
const { LRUCache, GameCache } = require('../src/utils/Cache.js');
const { Tile } = require('../src/core/Tile.js');
const { SUIT_TYPES } = require('../src/core/constants.js');
const { WinChecker } = require('../src/core/WinChecker.js');
const { ActionChecker } = require('../src/core/ActionChecker.js');

describe('LRUCache', () => {
  let cache;

  beforeEach(() => {
    cache = new LRUCache(5, 0); // 5个条目，不过期
  });

  describe('基本操作', () => {
    test('set和get应正常工作', () => {
      cache.set('key1', 'value1');
      expect(cache.get('key1')).toBe('value1');
    });

    test('获取不存在的键应返回undefined', () => {
      expect(cache.get('nonexistent')).toBeUndefined();
    });

    test('has应正确判断键是否存在', () => {
      cache.set('key1', 'value1');
      expect(cache.has('key1')).toBe(true);
      expect(cache.has('key2')).toBe(false);
    });

    test('delete应删除指定键', () => {
      cache.set('key1', 'value1');
      cache.delete('key1');
      expect(cache.has('key1')).toBe(false);
    });

    test('clear应清空所有缓存', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      cache.clear();
      expect(cache.has('key1')).toBe(false);
      expect(cache.has('key2')).toBe(false);
    });
  });

  describe('LRU淘汰策略', () => {
    test('超过容量时应淘汰最旧的条目', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      cache.set('key3', 'value3');
      cache.set('key4', 'value4');
      cache.set('key5', 'value5');
      cache.set('key6', 'value6'); // 超过容量

      expect(cache.has('key1')).toBe(false); // 最旧的被淘汰
      expect(cache.has('key6')).toBe(true);
    });

    test('访问条目应更新其位置', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      cache.set('key3', 'value3');
      cache.set('key4', 'value4');
      cache.set('key5', 'value5');

      // 访问key1，使其变为最近使用
      cache.get('key1');

      cache.set('key6', 'value6'); // 超过容量

      expect(cache.has('key1')).toBe(true); // key1不应被淘汰
      expect(cache.has('key2')).toBe(false); // key2应被淘汰
    });
  });

  describe('TTL过期', () => {
    test('过期条目应返回undefined', async () => {
      const ttlCache = new LRUCache(5, 50); // 50ms过期
      ttlCache.set('key1', 'value1');

      expect(ttlCache.get('key1')).toBe('value1');

      // 等待过期
      await new Promise(resolve => setTimeout(resolve, 60));

      expect(ttlCache.get('key1')).toBeUndefined();
    });

    test('has应检查过期', async () => {
      const ttlCache = new LRUCache(5, 50);
      ttlCache.set('key1', 'value1');

      expect(ttlCache.has('key1')).toBe(true);

      await new Promise(resolve => setTimeout(resolve, 60));

      expect(ttlCache.has('key1')).toBe(false);
    });
  });

  describe('统计功能', () => {
    test('应正确统计命中和未命中', () => {
      cache.set('key1', 'value1');

      cache.get('key1'); // 命中
      cache.get('key1'); // 命中
      cache.get('key2'); // 未命中

      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(67); // 2/3 ≈ 67%
    });
  });

  describe('getOrCompute', () => {
    test('缓存命中时不应调用计算函数', () => {
      let computeCount = 0;
      const computeFn = () => {
        computeCount++;
        return 'computed';
      };

      cache.set('key1', 'cached');

      const result = cache.getOrCompute('key1', computeFn);

      expect(result).toBe('cached');
      expect(computeCount).toBe(0);
    });

    test('缓存未命中时应调用计算函数并缓存结果', () => {
      let computeCount = 0;
      const computeFn = () => {
        computeCount++;
        return 'computed';
      };

      const result1 = cache.getOrCompute('key1', computeFn);
      const result2 = cache.getOrCompute('key1', computeFn);

      expect(result1).toBe('computed');
      expect(result2).toBe('computed');
      expect(computeCount).toBe(1); // 只计算一次
    });
  });

  describe('generateKey', () => {
    test('应生成一致的键', () => {
      const key1 = LRUCache.generateKey('a', 1, { x: 1 });
      const key2 = LRUCache.generateKey('a', 1, { x: 1 });
      expect(key1).toBe(key2);
    });

    test('不同参数应生成不同的键', () => {
      const key1 = LRUCache.generateKey('a', 1);
      const key2 = LRUCache.generateKey('a', 2);
      expect(key1).not.toBe(key2);
    });
  });
});

describe('GameCache', () => {
  let cache;

  beforeEach(() => {
    cache = new GameCache();
  });

  afterEach(() => {
    cache.clearAll();
  });

  describe('generateTilesKey', () => {
    test('应为相同牌组生成相同的键', () => {
      const tiles1 = [
        new Tile(SUIT_TYPES.WAN, 1),
        new Tile(SUIT_TYPES.WAN, 2)
      ];
      const tiles2 = [
        new Tile(SUIT_TYPES.WAN, 2),
        new Tile(SUIT_TYPES.WAN, 1)
      ];

      const key1 = cache.generateTilesKey(tiles1);
      const key2 = cache.generateTilesKey(tiles2);

      expect(key1).toBe(key2); // 排序后应相同
    });

    test('空数组应返回empty', () => {
      expect(cache.generateTilesKey([])).toBe('empty');
      expect(cache.generateTilesKey(null)).toBe('empty');
    });
  });

  describe('getCachedWinCheck', () => {
    test('应缓存胡牌判定结果', () => {
      let computeCount = 0;
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const melds = [];
      const checkFn = () => {
        computeCount++;
        return { canWin: false };
      };

      const result1 = cache.getCachedWinCheck(tiles, melds, checkFn);
      const result2 = cache.getCachedWinCheck(tiles, melds, checkFn);

      expect(result1.canWin).toBe(false);
      expect(result2.canWin).toBe(false);
      expect(computeCount).toBe(1); // 只计算一次
    });
  });

  describe('getCachedActionCheck', () => {
    test('应缓存操作判定结果', () => {
      let computeCount = 0;
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const target = new Tile(SUIT_TYPES.WAN, 2);
      const state = { chiCount: 0, isPlayerTurn: false };
      const checkFn = () => {
        computeCount++;
        return { peng: false };
      };

      const result1 = cache.getCachedActionCheck(tiles, target, state, checkFn);
      const result2 = cache.getCachedActionCheck(tiles, target, state, checkFn);

      expect(computeCount).toBe(1);
    });
  });

  describe('clearAll', () => {
    test('应清除所有缓存', () => {
      cache.winCheckCache.set('test', { value: 1, timestamp: Date.now() });
      cache.actionCheckCache.set('test', { value: 1, timestamp: Date.now() });

      cache.clearAll();

      expect(cache.winCheckCache.get('test')).toBeUndefined();
      expect(cache.actionCheckCache.get('test')).toBeUndefined();
    });
  });

  describe('getStats', () => {
    test('应返回所有缓存的统计', () => {
      const stats = cache.getStats();

      expect(stats).toHaveProperty('winCheck');
      expect(stats).toHaveProperty('actionCheck');
      expect(stats).toHaveProperty('analysis');
      expect(stats).toHaveProperty('score');
    });
  });

  describe('getOverallHitRate', () => {
    test('无访问时应返回0', () => {
      expect(cache.getOverallHitRate()).toBe(0);
    });

    test('有访问时应返回正确的命中率', () => {
      // 模拟一些缓存访问
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const checkFn = () => ({ canWin: false });

      // 第一次调用 - miss
      cache.getCachedWinCheck(tiles, [], checkFn);
      // 第二次调用 - hit
      cache.getCachedWinCheck(tiles, [], checkFn);

      const hitRate = cache.getOverallHitRate();
      expect(hitRate).toBeGreaterThan(0);
    });
  });

  describe('clearByType', () => {
    test('应清除win类型缓存', () => {
      cache.winCheckCache.set('test', { value: 1, timestamp: Date.now() });
      cache.clearByType('win');
      expect(cache.winCheckCache.get('test')).toBeUndefined();
    });

    test('应清除action类型缓存', () => {
      cache.actionCheckCache.set('test', { value: 1, timestamp: Date.now() });
      cache.clearByType('action');
      expect(cache.actionCheckCache.get('test')).toBeUndefined();
    });

    test('应清除analysis类型缓存', () => {
      cache.analysisCache.set('test', { value: 1, timestamp: Date.now() });
      cache.clearByType('analysis');
      expect(cache.analysisCache.get('test')).toBeUndefined();
    });

    test('应清除score类型缓存', () => {
      cache.scoreCache.set('test', { value: 1, timestamp: Date.now() });
      cache.clearByType('score');
      expect(cache.scoreCache.get('test')).toBeUndefined();
    });

    test('未知类型不应报错', () => {
      expect(() => cache.clearByType('unknown')).not.toThrow();
    });
  });

  describe('getCachedAnalysis', () => {
    test('应缓存牌型分析结果', () => {
      let computeCount = 0;
      const tiles = [new Tile(SUIT_TYPES.WAN, 1), new Tile(SUIT_TYPES.WAN, 2)];
      const analysisFn = () => {
        computeCount++;
        return { suits: ['wan'], count: 2 };
      };

      const result1 = cache.getCachedAnalysis(tiles, analysisFn);
      const result2 = cache.getCachedAnalysis(tiles, analysisFn);

      expect(result1.count).toBe(2);
      expect(result2.count).toBe(2);
      expect(computeCount).toBe(1);
    });
  });

  describe('getCachedScore', () => {
    test('应缓存分数计算结果', () => {
      let computeCount = 0;
      const calcFn = () => {
        computeCount++;
        return 100;
      };

      const result1 = cache.getCachedScore('hu', { fanTypes: ['pinghu'] }, calcFn);
      const result2 = cache.getCachedScore('hu', { fanTypes: ['pinghu'] }, calcFn);

      expect(result1).toBe(100);
      expect(result2).toBe(100);
      expect(computeCount).toBe(1);
    });
  });

  describe('getCachedActionCheck with null target', () => {
    test('目标牌为null时应正常工作', () => {
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const state = { chiCount: 0, isPlayerTurn: true };
      const checkFn = () => ({ anGang: [] });

      const result = cache.getCachedActionCheck(tiles, null, state, checkFn);
      expect(result.anGang).toEqual([]);
    });
  });

  describe('getCachedWinCheck with melds', () => {
    test('有亮牌时应正确生成缓存键', () => {
      let computeCount = 0;
      const tiles = [new Tile(SUIT_TYPES.WAN, 1)];
      const melds = [{
        type: 'peng',
        tiles: [new Tile(SUIT_TYPES.WAN, 2), new Tile(SUIT_TYPES.WAN, 2), new Tile(SUIT_TYPES.WAN, 2)]
      }];
      const checkFn = () => {
        computeCount++;
        return { canWin: false };
      };

      cache.getCachedWinCheck(tiles, melds, checkFn);
      cache.getCachedWinCheck(tiles, melds, checkFn);

      expect(computeCount).toBe(1);
    });
  });
});

describe('WinChecker缓存集成', () => {
  beforeEach(() => {
    WinChecker.clearCache();
  });

  test('相同输入应使用缓存', () => {
    const tiles = [
      new Tile(SUIT_TYPES.WAN, 1),
      new Tile(SUIT_TYPES.WAN, 2),
      new Tile(SUIT_TYPES.WAN, 3)
    ];

    // 第一次调用
    const result1 = WinChecker.checkWin(tiles, []);
    // 第二次调用（应使用缓存）
    const result2 = WinChecker.checkWin(tiles, []);

    expect(result1.canWin).toBe(result2.canWin);
  });

  test('getCacheStats应返回缓存统计', () => {
    const stats = WinChecker.getCacheStats();
    expect(stats).toHaveProperty('size');
    expect(stats).toHaveProperty('maxSize');
  });
});

describe('ActionChecker缓存集成', () => {
  beforeEach(() => {
    ActionChecker.clearCache();
  });

  test('相同输入应使用缓存', () => {
    const tiles = [
      new Tile(SUIT_TYPES.WAN, 1),
      new Tile(SUIT_TYPES.WAN, 1)
    ];
    const target = new Tile(SUIT_TYPES.WAN, 1);
    const state = { chiCount: 0, isPlayerTurn: false, melds: [] };

    // 第一次调用
    const result1 = ActionChecker.getAvailableActions(tiles, target, state);
    // 第二次调用（应使用缓存）
    const result2 = ActionChecker.getAvailableActions(tiles, target, state);

    expect(result1.peng).toBe(result2.peng);
  });

  test('getCacheStats应返回缓存统计', () => {
    const stats = ActionChecker.getCacheStats();
    expect(stats).toHaveProperty('size');
    expect(stats).toHaveProperty('maxSize');
  });
});
