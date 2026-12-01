// ============================================================
// service.js — 时光信笺业务层（CloudBase api/index.js 的 Pages Functions 版）
//
// 迁移原则：38 个 action 的语义、返回结构、错误文案与原版保持一致，
// 仅替换运行时相关的基础设施：
//   db        -> _lib/db.js（D1 上的 document API 模拟层）
//   auth      -> _lib/auth.js（JWT + PBKDF2 + AES-GCM）
//   mailer    -> _lib/mail.js（Resend HTTP / SMTP over sockets）
//   alipay    -> _lib/alipay.js（WebCrypto RSA2）
//   process.env -> envGet()（Pages 的 secrets/vars 注入在 env 上）
//   TCB_UUID  -> JWT payload.sub（路由层解析后写入请求上下文）
// ============================================================

import { db, _, COL } from '../_lib/db.js'
import { envGet, getCurrentUser, setCurrentUser } from '../_lib/context.js'
import {
  hashPwd, verifyPwdDetail, encryptPassword, decryptPassword,
  sanitizeUser, genId, nowISO, signJwt, verifyJwt, randomCode
} from '../_lib/auth.js'
import * as mail from '../_lib/mail.js'
import * as alipay from '../_lib/alipay.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function siteOrigin(raw, fallback) {
  const s = String(raw || fallback || '').trim().replace(/\/+$/, '')
  if (!s) return ''
  return /^https?:\/\//i.test(s) ? s : 'https://' + s
}

function requireEmailFilled(u) {
  if (!u || !u.email || !EMAIL_RE.test(u.email)) {
    const err = new Error('请先在「我的-编辑资料」中补充邮箱后再写信/收信')
    err.code = 428
    throw err
  }
}

function docOf(res) {
  if (!res || !res.data) return null
  return Array.isArray(res.data) ? (res.data[0] || null) : res.data
}

