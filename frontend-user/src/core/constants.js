/**
 * 麻将游戏常量定义
 * 包含所有牌型、状态、配置等常量
 */

/**
 * 牌的花色类型
 * @enum {string}
 */
const SUIT_TYPES = {
  WAN: 'wan',      // 万
  TONG: 'tong',    // 筒
  TIAO: 'tiao',    // 条
  FENG: 'feng'     // 风牌
};

/**
 * 风牌类型
 * @enum {string}
 */
const WIND_TYPES = {
  DONG: 'dong',    // 东
  NAN: 'nan',      // 南
  XI: 'xi',        // 西
  BEI: 'bei',      // 北
  ZHONG: 'zhong',  // 中
  FA: 'fa',        // 发
  BAI: 'bai'       // 白
};

/**
 * 游戏状态枚举
 * @enum {string}
 */
const GAME_STATE = {
  IDLE: 'idle',                     // 空闲状态
  SYSTEM_TURN: 'system_turn',       // 系统回合
  PLAYER_TURN: 'player_turn',       // 玩家回合
  PLAYER_RESPONSE: 'player_response', // 玩家响应系统出牌
  GAME_OVER: 'game_over',           // 游戏结束
  LEVEL_COMPLETE: 'level_complete', // 关卡完成
  LEVEL_FAILED: 'level_failed'      // 关卡失败
};

/**
 * 玩家操作类型
 * @enum {string}
 */
const ACTION_TYPE = {
  CHI: 'chi',       // 吃
  PENG: 'peng',     // 碰
  GANG: 'gang',     // 杠
  HU: 'hu',         // 胡
  DISCARD: 'discard', // 出牌
  DRAW: 'draw',     // 摸牌
  PASS: 'pass'      // 过
};

/**
 * 牌组类型
 * @enum {string}
 */
const MELD_TYPE = {
  SHUNZI: 'shunzi', // 顺子 (123)
  KEZI: 'kezi',     // 刻子 (111)
  GANGZI: 'gangzi', // 杠子 (1111)
  DUIZI: 'duizi'    // 对子 (11)
};

/**
 * 番型定义
 * @enum {string}
 */
const FAN_TYPE = {
  PING_HU: 'ping_hu',               // 平胡
  QING_YI_SE: 'qing_yi_se',         // 清一色
  DUI_DUI_HU: 'dui_dui_hu',         // 对对胡
  QI_DUI: 'qi_dui',                 // 七对
  DA_SI_XI: 'da_si_xi',             // 大四喜
  XIAO_SI_XI: 'xiao_si_xi',         // 小四喜
  QING_LONG: 'qing_long',           // 清龙
  ZI_YI_SE: 'zi_yi_se',             // 字一色
  HUN_YI_SE: 'hun_yi_se',           // 混一色
  QUAN_QIUREN: 'quan_qiu_ren',      // 全求人
  MEN_QING: 'men_qing',             // 门清
  GANG_SHANG_HUA: 'gang_shang_hua', // 杠上花
  HAI_DI_LAO: 'hai_di_lao'          // 海底捞
};

/**
 * 游戏配置常量
 */
const GAME_CONFIG = {
  MAX_ROUNDS: 20,           // 每关最大回合数
  MAX_CHI_COUNT: 2,         // 每关最大吃牌次数
  HAND_SIZE: 13,            // 初始手牌数量
  SYSTEM_DISCARD_COUNT: 3,  // 系统每回合出牌数
  TOTAL_TILES: 136          // 总牌数（不包含花牌）
};

/**
 * 计分规则配置
 */
