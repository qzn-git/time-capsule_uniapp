// ============================================================
// _lib/db.js — CloudBase document API 的 D1 模拟层
//
// 目的：让从 CloudBase 迁移过来的业务代码**几乎零改动**。
// 原代码写法：
//   db.collection('users').where({ account }).get()      -> { data: [...] }
//   db.collection('users').doc(id).get()                 -> { data: [row] }
//   db.collection('users').doc(id).update({ role })      -> { stats: { updated } }
//   db.collection('users').doc(id).set(obj)              -> upsert
//   db.collection('users').doc(id).remove()
//   db.collection('users').add(obj)
//   db.command.in/neq/lte/gte/remove
// 这里全部按同样语义实现到 SQLite。
//
// 约束：
//  - 列名走白名单（SCHEMA.colSet），绝不拼接客户端可控的标识符。
//  - 嵌套对象/数组存 JSON TEXT，布尔存 0/1，读出时还原。
//  - where 的 neq 语义对齐 CloudBase：字段缺失(NULL)也算「不等于」。
// ============================================================

import { getD1 } from './context.js'

const SCHEMA = {
  users: {
    cols: ['_id', 'account', 'passwordHash', 'passwordEnc', 'nickName', 'avatarUrl', 'phone',
      'email', 'tcbUuid', 'isAdmin', 'role', 'status', 'createdAt', 'lastLoginAt', 'lettersCount', 'draftsCount'],
    bools: ['isAdmin'],
    json: []
  },
  letters: {
    cols: ['_id', 'userId', 'title', 'content', 'recipient', 'deliveryTime', 'status', 'createdAt',
      'openedAt', 'emailSent', 'emailSentAt', 'templateId', 'isPublic', 'isFeatured', 'replies'],
    bools: ['emailSent', 'isPublic', 'isFeatured'],
    json: ['recipient', 'replies']
  },
  drafts: {
    cols: ['_id', 'userId', 'title', 'content', 'recipient', 'templateId', 'isPublic', 'savedAt'],
    bools: ['isPublic'],
    json: ['recipient']
  },
  smsCodes: {
    cols: ['phone', 'code', 'expireAt', 'sentAt', 'date', 'count'],
    bools: [],
    json: []
  },
  tips: {
    cols: ['_id', 'userId', 'nickName', 'amount', 'message', 'anonymous', 'letterId', 'platform',
      'outTradeNo', 'tradeNo', 'status', 'createdAt', 'paidAt', 'buyerId', 'paidBy', 'notifyIds', 'refunds'],
    bools: ['anonymous'],
    json: ['notifyIds', 'refunds']
  }
}

// 预处理：colSet 缓存 + 主键名
for (const [name, s] of Object.entries(SCHEMA)) {
  s.colSet = new Set(s.cols)
  s.boolSet = new Set(s.bools)
  s.jsonSet = new Set(s.json)
  // smsCodes 的主键是 phone，其余是 _id
  s.pk = name === 'smsCodes' ? 'phone' : '_id'
}

function schemaOf(table) {
  const s = SCHEMA[table]
  if (!s) throw new Error('未知集合: ' + table)
  return s
}