function parseForm(str) {
  const out = {}
  if (!str || typeof str !== 'string') return out
  for (const pair of str.split('&')) {
    if (!pair) continue
    const i = pair.indexOf('=')
    if (i < 0) continue
    try {
      out[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '))
    } catch (e) { /* ignore malformed pair */ }
  }
  return out
}

// ---------- 身份 ----------

/** 从 JWT 解析用户并写入请求上下文（由路由层在 dispatch 前调用） */
export async function resolveUser(token) {
  if (!token) return null
  const payload = await verifyJwt(token)
  if (!payload || !payload.sub) return null
  const u = docOf(await db.collection(COL.users).doc(payload.sub).get())
  if (!u || u.status === 'disabled') return null
  setCurrentUser(u)
  return u
}

async function currentUser() {
  return getCurrentUser()
}

async function requireUser() {
  const u = await currentUser()
  if (!u) {
    const err = new Error('未登录或登录已过期')
    err.code = 401
    throw err
  }
  return u
}

async function requireAdmin() {
  const u = await requireUser()
  if (u.role !== 'super_admin' && u.role !== 'admin') {
    const err = new Error('无权限（需要管理员）')
    err.code = 403
    throw err
  }
  return u
}

async function issueTicket(u) {
  // CF 版没有 CloudBase ticket；JWT 本身就是登录凭证。
  // token 字段保留原语义（前端 storage 会用到），返回用户 id。
  return signJwt({ sub: u._id, acc: u.account || '', role: u.role || 'user' })
}

async function fetchAll(collection, where = {}) {
  const MAX = 100
  const all = []
  let skip = 0
  while (true) {
    const res = await db.collection(collection).where(where).skip(skip).limit(MAX).get()
    const list = (res && res.data) || []
    all.push(...list)
    if (list.length < MAX) break
    skip += MAX
    if (skip > 100000) break // 防御性上限
  }
  return all
}

function applyAutoDeliver(letter) {
  if (Array.isArray(letter)) return letter.map(applyAutoDeliver)
  if (!letter) return letter
  const l = { ...letter }
  if (l.status === 'sealed' && l.deliveryTime && new Date(l.deliveryTime).getTime() <= Date.now()) {
    l.status = 'delivered'
  }
  return l
}

async function resolveRecipientEmail(letter) {
  const r = letter && letter.recipient
  if (r && r.contactType === 'email' && r.contactValue && EMAIL_RE.test(r.contactValue)) {
    return r.contactValue
  }
  if (!r || r.type === 'self' || !r.contactType) {
    try {
      const u = docOf(await db.collection(COL.users).doc(letter.userId).get())
      if (u && u.email && EMAIL_RE.test(u.email)) return u.email
    } catch (e) { /* ignore */ }
  }
  return null
}

async function processDueLetters() {
  const now = nowISO()
  const res = await db.collection(COL.letters)
    .where({ status: 'sealed', deliveryTime: _.lte(now) })
    .limit(100)
    .get()
  const list = (res && res.data) || []
  let sent = 0, skipped = 0, failed = 0
  for (const l of list) {
    if (l.emailSent === true) { skipped++; continue }
    const email = await resolveRecipientEmail(l)
    if (!email) { skipped++; continue }
    if (!mail.mailConfigured()) { skipped++; continue }
    try {
      await mail.sendLetter(Object.assign({}, l, { _resolvedEmail: email }))
      await db.collection(COL.letters).doc(l._id).update({
        status: 'delivered', emailSent: true, emailSentAt: nowISO()
      })
      sent++
    } catch (e) {
      failed++
      console.warn('[processDueLetters] 发送失败', l._id, e && e.message)
    }
  }
  return { sent, skipped, failed, scanned: list.length }
}

// ---------- 用户与鉴权 ----------

async function register({ account, password, phone, email, nickName } = {}) {
  if (!account || !password) throw new Error('账号和密码必填')
  if (String(password).length < 6) throw new Error('密码至少 6 位')
  const exist = await db.collection(COL.users).where({ account }).get()
  if (exist && exist.data && exist.data.length) throw new Error('该账号已存在')
  const user = {
    _id: genId('user'),
    account,
    passwordHash: await hashPwd(password),
    passwordEnc: await encryptPassword(password),
    nickName: nickName || account,
    avatarUrl: '👤',
    phone: phone || '',
    email: email || '',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: nowISO(),
    lastLoginAt: nowISO(),
    lettersCount: 0,
    draftsCount: 0
  }
  await db.collection(COL.users).add(user)
  return { ticket: await issueTicket(user), token: user._id, user: sanitizeUser(user) }
}

async function login({ account, password } = {}) {
  const res = await db.collection(COL.users).where({ account }).get()
  const u = res && res.data && res.data[0]
  const check = u ? await verifyPwdDetail(password, u.passwordHash) : { ok: false }
  if (!u || !check.ok) throw new Error('账号或密码错误')
  if (u.status === 'disabled') throw new Error('账号已被禁用')
  await db.collection(COL.users).doc(u._id).update({ lastLoginAt: nowISO() })
  return { ticket: await issueTicket(u), token: u._id, user: sanitizeUser(u) }
}

async function sendSmsCode({ phone } = {}) {
  if (!phone || !/^1\d{10}$/.test(phone)) throw new Error('手机号格式不正确')
  const now = Date.now()
  const today = new Date().toISOString().slice(0, 10)
  const data = docOf(await db.collection(COL.smsCodes).doc(phone).get()) || {}
  if (data.sentAt && now - new Date(data.sentAt).getTime() < 60 * 1000) {
    throw new Error('验证码发送过于频繁，请 60 秒后再试')
  }
  if (data.date === today && (data.count || 0) >= 10) {
    throw new Error('今日发送次数过多，请明天再试')
  }
  const code = randomCode(6)
  await db.collection(COL.smsCodes).doc(phone).set({
    phone,
    code,
    expireAt: new Date(now + 5 * 60 * 1000).toISOString(),
    sentAt: new Date(now).toISOString(),
    date: today,
    count: data.date === today ? (data.count || 0) + 1 : 1
  })
  const result = { ok: true }
  // 原版 sendRealSms 是空壳，未接真实短信通道 → 继续回传 devCode 供联调
  if (!envGet('SMS_SECRET_ID') || !envGet('SMS_TEMPLATE_ID')) result.devCode = code
  return result
}

async function loginPhone({ phone, code } = {}) {
  if (!phone || !code) throw new Error('手机号和验证码必填')
  const data = docOf(await db.collection(COL.smsCodes).doc(phone).get())
  if (!data || new Date(data.expireAt).getTime() < Date.now()) throw new Error('验证码已过期，请重新获取')
  if (String(data.code) !== String(code)) throw new Error('验证码错误')
  await db.collection(COL.smsCodes).doc(phone).remove()

  let u = (await db.collection(COL.users).where({ phone }).get()).data?.[0]
  if (!u) {
    u = {
      _id: genId('user'),
      account: phone,
      passwordHash: '',
      nickName: phone,
      avatarUrl: '👤',
      phone,
      email: '',
      isAdmin: false,
      role: 'user',
      status: 'active',
      createdAt: nowISO(),
      lastLoginAt: nowISO(),
      lettersCount: 0,
      draftsCount: 0
    }
    await db.collection(COL.users).add(u)
  } else {
    await db.collection(COL.users).doc(u._id).update({ lastLoginAt: nowISO() })
  }
  return { ticket: await issueTicket(u), token: u._id, user: sanitizeUser(u) }
}

async function getProfile() {
  return { user: sanitizeUser(await requireUser()) }
}

async function updateProfile({ patch = {} } = {}) {
  const u = await requireUser()
  const set = {}
  for (const k of ['nickName', 'avatarUrl', 'phone', 'email']) {
    if (k in patch && patch[k] !== undefined) set[k] = patch[k]
  }
  if ('email' in set) {
    const email = String(set.email || '').trim()
    if (!email || !EMAIL_RE.test(email)) throw new Error('邮箱必填且格式需正确')
    set.email = email
  }
  await db.collection(COL.users).doc(u._id).update(set)
  return { user: sanitizeUser(docOf(await db.collection(COL.users).doc(u._id).get())) }
}

// CF 版以 JWT 为唯一身份源，此接口保留兼容前端调用（无需写 tcbUuid）
async function bindCurrentUser(payload = {}) {
  const u = await requireUser()
  return { ok: true, userId: u._id, mode: 'jwt' }
}

async function debugCtx() {
  return {
    v: 'cf-20261201',
    hasPwdKey: !!envGet('PASSWORD_AES_KEY'),
    hasResendKey: !!envGet('RESEND_API_KEY'),
    hasJwtSecret: !!envGet('JWT_SECRET'),
    user: getCurrentUser() ? { _id: getCurrentUser()._id, role: getCurrentUser().role } : null
  }
}

// ---------- 信笺 ----------

async function listAllLetters() {
  return { letters: (await fetchAll(COL.letters)).map(applyAutoDeliver) }
}

async function listMyLetters() {
  const u = await currentUser()
  if (!u) return { letters: [] }
  return { letters: (await fetchAll(COL.letters, { userId: u._id })).map(applyAutoDeliver) }
}

async function listFeatured() {
  return { letters: (await fetchAll(COL.letters, { isFeatured: true, isPublic: true })).map(applyAutoDeliver) }
}

async function listPublic() {
  return { letters: (await fetchAll(COL.letters, { isPublic: true })).map(applyAutoDeliver) }
}

async function createLetter({ letter = {} } = {}) {
  const u = await requireUser()
  requireEmailFilled(u)
  const newLetter = {
    _id: genId('letter'),
    userId: u._id,
    title: letter.title || '无标题',
    content: letter.content || '',
    recipient: letter.recipient || null,
    deliveryTime: letter.deliveryTime || null,
    status: 'sealed',
    createdAt: nowISO(),
    openedAt: null,
    emailSent: false,
    emailSentAt: null,
    templateId: letter.templateId || 'classic',
    isPublic: !!letter.isPublic,
    isFeatured: false,
    replies: []
  }
  await db.collection(COL.letters).add(newLetter)
  return { letter: newLetter }
}

async function updateLetter({ letterId, patch = {} } = {}) {
  const u = await requireUser()
  const l = docOf(await db.collection(COL.letters).doc(letterId).get())
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== u._id) throw new Error('无权修改他人信笺')
  const set = {}
  for (const k of ['title', 'content', 'recipient', 'deliveryTime', 'templateId', 'isPublic']) {
    if (k in patch && patch[k] !== undefined) set[k] = patch[k]
  }
  if (!Object.keys(set).length) return { letter: l }
  await db.collection(COL.letters).doc(letterId).update(set)
  return { letter: docOf(await db.collection(COL.letters).doc(letterId).get()) }
}

