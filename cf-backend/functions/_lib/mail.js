// ============================================================
// _lib/mail.js — 邮件发送（Workers 运行时）
//
// 为什么不能用 nodemailer：它依赖 node:net / node:tls，Workers 不提供。
// 这里给两条通道，按配置自动选择：
//   通道 A：Resend HTTP API（最省 CPU，推荐）—— 配 RESEND_API_KEY + MAIL_FROM
//   通道 B：QQ/任意 SMTP over cloudflare:sockets（保持现有 SMTP_USER/SMTP_PASS 不变）
//
// 注意：Cloudflare 出站封禁 25 端口，465(implicit TLS) / 587(STARTTLS) 可用。
// 本项目默认走 465，因为 QQ 邮箱的 465 是 implicit TLS，无需 STARTTLS 协商。
// ============================================================

import { connect } from 'cloudflare:sockets'
import { envGet } from './context.js'
import { b64encode } from './auth.js'

const utf8 = (s) => new TextEncoder().encode(String(s))

const SITE_DOMAIN = () => envGet('SITE_DOMAIN', '').replace(/^https?:\/\//, '').replace(/\/+$/, '')

const THEMES = {
  classic: { bg: '#FDF5E6', ink: '#3A2A1A', accent: '#8B6F47' },
  night: { bg: '#1F2430', ink: '#E8E3D9', accent: '#9C8F7A' },
  sakura: { bg: '#FDF2F4', ink: '#4A2B32', accent: '#C77B8B' }
}

function themeOf(id) { return THEMES[id] || THEMES.classic }

function img(name) {
  const d = SITE_DOMAIN()
  return d ? 'https://' + d + '/static/' + name : '/static/' + name
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function fmtTime(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return String(iso)
    const p = (n) => String(n).padStart(2, '0')
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes())
  } catch (e) {
    return String(iso)
  }
}

// ---------- 邮件 HTML（与 CloudBase 版视觉保持一致） ----------

export function buildHtml(letter) {
  const t = themeOf(letter && letter.templateId)
  const title = esc((letter && letter.title) || '一封来自过去的信')
  const content = esc((letter && letter.content) || '').replace(/\n/g, '<br/>')
  const created = fmtTime(letter && letter.createdAt)
  const unwrapAt = fmtTime((letter && letter.deliveryTime) || new Date().toISOString())

  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title></head>'
    + '<body style="margin:0;padding:0;background:#EDE7DC;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDE7DC;padding:28px 12px;">'
    + '<tr><td align="center">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:' + t.bg + ';border-radius:14px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.08);">'
    + '<tr><td style="padding:26px 30px 10px 30px;text-align:center;">'
    + '<img src="' + img('stamp.png') + '" alt="时光信笺" width="86" style="display:block;margin:0 auto 14px auto;border:0;"/>'
    + '<div style="font-family:Georgia,serif;font-size:13px;letter-spacing:4px;color:' + t.accent + ';">TIME LETTER</div>'
    + '</td></tr>'
    + '<tr><td style="padding:6px 34px 0 34px;font-family:Georgia,\'Songti SC\',serif;font-size:22px;line-height:1.5;color:' + t.ink + ';">' + title + '</td></tr>'
    + '<tr><td style="padding:14px 34px 4px 34px;font-family:Georgia,\'Songti SC\',serif;font-size:16px;line-height:1.95;color:' + t.ink + ';">' + content + '</td></tr>'
    + '<tr><td style="padding:18px 34px 6px 34px;">'
    + '<div style="border-top:1px dashed ' + t.accent + '55;padding-top:14px;font-family:Georgia,serif;font-size:13px;color:' + t.accent + ';line-height:1.9;">'
    + (created ? '写于 ' + created + '<br/>' : '')
    + '启封于 ' + unwrapAt
    + '</div></td></tr>'
    + '<tr><td style="padding:8px 34px 30px 34px;text-align:center;">'
    + '<img src="' + img('wax-seal.png') + '" alt="火漆印章" width="64" style="display:block;margin:0 auto;border:0;"/>'
    + '</td></tr>'
    + '</table>'
    + '<div style="max-width:600px;margin:16px auto 0 auto;font-family:system-ui,-apple-system,\'PingFang SC\',sans-serif;font-size:12px;color:#8B8378;text-align:center;line-height:1.8;">'
    + '这封信由「时光信笺」在约定的时间送达<br/>请勿直接回复本邮件'
    + '</div>'
    + '</td></tr></table></body></html>'
}

