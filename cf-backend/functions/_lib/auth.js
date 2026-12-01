// ============================================================
// _lib/auth.js — 鉴权与密码
//
// 与 CloudBase 版的差异：
//  1. 身份不再依赖 TCB_UUID / createTicket，改为自建 JWT(HS256)。
//  2. 密码哈希从 bcrypt 换成 PBKDF2-SHA256（WebCrypto 原生），
//     因为免费版 Pages Functions 只有 10ms CPU/请求，bcrypt cost=10 必然 1102 超时。
//  3. passwordEnc（AES-256-GCM）格式保持完全兼容：base64(iv12 | tag16 | ciphertext)，
//     这样从 CloudBase 导出的历史密文可直接解密，管理员「查看真实密码」功能不受影响。
//
// PBKDF2 迭代次数可用环境变量 PBKDF2_ITERATIONS 调整：默认 100000；
// 若线上出现 1102（CPU 超时），降到 30000 仍可接受（配合强密码策略）。
// ============================================================

import { envGet } from './context.js'

const enc = new TextEncoder()
const dec = new TextDecoder()

// ---------- base64 / base64url ----------

export function b64encode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < arr.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, arr.subarray(i, i + CHUNK))
  }
  return btoa(bin)
}

export function b64decode(str) {
  const bin = atob(String(str || ''))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function b64url(bytes) {
  return b64encode(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(str) {
  const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/')
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4))
  return b64decode(s + pad)
}

// ---------- PBKDF2 密码哈希 ----------

const DEFAULT_ITERATIONS = 100000
const PBKDF2_PREFIX = 'pbkdf2'

function iterations() {
  const n = parseInt(envGet('PBKDF2_ITERATIONS', ''), 10)
  return Number.isFinite(n) && n >= 1000 ? n : DEFAULT_ITERATIONS
}

async function pbkdf2Bits(password, salt, iter) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(String(password || '')), 'PBKDF2', false, ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    keyMaterial,
    256
  )
  return new Uint8Array(bits)
}

/**
 * 生成密码哈希，格式：pbkdf2$<iter>$<saltB64>$<hashB64>
 */
export async function hashPwd(password) {
  const iter = iterations()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await pbkdf2Bits(password, salt, iter)
  return [PBKDF2_PREFIX, iter, b64encode(salt), b64encode(hash)].join('$')
}

/**
 * 校验密码。
 * 返回 { ok, needsRehash?, legacyBcrypt? }
 *  - 历史 bcrypt 哈希（$2a$/$2b$）在 Worker 内无法验证（成本高），标记 legacyBcrypt，
 *    由调用方决定提示「请重置密码」或走离线迁移。
 */
export async function verifyPwdDetail(password, stored) {
  const s = String(stored || '')
  if (!s) return { ok: false }
  if (s.startsWith('$2a$') || s.startsWith('$2b$') || s.startsWith('$2y$')) {
    return { ok: false, legacyBcrypt: true }
  }
  const parts = s.split('$')
  if (parts.length !== 4 || parts[0] !== PBKDF2_PREFIX) return { ok: false }
  const iter = parseInt(parts[1], 10)
  if (!Number.isFinite(iter) || iter < 1) return { ok: false }
  let salt, expected
  try {
    salt = b64decode(parts[2])
    expected = b64decode(parts[3])
  } catch (e) {
    return { ok: false }
  }
  const actual = await pbkdf2Bits(password, salt, iter)
  if (actual.length !== expected.length) return { ok: false }
  let diff = 0
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i]
  if (diff !== 0) return { ok: false }
  // 迭代次数已调整过 -> 建议重算
  return { ok: true, needsRehash: iter !== iterations() }
}

export async function verifyPwd(password, stored) {
  return (await verifyPwdDetail(password, stored)).ok
}

// ---------- AES-256-GCM（passwordEnc，格式与 CloudBase 版完全一致） ----------

const AES_KEY_ENV = 'PASSWORD_AES_KEY'

