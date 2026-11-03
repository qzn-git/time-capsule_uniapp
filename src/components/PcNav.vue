<template>
  <!-- #ifdef H5 -->
  <view class="pc-nav-wrapper">
    <nav class="pc-nav">
      <view class="pc-nav-inner">
        <view class="pc-logo" @click="goHome">
          <text class="pc-logo-icon">✉</text>
          <text class="pc-logo-text" data-text="时光信笺">时光信笺</text>
        </view>
        <view class="pc-nav-center">
          <text class="pc-nav-link" :class="{ active: current === 'index' }" @click="goIndex">首页</text>
          <text class="pc-nav-link" :class="{ active: current === 'public' }" @click="goPublic">精选信笺</text>
          <text class="pc-nav-link" :class="{ active: current === 'create' }" @click="goCreate" v-if="!user.isAdmin">写一封信</text>
          <text class="pc-nav-link" :class="{ active: current === 'letters' }" @click="goLetters" v-if="!user.isAdmin">我的信笺</text>
          <text class="pc-nav-link" :class="{ active: current === 'drafts' }" @click="goDrafts" v-if="!user.isAdmin">我的草稿</text>
        </view>
        <view class="pc-nav-actions">
          <view 
            class="pc-nav-action-btn" 
            :class="{ active: showThemeSelector }"
            title="切换背景"
            @mouseenter="openThemePanel"
            @mouseleave="scheduleHideTheme"
          >
            <text>🎨</text>
          </view>
          <view 
            class="pc-nav-action-btn" 
            :class="{ active: showMusicPlayer }"
            title="播放音乐"
            @mouseenter="openMusicPanel"
            @mouseleave="scheduleHideMusic"
          >
            <view class="music-icon-wrap" :class="{ playing: musicPlaying }">
              <text v-if="!musicPlaying">♪</text>
              <view v-else class="playing-bars">
                <view class="bar bar-1"></view>
                <view class="bar bar-2"></view>
                <view class="bar bar-3"></view>
                <view class="bar bar-4"></view>
              </view>
            </view>
          </view>
          <view 
            class="pc-nav-avatar" 
            :class="{ active: current === 'mine' || showAvatarMenu }"
            title="个人中心"
            @click="toggleAvatarMenu"
          >
            <template v-if="user.hasLogin">
              <image
                v-if="user.avatarUrl && user.avatarUrl.startsWith('http')"
                class="avatar-img"
                :src="user.avatarUrl"
                mode="aspectFill"
              ></image>
              <text v-else-if="user.avatarUrl" class="avatar-default">{{ user.avatarUrl }}</text>
              <text v-else class="avatar-default">👤</text>
            </template>
            <text v-else class="avatar-default">👤</text>
          </view>
          <view class="avatar-dropdown" v-if="showAvatarMenu" @click.stop>
            <view class="dropdown-item" @click="goLogin" v-if="!user.hasLogin">
              <text class="dropdown-icon">🔑</text>
              <text>登录</text>
            </view>
            <template v-if="user.hasLogin">
              <view class="dropdown-user-info">
                <view class="user-avatar-large">
                  <image v-if="user.avatarUrl && user.avatarUrl.startsWith('http')" :src="user.avatarUrl" mode="aspectFill"></image>
                  <text v-else-if="user.avatarUrl">{{ user.avatarUrl }}</text>
                  <text v-else>👤</text>
                </view>
                <view class="user-details">
                  <text class="user-nickname">{{ user.nickName || '用户' }}</text>
                  <text class="user-phone" v-if="user.phone">📱 {{ formatPhone(user.phone) }}</text>
                  <text class="user-email" v-if="user.email">📧 {{ user.email }}</text>
                </view>
              </view>
              <view class="dropdown-divider"></view>
              <view class="dropdown-item" @click="goProfile">
                <text class="dropdown-icon">👤</text>
                <text>个人信息</text>
              </view>
              <view class="dropdown-item" @click="goLetterManagement" v-if="user.hasLogin">
                <text class="dropdown-icon">📝</text>
                <text>信笺管理</text>
              </view>
              <view class="dropdown-item" @click="goUserManagement" v-if="user.isAdmin">
                <text class="dropdown-icon">👥</text>
                <text>用户管理</text>
              </view>
              <view class="dropdown-divider"></view>
              <view class="dropdown-item danger" @click="goLogout">
                <text class="dropdown-icon">🚪</text>
                <text>退出登录</text>
              </view>
            </template>
          </view>
        </view>
      </view>
    </nav>

    <view
      v-show="showThemeSelector"
      class="panel-hover-wrapper"
      @mouseenter="cancelHideTheme"
      @mouseleave="hideThemePanel"
    >
      <ThemeSelector
        :current-theme="currentTheme"
        :visible="showThemeSelector"
        @change="onThemeChange"
        @close="showThemeSelector = false"
      />
    </view>
    <view
      v-show="showMusicPlayer"
      class="panel-hover-wrapper"
      @mouseenter="cancelHideMusic"
      @mouseleave="hideMusicPanel"
    >
      <MusicPlayer
        :visible="showMusicPlayer"
        @play-state-change="onPlayStateChange"
        @close="showMusicPlayer = false"
      />
    </view>
  </view>
  <!-- #endif -->
