<template>
  <view class="page-container">
    <view class="mine-content">
      <view class="user-card">
        <view class="user-card-inner" @tap="openEditModal">
          <view class="user-avatar">
            <image v-if="user.hasLogin && user.avatarUrl" :src="user.avatarUrl" mode="aspectFill"></image>
            <text v-else>👤</text>
          </view>
          <view class="user-info">
            <view class="user-name">{{ user.hasLogin ? user.nickName : '点击登录' }}</view>
            <view class="user-desc">{{ userDesc }}</view>
          </view>
          <text class="user-arrow">›</text>
        </view>
      </view>

      <view class="stats-grid">
        <view class="stats-card">
          <view class="stats-num">{{ stats.total }}</view>
          <view class="stats-label">累计写信</view>
        </view>
        <view class="stats-card">
          <view class="stats-num accent">{{ stats.sealed }}</view>
          <view class="stats-label">封印中</view>
        </view>
        <view class="stats-card">
          <view class="stats-num green">{{ stats.delivered }}</view>
          <view class="stats-label">待拆封</view>
        </view>
      </view>

      <view class="menu-list">
        <view class="menu-item" @tap="goCreate" v-if="!user.isAdmin">
          <text class="menu-icon">✍️</text>
          <text class="menu-text">写一封新信笺</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-divider" v-if="!user.isAdmin"></view>
        <view class="menu-item" @tap="goToDrafts" v-if="!user.isAdmin">
          <text class="menu-icon">📋</text>
          <text class="menu-text">我的草稿</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-divider" v-if="!user.isAdmin"></view>
        <view class="menu-item tip" @tap="openTip">
          <text class="menu-icon">💝</text>
          <text class="menu-text">支持作者（打赏）</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-divider"></view>
        <view class="menu-item" @tap="clearData">
          <text class="menu-icon">🗑️</text>
          <text class="menu-text">清除演示数据</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-divider"></view>
        <view class="menu-item" @tap="resetData">
          <text class="menu-icon">📦</text>
          <text class="menu-text">重置演示数据</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-divider" v-if="user.hasLogin"></view>
        <view class="menu-item danger" v-if="user.hasLogin" @tap="logout">
          <text class="menu-icon">🚪</text>
          <text class="menu-text">退出登录</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <view class="about-section">
        <view class="about-title">时光信笺</view>
        <view class="about-desc">让每一段值得被记住的情感，都能穿越时间的河流。</view>
      </view>
    </view>

    <!-- 登录/注册弹窗 -->
    <view class="modal-mask" v-if="showLoginModal" @tap="closeLoginModal">
      <view class="modal-content login-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">{{ loginStep === 'register' ? '注册账号' : '账号登录' }}</text>
          <text class="modal-close" @tap="closeLoginModal">✕</text>
        </view>
        <view class="modal-body">
          <!-- 账号密码登录 -->
          <view v-if="loginStep === 'login'" class="login-form">
            <view class="profile-field">
              <text class="profile-label">账号</text>
              <input
                class="profile-input"
                type="text"
                v-model="accountForm.account"
                placeholder="请输入手机号或邮箱"
              />
            </view>
            <view class="profile-field">
              <text class="profile-label">密码</text>
              <input
                class="profile-input"
                type="password"
                v-model="accountForm.password"
                placeholder="请输入密码"
              />
            </view>
            <view class="form-link-wrap">
              <text class="form-link" @tap="switchToRegister">没有账号？立即注册</text>
            </view>
          </view>

          <!-- 注册 -->
          <view v-if="loginStep === 'register'" class="login-form">
            <view class="profile-field">
              <text class="profile-label">账号</text>
              <input
                class="profile-input"
                type="text"
                v-model="registerForm.account"
                placeholder="请输入手机号或邮箱"
              />
            </view>
            <view class="profile-field">
              <text class="profile-label">密码</text>
              <input
                class="profile-input"
                type="password"
                v-model="registerForm.password"
                placeholder="请设置密码（6-20位）"
              />
            </view>
            <view class="profile-field">
              <text class="profile-label">确认密码</text>
              <input
                class="profile-input"
                type="password"
                v-model="registerForm.confirmPassword"
                placeholder="请再次输入密码"
              />
            </view>
            <view class="form-link-wrap">
              <text class="form-link" @tap="switchToLogin">已有账号？立即登录</text>
            </view>
          </view>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closeLoginModal" @click="closeLoginModal">取消</view>
          <view class="modal-btn confirm" @tap="loginStep === 'register' ? doRegister : doAccountLogin" @click="loginStep === 'register' ? doRegister : doAccountLogin">
            {{ loginStep === 'register' ? '注册' : '登录' }}
          </view>
        </view>
      </view>
    </view>

    <!-- 编辑信息弹窗 -->
    <view class="modal-mask" v-if="showEditModal" @tap="closeEditModal">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">编辑个人信息</text>
          <text class="modal-close" @tap="closeEditModal">✕</text>
        </view>
        <view class="modal-body">
          <view class="avatar-section">
            <view class="avatar-choose-btn" @tap="chooseAvatar">
              <image v-if="editAvatar" :src="editAvatar" mode="aspectFill"></image>
              <text v-else>👤</text>
            </view>
            <view class="avatar-hint">点击选择图片</view>
          </view>
          <view class="profile-field">
            <text class="profile-label">昵称</text>
            <input
              class="profile-input"
              type="text"
              v-model="editNickName"
              placeholder="请输入昵称"
              maxlength="20"
              :focus="nickNameInputFocus"
              @tap="onNickNameTap"
              @blur="onNickNameBlur"
            />
          </view>
          <view class="profile-field">
            <text class="profile-label">邮箱 *</text>
            <input
              class="profile-input"
              type="text"
              v-model="editEmail"
              placeholder="写信/收信必需，请输入邮箱"
              maxlength="50"
            />
          </view>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closeEditModal">取消</view>
          <view class="modal-btn confirm" @tap="saveProfile">保存</view>
        </view>
      </view>
    </view>

    <TabBar current="mine"></TabBar>

    <TipModal></TipModal>
  </view>
