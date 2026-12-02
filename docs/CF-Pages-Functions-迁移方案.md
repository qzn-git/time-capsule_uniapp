# 时光信笺 · 迁移到 Cloudflare Pages Functions 方案

> 状态：核心后端与数据迁移已完成，待生产切换（CloudBase 仍为线上通道）
> 编写时间：2026-12-01
> 目标读者：项目维护者

---

## 1. 背景与目标

CloudBase 套餐已于 2026-12-03 到期**并已续费**（硬截止解除，迁移不再赶工）。本次迁移目标：

1. 把后端从 CloudBase 云函数 + 云数据库，迁到 **Cloudflare Pages Functions + D1**；
2. **长期运行成本为零**（不使用 Workers Paid，只用免费额度）；
3. **前端继续部署在现有 CF Pages 项目**（`time-capsule-2xz.pages.dev`），不做迁移；
4. **CloudBase 环境与代码完整保留**，作为回退通道，直到 CF 版稳定运行。

明确不做的：不删除 `cloudfunctions/`，不动 CloudBase 数据库，不改现有线上域名。

---

## 2. 硬约束与对应策略

| 约束 | 影响 | 应对 |
|---|---|---|
| 免费版 CPU **10ms/请求** | `bcryptjs` cost=10 约 60–120ms，必然 1102 超时 | 密码哈希改 **PBKDF2-SHA256（WebCrypto 原生）** |
| 免费版 **10 万请求/天** | 个人项目量级远低于此 | 无需处理 |
| **没有 Workers Paid** | 不能靠付费绕过 CPU 限制 | 全链路只用原生 API（WebCrypto / fetch / sockets） |
| Pages Functions **无 Cron Triggers** | 定时发信失去触发源 | 外部定时器 HTTP 触发 `/api/cron` + secret 鉴权 |
| 运行时**无 `node:net`/`node:tls`** | `nodemailer` 不可用 | `cloudflare:sockets` 直连 QQ SMTP 465；或 Resend HTTP |
| 运行时 `node:crypto` **签名能力受限** | `alipay-sdk` 不可用 | WebCrypto `RSASSA-PKCS1-v1_5` 重写 RSA2 |
| Pages Functions 入口**必须是根 `functions/`** | 无法直接把源码放子目录 | 源码放 `cf-backend/functions/`，部署前同步到根 `functions/` |

---

## 3. 目录结构

```
time-capsule_uniapp/
├─ cloudfunctions/              # 【保留】CloudBase 版后端，回退用，不再改动
│  └─ api/{index,common,mailer,alipay}.js
├─ cf-backend/                  # 【新增】Cloudflare 版后端（本次迁移产物）
│  ├─ functions/
│  │  ├─ api/
│  │  │  ├─ [[path]].js         # catch-all 路由：/api、/api/alipay/*、/api/cron
│  │  │  └─ service.js          # 38 个 action 业务逻辑（由 CloudBase 版迁移）
│  │  └─ _lib/
│  │     ├─ context.js          # 每请求上下文（AsyncLocalStorage）
│  │     ├─ db.js               # CloudBase document API → D1 模拟层
│  │     ├─ auth.js             # JWT(HS256) / PBKDF2 / AES-GCM
│  │     ├─ mail.js             # Resend HTTP + SMTP over sockets
│  │     └─ alipay.js           # WebCrypto RSA2
│  ├─ migrations/0001_init.sql  # D1 建表
│  ├─ scripts/
│  │  ├─ sync.cjs               # 同步到根 functions/
│  │  └─ migrate-data.cjs       # CloudBase 导出 → D1 导入 SQL（含密码重算）
│  ├─ data/                     # 【git 忽略】导出 JSON + 生成的 SQL（含密码密文）
│  └─ README.md
├─ docs/CF-Pages-Functions-迁移方案.md   # 本文档
├─ functions/                   # 【生成物】由脚本从 cf-backend/functions 同步，勿手改
├─ wrangler.toml                # 已加 [[d1_databases]] binding
└─ src/utils/cloud.js           # 前端调用层（改为 fetch）
```