async function deleteLetter({ letterId } = {}) {
  const u = await requireUser()
  const l = docOf(await db.collection(COL.letters).doc(letterId).get())
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== u._id) throw new Error('无权删除他人信笺')
  await db.collection(COL.letters).doc(letterId).remove()
  return { ok: true }
}

async function openLetter({ letterId } = {}) {
  const u = await requireUser()
  requireEmailFilled(u)
  const l = docOf(await db.collection(COL.letters).doc(letterId).get())
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== u._id) throw new Error('无权开启他人信笺')
  await db.collection(COL.letters).doc(letterId).update({ openedAt: nowISO(), status: 'delivered' })
  return { letter: docOf(await db.collection(COL.letters).doc(letterId).get()) }
}

async function adminToggleFeatured({ letterId, featured } = {}) {
  await requireAdmin()
  const l = docOf(await db.collection(COL.letters).doc(letterId).get())
  if (!l) throw new Error('信笺不存在')
  const set = { isFeatured: !!featured }
  if (set.isFeatured) set.isPublic = true
  await db.collection(COL.letters).doc(letterId).update(set)
  return { letter: docOf(await db.collection(COL.letters).doc(letterId).get()) }
}

// ---------- 草稿 ----------

async function listDrafts() {
  const u = await currentUser()
  if (!u) return { drafts: [] }
  const drafts = await fetchAll(COL.drafts, { userId: u._id })
  drafts.sort((a, b) => new Date(b.savedAt || 0) - new Date(a.savedAt || 0))
  return { drafts }
}

