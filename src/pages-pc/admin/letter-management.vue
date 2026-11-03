<template>
  <view class="page-container admin-page">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="admin"></PcNav>

    <view class="admin-content">
      <view class="admin-header">
        <view class="admin-title">
          <text class="admin-title-icon">🖼️</text>
          <text>公开信笺管理</text>
        </view>
        <view class="admin-subtitle">管理员可查看并管理所有公开信笺</view>
      </view>

      <view class="admin-stats">
        <view class="stat-card">
          <view class="stat-value">{{ letters.length }}</view>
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
          <text class="filter-label">状态</text>
          <view class="filter-tags">
            <view class="filter-tag" :class="{ active: filterStatus === 'all' }" @click="filterStatus = 'all'">全部</view>
            <view class="filter-tag" :class="{ active: filterStatus === 'sealed' }" @click="filterStatus = 'sealed'">投递中</view>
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
    <PcLetterPreview
      :visible="showPreviewModal"
      :letter="previewLetter"
      :sender-name="getPreviewSenderName()"
      @close="closePreviewModal"
    />
  </view>
</template>

<script>
import { loadLetters, loadUsers, MOCK_LETTERS, deleteLetter, setFeatured, createLetter } from '@/utils/storage.js'
import { formatDateShort } from '@/utils/util.js'
import { useUserStore } from '@/store/user.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'
import PcLetterPreview from '@/components/PcLetterPreview.vue'

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground,
    PcLetterPreview
  },
  data() {
    return {
      letters: [],
      users: [],
      filterStatus: 'all',
      filterFeatured: 'all',
      showPreviewModal: false,
      previewLetter: null,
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
        if (this.filterStatus !== 'all' && l.status !== this.filterStatus) return false
        if (this.filterFeatured === 'featured' && !l.isFeatured) return false
        if (this.filterFeatured === 'normal' && l.isFeatured) return false
        return true
      })
    },
    sealedCount() {
      return this.letters.filter(l => l.status === 'sealed').length
    },
    deliveredCount() {
      return this.letters.filter(l => l.status === 'delivered').length
    }
  },
  async onShow() {
    await this.checkPermission()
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
    async checkPermission() {
      const userStore = useUserStore()
      try {
        // 走服务端真实身份校验：localStorage 的 isAdmin 不可信，
        // 匿名 session / 过期登录都会被 requireAdmin 拒。
        const profile = await userStore.fetchProfile()
        const role = profile && profile.role
        if (role !== 'super_admin' && role !== 'admin') {
          const err = new Error('not admin')
          err.code = 403
          throw err
        }
        await this.loadData()
      } catch (e) {
        console.warn('[admin] 权限校验失败，跳转登录：', e && e.message)
        // 401 = 未登录（可能没绑 tcbUuid 或登录态失效）→ 提示「请先登录」；
        // 403 = 已登录但非管理员 → 提示「不是管理员」，并清掉本地的管理员缓存，
        // 避免后续顶栏继续显示皇冠/「用户管理」入口造成误解。
        const code = e && e.code
        const isNotAdmin = code === 403
        const isNoLogin = code === 401
        if (isNotAdmin) {
          try { uni.removeStorageSync('time_capsule_user') } catch (_) {}
          userStore.logout()
        } else if (isNoLogin) {
          try { uni.removeStorageSync('time_capsule_user') } catch (_) {}
        }
        uni.showModal({
          title: isNotAdmin ? '无权限' : '请先登录',
          content: isNotAdmin
            ? '当前账号不是管理员，无法访问「公开信笺管理」。请用管理员账号登录后再访问。'
            : '请使用管理员账号登录后访问。',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages-pc/mine/mine?action=login' })
          }
        })
      }
    },
    async loadData() {
      this.letters = (await loadLetters()).filter(l => l.isPublic !== false)
      this.users = await loadUsers()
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
        this.previewLetter = letter
        this.showPreviewModal = true
      }
    },
    closePreviewModal() {
      this.showPreviewModal = false
      this.previewLetter = null
    },
    getPreviewSenderName() {
      if (this.previewLetter) {
        return this.getSenderName(this.previewLetter)
      }
      return ''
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
      if (letter._id && letter._id.startsWith('mock_')) return 'demo@timecapsule.com'
      if (letter.userId) {
        const user = this.users.find(u => u._id === letter.userId)
        if (user) return user.email || user.phone || user.nickName || user._id
      }
      return letter.senderName || '未知'
    },
    getUserNickName(letter) {
      if (letter._id && letter._id.startsWith('mock_')) return '演示账户'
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

    async deleteLetter(id) {
      uni.showModal({
        title: '确认删除',
        content: '删除后不可恢复，确定要删除该信笺吗？',
        confirmColor: '#C4564A',
        success: async (res) => {
          if (res.confirm) {
            await deleteLetter(id)
            await this.loadData()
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
      await this.loadData()
      uni.showToast({
        title: newFeatured ? '已设为精选并公开' : '已取消精选',
        icon: 'none'
      })
    },
    async clearMockData() {
      uni.showModal({
        title: '清除演示信笺',
        content: '确定要清除所有演示信笺吗？你创建的信笺不会受影响。',
        confirmColor: '#C4564A',
        success: async (res) => {
          if (res.confirm) {
            const mockLetters = this.letters.filter(l => l._id && l._id.indexOf('mock_') === 0)
            for (const l of mockLetters) {
              await deleteLetter(l._id)
            }
            await this.loadData()
            uni.showToast({
              title: '演示信笺已清除',
              icon: 'success'
            })
          }
        }
      })
    },
    async resetMockData() {
      uni.showModal({
        title: '重置演示信笺',
        content: '确定要重置演示信笺吗？你创建的信笺不会受影响。',
        success: async (res) => {
          if (res.confirm) {
            for (const m of MOCK_LETTERS) {
              await createLetter(m)
            }
            await this.loadData()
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
}


</style>