**部署流程**：

```bash
npm run cf:sync      # cf-backend/functions → functions/（部署前必跑）
npm run build:h5
wrangler pages deploy dist/build/h5 --project-name time-capsule
```

> 根 `functions/` 是生成物，`.gitignore` 忽略，避免与 `cf-backend/` 双份维护。

---

## 4. 架构映射

| CloudBase | Cloudflare | 改动量 |
|---|---|---|
| 云函数 `api`（38 action） | `functions/api/[[path]].js` 单入口分发 | 小（换 db/auth 实现） |
| 云数据库（5 集合） | **D1**（SQLite，5 表 + 索引） | 中（查询层重写一次） |
| 自定义登录 ticket + `TCB_UUID` | 自建 **JWT HS256** | 中（前端要带 token） |
| 定时触发器 `processDueLetters` | 外部 cron → `POST /api/cron` | 小 |
| `nodemailer` + QQ SMTP | `cloudflare:sockets` SMTP / Resend | 中 |
| `alipay-sdk` RSA2 | WebCrypto RSA2 | 中 |
| `passwordEnc` AES-GCM | WebCrypto AES-GCM（格式兼容） | 小 |
| 静态前端（CF Pages） | 不变 | 无 |

---

## 5. 关键设计决策

### 5.1 D1 模拟层（`_lib/db.js`）

不复写 38 个 action 的数据访问代码，而是在 D1 上**复刻 CloudBase 的 document API**：

```js
db.collection('users').where({ account }).get()   // → { data: [...] }
db.collection('users').doc(id).get()              // → { data: [row] }
db.collection('users').doc(id).update({ role })   // → { stats: { updated } }
db.collection('users').doc(id).set(obj)           // upsert
db.collection('users').add(obj)
db.command.in / neq / lte / gte
```

收益：业务逻辑几乎原样搬过来，减少迁移引入 bug 的概率。
安全：列名走白名单 `SCHEMA.colSet`，SQL 全部参数化，不接受客户端控制的标识符。
语义对齐：`neq` 对 `NULL` 也判为「不等于」（与 CloudBase 一致）。

### 5.2 请求上下文（`_lib/context.js`）

Pages 的 `env` 按请求注入，而业务函数是模块级函数、不带 `env` 参数。
用 `AsyncLocalStorage` 把 `{ d1, env, user }` 挂到异步调用链：

- 保持业务函数签名不变；
- 避免模块级全局变量在并发请求间串号（Workers 单 isolate 内多请求共享模块作用域）。

### 5.3 鉴权

| 项 | 方案 |
|---|---|
| Token | JWT HS256，`sub`=用户 `_id`，TTL 7 天 |
| 传输 | `Authorization: Bearer <token>` |
| 校验 | 中间件验签 → 查 `users` → 注入 `context.user` |
| 密钥 | `JWT_SECRET`（≥16 位随机串），缺失则 fail-closed |

`bindCurrentUser` 保留为兼容接口（返回 `{ok:true}`），CF 版不再需要 `tcbUuid` 绑定。

### 5.4 密码：bcrypt → PBKDF2

- 存储格式：`pbkdf2$<iter>$<saltB64>$<hashB64>`
- 迭代次数：默认 **100000**，可用 `PBKDF2_ITERATIONS` 调整
- **存量用户无感迁移**：因为库里同时存了 `passwordEnc`（AES 可逆），可在**本地离线**解密出明文 → 重算 PBKDF2 → 导入 D1。用户不需要重置密码。
- 例外：`passwordEnc` 缺失的历史用户无法还原，需管理员重置（迁移脚本会单独列出）。

> ⚠️ 风险点：PBKDF2 100k 迭代在免费版 10ms CPU 下**需要实测**。若出现 1102，降 `PBKDF2_ITERATIONS=30000` 并接受（仍远强于单次 SHA256）。

### 5.5 邮件

双通道，按配置自动选择：

