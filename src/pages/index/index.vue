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

      <view class="letter-list" v-if="filteredLetters.length > 0">
        <view
          v-for="letter in filteredLetters"
          :key="letter._id"
          class="letter-card"
          :class="'template-' + letter.templateId"
          @tap="goToDetail(letter._id)"
        >
          <view class="letter-card-top">
            <view class="letter-title">{{ letter.title }}</view>
            <view class="letter-card-tags">
              <view
                class="letter-public-toggle"
                :class="{ active: letter.isPublic }"
                @tap.stop="togglePublic(letter)"
              >{{ letter.isPublic ? '公开' : '私密' }}</view>
              <view class="status-tag" :class="letter.status">{{ getStatusText(letter.status) }}</view>
            </view>
          </view>
          <view class="letter-card-time">
            <text class="letter-created">创建于{{ formatDateShort(letter.createdAt) }}</text>
            <text class="letter-delivery">· {{ getTimeInfo(letter) }}</text>
            <text class="reply-badge" v-if="letter.replies && letter.replies.length > 0">{{ letter.replies.length }}回信</text>
          </view>
          <view class="letter-card-preview" v-if="false">
            {{ getPreview(letter.content) }}
          </view>
          <view class="letter-envelope">
            <text class="envelope-icon">✉</text>
            <view class="envelope-hint" v-if="letter.status === 'delivered'">点击查看</view>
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
import { loadLetters, saveLetters, loadUser } from '@/utils/storage.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import TabBar from '@/components/TabBar.vue'

export default {
  components: {
    TabBar
  },
  data() {
    return {
      letters: [],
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
    refreshLetters() {
      this.letters = loadLetters().filter(l => l.isPublic !== false)
      this.calculateStats()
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
        return '还有' + getCountdown(letter.deliveryTime).replace('还有 ', '') + '解锁'
      } else if (letter.openedAt) {
        return '拆封于' + formatDateShort(letter.openedAt)
      } else {
        return '送达于' + formatDateShort(letter.deliveryTime)
      }
    },
    getPreview(content) {
      if (!content) return ''
      return content.substring(0, 60) + '...'
    },
    goToDetail(id) {
      uni.navigateTo({
        url: '/pages/detail/detail?id=' + id
      })
    },
    togglePublic(letter) {
      // 精选信笺必须保持公开
      if (letter.isFeatured && letter.isPublic) {
        uni.showToast({
          title: '精选信笺需保持公开，请先取消精选',
          icon: 'none',
          duration: 2500
        })
        return
      }
      letter.isPublic = !letter.isPublic
      saveLetters(this.letters)
      uni.showToast({
        title: letter.isPublic ? '已设为公开' : '已设为私密',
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
</style>
