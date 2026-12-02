// ============================================================
// api/index.js — 时光信笺 统一云函数入口
//
// 部署为 CloudBase 云函数 `api`（一个函数按 action 分发，是前端 mockBackend 的
// 服务端孪生体）。前端 cloud.js 在真实模式下会把
//   callFunction(name, data)  ->  callFunction('api', { action: name, ...data })
// 因此 storage.js / 页面调用点完全不用改。
//
// 鉴权模型：
//  - 公开（无需登录）：register / login / sendSmsCode / loginPhone / listPublic / listFeatured
//  - 登录（cloud.getCloudbaseContext().TCB_UUID 必须存在）：其余读写
//  - 管理员（UID 对应 role==admin）：admin* 系列
// 服务端一律以 TCB_UUID 为准，客户端传入的 uid/role 不可信、被忽略。
// ============================================================

// 进程级兜底：外发邮件等网络调用若产生未捕获异常/拒绝（如 SCF 运行时网络出口
// 限制导致 socket 错误未被 Promise 捕获），不要让整个函数进程崩溃
// （CloudBase 会报 FUNCTIONS_EXECUTE_FAIL）。记录日志后吞掉，交由调用方逻辑处理。
process.on('uncaughtException', (e) => { console.error('[uncaughtException]', e && (e.stack || e.message || String(e))) })
process.on('unhandledRejection', (e) => { console.error('[unhandledRejection]', e && (e.stack || e.message || JSON.stringify(e))) })

const C = require('./common.js')
const { db, _, COL, currentUid, currentUser, requireUser, requireAdmin, hashPwd, verifyPwd, encryptPassword, decryptPassword, sanitizeUser, genId, nowISO, applyAutoDeliver, fetchAll, issueTicket, processDueLetters, debugCtx } = C

// ---------- 通用小工具 ----------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// SITE_DOMAIN 在 mailer.js 里按「裸域名」使用（'https://' + SITE_DOMAIN），
// 而支付回跳 / 结果页需要完整 origin。这里统一归一化：带协议则原样，裸域名则补 https://。
// 避免把环境变量改成带协议值后邮件图片拼出 https://https://... 的错误地址。
function siteOrigin(raw, fallback) {
  const s = String(raw || fallback || '').trim().replace(/\/+$/, '')
  if (!s) return ''
  return /^https?:\/\//i.test(s) ? s : 'https://' + s
}

// tips 集合是打赏功能新增的，全新环境/首次部署时云数据库里并不存在，
// 直接 add/get 会报 "Db or Table not exist"。这里做进程级幂等自动建表，
// 覆盖所有打赏/支付宝相关的读写 action（共 8 个、10 处集合访问）。
let _tipsReady = null
async function ensureTipsCollection() {
  if (_tipsReady) return _tipsReady
  _tipsReady = (async () => {
    try {
      if (typeof db.createCollection === 'function') await db.createCollection(COL.tips)
    } catch (e) {
      // 集合已存在属正常；其它情况记日志，后续真实读写会给出准确报错
      const m = String((e && (e.message || e.code)) || e)
      if (!/exist|already/i.test(m)) console.warn('[tips] ensureCollection:', m.slice(0, 200))
    }
    return true
  })()
  return _tipsReady
}
const TIPS_ACTIONS = new Set([
  'createTip', 'getTipSummary', 'listTips',
  'createAlipayOrder', 'alipayNotify', 'queryAlipayOrder',
  'refundAlipayOrder', 'queryAlipayRefund', 'closeAlipayOrder'
])

// 邮箱是首发信笺的重要凭证：写信/收信前必须已补充邮箱
function requireEmailFilled(u) {
  if (!u || !u.email || !EMAIL_RE.test(u.email)) {
    const err = new Error('请先在「我的-编辑资料」中补充邮箱后再写信/收信')
    err.code = 428 // Precondition Required
    throw err
  }
}

// doc(id).get() 在 node-sdk 返回 { data: [obj] }（数组），统一归一化为单文档
function docOf(res) {
  if (!res || !res.data) return null
  return Array.isArray(res.data) ? (res.data[0] || null) : res.data
}

// 解析 urlencoded 表单串（支付宝异步通知为 form POST）
function parseForm(str) {
  const out = {}
  if (!str || typeof str !== 'string') return out
  try {
    const qs = require('querystring')
    return qs.parse(str)
  } catch (e) {
    str.split('&').forEach(pair => {
      const i = pair.indexOf('=')
      if (i < 0) return
      const k = decodeURIComponent(pair.slice(0, i))
      const v = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '))
      out[k] = v
    })
  }
  return out
}

