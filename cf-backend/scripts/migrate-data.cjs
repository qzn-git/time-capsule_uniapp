// ============================================================
// migrate-data.cjs — CloudBase 导出数据 -> D1 导入 SQL
//
// 用法：
//   node cf-backend/scripts/migrate-data.cjs
//
// 输入（任一形式，放在 cf-backend/data/ 下）：
//   cloudbase-export.json  → { users:[...], letters:[...], drafts:[...], smsCodes:[...], tips:[...] }
//   或 users.json / letters.json / drafts.json / smsCodes.json / tips.json 分文件
//
// 输出：
//   data/d1-import.sql     可直接 wrangler d1 execute time-capsule-db --remote --file=...
//   data/needs-reset.txt   无 passwordEnc（只有 bcrypt）需管理员重置密码的账号
//
// 关键：用 PASSWORD_AES_KEY 解开历史 passwordEnc 明文，再用 PBKDF2 重算 passwordHash，
// 用户无感迁移；新库不再依赖 bcryptjs，适配 Pages Functions 免费版 10ms CPU 限制。
// ============================================================

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ROOT = path.resolve(__dirname, '../..')
const DATA = path.join(ROOT, 'cf-backend', 'data')
const KEY = process.env.PASSWORD_AES_KEY || ''
const ITER = parseInt(process.env.PBKDF2_ITERATIONS || '100000', 10)

const COLS = {
  users: ['_id', 'account', 'passwordHash', 'passwordEnc', 'nickName', 'avatarUrl', 'phone', 'email',
    'tcbUuid', 'isAdmin', 'role', 'status', 'createdAt', 'lastLoginAt', 'lettersCount', 'draftsCount'],
  letters: ['_id', 'userId', 'title', 'content', 'recipient', 'deliveryTime', 'status', 'createdAt',
    'openedAt', 'emailSent', 'emailSentAt', 'templateId', 'isPublic', 'isFeatured', 'replies'],
  drafts: ['_id', 'userId', 'title', 'content', 'recipient', 'templateId', 'isPublic', 'savedAt'],
  smsCodes: ['phone', 'code', 'expireAt', 'sentAt', 'date', 'count'],
  tips: ['_id', 'userId', 'nickName', 'amount', 'message', 'anonymous', 'letterId', 'platform',
    'outTradeNo', 'tradeNo', 'status', 'createdAt', 'paidAt', 'buyerId', 'paidBy', 'notifyIds', 'refunds']
}
const BOOLS = { users: ['isAdmin'], letters: ['emailSent', 'isPublic', 'isFeatured'], drafts: ['isPublic'], tips: ['anonymous'] }
const JSONS = { letters: ['recipient', 'replies'], drafts: ['recipient'], tips: ['notifyIds', 'refunds'] }
const PK = { smsCodes: 'phone' }

function sqlLit(v) {
  if (v === null || v === undefined) return 'NULL'
  const n = Number(v)
  if (typeof v === 'number' && Number.isFinite(n)) return String(n)
  return "'" + String(v).replace(/'/g, "''") + "'"
}

function hex(v) { return Buffer.from(v).toString('hex') }

function decryptPassword(payload) {
  if (!payload) return null
  const buf = Buffer.from(payload, 'base64')
  if (buf.length < 29) throw new Error('密码密文格式不正确')
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(KEY, 'base64'), buf.slice(0, 12))
  decipher.setAuthTag(buf.slice(12, 28))
  return Buffer.concat([decipher.update(buf.slice(28)), decipher.final()]).toString('utf8')
}

function pbkdf2Hash(plain) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(String(plain), salt, ITER, 32, 'sha256')
  return ['pbkdf2', ITER, salt.toString('base64'), hash.toString('base64')].join('$')
}

function encodeRow(table, src) {
  const out = {}
  for (const k of COLS[table]) {
    if (!(k in src)) continue
    let v = src[k]
    if ((BOOLS[table] || []).includes(k)) v = v ? 1 : 0
    else if ((JSONS[table] || []).includes(k)) v = (v === null || v === undefined) ? null : JSON.stringify(v)
    out[k] = v
  }
  return out
}

function loadInput() {
  const combined = path.join(DATA, 'cloudbase-export.json')
  if (fs.existsSync(combined)) return JSON.parse(fs.readFileSync(combined, 'utf8'))
  const out = {}
  for (const t of Object.keys(COLS)) {
    const f = path.join(DATA, t + '.json')
    if (fs.existsSync(f)) out[t] = JSON.parse(fs.readFileSync(f, 'utf8'))
  }
  return out
}

function main() {
  if (!KEY) { console.error('请先设置 PASSWORD_AES_KEY 环境变量'); process.exit(1) }
  if (Buffer.from(KEY, 'base64').length !== 32) { console.error('PASSWORD_AES_KEY 不是 32 字节'); process.exit(1) }
  const data = loadInput()
  // D1 远程执行不接受 SQL 级 BEGIN TRANSACTION / COMMIT，逐条 INSERT OR REPLACE 本身就是幂等的
  const lines = ['-- 由 cf-backend/scripts/migrate-data.cjs 生成，请勿手工编辑']
  const reset = []
  const stats = {}

  for (const [table, rows] of Object.entries(data)) {
    if (!COLS[table] || !Array.isArray(rows)) continue
    const cols = COLS[table]
    const pk = PK[table] || '_id'
    lines.push('')
    lines.push('-- ' + table + ' (' + rows.length + ' 行)')
    let migrated = 0
    for (const raw of rows) {
      const row = encodeRow(table, raw)
      if (!row[pk]) continue
      if (table === 'users') {
        if (row.passwordEnc) {
          try {
            const plain = decryptPassword(row.passwordEnc)
            row.passwordHash = pbkdf2Hash(plain)
            row.passwordEnc = encryptWithSameKey(plain)
            migrated++
          } catch (e) {
            reset.push((row.account || row._id) + '\t解密失败: ' + e.message)
          }
        } else {
          reset.push((row.account || row._id) + '\t无 passwordEnc（历史 bcrypt）')
        }
      }
      const keys = Object.keys(row)
      lines.push('INSERT OR REPLACE INTO ' + table + ' (' + keys.map(k => '"' + k + '"').join(',') + ') VALUES (' +
        keys.map(k => sqlLit(row[k])).join(',') + ');')
    }
    stats[table] = { total: rows.length, passwordRehashed: migrated }
  }

  fs.mkdirSync(DATA, { recursive: true })
  const outSql = path.join(DATA, 'd1-import.sql')
  fs.writeFileSync(outSql, lines.join('\n'), 'utf8')
  fs.writeFileSync(path.join(DATA, 'needs-reset.txt'), reset.length ? reset.join('\n') + '\n' : '', 'utf8')
  console.log('已生成', outSql)
  console.log('统计:', JSON.stringify(stats))
  console.log('需重置密码账号:', reset.length, '（详见 data/needs-reset.txt）')
}

// 重新加密（保持 passwordEnc 可用于管理员查看）
function encryptWithSameKey(plain) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(KEY, 'base64'), iv)
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString('base64')
}

main()
