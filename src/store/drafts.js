// ============================================================
// store/drafts.js — 草稿数据
// 草稿按账号隔离，自动保存走这里。
// ============================================================
import { defineStore } from 'pinia'
import { callFunction } from '../utils/cloud.js'

export const useDraftsStore = defineStore('drafts', {
  state: () => ({
    drafts: [],
    loading: false,
    error: null
  }),
  actions: {
    async fetch(uid) {
      if (!uid) return []
      this.loading = true
      this.error = null
      try {
        const res = await callFunction('listDrafts', { uid })
        this.drafts = res.drafts
        return res.drafts
      } catch (e) {
        this.error = e.message || '加载失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    async save(uid, draft) {
      const res = await callFunction('saveDraft', { uid, draft })
      const idx = this.drafts.findIndex(d => d._id === res.draft._id)
      if (idx !== -1) this.drafts[idx] = res.draft
      else this.drafts.unshift(res.draft)
      return res.draft
    },
    async remove(uid, draftId) {
      await callFunction('deleteDraft', { uid, draftId })
      this.drafts = this.drafts.filter(d => d._id !== draftId)
    }
  }
})
