// ============================================================
// mockBackend.js — 本地 mock 后端（仅 DEV_USE_MOCK=true 时生效）
//
// 用内存数组模拟 CloudBase 文档库，种子数据来自 storage.js 的
// MOCK_USERS / MOCK_LETTERS。所有 store 在 mock 模式下都打到这，
// 因此「前端不连云端也能完整跑通业务逻辑」。
//
// 切真实后端后此文件不会被打包（cloud.js 仅在 mock 模式动态 import 它）。
// ============================================================

import { MOCK_USERS, MOCK_LETTERS } from './storage.js'

const clone = (v) => JSON.parse(JSON.stringify(v))

// ---- 内存状态 ----
// 种子用户的明文密码先哈希，保持与登录逻辑（hashPwd）一致；
// 真实模式下由云函数用 bcrypt 哈希并比对，这里仅模拟同等行为。
const state = {
  users: clone(MOCK_USERS).map(u => ({ ...u, password: hashPwd(u.password || '') })),
  letters: clone(MOCK_LETTERS),
  drafts: {}, // uid -> [draft]
  smsCodes: {}, // phone -> { code, expireAt }
  tips: [] // 打赏记录（公开，支持匿名）
}

// ---- 工具 ----
function genId(prefix) {
  return prefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000)
}
function genToken() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}
// 密码哈希占位：真实模式下云函数用 bcrypt/scrypt，这里仅避免明文字面量。
function hashPwd(pw) {
  return 'mockhash:' + pw
}
function sanitizeUser(u) {
  if (!u) return null
  const { password, ...rest } = u
  return rest
}
function nowISO() {
  return new Date().toISOString()
}
// 自动开封：sealed 且到达送达时间 -> delivered
function applyAutoDeliver(letter) {
  if (!letter) return letter
  const l = clone(letter)
  if (l.status === 'sealed' && l.deliveryTime && new Date(l.deliveryTime) <= new Date()) {
    l.status = 'delivered'
  }
  return l
}

function findUserByAccount(account) {
  return state.users.find(u => u.account === account)
}
function findUserByPhone(phone) {
  return state.users.find(u => u.phone === phone)
}
function findUserById(uid) {
  return state.users.find(u => u._id === uid)
}

// ============================================================
// 云函数处理入口
// ============================================================
export async function handleMock(name, data = {}) {
  switch (name) {
    // -------- 用户与鉴权 --------
    case 'register':
      return mockRegister(data)
    case 'login':
      return mockLogin(data)
    case 'sendSmsCode':
      return mockSendSmsCode(data)
    case 'loginPhone':
      return mockLoginPhone(data)
    case 'getProfile':
      return mockGetProfile(data)
    case 'updateProfile':
      return mockUpdateProfile(data)
    case 'adminListUsers':
      return mockAdminListUsers(data)
    case 'adminUpdateUser':
      return mockAdminUpdateUser(data)
    case 'adminCreateUser':
      return mockAdminCreateUser(data)
    case 'adminDeleteUser':
      return mockAdminDeleteUser(data)
    case 'adminBatchStatus':
      return mockAdminBatchStatus(data)

    // -------- 信笺 --------
    case 'listAllLetters':
      return mockListAllLetters(data)
    case 'listMyLetters':
      return mockListMyLetters(data)
    case 'listFeatured':
      return mockListFeatured(data)
    case 'listPublic':
      return mockListPublic(data)
    case 'createLetter':
      return mockCreateLetter(data)
    case 'updateLetter':
      return mockUpdateLetter(data)
    case 'deleteLetter':
      return mockDeleteLetter(data)
    case 'openLetter':
      return mockOpenLetter(data)
    case 'adminToggleFeatured':
      return mockAdminToggleFeatured(data)

    // -------- 草稿 --------
    case 'listDrafts':
      return mockListDrafts(data)
    case 'saveDraft':
      return mockSaveDraft(data)
    case 'deleteDraft':
      return mockDeleteDraft(data)

    // -------- 打赏 --------
    case 'createTip':
      return mockCreateTip(data)
    case 'getTipSummary':
      return mockGetTipSummary(data)
    case 'listTips':
      return mockListTips(data)

    // -------- 支付宝网页支付 --------
    case 'createAlipayOrder':
      return mockCreateAlipayOrder(data)
    case 'alipayNotify':
      return mockAlipayNotify(data)
    case 'alipayReturn':
      return mockAlipayReturn(data)
    case 'queryAlipayOrder':
      return mockQueryAlipayOrder(data)
    case 'refundAlipayOrder':
      return mockRefundAlipayOrder(data)
    case 'queryAlipayRefund':
      return mockQueryAlipayRefund(data)
    case 'closeAlipayOrder':
      return mockCloseAlipayOrder(data)

    default:
      throw new Error('mock: unknown function ' + name)
  }
}

