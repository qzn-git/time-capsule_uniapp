<template>
  <view class="page-container admin-page">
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
          <view class="stat-value">{{ imageCount }}</view>
          <view class="stat-name">图片总数</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ lettersWithImage.length }}</view>
          <view class="stat-name">含图片信笺</view>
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

      <view class="section-tabs">
        <view
          class="section-tab"
          :class="{ active: activeTab === 'letters' }"
          @click="activeTab = 'letters'"
        >信笺列表</view>
        <view
          class="section-tab"
          :class="{ active: activeTab === 'images' }"
          @click="activeTab = 'images'"
        >图片内容</view>
      </view>

      <!-- 信笺列表 -->
      <view v-if="activeTab === 'letters'" class="letter-list">
        <view
          v-for="letter in letters"
          :key="letter._id"
          class="admin-letter-card"
          :class="'template-' + letter.templateId"
        >
          <view class="letter-main">
            <view class="letter-row">
              <text class="letter-title">{{ letter.title || '未命名信笺' }}</text>
              <text class="letter-status" :class="letter.status">{{ getStatusText(letter.status) }}</text>
            </view>
            <view class="letter-row meta">
              <text>创建时间：{{ formatDate(letter.createdAt) }}</text>
              <text>送达时间：{{ formatDate(letter.deliveryTime) }}</text>
            </view>
            <view class="letter-preview" v-if="letter.content" v-html="cleanPreview(letter.content)"></view>
            <view class="letter-images" v-if="extractImages(letter.content).length > 0">
              <text class="image-label">含 {{ extractImages(letter.content).length }} 张图片</text>
              <view class="image-thumbs">
                <image
                  v-for="(src, idx) in extractImages(letter.content).slice(0, 4)"
                  :key="idx"
                  :src="src"
                  mode="aspectFill"
                  class="image-thumb"
                  @click="previewImage(src, extractImages(letter.content))"
                ></image>
              </view>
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

        <view class="empty-state" v-if="letters.length === 0">
          <view class="empty-icon">📭</view>
          <view class="empty-text">暂无任何信笺</view>
        </view>
      </view>

      <!-- 图片内容 -->
      <view v-else class="image-gallery">
        <view class="gallery-grid" v-if="allImages.length > 0">
          <view
            v-for="(item, idx) in allImages"
            :key="idx"
            class="gallery-item"
          >
            <image
              :src="item.src"
              mode="aspectFill"
              class="gallery-img"
              @click="previewImage(item.src, allImages.map(i => i.src))"
            ></image>
            <view class="gallery-info">
              <text class="gallery-title">{{ item.letterTitle }}</text>
              <text class="gallery-time">{{ formatDate(item.createdAt) }}</text>
            </view>
          </view>
        </view>

        <view class="empty-state" v-else>
          <view class="empty-icon">🖼️</view>
          <view class="empty-text">暂无任何图片内容</view>
        </view>
      </view>
    </view>

    <TabBar current="mine"></TabBar>
  </view>
</template>

<script>
import { loadLetters, deleteLetter as deleteLetterApi, setFeatured, createLetter, loadUser, MOCK_LETTERS } from '@/utils/storage.js'
import TabBar from '@/components/TabBar.vue'

