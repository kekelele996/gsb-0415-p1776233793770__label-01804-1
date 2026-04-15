# 微信小游戏环境验证说明

本文档提供在微信开发者工具中验证麻将闯关小游戏的完整指南。

## 目录

- [环境要求](#环境要求)
- [项目导入步骤](#项目导入步骤)
- [API 适配清单](#api-适配清单)
- [验证检查项](#验证检查项)
- [常见问题排查](#常见问题排查)
- [性能优化建议](#性能优化建议)

---

## 环境要求

### 开发工具
| 工具 | 版本要求 | 下载地址 |
|------|---------|---------|
| 微信开发者工具 | ≥ 1.06.2401010 | [官方下载](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html) |
| Node.js | ≥ 16.0.0 | [官方下载](https://nodejs.org/) |

### 小游戏基础库
- 最低版本：2.10.0
- 推荐版本：3.0.0+

---

## 项目导入步骤

### 步骤 1：打开微信开发者工具

1. 启动微信开发者工具
2. 选择「小游戏」项目类型
3. 点击「导入项目」

### 步骤 2：配置项目

1. **项目目录**：选择 `frontend-user` 文件夹
2. **AppID**：
   - 测试阶段：使用测试号或点击「使用测试号」
   - 正式发布：填入已注册的小游戏 AppID
3. **项目名称**：麻将闯关小游戏

### 步骤 3：修改配置文件

编辑 `project.config.json`，将 AppID 替换为你的实际 AppID：

```json
{
  "appid": "wx你的实际AppID",
  "projectname": "mahjong-game",
  "compileType": "game"
}
```

### 步骤 4：编译运行

1. 点击工具栏「编译」按钮
2. 等待编译完成
3. 在模拟器中查看运行效果

---

## API 适配清单

### 已适配的微信 API

| API | 用途 | 适配文件 |
|-----|------|---------|
| `wx.createCanvas()` | 创建游戏画布 | game.js |
| `wx.getSystemInfoSync()` | 获取设备信息 | game.js, HiDPIManager.js |
| `wx.onTouchStart/Move/End()` | 触摸事件监听 | game.js |
| `wx.onHide()` | 游戏切后台 | game.js |
| `wx.onShow()` | 游戏切前台 | game.js |
| `wx.onMemoryWarning()` | 内存警告监听 | game.js |
| `wx.setStorage/getStorage()` | 本地存储 | StorageManager.js |
| `wx.createImage()` | 创建图片对象 | ResourceLoader.js |
| `wx.createInnerAudioContext()` | 创建音频对象 | ResourceLoader.js |
| `wx.createOffscreenCanvas()` | 离屏画布 | HiDPIManager.js |
| `wx.request()` | 网络请求 | ResourceLoader.js |
| `wx.loadFont()` | 加载字体 | ResourceLoader.js |

### 环境检测代码

项目中使用以下方式检测微信环境：

```javascript
// 检测是否为微信小游戏环境
const isWeChat = typeof wx !== 'undefined';

// 示例：存储管理器
if (this.isWeChat) {
  await this.wxSetStorage(key, data);
} else {
  localStorage.setItem(key, data);
}
```

### 双环境兼容模块

| 模块 | 微信环境 | 浏览器环境 |
|------|---------|-----------|
| StorageManager | wx.setStorage/getStorage | localStorage |
| ResourceLoader | wx.createImage | new Image() |
| ResourceLoader | wx.createInnerAudioContext | new Audio() |
| HiDPIManager | wx.getSystemInfoSync().pixelRatio | window.devicePixelRatio |
| HiDPIManager | wx.createOffscreenCanvas | new OffscreenCanvas() |

---

## 验证检查项

### 基础功能验证

在微信开发者工具中逐项验证：

#### 1. 游戏启动
- [ ] 游戏正常加载，无报错
- [ ] 画布尺寸正确适配屏幕
- [ ] 初始界面正常显示

#### 2. 触摸交互
- [ ] 点击手牌可选中/取消选中
- [ ] 点击操作按钮（过/吃/碰/杠/胡）响应正常
- [ ] 模态框按钮点击有效

#### 3. 游戏流程
- [ ] 系统出牌正常显示
- [ ] 玩家可正常出牌
- [ ] 吃/碰/杠操作执行正确
- [ ] 胡牌判定正确
- [ ] 关卡结算正常

#### 4. 数据存储
- [ ] 游戏进度自动保存
- [ ] 退出后重进可恢复进度
- [ ] 关卡记录正确保存

#### 5. 生命周期
- [ ] 切后台自动暂停
- [ ] 切前台自动恢复
- [ ] 内存警告时无崩溃

### 性能验证

使用开发者工具的「性能」面板检查：

| 指标 | 目标值 | 检查方法 |
|------|--------|---------|
| 帧率 (FPS) | ≥ 55 | 性能面板实时监控 |
| 内存占用 | < 150MB | 性能面板内存图表 |
| 启动时间 | < 3秒 | 控制台计时 |
| 渲染耗时 | < 16ms/帧 | 性能面板帧分析 |

### 兼容性验证

在以下设备模拟器中测试：

| 设备类型 | 分辨率 | DPR | 验证重点 |
|---------|--------|-----|---------|
| iPhone 6/7/8 | 375×667 | 2 | 基础兼容 |
| iPhone X/XS | 375×812 | 3 | 刘海屏适配 |
| iPhone 12/13 | 390×844 | 3 | 最新设备 |
| Android 常规 | 360×640 | 2 | 安卓兼容 |
| Android 高清 | 412×915 | 3.5 | 高DPR设备 |
| iPad | 768×1024 | 2 | 平板适配 |

---

## 常见问题排查

### 问题 1：ES Module 导入报错

**现象**：
```
SyntaxError: Cannot use import statement outside a module
```

**解决方案**：
确保 `project.config.json` 中启用了 ES6：
```json
{
  "setting": {
    "es6": true,
    "enhance": true
  }
}
```

### 问题 2：Canvas 尺寸异常

**现象**：画布显示不全或比例错误

**解决方案**：
检查 `game.js` 中的尺寸设置：
```javascript
const systemInfo = wx.getSystemInfoSync();
canvas.width = systemInfo.windowWidth;
canvas.height = systemInfo.windowHeight;
```

### 问题 3：触摸事件不响应

**现象**：点击无反应

**排查步骤**：
1. 检查控制台是否有报错
2. 确认 `wx.onTouchEnd` 已正确绑定
3. 检查 `processClick` 方法是否被调用

### 问题 4：存储读写失败

**现象**：进度无法保存/恢复

**解决方案**：
检查 `StorageManager.js` 中的微信 API 调用：
```javascript
// 确保使用 Promise 包装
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
```

### 问题 5：图片/音频加载失败

**现象**：资源显示空白或无声音

**排查步骤**：
1. 检查资源路径是否正确
2. 确认资源文件已放入 `assets` 目录
3. 检查 `ResourceLoader.js` 中的加载逻辑

### 问题 6：内存占用过高

**现象**：收到内存警告或游戏卡顿

**优化建议**：
1. 清理不再使用的缓存
2. 减少同时加载的资源数量
3. 使用离屏 Canvas 预渲染

---

## 性能优化建议

### 1. 资源预加载

在游戏启动时预加载核心资源：

```javascript
// 使用 ResourceLoader 预加载
await gameResourceLoader.preloadGameResources({
  onProgress: (progress) => {
    console.log(`加载进度: ${progress.percent}%`);
  }
});
```

### 2. 缓存优化

利用 `GameCache` 缓存计算结果：

```javascript
// 胡牌判定缓存
const result = gameCache.getCachedWinCheck(handTiles, melds, () => {
  return WinChecker.checkWin(handTiles, melds);
});
```

### 3. 渲染优化

- 使用 `HiDPIManager` 的离屏 Canvas 预渲染牌面
- 避免每帧重绘不变的元素
- 合理使用 `requestAnimationFrame`

### 4. 内存管理

```javascript
// 监听内存警告
wx.onMemoryWarning((res) => {
  if (res.level >= 10) {
    // 清理缓存
    gameCache.clearAll();
    WinChecker.clearCache();
    ActionChecker.clearCache();
  }
});
```

---

## 发布前检查清单

### 代码检查
- [ ] 移除所有 `console.log` 调试语句
- [ ] 确保无硬编码的测试数据
- [ ] 检查所有 API 调用的错误处理

### 配置检查
- [ ] `project.config.json` 中 AppID 已替换
- [ ] `game.json` 配置正确
- [ ] 版本号已更新

### 资源检查
- [ ] 所有资源文件已包含
- [ ] 资源路径正确
- [ ] 总包大小 < 4MB（或使用分包）

### 功能检查
- [ ] 所有关卡可正常游玩
- [ ] 存储功能正常
- [ ] 无明显 Bug

### 性能检查
- [ ] 帧率稳定 ≥ 55 FPS
- [ ] 内存占用合理
- [ ] 无内存泄漏

---

## 真机调试

### 步骤

1. 点击开发者工具「预览」按钮
2. 使用微信扫描二维码
3. 在真机上测试所有功能

### 真机调试要点

- 测试不同网络环境（WiFi/4G/弱网）
- 测试切后台/前台场景
- 测试长时间运行稳定性
- 收集真机性能数据

---

## 版本记录

| 版本 | 验证状态 | 验证日期 | 备注 |
|------|---------|---------|------|
| 1.0.0 | 待验证 | - | 初始版本 |
| 1.0.1 | 待验证 | - | 性能优化版本 |
| 1.0.2 | 待验证 | - | 当前版本 |

---

*文档更新: 2026-02-05*
