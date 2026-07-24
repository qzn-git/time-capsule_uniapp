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
        <view class="pc-filter-tag" :class="{ active: visibilityFilter === 'all' }" @click="setVisibilityFilter('all')">全部可见</view>
        <view class="pc-filter-tag featured-filter" :class="{ active: visibilityFilter === 'featured' }" @click="setVisibilityFilter('featured')">精选</view>
        <view class="pc-filter-tag public-filter" :class="{ active: visibilityFilter === 'public' }" @click="setVisibilityFilter('public')">公开</view>
        <view class="pc-filter-tag private-filter" :class="{ active: visibilityFilter === 'private' }" @click="setVisibilityFilter('private')">私密</view>
      </view>

      <!-- 信笺列表 -->
      <view class="public-grid" v-if="filteredUserLetters.length > 0">
        <view
          v-for="letter in filteredUserLetters"
          :key="letter._id"
          class="public-card"
          :class="[
            'template-' + letter.templateId,
            { 'is-sealed': letter.status === 'sealed' && !letter.isPublic, 'is-delivered': letter.status === 'delivered' }
          ]"
          @click="handleLetterClick(letter)"
        >
          <!-- 统一的标题行 -->
          <view class="public-card-top">
            <text class="public-card-title">{{ letter.title }}</text>
            <view class="public-card-tags">
              <text v-if="letter.isFeatured" class="featured-badge">精选</text>
              <text :class="letter.isPublic ? 'public-badge' : 'private-badge'" class="toggle-badge" @click.stop="togglePublic(letter)">{{ letter.isPublic ? '公开' : '私密' }}</text>
              <text class="status-tag" :class="letter.status">{{ getStatusText(letter.status) }}</text>
              <text class="card-delete-btn" @click.stop="handleDeleteClick(letter)">🗑</text>
            </view>
          </view>

          <EnvelopeCard :letter="letter" :showToggle="true" @open="openLetter" @toggle-public="togglePublic" />


        </view>
      </view>

      <!-- 空状态 -->
      <view class="pc-empty-state" v-else-if="userLetters.length > 0">
        <view class="pc-empty-icon">🔍</view>
        <view class="pc-empty-text">暂无{{ getFilterText() }}的信笺</view>
        <view class="pc-empty-sub">试试切换其他筛选条件</view>
      </view>
      <view class="pc-empty-state" v-else>
        <view class="pc-empty-icon">📝</view>
        <view class="pc-empty-text">还没有信笺</view>
        <view class="pc-empty-sub">写一封给未来的信，开启你的时光之旅</view>
        <view class="pc-btn-primary pc-empty-btn" @click="goToCreate">✎ 写一封信</view>
      </view>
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
                <view class="preview-signature-name">{{ getSenderName() }}</view>
              </view>
              <view class="preview-signature-date">写于 {{ formatDateShort(previewLetter.createdAt) }}<text v-if="previewLetter.location"> · {{ previewLetter.location }}</text></view>
              <view class="preview-signature-sendto">寄往 {{ formatDateShort(previewLetter.deliveryTime) }}</view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadUser, loadLetters, saveLetters } from '@/utils/storage.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'
import EnvelopeCard from '@/components/EnvelopeCard.vue'

