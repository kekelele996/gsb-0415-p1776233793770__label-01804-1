# 资源清单

本文档列出麻将闯关小游戏项目的所有资源文件、依赖项和配置说明。

## 目录

- [项目文件结构](#项目文件结构)
- [源代码文件](#源代码文件)
- [配置文件](#配置文件)
- [依赖项](#依赖项)
- [资源文件](#资源文件)
- [文档资源](#文档资源)
- [测试文件](#测试文件)

---

## 项目文件结构

```
mahjong-game/
├── docker-compose.yml          # Docker 编排配置
├── .gitignore                  # Git 忽略规则
├── README.md                   # 项目说明
├── docs/                       # 文档目录
│   ├── API.md                  # API 文档
│   ├── ARCHITECTURE.md         # 架构设计文档
│   ├── DATA_STRUCTURE.md       # 数据结构文档
│   ├── MODULES.md              # 模块说明文档
│   ├── TEST_REPORT.md          # 测试报告
│   ├── RESOURCES.md            # 资源清单（本文档）
│   └── CHANGELOG.md            # 版本变更日志
└── frontend-user/              # 前端游戏项目
    ├── Dockerfile              # Docker 构建文件
    ├── package.json            # NPM 配置
    ├── package-lock.json       # 依赖锁定文件
    ├── index.html              # 游戏入口页面
    ├── game.js                 # 微信小游戏入口
    ├── game.json               # 小游戏配置
    ├── project.config.json     # 微信项目配置
    ├── jest.config.js          # Jest 测试配置
    ├── .eslintrc.json          # ESLint 配置
    ├── src/                    # 源代码
    ├── tests/                  # 测试文件
    └── assets/                 # 资源文件
```

---

## 源代码文件

### 核心层 (src/core/)

| 文件 | 大小 | 说明 |
|------|------|------|
| `constants.js` | ~2KB | 游戏常量定义（牌型、花色、状态等） |
| `Tile.js` | ~3KB | 麻将牌类，定义牌的属性和方法 |
| `TileSet.js` | ~4KB | 牌组工具类，提供牌组操作方法 |
| `WinChecker.js` | ~8KB | 胡牌判定器，检测胡牌条件和番型 |
| `ActionChecker.js` | ~5KB | 操作判定器，检测吃/碰/杠合法性 |
| `ScoreCalculator.js` | ~4KB | 计分系统，计算各种操作得分 |

### 游戏层 (src/game/)

| 文件 | 大小 | 说明 |
|------|------|------|
| `GameEngine.js` | ~12KB | 游戏引擎，整合所有模块控制主流程 |
| `MahjongGame.js` | ~6KB | 游戏主类，初始化和启动游戏 |
| `PlayerController.js` | ~5KB | 玩家控制器，管理玩家手牌和操作 |
| `AIController.js` | ~4KB | AI 控制器，控制系统出牌逻辑 |

### 管理层 (src/managers/)

| 文件 | 大小 | 说明 |
|------|------|------|
| `GameStateManager.js` | ~6KB | 状态管理器，管理游戏状态和数据 |
| `TurnManager.js` | ~4KB | 回合管理器，控制回合流转 |
| `StorageManager.js` | ~3KB | 存储管理器，处理数据持久化 |

### UI 层 (src/ui/)

| 文件 | 大小 | 说明 |
|------|------|------|
| `UIManager.js` | ~15KB | UI 管理器，处理界面渲染和交互 |
| `TileRenderer.js` | ~10KB | 牌面渲染器，绘制麻将牌图案 |
| `AnimationManager.js` | ~4KB | 动画管理器，处理动画效果 |

### 工具层 (src/utils/)

| 文件 | 大小 | 说明 |
|------|------|------|
| `Cache.js` | ~6KB | LRU缓存和游戏缓存，减少重复计算 |
| `PerformanceMonitor.js` | ~5KB | 性能监控器，帧率统计和日志 |
| `ResourceLoader.js` | ~10KB | 资源预加载器，异步加载图片/音频/配置 |
| `HiDPIManager.js` | ~8KB | 高分辨率渲染管理器，支持@1x/@2x/@3x |

### 配置文件 (src/config/)

| 文件 | 大小 | 说明 |
|------|------|------|
| `levels.json` | ~3KB | 关卡配置，定义10个关卡参数 |

---

## 配置文件

### 项目配置

| 文件 | 用途 | 说明 |
|------|------|------|
| `package.json` | NPM 配置 | 项目元数据、脚本命令、依赖声明 |
| `package-lock.json` | 依赖锁定 | 确保依赖版本一致性 |
| `.eslintrc.json` | 代码规范 | ESLint 规则配置 |
| `jest.config.js` | 测试配置 | Jest 测试框架配置 |

### 微信小游戏配置

| 文件 | 用途 | 说明 |
|------|------|------|
| `game.json` | 小游戏配置 | 设备方向、网络超时等 |
| `project.config.json` | 项目配置 | AppID、编译选项等 |

### 部署配置

| 文件 | 用途 | 说明 |
|------|------|------|
| `docker-compose.yml` | Docker 编排 | 服务定义、端口映射、网络配置 |
| `Dockerfile` | 镜像构建 | Nginx 基础镜像、文件复制 |

---

## 依赖项

### 开发依赖 (devDependencies)

| 包名 | 版本 | 用途 |
|------|------|------|
| `eslint` | ^8.57.0 | JavaScript 代码规范检查 |
| `jest` | ^29.7.0 | 单元测试框架 |
| `serve` | ^14.2.0 | 本地开发服务器 |

### 运行时依赖

本项目采用原生 JavaScript 开发，无运行时依赖。

### 系统依赖

| 依赖 | 版本要求 | 用途 |
|------|---------|------|
| Node.js | >= 16.0.0 | JavaScript 运行环境 |
| npm | >= 8.0.0 | 包管理器 |
| Docker | >= 20.0.0 | 容器化部署（可选） |
| Docker Compose | >= 2.0.0 | 服务编排（可选） |

---

## 资源文件

### 图片资源 (assets/images/)

当前版本使用 Canvas 动态渲染麻将牌面，同时支持图片资源预加载。

| 渲染内容 | 说明 |
|---------|------|
| 万子牌 | 中文数字 + "萬" 字样 |
| 筒子牌 | 同心圆图案 |
| 条子牌 | 竹子/小鸟图案 |
| 风牌 | 東/南/西/北/中/發/白 |

#### 预加载支持的图片资源

| 资源类型 | 数量 | 说明 |
|---------|------|------|
| 牌面图片 | 35 | 27张数字牌 + 7张风牌 + 1张牌背 |
| UI图片 | 6 | 背景、按钮、面板、星星等 |

#### 高分辨率资源支持

| 分辨率 | 后缀 | 适用设备 |
|--------|------|---------|
| 标准 | 无 | DPR < 1.5 的设备 |
| Retina | @2x | 1.5 ≤ DPR < 2.5 的设备 |
| Super Retina | @3x | DPR ≥ 2.5 的设备 |

高分辨率渲染特性：
- 自动检测设备像素比（DPR）
- Canvas 自动缩放以匹配物理像素
- 资源路径自动选择最佳分辨率版本
- 支持离屏 Canvas 预渲染优化
- 坐标系统自动转换（逻辑/物理）

### 音效资源 (assets/sounds/)

资源预加载器支持以下音效资源：

| 音效 | 文件 | 说明 |
|------|------|------|
| 出牌音效 | `discard.mp3` | 牌张打出时的音效 |
| 吃牌音效 | `chi.mp3` | 吃牌操作音效 |
| 碰牌音效 | `peng.mp3` | 碰牌操作音效 |
| 杠牌音效 | `gang.mp3` | 杠牌操作音效 |
| 胡牌音效 | `hu.mp3` | 胡牌成功音效 |
| 点击音效 | `click.mp3` | 按钮点击音效 |
| 胜利音效 | `win.mp3` | 关卡胜利音效 |
| 失败音效 | `lose.mp3` | 关卡失败音效 |
| 背景音乐 | `bgm.mp3` | 游戏背景音乐 |

---

## 文档资源

| 文档 | 文件 | 说明 |
|------|------|------|
| 项目说明 | `README.md` | 项目介绍、运行说明、功能列表 |
| 架构设计 | `docs/ARCHITECTURE.md` | 系统架构、层次设计、扩展点 |
| API 文档 | `docs/API.md` | 类和方法的详细 API 说明 |
| 数据结构 | `docs/DATA_STRUCTURE.md` | 数据模型、存储结构 |
| 模块说明 | `docs/MODULES.md` | 模块功能和依赖关系 |
| 算法说明 | `docs/ALGORITHMS.md` | 关键算法流程图和伪代码 |
| 测试报告 | `docs/TEST_REPORT.md` | 测试用例和结果 |
| 资源清单 | `docs/RESOURCES.md` | 本文档 |
| 版本日志 | `docs/CHANGELOG.md` | 版本变更记录 |
| 复用率报告 | `docs/CODE_REUSE_REPORT.md` | 代码复用率验证报告 |
| 微信验证 | `docs/WECHAT_VERIFICATION.md` | 微信小游戏环境验证说明 |

---

## 测试文件

| 文件 | 测试对象 | 用例数 |
|------|---------|--------|
| `tests/Tile.test.js` | Tile 麻将牌类 | 37 |
| `tests/TileSet.test.js` | TileSet 牌组工厂类 | 26 |
| `tests/WinChecker.test.js` | WinChecker 胡牌判定 | 15 |
| `tests/ScoreCalculator.test.js` | ScoreCalculator 计分系统 | 31 |
| `tests/ActionChecker.test.js` | ActionChecker 操作判定器 | 38 |
| `tests/GameStateManager.test.js` | GameStateManager 状态管理器 | 38 |
| `tests/TurnManager.test.js` | TurnManager 回合管理器 | 41 |
| `tests/Cache.test.js` | Cache 缓存机制 | 26 |
| `tests/PerformanceMonitor.test.js` | PerformanceMonitor 性能监控 | 21 |
| `tests/ResourceLoader.test.js` | ResourceLoader 资源预加载 | 40 |
| `tests/HiDPIManager.test.js` | HiDPIManager 高清渲染 | 40 |

### 测试覆盖统计

| 指标 | 数值 |
|------|------|
| 测试套件 | 11 个 |
| 测试用例 | 361 个 |
| 通过率 | 100% |
| 代码覆盖率 | 82.01% |

---

## 关卡资源

游戏包含 10 个递进式关卡：

| 关卡 | 名称 | 目标分数 | 基础经验 |
|------|------|---------|---------|
| 1 | 新手入门 | 50 | 10 |
| 2 | 初窥门径 | 80 | 15 |
| 3 | 小试牛刀 | 120 | 20 |
| 4 | 渐入佳境 | 160 | 25 |
| 5 | 技艺精进 | 200 | 30 |
| 6 | 炉火纯青 | 250 | 35 |
| 7 | 出神入化 | 300 | 40 |
| 8 | 登峰造极 | 360 | 45 |
| 9 | 一代宗师 | 420 | 50 |
| 10 | 麻将之神 | 500 | 100 |

---

## 成就系统资源

| 成就 ID | 名称 | 图标 | 解锁条件 |
|---------|------|------|---------|
| first_win | 初出茅庐 | 🎯 | 完成第一关 |
| first_hu | 和气生财 | 🀄 | 第一次胡牌 |
| gang_master | 杠上开花 | 💎 | 单关杠牌3次 |
| perfect_level | 完美通关 | ⭐ | 获得3星评价 |
| all_clear | 麻将大师 | 🏆 | 通关全部10关 |

---

## 浏览器兼容性

| 浏览器 | 最低版本 | 支持状态 |
|--------|---------|---------|
| Chrome | 80+ | ✅ 完全支持 |
| Firefox | 75+ | ✅ 完全支持 |
| Safari | 13+ | ✅ 完全支持 |
| Edge | 80+ | ✅ 完全支持 |
| 微信小游戏 | - | ✅ 完全支持 |

---

## 部署资源

### Docker 镜像

| 镜像 | 基础镜像 | 架构支持 |
|------|---------|---------|
| mahjong-game-frontend | nginx:alpine | AMD64, ARM64 |

### 端口映射

| 服务 | 容器端口 | 主机端口 |
|------|---------|---------|
| frontend-user | 80 | 8085 |

---

*最后更新: 2026-02-05*
