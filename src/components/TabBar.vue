<template>
  <view class="tab-bar">
    <view class="tab-item" :class="{ active: current === 'index' }" @tap="switchTab('index')">
      <view class="tab-icon">
        <!-- #ifdef H5 -->
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
        </svg>
        <!-- #endif -->
        <!-- #ifndef H5 -->
        <text class="tab-icon-emoji">✉️</text>
        <!-- #endif -->
      </view>
      <view class="tab-text">信笺</view>
    </view>
    <view class="tab-item" :class="{ active: current === 'public' }" @tap="switchTab('public')">
      <view class="tab-icon">
        <!-- #ifdef H5 -->
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
        </svg>
        <!-- #endif -->
        <!-- #ifndef H5 -->
        <text class="tab-icon-emoji">🌐</text>
        <!-- #endif -->
      </view>
      <view class="tab-text">公开</view>
    </view>
    <view class="tab-item" :class="{ active: current === 'mine' }" @tap="switchTab('mine')">
      <view class="tab-icon">
        <!-- #ifdef H5 -->
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
        <!-- #endif -->
        <!-- #ifndef H5 -->
        <text class="tab-icon-emoji">👤</text>
        <!-- #endif -->
      </view>
      <view class="tab-text">我的</view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'TabBar',
  props: {
    current: {
      type: String,
      default: 'index'
    }
  },
  methods: {
    switchTab(tab) {
      if (tab === this.current) return
      if (tab === 'index') {
        uni.redirectTo({
          url: '/pages/index/index'
        })
      } else if (tab === 'public') {
        uni.redirectTo({
          url: '/pages/public/public'
        })
      } else if (tab === 'mine') {
        uni.redirectTo({
          url: '/pages/mine/mine'
        })
      }
    }
  }
}
</script>

<style scoped>
/* #ifdef H5 */
@media (min-width: 769px) {
  .tab-bar {
    display: none !important;
  }
}
/* #endif */

.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 100rpx;
  padding-bottom: env(safe-area-inset-bottom);
  background: white;
  border-top: 2rpx solid #E8D5BF;
  display: flex;
  z-index: 40;
}

.tab-item {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  color: #8B7355;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.tab-item.active {
  color: #D4763C;
}

.tab-icon {
  font-size: 44rpx;
  margin-bottom: 4rpx;
  line-height: 1;
  width: 44rpx;
  height: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tab-icon-emoji {
  font-size: 40rpx;
  line-height: 1;
}

.tab-text {
  font-size: 22rpx;
}
</style>
