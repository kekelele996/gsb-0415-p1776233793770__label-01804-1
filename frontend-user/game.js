/**
 * 麻将闯关小游戏 - 主入口文件
 * 微信小游戏启动入口
 */

const { MahjongGame } = require('./src/game/MahjongGame.js');

// 全局变量
let game = null;
let canvas = null;
let ctx = null;

/**
 * 初始化游戏
 */
function init() {
  // 获取画布
  canvas = wx.createCanvas();
  ctx = canvas.getContext('2d');

  // 获取系统信息
  const systemInfo = wx.getSystemInfoSync();
  const dpr = systemInfo.pixelRatio || 1;
  const width = systemInfo.windowWidth;
  const height = systemInfo.windowHeight;

  // 设置画布尺寸（考虑设备像素比）
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  // 保存逻辑尺寸供 UIManager 使用
  canvas.style = {
    width: width + 'px',
    height: height + 'px'
  };

  // 缩放上下文以匹配设备像素比
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 创建游戏实例
  game = new MahjongGame(canvas, {
    autoSave: true
  });

  // 设置触摸事件
  setupTouchEvents();

  // 启动游戏
  game.start();

  console.log('麻将闯关游戏初始化完成, 尺寸:', width, 'x', height, 'dpr:', dpr);
}

/**
 * 设置触摸事件
 */
function setupTouchEvents() {
  // 记录触摸开始位置，用于判断是点击还是滑动
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  // 防止重复触发
  let lastClickTime = 0;

  wx.onTouchStart((event) => {
    const touch = event.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchStartTime = Date.now();
  });

  wx.onTouchEnd((event) => {
    const touch = event.changedTouches[0];
    const endX = touch.clientX;
    const endY = touch.clientY;
    const endTime = Date.now();

    // 防止重复触发（300ms 内只处理一次）
    if (endTime - lastClickTime < 300) {
      return;
    }

    // 判断是否是点击（移动距离小于 10px，时间小于 300ms）
    const dx = Math.abs(endX - touchStartX);
    const dy = Math.abs(endY - touchStartY);
    const dt = endTime - touchStartTime;

    if (dx < 10 && dy < 10 && dt < 300) {
      lastClickTime = endTime;
      handleTouch(endX, endY, 'end');
    }
  });
}

/**
 * 处理触摸事件
 * @param {number} x - X坐标
 * @param {number} y - Y坐标
 * @param {string} type - 触摸类型
 */
function handleTouch(x, y, type) {
  if (!game || !game.uiManager) return;

  if (type === 'end') {
    game.uiManager.processClick(x, y);
  }
}

/**
 * 监听游戏隐藏
 */
wx.onHide(() => {
  if (game) {
    game.pause();
  }
});

/**
 * 监听游戏显示
 */
wx.onShow(() => {
  if (game && game.isPaused) {
    game.resume();
  }
});

/**
 * 监听内存警告
 */
wx.onMemoryWarning((res) => {
  console.warn('内存警告:', res.level);
  // 可以在这里清理不必要的资源
});

// 初始化游戏
init();

// 导出供调试使用（CommonJS）
module.exports = { game, canvas, ctx };