</template>

<script>
import { loadUser } from '@/utils/storage.js'
import ThemeSelector from '@/components/ThemeSelector.vue'
import MusicPlayer from '@/components/MusicPlayer.vue'

export default {
  name: 'PcNav',
  components: {
    ThemeSelector,
    MusicPlayer
  },
  props: {
    current: {
      type: String,
      default: 'index'
    }
  },
  data() {
    return {
      user: {
        nickName: '',
        avatarUrl: '',
        hasLogin: false,
        isAdmin: false,
        phone: '',
        email: ''
      },
      showAvatarMenu: false,
      showThemeSelector: false,
      showMusicPlayer: false,
      musicPlaying: false,
      currentTheme: 'warm'
    }
  },
  mounted() {
    this.loadUserData()
    document.addEventListener('click', this.onDocumentClick)
    // 从存储加载主题
    try {
      const savedTheme = uni.getStorageSync('time_capsule_theme')
      if (savedTheme) {
        this.currentTheme = savedTheme
      }
    } catch (e) {}
  },
  beforeUnmount() {
    document.removeEventListener('click', this.onDocumentClick)
    this.cancelHideTheme()
    this.cancelHideMusic()
  },
  methods: {
    loadUserData() {
      this.user = loadUser()
    },
    onDocumentClick(e) {
      const avatarEl = this.$el.querySelector('.pc-nav-avatar')
      const dropdownEl = this.$el.querySelector('.avatar-dropdown')
      if (avatarEl && dropdownEl && !avatarEl.contains(e.target) && !dropdownEl.contains(e.target)) {
        this.showAvatarMenu = false
      }
    },
    toggleAvatarMenu() {
      if (!this.user.hasLogin) {
        this.goLogin()
        return
      }
      this.showAvatarMenu = !this.showAvatarMenu
    },
    goHome() {
      uni.redirectTo({ url: '/pages-pc/index/index' })
    },
    goIndex() {
      if (this.current === 'index') return
      uni.redirectTo({ url: '/pages-pc/index/index' })
    },
    goCreate() {
      uni.navigateTo({ url: '/pages-pc/create/create' })
    },
    goPublic() {
      if (this.current === 'public') return
      uni.redirectTo({ url: '/pages-pc/public/public' })
    },
    goLetters() {
      if (this.current === 'letters') return
      uni.redirectTo({ url: '/pages-pc/letters/letters' })
    },
    goDrafts() {
      if (this.current === 'drafts') return
      uni.navigateTo({ url: '/pages-pc/drafts/drafts' })
    },
    goMine() {
      if (this.current === 'mine') return
      uni.redirectTo({ url: '/pages-pc/mine/mine' })
    },
    goLogin() {
      this.showAvatarMenu = false
      if (this.current === 'mine') {
        this.$emit('open-login')
        return
      }
      uni.redirectTo({ url: '/pages-pc/mine/mine?action=login' })
    },
    goProfile() {
      this.showAvatarMenu = false
      uni.redirectTo({ url: '/pages-pc/mine/mine' })
    },
    goLetterManagement() {
      this.showAvatarMenu = false
      const url = this.user.isAdmin ? '/pages-pc/admin/letter-management' : '/pages-pc/mine/letter-management'
      uni.navigateTo({ url })
    },
    goUserManagement() {
      this.showAvatarMenu = false
      uni.navigateTo({ url: '/pages-pc/admin/user-management' })
    },
    goLogout() {
      uni.showModal({
        title: '退出登录',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            const d = {
              nickName: '',
              avatarUrl: '',
              hasLogin: false,
              isAdmin: false,
              phone: '',
              email: ''
            }
            uni.setStorageSync('time_capsule_user', JSON.stringify(d))
            this.user = d
            this.showAvatarMenu = false
            uni.showToast({
              title: '已退出登录',
              icon: 'success'
            })
            if (this.current === 'mine') {
              uni.redirectTo({ url: '/pages-pc/index/index' })
            }
          }
        }
      })
    },
    formatPhone(phone) {
      if (!phone || phone.length !== 11) return phone
      return phone.slice(0, 3) + '****' + phone.slice(7)
    },
    openThemePanel() {
      this.cancelHideTheme()
      this.showThemeSelector = true
      this.showMusicPlayer = false
    },
    scheduleHideTheme() {
      this._themeTimer = setTimeout(() => {
        this.showThemeSelector = false
      }, 50)
    },
    cancelHideTheme() {
      if (this._themeTimer) {
        clearTimeout(this._themeTimer)
        this._themeTimer = null
      }
    },
    hideThemePanel() {
      this.showThemeSelector = false
    },
    openMusicPanel() {
      this.cancelHideMusic()
      this.showMusicPlayer = true
      this.showThemeSelector = false
    },
    scheduleHideMusic() {
      this._musicTimer = setTimeout(() => {
        this.showMusicPlayer = false
      }, 50)
    },
    cancelHideMusic() {
      if (this._musicTimer) {
        clearTimeout(this._musicTimer)
        this._musicTimer = null
      }
    },
    hideMusicPanel() {
      this.showMusicPlayer = false
    },
    onThemeChange(theme) {
      this.currentTheme = theme
      this.showThemeSelector = false
      try {
        uni.setStorageSync('time_capsule_theme', theme)
      } catch (e) {}
      uni.$emit('global-theme-changed', theme)
    },
    onPlayStateChange(isPlaying) {
      this.musicPlaying = isPlaying
    }
  }
}
</script>

