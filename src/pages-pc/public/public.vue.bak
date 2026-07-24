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

      <!-- 空状态 -->
      <view class="empty-state" v-if="publicLetters.length === 0">
        <view class="empty-icon">📮</view>
        <view class="empty-text">还没有精选信笺</view>
        <view class="empty-sub">管理员审核通过的信笺将展示在这里</view>
        <view class="pc-btn-primary" @click="goToCreate" v-if="!isAdmin">✎ 写一封信</view>
      </view>

      <!-- 信笺列表 -->
      <view class="public-grid" v-else>
        <view
          v-for="letter in publicLetters"
          :key="letter._id"
          class="public-card"
          :class="['template-' + letter.templateId, { 'is-sealed': letter.status === 'sealed' && !letter.isPublic }]"
          @click="goToDetail(letter)"
        >
          <view class="envelope-card" :class="{ 'is-sealed': letter.status === 'sealed' && !letter.isPublic }">
            <view class="envelope-top">
              <view class="envelope-icon">✉</view>
              <view class="envelope-badges">
                <text v-if="letter.isFeatured" class="featured-badge">精选</text>
                <text class="status-tag" :class="letter.status">{{ getStatusText(letter.status) }}</text>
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
              <view class="preview-signature-name">{{ getSenderName(previewLetter) }}</view>
              <view class="preview-signature-date">写于 {{ formatDateShort(previewLetter.createdAt) }}</view>
              <view class="preview-signature-sendto">寄往 {{ formatDateShort(previewLetter.deliveryTime) }}</view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadLetters, loadUser } from '@/utils/storage.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

export default {
  name: 'PublicLetters',
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      publicLetters: [],
      showPreviewModal: false,
      previewLetter: null,
      currentTheme: 'warm',
      isAdmin: false
    }
  },
  computed: {},
  onShow() {
    this.loadUserStatus()
    this.loadFeaturedLetters()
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
    loadFeaturedLetters() {
      const allLetters = loadLetters()
      this.publicLetters = allLetters
        .filter(l => l.isFeatured === true)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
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
    goToCreate() {
      if (this.isAdmin) {
        uni.showToast({ title: '管理员无法访问写信功能', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: '/pages-pc/create/create'
      })
    }
  }
}
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #F5EFE6;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
}

  .public-page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 40rpx;
    padding-bottom: 80rpx;
    position: relative;
    z-index: 1;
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

.public-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24rpx;
}

.public-card {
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

.public-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 32px rgba(45, 27, 14, 0.12);
  border-color: rgba(212, 118, 60, 0.3);
}

.envelope-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 160px;
  padding: 18px 20px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,247,233,0.9));
  border: 1px solid rgba(212, 118, 60, 0.18);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.6);
}

.envelope-card.is-sealed {
  background: linear-gradient(135deg, rgba(250,245,235,0.95), rgba(243,234,220,0.9));
  border-style: dashed;
}

.envelope-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.envelope-icon {
  font-size: 1.2rem;
}

.envelope-badges {
  display: flex;
  gap: 8px;
  align-items: center;
}

.envelope-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  justify-content: center;
}

.envelope-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: #2D1B0E;
  line-height: 1.4;
}

.envelope-hint {
  font-size: 0.85rem;
  color: #8B7355;
}

.envelope-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(45, 27, 14, 0.08);
  font-size: 0.8rem;
  color: #8B7355;
}

.envelope-reply {
  color: #D4763C;
  font-weight: 600;
}

