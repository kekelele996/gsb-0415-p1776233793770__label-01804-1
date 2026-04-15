# 麻将闯关小游戏 Dockerfile
# 使用多阶段构建，支持 ARM64 和 AMD64 架构

# 阶段1: 构建阶段
FROM --platform=$BUILDPLATFORM node:18-alpine AS builder

# 设置工作目录
WORKDIR /app

# 复制 package.json
COPY package.json ./

# 安装依赖
RUN npm install --production=false

# 复制源代码
COPY . .

# 运行测试（可选，构建时验证）
# RUN npm test

# 阶段2: 生产阶段
# 使用 nginx 作为静态文件服务器，支持多架构
FROM --platform=$TARGETPLATFORM nginx:1.25-alpine

# 设置工作目录
WORKDIR /usr/share/nginx/html

# 删除默认的 nginx 静态文件
RUN rm -rf ./*

# 从构建阶段复制应用文件
COPY --from=builder /app/index.html .
COPY --from=builder /app/game.js .
COPY --from=builder /app/game.json .
COPY --from=builder /app/project.config.json .
COPY --from=builder /app/src ./src

# 创建自定义 nginx 配置
RUN echo 'server { \
    listen 80; \
    server_name localhost; \
    root /usr/share/nginx/html; \
    index index.html; \
    \
    location / { \
        try_files $uri $uri/ /index.html; \
        add_header Cache-Control "no-cache, no-store, must-revalidate"; \
        add_header Access-Control-Allow-Origin *; \
    } \
    \
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ { \
        expires 1y; \
        add_header Cache-Control "public, immutable"; \
        add_header Access-Control-Allow-Origin *; \
    } \
    \
    location ~* \.json$ { \
        add_header Content-Type application/json; \
        add_header Access-Control-Allow-Origin *; \
    } \
}' > /etc/nginx/conf.d/default.conf

# 暴露端口
EXPOSE 80

# 启动 nginx
CMD ["nginx", "-g", "daemon off;"]