<style scoped>
/* #ifdef H5 */
.pc-nav-wrapper {
  position: relative;
  z-index: 100;
}

.pc-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 250, 243, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.3);
  transform: translateZ(0);
  will-change: transform;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overflow: visible;
}

.pc-nav-inner {
  width: 100%;
  padding: 0 3cm;
  height: 64px;
  display: flex;
  align-items: center;
  box-sizing: border-box;
}

.pc-nav-actions {
  margin-left: auto;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-shrink: 0;
  position: relative;
}

.pc-logo {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.3rem;
  font-weight: 700;
  color: #2D1B0E;
  cursor: pointer;
  transition: all 0.3s;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.5);
  margin-right: 2cm;
  flex-shrink: 0;
}

.pc-nav-center {
  display: flex;
  gap: 1.5cm;
  flex-shrink: 0;
}

.pc-logo-icon {
  font-size: 2rem;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(212, 118, 60, 0.4);
  transform: rotate(-3deg);
  transition: all 0.3s;
}

.pc-logo:hover .pc-logo-icon {
  transform: rotate(3deg) scale(1.1);
  box-shadow: 0 6px 20px rgba(212, 118, 60, 0.5);
}

.pc-logo-text {
  font-size: 1.4rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  position: relative;
  background: linear-gradient(90deg, #FF6B6B, #FF8E53, #FFD93D, #6BCB77, #4D96FF, #9B59B6, #FF6B6B);
  background-size: 400% auto;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: rainbowText 18s ease-in-out infinite;
}

@keyframes rainbowText {
  0% { background-position: 0% center; }
  100% { background-position: 400% center; }
}

.pc-logo-text::before {
  content: attr(data-text);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #FF6B6B, #FF8E53, #FFD93D, #6BCB77, #4D96FF, #9B59B6, #FF6B6B);
  background-size: 400% auto;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: rainbowText 18s ease-in-out infinite;
  animation-delay: 1s;
  filter: blur(8px);
  opacity: 0.6;
  z-index: -1;
}

.pc-logo-text::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 100%;
  height: 4px;
  background: linear-gradient(90deg, #FF6B6B, #FF8E53, #FFD93D, #6BCB77, #4D96FF, #9B59B6);
  background-size: 400% auto;
  border-radius: 2px;
  opacity: 0;
  transform: scaleX(0);
  transition: all 0.3s;
  animation: rainbowText 18s ease-in-out infinite;
}

.pc-logo:hover .pc-logo-text {
  filter: drop-shadow(0 0 10px rgba(255, 107, 107, 0.6)) drop-shadow(0 0 20px rgba(77, 150, 255, 0.4));
}

.pc-logo:hover .pc-logo-text::after {
  opacity: 1;
  transform: scaleX(1);
}

.pc-nav-action-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  cursor: pointer;
  transition: all 0.2s;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.4);
  color: #2D1B0E;
}

