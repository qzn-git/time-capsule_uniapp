// ============================================================
// store/letters.js — 信笺数据
// 我的信笺走实时云函数；精选/公开列表走 cache.js 降频（5min）。
// ============================================================
import { defineStore } from 'pinia'
import { callFunction } from '../utils/cloud.js'
import { cachedFetch, cacheDelete } from '../utils/cache.js'

const FEATURED_TTL = 5 * 60 * 1000
const PUBLIC_TTL = 5 * 60 * 1000

export const useLettersStore = defineStore('letters', {
  state: () => ({
    myLetters: [],
    featuredLetters: [],
    publicLetters: [],
    loading: false,
    error: null
  }),
  getters: {
    featuredCount: (s) => s.featuredLetters.length
  },
  actions: {
    async fetchMy(uid) {
      if (!uid) return []
      this.loading = true
      this.error = null
      try {
        const res = await callFunction('listMyLetters', { uid })
        this.myLetters = res.letters
        return res.letters
      } catch (e) {
        this.error = e.message || '加载失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    // 精选列表（公开页用），带缓存
    async fetchFeatured(force = false) {
      if (force) cacheDelete('featured_letters')
      this.loading = true
      this.error = null
      try {
        const letters = await cachedFetch('featured_letters', FEATURED_TTL, async () => {
          const res = await callFunction('listFeatured', {})
          return res.letters
        })
        this.featuredLetters = letters
        return letters
      } catch (e) {
        this.error = e.message || '加载失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    // 公开列表（演示页用），带缓存
    async fetchPublic(force = false) {
      if (force) cacheDelete('public_letters')
      this.loading = true
      this.error = null
      try {
        const letters = await cachedFetch('public_letters', PUBLIC_TTL, async () => {
          const res = await callFunction('listPublic', {})
          return res.letters
        })
        this.publicLetters = letters
        return letters
      } catch (e) {
        this.error = e.message || '加载失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    async create(uid, letter) {
      const res = await callFunction('createLetter', { uid, letter })
      this.myLetters.unshift(res.letter)
      return res.letter
    },
    async update(uid, letterId, patch) {
      const res = await callFunction('updateLetter', { uid, letterId, patch })
      const idx = this.myLetters.findIndex(l => l._id === letterId)
      if (idx !== -1) this.myLetters[idx] = res.letter
      return res.letter
    },
    async remove(uid, letterId) {
      await callFunction('deleteLetter', { uid, letterId })
      this.myLetters = this.myLetters.filter(l => l._id !== letterId)
    },
    async open(uid, letterId) {
      const res = await callFunction('openLetter', { uid, letterId })
      const idx = this.myLetters.findIndex(l => l._id === letterId)
      if (idx !== -1) this.myLetters[idx] = res.letter
      return res.letter
    },
    // 管理员设/取消精选
    async adminToggleFeatured(letterId, featured) {
      const res = await callFunction('adminToggleFeatured', { letterId, featured })
      // 失效缓存，下次读取拉最新
      cacheDelete('featured_letters')
      cacheDelete('public_letters')
      return res.letter
    }
  }
})
