<template>
  <view class="page-container admin-page">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="admin"></PcNav>

    <view class="admin-content">
      <view class="admin-header">
        <view class="admin-title">
          <text class="admin-title-icon">🖼️</text>
          <text>信笺管理</text>
        </view>
        <view class="admin-subtitle">管理员可查看并管理所有信笺及其图片内容</view>
      </view>

      <view class="admin-stats">
        <view class="stat-card">
          <view class="stat-value">{{ letters.length }}</view>
          <view class="stat-name">全部信笺</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ mockCount }}</view>
          <view class="stat-name">演示信笺</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ userCount }}</view>
          <view class="stat-name">用户信笺</view>
        </view>
      </view>

      <view class="admin-actions">
        <view class="action-btn clear" @click="clearMockData">
          <text class="action-icon">🗑️</text>
          <text>清除演示信笺</text>
        </view>
        <view class="action-btn reset" @click="resetMockData">
          <text class="action-icon">📦</text>
          <text>重置演示信笺</text>
        </view>
      </view>

      <!-- 筛选标签 -->
      <view class="filter-groups">
        <view class="filter-row">
          <text class="filter-label">来源</text>
          <view class="filter-tags">
            <view class="filter-tag" :class="{ active: filterSource === 'all' }" @click="filterSource = 'all'">全部</view>
            <view class="filter-tag" :class="{ active: filterSource === 'mock' }" @click="filterSource = 'mock'">演示信笺</view>
            <view class="filter-tag" :class="{ active: filterSource === 'user' }" @click="filterSource = 'user'">用户信笺</view>
          </view>
        </view>
        <view class="filter-row">
          <text class="filter-label">状态</text>
          <view class="filter-tags">
            <view class="filter-tag" :class="{ active: filterStatus === 'all' }" @click="filterStatus = 'all'">全部</view>
            <view class="filter-tag" :class="{ active: filterStatus === 'sealed' }" @click="filterStatus = 'sealed'">封印中</view>
            <view class="filter-tag" :class="{ active: filterStatus === 'delivered' }" @click="filterStatus = 'delivered'">已送达</view>
          </view>
        </view>
        <view class="filter-row">
          <text class="filter-label">精选</text>
          <view class="filter-tags">
            <view class="filter-tag" :class="{ active: filterFeatured === 'all' }" @click="filterFeatured = 'all'">全部</view>
            <view class="filter-tag" :class="{ active: filterFeatured === 'featured' }" @click="filterFeatured = 'featured'">精选</view>
            <view class="filter-tag" :class="{ active: filterFeatured === 'normal' }" @click="filterFeatured = 'normal'">非精选</view>
          </view>
        </view>

      </view>

      <!-- 信笺列表 -->
      <view class="letter-list">
        <view
          v-for="letter in filteredLetters"
          :key="letter._id"
          class="admin-letter-card"
          :class="'template-' + letter.templateId"
        >
          <view class="letter-main">
            <view class="letter-row">
              <text class="letter-title">{{ letter.title || '未命名信笺' }}</text>
              <view class="letter-badges">
                <text class="letter-status" :class="letter.status">{{ getStatusText(letter.status) }}</text>
                <text class="letter-pub-badge" :class="{ public: letter.isPublic }">{{ letter.isPublic ? '公开' : '私密' }}</text>
              </view>
            </view>
            <view class="letter-user-row" v-if="getUserNickName(letter)">
              <text class="letter-user-label">发信人</text>
              <text class="letter-user-name">{{ getUserNickName(letter) }}</text>
              <text class="letter-user-account">({{ getUserAccount(letter) }})</text>
            </view>
          </view>
          <view class="letter-actions">
            <view
              class="action-btn feature"
              :class="{ active: letter.isFeatured }"
              @click="toggleFeatured(letter)"
            >{{ letter.isFeatured ? '取消精选' : '设为精选' }}</view>
            <view class="action-btn view" @click="viewDetail(letter._id)">查看</view>
            <view class="action-btn delete" @click="deleteLetter(letter._id)">删除</view>
          </view>
        </view>

        <view class="empty-state" v-if="filteredLetters.length === 0">
          <view class="empty-icon">📭</view>
          <view class="empty-text">当前筛选条件下暂无信笺</view>
        </view>
      </view>
    </view>

    <PcFooter></PcFooter>

    <!-- 信笺预览弹窗 -->
    <view class="letter-preview-mask" v-if="showDetailModal && viewingLetter" @click="closeDetailModal">
      <view class="letter-preview-modal" @click.stop>
        <view class="preview-modal-header">
          <text class="preview-modal-download" @click="saveLetterImage">⬇</text>
          <text class="preview-modal-close" @click="closeDetailModal">✕</text>
        </view>
        <view class="preview-modal-body">
          <view class="preview-letter-paper" ref="letterPaper" :class="'paper-' + (viewingLetter.templateId || 'classic')">
            <view class="preview-recipient">
              <text class="preview-recipient-label">致</text>
              <text class="preview-recipient-name">{{ getRecipientName(viewingLetter) }}</text>
              <text>：</text>
            </view>
            <view class="preview-content">
              <rich-text v-if="viewingLetter.content" :nodes="viewingLetter.content"></rich-text>
              <text v-else class="preview-empty">（信笺内容为空）</text>
            </view>
            <view class="preview-signature">
              <view class="preview-signature-row">
                <view v-if="viewingLetter.seal && viewingLetter.seal !== 'none'" class="preview-seal-overlay" :class="'seal-color-' + viewingLetter.seal">
                  <text class="preview-seal-icon">{{ getSealIcon(viewingLetter.seal) }}</text>
                </view>
                <view class="preview-signature-name">{{ getSenderName(viewingLetter) }}</view>
              </view>
              <view class="preview-signature-date">写于 {{ formatDateShort(viewingLetter.createdAt) }}<text v-if="viewingLetter.location"> · {{ viewingLetter.location }}</text></view>
              <view class="preview-signature-sendto">寄往 {{ formatDateShort(viewingLetter.deliveryTime) }}</view>
            </view>
          </view>
          <view class="detail-modal-images" v-if="extractImages(viewingLetter.content).length > 0">
            <image
              v-for="(src, idx) in extractImages(viewingLetter.content)"
              :key="idx"
              :src="src"
              mode="widthFix"
              class="detail-modal-img"
              @click="previewImage(src, extractImages(viewingLetter.content))"
            ></image>
          </view>
          <view class="detail-modal-replies" v-if="viewingLetter.replies && viewingLetter.replies.length > 0">
            <view class="detail-modal-replies-title">回信 ({{ viewingLetter.replies.length }})</view>
            <view v-for="reply in viewingLetter.replies" :key="reply._id" class="detail-modal-reply-item">
              <view class="detail-modal-reply-content">{{ reply.content }}</view>
              <view class="detail-modal-reply-time">{{ formatDateShort(reply.createdAt) }}</view>
            </view>
          </view>

        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadLetters, saveLetters, loadUser, loadUsers, MOCK_LETTERS } from '@/utils/storage.js'