async function saveDraft({ draft = {} } = {}) {
  const u = await requireUser()
  const draftId = draft._id
  if (draftId) {
    const existing = docOf(await db.collection(COL.drafts).doc(draftId).get())
    if (existing && existing.userId === u._id) {
      await db.collection(COL.drafts).doc(draftId).update({
        title: draft.title || '',
        content: draft.content || '',
        recipient: draft.recipient || null,
        templateId: draft.templateId || 'classic',
        isPublic: !!draft.isPublic,
        savedAt: nowISO()
      })
      return { draft: docOf(await db.collection(COL.drafts).doc(draftId).get()) }
    }
  }
  const newDraft = {
    _id: genId('draft'),
    userId: u._id,
    title: draft.title || '',
    content: draft.content || '',
    recipient: draft.recipient || null,
    templateId: draft.templateId || 'classic',
    isPublic: !!draft.isPublic,
    savedAt: nowISO()
  }
  await db.collection(COL.drafts).add(newDraft)
  return { draft: newDraft }
}

async function deleteDraft({ draftId } = {}) {
  const u = await requireUser()
  const d = docOf(await db.collection(COL.drafts).doc(draftId).get())
  if (!d) return { ok: true }
  if (d.userId !== u._id) throw new Error('无权删除他人草稿')
  await db.collection(COL.drafts).doc(draftId).remove()
  return { ok: true }
}

// ---------- 管理员 ----------

async function adminListUsers({ page = 1, pageSize = 20, keyword = '', status = '' } = {}) {
  await requireAdmin()
  let list = await fetchAll(COL.users, status ? { status } : {})
  if (keyword) {
    const kw = String(keyword).toLowerCase()
    list = list.filter(u =>
      (u.account && u.account.toLowerCase().includes(kw)) ||
      (u.nickName && u.nickName.toLowerCase().includes(kw)) ||
      (u.phone && u.phone.includes(kw))
    )
  }
  const total = list.length
  const size = Math.min(Math.max(parseInt(pageSize, 10) || 20, 1), 100)
  const start = (Math.max(parseInt(page, 10) || 1, 1) - 1) * size
  return { users: list.slice(start, start + size).map(sanitizeUser), total }
}