// ============================================================
// 实现
// ============================================================
function mockRegister({ account, password, phone, email, nickName }) {
  if (!account || !password) throw new Error('账号和密码必填')
  if (findUserByAccount(account)) throw new Error('该账号已存在')
  const user = {
    _id: genId('user'),
    account,
    password: hashPwd(password),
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
  state.users.unshift(user)
  return { token: genToken(), user: sanitizeUser(user) }
}

function mockLogin({ account, password }) {
  const u = findUserByAccount(account)
  if (!u || u.password !== hashPwd(password)) throw new Error('账号或密码错误')
  if (u.status === 'disabled') throw new Error('账号已被禁用')
  u.lastLoginAt = nowISO()
  return { token: genToken(), user: sanitizeUser(u) }
}

function mockSendSmsCode({ phone }) {
  if (!phone) throw new Error('手机号必填')
  const code = String(Math.floor(100000 + Math.random() * 900000))
  state.smsCodes[phone] = { code, expireAt: Date.now() + 5 * 60 * 1000 }
  // mock 模式把验证码一并返回，便于演示/测试；真实模式绝不返回
  return { ok: true, devCode: code }
}

function mockLoginPhone({ phone, code }) {
  if (!phone || !code) throw new Error('手机号和验证码必填')
  const rec = state.smsCodes[phone]
  if (!rec || rec.expireAt < Date.now()) throw new Error('验证码已过期，请重新获取')
  if (rec.code !== String(code)) throw new Error('验证码错误')
  delete state.smsCodes[phone]
  let u = findUserByPhone(phone)
  if (!u) {
    u = {
      _id: genId('user'),
      account: phone,
      password: '',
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
    state.users.unshift(u)
  }
  u.lastLoginAt = nowISO()
  return { token: genToken(), user: sanitizeUser(u) }
}

function mockGetProfile({ uid }) {
  const u = findUserById(uid)
  if (!u) throw new Error('用户不存在')
  return { user: sanitizeUser(u) }
}

function mockUpdateProfile({ uid, patch = {} }) {
  const u = findUserById(uid)
  if (!u) throw new Error('用户不存在')
  const allowed = ['nickName', 'avatarUrl', 'phone', 'email']
  allowed.forEach(k => {
    if (k in patch && patch[k] !== undefined) u[k] = patch[k]
  })
  return { user: sanitizeUser(u) }
}

// -------- 信笺 --------
function mockListAllLetters() {
  const letters = state.letters.map(applyAutoDeliver)
  return { letters }
}

function mockListMyLetters({ uid }) {
  const letters = state.letters
    .filter(l => l.userId === uid)
    .map(applyAutoDeliver)
  return { letters }
}

function mockListFeatured() {
  const letters = state.letters
    .filter(l => l.isFeatured === true && l.isPublic === true)
    .map(applyAutoDeliver)
  return { letters }
}

function mockListPublic() {
  const letters = state.letters
    .filter(l => l.isPublic === true)
    .map(applyAutoDeliver)
  return { letters }
}

function mockCreateLetter({ uid, letter = {} }) {
  const newLetter = {
    _id: genId('letter'),
    userId: uid,
    title: letter.title || '无标题',
    content: letter.content || '',
    recipient: letter.recipient || null,
    deliveryTime: letter.deliveryTime || null,
    status: 'sealed',
    createdAt: nowISO(),
    openedAt: null,
    templateId: letter.templateId || 'classic',
    isPublic: !!letter.isPublic,
    isFeatured: false,
    replies: []
  }
  state.letters.unshift(newLetter)
  return { letter: newLetter }
}

function mockUpdateLetter({ uid, letterId, patch = {} }) {
  const l = state.letters.find(x => x._id === letterId)
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== uid) throw new Error('无权修改他人信笺')
  const allowed = ['title', 'content', 'recipient', 'deliveryTime', 'templateId', 'isPublic']
  allowed.forEach(k => {
    if (k in patch && patch[k] !== undefined) l[k] = patch[k]
  })
  return { letter: l }
}

function mockDeleteLetter({ uid, letterId }) {
  const idx = state.letters.findIndex(x => x._id === letterId)
  if (idx === -1) throw new Error('信笺不存在')
  if (state.letters[idx].userId !== uid) throw new Error('无权删除他人信笺')
  state.letters.splice(idx, 1)
  return { ok: true }
}

function mockOpenLetter({ uid, letterId }) {
  const l = state.letters.find(x => x._id === letterId)
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== uid) throw new Error('无权开启他人信笺')
  l.openedAt = nowISO()
  l.status = 'delivered'
  return { letter: l }
}