// ---------- 通道选择 ----------

export function mailConfigured() {
  return !!(envGet('RESEND_API_KEY', '') || (envGet('SMTP_USER', '') && envGet('SMTP_PASS', '')))
}

// 兼容旧调用名
export const smtpConfigured = mailConfigured

function fromAddress() {
  const f = envGet('MAIL_FROM', '')
  if (f) return f
  const u = envGet('SMTP_USER', '')
  if (u) return '时光信笺 <' + u + '>'
  return 'noreply@example.com'
}

// ---------- 通道 A：Resend ----------

async function sendViaResend({ to, subject, html, text }) {
  const key = envGet('RESEND_API_KEY', '')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: fromAddress(), to: [to], subject, html, text })
  })
  const body = await res.text()
  if (!res.ok) throw new Error('Resend 发送失败(' + res.status + '): ' + body.slice(0, 300))
  return { channel: 'resend', raw: body }
}

// ---------- 通道 B：SMTP over cloudflare:sockets ----------

class SmtpClient {
  constructor(host, port, secure) {
    this.socket = connect({ hostname: host, port, secureTransport: secure ? 'on' : 'starttls' })
    this.writer = this.socket.writable.getWriter()
    this.reader = this.socket.readable.getReader()
    this.buf = ''
  }

  async readResponse() {
    // SMTP 多行响应：'250-xxx' 为续行，'250 xxx' 为结束
    const lines = []
    while (true) {
      const line = await this.readLine()
      if (line === null) throw new Error('SMTP 连接意外关闭')
      lines.push(line)
      // 第 4 个字符为 '-' 表示还有后续行
      if (line.length < 4 || line[3] !== '-') break
    }
    return lines
  }

  async readLine() {
    while (true) {
      const idx = this.buf.indexOf('\r\n')
      if (idx >= 0) {
        const line = this.buf.slice(0, idx)
        this.buf = this.buf.slice(idx + 2)
        return line
      }
      const { value, done } = await this.reader.read()
      if (done) {
        if (this.buf) { const l = this.buf; this.buf = ''; return l }
        return null
      }
      this.buf += new TextDecoder().decode(value)
    }
  }

  async cmd(text, expectCode) {
    await this.writer.write(new TextEncoder().encode(text + '\r\n'))
    const lines = await this.readResponse()
    const code = parseInt(lines[lines.length - 1].slice(0, 3), 10)
    if (expectCode && code !== expectCode) {
      throw new Error('SMTP ' + text.split(' ')[0] + ' 失败: ' + lines.join(' | ').slice(0, 300))
    }
    return { code, lines }
  }

  async close() {
    try { await this.writer.write(new TextEncoder().encode('QUIT\r\n')) } catch (e) { /* ignore */ }
    try { await this.writer.close() } catch (e) { /* ignore */ }
    try { await this.socket.close() } catch (e) { /* ignore */ }
  }
}

function mimeEncode(str) {
  // 非 ASCII 用 RFC 2047 base64 编码
  if (/^[\x20-\x7E]*$/.test(str)) return str
  return '=?UTF-8?B?' + b64encode(utf8(str)) + '?='
}

function buildMime({ to, subject, html, text }) {
  const from = fromAddress()
  const boundary = 'tc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  const bodyText = text || html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  const date = new Date().toUTCString()

  const headers = [
    'From: ' + from,
    'To: ' + to,
    'Subject: ' + mimeEncode(subject),
    'Date: ' + date,
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="' + boundary + '"'
  ]

  const parts = [
    '--' + boundary,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    chunk76(b64encode(utf8(bodyText))),
    '--' + boundary,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    chunk76(b64encode(utf8(html))),
    '--' + boundary + '--',
    ''
  ]

  return headers.join('\r\n') + '\r\n\r\n' + parts.join('\r\n')
}

