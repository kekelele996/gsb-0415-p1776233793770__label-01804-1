# 版本变更日志

本文档记录麻将闯关小游戏项目的所有版本变更历史。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---

## [1.0.1] - 2026-02-05

### ⚡ 性能优化与资源预加载

#### 新增功能
- **资源预加载系统** (`src/utils/ResourceLoader.js`)
  - 支持图片、音频、JSON、字体资源预加载
  - 并发加载控制（默认4个并发）
  - 优先级排序加载
  - 加载进度回调和事件系统
  - LRU缓存机制
  - 微信小游戏和浏览器双环境支持

- **LRU缓存机制** (`src/utils/Cache.js`)
  - 通用LRU缓存类，支持TTL过期
  - 游戏专用缓存（胡牌判定、操作判定、牌型分析、分数计算）
  - 缓存命中率统计
  - WinChecker和ActionChecker集成缓存

- **性能监控器** (`src/utils/PerformanceMonitor.js`)
  - 帧率统计和监控
  - 帧时间分析（平均、最大）
  - 性能日志记录
  - 函数执行时间测量

#### 算法优化
- **WinChecker胡牌判定优化**
  - 记忆化搜索：缓存tryFormMelds的中间结果，避免重复计算
  - 剪枝优化：单张牌无法组成顺子时提前返回，无将牌时快速失败
  - 预计算表：预生成所有可能的牌类型（34种），避免运行时重复创建
  - 优化的缓存键生成：使用计数数组替代字符串排序
  - 批量检查接口：batchCheckWin支持一次性检查多个可能的胡牌
  - 性能统计接口：getPerformanceStats返回算法性能数据

#### 测试更新
- 新增 `ResourceLoader.test.js`（40个用例）
- 新增 `Cache.test.js`（26个用例）
- 新增 `PerformanceMonitor.test.js`（21个用例）
- 新增 `HiDPIManager.test.js`（40个用例）
- 扩展 `WinChecker.test.js`（新增9个算法优化测试）
- 测试套件从7个增加到11个
- 测试用例从226个增加到361个
- 代码覆盖率 82.01%

#### 高分辨率资源支持
- **HiDPIManager** (`src/utils/HiDPIManager.js`)
  - 自动检测设备像素比（DPR）
  - 支持 @1x, @2x, @3x 三种分辨率等级
  - Canvas 高清配置（自动缩放匹配物理像素）
  - 资源路径自动选择最佳分辨率版本
  - 离屏 Canvas 预渲染支持
  - 逻辑/物理坐标转换
  - 高清文字和图片绘制接口

- **ResourceScaleSelector**
  - 注册可用分辨率
  - 自动选择最佳匹配分辨率
  - 生成适配的资源路径

---

## [1.0.0] - 2026-02-05

### 🎉 首次发布

完整实现麻将闯关小游戏的所有核心功能。

### 新增功能

#### 游戏核心
- 完整的麻将牌类系统（万/筒/条/风牌）
- 标准胡牌判定逻辑（顺子、刻子、对子组合）
- 多种番型支持（平胡、七对、对对胡、混一色、清一色、字一色、门清）
- 吃/碰/杠/胡操作系统
- 20 回合制游戏流程
- 系统回合与玩家回合交替机制

#### 关卡系统
- 10 个递进式关卡
- 目标分数从 50 到 500 递增
- 关卡提示和奖励系统
- 三种难度设置（简单/普通/困难）

#### 计分系统
- 出牌计分（1-9 分，风牌 10 分）
- 吃牌计分（10 分，每关限 2 次）
- 碰牌计分（20 分）
- 杠牌计分（50 分）
- 胡牌计分（100 分 × 番型倍数）

#### UI/UX
- Canvas 高清渲染（支持高 DPI 屏幕）
- 传统麻将牌面图案绘制
- 响应式布局设计
- 触摸和鼠标操作支持
- 操作按钮状态反馈
- Toast 消息提示
- 闯关成功/失败弹窗

#### 数据管理
- LocalStorage 游戏进度保存
- 自动存档功能
- 游戏状态恢复

#### 开发工具
- Jest 单元测试（52 个用例）
- ESLint 代码规范检查
- Docker 容器化部署