</template>

<script>
import { loadLetters, loadUser, saveUser, deleteLetter, createLetter, MOCK_LETTERS } from '@/utils/storage.js'
import { useUserStore } from '@/store/user.js'
import { useTipStore } from '@/store/tip.js'
import TabBar from '@/components/TabBar.vue'
import TipModal from '@/components/TipModal.vue'

const MOCK_PREFIX = 'mock_'

export default {
  components: {
    TabBar,
    TipModal
  },
  data() {
    return {
      user: {
        nickName: '',
        avatarUrl: '',
        hasLogin: false
      },
      tipStore: useTipStore(),
      stats: {
        total: 0,
        sealed: 0,
        delivered: 0
      },
      showEditModal: false,
      editNickName: '',
      editAvatar: '',
      editEmail: '',
      nickNameInputFocus: false,
      // 登录相关
      showLoginModal: false,
      loginStep: 'login',
      accountForm: {
        account: '',
        password: ''
      },
      registerForm: {
        account: '',
        password: '',
        confirmPassword: ''
      }
    }
  },
  computed: {
    userDesc() {
      return this.user.hasLogin ? '点击修改个人信息' : '登录后可设置头像和昵称'
    }
  },
  onLoad(options) {
    if (options && options.action === 'login') {
      this.showLoginModal = true
      this.loginStep = 'login'
    }
  },
  onShow() {
    this.refreshData()
  },
  mounted() {
    this.bindLoginEvents()
  },
  watch: {
    showLoginModal(val) {
      if (val) {
        setTimeout(() => {
          this.bindLoginEvents()
        }, 100)
      }
    }
  },
  methods: {
    bindLoginEvents() {
      const confirmBtn = document.querySelector('.modal-btn.confirm')
      const cancelBtn = document.querySelector('.modal-btn.cancel')
      const switchToRegisterBtn = document.querySelector('.form-link')
      if (confirmBtn) {
        confirmBtn.removeEventListener('click', this.handleLoginClick)
        confirmBtn.addEventListener('click', this.handleLoginClick)
      }
      if (cancelBtn) {
        cancelBtn.removeEventListener('click', this.closeLoginModal)
        cancelBtn.addEventListener('click', this.closeLoginModal)
      }
    },
    handleLoginClick() {
      if (this.loginStep === 'register') {
        this.doRegister()
      } else {
        this.doAccountLogin()
      }
    },
    async refreshData() {
      this.user = loadUser()
      const letters = await loadLetters()
      // 管理员清空信笺数据
      if (this.user && this.user.isAdmin) {
        this.stats = { total: 0, sealed: 0, delivered: 0 }
        return
      }
      const stats = { total: letters.length, sealed: 0, delivered: 0 }
      letters.forEach(l => {
        if (l.status === 'sealed' || l.status === 'delivered') {
          stats[l.status]++
        }
      })
      this.stats = stats
    },
    openEditModal() {
      if (!this.user.hasLogin) {
        this.showLoginModal = true
        this.loginStep = 'login'
        return
      }
      this.editNickName = this.user.nickName || '时光旅人'
      this.editAvatar = this.user.avatarUrl
      this.editEmail = this.user.email || ''
      this.showEditModal = true
    },
    closeEditModal() {
      this.showEditModal = false
    },
    closeLoginModal() {
      this.showLoginModal = false
      this.loginStep = 'login'
      this.accountForm = { account: '', password: '' }
      this.registerForm = { account: '', password: '', confirmPassword: '' }
    },
    switchToRegister() {
      this.loginStep = 'register'
      this.accountForm = { account: '', password: '' }
    },
    switchToLogin() {
      this.loginStep = 'login'
      this.registerForm = { account: '', password: '', confirmPassword: '' }
    },
    async doAccountLogin() {
      const { account, password } = this.accountForm
      if (!account.trim() || !password.trim()) {
        uni.showToast({
          title: '请填写账号和密码',
          icon: 'none'
        })
        return
      }
      try {
        const userStore = useUserStore()
        const user = await userStore.login(account.trim(), password)
        const sessionUser = { ...user, hasLogin: true }
        saveUser(sessionUser)
        this.user = sessionUser
        this.showLoginModal = false
        this.accountForm = { account: '', password: '' }
        uni.showToast({
          title: '登录成功',
          icon: 'success'
        })
      } catch (e) {
        uni.showToast({
          title: (e && e.message) || '登录失败',
          icon: 'none'
        })
      }
    },
    async doRegister() {
      const { account, password, confirmPassword } = this.registerForm
      if (!account.trim() || !password.trim() || !confirmPassword.trim()) {
        uni.showToast({
          title: '请填写完整信息',
          icon: 'none'
        })
        return
      }
      // 检查密码长度
      if (password.length < 6 || password.length > 20) {
        uni.showToast({
          title: '密码长度应在6-20位',
          icon: 'none'
        })
        return
      }
      // 检查密码是否一致
      if (password !== confirmPassword) {
        uni.showToast({
          title: '两次输入的密码不一致',
          icon: 'none'
        })
        return
      }
      try {
        const userStore = useUserStore()
        const user = await userStore.register({ account: account.trim(), password })
        const sessionUser = { ...user, hasLogin: true }
        saveUser(sessionUser)
        this.user = sessionUser
        this.showLoginModal = false
        this.registerForm = { account: '', password: '', confirmPassword: '' }
        uni.showModal({
          title: '注册成功',
          content: '写信与收信都需要邮箱验证，请先在「我的」页面补充邮箱信息（点击头像/昵称打开资料编辑，填写邮箱后点"保存"）。',
          showCancel: false,
          confirmText: '去补充'
        })
      } catch (e) {
        uni.showToast({
          title: (e && e.message) || '注册失败',
          icon: 'none'
        })
      }
    },
    onNickNameTap() {
      this.nickNameInputFocus = true
    },
    onNickNameBlur() {
      this.nickNameInputFocus = false
    },
    chooseAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.editAvatar = res.tempFilePaths[0]
        }
      })
    },
    async saveProfile() {
      const nickName = this.editNickName.trim()
      if (!nickName) {
        uni.showToast({
          title: '请输入昵称',
          icon: 'none'
        })
        return
      }
      if (nickName.length < 2 || nickName.length > 20) {
        uni.showToast({
          title: '昵称长度应在2-20个字符',
          icon: 'none'
        })
        return
      }
      // 邮箱是首发信笺的重要凭证：必填
      const email = this.editEmail.trim()
      if (!email) {
        uni.showToast({
          title: '请输入邮箱（写信/收信必需）',
          icon: 'none'
        })
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        uni.showToast({
          title: '请输入正确的邮箱',
          icon: 'none'
        })
        return
      }
      try {
        // 云端持久化（真实模式），返回最新用户档
        const userStore = useUserStore()
        const updated = await userStore.updateProfile({
          nickName,
          avatarUrl: this.editAvatar,
          email
        })
        // 用 merge 而非覆盖：避免后端返回结构异常（数组/缺字段）时把现有
        // nickName/email/role/_id 等关键字段吞掉。
        const incoming = (updated && !Array.isArray(updated)) ? updated : {}
        const merged = { ...this.user, ...incoming, hasLogin: true }
        saveUser(merged)
        this.user = merged
        this.showEditModal = false
        uni.showToast({
          title: '保存成功',
          icon: 'success'
        })
      } catch (e) {
        uni.showToast({
          title: (e && e.message) || '保存失败',
          icon: 'none'
        })
      }
    },
    goCreate() {
      if (this.user.isAdmin) {
        uni.showToast({ title: '管理员无法访问写信功能', icon: 'none' })
        return
      }
      if (!this.user.hasLogin) {
        uni.showModal({
          title: '提示',
          content: '请先登录后再写信',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              this.openEditModal()
            }
          }
        })
        return
      }
      uni.navigateTo({
        url: '/pages/create/create'
      })
    },
    goToDrafts() {
      if (this.user.isAdmin) {
        uni.showToast({ title: '管理员无法访问草稿功能', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: '/pages/drafts/drafts'
      })
    },
    openTip() {
      this.tipStore.open()
    },
    async clearData() {
      uni.showModal({
        title: '确认清除',
        content: '确定要清除所有演示信笺吗？你创建的信笺不会受影响。',
        success: async (res) => {
          if (res.confirm) {
            const letters = await loadLetters()
            for (const l of letters) {
              if (String(l._id).indexOf(MOCK_PREFIX) === 0) {
                try { await deleteLetter(l._id) } catch (e) {}
              }
            }
            await this.refreshData()
            uni.showToast({
              title: '演示数据已清除',
              icon: 'success'
            })
          }
        }
      })
    },
    async resetData() {
      uni.showModal({
        title: '确认重置',
        content: '确定要重置演示信笺吗？你创建的信笺不会受影响。',
        success: async (res) => {
          if (res.confirm) {
            const letters = await loadLetters()
            for (const l of letters) {
              if (String(l._id).indexOf(MOCK_PREFIX) === 0) {
                try { await deleteLetter(l._id) } catch (e) {}
              }
            }
            for (const m of MOCK_LETTERS) {
              try { await createLetter(JSON.parse(JSON.stringify(m))) } catch (e) {}
            }
            await this.refreshData()
            uni.showToast({
              title: '演示数据已重置',
              icon: 'success'
            })
          }
        }
      })
    },
    logout() {
      uni.showModal({
        title: '退出登录',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            const existingUser = loadUser() || {}
            const d = {
              ...existingUser,
              hasLogin: false
            }
            saveUser(d)
            this.user = { ...d }
            uni.showToast({
              title: '已退出登录',
              icon: 'success'
            })
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.menu-item.tip .menu-text {
  color: #D4763C;
  font-weight: 600;
}
</style>
