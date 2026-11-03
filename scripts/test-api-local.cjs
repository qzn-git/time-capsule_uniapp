// ============================================================
// test-api-local.cjs — 离线验证 api 云函数逻辑与安全
//
// 用内存版 @cloudbase/node-sdk 模拟 CloudBase 运行时，require 真实的
// cloudfunctions/api/index.js，走与线上完全一致的 main({action,...}) 分发，
// 验证：注册哈希、登录校验、禁用拒绝、手机号 upsert、归属校验、管理员鉴权。
// 无需真实 CloudBase 环境即可跑通最高风险的逻辑/安全部分。
// ============================================================
const Module = require('module')
const path = require('path')

// ---- 内存数据库 ----
const store = { users: [], letters: [], drafts: [], smsCodes: [] }

function matchDoc(d, cond) {
  return Object.entries(cond).every(([k, v]) => {
    if (v && typeof v === 'object') {
      if ('$in' in v) return v.$in.includes(d[k])
      if ('$ne' in v) return d[k] !== v.$ne
    }
    return d[k] === v
  })
}

function makeChain(name, cond, skipN, limitM) {
  const docs = () =>
    store[name].filter(d => matchDoc(d, cond)).slice(skipN, limitM == null ? undefined : skipN + limitM)
  const chain = {
    get: async () => ({ data: docs() }),
    skip: (n) => makeChain(name, cond, n, limitM),
    limit: (m) => makeChain(name, cond, skipN, m),
    async remove() {
      const before = store[name].length
      store[name] = store[name].filter(d => !matchDoc(d, cond))
      return { stats: { removed: before - store[name].length } }
    },
    async update({ data }) {
      const list = store[name].filter(d => matchDoc(d, cond))
      list.forEach(d => Object.assign(d, data))
      return { stats: { updated: list.length } }
    }
  }
  return chain
}

function makeCollection(name) {
  return {
    add(doc) {
      const _id = doc._id || 'auto_' + Math.random().toString(36).slice(2)
      const d = { ...doc, _id }
      store[name].push(d)
      return Promise.resolve({ _id })
    },
    doc(id) {
      return {
        get: async () => {
          const d = store[name].find(x => x._id === id)
          return { data: d || null }
        },
        set: async (data) => {
          const i = store[name].findIndex(x => x._id === id)
          if (i >= 0) store[name][i] = { ...store[name][i], ...data, _id: id }
          else store[name].push({ ...data, _id: id })
          return { _id: id }
        },
        update: async ({ data }) => {
          const d = store[name].find(x => x._id === id)
          if (d) Object.assign(d, data)
          return { stats: { updated: d ? 1 : 0 } }
        },
        remove: async () => {
          const i = store[name].findIndex(x => x._id === id)
          if (i >= 0) store[name].splice(i, 1)
          return { stats: { removed: i >= 0 ? 1 : 0 } }
        }
      }
    },
    where(cond) {
      return makeChain(name, cond, 0, undefined)
    }
  }
}

const db = {
  collection: (name) => makeCollection(name),
  command: {
    in: (arr) => ({ $in: arr }),
    neq: (v) => ({ $ne: v })
  }
}

// 当前调用者 UID（测试时切换）
const state = { currentUid: null }

// 适配 @cloudbase/node-sdk@3.x 的真实 API：
//   - cloud.SYMBOL_CURRENT_ENV (Symbol, 模拟 SCF 上下文)
//   - cloud.init({ env }) -> 返回 app 对象
//   - app.database() / app.auth().createTicket / app.auth().getUserInfo
//   - cloud.getCloudbaseContext() -> { TCB_UUID, ... } (同步，从 SCF env 取)
const SYMBOL_CURRENT_ENV = Symbol('SYMBOL_CURRENT_ENV')

const mockCloud = {
  SYMBOL_CURRENT_ENV,
  init() {
    return {
      database() { return db },
      auth() {
        return {
          createTicket: async (uid) => 'ticket:' + uid,
          getUserInfo: async () => ({ userInfo: { TCB_UUID: state.currentUid, TCB_ISANONYMOUS_USER: !state.currentUid } })
        }
      }
    }
  },
  getCloudbaseContext() {
    return { TCB_UUID: state.currentUid, TCB_ISANONYMOUS_USER: !state.currentUid }
  }
}

// 注入 mock 到 require 缓存（node-sdk 不在 workspace，需拦截）
const realResolve = Module._resolveFilename
Module._resolveFilename = function (request, ...args) {
  if (request === '@cloudbase/node-sdk') return 'mock-@cloudbase/node-sdk'
  return realResolve.call(this, request, ...args)
}
const fakeMod = new Module('mock-@cloudbase/node-sdk')
fakeMod.exports = mockCloud
require.cache['mock-@cloudbase/node-sdk'] = fakeMod

const apiPath = path.resolve(__dirname, '../cloudfunctions/api/index.js')
const api = require(apiPath)

