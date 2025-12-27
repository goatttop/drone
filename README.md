# 风电运维无人机调度软件 - 前端开发环境

## 项目概述

本项目是一个基于React + TypeScript + Vite的前端开发环境，用于风电运维无人机调度软件的开发。该环境集成了Tailwind CSS用于样式开发，并配置了ESLint和Prettier以确保代码风格一致性。

## 技术栈

- **框架**: React 18
- **语言**: TypeScript
- **构建工具**: Vite
- **样式**: Tailwind CSS
- **路由**: React Router DOM
- **代码规范**: ESLint + Prettier

## 项目结构

```
project-frontend/
├── src/
│   ├── components/          # 通用组件
│   ├── pages/               # 页面组件
│   │   ├── Login.tsx        # 登录页面
│   │   ├── Dashboard.tsx    # 仪表盘
│   │   ├── TaskScheduling.tsx  # 任务调度
│   │   ├── RoutePlanning.tsx   # 航线规划
│   │   ├── DataAnalysis.tsx        # 数据分析
│   │   ├── EquipmentStatus.tsx     # 设备状态
│   │   └── UserManagement.tsx      # 用户管理
│   ├── assets/              # 静态资源
│   ├── utils/               # 工具函数
│   ├── App.tsx              # 应用入口组件
│   ├── main.tsx             # 应用入口文件
│   └── index.css            # 全局样式
├── public/                  # 公共资源
├── .eslintrc.cjs            # ESLint配置
├── .prettierrc.json         # Prettier配置
├── .gitignore               # Git忽略文件
├── tailwind.config.js       # Tailwind CSS配置
├── postcss.config.js        # PostCSS配置
├── tsconfig.json            # TypeScript配置
├── tsconfig.node.json       # Node环境TypeScript配置
├── vite.config.ts           # Vite配置
├── package.json             # 项目依赖
└── README.md                # 项目说明
```

## 安装依赖

在项目根目录下执行以下命令安装依赖：

```bash
npm install
```

## 本地开发

启动本地开发服务器：

```bash
npm run dev
```

开发服务器启动后，会在控制台输出访问地址，通常为 `http://localhost:5173`。

## 构建项目

构建生产版本：

```bash
npm run build
```

构建产物会生成在 `dist` 目录中。

## 预览生产构建

预览生产构建版本：

```bash
npm run preview
```

## 代码规范

### ESLint

检查代码规范：

```bash
npm run lint
```

### Prettier

格式化代码：

```bash
npx prettier --write .
```

## 页面功能说明

1. **登录页面**: 用户登录系统的入口
2. **仪表盘**: 系统概览，显示统计数据和设备状态
3. **任务调度**: 管理无人机巡检任务
4. **航线规划**: 规划无人机飞行路径
5. **数据分析**: 分析巡检数据并生成报告
6. **设备状态**: 管理风电设备的状态和维护记录
7. **用户管理**: 管理系统用户和权限

## 开发说明

- 所有组件使用TypeScript编写，确保类型安全
- 样式使用Tailwind CSS，遵循原子化CSS原则
- 组件命名采用PascalCase，文件命名与组件名保持一致
- 页面组件放在`pages`目录下，通用组件放在`components`目录下
- 路由配置在`App.tsx`中管理
- 代码遵循ESLint和Prettier规范

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge

## 许可证

MIT