async function adminUpdateUser({ userId, patch = {} } = {}) {
  await requireAdmin()
  const u = docOf(await db.collection(COL.users).doc(userId).get())
  if (!u) throw new Error('用户不存在')
  const set = {}
  for (const k of ['nickName', 'phone', 'email', 'role', 'status', 'avatarUrl']) {
    if (k in patch && patch[k] !== undefined) set[k] = patch[k]
  }
  if ('email' in set) {
    const email = String(set.email || '').trim()
    if (!email || !EMAIL_RE.test(email)) throw new Error('邮箱必填且格式需正确')
    set.email = email
  }
  if ('role' in set) set.isAdmin = set.role === 'super_admin' || set.role === 'admin'
  if (patch && patch.password && String(patch.password).trim()) {
    const np = String(patch.password).trim()
    set.passwordHash = await hashPwd(np)
    set.passwordEnc = await encryptPassword(np)
  }
  await db.collection(COL.users).doc(userId).update(set)
  return { user: sanitizeUser(docOf(await db.collection(COL.users).doc(userId).get())) }
}

async function adminCreateUser({ user = {} } = {}) {
  await requireAdmin()
  if (!user.account) throw new Error('账号必填')
  const email = String(user.email || '').trim()
  if (!email || !EMAIL_RE.test(email)) throw new Error('邮箱必填且格式需正确')
  const exist = await db.collection(COL.users).where({ account: user.account }).get()
  if (exist && exist.data && exist.data.length) throw new Error('该账号已存在')
  const role = user.role || 'user'
  const newUser = {
    _id: genId('user'),
    account: user.account,
    passwordHash: user.password ? await hashPwd(user.password) : '',
    passwordEnc: user.password ? await encryptPassword(user.password) : '',
    nickName: user.nickName || user.account,
    avatarUrl: user.avatarUrl || '👤',
    phone: user.phone || '',
    email,
    isAdmin: role === 'super_admin' || role === 'admin',
    role,
    status: user.status || 'active',
    createdAt: nowISO(),
    lastLoginAt: null,
    lettersCount: 0,
    draftsCount: 0
  }
  await db.collection(COL.users).add(newUser)
  return { user: sanitizeUser(newUser) }
}

async function adminDeleteUser({ userId } = {}) {
  await requireAdmin()
  const u = docOf(await db.collection(COL.users).doc(userId).get())
  if (!u) throw new Error('用户不存在')
  if (u.role === 'super_admin') throw new Error('不能删除超级管理员')
  await db.collection(COL.users).doc(userId).remove()
  return { ok: true }
}

async function adminBatchStatus({ userIds = [], status } = {}) {
  await requireAdmin()
  if (!['active', 'disabled'].includes(status)) throw new Error('状态非法')
  const ids = Array.isArray(userIds) ? userIds : []
  if (!ids.length) return { count: 0 }
  const res = await db.collection(COL.users)
    .where({ _id: _.in(ids), role: _.neq('super_admin') })
    .update({ status })
  return { count: (res && res.stats && res.stats.updated) || 0 }
}

async function adminGetUserPassword({ userId } = {}) {
  await requireAdmin()
  const u = docOf(await db.collection(COL.users).doc(userId).get())
  if (!u) throw new Error('用户不存在')
  if (!u.passwordEnc) return { legacy: true }
  return { legacy: false, password: await decryptPassword(u.passwordEnc) }
}

async function adminResetAllPasswords({ newPassword = '123456' } = {}) {
  await requireAdmin()
  const pw = String(newPassword || '123456')
  if (pw.length < 6) throw new Error('新密码至少 6 位')
  const users = await fetchAll(COL.users)
  const hash = await hashPwd(pw)
  const enc = await encryptPassword(pw)
  let updated = 0, failed = 0
  for (const u of users) {
    try {
      await db.collection(COL.users).doc(u._id).update({ passwordHash: hash, passwordEnc: enc })
      updated++
    } catch (e) { failed++ }
  }
  return { updated, failed, total: users.length, newPassword: pw }
}

// ---------- 打赏 ----------

