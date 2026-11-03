<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="letters"></PcNav>
    <view class="letters-content">
      <!-- 页面头部 -->
      <view class="letters-header">
        <view class="header-label">我的信笺</view>
        <h1 class="header-title">我的时光信笺</h1>
        <view class="header-desc">在这里查看你写过的所有信笺，回顾每一段时光记忆</view>
      </view>

      <!-- 加载中 -->
      <view class="pc-loading-state" v-if="loading">
        <view class="loading-spinner"></view>
        <view class="loading-text">加载中...</view>
      </view>

      <block v-else>
      <!-- 统计概览 -->
      <view class="stats-row" v-if="userLetters.length > 0">
        <view class="stat-card" @click="setLetterFilter('all')">
          <text class="stat-num">{{ stats.total }}</text>
          <text class="stat-label">全部信笺</text>
        </view>
        <view class="stat-card sealed" @click="setLetterFilter('sealed')">
          <text class="stat-num">{{ stats.sealed }}</text>
          <text class="stat-label">投递中</text>
        </view>
        <view class="stat-card delivered" @click="setLetterFilter('delivered')">
          <text class="stat-num">{{ stats.delivered }}</text>
          <text class="stat-label">已送达</text>
        </view>
      </view>

      <!-- 筛选栏 -->
      <view class="pc-filter-bar" v-if="userLetters.length > 0">
        <view class="pc-filter-tag" :class="{ active: letterFilter === 'all' }" @click="setLetterFilter('all')">全部</view>
        <view class="pc-filter-tag" :class="{ active: letterFilter === 'sealed' }" @click="setLetterFilter('sealed')">投递中</view>
        <view class="pc-filter-tag" :class="{ active: letterFilter === 'delivered' }" @click="setLetterFilter('delivered')">已送达</view>
      </view>

      <!-- 信笺列表 -->
      <view class="pc-letter-grid" v-if="filteredUserLetters.length > 0">
        <PcEnvelopeCard 
          v-for="letter in filteredUserLetters" 
          :key="letter._id"
          :letter="letter"
          :is-opening="showPreviewModal && previewLetter && previewLetter._id === letter._id"
          @open="onLetterOpen"
        />
      </view>

      <!-- 空状态 -->
      <view class="pc-empty-state" v-else-if="userLetters.length > 0">
        <view class="pc-empty-icon">🔍</view>
        <view class="pc-empty-text">暂无{{ getFilterText() }}的信笺</view>
        <view class="pc-empty-sub">试试切换其他筛选条件</view>
      </view>
      <view class="pc-empty-state" v-else>
        <view class="pc-empty-text">还没有信笺</view>
        <view class="pc-empty-sub">写一封给未来的信，开启你的时光之旅</view>
        <view class="pc-btn-primary pc-empty-btn" @click="goToCreate">✎ 写一封信</view>
      </view>
      </block>
    </view>

    <PcFooter></PcFooter>

    <!-- 删除确认弹窗 -->
    <view class="confirm-mask" v-if="showDeleteConfirm" @click="showDeleteConfirm = false">
      <view class="confirm-dialog" @click.stop>
        <text class="confirm-title">确认删除</text>
        <text class="confirm-desc">确定要删除信笺「{{ deleteTarget ? deleteTarget.title : '' }}」吗？此操作不可恢复。</text>
        <view class="confirm-actions">
          <view class="confirm-btn cancel" @click="showDeleteConfirm = false">取消</view>
          <view class="confirm-btn danger" @click="confirmDelete">确认删除</view>
        </view>
      </view>
    </view>

    <!-- 信笺预览弹窗 -->
    <PcLetterPreview 
      :visible="showPreviewModal" 
      :letter="previewLetter" 
      :sender-name="getSenderName()"
      @close="closePreviewModal" 
    />
  </view>
</template>

<script>
import { loadUser, openLetter, updateLetter, deleteLetter } from '@/utils/storage.js'
import { useLettersStore } from '@/store/letters.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'
import PcEnvelopeCard from '@/components/PcEnvelopeCard.vue'
import PcLetterPreview from '@/components/PcLetterPreview.vue'

