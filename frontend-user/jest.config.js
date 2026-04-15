/**
 * Jest 测试配置文件
 * 用于麻将小游戏的单元测试
 */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],
  collectCoverageFrom: [
    'src/**/*.js'
  ],
  verbose: true
};
