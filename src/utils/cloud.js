// ============================================================
// cloud.js — CloudBase 接入封装（统一后端入口）
//
// 设计目标：
//  1. 页面 / store 只调本文件的 callFunction，不直接碰 SDK。
//  2. 通过 DEV_USE_MOCK 切换「本地 mock」与「真实云端」，
//     页面与 store 的代码完全不变 —— 这是迁移铁律之一。
//  3. 真实模式直接 import @cloudbase/js-sdk（已切真，不再需要 mock 分支）。
//
// 切真实后端时：把 DEV_USE_MOCK 改为 false，并填好 CLOUDBASE_ENV。
// ============================================================

// 顶层静态 import：确保 Vite 把 Web SDK 打进 H5 产物（浏览器无法解析裸模块名）。
import cloudbase from '@cloudbase/js-sdk'

// ===== 开关与配置 =====
// true  = 走本地 mockBackend（无需云端，页面不崩，便于开发/演示）
// false = 走真实后端
export const DEV_USE_MOCK = false

// 后端通道开关：
//   false = 腾讯云开发 CloudBase（当前线上，续费期内保持不动）
//   true  = Cloudflare Pages Functions（cf-backend/，数据迁移完成后改为 true 并重新构建部署）
// 页面 / store 全部只调本文件，所以切换不会影响任何业务代码。
export const USE_CF_BACKEND = false
const CF_TOKEN_KEY = 'tc_cf_jwt'
function cfToken() {
  try { return localStorage.getItem(CF_TOKEN_KEY) || '' } catch (e) { return '' }
}
export function clearCfToken() {
  try { localStorage.removeItem(CF_TOKEN_KEY) } catch (e) { /* ignore */ }
}

// 真实模式配置（DEV_USE_MOCK=false 时生效）
export const CLOUDBASE_ENV = 'cloudbase-0-d7ghzi8wb5fe7532e'
export const CLOUDBASE_REGION = 'ap-shanghai'

let _app = null
let _inited = false

// ===== 初始化 =====
export async function initCloud() {
  if (_inited) return _app
  if (DEV_USE_MOCK || USE_CF_BACKEND) {
    // CF 通道不需要 SDK 会话：身份靠 signInWithTicket 存的 JWT
    _inited = true
    return null
  }
  // 真实模式：顶层已静态 import cloudbase
  _app = cloudbase.init({
    env: CLOUDBASE_ENV,
    region: CLOUDBASE_REGION
  })
  // 确保有一个匿名会话：Web SDK 的 callFunction 需要登录态作为请求身份。
  // 否则清空 localStorage（会话缓存被清）后，首次 callFunction('login') 因无会话而失败，
  // 表现为「清缓存后登录失败」。显式匿名登录让登录流程不依赖 SDK 的懒加载兜底。
  // 若已存在会话（含缓存的自定义登录态）则跳过，避免覆盖。
  try {
    const state = await _app.auth().getLoginState()
    if (!state) {
      await _app.auth().signInAnonymously()
    }
  } catch (e) {
    // 匿名登录失败（未开启 / 安全域名未授权）不阻塞初始化；
    // 首个 callFunction 会抛错并由下方 catch 转成可操作提示。
    console.warn('[cloud] 匿名会话建立失败，首次请求可能失败：', e && e.message)
  }
  _inited = true
  return _app
}

