---
name: public-letters-feature
overview: 在写信页面添加"是否公开"开关，新增公开信笺广场页面（PC+移动端），公开信笺在解锁前隐藏内容、解锁后全用户可查看全文。
todos:
  - id: extend-data-model
    content: 扩展数据模型：在 storage.js 的 MOCK_LETTERS 和 js/app.js 的 MOCK 数组每条加 isPublic:false
    status: completed
  - id: add-public-toggle-create
    content: 写信页增加公开开关：在 PC 和移动端 create.vue 的解锁日期 section 后添加"设为公开信笺"开关，data 新增 isPublic:false，saveLetter 的 newLetter 对象包含 isPublic 字段
    status: completed
    dependencies:
      - extend-data-model
  - id: create-public-letters-page
    content: 创建公开信笺广场页面：新建 PC 端 public.vue 和移动端 public.vue，过滤 isPublic===true 的信笺，sealed 显示倒计时占位卡片，delivered/opened 显示完整内容
    status: completed
    dependencies:
      - extend-data-model
  - id: register-routes
    content: 注册路由：在 pages.json 的 H5 和非 H5 分支分别新增公开信笺页面路由
    status: completed
    dependencies:
      - create-public-letters-page
  - id: update-navigation
    content: 更新导航入口：PcNav.vue 增加"公开信笺"链接和 goPublic 方法，TabBar.vue 增加"公开"Tab 和跳转逻辑
    status: completed
    dependencies:
      - register-routes
  - id: update-detail-for-public
    content: 更新详情页：detail.vue 增加 isOwner 判断，公开信笺对非 owner 隐藏删除/回信/分享按钮，sealed 公开信笺隐藏删除，delivered 公开信笺不提供拆封交互仅展示
    status: completed
    dependencies:
      - extend-data-model
---

## 用户需求
在写信页面增加"是否公开"的可选开关。用户可以将信笺标记为公开，公开后的信笺出现在独立的"公开信笺"页面供所有用户浏览。但公开信笺的内容必须在解锁（送达时间到达，即状态变为 delivered/opened）后才能查看，密封中(sealed)的信笺仅展示标题和倒计时。

## 核心功能
- **写信页公开开关**：在解锁日期区域下方增加"设为公开信笺"的开关/Toggle，附带说明文字"公开后所有用户可见，内容将在解锁后展示"
- **公开信笺广场页**：新建独立的公开信笺页面（PC端和移动端各一），展示所有 `isPublic === true` 的信笺
- **锁定内容展示**：公开信笺根据状态区别展示
  - `sealed`：显示标题、模板背景、倒计时，内容区域显示"等待解锁..."占位
  - `delivered`/`opened`：显示完整内容和详情
- **数据模型扩展**：Letter 对象新增 `isPublic` 字段（Boolean，默认 false）
- **导航入口**：PC导航栏增加"公开信笺"链接，移动端TabBar增加对应Tab


## 技术方案

### 实现策略
基于现有代码架构，最小化入侵式地在数据模型、表单、展示层进行扩展。遵循项目已有的条件编译模式（`#ifdef H5`），确保 PC 和移动端代码独立但逻辑一致。

### 数据模型扩展
在 Letter 对象中新增 `isPublic: Boolean` 字段，默认值为 `false`：
- 写入端：`create.vue` 的 `saveLetter()` 方法中 `newLetter` 构造时包含 `isPublic`
- 存储端：`storage.js` 中 `MOCK_LETTERS` 每条数据增加 `isPublic: false`
- 编辑端：`edit` 模式下更新 `letters[idx].isPublic`

### 新建公开信笺页面
创建 `src/pages-pc/public/public.vue` (PC) 和 `src/pages/public/public.vue` (移动端)。页面核心逻辑：
- `loadLetters()` → `filter(l => l.isPublic === true)` 获取所有公开信笺
- 根据 `status` 渲染不同 UI：`sealed` 显示倒计时占位卡片；`delivered`/`opened` 显示完整信件
- `sealed` 状态的卡片不可点击进入详情（或进入详情后依然隐藏内容）
- 按创建时间倒序排列

### 性能考量
- `loadLetters()` 每次调用时已做同步处理（合并演示数据），无需额外优化
- 公开信笺过滤是 O(n) 遍历，数据量小（预计 < 100条），无性能瓶颈
- 卡片渲染复用现有模板样式类，无需额外网络请求

### 架构设计
```
现有结构                      新增结构
├── src/
│   ├── pages-pc/
│   │   ├── index/index.vue     (不变)
│   │   ├── create/create.vue   [修改] 增加 isPublic 开关
│   │   ├── detail/detail.vue   [修改] 增加公开信笺判断
│   │   └── public/public.vue   [新增] 公开信笺广场
│   ├── pages/
│   │   ├── create/create.vue   [修改] 增加 isPublic 开关
│   │   ├── detail/detail.vue   [修改] 增加公开信笺判断
│   │   └── public/public.vue   [新增] 公开信笺广场
│   ├── utils/
│   │   └── storage.js          [修改] MOCK数据加 isPublic
│   ├── components/
│   │   ├── PcNav.vue           [修改] 增加公开信笺导航
│   │   └── TabBar.vue          [修改] 增加公开信笺Tab
│   └── pages.json              [修改] 新增路由
```

### 目录结构
```
src/
├── pages-pc/
│   └── public/
│       └── public.vue          # [NEW] PC公开信笺页。展示所有isPublic=true的信笺，
│                               #   sealed状态显示倒计时卡片（不可查看内容），
│                               #   delivered/opened显示完整信件内容。
│                               #   包含PcNav、PcFooter布局组件。
├── pages/
│   └── public/
│       └── public.vue          # [NEW] 移动端公开信笺页。功能同PC端，使用TabBar导航。
├── pages.json                   # [MODIFY] H5条件分支新增pages-pc/public/public路由，
│                               #   非H5分支新增pages/public/public路由。
├── utils/
│   └── storage.js              # [MODIFY] MOCK_LETTERS每条加isPublic:false，
│                               #   loadLetters同步逻辑已自动处理新字段。
├── pages-pc/create/
│   └── create.vue              # [MODIFY] data()新增isPublic:false，
│                               #   seal-section前新增公开开关form-section，
│                               #   saveLetter()的newLetter对象加入isPublic字段。
├── pages/create/
│   └── create.vue              # [MODIFY] 同PC端create修改。
├── pages-pc/detail/
│   └── detail.vue              # [MODIFY] 增加computed属性isOwner判断，
│                               #   sealed状态公开信笺隐藏删除按钮，
│                               #   delivered状态公开信笺对非owner显示内容但不显示"点击拆封"交互。
├── pages/detail/
│   └── detail.vue              # [MODIFY] 同PC端detail修改（如存在）。
├── components/
│   ├── PcNav.vue               # [MODIFY] nav-center增加"公开信笺"链接，
│   │                           #   新增goPublic()方法跳转pages-pc/public/public。
│   └── TabBar.vue              # [MODIFY] 增加"公开"Tab，跳转pages/public/public。
└── js/
    └── app.js                  # [MODIFY] HTML版MOCK数组每条加isPublic字段。
```