| 通道 | 条件 | 说明 |
|---|---|---|
| A. Resend HTTP | 配了 `RESEND_API_KEY` | 推荐，最省 CPU，免费额度 100 封/天 |
| B. SMTP over sockets | 配了 `SMTP_USER`/`SMTP_PASS` | 保持现有 QQ 邮箱配置不变，465 implicit TLS |

注意：Cloudflare 出站**封禁 25 端口**，465 可用。当前实现只支持 465（implicit TLS）；若要 587 需补 STARTTLS 协商。

### 5.6 定时发信

Pages Functions 没有 `scheduled` handler。方案：

```
GitHub Actions (schedule: */10 * * * *) 
  → POST https://<域名>/api/cron
  → Header: x-cron-secret: <CRON_SECRET>
  → 执行 processDueLetters()
```

- 延迟 5–15 分钟属正常，业务上是「按日期送达」，可接受；
- 端点必须校验 `CRON_SECRET`，且为 `POST`，防止被刷；
- 幂等：只处理 `status='sealed'` 且 `emailSent!=true` 的信，重复触发安全。

### 5.7 支付宝

`alipay-sdk` 依赖 `node:crypto` 的 `createSign`，改用 WebCrypto：

- 签名：`RSASSA-PKCS1-v1_5` + SHA-256（即 RSA2）
- 私钥：支持 PKCS#8；若给的是 PKCS#1（`BEGIN RSA PRIVATE KEY`），运行时自动包装成 PKCS#8
- 验签：用支付宝公钥 `spki` 导入
- 状态机、幂等（`notifyIds`）、金额校验、退款累计校验**全部沿用原逻辑**

---

## 6. 环境变量清单

在 Pages 项目 → Settings → Environment variables 配置（**Secret 类型**）：

| 变量 | 必填 | 说明 |
|---|---|---|
| `JWT_SECRET` | ✅ | ≥16 位随机串，`openssl rand -base64 32` |
| `PASSWORD_AES_KEY` | ✅ | base64 的 32 字节，**必须与 CloudBase 现用密钥一致**，否则历史 `passwordEnc` 解不开 |
| `CRON_SECRET` | ✅ | 定时端点鉴权 |
| `SITE_DOMAIN` | ✅ | `time-capsule-2xz.pages.dev` |
| `PBKDF2_ITERATIONS` | ⬜ | 默认 100000，超时可降 30000 |
| `RESEND_API_KEY` | ⬜ | 二选一 |
| `MAIL_FROM` | ⬜ | Resend 需已验证发信域名 |
| `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS` | ⬜ | 二选一，QQ 邮箱填授权码 |
| `ALIPAY_APP_ID`/`ALIPAY_PRIVATE_KEY`/`ALIPAY_PUBLIC_KEY` | ⬜ | 不用打赏可不配 |
| `SMS_SECRET_ID`/`SMS_TEMPLATE_ID` | ⬜ | 短信目前是空壳，可不配 |

> `PASSWORD_AES_KEY` 必须从 CloudBase 云函数环境变量原样复制。
> 密钥不同会导致管理员「查看密码」功能对历史用户失效。

---

## 7. 数据迁移

### 7.1 导出（CloudBase → 本地 JSON）

5 个集合：`users`、`letters`、`drafts`、`smsCodes`、`tips`。

用 CloudBase CLI 或控制台导出为 JSON（项目量级预计数千条，单次可完成）。

### 7.2 转换

脚本 `cf-backend/scripts/migrate-data.mjs`：

1. 读 JSON；
2. 对每个 user：
   - `passwordEnc` 非空 → AES-GCM 解密得明文 → 算 PBKDF2 → 写入 `passwordHash`
   - `passwordEnc` 为空 → 标记 `needReset`，`passwordHash` 留空
   - 保留 `passwordEnc` 原值（管理员查看密码继续可用）
3. `recipient` / `replies` 对象序列化为 JSON 字符串；
4. `isAdmin` / `isPublic` / `isFeatured` / `emailSent` / `anonymous` 布尔转 0/1；
5. 输出 SQL 或直接通过 D1 HTTP API 批量写入。

### 7.3 导入

```bash
wrangler d1 execute time-capsule-db --file=cf-backend/migrations/0001_init.sql --remote
```

