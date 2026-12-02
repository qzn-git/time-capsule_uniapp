// ============================================================
// alipay.js — 支付宝「AI 网页应用收款」封装（alipay.trade.page.pay）
//
// 配置来源（按优先级）：
//  1) 生产环境：环境变量 ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY / ALIPAY_GATEWAY
//  2) 沙箱环境：项目根目录 .alipay-sandbox.json（由支付宝 AI 付 Skill 快速沙箱生成）
//
// 密钥格式：私钥同时支持 PKCS#1（RSA PRIVATE KEY）与 PKCS#8（PRIVATE KEY）。
// 支付宝官方密钥工具默认生成 PKCS#8，Nov 2026 实测注入 PKCS#8 时若仍按 PKCS#1
// 包 PEM 头，alipay-sdk 的 formatKey() 无法剥头，会报 ERR_OSSL_UNSUPPORTED /
// "DECODER routines::unsupported"。故由 detectPrivateKeyType() 自动识别，
// 并把 keyType 传给 SDK（SDK 构造函数 104 行按 keyType 决定 PEM 头）。
// 支付宝公钥统一按 SPKI(PUBLIC KEY) 包裹。
// ============================================================

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { AlipaySdk } = require('alipay-sdk')

// 判定裸 base64 / PEM 私钥是 PKCS#8 还是 PKCS#1。
// PKCS#8 的 DER 前 40 字节内含 rsaEncryption OID 06 09 2a 86 48 86 f7 0d 01 01 01；
// PKCS#1 (RSAPrivateKey) 直接以 INTEGER 模数开头，不含该 OID。
function detectPrivateKeyType(raw) {
  if (!raw) return 'PKCS1'
  const s = String(raw).trim()
  if (s.includes('BEGIN PRIVATE KEY') && !s.includes('BEGIN RSA PRIVATE KEY')) return 'PKCS8'
  if (s.includes('BEGIN RSA PRIVATE KEY')) return 'PKCS1'
  try {
    const der = Buffer.from(s.replace(/\s+/g, ''), 'base64')
    const oid = Buffer.from('06092a864886f70d010101', 'hex')
    const i = der.indexOf(oid)
    if (i >= 0 && i < 40) return 'PKCS8'
  } catch (e) { /* 交由后续 SDK 报错 */ }
  return 'PKCS1'
}

// 把裸 base64 密钥包裹成 PEM（SDK 需要带 BEGIN/END 头）
function normalizeKey(raw, type) {
  if (!raw) return raw
  const trimmed = String(raw).trim()
  if (trimmed.includes('BEGIN')) return trimmed // 已带 PEM 头
  const header = type === 'private'
    ? (detectPrivateKeyType(trimmed) === 'PKCS8' ? 'PRIVATE KEY' : 'RSA PRIVATE KEY')
    : 'PUBLIC KEY'
  const body = trimmed.match(/.{1,64}/g).join('\n')
  return `-----BEGIN ${header}-----\n${body}\n-----END ${header}-----`
}

function loadConfig() {
  // 1) 生产环境变量优先
  if (process.env.ALIPAY_APP_ID && process.env.ALIPAY_PRIVATE_KEY) {
    return {
      appId: process.env.ALIPAY_APP_ID,
      privateKey: normalizeKey(process.env.ALIPAY_PRIVATE_KEY, 'private'),
      alipayPublicKey: normalizeKey(process.env.ALIPAY_PUBLIC_KEY, 'public'),
      gateway: (process.env.ALIPAY_GATEWAY || 'https://openapi.alipay.com/gateway.do').trim(),
      // 通知验签后的业务归属校验基准（以运行时配置为准，不取通知参数自身的值）
      sellerId: (process.env.ALIPAY_SELLER_ID || '').trim(),
      sellerEmail: (process.env.ALIPAY_SELLER_EMAIL || '').trim(),
      sandbox: false
    }
  }
  // 2) 沙箱：向上两级到项目根找 .alipay-sandbox.json
  const candidates = [
    path.join(__dirname, '..', '..', '.alipay-sandbox.json'),
    path.join(__dirname, '..', '.alipay-sandbox.json'),
    path.join(process.cwd(), '.alipay-sandbox.json')
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        const d = JSON.parse(fs.readFileSync(p, 'utf8'))
        const app = d.appIds && d.appIds[0]
        if (app && app.appId) {
          const partner = (d.sandboxAccounts && d.sandboxAccounts.partner) || {}
          return {
            appId: app.appId,
            privateKey: normalizeKey(app.appPrivatePkcsKey || app.appPrivateKey, 'private'),
            alipayPublicKey: normalizeKey(app.alipayPublicKey || app.appPublicKey, 'public'),
            // 新版沙箱网关（旧 openapi.alipaydev.com 证书已于 2026-06 过期）
            gateway: 'https://openapi-sandbox.dl.alipaydev.com/gateway.do',
            sellerId: String(partner.userId || ''),
            sellerEmail: String(partner.email || ''),
            sandbox: true,
            sandboxAccounts: d.sandboxAccounts || null
          }
        }
      } catch (e) {
        console.error('[alipay] 读取沙箱配置失败:', e.message)
      }
    }
  }
  return null
}

