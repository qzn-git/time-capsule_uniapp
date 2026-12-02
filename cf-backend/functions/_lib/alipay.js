// ============================================================
// _lib/alipay.js — 支付宝开放平台（Workers 版，无 SDK 依赖）
//
// 原实现依赖 alipay-sdk，内部用 node:crypto 的 createSign/createVerify，
// Workers 运行时不可用。这里用 WebCrypto 的 RSASSA-PKCS1-v1_5 + SHA-256
// 重新实现 RSA2 签名/验签，协议细节与官方一致：
//   - 待签名串：所有非空业务/公共参数（仅剔除 sign，保留 sign_type）按 key 字典序拼 k=v&k=v
//     注意：alipay-sdk 官方 sign() 把 signType 放进 signParams 一起签名，
//     支付宝网关验签串也含 sign_type=RSA2；排除 sign_type 会验签失败。
//   - RSA2 = SHA256withRSA（PKCS#1 v1.5 填充）
//
// 环境变量：
//   ALIPAY_APP_ID        应用 APPID
//   ALIPAY_PRIVATE_KEY   应用私钥（PEM；PKCS#8 或 PKCS#1 均可）
//   ALIPAY_PUBLIC_KEY    支付宝公钥（PEM，BEGIN PUBLIC KEY）
//   SITE_DOMAIN          站点域名（拼 notify_url / return_url）
// ============================================================

import { envGet } from './context.js'
import { b64encode } from './auth.js'

const GATEWAY = 'https://openapi.alipay.com/gateway.do'
const utf8 = (s) => new TextEncoder().encode(String(s))
const dec = new TextDecoder()

// ---------- PEM / DER 处理 ----------

function pemToDer(pem) {
  const body = String(pem || '')
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\s+/g, '')
  if (!body) throw new Error('PEM 内容为空')
  // base64 -> Uint8Array
  const bin = atob(body)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function isPkcs1(pem) {
  return /BEGIN RSA PRIVATE KEY/.test(String(pem || ''))
}

// DER 编码一个 TLV
function derTlv(tag, content) {
  const len = content.length
  let lenBytes
  if (len < 0x80) lenBytes = new Uint8Array([len])
  else if (len < 0x100) lenBytes = new Uint8Array([0x81, len])
  else if (len < 0x10000) lenBytes = new Uint8Array([0x82, (len >> 8) & 0xff, len & 0xff])
  else lenBytes = new Uint8Array([0x83, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff])
  const out = new Uint8Array(1 + lenBytes.length + len)
  out[0] = tag
  out.set(lenBytes, 1)
  out.set(content, 1 + lenBytes.length)
  return out
}

function concatBytes(...arrs) {
  const total = arrs.reduce((n, a) => n + a.length, 0)
  const out = new Uint8Array(total)
  let off = 0
  for (const a of arrs) { out.set(a, off); off += a.length }
  return out
}

// PKCS#1 -> PKCS#8 包装（支付宝控制台常见导出格式是 PKCS#1）
function pkcs1ToPkcs8(pkcs1) {
  const version = new Uint8Array([0x02, 0x01, 0x00])
  const algId = new Uint8Array([
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00
  ])
  const octetString = derTlv(0x04, pkcs1)
  return derTlv(0x30, concatBytes(version, algId, octetString))
}

let _privKeyCache = null
let _pubKeyCache = null

async function importPrivateKey() {
  if (_privKeyCache) return _privKeyCache
  const pem = envGet('ALIPAY_PRIVATE_KEY', '')
  if (!pem) throw new Error('未配置 ALIPAY_PRIVATE_KEY')
  let der = pemToDer(pem)
  if (isPkcs1(pem)) der = pkcs1ToPkcs8(der)
  _privKeyCache = await crypto.subtle.importKey(
    'pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']
  )
  return _privKeyCache
}

