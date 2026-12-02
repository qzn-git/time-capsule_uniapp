<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="public"></PcNav>

    <view class="public-page">
      <view class="public-hero">
        <view class="public-hero-content">
          <h1 class="public-title">精选信笺</h1>
          <p class="public-subtitle">官方精选的优质信笺，感受文字穿越时间的力量</p>
        </view>
      </view>

      <!-- 加载中 -->
      <view class="loading-state" v-if="loading">
        <view class="loading-spinner"></view>
        <view class="loading-text">加载中...</view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-else-if="publicLetters.length === 0">
        <view class="empty-icon">📮</view>
        <view class="empty-text">还没有精选信笺</view>
        <view class="empty-sub">管理员审核通过的信笺将展示在这里</view>
        <view class="pc-btn-primary" @click="goToCreate" v-if="!isAdmin">✎ 写一封信</view>
      </view>

      <!-- 信笺列表 -->
      <view class="pc-letter-grid public-letter-grid" v-else :style="{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '28rpx', width: '100%', margin: '0 auto' }">
        <PcEnvelopeCard 
          v-for="letter in publicLetters"
          :key="letter._id"
          :letter="letter"
          :is-opening="showPreviewModal && previewLetter && previewLetter._id === letter._id"
          @open="onLetterOpen"
        />
      </view>
    </view>

    <PcFooter></PcFooter>

    <!-- 浮动打赏按钮 -->
    <view class="tip-fab" @click="openTip">
      <text class="tip-fab-heart">♥</text>
      <text class="tip-fab-text">打赏</text>
    </view>

    <!-- 信笺预览弹窗 -->
    <PcLetterPreview
      :visible="showPreviewModal"
      :letter="previewLetter"
      :sender-name="getPreviewSenderName()"
      @close="closePreviewModal"
    />
  </view>
</template>

<script>
import { loadUser } from '@/utils/storage.js'
import { useLettersStore } from '@/store/letters.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'
import PcEnvelopeCard from '@/components/PcEnvelopeCard.vue'
import PcLetterPreview from '@/components/PcLetterPreview.vue'
import { useTipStore } from '@/store/tip.js'

export default {
  name: 'PublicLetters',
  components: {
    PcNav,
    PcFooter,
    DynamicBackground,
    PcEnvelopeCard,
    PcLetterPreview
  },
  data() {
    return {
      publicLetters: [],
      loading: true,
      showPreviewModal: false,
      previewLetter: null,
      currentTheme: 'warm',
      isAdmin: false,
      tipStore: useTipStore()
    }
  },
  computed: {},
  async onShow() {
    this.loadUserStatus()
    await this.loadFeaturedLetters()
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
  methods: {
    loadUserStatus() {
      const user = loadUser()
      this.isAdmin = user.isAdmin || false
    },
    loadTheme() {
      try {
        const savedTheme = uni.getStorageSync('time_capsule_theme')
        if (savedTheme) {
          this.currentTheme = savedTheme
        }
      } catch (e) {}
    },
    async loadFeaturedLetters() {
      this.loading = true
      try {
        const store = useLettersStore()
        const letters = await store.fetchFeatured()
        this.publicLetters = letters
          .slice()
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      } catch (e) {
        console.error('[public] 加载精选信笺失败:', e)
        this.publicLetters = []
        uni.showToast({ title: '加载失败，请重试', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    formatDateShort,
    getCountdown,
    getStatusText,
    getPreview(content) {
      if (!content) return ''
      // 移除 HTML 标签
      const text = content.replace(/<[^>]+>/g, '')
      return text.substring(0, 80) + (text.length > 80 ? '...' : '')
    },
    goToDetail(letter) {
      this.previewLetter = letter
      this.showPreviewModal = true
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
    getSenderName(letter) {
      if (letter.sender && letter.sender.name) return letter.sender.name
      if (letter.senderName) return letter.senderName
      return '匿名用户'
    },
    getPreviewSenderName() {
      if (this.previewLetter) {
        return this.getSenderName(this.previewLetter)
      }
      return ''
    },
    goToCreate() {
      if (this.isAdmin) {
        uni.showToast({ title: '管理员无法访问写信功能', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: '/pages-pc/create/create'
      })
    },
    openTip() {
      this.tipStore.open()
    }
  }
}
</script>

<style>
.page-container {
  min-height: 100vh;
  background: #F5EFE6;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
}

.public-page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 40rpx 2cm;
  padding-bottom: 80rpx;
  position: relative;
  z-index: 1;
  box-sizing: border-box;
}

.public-page .pc-letter-grid {
  display: grid !important;
  grid-template-columns: repeat(3, 1fr) !important;
  gap: 28rpx !important;
}

.public-letter-grid {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(280px, 1fr)) !important;
  gap: 28rpx !important;
  width: 100% !important;
  max-width: 1400px !important;
  margin: 0 auto !important;
}

.public-hero {
  text-align: center;
  padding: 60rpx 0 40rpx;
}

.public-title {
  font-size: 2rem;
  font-weight: 800;
  color: #2D1B0E;
  margin: 0 0 16rpx;
  background: linear-gradient(90deg, #D4763C, #C4564A);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.public-subtitle {
  font-size: 1rem;
  color: #8B7355;
  margin: 0;
}

.empty-state {
  text-align: center;
  padding: 120rpx 40rpx;
}

.loading-state {
  text-align: center;
  padding: 160rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
}

.loading-spinner {
  width: 64rpx;
  height: 64rpx;
  border: 6rpx solid rgba(212, 118, 60, 0.2);
  border-top-color: #D4763C;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  font-size: 1rem;
  color: #8B7355;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 1.3rem;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 12rpx;
}

.empty-sub {
  font-size: 0.9rem;
  color: #8B7355;
  margin-bottom: 40rpx;
}

.pc-btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: white;
  padding: 16rpx 40rpx;
  border-radius: 30rpx;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 16px rgba(212, 118, 60, 0.3);
}

.pc-btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 24px rgba(212, 118, 60, 0.4);
}

@media (min-width: 769px) {
  .page-container {
    display: flex;
    flex-direction: column;
    padding-bottom: 0;
  }

  .public-page {
    flex: 1;
  }
}

@media (max-width: 768px) {
  .public-page {
    padding: 20rpx;
  }
}




/* 浮动打赏按钮 */
.tip-fab {
  position: fixed;
  right: 40rpx;
  bottom: 80rpx;
  z-index: 60;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
  box-shadow: 0 8rpx 24rpx rgba(212, 118, 60, 0.4);
  cursor: pointer;
  transition: transform 0.2s ease;
}

.tip-fab:hover {
  transform: translateY(-4rpx);
}

.tip-fab-heart {
  font-size: 40rpx;
  line-height: 1;
}

.tip-fab-text {
  font-size: 22rpx;
  margin-top: 4rpx;
}
</style>