.pc-nav-action-btn:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.pc-nav-action-btn.active {
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 16px rgba(212, 118, 60, 0.4);
}

.pc-nav-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid rgba(255, 255, 255, 0.4);
  overflow: hidden;
  margin-left: 0.5rem;
}

.pc-nav-avatar:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: #D4763C;
}

.pc-nav-avatar.active {
  border-color: #D4763C;
  box-shadow: 0 0 0 2px rgba(212, 118, 60, 0.3);
}

.avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.avatar-default {
  font-size: 1.2rem;
  color: #8B7355;
}

.avatar-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 260px;
  background: rgba(255, 250, 243, 0.98);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(45, 27, 14, 0.12);
  padding: 12px 0;
  z-index: 200;
  animation: dropdownIn 0.2s ease-out;
  transform-origin: top right;
}

.avatar-dropdown::before {
  content: '';
  position: absolute;
  top: -6px;
  right: 14px;
  width: 12px;
  height: 12px;
  background: rgba(255, 250, 243, 0.96);
  border-left: 1px solid rgba(255, 255, 255, 0.5);
  border-top: 1px solid rgba(255, 255, 255, 0.5);
  transform: rotate(45deg);
}

@keyframes dropdownIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  color: #2D1B0E;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.dropdown-item:hover {
  background: rgba(212, 118, 60, 0.1);
  color: #D4763C;
}

.dropdown-item.danger:hover {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
}

.dropdown-icon {
  font-size: 1rem;
  width: 20px;
  text-align: center;
}

.dropdown-user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px 12px;
}

.user-avatar-large {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgba(212, 118, 60, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  overflow: hidden;
  border: 2px solid rgba(212, 118, 60, 0.3);
}

.user-avatar-large image {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.user-details {
  flex: 1;
}

.user-nickname {
  display: block;
  font-size: 1rem;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 4px;
}

.user-phone,
.user-email {
  display: block;
  font-size: 0.8rem;
  color: #8B7355;
  line-height: 1.4;
}

.dropdown-divider {
  height: 1px;
  background: rgba(45, 27, 14, 0.08);
  margin: 8px 0;
}

.music-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
}

.playing-bars {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
}

.bar {
  width: 2.5px;
  background: currentColor;
  border-radius: 1px;
  animation: soundWave 0.8s ease-in-out infinite;
}

.bar-1 { height: 6px; animation-delay: 0s; }
.bar-2 { height: 12px; animation-delay: 0.15s; }
.bar-3 { height: 8px; animation-delay: 0.3s; }
.bar-4 { height: 14px; animation-delay: 0.45s; }

@keyframes soundWave {
  0%, 100% { transform: scaleY(0.4); }
  50% { transform: scaleY(1.1); }
}

.pc-nav-link {
  font-size: 1.1rem;
  color: #2D1B0E;
  cursor: pointer;
  transition: color 0.2s;
  padding: 0.5rem 0;
  position: relative;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.4);
  font-weight: 600;
}

.pc-nav-link:hover,
.pc-nav-link.active {
  color: #D4763C;
}

.pc-nav-link.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 24px;
  height: 2px;
  background: #D4763C;
  border-radius: 2px;
}

@media (max-width: 768px) {
  .pc-nav {
    display: none;
  }
}

@media (max-width: 1200px) {
  .pc-nav-inner {
    padding: 0 1cm;
  }
  
  .pc-nav-center {
    gap: 1cm;
  }
  
  .pc-logo {
    margin-right: 0.8cm;
  }
}

@media (max-width: 900px) {
  .pc-nav-inner {
    padding: 0 0.8rem;
  }
  
  .pc-nav-center {
    gap: 0.8rem;
  }
  
  .pc-logo {
    margin-right: 0.8rem;
  }
  
  .pc-logo-text {
    font-size: 1.1rem;
  }
  
  .pc-logo-icon {
    font-size: 1.5rem;
    width: 32px;
    height: 32px;
  }
  
  .pc-nav-link {
    font-size: 0.95rem;
  }
  
  .pc-nav-action-btn {
    width: 32px;
    height: 32px;
    font-size: 0.9rem;
  }
}

/* 面板悬浮包装 */
.panel-hover-wrapper {
  z-index: 999;
}

/* 面板遮罩 */
.panel-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.2);
  z-index: 90;
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s, visibility 0.3s;
}

.panel-mask.active {
  opacity: 1;
  visibility: visible;
}
/* #endif */
</style>