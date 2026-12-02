// ============================================================
// common.js — api 云函数共享基座
//
// 适配 @cloudbase/node-sdk@3.x 的真实 API（3.x 已废弃顶层 DYNAMIC_CURRENT_ENV/database
// 等 1.x API；改用 init() 返回 app 对象 + SYMBOL_CURRENT_ENV Symbol + app.auth() 鉴权）。
//
// 依赖（部署时由 cloudfunctions/api/package.json 安装）：
//   @cloudbase/node-sdk  —— CloudBase 服务端 SDK
//   bcryptjs             —— 纯 JS 密码哈希
//
// 设计要点：
//  - 所有「当前用户」以 app.auth().getUserInfo() 为准，绝不信任客户端传来的 uid/role。
//  - 密码只存 passwordHash，登录用 bcrypt.compare 校验。
//  - 敏感写（设精选/改角色/禁用/删他人）统一走 requireAdmin。
//  - SCF HTTP 触发时 event 形如 { data: { ...body } }，cloudfunctions 内部 dispatch 层
//    会在 common 之外解出 body，再传给 handler；common 只关心 db/auth/uid。
// ============================================================

const cloud = require('@cloudbase/node-sdk');

// 自定义登录私钥（仅 api 函数使用，因为只有 login/register 调 createTicket；migrateMock 不调，不受影响）
// 必须从环境变量读：私钥不进代码/zip，存控制台。三个变量全填了才注入 credentials。
function readCustomLoginCredentials() {
  const env_id = process.env.TCB_AUTH_ENV_ID;
  const private_key_raw = process.env.TCB_AUTH_PRIVATE_KEY;
  const private_key_id = process.env.TCB_AUTH_PRIVATE_KEY_ID;
  if (!env_id || !private_key_raw || !private_key_id) return null;
  // 控制台环境变量是单行输入，PEM 里的真换行需要还原成 \n
  // 用户在控制台输入时，把 PEM 的真回车替换为字面量 "\n"（两个字符）即可
  const private_key = private_key_raw.includes('\\n')
    ? private_key_raw.replace(/\\n/g, '\n')
    : private_key_raw;
  return { env_id, private_key, private_key_id };
}

// 3.x 用 SYMBOL_CURRENT_ENV 让 SDK 自动从 SCF 容器上下文取当前 env；
// 加上自定义登录 credentials（从环境变量读）让 createTicket 能签 JWT。
const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
  credentials: readCustomLoginCredentials()
});
const db = app.database();
const _ = db.command;

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COL = {
  users: 'users',
  letters: 'letters',
  drafts: 'drafts',
  smsCodes: 'smsCodes',
  tips: 'tips'
};

// SCF 容器上下文（同步，含 TCB_UUID/WX_OPENID/...）。无参数走 process.env。
function getCtx() {
  try {
    return cloud.getCloudbaseContext() || {};
  } catch (e) {
    return {};
  }
}

// 同步身份（仅从 ctx 读 TCB_UUID）；用于不需要精确业务 uid 的场景（如绑定写入）
function currentUidSync() {
  const ctx = getCtx();
  return ctx.TCB_UUID || ctx.UID || null;
}

// 异步身份：自定义登录优先用 getUserInfo().userInfo.uid（= ticket 里签的 userId，
// 应与 users._id 对齐，如 user_001），兜底回 ctx.TCB_UUID。
// 注：CloudBase Web SDK 的 customAuthProvider 会把浏览器会话绑定到内部 TCB_UUID，
// 但 getUserInfo() 返回的 userInfo.uid 通常就是 ticket 签发时的 userId。
async function currentUid() {
  try {
    const info = await getCurrentUserInfo();
    if (info && info.uid) return info.uid;
    if (info && info.customUserId) return info.customUserId;
  } catch (e) {}
  return currentUidSync();
}

// 当前用户完整信息（含 user_type / openid 等）
async function getCurrentUserInfo() {
  try {
    const r = await app.auth().getUserInfo();
    return (r && r.userInfo) || {};
  } catch (e) {
    return {};
  }
}

// 从 users 集合查当前用户全档。
// 双查策略：① 先按 tcbUuid 绑定查（前端登录后把会话 uid 写入 user.tcbUuid，最稳）；
//          ② 再按 _id 直接查（ticket.userId 直接透传为 uid 的情况）。
async function currentUser() {
  const uid = await currentUid();
  if (!uid) return null;
  // ① tcbUuid 绑定优先
  try {
    const byTcb = await db.collection(COL.users).where({ tcbUuid: uid }).limit(1).get();
    if (byTcb && byTcb.data && byTcb.data.length) return byTcb.data[0];
  } catch (e) {}
  // ② 兜底按 _id 查
  // CloudBase doc(id).get() 在云函数侧返回 { data: [obj] }（数组），需取 [0]
  try {
    const res = await db.collection(COL.users).doc(uid).get();
    if (!res || !res.data) return null;
    return Array.isArray(res.data) ? res.data[0] : res.data;
  } catch (e) {
    return null;
  }
}