function mockAdminToggleFeatured({ letterId, featured }) {
  const l = state.letters.find(x => x._id === letterId)
  if (!l) throw new Error('信笺不存在')
  l.isFeatured = !!featured
  if (l.isFeatured) l.isPublic = true // 精选必公开
  return { letter: l }
}

// -------- 草稿 --------
function mockListDrafts({ uid }) {
  return { drafts: clone(state.drafts[uid] || []) }
}

function mockSaveDraft({ uid, draft = {} }) {
  if (!state.drafts[uid]) state.drafts[uid] = []
  if (draft._id && state.drafts[uid].some(d => d._id === draft._id)) {
    const idx = state.drafts[uid].findIndex(d => d._id === draft._id)
    state.drafts[uid][idx] = { ...state.drafts[uid][idx], ...draft, savedAt: nowISO() }
    return { draft: state.drafts[uid][idx] }
  }
  const newDraft = {
    _id: draft._id || genId('draft'),
    title: draft.title || '',
    content: draft.content || '',
    recipient: draft.recipient || null,
    templateId: draft.templateId || 'classic',
    isPublic: !!draft.isPublic,
    savedAt: nowISO()
  }
  state.drafts[uid].unshift(newDraft)
  return { draft: newDraft }
}

function mockDeleteDraft({ uid, draftId }) {
  if (!state.drafts[uid]) return { ok: true }
  state.drafts[uid] = state.drafts[uid].filter(d => d._id !== draftId)
  return { ok: true }
}

// -------- 管理员 --------
function mockAdminListUsers({ page = 1, pageSize = 20, keyword = '', status = '' } = {}) {
  let list = state.users.slice()
  if (keyword) {
    const kw = keyword.toLowerCase()
    list = list.filter(u =>
      (u.account && u.account.toLowerCase().includes(kw)) ||
      (u.nickName && u.nickName.toLowerCase().includes(kw)) ||
      (u.phone && u.phone.includes(kw))
    )
  }
  if (status) list = list.filter(u => u.status === status)
  const total = list.length
  const start = (page - 1) * pageSize
  const paged = list.slice(start, start + pageSize).map(sanitizeUser)
  return { users: paged, total }
}

function mockAdminUpdateUser({ userId, patch = {} }) {
  const u = findUserById(userId)
  if (!u) throw new Error('用户不存在')
  const allowed = ['nickName', 'phone', 'email', 'role', 'status']
  allowed.forEach(k => {
    if (k in patch && patch[k] !== undefined) u[k] = patch[k]
  })
  u.isAdmin = u.role === 'super_admin' || u.role === 'admin'
  return { user: sanitizeUser(u) }
}

function mockAdminCreateUser({ user = {} }) {
  if (!user.account) throw new Error('账号必填')
  if (findUserByAccount(user.account)) throw new Error('该账号已存在')
  const role = user.role || 'user'
  const newUser = {
    _id: genId('user'),
    account: user.account,
    password: user.password ? hashPwd(user.password) : '',
    nickName: user.nickName || user.account,
    avatarUrl: user.avatarUrl || '👤',
    phone: user.phone || '',
    email: user.email || '',
    isAdmin: role === 'super_admin' || role === 'admin',
    role,
    status: user.status || 'active',
    createdAt: nowISO(),
    lastLoginAt: null,
    lettersCount: 0,
    draftsCount: 0
  }
  state.users.unshift(newUser)
  return { user: sanitizeUser(newUser) }
}

function mockAdminDeleteUser({ userId }) {
  const u = findUserById(userId)
  if (!u) throw new Error('用户不存在')
  if (u.role === 'super_admin') throw new Error('不能删除超级管理员')
  state.users = state.users.filter(x => x._id !== userId)
  return { ok: true }
}

function mockAdminBatchStatus({ userIds = [], status }) {
  if (!['active', 'disabled'].includes(status)) throw new Error('状态非法')
  const idSet = new Set(userIds)
  let count = 0
  state.users.forEach(u => {
    if (idSet.has(u._id) && u.role !== 'super_admin') {
      u.status = status
      count++
    }
  })
  return { count }
}

