#!/usr/bin/env bash
# 时光信笺 · CloudBase 真实后端部署脚本 (CloudBase CLI 3.x)
# 由 WorkBuddy 执行；用户侧只需先完成一次 `cloudbase login`（浏览器授权）。
#
# 用法:
#   CLOUDBASE_ENV=你的环境ID bash scripts/deploy-cloudbase.sh
#
# 前置（详见 docs/Phase3-云函数实现与部署.md §3）:
#   1. 已在 CloudBase 控制台创建 3 个集合: users / letters / drafts 并加索引
#   2. 已开启「自定义登录」并下载私钥（云函数 signTicket 用）
#   3. 已执行 `cloudbase login` 完成授权（登录态存于当前用户家目录）

set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# 隔离 workspace 里的 CLI；如用全局 CLI 可不传 CLOUDBASE_CLI
CLI="${CLOUDBASE_CLI:-/c/Users/qinzh/.workbuddy/binaries/node/workspace/node_modules/.bin/cloudbase}"
ENV_ID="${CLOUDBASE_ENV:?请在环境变量 CLOUDBASE_ENV 中填入你的 CloudBase 环境ID}"

cd "$ROOT"

echo "==> 环境: $ENV_ID"
echo "==> CLI:  $CLI"

echo "==> [1/3] 部署 api 云函数"
"$CLI" fn deploy api -e "$ENV_ID" --force --dir "$ROOT/cloudfunctions/api"

echo "==> [2/3] 部署 migrateMock 云函数"
"$CLI" fn deploy migrateMock -e "$ENV_ID" --force --dir "$ROOT/cloudfunctions/migrateMock"

echo "==> [3/3] 触发 migrateMock 引导演示数据(密码已哈希; 仅首次)"
"$CLI" fn invoke migrateMock -e "$ENV_ID"

echo ""
echo "==> 部署完成。"
echo "    请确认 CloudBase 控制台已开启「自定义登录」并上传私钥文件(见手册 §3.2)。"
echo "    然后在前端 cloud.js 中将 DEV_USE_MOCK 改为 false 并填入 CLOUDBASE_ENV，重新构建上线。"