// ---- 测试框架 ----
let pass = 0
let fail = 0
const failures = []
async function test(name, fn) {
  try {
    await fn()
    pass++
    console.log('  ✓ ' + name)
  } catch (e) {
    fail++
    failures.push(name + ' -> ' + (e && e.message))
    console.log('  ✗ ' + name + ' -> ' + (e && e.message))
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed')
}
function setUid(uid) { state.currentUid = uid }
async function call(action, data) {
  return api.main({ action, ...data })
}

// 预置：admin 账号（super_admin）
const ADMIN_UID = 'admin_uid'
store.users.push({
  _id: ADMIN_UID, account: 'admin', passwordHash: 'x', nickName: '管理员',
  role: 'super_admin', isAdmin: true, status: 'active', phone: '', email: '',
  createdAt: '', lastLoginAt: null, lettersCount: 0, draftsCount: 0
})
// 预置：被禁用用户
const DISABLED_UID = 'disabled_uid'
store.users.push({
  _id: DISABLED_UID, account: 'banned', passwordHash: 'x', nickName: 'banned',
  role: 'user', isAdmin: false, status: 'disabled', phone: '', email: '',
  createdAt: '', lastLoginAt: null, lettersCount: 0, draftsCount: 0
})

;(async () => {
  console.log('\n== 用户与鉴权 ==')
  await test('register 成功且密码已哈希（不返回明文）', async () => {
    setUid(null)
    const r = await call('register', { account: 'alice', password: 'secret123', nickName: 'Alice' })
    assert(r.ok, '应成功')
    assert(r.ticket && r.token, '应返回 ticket/token')
    assert(!r.user.passwordHash && !r.user.password, '不应返回密码')
    const u = store.users.find(x => x.account === 'alice')
    assert(u, '库中应存在')
    assert(u.passwordHash && u.passwordHash !== 'secret123', '密码应被哈希')
    assert(u.passwordHash.startsWith('$2'), '应为 bcrypt 哈希')
  })

  await test('register 重复账号被拒', async () => {
    const r = await call('register', { account: 'alice', password: 'whatever' })
    assert(!r.ok && /已存在/.test(r.error), '应报已存在')
  })

  await test('login 密码错误被拒', async () => {
    const r = await call('login', { account: 'alice', password: 'wrong' })
    assert(!r.ok, '应失败')
  })

  await test('login 正确密码成功并签发票据', async () => {
    const r = await call('login', { account: 'alice', password: 'secret123' })
    assert(r.ok && r.ticket, '应成功并返回 ticket')
  })

  await test('login 禁用账号被拒', async () => {
    setUid(null)
    // 先给禁用账号设个已知密码
    const du = store.users.find(x => x._id === DISABLED_UID)
    du.passwordHash = require('bcryptjs').hashSync('ban123', 10)
    const r = await call('login', { account: 'banned', password: 'ban123' })
    assert(!r.ok && /禁用/.test(r.error), '应报已禁用')
  })

  await test('sendSmsCode + loginPhone 一键注册/登录', async () => {
    setUid(null)
    const send = await call('sendSmsCode', { phone: '13800000001' })
    assert(send.ok && send.devCode, '应返回 devCode')
    const r = await call('loginPhone', { phone: '13800000001', code: send.devCode })
    assert(r.ok && r.user.phone === '13800000001', '应成功并含手机号')
  })

  await test('loginPhone 错误验证码被拒', async () => {
    const send = await call('sendSmsCode', { phone: '13800000002' })
    const r = await call('loginPhone', { phone: '13800000002', code: '000000' })
    assert(!r.ok, '应失败')
  })

  console.log('\n== 信笺归属 ==')
  const OWNER = 'owner_uid'
  store.users.push({ _id: OWNER, account: 'owner', passwordHash: 'x', nickName: 'O', role: 'user', isAdmin: false, status: 'active', phone: '', email: '', createdAt: '', lastLoginAt: null, lettersCount: 0, draftsCount: 0 })
  const OTHER = 'other_uid'
  store.users.push({ _id: OTHER, account: 'other', passwordHash: 'x', nickName: 'X', role: 'user', isAdmin: false, status: 'active', phone: '', email: '', createdAt: '', lastLoginAt: null, lettersCount: 0, draftsCount: 0 })

  await test('未登录创建信笺被拒', async () => {
    setUid(null)
    const r = await call('createLetter', { letter: { title: 't' } })
    assert(!r.ok && /登录/.test(r.error), '应要求登录')
  })

  let letterId
  await test('owner 创建信笺，userId 取自身（忽略客户端 uid）', async () => {
    setUid(OWNER)
    const r = await call('createLetter', { uid: 'hacker', letter: { title: '我的信', isPublic: true } })
    assert(r.ok && r.letter.userId === OWNER, 'userId 应为 OWNER 而非 hacker')
    letterId = r.letter._id
  })

  await test('owner 改自己信笺成功', async () => {
    setUid(OWNER)
    const r = await call('updateLetter', { letterId, patch: { title: '改后' } })
    assert(r.ok && r.letter.title === '改后', '应更新')
  })

  await test('他人改信笺被拒', async () => {
    setUid(OTHER)
    const r = await call('updateLetter', { letterId, patch: { title: 'hack' } })
    assert(!r.ok && /无权/.test(r.error), '应无权限')
  })

  await test('他人删信笺被拒', async () => {
    setUid(OTHER)
    const r = await call('deleteLetter', { letterId })
    assert(!r.ok && /无权/.test(r.error), '应无权限')
  })

  await test('owner 开封自己信笺成功（status->delivered）', async () => {
    setUid(OWNER)
    const r = await call('openLetter', { letterId })
    assert(r.ok && r.letter.status === 'delivered' && r.letter.openedAt, '应开封')
  })

  await test('owner 删自己信笺成功', async () => {
    setUid(OWNER)
    const r = await call('deleteLetter', { letterId })
    assert(r.ok, '应删除')
    assert(!store.letters.find(x => x._id === letterId), '库中应已删除')
  })

  console.log('\n== 管理员鉴权 ==')
  await test('非管理员设精选被拒', async () => {
    setUid(OWNER)
    store.letters.push({ _id: 'L1', userId: OWNER, title: 'x', status: 'sealed', isPublic: false, isFeatured: false, replies: [] })
    const r = await call('adminToggleFeatured', { letterId: 'L1', featured: true })
    assert(!r.ok && /权限/.test(r.error), '应无权限')
  })

  await test('管理员设精选成功且精选必公开', async () => {
    setUid(ADMIN_UID)
    const r = await call('adminToggleFeatured', { letterId: 'L1', featured: true })
    assert(r.ok && r.letter.isFeatured === true && r.letter.isPublic === true, '应精选并公开')
  })

  await test('普通用户调 adminListUsers 被拒', async () => {
    setUid(OWNER)
    const r = await call('adminListUsers', {})
    assert(!r.ok && /权限/.test(r.error), '应无权限')
  })

  await test('管理员 adminListUsers 成功', async () => {
    setUid(ADMIN_UID)
    const r = await call('adminListUsers', { page: 1, pageSize: 10 })
    assert(r.ok && Array.isArray(r.users) && typeof r.total === 'number', '应返回列表与总数')
  })

  await test('管理员批量禁用排除 super_admin', async () => {
    setUid(ADMIN_UID)
    const r = await call('adminBatchStatus', { userIds: [OWNER, OTHER, ADMIN_UID], status: 'disabled' })
    assert(r.ok && r.count === 2, 'super_admin 不应被禁用，应禁用 2 个')
    assert(store.users.find(x => x._id === ADMIN_UID).status === 'active', 'admin 仍 active')
    assert(store.users.find(x => x._id === OWNER).status === 'disabled', 'owner 已禁用')
  })

  console.log('\n== 列表按归属 ==')
  await test('listMyLetters 只返回当前用户', async () => {
    setUid(OWNER)
    store.letters.push({ _id: 'own1', userId: OWNER, title: 'a', status: 'sealed', isPublic: false, isFeatured: false, replies: [] })
    store.letters.push({ _id: 'oth1', userId: OTHER, title: 'b', status: 'sealed', isPublic: false, isFeatured: false, replies: [] })
    const r = await call('listMyLetters', {})
    assert(r.ok && r.letters.every(l => l.userId === OWNER), '应仅含 OWNER 的信')
  })

  await test('listDrafts 按当前用户', async () => {
    setUid(OWNER)
    store.drafts.push({ _id: 'd1', userId: OWNER, title: 'draft', savedAt: new Date().toISOString() })
    const r = await call('listDrafts', {})
    assert(r.ok && r.drafts.every(d => d.userId === OWNER), '应仅含 OWNER 的草稿')
  })

  console.log('\n== 公共流 ==')
  await test('listPublic / listFeatured 无需登录且按标记过滤', async () => {
    setUid(null)
    store.letters.push({ _id: 'pub1', userId: OWNER, title: 'p', status: 'sealed', isPublic: true, isFeatured: false, replies: [] })
    store.letters.push({ _id: 'feat1', userId: OWNER, title: 'f', status: 'sealed', isPublic: true, isFeatured: true, replies: [] })
    const pub = await call('listPublic', {})
    const feat = await call('listFeatured', {})
    assert(pub.ok && pub.letters.some(l => l._id === 'pub1'), '公开流含公开信')
    assert(feat.ok && feat.letters.some(l => l._id === 'feat1') && !feat.letters.some(l => l._id === 'pub1'), '精选流仅含精选')
  })

  console.log(`\n结果：${pass} 通过 / ${fail} 失败`)
  if (fail) {
    console.log('失败项：')
    failures.forEach(f => console.log('  - ' + f))
    process.exit(1)
  }
})()
