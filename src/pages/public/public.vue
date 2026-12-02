<template>
  <view class="page-container">
    <view class="navbar">
      <view class="navbar-back" @tap="goBack">
        <text class="back-icon">‹</text>
        <text>返回</text>
      </view>
      <view class="navbar-title">精选信笺</view>
      <view class="navbar-right"></view>
    </view>

    <view class="public-content">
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
      </view>

      <!-- 信笺列表 -->
      <view class="public-list" v-else>
        <view
          v-for="letter in publicLetters"
          :key="letter._id"
          class="public-card"
          :class="['template-' + letter.templateId, { 'is-sealed': letter.status === 'sealed' }]"
          @tap="openPreview(letter)"
        >
          <view class="envelope-card" :class="{ 'is-sealed': letter.status === 'sealed' }">
            <view class="envelope-top">
              <text class="envelope-icon">✉</text>
              <view class="envelope-badges">
                <view class="status-tag" :class="letter.status">{{ getStatusText(letter.status) }}</view>
              </view>
            </view>
            <view class="envelope-body">
              <text class="envelope-title">{{ letter.title }}</text>
              <text class="envelope-hint">{{ letter.status === 'delivered' || letter.isPublic ? '点击打开信封' : '信封还未开启' }}</text>
            </view>
            <view class="envelope-footer">
              <text class="envelope-time">{{ formatDateShort(letter.createdAt) }}</text>
              <text class="envelope-reply" v-if="letter.replies && letter.replies.length > 0">{{ letter.replies.length }} 回信</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="letter-preview-mask" v-if="showPreviewModal && previewLetter" @tap="closePreviewModal">
      <view class="letter-preview-modal" @tap.stop>
        <view class="preview-modal-header">
          <text class="preview-modal-close" @tap.stop="closePreviewModal">✕</text>
        </view>
        <view class="preview-modal-body">
          <view class="preview-letter-paper" :class="'paper-' + (previewLetter.templateId || 'classic')">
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
              <view class="preview-signature-name">{{ getSenderName(previewLetter) }}</view>
              <view class="preview-signature-date">写于 {{ formatDateShort(previewLetter.createdAt) }}</view>
              <view class="preview-signature-sendto">寄往 {{ formatDateShort(previewLetter.deliveryTime) }}</view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <TabBar current="public"></TabBar>

    <!-- 浮动打赏按钮 -->
    <view class="tip-fab" @tap="openTip">
      <text class="tip-fab-heart">♥</text>
      <text class="tip-fab-text">打赏</text>
    </view>

    <TipModal></TipModal>
  </view>
</template>

<script>
import { useLettersStore } from '@/store/letters.js'
import { useTipStore } from '@/store/tip.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import TabBar from '@/components/TabBar.vue'
import TipModal from '@/components/TipModal.vue'

export default {
  name: 'PublicLetters',
  components: {
    TabBar,
    TipModal
  },
  data() {
    return {
      publicLetters: [],
      loading: true,
      showPreviewModal: false,
      previewLetter: null,
      tipStore: useTipStore()
    }
  },
  onShow() {
    this.loadFeaturedLetters()
  },
  methods: {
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
      const text = content.replace(/<[^>]+>/g, '')
      return text.substring(0, 60) + (text.length > 60 ? '...' : '')
    },
    openPreview(letter) {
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
    goBack() {
      uni.navigateBack()
    },
    openTip() {
      this.tipStore.open()
    }
  }
}
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #FFFAF3;
  padding-bottom: 120rpx;
}

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  padding: 0 32rpx;
  border-bottom: 2rpx solid #E8D5BF;
}

.navbar-back {
  display: flex;
  align-items: center;
  font-size: 30rpx;
  color: #8B7355;
}

.back-icon {
  font-size: 48rpx;
  margin-right: 4rpx;
  color: #8B7355;
}

.navbar-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #2D1B0E;
}

.navbar-right {
  width: 100rpx;
}

.public-content {
  padding: 32rpx;
}

.public-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.public-card {
  background: white;
  border-radius: 20rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 24rpx rgba(45, 27, 14, 0.06);
  position: relative;
  overflow: hidden;
}

.envelope-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 220rpx;
  padding: 24rpx;
  border-radius: 20rpx;
  background: linear-gradient(135deg, #fffdf8 0%, #fdf3e4 100%);
  border: 2rpx solid rgba(212, 118, 60, 0.18);
}

