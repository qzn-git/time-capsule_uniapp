<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav ref="pcNavRef" current="mine" @open-login="openLoginModal"></PcNav>

    <view class="letter-management-content" :class="{ 'content-hidden': showLoginModal }">
      <!-- 页面标题 -->
      <view class="management-header">
        <view class="management-title">
          <text class="title-icon">📝</text>
          <text>{{ isAdmin ? '公开信笺管理' : '私密信笺管理' }}</text>
        </view>
        <view class="management-subtitle">
          {{ isAdmin ? '管理员可查看并管理所有公开信笺' : '个人私密信笺管理' }}
        </view>
      </view>

      <!-- 统计卡片 -->
      <view class="stats-cards">
        <view class="stat-card">
          <view class="stat-value">{{ totalCount }}</view>
          <view class="stat-name">全部信笺</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ sealedCount }}</view>
          <view class="stat-name">投递中</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ deliveredCount }}</view>
          <view class="stat-name">已送达</view>
        </view>
      </view>

      <!-- 筛选标签 -->
      <view class="filter-section">
        <view class="filter-row">
          <text class="filter-label">状态</text>
          <view class="filter-tags">
            <view class="filter-tag" :class="{ active: filterStatus === 'all' }" @click="filterStatus = 'all'">全部</view>
            <view class="filter-tag" :class="{ active: filterStatus === 'sealed' }" @click="filterStatus = 'sealed'">投递中</view>
            <view class="filter-tag" :class="{ active: filterStatus === 'delivered' }" @click="filterStatus = 'delivered'">已送达</view>
          </view>
        </view>
      </view>

      <!-- 信笺列表 -->
      <view class="letter-list">
        <view
          v-for="letter in filteredLetters"
          :key="letter._id"
          class="admin-letter-card"
        >
          <view class="letter-main">
            <view class="letter-row">
              <text class="letter-title">{{ letter.title || '未命名信笺' }}</text>
              <view class="letter-badges">
                <text class="letter-status" :class="letter.status">{{ getStatusText(letter.status) }}</text>
                <text class="letter-pub-badge" :class="{ public: letter.isPublic }">{{ letter.isPublic ? '公开' : '私密' }}</text>
              </view>
            </view>
          </view>
          <view class="letter-actions">
            <view class="action-btn view" @click="viewDetail(letter._id)">查看</view>
            <view
              class="action-btn delete"
              @click="deleteLetter(letter)"
            >删除</view>
          </view>
        </view>

        <view class="empty-state" v-if="filteredLetters.length === 0">
          <view class="empty-icon">📭</view>
          <view class="empty-text">没有找到符合条件的信笺</view>
        </view>
      </view>
    </view>

    <PcFooter></PcFooter>

    <!-- 登录弹窗 -->
    <view class="modal-mask" v-if="showLoginModal" @tap="closeLoginModal">
      <view class="modal-content login-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">请登录</text>
          <text class="modal-close" @tap="closeLoginModal">✕</text>
        </view>
        <view class="modal-body">
          <text class="login-tip">登录后即可管理您的信笺</text>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closeLoginModal">取消</view>
          <view class="modal-btn confirm" @tap="goLogin">去登录</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadLetters, loadUser, deleteLetter, setFeatured } from '@/utils/storage.js'
import { formatDate } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

export default {
  name: 'LetterManagement',
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      letters: [],
      user: { hasLogin: false, isAdmin: false },
      currentTheme: 'warm',
      showLoginModal: false,
      filterStatus: 'all',
      _themeHandler: null
    }
  },
  computed: {
    isAdmin() {
      return this.user && this.user.isAdmin
    },
    totalCount() {
      return this.myLetters.length
    },
    sealedCount() {
      return this.myLetters.filter(l => l.status === 'sealed').length
    },
    deliveredCount() {
      return this.myLetters.filter(l => l.status === 'delivered').length
    },
    myLetters() {
      if (!this.user || !this.user._id) return []
      if (this.isAdmin) {
        return this.letters
      }
      return this.letters.filter(l => l.userId === this.user._id)
    },
    filteredLetters() {
      let result = [...this.myLetters]
      
      // 状态筛选
      if (this.filterStatus !== 'all') {
        result = result.filter(l => l.status === this.filterStatus)
      }
      
      return result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }
  },
  mounted() {
    this.loadTheme()
    this.loadUser()
    this.loadLetters()
    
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
    loadUser() {
      const user = loadUser()
      this.user = user || { hasLogin: false, isAdmin: false }
      
      if (!this.user.hasLogin) {
        this.showLoginModal = true
      }
    },
    async loadLetters() {
      const allLetters = await loadLetters()
      this.letters = allLetters
    },
    getStatusText(status) {
      const statusMap = {
        sealed: '投递中',
        delivered: '已送达',
        opened: '已拆封'
      }
      return statusMap[status] || status
    },
    getUserNickName(letter) {
      if (letter.userId) {
        const users = JSON.parse(localStorage.getItem('time_capsule_users') || '[]')
        const user = users.find(u => u._id === letter.userId)
        return user ? user.nickname || user.account : '未知用户'
      }
      return ''
    },
    isAdminLetter(letter) {
      return letter._id && letter._id.startsWith('mock_')
    },
    viewDetail(id) {
      uni.navigateTo({
        url: `/pages-pc/detail/detail?id=${id}`
      })
    },
    async toggleFeatured(letter) {
      if (!this.isAdmin && letter.isFeatured) {
        uni.showToast({
          title: '普通用户无法取消精选',
          icon: 'none'
        })
        return
      }

      const newFeatured = !letter.isFeatured
      await setFeatured(letter._id, newFeatured)
      await this.loadLetters()

      uni.showToast({
        title: newFeatured ? '已设为精选' : '已取消精选',
        icon: 'success'
      })
    },
    async deleteLetter(letter) {
      if (letter.isFeatured) {
        uni.showToast({
          title: '精选信笺无法删除',
          icon: 'none'
        })
        return
      }

      uni.showModal({
        title: '确认删除',
        content: `确定要删除信笺「${letter.title || '未命名'}」吗？`,
        confirmText: '删除',
        confirmColor: '#C4564A',
        success: async (res) => {
          if (res.confirm) {
            await deleteLetter(letter._id)
            await this.loadLetters()

            uni.showToast({
              title: '删除成功',
              icon: 'success'
            })
          }
        }
      })
    },
    closeLoginModal() {
      this.showLoginModal = false
      uni.navigateBack()
    },
    goLogin() {
      this.showLoginModal = false
      uni.navigateTo({ url: '/pages-pc/mine/mine?action=login' })
    },
    formatDate
  }
}
</script>