// 标识符加双引号（表名/列名均来自白名单，双重保险）
function q(name) {
  return '"' + String(name).replace(/"/g, '""') + '"'
}

function encodeValue(s, key, value) {
  if (s.boolSet.has(key)) return value ? 1 : 0
  if (s.jsonSet.has(key)) return value === null || value === undefined ? null : JSON.stringify(value)
  return value === undefined ? null : value
}

function encodeRow(table, obj) {
  const s = schemaOf(table)
  const out = {}
  for (const [k, v] of Object.entries(obj || {})) {
    if (!s.colSet.has(k)) continue // 未知字段丢弃，避免 SQL 注入 / 列不存在
    out[k] = encodeValue(s, k, v)
  }
  return out
}

function decodeRow(table, row) {
  if (!row) return null
  const s = schemaOf(table)
  const out = { ...row }
  for (const k of s.bools) if (k in out) out[k] = !!out[k]
  for (const k of s.json) {
    if (k in out && typeof out[k] === 'string') {
      try { out[k] = JSON.parse(out[k]) } catch (e) { /* 保留原始字符串 */ }
    }
  }
  return out
}

// ---------- 查询条件编译 ----------

function buildWhere(table, cond) {
  const s = schemaOf(table)
  const parts = []
  const params = []
  for (const [k, v] of Object.entries(cond || {})) {
    if (!s.colSet.has(k)) continue
    const col = q(k)
    if (v && typeof v === 'object' && v.$op) {
      switch (v.$op) {
        case 'in': {
          const arr = Array.isArray(v.v) ? v.v : []
          if (!arr.length) { parts.push('0 = 1'); break }
          parts.push(col + ' IN (' + arr.map(() => '?').join(', ') + ')')
          for (const x of arr) params.push(encodeValue(s, k, x))
          break
        }
        case 'neq':
          // CloudBase 语义：NULL 也视为「不等于」
          parts.push('(' + col + ' IS NULL OR ' + col + ' <> ?)')
          params.push(encodeValue(s, k, v.v))
          break
        case 'lte':
          parts.push(col + ' <= ?')
          params.push(encodeValue(s, k, v.v))
          break
        case 'gte':
          parts.push(col + ' >= ?')
          params.push(encodeValue(s, k, v.v))
          break
        case 'lt':
          parts.push(col + ' < ?')
          params.push(encodeValue(s, k, v.v))
          break
        case 'gt':
          parts.push(col + ' > ?')
          params.push(encodeValue(s, k, v.v))
          break
        case 'remove':
          // 仅在 update 场景有意义，where 里忽略
          break
        default:
          break
      }
    } else if (v === null) {
      parts.push(col + ' IS NULL')
    } else {
      parts.push(col + ' = ?')
      params.push(encodeValue(s, k, v))
    }
  }
  return { sql: parts.length ? ' WHERE ' + parts.join(' AND ') : '', params }
}

// ---------- 命令对象（对齐 db.command） ----------

export const cmd = {
  in: (v) => ({ $op: 'in', v }),
  neq: (v) => ({ $op: 'neq', v }),
  lte: (v) => ({ $op: 'lte', v }),
  gte: (v) => ({ $op: 'gte', v }),
  lt: (v) => ({ $op: 'lt', v }),
  gt: (v) => ({ $op: 'gt', v }),
  remove: () => ({ $op: 'remove' })
}

// ---------- 查询构建器 ----------

class Query {
  constructor(table, cond = {}, opts = {}) {
    this.table = table
    this.cond = cond
    this._limit = opts.limit
    this._skip = opts.skip
    this._order = opts.order
  }

  where(cond) {
    return new Query(this.table, { ...this.cond, ...(cond || {}) }, {
      limit: this._limit, skip: this._skip, order: this._order
    })
  }

  limit(n) {
    return new Query(this.table, this.cond, { limit: n, skip: this._skip, order: this._order })
  }

  skip(n) {
    return new Query(this.table, this.cond, { limit: this._limit, skip: n, order: this._order })
  }

  orderBy(field, dir = 'asc') {
    return new Query(this.table, this.cond, {
      limit: this._limit, skip: this._skip, order: { field, dir }
    })
  }

  // 只返回部分字段 + 总数（对齐 CloudBase 的 field/count）
  field() { return this }

  async get() {
    const s = schemaOf(this.table)
    const w = buildWhere(this.table, this.cond)
    let sql = 'SELECT * FROM ' + q(this.table) + w.sql
    if (this._order && s.colSet.has(this._order.field)) {
      sql += ' ORDER BY ' + q(this._order.field) + (String(this._order.dir).toLowerCase() === 'desc' ? ' DESC' : ' ASC')
    }
    if (this._limit !== undefined && this._limit !== null) sql += ' LIMIT ' + Number(this._limit)
    if (this._skip !== undefined && this._skip !== null) sql += ' OFFSET ' + Number(this._skip)
    const res = await getD1().prepare(sql).bind(...w.params).all()
    return { data: (res.results || []).map(r => decodeRow(this.table, r)) }
  }

  // 批量更新：对齐 where().update()，返回 { stats: { updated } }
  async update(patch) {
    const s = schemaOf(this.table)
    const sets = []
    const params = []
    for (const [k, v] of Object.entries(patch || {})) {
      if (!s.colSet.has(k)) continue
      if (k === s.pk) continue // 主键不可改
      if (v && typeof v === 'object' && v.$op === 'remove') {
        sets.push(q(k) + ' = NULL')
      } else {
        sets.push(q(k) + ' = ?')
        params.push(encodeValue(s, k, v))
      }
    }
    if (!sets.length) return { stats: { updated: 0 } }
    const w = buildWhere(this.table, this.cond)
    const sql = 'UPDATE ' + q(this.table) + ' SET ' + sets.join(', ') + w.sql
    const res = await getD1().prepare(sql).bind(...params, ...w.params).run()
    return { stats: { updated: (res.meta && res.meta.changes) || 0 } }
  }

  async remove() {
    const w = buildWhere(this.table, this.cond)
    const sql = 'DELETE FROM ' + q(this.table) + w.sql
    const res = await getD1().prepare(sql).bind(...w.params).run()
    return { stats: { removed: (res.meta && res.meta.changes) || 0 } }
  }

  async count() {
    const w = buildWhere(this.table, this.cond)
    const sql = 'SELECT COUNT(*) AS c FROM ' + q(this.table) + w.sql
    const row = await getD1().prepare(sql).bind(...w.params).first()
    return { total: (row && row.c) || 0 }
  }
}

// ---------- 单文档引用 ----------

class DocRef {
  constructor(table, id) {
    this.table = table
    this.id = id
  }

  get _pk() {
    return schemaOf(this.table).pk
  }

  async get() {
    const s = schemaOf(this.table)
    const sql = 'SELECT * FROM ' + q(this.table) + ' WHERE ' + q(s.pk) + ' = ? LIMIT 1'
    const row = await getD1().prepare(sql).bind(this.id).first()
    // 对齐 CloudBase doc().get() 返回数组的形态（原代码大量使用 [0]）
    return { data: row ? [decodeRow(this.table, row)] : [] }
  }

  async update(patch) {
    const s = schemaOf(this.table)
    const sets = []
    const params = []
    for (const [k, v] of Object.entries(patch || {})) {
      if (!s.colSet.has(k)) continue
      if (k === s.pk) continue
      if (v && typeof v === 'object' && v.$op === 'remove') {
        sets.push(q(k) + ' = NULL')
      } else {
        sets.push(q(k) + ' = ?')
        params.push(encodeValue(s, k, v))
      }
    }
    if (!sets.length) return { stats: { updated: 0 } }
    const sql = 'UPDATE ' + q(this.table) + ' SET ' + sets.join(', ') + ' WHERE ' + q(s.pk) + ' = ?'
    const res = await getD1().prepare(sql).bind(...params, this.id).run()
    return { stats: { updated: (res.meta && res.meta.changes) || 0 } }
  }

  // upsert：整对象写入
  async set(obj) {
    const s = schemaOf(this.table)
    const row = encodeRow(this.table, { ...(obj || {}), [s.pk]: this.id })
    const keys = Object.keys(row)
    if (!keys.length) return { stats: { updated: 0 } }
    const placeholders = keys.map(() => '?').join(', ')
    const vals = keys.map(k => row[k])
    const updates = keys.filter(k => k !== s.pk).map(k => q(k) + ' = excluded.' + q(k)).join(', ')
    const sql = 'INSERT INTO ' + q(this.table) + ' (' + keys.map(q).join(', ') + ') VALUES (' + placeholders + ')' +
      (updates ? ' ON CONFLICT(' + q(s.pk) + ') DO UPDATE SET ' + updates : ' ON CONFLICT(' + q(s.pk) + ') DO NOTHING')
    const res = await getD1().prepare(sql).bind(...vals).run()
    return { stats: { updated: (res.meta && res.meta.changes) || 0 } }
  }

  async remove() {
    const s = schemaOf(this.table)
    const sql = 'DELETE FROM ' + q(this.table) + ' WHERE ' + q(s.pk) + ' = ?'
    const res = await getD1().prepare(sql).bind(this.id).run()
    return { stats: { removed: (res.meta && res.meta.changes) || 0 } }
  }
}

// ---------- 集合引用 ----------

class Collection {
  constructor(table) {
    this.table = table
  }

  where(cond) {
    return new Query(this.table, cond || {})
  }

  limit(n) {
    return new Query(this.table, {}).limit(n)
  }

  skip(n) {
    return new Query(this.table, {}).skip(n)
  }

  orderBy(field, dir) {
    return new Query(this.table, {}).orderBy(field, dir)
  }

  doc(id) {
    return new DocRef(this.table, id)
  }

  async add(obj) {
    const s = schemaOf(this.table)
    const row = encodeRow(this.table, obj || {})
    if (!row[s.pk]) row[s.pk] = obj && obj[s.pk] ? obj[s.pk] : null
    const keys = Object.keys(row)
    const sql = 'INSERT INTO ' + q(this.table) + ' (' + keys.map(q).join(', ') + ') VALUES (' +
      keys.map(() => '?').join(', ') + ')'
    await getD1().prepare(sql).bind(...keys.map(k => row[k])).run()
    return { _id: row[s.pk] }
  }

  async get() {
    return new Query(this.table, {}).get()
  }
}

// ---------- 对外导出 ----------

export function makeDb() {
  const cache = new Map()
  return {
    collection(name) {
      if (!cache.has(name)) cache.set(name, new Collection(name))
      return cache.get(name)
    },
    command: cmd,
    // CloudBase 的自动建表在这里是空操作（表由 migrations 显式创建）
    async createCollection() { return { ok: true } }
  }
}

// 每次调用都新建（无状态，可安全复用）
export const db = makeDb()
// CloudBase 版习惯用 _ = db.command、COL = 集合名常量；补别名让业务代码零改动迁移
export const _ = cmd
export const COL = {
  users: 'users',
  letters: 'letters',
  drafts: 'drafts',
  smsCodes: 'smsCodes',
  tips: 'tips'
}
export { SCHEMA }