async function createTip({ amount, message, anonymous, letterId, platform } = {}) {
  const amt = Number(amount)
  if (!amt || isNaN(amt) || amt <= 0) throw new Error('打赏金额必须大于 0')
  if (amt > 100000) throw new Error('单笔打赏金额过大（上限 ¥100000）')
  const rounded = Math.round(amt * 100) / 100
  const u = await currentUser()
  const tip = {
    _id: genId('tip'),
    userId: u ? u._id : null,
    nickName: u ? (u.nickName || '匿名') : null,
    amount: rounded,
    message: String(message || '').slice(0, 200),
    anonymous: !!anonymous,
    letterId: letterId || null,
    platform: platform === 'alipay' ? 'alipay' : 'wechat',
    status: 'recorded',
    createdAt: nowISO()
  }
  await db.collection(COL.tips).add(tip)
  return { tip: { _id: tip._id, amount: tip.amount } }
}

async function getTipSummary() {
  const all = await fetchAll(COL.tips)
  const confirmed = all.filter(t => {
    const s = t.status || 'recorded'
    return s === 'recorded' || s === 'paid'
  })
  const totalAmount = confirmed.reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const recent = confirmed
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 20)
    .map(t => ({
      _id: t._id,
      amount: t.amount,
      message: t.message || '',
      nickName: t.anonymous ? '匿名' : (t.nickName || '匿名'),
      anonymous: t.anonymous,
      createdAt: t.createdAt
    }))
  return { totalAmount: Math.round(totalAmount * 100) / 100, totalCount: confirmed.length, recent }
}

async function listTips({ page = 1, pageSize = 20 } = {}) {
  await requireAdmin()
  const all = (await fetchAll(COL.tips))
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const size = Math.min(Math.max(parseInt(pageSize, 10) || 20, 1), 100)
  const start = (Math.max(parseInt(page, 10) || 1, 1) - 1) * size
  return {
    tips: all.slice(start, start + size).map(t => ({
      _id: t._id,
      userId: t.userId,
      nickName: t.anonymous ? '匿名' : (t.nickName || '匿名'),
      amount: t.amount,
      message: t.message || '',
      anonymous: t.anonymous,
      platform: t.platform,
      letterId: t.letterId,
      createdAt: t.createdAt
    })),
    total: all.length
  }
}

// ---------- 支付宝 ----------

async function createAlipayOrder({ amount, message, anonymous, letterId } = {}) {
  const amt = Number(amount)
  if (!amt || isNaN(amt) || amt <= 0) throw new Error('打赏金额必须大于 0')
  if (amt > 100000) throw new Error('单笔打赏金额过大（上限 ¥100000）')
  const rounded = Math.round(amt * 100) / 100
  const u = await currentUser()
  const outTradeNo = 'TIP' + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  await db.collection(COL.tips).add({
    _id: genId('tip'),
    userId: u ? u._id : null,
    nickName: u ? (u.nickName || '匿名') : null,
    amount: rounded,
    message: String(message || '').slice(0, 200),
    anonymous: !!anonymous,
    letterId: letterId || null,
    platform: 'alipay',
    outTradeNo,
    status: 'pending',
    createdAt: nowISO()
  })
  const site = siteOrigin(envGet('SITE_DOMAIN'), 'time-capsule-2xz.pages.dev')
  const ret = await alipay.createPagePay({
    outTradeNo,
    totalAmount: rounded.toFixed(2),
    subject: '时光信笺-打赏支持作者',
    returnUrl: envGet('ALIPAY_RETURN_URL') || site + '/static/pay-result.html',
    notifyUrl: envGet('ALIPAY_NOTIFY_URL') || undefined
  })
  return { outTradeNo, paymentHtml: ret.formHtml || ret.paymentHtml || '', amount: rounded }
}