export default {
  components: {
    TabBar
  },
  data() {
    return {
      letters: [],
      activeTab: 'letters',
      user: {
        hasLogin: false,
        isAdmin: false
      }
    }
  },
  computed: {
    lettersWithImage() {
      return this.letters.filter(l => this.extractImages(l.content).length > 0)
    },
    allImages() {
      const images = []
      this.letters.forEach(letter => {
        const srcs = this.extractImages(letter.content)
        srcs.forEach(src => {
          images.push({
            src,
            letterId: letter._id,
            letterTitle: letter.title || '未命名信笺',
            createdAt: letter.createdAt
          })
        })
      })
      return images
    },
    imageCount() {
      return this.allImages.length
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
    checkPermission() {
      this.user = loadUser()
      if (!this.user.hasLogin) {
        uni.showModal({
          title: '提示',
          content: '请先登录管理员账号',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages/mine/mine?action=login' })
          }
        })
      }
    },
    async loadData() {
      this.letters = (await loadLetters()).filter(l => l.isPublic !== false)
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
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    },
    deleteLetter(id) {
      uni.showModal({
        title: '确认删除',
        content: '删除后不可恢复，确定要删除该信笺吗？',
        confirmColor: '#C4564A',
        success: async (res) => {
          if (res.confirm) {
            await deleteLetterApi(id)
            this.letters = (await loadLetters()).filter(l => l.isPublic !== false)
            uni.showToast({
              title: '已删除',
              icon: 'success'
            })
          }
        }
      })
    },
    async toggleFeatured(letter) {
      const newFeatured = !letter.isFeatured
      await setFeatured(letter._id, newFeatured)
      this.letters = (await loadLetters()).filter(l => l.isPublic !== false)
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
        success: async (res) => {
          if (res.confirm) {
            const mockLetters = this.letters.filter(l => l._id && l._id.indexOf('mock_') === 0)
            for (const m of mockLetters) {
              await deleteLetterApi(m._id)
            }
            this.letters = (await loadLetters()).filter(l => l.isPublic !== false)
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
        success: async (res) => {
          if (res.confirm) {
            const all = await loadLetters()
            const mockLetters = all.filter(l => l._id && l._id.indexOf('mock_') === 0)
            for (const m of mockLetters) {
              await deleteLetterApi(m._id)
            }
            for (const m of MOCK_LETTERS) {
              const copy = JSON.parse(JSON.stringify(m))
              await createLetter(copy)
            }
            this.letters = (await loadLetters()).filter(l => l.isPublic !== false)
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
.admin-page {
  min-height: 100vh;
  background: #F5EFE6;
  padding-bottom: 120rpx;
  box-sizing: border-box;
}

.admin-content {
  padding: 32rpx 24rpx;
  box-sizing: border-box;
}

.admin-header {
  margin-bottom: 32rpx;
}

.admin-title {
  display: flex;
  align-items: center;
  font-size: 40rpx;
  font-weight: 700;
  color: #2D1B0E;
  margin-bottom: 12rpx;
}

.admin-title-icon {
  font-size: 44rpx;
  margin-right: 16rpx;
}

.admin-subtitle {
  color: #8B7355;
  font-size: 26rpx;
}

.admin-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 32rpx;
}

.stat-card {
  flex: 1;
  min-width: 120rpx;
  background: #FFFAF3;
  border-radius: 20rpx;
  padding: 24rpx 12rpx;
  text-align: center;
  box-shadow: 0 4rpx 20rpx rgba(45, 27, 14, 0.06);
}

.stat-value {
  font-size: 44rpx;
  font-weight: 700;
  color: #D4763C;
  margin-bottom: 8rpx;
}

.stat-name {
  font-size: 22rpx;
  color: #8B7355;
}

.admin-actions {
  display: flex;
  gap: 16rpx;
  margin-bottom: 32rpx;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  text-align: center;
  flex: 1;
}

.action-btn.clear {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
  border: 1rpx solid rgba(196, 86, 74, 0.2);
}

.action-btn.reset {
  background: rgba(212, 118, 60, 0.1);
  color: #D4763C;
  border: 1rpx solid rgba(212, 118, 60, 0.2);
}

.action-icon {
  font-size: 32rpx;
}

.section-tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 32rpx;
}

.section-tab {
  padding: 16rpx 32rpx;
  border-radius: 40rpx;
  background: #FFFAF3;
  color: #8B7355;
  font-size: 28rpx;
  box-shadow: 0 2rpx 8rpx rgba(45, 27, 14, 0.04);
}

.section-tab.active {
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.letter-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.admin-letter-card {
  background: #FFFAF3;
  border-radius: 24rpx;
  padding: 28rpx;
  box-shadow: 0 4rpx 20rpx rgba(45, 27, 14, 0.06);
  display: flex;
  gap: 20rpx;
  justify-content: space-between;
}

.letter-main {
  flex: 1;
  min-width: 0;
}

.letter-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 12rpx;
}

.letter-row.meta {
  color: #8B7355;
  font-size: 24rpx;
  gap: 20rpx;
  flex-wrap: wrap;
}

.letter-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #2D1B0E;
}

.letter-status {
  font-size: 22rpx;
  padding: 4rpx 16rpx;
  border-radius: 16rpx;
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

.letter-preview {
  color: #7C6853;
  font-size: 26rpx;
  line-height: 1.6;
  margin-top: 16rpx;
  white-space: pre-wrap;
}

.letter-images {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx dashed #E8DFD0;
}

.image-label {
  font-size: 24rpx;
  color: #8B7355;
  margin-bottom: 12rpx;
  display: block;
}

.image-thumbs {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.image-thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  border: 1rpx solid #E8DFD0;
}

.letter-actions {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  justify-content: center;
}

.letter-actions .action-btn {
  padding: 12rpx 24rpx;
  border-radius: 12rpx;
  font-size: 26rpx;
  text-align: center;
  white-space: nowrap;
  flex: none;
}

.action-btn.view {
  background: rgba(212, 118, 60, 0.1);
  color: #D4763C;
}

.action-btn.feature {
  background: rgba(139, 115, 85, 0.1);
  color: #8B7355;
}

.action-btn.feature.active {
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.action-btn.delete {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
}

.image-gallery {
  background: #FFFAF3;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(45, 27, 14, 0.06);
}

.gallery-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.gallery-item {
  width: calc(50% - 8rpx);
  border-radius: 16rpx;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 2rpx 12rpx rgba(45, 27, 14, 0.06);
}

.gallery-img {
  width: 100%;
  height: 240rpx;
  display: block;
}

.gallery-info {
  padding: 16rpx;
}

.gallery-title {
  display: block;
  font-size: 26rpx;
  color: #2D1B0E;
  font-weight: 600;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gallery-time {
  font-size: 22rpx;
  color: #8B7355;
}

.empty-state {
  text-align: center;
  padding: 80rpx 24rpx;
  color: #8B7355;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 16rpx;
}

.empty-text {
  font-size: 28rpx;
}
</style>
