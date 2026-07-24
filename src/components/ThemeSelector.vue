<template>
  <!-- #ifdef H5 -->
  <view class="theme-panel" :class="{ visible: visible }">
    <view class="theme-panel-header">
      <text class="theme-panel-title">选择背景主题</text>
      <text class="theme-panel-close" @click="close">✕</text>
    </view>
    <view class="theme-grid">
      <view 
        v-for="theme in themes" 
        :key="theme.id"
        class="theme-item"
        :class="{ active: currentTheme === theme.id }"
        @click="selectTheme(theme.id)"
      >
        <view class="theme-preview" :style="{ background: theme.gradient }">
          <text class="theme-preview-icon">{{ theme.icon }}</text>
        </view>
        <text class="theme-name">{{ theme.name }}</text>
      </view>
    </view>
  </view>
  <!-- #endif -->
</template>

<script>
export default {
  name: 'ThemeSelector',
  props: {
    currentTheme: {
      type: String,
      default: 'warm'
    },
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      themes: [
        { id: 'warm', name: '时光回廊', icon: '⏳', gradient: 'linear-gradient(135deg, #FFF5E6 0%, #FFE0C4 25%, #FFC896 50%, #FFD4A8 75%, #FFE6C0 100%)' },
        { id: 'dream', name: '梦境粉紫', icon: '💫', gradient: 'linear-gradient(135deg, #FFF0F5 0%, #F8E4F0 25%, #E8C8E0 50%, #D8B4D0 75%, #E8D4F0 100%)' },
        { id: 'starry', name: '云端漫步', icon: '☁️', gradient: 'linear-gradient(135deg, #F8FAFC 0%, #E8F0F8 25%, #D8E4F4 50%, #E2ECF8 75%, #F0F5FA 100%)' },
        { id: 'aurora', name: '薄荷清晨', icon: '🍃', gradient: 'linear-gradient(135deg, #F0FFF4 0%, #E0F8E8 25%, #C8F0D8 50%, #D8F0E0 75%, #F0FFF8 100%)' },
        { id: 'ocean', name: '静谧深海', icon: '🌊', gradient: 'linear-gradient(135deg, #E0F7FA 0%, #B2EBF2 25%, #80DEEA 50%, #4DD0E1 75%, #26C6DA 100%)' },
        { id: 'sunset', name: '晨曦微露', icon: '🌅', gradient: 'linear-gradient(135deg, #FFFAF0 0%, #FFE4C4 25%, #FFB347 50%, #FFDAB9 75%, #FFF8DC 100%)' },
        { id: 'forest', name: '迷雾森林', icon: '🌿', gradient: 'linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 25%, #A5D6A7 50%, #81C784 75%, #A5D6A7 100%)' },
        { id: 'night', name: '樱花甜梦', icon: '🌸', gradient: 'linear-gradient(135deg, #FFF5F5 0%, #FFF0F5 25%, #FFE0EC 50%, #FFE8F0 75%, #FFF8FA 100%)' }
      ]
    }
  },
  methods: {
    selectTheme(themeId) {
      this.$emit('change', themeId)
    },
    close() {
      this.$emit('close')
    }
  }
}
</script>

<style scoped>
/* #ifdef H5 */
.theme-panel {
  position: fixed;
  top: 70px;
  right: 20px;
  width: 320px;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 16px;
  overflow: hidden;
  opacity: 0;
  transform: translateY(-10px);
  transition: all 0.1s ease-out;
  pointer-events: none;
  z-index: 1000;
  box-shadow: none;
}

.theme-panel.visible {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.2);
}

.theme-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.theme-panel-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.theme-panel-close {
  font-size: 18px;
  cursor: pointer;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.theme-panel-close:hover {
  opacity: 1;
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding: 20px;
}

.theme-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.theme-item:hover {
  transform: translateY(-2px);
}

.theme-item.active {
  transform: scale(1.08);
}

.theme-preview {
  position: relative;
  width: 60px;
  height: 60px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border: 2px solid transparent;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.theme-item.active .theme-preview {
  border-color: #D4763C;
  box-shadow: 0 6px 20px rgba(212, 118, 60, 0.4);
}

.theme-preview-icon {
  font-size: 22px;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2));
}

.theme-name {
  font-size: 11px;
  color: #8B7355;
  text-align: center;
  font-weight: 500;
}

.theme-item.active .theme-name {
  color: #D4763C;
  font-weight: 600;
}
/* #endif */
</style>