// ---------- 用户与鉴权 ----------

async function register({ account, password, phone, email, nickName }) {
  if (!account || !password) throw new Error('账号和密码必填')
  if (String(password).length < 6) throw new Error('密码至少 6 位')
  const exist = await db.collection(COL.users).where({ account }).get()
  if (exist && exist.data && exist.data.length) throw new Error('该账号已存在')
  const user = {
    _id: genId('user'),
    account,
    passwordHash: hashPwd(password),
    passwordEnc: encryptPassword(password),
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
  const ticket = await issueTicket(user._id)
  return { ticket, token: user._id, user: sanitizeUser(user) }
}

async function login({ account, password }) {
  const res = await db.collection(COL.users).where({ account }).get()
  const u = res && res.data && res.data[0]
  if (!u || !verifyPwd(password, u.passwordHash)) throw new Error('账号或密码错误')
  if (u.status === 'disabled') throw new Error('账号已被禁用')
  await db.collection(COL.users).doc(u._id).update({ lastLoginAt: nowISO() })
  const ticket = await issueTicket(u._id)
  return { ticket, token: u._id, user: sanitizeUser(u) }
}

// 发短信验证码：生成+存储（5min 过期、60s 冷却、每日上限防刷）。
// 未配置腾讯云短信时返回 devCode 便于本地/演示联调；配置后走真实短信通道。
async function sendSmsCode({ phone }) {
  if (!phone || !/^1\d{10}$/.test(phone)) throw new Error('手机号格式不正确')
  const now = Date.now()
  const today = new Date().toISOString().slice(0, 10)
  const rec = await db.collection(COL.smsCodes).doc(phone).get()
  const data = (rec && rec.data) || {}
  if (data.sentAt && now - new Date(data.sentAt).getTime() < 60 * 1000) {
    throw new Error('验证码发送过于频繁，请 60 秒后再试')
  }
  if (data.date === today && (data.count || 0) >= 10) {
    throw new Error('今日发送次数过多，请明天再试')
  }
  const code = String(Math.floor(100000 + Math.random() * 900000))
  await db.collection(COL.smsCodes).doc(phone).set({
    phone,
    code,
    expireAt: new Date(now + 5 * 60 * 1000).toISOString(),
    sentAt: new Date(now).toISOString(),
    date: today,
    count: data.date === today ? (data.count || 0) + 1 : 1
  })
  const result = { ok: true }
  // 仅当配置了短信服务才真实下发；否则把验证码回传（开发期）
  if (process.env.SMS_SECRET_ID && process.env.SMS_TEMPLATE_ID) {
    await sendRealSms(phone, code)
  } else {
    result.devCode = code
  }
  return result
}

// 真实短信下发占位（需接入腾讯云短信 SDK + 模板）。未配置时不调用。
async function sendRealSms(phone, code) {
  // 示例（需自行补充 secretKey / sign / template）：
  // const tencentcloud = require('tencentcloud-sdk-nodejs-sms')
  // ... 调用 SendSms
  console.log('[sendSmsCode] SMS_SECRET_ID 已配置，应下发验证码至', phone, code)
  return true
}

async function loginPhone({ phone, code }) {
  if (!phone || !code) throw new Error('手机号和验证码必填')
  const rec = await db.collection(COL.smsCodes).doc(phone).get()
  const data = rec && rec.data
  if (!data || new Date(data.expireAt).getTime() < Date.now()) throw new Error('验证码已过期，请重新获取')
  if (String(data.code) !== String(code)) throw new Error('验证码错误')
  await db.collection(COL.smsCodes).doc(phone).remove()

  let u = await (async () => {
    const r = await db.collection(COL.users).where({ phone }).get()
    return r && r.data && r.data[0]
  })()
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
  const ticket = await issueTicket(u._id)
  return { ticket, token: u._id, user: sanitizeUser(u) }
}

async function getProfile() {
  const u = await requireUser()
  return { user: sanitizeUser(u) }
}

async function updateProfile({ patch = {} }) {
  const u = await requireUser()
  const allowed = ['nickName', 'avatarUrl', 'phone', 'email']
  const set = {}
  allowed.forEach(k => {
    if (k in patch && patch[k] !== undefined) set[k] = patch[k]
  })
  // 邮箱一旦提交必须非空且格式正确（邮箱是首发信笺凭证，不允许清空）
  if ('email' in set) {
    const email = String(set.email || '').trim()
    if (!email || !EMAIL_RE.test(email)) throw new Error('邮箱必填且格式需正确')
    set.email = email
  }
  await db.collection(COL.users).doc(u._id).update(set)
  const updated = await db.collection(COL.users).doc(u._id).get()
  // doc(id).get() 在云函数侧返回 { data: [obj] }（数组），必须用 docOf 归一化为单对象，
  // 否则 sanitizeUser 解构到数组上的字段全部为 undefined，前端 {...updated} 会丢失所有字段
  // （曾导致「保存个人信息后右上角下拉菜单变成「用户」」的 bug）
  return { user: sanitizeUser(docOf(updated)) }
}

// ---------- 信笺 ----------

async function listAllLetters() {
  const letters = (await fetchAll(COL.letters)).map(applyAutoDeliver)
  return { letters }
}

async function listMyLetters() {
  const u = await currentUser()
  if (!u) return { letters: [] }
  const letters = (await fetchAll(COL.letters, { userId: u._id })).map(applyAutoDeliver)
  return { letters }
}

async function listFeatured() {
  const letters = (await fetchAll(COL.letters, { isFeatured: true, isPublic: true })).map(applyAutoDeliver)
  return { letters }
}

async function listPublic() {
  const letters = (await fetchAll(COL.letters, { isPublic: true })).map(applyAutoDeliver)
  return { letters }
}

async function createLetter({ letter = {} }) {
  const u = await requireUser()
  requireEmailFilled(u) // 写信前必须已补充邮箱
  const UID = u._id
  const newLetter = {
    _id: genId('letter'),
    userId: UID,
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

async function updateLetter({ letterId, patch = {} }) {
  const u = await requireUser()
  const UID = u._id
  const res = await db.collection(COL.letters).doc(letterId).get()
  const l = docOf(res)
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== UID) throw new Error('无权修改他人信笺')
  const allowed = ['title', 'content', 'recipient', 'deliveryTime', 'templateId', 'isPublic']
  const set = {}
  allowed.forEach(k => {
    if (k in patch && patch[k] !== undefined) set[k] = patch[k]
  })
  if (!Object.keys(set).length) return { letter: l }
  await db.collection(COL.letters).doc(letterId).update(set)
  const updated = await db.collection(COL.letters).doc(letterId).get()
  return { letter: docOf(updated) }
}

async function deleteLetter({ letterId }) {
  const u = await requireUser()
  const UID = u._id
  const res = await db.collection(COL.letters).doc(letterId).get()
  const l = docOf(res)
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== UID) throw new Error('无权删除他人信笺')
  await db.collection(COL.letters).doc(letterId).remove()
  return { ok: true }
}

async function openLetter({ letterId }) {
  const u = await requireUser()
  requireEmailFilled(u) // 收信（开启信笺）前必须已补充邮箱
  const UID = u._id
  const res = await db.collection(COL.letters).doc(letterId).get()
  const l = docOf(res)
  if (!l) throw new Error('信笺不存在')
  if (l.userId !== UID) throw new Error('无权开启他人信笺')
  const set = { openedAt: nowISO(), status: 'delivered' }
  await db.collection(COL.letters).doc(letterId).update(set)
  const updated = await db.collection(COL.letters).doc(letterId).get()
  return { letter: docOf(updated) }
}

async function adminToggleFeatured({ letterId, featured }) {
  await requireAdmin()
  const res = await db.collection(COL.letters).doc(letterId).get()
  const l = docOf(res)
  if (!l) throw new Error('信笺不存在')
  const set = { isFeatured: !!featured }
  if (set.isFeatured) set.isPublic = true // 精选必公开
  await db.collection(COL.letters).doc(letterId).update(set)
  const updated = await db.collection(COL.letters).doc(letterId).get()
  return { letter: docOf(updated) }
}

// ---------- 草稿 ----------

async function listDrafts() {
  const u = await currentUser()
  if (!u) return { drafts: [] }
  const UID = u._id
  const drafts = await fetchAll(COL.drafts, { userId: UID })
  drafts.sort((a, b) => new Date(b.savedAt || 0) - new Date(a.savedAt || 0))
  return { drafts }
}

async function saveDraft({ draft = {} }) {
  const u = await requireUser()
  const UID = u._id
  const draftId = draft._id
  if (draftId) {
    const res = await db.collection(COL.drafts).doc(draftId).get()
    const existing = docOf(res)
    if (existing && existing.userId === UID) {
      const set = {
        title: draft.title || '',
        content: draft.content || '',
        recipient: draft.recipient || null,
        templateId: draft.templateId || 'classic',
        isPublic: !!draft.isPublic,
        savedAt: nowISO()
      }
      await db.collection(COL.drafts).doc(draftId).update(set)
      const updated = await db.collection(COL.drafts).doc(draftId).get()
      return { draft: docOf(updated) }
    }
  }
  const newDraft = {
    _id: genId('draft'),
    userId: UID,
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

async function deleteDraft({ draftId }) {
  const u = await requireUser()
  const UID = u._id
  const res = await db.collection(COL.drafts).doc(draftId).get()
  const d = docOf(res)
  if (!d) return { ok: true }
  if (d.userId !== UID) throw new Error('无权删除他人草稿')
  await db.collection(COL.drafts).doc(draftId).remove()
  return { ok: true }
}

// ---------- 管理员 ----------

// 登录成功后由前端调用：把「当前浏览器会话 uid（ctx.TCB_UUID）」写入 users.tcbUuid，
// 后续鉴权即可精准命中业务用户，绕开 TCB_UUID ≠ users._id 的错位。
async function bindCurrentUser(payload = {}) {
  return C.bindCurrentUser(payload)
}

async function adminListUsers({ page = 1, pageSize = 20, keyword = '', status = '' } = {}) {
  await requireAdmin()
  const where = {}
  if (status) where.status = status
  let list = await fetchAll(COL.users, where)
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
  const paged = list.slice(start, start + size).map(sanitizeUser)
  return { users: paged, total }
}

async function adminUpdateUser({ userId, patch = {} }) {
  await requireAdmin()
  const res = await db.collection(COL.users).doc(userId).get()
  const u = res && res.data ? (Array.isArray(res.data) ? res.data[0] : res.data) : null
  if (!u) throw new Error('用户不存在')
  const allowed = ['nickName', 'phone', 'email', 'role', 'status', 'avatarUrl']
  const set = {}
  allowed.forEach(k => {
    if (k in patch && patch[k] !== undefined) set[k] = patch[k]
  })
  // 邮箱是首发信笺凭证：管理端编辑用户时邮箱必填且格式正确
  if ('email' in set) {
    const email = String(set.email || '').trim()
    if (!email || !EMAIL_RE.test(email)) throw new Error('邮箱必填且格式需正确')
    set.email = email
  }
  if ('role' in set) set.isAdmin = set.role === 'super_admin' || set.role === 'admin'
  // 可选改密：仅当填写了新密码才重新哈希 + 重新加密，留空则保持原密码（前端编辑框默认留空）
  if (patch && patch.password && String(patch.password).trim()) {
    const np = String(patch.password).trim()
    set.passwordHash = hashPwd(np)
    set.passwordEnc = encryptPassword(np)
  }
  await db.collection(COL.users).doc(userId).update(set)
  const updated = await db.collection(COL.users).doc(userId).get()
  return { user: sanitizeUser(updated && updated.data ? (Array.isArray(updated.data) ? updated.data[0] : updated.data) : null) }
}

async function adminCreateUser({ user = {} }) {
  await requireAdmin()
  if (!user.account) throw new Error('账号必填')
  const email = String(user.email || '').trim()
  if (!email || !EMAIL_RE.test(email)) throw new Error('邮箱必填且格式需正确')
  user.email = email
  const exist = await db.collection(COL.users).where({ account: user.account }).get()
  if (exist && exist.data && exist.data.length) throw new Error('该账号已存在')
  const role = user.role || 'user'
  const newUser = {
    _id: genId('user'),
    account: user.account,
    passwordHash: user.password ? hashPwd(user.password) : '',
    passwordEnc: user.password ? encryptPassword(user.password) : '',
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
  await db.collection(COL.users).add(newUser)
  return { user: sanitizeUser(newUser) }
}

async function adminDeleteUser({ userId }) {
  await requireAdmin()
  const res = await db.collection(COL.users).doc(userId).get()
  const u = res && res.data ? (Array.isArray(res.data) ? res.data[0] : res.data) : null
  if (!u) throw new Error('用户不存在')
  if (u.role === 'super_admin') throw new Error('不能删除超级管理员')
  await db.collection(COL.users).doc(userId).remove()
  return { ok: true }
}

async function adminBatchStatus({ userIds = [], status }) {
  await requireAdmin()
  if (!['active', 'disabled'].includes(status)) throw new Error('状态非法')
  const ids = Array.isArray(userIds) ? userIds : []
  if (!ids.length) return { count: 0 }
  // 批量更新：排除 super_admin，且只更新属于当前筛选的文档
  const res = await db.collection(COL.users)
    .where({ _id: _.in(ids), role: _.neq('super_admin') })
    .update({ status })
  return { count: (res && res.stats && res.stats.updated) || 0 }
}

// 管理员查看用户真实密码（AES 解密；历史用户无 passwordEnc 则返回 legacy）
async function adminGetUserPassword({ userId }) {
  await requireAdmin()
  const res = await db.collection(COL.users).doc(userId).get()
  const u = res && res.data ? (Array.isArray(res.data) ? res.data[0] : res.data) : null
  if (!u) throw new Error('用户不存在')
  if (!u.passwordEnc) {
    return { legacy: true } // 历史密码只存了 bcrypt 哈希，无法还原明文
  }
  return { legacy: false, password: decryptPassword(u.passwordEnc) }
}

// 管理员批量将所有用户密码重置为统一口令（默认 123456）
// 安全约束：requireAdmin 兜底；bcrypt 哈希 + AES 密文双写，登录与查看逻辑均不受影响。
// 注意：管理员自身密码也会被一并重置（需求是「所有用户」）。
async function adminResetAllPasswords({ newPassword = '123456' } = {}) {
  await requireAdmin()
  const pw = String(newPassword || '123456')
  if (pw.length < 6) throw new Error('新密码至少 6 位')
  const users = await fetchAll(COL.users)
  const hash = hashPwd(pw)
  const enc = encryptPassword(pw)
  let updated = 0
  let failed = 0
  for (const u of users) {
    try {
      await db.collection(COL.users).doc(u._id).update({ passwordHash: hash, passwordEnc: enc })
      updated++
    } catch (e) {
      failed++
      console.warn('[adminResetAllPasswords] 更新失败', u._id, e && e.message)
    }
  }
  return { updated, failed, total: users.length, newPassword: pw }
}

// ---------- 打赏（支持自定义金额）----------
// 打赏为「支持作者」性质：允许匿名（无需登录），登录则记录用户与昵称。
// 没有真实支付网关，记录的是用户「已支付」的意愿（由前端在扫码后确认）。
// 后端 `tips` 集合在首次 add 时由 CloudBase 自动创建，无需手动建表。

async function createTip({ amount, message, anonymous, letterId, platform } = {}) {
  const amt = Number(amount)
  if (!amt || isNaN(amt) || amt <= 0) throw new Error('打赏金额必须大于 0')
  if (amt > 100000) throw new Error('单笔打赏金额过大（上限 ¥100000）')
  // 保留两位小数，避免浮点误差
  const rounded = Math.round(amt * 100) / 100
  const u = await currentUser() // 可能为空（匿名打赏）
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

// 公开聚合：累计金额、笔数、最近留言（供「感谢墙」展示）。
// 匿名打赏统一显示为「匿名」；空留言也展示（体现支持）。
// 口径：只统计已确认的打赏（recorded=手动/二维码记录，paid=支付宝已支付）。
// pending=已下单但未付款、closed=已关单，均不得计入感谢墙（否则用户放弃付款也会虚增金额）。
// 兼容历史无 status 字段的记录，按 recorded 处理。
async function getTipSummary() {
  const all = await fetchAll(COL.tips)
  const confirmed = all.filter(t => {
    const s = t.status || 'recorded'
    return s === 'recorded' || s === 'paid'
  })
  const totalAmount = confirmed.reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const totalCount = confirmed.length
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
  return {
    totalAmount: Math.round(totalAmount * 100) / 100,
    totalCount,
    recent
  }
}

// 管理员查看全部打赏明细
async function listTips({ page = 1, pageSize = 20 } = {}) {
  await requireAdmin()
  const all = (await fetchAll(COL.tips))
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

// ---------- 支付宝网页支付（AI 网页应用收款 / alipay.trade.page.pay）----------

// 生成支付宝下单：建一条 status=pending 的打赏记录，调用 alipay-sdk 生成跳转表单。
// 返回 paymentHtml（HTML 表单字符串），前端渲染后自动提交即可跳转支付宝收银台。
async function createAlipayOrder({ amount, message, anonymous, letterId } = {}) {
  const amt = Number(amount)
  if (!amt || isNaN(amt) || amt <= 0) throw new Error('打赏金额必须大于 0')
  if (amt > 100000) throw new Error('单笔打赏金额过大（上限 ¥100000）')
  const rounded = Math.round(amt * 100) / 100
  const u = await currentUser() // 可空（匿名打赏）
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
    status: 'pending', // pending → paid（异步通知确认后）
    createdAt: nowISO()
  }
  await db.collection(COL.tips).add(tip)
  const alipay = require('./alipay.js')
  const returnUrl = (process.env.ALIPAY_RETURN_URL || '').trim()
  const notifyUrl = (process.env.ALIPAY_NOTIFY_URL || '').trim()
  // 契约要求：用户未明确关闭同步回跳时默认传 return_url，且必须是项目真实 GET 路由。
  // /static/pay-result.html 是随前端一起部署的静态结果页（不依赖 SPA 路由）。
  const site = siteOrigin(process.env.SITE_DOMAIN, 'time-capsule-2xz.pages.dev')
  const defaultReturnUrl = site + '/static/pay-result.html'
  const paymentHtml = alipay.createPagePay({
    outTradeNo,
    totalAmount: rounded.toFixed(2),
    subject: '时光信笺-打赏支持作者',
    returnUrl: returnUrl || defaultReturnUrl,
    // 本地/沙箱无公网 notifyUrl 时省略该字段（契约：不要传 undefined/空串/占位 URL）
    notifyUrl: notifyUrl || undefined
  })
  return { outTradeNo, paymentHtml, amount: rounded }
}

// 支付宝异步通知：验签 → 业务归属校验 → 幂等标记本地订单已支付。
// 契约：验签失败返回纯文本 "fail"；处理完成返回 "success"（非 success 支付宝会重试）。
async function alipayNotify(params = {}) {
  // 兼容 HTTP 触发：Alipay 以 form POST 推送，body 可能是 urlencoded 字符串或包在 event.body
  if (typeof params === 'string') params = parseForm(params)
  else if (params && typeof params.body === 'string') params = Object.assign({}, params, parseForm(params.body))
  // 去掉分发用的 action / data，避免污染「完整原始参数 map」（验签前不得丢字段、改字段名或值）
  const notify = Object.assign({}, params)
  delete notify.action
  delete notify.data

  const alipay = require('./alipay.js')
  let cfg = null
  try { cfg = alipay.getConfig() } catch (e) { /* ignore */ }

  // 1) 按通知中的 app_id 选择运行时验签上下文（仅用于选配置，不代表信任通知内容）
  if (cfg && notify.app_id && String(notify.app_id) !== String(cfg.appId)) {
    console.warn('[alipayNotify] app_id 与运行时配置不匹配')
    return 'fail'
  }

  // 2) SDK 验签（checkNotifySignV2）
  let verified = false
  try { verified = alipay.verifyNotify(notify) } catch (e) {
    console.error('[alipayNotify] verify error', e && e.message)
  }
  if (!verified) {
    console.warn('[alipayNotify] 验签失败', { app_id: notify.app_id, out_trade_no: notify.out_trade_no })
    return 'fail'
  }

  const outTradeNo = notify.out_trade_no
  const tradeStatus = notify.trade_status
  // 3) 排除退款 / 关单 / 分账等非付款成功事件（已验签，返回 success 避免重复推送，但不记为已支付）
  if (notify.out_biz_no || notify.gmt_refund || notify.refund_fee) return 'success'
  const isPaidEvent = tradeStatus === 'TRADE_SUCCESS' || tradeStatus === 'TRADE_FINISHED'
  if (!isPaidEvent || !outTradeNo) return 'success' // WAIT_BUYER_PAY / TRADE_CLOSED 不认定付款成功

  try {
    const res = await db.collection(COL.tips).where({ outTradeNo }).get()
    const t = res && res.data && res.data[0]
    if (!t) {
      console.warn('[alipayNotify] 本地订单不存在', outTradeNo)
      return 'success'
    }
    // 4) 业务归属校验：金额以本地订单为准；app_id / seller_id / seller_email 以运行时配置为准
    if (Number(notify.total_amount).toFixed(2) !== Number(t.amount).toFixed(2)) {
      console.warn('[alipayNotify] 金额不匹配')
      return 'fail'
    }
    if (cfg) {
      if (notify.app_id && String(notify.app_id) !== String(cfg.appId)) return 'fail'
      if (cfg.sellerId && notify.seller_id && String(notify.seller_id) !== String(cfg.sellerId)) return 'fail'
      if (cfg.sellerEmail && notify.seller_email && String(notify.seller_email) !== String(cfg.sellerEmail)) return 'fail'
    }
    // 5) 幂等：notify_id 去重 + 持久化订单状态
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
    // 更新失败也返回 success 避免无限重试，后续用交易查询兜底
  }
  return 'success'
}

// 交易查询：未收到通知 / 支付结果未知时由前端主动补偿查询，业务状态显式映射。
async function queryAlipayOrder({ outTradeNo } = {}) {
  if (!outTradeNo) throw new Error('outTradeNo 必填')
  const alipay = require('./alipay.js')
  let body = {}
  try {
    const r = await alipay.queryOrder({ outTradeNo })
    body = typeof r === 'string' ? JSON.parse(r) : (r || {})
  } catch (e) {
    return { outTradeNo, status: 'unknown', tradeStatus: '', paid: false, message: e.message || '查询失败' }
  }
  const tradeStatus = body.tradeStatus || body.trade_status || ''
  const paid = tradeStatus === 'TRADE_SUCCESS' || tradeStatus === 'TRADE_FINISHED'
  let status = 'unknown'
  if (paid) status = 'paid'
  else if (tradeStatus === 'WAIT_BUYER_PAY') status = 'pending'
  else if (tradeStatus === 'TRADE_CLOSED') status = 'closed'
  // 查询确认已支付时同步本地订单（补偿异步通知缺失）
  if (paid) {
    try {
      const res = await db.collection(COL.tips).where({ outTradeNo }).get()
      const t = res && res.data && res.data[0]
      if (t && t.status !== 'paid') {
        await db.collection(COL.tips).doc(t._id).update({
          status: 'paid', paidAt: nowISO(),
          tradeNo: body.tradeNo || body.trade_no || null,
          paidBy: 'query'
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

// 退款（管理员）：累计退款不得超过原订单实付金额；每次新退款用新的 out_request_no。
async function refundAlipayOrder({ outTradeNo, refundAmount, outRequestNo, refundReason } = {}) {
  await requireAdmin()
  const amt = Number(refundAmount)
  if (!amt || amt <= 0) throw new Error('退款金额必须大于 0')
  const res = await db.collection(COL.tips).where({ outTradeNo }).get()
  const t = res && res.data && res.data[0]
  if (!t || t.status !== 'paid') throw new Error('订单不存在或尚未支付')
  const refunds = Array.isArray(t.refunds) ? t.refunds : []
  const reqNo = String(outRequestNo || ('RF' + Date.now()))
  // 同一 out_request_no 重试：直接复用原参数，防止重复退款
  const existing = refunds.find(r => r.outRequestNo === reqNo)
  if (existing) return { outTradeNo, outRequestNo: reqNo, reused: true, ...existing }
  const already = refunds.reduce((s, r) => s + (Number(r.amount) || 0), 0)
  if (Math.round((already + amt) * 100) / 100 > Number(t.amount)) throw new Error('累计退款金额超过原订单实付金额')
  const alipay = require('./alipay.js')
  const r = await alipay.refundOrder({ outTradeNo, refundAmount: amt.toFixed(2), outRequestNo: reqNo, refundReason })
  const body = typeof r === 'string' ? JSON.parse(r) : (r || {})
  const entry = {
    outRequestNo: reqNo,
    amount: amt,
    fundChange: body.fundChange || body.fund_change || null,
    code: body.code || null,
    createdAt: nowISO()
  }
  await db.collection(COL.tips).doc(t._id).update({ refunds: refunds.concat([entry]) })
  // 契约：fund_change=Y 才通常表示资金变化；N 或缺失时必须用同一 out_request_no 通过退款查询确认
  return { outTradeNo, outRequestNo: reqNo, fundChange: entry.fundChange, code: entry.code, needQuery: entry.fundChange !== 'Y' }
}

// 退款查询（管理员）：只有 refund_status=REFUND_SUCCESS 表示退款成功
async function queryAlipayRefund({ outTradeNo, outRequestNo } = {}) {
  await requireAdmin()
  if (!outRequestNo) throw new Error('outRequestNo 必填')
  const alipay = require('./alipay.js')
  const r = await alipay.queryRefund({ outTradeNo, outRequestNo })
  const body = typeof r === 'string' ? JSON.parse(r) : (r || {})
  const refundStatus = body.refundStatus || body.refund_status || ''
  return { outTradeNo, outRequestNo, refundStatus, success: refundStatus === 'REFUND_SUCCESS', amount: body.refundAmount || body.refund_amount || null }
}

// 关闭未付款交易（管理员）：仅由管理员显式调用，不主动自动关单
async function closeAlipayOrder({ outTradeNo } = {}) {
  await requireAdmin()
  if (!outTradeNo) throw new Error('outTradeNo 必填')
  const alipay = require('./alipay.js')
  const r = await alipay.closeOrder({ outTradeNo })
  const body = typeof r === 'string' ? JSON.parse(r) : (r || {})
  return { outTradeNo, code: body.code || null, msg: body.msg || body.subMsg || body.sub_msg || '' }
}

// 支付宝同步回跳（return_url）：仅作支付完成提示页，真正的支付结果以异步通知为准。
// 返回一段 HTML，前端/浏览器展示后自动跳回站点。
async function alipayReturn(params = {}) {
  const outTradeNo = params.out_trade_no || ''
  const paid = params.trade_status === 'TRADE_SUCCESS' || params.trade_status === 'TRADE_FINISHED'
  const site = siteOrigin(process.env.SITE_DOMAIN, '')
  const back = site ? `${site}/pages/mine/mine` : '/pages/mine/mine'
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>支付结果</title><style>body{font-family:system-ui,-apple-system,'PingFang SC',sans-serif;` +
    `display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#fbf7f0;color:#5a4a3a}` +
    `.c{text-align:center}.e{font-size:48px;margin-bottom:8px}.t{font-size:18px}</style></head>` +
    `<body><div class="c"><div class="e">${paid ? '✅' : '⏳'}</div>` +
    `<div class="t">${paid ? '支付成功，感谢你的支持！' : '正在确认支付结果…'}</div>` +
    `<p style="color:#8B7355;font-size:14px">即将返回时光信笺</p></div>` +
    `<script>setTimeout(function(){location.href=${JSON.stringify(back)}},1500);</script></body></html>`
  return { _rawHtml: html }
}

// ---------- 入口分发 ----------

const handlers = {
  register,
  login,
  sendSmsCode,
  loginPhone,
  getProfile,
  updateProfile,
  listAllLetters,
  listMyLetters,
  listFeatured,
  listPublic,
  createLetter,
  updateLetter,
  deleteLetter,
  openLetter,
  adminToggleFeatured,
  listDrafts,
  saveDraft,
  deleteDraft,
  adminListUsers,
  adminUpdateUser,
  adminCreateUser,
  adminDeleteUser,
  adminBatchStatus,
  adminGetUserPassword,
  adminResetAllPasswords,
  bindCurrentUser,
  processDueLetters,
  debugCtx,
  createTip,
  getTipSummary,
  listTips,
  createAlipayOrder,
  alipayNotify,
  alipayReturn,
  queryAlipayOrder,
  refundAlipayOrder,
  queryAlipayRefund,
  closeAlipayOrder
}

// 解出 dispatch 的入参：兼容 SCF HTTP 触发（event = { data: { ...body } }）与
// 直接 SDK callFunction（event = { ...body }）；前端 cloud.js 真实模式走 SDK 通道，
// 控制台「测试」按钮走 HTTP 触发。
function resolveBody(event) {
  if (event && typeof event.data === 'object' && event.data !== null && !Array.isArray(event.data) && event.action === undefined) {
    return event.data;
  }
  return event;
}

exports.main = async (event = {}, context = {}) => {
  // 定时触发器（SCF Timer）直接执行到期发信，不走 action 分发。
  // 兼容 CloudBase 多种 timer 事件形态：Type='Timer'/'timer'、triggerName、Time，
  // 以及「没有 action 且不是普通 callFunction（无 tcbContext/userInfo）」的触发型调用。
  const ev = event || {};
  // 支付宝 HTTP 异步通知是 form POST，通常不带 action；按特征字段识别，避免被误判为定时触发。
  const isAlipayPush = !!(ev.sign || ev.notify_id || (ev.trade_status && ev.out_trade_no));
  const isTimer = !isAlipayPush && !!(ev.Type === 'Timer' || ev.Type === 'timer' || ev.triggerName || ev.TriggerName || ev.Time ||
    (ev.action === undefined && !ev.tcbContext && !ev.userInfo));
  if (isTimer) {
    try {
      const r = await C.processDueLetters();
      return { ok: true, ...r };
    } catch (e) {
      return { ok: false, error: e.message || String(e) };
    }
  }
  const body = resolveBody(event) || {};
  const action = (isAlipayPush && !body.action) ? 'alipayNotify' : body.action;
  const handler = handlers[action];
  if (!handler) {
    return { ok: false, error: 'unknown action: ' + action };
  }
  try {
    if (TIPS_ACTIONS.has(action)) await ensureTipsCollection();
    const data = await handler(body);
    // 支付宝异步通知：必须返回纯文本 success / fail
    if (action === 'alipayNotify') {
      return typeof data === 'string' ? data : 'fail';
    }
    // 同步回跳：返回原始 HTML 页面
    if (action === 'alipayReturn' && data && data._rawHtml) {
      return data._rawHtml;
    }
    return { ok: true, ...data };
  } catch (e) {
    if (action === 'alipayNotify') return 'fail';
    return { ok: false, error: e.message || String(e), code: e.code };
  }
};
