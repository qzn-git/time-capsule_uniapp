# CF 前端 + CloudBase 后端 开发计划

> 配套文档：`云端数据存储架构方案.md`（集合/字段/索引）、`前端架构调整方案.md`（前端改造细节）
> 本文是把这两份方案收敛成**可执行的开发路线图**，并基于本仓库真实代码（`src/utils/storage.js`、`src/pages*/mine/mine.vue`、`src/pages*/admin/*`）给出操作级清单。

---

## 1. 目标与架构总览

```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│   H5 (CF)   │   │  小程序      │   │   App 包    │   ← 前端，各自托管
│ Cloudflare  │   │ 微信服务器   │   │ 应用商店     │
└──────┬──────┘   └──────┬──────┘   └──────┬──────┘
       │  Web SDK         │ 小程序 SDK       │ HTTP 触发(REST)
       │  callFunction    │  callFunction    │ +自定义登录token
       └────────┬─────────┴────────┬─────────┘
                ▼                  ▼
        ┌──────────────────────────────────┐
        │   腾讯云开发 CloudBase（一个 env）  │  ← 唯一后端
        │  云函数 + 文档数据库 + 云存储(COS)   │
        └──────────────────────────────────┘
```

- **前端**：H5 已部署 Cloudflare；小程序上传微信平台；App 云打包发商店。**CloudBase 不部署任何前端**（其自带静态托管本次不用）。
- **后端**：一个 CloudBase 环境，一套数据库集合、一套云函数、一套云存储，**三端共用同一份数据**。
- **进门方式不同，后端同一套**：H5/小程序用 SDK `callFunction`；App 用云函数 HTTP 触发 + 自定义登录票据。

---

## 2. 现状盘点（真实代码依据）

| 项 | 现状 | 问题 | 改造方向 |
|---|---|---|---|
| 数据层 | `src/utils/storage.js` 是唯一数据层，被 **~25 文件 / 60+ 同步调用点** 使用（`const x = loadLetters()`） | 同步调用，上云后必须全改 `await` | 异步化 + 集中到 Pinia store |
| 写操作 | `saveLetters(arr)` / `saveUsers(arr)` **整列读改写**（15+ 处） | 云端的「并发覆盖炸弹」+ 1000 条查询上限 | 拆成单文档 CRUD（`createLetter`/`updateLetter`/`setFeatured`…） |
| 登录 | `mine.vue` 的 `doAccountLogin` 调 `checkAdmin/verifyAdmin`；`doRegister` 调 `saveUser(mockUser)`；`uni.login` 微信登录也 `saveUser(mockUser)` | **假登录**，无真实身份 | 走云函数 `register`/`login`/`sendSmsCode`/`loginPhone`，签发登录票据（微信登录暂缓） |
| 管理员鉴权 | `storage.js` 硬编码 `checkAdmin()`（账号白名单）+ `ADMIN_PASSWORD='12345'` | 硬编码、明文、前端不可信 | 云端 `role==='admin'` 校验，密码哈希 |
| 密码安全 | `doRegister` 里 `uni.setStorageSync('registered_password', password)` **明文存本地**；`MOCK_USERS` 明文密码 | 严重安全隐患 | 密码只在云函数哈希（bcrypt/scrypt），本地只存 token |
| 状态管理 | 项目**无 Pinia/Vuex**，每页 `onShow` 各自 `loadLetters()` | 数据互不联通，admin 改了别处看不到 | 引入 Pinia，集中三 store |
| 图片 | 富文本图片走本地 | 无法跨端 | 走 CloudBase 云存储，正文只存 URL |

**已确认的正面事实**：`package.json` 有 `build:h5` / `build:mp-weixin` / `build:app` 三端脚本；现有 `saveLetters` 已含「自动开封」（status sealed→delivered）、「精选必公开」等规则，迁移时要保留这些业务规则到云函数。

---

## 3. 总体原则（迁移铁律）

