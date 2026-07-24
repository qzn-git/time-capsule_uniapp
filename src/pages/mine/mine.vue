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
        <!-- 微信登录 -->
        <view class="wechat-login-wrap">
          <view class="wechat-divider">
            <text>或</text>
          </view>
          <view class="wechat-btn" @tap="loginByWechat">
            <text class="wechat-icon">💬</text>
            <text>微信扫码登录</text>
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
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closeEditModal">取消</view>
          <view class="modal-btn confirm" @tap="saveProfile">保存</view>
        </view>
      </view>
    </view>

    <TabBar current="mine"></TabBar>
  </view>
</template>

<script>
import { loadLetters, saveLetters, loadUser, saveUser, checkAdmin, verifyAdmin, addUser } from '@/utils/storage.js'
import TabBar from '@/components/TabBar.vue'

const MOCK_PREFIX = 'mock_'

const MOCK_LETTERS = [
  {
    _id: 'mock_1',
    title: '给三年后的自己',
    content: '现在的你正在为一个叫"时光信笺"的项目熬夜写代码，窗外的星星很亮，电脑屏幕映照着你疲惫却坚定的脸庞。不知道三年后的你是否还在做这件事，是否已经把它变成了一个真实的产品，被很多人使用和喜爱。不管怎样，此刻的你很充实，也很幸福。希望三年后的你，依然保持着这份对生活的热诚，眼里依然有光。',
    deliveryTime: '2029-07-14T08:00:00Z',
    status: 'sealed',
    createdAt: '2026-07-14T08:00:00Z',
    openedAt: null,
    templateId: 'classic',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_4',
    title: '结婚十周年快乐',
    content: '亲爱的，今晚在婚礼上你哭得像个孩子，我笑着帮你擦眼泪，心里却也酸酸的。十年后的今天，希望我们还是现在这个样子——吵吵闹闹却又离不开彼此。那时候我们的孩子应该已经上小学了吧，希望我们依然能抽出时间单独旅行，重温恋爱时的美好。',
    recipient: { type: 'lover' },
    deliveryTime: '2036-07-14T20:00:00Z',
    status: 'sealed',
    createdAt: '2026-07-14T20:00:00Z',
    openedAt: null,
    templateId: 'warm',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_2',
    title: '写给宝宝的三岁生日',
    content: '亲爱的宝贝，写这封信的时候你刚刚来到这个世界，小小的、暖暖的，躺在我的怀里睡得很香。三年过去了，你现在会跑会跳，会叫妈妈了。妈妈不奢望你以后有多大的出息，只希望你健康、快乐，拥有一个无忧无虑的童年。爸爸妈妈永远爱你。',
    recipient: { nickname: '宝宝' },
    deliveryTime: '2026-07-14T08:00:00Z',
    status: 'delivered',
    createdAt: '2023-07-14T08:00:00Z',
    openedAt: null,
    templateId: 'pink',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_5',
    title: '考研前一天晚上',
    content: '明天就要考研了。今晚翻来覆去睡不着，索性起来写封信。这一年来，你放弃了很多娱乐，每天早出晚归，图书馆的座位见证了你的努力。不管结果如何，你已经很棒了。给一年后的自己——加油，你可以的！',
    recipient: { type: 'self' },
    deliveryTime: '2026-07-14T23:30:00Z',
    status: 'delivered',
    createdAt: '2025-12-25T23:30:00Z',
    openedAt: null,
    templateId: 'ocean',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_3',
    title: '毕业那天的未说出口的话',
    content: '老王，毕业那天我其实想跟你说很多话，但当时忙乱又感伤，什么都没说出口。四年的大学时光，我们一起逃课、一起熬夜复习、一起追过同一个女孩。那些日子真的很美好。有空聚聚吧，我请客，老地方见。',
    recipient: { nickname: '老王' },
    deliveryTime: '2024-06-28T22:00:00Z',
    status: 'delivered',
    createdAt: '2023-06-28T22:00:00Z',
    openedAt: '2024-06-28T22:15:00Z',
    templateId: 'green',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_6',
    title: '离家前一天写给爸妈',
    content: '爸妈，明天我就要坐火车去深圳了。有些话当面说不出口，就写在这里吧。这些年你们辛苦了，把我养大，供我读书。到了那边我会照顾好自己的，每周都会给家里打电话。你们也要保重身体，不要太辛苦了。',
    recipient: { nickname: '爸妈' },
    deliveryTime: '2024-03-01T01:20:00Z',
    status: 'delivered',
    createdAt: '2023-08-30T01:20:00Z',
    openedAt: '2024-03-01T01:50:00Z',
    templateId: 'vintage',
    isPublic: true,
    replies: []
  },
]