.envelope-card.is-sealed {
  background: linear-gradient(135deg, #f7f2ea 0%, #efe3d1 100%);
  border-style: dashed;
}

.envelope-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.envelope-icon {
  font-size: 44rpx;
}

.envelope-badges {
  display: flex;
  gap: 8rpx;
}

.envelope-body {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  flex: 1;
  justify-content: center;
}

.envelope-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #2D1B0E;
  line-height: 1.4;
}

.envelope-hint {
  font-size: 24rpx;
  color: #8B7355;
}

.envelope-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1px solid rgba(45, 27, 14, 0.08);
  font-size: 24rpx;
  color: #8B7355;
}

.envelope-reply {
  color: #D4763C;
  font-weight: 600;
}

.letter-preview-mask {
  position: fixed;
  inset: 0;
  background: rgba(20, 18, 15, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  z-index: 200;
}

.letter-preview-modal {
  width: min(92vw, 760rpx);
  max-height: 90vh;
  overflow: auto;
  background: #fffdf8;
  border-radius: 24rpx;
  padding: 20rpx;
  box-shadow: 0 20rpx 60rpx rgba(0,0,0,0.2);
}

.preview-modal-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12rpx;
}

.preview-modal-close {
  font-size: 36rpx;
  color: #8B7355;
}

.preview-letter-paper {
  border-radius: 20rpx;
  padding: 36rpx 32rpx;
  background: #fffaf2;
  box-shadow: inset 0 0 0 1px rgba(45,27,14,0.06);
  min-height: 480rpx;
}

.preview-recipient {
  display: flex;
  align-items: center;
  font-size: 28rpx;
  color: #6B5E52;
  margin-bottom: 24rpx;
}

.preview-recipient-label {
  margin-right: 8rpx;
}

.preview-recipient-name {
  font-weight: 600;
  color: #2D1B0E;
}

.preview-content {
  font-size: 28rpx;
  line-height: 1.8;
  color: #2D1B0E;
  white-space: pre-wrap;
}

.preview-signature {
  margin-top: 28rpx;
  text-align: right;
  color: #8B7355;
  font-size: 24rpx;
}

.preview-signature-name {
  font-weight: 700;
  color: #2D1B0E;
  margin-bottom: 8rpx;
}

.preview-empty {
  color: #999;
}

.public-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16rpx;
}

.public-card-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #2D1B0E;
  flex: 1;
  margin-right: 16rpx;
}

.public-card-tags {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.public-badge {
  padding: 4rpx 20rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 500;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.status-tag {
  padding: 4rpx 20rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 500;
  flex-shrink: 0;
}

.status-tag.delivered {
  background: #FFF7E0;
  color: #D4763C;
}

.public-card-preview {
  font-size: 28rpx;
  color: #6B5E52;
  line-height: 1.6;
  margin-bottom: 20rpx;
}

.public-card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 24rpx;
  color: #8B7355;
  border-top: 1px solid rgba(45, 27, 14, 0.06);
  padding-top: 16rpx;
}

.public-card-reply {
  color: #D4763C;
  font-weight: 500;
}

/* 封印中状态 */
.public-card.is-sealed {
  background: linear-gradient(135deg, #faf8f5 0%, #f5f0e8 100%);
  border: 2rpx dashed rgba(139, 115, 85, 0.2);
}

.public-card-sealed {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12rpx;
  padding: 20rpx 0;
}

.sealed-icon {
  font-size: 56rpx;
}

.countdown-text {
  font-size: 28rpx;
  font-weight: 600;
  color: #D4763C;
}

.sealed-hint {
  font-size: 24rpx;
  color: #B0A091;
}

.empty-state {
  text-align: center;
  padding: 200rpx 40rpx;
}

.loading-state {
  text-align: center;
  padding: 240rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32rpx;
}

.loading-spinner {
  width: 80rpx;
  height: 80rpx;
  border: 8rpx solid rgba(212, 118, 60, 0.2);
  border-top-color: #D4763C;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  font-size: 30rpx;
  color: #8B7355;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-icon {
  font-size: 100rpx;
  margin-bottom: 32rpx;
}

.empty-text {
  font-size: 36rpx;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 16rpx;
}

.empty-sub {
  font-size: 28rpx;
  color: #8B7355;
}

/* 浮动打赏按钮 */
.tip-fab {
  position: fixed;
  right: 32rpx;
  bottom: 160rpx;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
  box-shadow: 0 8rpx 24rpx rgba(212, 118, 60, 0.4);
  cursor: pointer;
}

.tip-fab-heart {
  font-size: 36rpx;
  line-height: 1;
}

.tip-fab-text {
  font-size: 22rpx;
  margin-top: 4rpx;
}
</style>