1. **保留 `storage.js` 的函数签名**（`loadLetters`/`saveLetters`/`loadUser`/`addDraft`…），内部实现从 `uni.getStorageSync` 换成云端调用 + mock 回退。这样 **60+ 处页面调用点几乎不动**，改造风险最低。
2. **全量覆盖 → 单文档操作**：废除 `saveLetters(arr)` 语义，新增 `createLetter`/`updateLetter`/`deleteLetter`/`setFeatured`，调用点逐个替换。
3. **敏感写全部走云函数并校验权限**：设精选、禁用用户、改角色、删他人信 —— 云函数内必须校验调用者 `role==='admin'`，前端传来的 `role`/`isFeatured` 一律不可信。
4. **登录态用令牌，本地只存 token/uid**：废弃 `hasLogin` 标志 + `saveUser(mockUser)` 假用户。
5. **双端同构批量改**：`pages/` 与 `pages-pc/` 调同一 `storage.js`，改造集中在 storage.js + store + cloud.js，别各写一遍。
6. **每个阶段保持可运行**：mock 回退开关保证页面不崩，逐步切真。

---

## 4. 云函数清单（后端，一个 env 共用）

> 触发方式：**H5/小程序用 SDK `callFunction`；App 用 HTTP 触发**（同一份函数代码，给 App 要调的函数开启 HTTP 触发即可）。下方「权限」列是云函数内必须做的校验。

### 4.1 用户与鉴权
| 云函数 | 职责 | 权限 |
|---|---|---|
| `register` | 账户+密码注册，密码哈希后写 `users` | 公开 |
| `login` | 账户+密码登录，校验哈希，签发自定义登录票据 | 公开 |
| `sendSmsCode` | 发短信验证码（腾讯云短信），60s 冷却 + 同号/同设备每日上限防刷；验证码存云端、5min 过期 | 公开 |
| `loginPhone` | 收 `phone`+`code`，服务端校验验证码，按 phone upsert `users`，签发票据（一键登录/注册） | 公开 |
| `getProfile` | 返回当前用户资料 | 登录 |
| `updateProfile` | 改昵称/头像/手机/邮箱 | 登录（只能改自己） |
| `adminListUsers` | 用户列表（分页/筛选） | `role==='admin'` |
| `adminUpdateUser` | 改角色/状态/资料 | `role==='admin'` |
| `adminBatchStatus` | 批量禁用/启用 | `role==='admin'`，禁止动 `super_admin` |

### 4.2 信笺
| 云函数 | 职责 | 权限 |
|---|---|---|
| `createLetter` | 新建信笺，自动填 `senderAccount=当前用户` | 登录 |
| `listMyLetters` | 我的信（投递中/已送达/草稿态过滤） | 登录（按 uid） |
| `getLetter` | 取单封；私密信仅寄/收双方+admin | 登录 + 归属校验 |
| `updateLetter` | 投递前可编辑 | 登录 + 归属校验 |
| `deleteLetter` | 删除（软删） | 登录 + 归属校验 |
| `openLetter` | 标记已开启，写 `openedAt` | 登录 + 仅收信人/自己 |
| `listPublic` | 公开信流（首页/发现） | 公开，读 `isPublic` |
| `listFeatured` | 精选信流 | 公开，读 `isFeatured` |
| `adminToggleFeatured` | 设/取消精选，精选自动 `isPublic=true` | `role==='admin'` |

### 4.3 草稿
| 云函数 | 职责 | 权限 |
|---|---|---|
| `listDrafts` | 我的草稿 | 登录（按 uid） |
| `saveDraft` | upsert 草稿（防抖自动保存） | 登录（按 uid） |
| `deleteDraft` | 删草稿 | 登录（按 uid） |

### 4.4 存储与运维
| 云函数 | 职责 | 权限 |
|---|---|---|
| `getUploadSign` / 直接用 `uploadFile` | 富文本图片上传云存储，返回 URL | 登录 |
| `migrateMock` | 一次性：把 `MOCK_LETTERS`/`MOCK_USERS` 导入 CloudBase（密码哈希） | 管理员手动 |
| `deliveryCron`（可选） | 定时把到期信 `sealed→delivered`（也可前端读时算） | 定时触发器 |

---

## 5. 数据库集合（摘要，详见 `云端数据存储架构方案.md`）

- **`users`**：account / passwordHash / phone / email / wxOpenid / role(`super_admin|admin|moderator|user`) / status(`active|disabled`) / createdAt / lastLoginAt。索引：`account` 唯一、`wxOpenid`。
- **`letters`**：senderAccount / recipientAccount / title / content / status(`sealed|delivered|opened`) / isFeatured / isPublic / deliveryTime / createdAt / openedAt / location。索引：`senderAccount`、`isPublic`、`isFeatured`、`deliveryTime`。
- **`drafts`**：account / title / content / createdAt / 各写信字段。索引：`account`。
- **安全规则**：公开读走云函数（云函数用管理员上下文）；客户端直连仅开放 `listPublic`/`listFeatured` 所需的最小读权限，写一律禁（经云函数）。

