/**
 * 资源预加载管理器
 * 实现资源预加载与异步加载机制，优化游戏启动时间
 */

(function(global) {

  /**
 * 资源类型枚举
 */
  const RESOURCE_TYPE = {
    IMAGE: 'image',
    AUDIO: 'audio',
    JSON: 'json',
    FONT: 'font'
  };

  /**
 * 加载状态枚举
 */
  const LOAD_STATUS = {
    PENDING: 'pending',
    LOADING: 'loading',
    LOADED: 'loaded',
    ERROR: 'error'
  };

  /**
 * 资源加载器类
 * @class ResourceLoader
 */
  class ResourceLoader {
    constructor() {
    // 资源缓存
      this.cache = new Map();
      // 加载队列
      this.queue = [];
      // 加载状态
      this.status = new Map();
      // 加载进度
      this.progress = {
        total: 0,
        loaded: 0,
        failed: 0
      };
      // 事件监听器
      this.listeners = new Map();
      // 是否正在加载
      this.isLoading = false;
      // 并发加载数
      this.concurrency = 4;
      // 当前加载数
      this.activeLoads = 0;
    }

    /**
   * 添加事件监听
   * @param {string} event - 事件名
   * @param {Function} callback - 回调函数
   */
    on(event, callback) {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      this.listeners.get(event).push(callback);
    }

    /**
   * 移除事件监听
   * @param {string} event - 事件名
   * @param {Function} callback - 回调函数
   */
    off(event, callback) {
      const callbacks = this.listeners.get(event);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }
      }
    }

    /**
   * 触发事件
   * @param {string} event - 事件名
   * @param {*} data - 事件数据
   */
    emit(event, data) {
      const callbacks = this.listeners.get(event);
      if (callbacks) {
        callbacks.forEach(cb => {
          try {
            cb(data);
          } catch (e) {
            console.error(`Error in listener for ${event}:`, e);
          }
        });
      }
    }

    /**
   * 添加资源到加载队列
   * @param {string} key - 资源键名
   * @param {string} url - 资源URL
   * @param {string} type - 资源类型
   * @param {Object} options - 加载选项
   */
    add(key, url, type = RESOURCE_TYPE.IMAGE, options = {}) {
      if (this.cache.has(key)) {
        return; // 已缓存，跳过
      }

      this.queue.push({
        key,
        url,
        type,
        options,
        priority: options.priority || 0
      });

      this.status.set(key, LOAD_STATUS.PENDING);
      this.progress.total++;
    }

    /**
   * 批量添加资源
   * @param {Array} resources - 资源数组 [{key, url, type, options}]
   */
    addBatch(resources) {
      resources.forEach(res => {
        this.add(res.key, res.url, res.type, res.options);
      });
    }

    /**
   * 添加图片资源
   * @param {string} key - 资源键名
   * @param {string} url - 图片URL
   * @param {Object} options - 选项
   */
    addImage(key, url, options = {}) {
      this.add(key, url, RESOURCE_TYPE.IMAGE, options);
    }

    /**
   * 添加音频资源
   * @param {string} key - 资源键名
   * @param {string} url - 音频URL
   * @param {Object} options - 选项
   */
    addAudio(key, url, options = {}) {
      this.add(key, url, RESOURCE_TYPE.AUDIO, options);
    }

    /**
   * 添加JSON资源
   * @param {string} key - 资源键名
   * @param {string} url - JSON URL
   * @param {Object} options - 选项
   */
    addJSON(key, url, options = {}) {
      this.add(key, url, RESOURCE_TYPE.JSON, options);
    }

    /**
   * 开始加载所有资源
   * @returns {Promise} 加载完成的Promise
   */
    async loadAll() {
      if (this.isLoading) {
        return Promise.reject(new Error('Already loading'));
      }

      if (this.queue.length === 0) {
        this.emit('complete', this.progress);
        return Promise.resolve();
      }

      this.isLoading = true;
      this.emit('start', { total: this.progress.total });

      // 按优先级排序
      this.queue.sort((a, b) => b.priority - a.priority);

      return new Promise((resolve, reject) => {
        this.loadNext(resolve, reject);
      });
    }

    /**
   * 加载下一个资源
   * @param {Function} resolve - Promise resolve
   * @param {Function} reject - Promise reject
   */
    loadNext(resolve, reject) {
    // 检查是否完成
      if (this.queue.length === 0 && this.activeLoads === 0) {
        this.isLoading = false;
        this.emit('complete', this.progress);
        resolve(this.progress);
        return;
      }

      // 并发控制
      while (this.activeLoads < this.concurrency && this.queue.length > 0) {
        const item = this.queue.shift();
        this.activeLoads++;
        this.loadResource(item)
          .then(() => {
            this.activeLoads--;
            this.loadNext(resolve, reject);
          })
          .catch(() => {
            this.activeLoads--;
            this.loadNext(resolve, reject);
          });
      }
    }

    /**
   * 加载单个资源
   * @param {Object} item - 资源项
   * @returns {Promise}
   */
    async loadResource(item) {
      const { key, url, type, options } = item;
      this.status.set(key, LOAD_STATUS.LOADING);

      try {
        let resource;

        switch (type) {
        case RESOURCE_TYPE.IMAGE:
          resource = await this.loadImage(url, options);
          break;
        case RESOURCE_TYPE.AUDIO:
          resource = await this.loadAudio(url, options);
          break;
        case RESOURCE_TYPE.JSON:
          resource = await this.loadJSON(url, options);
          break;
        case RESOURCE_TYPE.FONT:
          resource = await this.loadFont(url, options);
          break;
        default:
          throw new Error(`Unknown resource type: ${type}`);
        }

        this.cache.set(key, resource);
        this.status.set(key, LOAD_STATUS.LOADED);
        this.progress.loaded++;

        this.emit('progress', {
          key,
          loaded: this.progress.loaded,
          total: this.progress.total,
          percent: Math.round((this.progress.loaded / this.progress.total) * 100)
        });

        this.emit('load', { key, resource, type });

        return resource;
      } catch (error) {
        this.status.set(key, LOAD_STATUS.ERROR);
        this.progress.failed++;

        this.emit('error', { key, url, error });

        if (options.required) {
          throw error;
        }

        return null;
      }
    }

    /**
   * 加载图片
   * @param {string} url - 图片URL
   * @param {Object} options - 选项
   * @returns {Promise<Image>}
   */
    loadImage(url, options = {}) {
      return new Promise((resolve, reject) => {
      // 微信小游戏环境
        if (typeof wx !== 'undefined' && wx.createImage) {
          const img = wx.createImage();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
          img.src = url;
        }
        // 浏览器环境
        else if (typeof Image !== 'undefined') {
          const img = new Image();
          if (options.crossOrigin) {
            img.crossOrigin = options.crossOrigin;
          }
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
          img.src = url;
        }
        // 测试环境
        else {
          resolve({ src: url, width: 100, height: 100 });
        }
      });
    }

    /**
   * 加载音频
   * @param {string} url - 音频URL
   * @param {Object} options - 选项
   * @returns {Promise}
   */
    loadAudio(url, options = {}) {
      return new Promise((resolve, reject) => {
      // 微信小游戏环境
        if (typeof wx !== 'undefined' && wx.createInnerAudioContext) {
          const audio = wx.createInnerAudioContext();
          audio.src = url;

          const onCanplay = () => {
            audio.offCanplay(onCanplay);
            audio.offError(onError);
            resolve(audio);
          };

          const onError = () => {
            audio.offCanplay(onCanplay);
            audio.offError(onError);
            reject(new Error(`Failed to load audio: ${url}`));
          };

          audio.onCanplay(onCanplay);
          audio.onError(onError);

          // 超时处理
          setTimeout(() => {
            audio.offCanplay(onCanplay);
            audio.offError(onError);
            resolve(audio); // 即使未完全加载也返回
          }, options.timeout || 5000);
        }
        // 浏览器环境
        else if (typeof Audio !== 'undefined') {
          const audio = new Audio();
          audio.preload = 'auto';

          audio.oncanplaythrough = () => resolve(audio);
          audio.onerror = () => reject(new Error(`Failed to load audio: ${url}`));
          audio.src = url;
        }
        // 测试环境
        else {
          resolve({ src: url, play: () => {}, pause: () => {} });
        }
      });
    }

    /**
   * 加载JSON
   * @param {string} url - JSON URL
   * @returns {Promise<Object>}
   */
    loadJSON(url) {
      return new Promise((resolve, reject) => {
      // 微信小游戏环境
        if (typeof wx !== 'undefined' && wx.request) {
          wx.request({
            url,
            method: 'GET',
            dataType: 'json',
            success: (res) => resolve(res.data),
            fail: () => reject(new Error(`Failed to load JSON: ${url}`))
          });
        }
        // 浏览器环境
        else if (typeof fetch !== 'undefined') {
          fetch(url)
            .then(res => res.json())
            .then(resolve)
            .catch(() => reject(new Error(`Failed to load JSON: ${url}`)));
        }
        // 测试环境
        else {
          resolve({});
        }
      });
    }

    /**
   * 加载字体
   * @param {string} url - 字体URL
   * @param {Object} options - 选项
   * @returns {Promise}
   */
    loadFont(url, options = {}) {
      return new Promise((resolve, reject) => {
        const fontFamily = options.fontFamily || 'CustomFont';

        // 微信小游戏环境
        if (typeof wx !== 'undefined' && wx.loadFont) {
          wx.loadFont({
            family: fontFamily,
            source: `url("${url}")`,
            success: () => resolve({ fontFamily }),
            fail: () => reject(new Error(`Failed to load font: ${url}`))
          });
        }
        // 浏览器环境
        else if (typeof FontFace !== 'undefined') {
          const font = new FontFace(fontFamily, `url(${url})`);
          font.load()
            .then(loadedFont => {
              document.fonts.add(loadedFont);
              resolve({ fontFamily });
            })
            .catch(() => reject(new Error(`Failed to load font: ${url}`)));
        }
        // 测试环境
        else {
          resolve({ fontFamily });
        }
      });
    }

    /**
   * 获取已加载的资源
   * @param {string} key - 资源键名
   * @returns {*} 资源对象
   */
    get(key) {
      return this.cache.get(key);
    }

    /**
   * 检查资源是否已加载
   * @param {string} key - 资源键名
   * @returns {boolean}
   */
    has(key) {
      return this.cache.has(key) && this.status.get(key) === LOAD_STATUS.LOADED;
    }

    /**
   * 获取资源加载状态
   * @param {string} key - 资源键名
   * @returns {string}
   */
    getStatus(key) {
      return this.status.get(key) || LOAD_STATUS.PENDING;
    }

    /**
   * 获取加载进度
   * @returns {Object}
   */
    getProgress() {
      return {
        ...this.progress,
        percent: this.progress.total > 0
          ? Math.round((this.progress.loaded / this.progress.total) * 100)
          : 0
      };
    }

    /**
   * 清除指定资源
   * @param {string} key - 资源键名
   */
    remove(key) {
      const resource = this.cache.get(key);

      // 释放资源
      if (resource) {
        if (resource.destroy) {
          resource.destroy();
        } else if (resource.close) {
          resource.close();
        }
      }

      this.cache.delete(key);
      this.status.delete(key);
    }

    /**
   * 清除所有资源
   */
    clear() {
      this.cache.forEach((resource, key) => {
        this.remove(key);
      });

      this.cache.clear();
      this.status.clear();
      this.queue = [];
      this.progress = { total: 0, loaded: 0, failed: 0 };
    }

    /**
   * 获取缓存统计
   * @returns {Object}
   */
    getStats() {
      return {
        cached: this.cache.size,
        pending: this.queue.length,
        progress: this.getProgress()
      };
    }
  }

  /**
 * 游戏资源预加载器
 * 专门用于麻将游戏的资源预加载
 */
  class GameResourceLoader extends ResourceLoader {
    constructor() {
      super();
      this.tileImages = new Map();
      this.soundEffects = new Map();
    }

    /**
   * 预加载游戏核心资源
   * @param {Object} options - 选项
   * @returns {Promise}
   */
    async preloadGameResources(options = {}) {
      const { onProgress } = options;

      if (onProgress) {
        this.on('progress', onProgress);
      }

      // 添加牌面图片（如果使用图片而非Canvas绘制）
      this.addTileImages();

      // 添加音效
      this.addSoundEffects();

      // 添加UI图片
      this.addUIImages();

      // 添加配置文件
      this.addConfigFiles();

      // 开始加载
      return this.loadAll();
    }

    /**
   * 添加牌面图片资源
   */
    addTileImages() {
      const suits = ['wan', 'tong', 'tiao'];
      const winds = ['dong', 'nan', 'xi', 'bei', 'zhong', 'fa', 'bai'];

      // 数字牌 1-9
      suits.forEach(suit => {
        for (let i = 1; i <= 9; i++) {
          this.addImage(
            `tile_${suit}_${i}`,
            `assets/images/tiles/${suit}_${i}.png`,
            { priority: 10 }
          );
        }
      });

      // 风牌
      winds.forEach(wind => {
        this.addImage(
          `tile_feng_${wind}`,
          `assets/images/tiles/feng_${wind}.png`,
          { priority: 10 }
        );
      });

      // 牌背
      this.addImage('tile_back', 'assets/images/tiles/back.png', { priority: 10 });
    }

    /**
   * 添加音效资源
   */
    addSoundEffects() {
      const sounds = [
        { key: 'sound_discard', url: 'assets/sounds/discard.mp3' },
        { key: 'sound_chi', url: 'assets/sounds/chi.mp3' },
        { key: 'sound_peng', url: 'assets/sounds/peng.mp3' },
        { key: 'sound_gang', url: 'assets/sounds/gang.mp3' },
        { key: 'sound_hu', url: 'assets/sounds/hu.mp3' },
        { key: 'sound_click', url: 'assets/sounds/click.mp3' },
        { key: 'sound_win', url: 'assets/sounds/win.mp3' },
        { key: 'sound_lose', url: 'assets/sounds/lose.mp3' },
        { key: 'bgm_game', url: 'assets/sounds/bgm.mp3' }
      ];

      sounds.forEach(sound => {
        this.addAudio(sound.key, sound.url, { priority: 5 });
      });
    }

    /**
   * 添加UI图片资源
   */
    addUIImages() {
      const uiImages = [
        { key: 'ui_background', url: 'assets/images/ui/background.png' },
        { key: 'ui_button', url: 'assets/images/ui/button.png' },
        { key: 'ui_button_pressed', url: 'assets/images/ui/button_pressed.png' },
        { key: 'ui_panel', url: 'assets/images/ui/panel.png' },
        { key: 'ui_star_empty', url: 'assets/images/ui/star_empty.png' },
        { key: 'ui_star_full', url: 'assets/images/ui/star_full.png' }
      ];

      uiImages.forEach(img => {
        this.addImage(img.key, img.url, { priority: 8 });
      });
    }

    /**
   * 添加配置文件
   */
    addConfigFiles() {
      this.addJSON('config_levels', 'src/config/levels.json', { priority: 15, required: true });
    }

    /**
   * 获取牌面图片
   * @param {string} suit - 花色
   * @param {string|number} value - 牌值
   * @returns {Image|null}
   */
    getTileImage(suit, value) {
      const key = `tile_${suit}_${value}`;
      return this.get(key);
    }

    /**
   * 获取音效
   * @param {string} name - 音效名称
   * @returns {Audio|null}
   */
    getSound(name) {
      return this.get(`sound_${name}`);
    }

    /**
   * 播放音效
   * @param {string} name - 音效名称
   */
    playSound(name) {
      const sound = this.getSound(name);
      if (sound) {
      // 微信小游戏
        if (sound.play) {
          sound.seek && sound.seek(0);
          sound.play();
        }
      }
    }

    /**
   * 获取UI图片
   * @param {string} name - UI图片名称
   * @returns {Image|null}
   */
    getUIImage(name) {
      return this.get(`ui_${name}`);
    }
  }

  // 导出单例
  const resourceLoader = new ResourceLoader();
  const gameResourceLoader = new GameResourceLoader();

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ResourceLoader, GameResourceLoader, resourceLoader, gameResourceLoader, RESOURCE_TYPE, LOAD_STATUS };
  }
  global.ResourceLoader = ResourceLoader;
  global.GameResourceLoader = GameResourceLoader;
  global.resourceLoader = resourceLoader;
  global.gameResourceLoader = gameResourceLoader;
  global.RESOURCE_TYPE = RESOURCE_TYPE;
  global.LOAD_STATUS = LOAD_STATUS;

})(typeof window !== 'undefined' ? window : global);