const MOCK_PREFIX = 'mock_'

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground,
    PcEnvelopeCard,
    PcLetterPreview
  },
  data() {
    return {
      userLetters: [],
      loading: true,
      letterFilter: 'all',
      stats: {
        total: 0,
        sealed: 0,
        delivered: 0
      },
      showPreviewModal: false,
      previewLetter: null,
      currentTheme: 'warm',
      showDeleteConfirm: false,
      deleteTarget: null
    }
  },
  mounted() {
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
  computed: {
    filteredUserLetters() {
      let list = this.userLetters
      if (this.letterFilter === 'sealed') {
        list = list.filter(l => l.status === 'sealed')
      } else if (this.letterFilter === 'delivered') {
        list = list.filter(l => l.status === 'delivered' || l.status === 'opened')
      }
      return list
    }
  },
  async onShow() {
    if (this.checkAdminRedirect()) return
    if (this.checkEmailGate()) return
    await this.refreshData()
  },
  methods: {
    checkAdminRedirect() {
      const user = loadUser()
      if (user.isAdmin) {
        this.loading = false
        uni.showToast({ title: '管理员无法访问我的信笺', icon: 'none' })
        setTimeout(() => {
          uni.redirectTo({ url: '/pages-pc/index/index' })
        }, 800)
        return true
      }
      return false
    },
    // 邮箱是首发信笺的重要凭证：已登录但未补充邮箱时，先去补充邮箱
    checkEmailGate() {
      const user = loadUser()
      if (user.hasLogin && !user.email) {
        this.loading = false
        uni.showModal({
          title: '请先补充邮箱',
          content: '邮箱是首发信笺的重要凭证，请先在「我的」页补充邮箱后再收信',
          confirmText: '去补充',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages-pc/mine/mine' })
          }
        })
        return true
      }
      return false
    },
    loadTheme() {
      try {
        const savedTheme = uni.getStorageSync('time_capsule_theme')
        if (savedTheme) {
          this.currentTheme = savedTheme
        }
      } catch (e) {}
    },
    async refreshData() {
      this.loading = true
      try {
        const user = loadUser()
        if (user && user.isAdmin) {
          this.userLetters = []
          this.stats = { total: 0, sealed: 0, delivered: 0 }
          return
        }
        const store = useLettersStore()
        const letters = await store.fetchMy(user._id)
        this.userLetters = letters.filter(l => {
          if (!l._id || l._id.indexOf(MOCK_PREFIX) === 0) return false
          return true
        })
        const stats = { total: this.userLetters.length, sealed: 0, delivered: 0 }
        this.userLetters.forEach(l => {
          if (l.status === 'sealed') {
            stats.sealed++
          } else if (l.status === 'delivered' || l.status === 'opened') {
            stats.delivered++
          }
        })
        this.stats = stats
      } catch (e) {
        console.error('[letters] 加载我的信笺失败:', e)
        this.userLetters = []
        uni.showToast({ title: '加载失败，请重试', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    setLetterFilter(filter) {
      this.letterFilter = filter
    },
    getFilterText() {
      const map = { all: '全部', sealed: '投递中', delivered: '已送达' }
      return map[this.letterFilter] || ''
    },
    goToCreate() {
      uni.navigateTo({
        url: '/pages-pc/create/create'
      })
    },
    handleLetterClick(letter) {
      // 自己的信笺都可直接查看（私密只是不对外公开）
      this.previewLetter = letter
      this.showPreviewModal = true
    },
    async openLetter(letter) {
      try {
        await openLetter(letter._id)
        await this.refreshData()
        uni.showToast({ title: '已拆封 ✉️', icon: 'success', duration: 1500 })
        this.$nextTick(() => {
          this.previewLetter = letter
          this.showPreviewModal = true
        })
      } catch (e) {
        uni.showToast({ title: (e && e.message) || '拆封失败，请重试', icon: 'none' })
      }
    },
    getPreview(content) {
      if (!content) return ''
      const text = content.replace(/<[^>]+>/g, '')
      return text.substring(0, 80) + (text.length > 80 ? '...' : '')
    },
    goToDetail(id) {
      const letter = this.userLetters.find(l => l._id === id)
      if (letter) {
        this.previewLetter = letter
        this.showPreviewModal = true
      }
    },
    onLetterOpen(letter) {
      this.previewLetter = letter
      this.showPreviewModal = true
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
    getSenderName() {
      const user = loadUser()
      if (user && user.nickName) return user.nickName
      return '时光旅人'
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
    async togglePublic(letter) {
      // 精选信笺禁止切换状态
      if (letter.isFeatured) {
        uni.showToast({
          title: '精选信笺不可更改状态',
          icon: 'none',
          duration: 2000
        })
        return
      }
      const newPublic = !letter.isPublic
      await updateLetter(letter._id, { isPublic: newPublic })
      letter.isPublic = newPublic
      uni.showToast({
        title: newPublic ? '已设为公开' : '已设为私密',
        icon: 'none'
      })
    },
    handleDeleteClick(letter) {
      this.deleteTarget = letter
      this.showDeleteConfirm = true
    },
    async confirmDelete() {
      if (!this.deleteTarget) return
      await deleteLetter(this.deleteTarget._id)
      await this.refreshData()
      uni.showToast({ title: '已删除', icon: 'success' })
      this.showDeleteConfirm = false
      this.deleteTarget = null
    },
    formatDateShort(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
    },
    getStatusText(status) {
      const map = { sealed: '投递中', delivered: '已送达' }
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
          return `还有${years}年${remainingDays}天送达`
        }
        return `还有${days}天送达`
      } else if (letter.openedAt) {
        return '拆封于' + this.formatDateShort(letter.openedAt)
      } else {
        return '送达于' + this.formatDateShort(letter.deliveryTime)
      }
    }
  }
}
</script>

<style>
.pc-loading-state {
  text-align: center;
  padding: 120px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.loading-spinner {
  width: 56px;
  height: 56px;
  border: 5px solid rgba(212, 118, 60, 0.2);
  border-top-color: #D4763C;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  font-size: 0.95rem;
  color: #8B7355;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .letters-content {
    padding: 0 !important;
    margin: 0 !important;
    max-width: none !important;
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

  .letters-content {
    flex: 1 0 auto;
    max-width: 900px;
    margin: 0 auto;
    padding: 32px 40rpx 60px;
    width: 100%;
    box-sizing: border-box;
    position: relative;
    z-index: 1;
  }

  /* 页面头部 */
  .letters-header {
    margin-bottom: 32px;
    text-align: left;
  }

  .header-label {
    font-size: 0.8rem;
    color: #D4763C;
    font-weight: 600;
    letter-spacing: 1px;
    text-transform: uppercase;
    margin-bottom: 8px;
  }

  .header-title {
    font-size: 1.8rem;
    font-weight: 700;
    color: #2D1B0E;
    margin: 0 0 8px;
  }

  .header-desc {
    font-size: 0.95rem;
    color: #8B7355;
  }

  /* 统计卡片 */
  .stats-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    margin-bottom: 28px;
  }

  .stat-card {
    background: #FFFAF3;
    border-radius: 16px;
    padding: 20px 16px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 16px rgba(45, 27, 14, 0.06);
  }

  .stat-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(45, 27, 14, 0.1);
  }

  .stat-num {
    display: block;
    font-size: 2rem;
    font-weight: 700;
    color: #2D1B0E;
    margin-bottom: 6px;
    line-height: 1;
  }

  .stat-label {
    font-size: 0.85rem;
    color: #8B7355;
  }

  .stat-card.sealed .stat-num { color: #667EEA; }
  .stat-card.delivered .stat-num { color: #07C160; }

  /* 筛选栏 */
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

  .pc-filter-sep {
    width: 1px;
    height: 24px;
    background: rgba(139, 115, 85, 0.2);
    align-self: center;
    margin: 0 4px;
  }

  .pc-filter-tag.featured-filter.active {
    background: linear-gradient(135deg, #F6C445 0%, #E8A820 100%);
    color: #5C3D00;
    box-shadow: 0 4px 12px rgba(232, 168, 32, 0.3);
  }

  .pc-filter-tag.public-filter.active {
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
    box-shadow: 0 4px 12px rgba(212, 118, 60, 0.3);
  }

  .pc-filter-tag.private-filter.active {
    background: linear-gradient(135deg, #9E9E9E 0%, #757575 100%);
    color: white;
    box-shadow: 0 4px 12px rgba(158, 158, 158, 0.3);
  }

  /* 信笺卡片网格 */
  .public-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 28rpx;
  }

  /* 空状态 */
  .pc-empty-state {
    text-align: center;
    padding: 64px 0;
  }

  .pc-empty-icon {
    font-size: 3.5rem;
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
    margin-bottom: 24px;
  }

  .pc-btn-primary {
    display: inline-block;
    padding: 14px 28px;
    border-radius: 12px;
    font-size: 0.95rem;
    font-weight: 600;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
    box-shadow: 0 4px 16px rgba(212, 118, 60, 0.3);
  }

  .pc-btn-primary:hover {
    opacity: 0.9;
    transform: translateY(-2px);
  }

  /* 删除确认弹窗 */
  .confirm-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 300;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    box-sizing: border-box;
  }

  .confirm-dialog {
    background: #FFFAF3;
    border-radius: 16px;
    padding: 28px 32px 24px;
    max-width: 400px;
    width: 100%;
    text-align: center;
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
  }

  .confirm-title {
    font-size: 1.15rem;
    font-weight: 700;
    color: #C62828;
    display: block;
    margin-bottom: 12px;
  }

  .confirm-desc {
    font-size: 0.9rem;
    color: #6B5E52;
    line-height: 1.6;
    display: block;
    margin-bottom: 24px;
  }

  .confirm-actions {
    display: flex;
    gap: 12px;
    justify-content: center;
  }

  .confirm-btn {
    padding: 10px 28px;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .confirm-btn.cancel {
    background: #F0EBE3;
    color: #6B5E52;
  }

  .confirm-btn.cancel:hover {
    background: #E5DFD5;
  }

  .confirm-btn.danger {
    background: linear-gradient(135deg, #E53935, #C62828);
    color: white;
  }

  .confirm-btn.danger:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }
}

@media (max-width: 700px) {
  .stats-row {
    grid-template-columns: repeat(2, 1fr);
  }
  .public-grid {
    grid-template-columns: 1fr;
  }
}
</style>