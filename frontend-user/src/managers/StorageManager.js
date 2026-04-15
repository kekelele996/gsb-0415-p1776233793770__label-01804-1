/**
 * 存储管理器
 * 负责游戏数据的持久化存储
 */

(function(global) {

  /**
 * 存储管理器类
 * @class StorageManager
 */
  class StorageManager {
    constructor() {
      this.storageKey = 'mahjong_game_data';
      this.isWeChat = typeof wx !== 'undefined';
    }

    /**
   * 保存数据
   * @param {string} key - 存储键
   * @param {*} value - 要保存的值
   * @returns {Promise<boolean>} 是否保存成功
   */
    async save(key, value) {
      const fullKey = `${this.storageKey}_${key}`;
      const data = JSON.stringify(value);

      try {
        if (this.isWeChat) {
          await this.wxSetStorage(fullKey, data);
        } else {
          localStorage.setItem(fullKey, data);
        }
        return true;
      } catch (error) {
        console.error('Failed to save data:', error);
        return false;
      }
    }

    /**
   * 读取数据
   * @param {string} key - 存储键
   * @param {*} defaultValue - 默认值
   * @returns {Promise<*>} 读取的值
   */
    async load(key, defaultValue = null) {
      const fullKey = `${this.storageKey}_${key}`;

      try {
        let data;
        if (this.isWeChat) {
          data = await this.wxGetStorage(fullKey);
        } else {
          data = localStorage.getItem(fullKey);
        }

        return data ? JSON.parse(data) : defaultValue;
      } catch (error) {
        console.error('Failed to load data:', error);
        return defaultValue;
      }
    }

    /**
   * 删除数据
   * @param {string} key - 存储键
   * @returns {Promise<boolean>} 是否删除成功
   */
    async remove(key) {
      const fullKey = `${this.storageKey}_${key}`;

      try {
        if (this.isWeChat) {
          await this.wxRemoveStorage(fullKey);
        } else {
          localStorage.removeItem(fullKey);
        }
        return true;
      } catch (error) {
        console.error('Failed to remove data:', error);
        return false;
      }
    }

    /**
   * 清空所有游戏数据
   * @returns {Promise<boolean>}
   */
    async clearAll() {
      try {
        if (this.isWeChat) {
          await this.wxClearStorage();
        } else {
        // 只清除游戏相关的数据
          const keysToRemove = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.storageKey)) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(key => localStorage.removeItem(key));
        }
        return true;
      } catch (error) {
        console.error('Failed to clear storage:', error);
        return false;
      }
    }

    // 微信小游戏存储API封装

    /**
   * 微信设置存储
   * @param {string} key - 键
   * @param {string} data - 数据
   * @returns {Promise}
   */
    wxSetStorage(key, data) {
      return new Promise((resolve, reject) => {
        wx.setStorage({
          key,
          data,
          success: resolve,
          fail: reject
        });
      });
    }

    /**
   * 微信获取存储
   * @param {string} key - 键
   * @returns {Promise<string>}
   */
    wxGetStorage(key) {
      return new Promise((resolve, reject) => {
        wx.getStorage({
          key,
          success: (res) => resolve(res.data),
          fail: (err) => {
          // 如果键不存在，返回null而不是报错
            if (err.errMsg && err.errMsg.includes('data not found')) {
              resolve(null);
            } else {
              reject(err);
            }
          }
        });
      });
    }

    /**
   * 微信删除存储
   * @param {string} key - 键
   * @returns {Promise}
   */
    wxRemoveStorage(key) {
      return new Promise((resolve, reject) => {
        wx.removeStorage({
          key,
          success: resolve,
          fail: reject
        });
      });
    }

    /**
   * 微信清空存储
   * @returns {Promise}
   */
    wxClearStorage() {
      return new Promise((resolve, reject) => {
        wx.clearStorage({
          success: resolve,
          fail: reject
        });
      });
    }

    // 游戏特定数据的便捷方法

    /**
   * 保存游戏进度
   * @param {Object} progress - 游戏进度
   * @returns {Promise<boolean>}
   */
    async saveProgress(progress) {
      return this.save('progress', progress);
    }

    /**
   * 读取游戏进度
   * @returns {Promise<Object>}
   */
    async loadProgress() {
      return this.load('progress', {
        currentLevel: 1,
        highestLevel: 1,
        totalScore: 0
      });
    }

    /**
   * 保存关卡记录
   * @param {number} level - 关卡
   * @param {Object} record - 记录数据
   * @returns {Promise<boolean>}
   */
    async saveLevelRecord(level, record) {
      const records = await this.load('level_records', {});
      records[level] = {
        ...records[level],
        ...record,
        lastPlayed: Date.now()
      };

      // 更新最高分
      if (!records[level].highScore || record.score > records[level].highScore) {
        records[level].highScore = record.score;
      }

      return this.save('level_records', records);
    }

    /**
   * 读取关卡记录
   * @param {number} level - 关卡
   * @returns {Promise<Object>}
   */
    async loadLevelRecord(level) {
      const records = await this.load('level_records', {});
      return records[level] || null;
    }

    /**
   * 读取所有关卡记录
   * @returns {Promise<Object>}
   */
    async loadAllLevelRecords() {
      return this.load('level_records', {});
    }

    /**
   * 保存游戏设置
   * @param {Object} settings - 设置
   * @returns {Promise<boolean>}
   */
    async saveSettings(settings) {
      return this.save('settings', settings);
    }

    /**
   * 读取游戏设置
   * @returns {Promise<Object>}
   */
    async loadSettings() {
      return this.load('settings', {
        soundEnabled: true,
        musicEnabled: true,
        vibrationEnabled: true,
        animationSpeed: 'normal'
      });
    }

    /**
   * 保存游戏存档（用于中途退出）
   * @param {string} saveData - 序列化的游戏数据
   * @returns {Promise<boolean>}
   */
    async saveGame(saveData) {
      return this.save('saved_game', {
        data: saveData,
        timestamp: Date.now()
      });
    }

    /**
   * 读取游戏存档
   * @returns {Promise<Object|null>}
   */
    async loadSavedGame() {
      return this.load('saved_game', null);
    }

    /**
   * 删除游戏存档
   * @returns {Promise<boolean>}
   */
    async deleteSavedGame() {
      return this.remove('saved_game');
    }

    /**
   * 检查是否有未完成的游戏
   * @returns {Promise<boolean>}
   */
    async hasSavedGame() {
      const saved = await this.loadSavedGame();
      return saved !== null;
    }
  }

  // 导出单例
  const storageManager = new StorageManager();

  // 导出
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { StorageManager, storageManager };
  }
  global.StorageManager = StorageManager;
  global.storageManager = storageManager;

})(typeof window !== 'undefined' ? window : global);
