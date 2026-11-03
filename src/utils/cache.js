// ============================================================
// cache.js — 本地带过期时间的缓存（TTL）
// 用途：公开列表 / 精选列表 / 我的资料等只读数据降频，
//       避免在 cloud 模式下频繁打云函数。
// 注意：这是「运行时缓存」，刷新页面即失效，不是持久存储。
// ============================================================

const _store = new Map()

function _now() {
  return Date.now()
}

// 写入缓存。ttlMs<=0 表示永不过期（不推荐用于远程数据）。
export function cacheSet(key, value, ttlMs = 5 * 60 * 1000) {
  _store.set(key, {
    value,
    expireAt: ttlMs > 0 ? _now() + ttlMs : Infinity
  })
}

// 读取缓存。已过期返回 undefined 并清理。
export function cacheGet(key) {
  const item = _store.get(key)
  if (!item) return undefined
  if (_now() > item.expireAt) {
    _store.delete(key)
    return undefined
  }
  return item.value
}

export function cacheHas(key) {
  return cacheGet(key) !== undefined
}

export function cacheDelete(key) {
  _store.delete(key)
}

export function cacheClear() {
  _store.clear()
}

// 带缓存的读取：命中直接返回；未命中调用 fetcher 并把结果写缓存。
// fetcher 必须返回 Promise（或值）。
export async function cachedFetch(key, ttlMs, fetcher) {
  const hit = cacheGet(key)
  if (hit !== undefined) return hit
  const val = await fetcher()
  cacheSet(key, val, ttlMs)
  return val
}