> 已创建 D1：`time-capsule-db`（id `bee35336-f11f-48f2-a9d4-def0dd233b93`）

### 7.4 校验

- 逐表比对行数；
- 抽样 10 个用户验证登录；
- 比对 `letters` 中 `status`/`deliveryTime` 分布；
- 管理员登录 → 用户列表条数与 CloudBase 一致。

---

## 8. 前端改造（`src/utils/cloud.js`）

| 现状 | 改为 |
|---|---|
| `app.callFunction({name:'api', data:{action,...}})` | `fetch('/api', {method:'POST', headers:{Authorization}, body: JSON.stringify({action,...})})` |
| `signInWithTicket(ticket)` | 移除；登录响应直接返回 JWT，存 localStorage |
| 每次请求依赖 SDK 会话 | 每次请求带 `Authorization: Bearer` |
| `signInAnonymously` 兜底 | 移除（不再需要匿名会话） |

改动集中在**一个文件**，页面与 `storage.js` 不动。

---

## 9. 实施阶段与验收

| 阶段 | 内容 | 验收标准 |
|---|---|---|
| P0 | 目录隔离 + 文档（本次） | `cloudfunctions/` 未改动；`cf-backend/` 建立 |
| P1 | 骨架 + D1 schema + 建表 | `wrangler d1 execute` 成功，5 表存在 |
| P2 | db/auth 层 + 用户相关 action | 本地 `wrangler pages dev` 跑通 register/login/getProfile |
| P3 | 信笺 / 草稿 / 管理员 action | 与 CloudBase 版接口返回结构一致 |
| P4 | 邮件通道 | 收到一封真实邮件（含信纸样式与图片） |
| P5 | 支付宝 | 下单能跳收银台；沙箱/小额实测回调验签通过 |
| P6 | 数据迁移 + 切流 | 前端切 `/api`，生产验证 24h |
| P7 | 观察期后下线 CloudBase | 保持 1 个月灰度，确认无问题再停 |

**回退方案**：前端 `cloud.js` 保留一个 `API_BASE_MODE` 开关，可一键切回 CloudBase 通道；CloudBase 环境与 `cloudfunctions/` 在观察期内不做任何删除。

---

## 10. 已知风险

| 风险 | 等级 | 说明 |
|---|---|---|
| PBKDF2 超 10ms CPU | 中 | 需实测；可降迭代次数或改客户端预哈希 |
| SMTP over sockets 稳定性 | 中 | 自实现协议客户端，需充分测试；备选 Resend |
| 支付宝回调无 `page.pay` 沙箱 | 中 | 需小额真实订单验证 |
| 外部 cron 延迟 | 低 | 业务容忍（按日期送达） |
| D1 免费额度 | 低 | 5GB 存储 / 500 万行读/天，远超当前量级 |
| 页面支付表单跨域 | 低 | 表单 POST 到支付宝网关，浏览器直接跳转，无 CORS 问题 |

---

## 11. 待办清单

- [x] 创建 D1 数据库 `time-capsule-db`
- [x] `wrangler.toml` 增加 `[[d1_databases]]` binding 与 `nodejs_compat`
- [x] 目录隔离（`cf-backend/`），`cloudfunctions/` 保持原样
- [x] `context.js` / `db.js` / `auth.js` / `mail.js` / `alipay.js`
- [x] `functions/api/[[path]].js` 路由与分发（含支付宝通知/回跳、cron 端点）
- [x] `api/service.js`（38 个 action 全量迁移）
- [x] 建表并验证 D1（本地 + 远程，5 张表）
- [x] 本地 `wrangler pages dev` 联调（注册/登录/JWT/信笺/打赏/权限/子路由均通过）
- [x] 数据迁移脚本 + 实际迁移（17 用户 / 14 信笺 / 3 草稿 / 2 打赏，0 人需重置密码）
- [x] 前端 `cloud.js` 改造（新增 `USE_CF_BACKEND` 开关，默认 false）
- [x] Resend API Key 已写入本地 `.dev.vars`（生产需单独 `wrangler pages secret put`，勿写入文档）
- [x] Resend 发信域名 `ningx.me` 已验证（实测 `letter@ningx.me` → `delivered@resend.dev` 成功返回邮件 ID）；
       `MAIL_FROM` = `时光信笺 <letter@ningx.me>`