// 绑定当前浏览器会话 uid（ctx.TCB_UUID）到指定业务用户。
// 前端登录成功后调用一次：让后续所有鉴权用 tcbUuid 精准命中业务用户，
// 彻底绕开「TCB_UUID ≠ user._id」的错位问题。
async function bindCurrentUser({ userId, account } = {}) {
  const uid = currentUidSync();
  if (!uid) {
    const err = new Error('未登录');
    err.code = 401;
    throw err;
  }
  let target = null;
  if (userId) {
    const r = await db.collection(COL.users).doc(userId).get();
    // CloudBase doc(id).get() 返回 { data: [obj] }，需取 [0]
    target = r && r.data ? (Array.isArray(r.data) ? r.data[0] : r.data) : null;
  } else if (account) {
    const r = await db.collection(COL.users).where({ account }).limit(1).get();
    target = r && r.data && r.data[0];
  }
  if (!target) {
    const err = new Error('用户不存在');
    err.code = 404;
    throw err;
  }
  // 解除同一 tcbUuid 在其他用户上的旧绑定，避免「同一浏览器连续登不同账号」时
  // users 集合里多个用户的 tcbUuid 都指向同一个 ctx.TCB_UUID，导致 currentUser()
  // 双查①命中错位用户（历史症状：test1 切到 admin 后，admin 入口却命中 test1）。
  // 注意：node-sdk 3.x 的 doc().update 直接传字段对象，不要包 { data: {... } }，
  // 否则会嵌套成 data.tcbUuid（根级 tcbUuid 不变），导致 requireUser 双查①永远查不到。
  try {
    const __cmd = db.command
    await db.collection(COL.users)
      .where({ tcbUuid: uid, _id: __cmd.neq(target._id) })
      .update({ tcbUuid: __cmd.remove() })
  } catch (e) {
    console.warn('[bindCurrentUser] cleanup old tcbUuid failed:', e && e.message)
  }
  await db.collection(COL.users).doc(target._id).update({ tcbUuid: uid });
  return { ok: true, tcbUuid: uid, userId: target._id };
}

async function requireUser() {
  const u = await currentUser();
  if (!u) {
    const err = new Error('未登录或登录已过期');
    err.code = 401;
    throw err;
  }
  return u;
}

async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== 'super_admin' && u.role !== 'admin') {
    const err = new Error('无权限（需要管理员）');
    err.code = 403;
    throw err;
  }
  return u;
}

// 调试专用：返回当前 SCF 上下文 + getUserInfo 全字段（生产可删）
// v 用于确认部署版本，避免"改了却没生效"的误判
async function debugCtx() {
  const raw = cloud.getCloudbaseContext() || {}
  // 只暴露排障必需的安全字段，绝不返回 TENCENTCLOUD_SECRETID/SECRETKEY/SESSIONTOKEN 等临时凭证
  const ctx = {
    TCB_UUID: raw.TCB_UUID,
    LOGINTYPE: raw.LOGINTYPE,
    TCB_ISANONYMOUS_USER: raw.TCB_ISANONYMOUS_USER,
    SCF_NAMESPACE: raw.SCF_NAMESPACE,
  }
  let userInfo = {}
  try { userInfo = await getCurrentUserInfo() } catch (e) { userInfo = { err: String(e) } }
  return { v: '20260728b', ctx, env: process.env.TCB_AUTH_ENV_ID ? 'has_env' : 'no_env', hasPwdKey: !!process.env.PASSWORD_AES_KEY, userInfo }
}
function hashPwd(pw) {
  return bcrypt.hashSync(pw || '', 10);
}

function verifyPwd(pw, hash) {
  if (!hash) return false;
  try {
    return bcrypt.compareSync(pw || '', hash);
  } catch (e) {
    return false;
  }
}

// ---------- 密码可逆加密（AES-256-GCM，密钥走环境变量 PASSWORD_AES_KEY） ----------
// 目的：管理员在用户详情可点眼睛查看真实密码（不可逆的 bcrypt 哈希做不到）。
// 同时保留 passwordHash(bcrypt) 用于登录校验，二者并存：bcrypt 防库泄露，AES 供管理员查看。
// 密钥为 base64 编码的 32 字节；缺失则 fail-closed（不降级到弱密钥，注册/改密会显式报错）。
function getAesKey() {
  const k = process.env.PASSWORD_AES_KEY
  if (!k) return null
  try {
    const buf = Buffer.from(k, 'base64')
    if (buf.length !== 32) return null
    return buf
  } catch (e) {
    return null
  }
}

function encryptPassword(plain) {
  const key = getAesKey()
  if (!key) throw new Error('服务端未配置 PASSWORD_AES_KEY，无法加密密码')
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  // 存储格式：base64( iv(12B) | authTag(16B) | ciphertext )
  return Buffer.concat([iv, tag, enc]).toString('base64')
}

