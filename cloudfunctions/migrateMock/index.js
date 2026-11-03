// ============================================================
// migrateMock/index.js — 一次性数据引导（幂等，3 秒内跑完版）
//
// 优化点（针对 SCF 默认 3 秒超时）：
//  - 密码哈希已在 seed.js 预计算（passwordHash 字段），运行时 0 哈希开销
//    （bcryptjs 纯 JS 实现，14 用户串行哈希≈2.3s，撑爆 3s，故必须预哈希）
//  - 串行 for+await → 改为「单次 in 批量查」+「内存过滤」+「Promise.all 并发写」
// 已存在的记录不会被覆盖，可安全地反复运行（清空集合后才会计入新数据）。
// 用于首次把应用从 mock 切到真实后端时引导 admin 与首批内容。
// ============================================================

const cloud = require('@cloudbase/node-sdk')
const app = cloud.init({ env: cloud.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command
const { USERS, LETTERS } = require('./seed.js')

function nowISO() {
  return new Date().toISOString()
}

// ============================================================
// 安全闸门：即便网关层 `*` 放行匿名调用，migrateMock 也绝不接受外部/匿名触发。
// 允许条件（满足其一）：
//   1) 传入 secret 与函数环境变量 MIGRATE_SECRET 一致（开发者 CLI/控制台调用）
//   2) 调用方是已登录管理员（users 中 role=admin/super_admin，来自 Web SDK 自定义登录态）
// 默认 fail-closed：MIGRATE_SECRET 未配置或为空 → 拒绝一切调用。
// 注意：event 形态兼容 SCF 直调(event 即参数) 与 HTTP 触发(event.data 包裹)。
// ============================================================
async function assertAuthorized(event) {
  const data = (event && (event.data || event)) || {}
  const secret = data.secret || ''

  // 1) secret 校验（首选路径）
  const envSecret = (process.env.MIGRATE_SECRET || '').trim()
  if (envSecret && secret && secret === envSecret) return

  // 2) 管理员会话兜底（需 Web SDK 自定义登录态，匿名调用方无此身份）
  try {
    const ctx = cloud.getCloudbaseContext()
    const uid = ctx && (ctx.TCB_UUID || ctx.uid)
    if (uid) {
      const u = await db.collection('users').doc(uid).get()
      const user = (u && u.data) ? (Array.isArray(u.data) ? u.data[0] : u.data) : null
      if (user && (user.role === 'admin' || user.role === 'super_admin')) return
    }
  } catch (e) {
    // 忽略会话查询异常，继续走拒绝分支
  }

  const err = new Error('migrateMock 需要正确的 secret 或管理员会话，已拒绝匿名/外部调用')
  err.code = 403
  throw err
}

exports.main = async (event) => {
  await assertAuthorized(event)

  let createdUsers = 0
  let createdLetters = 0

  // ---- users：一次 in 查询 → 内存过滤 → 并发写入（passwordHash 已预计算）----
  const accounts = USERS.map(u => u.account)
  const existUsers = await db.collection('users').where({ account: _.in(accounts) }).get()
  const existAccountSet = new Set((existUsers.data || []).map(u => u.account))
  const userDocs = USERS
    .filter(u => !existAccountSet.has(u.account))
    .map(u => ({
      _id: u._id,
      account: u.account,
      passwordHash: u.passwordHash, // 直接用预哈希，不运行时计算
      nickName: u.nickName,
      avatarUrl: u.avatarUrl || '👤',
      phone: u.phone || '',
      email: u.email || '',
      isAdmin: u.role === 'super_admin' || u.role === 'admin',
      role: u.role || 'user',
      status: u.status || 'active',
      createdAt: u.createdAt || nowISO(),
      lastLoginAt: u.lastLoginAt || null,
      lettersCount: u.lettersCount || 0,
      draftsCount: u.draftsCount || 0
    }))
  if (userDocs.length) {
    await Promise.all(userDocs.map(d => db.collection('users').add(d)))
    createdUsers = userDocs.length
  }

  // ---- letters：一次 in 查询 → 内存过滤 → 并发写入 ----
  const ids = LETTERS.map(l => l._id)
  const existLetters = await db.collection('letters').where({ _id: _.in(ids) }).get()
  const existIdSet = new Set((existLetters.data || []).map(l => l._id))
  const letterDocs = LETTERS
    .filter(l => !existIdSet.has(l._id))
    .map(({ _id, ...rest }) => ({ _id, ...rest }))
  if (letterDocs.length) {
    await Promise.all(letterDocs.map(d => db.collection('letters').add(d)))
    createdLetters = letterDocs.length
  }

  return {
    ok: true,
    createdUsers,
    createdLetters,
    note: '幂等导入完成。admin 账号密码见 seed.js 注释（admin/123456）。如需重置请先清空集合再运行。'
  }
}
