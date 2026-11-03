# Phase 3 — 接入真实后端（云函数实现与部署）

> 配套：
> - `docs/CF前端+CloudBase后端开发计划.md`（Phase 0-7 总纲、§4 云函数清单）
> - `docs/云端数据存储架构方案.md`（集合/字段/索引）
> - `src/utils/cloud.js`（前端统一入口，`DEV_USE_MOCK` 开关）
> - `cloudfunctions/api/`（统一云函数）、`cloudfunctions/migrateMock/`（数据引导）

---

## 0. 已完成（本机离线可验证）

- `cloudfunctions/api/index.js`：21 个 handler（与 `src/utils/mockBackend.js` 一一对应），按 `action` 分发。
- `cloudfunctions/migrateMock/`：幂等导入演示数据（密码 bcrypt 哈希）。
- 前端 `cloud.js` 真实模式：把 `callFunction(name, data)` 自动转调 `api` 云函数 `{action:name, ...data}`，并新增 `signInWithTicket`。
- `user` store：登录/注册/手机号登录成功后，真实模式用票据换前端登录态。
- `npm i @cloudbase/js-sdk bcryptjs`。
- **离线验证**：`node scripts/test-api-local.cjs` → **22/22 通过**（注册哈希、登录校验、禁用拒绝、手机号 upsert、归属校验、管理员鉴权、列表按归属）。

> 当前 `DEV_USE_MOCK=true`，前端仍跑本地 mock，页面不崩。下面的步骤是把"开关拨到真实后端"。

---

## 1. 准备 CloudBase 环境

1. 腾讯云控制台 → 云开发 CloudBase → 新建环境，记下 **环境 ID (`envId`)** 与 **地域 (region)**。
2. 安装 CloudBase CLI（任选其一）：
   ```bash
   npm i -g @cloudbase/cli      # 或 npx @cloudbase/cli
   tcb login                    # 浏览器扫码授权
   ```

---

## 2. 控制台配置

- **登录授权 → 自定义登录**：必须开启（前端用 `app.auth().customAuthProvider().signInWithTicket` 换登录态）。
- **安全域名**：把 H5 的 **Cloudflare 域名**加入白名单（`callFunction` 走 SDK 自带通道，**无需**手动配 CORS）。
- **数据库**：新建集合 `users` / `letters` / `drafts` / `smsCodes`，并建索引：
  - `users`：`account`(唯一索引)、`phone`、`role`、`status`
  - `letters`：`userId`、`isPublic`、`isFeatured`、`deliveryTime`
  - `drafts`：`userId`
  - `smsCodes`：`phone`(用 `_id` 即手机号，可不另建)

---

## 3. 部署云函数

两个函数目录（`cloudfunctions/api`、`cloudfunctions/migrateMock`）各自带 `package.json`，部署时云端会安装 `@cloudbase/node-sdk` 与 `bcryptjs`。

### 方式 A：CLI（推荐）
```bash
cd cloudfunctions/api
tcb fn deploy api --env <envId> --runtime Nodejs16.13
cd ../migrateMock
tcb fn deploy migrateMock --env <envId> --runtime Nodejs16.13
```

### 方式 B：控制台
上传 `cloudfunctions/api` 与 `cloudfunctions/migrateMock` 文件夹为云函数，运行环境选 Nodejs 16。

---

## 4. 引导数据（首次）

在控制台"云函数 → migrateMock → 测试"调用一次（空参），或在 CLI：
```bash
tcb fn invoke migrateMock --env <envId>
```
幂等地把 `seed.js` 的演示数据写入集合（密码已哈希）。引导后可用：
- **管理员**：`admin / 123456`
- **普通用户**：`demo / 12345`

> 已存在的数据不会被覆盖；如需重置，先清空 `users`/`letters` 集合再跑一次。

---

## 5. 前端切真实后端

编辑 `src/utils/cloud.js`：
```js
export const DEV_USE_MOCK = false
export const CLOUDBASE_ENV = '<你的 envId>'      // 例 'time-capsule-1gabcde'
export const CLOUDBASE_REGION = 'ap-shanghai'    // 与第 1 步地域一致
```
然后重新构建并部署 H5：
```bash
npm run build:h5        # 产物在 dist/，上传到 Cloudflare
```
切到真实后端后：A 浏览器 admin 设精选 → B 浏览器刷新即见（彻底解决历史"看不到"bug）。

---

## 6. 短信验证码（可选）

`sendSmsCode` 在未配置短信服务时返回 `devCode`（便于联调），不会真实下发。配置真实短信：
1. 腾讯云短信：申请签名 + 模板，拿到 `secretId` / `secretKey` / 模板 ID。
2. 在云函数环境变量或 `api/index.js` 顶部补充 `process.env.SMS_SECRET_ID` / `SMS_TEMPLATE_ID`，并接入 `tencentcloud-sdk-nodejs-sms`（代码已留 `sendRealSms` 占位）。
3. 前端"获取验证码"拿到 `devCode`（开发期）或直接走真实短信（生产期）。

---

## 7. App 端（HTTP 触发，按需）

- 小程序：复用 `build:mp-weixin` + 微信开发者工具上传；小程序 SDK 接入 `cloud.js`（本次未实现小程序 SDK 分支，需后续补充）。
- App：给 `api` 云函数开启 **HTTP 触发**，前端改走 REST + 自定义登录 token；云函数需在响应里手动回 `Access-Control-Allow-Origin`。当前 `api` 是按 `callFunction` 设计的，**App 直接 HTTP 触发需要一层适配（解析 body、回 CORS、统一返回）**，建议另写一个 `apiHttp` 薄包装或在 `cloud.js` App 分支处理。详见计划 §7 Phase 7。

---

## 8. 安全回顾（已落地）

- **密码**：只存 `passwordHash`（bcrypt），登录 `compare` 校验；本地/接口绝不返回明文。
- **归属**：信笺读写以 `cloud.getWXContext().UID` 为准，客户端传入的 `uid` 被忽略。
- **管理员**：`adminToggleFeatured` / `adminListUsers` / `adminUpdateUser` / `adminDeleteUser` / `adminBatchStatus` 服务端校验 `role`，`super_admin` 不可被禁用/删除；客户端传入的 `role`/`isFeatured` 不可信。
- **最小暴露**：`users` 集合返回已 `sanitizeUser`（剔除密码哈希）。

---

## 9. 当前未做 / 注意

- 未实际部署（本机无 CloudBase env 与凭证，`cloudbase` 连接器 disconnected）。所有逻辑已用 `scripts/test-api-local.cjs` 离线验证。
- 真实环境联调（注册→登录→写信→开封→精选→多端可见）需你提供 env 后按 §3-§5 操作。
- 小程序 SDK 分支、App HTTP 触发适配层见 §7，属 Phase 7。
- 定时开封（`deliveryCron`）未实现：读取时 `applyAutoDeliver` 已自动计算，无需定时任务。