---

## 6. 前端改造路线（对应真实调用点）

优先级按"影响面 + 风险"排：

1. **基础设施层**（不动页面）：`cloud.js`（init/auth/callFunction/uploadFile + mock 回退）、`cache.js`（TTL）、Pinia `user`/`letters`/`drafts` store。
2. **storage.js 异步化**：函数签名不变，内部 `await` 云端；保留 `DEV_USE_MOCK` 开关先跑通页面。
3. **废除全量覆盖**：`saveLetters(arr)` 出现的 15+ 处（create/detail/letters/mine/admin/index）逐个改为单文档操作；`saveUsers(arr)` 出现在 admin 用户管理页同理。
4. **登录重写**：`mine.vue`（`doAccountLogin`/`doRegister`/`uni.login`）与 `App.vue` 守卫改为云端令牌；删 `checkAdmin/verifyAdmin/ADMIN_PASSWORD` 与本地明文密码存储。
5. **读链路接云**：首页/精选/公开信 `listPublic`/`listFeatured` + `cache.js` 5min TTL；我的信/草稿 `listMy`/`listDrafts`。
6. **写链路接云**：写信/改/删/开封/设精选走 §4 云函数；图片走云存储。
7. **三态 UI**：loading / error / empty 补齐；失败重试、离线提示。

---

## 7. 分阶段实施计划

### Phase 0 — 环境与依赖（1 天）
- [ ] 创建 CloudBase 环境，记下 `envId`/`region`
- [ ] 安装依赖：`@cloudbase/js-sdk`、`pinia`
- [ ] 控制台配置：登录授权 → **安全域名**加入 CF 域名；开启「匿名登录」「自定义登录」
- [ ] 配置数据库安全规则骨架
- **交付**：环境就绪，依赖可 import。
- **验收**：`cloudbase.init({env})` 在 H5 能成功初始化并匿名登录。

### Phase 1 — 基础设施层（2 天）
- [ ] `src/utils/cloud.js`：`initCloud()`、`callFunction(name,data)`、`uploadFile()`、`getLoginToken()`、`DEV_USE_MOCK` 开关
- [ ] `src/utils/cache.js`：`get(key, ttl, fetcher)` / `invalidate(prefix)`
- [ ] `src/stores/user.js`、`letters.js`、`drafts.js`（Pinia）
- [ ] `main.js` 注册 Pinia
- **交付**：三层可单测；页面暂未接，不崩。
- **验收**：单测覆盖 init / 缓存命中过期 / store 读写。

### Phase 2 — 数据层异步化 + 去全量覆盖（3 天）
- [ ] `storage.js` 所有导出函数加 `async`，内部走 `cloud.js`（mock 开时回退 localStorage）
- [ ] 新增 `createLetter`/`updateLetter`/`deleteLetter`/`setFeatured`；把 15+ 处 `saveLetters(arr)` 逐个替换
- [ ] admin 用户管理页 `saveUsers(arr)` → `adminUpdateUser`/`adminBatchStatus`
- [ ] 删除 `checkAdmin`/`verifyAdmin`/`ADMIN_PASSWORD` 与 `mine.vue` 本地明文密码存储
- **交付**：60+ 调用点仍工作（走 mock），无全量覆盖写。
- **验收**：`npm run dev:h5` 全页可通；`grep` 确认无 `saveLetters(arr)`/`saveUsers(arr)` 整列写法。

### Phase 3 — 接入真实后端（读）（2 天）
- [ ] 关 `DEV_USE_MOCK`；首页/精选/公开信 `listPublic`/`listFeatured` + `cache.js` 5min TTL
- [ ] 我的信/草稿 `listMyLetters`/`listDrafts`
- [ ] 部署对应云函数（§4.1/4.2/4.3 读类）
- **交付**：**多设备/多浏览器数据互通**（直接解决"admin 设精选普通用户看不到"的历史 bug）。
- **验收**：A 浏览器 admin 设精选 → B 浏览器/手机刷新即见。

