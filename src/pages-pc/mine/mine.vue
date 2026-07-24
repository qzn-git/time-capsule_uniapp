<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav ref="pcNavRef" current="mine" @open-login="openLoginModal"></PcNav>
    <view class="mine-content" :class="{ 'content-hidden': showLoginModal }">
      <view class="profile-section">
        <view class="profile-card">
          <view class="profile-header">
            <view class="profile-title">个人信息</view>
            <view class="profile-subtitle">管理你的头像和联系方式</view>
          </view>
          <view class="profile-form" v-if="user.hasLogin">
            <view class="form-item avatar-item">
              <text class="form-label">头像</text>
              <view class="avatar-edit-wrap">
                <view class="user-avatar-large" @tap="chooseAvatar">
                  <image v-if="user.avatarUrl && user.avatarUrl.startsWith('http')" :src="user.avatarUrl" mode="aspectFill"></image>
                  <text v-else-if="user.avatarUrl">{{ user.avatarUrl }}</text>
                  <text v-else>👤</text>
                </view>
                <text class="avatar-edit-hint" @tap="chooseAvatar">点击上传头像</text>
                <text class="avatar-divider">|</text>
                <text class="avatar-edit-hint default-hint" @tap="toggleDefaultAvatars">选择默认头像</text>
              </view>
            </view>
            <view class="form-item default-avatars-item" v-if="showDefaultAvatars">
              <text class="form-label"></text>
              <view class="default-avatars">
                <view
                  v-for="(avatar, index) in defaultAvatars"
                  :key="index"
                  class="default-avatar"
                  :class="{ active: editAvatar === avatar }"
                  @tap="selectDefaultAvatar(avatar)"
                >
                  <text class="default-avatar-emoji">{{ avatar }}</text>
                </view>
              </view>
            </view>
            <view class="form-item">
              <text class="form-label">昵称</text>
              <input
                class="form-input"
                type="text"
                v-model="editNickName"
                placeholder="请输入昵称"
                maxlength="20"
              />
            </view>
            <view class="form-item">
              <text class="form-label">手机号</text>
              <input
                class="form-input"
                type="number"
                v-model="editPhone"
                placeholder="请输入手机号"
                maxlength="11"
              />
            </view>
            <view class="form-item">
              <text class="form-label">邮箱</text>
              <input
                class="form-input"
                type="text"
                v-model="editEmail"
                placeholder="请输入邮箱"
                maxlength="50"
              />
            </view>
            <view class="form-actions">
              <view class="form-btn save" @tap="saveProfile">保存修改</view>
            </view>
          </view>
          <view class="profile-login-tip" v-else>
            <view class="tip-icon">🔒</view>
            <view class="tip-text">登录后即可编辑个人信息</view>
            <view class="form-btn login" @tap="openLoginModal">去登录</view>
          </view>
        </view>
      </view>

    </view>

    <PcFooter></PcFooter>

    <!-- 信笺预览弹窗 -->
    <view class="letter-preview-mask" v-if="showPreviewModal && previewLetter" @click="closePreviewModal">
      <view class="letter-preview-modal" @click.stop>
        <view class="preview-modal-header">
          <text class="preview-modal-download" @click="saveLetterImage">⬇</text>
          <text class="preview-modal-close" @click="closePreviewModal">✕</text>
        </view>
        <view class="preview-modal-body">
          <view class="preview-letter-paper" ref="letterPaper" :class="'paper-' + (previewLetter.templateId || 'classic')">
            <view class="preview-recipient">
              <text class="preview-recipient-label">致</text>
              <text class="preview-recipient-name">{{ getRecipientName(previewLetter) }}</text>
              <text>：</text>
            </view>
            <view class="preview-content">
              <rich-text v-if="previewLetter.content" :nodes="previewLetter.content"></rich-text>
              <text v-else class="preview-empty">（信笺内容为空）</text>
            </view>
            <view class="preview-signature">
              <view class="preview-signature-row">
                <view v-if="previewLetter.seal && previewLetter.seal !== 'none'" class="preview-seal-overlay" :class="'seal-color-' + previewLetter.seal">
                  <text class="preview-seal-icon">{{ getSealIcon(previewLetter.seal) }}</text>
                </view>
                <view class="preview-signature-name">{{ getSenderName(previewLetter) }}</view>
              </view>
              <view class="preview-signature-date">写于 {{ formatDateShort(previewLetter.createdAt) }}<text v-if="previewLetter.location"> · {{ previewLetter.location }}</text></view>
              <view class="preview-signature-sendto">寄往 {{ formatDateShort(previewLetter.deliveryTime) }}</view>
            </view>
          </view>
        </view>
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

  </view>