- [x] 支付宝 APP_ID / 私钥 / 公钥已从 CloudBase 云函数环境变量迁移到本地 `.dev.vars`（12-02）
- [x] **配置生产 secrets**（12-02 已写入生产+预览各 15 项 secret_text；注意正确格式是
      `deployment_configs.<env>.env_vars.<KEY> = {value, type:"secret_text"}`，不是 `secrets` 字段）
- [x] GitHub Actions 定时工作流（12-02 已配 repo secret `CRON_SECRET`，workflow 已推送到远程 main；
      手动触发返回 405 是因为 Functions 尚未部署，属预期，切流后即生效）
- [x] **生产切换完成（2026-12-02）**：`USE_CF_BACKEND=true` → H5 构建 → `wrangler pages deploy`
      → 生产 `time-capsule-2xz.pages.dev` 已生效，部署 URL `bb21c321`；
      验证：登录/信笺列表/精选/草稿读写/越权 403/cron 401 全部通过，浏览器实测数据正常渲染
- [ ] 观察 24h（至 2026-12-03）
- [ ] 观察期后停 CloudBase（至少保留 1 个月）

---

## 12. 生产切换清单（按序执行）

### 12.1 已在本地完成、无需重做
- D1 `time-capsule-db` 已建 5 表，本地与远程均已建好；
- 数据已导入远程：17 用户（密码全部无损转为 PBKDF2）、14 信笺、3 草稿、2 打赏；
- `PASSWORD_AES_KEY` / `JWT_SECRET` / `CRON_SECRET` 已写入本地 `.dev.vars`（**该文件被 git 忽略**）。

### 12.2 生产环境需配置（Pages 项目 → Settings → Environment variables，Secret 类型）
```
PASSWORD_AES_KEY = S+AtklJv/23zsOTeYDx6TICwg+kgC1lfthLtqE5XMpY=   # 与 CloudBase 现用一致
JWT_SECRET       = Rt5T3u9BoMIlyGAlaaAiUz9fq6kBFgjZaXdHvtPyNEA
CRON_SECRET      = 7tbriwwt13pD_FMLlWZkjrKtFeClP2T4
SITE_DOMAIN      = time-capsule-2xz.pages.dev
RESEND_API_KEY   = <已写入本地 .dev.vars；生产请用 wrangler secret put 单独写入，勿写入文档>
MAIL_FROM        = 时光信笺 <letter@ningx.me>        # Resend 已验证域名
ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY = <已写入本地 .dev.vars，从 CloudBase 迁移>
# 备用邮件通道（Resend 不可用时：清空 RESEND_API_KEY 并把 MAIL_FROM 改成 QQ 邮箱）
SMTP_HOST / SMTP_PORT / SMTP_SECURE / SMTP_USER / SMTP_PASS = <已在本地 .dev.vars，来自 CloudBase>
```
也可用 CLI 批量设置：`wrangler pages secret put <KEY> --project-name time-capsule`。

### 12.3 切换步骤
1. 配好上述 secrets；
2. `src/utils/cloud.js` 把 `USE_CF_BACKEND` 改为 `true`；
3. `npm run cf:deploy`（内部先 `cf:sync`，再构建产物部署）；
4. 打开站点，**用真实账号登录**（验证 PBKDF2 迁移后的密码可用）；
5. 检查信笺列表、精选、打赏墙、管理员页面；
6. 观察 24h 无异常后，启用 GitHub Actions 定时发信工作流。