### Phase 4 — 接入真实后端（写）+ 登录（3 天）
- [ ] 云函数 `register`/`login`/`sendSmsCode`/`loginPhone`（密码哈希、短信验证码、发令牌；微信登录暂缓）
- [ ] `mine.vue` 三套登录重写；`App.vue` 守卫读云端 token
- [ ] 写信/改/删/开封/设精选走云函数（敏感写校验 `role`）
- [ ] 富文本图片 `uploadFile` 云存储，正文存 URL
- **交付**：完整写链路闭环，真实账号体系。
- **验收**：注册→登录→写信→到时开封，跨端一致；密码不再明文。

### Phase 5 — 三态 UI 与体验（2 天）
- [ ] 列表/详情/登录补齐 loading/error/empty
- [ ] 网络失败重试、离线提示、乐观更新
- **交付**：生产可用体验。
- **验收**：断网/弱网下不白屏、可恢复。

### Phase 6 — 数据迁移（1 天）
- [ ] 云函数 `migrateMock` 导入 `MOCK_LETTERS`/`MOCK_USERS`（密码哈希）
- [ ] 清理 localStorage 旧 key 迁移逻辑；下线 `DEV_USE_MOCK`
- **交付**：历史数据上线。
- **验收**：迁移后公开/精选页有首批内容；admin 账号可正常登录。

### Phase 7 — 多端就绪（按需，各 1-2 天）
- [ ] **小程序**：`build:mp-weixin` → 微信开发者工具上传 → 配微信 `request 合法域名`（HTTPS+备案）；小程序 SDK 接入 `cloud.js`
- [ ] **App**：`build:app` 云打包；给 App 要调的云函数开 **HTTP 触发**；`cloud.js` 加自定义登录 token 流程；云函数手动回 `Access-Control-Allow-Origin`
- **交付**：三端同源后端。
- **验收**：同一账号在三端数据一致。

---

## 8. 关键风险与对策

| 风险 | 对策 |
|---|---|
| `saveLetters` 全量覆盖在云端并发覆盖 | Phase 2 拆单文档操作 |
| 前端传 `role`/`isFeatured` 被篡改 | 敏感写一律云函数校验 `role==='admin'` |
| H5 跨域被拒 | `callFunction` 不需 CORS；CF 域名加 CloudBase 安全域名白名单 |
| App 无法用 SDK | 云函数开 HTTP 触发 + 云函数内回 CORS 头 + 自定义登录 token |
| 小程序请求被拦 | 微信后台配 `request 合法域名`（HTTPS+备案） |
| 明文密码/本地存密码 | 密码仅云端哈希，本地只存 token；删 `registered_password` 明文存储 |
| 双端改两遍 | 改造集中在 storage.js/store/cloud.js，页面调用点同构批量替换 |
| 迁移过程页面崩 | `DEV_USE_MOCK` 开关，每阶段可运行 |

---

## 9. 验证与测试策略

- **单元**：`cloud.js` init、`cache.js` 过期、`storage.js` 异步函数（mock 模式）。
- **集成**：云函数本地/云端联调（CloudBase 命令行或控制台测试）。
- **端到端**：注册→登录→写信→（快进 deliveryTime 或 `deliveryCron`）→开封→精选→多端可见。
- **回归**：原有 15+ 处 `saveLetters` 调用点改为单文档后，行为一致（含自动开封、精选必公开规则）。
- **安全**：用普通账号 token 直接调 `adminToggleFeatured` 必须被拒；用他人 uid 调 `getLetter` 私密信必须被拒。

---

## 10. 数据迁移（Mock → CloudBase）

1. 在 CloudBase 控制台建 `users`/`letters`/`drafts` 集合与索引（§5）。
2. 部署 `migrateMock` 云函数，把 `storage.js` 里 `MOCK_LETTERS`/`MOCK_USERS` 写入集合（`MOCK_USERS` 密码改哈希；`admin` 账号密码另设并通知）。
3. 前端 `loadLetters` 的「mock 同步逻辑」在云端侧不再需要（云端即权威），移除相关合并代码。
4. 下线 `DEV_USE_MOCK`，切换全量真实后端。

---

## 11. 与现有文档关系

- `云端数据存储架构方案.md` → §4 云函数设计、§5 集合字段的权威来源。
- `前端架构调整方案.md` → §6 前端改造的详细 before/after 代码与调用面清单。
- 本文 → 把上述整合为 **Phase 0–7 开发排期与验收**，是执行总纲。