// ===== 统一调用入口 =====
// name: 云函数「逻辑名」（如 'login'/'createLetter'）；data: 入参对象。
// 真实模式下统一转调 api 云函数（内部按 action 分发），因此 storage.js / 页面调用点零改动。
export async function callFunction(name, data = {}) {
  if (DEV_USE_MOCK) {
    // 动态加载，避免生产包引入 mock 代码
    const { handleMock } = await import('./mockBackend.js')
    return handleMock(name, data)
  }
  if (!_app) await initCloud()
  // ---- CF Pages Functions 通道 ----
  if (USE_CF_BACKEND) {
    const headers = { 'Content-Type': 'application/json' }
    const token = cfToken()
    if (token) headers.Authorization = 'Bearer ' + token
    let res
    try {
      res = await fetch('/api', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: name, ...data })
      })
    } catch (e) {
      throw new Error('连接后端失败：' + (e && e.message ? e.message : String(e)))
    }
    const text = await res.text()
    let result
    try { result = JSON.parse(text) } catch (e) { result = text }
    if (result && typeof result === 'object' && result.ok === false) {
      const err = new Error(result.error || '请求失败')
      if (result.code) err.code = result.code
      throw err
    }
    return result
  }
  // ---- CloudBase 通道（原逻辑不变）----
  let res
  try {
    res = await _app.callFunction({ name: 'api', data: { action: name, ...data } })
  } catch (e) {
    // SDK 层异常（非后端业务错误）：通常是「安全域名未授权」或网络问题。
    // 典型表现：清空 localStorage 后，SDK 重建匿名会话被 CloudBase 白名单拒绝，
    // 导致所有 callFunction 失败。这里把笼统报错转成可操作提示。
    const msg = (e && (e.message || String(e))) || ''
    if (/安全域名|当前域名|不在.*列表|origin|not allowed|unauthorized|匿名|anonymous|未开启|登录方式|loginType/i.test(msg)) {
      const err = new Error(
        '请求被 CloudBase 拒绝（Web SDK 无法建立登录会话）：\n' +
        '1) 当前站点域名未加入「安全域名」白名单；或\n' +
        '2) 环境未开启「匿名登录」。\n' +
        '请到 CloudBase 控制台 → 环境 → 登录授权：把本页面地址（' +
        (typeof location !== 'undefined' ? location.origin : '') +
        '）加入「安全域名」白名单，并确认「登录方式 → 匿名登录」已开启，然后刷新重试。'
      )
      err.code = 'SECURITY_DOMAIN'
      throw err
    }
    throw e
  }
  const result = res && res.result !== undefined ? res.result : res
  // api 统一返回 { ok, ... }；失败时抛错，与 mock 模式（handleMock 直接 throw）保持一致
  if (result && result.ok === false) {
    const err = new Error(result.error || '请求失败')
    if (result.code) err.code = result.code
    throw err
  }
  return result
}

// 用云函数签发的自定义登录票据换取前端登录态（Web SDK）。
// 之后所有 callFunction 都会自动携带该用户身份（getWXContext().UID）。
export async function signInWithTicket(ticket) {
  if (DEV_USE_MOCK) return
  if (USE_CF_BACKEND) {
    // CF 版：ticket 就是 JWT，存在本地并随每个请求以 Bearer 发送
    try { localStorage.setItem(CF_TOKEN_KEY, ticket) } catch (e) { /* ignore */ }
    return
  }
  if (!_app) await initCloud()
  await _app.auth().customAuthProvider().signInWithTicket(ticket)
}

// 登录成功后把「浏览器会话 uid」绑定到业务用户（写入 users.tcbUuid）。
// 解决 CloudBase 自定义登录后 ctx.TCB_UUID ≠ users._id 的错位问题。
export async function bindCurrentUser(payload) {
  if (DEV_USE_MOCK) return
  if (!_app) await initCloud()
  return callFunction('bindCurrentUser', payload)
}

// ===== 文件上传（云存储）=====
// cloudPath: 云端路径；filePath: 本地临时文件路径（uni 上传拿到）
export async function uploadFile(cloudPath, filePath) {
  if (DEV_USE_MOCK) {
    return { fileID: 'mock://' + cloudPath }
  }
  if (USE_CF_BACKEND) {
    // 原项目 uploadFile 定义后从未实际调用，CF 版暂不接 R2；如后续需要可接 R2 put。
    return { fileID: 'cf://' + cloudPath }
  }
  if (!_app) await initCloud()
  return _app.uploadFile({ cloudPath, filePath })
}