async function importPublicKey() {
  if (_pubKeyCache) return _pubKeyCache
  const pem = envGet('ALIPAY_PUBLIC_KEY', '')
  if (!pem) throw new Error('未配置 ALIPAY_PUBLIC_KEY')
  const der = pemToDer(pem)
  _pubKeyCache = await crypto.subtle.importKey(
    'spki', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
  )
  return _pubKeyCache
}

// ---------- 签名 / 验签 ----------

// 生成支付宝待签名串：按 key 字典序拼 k=v&k=v，剔除 sign 与空值。
// 默认保留 sign_type（与 alipay-sdk 官方 sign() 一致，下单签名必须如此）；
// 验签时可传 excludeSignType=true 再试一次，兼容历史上自行删掉 sign_type 的回调。
function sortingString(params, excludeSignType = false) {
  return Object.keys(params)
    .filter(k => k !== 'sign' && !(excludeSignType && k === 'sign_type')
      && params[k] !== undefined && params[k] !== null && String(params[k]) !== '')
    .sort()
    .map(k => k + '=' + params[k])
    .join('&')
}

async function rsaSign(text) {
  const key = await importPrivateKey()
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, utf8(text)))
  return b64encode(sig)
}

export async function verifyNotify(params) {
  const sign = params.sign
  if (!sign) return false
  const content = sortingString(params)
  let sigBytes
  try {
    sigBytes = Uint8Array.from(atob(sign), c => c.charCodeAt(0))
  } catch (e) {
    return false
  }
  try {
    const key = await importPublicKey()
    // 与 alipay-sdk checkNotifySignV2 一致：先按含 sign_type 的串验，再按不含的验一次
    if (await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sigBytes, utf8(content))) return true
    const alt = sortingString(params, true)
    if (alt !== content) {
      return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sigBytes, utf8(alt))
    }
    return false
  } catch (e) {
    return false
  }
}

// ---------- 配置 ----------

export function getConfig() {
  return {
    appId: envGet('ALIPAY_APP_ID', ''),
    site: (envGet('SITE_DOMAIN', '') || '').replace(/^https?:\/\//, '').replace(/\/+$/, '')
  }
}

export function isConfigured() {
  const { appId } = getConfig()
  return !!appId && !!envGet('ALIPAY_PRIVATE_KEY', '') && !!envGet('ALIPAY_PUBLIC_KEY', '')
}

function timestamp() {
  const d = new Date(Date.now() + 8 * 3600 * 1000) // 支付宝要求北京时间
  const p = (n) => String(n).padStart(2, '0')
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' +
    p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds())
}

async function buildCommonParams(method, bizContent, extra = {}) {
  const { appId, site } = getConfig()
  const params = {
    app_id: appId,
    method,
    format: 'JSON',
    charset: 'utf-8',
    sign_type: 'RSA2',
    timestamp: timestamp(),
    version: '1.0',
    ...extra
  }
  if (site && !params.notify_url) params.notify_url = 'https://' + site + '/api/alipay/notify'
  if (site && !params.return_url) params.return_url = 'https://' + site + '/api/alipay/return'
  if (bizContent !== undefined) params.biz_content = JSON.stringify(bizContent)
  // 剔除空值再签名
  for (const k of Object.keys(params)) {
    if (params[k] === undefined || params[k] === null || String(params[k]) === '') delete params[k]
  }
  params.sign = await rsaSign(sortingString(params))
  return params
}

// ---------- 网页支付（PC） ----------

/**
 * 生成自动提交的支付表单 HTML。与原 alipay-sdk 的 pageExec 行为一致：
 * 前端把 HTML 插入容器后自动跳转收银台（新窗口打开）。
 */