<style scoped>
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
}

.letter-management-content {
  flex: 1 0 auto;
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 24px 0;
  box-sizing: border-box;
  width: 100%;
  position: relative;
  z-index: 1;
}

.content-hidden {
  opacity: 0;
  pointer-events: none;
}

/* 页面标题 */
.management-header {
  margin-bottom: 28px;
}

.management-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 1.5rem;
  font-weight: 700;
  color: #2D1B0E;
  margin-bottom: 8px;
}

.title-icon {
  font-size: 1.6rem;
}

.management-subtitle {
  color: #8B7355;
  font-size: 0.9rem;
}

/* 统计卡片 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  background: #FFFAF3;
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(45, 27, 14, 0.06);
}

.stat-value {
  font-size: 1.8rem;
  font-weight: 700;
  color: #D4763C;
  margin-bottom: 4px;
}

.stat-name {
  font-size: 0.85rem;
  color: #8B7355;
}

/* 筛选标签 */
.filter-section {
  background: #FFFAF3;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 20px rgba(45, 27, 14, 0.06);
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.filter-row:last-child {
  margin-bottom: 0;
}

.filter-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #8B7355;
  min-width: 48px;
  flex-shrink: 0;
}

.filter-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-tag {
  padding: 6px 16px;
  border-radius: 20px;
  background: #F5EFE6;
  color: #8B7355;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-tag:hover {
  background: #EDE5D8;
}

.filter-tag.active {
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

/* 信笺列表 */
.letter-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 0 0 40px 0;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #8B7355;
}

.empty-icon {
  font-size: 80rpx;
  display: block;
  margin-bottom: 20rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #8B7355;
}

/* 信笺卡片 */
.admin-letter-card {
  background: #FFFAF3;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 20px rgba(45, 27, 14, 0.06);
  display: flex;
  gap: 16px;
  justify-content: space-between;
}

.letter-main {
  flex: 1;
  min-width: 0;
}

.letter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.letter-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #2D1B0E;
}

.letter-badges {
  display: flex;
  gap: 6px;
}

.letter-status {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 600;
  background: #FEF3C7;
  color: #D97706;
}

.letter-status.delivered {
  background: #DBEAFE;
  color: #2563EB;
}

.letter-pub-badge {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 600;
  background: #E5E7EB;
  color: #6B7280;
}

.letter-pub-badge.public {
  background: #FEE2E2;
  color: #DC2626;
}

/* 操作按钮 */
.letter-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
  flex-shrink: 0;
}

.action-btn {
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
  white-space: nowrap;
}

.action-btn.view {
  background: rgba(212, 118, 60, 0.1);
  color: #D4763C;
}

.action-btn.view:hover {
  background: rgba(212, 118, 60, 0.2);
}

.action-btn.delete {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
}

.action-btn.delete:hover {
  background: rgba(196, 86, 74, 0.2);
}

/* 弹窗样式 */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #fff;
  border-radius: 20rpx;
  width: 560rpx;
  padding-bottom: 32rpx;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 32rpx;
  border-bottom: 1px solid #F0E6D8;
}

.modal-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #2D1B0E;
}

.modal-close {
  font-size: 32rpx;
  color: #8B7355;
  cursor: pointer;
  padding: 8rpx;
}

.modal-body {
  padding: 32rpx;
  text-align: center;
}

.login-tip {
  font-size: 28rpx;
  color: #8B7355;
}

.modal-actions {
  display: flex;
  gap: 20rpx;
  padding: 0 32rpx;
}

.modal-btn {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  border-radius: 12rpx;
  font-size: 28rpx;
  cursor: pointer;
}

.modal-btn.cancel {
  background: #F5EFE6;
  color: #8B7355;
}

.modal-btn.confirm {
  background: #D4763C;
  color: #fff;
}
</style>