.public-card.template-classic {
  background: linear-gradient(180deg, #FFFAF3 0%, #FFF3E4 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Cline x1='0' y1='23' x2='100' y2='23' stroke='%23D4A574' stroke-width='0.5' opacity='0.12'/%3E%3C/svg%3E");
}

.public-card.template-warm {
  background: linear-gradient(180deg, #FFF7ED 0%, #FFEDD5 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 20 Q10 12 20 20 T40 20' stroke='%23F59E0B' stroke-width='0.5' fill='none' opacity='0.1'/%3E%3C/svg%3E");
}

.public-card.template-pink {
  background: linear-gradient(180deg, #FDF2F8 0%, #FCE7F3 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='24' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='12' cy='12' r='1.5' fill='%23EC4899' opacity='0.1'/%3E%3C/svg%3E");
}

.public-card.template-ocean {
  background: linear-gradient(135deg, #E8F4F8 0%, #D0E8F2 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='60' height='30' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 15 Q15 5 30 15 T60 15' stroke='%2306B6D4' stroke-width='0.5' fill='none' opacity='0.12'/%3E%3C/svg%3E");
}

.public-card.template-green {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='30' height='30' xmlns='http://www.w3.org/2000/svg'%3E%3Cellipse cx='15' cy='15' rx='2' ry='5' fill='%2310B981' opacity='0.08' transform='rotate(45 15 15)'/%3E%3C/svg%3E");
}

.public-card.template-vintage {
  background: linear-gradient(135deg, #F5E6D3 0%, #E8D5BF 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 0v40M0 20h40' stroke='%2392400E' stroke-width='0.3' opacity='0.06'/%3E%3C/svg%3E");
}

.public-card.template-starry {
  background: linear-gradient(135deg, #5a5a8a 0%, #6a6aaa 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='30' cy='30' r='1' fill='%23FFF' opacity='0.25'/%3E%3Ccircle cx='10' cy='10' r='0.5' fill='%23FFF' opacity='0.2'/%3E%3Ccircle cx='50' cy='50' r='0.5' fill='%23FFF' opacity='0.2'/%3E%3C/svg%3E");
}

.public-card.template-night {
  background: linear-gradient(135deg, #505080 0%, #606090 100%);
  background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='50' cy='10' r='3' fill='%23FFE44D' opacity='0.15'/%3E%3Ccircle cx='15' cy='45' r='0.8' fill='%23FFF' opacity='0.2'/%3E%3Ccircle cx='40' cy='50' r='0.6' fill='%23FFF' opacity='0.15'/%3E%3C/svg%3E");
}

.public-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16rpx;
}

.public-card-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #2D1B0E;
  flex: 1;
  margin-right: 12rpx;
  line-height: 1.4;
}

.public-card-tags {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.public-badge {
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  font-size: 0.75rem;
  font-weight: 500;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.featured-badge {
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  font-size: 0.75rem;
  font-weight: 600;
  background: linear-gradient(135deg, #F6C445 0%, #E8A820 100%);
  color: #5C3D00;
}

.sealed-badges {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 8rpx;
}

.status-tag {
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  font-size: 0.75rem;
  font-weight: 500;
  flex-shrink: 0;
}

.status-tag.delivered {
  background: #FFF7E0;
  color: #D4763C;
}

.public-card-preview {
  font-size: 0.85rem;
  color: #6B5E52;
  line-height: 1.6;
  flex: 1;
  margin-bottom: 16rpx;
  overflow: hidden;
}

.public-card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  color: #8B7355;
  border-top: 1px solid rgba(45, 27, 14, 0.06);
  padding-top: 12rpx;
}

.public-card-reply {
  color: #D4763C;
  font-weight: 500;
}



/* 封印中状态 */
.public-card.is-sealed {
  background: linear-gradient(135deg, #faf8f5 0%, #f5f0e8 100%);
  border-style: dashed;
  border-color: rgba(139, 115, 85, 0.2);
}

.public-card-sealed {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  flex: 1;
  justify-content: center;
  gap: 12rpx;
}

.sealed-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(212, 118, 60, 0.1), rgba(196, 86, 74, 0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 4rpx;
}

.sealed-icon {
  font-size: 1.5rem;
}

.sealed-countdown {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.countdown-label {
  font-size: 0.75rem;
  color: #8B7355;
}

.countdown-value {
  font-size: 1.1rem;
  font-weight: 700;
  color: #D4763C;
}

.sealed-hint {
  font-size: 0.72rem;
  color: #B0A091;
  margin-top: 4rpx;
}

.empty-state {
  text-align: center;
  padding: 120rpx 40rpx;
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
  .public-grid {
    grid-template-columns: 1fr;
  }

  .public-page {
    padding: 20rpx;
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
  padding-top: 24px;
  border-top: 1px dashed #e8dfd4;
}

.preview-signature-name {
  font-size: 1rem;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 6px;
}

.preview-signature-date,
.preview-signature-sendto {
  font-size: 0.85rem;
  color: #8B7355;
  margin-top: 4px;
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