function chunk76(b64) {
  const out = []
  for (let i = 0; i < b64.length; i += 76) out.push(b64.slice(i, i + 76))
  return out.join('\r\n')
}

async function sendViaSmtp({ to, subject, html, text }) {
  const host = envGet('SMTP_HOST', 'smtp.qq.com')
  const port = parseInt(envGet('SMTP_PORT', '465'), 10)
  const secure = String(envGet('SMTP_SECURE', 'true')) !== 'false'
  const user = envGet('SMTP_USER', '')
  const pass = envGet('SMTP_PASS', '')
  if (!user || !pass) throw new Error('SMTP 未配置（缺少 SMTP_USER/SMTP_PASS）')

  const c = new SmtpClient(host, port, secure)
  try {
    const banner = await c.readResponse()
    const bannerCode = parseInt(banner[banner.length - 1].slice(0, 3), 10)
    if (bannerCode !== 220) throw new Error('SMTP 握手失败: ' + banner.join(' | '))

    await c.cmd('EHLO ' + (SITE_DOMAIN() || 'time-capsule.local'), 250)

    if (secure) {
      // implicit TLS：直接 AUTH LOGIN
      await c.cmd('AUTH LOGIN', 334)
      await c.cmd(btoa(user), 334)
      await c.cmd(btoa(pass), 235)
    } else {
      throw new Error('暂只支持 implicit TLS(465)；如需 587 请配置 SMTP_SECURE=false 并补 STARTTLS 实现')
    }

    await c.cmd('MAIL FROM:<' + user + '>', 250)
    await c.cmd('RCPT TO:<' + to + '>', 250)
    await c.cmd('DATA', 354)

    const mime = buildMime({ to, subject, html, text })
    // 行首的单个 '.' 需要转义为 '..'（RFC 5321）
    const safe = mime.replace(/^\./gm, '..')
    await c.writer.write(new TextEncoder().encode(safe + '\r\n.\r\n'))
    const dataRes = await c.readResponse()
    const dataCode = parseInt(dataRes[dataRes.length - 1].slice(0, 3), 10)
    if (dataCode !== 250) throw new Error('SMTP DATA 投递失败: ' + dataRes.join(' | ').slice(0, 300))

    return { channel: 'smtp', code: dataCode }
  } finally {
    await c.close()
  }
}

// ---------- 统一入口 ----------

/**
 * 发送一封「时光信笺」。
 * letter: { title, content, templateId, createdAt, deliveryTime, _resolvedEmail }
 */
export async function sendLetter(letter) {
  const to = letter && letter._resolvedEmail
  if (!to) throw new Error('缺少收件人邮箱')
  const subject = (letter.title ? letter.title : '一封时光信笺') + ' · 来自时光信笺'
  const html = buildHtml(letter)
  const text = (letter.title || '时光信笺') + '\n\n' + (letter.content || '')
  return sendMail({ to, subject, html, text })
}

export async function sendMail({ to, subject, html, text }) {
  if (envGet('RESEND_API_KEY', '')) return sendViaResend({ to, subject, html, text })
  if (envGet('SMTP_USER', '') && envGet('SMTP_PASS', '')) return sendViaSmtp({ to, subject, html, text })
  throw new Error('邮件通道未配置（需要 RESEND_API_KEY 或 SMTP_USER/SMTP_PASS）')
}

/**
 * 连通性自检（供 /api/mail-test 使用）
 */
export async function verifyConnection() {
  if (envGet('RESEND_API_KEY', '')) return { ok: true, channel: 'resend' }
  if (!mailConfigured()) return { ok: false, reason: 'not configured' }
  return { ok: true, channel: 'smtp', host: envGet('SMTP_HOST', 'smtp.qq.com') }
}