const MOCK_PREFIX = 'mock_'

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground,
    EnvelopeCard
  },
  data() {
    return {
      userLetters: [],
      letterFilter: 'all',
      visibilityFilter: 'all',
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
      // 状态筛选
      if (this.letterFilter !== 'all') {
        list = list.filter(l => l.status === this.letterFilter)
      }
      // 可见性筛选
      if (this.visibilityFilter === 'featured') {
        list = list.filter(l => l.isFeatured)
      } else if (this.visibilityFilter === 'public') {
        list = list.filter(l => l.isPublic)
      } else if (this.visibilityFilter === 'private') {
        list = list.filter(l => !l.isPublic)
      }
      return list
    }
  },
  onShow() {
    if (this.checkAdminRedirect()) return
    this.refreshData()
  },
  methods: {
    checkAdminRedirect() {
      const user = loadUser()
      if (user.isAdmin) {
        uni.showToast({ title: '管理员无法访问我的信笺', icon: 'none' })
        setTimeout(() => {
          uni.redirectTo({ url: '/pages-pc/index/index' })
        }, 800)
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
    refreshData() {
      const user = loadUser()
      const letters = loadLetters()
      // 管理员清空信笺数据
      if (user && user.isAdmin) {
        this.userLetters = []
        this.stats = { total: 0, sealed: 0, delivered: 0 }
        return
      }
      this.userLetters = letters.filter(l => l._id && !l._id.startsWith(MOCK_PREFIX))
      const stats = { total: this.userLetters.length, sealed: 0, delivered: 0 }
      this.userLetters.forEach(l => {
        if (stats[l.status] !== undefined) {
          stats[l.status]++
        }
      })
      this.stats = stats
    },
    setLetterFilter(filter) {
      this.letterFilter = filter
    },
    setVisibilityFilter(filter) {
      this.visibilityFilter = filter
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
    openLetter(letter) {
      letter.openedAt = new Date().toISOString()
      saveLetters(this.userLetters)
      this.refreshData()
      uni.showToast({ title: '已拆封 ✉️', icon: 'success', duration: 1500 })
      this.$nextTick(() => {
        this.previewLetter = letter
        this.showPreviewModal = true
      })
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
    togglePublic(letter) {
      // 精选信笺禁止切换状态
      if (letter.isFeatured) {
        uni.showToast({
          title: '精选信笺不可更改状态',
          icon: 'none',
          duration: 2000
        })
        return
      }
      letter.isPublic = !letter.isPublic
      saveLetters(this.userLetters)
      uni.showToast({
        title: letter.isPublic ? '已设为公开' : '已设为私密',
        icon: 'none'
      })
    },
    handleDeleteClick(letter) {
      this.deleteTarget = letter
      this.showDeleteConfirm = true
    },
    confirmDelete() {
      if (!this.deleteTarget) return
      const idx = this.userLetters.findIndex(l => l._id === this.deleteTarget._id)
      if (idx !== -1) {
        this.userLetters.splice(idx, 1)
        saveLetters(this.userLetters)
        uni.showToast({ title: '已删除', icon: 'success' })
      }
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
          return `还有${years}年${remainingDays}天解锁`
        }
        return `还有${days}天解锁`
      } else if (letter.openedAt) {
        return '拆封于' + this.formatDateShort(letter.openedAt)
      } else {
        return '送达于' + this.formatDateShort(letter.deliveryTime)
      }
    }
  }
}
</script>

<style scoped>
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
    grid-template-columns: repeat(4, 1fr);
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

  /* 信笺卡片网格 - 与公开信笺页面一致 */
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
    font-size: 1.03rem;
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

  .featured-badge {
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-size: 0.75rem;
    font-weight: 600;
    background: linear-gradient(135deg, #F6C445 0%, #E8A820 100%);
    color: #5C3D00;
  }

  .public-badge {
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-size: 0.75rem;
    font-weight: 500;
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
  }

  .private-badge {
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-size: 0.75rem;
    font-weight: 500;
    background: linear-gradient(135deg, #9E9E9E 0%, #757575 100%);
    color: white;
  }

  .toggle-badge {
    cursor: pointer;
    transition: all 0.2s;
  }

  .toggle-badge:hover {
    transform: scale(1.05);
    opacity: 0.85;
  }

  .card-delete-btn {
    cursor: pointer;
    font-size: 1rem;
    opacity: 0.4;
    transition: all 0.2s;
    flex-shrink: 0;
    margin-left: 4rpx;
  }

  .card-delete-btn:hover {
    opacity: 1;
    transform: scale(1.15);
  }

  .status-tag {
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-size: 0.75rem;
    font-weight: 500;
    flex-shrink: 0;
  }

  .status-tag.sealed {
    background: #FFF3E0;
    color: #D4763C;
  }

  .status-tag.delivered {
    background: #D1FAE5;
    color: #059669;
  }

  .public-card-preview {
    font-size: 0.85rem;
    color: #6B5E52;
    line-height: 1.6;
    flex: 1;
    margin-bottom: 16rpx;
    overflow: hidden;
  }

  /* 中间图标区域（替代内容预览） */
  .card-icon-area {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    gap: 8rpx;
    margin-bottom: 16rpx;
  }

  .card-icon-wrap {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: linear-gradient(135deg, rgba(212, 118, 60, 0.1), rgba(196, 86, 74, 0.1));
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .card-icon-wrap.delivered-icon {
    background: linear-gradient(135deg, rgba(7, 193, 96, 0.1), rgba(5, 150, 105, 0.1));
    animation: envelopeBounce 2s ease-in-out infinite;
  }

  .card-icon {
    font-size: 1.4rem;
  }

  .card-icon-tip {
    font-size: 0.85rem;
    font-weight: 600;
    color: #8B7355;
  }

  .card-icon-tip.unseal-tip {
    color: #D4763C;
    cursor: pointer;
  }

  .card-icon-sub {
    font-size: 0.75rem;
    color: #B0A091;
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

  /* 待拆封状态 */
  .public-card.is-delivered {
    background: linear-gradient(135deg, #FFFDF7 0%, #FFF8EC 100%);
    border-style: dashed;
    border-color: rgba(212, 118, 60, 0.25);
  }

  .public-card.is-delivered:hover {
    border-color: rgba(212, 118, 60, 0.5);
    box-shadow: 0 8px 32px rgba(212, 118, 60, 0.15);
  }

  @keyframes envelopeBounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-6px); }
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