function decryptPassword(payload) {
  if (!payload) return ''
  const key = getAesKey()
  if (!key) throw new Error('服务端未配置 PASSWORD_AES_KEY，无法解密密码')
  const buf = Buffer.from(payload, 'base64')
  const iv = buf.slice(0, 12)
  const tag = buf.slice(12, 28)
  const enc = buf.slice(28)
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  const dec = Buffer.concat([decipher.update(enc), decipher.final()])
  return dec.toString('utf8')
}

function sanitizeUser(u) {
  if (!u) return null;
  // 剥离所有密码相关字段：bcrypt 哈希、明文占位、AES 密文均不外泄
  const { passwordHash, password, passwordEnc, ...rest } = u;
  return rest;
}

function genId(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1000).toString(36);
}

function nowISO() {
  return new Date().toISOString();
}

// 自动开封：sealed 且到达送达时间 -> delivered（读取时算，无需定时任务）
function applyAutoDeliver(letter) {
  if (Array.isArray(letter)) return letter.map(applyAutoDeliver);
  if (!letter) return letter;
  const l = { ...letter };
  if (l.status === 'sealed' && l.deliveryTime && new Date(l.deliveryTime).getTime() <= Date.now()) {
    l.status = 'delivered';
  }
  return l;
}

// 解析信件收件人邮箱：
//  1) 显式「邮箱收件人」(recipient.contactType==='email') → 用 contactValue
//  2) 写给「未来的自己」(recipient.type==='self') 或没有收件人 → 用信件主人的注册邮箱(users.email)
// 其余（如手机收件人）返回 null，由调用方跳过。
async function resolveRecipientEmail(letter) {
  const r = letter && letter.recipient;
  if (r && r.contactType === 'email' && r.contactValue && EMAIL_RE.test(r.contactValue)) {
    return r.contactValue;
  }
  if (!r || r.type === 'self' || !r.contactType) {
    try {
      const u = await db.collection(COL.users).doc(letter.userId).get();
      const user = u && u.data ? (Array.isArray(u.data) ? u.data[0] : u.data) : null;
      if (user && user.email && EMAIL_RE.test(user.email)) return user.email;
    } catch (e) {
      console.warn('[resolveRecipientEmail] 查用户邮箱失败', letter && letter._id, e && e.message);
    }
  }
  return null;
}

// 定时/手动：扫描「已密封 + 到达送达时间」的信，发到收件人邮箱并落库。
// 设计要点：
//  - 查询只按 status:'sealed' + deliveryTime<=now 捞，循环里再跳过 emailSent===true，
//    这样「字段缺失(undefined) 的存量信」也会被当作未发送处理（自动回填），规避 $ne 不匹配缺失字段的问题。
//  - 单条发送失败仅记日志并 continue，不影响其它；下次定时器重试（幂等）。
//  - 未配置 SMTP（缺 SMTP_USER/SMTP_PASS）时安全跳过，不标记、不重试，避免无谓报错。
async function processDueLetters() {
  const now = nowISO();
  const res = await db.collection(COL.letters)
    .where({ status: 'sealed', deliveryTime: _.lte(now) })
    .limit(100)
    .get();
  const list = (res && res.data) || [];
  let sent = 0, skipped = 0, failed = 0;
  const mailer = require('./mailer.js');
  for (const l of list) {
    if (l.emailSent === true) { skipped++; continue; }
    const email = await resolveRecipientEmail(l);
    if (!email) { skipped++; continue; }
    const letter = Object.assign({}, l, { _resolvedEmail: email });
    try {
      if (!mailer.smtpConfigured()) {
        console.log('[processDueLetters] SMTP 未配置，跳过', l._id);
        skipped++; continue;
      }
      await mailer.sendLetter(letter);
      await db.collection(COL.letters).doc(l._id).update({
        status: 'delivered', emailSent: true, emailSentAt: nowISO()
      });
      sent++;
      console.log('[processDueLetters] 已发送', l._id, '→', email);
    } catch (e) {
      failed++;
      console.warn('[processDueLetters] 发送失败', l._id, e && e.message);
    }
  }
  return { sent, skipped, failed, scanned: list.length };
}

// 取集合全部（CloudBase 单次查询上限 100，循环翻页绕过）
async function fetchAll(collection, where = {}) {
  const MAX = 100;
  let all = [];
  let skip = 0;
  while (true) {
    const res = await db.collection(collection).where(where).skip(skip).limit(MAX).get();
    const list = (res && res.data) || [];
    all = all.concat(list);
    if (list.length < MAX) break;
    skip += MAX;
  }
  return all;
}

// 签发票据（前端用 app.auth().signInWithTicket 换登录态）
async function issueTicket(uid) {
  return app.auth().createTicket(uid, { refresh: 7200, expire: 7200 });
}

module.exports = {
  app,
  cloud,
  db,
  _,
  COL,
  getCtx,
  currentUid,
  currentUidSync,
  getCurrentUserInfo,
  currentUser,
  requireUser,
  requireAdmin,
  bindCurrentUser,
  debugCtx,
  hashPwd,
  verifyPwd,
  encryptPassword,
  decryptPassword,
  sanitizeUser,
  genId,
  nowISO,
  applyAutoDeliver,
  fetchAll,
  processDueLetters,
  issueTicket
};
