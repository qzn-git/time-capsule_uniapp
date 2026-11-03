<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="drafts"></PcNav>
    <view class="drafts-content">
      <view class="drafts-header" v-if="drafts.length > 0">
        <text class="drafts-count">共 {{ drafts.length }} 篇草稿</text>
      </view>

      <view class="draft-list" v-if="drafts.length > 0">
        <view
          v-for="draft in drafts"
          :key="draft._id"
          class="draft-card"
          :class="'template-' + (draft.templateId || 'classic')"
          @tap="continueEdit(draft._id)"
        >
          <view class="draft-card-top">
            <text class="draft-title">{{ draft.title || '未命名信笺' }}</text>
            <view class="draft-status-tag">草稿</view>
          </view>
          <view class="draft-preview">{{ getContentPreview(draft.content) }}</view>
          <view class="draft-meta">
            <view class="draft-recipient" v-if="draft.recipient && draft.recipient.type">
              <text class="draft-meta-icon">📧</text>
              <text>{{ getRecipientText(draft.recipient) }}</text>
            </view>
            <view class="draft-meta-right">
              <text class="draft-date">保存于 {{ formatDateShort(draft.savedAt) }}</text>
              <view class="draft-delete-btn" @tap.stop="confirmDelete(draft._id)">
                <text>🗑</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="empty-state" v-else>
        <view class="empty-icon">📋</view>
        <view class="empty-text">暂无草稿</view>
        <view class="empty-sub">写一封信，随时保存为草稿</view>
        <view class="empty-btn" @tap="goToCreate">✎ 去写信</view>
      </view>
    </view>

    <PcFooter></PcFooter>

    <view class="modal-mask" v-if="showDeleteConfirm" @tap="showDeleteConfirm = false">
      <view class="modal-content confirm-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">确认删除</text>
          <text class="modal-close" @tap="showDeleteConfirm = false">✕</text>
        </view>
        <view class="modal-body">
          <text class="confirm-text">确定要删除这篇草稿吗？删除后无法恢复。</text>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="showDeleteConfirm = false">取消</view>
          <view class="modal-btn confirm danger" @tap="doDelete">删除</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadDrafts, deleteDraft, loadUser } from '@/utils/storage.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

const RECIPIENT_TYPES = {
  self: '自己',
  family: '亲人',
  friend: '朋友',
  lover: '爱人'
}

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      drafts: [],
      showDeleteConfirm: false,
      deleteTargetId: '',
      currentTheme: 'warm'
    }
  },
  async onShow() {
    if (this.checkAdminRedirect()) return
    await this.refreshDrafts()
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
    checkAdminRedirect() {
      const user = loadUser()
      if (user.isAdmin) {
        uni.showToast({ title: '管理员无法访问草稿功能', icon: 'none' })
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
    async refreshDrafts() {
      this.drafts = await loadDrafts()
    },
    getContentPreview(content) {
      if (!content) return '（暂无内容）'
      const text = content.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
      if (text.length > 80) {
        return text.substring(0, 80) + '...'
      }
      return text || '（暂无内容）'
    },
    getRecipientText(recipient) {
      if (!recipient || !recipient.type) return ''
      const typeName = RECIPIENT_TYPES[recipient.type] || recipient.type
      if (recipient.nickname) {
        return recipient.nickname + '（' + typeName + '）'
      }
      return typeName
    },
    formatDateShort(dateStr) {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      const now = new Date()
      const diff = now.getTime() - d.getTime()
      const minutes = Math.floor(diff / 60000)
      if (minutes < 1) return '刚刚'
      if (minutes < 60) return minutes + '分钟前'
      const hours = Math.floor(diff / 3600000)
      if (hours < 24) return hours + '小时前'
      const days = Math.floor(diff / 86400000)
      if (days < 7) return days + '天前'
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' +
             String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    },
    continueEdit(draftId) {
      uni.navigateTo({
        url: '/pages-pc/create/create?draftId=' + draftId
      })
    },
    confirmDelete(draftId) {
      this.deleteTargetId = draftId
      this.showDeleteConfirm = true
    },
    async doDelete() {
      if (this.deleteTargetId) {
        await deleteDraft(this.deleteTargetId)
        await this.refreshDrafts()
        uni.showToast({
          title: '草稿已删除',
          icon: 'success'
        })
      }
      this.showDeleteConfirm = false
      this.deleteTargetId = ''
    },
    goToCreate() {
      uni.navigateTo({
        url: '/pages-pc/create/create'
      })
    },
    goBack() {
      uni.navigateBack()
    }
  }
}
</script>

<style scoped>
.page-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: #F5EFE6;
  z-index: 100;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding-bottom: 0;
  box-sizing: border-box;
}

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32rpx;
  height: 88rpx;
  background: #FFFAF3;
  border-bottom: 1rpx solid #F0E6D8;
  flex-shrink: 0;
}