import { formatDateShort } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      letters: [],
      users: [],
      filterSource: 'all',
      filterStatus: 'all',
      filterFeatured: 'all',
      showDetailModal: false,
      viewingLetter: null,
      user: {
        hasLogin: false,
        isAdmin: false
      },
      currentTheme: 'warm'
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
    filteredLetters() {
      return this.letters.filter(l => {
        // 来源筛选
        if (this.filterSource === 'mock' && (!l._id || l._id.indexOf('mock_') !== 0)) return false
        if (this.filterSource === 'user' && l._id && l._id.indexOf('mock_') === 0) return false
        // 状态筛选
        if (this.filterStatus !== 'all' && l.status !== this.filterStatus) return false
        // 精选筛选
        if (this.filterFeatured === 'featured' && !l.isFeatured) return false
        if (this.filterFeatured === 'normal' && l.isFeatured) return false
        return true
      })
    },
    mockCount() {
      return this.letters.filter(l => l._id && l._id.indexOf('mock_') === 0).length
    },
    userCount() {
      return this.letters.filter(l => !l._id || l._id.indexOf('mock_') !== 0).length
    }
  },
  onShow() {
    this.checkPermission()
    this.loadData()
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
    checkPermission() {
      this.user = loadUser()
      // 开发阶段允许直接访问，正式上线后应严格校验
      if (!this.user.isAdmin && this.user.hasLogin) {
        uni.showModal({
          title: '权限不足',
          content: '您不是管理员，无法访问信笺管理页面。',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages-pc/index/index' })
          }
        })
        return
      }
      if (!this.user.hasLogin) {
        uni.showModal({
          title: '提示',
          content: '请先登录管理员账号',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages-pc/mine/mine?action=login' })
          }
        })
      }
    },
    loadData() {
      this.letters = loadLetters().filter(l => l.isPublic !== false)
      this.users = loadUsers()
    },
    getStatusText(status) {
      const map = {
        sealed: '投递中',
        delivered: '已送达'
      }
      return map[status] || status
    },
    formatDate(iso) {
      if (!iso) return '-'
      const d = new Date(iso)
      if (isNaN(d.getTime())) return iso
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    },
    extractImages(content) {
      if (!content || typeof content !== 'string') return []
      const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi
      const matches = []
      let match
      while ((match = imgRegex.exec(content)) !== null) {
        matches.push(match[1])
      }
      return matches
    },
    cleanPreview(content) {
      if (!content || typeof content !== 'string') return ''
      // 去除图片标签，仅保留文本预览
      const text = content.replace(/<img[^>]*>/gi, ' [图片] ').replace(/<[^>]+>/g, ' ')
      return text.length > 120 ? text.slice(0, 120) + '...' : text
    },
    previewImage(current, urls) {
      uni.previewImage({
        current,
        urls
      })
    },
    viewDetail(id) {
      const letter = this.letters.find(l => l._id === id)
      if (letter) {
        this.viewingLetter = letter
        this.showDetailModal = true
      }
    },
    closeDetailModal() {
      this.showDetailModal = false
      this.viewingLetter = null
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
      // 通过userId从用户列表获取昵称
      if (letter.userId) {
        const user = this.users.find(u => u._id === letter.userId)
        if (user && user.nickName) return user.nickName
      }
      return '匿名用户'
    },
    getUserAccount(letter) {
      // mock信笺显示"演示"
      if (letter._id && letter._id.startsWith('mock_')) return '演示'
      if (letter.userId) {
        const user = this.users.find(u => u._id === letter.userId)
        if (user) return user.email || user.phone || user.nickName || user._id
      }
      return letter.senderName || '未知'
    },
    getUserNickName(letter) {
      // 通过userId获取用户昵称用于卡片显示
      if (letter._id && letter._id.startsWith('mock_')) return ''
      if (letter.userId) {
        const user = this.users.find(u => u._id === letter.userId)
        if (user) return user.nickName || ''
      }
      if (letter.senderName) return letter.senderName
      return ''
    },
    formatDateShort,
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
    deleteLetter(id) {
      uni.showModal({
        title: '确认删除',
        content: '删除后不可恢复，确定要删除该信笺吗？',
        confirmColor: '#C4564A',
        success: (res) => {
          if (res.confirm) {
            const filtered = this.letters.filter(l => l._id !== id)
            saveLetters(filtered)
            this.letters = filtered
            uni.showToast({
              title: '已删除',
              icon: 'success'
            })
          }
        }
      })
    },
    toggleFeatured(letter) {
      const newFeatured = !letter.isFeatured
      letter.isFeatured = newFeatured
      // 精选信笺一定是公开的
      if (newFeatured) {
        letter.isPublic = true
      }
      saveLetters(this.letters)
      uni.showToast({
        title: newFeatured ? '已设为精选并公开' : '已取消精选',
        icon: 'none'
      })
    },
    clearMockData() {
      uni.showModal({
        title: '清除演示信笺',
        content: '确定要清除所有演示信笺吗？你创建的信笺不会受影响。',
        confirmColor: '#C4564A',
        success: (res) => {
          if (res.confirm) {
            const userLetters = this.letters.filter(l => !l._id || l._id.indexOf('mock_') !== 0)
            saveLetters(userLetters)
            this.letters = userLetters
            uni.showToast({
              title: '演示信笺已清除',
              icon: 'success'
            })
          }
        }
      })
    },
    resetMockData() {
      uni.showModal({
        title: '重置演示信笺',
        content: '确定要重置演示信笺吗？你创建的信笺不会受影响。',
        success: (res) => {
          if (res.confirm) {
            const userLetters = this.letters.filter(l => !l._id || l._id.indexOf('mock_') !== 0)
            const fresh = JSON.parse(JSON.stringify(MOCK_LETTERS))
            const all = fresh.concat(userLetters)
            saveLetters(all)
            this.letters = all
            uni.showToast({
              title: '演示信笺已重置',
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

.admin-content {
  flex: 1 0 auto;
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 24px 0;
  box-sizing: border-box;
  width: 100%;
  position: relative;
  z-index: 1;
}

.admin-header {
  margin-bottom: 28px;
}

.admin-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 1.5rem;
  font-weight: 700;
  color: #2D1B0E;
  margin-bottom: 8px;
}

.admin-title-icon {
  font-size: 1.6rem;
}

.admin-subtitle {
  color: #8B7355;
  font-size: 0.9rem;
}

.admin-stats {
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

.admin-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.action-btn.clear {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
  border: 1px solid rgba(196, 86, 74, 0.2);
}

.action-btn.clear:hover {
  background: rgba(196, 86, 74, 0.15);
}

.action-btn.reset {
  background: rgba(212, 118, 60, 0.1);
  color: #D4763C;
  border: 1px solid rgba(212, 118, 60, 0.2);
}

.action-btn.reset:hover {
  background: rgba(212, 118, 60, 0.15);
}

.action-icon {
  font-size: 1rem;
}

.filter-groups {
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

.letter-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 0 0 40px 0;
}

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

.letter-row.meta {
  color: #8B7355;
  font-size: 0.8rem;
  gap: 16px;
  flex-wrap: wrap;
}

.letter-user-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 0.8rem;
}

.letter-user-label {
  color: #8B7355;
  font-weight: 500;
}

.letter-user-name {
  color: #D4763C;
  font-weight: 600;
}

.letter-user-account {
  color: #A9A9A9;
  font-size: 0.75rem;
}

.letter-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #2D1B0E;
}

.letter-status {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 600;
}

.letter-status.sealed {
  background: #FEF3C7;
  color: #D97706;
}

.letter-status.delivered {
  background: #DBEAFE;
  color: #2563EB;
}

.letter-badges {
  display: flex;
  gap: 6px;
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

.letter-preview {
  color: #7C6853;
  font-size: 0.9rem;
  line-height: 1.6;
  margin-top: 10px;
  white-space: pre-wrap;
}

.letter-images {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #E8DFD0;
}

.image-label {
  font-size: 0.8rem;
  color: #8B7355;
  margin-bottom: 8px;
  display: block;
}

.image-thumbs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.image-thumb {
  width: 72px;
  height: 72px;
  border-radius: 8px;
  object-fit: cover;
  cursor: pointer;
  border: 1px solid #E8DFD0;
}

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

.action-btn.feature {
  background: rgba(139, 115, 85, 0.1);
  color: #8B7355;
}

.action-btn.feature:hover {
  background: rgba(139, 115, 85, 0.2);
}

.action-btn.feature.active {
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.action-btn.delete {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
}

.action-btn.delete:hover {
  background: rgba(196, 86, 74, 0.2);
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #8B7355;
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 12px;
}

.empty-text {
  font-size: 1rem;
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
  max-width: 680px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.preview-modal-header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 12px 20px;
  flex-shrink: 0;
}

.preview-modal-download,
.preview-modal-close {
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
  flex-shrink: 0;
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

.preview-letter-paper.paper-starry .preview-seal-overlay,
.preview-letter-paper.paper-night .preview-seal-overlay {
  border-color: rgba(255,255,255,0.5);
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
  gap: 12px;
  margin-bottom: 6px;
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

.seal-color-time { border-color: #D4A574; color: #D4A574; }
.seal-color-wax { border-color: #C4564A; color: #C4564A; }
.seal-color-heart { border-color: #E8909A; color: #E8909A; }
.seal-color-flower { border-color: #C060A0; color: #C060A0; }
.seal-color-star { border-color: #C9A050; color: #C9A050; }
.seal-color-butterfly { border-color: #60A0C0; color: #60A0C0; }
.seal-color-feather { border-color: #90B0C0; color: #90B0C0; }
.seal-color-leaf { border-color: #80A060; color: #80A060; }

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

.detail-modal-images {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-modal-img {
  width: 100%;
  border-radius: 12px;
  cursor: pointer;
  display: block;
}

.detail-modal-info {
  margin-top: 20px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 12px;
  padding: 16px;
}

.detail-modal-info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
}

.detail-modal-info-row + .detail-modal-info-row {
  border-top: 1px solid rgba(45, 27, 14, 0.06);
}

.detail-modal-info-label {
  font-size: 0.85rem;
  color: #8B7355;
}

.detail-modal-info-value {
  font-size: 0.85rem;
  color: #2D1B0E;
  font-weight: 500;
}

.detail-modal-replies {
  margin-top: 20px;
}

.detail-modal-replies-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 12px;
}

.detail-modal-reply-item {
  background: rgba(255, 255, 255, 0.6);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 10px;
}

.detail-modal-reply-content {
  font-size: 0.9rem;
  color: #2D1B0E;
  line-height: 1.6;
  white-space: pre-wrap;
}

.detail-modal-reply-time {
  font-size: 0.78rem;
  color: #8B7355;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .admin-content {
    padding: 20px 16px 0;
  }

  .admin-stats {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .stat-card {
    padding: 10px 6px;
  }

  .stat-value {
    font-size: 1rem;
  }

  .stat-name {
    font-size: 0.65rem;
  }

  .admin-actions {
    flex-wrap: wrap;
  }

  .filter-groups {
    padding: 12px;
  }

  .filter-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }

  .filter-tag {
    padding: 4px 12px;
    font-size: 0.8rem;
  }

  .action-btn {
    flex: 1;
    min-width: 140px;
    padding: 10px 16px;
    font-size: 0.85rem;
  }

  .admin-letter-card {
    flex-direction: row;
    align-items: center;
    padding: 14px 16px;
    gap: 12px;
  }

  .letter-actions {
    flex-direction: row;
    justify-content: flex-end;
    gap: 8px;
  }

  .letter-actions .action-btn {
    padding: 5px 10px;
    font-size: 0.8rem;
  }

  .letter-preview-mask {
    padding: 0;
    align-items: flex-end;
  }

  .letter-preview-modal {
    max-width: 100%;
    max-height: 90vh;
    border-radius: 20px 20px 0 0;
  }

  .preview-modal-header {
    padding: 12px 16px;
  }

  .preview-modal-body {
    padding: 16px;
  }
}


</style>
