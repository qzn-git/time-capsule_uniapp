<template>
  <view class="page-container page-index">
    <!-- 移动端布局 -->
    <view class="mobile-layout">
      <view class="header">
        <view class="header-greeting">我的信笺</view>
        <view class="header-sub">每一封都值得等待</view>
        <view class="header-stats">
          <view class="stat-item" @tap="filterByStatus('sealed')">
            <text class="stat-num sealed">{{ stats.sealed }}</text>
            <text class="stat-label">投递中</text>
          </view>
          <view class="stat-divider"></view>
          <view class="stat-item" @tap="filterByStatus('delivered')">
            <text class="stat-num delivered">{{ stats.delivered }}</text>
            <text class="stat-label">已送达</text>
          </view>
        </view>
      </view>

      <view class="filter-bar" v-if="currentFilter === 'all'">
        <view class="filter-tag" :class="{ active: currentFilter === 'all' }" @tap="setFilter('all')">全部</view>
        <view class="filter-tag" :class="{ active: currentFilter === 'sealed' }" @tap="setFilter('sealed')">投递中</view>
        <view class="filter-tag" :class="{ active: currentFilter === 'delivered' }" @tap="setFilter('delivered')">已送达</view>
      </view>

      <view class="filter-bar" v-else>
        <view class="filter-tag active">
          <text>筛选：{{ filterText }}</text>
          <text class="filter-clear" @tap="setFilter('all')"> ✕</text>
        </view>
      </view>

      <view class="loading-state" v-if="loading">
        <view class="loading-spinner"></view>
        <view class="loading-text">加载中...</view>
      </view>

      <view class="letter-list" v-else-if="filteredLetters.length > 0">
        <view
          v-for="letter in filteredLetters"
          :key="letter._id"
          class="letter-card"
          :class="{ 'is-sealed': letter.status === 'sealed' && !letter.isPublic, 'is-delivered': letter.status === 'delivered' }"
          @tap="goToDetail(letter._id)"
        >
          <!-- 信封顶部倒三角封口 -->
          <view class="letter-flap">
            <view class="flap-triangle"></view>
            <!-- 信戳 -->
            <view class="letter-seal" v-if="letter.status === 'sealed' && !letter.isPublic">
              <view class="seal-inner" v-if="letter.seal && letter.seal !== 'none'">
                <text class="seal-icon">{{ getSealIcon(letter.seal) }}</text>
              </view>
              <view class="seal-inner seal-default" v-else></view>
            </view>
          </view>

          <!-- 信封内容区域 -->
          <view class="letter-content">
            <!-- 状态标签 -->
            <view class="letter-header">
              <text class="state-badge sealed" v-if="letter.status === 'sealed'">投递中</text>
              <text class="state-badge delivered" v-else>已送达</text>
            </view>

            <!-- 标题 -->
            <view class="letter-title-row">
              <text class="letter-title">{{ letter.title }}</text>
              <view
                class="letter-public-toggle"
                :class="{ active: letter.isPublic }"
                @tap.stop="togglePublic(letter)"
              >{{ letter.isPublic ? '公开' : '私密' }}</view>
            </view>

            <!-- 内容预览 -->
            <view class="letter-preview" v-if="letter.content">
              <text class="preview-text">{{ getPreview(letter.content) }}</text>
            </view>

            <!-- 日期 -->
            <view class="letter-date">
              <text class="date-text">{{ formatDateShort(letter.createdAt) }} → {{ formatDateShort(letter.deliveryTime) }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="empty-state" v-else>
        <view class="empty-icon">💌</view>
        <view class="empty-text">还没有信笺</view>
        <view class="empty-sub">写一封给未来的信吧</view>
      </view>

      <view class="fab-container" v-if="!isAdmin">
        <view class="fab-btn" @tap="goToCreate">
          <text class="fab-icon">✎</text>
          <text class="fab-text">写一封信</text>
        </view>
      </view>

      <TabBar current="index"></TabBar>
    </view>
  </view>
</template>

<script>
import { loadUser, updateLetter } from '@/utils/storage.js'
import { useLettersStore } from '@/store/letters.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import TabBar from '@/components/TabBar.vue'

export default {
  components: {
    TabBar
  },
  data() {
    return {
      letters: [],
      loading: true,
      currentFilter: 'all',
      stats: {
        sealed: 0,
        delivered: 0
      },
      currentTheme: 'warm',
      showThemeSelector: false,
      showMusicPlayer: false,
      musicPlaying: false,
      isAdmin: false
    }
  },
  computed: {
    filteredLetters() {
      if (this.currentFilter === 'all') {
        return this.letters
      }
      return this.letters.filter(l => l.status === this.currentFilter)
    },
    filterText() {
      const map = { sealed: '投递中', delivered: '已送达' }
      return map[this.currentFilter] || this.currentFilter
    }
  },
  onShow() {
    this.loadUserStatus()
    this.refreshLetters()
  },
  methods: {
    loadUserStatus() {
      const user = loadUser()
      this.isAdmin = user.isAdmin || false
    },
    async refreshLetters() {
      this.loading = true
      try {
        const store = useLettersStore()
        this.letters = await store.fetchPublic()
        this.calculateStats()
      } catch (e) {
        console.error('[index] 加载信笺失败:', e)
        this.letters = []
        uni.showToast({ title: '加载失败，请重试', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    calculateStats() {
      const stats = { sealed: 0, delivered: 0 }
      this.letters.forEach(l => {
        if (stats[l.status] !== undefined) {
          stats[l.status]++
        }
      })
      this.stats = stats
    },
    setFilter(filter) {
      this.currentFilter = filter
    },
    filterByStatus(status) {
      this.currentFilter = status
    },
    formatDateShort,
    getStatusText,
    getTimeInfo(letter) {
      if (letter.status === 'sealed') {
        return '还有' + getCountdown(letter.deliveryTime).replace('还有 ', '') + '送达'
      } else if (letter.openedAt) {
        return '拆封于' + formatDateShort(letter.openedAt)
      } else {
        return '送达于' + formatDateShort(letter.deliveryTime)
      }
    },
    getPreview(content) {
      if (!content) return ''
      const text = content.replace(/<[^>]+>/g, '')
      return text.substring(0, 80) + (text.length > 80 ? '...' : '')
    },
    getSealIcon(sealId) {
      const sealMap = {
        none: '',
        time: '⏳',
        fire: '🔥',
        heart: '💗',
        flower: '🌸',
        star: '⭐',
        butterfly: '🦋',
        feather: '🪶',
        leaf: '🍂'
      }
      return sealMap[sealId] || ''
    },
    goToDetail(id) {
      uni.navigateTo({
        url: '/pages/detail/detail?id=' + id
      })
    },
    async togglePublic(letter) {
      if (letter.isFeatured && letter.isPublic) {
        uni.showToast({
          title: '精选信笺需保持公开，请先取消精选',
          icon: 'none',
          duration: 2500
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
    goToCreate() {
      const user = loadUser()
      if (user.isAdmin) {
        uni.showToast({ title: '管理员无法访问写信功能', icon: 'none' })
        return
      }
      if (!user.hasLogin) {
        uni.showModal({
          title: '提示',
          content: '请先登录后再写信',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              uni.redirectTo({
                url: '/pages/mine/mine'
              })
            }
          }
        })
        return
      }
      uni.navigateTo({
        url: '/pages/create/create'
      })
    },
    scrollToLetters() {
      const el = document.getElementById('pc-letters')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    },
    onThemeChange(theme) {
      this.currentTheme = theme
      this.showThemeSelector = false
    },
    toggleThemeSelector() {
      this.showThemeSelector = !this.showThemeSelector
      if (this.showThemeSelector) this.showMusicPlayer = false
    },
    toggleMusicPlayer() {
      this.showMusicPlayer = !this.showMusicPlayer
      if (this.showMusicPlayer) this.showThemeSelector = false
    },
    onPlayStateChange(isPlaying) {
      this.musicPlaying = isPlaying
    },
    closeAllPanels() {
      this.showThemeSelector = false
      this.showMusicPlayer = false
    }
  }
}
</script>

<style scoped>
.filter-clear {
  margin-left: 8rpx;
}

/* 信封卡片 */
.letter-card {
  position: relative;
  min-height: 200px;
  background: #FFFFFF;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid #E8DFD4;
  box-shadow: 
    0 4px 16px rgba(45, 27, 14, 0.06),
    0 1px 3px rgba(139, 94, 52, 0.08);
  margin-bottom: 20rpx;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.letter-card:active {
  transform: scale(0.98);
}

/* 信封顶部倒三角封口 */
.letter-flap {
  position: relative;
  height: 50px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 8px;
  background: #FFFFFF;
}

.flap-triangle {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 100px solid transparent;
  border-right: 100px solid transparent;
  border-top: 50px solid #FFF8F0;
  z-index: 1;
}

.flap-triangle::before {
  content: '';
  position: absolute;
  bottom: 2px;
  left: -97px;
  width: 0;
  height: 0;
  border-left: 97px solid transparent;
  border-right: 97px solid transparent;
  border-top: 48px solid #FFFFFF;
  z-index: 1;
}

.flap-triangle::after {
  content: '';
  position: absolute;
  top: -2px;
  left: -95px;
  width: 0;
  height: 0;
  border-left: 95px solid transparent;
  border-right: 95px solid transparent;
  border-top: 46px solid #E8DFD4;
  z-index: 0;
}

/* 信戳 */
.letter-seal {
  position: absolute;
  top: 65px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.seal-inner {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #C97B56 0%, #B95D22 50%, #9D4E1A 100%);
  box-shadow: 
    0 0 0 6px rgba(201, 123, 86, 0.2),
    0 2px 8px rgba(185, 93, 34, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: sealPulse 3s ease-in-out infinite;
}

.seal-inner.seal-default {
  background: linear-gradient(135deg, #C97B56 0%, #B95D22 50%, #9D4E1A 100%);
}

.seal-icon {
  font-size: 14px;
  color: white;
}

@keyframes sealPulse {
  0%, 100% { box-shadow: 0 0 0 6px rgba(201, 123, 86, 0.2), 0 2px 8px rgba(185, 93, 34, 0.3); }
  50% { box-shadow: 0 0 0 10px rgba(201, 123, 86, 0.15), 0 2px 12px rgba(185, 93, 34, 0.4); }
}

/* 信封内容区域 */
.letter-content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 24px 20px;
  background: #FFFFFF;
}

/* 状态标签 */
.letter-header {
  display: flex;
  justify-content: flex-end;
}

.state-badge {
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.state-badge.sealed {
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.2) 0%, rgba(255, 152, 0, 0.15) 100%);
  color: #E65100;
}

.state-badge.delivered {
  background: linear-gradient(135deg, rgba(76, 175, 80, 0.15) 0%, rgba(67, 160, 71, 0.12) 100%);
  color: #388E3C;
}

/* 标题区域 */
.letter-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.letter-title {
  font-size: 18px;
  font-weight: 700;
  color: #2B170D;
  line-height: 1.4;
  flex: 1;
  letter-spacing: 0.3px;
}

.letter-public-toggle {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(139, 94, 52, 0.1);
  color: #8D5E34;
  font-size: 11px;
  font-weight: 500;
}

.letter-public-toggle.active {
  background: linear-gradient(135deg, rgba(76, 175, 80, 0.15) 0%, rgba(67, 160, 71, 0.12) 100%);
  color: #388E3C;
}

/* 内容预览 */
.letter-preview {
  margin-top: 4px;
}

.preview-text {
  font-size: 14px;
  color: #6B5344;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-wrap;
}

/* 日期 */
.letter-date {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px dashed #E8DFD4;
}

.date-text {
  font-size: 12px;
  color: #A08060;
  font-weight: 500;
}

.loading-state {
  text-align: center;
  padding: 100px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
}

.loading-spinner {
  width: 72rpx;
  height: 72rpx;
  border: 8rpx solid rgba(212, 118, 60, 0.2);
  border-top-color: #D4763C;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  font-size: 28rpx;
  color: #8B7355;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>