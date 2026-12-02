# CF Pages 前端部署版本记录

> 查询时间：2026-12-02
> 项目：`time-capsule`（Cloudflare Pages）
> 生产域名：`https://time-capsule-2xz.pages.dev`
> 说明：这一版前端的 **API 仍连接 CloudBase**（`USE_CF_BACKEND=false`），不是新的 Pages Functions 后端。
> 数据来源：Cloudflare API `GET /accounts/{account_id}/pages/projects/time-capsule/deployments`
> 查询脚本：`C:/tcdeploy/cf-deployments.cjs`（只读，token 不落盘、不打印）
> Account ID：`b74dc05356bae8c04d204e8828c9d52f`

## 部署历史（共 20 条，按时间倒序）

每个部署都有**独立可访问的永久 URL**，格式 `https://<部署短ID>.time-capsule-2xz.pages.dev`。
实测抽查 6 条（含最早 7-19）全部 HTTP 200，说明**每个历史版本都能直接打开对比**。

| 序号 | 部署时间 (UTC) | 部署短 ID | 对应 git commit | 独立预览 URL |
|---|---|---|---|---|
| 1 | 2026-11-06 04:25 | `49bb91cd` | `d1898ae`（favicon） | https://49bb91cd.time-capsule-2xz.pages.dev |
| 2 | 2026-11-06 03:57 | `87569b7d` | `d1898ae` | https://87569b7d.time-capsule-2xz.pages.dev |
| 3 | 2026-11-06 03:14 | `e9e42ee4` | `d1898ae` | https://e9e42ee4.time-capsule-2xz.pages.dev |
| 4 | 2026-11-03 19:00 | `1759e8e5` | `50456e9`（信纸正文拉满） | https://1759e8e5.time-capsule-2xz.pages.dev |
| 5 | 2026-11-03 18:53 | `730dbfe0` | `c1459c6`（落款遮挡修复） | https://730dbfe0.time-capsule-2xz.pages.dev |
| 6 | 2026-11-03 18:49 | `e2d11764` | `fe2604f`（信纸/精选图标替换） | https://e2d11764.time-capsule-2xz.pages.dev |
| 7 | 2026-11-03 18:41 | `6d4a80ce` | `8aa932e`（精选图标放大） | https://6d4a80ce.time-capsule-2xz.pages.dev |
| 8 | 2026-11-03 18:34 | `edd13d08` | `93de742`（信纸尺寸修复） | https://edd13d08.time-capsule-2xz.pages.dev |
| 9 | 2026-11-03 18:27 | `a782e5d5` | `c6e9f70`（真实设计图替换） | https://a782e5d5.time-capsule-2xz.pages.dev |
| 10 | 2026-11-03 18:19 | `60871c46` | `b0b797d`（CloudBase 接入+资源补全） | https://60871c46.time-capsule-2xz.pages.dev |
| 11 | 2026-11-03 17:38 | `fe43c235` | `b0b797d` | https://fe43c235.time-capsule-2xz.pages.dev |
| 12 | 2026-11-03 17:12 | `18f496c4` | `d578d4d`（v1.0.0） | https://18f496c4.time-capsule-2xz.pages.dev |
| 13 | 2026-11-03 15:57 | `c755b7ba` | `d578d4d` | https://c755b7ba.time-capsule-2xz.pages.dev |
| 14 | 2026-07-27 04:49 | `df9b8b45` | `d578d4d` | https://df9b8b45.time-capsule-2xz.pages.dev |
| 15 | 2026-07-27 04:31 | `6c318d80` | `d578d4d` | https://6c318d80.time-capsule-2xz.pages.dev |
| 16 | 2026-07-26 12:56 | `a97c843b` | `d578d4d` | https://a97c843b.time-capsule-2xz.pages.dev |
| 17 | 2026-07-21 12:18 | `e1b94838` | `b5f0c1c`（Initial commit） | https://e1b94838.time-capsule-2xz.pages.dev |
| 18 | 2026-07-21 12:08 | `45074fc1` | `b5f0c1c` | https://45074fc1.time-capsule-2xz.pages.dev |
| 19 | 2026-07-21 11:23 | `ea0985f4` | `b5f0c1c` | https://ea0985f4.time-capsule-2xz.pages.dev |
| 20 | 2026-07-19 14:35 | `c6774524` | `b5f0c1c` | https://c6774524.time-capsule-2xz.pages.dev |

## 关键结论

1. **版本记录完整**：CF Pages 后台保留了至少 20 次部署（查询上限 20，实际可能更多），最早可追溯到 2026-07-19。
2. **每个版本都可回滚访问**：独立 URL 永久有效（实测 200），想看任意历史版本直接打开对应 URL 即可，无需重新构建。
3. **commit 对应关系**：部署记录里带了 git commit hash，与本地 `git log` 完全对得上，可以精确定位每次部署的代码状态。
4. **回退生产**：在 CF Dashboard → Pages → `time-capsule` → Deployments，选中历史部署点 "Promote to production" 即可把生产域名切回旧版；或用 wrangler/API 操作别名。
5. **注意**：这批部署全部是「前端连 CloudBase」的版本。12-01 开始迁移的 Pages Functions 后端还没部署过生产——切流后会产生新的部署记录，届时这份表需更新。

## 重新查询

```bash
/c/Users/qinzh/.workbuddy/binaries/node/versions/22.22.2-6/node "C:/tcdeploy/cf-deployments.cjs"
```
