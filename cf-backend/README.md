# cf-backend — Cloudflare Pages Functions 版后端

本目录是「时光信笺」后端的 Cloudflare 实现，与根目录 `cloudfunctions/`（CloudBase 版）**并存**，互不影响。

完整方案见 [`../docs/CF-Pages-Functions-迁移方案.md`](../docs/CF-Pages-Functions-迁移方案.md)。

## 为什么源码不直接放根 `functions/`

Pages Functions 的入口目录被 wrangler 固定为项目根 `functions/`。为了不污染根目录、也为了让 CF 版后端自成一体，源码统一放本目录，部署前由脚本同步：

```bash
npm run cf:sync    # cf-backend/functions -> functions/
```

根 `functions/` 是生成物，已加入 `.gitignore`。

## 结构

```
functions/api/[[path]].js   路由：/api、/api/alipay/notify、/api/alipay/return、/api/cron
functions/api/service.js    38 个 action 业务逻辑（由 CloudBase 版迁移）
functions/_lib/context.js   每请求上下文（AsyncLocalStorage）
functions/_lib/db.js        CloudBase document API -> D1 模拟层
functions/_lib/auth.js      JWT(HS256) / PBKDF2 / AES-GCM
functions/_lib/mail.js      Resend HTTP + SMTP over cloudflare:sockets
functions/_lib/alipay.js    WebCrypto RSA2
migrations/0001_init.sql    D1 建表
scripts/sync.cjs            同步到根 functions/
scripts/migrate-data.cjs    CloudBase 导出 -> D1 导入 SQL（含密码无损重算）
data/                       【git 忽略】导出 JSON 与生成的 SQL，含密码密文
```

## 本地开发

```bash
wrangler d1 execute time-capsule-db --file=cf-backend/migrations/0001_init.sql --local
npm run cf:dev    # 先同步 functions，再启 wrangler pages dev（读 .dev.vars）
```

接口测试：

```bash
curl -s -X POST http://127.0.0.1:8788/api \
  -H 'Content-Type: application/json' \
  -d '{"action":"login","account":"demo","password":"<真实密码>"}'
# 用返回的 ticket：Authorization: Bearer <ticket>
```

## 数据迁移

```bash
# 1) 导出（CloudBase CLI，输出到 data/_<集合>.raw）
tcb db nosql execute --json --command '[{"TableName":"users","CommandType":"QUERY","Command":"{\"find\":\"users\",\"limit\":1000}"}]'
# 2) 合并成 data/cloudbase-export.json（脚本会读 5 个 raw 文件）
# 3) 转换（PASSWORD_AES_KEY 解密 passwordEnc -> PBKDF2）
PASSWORD_AES_KEY=... node cf-backend/scripts/migrate-data.cjs
# 4) 导入远程
wrangler d1 execute time-capsule-db --remote --file=cf-backend/data/d1-import.sql --yes
```

## 环境变量

见方案文档第 6 节。最少需要：`JWT_SECRET`、`PASSWORD_AES_KEY`、`CRON_SECRET`、`SITE_DOMAIN`。
本地放根目录 `.dev.vars`（git 忽略）；生产用 `wrangler pages secret put` 或 Pages 控制台配置。

> `PASSWORD_AES_KEY` 必须与 CloudBase 现用密钥**完全一致**，否则历史 `passwordEnc` 无法解密。