async function alipayNotify(params = {}) {
  if (typeof params === 'string') params = parseForm(params)
  else if (params && typeof params.body === 'string') params = Object.assign({}, params, parseForm(params.body))
  const notify = Object.assign({}, params)
  delete notify.action
  delete notify.data

  const cfg = alipay.getConfig()
  if (cfg.appId && notify.app_id && String(notify.app_id) !== String(cfg.appId)) return 'fail'
  let verified = false
  try { verified = await alipay.verifyNotify(notify) } catch (e) { /* ignore */ }
  if (!verified) return 'fail'

  const outTradeNo = notify.out_trade_no
  const tradeStatus = notify.trade_status
  if (notify.out_biz_no || notify.gmt_refund || notify.refund_fee) return 'success'
  const isPaid = tradeStatus === 'TRADE_SUCCESS' || tradeStatus === 'TRADE_FINISHED'
  if (!isPaid || !outTradeNo) return 'success'

  try {
    const t = (await db.collection(COL.tips).where({ outTradeNo }).get()).data?.[0]
    if (!t) return 'success'
    if (Number(notify.total_amount).toFixed(2) !== Number(t.amount).toFixed(2)) return 'fail'
    const sellerId = envGet('ALIPAY_SELLER_ID')
    const sellerEmail = envGet('ALIPAY_SELLER_EMAIL')
    if (sellerId && notify.seller_id && String(notify.seller_id) !== sellerId) return 'fail'
    if (sellerEmail && notify.seller_email && String(notify.seller_email) !== sellerEmail) return 'fail'
    const notifyId = String(notify.notify_id || '')
    const seen = Array.isArray(t.notifyIds) ? t.notifyIds : []
    if ((notifyId && seen.indexOf(notifyId) !== -1) || t.status === 'paid') return 'success'
    await db.collection(COL.tips).doc(t._id).update({
      status: 'paid',
      paidAt: nowISO(),
      tradeNo: notify.trade_no || null,
      buyerId: notify.buyer_id || null,
      notifyIds: notifyId ? seen.concat([notifyId]).slice(-20) : seen
    })
  } catch (e) {
    console.error('[alipayNotify] update tip failed', e && e.message)
  }
  return 'success'
}

async function alipayReturn(params = {}) {
  const paid = params.trade_status === 'TRADE_SUCCESS' || params.trade_status === 'TRADE_FINISHED'
  const site = siteOrigin(envGet('SITE_DOMAIN'), '')
  const back = site ? `${site}/pages/mine/mine` : '/pages/mine/mine'
  const html = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>支付结果</title>'
    + '<style>body{font-family:system-ui,-apple-system,"PingFang SC",sans-serif;display:flex;align-items:center;'
    + 'justify-content:center;height:100vh;margin:0;background:#fbf7f0;color:#5a4a3a}'
    + '.c{text-align:center}.e{font-size:48px;margin-bottom:8px}.t{font-size:18px}</style></head><body>'
    + '<div class="c"><div class="e">' + (paid ? '✅' : '⏳') + '</div>'
    + '<div class="t">' + (paid ? '支付成功，感谢你的支持！' : '正在确认支付结果…') + '</div>'
    + '<p style="color:#8B7355;font-size:14px">即将返回时光信笺</p></div>'
    + '<script>setTimeout(function(){location.href=' + JSON.stringify(back) + '},1500);</script></body></html>'
  return { _rawHtml: html }
}

async function queryAlipayOrder({ outTradeNo } = {}) {
  if (!outTradeNo) throw new Error('outTradeNo 必填')
  let body
  try { body = await alipay.queryOrder({ outTradeNo }) } catch (e) {
    return { outTradeNo, status: 'unknown', tradeStatus: '', paid: false, message: e.message || '查询失败' }
  }
  const tradeStatus = body.tradeStatus || body.trade_status || ''
  const paid = tradeStatus === 'TRADE_SUCCESS' || tradeStatus === 'TRADE_FINISHED'
  let status = 'unknown'
  if (paid) status = 'paid'
  else if (tradeStatus === 'WAIT_BUYER_PAY') status = 'pending'
  else if (tradeStatus === 'TRADE_CLOSED') status = 'closed'
  if (paid) {
    try {
      const t = (await db.collection(COL.tips).where({ outTradeNo }).get()).data?.[0]
      if (t && t.status !== 'paid') {
        await db.collection(COL.tips).doc(t._id).update({
          status: 'paid', paidAt: nowISO(),
          tradeNo: body.tradeNo || body.trade_no || null, paidBy: 'query'
        })
      }
    } catch (e) { console.error('[queryAlipayOrder] sync failed', e && e.message) }
  }
  return {
    outTradeNo, status, tradeStatus, paid,
    amount: body.totalAmount || body.total_amount || null,
    tradeNo: body.tradeNo || body.trade_no || null
  }
}

