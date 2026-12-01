// ============================================================
// functions/api/[[path]].js — Pages Functions 统一入口
//
// 路由：
//   POST /api                     -> body { action, ...payload }
//   POST /api/alipay/notify       -> 支付宝异步通知（form POST，返回纯文本 success/fail）
//   GET  /api/alipay/return       -> 支付宝同步回跳（返回 HTML）
//   POST /api/cron/process-due    -> 外部 cron 触发到期发信（校验 x-cron-secret）
//
// 身份：Authorization: Bearer <jwt> 或 body.ticket（兼容前端 storage 存的 ticket）
// ============================================================

import { runWithCtx } from '../_lib/context.js'
import { dispatch, resolveUser, handlers } from './service.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cron-secret'
}

function json(data, status = 200, extra = {}) {
  return new Response(typeof data === 'string' ? data : JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': typeof data === 'string'
        ? 'text/plain; charset=utf-8'
        : 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS,
      ...extra
    }
  })
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }
  })
}

function bearerOf(request, body) {
  const h = request.headers.get('Authorization') || ''
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim()
  if (body && typeof body.ticket === 'string') return body.ticket
  return ''
}

async function readBody(request) {
  const contentType = request.headers.get('Content-Type') || ''
  const text = await request.text()
  if (!text) return {}
  if (/application\/json/i.test(contentType)) {
    try { return JSON.parse(text) } catch (e) { return {} }
  }
  if (/x-www-form-urlencoded/i.test(contentType)) {
    const out = {}
    for (const pair of text.split('&')) {
      if (!pair) continue
      const i = pair.indexOf('=')
      if (i < 0) continue
      try {
        out[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '))
      } catch (e) { /* ignore */ }
    }
    return out
  }
  // 兜底：尝试按 JSON 解析，否则原样字符串（alipayNotify 内部会 parseForm）
  try { return JSON.parse(text) } catch (e) { return text }
}

export async function onRequest(context) {
  const { request, env } = context
  // 不依赖 context.params.path（本地 pages dev 下可能为空），直接从 URL 解析
  const pathname = new URL(request.url).pathname
  const path = pathname.replace(/^\/api\/?/, '').replace(/^\/+|\/+$/g, '')
  const method = request.method.toUpperCase()

  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

  // D1 binding 必须存在
  if (!env.DB) return json({ ok: false, error: 'D1 binding 缺失（检查 wrangler.toml）' }, 500)

  try {
    // ---- 支付宝异步通知：无需登录，验签在业务层 ----
    if (path === 'alipay/notify') {
      const body = await readBody(request)
      const result = await runWithCtx({ d1: env.DB, env, user: null }, () => dispatch('alipayNotify', body))
      return json(result)
    }

    // ---- 支付宝同步回跳 ----
    if (path === 'alipay/return' && method === 'GET') {
      const url = new URL(request.url)
      const body = {}
      for (const [k, v] of url.searchParams.entries()) body[k] = v
      return runWithCtx({ d1: env.DB, env, user: null }, async () => {
        const r = await dispatch('alipayReturn', body)
        return typeof r === 'string' ? html(r) : json(r)
      })
    }

    // ---- 外部 cron：到期发信 ----
    if (path === 'cron/process-due') {
      const secret = env.CRON_SECRET || ''
      const provided = request.headers.get('x-cron-secret') || new URL(request.url).searchParams.get('secret') || ''
      if (!secret || provided !== secret) return json({ ok: false, error: 'cron secret 无效' }, 401)
      return runWithCtx({ d1: env.DB, env, user: null }, async () => {
        const r = await handlers.processDueLetters()
        return json({ ok: true, ...r })
      })
    }

    // ---- 统一 action 入口 ----
    if (method !== 'POST') return json({ ok: false, error: 'method not allowed' }, 405)
    const body = await readBody(request)
    const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
    const action = payload.action

    // 解析 JWT 必须在上下文内：校验要读 env.JWT_SECRET，查用户要读 env.DB
    // 解析失败不直接拒绝——公开 action 仍可访问，业务层 requireUser 会兜底返回 401
    const token = bearerOf(request, payload)
    const result = await runWithCtx({ d1: env.DB, env, user: null }, async () => {
      if (token) await resolveUser(token) // 内部会把 user 写入当前请求上下文
      return dispatch(action, payload)
    })
    return json(result)
  } catch (e) {
    console.error('[api] unhandled', e && (e.stack || e.message))
    return json({ ok: false, error: e.message || String(e) }, 500)
  }
}