async function getAesKey() {
  const raw = envGet(AES_KEY_ENV, '')
  if (!raw) return null
  let buf
  try {
    buf = b64decode(raw)
  } catch (e) {
    return null
  }
  if (buf.length !== 32) return null
  return crypto.subtle.importKey('raw', buf, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export function aesConfigured() {
  return !!envGet(AES_KEY_ENV, '')
}

/**
 * 加密明文密码。输出 base64(iv(12B) | authTag(16B) | ciphertext)，与历史数据同构。
 */
export async function encryptPassword(plain) {
  const key = await getAesKey()
  if (!key) throw new Error('服务端未配置 PASSWORD_AES_KEY，无法加密密码')
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, enc.encode(String(plain))
  ))
  // WebCrypto 的 AES-GCM 输出 = ciphertext || tag(16B)，需拆开按历史格式重排
  const body = ct.slice(0, ct.length - 16)
  const tag = ct.slice(ct.length - 16)
  const out = new Uint8Array(12 + 16 + body.length)
  out.set(iv, 0)
  out.set(tag, 12)
  out.set(body, 28)
  return b64encode(out)
}

export async function decryptPassword(payload) {
  if (!payload) return ''
  const key = await getAesKey()
  if (!key) throw new Error('服务端未配置 PASSWORD_AES_KEY，无法解密密码')
  const buf = b64decode(payload)
  if (buf.length < 29) throw new Error('密码密文格式不正确')
  const iv = buf.slice(0, 12)
  const tag = buf.slice(12, 28)
  const body = buf.slice(28)
  // 还原成 WebCrypto 期望的 ciphertext || tag
  const merged = new Uint8Array(body.length + 16)
  merged.set(body, 0)
  merged.set(tag, body.length)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, merged)
  return dec.decode(plain)
}

// ---------- JWT (HS256) ----------

function jwtSecret() {
  const s = envGet('JWT_SECRET', '')
  if (!s || s.length < 16) {
    throw new Error('服务端未配置 JWT_SECRET（至少 16 位随机串），无法签发登录态')
  }
  return s
}

async function hmacKey() {
  return crypto.subtle.importKey(
    'raw', enc.encode(jwtSecret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
  )
}

/**
 * 签发 JWT。payload: { sub, acc, role, ... }
 * ttlSeconds 默认 7 天。
 */
export async function signJwt(payload, ttlSeconds = 7 * 24 * 3600) {
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'HS256', typ: 'JWT' }
  const body = { ...payload, iat: now, exp: now + ttlSeconds }
  const p1 = b64url(enc.encode(JSON.stringify(header)))
  const p2 = b64url(enc.encode(JSON.stringify(body)))
  const data = p1 + '.' + p2
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(), enc.encode(data)))
  return data + '.' + b64url(sig)
}

/**
 * 校验 JWT，返回 payload 或 null。
 */
export async function verifyJwt(token) {
  const parts = String(token || '').split('.')
  if (parts.length !== 3) return null
  const data = parts[0] + '.' + parts[1]
  let sig
  try {
    sig = b64urlDecode(parts[2])
  } catch (e) {
    return null
  }
  let ok = false
  try {
    ok = await crypto.subtle.verify('HMAC', await hmacKey(), sig, enc.encode(data))
  } catch (e) {
    return null
  }
  if (!ok) return null
  let payload
  try {
    payload = JSON.parse(dec.decode(b64urlDecode(parts[1])))
  } catch (e) {
    return null
  }
  if (!payload || typeof payload.exp !== 'number') return null
  if (payload.exp * 1000 <= Date.now()) return null
  return payload
}

export function jwtConfigured() {
  const s = envGet('JWT_SECRET', '')
  return !!s && s.length >= 16
}

// ---------- 杂项 ----------

export function genId(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e6).toString(36)
}

export function nowISO() {
  return new Date().toISOString()
}

// 安全随机整数（用于验证码）
export function randomCode(len = 6) {
  const max = Math.pow(10, len)
  const buf = crypto.getRandomValues(new Uint32Array(1))
  return String(buf[0] % max).padStart(len, '0')
}

export function sanitizeUser(u) {
  if (!u) return null
  const { passwordHash, password, passwordEnc, ...rest } = u
  return rest
}
