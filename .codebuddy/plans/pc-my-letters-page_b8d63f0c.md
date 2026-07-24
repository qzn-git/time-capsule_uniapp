---
name: pc-my-letters-page
overview: 在 PC 端新增独立的"我的信笺"页面，展示用户所有历史信笺（排除演示信笺），支持按封印中/待拆封/已拆封状态筛选，并更新导航栏链路。
todos:
  - id: create-letters-page
    content: 创建 src/pages-pc/letters/letters.vue 我的信笺页面，包含信笺列表、状态筛选栏（全部/封印中/待拆封/已拆封）、空状态提示和统计信息
    status: completed
  - id: register-route
    content: 在 src/pages.json 中注册新的 letters 页面路由
    status: completed
    dependencies:
      - create-letters-page
  - id: update-nav
    content: 修改 src/components/PcNav.vue，将"我的信笺"导航改为跳转新页面，并增加 current='letters' 的激活状态支持
    status: completed
    dependencies:
      - register-route
---

## 产品概述
在 PC Web 端新增独立的"我的信笺"页面，用于集中展示用户自己创建的所有时光信笺，提供按状态筛选的能力。

## 核心功能
- 展示用户自己写过的所有信笺（过滤掉 `_id` 以 `mock_` 开头的演示信笺）
- 支持按状态筛选：全部、封印中、待拆封、已拆封
- 信笺卡片展示：标题、状态标签、创建时间、时间信息、回信数、信封图标
- 点击卡片跳转至信笺详情页
- 空状态提示：无信笺时引导用户去写信
- 顶部导航固定"我的信笺"为当前激活状态

## 技术栈
- 框架：uni-app (Vue 2) + H5 平台
- 样式：Scoped CSS，复用项目已有的 PC 端设计变量（`--bg`, `--accent`, `--rule` 等）
- 数据存储：uni.getStorageSync / uni.setStorageSync，key 为 `time_capsule_letters`
- 路由：uni.navigateTo / uni.redirectTo

## 实现方案
### 整体策略
新建独立的 `letters.vue` 页面，复用 `mine.vue` 中已有的筛选逻辑与卡片样式模式，从 `loadLetters()` 获取全量数据后过滤掉 `mock_` 前缀的演示数据，仅展示用户信笺。

### 核心决策
- **独立页面而非嵌入 mine 页**：用户明确要求新增独立页面，且现有 mine 页侧重个人信息管理，将信笺列表独立出来更符合单一职责原则
- **复用现有样式模式**：`mine.vue` 中的 `.pc-letter-grid`、`.pc-letter-card`、`.pc-filter-bar` 等样式已成熟，直接复用保持一致
- **导航联动**：修改 `PcNav.vue` 的 `goLetters()` 方法，在非首页时跳转到新页面；新增 `current='letters'` 状态支持

### 数据流
`loadLetters()` → 过滤 `!l._id.startsWith('mock_')` → 按状态筛选（全部/sealed/delivered/opened）→ 渲染卡片网格 → 点击跳转 `/pages-pc/detail/detail?id=xxx`

### 实现要点
- 状态自动更新：`sealed` 且 `deliveryTime` 已过的自动转为 `delivered`（loadLetters 中已处理）
- 空状态时提供"写一封信"快捷入口
- 分页：当前 MVP 阶段不实现分页，后续数据量大时可扩展

## 目录结构
```
src/
├── pages-pc/
│   └── letters/
│       └── letters.vue          # [NEW] 我的信笺页面。包含信笺列表、状态筛选栏、空状态提示、统计信息。复用 mine.vue 的筛选逻辑和卡片样式。使用 PcNav（current='letters'）和 PcFooter 组件。
├── pages.json                    # [MODIFY] 新增 pages-pc/letters/letters 路由，navigationStyle 设为 custom
└── components/
    └── PcNav.vue                 # [MODIFY] goLetters() 方法改为跳转 /pages-pc/letters/letters 页面；增加 current='letters' 的支持（active 样式和路由判断）
```

## 代理扩展
### SubAgent
- **code-explorer**
  - 用途：在任务执行时深度探索 mine.vue 和 index.vue 的完整样式细节，确保新增页面风格与现有 PC 页面完全一致
  - 预期成果：提取出可复用的样式片段和交互模式，避免视觉不一致