### 技术架构

#### 四层架构设计
- 表现层（UI）：UIManager、TileRenderer、AnimationManager
- 游戏层：GameEngine、PlayerController、AIController、MahjongGame
- 管理层：GameStateManager、TurnManager、StorageManager
- 核心层：Tile、TileSet、WinChecker、ActionChecker、ScoreCalculator

#### 技术栈
- JavaScript ES6+（原生，无框架依赖）
- HTML5 Canvas
- CSS3
- Docker + Nginx

### 文档
- README.md 项目说明
- ARCHITECTURE.md 架构设计文档
- API.md API 文档
- DATA_STRUCTURE.md 数据结构文档
- MODULES.md 模块说明文档
- TEST_REPORT.md 测试报告
- RESOURCES.md 资源清单
- CHANGELOG.md 版本变更日志

### 测试
- 3 个测试套件
- 52 个测试用例
- 100% 通过率

---

## 版本规划

### [1.1.0] - 计划中

#### 预计新增
- [x] 资源预加载系统 ✅ (已在1.0.1实现)
- [x] 缓存机制优化 ✅ (已在1.0.1实现)
- [x] 性能监控 ✅ (已在1.0.1实现)
- [ ] 音效系统集成
- [ ] 更多番型支持（大四喜、小四喜等）
- [ ] 成就系统实现
- [ ] 排行榜功能

### [1.2.0] - 计划中

#### 预计新增
- [ ] 微信小游戏正式发布
- [ ] 用户授权登录
- [ ] 云端数据同步
- [ ] 好友分享功能

### [2.0.0] - 远期规划

#### 预计新增
- [ ] 多人对战模式
- [ ] 道具系统
- [ ] 角色系统
- [ ] 赛季活动

---

## 版本号说明

- 主版本号（MAJOR）：不兼容的 API 变更
- 次版本号（MINOR）：向下兼容的功能新增
- 修订号（PATCH）：向下兼容的问题修复

### 版本标签

| 标签 | 说明 |
|------|------|
| 🎉 | 首次发布 |
| ✨ | 新功能 |
| 🐛 | Bug 修复 |
| 📝 | 文档更新 |
| 🔧 | 配置变更 |
| ⚡ | 性能优化 |
| 🎨 | UI/UX 改进 |
| ♻️ | 代码重构 |
| 🔒 | 安全更新 |
| ⬆️ | 依赖升级 |

---

## 贡献者

感谢所有为本项目做出贡献的开发者。

---

## [1.0.3] - 2026-02-05

### 📱 微信小游戏环境验证

#### 新增文档
- **WECHAT_VERIFICATION.md** - 微信小游戏环境验证说明
  - 环境要求和工具版本
  - 项目导入步骤
  - API 适配清单（12个微信 API）
  - 验证检查项（基础功能、性能、兼容性）
  - 常见问题排查（6个典型问题）
  - 性能优化建议
  - 发布前检查清单
  - 真机调试指南

#### 已适配的微信 API
| API | 用途 |
|-----|------|
| wx.createCanvas | 创建游戏画布 |
| wx.getSystemInfoSync | 获取设备信息 |
| wx.onTouchStart/Move/End | 触摸事件 |
| wx.onHide/onShow | 生命周期 |
| wx.onMemoryWarning | 内存警告 |
| wx.setStorage/getStorage | 本地存储 |
| wx.createImage | 图片加载 |
| wx.createInnerAudioContext | 音频播放 |
| wx.createOffscreenCanvas | 离屏渲染 |
| wx.request | 网络请求 |
| wx.loadFont | 字体加载 |

---

## [1.0.2] - 2026-02-05

### 📊 代码复用率验证

#### 新增文档
- **CODE_REUSE_REPORT.md** - 代码复用率验证报告
  - 模块级复用分析
  - 函数级复用统计
  - 设计模式复用总结
  - 复用率计算方法和结果

#### 验证结果
- 代码复用率: **51.04%** (要求 ≥40%)
- 核心层复用率: 100%
- 工具层复用率: 78%
- 管理层复用率: 54%
- 游戏层复用率: 36%
- UI层复用率: 19%

---

*最后更新: 2026-02-05*