// -------- 打赏 --------
function mockCreateTip({ amount, message, anonymous, letterId, platform, uid } = {}) {
  const amt = Number(amount)
  if (!amt || isNaN(amt) || amt <= 0) throw new Error('打赏金额必须大于 0')
  if (amt > 100000) throw new Error('单笔打赏金额过大（上限 ¥100000）')
  const rounded = Math.round(amt * 100) / 100
  const u = uid ? findUserById(uid) : null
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
  state.tips.unshift(tip)
  return { tip: { _id: tip._id, amount: tip.amount } }
}

function mockGetTipSummary() {
  const totalAmount = state.tips.reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const recent = state.tips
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
  return {
    totalAmount: Math.round(totalAmount * 100) / 100,
    totalCount: state.tips.length,
    recent
  }
}

function mockListTips({ page = 1, pageSize = 20 } = {}) {
  const all = state.tips
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const total = all.length
  const size = Math.min(Math.max(parseInt(pageSize, 10) || 20, 1), 100)
  const start = (Math.max(parseInt(page, 10) || 1, 1) - 1) * size
  const paged = all.slice(start, start + size).map(t => ({
    _id: t._id,
    userId: t.userId,
    nickName: t.anonymous ? '匿名' : (t.nickName || '匿名'),
    amount: t.amount,
    message: t.message || '',
    anonymous: t.anonymous,
    platform: t.platform,
    letterId: t.letterId,
    createdAt: t.createdAt
  }))
  return { tips: paged, total }
}

// -------- 支付宝网页支付（mock）--------
// paymentHtml 带 data-mock-pay 标记：前端检测到后不跳转真实收银台，改走本地模拟付款。
function mockCreateAlipayOrder({ amount, message, anonymous, letterId, uid } = {}) {
  const amt = Number(amount)
  if (!amt || isNaN(amt) || amt <= 0) throw new Error('打赏金额必须大于 0')
  if (amt > 100000) throw new Error('单笔打赏金额过大（上限 ¥100000）')
  const rounded = Math.round(amt * 100) / 100
  const u = uid ? findUserById(uid) : null
  const outTradeNo = 'TIP' + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  const tip = {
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
  }
  state.tips.unshift(tip)
  return {
    outTradeNo,
    paymentHtml: '<div data-mock-pay="1" data-out-trade-no="' + outTradeNo + '">mock sandbox cashier</div>',
    amount: rounded,
    mock: true
  }
}

function mockAlipayNotify({ outTradeNo, out_trade_no } = {}) {
  const no = outTradeNo || out_trade_no
  const t = state.tips.find(x => x.outTradeNo === no)
  if (!t) return 'fail'
  if (t.status !== 'paid') {
    t.status = 'paid'
    t.paidAt = nowISO()
  }
  return 'success'
}

function mockAlipayReturn() {
  // 同步回跳结果页由前端静态页 /static/pay-result.html 承担
  return { ok: true }
}

function mockQueryAlipayOrder({ outTradeNo } = {}) {
  const t = state.tips.find(x => x.outTradeNo === outTradeNo)
  if (!t) return { outTradeNo, status: 'unknown', tradeStatus: '', paid: false }
  const paid = t.status === 'paid'
  return {
    outTradeNo,
    status: paid ? 'paid' : 'pending',
    tradeStatus: paid ? 'TRADE_SUCCESS' : 'WAIT_BUYER_PAY',
    paid,
    amount: t.amount,
    tradeNo: t.tradeNo || null
  }
}

function mockRefundAlipayOrder({ outTradeNo, refundAmount, outRequestNo } = {}) {
  const t = state.tips.find(x => x.outTradeNo === outTradeNo)
  if (!t || t.status !== 'paid') throw new Error('订单不存在或尚未支付')
  return {
    outTradeNo,
    outRequestNo: String(outRequestNo || ('RF' + Date.now())),
    fundChange: 'Y',
    code: '10000',
    needQuery: false,
    mock: true
  }
}

function mockQueryAlipayRefund({ outTradeNo, outRequestNo } = {}) {
  return { outTradeNo, outRequestNo, refundStatus: 'REFUND_SUCCESS', success: true, amount: null, mock: true }
}

function mockCloseAlipayOrder({ outTradeNo } = {}) {
  const t = state.tips.find(x => x.outTradeNo === outTradeNo)
  if (t && t.status === 'pending') t.status = 'closed'
  return { outTradeNo, code: '10000', msg: '', mock: true }
}