export async function createPagePay({ outTradeNo, totalAmount, subject, returnUrl, notifyUrl }) {
  const biz = {
    out_trade_no: outTradeNo,
    total_amount: String(totalAmount),
    subject: subject || '时光信笺·支持作者',
    product_code: 'FAST_INSTANT_TRADE_PAY'
  }
  const extra = {}
  if (returnUrl) extra.return_url = returnUrl
  if (notifyUrl) extra.notify_url = notifyUrl
  const params = await buildCommonParams('alipay.trade.page.pay', biz, extra)

  // 对齐 alipay-sdk 官方 formatUrl()：公共参数（含 charset / sign_type / sign）
  // 放进 form action 的 URL query，只有 biz_content 留在 body 的 hidden input。
  // 支付宝网关靠 URL 里的 charset 决定按什么字符集解码参数值；若把 charset 也
  // 塞进 body，浏览器提交时网关读不到 → 默认按 GBK 解码 UTF-8 中文 → 验签失败，
  // 正是报错「请确认charset参数放在了URL查询字符串中」的成因。
  const URL_ARGS = [
    'app_id', 'method', 'format', 'charset',
    'sign_type', 'sign', 'timestamp', 'version',
    'notify_url', 'return_url', 'auth_token', 'app_auth_token',
    'app_cert_sn', 'alipay_root_cert_sn', 'ws_service_url'
  ]
  const action = new URL(GATEWAY)
  let inputs = ''
  for (const k of Object.keys(params)) {
    if (URL_ARGS.includes(k)) {
      // searchParams.set 自动做百分号编码，网关解码后拿到原值参与验签
      action.searchParams.set(k, String(params[k]))
    } else {
      inputs += '<input type="hidden" name="' + k + '" value="' + escapeAttr(params[k]) + '">'
    }
  }
  const html = '<form id="alipaysubmit" name="punchout_form" method="post" action="' + escapeAttr(action.toString()) + '" '
    + 'accept-charset="utf-8" style="display:none">'
    + inputs
    + '<input type="submit" value="立即支付" style="display:none">'
    + '</form>'
    + '<script>document.forms["punchout_form"].submit();</script>'

  return { formHtml: html, outTradeNo }
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// ---------- 服务端 OpenAPI 调用 ----------

async function callApi(method, bizContent) {
  const params = await buildCommonParams(method, bizContent)
  const body = Object.keys(params)
    .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
    .join('&')
  const res = await fetch(GATEWAY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body
  })
  const text = await res.text()
  if (!res.ok) throw new Error('支付宝接口 HTTP ' + res.status + ': ' + text.slice(0, 300))
  try {
    return JSON.parse(text)
  } catch (e) {
    throw new Error('支付宝接口返回非 JSON: ' + text.slice(0, 300))
  }
}

function pickResponse(json, method) {
  const key = method.replace(/\./g, '_') + '_response'
  return (json && json[key]) || json || {}
}

export async function queryOrder({ outTradeNo, tradeNo } = {}) {
  const biz = {}
  if (outTradeNo) biz.out_trade_no = outTradeNo
  if (tradeNo) biz.trade_no = tradeNo
  const json = await callApi('alipay.trade.query', biz)
  return pickResponse(json, 'alipay.trade.query')
}

export async function refundOrder({ outTradeNo, tradeNo, refundAmount, outRequestNo, refundReason }) {
  const biz = { out_request_no: outRequestNo || ('RF' + Date.now()) }
  if (outTradeNo) biz.out_trade_no = outTradeNo
  if (tradeNo) biz.trade_no = tradeNo
  if (refundAmount) biz.refund_amount = String(refundAmount)
  if (refundReason) biz.refund_reason = refundReason
  const json = await callApi('alipay.trade.refund', biz)
  return pickResponse(json, 'alipay.trade.refund')
}

export async function queryRefund({ outTradeNo, tradeNo, outRequestNo }) {
  const biz = { out_request_no: outRequestNo }
  if (outTradeNo) biz.out_trade_no = outTradeNo
  if (tradeNo) biz.trade_no = tradeNo
  const json = await callApi('alipay.trade.fastpay.refund.query', biz)
  return pickResponse(json, 'alipay.trade.fastpay.refund.query')
}

export async function closeOrder({ outTradeNo, tradeNo } = {}) {
  const biz = {}
  if (outTradeNo) biz.out_trade_no = outTradeNo
  if (tradeNo) biz.trade_no = tradeNo
  const json = await callApi('alipay.trade.close', biz)
  return pickResponse(json, 'alipay.trade.close')
}