export default {
  components: {
    TabBar
  },
  data() {
    return {
      user: {
        nickName: '',
        avatarUrl: '',
        hasLogin: false
      },
      stats: {
        total: 0,
        sealed: 0,
        delivered: 0
      },
      showEditModal: false,
      editNickName: '',
      editAvatar: '',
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
    refreshData() {
      this.user = loadUser()
      const letters = loadLetters()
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
    loginByWechat() {
      uni.showLoading({ title: '登录中...' })
      uni.login({
        provider: 'weixin',
        success: (loginRes) => {
          // 模拟获取用户信息
          setTimeout(() => {
            uni.hideLoading()
            const existingUser = loadUser() || {}
            const mockUser = {
              ...existingUser,
              nickName: existingUser.nickName || '微信用户' + Math.floor(Math.random() * 10000),
              avatarUrl: existingUser.avatarUrl || '',
              hasLogin: true,
              isAdmin: false,
              phone: existingUser.phone || '',
              email: existingUser.email || ''
            }
            saveUser(mockUser)
            this.user = { ...mockUser }
            this.showLoginModal = false
            uni.showToast({
              title: '登录成功',
              icon: 'success'
            })
          }, 1000)
        },
        fail: () => {
          uni.hideLoading()
          uni.showToast({
            title: '登录失败',
            icon: 'none'
          })
        }
      })
    },
    doAccountLogin() {
      console.log('doAccountLogin called', this.accountForm)
      const { account, password } = this.accountForm
      if (!account.trim() || !password.trim()) {
        uni.showToast({
          title: '请填写账号和密码',
          icon: 'none'
        })
        return
      }
      console.log('account:', account.trim(), 'password:', password)
      // 管理员账号校验
      if (checkAdmin(account.trim())) {
        console.log('admin account detected')
        if (!verifyAdmin(account.trim(), password)) {
          console.log('admin password wrong')
          uni.showToast({
            title: '管理员密码错误',
            icon: 'none'
          })
          return
        }
        console.log('admin login success')
        const existingUser = loadUser() || {}
        const isPhone = /^1[3-9]\d{9}$/.test(account.trim())
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.trim())
        const mockUser = {
          ...existingUser,
          nickName: existingUser.nickName || '管理员',
          avatarUrl: existingUser.avatarUrl || '',
          hasLogin: true,
          isAdmin: true,
          phone: existingUser.phone || (isPhone ? account.trim() : ''),
          email: existingUser.email || (isEmail ? account.trim() : '')
        }
        saveUser(mockUser)
        this.user = { ...mockUser }
        this.showLoginModal = false
        this.accountForm = { account: '', password: '' }
        uni.showToast({
          title: '管理员登录成功',
          icon: 'success'
        })
        return
      }
      // 检查账号格式
      const isPhone = /^1[3-9]\d{9}$/.test(account.trim())
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.trim())
      // 模拟登录验证
      const savedAccount = uni.getStorageSync('registered_account')
      const savedPassword = uni.getStorageSync('registered_password')
      if (savedAccount && savedAccount === account.trim() && savedPassword === password) {
        const existingUser = loadUser() || {}
        const mockUser = {
          ...existingUser,
          nickName: existingUser.nickName || (isPhone ? '用户' + account.slice(-4) : account.split('@')[0]),
          avatarUrl: existingUser.avatarUrl || '',
          hasLogin: true,
          isAdmin: false,
          phone: existingUser.phone || (isPhone ? account.trim() : ''),
          email: existingUser.email || (isEmail ? account.trim() : '')
        }
        saveUser(mockUser)
        this.user = { ...mockUser }
        this.showLoginModal = false
        this.accountForm = { account: '', password: '' }
        uni.showToast({
          title: '登录成功',
          icon: 'success'
        })
      } else {
        // 演示模式：允许任意账号密码登录
        const existingUser = loadUser() || {}
        const mockUser = {
          ...existingUser,
          nickName: existingUser.nickName || (isPhone ? '用户' + account.slice(-4) : account.split('@')[0]),
          avatarUrl: existingUser.avatarUrl || '',
          hasLogin: true,
          isAdmin: false,
          phone: existingUser.phone || (isPhone ? account.trim() : ''),
          email: existingUser.email || (isEmail ? account.trim() : '')
        }
        saveUser(mockUser)
        this.user = { ...mockUser }
        this.showLoginModal = false
        this.accountForm = { account: '', password: '' }
        this.accountForm = { account: '', password: '' }
        uni.showToast({
          title: '登录成功',
          icon: 'success'
        })
      }
    },
    doRegister() {
      const { account, password, confirmPassword } = this.registerForm
      if (!account.trim() || !password.trim() || !confirmPassword.trim()) {
        uni.showToast({
          title: '请填写完整信息',
          icon: 'none'
        })
        return
      }
      // 禁止注册管理员账号
      if (checkAdmin(account.trim())) {
        uni.showToast({
          title: '该账号为系统保留账号',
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
      // 保存注册信息
      uni.setStorageSync('registered_account', account.trim())
      uni.setStorageSync('registered_password', password)
      // 自动登录
      const mockUser = {
        nickName: isPhone ? '用户' + account.slice(-4) : account.split('@')[0],
        avatarUrl: '',
        hasLogin: true,
        isAdmin: false,
        phone: isPhone ? account.trim() : '',
        email: isEmail ? account.trim() : ''
      }
      saveUser(mockUser)
      this.user = { ...mockUser }
      // 注册后同步到用户管理列表
      addUser({
        nickName: mockUser.nickName,
        avatarUrl: '👤',
        phone: mockUser.phone || '',
        email: mockUser.email || '',
        isAdmin: false,
        role: 'user',
        status: 'active'
      })
      this.showLoginModal = false
      this.registerForm = { account: '', password: '', confirmPassword: '' }
      uni.showToast({
        title: '注册成功',
        icon: 'success'
      })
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
    saveProfile() {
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
      const newUser = {
        nickName: nickName,
        avatarUrl: this.editAvatar,
        hasLogin: true
      }
      saveUser(newUser)
      this.user = { ...newUser }
      this.showEditModal = false
      uni.showToast({
        title: '保存成功',
        icon: 'success'
      })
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
    clearData() {
      uni.showModal({
        title: '确认清除',
        content: '确定要清除所有演示信笺吗？你创建的信笺不会受影响。',
        success: (res) => {
          if (res.confirm) {
            const letters = loadLetters().filter(l => l._id.indexOf(MOCK_PREFIX) !== 0)
            saveLetters(letters)
            this.refreshData()
            uni.showToast({
              title: '演示数据已清除',
              icon: 'success'
            })
          }
        }
      })
    },
    resetData() {
      uni.showModal({
        title: '确认重置',
        content: '确定要重置演示信笺吗？你创建的信笺不会受影响。',
        success: (res) => {
          if (res.confirm) {
            const userLetters = loadLetters().filter(l => l._id.indexOf(MOCK_PREFIX) !== 0)
            const fresh = JSON.parse(JSON.stringify(MOCK_LETTERS))
            const all = fresh.concat(userLetters)
            saveLetters(all)
            this.refreshData()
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
</style>