let _sdk = null
let _cfg = null

function getSdk() {
  if (_sdk) return _sdk
  _cfg = loadConfig()
  if (!_cfg) {
    const err = new Error('支付宝未配置：缺少 .alipay-sandbox.json 或生产环境变量(ALIPAY_APP_ID/ALIPAY_PRIVATE_KEY)')
    err.code = 'ALIPAY_NOT_CONFIGURED'
    throw err
  }
  // SDK 构造时会按 keyType 重新包 PEM 头；必须与私钥实际格式一致，
  // 否则 PKCS#8 私钥被包成 "RSA PRIVATE KEY" 后 createSign 直接失败。
  const keyType = detectPrivateKeyType(_cfg.privateKey) === 'PKCS8' ? 'PKCS8' : 'PKCS1'
  _sdk = new AlipaySdk({
    appId: _cfg.appId,
    privateKey: _cfg.privateKey,
    alipayPublicKey: _cfg.alipayPublicKey,
    gateway: _cfg.gateway,
    keyType,
    signType: 'RSA2',
    timeout: 15000
  })
  return _sdk
}

// 统一收单下单并支付页面接口：返回 HTML 表单字符串（前端渲染后自动提交跳转支付宝）。
// 沙箱/本地无公网 notifyUrl 时省略 notifyUrl（不传 undefined/空串）。
function createPagePay({ outTradeNo, totalAmount, subject, returnUrl, notifyUrl }) {
  const sdk = getSdk()
  const bizContent = {
    out_trade_no: String(outTradeNo),
    total_amount: String(totalAmount), // 元，两位小数
    subject: String(subject),
    product_code: 'FAST_INSTANT_TRADE_PAY'
  }
  const opts = { bizContent }
  if (returnUrl) opts.returnUrl = returnUrl
  if (notifyUrl) opts.notifyUrl = notifyUrl
  // pageExec 同步返回 HTML 表单字符串（不发起网络请求，仅本地签名生成表单）
  return sdk.pageExec('alipay.trade.page.pay', 'POST', opts)
}

// 异步通知验签：用支付宝公钥校验回调参数签名；返回 boolean。
// 契约要求使用 SDK 的 checkNotifySignV2（已核实 alipay-sdk@4.14.0 暴露该 API）。
function verifyNotify(params) {
  const sdk = getSdk()
  try {
    if (typeof sdk.checkNotifySignV2 === 'function') {
      return sdk.checkNotifySignV2(params) === true
    }
    return sdk.checkNotifySign(params) === true
  } catch (e) {
    console.error('[alipay] verifyNotify error:', e && e.message)
    return false
  }
}

// 交易查询（未收到异步通知 / 支付结果未知时的补偿查询）
function queryOrder({ outTradeNo, tradeNo } = {}) {
  const sdk = getSdk()
  const bizContent = {}
  if (tradeNo) bizContent.trade_no = String(tradeNo)
  else if (outTradeNo) bizContent.out_trade_no = String(outTradeNo)
  else throw new Error('outTradeNo 或 tradeNo 必填')
  return sdk.exec('alipay.trade.query', { bizContent })
}

// 退款：每次「新退款」使用新的 out_request_no；网络异常重试必须复用原 out_request_no。
function refundOrder({ outTradeNo, tradeNo, refundAmount, outRequestNo, refundReason }) {
  const sdk = getSdk()
  const bizContent = {
    refund_amount: String(refundAmount),
    out_request_no: String(outRequestNo)
  }
  if (tradeNo) bizContent.trade_no = String(tradeNo)
  else if (outTradeNo) bizContent.out_trade_no = String(outTradeNo)
  else throw new Error('outTradeNo 或 tradeNo 必填')
  if (refundReason) bizContent.refund_reason = String(refundReason)
  return sdk.exec('alipay.trade.refund', { bizContent })
}

// 退款查询：只有 refund_status=REFUND_SUCCESS 表示退款成功
function queryRefund({ outTradeNo, tradeNo, outRequestNo }) {
  const sdk = getSdk()
  const bizContent = { out_request_no: String(outRequestNo) }
  if (tradeNo) bizContent.trade_no = String(tradeNo)
  else if (outTradeNo) bizContent.out_trade_no = String(outTradeNo)
  return sdk.exec('alipay.trade.fastpay.refund.query', { bizContent })
}

// 关闭未付款交易
function closeOrder({ outTradeNo, tradeNo }) {
  const sdk = getSdk()
  const bizContent = {}
  if (tradeNo) bizContent.trade_no = String(tradeNo)
  else if (outTradeNo) bizContent.out_trade_no = String(outTradeNo)
  else throw new Error('outTradeNo 或 tradeNo 必填')
  return sdk.exec('alipay.trade.close', { bizContent })
}

function getConfig() {
  if (!_cfg) {
    try { _cfg = loadConfig() } catch (e) { /* ignore */ }
  }
  return _cfg
}

module.exports = {
  getSdk, createPagePay, verifyNotify,
  queryOrder, refundOrder, queryRefund, closeOrder,
  loadConfig, getConfig, normalizeKey, detectPrivateKeyType
}