async function refundAlipayOrder({ outTradeNo, refundAmount, outRequestNo, refundReason } = {}) {
  await requireAdmin()
  const amt = Number(refundAmount)
  if (!amt || amt <= 0) throw new Error('退款金额必须大于 0')
  const t = (await db.collection(COL.tips).where({ outTradeNo }).get()).data?.[0]
  if (!t || t.status !== 'paid') throw new Error('订单不存在或尚未支付')
  const refunds = Array.isArray(t.refunds) ? t.refunds : []
  const reqNo = String(outRequestNo || ('RF' + Date.now()))
  const existing = refunds.find(r => r.outRequestNo === reqNo)
  if (existing) return { outTradeNo, outRequestNo: reqNo, reused: true, ...existing }
  const already = refunds.reduce((s, r) => s + (Number(r.amount) || 0), 0)
  if (Math.round((already + amt) * 100) / 100 > Number(t.amount)) throw new Error('累计退款金额超过原订单实付金额')
  const body = await alipay.refundOrder({ outTradeNo, refundAmount: amt.toFixed(2), outRequestNo: reqNo, refundReason })
  const entry = {
    outRequestNo: reqNo,
    amount: amt,
    fundChange: body.fundChange || body.fund_change || null,
    code: body.code || null,
    createdAt: nowISO()
  }
  await db.collection(COL.tips).doc(t._id).update({ refunds: refunds.concat([entry]) })
  return { outTradeNo, outRequestNo: reqNo, fundChange: entry.fundChange, code: entry.code, needQuery: entry.fundChange !== 'Y' }
}

async function queryAlipayRefund({ outTradeNo, outRequestNo } = {}) {
  await requireAdmin()
  if (!outRequestNo) throw new Error('outRequestNo 必填')
  const body = await alipay.queryRefund({ outTradeNo, outRequestNo })
  const refundStatus = body.refundStatus || body.refund_status || ''
  return {
    outTradeNo, outRequestNo, refundStatus,
    success: refundStatus === 'REFUND_SUCCESS',
    amount: body.refundAmount || body.refund_amount || null
  }
}

async function closeAlipayOrder({ outTradeNo } = {}) {
  await requireAdmin()
  if (!outTradeNo) throw new Error('outTradeNo 必填')
  const body = await alipay.closeOrder({ outTradeNo })
  return { outTradeNo, code: body.code || null, msg: body.msg || body.subMsg || body.sub_msg || '' }
}

// ---------- 分发 ----------

export const handlers = {
  register, login, sendSmsCode, loginPhone, getProfile, updateProfile,
  listAllLetters, listMyLetters, listFeatured, listPublic,
  createLetter, updateLetter, deleteLetter, openLetter, adminToggleFeatured,
  listDrafts, saveDraft, deleteDraft,
  adminListUsers, adminUpdateUser, adminCreateUser, adminDeleteUser, adminBatchStatus,
  adminGetUserPassword, adminResetAllPasswords, bindCurrentUser,
  processDueLetters, debugCtx,
  createTip, getTipSummary, listTips,
  createAlipayOrder, alipayNotify, alipayReturn,
  queryAlipayOrder, refundAlipayOrder, queryAlipayRefund, closeAlipayOrder
}

export async function dispatch(action, body = {}) {
  const handler = handlers[action]
  if (!handler) return { ok: false, error: 'unknown action: ' + action }
  try {
    const data = await handler(body)
    if (action === 'alipayNotify') return typeof data === 'string' ? data : 'fail'
    if (action === 'alipayReturn' && data && data._rawHtml) return data._rawHtml
    return { ok: true, ...data }
  } catch (e) {
    if (action === 'alipayNotify') return 'fail'
    return { ok: false, error: e.message || String(e), code: e.code }
  }
}
