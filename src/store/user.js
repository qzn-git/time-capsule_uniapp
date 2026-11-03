// ============================================================
// store/user.js — 用户与登录态
// 所有数据走 cloud.js（mock 模式自动路由本地后端）。
// token 持久化到本地存储，刷新不丢登录态。
// ============================================================
import { defineStore } from 'pinia'
import { callFunction, signInWithTicket, bindCurrentUser } from '../utils/cloud.js'

const TOKEN_KEY = 'tc_token'

function loadToken() {
  try {
    return uni.getStorageSync(TOKEN_KEY) || ''
  } catch (e) {
    return ''
  }
}
function saveToken(t) {
  try {
    uni.setStorageSync(TOKEN_KEY, t)
  } catch (e) {}
}
function clearToken() {
  try {
    uni.removeStorageSync(TOKEN_KEY)
  } catch (e) {}
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: loadToken(),
    profile: null,
    loading: false,
    error: null
  }),
  getters: {
    isLoggedIn: (s) => !!s.token,
    isAdmin: (s) => s.profile && (s.profile.role === 'super_admin' || s.profile.role === 'admin'),
    uid: (s) => (s.profile ? s.profile._id : '')
  },
  actions: {
    // 应用启动时调用：恢复 token 并拉取资料
    async init() {
      if (this.token && !this.profile) {
        try {
          await this.fetchProfile()
        } catch (e) {
          this.logout()
        }
      }
    },
    _setSession(res) {
      this.token = res.token
      this.profile = res.user
      saveToken(res.token)
    },
    // 登录/注册成功后：设置本地会话；真实模式下用云函数签发的票据换前端登录态
    async _establishSession(res) {
      this._setSession(res)
      if (res && res.ticket) {
        try {
          await signInWithTicket(res.ticket)
        } catch (e) {
          // 票据切换失败（如自定义登录 API 异常）不致命：匿名会话仍可用，
          // 下方 bindCurrentUser 会用匿名 UUID 完成绑定，后续鉴权照样能命中。
          console.warn('[login] signInWithTicket 失败（沿用匿名会话）：', e && e.message)
        }
      }
      // 无论 signInWithTicket 成败，都把「当前浏览器会话 uid」绑定到业务用户。
      // 这是 requireUser 能精准命中 admin 的关键：bindCurrentUser 会把会话 UUID 写入
      // users.tcbUuid，而 requireUser 正是按 tcbUuid 查。若因上面异常被跳过，
      // admin.tcbUuid 永远为空，requireUser 必返回 401（表现为「用户管理无用户」）。
      if (res && res.user && res.user._id) {
        try { await bindCurrentUser({ userId: res.user._id }) } catch (_) {}
      }
    },
    async login(account, password) {
      this.loading = true
      this.error = null
      try {
        const res = await callFunction('login', { account, password })
        await this._establishSession(res)
        return res.user
      } catch (e) {
        this.error = e.message || '登录失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    async register(payload) {
      this.loading = true
      this.error = null
      try {
        const res = await callFunction('register', payload)
        await this._establishSession(res)
        return res.user
      } catch (e) {
        this.error = e.message || '注册失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    async sendSmsCode(phone) {
      this.error = null
      return callFunction('sendSmsCode', { phone })
    },
    async loginPhone(phone, code) {
      this.loading = true
      this.error = null
      try {
        const res = await callFunction('loginPhone', { phone, code })
        await this._establishSession(res)
        return res.user
      } catch (e) {
        this.error = e.message || '验证码登录失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    // 服务端一律以会话（TCB_UUID）识别用户，客户端无需也不应传 uid
    async fetchProfile() {
      const res = await callFunction('getProfile', {})
      this.profile = res.user
      return res.user
    },
    async updateProfile(patch) {
      const res = await callFunction('updateProfile', { patch })
      this.profile = res.user
      return res.user
    },
    logout() {
      this.token = ''
      this.profile = null
      clearToken()
    }
  }
})