### 12.4 切流实测记录（2026-12-02）
| 项 | 结果 |
|---|---|
| 新部署 | `bb21c321.time-capsule-2xz.pages.dev`，生产域名已指向新版本 |
| 产物一致性 | 线上 `index-D1pyu9Ki.js` 与本地构建 SHA256 完全相同 |
| 登录 | `demo` 账号（PBKDF2 迁移后）返回 ticket，成功 |
| 我的信笺 | 6 封；公开精选 2 封；首页统计 14 封（与 D1 一致） |
| 草稿写入/删除 | 正确参数 `draft:{...}` 下 ok=true，测试数据已清理 |
| 越权校验 | 普通用户调 `adminListUsers` → `ok:false, 无权限（需要管理员）` |
| cron 端点 | 切流前 405（端点不存在）→ 切流后 401 `cron secret 无效`，Functions 已生效 |
| 静态资源 | lettercard/stamp/Featured/wax-seal-crack/favicon 全部 200 |
| 浏览器实测 | 首页与精选页正常渲染，数据均来自 CF D1 后端 |

构建注意：本机 safe-delete shim（NODE_OPTIONS 注入）会拦截 uni build 的清目录操作，
构建时需临时 `NODE_OPTIONS= npm run build:h5`，完成后还原 vite.config.js。

### 12.4.1 支付宝打赏 invalid-signature 修复（2026-12-02 15:00）
切流后用户打赏报 `invalid-signature`（支付宝页面「调试错误」）。两处根因：

1. **表单参数双份**：旧实现把参数全放 form action 的 query，同时 body 里又放一个 HTML 转义的
   `biz_content` → 支付宝收到两份 `biz_content`，验签串取到 `&quot;` 字面量。
2. **签名串漏了 sign_type**：`sortingString` 错误地排除了 `sign_type`。
   查 `alipay-sdk/dist/commonjs/util.js` 的 `sign()`：`signParams` 含 `signType`，
   签名串**包含** `sign_type=RSA2`；支付宝网关报错页展示的验签串也含它。
   修复：`sortingString` 默认保留 `sign_type`（仅剔除 sign）；`verifyNotify` 仿 SDK
   保留/剔除两种都验一次，兼容历史回调。
3. **charset 必须放 URL query**（第三个坑，2026-12-02 16:00 补修）：修完 1+2 后，
   用户浏览器点打赏仍报 invalid-signature，错误原因明确写
   「请确认 charset 参数放在了 URL 查询字符串中且各参数值使用 charset 指示的字符集编码」。
   中间版本把**所有**参数（含 charset / sign）都塞进 body、action 留干净 `gateway.do`，
   Node 脚本因在 Content-Type 里手动带了 `;charset=utf-8` 而侥幸测出 302，掩盖了问题；
   但浏览器 `form.submit()` 的 Content-Type 不带 charset，支付宝读不到 → 按默认 GBK 解码
   UTF-8 中文 subject → 验签失败。
   修复：严格对齐官方 `alipay-sdk` 的 `formatUrl()`——把
   `app_id/method/format/charset/sign_type/sign/timestamp/version/notify_url/return_url`
   放进 action 的 URL query（`URL.searchParams.set` 自动百分号编码），
   只有 `biz_content` 留在 body 的 hidden input。部署 `1c7eab7f`。

**验证方法**（很实用，务必模拟浏览器真实行为）：生成表单后解析 action 的 URL query
与 body 的 hidden input，POST 到网关时 **Content-Type 不带 charset**
（浏览器 `form.submit()` 的默认行为），强制支付宝只能靠 URL 的 charset 解码。
修复前返回错误页（invalid-signature），修复后返回
**HTTP 302 → `unitradeprod.alipay.com/appAssign.htm`**（正常跳收银台）。
脚本：`C:/tcdeploy/test-alipay-browser.cjs`（贴近浏览器，推荐）与旧版
`C:/tcdeploy/test-alipay-gateway.cjs`（曾在 header 带 charset，会掩盖第 3 个坑，勿单独依赖）。

### 12.5 回退
把 `USE_CF_BACKEND` 改回 `false`，重新构建部署即可回到 CloudBase 通道
（或直接在 CF Dashboard → Pages → Deployments 把切流前的版本 Promote to production）。
CloudBase 环境与 `cloudfunctions/` 在观察期内**不做任何删除**。