export function isMockMode() {
  return DEV_USE_MOCK
}

// ============================================================
// 调试工具：暴露 window.__tcDebug()，打印客户端 + 服务端身份
//
// 当前用户身份映射已多次踩坑（ctx.TCB_UUID 与 users._id 对不上）。
// 排查时在 Console 调一次 window.__tcDebug() 即可同时拿到：
//   - 客户端 auth.currentUser.uid（浏览器 Web SDK 看到的 UID）
//   - 服务端 ctx 字段（debugCtx handler 的输出）
//   - 一次 adminListUsers 真实请求的 error.code（确认 401/403/200）
//   - callFunction return JSON
//
// 用法：浏览器 Console → __tcDebug().then(r=>console.log(r))
// ============================================================
export async function __tcDebug() {
  if (USE_CF_BACKEND) {
    const out = { step: ['cf-backend'], client: {}, server: {} }
    out.client.hasJwt = !!cfToken()
    try { out.server.debugCtx = await callFunction('debugCtx') } catch (e) { out.server.err = String(e) }
    console.log('===== __tcDebug (CF) =====', JSON.stringify(out, null, 2))
    return out
  }
  const out = { step: [], client: {}, server: {} }
  // 统一抓错：尽量把各种形态的错误都留下来（Error / 字符串 / 普通对象）
  const capture = (e) => ({
    message: e?.message,
    code: e?.code,
    errCode: e?.errCode,
    errMsg: e?.errMsg,
    raw: String(e),
    json: (() => { try { return JSON.stringify(e, Object.getOwnPropertyNames(e || {})) } catch { return String(e) } })(),
    ctor: e?.constructor?.name,
    rawObj: e
  })
  // getLoginState() 在本机/某些 SDK 版本会返回 null 而非 Promise，包裹一层避免 .catch 崩，并记录失败原因
  const safeGetLoginState = async () => {
    try {
      const maybe = _app.auth().getLoginState()
      return await Promise.resolve(maybe).catch((err) => {
        out.client.loginStateErr = capture(err)
        return null
      })
    } catch (e) {
      out.client.loginStateErr = capture(e)
      return null
    }
  }
  try {
    if (!_app) {
      try {
        await initCloud()
      } catch (e) {
        out.client.initErr = capture(e)
      }
    }
    out.client.appReady = !!_app
    out.step.push('inited')
    const ls = await safeGetLoginState()
    out.client.hasLoginState = !!ls
    out.client.loginState = ls || null
    out.client.uid = (ls && ls.user && ls.user.uid) || null
    out.client.isAnonymous = !!(ls && ls.user && ls.user.isAnonymous)
  } catch (e) {
    out.step.push('clientErr:' + (e?.message || String(e)))
    out.client.clientErr = capture(e)
  }
  // 调服务端 debugCtx，看 ctx.TCB_UUID 长啥样
  try {
    const r1 = await _app.callFunction({ name: 'api', data: { action: 'debugCtx' } })
    out.server.debugCtx = r1 && r1.result !== undefined ? r1.result : r1
    out.step.push('debugCtx ok')
  } catch (e) {
    out.server.debugCtxErr = capture(e)
    out.step.push('debugCtx err')
  }
  // 再发一次 adminListUsers，看返回码
  try {
    const r2 = await _app.callFunction({ name: 'api', data: { action: 'adminListUsers', page: 1, pageSize: 5 } })
    out.server.adminListUsersResult = r2 && r2.result !== undefined ? r2.result : r2
    out.step.push('adminListUsers 200')
  } catch (e) {
    out.server.adminListUsersErr = capture(e)
    out.step.push('adminListUsers err code=' + (e?.code || 'n/a'))
  }
  console.log('===== __tcDebug output =====')
  console.log(JSON.stringify(out, null, 2))
  return out
}
