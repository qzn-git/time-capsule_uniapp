// ============================================================
// _lib/context.js — 每请求上下文
//
// Pages Functions 的 env 是按请求注入的，而业务函数（从 CloudBase 迁移过来）都是
// 模块级函数、不带 env 参数。用 AsyncLocalStorage 把「当前请求的 d1/env/user」
// 挂到异步调用链上，既能保持业务函数签名不变，又不会在并发请求间串号
// （模块级全局变量在 Workers 单 isolate 内会被并发请求共用，不可用）。
// ============================================================

import { AsyncLocalStorage } from 'node:async_hooks'

export const als = new AsyncLocalStorage()

export function runWithCtx(ctx, fn) {
  return als.run(ctx, fn)
}

export function currentCtx() {
  return als.getStore() || {}
}

export function getD1() {
  const s = als.getStore()
  if (!s || !s.d1) throw new Error('D1 binding 缺失（检查 wrangler.toml 的 [[d1_databases]]）')
  return s.d1
}

export function getEnv() {
  return (als.getStore() || {}).env || {}
}

// 便捷读环境变量（secrets 与 vars 都在 env 上）
export function envGet(key, fallback = '') {
  const v = getEnv()[key]
  return v === undefined || v === null || v === '' ? fallback : v
}

// 当前登录用户（由鉴权中间件写入）：{ _id, account, role, ... } | null
export function getCurrentUser() {
  const s = als.getStore()
  return (s && s.user) || null
}

export function setCurrentUser(user) {
  const s = als.getStore()
  if (s) s.user = user
}