.navbar-back {
  display: flex;
  align-items: center;
  gap: 4rpx;
  cursor: pointer;
  color: #8B7355;
  font-size: 0.9rem;
  transition: opacity 0.2s;
}

.navbar-back:hover {
  opacity: 0.7;
}

.back-icon {
  font-size: 1.8rem;
  font-weight: 300;
  line-height: 1;
}

.navbar-title {
  font-size: 1.05rem;
  font-weight: 600;
  color: #2D1B0E;
}

.navbar-right {
  width: 80rpx;
}

  .drafts-content {
    flex: 1 0 auto;
    max-width: 700px;
    margin: 0 auto;
    padding: 32rpx 40rpx 60rpx;
    width: 100%;
    box-sizing: border-box;
    position: relative;
    z-index: 1;
  }

.drafts-header {
  margin-bottom: 24rpx;
}

.drafts-count {
  font-size: 0.85rem;
  color: #8B7355;
}

.draft-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.draft-card {
  background: #FFFAF3;
  border-radius: 16px;
  padding: 28rpx;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 16px rgba(45, 27, 14, 0.06);
  border-left: 5px solid #E8D5BF;
}

.draft-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(45, 27, 14, 0.12);
}

.draft-card.template-warm { border-left-color: #F5C542; }
.draft-card.template-pink { border-left-color: #F0A0B0; }
.draft-card.template-ocean { border-left-color: #7EC8E3; }
.draft-card.template-green { border-left-color: #8BC34A; }
.draft-card.template-vintage { border-left-color: #C8A87C; }
.draft-card.template-starry { border-left-color: #7B68EE; }
.draft-card.template-night { border-left-color: #5B5B8A; }
.draft-card.template-lavender { border-left-color: #C4A4E8; }
.draft-card.template-sunset { border-left-color: #F4A460; }
.draft-card.template-sakura { border-left-color: #F5A0B8; }
.draft-card.template-autumn { border-left-color: #E8A838; }

.draft-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.draft-title {
  font-size: 1.05rem;
  font-weight: 600;
  color: #2D1B0E;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.draft-status-tag {
  font-size: 0.72rem;
  padding: 4rpx 16rpx;
  border-radius: 10px;
  background: rgba(212, 118, 60, 0.1);
  color: #D4763C;
  font-weight: 500;
  flex-shrink: 0;
  margin-left: 16rpx;
}

.draft-preview {
  font-size: 0.88rem;
  color: #6B5A4A;
  line-height: 1.6;
  margin-bottom: 20rpx;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.draft-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 16rpx;
  border-top: 1px dashed #E8DFD4;
}

.draft-recipient {
  display: flex;
  align-items: center;
  gap: 6rpx;
  font-size: 0.78rem;
  color: #8B7355;
}

.draft-meta-icon {
  font-size: 0.85rem;
}

.draft-meta-right {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.draft-date {
  font-size: 0.78rem;
  color: #A09080;
}

.draft-delete-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  border-radius: 50%;
  background: #f5f0e8;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 1rem;
}

.draft-delete-btn:hover {
  background: #FFE4E4;
  transform: scale(1.1);
}

.empty-state {
  text-align: center;
  padding: 80rpx 0;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 20rpx;
}

.empty-text {
  font-size: 1.1rem;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 8rpx;
}

.empty-sub {
  font-size: 0.9rem;
  color: #8B7355;
  margin-bottom: 28rpx;
}

.empty-btn {
  display: inline-block;
  padding: 16rpx 48rpx;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
  border-radius: 12px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 16px rgba(212, 118, 60, 0.3);
}

.empty-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(212, 118, 60, 0.4);
}

.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.confirm-modal {
  width: 420px;
  background: white;
  border-radius: 16px;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 32rpx;
  border-bottom: 1px solid #F0E6D8;
}

.modal-title {
  font-size: 1.05rem;
  font-weight: 600;
  color: #2D1B0E;
}

.modal-close {
  font-size: 1.2rem;
  color: #999;
  cursor: pointer;
}

.modal-body {
  padding: 32rpx;
}

.confirm-text {
  font-size: 0.95rem;
  color: #5C4A3A;
  line-height: 1.6;
}

.modal-actions {
  display: flex;
  gap: 16rpx;
  padding: 0 32rpx 32rpx;
}

.modal-btn {
  flex: 1;
  padding: 20rpx;
  border-radius: 12px;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-btn.cancel {
  background: #f5f0e8;
  color: #8B7355;
}

.modal-btn.cancel:hover {
  background: #e8dfd4;
}

.modal-btn.confirm {
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.modal-btn.confirm:hover {
  opacity: 0.9;
}

.modal-btn.confirm.danger {
  background: linear-gradient(135deg, #E74C3C 0%, #C0392B 100%);
}
</style>