</template>

<script>
import { loadLetters, saveLetters, loadUser, saveUser, checkAdmin, verifyAdmin, addUser } from '@/utils/storage.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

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
  }
]

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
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
      // 个人信息编辑
      editNickName: '',
      editPhone: '',
      editEmail: '',
      editAvatar: '',
      showDefaultAvatars: false,
      defaultAvatars: ['👤', '👨‍💼', '👩‍💼', '🧑‍💻', '🌸'],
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
      },
      // 信笺相关
      userLetters: [],
      letterFilter: 'all',
      showPreviewModal: false,
      previewLetter: null
    }
  },
  computed: {
    userDesc() {
      return this.user.hasLogin ? '点击修改个人信息' : '登录后可设置头像和昵称'
    },
    filteredUserLetters() {
      if (this.letterFilter === 'all') {
        return this.userLetters
      }
      return this.userLetters.filter(l => l.status === this.letterFilter)
    }
  },
  watch: {
    user: {
      immediate: true,
      handler(val) {
        if (val && val.hasLogin) {
          this.editNickName = val.nickName || ''
          this.editPhone = val.phone || ''
          this.editEmail = val.email || ''
          this.editAvatar = val.avatarUrl || ''
        }
      }
    },
    showLoginModal(val) {
      if (val) {
        setTimeout(() => {
          this.bindLoginEvents()
        }, 100)
      }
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
    if (this.$refs.pcNavRef) {
      this.$refs.pcNavRef.loadUserData()
    }
  },
  mounted() {
    this.bindLoginEvents()
    this.loadTheme()
    this._themeHandler = (theme) => {
      this.currentTheme = theme
    }
    uni.$on('global-theme-changed', this._themeHandler)
  },
  beforeUnmount() {
    if (this._themeHandler) {
      uni.$off('global-theme-changed', this._themeHandler)
    }
  },
  methods: {
    loadTheme() {
      try {
        const savedTheme = uni.getStorageSync('time_capsule_theme')
        if (savedTheme) {
          this.currentTheme = savedTheme
        }
      } catch (e) {}
    },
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
        this.userLetters = []
        this.stats = { total: 0, sealed: 0, delivered: 0 }
        return
      }
      this.userLetters = letters.filter(l => l._id && !l._id.startsWith(MOCK_PREFIX))
      const stats = { total: letters.length, sealed: 0, delivered: 0 }
      letters.forEach(l => {
        if (l.status === 'sealed' || l.status === 'delivered') {
          stats[l.status]++
        }
      })
      this.stats = stats
    },
    setLetterFilter(filter) {
      this.letterFilter = filter
    },
    goToDrafts() {
      uni.navigateTo({
        url: '/pages-pc/drafts/drafts'
      })
    },
    goToCreate() {
      uni.navigateTo({
        url: '/pages-pc/create/create'
      })
    },
    goToDetail(id) {
      const letter = this.userLetters.find(l => l._id === id)
      if (letter) {
        this.previewLetter = letter
        this.showPreviewModal = true
      }
    },
    closePreviewModal() {
      this.showPreviewModal = false
      this.previewLetter = null
    },
    getRecipientName(letter) {
      if (letter.recipient && letter.recipient.nickname) {
        return letter.recipient.nickname
      }
      if (letter.recipient && letter.recipient.type) {
        const map = { self: '未来的自己', family: '亲人', friend: '朋友', lover: '爱人' }
        return map[letter.recipient.type] || '未来的自己'
      }
      return '未来的自己'
    },
    getSenderName(letter) {
      if (letter.sender && letter.sender.name) return letter.sender.name
      if (letter.senderName) return letter.senderName
      const user = loadUser()
      if (user && user.nickName) return user.nickName
    },
    getSealIcon(sealId) {
      const map = {
        time: '⏳',
        wax: '🔥',
        heart: '💝',
        flower: '🌸',
        star: '⭐',
        butterfly: '🦋',
        feather: '🪶',
        leaf: '🍂'
      }
      return map[sealId] || ''
    },
    async saveLetterImage() {
      try {
        uni.showLoading({ title: '生成中...' })
        const html2canvas = await this.loadHtml2canvas()
        const el = this.$refs.letterPaper
        const element = (el && el.$el) || el || document.querySelector('.letter-preview-modal .preview-letter-paper')
        if (!element || !(element instanceof HTMLElement)) {
          uni.hideLoading()
          uni.showToast({ title: '元素未找到', icon: 'none' })
          return
        }
        const canvas = await html2canvas(element, {
          backgroundColor: null,
          scale: 2,
          useCORS: true,
          logging: false
        })
        const dataUrl = canvas.toDataURL('image/png')
        const link = document.createElement('a')
        link.download = `时光信笺_${new Date().getTime()}.png`
        link.href = dataUrl
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        uni.hideLoading()
        uni.showToast({ title: '保存成功', icon: 'success' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '保存失败：' + (e.message || ''), icon: 'none', duration: 3000 })
        console.error('saveLetterImage error:', e)
      }
    },
    loadHtml2canvas() {
      if (window.html2canvas) return Promise.resolve(window.html2canvas)
      return new Promise((resolve, reject) => {
        const script = document.createElement('script')
        const cdnList = [
          'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
          'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
        ]
        let index = 0
        const tryLoad = () => {
          if (index >= cdnList.length) {
            uni.showToast({ title: '截图库加载失败，请检查网络', icon: 'none' })
            reject(new Error('html2canvas load failed'))
            return
          }
          script.src = cdnList[index++]
          script.onload = () => resolve(window.html2canvas)
          script.onerror = tryLoad
          document.head.appendChild(script)
        }
        tryLoad()
      })
    },
    formatDateShort(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
    },
    getStatusText(status) {
      const map = { sealed: '封印中', delivered: '待拆封' }
      return map[status] || status
    },
    getTimeInfo(letter) {
      if (letter.status === 'sealed') {
        const now = new Date()
        const delivery = new Date(letter.deliveryTime)
        const diff = delivery.getTime() - now.getTime()
        const days = Math.floor(diff / (1000 * 60 * 60 * 24))
        const years = Math.floor(days / 365)
        const remainingDays = days % 365
        if (years > 0) {
          return `还有${years}年${remainingDays}天解锁`
        }
        return `还有${days}天解锁`
      } else {
        return letter.openedAt ? '拆封于' + this.formatDateShort(letter.openedAt) : '待拆封'
      }
    },
    getPreview(content) {
      if (!content) return ''
      return content.substring(0, 60) + '...'
    },

    closeLoginModal() {
      this.showLoginModal = false
      this.loginStep = 'login'
      this.accountForm = { account: '', password: '' }
      this.registerForm = { account: '', password: '', confirmPassword: '' }
    },
    openLoginModal() {
      this.showLoginModal = true
      this.loginStep = 'login'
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
            const mockUser = {
              nickName: '微信用户' + Math.floor(Math.random() * 10000),
              avatarUrl: '',
              hasLogin: true,
              isAdmin: false,
              phone: '',
              email: ''
            }
            saveUser(mockUser)
            this.user = { ...mockUser }
            this.showLoginModal = false
            if (this.$refs.pcNavRef) {
              this.$refs.pcNavRef.loadUserData()
            }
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
        const isPhone = /^1[3-9]\d{9}$/.test(account.trim())
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.trim())
        const mockUser = {
          nickName: '管理员',
          avatarUrl: '',
          hasLogin: true,
          isAdmin: true,
          phone: isPhone ? account.trim() : '',
          email: isEmail ? account.trim() : ''
        }
        saveUser(mockUser)
        this.user = { ...mockUser }
        this.showLoginModal = false
        this.accountForm = { account: '', password: '' }
        if (this.$refs.pcNavRef) {
          this.$refs.pcNavRef.loadUserData()
        }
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
      const existingUser = loadUser()
      const isRegistered = savedAccount && savedAccount === account.trim() && savedPassword === password
      const baseUser = {
        hasLogin: true,
        isAdmin: false,
        phone: isPhone ? account.trim() : (existingUser.phone || ''),
        email: isEmail ? account.trim() : (existingUser.email || '')
      }
      if (isRegistered) {
        // 已注册用户：保留已保存的个人信息
        const mockUser = {
          ...baseUser,
          nickName: existingUser.nickName || (isPhone ? '用户' + account.slice(-4) : account.split('@')[0]),
          avatarUrl: existingUser.avatarUrl || ''
        }
        saveUser(mockUser)
        this.user = { ...mockUser }
      } else {
        // 演示模式：允许任意账号密码登录
        const mockUser = {
          ...baseUser,
          nickName: existingUser.nickName || (isPhone ? '用户' + account.slice(-4) : account.split('@')[0]),
          avatarUrl: existingUser.avatarUrl || ''
        }
        saveUser(mockUser)
        this.user = { ...mockUser }
      }
      this.showLoginModal = false
      this.accountForm = { account: '', password: '' }
      if (this.$refs.pcNavRef) {
        this.$refs.pcNavRef.loadUserData()
      }
      uni.showToast({
        title: '登录成功',
        icon: 'success'
      })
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
      // 检查账号不能为空
      if (!account.trim()) {
        uni.showToast({
          title: '请输入账号',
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
      // 检查账号格式
      const isPhone = /^1[3-9]\d{9}$/.test(account.trim())
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.trim())
      // 保存注册信息
      uni.setStorageSync('registered_account', account.trim())
      uni.setStorageSync('registered_password', password)
      // 自动登录
      const mockUser = {
        nickName: isPhone ? '用户' + account.slice(-4) : (isEmail ? account.split('@')[0] : account.trim()),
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
        avatarUrl: mockUser.avatarUrl || '👤',
        phone: mockUser.phone || '',
        email: mockUser.email || '',
        isAdmin: false,
        role: 'user',
        status: 'active'
      })
      this.showLoginModal = false
      this.registerForm = { account: '', password: '', confirmPassword: '' }
      if (this.$refs.pcNavRef) {
        this.$refs.pcNavRef.loadUserData()
      }
      uni.showToast({
        title: '注册成功',
        icon: 'success'
      })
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
    toggleDefaultAvatars() {
      this.showDefaultAvatars = !this.showDefaultAvatars
    },
    selectDefaultAvatar(avatar) {
      this.editAvatar = avatar
      this.user.avatarUrl = avatar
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
      const phone = this.editPhone.trim()
      if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
        uni.showToast({
          title: '请输入正确的手机号',
          icon: 'none'
        })
        return
      }
      const email = this.editEmail.trim()
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        uni.showToast({
          title: '请输入正确的邮箱',
          icon: 'none'
        })
        return
      }
      const newUser = {
        nickName: nickName,
        avatarUrl: this.editAvatar,
        hasLogin: true,
        isAdmin: this.user.isAdmin,
        phone: phone,
        email: email
      }
      saveUser(newUser)
      this.user = { ...newUser }
      if (this.$refs.pcNavRef) {
        this.$refs.pcNavRef.loadUserData()
      }
      uni.showToast({
        title: '保存成功',
        icon: 'success'
      })
    },
    goCreate() {
      if (!this.user.hasLogin) {
        uni.showModal({
          title: '提示',
          content: '请先登录后再写信',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              this.openLoginModal()
            }
          }
        })
        return
      }
      uni.navigateTo({
        url: '/pages-pc/create/create'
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
            const existingUser = loadUser()
            const d = {
              ...existingUser,
              hasLogin: false,
              isAdmin: false
            }
            saveUser(d)
            this.user = { ...d }
            if (this.$refs.pcNavRef) {
              this.$refs.pcNavRef.loadUserData()
            }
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
/* 手机端恢复原样式 */
@media (max-width: 768px) {
  .mine-content {
    padding: 0 !important;
    margin: 0 !important;
    max-width: none !important;
  }

  .user-card {
    display: block !important;
    padding: 0 !important;
    background: transparent !important;
    margin: 0 !important;
    box-sizing: border-box !important;
  }

  .user-card-inner {
    display: flex !important;
    align-items: center !important;
    padding: 60rpx 32rpx 40rpx !important;
    background: linear-gradient(170deg, #FFFAF3 0%, #FFF3E4 100%) !important;
    gap: 28rpx !important;
    box-sizing: border-box !important;
  }

  /* 移动端登录弹窗样式 */
  .form-link-wrap {
    text-align: center;
    padding: 16rpx 0;
  }

  .form-link {
    color: #D4763C;
    font-size: 0.85rem;
  }

  .wechat-login-wrap {
    padding: 0 24rpx 20rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .wechat-divider {
    display: flex;
    align-items: center;
    width: 100%;
    margin-bottom: 12rpx;
    color: #C4B5A0;
    font-size: 0.75rem;
  }

  .wechat-divider::before,
  .wechat-divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #E8DFD0;
  }

  .wechat-divider text {
    padding: 0 16rpx;
  }

  .wechat-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    padding: 14rpx 24rpx;
    background: linear-gradient(135deg, #f0f9eb 0%, #e6f7e6 100%);
    border: 1px solid #07C160;
    border-radius: 12rpx;
    color: #07C160;
    font-size: 0.85rem;
    font-weight: 600;
    width: 100%;
    box-sizing: border-box;
  }

  .wechat-icon {
    font-size: 1.1rem;
  }
}

@media (min-width: 769px) {
  .page-container {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    background: #F5EFE6 !important;
    z-index: 100 !important;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    display: flex !important;
    flex-direction: column !important;
    min-height: 0 !important;
    padding-bottom: 0 !important;
    box-sizing: border-box !important;
  }

  .mine-content {
    flex: 1 0 auto;
    max-width: 600px;
    margin: 0 auto;
    padding: 24px 40rpx 60px;
    width: 100%;
    box-sizing: border-box;
    position: relative;
    z-index: 1;
  }

  .mine-content.content-hidden {
    visibility: hidden;
  }

  .profile-section {
    margin-bottom: 32px;
  }

  .profile-card {
    background: #FFFAF3;
    border-radius: 20px;
    padding: 32px;
    box-shadow: 0 8px 32px rgba(45, 27, 14, 0.08);
  }

  .profile-header {
    margin-bottom: 28px;
  }

  .profile-title {
    font-size: 1.25rem;
    font-weight: 700;
    color: #2D1B0E;
    margin-bottom: 6px;
  }

  .profile-subtitle {
    font-size: 0.85rem;
    color: #8B7355;
  }

  .profile-form {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .form-item {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .form-item.avatar-item {
    flex-direction: row;
    align-items: center;
    gap: 20px;
  }

  .form-label {
    font-size: 0.9rem;
    color: #5C4A3A;
    font-weight: 500;
    min-width: 60px;
  }

  .form-input {
    padding: 14px 18px;
    border: 1px solid #E8DFD0;
    border-radius: 12px;
    background: #fff;
    font-size: 0.95rem;
    color: #2D1B0E;
    transition: all 0.2s;
  }

  .form-input:focus {
    outline: none;
    border-color: #D4763C;
    box-shadow: 0 0 0 3px rgba(212, 118, 60, 0.1);
  }

  .avatar-edit-wrap {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .user-avatar-large {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(135deg, #FFFAF3 0%, #FFF3E4 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2rem;
    overflow: hidden;
    cursor: pointer;
    border: 2px solid rgba(212, 118, 60, 0.2);
    transition: all 0.2s;
  }

  .user-avatar-large:hover {
    transform: scale(1.05);
    border-color: rgba(212, 118, 60, 0.4);
  }

  .user-avatar-large image {
    width: 100%;
    height: 100%;
    border-radius: 50%;
  }

  .avatar-edit-hint {
    font-size: 0.85rem;
    color: #D4763C;
    cursor: pointer;
    transition: all 0.2s;
  }

  .avatar-edit-hint:hover {
    text-decoration: underline;
  }

  .avatar-divider {
    color: #C4B5A0;
    font-size: 0.8rem;
    margin: 0 4px;
  }

  .default-hint {
    color: #8B7355;
  }

  .default-hint:hover {
    color: #D4763C;
  }

  .default-avatars-item {
    margin-top: -8px;
  }

  .default-avatars {
    display: flex;
    gap: 16px;
  }

  .default-avatar {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border: 2px solid transparent;
    transition: all 0.2s;
    background: #FFF3E4;
  }

  .default-avatar:hover {
    transform: scale(1.08);
    background: #FFE8D0;
  }

  .default-avatar.active {
    border-color: #D4763C;
    box-shadow: 0 0 0 3px rgba(212, 118, 60, 0.15);
    background: #FFE8D0;
  }

  .default-avatar-emoji {
    font-size: 1.8rem;
    line-height: 1;
  }

  .form-actions {
    margin-top: 8px;
    text-align: center;
  }

  .form-btn {
    padding: 14px 28px;
    border-radius: 12px;
    font-size: 0.95rem;
    font-weight: 600;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
    display: inline-block;
  }

  .form-btn.save {
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
    box-shadow: 0 4px 16px rgba(212, 118, 60, 0.3);
  }

  .form-btn.save:hover {
    opacity: 0.9;
    transform: translateY(-2px);
  }

  .form-btn.login {
    background: rgba(212, 118, 60, 0.1);
    color: #D4763C;
    border: 1px solid rgba(212, 118, 60, 0.2);
  }

  .form-btn.login:hover {
    background: rgba(212, 118, 60, 0.15);
  }

  .profile-login-tip {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 32px 0;
    text-align: center;
  }

  .tip-icon {
    font-size: 2.5rem;
  }

  .tip-text {
    font-size: 0.95rem;
    color: #8B7355;
  }

  /* 登录弹窗样式 */
  .login-form {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
  }

  .form-link-wrap {
    text-align: center;
    padding: 8rpx 0;
  }

  .form-link {
    color: #D4763C;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .form-link:hover {
    text-decoration: underline;
  }

  .wechat-login-wrap {
    padding: 0 32rpx 32rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .wechat-divider {
    display: flex;
    align-items: center;
    width: 100%;
    margin-bottom: 20rpx;
    color: #C4B5A0;
    font-size: 0.8rem;
  }

  .wechat-divider::before,
  .wechat-divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #E8DFD0;
  }

  .wechat-divider text {
    padding: 0 24rpx;
  }

  .wechat-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 20rpx 40rpx;
    background: linear-gradient(135deg, #f0f9eb 0%, #e6f7e6 100%);
    border: 1px solid #07C160;
    border-radius: 12px;
    color: #07C160;
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    width: 100%;
  }

  .wechat-btn:hover {
    background: linear-gradient(135deg, #e6f7e6 0%, #d4f0d4 100%);
    transform: translateY(-2rpx);
    box-shadow: 0 4rpx 16rpx rgba(7, 193, 96, 0.2);
  }

  .wechat-icon {
    font-size: 1.2rem;
  }

  .quick-actions {
    margin-bottom: 20px;
  }

  .quick-action-card {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 24px;
    background: #FFFAF3;
    border-radius: 16px;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 16px rgba(45, 27, 14, 0.06);
  }

  .quick-action-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(45, 27, 14, 0.1);
  }

  .quick-action-card.draft-action {
    border-left: 4px solid #D4763C;
  }

  .quick-action-icon {
    font-size: 1.5rem;
    flex-shrink: 0;
  }

  .quick-action-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .quick-action-title {
    font-size: 0.95rem;
    font-weight: 600;
    color: #2D1B0E;
  }

  .quick-action-desc {
    font-size: 0.8rem;
    color: #8B7355;
  }

  .quick-action-arrow {
    font-size: 1.3rem;
    color: #C4B5A0;
    flex-shrink: 0;
  }

  .my-letters-section {
    margin-top: 32px;
  }

  .section-header {
    margin-bottom: 20px;
  }

  .section-label {
    font-size: 0.8rem;
    color: #D4763C;
    font-weight: 600;
    letter-spacing: 1px;
    text-transform: uppercase;
    margin-bottom: 6px;
    display: inline-block;
  }

  .section-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: #2D1B0E;
    margin: 0;
  }

  .pc-filter-bar {
    display: flex;
    gap: 12px;
    margin-bottom: 24px;
  }

  .pc-filter-tag {
    padding: 8px 20px;
    border-radius: 20px;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    background: rgba(45, 27, 14, 0.05);
    color: #8B7355;
  }

  .pc-filter-tag:hover {
    background: rgba(212, 118, 60, 0.1);
    color: #D4763C;
  }

  .pc-filter-tag.active {
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
    box-shadow: 0 4px 12px rgba(212, 118, 60, 0.3);
  }

  .pc-letter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 24rpx;
  }

  .pc-letter-card {
    background: white;
    border-radius: 20rpx;
    padding: 32rpx;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.3s;
    box-shadow: 0 4px 24px rgba(45, 27, 14, 0.06);
    border: 1px solid rgba(45, 27, 14, 0.06);
    min-height: 200px;
    display: flex;
    flex-direction: column;
  }

  .pc-letter-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 32px rgba(45, 27, 14, 0.12);
    border-color: rgba(212, 118, 60, 0.3);
  }

  .pc-letter-card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16rpx;
  }

  .pc-letter-title {
    font-size: 1.1rem;
    font-weight: 700;
    color: #2D1B0E;
    flex: 1;
    margin-right: 12rpx;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pc-status-tag {
    font-size: 0.75rem;
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-weight: 500;
    flex-shrink: 0;
  }

  .pc-status-tag.sealed {
    background: rgba(102, 126, 234, 0.1);
    color: #667EEA;
  }

  .pc-status-tag.delivered {
    background: #FFF7E0;
    color: #D4763C;
  }

  .pc-letter-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.78rem;
    color: #8B7355;
    border-top: 1px solid rgba(45, 27, 14, 0.06);
    padding-top: 12rpx;
    margin-top: auto;
  }

  .pc-reply-badge {
    color: #D4763C;
    font-weight: 500;
    font-size: 0.75rem;
  }

  .pc-letter-preview {
    font-size: 0.85rem;
    color: #6B5E52;
    line-height: 1.6;
    flex: 1;
    margin-bottom: 16rpx;
    overflow: hidden;
  }

  .pc-letter-envelope {
    position: absolute;
    bottom: 12rpx;
    right: 20rpx;
    opacity: 0.18;
    font-size: 3rem;
    pointer-events: none;
    color: #2D1B0E;
    text-shadow: 0 1px 3px rgba(45, 27, 14, 0.08);
    transition: opacity 0.3s ease;
  }

  .pc-letter-card:hover .pc-letter-envelope {
    opacity: 0.35;
  }

  .pc-envelope-icon {
    font-size: inherit;
    opacity: 1;
  }

  .pc-empty-state {
    text-align: center;
    padding: 48px 0;
  }

  .pc-empty-icon {
    font-size: 3rem;
    margin-bottom: 16px;
  }

  .pc-empty-text {
    font-size: 1.1rem;
    font-weight: 600;
    color: #2D1B0E;
    margin-bottom: 8px;
  }

  .pc-empty-sub {
    font-size: 0.9rem;
    color: #8B7355;
    margin-bottom: 20px;
  }

  .pc-empty-btn {
    display: inline-block;
  }
}

/* 信笺预览弹窗 */
.letter-preview-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
}

.letter-preview-modal {
  background: #FFFAF3;
  border-radius: 20px;
  width: 100%;
  max-width: 640px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.preview-modal-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid rgba(45, 27, 14, 0.08);
  flex-shrink: 0;
}

.preview-modal-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #2D1B0E;
}

.preview-modal-close {
  font-size: 1.3rem;
  color: #8B7355;
  cursor: pointer;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s;
}

.preview-modal-download {
  font-size: 1.1rem;
  color: #8B7355;
  cursor: pointer;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s;
  margin-right: 4px;
}

.preview-modal-download:hover {
  background: rgba(0, 0, 0, 0.06);
  color: #D4763C;
}

.preview-modal-close:hover {
  background: rgba(0, 0, 0, 0.06);
  color: #2D1B0E;
}

.preview-modal-body {
  overflow-y: auto;
  padding: 24px;
  flex: 1;
  min-height: 0;
}

.preview-letter-paper {
  padding: 32px 28px;
  border-radius: 16px;
  border: 1px solid #e8dfd4;
  font-size: 16px;
  line-height: 2;
  color: #333;
  background: linear-gradient(180deg, #FFFAF3 0%, #FFF3E4 100%);
}

.preview-letter-paper.paper-warm { background: linear-gradient(180deg, #FFF7ED 0%, #FFEDD5 100%); }
.preview-letter-paper.paper-pink { background: linear-gradient(180deg, #FDF2F8 0%, #FCE7F3 100%); }
.preview-letter-paper.paper-ocean { background: linear-gradient(135deg, #E8F4F8 0%, #D0E8F2 100%); }
.preview-letter-paper.paper-green { background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%); }
.preview-letter-paper.paper-vintage { background: linear-gradient(135deg, #F5E6D3 0%, #E8D5BF 100%); }
.preview-letter-paper.paper-starry { background: linear-gradient(135deg, #5a5a8a 0%, #6a6aaa 100%); color: #fff; }
.preview-letter-paper.paper-night { background: linear-gradient(135deg, #505080 0%, #606090 100%); color: #FFE44D; }
.preview-letter-paper.paper-lavender { background: linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 100%); }
.preview-letter-paper.paper-sunset { background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%); }
.preview-letter-paper.paper-sakura { background: linear-gradient(135deg, #FCE4EC 0%, #F8BBD0 100%); }
.preview-letter-paper.paper-autumn { background: linear-gradient(135deg, #FFF8E1 0%, #FFECB3 100%); }

.preview-letter-paper.paper-starry .preview-recipient,
.preview-letter-paper.paper-night .preview-recipient {
  color: #fff;
}

.preview-letter-paper.paper-starry .preview-recipient-label,
.preview-letter-paper.paper-night .preview-recipient-label {
  color: rgba(255,255,255,0.7);
}

.preview-letter-paper.paper-starry .preview-recipient-name,
.preview-letter-paper.paper-night .preview-recipient-name {
  color: #FFE44D;
}

.preview-letter-paper.paper-starry .preview-signature,
.preview-letter-paper.paper-night .preview-signature {
  border-top-color: rgba(255,255,255,0.3);
}

.preview-letter-paper.paper-starry .preview-signature-name,
.preview-letter-paper.paper-night .preview-signature-name {
  color: #fff;
}

.preview-letter-paper.paper-starry .preview-signature-date,
.preview-letter-paper.paper-starry .preview-signature-sendto,
.preview-letter-paper.paper-night .preview-signature-date,
.preview-letter-paper.paper-night .preview-signature-sendto {
  color: rgba(255,255,255,0.7);
}

.preview-recipient {
  font-size: 1rem;
  margin-bottom: 20px;
  color: #2D1B0E;
  font-weight: 500;
}

.preview-recipient-label {
  color: #8B7355;
}

.preview-recipient-name {
  font-weight: 600;
  color: #D4763C;
  font-size: 1.05rem;
}

.preview-content {
  min-height: 120px;
  margin-bottom: 28px;
  word-break: break-word;
}

.preview-empty {
  color: #999;
  font-style: italic;
}

.preview-signature {
  text-align: right;
  padding-top: 32rpx;
  border-top: 1px dashed #e8dfd4;
}

.preview-signature-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10rpx;
  margin-bottom: 6rpx;
}

.preview-signature-name {
  font-size: 1rem;
  font-weight: 600;
  color: #2D1B0E;
}

.preview-signature-date,
.preview-signature-sendto {
  font-size: 0.85rem;
  color: #8B7355;
  margin-top: 4rpx;
}

.preview-seal-overlay {
  flex-shrink: 0;
  width: 113rpx;
  height: 113rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid;
  transform: rotate(-12deg);
  opacity: 0.65;
  pointer-events: none;
}

.preview-seal-icon {
  font-size: 56rpx;
  line-height: 1;
}

.preview-seal-overlay.seal-color-time   { border-color: #C97B56; color: #C97B56; }
.preview-seal-overlay.seal-color-wax    { border-color: #D4352B; color: #D4352B; }
.preview-seal-overlay.seal-color-heart  { border-color: #E8577C; color: #E8577C; }
.preview-seal-overlay.seal-color-flower { border-color: #D4763C; color: #D4763C; }
.preview-seal-overlay.seal-color-star   { border-color: #8B7355; color: #8B7355; }
.preview-seal-overlay.seal-color-butterfly { border-color: #9B59B6; color: #9B59B6; }
.preview-seal-overlay.seal-color-feather { border-color: #5DADE2; color: #5DADE2; }
.preview-seal-overlay.seal-color-leaf   { border-color: #7D8B4A; color: #7D8B4A; }

.preview-letter-paper.paper-starry .preview-seal-overlay,
.preview-letter-paper.paper-night .preview-seal-overlay {
  opacity: 0.5;
}

@media (max-width: 768px) {
  .letter-preview-mask {
    padding: 0;
    align-items: flex-end;
  }

  .letter-preview-modal {
    max-width: 100%;
    max-height: 90vh;
    border-radius: 20px 20px 0 0;
  }

  .preview-modal-body {
    padding: 16px;
  }

  .preview-letter-paper {
    padding: 24px 20px;
  }
}


</style>