const SCORE_CONFIG = {
  // 普通出牌得分（按牌面数字）
  DISCARD_SCORE_MIN: 1,
  DISCARD_SCORE_MAX: 9,
  WIND_TILE_SCORE: 10,      // 风牌固定得分

  // 操作得分
  CHI_SCORE: 10,            // 吃牌得分
  PENG_SCORE: 20,           // 碰牌得分
  GANG_SCORE: 50,           // 杠牌得分
  HU_BASE_SCORE: 100,       // 胡牌基础得分

  // 番型得分倍数
  FAN_MULTIPLIERS: {
    [FAN_TYPE.PING_HU]: 1,          // 平胡 1倍
    [FAN_TYPE.DUI_DUI_HU]: 2,       // 对对胡 2倍
    [FAN_TYPE.QI_DUI]: 2,           // 七对 2倍
    [FAN_TYPE.HUN_YI_SE]: 3,        // 混一色 3倍
    [FAN_TYPE.QING_YI_SE]: 4,       // 清一色 4倍
    [FAN_TYPE.ZI_YI_SE]: 5,         // 字一色 5倍
    [FAN_TYPE.MEN_QING]: 1.5,       // 门清 1.5倍
    [FAN_TYPE.GANG_SHANG_HUA]: 2,   // 杠上花 2倍
    [FAN_TYPE.XIAO_SI_XI]: 6,       // 小四喜 6倍
    [FAN_TYPE.DA_SI_XI]: 8          // 大四喜 8倍
  }
};

/**
 * 关卡配置
 */
const LEVEL_CONFIG = [
  { level: 1, targetScore: 50, description: '新手入门' },
  { level: 2, targetScore: 80, description: '初窥门径' },
  { level: 3, targetScore: 120, description: '小试牛刀' },
  { level: 4, targetScore: 160, description: '渐入佳境' },
  { level: 5, targetScore: 200, description: '技艺精进' },
  { level: 6, targetScore: 250, description: '炉火纯青' },
  { level: 7, targetScore: 300, description: '出神入化' },
  { level: 8, targetScore: 360, description: '登峰造极' },
  { level: 9, targetScore: 420, description: '一代宗师' },
  { level: 10, targetScore: 500, description: '麻将之神' }
];

/**
 * UI配置常量
 */
const UI_CONFIG = {
  ANIMATION_DURATION: 300,    // 动画时长（毫秒）
  TILE_WIDTH: 50,             // 牌宽度（增大以提高清晰度）
  TILE_HEIGHT: 70,            // 牌高度（增大以提高清晰度）
  TILE_GAP: 4,                // 牌间距
  MODAL_OVERLAY_OPACITY: 0.7  // 模态窗口遮罩透明度
};

/**
 * 颜色配置
 * 注意：主色调使用麻将桌绿色系，避免使用紫色作为主背景
 */
const COLORS = {
  // 主色调 - 麻将桌绿色系
  PRIMARY: '#2E7D32',           // 主绿色
  PRIMARY_DARK: '#1B5E20',      // 深绿色
  PRIMARY_LIGHT: '#4CAF50',     // 浅绿色
  SECONDARY: '#388E3C',         // 次要绿色

  // 功能色
  ACCENT: '#FFC107',            // 强调色 - 金黄色
  DANGER: '#D32F2F',            // 危险色 - 红色
  SUCCESS: '#43A047',           // 成功色 - 绿色
  WARNING: '#FF9800',           // 警告色 - 橙色

  // 背景色
  BACKGROUND: '#1B5E20',        // 主背景 - 深绿色（麻将桌）
  SURFACE: '#2E7D32',           // 表面色 - 中绿色

  // 牌面色
  TILE_BACKGROUND: '#FFFDE7',   // 牌背景 - 米白色
  TILE_BORDER: '#8D6E63',       // 牌边框 - 棕色

  // 文字色
  TEXT_PRIMARY: '#FFFFFF',      // 主文字 - 白色（暗背景）
  TEXT_SECONDARY: 'rgba(255, 255, 255, 0.7)', // 次要文字
  TEXT_ON_LIGHT: '#212121',     // 亮背景上的文字
  TEXT_MUTED: '#757575',        // 柔和文字

  // 遮罩层
  OVERLAY: 'rgba(0, 0, 0, 0.7)' // 模态遮罩
};

// UMD 导出
(function(root, _factory) {
  const exports = { SUIT_TYPES, WIND_TYPES, GAME_STATE, ACTION_TYPE, MELD_TYPE, FAN_TYPE, GAME_CONFIG, SCORE_CONFIG, LEVEL_CONFIG, UI_CONFIG, COLORS };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exports;
  }
  if (typeof root !== 'undefined') {
    Object.assign(root, exports);
  }
})(typeof window !== 'undefined' ? window : this);
